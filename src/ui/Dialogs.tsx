import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Copy, FileDown, Upload, X } from 'lucide-react'
import { normalize, type Project } from '../cookie/model.ts'
import { makePng } from '../cookie/render.ts'
import { scriptFile } from '../runtime/integration.ts'
import { embedSnippet, makeScript, scriptPath, targetId, testPage } from '../studio/export.ts'
import { download, downloadText } from '../studio/file.ts'
import { packProject, projectFileLimit, unpackProject } from '../studio/project.ts'

type Props = { project: Project; close: () => void }

function Dialog({ title, children, close, wide }: {
  title: string; children: ReactNode; close: () => void; wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const label = useId()
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} aria-labelledby={label} className={wide ? 'dialog wide' : 'dialog'} onCancel={close}>
    <header className="dialog-heading">
      <h2 id={label}>{title}</h2>
      <button className="icon-button" type="button" aria-label="Close dialog" onClick={close}><X size={21} aria-hidden="true" /></button>
    </header>
    {children}
  </dialog>
}

export function SettingsDialog({ project, close, change }: Props & { change: (project: Project) => void }) {
  const [draft, setDraft] = useState(project)
  return <Dialog title="Cookie settings" close={close}>
    <form className="dialog-body" onSubmit={event => {
      event.preventDefault()
      if (!draft.title.trim()) return
      change(normalize(draft))
      close()
    }}>
      <label className="field">Cookie title
        <input required maxLength={54} value={draft.title} onChange={event => setDraft({ ...draft, title: event.currentTarget.value })} />
      </label>
      <label className="field">New Year greeting
        <textarea rows={3} maxLength={150} value={draft.greeting} onChange={event => setDraft({ ...draft, greeting: event.currentTarget.value })} />
      </label>
      <label className="check"><input type="checkbox" checked={draft.canDecorate}
        onChange={event => setDraft({ ...draft, canDecorate: event.currentTarget.checked })} />
        Let website visitors decorate the cookie
      </label>
      <div className="toolbar"><button type="submit" className="button filled" disabled={!draft.title.trim()}>Apply settings</button></div>
    </form>
  </Dialog>
}

export function PngDialog({ project, close }: Props) {
  const [mat, includeMat] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <Dialog title="Save cookie image" close={close}>
    <div className="dialog-body">
      <p>Export a 1280 × 1280 PNG with the finished icing.</p>
      <label className="check"><input type="checkbox" checked={mat} onChange={event => includeMat(event.currentTarget.checked)} />
        Include the baking mat
      </label>
      <div className="toolbar">
        <button type="button" className="button filled" disabled={busy} onClick={async () => {
          setBusy(true)
          setError('')
          try { download(await makePng(project, mat), 'gingerbread-cookie.png') }
          catch (problem) { setError((problem as Error).message) }
          finally { setBusy(false) }
        }}><FileDown size={17} aria-hidden="true" /> {busy ? 'Rendering…' : 'Download PNG'}</button>
      </div>
      {error && <p className="notice" role="alert">{error}</p>}
    </div>
  </Dialog>
}

export function ProjectDialog({ project, close, load }: Props & { load: (project: Project) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  return <Dialog title="Project files" close={close}>
    <div className="dialog-body">
      <p>Save your editable cookie or reopen a Gingerbread Studio project.</p>
      <div className="toolbar">
        <button type="button" className="button filled"
          onClick={() => downloadText(packProject(project), 'application/json', 'gingerbread.project.json')}>
          <FileDown size={17} aria-hidden="true" /> Download project JSON
        </button>
        <button type="button" className="button" onClick={() => input.current?.click()}><Upload size={17} aria-hidden="true" /> Open JSON</button>
      </div>
      <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Open project JSON"
        onChange={async event => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (!file) return
          try {
            if (file.size > projectFileLimit) throw new Error('Choose a project JSON file under 6 MB.')
            load(unpackProject(await file.text()))
            close()
          } catch (problem) {
            setError(problem instanceof SyntaxError ? 'The file could not be read as JSON.' :
              problem instanceof Error ? problem.message : 'The project could not be opened.')
          }
        }} />
      {error && <p className="notice" role="alert">{error}</p>}
    </div>
  </Dialog>
}

export function ExportDialog({ project, close }: Props) {
  const [path, setPath] = useState(scriptPath)
  const [id, setId] = useState(targetId)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  let snippet = ''
  let issue = ''
  try { snippet = embedSnippet(path, id) } catch (problem) { issue = (problem as Error).message }
  return <Dialog title="Export widget" close={close}>
    <div className="dialog-body">
      <p>Upload the JavaScript file to your site and add this snippet where the cookie should appear.</p>
      <label className="field">Script path or URL
        <input spellCheck={false} value={path} onChange={event => { setPath(event.currentTarget.value); setStatus('') }} />
      </label>
      <label className="field">Element ID
        <input spellCheck={false} value={id} onChange={event => { setId(event.currentTarget.value); setStatus('') }} />
      </label>
      <label className="field">Embed code
        <textarea className="code" ref={field} rows={4} readOnly value={snippet} />
      </label>
      <div className="toolbar">
        <button type="button" className="button filled" disabled={busy} onClick={async () => {
          setBusy(true)
          setError('')
          try { downloadText(await makeScript(project), 'text/javascript', scriptFile) }
          catch (problem) { setError((problem as Error).message) }
          finally { setBusy(false) }
        }}><FileDown size={17} aria-hidden="true" /> {busy ? 'Preparing…' : 'Download JS'}</button>
        <button type="button" className="button" disabled={!snippet} onClick={async () => {
          try {
            await navigator.clipboard.writeText(snippet)
            setStatus('Embed code copied.')
          } catch {
            field.current?.focus()
            field.current?.select()
            setStatus('Embed code selected for copying.')
          }
        }}><Copy size={17} aria-hidden="true" /> Copy embed code</button>
      </div>
      {(issue || error) && <p className="notice" role="alert">{issue || error}</p>}
      {status && <p role="status">{status}</p>}
    </div>
  </Dialog>
}

export function TestDialog({ project, close }: Props) {
  const [page, setPage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void makeScript(project).then(script => {
      if (active) setPage(testPage(script))
    }).catch(problem => {
      if (active) setError(problem.message)
    })
    return () => { active = false }
  }, [project])

  return <Dialog title="Test on a plain HTML page" close={close} wide>
    <div className="dialog-body">
      <div className="test-tools">
        <p>Try decorating in a narrow container or open a standalone page offline.</p>
        <button type="button" className="button" disabled={!page}
          onClick={() => downloadText(page, 'text/html', 'gingerbread-test.html')}>
          <FileDown size={17} aria-hidden="true" /> Download test HTML
        </button>
      </div>
      {error && <p className="notice" role="alert">{error}</p>}
      {!error && !page && <p role="status">Preparing the test page…</p>}
      {page && <iframe className="test-frame" title="Standalone gingerbread test" sandbox="allow-scripts allow-downloads" srcDoc={page} />}
    </div>
  </Dialog>
}
