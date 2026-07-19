# Kısa Teknik Not

## Oyun döngüsü

`PondGame`, tek bir `requestAnimationFrame` döngüsünde sahneyi günceller. Kareler arası süre, sekmeye dönüşte büyük sıçramaları önlemek için `1/20` saniyeyle sınırlandırılır. Oyun durumları açık bir faz alanıyla yönetilir:

```text
menu → intro → playing ↔ paused
                    ↓
               player-hit → playing | game-over
                    ↓
             level-complete → intro
                    ↓
             journey-complete
```

## Hareket ve çarpışma

Mantıksal konum, Three.js dünya koordinatlarından ayrı bir tam sayı kare konumudur. Girdi hedef kareyi üretir; yalnızca harita sınırları dışındaki hedefler reddedilir. Suyun da seçilebilir olması, başarısızlığın açık ve deterministik olmasını sağlar. Zıplama görsel olarak interpolasyon ve parabolik yükseklikle çizilir; sonuç inişte değerlendirilir.

Fizik motoru kullanılmaz. Balık tehlikeleri zaman tabanlı, platformlar veri tabanlıdır. Bir zıplama sürerken yalnızca bir sonraki yön saklanır.

## Veri odaklı bölümler

Her bölüm tema, boyut, başlangıç, tile, collectible, hazard ve hedef süre alanlarından oluşur. Görsel üretici `TileKind` değerine göre geometri kurar. Böylece yeni bir bölüm, `LEVELS` listesine yeni bir tanım eklenerek oluşturulabilir.

## Performans

- Orthographic kamera ve sınırlı gölge haritası
- Paylaşımsız küçük low-poly geometriler; ağır GLB/texture indirmesi yok
- Donanım çekirdeği ve piksel oranına göre otomatik antialias/gölge seçimi
- Mobilde sınırlı cihaz piksel oranı
- Delta-time sınırı ve görünür olmayan efektlerin temizlenmesi
- Harici fizik, post-processing veya ses paketi yok

## Kayıt

Kayıt şeması sürümlüdür. JSON ayrıştırması, alan türleri ve sayısal kayıt tabloları doğrulanır. Hatalı veya erişilemeyen `localStorage` için güvenli varsayılanlar kullanılır.
