# Kurbağanın Eve Dönüşü

## Codex İçin Üst Düzey Three.js Oyun Üretim Brifi

> Bu dosya doğrudan bir kodlama ajanına verilmek üzere hazırlanmıştır. Projeyi yalnızca planlama; çalışma alanını incele, gerekli dosyaları oluştur, bağımlılıkları kur, oyunu uygula, test et ve oynanabilir durumda teslim et.

---

## 1. Rolün ve ana hedefin

Kıdemli bir web oyun geliştiricisi, teknik sanatçı ve UI/UX tasarımcısı gibi çalış.

Three.js kullanarak tarayıcıda çalışan, **Crossy Road'un okunaklı izometrik yaklaşımından esinlenen fakat özgün kimliğe sahip**, sevimli ve yüksek görsel kalitede küçük bir oyun geliştir.

Oyunun adı:

> **Kurbağanın Eve Dönüşü**

Oyuncu, sevimli bir kurbağayı gölet boyunca nilüfer yapraklarına zıplatarak karşı kıyıdaki yuvasına ulaştırır. Sinekler toplanır, hareketli tehlikelerden kaçılır ve kısa bölümler tamamlanır.

Hedef, teknik demo değil; ilk açılıştan itibaren cilalı, tutarlı, oynanması zevkli ve sunulabilir bir **vertical slice** üretmektir.

---

## 2. Çalışma biçimi ve yetki

- Önce mevcut çalışma alanını, varsa `AGENTS.md` dosyalarını, mevcut paketleri ve proje yapısını incele.
- Uygun bir mevcut proje varsa onu koruyarak geliştir; boş çalışma alanında yeni proje oluştur.
- Gerekli npm paketlerini kurabilirsin.
- Three.js ekosistemindeki güncel, bakımı yapılan ve lisansı uygun paketleri kullanabilirsin.
- Gerekirse açık lisanslı ses, font, doku ve 3D asset kullanabilirsin; lisans ve kaynaklarını `CREDITS.md` içinde belirt.
- Dışarıdan indirilen dosyaları yalnızca ihtiyaç varsa projeye dahil et. Ağır ve gereksiz paketlerden kaçın.
- Projenin çalışmasını CDN bağımlılığına bırakma; üretim derlemesi yerel bağımlılıklarla yapılabilsin.
- Karar gerektiren küçük ayrıntılarda kullanıcıyı bekletme; bu brife uygun en iyi profesyonel kararı ver.
- Büyük kapsam değişikliği veya ücretli/kapalı lisanslı kaynak gerekirse dur ve bildir.

---

## 3. Tercih edilen teknoloji yığını

Temel tercih:

- Vite
- TypeScript
- Three.js
- HTML ve modern CSS
- ESLint ve Prettier

İhtiyaç hâlinde kullanılabilecek paketler:

- `@tweenjs/tween.js` veya GSAP: kontrollü animasyonlar
- `howler`: ses yönetimi
- `three-mesh-bvh`: gerçekten gerekli olursa hızlandırılmış kesişim testleri
- `lil-gui`: yalnızca development modunda ayar paneli
- Vitest: oyun mantığı için birim testleri
- Playwright: temel oynanış ve responsive smoke testleri

Fizik motoru zorunlu değildir. Kare tabanlı zıplama ve çarpışmalar için deterministik oyun mantığı tercih et. Rapier veya Cannon-es ancak somut fayda sağlıyorsa kullan.

React veya React Three Fiber kullanma; kullanıcı ayrıca istemedikçe Vanilla TypeScript + Three.js ile ilerle.

---

## 4. Tasarım vizyonu

### Genel sanat yönetimi

Görsel dil:

- Premium low-poly / stylized 3D
- Minyatür diorama hissi
- Yuvarlatılmış, oyuncak benzeri formlar
- Pastel ama soluk olmayan renkler
- Temiz siluetler ve güçlü görsel hiyerarşi
- Çocukça görünmeden sevimli ve sıcak atmosfer

Crossy Road'dan yalnızca okunabilir kamera, kare tabanlı hareket ve kısa oyun döngüsü konusunda ilham al. Karakter, harita, renk paleti, UI ve oyun kuralları özgün olsun.

### Renk paleti

Başlangıç paleti olarak aşağıdaki tonları değerlendir; kontrast ve erişilebilirliğe göre iyileştirebilirsin:

