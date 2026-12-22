'use strict';
/* ==========================================================================
   RuzgarMC Launcher 2.0 — Çekirdek (yardımcılar, durum, API, işler, tema)
   ========================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  puzzle: '<path d="M10 3h4v3a1.5 1.5 0 0 0 3 0V5h2a1 1 0 0 1 1 1v3h-2a1.5 1.5 0 0 0 0 3h2v6a1 1 0 0 1-1 1h-5v-2a1.5 1.5 0 0 0-3 0v2H6a1 1 0 0 1-1-1v-5h2a1.5 1.5 0 0 0 0-3H5V6a1 1 0 0 1 1-1h4V3z"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5" opacity=".55"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 20h16"/>',
  upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M7 4.5v15l13-7.5-13-7.5z" fill="currentColor" stroke="none"/>',
  more: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
  power: '<path d="M12 3v9"/><path d="M6.5 6.5a8 8 0 1 0 11 0"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.5 4L20 15"/><path d="M20 20v-5h-5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-9 9"/>',
  terminal: '<path d="m5 7 5 5-5 5"/><path d="M12 17h7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-2 0-.7-.3-1.2-.7-1.7-.3-.4-.3-1 .2-1.3.3-.2.7-.3 1.1-.3H17a4 4 0 0 0 4-4c0-4.4-4-8.7-9-8.7z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/><circle cx="17" cy="10.5" r="1"/>',
  zap: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8.2 7 10 4-1.8 7-5.5 7-10V6l-7-3z"/><path d="m9 12 2 2 4-4"/>',
  sparkles: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z"/><path d="m19 15 .7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7L19 15z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3z"/><path d="M12 9v5M12 17h.01"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  package: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrowLeft: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
  gamepad: '<path d="M6 11h4M8 9v4"/><circle cx="15.5" cy="10.5" r="1"/><circle cx="17.5" cy="13" r="1"/><path d="M7 6h10a5 5 0 0 1 5 5v2a4 4 0 0 1-7 2.6L13 14h-2l-2 1.6A4 4 0 0 1 2 13v-2a5 5 0 0 1 5-5z"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  heart: '<path d="M12 20s-7-4.4-9.2-8.4C1.2 8.5 3 5 6.4 5c2 0 3.5 1.1 4.6 2.6C12.1 6.1 13.6 5 15.6 5 19 5 20.8 8.5 21.2 11.6 19 15.6 12 20 12 20z"/>',
  login: '<path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>',
  logout: '<path d="M14 7l5 5-5 5"/><path d="M19 12H9"/><path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
};

function ic(name, size = 18) {
  const body = ICONS[name] || ICONS.info;
  return '<svg class="ic" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
}

function hydrateIcons() {
  $$('[data-icon]').forEach((el) => {
    const size = Number(el.dataset.iconSize || 0) || (el.closest('.side-btn') ? 20 : 18);
    el.innerHTML = ic(el.dataset.icon, size);
  });
}

function fmtBytes(n) {
  n = Number(n) || 0;
  if (n < 1) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0; let v = n;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  const s = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
  return s + ' ' + u[i];
}
function fmtNum(n) {
  n = Number(n) || 0;
  try { return new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 }).format(n); }
  catch (e) { return String(n); }
}
function fmtDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  try { return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch (e) { return d.toISOString().slice(0, 10); }
}
function fmtDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  try { return d.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return d.toISOString(); }
}
function relTime(ts) {
  if (!ts) return 'hiç';
  const sec = Math.max(0, (Date.now() - new Date(ts).getTime()) / 1000);
  if (sec < 60) return 'az önce';
  if (sec < 3600) return Math.floor(sec / 60) + ' dk önce';
  if (sec < 86400) return Math.floor(sec / 3600) + ' sa önce';
  if (sec < 86400 * 7) return Math.floor(sec / 86400) + ' gün önce';
  return fmtDate(ts);
}
function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '?';
}
function debounce(fn, ms) {
  let t = null;
  return function () {
    const args = arguments;
    clearTimeout(t);
    t = setTimeout(() => fn.apply(null, args), ms);
  };
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

/* ------------------------------------------------------------------- API */
async function api(path, opts = {}) {
  const init = { method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'), headers: {} };
  if (opts.body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(opts.body);
  }
  let res;
  try { res = await fetch(path, init); }
  catch (e) { throw new Error('Sunucuya bağlanılamadı. Başlatıcı kapanmış olabilir.'); }
  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  if (!res.ok) throw new Error((data && data.error) || ('Sunucu hatası (' + res.status + ')'));
  return data;
}

/* Ham bayt (dosya) yükleme: gövde Blob/File/ArrayBuffer olarak gönderilir. */
async function apiRaw(path, data, opts = {}) {
  const init = {
    method: 'POST',
    headers: { 'Content-Type': opts.contentType || 'application/octet-stream' },
    body: data,
  };
  let res;
  try { res = await fetch(path, init); }
  catch (e) { throw new Error('Sunucuya bağlanılamadı. Başlatıcı kapanmış olabilir.'); }
  let out = null;
  try { out = await res.json(); } catch (e) { out = null; }
  if (!res.ok) throw new Error((out && out.error) || ('Sunucu hatası (' + res.status + ')'));
  return out;
}

/* ---------------------------------------------------------------- durum */
const S = {
  boot: null,
  view: 'home',
  versions: null, versionsLoading: false, versionsError: null, latest: null,
  modsData: null,
  contentType: 'mod', content: null, contentLoading: null,
  pluginServer: null, serverContent: null,
  worlds: null, shots: null, logs: null, shotUploading: false,
  skinUploading: false,
  panelTab: 'mods', panelFilter: '',
  instFilter: '',
  serverModal: null, serverForm: null, srvPollBusy: false, srvPrevState: {},
  serverPings: {}, srvPingBusy: {},
  versionsFilter: 'all', versionsQuery: '', versionsLimit: 1000,
  jobs: [], knownJobs: new Set(), jobPrev: {}, openLogs: new Set(),
  dockHidden: false,
  modBrowser: null, modDebounce: null,
  createForm: null, editForm: null,
  settingsSection: 'general',
  updateInfo: null, updateLoading: false,
  updateJobId: null, updateBannerClosed: false,
  updateJobRestored: false, updateStartedAt: null, updateWaitDismissed: null, updatePopupShown: '',
  storage: null, storageLoading: false,
  suggestions: null, suggestionsKey: '', suggestionsLoading: false,
  confirmCb: null,
  modalKind: null,
  starsOn: true,
  authTab: 'login', authError: null, authBusy: false, authDraft: '',
};

/* ---------------------------------------------------------------- toast */
function toast(msg, type = 'info', ms = 3400) {
  const root = document.getElementById('toastRoot');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  const icon = type === 'success' ? 'check' : type === 'error' ? 'alert' : 'info';
  el.innerHTML = '<span class="t-ic">' + ic(icon, 17) + '</span><span>' + esc(msg) + '</span>';
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 220);
  }, ms);
}
function notify(msg, type = 'info', ms = 3400) {
  if (S.boot && S.boot.config && S.boot.config.notifications === false && type !== 'error') return;
  toast(msg, type, ms);
}

/* ------------------------------------------------------------- tema/stars */
let starCanvas = null, starCtx = null, starList = [], starW = 0, starH = 0, starRaf = 0;

function resizeStars() {
  if (!starCanvas) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  starW = window.innerWidth; starH = window.innerHeight;
  starCanvas.width = Math.floor(starW * dpr); starCanvas.height = Math.floor(starH * dpr);
  starCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const count = Math.min(170, Math.max(70, Math.floor(starW * starH / 11000)));
  if (starList.length !== count) {
    starList = [];
    for (let i = 0; i < count; i++) {
      starList.push({
        x: Math.random() * starW, y: Math.random() * starH,
        r: Math.random() * 1.25 + 0.35, base: Math.random() * 0.45 + 0.18,
        amp: Math.random() * 0.35 + 0.1, speed: Math.random() * 1.6 + 0.4,
        phase: Math.random() * Math.PI * 2, pink: Math.random() < 0.18,
      });
    }
  }
}
function initStars() {
  starCanvas = document.getElementById('stars');
  if (!starCanvas) return;
  starCtx = starCanvas.getContext('2d');
  resizeStars();
  window.addEventListener('resize', resizeStars);
  const loop = (t) => {
    starRaf = requestAnimationFrame(loop);
    starCtx.clearRect(0, 0, starW, starH);
    if (!S.starsOn) return;
    const time = t / 1000;
    for (const s of starList) {
      const a = clamp(s.base + Math.sin(time * s.speed + s.phase) * s.amp, 0, 1);
      starCtx.fillStyle = s.pink ? 'rgba(240,171,252,' + a + ')' : 'rgba(226,232,255,' + a + ')';
      starCtx.beginPath(); starCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2); starCtx.fill();
    }
  };
  starRaf = requestAnimationFrame(loop);
}
function applyTheme() {
  if (!S.boot) return;
  const cfg = S.boot.config || {};
  document.body.dataset.theme = cfg.theme || 'cyan';
  S.starsOn = cfg.particles !== false;
  const bg = document.getElementById('bg');
  if (bg) bg.classList.toggle('no-particles', !S.starsOn);
}

