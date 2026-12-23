'use strict';
/* ==========================================================================
   RuzgarMC Launcher 2.0 — Olaylar ve eylemler
   ========================================================================== */

let searchDebounce = null;

/* ------------------------------------------------------------- kopyalama */
async function copyText(text, okMsg = 'Panoya kopyalandı.') {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMsg, 'success', 1900);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(okMsg, 'success', 1900); }
    catch (e2) { toast('Panoya kopyalanamadı.', 'error'); }
    ta.remove();
  }
}

function rerenderKeepInput(selector) {
  renderView();
  const el = document.querySelector(selector);
  if (el) {
    el.focus();
    try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* number vs */ }
  }
}

/* ----------------------------------------------------------- örnek işlemleri */
async function selectInstance(id) {
  closeCtxMenu();
  const cur = curInst();
  if (cur && cur.id === id) return;
  try {
    await api('/api/instances/select', { body: { id } });
    resetInstanceData();
    S.serverContent = null;
    await refreshBoot(false);
    loadModsData();
    if (S.view === 'home') {
      loadWorlds(); loadShots();
      if (S.panelTab === 'log') loadLogs(true);
    }
    if (S.view === 'mods') {
      loadContent();
      if (S.contentType === 'mod') maybeLoadSuggestions();
    }
    renderView();
  } catch (e) { toast(e.message, 'error'); }
}

async function openFolder(target, instance, extra = {}) {
  const body = Object.assign({ target }, extra || {});
  if (instance) body.instance = instance;
  else if (curInst() && ['instance', 'mods', 'saves', 'screenshots', 'logs'].includes(target)) body.instance = curInst().id;
  try {
    const d = await api('/api/open-folder', { body });
    if (!d.ok) toast('Klasör açılamadı: ' + (d.path || target), 'error');
  } catch (e) { toast(e.message, 'error'); }
}

/* ------------------------------------------------------ dosya seçiciler */
function pickContentFile() {
  if (S.contentType === 'mod' && !contentServerMode('mod') && curInst() && !curInst().supports_mods) {
    toast('Bu örnek Vanilla; mod yüklemek için Fabric/Forge/Quilt/NeoForge örneği gerekir.', 'error', 3800);
    return;
  }
  let inp = document.getElementById('contentFileInput');
  if (!inp) {
    inp = document.createElement('input');
    inp.type = 'file'; inp.id = 'contentFileInput'; inp.className = 'hidden';
    inp.dataset.change = 'content-file';
    inp.setAttribute('aria-hidden', 'true');
    document.body.appendChild(inp);
  }
  inp.accept = CONTENT_ACCEPT[S.contentType] || '';
  inp.value = '';
  inp.click();
}
function pickScreenshotFile() {
  if (!curInst()) { toast('Önce bir örnek oluştur.', 'info', 2400); return; }
  if (S.shotUploading) return;
  const inp = document.getElementById('shotFileInput');
  if (inp) { inp.value = ''; inp.click(); }
}
function pickSkinFile() {
  if (S.skinUploading) return;
  const inp = document.getElementById('skinFileInput');
  if (inp) { inp.value = ''; inp.click(); }
}

async function stopInstance(instId) {
  try {
    await api('/api/launch/stop', { body: { instance_id: instId } });
    notify('Oyun kapatılıyor...', 'info', 2200);
    setTimeout(pollJobs, 350);
  } catch (e) { toast(e.message, 'error'); }
}

async function cancelJob(jobId) {
  try {
    await api('/api/jobs/cancel', { body: { job_id: jobId } });
    notify('İptal isteği gönderildi.', 'info', 1800);
    setTimeout(pollJobs, 250);
  } catch (e) { toast(e.message, 'error'); }
}

async function startDownload(version) {
  if (activeVerJob(version)) return;
  try {
    await api('/api/versions/download', { body: { version } });
    notify(version + ' indiriliyor...', 'info', 2200);
    S.dockHidden = false;
    setTimeout(pollJobs, 120);
  } catch (e) { toast(e.message, 'error'); }
}

async function removeMod(filename) {
  const inst = curInst();
  if (!inst) return;
  try {
    await api('/api/mods/remove', { body: { instance: inst.id, filename } });
    notify('Mod kaldırıldı: ' + filename, 'success', 2200);
    S.modsData = null;
    await loadModsData(true);
    await refreshBoot(false);
    if (S.view === 'mods' && S.contentType === 'mod') await loadContent(true);
    renderView();
    maybeLoadSuggestions();
  } catch (e) { toast(e.message, 'error'); }
}

async function addServer() {
  const nameEl = document.getElementById('srvName');
  const addrEl = document.getElementById('srvAddr');
  if (!addrEl) return;
  const address = addrEl.value.trim();
  const name = nameEl ? nameEl.value.trim() : '';
  if (!address) { toast('Sunucu adresi gir (ör. play.sunucu.com).', 'error'); addrEl.focus(); return; }
  if (/\s/.test(address)) { toast('Sunucu adresinde boşluk olamaz.', 'error'); addrEl.focus(); return; }
  try {
    await api('/api/servers/add', { body: { name, address } });
    await refreshBoot(false);
    renderView();
    notify('Sunucu eklendi: ' + (name || address), 'success', 2400);
  } catch (e) { toast(e.message, 'error'); }
}

async function clearStorage(target) {
  try {
    const d = await api('/api/storage/clear', { body: { target } });
    notify(fmtBytes(d.removed || 0) + ' temizlendi.', 'success', 2600);
    await loadStorage();
    if (S.modalKind === 'settings') updateSettingsContent();
  } catch (e) { toast(e.message, 'error'); }
}

