"""Ingest backend/knowledge/*.txt into ChromaDB.
Run:  python chunking.py          (add/update files, no duplicates)
      python chunking.py --reset  (wipe the collection and rebuild)"""
import re
import sys

from langchain_text_splitters import RecursiveCharacterTextSplitter

from rag import BASE, EmbeddingManager, VectorStore


def disease_label(text, fallback):
    """Read the 'Disease:' and 'Crop:' lines at the top of a file, e.g. 'Corn Gray Leaf Spot (Corn (Maize))'."""
    def field(name):
        m = re.search(rf"^{name}:[ \t]*(.+)$", text, re.MULTILINE | re.IGNORECASE)
        return m.group(1).strip() if m else ""
    d, c = field("Disease"), field("Crop")
    if not d:
        return fallback.replace("_", " ").title()
    return f"{d} ({c})" if c else d


def ingest(reset=False):
    store, embedder = VectorStore(), EmbeddingManager()
    if reset:
        store.reset()
    files = sorted(f for f in (BASE / "knowledge").glob("*.txt") if not f.name.startswith("_"))
    if not files:
        print("No .txt files found in backend/knowledge/ - add your files first.")
        return
    splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)
    total = 0
    for f in files:
        text = f.read_text(encoding="utf-8")
        label = disease_label(text, f.stem)
        # every chunk starts with the disease name, so no chunk is ever "anonymous"
        chunks = [f"[{label}]\n{c}" for c in splitter.split_text(text)]
        store.collection.delete(where={"source": f.name})  # re-ingesting a file replaces its old chunks
        store.collection.upsert(
            ids=[f"{f.stem}_{i}" for i in range(len(chunks))],
            documents=chunks,
            embeddings=embedder.embed(chunks),
            metadatas=[{"source": f.name, "chunk": i, "disease": label} for i in range(len(chunks))],
        )
        total += len(chunks)
        print(f"  {f.name}: {len(chunks)} chunks")
    print(f"Done. {len(files)} files, {total} chunks. Collection now holds {store.collection.count()} chunks.")


if __name__ == "__main__":
    ingest(reset="--reset" in sys.argv)
