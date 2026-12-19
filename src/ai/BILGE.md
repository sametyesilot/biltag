# Bilge embedding local service

Bilge-embedding-1B creates text embeddings. It can rank a student's answer against accepted examples and retrieve a matching **prewritten** hint. It does not generate text or decide by itself whether an answer is educationally correct; combine its similarity score with task rules and calibrate thresholds on real examples.

The model weights stay outside Git in `models/Bilge-embedding-1B/`. The provided archive is extracted there locally. Python model code runs with `trust_remote_code=True`; the bundled `modeling_llama_bidirect.py` was inspected and contains model architecture code without network, shell, or filesystem actions.

## Start the local API

From the repository root, install the isolated service requirements and start the server:

```sh
python3 -m venv .venv-bilge
source .venv-bilge/bin/activate
python -m pip install -r src/ai/bilge_service/requirements.txt
python -m uvicorn app:app --app-dir src/ai/bilge_service --host 127.0.0.1 --port 8765
```

The first startup loads the approximately 2.5 GB weights. The service selects CUDA, Apple MPS, or CPU automatically. Override with `BILGE_DEVICE` or set `BILGE_MODEL_PATH` if the model is elsewhere.

In another terminal, run the Vite app with:

```sh
VITE_BILGE_API_URL=http://127.0.0.1:8765 npm run dev
```

Only local Vite origins are allowed by default. For a hosted app, deploy this API to a server that can access the model and set `BILGE_ALLOWED_ORIGINS` and `VITE_BILGE_API_URL` to the deployment origins. Do not expose an unauthenticated inference service publicly; add Firebase App Check/authentication and rate limits before public use.

## API

- `GET /health` reports whether the model loaded.
- `POST /v1/answer-match` takes `{ "answer": "...", "expectedAnswers": ["..."] }` and returns ranked cosine similarities using the model's `sts` task prompt.
- `POST /v1/hints` takes `{ "question": "...", "hints": ["..."], "minimumSimilarity": 0.3 }` and returns the closest prewritten hint if it reaches the threshold. It uses the model's retrieval query/document prompts.

The TypeScript wrappers are in `src/ai/bilgeEmbedding.ts`. A score is a similarity signal, not a probability or grading decision. Keep task-specific expected answers and hints authored in the app.