```text
Derin su       #287C8E
Açık su        #4CB7C5
Nilüfer        #69B96B
Kurbağa        #84D65A
Kurbağa gölge  #3F8F50
Çiçek pembe    #F28CB1
Sıcak sarı     #FFD166
Toprak         #9A6B4F
Krem UI        #FFF7E8
Koyu metin     #17333A
```

### Kamera

- İzometrik hissi veren `OrthographicCamera` kullanmayı öncelikle değerlendir.
- Kurbağa her zaman kolayca seçilebilsin.
- Kamera hareketleri yumuşak ve rahatsız etmeyen biçimde kurbağayı takip etsin.
- Haritanın ilerisi görülsün; tehlikeler oyuncuya haksız biçimde son anda çıkmasın.
- Bölüm başlangıcında 1–2 saniyelik kısa bir tanıtım kamera hareketi yapılabilir.

### Işık ve render

- Yumuşak ana ışık, dolgu ışığı ve ambient/hemisphere ışığı kullan.
- Yumuşak gölge üret; performans için gölge haritasını sınırlı tut.
- Renk yönetimini ve tone mapping'i bilinçli ayarla.
- Ortam temas gölgesi veya hafif ambient occlusion değerlendir.
- Bloom yalnızca ateş böcekleri, yıldız veya büyülü efektlerde çok ölçülü kullanılabilir.
- Ağır post-processing zinciri kurma.

---

## 5. Ana karakter: Mino

Kurbağanın adı **Mino** olsun.

Karakter özellikleri:

- Büyük, canlı ve takip edilebilir gözler
- Hafif tombul gövde
- Belirgin arka ayaklar
- Yumuşak ve esnek squash-and-stretch animasyonu
- Zıplamadan önce çömelme
- Havada uzama
- Yere inince kısa sıkışma ve toparlanma
- Boşta beklerken göz kırpma ve nefes alma
- Uzun süre hareket edilmezse etrafa bakma
- Sinek yakalayınca kısa dil veya sevinç animasyonu
- Suya düşünce korkutmayan, komik bir sıçrama efekti

Karakteri kodla oluşturulmuş geometrilerle yüksek kalitede yapabilir veya uygun lisanslı optimize bir GLB model kullanabilirsin. Dış model kullanılırsa stil bütünlüğünü, poly sayısını ve lisansı doğrula.

Animasyonlar, kontrol hissinden ödün vermemeli. Oyuncu girdisi hızlı algılanmalı; yalnızca görsel hareket yumuşatılmalıdır.

---

## 6. Oyun döngüsü

Temel döngü:

```text
Yön seç → Hedef kareyi doğrula → Mino zıplasın → Sonucu değerlendir
→ Sinek/bonus topla → Tehlikeden kaç → Kontrol noktasına veya yuvaya ulaş
```

### Kontroller

Masaüstü:

- Yön tuşları
- `W`, `A`, `S`, `D`
- `R`: bölümü yeniden başlat
- `Esc`: duraklat

Mobil:

- Kaydırma hareketleri veya büyük yön düğmeleri
- Yanlışlıkla sayfanın kaymasını ve çift dokunma yakınlaştırmasını uygun şekilde engelle

Kontroller:

- Kuyruklanmış tek girdiye izin verebilir; kontrolsüz input birikimine izin verme.
- Bir zıplama tamamlanmadan yeni fiziksel hareket başlatma.
- Hareket gecikmesi düşük olsun.
- Girdi biçimi değiştiğinde uygun kontrol ipuçlarını göster.

---

## 7. Harita ve bölüm tasarımı

En az **üç kısa bölüm** hazırla. Her bölüm 45–90 saniyede tamamlanabilsin.

### Bölüm 1 — Sakin Gölet

Öğretici bölüm:

- Sabit nilüferler
- Üç sinek
- Güvenli kontrol noktası
- Geniş hareket alanı
- Tehlike olmadan temel zıplama öğretimi

### Bölüm 2 — Hareketli Sular

- Yavaşça sağa-sola hareket eden nilüferler
- Su altında yüzerek yaklaşan balık gölgeleri
- Belirli aralıklarla sıçrayan balık
- Zamanlamaya dayalı geçişler

### Bölüm 3 — Ayışığı Yolu

