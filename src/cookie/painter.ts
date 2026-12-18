import { appendPoint, beadRadius, cutter } from './geometry.ts'
import { clamp, dimension, markLimit, point, shapes, type Brush, type Mark, type Point, type Project } from './model.ts'
import { decorate, layer, loadTexture, paintCookie, pen } from './render.ts'

type Options = { onCommit?: (mark: Mark) => void; status?: (message: string) => void }
type Line = Extract<Mark, { kind: 'icing' | 'erase' }>
const arrows: Record<string, [number, number]> = { ArrowUp: [0,-1], ArrowRight: [1,0], ArrowDown: [0,1], ArrowLeft: [-1,0] }

export function mountPainter(canvas: HTMLCanvasElement, initial: Project, firstBrush: Brush, options: Options = {}) {
  const events = new AbortController()
  const listen = { signal: events.signal }
  const base = layer(dimension)
  const ink = layer(dimension)
  const pick = layer(1).getContext('2d')!
  const interactive = !!options.onCommit
  let scratch: HTMLCanvasElement | undefined
  let project = initial
  let brush = firstBrush
  let texture: ImageBitmap | null = null
  let cursor: Point | undefined
  let pending: Line | undefined
  let pointer: number | undefined
  let rect: DOMRect | undefined
  let keyboard = false
  let frame = 0

  const clear = (ctx: CanvasRenderingContext2D) => ctx.clearRect(0, 0, dimension, dimension)
  const inside = (at: Point) => pick.isPointInPath(cutter(project.shape), at.x, at.y)
  const diameter = () => clamp(brush.width * 1.53, 4, 28)
  const radius = (at: Point) => brush.tool === 'pearl' ? diameter() / 2 : beadRadius(brush.width, at.force)

  canvas.dataset.editable = String(interactive)
  if (interactive) canvas.tabIndex = 0

  function label() {
    canvas.setAttribute('aria-label', shapes[project.shape] + ' gingerbread cookie' +
      (interactive ? '. Use arrow keys to move and Space to paint.' : '.'))
  }

  function draw() {
    frame = 0
    const ctx = pen(canvas)
    clear(ctx)
    ctx.drawImage(base, 0, 0, dimension, dimension)
    if (pending?.kind === 'erase') {
      scratch ??= layer(ink.width)
      if (scratch.width !== ink.width) scratch.width = scratch.height = ink.width
      const extra = pen(scratch)
      clear(extra)
      extra.drawImage(ink, 0, 0, dimension, dimension)
      decorate(extra, project, [pending])
      ctx.drawImage(scratch, 0, 0, dimension, dimension)
    } else {
      ctx.drawImage(ink, 0, 0, dimension, dimension)
      if (pending) decorate(ctx, project, [pending])
    }
    if (texture && !canvas.dataset.texture) canvas.dataset.texture = 'ready'
    if (!cursor || (!keyboard && (!inside(cursor) || pending))) return
    const r = Math.max(4, radius(cursor))
    ctx.beginPath()
    ctx.arc(cursor.x, cursor.y, r, 0, Math.PI * 2)
    ctx.lineWidth = 2.45
    ctx.strokeStyle = '#282135'
    ctx.stroke()
    ctx.lineWidth = 1.05
    ctx.strokeStyle = '#fff6e6'
    if (brush.tool === 'erase') ctx.setLineDash([3, 3])
    ctx.stroke()
    ctx.setLineDash([])
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function present() {
    if (frame) cancelAnimationFrame(frame)
    draw()
  }

  function paintBase() {
    const ctx = pen(base)
    clear(ctx)
    paintCookie(ctx, project, texture, true)
    request()
  }

  function paintInk() {
    const ctx = pen(ink)
    clear(ctx)
    decorate(ctx, project, project.marks)
    request()
  }

  function resize() {
    const width = canvas.clientWidth
    if (!width) return
    const pixels = Math.min(1152, Math.max(1, Math.round(width * Math.min(devicePixelRatio || 1, 2))))
    if (base.width === pixels && canvas.width === pixels) return
    canvas.width = canvas.height = base.width = base.height = ink.width = ink.height = pixels
    paintBase()
    paintInk()
    present()
  }

  function fromEvent(event: PointerEvent, bounds: DOMRect) {
    const force = brush.pressure && event.pointerType === 'pen' && event.pressure > 0 ? event.pressure : .55
    return point((event.clientX - bounds.left) * dimension / bounds.width,
      (event.clientY - bounds.top) * dimension / bounds.height, force)
  }

  function begin(at: Point) {
    if (!inside(at)) {
      if (keyboard) options.status?.('Move onto the cookie before starting.')
      return false
    }
    if (project.marks.length >= markLimit) {
      options.status?.('This design is full. Undo a mark or clear the decorations to continue.')
      return false
    }
    if (brush.tool === 'pearl') {
      options.onCommit?.({ kind: 'pearl', size: diameter(), color: brush.color, point: at })
      return false
    }
    pending = brush.tool === 'erase'
      ? { kind: 'erase', width: brush.width, points: [at] }
      : { kind: 'icing', width: brush.width, color: brush.color, points: [at] }
    request()
    return true
  }

  function finish() {
    const mark = pending
    pending = undefined
    pointer = undefined
    rect = undefined
    if (mark) options.onCommit?.(mark)
    request()
  }

  function cancel() {
    const active = pointer
    pending = undefined
    pointer = undefined
    rect = undefined
    if (active !== undefined && canvas.hasPointerCapture(active)) canvas.releasePointerCapture(active)
    request()
  }

  if (interactive) {
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary || pointer !== undefined) return
      if (pending) cancel()
      canvas.focus({ preventScroll: true })
      const bounds = canvas.getBoundingClientRect()
      const at = fromEvent(event, bounds)
      keyboard = false
      cursor = event.pointerType === 'mouse' ? at : undefined
      if (begin(at)) {
        pointer = event.pointerId
        rect = bounds
        canvas.setPointerCapture(pointer)
      }
      request()
    }, listen)
    canvas.addEventListener('pointermove', event => {
      if (!event.isPrimary || (pointer !== undefined && event.pointerId !== pointer)) return
      const bounds = rect ?? canvas.getBoundingClientRect()
      keyboard = false
      cursor = event.pointerType === 'mouse' ? fromEvent(event, bounds) : undefined
      if (pending && pointer === event.pointerId) {
        const batch = event.getCoalescedEvents?.()
        for (const sample of batch?.length ? batch : [event]) appendPoint(pending.points, fromEvent(sample, bounds))
      }
      request()
    }, listen)
    canvas.addEventListener('pointerleave', () => { if (!keyboard) { cursor = undefined; request() } }, listen)
    canvas.addEventListener('pointerup', event => {
      if (event.pointerId !== pointer || !pending || !rect) return
      const last = fromEvent(event, rect)
      last.force = pending.points.at(-1)!.force
      appendPoint(pending.points, last)
      finish()
    }, listen)
    canvas.addEventListener('pointercancel', event => { if (pointer === event.pointerId) cancel() }, listen)
    canvas.addEventListener('lostpointercapture', event => { if (pointer === event.pointerId) cancel() }, listen)
    canvas.addEventListener('focus', () => {
      keyboard = true
      cursor ??= point(320, 320)
      request()
    }, listen)
    canvas.addEventListener('blur', () => {
      if (keyboard && pending) finish()
      keyboard = false
      cursor = undefined
      request()
    }, listen)
    canvas.addEventListener('keydown', event => {
      if (pointer !== undefined) return
      const offset = arrows[event.key]
      if (!offset && ![' ', 'Enter', 'Home', 'Escape'].includes(event.key)) return
      if (event.key === 'Escape' && !pending) return
      event.preventDefault()
      keyboard = true
      cursor ??= point(320, 320)
      if (offset) {
        const step = event.shiftKey ? 19 : 6
        cursor = point(cursor.x + offset[0] * step, cursor.y + offset[1] * step)
        if (pending) appendPoint(pending.points, cursor)
      } else if (event.key === 'Home') {
        if (pending) cancel()
        cursor = point(320, 320)
      } else if (event.key === 'Escape') cancel()
      else if (!event.repeat) {
        if (pending) finish()
        else begin(cursor)
      }
      request()
    }, listen)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  label()
  resize()
  void loadTexture().then(bitmap => {
    if (events.signal.aborted || !bitmap) return
    texture = bitmap
    paintBase()
    present()
  })

  return {
    project(next: Project) {
      const current = project
      if (next === current) return
      project = next
      const cutChanged = current.shape !== next.shape
      if (cutChanged || current.dough !== next.dough || current.mat !== next.mat) paintBase()
      if (cutChanged || current.marks !== next.marks) {
        cancel()
        const previous = current.marks
        const added = next.marks.length === previous.length + 1 && previous.every((mark, index) => mark === next.marks[index])
        if (!cutChanged && added) decorate(pen(ink), next, [next.marks.at(-1)!])
        else paintInk()
      }
      if (cutChanged) label()
    },
    brush(next: Brush) {
      if (next === brush) return
      brush = next
      cancel()
    },
    destroy() {
      events.abort()
      observer.disconnect()
      if (frame) cancelAnimationFrame(frame)
      if (pointer !== undefined && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    },
  }
}
