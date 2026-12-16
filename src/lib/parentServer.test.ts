/// <reference types="node" />
import { spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, test } from 'vitest'
import { PARENT_ALPHABET, buildParentSnapshot } from './parentLink'
import { sampleState } from './sample'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const BRAIN = path.join(ROOT, 'server/brain.mjs')

const children: ChildProcess[] = []
const tempFiles: string[] = []

afterEach(() => {
  while (children.length) {
    const c = children.pop()
    try { c?.kill('SIGKILL') } catch { /* ignore */ }
  }
  while (tempFiles.length) {
    const f = tempFiles.pop()!
    try { fs.rmSync(f, { force: true }) } catch { /* ignore */ }
  }
})

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer()
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address()
      const port = typeof addr === 'object' && addr ? addr.port : 0
      srv.close(() => resolve(port))
    })
    srv.on('error', reject)
  })
}

async function startBrain(storePath: string, extraEnv: Record<string, string> = {}) {
  const port = await freePort()
  const child = spawn(process.execPath, [BRAIN], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      ALAR_OPENROUTER: '0',
      ALAR_ELEVEN: '0',
      ALAR_CODEX: '0',
      ALAR_CODEX_QUIZ: '0',
      ALAR_IMAGE_CLI: '0',
      ALAR_PARENT_STORE: storePath,
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  children.push(child)

  let stderr = ''
  child.stderr?.on('data', (d) => { stderr += String(d) })

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`brain did not start: ${stderr}`)), 6000)
    const onOut = (d: Buffer) => {
      if (String(d).includes('Alar brain on')) {
        clearTimeout(timer)
        child.stdout?.off('data', onOut)
        resolve()
      }
    }
    child.stdout?.on('data', onOut)
    child.on('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`brain exited early (${code}): ${stderr}`))
    })
  })

  return { port, baseUrl: `http://127.0.0.1:${port}`, child }
}

describe('server/brain.mjs /api/parent endpoints', () => {
  test('create, get, update with wrong key fails, update with right key succeeds, persists across restart, and delete works', async () => {
    const storePath = path.join(os.tmpdir(), `alar-parent-test-${process.pid}-${Date.now()}.json`)
    tempFiles.push(storePath)

    const srv = await startBrain(storePath)
    const now = new Date(2026, 11, 16, 10, 0, 0, 0).getTime()
    const snap = buildParentSnapshot(sampleState(now), now)

    // 1. POST /api/parent creates link
    const createdRes = await fetch(`${srv.baseUrl}/api/parent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...snap, sources: [{ text: 'MUST_BE_STRIPPED' }] }),
    })
    expect(createdRes.status).toBe(201)
    const created = (await createdRes.json()) as { code: string; key: string }
    expect(created.code).toMatch(/^[A-Z2-9]{3}-[A-Z2-9]{3}$/)
    for (const ch of created.code.replace('-', '')) {
      expect(PARENT_ALPHABET).toContain(ch)
    }
    expect(created.key).toMatch(/^[0-9a-f]{64}$/)

    // 2. GET /api/parent/:code returns sanitized snapshot without key or sources
    const getRes = await fetch(`${srv.baseUrl}/api/parent/${created.code}`)
    expect(getRes.status).toBe(200)
    const fetched = (await getRes.json()) as Record<string, unknown>
    expect(fetched.studentName).toBe('Sample Student')
    expect('key' in fetched).toBe(false)
    expect('sources' in fetched).toBe(false)

    // 3. PUT with wrong key fails with 403
    const wrongKey = 'a'.repeat(64)
    const badPut = await fetch(`${srv.baseUrl}/api/parent/${created.code}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-parent-key': wrongKey },
      body: JSON.stringify({ ...snap, studentName: 'Hacked' }),
    })
    expect(badPut.status).toBe(403)

    // 4. PUT with right key updates snapshot
    const goodPut = await fetch(`${srv.baseUrl}/api/parent/${created.code}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-parent-key': created.key },
      body: JSON.stringify({ ...snap, studentName: 'Areeb' }),
    })
    expect(goodPut.status).toBe(200)

    const afterPut = await fetch(`${srv.baseUrl}/api/parent/${created.code}`)
    expect(afterPut.status).toBe(200)
    expect(((await afterPut.json()) as { studentName: string }).studentName).toBe('Areeb')

    // 5. Restart server on another port reading the same JSON file
    srv.child.kill('SIGKILL')
    const srv2 = await startBrain(storePath)
    const afterRestart = await fetch(`${srv2.baseUrl}/api/parent/${created.code}`)
    expect(afterRestart.status).toBe(200)
    expect(((await afterRestart.json()) as { studentName: string }).studentName).toBe('Areeb')

    // 6. DELETE with wrong key fails, with right key deletes and GET returns 404
    const badDel = await fetch(`${srv2.baseUrl}/api/parent/${created.code}`, {
      method: 'DELETE',
      headers: { 'x-parent-key': wrongKey },
    })
    expect(badDel.status).toBe(403)

    const goodDel = await fetch(`${srv2.baseUrl}/api/parent/${created.code}`, {
      method: 'DELETE',
      headers: { 'x-parent-key': created.key },
    })
    expect(goodDel.status).toBe(200)

    const afterDel = await fetch(`${srv2.baseUrl}/api/parent/${created.code}`)
    expect(afterDel.status).toBe(404)
  }, 15000)

  test('validates body shape, enforces 200 KB cap, and rate-limits GET lookups', async () => {
    const storePath = path.join(os.tmpdir(), `alar-parent-limit-${process.pid}-${Date.now()}.json`)
    tempFiles.push(storePath)

    const srv = await startBrain(storePath, { ALAR_PARENT_GET_LIMIT: '3' })

    // Invalid body rejected
    const bad = await fetch(`${srv.baseUrl}/api/parent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hello: 'world' }),
    })
    expect(bad.status).toBe(400)

    // Oversized body (>200 KB) rejected with 413
    const huge = await fetch(`${srv.baseUrl}/api/parent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: 1, studentName: 'x'.repeat(210_000) }),
    })
    expect(huge.status).toBe(413)

    // GET rate limit triggers after 3 requests
    for (let i = 0; i < 3; i++) {
      const r = await fetch(`${srv.baseUrl}/api/parent/K7M-4QX`)
      expect(r.status).toBe(404)
    }
    const blocked = await fetch(`${srv.baseUrl}/api/parent/K7M-4QX`)
    expect(blocked.status).toBe(429)
  }, 15000)
})