/* ------------------------------------------------------------ boot / nav */
function curInst() {
  if (!S.boot) return null;
  const id = S.boot.config.selected_instance;
  const list = S.boot.instances || [];
  return list.find((i) => i.id === id) || list[0] || null;
}
function updateAccountChip() {
  if (!S.boot) return;
  const nick = S.boot.config.nick || 'Oyuncu';
  const n = document.getElementById('acctName'); if (n) n.textContent = nick;
  const a = document.getElementById('acctAvatar'); if (a) a.textContent = initials(nick);
  const v = document.getElementById('sideVer'); if (v) v.textContent = 'v' + S.boot.version;
}
function resetInstanceData() {
  S.modsData = null; S.worlds = null; S.shots = null; S.logs = null;
  S.content = null; S.contentLoading = null;
  S.panelFilter = ''; S.instFilter = '';
  S.suggestions = null; S.suggestionsKey = '';
}
function updateBoot(data) {
  const prevId = S.boot && S.boot.config ? S.boot.config.selected_instance : null;
  S.boot = data;
  applyTheme();
  updateAccountChip();
  if (!S.storage && data.storage) S.storage = data.storage;
  if (data.latest) S.latest = data.latest;
  if (prevId !== data.config.selected_instance) resetInstanceData();
}
async function refreshBoot(rerender = true) {
  try {
    const data = await api('/api/bootstrap');
    updateBoot(data);
    if (rerender) renderView();
    return data;
  } catch (e) { return null; }
}

function authState() {
  return (S.boot && S.boot.auth) || { authenticated: false, username: null, account_count: 0 };
}
function authOverlayHtml() {
  const tab = S.authTab === 'signup' ? 'signup' : 'login';
  const busy = !!S.authBusy;
  const err = S.authError;
  const isLogin = tab === 'login';
  return '<div class="auth-screen" role="dialog" aria-modal="true" aria-label="RuzgarMC giriş ekranı">' +
    '<div class="auth-card">' +
      '<div class="auth-brand"><div class="auth-logo">R</div>' +
        '<div><div class="auth-title">RuzgarMC</div><div class="auth-sub">Minecraft Java Launcher</div></div></div>' +
      '<h2 class="auth-h">' + (isLogin ? 'Tekrar hoş geldin!' : 'Yeni hesap oluştur') + '</h2>' +
      '<p class="auth-p">' + (isLogin
        ? 'Daha önce kayıt olduğun kullanıcı adını yaz ve giriş yap.'
        : 'Sadece bir kullanıcı adı seç; şifre yok. Bu isim oyun içinde de görünür.') + '</p>' +
      '<div class="auth-tabs" role="tablist">' +
        '<button type="button" class="auth-tab' + (isLogin ? ' active' : '') + '" data-action="auth-tab" data-tab="login" role="tab" aria-selected="' + (isLogin ? 'true' : 'false') + '">' + ic('login', 15) + ' Giriş Yap</button>' +
        '<button type="button" class="auth-tab' + (!isLogin ? ' active' : '') + '" data-action="auth-tab" data-tab="signup" role="tab" aria-selected="' + (!isLogin ? 'true' : 'false') + '">' + ic('user', 15) + ' Kayıt Ol</button>' +
      '</div>' +
      '<div class="field auth-field"><label for="authName">Kullanıcı adı</label>' +
        '<input class="input auth-input" id="authName" value="' + esc(S.authDraft || '') + '" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="OyuncuAdi"' + (busy ? ' disabled' : '') + '>' +
        '<div class="hint">3–16 karakter. Yalnızca harf, rakam ve alt çizgi (_). Şifre yok — sadece isim.</div></div>' +
      (err ? '<div class="auth-msg error" id="authMsg" role="alert">' + ic('alert', 15) + '<span>' + esc(err) + '</span></div>' : '<div class="auth-msg" id="authMsg"></div>') +
      '<button type="button" class="btn primary auth-submit" data-action="auth-submit" id="authSubmit"' + (busy ? ' disabled' : '') + '>' +
        (busy ? '<span class="spinner"></span> Lütfen bekle...' : (isLogin ? ic('login', 16) + ' Giriş Yap' : ic('user', 16) + ' Kayıt Ol ve Başla')) + '</button>' +
      '<div class="auth-note">' + ic('shield', 15) + '<span>Hesaplar bu bilgisayarda saklanır ve bir kullanıcı adı bu bilgisayarda ikinci kez alınamaz. Farklı bir bilgisayarda aynı ismi başka biri seçebilir.</span></div>' +
    '</div>' +
  '</div>';
}
function showAuthScreen(focus = true) {
  const root = document.getElementById('authRoot');
  if (!root) return;
  root.innerHTML = authOverlayHtml();
  root.classList.remove('hidden');
  if (focus) { const inp = document.getElementById('authName'); if (inp) { try { inp.focus(); } catch (e) { /* yoksay */ } } }
}
function hideAuthScreen() {
  const root = document.getElementById('authRoot');
  if (!root) return;
  root.classList.add('hidden');
  root.innerHTML = '';
}
function authRefreshOverlay() {
  const root = document.getElementById('authRoot');
  if (!root || root.classList.contains('hidden')) return;
  const prev = document.getElementById('authName');
  const pos = prev ? prev.selectionStart : null;
  root.innerHTML = authOverlayHtml();
  const inp = document.getElementById('authName');
  if (inp) {
    try { inp.focus(); if (pos != null) inp.setSelectionRange(pos, pos); } catch (e) { /* yoksay */ }
  }
}
function syncAuthGate() {
  const a = authState();
  if (a.authenticated) { hideAuthScreen(); return; }
  S.authTab = (a.account_count > 0) ? 'login' : 'signup';
  S.authError = null;
  S.authBusy = false;
  S.authDraft = '';
  showAuthScreen();
}

async function boot() {
  hydrateIcons();
  initStars();
  bindEvents();
  try {
    const data = await api('/api/bootstrap');
    updateBoot(data);
    syncAuthGate();
    ensureVersions().catch(() => {});
  } catch (e) {
    document.getElementById('view').innerHTML =
      '<div class="empty"><div class="empty-ic">' + ic('alert', 28) + '</div><h3>Başlatıcı sunucusuna ulaşılamadı</h3><p>' +
      esc(e.message) + '</p></div>';
    return;
  }
  const cfg = S.boot.config;
  const start = ['home', 'mods', 'servers', 'versions', 'downloads'].includes(cfg.start_view) ? cfg.start_view : 'home';
  try {
    const uj = localStorage.getItem('rmc_update_job');
    if (uj) { S.updateJobId = uj; S.updateJobRestored = true; }
    const us = Number(localStorage.getItem('rmc_update_started') || 0);
    if (us > 0) S.updateStartedAt = us;
  } catch (e) { /* yoksay */ }
  setView(start, true);
  setTimeout(() => { checkForUpdates(false); }, 1000);
  pollJobs();
  setInterval(pollJobs, 900);
  setInterval(() => { if (S.modalKind === 'updatewait') updateUpdateWaitModal(); }, 1000);
  const logTick = setInterval(() => {
    if (S.view === 'home' && S.panelTab === 'log' && curInst()) loadLogs(true, true);
  }, 2500);
  void logTick;
  setInterval(() => {
    if (S.view === 'servers' || S.modalKind === 'servermodal') pollServerStatus();
  }, 2500);
  setInterval(() => {
    if (S.modalKind === 'servermodal' && S.serverModal && S.serverModal.mode === 'console') tickServerConsole();
  }, 1500);
}

/* -------------------------------------------------------- veri yükleyiciler */
let versionsPromise = null;
function ensureVersions(force = false) {
  if (S.versions && !force) return Promise.resolve(S.versions);
  if (versionsPromise && !force) return versionsPromise;
  S.versionsLoading = true; S.versionsError = null;
  versionsPromise = api('/api/versions').then((d) => {
    S.versions = d.versions || [];
    S.latest = d.latest || S.latest;
    S.versionsLoading = false;
    return S.versions;
  }).catch((e) => {
    S.versionsError = e.message;
    S.versionsLoading = false;
    throw e;
  }).finally(() => { versionsPromise = null; });
  return versionsPromise;
}

async function loadModsData(force = false) {
  const inst = curInst();
  if (!inst) { S.modsData = null; return; }
  if (!force && S.modsData && S.modsData.instance_id === inst.id) return;
  const id = inst.id;
  try {
    const d = await api('/api/mods?instance=' + encodeURIComponent(id));
    const cur = curInst();
    if (!cur || cur.id !== id) return;
    S.modsData = d;
    if (S.content && S.content.type === 'mod' && S.content._key === contentKey('mod', id, '')) {
      S.content.items = d.mods || [];
      S.content.mods = d.mods || [];
    }
    if (S.view === 'home' || S.view === 'mods') renderView();
    if (S.view === 'mods' && S.contentType === 'mod') maybeLoadSuggestions();
    if (S.modalKind === 'modbrowser' && typeof mbUpdateView === 'function') mbUpdateView();
  } catch (e) {
    if (S.modsData && S.modsData.instance_id === id) return;
    S.modsData = { instance_id: id, mods: [], error: e.message, supports_mods: false };
    if (S.view === 'home' || S.view === 'mods') renderView();
  }
}

/* ------------------------------------------- içerik (mod, paket, eklenti...) */
const CONTENT_JOB_KINDS = ['mod', 'modpack', 'resourcepack', 'shader', 'datapack', 'plugin'];
const CONTENT_TYPE_META = {
  mod: { label: 'Mod', plural: 'modlar', icon: 'puzzle', tab: 'Modlar', accept: '.jar', urlPath: 'mod' },
  modpack: { label: 'Mod paketi', plural: 'mod paketleri', icon: 'package', tab: 'Mod Paketleri', accept: '.mrpack', urlPath: 'modpack' },
  resourcepack: { label: 'Kaynak paketi', plural: 'kaynak paketleri', icon: 'image', tab: 'Kaynak Paketleri', accept: '.zip', urlPath: 'resourcepack' },
  shader: { label: 'Shader', plural: 'shader\'lar', icon: 'sparkles', tab: 'Shader\'lar', accept: '.zip', urlPath: 'shader' },
  datapack: { label: 'Veri paketi', plural: 'veri paketleri', icon: 'database', tab: 'Veri Paketleri', accept: '.zip', urlPath: 'datapack' },
  plugin: { label: 'Eklenti', plural: 'eklentiler', icon: 'server', tab: 'Eklentiler', accept: '.jar', urlPath: 'plugin' },
};
const CONTENT_TAB_ORDER = ['mod', 'modpack', 'resourcepack', 'shader', 'datapack', 'plugin'];

