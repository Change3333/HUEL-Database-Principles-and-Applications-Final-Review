const build = '__VERSION__',
  bucket = 'db-kit-' + build
const fast = [
  '/',
  '/icon.png',
  '/touch.png',
  '/mask.png',
  '/app.webmanifest',
  '/client-' + build + '.js',
  '/scan-' + build + '.js',
]
const allowed = new Set([...fast, '/pack-' + build + '.bin'])
self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(bucket)
      await cache.addAll(fast)
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      const names = await caches.keys()
      for (const k of names) if (k.startsWith('db-kit-') && k !== bucket) await caches.delete(k)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (evt) => {
  const req = evt.request,
    url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin || !allowed.has(url.pathname)) return
  evt.respondWith(
    (async () => {
      const cache = await caches.open(bucket)
      const key = url.pathname
      const found = await cache.match(key)
      if (found) return found
      const r = await fetch(req)
      if (r.ok)
        try {
          await cache.put(key, r.clone())
        } catch {}
      return r
    })(),
  )
})
