import { clamp, point, pointLimit, type Point, type Shape } from './model.ts'

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)

export function appendPoint(points: Point[], sample: Point) {
  const last = points.at(-1)
  if (last && distance(last, sample) < 1.65) return false
  if (points.length >= pointLimit) {
    const compact = points.filter((_, index) => index % 2 === 0 || index === points.length - 1)
    points.splice(0, points.length, ...compact)
  }
  points.push(sample)
  return true
}

function midpoint(a: Point, b: Point) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: (a.force + b.force) / 2 }
}

export function samples(points: Point[]) {
  if (points.length <= 1) return points
  const result = [points[0]]
  let from = points[0]
  for (let index = 1; index < points.length; index++) {
    const control = points[index]
    const end = index === points.length - 1 ? control : midpoint(control, points[index + 1])
    const steps = clamp(Math.ceil((distance(from, control) + distance(control, end)) / 5), 1, 24)
    for (let step = 1; step <= steps; step++) {
      const t = step / steps
      const a = (1 - t) ** 2
      const b = 2 * t * (1 - t)
      const c = t ** 2
      result.push({
        x: from.x * a + control.x * b + end.x * c,
        y: from.y * a + control.y * b + end.y * c,
        force: from.force * a + control.force * b + end.force * c,
      })
    }
    from = end
  }
  return result
}

export const beadRadius = (width: number, force: number) => width * (.64 + .65 * force) * .5

export function starPoints(scale = 1) {
  return Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI / 5
    const radius = (index % 2 ? 132 : 226) * scale
    return point(320 + Math.cos(angle) * radius, 328 + Math.sin(angle) * radius)
  })
}

function near(a: Point, toward: Point) {
  return { x: a.x + (toward.x - a.x) * .113, y: a.y + (toward.y - a.y) * .113 }
}

export function starBorder() {
  const vertices = starPoints(.81)
  const border: Point[] = []
  for (const [index, corner] of vertices.entries()) {
    const previous = near(corner, vertices[(index + vertices.length - 1) % vertices.length])
    const next = near(corner, vertices[(index + 1) % vertices.length])
    for (let part = 0; part <= 4; part++) {
      const t = part / 4
      border.push(point(previous.x * (1 - t) ** 2 + corner.x * 2 * t * (1 - t) + next.x * t ** 2,
        previous.y * (1 - t) ** 2 + corner.y * 2 * t * (1 - t) + next.y * t ** 2))
    }
  }
  return [...border, border[0]]
}

const cuts = {
  tree: 'M 318 96 Q 330 89 342 112 C 359 144 378 169 413 196 Q 428 209 416 222 Q 404 234 380 230 C 401 260 423 280 451 301 Q 477 322 457 340 Q 444 352 415 345 C 437 377 464 399 488 415 Q 514 435 501 454 Q 486 471 368 468 L 368 523 Q 367 543 347 544 L 291 544 Q 271 543 270 523 L 270 467 Q 157 471 139 453 Q 126 435 152 414 C 178 394 204 373 225 345 Q 198 352 185 339 Q 164 322 190 301 C 218 280 241 260 260 231 Q 234 232 223 222 Q 210 209 228 194 C 263 169 284 140 303 112 Q 310 99 318 96 Z',
  mitten: 'M 267 521 Q 240 520 230 498 L 213 436 C 198 395 170 371 145 342 C 111 303 111 269 140 252 Q 167 236 196 260 L 224 282 L 224 192 C 224 126 261 92 320 91 C 408 89 464 139 466 232 L 469 333 Q 469 394 430 451 L 423 501 Q 420 522 391 523 Z',
  person: 'M 319 91 C 373 89 407 125 406 172 Q 405 213 378 235 C 407 244 437 227 476 214 C 524 198 553 237 528 271 Q 500 314 415 318 L 407 385 Q 420 430 441 463 C 465 504 441 544 400 536 Q 359 528 321 457 Q 279 528 237 536 C 196 544 176 502 199 463 Q 221 431 234 385 L 225 318 Q 141 314 112 271 C 86 236 116 198 164 215 C 204 228 232 243 264 234 Q 237 213 235 173 C 234 126 270 91 319 91 Z',
}
const cutters = new Map<Shape, Path2D>()

export function cutter(shape: Shape) {
  const saved = cutters.get(shape)
  if (saved) return saved
  const path = shape === 'star' ? new Path2D() : new Path2D(cuts[shape])
  if (shape === 'star') {
    const vertices = starPoints()
    for (const [index, corner] of vertices.entries()) {
      const before = near(corner, vertices[(index + vertices.length - 1) % vertices.length])
      const after = near(corner, vertices[(index + 1) % vertices.length])
      if (index === 0) path.moveTo(before.x, before.y)
      else path.lineTo(before.x, before.y)
      path.quadraticCurveTo(corner.x, corner.y, after.x, after.y)
    }
    path.closePath()
  }
  cutters.set(shape, path)
  return path
}
