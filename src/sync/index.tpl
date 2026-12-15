<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#07594d">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="apple-mobile-web-app-title" content="数据库复习">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="apple-touch-icon" sizes="180x180" href="/touch.png">
<link rel="icon" type="image/png" href="/icon.png">
<link rel="manifest" href="/app.webmanifest">
<title>HUEL 数据库复习 · 设备配对</title>
<style id="startupCss">
*{box-sizing:border-box}
body{margin:0;padding:18px;min-height:100vh;display:grid;place-items:center;background:#eef3f0;color:#193633;font:16px/1.72 -apple-system,BlinkMacSystemFont,"Microsoft YaHei",sans-serif}
#gate{width:min(100%,460px);padding:34px;border:1px solid #d0dfd7;border-radius:21px;background:white;box-shadow:0 14px 45px #094f3e09}
header{display:flex;align-items:center;gap:12px;color:#0a6052;font-size:14px;font-weight:620}
header img{width:38px;height:38px;border-radius:10px}
h1{font-size:26px;margin:20px 0 8px;line-height:1.42}p{margin:5px 0 16px;color:#506861;font-size:15px}
button,input{font:inherit;border-radius:10px;min-height:46px;padding:10px 12px;border:1px solid #bbd0c8;min-width:0;max-width:100%;width:100%;margin:5px 0;background:white;color:#07594d}
input{font:16px/1.55 ui-monospace,Consolas,monospace;color:#133a33}
button{cursor:pointer;font-weight:650}
button:disabled{opacity:.55}
button.primary{background:#076657;color:white;border-color:#076657}
button:hover{border-color:#1c6c5e}label{font-size:14px;color:#3b5a52;font-weight:600}small{display:block;color:#5c736b;font-size:13px;line-height:1.67;margin-top:14px}
[hidden]{display:none!important}#error{color:#9e431d;white-space:pre-line}
#meter{height:5px;background:#def0e8;border-radius:8px;overflow:hidden;margin:26px 0 5px}
#meter::after{content:"";display:block;background:#10816a;width:48%;height:100%;border-radius:8px;animation:glide 1.4s ease-in-out infinite alternate}
@keyframes glide{to{transform:translateX(109%)}}
@media(max-width:550px){#gate{padding:25px}}
</style>
</head><body>
<main id="gate">
 <header><img src="/icon.png" alt="">个人复习空间</header>
 <h1 id="gtTitle">正在打开复习页</h1>
 <p id="gtDesc">首次打开需要下载加密资料。</p>
 <div id="meter"></div>
 <p id="error" role="alert"></p>
 <form id="pairForm" hidden autocomplete="off">
  <label for="pairKey">配对码或配对链接</label>
  <input id="pairKey" type="password" placeholder="粘贴个人配对码" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="320">
  <button type="submit" class="primary">配对此设备</button>
  <button id="readQR" type="button">用相机或相册读取配对码</button>
  <input type="file" id="qrFile" accept="image/*" hidden>
  <small>从自己部署时生成的配对页获取配对码。已在 Safari 配对的用户，可在“同步与换机”里复制。仅在自己的设备操作，相片只在本机识别。</small>
 </form>
 <button hidden id="retryGate" class="primary">重新连接</button>
 <noscript>请打开浏览器的 JavaScript 功能。</noscript>
</main>
<div id="root" hidden></div><dialog class="pop" id="pop"></dialog><div id="toast" role="status" class="notice none" hidden></div>
<script src="/client-__VERSION__.js" defer></script>
</body></html>
