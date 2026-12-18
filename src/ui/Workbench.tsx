import { useEffect, useRef } from 'react'
import { CircleDot, Download, Eraser, Redo2, Settings2, Undo2, Wand2 } from 'lucide-react'
import { cutter } from '../cookie/geometry.ts'
import { dimension, doughs, mats, shapes, swatches, type Brush, type Dough, type Mark, type Mat, type Project, type Shape } from '../cookie/model.ts'
import { mountPainter } from '../cookie/painter.ts'
import { recipeProject, recipes } from '../cookie/presets.ts'

const tools = [
  { id: 'icing', label: 'Pipe', icon: Wand2, help: 'Drag to pipe icing. Tap to add a drop.' },
  { id: 'pearl', label: 'Pearls', icon: CircleDot, help: 'Tap the cookie to place a sugar pearl.' },
  { id: 'erase', label: 'Erase', icon: Eraser, help: 'Drag over icing or pearls to lift them off the cookie.' },
] as const

function ShapeIcon({ shape }: { shape: Shape }) {
  const thumbnail = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = thumbnail.current!.getContext('2d')!
    const scale = 68 / dimension
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, dimension, dimension)
    const crust = ctx.createLinearGradient(140, 80, 455, 590)
    crust.addColorStop(0, '#f7d49f')
    crust.addColorStop(.58, '#c47c4c')
    crust.addColorStop(1, '#8a4938')
    ctx.fillStyle = crust
    ctx.strokeStyle = '#9b6047'
    ctx.lineWidth = 9
    ctx.fill(cutter(shape))
    ctx.stroke(cutter(shape))
  }, [shape])
  return <canvas ref={thumbnail} width={68} height={68} className="shape-icon" aria-hidden="true" />
}

export function Controls({ project, brush, change, setBrush, openSettings }: {
  project: Project; brush: Brush; change: (project: Project) => void; setBrush: (brush: Brush) => void; openSettings: () => void
}) {
  const active = tools.find(tool => tool.id === brush.tool)!
  const patch = (next: Partial<Brush>) => setBrush({ ...brush, ...next })

  return <aside className="control-stack" aria-label="Cookie workshop">
    <section className="sheet">
      <div className="control-heading">
        <h2>Decorate</h2>
        <button type="button" className="icon-button" aria-label="Cookie settings" title="Cookie settings" onClick={openSettings}>
          <Settings2 size={17} aria-hidden="true" />
        </button>
      </div>
      <div className="tool-list" role="group" aria-label="Decorating tool">
        {tools.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={brush.tool === id} onClick={() => patch({ tool: id })}>
          <Icon size={18} aria-hidden="true" /> {label}
        </button>)}
      </div>
      <p className="tool-help">{active.help}</p>
      <div className="swatch-row">
        <div className="swatches" role="group" aria-label="Icing colors">
          {swatches.map(({ title, color }) => <button key={title} type="button" aria-label={title + ' icing'} aria-pressed={brush.color === color}
            disabled={brush.tool === 'erase'} title={title} style={{ backgroundColor: color }} onClick={() => patch({ color })} />)}
        </div>
        <label className="custom-color" title="Custom icing color">
          <input type="color" aria-label="Custom icing color" value={brush.color}
            disabled={brush.tool === 'erase'} onChange={event => patch({ color: event.currentTarget.value })} />
        </label>
      </div>
      <label className="brush-width">
        <span>Size <output>{brush.width}</output></span>
        <input aria-label="Brush size" type="range" min="2" max="44" value={brush.width} onChange={event => patch({ width: event.currentTarget.valueAsNumber })} />
      </label>
      <label className="check"><input type="checkbox" checked={brush.pressure} onChange={event => patch({ pressure: event.currentTarget.checked })} />
        Use stylus pressure
      </label>
    </section>

    <section className="sheet recipe-sheet">
      <h2>Cookie cutter</h2>
      <div className="shape-list" role="group" aria-label="Cookie shape">
        {Object.entries(shapes).map(([id, name]) => <button key={id} type="button" aria-label={name} aria-pressed={project.shape === id}
          onClick={() => { if (id !== project.shape) change({ ...project, shape: id as Shape }) }}>
          <ShapeIcon shape={id as Shape} />{id === 'person' ? 'Person' : name}
        </button>)}
      </div>
      <div className="pair">
        <div className="field">
          <label htmlFor="dough">Dough</label>
          <select id="dough" value={project.dough} onChange={event => change({ ...project, dough: event.currentTarget.value as Dough })}>
            {Object.entries(doughs).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="mat">Baking mat</label>
          <select id="mat" value={project.mat} onChange={event => change({ ...project, mat: event.currentTarget.value as Mat })}>
            {Object.entries(mats).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
      </div>
      <div className="field recipe">
        <label htmlFor="recipe">Starting design</label>
        <select id="recipe" value="" onChange={event => {
          const key = event.currentTarget.value
          if (!key) return
          if (key === 'blank') change({ ...project, title: 'Untitled Cookie', marks: [] })
          else change({ ...recipeProject(recipes[Number(key) - 1]), greeting: project.greeting, canDecorate: project.canDecorate })
        }}>
          <option value="">Choose a design</option>
          {recipes.map(({ name }, index) => <option key={name} value={index + 1}>{name}</option>)}
          <option value="blank">Blank cookie</option>
        </select>
      </div>
    </section>
  </aside>
}

export function Counter({ project, brush, status, mark, report, undo, redo, canUndo, canRedo, clear, png }: {
  project: Project; brush: Brush; status: string; mark: (mark: Mark) => void; report: (message: string) => void
  undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean; clear: () => void; png: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const painter = useRef<ReturnType<typeof mountPainter> | null>(null)
  const initial = useRef({ project, brush })
  const callback = useRef(mark)
  useEffect(() => { callback.current = mark }, [mark])
  useEffect(() => {
    const mounted = mountPainter(canvas.current!, initial.current.project, initial.current.brush, {
      onCommit: next => callback.current(next), status: report,
    })
    painter.current = mounted
    return () => { mounted.destroy(); painter.current = null }
  }, [report])
  useEffect(() => { painter.current?.project(project) }, [project])
  useEffect(() => { painter.current?.brush(brush) }, [brush])

  return <section className="counter" aria-label="Cookie preview">
    <div className="counter-top">
      <div><h2>{project.title}</h2><p>{doughs[project.dough]} gingerbread</p></div>
      <div className="toolbar">
        <button className="dark-icon" type="button" disabled={!canUndo} aria-label="Undo" title="Undo" onClick={undo}><Undo2 size={17} aria-hidden="true" /></button>
        <button className="dark-icon" type="button" disabled={!canRedo} aria-label="Redo" title="Redo" onClick={redo}><Redo2 size={17} aria-hidden="true" /></button>
        <button className="dark-button" type="button" disabled={!project.marks.length} onClick={clear}>Clear icing</button>
      </div>
    </div>
    <canvas className="cookie-canvas" ref={canvas} aria-describedby="canvas-help" />
    <div className="counter-foot">
      <div>
        <p id="canvas-help">Arrow keys move the tip. Space starts or finishes a line.</p>
        <p className="activity" role="status">{status}</p>
      </div>
      <button className="button png" type="button" onClick={png}><Download size={17} aria-hidden="true" /> PNG</button>
    </div>
  </section>
}
