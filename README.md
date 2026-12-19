# RuzgarMC Launcher 2.0

Kendi sunucun, bilgisayarın ve telefonun için tasarlanmış modern Minecraft başlatıcısı. Koyu mor / neon cam arayüzü, tek tıkla oyun başlatma, **tüm Minecraft sürümlerinde mod kurulumu** (Fabric, Forge, Quilt, NeoForge — Modrinth üzerinden), **otomatik Java indirme**, PC'lere kolay kurulum ve Android için Fold Craft Launcher tabanlı beta APK.

> Windows için hazır **kurulum dosyası** (`RuzgarMC-Setup-2.0.0.exe`) Python istemez. Kaynak koddan çalıştırmak için tek gereksinim Python 3'tür (ekstra paket gerekmez). Java, oyun dosyaları, kütüphaneler ve varlıklar ilk başlatmada bu bilgisayara otomatik indirilir.
>
> **Android (beta):** Telefon ve tabletler için `RuzgarMC-Android-2.0.0-arm64.apk` (165 MB) — Android 8.0+, arm64-v8a. Ayrıntılar: [Android (beta)](#android-beta).

---

## Özellikler

- **Modern arayüz** — Koyu mor / neon cam teması, ikon kenar çubuğu, üst sekmeler, büyük "Oyna" düğmesi, canlı ilerleme ve günlük paneli. 5 vurgu rengi (Cyan, Mor, Pembe, Zümrüt, Gün Batımı), yıldız efektli arka plan.
- **Tüm sürümler** — Mojang manifestindeki tüm resmi sürümler (bu sürümde 936: kararlı, snapshot, eski beta/alpha). Sürümler sayfasından tek tıkla **İndir** (sadece dosyaları indir) veya **Oyna** (indir + başlat).
- **Her sürümle örnek** — Yeni örnek oluştururken Minecraft sürümü açılır listeden (Kararlı / Snapshot / Eski Beta-Alpha gruplu) seçilir; 1.21.11, 1.20.1, 1.12.2, 1.7.10 dâhil hepsi seçilebilir. **Örnek Ayarları**'ndan örneğin Minecraft sürümü, mod yükleyicisi ve yükleyici sürümü sonradan da değiştirilebilir.
- **Mod yükleyicileri** — Vanilla, **Fabric**, **Forge**, **Quilt**, **NeoForge** (1.20.1 için 47.1.x serisi dâhil). Seçtiğin Minecraft sürümüne uygun yükleyici sürümleri otomatik listelenir (Forge/NeoForge resmi yükleyici ile kurulur).
- **Mod kurulumu (Modrinth)** — Seçili örneğin **Minecraft sürümü ve yükleyicisiyle uyumlu** modları arar. Tek tıkla kurar; **zorunlu bağımlılıkları otomatik** indirir. Modları arayüzden devre dışı bırakabilir (`mods/` ↔ `mods-disabled/`), silebilir veya Modrinth sayfasını açabilirsin.
- **Otomatik Java** — Her sürümün istediği Java bileşeni (Java 8 / 17 / 21 / 25 …) sistemde yoksa Mojang'ın resmi çalışma zamanı indirilir ve `runtimes/` altında saklanır. Yine de istersen Ayarlar → Oyun'dan kendi Java yolunu gösterebilirsin.
- **Örnekler (instances)** — Her örnek kendi modlarını, dünyalarını, ayarlarını ve ekran görüntülerini ayrı bir klasörde tutar. Aynı sürümün modlu ve modsuz hali bir arada durabilir. Örnek Ayarları'ndan sürüm veya yükleyici değiştirildiğinde mevcut modlar silinmeden devre dışı bırakılır (`mods-disabled/`); dünyalar, ayarlar ve kaynak paketleri korunur, yeni sürüm ilk oyunda otomatik indirilir.
- **Sunucular** — Sık girdiğin sunucuları kaydet; ana sayfadaki hızlı bağlantı alanından veya Sunucular sayfasından tek tıkla katıl (modern sürümlerde Quick Play, eski sürümlerde `--server`).
- **İndirmeler** — Aktif işler, hız, kalan dosya sayısı, iptal ve ayrıntılı günlük. Kaldığı yerden devam eden (resume) ve SHA-1 doğrulamalı indirme.
- **Ayarlar** — Genel, Görünüm, Hesap (çevrimdışı nick), Güncellemeler (GitHub Releases kontrolü), Oyun (RAM, çözünürlük, Java), Ağ (eşzamanlı indirme), **Depolama** (önbellek / natives / günlük temizliği, önbellek sınırı), Gizlilik, Yapay Zekâ (akıllı öneriler), Hakkında.
- **Güncelleme kontrolü** — GitHub deposu adresini girdikten sonra yeni sürüm etiketlerini (release) kontrol eder.
- **Bağımlılıksız** — Yalnızca Python standart kütüphanesi + HTML/CSS/JS. `pip install` yok, derleme adımı yok.
- **Android (beta)** — [Fold Craft Launcher](https://github.com/FCL-Team/FoldCraftLauncher) tabanlı, RuzgarMC adı / simgesi / mor temasıyla yeniden markalanmış ayrı APK (`RuzgarMC-Android-2.0.0-arm64.apk`). Sürüm yönetimi, Java çalışma zamanları, mod kurulumu ve oyunu başlatma FCL çekirdeğinden gelir; PC sürümündeki Python arayüzü Android'de yoktur.

---

## Hızlı Başlangıç

### Windows

**Hazır kurulum (önerilen):** GitHub **Releases** sayfasından `RuzgarMC-Setup-2.0.0.exe` dosyasını indir, çift tıkla, **Kur** de. Kurulum Python gerektirmez; masaüstü ve başlat menüsü kısayolu oluşturur, sonunda launcher'ı açar. Kaldırma: **Ayarlar → Uygulamalar → RuzgarMC → Kaldır**. Oyun dosyaların ve modların (`%APPDATA%\.ruzgarmc`) kaldırmada silinmez.

**Taşınabilir sürüm:** `RuzgarMC-Portable-2.0.0.zip` dosyasını indir, bir klasöre çıkar, içindeki `RuzgarMC.exe` dosyasına çift tıkla. Kurulum ve Python gerekmez.

**Kaynak koddan çalıştırma:** Bu klasördeki **`RuzgarMC.bat`** dosyasına çift tıkla. Python kurulu değilse betik sana **winget ile tek tuşla kurulum** önerir (veya python.org indirme sayfasını açar). Kurulumdan sonra `RuzgarMC.bat` dosyasına tekrar çift tıkla.

Başlatıcı, Edge veya Chrome'u çerçevesiz bir **uygulama penceresi** olarak açar. Chromium tabanlı tarayıcı yoksa varsayılan tarayıcıda sekme açılır. İlk açılışta en son kararlı sürümle bir örnek otomatik oluşturulur; **Oyna**'ya basınca Java ve oyun dosyaları otomatik indirilir.

Manuel çalıştırma:

```bat
python ruzgarmc.py
```

### Linux / macOS

```sh
chmod +x RuzgarMC.sh
./RuzgarMC.sh
# veya
python3 ruzgarmc.py
```

### Android (beta)

**Hazır APK:** GitHub Releases sayfasından **`RuzgarMC-Android-2.0.0-arm64.apk`** (165 MB) dosyasını indir; telefonda bilinmeyen kaynaklardan yükleme iznini ver ve kur. Gereksinim: Android 8.0 (API 26) veya üzeri, arm64-v8a (64-bit) cihaz.

RuzgarMC Android, [Fold Craft Launcher](https://github.com/FCL-Team/FoldCraftLauncher) (FCL) projesinin **GPL-3.0** lisanslı bir çatalıdır: uygulama adı **RuzgarMC**, sürümü `2.0.0` (versionCode `20000`), simgeleri, logosu ve mor tema renkleri RuzgarMC markasına göre değiştirilmiştir. Sürüm indirme, Java çalışma zamanları (8 / 17 / 21 / 25), mod yönetimi, kontrol düzeni ve oyunu başlatma FCL'nin Amethyst / HMCL çekirdeği tarafından yapılır. PC sürümündeki Python tabanlı arayüz ve özellik seti Android'de yoktur; Android arayüzü FCL arayüzüdür.

- Kaynak kod: https://github.com/ruzgar-pixel/RuzgarMC-Android
- Paket adı: `com.tungsten.fcl.debug` — ilk beta, hata ayıklama (debug) anahtarıyla imzalanmıştır
- APK: 173.256.965 bayt (165 MB), yalnızca `arm64-v8a`; FCL'nin GitHub Actions matrisi `all`, `arm`, `x86`, `x86_64` mimarilerini de derleyebilir
- Yeniden derleme: `RuzgarMC-Android` deposunda **Actions → Build → Run workflow** (`assemblefordebug`); çıktı `FCL-fordebug-2.0.0-<abi>.apk` olarak artifact'e yüklenir

**Oyun içi kontroller (FCL kontrol sistemi):**

- **Yürüme:** Sol altta 4 yönlü D-pad (▲ ▼ ◀ ▶ = W / S / A / D) ve eğilme için `Shift`; koşma için yön kontrolcüsünün düzenleyicisinden `Swipe Sprint` veya `Can Lock` açılabilir. Analog joystick istenirse `Direction Controller Styles` içinden `Rocker` tipi seçilebilir.
- **Tıklama:** Sağ tarafta `×` = sol tık (saldırı / kırma / blok koyma), `○` = sağ tık (kullan / etkileşim), `■` = zıplama (`Space`). Ayrıca `E` envanter, `Q` eşya atma, `▼` eğilme, `Esc`, `F3`, `T` sohbet, `Input`, `Enter`, `BackSp` butonları vardır.
- **Konum ve boyut:** Oyun içinde yüzen RuzgarMC simgesine dokun → sol panel → **Edit Mode**; kontrolü seçip sürükleyerek taşı, köşe tutamaklarından büyüt/küçült. `Auto Fit Position` ve `Snap to Adjacent Controls Only` hizalama için; `Add Button` / `Add Direction Controller` yeni tuş eklemek için.
- **Şeffaflık:** Sol paneldeki **Controls Opacity** kaydırıcısı tüm kontrolleri %10–100 arasında saydamlaştırır. Ayrıca `Button Styles` / `Direction Controller Styles` içindeki renk seçicide alfa kanalı vardır; dolgu, çizgi ve yazı rengi ayrı ayrı saydam yapılabilir.
- **Fare ve performans (sağ panel):** `Mouse` bölümünde Click/Slide modu, hassasiyet ve imleç boyutu; `Debug` bölümünde `Sustained Performance Mode`, `Show FPS`, `Force Resolution Size` ayarları bulunur.

**Chunk / performans optimizasyonu:** FCL çekirdeğinde tek tuşlu bir "chunk optimizasyonu" anahtarı yoktur. Bunun yerine sürüm ayarlarından **OpenGL Implementation** (varsayılan `Krypton Wrapper`; diğerleri `MobileGlues`, `Kopper Zink`, `VGPU`, `Holy GL4ES`) ve bellek miktarı seçilir; Fabric kurulu sürümlere launcher içindeki Modrinth / CurseForge indirme sayfasının **Optimization** kategorisinden Sodium, Lithium, FerriteCore, ImmediatelyFast (chunk üretimi için C2ME) kurulabilir. Oyun içi video ayarlarında Render Distance ve Simulation Distance düşürülmeli, Graphics `Fast`, Particles `Minimal`, Mipmap `0–1` yapılmalı ve shader kapatılmalıdır. Sodium/Embeddium, `GL4ES` ve `VGPU` ile uyumsuz olabilir; bu durumda `MobileGlues`, `Krypton Wrapper` veya `Kopper Zink` kullanılmalıdır.

### Komut satırı seçenekleri

```text
python ruzgarmc.py                      Normal başlatıcı (pencere)
python ruzgarmc.py --no-window          Sadece yerel sunucuyu çalıştır (adres konsola yazılır, tarayıcıda açabilirsin)
python ruzgarmc.py --port 8080          Belirli bir yerel port kullan
python ruzgarmc.py --dir D:\Oyunlar\MC Farklı oyun klasörü kullan
python ruzgarmc.py --debug              Ayrıntılı günlük
```

Eski konsol (CLI) modu da korunmuştur:

```bat
RuzgarMC.bat --version 1.21.1 --user Ruzgar --ram 3G
RuzgarMC.bat --list
RuzgarMC.bat --version 1.21.1 --dry-run
```

---

## Nasıl Çalışır?

- `ruzgarmc.py` yalnızca `127.0.0.1` üzerinde rastgele bir portta yerel bir HTTP sunucusu açar ve arayüzü bu adresten uygulama penceresinde gösterir. Ağa dışarıya port açılmaz.
- Ağır işler (indirme, mod kurulumu, oyun başlatma) arka plan işleri (job) olarak çalışır; arayüz her ~1 saniyede durumu günceller.
- İndirmeler paraleldir, SHA-1 ile doğrulanır ve yarıda kalan dosyalar kaldığı yerden devam eder.

### Klasör düzeni

Varsayılan oyun klasörü: `%APPDATA%\.ruzgarmc` (Windows) / `~/.ruzgarmc` (Linux/macOS). `--dir` ile değiştirilebilir.

```text
.ruzgarmc/
├── config.json                 Tüm ayarların (RAM, tema, nick, örnekler, sunucular…)
├── instances/
│   └── <örnek-id>/
│       ├── mods/               Etkin modlar (.jar)
│       ├── mods-disabled/      Devre dışı modlar
│       ├── mods.json           Mod bilgileri (Modrinth meta verisi)
│       ├── saves/              Dünyalar
│       ├── screenshots/        Ekran görüntüleri
│       ├── logs/               launcher-latest.log, latest.log
│       └── options.txt vb.     Oyun ayarları
├── versions/<sürüm>/           İndirilen sürüm profilleri, client jar, natives
├── libraries/                  Paylaşılan kütüphaneler (Maven düzeni)
├── assets/                     Varlıklar (ses, dil, doku)
├── runtimes/                   Otomatik indirilen Java çalışma zamanları
└── cache/                      Manifest önbelleği, yükleyiciler
```

### Yapılandırma (`config.json`)

| Anahtar | Açıklama | Varsayılan |
| --- | --- | --- |
| `nick` | Oyuncu adı (1–16 karakter; harf, rakam, `_`) | Windows kullanıcı adı |
| `ram` | Minecraft'e ayrılan en fazla bellek (`1G` … `16G`) | `3G` |
| `theme` | `cyan`, `purple`, `pink`, `green`, `orange` | `cyan` |
| `particles` | Arka plan yıldızları | `true` |
| `notifications` | Bildirim balonları | `true` |
| `ai_suggestions` | Akıllı mod önerileri | `true` |
| `download_workers` | Eşzamanlı indirme sayısı (1–24) | `8` |
| `cache_limit_gb` | Önbellek sınırı (`0` = sınırsız, `10/25/50/100/200`). Sınır aşılırsa en eski yükleyici dosyaları otomatik silinir | `100` |
| `java_path` | Elle Java yolu (boş = otomatik) | `""` |
| `resolution` | Oyun penceresi `{width, height}` (`0×0` = varsayılan) | `0×0` |
| `start_view` | Açılış sekmesi (`home`, `mods`, `servers`, `versions`, `downloads`) | `home` |
| `repo_url` | GitHub depo adresi (güncelleme kontrolü için) | `""` |

Bu ayarların tamamı uygulama içindeki **Ayarlar** penceresinden değiştirilebilir.

---

## Modlar Hakkında

- Mod arama ve indirme **Modrinth** üzerinden yapılır. Arama sonuçları örneğinin Minecraft sürümü ve yükleyicisiyle (Fabric → `fabric`, Forge → `forge`, Quilt → `quilt`, NeoForge → `neoforge`) süzülür.
- Bir modu kurduğunda Modrinth'in belirttiği **zorunlu bağımlılıklar** (ör. Iris → Sodium) aynı iş içinde otomatik çözülüp kurulur. Döngüsel bağımlılıklar güvenle atlanır.
- Devre dışı bırakılan modlar silinmez, `mods-disabled/` klasörüne taşınır; tekrar açtığında `mods/` klasörüne döner. Modrinth bilgileri (simge, açıklama, sürüm) `mods.json` içinde saklanır.
- Vanilla örneklerde mod kurulamaz; Modlar sayfası bu durumda tek tıkla aynı sürümle Fabric/Forge/NeoForge/Quilt örneği oluşturmayı önerir.
- Modrinth'te bir modun yalnızca belirli sürümlerde karşılığı olabilir. Uyumlu sürüm yoksa mod listede görünmez.

> İpucu: Mod kurulumundan sonra oyunu ilk kez açarken Fabric/Forge/NeoForge yükleyicisi ve gerekli kütüphaneler de indirilir; bu yüzden ilk açılış biraz sürebilir.

---

## GitHub'a Yayınlama

Depo, GitHub Releases üzerinden güncelleme kontrolü ve otomatik paketleme için hazırdır.

### 1) Depoyu oluştur ve yükle

Bilgisayarında Git kuruluysa bu klasörde:

```bat
git init
git add .
git commit -m "RuzgarMC Launcher 2.0"
git branch -M main
git remote add origin https://github.com/KULLANICI_ADIN/ruzgarmc.git
git push -u origin main
```

Git kurulu değilse: [git-scm.com](https://git-scm.com/downloads) adresinden kurabilir ya da GitHub web arayüzünde yeni bir depo açıp **Add file → Upload files** ile bu klasörü yükleyebilirsin. (GitHub Desktop da pratik bir seçenektir.)

### 2) İlk sürümü etiketle

```bat
git tag v2.0.0
git push origin v2.0.0
```

`v` ile başlayan bir etiket gönderdiğinde **`.github/workflows/release.yml`** otomatik çalışır (Windows runner): `RuzgarMC.exe` (PyInstaller) → `RuzgarMC-Setup-<sürüm>.exe` (Inno Setup) ve `RuzgarMC-Portable-<sürüm>.zip` üretilip GitHub Releases sayfasına yükler. Birkaç dakika içinde deponun **Releases** bölümünde görünür. Yeni sürümler için sürüm numarasını (`ruzgarmc_engine.py` içindeki `VERSION`) güncelleyip yeni etiket gönder: `v2.0.1`, `v2.1.0` …

Kurulum dosyasını kendi bilgisayarında üretmek için (Windows, Python + Inno Setup 6 kurulu olmalı):

```bat
python -m pip install pyinstaller pillow
python installer\make_icon.py
python -m PyInstaller --noconfirm RuzgarMC.spec
"%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe" /DAppVersion=2.0.0 installer\RuzgarMC.iss
```

Çıktılar `dist\` klasöründe olur: `RuzgarMC.exe`, `RuzgarMC-Setup-2.0.0.exe`.

### 3) Uygulamaya depo adresini yaz

RuzgarMC'de **Ayarlar → Güncellemeler** bölümüne gel, depo adresini gir:

```text
https://github.com/KULLANICI_ADIN/ruzgarmc
```

**Kaydet → Kontrol et** dediğinde GitHub Releases üzerindeki en son sürümü kontrol eder, yeni sürüm varsa indirme bağlantısını gösterir. Aynı adres **İndirmeler** sayfasındaki "PC'ler için kurulum" kartında da bağlantı olarak görünür.

### PC'lere kurulum

Başka bir bilgisayara kurmak için Releases sayfasından `RuzgarMC-Setup-2.0.0.exe` dosyasını indir ve çift tıkla. Python, Java veya ek bir şey kurmana gerek yoktur; kurulum bittikten sonra RuzgarMC açılır, gerekli Java ve oyun dosyalarını kendisi indirir. Kurulum yönetici yetkisi istemez (kullanıcı klasörüne kurulur); istersen kurulum sihirbazında "bu bilgisayardaki tüm kullanıcılar için" seçeneğini de açabilirsin.

### Tanıtım ve indirme sitesi (GitHub Pages + Google)

`docs/` klasöründe bağımsız (derleme gerektirmeyen) bir **tanıtım ve indirme sitesi** hazır: koyu mor / neon cam tasarım, gerçek launcher ekran görüntüleri ve büyütme (lightbox), özellik kartları, kurulum / taşınabilir / Android APK indirme kartları, 3 adımlık kurulum, SSS, mobil uyumlu menü, SEO etiketleri (description, canonical, Open Graph, Twitter kartı, JSON-LD `SoftwareApplication`), `sitemap.xml`, `robots.txt` ve `404.html`. Tüm indirme düğmeleri **GitHub Releases** üzerindeki dosyalara doğrudan bağlanır.

> RuzgarMC'nin PC sürümü bir **masaüstü uygulamasıdır**; web sitesi (GitHub Pages vb.) üzerinden tarayıcıda çalıştırılamaz. Çünkü launcher bilgisayarında yerel bir Python sunucusu çalıştırır, dosya sistemine erişir, Java ve Minecraft süreçlerini başlatır; tarayıcı sayfası bunları yapamaz. Site yalnızca tanıtım ve indirme sayfasıdır; kullanıcılar PC için `RuzgarMC-Setup-2.0.0.exe` (veya taşınabilir ZIP), Android için ise `RuzgarMC-Android-2.0.0-arm64.apk` dosyasını indirir. Android APK'sı FCL tabanlı ayrı bir uygulamadır.

**1) Site bağlantılarını kendi GitHub hesabına göre ayarla.** `docs/` içindeki dosyalar önce yer tutucu (`KULLANICI_ADIN`, `kullaniciadin`) ve `v2.0.0` sürümüyle gelir. Tek komutla hepsini gerçek adreslere çevir:

```bat
python tools\configure_site.py KULLANICI_ADIN
python tools\configure_site.py KULLANICI_ADIN --repo ruzgarmc
```

Komut; `index.html`, `sitemap.xml` ve `robots.txt` içindeki GitHub / Releases / canonical / OG / JSON-LD bağlantılarını günceller, kalan yer tutucu olup olmadığını denetler. Yeni sürüm çıkınca (`2.1.0` gibi) aynı komutu tekrar çalıştırmak indirme bağlantılarını da yeni sürüme taşır (`--version 2.1.0` ile elle de verilebilir). Önizleme için: `python -m http.server 8000 --directory docs` → tarayıcıda `http://127.0.0.1:8000/`.

**2) GitHub Pages'i aç.** Değişiklikleri GitHub'a gönderdikten sonra depoda **Settings → Pages → Build and deployment**: Source `Deploy from a branch`, Branch `main`, Folder `/docs` → **Save**. Birkaç dakika sonra site şu adreste yayında olur:

```text
https://KULLANICI_ADIN.github.io/ruzgarmc/
```

(`docs/.nojekyll` sayesinde Jekyll derlemesi atlanır. Depoyu doğrudan `main` dalına yüklediysen Pages ayarını açman yeterlidir. Sürüm etiketiyle tetiklenen `.github/workflows/release.yml` yalnızca Releases paketlerini üretir; siteyi ayrıca derlemez.)

**3) Google'da görünmesi için Search Console'a ekle.** [Google Search Console](https://search.google.com/search-console) → **Mülk ekle** → **URL önek** yöntemiyle `https://KULLANICI_ADIN.github.io/ruzgarmc/` adresini ekle. Doğrulama için **HTML etiketi** yöntemini seç, `content="..."` içindeki kodu kopyala ve komutu çalıştır:

```bat
python tools\configure_site.py KULLANICI_ADIN --repo ruzgarmc --google-site-verification KOD
```

Ardından değişikliği GitHub'a gönder, Search Console'da **Doğrula**'ya bas ve **Site haritaları** bölümüne `https://KULLANICI_ADIN.github.io/ruzgarmc/sitemap.xml` adresini gönder. Google'ın sayfayı tarayıp arama sonuçlarına eklemesi genellikle birkaç gün ile birkaç hafta sürer; `robots.txt` ve `sitemap.xml` dizine eklemeyi kolaylaştırır. Sayfa açıklaması, başlık ve yapılandırılmış veri (JSON-LD) hazır durumdadır.

### Depoyu yüklerken dikkat

`.gitignore`; `dist/`, `build/`, `instances/`, `runtimes/`, `.ruzgarmc/` ve `__pycache__/` klasörlerini dışarıda bırakır. `RuzgarMC.spec`, `installer/` klasörü (ikon, `.iss`, `version_info.txt`), `docs/` (site) ve `tools/configure_site.py` depoya dâhil olmalıdır; GitHub Actions release akışı ve GitHub Pages bunları kullanır.

---

## Bu Sürümde Doğrulananlar

Aşağıdaki kombinasyonlar gerçek indirme + oyun başlatma ile test edilmiştir:

- Vanilla **26.4.1** (otomatik Java 25)
- **Fabric 1.21.1** (Iris + Sodium modlarıyla; otomatik Java 21)
- **Forge 1.20.1** (47.4.x; otomatik Java 17)
- **NeoForge 1.20.1** (47.1.x eski `net.neoforged:forge` serisi; otomatik Java 17)
- **NeoForge 21.1.x** (Minecraft 1.21.1; otomatik Java 21)
- **Sürüm değiştirme** — Fabric **1.21.1** örneği Örnek Ayarları'ndan **1.20.1**'e çevrilip kaydedildi; eski modlar otomatik devre dışı bırakıldı ve oyun yeni sürümle başarıyla başlatıldı.
- **Sürüm listesi** — Örnek oluşturma ve Örnek Ayarları açılır listesinde 936 resmi sürümün tamamı (1.21.11, 1.20.1 dâhil) doğrulandı; Sürümler sayfası tüm sürümleri tek listede gösterir. Ana sayfadaki "son oynama" zamanı da doğru tarihle gösterilir.
- **Tanıtım sitesi (`docs/`)** — 1440×900 masaüstü ve 390×844 mobil görünümde 24 otomatik kontrol geçti: başlık/meta/canonical/OG/JSON-LD, tüm görseller ve tembel yükleme, yerel bağlantılar, indirme bağlantıları, galeri lightbox'ı, SSS akordeonu, mobil menü, 404 sayfası, yatay taşma yok, konsol hatası yok. `tools/configure_site.py` farklı kullanıcı / depo / sürüm ve kullanıcı sitesi (`kullanici.github.io`) senaryolarıyla test edildi. Android APK indirme kartı ve bağlantıları eklendikten sonra site kontrolleri yenilendi.
- **Android APK (beta)** — `ruzgar-pixel/RuzgarMC-Android` çatalında uygulama adı `RuzgarMC`, `versionCode 20000` / `versionName 2.0.0`, RuzgarMC ikonları (legacy, adaptive foreground, round ve `img_app.png`) ve mor tema renkleriyle GitHub Actions `Build` akışı 5 mimari (`all`, `arm`, `arm64`, `x86`, `x86_64`) için başarıyla tamamlandı. `RuzgarMC-Android-2.0.0-arm64.apk` (173.256.965 bayt ≈ 165 MB, 1462 girdi, yalnızca `arm64-v8a`, imzalı) Releases'e yüklendi; APK içindeki uygulama adı (`RuzgarMC`), paket adı (`com.tungsten.fcl.debug`) ve marka ikonları doğrulandı. Fiziksel cihaz veya emülatörde oyun başlatma testi bu ortamda yapılamadı (Android cihaz/emülatör yok).

Quilt ve diğer Minecraft / yükleyici sürümleri de aynı mekanizmaları kullanır; ancak bu sürümde ayrıca tek tek başlatma testinden geçirilmemiştir.

---

## Sorun Giderme

| Sorun | Çözüm |
| --- | --- |
| "Python bulunamadı" | `RuzgarMC.bat` winget ile kurulumu dener. Elle kurulumda "Add python.exe to PATH" seçeneğini işaretle. |
| Pencere açılmıyor | Edge/Chrome kurulu mu bak; yoksa varsayılan tarayıcıda sekme açılır. `python ruzgarmc.py --debug` ile hata çıktısını gör. |
| Oyun açılmıyor | Ana sayfadaki **Log** sekmesine veya `instances/<id>/logs/launcher-latest.log` dosyasına bak. Genellikle eksik indirme veya yetersiz RAM'dir. |
| Java indirilemiyor | Ayarlar → Oyun'dan kendi Java `bin` yolunu göster ya da Java 17/21 kur. |
| Forge/NeoForge kurulumu uzun sürüyor | Resmi yükleyici çalışır ve kütüphaneleri indirir; ilk seferde birkaç dakika sürebilir. Günlüğü İndirmeler sayfasından izleyebilirsin. |
| Mod aramada sonuç yok | Mod o sürüm/yükleyici için yayınlanmamış olabilir; farklı sürüm veya yükleyiciyle (ör. Fabric) dene. |
| "Aktif indirme varken temizlik yapılamaz" | Ayarlar → Depolama'daki temizliği tüm indirmeler bittikten sonra yap. |
| İndirmeler yavaş / kopuyor | Ayarlar → Ağ'dan eşzamanlı indirme sayısını düşür (ör. 4). Yarım kalan dosyalar sonraki denemede devam eder. |
| Android: "Uygulama yüklenemedi" | APK yalnızca `arm64-v8a` (64-bit ARM) içindir. Telefon ayarlarından bu kaynağa bilinmeyen uygulama yükleme iznini ver; APK'nın indiği dosyanın `RuzgarMC-Android-2.0.0-arm64.apk` olduğundan emin ol. |
| Android: oyun açılmıyor / siyah ekran | RuzgarMC Android'de oyun başlatma FCL tarafından yapılır; FCL ayarlarından renderer (GL4ES / VirGL / Zink / MobileGlues) ve cihaz sürücüsü seçeneklerini dene, FCL belgelerine ve günlüklere bak. |

Tanılama bilgilerini **Ayarlar → Gizlilik ve Veriler → Tanılama bilgilerini kopyala** ile alıp hata bildirimlerine ekleyebilirsin.

---

## Proje Yapısı

```text
ruzgarmc.py           Giriş noktası: yerel sunucu + uygulama penceresi + eski CLI
ruzgarmc_engine.py    Çekirdek: manifest, indirme, doğrulama, kütüphaneler, varlıklar,
                      Java tespiti/indirme, yükleyiciler (Fabric/Quilt/Forge/NeoForge), başlatma
ruzgarmc_mods.py      Modrinth arama, bağımlılık çözümü, kurulu mod yönetimi
ruzgarmc_server.py    Uygulama durumu, iş kuyruğu, HTTP API ve statik dosya sunucusu
web/
├── index.html        Arayüz iskeleti
├── style.css         Tema ve bileşen stilleri
├── favicon.svg
├── app.js            Olaylar, eylemler
└── js/
    ├── core.js       Yardımcılar, durum, API, işler, tema, arka plan
    ├── views.js      Sayfalar: Ana Sayfa, Modlar, Sunucular, Sürümler, İndirmeler
    ├── modals.js     Ayarlar, örnek oluşturma/düzenleme, onay pencereleri
    └── modbrowser.js Mod tarayıcısı (Modrinth)
RuzgarMC.bat          Windows başlatıcı (Python yoksa kurulum yönlendirmesi)
RuzgarMC.sh           Linux / macOS başlatıcı
RuzgarMC.spec         PyInstaller tanımı: tek dosyalık RuzgarMC.exe (web/ gömülü)
installer/
├── make_icon.py      RuzgarMC.ico üretir (Pillow)
├── RuzgarMC.iss      Inno Setup kurulum betiği (RuzgarMC-Setup-<sürüm>.exe)
└── version_info.txt  Windows exe sürüm bilgisi
docs/                 Tanıtım ve indirme sitesi (GitHub Pages: main /docs)
├── index.html        Ana sayfa (SEO, OG, JSON-LD, özellikler, galeri, indirme, SSS)
├── 404.html          Özel 404 sayfası
├── robots.txt, sitemap.xml, .nojekyll
└── assets/           style.css, site.js, logo.svg, og-cover.jpg, icon-*.png,
                      screenshots/ (home, mods, versions, edit-version, storage — .webp)
tools/
└── configure_site.py Kullanıcı adı / depo / sürüm bağlantılarını siteye işler
.github/workflows/release.yml   Etiketlenince exe + setup.exe + portable zip üretip Releases'e yükler
ruzgar-pixel/RuzgarMC-Android  Ayrı depo: Android APK (Fold Craft Launcher çatalı, GPL-3.0)
```

### Yerel API (özet)

Arayüz aynı sunucudaki `/api/*` uçlarını kullanır: `bootstrap`, `jobs`, `versions`, `loaders`, `mods`, `mods/search`, `mods/project`, `mods/install`, `mods/toggle`, `mods/remove`, `instances/create|select|update|delete`, `launch`, `launch/stop`, `jobs/cancel`, `servers/add|remove`, `storage`, `storage/clear`, `worlds`, `screenshots`, `logs`, `open-folder`, `config`, `update-check`, `quit`. Sunucu yalnızca `127.0.0.1` adresini dinler.

---

## Lisans ve Yasal Not

Bu proje **MIT Lisansı** ile yayınlanmıştır — ayrıntılar için [LICENSE](LICENSE).

Android sürümü (`ruzgar-pixel/RuzgarMC-Android`), **GNU GPL-3.0** lisanslı [Fold Craft Launcher](https://github.com/FCL-Team/FoldCraftLauncher) projesinin çatalıdır ve GPL-3.0 altında dağıtılır; kaynak kodu aynı depoda herkese açıktır. FCL, HMCL, Amethyst-Android ve diğer üçüncü taraf bileşenlerin telif ve lisans bildirimleri ilgili depoda korunmaktadır. Android APK'sı FCL ekosisteminin oyun başlatma yığınını kullanır; RuzgarMC adı, simgeleri ve tema renkleri bu projeye özeldir.

Minecraft, Mojang Studios'un ticari markasıdır. Bu proje Mojang veya Microsoft ile bağlantılı değildir. Oyun dosyaları Mojang'ın resmi sunucularından, modlar Modrinth'ten, yükleyiciler Fabric / QuiltMC / Forge / NeoForged ekiplerinin resmi kaynaklarından indirilir. Çevrimdışı (offline) hesap desteği yalnızca kendi sunucun ve yerel kullanım içindir.
