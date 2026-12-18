import textureUrl from './baked-crumb.webp?inline'
import { beadRadius, cutter, samples } from './geometry.ts'
import { dimension, type Dough, type Mark, type Mat, type Point, type Project } from './model.ts'

type Ink = CanvasRenderingContext2D
const bakes: Record<Dough, [string, string, string, string]> = {
  golden: ['#f5c984', '#c98442', '#8d4726', '#68301f'],
  spiced: ['#dda76d', '#a86036', '#744126', '#4e251c'],
  cocoa: ['#a16a55', '#674031', '#40261f', '#291918'],
}
const boards: Record<Mat, [string, string, string, string]> = {
  night: ['#40495f', '#28344a', '#172134', '#8198b740'],
  sage: ['#4f6b63', '#334d48', '#203631', '#aac4a63c'],
  porcelain: ['#f8eadd', '#dbc8bc', '#b7a09c', '#9d726737'],
}

let image: Promise<ImageBitmap | null> | undefined

export function loadTexture() {
  image ??= (async () => {
    if (!window.createImageBitmap) return null
    try {
      const payload = textureUrl.slice(textureUrl.indexOf(',') + 1)
      const bytes = Uint8Array.from(atob(payload), letter => letter.charCodeAt(0))
      return await createImageBitmap(new Blob([bytes], { type: 'image/webp' }))
    } catch { return null }
  })()
  return image
}

function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 0x100000000
  }
}

function circle(ctx: Ink, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
}

export function paintMat(ctx: Ink, mat: Mat) {
  const [light, body, shade, border] = boards[mat]
  const ceramic = ctx.createRadialGradient(232, 153, 5, 328, 339, 505)
  ceramic.addColorStop(0, light)
  ceramic.addColorStop(.64, body)
  ceramic.addColorStop(1, shade)
  ctx.fillStyle = ceramic
  ctx.fillRect(0, 0, dimension, dimension)
  ctx.strokeStyle = border
  ctx.lineWidth = 1
  for (const r of [285, 290]) {
    circle(ctx, 320, 320, r)
    ctx.stroke()
  }
  const random = randomFrom(8206)
  for (let index = 0; index < 4600; index++) {
    const x = random() * 640
    const y = random() * 640
    ctx.fillStyle = index % 2 ? '#f5ebe028' : '#0c162122'
    ctx.fillRect(x, y, random() * .8 + .29, .6)
  }
  for (const [x, y, radius] of [[117, 153, 65], [523, 466, 67], [491, 117, 49], [132, 502, 70], [338, 575, 63]]) {
    for (let grain = 0; grain < 115; grain++) {
      const angle = random() * 2 * Math.PI
      const spread = random() ** 1.65 * radius
      ctx.fillStyle = 'rgba(255,244,228,' + (random() * .21 + .022) + ')'
      circle(ctx, x + Math.cos(angle) * spread, y + Math.sin(angle) * spread, random() ** 2 * 1.55 + .35)
      ctx.fill()
    }
  }
}

