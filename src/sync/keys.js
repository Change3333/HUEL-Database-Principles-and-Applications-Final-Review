// Device-held, high entropy pairing secret. No fingerprinting or third-party connections.
;(function (g) {
  'use strict'
  const bin = (s) => new TextEncoder().encode(s),
    txt = (b) => new TextDecoder().decode(b)
  function b64(b) {
    b = new Uint8Array(b)
    let s = ''
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  function un64(s) {
    let t = s.replace(/-/g, '+').replace(/_/g, '/')
    return Uint8Array.from(atob(t), (c) => c.charCodeAt(0))
  }
  async function keyring(secret) {
    if (!/^[a-zA-Z0-9_-]{32}$/.test(secret)) throw Error('pair')
    const raw = await crypto.subtle.importKey('raw', un64(secret), 'HKDF', false, [
      'deriveKey',
      'deriveBits',
    ])
    const mode = (label) => ({ name: 'HKDF', hash: 'SHA-256', salt: bin('db-study-v1'), info: bin(label) })
    const aes = (label) =>
      crypto.subtle.deriveKey(mode(label), raw, { name: 'AES-GCM', length: 256 }, false, [
        'encrypt',
        'decrypt',
      ])
    const [content, progress, login] = await Promise.all([
      aes('content'),
      aes('progress'),
      crypto.subtle.deriveBits(mode('login'), raw, 256),
    ])
    const token = b64(login)
    const args = (label, iv) => ({ name: 'AES-GCM', iv, additionalData: bin('db-study/1/' + label) })
    async function seal(label, bytes) {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const cipher = await crypto.subtle.encrypt(
        args(label, iv),
        label === 'progress' ? progress : content,
        bytes,
      )
      const out = new Uint8Array(12 + cipher.byteLength)
      out.set(iv)
      out.set(new Uint8Array(cipher), 12)
      return out
    }
    async function open(label, bytes) {
      if (bytes.length < 29) throw Error('box')
      return new Uint8Array(
        await crypto.subtle.decrypt(
          args(label, bytes.slice(0, 12)),
          label === 'progress' ? progress : content,
          bytes.slice(12),
        ),
      )
    }
    return { token, seal, open }
  }
  g.StudyKeys = { keyring, bin, txt, b64, un64 }
})(globalThis)
