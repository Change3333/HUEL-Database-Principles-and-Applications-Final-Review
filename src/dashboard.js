const cloudSvg =
  '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M6 18a5 5 0 0 1-.5-10A7 7 0 0 1 19 10a4 4 0 0 1-1 8H6Z"/><path d="m9 12.5 2.2 2.2 4-4"/></svg>'
function syncButton() {
  return `<button class="sync-pill" type="button" onclick="openCloud()" aria-label="查看进度与备份">${withCloud ? cloudSvg : icon('down')}<span data-cloud>${cloud.status().text}</span></button>`
}
function phoneDock(active) {
  const arr = [
    ['hub', '首页'],
    ['quiz', '刷题'],
    ['sql', 'SQL'],
    ['errors', '错题'],
    ['more', '更多'],
  ]
  return (
    '<nav class="phoneDock" aria-label="快速导航">' +
    arr
      .map(([k, t]) =>
        btn(
          icon(k) + '<span>' + t + '</span>',
          "go('" + k + "')",
          k === active || (k === 'more' && !arr.some((y) => y[0] === active)) ? 'tabactive' : '',
        ),
      )
      .join('') +
    '</nav>'
  )
}
function nextInfo(p) {
  if (!p || !Array.isArray(p.ids) || !p.ids.length || !p.ids.every((k) => all.includes(k))) return null
  const remaining = p.ids.filter((k) => !p.now[k]).length
  if (!remaining) return null
  const at = p.now[p.ids[p.at]] ? p.ids.findIndex((k) => !p.now[k]) : p.at
  return { at, k: p.ids[at], remaining, name: p.name }
}
function resumeAcross() {
  if (!S.practice) return go('quiz')
  const n = nextInfo(S.practice)
  if (n) S.practice.at = n.at
  resumePractice()
}
function cloudHead() {
  const n = nextInfo(S.practice)

  const headline = n ? escapeHtml(n.name) : '先刷 10 道客观题'
  const desc = n
    ? '第 ' + (n.at + 1) + ' / ' + S.practice.ids.length + ' 题　·　' + escapeHtml(display(n.k))
    : '优先练错题和未做题。点选后立即判分，猜对的题也可以标记。'
  return `<div class="dhero"><div class="dwords"><div class="dk">河南财经政法大学　/　第 1～6 章 · 自编</div>
 <h1>${headline}</h1><p>${desc}</p>
 <div class="wrap">${n ? btn('接着上次做', 'resumeAcross()', 'gold') + btn('新练 10 题', 'miniRound(10)', 'ghost') : btn('开始练习', 'miniRound(10)', 'gold') + btn('按章节刷题', "go('quiz')", 'ghost')}</div></div>
 <div class="dchart"><div class="dring" style="--sweep:${Math.round((360 * count(chapterIds, mastered)) / chapterIds.length)}deg"><div><b>${count(chapterIds, mastered)}<small> / ${chapterIds.length}</small></b><span>章节客观题</span></div></div></div></div>`
}
function hubHome(keep = false) {
  const r = errors(),
    today = days[S.day],
    ix = today.blocks.findIndex((x, j) => !S.done[S.day + '-' + j])
  const z = [
    [chapterIds.filter((k) => qs[k].type === '单选'), '单选题', '单选'],
    [chapterIds.filter((k) => qs[k].type === '判断'), '判断题', '判断'],
    [mainids, 'SQL 专项', 'sql'],
  ]
  const shortcuts = [
    ['quiz', '分章练习', '按考点选题，逐章查漏补缺。', "go('quiz')"],
    [
      'sql',
      '重点 SQL',
      '闭卷写 8 条查询，核对结果。',
      "start(['B4','B6','C2','D3','D4','E1','T5','T9'],'核心八题','sql')",
    ],
    ['errors', '错题本', '答错和标记的题共 ' + r.length + ' 道。', "go('errors')"],
    ['exams', '闭卷模拟', '30 分钟诊断，另有两份模拟卷。', "go('exams')"],
  ]
  return frame(
    `<div class="hub">
 <div class="spread cloudHead"><h2>我的复习</h2>${btn(withCloud ? '同步与换机' : '进度备份', 'openCloud()', 'flat little')}</div>
 ${cloudHead()}
 <div class="spread hubline"><h3>复习进度</h3><span class="caption">答对且未标记</span></div>
 <div class="pmeters">${z.map(([ids, t, m], i) => `<button onclick="${i === 2 ? "go('sql')" : "mixedRound('" + m + "')"}"><span>${t}</span><div><b>${count(ids, mastered)}</b> / ${ids.length}</div>${bar(count(ids, mastered), ids.length)}</button>`).join('')}</div>
 <div class="spread hubline"><h3>专项练习</h3>${btn('考点速查', "go('guide')", 'flat little')}</div>
 <div class="hubgrid">${shortcuts.map(([k, t, d, a]) => btn(icon(k) + '<span><strong>' + t + '</strong><small>' + d + '</small></span>', a)).join('')}</div>
 <section class="card nextLesson"><div class="spread"><div><div class="up">七天安排　/　第 ${S.day + 1} 天</div><h3>${today.title}</h3></div>${btn('查看计划', "go('plan')", 'little')}</div>
 <p class="sub">${ix < 0 ? '本日任务已完成，可以重做错题，或进入下一天。' : '下一项　' + today.blocks[ix].t + '　·　' + today.blocks[ix].mins + ' 分钟'}</p></section>
 ${!StudyMerge.hasProgress(S) ? `<div class="note hubmerge">已在这套题上做过练习？${btn('导入进度', 'openCloud()', 'flat little')}</div>` : ''}
 </div>`,
    keep,
  )
}
function moreHome() {
  const v = [
    ['plan', '七天安排'],
    ['nf', '闭包与范式'],
    ['exams', '闭卷模拟'],
    ['guide', '考点速查'],
    ['source', '资料与说明'],
  ]
  frame(
    head('更多', '第 1～6 章 · 数据库原理与应用') +
      '<div class="card moreList">' +
      btn(withCloud ? cloudSvg + '同步与换机' : icon('down') + '进度备份', 'openCloud()', 'linebtn') +
      v.map(([k, t]) => btn(icon(k) + t, "go('" + k + "')", 'linebtn')).join('') +
      '</div>',
  )
}
function cloudLine() {
  const s = cloud.status()
  let line = !s.ack
    ? '首次使用需要联网核对。'
    : '最近同步　' +
      new Date(s.ack).toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
  if (s.dirty) line += '　·　还有本机修改未上传'
  return line
}
window.notifyStudyStatus = () => {
  if ($('cloudLine')) $('cloudLine').textContent = cloudLine()
  if ($('cacheLine'))
    $('cacheLine').textContent = window.studyCached ? '复习页已在本机缓存。' : '首次载入需要联网，请稍候。'
}
window.addEventListener('study-cache-ready', window.notifyStudyStatus)
async function requestSync() {
  if ($('syncManual')) $('syncManual').disabled = true
  const ok = await cloud.sync()
  if ($('syncManual')) $('syncManual').disabled = false
  toast(ok && cloud.status().ok ? '双端进度已核对。' : '尚未确认同步，请检查网络和本机状态。')
}
async function copyPair() {
  try {
    const code = localStorage.getItem('huel-link-v1')
    if (!code) throw Error()
    await navigator.clipboard.writeText(code)
    if ($('pairMessage')) $('pairMessage').textContent = '已复制。请只粘贴到自己的另一台设备。'
  } catch {
    if ($('pairMessage')) $('pairMessage').textContent = '浏览器未允许复制。请用电脑上的双端入口配对。'
  }
}
function forgetDevice() {
  if (cloud.status().dirty || cloud.status().busy || S.exam)
    return toast('请先交卷，并等待同步完成后再移除本机记录。')
  pop(
    '解除这台设备的配对',
    '将移除当前浏览器的配对码与进度缓存。云端和其他设备的数据会保留。确认电脑的个人入口还在，之后重新扫码即可使用。',
    () => {
      if (!cloud.reset()) toast('请等同步结束再操作。')
    },
    '解除配对',
  )
}
function openCloud() {
  if (!withCloud) return localPanel()
  const p = $('pop')
  p.innerHTML = `<div class="spread"><h2>同步与换机</h2>${btn('关闭', "$('pop').close()", 'little')}</div>
 <div class="note mt"><div class="spread"><strong class="green">${cloudSvg}　<span data-cloud>${cloud.status().text}</span></strong><button id="syncManual" class="little" onclick="requestSync()">立即同步</button></div>
 <p class="sub" id="cloudLine">${cloudLine()}</p><p class="sub" id="cacheLine"></p></div>
 <p class="sub mt">做题、标记、笔记、草稿、每日任务和交卷结果都能同步。途中断网会先存本机。换设备前，确认状态为“已同步”。计时模拟请在开考设备交卷。</p>
 <div class="sep"><h3>合并旧进度</h3><p class="sub">在之前使用的公开版中导出进度 JSON，再在这里选择。合并会保留当前已有笔记与草稿。</p>
 <div class="wrap mt">${btn('选择进度文件', "$('syncIn').click()", 'pri little')}${btn('下载进度备份', 'exportState()', 'little')}<input id="syncIn" type="file" accept=".json,application/json" hidden onchange="loadState(this.files[0]);this.value=''"></div></div>
 <details class="sep"><summary>iPhone 添加到主屏幕</summary><p class="sub">用 Safari 打开，轻点分享，选择“添加到主屏幕”。若主屏幕图标首次打开需要配对，可在 Safari 下面复制配对码，回到图标打开的页面粘贴。也可以直接拍电脑上的配对二维码。</p></details>
 <details class="sep"><summary>在另一台设备上配对</summary><p class="sub">打开相同网址，在配对页粘贴配对码。持码人能解密并修改你的复习记录，请勿把配对码或二维码发给别人。</p>${btn('复制配对码', 'copyPair()', 'little mt')}<p class="sub mt" id="pairMessage"></p></details>
 <details class="sep"><summary>储存与隐私</summary><p class="sub">配对包和进度在本机加密。练习题的公开源文件可以在 GitHub 获取。请自行保管部署时生成的入口文件。本浏览器保留配对码、缓存和本机记录。导出的进度 JSON 可直接阅读，请自己保管。同一道题的草稿或笔记以较新的修改为准，避免同时在两处改同一条。</p>${btn('解除本机配对', 'forgetDevice()', 'little danger mt')}</details>`
  if (!p.open) p.showModal()
  window.notifyStudyStatus()
}
function receiveCloud(state) {
  const saved = S.exam
  const oldDeck = S.practice
  const reportId = S.records[reportIndex]?.time
  Object.assign(S, state, { exam: saved })
  if (reportId) {
    const i = S.records.findIndex((r) => r.time === reportId)
    if (i >= 0) reportIndex = i
  }
  if (
    route === 'task' &&
    S.practice &&
    !StudyMerge.eq(StudyMerge.flatten({ practice: oldDeck }), StudyMerge.flatten({ practice: S.practice }))
  ) {
    if ($('otherRound')) $('otherRound').hidden = false
  }
  if (saved || busy || $('pop').open || document.querySelector(':focus:is(input,textarea)')) return
  if (['hub', 'quiz', 'sql', 'errors', 'plan', 'exams', 'more'].includes(route)) go(route, true)
}
cloud.onChange(receiveCloud)
