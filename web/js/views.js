'use strict';
/* ==========================================================================
   RuzgarMC Launcher 2.0 — Sayfa görünümleri
   ========================================================================== */

function renderView() {
  const root = document.getElementById('view');
  if (!root) return;
  let html = '';
  if (S.view === 'home') html = renderHome();
  else if (S.view === 'mods') html = renderMods();
  else if (S.view === 'servers') html = renderServers();
  else if (S.view === 'versions') html = renderVersions();
  else if (S.view === 'downloads') html = renderDownloads();
  root.innerHTML = html;
  if (S.view === 'home') {
    const pre = document.getElementById('homeLogPre');
    if (pre) pre.scrollTop = pre.scrollHeight;
  }
  syncNav();
}

function iconHtml(name, url) {
  const letter = esc(initials(name || '?'));
  if (!url) return '<span>' + letter + '</span>';
  return '<span>' + letter + '</span><img src="' + esc(url) + '" alt="" loading="lazy" onerror="this.remove()">';
}

/* ==================================================================== HOME */
function renderNoInstanceHero() {
  return (
    '<section class="hero"><div class="hero-deco"><span></span><span></span><span></span><span></span></div>' +
      '<div class="hero-top"><div class="hero-avatar">R</div>' +
        '<div><div class="hero-title-row"><h1 class="hero-title">RuzgarMC\'ye Hoş Geldin</h1></div>' +
        '<div class="hero-meta">Başlamak için ilk oyun örneğini oluştur</div></div></div>' +
      '<p class="hero-sub">İstediğin Minecraft sürümünü seç; <b>Fabric</b>, <b>Forge</b>, <b>Quilt</b> veya <b>NeoForge</b> ile modlu oyna. ' +
        'Java ve oyun dosyaları <span class="neon">ilk başlatmada otomatik indirilir</span>.</p>' +
      '<div class="hero-actions"><button class="play-btn" data-action="new-instance">' + ic('plus', 22) + '<span>Örnek Oluştur</span></button></div>' +
    '</section>' +
    '<div class="info-grid" style="margin-top:18px">' +
      infoCard('package', '1 · Örnek oluştur', 'Sürümünü ve istersen mod yükleyicini seç. Her örnek kendi modlarını, dünyalarını ve ayarlarını ayrı tutar.', '<button class="btn soft sm" data-action="new-instance">' + ic('plus', 14) + ' Yeni örnek</button>') +
      infoCard('play', '2 · İndir ve oyna', 'Oyna butonuna bastığında gerekli Java sürümü, kütüphaneler ve varlıklar otomatik indirilir. Tekrar kurulum gerekmez.', '<button class="btn ghost sm" data-action="goto-view" data-view="versions">' + ic('layers', 14) + ' Sürümlere göz at</button>') +
      infoCard('puzzle', '3 · İçeriğini kur', 'İçerik sayfasından mod, mod paketi, kaynak paketi, shader, veri paketi ve eklentileri Modrinth\'ten bul ya da kendi dosyanı yükle. Skin\'ini Hesap ayarlarından değiştirebilir, kendi sunucunu Sunucular sayfasından kurabilirsin.', '<button class="btn ghost sm" data-action="new-modded-instance" data-loader="fabric">' + ic('sparkles', 14) + ' Fabric örneği oluştur</button>') +
    '</div>'
  );
}

function infoCard(icon, title, text, extra = '') {
  return '<div class="info-card"><h4>' + ic(icon, 17) + ' ' + esc(title) + '</h4><p>' + text + '</p>' + extra + '</div>';
}

function renderHome() {
  const inst = curInst();
  if (!inst) return renderNoInstanceHero();
  const cfg = S.boot.config;
  const m = (S.modsData && S.modsData.instance_id === inst.id) ? S.modsData : null;
  const mods = m ? m.mods : [];
  const modCount = m ? mods.length : (inst.mods_total || 0);
  const enabledCount = m ? mods.filter((x) => x.enabled).length : null;
  const latest = S.boot.latest || S.latest || {};
  const isLatest = latest.release && latest.release === inst.version;
  const activeLaunch = S.jobs.find((j) => j.kind === 'launch' && j.instance_id === inst.id && (j.status === 'queued' || j.status === 'running'));
  const running = !!(activeLaunch && activeLaunch.phase === 'game');
  const starting = !!(activeLaunch && !running);
  const servers = S.boot.servers || [];
  const nick = cfg.nick || 'Oyuncu';
  let subExtra = '';
  if (running) subExtra = 'Oyun şu anda açık. İyi eğlenceler!';
  else if (inst.last_played) subExtra = 'Son oynama: ' + relTime(inst.last_played * 1000) + '.';
  else subExtra = 'Bu örneği henüz oynamadın.';
  if (servers.length) subExtra += ' Kayıtlı sunucu: ' + esc(servers[0].name) + '.';
  const pill = isLatest
    ? ic('sparkles', 15) + ' En son sürüm · ' + esc(inst.version)
    : ic('sparkles', 15) + ' Minecraft ' + esc(inst.version) + (latest.release ? ' · güncel: ' + esc(latest.release) : '');
  const metaBadges =
    '<span class="badge accent">' + esc(inst.loader_label) + '</span>' +
    '<span class="badge gray mono">' + esc(inst.version) + '</span>' +
    '<span class="dot"></span><span>' + modCount + ' mod' + (enabledCount != null && modCount ? ' (' + enabledCount + ' etkin)' : '') + '</span>' +
    '<span class="dot"></span><span>' + esc(cfg.ram || '3G') + ' RAM</span>' +
    (running ? '<span class="dot"></span><span class="badge green">Oyun açık</span>' : '');
  const playBtn = running
    ? '<button class="play-btn busy" disabled>' + ic('play', 22) + '<span>Oyun Açık</span></button>'
    : starting
      ? '<button class="play-btn busy" disabled><span class="spinner"></span><span>Başlatılıyor</span></button>'
      : '<button class="play-btn" data-action="play">' + ic('play', 22) + '<span>Oyna</span><span class="dots">' + ic('more', 20) + '</span></button>';
  const hero =
    '<section class="hero"><div class="hero-deco"><span></span><span></span><span></span><span></span></div>' +
      '<div class="hero-top">' +
        '<div class="hero-avatar' + (inst.supports_mods ? ' loader' : '') + '">' + esc(initials(inst.name)) + '</div>' +
        '<div style="min-width:0"><div class="hero-title-row"><h1 class="hero-title">' + esc(inst.name) + '</h1>' +
          '<button class="hero-chev" data-action="open-inst-menu" title="Örnek değiştir">' + ic('chevronDown', 20) + '</button></div>' +
          '<div class="hero-meta">' + metaBadges + '</div></div>' +
        '<div class="hero-pill">' + pill + '</div>' +
      '</div>' +
      '<p class="hero-sub">Hoş geldin, <b>' + esc(nick) + '</b>! ' + subExtra + '</p>' +
      '<div class="hero-actions">' + playBtn +
        '<button class="icon-btn" data-action="new-instance" title="Yeni örnek oluştur">' + ic('plus', 22) + '</button>' +
        '<button class="icon-btn" data-action="edit-instance" title="Örnek ayarları">' + ic('edit', 21) + '</button>' +
      '</div>' +
      '<div class="quick-join"><span class="qj-ic">' + ic('link', 17) + '</span>' +
        '<input id="quickJoinInput" placeholder="Sunucu adresi (ör. play.sunucu.com)" autocomplete="off" spellcheck="false">' +
        '<button class="btn soft sm" data-action="quick-join">Katıl</button>' +
      '</div>' +
    '</section>';
  return hero + renderHomePanel(inst, m);
}

