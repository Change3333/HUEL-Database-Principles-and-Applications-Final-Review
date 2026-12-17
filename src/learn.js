// Small edits to runnable examples help readers move from recognizing syntax to writing it.
const queries = {
  300: [
    [
      '只看姓名',
      'SELECT Sname\nFROM Student;',
      '一列是姓名。试着在 Sname 前面增加 Sno 和英文逗号。没有 ORDER BY 时，行的顺序不保证相同。',
    ],
    [
      '学号和姓名',
      'SELECT Sno, Sname\nFROM Student;',
      '只改了 SELECT 后面的内容，人数没变，多了一列学号。',
    ],
    ['看所有列', 'SELECT * FROM Student;', '星号代表表中全部列。再试试只输出 Sname 和 Sdept。'],
  ],
  301: [
    [
      '看基本表',
      'SELECT Cno, Cname, Ccredit\nFROM Course;',
      '这里用 SELECT 读课程数据。建一张新表要换成 CREATE TABLE。',
    ],
  ],
  304: [
    [
      '筛选和排序',
      "SELECT Sno, Sname, Sage\nFROM Student\nWHERE Sdept = 'CS'\nORDER BY Sage DESC, Sno ASC;",
      '同龄时按学号升序。把 CS 换成 MA 后，返回的行有哪些变化？',
    ],
    [
      '匹配一个字符',
      "SELECT Sname, Sdept\nFROM Student\nWHERE Sname LIKE '_晨%';",
      '开头的下划线正好占一个字符，末尾的百分号可以匹配零个字符。',
    ],
    [
      '不同院系',
      'SELECT DISTINCT Sdept\nFROM Student\nORDER BY Sdept;',
      '去掉 DISTINCT，看看院系相同的人会不会合并。',
    ],
  ],
  305: [
    [
      '按课号分组',
      'SELECT Cno, COUNT(*) AS total,\n       COUNT(Grade) AS graded, AVG(Grade) AS mean\nFROM SC\nGROUP BY Cno\nORDER BY Cno;',
      'C3 有两条记录，只有一条有成绩。把 Cno 全部改为 Sno 可以按学生统计。',
    ],
    [
      '先筛行',
      'SELECT Cno, AVG(Grade) AS mean\nFROM SC\nWHERE Grade > 80\nGROUP BY Cno ORDER BY Cno;',
      '低分在算平均值之前就被排除了。',
    ],
    [
      '再筛组',
      'SELECT Cno, AVG(Grade) AS mean\nFROM SC\nGROUP BY Cno\nHAVING AVG(Grade) > 80\nORDER BY Cno;',
      '这次计算了整组平均分。想一想 C1 为什么消失。',
    ],
  ],
  306: [
    [
      '条件放在 ON',
      "SELECT s.Sno, s.Sname, x.Grade\nFROM Student s LEFT JOIN SC x\n  ON s.Sno = x.Sno AND x.Cno = 'C1'\nORDER BY s.Sno;",
      'S008 没选课，仍保留其姓名。',
    ],
    [
      '条件放在 WHERE',
      "SELECT s.Sno, s.Sname, x.Grade\nFROM Student s LEFT JOIN SC x ON s.Sno = x.Sno\nWHERE x.Cno = 'C1'\nORDER BY s.Sno;",
      '同样的条件移到 WHERE 后，比较 S006 和 S008。',
    ],
    [
      '看两种计数',
      'SELECT s.Sno, COUNT(*) AS total,\n       COUNT(x.Cno) AS courses\nFROM Student s LEFT JOIN SC x ON s.Sno = x.Sno\nGROUP BY s.Sno ORDER BY s.Sno;',
      'S008 的结果一列是 1，一列是 0。',
    ],
  ],
  307: [
    [
      '没有选过 C1',
      "SELECT s.Sno, s.Sname FROM Student s\nWHERE NOT EXISTS (\n  SELECT 1 FROM SC x\n  WHERE x.Sno = s.Sno AND x.Cno = 'C1'\n)\nORDER BY s.Sno;",
      '删除 NOT 后就变成“存在一条 C1 选课记录”。',
    ],
    [
      '高于自己的均分',
      'SELECT x.Sno, x.Cno, x.Grade\nFROM SC x\nWHERE x.Grade > (\n  SELECT AVG(y.Grade) FROM SC y\n  WHERE y.Sno = x.Sno\n)\nORDER BY x.Sno, x.Cno;',
      '只把关联条件两边的 Sno 换成 Cno，比较的群体就会变化。',
    ],
    [
      '两门都选',
      "SELECT s.Sno FROM Student s\nWHERE NOT EXISTS (\n  SELECT 1 FROM Course c\n  WHERE c.Cno IN ('C1','C2')\n  AND NOT EXISTS (\n    SELECT 1 FROM SC x\n    WHERE x.Sno=s.Sno AND x.Cno=c.Cno\n  )\n)\nORDER BY s.Sno;",
      '没有一门要求的课没选。把范围扩大到 C1、C2、C3 再试一次。',
    ],
  ],
  308: [
    [
      '两份名单合并',
      "SELECT Sno FROM SC WHERE Cno='C1'\nUNION\nSELECT Sno FROM SC WHERE Cno='C2'\nORDER BY Sno;",
      '将 UNION 换成 UNION ALL，比较出现两次的学号。',
    ],
    [
      '派生表',
      'SELECT s.Sname, m.mean\nFROM Student s JOIN (\n  SELECT Sno, AVG(Grade) AS mean\n  FROM SC GROUP BY Sno\n) m ON s.Sno=m.Sno\nORDER BY s.Sno;',
      '括号里产生 Sno、mean 两列。外层只能看到派生表输出的列。',
    ],
  ],
  309: [
    [
      '先查再改',
      "SELECT * FROM SC\nWHERE Cno='C1' AND Grade < 60;",
      '先确认这些行就是目标。此处只运行查询，随堂题支持写入临时表。',
    ],
  ],
  310: [
    ['普通比较', 'SELECT * FROM SC WHERE Grade <> 60;', '不等于 60 的条件无法找到缺考记录。'],
    ['显式判空', 'SELECT * FROM SC WHERE Grade IS NULL;', '单独找出缺考记录。'],
    ['两种都要', 'SELECT * FROM SC\nWHERE Grade <> 60 OR Grade IS NULL;', '在普通比较后补充判空条件。'],
  ],
  311: [
    [
      '看视图内的查询',
      "SELECT Sno, Sname, Sdept\nFROM Student WHERE Sdept='CS';",
      '先确认行和列符合要求。练习中加上 CREATE VIEW 名称 AS 即可保存这个查询定义。',
    ],
  ],
  312: [
    [
      '并列最高分',
      "SELECT Sno, Grade FROM SC\nWHERE Cno='C1' AND Grade=(\n  SELECT MAX(Grade) FROM SC WHERE Cno='C1'\n);",
      '内层确定本门课的最高分，外层找所有并列的行。要计算别的课，内外两处都要改。',
    ],
  ],
  407: [
    [
      '限制行列',
      "SELECT Sno, Sname FROM Student\nWHERE Sdept='CS';",
      '只留下计算机系的学号和姓名。这个查询本身不会改变任何用户的权限。',
    ],
  ],
  610: [
    [
      '按公共列连接',
      'SELECT s.Sno, s.Sname, c.Cname, x.Grade\nFROM Student s JOIN SC x ON s.Sno=x.Sno\nJOIN Course c ON c.Cno=x.Cno\nORDER BY s.Sno, c.Cno;',
      '以每条选课记录为单位，从两张表取回姓名、课名。结果中为什么没有 S008？',
    ],
  ],
}
const workedSQL = {
  302: [
    '建一张班级表',
    'CREATE TABLE Class (\n  ClassId CHAR(3) PRIMARY KEY,\n  Title VARCHAR(30) NOT NULL\n);\nALTER TABLE Class ADD Room VARCHAR(20);',
    '先看表名和括号，再逐列读类型与约束。最后一条语句给已有表加了一列。',
  ],
  303: [
    '建立复合索引',
    'CREATE INDEX idx_dept_no\nON Student(Sdept, Sno);',
    '这是按院系、学号的顺序组织的索引。它不会强制查询结果的显示顺序。',
  ],
  309: [
    '把查询条件移入修改语句',
    "UPDATE SC\nSET Grade = Grade + 5\nWHERE Cno = 'C1' AND Grade < 60;",
    '只在练习数据中使用。先核对查询结果，避免因为漏掉范围而影响整张表。',
  ],
  311: [
    '保存与查询视图',
    "CREATE VIEW CS_List AS\nSELECT Sno, Sname, Sdept\nFROM Student WHERE Sdept='CS'\nWITH CHECK OPTION;\n\nSELECT * FROM CS_List;",
    '这是 MySQL 示例。WITH CHECK OPTION 约束通过视图进行的写入。',
  ],
  404: [
    '把读表和改分分开写',
    "GRANT SELECT ON school.SC\nTO 'marker'@'localhost';\n\nGRANT UPDATE(Grade) ON school.SC\nTO 'marker'@'localhost';\n\nREVOKE UPDATE(Grade) ON school.SC\nFROM 'marker'@'localhost';",
    '最后一步只收回更新列的权限。这里只练书写。',
  ],
  405: [
    '角色从创建到启用',
    "CREATE ROLE 'assistant_read';\nGRANT SELECT ON school.Course TO 'assistant_read';\nGRANT 'assistant_read' TO 'helper'@'localhost';\nSET DEFAULT ROLE 'assistant_read' TO 'helper'@'localhost';",
    '把角色给账号时没有 ON。默认角色在后续登录时启用。',
  ],
  501: [
    '声明复合主码',
    'CREATE TABLE SignUp (\n  Sno CHAR(9),\n  ActivityId CHAR(4),\n  PRIMARY KEY (Sno, ActivityId)\n);',
    '把整个组合写入一项 PRIMARY KEY 约束。',
  ],
  502: [
    '允许院系号暂空',
    'CREATE TABLE Dept (\n  Dno CHAR(3) PRIMARY KEY\n);\nCREATE TABLE MemberList (\n  Sno CHAR(9) PRIMARY KEY,\n  Dno CHAR(3),\n  FOREIGN KEY (Dno) REFERENCES Dept(Dno)\n    ON DELETE SET NULL\n);',
    '这里的院系号允许为空，删除对应院系时保留学生记录。下方再换成选课记录比较。',
  ],
  503: [
    '两列一起检查',
    'CREATE TABLE EventTime (\n  StartsAt DATETIME NOT NULL,\n  EndsAt DATETIME NOT NULL,\n  CHECK (EndsAt >= StartsAt)\n);',
    '结束不能早于开始。NOT NULL 排除未知时刻，CHECK 比较两列。',
  ],
  504: [
    '把限制命名',
    'ALTER TABLE SC\nADD CONSTRAINT ck_grade\nCHECK (Grade BETWEEN 0 AND 100);',
    '读成“给 SC 加一条名叫 ck_grade 的检查规则”。',
  ],
  506: [
    '把变动写入日志表',
    'CREATE TRIGGER save_change\nAFTER UPDATE ON SC\nFOR EACH ROW\nINSERT INTO GradeLog (Sno, Cno, Delta)\nVALUES (NEW.Sno, NEW.Cno, NEW.Grade - OLD.Grade);',
    '假设练习库已有 GradeLog 表，新旧成绩均有值。此例每更新一行就写一条记录，包括分数没变化的情况。',
  ],
}
function demoBox(id) {
  const variants = queries[id]
  if (!variants) return ''
  return `<section class="queryLab"><div class="spread"><h3>动手运行</h3>${tag('临时 SQLite · 不计分', 'bdg')}</div>
    <div class="queryChoices">${variants.map(([t], i) => `<button type="button" class="little" aria-pressed="${i === 0}" onclick="chooseQuery(${i})">${t}</button>`).join('')}</div>
    <textarea id="demoSQL" aria-label="修改示例查询" class="editor" rows="${Math.min(12, variants[0][1].split('\n').length + 1)}" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" oninput="$('demoOutput').innerHTML=''">${escapeHtml(variants[0][1])}</textarea>
    <div class="wrap"><button class="pri" id="demoRun" type="button" onclick="runExample()">${icon('play')} 运行查询</button>${btn('恢复示例', 'chooseQuery(exampleIndex)', 'flat little')}</div>
    <p class="sub mt" id="demoTip">${escapeHtml(variants[0][2])}</p>
    <div id="demoOutput" aria-live="polite"></div>
    <details><summary>看三张表和原始数据</summary>${structure(0)}</details>
  </section>`
}
let exampleIndex = 0
function chooseQuery(i) {
  if (busy || !$('demoSQL')) return
  exampleIndex = i
  const [, v, tip] = queries[lessonId][i]
  document
    .querySelectorAll('.queryChoices button')
    .forEach((b, j) => b.setAttribute('aria-pressed', j === i))
  $('demoSQL').value = v
  $('demoSQL').rows = Math.min(12, v.split('\n').length + 1)
  $('demoOutput').innerHTML = ''
  $('demoTip').textContent = tip
}
async function runExample() {
  if (busy || route !== 'lesson' || !$('demoSQL')) return
  const btn = $('demoRun'),
    query = $('demoSQL').value
  busy = true
  btn.disabled = true
  let r
  try {
    r = await execute(null, query, true)
  } finally {
    busy = false
    btn.disabled = false
  }
  if (btn !== $('demoRun') || $('demoSQL')?.value !== query) return
  $('demoOutput').innerHTML = r.ok
    ? `<b class="green">查询结果</b>${table(r.preview)}`
    : `<div class="feedback bad">${escapeHtml(r.msg)}</div>`
  revealEl('demoOutput')
}
function sampleBox(id) {
  if (!workedSQL[id]) return ''
  const [t, src, msg] = workedSQL[id]
  return `<section class="sqlReading"><span class="up">MySQL 示例 · 只读</span><h3>${t}</h3><pre>${escapeHtml(src)}</pre><p class="sub">${escapeHtml(msg)}</p></section>`
}
function pauseLesson(id) {
  const b = groupById.get(id)
  rememberGroup(b)
  S.done[readKey(id)] = true
  storeNow()
  go(fromSchedule ? 'plan' : 'hub')
  toast('已记下阅读进度，可随时回来练题。')
}
function algebraExample(id) {
  const start = { 205: 'sets', 206: 'select', 207: 'join', 208: 'divide', 210: 'anti' }[id]
  if (!start) return ''
  return `<db-algebra compact start="${start}" level="${id % 100 || 9}"></db-algebra>`
}
function exerciseReference(k, group) {
  const q = info(k)
  const related = q.earlier || []
  const rel = related.length
    ? `<div class="wrap lessonPrereq">先修讲解　${related.map((id) => btn(whereLabel(groupById.get(id)), 'openLesson(' + id + ')', 'flat little')).join('')}</div>`
    : ''
  const modes = {
    // The product is introduced alone in lesson 1, then compared with set operations in lesson 5.
    'L2-05': group?.id === 205 ? 'sets' : null,
    'L2-07': 'sets',
    'L2-13': 'sets',
    'L2-08': 'both',
    'L2-03': 'select',
    'L2-04': 'project',
    'L2-24': 'project',
    'L2-06': 'join',
    'L2-14': 'join',
    'L2-09': 'divide',
    'L2-23': 'divide',
    D3: 'anti',
    T12: 'anti',
    D5: 'divide',
    B6: 'both',
  }
  const mode = modes[k]
  const level = group?.ch === 2 ? group.id % 100 || 9 : 9
  const demo = mode
    ? `<details class="lessonAlgebra"><summary>${mode === 'anti' ? '分六步看没选课的学生' : '用选课表演示运算'}</summary><db-algebra compact start="${mode}" level="${level}"></db-algebra></details>`
    : ''
  const back = group && group.id !== q.lessonId ? `<div class="wrap mb">${lnk(q.ch, q.lessonId)}</div>` : ''
  return back + rel + demo
}
function lessonView() {
  const b = groupById.get(lessonId)
  if (!b?.ch) return go('hub')
  exampleIndex = 0
  const left = pendingIds(b).length,
    idx = lessons.indexOf(b),
    next = lessons[idx + 1],
    prev = lessons[idx - 1]
  const nfMap = { 602: 1, 604: 1, 605: 2, 606: 3, 608: 0, 609: 2, 610: 0 }
  const label = completed(b)
    ? '重练本节'
    : hasRead(b)
      ? '接着练 ' + left + ' 题'
      : '读完，练 ' + left + ' 题'
  const back = fromSchedule
    ? btn(icon('back') + ' 四天安排', "go('plan')", 'flat little')
    : btn(icon('back') + ' 第 ' + b.ch + ' 章目录', 'showChapter(' + b.ch + ')', 'flat little')
  const goPractice = btn(label + ' ' + icon('arrow'), 'beginGroup(' + b.id + ')', 'pri')
  const m = inChapter(b.ch)
  frame(`<div class="lessonShell">
   <div class="spread lessonTop">${back}${tag(whereLabel(b) + '　/　约 ' + b.mins + ' 分钟', 'bdg')}</div>
   <div class="lessonLayout">
    <article class="card lessonText">
     <h1>${escapeHtml(b.title)}</h1>
     <div class="lessonSources"><span>第 ${b.ch} 章 PPT 第 ${b.ppt} 页</span>${chapterLinks(b.ch)}</div>
     <h2 class="lessonHook">${escapeHtml(b.hook)}</h2>
     <p>${fmt(b.body)}</p>
     <div class="caseText"><b>举个例子</b><p>${fmt(b.example)}</p></div>
     ${algebraExample(b.id)}
     ${extraWalk(b)}
     ${demoBox(b.id)}${sampleBox(b.id)}
     <section class="lessonAction"><div class="up">趁现在，动手试一遍</div>
       <p>${fmt(b.action)}</p>
       <div class="wrap mt">${goPractice}${hasRead(b) ? '' : btn('标为已读，稍后练', 'pauseLesson(' + b.id + ')', 'flat little')}</div>
     </section>
     <div class="spread lessonNav">${btn(icon('back') + ' 上一节', 'openLesson(' + (prev?.id || 0) + ',' + fromSchedule + ')', 'little', !prev)}
      ${next ? btn('下一节 ' + icon('arrow'), 'openLesson(' + next.id + ',' + fromSchedule + ')', 'little') : btn('三轮巩固 ' + icon('arrow'), 'setDay(4)', 'soft little')}</div>
     <p class="caption mt">翻页不会自动标记已学。读过讲解并提交随堂题后，计为完成一节。</p>
    </article>
    <aside class="column sticky lessonAside">
      <div class="card tight"><div class="spread"><h3>随堂练习</h3>${tag(b.ids.length - left + ' / ' + b.ids.length, 'bdg')}</div>
       <p class="sub mt">${b.ids.map((k) => escapeHtml(qs[k]?.tag || sql[k].name)).join('、')}</p>
       <div class="mt wrap">${goPractice}</div>
       <p class="caption mt">点选后看解析。SQL 写完后验证或对照要点。</p>
      </div>
      <div class="card tight"><h3>第 ${b.ch} 章　${chap[b.ch]}</h3>
       <p class="sub mt">本章完成 ${count(m, completed)} / ${m.length} 节</p>${bar(count(m, completed), m.length)}
       <div class="wrap mt">${btn('本章速查', 'gotoCh(' + b.ch + ')', 'little') + btn('四天安排', "go('plan')", 'little')}
       ${nfMap[b.id] !== undefined ? btn('手推属性闭包', 'nfSelect(' + nfMap[b.id] + ')', 'soft little') : ''}</div>
       <p class="caption mt">讲解和题目为自编，页码对应课程仓库的 PPT。原资料需要联网打开。</p>
      </div>
    </aside>
   </div></div>`)
  document.title = b.title + ' · 第 ' + b.ch + ' 章 · 数据库原理与应用'
}
function linkedPlay(keep = false) {
  const { ids, at, now } = deck,
    k = ids[at],
    b = groupById.get(deck.groupId)
  if (!b) return go('hub')
  const submitted = count(ids, (id) => now[id])
  const back = b.ch
    ? btn(icon('back') + ' 回看本节', 'openLesson(' + b.id + ',' + !!deck.fromSchedule + ')', 'little')
    : btn(icon('back') + ' 返回安排', "go('plan')", 'little')
  frame(
    `<div class="learnPractice">
   <div class="spread lessonTop"><div class="up">${whereLabel(b)}${b.ch ? ' · 随堂练习' : ''}</div>${back}</div>
   <div class="cols2"><section class="card">
    <div class="spread mb"><h2>${escapeHtml(b.title)}</h2><span class="unit">${at + 1} / ${ids.length}</span></div>
    ${exerciseReference(k, b)}
    ${qs[k] ? letterPanel(k) : sqlPanel(k)}
    <div class="spread sep">${btn('上一题', 'gotoTask(' + (at - 1) + ')', 'little', !at)}
    ${btn('本组小结', 'finishPractice()', 'flat little')}
    ${btn(at === ids.length - 1 ? '结束本组' : (now[k] ? '下一题' : '先跳过') + ' ' + icon('arrow'), 'nextTask()', 'soft little')}</div>
    <details ${S.notes[k] ? 'open' : ''}><summary>给自己留一句笔记</summary><textarea maxlength="500" class="notes" aria-label="练习笔记" rows="3" placeholder="用自己的话写下这道题的关键。" oninput="saveNote('${k}',this.value)">${escapeHtml(S.notes[k] || '')}</textarea></details>
    </section>
    <aside class="column sticky"><div class="card tight"><div class="spread"><h3>这一组</h3>${tag('已交 ' + submitted + ' / ' + ids.length, 'bdg')}</div>
    <div class="tilebox mt">${ids.map((id, i) => btn(qs[id] ? i + 1 : id, 'gotoTask(' + i + ')', [i === at ? 'cur' : '', now[id]?.ok ? 'filled' : now[id] ? 'fail' : '', S.flags[id] ? 'flag' : ''].join(' '))).join('')}</div>
    <p class="caption mt">绿 · 通过　橙 · 再练　圆点 · 标记</p>
    </div>
    <div class="card tight"><h3>${b.ch ? '回想一下' : '这一组怎么练'}</h3><p class="sub mt">${escapeHtml(b.hook || b.focus)}</p>
    <div class="wrap mt">${back}${btn('回到目录', "go('hub')", 'flat little')}</div></div></aside>
   </div></div>`,
    keep,
  )
}
function finishLinked() {
  if (busy) return
  const b = groupById.get(deck.groupId),
    a = deck.ids,
    rest = a.filter((k) => !deck.now[k]),
    missed = a.filter((k) => deck.now[k] && !deck.now[k].ok)
  const incomplete = pendingIds(b)
  const next = course[course.indexOf(b) + 1]
  const i = dayOf(b),
    hasPaper = days[i].paper && b === schedule[i].at(-1)
  const sameDay = next && dayOf(next) === i
  const primary = rest.length
    ? btn('补交 ' + rest.length + ' 题', 'gotoTask(' + a.indexOf(rest[0]) + ')', 'pri')
    : incomplete.length
      ? btn('继续练本组', 'beginGroup(' + b.id + ')', 'pri')
      : next
        ? btn(
            (sameDay
              ? next.ch
                ? '下一节'
                : next.slot
              : dayLabel(dayOf(next)) + (next.slot === '隔天回顾' ? ' · 隔天回顾' : '')) +
              ' · ' +
              escapeHtml(next.title) +
              ' ' +
              icon('arrow'),
            'openGroup(' + next.id + ',' + !!deck.fromSchedule + ')',
            'pri',
          )
        : btn('打开闭卷模拟', "go('exams')", 'pri')
  const back = b.ch
    ? btn('回看讲解', 'openLesson(' + b.id + ',' + !!deck.fromSchedule + ')')
    : btn('回到安排', "go('plan')")
  frame(`<div class="summaryBox"><div class="card">
   <div class="up">${whereLabel(b)} · 本组小结</div><h1 class="mt">${escapeHtml(b.title)}</h1>
   <p class="sub mt">本轮通过 ${a.length - rest.length - missed.length} 题　·　待重练 ${missed.length} 题　·　未交 ${rest.length} 题</p>
   ${bar(b.ids.length - incomplete.length, b.ids.length)}
   <p class="mt">${!completed(b) ? '进度已保存。本组还有 ' + incomplete.length + ' 题需要提交。' : b.ch ? '这节已完成。合上讲解，再用自己的话回答下面的问题。' : '本组已经完成。对照解析，把没把握的题再写一次。'}</p>
   <p class="sub mt">${escapeHtml(b.hook || b.focus)}</p>
   <div class="wrap mt">${primary}${missed.length ? btn('重练这 ' + missed.length + ' 题', 'retryLinked()', 'soft') : ''}${back}</div>
   ${hasPaper ? `<div class="wrap mt">${btn('选做 · ' + exams[days[i].paper].title, "askExam('" + days[i].paper + "')", 'soft little')}</div>` : ''}
   <div class="wrap sep">${btn('分章学习', "go('hub')", 'flat little') + btn('四天安排', "go('plan')", 'flat little') + btn('错题本', "go('errors')", 'flat little') + btn('再练整组', 'beginGroup(' + b.id + ',true)', 'flat little')}</div>
   </div></div>`)
}
function retryLinked() {
  const ids = deck.ids.filter((k) => deck.now[k] && !deck.now[k].ok)
  start(ids, deck.name, deck.menu, 0, deck.groupId)
}
