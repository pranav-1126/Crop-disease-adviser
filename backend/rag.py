"""RAG pipeline (practice-pipeline style):
EmbeddingManager -> VectorStore (ChromaDB) -> RAGRetriever -> GeminiLLM"""
import os
from pathlib import Path

import chromadb
from dotenv import load_dotenv
from langchain_core.messages import HumanMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from sentence_transformers import SentenceTransformer

load_dotenv()
BASE = Path(__file__).parent
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "BAAI/bge-m3")
CHROMA_PATH = str((BASE / os.getenv("CHROMA_PATH", "./vector_store")).resolve())
COLLECTION = os.getenv("CHROMA_COLLECTION", "crop_disease_knowledge")
TOP_K = int(os.getenv("TOP_K", "3"))
THRESHOLD = float(os.getenv("RELEVANCE_THRESHOLD") or 0.35)  # tune after testing
NOT_IN_KB, ASK = "[[NOT_IN_KB]]", "[[ASK]]"

RAG_PROMPT = """You are a helpful agricultural assistant.

Use the provided agricultural context to answer the user's question.

Context:
{context}

Question:
{question}
{extra}
Instructions:
- Use the context as the primary source of truth. Do not invent unsupported information.
- Answer in the same language as the user: English -> English, Hindi -> Hindi, Hinglish -> natural Hinglish, Marathi -> Marathi.
- Keep the answer clear and farmer-friendly.
- If the context is about a DIFFERENT disease or crop than the one asked, never substitute it. Start your reply with the exact token {nokb} then give a short general answer, saying it is general information and not from the knowledge base.
"""

FALLBACK_PROMPT = """You are a helpful agricultural assistant. The crop-disease knowledge base has no relevant information for this question.

Question:
{question}
{extra}
Instructions:
- If the question is too vague to know which crop or disease is meant, reply ONLY with {ask} followed by a short question "Which crop or disease are you asking about?" in the user's language.
- Otherwise begin (in the user's language) by saying this is a general AI response and was not found in the current knowledge base, then give brief general information.
- Do not invent pesticide names, dosages or chemical recommendations. For treatment or chemical advice, say it must be verified with current local agricultural guidance.
- Answer in the same language as the user (English, Hindi, Hinglish or Marathi). Keep it short and farmer-friendly.
"""


class EmbeddingManager:
    def __init__(self, name=EMBEDDING_MODEL):
        self.model = SentenceTransformer(name)

    def embed(self, texts):  # used for BOTH documents and queries
        return self.model.encode(texts, normalize_embeddings=True, show_progress_bar=False).tolist()


class VectorStore:
    def __init__(self):
        self.client = chromadb.PersistentClient(path=CHROMA_PATH)
        self.collection = self._get()

    def _get(self):
        return self.client.get_or_create_collection(COLLECTION, metadata={"hnsw:space": "cosine"})

    def reset(self):
        try:
            self.client.delete_collection(COLLECTION)
        except Exception:
            pass
        self.collection = self._get()


class RAGRetriever:
    def __init__(self, store, embedder):
        self.store, self.embedder = store, embedder

    def retrieve(self, query):
        col = self.store.collection
        if col.count() == 0:
            return []
        res = col.query(query_embeddings=self.embedder.embed([query]), n_results=TOP_K)
        hits = [
            {"content": d, "source": m["source"], "score": 1 - dist}  # cosine similarity
            for d, m, dist in zip(res["documents"][0], res["metadatas"][0], res["distances"][0])
        ]
        return [h for h in hits if h["score"] >= THRESHOLD]


class GeminiLLM:
    def __init__(self):
        self.llm = None
        key = os.getenv("GOOGLE_API_KEY")
        if key:
            self.llm = ChatGoogleGenerativeAI(
                api_key=key, model=os.getenv("GEMINI_MODEL", "gemini-3-flash-preview"),
                temperature=0.1, timeout=40, max_retries=1)

    def generate(self, prompt):
        if not self.llm:
            raise RuntimeError("GOOGLE_API_KEY is not set")
        c = self.llm.invoke([HumanMessage(content=prompt)]).content
        if isinstance(c, list):
            c = "".join(p.get("text", "") if isinstance(p, dict) else str(p) for p in c)
        return c.strip()


embedder = EmbeddingManager()
store = VectorStore()
retriever = RAGRetriever(store, embedder)
llm = GeminiLLM()


def answer(message, detected_disease=None):
    extra = (f"\nThe user's crop image was classified as: {detected_disease} (extra context only).\n"
             if detected_disease else "")
    query = f"{message} ({detected_disease.replace('_', ' ')})" if detected_disease else message
    hits = retriever.retrieve(query)

    if hits:
        context = "\n\n".join(f"[{h['source']}]\n{h['content']}" for h in hits)
        text = llm.generate(RAG_PROMPT.format(context=context, question=message, extra=extra, nokb=NOT_IN_KB))
        if not text.startswith(NOT_IN_KB):
            best = {}
            for h in hits:
                best[h["source"]] = max(best.get(h["source"], 0), h["score"])
            return {"answer": text,
                    "sources": [{"source": s, "score": round(v, 2)} for s, v in best.items()],
                    "used_rag": True}
        return {"answer": text[len(NOT_IN_KB):].strip(), "sources": [], "used_rag": False}

    text = llm.generate(FALLBACK_PROMPT.format(question=message, extra=extra, ask=ASK))
    return {"answer": text.replace(ASK, "").strip(), "sources": [], "used_rag": False}