function renderHomePanel(inst, m) {
  const mods = m ? m.mods : [];
  const worlds = (S.worlds && S.worlds.instance_id === inst.id) ? S.worlds.list : null;
  const shots = (S.shots && S.shots.instance_id === inst.id) ? S.shots.list : null;
  const servers = S.boot.servers || [];
  const tab = S.panelTab;
  const tabs = [
    ['mods', 'Yüklü Modlar', mods.length],
    ['worlds', 'Dünyalar', worlds ? worlds.length : ''],
    ['servers', 'Sunucular', servers.length],
    ['screenshots', 'Ekran Görüntüleri', shots ? shots.length : ''],
    ['log', 'Log', ''],
  ];
  let tools = '';
  if (tab === 'mods') {
    tools = '<div class="panel-tools">' +
      '<div class="panel-search">' + ic('search', 14) + '<input class="input sm" data-input="panel-filter" value="' + esc(S.panelFilter) + '" placeholder="Mod ara..."></div>' +
      '<button class="btn soft sm" data-action="open-mod-browser" data-type="mod">' + ic('plus', 14) + ' Mod bul</button></div>';
  } else if (tab === 'worlds') {
    tools = '<div class="panel-tools"><button class="btn ghost sm" data-action="open-folder" data-target="saves">' + ic('folder', 14) + ' Klasörü aç</button></div>';
  } else if (tab === 'screenshots') {
    tools = '<div class="panel-tools"><button class="btn ghost sm" data-action="open-folder" data-target="screenshots">' + ic('folder', 14) + ' Klasörü aç</button></div>';
  } else if (tab === 'log') {
    tools = '<div class="panel-tools"><button class="btn ghost sm" data-action="refresh-logs">' + ic('refresh', 14) + ' Yenile</button>' +
      '<button class="btn ghost sm" data-action="open-folder" data-target="logs">' + ic('folder', 14) + ' Günlük klasörü</button></div>';
  }
  let body = '';
  if (tab === 'mods') {
    if (!m) {
      body = '<div class="loading-block"><span class="spinner"></span> Modlar yükleniyor...</div>';
    } else if (!inst.supports_mods) {
      body = '<div style="padding:12px">' + noticeHtml('info',
        'Bu örnek <b>Vanilla</b>. Mod kurabilmek için Fabric, Forge, Quilt veya NeoForge ile yeni bir örnek oluştur.',
        '<button class="btn soft sm" data-action="new-modded-instance" data-loader="fabric">' + ic('plus', 14) + ' Modlu örnek oluştur</button>') + '</div>';
    } else if (m.error) {
      body = '<div style="padding:12px">' + noticeHtml('danger', 'Modlar okunamadı: ' + esc(m.error),
        '<button class="btn soft sm" data-action="reload-mods">' + ic('refresh', 14) + ' Tekrar dene</button>') + '</div>';
    } else {
      const flt = S.panelFilter.trim().toLowerCase();
      const list = mods.filter((x) => !flt || (x.name || '').toLowerCase().includes(flt) || (x.author || '').toLowerCase().includes(flt) || (x.filename || '').toLowerCase().includes(flt));
      if (!mods.length) {
        body = '<div class="empty"><div class="empty-ic">' + ic('puzzle', 28) + '</div><h3>Henüz mod yok</h3>' +
          '<p>Bu örneğe henüz mod kurulmamış. Modrinth üzerinden sürümüne uygun modları bulup tek tıkla kurabilirsin.</p>' +
          '<button class="btn soft" data-action="open-mod-browser" data-type="mod">' + ic('plus', 15) + ' Mod bul</button></div>';
      } else if (!list.length) {
        body = '<div class="empty"><div class="empty-ic">' + ic('search', 26) + '</div><h3>Sonuç yok</h3><p>"' + esc(S.panelFilter) + '" ile eşleşen mod bulunamadı.</p></div>';
      } else {
        body = '<div class="mod-list">' + list.map((x) => modRowHtml(x)).join('') + '</div>';
      }
    }
  } else if (tab === 'worlds') {
    if (!worlds) body = '<div class="loading-block"><span class="spinner"></span> Dünyalar yükleniyor...</div>';
    else if (!worlds.length) body = '<div class="empty"><div class="empty-ic">' + ic('globe', 28) + '</div><h3>Henüz dünya yok</h3><p>Oyunu başlatıp yeni bir dünya oluşturduğunda burada görünür.</p></div>';
    else body = '<div class="mod-list">' + worlds.map((w) =>
      '<div class="world-row"><div class="world-ic">' + ic('globe', 19) + '</div>' +
      '<div class="mod-info"><div class="mod-name">' + esc(w.name) + '</div><div class="mod-meta">' + fmtBytes(w.size) + ' · ' + relTime(w.last_modified) + '</div></div>' +
      '<button class="btn ghost sm" data-action="open-folder" data-target="saves">' + ic('folder', 14) + ' Klasör</button></div>').join('') + '</div>';
  } else if (tab === 'servers') {
    if (!servers.length) {
      body = '<div class="empty"><div class="empty-ic">' + ic('server', 28) + '</div><h3>Kayıtlı sunucu yok</h3><p>Sunucular sayfasından sık girdiğin sunucuları ekleyebilirsin.</p>' +
        '<button class="btn soft" data-action="goto-view" data-view="servers">' + ic('plus', 15) + ' Sunucu ekle</button></div>';
    } else {
      body = '<div class="mod-list">' + servers.map((s) => {
        const isLocal = !!s.local;
        return '<div class="mod-row"><div class="srv-ic" style="width:40px;height:40px;border-radius:12px">' + ic(isLocal ? 'server' : 'globe', 18) + '</div>' +
          '<div class="mod-info"><div class="mod-name">' + esc(s.name) + (isLocal ? ' ' + serverStateBadge(s) : ' <span class="badge gray">Uzak</span>') + '</div>' +
          '<div class="mod-meta' + (isLocal ? '' : ' mono') + '">' + (isLocal ? esc(s.software_label || 'Vanilla') + ' ' + esc(s.version || '') + ' · ' : '') + esc(s.address) + '</div></div>' +
          '<div class="mod-actions"><button class="btn soft sm" data-action="join-server" data-address="' + esc(s.address) + '">' + ic('play', 13) + ' Katıl</button></div></div>';
      }).join('') + '</div>';
    }
  } else if (tab === 'screenshots') {
    let gallery;
    if (!shots) gallery = '<div class="loading-block"><span class="spinner"></span> Ekran görüntüleri yükleniyor...</div>';
    else if (!shots.length) {
      gallery = '<div class="empty" style="padding:20px 16px"><div class="empty-ic">' + ic('image', 28) + '</div><h3>Henüz ekran görüntüsü yok</h3>' +
        '<p>Oyun içinde <b>F2</b> tuşuyla ekran görüntüsü aldığında burada görünür. İstersen yukarıdaki alana PNG/JPEG bir görüntü sürükleyebilir, seçebilir veya <b>Ctrl+V</b> ile yapıştırabilirsin.</p></div>';
    } else {
      gallery = '<div class="shot-grid">' + shots.map((s) =>
        '<div class="shot-wrap"><a class="shot" href="' + esc(s.url) + '" target="_blank" rel="noopener" title="' + esc(s.name) + '"><img src="' + esc(s.url) + '" alt="' + esc(s.name) + '" loading="lazy"><span>' + esc(s.name) + '</span></a>' +
        '<button class="shot-del" data-action="shot-remove" data-name="' + esc(s.name) + '" title="Ekran görüntüsünü kaldır">' + ic('trash', 14) + '</button></div>').join('') + '</div>';
    }
    body = shotDropHtml() + '<div id="shotGallery">' + gallery + '</div>';
  } else if (tab === 'log') {
    if (!S.logs || S.logs.instance_id !== inst.id) {
      body = '<div class="loading-block"><span class="spinner"></span> Günlük yükleniyor...</div>';
    } else {
      const text = S.logs.lines.join('\n');
      body = '<pre class="log-pre" id="homeLogPre" data-sig="' + esc(String(text.length + ':' + (S.logs.lines[S.logs.lines.length - 1] || ''))) + '">' +
        esc(text || 'Henüz günlük yok. Oyunu ilk kez başlattığında burada görünür.') + '</pre>';
    }
  }
  return '<section class="panel">' +
    '<div class="panel-head"><div class="panel-tabs">' + tabs.map((t) =>
      '<button class="panel-tab ' + (tab === t[0] ? 'active' : '') + '" data-action="panel-tab" data-tab="' + t[0] + '">' + esc(t[1]) +
      (t[2] !== '' && t[2] != null ? ' <span class="cnt">' + t[2] + '</span>' : '') + '</button>').join('') +
    '</div>' + tools + '</div>' +
    '<div class="panel-body">' + body + '</div></section>';
}

function noticeHtml(type, html, action = '') {
  const icn = type === 'danger' || type === 'warn' ? 'alert' : 'info';
  return '<div class="notice ' + type + '"><span class="n-ic">' + ic(icn, 18) + '</span><span class="grow">' + html + '</span>' + action + '</div>';
}

/* -------------------------------------------------- ekran görüntüsü bırakma alanı */
function shotDropHtml() {
  const busy = !!S.shotUploading;
  return '<div class="shot-drop' + (busy ? ' busy' : '') + '" id="shotDrop" data-action="shot-pick" role="button" tabindex="0" title="PNG/JPEG seç veya buraya bırak">' +
    '<span class="sd-ic">' + (busy ? '<span class="spinner"></span>' : ic('image', 20)) + '</span>' +
    '<span class="sd-info"><span class="sd-title">' + (busy ? 'Ekran görüntüsü yükleniyor...' : 'Ekran görüntüsü ekle') + '</span>' +
    '<span class="sd-hint">PNG/JPEG dosyasını buraya sürükle, tıklayıp seç veya <kbd>Ctrl</kbd>+<kbd>V</kbd> ile panodan yapıştır.</span></span>' +
    '<span class="btn soft sm">' + ic('plus', 14) + ' Dosya seç</span></div>' +
    '<input type="file" id="shotFileInput" class="hidden" accept="image/png,image/jpeg" data-change="shot-file">';
}

/* ------------------------------------------------------------ sunucu durumu */
function serverStateInfo(s) {
  if (!s || !s.local) return { key: 'remote', label: 'Uzak', cls: 'gray' };
  const st = s.state || (s.running ? 'running' : 'stopped');
  if (st === 'running') return { key: 'running', label: 'Çalışıyor' + (s.uptime ? ' · ' + fmtUptime(s.uptime) : ''), cls: 'green' };
  if (st === 'starting') return { key: 'starting', label: 'Başlatılıyor', cls: 'amber' };
  if (st === 'stopping') return { key: 'stopping', label: 'Durduruluyor', cls: 'amber' };
  return { key: 'stopped', label: 'Durduruldu', cls: 'gray' };
}
function serverStateBadge(s) {
  const info = serverStateInfo(s);
  return '<span class="badge srv-state ' + info.cls + '" data-srv-state="' + esc(s.id) + '" data-srv-key="' + info.key + '">' + esc(info.label) + '</span>';
}

