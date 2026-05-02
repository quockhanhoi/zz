'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'html')));

// ─── KEY SYSTEM ───────────────────────────────────────────────────────────────
const KEYS_FILE = path.join(__dirname, 'keys.json');
let keysData = { masterKeys: [], apiKeys: [], admins: ['admin'] };

if (fs.existsSync(KEYS_FILE)) {
    try { keysData = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf8')); }
    catch(e) { console.log('keys.json parse lỗi'); }
}

function saveKeys() {
    fs.writeFileSync(KEYS_FILE, JSON.stringify(keysData, null, 2));
}

function cleanExpiredKeys() {
    const now = Date.now();
    const before = keysData.apiKeys.length;
    keysData.apiKeys = keysData.apiKeys.filter(k => k.expires > now);
    if (keysData.apiKeys.length !== before) saveKeys();
}

setInterval(cleanExpiredKeys, 60_000);

function generateApiKeys(masterKey, durationMs) {
    const PREFIXES = ['qziyt', 'qzit', 'kqit', 'kzi', 'qint', 'zcte'];
    const expires = Date.now() + durationMs;
    const newKeys = PREFIXES.map(prefix => {
        const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
        return { key: `${prefix}-${rand}`, prefix, expires, created: new Date().toISOString(), masterKey };
    });
    keysData.apiKeys.push(...newKeys);
    saveKeys();
    return newKeys;
}

function isAdmin(id) { return keysData.admins.includes(id); }

function validateApiKey(key) {
    cleanExpiredKeys();
    return keysData.apiKeys.find(k => k.key === key) || null;
}

// ─── KEY ROUTES ───────────────────────────────────────────────────────────────
app.post('/api/key/activate', (req, res) => {
    const { masterKey } = req.body;
    if (!masterKey) return res.status(400).json({ status: false, message: 'Thiếu masterKey' });
    const mk = keysData.masterKeys.find(k => k.key === masterKey && k.expires > Date.now());
    if (!mk) return res.status(403).json({ status: false, message: 'Master key không hợp lệ hoặc hết hạn' });
    cleanExpiredKeys();
    const existing = keysData.apiKeys.filter(k => k.masterKey === masterKey && k.expires > Date.now());
    if (existing.length > 0) return res.json({ status: true, message: 'Bạn đã có API key còn hạn', keys: existing });
    const keys = generateApiKeys(masterKey, mk.duration || 24 * 60 * 60 * 1000);
    return res.json({ status: true, message: 'Tạo API key thành công!', keys });
});

app.get('/api/key/check', (req, res) => {
    const { key } = req.query;
    if (!key) return res.status(400).json({ status: false, message: 'Thiếu key' });
    const found = validateApiKey(key);
    if (!found) return res.status(403).json({ status: false, message: 'Key không hợp lệ hoặc hết hạn' });
    return res.json({ status: true, key: found.key, expires: found.expires, prefix: found.prefix });
});

app.post('/api/admin/create-master', (req, res) => {
    const { adminId, duration, note } = req.body;
    if (!adminId || !isAdmin(adminId)) return res.status(403).json({ status: false, message: 'Không có quyền' });
    const durationMs = (Number(duration) || 24) * 60 * 60 * 1000;
    const expires = Date.now() + durationMs;
    const rand1 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const rand2 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const rand3 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const key = `API_KEY-Qziyt-${rand1}-${rand2}-${rand3}`;
    keysData.masterKeys.push({ key, expires, duration: durationMs, note: note || '', created: new Date().toISOString(), createdBy: adminId });
    saveKeys();
    return res.json({ status: true, masterKey: key, expires, duration: durationMs });
});

app.get('/api/admin/keys', (req, res) => {
    const { adminId } = req.query;
    if (!adminId || !isAdmin(adminId)) return res.status(403).json({ status: false, message: 'Không có quyền' });
    cleanExpiredKeys();
    return res.json({ status: true, masterKeys: keysData.masterKeys, apiKeys: keysData.apiKeys, admins: keysData.admins });
});

app.post('/api/admin/add-admin', (req, res) => {
    const { adminId, newAdminId } = req.body;
    if (!adminId || !isAdmin(adminId)) return res.status(403).json({ status: false, message: 'Không có quyền' });
    if (!newAdminId) return res.status(400).json({ status: false, message: 'Thiếu newAdminId' });
    if (!keysData.admins.includes(newAdminId)) { keysData.admins.push(newAdminId); saveKeys(); }
    return res.json({ status: true, admins: keysData.admins });
});

app.delete('/api/admin/delete-master', (req, res) => {
    const { adminId, key } = req.body;
    if (!adminId || !isAdmin(adminId)) return res.status(403).json({ status: false, message: 'Không có quyền' });
    keysData.masterKeys = keysData.masterKeys.filter(k => k.key !== key);
    keysData.apiKeys = keysData.apiKeys.filter(k => k.masterKey !== key);
    saveKeys();
    return res.json({ status: true, message: 'Đã xóa' });
});

// ─── LOAD API ROUTES ──────────────────────────────────────────────────────────
const apiDir = path.join(__dirname, 'api');
fs.readdirSync(apiDir).forEach(file => {
    if (!file.endsWith('.js')) return;
    try {
        const route = require(path.join(apiDir, file));
        app.use(route);
        console.log(`✅ Loaded API: ${file}`);
    } catch (e) {
        console.log(`❌ Load fail: ${file}`, e.message);
    }
});

// ─── HTML ROUTES ──────────────────────────────────────────────────────────────
app.get('/',            (req, res) => res.sendFile(path.join(__dirname, 'html', 'index.html')));
app.get('/hosting',     (req, res) => res.sendFile(path.join(__dirname, 'html', 'hosting.html')));
app.get('/auto-quests', (req, res) => res.sendFile(path.join(__dirname, 'html', 'auto-quests.html')));
app.get('/api-docs',    (req, res) => res.sendFile(path.join(__dirname, 'html', 'api.html')));

// Catch-all
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'html', 'index.html')));

app.listen(PORT, () => console.log(`🚀 Server chạy trên port ${PORT}`));
