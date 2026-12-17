'use strict'
const root = document.getElementById('root'),
  $ = (id) => document.getElementById(id)
const { qs, sql, chap, days, lessons, exams, pages, schemas, mainids, nfitems, license } = JSON.parse(
  $('appdata').textContent,
)
const chapterIds = Object.keys(qs).filter((k) => k.startsWith('L'))
const cloud = window.studyBridge,
  withCloud = !!cloud.remote
const blank = () => ({
  day: 0,
  done: {},
  attempt: {},
  flags: {},
  notes: {},
  draft: {},
  records: [],
  exam: null,
  practice: null,
})
let S = Object.assign(blank(), window.studyBridge.init()),
  localOK = true
function storeNow() {
  localOK = window.studyBridge.record(S)
  if (!localOK && typeof toast === 'function') toast('本机存储不足，关闭前请下载备份。')
}
const escapeHtml = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k],
  )
const fmt = (v) =>
  escapeHtml(v)
    .replace(/_\{([^}]*)\}/g, '<sub>$1</sub>')
    .replace(/\n/g, '<br>')
const icons = {
  hub: 'M3 10l9-7 9 7v10h-7v-6h-4v6H3z',
  more: 'M4 6h16M4 12h16M4 18h16',
  xt: 'M4 4h16v16H4zM7 9l1.6 1.6L12 7m2 2h3M7 15l1.6 1.6L12 13m2 2h3',
  db: 'M4 5c0-4 16-4 16 0s-16 4-16 0M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0',
  plan: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-8 8 3 3 5-5',
  guide: 'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
  quiz: 'M4 3h16v18H4zM8 8h8M8 12h8M8 16h5',
  sql: 'm8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
  nf: 'M3 3h6v5H3zM15 3h6v5h-6zM9 16h6v5H9zM6 8v4h12V8m-6 4v4',
  exams: 'M19 13a7 7 0 1 1-14 0 7 7 0 1 1 14 0M10 2h4m-2 0v4m0 7 3-3m3-3 2-2',
  errors: 'M6 3h12v18l-6-4-6 4z',
  source: 'M3 6h7l2 2h9v12H3zM3 6V4h7l2 2h7v2',
  class: 'M3 4h18v13H3zM8 21h8m-4-4v4M9 8v5l5-2.5Z',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  ext: 'M14 4h6v6M20 4 10 14m1-9H4v15h15v-7',
  check: 'm5 12 5 5L20 6',
  down: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  pen: 'm4 16 12-12 4 4-12 12H4zM13 7l4 4',
  play: 'M6 4v16l14-8z',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18m0 4v5l3 2',
}
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ico"><path d="${icons[k]}"/></svg>`
const btn = (label, fn, cls = '', dis = false) =>
  `<button type="button" class="${cls}" onclick="${escapeHtml(fn)}" ${dis ? 'disabled' : ''}>${label}</button>`
const tag = (t, c = 'tag') => `<span class="${c}">${escapeHtml(t)}</span>`
const bar = (n, d) =>
  `<div class="bar"><div style="width:${d ? Math.min(100, (n / d) * 100) : 0}%"></div></div>`
const count = (ids, fn) => ids.filter(fn).length
const ok = (k) => S.attempt[k]?.ok === true
const needwork = (k) => S.flags[k] || S.attempt[k]?.ok === false
const all = Object.keys(qs).concat(Object.keys(sql))
const errors = () => all.filter(needwork)
const lastRecord = (code) =>
  S.records
    .slice()
    .reverse()
    .find((x) => x.code === code)
const head = (title, desc = '', right = '', kicker = '') =>
  `<header class="head spread"><div>${kicker ? '<div class="up">' + kicker + '</div>' : ''}<h1>${title}</h1>${desc ? '<p class="sub">' + desc + '</p>' : ''}</div>${right}</header>`
const info = (k) => qs[k] || sql[k]
const display = (k) =>
  qs[k]
    ? k.startsWith('L')
      ? '第 ' + qs[k].ch + ' 章 · 第 ' + qs[k].n + ' 题'
      : '模拟 ' + k[1] + ' · 第 ' + qs[k].n + ' 题'
    : k + ' · ' + sql[k].name