- Akşam renk paleti
- Ateş böcekleri
- Kısa süre sonra batan nilüferler
- Dost kaplumbağalar hareketli platform görevi görür
- Bölüm sonunda yuva ve küçük kutlama sahnesi

Haritalar veri odaklı tanımlansın. Yeni bölüm eklemek için çekirdek oyun kodunu değiştirmek gerekmemeli.

Örnek yaklaşım:

```ts
interface LevelDefinition {
  id: string;
  name: string;
  theme: 'day' | 'sunset' | 'night';
  grid: TileDefinition[][];
  flies: CollectibleSpawn[];
  hazards: HazardSpawn[];
  checkpoints: GridPosition[];
}
```

---

## 8. Oyun mekanikleri

### Zemin türleri

- Çimen: güvenli
- Sabit nilüfer: güvenli
- Hareketli nilüfer: üzerinde taşır
- Batan nilüfer: inişten kısa süre sonra batar
- Kaplumbağa: hareketli güvenli platform
- Su: can kaybettirir
- Yuva: bölümü bitirir

### Toplanabilirler

- Sinek: temel skor
- Altın sinek: nadir bonus
- Ateş böceği: gece bölümünde görsel rota rehberi

### Can ve kontrol noktası

- Başlangıçta üç kalp
- Suya düşme veya tehlikeye çarpma bir kalp azaltır
- Oyuncu son etkin kontrol noktasına döner
- Yeniden doğarken kısa dokunulmazlık ve görsel işaret kullan

### Skor

Skor aşağıdakilere göre hesaplanabilir:

- Toplanan sinekler
- Kalan can
- Bölüm süresi
- Arka arkaya hatasız zıplama

Skor oynanışı boğan ana hedef olmasın; keşfi ve tekrar oynamayı desteklesin.

### Zorluk ilkeleri

- İlk bölüm cezalandırıcı olmamalı.
- Tehlikeler önceden okunabilir animasyon veya ses sinyali vermeli.
- Rastgelelik oyuncuyu kaçınılmaz biçimde öldürmemeli.
- Oyuncu başarısızlığın nedenini anlayabilmeli.

---

## 9. Çevre ve canlılık

Sahnenin küçük ama canlı görünmesi için performans dostu ayrıntılar ekle:

- Hafif su dalgaları
- Nilüfer çevresinde halka biçimli ripple efektleri
- Sazlıklar ve küçük çiçekler
- Su altında geçen balık gölgeleri
- Kıyıda küçük taşlar ve mantarlar
- Uçuşan kelebek veya ateş böcekleri
- Hafif ortam parçacıkları
- Rüzgârla küçük salınım yapan bitkiler
- Uzakta yumuşak sis veya gradient arka plan

Suyu pahalı gerçekçilik yerine stilize shader, vertex hareketi veya hafif normal/renk animasyonuyla oluştur. Mobil performansı koru.

---

## 10. Arayüz ve kullanıcı deneyimi

Arayüz 3D sahneyi kapatmayan, sıcak ve modern bir oyun arayüzü olmalı.

### Başlangıç ekranı

- Oyun logosu
- “Oyna” düğmesi
- Ses aç/kapat
- Kısa kontrol açıklaması
- Mino'nun küçük boşta bekleme animasyonu

### Oyun HUD

- Sol üst: üç kalp
- Üst orta veya sağ: sinek sayacı
- Gerektiğinde kısa görev metni
- Mobilde alt bölgede şeffaf kontrol alanı

### Durum ekranları

- Duraklatma
- Bölüm tamamlandı
- Oyun bitti
- Yeniden oyna
- Sonraki bölüm

UI özellikleri:

- Sistem fontu yerine uygun, okunaklı ve lisanslı bir display fontu kullanılabilir.
- Butonlar klavye ile erişilebilir olsun.
- Focus durumları görünür olsun.
- Renk körlüğünde bilgi yalnızca renkle verilmesin.
- `prefers-reduced-motion` durumunda kamera sarsıntısı ve yoğun animasyon azaltılsın.

---

## 11. Ses tasarımı

Sesler kısa, sevimli ve rahatsız etmeyen biçimde kullanılmalı:

- Zıplama
- Nilüfere iniş
- Sinek toplama
- Suya düşme
- Kontrol noktası
- Bölüm tamamlama
- Hafif gölet ambiyansı

Tarayıcı otomatik oynatma kurallarına uy. Ses, ilk kullanıcı etkileşiminden sonra başlasın. Ses aç/kapat tercihini sakla.

