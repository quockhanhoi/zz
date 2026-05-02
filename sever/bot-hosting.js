'use strict';
// sever/bot-hosting.js — helper functions cho bot-hosting API

const axios = require('axios');

const BHN_BASE = 'https://bot-hosting.net';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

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

async function bhPost(path, token, body) {
    const r = await axios.post(`${BHN_BASE}${path}`, body, {
        headers: { authorization: token, 'content-type': 'application/json', 'user-agent': UA },
        timeout: 20000, validateStatus: () => true
    });
    return { status: r.status, data: r.data };
}

function isAuthError(data) {
    return data && typeof data === 'object' && data.error === true
        && /authoriz|invalid|expired/i.test(data.message || '');
}

module.exports = { sleep, maskToken, bhGet, bhPost, isAuthError };
