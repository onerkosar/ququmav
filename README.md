# QUQUMAV — oyun sitesi

Statik site (GitHub Pages ile yayınlanabilir: Settings → Pages → Branch: bu dal, klasör: `/ (root)`).

| Sayfa | Yol |
|---|---|
| Ana sayfa (TR) | `index.html` |
| Ana sayfa (EN) | `en/index.html` |
| Genel gizlilik politikası + veri silme | `gizlilik/index.html` (`#veri-silme`, `#data-deletion`) |
| Oyun gizlilik politikaları (TR + EN) | `gizlilik/yeniceri.html`, `gizlilik/kizil-zambak.html`, `gizlilik/sledge-smash.html`, `gizlilik/block-core.html`, `gizlilik/oyuncak-atolyesi.html` |
| Sledge Smash akıllı indirme linki (Android → Google Play, iPhone/iPad → App Store) | `sledge-smash/index.html` → https://ququmav.com/sledge-smash |
| Yeniçeri akıllı indirme linki (Android → Google Play, iPhone/iPad → App Store) | `yeniceri/index.html` → https://ququmav.com/yeniceri |
| AdMob yetkili satıcı dosyası | `app-ads.txt` (ve `ads.txt`) — sitenin **kök** adresinde olmalı |

Mağaza formlarında "Gizlilik politikası URL'si" olarak ilgili oyunun `gizlilik/<oyun>.html` adresini,
"Geliştirici web sitesi" olarak sitenin kök adresini kullan (app-ads.txt orada aranır).

## Sayfaları güncellemek

Oyun sayfaları ve rehberler üretilir, elle düzenlenmez. Metinler `_kaynak/oyunlar.py` ve `_kaynak/rehberler.py` içinde.
Değiştirdikten sonra `python3 _kaynak/uret.py` çalıştır. `panel/`, `canli/`, `app-ads.txt` ve `ads.txt` dosyalarına dokunmaz.