function contentTypeMeta(type) {
  return CONTENT_TYPE_META[type] || CONTENT_TYPE_META.mod;
}
function pluginServers() {
  return (S.boot && S.boot.servers ? S.boot.servers : []).filter((s) => s.local && s.plugin_capable);
}
const SERVER_CONTENT_TYPES = ['mod', 'plugin', 'datapack'];
/* Belirli bir içerik türünü kabul eden yerel sunucular. */
function contentServers(type) {
  const list = (S.boot && S.boot.servers ? S.boot.servers : []).filter((s) => s.local);
  if (type === 'plugin') return list.filter((s) => s.plugin_capable);
  if (type === 'mod') return list.filter((s) => s.supports_mods);
  if (type === 'datapack') return list;
  return [];
}
function effectivePluginServer() {
  const list = pluginServers();
  if (!list.length) return '';
  if (S.pluginServer && list.some((s) => s.id === S.pluginServer)) return S.pluginServer;
  return list[0].id;
}
/* Sunucu hedefli içerik türünde seçili/geçerli sunucu kimliği.
   plugin her zaman sunucu hedeflidir; mod ve datapack yalnızca S.serverContent
   seçiliyken (Sunucular sayfasından girildiyse) sunucuya kurulur. */
function effectiveContentServer(type) {
  type = type || S.contentType;
  if (type === 'plugin') return effectivePluginServer();
  if (type !== 'mod' && type !== 'datapack') return '';
  const list = contentServers(type);
  if (!list.length) return '';
  if (S.serverContent && list.some((s) => s.id === S.serverContent)) return S.serverContent;
  return '';
}
function contentServerMode(type) {
  type = type || S.contentType;
  if (type === 'plugin') return true;
  if (type !== 'mod' && type !== 'datapack') return false;
  return !!effectiveContentServer(type);
}
function effectiveContentServerInfo(type) {
  const id = effectiveContentServer(type);
  return id ? srvById(id) : null;
}
function contentKey(type, instId, serverId) {
  return serverId ? (type + '|srv:' + serverId) : (type + '|inst:' + (instId || ''));
}
function currentContentKey() {
  const type = S.contentType;
  if (contentServerMode(type)) return contentKey(type, '', effectiveContentServer(type));
  const inst = curInst();
  return contentKey(type, inst ? inst.id : '', '');
}
function currentContentData() {
  if (!S.content) return null;
  return S.content._key === currentContentKey() ? S.content : null;
}

async function loadContent(force = false) {
  const type = S.contentType;
  const inst = curInst();
  const serverMode = contentServerMode(type);
  const srvId = serverMode ? effectiveContentServer(type) : '';
  if (!serverMode && !inst) { S.content = null; S.contentLoading = null; return; }
  if (serverMode && !srvId) { S.content = null; S.contentLoading = null; return; }
  const key = contentKey(type, serverMode ? '' : inst.id, srvId);
  if (type === 'modpack') {
    // Mod paketleri kurulu liste tutmaz: her kurulum kendi yükleyicisiyle yeni bir örnek açar.
    if (!force && S.content && S.content._key === key) return;
    S.content = { _key: key, type: 'modpack', items: [], static: true };
    S.contentLoading = null;
    if (S.view === 'mods') renderView();
    return;
  }
  if (!force && S.content && S.content._key === key) return;
  S.contentLoading = key;
  if (S.view === 'mods') renderView();
  const qs = 'type=' + encodeURIComponent(type) + (serverMode
    ? '&server=' + encodeURIComponent(srvId)
    : '&instance=' + encodeURIComponent(inst.id));
  try {
    const d = await api('/api/content?' + qs);
    if (currentContentKey() !== key) return;
    S.content = Object.assign({}, d, { _key: key });
    S.contentLoading = null;
    if (type === 'mod' && inst && !serverMode) {
      S.modsData = Object.assign({}, d, { instance_id: inst.id, mods: d.items || [] });
    }
  } catch (e) {
    if (currentContentKey() !== key) return;
    S.content = { _key: key, type, items: [], error: e.message };
    S.contentLoading = null;
  }
  if (S.view === 'mods') renderView();
  if (S.modalKind === 'modbrowser' && typeof mbUpdateView === 'function') mbUpdateView();
}

function setContentType(type) {
  if (!CONTENT_TYPE_META[type]) type = 'mod';
  if (S.contentType === type) return;
  S.contentType = type;
  S.content = null; S.contentLoading = null; S.instFilter = '';
  renderView();
  if (type === 'mod') maybeLoadSuggestions();
  loadContent();
}

function effectivePluginServerInfo() {
  const id = effectivePluginServer();
  return id ? srvById(id) : null;
}

/* Sunucu tarafındaki bir içerik kurulumu bittiğinde açık önbelleği tazeler. */
async function reloadContentAfterJob(j) {
  const res = j.result || {};
  const type = res.type || j.kind;
  if (type === 'modpack') {
    if (j.status === 'done' && (res.instance_id || '')) {
      // Backend yeni örneği zaten seçili yaptı; bootstrap yeniden alınınca updateBoot örnek verisini sıfırlar.
      resetInstanceData();
      await refreshBoot(false);
      if (S.contentType !== 'modpack') await loadContent(true);
      else { S.content = null; await loadContent(true); }
    }
    return;
  }
  if (S.contentType === type) {
    const inst = curInst();
    const srvMode = contentServerMode(type);
    const match = srvMode
      ? (S.content && S.content._key === contentKey(type, '', res.server_id || effectiveContentServer(type)))
      : (inst && (!res.instance_id || res.instance_id === inst.id));
    if (match || !S.content) await loadContent(true);
    else if (S.view === 'mods') { S.content = null; await loadContent(true); }
  }
  if (type === 'mod' && !(res && res.server_id)) await loadModsData(true);
  if (S.modalKind === 'modbrowser' && S.modBrowser && S.modBrowser.type === S.contentType) await loadContent(true);
}

async function uploadContentFile(file) {
  if (!file) return;
  const type = S.contentType;
  const meta = contentTypeMeta(type);
  const inst = curInst();
  const serverMode = contentServerMode(type);
  const srvId = serverMode ? effectiveContentServer(type) : '';
  const lower = String(file.name || '').toLowerCase();
  if (type === 'modpack') {
    if (!inst) { toast('Mod paketi kurmak için önce bir örnek oluştur.', 'info', 3000); openCreateInstance({ loader: 'fabric' }); return; }
    if (!lower.endsWith('.mrpack')) { toast('Mod paketleri .mrpack (Modrinth) biçiminde olmalı. Modrinth\'ten indirdiğin .mrpack dosyasını seç.', 'error', 4600); return; }
  } else {
    const okExt = (type === 'mod' || type === 'plugin') ? lower.endsWith('.jar') : lower.endsWith('.zip');
    if (!okExt) { toast(meta.label + ' için ' + meta.accept + ' uzantılı bir dosya seç.', 'error', 3800); return; }
    if (serverMode) {
      if (!srvId) {
        toast(type === 'plugin' ? 'Eklenti yüklemek için Paper yazılımlı bir yerel sunucu gerekir.' : 'Bu içerik için uygun bir yerel sunucu bulunamadı.', 'error', 3800);
        return;
      }
    } else {
      if (!inst) { toast('Önce bir örnek oluştur.', 'info', 2600); return; }
      if (type === 'mod' && !inst.supports_mods) { toast('Bu örnek Vanilla; mod yüklemek için Fabric/Forge örneği gerekir.', 'error', 3600); return; }
    }
  }
  const q = new URLSearchParams();
  q.set('type', type);
  q.set('filename', file.name || ('dosya' + meta.accept));
  if (serverMode) q.set('server', srvId); else q.set('instance', inst.id);
  const btn = document.getElementById('contentUploadBtn');
  const old = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Yükleniyor...'; }
  try {
    const res = await apiRaw('/api/content/upload?' + q.toString(), file, { contentType: 'application/octet-stream' });
    if (res && res.job_id) {
      notify('Mod paketi kurulumu başladı...', 'info', 2400);
      S.dockHidden = false;
      setTimeout(pollJobs, 150);
    } else {
      notify((res.name || res.filename || meta.label) + ' yüklendi.', 'success', 2600);
      if (res.restart_required) notify((res.name || res.filename || meta.label) + ' yüklendi. Değişikliğin etkili olması için sunucuyu yeniden başlat.', 'info', 5200);
      await refreshBoot(false);
      if (type === 'mod') await loadModsData(true);
      await loadContent(true);
      if (S.view !== 'downloads') renderView();
    }
  } catch (e) {
    toast(meta.label + ' yüklenemedi: ' + e.message, 'error', 5200);
  } finally {
    if (btn && document.body.contains(btn)) { btn.disabled = false; btn.innerHTML = old; }
  }
}

