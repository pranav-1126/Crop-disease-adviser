import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import rag
from classifier import router as classifier_router

log = logging.getLogger("uvicorn.error")
app = FastAPI(title="Crop Disease Advisor API")
app.include_router(classifier_router)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])


class ChatIn(BaseModel):
    message: str
    detected_disease: str | None = None  # optional, for future classifier integration


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/chat")
def chat(body: ChatIn):
    msg = body.message.strip()
    if not msg:
        raise HTTPException(400, "Please type a question.")
    try:
        return rag.answer(msg, body.detected_disease)
    except Exception:
        log.exception("chat failed")  # full error stays in the server log only
        raise HTTPException(503, "The assistant is temporarily unavailable. Please try again in a moment.")
