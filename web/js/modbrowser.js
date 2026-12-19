'use strict';
/* ==========================================================================
   RuzgarMC Launcher 2.0 — Mod tarayıcısı (Modrinth)
   ========================================================================== */

const MB_SORTS = [
  ['relevance', 'En alakalı'], ['downloads', 'En çok indirilen'], ['follows', 'En çok takip edilen'],
  ['newest', 'En yeni'], ['updated', 'Son güncellenen'],
];

function openModBrowser(opts = {}) {
  const inst = curInst();
  if (!inst) { openCreateInstance({ loader: 'fabric' }); return; }
  if (!inst.supports_mods) {
    notify('Bu örnek Vanilla. Mod kurmak için ' + inst.version + ' sürümüyle modlu bir örnek açılıyor...', 'info', 2800);
    openCreateInstance({ loader: 'fabric', version: inst.version, name: '' });
    return;
  }
  S.modBrowser = {
    query: opts.query || '', index: 'relevance', limit: 24,
    hits: [], total: 0, loading: false, error: null, reqSeq: 0,
    detail: null, detailId: null, detailLoading: false, detailError: null,
    installs: {},
  };
  renderModBrowserModal();
  runModSearch(true);
  const inp = document.getElementById('mbQuery');
  if (inp) { inp.focus(); inp.select(); }
}

