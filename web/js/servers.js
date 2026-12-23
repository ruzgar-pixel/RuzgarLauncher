'use strict';
/* ==========================================================================
   RuzgarMC Launcher 2.0 — Yerel & uzak sunucu yönetimi (form, konsol, log)
   ========================================================================== */

const SERVER_SOFTWARE_INFO = {
  vanilla: { name: 'Vanilla', ic: 'layers', hint: 'Modsuz, eklentisiz resmi Mojang sunucusu. Veri paketleri (datapacks) kurulabilir; mod veya eklenti yüklenemez. Mod eklemek için sunucu kartındaki Mod Ekle düğmesiyle Forge veya Fabric\'e geçebilirsin.' },
  paper: { name: 'Paper', ic: 'zap', hint: 'Eklenti (plugin) destekler: Bukkit / Spigot / Paper eklentileri çalışır. Eklenti ve veri paketlerini Modrinth\'ten kurabilirsin. Mod eklemek istersen Mod Ekle düğmesi Forge veya Fabric\'e geçiş seçeneği sunar. İlk başlatmada Java ve Paper sunucu jar\'ı otomatik indirilir.' },
  fabric: { name: 'Fabric', ic: 'sparkles', hint: 'Fabric modlarıyla sunucu (Minecraft 1.14 ve sonrası). Sunucu kartındaki Mod Ekle düğmesiyle Modrinth\'ten mod, ayrıca veri paketi kurabilirsin. İlk başlatmada Fabric Server Launcher ve vanilla sunucu indirilir.' },
  forge: { name: 'Forge', ic: 'wrench', hint: 'Forge modlarıyla sunucu; 1.12.2 dâhil eski sürümleri destekler. Sunucu kartındaki Mod Ekle düğmesiyle Modrinth\'ten Forge modu kurabilir veya kendi .jar dosyanı yükleyebilirsin. İlk başlatmada resmi Forge yükleyicisi indirilip sunucu klasörüne kurulur; uygun Java sürümü otomatik indirilir.' },
};
function srvFabricSupported(version) {
  const m = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(version || '').trim());
  if (!m) return true;
  const t = [Number(m[1]), Number(m[2]), Number(m[3] || 0)];
  return t[0] > 1 || (t[0] === 1 && t[1] >= 14);
}
const SRV_GAMEMODES = [['survival', 'Hayatta Kalma (survival)'], ['creative', 'Yaratıcı (creative)'], ['adventure', 'Macera (adventure)'], ['spectator', 'İzleyici (spectator)']];
const SRV_DIFFICULTIES = [['peaceful', 'Barışçıl (peaceful)'], ['easy', 'Kolay (easy)'], ['normal', 'Normal (normal)'], ['hard', 'Zor (hard)']];

function nextFreeServerPort() {
  const used = new Set((S.boot && S.boot.servers ? S.boot.servers : []).filter((s) => s.local).map((s) => Number(s.port) || 0));
  for (let p = 25565; p <= 25664; p++) if (!used.has(p)) return p;
  return 25565;
}

function serverFormFromEntry(s, extra = {}) {
  return Object.assign({
    id: s.id,
    name: s.name || '',
    software: s.software || 'vanilla',
    version: s.version || '',
    port: Number(s.port) || 25565,
    ram: s.ram || '2G',
    motd: s.motd || 'RuzgarMC Yerel Sunucu',
    max_players: Number(s.max_players) || 20,
    gamemode: s.gamemode || 'survival',
    difficulty: s.difficulty || 'normal',
    online_mode: !!s.online_mode,
    whitelist: !!s.whitelist,
    eula: true,
    remote: false,
    locked: false,
    state: s.state || 'stopped',
    directory: s.directory || '',
    error: null,
    submitting: false,
  }, extra);
}

/* Yeni yerel sunucu (veya verilen id ile mevcut sunucunun ayarları) formunu açar. */
function openServerForm(opts = {}) {
  let f;
  if (opts.remoteId) {
    const s = srvById(opts.remoteId);
    if (!s) { toast('Sunucu bulunamadı.', 'error'); return; }
    f = {
      id: s.id, remote: true, name: s.name || '', address: s.address || '',
      error: null, submitting: false,
    };
    S.serverForm = f;
    S.serverModal = null;
    renderServerForm();
    const inp = document.getElementById('srvfName'); if (inp) inp.focus();
    return;
  }
  const s = opts.id ? srvById(opts.id) : null;
  if (opts.id && !s) { toast('Sunucu bulunamadı.', 'error'); return; }
  const inst = curInst();
  const latest = (S.boot && S.boot.latest && S.boot.latest.release) || (S.latest && S.latest.release) || '';
  if (s) {
    const st = s.state || 'stopped';
    f = serverFormFromEntry(s, { locked: st === 'running' || st === 'starting' || st === 'stopping' });
  } else {
    f = {
      id: null, remote: false,
      name: 'Yerel Sunucu',
      software: SERVER_SOFTWARE_INFO[opts.software] ? opts.software : 'vanilla',
      version: (inst && inst.version) || latest || '1.21.1',
      port: nextFreeServerPort(),
      ram: '2G',
      motd: 'RuzgarMC Yerel Sunucu',
      max_players: 20,
      gamemode: 'survival',
      difficulty: 'normal',
      online_mode: false,
      whitelist: false,
      eula: false,
      locked: false,
      state: 'new',
      directory: '',
      error: null,
      submitting: false,
    };
  }
  S.serverForm = f;
  S.serverModal = null;
  renderServerForm();
  ensureVersions().then(() => {
    if (S.serverForm !== f) return;
    upgradeServerVersionField();
  }).catch(() => { /* metin girişi olarak kalır */ });
  const inp = document.getElementById('srvfName');
  if (inp && !s) { inp.focus(); inp.select(); }
}

function srvVersionFieldHtml(f) {
  const attrs = 'id="srvfVersion" data-change="srv-field" data-key="version"' + (f.locked ? ' disabled' : '');
  if (S.versions && S.versions.length) return versionSelectHtml(f.version, attrs);
  return '<input class="input" id="srvfVersion" data-input="srv-field" data-key="version" value="' + esc(f.version || '') + '" maxlength="40" placeholder="ör. 1.21.1" autocomplete="off" spellcheck="false"' + (f.locked ? ' disabled' : '') + '>';
}

