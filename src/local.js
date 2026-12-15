// The portable edition has no network transport or pairing token.
;(function (g) {
  const storageKey = 'huel-review:local:v1'
  let healthy = true
  function init() {
    try {
      const x = JSON.parse(localStorage.getItem(storageKey) || '{}')
      return x && typeof x === 'object' ? x : {}
    } catch {
      healthy = false
      return {}
    }
  }
  function record(state) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
      healthy = true
    } catch {
      healthy = false
    }
    redraw()
    return healthy
  }
  function status() {
    return { text: healthy ? '本机进度' : '请导出备份', ok: healthy }
  }
  function redraw() {
    document.querySelectorAll('[data-cloud]').forEach((el) => {
      el.textContent = status().text
      el.closest('button')?.classList.toggle('alert', !healthy)
    })
  }
  g.studyBridge = { remote: false, init, record, status, redraw, sync: async () => healthy, onChange() {} }
})(window)
