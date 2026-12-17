# 一起修订复习资料

发现错题、答案有歧义，或者手机上有按钮点不到，欢迎提交 Issue 或 Pull Request。

## 怎样说明问题

- 题目请写清题号、你认为正确的结果和理由。比如 `D3` 漏掉了从未选课的人，可以补一组虚构的学生记录来说明。
- SQL 问题请说明运行环境、最短复现语句、实际结果和期望结果，区分 MySQL 与网页内置的 SQLite。
- 界面问题请提供浏览器、屏幕大小和复现步骤。截图前先移除个人信息、配对码、进度和账号数据。

## 修改题库

| 文件 | 用途 |
| --- | --- |
| `data/lessons.json` | 每一节的讲解、PPT 页码、时间和随堂题。更新后请核对 [跟课目录](docs/跟课目录.md) |
| `src/walkthroughs.js`、`src/learn.js` | 分步例子、可运行查询与 MySQL 书写示范 |
| `data/chapters.json`、`data/mocks.json` | 分章和模拟卷的客观题。选项按原始顺序填写，答案记录大写字母 |
| `data/sql.json`、`data/databases.json` | SQL 题干、参考解、提示、评分方式与样例数据 |
| `data/exams.json`、`data/plan.json` | 试卷与计划引用的题号及任务时长 |
| `data/normalization.json` | 属性集、函数依赖与范式例题 |
| `data/handbook.json`、`docs/复习手册.md` | 应用内和仓库内的两份考点速查，修订时请保持一致 |

尽量保留已有课节号、复习组号与题号。程序用课节号或复习组号加题号识别每次跟练，在另一组出现的同一道题仍需单独提交。新增 SQL 自动判题时，请提供可通过的参考解和至少一种容易误写的答案，检查空值、重复行、并列名次和没有匹配行的情况。调整总题数或试卷构成时同步更新测试与首页统计。

```sh
npm ci
npm run format
npm run check
```

在浏览器中打开 `dist/HUEL-DB-Review.html`，试做修改过的题目并检查解析。测试使用本地数据，无需登录或部署云服务。

## 提交范围

只贡献自己编写或获准以 [MIT 许可](LICENSE) 发布的内容。请勿提交课程课件、平台试题截图、个人进度、密钥和含配对信息的文件。发布前用 `git diff --cached --stat` 核对将提交的文件，尤其注意 `.local/`、`.deploy/` 和 `.netlify/` 应始终留在本机。
