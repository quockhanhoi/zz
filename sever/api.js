'use strict';
// sever/api.js — middleware kiểm tra API key cho các route cần xác thực
// Được dùng trong Server.js nếu muốn bật xác thực key

const path = require('path');
const fs = require('fs');

const KEYS_FILE = path.join(__dirname, '../keys.json');

function getKeys() {
    try {
        if (!fs.existsSync(KEYS_FILE)) return [];
        const data = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf8'));
        return data.apiKeys || [];
    } catch { return []; }
}

/**
 * Middleware xác thực API key
 * Lấy key từ header: Authorization: Bearer <key>
 * hoặc query: ?key=<key>
 */
function requireApiKey(req, res, next) {
    const now = Date.now();
    const auth = req.headers['authorization'] || '';
    const key = auth.replace('Bearer ', '').trim() || (req.query.key || '').trim();

    if (!key) {
        return res.status(401).json({ status: false, message: 'Cần API key. Dùng header Authorization: Bearer <key> hoặc ?key=<key>' });
    }

    const keys = getKeys();
    const found = keys.find(k => k.key === key && k.expires > now);
    if (!found) {
        return res.status(403).json({ status: false, message: 'API key không hợp lệ hoặc đã hết hạn', key: key.slice(0,8)+'...' });
    }

    req.apiKey = found;
    next();
}

module.exports = { requireApiKey };
