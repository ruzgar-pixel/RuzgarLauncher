#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
RuzgarMC - İçerik yöneticisi (Modrinth API)
===========================================
Mod, mod paketi, kaynak paketi, shader, veri paketi ve eklentileri
Modrinth üzerinden arar, indirir ve örnek/sunucu klasörlerinde yönetir.
"""
import json
import os
import re
import shutil
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

MODRINTH_API = "https://api.modrinth.com/v2"
USER_AGENT = "RuzgarMC/2.3.0 (local Minecraft launcher)"

MODRINTH_LOADER = {
    "fabric": "fabric",
    "quilt": "quilt",
    "forge": "forge",
    "neoforge": "neoforge",
}
PLUGIN_LOADERS = ("paper", "purpur", "spigot", "bukkit", "folia")
# Arama sonuçlarındaki "categories" alanı hem yükleyicileri hem etiketleri taşır.
KNOWN_LOADERS = frozenset(MODRINTH_LOADER.values()) | frozenset(PLUGIN_LOADERS) | frozenset(
    ("iris", "optifine", "canvas", "vanilla", "minecraft", "datapack", "folia")
)

PROJECT_TYPES = ("mod", "modpack", "resourcepack", "shader", "datapack", "plugin")
TYPE_LABELS = {
    "mod": "Mod",
    "modpack": "Mod paketi",
    "resourcepack": "Kaynak paketi",
    "shader": "Shader",
    "datapack": "Veri paketi",
    "plugin": "Eklenti",
}
TYPE_URL_PATH = {
    "mod": "mod",
    "modpack": "modpack",
    "resourcepack": "resourcepack",
    "shader": "shader",
    "datapack": "datapack",
    "plugin": "plugin",
}
# Bir örnek/sunucu klasöründe içerik türünün saklandığı klasörler ve meta dosyası.
CONTENT_SPEC = {
    "mod": {"dir": "mods", "disabled": "mods-disabled", "pattern": "*.jar", "meta": "mods.json"},
    "resourcepack": {"dir": "resourcepacks", "disabled": "resourcepacks-disabled", "pattern": "*.zip", "meta": "resourcepacks.json"},
    "shader": {"dir": "shaderpacks", "disabled": "shaderpacks-disabled", "pattern": "*.zip", "meta": "shaderpacks.json"},
    "datapack": {"dir": "datapacks", "disabled": "datapacks-disabled", "pattern": "*.zip", "meta": "datapacks.json"},
    "plugin": {"dir": "plugins", "disabled": "plugins-disabled", "pattern": "*.jar", "meta": "plugins.json"},
}
UPLOAD_EXT = {
    "mod": ".jar",
    "plugin": ".jar",
    "resourcepack": ".zip",
    "shader": ".zip",
    "datapack": ".zip",
    "modpack": ".mrpack",
}


class ModError(Exception):
    pass


def _get(path, params=None, timeout=25):
    url = MODRINTH_API + path
    if params:
        url += "?" + urlencode(params)
    req = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urlopen(req, timeout=timeout) as r:
        return json.load(r)


def _check_type(ptype):
    if ptype not in PROJECT_TYPES:
        raise ModError("Desteklenmeyen içerik türü: %s" % ptype)


def _check_loader(ptype, loader):
    """Yükleyici türü içerik için geçerli mi? Mod paketinde boş/vanilla yükleyici kabul edilir."""
    if ptype == "mod":
        if loader not in MODRINTH_LOADER:
            raise ModError("Bu örnek Vanilla; mod kurmak için Fabric veya Forge örneği oluştur.")
    elif ptype == "modpack":
        if loader and loader not in MODRINTH_LOADER and loader != "vanilla":
            raise ModError("Geçersiz mod yükleyici: %s" % loader)
    elif ptype == "plugin":
        if loader not in PLUGIN_LOADERS:
            raise ModError("Bu sunucu yazılımı eklenti desteklemiyor (Paper gerekli).")


def _facets(ptype, loader, mc):
    _check_type(ptype)
    f = [["project_type:%s" % ptype]]
    if mc:
        f.append(["versions:%s" % mc])
    if ptype in ("mod", "modpack"):
        if loader in MODRINTH_LOADER:
            f.append(["categories:%s" % MODRINTH_LOADER[loader]])
        elif ptype == "mod":
            _check_loader("mod", loader)
    elif ptype == "plugin":
        _check_loader("plugin", loader)
        f.append(["categories:%s" % loader])
    return json.dumps(f)


def _fmt_hit(h):
    cats = h.get("categories") or []
    return {
        "project_id": h.get("project_id"),
        "slug": h.get("slug"),
        "title": h.get("title") or h.get("slug"),
        "description": h.get("description") or "",
        "author": h.get("author") or "",
        "icon_url": h.get("icon_url") or "",
        "downloads": h.get("downloads") or 0,
        "follows": h.get("follows") or 0,
        "project_type": h.get("project_type") or "",
        "categories": [c for c in cats if c not in KNOWN_LOADERS],
        "loaders": [c for c in cats if c in KNOWN_LOADERS],
        "versions": (h.get("versions") or [])[-4:],
        "date_modified": h.get("date_modified") or "",
    }


def search_content(ptype, mc, loader, query="", limit=24, offset=0, index="relevance"):
    _check_type(ptype)
    if index not in ("relevance", "downloads", "follows", "newest", "updated"):
        index = "relevance"
    data = _get("/search", {
        "query": query or "",
        "limit": int(limit),
        "offset": int(offset),
        "index": index,
        "facets": _facets(ptype, loader, mc),
    })
    hits = [_fmt_hit(h) for h in (data.get("hits") or [])]
    return {
        "hits": hits,
        "total": data.get("total_hits") or len(hits),
        "offset": int(offset),
        "limit": int(limit),
        "query": query,
        "loader": loader,
        "mc": mc,
        "project_type": ptype,
        "url_path": TYPE_URL_PATH[ptype],
    }


def search_mods(mc, loader, query="", limit=24, offset=0, index="relevance"):
    return search_content("mod", mc, loader, query, limit, offset, index)


def _fmt_version(v):
    files = v.get("files") or []
    primary = next((f for f in files if f.get("primary")), files[0] if files else None)
    deps = []
    for d in (v.get("dependencies") or []):
        if d.get("dependency_type") == "required":
            deps.append({"project_id": d.get("project_id"), "version_id": d.get("version_id")})
    return {
        "id": v.get("id"),
        "project_id": v.get("project_id"),
        "name": v.get("name") or v.get("version_number"),
        "version_number": v.get("version_number"),
        "version_type": v.get("version_type") or "release",
        "loaders": v.get("loaders") or [],
        "game_versions": v.get("game_versions") or [],
        "dependencies": deps,
        "date_published": v.get("date_published") or "",
        "downloads": v.get("downloads") or 0,
        "file": None if not primary else {
            "url": primary.get("url"),
            "filename": primary.get("filename"),
            "size": primary.get("size") or 0,
            "sha1": (primary.get("hashes") or {}).get("sha1"),
            "sha512": (primary.get("hashes") or {}).get("sha512"),
        },
    }


def project_versions(project_id, mc, loader, limit=40, ptype="mod"):
    _check_type(ptype)
    if ptype in ("mod", "modpack"):
        _check_loader(ptype, loader)
    params = {}
    if mc:
        params["game_versions"] = json.dumps([mc])
    if ptype == "mod":
        params["loaders"] = json.dumps([MODRINTH_LOADER[loader]])
    elif ptype == "modpack":
        if loader in MODRINTH_LOADER:
            params["loaders"] = json.dumps([MODRINTH_LOADER[loader]])
    elif ptype == "plugin":
        _check_loader("plugin", loader)
        params["loaders"] = json.dumps([loader])
    elif ptype == "datapack":
        # Veri paketi projeleri Modrinth'te "mod" türünüdür; doğru dosya (zip) yalnızca
        # datapack yükleyicisiyle süzülünce gelir (aksi halde Fabric/Forge jar seçilir).
        params["loaders"] = json.dumps(["datapack"])
    elif ptype == "resourcepack":
        params["loaders"] = json.dumps(["minecraft"])
    elif ptype == "shader":
        params["loaders"] = json.dumps(["iris", "optifine", "canvas", "vanilla", "minecraft"])
    data = _get("/project/%s/version" % project_id, params or None)
    if not data and "loaders" in params and ptype in ("shader", "resourcepack"):
        # Yeni yükleyici adları çıkmış olabilir; yalnızca oyun sürümüne göre tekrar dene.
        params.pop("loaders", None)
        data = _get("/project/%s/version" % project_id, params or None)
    if not isinstance(data, list):
        data = []
    out = []
    for v in data:
        out.append(_fmt_version(v))
        if len(out) >= limit:
            break
    # yayın tarihine göre yeniden eskiye
    out.sort(key=lambda x: x.get("date_published") or "", reverse=True)
    return out


def project_author(project_id):
    """Modrinth proje yanıtında yazar alanı yoktur; arama ucundan proje kimliğiyle alınır."""
    try:
        data = _get("/search", {
            "query": "",
            "facets": json.dumps([["project_id:%s" % project_id]]),
            "limit": 1,
        })
        hits = data.get("hits") or []
        if hits and hits[0].get("project_id") == project_id:
            return hits[0].get("author") or ""
    except Exception:  # noqa: BLE001
        pass
    return ""


def _effective_type(requested, real_type):
    """Modrinth'te veri paketi ve eklentiler çoğunlukla "mod" türü altında listelenir."""
    if requested in ("datapack", "plugin") and real_type == "mod":
        return requested
    return real_type


