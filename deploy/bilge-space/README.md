---
title: EduLife Bilge
emoji: 🦉
colorFrom: indigo
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

# EduLife Bilge embedding API

Bu klasör bir Hugging Face Space'e (Docker) yüklenir. `app.py`, `src/ai/bilge_service/app.py`'nin kopyasıdır:
`npm run bilge:space` ile güncellenir.

## Kurulum

1. Model ağırlıklarını (`models/Bilge-embedding-1B` klasörü) Hugging Face'te **özel (private) bir model deposuna** yükle,
   ör. `kullanici/Bilge-embedding-1B`.
2. Yeni bir **Docker Space** aç ve bu klasördeki dosyaları yükle.
3. Space > Settings > Variables and secrets:
   - Secret `HF_TOKEN`: model deposunu okuyabilen bir token (yalnızca okuma).
   - Variable `BILGE_MODEL_REPO`: `kullanici/Bilge-embedding-1B`
   - Variable `BILGE_FIREBASE_PROJECT`: `biltag-sametyesilot` (yalnızca giriş yapmış oyuncular çağırabilir)
   - Variable `BILGE_ALLOWED_ORIGINS`: `http://localhost:5173,https://<vercel-adresi>`
4. Vercel ortam değişkeni: `VITE_BILGE_API_URL=https://<kullanici>-<space-adi>.hf.space`

Ücretsiz CPU Space kullanılmayınca uyur; ilk istek ~1 dk sürebilir. `/health` adresi modelin yüklendiğini gösterir.
