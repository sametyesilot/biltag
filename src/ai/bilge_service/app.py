"""Local HTTP API around the Bilge embedding model."""

from __future__ import annotations

import os
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

import torch
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sentence_transformers import SentenceTransformer


MODEL_PATH = Path(os.getenv("BILGE_MODEL_PATH", "models/Bilge-embedding-1B"))
MAX_TEXT_LENGTH = 2_000
MAX_CANDIDATES = 24
model: SentenceTransformer | None = None


def select_device() -> str:
    configured = os.getenv("BILGE_DEVICE", "auto").lower()
    if configured != "auto":
        return configured
    if torch.cuda.is_available():
        return "cuda"
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return "mps"
    return "cpu"


@asynccontextmanager
async def lifespan(_: FastAPI):
    global model
    model_dir = MODEL_PATH
    # Sunucuda (Hugging Face Space) ağırlıklar özel bir model deposundan indirilir.
    repo = os.getenv("BILGE_MODEL_REPO")
    if repo and not model_dir.is_dir():
        from huggingface_hub import snapshot_download

        model_dir = Path(snapshot_download(repo, token=os.getenv("HF_TOKEN")))
    if not model_dir.is_dir():
        raise RuntimeError(
            f"Model klasörü bulunamadı: {MODEL_PATH}. "
            "Önce Bilge-embedding-1B arşivini models/ altına çıkar."
        )
    model = SentenceTransformer(
        str(model_dir),
        trust_remote_code=True,
        device=select_device(),
        model_kwargs={"dtype": torch.float32},
    )
    yield
    model = None


app = FastAPI(title="BilTAG Bilge Embedding API", version="0.1.0", lifespan=lifespan)
origins = [
    origin.strip()
    for origin in os.getenv(
        "BILGE_ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:4173"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

# Canlıda yalnızca Firebase ile giriş yapmış oyuncular çağırabilir (BILGE_FIREBASE_PROJECT ayarlıysa).
FIREBASE_PROJECT = os.getenv("BILGE_FIREBASE_PROJECT")
RATE_LIMIT = int(os.getenv("BILGE_RATE_PER_MINUTE", "30"))
_calls: dict[str, deque[float]] = defaultdict(deque)


def require_player(authorization: Annotated[str | None, Header()] = None) -> str:
    if not FIREBASE_PROJECT:
        return "local"
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Giriş gerekli.")
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token

    try:
        claims = id_token.verify_firebase_token(
            authorization[7:], google_requests.Request(), audience=FIREBASE_PROJECT
        )
    except Exception as error:  # geçersiz ya da süresi dolmuş anahtar
        raise HTTPException(status_code=401, detail="Geçersiz giriş.") from error
    uid = str(claims.get("user_id") or claims.get("sub"))
    now = time.monotonic()
    window = _calls[uid]
    while window and now - window[0] > 60:
        window.popleft()
    if len(window) >= RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Çok fazla istek, biraz bekle.")
    window.append(now)
    return uid


class AnswerMatchRequest(BaseModel):
    answer: Annotated[str, Field(min_length=1, max_length=MAX_TEXT_LENGTH)]
    expectedAnswers: Annotated[
        list[Annotated[str, Field(min_length=1, max_length=MAX_TEXT_LENGTH)]],
        Field(min_length=1, max_length=MAX_CANDIDATES),
    ]


class HintRequest(BaseModel):
    question: Annotated[str, Field(min_length=1, max_length=MAX_TEXT_LENGTH)]
    hints: Annotated[
        list[Annotated[str, Field(min_length=1, max_length=MAX_TEXT_LENGTH)]],
        Field(min_length=1, max_length=MAX_CANDIDATES),
    ]
    minimumSimilarity: Annotated[float, Field(ge=-1, le=1)] = 0.0


def encode(texts: list[str], prompt_name: str | None = None) -> torch.Tensor:
    if model is None:
        raise HTTPException(status_code=503, detail="Bilge modeli hazır değil.")
    return model.encode(
        texts,
        prompt_name=prompt_name,
        convert_to_tensor=True,
        normalize_embeddings=True,
        show_progress_bar=False,
    )


def ranked_matches(query_vector: torch.Tensor, candidates: list[str], prompt_name: str):
    candidate_vectors = encode(candidates, prompt_name=prompt_name)
    similarities = torch.matmul(candidate_vectors, query_vector).detach().cpu().tolist()
    return sorted(
        (
            {"index": index, "text": text, "similarity": float(score)}
            for index, (text, score) in enumerate(zip(candidates, similarities))
        ),
        key=lambda result: result["similarity"],
        reverse=True,
    )


@app.get("/health")
def health():
    return {"ok": model is not None, "model": "Bilge-embedding-1B"}


@app.post("/v1/answer-match")
def answer_match(request: AnswerMatchRequest, _uid: str = Depends(require_player)):
    if not request.answer.strip() or any(not item.strip() for item in request.expectedAnswers):
        raise HTTPException(status_code=422, detail="Cevap ve beklenen örnekler boş olamaz.")
    query = encode([request.answer.strip()], prompt_name="sts")[0]
    matches = ranked_matches(query, request.expectedAnswers, prompt_name="sts")
    best = matches[0]
    return {
        "bestMatchIndex": best["index"],
        "bestMatch": best["text"],
        "similarity": best["similarity"],
        "matches": matches,
    }


@app.post("/v1/hints")
def retrieve_hint(request: HintRequest, _uid: str = Depends(require_player)):
    if not request.question.strip() or any(not hint.strip() for hint in request.hints):
        raise HTTPException(status_code=422, detail="Soru ve ipuçları boş olamaz.")
    query = encode([request.question.strip()], prompt_name="query")[0]
    matches = ranked_matches(query, request.hints, prompt_name="document")
    best = matches[0] if matches[0]["similarity"] >= request.minimumSimilarity else None
    return {
        "bestHint": best["text"] if best else None,
        "similarity": best["similarity"] if best else None,
        "matches": matches,
    }
