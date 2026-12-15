const test = require('node:test'),
  assert = require('node:assert/strict')
require('../src/sync/merge.js')
const { empty, merge, same, unpack, flatten, change, mergeImport, safe } = StudyMerge
const start = () => unpack(empty()).state
const answer = (ok, n = 1, bad = ok ? 0 : 1) => ({ ok, n, bad, at: 123, assisted: false })
const transition = (base, next, dev, stamp) =>
  change(base, flatten(unpack(base).state), flatten(next), stamp, dev)
test('Phone and computer retain separate questions, notes, SQL and progress', () => {
  const a = start(),
    b = start()
  a.attempt.B2 = answer(true)
  a.flags.B2 = true
  a.draft.D3 = 'SELECT 1'
  b.notes.B3 = 'from phone'
  b.attempt.B3 = answer(false)
  b.done['2-3'] = true
  b.day = 2
  const da = transition(empty(), a, 'A', 105),
    db = transition(empty(), b, 'B', 109)
  const all = merge(da, db)
  const { state: s } = unpack(all)
  assert(s.flags.B2 && s.attempt.B2.ok && !s.attempt.B3.ok && s.done['2-3'])
  assert.equal(s.draft.D3, 'SELECT 1')
  assert.equal(s.notes.B3, 'from phone')
  assert.equal(s.day, 2)
  assert(same(all, merge(db, da)))
  assert(same(all, merge(all, da)))
  assert(same(all, merge(all, db)))
})
test('Offline edits with a common ancestor preserve answer counts and clearing a flag', () => {
  const a = start()
  a.attempt.B6 = answer(false)
  a.flags.B6 = true
  const d = transition(empty(), a, 'A', 100),
    s1 = unpack(d).state,
    s2 = unpack(d).state
  s1.attempt.B6 = answer(false, 2, 2)
  s2.attempt.B6 = answer(true, 2, 1)
  s2.flags.B6 = false
  const d1 = transition(d, s1, 'A', 101),
    d2 = transition(d, s2, 'B', 102)
  const both = merge(d1, d2),
    s = unpack(both).state
  assert(!s.flags.B6 && s.attempt.B6.ok)
  assert.equal(s.attempt.B6.n, 3)
  assert.equal(s.attempt.B6.bad, 2)
  assert(same(merge(d1, d2), merge(d2, d1)))
  assert(same(both, merge(both, d1)))
  const newer = unpack(both).state
  newer.draft.C2 = 'a'
  const later = transition(both, newer, 'A', 103)
  assert.equal(unpack(merge(later, d1)).state.attempt.B6.n, 3)
})
test('Reports are bounded and the exam in progress stays on this device', () => {
  const s = start()
  s.records = Array.from({ length: 40 }, (_, i) => ({ code: 'A', time: i }))
  s.exam = { at: 1 }
  const z = unpack(transition(empty(), s, 'C', 4)).state
  assert.equal(z.records.length, 30)
  assert.equal(z.records[0].time, 10)
  assert.equal(z.exam, null)
})
test('Imports can be repeated without doubling attempts and preserve the newer draft', () => {
  const a = start()
  a.draft.B4 = 'old'
  a.attempt.B4 = answer(true, 3, 1)
  a.records = [{ time: 45, code: 'B' }]
  const b = start()
  b.draft.B4 = 'keep'
  b.notes.E1 = 'test'
  const d = mergeImport(b, a)
  assert.equal(d.stat.kept, 1)
  assert.equal(d.state.draft.B4, 'keep')
  assert.deepEqual(d.state, mergeImport(d.state, a).state)
  assert.throws(() => safe({ version: 1, cells: { 'answer:__proto__': [4, 'x', 1] } }))
})
test('No false dirty state after applying a round, newer cleared draft beats old', () => {
  const a = start()
  a.practice = { ids: ['B4'], at: 0, now: { B4: { ok: true, preview: { columns: ['t'], values: [[1]] } } } }
  a.draft.B4 = 'SELECT'
  const d = transition(empty(), a, 'A', 5)
  assert.equal(transition(d, unpack(d).state, 'B', 10), d)
  assert.equal(unpack(d).state.practice.now.B4.preview, undefined)
  const s = unpack(d).state
  s.draft.B4 = ''
  assert.equal(unpack(merge(d, transition(d, s, 'A', 9))).state.draft.B4, '')
})