def project_detail(project_id, mc, loader, ptype=None):
    p = _get("/project/%s" % project_id)
    raw_type = p.get("project_type") or ptype or "mod"
    if raw_type not in PROJECT_TYPES:
        raw_type = "mod"
    view_type = _effective_type(ptype, raw_type)
    versions = []
    message = ""
    try:
        versions = project_versions(p.get("id") or project_id, mc or None, loader, ptype=view_type)
    except ModError as e:
        message = str(e)
    cats = p.get("categories") or []
    return {
        "project_id": p.get("id"),
        "slug": p.get("slug"),
        "title": p.get("title"),
        "author": project_author(p.get("id") or project_id),
        "description": p.get("description") or "",
        "body": (p.get("body") or "")[:1500],
        "icon_url": p.get("icon_url") or "",
        "downloads": p.get("downloads") or 0,
        "follows": p.get("follows") or 0,
        "project_type": view_type,
        "modrinth_type": raw_type,
        "url_path": TYPE_URL_PATH.get(view_type, "mod"),
        "categories": [c for c in cats if c not in KNOWN_LOADERS],
        "loaders": [c for c in cats if c in KNOWN_LOADERS],
        "source_url": p.get("source_url") or "",
        "issues_url": p.get("issues_url") or "",
        "versions": versions,
        "message": message,
    }


