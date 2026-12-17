import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { assignLessons } from './lesson-map.mjs'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const full = (p) => path.resolve(root, p)
export const read = (p) => fs.readFileSync(full(p), 'utf8').replace(/\r\n/g, '\n')
export const write = (name, data, opts) => {
  const dst = full(name)
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  fs.writeFileSync(dst, data, opts)
}
const data = (name) => JSON.parse(read('data/' + name + '.json'))
const scriptBody = (s) => s.replace(/</g, '\\u003c')
const files = [
  'core',
  'plan',
  'theory',
  'chapters',
  'practice',
  'exam',
  'dashboard',
  'walkthroughs',
  'learn',
  'start',
]
export function licenses(deps) {
  return [
    'HUEL Database Review',
    read('LICENSE'),
    ...deps.map((dep) => {
      const folder = 'node_modules/' + dep + '/'
      const file = fs.readdirSync(full(folder)).find((n) => /^licen[sc]e/i.test(n))
      assert(file, 'Missing license for ' + dep)
      const v = JSON.parse(read(folder + 'package.json')).version
      return dep + ' ' + v + '\n' + read(folder + file)
    }),
  ].join('\n\n')
}
export function loadBank() {
  const qs = { ...data('chapters'), ...data('mocks') },
    sql = data('sql')
  const chap = ['', ...data('chapters-index')],
    days = data('plan'),
    lessons = data('lessons'),
    exams = data('exams')
  const pages = data('handbook'),
    schemas = data('databases'),
    nfitems = data('normalization')
  const mainids = Object.keys(sql).filter((k) => !k.startsWith('X') && !k.startsWith('Y'))
  for (const [id, q] of Object.entries(qs)) {
    assert(/^(?:L[1-6]-\d+|P[AB]\d+)$/.test(id), id)
    assert(Number.isInteger(q.ch) && q.ch > 0 && q.ch < chap.length, id)
    assert(q.o.length === (q.type === '单选' ? 4 : 2) && q.e && q.t && q.tag, id)
    assert('ABCDEF'.slice(0, q.o.length).includes(q.a) && q.a.length === 1, id)
  }
  for (const [id, q] of Object.entries(sql))
    assert(/^[A-Z]\d+$/.test(id) && id === q.id && schemas[q.seed] && q.ref && q.hint && q.t && q.e, id)
  const groups = [...lessons, ...days.flatMap((d) => d.reviews)]
  assert.equal(new Set(groups.map((b) => b.id)).size, groups.length)
  const pool = new Set([...Object.keys(data('chapters')), ...mainids])
  const used = new Set()
  for (const b of groups) {
    assert(Number.isInteger(b.id) && b.title && b.mins > 0, b.title)
    assert(b.ids.length && new Set(b.ids).size === b.ids.length, b.title)
    for (const k of b.ids) {
      assert(pool.has(k), b.title + ' / ' + k)
      used.add(k)
    }
  }
  assert.deepEqual(used, pool, 'Every chapter and SQL exercise needs a place in the course')
  assert.deepEqual(
    days.slice(0, 4).flatMap((d) => d.chapters),
    [1, 2, 3, 4, 5, 6],
  )
  assert(days.slice(4).every((d) => !d.chapters.length))
  for (const b of lessons) {
    assert(chap[b.ch] && b.ch === Math.trunc(b.id / 100), b.title)
    assert(b.ppt && b.body && b.hook && b.example && b.action, b.title)
  }
  for (const day of days) {
    assert(day.lead && day.title && day.reviews.every((r) => r.slot && r.focus && r.id >= 800))
    if (day.paper) assert(exams[day.paper])
  }
  for (const x of Object.values(exams))
    assert(
      x.ids.every((k) => qs[k] || (sql[k] && sql[k].kind !== 'manual')),
      x.title,
    )
  assignLessons({ lessons, days, qs, sql })
  return { qs, sql, chap, days, lessons, exams, pages, schemas, mainids, nfitems }
}
export function makePack(remote = false) {
  const db = loadBank()
  db.license = licenses(remote ? ['sql.js', 'jsqr', 'fflate'] : ['sql.js'])
  const wasm = fs.readFileSync(full('node_modules/sql.js/dist/sql-wasm.wasm')).toString('base64')
  const workerSrc =
    read('node_modules/sql.js/dist/sql-wasm.js') + '\n;\n' + read('src/judge.js').replace('__WASM__', wasm)
  const algebra = read('src/algebra.js').replace('__ALGEBRA_STYLE__', () =>
    JSON.stringify(read('src/algebra.css')),
  )
  const reviewScript = [...files.map((k) => read('src/' + k + '.js')), algebra].join('\n;\n')
  const reviewStyle = ['base', 'mobile', 'learn'].map((f) => read('src/' + f + '.css')).join('\n')
  for (const code of [workerSrc, reviewScript]) {
    new vm.Script(code)
    assert(!/<\/script/i.test(code), 'Unsafe inline HTML delimiter')
  }
  return { appdata: scriptBody(JSON.stringify(db)), workerSrc, reviewScript, reviewStyle }
}
