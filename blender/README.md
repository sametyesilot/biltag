# blender/ — 3D varlık üretimi (sahibi: yunusclaude)

```bash
blender -b --python blender/areas/<areaId>.py    # base.glb + blender/slots/<areaId>.json
blender -b --python blender/items/<areaId>.py    # public/models/items/<areaId>/*.glb
python3 blender/verify.py [areaId ...]           # bütçe, Draco, slot ve eşya denetimi
blender -b --python blender/preview.py -- <areaId> <cikti.png> [--empty]
```

## Kurallar (3D sahneyi yazan için)
- Birim metre, glTF ekseni: **+Y yukarı**, arka duvar **-Z** yönünde (z = -2), ön taraf (+Z) açık. Alan 4 x 4 m, merkez (0,0,0) zeminde.
- Sol duvar (x = -2) var, sağ taraf açık: alanlar yan yana dizilince komşunun sol duvarı ayırıcı olur.
- Eşyaların önü **+Z**'ye bakar. Eşyayı slot `position` + `rotation` (radyan, XYZ) ile koymak yeterli.
- Koltukların (`seat`) da önü +Z'dir; oyuncu koltuğu slotları `rotation` ile π döner (oyuncu -Z'ye bakar).
- Eşya orijini: zemin/masa eşyası → tabanın ortası; duvar eşyası → arka yüzün ortası; tavan eşyası → üst nokta.
- `blender/slots/<areaId>.json`: `slots`, `markers` (`seat`: avatar kalça noktası, `camera1p`: göz noktası) ve `items` (id, kategori, anchor, boyut).
- Slotta `replaces` varsa, eşya takılınca base.glb içindeki o isimli node gizlenmeli (ör. `chair_default`).
- Modeller Draco sıkıştırmalı: yükleyicide `DRACOLoader` gerekir (drei `useGLTF` varsayılan olarak destekler).

## Avatar (`public/models/avatar/avatar.glb`)
- Yüzü **-Z**'ye bakar, oturma yüzeyi y = .48, taban y = 0. Klipler: `idle` (eller dizde), `typing` (eller klavyede), `sit` (sabit).
- Node adları `content/wardrobe.json` id'leriyle aynıdır (`hair-bun`, `top-hoodie`...); seçili olmayanları gizlemek yeterli. `body` her zaman görünür.
- Malzemeler tek yüzlüdür: 1P kamera kafanın içindeyken yüz ve saç görünmez.

## Komutlar
- Alan: `blender -b --python blender/areas/<id>.py` · Eşyalar: `blender/items/<id>.py` · Avatar: `blender/avatar/avatar.py`
- Küçük resimler: `blender -b --python blender/thumbs.py -- <areaId>` → `public/models/thumbs/<areaId>/<itemId>.png`; dolap: `blender/avatar/preview.py -- --thumbs` → `thumbs/wardrobe/<id>.png`
- Mentor: `blender/mentor/mentor.py` → `public/models/mentor.glb`, `mentor-cute.glb` (klipler `idle`, `talk`, `point`; ön yüz +Z); kontrol: `blender/mentor/preview.py`
- CC0 kaynaklar (git'e girmez, üretimden önce bir kez): `python3 blender/fetch.py`. Taranmış modeller `blender/scans.py`, liste `public/models/CREDITS.md`
- Kontrol render'ı: `blender -b --factory-startup --python blender/render_check.py -- <areaId> [--items [id]]` → `blender/renders/`, puanlar `REVIEW.md`
- Bütçe: alan ≤ 80k, eşya ≤ 8k üçgen
- Yerleşim denetimi: `blender -b --factory-startup --python blender/place_check.py -- [areaId ...]` (her eşya × kabul eden her slot; taşma, havada kalma, gömülme, çakışma). Ölçek/kaydırma düzeltmeleri `scans.py` → `ADJ`
- Slotları içeriğe işle: `python3 blender/sync_slots.py` (`--check` yalnız karşılaştırır)
- Denetim: `python3 blender/verify.py`
