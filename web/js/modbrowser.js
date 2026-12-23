'use strict';
/* ==========================================================================
   RuzgarMC Launcher 2.0 — İçerik tarayıcısı (Modrinth: mod, mod paketi,
   kaynak paketi, shader, veri paketi, eklenti)
   ========================================================================== */

const MB_SORTS = [
  ['relevance', 'En alakalı'], ['downloads', 'En çok indirilen'], ['follows', 'En çok takip edilen'],
  ['newest', 'En yeni'], ['updated', 'Son güncellenen'],
];

const MB_TYPE_META = {
  mod: {
    title: 'Mod Bul', icon: 'puzzle', defaultLabel: 'Kur', installLabel: 'Kur',
    placeholder: 'Mod ara: sodium, jei, minimap, twilight forest...',
  },
  modpack: {
    title: 'Mod Paketi Bul', icon: 'package', defaultLabel: 'Oluştur', installLabel: 'Paketi kur',
    placeholder: 'Mod paketi ara: fabulously optimized, better mc, prominence...',
  },
  resourcepack: {
    title: 'Kaynak Paketi Bul', icon: 'image', defaultLabel: 'Kur', installLabel: 'Kur',
    placeholder: 'Kaynak paketi ara: faithful, fresh animations, stay true...',
  },
  shader: {
    title: 'Shader Bul', icon: 'sparkles', defaultLabel: 'Kur', installLabel: 'Kur',
    placeholder: 'Shader ara: complementary, bsl, bliss, makeup...',
  },
  datapack: {
    title: 'Veri Paketi Bul', icon: 'database', defaultLabel: 'Kur', installLabel: 'Kur',
    placeholder: 'Veri paketi ara: terralith, incendi, veinminer...',
  },
  plugin: {
    title: 'Eklenti Bul', icon: 'server', defaultLabel: 'Kur', installLabel: 'Kur',
    placeholder: 'Eklenti ara: veinminer, essentials, luckperms, worldedit...',
  },
};

const MB_NOTES = {
  mod: 'Kur dediğinde seçilen sürüm ve zorunlu bağımlılıkları örneğinin <span class="mono">mods/</span> klasörüne (ya da hedef bir Fabric / Forge sunucusuysa sunucunun <span class="mono">mods/</span> klasörüne) indirilir. Mevcut dünyaların etkilenmez; modu dilediğin zaman devre dışı bırakabilirsin. Sunucu çalışırken kurarsan değişikliğin etkili olması için sunucuyu yeniden başlatman gerekir.',
  resourcepack: 'Kur dediğinde seçilen paket örneğinin <span class="mono">resourcepacks/</span> klasörüne indirilir. Oyun içinde <b>Seçenekler → Kaynak Paketleri</b> bölümünden etkinleştirilir. Bazı paketler ek mod (ör. Continuity, Entity Texture Features) isteyebilir.',
  shader: 'Kur dediğinde paket örneğinin <span class="mono">shaderpacks/</span> klasörüne indirilir. Oyun içinde <b>Iris</b> (Fabric/NeoForge) veya <b>OptiFine</b> shader ayarlarından etkinleştirilir; bu modlardan biri kurulu değilse shader çalışmaz.',
  datapack: 'Örnekte kuruluysa paket örneğinin <span class="mono">datapacks/</span> klasörüne indirilir ve oyuna başlarken mevcut dünyaların <span class="mono">datapacks/</span> klasörüne kopyalanır. Hedef bir sunucuysa doğrudan sunucunun dünyasının <span class="mono">datapacks/</span> klasörüne iner. Yeni bir dünyada oyun içinden <span class="mono">/datapack enable</span> ile etkinleştirebilirsin; sunucu çalışırken <span class="mono">/reload</span> veya yeniden başlatma gerekir.',
  plugin: 'Kur dediğinde eklenti ve zorunlu bağımlılıkları seçili Paper sunucusunun <span class="mono">plugins/</span> klasörüne indirilir. Sunucu çalışırken kurarsan değişikliğin etkili olması için sunucuyu yeniden başlatman gerekir.',
  modpack: 'Kur dediğinde paketin <span class="mono">modrinth.index.json</span> dosyası okunur; Minecraft sürümü ve yükleyici (Fabric / Forge / Quilt / NeoForge) paketten alınır, dosyalar internetten indirilir ve <b>yeni bir örnek</b> oluşturulup seçilir. Mevcut örneklerin ve dünyaların değişmez.',
};

