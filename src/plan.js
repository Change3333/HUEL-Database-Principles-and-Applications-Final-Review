// A lesson, its immediate questions, and a later review have separate completion keys.
// Use numeric suffixes away from v1.0's day-index pairs so old checkmarks never skip a lesson.
const schedule = days.map((d) => [
  ...d.reviews.filter((b) => b.slot === '隔天回顾'),
  ...lessons.filter((b) => d.chapters.includes(b.ch)),
  ...d.reviews.filter((b) => b.slot !== '隔天回顾'),
])
const course = schedule.flat()
const groupById = new Map(course.map((b) => [b.id, b]))
const dayOf = (b) => schedule.findIndex((a) => a.includes(b))
const readKey = (id) => '0-' + (10000 + id)
// Retain existing item marks across lesson moves without merging spaced repetitions.
const movedFrom = { '208:L2-08': 205, '503:A1': 302, '604:L6-24': 603 }
const answerKey = (id, k) =>
  '1-' + (movedFrom[id + ':' + k] || id) + k.charCodeAt(0) + k.slice(1).replace('-', '').padStart(4, '0')
const pinKey = (id) => '2-' + (10000 + id)
const hasRead = (b) => !b.ch || S.done[readKey(b.id)] === true
const pendingIds = (b) => b.ids.filter((k) => !S.done[answerKey(b.id, k)])
const completed = (b) => hasRead(b) && !pendingIds(b).length
const inChapter = (ch) => lessons.filter((b) => b.ch === ch)
const lessonNum = (b) => b.id % 100
const lessonMark = (b) =>
  !lessonNum(b) ? '开场' : !groupById.has(b.id + 1) ? '小结' : String(lessonNum(b)).padStart(2, '0')
const dayLabel = (i) => (i < 4 ? '第 ' + (i + 1) + ' 天' : '巩固 ' + (i - 3))
const duration = (m) =>
  m < 60 ? m + ' 分钟' : Math.floor(m / 60) + ' 小时' + (m % 60 ? ' ' + (m % 60) + ' 分' : '')
const whereLabel = (b) =>
  b.ch
    ? '第 ' + b.ch + ' 章 · ' + (/^\d+$/.test(lessonMark(b)) ? '第 ' + lessonNum(b) + ' 讲' : lessonMark(b))
    : dayLabel(dayOf(b)) + ' · ' + b.slot
