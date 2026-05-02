'use strict';

const express = require('express');
const router = express.Router();
const axios = require('axios');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

// GET /cap?uid=xxx&cookies=xxx — lấy HTML trang Facebook (dùng cho tool cap)
router.get('/cap', async (req, res) => {
    const { uid, cookies } = req.query;
    if (!uid || !cookies) return res.status(400).json({ status: false, message: 'Thiếu uid hoặc cookies' });

    try {
        const resp = await axios.get(`https://facebook.com/${uid}/`, {
            headers: {
                'authority': 'business.facebook.com',
                'user-agent': UA,
                'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'accept-language': 'en-US,en;q=0.9',
                'Cookie': cookies
            },
            timeout: 15000,
            validateStatus: () => true
        });
        res.set('content-type', 'text/html');
        res.send(resp.data);
    } catch (e) {
        res.status(500).json({ status: false, message: e.message });
    }
});

// GET /cap/info?uid=xxx&cookies=xxx — trả JSON thông tin user
router.get('/cap/info', async (req, res) => {
    const { uid, cookies } = req.query;
    if (!uid || !cookies) return res.status(400).json({ status: false, message: 'Thiếu uid hoặc cookies' });

    try {
        const resp = await axios.get(`https://graph.facebook.com/${uid}?fields=id,name,picture&access_token=${cookies}`, {
            headers: { 'user-agent': UA },
            timeout: 10000,
            validateStatus: () => true
        });
        res.json({ status: true, data: resp.data });
    } catch (e) {
        res.status(500).json({ status: false, message: e.message });
    }
});

module.exports = router;
