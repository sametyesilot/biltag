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

## Plan
1. `lib.py` (materyal, geometri, dışa aktarım) + `verify.py` (denetim) + `preview.py` (glb'yi geri yükleyip render)
2. room / pizzeria / library: base + slotlar, sonra eşyalar
3. Kalan 7 alan: base + slotlar, sonra eşyalar
4. Avatar, en son eşya thumbnail'ları
