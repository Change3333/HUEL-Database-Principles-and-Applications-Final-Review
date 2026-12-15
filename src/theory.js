function nfSelect(i) {
  nfi = i
  nfSet = nfitems[i][2] && nfitems[i][3]
  nfStep = 0
  nfKeys = ''
  nfGuess = ''
  nfChecked = false
  go('nf')
}
function nfix(u, x) {
  return [...u].filter((a) => x.includes(a)).join('')
}
function toggleNF(c) {
  let u = nfitems[nfi][0]
  nfSet = nfSet.includes(c) ? nfSet.replace(c, '') : nfix(u, nfSet + c)
  nfStep = 0
  nfHome(true)
}
function closure(u, f, x) {
  let curr = nfix(u, x),
    steps = [{ set: curr, from: '起点' }]
  while (1) {
    const hit = f.filter(
      ([l, r]) => [...l].every((a) => curr.includes(a)) && ![...r].every((a) => curr.includes(a)),
    )
    if (!hit.length) return steps
    curr = nfix(u, curr + hit.map((t) => t[1]).join(''))
    steps.push({ set: curr, from: hit.map((p) => p.join('→')).join('、') })
  }
}
function keysOf(u, f) {
  let combos = ['']
  for (let c of u) combos = combos.concat(combos.map((k) => k + c))
  const hits = combos.sort((a, b) => a.length - b.length).filter((k) => closure(u, f, k).at(-1).set === u)
  return hits
    .filter((x) => !hits.some((k) => k.length < x.length && [...k].every((c) => x.includes(c))))
    .sort()
}
function nfHome(keep = false) {
  if (!nfSet && nfStep === 0 && nfKeys === '' && nfGuess === '' && !keep) nfSet = nfitems[nfi][3]
  const [u, raw, name, initial, level, why] = nfitems[nfi],
    deps = raw.split(' ').map((s) => s.split('>'))
  const steps = closure(u, deps, nfSet),
    final = steps.at(-1).set,
    keys = keysOf(u, deps)
  const typed = nfKeys
    .toUpperCase()
    .split(/[、，,;\s；]+/)
    .filter(Boolean)
    .map((x) => nfix(u, x))
    .sort()
  const correct =
    keys.join(',') === typed.join(',') &&
    nfGuess === level &&
    !Array.from(nfKeys.toUpperCase().replace(/[、，,;\s；]+/g, '')).some((a) => !u.includes(a))
  const result = nfStep >= steps.length - 1
  frame(
    head(
      '闭包与范式',
      '每次把左边已齐的依赖用一遍，直到没有新属性。以下均假定已满足 1NF，只判断到 BCNF。',
      btn('看分解例题', 'showGuide(9)'),
    ) +
      `<div class="chipset">${nfitems.map((a, i) => btn(i + 1 + '  ' + a[2], 'nfSelect(' + i + ')', nfi === i ? 'active' : '')).join('')}</div>
 <div class="grid"><div class="column"><section class="card"><div class="spread"><h2>${name}</h2>${tag('例 ' + (nfi + 1) + ' / 5')}</div>
 <div class="schema mt"><div class="dep">R(${[...u].join(', ')})</div><div class="dep">F = { ${deps.map((z) => z.join(' → ')).join(' , ')} }</div></div>
 <h3 class="mt">1　选一个属性集，求闭包</h3><p class="sub">点字母加入或移除。先在纸上写下一轮，再点按钮核对。</p>
 <div class="wrap mt">${[...u].map((a) => btn(a, 'toggleNF("' + a + '")', 'nfbtn ' + (nfSet.includes(a) ? 'selected' : ''))).join('')}${btn('下一轮 ' + icon('arrow'), 'nfStep++;nfHome(true)', 'pri', result || !nfSet)}${btn('重来', 'nfStep=0;nfHome(true)', 'flat')}</div>
 <div class="mt">${steps
   .slice(0, nfStep + 1)
   .map(
     (r, i) =>
       `<div class="qrow"><span class="dim">${i ? '第 ' + i + ' 轮' : '起点'}</span><b class="dep">${r.set || '∅'}</b><span class="green">${r.from}</span></div>`,
   )
   .join('')}</div>
 ${result ? `<div class="feedback neutral"><b>${nfSet || '∅'}⁺ = {${[...final].join(', ')}}</b>　${final === u ? (keys.includes(nfSet) ? '覆盖全部属性，去掉任何一个都不再覆盖全体。它是候选码。' : '覆盖全部属性，但可以继续删属性。它只是超码，尚未最小化。') : '还缺 ' + [...u].filter((c) => !final.includes(c)).join('、') + '。不是超码。换一组起点再算。'}</div>` : ''}</section>
 <section class="card"><h3>2　填出全部候选码与最高范式</h3><p class="sub">一组字母表示一个码，多个码用逗号隔开，例如 AC,BC。顺序不限。</p><div class="wrap mt">
 <input aria-label="所有候选码" class="txt" placeholder="候选码" maxlength="70" value="${escapeHtml(nfKeys)}" oninput="nfKeys=this.value">
 <select aria-label="最高范式" onchange="nfGuess=this.value">${['', '1NF', '2NF', '3NF', 'BCNF'].map((t) => `<option value="${t}" ${t === nfGuess ? 'selected' : ''}>${t || '选最高范式'}</option>`).join('')}</select>
 ${btn('核对推导', 'nfChecked=true;nfHome(true)', 'pri')}</div>
 ${nfChecked ? `<div class="feedback ${correct ? '' : 'bad'}"><strong>${correct ? '完全正确' : '再对照一次'}</strong><p>候选码为 ${keys.join('、')}，最高为 ${level}。</p><p>${why}</p></div>` : ''}</section></div>
 <aside class="column"><div class="card tight"><h3>手算顺序</h3><p class="sub mt">① 看谁从未出现在右边，这些属性必须入码。</p><p class="sub mt">② 算闭包。试删属性，检验最小性。还要查有没有替代的码。</p><p class="sub mt">③ 所有候选码取并，圈出全部主属性。</p><p class="sub mt">④ 看非主属性是否部分依赖于码，再用非平凡依赖检验 3NF 与 BCNF。</p><div class="mt wrap">${btn('看范式定义', 'showGuide(8)', 'little')}</div></div>
 <div class="card tight tint"><h3>换种问法</h3><p class="mt">练完再回答“公共属性能决定哪一边？”“原依赖在子表上还能检验吗？”这是两件不同的事。</p><div class="mt">${btn('看分解示例', 'showGuide(9)', 'little')}</div></div></aside></div>`,
    keep,
  )
}

