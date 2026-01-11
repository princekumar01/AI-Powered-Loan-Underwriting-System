# app/embeddings.py
"""
Embeddings wrapper using sentence-transformers + FAISS.
This is a simple local index appropriate for dev.
"""

import os
from sentence_transformers import SentenceTransformer
import numpy as np
import faiss
import json

MODEL_NAME = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
CHUNK_SIZE = int(os.getenv("EMBED_CHUNK_SIZE_CHARS", "800"))

# init model
embed_model = SentenceTransformer(MODEL_NAME)
dimension = embed_model.get_sentence_embedding_dimension()

# simple in-memory FAISS index plus metadata store (persist manually if needed)
index = faiss.IndexFlatL2(dimension)
metadata_store = []  # list of dicts: {doc_id, offset, snippet}

def chunk_text(text: str, size: int = CHUNK_SIZE):
    # naive chunk by characters with overlap
    overlap = int(size * 0.1)
    i = 0
    while i < len(text):
        yield text[i:i+size]
        i += size - overlap

def index_document(doc_id: str, text: str):
    snippets = list(chunk_text(text))
    embeddings = embed_model.encode(snippets, convert_to_numpy=True)
    if embeddings.dtype != np.float32:
        embeddings = embeddings.astype('float32')
    index.add(embeddings)
    for idx, s in enumerate(snippets):
        metadata_store.append({"doc_id": doc_id, "snippet": s})

def search(query: str, top_k: int = 5):
    q_emb = embed_model.encode([query], convert_to_numpy=True).astype('float32')
    D, I = index.search(q_emb, top_k)
    results = []
    for idx in I[0]:
        if idx < 0 or idx >= len(metadata_store):
            continue
        results.append(metadata_store[idx])
    return results
