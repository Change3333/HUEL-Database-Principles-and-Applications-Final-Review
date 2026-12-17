# 河南财经政法大学《数据库原理与应用》期末复习资料

学生自编的非官方复习工具，覆盖第 1～6 章。用 **30 分钟** 做一次诊断，再按错题补概念、写 SQL，最后换两套表结构做闭卷模拟。

**[打开网页版，直接刷题](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/)**　·　[下载离线版](https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review/releases/latest/download/HUEL-DB-Review.html)　·　[复习手册](docs/复习手册.md)　·　[MySQL 练习库](https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review/releases/latest/download/mysql-practice.sql)　·　[自建双端同步](docs/sync.md)

<p>
  <img src="docs/images/desktop.png" alt="电脑端首页，展示分章进度、SQL 专项、错题本和每天的复习任务" width="75%">
  <img src="docs/images/mobile.png" alt="手机端首页，可切换刷题、SQL 和错题本" width="23%">
</p>

## 第一次用

1. **手机或电脑**都可以直接[打开网页版](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/)，无需登录、安装数据库或配置密钥。iPhone 用户可以在 Safari 里点「分享」→「添加到主屏幕」。
2. 进入「闭卷模拟」→「起点诊断」，独立完成 14 道客观题和 3 道 SQL。交卷后看解析，把猜对的题也标记一下。
3. 回到「七天安排」按任务练习。在「错题本」重做，给自己留一句能指出错误原因的笔记。
4. 练完点「进度备份」→「下载进度备份」。浏览器按本地环境保存记录，移动文件、换浏览器或清理站点数据都可能影响读取。用同版本的 JSON 备份可以合并记录，未交卷的计时和当前练习轮次不会随文件迁移。

**需要断网使用时**，请先在电脑上[下载离线版](https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review/releases/latest/download/HUEL-DB-Review.html)，用 Edge 或 Chrome 打开。网页、题库和 SQL 引擎都在同一个 HTML 文件里。

**网页版的进度只保存在当前浏览器里。** 网页版、离线文件和其他设备的进度各自独立。可以通过「进度备份」手动迁移，也可以按[个人同步版说明](docs/sync.md)自建站点进行自动同步。

## 练什么

共 **212 道自编练习**。诊断卷从现有练习中抽取，以下数量只统计一次。

| 内容 | 数量 | 怎么练 |
| --- | ---: | --- |
| 分章练习 | 96 | 每章 10 道单选、6 道判断。可顺序练，也可先做错题和未做题 |
| SQL 专项 | 46 | 从建表、查询、更新练到视图、授权与约束 |
| 闭卷模拟 A、B | 70 | 每卷 30 道客观题、5 道 SQL，建议各用 75 分钟。A 卷用选课库，B 卷换成借阅库 |

另有 **5 个交互式闭包与候选码例题** 和 **11 节考点速查**。题量、计时和分值均为自测安排，考试要求以当学期教师通知为准。

<details>
<summary>查看 SQL 实练界面和一道反查询示例</summary>

![在临时数据库中验证用 NOT EXISTS 查找未选某门课的学生](docs/images/sql.png)

例如「找出没选 C1 的学生」还包括从未选过课的人。先想清楚外层查询要保留哪些人，再用相关子查询排除有 C1 记录的人。直接筛选选课表中课程号不等于 C1 的行，既会遗漏没选过课的人，也可能误收同时选了多门课的人。

</details>

### SQL 如何判分

专项和模拟卷合计 **56 道书写题**，其中 46 道可自动验证，10 道对照要点自评。自动验证在浏览器的 Web Worker 中用 [sql.js](https://github.com/sql-js/sql.js) 创建临时 SQLite 数据库。每次都从头建库，查询结果、数据变化或表结构按题目分别检查。

参考解按 MySQL 8 编写。SQLite 与 MySQL 的语法和行为有差异，样例通过也不能证明所有数据上都正确。练习权限、角色等 MySQL 专用语句时，请对照题目要点和 [MySQL 8 手册](https://dev.mysql.com/doc/refman/8.0/en/)。

如需在 Navicat 中实练，可以在自己的 **MySQL 8.0.16+ 测试环境**运行 [mysql-practice.sql](examples/mysql-practice.sql)。脚本会创建 `huel_review_lab`，请先确认没有同名库。两套场景均为虚构数据。

## 七天安排

每天约 5 小时。程序把每一天拆成可勾选的任务，时间少时可以只练当天列出的重点题。

| 天数 | 重点 | 完成后闭卷自查 |
| --- | --- | --- |
| 1 | 绪论、关系数据库、单表查询 | 能画出三级模式与两级映像，解释空值怎样参与比较 |
| 2 | 关系代数、连接与分组 | 能保留未选课的学生，区分 `WHERE` 和 `HAVING` |
| 3 | 子查询、集合、更新与视图 | 能从空白写出「没选某课」和「高于本人平均分」 |
| 4 | 安全性、完整性与建表 | 能独立写主外键、检查约束和列级授权 |
| 5 | 关系数据理论 | 能手算闭包、找全候选码，判断最高范式及分解性质 |
| 6 | 选课模拟 A | 交卷后逐题订正，合上解析重写错题 |
| 7 | 借阅模拟 B | 换表后先找主外键，再独立完成查询 |

## 本地构建

使用 Node.js 22.12 或更高版本和 npm。只想刷题可以直接用上方的网页链接。

```sh
git clone https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review.git
cd HUEL-Database-Principles-and-Applications-Final-Review
npm ci
npm run check
```

构建产物在 `dist/`。`npm test` 会校验题库引用、SQL 参考解和常见错误解、候选码、进度合并、加密与同步接口。修改题目或提交修正前，可以先读[贡献说明](CONTRIBUTING.md)。

要更新 GitHub Pages，运行 `npm run build:pages`，将 `dist/pages/` 中的 `index.html`、`apple-touch-icon.png` 和 `.nojekyll` 发布到 `gh-pages` 分支根目录。网站使用该分支，单独推送 `main` 不会更新网页。请勿发布个人同步版的 `.local/` 或 `.deploy/`。

| 目录 | 内容 |
| --- | --- |
| [data](data) | 分章题、模拟题、两套数据库场景、七天安排与手册源数据 |
| [src](src) | 练习界面、判题、计时和错题本 |
| [src/sync](src/sync) | 可选的配对、离线缓存、进度合并及云函数 |
| [scripts](scripts) | 离线版和个人同步版的构建脚本 |
| [tests](tests) | 可离线运行的自动化测试 |

## 资料来源与许可

复习范围参考[《数据库原理与应用》课程学习站](https://gitee.com/yaojianfeng/shujuku-2026)。感谢课程团队公开学习资源。课件和配套材料请从原仓库获取并遵循其使用说明。

本项目由学生自编，与学校和任课教师的官方发布无关。仓库不收录学习通原题、个人答题记录或课程课件。程序和自编内容按 [MIT 许可](LICENSE) 开放，第三方依赖保留各自许可。离线版可在「资料与说明」查看随程序分发的许可文本。