async function removeContentFile(filename) {
  const type = S.contentType;
  const meta = contentTypeMeta(type);
  const inst = curInst();
  const serverMode = contentServerMode(type);
  const body = { type, filename };
  if (serverMode) body.server = effectiveContentServer(type); else body.instance = inst ? inst.id : '';
  try {
    const res = await api('/api/content/remove', { body });
    notify(meta.label + ' kaldırıldı: ' + filename, 'success', 2400);
    if (res && res.restart_required) notify('Değişikliğin etkili olması için sunucuyu yeniden başlat.', 'info', 4600);
    await refreshBoot(false);
    if (type === 'mod' && !serverMode) { S.modsData = null; await loadModsData(true); maybeLoadSuggestions(); }
    await loadContent(true);
    if (S.view !== 'downloads') renderView();
  } catch (e) { toast(e.message, 'error'); }
}

/* ---------------------------------------------------- ekran görüntüsü / skin */
async function uploadScreenshotFile(file, opts = {}) {
  const inst = curInst();
  if (!inst) { toast('Önce bir örnek oluştur.', 'info', 2400); return; }
  if (!file) return;
  if (S.shotUploading) { toast('Zaten bir ekran görüntüsü yükleniyor...', 'info', 2200); return; }
  const okName = /\.(png|jpe?g)$/i.test(String(file.name || ''));
  const okType = /^image\/(png|jpeg)$/i.test(String(file.type || ''));
  if (!okType && !okName) { toast('Yalnızca PNG veya JPEG görüntüler eklenebilir.', 'error', 3600); return; }
  if (file.size > 60 * 1024 * 1024) { toast('Görüntü çok büyük (en fazla 60 MB).', 'error', 3600); return; }
  S.shotUploading = true;
  if (S.view === 'home' && S.panelTab === 'screenshots') renderView();
  try {
    const fn = opts.pasted ? '' : (file.name || '');
    const res = await apiRaw('/api/screenshots/upload?instance=' + encodeURIComponent(inst.id) +
      '&filename=' + encodeURIComponent(fn), file, { contentType: file.type || 'application/octet-stream' });
    const cur = curInst();
    if (cur && cur.id === inst.id) S.shots = { instance_id: inst.id, list: res.screenshots || [] };
    notify('Ekran görüntüsü eklendi: ' + (res.name || 'görüntü'), 'success', 2800);
  } catch (e) {
    toast('Ekran görüntüsü eklenemedi: ' + e.message, 'error', 4600);
  }
  S.shotUploading = false;
  if (S.view === 'home') renderView();
}

async function removeScreenshotFile(name) {
  const inst = curInst();
  if (!inst || !name) return;
  try {
    const res = await api('/api/screenshots/remove', { body: { instance: inst.id, name } });
    const cur = curInst();
    if (cur && cur.id === inst.id) S.shots = { instance_id: inst.id, list: res.screenshots || [] };
    notify('Ekran görüntüsü kaldırıldı: ' + name, 'success', 2400);
    if (S.view === 'home') renderView();
  } catch (e) { toast(e.message, 'error'); }
}

async function uploadSkinFile(file) {
  if (!file || S.skinUploading) return;
  const okName = /\.png$/i.test(String(file.name || ''));
  const okType = /^image\/png$/i.test(String(file.type || ''));
  if (!okName && !okType) { toast('Skin dosyası .png olmalı (64×64 veya 64×32 piksel).', 'error', 4200); return; }
  if (file.size > 2 * 1024 * 1024) { toast('Skin dosyası çok büyük (en fazla 2 MB).', 'error', 3800); return; }
  S.skinUploading = true;
  if (S.modalKind === 'settings' && S.settingsSection === 'account') updateSettingsContent();
  try {
    const res = await apiRaw('/api/skin/upload', file, { contentType: 'image/png' });
    if (S.boot) S.boot.skin = res.skin;
    const modded = (res.applied && res.applied.modded) || [];
    if (modded.length) {
      notify('Skin kaydedildi ve ' + modded.length + ' modlu örneğe uygulandı. CustomSkinLoader gerekirse arka planda indirilir.', 'success', 4600);
    } else {
      toast('Skin kaydedildi. Modlu (Fabric/Forge/Quilt/NeoForge) örneklerde görünür; Vanilla örneklerde özel skin gösterilemez.', 'info', 5400);
    }
  } catch (e) {
    toast('Skin yüklenemedi: ' + e.message, 'error', 5400);
  }
  S.skinUploading = false;
  if (S.modalKind === 'settings' && S.settingsSection === 'account') updateSettingsContent();
  if (S.view === 'home') renderView();
}

async function removeSkinFile() {
  try {
    const res = await api('/api/skin/remove', { body: {} });
    if (S.boot) S.boot.skin = res.skin;
    notify('Skin kaldırıldı.', 'success', 2200);
  } catch (e) { toast(e.message, 'error'); }
  if (S.modalKind === 'settings' && S.settingsSection === 'account') updateSettingsContent();
}

/* ------------------------------------------------------ yerel sunucu durumu */
function srvById(id) {
  return (S.boot && S.boot.servers ? S.boot.servers : []).find((s) => s.id === id) || null;
}
function fmtUptime(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  if (sec < 60) return sec + ' sn';
  const m = Math.floor(sec / 60), h = Math.floor(m / 60);
  if (h <= 0) return (m % 60) + ' dk';
  return h + ' sa ' + (m % 60) + ' dk';
}
async function pollServerStatus(force = false) {
  if (S.srvPollBusy) return;
  S.srvPollBusy = true;
  try {
    const d = await api('/api/servers/status');
    if (!S.boot) return;
    const prev = S.srvPrevState || {};
    const next = {};
    let stateChanged = false;
    for (const s of (d.servers || [])) {
      next[s.id] = s.state;
      const before = prev[s.id];
      if (s.local && before && before !== s.state) {
        stateChanged = true;
        delete S.serverPings[s.id];
        if ((before === 'running' || before === 'stopping') && s.state === 'stopped' && before === 'running') {
          toast((s.name || 'Sunucu') + ' kapandı' + (s.exit_code != null ? ' (çıkış kodu ' + s.exit_code + ')' : '') +
            (s.last_log ? ' — ' + String(s.last_log).slice(0, 120) : ''), 'info', 5400);
        }
      }
    }
    S.srvPrevState = next;
    S.boot.servers = d.servers || [];
    if (S.view === 'servers') applyServerStatusToDom();
    else if (S.view === 'home' && S.panelTab === 'servers' && stateChanged) renderView();
    if (typeof updateServerConsoleState === 'function') updateServerConsoleState();
    if (S.view === 'servers' || S.modalKind === 'servermodal') refreshVisibleServerPings();
  } catch (e) { /* sessiz */ }
  finally { S.srvPollBusy = false; }
}

/* ------------------------------------------------ canlı sunucu ping bilgisi */
function serverPing(s) {
  return (s && S.serverPings[s.id]) || null;
}
function serverPingsToRefresh() {
  if (!S.boot) return [];
  const ids = [];
  for (const s of (S.boot.servers || [])) {
    if (!s.local || s.state === 'running') ids.push(s.id);
  }
  return ids;
}
function refreshVisibleServerPings(force = false) {
  if (S.view !== 'servers' && S.modalKind !== 'servermodal') return;
  refreshServerPings(serverPingsToRefresh(), force);
}
async function refreshServerPings(ids, force = false) {
  if (!ids || !ids.length) return;
  const now = Date.now();
  const queue = [];
  for (const id of ids) {
    if (S.srvPingBusy[id]) continue;
    const cur = S.serverPings[id];
    if (!force && cur && now - (cur._at || 0) < 15000) continue;
    queue.push(id);
  }
  if (!queue.length) return;
  await Promise.all(queue.map(async (id) => {
    S.srvPingBusy[id] = true;
    try {
      const d = await api('/api/servers/ping?id=' + encodeURIComponent(id) + (force ? '&force=1' : ''));
      if (d && d.ping) {
        S.serverPings[id] = Object.assign({ _at: Date.now() }, d.ping);
        if (typeof applyServerPingsToDom === 'function') applyServerPingsToDom();
      }
    } catch (e) { /* sessiz */ }
    finally { delete S.srvPingBusy[id]; }
  }));
}

