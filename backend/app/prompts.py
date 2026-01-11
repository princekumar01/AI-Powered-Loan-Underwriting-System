# app/prompts.py
"""
Prompt templates for document extraction (JSON-only).
We provide few-shot examples for PAN, Aadhaar, Bank Statement, Property Document, and Vehicle Quotation.
The worker will use these templates to ask the model to return strict JSON.
"""

import json

# Schemas we expect the model to return
PAN_SCHEMA = {
    "doc_type": "PAN",
    "name": None,
    "pan_number": None,
    "father_name": None,
    "dob": None,
    "confidence": 0.0
}

AADHAAR_SCHEMA = {
    "doc_type": "AADHAAR",
    "name": None,
    "aadhaar_number": None,
    "address": None,
    "dob": None,
    "confidence": 0.0
}

BANK_SCHEMA = {
    "doc_type": "BANK_STATEMENT",
    "account_holder": None,
    "account_number": None,
    "account_number_masked": None,
    "bank_name": None,
    "branch": None,
    "ifsc_code": None,
    "micr_code": None,
    "cif_number": None,
    "customer_id": None,
    "account_type": None,
    "address": None,
    "phone": None,
    "email": None,
    "statement_period_from": None,
    "statement_period_to": None,
    "transactions_sample": [],
    "opening_balance": None,
    "closing_balance": None,
    "monthly_income_estimate": None,
    "confidence": 0.0
}

PROPERTY_DOCUMENT_SCHEMA = {
    "doc_type": "PROPERTY_DOCUMENT",
    "survey_number": None,
    "property_location": None,
    "property_type": None,
    "seller": None,
    "buyer": None,
    "property_rate": None,
    "confidence": 0.0
}

VEHICLE_QUOTATION_SCHEMA = {
    "doc_type": "VEHICLE_QUOTATION",
    "Dealer": None,
    "Vehicle": None,
    "On-road Price": None,
    "Quotation Date": None,
    "Quotation Holder": None,
    "confidence": 0.0
}

# Few-shot examples (short). Expand these later with more variations.
PAN_EXAMPLES = [
    {
        "input": "Name: RAJESH KUMAR\nFather's Name: SUNIL KUMAR\nPermanent Account Number: ABCDE1234F\nDate of Birth: 12/05/1985",
        "output": {"doc_type":"PAN","name":"RAJESH KUMAR","pan_number":"ABCDE1234F","father_name":"SUNIL KUMAR","dob":"1985-05-12","confidence":0.98}
    },
    {
        "input": "INCOME TAX DEPARTMENT\nName: PRIYA SHARMA\nFather's Name: RAJ SHARMA\nPAN: PQRSZ1234L\nDOB: 23-11-1990",
        "output": {"doc_type":"PAN","name":"PRIYA SHARMA","pan_number":"PQRSZ1234L","father_name":"RAJ SHARMA","dob":"1990-11-23","confidence":0.99}
    }
]

AADHAAR_EXAMPLES = [
    {
        "input": "GOVT OF INDIA\nName: SUNITA DEVI\nDOB: 1992-04-10\nAadhaar No.: 1234 5678 9012\nAddress: 12 MG Road, Pune",
        "output": {"doc_type":"AADHAAR","name":"SUNITA DEVI","aadhaar_number":"123456789012","address":"12 MG Road, Pune","dob":"1992-04-10","confidence":0.98}
    }
]

BANK_EXAMPLES = [
    {
        "input": "State Bank of India\nAccount Statement\nAccount Holder: Rahul Verma\nAddress: 123 MG Road, Mumbai 400001\nPhone: 9876543210\nEmail: rahul@email.com\nAccount Number: 30123456789\nAccount Type: Savings Account\nBranch: Mumbai Main Branch\nIFSC: SBIN0001234\nCIF: 90234567\nCustomer ID: CU123456\nMICR: 400002099\nStatement Period: January 2024 – February 2024\nOpening Balance: 50000\nTransaction: 2024-01-05 Salary Credit +50000 Balance 100000\nClosing Balance: 100000",
        "output": {
            "doc_type": "BANK_STATEMENT",
            "account_holder": "Rahul Verma",
            "account_number": "30123456789",
            "account_number_masked": "XXXX6789",
            "bank_name": "State Bank of India",
            "branch": "Mumbai Main Branch",
            "ifsc_code": "SBIN0001234",
            "micr_code": "400002099",
            "cif_number": "90234567",
            "customer_id": "CU123456",
            "account_type": "Savings Account",
            "address": "123 MG Road, Mumbai 400001",
            "phone": "9876543210",
            "email": "rahul@email.com",
            "statement_period_from": "2024-01-01",
            "statement_period_to": "2024-02-28",
            "transactions_sample": [
                {
                    "date": "2024-01-05",
                    "description": "Salary Credit",
                    "amount": "+50000",
                    "balance": "100000"
                }
            ],
            "opening_balance": 50000,
            "closing_balance": 100000,
            "monthly_income_estimate": 50000,
            "confidence": 0.95
        }
    },
    {
        "input": "SBI Bank Statement\nCustomer Name: Sakshi\nAccount No: XXXX-XXX6-789\nBranch: Bengaluru Main Branch\nIFSC Code: SBIN0040123\nStatement Period: June 1, 2024 to November 30, 2024\nBank Address: 1234 Main Street, Kochhi, Bengaluru 560001\nMonthly Income: 85000",
        "output": {
            "doc_type": "BANK_STATEMENT",
            "account_holder": "Sakshi",
            "account_number": "XXXX-XXX6-789",
            "account_number_masked": "XXXX-XXX6-789",
            "bank_name": "SBI",
            "branch": "Bengaluru Main Branch",
            "ifsc_code": "SBIN0040123",
            "micr_code": None,
            "cif_number": None,
            "customer_id": None,
            "account_type": None,
            "address": "1234 Main Street, Kochhi, Bengaluru 560001",
            "phone": None,
            "email": None,
            "statement_period_from": "2024-06-01",
            "statement_period_to": "2024-11-30",
            "transactions_sample": [],
            "opening_balance": None,
            "closing_balance": None,
            "monthly_income_estimate": 85000,
            "confidence": 0.90
        }
    }
]

