// Build one isolated deployment locally. No network calls and no defaults to a shared service.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import QRCode from 'qrcode'
import { makePack, full, write, read, licenses } from './shared.mjs'
import '../src/sync/keys.js'

const target = process.argv[2] || ''
if (!/^https:\/\/[a-z0-9][a-z0-9-]{1,61}[a-z0-9]\.netlify\.app\/?$/.test(target)) {
  console.error('请传入你自己的 Netlify 正式站点根地址，详见 docs/sync.md。')
  process.exit(1)
}
const url = new URL(target)
if (url.hostname.includes('--')) throw Error('请使用正式域名，不能用预览地址。')
const keyPath = '.local/device.key'
const hasKey = fs.existsSync(full(keyPath))
if (!hasKey) {
  if (
    fs.existsSync(full('.local/hostname')) ||
    fs.existsSync(full('.deploy/functions/progress.mjs')) ||
    fs.existsSync(full('.local/pairing.html'))
  )
    throw Error('未找到原配对密钥。请先恢复 .local/device.key 以免旧进度无法访问。')
  write(keyPath, crypto.randomBytes(24).toString('base64url'), { flag: 'wx', mode: 0o600 })
}
const code = read(keyPath).trim()
if (!/^[A-Za-z0-9_-]{32}$/.test(code)) throw Error('配对密钥格式不正确。')
const siteFile = '.local/hostname'
if (fs.existsSync(full(siteFile)) && read(siteFile).trim() !== url.hostname)
  throw Error('原配对码绑定了另一个域名。新站点请在全新签出目录里生成自己的配对码。')
write(siteFile, url.hostname)
const keys = await globalThis.StudyKeys.keyring(code)
const sha = (value) => crypto.createHash('sha256').update(value).digest('hex')
const verifier = sha(keys.token)
const plain = gzipSync(Buffer.from(JSON.stringify(makePack(true))))
const sealed = Buffer.from(await keys.seal('lessons', plain))
if (!Buffer.from(await keys.open('lessons', sealed)).equals(plain)) throw Error('加密包校验失败。')
const version = sha(sealed).slice(0, 16)
const src = (name) => read('src/sync/' + name).replaceAll('__VERSION__', version)
const manifest = {
  id: '/',
  start_url: '/',
  scope: '/',
  name: '数据库原理与应用 · 复习',
  short_name: '数据库复习',
  display: 'standalone',
  lang: 'zh-CN',
  background_color: '#f5f6f2',
  theme_color: '#07594d',
  icons: [
    { src: '/icon.png', sizes: '192x192', type: 'image/png' },
    { src: '/mask.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ],
}
const entries = {
  'index.html': src('index.tpl'),
  'sw.js': src('sw.js'),
  'app.webmanifest': JSON.stringify(manifest),
  'licenses.txt': licenses(['sql.js', 'fflate', 'jsqr']),
  ['pack-' + version + '.bin']: sealed,
  ['client-' + version + '.js']: [
    read('node_modules/fflate/umd/index.js'),
    ...['keys', 'merge', 'wire', 'gate'].map((k) => src(k + '.js')),
  ].join('\n;\n'),
  ['scan-' + version + '.js']: read('node_modules/jsqr/dist/jsQR.js'),
}
for (const f of ['icon.png', 'touch.png', 'mask.png']) entries[f] = fs.readFileSync(full('src/sync/' + f))
const handler = src('progress.mjs').replace('__ACCESS_VERIFIER__', verifier)
for (const content of [handler, ...Object.values(entries)]) {
  for (const sensitive of [code, keys.token, url.hostname])
    if (Buffer.from(content).includes(sensitive)) throw Error('检测到不应部署的私人数据。')
}
// Refuse to publish unrelated files. Rotate only generated assets from earlier builds.
const pub = full('.deploy/public')
const functions = full('.deploy/functions')
if (fs.existsSync(functions)) for (const f of fs.readdirSync(functions)) assert.equal(f, 'progress.mjs')
if (fs.existsSync(pub)) {
  for (const f of fs.readdirSync(pub, { withFileTypes: true })) {
    if (!f.isFile()) throw Error('发布目录中存在非构建文件，请检查 .deploy/public。')
    if (Object.hasOwn(entries, f.name)) continue
    if (!/^(?:(?:scan|client)-[a-f0-9]{16}\.js|pack-[a-f0-9]{16}\.bin)$/.test(f.name))
      throw Error('发布目录中含未知文件，请检查后重试。')
    fs.unlinkSync(full('.deploy/public/' + f.name))
  }
}
for (const [name, content] of Object.entries(entries)) write('.deploy/public/' + name, content)
write('.deploy/functions/progress.mjs', handler)
const join = url.href + '#join=' + code
const qr = await QRCode.toDataURL(join, {
  width: 640,
  margin: 4,
  errorCorrectionLevel: 'M',
  color: { dark: '#103b33ff', light: '#ffffffff' },
})
write(
  '.local/pairing.html',
  src('pairing.tpl')
    .replaceAll('__JOIN__', join)
    .replaceAll('__QR__', qr)
    .replaceAll('__HOST__', url.hostname)
    .replaceAll('__CODE__', code),
  { mode: 0o600 },
)
console.log('双端版构建完成。仅发布 .deploy/public 和 .deploy/functions。')
console.log('配对入口位于 .local/pairing.html，请勿分享或上传 .local 目录。')
