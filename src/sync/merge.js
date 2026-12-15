// Pure per-field merge. No user data is sent to the server without authenticated encryption.
;(function (g) {
  'use strict'
  const copy = (x) => JSON.parse(JSON.stringify(x))
  const sid = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(16).padStart(2, '0')).join('')
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const entry = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
  const empty = () => ({ version: 1, cells: {} })
  function safe(d) {
    if (!d || d.version !== 1 || typeof d.cells !== 'object' || !d.cells || Array.isArray(d.cells))
      throw Error('format')
    for (const [k, r] of Object.entries(d.cells)) {
      if (
        !/^(?:day|practice|(?:flag|note|done|draft|answer|report):.+)$/.test(k) ||
        /:(__proto__|prototype|constructor)(:|$)/.test(k) ||
        !Array.isArray(r) ||
        !Number.isFinite(r[0]) ||
        typeof r[1] !== 'string' ||
        r.length < 3
      )
        throw Error('format')
    }
    return d
  }
  const recent = (a, b) => (a[0] === b[0] ? a[1] > b[1] : a[0] > b[0])
  function join(a, b, isAnswer) {
    if (!a || !b) return a || b
    const win = recent(a, b) ? a : b
    if (!isAnswer) return win
    const counts = { ...a[3] }
    for (const [device, [n, bad]] of Object.entries(b[3] || {})) {
      const old = counts[device] || [0, 0]
      counts[device] = [Math.max(n, old[0]), Math.max(bad, old[1])]
    }
    return [win[0], win[1], win[2], counts]
  }
  function trim(doc) {
    const rows = Object.keys(doc.cells)
      .filter((k) => k.startsWith('report:'))
      .sort((a, b) => doc.cells[b][2].time - doc.cells[a][2].time)
    for (const k of rows.slice(30)) delete doc.cells[k]
    return doc
  }
  function merge(a, b) {
    const d = empty()
    for (const k of [...new Set([...Object.keys(a.cells), ...Object.keys(b.cells)])].sort())
      d.cells[k] = join(a.cells[k], b.cells[k], k.startsWith('answer:'))
    return trim(d)
  }
  function same(a, b) {
    if (Object.keys(a.cells).length !== Object.keys(b.cells).length) return false
    for (const [k, rec] of Object.entries(a.cells)) {
      const v = b.cells[k]
      if (!v || rec[0] !== v[0] || rec[1] !== v[1]) return false
      if (k.startsWith('answer:')) {
        if (Object.keys(rec[3] || {}).length !== Object.keys(v[3] || {}).length) return false
        for (const [device, pair] of Object.entries(rec[3] || {}))
          if (!eq(v[3]?.[device], pair)) return false
      }
    }
    return true
  }
  const names = { flags: 'flag', done: 'done', notes: 'note', draft: 'draft', attempt: 'answer' }
  function unpack(doc) {
    const state = {
      day: 0,
      done: {},
      attempt: {},
      flags: {},
      notes: {},
      draft: {},
      records: [],
      exam: null,
      practice: null,
    }
    for (const [k, [time, owner, v, counters]] of Object.entries(doc.cells)) {
      if (v === null) continue
      const i = k.indexOf(':'),
        type = i < 0 ? k : k.slice(0, i),
        id = k.slice(i + 1)
      if (type === 'day' || type === 'practice') {
        state[type] = v
        continue
      }
      if (type === 'report') {
        state.records.push(v)
        continue
      }
      const table = Object.keys(names).find((n) => names[n] === type)
      if (!table) continue
      if (type === 'answer') {
        const stats = { ...v, n: 0, bad: 0 }
        for (const [n, bad] of Object.values(counters || {})) {
          stats.n += n
          stats.bad += bad
        }
        state.attempt[id] = stats
      } else state[table][id] = v
    }
    state.records.sort((a, b) => a.time - b.time)
    return copy({ state })
  }
  function shortPractice(deck) {
    if (!deck) return null
    const d = copy(deck)
    for (const r of Object.values(d.now || {})) if (r) delete r.preview
    return d
  }
  function flatten(s) {
    const f = { day: s.day || 0, practice: shortPractice(s.practice) }
    for (const [table, name] of Object.entries(names)) {
      for (const [key, val] of Object.entries(s[table] || {})) f[name + ':' + key] = val
    }
    for (const r of s.records || []) f['report:' + r.code + '-' + r.time] = r
    return f
  }
  function change(doc, before, after, time, device, importing = false) {
    const next = { version: 1, cells: { ...doc.cells } }
    let touched = false
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const val = entry(after, key) ? after[key] : null
      const prev = before[key]
      if (eq(prev, val) || (key.startsWith('report:') && !val)) continue
      if (/:(__proto__|constructor|prototype)(:|$)/.test(key)) continue
      const cur = next.cells[key]
      if (importing && cur && (!key.startsWith('answer:') || cur[2]?.at >= val?.at)) continue
      const stamp = Math.max(time, (cur?.[0] || 0) + 1)
      let value = copy(val),
        rec = [stamp, device, value]
      if (key.startsWith('answer:') && val) {
        const counts = { ...cur?.[3] }
        const actor = importing ? 'old' : device
        const [n, bad] = counts[actor] || [0, 0]
        const dn = Math.max(0, val.n - (prev?.n || 0)),
          db = Math.max(0, val.bad - (prev?.bad || 0))
        counts[actor] = [n + dn, bad + db]
        rec = [stamp, device, { at: val.at, ok: val.ok, assisted: !!val.assisted }, counts]
      }
      next.cells[key] = rec
      touched = true
    }
    return touched ? trim(next) : doc
  }
  const hasProgress = (s) =>
    Boolean(
      s?.practice ||
        s?.records?.length ||
        s?.day ||
        ['done', 'flags', 'notes', 'draft', 'attempt'].some((k) => Object.keys(s?.[k] || {}).length),
    )
  function mergeImport(s, it) {
    const v = copy(s),
      stat = { added: 0, kept: 0 }
    for (const f of ['done', 'flags', 'notes', 'draft', 'attempt']) {
      for (const [k, x] of Object.entries(it[f] || {})) {
        if (!entry(v[f], k)) {
          v[f][k] = x
          stat.added++
          continue
        }
        if (f === 'attempt') {
          const a = v[f][k]
          const z = { ...(a.at >= x.at ? a : x), n: Math.max(a.n, x.n), bad: Math.max(a.bad, x.bad) }
          if (!eq(z, a)) {
            v[f][k] = z
            stat.added++
          }
        } else if (f === 'done' || f === 'flags') {
          if (!v[f][k] && x) {
            v[f][k] = x
            stat.added++
          }
        } else if (!v[f][k] && x) {
          v[f][k] = x
          stat.added++
        } else if (v[f][k] !== x) stat.kept++
      }
    }
    const ids = new Set(v.records.map((r) => r.code + '-' + r.time))
    for (const r of it.records || []) {
      if (!ids.has(r.code + '-' + r.time)) {
        v.records.push(r)
        ids.add(r.code + '-' + r.time)
        stat.added++
      }
    }
    v.records.sort((a, b) => a.time - b.time)
    v.records = v.records.slice(-30)
    if (!hasProgress(s)) v.day = it.day
    return { state: v, stat }
  }
  g.StudyMerge = {
    empty,
    safe,
    merge,
    same,
    change,
    unpack,
    flatten,
    copy,
    eq,
    sid,
    hasProgress,
    mergeImport,
  }
})(globalThis)