function modRowHtml(x) {
  return '<div class="mod-row ' + (x.enabled ? '' : 'disabled') + '">' +
    '<label class="switch" title="' + (x.enabled ? 'Devre dışı bırak' : 'Etkinleştir') + '"><input type="checkbox" data-change="toggle-mod" data-file="' + esc(x.filename) + '" ' + (x.enabled ? 'checked' : '') + '><span class="slider"></span></label>' +
    '<div class="mod-ic">' + iconHtml(x.name, x.icon_url) + '</div>' +
    '<div class="mod-info"><div class="mod-name">' + esc(x.name) +
      (x.version_number ? ' <span class="badge gray">v' + esc(x.version_number) + '</span>' : '') +
      (!x.enabled ? ' <span class="badge amber">Devre dışı</span>' : '') +
    '</div><div class="mod-meta">' + esc(x.author || 'Bilinmeyen yazar') + ' · ' + esc(x.filename) + '</div></div>' +
    '<div class="mod-actions">' +
      '<button class="row-icon-btn" data-action="remove-mod" data-file="' + esc(x.filename) + '" title="Modu kaldır">' + ic('trash', 15) + '</button>' +
    '</div></div>';
}

/* ================================================================== İÇERİK */
const CONTENT_FOLDERS = { mod: 'mods', modpack: 'örnekler', resourcepack: 'resourcepacks', shader: 'shaderpacks', datapack: 'datapacks', plugin: 'plugins' };
const CONTENT_ACCEPT = { mod: '.jar', plugin: '.jar', resourcepack: '.zip', shader: '.zip', datapack: '.zip', modpack: '.mrpack' };
const CONTENT_EMPTY = {
  mod: ['Henüz mod yok', 'Bu örneğe henüz mod kurulmamış. Modrinth üzerinden sürümüne uygun modları arayıp tek tıkla kurabilirsin; zorunlu bağımlılıklar otomatik kurulur.'],
  resourcepack: ['Henüz kaynak paketi yok', 'Modrinth üzerinden kaynak paketi bulabilir veya .zip dosyanı yükleyebilirsin. Kurulan paketler resourcepacks/ klasörüne iner; oyun içinde Seçenekler → Kaynak Paketleri bölümünden etkinleştirilir.'],
  shader: ['Henüz shader yok', 'Modrinth üzerinden shader bulabilir veya .zip dosyanı yükleyebilirsin. Shader paketleri shaderpacks/ klasörüne iner; oyunda Iris (Fabric/NeoForge) veya OptiFine ile etkinleştirilir.'],
  datapack: ['Henüz veri paketi yok', 'Modrinth üzerinden veri paketi bulabilir veya .zip dosyanı yükleyebilirsin. Etkin veri paketleri oyuna başlarken mevcut dünyaların datapacks klasörüne otomatik kopyalanır.'],
  plugin: ['Henüz eklenti yok', 'Bu sunucuya henüz eklenti kurulmamış. Modrinth üzerinden Paper sürümüne uygun eklentiler bulabilir veya .jar dosyanı yükleyebilirsin.'],
};

function contentTabsHtml() {
  return '<div class="type-tabs" role="tablist">' + CONTENT_TAB_ORDER.map((t) => {
    const meta = contentTypeMeta(t);
    return '<button class="type-tab ' + (S.contentType === t ? 'active' : '') + '" data-action="content-type" data-type="' + t + '" role="tab" aria-selected="' + (S.contentType === t) + '">' +
      ic(meta.icon, 15) + ' ' + esc(meta.tab) + '</button>';
  }).join('') + '</div>';
}

function renderMods() {
  const type = S.contentType;
  const meta = contentTypeMeta(type);
  const inst = curInst();
  const serverMode = contentServerMode(type);
  const srv = serverMode ? effectiveContentServerInfo(type) : null;
  const targetServers = serverMode ? contentServers(type) : [];
  const d = currentContentData();

  let ctxHtml = '';
  if (serverMode) {
    if (srv) {
      const dirLabel = type === 'plugin' ? 'plugins/' : (type === 'mod' ? 'mods/' : esc(srv.level_name || 'world') + '/datapacks/');
      const targetSel = targetServers.length > 1
        ? '<select class="input sm" data-change="server-content-select" title="Hedef sunucu">' + targetServers.map((s) =>
            '<option value="' + esc(s.id) + '" ' + (s.id === srv.id ? 'selected' : '') + '>' + esc(s.name) + ' · ' + esc(s.software_label || s.software) + ' ' + esc(s.version) + '</option>').join('') + '</select>'
        : '<b>' + esc(srv.name) + '</b>';
      let hint = '';
      if (srv.running) hint = '<span class="cc-hint" style="color:var(--warn)">' + ic('alert', 13) + ' Sunucu çalışıyor: değiştirdiğin içerikler için yeniden başlatma gerekir.</span>';
      else if (type === 'datapack') hint = '<span class="cc-hint">' + ic('info', 13) + ' Sunucunun dünyasına kurulur; oyunda /reload veya yeniden başlatma ile etkinleşir.</span>';
      else if (type === 'mod') hint = '<span class="cc-hint">' + ic('info', 13) + ' Modlar sunucunun mods/ klasörüne iner; bağlanan istemcide de aynı modlar gerekir.</span>';
      else hint = '<span class="cc-hint">' + ic('info', 13) + ' Eklentiler sunucunun plugins/ klasörüne iner; çalışırken değişiklik için yeniden başlat.</span>';
      ctxHtml = '<div class="content-ctx"><span class="cc-label">' + ic('server', 15) + ' Hedef sunucu</span>' +
        targetSel +
        '<span class="badge accent">' + esc(srv.software_label || srv.software) + '</span>' +
        '<span class="badge gray mono">MC ' + esc(srv.version || '') + '</span>' +
        '<span class="badge gray mono">' + dirLabel + '</span>' + serverStateBadge(srv) +
        '<span class="spacer"></span>' + hint +
        (type !== 'plugin' && inst ? '<button class="btn ghost sm" data-action="content-target-instance" title="Bu içerik türünü seçili örneğe hedefle">' + ic('layers', 14) + ' Örneğe geç</button>' : '') +
        '</div>';
    } else if (type === 'plugin') {
      const others = (S.boot.servers || []).filter((s) => s.local && !s.plugin_capable);
      ctxHtml = '<div class="content-ctx"><span class="cc-label">' + ic('server', 15) + ' Eklenti sunucusu</span>' +
        '<span class="cc-hint">' + (others.length
          ? 'Yerel sunucuların arasında Paper yazılımlı sunucu yok. Eklentiler yalnızca Paper sunucularda çalışır; sunucu ayarlarından yazılımı Paper yapabilir veya yeni bir Paper sunucusu oluşturabilirsin.'
          : 'Eklentiler yalnızca Paper yazılımlı yerel sunucularda çalışır. Önce bir Paper sunucusu oluştur.') + '</span>' +
        '<span class="spacer"></span><button class="btn soft sm" data-action="srv-new" data-software="paper">' + ic('plus', 14) + ' Paper sunucusu oluştur</button></div>';
    }
  } else if (inst) {
    let what = '';
    if (type === 'modpack') what = 'Paket kendi yükleyicisiyle yeni bir örnek olarak kurulur; bu örnek yalnızca uyumlu sürüm için temel alınır.';
    else if (type === 'mod' && !inst.supports_mods) what = 'Bu örnek Vanilla — mod kurulamaz.';
    else if (type === 'datapack') what = 'Etkin veri paketleri oyuna başlarken dünyaların datapacks klasörüne kopyalanır.';
    const srvTargets = (type === 'mod' || type === 'datapack') ? contentServers(type) : [];
    const srvBtn = srvTargets.length
      ? '<button class="btn ghost sm" data-action="content-target-server" data-id="' + esc(srvTargets[0].id) + '" title="Bu içeriği bir yerel sunucuya kur">' + ic('server', 14) + ' Sunucuya kur: ' + esc(srvTargets[0].name) + '</button>'
      : '';
    ctxHtml = '<div class="content-ctx"><span class="cc-label">' + ic('layers', 15) + ' Hedef</span>' +
      '<span><b>' + esc(inst.name) + '</b> · Minecraft ' + esc(inst.version) + '</span>' +
      '<span class="badge accent">' + esc(inst.loader_label) + '</span>' +
      (type !== 'modpack' ? '<span class="badge gray mono">' + esc(CONTENT_FOLDERS[type]) + '/</span>' : '') +
      (what ? '<span class="spacer"></span><span class="cc-hint">' + esc(what) + '</span>' : '') +
      srvBtn + '</div>';
  }

  const canTarget = serverMode ? !!srv : (!!inst && (type !== 'mod' || inst.supports_mods));
  const head = '<div class="page-head"><div><h1 class="page-title">İçerik</h1>' +
    '<p class="page-sub">Mod, mod paketi, kaynak paketi, shader, veri paketi ve eklentileri tek yerden kur, etkinleştir veya kaldır; örneklere ya da yerel sunuculara hedefleyebilirsin.</p></div>' +
    (canTarget || type === 'modpack' ? '<div class="head-actions">' +
      (canTarget && type !== 'modpack' ? '<button class="btn ghost" data-action="open-content-folder" data-type="' + type + '">' + ic('folder', 15) + ' ' + (serverMode && srv && type === 'datapack' ? esc(srv.level_name || 'world') + '/datapacks' : esc(CONTENT_FOLDERS[type])) + ' klasörü</button>' : '') +
      '<button class="btn ghost" id="contentUploadBtn" data-action="content-upload">' + ic('upload', 15) + ' Dosya yükle (' + CONTENT_ACCEPT[type] + ')</button>' +
      (canTarget && type !== 'modpack' ? '<button class="btn soft" data-action="open-mod-browser" data-type="' + type + '"' + (serverMode && srv ? ' data-server="' + esc(srv.id) + '"' : '') + '>' + ic('search', 15) + ' ' + esc(meta.label) + ' bul</button>' : '') +
      '</div>' : '') + '</div>';
  const top = head + contentTabsHtml() + ctxHtml;

  if (!inst && !serverMode) {
    return top + '<div class="panel"><div class="empty"><div class="empty-ic">' + ic(type === 'modpack' ? 'package' : meta.icon, 28) + '</div><h3>Örnek bulunamadı</h3>' +
      '<p>' + (type === 'modpack'
        ? 'Mod paketi kurmak için önce bir örnek oluştur; paket kendi yükleyicisiyle ayrı bir örnek olarak kurulur.'
        : esc(meta.label) + ' kurmak için önce bir örnek oluştur.') + '</p>' +
      '<button class="btn primary" data-action="new-instance">' + ic('plus', 15) + ' Örnek oluştur</button></div></div>';
  }
  if (type === 'plugin' && serverMode && !pluginServers().length) {
    return top + '<div class="panel"><div class="empty"><div class="empty-ic">' + ic('server', 28) + '</div><h3>Paper sunucusu gerekli</h3>' +
      '<p>Eklentiler yalnızca Paper yazılımlı yerel sunucularda çalışır. Birkaç tıkla yeni bir Paper sunucusu oluştur; ilk başlatmada Java ve Paper otomatik indirilir.</p>' +
      '<div class="pill-group" style="justify-content:center;margin-top:8px">' +
        '<button class="btn primary" data-action="srv-new" data-software="paper">' + ic('plus', 15) + ' Paper sunucusu oluştur</button>' +
        '<button class="btn ghost" data-action="goto-view" data-view="servers">' + ic('server', 15) + ' Sunuculara git</button>' +
      '</div></div></div>';
  }
  if (type === 'modpack') {
    const cards = '<div class="info-grid mp-cards">' +
      infoCard('search', 'Modrinth\'ten mod paketi bul', 'Hazır mod paketlerini (Fabulously Optimized, Better MC, Prominence...) Minecraft ' + esc(inst.version) + ' sürümüne göre ara. Paketi kurduğunda kendi yükleyicisiyle yeni bir örnek oluşturulur ve seçili örnek yapılır. Paket dosyaları internetten indirilir.',
        '<button class="btn primary sm" data-action="open-mod-browser" data-type="modpack">' + ic('search', 14) + ' Mod paketi ara</button>') +
      infoCard('upload', '.mrpack dosyası yükle', 'Modrinth\'ten indirdiğin <span class="mono">.mrpack</span> dosyasını seçerek kurabilirsin. Yükleme ve paket doğrulaması çevrimdışı çalışır; paketin içindeki dosyaların indirilmesi için internet gerekir.',
        '<button class="btn soft sm" data-action="content-upload">' + ic('upload', 14) + ' .mrpack dosyası seç</button>') +
      '</div>' +
      noticeHtml('info', 'Mod paketleri kurulu bir içerik listesi tutmaz: her paket kendi Minecraft sürümü, yükleyicisi ve modlarıyla <b>yeni bir örnek</b> olarak kurulur. Kurulan paketin modlarını, kaynak paketlerini ve shader\'larını yeni örneğin İçerik sekmelerinden yönetebilirsin.');
    return top + cards;
  }
  if (!serverMode && type === 'mod' && inst && !inst.supports_mods) {
    return top + '<div class="panel"><div class="empty">' +
      '<div class="empty-ic">' + ic('puzzle', 30) + '</div><h3>Bu örnek Vanilla — mod kurulamaz</h3>' +
      '<p>Mod kurmak için aynı Minecraft sürümüyle (<b>' + esc(inst.version) + '</b>) modlu bir örnek oluştur. ' +
      'Yeni örnek kendi mod klasörünü ayrı tutar; mevcut dünyaların ve ayarların etkilenmez. Kaynak paketi, shader ve veri paketlerini yukarıdaki sekmelerden bu örneğe kurabilirsin.</p>' +
      '<div class="pill-group" style="justify-content:center;margin-top:8px">' +
        '<button class="btn primary" data-action="new-modded-instance" data-loader="fabric">' + ic('sparkles', 15) + ' Fabric örneği oluştur</button>' +
        '<button class="btn soft" data-action="new-modded-instance" data-loader="forge">' + ic('zap', 15) + ' Forge örneği oluştur</button>' +
        '<button class="btn ghost" data-action="new-modded-instance" data-loader="neoforge">NeoForge</button>' +
        '<button class="btn ghost" data-action="new-modded-instance" data-loader="quilt">Quilt</button>' +
      '</div></div></div>';
  }
  if (!d || (S.contentLoading && S.contentLoading === currentContentKey())) {
    return top + '<div class="panel"><div class="loading-block"><span class="spinner"></span> ' + esc(meta.tab) + ' yükleniyor...</div></div>';
  }
  if (d.error) {
    return top + '<div class="panel"><div style="padding:16px">' + noticeHtml('danger', esc(meta.label) + ' listesi okunamadı: ' + esc(d.error),
      '<button class="btn soft sm" data-action="reload-content">' + ic('refresh', 14) + ' Tekrar dene</button>') + '</div></div>';
  }
  const items = d.items || [];
  const suggestions = (type === 'mod' && !serverMode && inst && inst.supports_mods) ? renderSuggestions(inst, Object.assign({}, d, { mods: items })) : '';
  let hint = '';
  if (type === 'datapack') hint = '<span class="cc-hint">' + ic('info', 13) + (serverMode ? ' Sunucunun dünyasına kurulur; /reload veya yeniden başlatma gerekir' : ' Oyun başlarken dünyalara kopyalanır') + '</span>';
  else if (type === 'shader') hint = '<span class="cc-hint">' + ic('info', 13) + ' Iris veya OptiFine ile etkinleştirilir</span>';
  else if (type === 'resourcepack') hint = '<span class="cc-hint">' + ic('info', 13) + ' Oyun içi Seçenekler\'den etkinleştirilir</span>';
  else if (type === 'mod' && serverMode) hint = '<span class="cc-hint">' + ic('info', 13) + ' Sunucunun mods/ klasöründe</span>';
  const installedSection =
    '<div class="sec-title">' + ic(meta.icon, 17) + ' Kurulu ' + esc(meta.plural) + ' <span class="badge gray" id="contentCount">' + items.length + '</span>' +
      (serverMode && srv ? ' <span class="badge accent">' + esc(srv.name) + '</span>' : '') +
      '<span class="spacer"></span>' + hint +
      '<div class="panel-search">' + ic('search', 14) + '<input class="input sm" data-input="installed-filter" value="' + esc(S.instFilter) + '" placeholder="Kurulu ' + esc(meta.plural) + ' arasında ara..."></div>' +
    '</div>' +
    '<div id="installedGrid">' + renderContentGrid(d) + '</div>';
  return top + suggestions + installedSection;
}

