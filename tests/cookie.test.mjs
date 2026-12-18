import assert from 'node:assert/strict'
import test from 'node:test'
import { appendPoint, beadRadius, samples, starBorder, starPoints } from '../src/cookie/geometry.ts'
import { defaults, dimension, markLimit, normalize, point, pointLimit } from '../src/cookie/model.ts'
import { recipeProject, recipes } from '../src/cookie/presets.ts'
import { embedSnippet, testPage } from '../src/studio/export.ts'
import { commit, history, redo, undo } from '../src/studio/history.ts'
import { packProject, unpackProject } from '../src/studio/project.ts'

test('project normalization keeps the shape and decoration data within its supported bounds', () => {
  const clean = normalize({
    title: '  Winter   cookie  ', greeting: '', shape: 'constructor', dough: 'cocoa', mat: 'pine',
    canDecorate: false,
    marks: [
      { kind: 'icing', color: '#AEEEDD', width: 999, points: [{ x: -4, y: 680, force: 9 }, { x: null, y: 1 }] },
      { kind: 'pearl', size: 2, color: 'rgb(5,6,7)', point: { x: 140.254, y: 152 } },
      { kind: 'erase', width: 12, points: [] },
      { kind: 'unknown', points: [{ x: 2, y: 2 }] },
    ],
  })
  assert.equal(clean.title, 'Winter cookie')
  assert.equal(clean.greeting, '')
  assert.equal(clean.shape, 'star')
  assert.equal(clean.dough, 'cocoa')
  assert.equal(clean.mat, 'night')
  assert.equal(clean.canDecorate, false)
  assert.deepEqual(clean.marks, [
    { kind: 'icing', color: '#aeeedd', width: 44, points: [{ x: 0, y: 640, force: 1 }] },
    { kind: 'pearl', size: 4, color: '#fff3db', point: { x: 140.25, y: 152, force: .55 } },
  ])
})

test('stroke input drops jitter and keeps the latest tip after a long drawing session', () => {
  const line = [point(200, 200)]
  assert.equal(appendPoint(line, point(200.9, 200)), false)
  for (let index = 0; index < 1100; index++) {
    appendPoint(line, point(170 + index % 151 * 2, 200))
  }
  assert.ok(line.length <= pointLimit)
  assert.deepEqual(line[0], point(200, 200))
  assert.deepEqual(line.at(-1), point(170 + 1099 % 151 * 2, 200))
  const pearl = { kind: 'pearl', point: point(320, 320), size: 8, color: '#f48f9e' }
  assert.equal(normalize({ marks: Array(markLimit + 12).fill(pearl) }).marks.length, markLimit)
})

test('smoothed piping preserves endpoints, transitions pressure, and respects a tap', () => {
  const line = [point(160, 320, .2), point(280, 270, .85), point(350, 350, 1)]
  const path = samples(line)
  assert.deepEqual(path[0], line[0])
  assert.deepEqual(path.at(-1), line.at(-1))
  assert.ok(path.length > 10)
  assert.ok(path.every(({ force }) => force >= .2 && force <= 1))
  assert.deepEqual(samples([line[0]]), [line[0]])
  assert.ok(beadRadius(22, 1) > beadRadius(22, .15) * 1.65)
  assert.ok(beadRadius(5, .55) < beadRadius(22, .55))
})

test('the preset star border closes and fits inside its cutter tips', () => {
  const cutter = starPoints()
  const outline = starBorder()
  assert.equal(cutter.length, 10)
  assert.deepEqual(outline[0], outline.at(-1))
  assert.ok(Math.min(...outline.map(p => p.y)) > Math.min(...cutter.map(p => p.y)) + 30)
  assert.ok(outline.every(({ x, y }) => x > 0 && y > 0 && x < dimension && y < dimension))
})

test('four finished recipes produce independent project records', () => {
  const projects = recipes.map(recipeProject)
  assert.equal(new Set(projects.map(project => project.shape)).size, 4)
  for (const project of projects) {
    assert.ok(project.marks.some(mark => mark.kind === 'icing'))
    assert.ok(project.marks.some(mark => mark.kind === 'pearl'))
    assert.deepEqual(unpackProject(packProject(project)), project)
  }
  projects[0].marks.length = 0
  assert.ok(recipeProject().marks.length > 0)
})

test('undo and redo preserve snapshots including eraser operations and branch on new work', () => {
  const first = recipeProject()
  const erase = { kind: 'erase', width: 23, points: [point(320, 320)] }
  const erased = { ...first, marks: [...first.marks, erase] }
  const start = history(first)
  const edited = commit(start, erased)
  const restored = undo(edited)
  assert.equal(restored.present, first)
  assert.equal(redo(restored).present, erased)
  assert.deepEqual(commit(restored, { ...first, shape: 'tree' }).future, [])
  assert.equal(start.present.marks.some(mark => mark.kind === 'erase'), false)
  let current = start
  for (let index = 0; index < 63; index++) current = commit(current, { ...first, title: 'Cookie ' + index })
  assert.equal(current.past.length, 50)
})

test('versioned projects reject incompatible documents and preserve a blank cookie', () => {
  const project = { ...defaults, shape: 'mitten', title: 'Winter Blank', canDecorate: false }
  assert.deepEqual(unpackProject(packProject(project)), project)
  const file = JSON.parse(packProject(project))
  assert.throws(() => unpackProject(JSON.stringify({ ...file, kind: 'other' })), /project JSON/)
  assert.throws(() => unpackProject(JSON.stringify({ ...file, dimension: 400 })), /project JSON/)
  assert.throws(() => unpackProject(JSON.stringify({ ...file, project: { ...project, shape: 'somewhere' } })), /project JSON/)
})

test('portable embed markup validates its URL and target and escapes inline closing tags', () => {
  const snippet = embedSnippet('/assets/gingerbread.js?v=1&edition=2', 'cookie-2')
  assert.match(snippet, /src="\/assets\/gingerbread\.js\?v=1&amp;edition=2" data-target="#cookie-2"/)
  assert.throws(() => embedSnippet('javascript:alert(1)', 'cookie'), /HTTP/)
  assert.throws(() => embedSnippet('/assets/gingerbread.js', 'a " onclick'), /element ID/)
  const html = testPage('window.echo = "</script>";')
  assert.ok(html.includes('window.echo = "<\\/script>";'))
  assert.ok(html.includes('data-target="#gingerbread-mount"'))
  assert.ok(html.includes('new-year-gingerbread:finished'))
})
