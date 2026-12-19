"""Local HTTP API around the Bilge embedding model."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

import torch
from fastapi import FastAPI, HTTPException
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
    if not MODEL_PATH.is_dir():
        raise RuntimeError(
            f"Model klasörü bulunamadı: {MODEL_PATH}. "
            "Önce Bilge-embedding-1B arşivini models/ altına çıkar."
        )
    model = SentenceTransformer(
        str(MODEL_PATH),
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
    allow_headers=["Content-Type"],
)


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
def answer_match(request: AnswerMatchRequest):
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
def retrieve_hint(request: HintRequest):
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