def get_version(version_id):
    return _fmt_version(_get("/version/%s" % version_id))


def _pick_version(versions):
    if not versions:
        return None
    for v in versions:
        if v.get("version_type") == "release":
            return v
    return versions[0]


def resolve_plan(project_id, version_id, mc, loader, log=None, ptype=None):
    """İstenen içerik + (mod/eklentide) zorunlu bağımlılıklar için kurulum planı üretir."""
    if ptype is None:
        ptype = "mod"
    _check_type(ptype)
    if ptype in ("mod", "modpack"):
        _check_loader(ptype, loader)
    elif ptype == "plugin":
        _check_loader("plugin", loader)
    follow_deps = ptype in ("mod", "plugin")
    plan = []
    seen_projects = set()
    seen_versions = set()
    queue = [(project_id, version_id)]
    guard = 0
    while queue and guard < 60:
        guard += 1
        pid, vid = queue.pop(0)
        if pid in seen_projects:
            continue
        seen_projects.add(pid)
        try:
            proj = _get("/project/%s" % pid)
        except Exception as e:  # noqa: BLE001
            if log:
                log("Bağımlılık projesi alınamadı (%s): %s" % (pid, e))
            if guard == 1:
                raise ModError("Proje bilgileri alınamadı: %s" % e)
            continue
        real_type = proj.get("project_type") or ptype
        if real_type not in PROJECT_TYPES:
            real_type = "mod"
        if guard == 1:
            view_type = _effective_type(ptype, real_type)
            if ptype and view_type != ptype:
                raise ModError("Bu proje %s değil (%s)." % (TYPE_LABELS.get(ptype, ptype), TYPE_LABELS.get(real_type, real_type)))
            vtype = view_type
        else:
            # Bağımlılık: eklenti kurulumunda "mod" türündeki projeler de eklenti olabilir.
            view_type = real_type
            if real_type == "mod" and ptype in ("plugin", "datapack"):
                vtype = ptype
            else:
                vtype = real_type
        ver = None
        if vid and vid not in seen_versions:
            try:
                v = get_version(vid)
                if v.get("file"):
                    ver = v
            except Exception:  # noqa: BLE001
                ver = None
        if ver is None:
            try:
                if vtype == "mod":
                    if loader not in MODRINTH_LOADER:
                        raise ModError("Bu içerik için mod yükleyici gerekli.")
                    vers = project_versions(pid, mc, loader, ptype="mod")
                elif vtype == "modpack":
                    vers = project_versions(pid, mc, loader if loader in MODRINTH_LOADER else None, ptype="modpack")
                elif vtype == "plugin":
                    p_loader = loader if loader in PLUGIN_LOADERS else "paper"
                    vers = project_versions(pid, mc, p_loader, ptype="plugin")
                elif vtype == "datapack":
                    vers = project_versions(pid, mc, None, ptype="datapack")
                else:
                    vers = project_versions(pid, mc, None, ptype=vtype)
            except Exception as e:  # noqa: BLE001
                if log:
                    log("Sürüm listesi alınamadı (%s): %s" % (proj.get("title"), e))
                vers = []
            ver = _pick_version(vers)
        if not ver or not ver.get("file"):
            if log:
                log("Uyumlu sürüm bulunamadı: %s (%s %s)" % (proj.get("title"), mc, loader or "-"))
            if guard == 1:
                raise ModError("Bu sürüm (%s / %s) için uyumlu içerik bulunamadı." % (mc, loader or "-"))
            continue
        if ver["id"] in seen_versions:
            continue
        seen_versions.add(ver["id"])
        authors = proj.get("authors") or []
        plan.append({
            "project_id": proj.get("id") or pid,
            "slug": proj.get("slug") or "",
            "name": proj.get("title") or pid,
            "description": proj.get("description") or "",
            "icon_url": proj.get("icon_url") or "",
            "author": (authors[0].get("name") if authors else "") or project_author(proj.get("id") or pid),
            "version_id": ver["id"],
            "version_number": ver["version_number"] or ver["name"],
            "version_type": ver.get("version_type") or "release",
            "file": ver["file"],
            "project_type": view_type,
        })
        if not follow_deps:
            break
        for dep in ver.get("dependencies") or []:
            dpid = dep.get("project_id")
            if dpid and dpid not in seen_projects:
                queue.append((dpid, dep.get("version_id")))
    return plan


