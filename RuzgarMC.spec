# -*- mode: python ; coding: utf-8 -*-
# PyInstaller derleme tanımı:
#   Windows : tek dosyalık RuzgarMC.exe (Python gerekmez)
#   macOS   : RuzgarMC.app paketi (Python gerekmez, imzasız/ad-hoc)
# Kullanım: pyinstaller --noconfirm RuzgarMC.spec

import os
import sys
from pathlib import Path

ROOT = Path(SPECPATH).resolve()
IS_MAC = sys.platform == "darwin"
ICON = ROOT / "installer" / ("RuzgarMC.icns" if IS_MAC else "RuzgarMC.ico")
# macOS: RUZGAR_TARGET_ARCH=universal2 ile Intel runner'da hem arm64 hem x86_64 dilimi üretilir.
TARGET_ARCH = os.environ.get("RUZGAR_TARGET_ARCH") or None

a = Analysis(
    [str(ROOT / "ruzgarmc.py")],
    pathex=[str(ROOT)],
    binaries=[],
    datas=[(str(ROOT / "web"), "web")],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[
        "tkinter", "unittest", "pydoc", "doctest", "test", "lib2to3",
        "PIL", "numpy", "setuptools", "pip", "distutils",
    ],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

if IS_MAC:
    # macOS .app: onedir + BUNDLE (Dock simgesi ve Info.plist için)
    exe = EXE(
        pyz,
        a.scripts,
        [],
        exclude_binaries=True,
        name="RuzgarMC",
        debug=False,
        bootloader_ignore_signals=False,
        strip=False,
        upx=False,
        console=False,
        disable_windowed_traceback=False,
        argv_emulation=False,
        target_arch=TARGET_ARCH,
        codesign_identity=None,
        entitlements_file=None,
    )
    coll = COLLECT(
        exe,
        a.binaries,
        a.datas,
        strip=False,
        upx=False,
        upx_exclude=[],
        name="RuzgarMC",
    )
    app = BUNDLE(
        coll,
        name="RuzgarMC.app",
        icon=str(ICON) if ICON.exists() else None,
        bundle_identifier="com.ruzgarpixel.ruzgarmc",
        info_plist={
            "CFBundleDisplayName": "RuzgarMC",
            "CFBundleShortVersionString": "2.4.2",
            "CFBundleVersion": "2.4.2",
            "NSHighResolutionCapable": True,
            "LSMinimumSystemVersion": "11.0",
            "NSHumanReadableCopyright": "RuzgarMC - MIT Lisansi",
        },
    )
else:
    exe = EXE(
        pyz,
        a.scripts,
        a.binaries,
        a.datas,
        [],
        name="RuzgarMC",
        debug=False,
        bootloader_ignore_signals=False,
        strip=False,
        upx=False,
        upx_exclude=[],
        runtime_tmpdir=None,
        console=False,
        disable_windowed_traceback=False,
        argv_emulation=False,
        target_arch=None,
        codesign_identity=None,
        entitlements_file=None,
        icon=str(ICON) if ICON.exists() else None,
        version=str(ROOT / "installer" / "version_info.txt") if (ROOT / "installer" / "version_info.txt").exists() else None,
    )