function renderContentGrid(d) {
  if (!d) return '';
  const type = d.type || S.contentType;
  const meta = contentTypeMeta(type);
  const items = d.items || [];
  const flt = S.instFilter.trim().toLowerCase();
  const list = items.filter((x) => !flt || (x.name || '').toLowerCase().includes(flt) || (x.author || '').toLowerCase().includes(flt) || (x.filename || '').toLowerCase().includes(flt));
  let emptyTxt = CONTENT_EMPTY[type] || CONTENT_EMPTY.mod;
  if (d.server_id) {
    if (type === 'mod') emptyTxt = ['Bu sunucuda henüz mod yok', 'Bu ' + (d.loader_label || d.server_software_label || 'Fabric') + ' sunucusuna henüz mod kurulmamış. Modrinth üzerinden sunucu sürümüne uygun modları arayıp kurabilir veya .jar dosyanı yükleyebilirsin; zorunlu bağımlılıklar otomatik indirilir.'];
    else if (type === 'datapack') emptyTxt = ['Bu sunucunun dünyasında henüz veri paketi yok', 'Modrinth üzerinden veri paketi bulabilir veya .zip dosyanı yükleyebilirsin. Paketler sunucunun dünyasının datapacks/ klasörüne iner; çalışırken /reload veya yeniden başlatma gerekir.'];
  }
  if (!items.length) {
    const extra = type === 'plugin' ? ' <span class="cc-hint">' + ic('info', 13) + ' Eklentiler yalnızca Paper sunucularda çalışır.</span>' : '';
    return '<div class="panel"><div class="empty"><div class="empty-ic">' + ic(meta.icon, 28) + '</div><h3>' + esc(emptyTxt[0]) + '</h3>' +
      '<p>' + esc(emptyTxt[1]) + '</p>' +
      '<div class="pill-group" style="justify-content:center;margin-top:8px">' +
        '<button class="btn primary" data-action="open-mod-browser" data-type="' + type + '"' + (d.server_id ? ' data-server="' + esc(d.server_id) + '"' : '') + '>' + ic('search', 15) + ' ' + esc(meta.label) + ' bul</button>' +
        '<button class="btn soft" data-action="content-upload">' + ic('upload', 15) + ' Dosya yükle (' + CONTENT_ACCEPT[type] + ')</button>' +
      '</div>' + extra + '</div></div>';
  }
  if (!list.length) {
    return '<div class="panel"><div class="empty"><div class="empty-ic">' + ic('search', 26) + '</div><h3>Sonuç yok</h3><p>"' + esc(S.instFilter) + '" ile eşleşen kurulu ' + esc(meta.label.toLowerCase()) + ' yok.</p></div></div>';
  }
  const urlPath = d.url_path || meta.urlPath;
  const loaderLabel = d.loader_label || (type === 'plugin' ? 'Paper' : (curInst() ? curInst().loader_label : ''));
  const linkBase = 'https://modrinth.com/' + urlPath + '/';
  return '<div class="mod-grid">' + list.map((x) => {
    const slug = x.slug || '';
    const link = slug ? '<a class="row-icon-btn" href="' + linkBase + esc(slug) + '" target="_blank" rel="noopener" title="Modrinth sayfası">' + ic('external', 15) + '</a>' : '';
    let srcLabel;
    if (x.source === 'local') srcLabel = 'Yerel dosya';
    else if (x.source === 'modpack') srcLabel = 'Mod paketi';
    else if (type === 'mod') srcLabel = loaderLabel;
    else srcLabel = x.project_id ? 'Modrinth' : meta.label;
    const title = x.name || x.filename;
    return '<div class="mod-card ' + (x.enabled ? '' : 'disabled') + '">' +
      '<div class="mc-head"><div class="mc-ic">' + iconHtml(x.name, x.icon_url) + '</div>' +
        '<div class="mc-title-wrap"><div class="mc-title">' + esc(title) + '</div>' +
        '<div class="mc-author">' + esc(x.author || 'Bilinmeyen yazar') + (x.version_number ? ' · v' + esc(x.version_number) : '') + '</div></div>' +
        '<label class="switch" title="' + (x.enabled ? 'Devre dışı bırak' : 'Etkinleştir') + '"><input type="checkbox" data-change="content-toggle" data-file="' + esc(x.filename) + '" ' + (x.enabled ? 'checked' : '') + '><span class="slider"></span></label>' +
      '</div>' +
      '<p class="mc-desc">' + esc(x.description || 'Bu içerik için açıklama yok.') + '</p>' +
      '<div class="mc-foot">' +
        '<span class="badge accent">' + esc(srcLabel) + '</span>' +
        '<span class="cat">' + fmtBytes(x.size) + '</span>' +
        (!x.enabled ? '<span class="badge amber">Devre dışı</span>' : '') +
        '<div class="mc-actions">' + link +
          '<button class="row-icon-btn" data-action="content-remove" data-file="' + esc(x.filename) + '" title="Kaldır">' + ic('trash', 15) + '</button>' +
        '</div>' +
      '</div></div>';
  }).join('') + '</div>';
}

