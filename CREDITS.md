# Kaynaklar ve Lisanslar

## Yazılım

| Kaynak | Üretici | Kullanım | Lisans / bağlantı |
|---|---|---|---|
| Three.js | Three.js authors | 3D sahne, kamera, materyal ve render | [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE) |
| React ve React DOM | Meta / contributors | Vinext dağıtım kabuğu | [MIT](https://github.com/facebook/react/blob/main/LICENSE) |
| Vite | Evan You / contributors | Derleme altyapısı | [MIT](https://github.com/vitejs/vite/blob/main/LICENSE) |
| Vitest | Vitest contributors | Birim testleri | [MIT](https://github.com/vitest-dev/vitest/blob/main/LICENSE) |

## Fontlar

| Font | Üretici | Kullanım | Lisans / bağlantı |
|---|---|---|---|
| Fredoka | Milena Brandão, Ben Nathan, Hafontia | Başlıklar ve display metinleri | [SIL Open Font License 1.1](https://github.com/hafontia-zz/Fredoka-One) |
| Nunito | Vernon Adams, Cyreal | Arayüz ve gövde metinleri | [SIL Open Font License 1.1](https://github.com/googlefonts/nunito) |

Font dosyaları `@fontsource` paketleriyle yerel olarak paketlenir; oyun çalışma zamanında bir font CDN’ine bağlı değildir.

## Görsel ve ses varlıkları

- Mino, nilüferler, kaplumbağalar, balıklar, çevre öğeleri, su shader’ı ve parçacıklar projeye özgü kod tabanlı Three.js geometrileridir.
- Ses efektleri çalışma zamanında Web Audio API ile sentezlenir; harici ses dosyası kullanılmaz.
- `public/og.png`, OpenAI ImageGen ile bu proje için özgün olarak üretilmiş sosyal paylaşım görselidir. Harici veya telifli oyun varlığı içermez.

Crossy Road’a ait kod, model, doku, ses veya arayüz varlığı kullanılmamıştır.
