#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
RuzgarMC - Motor (engine)
=========================
Minecraft sürümlerini indirir, Java çalışma zamanını otomatik kurar,
Fabric / Quilt / Forge / NeoForge yükleyicilerini hazırlar ve oyunu başlatır.

Bu modül hem GUI (ruzgarmc.py) hem de eski komut satırı kullanımı için çalışır.
"""
import argparse
import glob
import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

VERSION = "2.4.0"
MANIFEST_URL = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json"
RESOURCES_URL = "https://resources.download.minecraft.net/"
MAVEN_URL = "https://libraries.minecraft.net/"
JAVA_RUNTIME_ALL_URL = (
    "https://launchermeta.mojang.com/v1/products/java-runtime/"
    "2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json"
)
FABRIC_META = "https://meta.fabricmc.net/v2"
QUILT_META = "https://meta.quiltmc.org/v3"
FORGE_PROMOS_URL = "https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json"
FORGE_MAVEN = "https://maven.minecraftforge.net"
NEOFORGE_MAVEN = "https://maven.neoforged.net/releases"
USER_AGENT = "RuzgarMC/%s (local Minecraft launcher)" % VERSION

_SYSTEM = platform.system().lower()
OS_NAME = {"windows": "windows", "darwin": "osx", "linux": "linux"}.get(_SYSTEM, _SYSTEM)
IS_WIN = OS_NAME == "windows"

LOADERS = ("vanilla", "fabric", "quilt", "forge", "neoforge")
LOADER_LABELS = {
    "vanilla": "Vanilla",
    "fabric": "Fabric",
    "quilt": "Quilt",
    "forge": "Forge",
    "neoforge": "NeoForge",
}


class Cancelled(Exception):
    """Kullanıcı işi iptal etti."""


# ----------------------------------------------------------------- HTTP
def http_json(url, timeout=30):
    req = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urlopen(req, timeout=timeout) as r:
        return json.load(r)


def http_text(url, timeout=30):
    req = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def sha1_file(path):
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def _prog_add_bytes(progress, n):
    if progress is not None:
        progress.add_bytes(n)


def _prog_check(progress):
    if progress is not None:
        progress.check()


def _prog_log(progress, msg):
    if progress is not None:
        progress.log(msg)


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def sha512_file(path):
    h = hashlib.sha512()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def _hash_matches(path, sha1=None, sha256=None, sha512=None):
    try:
        if sha1:
            return sha1_file(path).lower() == str(sha1).lower(), "sha1"
        if sha256:
            return sha256_file(path).lower() == str(sha256).lower(), "sha256"
        if sha512:
            return sha512_file(path).lower() == str(sha512).lower(), "sha512"
    except OSError:
        return False, ""
    return None, ""


def download_file(url, dest, sha1=None, size=None, progress=None, retries=3,
                  timeout=90, executable=False, sha256=None, sha512=None):
    """Bir dosyayı indirir. Varsa ve doğruysa atlar. İlerlemeyi progress'e bildirir."""
    dest = Path(dest)
    if dest.exists() and dest.stat().st_size > 0:
        ok, _algo = _hash_matches(dest, sha1, sha256, sha512)
        if ok is None:
            ok = bool(size) and dest.stat().st_size == size if size else True
        if ok:
            _prog_add_bytes(progress, dest.stat().st_size if size is None else size)
            return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    part = dest.with_name(dest.name + ".part")
    last = None
    for attempt in range(retries):
        _prog_check(progress)
        try:
            req = Request(url, headers={"User-Agent": USER_AGENT})
            with urlopen(req, timeout=timeout) as r, open(part, "wb") as f:
                while True:
                    _prog_check(progress)
                    chunk = r.read(256 * 1024)
                    if not chunk:
                        break
                    f.write(chunk)
                    _prog_add_bytes(progress, len(chunk))
            ok, algo = _hash_matches(part, sha1, sha256, sha512)
            if ok is False:
                raise IOError("%s uyuşmazlığı" % algo)
            os.replace(part, dest)
            if executable:
                try:
                    os.chmod(dest, os.stat(dest).st_mode | 0o111)
                except OSError:
                    pass
            return dest
        except Cancelled:
            try:
                part.unlink()
            except OSError:
                pass
            raise
        except Exception as e:  # noqa: BLE001
            last = e
            try:
                part.unlink()
            except OSError:
                pass
    raise RuntimeError("İndirilemedi: %s (%s)" % (url, last))


def _norm_job(j):
    url, dest = j[0], j[1]
    sha1 = j[2] if len(j) > 2 else None
    size = j[3] if len(j) > 3 else None
    executable = j[4] if len(j) > 4 else False
    return (url, dest, sha1, size, executable)


def download_many(jobs, workers=8, progress=None, label="dosyalar"):
    """jobs: [(url, dest, sha1[, size[, executable]])]"""
    norm = [_norm_job(j) for j in jobs]
    if not norm:
        return 0
    if progress is not None:
        progress.add_files(len(norm), sum((j[3] or 0) for j in norm))
        progress.log("%s: %d dosya" % (label, len(norm)))
    total = len(norm)
    done = 0
    first_error = None

    def work(j):
        download_file(j[0], j[1], j[2], j[3], progress=progress, executable=j[4])

    with ThreadPoolExecutor(max_workers=max(1, workers)) as ex:
        futs = [ex.submit(work, j) for j in norm]
        for fut in futs:
            try:
                fut.result()
            except Cancelled:
                raise
            except Exception as e:  # noqa: BLE001
                if first_error is None:
                    first_error = e
                continue
            done += 1
            if progress is not None:
                progress.file_done()
            elif done % 250 == 0 or done == total:
                print("  %d/%d" % (done, total))
    if first_error is not None:
        raise first_error
    return total


