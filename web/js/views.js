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
      infoCard('puzzle', '3 · Modlarını kur', 'Modlar sayfasından Modrinth üzerindeki tüm modları sürümüne ve yükleyicine göre ara; bağımlılıklarla birlikte tek tıkla kur.', '<button class="btn ghost sm" data-action="new-modded-instance" data-loader="fabric">' + ic('sparkles', 14) + ' Fabric örneği oluştur</button>') +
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
      '<button class="btn soft sm" data-action="open-mod-browser">' + ic('plus', 14) + ' Mod bul</button></div>';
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
          '<button class="btn soft" data-action="open-mod-browser">' + ic('plus', 15) + ' Mod bul</button></div>';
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
      body = '<div class="mod-list">' + servers.map((s) =>
        '<div class="mod-row"><div class="srv-ic" style="width:40px;height:40px;border-radius:12px">' + ic('server', 18) + '</div>' +
        '<div class="mod-info"><div class="mod-name">' + esc(s.name) + '</div><div class="mod-meta mono">' + esc(s.address) + '</div></div>' +
        '<div class="mod-actions"><button class="btn soft sm" data-action="join-server" data-address="' + esc(s.address) + '">' + ic('play', 13) + ' Katıl</button></div></div>').join('') + '</div>';
    }
  } else if (tab === 'screenshots') {
    if (!shots) body = '<div class="loading-block"><span class="spinner"></span> Ekran görüntüleri yükleniyor...</div>';
    else if (!shots.length) body = '<div class="empty"><div class="empty-ic">' + ic('image', 28) + '</div><h3>Henüz ekran görüntüsü yok</h3><p>Oyun içinde F2 tuşuyla ekran görüntüsü aldığında burada görünür.</p></div>';
    else body = '<div class="shot-grid">' + shots.map((s) =>
      '<a class="shot" href="' + esc(s.url) + '" target="_blank" title="' + esc(s.name) + '"><img src="' + esc(s.url) + '" alt="' + esc(s.name) + '" loading="lazy"><span>' + esc(s.name) + '</span></a>').join('') + '</div>';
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

/* ==================================================================== MODS */
function renderMods() {
  const inst = curInst();
  if (!inst) {
    return '<div class="page-head"><div><h1 class="page-title">Modlar</h1><p class="page-sub">Mod kurabilmek için önce bir örnek oluştur.</p></div></div>' +
      '<div class="panel"><div class="empty"><div class="empty-ic">' + ic('puzzle', 28) + '</div><h3>Örnek bulunamadı</h3>' +
      '<p>Fabric veya Forge örneği oluşturarak binlerce moda erişebilirsin.</p>' +
      '<button class="btn primary" data-action="new-instance">' + ic('plus', 15) + ' Örnek oluştur</button></div></div>';
  }
  const m = (S.modsData && S.modsData.instance_id === inst.id) ? S.modsData : null;
  const head = '<div class="page-head"><div><h1 class="page-title">Modlar</h1>' +
    '<p class="page-sub">' + esc(inst.name) + ' · Minecraft ' + esc(inst.version) + ' · ' + esc(inst.loader_label) +
    (inst.supports_mods ? ' · <span style="color:var(--accent)">Modrinth bağlı</span>' : ' · modsuz') + '</p></div>' +
    '<div class="head-actions">' +
      (inst.supports_mods ? '<button class="btn ghost" data-action="open-folder" data-target="mods">' + ic('folder', 15) + ' Mod klasörü</button>' : '') +
      (inst.supports_mods ? '<button class="btn soft" data-action="open-mod-browser">' + ic('plus', 15) + ' Mod bul</button>' : '') +
    '</div></div>';
  if (!inst.supports_mods) {
    return head + '<div class="panel"><div class="empty">' +
      '<div class="empty-ic">' + ic('puzzle', 30) + '</div><h3>Bu örnek Vanilla — mod kurulamaz</h3>' +
      '<p>Mod kurmak için aynı Minecraft sürümüyle (<b>' + esc(inst.version) + '</b>) modlu bir örnek oluştur. ' +
      'Yeni örnek kendi mod klasörünü ayrı tutar; mevcut dünyaların ve ayarların etkilenmez.</p>' +
      '<div class="pill-group" style="justify-content:center;margin-top:8px">' +
        '<button class="btn primary" data-action="new-modded-instance" data-loader="fabric">' + ic('sparkles', 15) + ' Fabric örneği oluştur</button>' +
        '<button class="btn soft" data-action="new-modded-instance" data-loader="forge">' + ic('zap', 15) + ' Forge örneği oluştur</button>' +
        '<button class="btn ghost" data-action="new-modded-instance" data-loader="neoforge">NeoForge</button>' +
        '<button class="btn ghost" data-action="new-modded-instance" data-loader="quilt">Quilt</button>' +
      '</div></div></div>';
  }
  if (!m) {
    return head + '<div class="panel"><div class="loading-block"><span class="spinner"></span> Modlar yükleniyor...</div></div>';
  }
  const suggestions = renderSuggestions(inst, m);
  const installedSection =
    '<div class="sec-title">' + ic('puzzle', 17) + ' Kurulu modlar <span class="badge gray">' + m.mods.length + '</span>' +
      '<span class="spacer"></span>' +
      '<div class="panel-search">' + ic('search', 14) + '<input class="input sm" data-input="installed-filter" value="' + esc(S.instFilter) + '" placeholder="Kurulu modlarda ara..."></div>' +
    '</div>' +
    '<div id="installedGrid">' + renderInstalledGrid(m) + '</div>';
  return head + suggestions + installedSection;
}

function renderInstalledGrid(m) {
  const flt = S.instFilter.trim().toLowerCase();
  const list = m.mods.filter((x) => !flt || (x.name || '').toLowerCase().includes(flt) || (x.author || '').toLowerCase().includes(flt) || (x.filename || '').toLowerCase().includes(flt));
  if (!m.mods.length) {
    return '<div class="panel"><div class="empty"><div class="empty-ic">' + ic('puzzle', 28) + '</div><h3>Henüz mod yok</h3>' +
      '<p>Bu örneğe henüz mod kurulmamış. Modrinth üzerinden sürümüne uygun modları arayıp tek tıkla kurabilirsin; zorunlu bağımlılıklar otomatik kurulur.</p>' +
      '<button class="btn primary" data-action="open-mod-browser">' + ic('plus', 15) + ' Mod bul</button></div></div>';
  }
  if (!list.length) {
    return '<div class="panel"><div class="empty"><div class="empty-ic">' + ic('search', 26) + '</div><h3>Sonuç yok</h3><p>"' + esc(S.instFilter) + '" ile eşleşen kurulu mod yok.</p></div></div>';
  }
  const loaderLabel = (m && m.loader_label) || 'Mod';
  return '<div class="mod-grid">' + list.map((x) => {
    const slug = x.slug || '';
    const link = slug ? '<a class="row-icon-btn" href="https://modrinth.com/mod/' + esc(slug) + '" target="_blank" rel="noopener" title="Modrinth sayfası">' + ic('external', 15) + '</a>' : '';
    return '<div class="mod-card ' + (x.enabled ? '' : 'disabled') + '">' +
      '<div class="mc-head"><div class="mc-ic">' + iconHtml(x.name, x.icon_url) + '</div>' +
        '<div class="mc-title-wrap"><div class="mc-title">' + esc(x.name) + '</div>' +
        '<div class="mc-author">' + esc(x.author || 'Bilinmeyen yazar') + (x.version_number ? ' · v' + esc(x.version_number) : '') + '</div></div>' +
        '<label class="switch" title="' + (x.enabled ? 'Devre dışı bırak' : 'Etkinleştir') + '"><input type="checkbox" data-change="toggle-mod" data-file="' + esc(x.filename) + '" ' + (x.enabled ? 'checked' : '') + '><span class="slider"></span></label>' +
      '</div>' +
      '<p class="mc-desc">' + esc(x.description || 'Bu mod için açıklama yok.') + '</p>' +
      '<div class="mc-foot">' +
        '<span class="badge accent">' + esc(loaderLabel) + '</span>' +
        '<span class="cat">' + fmtBytes(x.size) + '</span>' +
        (!x.enabled ? '<span class="badge amber">Devre dışı</span>' : '') +
        '<div class="mc-actions">' + link +
          '<button class="row-icon-btn" data-action="remove-mod" data-file="' + esc(x.filename) + '" title="Modu kaldır">' + ic('trash', 15) + '</button>' +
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
function renderServers() {
  const servers = S.boot.servers || [];
  const inst = curInst();
  const head = '<div class="page-head"><div><h1 class="page-title">Sunucular</h1>' +
    '<p class="page-sub">Sık girdiğin sunucuları kaydet; tek tıkla doğrudan bağlan.</p></div></div>';
  const form = '<div class="server-form">' +
    '<div class="field"><label>Sunucu adı</label><input class="input" id="srvName" placeholder="Ruzgar SMP" maxlength="30" autocomplete="off"></div>' +
    '<div class="field"><label>Sunucu adresi</label><input class="input" id="srvAddr" placeholder="play.ruzgarmc.com" maxlength="120" autocomplete="off" spellcheck="false"></div>' +
    '<button class="btn primary" data-action="server-add">' + ic('plus', 15) + ' Sunucu ekle</button></div>';
  if (!servers.length) {
    return head + form + '<div class="panel"><div class="empty"><div class="empty-ic">' + ic('server', 28) + '</div><h3>Henüz sunucu eklenmedi</h3>' +
      '<p>Yukarıdaki alanlara sunucu adını ve adresini yazıp ekle. Kaydettiğin sunuculara ana sayfadaki hızlı bağlantıdan da katılabilirsin.</p></div></div>';
  }
  const cards = servers.map((s) =>
    '<div class="server-card"><div class="srv-ic">' + ic('server', 21) + '</div>' +
    '<div class="srv-info"><div class="srv-name">' + esc(s.name) + '</div><div class="srv-addr">' + esc(s.address) + '</div></div>' +
    '<div class="srv-actions">' +
      '<button class="btn soft sm" data-action="join-server" data-address="' + esc(s.address) + '">' + ic('play', 13) + ' Katıl</button>' +
      '<button class="row-icon-btn" data-action="server-copy" data-address="' + esc(s.address) + '" title="Adresi kopyala" style="color:var(--muted)">' + ic('copy', 15) + '</button>' +
      '<button class="row-icon-btn" data-action="server-remove" data-id="' + esc(s.id) + '" title="Sunucuyu sil">' + ic('trash', 15) + '</button>' +
    '</div></div>').join('');
  return head + form + '<div class="server-grid">' + cards + '</div>' +
    '<div style="margin-top:16px">' + noticeHtml('info',
      'Katıl butonu seçili örneği (<b>' + esc(inst ? inst.name + ' · ' + inst.version : 'örnek yok') + '</b>) doğrudan sunucuya bağlanacak şekilde başlatır. ' +
      'Modern sürümlerde Quick Play, eski sürümlerde --server parametresi kullanılır.') + '</div>';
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
  return { download: 'İndirme', mod: 'Mod kurulumu', launch: 'Oyun' }[j.kind] || j.kind;
}
function jobCardHtml(j, full = true) {
  const active = j.status === 'queued' || j.status === 'running';
  const inGame = j.kind === 'launch' && j.phase === 'game' && active;
  const pct = j.percent != null ? clamp(j.percent, 0, 100) : null;
  const showBar = active && !inGame;
  const indet = showBar && pct == null;
  let icn = 'download';
  if (j.kind === 'mod') icn = 'puzzle';
  if (j.kind === 'launch') icn = 'play';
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
      '<h3 style="font-size:15px">Aktif indirme yok</h3><p>Sürümler sayfasından bir sürüm indirebilir veya Modlar sayfasından mod kurabilirsin.</p></div></div>';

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
