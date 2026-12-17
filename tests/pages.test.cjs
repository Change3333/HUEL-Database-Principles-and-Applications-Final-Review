const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { join } = require('node:path')
const { execFileSync } = require('node:child_process')

test('Pages builds a static, subdirectory-safe app with local progress only', () => {
  const cwd = join(__dirname, '..')
  execFileSync(process.execPath, ['scripts/build.mjs', '--pages'], { cwd })
  const dir = join(cwd, 'dist', 'pages')
  assert.deepEqual(fs.readdirSync(dir).sort(), ['.nojekyll', 'apple-touch-icon.png', 'index.html'])
  const html = fs.readFileSync(join(dir, 'index.html'), 'utf8')
  assert.match(html, /href="\.\/apple-touch-icon\.png"/)
  assert.doesNotMatch(html, /(?:href|src)="\//)
  assert.match(html, /connect-src 'none'/)
  assert.match(html, /huel-review:local:v1/)
  assert.doesNotMatch(html, /\/api\/progress|\.netlify\.app|#join=|__WASM__/i)
  assert.deepEqual(
    fs.readFileSync(join(dir, 'apple-touch-icon.png')),
    fs.readFileSync(join(cwd, 'src', 'sync', 'touch.png')),
  )
})