# ------------------------------------------------------- rules / maven
def rule_matches(rule, features):
    os_block = rule.get("os") or {}
    if os_block.get("name") and os_block["name"] != OS_NAME:
        return False
    arch = os_block.get("arch")
    if arch:
        is_64 = platform.architecture()[0] == "64bit"
        if arch == "x86" and is_64:
            return False
        if arch in ("x86_64", "amd64") and not is_64:
            return False
    for k, v in (rule.get("features") or {}).items():
        if bool(features.get(k, False)) != bool(v):
            return False
    return True


def allowed_by_rules(rules, features):
    if not rules:
        return True
    result = False
    for r in rules:
        if rule_matches(r, features):
            result = r.get("action") == "allow"
    return result


def maven_path(name):
    """group:artifact:version[:classifier][@ext] -> maven relative path"""
    ext = "jar"
    if "@" in name:
        name, ext = name.rsplit("@", 1)
    parts = name.split(":")
    if len(parts) < 3:
        raise ValueError("Geçersiz maven adı: %s" % name)
    group, artifact, version = parts[0], parts[1], parts[2]
    classifier = parts[3] if len(parts) > 3 else None
    fname = "%s-%s%s.%s" % (artifact, version, ("-" + classifier) if classifier else "", ext)
    return "/".join(group.split(".")) + "/" + artifact + "/" + version + "/" + fname


def collect_libraries(vjson, lib_dir, features=None):
    """(classpath_listesi, native_jar_listesi, indirme_isleri)"""
    features = features or {}
    cp, natives, jobs = [], [], []
    seen_paths = set()
    seen_cp = set()

    def add_job(art, p):
        if str(p) in seen_paths:
            return
        seen_paths.add(str(p))
        jobs.append((art["url"], p, art.get("sha1"), art.get("size")))

    def add_cp(p):
        # BootstrapLauncher (NeoForge/Forge) aynı jar'ı classpath'te iki kez görünce
        # "Duplicate key" hatası verir; bu yüzden classpath tekilleştirilir.
        if str(p) in seen_cp:
            return
        seen_cp.add(str(p))
        cp.append(str(p))

    for lib in vjson.get("libraries", []):
        if not allowed_by_rules(lib.get("rules"), features):
            continue
        dl = lib.get("downloads") or {}
        nat = lib.get("natives")
        if nat is not None:
            key = nat.get(OS_NAME)
            if not key:
                continue
            key = key.replace("${arch}", "64" if platform.architecture()[0] == "64bit" else "32")
            art = (dl.get("classifiers") or {}).get(key)
            if art and art.get("url"):
                p = lib_dir / art["path"]
                add_job(art, p)
                natives.append(p)
            continue
        art = dl.get("artifact")
        if art and art.get("url"):
            if not art.get("path"):
                continue
            p = lib_dir / art["path"]
            add_job(art, p)
            add_cp(p)
            continue
        name = lib.get("name")
        if name:
            rel = maven_path(name)
            base = lib.get("url") or MAVEN_URL
            if not base.endswith("/"):
                base += "/"
            p = lib_dir / rel
            if str(p) not in seen_paths:
                seen_paths.add(str(p))
                jobs.append((base + rel, p, None, None))
            add_cp(p)
    return cp, natives, jobs


# ------------------------------------------------------------- versions
def get_manifest(core, force=False):
    now = time.time()
    cache_path = core.cache_dir / "version_manifest_v2.json"
    if not force and core._manifest and now - core._manifest_time < 1800:
        return core._manifest
    if not force and cache_path.exists() and now - cache_path.stat().st_mtime < 1800:
        try:
            data = json.loads(cache_path.read_text(encoding="utf-8"))
            core._manifest = data
            core._manifest_time = now
            return data
        except Exception:  # noqa: BLE001
            pass
    try:
        data = http_json(MANIFEST_URL, timeout=30)
        try:
            cache_path.parent.mkdir(parents=True, exist_ok=True)
            cache_path.write_text(json.dumps(data), encoding="utf-8")
        except OSError:
            pass
        core._manifest = data
        core._manifest_time = now
        return data
    except Exception:
        if cache_path.exists():
            try:
                data = json.loads(cache_path.read_text(encoding="utf-8"))
                core._manifest = data
                core._manifest_time = now
                return data
            except Exception:  # noqa: BLE001
                pass
        raise


def manifest_entry(core, vid):
    m = get_manifest(core)
    entry = next((v for v in m["versions"] if v["id"] == vid), None)
    return entry, m


def ensure_version_json(core, vid, progress=None):
    p = core.versions_dir / vid / (vid + ".json")
    if p.exists():
        return p
    entry, _ = manifest_entry(core, vid)
    if not entry:
        raise RuntimeError("Sürüm bulunamadı: %s" % vid)
    download_file(entry["url"], p, entry.get("sha1"), progress=progress)
    return p


def base_version_id(vid):
    """1.21.1 / 26.4.1 gibi temel sürüm kimliği (snapshot'lar dahil)."""
    return vid


