# RuzgarMC Launcher 2.4.2

Kendi sunucun, bilgisayarın ve telefonun için tasarlanmış modern Minecraft başlatıcısı. Koyu mor / neon cam arayüzü, tek tıkla oyun başlatma, **tüm Minecraft sürümlerinde mod kurulumu** (Fabric, Forge, Quilt, NeoForge — Modrinth üzerinden), **otomatik Java indirme**, Windows ve macOS (Apple Silicon / Intel) için masaüstü paketleri, Android için Fold Craft Launcher tabanlı beta APK ve iPhone / iPad için Amethyst tabanlı beta IPA.

> Windows için hazır **kurulum dosyası** (`RuzgarMC-Setup-2.4.2.exe`) Python istemez. Kaynak koddan çalıştırmak için tek gereksinim Python 3'tür (ekstra paket gerekmez). Java, oyun dosyaları, kütüphaneler ve varlıklar ilk başlatmada bu bilgisayara otomatik indirilir.
>
> **macOS (beta):** `RuzgarMC-macOS-arm64-2.4.2.zip` (Apple Silicon; universal2 — Intel'de de çalışır) ve `RuzgarMC-macOS-x86_64-2.4.2.zip` (Intel) — imzasız `.app` paketleri. Ayrıntılar: [macOS (beta)](#macos-beta).
>
> **Android (beta, 2.3.0):** Telefon ve tabletler için `RuzgarMC-Android-2.3.0-arm64.apk` (165,4 MB) — Android 8.0+, arm64-v8a. Masaüstü 2.4.0+ sürümlerindeki Forge sunucu desteği Android sürümünde yoktur (telefonda sunucu barındırma yapılmaz); Android 2.3.0'da kaldı. Dikey mor / neon ana ekran, hızlı erişim karoları, Haberler, **Sunucular ekranı** (kayıtlı sunucular, canlı durum, tek dokunuşla katıl, her sunucu kartında **Mod Ekle**), açılışta **"RuzgarMC'nin yeni sürümü geldi!"** penceresi (**Güncelle** / **Websitesine git ve yükle**) ve indirme ekranında yüzde, hız, geçen süre, kalan süre. Google Play sürümü (`com.ruzgar.mc`) için imzalı AAB hazırlığı tamamlandı; mağaza yüklemesi henüz yapılmadı — ayrıntılar: [Google Play hazırlığı](#google-play-hazırlığı). Ayrıntılar: [Android (beta)](#android-beta).
>
> **iOS (beta):** iPhone / iPad için `RuzgarMC-iOS-2.0.0.ipa` (180 MB) ve TrollStore varyantı `RuzgarMC-iOS-2.0.0-trollstore.tipa` — imzasız / yan yükleme (sideload), JIT gerekir. Ayrıntılar: [iOS (beta)](#ios-beta).

---

## Özellikler

- **Modern arayüz** — Koyu mor / neon cam teması, ikon kenar çubuğu, üst sekmeler, büyük "Oyna" düğmesi, canlı ilerleme ve günlük paneli. 5 vurgu rengi (Cyan, Mor, Pembe, Zümrüt, Gün Batımı), yıldız efektli arka plan.
- **Hesap (giriş / kayıt)** — Launcher açılışta tam ekran **Giriş Yap / Kayıt Ol** ekranı gösterir; hesap yalnızca bir kullanıcı adından oluşur (şifre yok, 3–16 karakter; harf, rakam, `_`). Kayıt olurken seçilen isim bu bilgisayarda ikinci kez alınamaz (büyük/küçük harf fark etmez; "Ruzgar" alınmışsa "ruzgar" reddedilir). Giriş yapan kullanıcının adı oyuncu adı (nick) olur ve oyun içinde/sunucularda bu adla görünür; oturum açıkken nick Ayarlar'dan değiştirilemez. Ayarlar → Hesap bölümünden hesap bilgisi görülür, **Çıkış Yap** ile giriş ekranına dönülür ve başka bir hesapla giriş yapılabilir. Hesaplar oyun klasöründeki `accounts.json` dosyasında saklanır (şifresiz düz isim listesi + açık oturum). **Dürüst sınır:** Bu sürümde hesaplar ve isim tekilliği yalnızca bu bilgisayar/oyun klasörü içindir; farklı bir bilgisayarda aynı ismi başka biri seçebilir. İsimlerin dünya çapında tekil olması için uzak bir hesap sunucusu (barındırılan backend) gerekir; bu depoda sunucu tarafı yoktur.
- **Tüm sürümler** — Mojang manifestindeki tüm resmi sürümler (bu sürümde 936: kararlı, snapshot, eski beta/alpha). Sürümler sayfasından tek tıkla **İndir** (sadece dosyaları indir) veya **Oyna** (indir + başlat).
- **Her sürümle örnek** — Yeni örnek oluştururken Minecraft sürümü açılır listeden (Kararlı / Snapshot / Eski Beta-Alpha gruplu) seçilir; 1.21.11, 1.20.1, 1.12.2, 1.7.10 dâhil hepsi seçilebilir. **Örnek Ayarları**'ndan örneğin Minecraft sürümü, mod yükleyicisi ve yükleyici sürümü sonradan da değiştirilebilir.
- **Mod yükleyicileri** — Vanilla, **Fabric**, **Forge**, **Quilt**, **NeoForge** (1.20.1 için 47.1.x serisi dâhil). Seçtiğin Minecraft sürümüne uygun yükleyici sürümleri otomatik listelenir (Forge/NeoForge resmi yükleyici ile kurulur).
- **İçerik yönetimi (Modrinth + yerel dosya)** — İçerik sayfasındaki sekmelerden **mod, mod paketi (.mrpack), kaynak paketi, shader, veri paketi ve eklenti** kurulur. Modrinth araması hedefin Minecraft sürümü ve yükleyicisiyle (Fabric / Forge / Quilt / NeoForge; eklentilerde Paper) süzülür; tek tıkla kurulur, **zorunlu bağımlılıklar otomatik** indirilir. Bilgisayarındaki `.jar` / `.zip` / `.mrpack` dosyasını da yükleyebilir, kurulu içeriği devre dışı bırakabilir (`<klasör>` ↔ `<klasör>-disabled/`), silebilir veya Modrinth sayfasını açabilirsin. Mod paketleri kendi yükleyicisiyle **yeni bir örnek** olarak kurulur; mod tarayıcısına `Ctrl+K` ile her yerden ulaşılır.
- **Yerel sunucular (Vanilla / Paper / Fabric / Forge) + sunucu içeriği** — Sunucular sayfasından kendi Minecraft sunucunu oluştur: sürüm, yazılım, port, RAM, MOTD, oyuncu sayısı, oyun modu, zorluk, **online mod** (kapalıyken offline/cracked), **beyaz liste** ve EULA onayı. Sunucuyu başlat/durdur, canlı **konsoldan** komut gönder (`list`, `op`, `whitelist add`, `stop` …), günlüğü izle, ayarları düzenle, klasörünü aç. **Forge sunucuları (1.12.2 dâhil):** Forge yazılımını seçtiğinde ilk başlatmada uygun Java (1.12.2 için Java 8, 1.20.1 için Java 17, 1.21.1 için Java 21 …) ve Forge yükleyicisi indirilir, `--installServer` ile kurulur (geçici ağ zaman aşımlarına karşı 3 deneme) ve sunucu başlatılır; 1.12.2 ve öncesi eski yükleyicilerin bozuk `launcher.mojang.com` adresi yerine vanilla sunucu jar'ı Mojang'ın güncel adresinden `minecraft_server.<sürüm>.jar` olarak hazırlanır. **Fabric** yalnızca Minecraft 1.14 ve sonrasını destekler; 1.12.2 gibi eski sürümlerde Fabric seçilemez, arayüz ve sunucu Forge'u önerir. **Sunucu içeriği:** Paper sunuculara **eklenti** (plugins), Fabric ve Forge sunuculara **sunucu modu** (mods), hepsine **veri paketi** (datapack, `<sunucu>/<dünya>/datapacks`) kurulabilir; sunucu kartındaki **İçerik** düğmesi İçerik sayfasını o sunucuya hedefler (Modrinth araması sunucunun sürümüne ve yükleyicisine göre süzülür, zorunlu bağımlılıklar otomatik indirilir; ayrıca `.jar` dosyası elle yüklenebilir). Sunucu kartlarındaki **Mod Ekle** düğmesi her sunucuda görünür: Forge veya Fabric sunucusunda doğrudan o sunucuya hedefli mod tarayıcısını açar; Vanilla / Paper sunucuda "Mod eklemek için Forge veya Fabric gerekli" rehberini gösterir — bu sunucuyu **Forge'a dönüştür** (1.12.2 dâhil; dünya ve veri paketleri korunur, Paper eklentileri çalışmaz, ilk başlatmada Forge yükleyicisi kurulur), **Fabric'e dönüştür** (yalnızca 1.14+), **yeni Forge / Fabric sunucu oluştur** ya da Paper'da **eklenti ekle**. Sunucu çalışırken dönüştürme kapalıdır. Sunucu çalışırken yapılan içerik değişikliklerinde "yeniden başlatma gerekli" uyarısı çıkar. Android / iOS'ta sunucu barındırma yoktur. İlk başlatmada Java ve sunucu dosyaları otomatik indirilir (internet gerekir).
- **Karakter skini** — Ayarlar → Hesap bölümünden 64×64 (veya eski 64×32) PNG skin yükle; önizlemesini gör, değiştir veya kaldır. Skin, modlu örneklerde (Fabric / Forge / Quilt / NeoForge) **CustomSkinLoader** modu ile gösterilir; mod eksikse ilk oyunda arka planda otomatik kurulur. Vanilla örneklerde özel skin gösterilemez (oyun içi varsayılan görünüm kullanılır).
- **Ekran görüntüleri** — Ana sayfadaki **Ekran Görüntüleri** sekmesine PNG/JPEG dosyası sürükle-bırak, dosya seç veya panodan yapıştır (`Ctrl+V`); yüklenen görüntüler örneğin `screenshots/` klasörüne kaydedilir, galeride gösterilir ve tek tıkla kaldırılabilir.
- **Otomatik Java** — Her sürümün istediği Java bileşeni (Java 8 / 17 / 21 / 25 …) sistemde yoksa Mojang'ın resmi çalışma zamanı indirilir ve `runtimes/` altında saklanır. Yine de istersen Ayarlar → Oyun'dan kendi Java yolunu gösterebilirsin.
- **Örnekler (instances)** — Her örnek kendi modlarını, dünyalarını, ayarlarını ve ekran görüntülerini ayrı bir klasörde tutar. Aynı sürümün modlu ve modsuz hali bir arada durabilir. Örnek Ayarları'ndan sürüm veya yükleyici değiştirildiğinde mevcut modlar silinmeden devre dışı bırakılır (`mods-disabled/`); dünyalar, ayarlar ve kaynak paketleri korunur, yeni sürüm ilk oyunda otomatik indirilir.
- **Sunucular** — Sık girdiğin uzak sunucuları kaydet, düzenle, sil; ana sayfadaki hızlı bağlantı alanından veya Sunucular sayfasından tek tıkla katıl (modern sürümlerde Quick Play, eski sürümlerde `--server`). **Canlı durum (ping):** kayıtlı sunucular Minecraft Server List Ping ile sorgulanır; kartlarda Çevrimiçi / Çevrimdışı, sürüm, oyuncu sayısı (dolu/kapasite), gecikme (ms) ve MOTD görünür (12 saniyelik önbellek, 15 saniyede bir otomatik yenileme; yerel sunucular yalnızca çalışırken sorgulanır, durunca "Sunucu durduruldu" yazar). Aynı sayfada kendi yerel sunucularını oluşturup yönetebilir, sunucuya eklenti / mod / veri paketi kurabilirsin (yukarıya bak). Uzak sunucu kartlarındaki **İstemci Modları** düğmesi, o sunucuya bağlanırken kullanılacak modları seçili örneğe (istemciye) kurmak için Modrinth tarayıcısını açar; başlıkta uzak sunucu adı ve seçili örnek görünür, "Uzak sunucuya dosya yüklenemez" uyarısı çıkar (uzak sunucuya dosya yüklenemez; sunucu sahibi panelden/FTP'den kurar). Sunucular sayfasındaki **SMP nasıl açılır?** düğmesi 4 adımlı rehber açar: yerel sunucuyu oluşturup başlatma, modları sunucuya ve istemciye ekleme, arkadaşını bağlama (aynı Wi-Fi'de `IP:25565`, farklı şehirde Radmin VPN / ZeroTier / Tailscale veya port yönlendirme) ve güvenlik (online mod kapalı, beyaz liste + `whitelist add`).
- **İndirmeler** — Aktif işler, hız, kalan dosya sayısı, iptal ve ayrıntılı günlük. Kaldığı yerden devam eden (resume) ve SHA-1 doğrulamalı indirme.
- **Ayarlar** — Genel, Görünüm, Hesap (hesap bilgisi, çıkış yapma, karakter skini), Güncellemeler (GitHub Releases kontrolü), Oyun (RAM, çözünürlük, Java), Ağ (eşzamanlı indirme ve internet isteyen özelliklerin listesi), **Depolama** (önbellek / natives / günlük temizliği, önbellek sınırı), Gizlilik, Yapay Zekâ (akıllı öneriler), Hakkında.
- **Uygulama içi güncelleme** — Açılışta (giriş yapıldıktan sonra) GitHub Releases üzerinden en son sürüm kontrol edilir; yeni sürüm varsa ekrana **"RuzgarMC'nin yeni sürümü geldi!"** penceresi gelir: sürüm numaraları (`v2.3.0 → v2.4.0`), paket boyutu ve sürüm notlarıyla birlikte **Güncelle**, **Websitesine git ve yükle** ve **Sonra** düğmeleri. **Güncelle** indirme/bekleme ekranını açar: yüzde çubuğu, indirilen boyut, hız, **geçen süre** ve **kalan süre** canlı güncellenir; ekranı arka plana alabilir (üstteki bildirimden `%` ile geri açabilir) ya da iptal edebilirsin. İndirme bitince **Şimdi kur (yeniden başlat)** ile RuzgarMC kapanır, kurulum sessizce çalışır ve yeni sürüm otomatik açılır. **Websitesine git ve yükle** tarayıcıda sitenin indirme bölümünü (`#indir`) açar. Otomatik pencere Ayarlar → Genel'den kapatılabilir; elle kontrol ve paket boyutlarıyla birlikte güncelleme düğmesi Ayarlar → Güncellemeler'dedir. İndirme sürerken uygulama kapanıp açılırsa iş kaldığı yerden (resume) devam eder ve bekleme ekranı yeniden açılır.
- **Bağımlılıksız** — Yalnızca Python standart kütüphanesi + HTML/CSS/JS. `pip install` yok, derleme adımı yok.
- **Android (beta)** — [Fold Craft Launcher](https://github.com/FCL-Team/FoldCraftLauncher) tabanlı, RuzgarMC adı / simgesi / mor temasıyla yeniden markalanmış ayrı APK (`RuzgarMC-Android-2.3.0-arm64.apk`). Uygulama, PC'deki mor / neon tasarımı taşıyan dikey bir ana ekranla açılır: R logosu, başlık, arama / bildirim / ayarlar, "Önerilen" (Fabric 1.21.11) kartı ve Oyna düğmesi, 3×2 hızlı erişim karoları (Sürümler, Modlar, Skinler, Ayarlar, Hesap, Dosyalar), Haberler, alt gezinme çubuğu. **Sunucular ekranı** (`RuzgarServersActivity`) ana ekranda geniş **Sunucular** karosuyla açılır: kayıtlı sunucular listesi, katılım sürümü seçici, ekle / düzenle / sil, **canlı durum** (Çevrimiçi / Çevrimdışı, MOTD, sürüm, oyuncu sayısı, ping), tek dokunuşla **Katıl** ve her kartta **Mod Ekle**. 2.3.0 ile: açılışta yeni sürüm varsa **"RuzgarMC'nin yeni sürümü geldi!"** penceresi çıkar (**Güncelle** / **Websitesine git ve yükle** / **Sonra**); indirme ekranında yüzde, indirilen boyut, hız, geçen süre ve kalan süre görünür. **Dürüst sınır:** Telefonda sunucu barındırma ve sunucu tarafına mod / eklenti / veri paketi kurma yoktur; Android'deki **Mod Ekle** yalnızca o sunucuya katılırken kullanılacak istemci modu listesini tutar ve Modlar sayfasına yönlendirir. Sunucu tarafı modlar PC'deki RuzgarMC → Sunucular → Mod Ekle ile kurulur. Sürüm yönetimi, Java çalışma zamanları, mod kurulumu ve oyunu başlatma FCL çekirdeğinden gelir; karoların açtığı oyun / mod sayfaları FCL'nin yatay arayüzünü kullanır ve PC sürümündeki Python arayüzü Android'de yoktur.
- **iOS (beta)** — [Angel Aura Amethyst](https://github.com/AngelAuraMC/Amethyst-iOS) (Amethyst-iOS) tabanlı, RuzgarMC adı / simgesiyle yeniden markalanmış imzasız IPA (`com.ruzgarpixel.ruzgarmc-2.0.0-ios.ipa` ve TrollStore için `-trollstore.tipa`). iPhone / iPad'de Java Edition'ı çalıştırır; App Store'dan kurulamaz, yan yükleme (TrollStore / AltStore / SideStore / StikDebug) ve JIT gerektirir. PC sürümündeki Python arayüzü iOS'ta yoktur.

---

## Hızlı Başlangıç

### Windows

**Hazır kurulum (önerilen):** GitHub **Releases** sayfasından `RuzgarMC-Setup-2.4.2.exe` dosyasını indir, çift tıkla, **Kur** de. Kurulum Python gerektirmez; masaüstü ve başlat menüsü kısayolu oluşturur, sonunda launcher'ı açar. Kaldırma: **Ayarlar → Uygulamalar → RuzgarMC → Kaldır**. Oyun dosyaların ve modların (`%APPDATA%\.ruzgarmc`) kaldırmada silinmez.

**Taşınabilir sürüm:** `RuzgarMC-Portable-2.4.2.zip` dosyasını indir, bir klasöre çıkar, içindeki `RuzgarMC.exe` dosyasına çift tıkla. Kurulum ve Python gerekmez.

**Kaynak koddan çalıştırma:** Bu klasördeki **`RuzgarMC.bat`** dosyasına çift tıkla. Python kurulu değilse betik sana **winget ile tek tuşla kurulum** önerir (veya python.org indirme sayfasını açar). Kurulumdan sonra `RuzgarMC.bat` dosyasına tekrar çift tıkla.

Başlatıcı, Edge veya Chrome'u çerçevesiz bir **uygulama penceresi** olarak açar. Chromium tabanlı tarayıcı yoksa varsayılan tarayıcıda sekme açılır. İlk açılışta en son kararlı sürümle bir örnek otomatik oluşturulur; **Oyna**'ya basınca Java ve oyun dosyaları otomatik indirilir.

Manuel çalıştırma:

```bat
python ruzgarmc.py
```

### macOS (beta)

**Hazır paket:** Releases sayfasından mimarine uygun ZIP'i indir: Apple Silicon (M1/M2/M3/M4…) için `RuzgarMC-macOS-arm64-2.4.2.zip` (universal2 derleme; Intel'de de çalışır), Intel için `RuzgarMC-macOS-x86_64-2.4.2.zip`. ZIP'i çıkar, içindeki `RuzgarMC.app` uygulamasını `Applications` klasörüne sürükle. Paket Python, Java veya ek bir araç istemez; `web/` arayüzü uygulamanın içine gömülüdür. macOS 11 (Big Sur) veya üzeri gerekir.

Paket **imzasız** (ad-hoc) olduğu için ilk açılışta macOS "geliştirici doğrulanamadı" uyarısı verebilir. `RuzgarMC.app`'e sağ tık → **Aç** → **Aç** de ya da Terminal'de `xattr -dr com.apple.quarantine /Applications/RuzgarMC.app` çalıştır. Başlatıcı sistemdeki Chrome, Edge, Chromium veya Brave tarayıcılarından birini çerçevesiz uygulama penceresi olarak açar; hiçbiri yoksa varsayılan tarayıcıda sekme açar. Oyun klasörü `~/.ruzgarmc` altında tutulur.

macOS paketi `.github/workflows/macos.yml` ile GitHub Actions'ın `macos-15-intel` runner'ında x86_64 ve universal2 (arm64 + x86_64 dilimli; arm64 paketi olarak paketlenir) olarak derlenir; `workflow_dispatch` ile `macos-26` arm64 runner'ı da seçilebilir; `RuzgarMC.spec` aynı kaynaktan Windows'ta `RuzgarMC.exe`, macOS'te `RuzgarMC.app` üretir.

### Linux / macOS (kaynak koddan)

```sh
chmod +x RuzgarMC.sh
./RuzgarMC.sh
# veya
python3 ruzgarmc.py
```

### Android (beta)

**Hazır APK:** GitHub Releases sayfasından **`RuzgarMC-Android-2.3.0-arm64.apk`** (165,4 MB) dosyasını indir; telefonda bilinmeyen kaynaklardan yükleme iznini ver ve kur. Gereksinim: Android 8.0 (API 26) veya üzeri, arm64-v8a (64-bit) cihaz.

RuzgarMC Android, [Fold Craft Launcher](https://github.com/FCL-Team/FoldCraftLauncher) (FCL) projesinin **GPL-3.0** lisanslı bir çatalıdır: uygulama adı **RuzgarMC**, sürümü `2.3.0` (versionCode `20300`), simgeleri, logosu ve mor tema renkleri RuzgarMC markasına göre değiştirilmiştir. Uygulama Splash ekranından sonra **dikey RuzgarMC ana ekranı** (`RuzgarHomeActivity`) ile açılır: R logosu, "RuzgarMC / Minecraft'ın en iyi hali!" başlığı, arama / bildirim / ayarlar düğmeleri, "Önerilen" (Fabric 1.21.11) kartı ve Oyna düğmesi, 3×2 hızlı erişim karoları (Sürümler, Modlar, Skinler, Ayarlar, Hesap, Dosyalar), Haberler ve alt gezinme çubuğu (Ana Sayfa, Sürümler, Modlar, Profil). Ana ekrandaki Oyna seçili sürümü başlatır; karolar FCL'nin ilgili sayfasını açar. Geniş **Sunucular** karosu ve **Sunucular ekranı** (`RuzgarServersActivity`, dikey) vardır: kayıtlı sunucuları listeler, katılım sürümünü seçmeye izin verir, sunucu ekleme / düzenleme / silme ve **canlı durum** (Minecraft Server List Ping: Çevrimiçi / Çevrimdışı, MOTD, sürüm, oyuncu sayısı, ms) gösterir; **Katıl** seçili sürümle sunucuya bağlanır. **2.3.0 yenilikleri:** (1) Ana ekran açıldığında yeni sürüm varsa ekrana bir kez **"RuzgarMC'nin yeni sürümü geldi!"** penceresi gelir: sürüm numaraları, paket boyutu, sürüm notları ve **Güncelle** / **Websitesine git ve yükle** / **Sonra** düğmeleri. Güncelleme ekranında yüzde çubuğu, indirilen boyut, hız, geçen süre ve kalan süre canlı güncellenir; iptal edilebilir. (2) Sunucular ekranında her sunucu kartında ve ayrıntı penceresinde **Mod Ekle** vardır: o sunucuya katılırken kullanılacak istemci modu adlarını listeler (en fazla 20, cihazda saklanır), Modlar sayfasına yönlendirir. **Dürüst sınır:** Telefonda sunucu barındırma ve sunucuya mod / eklenti / veri paketi kurma yoktur; bu içerikler PC'deki RuzgarMC → Sunucular → Mod Ekle (Vanilla / Paper'ı Fabric'e dönüştürme dâhil) ile kurulur. Android'deki Mod Ekle yalnızca istemci modu kontrol listesidir; mod dosyalarını Modlar sayfasından indirirsin. FCL sayfaları yatay yönelimde kalır; MainActivity'de geri tuşu dikey ana ekrana döner. **Google Play sürümünde uygulama içi APK indirme/kurma kapalıdır**; güncelleme penceresi Play Store'u işaret eder. Sürüm indirme, Java çalışma zamanları (8 / 17 / 21 / 25), mod yönetimi, kontrol düzeni ve oyunu başlatma FCL'nin Amethyst / HMCL çekirdeği tarafından yapılır. PC sürümündeki Python tabanlı arayüz ve özellik seti Android'de birebir yoktur; oyun / mod sayfaları FCL arayüzüdür.

- Kaynak kod: https://github.com/ruzgar-pixel/RuzgarMC-Android
- Paket adı: `com.tungsten.fcl.debug` — beta, hata ayıklama (debug) anahtarıyla imzalanmıştır (2.0.0 ile aynı imza sertifikası; 2.0.0 kurulu cihazın üzerine doğrudan güncellenebilir). Google Play sürümü ayrı paket adıyla (`com.ruzgar.mc`) yayınlanır.
- APK: 173.382.272 bayt (165,4 MB), SHA-256 `5befb336026228f89cba9992679ee2a19bae2927335868b5f28afb0a23e80b38`, yalnızca `arm64-v8a` (36 yerel kütüphane); fork `main` `7716baa` üzerinden GitHub Actions `Build` run `50852638497` arm64 işiyle derlendi. FCL'nin GitHub Actions matrisi `all`, `arm`, `x86`, `x86_64` mimarilerini de derleyebilir; diğer mimari işlerindeki hatalar arm64 çıktısını etkilemez.
- Yeniden derleme: `RuzgarMC-Android` deposunda **Actions → Build → Run workflow** (`assemblefordebug`); çıktı `FCL-fordebug-2.3.0-<abi>.apk` olarak artifact'e yüklenir
- Ana ekran davranışı: **Oyna** seçili sürüm yoksa Sürümler sayfasını açar; **Önerilen** kartındaki ok seçili sürümü yönetmeye (yoksa Sürümler'e) gider; **Tümünü Gör** ve **Haberler** GitHub Releases notlarını gösterir; zil simgesi güncelleme + son haber bildirimlerini açar; büyüteç sayfa / sürüm / haber arama penceresini açar; **Sunucular** karosu sunucu ekranını açar. Sunumdaki tüm metinler Türkçe sabittir.
- Sınırlar: dikey ana ekran, Sunucular ekranı, canlı ping, Mod Ekle ve güncelleme penceresi/indirme süresi bu ortamda fiziksel Android cihaz / emülatörde çalıştırılmadı (Android SDK / cihaz yok); APK/AAB GitHub Actions derlemesi ve statik incelemeyle doğrulanır. FCL'nin oyun içi sayfaları yataydır; PC'deki sunucu yöneticisi (sunucu barındırma), CustomSkinLoader hattı ve Python web arayüzü Android'de birebir yoktur.

### Google Play hazırlığı

Google Play mağazası için ayrı bir yayın hattı kuruldu; **mağaza yüklemesi henüz yapılmadı** (Play Console hesabı, 25 $ kayıt, kimlik doğrulama ve AAB yükleme kullanıcıya ait adımlardır).

- **Paket ve sürüm:** Play sürümü `com.ruzgar.mc` paket adıyla ayrı bir uygulama olarak imzalanır (`RuzgarRelease` signingConfig; beta APK'sı `com.tungsten.fcl.debug` olarak kalır). `versionCode 20300`, `versionName 2.3.0`, `compileSdk`/`targetSdk` **36** (Play'in 31 Ağustos 2026'dan itibaren zorunlu tuttuğu API seviyesi), `minSdk 26`.
- **İmzalı AAB:** Fork deposunda `.github/workflows/play-aab.yml` (**Actions → Play Store AAB → Run workflow** veya `v*` etiketi) tüm ABI'leri içeren AAB'yi (`bundleRelease`) derler, keystore'u `RUZGAR_KEYSTORE_BASE64` secret'ından çözer, imzayı `jarsigner` ile doğrular ve `RuzgarMC-play-aab` artifact'ini yükler. GitHub secret'ları (`RUZGAR_KEYSTORE_BASE64`, `RUZGAR_KEYSTORE_PASSWORD`, `RUZGAR_KEY_ALIAS`, `RUZGAR_KEY_PASSWORD`) tanımlıdır. Son doğrulanan derleme run `50873826842` (commit `7716baa`, 2.3.0): `FCL-release.aab` 339.888.320 bayt ≈ 324,1 MB, SHA-256 `8818fd77…c54b0fa8`; statik incelemede paket `com.ruzgar.mc`, `versionCode 20300` / `versionName 2.3.0`, `minSdk 26` / `targetSdk 36` / `compileSdk 36`, dört ABI (arm64-v8a, armeabi-v7a, x86, x86_64), `META-INF/RUZGAR.RSA` (`jarsigner -verify` → jar verified; sertifika SHA-256 `A7:78:58:…:02:04` upload key ile aynı), `RuzgarHomeActivity` / `RuzgarServersActivity` / `RuzgarServerPing` / `RuzgarServersStore` / `RuzgarUpdateManager` sınıfları ve `REQUEST_INSTALL_PACKAGES` izninin **olmadığı** doğrulandı (`MANAGE_EXTERNAL_STORAGE` hâlâ var). 2.3.0'daki açılış güncelleme penceresi ve Mod Ekle akışı Play build'inde de vardır; Play build'inde güncelleme penceresi Play Store mesajı gösterir. İlk açılış izin/karşılama metinleri (`splash_agreement`, `splash_permission_msg`, `splash_title`, TR + EN) RuzgarMC markasıyla güncellendi; `values-vi` içindeki yanlış `Fold Craft Launcher` uygulama adı kaldırıldı.
- **Yükleme anahtarı:** `C:\Users\ruzga\Documents\RuzgarMC-Play\ruzgar-release.jks` (alias `ruzgar`, parolalar `CREDENTIALS.txt` içinde, SHA-256 `A7:78:58:52:94:60:52:2F:E6:8A:71:85:F4:2E:F4:D4:1F:1B:6C:33:9F:5C:71:92:FA:E2:AD:7F:0F:A1:02:04`). Bu klasör repo dışında tutulur ve yedeklenmelidir; Play App Signing ile cihazlara giden yayın imzası Google'da oluşturulur.
- **Play politikası uyumu:** Play build'inde uygulama içi APK indirme/kurma kapalıdır (`RuzgarUpdateManager.isPlayBuild`; "Güncellemeler" menüsü Play'i işaret eder), `REQUEST_INSTALL_PACKAGES` izni release manifestinden kaldırılır (`FCL/src/release/AndroidManifest.xml`), açılış reklamı/tanıtımı (`QuarkPromo`) kapatılmıştır. **Açık risk:** Manifest'te `MANAGE_EXTERNAL_STORAGE` (Tüm dosyalara erişim) izni kalır — FCL oyun dosyalarını `/sdcard/FCL` altında tuttuğu ve izin verilmezse açılmadığı için. Play bunun için zorunlu izin beyanı ister ve oyun başlatıcılar Google'ın izin verilen kullanım listesinde yoktur; beyan metni, alternatif kapsamlı depolama planı ve diğer izinler (VPN, mikrofon) `play-store/play-console-rehberi.md` bölüm 6.7 ve 8'de anlatılır.
- **Mağaza paketi (`play-store/`):** `magaza-metinleri.md` (TR/EN başlık, kısa/tam açıklama, sürüm notları), `play-console-rehberi.md` (adım adım Play Console rehberi, veri güvenliği / içerik derecelendirmesi / hedef kitle cevapları, riskler), `gizlilik-politikasi.html`, `gorseller/` (512×512 ikon, 1024×500 öne çıkan grafik, 1080×1920 6 telefon görüntüsü). Gizlilik politikası sitede de yayında: `https://ruzgar-pixel.github.io/RuzgarLauncher/gizlilik.html`.
- **Dürüst sınırlar:** Telefon görüntüleri `mobile-onizleme/` HTML mockup'larından üretilmiş tanıtım görselleridir (gerçek cihaz ekran görüntüsü değil; Play AAB'sindeki ekranları temsil eder). Play AAB'si yalnızca GitHub Actions derlemesi ve statik incelemeyle doğrulandı; gerçek cihazda API 36 edge-to-edge davranışı, Sunucular ekranı, ping ve oyun başlatma test edilmedi. İnceleme riskleri (marka, çevrimdışı hesap modu, mockup ekran görüntüleri ve özellikle zorunlu izin beyanı gerektiren `MANAGE_EXTERNAL_STORAGE` / Tüm dosyalara erişim izni) rehberde açıkça listelendi.

**Oyun içi kontroller (FCL kontrol sistemi):**

- **Yürüme:** Sol altta 4 yönlü D-pad (▲ ▼ ◀ ▶ = W / S / A / D) ve eğilme için `Shift`; koşma için yön kontrolcüsünün düzenleyicisinden `Swipe Sprint` veya `Can Lock` açılabilir. Analog joystick istenirse `Direction Controller Styles` içinden `Rocker` tipi seçilebilir.
- **Tıklama:** Sağ tarafta `×` = sol tık (saldırı / kırma / blok koyma), `○` = sağ tık (kullan / etkileşim), `■` = zıplama (`Space`). Ayrıca `E` envanter, `Q` eşya atma, `▼` eğilme, `Esc`, `F3`, `T` sohbet, `Input`, `Enter`, `BackSp` butonları vardır.
- **Konum ve boyut:** Oyun içinde yüzen RuzgarMC simgesine dokun → sol panel → **Edit Mode**; kontrolü seçip sürükleyerek taşı, köşe tutamaklarından büyüt/küçült. `Auto Fit Position` ve `Snap to Adjacent Controls Only` hizalama için; `Add Button` / `Add Direction Controller` yeni tuş eklemek için.
- **Şeffaflık:** Sol paneldeki **Controls Opacity** kaydırıcısı tüm kontrolleri %10–100 arasında saydamlaştırır. Ayrıca `Button Styles` / `Direction Controller Styles` içindeki renk seçicide alfa kanalı vardır; dolgu, çizgi ve yazı rengi ayrı ayrı saydam yapılabilir.
- **Fare ve performans (sağ panel):** `Mouse` bölümünde Click/Slide modu, hassasiyet ve imleç boyutu; `Debug` bölümünde `Sustained Performance Mode`, `Show FPS`, `Force Resolution Size` ayarları bulunur.

**Chunk / performans optimizasyonu:** FCL çekirdeğinde tek tuşlu bir "chunk optimizasyonu" anahtarı yoktur. Bunun yerine sürüm ayarlarından **OpenGL Implementation** (varsayılan `Krypton Wrapper`; diğerleri `MobileGlues`, `Kopper Zink`, `VGPU`, `Holy GL4ES`) ve bellek miktarı seçilir; Fabric kurulu sürümlere launcher içindeki Modrinth / CurseForge indirme sayfasının **Optimization** kategorisinden Sodium, Lithium, FerriteCore, ImmediatelyFast (chunk üretimi için C2ME) kurulabilir. Oyun içi video ayarlarında Render Distance ve Simulation Distance düşürülmeli, Graphics `Fast`, Particles `Minimal`, Mipmap `0–1` yapılmalı ve shader kapatılmalıdır. Sodium/Embeddium, `GL4ES` ve `VGPU` ile uyumsuz olabilir; bu durumda `MobileGlues`, `Krypton Wrapper` veya `Kopper Zink` kullanılmalıdır.

### iOS (beta)

**Hazır IPA:** GitHub Releases sayfasından iki dosyadan birini indir:

- `RuzgarMC-iOS-2.0.0-trollstore.tipa` (180 MB) — **TrollStore** kullanıyorsan bunu seç (JIT'i kendisi etkinleştirir; `platform-application` ve sandbox'sız JIT yetkileriyle imzalanmıştır).
- `RuzgarMC-iOS-2.0.0.ipa` (180 MB) — AltStore / SideStore / StikDebug / jailbreak ile yan yükleme için (sandbox içinde çalışır, JIT ayrıca etkinleştirilmelidir).

RuzgarMC iOS, [AngelAuraMC/Amethyst-iOS](https://github.com/AngelAuraMC/Amethyst-iOS) (Angel Aura Amethyst) projesinin **GPL-3.0** lisanslı bir çatalıdır: uygulama adı **RuzgarMC**, paket kimliği `com.ruzgarpixel.ruzgarmc`, URL şeması `ruzgarmc`, sürümü `2.0.0`, simgeleri ve logosu RuzgarMC markasına göre değiştirilmiştir. Sürüm yönetimi, Java çalışma zamanları (8 / 17 / 21 / 25), Fabric / Forge / Quilt kurulumu, özel kontroller ve oyunu başlatma Amethyst (Boardwalk / PojavLauncher soyu) çekirdeğinden gelir; PC sürümündeki Python arayüzü burada yoktur.

- Kaynak kod: https://github.com/ruzgar-pixel/RuzgarMC-iOS
- Gereksinim: iOS / iPadOS 14.0 veya üzeri, arm64 cihaz (iPhone 6s ve sonrası, iPad 5. nesil ve sonrası, iPad mini 4 ve sonrası, tüm iPad Pro'lar, iPod touch 7. nesil)
- **App Store'dan kurulamaz.** İmzasız (ad-hoc) beta derlemedir; yalnızca TrollStore ile `.tipa` dosyasını açarak ya da AltStore / SideStore / StikDebug ile yan yükleyerek kurulur.
- **JIT gerekir.** TrollStore dışındaki yöntemlerde oyunun açılması için JIT etkinleştirilmelidir (AltServer / SideStore / StikDebug eşleştirmesi ya da jailbreak). Ayrıntılı yönergeler için [Amethyst wiki](https://wiki.angelauramc.dev/wiki/getting_started/INSTALL.html#ios) ve [JIT SSS](https://wiki.angelauramc.dev/wiki/faq/ios/JIT.html) sayfalarına bakabilirsin (arayüzde uygulama adı RuzgarMC görünür).
- Yeniden derleme: `RuzgarMC-iOS` deposunda **Actions → RuzgarMC iOS Build → Run workflow**; GitHub'ın `macos-15` runner'ında `ldid`, GNU make, Zulu JDK 8 ve Xcode ile derlenir, JRE paketlerini (8 / 17 / 21 / 25) `assets.angelauramc.dev` adresinden indirir ve hem normal IPA'yı hem de TrollStore JIT yetkili `.tipa` dosyasını üretir. Derleme çıktıları `com.ruzgarpixel.ruzgarmc-2.0.0-ios.ipa` / `...-ios-trollstore.tipa` adıyla artefakt olarak yüklenir; Releases'te `RuzgarMC-iOS-2.0.0.ipa` ve `RuzgarMC-iOS-2.0.0-trollstore.tipa` adlarıyla yayımlanır.
- Bu ortamda fiziksel iPhone / iPad üzerinde kurulum ve oyun başlatma testi yapılmamıştır.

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
├── accounts.json               RuzgarMC hesapları (kullanıcı adları, oluşturulma tarihi, açık oturum)
├── instances/
│   └── <örnek-id>/
│       ├── mods/               Etkin modlar (.jar)
│       ├── resourcepacks/      Kaynak paketleri (.zip) + -disabled/ kopyası
│       ├── shaderpacks/        Shader paketleri (.zip) + -disabled/ kopyası
│       ├── datapacks/          Veri paketleri (.zip); oyun başlarken dünyalara kopyalanır
│       ├── content-meta.json   Kurulu içerik bilgileri (Modrinth / yerel meta verisi)
│       ├── CustomSkinLoader/   Modlu örneklerde karakter skini (LocalSkin/skins/<nick>.png)
│       ├── saves/              Dünyalar
│       ├── screenshots/        Ekran görüntüleri (yapıştırılanlar dâhil)
│       ├── logs/               launcher-latest.log, latest.log
│       └── options.txt vb.     Oyun ayarları
├── servers/<sunucu-id>/        Yerel sunucu klasörü (jar, libraries, server.properties, eula.txt,
│                               plugins/, world/ …; ilk başlatmada indirilir)
├── skins/<nick>.png            Hesap için kayıtlı özel skin
├── versions/<sürüm>/           İndirilen sürüm profilleri, client jar, natives
├── libraries/                  Paylaşılan kütüphaneler (Maven düzeni)
├── assets/                     Varlıklar (ses, dil, doku)
├── runtimes/                   Otomatik indirilen Java çalışma zamanları
└── cache/                      Manifest önbelleği, yükleyiciler
```

### Yapılandırma (`config.json`)

| Anahtar | Açıklama | Varsayılan |
| --- | --- | --- |
| `nick` | Oyuncu adı (1–16 karakter; harf, rakam, `_`). Oturum açıkken hesap adına kilitlenir | Windows kullanıcı adı |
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
| `servers` | Kayıtlı uzak ve yerel sunucular (bkz. Yerel Sunucular) | `[]` |
| `skin_auto` | Modlu örneklere CustomSkinLoader'ı otomatik kur | `true` |

Bu ayarların tamamı uygulama içindeki **Ayarlar** penceresinden değiştirilebilir. `accounts.json` ise giriş/kayıt ekranı ve Ayarlar → Hesap bölümüyle yönetilir; dosyayı elle düzenlemek gerekmez. Oturum açıkken launcher her başlatıldığında `nick` hesap adıyla eşitlenir.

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

`v` ile başlayan bir etiket gönderdiğinde **`.github/workflows/release.yml`** otomatik çalışır (Windows runner): `RuzgarMC.exe` (PyInstaller) → `RuzgarMC-Setup-<sürüm>.exe` (Inno Setup) ve `RuzgarMC-Portable-<sürüm>.zip` üretilip GitHub Releases sayfasına yükler. Aynı etiket **`.github/workflows/macos.yml`** akışını da tetikler: `macos-15-intel` runner'ında x86_64 ve universal2 (arm64 + x86_64 dilimli) derlenir; sırasıyla `RuzgarMC-macOS-arm64-<sürüm>.zip` (universal2) ve `RuzgarMC-macOS-x86_64-<sürüm>.zip` (imzasız `RuzgarMC.app`) üretilip Releases'e eklenir. Yeni sürümler için sürüm numarasını (`ruzgarmc_engine.py` içindeki `VERSION`) güncelleyip yeni etiket gönder: `v2.0.1`, `v2.4.2` …

Kurulum dosyasını kendi bilgisayarında üretmek için (Windows, Python + Inno Setup 6 kurulu olmalı):

```bat
python -m pip install pyinstaller pillow
python installer\make_icon.py
python -m PyInstaller --noconfirm RuzgarMC.spec
"%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe" /DAppVersion=2.4.2 installer\RuzgarMC.iss
```

Çıktılar `dist\` klasöründe olur: `RuzgarMC.exe`, `RuzgarMC-Setup-2.4.2.exe`.

### 3) Uygulamaya depo adresini yaz

RuzgarMC'de **Ayarlar → Güncellemeler** bölümüne gel, depo adresini gir:

```text
https://github.com/KULLANICI_ADIN/ruzgarmc
```

**Kaydet → Kontrol et** dediğinde GitHub Releases üzerindeki en son sürümü kontrol eder, yeni sürüm varsa indirme bağlantısını gösterir. Aynı adres **İndirmeler** sayfasındaki "PC'ler için kurulum" kartında da bağlantı olarak görünür.

### PC'lere kurulum

Başka bir bilgisayara kurmak için Releases sayfasından `RuzgarMC-Setup-2.4.2.exe` dosyasını indir ve çift tıkla. Python, Java veya ek bir şey kurmana gerek yoktur; kurulum bittikten sonra RuzgarMC açılır, gerekli Java ve oyun dosyalarını kendisi indirir. Kurulum yönetici yetkisi istemez (kullanıcı klasörüne kurulur); istersen kurulum sihirbazında "bu bilgisayardaki tüm kullanıcılar için" seçeneğini de açabilirsin.

### Tanıtım ve indirme sitesi (GitHub Pages + Google)

`docs/` klasöründe bağımsız (derleme gerektirmeyen) bir **tanıtım ve indirme sitesi** hazır: koyu mor / neon cam tasarım, gerçek launcher ekran görüntüleri ve büyütme (lightbox), özellik kartları, Windows kurulum / taşınabilir, macOS (arm64 / x86_64), Android APK ve iOS (IPA / TrollStore TIPA) indirme kartları, 3 adımlık kurulum, SSS, mobil uyumlu menü, SEO etiketleri (description, canonical, Open Graph, Twitter kartı, JSON-LD `SoftwareApplication`), `sitemap.xml`, `robots.txt` ve `404.html`. Tüm indirme düğmeleri **GitHub Releases** üzerindeki dosyalara doğrudan bağlanır.

> RuzgarMC'nin PC sürümü bir **masaüstü uygulamasıdır**; web sitesi (GitHub Pages vb.) üzerinden tarayıcıda çalıştırılamaz. Çünkü launcher bilgisayarında yerel bir Python sunucusu çalıştırır, dosya sistemine erişir, Java ve Minecraft süreçlerini başlatır; tarayıcı sayfası bunları yapamaz. Site yalnızca tanıtım ve indirme sayfasıdır; kullanıcılar Windows için `RuzgarMC-Setup-2.4.2.exe` (veya taşınabilir ZIP), macOS için `RuzgarMC-macOS-arm64-2.4.2.zip` / `RuzgarMC-macOS-x86_64-2.4.2.zip`, Android için `RuzgarMC-Android-2.3.0-arm64.apk`, iPhone / iPad için ise `RuzgarMC-iOS-2.0.0.ipa` ya da `RuzgarMC-iOS-2.0.0-trollstore.tipa` dosyasını indirir. Android APK'sı FCL, iOS IPA'sı Amethyst tabanlı ayrı uygulamalardır.

**1) Site bağlantılarını kendi GitHub hesabına göre ayarla.** `docs/` içindeki dosyalar önce yer tutucu (`KULLANICI_ADIN`, `kullaniciadin`) ve `v2.0.0` sürümüyle gelir. Tek komutla hepsini gerçek adreslere çevir:

```bat
python tools\configure_site.py KULLANICI_ADIN
python tools\configure_site.py KULLANICI_ADIN --repo ruzgarmc
```

Komut; `index.html`, `sitemap.xml` ve `robots.txt` içindeki GitHub / Releases / canonical / OG / JSON-LD bağlantılarını günceller, kalan yer tutucu olup olmadığını denetler. Yeni sürüm çıkınca (`2.3.0` gibi) aynı komutu tekrar çalıştırmak indirme bağlantılarını da yeni sürüme taşır (`--version 2.3.0` ile elle de verilebilir). Önizleme için: `python -m http.server 8000 --directory docs` → tarayıcıda `http://127.0.0.1:8000/`.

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
- **Tanıtım sitesi (`docs/`)** — 1440×900, 1024×768, 768×1024, 390×844 ve 360×740 görünümlerinde otomatik kontroller geçti: başlık/meta/canonical/OG/JSON-LD, tüm görseller ve tembel yükleme, yerel bağlantılar, galeri lightbox'ı, SSS akordeonu, mobil menü, 404 sayfası, yatay taşma yok (tüm genişliklerde `scrollWidth == clientWidth`), konsol hatası yok. macOS ve iOS indirme kartları, bağlantıları (7 Releases dosyasının tamamı HTTP 206 ile doğrulandı) ve JSON-LD `#app-macos` / `#app-ios` girdileri eklendikten sonra kontroller yenilendi. `tools/configure_site.py` yalnızca bu projenin kendi deposunu taşıyacak, FCL / AngelAuraMC ve çatal depo bağlantılarını koruyacak şekilde güncellenip farklı kullanıcı / depo senaryolarıyla test edildi.
- **Android APK (beta)** — `ruzgar-pixel/RuzgarMC-Android` çatalında uygulama adı `RuzgarMC`, `versionCode 20000` / `versionName 2.0.0`, RuzgarMC ikonları (legacy, adaptive foreground, round ve `img_app.png`) ve mor tema renkleriyle GitHub Actions `Build` akışı 5 mimari (`all`, `arm`, `arm64`, `x86`, `x86_64`) için başarıyla tamamlandı. `RuzgarMC-Android-2.0.0-arm64.apk` (173.256.965 bayt ≈ 165 MB, 1462 girdi, yalnızca `arm64-v8a`, imzalı) Releases'e yüklendi; APK içindeki uygulama adı (`RuzgarMC`), paket adı (`com.tungsten.fcl.debug`) ve marka ikonları doğrulandı. Fiziksel cihaz veya emülatörde oyun başlatma testi bu ortamda yapılamadı (Android cihaz/emülatör yok).
- **macOS paketleri (beta)** — `RuzgarMC.spec` ve `.github/workflows/macos.yml` ile GitHub Actions'ın `macos-15` (arm64) ve `macos-15-intel` (x86_64) runner'larında PyInstaller derlemesi başarıyla tamamlandı. `RuzgarMC-macOS-arm64-2.0.0.zip` (10.180.310 bayt ≈ 9,7 MB) ve `RuzgarMC-macOS-x86_64-2.0.0.zip` (10.378.896 bayt ≈ 9,9 MB) Releases'e yüklendi. Her iki ZIP'in bütünlüğü (95 girdi), `RuzgarMC.app/Contents/MacOS/RuzgarMC` Mach-O mimarisi (`arm64` `0x100000c` / `x86_64` `0x1000007`), `Info.plist` (`com.ruzgarpixel.ruzgarmc`, `RuzgarMC`, en düşük macOS 11.0), `RuzgarMC.icns` ve gömülü `web/index.html` doğrulandı. Paketler imzasız (ad-hoc) olduğu için Gatekeeper ilk açılışta uyarı verir. Gerçek bir Mac üzerinde açılış / oyun başlatma testi bu ortamda yapılamadı (macOS cihaz yok).
- **iOS IPA'ları (beta)** — `ruzgar-pixel/RuzgarMC-iOS` çatalında `Natives/Info.plist` adı `RuzgarMC`, çalıştırılabilir dosya `RuzgarMC`, paket kimliği `com.ruzgarpixel.ruzgarmc`, URL şeması `ruzgarmc`, sürüm `2.0.0`, en düşük iOS 14.0 olarak yeniden markalandı; ikonlar (Light / Dark / Development / Monochrome / legacy PNG'ler), logo, tüm `.lproj` dizeleri ve `NOTICE` güncellendi. GitHub Actions `RuzgarMC iOS Build` akışı `macos-15` runner'ında (ldid, GNU make, Zulu JDK 8, Xcode 16.4 / iOS 18.5 SDK, JRE 8 / 17 / 21 / 25) başarıyla tamamlandı; Xcode 26 API'lerine bağımlı üç derleme uyumsuzluğu (`mach/mach.h`, `sharesBackground`, `_UISolariumEnabled`) giderildi. Üretilen `RuzgarMC-iOS-2.0.0.ipa` (188.921.327 bayt ≈ 180 MB) ve `RuzgarMC-iOS-2.0.0-trollstore.tipa` (188.921.591 bayt ≈ 180 MB) Releases'e yüklendi. Her iki paketin ZIP bütünlüğü (584 girdi), `Payload/RuzgarMC.app/Info.plist` alanları, `arm64` Mach-O çalıştırılabilir dosya, `Assets.car` + `AppIcon*.png`, `Localizable.strings` içinde `RuzgarMC` adı ve `java_runtimes/` (390 girdi) doğrulandı; IPA yan yükleme yetkileriyle (`get-task-allow`, `container-required`, `jb.pmap_cs.custom_trust`), TIPA ise TrollStore JIT yetkileriyle (`platform-application`, `no-sandbox`, `get-task-allow`) imzalandı. Paketler imzasız / ad-hoc olduğundan App Store'dan kurulamaz; TrollStore veya AltStore / SideStore + JIT gerekir. Fiziksel iPhone / iPad üzerinde kurulum ve oyun başlatma testi bu ortamda yapılamadı (iOS cihaz yok).
- **Sürüm 2.1.0 (içerik yönetimi, sunucular, skin, ekran görüntüleri)** — Windows paketleri (`RuzgarMC-Setup-2.1.0.exe` 12.122.237 bayt ≈ 11,6 MB, `RuzgarMC-Portable-2.1.0.zip` 10.074.568 bayt ≈ 9,6 MB) ve macOS paketleri (`RuzgarMC-macOS-arm64-2.1.0.zip` 10.258.638 bayt ≈ 9,8 MB, `RuzgarMC-macOS-x86_64-2.1.0.zip` 10.457.252 bayt ≈ 10,0 MB) GitHub Actions ile derlenip Releases'e yüklendi. Taşınabilir paketteki `RuzgarMC.exe` `--no-window --port 8792` ile çalıştırılıp Edge ile açıldığında arayüz hatasız yüklendi; `/api/bootstrap` sürüm `2.1.0`, içerik türleri (`mod, modpack, resourcepack, shader, datapack, plugin`), sunucu yazılımları (`vanilla, paper, fabric`) ve `skin` alanını döndürdü, `servers.js` HTTP 200 ile geldi. Backend smoke testi 24/24, tarayıcı arayüz testleri 37/37 + 10/10 geçti; gerçek Modrinth üzerinden kaynak paketi kurulumu uçtan uca doğrulandı. Android ve iOS paketleri bu sürümde yeniden derlenmedi (2.0.0'da kaldı; masaüstüne özel bu özellikleri içermez). Paketlenmiş exe içinde oyun başlatma ve macOS paketlerinin gerçek cihazda açılması bu ortamda ayrıca test edilemedi (macOS cihaz yok).

- **Sürüm 2.2.0 Android (dikey mor-neon ana ekran + ekran içi güncelleme)** — `ruzgar-pixel/RuzgarMC-Android` çatalında `RuzgarHomeActivity` (Kotlin, programatik arayüz) eklendi; Splash ekranı artık bu dikey ana ekranı açıyor. Ekran; R logosu, başlık, arama / bildirim / ayarlar düğmeleri, "Önerilen" kartı (seçili sürüme göre Fabric / Forge / NeoForge / Quilt / Vanilla algılama; varsayılan Fabric 1.21.11), Oyna düğmesi, 3×2 hızlı erişim karoları, Haberler (2.0 duyurusu + GitHub Releases kartları), alt gezinme çubuğu ve ekran içi güncelleme bildirimini içerir. `RuzgarUpdateManager` GitHub Releases API'sinden `RuzgarMC-Android-*.apk` varlığını bulur, sürümü karşılaştırır, APK'yı indirir ve FileProvider ile kurulum ekranını açar; FCL'nin kendi otomatik güncelleme kontrolü kapatıldı ve Ayarlar → Güncellemeler düğmeleri yeni yöneticiye bağlandı. `versionCode 20000` → `20200`, `versionName 2.0.0` → `2.2.0`. GitHub Actions `Build` akışı `arm64` dahil 5 mimari için derlendi; `RuzgarMC-Android-2.2.0-arm64.apk` (173.332.196 bayt ≈ 165,3 MB) Releases'e yüklendi. APK statik olarak incelendi: paket adı `com.tungsten.fcl.debug`, `versionCode 20200` / `versionName 2.2.0`, `RuzgarHomeActivity` dikey (portrait) kayıtlı, MainActivity yatay, `REQUEST_INSTALL_PACKAGES` izni, yeni sınıflar / ikonlar / Türkçe metinler mevcut, yalnızca `arm64-v8a`, v2/v3 imzalı ve 2.0.0 APK'sıyla aynı sertifika (FCL-Debug). İlk derleme `marginBottom` yazım hatası nedeniyle düştü, `bottomMargin` ile düzeltildi. Fiziksel cihaz veya emülatörde açılış, dokunma ve güncelleme kurulumu test edilemedi; FCL sayfaları yatay arayüzünü korur ve PC'deki her özellik Android'de yoktur. (21 Aralık 2026: Releases'teki APK, Sunucular ekranını ve RuzgarMC ilk açılış metinlerini içeren 173.368.940 baytlık yeni derlemeyle değiştirildi — aşağıdaki maddeye bak.)
- **Sürüm 2.2.0 (uygulama içi güncelleme bildirimi)** — Windows paketleri (`RuzgarMC-Setup-2.2.0.exe` 12.130.253 bayt ≈ 11,6 MB, `RuzgarMC-Portable-2.2.0.zip` 10.082.254 bayt ≈ 9,6 MB) ve macOS paketleri (`RuzgarMC-macOS-arm64-2.2.0.zip` 10.265.252 bayt ≈ 9,8 MB, `RuzgarMC-macOS-x86_64-2.2.0.zip` 10.464.414 bayt ≈ 10,0 MB) GitHub Actions ile derlenip Releases'e yüklendi. Güncelleme arka ucu (`/api/update-check`, `/api/update/download`, `/api/update/install`, `/api/update/open`) sahte GitHub yanıtıyla test edildi: sürüm ayrıştırma, kurulum/taşınabilir paket seçimi, geçersiz dosya adı ve `http://` adresinin reddi, indirme işinin dosyayı `updates/` klasörüne kaydetmesi, `install_update.cmd` betiğinin oluşturulması ve kapanma zamanlayıcısı doğrulandı. Tarayıcıda (Edge/DevTools) sahte yeni sürümle üst bildirim, ilerleme, "Güncelleme hazır" onay penceresi, "Şimdi kur", Ayarlar → Güncellemeler düğmesi, otomatik güncelleme anahtarı ve "Sonra" ile kapatma 15/15 kontrol geçti; backend smoke testi 24/24 geçti. Gerçek indirme + sessiz kurulum + yeniden başlatma akışı bu ortamda gerçek bir kurulum üzerinde çalıştırılmadı; 2.0.0 / 2.1.0 kullanıcıları bu bildirimi görebilmek için 2.2.0'ı bir kez elle kurmalıdır.
- **Sunucu içeriği ve canlı ping (masaüstü, 2.2.0 sonrası `main`)** — Yerel sunucular artık İçerik sayfasını hedefleyebiliyor: Paper → eklenti + veri paketi, Fabric → sunucu modu + veri paketi, Vanilla → yalnızca veri paketi (`<sunucu>/<dünya>/datapacks`); sunucu çalışırken değişiklikte "yeniden başlatma gerekli" uyarısı dönüyor. Kayıtlı sunucular Minecraft Server List Ping (protokol 760, 12 sn önbellek) ile sorgulanıyor; yerel sunucu çalışmıyorsa `skipped` dönüyor. Testler: `server_content_test.py` 15/15, `backend_smoke.py` 24/24, `server_ping_test.py` 11/11, tarayıcı arayüzü `server_content_ui_test.cjs` 37/37 ve `server_ping_ui_check.cjs` 4/4 (konsol hatası 0); ping kartları `web-shots/srvcontent-09-server-ping.png` ekran görüntüsüyle doğrulandı. Bu değişiklikler `main`'e eklendi; masaüstü 2.2.0 paketleri bu değişikliklerden önce yayınlandığı için yeni sürüm etiketi/paket çıkarılmadı.
- **Hesap girişi / kayıt (masaüstü, 2.2.0 sonrası `main`)** — Açılışta tam ekran giriş/kayıt ekranı (`#authRoot`): yalnızca kullanıcı adı alanı (şifre alanı yok), "Giriş Yap" ve "Kayıt Ol" sekmeleri, hata mesajları, Enter ile gönderme. Backend `accounts.json` içinde hesapları ve açık oturumu tutar; aynı isim büyük/küçük harf farkı gözetilmeksizin reddedilir (HTTP 409), kayıtlı olmayan isimle giriş 404 döner, oturum açıkken `nick` değiştirme 409 ile engellenir ve giriş/kayıt `nick`i hesap adına eşitler. Ayarlar → Hesap bölümü hesap bilgisini, salt okunur nick alanını, onaylı **Çıkış Yap** düğmesini ve karakter skini kartını gösterir. Testler: `auth_backend_test.py` 38/38 (kayıt, tekrar isim 409, geçersiz isim 400, kayıtsız giriş 404, çıkış, nick kilidi, çoklu hesap, yeniden başlatmada oturum/nick kalıcılığı, bozuk `accounts.json`, HTTP uçları), tarayıcı arayüzü `auth_ui_test.cjs` 38/38 (konsol/ağ hatası 0; `web-shots/auth-signup.png`, `auth-login.png`, `auth-home.png`, `auth-settings.png`, `auth-duplicate.png`), mevcut `backend_smoke.py` 24/24, `server_content_test.py` 15/15, `server_ping_test.py` 11/11. **Sınır:** İsim tekilliği yalnızca bu bilgisayardaki oyun klasörü içindedir; dünya çapında tekil kullanıcı adı için uzak hesap sunucusu gerekir. Bu değişiklikler `main`'e eklendi; 2.2.0 paketleri bu özellikten önce yayınlandığı için yeni sürüm etiketi/paket çıkarılmadı (kaynak koddan `RuzgarMC.bat` ile çalıştırınca görünür).
- **Android Sunucular ekranı ve güncel APK (fork `main`, commit `912b30e`)** — `RuzgarServersActivity`, `RuzgarServerPing`, `RuzgarServersStore`: kayıtlı sunucular listesi, katılım sürümü seçici, ekle / düzenle / sil, canlı SLP durumu (Çevrimiçi / Çevrimdışı, MOTD, sürüm, oyuncu sayısı, ms) ve tek dokunuşla Katıl. Ekran ilk olarak `274cf9d` ile `Build` run `50645672339`'da derlendi; 21 Aralık 2026'da fork `main` (`912b30e`) üzerinden `Build` run `50814347142` arm64 işiyle yeniden derlenip `RuzgarMC-Android-2.2.0-arm64.apk` (173.368.940 bayt ≈ 165,3 MB, SHA-256 `ef6da018…14669d`) Releases'teki eski dosyanın yerine yüklendi (`--clobber`) ve v2.2.0 sürüm notlarına "Sunucular ekranı (YENİ)" maddesi eklendi. İndirilen APK statik olarak incelendi: paket `com.tungsten.fcl.debug`, `versionCode 20200` / `versionName 2.2.0`, minSdk 26 / targetSdk 36, yalnızca `arm64-v8a` (36 kütüphane), dex'te `RuzgarServersActivity` / `RuzgarServerPing` / `RuzgarServersStore` var, kaynaklarda `RuzgarMC` / `Tüm dosyalara erişim` / `Welcome to RuzgarMC` metinleri mevcut; APK v2/v3 imzalı (JAR v1 imzası yok, `jarsigner -verify` bu yüzden "unsigned" der) ve sertifika SHA-256 `b8f82162…2a8b765` önceki 2.2.0 APK'sıyla aynı. Debug manifestinde `REQUEST_INSTALL_PACKAGES` ve `MANAGE_EXTERNAL_STORAGE` bulunur (Play release manifestinde `REQUEST_INSTALL_PACKAGES` kaldırılmıştır). Play AAB'si (`912b30e`) de ekranı içerir. Fiziksel cihaz / emülatörde çalıştırılmadı.
- **Mobil önizleme mockup'ları (`mobile-onizleme/`)** — 7 ekran (01-ana-ekran … 07-sunucular) HTML + PNG (412×915 @2x), `onizleme.html` galerisi ve `00-tum-onizlemeler.png`; 07-sunucular görseli kontrol edildi. Gerçek cihaz ekran görüntüsü değildir; Sunucular ekranı fork `main` / Play AAB'sini temsil eder.
- **Google Play hazırlığı (AAB)** — Ayrıntılar: [Google Play hazırlığı](#google-play-hazırlığı) ve `play-store/play-console-rehberi.md`. GitHub Actions "Play Store AAB" akışı run `50814360223` (fork commit `912b30e`) başarıyla tamamlandı; indirilen `FCL-release.aab` (339.882.144 bayt ≈ 324,1 MB, SHA-256 `4c7976a8…1e8606f`) statik olarak incelendi: paket `com.ruzgar.mc`, `versionCode 20200` / `versionName 2.2.0`, minSdk 26 / targetSdk 36 / compileSdk 36, dört ABI, `META-INF/RUZGAR.RSA` ve `jarsigner -verify` → jar verified, sertifika SHA-256 upload key ile aynı, `RuzgarHomeActivity` / `RuzgarServersActivity` / `RuzgarServerPing` sınıfları mevcut, `REQUEST_INSTALL_PACKAGES` yok, `MANAGE_EXTERNAL_STORAGE` var (Play izin beyanı zorunlu, ret riski yüksek), ilk açılış izin metinleri RuzgarMC markasıyla güncellendi. Mağaza yüklemesi yapılmadı; gerçek cihazda kurulum/oyun testi yapılmadı.
- **Gizlilik politikası ve site** — `docs/gizlilik.html` (TR tam metin + EN özet) oluşturuldu, `docs/index.html` altbilgisine "Gizlilik Politikası" bağlantısı ve `docs/sitemap.xml` girdisi eklendi; sayfa Edge'de 1280×1500 ile açılıp görsel olarak kontrol edildi, tüm yerel bağlantı/varlıklar mevcut, HTML ayrıştırma hatası yok. `play-store/gizlilik-politikasi.html` kopyası site dosyasıyla birebir aynı.
- **Sürüm 2.3.0 (güncelleme penceresi + süreli indirme, sunucuya Mod Ekle, Android 2.3.0)** — **Masaüstü güncelleme akışı:** Açılışta (giriş yapıldıktan sonra) yeni sürüm varsa ekrana **"RuzgarMC'nin yeni sürümü geldi!"** penceresi gelir; `v{mevcut} → v{yeni}`, paket boyutu, sürüm notları ve **Sonra** / **Websitesine git ve yükle** / **Güncelle** düğmeleri. **Güncelle** indirme/bekleme ekranını açar: yüzde çubuğu, indirilen boyut, hız, geçen süre ve kalan süre 1 sn'lik sayaçla güncellenir; **Arka Plana Al** (üstteki bildirimden `%` ile geri açılır), **İptal** ve indirme bitince **Şimdi kur (yeniden başlat)**. Uygulama kapanıp açılırsa süren indirme işi kaldığı yerden devam eder ve bekleme ekranı yeniden açılır. **Websitesine git ve yükle** `/api/update/open {target:"website"}` ile `https://ruzgar-pixel.github.io/RuzgarLauncher/#indir` adresini tarayıcıda açar. Testler: `update_backend_test.py` (tümü geçti), sahte v2.3.0 sürümü + yavaş indirmeyle Edge arayüz testi `update_ui_test.cjs` **42/42** (pencere, Websitesine git, indirme ekranı, süre/hız, arka plana al, iptal, kurulum çağrısı; ekran görüntüleri `update-01-popup.png` … `update-04-cancelled.png`). **Masaüstü sunucu Mod Ekle:** Her yerel sunucu kartında **Mod Ekle** düğmesi; Fabric'te o sunucuya hedefli mod tarayıcısı, Vanilla / Paper'da "Mod eklemek için Fabric gerekli" rehberi (Fabric'e dönüştür — dünya/veri paketleri korunur, Paper eklentileri çalışmaz; yeni Fabric sunucu; Paper'da eklenti ekle). Testler: `server_content_ui_test.cjs` **55/55** (konsol/ağ hatası 0; `srvcontent-09-mod-ekle-cards.png` … `srvcontent-14-converted-modbrowser.png`), `server_content_test.py` 15/15, `server_ping_test.py` 11/11, `server_ping_ui_check.cjs` 4/4, `auth_backend_test.py` 38/38, `auth_ui_test.cjs` 38/38, `backend_smoke.py` 24/24. **Android 2.3.0:** `RuzgarUpdateManager` açılışta bir kez "RuzgarMC'nin yeni sürümü geldi!" penceresini gösterir (Güncelle / Websitesine git ve yükle / Sonra; Play sürümünde Play Store mesajı); indirme ekranında HIZ / GEÇEN SÜRE / KALAN SÜRE / İNDİRİLEN hücreleri 0,5 sn'de bir güncellenir. `RuzgarServersActivity` her sunucu kartına ve ayrıntı penceresine **Mod Ekle** ekler: istemci modu listesi (en fazla 20, `RuzgarServersStore` içinde `mods` olarak saklanır), silme ve Modlar sayfasına gitme; telefonda sunucu barındırma / sunucu tarafı mod kurulumu olmadığı açıkça yazar. `versionCode 20200` → `20300`, `versionName 2.3.0`; APK `RuzgarMC-Android-2.3.0-arm64.apk` (173.382.272 bayt ≈ 165,4 MB, SHA-256 `5befb336…e80b38`, fork `main` `7716baa`, `Build` run `50852638497` arm64 işi) ve Play AAB `versionCode 20300` (Play AAB derlemesi run `50873826842` ile ayrıca çalıştırıldı ve doğrulandı (paket `com.ruzgar.mc`, `versionCode 20300` / `versionName 2.3.0`, dört ABI, `META-INF/RUZGAR.RSA`, `REQUEST_INSTALL_PACKAGES` yok, `MANAGE_EXTERNAL_STORAGE` var).). **Sınır:** Android APK/AAB GitHub Actions derlemesi ve statik incelemeyle doğrulandı; fiziksel cihaz / emülatörde açılış, dokunma, güncelleme indirme/kurma ve Mod Ekle test edilmedi. Gerçek indirme + sessiz kurulum + yeniden başlatma masaüstünde gerçek kurulum üzerinde çalıştırılmadı (sahte sunucuyla arayüz ve arka uç doğrulandı).

- **Sürüm 2.4.0 (Forge sunucu desteği, masaüstü)** — Sunucular sayfasına **Forge** yazılımı eklendi (Vanilla / Paper / Fabric / Forge). Forge sunucuları için: `_forge_server_launch_target` (1.16.5 ve öncesi kök `forge-<mc>-<lv>.jar`, 1.17+ `libraries/net/minecraftforge/forge/<mc>-<lv>/win_args.txt` / `unix_args.txt`), `_run_forge_server_installer` (Java ile `--installServer`, `[Forge]` satırları günlüğe, iptalde süreç öldürme, hata kuyruğu) ve `/api/servers/start` Forge dalı: önerilen Forge sürümü (`list_loader_versions("forge", mc)`), gerekli Java'nın `ensure_java` ile indirilmesi, 1.13 öncesi için vanilla sunucu jar'ının Mojang'ın güncel `piston-data.mojang.com` adresinden `minecraft_server.<sürüm>.jar` olarak hazırlanması (eski yükleyicilerin bozuk `launcher.mojang.com` adresi yüzünden), yükleyici indirme + 3 denemeli kurulum + hedef yeniden tespiti. Fabric 1.14 öncesi sürümlerde (ör. 1.12.2) hem form kaydında hem API'de anlaşılır Türkçe hatayla engellenir ve Forge önerilir. Sunucu içeriği: Forge sunucularda mod listeleme / yükleme / aç-kapat / silme, Modrinth Forge araması ve kurulumu, veri paketleri; Mod Ekle rehberi Forge'a dönüştürme (1.12.2 dâhil), Fabric'e dönüştürme (1.14+, eski sürümde devre dışı + uyarı) ve yeni Forge/Fabric sunucu seçenekleri sunar. **Testler:** `forge_server_test.py` 11/11 (hedef tespiti, sahte yükleyici süreçleri, Fabric 1.12.2 reddi, Forge 1.12.2/1.20.1 görünüm ve içerik kuralları, dönüştürme, çalışan sunucuda 409, `/api/loaders?loader=forge`, Modrinth Forge araması, gerçek JEI 1.12.2 kurulumu), `server_content_test.py` 15/15, `backend_smoke.py` 24/24, `auth_backend_test.py` 38/38, `server_ping_test.py` 11/11, tarayıcı arayüzü `server_content_ui_test.cjs` **72/72** (konsol/ağ hatası 0; `srvcontent-15-forge-cards.png` … `srvcontent-24-fabric-unsupported-error.png`). **Gerçek uçtan uca Forge 1.12.2 testi:** Geçici oyun klasöründe Forge 1.12.2 sunucusu eklendi, `/api/servers/start` ile Java 8 (`jre-legacy`) otomatik indirildi, Forge 14.23.5.2859 yükleyicisi indirilip `--installServer` ile kuruldu, sunucu başlatıldı (`Done (12,244s)!`), konsoldan `stop` gönderildi ve sunucu çıkış kodu 0 ile durdu (toplam ≈ 80 sn; ilk denemede yükleyicinin `asm-debug-all` indirmesinde geçici okuma zaman aşımı görüldü, bu yüzden 3 denemeli kurulum eklendi). **Dürüst sınır:** Gerçek kurulum + başlatma yalnızca Forge **1.12.2** (eski jar yöntemi) için çalıştırıldı; 1.17+ `@win_args.txt` başlatma yöntemi ve Forge 1.20.1 / 1.21.1 sunucuları gerçek sunucuda değil, birim testleriyle doğrulandı. Modrinth'ten kurulan modların sunucu içinde yüklendiği oyun içi test edilmedi (JEI 1.12.2 `mods/` klasörüne indirildi). Windows paketleri (`RuzgarMC-Setup-2.4.2.exe` 12.168.181 bayt ≈ 11,6 MB, `RuzgarMC-Portable-2.4.2.zip` 10.122.464 bayt ≈ 9,7 MB) ve macOS paketleri (`RuzgarMC-macOS-arm64-2.4.2.zip` 10.303.431 bayt ≈ 9,8 MB, `RuzgarMC-macOS-x86_64-2.4.2.zip` 10.503.813 bayt ≈ 10,0 MB) GitHub Actions ile derlenip Releases'e yüklendi (macOS arm64 işi yoğunluk nedeniyle ilk iki denemede runner alamadı, üçüncü denemede tamamlandı). Android 2.3.0'da kaldı; Forge sunucu desteği masaüstüne özeldir.

- **Sürüm 2.4.2 (uzak sunucu için istemci modları kısayolu + SMP rehberi)** — Sunucular sayfasında: uzak sunucu kartlarına **İstemci Modları** düğmesi eklendi; Modrinth mod tarayıcısını seçili örneğe (istemciye) hedefli açar, başlıkta uzak sunucu adı + seçili örnek (sürüm/yükleyici) görünür ve "Uzak sunucuya dosya yüklenemez; burada kurduğun modlar seçili örneğe (istemci) kurulur" uyarısı gösterilir. Uzak sunucuya dosya yükleme yoktur (sunucu sahibi panelden/FTP'den kurar). Üstte **SMP nasıl açılır?** düğmesi 4 adımlı rehber açar (yerel sunucu oluştur/başlat → Mod Ekle / Modlar → aynı Wi-Fi `IP:25565` veya Radmin VPN / ZeroTier / Tailscale / port yönlendirme → online mod kapalı + whitelist + `whitelist add`); rehberdeki **Yerel sunucu oluştur** düğmesi sunucu formunu açar. Uzak sunucu ekleme formunun ipucu ve Sunucular sayfası alt notu netleştirildi. Testler: `server_content_ui_test.cjs` 80/80 (8 yeni kontrol: uzak kartta İstemci Modları düğmesi ve `srv-add-mod` olmaması, istemci hedefli tarayıcı, başlık, dürüst uyarı, SMP rehberi 4 adım + seçili örnek + form açma), `forge_server_test.py` 11/11, `backend_smoke.py` 24/24. Paketler: `RuzgarMC-Setup-2.4.2.exe` 12.170.219 bayt ≈ 11,6 MB (SHA-256 `256e9e52…afb9ac3`), `RuzgarMC-Portable-2.4.2.zip` 10.125.077 bayt ≈ 9,7 MB (`442fbd0c…be90aa7`), `RuzgarMC-macOS-arm64-2.4.2.zip` 17.452.528 bayt ≈ 16,6 MB (`6a21a103…5a0b61`; universal2 — `lipo -archs` x86_64 + arm64, ad-hoc imzalı ve doğrulandı), `RuzgarMC-macOS-x86_64-2.4.2.zip` 10.507.927 bayt ≈ 10,0 MB (`69ca65e7…ee367f0`). macOS arm64 runner'ı (`macos-15` / `macos-26`) bu sürümde 7 denemede kapasite nedeniyle alınamadı; arm64 paketi Intel runner'da universal2 olarak derlendi (`RuzgarMC.spec` içindeki `RUZGAR_TARGET_ARCH=universal2`).  Android 2.3.0 APK'sı ve iOS 2.0.0 IPA/TIPA dosyaları (yeniden derlenmedi; v2.3.0 / v2.0.0 ile birebir aynı) v2.4.2 release sayfasına da eklendi; sitedeki Android / iOS düğmeleri kendi sürüm sayfalarına (v2.3.0 / v2.0.0) gitmeye devam ediyor. **Dürüst sınır:** Uzak sunucuya dosya yükleme yapılmaz; uzak sunucunun mod listesi otomatik çekilmez, sunucu sahibinden alınır. Android 2.3.0'da kaldı; Forge/istemci modları kısayolu masaüstüne özeldir.
- **Sürüm 2.4.1 (kurulumda RuzgarMC'yi otomatik kapatma)** — 2.4.0 kurulumunda RuzgarMC açıkken kurulum sihirbazı "Kurulum yardımcısı uygulamaları kapatamadı" uyarısı gösteriyordu: arayüz Edge penceresinde çalıştığı için arka plandaki `RuzgarMC.exe` süreçleri (PyInstaller üst + alt süreç) Restart Manager tarafından kibarca kapatılamıyordu. Kurulum betiğinde `CloseApplications=force` etkinleştirildi; uygulama içi güncelleme betiği (`install_update.cmd`) artık kurulumdan önce `taskkill /F /IM RuzgarMC.exe` ile kalıntı süreçleri sonlandırıyor ve kurulumu `/FORCECLOSEAPPLICATIONS` ile başlatıyor. Böylece hem elle çalıştırılan Setup hem de uygulama içi güncelleme RuzgarMC açıkken takılmadan devam eder (çalışan bir yerel Minecraft sunucusu varsa kurulumdan önce durdurulmalıdır). Testler: `update_backend_test.py` (betikte `/SILENT`, `/CLOSEAPPLICATIONS`, `/FORCECLOSEAPPLICATIONS` ve `taskkill` satırı doğrulandı), `backend_smoke.py` 24/24, `forge_server_test.py` 11/11. **Dürüst sınır:** `CloseApplications=force` davranışı bu ortamda gerçek bir Inno Setup kurulumuyla (Windows'ta Inno Setup kurulu olmadığı için) çalıştırılarak değil, GitHub Actions derlemesi + betik incelemesiyle doğrulandı; 2.4.1 paketleri bu düzeltmeyle derlendi: `RuzgarMC-Setup-2.4.2.exe` 12.168.364 bayt (≈ 11,6 MB), `RuzgarMC-Portable-2.4.2.zip` 10.122.806 bayt (≈ 9,7 MB), `RuzgarMC-macOS-arm64-2.4.2.zip` 10.305.893 bayt (≈ 9,8 MB), `RuzgarMC-macOS-x86_64-2.4.2.zip` 10.504.410 bayt (≈ 10,0 MB); macOS arm64 işi yoğunluk nedeniyle ilk üç denemede runner alamadı, dördüncü denemede tamamlandı.

Quilt ve diğer Minecraft / yükleyici sürümleri de aynı mekanizmaları kullanır; ancak bu sürümde ayrıca tek tek başlatma testinden geçirilmemiştir.

---

## Sorun Giderme

| Sorun | Çözüm |
| --- | --- |
| "Python bulunamadı" | `RuzgarMC.bat` winget ile kurulumu dener. Elle kurulumda "Add python.exe to PATH" seçeneğini işaretle. |
| Pencere açılmıyor | Edge/Chrome kurulu mu bak; yoksa varsayılan tarayıcıda sekme açılır. `python ruzgarmc.py --debug` ile hata çıktısını gör. |
| Oyun açılmıyor | Ana sayfadaki **Log** sekmesine veya `instances/<id>/logs/launcher-latest.log` dosyasına bak. Genellikle eksik indirme veya yetersiz RAM'dir. |
| Java indirilemiyor | Ayarlar → Oyun'dan kendi Java `bin` yolunu göster ya da Java 17/21 kur. |
| Uzak sunucuya mod ekleyemiyorum | RuzgarMC uzak sunucuya dosya yükleyemez (sunucunun dosyalarına erişimi yoktur). Uzak sunucu kartındaki **İstemci Modları** seçili örneğe istemci modu kurar; sunucuya mod eklemek için sunucu sahibi panelden/FTP'den (Aternos, Nitrado vb.) kurar ya da kendi sunucunu Sunucular → **Yerel sunucu oluştur** ile açıp **Mod Ekle** kullanırsın. Ayrıntılar: Sunucular → **SMP nasıl açılır?** |
| "Fabric, Minecraft 1.12.2 sürümünü desteklemiyor" | Fabric resmi olarak Minecraft 1.14 ve sonrasını destekler. Bu sürümde modlu sunucu için yazılım olarak **Forge**'u seç (1.12.2 dâhil) ya da sunucuyu Forge'a dönüştür. |
| Kurulumda "Kurulum yardımcısı uygulamaları kapatamadı" uyarısı | 2.4.1 ve sonrasında kurulum RuzgarMC'yi otomatik kapatır. Daha eski bir kurulumda: **Kurulum iptal edilsin** de, RuzgarMC penceresini kapat (Görev Yöneticisi'nde kalan `RuzgarMC.exe` varsa görevi sonlandır) ve kurulumu tekrar çalıştır. |
| Forge/NeoForge kurulumu uzun sürüyor | Resmi yükleyici çalışır ve kütüphaneleri indirir; ilk seferde birkaç dakika sürebilir. Günlüğü İndirmeler sayfasından izleyebilirsin. |
| Mod aramada sonuç yok | Mod o sürüm/yükleyici için yayınlanmamış olabilir; farklı sürüm veya yükleyiciyle (ör. Fabric) dene. |
| "Aktif indirme varken temizlik yapılamaz" | Ayarlar → Depolama'daki temizliği tüm indirmeler bittikten sonra yap. |
| İndirmeler yavaş / kopuyor | Ayarlar → Ağ'dan eşzamanlı indirme sayısını düşür (ör. 4). Yarım kalan dosyalar sonraki denemede devam eder. |
| Android: "Uygulama yüklenemedi" | APK yalnızca `arm64-v8a` (64-bit ARM) içindir. Telefon ayarlarından bu kaynağa bilinmeyen uygulama yükleme iznini ver; APK'nın indiği dosyanın `RuzgarMC-Android-2.3.0-arm64.apk` olduğundan emin ol. |
| Android: yeni sürüm bildirimi çıkıyor ama kurulmuyor | Bildirimdeki **İndir ve Kur** APK'yı indirdikten sonra Android kurulum ekranını açar. İlk seferde RuzgarMC için **Bilinmeyen uygulamaları yükle** iznini aç (Ayarlar → Uygulamalar → RuzgarMC → Bilinmeyen uygulamaları yükle), sonra ana ekrana dönüp **İndir ve Kur**'a tekrar dokun. |
| Android: oyun açılmıyor / siyah ekran | RuzgarMC Android'de oyun başlatma FCL tarafından yapılır; FCL ayarlarından renderer (GL4ES / VirGL / Zink / MobileGlues) ve cihaz sürücüsü seçeneklerini dene, FCL belgelerine ve günlüklere bak. |
| macOS: "RuzgarMC doğrulanamadı" / hasarlı uyarısı | Paket imzasız (ad-hoc) olduğu için Gatekeeper engeller. `RuzgarMC.app`'e sağ tık → **Aç** → **Aç** de ya da Terminal'de `xattr -dr com.apple.quarantine /Applications/RuzgarMC.app` çalıştır. ZIP'i macOS'in kendi Arşiv Yardımcılığı / `ditto` ile çıkar. |
| macOS: "Apple Silicon gerekiyor" / "Intel uyumlu değil" | Mimariye uygun paketi indirdiğinden emin ol: M serisi için `RuzgarMC-macOS-arm64-2.4.2.zip`, Intel için `RuzgarMC-macOS-x86_64-2.4.2.zip`. |
| macOS: pencere açılmıyor | Chrome, Edge, Chromium veya Brave kurulu mu bak; yoksa varsayılan tarayıcıda sekme açılır. Terminal'den `./RuzgarMC.app/Contents/MacOS/RuzgarMC --debug` veya `python3 ruzgarmc.py --debug` ile hatayı gör. |
| iOS: IPA kurulamıyor | App Store'dan veya Safari'den kurulamaz. TrollStore'da `.tipa` dosyasını Paylaş → TrollStore ile aç; AltStore / SideStore'da `.ipa` dosyasını içe aktar. Cihaz arm64 ve iOS / iPadOS 14.0+ olmalı. |
| iOS: oyun açılmadan kapanıyor | JIT etkin değildir. TrollStore sürümünü (`-trollstore.tipa`) kullan ya da AltServer / SideStore / StikDebug ile JIT'i etkinleştir. Ayrıntılar: Amethyst wiki (JIT SSS). |
| iOS: "uygulama süresi doldu" / imza hatası | Ücretsiz Apple ID ile yan yüklenen IPA'ların imzası 7 gün sonra dolar; SideStore / AltStore ile yenile ya da TrollStore kullan. |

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
    ├── servers.js    Sunucular sayfası: yerel sunucular, canlı ping, konsol, sunucu içeriği
    └── modbrowser.js Mod tarayıcısı (Modrinth; örnek veya sunucu hedefli)
RuzgarMC.bat          Windows başlatıcı (Python yoksa kurulum yönlendirmesi)
RuzgarMC.sh           Linux / macOS başlatıcı
RuzgarMC.spec         PyInstaller tanımı: Windows'ta tek dosyalık RuzgarMC.exe, macOS'te RuzgarMC.app (web/ gömülü)
installer/
├── make_icon.py      RuzgarMC.ico üretir (Pillow)
├── RuzgarMC.iss      Inno Setup kurulum betiği (RuzgarMC-Setup-<sürüm>.exe)
└── version_info.txt  Windows exe sürüm bilgisi
docs/                 Tanıtım ve indirme sitesi (GitHub Pages: main /docs)
├── index.html        Ana sayfa (SEO, OG, JSON-LD, özellikler, galeri, indirme, SSS)
├── gizlilik.html     Gizlilik politikası (TR + EN özet; Google Play için yayında)
├── 404.html          Özel 404 sayfası
├── robots.txt, sitemap.xml, .nojekyll
└── assets/           style.css, site.js, logo.svg, og-cover.jpg, icon-*.png,
                      screenshots/ (home, mods, versions, edit-version, storage — .webp)
mobile-onizleme/      Android arayüzü HTML mockup önizlemeleri + galeri (onizleme.html) — gerçek cihaz görüntüsü değil
play-store/           Google Play mağaza paketi: magaza-metinleri.md, play-console-rehberi.md,
                      gizlilik-politikasi.html, gorseller/ (512 ikon, 1024x500 grafik, 1080x1920 x6 ekran)
tools/
└── configure_site.py Kullanıcı adı / depo / sürüm bağlantılarını siteye işler
.github/workflows/release.yml   Etiketlenince exe + setup.exe + portable zip üretip Releases'e yükler
.github/workflows/macos.yml     Etiket veya elle çalıştırınca macOS arm64 + x86_64 .app ZIP'lerini üretir
ruzgar-pixel/RuzgarMC-Android  Ayrı depo: Android APK (Fold Craft Launcher çatalı, GPL-3.0)
ruzgar-pixel/RuzgarMC-iOS      Ayrı depo: iOS beta IPA (Angel Aura Amethyst çatalı, GPL-3.0)
```

### Yerel API (özet)

Arayüz aynı sunucudaki `/api/*` uçlarını kullanır: `bootstrap`, `jobs`, `versions`, `loaders`, `mods`, `mods/search`, `mods/project`, `mods/install`, `mods/toggle`, `mods/remove`, `content/install`, `content/remove`, `instances/create|select|update|delete`, `launch`, `launch/stop`, `jobs/cancel`, `servers/add|update|remove`, `servers/status`, `servers/ping`, `servers/start|stop|command|log`, `servers/content/*`, `storage`, `storage/clear`, `worlds`, `screenshots`, `logs`, `open-folder`, `config`, `auth/status`, `auth/signup`, `auth/login`, `auth/logout`, `update-check`, `quit`. Sunucu yalnızca `127.0.0.1` adresini dinler. `auth/signup` ve `auth/login` gövdede `{"username": "..."}` bekler; aynı isim (büyük/küçük harf fark etmez) kayıtta 409, kayıtlı olmayan isim girişte 404 döner. `/api/bootstrap` yanıtındaki `auth` alanı (`authenticated`, `username`, `created_at`, `account_count`) açılışta giriş ekranının gösterilip gösterilmeyeceğini belirler. `servers/ping?id=<sunucu>&force=1` kayıtlı sunucuya Minecraft Server List Ping atar (12 sn önbellek; yerel sunucu çalışmıyorsa `skipped`).

---

## Lisans ve Yasal Not

Bu proje **MIT Lisansı** ile yayınlanmıştır — ayrıntılar için [LICENSE](LICENSE).

Android sürümü (`ruzgar-pixel/RuzgarMC-Android`), **GNU GPL-3.0** lisanslı [Fold Craft Launcher](https://github.com/FCL-Team/FoldCraftLauncher) projesinin çatalıdır ve GPL-3.0 altında dağıtılır; kaynak kodu aynı depoda herkese açıktır. FCL, HMCL, Amethyst-Android ve diğer üçüncü taraf bileşenlerin telif ve lisans bildirimleri ilgili depoda korunmaktadır. Android APK'sı FCL ekosisteminin oyun başlatma yığınını kullanır; RuzgarMC adı, simgeleri ve tema renkleri bu projeye özeldir.

iOS sürümü (`ruzgar-pixel/RuzgarMC-iOS`), **GNU GPL-3.0** lisanslı [Angel Aura Amethyst (Amethyst-iOS)](https://github.com/AngelAuraMC/Amethyst-iOS) projesinin çatalıdır ve GPL-3.0 altında dağıtılır; değiştirilmiş kaynak kodu ve `NOTICE` dosyası aynı depoda herkese açıktır. Amethyst-iOS; Boardwalk, PojavLauncher, Caciocavallo, GL4ES, Mesa, MetalANGLE, MoltenVK, MobileGlues, Azul Zulu OpenJDK, LWJGL, shaderc gibi üçüncü taraf bileşenleri içerir; bunların lisans ve telif bildirimleri `RuzgarMC-iOS` deposundaki üst proje belgelerinde ve `LICENSE` / `NOTICE` dosyalarında korunmaktadır. iOS IPA'sı Amethyst çekirdeğinin oyun başlatma yığınını kullanır; RuzgarMC adı, simgeleri ve marka öğeleri bu projeye özeldir. RuzgarMC; Mojang, Microsoft, Angel Aura MC, Fold Craft Launcher veya PojavLauncher ekipleriyle bağlantılı değildir.

Minecraft, Mojang Studios'un ticari markasıdır. Bu proje Mojang veya Microsoft ile bağlantılı değildir. Oyun dosyaları Mojang'ın resmi sunucularından, modlar Modrinth'ten, yükleyiciler Fabric / QuiltMC / Forge / NeoForged ekiplerinin resmi kaynaklarından indirilir. Çevrimdışı (offline) hesap desteği yalnızca kendi sunucun ve yerel kullanım içindir.
