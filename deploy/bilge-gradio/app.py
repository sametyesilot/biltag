"""EduLife Bilge: Bilge-embedding-1B'yi Gradio + ZeroGPU ile API olarak sunar.

Uç noktalar (Gradio API):
  /answer_match  (token, answer, expected_json)        -> {bestMatchIndex, bestMatch, similarity, matches}
  /hints         (token, question, hints_json, minSim) -> {bestHint, similarity, matches}
token: oyuncunun Firebase kimlik anahtarı. Yalnızca giriş yapmış oyuncular çağırabilir.
"""

import json
import os
import time
from collections import defaultdict, deque

import gradio as gr
import spaces
import torch
from sentence_transformers import SentenceTransformer

MODEL_ID = "BILGEM-AI/Bilge-embedding-1B"
FIREBASE_PROJECT = os.getenv("BILGE_FIREBASE_PROJECT", "biltag-sametyesilot")
RATE_LIMIT = int(os.getenv("BILGE_RATE_PER_MINUTE", "30"))
MAX_TEXT, MAX_ITEMS = 2000, 24

model = SentenceTransformer(MODEL_ID, trust_remote_code=True, token=os.getenv("HF_TOKEN"),
                            model_kwargs={"torch_dtype": torch.float16})
model.to("cuda")
_calls: dict[str, deque] = defaultdict(deque)


def check_player(token: str) -> None:
    from google.auth.transport import requests as greq
    from google.oauth2 import id_token

    try:
        claims = id_token.verify_firebase_token(token, greq.Request(), audience=FIREBASE_PROJECT)
    except Exception as error:
        raise gr.Error("Giriş gerekli.") from error
    uid = str(claims.get("user_id") or claims.get("sub"))
    now, window = time.monotonic(), _calls[uid]
    while window and now - window[0] > 60:
        window.popleft()
    if len(window) >= RATE_LIMIT:
        raise gr.Error("Çok fazla istek, biraz bekle.")
    window.append(now)


def texts(raw: str) -> list[str]:
    items = [str(x).strip()[:MAX_TEXT] for x in json.loads(raw or "[]")][:MAX_ITEMS]
    if not items or any(not x for x in items):
        raise gr.Error("Liste boş olamaz.")
    return items


@spaces.GPU(duration=20)
def ranked(query: str, candidates: list[str], q_prompt: str, c_prompt: str):
    enc = lambda t, p: model.encode(t, prompt_name=p, convert_to_tensor=True, normalize_embeddings=True,
                                    show_progress_bar=False)
    q = enc([query], q_prompt)[0]
    scores = torch.matmul(enc(candidates, c_prompt), q).float().cpu().tolist()
    return sorted(({"index": i, "text": t, "similarity": float(s)} for i, (t, s) in enumerate(zip(candidates, scores))),
                  key=lambda r: r["similarity"], reverse=True)


def answer_match(token: str, answer: str, expected_json: str) -> dict:
    check_player(token)
    answer = (answer or "").strip()[:MAX_TEXT]
    if not answer:
        raise gr.Error("Cevap boş olamaz.")
    matches = ranked(answer, texts(expected_json), "sts", "sts")
    best = matches[0]
    return {"bestMatchIndex": best["index"], "bestMatch": best["text"], "similarity": best["similarity"], "matches": matches}


def hints(token: str, question: str, hints_json: str, minimum_similarity: float = 0.0) -> dict:
    check_player(token)
    question = (question or "").strip()[:MAX_TEXT]
    if not question:
        raise gr.Error("Soru boş olamaz.")
    matches = ranked(question, texts(hints_json), "query", "document")
    best = matches[0] if matches[0]["similarity"] >= minimum_similarity else None
    return {"bestHint": best["text"] if best else None, "similarity": best["similarity"] if best else None, "matches": matches}


with gr.Blocks(title="EduLife Bilge") as demo:
    gr.Markdown("# EduLife Bilge\nBu Space yalnızca EduLife oyununun API'si olarak çalışır.")
    t, a, e, out = gr.Textbox(visible=False), gr.Textbox(), gr.Textbox(), gr.JSON()
    gr.Button("answer_match", visible=False).click(answer_match, [t, a, e], out, api_name="answer_match")
    q, h, m, out2 = gr.Textbox(), gr.Textbox(), gr.Number(value=0.0), gr.JSON()
    gr.Button("hints", visible=False).click(hints, [t, q, h, m], out2, api_name="hints")

demo.queue(max_size=32).launch()
