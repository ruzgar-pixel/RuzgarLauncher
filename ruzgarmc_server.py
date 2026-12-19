#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
RuzgarMC - Yerel sunucu ve uygulama durumu
==========================================
Arayüz (web/) ile motor arasındaki JSON API'yi sağlar.
"""
import json
import mimetypes
import os
import posixpath
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
import traceback
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from urllib.request import Request, urlopen

import ruzgarmc_engine as engine
import ruzgarmc_mods as mods

VERSION = engine.VERSION


def resource_dir():
    """PyInstaller ile paketlendiğinde çıkarım klasörünü, aksi halde proje klasörünü döndürür."""
    base = getattr(sys, "_MEIPASS", None)
    if getattr(sys, "frozen", False) and base:
        return Path(base)
    return Path(__file__).resolve().parent


WEB_DIR = resource_dir() / "web"

DEFAULT_CONFIG = {
    "nick": os.environ.get("USERNAME") or os.environ.get("USER") or "Oyuncu",
    "ram": "3G",
    "theme": "cyan",
    "particles": True,
    "download_workers": 8,
    "cache_limit_gb": 100,
    "java_path": "",
    "resolution": {"width": 0, "height": 0},
    "start_view": "home",
    "notifications": True,
    "ai_suggestions": True,
    "servers": [],
    "instances": [],
    "selected_instance": None,
    "repo_url": "",
}
THEMES = ("cyan", "purple", "pink", "green", "orange")
RAM_VALUES = ("1G", "2G", "3G", "4G", "6G", "8G", "12G", "16G")
START_VIEWS = ("home", "mods", "servers", "versions", "downloads")


class ApiError(Exception):
    def __init__(self, message, status=400):
        super(ApiError, self).__init__(message)
        self.message = message
        self.status = status


def dir_size(path):
    path = Path(path)
    total = 0
    if not path.exists():
        return 0
    for root, _dirs, files in os.walk(path):
        for f in files:
            try:
                total += os.path.getsize(os.path.join(root, f))
            except OSError:
                pass
    return total


def open_path(path):
    path = str(path)
    try:
        if engine.IS_WIN:
            os.startfile(path)  # type: ignore[attr-defined]
        elif engine.OS_NAME == "osx":
            subprocess.Popen(["open", path])
        else:
            subprocess.Popen(["xdg-open", path])
        return True
    except Exception:  # noqa: BLE001
        return False


# ------------------------------------------------------------------ Job
class Job:
    def __init__(self, jid, kind, title):
        self.id = jid
        self.kind = kind
        self.title = title
        self.status = "queued"
        self.phase = ""
        self.message = "Sırada..."
        self.error = None
        self.result = None
        self.instance_id = None
        self.created = time.time()
        self.started = None
        self.finished = None
        self.total_files = 0
        self.done_files = 0
        self.total_bytes = 0
        self.done_bytes = 0
        self.logs = deque(maxlen=600)
        self.cancel_event = threading.Event()
        self._samples = deque()
        self._lock = threading.RLock()

    def log(self, msg, game=False):
        text = str(msg)
        with self._lock:
            if game:
                self.logs.append(text)
            else:
                stamp = time.strftime("%H:%M:%S")
                self.logs.append("[%s] %s" % (stamp, text))

    def finish(self, status, message=None):
        with self._lock:
            self.status = status
            self.phase = "done"
            self.finished = time.time()
            if message:
                self.message = message
            elif status == "done":
                self.message = "Tamamlandı"

    def speed(self):
        with self._lock:
            if self.status != "running" or len(self._samples) < 2:
                return 0
            now = time.time()
            while len(self._samples) > 2 and now - self._samples[0][0] > 6:
                self._samples.popleft()
            t0, b0 = self._samples[0]
            t1, b1 = self._samples[-1]
            dt = max(0.25, t1 - t0)
            return max(0.0, (b1 - b0) / dt)

    def serialize(self, log_tail=120):
        with self._lock:
            pct = None
            if self.status == "done":
                pct = 100.0
            elif self.total_bytes > 0:
                pct = min(100.0, self.done_bytes * 100.0 / max(self.total_bytes, self.done_bytes))
            elif self.total_files > 0:
                pct = min(100.0, self.done_files * 100.0 / self.total_files)
            logs = list(self.logs)
            if len(logs) > log_tail:
                logs = logs[-log_tail:]
            return {
                "id": self.id,
                "kind": self.kind,
                "title": self.title,
                "status": self.status,
                "phase": self.phase,
                "message": self.message,
                "error": self.error,
                "result": self.result,
                "instance_id": self.instance_id,
                "created": self.created,
                "started": self.started,
                "finished": self.finished,
                "total_files": self.total_files,
                "done_files": self.done_files,
                "total_bytes": self.total_bytes,
                "done_bytes": self.done_bytes,
                "percent": pct,
                "speed": self.speed(),
                "logs": logs,
            }


class JobProgress:
    def __init__(self, job):
        self.job = job

    def add_bytes(self, n):
        if n <= 0:
            return
        j = self.job
        with j._lock:
            j.done_bytes += n
            now = time.time()
            j._samples.append((now, j.done_bytes))
            while len(j._samples) > 80:
                j._samples.popleft()

    def add_files(self, count, total_bytes):
        j = self.job
        with j._lock:
            j.total_files += int(count)
            j.total_bytes += int(total_bytes or 0)

    def file_done(self):
        j = self.job
        with j._lock:
            j.done_files += 1

    def log(self, msg):
        self.job.log(msg)

    def check(self):
        if self.job.cancel_event.is_set():
            raise engine.Cancelled()


# ------------------------------------------------------------------ App
class App:
    def __init__(self, game_dir=None, debug=False):
        self.core = engine.Core(game_dir)
        self.debug = debug
        self.core.game_dir.mkdir(parents=True, exist_ok=True)
        (self.core.game_dir / "instances").mkdir(parents=True, exist_ok=True)
        self.config_path = self.core.game_dir / "config.json"
        self._config_lock = threading.RLock()
        self.config = self._load_config()
        self.resolver = engine
        self.jobs = {}
        self.jobs_order = []
        self.jobs_lock = threading.RLock()
        self.processes = {}
        self._loader_cache = {}
        self._storage_cache = (0.0, None)
        self._last_cache_prune = 0.0
        self.quit_callback = None
        self.log_path = self.core.game_dir / "launcher.log"
        try:
            self.ensure_default_instance()
        except Exception:  # noqa: BLE001
            pass

    # -------------------------------------------------------- config
    def _load_config(self):
        cfg = dict(DEFAULT_CONFIG)
        cfg["resolution"] = dict(DEFAULT_CONFIG["resolution"])
        cfg["servers"] = []
        cfg["instances"] = []
        if self.config_path.exists():
            try:
                data = json.loads(self.config_path.read_text(encoding="utf-8"))
                if isinstance(data, dict):
                    for k, v in data.items():
                        if k in cfg:
                            cfg[k] = v
            except Exception:  # noqa: BLE001
                pass
        return cfg

    def save_config(self):
        with self._config_lock:
            try:
                self.core.game_dir.mkdir(parents=True, exist_ok=True)
                tmp = self.config_path.with_suffix(".tmp")
                tmp.write_text(json.dumps(self.config, indent=2, ensure_ascii=False), encoding="utf-8")
                os.replace(tmp, self.config_path)
            except OSError:
                pass

    def _find_inst(self, inst_id):
        with self._config_lock:
            for i in self.config.get("instances", []):
                if i.get("id") == inst_id:
                    return i
        return None

    def _require_inst(self, inst_id):
        inst = self._find_inst(inst_id)
        if not inst:
            raise ApiError("Örnek bulunamadı.", 404)
        return inst

    def current_instance(self):
        with self._config_lock:
            insts = self.config.get("instances", [])
            if not insts:
                return None
            sid = self.config.get("selected_instance")
            for i in insts:
                if i.get("id") == sid:
                    return i
            self.config["selected_instance"] = insts[0]["id"]
            self.save_config()
            return insts[0]

    def ensure_default_instance(self):
        with self._config_lock:
            insts = self.config.setdefault("instances", [])
            if insts:
                sid = self.config.get("selected_instance")
                if not any(i.get("id") == sid for i in insts):
                    self.config["selected_instance"] = insts[0]["id"]
                    self.save_config()
                return
        try:
            m = engine.get_manifest(self.core)
            vid = (m.get("latest") or {}).get("release")
        except Exception:  # noqa: BLE001
            vid = None
        if not vid:
            return
        inst = self.create_instance("RuzgarMC", vid, "vanilla", "")
        with self._config_lock:
            self.config["selected_instance"] = inst["id"]
            self.save_config()

    def _instance_view(self, inst):
        iid = inst["id"]
        idir = self.core.instance_dir(iid)
        installed = mods.list_installed(idir) if idir.exists() else []
        vid = inst.get("version_id") or inst["version"]
        ver_dir = self.core.versions_dir / vid
        ready = False
        if ver_dir.exists():
            ready = (ver_dir / ".ruzgar_complete").exists() or (ver_dir / (vid + ".jar")).exists()
        running = False
        for j in self.jobs.values():
            if j.kind == "launch" and j.status == "running" and j.instance_id == iid and j.phase == "game":
                running = True
        out = dict(inst)
        out.update({
            "loader_label": engine.LOADER_LABELS.get(inst.get("loader", "vanilla"), inst.get("loader")),
            "mods_total": len(installed),
            "mods_enabled": sum(1 for m in installed if m["enabled"]),
            "ready": bool(ready),
            "running": running,
            "supports_mods": (inst.get("loader") or "vanilla") != "vanilla",
            "instance_dir": str(idir),
        })
        return out

    def _public_config(self):
        c = self.config
        return {
            "nick": c.get("nick"),
            "ram": c.get("ram"),
            "theme": c.get("theme"),
            "particles": bool(c.get("particles")),
            "download_workers": int(c.get("download_workers") or 8),
            "cache_limit_gb": int(c.get("cache_limit_gb") or 0),
            "java_path": c.get("java_path") or "",
            "resolution": c.get("resolution") or {"width": 0, "height": 0},
            "start_view": c.get("start_view") or "home",
            "notifications": bool(c.get("notifications", True)),
            "ai_suggestions": bool(c.get("ai_suggestions", True)),
            "repo_url": c.get("repo_url") or "",
            "selected_instance": c.get("selected_instance"),
        }

    def update_config(self, patch):
        if not isinstance(patch, dict):
            raise ApiError("Geçersiz ayar verisi.")
        with self._config_lock:
            c = self.config
            if "nick" in patch:
                nick = str(patch["nick"] or "").strip()[:16]
                if not re.match(r"^[A-Za-z0-9_]{1,16}$", nick):
                    raise ApiError("Oyuncu adı 1-16 karakter olmalı; sadece harf, rakam ve _ kullan.")
                c["nick"] = nick
            if "ram" in patch:
                ram = str(patch["ram"]).upper()
                if not re.match(r"^\d{1,3}[GM]$", ram):
                    raise ApiError("Geçersiz RAM değeri.")
                c["ram"] = ram
            if "theme" in patch:
                if patch["theme"] not in THEMES:
                    raise ApiError("Geçersiz tema.")
                c["theme"] = patch["theme"]
            if "particles" in patch:
                c["particles"] = bool(patch["particles"])
            if "notifications" in patch:
                c["notifications"] = bool(patch["notifications"])
            if "ai_suggestions" in patch:
                c["ai_suggestions"] = bool(patch["ai_suggestions"])
            if "download_workers" in patch:
                try:
                    w = int(patch["download_workers"])
                except Exception:  # noqa: BLE001
                    raise ApiError("Geçersiz indirme ayarı.")
                c["download_workers"] = max(1, min(24, w))
            if "cache_limit_gb" in patch:
                try:
                    v = int(patch["cache_limit_gb"])
                except Exception:  # noqa: BLE001
                    raise ApiError("Geçersiz önbellek sınırı.")
                c["cache_limit_gb"] = v if v in (0, 10, 25, 50, 100, 200) else 100
            if "java_path" in patch:
                c["java_path"] = str(patch["java_path"] or "").strip()
            if "resolution" in patch and isinstance(patch["resolution"], dict):
                try:
                    w = max(0, min(10000, int(patch["resolution"].get("width") or 0)))
                    h = max(0, min(10000, int(patch["resolution"].get("height") or 0)))
                except Exception:  # noqa: BLE001
                    raise ApiError("Geçersiz çözünürlük.")
                c["resolution"] = {"width": w, "height": h}
            if "start_view" in patch:
                if patch["start_view"] not in START_VIEWS:
                    raise ApiError("Geçersiz başlangıç sekmesi.")
                c["start_view"] = patch["start_view"]
            if "repo_url" in patch:
                c["repo_url"] = str(patch["repo_url"] or "").strip()
            self.save_config()
        return self._public_config()

    # ------------------------------------------------------ instances
    def create_instance(self, name, version, loader, loader_version=""):
        name = str(name or "").strip() or "Yeni Örnek"
        name = name[:28]
        version = str(version or "").strip()
        loader = str(loader or "vanilla").lower()
        if loader not in engine.LOADERS:
            raise ApiError("Geçersiz yükleyici.")
        if not version or not re.match(r"^[A-Za-z0-9._\-]{1,40}$", version):
            raise ApiError("Geçersiz Minecraft sürümü.")
        with self._config_lock:
            insts = self.config.setdefault("instances", [])
            iid = secrets.token_hex(3)
            while any(i.get("id") == iid for i in insts):
                iid = secrets.token_hex(3)
            inst = {
                "id": iid,
                "name": name,
                "version": version,
                "loader": loader,
                "loader_version": str(loader_version or "").strip(),
                "version_id": version if loader == "vanilla" else "",
                "created": time.time(),
                "last_played": None,
                "playtime": 0,
            }
            insts.append(inst)
            if not self.config.get("selected_instance"):
                self.config["selected_instance"] = iid
            self.save_config()
        mods.mods_dirs(self.core.instance_dir(iid))
        return inst

    def delete_instance(self, inst_id, delete_files=False):
        with self._config_lock:
            insts = self.config.get("instances", [])
            inst = next((i for i in insts if i.get("id") == inst_id), None)
            if not inst:
                raise ApiError("Örnek bulunamadı.", 404)
            insts.remove(inst)
            if self.config.get("selected_instance") == inst_id:
                self.config["selected_instance"] = insts[0]["id"] if insts else None
            self.save_config()
        if delete_files:
            p = self.core.instance_dir(inst_id)
            if p.exists():
                shutil.rmtree(p, ignore_errors=True)
        return True

    def _update_instance(self, inst_id, changes, save=True):
        with self._config_lock:
            for i in self.config.get("instances", []):
                if i.get("id") == inst_id:
                    i.update(changes)
                    if save:
                        self.save_config()
                    return i
        return None

    def _mark_played(self, inst_id, started_at=None):
        with self._config_lock:
            for i in self.config.get("instances", []):
                if i.get("id") == inst_id:
                    now = time.time()
                    i["last_played"] = now
                    if started_at:
                        i["playtime"] = int(i.get("playtime") or 0) + max(0, int(now - started_at))
                    self.save_config()
                    return

    # ---------------------------------------------------------- jobs
    def new_job(self, kind, title):
        jid = secrets.token_hex(4)
        job = Job(jid, kind, title)
        with self.jobs_lock:
            self.jobs[jid] = job
            self.jobs_order.append(jid)
            # eski bitmiş işleri buda
            if len(self.jobs_order) > 80:
                for old in self.jobs_order[:-50]:
                    j = self.jobs.get(old)
                    if j and j.status not in ("queued", "running"):
                        self.jobs.pop(old, None)
                self.jobs_order = [x for x in self.jobs_order if x in self.jobs]
        return job

    def jobs_list(self):
        with self.jobs_lock:
            all_jobs = [self.jobs[i] for i in self.jobs_order if i in self.jobs]
        active = [j for j in all_jobs if j.status in ("queued", "running")]
        finished = [j for j in all_jobs if j.status not in ("queued", "running")]
        finished.sort(key=lambda j: j.finished or j.created, reverse=True)
        sel = active + finished[:20]
        # Boşta kalınca önbellek sınırını uygula (en fazla 15 saniyede bir)
        if not active and time.time() - self._last_cache_prune > 15:
            self._last_cache_prune = time.time()
            try:
                if int(self.config.get("cache_limit_gb") or 0) > 0:
                    self.prune_cache()
            except Exception:  # noqa: BLE001
                pass
        return [j.serialize() for j in sel]

    def prune_cache(self):
        """Önbellek sınırı aşıldıysa en eski yükleyici dosyalarını siler; manifestler korunur."""
        try:
            limit_gb = float(self.config.get("cache_limit_gb") or 0)
        except Exception:  # noqa: BLE001
            limit_gb = 0.0
        if limit_gb <= 0:
            return 0
        cache = self.core.cache_dir
        installers = cache / "installers"
        if not installers.exists():
            return 0
        limit = limit_gb * 1024 * 1024 * 1024
        total = dir_size(cache)
        if total <= limit:
            return 0
        items = []
        for p in installers.rglob("*"):
            if p.is_file():
                try:
                    st = p.stat()
                    items.append((st.st_mtime, st.st_size, p))
                except OSError:
                    pass
        items.sort(key=lambda x: x[0])
        removed = 0
        for _mtime, size, p in items:
            if total <= limit:
                break
            try:
                p.unlink()
                total -= size
                removed += size
            except OSError:
                pass
        self._storage_cache = (0.0, None)
        return removed

    def has_active_jobs(self):
        with self.jobs_lock:
            return any(j.status in ("queued", "running") for j in self.jobs.values())

    def cancel_job(self, jid):
        j = self.jobs.get(jid)
        if not j:
            raise ApiError("İş bulunamadı.", 404)
        if j.status not in ("queued", "running"):
            return {"ok": True}
        j.cancel_event.set()
        if j.phase == "game" and j.instance_id:
            proc = self.processes.get(j.instance_id)
            if proc:
                try:
                    proc.terminate()
                except Exception:  # noqa: BLE001
                    pass
        j.message = "İptal ediliyor..."
        return {"ok": True}

    def stop_instance(self, inst_id):
        proc = self.processes.get(inst_id)
        if not proc:
            raise ApiError("Bu örnek şu anda çalışmıyor.", 404)
        try:
            proc.terminate()
        except Exception:  # noqa: BLE001
            pass
        return {"ok": True}

    # ------------------------------------------------------- functions
    def _run_download_version(self, job, vid):
        prog = JobProgress(job)
        try:
            job.status = "running"
            job.started = time.time()
            job.message = "Sürüm bilgisi alınıyor..."
            vjson = engine.resolve_version(self.core, vid, progress=prog)
            jver = vjson.get("javaVersion") or {}
            job.log("Sürüm: %s | gerekli Java: %s | ana sınıf: %s" % (
                vid, jver.get("majorVersion", "8 (tahmini)"), vjson.get("mainClass")))
            workers = int(self.config.get("download_workers") or 8)
            job.message = "Dosyalar indiriliyor..."
            engine.ensure_version_files(self.core, vid, progress=prog, workers=workers,
                                        features={}, log=job.log)
            job.log("İndirme tamamlandı. Bu sürüm artık bilgisayarında hazır.")
            job.finish("done", "İndirme tamamlandı")
        except engine.Cancelled:
            job.finish("cancelled", "İptal edildi")
        except Exception as e:  # noqa: BLE001
            job.error = str(e)
            job.log("HATA: %s" % e)
            job.finish("error", "İndirme başarısız")

    def start_version_download(self, vid):
        try:
            m = engine.get_manifest(self.core)
        except Exception as e:  # noqa: BLE001
            raise ApiError("Sürüm listesi alınamadı: %s" % e)
        if not any(v["id"] == vid for v in m["versions"]):
            raise ApiError("Sürüm bulunamadı: %s" % vid)
        job = self.new_job("download", "%s indiriliyor" % vid)
        job.instance_id = None
        threading.Thread(target=self._run_download_version, args=(job, vid), daemon=True).start()
        return job

    def _run_mod_install(self, job, inst_id, project_id, version_id):
        prog = JobProgress(job)
        try:
            job.status = "running"
            job.started = time.time()
            inst = self._require_inst(inst_id)
            loader = inst.get("loader") or "vanilla"
            if loader not in mods.MODRINTH_LOADER:
                raise mods.ModError("Bu örnek Vanilla; mod kurmak için Fabric veya Forge örneği oluştur.")
            mc = inst["version"]
            job.message = "Mod bilgileri alınıyor..."
            plan = mods.resolve_plan(project_id, version_id, mc, loader, log=job.log)
            if not plan:
                raise mods.ModError("Bu sürüm (%s / %s) için uyumlu mod bulunamadı." % (mc, loader))
            idir = self.core.instance_dir(inst_id)
            mods_dir, disabled = mods.mods_dirs(idir)
            meta = mods.load_meta(idir)
            total_size = sum(int((p.get("file") or {}).get("size") or 0) for p in plan)
            prog.add_files(len(plan), total_size)
            job.message = "Modlar indiriliyor..."
            installed = []
            for item in plan:
                f = item["file"]
                fn = f.get("filename") or ("%s.jar" % item["project_id"])
                # aynı projenin eski dosyalarını kaldır
                for old_fn, old_m in list(meta.items()):
                    if old_m.get("project_id") == item["project_id"] and old_fn != fn:
                        for folder in (mods_dir, disabled):
                            oldp = folder / old_fn
                            if oldp.exists():
                                try:
                                    oldp.unlink()
                                except OSError:
                                    pass
                        meta.pop(old_fn, None)
                if (disabled / fn).exists():
                    try:
                        (disabled / fn).unlink()
                    except OSError:
                        pass
                dest = mods_dir / fn
                job.message = "İndiriliyor: %s" % item["name"]
                job.log("İndiriliyor: %s %s (%s)" % (
                    item["name"], item["version_number"], "bağımlılık" if item["project_id"] != project_id else "mod"))
                engine.download_file(f["url"], dest, f.get("sha1"), f.get("size") or None,
                                     progress=prog, timeout=120)
                prog.file_done()
                meta[fn] = {
                    "project_id": item["project_id"],
                    "slug": item["slug"],
                    "name": item["name"],
                    "description": item["description"],
                    "icon_url": item["icon_url"],
                    "author": item["author"],
                    "version_id": item["version_id"],
                    "version_number": item["version_number"],
                    "version_type": item["version_type"],
                    "installed_at": time.time(),
                }
                mods.save_meta(idir, meta)
                installed.append(item["name"])
            # kurulu olmayan eski meta kayıtlarını temizle
            mods.list_installed(idir)
            job.result = {"instance_id": inst_id, "installed": installed}
            job.message = "%d mod kuruldu" % len(installed)
            job.log("Kurulum tamam: %s" % ", ".join(installed))
            job.finish("done", "%d mod kuruldu" % len(installed))
        except engine.Cancelled:
            job.finish("cancelled", "İptal edildi")
        except Exception as e:  # noqa: BLE001
            job.error = str(e)
            job.log("HATA: %s" % e)
            job.finish("error", "Mod kurulamadı")

    def start_mod_install(self, inst_id, project_id, version_id=None):
        inst = self._require_inst(inst_id)
        if (inst.get("loader") or "vanilla") not in mods.MODRINTH_LOADER:
            raise ApiError("Bu örnek Vanilla; mod kurmak için Fabric veya Forge örneği oluştur.")
        if not project_id:
            raise ApiError("Proje kimliği gerekli.")
        job = self.new_job("mod", "Mod kuruluyor")
        job.instance_id = inst_id
        threading.Thread(target=self._run_mod_install,
                         args=(job, inst_id, project_id, version_id), daemon=True).start()
        return job

    def start_launch(self, inst_id, server=None):
        inst = self._require_inst(inst_id)
        with self.jobs_lock:
            for j in self.jobs.values():
                if j.kind == "launch" and j.instance_id == inst_id and j.status in ("queued", "running"):
                    raise ApiError("Bu örnek zaten başlatılıyor veya açık.", 409)
        job = self.new_job("launch", "Oyun başlatılıyor: %s" % inst.get("name"))
        job.instance_id = inst_id
        job.phase = "prepare"
        threading.Thread(target=self._run_launch,
                         args=(job, dict(inst), server), daemon=True).start()
        return job

    def _run_launch(self, job, inst, server):
        prog = JobProgress(job)
        started_at = time.time()
        logfile = None
        try:
            job.status = "running"
            job.started = started_at
            job.message = "Yükleyici hazırlanıyor..."
            core = self.core
            cfg = self.config
            workers = int(cfg.get("download_workers") or 8)
            inst_id = inst["id"]
            inst_dir = core.instance_dir(inst_id)
            inst_dir.mkdir(parents=True, exist_ok=True)
            (inst_dir / "mods").mkdir(exist_ok=True)
            (inst_dir / "mods-disabled").mkdir(exist_ok=True)
            mc = inst["version"]
            loader = inst.get("loader") or "vanilla"
            job.log("RuzgarMC %s | örnek: %s | Minecraft %s | %s" % (
                VERSION, inst.get("name"), mc, engine.LOADER_LABELS.get(loader, loader)))
            version_id = engine.prepare_loader(core, inst, progress=prog, log=job.log,
                                               config_java=cfg.get("java_path"))
            self._update_instance(inst_id, {
                "version_id": version_id,
                "loader_version": inst.get("loader_version") or "",
            })
            job.log("Başlatılacak sürüm: %s" % version_id)
            job.message = "Sürüm dosyaları kontrol ediliyor..."
            vjson = engine.resolve_version(core, version_id, progress=prog)
            jver = vjson.get("javaVersion") or {}
            major = int(jver.get("majorVersion") or 8)
            component = jver.get("component") or engine.java_component_for_major(major)
            job.message = "Java %s kontrol ediliyor..." % major
            java, _jm = engine.ensure_java(core, component, major, progress=prog,
                                           log=job.log, config_java=cfg.get("java_path"),
                                           workers=min(workers, 6))
            feats = engine.features_for(cfg, server=server, vid=mc)
            job.message = "Oyun dosyaları kontrol ediliyor..."
            vjson, cp, natives_dir, idx = engine.ensure_version_files(
                core, version_id, progress=prog, workers=workers, features=feats,
                log=job.log)
            job.message = "Komut hazırlanıyor..."
            cmd = engine.build_command(core, inst, cfg, java, vjson, cp, natives_dir, idx,
                                       server=server)
            logdir = inst_dir / "logs"
            logdir.mkdir(parents=True, exist_ok=True)
            stamp = time.strftime("%Y%m%d-%H%M%S")
            logfile = open(logdir / ("launcher-%s.log" % stamp), "w", encoding="utf-8", errors="replace")
            latest_path = logdir / "launcher-latest.log"
            try:
                latest_f = open(latest_path, "w", encoding="utf-8", errors="replace")
            except OSError:
                latest_f = None
            job.log("Komut: %s" % " ".join(
                ('"%s"' % c if " " in c else c) for c in cmd[:6]))
            kwargs = {}
            if engine.IS_WIN:
                kwargs["creationflags"] = 0x08000000
            job.message = "Minecraft başlatılıyor..."
            proc = subprocess.Popen(
                cmd, cwd=str(inst_dir), stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                stdin=subprocess.DEVNULL, text=True, encoding="utf-8", errors="replace",
                bufsize=1, **kwargs)
            self.processes[inst_id] = proc
            job.phase = "game"
            job.message = "Oyun açık — iyi eğlenceler!"
            job.result = {"instance_id": inst_id, "pid": proc.pid, "started": True,
                          "version_id": version_id}
            job.log("[başlat] Oyun açıldı (PID %s). Çıktılar aşağıda:" % proc.pid)

            def reader():
                try:
                    for line in proc.stdout:  # type: ignore[union-attr]
                        line = line.rstrip("\r\n")
                        if not line:
                            continue
                        job.log(line, game=True)
                        try:
                            if logfile:
                                logfile.write(line + "\n")
                                logfile.flush()
                            if latest_f:
                                latest_f.write(line + "\n")
                                latest_f.flush()
                        except Exception:  # noqa: BLE001
                            pass
                except Exception:  # noqa: BLE001
                    pass
                finally:
                    try:
                        if logfile:
                            logfile.close()
                    except Exception:  # noqa: BLE001
                        pass
                    try:
                        if latest_f:
                            latest_f.close()
                    except Exception:  # noqa: BLE001
                        pass

            rt = threading.Thread(target=reader, daemon=True)
            rt.start()
            code = proc.wait()
            rt.join(timeout=2)
            self.processes.pop(inst_id, None)
            self._mark_played(inst_id, started_at)
            job.log("[bilgi] Oyun kapandı (çıkış kodu %s)." % code)
            job.result = {"instance_id": inst_id, "started": True, "exit_code": code,
                          "version_id": version_id}
            job.finish("done", "Oyun kapandı (kod %s)" % code)
        except engine.Cancelled:
            job.finish("cancelled", "İptal edildi")
        except Exception as e:  # noqa: BLE001
            self.processes.pop(inst.get("id") if inst else None, None)
            job.error = str(e)
            job.log("HATA: %s" % e)
            job.finish("error", "Başlatma başarısız")
        finally:
            try:
                if logfile and not logfile.closed:
                    logfile.close()
            except Exception:  # noqa: BLE001
                pass

    def launch_version_direct(self, version):
        """Sürümler sayfasındaki 'Oyna' butonu: uygun vanilla örneği bulur/oluşturur."""
        m = engine.get_manifest(self.core)
        if not any(v["id"] == version for v in m["versions"]):
            raise ApiError("Sürüm bulunamadı: %s" % version)
        with self._config_lock:
            insts = self.config.get("instances", [])
            inst = next((i for i in insts if i.get("version") == version and
                         (i.get("loader") or "vanilla") == "vanilla"), None)
            if inst:
                iid = inst["id"]
            else:
                iid = None
        if not iid:
            inst = self.create_instance(version, version, "vanilla", "")
            iid = inst["id"]
        with self._config_lock:
            self.config["selected_instance"] = iid
            self.save_config()
        job = self.start_launch(iid)
        return {"job_id": job.id, "instance_id": iid}

    # ------------------------------------------------------- storage
    def storage_info(self, force=False):
        now = time.time()
        if not force and self._storage_cache[1] and now - self._storage_cache[0] < 3:
            return self._storage_cache[1]
        core = self.core
        cache_sz = dir_size(core.cache_dir)
        natives_sz = 0
        for p in core.versions_dir.glob("*/natives"):
            natives_sz += dir_size(p)
        logs_sz = 0
        if core.instances_dir.exists():
            for p in core.instances_dir.glob("*/logs"):
                logs_sz += dir_size(p)
            for p in core.instances_dir.glob("*/crash-reports"):
                logs_sz += dir_size(p)
        if (core.game_dir / "logs").exists():
            logs_sz += dir_size(core.game_dir / "logs")
        total_sz = dir_size(core.game_dir)
        runtimes = []
        if core.runtimes_dir.exists():
            for p in core.runtimes_dir.iterdir():
                if p.is_dir() and (p / ".ruzgar_ready").exists():
                    runtimes.append({"component": p.name, "size": dir_size(p)})
        info = {
            "cache": cache_sz,
            "natives": natives_sz,
            "logs": logs_sz,
            "total": total_sz,
            "game_dir": str(core.game_dir),
            "runtimes": runtimes,
            "cache_limit_gb": int(self.config.get("cache_limit_gb") or 0),
            "parts": {
                "libraries": dir_size(core.lib_dir),
                "assets": dir_size(core.assets_dir),
                "versions": dir_size(core.versions_dir),
                "instances": dir_size(core.instances_dir),
                "runtimes": dir_size(core.runtimes_dir),
            },
        }
        self._storage_cache = (now, info)
        return info

    def clear_storage(self, target):
        if self.has_active_jobs():
            raise ApiError("Aktif bir indirme veya oyun varken temizlik yapılamaz.")
        core = self.core
        removed = 0
        if target == "cache":
            removed = self._clear_dir_contents(core.cache_dir)
        elif target == "natives":
            for p in core.versions_dir.glob("*/natives") if core.versions_dir.exists() else []:
                removed += dir_size(p)
                shutil.rmtree(p, ignore_errors=True)
        elif target == "logs":
            if core.instances_dir.exists():
                for p in core.instances_dir.glob("*/logs"):
                    removed += self._clear_dir_contents(p)
                for p in core.instances_dir.glob("*/crash-reports"):
                    removed += self._clear_dir_contents(p)
            removed += self._clear_dir_contents(core.game_dir / "logs")
        else:
            raise ApiError("Bilinmeyen temizleme hedefi.")
        self._storage_cache = (0.0, None)
        return {"ok": True, "removed": removed}

    def _clear_dir_contents(self, folder):
        removed = 0
        folder = Path(folder)
        if not folder.exists():
            return 0
        for child in list(folder.iterdir()):
            try:
                if child.is_dir():
                    removed += dir_size(child)
                    shutil.rmtree(child, ignore_errors=True)
                else:
                    removed += child.stat().st_size
                    child.unlink()
            except OSError:
                pass
        return removed

    # ----------------------------------------------------- system info
    def system_info(self):
        cfg_java = self.config.get("java_path") or None
        java_info = None
        for c in engine.find_java_candidates(cfg_java):
            jv = engine.java_major(c)
            if jv:
                java_info = {"path": c, "major": jv, "version": jv}
                break
        installed_runtimes = []
        if self.core.runtimes_dir.exists():
            for p in self.core.runtimes_dir.iterdir():
                if p.is_dir() and (p / ".ruzgar_ready").exists() and (p / "bin").exists():
                    installed_runtimes.append(p.name)
        return {
            "os": engine.OS_NAME,
            "platform": engine.runtime_platform_key(),
            "java": java_info,
            "runtimes": installed_runtimes,
            "game_dir": str(self.core.game_dir),
            "is_windows": engine.IS_WIN,
        }

    # --------------------------------------------------------- worlds
    def list_worlds(self, inst_id):
        inst = self._require_inst(inst_id)
        saves = self.core.instance_dir(inst_id) / "saves"
        out = []
        if saves.exists():
            for d in saves.iterdir():
                if d.is_dir():
                    try:
                        st = d.stat()
                        out.append({
                            "name": d.name,
                            "last_modified": st.st_mtime,
                            "size": dir_size(d),
                        })
                    except OSError:
                        pass
        out.sort(key=lambda x: x["last_modified"], reverse=True)
        return {"worlds": out, "saves_dir": str(saves), "instance": inst["id"]}

    def list_screenshots(self, inst_id):
        self._require_inst(inst_id)
        folder = self.core.instance_dir(inst_id) / "screenshots"
        out = []
        if folder.exists():
            for f in folder.iterdir():
                if f.is_file() and f.suffix.lower() in (".png", ".jpg", ".jpeg"):
                    try:
                        out.append({
                            "name": f.name,
                            "size": f.stat().st_size,
                            "last_modified": f.stat().st_mtime,
                            "url": "/api/screenshot?instance=%s&name=%s" % (
                                inst_id, f.name),
                        })
                    except OSError:
                        pass
        out.sort(key=lambda x: x["last_modified"], reverse=True)
        return out

    def screenshot_path(self, inst_id, name):
        inst = self._require_inst(inst_id)
        folder = (self.core.instance_dir(inst_id) / "screenshots").resolve()
        target = (folder / os.path.basename(name)).resolve()
        if not str(target).startswith(str(folder)) or not target.exists():
            raise ApiError("Ekran görüntüsü bulunamadı.", 404)
        return target

    def read_latest_log(self, inst_id, lines=250):
        self._require_inst(inst_id)
        logdir = self.core.instance_dir(inst_id) / "logs"
        for name in ("launcher-latest.log", "latest.log"):
            p = logdir / name
            if p.exists():
                try:
                    data = p.read_text(encoding="utf-8", errors="replace").splitlines()
                    return {"file": name, "lines": data[-lines:]}
                except OSError:
                    pass
        return {"file": None, "lines": []}

    # ------------------------------------------------------ update check
    def update_check(self):
        repo_url = (self.config.get("repo_url") or "").strip()
        if not repo_url:
            return {"configured": False, "current": VERSION,
                    "message": "GitHub deposu ayarlı değil. README'deki adımları izleyerek depo adresini girebilirsin."}
        m = re.search(r"github\.com[/:]([^/]+)/([^/#?]+)", repo_url)
        if not m:
            return {"configured": False, "current": VERSION,
                    "message": "Depo adresi github.com/kullanici/repo biçiminde olmalı."}
        owner, repo = m.group(1), m.group(2).removesuffix(".git")
        try:
            req = Request("https://api.github.com/repos/%s/%s/releases/latest" % (owner, repo),
                          headers={"User-Agent": engine.USER_AGENT, "Accept": "application/vnd.github+json"})
            with urlopen(req, timeout=15) as r:
                data = json.load(r)
            tag = str(data.get("tag_name") or "").lstrip("v")
            html_url = data.get("html_url") or repo_url

            def ver(v):
                nums = [int(x) for x in re.findall(r"\d+", v)[:3]]
                return tuple(nums + [0] * (3 - len(nums)))
            newer = bool(tag) and ver(tag) > ver(VERSION)
            return {
                "configured": True,
                "current": VERSION,
                "latest": tag or None,
                "update_available": newer,
                "url": html_url,
                "name": data.get("name") or tag,
                "published_at": data.get("published_at"),
                "message": ("Yeni sürüm mevcut: v%s" % tag) if newer else "Güncelsin! En son sürümü kullanıyorsun.",
            }
        except Exception as e:  # noqa: BLE001
            return {"configured": True, "current": VERSION, "error": str(e),
                    "message": "Güncelleme kontrol edilemedi: %s" % e, "url": repo_url}


# --------------------------------------------------------------- Handler
class LocalServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def handle_error(self, request, client_address):
        # Tarayıcı sekme/pencere kapatınca oluşan zararsız bağlantı kopmalarını sessizce yut.
        import sys as _sys
        exc = _sys.exc_info()[1]
        if isinstance(exc, (ConnectionResetError, ConnectionAbortedError, BrokenPipeError)):
            return
        if getattr(self, "debug", False):
            super(LocalServer, self).handle_error(request, client_address)


class Handler(BaseHTTPRequestHandler):
    server_version = "RuzgarMC/" + VERSION
    protocol_version = "HTTP/1.1"

    @property
    def app(self):
        return self.server.app  # type: ignore[attr-defined]

    def log_message(self, fmt, *args):
        if getattr(self.server, "debug", False):
            super(Handler, self).log_message(fmt, *args)

    # ---------- helpers
    def _send_bytes(self, code, data, ctype, extra=None):
        try:
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def _json(self, obj, code=200):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self._send_bytes(code, data, "application/json; charset=utf-8")

    def _error(self, message, code=400):
        self._json({"error": message}, code)

    def _body(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0:
            return {}
        if length > 5 * 1024 * 1024:
            raise ApiError("İstek çok büyük.", 413)
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else {}
        except Exception:  # noqa: BLE001
            raise ApiError("Geçersiz JSON.")

    def _q(self, name, default=""):
        qs = parse_qs(urlparse(self.path).query)
        vals = qs.get(name)
        return vals[0] if vals else default

    # ---------- GET
    def do_GET(self):
        self._dispatch("GET")

    def do_HEAD(self):
        self._dispatch("GET")

    def do_POST(self):
        self._dispatch("POST")

    def _dispatch(self, method):
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            if method == "GET":
                if path.startswith("/api/"):
                    self._handle_get(path)
                else:
                    self._serve_static(path)
            else:
                self._handle_post(path)
        except ApiError as e:
            self._error(e.message, e.status)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass
        except Exception as e:  # noqa: BLE001
            app = self.app
            tb = traceback.format_exc()
            try:
                with open(app.log_path, "a", encoding="utf-8") as f:
                    f.write("\n[%s] %s %s\n%s\n" % (time.strftime("%Y-%m-%d %H:%M:%S"), method, path, tb))
            except OSError:
                pass
            if app.debug:
                print(tb)
            try:
                self._error("Sunucu hatası: %s" % e, 500)
            except Exception:  # noqa: BLE001
                pass

    def _serve_static(self, path):
        rel = posixpath.normpath(path.lstrip("/"))
        if rel in ("", "."):
            rel = "index.html"
        if rel.startswith("..") or "/../" in rel:
            self._error("Bulunamadı", 404)
            return
        target = (WEB_DIR / rel).resolve()
        try:
            target.relative_to(WEB_DIR.resolve())
        except ValueError:
            self._error("Bulunamadı", 404)
            return
        if not target.exists() or not target.is_file():
            self._error("Bulunamadı", 404)
            return
        ctype = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        if target.suffix in (".html", ".js", ".css", ".svg"):
            ctype += "; charset=utf-8"
        try:
            data = target.read_bytes()
        except OSError:
            self._error("Okunamadı", 500)
            return
        self._send_bytes(200, data, ctype)

    def _handle_get(self, path):
        app = self.app
        q = self._q
        if path == "/api/bootstrap":
            try:
                m = engine.get_manifest(app.core)
                latest = m.get("latest")
                version_count = len(m.get("versions") or [])
            except Exception:  # noqa: BLE001
                latest = None
                version_count = 0
            app.current_instance()
            with app._config_lock:
                insts = [app._instance_view(i) for i in app.config.get("instances", [])]
                servers = list(app.config.get("servers", []))
            self._json({
                "version": VERSION,
                "config": app._public_config(),
                "instances": insts,
                "servers": servers,
                "latest": latest,
                "version_count": version_count,
                "system": app.system_info(),
                "loader_labels": engine.LOADER_LABELS,
                "ram_values": list(RAM_VALUES),
                "themes": list(THEMES),
                "start_views": list(START_VIEWS),
                "storage": app.storage_info(),
            })
            return
        if path == "/api/jobs":
            self._json({"jobs": app.jobs_list()})
            return
        if path == "/api/versions":
            try:
                m = engine.get_manifest(app.core)
            except Exception as e:  # noqa: BLE001
                raise ApiError("Sürüm listesi alınamadı: %s" % e, 502)
            out = []
            for v in m["versions"]:
                vid = v["id"]
                vdir = app.core.versions_dir / vid
                installed = (vdir / ".ruzgar_complete").exists() or (vdir / (vid + ".jar")).exists()
                out.append({
                    "id": vid,
                    "type": v.get("type") or "release",
                    "releaseTime": v.get("releaseTime") or "",
                    "installed": installed,
                })
            self._json({"versions": out, "latest": m.get("latest"), "total": len(out)})
            return
        if path == "/api/loaders":
            mc = q("mc")
            loader = q("loader", "vanilla").lower()
            if not mc:
                raise ApiError("Sürüm gerekli.")
            key = (mc, loader)
            cached = app._loader_cache.get(key)
            if cached and time.time() - cached[0] < 600:
                self._json({"versions": cached[1], "cached": True})
                return
            try:
                vers = engine.list_loader_versions(loader, mc)
            except Exception as e:  # noqa: BLE001
                raise ApiError("%s yükleyici sürümleri alınamadı: %s" % (loader, e), 502)
            app._loader_cache[key] = (time.time(), vers)
            self._json({"versions": vers})
            return
        if path == "/api/mods":
            inst = app._require_inst(q("instance"))
            idir = app.core.instance_dir(inst["id"])
            items = mods.list_installed(idir)
            self._json({
                "mods": items,
                "instance_id": inst["id"],
                "version": inst["version"],
                "loader": inst.get("loader") or "vanilla",
                "loader_label": engine.LOADER_LABELS.get(inst.get("loader") or "vanilla"),
                "supports_mods": (inst.get("loader") or "vanilla") in mods.MODRINTH_LOADER,
                "mods_dir": str(idir / "mods"),
            })
            return
        if path == "/api/mods/search":
            inst = app._require_inst(q("instance"))
            loader = inst.get("loader") or "vanilla"
            if loader not in mods.MODRINTH_LOADER:
                raise ApiError("Bu örnek Vanilla; mod kurmak için Fabric veya Forge örneği oluştur.")
            try:
                res = mods.search_mods(
                    inst["version"], loader, q("q"), int(q("limit", "24") or 24),
                    int(q("offset", "0") or 0), q("index", "relevance"))
            except Exception as e:  # noqa: BLE001
                raise ApiError("Modrinth'e ulaşılamadı: %s" % e, 502)
            self._json(res)
            return
        if path == "/api/mods/project":
            inst = app._require_inst(q("instance"))
            pid = q("project_id")
            if not pid:
                raise ApiError("Proje kimliği gerekli.")
            loader = inst.get("loader") or "vanilla"
            try:
                detail = mods.project_detail(pid, inst["version"], loader)
            except Exception as e:  # noqa: BLE001
                raise ApiError("Mod bilgileri alınamadı: %s" % e, 502)
            self._json(detail)
            return
        if path == "/api/worlds":
            self._json(app.list_worlds(q("instance")))
            return
        if path == "/api/screenshots":
            self._json({"screenshots": app.list_screenshots(q("instance"))})
            return
        if path == "/api/screenshot":
            target = app.screenshot_path(q("instance"), q("name"))
            ctype = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
            try:
                self._send_bytes(200, target.read_bytes(), ctype)
            except OSError:
                self._error("Okunamadı", 500)
            return
        if path == "/api/logs":
            self._json(app.read_latest_log(q("instance"), int(q("lines", "250") or 250)))
            return
        if path == "/api/storage":
            self._json(app.storage_info(force=True))
            return
        if path == "/api/update-check":
            self._json(app.update_check())
            return
        raise ApiError("Bulunamadı", 404)

    def _handle_post(self, path):
        app = self.app
        body = self._body()
        if path == "/api/config":
            patch = body.get("config") if isinstance(body.get("config"), dict) else body
            self._json({"config": app.update_config(patch)})
            return
        if path == "/api/instances/create":
            inst = app.create_instance(body.get("name"), body.get("version"),
                                       body.get("loader", "vanilla"),
                                       body.get("loader_version", ""))
            with app._config_lock:
                if body.get("select", True):
                    app.config["selected_instance"] = inst["id"]
                    app.save_config()
            self._json({"instance": app._instance_view(inst)})
            return
        if path == "/api/instances/select":
            inst = app._require_inst(body.get("id"))
            with app._config_lock:
                app.config["selected_instance"] = inst["id"]
                app.save_config()
            self._json({"ok": True})
            return
        if path == "/api/instances/update":
            inst = app._require_inst(body.get("id"))
            if app.processes.get(inst["id"]):
                raise ApiError("Oyun açıkken örnek ayarları değiştirilemez. Önce oyunu kapat.", 409)
            changes = {}
            if "name" in body:
                name = str(body.get("name") or "").strip()[:28]
                if not name:
                    raise ApiError("Örnek adı boş olamaz.")
                changes["name"] = name
            disabled_mods = 0
            if any(k in body for k in ("version", "loader", "loader_version")):
                old_version = inst.get("version") or ""
                old_loader = (inst.get("loader") or "vanilla").lower()
                old_lv = inst.get("loader_version") or ""
                new_version = str(body.get("version", old_version) or "").strip()
                new_loader = str(body.get("loader", old_loader) or "vanilla").strip().lower()
                new_lv = str(body.get("loader_version", old_lv) or "").strip()
                if new_loader not in engine.LOADERS:
                    raise ApiError("Geçersiz yükleyici.")
                if not new_version or not re.match(r"^[A-Za-z0-9._\-]{1,40}$", new_version):
                    raise ApiError("Geçersiz Minecraft sürümü.")
                if new_loader == "vanilla":
                    new_lv = ""
                elif not new_lv or not re.match(r"^[A-Za-z0-9._\-+]{1,60}$", new_lv):
                    raise ApiError("Geçersiz yükleyici sürümü.")
                if new_version != old_version or new_loader != old_loader or new_lv != old_lv:
                    changes["version"] = new_version
                    changes["loader"] = new_loader
                    changes["loader_version"] = new_lv
                    # Yeni sürüm/yükleyici ilk başlatmada hazırlanır.
                    changes["version_id"] = new_version if new_loader == "vanilla" else ""
                    if new_version != old_version or new_loader != old_loader:
                        idir = app.core.instance_dir(inst["id"])
                        if idir.exists():
                            disabled_mods = mods.disable_all_mods(idir)
            if changes:
                app._update_instance(inst["id"], changes)
            fresh = next((i for i in app.config["instances"] if i["id"] == inst["id"]), inst)
            self._json({"ok": True, "instance": app._instance_view(fresh),
                        "disabled_mods": disabled_mods})
            return
        if path == "/api/instances/delete":
            iid = body.get("id")
            app._require_inst(iid)
            if app.processes.get(iid):
                raise ApiError("Çalışan bir örnek silinemez. Önce oyunu kapat.", 409)
            app.delete_instance(iid, bool(body.get("delete_files", False)))
            self._json({"ok": True})
            return
        if path == "/api/versions/download":
            job = app.start_version_download(str(body.get("version") or ""))
            self._json({"job_id": job.id})
            return
        if path == "/api/launch":
            if body.get("version") and not body.get("instance_id"):
                res = app.launch_version_direct(str(body["version"]))
                self._json(res)
                return
            inst = app._require_inst(body.get("instance_id"))
            job = app.start_launch(inst["id"], body.get("server"))
            self._json({"job_id": job.id, "instance_id": inst["id"]})
            return
        if path == "/api/launch/stop":
            self._json(app.stop_instance(body.get("instance_id")))
            return
        if path == "/api/jobs/cancel":
            self._json(app.cancel_job(body.get("job_id")))
            return
        if path == "/api/mods/toggle":
            inst = app._require_inst(body.get("instance"))
            enabled = mods.toggle_mod(app.core.instance_dir(inst["id"]), body.get("filename"))
            self._json({"ok": True, "enabled": enabled})
            return
        if path == "/api/mods/remove":
            inst = app._require_inst(body.get("instance"))
            mods.remove_mod(app.core.instance_dir(inst["id"]), body.get("filename"))
            self._json({"ok": True})
            return
        if path == "/api/mods/install":
            job = app.start_mod_install(body.get("instance"), body.get("project_id"),
                                        body.get("version_id"))
            self._json({"job_id": job.id})
            return
        if path == "/api/servers/add":
            name = str(body.get("name") or "").strip()[:30]
            address = str(body.get("address") or "").strip()[:120]
            if not address or " " in address:
                raise ApiError("Geçerli bir sunucu adresi gir (ör. play.sunucu.com).")
            with app._config_lock:
                srv = {"id": secrets.token_hex(3), "name": name or address, "address": address}
                app.config.setdefault("servers", []).append(srv)
                app.save_config()
            self._json({"server": srv})
            return
        if path == "/api/servers/remove":
            sid = body.get("id")
            with app._config_lock:
                srvs = app.config.get("servers", [])
                before = len(srvs)
                app.config["servers"] = [s for s in srvs if s.get("id") != sid]
                app.save_config()
            if len(app.config["servers"]) == before:
                raise ApiError("Sunucu bulunamadı.", 404)
            self._json({"ok": True})
            return
        if path == "/api/storage/clear":
            self._json(app.clear_storage(str(body.get("target") or "")))
            return
        if path == "/api/open-folder":
            target = str(body.get("target") or "")
            inst_id = body.get("instance")
            inst_dir = app.core.instance_dir(inst_id) if inst_id else None
            if target == "game":
                p = app.core.game_dir
            elif target == "instance" and inst_dir:
                app._require_inst(inst_id)
                p = inst_dir
            elif target == "mods" and inst_dir:
                app._require_inst(inst_id)
                p = inst_dir / "mods"
                p.mkdir(parents=True, exist_ok=True)
            elif target == "saves" and inst_dir:
                app._require_inst(inst_id)
                p = inst_dir / "saves"
                p.mkdir(parents=True, exist_ok=True)
            elif target == "screenshots" and inst_dir:
                app._require_inst(inst_id)
                p = inst_dir / "screenshots"
                p.mkdir(parents=True, exist_ok=True)
            elif target == "logs" and inst_dir:
                app._require_inst(inst_id)
                p = inst_dir / "logs"
                p.mkdir(parents=True, exist_ok=True)
            elif target == "cache":
                p = app.core.cache_dir
                p.mkdir(parents=True, exist_ok=True)
            else:
                raise ApiError("Geçersiz klasör.")
            ok = open_path(p)
            self._json({"ok": ok, "path": str(p)})
            return
        if path == "/api/quit":
            self._json({"ok": True})
            cb = app.quit_callback
            if cb:
                threading.Timer(0.25, cb).start()
            return
        raise ApiError("Bulunamadı", 404)


def make_server(app, host="127.0.0.1", port=0, debug=False):
    httpd = LocalServer((host, int(port)), Handler)
    httpd.app = app  # type: ignore[attr-defined]
    httpd.debug = debug  # type: ignore[attr-defined]
    return httpd