# ------------------------------------------------------------ kurulu içerik
def _spec(ptype):
    if ptype not in CONTENT_SPEC:
        raise ModError("Desteklenmeyen içerik türü: %s" % ptype)
    return CONTENT_SPEC[ptype]


def content_dirs(root, ptype="mod"):
    spec = _spec(ptype)
    root = Path(root)
    enabled = root / spec["dir"]
    disabled = root / spec["disabled"]
    enabled.mkdir(parents=True, exist_ok=True)
    disabled.mkdir(parents=True, exist_ok=True)
    return enabled, disabled


def meta_path(root, ptype="mod"):
    return Path(root) / _spec(ptype)["meta"]


def load_content_meta(root, ptype="mod"):
    p = meta_path(root, ptype)
    if not p.exists():
        return {}
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:  # noqa: BLE001
        return {}


def save_content_meta(root, ptype, meta):
    p = meta_path(root, ptype)
    try:
        p.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass


def safe_filename(filename):
    """Yalnızca dosya adını kabul eder; yol ayracı veya .. içeremez."""
    name = str(filename or "").strip()
    if not name or name in (".", ".."):
        raise ModError("Geçersiz dosya adı.")
    if "/" in name or "\\" in name or "\x00" in name or ":" in name:
        raise ModError("Geçersiz dosya adı: %s" % name)
    if name.startswith("."):
        raise ModError("Geçersiz dosya adı: %s" % name)
    return name


