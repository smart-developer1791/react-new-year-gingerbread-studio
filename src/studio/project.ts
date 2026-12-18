import { dimension, normalize, record, shapes, type Project } from '../cookie/model.ts'
import { recipeProject } from '../cookie/presets.ts'

const key = 'new-year-gingerbread/draft/v1'
const kind = 'new-year-gingerbread'
export const projectFileLimit = 6_000_000

export function packProject(project: Project) {
  return JSON.stringify({ kind, version: 1, dimension, project: normalize(project) }) + '\n'
}

export function unpackProject(source: string) {
  const file = record(JSON.parse(source))
  const project = record(file.project)
  if (file.kind !== kind || file.version !== 1 || file.dimension !== dimension || typeof project.title !== 'string' ||
    !project.title.trim() || typeof project.shape !== 'string' || !Object.hasOwn(shapes, project.shape) || !Array.isArray(project.marks)) {
    throw new Error('Choose a Gingerbread Studio project JSON file.')
  }
  return normalize(project)
}

export function readDraft() {
  try {
    const saved = localStorage.getItem(key)
    if (saved) return unpackProject(saved)
  } catch {
    // The studio can also open a fresh draft when storage is unavailable.
  }
  return recipeProject()
}

export function saveDraft(project: Project) {
  try { localStorage.setItem(key, packProject(project)) } catch { /* Storage is optional. */ }
}
