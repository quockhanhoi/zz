'use strict';

const express = require('express');
const router = express.Router();
const axios = require('axios');

const API_BASE = 'https://discord.com/api/v9';

function makeHeaders(token) {
    return {
        'Authorization': token,
        'Content-Type': 'application/json',
        'Accept': '*/*',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) discord/1.0.9175 Chrome/128.0.6613.186 Electron/32.2.7 Safari/537.36',
        'X-Discord-Locale': 'en-US',
        'Origin': 'https://discord.com'
    };
}

// GET /api/quests?token=xxx — xem danh sách quests + trạng thái
router.get('/api/quests', async (req, res) => {
    const { token } = req.query;
    if (!token) return res.status(400).json({ status: false, message: 'Thiếu token' });

    try {
        const resp = await axios.get(`${API_BASE}/quests/@me`, {
            headers: makeHeaders(token),
            timeout: 15000, validateStatus: () => true
        });

        if (resp.status === 401) return res.status(401).json({ status: false, message: 'Token không hợp lệ' });

        const data = resp.data;
        const quests = Array.isArray(data) ? data : (data?.quests || []);

        const result = quests.map(q => {
            const cfg = q.config || {};
            const msgs = cfg.messages || {};
            const name = msgs.questName || msgs.gameTitle || cfg.application?.name || `Quest#${q.id}`;
            const us = q.userStatus || q.user_status || {};
            const tc = cfg.taskConfig || cfg.task_config || {};
            const tasks = tc.tasks || {};
            const taskType = Object.keys(tasks)[0] || null;
            const target = taskType ? (tasks[taskType]?.target || 0) : 0;
            const progress = taskType ? (us.progress?.[taskType]?.value || 0) : 0;

            return {
                id: q.id,
                name,
                enrolled: !!us.enrolledAt,
                completed: !!us.completedAt,
                taskType,
                progress: `${progress}/${target}`,
                expiresAt: cfg.expiresAt || null
            };
        });

        return res.json({ status: true, count: result.length, quests: result });
    } catch (e) {
        return res.status(500).json({ status: false, message: e.message });
    }
});

// GET /api/quests/me?token=xxx — thông tin user Discord
router.get('/api/quests/me', async (req, res) => {
    const { token } = req.query;
    if (!token) return res.status(400).json({ status: false, message: 'Thiếu token' });

    try {
        const resp = await axios.get(`${API_BASE}/users/@me`, {
            headers: makeHeaders(token),
            timeout: 10000, validateStatus: () => true
        });
        if (resp.status === 401) return res.status(401).json({ status: false, message: 'Token không hợp lệ' });
        const u = resp.data;
        return res.json({ status: true, user: { id: u.id, username: u.username, discriminator: u.discriminator, avatar: u.avatar } });
    } catch (e) {
        return res.status(500).json({ status: false, message: e.message });
    }
});

module.exports = router;
