'use strict';
/* ==========================================================================
   RuzgarMC Launcher 2.0 — Modallar, Ayarlar, Örnek oluşturma/düzenleme
   ========================================================================== */

const SETTINGS_SECTIONS = [
  ['general', 'Genel', 'settings', 'başlangıç sekme bildirim dil açılış'],
  ['appearance', 'Görünüm', 'palette', 'tema renk vurgu yıldız parçacık arka plan'],
  ['account', 'Hesap', 'user', 'nick oyuncu adı kullanıcı offline çevrimdışı skin karakter görünüm'],
  ['updates', 'Güncellemeler', 'refresh', 'güncelleme github depo repo sürüm release'],
  ['game', 'Oyun', 'gamepad', 'ram bellek çözünürlük pencere java oyun klasörü'],
  ['network', 'Ağ', 'globe', 'indirme bağlantı hız işçi eşzamanlı proxy'],
  ['storage', 'Depolama', 'database', 'önbellek cache disk temizle natives günlük depolama yer'],
  ['privacy', 'Gizlilik ve Veriler', 'shield', 'gizlilik veri telemetri tanılama yapılandırma'],
  ['ai', 'Yapay Zekâ', 'sparkles', 'yapay zeka öneri akıllı öneriler'],
  ['about', 'Hakkında', 'info', 'hakkında sürüm lisans teşekkür'],
];
const THEME_LABELS = { cyan: 'Neon Cyan', purple: 'Mor', pink: 'Pembe', green: 'Zümrüt', orange: 'Gün Batımı' };
const START_VIEW_LABELS = { home: 'Ana Sayfa', mods: 'İçerik', servers: 'Sunucular', versions: 'Sürümler', downloads: 'İndirmeler' };
const LOADER_INFO = {
  vanilla: { name: 'Vanilla', sub: 'Klasik', ic: 'layers' },
  fabric: { name: 'Fabric', sub: 'Hafif & hızlı', ic: 'sparkles' },
  forge: { name: 'Forge', sub: 'Klasik modlar', ic: 'zap' },
  neoforge: { name: 'NeoForge', sub: 'Yeni nesil', ic: 'package' },
  quilt: { name: 'Quilt', sub: 'Fabric uyumlu', ic: 'puzzle' },
};
const CACHE_LIMITS = [[10, '10 GB'], [25, '25 GB'], [50, '50 GB'], [100, '100 GB'], [0, 'Sınırsız']];
const WORKER_OPTIONS = [2, 4, 6, 8, 12, 16, 24];
const RES_PRESETS = [[1920, 1080], [1600, 900], [1280, 720], [1024, 768], [854, 480]];