function mbType() {
  const st = S.modBrowser;
  return (st && MB_TYPE_META[st.type]) ? st.type : (st && st.type) || S.contentType || 'mod';
}
function mbMeta(st) {
  return MB_TYPE_META[(st && st.type) || 'mod'] || MB_TYPE_META.mod;
}
function mbServerTarget(st) {
  return !!(st && st.serverId && (st.type === 'plugin' || st.type === 'mod' || st.type === 'datapack'));
}
function mbCtxQuery(st) {
  const p = new URLSearchParams();
  p.set('type', st.type);
  if (mbServerTarget(st)) p.set('server', st.serverId || '');
  else p.set('instance', st.instId || '');
  return p.toString();
}
function mbCardBadge(st) {
  if (st.type === 'mod') return st.loaderLabel || '';
  if (st.type === 'plugin') return 'Paper';
  if (st.type === 'shader') return 'Iris / OptiFine';
  if (st.type === 'datapack') return 'Veri paketi';
  if (st.type === 'resourcepack') return 'Kaynak paketi';
  if (st.type === 'modpack') return 'Yeni örnek';
  return '';
}
function mbSubHtml(st) {
  const t = st.type;
  if (t === 'mod' && st.remoteName && !st.serverId) {
    return '<b>' + esc(st.remoteName) + '</b> uzak sunucusuna katılırken kullanılacak istemci modları · Seçili örnek: <b>' + esc(st.targetName) + '</b> · Minecraft ' + esc(st.mc) + ' · ' + esc(st.loaderLabel || 'Vanilla') +
      ' — modlar seçili örneğin <span class="mono">mods/</span> klasörüne kurulur.';
  }
  if (t === 'plugin') {
    return '<b>' + esc(st.targetName) + '</b> · Paper ' + esc(st.mc) +
      ' — yalnızca bu sunucu sürümüne uygun eklentiler listelenir; zorunlu bağımlılıklar otomatik kurulur.';
  }
  if (st.serverId && t === 'mod') {
    return '<b>' + esc(st.targetName) + ' sunucusu</b> · Minecraft ' + esc(st.mc) + ' · ' + esc(st.loaderLabel || 'Fabric') +
      ' — yalnızca bu sunucu sürümüne uygun modlar listelenir; dosyalar sunucunun <span class="mono">mods/</span> klasörüne kurulur, zorunlu bağımlılıklar otomatik indirilir.';
  }
  if (st.serverId && t === 'datapack') {
    return '<b>' + esc(st.targetName) + ' sunucusu</b> · Minecraft ' + esc(st.mc) + ' · ' + esc(st.loaderLabel || 'Sunucu') +
      ' — bu sürümle uyumlu veri paketleri listelenir; dosyalar sunucunun dünyasının <span class="mono">datapacks/</span> klasörüne kurulur.';
  }
  if (t === 'modpack') {
    return 'Minecraft <b>' + esc(st.mc) + '</b> · tüm yükleyiciler — bu sürümle uyumlu mod paketleri listelenir. ' +
      'Paketi kurduğunda kendi Minecraft sürümü ve yükleyicisiyle <b>yeni bir örnek</b> oluşturulur ve seçilir.';
  }
  if (t === 'resourcepack') {
    return '<b>' + esc(st.targetName) + '</b> · Minecraft ' + esc(st.mc) + ' · ' + esc(st.loaderLabel) +
      ' — yalnızca bu sürümle uyumlu kaynak paketleri listelenir; yükleyiciden bağımsızdır.';
  }
  if (t === 'shader') {
    return '<b>' + esc(st.targetName) + '</b> · Minecraft ' + esc(st.mc) +
      ' — shader paketleri listelenir. Shader\'ların çalışması için oyunda <b>Iris</b> (Fabric/NeoForge) veya <b>OptiFine</b> kurulu olmalıdır.';
  }
  if (t === 'datapack') {
    return '<b>' + esc(st.targetName) + '</b> · Minecraft ' + esc(st.mc) + ' · ' + esc(st.loaderLabel) +
      ' — bu sürümle uyumlu veri paketleri listelenir. Etkin veri paketleri oyuna başlarken dünyalara kopyalanır.';
  }
  return '<b>' + esc(st.targetName) + '</b> · Minecraft ' + esc(st.mc) + ' · ' + esc(st.loaderLabel) +
    ' — yalnızca bu sürüm ve yükleyiciyle uyumlu modlar listelenir, zorunlu bağımlılıklar otomatik kurulur.';
}

