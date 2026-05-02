'use strict';

const express = require('express');
const router = express.Router();
const axios = require('axios');

const BHN_BASE = 'https://bot-hosting.net';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

function maskToken(t) {
    if (!t || t.length < 12) return '***';
    return t.slice(0, 4) + '***' + t.slice(-4);
}

async function bhGet(path, token) {
    const r = await axios.get(`${BHN_BASE}${path}`, {
        headers: { authorization: token, 'user-agent': UA, accept: 'application/json' },
        timeout: 15000, validateStatus: () => true
    });
    return { status: r.status, data: r.data };
}

// GET /api/bh/info?token=xxx
router.get('/api/bh/info', async (req, res) => {
    const token = (req.query.token || '').trim();
    if (!token) return res.status(400).json({ status: false, message: 'Thiếu token' });

    try {
        const [user, servers, transactions] = await Promise.all([
            bhGet('/api/me', token),
            bhGet('/api/servers', token),
            bhGet('/api/transactions', token)
        ]);

        if (!user.data || user.status === 401) {
            return res.status(401).json({ status: false, message: 'Token sai hoặc hết hạn' });
        }

        const u = user.data || {};
        const txList = Array.isArray(transactions.data) ? transactions.data : [];

        return res.json({
            status: true,
            account: {
                id: u.id, username: u.username,
                coins: u.coins, avatar: u.avatar || null
            },
            servers: {
                count: Array.isArray(servers.data) ? servers.data.length : 0,
                list: Array.isArray(servers.data) ? servers.data.map(s => ({
                    id: s.id, name: s.name, status: s.status, plan: s.plan
                })) : []
            },
            recentTransactions: txList.slice(0, 5).map(t => ({
                text: t.text || t.description || 'tx',
                amount: Number(t.amount ?? 0),
                date: t.date || t.createdAt || null
            })),
            token: maskToken(token)
        });
    } catch (e) {
        return res.status(500).json({ status: false, message: e.message });
    }
});

module.exports = router;