function showGuide(i) {
  gp = i
  go('guide')
}
function gotoCh(ch) {
  showGuide(pages.findIndex((p) => p.ch === ch))
}
function guideHome() {
  const page = pages[gp]
  frame(
    head('考点速查', '11 页手册的网页版本。先回忆关键条件，再看正文，最后合上资料自查。') +
      `<div class="chipset">${pages.map((p, i) => btn(i + 1 + ' ' + ['安排', '绪论', '关系代数', '连接分组', '嵌套', '建表更新', '授权', '完整性', '判范式', '分解', '考前'][i], 'showGuide(' + i + ')', gp === i ? 'active' : '')).join('')}</div>
 <div class="column guide"><article class="card"><div class="spread mb"><span class="up">${page.k}</span>${page.ch && page.ch <= 6 ? btn('练这一章', 'quickSet(' + (page.ch - 1) + ')', 'soft little') : ''}</div><h2>${page.title}</h2><p class="lead">${page.lead}</p>${page.html}<div class="sep"><b>合上资料</b><p>${page.task}</p></div></article>
 <div class="spread">${btn('上一页', 'showGuide(' + (gp - 1) + ')', '', gp === 0)}${btn('下一页', 'showGuide(' + (gp + 1) + ')', 'pri', gp === pages.length - 1)}</div></div>`,
  )
}
