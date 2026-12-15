const sketch = `<svg class="sketch" aria-hidden="true" viewBox="0 0 370 230" xmlns="http://www.w3.org/2000/svg">
<defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#b8f5d9" opacity=".19"/></pattern>
<linearGradient id="pl" x1="0" x2=".8" y1="0" y2="1"><stop stop-color="#409078"/><stop offset="1" stop-color="#265d52"/></linearGradient></defs><rect x="0" y="0" width="370" height="230" fill="url(#dots)"/>
<g fill="none" stroke="#99d6b8" stroke-width="1.8"><path d="M136 71H165Q172 71 172 78V117Q172 123 179 123H198M136 180H165Q172 180 172 173V155Q172 148 179 148H198"/><path d="M188 116l10 7-10 7m0 11 10 7-10 7"/></g>
<g transform="translate(20 23)"><rect width="116" height="82" rx="9" fill="#15413c" stroke="#7ab8a3"/><path d="M1 30H115" stroke="#7ab8a3"/><text x="13" y="20" fill="#e3f6e7" font-family="Consolas" font-weight="bold" font-size="15">Student</text><text x="13" y="53" fill="#ffda89" font-size="14" font-family="Consolas">Sno</text><text x="13" y="72" fill="#b3dccd" font-size="13" font-family="Consolas">Sname</text><circle cx="115" cy="48" r="4" fill="#ffdb8d"/></g>
<g transform="translate(20 132)"><rect width="116" height="82" rx="9" fill="#15413c" stroke="#7ab8a3"/><path d="M1 30H115" stroke="#7ab8a3"/><text x="13" y="20" fill="#e3f6e7" font-family="Consolas" font-weight="bold" font-size="15">Course</text><text x="13" y="53" fill="#ffda89" font-size="14" font-family="Consolas">Cno</text><text x="13" y="72" fill="#b3dccd" font-size="13" font-family="Consolas">Cname</text><circle cx="115" cy="48" r="4" fill="#ffdb8d"/></g>
<g transform="translate(198 64)"><rect width="129" height="125" rx="11" fill="url(#pl)" stroke="#9fd6b8" stroke-width="1.5"/><path d="M1 37H128" stroke="#9fd6b8"/><text x="15" y="25" font-size="19" fill="white" font-family="Consolas" font-weight="bold">SC</text><text x="15" y="64" font-size="16" font-family="Consolas" fill="#ffda89">Sno</text><text x="15" y="89" font-size="16" font-family="Consolas" fill="#ffda89">Cno</text><text x="15" y="113" font-size="14" font-family="Consolas" fill="#e3f6e7">Grade</text><path d="M103 55h6v30h-6" stroke="#e4c274" fill="none"/></g></svg>`
const todayProgress = (i) => days[i].blocks.filter((b, j) => S.done[i + '-' + j]).length
function setDay(i) {
  S.day = i
  storeNow()
  go('plan')
  requestAnimationFrame(() => $('day-' + i)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
}
function checkBlock(i, j, v) {
  S.done[i + '-' + j] = v
  storeNow()
  home(true)
}
function action(j) {
  const a = days[S.day].blocks[j]
  if (['q', 's'].includes(a.act)) start(a.arg, a.t, 'plan')
  else if (a.act === 'exam') askExam(a.arg)
  else if (a.act === 'report') openReport(a.arg)
  else if (a.act === 'nf') go('nf')
  else if (a.act === 'guide') gotoCh(a.arg)
  else if (a.act === 'page') showGuide(a.arg)
  else if (a.act === 'redo') go('errors')
}
const tasklabel = (a) =>
  ({
    q: '做 ' + a.arg?.length + ' 题',
    s: '练 ' + a.arg?.length + ' 题',
    report: '看报告',
    exam: lastRecord(a.arg) ? '再测一次' : '开始计时',
    nf: '算闭包',
    guide: '看例题',
    page: '看手册',
    redo: '去复盘',
  })[a.act]
function home(keep = false) {
  const d = S.day,
    day = days[d],
    done = todayProgress(d),
    doc = lastRecord('D'),
    active = S.practice
  let total = days.reduce(
    (n, da, i) => n + da.blocks.reduce((z, b, j) => z + (S.done[i + '-' + j] ? b.mins : 0), 0),
    0,
  )
  const startday = day.blocks.findIndex((b, j) => !S.done[d + '-' + j]),
    intro = d === 0 && !doc
  let msg = intro ? '先用 30 分钟，找出你忘了什么' : day.title
  let lead = intro
    ? '闭卷做 14 道概念题，再从空白处写 3 条 SQL。交卷后看哪些章节需要多花时间。'
    : day.sub + '。' + day.fast
  const cta = intro
    ? btn('开始诊断 ' + icon('arrow'), "askExam('D')")
    : startday >= 0
      ? btn('继续第 ' + (startday + 1) + ' 项 ' + icon('arrow'), 'action(' + startday + ')')
      : d < 6
        ? btn('进入下一天 ' + icon('arrow'), 'setDay(' + (d + 1) + ')')
        : btn('考前自检 ' + icon('arrow'), 'showGuide(10)')
  frame(
    `<div class="hero"><div class="words"><div class="over">数据库原理与应用　/　第 1–6 章　·　闭卷上机</div><h1>${msg}</h1><p>${lead}</p><div class="wrap">${cta}${active ? btn('继续上次练习', 'resumePractice()', 'outline') : doc ? btn('诊断报告', "openReport('D')", 'outline') : btn('先看七天安排', 'showGuide(0)', 'outline')}</div></div>${sketch}</div>
 <div class="days">${days.map((e, i) => `<button id="day-${i}" class="${i === d ? 'act' : ''}" onclick="setDay(${i})" aria-pressed="${d === i}"><small>DAY 0${i + 1} ${todayProgress(i) === e.blocks.length ? '✓' : ''}</small><span>${dims[i]}</span>${bar(todayProgress(i), e.blocks.length)}</button>`).join('')}</div>
 <div class="grid"><section class="card"><div class="spread"><h2>第 ${d + 1} 天　${day.title}</h2>${tag(done + ' / ' + day.blocks.length + ' 完成', 'bdg')}</div>
 <p class="sub" style="margin-top:6px">${day.sub}　·　5 小时，休息另算</p>
 <ol class="tasks">${day.blocks
   .map((a, j) => {
     let id = d + '-' + j
     return `<li class="task ${S.done[id] ? 'done' : ''}"><input class="check" aria-label="完成${a.t}" type="checkbox" id="t${id}" ${S.done[id] ? 'checked' : ''} onchange="checkBlock(${d},${j},this.checked)">
 <div><div class="spread" style="gap:4px"><label for="t${id}">${a.t}</label><span class="clock">${a.mins} 分钟</span></div><p>${a.d}</p>
 <div class="detail">${a.act === 'q' ? lnk(qs[a.arg[0]].ch, null, '看这一章', 'flat little') : ''}</div></div>
 ${btn(tasklabel(a), 'action(' + j + ')', j === startday ? 'pri little' : 'little')}</li>`
   })
   .join('')}</ol></section>
 <div class="column">
 <section class="card tight tint"><div class="up mb">今日验收</div><p>${day.goal}</p></section>
 <section class="card tight"><h3>本周进度</h3><div class="spread mt"><span class="sub">计划内已勾选</span><strong class="mono">${Math.round(total / 21)}%</strong></div>${bar(total, 2100)}
 <div class="column slim mt">${[
   ['分章练习', chapterIds],
   ['SQL 专项', mainids],
 ]
   .map(
     ([t, ids]) =>
       `<div class="spread"><span class="sub">${t}</span><b class="mono">${count(ids, ok)} / ${ids.length}</b></div>`,
   )
   .join('')}</div><p class="caption mt">按最近一次答对或自评通过统计。每段完成后手动打勾。</p>
 <div class="sep">${btn('复练错题与标记　' + errors().length, "go('errors')", 'soft w100')}</div></section>
 <section class="card tight"><h3>今天怎么学</h3><p class="sub mt">${day.fast}</p>
 <p class="sub mt">独立想 5 分钟，再看提示。看过答案的题先收进错题本，20 分钟后清空重写，隔天再写一次。</p><div class="sep detail">${btn('看分章题', "go('quiz')")}${btn('看手册', 'showGuide(0)')}</div></section></div></div>`,
    keep,
  )
}
