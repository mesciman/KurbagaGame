# Kurbağanın Eve Dönüşü

Mino adlı sevimli bir kurbağayı nilüferlerden zıplatarak yuvasına ulaştırdığınız, tarayıcıda çalışan özgün bir Three.js oyunudur. Proje; sıcak low-poly görsel dil, kısa oyun döngüsü, üç veri odaklı bölüm, dokunmatik kontrol ve cihazda saklanan ilerleme ile sunulabilir bir vertical slice olarak hazırlanmıştır.

## Kurulum

Node.js `22.13.0` veya üstü gerekir.

```bash
npm install
npm run dev
```

Geliştirme sunucusu varsayılan olarak `http://localhost:3000` adresinde açılır.

## Komutlar

```bash
npm run dev        # geliştirme sunucusu
npm run build      # üretim derlemesi
npm run start      # üretim derlemesini yerelde çalıştır
npm test           # Vitest birim testleri
npm run lint       # ESLint denetimi
npm run typecheck  # TypeScript tür denetimi
```

## Kontroller

- Hareket: yön tuşları veya `W`, `A`, `S`, `D`
- Yeniden başlatma: `R`
- Duraklatma/devam: `Esc`
- Mobil: ekranda kaydırma veya sağ alttaki büyük yön düğmeleri

Bir zıplama sürerken en fazla tek hareket girdisi sıraya alınır. Sekme arka plana geçtiğinde oyun otomatik olarak duraklar.

## Bölümler

1. **Sakin Gölet:** Sabit nilüferler, üç sinek ve öğretici kontrol noktası.
2. **Hareketli Sular:** Salınan nilüferler, okunabilir balık uyarıları ve altın sinek.
3. **Ayışığı Yolu:** Ateş böcekleri, batan yapraklar, hareketli kaplumbağalar ve final kutlaması.

Her bölüm `src/game/levels.ts` içinde veri olarak tanımlanır. Yeni bölüm eklemek için çekirdek oyun döngüsünü değiştirmek gerekmez.

## Ekran görüntüleri

| Masaüstü menü | Masaüstü oynanış | Mobil final bölümü |
|---|---|---|
| ![Masaüstü başlangıç menüsü](./screenshots/01-menu-desktop.png) | ![Sakin Gölet masaüstü oynanışı](./screenshots/02-gameplay-desktop.png) | ![Ayışığı Yolu mobil oynanışı](./screenshots/04-level-3-mobile.png) |

Ek olarak [mobil kontrol görünümü](./screenshots/03-gameplay-mobile.png) ve [yolculuk tamamlandı ekranı](./screenshots/05-journey-complete-mobile.png) bulunur.

## Mimari

- `app/`: sayfa kabuğu, metadata ve responsive arayüz stilleri
- `src/game/`: seviye verisi, deterministik kurallar, kayıt ve ana oyun döngüsü
- `src/core/`: klavye/dokunma girdisi ve Web Audio ses yönetimi
- `src/entities/`: kodla oluşturulmuş Mino karakteri
- `src/ui/`: erişilebilir HTML arayüz katmanı
- `tests/`: harita, skor, can, kontrol noktası, bitiş ve kayıt testleri

Three.js sahnesi Vanilla TypeScript ile yönetilir. Sayfa kabuğu yalnızca dağıtım ortamının istemci yaşam döngüsünü başlatır; sahne, varlıklar, giriş, durum makinesi ve UI denetimi framework bağımsız sınıflardadır. Ayrıntılar [TECHNICAL_NOTES.md](./TECHNICAL_NOTES.md) dosyasındadır.

## Kayıt ve erişilebilirlik

`localStorage` üzerinde açılan bölüm, en iyi skorlar, en iyi süreler, ses ve kalite tercihi saklanır. Bozuk veya kapalı depolama oyunu durdurmaz.

Butonlar klavye ile kullanılabilir, focus durumları görünürdür, durum mesajları ekran okuyucular için duyurulur ve `prefers-reduced-motion` tercihinde kamera ile geçiş hareketleri azaltılır. Kritik bilgi yalnızca renkle verilmez.

## Asset ve lisans

Karakter, platform, çevre ve ses efektleri proje içinde kodla üretilmiştir. Font ve yazılım lisansları [CREDITS.md](./CREDITS.md) dosyasında listelenmiştir. Kaynak kod MIT lisanslıdır; ayrıntılar [LICENSE](./LICENSE) dosyasındadır.

## Bilinen sınırlamalar

- Balık ve platform hareketleri oynanış okunabilirliğini korumak için görsel olarak sınırlandırılmıştır; tam fizik simülasyonu kullanılmaz.
- Sesler indirilen örnekler yerine hafif Web Audio sentezidir.
- Kayıtlar cihaz ve tarayıcı profiline özeldir; hesaplar arasında eşitlenmez.

## Sonraki geliştirme fikirleri

- Günlük süre denemesi ve hayalet tekrar
- Oyun kolu desteği
- Yeni mevsim temaları ve bölüm düzenleyici
- Daha geniş ses ambiyansı ve özgün müzik
- Erişilebilir, isteğe bağlı yüksek kontrast modu
