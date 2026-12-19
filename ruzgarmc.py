#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
RuzgarMC Launcher 2.0
=====================
Giriş noktası. Yerel sunucuyu başlatır, arayüzü uygulama penceresi olarak açar.

Kullanım:
  python ruzgarmc.py                 -> normal başlatıcı (pencere)
  python ruzgarmc.py --no-window     -> sadece yerel sunucu (tarayıcıda aç)
  python ruzgarmc.py --dir <klasör>  -> farklı oyun klasörü
  python ruzgarmc.py --version 1.21.1 --user Ruzgar --ram 3G   (eski CLI modu)
"""
import argparse
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import traceback
import webbrowser
from pathlib import Path

import ruzgarmc_engine as engine
import ruzgarmc_server as server

LEGACY_FLAGS = {"--version", "--user", "--ram", "--list", "--dry-run", "--no-launch"}


def find_browser():
    """Uygulama penceresi (--app) destekleyen bir Chromium tabanlı tarayıcı arar."""
    if engine.IS_WIN:
        candidates = [
            os.path.expandvars(r"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"),
            os.path.expandvars(r"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"),
            os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe"),
        ]
        for c in candidates:
            if c and Path(c).exists():
                return c
        for name in ("msedge", "chrome", "brave", "chromium"):
            p = shutil.which(name)
            if p:
                return p
        return None
    if engine.OS_NAME == "osx":
        for c in (
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
            "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        ):
            if Path(c).exists():
                return c
        return None
    for name in ("google-chrome", "chromium", "chromium-browser", "microsoft-edge",
                 "brave-browser", "vivaldi-stable"):
        p = shutil.which(name)
        if p:
            return p
    return None


def open_app_window(browser, url):
    """Tarayıcıyı çerçevesiz uygulama penceresi olarak açar. (süreç, profil klasörü) döndürür."""
    # Her başlatmaya özel geçici profil: aynı profili kullanan eski bir pencere açıkken
    # yeni Edge süreci hemen kapanıp sunucunun da kapanmasına yol açmasın.
    profile = Path(tempfile.mkdtemp(prefix="ruzgarmc-window-"))
    args = [
        browser,
        "--app=" + url,
        "--window-size=1300,860",
        "--user-data-dir=" + str(profile),
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-sync",
        "--disable-background-mode",
        "--hide-crash-restore-bubble",
        "--disable-features=Translate,msEdgeFirstRunExperience",
    ]
    kwargs = {}
    if engine.IS_WIN:
        kwargs["creationflags"] = 0x00000008  # DETACHED_PROCESS (konsol yok)
    try:
        proc = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                stdin=subprocess.DEVNULL, **kwargs)
    except OSError:
        _remove_profile(profile)
        raise
    return proc, profile


def _remove_profile(profile):
    """Geçici tarayıcı profilini siler (dosyalar kısa süre kilitli kalabilir)."""
    if not profile:
        return
    for _ in range(10):
        try:
            shutil.rmtree(profile)
            return
        except FileNotFoundError:
            return
        except OSError:
            time.sleep(0.3)


def fatal_message(msg):
    try:
        d = engine.default_game_dir()
        d.mkdir(parents=True, exist_ok=True)
        with open(d / "launcher.log", "a", encoding="utf-8") as f:
            f.write("\n[%s] %s\n" % (time.strftime("%Y-%m-%d %H:%M:%S"), msg))
    except Exception:  # noqa: BLE001
        pass
    if engine.IS_WIN:
        try:
            import ctypes
            ctypes.windll.user32.MessageBoxW(0, msg, "RuzgarMC", 0x10)
        except Exception:  # noqa: BLE001
            pass
    try:
        print(msg, file=sys.stderr)
    except Exception:  # noqa: BLE001
        pass


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if any(a in LEGACY_FLAGS for a in argv):
        return engine.cli_main(argv)
    ap = argparse.ArgumentParser(description="RuzgarMC Launcher 2.0")
    ap.add_argument("--no-window", action="store_true", help="Pencere açma, sadece sunucuyu çalıştır")
    ap.add_argument("--port", type=int, default=0, help="Yerel port (0 = otomatik)")
    ap.add_argument("--dir", default=None, help="Oyun klasörü")
    ap.add_argument("--debug", action="store_true", help="Ayrıntılı günlük")
    args = ap.parse_args(argv)

    app = server.App(args.dir, debug=args.debug)
    httpd = server.make_server(app, port=args.port, debug=args.debug)
    port = httpd.server_address[1]
    url = "http://127.0.0.1:%d/" % port
    stop_flag = threading.Event()

    def shutdown():
        if stop_flag.is_set():
            return
        stop_flag.set()
        threading.Thread(target=httpd.shutdown, daemon=True).start()

    app.quit_callback = shutdown
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        if args.debug or args.no_window:
            print("[RuzgarMC] %s" % url, flush=True)
    except Exception:  # noqa: BLE001
        pass

    if args.no_window:
        try:
            while not stop_flag.is_set():
                time.sleep(0.4)
        except KeyboardInterrupt:
            pass
        return 0

    browser = find_browser()
    proc = None
    profile = None
    t0 = time.time()
    if browser:
        try:
            proc, profile = open_app_window(browser, url)
        except Exception:  # noqa: BLE001
            proc = None
            profile = None
    if proc is not None:
        while proc.poll() is None and not stop_flag.is_set():
            time.sleep(0.25)
        # pencere hemen kapandıysa (başlatılamadı ya da başka sürece devredildi)
        # tarayıcı sekmesine düş; sunucuyu ayakta tut
        if proc.poll() not in (None, 0) or time.time() - t0 < 3:
            proc = None
        elif not stop_flag.is_set():
            _remove_profile(profile)
    if proc is None:
        webbrowser.open(url)
        try:
            while not stop_flag.is_set():
                time.sleep(0.4)
        except KeyboardInterrupt:
            pass
    shutdown()
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SystemExit:
        raise
    except Exception:  # noqa: BLE001
        tb = traceback.format_exc()
        fatal_message("RuzgarMC başlatılamadı:\n\n" + tb[-1200:])
        sys.exit(1)
