'use strict';

const express = require('express');
const router = express.Router();
const axios = require('axios');

// GET /voic?text=xin chào — trả về audio mp3
router.get('/voic', async (req, res) => {
    const { text, lang = 'vi' } = req.query;
    if (!text) return res.status(400).json({ status: false, message: 'Thiếu tham số text' });
    if (text.length > 500) return res.status(400).json({ status: false, message: 'Text quá dài (max 500 ký tự)' });

    try {
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${lang}&client=tw-ob`;
        const audio = await axios({
            method: 'GET', url,
            responseType: 'arraybuffer',
            headers: { 'User-Agent': 'Mozilla/5.0' },
            timeout: 15000
        });
        res.set({ 'Content-Type': 'audio/mpeg', 'Content-Disposition': 'inline' });
        return res.send(audio.data);
    } catch (e) {
        return res.status(500).json({ status: false, message: 'Lỗi TTS: ' + e.message });
    }
});

// POST /voic — body { text, lang }
router.post('/voic', async (req, res) => {
    const { text, lang = 'vi' } = req.body;
    if (!text) return res.status(400).json({ status: false, message: 'Thiếu tham số text' });
    if (text.length > 500) return res.status(400).json({ status: false, message: 'Text quá dài (max 500 ký tự)' });

    try {
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${lang}&client=tw-ob`;
        const audio = await axios({
            method: 'GET', url,
            responseType: 'arraybuffer',
            headers: { 'User-Agent': 'Mozilla/5.0' },
            timeout: 15000
        });
        res.set({ 'Content-Type': 'audio/mpeg', 'Content-Disposition': 'inline' });
        return res.send(audio.data);
    } catch (e) {
        return res.status(500).json({ status: false, message: 'Lỗi TTS: ' + e.message });
    }
});

module.exports = router;