function openModBrowser(opts = {}) {
  const type = (opts.type && MB_TYPE_META[opts.type]) ? opts.type : (S.contentType || 'mod');
  const meta = MB_TYPE_META[type] || MB_TYPE_META.mod;
  let st;
  const serverId = (type === 'mod' || type === 'plugin' || type === 'datapack')
    ? (opts.server || ((type === 'plugin' || opts.context) ? effectiveContentServer(type) : '')) : '';
  if (serverId) {
    const srv = srvById(serverId);
    if (type === 'plugin') {
      if (!srv || !srv.plugin_capable) {
        toast('Eklentiler için önce Paper yazılımlı bir yerel sunucu oluştur.', 'error', 4200);
        return;
      }
    } else if (type === 'mod') {
      if (!srv || !srv.supports_mods) {
        toast('Sunucu modları için Fabric veya Forge yazılımlı bir yerel sunucu gerekir.', 'error', 4200);
        return;
      }
    } else if (!srv) {
      toast('Hedef sunucu bulunamadı.', 'error', 3800);
      return;
    }
    st = {
      type, instId: '', serverId: srv.id, targetName: srv.name || 'Sunucu',
      mc: srv.version || '',
      loaderLabel: type === 'plugin' ? 'Paper' : (srv.software_label || (type === 'mod' ? (srv.software === 'forge' ? 'Forge' : 'Fabric') : '')),
    };
  } else {
    const inst = curInst();
    if (!inst) { openCreateInstance({ loader: 'fabric' }); return; }
    if (type === 'mod' && !inst.supports_mods) {
      notify('Bu örnek Vanilla. Mod kurmak için ' + inst.version + ' sürümüyle modlu bir örnek açılıyor...', 'info', 2800);
      openCreateInstance({ loader: 'fabric', version: inst.version, name: '' });
      return;
    }
    st = {
      type, instId: inst.id, serverId: '', targetName: inst.name || 'Örnek',
      mc: inst.version || '', loaderLabel: inst.loader_label || '',
    };
  }
  st.query = opts.query || '';
  st.remoteName = (type === 'mod' && !st.serverId) ? (opts.remoteName || '') : '';
  st.index = 'relevance'; st.limit = 24;
  st.hits = []; st.total = 0; st.loading = false; st.error = null; st.reqSeq = 0;
  st.detail = null; st.detailId = null; st.detailLoading = false; st.detailError = null;
  st.installs = {};
  S.modBrowser = st;
  renderModBrowserModal();
  runModSearch(true);
  const inp = document.getElementById('mbQuery');
  if (inp) { inp.focus(); inp.select(); }
}

