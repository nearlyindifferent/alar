import type { Model3d } from '../model3d'

export type Part = Model3d['parts'][number]
export type Point = Part['at']
export type Color = Part['color']
export type Request3d = Record<string, unknown>
export type Example = { model3d: Model3d; text: string }

export function only(input: Request3d, ...keys: string[]) {
  if (Object.keys(input).some(k => k !== 'template' && !keys.includes(k)))
    throw Error('Unexpected template field.')
}

export function dimension(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < .1 || value > 50)
    throw Error('Dimensions must be numbers from 0.1 to 50.')
  return value
}

export function model(title: string): Model3d {
  return { title, parts: [], links: [] }
}

export function part(shape: Part['shape'], at: Point, size: number[], color: Color,
  label = '', rotate: Point = [0, 0, 0]): Part {
  return { shape, at, size, color, label, rotate }
}

export function ball(at: Point, radius: number, color: Color, label = '') {
  return part('sphere', at, [radius], color, label)
}

export function link(from: Point, to: Point, color: Color = 'grey', radius = .14) {
  return { from, to, color, radius }
}

export function add([x, y, z]: Point, [a, b, c]: Point, scale = 1): Point {
  return [x + scale * a, y + scale * b, z + scale * c]
}

export function path(m: Model3d, vertices: Point[], color: Color, radius = .06) {
  for (let i = 1; i < vertices.length; i++)
    m.links.push(link(vertices[i - 1], vertices[i], color, radius))
}

export const rad = Math.PI / 180
export const fmt = (n: number) => String(Number(n.toPrecision(5)))