async function loadWorlds(force = false) {
  const inst = curInst(); if (!inst) return;
  const id = inst.id;
  if (!force && S.worlds && S.worlds.instance_id === id) return;
  try {
    const d = await api('/api/worlds?instance=' + encodeURIComponent(id));
    const cur = curInst(); if (!cur || cur.id !== id) return;
    S.worlds = { instance_id: id, list: d.worlds || [] };
    if (S.view === 'home') renderView();
  } catch (e) { /* sessiz */ }
}
async function loadShots(force = false) {
  const inst = curInst(); if (!inst) return;
  const id = inst.id;
  if (!force && S.shots && S.shots.instance_id === id) return;
  try {
    const d = await api('/api/screenshots?instance=' + encodeURIComponent(id));
    const cur = curInst(); if (!cur || cur.id !== id) return;
    S.shots = { instance_id: id, list: d.screenshots || [] };
    if (S.view === 'home') renderView();
  } catch (e) { /* sessiz */ }
}
async function loadLogs(force = false, silent = false) {
  const inst = curInst(); if (!inst) return;
  const id = inst.id;
  if (!force && S.logs && S.logs.instance_id === id) return;
  try {
    const d = await api('/api/logs?instance=' + encodeURIComponent(id) + '&lines=260');
    const cur = curInst(); if (!cur || cur.id !== id) return;
    S.logs = { instance_id: id, lines: d.lines || [], file: d.file };
    if (silent) {
      const pre = document.getElementById('homeLogPre');
      if (pre && S.view === 'home' && S.panelTab === 'log') {
        const text = S.logs.lines.join('\n');
        if (pre.dataset.sig !== String(text.length + ':' + (S.logs.lines[S.logs.lines.length - 1] || ''))) {
          pre.dataset.sig = String(text.length + ':' + (S.logs.lines[S.logs.lines.length - 1] || ''));
          pre.textContent = text || 'Henüz günlük yok.';
          pre.scrollTop = pre.scrollHeight;
        }
      }
    } else if (S.view === 'home') renderView();
  } catch (e) { /* sessiz */ }
}
async function loadStorage(silent = false) {
  if (S.storageLoading) return;
  S.storageLoading = true;
  try {
    const d = await api('/api/storage');
    S.storage = d;
    if (S.boot) S.boot.storage = d;
  } catch (e) { /* sessiz */ }
  S.storageLoading = false;
  if (S.modalKind === 'settings' && S.settingsSection === 'storage') updateSettingsContent();
  if (S.view === 'downloads' && !silent) renderView();
}
function maybeLoadSuggestions() {
  if (S.contentType !== 'mod') return;
  const inst = curInst();
  const cfg = S.boot && S.boot.config;
  if (!inst || !inst.supports_mods || !cfg || !cfg.ai_suggestions) return;
  const key = inst.id + ':' + inst.version + ':' + inst.loader;
  if (S.suggestionsKey === key && S.suggestions) return;
  if (S.suggestionsLoading && S.suggestionsKey === key) return;
  S.suggestionsKey = key; S.suggestions = null; S.suggestionsLoading = true;
  api('/api/mods/search?instance=' + encodeURIComponent(inst.id) + '&q=&limit=4&index=downloads')
    .then((d) => {
      const cur = curInst();
      if (!cur || cur.id !== inst.id || S.suggestionsKey !== key) return;
      S.suggestions = d.hits || [];
      S.suggestionsLoading = false;
      if (S.view === 'mods' && S.contentType === 'mod') renderView();
    }).catch(() => {
      if (S.suggestionsKey === key) { S.suggestions = []; S.suggestionsLoading = false; }
    });
}
async function loadUpdateCheck(force = false) {
  if (S.updateLoading) return;
  if (S.updateInfo && !force) return;
  S.updateLoading = true;
  if (S.modalKind === 'settings' && S.settingsSection === 'updates') updateSettingsContent();
  try { S.updateInfo = await api('/api/update-check' + (force ? '?force=1' : '')); }
  catch (e) { S.updateInfo = { configured: false, update_available: false, message: e.message }; }
  S.updateLoading = false;
  if (S.modalKind === 'settings' && S.settingsSection === 'updates') updateSettingsContent();
  renderUpdateBanner();
  maybeShowUpdatePopup();
}

/* ------------------------------------------------- güncelleme bildirimi */
function updateBannerHide() {
  const b = document.getElementById('updateBanner');
  if (b) { b.classList.add('hidden'); b.innerHTML = ''; }
}
function updateJobEntry() {
  if (!S.updateJobId) return null;
  return S.jobs.find((j) => j.id === S.updateJobId) || null;
}
function updateJobActive() {
  const j = updateJobEntry();
  return j && ['queued', 'running'].includes(j.status) ? j : null;
}
function fmtDuration(totalSec) {
  const s = Math.max(0, Math.round(Number(totalSec) || 0));
  if (s < 60) return s + ' sn';
  const m = Math.floor(s / 60), r = s % 60;
  if (m < 60) return m + ' dk ' + (r < 10 ? '0' : '') + r + ' sn';
  const h = Math.floor(m / 60), mm = m % 60;
  return h + ' sa ' + (mm < 10 ? '0' : '') + mm + ' dk';
}
function fmtClock(totalSec) {
  const s = Math.max(0, Math.floor(Number(totalSec) || 0));
  const m = Math.floor(s / 60), r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}
function fmtSpeed(bps) {
  if (!(bps > 0)) return '—';
  return fmtBytes(bps).replace('.', ',') + '/sn';
}
function updateSizeTxt(u) {
  const a = (u && (u.installer || u.portable)) || null;
  return a && a.size ? (a.size / 1048576).toFixed(1).replace('.', ',') + ' MB' : '';
}
function renderUpdateBanner() {
  const host = document.getElementById('updateBanner');
  if (!host) return;
  const cfg = (S.boot && S.boot.config) || {};
  const u = S.updateInfo;
  if (!u || !u.update_available || S.updateBannerClosed || cfg.auto_update === false) { updateBannerHide(); return; }
  const inst = u.installer;
  const sizeTxt = inst && inst.size ? ' (' + (inst.size / 1048576).toFixed(1).replace('.', ',') + ' MB)' : '';
  const job = updateJobEntry();
  const active = updateJobActive();
  let action;
  if (active) {
    const pct = job && job.total_bytes ? Math.min(100, Math.round((job.done_bytes / job.total_bytes) * 100)) : null;
    action = '<button class="btn soft sm ub-progress" data-action="update-wait-open" title="Güncelleme ekranını aç"><span class="spinner"></span> İndiriliyor' + (pct != null ? ' %' + pct : '') + '...</button>';
  } else if (job && job.status === 'done') {
    action = '<button class="btn primary sm" data-action="update-install">' + ic('refresh', 14) + ' Kur ve yeniden başlat</button>';
  } else {
    action = '<button class="btn primary sm" data-action="update-start">' + ic('download', 14) + ' Güncelle' + esc(sizeTxt) + '</button>';
  }
  host.innerHTML =
    '<span class="ub-ic">' + ic('sparkles', 17) + '</span>' +
    '<div class="ub-text"><b>RuzgarMC v' + esc(u.latest) + ' yayında!</b>' +
      '<span>Şu anki sürüm: v' + esc(u.current) + '. Tek tuşla indirip kurabilirsin.</span></div>' +
    '<div class="ub-actions">' + action +
      '<button class="btn ghost sm" data-action="update-open" title="Sürüm notları">' + ic('external', 13) + '</button>' +
      '<button class="btn ghost sm" data-action="update-later" title="Şimdi değil">' + ic('x', 14) + '</button>' +
    '</div>';
  host.classList.remove('hidden');
}

/* ------------------------------------------------- güncelleme açılış penceresi */
function updatePopupHtml(u) {
  const sizeTxt = updateSizeTxt(u);
  const notes = String(u.notes || '').trim();
  const shortNotes = notes.length > 1200 ? notes.slice(0, 1200).trimEnd() + '…' : notes;
  const canDownload = !!(u.installer || u.portable);
  return '<div class="modal-backdrop" data-modal-backdrop><div class="modal medium update-popup" role="dialog" aria-modal="true" aria-labelledby="updPopupTitle">' +
    '<div class="modal-head"><div class="upd-pop-ic">' + ic('sparkles', 23) + '</div><div style="min-width:0;flex:1">' +
      '<h2 class="modal-title" id="updPopupTitle">RuzgarMC\'nin yeni sürümü geldi!</h2>' +
      '<p class="modal-sub">v' + esc(u.current) + ' → <b style="color:var(--accent)">v' + esc(u.latest) + '</b>' + (sizeTxt ? ' · Windows paketi ' + esc(sizeTxt) : '') + '</p></div>' +
      '<button class="modal-close" data-action="update-popup-later" title="Sonra">' + ic('x', 18) + '</button></div>' +
    '<div class="modal-body">' +
      '<div class="upd-pop-lead">' + ic('download', 16) + '<span>Yeni sürüm hazır. Tek tuşla indirip kurabilir ya da websitesine gidip kurulum dosyasını elle indirebilirsin.</span></div>' +
      (shortNotes ? '<div class="upd-notes"><div class="upd-notes-h">' + ic('info', 13) + ' Yenilikler</div><div class="upd-notes-body">' + esc(shortNotes) + '</div></div>' : '') +
      '<div class="upd-pop-safe">' + ic('shield', 15) + '<span>Güncelleme sırasında örneklerin, modların, dünyaların ve ayarların korunur.</span></div>' +
    '</div>' +
    '<div class="modal-foot upd-pop-foot">' +
      '<button class="btn ghost" data-action="update-popup-later">Sonra</button>' +
      '<button class="btn soft" data-action="update-website">' + ic('external', 15) + ' Websitesine git ve yükle</button>' +
      (canDownload ? '<button class="btn primary" data-action="update-start">' + ic('download', 15) + ' Güncelle</button>' : '') +
    '</div></div></div>';
}
function maybeShowUpdatePopup() {
  const cfg = (S.boot && S.boot.config) || {};
  const u = S.updateInfo;
  if (!u || !u.update_available || !u.latest) return;
  if (!authState().authenticated) return;
  if (cfg.auto_update === false) return;
  if (S.updatePopupShown === u.latest) return;
  if (S.modalKind) return;
  if (updateJobActive()) return;
  const job = updateJobEntry();
  if (job && job.status === 'done') return;
  S.updatePopupShown = u.latest;
  openModal(updatePopupHtml(u), 'updatepopup');
}

