const test = require('node:test')
const assert = require('node:assert/strict')
const { createHash, randomBytes } = require('node:crypto')
require('../src/sync/keys.js')
const { keyring, bin, txt, b64, un64 } = globalThis.StudyKeys

test('Different devices can open the same package but a wrong key, purpose or damaged box fails', async () => {
  const secret = randomBytes(24).toString('base64url')
  const a = await keyring(secret),
    b = await keyring(secret)
  const other = await keyring(randomBytes(24).toString('base64url'))
  const input = bin('SELECT * FROM Course')
  const box = await a.seal('progress', input)
  assert.equal(a.token, b.token)
  assert.notEqual(a.token, other.token)
  assert.notDeepEqual(box, await a.seal('progress', input))
  assert.equal(txt(await b.open('progress', un64(b64(box)))), txt(input))
  await assert.rejects(other.open('progress', box))
  await assert.rejects(b.open('lessons', box))
  box[box.length - 1] ^= 1
  await assert.rejects(b.open('progress', box))
})

test('Progress API requires credentials and accepts only valid versioned updates', async () => {
  const { useStore } = await import('../src/sync/progress.mjs')
  const keys = await keyring(randomBytes(24).toString('base64url'))
  const verifier = createHash('sha256').update(keys.token).digest('hex')
  let data = null,
    rev = 0,
    reads = 0
  const open = () => ({
    async getWithMetadata(path, opts) {
      assert.equal(path, 'current/v1')
      assert.equal(opts.consistency, 'strong')
      reads++
      if (!data) return null
      return opts.etag === String(rev) ? { data: null, etag: String(rev) } : { data, etag: String(rev) }
    },
    async set(path, body, opts) {
      if (opts.onlyIfNew ? rev !== 0 : opts.onlyIfMatch !== String(rev)) return { modified: false }
      data = body
      rev++
      return { modified: true, etag: String(rev) }
    },
  })
  async function send(body, status, token = keys.token, method = 'POST', type = 'application/json') {
    const req = new Request('https://example.invalid/api/progress', {
      method,
      headers: { 'Content-Type': type, 'X-Study-Access': token },
      body: method === 'GET' ? undefined : JSON.stringify(body),
    })
    const r = await useStore(req, open, verifier)
    assert.equal(r.status, status)
    assert.match(r.headers.get('cache-control'), /no-store/)
    const message = await r.json()
    assert.equal(typeof message.server, 'number')
    return message
  }
  const pull = { op: 'pull', rev: '' }
  await send(pull, 405, keys.token, 'GET')
  await send(pull, 401, '')
  await send(pull, 401, 'a'.repeat(43))
  await send(pull, 415, keys.token, 'POST', 'text/plain')
  await send({ ...pull, rev: '*' }, 400)
  await send({ op: 'push', rev: '', box: 'unencoded text' }, 400)
  assert.equal(reads, 0)
  assert.equal((await send(pull, 200)).empty, true)
  const box = b64(await keys.seal('progress', bin('{"version":1,"cells":{}}')))
  const write = { op: 'push', rev: '', box }
  const first = await send(write, 200)
  assert.equal(first.rev, '1')
  await send(write, 409)
  assert.equal((await send(pull, 200)).box, box)
  assert.equal((await send({ ...pull, rev: first.rev }, 200)).same, true)
  assert.equal((await send({ ...write, rev: first.rev }, 200)).rev, '2')
  await send({ ...write, rev: first.rev }, 409)
  assert.equal(rev, 2)
})
