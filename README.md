# 河南财经政法大学《数据库原理与应用》期末复习资料

**[从第 1 章开始学](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-100)**　·　[打开学习首页](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/)　·　[60 节跟课目录](docs/跟课目录.md)　·　[下载离线版](https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review/releases/latest/download/HUEL-DB-Review.html)

第一次接触数据库也可以直接开始。先在一张学生表里找到安澜的学号，分清一行和一列，再试两道随堂题。学到第三章时，点一次「运行查询」就能看到自己的第一条 SQL 返回了什么。

学生自编，非官方。覆盖第 1～6 章，**60 节讲解、260 道自编练习**。手机、电脑都能用，打开即学，无需登录或安装 MySQL。新浏览器从第 1 章、0 / 60 节开始。

**[试一试关系代数](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-205)**　从两份名单算并、差、交和笛卡儿积。第 6 讲看选择与投影，第 7 讲通过连接找回姓名，第 8 讲修改必选课，观察除法的结果。各章开场对应老师的第〇讲。练习、错题与巩固题可以直接回到相应讲解。

<p>
  <img src="docs/images/desktop.png" alt="桌面学习首页，学生表和第 1 章的课程目录，进度为零" width="75%">
  <img src="docs/images/mobile.png" alt="手机学习首页，可切换学习、刷题、SQL、安排和更多" width="23%">
</p>

<details>
<summary>看一眼演示效果，试着找出没选 C1 的学生</summary>

打开[第 5 讲的补充演示](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-205)，点「选择 σ」预览下一讲的筛行。下面 5 条选课记录里，有 2 条课号是 C1，两列都还在。再切到投影 π，看看只留下学号会发生什么。

<img src="docs/images/algebra.png" alt="选择 σ 令课号等于 C1，原表五行两列，结果两行两列，原表中的匹配行用绿色标注" width="560">

学完 [第 7 讲](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-207) 后点「没选某门课」，从全体学生里减去选过 C1 的人，按学号连回学生表查姓名。改动一条选课记录，再看谁会出现在结果里。

</details>

## 每次学一节

