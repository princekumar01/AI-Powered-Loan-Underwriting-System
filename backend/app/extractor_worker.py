# app/extractor_worker.py
"""
Background worker: polls DB for documents without extracted_json and processes them.
Run this in a separate terminal:
python -m app.extractor_worker
"""

import time
import json
import traceback
from sqlalchemy.orm import Session
from .db import SessionLocal
from . import models, utils, prompts, llm_client, embeddings

POLL_INTERVAL = float(__import__('os').getenv("WORKER_POLL_INTERVAL", "3.0"))

def process_document(db: Session, doc: models.Document):
    try:
        # read text from saved PDF (utils.extract_text_from_pdf expects path)
        text = utils.extract_text_from_pdf(doc.filepath)
        if not text:
            # nothing to process -- mark with low confidence and return
            doc.extracted_json = json.dumps({"error":"no selectable text found"})
            doc.confidence = 0.0
            db.commit()
            return

        # Heuristic: try to decide doc type by looking for keywords
        lower = text.lower()
        if "permanent account number" in lower or "pan" in lower:
            schema = "PAN"
        elif "aadhaar" in lower or "unique identification authority" in lower:
            schema = "AADHAAR"
        elif "account" in lower and "statement" in lower:
            schema = "BANK"
        elif "vehicle" in lower and ("quotation" in lower or "invoice" in lower):
            schema = "VEHICLE_QUOTATION"
        else:
            # fallback: try PAN schema first
            schema = "PAN"

        prompt = prompts.build_prompt_for_schema(text, schema_name=schema)
        print(f"[worker] sending prompt for doc {doc.doc_id} schema {schema}...")
        llm_output = llm_client.call_llm(prompt, max_output_tokens=1024, temperature=0.0)

        # Try to parse JSON from llm_output defensively
        extracted = None
        try:
            extracted = json.loads(llm_output.strip())
        except Exception:
            # try to find first JSON block
            import re
            m = re.search(r"\{.*\}", llm_output, flags=re.S)
            if m:
                extracted = json.loads(m.group(0))
            else:
                # Failed to parse; save raw output for debugging
                doc.extracted_json = json.dumps({"raw_llm_output": llm_output})
                doc.confidence = 0.0
                db.commit()
                return

        # save extracted JSON + confidence
        doc.extracted_json = json.dumps(extracted, ensure_ascii=False)
        try:
            doc.confidence = float(extracted.get("confidence", 0.0))
        except:
            doc.confidence = 0.0
        db.commit()

        # index embeddings for retrieval
        embeddings.index_document(doc.doc_id, text)

        print(f"[worker] processed doc {doc.doc_id} confidence={doc.confidence}")

    except Exception as e:
        print("[worker] error processing document:", e)
        traceback.print_exc()
        try:
            doc.extracted_json = json.dumps({"error": str(e)})
            doc.confidence = 0.0
            db.commit()
        except:
            pass

def worker_loop():
    print("[worker] starting worker loop; polling DB for unprocessed documents...")
    while True:
        db = SessionLocal()
        try:
            docs = db.query(models.Document).filter(models.Document.extracted_json == None).all()
            if not docs:
                time.sleep(POLL_INTERVAL)
                db.close()
                continue
            for d in docs:
                # reload to ensure we have the latest
                d = db.query(models.Document).filter(models.Document.id == d.id).first()
                if d and d.extracted_json is None:
                    process_document(db, d)
        except Exception as e:
            print("[worker] worker loop error:", e)
            traceback.print_exc()
        finally:
            db.close()
            time.sleep(POLL_INTERVAL)

if __name__ == "__main__":
    worker_loop()