def sanitize_upload_name(filename, ptype):
    """Kullanıcının yüklediği dosya için güvenli ve doğru uzantılı ad üretir."""
    _spec(ptype) if ptype != "modpack" else None
    if ptype not in PROJECT_TYPES:
        raise ModError("Desteklenmeyen içerik türü.")
    base = str(filename or "").replace("\\", "/").split("/")[-1].strip()
    base = re.sub(r"[\x00-\x1f<>:\"|?*]+", "_", base)
    base = re.sub(r"\s+", " ", base).strip(" .")
    if not base:
        base = "icerik"
    ext = UPLOAD_EXT[ptype]
    low = base.lower()
    if not low.endswith(ext):
        stem = base
        for e in (".jar", ".zip", ".mrpack", ".mcpack", ".mcaddon"):
            if low.endswith(e):
                stem = base[:-len(e)]
                break
        base = stem[:80].strip(" .") or "icerik"
        base += ext
    if len(base) > 120:
        base = base[:120 - len(ext)] + ext
    return base


def list_content(root, ptype="mod"):
    spec = _spec(ptype)
    root = Path(root)
    enabled_dir, disabled_dir = content_dirs(root, ptype)
    meta = load_content_meta(root, ptype)
    items = []
    used = set()
    for enabled, folder in ((True, enabled_dir), (False, disabled_dir)):
        for f in sorted(folder.glob(spec["pattern"])):
            if not f.is_file():
                continue
            m = meta.get(f.name) or {}
            used.add(f.name)
            items.append({
                "type": ptype,
                "filename": f.name,
                "enabled": enabled,
                "size": f.stat().st_size,
                "project_id": m.get("project_id") or None,
                "slug": m.get("slug") or "",
                "name": m.get("name") or f.stem,
                "version_id": m.get("version_id") or "",
                "version_number": m.get("version_number") or "",
                "icon_url": m.get("icon_url") or "",
                "description": m.get("description") or "",
                "author": m.get("author") or "",
                "source": m.get("source") or ("modrinth" if m.get("project_id") else ""),
                "known": bool(m),
            })
    items.sort(key=lambda x: (not x["enabled"], (x["name"] or "").lower()))
    cleaned = {k: v for k, v in meta.items() if k in used}
    if len(cleaned) != len(meta):
        save_content_meta(root, ptype, cleaned)
    return items


def toggle_content(root, ptype, filename):
    filename = safe_filename(filename)
    enabled_dir, disabled_dir = content_dirs(root, ptype)
    src = enabled_dir / filename
    dst = disabled_dir / filename
    if src.exists():
        dst.parent.mkdir(parents=True, exist_ok=True)
        src.replace(dst)
        return False
    src2 = disabled_dir / filename
    if src2.exists():
        src2.replace(enabled_dir / filename)
        return True
    raise ModError("Dosya bulunamadı: %s" % filename)