/* ------------------------------------------------------------ ayar eylemleri */
async function doSetTheme(theme) {
  const ok = await saveConfig({ theme });
  if (ok) updateSettingsContent();
}
/* ------------------------------------------------------------ oturum işlemleri */
function switchAuthTab(tab) {
  const inp = document.getElementById('authName');
  if (inp) S.authDraft = inp.value;
  S.authTab = tab === 'signup' ? 'signup' : 'login';
  S.authError = null;
  authRefreshOverlay();
}
async function doAuthSubmit() {
  if (S.authBusy) return;
  const inp = document.getElementById('authName');
  const name = (inp ? inp.value : (S.authDraft || '')).trim();
  S.authDraft = name;
  const mode = S.authTab === 'signup' ? 'signup' : 'login';
  if (!name) {
    S.authError = 'Kullanıcı adını yaz.';
    authRefreshOverlay();
    return;
  }
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) {
    S.authError = 'Kullanıcı adı 3–16 karakter olmalı; yalnızca harf, rakam ve _ kullanabilirsin.';
    authRefreshOverlay();
    return;
  }
  S.authBusy = true; S.authError = null;
  authRefreshOverlay();
  try {
    const d = await api('/api/auth/' + mode, { body: { username: name } });
    S.authBusy = false; S.authError = null; S.authDraft = '';
    if (S.boot) S.boot.auth = d.auth;
    await refreshBoot(false);
    updateAccountChip();
    hideAuthScreen();
    renderView();
    if (S.view === 'home') { loadWorlds(); loadShots(); }
    notify((mode === 'signup' ? 'Hesap oluşturuldu. Hoş geldin, ' : 'Giriş yapıldı. Hoş geldin, ') + d.auth.username + '!', 'success', 3800);
    maybeShowUpdatePopup();
  } catch (e) {
    S.authBusy = false;
    S.authError = e.message || 'İşlem yapılamadı. Tekrar dene.';
    authRefreshOverlay();
  }
}
async function doLogout() {
  try {
    const d = await api('/api/auth/logout', { body: {} });
    if (S.boot) S.boot.auth = d.auth;
    if (S.modalKind) closeModal();
    closeCtxMenu();
    S.authTab = 'login'; S.authError = null; S.authDraft = ''; S.authBusy = false;
    showAuthScreen();
    notify('Çıkış yapıldı. Tekrar giriş yapabilirsin.', 'info', 2400);
  } catch (e) { toast(e.message, 'error'); }
}
function confirmLogout() {
  const a = authState();
  openConfirm({
    title: 'Hesaptan çıkılsın mı?',
    html: '<b>' + esc(a.username || 'Hesap') + '</b> hesabından çıkış yapılacak ve giriş ekranına döneceksin. Hesabın ve oyun dosyaların silinmez; aynı isimle tekrar giriş yapabilirsin.',
    okText: 'Çıkış yap', cancelText: 'Vazgeç', danger: false,
    onOk: async () => { await doLogout(); return true; },
  });
}
async function doSaveNick() {
  const el = document.getElementById('setNickInput');
  if (!el) return;
  const nick = el.value.trim();
  if (!/^[A-Za-z0-9_]{1,16}$/.test(nick)) { toast('Oyuncu adı 1–16 karakter olmalı; yalnızca harf, rakam ve _ kullan.', 'error', 4200); el.focus(); return; }
  const ok = await saveConfig({ nick }, 'Oyuncu adı güncellendi: ' + nick);
  if (ok) {
    await refreshBoot(false);
    updateSettingsContent();
    if (S.view === 'home') renderView();
  }
}
async function doSaveRepo(runCheck = false) {
  const el = document.getElementById('setRepoInput');
  const cfg = S.boot.config || {};
  let url = (el ? el.value : cfg.repo_url || '').trim();
  if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
  if (url && !/github\.com[/:][^/]+\/[^/#?]+/i.test(url)) {
    toast('Depo adresi github.com/kullanici/repo biçiminde olmalı.', 'error', 3800);
    return false;
  }
  if (url !== (cfg.repo_url || '')) {
    const ok = await saveConfig({ repo_url: url }, 'Depo adresi kaydedildi.');
    if (!ok) return false;
  }
  S.updateInfo = null;
  if (runCheck) { await doUpdateCheck(); } else { updateSettingsContent(); }
  return true;
}
async function doUpdateCheck() {
  S.updateInfo = null;
  S.updateLoading = false;
  loadUpdateCheck(true);
  setTimeout(() => {
    if (S.modalKind === 'settings' && S.settingsSection === 'updates') updateSettingsContent();
  }, 60);
  try {
    await new Promise((resolve) => {
      const t = setInterval(() => { if (!S.updateLoading && S.updateInfo) { clearInterval(t); resolve(); } }, 120);
      setTimeout(() => { clearInterval(t); resolve(); }, 20000);
    });
    const u = S.updateInfo;
    if (u && u.update_available) {
      S.updatePopupShown = u.latest || S.updatePopupShown;
      notify('Yeni sürüm mevcut: v' + u.latest, 'success', 3600);
    }
    else if (u && u.configured && !u.error) notify(u.message || 'Güncelsin!', 'info', 2800);
    else if (u && u.error) toast(u.message || 'Güncelleme kontrol edilemedi.', 'error', 3800);
  } catch (e) { /* sessiz */ }
}

function diagnosticsText() {
  const b = S.boot || {};
  const cfg = b.config || {};
  const sys = b.system || {};
  const lines = [
    'RuzgarMC Launcher v' + (b.version || '?'),
    'OS: ' + (sys.os || '?') + ' · Platform: ' + (sys.platform || '?'),
    'Python/Web başlatıcı · Oyun klasörü: ' + (sys.game_dir || '?'),
    'Sistem Java: ' + (sys.java ? ('Java ' + sys.java.major + ' (' + sys.java.path + ')') : 'yok'),
    'İndirilen runtime\'lar: ' + ((sys.runtimes || []).join(', ') || 'yok'),
    'RAM: ' + (cfg.ram || '?') + ' · Tema: ' + (cfg.theme || '?') + ' · İndirme işçisi: ' + (cfg.download_workers || '?'),
    'Çözünürlük: ' + ((cfg.resolution && cfg.resolution.width) ? cfg.resolution.width + 'x' + cfg.resolution.height : 'varsayılan'),
    'Örnekler: ' + (b.instances || []).map((i) => i.name + ' [' + i.version + '/' + i.loader_label + (i.loader_version ? ' ' + i.loader_version : '') + ', ' + (i.mods_total || 0) + ' mod]').join('; '),
    'Aktif işler: ' + S.jobs.filter((j) => j.status === 'running' || j.status === 'queued').length,
  ];
  return lines.join('\n');
}

/* ---------------------------------------------------------------- eylemler */
function handleAction(action, el, ev) {
  const ds = el.dataset || {};
  switch (action) {
    case 'noop': return;
    case 'close-modal': closeModal(); return;
    case 'confirm-ok': confirmOk(el); return;

    case 'new-instance': closeCtxMenu(); openCreateInstance(); return;
    case 'new-modded-instance': {
      closeCtxMenu();
      const inst = curInst();
      openCreateInstance({ loader: ds.loader || 'fabric', version: inst ? inst.version : undefined, name: '' });
      return;
    }
    case 'goto-view':
      if (ds.view === 'mods') S.serverContent = null;
      setView(ds.view); return;
    case 'edit-instance': closeCtxMenu(); openEditInstance(); return;
    case 'open-inst-menu': ev.stopPropagation(); openInstanceMenu(el); return;
    case 'inst-select': selectInstance(ds.id); return;
    case 'play': launchCurrent(); return;
    case 'quick-join': {
      const inp = document.getElementById('quickJoinInput');
      const addr = inp ? inp.value.trim() : '';
      if (!addr) { toast('Katılmak için bir sunucu adresi yaz.', 'info', 2200); if (inp) inp.focus(); return; }
      if (/\s/.test(addr)) { toast('Sunucu adresinde boşluk olamaz.', 'error'); if (inp) inp.focus(); return; }
      launchCurrent(addr);
      return;
    }
    case 'join-server': launchCurrent(ds.address); return;
    case 'open-mod-browser': openModBrowser({ type: ds.type || S.contentType, server: ds.server || '', context: true }); return;
    case 'open-folder': openFolder(ds.target, ds.instance || null); return;
    case 'open-content-folder': {
      const ctype = ds.type || S.contentType;
      const extra = { type: ctype };
      if (contentServerMode(ctype)) extra.server = effectiveContentServer(ctype);
      openFolder('content', null, extra);
      return;
    }
    case 'open-srv-folder': openFolder('server', null, { server: ds.id }); return;
    case 'refresh-logs': loadLogs(true); notify('Günlük yenilendi.', 'info', 1400); return;
    case 'panel-tab': {
      S.panelTab = ds.tab;
      renderView();
      const inst = curInst();
      if (inst) {
        if (S.panelTab === 'worlds') loadWorlds();
        else if (S.panelTab === 'screenshots') loadShots();
        else if (S.panelTab === 'log') loadLogs(true);
        else if (S.panelTab === 'mods') loadModsData();
      }
      return;
    }
    case 'reload-mods': S.modsData = null; renderView(); loadModsData(true); return;
    case 'remove-mod': removeMod(ds.file); return;
    case 'suggest-install': {
      const hit = (S.suggestions || []).find((h) => h.project_id === ds.project);
      if (hit) startModInstall(ds.project, null, el);
      return;
    }

    /* --- içerik sayfası */
    case 'content-type': closeCtxMenu(); setContentType(ds.type); return;
    case 'content-target-instance': {
      S.serverContent = null;
      S.content = null; S.contentLoading = null; S.instFilter = '';
      renderView();
      loadContent();
      return;
    }
    case 'content-target-server': {
      const sid = ds.id || '';
      if (!sid || !srvById(sid)) { toast('Hedef sunucu bulunamadı.', 'error', 3600); return; }
      S.serverContent = sid;
      S.content = null; S.contentLoading = null; S.instFilter = '';
      renderView();
      loadContent();
      return;
    }
    case 'reload-content': loadContent(true); return;
    case 'content-upload': pickContentFile(); return;
    case 'content-remove': {
      const meta = contentTypeMeta(S.contentType);
      openConfirm({
        title: meta.label + ' kaldırılsın mı?',
        html: '<span class="mono">' + esc(ds.file) + '</span> dosyası ' + esc(meta.plural) + ' klasöründen silinecek. Bu işlem geri alınamaz.',
        okText: 'Evet, kaldır', danger: true,
        onOk: async () => { await removeContentFile(ds.file); return true; },
      });
      return;
    }
    case 'shot-remove': {
      openConfirm({
        title: 'Ekran görüntüsü kaldırılsın mı?',
        html: '<span class="mono">' + esc(ds.name) + '</span> bu örneğin ekran görüntüleri klasöründen silinecek. Bu işlem geri alınamaz.',
        okText: 'Evet, kaldır', danger: true,
        onOk: async () => { await removeScreenshotFile(ds.name); return true; },
      });
      return;
    }
    case 'shot-pick': pickScreenshotFile(); return;

    /* --- hesap / skin */
    case 'skin-pick': pickSkinFile(); return;
    case 'skin-remove': {
      openConfirm({
        title: 'Skin kaldırılsın mı?',
        html: 'Kayıtlı özel skin ve modlu örneklerdeki kopyaları silinecek. Oyunlarda varsayılan görünüm kullanılır.',
        okText: 'Evet, skini kaldır', danger: true,
        onOk: async () => { await removeSkinFile(); return true; },
      });
      return;
    }

    /* --- sunucular */
    case 'server-add': addServer(); return;
    case 'server-copy': copyText(ds.address, 'Sunucu adresi kopyalandı.'); return;
    case 'server-remove': {
      const s = srvById(ds.id);
      openConfirm({
        title: (s && s.name ? s.name : 'Sunucu') + ' kaldırılsın mı?',
        html: 'Bu uzak sunucu kaydı listeden kaldırılacak. Sunucuya ait hiçbir dosya silinmez.',
        okText: 'Evet, kaldır', danger: true,
        onOk: async () => {
          await api('/api/servers/remove', { body: { id: ds.id } });
          await refreshBoot(false);
          renderView();
          notify('Sunucu kaldırıldı.', 'success', 2000);
          return true;
        },
      });
      return;
    }
    case 'server-edit': openServerForm({ remoteId: ds.id }); return;
    case 'srv-new': closeCtxMenu(); openServerForm({ software: ds.software || null }); return;
    case 'srv-settings': openServerForm({ id: ds.id }); return;
    case 'srv-save': saveServerForm(); return;
    case 'srv-start': serverStart(ds.id); return;
    case 'srv-stop': serverStop(ds.id); return;
    case 'srv-console': openServerConsole(ds.id); return;
    case 'srv-plugins': openServerContent(ds.id, 'plugin'); return;
    case 'srv-content': openServerContent(ds.id, ds.type || 'plugin'); return;
    case 'srv-add-mod': openServerModGuide(ds.id); return;
    case 'srv-remote-mods': openRemoteClientMods(ds.id); return;
    case 'smp-guide': openSmpGuide(); return;
    case 'srv-convert-forge': serverConvertToForge(ds.id); return;
    case 'srv-convert-fabric': serverConvertToFabric(ds.id); return;
    case 'srv-delete': serverDelete(ds.id); return;
    case 'srv-cmd-send': sendServerCommand(); return;
    case 'srv-log-refresh': loadServerLog(true); return;

    case 'ver-play': verPlay(ds.version); return;
    case 'ver-download': startDownload(ds.version); return;
    case 'ver-more': S.versionsLimit = 1000; updateVersionsList(); return;
    case 'ver-filter': S.versionsFilter = ds.filter; S.versionsLimit = 1000; renderView(); return;
    case 'reload-versions':
      S.versions = null; S.versionsError = null; S.versionsLoading = false; renderView();
      ensureVersions(true).then(() => { if (S.view === 'versions') renderView(); }).catch(() => { if (S.view === 'versions') renderView(); });
      return;

    case 'stop-instance': stopInstance(ds.instance); return;
    case 'dock-stop': stopInstance(ds.instance); return;
    case 'dock-cancel': cancelJob(ds.id); return;
    case 'job-cancel': cancelJob(ds.id); return;
    case 'dock-hide': S.dockHidden = true; updateDock(); return;
    case 'job-log': {
      if (S.openLogs.has(ds.id)) S.openLogs.delete(ds.id); else S.openLogs.add(ds.id);
      if (S.view === 'downloads') renderView();
      return;
    }
    case 'storage-refresh':
      loadStorage().then(() => notify('Depolama bilgileri güncellendi.', 'info', 1600));
      return;
    case 'storage-clear': clearStorage(ds.target); return;
    case 'open-settings-section': openSettings(ds.section); return;
    case 'settings-section': {
      S.settingsSection = ds.section;
      updateSettingsContent();
      const c = document.getElementById('setContent'); if (c) c.scrollTop = 0;
      loadSettingsData();
      return;
    }

    /* --- ayarlar */
    case 'set-theme': doSetTheme(ds.theme); return;
    case 'save-nick': doSaveNick(); return;
    case 'auth-tab': switchAuthTab(ds.tab); return;
    case 'auth-submit': doAuthSubmit(); return;
    case 'auth-logout': confirmLogout(); return;
    case 'auth-show': syncAuthGate(); return;
    case 'save-repo': doSaveRepo(false); return;
    case 'update-check':
      doSaveRepo(false).then((ok) => { if (ok) doUpdateCheck(); });
      return;
    case 'update-start': startUpdateDownload(ds.asset || null); return;
    case 'update-install': installUpdateNow().then((r) => { if (r && r.ok) closeModal(); }); return;
    case 'update-later': S.updateBannerClosed = true; updateBannerHide(); return;
    case 'update-popup-later': closeModal(); return;
    case 'update-wait-open': S.updateWaitDismissed = null; openUpdateWaitModal(); return;
    case 'update-wait-hide': if (S.updateJobId) S.updateWaitDismissed = S.updateJobId; closeModal(); return;
    case 'update-wait-close': closeModal(); return;
    case 'update-wait-cancel': if (ds.id) cancelJob(ds.id); return;
    case 'update-website':
      api('/api/update/open', { body: { target: 'website' } })
        .then((r) => {
          notify('İndirme sayfası tarayıcıda açıldı' + (r && r.url ? ': ' + r.url : ''), 'info', 4600);
          if (S.modalKind === 'updatepopup') closeModal();
        })
        .catch((e) => toast(e.message, 'error'));
      return;
    case 'update-open': api('/api/update/open', { body: {} }).catch((e) => toast(e.message, 'error')); return;
    case 'set-ram': {
      const ram = ds.ram;
      saveConfig({ ram }, 'Bellek ' + ram + ' olarak ayarlandı.').then((ok) => { if (ok) updateSettingsContent(); });
      return;
    }
    case 'set-res-preset': {
      saveConfig({ resolution: { width: Number(ds.w), height: Number(ds.h) } }, 'Çözünürlük güncellendi.')
        .then((ok) => { if (ok) updateSettingsContent(); });
      return;
    }
    case 'save-resolution': {
      const wEl = document.getElementById('setResW'), hEl = document.getElementById('setResH');
      let w = Math.max(0, Math.min(10000, parseInt((wEl && wEl.value) || '0', 10) || 0));
      let h = Math.max(0, Math.min(10000, parseInt((hEl && hEl.value) || '0', 10) || 0));
      if ((w === 0) !== (h === 0)) { toast('Genişlik ve yüksekliği birlikte gir ya da ikisini de 0 (varsayılan) yap.', 'error', 3800); return; }
      if (w > 0 && (w < 320 || h < 240)) { toast('Çözünürlük en az 320×240 olmalı.', 'error'); return; }
      saveConfig({ resolution: { width: w, height: h } }, w ? ('Çözünürlük ' + w + '×' + h + ' kaydedildi.') : 'Pencere boyutu varsayılana döndürüldü.')
        .then((ok) => { if (ok) updateSettingsContent(); });
      return;
    }
    case 'save-java': {
      const el2 = document.getElementById('setJavaPath');
      const path = el2 ? el2.value.trim() : '';
      saveConfig({ java_path: path }, path ? 'Java yolu kaydedildi.' : 'Java yolu otomatik olarak ayarlandı.')
        .then((ok) => { if (ok) refreshBoot(false).then(() => updateSettingsContent()); });
      return;
    }
    case 'clear-java':
      saveConfig({ java_path: '' }, 'Java yolu otomatik aramaya bırakıldı.')
        .then((ok) => { if (ok) refreshBoot(false).then(() => updateSettingsContent()); });
      return;
    case 'set-workers':
      saveConfig({ download_workers: Number(ds.val) }, 'Eşzamanlı indirme sayısı ' + ds.val + ' yapıldı.')
        .then((ok) => { if (ok) updateSettingsContent(); });
      return;
    case 'set-cache-limit': {
      const val = Number(ds.val);
      saveConfig({ cache_limit_gb: val }, val ? ('Önbellek sınırı ' + val + ' GB kaydedildi.') : 'Önbellek sınırı kaldırıldı (sınırsız).')
        .then((ok) => { if (ok) { if (S.storage) S.storage.cache_limit_gb = val; updateSettingsContent(); } });
      return;
    }
    case 'copy-diagnostics': copyText(diagnosticsText(), 'Tanılama bilgileri kopyalandı.'); return;

    /* --- örnek oluşturma / düzenleme */
    case 'ci-loader': {
      const f = S.createForm; if (!f) return;
      if (f.loader === ds.loader) return;
      f.loader = ds.loader; f.error = null;
      if (!f.nameTouched) f.name = defaultInstName(f.loader, (f.version || '').trim());
      loadCreateLoaderVersions();
      return;
    }
    case 'ci-reload-loaders': loadCreateLoaderVersions(); return;
    case 'ci-submit': submitCreateInstance(); return;
    case 'edit-save-name': {
      const inp = document.getElementById('editInstName');
      const f = S.editForm;
      const name = (inp ? inp.value : (f ? f.name : '')).trim();
      if (!name) { toast('Örnek adı boş olamaz.', 'error'); if (inp) inp.focus(); return; }
      const id = S.editInstId || (curInst() && curInst().id);
      api('/api/instances/update', { body: { id, name } })
        .then(() => refreshBoot(false)).then(() => {
          if (S.editForm) S.editForm.name = name;
          if (S.modalKind === 'edit') renderEditModal();
          renderView();
          notify('Örnek adı güncellendi.', 'success', 2000);
        })
        .catch((e) => toast(e.message, 'error'));
      return;
    }
    case 'edit-loader': {
      const f = S.editForm; if (!f || f.running || f.submitting) return;
      if (f.loader === ds.loader) return;
      f.loader = ds.loader;
      f.loaderVersion = '';
      f.loaderError = null;
      f.error = null;
      loadEditLoaderVersions();
      return;
    }
    case 'edit-reload-loaders': {
      const f = S.editForm; if (!f || f.submitting) return;
      loadEditLoaderVersions();
      return;
    }
    case 'edit-save-game': submitEditGame(); return;
    case 'edit-delete': {
      const inst = curInst();
      if (!inst) return;
      const files = !!S.editFiles;
      openConfirm({
        title: inst.name + ' silinsin mi?',
        html: files
          ? 'Bu örnek, <b>dünyaları, modları ve tüm dosyalarıyla birlikte</b> kalıcı olarak silinecek. Bu işlem geri alınamaz.'
          : 'Bu örnek listeden kaldırılacak. Örnek klasörü (<span class="mono">instances/' + esc(inst.id) + '</span>) dünyaların ve modlarınla birlikte diskte kalır.',
        okText: files ? 'Evet, her şeyi sil' : 'Örneği sil', danger: true,
        onOk: () => deleteCurrentInstance(inst),
      });
      S.editFiles = files;
      return;
    }

    /* --- mod tarayıcısı */
    case 'mb-open': openModDetail(ds.project); return;
    case 'mb-back': mbBack(); return;
    case 'mb-more': runModSearch(false); return;
    case 'mb-retry': runModSearch(!(S.modBrowser && S.modBrowser.hits.length)); return;
    case 'mb-detail-retry': if (ds.project) { S.modBrowser.detailLoading = true; S.modBrowser.detailError = null; mbUpdateView(); mbFetchDetail(ds.project); } return;
    case 'mb-install': mbInstall(ds.project, ds.version || null, el); return;
    default: return;
  }
}

/* ------------------------------------------------------------ değişiklikler */
function handleChange(el) {
  const change = el.dataset.change;
  const ds = el.dataset || {};
  switch (change) {
    case 'toggle-mod': {
      const inst = curInst(); if (!inst) return;
      const filename = ds.file;
      const want = el.checked;
      api('/api/mods/toggle', { body: { instance: inst.id, filename } })
        .then((d) => {
          const m = S.modsData;
          if (m && m.instance_id === inst.id) {
            const item = (m.mods || []).find((x) => x.filename === filename);
            if (item) item.enabled = !!d.enabled;
          }
          if (S.content && S.content.type === 'mod' && S.content._key === contentKey('mod', inst.id, '')) {
            const it = (S.content.items || []).find((x) => x.filename === filename);
            if (it) it.enabled = !!d.enabled;
          }
          refreshBoot(false);
          renderView();
          notify(filename + (d.enabled ? ' etkinleştirildi.' : ' devre dışı bırakıldı.'), 'success', 1900);
        })
        .catch((e) => { el.checked = !want; toast(e.message, 'error'); });
      return;
    }
    case 'content-toggle': {
      const type = S.contentType;
      const filename = ds.file;
      const want = el.checked;
      const inst = curInst();
      const serverMode = contentServerMode(type);
      const body = { type, filename };
      if (serverMode) {
        const sid = effectiveContentServer(type);
        if (!sid) { el.checked = !want; toast(type === 'plugin' ? 'Eklenti sunucusu bulunamadı.' : 'Hedef sunucu bulunamadı.', 'error'); return; }
        body.server = sid;
      } else {
        if (!inst) { el.checked = !want; return; }
        body.instance = inst.id;
      }
      api('/api/content/toggle', { body })
        .then((d) => {
          const c = S.content;
          if (c && (c.items || [])) {
            const item = (c.items || []).find((x) => x.filename === filename);
            if (item) item.enabled = !!d.enabled;
          }
          if (type === 'mod' && !serverMode && S.modsData && inst && S.modsData.instance_id === inst.id) {
            const mi = (S.modsData.mods || []).find((x) => x.filename === filename);
            if (mi) mi.enabled = !!d.enabled;
          }
          if (d.restart_required) toast('Değişikliğin etkili olması için sunucuyu yeniden başlat.', 'info', 4600);
          notify(filename + (d.enabled ? ' etkinleştirildi.' : ' devre dışı bırakıldı.'), 'success', 2000);
          if (S.view === 'mods' || S.view === 'home') renderView();
          const g = document.getElementById('installedGrid');
          if (g && S.view === 'mods') { /* renderView zaten tazeledi */ }
        })
        .catch((e) => { el.checked = !want; toast(e.message, 'error'); });
      return;
    }
    case 'server-content-select': {
      const type = S.contentType;
      S.serverContent = el.value || null;
      if (type === 'plugin') S.pluginServer = S.serverContent;
      S.content = null; S.contentLoading = null; S.instFilter = '';
      renderView();
      loadContent();
      return;
    }
    case 'plugin-server-select': {
      S.pluginServer = el.value || null;
      S.serverContent = el.value || null;
      S.content = null; S.contentLoading = null; S.instFilter = '';
      if (S.contentType !== 'plugin') S.contentType = 'plugin';
      renderView();
      loadContent();
      return;
    }
    case 'content-file': {
      const f = el.files && el.files[0];
      el.value = '';
      if (f) uploadContentFile(f);
      return;
    }
    case 'shot-file': {
      const f = el.files && el.files[0];
      el.value = '';
      if (f) uploadScreenshotFile(f);
      return;
    }
    case 'skin-file': {
      const f = el.files && el.files[0];
      el.value = '';
      if (f) uploadSkinFile(f);
      return;
    }
    case 'srv-field': {
      const f = S.serverForm; if (!f) return;
      const key = ds.key;
      if (key === 'software') { f.software = el.value; const hint = document.getElementById('srvfSwHint'); if (hint) hint.innerHTML = srvSoftwareHintHtml(f); return; }
      if (key === 'version') { f.version = el.value.trim(); updateServerFormHints(); return; }
      if (key === 'port') {
        f.port = el.value;
        const hintEl = document.getElementById('srvfPortHint');
        if (hintEl) hintEl.textContent = '127.0.0.1:' + (el.value || '25565');
        return;
      }
      if (key === 'max_players') { f.max_players = el.value; return; }
      f[key] = el.value;
      return;
    }
    case 'srv-flag': {
      const f = S.serverForm; if (!f) return;
      const key = ds.key; if (!key) return;
      f[key] = !!el.checked;
      if (key === 'online_mode') {
        const w = document.getElementById('srvfOfflineWarn');
        if (w) w.classList.toggle('hidden', !f.online_mode);
      }
      return;
    }
    case 'set-start-view':
      saveConfig({ start_view: el.value }, 'Başlangıç sekmesi: ' + (START_VIEW_LABELS[el.value] || el.value));
      return;
    case 'set-toggle': {
      const key = ds.key;
      if (!key) return;
      const val = !!el.checked;
      saveConfig({ [key]: val }).then((ok) => {
        if (!ok) { el.checked = !val; return; }
        if (key === 'notifications' && val) toast('Bildirimler açıldı.', 'success', 1800);
        if (key === 'ai_suggestions') { S.suggestions = null; S.suggestionsKey = ''; if (S.view === 'mods') { maybeLoadSuggestions(); renderView(); } }
      });
      return;
    }
    case 'ci-loader-version': {
      const f = S.createForm; if (!f) return;
      f.loaderVersion = el.value; f.error = null;
      const btn = document.getElementById('ciSubmit'); if (btn) btn.disabled = f.submitting || !f.loaderVersion;
      return;
    }
    case 'ci-version': {
      const f = S.createForm; if (!f) return;
      f.version = el.value.trim();
      if (!f.nameTouched) { f.name = defaultInstName(f.loader, f.version); const ni = document.getElementById('ciName'); if (ni) ni.value = f.name; }
      validateCreateVersionHint();
      loadCreateLoaderVersions();
      return;
    }
    case 'edit-version': {
      const f = S.editForm; if (!f || f.running || f.submitting) return;
      f.version = el.value.trim();
      f.loaderVersion = '';
      f.loaderError = null;
      f.error = null;
      loadEditLoaderVersions();
      return;
    }
    case 'edit-loader-version': {
      const f = S.editForm; if (!f) return;
      f.loaderVersion = el.value;
      f.error = null;
      updateEditSaveState();
      return;
    }
    case 'edit-files': S.editFiles = !!el.checked; return;
    case 'mb-sort': {
      const st = S.modBrowser; if (!st) return;
      st.index = el.value; runModSearch(true);
      return;
    }
    default: return;
  }
}

/* ----------------------------------------------------------------- girdiler */
function handleInput(el) {
  const kind = el.dataset.input;
  const val = el.value;
  switch (kind) {
    case 'panel-filter':
      S.panelFilter = val;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => rerenderKeepInput('[data-input="panel-filter"]'), 140);
      return;
    case 'installed-filter': {
      S.instFilter = val;
      const g = document.getElementById('installedGrid');
      const c = currentContentData();
      if (g && c) g.innerHTML = renderContentGrid(c);
      return;
    }
    case 'srv-field': {
      const f = S.serverForm; if (!f) return;
      const key = el.dataset.key || '';
      if (key === 'port') {
        f.port = val;
        const hintEl = document.getElementById('srvfPortHint');
        if (hintEl) hintEl.textContent = '127.0.0.1:' + (val || '25565');
        return;
      }
      if (key === 'version') { f.version = val.trim(); updateServerFormHints(); return; }
      if (key === 'max_players') { f.max_players = val; return; }
      f[key] = val;
      return;
    }
    case 'versions-query':
      S.versionsQuery = val; S.versionsLimit = 1000; updateVersionsList();
      return;
    case 'settings-search': {
      S.settingsQuery = val;
      const nav = document.getElementById('setNav'); if (nav) nav.innerHTML = settingsNavHtml();
      return;
    }
    case 'ci-name': {
      const f = S.createForm; if (!f) return;
      f.name = val; f.nameTouched = val.trim().length > 0;
      return;
    }
    case 'ci-version': {
      const f = S.createForm; if (!f) return;
      f.version = val.trim();
      if (!f.nameTouched) { f.name = defaultInstName(f.loader, f.version); const ni = document.getElementById('ciName'); if (ni) ni.value = f.name; }
      validateCreateVersionHint();
      return;
    }
    case 'edit-name': {
      const f = S.editForm; if (!f) return;
      f.name = val;
      return;
    }
    case 'mb-query': {
      const st = S.modBrowser; if (!st) return;
      st.query = val; mbDebouncedSearch();
      return;
    }
    default: return;
  }
}

