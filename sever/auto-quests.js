'use strict';
// sever/auto-quests.js — helper functions cho Discord quests API

const axios = require('axios');

const API_BASE = 'https://discord.com/api/v9';

function makeHeaders(token) {
    return {
        'Authorization': token,
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) discord/1.0.9175 Chrome/128.0.6613.186 Electron/32.2.7 Safari/537.36',
        'X-Discord-Locale': 'en-US',
        'Origin': 'https://discord.com'
    };
}

async function getUser(token) {
    const r = await axios.get(`${API_BASE}/users/@me`, {
        headers: makeHeaders(token), timeout: 10000, validateStatus: () => true
    });
    return r.status === 200 ? r.data : null;
}

async function getQuests(token) {
    const r = await axios.get(`${API_BASE}/quests/@me`, {
        headers: makeHeaders(token), timeout: 15000, validateStatus: () => true
    });
    if (r.status !== 200) return [];
    return Array.isArray(r.data) ? r.data : (r.data?.quests || []);
}

function getQuestName(quest) {
    const cfg = quest.config || {};
    const msgs = cfg.messages || {};
    return msgs.questName || msgs.gameTitle || cfg.application?.name || `Quest#${quest.id}`;
}

function getTaskType(quest) {
    const SUPPORTED = ['WATCH_VIDEO', 'PLAY_ON_DESKTOP', 'STREAM_ON_DESKTOP', 'PLAY_ACTIVITY', 'WATCH_VIDEO_ON_MOBILE'];
    const tc = quest.config?.taskConfig || quest.config?.task_config || {};
    const tasks = tc.tasks || {};
    return SUPPORTED.find(t => t in tasks) || null;
}

function isCompleted(quest) {
    const us = quest.userStatus || quest.user_status || {};
    return !!us.completedAt;
}

function isEnrolled(quest) {
    const us = quest.userStatus || quest.user_status || {};
    return !!us.enrolledAt;
}

module.exports = { makeHeaders, getUser, getQuests, getQuestName, getTaskType, isCompleted, isEnrolled };
