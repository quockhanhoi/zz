'use strict';

const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const notesDir = path.join(__dirname, '../note');
if (!fs.existsSync(notesDir)) fs.mkdirSync(notesDir, { recursive: true });

// GET /note/:uuid — lấy note (browser → HTML, curl → text)
router.get('/note/:uuid', (req, res) => {
    let uuid = req.params.uuid;
    if (!uuid || uuid === ':UUID' || uuid.length > 36) {
        return res.redirect('/note/' + uuidv4());
    }
    const filePath = path.join(notesDir, `${uuid}.txt`);
    const text = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';

    if (req.query.raw === 'true' || !/^Mozilla/.test(req.headers['user-agent'] || '')) {
        res.set('content-type', 'text/plain');
        return res.end(text);
    }

    res.set('content-type', 'text/html');
    res.end(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Note · ${uuid.slice(0,8)}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#1a1a2e;color:#e3f2fd;font-family:'Segoe UI',sans-serif;height:100vh;display:flex;flex-direction:column}
.bar{display:flex;align-items:center;justify-content:space-between;padding:10px 16px;background:#16213e;border-bottom:1px solid #0f3460}
.bar h3{font-size:14px;color:#64b5f6;font-weight:600}
.bar small{font-size:11px;color:#546e7a;font-family:monospace}
.bar-right{display:flex;gap:8px}
.btn{padding:5px 12px;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;transition:.2s}
.btn-copy{background:#0f3460;color:#64b5f6}.btn-copy:hover{background:#1565c0}
.btn-clear{background:#3e1a1a;color:#f87171}.btn-clear:hover{background:#c62828}
.saved{font-size:11px;color:#4caf50;transition:.3s;opacity:0}
.saved.show{opacity:1}
.editor-wrap{display:flex;flex:1;overflow:hidden}
.lines{background:#16213e;padding:10px 8px;font-size:12px;font-family:monospace;line-height:1.7;color:#546e7a;text-align:right;user-select:none;min-width:36px;border-right:1px solid #0f3460;overflow:hidden}
textarea{flex:1;background:#1a1a2e;color:#e3f2fd;border:none;outline:none;padding:10px 14px;font-size:13px;font-family:'Courier New',monospace;line-height:1.7;resize:none;white-space:pre}
</style>
</head>
<body>
<div class="bar">
  <h3>📝 Note · <span style="color:#90caf9;font-size:12px;font-family:monospace">${uuid}</span></h3>
  <div class="bar-right">
    <span class="saved" id="saved">✓ Đã lưu</span>
    <button class="btn btn-copy" onclick="copyNote()">📋 Copy</button>
    <button class="btn btn-clear" onclick="clearNote()">🗑 Xoá</button>
  </div>
</div>
<div class="editor-wrap">
  <div class="lines" id="lines">1</div>
  <textarea id="ta" placeholder="Gõ gì đó vào đây..."></textarea>
</div>
<script>
const ta=document.getElementById('ta'), lines=document.getElementById('lines'), saved=document.getElementById('saved');
const u=new URL(location.href); u.searchParams.set('raw','true');
fetch(u.href,{headers:{'user-agent':'fetch'}}).then(r=>r.text()).then(t=>{ta.value=t;updateLines();});
function updateLines(){const n=ta.value.split('\\n').length;lines.innerHTML=Array.from({length:n},(_,i)=>i+1).join('<br>');}
function showSaved(){saved.classList.add('show');setTimeout(()=>saved.classList.remove('show'),1500);}
let timer;
ta.addEventListener('input',()=>{updateLines();clearTimeout(timer);timer=setTimeout(()=>{fetch(location.href,{method:'PUT',headers:{'content-type':'text/plain; charset=utf-8'},body:ta.value}).then(showSaved);},1000);});
ta.addEventListener('scroll',()=>lines.scrollTop=ta.scrollTop);
function copyNote(){navigator.clipboard.writeText(ta.value).then(()=>showSaved());}
function clearNote(){if(confirm('Xoá hết nội dung?')){ta.value='';updateLines();fetch(location.href,{method:'PUT',headers:{'content-type':'text/plain'},body:''}).then(showSaved);}}
</script>
</body>
</html>`);
});

// PUT /note/:uuid — lưu note
router.put('/note/:uuid', async (req, res) => {
    const uuid = req.params.uuid;
    if (!uuid || uuid.length > 36) return res.status(400).end('Bad UUID');
    const chunks = [];
    req.on('data', c => chunks.push(c));
    await new Promise(r => req.on('end', r));
    const filePath = path.join(notesDir, `${uuid}.txt`);
    fs.writeFileSync(filePath, Buffer.concat(chunks));
    res.end('ok');
});

// DELETE /note/:uuid — xóa note
router.delete('/note/:uuid', (req, res) => {
    const filePath = path.join(notesDir, `${req.params.uuid}.txt`);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.json({ status: true });
});

module.exports = router;