/* ------------------------------------------------- güncelleme bekleme ekranı */
function updateWaitElapsed(job) {
  const startedMs = job && job.started ? job.started * 1000 : S.updateStartedAt;
  if (!startedMs) return 0;
  const endMs = job && job.finished ? job.finished * 1000 : Date.now();
  return Math.max(0, (endMs - startedMs) / 1000);
}
function updateWaitInfo() {
  const job = updateJobEntry();
  const status = job ? job.status : (S.updateJobId ? 'queued' : 'idle');
  const active = status === 'queued' || status === 'running';
  const total = job ? Number(job.total_bytes) || 0 : 0;
  const done = job ? Number(job.done_bytes) || 0 : 0;
  let pct = job && job.percent != null ? clamp(job.percent, 0, 100) : (total > 0 ? clamp(done * 100 / total, 0, 100) : null);
  if (status === 'done') pct = 100;
  const speed = job && active ? Number(job.speed) || 0 : 0;
  const elapsed = updateWaitElapsed(job);
  let eta = null;
  if (active && total > 0 && done > 0 && speed > 0) {
    eta = Math.max(0, (Math.max(0, total - done)) / speed);
  }
  return { job, status, active, total, done, pct, speed, elapsed, eta };
}
function updateWaitTitle(info) {
  const u = S.updateInfo || {};
  const ver = u.latest ? 'v' + u.latest : 'Yeni sürüm';
  if (info.status === 'done') return ['Güncelleme hazır!', 'RuzgarMC ' + ver + ' indirildi · kuruluma hazır'];
  if (info.status === 'error') return ['Güncelleme indirilemedi', 'RuzgarMC ' + ver];
  if (info.status === 'cancelled') return ['İndirme iptal edildi', 'RuzgarMC ' + ver];
  return ['Güncelleme indiriliyor', 'RuzgarMC ' + ver + (u.current && u.latest ? ' · v' + u.current + ' → v' + u.latest : '') + ' · lütfen bekle'];
}
function updateWaitBodyHtml(info) {
  const u = S.updateInfo || {};
  const job = info.job;
  const { status, active, total, done, pct, speed, elapsed, eta } = info;
  const file = (job && job.result && job.result.name) || (u.installer && u.installer.name) || (u.portable && u.portable.name) || 'RuzgarMC-Setup';
  if (status === 'done') {
    const res = (job && job.result) || {};
    const size = res.size || total || done;
    return '<div class="uw-done">' +
      '<div class="uw-big-ic ok">' + ic('check', 30) + '</div>' +
      '<div class="uw-done-h">İndirme tamamlandı</div>' +
      '<div class="uw-done-p"><b>' + esc(res.name || file) + '</b>' + (size ? ' · ' + fmtBytes(size) : '') + ' indirildi. Kurulumu başlatınca RuzgarMC kapanır, yeni sürüm kurulur ve yeniden açılır.</div>' +
      '<div class="uw-time-row"><span>' + ic('clock', 14) + ' Toplam süre: <b>' + esc(fmtDuration(elapsed)) + '</b></span>' +
      (res.path ? '<span class="mono uw-path" title="' + esc(res.path) + '">' + ic('folder', 14) + ' ' + esc(res.path) + '</span>' : '') + '</div>' +
    '</div>';
  }
  if (status === 'error' || status === 'cancelled') {
    const err = (job && (job.error || job.message)) || '';
    const cancelled = status === 'cancelled';
    return '<div class="uw-done">' +
      '<div class="uw-big-ic ' + (cancelled ? 'warn' : 'bad') + '">' + ic(cancelled ? 'x' : 'alert', 30) + '</div>' +
      '<div class="uw-done-h">' + (cancelled ? 'İndirme iptal edildi' : 'Güncelleme indirilemedi') + '</div>' +
      '<div class="uw-done-p">' + (cancelled ? 'İndirme iptal edildi. Tekrar deneyebilir veya websitesinden elle indirebilirsin.' : esc(err || 'Bilinmeyen hata')) + '</div>' +
      '<div class="uw-time-row"><span>' + ic('clock', 14) + ' Geçen süre: <b>' + esc(fmtDuration(elapsed)) + '</b></span></div>' +
    '</div>';
  }
  const pctTxt = pct != null ? '%' + Math.round(pct) : '';
  const indet = pct == null;
  const msg = (job && job.message) || (status === 'queued' ? 'Sırada, başlatılıyor...' : 'İndiriliyor...');
  const doneTxt = total > 0 ? fmtBytes(done) + ' / ' + fmtBytes(total) : fmtBytes(done);
  let etaTxt = 'Hesaplanıyor...';
  if (!active) etaTxt = '—';
  else if (eta != null) etaTxt = '~' + fmtDuration(eta);
  else if (total > 0 && done >= total) etaTxt = 'Bitti';
  return '<div class="uw-top">' +
      '<div class="uw-file"><span class="uw-file-ic">' + ic('download', 20) + '</span><div style="min-width:0"><div class="uw-file-name">' + esc(file) + '</div>' +
        '<div class="uw-file-sub">' + esc(msg) + '</div></div></div>' +
      '<div class="uw-pct">' + (pctTxt || '<span class="spinner"></span>') + '</div>' +
    '</div>' +
    '<div class="progress uw-progress ' + (indet ? 'indeterminate' : '') + '"><div class="bar" id="uwBar" style="width:' + (pct == null ? 0 : pct) + '%"></div></div>' +
    '<div class="uw-stats">' +
      '<div class="uw-stat"><span class="uw-stat-l">' + ic('database', 14) + ' İndirilen</span><span class="uw-stat-v">' + esc(doneTxt) + '</span></div>' +
      '<div class="uw-stat"><span class="uw-stat-l">' + ic('zap', 14) + ' Hız</span><span class="uw-stat-v">' + esc(active ? (speed > 0 ? fmtSpeed(speed) : 'Ölçülüyor...') : '—') + '</span></div>' +
      '<div class="uw-stat"><span class="uw-stat-l">' + ic('clock', 14) + ' Geçen süre</span><span class="uw-stat-v" id="uwElapsed">' + esc(fmtClock(elapsed)) + '</span></div>' +
      '<div class="uw-stat"><span class="uw-stat-l">' + ic('sparkles', 14) + ' Kalan süre</span><span class="uw-stat-v" id="uwEta">' + esc(etaTxt) + '</span></div>' +
    '</div>' +
    '<div class="uw-note">' + ic('shield', 14) + '<span>İndirme arka planda devam eder. Arka Plana Al ile pencereyi kapatsan bile üstteki bildirim çubuğundan takip edebilir, kurulum için yeniden başlatman yeterlidir.</span></div>';
}
function updateWaitFootHtml(info) {
  const { job, status } = info;
  if (status === 'done') {
    return '<button class="btn ghost" data-action="update-wait-close">Sonra</button>' +
      '<button class="btn soft" data-action="update-website">' + ic('external', 15) + ' Websitesinden de indir</button>' +
      '<button class="btn primary" data-action="update-install">' + ic('refresh', 15) + ' Kur ve yeniden başlat</button>';
  }
  if (status === 'error' || status === 'cancelled') {
    return '<button class="btn ghost" data-action="update-wait-close">Kapat</button>' +
      '<button class="btn soft" data-action="update-website">' + ic('external', 15) + ' Websitesine git ve yükle</button>' +
      '<button class="btn primary" data-action="update-start">' + ic('refresh', 15) + ' Tekrar dene</button>';
  }
  const jid = (job && job.id) || S.updateJobId || '';
  return '<span class="left muted" style="font-size:12px">' + ic('clock', 13) + ' Tahmini süre indirme hızına göre hesaplanır</span>' +
    '<button class="btn ghost" data-action="update-wait-hide">Arka Plana Al</button>' +
    '<button class="btn danger" data-action="update-wait-cancel" data-id="' + esc(jid) + '"' + (jid ? '' : ' disabled') + '>' + ic('x', 14) + ' İndirmeyi İptal Et</button>';
}
function updateUpdateWaitModal() {
  if (S.modalKind !== 'updatewait') return;
  const info = updateWaitInfo();
  const job = info.job;
  const titleEl = document.getElementById('uwTitle'), subEl = document.getElementById('uwSub');
  const bodyEl = document.getElementById('uwBody'), footEl = document.getElementById('uwFoot');
  if (!bodyEl || !footEl) return;
  const t = updateWaitTitle(info);
  if (titleEl && titleEl.textContent !== t[0]) titleEl.textContent = t[0];
  if (subEl && subEl.textContent !== t[1]) subEl.textContent = t[1];
  const res = (job && job.result) || {};
  const bodySig = [info.status, job && job.phase, job && job.message, job && job.error, info.total, info.done,
    info.pct == null ? -1 : Math.round(info.pct), Math.round(info.speed), Math.round(info.elapsed),
    info.eta == null ? '' : Math.round(info.eta), res.name || ''].join('|');
  if (bodyEl.dataset.sig !== bodySig) {
    bodyEl.dataset.sig = bodySig;
    bodyEl.innerHTML = updateWaitBodyHtml(info);
  }
  const footSig = [info.status, job && job.id, info.status === 'queued' || info.status === 'running' ? 'a' : 'n'].join('|');
  if (footEl.dataset.sig !== footSig) {
    footEl.dataset.sig = footSig;
    footEl.innerHTML = updateWaitFootHtml(info);
  }
}
function openUpdateWaitModal() {
  const info = updateWaitInfo();
  const t = updateWaitTitle(info);
  const html = '<div class="modal-backdrop" data-modal-backdrop><div class="modal medium update-wait" role="dialog" aria-modal="true" aria-labelledby="uwTitle">' +
    '<div class="modal-head"><div class="uw-head-ic" id="uwIcon">' + ic('download', 21) + '</div><div style="min-width:0;flex:1">' +
      '<h2 class="modal-title" id="uwTitle">' + esc(t[0]) + '</h2><p class="modal-sub" id="uwSub">' + esc(t[1]) + '</p></div></div>' +
    '<div class="modal-body" id="uwBody"></div><div class="modal-foot" id="uwFoot"></div></div></div>';
  openModal(html, 'updatewait');
  updateUpdateWaitModal();
}
async function checkForUpdates(force = false) {
  const cfg = (S.boot && S.boot.config) || {};
  if (!force && cfg.auto_update === false) return null;
  try {
    const u = await api('/api/update-check' + (force ? '?force=1' : ''));
    S.updateInfo = u;
    renderUpdateBanner();
    if (S.modalKind === 'settings' && S.settingsSection === 'updates') updateSettingsContent();
    maybeShowUpdatePopup();
    return u;
  } catch (e) { return null; }
}
async function startUpdateDownload(asset, opts = {}) {
  if (updateJobActive()) { openUpdateWaitModal(); return; }
  try {
    const d = await api('/api/update/download', { body: { asset: asset || null } });
    S.updateJobId = d.job_id;
    S.updateJobRestored = false;
    S.updateWaitDismissed = null;
    S.updateStartedAt = Date.now();
    try {
      localStorage.setItem('rmc_update_job', d.job_id);
      localStorage.setItem('rmc_update_started', String(S.updateStartedAt));
    } catch (e) { /* yoksay */ }
    // İlk poll gelene kadar ilerleme çubuğu hemen görünsün
    S.jobs = S.jobs.filter((j) => j.id !== d.job_id);
    S.jobs.unshift({ id: d.job_id, kind: 'update', title: 'Güncelleme indiriliyor', status: 'queued', phase: 'prepare', message: 'Başlatılıyor...', total_bytes: 0, done_bytes: 0, created: Date.now() / 1000 });
    S.jobPrev[d.job_id] = { status: 'queued', phase: 'prepare', started: false };
    S.knownJobs.add(d.job_id);
    renderUpdateBanner();
    openUpdateWaitModal();
    if (opts.toast !== false) toast('Güncelleme indiriliyor, ekranda ilerlemeyi görebilirsin...', 'info', 2800);
    pollJobs();
  } catch (e) { toast(e.message, 'error', 5200); }
}
async function installUpdateNow() {
  try {
    const res = await api('/api/update/install', { body: {} });
    toast(res.message || 'Kurulum başlatılıyor...', 'success', 5200);
    return res;
  } catch (e) { toast(e.message, 'error', 5600); return null; }
}
function handleUpdateJobFinished(j) {
  renderUpdateBanner();
  if (S.modalKind === 'updatewait') {
    updateUpdateWaitModal();
    if (j.status === 'done') notify('Güncelleme indirildi' + (S.updateInfo && S.updateInfo.latest ? ': v' + S.updateInfo.latest : '') + '. Kur ve yeniden başlat ile kurabilirsin.', 'success', 4200);
    else if (j.status === 'error') toast('Güncelleme indirilemedi: ' + (j.error || j.message || 'bilinmeyen hata'), 'error', 6400);
    else if (j.status === 'cancelled') notify('Güncelleme indirmesi iptal edildi.', 'info');
    return;
  }
  if (j.status === 'done') {
    if (S.updateWaitDismissed === j.id) {
      notify('Güncelleme indirildi' + (S.updateInfo && S.updateInfo.latest ? ': v' + S.updateInfo.latest : '') + '. Kurmak için üstteki çubuktan "Kur ve yeniden başlat"a bas.', 'success', 5200);
      return;
    }
    notify('Güncelleme indirildi' + (S.updateInfo && S.updateInfo.latest ? ': v' + S.updateInfo.latest : '') + '. Şimdi kurulsun mu?', 'success', 5200);
    openConfirm({
      title: 'Güncelleme hazır',
      html: '<b>RuzgarMC' + (S.updateInfo && S.updateInfo.latest ? ' v' + esc(S.updateInfo.latest) : '') + '</b> indirildi. Şimdi kurulsun mu? Kurulum başlayınca uygulama kapanır ve yeni sürüm açılır; örneklerin, modların ve ayarların korunur.',
      okText: 'Şimdi kur (yeniden başlat)',
      cancelText: 'Sonra',
      onOk: async () => {
        const r = await installUpdateNow();
        return !!(r && r.ok);
      },
    });
  } else if (j.status === 'error') {
    toast('Güncelleme indirilemedi: ' + (j.error || j.message || 'bilinmeyen hata'), 'error', 6400);
  } else if (j.status === 'cancelled') {
    notify('Güncelleme indirmesi iptal edildi.', 'info');
  }
}

