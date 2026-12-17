function examHome() {
  frame(
    head('闭卷模拟', '全程先作答，交卷后再核验 SQL 并显示解析。两套模拟的时间、题量和分值为训练设置。') +
      `<div class="tri">${['D', 'A', 'B']
        .map((code, i) => {
          const t = exams[code],
            last = lastRecord(code)
          return `<div class="card deck paper"><div class="spread"><span class="unit">${['选做', '选课场景', '借阅场景'][i]}</span>${tag(t.min + ' 分钟')}</div><h2>${t.title}</h2><p class="sub">${t.desc}</p>
 <div class="caption">${code === 'D' ? '14 道客观题 + 3 道 SQL' : '20 道单选 + 10 道判断 + 5 道 SQL'}</div>
 <div style="flex:1">${last ? '<p class="green">上次　' + resultLabel(last) + '</p>' : ''}</div>
 <div class="wrap">${btn(last ? '再练一次' : '准备开始', "askExam('" + code + "')", 'pri') + (last ? btn('看报告', "openReport('" + code + "')") : '')}</div></div>`
        })
        .join('')}</div>
 <section class="card mt"><h3>按哪种方式练</h3><p class="sub mt">模拟 A、B 各 100 分。客观题每题 2 分，SQL 每题 8 分。查询按多组结果核对，建表按结构和部分约束测试，非官方评分。请先用 25 分钟完成客观题，再用 40 分钟写 SQL，最后 10 分钟核对。需要时可在开始前调整倒计时。</p></section>
 <section class="card mt"><h3>交卷记录</h3>${
   S.records.length
     ? S.records
         .map(
           (r, i) =>
             `<div class="qrow"><div><strong>${exams[r.code].title}</strong><p class="caption">${new Date(r.time).toLocaleString('zh-CN')}　·　用时 ${formatClock(r.elapsed)}</p></div><div class="wrap"><b class="green">${resultLabel(r)}</b>${btn('复盘', 'reportIndex=' + i + ';go("report")', 'little')}</div></div>`,
         )
         .reverse()
         .join('')
     : '<p class="sub mt">交卷后自动保存最近 30 次练习。</p>'
 }</section>`,
  )
}
function askExam(code) {
  const x = exams[code]
  if (S.exam) return go('exam')
  pop(
    x.title,
    `${x.desc}<br><br><b>共 ${x.ids.length} 题。</b> 用电脑闭卷练习，关闭讲义和笔记。作答中不提示对错，SQL 在交卷后统一验证。刷新或离开页面仍继续计时，超时会按已填答案交卷。请只开一个答题窗口。`,
    () => {
      let min = Math.floor(Number($('duration').value))
      if (!(min >= 1 && min <= 240)) return toast('请使用 1～240 分钟的整数。')
      let now = Date.now()
      S.exam = { code, ids: [...x.ids], time: now, end: now + min * 60000, answers: {}, flags: {}, at: 0 }
      storeNow()
      go('exam')
    },
    '开始计时',
    `<label class="wrap">训练时长 <input type="number" id="duration" min="1" max="240" value="${x.min}" class="txt" style="max-width:94px"> 分钟</label>`,
  )
}
function formatClock(seconds) {
  let t = Math.max(0, Math.round(seconds))
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
}
function tick() {
  const ex = S.exam
  if (!ex || busy) return
  const left = Math.ceil((ex.end - Date.now()) / 1000)
  if ($('timer')) {
    $('timer').textContent = formatClock(left)
    $('timer').classList.toggle('warn', left <= 300)
  }
  if (left <= 0) {
    if ($('pop').open) $('pop').close()
    submitExam(true)
  }
}
function navExam(at) {
  if (!S.exam || busy) return
  if (at < 0 || at >= S.exam.ids.length) return
  S.exam.at = at
  storeNow()
  examView()
}
function examPick(a) {
  const e = S.exam
  if (!e || busy) return
  if (Date.now() >= e.end) return tick()
  const k = e.ids[e.at]
  e.answers[k] = e.answers[k] === a ? '' : a
  storeNow()
  examView(true)
}
function examFlag() {
  let e = S.exam
  if (!e || busy) return
  let k = e.ids[e.at]
  e.flags[k] = !e.flags[k]
  storeNow()
  examView(true)
}
function examWrite(v) {
  let e = S.exam
  if (!e || busy) return
  if (Date.now() >= e.end) return tick()
  e.answers[e.ids[e.at]] = v
  storeNow()
  $('doneN').textContent = count(e.ids, (k) => e.answers[k]?.trim())
  $('item-' + e.at).classList.toggle('filled', !!v.trim())
}
function checkSubmit() {
  const e = S.exam
  if (busy || !e) return
  let n = count(e.ids, (k) => !e.answers[k]?.trim()),
    f = count(e.ids, (k) => e.flags[k])
  pop(
    '确认交卷',
    `还有 <b>${n}</b> 题未作答，<b>${f}</b> 题已标记。交卷后不能修改本次作答，将逐题显示参考解和需要回看的考点。`,
    () => submitExam(false),
    '交卷并复盘',
  )
}
function leaveExam() {
  if (busy || !S.exam) return
  pop(
    '放弃本轮练习',
    '只清除这次尚未提交的作答，不计入成绩和错题。已交卷的记录会保留。',
    () => {
      clearInterval(timer)
      S.exam = null
      storeNow()
      go('exams')
    },
    '放弃本轮',
  )
}
function examView(keep = false) {
  let e = S.exam
  if (!e || busy) return
  let at = e.at,
    k = e.ids[at],
    q = info(k),
    picked = e.answers[k] || '',
    len = e.ids.length
  frame(
    `<div class="spread examheader"><div class="wrap"><span class="logo">${icon('db')}</span><h3>${exams[e.code].title}</h3>${tag('闭卷', 'bdg')}</div><div class="wrap"><span id="timer" class="timer">${formatClock((e.end - Date.now()) / 1000)}</span>${btn('交卷', 'checkSubmit()', 'pri')}</div></div>
 <div class="cols2"><section class="card paper"><div class="spread"><div class="wrap">${tag('第 ' + (at + 1) + ' / ' + len + ' 题')}${tag((q.type || '写 SQL') + (e.code !== 'D' ? ' · ' + (q.type ? 2 : 8) + ' 分' : ''), 'bdg')}</div>${btn(icon('errors') + (e.flags[k] ? ' 已标记' : ' 待检查'), 'examFlag()', e.flags[k] ? 'mark little' : 'little')}</div>
 <p class="stem">${fmt(q.t)}</p>
 ${qs[k] ? options(k, picked, false, true) : structure(q.seed, false) + `<label class="up" for="examInput">用 MySQL 语法作答</label><textarea id="examInput" class="editor" spellcheck="false" rows="10" autocomplete="off" placeholder="独立作答，交卷后统一检查。" oninput="examWrite(this.value)">${escapeHtml(picked)}</textarea>`}
 <div class="spread sep">${btn('上一题', 'navExam(' + (at - 1) + ')', '', at === 0)}<span class="caption">${localOK ? '作答已自动保存' : '请勿关闭窗口'}</span>${at === len - 1 ? btn('完成并交卷', 'checkSubmit()', 'pri') : btn('下一题 ' + icon('arrow'), 'navExam(' + (at + 1) + ')', 'pri')}</div></section>
 <aside class="card tight sticky"><div class="spread"><h3>答题卡</h3><span class="caption">已答 <span id="doneN">${count(e.ids, (x) => e.answers[x]?.trim())}</span> / ${len}</span></div><div class="tilebox mt">${e.ids.map((v, i) => `<button id="item-${i}" onclick="navExam(${i})" class="${i === at ? 'cur' : ''} ${e.answers[v]?.trim() ? 'filled' : ''} ${e.flags[v] ? 'flag' : ''}" aria-label="第 ${i + 1} 题">${i + 1}</button>`).join('')}</div>
 <div class="legend mt"><span>绿色 · 已答</span><span>圆点 · 待查</span></div><p class="caption sep">第 ${e.ids.findIndex((v) => sql[v]) + 1} 题起为 SQL。注意列顺序、空值和输出要求。确认交卷前可随时切题改答。</p><div class="mt">${btn('放弃本轮', 'leaveExam()', 'little flat')}</div></aside></div>`,
    keep,
  )
  clearInterval(timer)
  timer = setInterval(tick, 500)
  tick()
}
async function submitExam(auto = false) {
  if (busy || !S.exam) return
  busy = true
  clearInterval(timer)
  const e = S.exam,
    t = Date.now()
  const r = {
    code: e.code,
    ids: e.ids,
    time: t,
    answers: e.answers,
    flags: e.flags,
    results: {},
    elapsed: Math.max(0, Math.round((Math.min(e.end, t) - e.time) / 1000)),
    auto,
  }
  const setMsg = (n) => {
    root.innerHTML = `<div style="max-width:580px;margin:15vh auto" class="card"><h2>${auto ? '计时结束，' : '已交卷，'}正在核验答案</h2><p class="sub mt">已检查 ${n} / ${e.ids.length}。SQL 会用不同样例单独验证。</p></div>`
  }
  setMsg(0)
  try {
    for (let k of e.ids) {
      let v = e.answers[k] || '',
        item
      if (!v.trim()) item = { ok: false, msg: '此题未作答。' }
      else if (qs[k]) item = { ok: qs[k].a === v }
      else {
        setMsg(Object.keys(r.results).length)
        let test = await execute(k, v)
        item = { ok: !!test.ok, msg: test.msg, failed: !!test.failed }
      }
      r.results[k] = item
    }
    for (let k of e.ids) {
      const it = r.results[k]
      if (!it.failed) markAttempt(k, it.ok, false, false)
      if (e.flags[k] || it.failed) S.flags[k] = true
    }
    S.records.push(r)
    S.records = S.records.slice(-30)
    S.exam = null
    storeNow()
    reportIndex = S.records.length - 1
    busy = false
    go('report')
  } catch (err) {
    busy = false
    clearInterval(timer)
    root.innerHTML =
      '<div class="card">核验未完成，原作答还在。' + btn('重新核验', 'submitExam(true)') + '</div>'
  }
}
function parts(r) {
  const obj = r.ids.filter((k) => qs[k]),
    sq = r.ids.filter((k) => sql[k]),
    a = count(obj, (k) => r.results[k]?.ok),
    b = count(sq, (k) => r.results[k]?.ok)
  return { obj, sq, a, b, points: 2 * a + 8 * b, pending: count(sq, (k) => r.results[k]?.failed) }
}
function resultLabel(r) {
  const { a, b, points, pending } = parts(r)
  return r.code === 'D' ? a + '/14 · SQL ' + b + '/3' : pending ? '有题待核' : '练习 ' + points + ' 分'
}
function openReport(code) {
  const r = lastRecord(code)
  if (!r) return toast('还没有这套练习的交卷记录，请先完成作答。')
  reportIndex = S.records.indexOf(r)
  go('report')
}
function reviewMiss() {
  const r = S.records[reportIndex]
  start(
    r.ids.filter((k) => !r.results[k].ok || r.flags[k]),
    '交卷回练 · ' + exams[r.code].title,
    'exams',
  )
}
function reportView() {
  const r = S.records[reportIndex]
  if (!r) return go('exams')
  const { a, b, points, pending, obj, sq } = parts(r),
    basic = r.code === 'D',
    m = r.ids.filter((k) => !r.results[k].ok || r.flags[k])
  const chapters = chap
    .slice(1)
    .map((n, i) => {
      const ids = obj.filter((k) => info(k).ch === i + 1)
      return { ch: i + 1, t: n, n: ids.length, r: count(ids, (k) => r.results[k].ok) }
    })
    .filter((z) => z.n)
  const weak = chapters.filter((z) => z.n > z.r).sort((x, y) => y.n - y.r - (x.n - x.r))
  let advice = basic
    ? (a < 10 ? '概念题先补错得最多的章节，用 30 分钟回看本章考点。' : '基础概念可以直接从分章练习入手。') +
      (b < 2
        ? 'SQL 先练单表，再练 E1 和 D3，先模仿再闭卷。'
        : 'SQL 直接上连接和嵌套变式，不用长时间重看基础语法。')
    : a >= 24 && b >= 4
      ? '达到本次练习目标。把不确定的题再解释一次，再换表验证。'
      : '优先回练下面的错题。把每条没写出的 SQL 从空白处重写，再做同类变式。'
  if (weak.length) advice += ' 客观题先看第 ' + weak[0].ch + ' 章。'
  const sqlWrong = sq.filter((k) => !r.results[k].ok)
  if (sqlWrong.length) advice += ' SQL 复盘先做 ' + sqlWrong.join('、') + '。'
  frame(
    head(
      exams[r.code].title + ' · 复盘',
      (r.auto ? '计时结束自动交卷' : '已交卷') +
        '　·　' +
        new Date(r.time).toLocaleString('zh-CN') +
        '　·　用时 ' +
        formatClock(r.elapsed),
      btn('查看记录', "go('exams')"),
    ) +
      `<div class="score stats">${!basic ? '<div class="stat"><b class="statnum">' + (pending ? '待核验' : points + ' / 100') + '</b><div>模拟练习分</div></div>' : ''}<div class="stat"><b class="statnum">${a} / ${obj.length}</b><div>客观题正确</div></div><div class="stat"><b class="statnum">${b} / ${sq.length}</b><div>SQL 样例通过</div></div><div class="stat"><b class="statnum">${m.length}</b><div>待复习或已标记</div></div></div>
 <div class="twocol mt"><div class="card"><h3>下一步怎么练</h3><p class="sub mt">${advice}</p><p class="caption mt">${pending ? '部分 SQL 验证未完成，需对照参考解。' : '此处为训练反馈，SQL 以样例检查为准。'} 章节样本有限，不代表真实考试分值。</p><div class="wrap mt">${btn('重练错题和标记', 'reviewMiss()', 'pri', !m.length) + btn('返回计划', "go('plan')")}</div></div>
 <div class="card"><h3>客观题按章统计</h3><div class="column slim mt">${chapters.map((z) => `<div style="display:grid;grid-template-columns:minmax(124px,42%) 1fr 46px;align-items:center;gap:12px"><span class="sub">${z.ch}　${z.t}</span>${bar(z.r, z.n)}<b class="mono">${z.r}/${z.n}</b></div>`).join('')}</div></div></div>
 <section class="card mt"><div class="spread"><h3>逐题对照</h3><span class="caption">点题目查看作答、解释和对应考点</span></div>
 ${r.ids
   .map((k, i) => {
     let q = info(k),
       it = r.results[k],
       v = r.answers[k] || ''
     return `<details class="sep" ${it.ok ? '' : 'open'}><summary>${tag(it.failed ? '需复核' : it.ok ? '通过' : v ? '未通过' : '未答', it.ok ? 'tag' : 'label')}　${i + 1}. ${escapeHtml(q.t.slice(0, 74))}${q.t.length > 74 ? '…' : ''} ${r.flags[k] ? '· 标记' : ''}</summary>
 <p class="stem">${fmt(q.t)}</p>${qs[k] ? options(k, v, true) + `<div class="feedback neutral">你的答案　<b>${escapeHtml(v || '空白')}</b>　　参考答案　<b>${renderKey(q)}</b><p>${fmt(q.e)}</p></div>` : structure(q.seed, false) + `<p class="sub mt">你的作答</p><pre>${escapeHtml(v || '空白')}</pre><p class="sub">${escapeHtml(it.msg)}</p><h4 class="mt">参考解</h4>${refCode(q)}`}
 <div class="wrap mt">${flagButton(k)}${lnk(q.ch, q.lessonId)}${btn('单独重练', "start(['" + k + "'],'单题重练','exams')", 'little')}</div></details>`
   })
   .join('')}</section>`,
  )
}
window.addEventListener('keydown', (e) => {
  if ($('pop').open || e.isComposing || busy) return
  if (e.target.id === 'demoSQL' && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault()
    runExample()
    return
  }
  if (e.target.id === 'answerSQL' && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault()
    runItNow()
    return
  }
  if (
    ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.target.tagName) ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return
  if (route === 'task' && deck) {
    let k = deck.ids[deck.at]
    if (qs[k] && letters.slice(0, qs[k].o.length).includes(e.key.toUpperCase()))
      selectAnswer(e.key.toUpperCase())
    if (e.key === 'Enter' && qs[k] && !deck.now[k]) gradeQ()
    if (e.key === 'ArrowRight' && deck.at < deck.ids.length - 1) gotoTask(deck.at + 1)
    if (e.key === 'ArrowLeft' && deck.at > 0) gotoTask(deck.at - 1)
  }
})