function renderModBrowserModal() {
  const st = S.modBrowser;
  if (!st) return;
  const meta = mbMeta(st);
  const sorts = MB_SORTS.map((s) => '<option value="' + s[0] + '" ' + (st.index === s[0] ? 'selected' : '') + '>' + s[1] + '</option>').join('');
  const html = '<div class="modal-backdrop" data-modal-backdrop>' +
    '<div class="modal xl" style="height:min(730px, 92vh)" role="dialog" aria-modal="true">' +
      '<div class="mb-head"><div class="mb-title-wrap">' +
        '<h2>' + ic(meta.icon, 21) + ' ' + esc(meta.title) + '</h2>' +
        '<p>' + mbSubHtml(st) + '</p></div>' +
        '<button class="modal-close" data-action="close-modal" title="Kapat">' + ic('x', 18) + '</button></div>' +
      (st.remoteName && !st.serverId
        ? '<div style="padding:0 24px 12px;flex:none">' + noticeHtml('warn',
            'Uzak sunucuya dosya yüklenemez. Burada kurduğun modlar <b>seçili örneğe (istemci)</b> kurulur; sunucuya girebilmek için sunucuda da aynı Minecraft sürümü, yükleyici ve modlar olmalı. Gereken mod listesini sunucu sahibinden al. ' +
            'Seçili örnek: <b>' + esc(st.targetName) + '</b> (Minecraft ' + esc(st.mc) + ' · ' + esc(st.loaderLabel || 'Vanilla') + '). Sunucunun sürümü farklıysa önce doğru sürüm ve yükleyiciyle bir örnek oluştur veya seç.') + '</div>'
        : '') +
      '<div class="mb-filters ' + (st.detail || st.detailLoading || st.detailError ? 'hidden' : '') + '" id="mbFilters">' +
        '<div class="mb-search-box">' + ic('search', 16) +
          '<input class="input" id="mbQuery" data-input="mb-query" value="' + esc(st.query) + '" placeholder="' + esc(meta.placeholder) + '" autocomplete="off" spellcheck="false"></div>' +
        '<select class="input" data-change="mb-sort" title="Sıralama">' + sorts + '</select>' +
        '<span class="badge accent" id="mbCount"></span>' +
      '</div>' +
      '<div class="mb-results" id="mbArea"></div>' +
    '</div></div>';
  openModal(html, 'modbrowser');
  const area = document.getElementById('mbArea');
  if (area) area.innerHTML = mbAreaHtml();
  mbUpdateCount();
}

function mbUpdateCount() {
  const st = S.modBrowser;
  const el = document.getElementById('mbCount');
  if (!el || !st) return;
  if (st.loading && !st.hits.length) el.textContent = 'Aranıyor...';
  else if (st.total) el.textContent = fmtNum(st.total) + ' sonuç';
  else el.textContent = '';
}

/* Tarayıcının yalnızca içeriğini (filtre çubuğu ve kaydırma konumunu bozmadan) tazeler. */
function mbUpdateView() {
  const st = S.modBrowser;
  if (S.modalKind !== 'modbrowser' || !st) return;
  const filters = document.getElementById('mbFilters');
  const isDetail = !!(st.detail || st.detailLoading || st.detailError);
  if (filters) filters.classList.toggle('hidden', isDetail);
  const area = document.getElementById('mbArea');
  if (!area) return;
  area.classList.toggle('mb-detail', isDetail);
  area.classList.toggle('mb-results', !isDetail);
  if (!isDetail) {
    const top = area.scrollTop;
    area.innerHTML = mbAreaHtml();
    area.scrollTop = top;
  } else {
    area.innerHTML = mbDetailHtml();
  }
  mbUpdateCount();
}

async function runModSearch(reset = true) {
  const st = S.modBrowser;
  if (!st) return;
  const offset = reset ? 0 : st.hits.length;
  if (reset) { st.hits = []; st.error = null; }
  st.loading = true;
  const seq = ++st.reqSeq;
  mbUpdateView();
  try {
    const d = await api('/api/content/search?' + mbCtxQuery(st) +
      '&q=' + encodeURIComponent(st.query || '') + '&offset=' + offset + '&limit=' + st.limit +
      '&index=' + encodeURIComponent(st.index));
    if (S.modBrowser !== st || st.reqSeq !== seq) return;
    st.hits = reset ? (d.hits || []) : st.hits.concat(d.hits || []);
    st.total = d.total || 0;
    st.loading = false;
    st.error = null;
  } catch (e) {
    if (S.modBrowser !== st || st.reqSeq !== seq) return;
    st.loading = false;
    st.error = e.message;
  }
  mbUpdateView();
}

function mbDebouncedSearch() {
  clearTimeout(S.modDebounce);
  S.modDebounce = setTimeout(() => { runModSearch(true); }, 380);
}

function mbCatBadges(cats, max = 2) {
  const list = (cats || []).slice(0, max);
  return list.map((c) => '<span class="cat">' + esc(c) + '</span>').join('');
}