const lnk = (ch, id, desc = '回看考点', cls = 'pill') => {
  const b = groupById.get(id)
  if (!b?.ch) return btn(escapeHtml(desc) + ' ' + icon('arrow'), 'gotoCh(' + Number(ch) + ')', cls)
  return btn('回看' + whereLabel(b) + ' ' + icon('arrow'), 'openLesson(' + b.id + ')', cls)
}
const navs = [
  ['hub', '分章学习'],
  ['plan', '四天安排'],
  ['quiz', '分章练习'],
  ['sql', 'SQL 实练'],
  ['nf', '闭包与范式'],
  ['exams', '闭卷模拟'],
  ['errors', '错题本'],
  ['guide', '考点速查'],
]
let route = 'plan',
  deck = null,
  gp = 0,
  nfi = 0,
  nfSet = '',
  nfStep = 0,
  nfKeys = '',
  nfGuess = '',
  nfChecked = false,
  reportIndex = 0,
  sqlGroup = 'all',
  timer = null,
  busy = false,
  toastId = null
function toast(s) {
  clearTimeout(toastId)
  $('toast').textContent = s
  $('toast').classList.remove('none')
  toastId = setTimeout(() => $('toast').classList.add('none'), 3100)
}
function pop(t, d, fn, label = '确定', more = '') {
  const p = $('pop')
  p.innerHTML = `<h2>${t}</h2><div class="sub">${d}</div>${more}<div class="wrap mt">${btn('取消', "$('pop').close()")}<button class="pri" id="confirmDo">${label}</button></div>`
  $('confirmDo').onclick = () => {
    p.close()
    fn()
  }
  p.showModal()
}
function empty(t, d = '') {
  return `<div class="card"><h3>${t}</h3><p class="sub mt">${d}</p></div>`
}
const setNavKey = () =>
  route === 'report' || route === 'exam'
    ? 'exams'
    : route === 'lesson'
      ? 'hub'
      : route === 'task'
        ? deck?.menu || 'quiz'
        : route