/* ------------------------------------------------------------------ klavye */
function handleKey(ev) {
  const key = ev.key;
  const authOpen = !!(S.boot && S.boot.auth && !S.boot.auth.authenticated);
  if (authOpen) {
    if (key === 'Enter' && ev.target instanceof Element && ev.target.id === 'authName') { ev.preventDefault(); doAuthSubmit(); }
    return;
  }
  if ((key === 'Enter' || key === ' ') && ev.target instanceof Element && ev.target.id === 'shotDrop') {
    ev.preventDefault();
    if (S.modalKind || S.shotUploading) return;
    pickScreenshotFile();
    return;
  }
  if ((ev.ctrlKey || ev.metaKey) && (key === 'k' || key === 'K')) {
    ev.preventDefault();
    if (S.modalKind === 'modbrowser') {
      const inp = document.getElementById('mbQuery');
      if (inp) { inp.focus(); inp.select(); }
      return;
    }
    if (S.modalKind) closeModal();
    openModBrowser();
    return;
  }
  if (key === 'Escape') {
    const ctx = document.getElementById('ctxMenu');
    if (ctx && !ctx.classList.contains('hidden')) { closeCtxMenu(); return; }
    if (S.modalKind) {
      ev.preventDefault();
      if (S.modalKind === 'updatewait' && updateJobActive()) return;
      closeModal(); return;
    }
    return;
  }
  if (key === 'Enter' && ev.target && ev.target.tagName === 'INPUT') {
    const id = ev.target.id;
    if (id === 'quickJoinInput') { ev.preventDefault(); handleAction('quick-join', ev.target, ev); }
    else if (id === 'srvName' || id === 'srvAddr') { ev.preventDefault(); addServer(); }
    else if (id === 'setNickInput') { ev.preventDefault(); doSaveNick(); }
    else if (id === 'setRepoInput') { ev.preventDefault(); doSaveRepo(true); }
    else if (id === 'setJavaPath') { ev.preventDefault(); handleAction('save-java', ev.target, ev); }
    else if (id === 'setResW' || id === 'setResH') { ev.preventDefault(); handleAction('save-resolution', ev.target, ev); }
    else if (id === 'editInstName') { ev.preventDefault(); handleAction('edit-save-name', ev.target, ev); }
    else if (id === 'mbQuery') { ev.preventDefault(); clearTimeout(S.modDebounce); runModSearch(true); }
    else if (id === 'srvCmdInput') { ev.preventDefault(); sendServerCommand(); }
    else if (id === 'srvfName' || id === 'srvfAddr' || id === 'srvfMotd' || id === 'srvfPort' || id === 'srvfMax') {
      ev.preventDefault(); if (S.modalKind === 'servermodal') saveServerForm();
    }
  }
}

