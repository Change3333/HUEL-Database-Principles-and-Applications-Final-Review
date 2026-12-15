import { makePack, read, write, full } from './shared.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const { appdata, workerSrc, reviewScript, reviewStyle } = makePack()
const app = [read('src/sync/merge.js'), read('src/local.js'), reviewScript].join('\n;\n')
const icon = fs.readFileSync(full('src/sync/icon.png')).toString('base64')
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#07594d">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<link rel="icon" type="image/png" href="data:image/png;base64,${icon}">
<title>河南财经政法大学《数据库原理与应用》期末复习资料</title>
<style>${reviewStyle}</style>
</head>
<body>
<div id="root"><noscript>请在浏览器中打开下载的 HTML，并允许本地 JavaScript 运行。</noscript></div>
<dialog class="pop" id="pop"></dialog>
<div id="toast" role="status" class="notice none"></div>
<script id="appdata" type="text/plain">${appdata}</script>
<script id="workerSrc" type="text/plain">${workerSrc}</script>
<script>${app}</script>
</body></html>`
assert(!html.includes('__WASM__'))
write('dist/HUEL-DB-Review.html', html)
write('dist/mysql-practice.sql', read('examples/mysql-practice.sql'))
console.log('离线文件已生成  dist/HUEL-DB-Review.html')
