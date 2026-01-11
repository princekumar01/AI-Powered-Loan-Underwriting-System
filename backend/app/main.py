# app/main.py
import os
import uuid
import json
from pathlib import Path
from dotenv import load_dotenv
from typing import List, Optional
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, BackgroundTasks, Request, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from .db import SessionLocal, engine
from . import models, schemas, utils
from .llm_client import LLMClient
from .prompts import get_extraction_prompt
from .validator import DocumentValidator
from .email_templates import generate_critical_mismatch_email
from .ai_counter_offer import AICounterOfferCalculator
from .loan_calculator import LoanCalculator
from .utils import mask_adhar_number, mask_account_number
import logging

# Load environment variables from .env file (override system env vars)
env_path = Path(__file__).parent.parent.parent / '.env'
load_dotenv(dotenv_path=env_path, override=True)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
logger.info(f"Loaded .env from: {env_path}")
logger.info(f"GROQ_API_KEY present: {bool(os.getenv('GROQ_API_KEY'))}")
logger.info(f"GEMINI_API_KEY present: {bool(os.getenv('GEMINI_API_KEY'))}")
logger.info(f"LLM_PROVIDER: {os.getenv('LLM_PROVIDER', 'not set')}")

# create DB tables
models.Base.metadata.create_all(bind=engine)
logger.info("Database tables created successfully")