function mbAreaHtml() {
  const st = S.modBrowser;
  if (!st) return '';
  const meta = mbMeta(st);
  const typeLabel = contentTypeMeta(st.type).label.toLowerCase();
  if (st.loading && !st.hits.length) {
    return '<div class="mb-grid">' + Array.from({ length: 6 }).map(() =>
      '<div class="mb-card" style="pointer-events:none"><div class="mb-card-top"><div class="mc-ic skeleton"></div>' +
      '<div style="flex:1"><div class="skeleton" style="height:13px;width:65%;border-radius:6px;margin-bottom:8px"></div>' +
      '<div class="skeleton" style="height:11px;width:40%;border-radius:6px"></div></div></div>' +
      '<div class="skeleton" style="height:11px;width:100%;border-radius:6px"></div>' +
      '<div class="skeleton" style="height:11px;width:82%;border-radius:6px"></div></div>').join('') + '</div>';
  }
  if (st.error && !st.hits.length) {
    return '<div style="padding:14px 0">' + noticeHtml('danger', 'İçerik aranamadı: ' + esc(st.error),
      '<button class="btn soft sm" data-action="mb-retry">' + ic('refresh', 14) + ' Tekrar dene</button>') + '</div>';
  }
  if (!st.hits.length) {
    return '<div class="empty"><div class="empty-ic">' + ic('search', 28) + '</div><h3>Sonuç bulunamadı</h3>' +
      '<p>' + (st.query
        ? '"<b>' + esc(st.query) + '</b>" için bu sürümle uyumlu ' + esc(typeLabel) + ' yok. Farklı bir arama dene veya sıralamayı değiştir.'
        : 'Bu sürüm için uygun ' + esc(typeLabel) + ' bulunamadı.') + '</p></div>';
  }
  const badge = mbCardBadge(st);
  const cards = st.hits.map((h) => {
    const cats = (h.categories || []).filter((c) => c !== 'mod');
    return '<button class="mb-card" data-action="mb-open" data-project="' + esc(h.project_id) + '" title="' + esc(h.title) + '">' +
      '<div class="mb-card-top"><div class="mc-ic">' + iconHtml(h.title, h.icon_url) + '</div>' +
        '<div style="min-width:0;flex:1"><div class="mb-card-title">' + esc(h.title) + '</div>' +
        '<div class="mb-card-author">' + esc(h.author || 'Modrinth') + '</div></div>' +
        (badge ? '<span class="badge accent">' + esc(badge) + '</span>' : '') + '</div>' +
      '<p class="mb-card-desc">' + esc(h.description || '') + '</p>' +
      '<div class="mb-card-foot">' + mbCatBadges(cats, 2) +
        '<span class="mc-downloads">' + ic('download', 13) + ' ' + fmtNum(h.downloads) + '</span></div>' +
    '</button>';
  }).join('');
  const more = st.hits.length < st.total
    ? '<div class="mb-more"><button class="btn ' + (st.loading ? 'soft' : 'ghost') + '" data-action="mb-more" ' + (st.loading ? 'disabled' : '') + '>' +
      (st.loading ? '<span class="spinner"></span> Yükleniyor...' : 'Daha fazla göster (' + fmtNum(st.total - st.hits.length) + ' kaldı)') + '</button></div>'
    : '<div class="mb-more"><span class="muted" style="font-size:12px">Tüm sonuçlar gösterildi · ' + fmtNum(st.total) + ' ' + esc(typeLabel) + '</span></div>';
  return (st.error ? '<div style="margin-bottom:10px">' + noticeHtml('danger', 'Daha fazlası yüklenemedi: ' + esc(st.error)) + '</div>' : '') +
    '<div class="mb-grid">' + cards + '</div>' + more;
}

function isContentInstalled(pid) {
  const st = S.modBrowser;
  if (!st || !pid) return false;
  if (st.type === 'modpack') return false;
  const d = S.content;
  if (mbServerTarget(st)) {
    if (d && d.type === st.type && d._key === contentKey(st.type, '', st.serverId)) {
      return (d.items || []).some((x) => x.project_id === pid);
    }
    return false;
  }
  if (d && d.type === st.type && st.instId && d._key === contentKey(st.type, st.instId, '')) {
    return (d.items || []).some((x) => x.project_id === pid);
  }
  if (st.type === 'mod') {
    const m = S.modsData;
    if (m && m.instance_id === st.instId) return (m.mods || []).some((x) => x.project_id === pid);
  }
  return false;
}