function frame(body, keep = false) {
  const navKey = setNavKey(),
    y = keep ? window.scrollY : 0
  document.body.className = route === 'exam' ? 'exam' : route === 'task' ? 'practicePage' : ''
  root.innerHTML = `<aside class="side"><div class="brand"><span class="logo">${icon('db')}</span><div><strong>数据库原理与应用</strong><small>第 1～6 章 · 非官方</small></div></div>
 <nav class="nav">${navs.map(([k, t]) => btn(icon(k) + t + (k === 'errors' && errors().length ? '<span class="n">' + errors().length + '</span>' : ''), "go('" + k + "')", navKey === k ? 'sel' : '')).join('')}</nav>
 <div class="bottom">${btn(icon('source') + '资料与说明', "go('source')", navKey === 'source' ? 'sel' : '')}
 ${syncButton()}</div></aside>
 ${phoneDock(navKey)}<main><div class="inner">${route === 'task' ? '<button type="button" id="otherRound" hidden onclick="resumeAcross()">另一端的进度已更新，点此切换</button>' : ''}${body}</div></main>`
  document.title =
    route === 'exam'
      ? '闭卷模拟 · 数据库'
      : (navs.find((n) => n[0] === navKey)?.[1] || '复习资料') + ' · 数据库原理与应用'
  window.studyBridge.redraw()
  window.scrollTo(0, y)
}
function go(name, keep = false) {
  if (busy) return
  if (S.exam && name !== 'exam') name = 'exam'
  setCourseLink(name)
  route = name
  const view = {
    hub: hubHome,
    lesson: lessonView,
    more: moreHome,
    plan: home,
    quiz: quizHome,
    sql: sqlHome,
    nf: nfHome,
    exams: examHome,
    errors: errorHome,
    guide: guideHome,
    source: sourceHome,
    task: practice,
    exam: examView,
    report: reportView,
  }[name]
  if (!view) {
    route = 'plan'
    return home()
  }
  view(keep)
}
function saveText(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }))
  const a = document.createElement('a')
  a.download = filename
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function exportState() {
  if (S.exam) return toast('请先交卷后再备份。')
  saveText(
    JSON.stringify({ id: 'huel-review-v1', data: { ...S, practice: null, exam: null } }),
    'HUEL-复习进度-' + new Date().toLocaleDateString('sv-SE') + '.json',
  )
}
function exportMistakes() {
  saveText(
    [
      '数据库错题回顾',
      ...errors().map((k) => {
        let q = info(k)
        return (
          display(k) +
          '\n' +
          q.t +
          '\n' +
          (q.o ? q.o.map((x, i) => 'ABCDEF'[i] + '. ' + x).join('\n') : '') +
          '\n参考  ' +
          (q.ref || q.a) +
          '\n' +
          q.e +
          '\n笔记  ' +
          (S.notes[k] || '')
        )
      }),
    ].join('\n\n'),
    '错题与笔记.txt',
  )
}
async function loadState(file) {
  if (!file) return
  if (S.exam) return toast('请先完成模拟考试。')
  try {
    if (file.size > 4500000) throw Error()
    const imported = JSON.parse(await file.text()),
      it = imported.data
    if (
      imported.id !== 'huel-review-v1' ||
      !it ||
      !Number.isInteger(it.day) ||
      it.day < 0 ||
      it.day > 6 ||
      !Array.isArray(it.records)
    )
      throw Error()
    const validK = (k) => all.includes(k)
    for (const k of ['attempt', 'notes', 'draft', 'flags'])
      if (!Object.keys(it[k]).every(validK)) throw Error()
    if (
      !it.records.every(
        (r) =>
          ['D', 'A', 'B'].includes(r.code) &&
          Array.isArray(r.ids) &&
          JSON.stringify(r.ids) === JSON.stringify(exams[r.code].ids) &&
          r.results &&
          r.answers &&
          r.flags &&
          r.ids.every(
            (k) =>
              typeof r.results[k]?.ok === 'boolean' && (!r.answers[k] || typeof r.answers[k] === 'string'),
          ),
      )
    )
      throw Error()
    if (
      !Object.values(it.notes).every((s) => typeof s === 'string') ||
      !Object.values(it.draft).every((s) => typeof s === 'string') ||
      !Object.values(it.attempt).every(
        (x) =>
          Number.isFinite(x.bad) &&
          Number.isFinite(x.at) &&
          Number.isFinite(x.n) &&
          typeof x.ok === 'boolean',
      )
    )
      throw Error()
    if (
      it.exam ||
      it.records.length > 150 ||
      it.records.some(
        (r) =>
          !Number.isFinite(r.elapsed) ||
          r.elapsed < 0 ||
          r.ids.some((k) => r.answers[k] != null && typeof r.answers[k] !== 'string'),
      )
    )
      throw Error()
    if (
      !Object.entries(it.flags).every(([k, x]) => typeof x === 'boolean') ||
      it.records.some((r) => !Number.isFinite(r.time))
    )
      throw Error()
    if (!Array.isArray(it.records) || typeof it.done !== 'object' || !it.done) throw Error()
    if (
      !['done', 'flags', 'attempt', 'notes', 'draft'].every(
        (k) => it[k] && typeof it[k] === 'object' && !Array.isArray(it[k]),
      )
    )
      throw Error()
    if (!Object.keys(it.done).every((k) => /^[0-6]-[0-9]+$/.test(k) && typeof it.done[k] === 'boolean'))
      throw Error()
    if (
      Object.keys(it.attempt).some(
        (k) =>
          !Number.isSafeInteger(it.attempt[k].n) ||
          !Number.isSafeInteger(it.attempt[k].bad) ||
          it.attempt[k].n < 1 ||
          it.attempt[k].bad < 0 ||
          it.attempt[k].n < it.attempt[k].bad,
      )
    )
      throw Error()
    const preview = StudyMerge.mergeImport(S, it)
    pop(
      '合并离线记录',
      '找到 ' +
        Object.keys(it.attempt).length +
        ' 道已作答题。将添加或补充 ' +
        preview.stat.added +
        ' 项记录，保留 ' +
        preview.stat.kept +
        ' 处本机已有笔记或草稿。其他题目的记录会保留。',
      () => {
        const merged = StudyMerge.mergeImport(S, it)
        S = merged.state
        deck = null
        storeNow()
        go('hub')
        cloud.sync()
        toast('已合并，请核对复习进度。')
      },
      '确认合并',
    )
  } catch {
    toast('无法导入，请选择本页导出的 JSON 进度文件。')
  }
}
