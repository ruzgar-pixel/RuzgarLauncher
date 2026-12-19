#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
RuzgarMC - Mod yöneticisi (Modrinth API)
========================================
Tüm Minecraft sürümleri ve Fabric / Forge / Quilt / NeoForge için
Modrinth üzerinden mod arar, bağımlılıklarıyla birlikte indirir.
"""
import json
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

MODRINTH_API = "https://api.modrinth.com/v2"
USER_AGENT = "RuzgarMC/2.0.0 (local Minecraft launcher)"

MODRINTH_LOADER = {
    "fabric": "fabric",
    "quilt": "quilt",
    "forge": "forge",
    "neoforge": "neoforge",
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


def _facets(loader, mc):
    f = [["project_type:mod"]]
    if mc:
        f.append(["versions:%s" % mc])
    if loader:
        f.append(["categories:%s" % loader])
    return json.dumps(f)


def _fmt_hit(h):
    return {
        "project_id": h.get("project_id"),
        "slug": h.get("slug"),
        "title": h.get("title") or h.get("slug"),
        "description": h.get("description") or "",
        "author": h.get("author") or "",
        "icon_url": h.get("icon_url") or "",
        "downloads": h.get("downloads") or 0,
        "follows": h.get("follows") or 0,
        "categories": [c for c in (h.get("categories") or []) if c not in ("fabric", "forge", "quilt", "neoforge")],
        "loaders": [c for c in (h.get("categories") or []) if c in ("fabric", "forge", "quilt", "neoforge")],
        "versions": (h.get("versions") or [])[-4:],
        "date_modified": h.get("date_modified") or "",
    }


def search_mods(mc, loader, query="", limit=24, offset=0, index="relevance"):
    if loader not in MODRINTH_LOADER:
        raise ModError("Bu örnek Vanilla; mod kurmak için Fabric veya Forge örneği oluştur.")
    if index not in ("relevance", "downloads", "follows", "newest", "updated"):
        index = "relevance"
    data = _get("/search", {
        "query": query or "",
        "limit": int(limit),
        "offset": int(offset),
        "index": index,
        "facets": _facets(MODRINTH_LOADER[loader], mc),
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
    }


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
        },
    }


def project_versions(project_id, mc, loader, limit=40):
    if loader not in MODRINTH_LOADER:
        raise ModError("Bu örnek Vanilla; mod kurmak için Fabric veya Forge örneği oluştur.")
    params = {
        "loaders": json.dumps([MODRINTH_LOADER[loader]]),
        "game_versions": json.dumps([mc]),
    }
    data = _get("/project/%s/version" % project_id, params)
    out = []
    for v in data:
        fv = _fmt_version(v)
        out.append(fv)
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


def project_detail(project_id, mc, loader):
    p = _get("/project/%s" % project_id)
    versions = project_versions(project_id, mc, loader)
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
        "categories": [c for c in (p.get("categories") or []) if c not in ("fabric", "forge", "quilt", "neoforge")],
        "loaders": [c for c in (p.get("categories") or []) if c in ("fabric", "forge", "quilt", "neoforge")],
        "source_url": p.get("source_url") or "",
        "issues_url": p.get("issues_url") or "",
        "versions": versions,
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


def resolve_plan(project_id, version_id, mc, loader, log=None):
    """İstenen mod + zorunlu bağımlılıkları için kurulum planı üretir."""
    if loader not in MODRINTH_LOADER:
        raise ModError("Bu örnek Vanilla; mod kurmak için Fabric veya Forge örneği oluştur.")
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
            continue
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
                vers = project_versions(pid, mc, loader)
            except Exception as e:  # noqa: BLE001
                if log:
                    log("Sürüm listesi alınamadı (%s): %s" % (proj.get("title"), e))
                vers = []
            ver = _pick_version(vers)
        if not ver or not ver.get("file"):
            if log:
                log("Uyumlu sürüm bulunamadı: %s (%s %s)" % (proj.get("title"), mc, loader))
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
            "project_type": proj.get("project_type") or "mod",
        })
        for dep in ver.get("dependencies") or []:
            dpid = dep.get("project_id")
            if dpid and dpid not in seen_projects:
                queue.append((dpid, dep.get("version_id")))
    return plan


# ------------------------------------------------------------ kurulu modlar
def mods_dirs(inst_dir):
    inst_dir = Path(inst_dir)
    mods = inst_dir / "mods"
    disabled = inst_dir / "mods-disabled"
    mods.mkdir(parents=True, exist_ok=True)
    disabled.mkdir(parents=True, exist_ok=True)
    return mods, disabled


def load_meta(inst_dir):
    p = Path(inst_dir) / "mods.json"
    if not p.exists():
        return {}
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:  # noqa: BLE001
        return {}


def save_meta(inst_dir, meta):
    p = Path(inst_dir) / "mods.json"
    p.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")


def list_installed(inst_dir):
    inst_dir = Path(inst_dir)
    mods, disabled = mods_dirs(inst_dir)
    meta = load_meta(inst_dir)
    items = []
    used = set()
    for enabled, folder in ((True, mods), (False, disabled)):
        for f in sorted(folder.glob("*.jar")):
            if not f.is_file():
                continue
            m = meta.get(f.name) or {}
            used.add(f.name)
            items.append({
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
                "known": bool(m),
            })
    items.sort(key=lambda x: (not x["enabled"], (x["name"] or "").lower()))
    # meta'da olup dosyası silinmiş kayıtları temizle
    cleaned = {k: v for k, v in meta.items() if k in used}
    if len(cleaned) != len(meta):
        save_meta(inst_dir, cleaned)
    return items


def toggle_mod(inst_dir, filename):
    inst_dir = Path(inst_dir)
    mods, disabled = mods_dirs(inst_dir)
    src = mods / filename
    dst = disabled / filename
    if src.exists():
        dst.parent.mkdir(parents=True, exist_ok=True)
        src.replace(dst)
        return False
    src2 = disabled / filename
    if src2.exists():
        src2.replace(mods / filename)
        return True
    raise ModError("Mod dosyası bulunamadı: %s" % filename)


def disable_all_mods(inst_dir):
    """Etkinleştirilmiş tüm modları mods-disabled klasörüne taşır; taşınan sayısını döndürür."""
    inst_dir = Path(inst_dir)
    mod_dir, disabled = mods_dirs(inst_dir)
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


def remove_mod(inst_dir, filename):
    inst_dir = Path(inst_dir)
    mods, disabled = mods_dirs(inst_dir)
    removed = False
    for folder in (mods, disabled):
        f = folder / filename
        if f.exists():
            try:
                f.unlink()
                removed = True
            except OSError:
                pass
    meta = load_meta(inst_dir)
    if filename in meta:
        meta.pop(filename, None)
        save_meta(inst_dir, meta)
    return removed