Ses bulunamazsa geçici olarak Web Audio API ile basit sentezlenmiş efekt üretilebilir; finalde lisans bilgisi net olmalıdır.

---

## 12. Teknik mimari

Önerilen modüler yapı:

```text
src/
├── main.ts
├── app/
│   ├── App.ts
│   ├── GameState.ts
│   └── constants.ts
├── core/
│   ├── Renderer.ts
│   ├── CameraController.ts
│   ├── AssetManager.ts
│   ├── AudioManager.ts
│   └── InputManager.ts
├── game/
│   ├── Game.ts
│   ├── LevelManager.ts
│   ├── FrogController.ts
│   ├── CollisionSystem.ts
│   ├── ScoreSystem.ts
│   └── SaveSystem.ts
├── entities/
│   ├── Frog.ts
│   ├── LilyPad.ts
│   ├── Turtle.ts
│   ├── Fish.ts
│   └── Fly.ts
├── levels/
│   ├── levelTypes.ts
│   ├── level01.ts
│   ├── level02.ts
│   └── level03.ts
├── effects/
│   ├── RippleEffect.ts
│   ├── SplashEffect.ts
│   └── ParticlePool.ts
├── ui/
│   ├── UIController.ts
│   └── screens/
└── styles/
    └── main.css
```

Bu yapı bir öneridir; mevcut proje standartlarına göre sadeleştirebilirsin.

### Oyun durumları

Açık bir state machine kullan:

```text
BOOT → MENU → INTRO → PLAYING → PAUSED
                         ↓          
                   LEVEL_COMPLETE
                         ↓
                      PLAYING

PLAYING → PLAYER_HIT → PLAYING veya GAME_OVER
```

Tek bir `update(deltaTime)` döngüsü kullan. Oyun hızı ekran yenileme oranına bağımlı olmasın. `deltaTime` değerini ani sekme dönüşlerinde sınırla.

### Performans

- Mobilde 30 FPS alt sınır, masaüstünde 60 FPS hedefle.
- Tekrarlanan nesnelerde `InstancedMesh` değerlendir.
- Geometri ve materyalleri paylaş.
- Parçacıklarda object pooling kullan.
- Görünmeyen efektleri durdur.
- Düşük güçlü cihazlar için gölge ve efekt kalitesini azaltan otomatik kalite seçeneği oluştur.
- Gereksiz raycast ve her karede allocation yapma.

---

## 13. Asset ve lisans politikası

Tercih sırası:

1. Kodla üretilen özgün geometriler
2. CC0 veya açıkça ticari kullanıma uygun assetler
3. Atıf gerektiren açık lisanslı assetler

Her dış kaynak için `CREDITS.md` içinde şunları yaz:

- Asset adı
- Üretici
- Kaynak bağlantısı
- Lisans
- Projede kullanıldığı yer

Lisansı belirsiz görsel, ses, font veya model kullanma. Crossy Road'a ait telifli assetleri kopyalama.

---

## 14. Kayıt sistemi

`localStorage` kullanarak aşağıdakileri sakla:

- Açılan bölümler
- Bölüm başına en yüksek skor
- En iyi süre
- Ses tercihi
- Kalite tercihi

Kayıt bozuksa uygulama çökmemeli; güvenli varsayılana dönmeli.

---

## 15. Test ve kalite güvencesi

En az aşağıdaki testleri uygula:

### Birim testleri

- Harita sınırı kontrolü
- Hedef kare doğrulama
- Skor hesabı
- Can azaltma
- Kontrol noktası seçimi
- Bölüm tamamlanma koşulu
- Kayıt verisi doğrulama

### Uçtan uca / smoke test

- Ana menü açılıyor.
- Oyun başlıyor.
- Klavye girdisi kurbağayı hareket ettiriyor.
- Yeniden başlatma çalışıyor.
- Responsive görünüm açılıyor.
- Sayfa konsol hatası üretmiyor.

### Manuel kontrol

- Chrome, Edge ve Firefox
- Masaüstü ve mobil genişlik
- Ses açık/kapalı
- Klavye ve dokunma
- Sekmeden çıkıp geri dönme
- Düşük hareket tercihi

---

## 16. Tamamlanma kriterleri

Proje ancak aşağıdakilerin tamamı sağlandığında bitmiş kabul edilir:

