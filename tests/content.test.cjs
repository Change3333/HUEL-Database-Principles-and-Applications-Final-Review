const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const read = (f) => fs.readFileSync(join(__dirname, '..', f), 'utf8')
const getBank = async () => (await import('../scripts/shared.mjs')).loadBank()
test('Six chapters, all schedule references and three papers are complete', async () => {
  const { qs, sql, chap, days, exams, mainids, pages, nfitems } = await getBank()
  assert.equal(chap.length, 7)
  assert.equal(days.length, 7)
  assert.equal(pages.length, 11)
  assert.equal(nfitems.length, 5)
  const ids = Object.keys(qs).filter((k) => k.startsWith('L'))
  for (let i = 1; i <= 6; i++)
    for (const type of ['单选', '判断']) {
      assert.equal(
        ids.filter((k) => qs[k].ch === i && qs[k].type === type).length,
        type === '单选' ? 15 : 9,
      )
    }
  assert.equal(new Set(Object.values(qs).map((q) => q.t)).size, Object.keys(qs).length)
  assert.equal(mainids.length, 46)
  assert.equal(new Set([...mainids, ...exams.A.ids, ...exams.B.ids, ...ids]).size, 260)
  for (const [code, t] of Object.entries(exams)) {
    assert.equal(new Set(t.ids).size, t.ids.length)
    assert.equal(t.ids.filter((k) => qs[k]).length, code === 'D' ? 14 : 30)
    assert.equal(t.ids.filter((k) => sql[k]).length, code === 'D' ? 3 : 5)
  }
})
test('Every supplied SQL solution passes and common near misses fail', async () => {
  const { sql, schemas } = await getBank()
  const initSqlJs = require('sql.js')
  const wasm = fs.readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm')).toString('base64')
  const load = new Function(
    'initSqlJs',
    'self',
    read('src/judge.js').replace('__WASM__', wasm) + '\nreturn grade',
  )
  const grade = load(initSqlJs, {})
  let passed = 0
  for (const q of Object.values(sql)) {
    if (q.kind === 'manual') continue
    const result = await grade(q, schemas[q.seed], q.ref)
    assert.equal(result.ok, true, q.id + ' ' + result.msg)
    if (q.kind === 'query') {
      assert.equal(result.preview.columns.length, q.size, q.id)
      assert.equal(result.preview.values.length, q.count, q.id)
    }
    const bad = await grade(q, schemas[q.seed], 'SELECT 1;')
    assert.equal(bad.ok, false, q.id)
    passed++
  }
  assert.equal(passed, 46)
  const wrong = {
    D5: 'SELECT Sname FROM Student WHERE 1=0',
    D3: "SELECT s.Sname FROM Student s WHERE NOT EXISTS (SELECT 1 FROM SC x WHERE x.Cno='C1')",
    E1: 'SELECT Cno,AVG(Grade), COUNT(Grade) FROM SC GROUP BY Cno HAVING AVG(Grade)>80',
    T5: 'SELECT s.Sno,s.Sname,COUNT(*) FROM Student s LEFT JOIN SC x ON s.Sno=x.Sno GROUP BY s.Sno,s.Sname ORDER BY s.Sno',
    T13: "SELECT Sno,Grade FROM SC WHERE Cno='C1' ORDER BY Grade DESC LIMIT 1",
    X3: "SELECT Sno,Sname FROM Student WHERE Sno NOT IN (SELECT Sno FROM SC WHERE Cno='C2')",
    B1: "SELECT Sname,Sage FROM Student WHERE Sdept='CS' ORDER BY Sage",
    B3: "SELECT Sname,Sdept FROM Student WHERE Sname LIKE '%晨%'",
    A2: sql.A2.ref.replace('BETWEEN 0 AND 100', 'BETWEEN 0 AND 101'),
    T4: 'DELETE FROM SC WHERE Grade IS NULL',
  }
  for (const [id, ans] of Object.entries(wrong))
    assert.equal((await grade(sql[id], schemas[0], ans)).ok, false, id)
})
test('Closure and minimal keys cover the five interactive examples', async () => {
  const { nfitems } = await getBank()
  const script = read('src/theory.js')
  const context = {}
  vm.runInNewContext(script, context)
  const expected = [['AB'], ['AC', 'BC'], ['A'], ['SJ', 'ST'], ['A', 'B']]
  nfitems.forEach(([attrs, dependencies], i) => {
    const f = dependencies.split(' ').map((d) => d.split('>'))
    assert.deepEqual([...context.keysOf(attrs, f)], expected[i])
  })
})
test('Portable build contains the local engine and omits the cloud transport', async () => {
  const { makePack } = await import('../scripts/shared.mjs')
  const pack = makePack()
  assert(pack.workerSrc.length > 900000)
  assert(!pack.workerSrc.includes('__WASM__'))
  assert(!/api\/progress|netlify\.app|#join=/i.test(pack.reviewScript))
  assert(!/<\/script/i.test(pack.appdata))
})
