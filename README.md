# Crop Disease Advisor

A web app with two independent features:

- **Disease detection:** predicts diseases for tomato, potato, and corn from an uploaded image using one model per crop.
- **Agricultural Q&A:** a multilingual RAG chatbot that answers in English, Hindi, Hinglish, or Marathi using the disease knowledge files in `backend/knowledge/`.

The frontend is React + Vite. The API is FastAPI. The RAG pipeline uses Sentence Transformers, ChromaDB, and Gemini.

## Requirements

- Python and Node.js/npm
- A Google Gemini API key for chatbot answers
- Optional trained classifier model files for image detection

## Run locally (Windows)

Open two Command Prompt windows from the project folder.

### 1. Start the backend

```bat
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend\.env` and add your Gemini API key:

```env
GOOGLE_API_KEY=your_gemini_api_key
```

Do not commit this file or share the key. Start the API:

```bat
python chunking.py
uvicorn main:app --reload
```

The first ingestion downloads the `BAAI/bge-m3` embedding model (about 2 GB) and builds the local ChromaDB vector store. To rebuild the vector store from scratch:

```bat
python chunking.py --reset
```

The chatbot knowledge files are in `backend\knowledge\`. The current files are included in the repository. When adding or editing a knowledge file, rerun `python chunking.py`; existing chunks for that file are replaced rather than duplicated.

### 2. Start the frontend

In the second Command Prompt window:

```bat
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API health check is [http://localhost:8000/api/health](http://localhost:8000/api/health).

The frontend uses `http://localhost:8000` by default. To use a different API URL, set `VITE_API_BASE_URL` in `frontend\.env`.

## Optional image-detection models

Place the trained model files here:

```text
backend/models/tomato_model.h5
backend/models/potato_model.h5
backend/models/corn_model.h5
```

Each crop's model loads when the backend starts. Missing models disable detection for those crops, but do not prevent the chatbot from running. Model files are excluded from Git by `.gitignore`; provide them separately or use an appropriate large-file storage solution if they need to be shared.

Image detection accepts `POST /api/predict/{tomato|potato|corn}` with an image form field and returns the predicted class, confidence, and top three results. The chat endpoint is `POST /api/chat`.

## Configuration

The following optional backend settings can be placed in `backend\.env`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `GOOGLE_API_KEY` | unset | Enables Gemini chatbot responses |
| `GEMINI_MODEL` | `gemini-3-flash-preview` | Gemini model name |
| `EMBEDDING_MODEL` | `BAAI/bge-m3` | Multilingual embedding model |
| `CHROMA_PATH` | `./vector_store` | Local vector database directory |
| `CHROMA_COLLECTION` | `crop_disease_knowledge` | ChromaDB collection name |
| `TOP_K` | `3` | Maximum retrieved chunks |
| `RELEVANCE_THRESHOLD` | `0.35` | Minimum similarity score for retrieved chunks |

If you change `EMBEDDING_MODEL`, rebuild the vector store with `python chunking.py --reset`.

## Push the project to GitHub

Create an empty repository on GitHub, then run these commands from the project folder. Replace the URL with your repository's URL:

```bat
git init
git add .
git commit -m "Add Crop Disease Advisor"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

If this folder is already connected to the correct GitHub repository, use:

```bat
git add .
git commit -m "Update Crop Disease Advisor"
git push
```

`.gitignore` excludes local environments, dependencies, secrets, generated vector data, and model files from `git add .`. Check `git status` before pushing to confirm that no API keys or other private files are staged.
