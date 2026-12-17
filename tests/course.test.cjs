const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const read = (f) => fs.readFileSync(join(__dirname, '..', f), 'utf8')
const getBank = async () => (await import('../scripts/shared.mjs')).loadBank()
function studyRun(bank, body) {
  const context = {
    ...bank,
    S: { day: 0, done: {}, attempt: {}, flags: {} },
    count: (a, f) => a.filter(f).length,
    assert,
    structuredClone,
    JSON,
    route: 'task',
    deck: null,
    storeNow() {},
  }
  const src = ['plan', 'practice', 'walkthroughs', 'learn']
    .map((k) => read('src/' + k + '.js'))
    .join('\n;\n')
  return vm.runInNewContext(src + '\n;' + body, context)
}

test('Every question opens a specific taught lesson, even in a review or mock', async () => {
  const db = await getBank()
  const { assignLessons } = await import('../scripts/lesson-map.mjs')
  const items = { ...db.qs, ...db.sql }
  assert.equal(Object.keys(items).length, 260)
  const lessons = new Map(db.lessons.map((b) => [b.id, b]))
  for (const [k, q] of Object.entries(items)) {
    assert(lessons.has(q.lessonId), k)
    for (const p of q.earlier || []) assert(p < q.lessonId && lessons.has(p), k)
  }
  assert.equal(items['L2-08'].lessonId, 208)
  assert.equal(items['L6-24'].lessonId, 604)
  assert.equal(items.A1.lessonId, 503)
  assert.equal(items.T17.lessonId, 311)
  for (const [s, q] of [
    [205, 'L2-08'],
    [205, 'L2-06'],
    [206, 'L2-09'],
    [302, 'A1'],
    [303, 'T17'],
    [603, 'L6-24'],
  ]) {
    const copy = structuredClone(db)
    copy.lessons.find((b) => b.id === s).ids.push(q)
    assert.throws(() => assignLessons(copy), /提前/)
  }
  const early = structuredClone(db)
  early.days[0].reviews[0].ids.push('T4')
  assert.throws(() => assignLessons(early), /提前/)
  const unknown = structuredClone(db)
  unknown.qs['L1-99'] = {}
  assert.throws(() => assignLessons(unknown), /核对讲次/)
  const wrongChapter = structuredClone(db)
  wrongChapter.qs.PA23.ch = 2
  assert.throws(() => assignLessons(wrongChapter), /速查章节/)
})

test('A repeated product question offers set comparisons only in lesson five', async () => {
  const db = await getBank()
  studyRun(
    db,
    `
    const info = k => qs[k] || sql[k]
    const lnk = (ch, id) => 'review-' + id
    assert.equal(exerciseReference('L2-05', groupById.get(201)), '')
    assert.match(exerciseReference('L2-05', groupById.get(205)), /review-201.*start="sets" level="5"/)
    assert.equal(algebraExample(201),'')
  `,
  )
})

test('Teacher numbering, migrated attempts and stale decks stay aligned', async () => {
  const db = await getBank()
  studyRun(
    db,
    `
    assert.equal(whereLabel(groupById.get(200)),'第 2 章 · 开场')
    assert.equal(whereLabel(groupById.get(205)),'第 2 章 · 第 5 讲')
    assert.equal(whereLabel(groupById.get(210)),'第 2 章 · 小结')
    assert.equal(answerKey(208,'L2-08'),answerKey(205,'L2-08'))
    assert.equal(answerKey(503,'A1'),answerKey(302,'A1'))
    assert.equal(answerKey(604,'L6-24'),answerKey(603,'L6-24'))
    const keys=course.flatMap(b=>b.ids.map(k=>answerKey(b.id,k)))
    assert.equal(keys.length,new Set(keys).size)
    assert.equal(compatibleGroup({groupId:205,ids:['L2-07','L2-08','L2-13']}),false)
    assert(compatibleGroup(groupById.get(205)) && compatibleGroup({groupId:205,ids:groupById.get(205).ids}))
    assert.match(algebraExample(205),/start="sets" level="5"/)
    assert.match(algebraExample(207),/start="join" level="7"/)
    assert.match(algebraExample(208),/start="divide" level="8"/)
    assert.equal(algebraExample(204),'')
  `,
  )
})

test('60 lessons start at chapter 1, cover all slide ranges and are directly linked in the course directory', async () => {
  const db = await getBank()
  const directory = read('docs/跟课目录.md')
  const slides = [34, 42, 54, 20, 22, 25]
  assert.deepEqual(
    db.lessons.map((b) => b.ch),
    [5, 11, 13, 12, 8, 11].flatMap((n, i) => Array(n).fill(i + 1)),
  )
  for (let ch = 1; ch <= 6; ch++) {
    const covered = new Set()
    for (const [i, b] of db.lessons.filter((b) => b.ch === ch).entries()) {
      assert.equal(b.id, 100 * ch + i)
      assert(
        directory.includes(
          b.title +
            '](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-' +
            b.id +
            ') | ' +
            b.ppt +
            ' |',
        ),
      )
      for (const segment of b.ppt.split('、')) {
        const [lo, hi = lo] = segment.split('–').map(Number)
        for (let j = lo; j <= hi; j++) covered.add(j)
      }
      for (const k of b.ids) assert.equal((db.qs[k] || db.sql[k]).ch, ch, b.title + ' ' + k)
    }
    assert.deepEqual(covered, new Set(Array.from({ length: slides[ch - 1] }, (_, i) => i + 1)))
  }
  assert.deepEqual(db.lessons[0].ids, ['L1-17', 'L1-22'])
  assert(!db.days[0].reviews.some((x) => x.slot === '隔天回顾'))
  for (const d of db.days.slice(0, 4)) assert.equal(d.reviews.at(-1).slot, '当天巩固')
  for (const d of db.days.slice(1, 5)) assert.equal(d.reviews[0].slot, '隔天回顾')
  assert.deepEqual(
    db.days.slice(5).map((d) => d.paper),
    ['A', 'B'],
  )
  const pool = new Set([...Object.keys(db.qs).filter((k) => k.startsWith('L')), ...db.mainids])
  const firstFour = new Set(
    [...db.lessons, ...db.days.slice(0, 4).flatMap((d) => d.reviews)].flatMap((b) => b.ids),
  )
  assert.deepEqual(firstFour, pool)
})