PROPERTY_DOCUMENT_EXAMPLES = [
    {
        "input": "Sale deed\nSurvey Number: 1234\nProperty Location: Kochi\nProperty Type: Residential\nSeller: John Doe\nBuyer: Jane Smith\nProperty Value: 8500000 INR",
        "output": {
            "doc_type": "PROPERTY_DOCUMENT",
            "survey_number": "1234",
            "property_location": "Kochi",
            "property_type": "Residential",
            "seller": "John Doe",
            "buyer": "Jane Smith",
            "property_rate": 8500000,
            "confidence": 0.96
        }
    }
]

VEHICLE_QUOTATION_EXAMPLES = [
    {
        "input": "Vehicle Quotation from Speedy Motors Pvt Ltd\nVehicle: XYZ Sedan 2025 Model\nOn-road Price: INR 950000\nQuotation Date: 2025-08-15\nQuotation Holder: Sakshi",
        "output": {
            "doc_type": "VEHICLE_QUOTATION",
            "Dealer": "Speedy Motors Pvt Ltd",
            "Vehicle": "XYZ Sedan 2025 Model",
            "On-road Price": "INR 950000",
            "Quotation Date": "2025-08-15",
            "Quotation Holder": "Sakshi",
            "confidence": 0.97
        }
    }
]

def build_prompt_for_schema(extracted_text: str, schema_name: str = "PAN") -> str:
    """
    Build a strict JSON-only prompt for the LLM. schema_name: "PAN"|"AADHAAR"|"BANK"|"PROPERTY_DOCUMENT"|"VEHICLE_QUOTATION"
    """
    schema_map = {
        "PAN": PAN_SCHEMA,
        "AADHAAR": AADHAAR_SCHEMA,
        "BANK": BANK_SCHEMA,
        "PROPERTY_DOCUMENT": PROPERTY_DOCUMENT_SCHEMA,
        "VEHICLE_QUOTATION": VEHICLE_QUOTATION_SCHEMA,
    }

    examples_map = {
        "PAN": PAN_EXAMPLES,
        "AADHAAR": AADHAAR_EXAMPLES,
        "BANK": BANK_EXAMPLES,
        "PROPERTY_DOCUMENT": PROPERTY_DOCUMENT_EXAMPLES,
        "VEHICLE_QUOTATION": VEHICLE_QUOTATION_EXAMPLES,
    }

    schema = schema_map.get(schema_name, PAN_SCHEMA)
    examples = examples_map.get(schema_name, PAN_EXAMPLES)

    few_shot = ""
    for ex in examples:
        few_shot += "EXAMPLE INPUT:\n" + ex["input"] + "\n\nEXAMPLE OUTPUT:\n" + json.dumps(ex["output"], ensure_ascii=False) + "\n\n"

    prompt = f"""
You are a document parser. INPUT: raw text extracted from a digital (selectable-text) PDF.
OUTPUT: Return a single JSON object exactly matching this schema:
{json.dumps(schema, ensure_ascii=False)}

Rules:
1) RETURN JSON ONLY, nothing outside the JSON.
2) If a field is not present, return null.
3) Dates must be ISO format YYYY-MM-DD where possible.
4) Provide per-field confidence between 0.0 and 1.0. Top-level "confidence" must be average of field confidences.
5) Do not hallucinate.

{few_shot}

INPUT DOCUMENT:
<<<BEGIN>>>
{extracted_text}
<<<END>>>
"""
    return prompt


def get_extraction_prompt(doc_type: str, text: str) -> str:
    """
    Generate extraction prompt based on document type.
    Maps document types to appropriate schemas.
    """
    # Map document types to schema names
    type_mapping = {
        "identity_proof": "PAN",
        "bank_statement": "BANK",
        "income_proof": "BANK",
        "salary_slip": "BANK",
        "payslip": "BANK",
        "bank": "BANK",
        "it_returns": "BANK",     # IT returns contain bank details
        "tax_returns": "BANK",    # Tax returns contain bank details
        "address_proof": "AADHAAR",
        "property_document": "PROPERTY_DOCUMENT",
        "vehicle_quotation": "VEHICLE_QUOTATION",
        "vehicle quotation": "VEHICLE_QUOTATION",
        "auto_loan": "VEHICLE_QUOTATION",
        "vehicle": "VEHICLE_QUOTATION",
        "unknown": "PAN"
    }
    
    # Normalize doc_type to lower case for case insensitive matching
    doc_type_lower = doc_type.lower().strip() if doc_type else "unknown"
    schema_name = type_mapping.get(doc_type_lower, "PAN")
    
    # For unknown or generic documents, use a more flexible prompt
    if doc_type_lower == "unknown" or doc_type_lower not in type_mapping:
        return f"""
You are a document extraction assistant. Extract all relevant information from the following document text.

Return a JSON object with the following structure:
{{
    "document_type": "detected type",
    "extracted_fields": {{}},
    "confidence": 0.0-1.0
}}

Extract any identifiable information such as:
- Names
- Dates
- Numbers (account numbers, IDs, amounts)
- Addresses
- Any other relevant information

Document Text:
{text}

Return ONLY valid JSON, no additional text.
"""
    
    return build_prompt_for_schema(text, schema_name)
