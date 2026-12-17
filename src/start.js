function localPanel() {
  const popup = $('pop')
  popup.innerHTML = `<div class="spread"><h2>进度备份</h2>${btn('关闭', "$('pop').close()", 'little')}</div>
 <p class="sub mt">${location.protocol === 'file:' ? '离线文件的进度保存在当前浏览器中，移动文件可能让记录不可见。' : '网页版的进度只保存在当前浏览器中，不会自动同步到其他设备。'} 清理浏览数据或换设备前，请先下载备份，再在新设备上导入同一版本的 JSON。</p>
 <div class="wrap mt">${btn('下载进度备份', 'exportState()', 'pri') + btn('选择进度文件', "$('localInput').click()")}
 <input hidden id="localInput" type="file" accept=".json,application/json" onchange="loadState(this.files[0]);this.value=''"></div>
 <p class="sub mt">备份包含答题记录、标记、计划、笔记、SQL 草稿和已交卷成绩。正在进行的练习轮次与计时不随文件迁移。只导入自己保存的文件。</p>
 <div class="sep"><h3>需要自动同步？</h3><p class="sub mt">仓库提供可选的个人站点部署方式。每个站点使用独立配对码，无需向本项目提交个人数据。</p>
 <a href="https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review/blob/main/docs/sync.md" rel="noopener noreferrer" target="_blank">查看双端部署说明 ↗</a></div>`
  if (!popup.open) popup.showModal()
}
function sourceHome() {
  frame(
    head('资料与说明', '河南财经政法大学《数据库原理与应用》期末复习资料 · 学生自编') +
      `<div class="column">
 <section class="card"><h3>进度与错题</h3>
 <p class="sub mt">${withCloud ? '本实例由部署者管理。配对码持有人可以读取和修改进度，切换设备前请确认已经同步。' : '练习记录和 SQL 草稿只保存在当前浏览器，建议每天结束后导出一次。'} 请自行保管进度文件。</p>
 <div class="wrap mt">${btn(withCloud ? '同步与换机' : '进度备份', 'openCloud()', 'pri') + btn('导出错题与笔记', 'exportMistakes()', '', !errors().length)}</div></section>
 <section class="card"><h3>怎么学</h3><p class="mt">从学生名单开始，按课程的第 1 至 6 章顺序学习。每节都有自编讲解、课件页码和即时练习。学完当天内容后再做一次巩固，隔天先重温再学新课。讲稿与 PPT 链接会在联网时打开课程作者的 Gitee 页面。模拟卷的时间、题量和评分只用于练习，正式考试以当学期课程通知为准。</p>
 <div class="wrap mt">${btn('从第一节开始', 'openLesson(100)', 'soft little') + btn('四天安排', "go('plan')", 'little') + btn('考点速查', "go('guide')", 'little')}</div></section>
 <section class="card"><h3>关于 SQL 判题</h3><p class="mt">参考解按 MySQL 8 书写。网页使用 sql.js 的内存 SQLite，每次验证重新建库。查询、视图和数据修改使用两组数据，建表和索引用结构及约束样例检查。样例通过不能证明所有情况下都正确。授权等 MySQL 专用写法请对照要点自行评价。</p>
 <p class="mt">要在 Navicat 练习，可在自己的 MySQL 8.0.16 或更高版本的测试环境运行 examples/mysql-practice.sql。先确认练习库名未被使用。所有人员、学号和借阅记录均为虚构。</p></section>
 <section class="card license"><h3>开放源码与参考资料</h3><p class="mt">同学自编的复习工具，与学校官方发布及考试题库无关。练习采用独立编写的题目、模拟题与虚构数据。课件请访问课程作者的公开仓库。</p>
 <div class="wrap mt"><a class="pill" target="_blank" rel="noopener noreferrer" href="https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review">GitHub 项目 ↗</a>
 <a class="pill" target="_blank" rel="noopener noreferrer" href="https://gitee.com/yaojianfeng/shujuku-2026">课程仓库 ↗</a>
 <a class="pill" target="_blank" rel="noopener noreferrer" href="https://dev.mysql.com/doc/refman/8.0/en/">MySQL 8 手册 ↗</a></div>
 <details><summary>程序及第三方许可</summary><pre>${escapeHtml(license)}</pre></details></section></div>`,
  )
}
document.addEventListener('focusin', (e) => {
  if (e.target.matches('input,textarea')) document.body.classList.add('typing')
})
document.addEventListener('focusout', () => document.body.classList.remove('typing'))
window.addEventListener('hashchange', readCourseLink)
readCourseLink()
