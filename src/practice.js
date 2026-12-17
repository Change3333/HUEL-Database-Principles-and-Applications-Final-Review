const Qstats = (ids, label = '答对') =>
  `<div class="spread"><span class="caption">${label} ${count(ids, ok)} / ${ids.length}</span><span class="caption">待复习 ${count(ids, needwork)}</span></div>${bar(count(ids, ok), ids.length)}`
const sgroupNames = {
  all: '全部',
  A: '建表索引',
  B: '单表与集合',
  C: '连接',
  D: '子查询',
  E: '分组',
  F: '视图',
  T: '综合变式',
  G: '权限',
}
function shuffle(ids) {
  const copy = [...ids]
  for (let i = copy.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function showSqlGroup(g) {
  sqlGroup = g
  sqlHome()
}
function sqlHome(keep = false) {
  const ids = mainids.filter((k) => sqlGroup === 'all' || k[0] === sqlGroup)
  frame(
    head('SQL 实练', '建表、连接、聚合、视图、更新与权限。参考答案采用 MySQL 8 语法。', continueBtn()) +
      `<div class="note mb"><b>先写，再验证。</b> 网页内置临时 SQLite，用来检验通用 SQL。每题单独复原，与你的真实数据库无关。授权等 10 道题对照要点自评。${btn('查看方言和本地练习说明', "go('source')", 'flat little')}</div>
 <div class="chipset">${Object.entries(sgroupNames)
   .map(([k, v]) =>
     btn((k === 'all' ? '' : k + ' ') + v, "showSqlGroup('" + k + "')", k === sqlGroup ? 'active' : ''),
   )
   .join('')}</div>
 <div class="card"><div class="spread"><h2>${sgroupNames[sqlGroup]}　<span class="sub">${ids.length} 题</span></h2><div class="wrap">${btn('顺序练习', 'startSqlList(0)', 'pri') + btn('未通过', 'startSqlList(-1)', '', ids.every(ok))}</div></div>
 <div class="sub mt">${Qstats(ids, '已通过')}</div>
 <div class="mt">${ids.map((k, i) => `<button class="linebtn" onclick="startSqlList(${i})"><b class="unit" style="min-width:32px">${k}</b><span class="ellipsis">${sql[k].name}</span>${ok(k) ? tag('已通过') : needwork(k) ? tag('待重做', 'label') : ''}${tag(sql[k].kind === 'manual' ? '对照自评' : '可验证', 'bdg')}${icon('arrow')}</button>`).join('')}</div></div>`,
    keep,
  )
}
function startSqlList(i) {
  let ids = mainids.filter((k) => sqlGroup === 'all' || k[0] === sqlGroup)
  if (i < 0) ids = ids.filter((k) => !ok(k))
  start(ids, 'SQL · ' + sgroupNames[sqlGroup], 'sql', Math.max(i, 0))
}
function start(ids, name, menu, at = 0, groupId = null) {
  if (!ids.length) return toast('这一组没有待做的题了。')
  if (busy || S.exam) return
  deck = {
    ids: [...ids],
    name,
    menu,
    groupId,
    fromSchedule:
      !!groupId &&
      (route === 'plan' ||
        (route === 'lesson' && fromSchedule) ||
        (route === 'task' && !!deck?.fromSchedule)),
    at,
    order: roundOrder(ids, menu),
    now: {},
    picks: {},
    peek: {},
    draft: {},
  }
  saveDeck()
  go('task')
}
function saveDeck() {
  S.practice = deck
  storeNow()
}
function resumePractice() {
  if (S.practice?.groupId && !compatibleGroup(S.practice)) {
    const id = S.practice.groupId
    if (groupById.has(id)) return beginGroup(id)
    return go('hub')
  }
  if (S.practice && S.practice.ids.every((k) => all.includes(k))) {
    deck = S.practice
    go('task')
  }
}
function markAttempt(k, passed, assisted = false, persist = true) {
  if (route === 'task' && deck?.groupId && groupById.get(deck.groupId)?.ids.includes(k))
    S.done[answerKey(deck.groupId, k)] = true
  S.attempt[k] = {
    ok: passed,
    n: (S.attempt[k]?.n || 0) + 1,
    bad: (S.attempt[k]?.bad || 0) + (passed ? 0 : 1),
    at: Date.now(),
    assisted,
  }
  if (persist) storeNow()
}
function markFlag(k) {
  S.flags[k] = !S.flags[k]
  storeNow()
  const el = $('flag-' + k)
  if (el) {
    el.classList.toggle('mark', S.flags[k])
    el.innerHTML = icon('errors') + (S.flags[k] ? ' 已标记' : ' 标记')
  }
  if (route === 'task') practice(true)
  if (route === 'errors') errorHome(true)
}
function flagButton(k) {
  return `<button id="flag-${k}" class="little ${S.flags[k] ? 'mark' : ''}" onclick="markFlag('${k}')">${icon('errors')} ${S.flags[k] ? '已标记' : '标记'}</button>`
}
const letters = 'ABCDEF'
const renderKey = (q) => (q.type === '判断' ? q.o[letters.indexOf(q.a)] : q.a.split('').join('、'))
function options(k, picked, locked, exam = false) {
  const q = exam || route !== 'task' ? qs[k] : orderedQuestion(k)
  return `<div class="column slim">${q.o
    .map((s, i) => {
      let a = letters[i],
        marked = picked.includes(a)
      let cls = locked ? (q.a.includes(a) ? ' hit' : marked ? ' wrong' : '') : marked ? ' hit' : ''
      return `<button aria-pressed="${marked}" onclick="${exam ? 'examPick' : 'selectAnswer'}('${a}')" class="option${cls}" ${locked ? 'disabled' : ''}><span class="abc">${a}</span><span>${fmt(s)}</span></button>`
    })
    .join('')}</div>`
}
function selectAnswer(a) {
  const k = deck.ids[deck.at],
    q = qs[k]
  if (deck.now[k]) return
  const old = deck.picks[k] || ''
  if ((deck.groupId || deck.menu === 'hub') && q.type !== '多选') {
    deck.picks[k] = a
    gradeQ()
    return
  }
  deck.picks[k] =
    q.type === '多选' ? (old.includes(a) ? old.replace(a, '') : (old + a).split('').sort().join('')) : a
  saveDeck()
  practice(true)
}
function gradeQ() {
  const k = deck.ids[deck.at],
    q = orderedQuestion(k),
    picked = deck.picks[k]
  if (!picked) return toast('先选一个答案。')
  const passed = q.a === picked
  deck.now[k] = { ok: passed }
  markAttempt(k, passed)
  saveDeck()
  practice(true)
  revealEl('explanation')
}
function revealEl(id) {
  const el = $(id)
  if (el && el.getBoundingClientRect().bottom > window.innerHeight - 20)
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}
function letterPanel(k) {
  const q = orderedQuestion(k),
    pick = deck.picks[k] || '',
    r = deck.now[k]
  return `<div class="wrap">${tag(q.type)}${tag(display(k), 'bdg')}${deck.order?.[k] ? tag('选项随机', 'bdg') : ''}<span class="push">${flagButton(k)}</span></div>
 <p class="stem">${fmt(q.t)}</p>${options(k, pick, !!r)}
 ${r ? `<div id="explanation" class="feedback ${r.ok ? '' : 'bad'}"><strong>${r.ok ? '答对了' : '再想一想'}　参考答案 ${renderKey(q)}</strong><p>${fmt(q.e)}</p><div class="wrap mt">${lnk(q.ch, q.lessonId, '第 ' + q.ch + ' 章 · ' + q.tag)}${btn('再答一遍', 'retryOne()', 'little') + btn((deck.groupId && deck.at === deck.ids.length - 1 ? '本组小结 ' : '下一题 ') + icon('arrow'), 'nextTask()', 'pri little')}</div></div>` : `<div class="spread mt"><span class="caption">${q.type === '多选' ? '需要选出全部正确项' : deck.groupId || deck.menu === 'hub' ? '点选后立即判分' : '可先改选，提交后显示解析'}</span>${(deck.groupId || deck.menu === 'hub') && q.type !== '多选' ? '' : btn('提交答案', 'gradeQ()', 'pri', !pick)}</div>`}`
}
function saveDraft(k, v) {
  deck.draft[k] = v
  S.draft[k] = v
  if (deck.now[k]) {
    delete deck.now[k]
    if ($('sqlFeed')) $('sqlFeed').innerHTML = ''
    if ($('runIt')) $('runIt').textContent = '验证答案'
  }
  saveDeck()
}
function restoreDraft(k) {
  const prior = S.draft[k]
  if (prior) {
    deck.draft[k] = prior
    saveDeck()
    practice(true)
  }
}
function structure(index, allowData = true) {
  const sc = schemas[index]
  return `<div class="schema">${sc.tables.map((t) => `<div><strong>${t}</strong> (${sc.cols[t].join(', ')})</div>`).join('')}<small>${sc.note}</small></div>${allowData ? `<details><summary>查看原始数据和字段类型</summary>${sc.tables.map((t) => `<h4>${t}　${sc.rows[t].length} 行</h4>${table({ columns: sc.cols[t], values: sc.rows[t] })}`).join('')}<pre>${fmt(sc.ddl)}</pre></details>` : ''}`
}
function table(res) {
  return !res
    ? ''
    : `<div class="scroll"><table><thead><tr>${res.columns.map((t) => '<th>' + escapeHtml(t) + '</th>').join('')}</tr></thead><tbody>${res.values
        .slice(0, 60)
        .map(
          (row) =>
            '<tr>' +
            row
              .map((x) => '<td>' + (x === null ? '<i class="dim">NULL</i>' : escapeHtml(x)) + '</td>')
              .join('') +
            '</tr>',
        )
        .join(
          '',
        )}</tbody></table></div><small>${res.values.length} 行 · ${res.columns.length} 列${res.values.length > 60 ? '，仅展示前 60 行' : ''}</small>`
}
const refCode = (q) => `<pre>${escapeHtml(q.ref)}</pre><p class="sub">${fmt(q.e)}</p>`
function peek(k, n) {
  deck.peek[k] = n
  if (n === 2 && !deck.now[k]?.ok && !deck.groupId) {
    S.flags[k] = true
  }
  saveDeck()
  practice(true)
  revealEl('sqlHelp')
}
function manualJudge(v) {
  const k = deck.ids[deck.at]
  if (v && !deck.draft[k]?.trim()) return toast('请先写下你的作答，再对照参考确认。')
  deck.now[k] = {
    ok: v,
    msg: v ? '你已对照要点确认，记得合上答案再写。' : '已记入错题本，待下次脱稿重写。',
  }
  markAttempt(k, v, !!S.flags[k])
  saveDeck()
  practice(true)
}
function sqlPanel(k) {
  const q = sql[k],
    r = deck.now[k],
    draft = deck.draft[k] || '',
    man = q.kind === 'manual',
    show = deck.peek[k] || 0
  return `<div class="wrap">${tag(k + '　' + q.name)}${tag(man ? '对照自评' : '离线验证', 'bdg')}<span class="push">${flagButton(k)}</span></div>
 <p class="stem">${escapeHtml(q.t)}</p>${structure(q.seed)}
 <div class="spread mt"><label for="answerSQL" class="up">${man ? '作答区　/　参考 MySQL 8' : 'SQL 作答区　/　临时 SQLite'}</label>
 <span>${!draft && S.draft[k] ? btn('载入上次草稿', "restoreDraft('" + k + "')", 'flat little') : ''}${btn('清空重写', 'retryOne()', 'flat little')}</span></div>
 <textarea class="editor" id="answerSQL" placeholder="${man ? '在这里写出你的语句或判断依据' : '在这里从头写 SQL，Ctrl + Enter 验证'}" spellcheck="false" autocomplete="off" autocorrect="off" rows="${q.kind === 'build' ? 9 : 6}" oninput="saveDraft('${k}',this.value)">${escapeHtml(draft)}</textarea>
 <div class="wrap">${man ? btn('对照要点', "peek('" + k + "',2)", 'pri') : `<button id="runIt" class="pri" onclick="runItNow()">${icon('play')} 验证答案</button>`}
 ${btn(show === 1 ? '收起提示' : '看提示', "peek('" + k + "'," + (show === 1 ? 0 : 1) + ')')}${!man ? btn(show === 2 ? '收起参考' : '参考解', "peek('" + k + "'," + (show === 2 ? 0 : 2) + ')', 'flat') : ''}
 ${r ? '<span class="push">' + btn((deck.groupId && deck.at === deck.ids.length - 1 ? '本组小结 ' : '下一题 ') + icon('arrow'), 'nextTask()', 'soft') + '</span>' : ''}</div>
 <div id="sqlFeed">${r ? `<div class="feedback ${r.ok ? '' : 'bad'}"><strong>${r.ok ? '通过' : '未通过'}</strong>　${escapeHtml(r.msg)}</div>${table(r.preview)}` : ''}</div>
 <div id="sqlHelp">${
   show === 1
     ? `<div class="feedback neutral"><b>先从这里想</b><p>${fmt(q.hint)}</p>${typeof q.count === 'number' ? '<small>原始数据预期 ' + q.count + ' 行，' + q.size + ' 列。</small>' : ''}</div>`
     : show === 2
       ? `<div class="sep"><div class="spread"><h3>一种参考写法</h3>${lnk(q.ch, q.lessonId)}</div>${refCode(q)}
 ${man ? '<div class="wrap mt">' + btn('要点都写对了', 'manualJudge(true)', 'pri little') + btn('有遗漏，重练', 'manualJudge(false)', 'little') + '</div>' : ''}
 <p class="caption mt">${deck.groupId ? '看示例不计作答。写完后再验证或对照要点自评。' : '提前看参考的题会留在错题本，能独立重写后可取消标记。'}</p></div>`
       : ''
 }</div>`
}
let worker = null,
  workerURL = null
function execute(k, input, previewOnly = false) {
  return new Promise((resolve) => {
    let timeout
    const finish = (r, stop = false) => {
      clearTimeout(timeout)
      if (worker) {
        worker.onmessage = null
        worker.onerror = null
        if (stop) {
          worker.terminate()
          worker = null
        }
      }
      resolve(r)
    }
    try {
      if (!workerURL)
        workerURL = URL.createObjectURL(new Blob([$('workerSrc').textContent], { type: 'text/javascript' }))
      if (!worker) worker = new Worker(workerURL)
      worker.onmessage = (e) => finish(e.data)
      worker.onerror = () =>
        finish({ failed: true, msg: '浏览器未能启动离线执行器，请使用 Edge 或 Chrome 打开本文件。' }, true)
      timeout = setTimeout(
        () => finish({ failed: true, msg: '运行时间过长，检查是否缺少连接条件。' }, true),
        6000,
      )
      worker.postMessage({
        q: sql[k],
        d: previewOnly ? schemas[0] : schemas[sql[k].seed],
        input,
        previewOnly,
      })
    } catch (e) {
      finish({ failed: true, msg: '无法启动离线执行器，可使用本地 MySQL 核验。' }, true)
    }
  })
}
async function runItNow() {
  if (busy || route !== 'task') return
  const k = deck.ids[deck.at],
    q = sql[k]
  if (q.kind === 'manual') return peek(k, 2)
  const inp = $('answerSQL').value
  if (!inp.trim()) return toast('先写一条 SQL。')
  const at = deck.at,
    context = deck
  busy = true
  $('runIt').textContent = '验证中…'
  let r = await execute(k, inp)
  busy = false
  if (route !== 'task' || context !== deck || deck.at !== at || $('answerSQL')?.value !== inp) {
    if ($('runIt')) $('runIt').textContent = '验证答案'
    return
  }
  if (r.failed) {
    $('runIt').textContent = '重新验证'
    return toast(r.msg)
  }
  deck.now[k] = r
  markAttempt(k, r.ok, deck.peek[k] === 2)
  saveDeck()
  practice(true)
  revealEl('sqlFeed')
}
function retryOne() {
  if (busy) return
  const k = deck.ids[deck.at]
  if (deck.draft[k]) S.draft[k] = deck.draft[k]
  if (deck.order?.[k]) deck.order[k] = optionOrder(k)
  delete deck.draft[k]
  delete deck.now[k]
  delete deck.picks[k]
  delete deck.peek[k]
  saveDeck()
  practice(true)
  $('answerSQL')?.focus()
}
function gotoTask(i) {
  if (busy || !Number.isInteger(i) || i < 0 || i >= deck.ids.length) return
  deck.at = i
  saveDeck()
  practice()
}
function nextTask() {
  if (deck.at + 1 < deck.ids.length) gotoTask(deck.at + 1)
  else finishPractice()
}
function finishPractice() {
  if (deck?.groupId) return finishLinked()
  let ids = deck.ids,
    wrong = ids.filter((k) => !deck.now[k]?.ok)
  const n = ids.filter((k) => deck.now[k]).length
  frame(
    head('这一轮练习', '本轮进度已保存。错题与主动标记的题可以在错题本重新练。') +
      `<section class="card"><h2>答对 ${ids.length - wrong.length} / ${ids.length}　<span class="sub">本轮未交 ${ids.length - n} 题</span></h2><div class="wrap mt">${
        btn('返回首页', "go('hub')", 'pri') +
        btn(
          '继续本轮',
          'gotoTask(' +
            Math.max(
              0,
              ids.findIndex((k) => !deck.now[k]),
            ) +
            ')',
        ) +
        btn('重练未通过', 'redoRound()', '', !wrong.length)
      }</div></section>`,
  )
}
function redoRound() {
  start(
    deck.ids.filter((k) => !deck.now[k]?.ok),
    '未通过重练',
    deck.menu,
  )
}
function saveNote(k, v) {
  S.notes[k] = v.slice(0, 500)
  storeNow()
}
function practice(keep = false) {
  if (!deck) return go('plan')
  if (deck.groupId) return linkedPlay(keep)
  const { ids, name, menu, at, now } = deck,
    k = ids[at],
    q = info(k),
    done = count(ids, (x) => now[x]),
    right = count(ids, (x) => now[x]?.ok)
  frame(
    head(
      escapeHtml(name),
      '本轮已交 ' + done + ' / ' + ids.length + '　·　正确 ' + right,
      btn(
        icon('back') +
          ' 返回' +
          ({ hub: '首页', plan: '计划', sql: '列表', errors: '错题本', quiz: '题组', exams: '模拟区' }[
            menu
          ] || ''),
        "go('" + menu + "')",
      ),
    ) +
      `<div class="cols2"><section class="card"><div class="spread mb"><span class="up">第 ${at + 1} / ${ids.length} 题</span>${lnk(q.ch, q.lessonId, '回看本章考点')}</div>
      ${exerciseReference(k)}
 ${qs[k] ? letterPanel(k) : sqlPanel(k)}
 <div class="spread sep">${btn('上一题', 'gotoTask(' + (at - 1) + ')', '', at === 0)}${btn('本轮小结', 'finishPractice()', 'flat')}${btn(at === ids.length - 1 ? '完成本轮' : (now[k] ? '下一题' : '先跳过') + ' ' + icon('arrow'), 'nextTask()', 'soft')}</div>
 <details ${S.notes[k] ? 'open' : ''}><summary>写下一次要检查的地方</summary><textarea maxlength="500" class="notes" aria-label="错题笔记" rows="3" placeholder="例如　保留没有选课的人时，数右表 Cno，别用 COUNT(*)。" oninput="saveNote('${k}',this.value)">${escapeHtml(S.notes[k] || '')}</textarea></details></section>
 <aside class="column sticky"><div class="card tight"><h3>本轮题号</h3><div class="legend mt"><span class="green">绿 · 通过</span><span class="rust">橙 · 再练</span><span>圆点 · 标记</span></div><div class="tilebox mt">${ids.map((id, i) => btn(qs[id] ? i + 1 : id, 'gotoTask(' + i + ')', [i === at ? 'cur' : '', now[id]?.ok ? 'filled' : now[id] ? 'fail' : '', S.flags[id] ? 'flag' : ''].join(' '))).join('')}</div></div>
 <div class="card tight"><p class="sub">${qs[k] ? '判断题先找“一定、只能、所有”，试着举反例。即使猜对了，也可以标记留待重做。' : '先确定输出列和行的含义。验证只检查样例和部分约束，写法与大小写仍要按 MySQL 和题面检查。'}</p><div class="mt wrap">${btn('本章速查', 'gotoCh(' + q.ch + ')', 'little') + btn('去错题本', "go('errors')", 'little')}</div></div></aside></div>`,
    keep,
  )
  const cur = document.querySelector('.tilebox .cur')
  if (cur) {
    let el = cur.parentNode
    if (cur.offsetTop - el.offsetTop + cur.offsetHeight > el.clientHeight)
      el.scrollTop = cur.offsetTop - el.offsetTop - el.clientHeight / 2
  }
}
let errMode = 'all'
function getErrors() {
  const e = errors().filter(
    (k) =>
      errMode === 'all' ||
      (errMode === 'sql' && sql[k]) ||
      (errMode === 'obj' && qs[k]) ||
      (errMode === 'flags' && S.flags[k]),
  )
  return e.sort(
    (a, b) =>
      (S.attempt[b]?.bad || 0) - (S.attempt[a]?.bad || 0) ||
      (S.attempt[a]?.at || 0) - (S.attempt[b]?.at || 0),
  )
}
function runErr(i = 0) {
  start(getErrors(), '错题重练', 'errors', i)
}
function errorHome(keep = false) {
  const list = getErrors(),
    len = errors().length
  frame(
    head(
      '错题本',
      '自动收录答错和交卷时未答的题。独立答对后移出，手动标记需要自己取消。',
      btn('导出错题与笔记', 'exportMistakes()', '', !len),
    ) +
      `<div class="chipset">${[
        ['all', '全部 ' + len],
        ['obj', '客观题'],
        ['sql', 'SQL'],
        ['flags', '我的标记'],
      ]
        .map(([k, t]) => btn(t, "errMode='" + k + "';errorHome()", k === errMode ? 'active' : ''))
        .join('')}</div>
 ${
   list.length
     ? `<section class="card"><div class="spread mb"><h3>${list.length} 道待复习</h3>${btn('从头重练', 'runErr()', 'pri')}</div>
 ${list
   .map(
     (
       k,
       i,
     ) => `<div class="qrow"><div class="qmain"><span class="qlabel">${display(k)}　·　${(S.attempt[k]?.bad || 0) + ' 次未通过'} ${S.flags[k] ? '· 已标记' : ''}</span><p>${escapeHtml(info(k).t.slice(0, 120))}</p>
 ${S.notes[k] ? '<p class="rust mt">笔记　' + fmt(S.notes[k]) + '</p>' : ''}
 <div class="detail mt">${lnk(info(k).ch, info(k).lessonId, '回看考点', '')}${S.flags[k] ? btn('取消标记', "markFlag('" + k + "')") : ''}</div></div>${btn('重练', 'runErr(' + i + ')', 'little')}</div>`,
   )
   .join('')}</section>`
     : empty('这一组暂时没有错题', '跟着第一章开始学习，练习中可以主动标记拿不准的题目。')
 }
 <div class="wrap mt">${btn('回分章学习', "go('hub')") + continueBtn()}</div>`,
    keep,
  )
}