export function paintCookie(ctx: Ink, project: Project, texture: ImageBitmap | null, withMat: boolean) {
  if (withMat) paintMat(ctx, project.mat)
  const silhouette = cutter(project.shape)
  const [light, body, dark, bottom] = bakes[project.dough]
  const scale = ctx.getTransform().a
  ctx.save()
  ctx.translate(0, 8)
  if (withMat) {
    ctx.shadowColor = '#070e16a6'
    ctx.shadowBlur = 21 * scale
    ctx.shadowOffsetY = 13 * scale
  }
  ctx.fillStyle = bottom
  ctx.strokeStyle = bottom
  ctx.lineJoin = 'round'
  ctx.lineWidth = 4
  ctx.fill(silhouette)
  ctx.stroke(silhouette)
  ctx.restore()

  ctx.save()
  ctx.clip(silhouette)
  const crumb = ctx.createLinearGradient(128, 100, 484, 559)
  crumb.addColorStop(0, light)
  crumb.addColorStop(.42, body)
  crumb.addColorStop(.83, body)
  crumb.addColorStop(1, dark)
  ctx.fillStyle = crumb
  ctx.fillRect(0, 0, 640, 640)
  if (texture) {
    ctx.globalCompositeOperation = 'soft-light'
    ctx.globalAlpha = .92
    ctx.drawImage(texture, 88, 82, 464, 470)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
  const random = randomFrom(3264)
  for (let index = 0; index < 1200; index++) {
    const x = 95 + random() * 455
    const y = 93 + random() * 458
    const radius = random() ** 2.4 * 1.3 + .24
    ctx.fillStyle = index % 2 ? '#ffd29350' : '#44221940'
    circle(ctx, x, y, radius)
    ctx.fill()
  }
  const crust = ctx.createLinearGradient(140, 113, 473, 550)
  crust.addColorStop(0, light + 'a0')
  crust.addColorStop(.4, dark + '50')
  crust.addColorStop(1, bottom + 'eb')
  ctx.strokeStyle = crust
  ctx.lineWidth = 17
  ctx.stroke(silhouette)
  ctx.strokeStyle = '#ffdbab57'
  ctx.lineWidth = 1.9
  ctx.translate(0, 1)
  ctx.stroke(silhouette)
  ctx.restore()
}

function outline(points: Point[], width: number) {
  const path = new Path2D()
  if (points.length === 1) {
    const at = points[0]
    path.arc(at.x, at.y, beadRadius(width, at.force), 0, Math.PI * 2)
    return path
  }
  const edges = points.map((at, index) => {
    const previous = points[Math.max(0, index - 1)]
    const next = points[Math.min(points.length - 1, index + 1)]
    const angle = Math.atan2(next.y - previous.y, next.x - previous.x) + Math.PI / 2
    const radius = beadRadius(width, at.force)
    return { at, angle, radius, dx: Math.cos(angle) * radius, dy: Math.sin(angle) * radius }
  })
  const { at, angle, radius, dx, dy } = edges[0]
  path.moveTo(at.x + dx, at.y + dy)
  for (let index = 1; index < edges.length; index++) {
    const edge = edges[index]
    path.lineTo(edge.at.x + edge.dx, edge.at.y + edge.dy)
  }
  const end = edges[edges.length - 1]
  path.arc(end.at.x, end.at.y, end.radius, end.angle, end.angle - Math.PI, true)
  for (let index = edges.length - 2; index >= 0; index--) {
    const edge = edges[index]
    path.lineTo(edge.at.x - edge.dx, edge.at.y - edge.dy)
  }
  path.arc(at.x, at.y, radius, angle - Math.PI, angle - 2 * Math.PI, true)
  path.closePath()
  return path
}

function tint(hex: string, light: number, strength: number) {
  const value = Number.parseInt(hex.slice(1), 16)
  const channel = (offset: number) => Math.round(((value >>> offset) & 255) * (1 - strength) + light * strength)
  return 'rgb(' + channel(16) + ',' + channel(8) + ',' + channel(0) + ')'
}

function paintMark(ctx: Ink, mark: Mark) {
  const scale = ctx.getTransform().a
  ctx.save()
  if (mark.kind === 'pearl') {
    const { x, y } = mark.point
    const radius = mark.size / 2
    ctx.shadowColor = '#35201a94'
    ctx.shadowBlur = radius * .55 * scale
    ctx.shadowOffsetY = radius * .32 * scale
    const glaze = ctx.createRadialGradient(x - radius * .35, y - radius * .37, 0, x, y, radius)
    glaze.addColorStop(0, '#fffefa')
    glaze.addColorStop(.27, tint(mark.color, 255, .36))
    glaze.addColorStop(.61, mark.color)
    glaze.addColorStop(1, tint(mark.color, 40, .31))
    ctx.fillStyle = glaze
    circle(ctx, x, y, radius)
    ctx.fill()
  } else {
    const center = samples(mark.points)
    const path = outline(center, mark.width)
    if (mark.kind === 'erase') {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = '#000'
      ctx.fill(path)
    } else {
      ctx.shadowColor = '#32190eb3'
      ctx.shadowBlur = mark.width * .31 * scale
      ctx.shadowOffsetY = mark.width * .22 * scale
      ctx.fillStyle = tint(mark.color, 66, .2)
      ctx.translate(0, mark.width * .11)
      ctx.fill(path)
      ctx.shadowBlur = ctx.shadowOffsetY = 0
      ctx.translate(0, -mark.width * .11)
      ctx.fillStyle = mark.color
      ctx.fill(path)
      ctx.clip(path)
      ctx.translate(-mark.width * .1, -mark.width * .17)
      ctx.strokeStyle = '#fffefa70'
      ctx.fillStyle = '#fffefa85'
      ctx.lineWidth = Math.max(.65, mark.width * .17)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      if (center.length === 1) {
        circle(ctx, center[0].x, center[0].y, mark.width * .14)
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.moveTo(center[0].x, center[0].y)
        for (const at of center.slice(1)) ctx.lineTo(at.x, at.y)
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}

export function decorate(ctx: Ink, project: Project, marks: Mark[]) {
  ctx.save()
  ctx.clip(cutter(project.shape))
  for (const mark of marks) paintMark(ctx, mark)
  ctx.restore()
}

export function layer(pixels: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = pixels
  return canvas
}

export function pen(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const scale = canvas.width / dimension
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  return ctx
}

export async function makePng(project: Project, withMat: boolean) {
  const texture = await loadTexture()
  const canvas = layer(1280)
  const ink = layer(1280)
  const ctx = pen(canvas)
  paintCookie(ctx, project, texture, withMat)
  decorate(pen(ink), project, project.marks)
  ctx.drawImage(ink, 0, 0, dimension, dimension)
  return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob)
    else reject(new Error('The cookie image could not be exported.'))
  }, 'image/png'))
}