function renderSuggestions(inst, m) {
  const cfg = S.boot.config;
  if (!cfg.ai_suggestions) return '';
  if (S.suggestionsLoading) {
    return '<div class="suggest-wrap"><div class="suggest-head">' + ic('sparkles', 16) + ' Akıllı öneriler <span class="muted">bu sürüm için popüler modlar aranıyor...</span></div></div>';
  }
  if (!S.suggestions || !S.suggestions.length) return '';
  const installed = new Set(m.mods.map((x) => x.project_id).filter(Boolean));
  const list = S.suggestions.filter((h) => !installed.has(h.project_id)).slice(0, 4);
  if (!list.length) return '';
  return '<div class="suggest-wrap"><div class="suggest-head">' + ic('sparkles', 16) + ' Akıllı öneriler ' +
    '<span class="muted">' + esc(inst.version) + ' · ' + esc(inst.loader_label) + ' için popüler</span></div>' +
    '<div class="suggest-strip">' + list.map((h) =>
      '<div class="suggest-card"><div class="mod-ic">' + iconHtml(h.title, h.icon_url) + '</div>' +
      '<div class="sc-info"><div class="sc-name">' + esc(h.title) + '</div><div class="sc-meta">' + fmtNum(h.downloads) + ' indirme · ' + esc(h.author || 'Modrinth') + '</div></div>' +
      '<button class="btn soft sm" data-action="suggest-install" data-project="' + esc(h.project_id) + '">Kur</button></div>').join('') +
    '</div></div>';
}

/* ================================================================= SERVERS */
function serverActionsHtml(s) {
  const st = s.local ? (s.state || 'stopped') : 'remote';
  const escId = esc(s.id);
  if (!s.local) {
    return '<button class="btn soft sm" data-action="join-server" data-address="' + esc(s.address) + '">' + ic('play', 13) + ' Katıl</button>' +
      '<button class="btn ghost sm" data-action="srv-remote-mods" data-id="' + escId + '" title="Bu uzak sunucuya katılırken kullanılacak istemci modlarını seçili örneğe kur. Uzak sunucuya dosya yüklenemez.">' + ic('puzzle', 14) + ' İstemci Modları</button>' +
      '<button class="row-icon-btn" data-action="server-copy" data-address="' + esc(s.address) + '" title="Adresi kopyala">' + ic('copy', 15) + '</button>' +
      '<button class="row-icon-btn" data-action="server-edit" data-id="' + escId + '" title="Sunucuyu düzenle">' + ic('edit', 15) + '</button>' +
      '<button class="row-icon-btn" data-action="server-remove" data-id="' + escId + '" title="Sunucuyu sil">' + ic('trash', 15) + '</button>';
  }
  let primary;
  if (st === 'starting') {
    primary = '<button class="btn soft sm" disabled><span class="spinner"></span> Başlatılıyor</button>' +
      '<button class="btn ghost sm" data-action="srv-stop" data-id="' + escId + '">İptal</button>';
  } else if (st === 'stopping') {
    primary = '<button class="btn soft sm" disabled><span class="spinner"></span> Durduruluyor</button>';
  } else if (st === 'running') {
    primary = '<button class="btn danger sm" data-action="srv-stop" data-id="' + escId + '">' + ic('stop', 13) + ' Durdur</button>' +
      '<button class="btn primary sm" data-action="join-server" data-address="' + esc(s.address) + '">' + ic('play', 13) + ' Katıl</button>';
  } else {
    primary = '<button class="btn primary sm" data-action="srv-start" data-id="' + escId + '">' + ic('play', 13) + ' Başlat</button>';
  }
  const addModBtn = '<button class="btn soft sm" data-action="srv-add-mod" data-id="' + escId + '" title="' +
    (s.supports_mods ? 'Bu ' + (s.software_label || 'Fabric') + ' sunucuya Modrinth\'ten mod ekle' : 'Vanilla ve Paper mod yükleyemez; Forge veya Fabric\'e geçerek mod ekleyebilirsin') + '">' +
    ic('plus', 14) + ' Mod Ekle</button>';
  const contentBtns = addModBtn +
    (s.supports_mods ? '<button class="btn ghost sm" data-action="srv-content" data-type="mod" data-id="' + escId + '" title="Sunucu modlarını listele, etkinleştir veya kaldır">' + ic('puzzle', 14) + ' Modlar</button>' : '') +
    (s.plugin_capable ? '<button class="btn ghost sm" data-action="srv-content" data-type="plugin" data-id="' + escId + '" title="Sunucu eklentilerini Modrinth\'ten kur, etkinleştir veya kaldır">' + ic('puzzle', 14) + ' Eklentiler</button>' : '') +
    '<button class="btn ghost sm" data-action="srv-content" data-type="datapack" data-id="' + escId + '" title="Sunucunun dünyasına veri paketi kur">' + ic('database', 14) + ' Veri Paketi</button>';
  return primary +
    '<button class="btn soft sm" data-action="srv-console" data-id="' + escId + '" title="Konsol ve günlük">' + ic('terminal', 14) + ' Konsol</button>' +
    contentBtns +
    '<button class="btn ghost sm" data-action="srv-settings" data-id="' + escId + '">' + ic('settings', 14) + ' Ayarlar</button>' +
    '<button class="row-icon-btn" data-action="server-copy" data-address="' + esc(s.address) + '" title="Adresi kopyala">' + ic('copy', 15) + '</button>' +
    '<button class="row-icon-btn" data-action="open-srv-folder" data-id="' + escId + '" title="Sunucu klasörünü aç">' + ic('folder', 15) + '</button>' +
    '<button class="row-icon-btn" data-action="srv-delete" data-id="' + escId + '" title="Sunucuyu sil">' + ic('trash', 15) + '</button>';
}

function serverSubHtml(s) {
  const st = s.state || 'stopped';
  const parts = [
    '<span class="badge accent">' + esc(s.software_label || 'Vanilla') + '</span>',
    '<span class="badge gray mono">MC ' + esc(s.version || '') + '</span>',
    '<span class="mono">' + esc(s.address || '') + '</span>',
    '<span>' + esc(s.ram || '2G') + ' RAM</span>',
  ];
  if (st === 'running') {
    parts.push('<span>PID ' + esc(s.pid != null ? s.pid : '-') + '</span>');
  } else if (st === 'stopped' && s.exit_code != null && s.exit_code !== 0) {
    parts.push('<span style="color:var(--warn)">son çıkış kodu ' + esc(s.exit_code) + '</span>');
  }
  if (s.online_mode) parts.push('<span class="badge green" title="online-mode=true: yalnızca orijinal (premium) hesaplar girebilir">Online mod</span>');
  else parts.push('<span class="badge amber" title="online-mode=false: orijinal olmayan (offline) istemciler de girebilir">Offline mod</span>');
  const cc = s.content_counts || {};
  if (cc.mod) parts.push('<span class="badge purple" title="Sunucunun mods/ klasöründeki mod sayısı">' + cc.mod + ' mod</span>');
  if (cc.plugin) parts.push('<span class="badge purple" title="Sunucunun plugins/ klasöründeki eklenti sayısı">' + cc.plugin + ' eklenti</span>');
  if (cc.datapack) parts.push('<span class="badge purple" title="' + esc((s.level_name || 'world') + '/datapacks') + ' klasöründeki veri paketi sayısı">' + cc.datapack + ' veri paketi</span>');
  if (s.level_name && s.level_name !== 'world') parts.push('<span class="badge gray mono" title="server.properties → level-name">dünya: ' + esc(s.level_name) + '</span>');
  return parts.join('<span class="dot"></span>');
}

