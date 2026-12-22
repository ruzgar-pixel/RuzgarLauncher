#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
RuzgarMC - Yerel sunucu ve uygulama durumu
==========================================
Arayüz (web/) ile motor arasındaki JSON API'yi sağlar.
"""
import hashlib
import json
import mimetypes
import os
import posixpath
import re
import secrets
import shutil
import socket
import subprocess
import sys
import threading
import time
import traceback
import webbrowser
import zipfile
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlparse
from urllib.request import Request, urlopen

import ruzgarmc_engine as engine
import ruzgarmc_mods as mods

VERSION = engine.VERSION
UPDATE_REPO_FALLBACK = "https://github.com/ruzgar-pixel/RuzgarLauncher"
UPDATE_WEBSITE = "https://ruzgar-pixel.github.io/RuzgarLauncher/#indir"
UPDATE_OFFICIAL_REPO = "ruzgar-pixel/ruzgarlauncher"

_SRV_COLOR_RE = re.compile("\u00a7.")
_SRV_HOST_RE = re.compile(
    r"^[A-Za-z0-9]([A-Za-z0-9\-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9\-]*[A-Za-z0-9])?)*$"
)


def _mc_varint(value):
    """Minecraft protokolü için VarInt kodlar (işaretsiz 32-bit)."""
    value = int(value) & 0xFFFFFFFF
    out = bytearray()
    while True:
        if (value & ~0x7F) == 0:
            out.append(value)
            return bytes(out)
        out.append((value & 0x7F) | 0x80)
        value >>= 7


def _mc_read_varint(sock):
    result = 0
    shift = 0
    while True:
        chunk = sock.recv(1)
        if not chunk:
            raise EOFError("bağlantı kesildi")
        b = chunk[0]
        result |= (b & 0x7F) << shift
        if (b & 0x80) == 0:
            return result
        shift += 7
        if shift >= 35:
            raise ValueError("geçersiz varint")


def _mc_flat_text(value):
    """Sunucu MOTD'si düz metin, JSON bileşeni veya dizi olabilir; metne çevirir."""
    if isinstance(value, str):
        return value
    if isinstance(value, dict):
        out = str(value.get("text") or "")
        extra = value.get("extra")
        if isinstance(extra, list):
            for item in extra:
                out += _mc_flat_text(item)
        return out
    if isinstance(value, list):
        return "".join(_mc_flat_text(item) for item in value)
    return ""


def parse_server_address(raw):
    """'sunucu.com' / 'sunucu.com:25566' adresini (host, port) olarak ayırır."""
    text = str(raw or "").strip()
    if not text or any(ch.isspace() for ch in text):
        raise ApiError("Geçerli bir sunucu adresi gir (ör. play.sunucu.com).")
    if text.count(":") > 1:
        raise ApiError("Geçersiz sunucu adresi. Biçim: sunucu.com veya sunucu.com:port")
    if ":" in text:
        host, port_text = text.rsplit(":", 1)
        try:
            port = int(port_text)
        except ValueError:
            raise ApiError("Geçersiz sunucu portu.")
    else:
        host, port = text, 25565
    host = host.strip().strip(".")
    if not host or len(host) > 253 or not _SRV_HOST_RE.match(host):
        raise ApiError("Geçersiz sunucu adresi. Biçim: sunucu.com veya sunucu.com:port")
    if port < 1 or port > 65535:
        raise ApiError("Sunucu portu 1–65535 arasında olmalı.")
    return host.lower(), port


def mc_server_ping(host, port, timeout=3.0):
    """Minecraft Server List Ping (1.7+): MOTD, sürüm, oyuncu sayısı ve ping."""
    started = time.time()
    sock = None
    try:
        sock = socket.create_connection((host, int(port)), timeout=timeout)
        sock.settimeout(timeout)
        host_bytes = host.encode("utf-8")
        payload = (
            b"\x00"
            + _mc_varint(760)
            + _mc_varint(len(host_bytes))
            + host_bytes
            + int(port).to_bytes(2, "big")
            + _mc_varint(1)
        )
        sock.sendall(_mc_varint(len(payload)) + payload + b"\x01\x00")
        length = _mc_read_varint(sock)
        if length <= 0 or length > 2000000:
            raise ValueError("geçersiz yanıt")
        packet_id = _mc_read_varint(sock)
        if packet_id != 0:
            raise ValueError("beklenmeyen paket")
        json_len = _mc_read_varint(sock)
        if json_len <= 0 or json_len > 1000000:
            raise ValueError("geçersiz json")
        buf = bytearray()
        while len(buf) < json_len:
            chunk = sock.recv(json_len - len(buf))
            if not chunk:
                raise EOFError("bağlantı kesildi")
            buf.extend(chunk)
        elapsed = int((time.time() - started) * 1000)
        data = json.loads(buf.decode("utf-8", errors="replace"))
        version = data.get("version") if isinstance(data.get("version"), dict) else {}
        players = data.get("players") if isinstance(data.get("players"), dict) else {}
        motd = _SRV_COLOR_RE.sub("", _mc_flat_text(data.get("description")))
        motd = re.sub(r"[\r\n]+", " ", motd)
        motd = re.sub(r"[ \t]{2,}", " ", motd).strip()
        favicon = data.get("favicon")
        return {
            "online": True,
            "motd": motd[:120],
            "version": str(version.get("name") or "")[:60],
            "protocol": version.get("protocol") if isinstance(version.get("protocol"), int) else -1,
            "players_online": players.get("online") if isinstance(players.get("online"), int) else -1,
            "players_max": players.get("max") if isinstance(players.get("max"), int) else -1,
            "ping_ms": elapsed,
            "has_icon": isinstance(favicon, str) and favicon.startswith("data:image/png;base64,"),
        }
    except socket.timeout:
        return {"online": False, "error": "Zaman aşımı"}
    except socket.gaierror:
        return {"online": False, "error": "Adres bulunamadı"}
    except ConnectionRefusedError:
        return {"online": False, "error": "Bağlantı reddedildi"}
    except Exception:  # noqa: BLE001
        return {"online": False, "error": "Bağlantı kurulamadı"}
    finally:
        if sock is not None:
            try:
                sock.close()
            except OSError:
                pass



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
    "skin_auto": True,
    "servers": [],
    "instances": [],
    "selected_instance": None,
    "repo_url": "",
    "auto_update": True,
}
THEMES = ("cyan", "purple", "pink", "green", "orange")
RAM_VALUES = ("1G", "2G", "3G", "4G", "6G", "8G", "12G", "16G")
START_VIEWS = ("home", "mods", "servers", "versions", "downloads")
SERVER_SOFTWARE_LABELS = {"vanilla": "Vanilla", "paper": "Paper", "fabric": "Fabric", "forge": "Forge"}
SERVER_MOD_SOFTWARES = ("fabric", "forge")
SAFE_TOP_DIRS = {"mods", "resourcepacks", "shaderpacks", "config", "defaultconfigs",
                 "kubejs", "scripts", "global_packs", "datapacks"}
UPLOAD_LIMITS = {"mod": 350 * 1024 * 1024, "plugin": 350 * 1024 * 1024,
                 "resourcepack": 500 * 1024 * 1024, "shader": 500 * 1024 * 1024,
                 "datapack": 500 * 1024 * 1024, "modpack": 900 * 1024 * 1024}
ZIP_CONTENT_TYPES = ("mod", "plugin", "resourcepack", "shader", "datapack", "modpack")
RAW_UPLOAD_ROUTES = ("/api/content/upload", "/api/skin/upload", "/api/screenshots/upload")
ACCOUNT_NAME_RE = re.compile(r"^[A-Za-z0-9_]{3,16}$")


def _mc_release_tuple(version):
    """'1.12.2' gibi resmi sürüm kimliğini (1, 12, 2) demetine çevirir; snapshot'larda None döner."""
    m = re.match(r"^(\d+)\.(\d+)(?:\.(\d+))?$", str(version or "").strip())
    if not m:
        return None
    return (int(m.group(1)), int(m.group(2)), int(m.group(3) or 0))


def _fabric_supports_mc(version):
    """Fabric resmi olarak Minecraft 1.14+ sürümlerini destekler; snapshot'larda karar Fabric meta'ya kalır."""
    t = _mc_release_tuple(version)
    return True if t is None else t >= (1, 14, 0)


def _forge_server_launch_target(sdir, mc, lv):
    """Kurulu Forge sunucusunun başlatma hedefi: ('jar', ad) | ('args', göreli yol) | None."""
    sdir = Path(sdir)
    for name in ("forge-%s-%s.jar" % (mc, lv), "forge-%s-%s-%s.jar" % (mc, lv, mc)):
        if (sdir / name).is_file():
            return ("jar", name)
    args_name = "win_args.txt" if engine.IS_WIN else "unix_args.txt"
    args_rel = "libraries/net/minecraftforge/forge/%s-%s/%s" % (mc, lv, args_name)
    if (sdir / args_rel).is_file():
        return ("args", args_rel)
    skip = ("universal", "installer", "sources", "javadoc", "shim")
    try:
        candidates = []
        for p in sdir.glob("forge-*.jar"):
            low = p.name.lower()
            if any(x in low for x in skip):
                continue
            if ("%s-%s" % (mc, lv)).lower() in low:
                candidates.append(p.name)
        if candidates:
            return ("jar", sorted(candidates, key=len)[0])
    except OSError:
        pass
    return None


def _run_forge_server_installer(java, installer, sdir, log=None, progress=None, label="Forge sunucusu yükleyicisi"):
    """Forge installer'ını --installServer ile sunucu klasöründe çalıştırır; çıktıyı günlüğe aktarır."""
    cmd = [java, "-jar", str(installer), "--installServer"]
    kwargs = {}
    if engine.IS_WIN:
        kwargs["creationflags"] = 0x08000000
    proc = subprocess.Popen(
        cmd, cwd=str(sdir), stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        stdin=subprocess.DEVNULL, text=True, encoding="utf-8", errors="replace",
        bufsize=1, **kwargs)
    tail = deque(maxlen=12)

    def reader():
        try:
            for line in proc.stdout:  # type: ignore[union-attr]
                text = line.rstrip("\r\n")
                if not text.strip():
                    continue
                tail.append(text.strip())
                if log:
                    log("  [Forge] " + text.strip()[:300])
        except Exception:  # noqa: BLE001
            pass

    rt = threading.Thread(target=reader, daemon=True)
    rt.start()
    deadline = time.time() + 1500
    try:
        while proc.poll() is None:
            if progress is not None:
                progress.check()
            if time.time() > deadline:
                raise RuntimeError("%s zaman aşımına uğradı." % label)
            time.sleep(0.25)
        rt.join(timeout=2)
    except BaseException:
        try:
            if proc.poll() is None:
                proc.kill()
        except Exception:  # noqa: BLE001
            pass
        raise
    code = proc.returncode
    if code != 0:
        raise RuntimeError("%s başarısız oldu (kod %s): %s" % (
            label, code, " | ".join(list(tail)[-6:]) or "çıktı yok"))
    return code


def _utc_now():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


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


def _http_json(url, timeout=30):
    req = Request(url, headers={"User-Agent": engine.USER_AGENT, "Accept": "application/json"})
    with urlopen(req, timeout=timeout) as r:
        return json.load(r)


def _sha512_file(path):
    h = hashlib.sha512()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def _port_free(port):
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        s.bind(("127.0.0.1", int(port)))
        return True
    except OSError:
        return False
    finally:
        try:
            s.close()
        except OSError:
            pass


class _NullJob:
    """Arka plan içerik kurulumlarında (ör. CustomSkinLoader) log için hafif iş nesnesi."""

    def __init__(self, log=None):
        self.message = ""
        self._log = log

    def log(self, msg, game=False):
        if self._log:
            self._log(msg)