function openModDetail(projectId) {
  const st = S.modBrowser;
  if (!st) return;
  st.detailId = projectId; st.detail = null; st.detailError = null; st.detailLoading = true;
  mbUpdateView();
  const area = document.getElementById('mbArea'); if (area) area.scrollTop = 0;
  mbFetchDetail(projectId);
}
async function mbFetchDetail(projectId) {
  const st = S.modBrowser;
  if (!st) return;
  try {
    const d = await api('/api/content/project?' + mbCtxQuery(st) + '&project_id=' + encodeURIComponent(projectId));
    if (S.modBrowser !== st || st.detailId !== projectId) return;
    st.detail = d; st.detailLoading = false; st.detailError = null;
  } catch (e) {
    if (S.modBrowser !== st || st.detailId !== projectId) return;
    st.detailLoading = false; st.detailError = e.message;
  }
  mbUpdateView();
}
function mbBack() {
  const st = S.modBrowser;
  if (!st) return;
  st.detail = null; st.detailId = null; st.detailLoading = false; st.detailError = null;
  mbUpdateView();
  const inp = document.getElementById('mbQuery');
  if (inp) inp.focus();
}

function mbInstallBtnHtml(projectId, versionId, label, cls) {
  const st = S.modBrowser;
  const meta = mbMeta(st);
  const busy = !!(st && st.installs[projectId]);
  if (busy) {
    return '<button class="btn sm soft" disabled><span class="spinner"></span> ' + (st.type === 'modpack' ? 'Oluşturuluyor' : 'Kuruluyor') + '</button>';
  }
  return '<button class="' + (cls || 'btn primary sm') + '" data-action="mb-install" data-project="' + esc(projectId) + '"' +
    (versionId ? ' data-version="' + esc(versionId) + '"' : '') + '>' + ic(meta.icon === 'package' ? 'package' : 'download', 14) + ' ' + esc(label || 'Kur') + '</button>';
}