function serverPingHtml(s) {
  const p = serverPing(s);
  if (!p || p.skipped) return '';
  if (!p.online) {
    return '<span class="badge red" title="Minecraft Server List Ping yanıtı">' + ic('alert', 11) + ' Çevrimdışı</span>' +
      (p.error ? '<span class="muted">' + esc(p.error) + '</span>' : '');
  }
  const parts = ['<span class="badge green" title="Sunucu canlı yanıt veriyor">' + ic('check', 11) + ' Çevrimiçi</span>'];
  if (p.version) parts.push('<span class="badge gray mono">' + esc(p.version) + '</span>');
  if (p.players_online != null && p.players_online >= 0) {
    const max = p.players_max != null && p.players_max >= 0 ? '/' + esc(p.players_max) : '';
    parts.push('<span class="badge purple" title="Sunucudan canlı okunan oyuncu sayısı">' + ic('user', 11) + ' ' + esc(p.players_online) + max + ' oyuncu</span>');
  }
  if (p.ping_ms != null && p.ping_ms >= 0) {
    const cls = p.ping_ms < 80 ? 'green' : p.ping_ms < 180 ? 'amber' : 'red';
    parts.push('<span class="badge ' + cls + ' mono" title="Server List Ping gecikmesi">' + esc(p.ping_ms) + ' ms</span>');
  }
  if (p.motd) parts.push('<span class="muted srv-motd" title="MOTD">' + esc(p.motd) + '</span>');
  return parts.join('<span class="dot"></span>');
}

function serverPingLineHtml(s) {
  const html = serverPingHtml(s);
  const busy = S.srvPingBusy && S.srvPingBusy[s.id];
  const content = html || (busy ? '<span class="muted"><span class="spinner"></span> Durum sorgulanıyor…</span>' : '');
  return '<div class="srv-ping" data-srv-ping="' + esc(s.id) + '"' + (content ? '' : ' hidden') + '>' + content + '</div>';
}

/* Canlı ping satırlarını tüm kartlarda (uzak + yerel) günceller. */
function applyServerPingsToDom() {
  if (!S.boot) return;
  const servers = S.boot.servers || [];
  for (const el of $$('[data-server-card]')) {
    const id = el.dataset.serverCard;
    const s = servers.find((x) => x.id === id);
    if (!s) continue;
    const ping = el.querySelector('[data-srv-ping]');
    if (!ping) continue;
    const busy = !!(S.srvPingBusy && S.srvPingBusy[s.id]);
    const sig = JSON.stringify(serverPing(s) || null) + '|' + (busy ? '1' : '0');
    if (ping.dataset.sig === sig) continue;
    ping.dataset.sig = sig;
    const html = serverPingHtml(s);
    ping.innerHTML = html || (busy ? '<span class="muted"><span class="spinner"></span> Durum sorgulanıyor…</span>' : '');
    ping.hidden = !ping.innerHTML;
  }
}

function serverCardHtml(s) {
  if (!s.local) {
    return '<div class="server-card" data-server-card="' + esc(s.id) + '">' +
      '<div class="srv-ic">' + ic('globe', 21) + '</div>' +
      '<div class="srv-info"><div class="srv-name">' + esc(s.name) + ' <span class="badge gray">Uzak</span></div>' +
      '<div class="srv-addr mono">' + esc(s.address) + '</div>' + serverPingLineHtml(s) + '</div>' +
      '<div class="srv-actions">' + serverActionsHtml(s) + '</div></div>';
  }
  const st = s.state || 'stopped';
  return '<div class="server-card local st-' + esc(st) + '" data-server-card="' + esc(s.id) + '">' +
    '<div class="srv-ic"><span class="srv-ic-ic">' + ic('server', 21) + '</span><span class="srv-dot ' + esc(st) + '"></span></div>' +
    '<div class="srv-info"><div class="srv-name">' + esc(s.name) + ' ' + serverStateBadge(s) +
      (s.motd ? ' <span class="muted srv-motd" title="MOTD">· ' + esc(s.motd) + '</span>' : '') + '</div>' +
      '<div class="srv-addr" data-srv-sub="' + esc(s.id) + '">' + serverSubHtml(s) + '</div>' + serverPingLineHtml(s) +
      '<div class="srv-dir mono" title="' + esc(s.directory || '') + '">' + esc(s.directory || '') + '</div></div>' +
    '<div class="srv-actions" data-srv-actions="' + esc(s.id) + '">' + serverActionsHtml(s) + '</div></div>';
}

/* Sunucu kartlarını sayfayı yeniden çizmeden (kaydırma/odak kaybı olmadan) günceller. */
function applyServerStatusToDom() {
  if (!S.boot) return;
  const servers = S.boot.servers || [];
  let changedCount = 0;
  for (const el of $$('[data-server-card]')) {
    const id = el.dataset.serverCard;
    const s = servers.find((x) => x.id === id);
    if (!s || !s.local) continue;
    const st = s.state || 'stopped';
    el.classList.remove('st-running', 'st-starting', 'st-stopping', 'st-stopped');
    el.classList.add('st-' + st);
    const badge = el.querySelector('[data-srv-state]');
    if (badge) {
      const info = serverStateInfo(s);
      badge.className = 'badge srv-state ' + info.cls;
      badge.dataset.srvKey = info.key;
      if (badge.textContent !== info.label) badge.textContent = info.label;
    }
    const dot = el.querySelector('.srv-dot');
    if (dot) dot.className = 'srv-dot ' + st;
    const sub = el.querySelector('[data-srv-sub]');
    const ccSig = JSON.stringify(s.content_counts || {});
    const subSig = st + '|' + (s.pid || '') + '|' + (s.online_mode ? '1' : '0') + '|' + (s.exit_code == null ? '' : s.exit_code) + '|' + ccSig + '|' + (s.level_name || '');
    if (sub && sub.dataset.sig !== subSig) {
      sub.dataset.sig = subSig;
      sub.innerHTML = serverSubHtml(s);
    }
    const ping = el.querySelector('[data-srv-ping]');
    if (ping) {
      const p = serverPing(s);
      const sig = JSON.stringify(p || null) + '|' + (S.srvPingBusy && S.srvPingBusy[s.id] ? '1' : '0');
      if (ping.dataset.sig !== sig) {
        ping.dataset.sig = sig;
        const html = serverPingHtml(s);
        ping.innerHTML = html || (S.srvPingBusy && S.srvPingBusy[s.id] ? '<span class="muted"><span class="spinner"></span> Durum sorgulanıyor…</span>' : '');
        ping.hidden = !ping.innerHTML;
      }
    }
    const act = el.querySelector('[data-srv-actions]');
    if (act) {
      const sig = st + '|' + (s.software || '') + '|' + (s.address || '') + '|' + (s.supports_mods ? '1' : '0') + (s.plugin_capable ? '1' : '0');
      if (act.dataset.sig !== sig) {
        act.dataset.sig = sig;
        act.innerHTML = serverActionsHtml(s);
        changedCount++;
      }
    }
  }
  void changedCount;
}

function renderServers() {
  const servers = S.boot.servers || [];
  const locals = servers.filter((s) => s.local);
  const remotes = servers.filter((s) => !s.local);
  const inst = curInst();
  const head = '<div class="page-head"><div><h1 class="page-title">Sunucular</h1>' +
    '<p class="page-sub">Kendi Minecraft sunucunu bu bilgisayarda kurup yönet (Vanilla, Paper, Fabric veya Forge), mod ya da eklenti ekle; istersen uzak sunucu adreslerini kaydet.</p></div>' +
    '<div class="head-actions"><button class="btn ghost" data-action="smp-guide">' + ic('info', 15) + ' SMP nasıl açılır?</button><button class="btn primary" data-action="srv-new">' + ic('plus', 15) + ' Yerel sunucu oluştur</button></div></div>';

  const localSection = '<div class="sec-title">' + ic('server', 17) + ' Yerel sunucular <span class="badge gray">' + locals.length + '</span>' +
    '<span class="spacer"></span><span class="cc-hint">Sunucu bu bilgisayarda arka planda çalışır; sekme kapansa da oyun açıkken yanıt verir.</span></div>' +
    (locals.length
      ? '<div class="srv-list">' + locals.map((s) => serverCardHtml(s)).join('') + '</div>'
      : '<div class="panel"><div class="empty" style="padding:26px 18px"><div class="empty-ic">' + ic('server', 26) + '</div>' +
        '<h3 style="font-size:15px">Henüz yerel sunucu yok</h3>' +
        '<p>Birkaç tıkla kendi sunucunu oluştur: Minecraft sürümünü, yazılımı (Vanilla / Paper / Fabric / Forge) ve portu seç. Gereken Java ve sunucu dosyaları ilk başlatmada otomatik indirilir. Forge veya Fabric seçersen <b>Mod Ekle</b> ile mod, Paper seçersen eklenti kurabilirsin.</p>' +
        '<button class="btn primary" data-action="srv-new">' + ic('plus', 15) + ' Yerel sunucu oluştur</button></div></div>');

  const remoteForm = '<div class="panel srv-remote-panel"><div class="panel-head" style="padding:14px 16px 0"><div class="panel-tabs"><span class="panel-tab active" style="cursor:default">' + ic('globe', 15) + ' Uzak sunucu ekle</span></div></div>' +
    '<div style="padding:12px 16px 16px"><div class="server-form">' +
      '<div class="field"><label>Sunucu adı</label><input class="input" id="srvName" placeholder="Ruzgar SMP" maxlength="30" autocomplete="off"></div>' +
      '<div class="field"><label>Sunucu adresi</label><input class="input" id="srvAddr" placeholder="play.ruzgarmc.com" maxlength="120" autocomplete="off" spellcheck="false"></div>' +
      '<button class="btn soft" data-action="server-add">' + ic('plus', 15) + ' Sunucu ekle</button></div>' +
      '<div class="hint" style="margin-top:8px">Buraya yalnızca <b>bağlanmak</b> istediğin uzak sunucuların adresini kaydedersin (ör. arkadaşının sunucusu, Hypixel). Kendi SMP\'ni açmak için üstteki <b>Yerel sunucu oluştur</b> ile sunucuyu bu bilgisayarda başlat; arkadaşların aynı ağdaysa <span class="mono">IP:25565</span>, uzaktaysa Radmin VPN / ZeroTier / Tailscale adresinle bağlanır. Uzak sunucuya mod yüklenemez; modlu bir sunucuya katılırken karttaki <b>İstemci Modları</b> seçili örneğe mod kurar.</div></div></div>';

  const remoteSection = remotes.length
    ? '<div class="sec-title" style="margin-top:22px">' + ic('globe', 17) + ' Uzak sunucular <span class="badge gray">' + remotes.length + '</span></div>' +
      '<div class="srv-list">' + remotes.map((s) => serverCardHtml(s)).join('') + '</div>'
    : '';
  const note = '<div style="margin-top:16px">' + noticeHtml('info',
    'Katıl butonu seçili örneği (<b>' + esc(inst ? inst.name + ' · ' + inst.version : 'örnek yok') + '</b>) doğrudan sunucuya bağlanacak şekilde başlatır. ' +
    'Modern sürümlerde Quick Play, eski sürümlerde --server parametresi kullanılır. Yerel sunucular varsayılan olarak <b>offline modda</b> (online-mode=false) oluşturulur; ' +
    'orijinal hesap zorunluluğu için sunucu ayarlarından online modu açabilirsin. <b>Mod ekleme:</b> her yerel sunucu kartındaki <b>Mod Ekle</b> düğmesi Forge ve Fabric sunucularda Modrinth mod tarayıcısını açar; Vanilla ve Paper sunucularda mod yüklenemeyeceğini söyleyip Forge veya Fabric\'e geçiş ya da yeni modlu sunucu seçeneği sunar (Fabric 1.14+ içindir; 1.12.2 dâhil eski sürümler için Forge kullanılır). Uzak sunucu kartlarındaki <b>İstemci Modları</b> düğmesi yalnızca seçili örneğe istemci modu kurar; uzak sunucuya dosya yüklenemez. ' +
    'Yerel sunucu yönetimi masaüstü (Windows / macOS) sürümündedir; Android ve iOS beta sürümlerinde sunucu barındırma yoktur.') + '</div>';
  return head + localSection + '<div style="margin-top:18px">' + remoteForm + '</div>' + remoteSection + note;
}