1. **看课件和讲解。** 每节标有老师的 PPT 页码，点「老师的 PPT」或「配套讲稿」可以打开课程仓库。先读问题，再用小表逐步比较每种操作的结果。
2. **马上练。** 开场读完后点「读完，练 2 题」，选完就看解析。SQL 可以先改例子，再独立写一遍。试运行不计分。需要休息时用「标为已读，稍后练」留下进度。
3. **当天和隔天再做。** 在[四天安排](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#plan)里找「当天巩固」和「隔天回顾」。同一道题出现在另一组时会重新记录。看完并提交本节随堂题才记作完成，答错的题可以在「错题本」再练。手机的错题本在「更多」里。

### 按章查找

| 开场入口 | 学习内容 | 动手试一试 |
| --- | --- | --- |
| [第 1 章 · 绪论](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-100) | 5 节 · 数据、数据库、数据模型和三级模式 | 看整表、看一行、看一列，再添一名学生 |
| [第 2 章 · 关系数据库](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-200) | 11 节 · 码、完整性、关系代数和关系演算 | 切换选择、投影、连接与除法，看行列如何变化 |
| [第 3 章 · SQL](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-300) | 13 节 · 表、查询、更新、空值和视图 | 运行 `SELECT`，改列名和筛选条件，再独立写查询 |
| [第 4 章 · 数据库安全性](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-400) | 12 节 · 鉴别、授权、角色、审计和加密 | 从两种授权来源判断谁能修改成绩 |
| [第 5 章 · 数据库完整性](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-500) | 8 节 · 主外码、检查约束和触发器 | 比较删除父记录后子表的三种结果 |
| [第 6 章 · 关系数据理论](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-600) | 11 节 · 依赖、闭包、范式和分解 | 求全候选码，再用表格法检查无损分解 |

需要快速查定义可以看[复习手册](docs/复习手册.md)。程序还提供 5 个可自行选择属性的闭包与候选码练习。

### 集中学习时怎么排

可以按自己的节奏逐章学，也可以选[四天学完、三轮巩固](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#plan)。两种入口共用一份进度。以下用时是看课件、读讲解和练题合计的估算，休息另计。日期不限。

| 阶段 | 主要任务 | 预计用时 |
| --- | --- | ---: |
| 第 1 天 | 第 1、2 章，画出学生、课程、选课三张表，合上资料做关系运算 | 7 小时 10 分 |
| 第 2 天 | 第 3 章，独立写筛选、连接、分组、子查询和修改语句 | 8 小时 25 分 |
| 第 3 天 | 第 4、5 章，先限制谁能改成绩，再定义分数和外码规则 | 7 小时 36 分 |
| 第 4 天 | 第 6 章，从闭包推到范式，拆表后验证无损与依赖保持 | 7 小时 33 分 |
| 巩固一 | 隔天再推第 6 章，跨章练概念，默写综合查询 | 95 分钟 |
| 巩固二 | 选课场景，建表、视图、授权，另可选做模拟 A | 55 分钟 + 选做 75 分钟 |
| 巩固三 | 空值、保留全部和双重否定，另可选做借阅场景模拟 B | 58 分钟 + 选做 75 分钟 |

## 题库和 SQL 实练

| 内容 | 题数 | 练习方式 |
| --- | ---: | --- |
| 分章练习 | 144 | 每章 15 道单选、9 道判断。单选题练习时打乱选项 |
| SQL 专项 | 46 | 建表、查询、更新、视图、约束、授权等 |
| 闭卷模拟 A、B | 70 | 每卷 20 道单选、10 道判断、5 道 SQL，交卷后看解析 |

以上共 260 道。随堂练习、复习组与选做的「综合短练」会复用其中的题目，不重复计数。题量、计时与分值均为自测设计，正式考试以当学期教师通知为准。

<details>
<summary>看看第一条 SQL 怎样运行</summary>

![在浏览器中运行学生表查询，查看结果并改动查询](docs/images/sql.png)

先运行 `SELECT Sname FROM Student;`，再试 `SELECT Sno, Sname FROM Student;`。行数相同，多出来的一列是什么？点[运行第一条 SQL](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-300)自己改一下。六章共有 26 个可修改的查询示例。

</details>

SQL 专项和模拟卷合计 56 道书写题，其中 46 道自动验证，10 道对照要点自评。浏览器使用 [sql.js](https://github.com/sql-js/sql.js) 创建临时 SQLite 数据库，逐题恢复。查询和写操作会核对结果，建表与索引题还会检查部分结构或约束。

参考解使用 MySQL 8。SQLite 与 MySQL 的语法和行为有差异，通过样例也无法覆盖所有数据。授权、角色等语句请对照题目要点和 [MySQL 8 手册](https://dev.mysql.com/doc/refman/8.0/en/)。

需要用 Navicat 实练，可下载 [MySQL 练习库](https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review/releases/latest/download/mysql-practice.sql)。请先确认自己的 MySQL 8.0.16+ 测试环境中没有 `huel_review_lab` 同名库，再执行[脚本](examples/mysql-practice.sql)。示例数据均为虚构。

## 手机、离线和进度

<p><a href="https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/#lesson-100"><img src="docs/images/start.png" alt="扫码进入第一章开场，公开资料入口" width="164"></a><br>用手机扫码，直接打开第一章。这个链接只指定课节，不含学习记录。</p>

- **手机或电脑**直接[打开网页版](https://change3333.github.io/HUEL-Database-Principles-and-Applications-Final-Review/)。iPhone 可以在 Safari 中选择「分享」→「添加到主屏幕」。
- **离线使用**请在电脑上[下载单文件版](https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review/releases/latest/download/HUEL-DB-Review.html)，用 Edge 或 Chrome 打开。自编讲解、题库和 SQL 引擎都在 HTML 里。访问原课件和讲稿需要联网。[完整下载包和校验值](https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review/releases/latest)也可单独获取。
- **个人进度**仅保存在当前浏览器。网页版、离线版和其他设备各自独立。「进度备份」可以导出和合并 JSON。换设备、清理浏览器或移动文件前请先备份。练习中的轮次和考试倒计时不随文件迁移。旧版的作答、笔记、标记和草稿仍可保留，旧计划的勾选不会跳过新版课节。
- **自动同步**需要按[个人同步版说明](docs/sync.md)自行部署。请妥善保管进度备份和配对码。

## 本地构建

使用 Node.js 22.12 或更高版本与 npm。

```sh
git clone https://github.com/Change3333/HUEL-Database-Principles-and-Applications-Final-Review.git
cd HUEL-Database-Principles-and-Applications-Final-Review
npm ci
npm run check
```

构建产物在 `dist/`。`npm test` 会校验课程顺序、题目引用、示例查询、SQL 参考解和常见错误解、候选码、进度合并、加密与同步接口。贡献前请阅读[贡献说明](CONTRIBUTING.md)。

要更新 GitHub Pages，运行 `npm run build:pages`，将 `dist/pages/` 中的 `index.html`、`apple-touch-icon.png` 和 `.nojekyll` 发布到 `gh-pages` 分支根目录。网站使用该分支，单独推送 `main` 不会更新网页。请勿发布个人同步版的 `.local/` 或 `.deploy/`。

| 目录 | 内容 |
| --- | --- |
| [data](data) | 60 节跟课内容、复习安排、手册、分章题、模拟题和虚构数据 |
| [src](src) | 学习界面、分步例子、SQL 验证、计时和错题本 |
| [src/sync](src/sync) | 可选的配对、离线缓存、进度合并及云函数 |
| [scripts](scripts) | 离线版、网页版和个人同步版构建脚本 |
| [tests](tests) | 可离线运行的自动化测试 |

## 资料来源与许可

复习范围与课件页码参考[《数据库原理与应用》课程学习站](https://gitee.com/yaojianfeng/shujuku-2026)。感谢课程团队公开学习资源。原课件和讲稿请从课程仓库获取并遵循其使用说明。

本项目由学生自编，与学校和任课教师的官方发布无关。仓库不收录学习通原题、个人答题记录或课程课件。程序和自编内容按 [MIT 许可](LICENSE) 开放，第三方依赖保留各自许可。离线版可在「资料与说明」查看随程序分发的许可文本。
