// A new in-memory database for every trial. No network, disk, external user database or credentials.
const wasmText = '__WASM__'
const ready = initSqlJs({ wasmBinary: Uint8Array.from(atob(wasmText), (c) => c.charCodeAt(0)) })
function need(ok, msg) {
  if (!ok) throw Error(msg)
}
function rows(db, query, cap = 300) {
  const st = db.prepare(query)
  let v = []
  try {
    const names = st.getColumnNames()
    while (st.step()) {
      need(v.length < cap, '结果超过 300 行，先检查连接条件。')
      v.push(st.get().map((x) => (typeof x == 'string' ? x.slice(0, 800) : x)))
    }
    return { columns: names, values: v }
  } finally {
    st.free()
  }
}
function canonical(arr, sort) {
  let x = arr.map((r) =>
    JSON.stringify(r.map((a) => (typeof a === 'number' ? Math.round(a * 1e6) / 1e6 : a))),
  )
  return sort ? x.sort() : x
}
function cmp(a, b, ordered = false) {
  if (a.columns.length !== b.columns.length)
    return '返回 ' + a.columns.length + ' 列，应有 ' + b.columns.length + ' 列。检查 SELECT 的列和顺序。'
  if (a.values.length !== b.values.length)
    return '返回 ' + a.values.length + ' 行，预期 ' + b.values.length + ' 行。检查连接、去重和筛选范围。'
  const x = canonical(a.values, !ordered),
    y = canonical(b.values, !ordered)
  if (x.join('\n') === y.join('\n')) return ''
  if (ordered && x.slice().sort().join('\n') === y.slice().sort().join('\n'))
    return '值都匹配，但排列顺序不同。检查每个排序键的方向。'
  return '行列数量相符，但有值或列顺序不同。注意 NULL、计数口径、是否过早四舍五入。'
}
const tests = {
  A1: {
    name: 'Student_A',
    cols: ['sno', 'sname', 'ssex', 'sage', 'sdept'],
    keys: ['sno'],
    valid: [
      ["(Sno,Sname,Ssex,Sage) VALUES ('1','甲','男',15)", '合法记录与默认值'],
      [" VALUES ('2','乙','女',45,'IS')", '上边界 45 和女性'],
      [" VALUES ('3','丙',NULL,NULL,'MA')", '可空的性别和年龄'],
    ],
    invalid: [
      [" VALUES ('1','丁','男',19,'IS')", '主键重复'],
      [" VALUES ('5',NULL,'女',20,'MA')", '姓名非空'],
      [" VALUES ('6','乙','女',20,'MA')", '姓名唯一'],
      [" VALUES ('7','戊','其他',20,'MA')", '性别取值'],
      [" VALUES ('8','己','男',14,'MA')", '年龄下界'],
      [" VALUES ('9','庚','女',46,'MA')", '年龄上界'],
    ],
  },
  A2: {
    name: 'SC_A',
    cols: ['sno', 'cno', 'grade'],
    keys: ['sno', 'cno'],
    fk: ['cno:course:cno', 'sno:student:sno'],
    valid: [
      [" VALUES ('S001','C1',NULL)", '成绩允许为空'],
      [" VALUES ('S001','C2',0)", '同一人可选另一门课，成绩可为 0'],
      [" VALUES ('S002','C1',100)", '同一课程可多人选，成绩可为 100'],
    ],
    invalid: [
      [" VALUES ('S001','C1',72)", '联合主键不能重复'],
      [" VALUES ('S005','C3',101)", '成绩上界'],
      [" VALUES ('S005','C2',-1)", '成绩下界'],
      [" VALUES ('999999999','C1',75)", '学号外键'],
      [" VALUES ('S002','C9',75)", '课程号外键'],
    ],
  },
  Y5: {
    name: 'Reserve_A',
    cols: ['rid', 'bid', 'waitdays'],
    keys: ['rid', 'bid'],
    fk: ['bid:book:bid', 'rid:reader:rid'],
    valid: [
      [" VALUES ('R01','B01',1)", '合法下界'],
      [" VALUES ('R01','B02',30)", '合法上界'],
      [" VALUES ('R02','B01',7)", '允许多位读者预约同一本书'],
    ],
    invalid: [
      [" VALUES ('R01','B01',3)", '组合唯一'],
      [" VALUES ('R03','B01',0)", '天数下界'],
      [" VALUES ('R03','B02',31)", '天数上界'],
      [" VALUES ('R03','B03',NULL)", '天数非空'],
      [" VALUES ('R99','B01',5)", '读者外键'],
      [" VALUES ('R01','B99',5)", '图书外键'],
    ],
  },
}
function checkTable(db, id) {
  const t = tests[id],
    f = rows(db, 'PRAGMA table_info(' + t.name + ')').values
  need(f.length, '表名应为 ' + t.name + '。')
  need(f.map((x) => x[1].toLowerCase()).join() == t.cols.join(), '核对字段名、顺序和数量。')
  need(
    f
      .filter((x) => x[5])
      .sort((a, b) => a[5] - b[5])
      .map((r) => r[1].toLowerCase())
      .join() == t.keys.join(),
    '请检查主键及其列的先后顺序。',
  )
  if (t.fk) {
    const refs = rows(db, 'PRAGMA foreign_key_list(' + t.name + ')')
      .values.map((r) => [r[3], r[2], r[4]].join(':').toLowerCase())
      .sort()
    need(refs.join() == t.fk.join(), '外键应逐项指向正确的父表和列。')
  }
  for (const [vals, why] of t.valid) {
    try {
      db.run('INSERT INTO ' + t.name + vals)
    } catch (e) {
      throw Error('合法测试未通过，检查' + why + '。')
    }
  }
  if (id === 'A1')
    need(
      rows(db, "SELECT Sdept FROM Student_A WHERE Sno='1'").values[0][0] === '未分配',
      '检查系别的默认值。',
    )
  for (const [vals, why] of t.invalid) {
    let rejected = false
    try {
      db.run('INSERT INTO ' + t.name + vals)
    } catch {
      rejected = true
    }
    need(rejected, '意外接受了不合法记录，检查' + why + '。')
  }
  return rows(
    db,
    "SELECT name AS '字段',type AS '类型',pk AS '主键位次' FROM pragma_table_info('" + t.name + "')",
  )
}
function clean(s) {
  return s
    .replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ')
    .trim()
    .replace(/;+\s*$/, '')
    .trim()
}
function spec(q, s) {
  need(s.length > 0, '请先写下你的答案。')
  need(s.length < 12000, '这条答案太长，请只保留解题语句。')
  need(
    !/[\uFF0C\uFF08\uFF09\u2018\u2019\u201c\u201d\uFF1B]/.test(s.replace(/'[^']*'/g, '')),
    '发现中文标点。请改用英文逗号、括号、单引号和分号。',
  )
  const parts = s
    .split(';')
    .map((x) => x.trim())
    .filter(Boolean)
  need(
    parts.length === (q.kind === 'index' ? 2 : 1),
    q.kind === 'index' ? '请分别提交两条 CREATE INDEX。' : '本题请只写一条语句。',
  )
  const checks = {
    build: /^create\s+table\b/i,
    view: /^create\s+view\b/i,
    index: /^create\s+index\b/i,
    query: /^(select|with)\b/i,
    alter: /^alter\s+table\b/i,
    change: /^(update|delete|insert)\b/i,
  }
  need(
    parts.every((x) => checks[q.kind].test(x)),
    '语句类型与题意不符。检查开头的关键字。',
  )
  if (q.kind === 'change')
    need(
      new RegExp('^' + q.ref.split(' ')[0] + '\\b', 'i').test(s),
      '按要求使用对应的 INSERT、UPDATE 或 DELETE。',
    )
  const must = {
    natural: [/\bnatural\s+(inner\s+)?join\b/i, '请使用 NATURAL JOIN。'],
    exists: [/\bexists\s*\(/i, '本题指定用 EXISTS。'],
    notexists: [/\bnot\s+exists\s*\(/i, '本题指定用 NOT EXISTS。'],
    in: [/\bin\s*\(\s*select\b/i, '本题指定用 IN 子查询。'],
    union: [/\bunion\b/i, '使用 UNION 连接两条查询。'],
    derived: [/\b(from|join)\s*\(\s*select\b/i, '需要在 FROM 或 JOIN 后接派生表。'],
  }
  if (q.req) need(must[q.req][0].test(s), must[q.req][1])
  if (q.order) need(/\border\s+by\b/i.test(s), '题目要求排序，请明确写 ORDER BY。')
  if (q.kind === 'query')
    need(
      !/\b(update|delete|insert|replace|create|drop|attach|detach|pragma|vacuum)\b/i.test(s),
      '查询题请仅写 SELECT。',
    )
}
function explainErr(msg) {
  if (/no such column/i.test(msg)) return '找不到列。先检查表名、别名、列名和字符串引号。'
  if (/no such table/i.test(msg)) return '找不到表或视图。确认当前题的表名，每次运行都会恢复初始数据。'
  if (/ambiguous column/i.test(msg)) return '列名不明确。多张表有同名列，请加上表别名。'
  if (/misuse of aggregate/i.test(msg)) return '聚合函数位置不合适。筛组用 HAVING，或把聚合值先放进子查询。'
  if (/syntax error|incomplete input/i.test(msg))
    return '语法暂未通过。检查括号、逗号、子句顺序和引号。仅 MySQL 支持的语法请再到练习库核验。'
  if (/constraint failed/i.test(msg))
    return '违反了约束。检查主键是否重复、父表是否存在相应记录、取值是否违规。'
  return ''
}
async function grade(q, d, input) {
  const SQL = await ready
  let preview = null,
    stage = 0
  try {
    const s = clean(input)
    spec(q, s)
    let reason = ''
    for (stage = 0; stage < 2; stage++) {
      let db = new SQL.Database(),
        gold = new SQL.Database()
      try {
        const src = 'PRAGMA foreign_keys=ON;\n' + d.ddl + '\n' + d.data + '\n' + (stage ? d.alt : '')
        db.run(src)
        gold.run(src)
        if (q.kind === 'query') {
          let result = rows(db, s),
            std = rows(gold, q.ref)
          if (!stage) preview = result
          reason = cmp(result, std, q.order)
        } else {
          db.run(s)
          gold.run(q.ref)
          if (q.kind === 'change') {
            if (!stage) preview = rows(db, q.probe)
            for (const table of d.tables) {
              let a = rows(db, 'SELECT * FROM ' + table),
                b = rows(gold, 'SELECT * FROM ' + table)
              if (cmp(a, b)) {
                reason = '修改后的 ' + table + ' 表与目标不同。核对要改变的值、行数与 WHERE 条件。'
                break
              }
            }
          } else if (q.kind === 'view') {
            const a = rows(db, q.probe),
              b = rows(gold, q.probe)
            if (!stage) preview = a
            reason = cmp(a, b)
            if (!reason && a.columns.join().toLowerCase() !== b.columns.join().toLowerCase())
              reason = '视图列名需要和题面一致。'
          } else if (q.kind === 'build') {
            preview = checkTable(db, q.id)
            break
          } else if (q.kind === 'index') {
            for (let [n, t, cols] of [
              ['idx_dept', 'Student', 'sdept'],
              ['idx_cg', 'SC', 'cno,grade'],
            ]) {
              need(
                rows(
                  db,
                  "SELECT name FROM sqlite_master WHERE type='index' AND lower(name)='" +
                    n +
                    "' AND lower(tbl_name)='" +
                    t.toLowerCase() +
                    "'",
                ).values.length,
                '检查索引 ' + n + ' 和它所在的表。',
              )
              need(
                rows(db, 'PRAGMA index_info(' + n + ')')
                  .values.map((x) => x[2])
                  .join()
                  .toLowerCase() === cols,
                '检查 ' + n + ' 的列和排列顺序。',
              )
            }
            preview = rows(
              db,
              "SELECT name AS '索引',tbl_name AS '表' FROM sqlite_master WHERE name LIKE 'idx_%'",
            )
            break
          } else if (q.kind === 'alter') {
            preview = rows(db, "SELECT name AS '列',type AS '类型' FROM pragma_table_info('Student')")
            const r = rows(db, 'PRAGMA table_info(Student)').values
            need(
              r.length === 6 &&
                r[5][1].toLowerCase() === 'sbirth' &&
                r[5][2].toLowerCase() === 'date' &&
                !r[5][3],
              '检查新增列的名称、DATE 类型和能否为空。',
            )
            break
          }
        }
        if (reason) break
      } finally {
        db.close()
        gold.close()
      }
    }
    return {
      ok: !reason,
      preview,
      msg: reason
        ? stage
          ? '原样例正确，换一组数据后不符。' + reason
          : reason
        : ['index', 'build', 'alter'].includes(q.kind)
          ? '通过结构或约束样例。再对照 MySQL 检查列类型与定义。'
          : '两组样例均通过。再确认题目要求的写法和输出列。',
    }
  } catch (e) {
    return {
      ok: false,
      preview,
      msg:
        (stage === 1 ? '换一组数据后，' : '') +
        (explainErr(e.message) || e.message) +
        (explainErr(e.message) ? ' ' + e.message.slice(0, 180) : ''),
    }
  }
}
// Worked examples use an isolated, read-only copy. They never grade or store an attempt.
async function previewQuery(d, input) {
  let db
  try {
    const s = clean(input)
    spec({ kind: 'query' }, s)
    const SQL = await ready
    db = new SQL.Database()
    db.run(d.ddl + '\n' + d.data + '\nPRAGMA query_only=ON;')
    return { ok: true, preview: rows(db, s) }
  } catch (e) {
    return { ok: false, msg: [explainErr(e.message), e.message.slice(0, 180)].filter(Boolean).join(' ') }
  } finally {
    db?.close()
  }
}
self.onmessage = async (e) => {
  try {
    const { q, d, input, previewOnly } = e.data
    self.postMessage(previewOnly ? await previewQuery(d, input) : await grade(q, d, input))
  } catch {
    self.postMessage({ failed: true, msg: '离线执行器启动失败，可对照参考解或用本地 MySQL 练习。' })
  }
}
