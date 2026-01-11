# app/schemas.py
from pydantic import BaseModel
from typing import Optional, List, Any

class CreateApplicationRequest(BaseModel):
    name: str
    email: str
    loan_type: str
    loan_amount: Optional[float] = None
    reason: Optional[str] = None

class CreateApplicationResponse(BaseModel):
    application_id: int  # Change to int

class UploadResponse(BaseModel):
    doc_id: str
    status: str

class DocumentOut(BaseModel):
    doc_id: str
    filename: str
    extracted_json: Optional[Any] = None
    confidence: Optional[float] = None
    preview_url: Optional[str] = None
    thumbnail_url: Optional[str] = None

class EmailOut(BaseModel):
    id: int
    email_type: str
    subject: Optional[str] = None
    content: str
    sent_at: Optional[str] = None

class ApplicationOut(BaseModel):
    application_id: int  # Change to int
    name: str
    email: str
    loan_type: str
    loan_amount: Optional[float] = None
    reason: Optional[str] = None
    status: str
    customer_response_reason: Optional[str] = None
    ai_counter_offer_amount: Optional[float] = None
    ai_counter_offer_emi: Optional[float] = None
    ai_counter_offer_reason: Optional[str] = None
    documents: List[DocumentOut] = []
    emails: List[EmailOut] = []