app = FastAPI(title="Loan Extraction Backend (LLM-only)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

#______________________________NEW CODE FOR PATH AND EXTRACTION___________________________________
PDF_PATH = Path(__file__).parent.parent.parent / "knowledgebase" / "faq.pdf"

@app.on_event("startup")
def load_pdf_and_create_vectors():
    # Load GLiNER model
    from .gliner_extractor import gliner_extractor
    logger.info("Initializing GLiNER model...")
    gliner_extractor  # This triggers model loading
    
    # Load FAQ knowledge base
    from .vector_store import extract_text_from_pdf, split_text, store_vectors
    if PDF_PATH.exists():
        logger.info("Loading knowledgebase PDF...")
        text = extract_text_from_pdf(str(PDF_PATH))
        chunks = split_text(text)
        store_vectors(chunks)
        logger.info(f"Indexed {len(chunks)} FAQ chunks into vector DB.")
    else:
        logger.warning(f"FAQ PDF not found at {PDF_PATH}. Chatbot will have limited knowledge.")
#__________________________________ENDS HERE____________________________________________________________________



def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

#_________________________________UPLOAD DOC END_________
@app.get("/ask")
def ask_chatbot(query: str):
    from .chat_bot_agent import chat_bot_agent
    try:
        answer = chat_bot_agent(query)
        return {"query": query, "answer": answer}
    except Exception as e:
        logger.error(f"Chatbot error: {str(e)}")
        return {"query": query, "answer": "I'm having trouble processing your question. Please try again."}
#_____________________________________CHAT ASK END______________________________________________________

@app.post("/applications", response_model=schemas.CreateApplicationResponse)
def create_application(req: schemas.CreateApplicationRequest, db: Session = Depends(get_db)):
    db_app = models.Application(
        name=req.name,
        email=req.email,
        loan_type=req.loan_type,
        loan_amount=req.loan_amount,
        reason=req.reason,
        status="pending"
    )
    db.add(db_app)
    db.commit()
    db.refresh(db_app)
    return {"application_id": db_app.id}

def extract_document_data(doc_id: str, text: str, doc_type: str, db: Session):
    """Background task to extract structured data using GLiNER + LLM hybrid approach"""
    try:
        print("\n" + "="*80)
        print(f"🚀 STARTING HYBRID EXTRACTION")
        print(f"Document ID: {doc_id}")
        print(f"Document Type: {doc_type}")
        print(f"Text Length: {len(text)} characters")
        print("="*80)
        
        # Step 1: Extract entities using GLiNER
        print("\n📊 STEP 1: GLiNER Entity Extraction")
        print("-" * 80)
        from .gliner_extractor import gliner_extractor
        entities = gliner_extractor.extract_entities(text, doc_type)
        print(f"✅ GLiNER extracted {len(entities)} entities")
        
        # Print each entity
        for i, entity in enumerate(entities, 1):
            print(f"  {i}. {entity['label']}: '{entity['text']}' (confidence: {entity['score']:.2f})")
        
        # Step 2: Format entities for LLM
        print("\n📝 STEP 2: Formatting Entities for LLM")
        print("-" * 80)
        entities_text = gliner_extractor.format_entities_for_llm(entities)
        print(entities_text)
        
        # Step 3: Use LLM to structure and validate entities
        print("\n🤖 STEP 3: LLM Structuring & Validation")
        print("-" * 80)
        load_dotenv(dotenv_path=env_path, override=True)
        llm_client = LLMClient()
        
        # Create document-specific prompt
        if doc_type == "bank_statement":
            prompt = f"""Document Type: {doc_type}

Full Document Text:
{text}

Structure into JSON with:
{{
  "bank_name": "...",
  "ifsc_code": "...",
  "branch_name": "...",
  "account_number": "...",
  "account_holder": "...",
  "monthly_salary_credits": [
    {{"month": "Jan 2024", "amount": 50000, "date": "01/01/2024"}},
    {{"month": "Feb 2024", "amount": 50000, "date": "01/02/2024"}}
  ],
  "opening_balance": ...,
  "closing_balance": ...,
  "confidence": 0.9
}}

Extract ALL salary credits from ALL pages. Return JSON only."""
        elif doc_type == "identity_proof":
            prompt = f"""Document Type: {doc_type}

Extracted Entities:
{entities_text}

Structure into JSON with:
{{
  "name": "...",
  "date_of_birth": "DD/MM/YYYY",
  "pan_number": "...",
  "aadhaar_number": "...",
  "confidence": 0.9
}}

Return JSON only."""
        else:
            prompt = f"""Document Type: {doc_type}

Extracted Entities:
{entities_text}

Structure these entities into proper JSON format for {doc_type}.
Validate and normalize:
- Names: Title case
- Dates: DD/MM/YYYY format
- Numbers: Remove spaces/special chars
- Add confidence score (0-1)

Return JSON only."""
        
        print(f"Sending {len(entities)} entities to LLM (not full text)")
        print(f"Prompt size: {len(prompt)} characters (vs {len(text)} original)")
        print(f"Token savings: {((len(text) - len(prompt)) / len(text) * 100):.1f}%")
        
        # Get structured data from LLM
        extracted_data = llm_client.extract_structured_data(prompt)
        extracted_data['extraction_method'] = 'gliner_llm_hybrid'
        extracted_data['entities_count'] = len(entities)
        
        print("\n✨ STEP 4: Final Structured Data")
        print("-" * 80)
        print(json.dumps(extracted_data, indent=2))
        
        # Update document
        doc = db.query(models.Document).filter(models.Document.doc_id == doc_id).first()
        if doc:
            doc.extracted_json = json.dumps(extracted_data)
            doc.confidence = extracted_data.get('confidence', 0.85)
            doc.doc_type = doc_type
            db.commit()
            print("\n✅ SUCCESS: Data saved to database")
            print("="*80 + "\n")
        else:
            print("\n❌ ERROR: Document not found in database")
            print("="*80 + "\n")
            
    except Exception as e:
        print("\n❌ EXTRACTION FAILED")
        print("-" * 80)
        print(f"Error: {str(e)}")
        import traceback
        print(traceback.format_exc())
        print("="*80 + "\n")
        
        doc = db.query(models.Document).filter(models.Document.doc_id == doc_id).first()
        if doc:
            doc.extracted_json = json.dumps({"error": str(e), "status": "extraction_failed"})
            doc.confidence = 0.0
            db.commit()
    finally:
        db.close()

@app.post("/applications/{app_id}/upload", response_model=schemas.UploadResponse)
async def upload_document(
    app_id: int, 
    file: UploadFile = File(...), 
    background_tasks: BackgroundTasks = None,
    db: Session = Depends(get_db)
):
    # check application exists
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # save file
    path = utils.save_upload_file(file)
    
    # attempt to extract text (non-OCR)
    text = utils.extract_text_from_pdf(path)
    if not text:
        raise HTTPException(
            status_code=400, 
            detail="Uploaded PDF has no selectable text. Please upload a digital (text) PDF. No OCR is performed."
        )
    
    # Determine document type based on filename or content
    filename_lower = file.filename.lower()
    doc_type = "unknown"
    if any(x in filename_lower for x in ['it', 'itr', 'tax', 'return']):
        doc_type = "it_returns"
    elif any(x in filename_lower for x in ['id', 'identity', 'passport', 'license', 'aadhar', 'aadhaar', 'pan']):
        doc_type = "identity_proof"
    elif any(x in filename_lower for x in ['bank', 'statement', 'account', 'sbi', 'hdfc', 'icici', 'axis']):
        doc_type = "bank_statement"
    elif any(x in filename_lower for x in ['salary', 'payslip', 'pay', 'slip']):
        doc_type = "income_proof"
    elif any(x in filename_lower for x in ['address', 'utility', 'bill']):
        doc_type = "address_proof"
    elif any(x in filename_lower for x in ['property', 'deed', 'title']):
        doc_type = "property_document"
    
    # create doc record
    doc_id = uuid.uuid4().hex
    doc = models.Document(
        doc_id=doc_id, 
        application_id=app_id,
        filename=file.filename, 
        filepath=path,
        doc_type=doc_type
    )
    db.add(doc)
    db.commit()
    
    # Trigger extraction in background
    logger.info(f"Document {doc_id} uploaded, starting extraction...")
    
    # Create a new database session for background task
    db_for_bg = SessionLocal()
    try:
        extract_document_data(doc_id, text, doc_type, db_for_bg)
    except Exception as e:
        logger.error(f"Background extraction error: {str(e)}")
    
    return {"doc_id": doc_id, "status": "ok"}


@app.get("/applications/{app_id}/documents/{doc_id}/file", name="serve_document_file")
def serve_document_file(app_id: int, doc_id: str, thumb: int = 0, download: int = 0, db: Session = Depends(get_db)):
    """Serve uploaded document file or thumbnail securely for a given application/document.
    Query params:
      - thumb=1 : return a generated PNG thumbnail (if available)
      - download=1 : force Content-Disposition attachment (download)
    """
    logger.info(f"serve_document_file called: app_id={app_id}, doc_id={doc_id}, thumb={thumb}, download={download}")
    
    doc = db.query(models.Document).filter(models.Document.doc_id == doc_id, models.Document.application_id == app_id).first()
    if not doc:
        logger.error(f"Document not found: app_id={app_id}, doc_id={doc_id}")
        raise HTTPException(status_code=404, detail="Document not found")

    file_path = doc.filepath
    logger.info(f"Document filepath: {file_path}")
    
    if not file_path or not Path(file_path).exists():
        logger.error(f"File does not exist or path is empty: {file_path}")
        raise HTTPException(status_code=404, detail="File not found on server")

    # Serve thumbnail if requested
    if thumb:
        logger.info(f"Generating thumbnail for {file_path}")
        thumb_path = utils.generate_thumbnail(file_path)
        if thumb_path and Path(thumb_path).exists():
            logger.info(f"Serving thumbnail from {thumb_path}")
            return FileResponse(str(thumb_path), media_type="image/png")
        logger.warning(f"Thumbnail not available for {file_path}, serving full file as fallback")
        # fallback to serving the full file if thumbnail not available

    p = Path(file_path)
    suffix = p.suffix.lower()
    if suffix == '.pdf':
        media_type = 'application/pdf'
    elif suffix in ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp']:
        media_type = f"image/{suffix.lstrip('.') }"
    else:
        media_type = 'application/octet-stream'

    logger.info(f"Serving file {file_path} with media_type={media_type}")

    headers = {}
    if download:
        # Force download
        headers['Content-Disposition'] = f'attachment; filename="{doc.filename}"'
    else:
        # Inline display for preview
        headers['Content-Disposition'] = f'inline; filename="{doc.filename}"'

    logger.info(f"Returning FileResponse with headers: {headers}")
    return FileResponse(str(p), media_type=media_type, headers=headers)

@app.post("/applications/{app_id}/submit")
def submit_application(app_id: int, payload: dict = None, db: Session = Depends(get_db)):
    # simple finalize endpoint: keep status as pending until underwriter approves/rejects
    obj = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Application not found")
    # Status remains "pending" until underwriter takes action
    db.commit()
    return {"status": "pending"}

@app.get("/applications")
def list_applications(db: Session = Depends(get_db)):
    apps = db.query(models.Application).order_by(models.Application.created_at.desc()).all()
    out = []
    for a in apps:
        out.append({
            "application_id": a.id,
            "name": a.name,
            "loan_type": a.loan_type,
            "loan_amount": a.loan_amount,
            "status": a.status
        })
    return out

@app.get("/applications/{app_id}", response_model=schemas.ApplicationOut)
def get_application(app_id: int, request: Request, db: Session = Depends(get_db)):
    a = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Application not found")
    docs = db.query(models.Document).filter(models.Document.application_id == app_id).all()
    emails = db.query(models.Email).filter(models.Email.application_id == app_id).order_by(models.Email.sent_at.desc()).all()
    
    docs_out = []
    for d in docs:
        extracted_json = None
        if d.extracted_json:
            try:
                extracted_json = json.loads(d.extracted_json)
            except:
                extracted_json = d.extracted_json

        # Mask sensitive data if present in extracted data (regardless of document type)
        if extracted_json:
            from .utils import mask_adhar_number, mask_account_number
            
            # Mask Aadhaar number - check for various possible field names
            aadhaar_fields = ["adhar_number", "aadhaar_number", "aadhar_number", "Aadhaar Number", "Aadhar Number"]
            
            for field in aadhaar_fields:
                if field in extracted_json and extracted_json[field]:
                    # Mask the Aadhaar number
                    masked_value = mask_adhar_number(str(extracted_json[field]))
                    # Store in standardized field name
                    extracted_json["aadhaar_number"] = masked_value
                    # Remove the original unmasked field if it's different
                    if field != "aadhaar_number":
                        del extracted_json[field]
                    break  # Only process the first match
            
            # Mask Account number - check for various possible field names
            account_fields = ["account_number", "Account Number", "account_no", "Account No", 
                            "bank_account_number", "Bank Account Number", "account_number_masked"]
            
            for field in account_fields:
                if field in extracted_json and extracted_json[field]:
                    # Skip if already masked
                    if field == "account_number_masked":
                        continue
                    # Mask the account number
                    masked_value = mask_account_number(str(extracted_json[field]))
                    # Store in standardized field name
                    extracted_json["account_number"] = masked_value
                    # Remove other unmasked variations if different
                    if field != "account_number":
                        del extracted_json[field]
                    break  # Only process the first match

        # Build preview and thumbnail URLs for frontend using base URL (fallback-safe)
        try:
            # Extract base URL from request (e.g., http://127.0.0.1:8000)
            request_url = str(request.url)
            base_url = request_url.split('/applications')[0] if '/applications' in request_url else "http://127.0.0.1:8000"
        except Exception as e:
            logger.warning(f"Failed to extract base URL from request: {e}. Using localhost fallback.")
            base_url = "http://127.0.0.1:8000"
        
        preview_url = f"{base_url}/applications/{app_id}/documents/{d.doc_id}/file"
        thumbnail_url = f"{preview_url}?thumb=1"
        
        logger.info(f"Generated preview URL for doc {d.doc_id}: {preview_url}")

        docs_out.append({
            "doc_id": d.doc_id,
            "filename": d.filename,
            "extracted_json": extracted_json,
            "confidence": d.confidence,
            "preview_url": preview_url,
            "thumbnail_url": thumbnail_url
        })
    
    emails_out = []
    for e in emails:
        emails_out.append({
            "id": e.id,
            "email_type": e.email_type,
            "subject": e.subject,
            "content": e.content,
            "sent_at": e.sent_at.isoformat() if e.sent_at else None
        })
    
    return {
        "application_id": a.id,
        "name": a.name,
        "email": a.email,
        "loan_type": a.loan_type,
        "loan_amount": a.loan_amount,
        "reason": a.reason,
        "status": a.status,
        "customer_response_reason": a.customer_response_reason,
        "ai_counter_offer_amount": a.ai_counter_offer_amount,
        "ai_counter_offer_emi": a.ai_counter_offer_emi,
        "ai_counter_offer_reason": a.ai_counter_offer_reason,
        "documents": docs_out,
        "emails": emails_out,
        "counter_offer": {
            "amount": a.ai_counter_offer_amount,
            "emi": a.ai_counter_offer_emi,
            "reason": a.ai_counter_offer_reason,
            "confidence": a.ai_counter_offer_confidence,
            "status": a.counter_offer_status,
            "monthly_income_used": a.sample_monthly_income,
            "existing_emis_used": a.sample_existing_emis,
            "customer_response_reason": a.customer_response_reason
        } if a.ai_counter_offer_amount else None
    }

@app.delete("/applications/{app_id}")
def delete_application(app_id: int, db: Session = Depends(get_db)):
    """Delete an application by ID"""
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Also delete related documents
    db.query(models.Document).filter(models.Document.application_id == app_id).delete()
    db.delete(app)
    db.commit()
    
    logger.info(f"Application {app_id} deleted")
    return {"status": "success", "message": f"Application {app_id} deleted successfully"}

@app.post("/applications/{app_id}/approve")
def approve_application(app_id: int, payload: dict = Body(...), db: Session = Depends(get_db)):
    """Approve an application with a reason"""
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if app.status == "approved":
        raise HTTPException(status_code=400, detail="Application already approved")
    
    if app.status == "rejected":
        raise HTTPException(status_code=400, detail="Application already rejected")
    
    reason = payload.get("reason", "")
    if not reason:
        raise HTTPException(status_code=400, detail="Reason is required")
    
    app.status = "approved"
    app.reason = f"APPROVED: {reason}"
    db.commit()
    
    logger.info(f"Application {app_id} approved by underwriter. Reason: {reason}")
    
    return {"status": "approved", "message": "Application approved successfully"}

@app.post("/applications/{app_id}/reject")
def reject_application(app_id: int, payload: dict = Body(...), db: Session = Depends(get_db)):
    """Reject an application with a reason"""
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if app.status == "approved":
        raise HTTPException(status_code=400, detail="Application already approved")
    
    if app.status == "rejected":
        raise HTTPException(status_code=400, detail="Application already rejected")
    
    reason = payload.get("reason", "")
    if not reason:
        raise HTTPException(status_code=400, detail="Reason is required")
    
    app.status = "rejected"
    app.reason = f"REJECTED: {reason}"
    db.commit()
    
    logger.info(f"Application {app_id} rejected by underwriter. Reason: {reason}")
    
    return {"status": "rejected", "message": "Application rejected successfully"}

@app.post("/applications/{app_id}/draft-message")
def generate_draft_message(app_id: int, payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Generate draft messages for underwriters using AI
    """
    # Import AICounterOfferCalculator for fallback counter-offer generation
    from .ai_counter_offer import AICounterOfferCalculator
    
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    message_type = payload.get("type", "customer")  # "customer" or "internal"
    email_purpose = payload.get('email_purpose', 'draft')  # 'draft' or 'alternative_offer'
    
    # Get validation results for context
    docs = db.query(models.Document).filter(models.Document.application_id == app_id).all()
    
    # Prepare context for AI
    context = {
        "applicant_name": app.name,
        "loan_type": app.loan_type,
        "loan_amount": app.loan_amount,
        "documents": []
    }
    
    for doc in docs:
        if doc.extracted_json:
            try:
                extracted_data = json.loads(doc.extracted_json)
                context["documents"].append({
                    "filename": doc.filename,
                    "data": extracted_data
                })
            except:
                pass
    
    # Get validation results
    try:
        validator = DocumentValidator()
        documents_data = []
        for doc in docs:
            if doc.extracted_json:
                try:
                    extracted_json = json.loads(doc.extracted_json)
                    documents_data.append({
                        "doc_id": doc.doc_id,
                        "filename": doc.filename,
                        "doc_type": doc.doc_type,
                        "extracted_json": extracted_json
                    })
                except:
                    pass
        
        validation_result = validator.validate_application_documents(
            applicant_name=app.name,
            documents=documents_data,
            loan_type=app.loan_type,
            loan_amount=app.loan_amount
        ) if documents_data else None
        
    except Exception as e:
        validation_result = None
    
    # Generate draft message using LLM
    try:
        llm_client = LLMClient()
        
        if message_type == "customer":
            # Check if this is specifically an alternative offer email
            email_purpose = payload.get('email_purpose', 'draft')  # 'draft' or 'alternative_offer'
            
            logger.info(f"Email generation for app {app_id}: type={message_type}, purpose={email_purpose}, has_counter_offer={bool(app.ai_counter_offer_amount)}")
            logger.info(f"DEBUG: email_purpose={email_purpose}, ai_counter_offer_amount={app.ai_counter_offer_amount}")
            logger.info(f"DEBUG: Condition check: email_purpose == 'alternative_offer' = {email_purpose == 'alternative_offer'}, app.ai_counter_offer_amount exists = {bool(app.ai_counter_offer_amount)}")
            
            # IMPORTANT: Check for alternative_offer FIRST before validation checks
            if email_purpose == 'alternative_offer' and app.ai_counter_offer_amount:
                logger.info(f"DEBUG: ENTERING ALTERNATIVE OFFER EMAIL GENERATION PATH")
                # Calculate DTI ratios for comparison
                monthly_income = app.sample_monthly_income or 85000
                existing_emis = app.sample_existing_emis or 0
                
                # Calculate original request EMI (assuming 12% interest, 20 years)
                original_emi = app.loan_amount * 0.01 * (1.01**240) / ((1.01**240) - 1)
                original_dti = ((existing_emis + original_emi) / monthly_income) * 100
                
                # Counter offer DTI
                counter_dti = ((existing_emis + app.ai_counter_offer_emi) / monthly_income) * 100
                
                # Generate professional alternative offer email
                draft_message = f"""Subject: 🎉 Great News! Your {app.loan_type.title()} Loan - Smart Alternative Offer Approved

Dear {app.name},

Excellent news! After our comprehensive AI-powered financial analysis, we're delighted to present you with a pre-approved alternative loan offer that's perfectly tailored to your financial profile.

💰 Your Personalized Loan Offer:

✅ APPROVED AMOUNT: ₹{app.ai_counter_offer_amount:,}
✅ Monthly EMI: ₹{app.ai_counter_offer_emi:,}
✅ Competitive Interest Rate: 12% per annum
✅ Flexible Tenure: 5 years

📊 Smart Comparison:
┌─────────────────────┬──────────────────┬─────────────────┐
│                     │ Your Request     │ Our Smart Offer│
├─────────────────────┼──────────────────┼─────────────────┤
│ Loan Amount         │ ₹{app.loan_amount:,}        │ ₹{app.ai_counter_offer_amount:,}       │
│ Monthly EMI         │ ₹{original_emi:,.0f}        │ ₹{app.ai_counter_offer_emi:,}       │
│ DTI Ratio           │ {original_dti:.0f}%             │ {counter_dti:.0f}%            │
│ Approval Status     │ Under Review     │ ✅ PRE-APPROVED │
└─────────────────────┴──────────────────┴─────────────────┘

🎯 Why This Amount Works Better:
{app.ai_counter_offer_reason}

🌟 Key Benefits:
• ✅ Instant approval - no waiting period
• ✅ Optimized EMI for better cash flow
• ✅ Enhanced approval probability
• ✅ Responsible lending aligned with your income
• ✅ Faster processing and disbursement

🚀 Next Steps:
This offer is valid for 7 days and ready for immediate processing. Simply reply to accept, and we'll begin disbursement within 24-48 hours.

Questions? Our loan specialists are standing by to assist you.

Best regards,
Smart Lending Team"""
                
                logger.info(f"Generated alternative offer email for app {app_id}")
                
                return {
                    "type": message_type,
                    "draft_message": draft_message,
                    "status": "success"
                }
            
            # Only check for validation issues if NOT an alternative offer
            issues_text = ""
            critical_issues = []
            has_critical = False
            
            if validation_result and validation_result.get('mismatches'):
                for mismatch in validation_result['mismatches']:
                    if mismatch.get('severity') == 'critical':
                        critical_issues.append(mismatch.get('reason', 'Document discrepancy found'))
                        has_critical = True
                
                if critical_issues:
                    issues_text = "\n".join([f"- {issue}" for issue in critical_issues[:5]])
            
            if has_critical:
                prompt = f"""
Generate a professional email to inform the loan applicant that their application cannot be approved due to critical document mismatches and they need to reapply.

Context:
Applicant: {app.name}
Applicant Email: {app.email}
Loan Type: {app.loan_type}
Loan Amount: ₹{app.loan_amount:,}
Critical Issues Found:
{issues_text}

Generate a complete email with:
1. Subject line indicating action required
2. Professional greeting
3. Clear explanation that application cannot be approved due to document discrepancies
4. List the specific critical issues found (use bullet points, not asterisks)
5. Instructions to reapply with corrected documents
6. Helpful tone while being clear about the requirement
7. DO NOT include any email signature, contact details, or loan officer information
8. End with "Best regards," only

Be professional but supportive.
Format bullet points as simple lines starting with • (bullet character), not asterisks or markdown.

Return only the complete email format, no additional text.
"""
            else:
                issues_text = ""
                if validation_result and validation_result.get('mismatches'):
                    issues_list = []
                    for mismatch in validation_result['mismatches'][:3]:
                        issues_list.append(f"- {mismatch.get('reason', 'Document discrepancy found')}") 
                    issues_text = "\n".join(issues_list)
                
                prompt = f"""
Generate a professional draft email for loan application status.

Context:
Applicant: {app.name}
Loan Type: {app.loan_type}
Loan Amount: ₹{app.loan_amount:,}
Validation Issues: {issues_text if issues_text else 'No major issues found'}

Generate email with:
1. Subject line
2. Professional greeting
3. Body content about application status
4. DO NOT include any email signature, contact details, or loan officer information
5. End with "Best regards," only

Return only the complete email format, no additional text.
"""
        else:  # internal
            prompt = f"""
Generate a concise internal note for underwriter records. Use the following context:

Applicant: {app.name}
Loan Type: {app.loan_type}
Loan Amount: ₹{app.loan_amount:,}

Validation Results: {validation_result if validation_result else 'No validation issues found'}

Write a brief, professional internal note that:
1. Summarizes key findings
2. Notes any discrepancies or consistencies
3. Provides recommendation rationale
4. Uses professional, concise language

Return only the note content, no additional text.
"""
        
        # Try to get a text response from LLM
        try:
            draft_message = llm_client.get_text_response(prompt)
        except:
            # Fallback to structured data extraction
            draft_message = llm_client.extract_structured_data(prompt)
        
        # Remove any email signatures or contact information
        if isinstance(draft_message, str):
            # Remove common signature patterns
            lines = draft_message.split('\n')
            cleaned_lines = []
            skip_rest = False
            
            for line in lines:
                line_lower = line.lower().strip()
                # Stop at signature patterns
                if any(pattern in line_lower for pattern in ['loan officer', 'sakshisingh@', '@tcs.com', 'contact:', 'phone:', 'email:']):
                    skip_rest = True
                    continue
                if not skip_rest:
                    cleaned_lines.append(line)
            
            # Ensure it ends with "Best regards," only
            draft_message = '\n'.join(cleaned_lines).strip()
            if not draft_message.endswith('Best regards,'):
                draft_message += '\n\nBest regards,'
        
        # Extract clean text from LLM response
        if isinstance(draft_message, dict):
            # For internal notes, format the structured data nicely
            if message_type == 'internal' and 'internalNote' in draft_message:
                note_data = draft_message['internalNote']
                formatted_note = f"""INTERNAL UNDERWRITER NOTE

Applicant: {note_data.get('applicant', 'N/A')}
Loan Type: {note_data.get('loanType', 'N/A').title()} Loan
Loan Amount: {note_data.get('loanAmount', 'N/A')}

Validation Summary:
{note_data.get('summary', 'No summary available')}

Discrepancies: {note_data.get('discrepancies', 'None')}

Recommendation:
{note_data.get('recommendation', 'No recommendation provided')}

Rationale:
{note_data.get('rationale', 'No rationale provided')}
"""
                draft_message = formatted_note
            # Try different possible fields that contain the actual message
            elif 'raw_text' in draft_message:
                draft_message = draft_message['raw_text']
            elif 'message' in draft_message:
                draft_message = draft_message['message']
            elif 'content' in draft_message:
                draft_message = draft_message['content']
            elif 'text' in draft_message:
                draft_message = draft_message['text']
            elif 'email' in draft_message:
                draft_message = draft_message['email']
            else:
                # If it's a dict but no recognized field, create a fallback message
                if message_type == 'customer':
                    draft_message = f"""Subject: Regarding Your Loan Application - {app.loan_type.title()} Loan

Dear {app.name},

Thank you for your loan application (ID: {app_id}) for a {app.loan_type} loan of ₹{app.loan_amount:,}.

We have reviewed your application and supporting documents. Our team will contact you shortly with an update on your application status.

If you have any questions, please feel free to contact us.

Best regards,"""
                else:
                    draft_message = f"Internal note for application {app_id}: {app.name} - {app.loan_type} loan of ₹{app.loan_amount:,}. Review pending."
        
        # Clean up the message text
        draft_message = str(draft_message).strip()
        
        return {
            "type": message_type,
            "draft_message": draft_message,
            "status": "success"
        }
        
    except Exception as e:
        logger.error(f"Draft message generation failed: {str(e)}")
        
        # Provide fallback message based on type
        if message_type == 'customer':
            fallback_message = f"""Subject: Regarding Your Loan Application - {app.loan_type.title()} Loan

Dear {app.name},

Thank you for your loan application (ID: {app_id}) for a {app.loan_type} loan of ₹{app.loan_amount:,}.

We have reviewed your application and supporting documents. Our underwriting team is currently processing your request.

We will contact you within 2-3 business days with an update on your application status.

If you have any questions in the meantime, please feel free to contact us.

Best regards,"""
        else:
            fallback_message = f"""INTERNAL UNDERWRITER NOTE

Application ID: {app_id}
Applicant: {app.name}
Loan Type: {app.loan_type.title()} Loan
Loan Amount: ₹{app.loan_amount:,}

Status: Under review
Note: AI message generation unavailable. Manual review required.

Recommendation: Review application documents and validation results manually."""
        
        return {
            "type": message_type,
            "draft_message": fallback_message,
            "status": "success",
            "note": "AI generation failed, using fallback template"
        }

@app.post("/applications/{app_id}/send-email")
def store_sent_email(app_id: int, payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Store sent email for record keeping
    """
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    email_content = payload.get("email_content", "")
    email_type = payload.get("email_type", "customer")
    
    # Auto-detect counter-offer emails based on content
    if "counter-offer" in email_content.lower() or "alternative offer" in email_content.lower() or "smart offer" in email_content.lower():
        email_type = "counter_offer"
    
    # Extract subject from email content if present
    subject = "Loan Application Update"
    if "Subject:" in email_content:
        subject_line = email_content.split("Subject:")[1].split("\n")[0].strip()
        if subject_line:
            subject = subject_line
    
    # Store email in database
    email_record = models.Email(
        application_id=app_id,
        email_type=email_type,
        subject=subject,
        content=email_content
    )
    db.add(email_record)
    db.commit()
    
    logger.info(f"Email stored for application {app_id}: {email_type} email")
    
    return {
        "status": "success",
        "message": "Email sent and stored successfully",
        "email_type": email_type
    }

@app.get("/applications/{app_id}/emails")
def get_application_emails(app_id: int, db: Session = Depends(get_db)):
    """
    Get stored emails for an application
    """
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    emails = db.query(models.Email).filter(
        models.Email.application_id == app_id
    ).order_by(models.Email.sent_at.desc()).all()
    
    emails_out = []
    for e in emails:
        emails_out.append({
            "id": e.id,
            "email_type": e.email_type,
            "subject": e.subject,
            "content": e.content,
            "sent_at": e.sent_at.isoformat() if e.sent_at else None
        })
    
    return {"emails": emails_out}

@app.post("/applications/{app_id}/generate-critical-mismatch-email")
def generate_critical_mismatch_email_endpoint(app_id: int, db: Session = Depends(get_db)):
    """
    Generate email for critical mismatches requiring reapplication
    """
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Get validation results to identify critical mismatches
    docs = db.query(models.Document).filter(models.Document.application_id == app_id).all()
    
    if not docs:
        raise HTTPException(status_code=400, detail="No documents found for validation")
    
    # Prepare documents data for validation
    documents_data = []
    for doc in docs:
        if doc.extracted_json:
            try:
                extracted_json = json.loads(doc.extracted_json)
                documents_data.append({
                    "doc_id": doc.doc_id,
                    "filename": doc.filename,
                    "doc_type": doc.doc_type,
                    "extracted_json": extracted_json
                })
            except:
                pass
    
    if not documents_data:
        raise HTTPException(status_code=400, detail="No extracted data available for validation")
    
    # Perform validation to get mismatches
    try:
        validator = DocumentValidator()
        validation_result = validator.validate_application_documents(
            applicant_name=app.name,
            documents=documents_data,
            loan_type=app.loan_type,
            loan_amount=app.loan_amount
        )
        
        # Filter for critical mismatches only
        critical_mismatches = [
            mismatch for mismatch in validation_result.get('mismatches', [])
            if mismatch.get('severity') == 'critical'
        ]
        
        if not critical_mismatches:
            return {
                "status": "no_critical_issues",
                "message": "No critical mismatches found. Regular rejection email may be more appropriate.",
                "email_content": None
            }
        
        # Generate the email content
        email_content = generate_critical_mismatch_email(
            applicant_name=app.name,
            applicant_email=app.email,
            loan_type=app.loan_type,
            loan_amount=app.loan_amount,
            mismatches=critical_mismatches,
            application_id=app.id
        )
        
        logger.info(f"Critical mismatch email generated for application {app_id}")
        
        return {
            "status": "success",
            "message": f"Critical mismatch email generated for {len(critical_mismatches)} issues",
            "email_content": email_content,
            "critical_issues_count": len(critical_mismatches),
            "applicant_email": app.email
        }
        
    except Exception as e:
        logger.error(f"Failed to generate critical mismatch email for application {app_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate email: {str(e)}")

@app.post("/applications/{app_id}/calculate-counter-offer")
def calculate_counter_offer(app_id: int, payload: dict = None, db: Session = Depends(get_db)):
    """
    Calculate AI counter-offer for loan application
    """
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Get documents for this application
    docs = db.query(models.Document).filter(models.Document.application_id == app_id).all()
    
    # Prepare documents data
    documents_data = []
    for doc in docs:
        if doc.extracted_json:
            try:
                extracted_json = json.loads(doc.extracted_json)
                documents_data.append({
                    "doc_id": doc.doc_id,
                    "filename": doc.filename,
                    "doc_type": doc.doc_type,
                    "extracted_json": extracted_json
                })
            except:
                pass
    
    # Initialize calculator
    calculator = AICounterOfferCalculator()
    
    # Get manual overrides from payload if provided
    manual_income = payload.get('monthly_income') if payload else None
    manual_emis = payload.get('existing_emis') if payload else None
    
    # Calculate counter-offer with loan type for smart estimation
    counter_offer = calculator.calculate_counter_offer(
        requested_amount=app.loan_amount,
        monthly_income=manual_income,
        existing_emis=manual_emis,
        documents_data=documents_data,
        loan_type=app.loan_type
    )
    
    # Counter-offer is always available now
    original_emi = calculator._calculate_emi(app.loan_amount, counter_offer['interest_rate'], counter_offer['tenure_months'])
    
    # Store counter-offer in database FIRST
    app.sample_monthly_income = counter_offer['monthly_income_used']
    app.sample_existing_emis = counter_offer['existing_emis_used']
    app.ai_counter_offer_amount = counter_offer['counter_offer_amount']
    app.ai_counter_offer_emi = counter_offer['counter_offer_emi']
    app.ai_counter_offer_reason = counter_offer['reason']
    app.ai_counter_offer_confidence = counter_offer['confidence']
    app.counter_offer_status = 'pending'
    
    db.commit()
    
    logger.info(f"Counter-offer calculated for application {app_id}: Rs.{counter_offer['counter_offer_amount']:,.0f}")
    
    # THEN return the response
    return {
        "counter_offer_available": True,
        "original_request": {
            "amount": app.loan_amount,
            "emi": original_emi
        },
        "counter_offer": {
            "amount": counter_offer['counter_offer_amount'],
            "emi": counter_offer['counter_offer_emi'],
            "tenure_months": counter_offer['tenure_months'],
            "interest_rate": counter_offer['interest_rate'],
            "confidence": counter_offer['confidence']
        },
        "calculation_details": {
            "monthly_income_used": counter_offer['monthly_income_used'],
            "existing_emis_used": counter_offer['existing_emis_used'],
            "dti_ratio": counter_offer['dti_ratio'],
            "reasoning": counter_offer['reason'],
            "income_estimated": counter_offer.get('income_estimated', False)
        }
    }
    
@app.post("/applications/{app_id}/counter-offer-decision")
def handle_counter_offer_decision(app_id: int, payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Handle underwriter decision on counter-offer
    """
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    decision = payload.get('decision')  # 'offer_counter', 'approve_original'
    notes = payload.get('notes', '')
    
    if decision == 'offer_counter':
        # Validate that counter-offer exists before proceeding
        if not app.ai_counter_offer_amount:
            raise HTTPException(status_code=400, detail="No counter-offer has been generated for this application. Please generate a counter-offer first.")
        app.counter_offer_status = 'pending_customer_response'
        app.status = 'counter_offered'
        message = f"Counter-offer of Rs.{app.ai_counter_offer_amount:,.0f} sent to customer"
        if notes:
            app.reason = f"COUNTER-OFFER: {notes}"
    elif decision == 'approve_original':
        app.counter_offer_status = 'not_used'
        app.final_approved_amount = app.loan_amount
        app.status = 'approved'
        message = "Original amount approved despite counter-offer suggestion"
        if notes:
            app.reason = f"APPROVED: {notes}"
    else:
        raise HTTPException(status_code=400, detail="Invalid decision")
    
    db.commit()
    
    logger.info(f"Counter-offer decision for application {app_id}: {decision}")
    
    return {
        "status": "success",
        "message": message,
        "decision": decision,
        "application_status": app.status
    }

@app.post("/applications/{app_id}/customer-counter-response")
def handle_customer_counter_response(app_id: int, payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Handle customer response to counter-offer
    """
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if app.status != 'counter_offered':
        raise HTTPException(status_code=400, detail="No active counter-offer found")
    
    response = payload.get('response')  # 'accept' or 'reject'
    reason = payload.get('reason', '').strip()
    
    if response == 'accept':
        # Validate that counter-offer amount exists
        if not app.ai_counter_offer_amount:
            raise HTTPException(status_code=400, detail="Counter-offer amount is not set")
        app.counter_offer_status = 'accepted_by_customer'
        app.final_approved_amount = app.ai_counter_offer_amount
        app.status = 'counter_offer_accepted'
        app.customer_response_reason = f"Customer accepted counter-offer of ₹{app.ai_counter_offer_amount:,.0f}"
        message = "Thank you for accepting our counter-offer! Your loan application has been approved for ₹{:,.0f}. You will receive further instructions via email.".format(app.ai_counter_offer_amount)
    elif response == 'reject':
        # Validate that counter-offer amount exists
        if not app.ai_counter_offer_amount:
            raise HTTPException(status_code=400, detail="Counter-offer amount is not set")
        app.counter_offer_status = 'rejected_by_customer'
        app.status = 'counter_offer_rejected'
        app.customer_response_reason = f"Customer declined counter-offer of ₹{app.ai_counter_offer_amount:,.0f}" + (f" - Reason: {reason}" if reason else "")
        message = "We understand your decision to decline our counter-offer. Our team will review your application for alternative options and contact you shortly."
    else:
        raise HTTPException(status_code=400, detail="Invalid response")
    
    db.commit()
    
    logger.info(f"Customer response for application {app_id}: {response}")
    
    return {
        "status": "success",
        "message": message,
        "response": response,
        "application_status": app.status
    }

@app.get("/test-llm")
def test_llm_connection():
    """
    Test LLM API connection and extraction
    """
    try:
        llm_client = LLMClient()
        test_prompt = "Extract the name from this text: 'Name: John Doe, Age: 30'. Return JSON with name field."
        result = llm_client.extract_structured_data(test_prompt)
        return {
            "status": "success",
            "provider": llm_client.provider,
            "groq_key_available": bool(llm_client.groq_api_key),
            "gemini_key_available": bool(llm_client.gemini_api_key),
            "test_result": result
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "provider": getattr(llm_client, 'provider', 'unknown'),
            "groq_key_available": bool(getattr(llm_client, 'groq_api_key', False)),
            "gemini_key_available": bool(getattr(llm_client, 'gemini_api_key', False))
        }

@app.post("/applications/{app_id}/reprocess-documents")
def reprocess_documents(app_id: int, db: Session = Depends(get_db)):
    """
    Reprocess documents for an application using LLM
    """
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    docs = db.query(models.Document).filter(models.Document.application_id == app_id).all()
    if not docs:
        raise HTTPException(status_code=404, detail="No documents found for this application")
    
    reprocessed_count = 0
    results = []
    
    for doc in docs:
        try:
            # Check if document needs reprocessing
            needs_reprocessing = False
            current_method = "unknown"
            
            if doc.extracted_json:
                try:
                    data = json.loads(doc.extracted_json)
                    current_method = data.get('extraction_method', 'unknown')
                    if current_method == 'rule_based':
                        needs_reprocessing = True
                except:
                    needs_reprocessing = True
            else:
                needs_reprocessing = True
            
            if needs_reprocessing:
                # Extract text from PDF
                text = utils.extract_text_from_pdf(doc.filepath)
                if text:
                    # Initialize LLM client
                    llm_client = LLMClient()
                    
                    # Get extraction prompt
                    prompt = get_extraction_prompt(doc.doc_type, text)
                    
                    # Extract with LLM
                    extracted_data = llm_client.extract_structured_data(prompt)
                    
                    # Update document
                    doc.extracted_json = json.dumps(extracted_data)
                    doc.confidence = extracted_data.get('confidence', 0.85)
                    
                    reprocessed_count += 1
                    results.append({
                        "filename": doc.filename,
                        "status": "reprocessed",
                        "old_method": current_method,
                        "new_method": extracted_data.get('extraction_method', 'unknown'),
                        "confidence": extracted_data.get('confidence', 0.85)
                    })
                else:
                    results.append({
                        "filename": doc.filename,
                        "status": "failed",
                        "error": "Could not extract text from PDF"
                    })
            else:
                results.append({
                    "filename": doc.filename,
                    "status": "skipped",
                    "reason": f"Already processed with {current_method}"
                })
                
        except Exception as e:
            results.append({
                "filename": doc.filename,
                "status": "error",
                "error": str(e)
            })
    
    if reprocessed_count > 0:
        db.commit()
    
    return {
        "status": "success",
        "reprocessed_count": reprocessed_count,
        "total_documents": len(docs),
        "results": results
    }

@app.get("/applications/{app_id}/validate")
def validate_application_documents(app_id: int, db: Session = Depends(get_db)):
    """
    Validate consistency of information across all documents for an application.
    Checks if names, addresses, DOB, and other key fields match across documents.
    """
    # Get application
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Get all documents for this application
    docs = db.query(models.Document).filter(models.Document.application_id == app_id).all()
    
    if not docs:
        return {
            "status": "no_documents",
            "message": "No documents uploaded for this application",
            "overall_status": "warning",
            "mismatches": []
        }
    
    # Prepare documents data for validation
    documents_data = []
    for doc in docs:
        extracted_json = None
        if doc.extracted_json:
            try:
                extracted_json = json.loads(doc.extracted_json)
            except:
                extracted_json = None
        
        if extracted_json:
            documents_data.append({
                "doc_id": doc.doc_id,
                "filename": doc.filename,
                "doc_type": doc.doc_type,
                "extracted_json": extracted_json
            })
    
    if not documents_data:
        return {
            "status": "no_extracted_data",
            "message": "No extracted data available for validation. Documents may still be processing.",
            "overall_status": "warning",
            "mismatches": []
        }
    
    # Perform validation
    try:
        validator = DocumentValidator()
        validation_result = validator.validate_application_documents(
            applicant_name=app.name,
            documents=documents_data,
            loan_type=app.loan_type,
            loan_amount=app.loan_amount
        )
        
        logger.info(f"Validation completed for application {app_id}: {validation_result['overall_status']}")
        
        return validation_result
        
    except Exception as e:
        logger.error(f"Validation error for application {app_id}: {str(e)}")
        return {
            "status": "error",
            "message": f"Validation failed: {str(e)}",
            "overall_status": "error",
            "mismatches": []
        }

# ==================== RISK ANALYSIS API ENDPOINT ====================
# Added for Risk Analysis functionality between Document Validation and AI Counter-Offer

@app.get("/applications/{app_id}/risk-analysis")
def get_risk_analysis(app_id: int, db: Session = Depends(get_db)):
    """
    Get risk analysis for an application based on document validation results.
    Returns risk score, level, and AI analysis recommendation.
    """
    # Get application
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Get validation results first
    docs = db.query(models.Document).filter(models.Document.application_id == app_id).all()
    
    if not docs:
        # No documents - return default low risk
        validator = DocumentValidator()
        return validator._get_default_risk_analysis()
    
    # Prepare documents data for validation
    documents_data = []
    for doc in docs:
        if doc.extracted_json:
            try:
                extracted_json = json.loads(doc.extracted_json)
                documents_data.append({
                    "doc_id": doc.doc_id,
                    "filename": doc.filename,
                    "doc_type": doc.doc_type,
                    "extracted_json": extracted_json
                })
            except:
                pass
    
    if not documents_data:
        # No extracted data - return default low risk
        validator = DocumentValidator()
        return validator._get_default_risk_analysis()
    
    try:
        # Perform validation to get mismatches
        validator = DocumentValidator()
        validation_result = validator.validate_application_documents(
            applicant_name=app.name,
            documents=documents_data,
            loan_type=app.loan_type,
            loan_amount=app.loan_amount
        )
        
        # Calculate risk analysis based on validation results
        risk_analysis = validator.calculate_risk_analysis(validation_result)
        
        logger.info(f"Risk analysis completed for application {app_id}: {risk_analysis['risk_level']} risk")
        
        return risk_analysis
        
    except Exception as e:
        logger.error(f"Risk analysis error for application {app_id}: {str(e)}")
        # Return default analysis on error
        validator = DocumentValidator()
        return validator._get_default_risk_analysis()


@app.post("/validate-documents")
async def validate_documents_endpoint(
    files: List[UploadFile] = File(...)
):
    """
    Validate documents. Accepts uploaded files (multipart/form-data).
    Extracts text from files, verifies they belong to the same person via LLM,
    and returns a 1-2 sentence validation message.
    """
    if not files or len(files) == 0:
        return {
            "status": "no_files",
            "message": "⚠️ Please upload documents for validation.",
            "overall_status": "warning"
        }

    # Extract text from all uploaded files
    extracted_texts = {}
    llm_client = LLMClient()
    
    for upload in files:
        try:
            # Read file content and save temporarily to extract text
            content = await upload.read()
            import tempfile
            with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
                tmp.write(content)
                tmp_path = tmp.name
            
            text = utils.extract_text_from_pdf(tmp_path)
            
            # Clean up temp file
            import os as os_module
            try:
                os_module.unlink(tmp_path)
            except:
                pass
            
            if not text:
                logger.warning(f"No selectable text found in {upload.filename}")
                continue
            
            # Determine document type from filename
            filename_lower = upload.filename.lower()
            doc_type = "unknown"
            
            if any(x in filename_lower for x in ['aadhar', 'aadhaar']):
                doc_type = "aadhaar"
            elif any(x in filename_lower for x in ['pan']):
                doc_type = "pan"
            elif any(x in filename_lower for x in ['salary', 'payslip', 'slip', 'income']):
                doc_type = "salary_slip"
            elif any(x in filename_lower for x in ['bank', 'statement']):
                doc_type = "bank_statement"
            
            extracted_texts[doc_type] = text
            logger.info(f"Extracted text from {upload.filename} (type: {doc_type})")
            
        except Exception as e:
            logger.error(f"Failed to process {upload.filename}: {str(e)}")
            continue
    
    if not extracted_texts:
        return {
            "status": "extraction_failed",
            "message": "⚠️ Could not extract text from uploaded documents. Please ensure PDFs have selectable text.",
            "overall_status": "error"
        }
    
    # Build LLM prompt for verification
    prompt = f"""You are a financial document verification assistant. Review the following documents for correctness:

Your task is to:
1. Verify that each document is of the correct type (Aadhaar, PAN, Bank Statement).
2. Ensure that ALL documents belong to the same person (matching name, date of birth, and other identifying details).
3. If any document is missing, inconsistent with others, provide a brief notification explaining the issue clearly.

Only return 1-2 sentences with a clear verification result. If all documents are valid and match, confirm they belong to the same person. If there are issues, explain what is wrong.

"""
    
    for doc_type, text in extracted_texts.items():
        prompt += f"\n{doc_type.upper()}:\n{text[:500]}...\n"
    
    try:
        # Call LLM to verify documents
        response = llm_client.get_text_response(prompt)
        
        if isinstance(response, dict):
            message = response.get("content") or response.get("message") or str(response)
        else:
            message = str(response).strip()
        
        # Clean up message to ensure it's 1-2 sentences
        sentences = message.split(".")
        if len(sentences) > 2:
            message = ".".join(sentences[:2]).strip() + "."
        
        logger.info(f"Document verification completed: {message[:100]}")
        
        # Determine overall status based on message content
        overall_status = "ok" if any(x in message.lower() for x in ["valid", "match", "consistent", "approved", "correct"]) else "warning"
        
        return {
            "status": "success",
            "message": message,
            "overall_status": overall_status,
            "documents_checked": list(extracted_texts.keys())
        }
        
    except Exception as e:
        logger.error(f"LLM verification error: {str(e)}")
        return {
            "status": "llm_error",
            "message": f"⚠️ Document verification failed. Please try again or contact support.",
            "overall_status": "error"
        }

# TRANSLATION FEATURE: New endpoint to translate messages
@app.post("/translate-message")
def translate_message(payload: dict = Body(...)):
    """
    Translate a message to the target language.
    
    Request body:
    {
        "message_text": "The text to translate",
        "target_language": "Spanish" (or any other language)
    }
    
    Returns the translated text
    """
    try:
        message_text = payload.get('message_text', '')
        target_language = payload.get('target_language', 'English')
        
        # Validate inputs
        if not message_text or not message_text.strip():
            raise HTTPException(status_code=400, detail="message_text is required and cannot be empty")
        
        if not target_language or not target_language.strip():
            raise HTTPException(status_code=400, detail="target_language is required")
        
        # Clean the message text
        message_text = message_text.strip()
        
        logger.info(f"Translation request: {len(message_text)} characters to {target_language}")
        
        # Ensure environment variables are loaded
        load_dotenv(dotenv_path=env_path, override=True)
        
        # Initialize LLM client
        llm_client = LLMClient()
        
        # Check if LLM is available
        if not llm_client.groq_api_key and not llm_client.gemini_api_key:
            raise HTTPException(
                status_code=503, 
                detail="Translation service unavailable. No LLM API key configured."
            )
        
        # Translate the text
        translated_text = llm_client.translate_text(message_text, target_language)
        
        # Validate translation result
        if not translated_text or not translated_text.strip():
            raise HTTPException(
                status_code=500,
                detail="Translation returned empty result. Please try again."
            )
        
        logger.info(f"Translation successful: {len(translated_text)} characters in {target_language}")
        
        return {
            "status": "success",
            "translated_text": translated_text.strip(),
            "original_language": "English",
            "target_language": target_language,
            "original_length": len(message_text),
            "translated_length": len(translated_text)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Translation error: {str(e)}")
        import traceback
        logger.error(f"Traceback: {traceback.format_exc()}")
        raise HTTPException(
            status_code=500, 
            detail=f"Translation failed: {str(e)}. Please check backend logs for details."
        )

@app.post("/calculate-max-loan")
def calculate_maximum_loan(payload: dict = Body(...)):
    """
    Calculate maximum loan amount with LLM-powered insights
    
    Request body:
    {
        "monthly_income": 85000,
        "existing_emis": 15000,
        "loan_type": "personal",
        "tenure_months": 60,
        "employment_type": "salaried",  # optional
        "credit_score": 750  # optional
    }
    
    Returns calculation results with LLM insights
    """
    try:
        # Validate required fields
        monthly_income = payload.get('monthly_income')
        print("montly income",monthly_income)
        existing_emis = payload.get('existing_emis', 0)
        print("existing emis",existing_emis)
        loan_type = payload.get('loan_type', 'personal')
        print("loan type",loan_type)
        tenure_months = payload.get('tenure_months')
        print("tenure months",tenure_months)
        employment_type = payload.get('employment_type', 'salaried')
        print("employment type",employment_type)
        credit_score = payload.get('credit_score')
        print("credit score",credit_score)
        if not monthly_income:
            raise HTTPException(status_code=400, detail="monthly_income is required")
        
        if monthly_income <= 0:
            raise HTTPException(status_code=400, detail="monthly_income must be positive")
        
        if existing_emis < 0:
            raise HTTPException(status_code=400, detail="existing_emis cannot be negative")
        
        if existing_emis >= monthly_income:
            raise HTTPException(status_code=400, detail="existing_emis cannot exceed monthly_income")
        
        # Initialize calculator
        calculator = LoanCalculator()
        
        # Calculate maximum loan
        calculation_result = calculator.calculate_max_loan(
            monthly_income=monthly_income,
            existing_emis=existing_emis,
            loan_type=loan_type,
            tenure_months=tenure_months,
            employment_type=employment_type,
            credit_score=credit_score
        )
        
        # Prepare user profile for LLM insights
        user_profile = {
            'monthly_income': monthly_income,
            'existing_emis': existing_emis,
            'loan_type': loan_type,
            'employment_type': employment_type,
            'credit_score': credit_score
        }
        
        # Get LLM insights
        llm_insights = calculator.get_llm_insights(calculation_result, user_profile)
        
        # Combine results
        response = {
            **calculation_result,
            'llm_insights': llm_insights
        }
        
        logger.info(f"Loan calculation completed: Max amount Rs.{calculation_result['max_loan_amount']:,.0f}")
        
        return response
        
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Loan calculation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Calculation failed: {str(e)}")

@app.get("/applications/{app_id}/download-approval-pdf")
def download_approval_pdf(app_id: int, db: Session = Depends(get_db)):
    """
    Generate and download loan approval PDF certificate
    """
    from reportlab.lib.pagesizes import letter, A4
    from reportlab.lib import colors
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
    from io import BytesIO
    from datetime import datetime
    
    # Get application
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Check if application is approved
    if app.status not in ['approved', 'counter_offer_accepted']:
        raise HTTPException(status_code=403, detail="PDF download only available for approved applications")
    
    # Create PDF in memory
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    # Container for PDF elements
    elements = []
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#667eea'),
        spaceAfter=30,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    subtitle_style = ParagraphStyle(
        'CustomSubtitle',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=colors.HexColor('#764ba2'),
        spaceAfter=20,
        alignment=TA_CENTER
    )
    
    # Header
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph("LOAN APPROVAL CERTIFICATE", title_style))
    elements.append(Paragraph("Loan Underwriting System", subtitle_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Application Details
    approved_amount = app.final_approved_amount or app.loan_amount
    interest_rate = 9 if app.loan_type == 'home' else 11 if app.loan_type == 'auto' else 14
    
    data = [
        ['APPLICATION DETAILS', ''],
        ['Application ID:', str(app.id)],
        ['Application Date:', app.created_at.strftime('%B %d, %Y') if app.created_at else 'N/A'],
        ['Approval Date:', datetime.now().strftime('%B %d, %Y')],
        ['Status:', 'APPROVED'],
        ['CUSTOMER INFORMATION', ''],
        ['Name:', app.name],
        ['Email:', app.email],
        ['LOAN DETAILS', ''],
        ['Loan Type:', f"{app.loan_type.title()} Loan"],
        ['Approved Amount:', f"Rs. {approved_amount:,.2f}"],
        ['Interest Rate:', f"{interest_rate}% per annum"],
    ]
    
    # Create table
    table = Table(data, colWidths=[2.5*inch, 4*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#e8eaf6')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#667eea')),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 13),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
        ('TOPPADDING', (0, 0), (-1, 0), 10),
        ('BACKGROUND', (0, 5), (-1, 5), colors.HexColor('#e8eaf6')),
        ('TEXTCOLOR', (0, 5), (-1, 5), colors.HexColor('#667eea')),
        ('BACKGROUND', (0, 8), (-1, 8), colors.HexColor('#e8eaf6')),
        ('TEXTCOLOR', (0, 8), (-1, 8), colors.HexColor('#667eea')),
        ('FONTNAME', (0, 5), (-1, 5), 'Helvetica-Bold'),
        ('FONTNAME', (0, 8), (-1, 8), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 5), (-1, 5), 13),
        ('FONTSIZE', (0, 8), (-1, 8), 13),
        ('GRID', (0, 0), (-1, -1), 1, colors.lightgrey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#fafafa')]),
        ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 1), (-1, -1), 11),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.black),
        ('TOPPADDING', (0, 1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 1), (-1, -1), 8),
    ]))
    
    elements.append(table)
    elements.append(Spacer(1, 0.5*inch))
    
    # Terms & Conditions
    terms_style = ParagraphStyle(
        'Terms',
        parent=styles['Normal'],
        fontSize=9,
        textColor=colors.grey,
        alignment=TA_LEFT
    )
    
    elements.append(Paragraph("<b>TERMS & CONDITIONS:</b>", styles['Heading3']))
    elements.append(Spacer(1, 0.1*inch))
    elements.append(Paragraph("• This approval is subject to final verification of all submitted documents.", terms_style))
    elements.append(Paragraph("• The loan amount and terms are as specified above and may not be modified.", terms_style))
    elements.append(Paragraph("• Disbursement will be processed within 5-7 business days after document verification.", terms_style))
    elements.append(Paragraph("• This certificate is valid for 30 days from the date of approval.", terms_style))
    elements.append(Spacer(1, 0.5*inch))
    
    # Footer
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#667eea'),
        alignment=TA_CENTER
    )
    
    elements.append(Spacer(1, 0.3*inch))
    elements.append(Paragraph("_" * 40, footer_style))
    elements.append(Spacer(1, 0.1*inch))
    elements.append(Paragraph("<b>Authorized Signature</b>", footer_style))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(Paragraph(f"Generated on: {datetime.now().strftime('%B %d, %Y at %I:%M %p')}", terms_style))
    elements.append(Paragraph("For support: loans@loanportal.com | Phone: +91-1800-XXX-XXXX", terms_style))
    
    # Build PDF
    doc.build(elements)
    
    # Get PDF from buffer
    buffer.seek(0)
    
    logger.info(f"Generated approval PDF for application {app_id}")
    
    # Return PDF as response
    from fastapi.responses import StreamingResponse
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=Loan_Approval_{app_id}.pdf"
        }
    )
