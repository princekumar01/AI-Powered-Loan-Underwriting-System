# app/models.py
from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey
from sqlalchemy.sql import func
from .db import Base

class Application(Base):
    __tablename__ = "applications"
    id = Column(Integer, primary_key=True, index=True)
    # Removed application_id string field
    name = Column(String)
    email = Column(String)
    loan_type = Column(String)
    loan_amount = Column(Float, nullable=True)
    reason = Column(Text, nullable=True)
    status = Column(String, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # AI Counter-offer fields
    sample_monthly_income = Column(Float, nullable=True)
    sample_existing_emis = Column(Float, nullable=True)
    ai_counter_offer_amount = Column(Float, nullable=True)
    ai_counter_offer_emi = Column(Float, nullable=True)
    ai_counter_offer_reason = Column(Text, nullable=True)
    ai_counter_offer_confidence = Column(Float, nullable=True)
    counter_offer_status = Column(String, nullable=True)  # 'pending', 'accepted', 'rejected', 'not_applicable'
    final_approved_amount = Column(Float, nullable=True)
    customer_response_reason = Column(Text, nullable=True)

class Document(Base):
    __tablename__ = "documents"
    id = Column(Integer, primary_key=True, index=True)
    doc_id = Column(String, unique=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id"), index=True)
    filename = Column(String)
    filepath = Column(String)
    doc_type = Column(String, nullable=True)
    extracted_json = Column(Text, nullable=True)
    confidence = Column(Float, nullable=True)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

class Email(Base):
    __tablename__ = "emails"
    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id"), index=True)
    email_type = Column(String)  # 'customer', 'internal', 'counter_offer'
    subject = Column(String, nullable=True)
    content = Column(Text)
    sent_at = Column(DateTime(timezone=True), server_default=func.now())