/* --------------------------------------------- ekran görüntüsü yapıştırma */
function handlePaste(ev) {
  if (S.modalKind) return;
  if (S.view !== 'home' || S.panelTab !== 'screenshots' || !curInst()) return;
  const cd = ev.clipboardData;
  if (!cd) return;
  let file = null;
  const items = cd.items || [];
  for (const it of items) {
    if (it && it.kind === 'file' && /^image\/(png|jpeg)$/i.test(it.type || '')) {
      try { file = it.getAsFile(); } catch (e) { file = null; }
      if (file) break;
    }
  }
  if (!file && cd.files && cd.files.length) {
    const f = cd.files[0];
    if (f && /^image\/(png|jpeg)$/i.test(f.type || '')) file = f;
  }
  if (!file) return;
  ev.preventDefault();
  if (S.shotUploading) { toast('Zaten bir ekran görüntüsü yükleniyor...', 'info', 2200); return; }
  uploadScreenshotFile(file, { pasted: true });
}
function filesDragEvent(ev) {
  if (!ev.dataTransfer) return false;
  const types = ev.dataTransfer.types;
  if (!types) return false;
  try { return Array.from(types).includes('Files'); } catch (e) { return false; }
}
function clearShotDrag() {
  $$('.shot-drop.drag').forEach((el) => el.classList.remove('drag'));
}