const compatibleGroup = (p) => {
  if (!p?.groupId) return true
  const b = groupById.get(p.groupId)
  return (
    !!b &&
    Array.isArray(p.ids) &&
    p.ids.every((k) => b.ids.includes(k)) &&
    pendingIds(b).every((k) => p.ids.includes(k))
  )
}
let selectedChapter = 0
let lessonId = 100
let fromSchedule = false
function rememberGroup(b) {
  for (const x of course) {
    const k = pinKey(x.id)
    if (S.done[k] && b.id !== x.id) S.done[k] = false
  }
  S.done[pinKey(b.id)] = true
  S.day = dayOf(b)
}
function focusGroup() {
  const last = course.find((b) => S.done[pinKey(b.id)])
  if (last && !completed(last)) return last
  if (last) {
    const next = course[course.indexOf(last) + 1]
    if (next && !completed(next)) return next
  }
  return course.find((b) => !completed(b))
}
function readCourseLink() {
  if (S.exam) return go('exam')
  const id = Number(/^#lesson-(\d{3})$/.exec(location.hash)?.[1])
  if (groupById.get(id)?.ch) return openLesson(id)
  if (location.hash === '#plan') return go('plan')
  go('hub')
}
function setCourseLink(name) {
  if (withCloud || (location.hash && !/^#(lesson-\d{3}|plan)$/.test(location.hash))) return
  const hash = name === 'lesson' ? '#lesson-' + lessonId : name === 'plan' ? '#plan' : ''
  if (location.hash !== hash) {
    // Local browsers differ in how they treat file: history. Links are optional offline.
    try {
      history.replaceState(null, '', location.href.split('#')[0] + hash)
    } catch {}
  }
}
function showChapter(ch) {
  if (!chap[ch]) return
  selectedChapter = ch
  if (route !== 'hub') go('hub')
  else hubHome(true)
  $('chapterStrip')?.scrollIntoView({ block: 'nearest' })
}
function openLesson(id, fromPlan = false) {
  if (busy || S.exam) return
  const b = groupById.get(id)
  if (!b?.ch) return go('hub')
  lessonId = id
  selectedChapter = b.ch
  fromSchedule = fromPlan
  go('lesson')
}
function openGroup(id, fromPlan = false) {
  const b = groupById.get(id)
  if (!b) return go('hub')
  if (b.ch && !hasRead(b)) return openLesson(id, fromPlan)
  beginGroup(id)
}
function beginGroup(id, replay = false) {
  if (busy || S.exam) return
  const b = groupById.get(id)
  if (!b) return
  rememberGroup(b)
  if (b.ch) {
    S.done[readKey(id)] = true
    selectedChapter = b.ch
  }
  const missing = pendingIds(b)
  if (
    !replay &&
    S.practice?.groupId === id &&
    compatibleGroup(S.practice) &&
    nextInfo(S.practice) &&
    missing.every((k) => S.practice.ids.includes(k))
  ) {
    storeNow()
    return resumeAcross()
  }
  start(!replay && missing.length ? missing : b.ids, b.title, b.ch ? 'hub' : 'plan', 0, id)
}
function chapterLinks(ch) {
  const title = chap[ch]
  const name = ch === 3 ? '关系数据库标准语言SQL' : title
  const base = 'https://gitee.com/yaojianfeng/shujuku-2026/blob/master/'
  const link = (folder, file, t) =>
    `<a target="_blank" rel="noopener noreferrer" href="${base + encodeURIComponent(folder) + '/' + encodeURIComponent(file)}">${t} ${icon('ext')}</a>`
  return `<div class="courseLinks">${link('ppt-2026', '第' + ch + '章-' + title + (ch >= 4 ? '-配套PPT' : '') + '.pptx', '老师的 PPT')}${link('讲课稿', '讲课稿-第' + ch + '章-' + name + '.md', '配套讲稿')}</div>`
}
function quickIllustration(b) {
  if (b?.ch === 1 && b.id === 100)
    return `<div class="studentFigure" role="img" aria-label="学生表，一行表示一名学生，一列存一类信息">
   <div class="figureTitle">${icon('db')} Student <span>学生表</span></div>
   <table><thead><tr><th>学号</th><th>姓名</th><th>院系</th></tr></thead><tbody>
   ${schemas[0].rows.Student.slice(0, 3)
     .map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[4]}</td></tr>`)
     .join('')}</tbody></table>
   <div class="rowKey"><span>一行 · 一名学生</span><span>一列 · 一类信息</span></div></div>`
  const ch = b?.ch
  const pool = ch ? inChapter(ch) : course.filter((x) => !x.ch)
  const n = count(pool, completed)
  return `<div class="courseMeter"><div>${ch ? '第 ' + ch + ' 章 · ' + chap[ch] : '巩固练习'}</div><p><b>${n}</b> / ${pool.length} ${ch ? '节' : '组'}</p>${bar(n, pool.length)}<small>${ch ? '读过讲解并提交随堂题后计入' : '每一组都单独记录进度'}</small></div>`
}
function groupRow(b, plan = false) {
  const done = completed(b)
  const n = b.ids.length - pendingIds(b).length
  const text = done
    ? '已完成'
    : hasRead(b) && b.ch
      ? '已读 · 练 ' + n + '/' + b.ids.length
      : n
        ? '已练 ' + n + '/' + b.ids.length
        : b.ids.length + ' 题'
  const act = b.ch ? 'openLesson(' + b.id + ',' + plan + ')' : 'beginGroup(' + b.id + ')'
  return `<div class="groupRow ${done ? 'rowDone' : ''} ${b.ch ? '' : 'reviewRow'}" data-group="${b.id}">
   <button type="button" class="lessonRow" onclick="${act}">
    <span class="rowNumber">${done ? icon('check') : b.ch ? lessonMark(b) : icon('plan')}</span>
    <span class="rowMain"><b>${b.ch ? '' : b.slot + ' · '}${escapeHtml(b.title)}</b><small>${b.ch ? 'PPT ' + b.ppt + ' 页　·　' : ''}${b.mins} 分钟　·　${text}</small></span>
    ${icon('arrow')}</button>
    ${b.ch && hasRead(b) ? btn(done ? '重练' : '继续练', 'beginGroup(' + b.id + ')', 'soft little') : ''}
   </div>`
}
function chapterStrip(ch) {
  return `<nav class="chapterStrip" id="chapterStrip" aria-label="章节目录">${chap
    .slice(1)
    .map((name, i) => {
      const pool = inChapter(i + 1)
      return `<button type="button" aria-pressed="${i + 1 === ch}" onclick="showChapter(${i + 1})"><span>第 ${i + 1} 章<small>${count(pool, completed)}/${pool.length}</small></span><b>${name}</b></button>`
    })
    .join('')}</nav>`
}
function hubHome(keep = false) {
  const b = focusGroup()
  const ch = selectedChapter || b?.ch || (b ? days[dayOf(b)].chapters.at(-1) : 6) || 6
  const fresh = b?.id === 100 && !hasRead(b)
  const n = count(lessons, completed)
  const last = nextInfo(S.practice)
  const chapter = inChapter(ch)
  const d = days[dayOf(chapter[0])]
  const after = d.chapters.at(-1) === ch ? d.reviews.at(-1) : null
  const goText = !b
    ? '打开闭卷模拟'
    : fresh
      ? '从第一章开始'
      : b.ch && !hasRead(b)
        ? '继续学习'
        : b.ch
          ? '继续随堂练习'
          : '开始巩固'
  const resume = last && (!b || S.practice.groupId !== b.id)
  frame(
    `<div class="hub learnHub">
    <div class="spread courseTop"><div><h2>分章学习</h2><p>六章 · 已完成 ${n} / ${lessons.length} 节</p></div>
    ${btn(icon(withCloud ? 'db' : 'down') + ' ' + (withCloud ? '同步与换机' : '进度备份'), 'openCloud()', 'flat little')}</div>
    <section class="dhero courseHero"><div class="dwords"><div class="dk">${b ? whereLabel(b) + '　/　' + (b.ch ? chap[b.ch] : '复习') : '第 1～6 章 · 已完成'}</div>
    <h1>${b ? escapeHtml(b.title) : '换一套表，试试闭卷写 SQL'}</h1>
    <p>${fresh ? '从学号、姓名和院系认清行与列。看完例子练 2 题，第一次学也能跟上。' : b ? escapeHtml(b.hook || b.focus) : '六章和巩固练习都完成了。还可以回看笔记，或做一套完整模拟卷。'}</p>
    <div class="wrap">${btn(goText + ' ' + icon('arrow'), b ? 'openGroup(' + b.id + ')' : "go('exams')", 'gold') + btn('四天安排', "go('plan')", 'ghost')}</div>
    </div>${quickIllustration(b)}</section>
    ${resume ? `<div class="spread note mt"><span>上次练习 · ${escapeHtml(last.name)}　剩 ${last.remaining} 题</span>${btn('继续上次练习', 'resumeAcross()', 'little')}</div>` : ''}
    <div class="spread hubline"><h3>按章选课</h3><span class="caption">每节都能单独学习</span></div>
    ${chapterStrip(ch)}
    <section class="card courseList"><div class="spread sectionTop"><div><h3>第 ${ch} 章　${chap[ch]}</h3><p class="sub">${qsets[ch - 1].desc}</p></div>${chapterLinks(ch)}</div>
    ${chapter.map((b) => groupRow(b)).join('')}
    ${after ? groupRow(after) : ''}
    <div class="spread sectionEnd">${btn('第 ' + ch + ' 章练习 · 24 题', 'quickSet(' + (ch - 1) + ')', 'little')}
    ${ch < 6 ? btn('第 ' + (ch + 1) + ' 章 ' + icon('arrow'), 'showChapter(' + (ch + 1) + ')', 'flat little') : btn('三轮巩固 ' + icon('arrow'), 'setDay(4)', 'flat little')}</div></section>
    <p class="sub courseFooter">河南财经政法大学《数据库原理与应用》 · 学生自编，非官方。${withCloud ? '复习记录由当前实例管理。' : '进度只保存在当前浏览器。换设备前请先备份。'}</p>
  </div>`,
    keep,
  )
}
function setDay(i) {
  if (!days[i]) return
  S.day = i
  storeNow()
  go('plan')
}
function home(keep = false) {
  const i = S.day,
    d = days[i],
    blocks = schedule[i]
  const b = blocks.find((b) => !completed(b))
  const n = count(blocks, completed)
  const mins = blocks.reduce((n, g) => n + g.mins, 0)
  const tabs = days
    .map(
      (da, j) =>
        `<button type="button" aria-pressed="${i === j}" onclick="setDay(${j})"><b>${dayLabel(j)}</b><small>${count(schedule[j], completed)} / ${schedule[j].length}</small></button>`,
    )
    .join('')
  frame(
    `<div class="hub schedulePage">
   ${head('四天学完，三轮巩固', '适合整天集中复习。时间有限可以按节慢慢学，进度共用，休息时间另计。', btn('按章学习', "go('hub')", 'little'))}
   <nav aria-label="四天主课和三轮巩固" class="scheduleTabs">${tabs}</nav>
   <section class="card courseList">
    <div class="sectionTop">
     <div class="spread mb"><div class="up">${dayLabel(i)} · 约 ${duration(mins)}${d.paper ? '，模拟另计' : ''}</div>${tag(n + ' / ' + blocks.length + ' 项')}</div>
     <h2>${d.title}</h2><p class="sub mt">${d.lead}</p>
     <div class="wrap mt">${b ? btn('继续 · ' + escapeHtml(b.title) + ' ' + icon('arrow'), 'openGroup(' + b.id + ',true)', 'pri') : i < 6 ? btn('进入' + dayLabel(i + 1), 'setDay(' + (i + 1) + ')', 'pri') : btn('回看错题', "go('errors')", 'pri')}</div>
    </div>
    ${blocks.map((g, j) => (g.ch && g.ch !== blocks[j - 1]?.ch ? `<div class="planChapter"><b>第 ${g.ch} 章　${chap[g.ch]}</b>${chapterLinks(g.ch)}</div>` : '') + groupRow(g, true)).join('')}
    ${d.paper ? `<div class="planChapter"><div><b>选做 · ${exams[d.paper].title}</b><p class="sub">${exams[d.paper].min} 分钟 · 30 道客观题和 5 道 SQL</p></div>${btn('准备模拟', "askExam('" + d.paper + "')", 'soft')}</div>` : ''}
    <div class="spread sectionEnd">${btn('上一组', 'setDay(' + (i - 1) + ')', 'little', i === 0)}
    ${btn(i === 6 ? '闭卷模拟' : dayLabel(i + 1) + ' ' + icon('arrow'), i === 6 ? "go('exams')" : 'setDay(' + (i + 1) + ')', 'soft little')}</div></section>
    <p class="sub courseFooter">用时包含对照课件、读例子和随堂练习。完成一组表示已提交过这一组的题，错题仍可回看。隔天回顾按学习顺序安排，不限制日历日期。</p>
   </div>`,
    keep,
  )
}
