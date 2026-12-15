;(async () => {
  'use strict'
  const $ = (s) => document.getElementById(s),
    K = StudyKeys
  const build = '__VERSION__'
  const entryKey = 'huel-link-v1',
    base = location.origin + '/'
  function fromLink(raw) {
    const x = String(raw || '').trim()
    if (/^[A-Za-z0-9_-]{32}$/.test(x)) return x
    try {
      const parsed = new URL(x, location.href)
      if (parsed.origin !== location.origin) return ''
      const v = new URLSearchParams(parsed.hash.slice(1)).get('join')
      return /^[a-zA-Z0-9_-]{32}$/.test(v || '') ? v : ''
    } catch {
      return ''
    }
  }
  let secret = fromLink(location.href)
  if (location.hash.startsWith('#join=')) history.replaceState(null, '', location.pathname)
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#join=') && fromLink(location.href)) location.reload()
  })
  function locked(msg = '') {
    $('gtTitle').textContent = '配对你的设备'
    $('gtDesc').textContent = '首次使用需要个人配对码。配对后，这台设备可以直接打开，继续上次练习。'
    $('meter').hidden = true
    $('pairForm').hidden = false
    $('error').textContent = msg
  }
  function fail(msg) {
    $('gtTitle').textContent = '暂时无法载入'
    $('error').textContent = msg
    $('meter').hidden = true
    $('retryGate').hidden = false
  }
  $('retryGate').onclick = () => location.reload()
  $('pairForm').onsubmit = (e) => {
    e.preventDefault()
    unlock(fromLink($('pairKey').value))
  }
  $('readQR').onclick = () => $('qrFile').click()
  $('qrFile').onchange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    $('error').textContent = '正在本机识别…'
    const url = URL.createObjectURL(f)
    try {
      if (!window.jsQR)
        await new Promise((yes, no) => {
          const sc = document.createElement('script')
          sc.src = '/scan-' + build + '.js'
          sc.onload = yes
          sc.onerror = no
          document.head.appendChild(sc)
        })
      const img = new Image()
      img.src = url
      await img.decode()
      const w = img.naturalWidth,
        h = img.naturalHeight,
        z = Math.min(1, 1900 / Math.max(w, h))
      const cv = document.createElement('canvas')
      cv.width = Math.round(w * z)
      cv.height = Math.round(h * z)
      const ctx = cv.getContext('2d')
      ctx.drawImage(img, 0, 0, cv.width, cv.height)
      const r = jsQR(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height)
      const parsed = fromLink(r?.data)
      if (!parsed) throw Error('qr')
      $('error').textContent = ''
      unlock(parsed)
    } catch {
      locked('没有识别到本页的配对码。请让二维码完整地占据照片中央，或直接粘贴配对码。')
    } finally {
      URL.revokeObjectURL(url)
      e.target.value = ''
    }
  }
  let work = false
  const swPromise =
    'serviceWorker' in navigator
      ? navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => null)
      : Promise.resolve(null)
  async function loadPack() {
    const path = '/pack-' + build + '.bin'
    if ('caches' in window) {
      try {
        const saved = await caches.match(path)
        if (saved?.ok) return new Uint8Array(await saved.arrayBuffer())
      } catch {}
    }
    const r = await fetch(path, { credentials: 'omit' })
    if (!r.ok) throw Error('load')
    try {
      if ('caches' in window) {
        const dest = await caches.open('db-kit-' + build)
        await dest.put(path, r.clone())
      }
    } catch {}
    return new Uint8Array(await r.arrayBuffer())
  }
  async function unlock(code) {
    if (work) return
    if (!code) return locked('请检查配对码是否完整。')
    if (!crypto.subtle) return fail('请用 Safari 或其他现代浏览器打开 HTTPS 网址。')
    work = true
    $('pairForm').hidden = true
    $('meter').hidden = false
    $('gtTitle').textContent = '正在解锁复习页'
    $('gtDesc').textContent = '在这台设备上解密题库，随后读取进度。'
    $('error').textContent = ''
    let keys, pack, bytes
    try {
      ;[keys, bytes] = await Promise.all([K.keyring(code), loadPack()])
    } catch {
      work = false
      return fail('未能下载资料。请连接网络后，用原配对入口再打开一次。')
    }
    try {
      const zip = await keys.open('lessons', bytes)
      pack = JSON.parse(K.txt(fflate.gunzipSync(zip)))
      if (!pack['appdata']) throw Error('appdata')
    } catch {
      work = false
      return locked('配对码与当前复习页不匹配。请使用电脑上最新的双端入口。')
    }
    try {
      localStorage.setItem(entryKey, code)
    } catch {
      work = false
      return fail('此浏览器没有开放本机存储。请尝试用 Safari 普通标签页打开。')
    }
    window.studyBridge = makeStudyBridge(keys)
    $('gtTitle').textContent = '正在核对双端进度'
    $('gtDesc').textContent = '离线时先使用本机记录，联网后会自动合并。'
    await window.studyBridge.boot()
    const css = document.createElement('style')
    css.textContent = pack.reviewStyle
    document.head.appendChild(css)
    document.getElementById('startupCss').remove()
    $('root').hidden = false
    $('toast').hidden = false
    $('gate').remove()
    for (const name of ['appdata', 'workerSrc']) {
      const node = document.createElement('script')
      node.type = 'text/plain'
      node.id = name
      node.textContent = pack[name]
      document.body.appendChild(node)
    }
    const s = document.createElement('script')
    s.textContent = pack.reviewScript
    document.body.appendChild(s)
    s.remove()
    pack = null
    swPromise.then(async (reg) => {
      if (!reg) return
      try {
        await navigator.serviceWorker.ready
        window.studyCached = true
        window.dispatchEvent(new Event('study-cache-ready'))
      } catch {}
    })
  }
  try {
    secret = secret || localStorage.getItem(entryKey)
  } catch {}
  if (secret) await unlock(secret)
  else locked()
})().catch(() => {
  const e = document.getElementById('error')
  if (e) e.textContent = '暂时无法打开。请在系统浏览器的新标签页重试。'
})
