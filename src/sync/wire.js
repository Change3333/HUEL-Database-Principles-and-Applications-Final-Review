;(function (g) {
  'use strict'
  const M = StudyMerge,
    K = StudyKeys
  const sid = 'huel-sync-state:v1',
    pending = 'huel-current-round:v1'
  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback
    } catch {
      return fallback
    }
  }
  function bridge(keys) {
    const dev = M.sid()
    const empty = () => ({ doc: M.empty(), rev: '', dirty: false, ack: 0 })
    let base = read(sid, null) || empty()
    try {
      M.safe(base.doc)
    } catch {
      base = empty()
    }
    let { doc, dirty, ack, rev } = base
    let paused = false,
      lastMark = '',
      offset = 0,
      busy = null,
      again = false,
      netErr = '',
      ready = false,
      timer = 0,
      queue = 0,
      quota = false,
      appListener = null,
      visibleAt = Date.now(),
      lastEdit = Date.now()
    let shadow = M.flatten(M.unpack(doc).state)
    const status = () => {
      const offline = !navigator.onLine
      const text = quota
        ? '本机存储空间不足'
        : netErr === 'locked'
          ? '需重新配对'
          : netErr === 'decrypt'
            ? '云端校验失败'
            : netErr === 'large'
              ? '进度过大'
              : offline
                ? dirty
                  ? '离线 · 待同步'
                  : '离线可练'
                : netErr
                  ? '连接中断 · 待重试'
                  : busy && dirty
                    ? '同步中'
                    : dirty
                      ? '本机已存 · 待同步'
                      : ack
                        ? '已同步'
                        : busy
                          ? '连接中'
                          : '尚未连接'
      return {
        text,
        quota,
        ack,
        dirty,
        busy: !!busy,
        error: netErr,
        offline,
        ok: !!ack && !dirty && !netErr && !offline && !quota,
      }
    }
    function refresh() {
      const st = status(),
        key = JSON.stringify(st)
      if (key === lastMark) return
      lastMark = key
      for (const el of document.querySelectorAll('[data-cloud]')) {
        el.textContent = st.text
        el.closest('button')?.classList.toggle('alert', !st.ok && !st.busy)
      }
      if (typeof g.notifyStudyStatus === 'function') g.notifyStudyStatus(st)
    }
    function save() {
      try {
        const s = { doc, rev, dirty, ack }
        localStorage.setItem(sid, JSON.stringify(s))
        quota = false
      } catch {
        quota = true
      }
      refresh()
    }
    function update() {
      const previous = M.unpack(doc)
      shadow = M.flatten(previous.state)
      if (ready && appListener) appListener(previous.state)
      refresh()
    }
    function retain(remote) {
      const current = M.merge(doc, remote)
      if (M.same(doc, current)) return false
      doc = current
      return true
    }
    function changed(next) {
      if (next === doc) return
      doc = next
      dirty = true
      lastEdit = Date.now()
      save()
      clearTimeout(queue)
      queue = setTimeout(() => sync(), 340)
    }
    function record(state) {
      const next = M.flatten(state)
      const delta = M.change(doc, shadow, next, Date.now() + offset, dev)
      shadow = next
      // Keep mutable practice values out of the original state object's references.
      changed(delta)
      try {
        if (state.exam) localStorage.setItem(pending, JSON.stringify(state.exam))
        else localStorage.removeItem(pending)
      } catch {
        quota = true
        refresh()
      }
      return !quota
    }
    function init() {
      ready = true
      const s = M.unpack(doc)
      shadow = M.flatten(s.state)
      s.state.exam = read(pending, null)
      return s.state
    }
    async function ask(body, quick = false) {
      const ctrl = new AbortController()
      const start = Date.now(),
        timeout = setTimeout(() => ctrl.abort(), quick ? 4200 : 14000)
      try {
        const raw = JSON.stringify(body)
        const r = await fetch('/api/progress', {
          method: 'POST',
          credentials: 'omit',
          headers: { 'Content-Type': 'application/json', 'x-study-access': keys.token },
          body: raw,
          signal: ctrl.signal,
          cache: 'no-store',
          keepalive: document.hidden && raw.length < 58000,
        })
        if (r.status === 409) return { conflict: true }
        if (r.status === 401) throw Error('locked')
        if (r.status === 413) throw Error('large')
        if (!r.ok) throw Error('network')
        const x = await r.json()
        if (!Number.isFinite(x.server) || typeof x.rev !== 'string') throw Error('network')
        if (Date.now() - start < 8000) offset = Math.round(x.server - (Date.now() + start) / 2)
        return x
      } finally {
        clearTimeout(timeout)
      }
    }
    async function work(quick = false) {
      // Pull the first time, after another writer has advanced the revision, or to check for remote changes.
      let pull = !dirty || !rev || !ack || quick
      for (let retry = 0; retry < 6; retry++) {
        if (pull) {
          const got = await ask({ op: 'pull', rev }, quick)
          let incoming,
            updateView = false
          if (got.box) {
            try {
              const packed = await keys.open('progress', K.un64(got.box))
              incoming = M.safe(JSON.parse(K.txt(fflate.gunzipSync(packed))))
            } catch {
              throw Error('decrypt')
            }
            updateView = retain(incoming)
            dirty = !M.same(doc, incoming)
          } else if (got.empty) {
            dirty = Object.keys(doc.cells).length > 0
          } else if (!got.same) throw Error('network')
          rev = got.rev
          ack = Date.now()
          if (updateView) update()
          save()
        }
        if (!dirty) return true
        const snapshot = doc
        const zipped = fflate.gzipSync(K.bin(JSON.stringify(snapshot)), { level: 3 })
        const box = K.b64(await keys.seal('progress', zipped))
        if (box.length > 4000000) throw Error('large')
        const pushed = await ask({ op: 'push', rev, box })
        if (pushed.conflict) {
          pull = true
          continue
        }
        if (!pushed.ok) throw Error('network')
        rev = pushed.rev
        dirty = !M.same(snapshot, doc)
        ack = Date.now()
        save()
        if (!dirty) return true
        pull = !rev
      }
      throw Error('busy')
    }
    function schedule() {
      clearTimeout(timer)
      if (document.hidden || paused) return
      const idle = Date.now() - lastEdit
      const wait = netErr ? 20000 : idle > 300000 ? 90000 : idle > 90000 ? 26000 : 8500
      timer = setTimeout(() => sync(), wait)
    }
    function sync(quick = false) {
      if (paused) return Promise.resolve(false)
      if (busy) {
        if (dirty) again = true
        return busy
      }
      if (!navigator.onLine) {
        refresh()
        schedule()
        return Promise.resolve(false)
      }
      clearTimeout(timer)
      clearTimeout(queue)
      busy = work(quick)
        .then(() => {
          netErr = ''
          return true
        })
        .catch((e) => {
          netErr = ['locked', 'decrypt', 'large'].includes(e.message) ? e.message : 'network'
          return false
        })
        .finally(() => {
          busy = null
          refresh()
          schedule()
          if (!netErr && (again || dirty)) {
            again = false
            clearTimeout(queue)
            queue = setTimeout(() => sync(), 250)
          }
        })
      refresh()
      return busy
    }
    function comeBack() {
      if (paused || document.hidden) return
      lastEdit = Date.now()
      if (lastEdit - visibleAt < 900) return
      visibleAt = lastEdit
      sync()
    }
    function leaving() {
      clearTimeout(timer)
      if (dirty && !paused) sync()
    }
    function listen() {
      window.addEventListener('online', () => {
        netErr = ''
        sync()
      })
      window.addEventListener('offline', refresh)
      window.addEventListener('pageshow', comeBack)
      window.addEventListener('focus', comeBack)
      window.addEventListener('pagehide', leaving)
      document.addEventListener('visibilitychange', () => (document.hidden ? leaving() : comeBack()))
      document.addEventListener(
        'pointerdown',
        () => {
          lastEdit = Date.now()
        },
        { passive: true },
      )
      window.addEventListener('storage', (ev) => {
        if (ev.key === 'huel-link-v1' && !ev.newValue) {
          paused = true
          location.reload()
          return
        }
        if (ev.key === sid && ev.newValue) {
          try {
            const other = JSON.parse(ev.newValue)
            M.safe(other.doc)
            const viewed = retain(other.doc)
            const included = M.same(doc, other.doc)
            if (included && other.ack >= ack) {
              ack = other.ack
              rev = other.rev
              dirty = other.dirty
            } else if (viewed) dirty = true
            if (viewed) update()
            if (!included && viewed) save()
            if (dirty && !document.hidden) {
              clearTimeout(queue)
              queue = setTimeout(() => sync(), 720)
            }
            refresh()
          } catch {}
        }
      })
      schedule()
    }
    async function boot() {
      listen()
      const p = sync(true)
      await Promise.race([p, new Promise((r) => setTimeout(r, 2100))])
    }
    function reset() {
      if (dirty || busy) return false
      paused = true
      clearTimeout(queue)
      clearTimeout(timer)
      for (const k of [sid, pending, 'huel-link-v1'])
        try {
          localStorage.removeItem(k)
        } catch {}
      location.replace(location.pathname)
      return true
    }
    return {
      remote: true,
      boot,
      init,
      record,
      sync,
      status,
      reset,
      onChange: (fn) => {
        appListener = fn
      },
      redraw: () => {
        lastMark = ''
        refresh()
      },
    }
  }
  g.makeStudyBridge = bridge
})(globalThis)