/* ------------------------------------------------------------ çıkış işlemi */
function quitApp() {
  openConfirm({
    title: 'RuzgarMC kapatılsın mı?',
    html: 'Başlatıcı penceresi kapanır. Açık bir oyun varsa arka planda çalışmaya devam eder; onu oyun içinden veya Görev Yöneticisi\'nden kapatabilirsin.',
    okText: 'Çıkış yap', cancelText: 'Vazgeç', danger: false,
    onOk: async () => {
      try { await api('/api/quit', { body: {} }); } catch (e) { /* önemli değil */ }
      goodbye();
      return true;
    },
  });
}
function goodbye() {
  closeModal();
  document.body.innerHTML =
    '<div style="position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#06040c;color:#f3efff;font-family:Segoe UI,system-ui,sans-serif;text-align:center;padding:24px">' +
      '<div style="width:64px;height:64px;border-radius:20px;display:grid;place-items:center;font-size:30px;font-weight:800;background:linear-gradient(135deg,#7c3aed,#c026d3 55%,#ec4899);box-shadow:0 0 34px rgba(168,85,247,.45)">R</div>' +
      '<h2 style="margin:6px 0 0;font-size:22px">RuzgarMC kapatıldı</h2>' +
      '<p style="margin:0;color:#a39bbd;font-size:13.5px">Oyun dosyaların güvende. Bu pencereyi kapatabilirsin.</p>' +
      '<button onclick="window.close()" style="margin-top:8px;padding:10px 20px;border-radius:12px;border:1px solid rgba(160,130,240,.3);background:rgba(255,255,255,.06);color:#f3efff;font-size:13px;font-weight:700;cursor:pointer">Pencereyi kapat</button>' +
    '</div>';
  setTimeout(() => { try { window.close(); } catch (e) { /* yok */ } }, 150);
}

