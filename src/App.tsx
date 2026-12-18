import { useEffect, useState } from 'react'
import { Code2, Cookie, FlaskConical, FolderOpen } from 'lucide-react'
import { defaultBrush, markLimit, type Mark, type Project } from './cookie/model.ts'
import { commit, history, redo, undo } from './studio/history.ts'
import { readDraft, saveDraft } from './studio/project.ts'
import { ExportDialog, PngDialog, ProjectDialog, SettingsDialog, TestDialog } from './ui/Dialogs.tsx'
import { Controls, Counter } from './ui/Workbench.tsx'

type Panel = 'project' | 'test' | 'export' | 'settings' | 'png'

export default function App() {
  const [edits, setEdits] = useState(() => history(readDraft()))
  const [brush, setBrush] = useState(defaultBrush)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [status, setStatus] = useState('')
  const { present: project, past, future } = edits
  const close = () => setPanel(null)

  useEffect(() => {
    const timer = window.setTimeout(() => saveDraft(project), 180)
    const flush = () => saveDraft(project)
    window.addEventListener('pagehide', flush)
    return () => { window.clearTimeout(timer); window.removeEventListener('pagehide', flush) }
  }, [project])

  function change(next: Project) {
    setEdits(current => commit(current, next))
    setStatus('')
  }

  function add(mark: Mark) {
    setEdits(current => {
      const currentProject = current.present
      return currentProject.marks.length < markLimit
        ? commit(current, { ...currentProject, marks: [...currentProject.marks, mark] })
        : current
    })
    setStatus(mark.kind === 'pearl' ? 'Pearl placed.' : mark.kind === 'erase' ? 'Icing erased.' : 'Icing added.')
  }

  return <>
    <header className="topbar">
      <div className="shell topbar-inner">
        <div className="brand"><span className="brand-icon"><Cookie size={22} aria-hidden="true" /></span> Gingerbread Studio</div>
        <nav className="toolbar top-actions" aria-label="Project actions">
          <button className="button quiet" type="button" onClick={() => setPanel('project')}><FolderOpen size={17} aria-hidden="true" /> Project</button>
          <button className="button" type="button" onClick={() => setPanel('test')}><FlaskConical size={17} aria-hidden="true" /> Test embed</button>
          <button className="button filled" type="button" onClick={() => setPanel('export')}><Code2 size={17} aria-hidden="true" /> Export widget</button>
        </nav>
      </div>
    </header>
    <main className="shell main">
      <div className="hero">
        <h1>The icing counter<span>.</span></h1>
        <p>Decorate a gingerbread cookie for the new year.</p>
      </div>
      <div className="workbench">
        <Counter project={project} brush={brush} status={status} mark={add} report={setStatus}
          canUndo={!!past.length} canRedo={!!future.length}
          undo={() => { setEdits(undo); setStatus('Last change undone.') }}
          redo={() => { setEdits(redo); setStatus('Change restored.') }}
          clear={() => change({ ...project, marks: [] })} png={() => setPanel('png')} />
        <Controls project={project} brush={brush} change={change} setBrush={setBrush} openSettings={() => setPanel('settings')} />
      </div>
    </main>
    {panel === 'settings' && <SettingsDialog project={project} close={close} change={change} />}
    {panel === 'png' && <PngDialog project={project} close={close} />}
    {panel === 'project' && <ProjectDialog project={project} close={close} load={change} />}
    {panel === 'test' && <TestDialog project={project} close={close} />}
    {panel === 'export' && <ExportDialog project={project} close={close} />}
  </>
}
