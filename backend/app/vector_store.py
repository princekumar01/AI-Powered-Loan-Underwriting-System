import os
from dotenv import load_dotenv
from pathlib import Path
import chromadb
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from PyPDF2 import PdfReader

load_dotenv()

env_path = Path(__file__).parent.parent.parent / '.env'
load_dotenv(dotenv_path=env_path, override=True)

CHROMA_DB_DIR = os.getenv("CHROMA_DB_DIR", "./chroma_db")
COLLECTION_NAME = os.getenv("COLLECTION_NAME", "faq_collection")

embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

chroma_client = chromadb.PersistentClient(path=CHROMA_DB_DIR)

def get_collection(name: str):
    try:
        return chroma_client.get_collection(name)
    except:
        return chroma_client.create_collection(name)

def extract_text_from_pdf(path: str) -> str:
    with open(path, "rb") as f:
        r = PdfReader(f)
        out = ""
        for p in r.pages:
            out += p.extract_text() or ""
        return out

def split_text(text: str):
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=700,
        chunk_overlap=150
    )
    return splitter.split_text(text)

def store_vectors(chunks):
    col = get_collection(COLLECTION_NAME)
    ids = [f"{COLLECTION_NAME}_{i}" for i in range(len(chunks))]
    vecs = embeddings.embed_documents(chunks)
    
    col.add(
        ids=ids,
        documents=chunks,
        embeddings=vecs
    )

def semantic_search(query: str, k: int = 3):
    col = get_collection(COLLECTION_NAME)
    q_vec = embeddings.embed_query(query)
    
    result = col.query(
        query_embeddings=[q_vec],
        n_results=k,
        include=["documents"]
    )
    
    if result["documents"]:
        return result["documents"][0]
    
    return []
