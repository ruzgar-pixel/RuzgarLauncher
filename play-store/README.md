# RuzgarMC — Google Play mağaza paketi

Bu klasör, RuzgarMC Android 2.2.0'ı Google Play'e yüklemek için gereken her şeyi içerir.
**Yükleme henüz yapılmadı**; Play Console hesabı ve AAB yüklemesi sana ait adımlar (rehber: `play-console-rehberi.md`).

| Dosya | Ne işe yarar |
|---|---|
| `play-console-rehberi.md` | Adım adım Play Console rehberi: hesap, uygulama oluşturma, AAB yükleme, form cevapları, test/yayın akışı, riskler |
| `magaza-metinleri.md` | Kopyala-yapıştır TR + EN başlık, kısa açıklama, tam açıklama, sürüm notları, kategori/etiket önerileri |
| `gizlilik-politikasi.html` | Gizlilik politikasının kopyası (yayındaki asıl sayfa: `https://ruzgar-pixel.github.io/RuzgarLauncher/gizlilik.html`) |
| `gorseller/ikon-512.png` | 512×512 uygulama simgesi |
| `gorseller/one-cikan-grafik-1024x500.png` | 1024×500 öne çıkan grafik |
| `gorseller/01..06-*.png` | 1080×1920 telefon ekran görüntüleri (6 adet) |

## Hızlı özet

- **Paket adı:** `com.ruzgar.mc` (beta APK'sı `com.tungsten.fcl.debug` olarak kalır)
- **Sürüm:** `2.2.0` / `versionCode 20200` · `minSdk 26` · `targetSdk 36`
- **AAB üretimi:** `ruzgar-pixel/RuzgarMC-Android` → **Actions → Play Store AAB → Run workflow** → artifact `RuzgarMC-play-aab`
- **Upload key:** `C:\Users\ruzga\Documents\RuzgarMC-Play\ruzgar-release.jks` (alias `ruzgar`, parolalar `CREDENTIALS.txt`, SHA-256 `A7:78:58:52:94:60:52:2F:E6:8A:71:85:F4:2E:F4:D4:1F:1B:6C:33:9F:5C:71:92:FA:E2:AD:7F:0F:A1:02:04`)
- **Gizlilik politikası URL'si:** `https://ruzgar-pixel.github.io/RuzgarLauncher/gizlilik.html`

## Dürüst notlar

- `gorseller/` içindeki telefon görüntüleri `mobile-onizleme/` HTML mockup'larından üretilmiş tanıtım görselleridir; **gerçek cihaz ekran görüntüsü değildir** (Play gerçek görüntü isteyebilir).
- Play AAB'si GitHub Actions'ta derlenip statik olarak incelendi; fiziksel Android cihaz / emülatörde kurulum, açılış, oyun başlatma ve API 36 edge-to-edge davranışı test edilmedi.
- Play incelemesinde marka ("Minecraft"), çevrimdışı hesap modu veya mockup ekran görüntüleri nedeniyle ret riski var; olası çözümler rehberin 8. bölümünde.
- **En yüksek ret riski:** FCL çekirdeği oyun dosyalarını `/sdcard/FCL` altında tuttuğu için manifestte `MANAGE_EXTERNAL_STORAGE` (Tüm dosyalara erişim) izni var. Play bunun için zorunlu bir izin beyanı formu ister ve oyun başlatıcılar Google'ın izin verilen kullanım listesinde yoktur. Beyan metni, alternatif kapsamlı depolama planı ve diğer izinler (VPN, mikrofon) rehberin 6.7 ve 8. bölümlerinde.
