import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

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
const files = ['core', 'plan', 'theory', 'chapters', 'practice', 'exam', 'dashboard', 'start']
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
  for (const day of days) {
    assert.equal(
      day.blocks.reduce((n, t) => n + t.mins, 0),
      300,
    )
    for (const b of day.blocks) {
      if (b.act === 's' || b.act === 'q')
        assert(
          b.arg.every((k) => (b.act === 's' ? sql[k] : qs[k])),
          b.t,
        )
      if (b.act === 'exam' || b.act === 'report') assert(exams[b.arg])
      if (b.act === 'page') assert(pages[b.arg])
    }
  }
  for (const x of Object.values(exams))
    assert(
      x.ids.every((k) => qs[k] || (sql[k] && sql[k].kind !== 'manual')),
      x.title,
    )
  return { qs, sql, chap, days, exams, pages, schemas, mainids, nfitems }
}
export function makePack(remote = false) {
  const db = loadBank()
  db.license = licenses(remote ? ['sql.js', 'jsqr', 'fflate'] : ['sql.js'])
  const wasm = fs.readFileSync(full('node_modules/sql.js/dist/sql-wasm.wasm')).toString('base64')
  const workerSrc =
    read('node_modules/sql.js/dist/sql-wasm.js') + '\n;\n' + read('src/judge.js').replace('__WASM__', wasm)
  const reviewScript = files.map((k) => read('src/' + k + '.js')).join('\n;\n')
  const reviewStyle = read('src/base.css') + '\n' + read('src/mobile.css')
  for (const code of [workerSrc, reviewScript]) {
    new vm.Script(code)
    assert(!/<\/script/i.test(code), 'Unsafe inline HTML delimiter')
  }
  return { appdata: scriptBody(JSON.stringify(db)), workerSrc, reviewScript, reviewStyle }
}