function mbDetailHtml() {
  const st = S.modBrowser;
  if (!st) return '';
  const meta = mbMeta(st);
  const typeInfo = contentTypeMeta(st.type);
  const back = '<button class="btn ghost sm mb-back" data-action="mb-back">' + ic('arrowLeft', 14) + ' Sonuçlara dön</button>';
  if (st.detailLoading && !st.detail) {
    return back + '<div class="loading-block"><span class="spinner big"></span> ' + esc(typeInfo.label) + ' bilgileri alınıyor...</div>';
  }
  if (st.detailError && !st.detail) {
    return back + noticeHtml('danger', typeInfo.label + ' bilgileri alınamadı: ' + esc(st.detailError),
      '<button class="btn soft sm" data-action="mb-detail-retry" data-project="' + esc(st.detailId || '') + '">' + ic('refresh', 14) + ' Tekrar dene</button>');
  }
  const d = st.detail;
  if (!d) return back;
  const installed = isContentInstalled(d.project_id);
  const cats = (d.categories || []).filter((c) => c !== 'mod').slice(0, 5);
  const versions = d.versions || [];
  const links = [];
  if (d.source_url) links.push('<a class="btn ghost sm" href="' + esc(d.source_url) + '" target="_blank" rel="noopener">' + ic('link', 13) + ' Kaynak kodu</a>');
  if (d.issues_url) links.push('<a class="btn ghost sm" href="' + esc(d.issues_url) + '" target="_blank" rel="noopener">' + ic('alert', 13) + ' Sorun bildir</a>');
  links.push('<a class="btn ghost sm" href="https://modrinth.com/' + esc(d.url_path || typeInfo.urlPath) + '/' + esc(d.slug || d.project_id) + '" target="_blank" rel="noopener">' + ic('external', 13) + ' Modrinth</a>');
  const descText = d.description || '';
  const ctaLabel = meta.installLabel || 'Kur';
  const busyAll = !!st.installs[d.project_id];
  const verItems = versions.map((v) => {
    const typeCls = v.version_type === 'release' ? 'green' : v.version_type === 'beta' ? 'amber' : 'red';
    const typeLbl = v.version_type === 'release' ? 'Yayın' : v.version_type === 'beta' ? 'Beta' : 'Alpha';
    const gv = (v.game_versions || []);
    const gvTxt = gv.slice(0, 2).join(', ') + (gv.length > 2 ? ' +' + (gv.length - 2) : '');
    const deps = (v.dependencies || []).length;
    const size = v.file && v.file.size ? fmtBytes(v.file.size) : '';
    const depTxt = (deps && (st.type === 'mod' || st.type === 'plugin'))
      ? ' · ' + deps + ' zorunlu bağımlılık otomatik kurulur'
      : (deps ? ' · ' + deps + ' bağımlılık' : '');
    let label;
    if (st.type === 'modpack') label = 'Bu sürümü kur';
    else label = installed ? 'Yeniden kur' : 'Kur';
    return '<div class="ver-item">' +
      '<div class="ver-item-info"><div class="ver-item-name">' + esc(v.name || v.version_number || 'Sürüm') +
        ' <span class="badge ' + typeCls + '">' + typeLbl + '</span>' +
        (v.version_number && v.name && v.name !== v.version_number ? ' <span class="badge gray mono">' + esc(v.version_number) + '</span>' : '') + '</div>' +
        '<div class="ver-item-meta">' + esc(gvTxt || st.mc) + ' · ' + fmtDate(v.date_published) +
          (size ? ' · ' + size : '') + depTxt + '</div></div>' +
      (busyAll
        ? '<button class="btn sm soft" disabled><span class="spinner"></span> ' + (st.type === 'modpack' ? 'Oluşturuluyor' : 'Kuruluyor') + '</button>'
        : '<button class="btn sm ' + (installed ? 'ghost' : 'primary') + '" data-action="mb-install" data-project="' + esc(d.project_id) + '" data-version="' + esc(v.id) + '" ' + (!v.file ? 'disabled' : '') + '>' +
          ic('download', 14) + ' ' + esc(label) + '</button>') +
    '</div>';
  }).join('');
  const badges = [];
  if (st.type === 'mod') {
    if (st.loaderLabel) badges.push('<span class="badge accent">' + esc(st.loaderLabel) + '</span>');
    badges.push('<span class="badge gray mono">MC ' + esc(st.mc) + '</span>');
    badges.push('<span class="badge purple">' + versions.length + ' uyumlu sürüm</span>');
  } else if (st.type === 'plugin') {
    badges.push('<span class="badge accent">Paper</span>');
    badges.push('<span class="badge gray mono">MC ' + esc(st.mc) + '</span>');
    badges.push('<span class="badge purple">' + versions.length + ' uyumlu sürüm</span>');
  } else if (st.type === 'modpack') {
    badges.push('<span class="badge purple">' + ic('package', 11) + ' Yeni örnek oluşturur</span>');
    badges.push('<span class="badge gray mono">MC ' + esc(st.mc) + '</span>');
    badges.push('<span class="badge accent">' + versions.length + ' uyumlu paket sürümü</span>');
  } else {
    badges.push('<span class="badge accent">' + esc(typeInfo.label) + '</span>');
    if (st.type === 'shader') badges.push('<span class="badge purple">Iris / OptiFine</span>');
    badges.push('<span class="badge gray mono">MC ' + esc(st.mc) + '</span>');
    badges.push('<span class="badge purple">' + versions.length + ' uyumlu sürüm</span>');
  }
  const verBadge = st.type === 'mod'
    ? esc(st.mc) + ' · ' + esc(st.loaderLabel)
    : (st.type === 'plugin' ? esc(st.mc) + ' · Paper' : 'MC ' + esc(st.mc));
  const firstLabel = st.type === 'modpack' && versions.length
    ? 'En yeni paketi kur (' + (versions[0].name || versions[0].version_number || 'sürüm') + ')'
    : (installed ? 'Yeniden kur' : (versions.length && versions[0].version_type !== 'release' ? 'En yeni sürümü kur' : 'Son sürümü kur'));
  const noneMsg = d.message
    ? 'Bu içerik kurulamadı: <b>' + esc(d.message) + '</b>'
    : 'Bu ' + esc(typeInfo.label.toLowerCase()) + ' için <b>' + esc(st.mc) + (st.type === 'mod' ? ' / ' + esc(st.loaderLabel) : '') + '</b> ile uyumlu bir sürüm bulunamadı.';
  const detailHead =
    '<div class="mb-detail-head"><div class="mb-detail-ic">' + iconHtml(d.title, d.icon_url) + '</div>' +
      '<div class="mb-detail-info"><h2>' + esc(d.title) + ' ' +
        (installed ? '<span class="badge green">' + ic('check', 11) + ' Kurulu</span>' : '') + '</h2>' +
        '<div class="mb-detail-meta">' +
          (d.author ? '<span style="display:inline-flex;align-items:center;gap:5px">' + ic('user', 14) + ' ' + esc(d.author) + '</span>' : '') +
          '<span style="display:inline-flex;align-items:center;gap:5px">' + ic('download', 14) + ' ' + fmtNum(d.downloads) + ' indirme</span>' +
          badges.join('') +
        '</div>' +
        (cats.length ? '<div class="mb-detail-meta" style="margin-top:8px">' + cats.map((c) => '<span class="cat">' + esc(c) + '</span>').join('') + '</div>' : '') +
      '</div>' +
      '<div class="mb-detail-actions">' +
        (versions.length ? mbInstallBtnHtml(d.project_id, versions[0].id, firstLabel, installed ? 'btn ghost' : 'btn primary') : '') +
        '<div class="link-row" style="justify-content:flex-end">' + links.join('') + '</div>' +
      '</div></div>';
  return back + detailHead +
    '<p class="mb-detail-desc">' + esc(descText) + '</p>' +
    '<div class="mb-note" style="margin-top:8px">' + ic('external', 14) + '<span>Ayrıntılı açıklama, galeri ve değişiklik günlüğü için sağ üstteki <b>Modrinth</b> bağlantısını kullanabilirsin.</span></div>' +
    '<div class="sec-title">' + ic('layers', 16) + ' Uyumlu sürümler <span class="badge gray">' + verBadge + '</span></div>' +
    (verItems
      ? '<div class="ver-list">' + verItems + '</div>'
      : noticeHtml('warn', noneMsg)) +
    '<div class="mb-note">' + ic('info', 15) + '<span>' + (MB_NOTES[st.type] || MB_NOTES.mod) + '</span></div>';
}