/* --------------------------------------------------------- görünüm geçişi */
function syncNav() {
  $$('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === S.view));
  $$('.tab').forEach((b) => b.classList.toggle('active', b.dataset.view === S.view));
}
function setView(view, initial = false) {
  if (!['home', 'mods', 'servers', 'versions', 'downloads'].includes(view)) view = 'home';
  S.view = view;
  closeCtxMenu();
  const v = document.getElementById('view');
  if (v) v.scrollTop = 0;
  renderView();
  if (view === 'versions') {
    ensureVersions().then(() => { if (S.view === 'versions') renderView(); })
      .catch(() => { if (S.view === 'versions') renderView(); });
  }
  if (view === 'home') {
    loadModsData();
    loadWorlds(); loadShots();
    if (S.panelTab === 'log') loadLogs(true);
  }
  if (view === 'mods') {
    loadContent();
    if (S.contentType === 'mod') maybeLoadSuggestions();
  }
  if (view === 'servers') { pollServerStatus(); refreshServerPings(serverPingsToRefresh(), true); }
  if (view === 'downloads') loadStorage(true);
  if (!initial) {
    const v2 = document.getElementById('view'); if (v2) v2.scrollTop = 0;
  }
}

/* ------------------------------------------------------- başlatma / modlar */
async function launchCurrent(server = null) {
  const inst = curInst();
  if (!inst) { openCreateInstance(); return; }
  try {
    const body = { instance_id: inst.id };
    if (server) body.server = server;
    const res = await api('/api/launch', { body });
    S.dockHidden = false;
    notify('Minecraft başlatılıyor: ' + inst.name, 'info', 2200);
    setTimeout(pollJobs, 120);
    return res;
  } catch (e) {
    toast(e.message, 'error');
    return null;
  }
}
async function verPlay(version) {
  try {
    const res = await api('/api/launch', { body: { version } });
    S.dockHidden = false;
    toast(version + ' başlatılıyor...', 'info', 2200);
    await refreshBoot(false);
    syncNav();
    if (S.view === 'home' || S.view === 'mods') renderView();
    setTimeout(pollJobs, 120);
    return res;
  } catch (e) { toast(e.message, 'error'); return null; }
}
/* Genel içerik kurulumu: mod, kaynak paketi, shader, veri paketi veya eklenti. */
async function startContentInstall(projectId, versionId, btnEl, opts = {}) {
  const type = (opts.type && CONTENT_TYPE_META[opts.type]) ? opts.type : (S.contentType || 'mod');
  const meta = contentTypeMeta(type);
  const serverMode = !opts.instance && contentServerMode(type);
  const body = { type, project_id: projectId, version_id: versionId || null };
  if (serverMode) {
    const srvId = opts.server || effectiveContentServer(type);
    if (!srvId) {
      if (type === 'plugin') toast('Eklentiler için önce Paper yazılımlı bir yerel sunucu oluştur.', 'error', 4200);
      else if (type === 'mod') toast('Sunucu modları için Fabric veya Forge yazılımlı bir yerel sunucu gerekir.', 'error', 4200);
      else toast('Hedef sunucu bulunamadı.', 'error', 3800);
      return;
    }
    body.server = srvId;
  } else {
    const inst = curInst();
    if (!inst) { openCreateInstance({ loader: 'fabric' }); return; }
    if (type === 'mod' && !inst.supports_mods) {
      notify('Bu örnek Vanilla. Mod kurmak için ' + inst.version + ' sürümüyle modlu bir örnek açılıyor...', 'info', 2800);
      openCreateInstance({ loader: 'fabric', version: inst.version, name: '' });
      return;
    }
    body.instance = inst.id;
  }
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.dataset.oldHtml = btnEl.innerHTML;
    btnEl.innerHTML = '<span class="spinner"></span> ' + (type === 'modpack' ? 'Oluşturuluyor' : 'Kuruluyor');
  }
  try {
    await api('/api/content/install', { body });
    notify(type === 'modpack'
      ? 'Mod paketi kurulumu başladı... Paket indirilip yeni bir örnek oluşturulacak.'
      : meta.label + ' kurulumu başladı...', 'info', type === 'modpack' ? 3200 : 2200);
    S.dockHidden = false;
    setTimeout(pollJobs, 150);
  } catch (e) {
    toast(e.message, 'error', 4800);
    if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = btnEl.dataset.oldHtml || 'Kur'; }
  }
}
function startModInstall(projectId, versionId, btnEl) {
  // Ana sayfadaki öneriler her zaman seçili örneğe kurulur (sunucu hedefi kullanılmaz).
  return startContentInstall(projectId, versionId, btnEl, { type: 'mod', instance: true });
}

/* --------------------------------------------------------------- işler */
async function pollJobs() {
  try {
    const d = await api('/api/jobs');
    processJobs(d.jobs || []);
  } catch (e) { /* bağlantı yoksa sessiz kal */ }
}