def resolve_version(core, vid, progress=None, _seen=None):
    """Sürüm JSON'unu yükler; inheritsFrom zincirini birleştirir."""
    _seen = _seen or set()
    if vid in _seen:
        raise RuntimeError("Sürüm zincirinde döngü: %s" % vid)
    _seen.add(vid)
    path = ensure_version_json(core, vid, progress=progress)
    vjson = json.loads(path.read_text(encoding="utf-8"))
    parent_id = vjson.get("inheritsFrom")
    if not parent_id:
        vjson = dict(vjson)
        vjson["_client_id"] = vid
        return vjson
    parent = resolve_version(core, parent_id, progress=progress, _seen=_seen)
    merged = dict(vjson)
    merged["libraries"] = list(vjson.get("libraries") or []) + list(parent.get("libraries") or [])
    if "arguments" in vjson or "arguments" in parent:
        pa = parent.get("arguments") or {}
        ca = vjson.get("arguments") or {}
        merged["arguments"] = {
            "jvm": list(pa.get("jvm") or []) + list(ca.get("jvm") or []),
            "game": list(pa.get("game") or []) + list(ca.get("game") or []),
        }
        if "minecraftArguments" in parent and "minecraftArguments" not in vjson:
            merged["minecraftArguments"] = parent["minecraftArguments"]
    elif "minecraftArguments" in parent and "minecraftArguments" not in vjson:
        merged["minecraftArguments"] = parent["minecraftArguments"]
    for k in ("assetIndex", "assets", "downloads", "javaVersion", "logging",
              "type", "releaseTime", "complianceLevel"):
        if k not in merged and k in parent:
            merged[k] = parent[k]
    merged["_client_id"] = parent.get("_client_id") or parent_id
    return merged


def download_assets(core, vjson, progress=None, workers=8):
    idx = vjson.get("assetIndex")
    if not idx:
        return
    idx_path = core.assets_dir / "indexes" / (idx["id"] + ".json")
    download_file(idx["url"], idx_path, idx.get("sha1"), idx.get("size"), progress=progress)
    index = json.loads(idx_path.read_text(encoding="utf-8"))
    objects = index.get("objects") or {}
    seen, jobs = set(), []
    for o in objects.values():
        h = o["hash"]
        if h in seen:
            continue
        seen.add(h)
        dest = core.assets_dir / "objects" / h[:2] / h
        jobs.append((RESOURCES_URL + h[:2] + "/" + h, dest, h, o.get("size")))
    download_many(jobs, workers=workers, progress=progress, label="Assetler")
    if index.get("virtual"):
        vdir = core.assets_dir / "virtual" / idx["id"]
        for name, o in objects.items():
            dest = vdir / name
            src = core.assets_dir / "objects" / o["hash"][:2] / o["hash"]
            if not dest.exists() and src.exists():
                try:
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(src, dest)
                except OSError:
                    pass


def extract_natives(native_jars, natives_dir):
    natives_dir = Path(natives_dir)
    if natives_dir.exists():
        shutil.rmtree(natives_dir, ignore_errors=True)
    natives_dir.mkdir(parents=True, exist_ok=True)
    for jar in native_jars:
        if not Path(jar).exists():
            continue
        try:
            with zipfile.ZipFile(jar) as z:
                for n in z.namelist():
                    if n.startswith("META-INF/") or n.endswith("/"):
                        continue
                    z.extract(n, natives_dir)
        except zipfile.BadZipFile:
            continue


def features_for(config, server=None, vid=""):
    res = config.get("resolution") or {}
    w, h = int(res.get("width") or 0), int(res.get("height") or 0)
    feats = {
        "is_demo_user": False,
        "has_custom_resolution": bool(w > 0 and h > 0),
    }
    if server and supports_quick_play(vid):
        feats["has_quick_plays_support"] = True
        feats["is_quick_play_multiplayer"] = True
    return feats


def uses_builtin_game_layer(vjson):
    """Forge/NeoForge (BootstrapLauncher + FML) oyun jar'ını kendisi yükler."""
    if vjson.get("mainClass") == "cpw.mods.bootstraplauncher.BootstrapLauncher":
        return True
    for a in (vjson.get("arguments") or {}).get("jvm") or []:
        if isinstance(a, str) and "fml.pluginLayerLibraries" in a:
            return True
    return False


def ensure_version_files(core, vid, progress=None, workers=8, features=None,
                         log=None, extract=True):
    """Vanilla/loader sürümünün tüm dosyalarını hazırlar."""
    features = features or {}
    vjson = resolve_version(core, vid, progress=progress)
    cp, native_jars, lib_jobs = collect_libraries(vjson, core.lib_dir, features)
    client = vjson["downloads"]["client"]
    client_id = vjson.get("_client_id") or vid
    client_path = core.versions_dir / client_id / (client_id + ".jar")
    jobs = lib_jobs + [(client["url"], client_path, client.get("sha1"), client.get("size"))]
    if log:
        log("Kütüphaneler ve client hazırlanıyor (%d dosya)..." % len(jobs))
    download_many(jobs, workers=workers, progress=progress, label="Kütüphaneler + client")
    download_assets(core, vjson, progress=progress, workers=workers)
    natives_dir = core.versions_dir / vid / "natives"
    if extract:
        extract_natives(native_jars, natives_dir)
    try:
        (core.versions_dir / vid / ".ruzgar_complete").write_text(VERSION, encoding="utf-8")
    except OSError:
        pass
    launch_cp = cp + [str(client_path)]
    if uses_builtin_game_layer(vjson):
        # Forge/NeoForge kendi oyun jar'ını (libraries/... client-srg veya official)
        # yükler. Vanilla client jar'ı legacy classpath'te kalırsa FML'in
        # "minecraft" modülüyle çakışan "_1._20._1" / "_1._21._1" otomatik modülü
        # oluşur (ResolutionException: Modules minecraft and _1._21._1 export package ...).
        launch_cp = [p for p in launch_cp if p != str(client_path)]
    return vjson, launch_cp, natives_dir, (vjson.get("assetIndex") or {}).get("id", "legacy")