def remove_content(root, ptype, filename):
    filename = safe_filename(filename)
    enabled_dir, disabled_dir = content_dirs(root, ptype)
    removed = False
    for folder in (enabled_dir, disabled_dir):
        f = folder / filename
        if f.exists():
            try:
                f.unlink()
                removed = True
            except OSError:
                pass
    meta = load_content_meta(root, ptype)
    if filename in meta:
        meta.pop(filename, None)
        save_content_meta(root, ptype, meta)
    return removed


# Eski (mod) API uyumluluğu
def mods_dirs(inst_dir):
    return content_dirs(inst_dir, "mod")


def load_meta(inst_dir):
    return load_content_meta(inst_dir, "mod")


def save_meta(inst_dir, meta):
    save_content_meta(inst_dir, "mod", meta)


def list_installed(inst_dir):
    return list_content(inst_dir, "mod")


def toggle_mod(inst_dir, filename):
    return toggle_content(inst_dir, "mod", filename)


def remove_mod(inst_dir, filename):
    return remove_content(inst_dir, "mod", filename)


def disable_all_mods(inst_dir):
    """Etkinleştirilmiş tüm modları mods-disabled klasörüne taşır; taşınan sayısını döndürür."""
    inst_dir = Path(inst_dir)
    mod_dir, disabled = content_dirs(inst_dir, "mod")
    count = 0
    for f in sorted(mod_dir.glob("*.jar")):
        if not f.is_file():
            continue
        dst = disabled / f.name
        try:
            if dst.exists():
                # Aynı adlı devre dışı dosya varsa etkin olanı benzersiz adla sakla.
                stem, suffix, n = f.stem, f.suffix, 1
                while dst.exists():
                    dst = disabled / ("%s-disabled%d%s" % (stem, n, suffix))
                    n += 1
            f.replace(dst)
            count += 1
        except OSError:
            continue
    return count


# ------------------------------------------------------- veri paketi senkronu
def sync_datapacks(inst_dir):
    """Etkin veri paketlerini mevcut dünyaların datapacks klasörlerine kopyalar.

    Daha önce kopyalanmış ama artık devre dışı bırakılmış paketleri kaldırır.
    Dönen değer güncellenen dünya sayısıdır.
    """
    inst_dir = Path(inst_dir)
    enabled_dir, _disabled = content_dirs(inst_dir, "datapack")
    names = sorted(f.name for f in enabled_dir.glob("*.zip") if f.is_file())
    saves = inst_dir / "saves"
    if not saves.exists():
        return 0
    count = 0
    for world in saves.iterdir():
        if not world.is_dir():
            continue
        # Yalnızca gerçek dünyalar (level.dat bulunanlar) senkronlanır.
        if not (world / "level.dat").exists():
            continue
        dp = world / "datapacks"
        dp.mkdir(parents=True, exist_ok=True)
        manifest = dp / ".ruzgar-datapacks.json"
        prev = []
        if manifest.exists():
            try:
                prev = json.loads(manifest.read_text(encoding="utf-8"))
                if not isinstance(prev, list):
                    prev = []
            except Exception:  # noqa: BLE001
                prev = []
        for old in prev:
            if old not in names:
                p = dp / os.path.basename(str(old))
                if p.exists():
                    try:
                        p.unlink()
                    except OSError:
                        pass
        for n in names:
            src = enabled_dir / n
            dst = dp / n
            try:
                if (not dst.exists() or dst.stat().st_size != src.stat().st_size
                        or dst.stat().st_mtime < src.stat().st_mtime):
                    shutil.copy2(src, dst)
            except OSError:
                pass
        try:
            manifest.write_text(json.dumps(names, ensure_ascii=False), encoding="utf-8")
        except OSError:
            pass
        count += 1
    return count
