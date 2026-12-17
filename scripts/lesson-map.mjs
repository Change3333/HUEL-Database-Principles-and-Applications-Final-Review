import assert from 'node:assert/strict'

// Each entry is the lesson to revisit for a question. Keep it independent
// of the order of practice groups so moving an item cannot move its source.
// Row 1 maps L1-01 through L1-24 by question number, row 2 maps L2-01 through L2-24, etc.
const chapterTargets = [
  [
    101, 101, 103, 103, 103, 102, 102, 102, 103, 101, 103, 103, 101, 101, 102, 104, 100, 101, 101, 102, 103,
    100, 102, 101,
  ],
  [
    202, 201, 206, 206, 201, 207, 205, 208, 208, 204, 200, 202, 205, 207, 202, 201, 200, 201, 203, 209, 204,
    209, 208, 206,
  ],
  [
    305, 305, 304, 305, 306, 304, 308, 309, 307, 311, 310, 304, 305, 307, 309, 306, 300, 301, 303, 303, 308,
    300, 301, 308,
  ],
  [
    403, 405, 403, 404, 404, 404, 404, 406, 408, 409, 402, 405, 407, 400, 406, 408, 400, 402, 401, 410, 410,
    409, 402, 405,
  ],
  [
    501, 502, 503, 502, 502, 503, 503, 503, 506, 502, 501, 502, 503, 506, 502, 500, 504, 500, 505, 506, 506,
    504, 505, 506,
  ],
  [
    608, 602, 602, 602, 604, 604, 605, 606, 609, 608, 601, 601, 602, 606, 609, 602, 600, 603, 607, 607, 608,
    600, 605, 604,
  ],
]
const target = {}
chapterTargets.forEach((row, i) =>
  row.forEach((s, j) => {
    target['L' + (i + 1) + '-' + String(j + 1).padStart(2, '0')] = s
  }),
)
for (const [series, ids] of Object.entries({
  A: [503, 503, 303],
  B: [304, 304, 304, 310, 310, 305],
  C: [306, 306, 306],
  D: [307, 307, 307, 307, 307],
  E: [305, 305, 305],
  F: [311, 311, 407],
  T: [302, 309, 309, 309, 306, 306, 306, 305, 307, 308, 312, 307, 312, 307, 504, 311, 311, 308],
  G: [404, 404, 405, 404, 407],
  X: [304, 305, 307, 309, 311],
  Y: [304, 306, 307, 307, 503],
  PA: [
    101, 103, 102, 201, 206, 207, 302, 304, 305, 305, 306, 307, 404, 406, 502, 503, 601, 608, 604, 609, 103,
    202, 304, 310, 311, 404, 501, 502, 606, 609,
  ],
  PB: [
    101, 103, 102, 202, 205, 208, 303, 304, 310, 309, 308, 311, 403, 405, 500, 502, 602, 605, 606, 608, 101,
    207, 305, 307, 309, 404, 407, 503, 601, 609,
  ],
})) {
  ids.forEach((s, j) => {
    target[series + (j + 1)] = s
  })
}
const earlier = {
  A1: [302],
  A2: [302, 501, 502],
  Y5: [302, 501, 502],
  'L2-08': [205, 206],
  'L3-05': [304],
  'L5-10': [203, 204, 501],
  'L6-14': [605],
  B5: [307],
  B6: [205, 206, 304],
  D3: [205, 206, 207],
  D4: [305, 306],
  D5: [208],
  F3: [311, 404],
  G5: [311, 404],
  PA23: [206],
  T4: [304],
  T5: [305],
  T9: [305],
  T11: [304, 305],
  T12: [205, 206, 207],
  T13: [305, 307],
  T15: [302, 503],
  T17: [303],
  T18: [305, 306],
}
export function assignLessons({ lessons, days, qs, sql }) {
  const bag = { ...qs, ...sql },
    seen = new Set(),
    lookup = new Map(lessons.map((b) => [b.id, b]))
  assert.deepEqual(Object.keys(bag).sort(), Object.keys(target).sort(), '请先为每道新题核对讲次')
  for (const [key, q] of Object.entries(bag)) {
    const s = target[key],
      refs = earlier[key] || []
    assert(lookup.has(s) && refs.every((v) => lookup.has(v) && v < s), key + ' 缺少前置讲次')
    assert.equal(q.ch, lookup.get(s).ch, key + ' 速查章节与主讲次不一致')
    q.lessonId = s
    if (refs.length) q.earlier = refs
  }
  const validate = (b) => {
    for (const key of b.ids) {
      for (const id of [...(earlier[key] || []), target[key]]) {
        assert(seen.has(id), key + ' 提前到了 ' + b.id + '，请先学 ' + id)
      }
    }
  }
  for (const d of days) {
    d.reviews.filter((b) => b.slot === '隔天回顾').forEach(validate)
    for (const b of lessons.filter((b) => d.chapters.includes(b.ch))) {
      assert(!seen.has(b.id))
      seen.add(b.id)
      validate(b)
    }
    d.reviews.filter((b) => b.slot !== '隔天回顾').forEach(validate)
  }
  assert.equal(seen.size, lessons.length)
  return target
}