- [ ] `npm install` ve `npm run dev` ile çalışıyor.
- [ ] `npm run build` hatasız tamamlanıyor.
- [ ] Lint ve testler geçiyor.
- [ ] En az üç oynanabilir bölüm bulunuyor.
- [ ] Klavye ve mobil kontrol çalışıyor.
- [ ] Skor, can, kontrol noktası ve bölüm geçişi çalışıyor.
- [ ] Başlangıç, duraklatma, kazanma ve kaybetme ekranları hazır.
- [ ] Görsel dil bütünlüklü ve sunulabilir seviyede.
- [ ] Ses tercihleri çalışıyor.
- [ ] Kayıt sistemi çalışıyor.
- [ ] Kullanılmayan dosya, deneme kodu ve konsol çıktıları temizlenmiş.
- [ ] Dış kaynaklar `CREDITS.md` içinde belirtilmiş.
- [ ] `README.md` eksiksiz.

---

## 17. Teslim dosyaları

Şunları hazırla:

- Çalışan kaynak kod
- `README.md`
- `CREDITS.md`
- `LICENSE` veya lisans açıklaması
- Testler
- Üretim derlemesi
- En az üç ekran görüntüsü
- Kontrolleri ve mimariyi anlatan kısa teknik not

`README.md` içinde:

- Proje özeti
- Kurulum ve çalıştırma
- Komutlar
- Kontroller
- Bölümler
- Mimari özet
- Asset/lisans yönlendirmesi
- Bilinen sınırlamalar
- Sonraki geliştirme fikirleri

yer alsın.

---

## 18. Uygulama sırası

Çalışmayı şu sırada gerçekleştir:

1. Çalışma alanını ve kuralları incele.
2. Kısa uygulama planı oluştur.
3. Proje altyapısını kur.
4. Sahne, kamera ve render temelini tamamla.
5. Veri odaklı örnek bölüm oluştur.
6. Mino ve kare tabanlı zıplama kontrolünü tamamla.
7. Su, güvenli kare, can ve yeniden doğma döngüsünü bitir.
8. Sinek, skor, yuva ve bölüm tamamlama sistemini ekle.
9. İkinci ve üçüncü bölümü ekle.
10. Görsel efektleri, çevreyi ve sesleri cilala.
11. Menüleri, mobil kontrolü ve erişilebilirliği tamamla.
12. Testleri yaz ve çalıştır.
13. Build, lint ve test hatalarını gider.
14. Oyunu tarayıcıda görsel olarak kontrol et; sorunları düzelt.
15. Dokümantasyonu ve ekran görüntülerini hazırla.

Yalnızca başlangıç iskeleti bırakma. Güvenli ve makul kapsam içinde proje tamamlanana kadar ilerle.

---

## 19. Referanslar

Mekanik ve teknik yaklaşım için:

- Three.js: <https://threejs.org/>
- Three.js örnek galerisi: <https://threejs.org/examples/>
- Three.js GitHub: <https://github.com/mrdoob/three.js>
- Crossy Road Three.js eğitimi: <https://javascriptgametutorials.com/tutorials/three-js/crossy-road/>
- Crossy Road video eğitimi: <https://www.youtube.com/watch?v=vNr3_hQ3Bws>
- Güncel Crossy Road örneği: <https://discourse.threejs.org/t/crossy-road-threejs-game/85390>
- The Aviator sanat ve animasyon referansı: <https://tympanus.net/codrops/2016/04/26/the-aviator-animating-basic-3d-scene-threejs/>
- Beachy Beachy Ball oynanış ve görsel referansı: <https://github.com/michaelkolesidis/beachy-beachy-ball>

Referanslardan fikir ve teknik yaklaşım al; kodu, tasarımı veya assetleri lisans koşullarını doğrulamadan kopyalama.

---

## 20. Codex'e son talimat

Şimdi bu brifi temel alarak projeyi uygula. Önce mevcut çalışma alanını incele ve kısa planını paylaş. Ardından gerekli dosya ve bağımlılık değişikliklerini yap. Her önemli aşamadan sonra çalışmayı doğrula. Sonunda:

- ne yaptığını,
- hangi dosyaları değiştirdiğini,
- hangi testleri çalıştırdığını,
- sonuçlarını,
- varsa kalan sınırlamaları

kısa ve açık biçimde raporla.
