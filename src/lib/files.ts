// Original files (PDFs, photos) the student added, kept in the browser's IndexedDB so they can be opened as they really look.
const db = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('alar-files', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('files')
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
})

export async function keepFile(id: string, file: Blob): Promise<void> {
  const d = await db()
  await new Promise<void>((ok, no) => {
    const t = d.transaction('files', 'readwrite')
    t.objectStore('files').put(file, id)
    t.oncomplete = () => ok()
    t.onerror = () => no(t.error)
  })
}

/** Opens the original in a new tab (the browser's own PDF and image viewer). False if it is not kept on this device. */
export async function openFile(id: string): Promise<boolean> {
  const d = await db()
  const blob = await new Promise<Blob | undefined>((ok, no) => {
    const r = d.transaction('files').objectStore('files').get(id)
    r.onsuccess = () => ok(r.result as Blob | undefined)
    r.onerror = () => no(r.error)
  })
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}

/** Forget a kept original (its note was deleted). */
export async function dropFile(id: string): Promise<void> {
  const d = await db()
  await new Promise<void>((ok) => {
    const t = d.transaction('files', 'readwrite')
    t.objectStore('files').delete(id)
    t.oncomplete = () => ok()
    t.onerror = () => ok()
  })
}