/* ================================================================ VERSIONS */
function versionTypeLabel(t) {
  return { release: 'Kararlı', snapshot: 'Snapshot', old_beta: 'Eski Beta', old_alpha: 'Eski Alpha' }[t] || t || 'Sürüm';
}
function filteredVersions() {
  const list = S.versions || [];
  const q = S.versionsQuery.trim().toLowerCase();
  return list.filter((v) => {
    if (S.versionsFilter === 'release' && v.type !== 'release') return false;
    if (S.versionsFilter === 'snapshot' && v.type !== 'snapshot') return false;
    if (S.versionsFilter === 'old' && !(v.type === 'old_beta' || v.type === 'old_alpha')) return false;
    if (S.versionsFilter === 'installed' && !v.installed) return false;
    if (q && !String(v.id).toLowerCase().includes(q)) return false;
    return true;
  });
}
function activeVerJob(vid) {
  return S.jobs.find((j) => j.kind === 'download' && j.title === vid + ' indiriliyor' && (j.status === 'queued' || j.status === 'running'));
}
function verRowsHtml() {
  const list = filteredVersions();
  if (!list.length) {
    return '<div class="empty"><div class="empty-ic">' + ic('search', 26) + '</div><h3>Sürüm bulunamadı</h3><p>Farklı bir arama veya filtre dene.</p></div>';
  }
  const shown = list.slice(0, S.versionsLimit);
  let html = shown.map((v) => {
    const job = activeVerJob(v.id);
    const actions = v.installed
      ? '<button class="btn sm primary" data-action="ver-play" data-version="' + esc(v.id) + '">' + ic('play', 13) + ' Oyna</button>' +
        '<button class="btn sm ghost" data-action="ver-download" data-version="' + esc(v.id) + '" title="Dosyaları doğrula / yeniden indir">' + ic('download', 13) + ' İndir</button>'
      : (job
        ? '<button class="btn sm soft" disabled><span class="spinner"></span> İndiriliyor</button>'
        : '<button class="btn sm primary" data-action="ver-download" data-version="' + esc(v.id) + '">' + ic('download', 13) + ' İndir</button>' +
          '<button class="btn sm soft" data-action="ver-play" data-version="' + esc(v.id) + '">' + ic('play', 13) + ' Oyna</button>');
    return '<div class="ver-row">' +
      '<span class="badge ver-type ' + esc(v.type) + '">' + esc(versionTypeLabel(v.type)) + '</span>' +
      '<span class="ver-id">' + esc(v.id) + '</span>' +
      (v.installed ? '<span class="badge green">' + ic('check', 11) + ' İndirildi</span>' : '') +
      '<span class="ver-date">' + fmtDate(v.releaseTime) + '</span>' +
      '<span class="spacer"></span>' +
      '<span class="ver-actions">' + actions + '</span></div>';
  }).join('');
  if (list.length > S.versionsLimit) {
    html += '<div class="ver-more"><button class="btn ghost" data-action="ver-more">Daha fazla göster (' + (list.length - S.versionsLimit) + ')</button></div>';
  }
  return html;
}
function renderVersions() {
  const head = '<div class="page-head"><div><h1 class="page-title">Minecraft Sürümleri</h1>' +
    '<p class="page-sub">Tüm sürümler tek yerde. İndir ya da tek tıkla başlat; Java ve kütüphaneler otomatik hazırlanır.</p></div>' +
    '<div class="head-actions"><button class="btn soft" data-action="new-instance">' + ic('plus', 15) + ' Yeni örnek</button></div></div>';
  if (!S.versions) {
    if (S.versionsLoading) return head + '<div class="panel"><div class="loading-block"><span class="spinner big"></span> Sürüm listesi alınıyor...</div></div>';
    if (S.versionsError) {
      return head + '<div class="panel"><div style="padding:18px">' + noticeHtml('danger',
        'Sürüm listesi alınamadı: ' + esc(S.versionsError),
        '<button class="btn soft sm" data-action="reload-versions">' + ic('refresh', 14) + ' Tekrar dene</button>') + '</div></div>';
    }
    return head + '<div class="panel"><div class="loading-block"><span class="spinner"></span> Yükleniyor...</div></div>';
  }
  const all = S.versions;
  const counts = {
    all: all.length,
    release: all.filter((v) => v.type === 'release').length,
    snapshot: all.filter((v) => v.type === 'snapshot').length,
    old: all.filter((v) => v.type === 'old_beta' || v.type === 'old_alpha').length,
    installed: all.filter((v) => v.installed).length,
  };
  const filters = [
    ['all', 'Tümü'], ['release', 'Kararlı'], ['snapshot', 'Snapshot'], ['old', 'Eski'], ['installed', 'İndirilenler'],
  ];
  const toolbar = '<div class="ver-toolbar"><div class="pill-group">' + filters.map((f) =>
    '<button class="pill-btn ' + (S.versionsFilter === f[0] ? 'active' : '') + '" data-action="ver-filter" data-filter="' + f[0] + '">' +
    f[1] + ' <span style="opacity:.6;font-weight:600">' + counts[f[0]] + '</span></button>').join('') + '</div>' +
    '<div class="search-wrap">' + ic('search', 15) + '<input class="input" data-input="versions-query" value="' + esc(S.versionsQuery) + '" placeholder="Sürüm ara (ör. 1.21.1)"></div></div>';
  return head + '<div class="ver-panel">' + toolbar + '<div id="verListWrap">' + verRowsHtml() + '</div></div>';
}
function updateVersionsList() {
  const wrap = document.getElementById('verListWrap');
  if (wrap) wrap.innerHTML = verRowsHtml();
}

/* =============================================================== DOWNLOADS */
function storageSegHtml(st) {
  if (!st) return '';
  const p = st.parts || {};
  const sum = (p.libraries || 0) + (p.assets || 0) + (p.versions || 0) + (p.instances || 0) + (p.runtimes || 0);
  const other = Math.max(0, (st.total || 0) - sum);
  const seg = (cls, val) => (val > 0 ? '<div class="sb-seg ' + cls + '" style="flex:' + Math.max(val, 1) + ' 1 0" title="' + fmtBytes(val) + '"></div>' : '');
  return '<div class="storage-bar">' + seg('sb-lib', p.libraries || 0) + seg('sb-assets', p.assets || 0) + seg('sb-vers', p.versions || 0) +
    seg('sb-inst', p.instances || 0) + seg('sb-run', p.runtimes || 0) + seg('sb-other', other) + '</div>';
}
function storageLegendHtml(st) {
  if (!st) return '';
  const p = st.parts || {};
  return '<div class="legend">' +
    '<span><i class="sb-lib" style="background:#38bdf8"></i>Kütüphaneler ' + fmtBytes(p.libraries || 0) + '</span>' +
    '<span><i style="background:#a78bfa"></i>Varlıklar ' + fmtBytes(p.assets || 0) + '</span>' +
    '<span><i style="background:#e879f9"></i>Sürümler ' + fmtBytes(p.versions || 0) + '</span>' +
    '<span><i style="background:#fbbf24"></i>Örnekler ' + fmtBytes(p.instances || 0) + '</span>' +
    '<span><i style="background:#34d399"></i>Java ' + fmtBytes(p.runtimes || 0) + '</span>' +
    '</div>';
}