# ---------------------------------------------------------------- Java
def runtime_platform_key():
    machine = platform.machine().lower()
    bits = platform.architecture()[0]
    if _SYSTEM == "windows":
        if "arm" in machine:
            return "windows-arm64"
        return "windows-x64" if bits == "64bit" else "windows-x86"
    if _SYSTEM == "darwin":
        return "mac-os-arm64" if "arm" in machine else "mac-os"
    return "linux" if bits == "64bit" else "linux-i386"


def java_binary_name():
    return "java.exe" if IS_WIN else "java"


_java_version_cache = {}


def java_major(java_path):
    if not java_path:
        return None
    if java_path in _java_version_cache:
        return _java_version_cache[java_path]
    result = None
    try:
        kwargs = {}
        if IS_WIN:
            kwargs["creationflags"] = 0x08000000  # CREATE_NO_WINDOW
        p = subprocess.run([java_path, "-version"], capture_output=True, text=True,
                           timeout=12, **kwargs)
        out = (p.stderr or "") + (p.stdout or "")
        m = re.search(r'version "(\d+)(?:\.(\d+))?', out)
        if m:
            major = int(m.group(1))
            if major == 1 and m.group(2):
                major = int(m.group(2))
            result = major
    except Exception:  # noqa: BLE001
        result = None
    _java_version_cache[java_path] = result
    return result


def find_java_candidates(config_java=None):
    exe = java_binary_name()
    cands = []

    def add(p):
        if p and Path(p).exists() and str(p) not in cands:
            cands.append(str(p))

    if config_java:
        add(config_java)
    jh = os.environ.get("JAVA_HOME")
    if jh:
        add(Path(jh) / "bin" / exe)
    add(shutil.which("java"))
    if IS_WIN:
        patterns = [
            r"C:\Program Files\Eclipse Adoptium\*\bin\java.exe",
            r"C:\Program Files\Java\*\bin\java.exe",
            r"C:\Program Files\Microsoft\jdk*\bin\java.exe",
            r"C:\Program Files\Amazon Corretto\*\bin\java.exe",
            r"C:\Program Files\Zulu\*\bin\java.exe",
            r"C:\Program Files\BellSoft\*\bin\java.exe",
            os.path.expandvars(r"%LOCALAPPDATA%\Programs\Eclipse Adoptium\*\bin\java.exe"),
        ]
        for pat in patterns:
            for m in glob.glob(pat):
                add(m)
    elif _SYSTEM == "darwin":
        for m in glob.glob("/Library/Java/JavaVirtualMachines/*/Contents/Home/bin/java"):
            add(m)
        for m in glob.glob(os.path.expanduser("~/Library/Java/JavaVirtualMachines/*/Contents/Home/bin/java")):
            add(m)
    else:
        for m in glob.glob("/usr/lib/jvm/*/bin/java") + glob.glob(os.path.expanduser("~/.sdkman/candidates/java/*/bin/java")):
            add(m)
    return cands


def java_component_for_major(major):
    return {
        8: "jre-legacy",
        16: "java-runtime-alpha",
        17: "java-runtime-gamma",
        21: "java-runtime-delta",
        25: "java-runtime-epsilon",
    }.get(int(major), "java-runtime-epsilon" if int(major) >= 25 else "java-runtime-gamma")