function renderModBrowserModal() {
  const st = S.modBrowser;
  const inst = curInst();
  if (!st || !inst) return;
  const sorts = MB_SORTS.map((s) => '<option value="' + s[0] + '" ' + (st.index === s[0] ? 'selected' : '') + '>' + s[1] + '</option>').join('');
  const html = '<div class="modal-backdrop" data-modal-backdrop>' +
    '<div class="modal xl" style="height:min(730px, 92vh)" role="dialog" aria-modal="true">' +
      '<div class="mb-head"><div class="mb-title-wrap">' +
        '<h2>' + ic('puzzle', 21) + ' Mod Bul</h2>' +
        '<p>' + esc(inst.name) + ' · Minecraft ' + esc(inst.version) + ' · ' + esc(inst.loader_label) +
        ' — yalnızca bu sürüm ve yükleyiciyle uyumlu modlar listelenir, zorunlu bağımlılıklar otomatik kurulur.</p></div>' +
        '<button class="modal-close" data-action="close-modal" title="Kapat">' + ic('x', 18) + '</button></div>' +
      '<div class="mb-filters ' + (st.detail || st.detailLoading ? 'hidden' : '') + '" id="mbFilters">' +
        '<div class="mb-search-box">' + ic('search', 16) +
          '<input class="input" id="mbQuery" data-input="mb-query" value="' + esc(st.query) + '" placeholder="Mod ara: sodium, jei, shaders, minimap..." autocomplete="off" spellcheck="false"></div>' +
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

/* Mod tarayıcısının yalnızca içeriğini (filtre çubuğu ve kaydırma konumunu bozmadan) tazeler. */
function mbUpdateView() {
  const st = S.modBrowser;
  if (S.modalKind !== 'modbrowser' || !st) return;
  const filters = document.getElementById('mbFilters');
  const isDetail = !!(st.detail || st.detailLoading || st.detailError);
  if (filters) filters.classList.toggle('hidden', isDetail);
  const area = document.getElementById('mbArea');
  if (!area) return;
  const detailMode = isDetail;
  area.classList.toggle('mb-detail', detailMode);
  area.classList.toggle('mb-results', !detailMode);
  if (!detailMode) {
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
  const inst = curInst();
  if (!st || !inst) return;
  const offset = reset ? 0 : st.hits.length;
  if (reset) { st.hits = []; st.error = null; }
  st.loading = true;
  const seq = ++st.reqSeq;
  mbUpdateView();
  try {
    const d = await api('/api/mods/search?instance=' + encodeURIComponent(inst.id) +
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
  if (st.loading && !st.hits.length) {
    return '<div class="mb-grid">' + Array.from({ length: 6 }).map(() =>
      '<div class="mb-card" style="pointer-events:none"><div class="mb-card-top"><div class="mc-ic skeleton"></div>' +
      '<div style="flex:1"><div class="skeleton" style="height:13px;width:65%;border-radius:6px;margin-bottom:8px"></div>' +
      '<div class="skeleton" style="height:11px;width:40%;border-radius:6px"></div></div></div>' +
      '<div class="skeleton" style="height:11px;width:100%;border-radius:6px"></div>' +
      '<div class="skeleton" style="height:11px;width:82%;border-radius:6px"></div></div>').join('') + '</div>';
  }
  if (st.error && !st.hits.length) {
    return '<div style="padding:14px 0">' + noticeHtml('danger', 'Modlar aranamadı: ' + esc(st.error),
      '<button class="btn soft sm" data-action="mb-retry">' + ic('refresh', 14) + ' Tekrar dene</button>') + '</div>';
  }
  if (!st.hits.length) {
    return '<div class="empty"><div class="empty-ic">' + ic('search', 28) + '</div><h3>Sonuç bulunamadı</h3>' +
      '<p>' + (st.query
        ? '"<b>' + esc(st.query) + '</b>" için bu sürüm ve yükleyiciyle uyumlu mod yok. Farklı bir arama dene veya sıralamayı değiştir.'
        : 'Bu sürüm ve yükleyici için mod bulunamadı.') + '</p></div>';
  }
  const cards = st.hits.map((h) => {
    const cats = (h.categories || []).filter((c) => c !== 'mod');
    return '<button class="mb-card" data-action="mb-open" data-project="' + esc(h.project_id) + '" title="' + esc(h.title) + '">' +
      '<div class="mb-card-top"><div class="mc-ic">' + iconHtml(h.title, h.icon_url) + '</div>' +
        '<div style="min-width:0;flex:1"><div class="mb-card-title">' + esc(h.title) + '</div>' +
        '<div class="mb-card-author">' + esc(h.author || 'Modrinth') + '</div></div>' +
        '<span class="badge accent">' + esc(curInst() ? curInst().loader_label : '') + '</span></div>' +
      '<p class="mb-card-desc">' + esc(h.description || '') + '</p>' +
      '<div class="mb-card-foot">' + mbCatBadges(cats, 2) +
        '<span class="mc-downloads">' + ic('download', 13) + ' ' + fmtNum(h.downloads) + '</span></div>' +
    '</button>';
  }).join('');
  const more = st.hits.length < st.total
    ? '<div class="mb-more"><button class="btn ' + (st.loading ? 'soft' : 'ghost') + '" data-action="mb-more" ' + (st.loading ? 'disabled' : '') + '>' +
      (st.loading ? '<span class="spinner"></span> Yükleniyor...' : 'Daha fazla göster (' + fmtNum(st.total - st.hits.length) + ' kaldı)') + '</button></div>'
    : '<div class="mb-more"><span class="muted" style="font-size:12px">Tüm sonuçlar gösterildi · ' + fmtNum(st.total) + ' mod</span></div>';
  return (st.error ? '<div style="margin-bottom:10px">' + noticeHtml('danger', 'Daha fazlası yüklenemedi: ' + esc(st.error)) + '</div>' : '') +
    '<div class="mb-grid">' + cards + '</div>' + more;
}

function isModInstalled(pid) {
  const inst = curInst();
  if (!inst || !S.modsData || S.modsData.instance_id !== inst.id) return false;
  return (S.modsData.mods || []).some((m) => m.project_id === pid);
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
  const inst = curInst();
  if (!st || !inst) return;
  try {
    const d = await api('/api/mods/project?project_id=' + encodeURIComponent(projectId) + '&instance=' + encodeURIComponent(inst.id));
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
  const busy = !!(st && st.installs[projectId]);
  if (busy) {
    return '<button class="btn sm soft" disabled><span class="spinner"></span> Kuruluyor</button>';
  }
  return '<button class="' + (cls || 'btn primary sm') + '" data-action="mb-install" data-project="' + esc(projectId) + '"' +
    (versionId ? ' data-version="' + esc(versionId) + '"' : '') + '>' + ic('download', 14) + ' ' + esc(label || 'Kur') + '</button>';
}

function mbDetailHtml() {
  const st = S.modBrowser;
  if (!st) return '';
  const back = '<button class="btn ghost sm mb-back" data-action="mb-back">' + ic('arrowLeft', 14) + ' Sonuçlara dön</button>';
  if (st.detailLoading && !st.detail) {
    return back + '<div class="loading-block"><span class="spinner big"></span> Mod bilgileri alınıyor...</div>';
  }
  if (st.detailError && !st.detail) {
    return back + noticeHtml('danger', 'Mod bilgileri alınamadı: ' + esc(st.detailError),
      '<button class="btn soft sm" data-action="mb-detail-retry" data-project="' + esc(st.detailId || '') + '">' + ic('refresh', 14) + ' Tekrar dene</button>');
  }
  const d = st.detail;
  if (!d) return back;
  const installed = isModInstalled(d.project_id);
  const cats = (d.categories || []).filter((c) => c !== 'mod').slice(0, 5);
  const versions = d.versions || [];
  const links = [];
  if (d.source_url) links.push('<a class="btn ghost sm" href="' + esc(d.source_url) + '" target="_blank" rel="noopener">' + ic('link', 13) + ' Kaynak kodu</a>');
  if (d.issues_url) links.push('<a class="btn ghost sm" href="' + esc(d.issues_url) + '" target="_blank" rel="noopener">' + ic('alert', 13) + ' Sorun bildir</a>');
  links.push('<a class="btn ghost sm" href="https://modrinth.com/mod/' + esc(d.slug || d.project_id) + '" target="_blank" rel="noopener">' + ic('external', 13) + ' Modrinth</a>');
  const descText = d.description || '';
  const verItems = versions.map((v) => {
    const busy = !!st.installs[d.project_id];
    const typeCls = v.version_type === 'release' ? 'green' : v.version_type === 'beta' ? 'amber' : 'red';
    const typeLbl = v.version_type === 'release' ? 'Yayın' : v.version_type === 'beta' ? 'Beta' : 'Alpha';
    const gv = (v.game_versions || []);
    const gvTxt = gv.slice(0, 2).join(', ') + (gv.length > 2 ? ' +' + (gv.length - 2) : '');
    const deps = (v.dependencies || []).length;
    const size = v.file && v.file.size ? fmtBytes(v.file.size) : '';
    return '<div class="ver-item">' +
      '<div class="ver-item-info"><div class="ver-item-name">' + esc(v.name || v.version_number || 'Sürüm') +
        ' <span class="badge ' + typeCls + '">' + typeLbl + '</span>' +
        (v.version_number && v.name && v.name !== v.version_number ? ' <span class="badge gray mono">' + esc(v.version_number) + '</span>' : '') + '</div>' +
        '<div class="ver-item-meta">' + esc(gvTxt || curInst().version) + ' · ' + fmtDate(v.date_published) +
          (size ? ' · ' + size : '') + (deps ? ' · ' + deps + ' zorunlu bağımlılık otomatik kurulur' : '') + '</div></div>' +
      (busy
        ? '<button class="btn sm soft" disabled><span class="spinner"></span> Kuruluyor</button>'
        : '<button class="btn sm ' + (installed ? 'ghost' : 'primary') + '" data-action="mb-install" data-project="' + esc(d.project_id) + '" data-version="' + esc(v.id) + '" ' + (!v.file ? 'disabled' : '') + '>' +
          ic('download', 14) + ' ' + (installed ? 'Yeniden kur' : 'Kur') + '</button>') +
    '</div>';
  }).join('');
  return back +
    '<div class="mb-detail-head"><div class="mb-detail-ic">' + iconHtml(d.title, d.icon_url) + '</div>' +
      '<div class="mb-detail-info"><h2>' + esc(d.title) + ' ' +
        (installed ? '<span class="badge green">' + ic('check', 11) + ' Kurulu</span>' : '') + '</h2>' +
        '<div class="mb-detail-meta">' +
          (d.author ? '<span style="display:inline-flex;align-items:center;gap:5px">' + ic('user', 14) + ' ' + esc(d.author) + '</span>' +
            '<span class="dot" style="width:3px;height:3px;border-radius:50%;background:var(--dim)"></span>' : '') +
          '<span style="display:inline-flex;align-items:center;gap:5px">' + ic('download', 14) + ' ' + fmtNum(d.downloads) + ' indirme</span>' +
          '<span class="badge accent">' + esc(curInst().loader_label) + '</span>' +
          '<span class="badge gray mono">MC ' + esc(curInst().version) + '</span>' +
          '<span class="badge purple">' + versions.length + ' uyumlu sürüm</span>' +
        '</div>' +
        (cats.length ? '<div class="mb-detail-meta" style="margin-top:8px">' + cats.map((c) => '<span class="cat">' + esc(c) + '</span>').join('') + '</div>' : '') +
      '</div>' +
      '<div style="flex:none;display:flex;flex-direction:column;gap:7px;align-items:flex-end">' +
        (versions.length ? mbInstallBtnHtml(d.project_id, versions[0].id, installed ? 'Yeniden kur' : (versions[0].version_type === 'release' ? 'Son sürümü kur' : 'En yeni sürümü kur'), installed ? 'btn ghost' : 'btn primary') : '') +
        '<div class="link-row" style="justify-content:flex-end">' + links.join('') + '</div>' +
      '</div></div>' +
    '<p class="mb-detail-desc">' + esc(descText) + '</p>' +
    '<div class="mb-note" style="margin-top:8px">' + ic('external', 14) + '<span>Ayrıntılı açıklama, galeri ve değişiklik günlüğü için sağ üstteki <b>Modrinth</b> bağlantısını kullanabilirsin.</span></div>' +
    '<div class="sec-title">' + ic('layers', 16) + ' Uyumlu sürümler <span class="badge gray">' + esc(curInst().version) + ' · ' + esc(curInst().loader_label) + '</span></div>' +
    (verItems
      ? '<div class="ver-list">' + verItems + '</div>'
      : noticeHtml('warn', 'Bu modun <b>' + esc(curInst().version) + ' / ' + esc(curInst().loader_label) + '</b> ile uyumlu bir sürümü yok.')) +
    '<div class="mb-note">' + ic('info', 15) + '<span>Kur dediğinde seçilen sürüm ve zorunlu bağımlılıkları örneğinin <span class="mono">mods/</span> klasörüne indirilir. Mevcut dünyaların etkilenmez; modu dilediğin zaman devre dışı bırakabilirsin.</span></div>';
}

async function mbInstall(projectId, versionId, btn) {
  const st = S.modBrowser;
  if (!st || !projectId || st.installs[projectId]) return;
  const inst = curInst();
  if (!inst) { toast('Önce bir örnek oluştur.', 'error'); return; }
  st.installs[projectId] = true;
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Kuruluyor'; }
  try {
    await api('/api/mods/install', { body: { instance: inst.id, project_id: projectId, version_id: versionId || null } });
    mbUpdateView();
    notify('Mod kurulumu başladı...', 'info', 2000);
    setTimeout(pollJobs, 150);
  } catch (e) {
    delete st.installs[projectId];
    toast(e.message, 'error');
    mbUpdateView();
  }
}
