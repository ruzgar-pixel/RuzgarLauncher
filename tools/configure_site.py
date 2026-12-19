#!/usr/bin/env python3
"""RuzgarMC tanıtım sitesindeki (docs/) GitHub ve sürüm bağlantılarını ayarlar.

Kullanım:
    python tools/configure_site.py KULLANICI_ADI
    python tools/configure_site.py KULLANICI_ADI --repo ruzgarmc --version 2.0.0
    python tools/configure_site.py KULLANICI_ADI --google-site-verification ABC123...

Yaptıkları:
  * docs/index.html, docs/sitemap.xml, docs/robots.txt içindeki
    KULLANICI_ADIN / kullaniciadin / ruzgarmc yer tutucularını gerçek
    GitHub kullanıcı adı, depo adı ve GitHub Pages adresiyle değiştirir.
  * İndirme bağlantılarındaki sürümü (varsayılan: ruzgarmc_engine.VERSION)
    günceller; böylece yeni sürüm çıkınca scripti tekrar çalıştırmak yeter.
  * İstenirse Google Search Console doğrulama meta etiketini ekler.
"""

import argparse
import datetime
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DOCS = ROOT / "docs"
NAME_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$")
REPO_RE = re.compile(r"^[A-Za-z0-9._-]{1,100}$")
VER_RE = re.compile(r"^[0-9A-Za-z][0-9A-Za-z._-]{0,30}$")


def engine_version():
    src = (ROOT / "ruzgarmc_engine.py").read_text(encoding="utf-8", errors="replace")
    m = re.search(r'^VERSION\s*=\s*["\']([^"\']+)["\']', src, re.M)
    return m.group(1) if m else "2.0.0"


def rel(p):
    try:
        return str(p.relative_to(ROOT))
    except ValueError:
        return str(p)


def die(msg):
    print("HATA: " + msg, file=sys.stderr)
    raise SystemExit(2)


