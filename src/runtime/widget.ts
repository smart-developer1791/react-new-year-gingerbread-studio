import { defaultBrush, markLimit, normalize, swatches, type Brush, type Mark, type Tool } from '../cookie/model.ts'
import { mountPainter } from '../cookie/painter.ts'
import { makePng } from '../cookie/render.ts'
import { download } from '../studio/file.ts'
import { commit, history, redo, undo } from '../studio/history.ts'
import stylesheet from './widget.css?inline'

const templateText = [
  '<section class="bakery" aria-label="New Year gingerbread cookie">',
  '<header><h2></h2></header>',
  '<canvas class="cookie" aria-describedby="bake-instructions"></canvas>',
  '<div class="bake-editor">',
  '<div class="bake-tools" role="group" aria-label="Decorating tool">',
  '<button type="button" data-tool="icing" aria-pressed="true">Pipe</button>',
  '<button type="button" data-tool="pearl" aria-pressed="false">Pearls</button>',
  '<button type="button" data-tool="erase" aria-pressed="false">Erase</button>',
  '</div><div class="bake-brush">',
  '<div class="bake-palette" role="group" aria-label="Icing colors"></div>',
  '<label class="width">Size <input class="bake-size" type="range" min="2" max="44" value="10"></label>',
  '</div></div>',
  '<div class="bake-actions">',
  '<div class="bake-history"><button type="button" class="bake-undo">Undo</button>',
  '<button type="button" class="bake-redo">Redo</button>',
  '<button type="button" class="bake-reset">Reset</button></div>',
  '<div><button type="button" class="bake-png">Save PNG</button>',
  '<button type="button" class="bake-done">Done</button></div></div>',
  '<p id="bake-instructions"></p><p class="bake-status" role="status"></p>',
  '<div class="bake-greeting" role="status" hidden></div></section>',
].join('')

export const finishedEvent = 'new-year-gingerbread:finished'

export function mountCookie(host: HTMLElement, value: unknown, nonce?: string) {
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = stylesheet
  if (nonce) style.nonce = nonce
  const template = document.createElement('template')
  template.innerHTML = templateText
  root.replaceChildren(style, template.content)
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  const base = normalize(value)
  let session = history(base)
  let brush = { ...defaultBrush }
  let done = false
  let busy = false
  const controller = new AbortController()
  const listen = { signal: controller.signal }
  const status = (message: string) => { find('.bake-status').textContent = message }
  const finish = find<HTMLButtonElement>('.bake-done')
  const png = find<HTMLButtonElement>('.bake-png')
  const turnBack = find<HTMLButtonElement>('.bake-undo')
  const turnForward = find<HTMLButtonElement>('.bake-redo')
  const reset = find<HTMLButtonElement>('.bake-reset')
  const greet = find('.bake-greeting')
  const colorList: HTMLButtonElement[] = []
  const tools = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-tool]'))
  const note = find('#bake-instructions')
  find('h2').textContent = base.title
  find('.bake-editor').hidden = find('.bake-history').hidden = finish.hidden = !base.canDecorate
  greet.textContent = base.greeting
  note.textContent = base.canDecorate ? 'Drag to pipe icing or erase, or tap to place a pearl. Choose Done when you’re ready.' : ''
  note.hidden = !base.canDecorate

  function sync() {
    turnBack.disabled = !session.past.length
    turnForward.disabled = !session.future.length
    reset.disabled = session.present === base
    finish.disabled = done
    greet.hidden = !base.greeting || (base.canDecorate && !done)
  }

  function apply(next: typeof session) {
    if (session === next) return
    session = next
    done = false
    painter.project(session.present)
    sync()
  }

  function add(mark: Mark) {
    const project = session.present
    if (project.marks.length >= markLimit) return
    apply(commit(session, { ...project, marks: [...project.marks, mark] }))
    status(mark.kind === 'pearl' ? 'Pearl placed.' : mark.kind === 'erase' ? 'Icing erased.' : 'Icing added.')
  }

  const painter = mountPainter(find<HTMLCanvasElement>('.cookie'), base, brush, {
    onCommit: base.canDecorate ? add : undefined, status,
  })

  function select(next: Partial<Brush>) {
    brush = { ...brush, ...next }
    painter.brush(brush)
    for (const button of tools) button.setAttribute('aria-pressed', String(button.dataset.tool === brush.tool))
    for (const button of colorList) {
      button.setAttribute('aria-pressed', String(button.dataset.color === brush.color))
      button.disabled = brush.tool === 'erase'
    }
    status('')
  }

  for (const button of tools) button.addEventListener('click', () => select({ tool: button.dataset.tool as Tool }), listen)
  for (const { title, color } of swatches) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.color = color
    button.setAttribute('aria-label', title + ' icing')
    button.style.setProperty('--swatch', color)
    button.addEventListener('click', () => select({ color }), listen)
    colorList.push(button)
    find('.bake-palette').append(button)
  }
  find<HTMLInputElement>('.bake-size').addEventListener('input', event => {
    select({ width: (event.currentTarget as HTMLInputElement).valueAsNumber })
  }, listen)
  turnBack.addEventListener('click', () => { apply(undo(session)); status('Last change undone.') }, listen)
  turnForward.addEventListener('click', () => { apply(redo(session)); status('Change restored.') }, listen)
  reset.addEventListener('click', () => { apply(history(base)); status('Cookie reset.') }, listen)
  png.addEventListener('click', async () => {
    if (busy) return
    busy = png.disabled = true
    try {
      const file = await makePng(session.present, false)
      if (!controller.signal.aborted) {
        download(file, 'gingerbread-cookie.png')
        status('PNG ready.')
      }
    } catch (problem) {
      status((problem as Error).message)
    } finally { busy = png.disabled = false }
  }, listen)
  finish.addEventListener('click', () => {
    done = true
    sync()
    status(base.greeting ? '' : 'Cookie finished.')
    const { shape, title, marks } = session.present
    const icing = marks.filter(mark => mark.kind === 'icing').length
    const pearls = marks.filter(mark => mark.kind === 'pearl').length
    host.dispatchEvent(new CustomEvent(finishedEvent, { bubbles: true, composed: true, detail: { title, shape, icing, pearls } }))
  }, listen)
  select({})
  sync()

  return {
    destroy() {
      controller.abort()
      painter.destroy()
      root.replaceChildren()
    },
  }
}