let bootRefreshTimer = null;
let pendingContentJobs = [];
let needServersRefresh = false;
function processJobs(jobs) {
  S.jobs = jobs;
  if (S.updateJobId) {
    const uj = jobs.find((j) => j.id === S.updateJobId);
    if (uj) {
      S.updateJobRestored = false;
      if (!S.updateStartedAt && uj.started) S.updateStartedAt = uj.started * 1000;
    } else if (S.updateJobRestored) {
      // Önceki oturumdan kalan iş artık sunucuda yok (launcher yeniden açılmış).
      S.updateJobId = null; S.updateStartedAt = null; S.updateJobRestored = false; S.updateWaitDismissed = null;
      try { localStorage.removeItem('rmc_update_job'); localStorage.removeItem('rmc_update_started'); } catch (e) { /* yoksay */ }
      renderUpdateBanner();
    }
  }
  let needBoot = false, needMods = false, needVersions = false;
  let contentFinished = [];
  for (const j of jobs) {
    if (!S.knownJobs.has(j.id)) {
      S.knownJobs.add(j.id);
      S.jobPrev[j.id] = {
        status: j.status, phase: j.phase,
        started: !!(j.result && j.result.started),
      };
      continue;
    }
    const p = S.jobPrev[j.id] || { status: null, phase: null, started: false };
    if (j.kind === 'launch' && j.result && j.result.started && !p.started) {
      p.started = true;
      notify((j.title || '').replace('Oyun başlatılıyor: ', '') + ' açıldı. İyi eğlenceler!', 'success');
      needBoot = true;
    }
    if (j.status !== p.status && ['done', 'error', 'cancelled'].includes(j.status)) {
      handleJobFinished(j);
      if (CONTENT_JOB_KINDS.includes(j.kind)) {
        contentFinished.push(j);
        needMods = true; needBoot = true;
        if (S.modBrowser) S.modBrowser.installs = {};
      }
      if (j.kind === 'download') { needVersions = true; needBoot = true; }
      if (j.kind === 'launch') needBoot = true;
      if (j.kind === 'update') handleUpdateJobFinished(j);
      if (j.kind === 'server') {
        needBoot = true; needServersRefresh = true;
        setTimeout(pollServerStatus, 200);
      }
    }
    p.status = j.status; p.phase = j.phase;
    S.jobPrev[j.id] = p;
  }
  updateDock();
  updateMiniJobs();
  if (S.updateJobId && S.updateInfo && S.updateInfo.update_available) renderUpdateBanner();
  if (S.modalKind === 'updatewait') updateUpdateWaitModal();
  else if (S.updateJobId && !S.modalKind && authState().authenticated) {
    const uj = updateJobActive();
    if (uj && S.updateWaitDismissed !== uj.id) openUpdateWaitModal();
  }
  if (S.view === 'downloads') renderView();
  if (needMods && !contentFinished.length) loadModsData(true);
  if (needVersions) {
    S.versions = null;
    if (S.view === 'versions') {
      ensureVersions().then(() => { if (S.view === 'versions') renderView(); }).catch(() => renderView());
    }
  }
  if (contentFinished.length) pendingContentJobs = pendingContentJobs.concat(contentFinished);
  const refreshServersNow = needServersRefresh && !needBoot;
  needServersRefresh = false;
  if (refreshServersNow) refreshBoot(false).then(() => { if (S.view === 'servers') renderView(); });
  if (needBoot) {
    clearTimeout(bootRefreshTimer);
    bootRefreshTimer = setTimeout(async () => {
      const done = pendingContentJobs.splice(0);
      for (const j of done) {
        try { await reloadContentAfterJob(j); } catch (e) { /* yoksay */ }
      }
      await refreshBoot(false);
      if (S.modalKind === 'modbrowser' && S.modBrowser && typeof mbUpdateView === 'function') {
        if (!done.length) mbUpdateView();
      }
      if (S.view !== 'downloads') renderView();
      if (S.view === 'home') { loadWorlds(); loadShots(); if (S.panelTab === 'log') loadLogs(true, true); }
      if (S.modalKind === 'servermodal' && typeof updateServerConsoleState === 'function') updateServerConsoleState();
    }, 250);
  }
}

function handleJobFinished(j) {
  if (CONTENT_JOB_KINDS.includes(j.kind)) {
    const res = j.result || {};
    const meta = contentTypeMeta(res.type || j.kind);
    const label = meta.label;
    if (j.status === 'done') {
      const names = res.installed || [];
      if (j.kind === 'modpack') {
        notify((res.pack ? res.pack + ' ' : 'Mod paketi ') + 'kuruldu' +
          (names.length ? ' (' + names.join(', ') + ')' : '') + '. Yeni örnek seçildi.', 'success', 4200);
        if (res.skipped) toast(res.skipped + ' dosya indirilemedi; ayrıntılar için iş günlüğüne bak.', 'info', 5200);
      } else {
        const list = names.length ? (names.length > 3 ? names.slice(0, 3).join(', ') + ' +' + (names.length - 3) : names.join(', ')) : label;
        notify(list + ' kuruldu.', 'success');
        if (res.restart_required) toast(label + ' kuruldu. Değişikliğin etkili olması için sunucuyu yeniden başlat.', 'info', 5400);
      }
    } else if (j.status === 'error') {
      toast(label + ' kurulamadı: ' + (j.error || j.message || 'bilinmeyen hata'), 'error', 5600);
    } else if (j.status === 'cancelled') {
      notify(label + ' kurulumu iptal edildi.', 'info');
    }
  } else if (j.kind === 'server') {
    const res = j.result || {};
    if (j.status === 'done') {
      S.dockHidden = false;
      notify((j.title || 'Sunucu').replace('Sunucu başlatılıyor: ', '') + ' çalışıyor: ' +
        (res.address || '127.0.0.1') + (res.pid ? ' · PID ' + res.pid : ''), 'success', 4200);
    } else if (j.status === 'error') {
      toast('Sunucu başlatılamadı: ' + (j.error || j.message || 'bilinmeyen hata'), 'error', 6400);
    } else if (j.status === 'cancelled') {
      notify('Sunucu başlatma iptal edildi.', 'info');
    }
  } else if (j.kind === 'download') {
    if (j.status === 'done') notify(j.title + ' tamamlandı.', 'success');
    else if (j.status === 'error') toast('İndirme hatası: ' + (j.error || j.message), 'error', 5200);
    else if (j.status === 'cancelled') notify('İndirme iptal edildi.', 'info');
  } else if (j.kind === 'launch') {
    if (j.status === 'error') toast('Başlatma hatası: ' + (j.error || j.message || 'bilinmeyen hata'), 'error', 6000);
    else if (j.status === 'cancelled') notify('Başlatma iptal edildi.', 'info');
    else if (j.status === 'done' && j.result && j.result.started) {
      const code = j.result.exit_code;
      if (code === 0) notify('Oyun kapandı. Görüşürüz!', 'info');
      else toast('Oyun kapandı (çıkış kodu ' + code + '). Ayrıntılar için günlüğe bak.', 'info', 4200);
    }
  }
}

function updateDock() {
  const el = document.getElementById('launchDock');
  if (!el) return;
  const launches = S.jobs.filter((j) => j.kind === 'launch');
  if (!launches.length) { el.classList.add('hidden'); return; }
  launches.sort((a, b) => (b.created || 0) - (a.created || 0));
  const j = launches[0];
  const active = j.status === 'queued' || j.status === 'running';
  if (!active && j.status !== 'error') { el.classList.add('hidden'); return; }
  if (S.dockHidden) { el.classList.add('hidden'); return; }
  const inst = (S.boot.instances || []).find((i) => i.id === j.instance_id);
  const inGame = j.phase === 'game' && active;
  const pct = j.percent != null ? clamp(j.percent, 0, 100) : null;
  const showBar = active && !inGame;
  const indet = showBar && pct == null;
  let orb;
  if (j.status === 'error') orb = '<div class="dock-orb err">' + ic('alert', 17) + '</div>';
  else if (inGame) orb = '<div class="dock-orb ok">' + ic('check', 17) + '</div>';
  else orb = '<div class="dock-orb"><span class="spinner"></span></div>';
  const logs = (j.logs || []).slice(-45).join('\n');
  const pctTxt = showBar && pct != null ? ' · %' + Math.round(pct) : '';
  el.innerHTML =
    '<div class="dock-head">' + orb +
      '<div class="dock-info"><div class="dock-title">' + esc((inst ? inst.name + ' · ' : '') + j.title) + '</div>' +
      '<div class="dock-msg">' + esc(j.message || '') + (j.error ? ': ' + esc(j.error) : '') + pctTxt + '</div></div>' +
      '<div class="dock-actions">' +
        (inGame ? '<button class="btn sm danger" data-action="dock-stop" data-instance="' + esc(j.instance_id) + '">' + ic('stop', 12) + ' Durdur</button>' : '') +
        (active && !inGame ? '<button class="btn sm ghost" data-action="dock-cancel" data-id="' + esc(j.id) + '">İptal</button>' : '') +
        (active ? '<button class="btn sm ghost" data-action="dock-hide">Gizle</button>' : '') +
        (!active ? '<button class="btn sm ghost" data-action="dock-hide">Kapat</button>' : '') +
      '</div>' +
    '</div>' +
    (showBar ? '<div class="progress ' + (indet ? 'indeterminate' : '') + '"><div class="bar" style="width:' + (pct == null ? 0 : pct) + '%"></div></div>' : '') +
    '<pre class="dock-log" id="dockLog">' + esc(logs || 'Hazırlanıyor...') + '</pre>';
  el.classList.remove('hidden');
  const pre = document.getElementById('dockLog');
  if (pre) pre.scrollTop = pre.scrollHeight;
}

function updateMiniJobs() {
  const el = document.getElementById('miniJobs');
  if (!el) return;
  const active = S.jobs.filter((j) => (j.status === 'queued' || j.status === 'running') && j.kind !== 'launch');
  if (!active.length || S.view === 'downloads') { el.classList.add('hidden'); return; }
  const j = active[0];
  const pct = j.percent != null ? '%' + Math.round(j.percent) : '';
  el.innerHTML = '<span class="spinner"></span><span>' + esc(j.title) + '</span>' +
    (pct ? '<span class="mj-pct">' + pct + '</span>' : '') +
    (active.length > 1 ? '<span class="muted">+' + (active.length - 1) + '</span>' : '');
  el.classList.remove('hidden');
}