def main():
    ap = argparse.ArgumentParser(description="RuzgarMC web sitesi (docs/) bağlantılarını ayarlar.")
    ap.add_argument("user", help="GitHub kullanıcı adın (ör. ruzgarmc)")
    ap.add_argument("--repo", default="ruzgarmc", help="Depo adı (varsayılan: ruzgarmc)")
    ap.add_argument("--version", default=None, help="İndirme bağlantılarındaki sürüm (varsayılan: motor VERSION)")
    ap.add_argument("--docs", default=str(DEFAULT_DOCS), help="Site klasörü (varsayılan: docs)")
    ap.add_argument("--google-site-verification", default="", metavar="KOD",
                    help="Google Search Console HTML etiketi doğrulama kodu (content değeri)")
    ap.add_argument("--keep-version", action="store_true", help="Sürüm numaralarına dokunma")
    args = ap.parse_args()

    user = args.user.strip()
    repo = args.repo.strip()
    if not NAME_RE.match(user):
        die("GitHub kullanıcı adı geçersiz: %r" % user)
    if not REPO_RE.match(repo):
        die("Depo adı geçersiz: %r" % repo)

    version = engine_version() if args.version is None else args.version.strip()
    if not args.keep_version and not VER_RE.match(version):
        die("Sürüm biçimi geçersiz: %r" % version)

    docs = Path(args.docs).resolve()
    index = docs / "index.html"
    if not index.is_file():
        die("docs/index.html bulunamadı: %s" % docs)

    # GitHub Pages adresi: kullanıcı sitesi (kullanici.github.io) mi, proje sitesi mi?
    user_l = user.lower()
    user_site = repo.lower() == user_l + ".github.io"
    if user_site:
        pages_root = "https://%s.github.io" % user_l
    else:
        pages_root = "https://%s.github.io/%s" % (user_l, repo)
    site_url = pages_root + "/"
    gh_root = "https://github.com/%s/%s" % (user, repo)
    # Site daha önce başka bir kullanıcı/depo adıyla ayarlanmış olsa bile tekrar
    # çalıştırıldığında tüm adresleri doğru köke taşır (idempotent).
    # "assets", "favicon.ico" gibi site içi yolları depo adı sanmaması için hariç tutulur.
    re_pages = re.compile(
        r"https://[A-Za-z0-9-]+\.github\.io"
        r"(?:/(?!(?:assets|favicon\.ico|robots\.txt|sitemap\.xml|404\.html|index\.html)(?:[/\"'?#]|$))[A-Za-z0-9._-]+)?"
    )
    # Yalnızca bu projenin kendi deposuna (şablon adı "ruzgarmc" veya mevcut ad
    # "RuzgarLauncher") giden bağlantılar taşınır; FCL, AngelAuraMC gibi üçüncü
    # taraf ya da çatal depoların (RuzgarMC-Android, RuzgarMC-iOS) adresleri korunur.
    re_gh = re.compile(r"https://github\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+")
    own_repo_names = {"ruzgarmc", "ruzgarlauncher"}

    def _rewrite_gh(match):
        name = match.group(0).rstrip("/").rsplit("/", 1)[-1]
        if name.lower() in own_repo_names:
            return gh_root
        return match.group(0)

    html = index.read_text(encoding="utf-8")

    # Sürüm: bağlantılardaki ve görünen metinlerdeki 2.0.0 -> yeni sürüm
    old_version = None
    if not args.keep_version:
        old_version = engine_version()
        if version != old_version:
            html = html.replace(old_version, version)
    else:
        m = re.search(r"RuzgarMC-Setup-([0-9A-Za-z._-]+)\.exe", html)
        current = m.group(1) if m else version
        mm = re.search(r'"softwareVersion":\s*"([^"]+)"', html)
        old_version = mm.group(1) if mm else current
        version = mm.group(1) if mm else current

    # Google Search Console doğrulama etiketi
    verification = args.google_site_verification.strip()
    if verification:
        if not re.match(r"^[A-Za-z0-9_-]{10,120}$", verification):
            die("Google doğrulama kodu geçersiz görünüyor.")
        tag = '<meta name="google-site-verification" content="%s">' % verification
        if re.search(r'<meta name="google-site-verification"[^>]*>', html):
            html = re.sub(r'<meta name="google-site-verification"[^>]*>', tag, html, count=1)
        else:
            html = html.replace(
                '<meta name="robots" content="index, follow">',
                '<meta name="robots" content="index, follow">\n  ' + tag, 1)

    changed = [index]
    index.write_text(html, encoding="utf-8")

    # Yer tutucuları değiştir (tüm metin dosyalarında)
    for name in ("index.html", "sitemap.xml", "robots.txt"):
        p = docs / name
        if not p.is_file():
            continue
        s = p.read_text(encoding="utf-8")
        orig = s
        s = re_gh.sub(_rewrite_gh, s)
        s = re_pages.sub(pages_root, s)
        s = s.replace("KULLANICI_ADIN", user)
        s = s.replace("kullaniciadin", user_l)
        if name == "sitemap.xml":
            s = re.sub(r"<lastmod>[^<]*</lastmod>",
                       "<lastmod>%s</lastmod>" % datetime.date.today().isoformat(), s, count=1)
        if s != orig:
            p.write_text(s, encoding="utf-8")
            if p not in changed:
                changed.append(p)

    # Kalan yer tutucu var mı?
    leftovers = []
    for p in docs.rglob("*"):
        if not p.is_file() or p.suffix.lower() not in (".html", ".css", ".js", ".xml", ".txt"):
            continue
        text = p.read_text(encoding="utf-8", errors="replace")
        if "KULLANICI_ADIN" in text or "kullaniciadin" in text:
            leftovers.append(str(p.relative_to(docs)))

    print("Site ayarlandı:")
    print("  GitHub      : https://github.com/%s/%s" % (user, repo))
    print("  Site adresi : %s" % site_url)
    print("  Sürüm       : %s%s" % (version, "" if args.keep_version or version == old_version else " (önceki: %s)" % old_version))
    print("  Güncellenen : " + ", ".join(rel(p) for p in changed))
    if verification:
        print("  Google doğrulama etiketi eklendi.")
    if leftovers:
        print("UYARI: Şu dosyalarda hâlâ yer tutucu var: " + ", ".join(leftovers))
        raise SystemExit(1)

    print("""
Sıradaki adımlar:
  1) Değişiklikleri GitHub'a gönder (git add docs tools && git commit && git push).
  2) GitHub'da depo → Settings → Pages → Build and deployment:
       Source: "Deploy from a branch" · Branch: "main" · Folder: "/docs" → Save.
     Birkaç dakika sonra site yayında olur: %s
  3) Google'a eklemek için: https://search.google.com/search-console
       → "URL önek" ile %s adresini ekle → doğrulama yöntemi olarak
       "HTML etiketi"ni seç, content değerini kopyala ve şunu çalıştır:
         python tools/configure_site.py %s --repo %s --google-site-verification KOD
       (veya doğrulama HTML dosyasını docs/ klasörüne koy)
       → Ardından "Site haritaları" bölümüne %ssitemap.xml adresini gönder.
""" % (site_url, site_url, user, repo, site_url))


if __name__ == "__main__":
    main()