def _runtime_manifest(core, component, progress=None):
    cache_all = core.cache_dir / "java_runtime_all.json"
    data = None
    if cache_all.exists() and time.time() - cache_all.stat().st_mtime < 86400:
        try:
            data = json.loads(cache_all.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            data = None
    if data is None:
        data = http_json(JAVA_RUNTIME_ALL_URL, timeout=30)
        try:
            cache_all.parent.mkdir(parents=True, exist_ok=True)
            cache_all.write_text(json.dumps(data), encoding="utf-8")
        except OSError:
            pass
    plat = runtime_platform_key()
    entries = (data.get(plat) or {}).get(component) or []
    if not entries:
        raise RuntimeError("Bu bilgisayar için Java çalışma zamanı bulunamadı (%s/%s)" % (plat, component))
    manifest_url = entries[0]["manifest"]["url"]
    manifest_sha = entries[0]["manifest"].get("sha1")
    man_cache = core.cache_dir / ("java_manifest_%s_%s.json" % (component, plat))
    download_file(manifest_url, man_cache, manifest_sha, progress=None)
    return json.loads(man_cache.read_text(encoding="utf-8"))


def download_runtime(core, component, dest_dir, progress=None, workers=6):
    manifest = _runtime_manifest(core, component, progress=progress)
    files = manifest.get("files") or {}
    jobs = []
    for rel, info in files.items():
        ftype = info.get("type", "file")
        target = dest_dir / rel
        if ftype == "directory":
            target.mkdir(parents=True, exist_ok=True)
            continue
        downloads = info.get("downloads") or {}
        raw = downloads.get("raw")
        if not raw or not raw.get("url"):
            # yalnızca lzma varsa atla (nadir)
            continue
        jobs.append((raw["url"], target, raw.get("sha1"), raw.get("size"),
                     bool(raw.get("executable"))))
    _prog_log(progress, "Java çalışma zamanı indiriliyor (%d dosya)..." % len(jobs))
    download_many(jobs, workers=workers, progress=progress, label="Java Runtime")
    dest_dir.mkdir(parents=True, exist_ok=True)
    (dest_dir / ".ruzgar_ready").write_text(VERSION, encoding="utf-8")


def ensure_java(core, component, major, progress=None, log=None, config_java=None,
                workers=4):
    """Gerekli Java sürümünü bulur; yoksa Mojang'dan indirir."""
    if not component:
        component = java_component_for_major(major)
    cands = find_java_candidates(config_java)
    found = []
    for c in cands:
        jv = java_major(c)
        if jv:
            found.append((c, jv))
    if config_java:
        for c, jv in found:
            if os.path.normcase(c) == os.path.normcase(config_java) and jv == int(major):
                return c, jv
    for c, jv in found:
        if jv == int(major):
            if log:
                log("Sistem Java'sı kullanılıyor: Java %s (%s)" % (jv, c))
            return c, jv
    exe = core.runtimes_dir / component / "bin" / java_binary_name()
    marker = core.runtimes_dir / component / ".ruzgar_ready"
    if exe.exists() and marker.exists():
        if log:
            log("Java %s çalışma zamanı hazır." % major)
        return str(exe), int(major)
    try:
        if log:
            log("Java %s bulunamadı; otomatik indiriliyor (%s)..." % (major, component))
        download_runtime(core, component, core.runtimes_dir / component,
                         progress=progress, workers=workers)
        if exe.exists():
            return str(exe), int(major)
    except Cancelled:
        raise
    except Exception as e:  # noqa: BLE001
        if log:
            log("Java indirilemedi: %s" % e)
    for c, jv in found:
        if jv >= int(major):
            if log:
                log("Uyarı: Java %s yerine sistemdeki Java %s kullanılıyor." % (major, jv))
            return c, jv
    raise RuntimeError(
        "Java %s çalışma zamanı indirilemedi. Ayarlar > Oyun bölümünden Java yolunu belirtebilirsin." % major)


# -------------------------------------------------------- loaders
_loader_lists_cache = {}


def supports_quick_play(vid):
    m = re.match(r"^(\d+)(?:\.(\d+))?", str(vid or ""))
    if not m:
        return False
    major = int(m.group(1))
    minor = int(m.group(2) or 0)
    return major > 1 or (major == 1 and minor >= 20)


def forge_promos():
    if "forge" not in _loader_lists_cache:
        _loader_lists_cache["forge"] = http_json(FORGE_PROMOS_URL, timeout=25)
    return _loader_lists_cache["forge"]


NEOFORGE_LEGACY_MC = "1.20.1"  # NeoForge'un ilk sürümü: net.neoforged:forge (47.1.x)


def neoforge_all_versions():
    if "neoforge" not in _loader_lists_cache:
        xml = http_text(NEOFORGE_MAVEN + "/net/neoforged/neoforge/maven-metadata.xml", timeout=25)
        _loader_lists_cache["neoforge"] = re.findall(r"<version>([^<]+)</version>", xml)
    return _loader_lists_cache["neoforge"]


def neoforge_legacy_versions():
    """1.20.1 için NeoForge sürümleri (net.neoforged:forge artifact'ı, '1.20.1-47.1.x' biçiminde)."""
    if "neoforge_legacy" not in _loader_lists_cache:
        xml = http_text(NEOFORGE_MAVEN + "/net/neoforged/forge/maven-metadata.xml", timeout=25)
        vers = []
        for v in re.findall(r"<version>([^<]+)</version>", xml):
            if v.startswith(NEOFORGE_LEGACY_MC + "-"):
                vers.append(v[len(NEOFORGE_LEGACY_MC) + 1:])
            elif v.startswith("47."):
                vers.append(v)
        _loader_lists_cache["neoforge_legacy"] = vers
    return _loader_lists_cache["neoforge_legacy"]


def neoforge_prefix(mc):
    if mc.startswith("1."):
        parts = mc.split(".")
        if len(parts) >= 3:
            return "%s.%s." % (parts[1], parts[2])
        return parts[1] + "."
    return mc + "."


def _version_sort_key(v):
    parts = re.split(r"[.\-+]", v)
    out = []
    for p in parts:
        if p.isdigit():
            out.append((0, int(p)))
        else:
            out.append((1, p))
    return out


def list_loader_versions(loader, mc, limit=20):
    """Bir Minecraft sürümü için yükleyici sürümlerini döndürür: [{version, stable}]"""
    loader = (loader or "vanilla").lower()
    if loader == "vanilla":
        return []
    if loader == "fabric":
        data = http_json("%s/versions/loader/%s" % (FABRIC_META, mc), timeout=25)
        out = []
        for item in data:
            lv = (item.get("loader") or {}).get("version")
            if not lv:
                continue
            stable = bool((item.get("loader") or {}).get("stable", False))
            out.append({"version": lv, "stable": stable})
            if len(out) >= limit:
                break
        return out
    if loader == "quilt":
        data = http_json("%s/versions/loader/%s" % (QUILT_META, mc), timeout=25)
        out = []
        for item in data:
            lv = (item.get("loader") or {}).get("version")
            if not lv:
                continue
            stable = "beta" not in lv and "alpha" not in lv
            out.append({"version": lv, "stable": stable})
            if len(out) >= min(limit, 10):
                break
        return out
    if loader == "forge":
        promos = forge_promos().get("promos") or {}
        out = []
        rec = promos.get(mc + "-recommended")
        lat = promos.get(mc + "-latest")
        if rec:
            out.append({"version": rec, "stable": True})
        if lat and lat != rec:
            out.append({"version": lat, "stable": False})
        if not out:
            raise RuntimeError("%s için Forge sürümü bulunamadı." % mc)
        return out
    if loader == "neoforge":
        # 1.20.1: net.neoforged:forge (47.1.x) · 1.20.2+: net.neoforged:neoforge
        if mc == NEOFORGE_LEGACY_MC:
            allv = [v for v in neoforge_legacy_versions() if v.startswith("47.1.")]
        else:
            prefix = neoforge_prefix(mc)
            allv = [v for v in neoforge_all_versions() if v.startswith(prefix)]
        allv = sorted(set(allv), key=_version_sort_key, reverse=True)
        out = []
        for v in allv:
            stable = not any(x in v.lower() for x in ("beta", "alpha", "rc"))
            out.append({"version": v, "stable": stable})
            if len(out) >= 12:
                break
        if not out:
            raise RuntimeError("%s için NeoForge sürümü bulunamadı." % mc)
        return out
    raise RuntimeError("Bilinmeyen yükleyici: %s" % loader)


def _save_version_profile(core, profile):
    pid = profile["id"]
    d = core.versions_dir / pid
    d.mkdir(parents=True, exist_ok=True)
    (d / (pid + ".json")).write_text(json.dumps(profile, indent=2), encoding="utf-8")
    return pid


def _run_installer(java, installer_jar, game_dir, progress=None, log=None, label="yükleyici"):
    """Forge/NeoForge installer'ını --installClient ile çalıştırır."""
    game_dir = Path(game_dir)
    game_dir.mkdir(parents=True, exist_ok=True)
    vdir = game_dir / "versions"
    vdir.mkdir(parents=True, exist_ok=True)
    profiles = game_dir / "launcher_profiles.json"
    if not profiles.exists():
        profiles.write_text(json.dumps({"profiles": {}, "selectedProfile": ""}), encoding="utf-8")
    before = {p.name for p in vdir.iterdir() if p.is_dir()}
    cmd = [java, "-jar", str(installer_jar), "--installClient", str(game_dir)]
    _prog_log(progress, "%s çalıştırılıyor..." % label)
    kwargs = {}
    if IS_WIN:
        kwargs["creationflags"] = 0x08000000
    try:
        proc = subprocess.run(cmd, cwd=str(game_dir), capture_output=True, text=True,
                              encoding="utf-8", errors="replace", timeout=1200, **kwargs)
    except subprocess.TimeoutExpired:
        raise RuntimeError("%s zaman aşımına uğradı." % label)
    for line in (proc.stdout or "").splitlines()[-15:]:
        if line.strip() and log:
            log("  " + line.strip())
    if proc.returncode != 0:
        tail = ((proc.stderr or "") + "\n" + (proc.stdout or "")).strip().splitlines()[-6:]
        raise RuntimeError("%s başarısız oldu (kod %s): %s" % (
            label, proc.returncode, " | ".join(t.strip() for t in tail)))
    after = {p.name for p in vdir.iterdir() if p.is_dir()}
    return sorted(after - before)


def prepare_loader(core, inst, progress=None, log=None, config_java=None):
    """Örneğin yükleyicisini hazırlar ve gerçek sürüm kimliğini (version_id) döndürür."""
    mc = inst["version"]
    loader = (inst.get("loader") or "vanilla").lower()
    lv = inst.get("loader_version") or ""
    if loader == "vanilla":
        return mc
    # gerekli Java (installer'lar için)
    vjson_base = resolve_version(core, mc, progress=progress)
    jver = vjson_base.get("javaVersion") or {}
    major = int(jver.get("majorVersion") or 8)
    component = jver.get("component") or java_component_for_major(major)
    if loader == "fabric":
        if not lv:
            versions = list_loader_versions("fabric", mc, limit=5)
            stable = [v for v in versions if v["stable"]]
            lv = (stable or versions)[0]["version"]
        profile = http_json("%s/versions/loader/%s/%s/profile/json" % (FABRIC_META, mc, lv), timeout=30)
        pid = _save_version_profile(core, profile)
        inst["loader_version"] = lv
        if log:
            log("Fabric %s hazır (%s)" % (lv, mc))
        return pid
    if loader == "quilt":
        if not lv:
            versions = list_loader_versions("quilt", mc, limit=5)
            stable = [v for v in versions if v["stable"]]
            lv = (stable or versions)[0]["version"]
        profile = http_json("%s/versions/loader/%s/%s/profile/json" % (QUILT_META, mc, lv), timeout=30)
        pid = _save_version_profile(core, profile)
        inst["loader_version"] = lv
        if log:
            log("Quilt %s hazır (%s)" % (lv, mc))
        return pid
    if loader == "forge":
        if not lv:
            versions = list_loader_versions("forge", mc)
            lv = versions[0]["version"]
        vid = "%s-forge-%s" % (mc, lv)
        if (core.versions_dir / vid / (vid + ".json")).exists():
            inst["loader_version"] = lv
            return vid
        java, _ = ensure_java(core, component, major, progress=None, log=log,
                              config_java=config_java)
        url = "%s/net/minecraftforge/forge/%s-%s/forge-%s-%s-installer.jar" % (
            FORGE_MAVEN, mc, lv, mc, lv)
        installer = core.cache_dir / "installers" / ("forge-%s-%s-installer.jar" % (mc, lv))
        _prog_log(progress, "Forge yükleyicisi indiriliyor (%s)..." % lv)
        download_file(url, installer, progress=progress, timeout=180)
        new_dirs = _run_installer(java, installer, core.game_dir, progress=progress,
                                  log=log, label="Forge yükleyicisi")
        candidates = [d for d in new_dirs if "forge" in d.lower()]
        if (core.versions_dir / vid / (vid + ".json")).exists():
            detected = vid
        elif candidates:
            detected = candidates[0]
        else:
            detected = vid
        if not (core.versions_dir / detected / (detected + ".json")).exists():
            existing = [p.name for p in core.versions_dir.iterdir()
                        if p.is_dir() and "forge" in p.name.lower() and lv in p.name]
            if existing:
                detected = existing[0]
            else:
                raise RuntimeError("Forge kurulumu tamamlanamadı (sürüm klasörü bulunamadı).")
        inst["loader_version"] = lv
        if log:
            log("Forge %s hazır (%s)" % (lv, detected))
        return detected
    if loader == "neoforge":
        legacy = (mc == NEOFORGE_LEGACY_MC)
        if not lv:
            versions = list_loader_versions("neoforge", mc)
            lv = versions[0]["version"]
        # 1.20.1 kurulumu Forge ile aynı klasör düzenini kullanır: 1.20.1-forge-47.1.x
        vid = ("%s-forge-%s" % (mc, lv)) if legacy else ("neoforge-%s" % lv)
        if (core.versions_dir / vid / (vid + ".json")).exists():
            inst["loader_version"] = lv
            return vid
        java, _ = ensure_java(core, component, major, progress=None, log=log,
                              config_java=config_java)
        if legacy:
            full = "%s-%s" % (mc, lv)
            url = "%s/net/neoforged/forge/%s/forge-%s-installer.jar" % (NEOFORGE_MAVEN, full, full)
            installer = core.cache_dir / "installers" / ("neoforge-legacy-forge-%s-installer.jar" % full)
        else:
            url = "%s/net/neoforged/neoforge/%s/neoforge-%s-installer.jar" % (NEOFORGE_MAVEN, lv, lv)
            installer = core.cache_dir / "installers" / ("neoforge-%s-installer.jar" % lv)
        _prog_log(progress, "NeoForge yükleyicisi indiriliyor (%s)..." % lv)
        download_file(url, installer, progress=progress, timeout=180)
        new_dirs = _run_installer(java, installer, core.game_dir, progress=progress,
                                  log=log, label="NeoForge yükleyicisi")
        kw = "forge" if legacy else "neoforge"
        candidates = [d for d in new_dirs if kw in d.lower() and (lv in d or d == vid)]
        if (core.versions_dir / vid / (vid + ".json")).exists():
            detected = vid
        elif candidates:
            detected = candidates[0]
        else:
            existing = [p.name for p in core.versions_dir.iterdir()
                        if p.is_dir() and kw in p.name.lower() and lv in p.name]
            detected = existing[0] if existing else vid
        if not (core.versions_dir / detected / (detected + ".json")).exists():
            raise RuntimeError("NeoForge kurulumu tamamlanamadı (sürüm klasörü bulunamadı).")
        inst["loader_version"] = lv
        if log:
            log("NeoForge %s hazır (%s)" % (lv, detected))
        return detected
    raise RuntimeError("Bilinmeyen yükleyici: %s" % loader)


# ------------------------------------------------------------ launch
def offline_uuid(name):
    h = bytearray(hashlib.md5(("OfflinePlayer:" + name).encode("utf-8")).digest())
    h[6] = (h[6] & 0x0F) | 0x30
    h[8] = (h[8] & 0x3F) | 0x80
    x = h.hex()
    return "%s-%s-%s-%s-%s" % (x[:8], x[8:12], x[12:16], x[16:20], x[20:])


def sub_placeholders(token, ph):
    for k in sorted(ph, key=len, reverse=True):
        if k in token:
            token = token.replace(k, ph[k])
    return token


def resolve_args(arglist, ph, features=None):
    features = features or {}
    out = []
    for a in arglist or []:
        if isinstance(a, str):
            out.append(sub_placeholders(a, ph))
        elif isinstance(a, dict):
            if allowed_by_rules(a.get("rules"), features):
                val = a.get("value")
                if isinstance(val, str):
                    out.append(sub_placeholders(val, ph))
                else:
                    out.extend(sub_placeholders(x, ph) for x in (val or []))
    return out


def split_server(server):
    server = (server or "").strip()
    if not server:
        return None, None
    if ":" in server and not server.startswith("["):
        host, _, port = server.rpartition(":")
        if port.isdigit():
            return host, int(port)
    return server, 25565


def build_command(core, inst, config, java, vjson, cp, natives_dir, idx_id,
                  server=None):
    vid = vjson.get("id") or inst.get("version_id") or inst["version"]
    base_ver = inst["version"]
    player = config.get("nick") or "Oyuncu"
    ram = str(config.get("ram") or "3G")
    if ram.isdigit():
        ram += "G"
    gdir = core.instance_dir(inst["id"])
    gdir.mkdir(parents=True, exist_ok=True)
    uid = offline_uuid(player)
    host, port = split_server(server)
    res = config.get("resolution") or {}
    rw, rh = int(res.get("width") or 0), int(res.get("height") or 0)
    features = features_for(config, server=server, vid=base_ver)
    ph = {
        "${auth_player_name}": player,
        "${version_name}": vid,
        "${game_directory}": str(gdir),
        "${assets_root}": str(core.assets_dir),
        "${game_assets}": str(core.assets_dir / "virtual" / idx_id),
        "${assets_index_name}": idx_id,
        "${auth_uuid}": uid,
        "${auth_access_token}": "0",
        "${auth_session}": "token:0:" + uid,
        "${clientid}": "",
        "${auth_xuid}": "",
        "${user_type}": "legacy",
        "${user_properties}": "{}",
        "${version_type}": vjson.get("type", "release"),
        "${launcher_name}": "RuzgarMC",
        "${launcher_version}": VERSION,
        "${classpath}": os.pathsep.join(cp),
        "${classpath_separator}": os.pathsep,
        "${natives_directory}": str(natives_dir),
        "${library_directory}": str(core.lib_dir),
        "${resolution_width}": str(rw),
        "${resolution_height}": str(rh),
        "${quickPlayPath}": str(gdir / "quickPlay.log"),
        "${quickPlayMultiplayer}": ("%s:%s" % (host, port)) if host else "",
        "${quickPlaySingleplayer}": "",
        "${quickPlayRealms}": "",
    }
    args_block = vjson.get("arguments") or {}
    if args_block.get("jvm"):
        jvm_args = resolve_args(args_block["jvm"], ph, features)
    else:
        jvm_args = ["-Djava.library.path=" + str(natives_dir), "-cp", os.pathsep.join(cp)]
    jvm_args = ["-Xms512M", "-Xmx" + ram,
                "-Dminecraft.launcher.brand=RuzgarMC",
                "-Dminecraft.launcher.version=" + VERSION] + jvm_args
    if args_block.get("game"):
        game_args = resolve_args(args_block["game"], ph, features)
    else:
        legacy = vjson.get("minecraftArguments") or ""
        game_args = resolve_args(legacy.split(), ph, features)
    if server and host:
        if supports_quick_play(base_ver) and "--quickPlayMultiplayer" not in game_args:
            feats2 = dict(features)
            feats2["has_quick_plays_support"] = True
            feats2["is_quick_play_multiplayer"] = True
            if args_block.get("game"):
                # quick play argı kural ile eklenmiş olabilir; yoksa elle ekle
                pass
        if not supports_quick_play(base_ver):
            game_args += ["--server", host, "--port", str(port)]
    if rw > 0 and rh > 0 and "--width" not in game_args:
        game_args += ["--width", str(rw), "--height", str(rh)]
    return [java] + jvm_args + [vjson["mainClass"]] + game_args


def default_game_dir():
    if IS_WIN and os.environ.get("APPDATA"):
        return Path(os.environ["APPDATA"]) / ".ruzgarmc"
    return Path.home() / ".ruzgarmc"


class Core:
    def __init__(self, game_dir=None):
        self.game_dir = Path(game_dir).expanduser().resolve() if game_dir else default_game_dir()
        self.lib_dir = self.game_dir / "libraries"
        self.assets_dir = self.game_dir / "assets"
        self.versions_dir = self.game_dir / "versions"
        self.cache_dir = self.game_dir / "cache"
        self.runtimes_dir = self.game_dir / "runtimes"
        self.instances_dir = self.game_dir / "instances"
        self._manifest = None
        self._manifest_time = 0.0

    def instance_dir(self, iid):
        return self.instances_dir / str(iid)


# --------------------------------------------------------- eski CLI
class _CliProgress:
    def __init__(self, label=""):
        self.last_print = 0

    def add_bytes(self, n):
        pass

    def add_files(self, files, total_bytes):
        pass

    def file_done(self):
        pass

    def log(self, msg):
        print("[RuzgarMC] %s" % msg)

    def check(self):
        pass


def cli_main(argv=None):
    ap = argparse.ArgumentParser(description="RuzgarMC - Minecraft başlatıcı (CLI)")
    ap.add_argument("--version", default="latest-release",
                    help="sürüm id'si veya latest-release / latest-snapshot")
    ap.add_argument("--user", default=os.environ.get("USERNAME") or os.environ.get("USER") or "Oyuncu")
    ap.add_argument("--ram", default="2G")
    ap.add_argument("--dir", default=None)
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--no-launch", action="store_true")
    args = ap.parse_args(argv)
    core = Core(args.dir)
    m = get_manifest(core)
    if args.list:
        for v in m["versions"][:25]:
            print("%-9s %s" % (v["type"], v["id"]))
        print("... toplam %d sürüm" % len(m["versions"]))
        return 0
    vid = args.version
    if vid == "latest-release":
        vid = m["latest"]["release"]
    elif vid == "latest-snapshot":
        vid = m["latest"]["snapshot"]
    vjson = resolve_version(core, vid)
    cp, native_jars, lib_jobs = collect_libraries(vjson, core.lib_dir, {})
    print("[bilgi] RuzgarMC %s | sürüm=%s | hesap=%s | klasör=%s" % (
        VERSION, vid, args.user, core.game_dir))
    print("[bilgi] kütüphane=%d | asset index=%s" % (
        len(lib_jobs), (vjson.get("assetIndex") or {}).get("id", "legacy")))
    if args.dry_run:
        print("[dry-run] indirme yok. mainClass=%s | native jar=%d" % (
            vjson.get("mainClass"), len(native_jars)))
        return 0
    prog = _CliProgress()
    vjson, cp, natives_dir, idx = ensure_version_files(
        core, vid, progress=prog, workers=8, log=print)
    if args.no_launch:
        print("[bilgi] --no-launch: indirme tamam, oyun başlatılmadı")
        return 0
    jver = vjson.get("javaVersion") or {}
    major = int(jver.get("majorVersion") or 8)
    component = jver.get("component") or java_component_for_major(major)
    java, _ = ensure_java(core, component, major, log=print)
    cfg = {"nick": args.user, "ram": args.ram}
    inst = {"id": "_cli", "version": vid, "version_id": vid}
    cmd = build_command(core, inst, cfg, java, vjson, cp, natives_dir, idx)
    print("[baslat] %s | RAM: %s" % (java, args.ram))
    proc = subprocess.Popen(cmd, cwd=str(core.instance_dir("_cli")))
    try:
        return proc.wait()
    except KeyboardInterrupt:
        try:
            proc.terminate()
        except Exception:  # noqa: BLE001
            pass
        return 130


if __name__ == "__main__":
    try:
        sys.exit(cli_main())
    except KeyboardInterrupt:
        sys.exit(130)
    except (URLError, RuntimeError, IOError, ValueError) as e:
        sys.exit("HATA: %s" % e)