test('Fresh and v1.0 states start on lesson 100. Every review and immediate exercise records its own attempts', async () => {
  const bank = await getBank()
  studyRun(
    bank,
    `
   assert.equal(focusGroup().id,100)
   assert.equal(course.length,74)
   assert.equal(count(lessons,completed),0)
   // A historical score and old day checkboxes must not count as a completed lesson.
   S.attempt['L1-17']={ok:true,n:1,bad:0}
   for(let d=0;d<7;d++)for(let j=0;j<16;j++)S.done[d+'-'+j]=true
   assert.equal(focusGroup().id,100)
   assert.equal(count(course,completed),0)
   const seen = new Set()
   for(const b of course){
     assert.equal(focusGroup().id,b.id)
     rememberGroup(b)
     deck={groupId:b.id}
     if(b.ch)S.done[readKey(b.id)]=true
     assert(!completed(b))
     assert.equal(pendingIds(b).length,b.ids.length)
     for(const [i,k] of b.ids.entries()){
       const field=answerKey(b.id,k)
       assert(/^[0-6]-[0-9]+$/.test(field))
       assert(!seen.has(field))
       seen.add(field)
       markAttempt(k,i%2===0)
       assert.equal(pendingIds(b).length,b.ids.length-i-1)
     }
     assert(completed(b))
   }
   assert.equal(focusGroup(),undefined)
   assert.equal(count(lessons,completed),60)
   assert.equal(count(course,completed),74)
   assert.equal(Object.keys(S.attempt).length,190)
 `,
  )
})

test('Every step table is aligned and every student-facing example points to a lesson', async () => {
  const bank = await getBank()
  studyRun(
    bank,
    `
  assert.equal(Object.keys(walkthroughs).length,32)
  assert.notEqual(walkthroughs[604],walkthroughs[605])
  assert(!walkthroughs[604][2].some(row=>row[0]==='去传递依赖'))
  assert.equal(walkthroughs[605][2].at(-1)[0],'去传递依赖')
  assert(!JSON.stringify(walkthroughs[206]).includes('SELECT '))
  for(const examples of [walkthroughs,workedSQL,queries]){
    for(const id of Object.keys(examples)) assert(groupById.get(+id)?.ch)
  }
  for(const [id,[t,context,steps]] of Object.entries(walkthroughs)){
    assert(t && context && steps.length>1)
    for(const [label,expr,columns,values,explain] of steps){
       assert(label && expr && explain)
       assert(values.every(row=>row.length===columns.length),id+' '+label)
    }
  }
  assert.equal(walkthroughs[100][2][1][3].length,1)
  assert.equal(walkthroughs[100][2][2][2].length,1)
 `,
  )
})

test('All 26 interactive examples run on the sample database. Preview rejects changes and multiple statements', async () => {
  const bank = await getBank()
  const examples = studyRun(bank, 'queries')
  const initSqlJs = require('sql.js')
  const wasm = fs.readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm')).toString('base64')
  const preview = new Function(
    'initSqlJs',
    'self',
    read('src/judge.js').replace('__WASM__', wasm) + '\nreturn previewQuery',
  )(initSqlJs, {})
  const run = (s) => preview(bank.schemas[0], s)
  const queries = Object.values(examples).flat()
  assert.equal(queries.length, 26)
  for (const [label, s] of queries) {
    const result = await run(s)
    assert(result.ok && result.preview.values.length > 0, label + ' ' + result.msg)
  }
  const rows = async (id, i) => (await run(examples[id][i][1])).preview.values
  assert.equal((await rows(300, 0)).length, 8)
  assert.equal((await rows(300, 1))[0].length, 2)
  assert.equal((await rows(306, 0)).length, 8)
  assert.equal((await rows(306, 1)).length, 6)
  assert.equal((await rows(306, 2)).find((r) => r[0] === 'S008')[2], 0)
  assert.equal((await rows(310, 1)).length, 2)
  for (const s of [
    '',
    'UPDATE Student SET Sage=18',
    'SELECT * FROM SC; DELETE FROM SC;',
    'SELECT WrongColumn FROM SC',
    'SELECT * FROM Student, SC, Course',
  ]) {
    assert.equal((await run(s)).ok, false, s)
  }
  assert.deepEqual((await run('SELECT COUNT(*) FROM SC')).preview.values, [[17]])
})