/* Sürüm listesi sonradan yüklenince metin kutusunu gruplu seçime çevirir (formun gerisine dokunmadan). */
function upgradeServerVersionField() {
  const f = S.serverForm;
  if (!f || f.remote) return;
  const el = document.getElementById('srvfVersion');
  if (!el || el.tagName === 'SELECT') return;
  if (!(S.versions && S.versions.length)) return;
  const wasFocused = document.activeElement === el;
  el.outerHTML = srvVersionFieldHtml(f);
  const sel = document.getElementById('srvfVersion');
  if (sel && sel.tagName === 'SELECT') {
    if (f.version && !Array.from(sel.options).some((o) => o.value === f.version)) {
      const opt = document.createElement('option');
      opt.value = f.version; opt.textContent = f.version + ' (mevcut)'; opt.selected = true;
      sel.insertBefore(opt, sel.firstChild);
    }
    sel.value = f.version || '';
    if (wasFocused) sel.focus();
  }
}

function srvSoftwareHintHtml(f) {
  const info = SERVER_SOFTWARE_INFO[f.software] || SERVER_SOFTWARE_INFO.vanilla;
  let extra = '';
  if (f.software === 'paper') extra = ' <b>Eklenti kurabilirsin:</b> sunucu kartındaki <b>Eklentiler</b> düğmesi. <b>Mod</b> istersen karttaki <b>Mod Ekle</b> düğmesi Forge veya Fabric\'e geçiş seçeneği sunar.';
  else if (f.software === 'fabric') extra = ' <b>Mod ekleyebilirsin:</b> sunucu kartındaki <b>Mod Ekle</b> düğmesi Modrinth mod tarayıcısını bu sunucu için açar. Fabric yalnızca Minecraft 1.14+ sürümlerini destekler.';
  else if (f.software === 'forge') extra = ' <b>Mod ekleyebilirsin:</b> sunucu kartındaki <b>Mod Ekle</b> düğmesi Modrinth Forge mod tarayıcısını bu sunucu için açar; kendi .jar dosyanı da yükleyebilirsin.';
  else extra = ' <b>Mod eklemek istersen:</b> sunucu kartındaki <b>Mod Ekle</b> düğmesiyle Forge veya Fabric\'e geçebilirsin.';
  if (f.software === 'fabric' && !srvFabricSupported(f.version)) {
    extra += ' <span style="color:var(--warn)"><b>Seçili sürüm (Minecraft ' + esc(f.version || '?') + ') Fabric tarafından desteklenmiyor;</b> Fabric 1.14 ve sonrası içindir. Bu sürümde modlu sunucu için <b>Forge</b>\'u seç.</span>';
  }
  return ic(info.ic, 14) + ' <b>' + esc(info.name) + ':</b> ' + info.hint + extra;
}
function updateServerFormHints() {
  const f = S.serverForm;
  if (!f) return;
  const hint = document.getElementById('srvfSwHint');
  if (hint) hint.innerHTML = srvSoftwareHintHtml(f);
  const off = document.getElementById('srvfOfflineWarn');
  if (off) off.classList.toggle('hidden', !f.online_mode);
}

function remoteServerFormHtml(f) {
  const body =
    '<div class="modal-form" style="display:flex;flex-direction:column;gap:14px">' +
      '<div class="field"><label>Sunucu adı</label><input class="input" id="srvfName" data-input="srv-field" data-key="name" value="' + esc(f.name) + '" maxlength="30" placeholder="Ruzgar SMP" autocomplete="off"></div>' +
      '<div class="field"><label>Sunucu adresi</label><input class="input" id="srvfAddr" data-input="srv-field" data-key="address" value="' + esc(f.address) + '" maxlength="120" placeholder="play.ruzgarmc.com" autocomplete="off" spellcheck="false">' +
        '<div class="hint">Adres; alan adı ya da IP olabilir (isteğe bağlı <span class="mono">:port</span> ile). Boşluk içeremez.</div></div>' +
      (f.error ? noticeHtml('danger', esc(f.error)) : '') +
    '</div>';
  return '<div class="modal-backdrop" data-modal-backdrop><div class="modal small" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><div><h2 class="modal-title">Uzak Sunucuyu Düzenle</h2><p class="modal-sub">Sunucu adını veya adresini güncelle.</p></div>' +
    '<button class="modal-close" data-action="close-modal" title="Kapat">' + ic('x', 18) + '</button></div>' +
    '<div class="modal-body">' + body + '</div>' +
    '<div class="modal-foot"><button class="btn ghost" data-action="close-modal">Vazgeç</button>' +
    '<button class="btn primary" data-action="srv-save" id="srvfSave" ' + (f.submitting ? 'disabled' : '') + '>' +
    (f.submitting ? '<span class="spinner"></span> Kaydediliyor...' : ic('check', 16) + ' Kaydet') + '</button></div>' +
    '</div></div>';
}

