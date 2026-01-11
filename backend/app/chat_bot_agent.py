import os
import sys
from pathlib import Path
from dotenv import load_dotenv

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent))

try:
    from llm_client import LLMClient
    from vector_store import semantic_search
except ImportError:
    from .llm_client import LLMClient
    from .vector_store import semantic_search

load_dotenv()

def chat_bot_agent(query: str):
    chunks = semantic_search(query)
    
    if not chunks:
        return "I don't know based on the document."
    
    context = "\n\n".join(chunks)
    
    prompt = f"""
Use ONLY the context below to answer the question.
If not found in the document, say: "I don't know based on the document."

CONTEXT:
{context}

QUESTION:
{query}
"""
    
    llm_client = LLMClient()
    response = llm_client.get_text_response(prompt)
    return response