function openModal(html, kind) {
  const root = document.getElementById('modalRoot');
  if (!root) return;
  root.innerHTML = html;
  S.modalKind = kind || null;
  const body = root.querySelector('.modal-body, .mb-results, .mb-detail, .set-content');
  if (body) body.scrollTop = 0;
}
function closeModal() {
  const root = document.getElementById('modalRoot');
  if (!root) return;
  const kind = S.modalKind;
  root.innerHTML = '';
  S.modalKind = null;
  S.confirmCb = null;
  if (kind === 'edit') S.editForm = null;
  if (kind === 'servermodal') { S.serverModal = null; S.serverForm = null; }
  if (kind === 'updatewait' && S.updateJobId) S.updateWaitDismissed = S.updateJobId;
  if (kind === 'modbrowser') {
    // Tarayıcıdan kurulum yapıldıysa içerik listesi ve mod önerileri tazelenir.
    if (S.contentType === 'mod') loadModsData(true);
    if (typeof loadContent === 'function') loadContent(true);
    if (viewIs('mods') && S.contentType === 'mod') maybeLoadSuggestions();
  }
  // Yeni sürüm penceresi başka bir pencerenin (ör. ayarlar) kapanmasını bekliyorsa şimdi göster.
  if (kind !== 'updatepopup' && kind !== 'updatewait' && typeof maybeShowUpdatePopup === 'function') {
    setTimeout(() => { maybeShowUpdatePopup(); }, 260);
  }
}
function openModalShell(opts) {
  const cls = opts.cls ? ' ' + opts.cls : '';
  const html = '<div class="modal-backdrop" data-modal-backdrop>' +
    '<div class="modal' + cls + '" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><div style="min-width:0"><h2 class="modal-title">' + esc(opts.title) + '</h2>' +
        (opts.sub ? '<p class="modal-sub">' + opts.sub + '</p>' : '') + '</div>' +
        '<button class="modal-close" data-action="close-modal" title="Kapat">' + ic('x', 18) + '</button></div>' +
      '<div class="modal-body">' + opts.body + '</div>' +
      (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') +
    '</div></div>';
  openModal(html, opts.kind || 'generic');
}
function viewIs(v) { return S.view === v; }

/* ------------------------------------------------------------- ayar kaydet */
async function saveConfig(patch, okMsg) {
  try {
    const d = await api('/api/config', { body: patch });
    S.boot.config = d.config;
    applyTheme();
    updateAccountChip();
    if (okMsg) notify(okMsg, 'success', 1900);
    return true;
  } catch (e) { toast(e.message, 'error'); return false; }
}
function setRow(title, desc, control, vertical = false) {
  return '<div class="set-row' + (vertical ? ' vertical' : '') + '"><div class="set-row-info"><div class="set-row-title">' + title + '</div>' +
    (desc ? '<div class="set-row-desc">' + desc + '</div>' : '') + '</div>' +
    (control ? '<div class="set-row-ctl">' + control + '</div>' : '') + '</div>';
}
function toggleSwitch(change, key, checked, extra = '') {
  return '<label class="switch"><input type="checkbox" data-change="' + change + '" data-key="' + esc(key) + '" ' + extra + ' ' + (checked ? 'checked' : '') + '><span class="slider"></span></label>';
}
function fmtPlaytime(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  if (sec < 60) return sec + ' sn';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  if (h <= 0) return m + ' dk';
  return h + ' sa ' + m + ' dk';
}

/* ================================================================ AYARLAR */
function openSettings(section) {
  S.settingsSection = section || S.settingsSection || 'general';
  S.settingsQuery = '';
  renderSettingsModal();
  loadSettingsData();
}
function loadSettingsData() {
  refreshBoot(false).then(() => {
    if (S.modalKind === 'settings') updateSettingsContent();
  });
  if (S.settingsSection === 'storage') loadStorage();
  if (S.settingsSection === 'updates') loadUpdateCheck();
}
function settingsNavHtml() {
  const q = (S.settingsQuery || '').trim().toLowerCase();
  let html = '';
  for (const s of SETTINGS_SECTIONS) {
    if (q && !s[1].toLowerCase().includes(q) && !(s[3] || '').toLowerCase().includes(q)) continue;
    html += '<button class="set-nav-item ' + (S.settingsSection === s[0] ? 'active' : '') + '" data-action="settings-section" data-section="' + s[0] + '">' +
      ic(s[2], 18) + '<span class="lbl">' + esc(s[1]) + '</span></button>';
    if (s[0] === 'account') html += '<div class="set-sep"></div>';
    if (s[0] === 'privacy') html += '<div class="set-sep"></div>';
  }
  if (!html) html = '<div class="set-hint" style="padding:10px 12px">Arama ile eşleşen ayar yok.</div>';
  return html;
}
function renderSettingsModal() {
  const html = '<div class="modal-backdrop" data-modal-backdrop>' +
    '<div class="modal settings-modal" role="dialog" aria-modal="true">' +
      '<div class="set-head"><h2>Ayarlar</h2><button class="modal-close" data-action="close-modal" title="Kapat">' + ic('x', 18) + '</button></div>' +
      '<div class="set-body">' +
        '<aside class="set-side">' +
          '<div class="set-search">' + ic('search', 16) + '<input class="input" id="setSearch" data-input="settings-search" value="' + esc(S.settingsQuery || '') + '" placeholder="Ayar ara..." autocomplete="off" spellcheck="false"></div>' +
          '<nav class="set-nav" id="setNav">' + settingsNavHtml() + '</nav>' +
        '</aside>' +
        '<section class="set-content" id="setContent">' + settingsContentHtml() + '</section>' +
      '</div>' +
    '</div></div>';
  openModal(html, 'settings');
}
function updateSettingsContent() {
  if (S.modalKind !== 'settings') return;
  const el = document.getElementById('setContent');
  if (!el) return;
  const top = el.scrollTop;
  el.innerHTML = settingsContentHtml();
  el.scrollTop = top;
  const nav = document.getElementById('setNav');
  if (nav) nav.innerHTML = settingsNavHtml();
}
function settingsContentHtml() {
  const fn = {
    general: setGeneral, appearance: setAppearance, account: setAccount, updates: setUpdates, game: setGame,
    network: setNetwork, storage: setStorage, privacy: setPrivacy, ai: setAi, about: setAbout,
  }[S.settingsSection];
  return '<div class="set-section">' + (fn ? fn() : setGeneral()) + '</div>';
}

function setGeneral() {
  const cfg = S.boot.config || {};
  const opts = ['home', 'mods', 'servers', 'versions', 'downloads'].map((v) =>
    '<option value="' + v + '" ' + (cfg.start_view === v ? 'selected' : '') + '>' + START_VIEW_LABELS[v] + '</option>').join('');
  return '<div class="set-h">' + ic('settings', 20) + ' Genel</div>' +
    '<p class="set-hint">Başlatıcının açılış davranışı ve bildirim tercihleri.</p>' +
    '<div class="set-card">' +
      setRow('Başlangıç sekmesi', 'RuzgarMC açıldığında hangi sayfanın gösterileceğini seç.',
        '<select class="input" data-change="set-start-view">' + opts + '</select>') +
      setRow('Masaüstü bildirimleri', 'İndirme, mod kurulumu ve oyun açılışı için sağ altta küçük bildirim balonları göster.', toggleSwitch('set-toggle', 'notifications', cfg.notifications !== false)) +
      setRow('Otomatik güncelleme bildirimi', 'Başlatıcı açıldığında yeni sürüm var mı diye kontrol eder; varsa ekranın üstünde "Güncelle" düğmesi gösterir.', toggleSwitch('set-toggle', 'auto_update', cfg.auto_update !== false)) +
      setRow('Dil', 'Arayüz dili', '<span class="badge gray">Türkçe</span>') +
      setRow('Başlatıcı sürümü', 'Yüklü RuzgarMC sürümü', '<span class="badge accent">v' + esc(S.boot.version) + '</span>') +
    '</div>' +
    '<div class="set-card pad">' +
      '<div class="inline-form"><span class="muted" style="flex:1;min-width:200px;font-size:12.5px">Oyuncu adını, RAM miktarını ve diğer oyun ayarlarını değiştirmek için soldaki kategorileri kullan.</span>' +
      '<button class="btn soft sm" data-action="settings-section" data-section="account">' + ic('user', 14) + ' Hesap</button>' +
      '<button class="btn ghost sm" data-action="settings-section" data-section="game">' + ic('gamepad', 14) + ' Oyun</button></div>' +
    '</div>';
}

function setAppearance() {
  const cfg = S.boot.config || {};
  const themes = S.boot.themes || ['cyan', 'purple', 'pink', 'green', 'orange'];
  const sw = themes.map((t) =>
    '<button class="swatch sw-' + esc(t) + ' ' + (cfg.theme === t ? 'active' : '') + '" data-action="set-theme" data-theme="' + esc(t) + '" title="' + esc(THEME_LABELS[t] || t) + '">' +
    (cfg.theme === t ? '<span class="sw-check">' + ic('check', 20) + '</span>' : '') + '</button>').join('');
  return '<div class="set-h">' + ic('palette', 20) + ' Görünüm</div>' +
    '<p class="set-hint">Vurgu rengini ve arka plan efektlerini kişiselleştir. Değişiklikler anında uygulanır.</p>' +
    '<div class="set-card">' +
      setRow('Vurgu rengi', 'Butonlar, aktif sekmeler ve neon parıltılar bu rengi kullanır.',
        '<div class="swatches">' + sw + '</div>') +
      setRow('Arka plan yıldızları', 'Koyu mor gökyüzünde hafifçe parıldayan yıldızlar.', toggleSwitch('set-toggle', 'particles', cfg.particles !== false)) +
    '</div>' +
    '<div class="set-card pad">' +
      '<div class="set-row-title" style="margin-bottom:6px">Canlı önizleme</div>' +
      '<div class="inline-form"><span class="badge accent">' + esc(THEME_LABELS[cfg.theme] || cfg.theme || 'cyan') + '</span>' +
      '<button class="btn primary sm" data-action="noop">' + ic('play', 13) + ' Oyna</button>' +
      '<button class="btn soft sm" data-action="noop">' + ic('puzzle', 13) + ' Mod bul</button>' +
      '<span class="muted" style="font-size:12px">Tema seçimi anında uygulanır ve kaydedilir.</span></div>' +
    '</div>';
}

/* 64×64 / 64×32 skin dokusundan ön görünüm çizer (harici kütüphane yok, canvas). */
function drawSkinPreview(canvas, img) {
  if (!canvas || !img) return false;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
  if (W !== 64 && W !== 128) return false;
  const k = W / 64;                 // 128×128 HD skinleri de destekle
  const legacy = H / k < 64;
  const scale = 6;
  canvas.width = 16 * scale; canvas.height = 32 * scale;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const maxY = legacy ? 32 : 64;
  const rect = (sx, sy, sw, sh, dx, dy, dw, dh) => {
    if (sx + sw > 64 || sy + sh > maxY) return;
    try { ctx.drawImage(img, sx * k, sy * k, sw * k, sh * k, dx * scale, dy * scale, dw * scale, dh * scale); }
    catch (e) { /* sınır dışı */ }
  };
  const flip = (sx, sy, sw, sh, dx, dy) => {
    if (sx + sw > 64 || sy + sh > maxY) return;
    ctx.save();
    ctx.translate((dx + sw) * scale, dy * scale);
    ctx.scale(-1, 1);
    try { ctx.drawImage(img, sx * k, sy * k, sw * k, sh * k, 0, 0, sw * scale, sh * scale); }
    catch (e) { /* yoksay */ }
    ctx.restore();
  };
  // Taban katman: baş, gövde, sağ/sol kol, sağ/sol bacak (ön yüzler)
  rect(8, 8, 8, 8, 4, 0, 8, 8);
  rect(20, 20, 8, 12, 4, 8, 8, 12);
  rect(44, 20, 4, 12, 0, 8, 4, 12);
  rect(4, 20, 4, 12, 4, 20, 4, 12);
  if (legacy) {
    flip(44, 20, 4, 12, 12, 8);
    flip(4, 20, 4, 12, 8, 20);
  } else {
    rect(36, 52, 4, 12, 12, 8, 4, 12);
    rect(20, 52, 4, 12, 8, 20, 4, 12);
  }
  // İkinci (şapka / ceket / kol ve bacak süsleri) katman
  rect(40, 8, 8, 8, 4, 0, 8, 8);
  rect(20, 36, 8, 12, 4, 8, 8, 12);
  rect(44, 36, 4, 12, 0, 8, 4, 12);
  if (legacy) {
    flip(44, 36, 4, 12, 12, 8);
  } else {
    rect(52, 52, 4, 12, 12, 8, 4, 12);
  }
  rect(4, 36, 4, 12, 4, 20, 4, 12);
  if (legacy) {
    flip(4, 36, 4, 12, 8, 20);
  } else {
    rect(4, 52, 4, 12, 8, 20, 4, 12);
  }
  return true;
}

let skinPreviewToken = 0;
function initSkinPreview() {
  if (S.modalKind !== 'settings' || S.settingsSection !== 'account') return;
  const canvas = document.getElementById('skinCanvas');
  const empty = document.getElementById('skinEmpty');
  const skin = (S.boot && S.boot.skin) || {};
  if (!canvas) return;
  const token = ++skinPreviewToken;
  if (!skin.exists || !skin.url) {
    const ctx = canvas.getContext('2d'); if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.classList.add('hidden');
    if (empty) empty.classList.remove('hidden');
    return;
  }
  const img = new Image();
  img.onload = () => {
    if (token !== skinPreviewToken) return;
    const ok = drawSkinPreview(canvas, img);
    canvas.classList.toggle('hidden', !ok);
    if (empty) empty.classList.toggle('hidden', ok);
  };
  img.onerror = () => {
    if (token !== skinPreviewToken) return;
    canvas.classList.add('hidden');
    if (empty) empty.classList.remove('hidden');
  };
  img.src = skin.url + (skin.url.includes('?') ? '&' : '?') + 'v=' + Date.now();
}

function setAccount() {
  const cfg = S.boot.config || {};
  const auth = authState();
  const nick = auth.username || cfg.nick || 'Oyuncu';
  const skin = S.boot.skin || { exists: false, url: '' };
  const busy = !!S.skinUploading;
  const exists = !!skin.exists;
  const loggedIn = !!auth.authenticated;
  const created = auth.created_at ? fmtDate(auth.created_at) : '';
  setTimeout(initSkinPreview, 0);
  const head = loggedIn
    ? '<div class="set-card pad">' +
        '<div class="acct-box"><div class="avatar-big" id="setAcctAvatar">' + esc(initials(nick)) + '</div>' +
          '<div class="ab-info"><div class="ab-name" id="setAcctName">' + esc(nick) + '</div>' +
          '<div class="ab-sub">RuzgarMC hesabı · <span class="badge green" style="vertical-align:middle">' + ic('check', 11) + ' Giriş yapıldı</span>' + (created ? ' · ' + esc(created) + ' tarihinde oluşturuldu' : '') + '</div></div>' +
          '<button class="btn ghost sm" data-action="auth-logout">' + ic('logout', 14) + ' Çıkış Yap</button></div>' +
        '<div class="field" style="margin-top:14px"><label>Oyuncu adı (nick)</label>' +
          '<div class="inline-form"><input class="input" id="setNickInput" value="' + esc(nick) + '" readonly disabled>' +
          '<span class="badge accent">Hesaba bağlı</span></div>' +
          '<div class="hint">Oyuncu adın hesabından gelir; oyun içinde ve sunucularda bu adla görünürsün. Başka bir adla oynamak için çıkış yapıp o isimle kayıt ol ya da giriş yap.</div></div>' +
      '</div>'
    : '<div class="set-card pad">' +
        '<div class="acct-box"><div class="avatar-big">' + ic('user', 24) + '</div>' +
          '<div class="ab-info"><div class="ab-name">Giriş yapılmadı</div>' +
          '<div class="ab-sub">Devam etmek için bir kullanıcı adıyla giriş yap ya da kayıt ol.</div></div>' +
          '<button class="btn primary sm" data-action="auth-show">' + ic('login', 14) + ' Giriş / Kayıt</button></div>' +
      '</div>';
  return '<div class="set-h">' + ic('user', 20) + ' Hesap</div>' +
    '<p class="set-hint">RuzgarMC hesabı yalnızca bir kullanıcı adından oluşur; şifre yoktur. Hesaplar bu bilgisayarda saklanır ve bir isim burada ikinci kez alınamaz. Orijinal Microsoft hesabı girişi henüz yoktur.</p>' +
    head +
    '<div class="set-card pad skin-card">' +
      '<div class="set-row-title" style="margin-bottom:10px">' + ic('image', 16) + ' Karakter skini</div>' +
      '<div class="skin-box">' +
        '<div class="skin-stage" title="Skin ön görünümü">' +
          '<canvas id="skinCanvas" class="' + (exists ? '' : 'hidden') + '" width="96" height="192" aria-label="Skin önizleme"></canvas>' +
          '<div id="skinEmpty" class="skin-empty' + (exists ? ' hidden' : '') + '">' + ic('user', 34) + '<span>Skin yok</span></div>' +
        '</div>' +
        '<div class="skin-info">' +
          '<div class="skin-status">' + (exists
            ? '<span class="badge green">' + ic('check', 11) + ' Özel skin yüklü</span> <span class="mono muted" style="font-size:12px">skins/' + esc(skin.nick || nick) + '.png</span>'
            : '<span class="badge gray">Henüz skin yüklenmedi</span>') + '</div>' +
          '<p class="skin-desc">Klasik <b>64×64</b> (veya eski <b>64×32</b>) Minecraft skin PNG\'si seç. Yüklü bir skini değiştirmek için yeni dosyayı seçmen yeterli; kaldırana kadar saklanır.</p>' +
          '<div class="link-row">' +
            '<input type="file" id="skinFileInput" class="hidden" accept="image/png,.png" data-change="skin-file">' +
            '<button class="btn primary sm" data-action="skin-pick" ' + (busy ? 'disabled' : '') + '>' +
              (busy ? '<span class="spinner"></span> Yükleniyor...' : ic('upload', 14) + ' ' + (exists ? 'Skini değiştir' : 'Skin yükle')) + '</button>' +
            (exists ? '<button class="btn ghost sm" data-action="skin-remove" ' + (busy ? 'disabled' : '') + '>' + ic('trash', 14) + ' Skini kaldır</button>' : '') +
            '<button class="btn ghost sm" data-action="open-folder" data-target="skins">' + ic('folder', 14) + ' Skin klasörü</button>' +
          '</div>' +
          '<div class="skin-note">' + ic('info', 14) + '<span><b>Nasıl görünür?</b> Skin, <b>modlu</b> örneklerde (Fabric / Forge / Quilt / NeoForge) CustomSkinLoader modu ile gösterilir; mod eksikse ilk oyunda arka planda otomatik indirilir (internet gerekir). ' +
            '<b>Vanilla</b> örneklerde özel skin çizilemez; oyun varsayılan görünümü kullanır. Sunucudaki diğer oyuncuların skinini görmesi için sunucunun da skin desteklemesi gerekir (ör. SkinRestorer eklentisi).</span></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="set-card pad">' +
      '<div class="set-row-title" style="margin-bottom:5px">Hesap ve çevrimdışı oyun ne demek?</div>' +
      '<div class="set-row-desc">RuzgarMC hesabı başlatıcıya giriş içindir; oyun çevrimdışı (offline) modda başlatılır ve premium doğrulaması yapılmaz. Bu sayede kendi sunucuna (online-mode=false) veya çevrimdışı sunuculara rahatça bağlanabilirsin. Oyuncu adın hesabından gelir; hesap değiştirdiğinde oyun içi görünen adın da bir sonraki açılışta değişir ve skin dosyası yeni ada taşınır.</div>' +
    '</div>';
}

function setUpdates() {
  const cfg = S.boot.config || {};
  const u = S.updateInfo;
  let res = '';
  if (S.updateLoading && !u) {
    res = '<div class="loading-block" style="padding:16px"><span class="spinner"></span> Güncellemeler kontrol ediliyor...</div>';
  } else if (u) {
    if (!u.configured) {
      res = noticeHtml('info', esc(u.message || 'GitHub deposu ayarlı değil.'));
    } else if (u.error) {
      res = noticeHtml('danger', 'Güncelleme kontrol edilemedi: ' + esc(u.error));
    } else if (u.update_available) {
      const inst = u.installer;
      const port = u.portable;
      const sizeTxt = inst && inst.size ? ' (' + (inst.size / 1048576).toFixed(1).replace('.', ',') + ' MB)' : '';
      const job = S.updateJobId ? S.jobs.find((j) => j.id === S.updateJobId) : null;
      let action;
      if (job && (job.status === 'queued' || job.status === 'running')) {
        action = '<span class="muted" style="font-size:12.5px">' + ic('download', 14) + ' Güncelleme indiriliyor...</span>';
      } else if (job && job.status === 'done') {
        action = '<button class="btn primary sm" data-action="update-install">' + ic('refresh', 14) + ' Kur ve yeniden başlat</button>';
      } else {
        action = '<button class="btn primary sm" data-action="update-start">' + ic('download', 14) + ' Güncelle' + esc(sizeTxt) + '</button>';
      }
      res = noticeHtml('info', '<b>Yeni sürüm mevcut: v' + esc(u.latest) + '</b> (sen: v' + esc(u.current) + '). Tek tuşla indirip kurabilirsin.' +
        (inst ? '<div style="margin-top:4px;font-size:12px" class="muted">Windows kurulum paketi: ' + esc(inst.name) + esc(sizeTxt) + '</div>' : '') +
        (port ? '<div style="margin-top:2px;font-size:12px" class="muted">Taşınabilir zip: ' + esc(port.name) + ' (' + (port.size / 1048576).toFixed(1).replace('.', ',') + ' MB)</div>' : ''),
        action + '<a class="btn ghost sm" href="' + esc(u.url || (cfg.repo_url + '/releases')) + '" target="_blank" rel="noopener">' + ic('external', 13) + ' Releases</a>');
    } else {
      res = noticeHtml('info', '<b>Güncelsin!</b> En son sürümü kullanıyorsun (v' + esc(u.current) + ').' +
        (u.latest ? ' En son yayın: v' + esc(u.latest) + '.' : ''));
    }
  }
  return '<div class="set-h">' + ic('refresh', 20) + ' Güncellemeler</div>' +
    '<p class="set-hint">RuzgarMC yeni sürümleri GitHub Releases üzerinden bulur. Depo adresi boşsa varsayılan RuzgarMC deposu kullanılır; kendi çatalını yayınlıyorsan adresini buraya yazabilirsin.</p>' +
    '<div class="set-card">' +
      setRow('Yüklü sürüm', 'Şu anda çalışan başlatıcı sürümü', '<span class="badge accent">v' + esc(S.boot.version) + '</span>') +
      setRow('GitHub deposu', 'Depo adresi (boş = varsayılan RuzgarMC deposu). Yeni bir sürüm etiketi (tag) yayınlandığında güncelleme buradan kontrol edilir.',
        '<div class="inline-form"><input class="input" id="setRepoInput" value="' + esc(cfg.repo_url || '') + '" placeholder="https://github.com/kullanici/ruzgarmc" autocomplete="off" spellcheck="false">' +
        '<button class="btn soft" data-action="save-repo">' + ic('check', 15) + ' Kaydet</button>' +
        '<button class="btn primary" data-action="update-check">' + ic('refresh', 15) + ' Kontrol et</button></div>', true) +
    '</div>' +
    '<div id="updateResult">' + res + '</div>' +
    '<div class="set-card pad">' +
      '<div class="set-row-title" style="margin-bottom:5px">Nasıl yayınlanır?</div>' +
      '<div class="set-row-desc">Projeyi GitHub\'a yükledikten sonra <span class="mono">v2.0.0</span> gibi bir etiket (tag) oluşturup gönder. <span class="mono">.github/workflows/release.yml</span> otomatik olarak Windows kurulum paketini (zip) Releases sayfasına ekler. Ayrıntılı adımlar README dosyasında.</div>' +
    '</div>';
}

function setGame() {
  const cfg = S.boot.config || {};
  const sys = S.boot.system || {};
  const ramVals = S.boot.ram_values || ['1G', '2G', '3G', '4G', '6G', '8G', '12G', '16G'];
  const ramPills = ramVals.map((r) =>
    '<button class="pill-btn ' + (cfg.ram === r ? 'active' : '') + '" data-action="set-ram" data-ram="' + esc(r) + '">' + esc(r) + '</button>').join('');
  const res = cfg.resolution || { width: 0, height: 0 };
  const presetPills = '<button class="pill-btn ' + (!res.width && !res.height ? 'active' : '') + '" data-action="set-res-preset" data-w="0" data-h="0">Pencere (varsayılan)</button>' +
    RES_PRESETS.map((p) => '<button class="pill-btn ' + (res.width === p[0] && res.height === p[1] ? 'active' : '') + '" data-action="set-res-preset" data-w="' + p[0] + '" data-h="' + p[1] + '">' + p[0] + '×' + p[1] + '</button>').join('');
  const javaLine = sys.java
    ? 'Sistemde bulundu: <b>Java ' + sys.java.major + '</b> · <span class="mono">' + esc(sys.java.path) + '</span>'
    : 'Sistemde uygun Java bulunamadıysa Mojang\'ın resmi çalışma zamanı otomatik indirilir.';
  const runtimes = (sys.runtimes || []).length
    ? (sys.runtimes || []).map((r) => '<span class="badge green">' + esc(r) + '</span>').join(' ')
    : '<span class="muted">Henüz indirilmedi</span>';
  return '<div class="set-h">' + ic('gamepad', 20) + ' Oyun</div>' +
    '<p class="set-hint">Oyunun nasıl başlatılacağını belirle. Bu ayarlar tüm örneklere uygulanır.</p>' +
    '<div class="set-card">' +
      setRow('Bellek (RAM)', 'Minecraft\'in kullanabileceği en fazla bellek. 4 GB ve üzeri modlu oyunlar için önerilir.',
        '<div class="pill-group">' + ramPills + '</div>') +
      setRow('Pencere çözünürlüğü', 'Oyun penceresinin açılacağı boyut. Varsayılan (0×0), pencereyi ekran boyutuna göre ayarlar.',
        '<div style="display:flex;flex-direction:column;gap:9px;align-items:flex-start;width:100%"><div class="pill-group">' + presetPills + '</div>' +
        '<div class="inline-form" style="width:100%"><input class="input sm" id="setResW" type="number" min="0" max="10000" style="width:96px;flex:none" value="' + (res.width || 0) + '" title="Genişlik"> <span class="muted">×</span> ' +
        '<input class="input sm" id="setResH" type="number" min="0" max="10000" style="width:96px;flex:none" value="' + (res.height || 0) + '" title="Yükseklik"> ' +
        '<button class="btn soft sm" data-action="save-resolution">' + ic('check', 14) + ' Kaydet</button></div></div>', true) +
      setRow('Java yolu', 'Boş bırakılırsa sistemdeki Java otomatik bulunur; yoksa uygun Java sürümü indirilir.<div style="margin-top:5px">' + javaLine + '</div>',
        '<div class="inline-form"><input class="input" id="setJavaPath" value="' + esc(cfg.java_path || '') + '" placeholder="Otomatik (sistemde aranır)" autocomplete="off" spellcheck="false">' +
        '<button class="btn soft" data-action="save-java">' + ic('check', 15) + ' Kaydet</button>' +
        '<button class="btn ghost" data-action="clear-java">Temizle</button></div>', true) +
    '</div>' +
    '<div class="set-card">' +
      setRow('İndirilen Java çalışma zamanları', 'Her Minecraft sürümü için gereken Java, oyun klasöründeki <span class="mono">runtimes/</span> altında saklanır.', '<div style="max-width:340px">' + runtimes + '</div>') +
      setRow('Oyun klasörü', '<span class="mono">' + esc(sys.game_dir || '') + '</span>',
        '<button class="btn ghost sm" data-action="open-folder" data-target="game">' + ic('folder', 14) + ' Aç</button>') +
    '</div>';
}

function setNetwork() {
  const cfg = S.boot.config || {};
  const workers = Number(cfg.download_workers || 8);
  const pills = WORKER_OPTIONS.map((w) =>
    '<button class="pill-btn ' + (workers === w ? 'active' : '') + '" data-action="set-workers" data-val="' + w + '">' + w + '</button>').join('');
  return '<div class="set-h">' + ic('globe', 20) + ' Ağ</div>' +
    '<p class="set-hint">İndirme bağlantıları ve kullanılan resmi servisler.</p>' +
    '<div class="set-card">' +
      setRow('Eşzamanlı indirme sayısı', 'Aynı anda kaç dosyanın indirileceği. Yavaş veya kararsız bağlantılarda düşürmek daha güvenilir olabilir. (1–24)',
        '<div class="pill-group">' + pills + '</div>') +
      setRow('İndirme güvenilirliği', 'İndirilen her dosya SHA-1 ile doğrulanır; yarım kalan indirmeler kaldığı yerden devam eder.', '<span class="badge green">' + ic('shield', 11) + ' Doğrulamalı</span>') +
    '</div>' +
    '<div class="set-card pad">' +
      '<div class="set-row-title" style="margin-bottom:8px">Bağlantı noktaları</div>' +
      '<div class="kv"><span class="k">Oyun dosyaları & Java</span><span class="v mono">piston-meta.mojang.com · resources.download.minecraft.net</span></div>' +
      '<div class="kv"><span class="k">İçerik (Modrinth)</span><span class="v mono">api.modrinth.com · cdn.modrinth.com</span></div>' +
      '<div class="kv"><span class="k">Fabric / Quilt</span><span class="v mono">meta.fabricmc.net · meta.quiltmc.org</span></div>' +
      '<div class="kv"><span class="k">Forge / NeoForge</span><span class="v mono">files.minecraftforge.net · maven.neoforged.net</span></div>' +
      '<div class="kv"><span class="k">Yerel sunucu</span><span class="v mono">fill.papermc.io · meta.fabricmc.net · maven.minecraftforge.net</span></div>' +
      '<div class="kv"><span class="k">Skin (CustomSkinLoader)</span><span class="v mono">github.com · raw.githubusercontent.com</span></div>' +
    '</div>';
}

function setStorage() {
  const cfg = S.boot.config || {};
  const st = S.storage || S.boot.storage;
  const limit = Number(cfg.cache_limit_gb != null ? cfg.cache_limit_gb : 100);
  const limitPills = CACHE_LIMITS.map((p) =>
    '<button class="pill-btn ' + (limit === p[0] ? 'active' : '') + '" data-action="set-cache-limit" data-val="' + p[0] + '">' + p[1] + '</button>').join('');
  let body = '';
  if (!st) {
    body = '<div class="loading-block"><span class="spinner"></span> Depolama bilgileri hesaplanıyor...</div>';
  } else {
    const parts = st.parts || {};
    const runtimes = st.runtimes || [];
    const rtHtml = runtimes.length
      ? runtimes.map((r) => '<span class="badge green">' + esc(r.component) + ' · ' + fmtBytes(r.size) + '</span>').join(' ')
      : '<span class="muted" style="font-size:12px">Henüz indirilmedi</span>';
    body =
      '<div class="storage-item"><div class="job-ic">' + ic('database', 18) + '</div>' +
        '<div class="si-info"><div class="si-title">Önbellek</div><div class="si-size">' + fmtBytes(st.cache) + '</div>' +
        '<div class="si-desc">Sürüm bildirimleri ve yükleyici dosyaları burada tutulur. Silmek oyun dosyalarına zarar vermez.</div></div>' +
        '<div class="si-actions"><button class="btn ghost sm" data-action="open-folder" data-target="cache">' + ic('folder', 14) + ' Aç</button>' +
        '<button class="btn sm" data-action="storage-clear" data-target="cache">' + ic('trash', 14) + ' Tümünü temizle</button></div></div>' +
      '<div class="storage-cap-title">Önbellek sınırı</div>' +
      '<p class="storage-cap-desc">Önbellek bu boyuta ulaştığında eski yükleyici dosyaları otomatik olarak temizlenir.</p>' +
      '<div class="pill-group">' + limitPills + '</div>' +
      '<div style="height:14px"></div>' +
      '<div class="storage-item"><div class="job-ic">' + ic('package', 18) + '</div>' +
        '<div class="si-info"><div class="si-title">Yerel kütüphaneler (natives)</div><div class="si-size">' + fmtBytes(st.natives) + '</div>' +
        '<div class="si-desc">Oyun çalışırken sürüm klasörlerine çıkarılan yerel kütüphaneler. Oyun kapalıyken güvenle temizlenebilir; gerektiğinde yeniden çıkarılır.</div></div>' +
        '<div class="si-actions"><button class="btn sm" data-action="storage-clear" data-target="natives">' + ic('trash', 14) + ' Temizle</button></div></div>' +
      '<div class="storage-item"><div class="job-ic">' + ic('terminal', 18) + '</div>' +
        '<div class="si-info"><div class="si-title">Günlükler ve çökme raporları</div><div class="si-size">' + fmtBytes(st.logs) + '</div>' +
        '<div class="si-desc">Başlatıcı ve oyun günlükleri. Sorun ayıklamadıktan sonra temizleyebilirsin.</div></div>' +
        '<div class="si-actions"><button class="btn sm" data-action="storage-clear" data-target="logs">' + ic('trash', 14) + ' Temizle</button></div></div>' +
      '<div class="storage-item"><div class="job-ic">' + ic('zap', 18) + '</div>' +
        '<div class="si-info"><div class="si-title">Java çalışma zamanları</div><div class="si-size">' + fmtBytes(parts.runtimes || 0) + '</div>' +
        '<div class="si-desc">' + rtHtml + '</div></div></div>' +
      '<div class="storage-cap-title" style="margin-top:14px">Oyun klasörü kullanımı</div>' +
      '<p class="storage-cap-desc">Toplam <b>' + fmtBytes(st.total) + '</b> · <span class="mono">' + esc(st.game_dir || S.boot.system.game_dir || '') + '</span></p>' +
      storageSegHtml(st) + storageLegendHtml(st);
  }
  return '<div class="set-h">' + ic('database', 20) + ' Depolama</div>' +
    '<p class="set-hint">İndirilen dosyaların boyutunu gör ve gereksiz verileri temizleyerek diskte yer aç.</p>' +
    body +
    '<div class="link-row"><button class="btn ghost sm" data-action="storage-refresh">' + ic('refresh', 14) + ' Yenile</button>' +
    '<button class="btn ghost sm" data-action="open-folder" data-target="game">' + ic('folder', 14) + ' Oyun klasörünü aç</button>' +
    '<span class="muted" style="font-size:12px">Aktif indirme veya oyun açıkken temizlik yapılamaz.</span></div>';
}

function setPrivacy() {
  const sys = S.boot.system || {};
  return '<div class="set-h">' + ic('shield', 20) + ' Gizlilik ve Veriler</div>' +
    '<p class="set-hint">RuzgarMC hiçbir telemetri, reklam veya takip verisi toplamaz. Tüm ayarların ve oyun dosyaların bu bilgisayarda kalır.</p>' +
    '<div class="set-card">' +
      setRow('Telemetri', 'Hiçbir kullanım verisi hiçbir sunucuya gönderilmez.', '<span class="badge green">' + ic('check', 11) + ' Kapalı</span>') +
      setRow('İnternet erişimi', 'Yalnızca Mojang, Modrinth, Fabric, Quilt, Forge, NeoForge, PaperMC ve CustomSkinLoader (GitHub) sunucularına; sen bir şey indirdiğinde, yüklediğinde veya başlattığında bağlanılır.') +
      setRow('Yapılandırma dosyası', '<span class="mono">' + esc((sys.game_dir || '') + '\\config.json') + '</span>',
        '<button class="btn ghost sm" data-action="copy-diagnostics">' + ic('copy', 14) + ' Tanılama bilgilerini kopyala</button>') +
      setRow('Oyun klasörü', '<span class="mono">' + esc(sys.game_dir || '') + '</span>',
        '<button class="btn ghost sm" data-action="open-folder" data-target="game">' + ic('folder', 14) + ' Aç</button>') +
    '</div>' +
    '<div class="set-card pad" style="padding:14px 16px">' +
      '<div class="notice">' + '<span class="n-ic">' + ic('info', 18) + '</span><span class="grow">Tanılama bilgileri; sürüm, işletim sistemi, Java, RAM ve ayar özetini içerir. Bir hata bildirirken bunu paylaşman yeterlidir; oyuncu adın ve dosya yolların dışında kişisel bilgi içermez.</span></div>' +
    '</div>';
}

function setAi() {
  const cfg = S.boot.config || {};
  return '<div class="set-h">' + ic('sparkles', 20) + ' Yapay Zekâ</div>' +
    '<p class="set-hint">RuzgarMC\'nin akıllı önerileri cihazında çalışır; harici bir yapay zekâ servisine veri gönderilmez.</p>' +
    '<div class="set-card">' +
      setRow('Akıllı mod önerileri', 'Seçili örneğin Minecraft sürümüne ve yükleyicisine uygun, en çok indirilen modları İçerik sayfasındaki Modlar sekmesinin üstünde önerir.', toggleSwitch('set-toggle', 'ai_suggestions', cfg.ai_suggestions !== false)) +
    '</div>' +
    '<div class="set-card pad">' +
      '<div class="set-row-title" style="margin-bottom:8px">Öneriler nasıl çalışır?</div>' +
      '<div class="set-row-desc" style="margin-bottom:8px">Modrinth\'in herkese açık popülerlik sıralaması kullanılır; öneriler örneğinin sürümü ve yükleyicisiyle süzülür. Zaten kurulu olan modlar listede gösterilmez.</div>' +
      '<div class="link-row"><span class="badge accent">Ücretsiz</span><span class="badge accent">Çevrimdışı çalışır</span><span class="badge accent">Veri toplamaz</span></div>' +
    '</div>';
}

function setAbout() {
  const repo = (S.boot.config && S.boot.config.repo_url) || '';
  return '<div class="set-h">' + ic('info', 20) + ' Hakkında</div>' +
    '<div class="set-card pad"><div class="about-card">' +
      '<div class="about-logo">R</div><h3>RuzgarMC Launcher</h3>' +
      '<p>Kendi sunucun ve bilgisayarın için tasarlanmış modern Minecraft başlatıcısı. Tüm sürümler, Fabric / Forge / Quilt / NeoForge yükleyicileri, Modrinth üzerinden mod / mod paketi / kaynak paketi / shader / veri paketi / eklenti kurulumu, karakter skini değiştirme, kendi yerel sunucunu barındırma (Vanilla, Paper, Fabric, Forge) ve otomatik Java indirme tek yerde.</p>' +
      '<div class="about-links">' +
        '<span class="badge accent">Sürüm v' + esc(S.boot.version) + '</span><span class="badge gray">Python + Web</span><span class="badge gray">MIT Lisansı</span>' +
      '</div>' +
      '<div class="about-links">' +
        (repo ? '<a class="btn soft sm" href="' + esc(repo) + '" target="_blank" rel="noopener">' + ic('link', 14) + ' GitHub deposu</a>' : '<a class="btn ghost sm" href="https://github.com" target="_blank" rel="noopener">' + ic('link', 14) + ' GitHub</a>') +
        '<button class="btn ghost sm" data-action="settings-section" data-section="updates">' + ic('refresh', 14) + ' Güncellemeleri kontrol et</button>' +
      '</div>' +
    '</div></div>' +
    '<div class="set-card pad">' +
      '<div class="set-row-title" style="margin-bottom:5px">Teşekkürler</div>' +
      '<div class="set-row-desc">Oyun dosyaları Mojang\'ın resmi sunucularından, modlar Modrinth\'ten, yükleyiciler Fabric / QuiltMC / Forge / NeoForged ekiplerinin resmi kaynaklarından indirilir. Minecraft, Mojang Studios\'un ticari markasıdır. Bu proje Mojang veya Microsoft ile bağlantılı değildir.</div>' +
    '</div>';
}

/* ======================================================= ÖRNEK OLUŞTURMA */
/* Tüm resmi Minecraft sürümlerini (kararlı / snapshot / eski) gruplu bir <select> olarak döndürür. */
function versionSelectHtml(selected, extraAttrs = '') {
  const list = S.versions || [];
  const sel = String(selected || '');
  if (!list.length) {
    const label = S.versionsLoading ? 'Sürüm listesi yükleniyor...' : 'Sürüm listesi yüklenemedi';
    return '<select class="input" ' + extraAttrs + ' disabled><option value="' + esc(sel) + '">' + esc(sel || label) + '</option></select>';
  }
  const groups = [
    ['release', 'Kararlı sürümler'],
    ['snapshot', 'Snapshot (deneysel)'],
    ['old', 'Eski Beta / Alpha'],
  ];
  const groupOf = (t) => (t === 'release' ? 'release' : t === 'snapshot' ? 'snapshot' : 'old');
  let html = '';
  if (sel && !list.some((v) => v.id === sel)) {
    html += '<option value="' + esc(sel) + '" selected>' + esc(sel) + ' (mevcut)</option>';
  }
  for (const [key, label] of groups) {
    const items = list.filter((v) => groupOf(v.type) === key);
    if (!items.length) continue;
    const grpLabel = label + ' · ' + items.length;
    const opts = items.map((v) => '<option value="' + esc(v.id) + '"' + (v.id === sel ? ' selected' : '') + '>' +
      esc(v.id) + (v.installed ? ' · indirildi' : '') + '</option>').join('');
    html += '<optgroup label="' + esc(grpLabel) + '">' + opts + '</optgroup>';
  }
  return '<select class="input" ' + extraAttrs + '>' + html + '</select>';
}
function versionCountLabel() {
  const n = (S.versions || []).length;
  return n ? 'tümü · ' + n + ' sürüm' : 'tüm resmi sürümler';
}
function versionMetaText(vid) {
  const v = (S.versions || []).find((x) => x.id === vid);
  if (!v) return '';
  return 'Tür: ' + versionTypeLabel(v.type) + ' · Yayın: ' + fmtDate(v.releaseTime) +
    (v.installed ? ' · zaten indirilmiş' : ' · ilk oyunda otomatik indirilir');
}
function defaultInstName(loader, version) {
  const info = LOADER_INFO[loader] || LOADER_INFO.vanilla;
  return (info.name + ' ' + (version || '')).trim().slice(0, 28);
}
function openCreateInstance(opts = {}) {
  const latest = (S.boot.latest && S.boot.latest.release) || (S.latest && S.latest.release) || '';
  const version = opts.version || latest || (S.versions && S.versions[0] && S.versions[0].id) || '';
  const loader = LOADER_INFO[opts.loader] ? opts.loader : 'fabric';
  const f = {
    name: opts.name || defaultInstName(loader, version), nameTouched: !!opts.name,
    version, loader, loaderVersion: '',
    loaderVersions: [], loadingLoaders: false, loaderError: null,
    error: null, submitting: false,
  };
  S.createForm = f;
  S.modalKind = 'create';
  renderCreateModal();
  if (!(S.versions && S.versions.length)) {
    ensureVersions().then(() => {
      if (S.modalKind === 'create' && S.createForm === f) renderCreateModal();
    }).catch(() => {
      if (S.modalKind === 'create' && S.createForm === f) renderCreateModal();
    });
  }
  loadCreateLoaderVersions();
}
function validateCreateVersionHint() {
  const el = document.getElementById('ciVerHint');
  const f = S.createForm;
  if (!el || !f) return;
  const list = S.versions || [];
  const v = (f.version || '').trim();
  if (!list.length) { el.innerHTML = S.versionsError ? 'Sürüm listesi alınamadı: ' + esc(S.versionsError) : 'Sürüm listesi yükleniyor...'; el.style.color = ''; return; }
  const found = list.find((x) => x.id === v);
  if (!found) { el.innerHTML = 'Resmi listede bir sürüm seç.'; el.style.color = 'var(--warn)'; return; }
  el.innerHTML = versionMetaText(v);
  el.style.color = '';
}
async function loadCreateLoaderVersions() {
  const f = S.createForm;
  if (!f) return;
  f.loaderVersions = []; f.loaderVersion = ''; f.loaderError = null;
  if (f.loader === 'vanilla') { f.loadingLoaders = false; renderCreateModal(); return; }
  const mc = (f.version || '').trim();
  if (!mc) { f.loadingLoaders = false; renderCreateModal(); return; }
  f.loadingLoaders = true;
  renderCreateModal();
  const reqKey = f.loader + '|' + mc;
  try {
    const d = await api('/api/loaders?mc=' + encodeURIComponent(mc) + '&loader=' + encodeURIComponent(f.loader));
    if (S.createForm !== f || (f.loader + '|' + f.version.trim()) !== reqKey) return;
    f.loaderVersions = d.versions || [];
    const stable = f.loaderVersions.find((v) => v.stable) || f.loaderVersions[0];
    f.loaderVersion = stable ? stable.version : '';
    f.loadingLoaders = false;
    if (!f.loaderVersions.length) f.loaderError = 'Bu sürüm için ' + (LOADER_INFO[f.loader] || {}).name + ' sürümü bulunamadı. Farklı bir Minecraft sürümü veya yükleyici dene.';
  } catch (e) {
    if (S.createForm !== f) return;
    f.loadingLoaders = false;
    f.loaderError = e.message;
  }
  renderCreateModal();
}
function createModalHtml() {
  const f = S.createForm;
  const latest = (S.boot.latest && S.boot.latest.release) || '';
  const loaders = ['fabric', 'forge', 'neoforge', 'quilt', 'vanilla'];
  const loaderBtns = loaders.map((l) => {
    const info = LOADER_INFO[l];
    return '<button class="loader-opt ' + (f.loader === l ? 'active' : '') + '" data-action="ci-loader" data-loader="' + l + '">' +
      '<span class="lo-ic">' + ic(info.ic, 18) + '</span><span class="lo-name">' + esc(info.name) + '</span><span class="lo-sub">' + esc(info.sub) + '</span></button>';
  }).join('');
  let lvField = '';
  if (f.loader !== 'vanilla') {
    const info = LOADER_INFO[f.loader];
    let ctl = '';
    if (f.loadingLoaders) {
      ctl = '<div class="inline-form"><span class="spinner"></span><span class="muted" style="font-size:12.5px">' + esc(info.name) + ' sürümleri alınıyor...</span></div>';
    } else if (f.loaderError) {
      ctl = '<div class="inline-form"><span class="muted" style="font-size:12.5px;color:var(--warn);flex:1">' + esc(f.loaderError) + '</span>' +
        '<button class="btn ghost sm" data-action="ci-reload-loaders">' + ic('refresh', 14) + ' Tekrar dene</button></div>';
    } else if (f.loaderVersions.length) {
      ctl = '<select class="input" data-change="ci-loader-version" id="ciLoaderVersion">' + f.loaderVersions.map((v) =>
        '<option value="' + esc(v.version) + '" ' + (f.loaderVersion === v.version ? 'selected' : '') + '>' + esc(v.version) + (v.stable ? ' (önerilen)' : ' (deneysel)') + '</option>').join('') + '</select>';
    } else {
      ctl = '<span class="muted" style="font-size:12.5px">Önce geçerli bir Minecraft sürümü gir.</span>';
    }
    lvField = '<div class="field"><label>' + esc(info.name) + ' yükleyici sürümü</label>' + ctl + '</div>';
  }
  const needsMods = f.loader !== 'vanilla';
  const body =
    '<div class="modal-form" style="display:flex;flex-direction:column;gap:15px">' +
      '<div class="form-grid">' +
        '<div class="field"><label>Örnek adı</label><input class="input" id="ciName" data-input="ci-name" value="' + esc(f.name) + '" maxlength="28" placeholder="Örn. Hayatta Kalma" autocomplete="off"></div>' +
        '<div class="field"><label>Minecraft sürümü <span class="muted" style="font-weight:500">· ' + esc(versionCountLabel()) + (latest ? ' · son kararlı: ' + esc(latest) : '') + '</span></label>' +
          versionSelectHtml(f.version, 'id="ciVersion" data-change="ci-version"') +
          '<div class="hint" id="ciVerHint"></div></div>' +
      '</div>' +
      '<div class="field"><label>Mod yükleyici</label><div class="loader-grid">' + loaderBtns + '</div>' +
        '<div class="hint">' + (needsMods
          ? esc((LOADER_INFO[f.loader] || {}).name) + ' seçildi: bu örneğe Modrinth\'ten sürümüne uygun modlar kurabilirsin.'
          : 'Vanilla: modsuz, tamamen orijinal oyun deneyimi.') + '</div></div>' +
      lvField +
      (f.error ? noticeHtml('danger', esc(f.error)) : '') +
      noticeHtml('info', 'Örnek, <span class="mono">instances/</span> altında ayrı bir klasörde tutulur. Oyun dosyaları, kütüphaneler ve Java ilk başlatmada (veya Sürümler sayfasından indirdiğinde) otomatik hazırlanır.') +
    '</div>';
  return '<div class="modal-backdrop" data-modal-backdrop><div class="modal medium" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><div><h2 class="modal-title">Yeni Örnek Oluştur</h2><p class="modal-sub">Minecraft sürümünü ve mod yükleyicini seç.</p></div>' +
    '<button class="modal-close" data-action="close-modal" title="Kapat">' + ic('x', 18) + '</button></div>' +
    '<div class="modal-body">' + body + '</div>' +
    '<div class="modal-foot"><span class="left muted" style="font-size:12px">' + (needsMods ? 'Modlu örnek' : 'Vanilla örnek') + '</span>' +
    '<button class="btn ghost" data-action="close-modal">Vazgeç</button>' +
    '<button class="btn primary" data-action="ci-submit" id="ciSubmit" ' + (f.submitting || f.loadingLoaders || (f.loader !== 'vanilla' && !f.loaderVersion) ? 'disabled' : '') + '>' +
    (f.submitting ? '<span class="spinner"></span> Oluşturuluyor...' : ic('check', 16) + ' Örnek Oluştur') + '</button></div>' +
    '</div></div>';
}
function renderCreateModal() {
  if (!S.createForm) return;
  openModal(createModalHtml(), 'create');
  validateCreateVersionHint();
}
async function submitCreateInstance() {
  const f = S.createForm;
  if (!f || f.submitting) return;
  const name = (f.name || '').trim();
  const version = (f.version || '').trim();
  f.error = null;
  if (!name) { f.error = 'Örnek adı boş olamaz.'; renderCreateModal(); return; }
  if (!version) { f.error = 'Bir Minecraft sürümü gir.'; renderCreateModal(); return; }
  if (!/^[A-Za-z0-9._\-]{1,40}$/.test(version)) { f.error = 'Sürüm adı yalnızca harf, rakam, nokta, tire ve alt çizgi içerebilir.'; renderCreateModal(); return; }
  if (S.versions && S.versions.length && !S.versions.some((v) => v.id === version)) {
    f.error = '"' + version + '" resmi Minecraft sürüm listesinde yok. Sürüm adını listeden seçebilirsin.'; renderCreateModal(); return;
  }
  if (f.loader !== 'vanilla' && !f.loaderVersion) { f.error = 'Yükleyici sürümü seçilemedi. Tekrar dene veya farklı bir yükleyici seç.'; renderCreateModal(); return; }
  f.submitting = true;
  renderCreateModal();
  try {
    const res = await api('/api/instances/create', { body: { name, version, loader: f.loader, loader_version: f.loader === 'vanilla' ? '' : f.loaderVersion, select: true } });
    S.createForm = null;
    closeModal();
    resetInstanceData();
    await refreshBoot(false);
    S.dockHidden = false;
    setView('home');
    loadModsData();
    const inst = res.instance;
    notify(inst.name + ' oluşturuldu. Başlamak için Oyna\'ya bas!', 'success', 3800);
  } catch (e) {
    if (S.createForm === f) { f.submitting = false; f.error = e.message; renderCreateModal(); }
    else toast(e.message, 'error');
  }
}

/* ======================================================= ÖRNEK DÜZENLEME */
function editInst() {
  const id = (S.editForm && S.editForm.id) || S.editInstId;
  return (S.boot.instances || []).find((i) => i.id === id) || curInst();
}
function editGameDirty() {
  const f = S.editForm; const inst = editInst();
  if (!f || !inst) return false;
  const loader = f.loader || 'vanilla';
  return (f.version || '').trim() !== (inst.version || '') ||
    loader !== (inst.loader || 'vanilla') ||
    (loader !== 'vanilla' && (f.loaderVersion || '') !== (inst.loader_version || ''));
}
function updateEditSaveState() {
  const f = S.editForm; if (!f) return;
  const btn = document.getElementById('editSaveGame');
  if (btn) {
    const blocked = f.submitting || f.running || f.loadingLoaders || (f.loader !== 'vanilla' && !f.loaderVersion);
    btn.disabled = blocked || !editGameDirty();
  }
  const hint = document.getElementById('editDirtyHint');
  if (hint) hint.textContent = editGameDirty() ? 'Kaydedilmemiş değişiklik var.' : 'Değişiklik yok.';
}
function openEditInstance() {
  const inst = curInst();
  if (!inst) { openCreateInstance(); return; }
  S.editFiles = false;
  S.editForm = {
    id: inst.id,
    name: inst.name || '',
    version: inst.version || '',
    loader: inst.loader || 'vanilla',
    loaderVersion: inst.loader_version || '',
    loaderVersions: [],
    loadingLoaders: false,
    loaderError: null,
    error: null,
    submitting: false,
    running: !!inst.running,
  };
  S.editInstId = inst.id;
  const hadVersions = !!(S.versions && S.versions.length);
  renderEditModal();
  if (!hadVersions) {
    const f = S.editForm;
    ensureVersions().then(() => {
      if (S.modalKind === 'edit' && S.editForm === f) renderEditModal();
    }).catch(() => {
      if (S.modalKind === 'edit' && S.editForm === f) renderEditModal();
    });
  }
  loadEditLoaderVersions();
}
async function loadEditLoaderVersions() {
  const f = S.editForm; if (!f) return;
  f.loaderError = null;
  if (f.loader === 'vanilla') {
    f.loaderVersions = []; f.loaderVersion = ''; f.loadingLoaders = false;
    renderEditModal();
    return;
  }
  const mc = (f.version || '').trim();
  if (!mc) {
    f.loaderVersions = []; f.loaderVersion = ''; f.loadingLoaders = false;
    renderEditModal();
    return;
  }
  f.loadingLoaders = true;
  renderEditModal();
  const reqKey = f.loader + '|' + mc;
  try {
    const d = await api('/api/loaders?mc=' + encodeURIComponent(mc) + '&loader=' + encodeURIComponent(f.loader));
    if (S.editForm !== f || (f.loader + '|' + (f.version || '').trim()) !== reqKey) return;
    f.loaderVersions = d.versions || [];
    // Mevcut yükleyici sürümü listede yoksa (ör. eski sürüm) seçenek olarak koru.
    if (f.loaderVersion && !f.loaderVersions.some((v) => v.version === f.loaderVersion)) {
      f.loaderVersions.unshift({ version: f.loaderVersion, stable: false, current: true });
    }
    if (!f.loaderVersion) {
      const stable = f.loaderVersions.find((v) => v.stable) || f.loaderVersions[0];
      f.loaderVersion = stable ? stable.version : '';
    }
    f.loadingLoaders = false;
    if (!f.loaderVersions.length) {
      f.loaderError = 'Bu sürüm için ' + ((LOADER_INFO[f.loader] || {}).name || f.loader) + ' sürümü bulunamadı. Farklı bir Minecraft sürümü veya yükleyici seç.';
    }
  } catch (e) {
    if (S.editForm !== f) return;
    f.loadingLoaders = false;
    f.loaderError = e.message;
  }
  renderEditModal();
}
function renderEditModal() {
  const f = S.editForm;
  const inst = editInst();
  if (!f || !inst) return;
  S.editInstId = inst.id;
  const mods = (S.modsData && S.modsData.instance_id === inst.id) ? S.modsData.mods : null;
  const modCount = mods ? mods.length : (inst.mods_total || 0);
  const curLoader = f.loader || 'vanilla';
  const loaders = ['fabric', 'forge', 'neoforge', 'quilt', 'vanilla'];
  const locked = f.running || f.submitting;
  const loaderBtns = loaders.map((l) => {
    const info = LOADER_INFO[l];
    return '<button type="button" class="loader-opt ' + (curLoader === l ? 'active' : '') + '" data-action="edit-loader" data-loader="' + l + '"' + (locked ? ' disabled' : '') + '>' +
      '<span class="lo-ic">' + ic(info.ic, 18) + '</span><span class="lo-name">' + esc(info.name) + '</span><span class="lo-sub">' + esc(info.sub) + '</span></button>';
  }).join('');
  let lvField = '';
  if (curLoader !== 'vanilla') {
    const info = LOADER_INFO[curLoader];
    let ctl = '';
    if (f.loadingLoaders) {
      ctl = '<div class="inline-form"><span class="spinner"></span><span class="muted" style="font-size:12.5px">' + esc(info.name) + ' sürümleri alınıyor...</span></div>';
    } else if (f.loaderError) {
      ctl = '<div class="inline-form"><span class="muted" style="font-size:12.5px;color:var(--warn);flex:1">' + esc(f.loaderError) + '</span>' +
        '<button type="button" class="btn ghost sm" data-action="edit-reload-loaders">' + ic('refresh', 14) + ' Tekrar dene</button></div>';
    } else if (f.loaderVersions.length) {
      ctl = '<select class="input" data-change="edit-loader-version" id="editLoaderVersion"' + (locked ? ' disabled' : '') + '>' + f.loaderVersions.map((v) =>
        '<option value="' + esc(v.version) + '"' + (f.loaderVersion === v.version ? ' selected' : '') + '>' +
        esc(v.version) + (v.current ? ' (mevcut)' : v.stable ? ' (önerilen)' : ' (deneysel)') + '</option>').join('') + '</select>';
    } else {
      ctl = '<span class="muted" style="font-size:12.5px">Önce geçerli bir Minecraft sürümü seç.</span>';
    }
    lvField = '<div class="field" style="margin-top:12px"><label>' + esc(info.name) + ' yükleyici sürümü</label>' + ctl + '</div>';
  }
  const dirty = editGameDirty();
  const blocked = f.submitting || f.running || f.loadingLoaders || (curLoader !== 'vanilla' && !f.loaderVersion);
  const changedGame = (f.version || '').trim() !== (inst.version || '') || curLoader !== (inst.loader || 'vanilla');
  const modWarn = changedGame && modCount > 0
    ? 'Sürüm veya yükleyici değişince mevcut ' + modCount + ' mod yeni sürümle uyumsuz olabileceği için devre dışı bırakılır (silinmez).'
    : 'Sürüm veya yükleyici değiştirildiğinde mevcut modlar devre dışı bırakılır (silinmez); dünyaların ve ayarların korunur. Yeni sürüm ilk oyunda otomatik indirilir.';
  const gameCard =
    '<div class="set-card pad" style="margin-bottom:12px">' +
      '<div class="set-row-title" style="margin-bottom:10px">Minecraft sürümü ve yükleyici</div>' +
      (f.running ? noticeHtml('warn', 'Oyun açıkken sürüm ve yükleyici değiştirilemez. Önce oyunu kapat.') : '') +
      '<div class="field"><label>Minecraft sürümü <span class="muted" style="font-weight:500">· ' + esc(versionCountLabel()) + '</span></label>' +
        versionSelectHtml(f.version, 'id="editVersion" data-change="edit-version"' + (locked ? ' disabled' : '')) +
        '<div class="hint">' + esc(versionMetaText((f.version || '').trim()) || 'Resmi Minecraft sürüm listesinden seç.') + '</div></div>' +
      '<div class="field" style="margin-top:12px"><label>Mod yükleyici</label><div class="loader-grid">' + loaderBtns + '</div></div>' +
      lvField +
      '<div style="margin-top:12px">' + noticeHtml(changedGame ? 'warn' : 'info', modWarn) + '</div>' +
      (f.error ? '<div style="margin-top:10px">' + noticeHtml('danger', esc(f.error)) + '</div>' : '') +
      '<div class="inline-form" style="margin-top:12px;justify-content:flex-end">' +
        '<span class="muted" id="editDirtyHint" style="font-size:12px;margin-right:auto">' + (dirty ? 'Kaydedilmemiş değişiklik var.' : 'Değişiklik yok.') + '</span>' +
        '<button type="button" class="btn primary" id="editSaveGame" data-action="edit-save-game"' + (blocked || !dirty ? ' disabled' : '') + '>' +
          (f.submitting ? '<span class="spinner"></span> Kaydediliyor...' : ic('check', 15) + ' Sürüm değişikliklerini kaydet') + '</button>' +
      '</div>' +
    '</div>';
  const body =
    '<div class="set-card pad" style="margin-bottom:12px">' +
      '<div class="acct-box"><div class="avatar-big">' + esc(initials(inst.name)) + '</div>' +
        '<div class="ab-info"><div class="ab-name">' + esc(inst.name) + '</div><div class="ab-sub">' + esc(inst.loader_label) + ' · Minecraft ' + esc(inst.version) + '</div></div>' +
        '<span class="badge accent">' + esc(inst.loader_label) + '</span></div>' +
      '<div class="field" style="margin-top:14px"><label>Örnek adı</label>' +
        '<div class="inline-form"><input class="input" id="editInstName" data-input="edit-name" value="' + esc(f.name) + '" maxlength="28" autocomplete="off">' +
        '<button type="button" class="btn soft" data-action="edit-save-name">' + ic('check', 15) + ' Adı kaydet</button></div></div>' +
    '</div>' +
    gameCard +
    '<div class="set-card" style="padding:6px 16px;margin-bottom:12px">' +
      '<div class="kv"><span class="k">Kayıtlı sürüm</span><span class="v">Minecraft <span class="mono">' + esc(inst.version) + '</span> · ' + esc(inst.loader_label) + (inst.loader_version ? ' <span class="mono">' + esc(inst.loader_version) + '</span>' : '') + '</span></div>' +
      '<div class="kv"><span class="k">Kurulu mod</span><span class="v">' + modCount + (inst.supports_mods ? '' : ' <span class="muted">(Vanilla — mod kurulamaz)</span>') + '</span></div>' +
      '<div class="kv"><span class="k">Oluşturulma</span><span class="v">' + fmtDate(inst.created * 1000) + '</span></div>' +
      '<div class="kv"><span class="k">Son oynama</span><span class="v">' + (inst.last_played ? relTime(inst.last_played * 1000) : 'Hiç oynanmadı') + '</span></div>' +
      '<div class="kv"><span class="k">Oynama süresi</span><span class="v">' + fmtPlaytime(inst.playtime) + '</span></div>' +
      '<div class="kv"><span class="k">Klasör</span><span class="v mono" style="font-size:11.5px">' + esc(inst.instance_dir) + '</span></div>' +
    '</div>' +
    '<div class="link-row" style="margin-bottom:14px">' +
      '<button type="button" class="btn ghost sm" data-action="open-folder" data-target="instance" data-instance="' + esc(inst.id) + '">' + ic('folder', 14) + ' Örnek klasörünü aç</button>' +
      (inst.supports_mods ? '<button type="button" class="btn ghost sm" data-action="open-folder" data-target="mods" data-instance="' + esc(inst.id) + '">' + ic('puzzle', 14) + ' Mod klasörünü aç</button>' : '') +
    '</div>' +
    '<div class="set-card pad" style="border-color:rgba(248,113,113,.25)">' +
      '<div class="set-row-title" style="color:#fca5a5">Örneği sil</div>' +
      '<div class="set-row-desc" style="margin-bottom:10px">Bu örnek listeden kaldırılır. Dünyaların, modların ve ayarların örnek klasöründe kalır; istersen onları da silebilirsin.</div>' +
      '<div class="inline-form"><label class="inline-form" style="flex:1;font-size:12.5px;color:var(--muted);cursor:pointer"><input type="checkbox" data-change="edit-files" ' + (S.editFiles ? 'checked' : '') + '> Oyun dosyalarını, dünyaları ve modları da sil</label>' +
      '<button type="button" class="btn danger sm" data-action="edit-delete">' + ic('trash', 14) + ' Örneği sil</button></div>' +
    '</div>';
  openModalShell({ title: 'Örnek Ayarları', sub: 'Adını, Minecraft sürümünü veya mod yükleyicisini değiştir; klasörünü aç ya da sil.', body: body, kind: 'edit' });
}
async function submitEditGame() {
  const f = S.editForm; if (!f || f.submitting || f.running) return;
  const inst = editInst();
  if (!inst) { closeModal(); return; }
  f.error = null;
  const version = (f.version || '').trim();
  if (!version) { f.error = 'Bir Minecraft sürümü seç.'; renderEditModal(); return; }
  if (f.loader !== 'vanilla' && !f.loaderVersion) { f.error = 'Yükleyici sürümü seçilemedi. Tekrar dene veya farklı bir yükleyici seç.'; renderEditModal(); return; }
  if (!editGameDirty()) return;
  f.submitting = true;
  renderEditModal();
  try {
    const loader = f.loader || 'vanilla';
    const res = await api('/api/instances/update', {
      body: { id: inst.id, version, loader, loader_version: loader === 'vanilla' ? '' : f.loaderVersion },
    });
    resetInstanceData();
    await refreshBoot(false);
    loadModsData(true);
    renderView();
    if (S.editForm === f && S.modalKind === 'edit') {
      const ni = res.instance || {};
      const lv = ni.loader_version || (loader === 'vanilla' ? '' : f.loaderVersion);
      S.editForm = {
        id: inst.id, name: ni.name || inst.name,
        version: ni.version || version, loader: ni.loader || loader,
        loaderVersion: lv, loaderVersions: f.loaderVersions,
        loadingLoaders: false, loaderError: null, error: null, submitting: false,
        running: !!ni.running,
      };
      renderEditModal();
    }
    const lab = (LOADER_INFO[loader] || {}).name || loader;
    const extra = res.disabled_mods ? ' · ' + res.disabled_mods + ' mod devre dışı bırakıldı' : '';
    notify(inst.name + ' güncellendi: Minecraft ' + version + ' · ' + lab + extra, 'success', 4200);
  } catch (e) {
    if (S.editForm === f) { f.submitting = false; f.error = e.message; renderEditModal(); }
    else toast(e.message, 'error');
  }
}
function openConfirm(opts) {
  // Onay penceresi açık başka bir modalın (ör. sunucu konsolu) üzerine gelir; o modalın durumu sıfırlanır.
  if (S.modalKind === 'servermodal') { S.serverModal = null; S.serverForm = null; }
  S.confirmCb = opts.onOk || null;
  const body = '<p style="margin:4px 0 0;color:#cfc7e8;font-size:13.5px;line-height:1.65">' + (opts.html || esc(opts.text || '')) + '</p>';
  const foot = '<button class="btn ghost" data-action="close-modal">' + esc(opts.cancelText || 'Vazgeç') + '</button>' +
    '<button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" data-action="confirm-ok" id="confirmOk">' + esc(opts.okText || 'Onayla') + '</button>';
  openModalShell({ title: opts.title || 'Emin misin?', body: body, foot: foot, kind: 'confirm', cls: 'small' });
}
async function confirmOk(btn) {
  const cb = S.confirmCb;
  if (!cb) { closeModal(); return; }
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Lütfen bekle...'; }
  try {
    const res = await cb();
    if (res !== false) closeModal();
    else if (btn) btn.disabled = false;
  } catch (e) {
    toast(e.message, 'error');
    if (btn) btn.disabled = false;
  }
}
async function deleteCurrentInstance(inst) {
  if (!inst) return;
  try {
    await api('/api/instances/delete', { body: { id: inst.id, delete_files: !!S.editFiles } });
    S.editFiles = false;
    closeModal();
    resetInstanceData();
    await refreshBoot(false);
    loadModsData();
    renderView();
    notify(inst.name + ' silindi.', 'success', 2600);
  } catch (e) { toast(e.message, 'error'); }
}

/* ===================================================== ÖRNEK SEÇİM MENÜSÜ */
function closeCtxMenu() {
  const el = document.getElementById('ctxMenu');
  if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
}
function openInstanceMenu(anchor) {
  const el = document.getElementById('ctxMenu');
  if (!el) return;
  if (!el.classList.contains('hidden')) { closeCtxMenu(); return; }
  const cur = curInst();
  const list = S.boot.instances || [];
  const items = list.map((i) =>
    '<button class="ctx-item ' + (cur && cur.id === i.id ? 'active' : '') + '" data-action="inst-select" data-id="' + esc(i.id) + '">' +
      '<span class="ctx-ic">' + esc(initials(i.name)) + '</span>' +
      '<span class="ctx-info"><span class="ctx-name" style="display:block">' + esc(i.name) + '</span>' +
      '<span class="ctx-meta" style="display:block">' + esc(i.version) + ' · ' + esc(i.loader_label) + ' · ' + (i.mods_total || 0) + ' mod' + (i.running ? ' · açık' : '') + '</span></span>' +
      (cur && cur.id === i.id ? '<span class="ctx-check">' + ic('check', 16) + '</span>' : '') +
    '</button>').join('');
  el.innerHTML = '<div class="ctx-head">Örnekler · ' + list.length + '</div>' +
    (items || '<div class="set-hint" style="padding:8px 10px">Henüz örnek yok.</div>') +
    '<div class="ctx-sep"></div>' +
    '<button class="ctx-item" data-action="new-instance"><span class="row-icon-btn" style="color:var(--accent)">' + ic('plus', 17) + '</span><span class="ctx-info"><span class="ctx-name" style="display:block">Yeni örnek oluştur</span><span class="ctx-meta" style="display:block">Fabric, Forge, NeoForge, Quilt veya Vanilla</span></span></button>' +
    (cur ? '<button class="ctx-item" data-action="edit-instance"><span class="row-icon-btn" style="color:var(--muted)">' + ic('edit', 16) + '</span><span class="ctx-info"><span class="ctx-name" style="display:block">Bu örneği düzenle</span><span class="ctx-meta" style="display:block">Yeniden adlandır veya sil</span></span></button>' : '');
  el.classList.remove('hidden');
  const r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: 240, bottom: 220, top: 220 };
  const w = 310;
  const h = Math.min(el.scrollHeight || 340, window.innerHeight * 0.7);
  let left = Math.min(r.left, window.innerWidth - w - 14);
  left = Math.max(12, left);
  let top = r.bottom + 8;
  if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 8);
  el.style.left = left + 'px';
  el.style.top = top + 'px';
}
