import { createHash, timingSafeEqual } from 'node:crypto'
import { getStore } from '@netlify/blobs'
// A verifier only. The root key, sync bearer value and data encryption keys never appear in this bundle.
const defaultVerifier = '__ACCESS_VERIFIER__'
const reply = (code, body) =>
  new Response(JSON.stringify({ ...body, server: Date.now() }), {
    status: code,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'private, no-store, max-age=0',
      'netlify-cdn-cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'x-robots-tag': 'noindex, nofollow',
    },
  })
export async function useStore(
  req,
  open = () => getStore({ name: 'private-study-progress', consistency: 'strong' }),
  verifier = defaultVerifier,
) {
  if (req.method !== 'POST') return reply(405, { error: 'method' })
  if (!/^[0-9a-f]{64}$/.test(verifier)) return reply(503, { error: 'configuration' })
  const check = Buffer.from(verifier, 'hex')
  const auth = req.headers.get('x-study-access') || ''
  if (auth.length !== 43 || !timingSafeEqual(check, createHash('sha256').update(auth).digest()))
    return reply(401, { error: 'locked' })
  const path = 'current/v1'
  if (!/^application\/json\b/i.test(req.headers.get('content-type') || ''))
    return reply(415, { error: 'type' })
  let ask
  try {
    if (+req.headers.get('content-length') > 4100000) return reply(413, { error: 'size' })
    const raw = await req.text()
    if (raw.length > 4100000) return reply(413, { error: 'size' })
    ask = JSON.parse(raw)
  } catch {
    return reply(400, { error: 'request' })
  }
  if (!ask || typeof ask.rev !== 'string' || ask.rev.length > 240 || /[\r\n*]/.test(ask.rev))
    return reply(400, { error: 'rev' })
  try {
    const store = open()
    if (ask.op === 'pull') {
      const hit = await store.getWithMetadata(path, {
        type: 'text',
        consistency: 'strong',
        ...(ask.rev ? { etag: ask.rev } : {}),
      })
      if (!hit) return reply(200, { rev: '', empty: true })
      if (!hit.etag && hit.data == null && ask.rev) return reply(200, { rev: ask.rev, same: true })
      if (!hit.etag) return reply(503, { error: 'revision' })
      if (hit.etag === ask.rev) return reply(200, { rev: hit.etag, same: true })
      if (typeof hit.data !== 'string') return reply(503, { error: 'retry' })
      return reply(200, { rev: hit.etag, box: hit.data })
    }
    if (ask.op === 'push') {
      if (
        typeof ask.box !== 'string' ||
        ask.box.length < 48 ||
        ask.box.length > 4000000 ||
        !/^[a-zA-Z0-9_-]+$/.test(ask.box)
      )
        return reply(400, { error: 'box' })
      const r = await store.set(path, ask.box, ask.rev ? { onlyIfMatch: ask.rev } : { onlyIfNew: true })
      if (!r.modified) return reply(409, { error: 'newer' })
      return reply(200, { rev: r.etag || '', ok: true })
    }
    return reply(400, { error: 'op' })
  } catch {
    return reply(503, { error: 'storage' })
  }
}
export default async (req) => useStore(req)