function serverFormHtml(f) {
  const ramVals = (S.boot && S.boot.ram_values) || ['1G', '2G', '3G', '4G', '6G', '8G', '12G', '16G'];
  const sw = f.software || 'vanilla';
  const swOpts = Object.keys(SERVER_SOFTWARE_INFO).map((k) =>
    '<option value="' + k + '"' + (sw === k ? ' selected' : '') + '>' + esc(SERVER_SOFTWARE_INFO[k].name) + (k === 'paper' ? ' (eklenti destekli)' : (k === 'fabric' || k === 'forge') ? ' (modlu)' : '') + '</option>').join('');
  const ramOpts = ramVals.includes(f.ram) ? ramVals : [f.ram].concat(ramVals);
  const ramSel = ramOpts.map((r) => '<option value="' + esc(r) + '"' + (f.ram === r ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
  const gmSel = SRV_GAMEMODES.map((g) => '<option value="' + g[0] + '"' + (f.gamemode === g[0] ? ' selected' : '') + '>' + esc(g[1]) + '</option>').join('');
  const dfSel = SRV_DIFFICULTIES.map((d) => '<option value="' + d[0] + '"' + (f.difficulty === d[0] ? ' selected' : '') + '>' + esc(d[1]) + '</option>').join('');
  const dis = f.locked ? ' disabled' : '';
  const isEdit = !!f.id;
  const title = isEdit ? 'Sunucu Ayarları' : 'Yerel Sunucu Oluştur';
  const sub = isEdit ? esc(f.name) + (f.locked ? ' · çalışırken yazılım ve port değiştirilemez' : '') : 'Minecraft sürümünü, sunucu yazılımını ve temel ayarları seç.';
  const lockNote = f.locked
    ? noticeHtml('warn', 'Sunucu çalışıyor veya başlatılıyor. Yazılım ve portu değiştirmek için önce sunucuyu durdur. Diğer ayarlar (MOTD, oyuncu sayısı, oyun modu, zorluk, online/whitelist) kaydedilir; <span class="mono">server.properties</span> dosyasına hemen yazılır ve çoğu sunucuda yeniden başlatma sonrası etkili olur.')
    : '';
  const body =
    '<div class="modal-form srv-form" style="display:flex;flex-direction:column;gap:14px">' +
      lockNote +
      (f.error ? noticeHtml('danger', esc(f.error)) : '') +
      '<div class="form-grid">' +
        '<div class="field"><label>Sunucu adı</label><input class="input" id="srvfName" data-input="srv-field" data-key="name" value="' + esc(f.name) + '" maxlength="30" placeholder="Yerel Sunucu" autocomplete="off">' +
          '<div class="hint">Yalnızca bu başlatıcıda görünen ad (en fazla 30 karakter).</div></div>' +
        '<div class="field"><label>Sunucu yazılımı</label><select class="input" id="srvfSoftware" data-change="srv-field" data-key="software"' + dis + '>' + swOpts + '</select>' +
          '<div class="hint" id="srvfSwHint">' + srvSoftwareHintHtml(f) + '</div></div>' +
      '</div>' +
      '<div class="form-grid three">' +
        '<div class="field"><label>Minecraft sürümü <span class="muted" style="font-weight:500">· ' + esc(versionCountLabel()) + '</span></label>' + srvVersionFieldHtml(f) + '</div>' +
        '<div class="field"><label>Port</label><input class="input" id="srvfPort" data-input="srv-field" data-key="port" type="number" min="1024" max="65535" value="' + esc(String(f.port)) + '"' + dis + '>' +
          '<div class="hint">1024–65535 · adres: <span class="mono" id="srvfPortHint">127.0.0.1:' + esc(String(f.port || 25565)) + '</span></div></div>' +
        '<div class="field"><label>Bellek (RAM)</label><select class="input" id="srvfRam" data-change="srv-field" data-key="ram">' + ramSel + '</select>' +
          '<div class="hint">Sunucu JVM\'ine ayrılan bellek (-Xmx).</div></div>' +
      '</div>' +
      '<div class="form-grid">' +
        '<div class="field"><label>MOTD <span class="muted" style="font-weight:500">· sunucu listesinde görünen mesaj</span></label><input class="input" id="srvfMotd" data-input="srv-field" data-key="motd" value="' + esc(f.motd) + '" maxlength="59" placeholder="RuzgarMC Yerel Sunucu" autocomplete="off"></div>' +
        '<div class="field"><label>En fazla oyuncu</label><input class="input" id="srvfMax" data-input="srv-field" data-key="max_players" type="number" min="1" max="200" value="' + esc(String(f.max_players)) + '"></div>' +
      '</div>' +
      '<div class="form-grid">' +
        '<div class="field"><label>Varsayılan oyun modu</label><select class="input" id="srvfGamemode" data-change="srv-field" data-key="gamemode">' + gmSel + '</select></div>' +
        '<div class="field"><label>Zorluk</label><select class="input" id="srvfDifficulty" data-change="srv-field" data-key="difficulty">' + dfSel + '</select></div>' +
      '</div>' +
      '<div class="set-card srv-switches">' +
        setRow('Online mod (orijinal hesap zorunlu)',
          'Kapalıysa sunucu <b>offline (cracked)</b> modda çalışır: herkes istediği oyuncu adıyla girebilir. Açıksa yalnızca Microsoft/Mojang hesabı doğrulanmış orijinal istemciler girebilir.' +
          '<div id="srvfOfflineWarn" class="' + (f.online_mode ? '' : 'hidden') + '" style="margin-top:6px;color:var(--warn)">Dikkat: RuzgarMC çevrimdışı hesapla çalıştığı için online mod açıkken bu başlatıcıdan kendi sunucuna katılamazsın; orijinal Minecraft istemcisi gerekir.</div>',
          toggleSwitch('srv-flag', 'online_mode', f.online_mode, 'id="srvfOnlineMode"')) +
        setRow('Beyaz liste (whitelist)',
          'Açıksa yalnızca <span class="mono">whitelist.json</span> dosyasına eklenen oyuncular girebilir. Oyuncu eklemek için konsoldan <span class="mono">whitelist add &lt;oyuncu&gt;</span> komutunu kullan.',
          toggleSwitch('srv-flag', 'whitelist', f.whitelist, 'id="srvfWhitelist"')) +
      '</div>' +
      (!isEdit
        ? '<label class="eula-row"><input type="checkbox" id="srvfEula" data-change="srv-flag" data-key="eula" ' + (f.eula ? 'checked' : '') + '>' +
          '<span>Minecraft <a href="https://aka.ms/MinecraftEULA" target="_blank" rel="noopener">Son Kullanıcı Lisans Sözleşmesi\'ni (EULA)</a> kabul ediyorum. Sunucu dosyaları (<span class="mono">eula.txt</span>) buna göre hazırlanır; kabul etmeden sunucu başlatılamaz.</span></label>'
        : '') +
      (isEdit && f.directory ? '<div class="field"><label>Sunucu klasörü</label><div class="inline-form"><input class="input mono" value="' + esc(f.directory) + '" readonly><button type="button" class="btn ghost" data-action="open-srv-folder" data-id="' + esc(f.id) + '">' + ic('folder', 15) + ' Aç</button></div></div>' : '') +
      noticeHtml('info', 'Sunucu dosyaları (Java, sunucu jar\'ı / Forge yükleyicisi, kütüphaneler) ilk başlatmada otomatik indirilir; bu yüzden ilk açılış internet ve birkaç dakika gerektirebilir. Sunucu yalnızca bu bilgisayardan (<span class="mono">127.0.0.1</span>) erişilebilir; modemden port yönlendirme yapılmaz.') +
    '</div>';
  return '<div class="modal-backdrop" data-modal-backdrop><div class="modal medium" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><div><h2 class="modal-title">' + ic('server', 20) + ' ' + esc(title) + '</h2><p class="modal-sub">' + sub + '</p></div>' +
    '<button class="modal-close" data-action="close-modal" title="Kapat">' + ic('x', 18) + '</button></div>' +
    '<div class="modal-body">' + body + '</div>' +
    '<div class="modal-foot"><span class="left muted" style="font-size:12px">' + (isEdit ? 'Değişiklikler bu bilgisayara kaydedilir' : 'İlk başlatmada Java + sunucu dosyaları indirilir') + '</span>' +
    '<button class="btn ghost" data-action="close-modal">Vazgeç</button>' +
    '<button class="btn primary" data-action="srv-save" id="srvfSave" ' + (f.submitting ? 'disabled' : '') + '>' +
    (f.submitting ? '<span class="spinner"></span> Kaydediliyor...' : ic('check', 16) + ' ' + (isEdit ? 'Kaydet' : 'Sunucuyu Oluştur')) + '</button></div>' +
    '</div></div>';
}

function renderServerForm() {
  const f = S.serverForm;
  if (!f) return;
  const html = f.remote ? remoteServerFormHtml(f) : serverFormHtml(f);
  openModal(html, 'servermodal');
}

/* Sunucu listesi değişince açık sayfayı (Sunucular veya İçerik → Eklentiler) tazeler. */
function rerenderAfterServerChange() {
  if (S.view === 'servers') renderView();
  else if (S.view === 'mods') { renderView(); loadContent(); }
}

function showServerFormError(msg) {
  const f = S.serverForm;
  if (!f) { toast(msg, 'error'); return; }
  f.error = msg; f.submitting = false;
  renderServerForm();
}

async function saveServerForm() {
  const f = S.serverForm;
  if (!f || f.submitting) return;
  f.error = null;
  if (f.remote) {
    const name = (f.name || '').trim();
    const address = (f.address || '').trim();
    if (!address) { showServerFormError('Sunucu adresi boş olamaz.'); return; }
    if (/\s/.test(address)) { showServerFormError('Sunucu adresinde boşluk olamaz.'); return; }
    f.submitting = true; renderServerForm();
    try {
      const res = await api('/api/servers/update', { body: { id: f.id, name, address } });
      closeModal();
      await refreshBoot(false);
      rerenderAfterServerChange();
      notify('Sunucu güncellendi: ' + ((res.server && res.server.name) || name || address), 'success', 2400);
    } catch (e) { showServerFormError(e.message); }
    return;
  }
  const name = (f.name || '').trim();
  const version = String(f.version || '').trim();
  const port = Number(f.port);
  const maxPlayers = Number(f.max_players);
  if (!version || !/^[A-Za-z0-9._\-]{1,40}$/.test(version)) { showServerFormError('Geçerli bir Minecraft sürümü gir veya seç (ör. 1.21.1).'); return; }
  if (!Number.isInteger(port) || port < 1024 || port > 65535) { showServerFormError('Port 1024–65535 arasında bir sayı olmalı (varsayılan 25565).'); return; }
  if (!Number.isInteger(maxPlayers) || maxPlayers < 1 || maxPlayers > 200) { showServerFormError('En fazla oyuncu sayısı 1–200 arasında olmalı.'); return; }
  if (!f.id && !f.eula) { showServerFormError('Sunucuyu oluşturmak için Minecraft EULA\'yı kabul etmelisin (Mojang şartı).'); return; }
  if ((f.software || 'vanilla') === 'fabric' && !srvFabricSupported(version)) {
    showServerFormError('Fabric, Minecraft ' + version + ' sürümünü desteklemiyor (Fabric 1.14+). Bu sürümde modlu sunucu için Forge\'u seç.');
    return;
  }
  if (S.versions && S.versions.length && !S.versions.some((v) => v.id === version) && !f.id) {
    showServerFormError('"' + version + '" resmi Minecraft sürüm listesinde yok. Sürümü listeden seç.');
    return;
  }
  const payload = {
    name: name || 'Yerel Sunucu',
    software: f.software || 'vanilla',
    version, port,
    ram: f.ram || '2G',
    motd: (f.motd || '').trim() || 'RuzgarMC Yerel Sunucu',
    max_players: maxPlayers,
    gamemode: f.gamemode || 'survival',
    difficulty: f.difficulty || 'normal',
    online_mode: !!f.online_mode,
    whitelist: !!f.whitelist,
  };
  f.submitting = true; renderServerForm();
  try {
    let res;
    if (f.id) {
      // Çalışırken kilitli alanları göndermeyelim (backend 409 döndürür)
      res = await api('/api/servers/update', { body: Object.assign({ id: f.id }, payload) });
      closeModal();
      await refreshBoot(false);
      rerenderAfterServerChange();
      notify('Sunucu ayarları kaydedildi: ' + ((res.server && res.server.name) || name), 'success', 2600);
    } else {
      res = await api('/api/servers/add', { body: Object.assign({ kind: 'local', eula: true }, payload) });
      const srv = res.server || {};
      await refreshBoot(false);
      rerenderAfterServerChange();
      notify((srv.name || name) + ' oluşturuldu. İlk başlatmada Java ve sunucu dosyaları indirilir.', 'success', 4200);
      if (srv.id) openServerConsole(srv.id);
    }
  } catch (e) { showServerFormError(e.message); }
}

/* ============================================================ SUNUCU KONSOLU */
function consoleActionsHtml(s) {
  if (!s) return '';
  const st = s.state || 'stopped';
  const id = esc(s.id);
  let primary;
  if (st === 'starting') {
    primary = '<button class="btn soft sm" disabled><span class="spinner"></span> Başlatılıyor</button>' +
      '<button class="btn ghost sm" data-action="srv-stop" data-id="' + id + '">İptal</button>';
  } else if (st === 'stopping') {
    primary = '<button class="btn soft sm" disabled><span class="spinner"></span> Durduruluyor</button>';
  } else if (st === 'running') {
    primary = '<button class="btn danger sm" data-action="srv-stop" data-id="' + id + '">' + ic('stop', 13) + ' Durdur</button>' +
      '<button class="btn primary sm" data-action="join-server" data-address="' + esc(s.address) + '">' + ic('play', 13) + ' Katıl</button>';
  } else {
    primary = '<button class="btn primary sm" data-action="srv-start" data-id="' + id + '">' + ic('play', 13) + ' Başlat</button>';
  }
  return primary +
    '<button class="btn ghost sm" data-action="open-srv-folder" data-id="' + id + '">' + ic('folder', 14) + ' Klasör</button>' +
    (s.supports_mods ? '<button class="btn ghost sm" data-action="srv-content" data-type="mod" data-id="' + id + '">' + ic('puzzle', 14) + ' Modlar</button>' : '') +
    (s.plugin_capable ? '<button class="btn ghost sm" data-action="srv-content" data-type="plugin" data-id="' + id + '">' + ic('puzzle', 14) + ' Eklentiler</button>' : '') +
    '<button class="btn ghost sm" data-action="srv-content" data-type="datapack" data-id="' + id + '">' + ic('database', 14) + ' Veri Paketi</button>' +
    '<button class="btn ghost sm" data-action="srv-settings" data-id="' + id + '">' + ic('settings', 14) + ' Ayarlar</button>';
}

function consoleTopHtml(s) {
  if (!s) return '';
  const st = s.state || 'stopped';
  return '<div class="console-bar">' +
      '<div class="console-meta">' + serverStateBadge(s) +
        '<span class="badge accent">' + esc(s.software_label || 'Vanilla') + '</span>' +
        '<span class="badge gray mono">MC ' + esc(s.version || '') + '</span>' +
        '<span class="mono console-addr">' + esc(s.address || '') + '</span>' +
      '</div>' +
      '<div class="console-acts" data-console-actions="' + esc(s.id) + '">' + consoleActionsHtml(s) + '</div>' +
    '</div>' +
    (st === 'running' && !s.online_mode
      ? '<div class="console-join-hint">' + ic('info', 14) + ' Sunucuya katılmak için oyunda <b>Çok Oyunculu → Sunucu Ekle</b> bölümüne <span class="mono">' + esc(s.address) + '</span> yazabilir veya yukarıdaki <b>Katıl</b> düğmesini kullanabilirsin.</div>'
      : '');
}

function openServerConsole(serverId) {
  const s = srvById(serverId);
  if (!s || !s.local) { toast('Sunucu bulunamadı.', 'error'); return; }
  S.serverForm = null;
  S.serverModal = { mode: 'console', serverId, lines: [], sig: '', loading: true, error: null, sending: false };
  const body =
    '<div id="srvConsoleTop">' + consoleTopHtml(s) + '</div>' +
    '<pre class="console-pre" id="srvConsole">Konsol günlüğü yükleniyor...</pre>' +
    '<div class="console-input-row">' +
      '<span class="ci-prompt mono">&gt;</span>' +
      '<input class="input mono" id="srvCmdInput" placeholder="Sunucu komutu yaz: list, say Merhaba, whitelist add Oyuncu, stop..." maxlength="500" autocomplete="off" spellcheck="false">' +
      '<button class="btn primary sm" data-action="srv-cmd-send" id="srvCmdSend">' + ic('terminal', 14) + ' Gönder</button>' +
    '</div>' +
    '<div class="hint" style="margin-top:8px">Komutlar yalnızca sunucu çalışırken gönderilebilir. <span class="mono">stop</span> komutu sunucuyu düzgünce kapatır; <span class="mono">op &lt;oyuncu&gt;</span>, <span class="mono">whitelist add &lt;oyuncu&gt;</span>, <span class="mono">list</span> gibi vanilla komutlar geçerlidir.</div>';
  const foot = '<span class="left muted" style="font-size:12px">Konsol 1,5 saniyede bir yenilenir</span>' +
    '<button class="btn ghost" data-action="srv-log-refresh">' + ic('refresh', 14) + ' Günlüğü yenile</button>' +
    '<button class="btn soft" data-action="close-modal">Kapat</button>';
  openModalShell({
    title: 'Sunucu Konsolu',
    sub: esc(s.name) + ' · ' + esc(s.software_label || 'Vanilla') + ' · Minecraft ' + esc(s.version || ''),
    body, foot, kind: 'servermodal', cls: 'server-console-modal',
  });
  updateServerConsoleState();
  loadServerLog(true);
}

async function loadServerLog(force = false) {
  const m = S.serverModal;
  if (!m || m.mode !== 'console' || S.modalKind !== 'servermodal') return;
  if (m.loading && !force) return;
  m.loading = true;
  try {
    const d = await api('/api/servers/log?id=' + encodeURIComponent(m.serverId) + '&lines=300');
    if (S.serverModal !== m || S.modalKind !== 'servermodal') return;
    const lines = d.lines || [];
    const sig = lines.length + ':' + (lines[lines.length - 1] || '');
    if (force || sig !== m.sig) {
      m.sig = sig;
      m.lines = lines;
      const pre = document.getElementById('srvConsole');
      if (pre) {
        pre.textContent = lines.length ? lines.join('\n') : 'Henüz günlük satırı yok. Sunucu ilk kez başlatıldığında indirme ve başlatma adımları burada görünür.\n\nSunucuyu başlatmak için yukarıdaki "Başlat" düğmesini kullan.';
        pre.scrollTop = pre.scrollHeight;
      }
    }
    m.loading = false;
    m.error = null;
  } catch (e) {
    if (S.serverModal !== m) return;
    m.loading = false;
    const pre = document.getElementById('srvConsole');
    if (pre && !m.lines.length) pre.textContent = 'Konsol günlüğü okunamadı: ' + e.message;
  }
}

function tickServerConsole() {
  const m = S.serverModal;
  if (!m || m.mode !== 'console' || S.modalKind !== 'servermodal') return;
  loadServerLog(false);
}

/* Sunucu durumu değiştiğinde konsol penceresindeki düğme ve rozetleri tazeler. */
function updateServerConsoleState() {
  const m = S.serverModal;
  if (!m || m.mode !== 'console' || S.modalKind !== 'servermodal') return;
  const s = srvById(m.serverId);
  if (!s) return;
  const top = document.getElementById('srvConsoleTop');
  if (top) {
    const st = s.state || 'stopped';
    if (top.dataset.sig !== st + '|' + (s.online_mode ? '1' : '0') + '|' + (s.address || '')) {
      top.dataset.sig = st + '|' + (s.online_mode ? '1' : '0') + '|' + (s.address || '');
      top.innerHTML = consoleTopHtml(s);
    } else {
      const badge = top.querySelector('[data-srv-state]');
      if (badge) {
        const info = serverStateInfo(s);
        badge.className = 'badge srv-state ' + info.cls;
        badge.dataset.srvKey = info.key;
        if (badge.textContent !== info.label) badge.textContent = info.label;
      }
    }
  }
  const running = (s.state || 'stopped') === 'running';
  const inp = document.getElementById('srvCmdInput');
  const btn = document.getElementById('srvCmdSend');
  if (inp) {
    inp.disabled = !running;
    inp.placeholder = running ? 'Sunucu komutu yaz: list, say Merhaba, whitelist add Oyuncu, stop...' : 'Komut göndermek için önce sunucuyu başlat...';
  }
  if (btn) btn.disabled = !running;
}

async function sendServerCommand() {
  const m = S.serverModal;
  if (!m || m.mode !== 'console') return;
  const inp = document.getElementById('srvCmdInput');
  if (!inp) return;
  const command = inp.value.trim();
  if (!command) { inp.focus(); return; }
  if (m.sending) return;
  m.sending = true;
  const btn = document.getElementById('srvCmdSend');
  if (btn) btn.disabled = true;
  try {
    await api('/api/servers/command', { body: { id: m.serverId, command } });
    inp.value = '';
    const pre = document.getElementById('srvConsole');
    if (pre) {
      pre.textContent = (pre.textContent ? pre.textContent + '\n' : '') + '> ' + command;
      pre.scrollTop = pre.scrollHeight;
    }
    setTimeout(() => loadServerLog(false), 450);
  } catch (e) { toast(e.message, 'error', 4200); }
  m.sending = false;
  const s = srvById(m.serverId);
  if (btn) btn.disabled = !(s && (s.state || 'stopped') === 'running');
  if (inp && !inp.disabled) inp.focus();
}

/* ------------------------------------------------------------ başlat / durdur */
async function serverStart(id) {
  const s = srvById(id);
  if (!s) return;
  try {
    await api('/api/servers/start', { body: { id } });
    notify((s.name || 'Sunucu') + ' başlatılıyor... İlk açılışta Java ve sunucu dosyaları indirilir, bu birkaç dakika sürebilir.', 'info', 4200);
    S.dockHidden = false;
    setTimeout(pollJobs, 150);
    setTimeout(() => pollServerStatus(true), 300);
  } catch (e) { toast(e.message, 'error', 4600); }
}

async function serverStop(id) {
  const s = srvById(id);
  if (!s) return;
  try {
    await api('/api/servers/stop', { body: { id } });
    notify((s.name || 'Sunucu') + ' durduruluyor...', 'info', 2400);
    setTimeout(() => pollServerStatus(true), 500);
  } catch (e) { toast(e.message, 'error', 4200); }
}

function serverDelete(id) {
  const s = srvById(id);
  if (!s) return;
  const running = s.state === 'running' || s.state === 'starting' || s.state === 'stopping';
  if (running) { toast('Çalışan sunucu silinemez. Önce sunucuyu durdur.', 'error', 3600); return; }
  openConfirm({
    title: (s.name || 'Sunucu') + ' silinsin mi?',
    html: 'Sunucu listeden kaldırılacak ve sunucu klasörü (<span class="mono">servers/' + esc(s.id) + '</span>) — dünyalar, eklentiler, yapılandırma ve indirilen jar dosyalarıyla birlikte — <b>kalıcı olarak silinecek</b>. Bu işlem geri alınamaz.',
    okText: 'Evet, sunucuyu sil', danger: true,
    onOk: async () => {
      await api('/api/servers/remove', { body: { id, delete_files: true } });
      await refreshBoot(false);
      if (S.view === 'servers') renderView();
      notify((s.name || 'Sunucu') + ' ve dosyaları silindi.', 'success', 2800);
      return true;
    },
  });
}

const SERVER_CONTENT_PAGE_TYPES = ['mod', 'plugin', 'datapack'];
/* Sunucu kartındaki içerik düğmeleri: İçerik sayfasını o sunucuya hedefleyerek açar. */
function openServerContent(serverId, type = 'plugin') {
  if (!SERVER_CONTENT_PAGE_TYPES.includes(type)) type = 'plugin';
  const s = srvById(serverId);
  if (!s || !s.local) { toast('Sunucu bulunamadı.', 'error', 3800); return; }
  if (type === 'plugin' && !s.plugin_capable) { toast('Eklentiler yalnızca Paper yazılımlı yerel sunucularda çalışır.', 'error', 3800); return; }
  if (type === 'mod' && !s.supports_mods) { toast('Sunucu modları için sunucuyu Fabric veya Forge olarak ayarla.', 'error', 3800); return; }
  S.serverContent = serverId;
  if (type === 'plugin') S.pluginServer = serverId;
  S.contentType = type;
  S.content = null; S.contentLoading = null; S.instFilter = '';
  closeModal();
  setView('mods');
}
function openServerPlugins(serverId) { openServerContent(serverId, 'plugin'); }

/* Sunucu kartındaki "Mod Ekle": Forge/Fabric'te doğrudan mod tarayıcısı, Vanilla/Paper'da Forge veya Fabric'e geçiş rehberi açar. */
function openServerModGuide(serverId) {
  const s = srvById(serverId);
  if (!s || !s.local) { toast('Sunucu bulunamadı.', 'error', 3800); return; }
  if (s.supports_mods) {
    openModBrowser({ type: 'mod', server: s.id, context: true });
    return;
  }
  const st = s.state || 'stopped';
  const running = st === 'running' || st === 'starting' || st === 'stopping';
  const sw = s.software || 'vanilla';
  const swLabel = s.software_label || (SERVER_SOFTWARE_INFO[sw] ? SERVER_SOFTWARE_INFO[sw].name : 'Vanilla');
  const fabOk = srvFabricSupported(s.version);
  const runWarn = running ? '<div class="hint" style="color:var(--warn);margin-top:6px">Sunucu şu an ' + (st === 'running' ? 'çalışıyor' : 'meşgul') + '. Dönüştürmek için önce durdur.</div>' : '';
  const body =
    '<div class="upd-pop-lead">' + ic('info', 16) + '<span><b>' + esc(s.name || 'Sunucu') + '</b> şu an <b>' + esc(swLabel) + '</b> yazılımıyla çalışıyor (Minecraft ' + esc(s.version || '') + '). ' +
      (sw === 'paper'
        ? 'Paper eklenti (plugin) çalıştırır; mod (Forge / Fabric / NeoForge) yükleyemez.'
        : 'Vanilla yalnızca resmi Mojang sunucusudur; ne mod ne de eklenti yükleyebilir.') +
      ' Mod eklemek için sunucunun <b>Forge</b> veya <b>Fabric</b> yazılımıyla çalışması gerekir.</span></div>' +
    '<div class="mod-guide-opts">' +
      '<div class="mod-guide-opt"><div class="mgo-ic">' + ic('wrench', 19) + '</div><div class="mgo-info">' +
        '<div class="mgo-title">Bu sunucuyu Forge\'a dönüştür <span class="badge accent">1.12.2 dâhil</span></div>' +
        '<div class="mgo-desc">Sunucu yazılımı Forge olarak değiştirilir; dünya dosyaların, ayarların ve veri paketlerin korunur.' +
          (sw === 'paper' ? ' Paper eklentileri Forge\'da çalışmaz.' : '') +
          ' İlk başlatmada resmi Forge yükleyicisi indirilip sunucu klasörüne kurulur; ardından Modrinth\'ten Forge modu ekleyebilir veya kendi .jar dosyanı yükleyebilirsin.</div>' +
        runWarn +
        '<div style="margin-top:9px"><button class="btn primary sm" data-action="srv-convert-forge" data-id="' + esc(s.id) + '"' + (running ? ' disabled' : '') + '>' + ic('wrench', 14) + ' Forge\'a geç ve mod ekle</button></div>' +
      '</div></div>' +
      '<div class="mod-guide-opt"><div class="mgo-ic">' + ic('sparkles', 19) + '</div><div class="mgo-info">' +
        '<div class="mgo-title">Bu sunucuyu Fabric\'e dönüştür <span class="badge purple">1.14+</span></div>' +
        '<div class="mgo-desc">Sunucu yazılımı Fabric olarak değiştirilir; dünya dosyaların, ayarların ve veri paketlerin korunur.' +
          (sw === 'paper' ? ' Paper eklentileri Fabric\'te çalışmaz.' : '') +
          ' İlk başlatmada Fabric Server Launcher ve uyumlu sunucu jar\'ı otomatik indirilir; ardından mod ekleyebilirsin.' +
          (fabOk ? '' : '<div class="hint" style="color:var(--warn);margin-top:6px">Fabric, Minecraft ' + esc(s.version || '') + ' sürümünü desteklemiyor (Fabric 1.14 ve sonrası içindir). Bu sürüm için Forge\'u kullan.</div>') +
        '</div>' +
        runWarn +
        '<div style="margin-top:9px"><button class="btn ' + (fabOk ? 'soft' : 'ghost') + ' sm" data-action="srv-convert-fabric" data-id="' + esc(s.id) + '"' + ((running || !fabOk) ? ' disabled' : '') + '>' + ic('sparkles', 14) + ' Fabric\'e geç ve mod ekle</button></div>' +
      '</div></div>' +
      '<div class="mod-guide-opt"><div class="mgo-ic">' + ic('plus', 19) + '</div><div class="mgo-info">' +
        '<div class="mgo-title">Yeni bir modlu sunucu oluştur</div>' +
        '<div class="mgo-desc">Mevcut sunucuya dokunmadan, aynı Minecraft sürümüyle Forge veya Fabric yazılımlı ikinci bir yerel sunucu kur. İki sunucu farklı portlarda birlikte durabilir.</div>' +
        '<div class="pill-group" style="margin-top:9px">' +
          '<button class="btn soft sm" data-action="srv-new" data-software="forge">' + ic('wrench', 14) + ' Forge sunucu oluştur</button>' +
          '<button class="btn soft sm" data-action="srv-new" data-software="fabric"' + (fabOk ? '' : ' disabled title="Fabric Minecraft 1.14 ve sonrasını destekler"') + '>' + ic('sparkles', 14) + ' Fabric sunucu oluştur</button>' +
        '</div>' +
      '</div></div>' +
      (sw === 'paper'
        ? '<div class="mod-guide-opt"><div class="mgo-ic">' + ic('puzzle', 19) + '</div><div class="mgo-info">' +
            '<div class="mgo-title">Paper eklentisi ekle</div>' +
            '<div class="mgo-desc">Paper\'da mod değil eklenti (plugin) çalışır: Bukkit / Spigot / Paper eklentilerini Modrinth\'ten kurabilirsin.</div>' +
            '<div style="margin-top:9px"><button class="btn ghost sm" data-action="srv-content" data-type="plugin" data-id="' + esc(s.id) + '">' + ic('puzzle', 14) + ' Eklentileri aç</button></div>' +
          '</div></div>'
        : '') +
    '</div>';
  openModalShell({
    kind: 'servermodguide',
    title: 'Mod eklemek için Forge veya Fabric gerekli',
    sub: esc(s.name || 'Sunucu') + ' · ' + esc(swLabel) + ' · Minecraft ' + esc(s.version || ''),
    body: body,
    foot: '<button class="btn ghost" data-action="close-modal">Kapat</button>',
    cls: 'medium',
  });
}

/* Vanilla/Paper sunucuyu (durmuşken) Forge'a dönüştürür ve ardından mod tarayıcısını açar. */
function serverConvertToForge(serverId) {
  const s = srvById(serverId);
  if (!s || !s.local) { toast('Sunucu bulunamadı.', 'error', 3800); return; }
  const st = s.state || 'stopped';
  if (st === 'running' || st === 'starting' || st === 'stopping') {
    toast('Sunucu çalışırken veya başlatılırken yazılım değiştirilemez. Önce sunucuyu durdur.', 'error', 4200);
    return;
  }
  const swLabel = s.software_label || 'Vanilla';
  openConfirm({
    title: (s.name || 'Sunucu') + ' Forge\'a dönüştürülsün mü?',
    html: '<b>' + esc(s.name || 'Sunucu') + '</b> sunucusunun yazılımı <b>' + esc(swLabel) + '</b> → <b>Forge</b> olarak değiştirilecek. ' +
      'Dünya dosyaların, ayarların ve veri paketlerin korunur.' +
      (s.software === 'paper' ? ' Paper eklentileri Forge\'da çalışmaz; istersen <span class="mono">plugins/</span> klasöründen kaldırabilirsin.' : '') +
      ' İlk başlatmada resmi Forge yükleyicisi indirilip sunucu klasörüne kurulur. Devam edilsin mi?',
    okText: 'Forge\'a geç ve mod ekle',
    cancelText: 'Vazgeç',
    onOk: async () => {
      await api('/api/servers/update', { body: { id: s.id, software: 'forge' } });
      await refreshBoot(false);
      rerenderAfterServerChange();
      notify((s.name || 'Sunucu') + ' Forge\'a dönüştürüldü. Artık Forge modu ekleyebilirsin.', 'success', 4200);
      setTimeout(() => { if (!S.modalKind) openModBrowser({ type: 'mod', server: s.id, context: true }); }, 90);
      return true;
    },
  });
}

/* Vanilla/Paper sunucuyu (durmuşken) Fabric'e dönüştürür ve ardından mod tarayıcısını açar. */
function serverConvertToFabric(serverId) {
  const s = srvById(serverId);
  if (!s || !s.local) { toast('Sunucu bulunamadı.', 'error', 3800); return; }
  const st = s.state || 'stopped';
  if (st === 'running' || st === 'starting' || st === 'stopping') {
    toast('Sunucu çalışırken veya başlatılırken yazılım değiştirilemez. Önce sunucuyu durdur.', 'error', 4200);
    return;
  }
  if (!srvFabricSupported(s.version)) {
    toast('Fabric, Minecraft ' + (s.version || '') + ' sürümünü desteklemiyor (Fabric 1.14 ve sonrası içindir). Bu sürüm için Forge\'u kullan.', 'error', 4600);
    return;
  }
  const swLabel = s.software_label || 'Vanilla';
  openConfirm({
    title: (s.name || 'Sunucu') + ' Fabric\'e dönüştürülsün mü?',
    html: '<b>' + esc(s.name || 'Sunucu') + '</b> sunucusunun yazılımı <b>' + esc(swLabel) + '</b> → <b>Fabric</b> olarak değiştirilecek. ' +
      'Dünya dosyaların, ayarların ve veri paketlerin korunur.' +
      (s.software === 'paper' ? ' Paper eklentileri Fabric\'te çalışmaz; istersen <span class="mono">plugins/</span> klasöründen kaldırabilirsin.' : '') +
      ' İlk başlatmada Fabric Server Launcher ve uyumlu sunucu jar\'ı indirilir. Devam edilsin mi?',
    okText: 'Fabric\'e geç ve mod ekle',
    cancelText: 'Vazgeç',
    onOk: async () => {
      await api('/api/servers/update', { body: { id: s.id, software: 'fabric' } });
      await refreshBoot(false);
      rerenderAfterServerChange();
      notify((s.name || 'Sunucu') + ' Fabric\'e dönüştürüldü. Artık mod ekleyebilirsin.', 'success', 4200);
      setTimeout(() => { if (!S.modalKind) openModBrowser({ type: 'mod', server: s.id, context: true }); }, 90);
      return true;
    },
  });
}

/* Uzak sunucu kartındaki "İstemci Modları": uzak sunucuya dosya yüklenemez;
   burada kurulan modlar sunucuya katılırken kullanılacak seçili örneğe (istemci) kurulur. */
function openRemoteClientMods(serverId) {
  const s = srvById(serverId);
  if (!s || s.local) { toast('Uzak sunucu bulunamadı.', 'error', 3800); return; }
  openModBrowser({ type: 'mod', remoteName: s.name || s.address || 'Uzak sunucu' });
}

/* Sunucular sayfasındaki "SMP nasıl açılır?" rehberi: yerel sunucu + arkadaş bağlantısı + mod/güvenlik. */
function openSmpGuide() {
  const inst = curInst();
  const body =
    '<div class="upd-pop-lead">' + ic('info', 16) + '<span>RuzgarMC\'deki <b>uzak sunucu</b> kaydı yalnızca adres defteridir; SMP\'ni kendi bilgisayarında <b>yerel sunucu</b> olarak açarsın. Arkadaşların aynı ağdaysa doğrudan, uzaktaysa sanal LAN (Radmin VPN / ZeroTier / Tailscale) ile bağlanır.</span></div>' +
    '<div class="mod-guide-opts">' +
      '<div class="mod-guide-opt"><div class="mgo-ic">' + ic('server', 19) + '</div><div class="mgo-info">' +
        '<div class="mgo-title">1. Sunucuyu oluştur ve başlat</div>' +
        '<div class="mgo-desc"><b>Yerel sunucu oluştur</b> → sürüm (ör. 1.12.2), yazılım (modlu için <b>Forge</b> / <b>Fabric</b>, eklenti için Paper, modsuz için Vanilla) ve port 25565. Oluştur → <b>Başlat</b>. İlk açılışta Java ve sunucu dosyaları otomatik iner; kartta <b>Çalışıyor</b> yazınca hazır.</div>' +
      '</div></div>' +
      '<div class="mod-guide-opt"><div class="mgo-ic">' + ic('puzzle', 19) + '</div><div class="mgo-info">' +
        '<div class="mgo-title">2. Modları ekle (sunucu + istemci)</div>' +
        '<div class="mgo-desc">Sunucu kartında <b>Mod Ekle</b> → Modrinth\'ten kur veya <b>Modlar → .jar yükle</b> ile kendi dosyanı koy (Modrinth dışı modlar için). Arkadaşın da RuzgarMC\'de aynı Minecraft + Forge/Fabric sürümüyle örnek açıp <b>Modlar</b> sayfasından aynı modları kurmalı.</div>' +
      '</div></div>' +
      '<div class="mod-guide-opt"><div class="mgo-ic">' + ic('globe', 19) + '</div><div class="mgo-info">' +
        '<div class="mgo-title">3. Arkadaşını bağla</div>' +
        '<div class="mgo-desc"><b>Aynı Wi-Fi:</b> <span class="mono">cmd → ipconfig</span> ile IPv4 adresini bul (ör. <span class="mono">192.168.1.34</span>); arkadaşın <span class="mono">192.168.1.34:25565</span> ile bağlanır. Windows güvenlik duvarı sorarsa özel ağlarda izin ver.<br>' +
        '<b>Farklı şehir:</b> İkiniz de Radmin VPN / ZeroTier / Tailscale kurup aynı ağa katılın; arkadaşın senin sanal IP\'nle <span class="mono">26.x.x.x:25565</span> gibi bağlanır. Alternatif: modemden 25565 TCP port yönlendirme (CGNAT varsa çalışmaz).</div>' +
      '</div></div>' +
      '<div class="mod-guide-opt"><div class="mgo-ic">' + ic('shield', 19) + '</div><div class="mgo-info">' +
        '<div class="mgo-title">4. Güvenlik ve uzak sunucular</div>' +
        '<div class="mgo-desc">RuzgarMC hesapları offline çalışır; sunucuda <b>online mod kapalı</b> olmalı. Yabancı girmesin diye sunucu ayarlarından <b>Beyaz liste</b> aç, Konsol\'dan <span class="mono">whitelist add &lt;arkadaşın-nick&gt;</span> yaz. Uzak sunucu kartındaki <b>İstemci Modları</b> yalnızca seçili örneğe istemci modu kurar; uzak sunucuya dosya yüklenemez (hosting kullanıyorsan modu panelden kur).</div>' +
      '</div></div>' +
    '</div>';
  openModalShell({
    kind: 'smpguide',
    title: 'SMP nasıl açılır?',
    sub: inst ? ('Seçili örnek: ' + esc(inst.name + ' · ' + inst.version + (inst.loader_label ? ' · ' + inst.loader_label : ''))) : 'Henüz örnek seçili değil',
    body: body,
    foot: '<button class="btn ghost" data-action="close-modal">Kapat</button><button class="btn primary" data-action="srv-new">' + ic('plus', 14) + ' Yerel sunucu oluştur</button>',
    cls: 'medium',
  });
}