class _NullProg:
    def add_bytes(self, n):
        pass

    def file_done(self):
        pass

    def check(self):
        pass

    def log(self, msg):
        pass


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
        self.server_id = None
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
                "server_id": self.server_id,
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
        self._update_cache = (0.0, None)
        self._auth_lock = threading.RLock()
        self._accounts_cache = None
        self.accounts_path = self.core.game_dir / "accounts.json"
        self.processes = {}
        self._loader_cache = {}
        self._storage_cache = (0.0, None)
        self._last_cache_prune = 0.0
        self.server_lock = threading.RLock()
        self.server_procs = {}
        self.server_logs = {}
        self.server_pings = {}
        self.server_start_jobs = {}
        self._csl_fail = set()
        self.quit_callback = None
        self.log_path = self.core.game_dir / "launcher.log"
        try:
            self.ensure_default_instance()
        except Exception:  # noqa: BLE001
            pass
        try:
            self._sync_auth_on_start()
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

    # -------------------------------------------------------- hesaplar
    def _load_accounts(self):
        with self._auth_lock:
            if self._accounts_cache is not None:
                return self._accounts_cache
            data = {"users": {}, "session": None}
            if self.accounts_path.exists():
                try:
                    raw = json.loads(self.accounts_path.read_text(encoding="utf-8"))
                    if isinstance(raw, dict):
                        users = raw.get("users")
                        if isinstance(users, dict):
                            for k, v in users.items():
                                if isinstance(v, dict) and isinstance(v.get("name"), str):
                                    data["users"][str(k).lower()] = {
                                        "name": v["name"],
                                        "created_at": str(v.get("created_at") or ""),
                                    }
                        sess = raw.get("session")
                        if isinstance(sess, str) and sess.lower() in data["users"]:
                            data["session"] = sess.lower()
                except Exception:  # noqa: BLE001
                    pass
            self._accounts_cache = data
            return data

    def _save_accounts(self):
        with self._auth_lock:
            data = self._load_accounts()
            try:
                self.core.game_dir.mkdir(parents=True, exist_ok=True)
                tmp = self.accounts_path.with_suffix(".tmp")
                tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
                os.replace(tmp, self.accounts_path)
            except OSError:
                pass

    def _session_user(self):
        with self._auth_lock:
            data = self._load_accounts()
            sess = data.get("session")
            return data["users"].get(sess) if sess else None

    def auth_status(self):
        with self._auth_lock:
            data = self._load_accounts()
            user = data["users"].get(data.get("session") or "")
            return {
                "authenticated": bool(user),
                "username": user.get("name") if user else None,
                "created_at": user.get("created_at") if user else None,
                "account_count": len(data["users"]),
            }

    def auth_signup(self, raw_name):
        name = str(raw_name or "").strip()
        if not ACCOUNT_NAME_RE.match(name):
            raise ApiError("Kullanıcı adı 3-16 karakter olmalı; sadece harf, rakam ve _ kullanabilirsin.", 400)
        with self._auth_lock:
            data = self._load_accounts()
            key = name.lower()
            if key in data["users"]:
                raise ApiError("Bu kullanıcı adı zaten alınmış. Başka bir isim dene ya da giriş yap.", 409)
            data["users"][key] = {"name": name, "created_at": _utc_now()}
            data["session"] = key
            self._save_accounts()
        self._apply_account_nick(name)
        return self.auth_status()

    def auth_login(self, raw_name):
        name = str(raw_name or "").strip()
        if not name:
            raise ApiError("Kullanıcı adını yaz.", 400)
        with self._auth_lock:
            data = self._load_accounts()
            key = name.lower()
            user = data["users"].get(key)
            if not user:
                raise ApiError("Bu isimle kayıtlı bir hesap yok. Önce kayıt ol.", 404)
            data["session"] = key
            self._save_accounts()
        self._apply_account_nick(user["name"])
        return self.auth_status()

    def auth_logout(self):
        with self._auth_lock:
            data = self._load_accounts()
            data["session"] = None
            self._save_accounts()
        return self.auth_status()

    def _apply_account_nick(self, name):
        with self._config_lock:
            old_skin_nick = self.skin_nick()
            self.config["nick"] = name
            new_skin_nick = self.skin_nick()
            self.save_config()
        if new_skin_nick != old_skin_nick:
            try:
                self._migrate_skin_nick(old_skin_nick, new_skin_nick)
            except Exception:  # noqa: BLE001
                pass

    def _sync_auth_on_start(self):
        user = self._session_user()
        name = user.get("name") if user else None
        if name and self.config.get("nick") != name:
            self._apply_account_nick(name)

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
            "skin_auto": bool(c.get("skin_auto", True)),
            "auto_update": bool(c.get("auto_update", True)),
            "repo_url": c.get("repo_url") or "",
            "selected_instance": c.get("selected_instance"),
        }

    def update_config(self, patch):
        if not isinstance(patch, dict):
            raise ApiError("Geçersiz ayar verisi.")
        nick_migrate = None
        session_user = self._session_user()
        with self._config_lock:
            c = self.config
            if "nick" in patch:
                nick = str(patch["nick"] or "").strip()[:16]
                if not re.match(r"^[A-Za-z0-9_]{1,16}$", nick):
                    raise ApiError("Oyuncu adı 1-16 karakter olmalı; sadece harf, rakam ve _ kullan.")
                if session_user and nick != session_user.get("name"):
                    raise ApiError("Oyuncu adı oturum açtığın hesapla belirlenir. Değiştirmek için Ayarlar > Hesap bölümünden çıkış yap.", 409)
                old_skin_nick = self.skin_nick()
                c["nick"] = nick
                new_skin_nick = self.skin_nick()
                if new_skin_nick != old_skin_nick:
                    nick_migrate = (old_skin_nick, new_skin_nick)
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
            if "skin_auto" in patch:
                c["skin_auto"] = bool(patch["skin_auto"])
            if "auto_update" in patch:
                c["auto_update"] = bool(patch["auto_update"])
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
        if nick_migrate:
            self._migrate_skin_nick(*nick_migrate)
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

    def _install_plan(self, job, prog, root, ptype, plan, top_project_id, source="modrinth"):
        """Çözümlenmiş planı içerik klasörüne indirir ve meta kayıtlarını yazar."""
        enabled_dir, disabled = mods.content_dirs(root, ptype)
        meta = mods.load_content_meta(root, ptype)
        installed = []
        label = mods.TYPE_LABELS.get(ptype, "İçerik").lower()
        for item in plan:
            f = item["file"]
            fn = f.get("filename") or ("%s%s" % (item["project_id"], mods.UPLOAD_EXT.get(ptype, ".jar")))
            try:
                fn = mods.safe_filename(fn)
            except mods.ModError:
                fn = "%s%s" % (item["project_id"], mods.UPLOAD_EXT.get(ptype, ".jar"))
            # aynı projenin eski dosyalarını kaldır
            for old_fn, old_m in list(meta.items()):
                if old_m.get("project_id") == item["project_id"] and old_fn != fn:
                    for folder in (enabled_dir, disabled):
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
            dest = enabled_dir / fn
            is_dep = bool(top_project_id) and item["project_id"] != top_project_id
            job.message = "İndiriliyor: %s" % item["name"]
            job.log("İndiriliyor: %s %s (%s)" % (
                item["name"], item["version_number"], "bağımlılık" if is_dep else label))
            engine.download_file(f["url"], dest, f.get("sha1"), f.get("size") or None,
                                 progress=prog, timeout=180)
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
                "source": source,
                "installed_at": time.time(),
            }
            mods.save_content_meta(root, ptype, meta)
            installed.append(item["name"])
        # kurulu olmayan eski meta kayıtlarını temizle
        mods.list_content(root, ptype)
        return installed

    def _run_content_install(self, job, root, ptype, mc, loader, project_id, version_id,
                             instance_id=None, server_id=None):
        prog = JobProgress(job)
        label = mods.TYPE_LABELS.get(ptype, "İçerik")
        try:
            job.status = "running"
            job.started = time.time()
            job.message = "%s bilgileri alınıyor..." % label
            plan = mods.resolve_plan(project_id, version_id, mc, loader, log=job.log, ptype=ptype)
            if not plan:
                raise mods.ModError("Bu sürüm (%s) için uyumlu %s bulunamadı." % (mc, label.lower()))
            total_size = sum(int((p.get("file") or {}).get("size") or 0) for p in plan)
            prog.add_files(len(plan), total_size)
            job.message = "%s indiriliyor..." % label
            installed = self._install_plan(job, prog, root, ptype, plan, project_id)
            job.result = {"instance_id": instance_id, "server_id": server_id,
                          "type": ptype, "installed": installed}
            if server_id and self._server_running(server_id):
                job.result["restart_required"] = True
            n = len(installed)
            msg = "%d %s kuruldu" % (n, label.lower())
            job.message = msg
            job.log("Kurulum tamam: %s" % ", ".join(installed))
            job.finish("done", msg)
        except engine.Cancelled:
            job.finish("cancelled", "İptal edildi")
        except Exception as e:  # noqa: BLE001
            job.error = str(e)
            job.log("HATA: %s" % e)
            job.finish("error", "%s kurulamadı" % label)

    def start_content_install(self, inst_id, ptype, project_id, version_id=None):
        ptype = str(ptype or "mod")
        if ptype not in mods.PROJECT_TYPES or ptype == "plugin":
            raise ApiError("Geçersiz içerik türü.")
        if ptype == "modpack":
            return self.start_modpack_install(inst_id, project_id, version_id)
        inst = self._require_inst(inst_id)
        if not project_id:
            raise ApiError("Proje kimliği gerekli.")
        mc = inst["version"]
        loader = inst.get("loader") or "vanilla"
        try:
            mods._check_loader(ptype, loader)
        except mods.ModError as e:
            raise ApiError(str(e))
        job = self.new_job(ptype, "%s kuruluyor" % mods.TYPE_LABELS.get(ptype, "İçerik"))
        job.instance_id = inst_id
        root = self.core.instance_dir(inst_id)
        threading.Thread(target=self._run_content_install,
                         args=(job, root, ptype, mc, loader, project_id, version_id, inst_id, None),
                         daemon=True).start()
        return job

    def start_mod_install(self, inst_id, project_id, version_id=None):
        return self.start_content_install(inst_id, "mod", project_id, version_id)

    def start_server_content_install(self, server_id, ptype, project_id, version_id=None):
        """Yerel sunucuya Modrinth'ten içerik kurar: Fabric modu, Paper eklentisi veya veri paketi."""
        ptype = str(ptype or "mod")
        if ptype not in ("mod", "plugin", "datapack"):
            raise ApiError("Geçersiz içerik türü.")
        srv = self._require_server(server_id)
        root, mc, loader, ctx = self.content_context(None, server_id, ptype)
        if not project_id:
            raise ApiError("Proje kimliği gerekli.")
        label = mods.TYPE_LABELS.get(ptype, "İçerik")
        job = self.new_job(ptype, "%s kuruluyor: %s" % (label, srv.get("name") or ""))
        job.server_id = server_id
        job.instance_id = None
        threading.Thread(target=self._run_content_install,
                         args=(job, root, ptype, mc, loader, project_id, version_id,
                               None, server_id), daemon=True).start()
        return job

    def start_plugin_install(self, server_id, project_id, version_id=None):
        return self.start_server_content_install(server_id, "plugin", project_id, version_id)

    # ------------------------------------------------------------ mod paketleri
    def _safe_rel_path(self, path, allow_top=None):
        """Örnek klasörüne göre güvenli göreli yol üretir; şüpheli yollarda ValueError atar."""
        raw = str(path or "").replace("\\", "/").strip()
        if not raw or raw.startswith("/") or re.match(r"^[A-Za-z]:", raw):
            raise ValueError("geçersiz yol")
        parts = []
        for seg in raw.split("/"):
            if seg in ("", "."):
                continue
            if seg == "..":
                raise ValueError("üst klasöre çıkış")
            seg = re.sub(r'[<>:"|?*\x00-\x1f]', "_", seg).rstrip(" .")
            if not seg:
                raise ValueError("geçersiz ad")
            if engine.IS_WIN and seg.split(".")[0].upper() in (
                    "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "LPT1", "LPT2", "LPT3"):
                seg = "_" + seg
            parts.append(seg)
        if not parts:
            raise ValueError("boş yol")
        if allow_top and parts[0].lower() not in allow_top:
            raise ValueError("izin verilmeyen klasör")
        return Path(*parts)

    def start_modpack_install(self, inst_id, project_id, version_id=None, local_path=None, local_name=""):
        inst = self._require_inst(inst_id) if inst_id else self.current_instance()
        if not inst:
            raise ApiError("Önce bir örnek oluştur.")
        if not local_path and not project_id:
            raise ApiError("Proje kimliği gerekli.")
        job = self.new_job("modpack", "Mod paketi kuruluyor")
        job.instance_id = inst["id"]
        threading.Thread(target=self._run_modpack_install,
                         args=(job, inst["id"], project_id, version_id, local_path, local_name),
                         daemon=True).start()
        return job

    def _run_modpack_install(self, job, inst_id, project_id, version_id, local_path=None, local_name=""):
        prog = JobProgress(job)
        try:
            job.status = "running"
            job.started = time.time()
            inst = self._require_inst(inst_id)
            base_loader = inst.get("loader") or "vanilla"
            search_loader = None  # mod paketi kendi yükleyicisiyle yeni örnekte çalışır
            mc = inst["version"]
            pack_label = local_name or "Mod paketi"
            job.message = "Mod paketi bilgileri alınıyor..."
            if local_path:
                src = Path(local_path)
                if not src.exists():
                    raise RuntimeError("Yüklenen paket dosyası bulunamadı.")
                pack_path = src
                prog.add_files(1, src.stat().st_size)
            else:
                plan = mods.resolve_plan(project_id, version_id, mc, search_loader, log=job.log, ptype="modpack")
                if not plan:
                    raise mods.ModError("Bu sürüm (%s) için uygun mod paketi bulunamadı." % mc)
                item = plan[0]
                f = item["file"]
                pack_label = item["name"]
                prog.add_files(1, int(f.get("size") or 0))
                installers = self.core.cache_dir / "installers"
                installers.mkdir(parents=True, exist_ok=True)
                pack_path = installers / ("mrpack-" + mods.safe_filename(f.get("filename") or "pack.mrpack"))
                job.message = "Mod paketi indiriliyor: %s" % pack_label
                job.log("İndiriliyor: %s %s" % (pack_label, item["version_number"]))
                engine.download_file(f["url"], pack_path, f.get("sha1"), f.get("size") or None,
                                     progress=prog, timeout=300)
                prog.file_done()
            try:
                zf = zipfile.ZipFile(pack_path)
            except Exception:  # noqa: BLE001
                raise RuntimeError("Paket geçerli bir .mrpack (zip) dosyası değil.")
            with zf:
                try:
                    index = json.loads(zf.read("modrinth.index.json").decode("utf-8"))
                except Exception:  # noqa: BLE001
                    raise RuntimeError("Paket içinde modrinth.index.json yok; bu geçerli bir Modrinth mod paketi değil.")
                if not isinstance(index, dict):
                    raise RuntimeError("Mod paketi dizini okunamadı.")
                deps = index.get("dependencies") or {}
                mc_ver = str(deps.get("minecraft") or mc or "").strip()
                if not re.match(r"^[A-Za-z0-9._\-]{1,40}$", mc_ver):
                    raise RuntimeError("Paketteki Minecraft sürümü geçersiz.")
                loader_name = ""
                loader_ver = ""
                for key, lname in (("fabric-loader", "fabric"), ("quilt-loader", "quilt"),
                                   ("forge", "forge"), ("neoforge", "neoforge")):
                    if deps.get(key):
                        loader_name = lname
                        loader_ver = str(deps.get(key)).strip()
                        break
                if not loader_name:
                    loader_name = "fabric"
                if loader_ver and not re.match(r"^[A-Za-z0-9._\-+]{1,60}$", loader_ver):
                    raise RuntimeError("Paketteki yükleyici sürümü geçersiz: %s" % loader_ver)
                if not loader_ver:
                    job.log("Pakette yükleyici sürümü belirtilmemiş; en son %s sürümü seçiliyor..." % loader_name)
                    vers = engine.list_loader_versions(loader_name, mc_ver)
                    if not vers:
                        raise RuntimeError("%s %s için yükleyici sürümü bulunamadı." % (loader_name, mc_ver))
                    loader_ver = vers[0]
                pack_name = re.sub(r"\s+", " ", str(index.get("name") or pack_label or "Mod Paketi")).strip()
                pack_name = pack_name[:28].strip() or "Mod Paketi"
                new_inst = self.create_instance(pack_name, mc_ver, loader_name, loader_ver)
                new_id = new_inst["id"]
                job.instance_id = new_id
                dest_dir = self.core.instance_dir(new_id)
                dest_dir.mkdir(parents=True, exist_ok=True)
                for t in ("mod", "resourcepack", "shader", "datapack"):
                    try:
                        mods.content_dirs(dest_dir, t)
                    except Exception:  # noqa: BLE001
                        pass
                job.log("Yeni örnek: %s · Minecraft %s · %s %s" % (pack_name, mc_ver, loader_name, loader_ver))
                # overrides ve client-overrides klasörlerini kopyala
                for zi in zf.infolist():
                    if zi.is_dir():
                        continue
                    name = zi.filename.replace("\\", "/")
                    for pref in ("overrides/", "client-overrides/"):
                        if name.startswith(pref):
                            try:
                                relp = self._safe_rel_path(name[len(pref):])
                            except ValueError:
                                break
                            target = (dest_dir / relp).resolve()
                            try:
                                target.relative_to(dest_dir.resolve())
                            except ValueError:
                                break
                            target.parent.mkdir(parents=True, exist_ok=True)
                            try:
                                with zf.open(zi) as src_f, open(target, "wb") as out_f:
                                    shutil.copyfileobj(src_f, out_f)
                            except OSError:
                                pass
                            break
                # paket dosyalarını indir
                files = index.get("files") or []
                install_files = []
                total_bytes = 0
                for fdesc in files:
                    if not isinstance(fdesc, dict):
                        continue
                    env = fdesc.get("env") or {}
                    if str(env.get("client", "")).lower() == "unsupported":
                        continue
                    try:
                        relp = self._safe_rel_path(fdesc.get("path"), SAFE_TOP_DIRS)
                    except ValueError as e:
                        job.log("Atlandı (%s): %s" % (e, fdesc.get("path")))
                        continue
                    urls = [u for u in (fdesc.get("downloads") or []) if isinstance(u, str)]
                    if not urls:
                        continue
                    install_files.append((fdesc, relp, urls))
                    total_bytes += int(fdesc.get("fileSize") or 0)
                prog.add_files(len(install_files), total_bytes)
                job.message = "Paket dosyaları indiriliyor (%d)..." % len(install_files)
                metas = {}
                done = 0
                skipped = 0
                for fdesc, relp, urls in install_files:
                    prog.check()
                    target = dest_dir / relp
                    hashes = fdesc.get("hashes") or {}
                    sha1 = hashes.get("sha1")
                    sha512 = str(hashes.get("sha512") or "").lower() or None
                    try:
                        size = int(fdesc.get("fileSize") or 0) or None
                    except Exception:  # noqa: BLE001
                        size = None
                    target.parent.mkdir(parents=True, exist_ok=True)
                    ok = False
                    if target.exists() and target.stat().st_size > 0:
                        if sha1 and engine.sha1_file(target) == sha1:
                            ok = True
                        elif sha512 and _sha512_file(target) == sha512:
                            ok = True
                        elif not sha1 and not sha512 and size and target.stat().st_size == size:
                            ok = True
                    last_err = None
                    if not ok:
                        for u in urls:
                            try:
                                if sha512 and not sha1:
                                    engine.download_file(u, target, None, size, progress=prog,
                                                         timeout=180, sha512=sha512)
                                else:
                                    engine.download_file(u, target, sha1, size, progress=prog, timeout=180)
                                    if sha512 and _sha512_file(target) != sha512:
                                        try:
                                            target.unlink()
                                        except OSError:
                                            pass
                                        raise IOError("sha512 uyuşmazlığı")
                                ok = True
                                break
                            except engine.Cancelled:
                                raise
                            except Exception as e:  # noqa: BLE001
                                last_err = e
                    if not ok:
                        skipped += 1
                        job.log("İndirilemedi, atlandı: %s (%s)" % (relp, last_err))
                        prog.file_done()
                        continue
                    done += 1
                    prog.file_done()
                    job.log("Kuruldu: %s" % relp)
                    if len(relp.parts) == 2:
                        top = relp.parts[0].lower()
                        ctype = {"mods": "mod", "resourcepacks": "resourcepack",
                                 "shaderpacks": "shader"}.get(top)
                        if ctype:
                            metas.setdefault(ctype, {})[relp.name] = {
                                "name": Path(relp.name).stem,
                                "description": "Mod paketinden kuruldu: %s" % pack_name,
                                "author": pack_name,
                                "source": "modpack",
                                "installed_at": time.time(),
                            }
                for ctype, m in metas.items():
                    meta = mods.load_content_meta(dest_dir, ctype)
                    meta.update(m)
                    mods.save_content_meta(dest_dir, ctype, meta)
                    mods.list_content(dest_dir, ctype)
                with self._config_lock:
                    self.config["selected_instance"] = new_id
                    self.save_config()
                job.result = {"instance_id": new_id, "pack": pack_name, "type": "modpack",
                              "files": done, "skipped": skipped, "installed": ["%d dosya" % done]}
                job.message = "Mod paketi kuruldu: %s" % pack_name
                job.log("Mod paketi kuruldu: %s (%d dosya%s)" % (
                    pack_name, done, ", %d atlandı" % skipped if skipped else ""))
                job.finish("done", "Mod paketi kuruldu: %s" % pack_name)
        except engine.Cancelled:
            job.finish("cancelled", "İptal edildi")
        except Exception as e:  # noqa: BLE001
            job.error = str(e)
            job.log("HATA: %s" % e)
            job.finish("error", "Mod paketi kurulamadı")
        finally:
            if local_path:
                try:
                    Path(local_path).unlink()
                except OSError:
                    pass

    # ------------------------------------------------------ yerel içerik yükleme
    def _server_content_context(self, server_id, ptype):
        """Yerel sunucu hedefli içerik bağlamı: (kök klasör, MC sürümü, yükleyici, ctx)."""
        srv = self._require_server(server_id)
        if srv.get("kind") != "local":
            raise ApiError("İçerik yalnızca yerel sunuculara kurulabilir.")
        software = srv.get("software") or "vanilla"
        mc = srv.get("version") or ""
        if ptype == "plugin":
            if software != "paper":
                raise ApiError("Bu sunucu yazılımı eklenti desteklemiyor. Eklentiler için sunucuyu Paper olarak ayarla.")
            return self.server_dir(server_id), mc, "paper", {"server_id": server_id}
        if ptype == "mod":
            if software not in SERVER_MOD_SOFTWARES:
                raise ApiError("Bu sunucu yazılımı mod desteklemiyor. Sunucu modları için sunucuyu Fabric veya Forge olarak ayarla.")
            return self.server_dir(server_id), mc, software, {"server_id": server_id}
        if ptype == "datapack":
            # Veri paketleri sunucunun dünyasına (level-name/datapacks) kurulur.
            return self.server_dir(server_id) / self._server_level_name(server_id), mc, "datapack", {"server_id": server_id}
        raise ApiError("Bu içerik türü sunuculara kurulamaz.")

    def content_context(self, inst_id=None, server_id=None, ptype="mod"):
        ptype = str(ptype or "mod")
        if ptype not in mods.PROJECT_TYPES:
            raise ApiError("Geçersiz içerik türü.")
        if server_id:
            return self._server_content_context(server_id, ptype)
        if ptype == "plugin":
            raise ApiError("Eklentiler için bir sunucu seç.")
        inst = self._require_inst(inst_id)
        return self.core.instance_dir(inst_id), inst["version"], inst.get("loader") or "vanilla", {"instance_id": inst_id}

    def content_list(self, inst_id=None, server_id=None, ptype="mod"):
        ptype = str(ptype or "mod")
        root, mc, loader, ctx = self.content_context(inst_id, server_id, ptype)
        items = mods.list_content(root, ptype)
        srv = self._require_server(ctx["server_id"]) if "server_id" in ctx else None
        if srv is not None:
            software = srv.get("software") or "vanilla"
            if ptype == "plugin":
                loader_label = SERVER_SOFTWARE_LABELS.get(loader, loader)
            elif ptype == "datapack":
                loader_label = SERVER_SOFTWARE_LABELS.get(software, software)
            else:
                loader_label = engine.LOADER_LABELS.get(loader, loader)
        else:
            loader_label = engine.LOADER_LABELS.get(loader, loader)
        out = {
            "type": ptype,
            "type_label": mods.TYPE_LABELS.get(ptype, ptype),
            "items": items,
            "version": mc,
            "loader": loader,
            "loader_label": loader_label,
            "url_path": mods.TYPE_URL_PATH.get(ptype, "mod"),
            "directory": str(root / mods.CONTENT_SPEC[ptype]["dir"]),
        }
        out.update(ctx)
        if ptype == "mod":
            out.update({
                "supports_mods": loader in mods.MODRINTH_LOADER,
                "mods": items,
                "mods_dir": str(root / "mods"),
            })
            if srv is None:
                out.update({"instance_id": inst_id})
        elif ptype == "plugin":
            out.update({"supports_plugin": bool(srv and (srv.get("software") or "vanilla") == "paper")})
        if srv is not None:
            software = srv.get("software") or "vanilla"
            out.update({
                "supports_mods": software in SERVER_MOD_SOFTWARES,
                "supports_plugin": software == "paper",
                "supports_plugins": software == "paper",
                "server_name": srv.get("name") or "",
                "server_software": software,
                "server_software_label": SERVER_SOFTWARE_LABELS.get(software, software),
                "running": self._server_running(ctx["server_id"]),
            })
            if ptype == "datapack":
                out["world"] = self._server_level_name(ctx["server_id"])
        return out

    def import_content_file(self, inst_id=None, server_id=None, ptype="mod", filename="", tmp_path=None):
        """Yüklenen yerel dosyayı içerik klasörüne taşır (modpack için kurulum işi başlatır)."""
        ptype = str(ptype or "mod")
        if ptype not in mods.PROJECT_TYPES:
            raise ApiError("Geçersiz içerik türü.")
        if ptype == "modpack":
            inst = self._require_inst(inst_id) if inst_id else self.current_instance()
            if not inst:
                raise ApiError("Önce bir örnek oluştur.")
            job = self.start_modpack_install(inst["id"], None, None, local_path=tmp_path, local_name=filename)
            return {"ok": True, "job_id": job.id, "type": ptype}
        root, mc, loader, ctx = self.content_context(inst_id, server_id, ptype)
        if ptype == "mod":
            try:
                mods._check_loader("mod", loader)
            except mods.ModError as e:
                raise ApiError(str(e))
        if ptype == "plugin":
            if loader != "paper":
                raise ApiError("Bu sunucu yazılımı eklenti desteklemiyor. Eklentiler için sunucuyu Paper olarak ayarla.")
        safe = mods.sanitize_upload_name(filename, ptype)
        enabled, _disabled = mods.content_dirs(root, ptype)
        dest = enabled / safe
        try:
            os.replace(str(tmp_path), str(dest))
        except OSError:
            shutil.move(str(tmp_path), str(dest))
        meta = mods.load_content_meta(root, ptype)
        meta[safe] = {
            "name": Path(safe).stem,
            "description": "Yerel dosyadan yüklendi.",
            "author": "Yerel dosya",
            "source": "local",
            "installed_at": time.time(),
        }
        mods.save_content_meta(root, ptype, meta)
        res = {"ok": True, "type": ptype, "filename": safe, "name": Path(safe).stem}
        res.update(ctx)
        sid = ctx.get("server_id")
        if sid and self._server_running(sid):
            res["restart_required"] = True
        return res

    # ------------------------------------------------------------- ekran görüntüleri
    def save_screenshot_upload(self, inst_id, filename, raw):
        self._require_inst(inst_id)
        if not raw or len(raw) < 8:
            raise ApiError("Boş görüntü.")
        if len(raw) > 60 * 1024 * 1024:
            raise ApiError("Görüntü çok büyük (en fazla 60 MB).", 413)
        if raw[:8] == b"\x89PNG\r\n\x1a\n":
            ext = ".png"
        elif raw[:3] == b"\xff\xd8\xff":
            ext = ".jpg"
        else:
            raise ApiError("Yalnızca PNG veya JPEG görüntüler eklenebilir.")
        folder = self.core.instance_dir(inst_id) / "screenshots"
        folder.mkdir(parents=True, exist_ok=True)
        stamp = time.strftime("%Y-%m-%d_%H.%M.%S")
        base = "yapistirilan-" + stamp
        if filename:
            stem = re.sub(r"[^A-Za-z0-9._\- ]+", "_", Path(str(filename)).stem)[:50].strip(" ._")
            if stem:
                base = stem + "-" + time.strftime("%Y%m%d-%H%M%S")
        name = base + ext
        n = 1
        while (folder / name).exists():
            n += 1
            name = "%s-%d%s" % (base, n, ext)
        try:
            (folder / name).write_bytes(raw)
        except OSError as e:
            raise ApiError("Görüntü kaydedilemedi: %s" % e)
        return {"ok": True, "name": name, "screenshots": self.list_screenshots(inst_id)}

    def remove_screenshot(self, inst_id, name):
        target = self.screenshot_path(inst_id, name)
        try:
            target.unlink()
        except OSError as e:
            raise ApiError("Görüntü silinemedi: %s" % e)
        return {"ok": True, "screenshots": self.list_screenshots(inst_id)}

    # ------------------------------------------------------------------ skinler
    def skin_nick(self):
        nick = str(self.config.get("nick") or "Oyuncu")
        nick = re.sub(r'[\\/:*?"<>|\x00-\x1f]+', "_", nick).strip(" .") or "Oyuncu"
        return nick

    def skin_file(self, nick=None):
        nick = nick or self.skin_nick()
        return self.core.game_dir / "skins" / (nick + ".png")

    def skin_info(self):
        nick = self.skin_nick()
        p = self.skin_file(nick)
        exists = p.exists() and p.stat().st_size > 0
        mtime = p.stat().st_mtime if exists else 0
        return {"exists": exists, "nick": nick, "mtime": mtime,
                "url": ("/api/skin?t=%d" % int(mtime * 1000)) if exists else ""}

    def validate_skin_png(self, raw):
        if not raw or len(raw) < 33 or raw[:8] != b"\x89PNG\r\n\x1a\n":
            raise ApiError("Geçerli bir PNG dosyası seç.")
        if raw[12:16] != b"IHDR":
            raise ApiError("Geçersiz PNG dosyası.")
        w = int.from_bytes(raw[16:20], "big")
        h = int.from_bytes(raw[20:24], "big")
        if w < 64 or h < 32 or w > 1024 or h > 1024 or w % 64 != 0 or not (h == w or h * 2 == w):
            raise ApiError("Skin boyutu 64×64 (veya 64×32) olmalı. HD skinlerde 128×128, 256×256 gibi tam katları da kabul edilir.")
        if len(raw) > 2 * 1024 * 1024:
            raise ApiError("Skin dosyası çok büyük (en fazla 2 MB).")
        return w, h

    def save_skin_upload(self, raw):
        self.validate_skin_png(raw)
        nick = self.skin_nick()
        folder = self.core.game_dir / "skins"
        folder.mkdir(parents=True, exist_ok=True)
        dest = folder / (nick + ".png")
        tmp = folder / (nick + ".png.tmp")
        try:
            tmp.write_bytes(raw)
            os.replace(tmp, dest)
        except OSError as e:
            raise ApiError("Skin kaydedilemedi: %s" % e)
        applied = self.apply_skin_local()
        # CustomSkinLoader'ı modlu örneklere arka planda kurmayı dene
        threading.Thread(target=self._csl_background, daemon=True).start()
        return {"ok": True, "skin": self.skin_info(), "applied": applied}

    def remove_skin(self):
        nick = self.skin_nick()
        p = self.skin_file(nick)
        if p.exists():
            try:
                p.unlink()
            except OSError:
                pass
        with self._config_lock:
            insts = [dict(i) for i in self.config.get("instances", [])]
        for inst in insts:
            lp = self.core.instance_dir(inst["id"]) / "CustomSkinLoader" / "LocalSkin" / "skins" / (nick + ".png")
            if lp.exists():
                try:
                    lp.unlink()
                except OSError:
                    pass
        return {"ok": True, "skin": self.skin_info()}

    def apply_skin_local(self):
        """Kayıtlı skini tüm örneklerin CustomSkinLoader/LocalSkin klasörüne kopyalar."""
        nick = self.skin_nick()
        src = self.skin_file(nick)
        result = {"copied": [], "modded": []}
        if not src.exists():
            return result
        with self._config_lock:
            insts = [dict(i) for i in self.config.get("instances", [])]
        for inst in insts:
            idir = self.core.instance_dir(inst["id"])
            local = idir / "CustomSkinLoader" / "LocalSkin" / "skins"
            try:
                local.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(src, local / (nick + ".png"))
                result["copied"].append(inst["id"])
                if (inst.get("loader") or "vanilla") in mods.MODRINTH_LOADER:
                    result["modded"].append(inst["id"])
            except OSError:
                pass
        return result

    def _migrate_skin_nick(self, old_nick, new_nick):
        """Oyuncu adı değişince kayıtlı skini yeni ada taşır ve örneklerdeki kopyalarını günceller."""
        if not old_nick or not new_nick or old_nick == new_nick:
            return
        old = self.skin_file(old_nick)
        new = self.skin_file(new_nick)
        if not old.exists() or new.exists():
            return
        try:
            os.replace(old, new)
        except OSError:
            return
        with self._config_lock:
            insts = [dict(i) for i in self.config.get("instances", [])]
        for inst in insts:
            local = self.core.instance_dir(inst["id"]) / "CustomSkinLoader" / "LocalSkin" / "skins"
            try:
                local.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(new, local / (new_nick + ".png"))
                oldp = local / (old_nick + ".png")
                if oldp.exists():
                    oldp.unlink()
            except OSError:
                pass

    def _csl_background(self):
        with self._config_lock:
            insts = [dict(i) for i in self.config.get("instances", [])]
        for inst in insts:
            if (inst.get("loader") or "vanilla") not in mods.MODRINTH_LOADER:
                continue
            self._csl_fail.discard(inst.get("id"))
            self._ensure_csl(inst)

    def _ensure_csl(self, inst, log=None):
        """Modlu örnekte CustomSkinLoader modunu kurar (varsa atlar)."""
        loader = inst.get("loader") or "vanilla"
        if loader not in mods.MODRINTH_LOADER:
            return False
        iid = inst.get("id")
        idir = self.core.instance_dir(iid)
        meta = mods.load_content_meta(idir, "mod")
        for fn, m in meta.items():
            if m.get("project_id") == "idMHQ4n2" or fn.lower().startswith("customskinloader"):
                if (idir / "mods" / fn).exists() or (idir / "mods-disabled" / fn).exists():
                    return True
        if iid in self._csl_fail:
            return False
        try:
            plan = mods.resolve_plan("idMHQ4n2", None, inst["version"], loader, log=log, ptype="mod")
            if not plan:
                self._csl_fail.add(iid)
                return False
            self._install_plan(_NullJob(log), _NullProg(), idir, "mod", plan, "idMHQ4n2")
            if log:
                log("CustomSkinLoader kuruldu (Minecraft %s)." % inst["version"])
            return True
        except Exception as e:  # noqa: BLE001
            self._csl_fail.add(iid)
            if log:
                log("CustomSkinLoader kurulamadı (çevrimdışı olabilir): %s" % e)
            return False

    def _prepare_skin_for_launch(self, inst, log=None):
        if not self.config.get("skin_auto", True):
            return
        nick = self.skin_nick()
        src = self.skin_file(nick)
        if not src.exists():
            return
        loader = inst.get("loader") or "vanilla"
        if loader not in mods.MODRINTH_LOADER:
            return
        idir = self.core.instance_dir(inst["id"])
        local = idir / "CustomSkinLoader" / "LocalSkin" / "skins"
        try:
            local.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, local / (nick + ".png"))
        except OSError:
            pass
        if log:
            log("Özel skin hazırlanıyor: %s" % nick)
        self._ensure_csl(dict(inst), log=log)

    # ------------------------------------------------------------- sunucular
    def _server_level_name(self, server_id):
        """server.properties içindeki level-name (dünya klasörü) değerini döndürür."""
        name = "world"
        try:
            p = self.server_dir(server_id) / "server.properties"
            if p.exists():
                for line in p.read_text(encoding="utf-8", errors="replace").splitlines():
                    line = line.strip()
                    if not line or line.startswith("#") or "=" not in line:
                        continue
                    k, v = line.split("=", 1)
                    if k.strip() == "level-name":
                        v = v.strip()
                        v = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1), 16)), v)
                        name = v or "world"
                        break
        except OSError:
            pass
        name = name.replace("\\", "/").strip().strip("/")
        if not name or "/" in name or name in (".", "..") or len(name) > 64:
            return "world"
        return name

    def _count_dir_files(self, folder, pattern):
        try:
            if not folder.is_dir():
                return 0
            return sum(1 for f in folder.glob(pattern) if f.is_file())
        except OSError:
            return 0

    def _server_content_counts(self, server_id, software):
        sdir = self.server_dir(server_id)
        counts = {"mod": 0, "plugin": 0, "datapack": 0}
        if software in SERVER_MOD_SOFTWARES:
            counts["mod"] = self._count_dir_files(sdir / "mods", "*.jar")
        elif software == "paper":
            counts["plugin"] = self._count_dir_files(sdir / "plugins", "*.jar")
        world = sdir / self._server_level_name(server_id)
        counts["datapack"] = self._count_dir_files(world / "datapacks", "*.zip")
        return counts

    def server_dir(self, server_id):
        return self.core.game_dir / "servers" / str(server_id)

    def _find_server(self, server_id, with_lock=True):
        with self._config_lock:
            for s in self.config.get("servers", []):
                if s.get("id") == server_id:
                    return s
        return None

    def _require_server(self, server_id):
        srv = self._find_server(server_id)
        if not srv:
            raise ApiError("Sunucu bulunamadı.", 404)
        return srv

    def _server_running(self, server_id):
        with self.server_lock:
            info = self.server_procs.get(server_id)
            if not info:
                return False
            proc = info.get("proc")
            return bool(proc is not None and proc.poll() is None)

    def _server_status(self, server_id):
        with self.server_lock:
            info = self.server_procs.get(server_id)
            if not info:
                return {"running": False, "state": "stopped"}
            proc = info.get("proc")
            state = info.get("state") or "stopped"
            if state == "starting" and proc is None:
                return {"running": False, "state": "starting"}
            if proc is not None and proc.poll() is None:
                return {
                    "running": True,
                    "state": "stopping" if info.get("stopping") else "running",
                    "pid": proc.pid,
                    "started_at": info.get("started"),
                    "uptime": int(max(0, time.time() - (info.get("started") or time.time()))),
                }
            out = {"running": False, "state": "stopped"}
            if info.get("exit_code") is not None:
                out["exit_code"] = info.get("exit_code")
            if info.get("last_log"):
                out["last_log"] = info.get("last_log")
            return out

    def _server_entry_view(self, s):
        out = dict(s)
        kind = s.get("kind") or "remote"
        if kind == "local":
            port = int(s.get("port") or 25565)
            out["kind"] = "local"
            out["local"] = True
            out["address"] = "127.0.0.1:%d" % port
            out["software_label"] = SERVER_SOFTWARE_LABELS.get(s.get("software") or "vanilla", s.get("software"))
            software = s.get("software") or "vanilla"
            out["plugin_capable"] = software == "paper"
            out["supports_plugins"] = software == "paper"
            out["supports_mods"] = software in SERVER_MOD_SOFTWARES
            out["level_name"] = self._server_level_name(s["id"])
            out["content_counts"] = self._server_content_counts(s["id"], software)
            out["directory"] = str(self.server_dir(s["id"]))
            out.update(self._server_status(s["id"]))
        else:
            out["kind"] = "remote"
            out["local"] = False
            out["running"] = False
            out["state"] = "remote"
            out["address"] = s.get("address") or ""
        return out

    def servers_view(self):
        with self._config_lock:
            srvs = [dict(s) for s in self.config.get("servers", [])]
        return [self._server_entry_view(s) for s in srvs]

    def ping_server(self, server_id, force=False):
        """Sunucuya Minecraft Server List Ping atar; kısa süreliğine önbelleğe alır."""
        srv = self._require_server(server_id)
        kind = srv.get("kind") or "remote"
        if kind == "local":
            state = self._server_status(server_id).get("state")
            if state != "running":
                self.server_pings.pop(server_id, None)
                return {"online": False, "skipped": True, "state": state or "stopped"}
            host, port = "127.0.0.1", int(srv.get("port") or 25565)
        else:
            host, port = parse_server_address(srv.get("address"))
        cache_key = "%s:%d" % (host, port)
        now = time.time()
        cached = self.server_pings.get(server_id)
        if (not force and cached and cached.get("_addr") == cache_key
                and cached.get("_at", 0) > now - 12):
            return {k: v for k, v in cached.items() if not k.startswith("_")}
        result = mc_server_ping(host, port, timeout=2.5)
        result["address"] = cache_key if port != 25565 else host
        stored = dict(result)
        stored["_at"] = now
        stored["_addr"] = cache_key
        self.server_pings[server_id] = stored
        return result

    def add_remote_server(self, name, address):
        name = str(name or "").strip()[:30]
        address = str(address or "").strip()[:120]
        if not address or " " in address:
            raise ApiError("Geçerli bir sunucu adresi gir (ör. play.sunucu.com).")
        with self._config_lock:
            srv = {"id": secrets.token_hex(3), "name": name or address, "address": address, "kind": "remote"}
            self.config.setdefault("servers", []).append(srv)
            self.save_config()
        return self._server_entry_view(srv)

    def _clean_server_fields(self, body, existing=None):
        ex = existing or {}

        def pick(key, default):
            return body[key] if key in body else ex.get(key, default)

        name = str(pick("name", "") or "").strip()[:30] or "Yerel Sunucu"
        software = str(pick("software", "vanilla") or "vanilla").strip().lower()
        if software not in SERVER_SOFTWARE_LABELS:
            raise ApiError("Geçersiz sunucu yazılımı.")
        version = str(pick("version", "") or "").strip()
        if not version or not re.match(r"^[A-Za-z0-9._\-]{1,40}$", version):
            raise ApiError("Geçerli bir Minecraft sürümü gir (ör. 1.21.1).")
        if software == "fabric" and not _fabric_supports_mc(version):
            raise ApiError("Fabric, Minecraft %s sürümünü desteklemiyor (Fabric resmi olarak Minecraft 1.14 ve sonrası için yayınlanır). Bu sürümde modlu sunucu için Forge'u seç." % version)
        try:
            port = int(pick("port", 25565))
        except Exception:  # noqa: BLE001
            raise ApiError("Geçersiz port.")
        if port < 1024 or port > 65535:
            raise ApiError("Port 1024–65535 arasında olmalı (varsayılan 25565).")
        ram = str(pick("ram", "2G") or "2G").upper()
        if not re.match(r"^\d{1,3}[GM]$", ram):
            raise ApiError("Geçersiz RAM değeri.")
        motd = str(pick("motd", "RuzgarMC Yerel Sunucu") or "RuzgarMC Yerel Sunucu").strip()[:59] or "RuzgarMC Yerel Sunucu"
        motd = motd.replace("\r", " ").replace("\n", " ")
        try:
            max_players = int(pick("max_players", 20))
        except Exception:  # noqa: BLE001
            raise ApiError("Geçersiz oyuncu sayısı.")
        if max_players < 1 or max_players > 200:
            raise ApiError("Oyuncu sayısı 1–200 arasında olmalı.")
        gamemode = str(pick("gamemode", "survival") or "survival").strip().lower()
        if gamemode not in ("survival", "creative", "adventure", "spectator"):
            raise ApiError("Geçersiz oyun modu.")
        difficulty = str(pick("difficulty", "normal") or "normal").strip().lower()
        if difficulty not in ("peaceful", "easy", "normal", "hard"):
            raise ApiError("Geçersiz zorluk.")
        online_mode = bool(pick("online_mode", False))
        whitelist = bool(pick("whitelist", False))
        return {
            "name": name, "software": software, "version": version, "port": port,
            "ram": ram, "motd": motd, "max_players": max_players, "gamemode": gamemode,
            "difficulty": difficulty, "online_mode": online_mode, "whitelist": whitelist,
        }

    def _check_port_conflict(self, port, own_id=None):
        with self._config_lock:
            for s in self.config.get("servers", []):
                if s.get("kind") == "local" and s.get("id") != own_id and int(s.get("port") or 25565) == port:
                    raise ApiError("Bu port (%d) başka bir yerel sunucu tarafından kullanılıyor: %s" % (port, s.get("name")))

    def add_local_server(self, body):
        if not isinstance(body, dict):
            raise ApiError("Geçersiz sunucu verisi.")
        if not body.get("eula"):
            raise ApiError("Devam etmek için Minecraft EULA'sını kabul etmelisin (minecraft.net/eula).")
        fields = self._clean_server_fields(body)
        self._check_port_conflict(fields["port"])
        srv = {"id": secrets.token_hex(3), "kind": "local", "eula": True}
        srv.update(fields)
        srv["address"] = "127.0.0.1:%d" % fields["port"]
        with self._config_lock:
            self.config.setdefault("servers", []).append(srv)
            self.save_config()
        try:
            self._write_server_properties(srv)
        except OSError:
            pass
        return self._server_entry_view(srv)

    def update_server(self, body):
        if not isinstance(body, dict):
            raise ApiError("Geçersiz sunucu verisi.")
        srv = self._require_server(body.get("id"))
        kind = srv.get("kind") or "remote"
        if kind == "remote":
            name = str(body.get("name", srv.get("name")) or "").strip()[:30]
            address = str(body.get("address", srv.get("address")) or "").strip()[:120]
            if not address or " " in address:
                raise ApiError("Geçerli bir sunucu adresi gir (ör. play.sunucu.com).")
            with self._config_lock:
                srv["name"] = name or address
                srv["address"] = address
                self.save_config()
            return self._server_entry_view(srv)
        fields = self._clean_server_fields(body, existing=srv)
        self._check_port_conflict(fields["port"], own_id=srv["id"])
        running = self._server_running(srv["id"]) or self._server_status(srv["id"]).get("state") == "starting"
        if running and (fields["software"] != (srv.get("software") or "vanilla") or fields["port"] != int(srv.get("port") or 25565)):
            raise ApiError("Sunucu çalışırken yazılım ve port değiştirilemez. Önce sunucuyu durdur.", 409)
        with self._config_lock:
            srv.update(fields)
            srv["address"] = "127.0.0.1:%d" % fields["port"]
            self.save_config()
        if self.server_dir(srv["id"]).exists():
            try:
                self._write_server_properties(srv)
            except OSError:
                pass
        return self._server_entry_view(srv)

    def remove_server(self, server_id, delete_files=False):
        srv = self._require_server(server_id)
        if srv.get("kind") == "local":
            if self._server_status(server_id).get("state") in ("starting", "running", "stopping"):
                raise ApiError("Çalışan sunucu silinemez. Önce sunucuyu durdur.", 409)
        with self._config_lock:
            srvs = self.config.get("servers", [])
            before = len(srvs)
            self.config["servers"] = [s for s in srvs if s.get("id") != server_id]
            self.save_config()
        if len(self.config["servers"]) == before:
            raise ApiError("Sunucu bulunamadı.", 404)
        if delete_files and srv.get("kind") == "local":
            target = self.server_dir(server_id)
            if target.exists():
                try:
                    shutil.rmtree(target, ignore_errors=True)
                except OSError:
                    pass
        self.server_logs.pop(server_id, None)
        self.server_procs.pop(server_id, None)
        return {"ok": True}

    def start_local_server(self, server_id):
        srv = self._require_server(server_id)
        if srv.get("kind") != "local":
            raise ApiError("Yalnızca yerel sunucular başlatılabilir.")
        state = self._server_status(server_id).get("state")
        if state in ("starting", "running", "stopping"):
            raise ApiError("Sunucu zaten çalışıyor veya başlatılıyor.", 409)
        job = self.new_job("server", "Sunucu başlatılıyor: %s" % (srv.get("name") or ""))
        job.server_id = server_id
        with self.server_lock:
            self.server_start_jobs[server_id] = job.id
            self.server_procs[server_id] = {"state": "starting", "proc": None, "started": time.time(),
                                            "stopping": False, "exit_code": None}
        threading.Thread(target=self._run_server_start, args=(job, server_id), daemon=True).start()
        return job

    def stop_local_server(self, server_id):
        srv = self._require_server(server_id)
        if srv.get("kind") != "local":
            raise ApiError("Yalnızca yerel sunucular durdurulabilir.")
        with self.server_lock:
            info = self.server_procs.get(server_id)
            proc = info.get("proc") if info else None
            starting = bool(info and info.get("state") == "starting" and proc is None)
        if starting:
            jid = self.server_start_jobs.get(server_id)
            if jid:
                try:
                    self.cancel_job(jid)
                except Exception:  # noqa: BLE001
                    pass
            return {"ok": True, "stopping": True}
        if proc is None or proc.poll() is not None:
            raise ApiError("Sunucu çalışmıyor.", 404)
        with self.server_lock:
            info["stopping"] = True

        def killer():
            try:
                if proc.stdin:
                    proc.stdin.write("stop\n")
                    proc.stdin.flush()
            except Exception:  # noqa: BLE001
                pass
            try:
                proc.wait(timeout=12)
            except Exception:  # noqa: BLE001
                try:
                    proc.terminate()
                    proc.wait(timeout=6)
                except Exception:  # noqa: BLE001
                    try:
                        proc.kill()
                    except Exception:  # noqa: BLE001
                        pass

        threading.Thread(target=killer, daemon=True).start()
        return {"ok": True, "stopping": True}

    def send_server_command(self, server_id, command):
        srv = self._require_server(server_id)
        if srv.get("kind") != "local":
            raise ApiError("Komutlar yalnızca yerel sunuculara gönderilebilir.")
        command = str(command or "").strip().replace("\r", " ").replace("\n", " ")
        if not command:
            raise ApiError("Komut boş olamaz.")
        if len(command) > 500:
            raise ApiError("Komut çok uzun.")
        with self.server_lock:
            info = self.server_procs.get(server_id)
            proc = info.get("proc") if info else None
        if not proc or proc.poll() is not None or not proc.stdin:
            raise ApiError("Sunucu çalışmıyor.", 409)
        try:
            proc.stdin.write(command + "\n")
            proc.stdin.flush()
        except Exception as e:  # noqa: BLE001
            raise ApiError("Komut gönderilemedi: %s" % e)
        buf = self.server_logs.setdefault(server_id, deque(maxlen=800))
        buf.append("> " + command)
        return {"ok": True}

    def _props_escape(self, value):
        s = str(value)
        out = []
        for ch in s:
            o = ord(ch)
            if ch in ("\\", "=", ":", "#", "!"):
                out.append("\\" + ch)
            elif o > 127:
                out.append("\\u%04x" % o)
            else:
                out.append(ch)
        return "".join(out)

    def _write_server_properties(self, srv):
        sdir = self.server_dir(srv["id"])
        sdir.mkdir(parents=True, exist_ok=True)
        p = sdir / "server.properties"
        props = {}
        if p.exists():
            try:
                for line in p.read_text(encoding="utf-8", errors="replace").splitlines():
                    if line.strip() and not line.lstrip().startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        props[k.strip()] = v.strip()
            except OSError:
                pass
        props.update({
            "motd": srv.get("motd") or "RuzgarMC Yerel Sunucu",
            "server-port": str(int(srv.get("port") or 25565)),
            "max-players": str(int(srv.get("max_players") or 20)),
            "gamemode": srv.get("gamemode") or "survival",
            "difficulty": srv.get("difficulty") or "normal",
            "online-mode": "true" if srv.get("online_mode") else "false",
            "white-list": "true" if srv.get("whitelist") else "false",
            "pvp": props.get("pvp", "true"),
            "level-name": props.get("level-name", "world"),
            "enable-command-block": props.get("enable-command-block", "true"),
            "spawn-protection": props.get("spawn-protection", "0"),
        })
        lines = ["# RuzgarMC tarafından oluşturuldu"]
        for k, v in props.items():
            lines.append("%s=%s" % (k, self._props_escape(v)))
        p.write_text("\n".join(lines) + "\n", encoding="utf-8")
        (sdir / "eula.txt").write_text(
            "# RuzgarMC yerel sunucu: Minecraft EULA kabul edildi (https://aka.ms/MinecraftEULA)\neula=true\n",
            encoding="utf-8")

    def server_log(self, server_id, lines=200):
        self._require_server(server_id)
        try:
            lines = max(10, min(1000, int(lines)))
        except Exception:  # noqa: BLE001
            lines = 200
        buf = list(self.server_logs.get(server_id) or [])
        if not buf:
            p = self.server_dir(server_id) / "logs" / "ruzgar-latest.log"
            if p.exists():
                try:
                    buf = p.read_text(encoding="utf-8", errors="replace").splitlines()
                except OSError:
                    buf = []
        return {"lines": buf[-lines:], "running": self._server_running(server_id),
                "state": self._server_status(server_id).get("state")}

    def _run_server_start(self, job, server_id):
        prog = JobProgress(job)
        logf = None
        sdir = self.server_dir(server_id)
        try:
            job.status = "running"
            job.started = time.time()
            srv = self._require_server(server_id)
            software = srv.get("software") or "vanilla"
            mc = srv["version"]
            port = int(srv.get("port") or 25565)
            workers = int(self.config.get("download_workers") or 8)
            sdir.mkdir(parents=True, exist_ok=True)
            (sdir / "logs").mkdir(parents=True, exist_ok=True)
            job.log("RuzgarMC %s | yerel sunucu: %s | Minecraft %s | %s" % (
                VERSION, srv.get("name"), mc, SERVER_SOFTWARE_LABELS.get(software, software)))
            job.message = "Sunucu sürümü kontrol ediliyor..."
            try:
                vjson = engine.resolve_version(self.core, mc, progress=prog)
            except Exception as e:  # noqa: BLE001
                raise RuntimeError("Minecraft %s sürümü bulunamadı: %s" % (mc, e))
            jver = vjson.get("javaVersion") or {}
            major = int(jver.get("majorVersion") or 8)
            component = jver.get("component") or engine.java_component_for_major(major)
            job.message = "Java %s kontrol ediliyor..." % major
            java, _jm = engine.ensure_java(self.core, component, major, progress=prog, log=job.log,
                                           config_java=self.config.get("java_path"), workers=min(workers, 6))
            forge_launch = None
            # Sunucu jar'ı
            if software == "vanilla":
                dl = (vjson.get("downloads") or {}).get("server") or {}
                if not dl.get("url"):
                    raise RuntimeError("Minecraft %s için vanilla sunucu paketi bulunamadı (çok eski sürümlerde sunucu ayrıca indirilir)." % mc)
                prog.add_files(1, int(dl.get("size") or 0))
                jar_name = "server.jar"
                job.message = "Vanilla sunucu indiriliyor..."
                job.log("İndiriliyor: Minecraft %s vanilla sunucu" % mc)
                engine.download_file(dl["url"], sdir / jar_name, dl.get("sha1"), dl.get("size") or None,
                                     progress=prog, timeout=240)
                prog.file_done()
            elif software == "paper":
                job.message = "Paper derlemesi aranıyor..."
                try:
                    builds = _http_json("https://fill.papermc.io/v3/projects/paper/versions/%s/builds" % mc)
                except HTTPError as e:
                    if e.code == 404:
                        raise RuntimeError("Paper, Minecraft %s sürümü için yayınlanmıyor. Ayarlardan sürümü değiştir veya Vanilla/Fabric/Forge seç." % mc)
                    raise RuntimeError("Paper API'sine ulaşılamadı: %s" % e)
                except Exception as e:  # noqa: BLE001
                    raise RuntimeError("Paper API'sine ulaşılamadı: %s" % e)
                if not builds:
                    raise RuntimeError("Paper %s için derleme bulunamadı. Ayarlardan farklı bir sürüm seç." % mc)
                def _bid(b):
                    try:
                        return int(b.get("id"))
                    except Exception:  # noqa: BLE001
                        return -1
                pool = [b for b in builds if str(b.get("channel") or "STABLE").upper() in ("STABLE", "DEFAULT")] or builds
                build = sorted(pool, key=_bid, reverse=True)[0]
                downloads = build.get("downloads") or {}
                dl = downloads.get("server:default") or next(iter(downloads.values()), None)
                if not dl or not dl.get("url"):
                    raise RuntimeError("Paper indirme bağlantısı bulunamadı.")
                prog.add_files(1, int(dl.get("size") or 0))
                jar_name = "server.jar"
                job.message = "Paper indiriliyor (build %s)..." % build.get("id")
                job.log("İndiriliyor: Paper %s build %s (%s)" % (mc, build.get("id"), dl.get("name")))
                engine.download_file(dl["url"], sdir / jar_name, dl.get("sha1"), dl.get("size") or None,
                                     progress=prog, timeout=300,
                                     sha256=(dl.get("checksums") or {}).get("sha256"))
                prog.file_done()
            elif software == "fabric":
                if not _fabric_supports_mc(mc):
                    raise RuntimeError("Fabric, Minecraft %s sürümünü desteklemiyor (Fabric resmi olarak Minecraft 1.14 ve sonrası için yayınlanır). Bu sürümde modlu sunucu için Forge'u seç." % mc)
                job.message = "Fabric yükleyici bilgileri alınıyor..."
                try:
                    loaders = _http_json("https://meta.fabricmc.net/v2/versions/loader/%s" % mc)
                except HTTPError as e:
                    if e.code in (400, 404):
                        raise RuntimeError("Fabric, Minecraft %s sürümünü desteklemiyor (Fabric resmi olarak Minecraft 1.14 ve sonrası için yayınlanır). Bu sürümde modlu sunucu için Forge'u seç." % mc)
                    raise RuntimeError("Fabric sürümleri alınamadı (%s): %s" % (mc, e))
                except Exception as e:  # noqa: BLE001
                    raise RuntimeError("Fabric sürümleri alınamadı (%s): %s" % (mc, e))
                if not loaders:
                    raise RuntimeError("Fabric, Minecraft %s sürümünü desteklemiyor. Bu sürümde modlu sunucu için Forge'u seç." % mc)
                loader_v = (loaders[0].get("loader") or {}).get("version")
                try:
                    insts = _http_json("https://meta.fabricmc.net/v2/versions/installer")
                except Exception as e:  # noqa: BLE001
                    raise RuntimeError("Fabric yükleyici sürümleri alınamadı: %s" % e)
                installer_v = next((x.get("version") for x in insts if x.get("stable")), None) or (
                    insts[0].get("version") if insts else None)
                if not loader_v or not installer_v:
                    raise RuntimeError("Fabric yükleyici sürümü bulunamadı.")
                dl = (vjson.get("downloads") or {}).get("server") or {}
                if not dl.get("url"):
                    raise RuntimeError("Minecraft %s için vanilla sunucu paketi bulunamadı." % mc)
                prog.add_files(2, int(dl.get("size") or 0))
                job.message = "Fabric sunucu dosyaları indiriliyor..."
                job.log("İndiriliyor: Minecraft %s server.jar" % mc)
                engine.download_file(dl["url"], sdir / "server.jar", dl.get("sha1"), dl.get("size") or None,
                                     progress=prog, timeout=240)
                prog.file_done()
                jar_name = "fabric-server-launch.jar"
                url = "https://meta.fabricmc.net/v2/versions/loader/%s/%s/%s/server/jar" % (mc, loader_v, installer_v)
                job.log("İndiriliyor: Fabric yükleyici %s (kurulum %s)" % (loader_v, installer_v))
                engine.download_file(url, sdir / jar_name, None, None, progress=prog, timeout=240)
                prog.file_done()
            elif software == "forge":
                job.message = "Forge sürümü aranıyor..."
                try:
                    fvers = engine.list_loader_versions("forge", mc)
                except Exception as e:  # noqa: BLE001
                    raise RuntimeError("Forge, Minecraft %s sürümü için bulunamadı (%s). Ayarlardan farklı bir sürüm seç veya Vanilla/Paper/Fabric kullan." % (mc, e))
                if not fvers:
                    raise RuntimeError("Forge, Minecraft %s sürümü için yayınlanmıyor. Ayarlardan farklı bir sürüm seç veya Vanilla/Paper/Fabric kullan." % mc)
                lv = next((v["version"] for v in fvers if v.get("stable")), fvers[0]["version"])
                forge_launch = _forge_server_launch_target(sdir, mc, lv)
                if forge_launch is None:
                    # Eski Forge yükleyicileri (1.12.2 ve öncesi) vanilla sunucu jar'ını kendi
                    # sabit launcher.mojang.com adresinden indirmeye çalışır; bu adres artık
                    # yanıt vermediği için jar'ı güncel Mojang adresinden indirip
                    # minecraft_server.<sürüm>.jar olarak hazırlıyoruz (yükleyici bulursa tekrar indirmez).
                    legacy_t = _mc_release_tuple(mc)
                    dl_srv = (vjson.get("downloads") or {}).get("server") or {}
                    if (legacy_t is None or legacy_t < (1, 13, 0)) and dl_srv.get("url"):
                        vanilla_dst = sdir / ("minecraft_server.%s.jar" % mc)
                        if not vanilla_dst.exists():
                            job.message = "Minecraft %s sunucu jar'ı hazırlanıyor..." % mc
                            job.log("İndiriliyor: Minecraft %s sunucu jar'ı (Forge yükleyicisi için)" % mc)
                            engine.download_file(dl_srv["url"], vanilla_dst, dl_srv.get("sha1"),
                                                 dl_srv.get("size") or None, progress=prog, timeout=240)
                            prog.file_done()
                    job.message = "Forge yükleyicisi indiriliyor (%s)..." % lv
                    url = "%s/net/minecraftforge/forge/%s-%s/forge-%s-%s-installer.jar" % (
                        engine.FORGE_MAVEN, mc, lv, mc, lv)
                    installer = self.core.cache_dir / "installers" / (
                        "forge-server-%s-%s-installer.jar" % (mc, lv))
                    installer.parent.mkdir(parents=True, exist_ok=True)
                    job.log("İndiriliyor: Forge %s yükleyicisi (Minecraft %s)" % (lv, mc))
                    try:
                        engine.download_file(url, installer, timeout=240)
                    except Exception as e:  # noqa: BLE001
                        raise RuntimeError("Forge yükleyicisi indirilemedi (%s): %s" % (lv, e))
                    job.message = "Forge sunucusu kuruluyor (%s)..." % lv
                    job.log("Forge %s sunucusu kuruluyor (Java %s)..." % (lv, _jm))
                    # Forge yükleyicisi kütüphaneleri tek tek indirir ve okuma zaman aşımında
                    # tüm kurulumu iptal eder; indirilenler korunduğu için birkaç kez denenir.
                    last_err = None
                    for attempt in range(1, 4):
                        try:
                            _run_forge_server_installer(java, installer, sdir, log=job.log, progress=prog,
                                                        label="Forge %s sunucusu yükleyicisi" % lv)
                            last_err = None
                            break
                        except RuntimeError as e:
                            last_err = e
                            if attempt < 3:
                                job.log("Forge yükleyicisi %d. denemede tamamlanamadı (geçici indirme zaman aşımı olabilir); %d. deneme..." % (attempt, attempt + 1))
                                job.message = "Forge kurulumu yeniden deneniyor (%d/3)..." % (attempt + 1)
                                time.sleep(2.0)
                    if last_err is not None:
                        raise last_err
                    forge_launch = _forge_server_launch_target(sdir, mc, lv)
                    if forge_launch is None:
                        raise RuntimeError("Forge sunucusu kurulumu tamamlanamadı (başlatma dosyası bulunamadı). Günlüğü kontrol et.")
                    job.log("Forge %s sunucusu hazır (%s)." % (lv, forge_launch[1]))
                else:
                    job.log("Kurulu Forge %s sunucusu bulundu; yükleyici atlanıyor." % lv)
                prog.check()
            else:
                raise RuntimeError("Bilinmeyen sunucu yazılımı.")
            prog.check()
            if not _port_free(port):
                raise RuntimeError("Port %d şu anda kullanımda. Sunucu ayarlarından farklı bir port seç." % port)
            self._write_server_properties(srv)
            ram = str(srv.get("ram") or "2G").upper()
            if software == "forge":
                mode, target = forge_launch
                if mode == "jar":
                    cmd = [java, "-Xms512M", "-Xmx" + ram, "-jar", target, "nogui"]
                else:
                    cmd = [java, "-Xms512M", "-Xmx" + ram, "@" + target, "nogui"]
            else:
                cmd = [java, "-Xms512M", "-Xmx" + ram, "-jar", jar_name, "nogui"]
            job.log("Komut: %s" % " ".join(('"%s"' % c if " " in c else c) for c in cmd))
            log_path = sdir / "logs" / "ruzgar-latest.log"
            try:
                logf = open(log_path, "w", encoding="utf-8", errors="replace")
            except OSError:
                logf = None
            kwargs = {}
            if engine.IS_WIN:
                kwargs["creationflags"] = 0x08000000
            job.message = "Sunucu başlatılıyor..."
            proc = subprocess.Popen(
                cmd, cwd=str(sdir), stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                stdin=subprocess.PIPE, text=True, encoding="utf-8", errors="replace",
                bufsize=1, **kwargs)
            buf = self.server_logs.setdefault(server_id, deque(maxlen=800))
            buf.clear()
            with self.server_lock:
                self.server_procs[server_id] = {"state": "running", "proc": proc, "started": time.time(),
                                                "stopping": False, "exit_code": None, "pid": proc.pid}

            def reader():
                try:
                    for line in proc.stdout:  # type: ignore[union-attr]
                        line = line.rstrip("\r\n")
                        if not line:
                            continue
                        buf.append(line)
                        try:
                            if logf:
                                logf.write(line + "\n")
                                logf.flush()
                        except Exception:  # noqa: BLE001
                            pass
                except Exception:  # noqa: BLE001
                    pass
                finally:
                    try:
                        if logf:
                            logf.close()
                    except Exception:  # noqa: BLE001
                        pass

            rt = threading.Thread(target=reader, daemon=True)
            rt.start()

            def watcher():
                try:
                    code = proc.wait()
                except Exception:  # noqa: BLE001
                    code = -1
                rt.join(timeout=2)
                with self.server_lock:
                    info = self.server_procs.get(server_id)
                    if info and info.get("proc") is proc:
                        info["proc"] = None
                        info["state"] = "stopped"
                        info["exit_code"] = code
                        info["stopping"] = False
                        try:
                            info["last_log"] = buf[-1] if buf else ""
                        except Exception:  # noqa: BLE001
                            info["last_log"] = ""
                self.server_start_jobs.pop(server_id, None)
                job.log("Sunucu kapandı (çıkış kodu %s)." % code)

            threading.Thread(target=watcher, daemon=True).start()
            job.result = {"server_id": server_id, "pid": proc.pid, "port": port,
                          "address": "127.0.0.1:%d" % port, "started": True}
            job.message = "Sunucu çalışıyor — 127.0.0.1:%d" % port
            job.log("Sunucu çalışıyor (PID %s) · 127.0.0.1:%d" % (proc.pid, port))
            job.finish("done", "Sunucu çalışıyor — 127.0.0.1:%d" % port)
        except engine.Cancelled:
            with self.server_lock:
                info = self.server_procs.get(server_id)
                if info and info.get("proc") is None:
                    info["state"] = "stopped"
            job.finish("cancelled", "İptal edildi")
        except Exception as e:  # noqa: BLE001
            with self.server_lock:
                info = self.server_procs.get(server_id)
                if info and info.get("proc") is None:
                    info["state"] = "stopped"
                    info["last_log"] = str(e)
            job.error = str(e)
            job.log("HATA: %s" % e)
            job.finish("error", "Sunucu başlatılamadı")
        finally:
            self.server_start_jobs.pop(server_id, None)
            try:
                if logf and not logf.closed and not self._server_running(server_id):
                    logf.close()
            except Exception:  # noqa: BLE001
                pass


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
            try:
                self._prepare_skin_for_launch(inst, log=job.log)
            except Exception as e:  # noqa: BLE001
                job.log("Skin hazırlanamadı: %s" % e)
            try:
                synced = mods.sync_datapacks(inst_dir)
                if synced:
                    job.log("Veri paketleri %d dünyaya eşitlendi." % synced)
            except Exception as e:  # noqa: BLE001
                job.log("Veri paketi eşitleme atlandı: %s" % e)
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
    def _update_repo(self):
        repo_url = (self.config.get("repo_url") or "").strip() or UPDATE_REPO_FALLBACK
        m = re.search(r"github\.com[/:]([^/]+)/([^/#?]+)", repo_url)
        if not m:
            return None, repo_url
        return "%s/%s" % (m.group(1), m.group(2).removesuffix(".git")), repo_url

    def update_check(self, force=False):
        now = time.time()
        cached = self._update_cache[1]
        if not force and cached and now - self._update_cache[0] < 600:
            return cached
        repo, repo_url = self._update_repo()
        if not repo:
            return {"configured": False, "current": VERSION, "update_available": False,
                    "website": UPDATE_WEBSITE,
                    "message": "GitHub deposu ayarlı değil. Ayarlar → Güncellemeler bölümünden depo adresini gir."}
        official = repo.lower() == UPDATE_OFFICIAL_REPO
        try:
            req = Request("https://api.github.com/repos/%s/releases/latest" % repo,
                          headers={"User-Agent": engine.USER_AGENT, "Accept": "application/vnd.github+json"})
            with urlopen(req, timeout=15) as r:
                data = json.load(r)
        except Exception as e:  # noqa: BLE001
            out = {"configured": True, "current": VERSION, "update_available": False,
                   "error": str(e), "url": repo_url.rstrip("/") + "/releases",
                   "website": UPDATE_WEBSITE if official else (repo_url.rstrip("/") + "/releases"),
                   "message": "Güncelleme kontrol edilemedi: %s" % e}
            self._update_cache = (now - 540, out)  # hataları kısa süre önbelleğe al
            return out

        tag = str(data.get("tag_name") or "").lstrip("v")
        html_url = data.get("html_url") or (repo_url.rstrip("/") + "/releases")

        def ver(v):
            nums = [int(x) for x in re.findall(r"\d+", v)[:3]]
            return tuple(nums + [0] * (3 - len(nums)))

        newer = bool(tag) and ver(tag) > ver(VERSION)
        assets = []
        for a in data.get("assets") or []:
            name = str(a.get("name") or "").strip()
            url = str(a.get("browser_download_url") or "").strip()
            if not name or not url:
                continue
            assets.append({
                "name": name,
                "size": int(a.get("size") or 0),
                "url": url,
                "content_type": a.get("content_type") or "",
            })

        def pick(pattern):
            for a in assets:
                if re.match(pattern, a["name"], re.I):
                    return a
            return None

        out = {
            "configured": True,
            "current": VERSION,
            "latest": tag or None,
            "update_available": newer,
            "url": html_url,
            "website": UPDATE_WEBSITE if official else html_url,
            "name": data.get("name") or tag,
            "notes": data.get("body") or "",
            "published_at": data.get("published_at"),
            "assets": assets,
            "installer": pick(r"^RuzgarMC-Setup-.*\.exe$"),
            "portable": pick(r"^RuzgarMC-Portable-.*\.zip$"),
            "can_auto_install": bool(engine.IS_WIN and pick(r"^RuzgarMC-Setup-.*\.exe$")),
            "message": ("Yeni sürüm mevcut: v%s" % tag) if newer else "Güncelsin! En son sürümü kullanıyorsun.",
        }
        self._update_cache = (now, out)
        return out

    def _run_update_download(self, job, asset):
        prog = JobProgress(job)
        updates = self.core.game_dir / "updates"
        updates.mkdir(parents=True, exist_ok=True)
        name = re.sub(r"[^A-Za-z0-9._-]+", "-", str(asset.get("name") or "")).strip(".-")
        name = name or "RuzgarMC-guncelleme"
        tmp = updates / (name + ".part")
        dest = updates / name
        total = int(asset.get("size") or 0)
        try:
            job.status = "running"
            job.started = time.time()
            job.message = "İndiriliyor: %s" % name
            job.log("Güncelleme indiriliyor: %s" % name)
            prog.add_files(1, total)
            req = Request(str(asset.get("url") or ""),
                          headers={"User-Agent": engine.USER_AGENT,
                                   "Accept": "application/octet-stream"})
            with urlopen(req, timeout=30) as r, open(tmp, "wb") as f:
                length = int(r.headers.get("Content-Length") or 0)
                if length and not total:
                    prog.add_files(0, length)
                while True:
                    prog.check()
                    chunk = r.read(128 * 1024)
                    if not chunk:
                        break
                    f.write(chunk)
                    prog.add_bytes(len(chunk))
            size = tmp.stat().st_size
            if total and size != total:
                raise RuntimeError("İndirilen dosya eksik görünüyor (%d / %d bayt)." % (size, total))
            tmp.replace(dest)
            job.result = {"path": str(dest), "name": name, "size": size,
                          "kind": "installer" if name.lower().endswith(".exe") else "portable",
                          "version": asset.get("version")}
            job.finish("done", "Güncelleme indirildi")
            job.log("Güncelleme indirildi: %s" % dest)
        except engine.Cancelled:
            job.finish("cancelled", "Güncelleme indirmesi iptal edildi")
        except Exception as e:  # noqa: BLE001
            job.error = str(e)
            job.log("HATA: %s" % e)
            job.finish("error", "Güncelleme indirilemedi")
        finally:
            try:
                if tmp.exists():
                    tmp.unlink()
            except OSError:
                pass

    def start_update_download(self, asset_name=None):
        info = self.update_check()
        if info.get("error"):
            raise ApiError("Güncelleme bilgisi alınamadı: %s" % info["error"], 502)
        asset = None
        if asset_name:
            asset = next((a for a in info.get("assets") or [] if a.get("name") == asset_name), None)
        if not asset:
            asset = info.get("installer") or info.get("portable")
        if not asset:
            raise ApiError("Bu sürüm için indirilebilir Windows paketi bulunamadı.")
        url = str(asset.get("url") or "")
        name = str(asset.get("name") or "")
        if not (url.startswith("https://github.com/") and "/releases/download/" in url):
            raise ApiError("Geçersiz güncelleme adresi.")
        if not re.match(r"^RuzgarMC-[A-Za-z0-9._-]+\.(exe|zip)$", name, re.I):
            raise ApiError("Geçersiz güncelleme dosyası.")
        job = self.new_job("update", "Güncelleme indiriliyor")
        threading.Thread(target=self._run_update_download,
                         args=(job, dict(asset, version=info.get("latest"))), daemon=True).start()
        return job

    def install_update(self, path=None):
        updates = (self.core.game_dir / "updates").resolve()
        target = None
        if path:
            try:
                p = Path(str(path)).expanduser().resolve()
                if updates == p.parent and p.suffix.lower() == ".exe" and p.name.lower().startswith("ruzgarmc-setup"):
                    target = p
            except OSError:
                target = None
        if target is None and updates.is_dir():
            cands = [p for p in updates.glob("RuzgarMC-Setup-*.exe") if p.is_file()]
            if cands:
                target = max(cands, key=lambda p: p.stat().st_mtime)
        if target is None or not target.is_file():
            raise ApiError("Güncelleme dosyası bulunamadı. Önce güncellemeyi indir.")
        if not engine.IS_WIN:
            u = self.update_check()
            try:
                webbrowser.open(u.get("url") or (UPDATE_REPO_FALLBACK + "/releases"))
            except Exception:  # noqa: BLE001
                pass
            return {"ok": False, "opened": True,
                    "message": "Otomatik kurulum yalnızca Windows'ta destekleniyor. Sürüm sayfası açıldı."}
        script = updates / "install_update.cmd"
        # RuzgarMC.exe (PyInstaller onefile: ust surec + alt surec) Edge arayuzunden ayri calisir;
        # kurulum baslamadan once kalinti surecleri sonlandir, kurulumu da zorla kapatmaya zorla.
        script.write_text(
            "@echo off\r\n"
            "ping -n 3 127.0.0.1 >nul\r\n"
            "taskkill /F /IM RuzgarMC.exe >nul 2>&1\r\n"
            'start "" "%s" /SILENT /CLOSEAPPLICATIONS /FORCECLOSEAPPLICATIONS /NORESTART\r\n' % str(target),
            encoding="utf-8")
        flags = 0
        if engine.IS_WIN:
            flags = 0x00000008 | 0x00000200  # DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
        try:
            subprocess.Popen(["cmd.exe", "/c", str(script)], cwd=str(updates),
                             creationflags=flags, close_fds=True)
        except OSError as e:
            raise ApiError("Kurulum başlatılamadı: %s" % e, 500)
        if self.quit_callback:
            threading.Timer(1.5, self.quit_callback).start()
        return {"ok": True, "installer": target.name, "quitting": True,
                "message": "Kurulum başlatılıyor; RuzgarMC kapanacak."}

    def open_update_page(self, target="releases"):
        u = self.update_check()
        if str(target or "").lower() == "website":
            url = u.get("website") or u.get("url") or (UPDATE_REPO_FALLBACK + "/releases")
        else:
            url = u.get("url") or (UPDATE_REPO_FALLBACK + "/releases")
        try:
            webbrowser.open(url)
        except Exception as e:  # noqa: BLE001
            raise ApiError("Sürüm sayfası açılamadı: %s" % e, 500)
        return {"ok": True, "url": url, "target": "website" if str(target or "").lower() == "website" else "releases"}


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

    def _content_ctx(self, app, ptype, inst_id, server_id):
        """Arama/ayrıntı için (yükleyici, minecraft sürümü) döndürür."""
        if server_id:
            srv = app._require_server(server_id)
            if srv.get("kind") != "local":
                raise ApiError("İçerik yalnızca yerel sunuculara kurulabilir.")
            software = srv.get("software") or "vanilla"
            mc = srv.get("version") or ""
            if ptype == "plugin":
                if software != "paper":
                    raise ApiError("Bu sunucu yazılımı eklenti desteklemiyor. Eklentiler için sunucuyu Paper olarak ayarla.")
                return "paper", mc
            if ptype == "mod":
                if software not in SERVER_MOD_SOFTWARES:
                    raise ApiError("Bu sunucu yazılımı mod desteklemiyor. Sunucu modları için sunucuyu Fabric veya Forge olarak ayarla.")
                return software, mc
            if ptype == "datapack":
                return "datapack", mc
            raise ApiError("Bu içerik türü sunuculara kurulamaz.")
        if ptype == "plugin":
            raise ApiError("Eklentiler için bir sunucu seç.")
        inst = app._require_inst(inst_id)
        loader = inst.get("loader") or "vanilla"
        mc = inst.get("version") or ""
        if ptype == "mod" and loader not in mods.MODRINTH_LOADER:
            raise ApiError("Bu örnek Vanilla; mod kurmak için Fabric veya Forge örneği oluştur.")
        if ptype == "modpack":
            return "", mc
        return loader, mc

    def _raw_body(self, limit, label="dosya"):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0:
            raise ApiError("Boş dosya gönderildi.")
        if length > limit:
            raise ApiError("Dosya çok büyük (en fazla %d MB)." % (limit // (1024 * 1024)), 413)
        data = self.rfile.read(length)
        if len(data) != length:
            raise ApiError("Dosya yüklemesi yarıda kesildi.")
        return data

    def _receive_to_temp(self, limit, prefix):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0:
            raise ApiError("Boş dosya gönderildi.")
        if length > limit:
            raise ApiError("Dosya çok büyük (en fazla %d MB)." % (limit // (1024 * 1024)), 413)
        updir = self.app.core.cache_dir / "uploads"
        updir.mkdir(parents=True, exist_ok=True)
        tmp = updir / (prefix + "-" + secrets.token_hex(6) + ".part")
        head = b""
        remaining = length
        try:
            with open(tmp, "wb") as f:
                while remaining > 0:
                    chunk = self.rfile.read(min(1024 * 1024, remaining))
                    if not chunk:
                        break
                    if len(head) < 8:
                        head += chunk[:8 - len(head)]
                    f.write(chunk)
                    remaining -= len(chunk)
        except Exception:
            try:
                tmp.unlink()
            except OSError:
                pass
            raise
        if remaining > 0:
            try:
                tmp.unlink()
            except OSError:
                pass
            raise ApiError("Dosya yüklemesi yarıda kesildi.")
        return tmp, length, head

    def _handle_raw_post(self, path):
        app = self.app
        q = self._q
        if path == "/api/skin/upload":
            raw = self._raw_body(2 * 1024 * 1024, "skin")
            self._json(app.save_skin_upload(raw))
            return
        if path == "/api/screenshots/upload":
            raw = self._raw_body(60 * 1024 * 1024, "screenshot")
            self._json(app.save_screenshot_upload(q("instance"), q("filename"), raw))
            return
        if path == "/api/content/upload":
            ptype = q("type", "mod") or "mod"
            if ptype not in mods.PROJECT_TYPES:
                raise ApiError("Geçersiz içerik türü.")
            limit = UPLOAD_LIMITS.get(ptype, 500 * 1024 * 1024)
            tmp, length, head = self._receive_to_temp(limit, "upload-" + ptype)
            try:
                if head[:4] != b"PK\x03\x04":
                    if ptype in ("mod", "plugin"):
                        raise ApiError("Bu dosya geçerli bir .jar (zip) dosyası değil.")
                    raise ApiError("Bu dosya geçerli bir .zip dosyası değil.")
                if ptype == "modpack":
                    try:
                        with zipfile.ZipFile(tmp) as zf:
                            names = set(zf.namelist())
                    except Exception:  # noqa: BLE001
                        raise ApiError("Bu dosya geçerli bir .mrpack (zip) dosyası değil.")
                    if "modrinth.index.json" not in names:
                        raise ApiError("Bu dosya geçerli bir Modrinth mod paketi değil (modrinth.index.json yok).")
                res = app.import_content_file(q("instance") or None, q("server") or None, ptype,
                                              q("filename"), str(tmp))
            except Exception:
                try:
                    tmp.unlink()
                except OSError:
                    pass
                raise
            self._json(res)
            return
        raise ApiError("Bulunamadı", 404)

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
            self._json({
                "version": VERSION,
                "auth": app.auth_status(),
                "config": app._public_config(),
                "instances": insts,
                "servers": app.servers_view(),
                "latest": latest,
                "version_count": version_count,
                "system": app.system_info(),
                "loader_labels": engine.LOADER_LABELS,
                "ram_values": list(RAM_VALUES),
                "themes": list(THEMES),
                "start_views": list(START_VIEWS),
                "storage": app.storage_info(),
                "skin": app.skin_info(),
                "content_types": list(mods.PROJECT_TYPES),
                "type_labels": dict(mods.TYPE_LABELS),
                "server_software": dict(SERVER_SOFTWARE_LABELS),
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
            self._json(app.content_list(q("instance"), None, "mod"))
            return
        if path == "/api/content":
            ptype = q("type", "mod") or "mod"
            if ptype not in mods.PROJECT_TYPES:
                raise ApiError("Geçersiz içerik türü.")
            self._json(app.content_list(q("instance") or None, q("server") or None, ptype))
            return
        if path in ("/api/content/search", "/api/mods/search"):
            try:
                ptype = (q("type", "mod") or "mod") if path == "/api/content/search" else "mod"
                if ptype not in mods.PROJECT_TYPES:
                    raise ApiError("Geçersiz içerik türü.")
                loader, mc = self._content_ctx(app, ptype, q("instance") or None, q("server") or None)
                res = mods.search_content(
                    ptype, mc, loader, q("q"), int(q("limit", "24") or 24),
                    int(q("offset", "0") or 0), q("index", "relevance"))
            except ApiError:
                raise
            except mods.ModError as e:
                raise ApiError(str(e))
            except Exception as e:  # noqa: BLE001
                raise ApiError("Modrinth'e ulaşılamadı: %s" % e, 502)
            self._json(res)
            return
        if path in ("/api/content/project", "/api/mods/project"):
            ptype = (q("type", "mod") or "mod") if path == "/api/content/project" else "mod"
            if ptype not in mods.PROJECT_TYPES:
                raise ApiError("Geçersiz içerik türü.")
            pid = q("project_id")
            if not pid:
                raise ApiError("Proje kimliği gerekli.")
            try:
                loader, mc = self._content_ctx(app, ptype, q("instance") or None, q("server") or None)
                detail = mods.project_detail(pid, mc, loader, ptype=ptype)
            except ApiError:
                raise
            except mods.ModError as e:
                raise ApiError(str(e))
            except Exception as e:  # noqa: BLE001
                raise ApiError("İçerik bilgileri alınamadı: %s" % e, 502)
            self._json(detail)
            return
        if path == "/api/skin":
            target = app.skin_file()
            if not target.exists():
                raise ApiError("Skin bulunamadı.", 404)
            try:
                self._send_bytes(200, target.read_bytes(), "image/png")
            except OSError:
                self._error("Okunamadı", 500)
            return
        if path == "/api/servers/status":
            self._json({"servers": app.servers_view()})
            return
        if path == "/api/servers/ping":
            sid = q("id")
            force = (q("force", "0") or "0") == "1"
            self._json({"id": sid, "ping": app.ping_server(sid, force=force)})
            return
        if path == "/api/servers/log":
            self._json(app.server_log(q("id"), q("lines", "200")))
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
            self._json(app.update_check(force=(q("force", "0") or "0") == "1"))
            return
        if path == "/api/auth/status":
            self._json(app.auth_status())
            return
        raise ApiError("Bulunamadı", 404)

    def _handle_post(self, path):
        app = self.app
        if path in RAW_UPLOAD_ROUTES:
            self._handle_raw_post(path)
            return
        body = self._body()
        if path == "/api/auth/signup":
            self._json({"auth": app.auth_signup(body.get("username"))})
            return
        if path == "/api/auth/login":
            self._json({"auth": app.auth_login(body.get("username"))})
            return
        if path == "/api/auth/logout":
            self._json({"auth": app.auth_logout()})
            return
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
        if path in ("/api/content/toggle", "/api/mods/toggle"):
            ptype = (str(body.get("type") or "mod") if path == "/api/content/toggle" else "mod")
            if ptype not in mods.PROJECT_TYPES:
                raise ApiError("Geçersiz içerik türü.")
            server_target = bool(body.get("server")) and ptype in ("mod", "plugin", "datapack")
            try:
                if server_target:
                    root, _mc, _loader, ctx = app.content_context(None, body.get("server"), ptype)
                else:
                    if ptype == "plugin":
                        raise ApiError("Eklentiler için bir sunucu seç.")
                    inst = app._require_inst(body.get("instance"))
                    root = app.core.instance_dir(inst["id"])
                enabled = mods.toggle_content(root, ptype, body.get("filename"))
            except mods.ModError as e:
                raise ApiError(str(e))
            res = {"ok": True, "enabled": enabled, "type": ptype}
            if server_target and app._server_running(body.get("server")):
                res["restart_required"] = True
            self._json(res)
            return
        if path in ("/api/content/remove", "/api/mods/remove"):
            ptype = (str(body.get("type") or "mod") if path == "/api/content/remove" else "mod")
            if ptype not in mods.PROJECT_TYPES:
                raise ApiError("Geçersiz içerik türü.")
            server_target = bool(body.get("server")) and ptype in ("mod", "plugin", "datapack")
            try:
                if server_target:
                    root, _mc, _loader, ctx = app.content_context(None, body.get("server"), ptype)
                else:
                    if ptype == "plugin":
                        raise ApiError("Eklentiler için bir sunucu seç.")
                    inst = app._require_inst(body.get("instance"))
                    root = app.core.instance_dir(inst["id"])
                mods.remove_content(root, ptype, body.get("filename"))
            except mods.ModError as e:
                raise ApiError(str(e))
            res = {"ok": True, "type": ptype}
            if server_target and app._server_running(body.get("server")):
                res["restart_required"] = True
            self._json(res)
            return
        if path in ("/api/content/install", "/api/mods/install"):
            try:
                if path == "/api/content/install":
                    ptype = str(body.get("type") or "mod")
                    if ptype not in mods.PROJECT_TYPES:
                        raise ApiError("Geçersiz içerik türü.")
                    if body.get("server") and ptype in ("mod", "plugin", "datapack"):
                        job = app.start_server_content_install(body.get("server"), ptype,
                                                               body.get("project_id"), body.get("version_id"))
                    elif ptype == "plugin":
                        raise ApiError("Eklentiler için bir sunucu seç.")
                    else:
                        job = app.start_content_install(body.get("instance"), ptype,
                                                        body.get("project_id"), body.get("version_id"))
                else:
                    job = app.start_mod_install(body.get("instance"), body.get("project_id"),
                                                body.get("version_id"))
            except mods.ModError as e:
                raise ApiError(str(e))
            self._json({"job_id": job.id, "kind": job.kind})
            return
        if path == "/api/update/download":
            job = app.start_update_download(body.get("asset"))
            self._json({"job_id": job.id, "kind": job.kind})
            return
        if path == "/api/update/install":
            self._json(app.install_update(body.get("path")))
            return
        if path == "/api/update/open":
            self._json(app.open_update_page(body.get("target")))
            return
        if path == "/api/skin/remove":
            self._json(app.remove_skin())
            return
        if path == "/api/screenshots/remove":
            self._json(app.remove_screenshot(body.get("instance"), body.get("name")))
            return
        if path == "/api/servers/add":
            if str(body.get("kind") or "remote") == "local":
                srv = app.add_local_server(body)
            else:
                srv = app.add_remote_server(body.get("name"), body.get("address"))
            with app._config_lock:
                srvs = [dict(x) for x in app.config.get("servers", []) if x.get("id") == srv.get("id")]
            view = app._server_entry_view(srvs[0]) if srvs else srv
            self._json({"server": view})
            return
        if path == "/api/servers/update":
            self._json({"server": app.update_server(body)})
            return
        if path == "/api/servers/remove":
            self._json(app.remove_server(body.get("id"), bool(body.get("delete_files", False))))
            return
        if path == "/api/servers/start":
            job = app.start_local_server(body.get("id"))
            self._json({"job_id": job.id, "server_id": body.get("id"), "kind": "server"})
            return
        if path == "/api/servers/stop":
            self._json(app.stop_local_server(body.get("id")))
            return
        if path == "/api/servers/command":
            self._json(app.send_server_command(body.get("id"), body.get("command")))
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
            elif target == "skins":
                p = app.core.game_dir / "skins"
                p.mkdir(parents=True, exist_ok=True)
            elif target == "server":
                srv = app._require_server(body.get("server"))
                if srv.get("kind") != "local":
                    raise ApiError("Geçersiz sunucu.")
                p = app.server_dir(srv["id"])
                p.mkdir(parents=True, exist_ok=True)
            elif target == "content":
                ptype = str(body.get("type") or "mod")
                if ptype not in mods.CONTENT_SPEC:
                    raise ApiError("Geçersiz içerik türü.")
                root, _mc, _loader, _ctx = app.content_context(
                    body.get("instance") or None, body.get("server") or None, ptype)
                p = root / mods.CONTENT_SPEC[ptype]["dir"]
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
