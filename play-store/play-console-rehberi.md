# RuzgarMC — Google Play Console yayın rehberi (adım adım)

Bu klasördeki her şey **RuzgarMC Android 2.2.0**'ı Google Play'e yüklemek için hazır:
imzalı AAB GitHub Actions'ta üretiliyor, mağaza metinleri, görseller, gizlilik politikası ve form cevapları burada.

> **Önemli:** Play Console hesabı açmak, 25 $ kayıt ücretini ödemek, kimlik doğrulaması yapmak, uygulamayı oluşturup AAB'yi yüklemek ve incelemeye göndermek **yalnızca senin yapabileceğin adımlar**. Bu belge her ekranda ne yazacağını söyler.

---

## 0. Hazır olanlar (kontrol listesi)

| Şey | Durum | Yer |
|---|---|---|
| Play uygulama kimliği (package) | ✅ `com.ruzgar.mc` (beta APK'sı `com.tungsten.fcl.debug` olarak kaldı) | Fork: `FCL/build.gradle.kts` |
| Sürüm | ✅ `versionName 2.2.0`, `versionCode 20200` | `FCL/build.gradle.kts` |
| targetSdk / compileSdk | ✅ 36 (Play'in 31 Ağustos 2026'dan beri zorunlu tuttuğu API seviyesi) | `gradle/libs.versions.toml` |
| minSdk | ✅ 26 (Android 8.0) | `gradle/libs.versions.toml` |
| Release imzası | ✅ `RuzgarRelease` signingConfig, ortam değişkenlerinden | GitHub secrets |
| Upload key (yükleme anahtarı) | ✅ `C:\Users\ruzga\Documents\RuzgarMC-Play\ruzgar-release.jks` | SHA-256 aşağıda |
| GitHub secrets | ✅ `RUZGAR_KEYSTORE_BASE64`, `RUZGAR_KEYSTORE_PASSWORD`, `RUZGAR_KEY_ALIAS`, `RUZGAR_KEY_PASSWORD` (`ruzgar-pixel/RuzgarMC-Android`) | GitHub → Settings → Secrets |
| AAB workflow | ✅ `.github/workflows/play-aab.yml` → Actions'ta **"Play Store AAB"** | GitHub Actions |
| Uygulama içi APK güncellemesi | ✅ Play sürümünde kapalı (`RuzgarUpdateManager.isPlayBuild`) | Play politikası gereği |
| `REQUEST_INSTALL_PACKAGES` izni | ✅ Release manifestinden kaldırıldı (`FCL/src/release/AndroidManifest.xml`) | Play politikası gereği |
| `MANAGE_EXTERNAL_STORAGE` (Tüm dosyalara erişim) | ⚠️ **Gerekli** — FCL oyun dosyalarını `/sdcard/FCL` altında tutuyor; Play'de "Tüm dosyalara erişim izni beyanı" formu doldurulmalı. **En yüksek ret riski** (bölüm 6.7) | `AndroidManifest.xml` |
| İlk açılış izin metinleri | ✅ RuzgarMC markası ve Play uyumu için güncellendi (TR + EN: `splash_agreement`, `splash_permission_msg`) | `values-tr/strings.xml`, `values/strings.xml` |
| Açılış reklamı (QuarkPromo) | ✅ Kapatıldı (zaten yalnızca Çin anakarası için çalışıyordu) | `QuarkPromo.kt` |
| AAB doğrulaması | ✅ GitHub Actions'ta üretildi, statik olarak incelendi (paket, sürüm, SDK, imza, izinler, ABI — bölüm 10) | Actions → Play Store AAB |
| Gizlilik politikası | ✅ Yayında (GitHub Pages): `https://ruzgar-pixel.github.io/RuzgarLauncher/gizlilik.html` | `docs/gizlilik.html` |
| Mağaza metinleri | ✅ | `play-store/magaza-metinleri.md` |
| Görseller (ikon, öne çıkan grafik, 6 ekran görüntüsü) | ✅ | `play-store/gorseller/` |

### Upload key bilgileri

- **Dosya:** `C:\Users\ruzga\Documents\RuzgarMC-Play\ruzgar-release.jks` (PKCS12)
- **Alias:** `ruzgar`
- **Parolalar:** `C:\Users\ruzga\Documents\RuzgarMC-Play\CREDENTIALS.txt` içinde (store ve key parolası aynı)
- **Base64 kopyası (GitHub secret için):** `ruzgar-release.jks.b64`
- **SHA-256 parmak izi:** `A7:78:58:52:94:60:52:2F:E6:8A:71:85:F4:2E:F4:D4:1F:1B:6C:33:9F:5C:71:92:FA:E2:AD:7F:0F:A1:02:04`

> ⚠️ **Bu klasörü kaybetme.** `RuzgarMC-Play` klasörünü yedekle (ör. şifreli bir USB / bulut kasası). Play App Signing sayesinde uygulamanın **yayın imzası Google'da** olur; senin anahtarın sadece "upload key". Upload key'i kaybedersen Play Console → Uygulama imzalama → "Upload key'i sıfırla" diyerek yenisini yükleyebilirsin. Parolaları kimseyle paylaşma, ekran görüntüsü alma, git'e ekleme (fork deposunda `.gitignore` korumalı, repo public).

---

## 1. Play Console hesabı (tek seferlik, ~15 dakika + kimlik doğrulama)

1. https://play.google.com/console adresine git, Google hesabınla giriş yap.
2. **Hesap türü** seç: kişisel (bireysel) geliştiriciysen **"Kendin (bireysel)"**; şirket/şahıs firmasıysan **"Organizasyon"** (D-U-N-S numarası ister).
3. Kayıt ücreti **25 $** (tek seferlik, kredi kartı).
4. Kimlik doğrulama: kimlik kartı + adres doğrulaması (birkaç gün sürebilir). Organizasyon hesabında ek olarak D-U-N-S / vergi belgesi istenir.
5. **Yeni kişisel hesaplar için test kuralı:** Play, sonradan açılan kişisel geliştirici hesaplarının üretime çıkmadan önce **en az 12 test kullanıcısıyla 14 gün kesintisiz kapalı test** yapmasını zorunlu tutuyor. Yani "kapalı test → 12 kişi katılır → 14 gün → üretim başvurusu" adımlarını atlaman gerekecek. (Kural değişirse Play Console seni uyarır; oradaki metin geçerlidir.)

---

## 2. Uygulamayı oluştur

Play Console → **Uygulamalar → Uygulama oluştur**:

| Alan | Değer |
|---|---|
| Uygulama adı | `RuzgarMC: MC Launcher & Mods` |
| Varsayılan dil | Türkçe (`Türkçe (Türkiye)`) |
| Uygulama veya oyun | **Oyun** |
| Ücretsiz mi / ücretli mi | **Ücretsiz** |
| Beyanlar | "Uygulama, kullanıcı verilerini..." onay kutularını işaretle (gizlilik politikası ve Play politikaları) |

> "Ücretsiz" seçimi sonradan "ücretli"ye çevrilemez; doğru seçim bu.

---

## 3. İmzalı AAB'yi üret ve indir

AAB GitHub Actions'ta üretiliyor; yerel Android SDK gerekmiyor.

1. https://github.com/ruzgar-pixel/RuzgarMC-Android/actions → **"Play Store AAB"** workflow'unu aç.
2. **Run workflow** → Branch `main` → **Run workflow**. (Alternatif: fork deposuna `v2.2.0` gibi bir tag push edersen de tetiklenir.)
3. ~10–13 dakika sürer. Yeşil tik gelince workflow çalışmasının sayfasına gir.
4. Sayfanın altındaki **Artifacts → `RuzgarMC-play-aab`** dosyasını indir (zip). Zip'ten çıkan **`FCL-release.aab`** dosyası Play'e yüklenecek dosyadır (son doğrulanan derleme: run `50814360223`, commit `912b30e`, 339.882.144 bayt ≈ 324,1 MB). **APK değil, `.aab` yükle.**

Workflow içinde imza kontrolü de yapılır: `jarsigner -verify` ve `META-INF/*.RSA` kontrolü geçmeden artifact üretilmez.

> Workflow, `RUZGAR_KEYSTORE_BASE64` ve `RUZGAR_KEYSTORE_PASSWORD` secret'ları yoksa açık bir hata mesajıyla durur. Secret'lar tanımlı; değiştirmen gerekmez. Yeni bir upload key'e geçersen 4 secret'ı yeniden gir.

> **AAB dört ABI'yi de içerir** (arm64-v8a, armeabi-v7a, x86, x86_64); Play cihaz başına yalnızca ilgili ABI'yi indirir (arm64 cihazda indirilen native kütüphaneler ≈ 23 MB sıkıştırılmış). AAB'nin tamamı 324 MB; Play'in güncel yardımına göre base modül sınırı 500 MB olduğu için sığar. Yükleme sırasında Play Console yine de boyut uyarısı verirse `play-aab.yml` içindeki `./gradlew bundleRelease` komutuna `-Darch=arm64` eklenen eski varyant (≈ 243 MB) kullanılabilir; ancak o varyant diğer ABI'lerde daha az native kütüphane içeriyordu, bu yüzden önce tam (universal) AAB'yi dene.

---

## 4. AAB'yi yükle ve Play App Signing'i etkinleştir

1. Play Console → uygulaman → **Test ve yayınlama → Üretim → Yeni sürüm oluştur** (ilk kez test için **Kapalı test** de seçebilirsin; AAB aynı).
2. "Google Play App Signing" koşullarını kabul et (varsayılan ve önerilen).
3. **App bundle** yükleme alanına indirdiğin `.aab` dosyasını sürükle.
4. Play, imzayı kontrol eder. "Upload key" olarak `SHA-256: A7:78:58:...` görünür.
5. Sürüm notlarını `magaza-metinleri.md` → "Bu sürümdeki yenilikler" bölümünden kopyala.
6. Kaydet → **İncelemeye gönder** (veya test kanalına gönder).

> Play, uygulamanın yayın imzasını Google'ın sunucularında oluşturur (App Signing). Cihazlara giden APK'lar Google tarafından imzalanır; senin `.jks` dosyan sadece AAB'yi yükleme yetkisi içindir. Play Console → **Test ve yayınlama → Uygulama imzalama** sayfasında "Upload key certificate" SHA-256'sının yukarıdakiyle aynı olduğunu doğrulayabilirsin.

---

## 5. Mağaza girişi (Store listing)

Play Console → **Büyüt → Mağaza varlığı → Mağaza girişi** (yeni arayüzde "Uygulamanızı tanıtın → Ana mağaza girişi"):

- **Uygulama adı:** `RuzgarMC: MC Launcher & Mods`
- **Kısa açıklama:** `Minecraft Java için mor/neon başlatıcı: sürümler, modlar, sunucular.`
- **Tam açıklama:** `magaza-metinleri.md` → Türkçe tam açıklama (2.256 karakter)
- **Görseller:** `play-store/gorseller/` klasöründen:
  - Uygulama simgesi: `ikon-512.png` (512×512)
  - Öne çıkan grafik: `one-cikan-grafik-1024x500.png` (1024×500)
  - Telefon ekran görüntüleri: `01-ana-ekran.png`, `02-sunucular.png`, `03-guncelleme.png`, `04-arama.png`, `05-haberler.png`, `06-bildirimler.png` (hepsi 1080×1920)
- **Kategori:** Oyun → (tür olarak "Arcade" veya "Simülasyon"; mağaza etiketlerinde "Sandbox" ve "Mod" seç)
- **İletişim bilgileri:** e-posta adresin (Play zorunlu tutar, herkese açık görünür), web sitesi `https://ruzgar-pixel.github.io/RuzgarLauncher/`
- **Gizlilik politikası URL'si:** `https://ruzgar-pixel.github.io/RuzgarLauncher/gizlilik.html`

İstersen İngilizce için **"Çeviri ekle → İngilizce (en-US)"** deyip `magaza-metinleri.md` içindeki EN metinleri ve aynı görselleri kullanabilirsin.

### Ekran görüntüleri hakkında dürüst uyarı

`play-store/gorseller/` içindeki telefon görüntüleri, `mobile-onizleme/` klasöründeki HTML mockup'ların 1080×1920 tuvale yerleştirilmiş halidir. Mockup'lar uygulamadaki gerçek dp / renk / metin değerleriyle çizildi ama **gerçek cihaz ekran görüntüsü değildir.** Play incelemesi bunları gerçek ekran görüntüsü olarak kabul etmeyebilir. Bir Android telefonda uygulamayı açıp aynı ekranların ekran görüntüsünü alırsan (güç + ses kısma) bu dosyaların yerine koyman yeterli.

---

## 6. Play Console formları — önerilen cevaplar

### 6.1 Gizlilik ve veri güvenliği (Data safety)

Play Console → **Politika → Uygulama içeriği → Veri güvenliği**:

| Soru | Cevap |
|---|---|
| Uygulamanız gerekli kullanıcı verisi türlerini topluyor veya paylaşıyor mu? | **Hayır** |
| Veriler şifreli olarak aktarılıyor mu? | (Form bu soruyu gösterirse) **Evet** — uygulama üçüncü taraf servislerle HTTPS kullanır |
| Kullanıcılar verilerinin silinmesini isteyebilir mi? | (Form gösterirse) **Hayır / uygulanamaz** — uygulama hesap oluşturmaz, geliştiriciye veri göndermez |
| Bağımsız güvenlik incelemesinden geçti mi? | **Hayır** |
| Reklam amaçlı veri topluyor mu? | **Hayır** |

**Neden "Hayır"?** RuzgarMC'nin geliştiriciye ait sunucusu, analiz/çökme raporlama/reklam SDK'sı yok. Microsoft hesabıyla giriş doğrudan Microsoft / Xbox Live sunucularına gider; bu, geliştiricinin veri toplaması değildir. Ayrıntılı açıklama `docs/gizlilik.html` içinde.

> **İzinler ve "Hayır" cevabı çelişmiyor:** Manifest'te `RECORD_AUDIO` (mikrofon) ve `BIND_VPN_SERVICE` (yerel ağ çok oyunculu VPN servisi) izinleri görünür; bunlar veri **toplamaz**. Mikrofon izni yalnızca kullanıcı Ayarlar'dan sesli sohbet / mikrofon özelliğini açtığında istenir; VPN servisi yalnızca kullanıcı aynı ağdaki cihazlarla LAN çok oyunculu oynamak istediğinde çalışır. FCL'nin çökme ekranı (CrashReporter) raporu cihazda dosyaya yazar, hiçbir yere göndermez. Yine de Play incelemesi bu izinleri sorgularsa açıklama alanına şunu yazabilirsin: "RECORD_AUDIO is requested only when the user enables microphone / voice chat in settings. BIND_VPN_SERVICE powers an optional local-network multiplayer (LAN tunneling) feature; no traffic is sent to the developer."

> Play formunda bir açıklama alanı varsa şunu yazabilirsin: "RuzgarMC does not operate any developer backend, analytics or ads SDK. Sign-in with a Microsoft account is handled directly by Microsoft. Game files, mods and server pings are fetched directly from Mojang, Modrinth/CurseForge, mod-loader mirrors and user-added Minecraft servers."

### 6.2 Reklamlar

| Soru | Cevap |
|---|---|
| Uygulamanız reklam içeriyor mu? | **Hayır** |

### 6.3 İçerik derecelendirmesi (IARC anketi)

Play Console → **Politika → Uygulama içeriği → İçerik derecelendirmesi** → e-posta adresini gir → kategori **Oyun**:

- **Şiddet:** "Hafif fantezi şiddeti" (Minecraft'ta yaratık vurma; kan/gerçekçi şiddet yok)
- **Cinsellik / çıplaklık:** Yok
- **Küfür / kaba dil:** Yok
- **Kontrollü maddeler (alkol, tütün, uyuşturucu):** Yok
- **Kumar / şans oyunları:** Yok (sandbox oyun içi para birimi yok)
- **Kullanıcı etkileşimi / çevrim içi:** Evet — çok oyunculu sunucular, sohbet, kullanıcı içeriği (modlar/skinler). "Kullanıcılar arası etkileşim" ve "kullanıcı içeriği paylaşımı" sorularını **Evet** işaretle.
- **Konum paylaşımı:** Hayır
- **Dijital satın alma:** Hayır

Beklenen sonuç: **PEGI 7–12 / ESRB E10+** civarı (IARC nihai dereceyi otomatik hesaplar; anketteki cevaplarını dürüstçe ver).

### 6.4 Hedef kitle

- **Hedef yaş grubu:** **13+** (çocuklara yönelik değil)
- **"Çocuklar için tasarlandı" / Aileler politikası:** **Hayır** (işaretleme; aksi halde tüm Aileler politikası kuralları devreye girer)
- Uygulama çocuklara yönelik olmadığı için reklam/veri kuralları ekstra sıkılaşmaz.

### 6.5 Uygulama erişimi (App access)

- **"Tüm işlevler kısıtlama olmadan kullanılabilir"** seçeneğini seç.
- Not alanı varsa: "Uygulama giriş ekranı göstermeden açılır. Sürümler, modlar, sunucular ve ayarlar Microsoft hesabı olmadan da gezilebilir. Bir oyunu başlatmak için Minecraft Java Edition'a sahip bir Microsoft hesabı gerekir."

### 6.6 Diğer beyanlar

- **Finansal özellikler:** Yok
- **Sağlık:** Yok
- **Devlet uygulaması:** Hayır
- **Haber uygulaması:** Hayır
- **COVID / tıbbi:** Yok
- **Hassas izinler:** Release manifestinde `REQUEST_INSTALL_PACKAGES` yok. AAB'de ölçülen 23 izin (bölüm 10) şunları içeriyor: `MANAGE_EXTERNAL_STORAGE` (oyun dosyaları — bölüm 6.7'deki beyan zorunlu), `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `CHANGE_WIFI_STATE`, `CHANGE_NETWORK_STATE`, `CHANGE_WIFI_MULTICAST_STATE` (LAN çok oyunculu), `RECORD_AUDIO` (isteğe bağlı mikrofon), `POST_NOTIFICATIONS`, `VIBRATE`, `WAKE_LOCK`, `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_DATA_SYNC` + `FOREGROUND_SERVICE_SPECIAL_USE` + `FOREGROUND_SERVICE_CONNECTED_DEVICE` (indirme ve oyun sırasında servis), `BIND_VPN_SERVICE` (Terracotta LAN VPN), `HIGH_SAMPLING_RATE_SENSORS`, `REQUEST_DELETE_PACKAGES`, `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, `MANAGE_DOCUMENTS` (kendi dosya sağlayıcısı), `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` (yalnızca Android 8–10 için anlamlı), `DUMP`.

### 6.7 Tüm dosyalara erişim (MANAGE_EXTERNAL_STORAGE) beyanı — en kritik adım

FCL çekirdeği oyun dosyalarını (sürümler, modlar, dünyalar, kaynak paketleri, loglar) **paylaşılan depolamada** `/sdcard/FCL` altında tutar ve ilk açılışta `Environment.isExternalStorageManager()` false ise kullanıcıdan "Tüm dosyalara erişim" izni ister; izin verilmezse uygulama açılmaz (`SplashActivity.checkPermission`). Play, API 30+ hedefleyen uygulamalarda bu izni **Permissions Declaration Form** olmadan yayına izin vermez.

Play Console'da bu form genelde **Uygulama içeriği → Hassas izinler / Tüm dosyalara erişim** veya AAB yüklenince açılan **"MANAGE_EXTERNAL_STORAGE iznini kullanma nedeninizi seçin"** ekranında çıkar. Önerilen seçim ve açıklama:

- **Kategori:** "Dosya yöneticisi" veya "Belge yönetimi" (oyun başlatıcıları Google'ın izin verilen kullanım listesinde **açıkça yok**; en yakın kategori budur).
- **Açıklama (İngilizce yaz):**
  > "RuzgarMC is an open-source launcher that runs Minecraft: Java Edition on Android. The Java game engine and its mod loaders require direct file-system paths on shared storage (`/sdcard/FCL/.minecraft`) for game versions, mods, resource packs, worlds and logs, which cannot be accessed through the Storage Access Framework. The All files access permission is used only to create, read and manage these game files selected by the user. The app does not collect, upload or share any personal files or user data."

**Dürüst uyarı:** Google'ın izin verilen kullanım örnekleri arasında dosya yöneticisi, antivirüs, yedekleme, belge yönetimi, cihazlar arası geçiş gibi maddeler var; oyun başlatıcı **bu listede değil**. Bu yüzden bu izin, incelemede takılma ihtimali en yüksek maddedir (bölüm 8). Beyan formu doldurulmadan AAB'yi üretime gönderemezsin; form reddedilirse veya inceleme bu yüzden dönerse iki seçenek var:

1. **Kapsamlı depolama (scoped storage) sürümü (kalıcı çözüm):** Release build'de `MANAGE_EXTERNAL_STORAGE` kaldırılır; `FCLPath` içindeki `LOG_DIR`, `SHARED_COMMON_DIR`, `CONTROLLER_DIR`, `SHARE_DIR` ve doğrudan `/sdcard/FCL` kullanan diğer yerler (`ModpackHelper`, `ManuallyCreatedModpackInstallTask`, `ModUpdatesPage`, `ProcessService`) uygulamaya özel `Android/data/com.ruzgar.mc/files/FCL` klasörüne yönlendirilir, `SplashActivity.hasPermission()` Play build'inde `true` döner. Bu, **gerçek cihazda test edilmesi gereken** bir kod değişikliğidir (dosya tarayıcı, mod paketi içe aktarma ve dışa aktarma yolları kontrol edilmeli); bu ortamda Android cihaz/emülatör olmadığı için uygulanmadı.
2. **Beyanı itirazla savunmak:** İzin verilmezse Play Console'daki karar e-postasındaki itiraz (appeal) bağlantısını kullanıp oyun motorunun SAF ile çalışamayacağını belgelemek. Sonuç garanti değildir.

---

## 7. Test ve yayınlama akışı

1. **Dahili test (Internal testing):** Kendi e-postanı ekle → 1–2 dakikada Play linki gelir → kendi telefonuna kur, aç, dene. (En hızlı "gerçek cihazda çalışıyor mu" kontrolü bu.)
2. **Kapalı test (Closed testing):** Yeni kişisel hesaplarda zorunlu: **12 test kullanıcısı** ekle (e-posta listesi), hepsi linke tıklayıp katılsın, **14 gün** boyunca kaldırma. Süre dolunca Play Console "Üretim için başvur" butonu açar.
3. **Üretim (Production):** Yeni sürüm oluştur → AAB zaten yüklüyse "Kitaplıktan ekle" → sürüm notları → **İncelemeye gönder**.
4. İnceleme genelde **1–7 gün** sürer; ilk uygulamada bazen daha uzun. Sonuç e-postayla gelir.

---

## 8. İncelemede takılabileceğin noktalar (dürüst riskler)

| Risk | Olasılık | Ne yapılır |
|---|---|---|
| **Minecraft / Mojang marka itirazı** | Orta | Başlıkta "Minecraft" yok, açıklamada "Minecraft Java Edition ile uyumlu / için" şeklinde ve sonunda "Mojang / Microsoft ile bağlantılı değildir" ibaresi var. Reddedilirse başlık ve açıklamadaki "Minecraft" kelimelerini "Java Edition" / "sandbox oyunu" ile değiştir. |
| **Çevrimdışı (offline) hesap modu** | Orta | FCL tabanlı uygulamada Microsoft hesabı olmadan da takma adla oyun başlatılabiliyor. Play bunu "lisanssız içeriğe erişim" olarak görebilir. Reddedilirse Play build'inde çevrimdışı hesap seçeneğini kapatmak gerekir (kod değişikliği; ayrı iş). Mağaza metinlerinde çevrimdışı moddan bahsedilmiyor. |
| **Oyun dosyalarının Mojang'dan indirilmesi** | Düşük–orta | Dosyalar resmi Mojang sunucularından, kullanıcının kendi hesabı/lisansıyla indiriliyor; uygulama oyunu içermiyor. Açıklamada bu net yazıyor. |
| **Ekran görüntüleri (mockup)** | Orta | Gerçek cihaz görüntüsü istenirse Android telefonda alınan gerçek ekran görüntüleriyle değiştir (bkz. bölüm 5). |
| **Hedef API / 16 KB sayfa** | Düşük | targetSdk 36 (2026 zorunluluğu karşılanıyor). 16 KB bellek sayfası zorunluluğu Şubat 2027'de başlıyor; native kütüphanelerin (SDL, LWJGL) 16 KB uyumu ayrıca test edilmeli. |
| **API 36 edge-to-edge** | Orta (kullanıcı deneyimi) | Android 15+ cihazlarda sistem çubukları şeffaf; RuzgarHomeActivity ve RuzgarServersActivity inset uyguluyor, ancak FCL'nin diğer ekranları (Sürümler, Modlar...) eski tasarım olduğu için içerik sistem çubuğunun altına girebilir. Gerçek cihazda denenmesi gerekiyor. |
| **Tüm dosyalara erişim (`MANAGE_EXTERNAL_STORAGE`)** | **Yüksek** | FCL oyun dosyalarını `/sdcard/FCL` altında tuttuğu için izin gerekli; Play'in izin verilen kullanım listesinde oyun başlatıcı yok. Önce bölüm 6.7'deki beyan formunu eksiksiz doldur; reddedilirse kapsamlı depolama sürümüne (Play build'de `Android/data/com.ruzgar.mc/files`) geç veya itiraz et. |
| **VPN servisi (`BIND_VPN_SERVICE`)** | Düşük–orta | Yalnızca Terracotta LAN çok oyunculu tüneli için; Play'in VPN politikası beyanı isteyebilir. Trafik geliştiriciye gitmez, kullanıcı başlatmadan çalışmaz. Sorun çıkarsa Play build'inde Terracotta özelliği kapatılabilir. |
| **Mikrofon izni (`RECORD_AUDIO`)** | Düşük | Ayarlar'daki sesli sohbet/mikrofon seçeneği için yalnızca kullanıcı isterse istenir; arka planda kayıt yok. Veri güvenliği formunda "toplanmıyor" cevabıyla çelişmediği bölüm 6.1'de açıklandı. |
| **Diğer izinler (`REQUEST_DELETE_PACKAGES`, `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`)** | Düşük | İndirme / kurulum temizliği ve uzun oyun oturumları için; Play ek açıklama isterse aynı şekilde yanıtlanır. |
| **AAB boyutu (dört ABI)** | Düşük | AAB 324,1 MB (339.882.144 bayt); dört ABI'yi de içerir (arm64-v8a, armeabi-v7a, x86, x86_64). Play cihaz başına yalnızca ilgili ABI'yi indirir (arm64 native kütüphaneler ≈ 23 MB sıkıştırılmış). Base modül sınırı 500 MB olduğundan sığar; Play Console yine de uyarırsa `-Darch=arm64` varyantı (≈ 243 MB) denenebilir. |
| **GPL-3.0 uyumu** | Düşük | Fork deposu (`ruzgar-pixel/RuzgarMC-Android`) herkese açık; kaynak kod Play'in istediği şekilde erişilebilir. |

> Reddedilirsen panik yapma: Play Console → "Politika → Uygulama içeriği" veya e-postadaki itiraz linkinden **itiraz (appeal)** edebilirsin; genelde neyin düzeltilmesi gerektiği yazar.

---

## 9. Yayından sonra

- **Yeni sürüm çıkarmak:** Fork'ta `FCL/build.gradle.kts` içinde `versionCode`'u artır (ör. 20201) ve `versionName`'i güncelle → commit → Actions'ta "Play Store AAB" → yeni `.aab`'yi Play Console'a yükle. Aynı upload key kullanıldığı için Play "upload key" doğrulaması sorunsuz geçer.
- **GitHub'daki beta APK'sı:** `com.tungsten.fcl.debug` paket adıyla ayrı bir uygulama olarak kalmaya devam eder; Play sürümü `com.ruzgar.mc` ile **aynı cihazda yan yana** kurulabilir ama verileri (dünyalar, modlar) paylaşılmaz.
- **Play sürümünde güncelleme:** Uygulama içi "Güncellemeler" menüsü Play build'inde "Güncellemeler Google Play üzerinden gelir" mesajı gösterir; APK indirmez (Play politikası).
- **Keystore yedeği:** `C:\Users\ruzga\Documents\RuzgarMC-Play` klasörünü yedekle. Play Console'daki "Uygulama imzalama" sayfasından yayın sertifikasının SHA-256'sını not al.
- **Site:** `docs/index.html` üzerinde Play bağlantısı yayına girdikten sonra eklenebilir (şu an için hazır değil; yayınlanınca `https://play.google.com/store/apps/details?id=com.ruzgar.mc` adresini siteye ve README'ye ekle).

---

## 10. AAB doğrulaması — ölçülen sonuçlar

Son doğrulanan AAB: **run `50814360223`** (fork commit `912b30e`, workflow **Play Store AAB**), indirilen dosya `C:\Users\ruzga\Documents\RuzgarMC-Play\aab\FCL-release.aab`. Yerel Android SDK gerekmedi; inceleme Python (`zipfile`, proto manifest okuma) ve JDK `keytool` / `jarsigner` ile yapıldı.

| Kontrol | Ölçülen sonuç |
|---|---|
| Dosya | `FCL-release.aab`, **339.882.144 bayt (324,14 MB)**, 1734 ZIP girdisi, bütünlük testi temiz |
| SHA-256 (AAB) | `4c7976a86a49cf194d8cdab305c9611352578ed449d9e40cb4d2dfbdb1e8606f` |
| Paket adı | **`com.ruzgar.mc`** (manifest `package`), `com.tungsten.fcl` yalnızca iç sınıf/paket adlarında (FCL çekirdeği) |
| Sürüm | `versionCode 20200`, `versionName 2.2.0` |
| SDK | `minSdk 26`, `targetSdk 36`, `compileSdk 36` |
| İmza | `META-INF/RUZGAR.RSA`; `jarsigner -verify` → **jar verified**; sertifika `CN=RuzgarMC, OU=RuzgarMC, O=RuzgarMC, L=Istanbul, C=TR`, geçerlilik 2054-05-08'e kadar; **SHA-256 `A7:78:58:52:94:60:52:2F:E6:8A:71:85:F4:2E:F4:D4:1F:1B:6C:33:9F:5C:71:92:FA:E2:AD:7F:0F:A1:02:04`** (upload key ile aynı) |
| `REQUEST_INSTALL_PACKAGES` | **Yok** ✅ (release manifestinden kaldırıldı) |
| `MANAGE_EXTERNAL_STORAGE` | **Var** ⚠️ — Play izin beyanı zorunlu (bölüm 6.7) |
| İzin sayısı | 23 (tam liste bölüm 6.6'da) |
| ABI | `arm64-v8a` 36 native kütüphane, `armeabi-v7a` 36, `x86` 35, `x86_64` 35 |
| Sınıflar (dex) | `RuzgarHomeActivity`, `RuzgarServersActivity`, `RuzgarServerPing`, `RuzgarServersStore`, `RuzgarUpdateManager` mevcut; `isPlayBuild` bayrağı dex'te doğrulandı |
| Metinler | `resources.pb` içinde `RuzgarMC`, `Tüm dosyalara erişim`, `All files access`, `Welcome to RuzgarMC`, `RuzgarMC'ye hoş geldin` bulundu; `values-vi` içindeki `Fold Craft Launcher` uygulama adı kaldırıldı |

Kendi bilgisayarında yeniden doğrulamak istersen (Git Bash / WSL):

```bash
AAB=FCL-release.aab
sha256sum "$AAB"                                   # 4c7976a8...
unzip -l "$AAB" | grep -E "META-INF/.*\.RSA"       # META-INF/RUZGAR.RSA
keytool -printcert -jarfile "$AAB"                 # SHA256: A7:78:58:... (upload key)
jarsigner -verify "$AAB" | head -n 1               # jar verified.
# AAB manifest'i protobuf'tur (ikili XML değil); string araması için:
unzip -p "$AAB" base/manifest/AndroidManifest.xml | strings | grep -E "com\.ruzgar\.mc|20200|2\.2\.0|targetSdkVersion"
unzip -p "$AAB" base/manifest/AndroidManifest.xml | strings | grep -c "REQUEST_INSTALL_PACKAGES"   # 0 beklenir
unzip -p "$AAB" base/manifest/AndroidManifest.xml | strings | grep "MANAGE_EXTERNAL_STORAGE"        # beyan gerektirir
```

> Not: `jarsigner -verify` bazı `base/res/...xml` girdileri için "signed in JarFile but is not signed in JarInputStream" uyarısı basar; ilk satır **`jar verified.`** olduğu ve `META-INF/RUZGAR.RSA` bulunduğu sürece imza geçerlidir (AAB'lerde görülen bilinen bir uyarıdır).