async function mbInstall(projectId, versionId, btn) {
  const st = S.modBrowser;
  if (!st || !projectId || st.installs[projectId]) return;
  const meta = mbMeta(st);
  const typeInfo = contentTypeMeta(st.type);
  const body = { type: st.type, project_id: projectId, version_id: versionId || null };
  if (mbServerTarget(st)) {
    const srv = srvById(st.serverId);
    if (!srv) { toast('Hedef sunucu bulunamadı. Sunucular sayfasından tekrar dene.', 'error', 4200); return; }
    body.server = st.serverId;
  } else {
    const inst = (S.boot.instances || []).find((i) => i.id === st.instId);
    if (!inst) { toast('Hedef örnek bulunamadı. Örnek silinmiş olabilir.', 'error', 3800); return; }
    body.instance = inst.id;
  }
  st.installs[projectId] = true;
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> ' + (st.type === 'modpack' ? 'Oluşturuluyor' : 'Kuruluyor'); }
  try {
    await api('/api/content/install', { body });
    mbUpdateView();
    if (st.type === 'modpack') notify('Mod paketi kurulumu başladı... Paket indirilip yeni bir örnek oluşturulacak.', 'info', 3400);
    else notify(typeInfo.label + ' kurulumu başladı...', 'info', 2200);
    S.dockHidden = false;
    setTimeout(pollJobs, 150);
  } catch (e) {
    delete st.installs[projectId];
    toast(e.message, 'error', 5200);
    mbUpdateView();
  }
}