function jobKindLabel(j) {
  const map = {
    download: 'İndirme', mod: 'Mod kurulumu', modpack: 'Mod paketi kurulumu', resourcepack: 'Kaynak paketi kurulumu',
    shader: 'Shader kurulumu', datapack: 'Veri paketi kurulumu', plugin: 'Eklenti kurulumu', server: 'Sunucu', launch: 'Oyun',
  };
  return map[j.kind] || j.kind;
}
const JOB_KIND_ICONS = {
  mod: 'puzzle', modpack: 'package', resourcepack: 'image', shader: 'sparkles', datapack: 'database',
  plugin: 'server', server: 'server', launch: 'play', download: 'download',
};
function jobCardHtml(j, full = true) {
  const active = j.status === 'queued' || j.status === 'running';
  const inGame = j.kind === 'launch' && j.phase === 'game' && active;
  const pct = j.percent != null ? clamp(j.percent, 0, 100) : null;
  const showBar = active && !inGame;
  const indet = showBar && pct == null;
  let icn = JOB_KIND_ICONS[j.kind] || 'download';
  if (j.status === 'done') icn = 'check';
  if (j.status === 'error' || j.status === 'cancelled') icn = 'x';
  const icClass = j.status === 'done' ? 'good' : (j.status === 'error' || j.status === 'cancelled') ? 'bad' : '';
  const logs = (j.logs || []).join('\n');
  const showLog = S.openLogs.has(j.id);
  const meta = [];
  if (showBar && pct != null) meta.push('<b>%' + Math.round(pct) + '</b>');
  if (j.total_files > 0) meta.push(j.done_files + '/' + j.total_files + ' dosya');
  if (j.total_bytes > 0 || j.done_bytes > 0) meta.push(fmtBytes(j.done_bytes) + ' / ' + fmtBytes(Math.max(j.total_bytes, j.done_bytes)));
  if (active && j.speed > 0) meta.push(fmtBytes(j.speed) + '/sn');
  if (inGame) meta.push('Oyun açık' + (j.result && j.result.pid ? ' · PID ' + j.result.pid : ''));
  if (!active && j.finished) meta.push(fmtTimeShort(j.finished));
  meta.push(jobKindLabel(j));
  const actions =
    (inGame ? '<button class="btn sm danger" data-action="stop-instance" data-instance="' + esc(j.instance_id) + '">' + ic('stop', 12) + ' Durdur</button>' : '') +
    (active && !inGame ? '<button class="btn sm ghost" data-action="job-cancel" data-id="' + esc(j.id) + '">İptal</button>' : '') +
    '<button class="btn sm ghost icon" data-action="job-log" data-id="' + esc(j.id) + '" title="Günlüğü göster/gizle">' + ic('terminal', 15) + '</button>';
  return '<div class="job-card ' + (active ? 'active' : '') + '">' +
    '<div class="job-head">' +
      '<div class="job-ic ' + icClass + '">' + (active && j.kind !== 'launch' ? '<span class="spinner"></span>' : ic(icn, 18)) + '</div>' +
      '<div class="job-info"><div class="job-title">' + esc(j.title) + '</div>' +
        '<div class="job-msg">' + esc(j.message || '') + (j.error ? ' — ' + esc(j.error) : '') + '</div></div>' +
      '<div class="job-actions">' + actions + '</div>' +
    '</div>' +
    (showBar ? '<div class="job-body"><div class="progress ' + (indet ? 'indeterminate' : '') + '"><div class="bar" style="width:' + (pct == null ? 0 : pct) + '%"></div></div>' +
      '<div class="job-meta">' + meta.join(' · ') + '</div></div>' : '') +
    (full && !showBar && meta.length ? '<div class="job-meta" style="margin-top:8px">' + meta.join(' · ') + '</div>' : '') +
    (showLog ? '<pre class="job-log" style="margin-top:10px">' + esc(logs || 'Günlük boş.') + '</pre>' : '') +
  '</div>';
}
function fmtTimeShort(ts) {
  try { return new Date(ts * 1000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return ''; }
}

function renderDownloads() {
  const active = S.jobs.filter((j) => j.status === 'queued' || j.status === 'running').sort((a, b) => (b.created || 0) - (a.created || 0));
  const finished = S.jobs.filter((j) => !(j.status === 'queued' || j.status === 'running'));
  const sys = S.boot.system || {};
  const st = S.storage;
  const cfg = S.boot.config || {};
  const head = '<div class="page-head"><div><h1 class="page-title">İndirmeler</h1>' +
    '<p class="page-sub">İndirme kuyruğu, Java çalışma zamanı ve PC kurulum bilgileri. Her şey otomatik yönetilir.</p></div>' +
    '<div class="head-actions"><button class="btn ghost" data-action="open-folder" data-target="game">' + ic('folder', 15) + ' Oyun klasörü</button></div></div>';

  const activeHtml = active.length
    ? active.map((j) => jobCardHtml(j, true)).join('')
    : '<div class="panel"><div class="empty" style="padding:24px"><div class="empty-ic" style="width:48px;height:48px;border-radius:15px">' + ic('check', 22) + '</div>' +
      '<h3 style="font-size:15px">Aktif indirme yok</h3><p>Sürümler sayfasından bir sürüm indirebilir, İçerik sayfasından mod/paket kurabilir veya Sunucular sayfasından sunucu başlatabilirsin.</p></div></div>';

  const finishedHtml = finished.length
    ? '<div class="job-list">' + finished.map((j) => jobCardHtml(j, false)).join('') + '</div>'
    : '<div class="panel"><div class="empty" style="padding:22px"><p>Henüz tamamlanmış bir iş yok.</p></div></div>';

  const javaLine = sys.java
    ? '<div class="kv"><span class="k">Sistem Java\'sı</span><span class="v">Java ' + sys.java.major + ' · <span class="mono">' + esc(sys.java.path) + '</span></span></div>'
    : '<div class="kv"><span class="k">Sistem Java\'sı</span><span class="v">Bulunamadı — otomatik indirilecek</span></div>';
  const runtimes = (sys.runtimes || []).length
    ? (sys.runtimes || []).map((r) => '<span class="badge green">' + esc(r) + '</span>').join(' ')
    : '<span class="muted">Henüz indirilmedi (gerektiğinde otomatik indirilir)</span>';
  const javaCard = infoCard('zap', 'Java ve çalışma zamanı',
    'Her Minecraft sürümü kendi Java sürümüne ihtiyaç duyar (ör. eski sürümler Java 8, yeni sürümler Java 21/25). ' +
    'Sistemde uygun Java yoksa Mojang\'ın resmi çalışma zamanı otomatik indirilir ve oyun klasöründe saklanır.',
    '<div style="margin-top:6px">' + javaLine +
    '<div class="kv"><span class="k">Platform</span><span class="v mono">' + esc(sys.platform || '-') + '</span></div>' +
    '<div class="kv"><span class="k">İndirilen runtime\'lar</span><span class="v">' + runtimes + '</span></div></div>');

  const repo = cfg.repo_url || '';
  const repoBtn = repo
    ? '<a class="btn soft sm" href="' + esc(repo) + '/releases" target="_blank" rel="noopener">' + ic('external', 14) + ' GitHub Releases</a>'
    : '<a class="btn ghost sm" href="https://github.com" target="_blank" rel="noopener">' + ic('external', 14) + ' GitHub</a>';
  const pcCard = infoCard('package', 'PC\'ler için kurulum',
    '<b>RuzgarMC.bat</b> dosyasına çift tıkla; Python yoksa bile kurulum için yönlendirilir. ' +
    'Java, kütüphaneler, varlıklar ve modlar ilk başlatmada bu bilgisayara otomatik indirilir. ' +
    'Başka bir PC\'ye taşımak için GitHub Releases sayfasındaki zip dosyasını indirip klasöre çıkarman yeterli.',
    '<div class="link-row">' + repoBtn +
    '<button class="btn ghost sm" data-action="open-folder" data-target="game">' + ic('folder', 14) + ' Oyun klasörünü aç</button>' +
    '<span class="badge accent">v' + esc(S.boot.version) + '</span></div>');

  const storageCard = infoCard('database', 'Depolama',
    'Toplam oyun klasörü boyutu: <b>' + (st ? fmtBytes(st.total) : '...') + '</b> · <span class="mono">' + esc(S.boot.system.game_dir) + '</span>',
    (st ? storageSegHtml(st) + storageLegendHtml(st) : '<div class="loading-block" style="padding:10px"><span class="spinner"></span></div>') +
    '<div class="link-row" style="margin-top:10px"><button class="btn ghost sm" data-action="storage-refresh">' + ic('refresh', 14) + ' Yenile</button>' +
    '<button class="btn ghost sm" data-action="open-settings-section" data-section="storage">' + ic('settings', 14) + ' Depolama ayarları</button></div>');

  return head +
    '<div class="dl-section"><h3 class="dl-h">' + ic('download', 17) + ' Aktif işler <span class="cnt">' + active.length + '</span></h3>' + activeHtml + '</div>' +
    '<div class="dl-section"><h3 class="dl-h">' + ic('clock', 17) + ' Son işler <span class="cnt">' + finished.length + '</span></h3>' + finishedHtml + '</div>' +
    '<div class="dl-section"><h3 class="dl-h">' + ic('zap', 17) + ' Sistem ve PC kurulumu</h3><div class="info-grid">' + javaCard + pcCard + storageCard + '</div></div>';
}
