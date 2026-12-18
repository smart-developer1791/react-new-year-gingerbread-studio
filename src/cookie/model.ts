export const dimension = 640
export const shapes = { star: 'Star', tree: 'Tree', mitten: 'Mitten', person: 'Gingerbread person' } as const
export const doughs = { golden: 'Golden', spiced: 'Spiced', cocoa: 'Cocoa' } as const
export const mats = { night: 'Indigo', sage: 'Pine', porcelain: 'Porcelain' } as const
export const swatches = [
  { title: 'Sugar', color: '#fff3db' },
  { title: 'Rose', color: '#f48f9e' },
  { title: 'Mint', color: '#94dfca' },
  { title: 'Lilac', color: '#bdacf2' },
  { title: 'Apricot', color: '#ffc16e' },
] as const

export type Shape = keyof typeof shapes
export type Dough = keyof typeof doughs
export type Mat = keyof typeof mats
export type Tool = 'icing' | 'pearl' | 'erase'
export type Point = { x: number; y: number; force: number }
export type Icing = { kind: 'icing'; color: string; width: number; points: Point[] }
export type Pearl = { kind: 'pearl'; color: string; size: number; point: Point }
export type Erase = { kind: 'erase'; width: number; points: Point[] }
export type Mark = Icing | Pearl | Erase
export type Brush = { tool: Tool; color: string; width: number; pressure: boolean }
export type Project = {
  title: string
  greeting: string
  shape: Shape
  dough: Dough
  mat: Mat
  canDecorate: boolean
  marks: Mark[]
}

export const markLimit = 240
export const pointLimit = 360
export const defaultBrush: Brush = { tool: 'icing', color: swatches[0].color, width: 10, pressure: true }
export const defaults: Project = {
  title: 'Snow Star',
  greeting: 'Happy New Year! Here’s to a sweet start.',
  shape: 'star', dough: 'spiced', mat: 'night', canDecorate: true, marks: [],
}

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function pick<T extends Record<string, string>>(value: unknown, choices: T, fallback: keyof T): keyof T {
  return typeof value === 'string' && Object.hasOwn(choices, value) ? value : fallback
}

function text(value: unknown, fallback: string, limit: number) {
  return typeof value === 'string' ? Array.from(value.trim().replace(/\s+/gu, ' ')).slice(0, limit).join('') : fallback
}

function number(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback
}

function color(value: unknown) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : defaultBrush.color
}

export function point(x: number, y: number, force = .55): Point {
  return {
    x: Math.round(clamp(x, 0, dimension) * 100) / 100,
    y: Math.round(clamp(y, 0, dimension) * 100) / 100,
    force: Math.round(clamp(force, .15, 1) * 100) / 100,
  }
}

function readPoint(value: unknown): Point | undefined {
  const data = record(value)
  if (typeof data.x !== 'number' || typeof data.y !== 'number' || !Number.isFinite(data.x) || !Number.isFinite(data.y)) return undefined
  return point(data.x, data.y, number(data.force, .55, .15, 1))
}

function readMark(value: unknown): Mark[] {
  const data = record(value)
  if (data.kind === 'pearl') {
    const center = readPoint(data.point)
    return center ? [{ kind: 'pearl', size: number(data.size, 14, 4, 28), color: color(data.color), point: center }] : []
  }
  if ((data.kind !== 'icing' && data.kind !== 'erase') || !Array.isArray(data.points)) return []
  const points = data.points.slice(0, pointLimit).flatMap(sample => {
    const valid = readPoint(sample)
    return valid ? [valid] : []
  })
  if (!points.length) return []
  const width = number(data.width, defaultBrush.width, 2, 44)
  return [data.kind === 'erase' ? { kind: 'erase', width, points } : { kind: 'icing', width, points, color: color(data.color) }]
}

export function normalize(value: unknown): Project {
  const data = record(value)
  return {
    title: text(data.title, defaults.title, 54) || defaults.title,
    greeting: text(data.greeting, defaults.greeting, 150),
    shape: pick(data.shape, shapes, defaults.shape),
    dough: pick(data.dough, doughs, defaults.dough),
    mat: pick(data.mat, mats, defaults.mat),
    canDecorate: data.canDecorate !== false,
    marks: Array.isArray(data.marks) ? data.marks.slice(0, markLimit).flatMap(readMark) : [],
  }
}
