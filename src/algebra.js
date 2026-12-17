// Purely local worked examples. Each instance has an independent, disposable data set.
;(() => {
  if (!globalThis.customElements || customElements.get('db-algebra')) return
  const css = __ALGEBRA_STYLE__
  const people = [
    ['01', '小林'],
    ['02', '小周'],
    ['03', '小陈'],
    ['04', '小叶'],
  ]
  const classes = ['C1', 'C2', 'C3']
  const initial = [
    ['01', 'C1'],
    ['01', 'C2'],
    ['01', 'C3'],
    ['02', 'C1'],
    ['03', 'C2'],
  ]
  const nameOf = (id) => people.find(([s]) => s === id)[1]
  const fmt = (a) => (a.length ? a.join('、') : '∅')
  const set = (a) => (a.length ? '{' + a.join(', ') + '}' : '∅')
  const ids = people.map((r) => r[0])
  const unique = (a) => [...new Set(a)]
  const tabs = [
    ['select', 'σ', '选择', '筛行'],
    ['project', 'π', '投影', '取列去重'],
    ['join', '⋈', '自然连接', '按列配对'],
    ['divide', '÷', '除', '满足全部'],
  ]
  const extra = [
    ['sets', '并、差、交、积'],
    ['anti', '没选某门课'],
    ['both', '两门都选'],
  ]
  function button(value, label, active = false, disabled = false) {
    return `<button type="button" data-action="${value}" aria-pressed="${active}" ${disabled ? 'disabled' : ''}>${label}</button>`
  }
  function table(caption, cols, rows, style = () => '', note = '', column = -1) {
    return `<figure><figcaption>${caption}<span>${rows.length} 行 · ${cols.length} 列</span></figcaption><div class="box"><table aria-label="${caption}"><thead><tr>${cols.map((c) => '<th scope="col">' + c + '</th>').join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr class="${style(r, i)}">${r.map((v, j) => `<td class="${j === column ? 'hit' : ''}">${v === null ? 'NULL' : v}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}">没有满足条件的行</td></tr>`}</tbody></table></div>${note ? `<p class="caption">${note}</p>` : ''}</figure>`
  }
  const pair = (a, b, narrow = false) => `<div class="split ${narrow ? 'narrow' : ''}">${a}${b}</div>`
  const math = (s) => `<div class="math">${s}</div>`
  const answer = (s) => `<div class="answer">${s}</div>`
  const warning = (s) => `<p class="caution">${s}</p>`
  const rowIds = (title, a, style, note) =>
    table(
      title,
      ['Sno 学号'],
      a.map((s) => [s]),
      style,
      note,
    )
  const sc = ['Sno 学号', 'Cno 课号'],
    student = ['Sno 学号', 'Sname 姓名']
  const chooser = (prefix, list, choice) =>
    `<div class="opts">${list.map(([v, t]) => button(prefix + '-' + v, t, choice === v)).join('')}</div>`
  const scName = '选课表 SC'
  const selExpr = (c) => `σ<sub>Cno='${c}'</sub>(SC)`
  const idExpr = (c) => `π<sub>Sno</sub>(${selExpr(c)})`
  const minusExpr = (c) => `π<sub>Sno</sub>(Student) − ${idExpr(c)}`
  class AlgebraLab extends HTMLElement {
    constructor() {
      super()
      this.attachShadow({ mode: 'open' })
      this.reset()
      this.shadowRoot.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-action]')
        if (!b || b.disabled) return
        const a = b.dataset.action
        const [field, v, part] = a.split('-')
        const edit = this.shadowRoot.querySelector('details.edit')?.open
        if (field === 'reset') this.reset()
        else if (field === 'mode') {
          this.mode = v
          this.step = 0
        } else if (field === 'step') this.step = Number(v)
        else if (field === 'course') {
          this.course = v
        } else if (field === 'col') {
          this.col = v
        } else if (field === 'join') {
          this.join = v
        } else if (field === 'setop') {
          this.setop = v
        } else if (field === 'need') {
          if (this.need.includes(v) && this.need.length === 1) return
          this.need = classes.filter((c) => (c === v ? !this.need.includes(c) : this.need.includes(c)))
        } else if (field === 'edit') {
          const key = v + '-' + part
          if (this.rows.has(key)) this.rows.delete(key)
          else this.rows.add(key)
        } else return
        this.render(edit && field !== 'reset')
        const active = this.shadowRoot.querySelector('[data-action="' + a + '"]')
        active?.focus({ preventScroll: true })
        if (field === 'step') {
          const h = this.shadowRoot.querySelector('.steps')
          if (h && h.getBoundingClientRect().top < 72) h.scrollIntoView({ block: 'start' })
        }
      })
    }
    reset() {
      const start = this.getAttribute('start')
      this.mode = [...tabs, ...extra].some((v) => v[0] === start) ? start : 'select'
      this.rows = new Set(initial.map((x) => x.join('-')))
      this.step = 0
      this.course = 'C1'
      this.col = 'Sno'
      this.need = ['C1', 'C2']
      this.join = 'inner'
      this.setop = 'minus'
    }
    connectedCallback() {
      if (!this.shadowRoot.children.length) {
        this.reset()
        this.render()
      }
    }
    get sc() {
      return [...this.rows].sort().map((k) => k.split('-'))
    }
    enrolled(s, c) {
      return this.rows.has(s + '-' + c)
    }
    roster(c) {
      return ids.filter((s) => this.enrolled(s, c))
    }
    pickCourse() {
      return chooser(
        'course',
        classes.map((c) => [c, c]),
        this.course,
      )
    }
    render(open = false) {
      const fifth = this.getAttribute('level') === '5'
      const simple = this.hasAttribute('compact')
      const body = {
        select: () => this.selection(),
        project: () => this.projection(),
        join: () => this.connection(),
        divide: () => this.division(),
        sets: () => this.sets(),
        anti: () => this.minus(),
        both: () => this.both(),
      }[this.mode]()
      const level = Number(this.getAttribute('level') || 9)
      const more = extra.filter(([v]) => v === 'sets' || v === this.mode || level >= (v === 'anti' ? 7 : 8))
      const sub = fifth
        ? '第五讲主学并、差、交、笛卡儿积。下方四个符号可以先试，正式用法在第六到八讲。'
        : 'Student 一行是一名学生，SC 一行是一次选课。点符号看运算前后的表。'
      this.shadowRoot.innerHTML = `<style>${css} .steps{scroll-margin-top:88px}</style><article>
       <div class="top"><span class="eyebrow">复习补充 · 可改数据</span><button type="button" data-action="reset">恢复示例 ↺</button></div>
       ${simple ? '' : '<h2>同一份选课记录，四种不同用法</h2>'}<p>${sub}</p>
       <nav aria-label="四种专门关系运算">${tabs.map(([v, s, t, n]) => button('mode-' + v, `<b><i>${s}</i>${t}</b><span>${n}</span>`, this.mode === v)).join('')}</nav>
       <div class="more">${more.map(([v, t]) => button('mode-' + v, t, this.mode === v)).join('')}${fifth ? '<small>第 5 讲重点</small>' : ''}</div>
       <section aria-live="polite" aria-atomic="false">${body}</section>
       <details class="edit" ${open ? 'open' : ''}><summary>改选课记录，观察结果</summary>
       <p>点「已选」取消，点「＋」选课。每个格子对应 SC 里的一行。只影响这个示例，不会记入练习。</p>
       <div class="matrix"><span>学生</span>${classes.map((c) => '<span>' + c + '</span>').join('')}
       ${people.map(([s, n]) => `<b>${s} ${n}</b>${classes.map((c) => `<button type="button" data-action="edit-${s}-${c}" aria-label="${n} 选 ${c}" aria-pressed="${this.enrolled(s, c)}">${this.enrolled(s, c) ? '已选' : '＋'}</button>`).join('')}`).join('')}</div>
       <p class="caption">现在 Student 有 4 行，SC 有 ${this.sc.length} 行。切换上方运算时会沿用这些数据。</p></details>
       </article>`
    }
    selection() {
      const c = this.course
      const a = this.sc,
        kept = a.filter((r) => r[1] === c)
      return `<h3>σ 选择 · 保留哪些行？</h3><p>第六讲。下标写条件，括号里写要筛的表。试着换一门课。</p>${this.pickCourse()}${math(selExpr(c) + '　只保留 ' + c + ' 的记录')}
     ${pair(
       table('运算前 · SC', sc, a, (r) => (r[1] === c ? 'hit' : 'dim'), '绿色行符合条件。'),
       table('选择后', sc, kept),
     )}
     ${answer(`原有 ${a.length} 行，满足条件的有 ${kept.length} 行。<em>学号和课号两列都还在。</em>条件只决定要不要这一行。`)}`
    }
    projection() {
      const a = this.sc,
        idx = this.col === 'Sno' ? 0 : this.col === 'Cno' ? 1 : -1
      const raw = idx === -1 ? a : a.map((r) => [r[idx]])
      const result = raw.filter((r, i) => i === raw.findIndex((v) => v.join('|') === r.join('|')))
      const repeat = raw.find((r, i) => i !== raw.findIndex((v) => v.join('|') === r.join('|')))
      return `<h3>π 投影 · 留下哪些列？</h3><p>第六讲。下标写要保留的列名。关系代数的结果是集合，取列后完全相同的行只留一条。</p>
       ${chooser(
         'col',
         [
           ['Sno', '只留学号'],
           ['Cno', '只留课号'],
           ['Sno,Cno', '保留两列'],
         ],
         this.col,
       )}
       ${math('π<sub>' + this.col + '</sub>(SC)')}
       ${pair(
         table('运算前 · SC', sc, a, () => '', idx < 0 ? '两列都保留。' : '绿色列被保留。', idx),
         table('投影并去重', idx < 0 ? sc : [sc[idx]], result),
       )}
       ${answer(`${repeat ? '例如 ' + repeat[0] + ' 原来出现 ' + raw.filter((r) => r[0] === repeat[0]).length + ' 次，只取这一列后合成 1 行。' : '剩下的记录没有完全相同的行。'}<em>${a.length} 行变成 ${result.length} 行</em>，去掉了 ${a.length - result.length} 条重复记录。`)}`
    }
    connection() {
      const left = this.join === 'left',
        list = this.sc
      const result = people.flatMap(([s, n]) => {
        const match = list.filter((x) => x[0] === s)
        return !match.length && left ? [[s, n, null]] : match.map(([_, c]) => [s, n, c])
      })
      const missing = people.filter(([s]) => !list.some(([v]) => v === s)).map((r) => r[1])
      return `<h3>⋈ 自然连接 · 给课号配上姓名</h3><p>第七讲。比较所有同名列。这两张表只有学号 Sno 同名，学号相等就拼成一行，Sno 只保留一列。</p>
       ${chooser(
         'join',
         [
           ['inner', '自然连接'],
           ['left', '对比左外连接'],
         ],
         this.join,
       )}
       ${math('Student ' + (left ? '⟕' : '⋈') + ' SC')}
       ${pair(
         table('学生表 Student', student, people, ([s]) => (s === '01' ? 'hit' : '')),
         table('选课表 SC', sc, list, ([s]) => (s === '01' ? 'hit' : '')),
       )}
       ${table('按相同学号配对', ['Sno 学号', 'Sname 姓名', 'Cno 课号'], result, (r) => (r[2] === null ? 'other' : r[0] === '01' ? 'hit' : ''))}
       ${answer(`小林选了 ${list.filter(([s]) => s === '01').length} 门课，在这张结果表中占 ${result.filter(([s]) => s === '01').length} 行。${missing.length ? fmt(missing) + '没有选课，' + (left ? '左外连接保留学生，课号补 NULL。' : '这次没配上，不会出现在自然连接结果里。') : '每位学生都有选课记录，两种连接的结果相同。'}`)}
       <p class="caption">带条件的连接可以指定其他配对条件。这里演示不写条件的自然连接。</p>`
    }
    division() {
      const req = this.need
      const source = this.sc,
        got = ids.map((s) => classes.filter((c) => this.enrolled(s, c)))
      const result = ids.filter((s) => req.every((c) => this.enrolled(s, c)))
      const missing = (s) => req.filter((c) => !this.enrolled(s, c))
      return `<h3>÷ 除 · 要求的课是否全选了？</h3><p>第八讲。把每个学号选过的课列成清单，逐一对照要求。多选没关系，缺任意一门就不符合。点课号增加或减少要求，至少留一门。</p>
      <div class="opts">要求课程 ${classes.map((c) => button('need-' + c, (req.includes(c) ? '✓ ' : '＋ ') + c, req.includes(c), req.length === 1 && req.includes(c))).join('')}</div>
      ${math('π<sub>Sno,Cno</sub>(SC) ÷ K　　K(Cno) = ' + set(req))}
      ${pair(
        table('选课记录', ['Sno', 'Cno'], source, (r) => (req.includes(r[1]) ? 'hit' : 'dim')),
        table(
          '要求表 K',
          ['Cno'],
          req.map((c) => [c]),
        ),
      )}
      ${table(
        '逐人对照 · 这一步是草稿',
        ['学生', '选过的课', '还缺'],
        people.map(([s, n], i) => [s + ' ' + n, fmt(got[i]), fmt(missing(s))]),
        ([s]) => (result.includes(s.slice(0, 2)) ? 'hit' : ''),
      )}
      <div style="margin-top:10px">${rowIds('除法结果', result)}</div>
      ${answer(`${result.length ? fmt(result.map(nameOf)) + '满足全部要求。' : '没人满足全部要求，结果为空。'}<em>课号用来核对，最后只输出学号。</em>只选了一部分不够。`)}`
    }
    sets() {
      const a = this.roster('C1'),
        b = this.roster('C2')
      const key = this.setop
      const [sign, explain, rows] = {
        union: [
          '∪',
          '至少选过一门，两个名单合起来去重。',
          unique([...a, ...b])
            .sort()
            .map((x) => [x]),
        ],
        minus: [
          '−',
          '选了 C1 但没选 C2，保留 A 中没有出现在 B 的学号。',
          a.filter((x) => !b.includes(x)).map((x) => [x]),
        ],
        reverse: [
          '−',
          '选了 C2 但没选 C1。差集有方向，交换后结果可能不同。',
          b.filter((x) => !a.includes(x)).map((x) => [x]),
        ],
        intersect: [
          '∩',
          '两门都选，留下两个名单里都有的学号。',
          a.filter((x) => b.includes(x)).map((x) => [x]),
        ],
        product: [
          '×',
          '把 A 中每个学号与 B 中每个学号配成一对。行数相乘，列数相加。',
          a.flatMap((x) => b.map((y) => [x, y])),
        ],
      }[key]
      const form = key === 'reverse' ? 'B − A' : 'A ' + sign + ' B'
      return `<h3>并、差、交和笛卡儿积</h3><p>第五讲。已给两张只有学号的名单，A 是选 C1 的人，B 是选 C2 的人。先看清哪张表在左边。</p>
     ${pair(rowIds('名单 A', a), rowIds('名单 B', b), true)}
     ${chooser(
       'setop',
       [
         ['union', 'A ∪ B'],
         ['minus', 'A − B'],
         ['reverse', 'B − A'],
         ['intersect', 'A ∩ B'],
         ['product', 'A × B'],
       ],
       key,
     )}
     ${math(form + '　' + explain)}
     ${table('运算结果', key === 'product' ? ['A.Sno', 'B.Sno'] : ['Sno 学号'], rows)}
     ${answer(key === 'product' ? a.length + ' × ' + b.length + ' = ' + rows.length + ' 对。即使左右是同一个人，也是一个有序搭配。' : '并、差、交要先检查两边列数相同，对应列取自同一个域。这个例子两边都是一列学号。')}`
    }
    both() {
      const a = this.roster('C1'),
        b = this.roster('C2')
      const common = a.filter((s) => b.includes(s)),
        either = unique([...a, ...b]).sort()
      return `<h3>综合 · C1 和 C2 都选了</h3>
      <p>第八讲。先把选课记录分别变成两份学号名单，再看两个集合的重合部分。</p>
      ${math('A = ' + idExpr('C1') + '<br>B = ' + idExpr('C2'))}
      ${pair(
        rowIds('A 选过 C1', a, ([s]) => (common.includes(s) ? 'hit' : '')),
        rowIds('B 选过 C2', b, ([s]) => (common.includes(s) ? 'hit' : '')),
        true,
      )}
      ${pair(rowIds('A ∪ B · 至少一门', either), rowIds('A ∩ B · 两门都选', common), true)}
      ${answer('两门都选的学号为 ' + set(common) + '。也可用 π<sub>Sno,Cno</sub>(SC) ÷ K，令 K 只有一列 Cno，两行分别为 C1 和 C2。')}
      ${warning('同一行的课号无法既等于 C1 又等于 C2。满足“都选了”的通常是同一学号下的两行记录。')}`
    }
    minus() {
      const c = this.course,
        list = this.sc,
        yes = this.roster(c),
        no = ids.filter((s) => !yes.includes(s)),
        ret = people.filter(([s]) => no.includes(s))
      const wrong = unique(list.filter((r) => r[1] !== c).map((r) => r[0]))
      const extra = wrong.filter((s) => !no.includes(s)),
        miss = no.filter((s) => !wrong.includes(s))
      const names = (a) => fmt(a.map(nameOf))
      const form = 'π<sub>Sno,Sname</sub>((' + minusExpr(c) + ') ⋈ Student)'
      const steps = [
        [
          '读两张表',
          '要找没选 ' + c + ' 的学生，姓名在哪儿？',
          pair(table('全体学生 Student', student, people), table(scName, sc, list)),
          '学生表里有所有人，包括完全没选课的人。选课表里只有发生过的选课，且没有姓名。',
        ],
        [
          'σ 选行',
          selExpr(c),
          pair(
            table('原选课表', sc, list, (r) => (r[1] === c ? 'hit' : 'dim')),
            table(
              '只留 ' + c,
              sc,
              list.filter((r) => r[1] === c),
            ),
          ),
          '先找出选过这门课的记录。接下来要把这些人排除。',
        ],
        [
          'π 取列',
          'A = π<sub>Sno</sub>(Student)<br>B = ' + idExpr(c),
          pair(rowIds('A · 全体学号', ids), rowIds('B · 选过 ' + c, yes), true),
          '先把两边都变成只有一列学号的名单。不能用带姓名的 Student 直接减一列学号。',
        ],
        [
          '− 做差',
          'A − B = ' + minusExpr(c),
          pair(
            rowIds('全体，划掉选过的', ids, ([s]) => (yes.includes(s) ? 'cut' : 'hit')),
            rowIds('没选 ' + c, no),
            true,
          ),
          '现在只剩学号，还不能直接取姓名。',
        ],
        [
          '⋈ 补姓名',
          '(A − B) ⋈ Student',
          pair(rowIds('剩下的学号', no), table('按 Sno 连接', student, ret)),
          '按学号回到 Student 找姓名。这里的学生表示例只列两列，完整学生表还可能有性别、年龄和院系。',
        ],
        [
          'π 交结果',
          form,
          table('最后只留学号、姓名', student, ret),
          '从最内层向外读。先找选过的人，从全体里减掉，再连接找姓名，最后只输出题目要求的两列。这个问题无需使用除法。',
        ],
      ]
      const i = this.step,
        [, expr, body, text] = steps[i]
      return `<h3>综合 · 谁没选 ${c}？</h3><p>学完第七讲再做。每点一次“下一步”，看清这张表现在有哪些列。</p>${this.pickCourse()}
       <div class="steps">${steps.map(([t], j) => button('step-' + j, j + 1 + ' ' + t, i === j)).join('')}</div>
       <div class="step">${math(expr)}${body}${answer(text)}
       <div class="story"><b>${i + 1} / ${steps.length}</b><button type="button" data-action="step-${i - 1}" ${i === 0 ? 'disabled' : ''}>上一步</button>
       <button type="button" class="next" data-action="step-${i === 5 ? 0 : i + 1}">${i === 5 ? '再走一遍' : '下一步 →'}</button></div></div>
       <details><summary>为什么直接筛课号 ≠ ${c} 会出错？</summary>
       ${math("π<sub>Sno</sub>(σ<sub>Cno≠'" + c + "'</sub>(SC))")}
       ${pair(
         rowIds('选过其他课', wrong, ([s]) => (extra.includes(s) ? 'other' : '')),
         rowIds('没有选 ' + c, no, ([s]) => (miss.includes(s) ? 'hit' : '')),
         true,
       )}
       ${warning('误收的同学有 ' + names(extra) + '。漏掉的同学有 ' + names(miss) + '。选过其他课的人也可能选过 ' + c + '，完全没选课的人则根本不在 SC 里。' + (!extra.length && !miss.length ? '这组数据碰巧结果相同。试着让一个人同时选两门。' : ''))}</details>`
    }
  }
  customElements.define('db-algebra', AlgebraLab)
})()
