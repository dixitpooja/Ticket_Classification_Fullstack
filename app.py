"""Standalone local ML inference service. No routing, UI or database."""
import os
from contextlib import asynccontextmanager
from pathlib import Path

import fasttext
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from text_utils import normalize

ROOT = Path(__file__).resolve().parent
MODEL_PATH = Path(os.environ.get("TICKET_MODEL_PATH", ROOT / "artifacts" / "ticket_classifier.bin"))

class Ticket(BaseModel):
    subject: str = Field(default="", max_length=250)
    description: str = Field(min_length=1, max_length=5000)

class Prediction(BaseModel):
    category: str
    score: float

@asynccontextmanager
async def lifespan(app: FastAPI):
    if not MODEL_PATH.is_file():
        raise RuntimeError(f"Missing model: {MODEL_PATH}. Run python train.py first.")
    app.state.model = fasttext.load_model(str(MODEL_PATH))
    yield

app = FastAPI(title="Ticket Classification ML API", version="1.0.0", lifespan=lifespan)

@app.get("/health")
def health():
    return {"status": "ok", "model": "fastText"}

@app.post("/predict", response_model=Prediction)
def predict(ticket: Ticket):
    text = normalize(ticket.subject, ticket.description)
    if not text or not any(ch.isalnum() for ch in text):
        raise HTTPException(status_code=422, detail="Ticket must contain meaningful text.")
    labels, scores = app.state.model.predict(text, k=1)
    return {
        "category": labels[0].removeprefix("__label__"),
        "score": round(float(scores[0]), 6),
    }
