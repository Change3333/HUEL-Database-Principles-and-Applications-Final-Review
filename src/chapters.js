// Practice shuffles options independently of exams, which use their fixed option order.
const qsets = chap.slice(1).map((name, i) => ({
  name: '第 ' + (i + 1) + ' 章　' + name,
  desc: [
    '三级模式、独立性、概念模型',
    '码、关系代数、集合运算',
    'NULL、连接、子查询、分组',
    '授权、角色、审计、存取控制',
    '完整性、外键、检查与触发器',
    '闭包、候选码、范式与分解',
  ][i],
  ids: chapterIds.filter((id) => qs[id].ch === i + 1),
}))
const continueBtn = () => (S.practice ? btn('继续上次练习', 'resumePractice()', 'soft') : '')
const mastered = (k) => ok(k) && !S.flags[k]
const orderByNeed = (ids) => [
  ...shuffle(ids.filter(needwork)),
  ...shuffle(ids.filter((k) => !needwork(k) && !ok(k))),
  ...shuffle(ids.filter(mastered)),
]
function miniRound(n = 10) {
  const ids = orderByNeed(chapterIds).slice(0, n)
  start(ids, '随手练 · ' + ids.length + ' 题', 'hub')
}
function optionOrder(k) {
  const q = qs[k]
  return q && q.type === '单选' ? shuffle(q.o.map((_, i) => i)) : null
}
function roundOrder(ids) {
  return Object.fromEntries(ids.map((k) => [k, optionOrder(k)]).filter(([, v]) => v))
}
function orderedQuestion(k) {
  const q = qs[k],
    order = deck?.order?.[k]
  if (!order) return q
  return {
    ...q,
    o: order.map((i) => q.o[i]),
    a: order.map((i, j) => (q.a.includes(letters[i]) ? letters[j] : '')).join(''),
  }
}
function quickSet(i, mode = 'all') {
  const row = qsets[i]
  let ids = row.ids
  if (mode === 'miss') ids = ids.filter((k) => !mastered(k))
  if (mode === 'mix') ids = shuffle(ids)
  start(ids, row.name, 'quiz')
}
function mixedRound(type) {
  const ids = chapterIds.filter((k) => !type || qs[k].type === type)
  start(orderByNeed(ids).slice(0, 20), (type || '跨章') + ' · 20 题', 'quiz')
}
function quizHome(keep = false) {
  const controls = btn('跨章 20 题', 'mixedRound()', 'pri') + continueBtn()
  frame(
    head(
      '分章练习',
      '先思考，再提交。单选题打乱选项顺序，答题记录按题号保存。',
      '<div class="wrap">' + controls + '</div>',
    ) +
      `<div class="wrap mb">${btn('只练单选', "mixedRound('单选')", 'little') + btn('只练判断', "mixedRound('判断')", 'little') + btn('随手练 10 题', 'miniRound()', 'soft little')}</div>
 <div class="tri">${qsets
   .map(
     ({ name, desc, ids }, i) => `<section class="card deck">
 <div class="spread"><span class="up">${count(ids, (k) => qs[k].type === '单选')} 单选　${count(ids, (k) => qs[k].type === '判断')} 判断</span>${tag(ids.length + ' 题', 'bdg')}</div>
 <h3>${escapeHtml(name)}</h3><p class="sub" style="flex:1">${desc}</p>${Qstats(ids)}
 <div class="wrap">${btn('顺序练', 'quickSet(' + i + ')', 'pri little') + btn('乱序', 'quickSet(' + i + ',"mix")', 'little') + btn('待巩固', 'quickSet(' + i + ',"miss")', 'little', ids.every(mastered))}</div>
 <details><summary>按考点选题</summary>${ids.map((id, j) => btn(j + 1 + '　' + escapeHtml(qs[id].tag) + (mastered(id) ? '　✓' : needwork(id) ? '　↻' : ''), "start(['" + id + "'],'单题练习','quiz')", 'linebtn')).join('')}</details>
 </section>`,
   )
   .join('')}</div>
 <div class="note mt">猜对的题也可以标记，稍后在错题本重做。两套计时模拟卷另设题目，交卷后查看解析。</div>`,
    keep,
  )
}