/* ------------------------------------------------------------- bağlama */
function bindEvents() {
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    if (t.matches('[data-modal-backdrop]')) {
      if (S.modalKind === 'updatewait' && updateJobActive()) return;
      closeModal(); return;
    }
    const ctx = document.getElementById('ctxMenu');
    if (ctx && !ctx.classList.contains('hidden') && !t.closest('#ctxMenu') && !t.closest('[data-action="open-inst-menu"]')) closeCtxMenu();
    if (t.closest('#sideAdd')) { closeModal(); openCreateInstance(); return; }
    if (t.closest('#sideSettings')) { openSettings(); return; }
    if (t.closest('#sideQuit')) { quitApp(); return; }
    if (t.closest('#topSearch')) { openModBrowser(); return; }
    if (t.closest('#acctChip')) { openSettings('account'); return; }
    if (t.closest('#miniJobs')) { setView('downloads'); return; }
    const viewBtn = t.closest('[data-view]');
    if (viewBtn && !t.closest('[data-action]')) {
      const v = viewBtn.dataset.view;
      if (['home', 'mods', 'servers', 'versions', 'downloads'].includes(v)) {
        closeCtxMenu();
        if (v === 'mods') S.serverContent = null;
        setView(v);
        return;
      }
    }
    const actEl = t.closest('[data-action]');
    if (actEl && !actEl.disabled) {
      if (actEl.tagName === 'A' || actEl.tagName === 'BUTTON') ev.preventDefault();
      handleAction(actEl.dataset.action, actEl, ev);
    }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t instanceof Element && t.dataset && t.dataset.change) handleChange(t);
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t instanceof Element && t.dataset && t.dataset.input) handleInput(t);
  });
  document.addEventListener('keydown', handleKey);
  document.addEventListener('paste', handlePaste);
  document.addEventListener('dragenter', (ev) => {
    if (!filesDragEvent(ev)) return;
    const zone = ev.target instanceof Element ? ev.target.closest('#shotDrop') : null;
    if (zone && !S.shotUploading) { ev.preventDefault(); zone.classList.add('drag'); }
  });
  document.addEventListener('dragover', (ev) => {
    if (!filesDragEvent(ev)) return;
    ev.preventDefault();
    const zone = ev.target instanceof Element ? ev.target.closest('#shotDrop') : null;
    if (zone && !S.shotUploading) {
      zone.classList.add('drag');
      if (ev.dataTransfer) { try { ev.dataTransfer.dropEffect = 'copy'; } catch (e) { /* yoksay */ } }
    }
  });
  document.addEventListener('dragleave', (ev) => {
    if (!filesDragEvent(ev)) return;
    const zone = ev.target instanceof Element ? ev.target.closest('#shotDrop') : null;
    if (!zone) return;
    const rel = ev.relatedTarget;
    if (!rel || !(rel instanceof Element) || !zone.contains(rel)) zone.classList.remove('drag');
  });
  document.addEventListener('drop', (ev) => {
    if (!filesDragEvent(ev)) return;
    ev.preventDefault();
    const zone = ev.target instanceof Element ? ev.target.closest('#shotDrop') : null;
    clearShotDrag();
    if (!zone) return;
    const files = ev.dataTransfer && ev.dataTransfer.files;
    const f = files && files[0];
    if (f) uploadScreenshotFile(f);
  });
  window.addEventListener('resize', () => closeCtxMenu());
  window.addEventListener('beforeunload', () => { /* tarayıcı kapanırken sunucu kendi kendine kapanır */ });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
