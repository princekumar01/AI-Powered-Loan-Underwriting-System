"""
Document Consistency Validator
Validates that information across multiple documents is consistent.
Uses LLM for intelligent field comparison and fuzzy matching.
"""

import json
import logging
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
from .llm_client import LLMClient

logger = logging.getLogger(__name__)


class DocumentValidator:
    """
    Validates consistency of information across multiple documents.
    """
    
    def __init__(self):
        self.llm_client = LLMClient()
        
    def validate_application_documents(self, applicant_name: str, documents: List[Dict], loan_type: str = None, loan_amount: float = None) -> Dict[str, Any]:
        """
        Validate consistency across all documents for an application.
        
        Args:
            applicant_name: Name provided by applicant in the application form
            documents: List of document dictionaries with extracted_json data
            loan_type: Type of loan (personal, home, auto)
            loan_amount: Requested loan amount
            
        Returns:
            Validation report with status, mismatches, and recommendations
        """
        if not documents:
            return {
                "status": "no_documents",
                "message": "No documents to validate",
                "mismatches": [],
                "overall_status": "warning"
            }
        
        # Extract all relevant fields from documents
        extracted_fields = self._extract_fields_from_documents(documents)
        
        # Perform validation checks
        mismatches = []
        
        # 1. Validate names across documents
        name_mismatches = self._validate_names(applicant_name, extracted_fields)
        mismatches.extend(name_mismatches)
        
        # 2. Validate addresses across documents
        address_mismatches = self._validate_addresses(extracted_fields)
        mismatches.extend(address_mismatches)
        
        # 3. Validate dates of birth across documents
        dob_mismatches = self._validate_dates_of_birth(extracted_fields)
        mismatches.extend(dob_mismatches)
        
        # 4. Validate account holder vs applicant name
        account_holder_mismatches = self._validate_account_holder(applicant_name, extracted_fields)
        mismatches.extend(account_holder_mismatches)
        
        # 5. NEW: Validate document validity/expiry
        validity_mismatches = self._validate_document_validity(extracted_fields)
        mismatches.extend(validity_mismatches)
        
        # 6. NEW: Validate age eligibility
        age_mismatches = self._validate_age_eligibility(extracted_fields, loan_type)
        mismatches.extend(age_mismatches)
        
        # 7. NEW: Validate loan amount vs income ratio
        income_mismatches = self._validate_income_ratio(extracted_fields, loan_amount, loan_type)
        mismatches.extend(income_mismatches)
        
        # 8. NEW: Validate bank statement recency
        statement_mismatches = self._validate_statement_recency(extracted_fields)
        mismatches.extend(statement_mismatches)
        
        # 9. NEW: Validate required financial data availability
        financial_data_mismatches = self._validate_required_financial_data(extracted_fields, loan_type)
        mismatches.extend(financial_data_mismatches)
        
        # Determine overall status
        overall_status = self._determine_overall_status(mismatches)
        
        return {
            "status": "validated",
            "overall_status": overall_status,
            "total_documents": len(documents),
            "mismatches": mismatches,
            "mismatch_count": len(mismatches),
            "critical_count": len([m for m in mismatches if m["severity"] == "critical"]),
            "warning_count": len([m for m in mismatches if m["severity"] == "warning"]),
            "message": self._generate_summary_message(overall_status, mismatches)
        }
    
    def _extract_fields_from_documents(self, documents: List[Dict]) -> Dict[str, List[Dict]]:
        """
        Extract relevant fields from all documents.
        Returns a dictionary organized by field type.
        """
        fields = {
            "names": [],
            "addresses": [],
            "dobs": [],
            "account_holders": [],
            "all_data": []
        }
        
        for doc in documents:
            extracted_json = doc.get("extracted_json")
            if not extracted_json:
                continue
            
            # Store document reference with type
            doc_type = doc.get("doc_type", "unknown")
            doc_type_display = self._get_document_type_display(doc_type)
            
            doc_ref = {
                "filename": doc.get("filename", "Unknown"),
                "doc_id": doc.get("doc_id", "Unknown"),
                "doc_type": doc_type,
                "doc_type_display": doc_type_display
            }
            
            # Extract name
            name = extracted_json.get("name")
            if name:
                fields["names"].append({
                    "value": name,
                    "source": doc_ref
                })
            
            # Extract address
            address = extracted_json.get("address")
            if address:
                fields["addresses"].append({
                    "value": address,
                    "source": doc_ref
                })
            
            # Extract date of birth
            dob = extracted_json.get("dob")
            if dob:
                fields["dobs"].append({
                    "value": dob,
                    "source": doc_ref
                })
            
            # Extract account holder (from bank statements)
            account_holder = extracted_json.get("account_holder")
            if account_holder:
                fields["account_holders"].append({
                    "value": account_holder,
                    "source": doc_ref
                })
            
            # Store all data for reference
            fields["all_data"].append({
                "data": extracted_json,
                "source": doc_ref
            })
        
        return fields
    
    def _validate_names(self, applicant_name: str, fields: Dict) -> List[Dict]:
        """
        Validate that names across documents match the applicant name.
        Uses LLM for intelligent comparison.
        """
        mismatches = []
        names = fields.get("names", [])
        
        if not names:
            return mismatches
        
        # Compare each document name with applicant name
        for name_entry in names:
            doc_name = name_entry["value"]
            source = name_entry["source"]
            
            # Use LLM to compare names intelligently
            match_result = self._compare_names_with_llm(applicant_name, doc_name)
            
            if not match_result["is_match"]:
                severity = "critical" if match_result["confidence"] < 0.3 else "warning"
                mismatches.append({
                    "field": "name",
                    "severity": severity,
                    "applicant_value": applicant_name,
                    "document_value": doc_name,
                    "document_source": source.get("doc_type_display", "Document"),
                    "reason": match_result["reason"],
                    "confidence": match_result["confidence"]
                })
        
        return mismatches
    
    def _validate_addresses(self, fields: Dict) -> List[Dict]:
        """
        Validate that addresses across documents are consistent.
        """
        mismatches = []
        addresses = fields.get("addresses", [])
        
        if len(addresses) < 2:
            return mismatches
        
        # Compare each pair of addresses
        for i in range(len(addresses)):
            for j in range(i + 1, len(addresses)):
                addr1 = addresses[i]
                addr2 = addresses[j]
                
                # Use LLM to compare addresses
                match_result = self._compare_addresses_with_llm(addr1["value"], addr2["value"])
                
                if not match_result["is_match"]:
                    severity = "warning" if match_result["confidence"] > 0.5 else "critical"
                    mismatches.append({
                        "field": "address",
                        "severity": severity,
                        "document1_value": addr1["value"],
                        "document1_source": addr1["source"].get("doc_type_display", "Document"),
                        "document2_value": addr2["value"],
                        "document2_source": addr2["source"].get("doc_type_display", "Document"),
                        "reason": match_result["reason"],
                        "confidence": match_result["confidence"]
                    })
        
        return mismatches
    
    def _validate_dates_of_birth(self, fields: Dict) -> List[Dict]:
        """
        Validate that dates of birth across documents match exactly.
        """
        mismatches = []
        dobs = fields.get("dobs", [])
        
        if len(dobs) < 2:
            return mismatches
        
        # Normalize and compare DOBs
        normalized_dobs = []
        for dob_entry in dobs:
            normalized = self._normalize_date(dob_entry["value"])
            normalized_dobs.append({
                "normalized": normalized,
                "original": dob_entry["value"],
                "source": dob_entry["source"]
            })
        
        # Compare each pair
        for i in range(len(normalized_dobs)):
            for j in range(i + 1, len(normalized_dobs)):
                dob1 = normalized_dobs[i]
                dob2 = normalized_dobs[j]
                
                if dob1["normalized"] != dob2["normalized"]:
                    mismatches.append({
                        "field": "date_of_birth",
                        "severity": "critical",
                        "document1_value": dob1["original"],
                        "document1_source": dob1["source"].get("doc_type_display", "Document"),
                        "document2_value": dob2["original"],
                        "document2_source": dob2["source"].get("doc_type_display", "Document"),
                        "reason": "Date of birth does not match across documents",
                        "confidence": 1.0
                    })
        
        return mismatches
    
    def _validate_account_holder(self, applicant_name: str, fields: Dict) -> List[Dict]:
        """
        Validate that account holder name matches applicant name.
        """
        mismatches = []
        account_holders = fields.get("account_holders", [])
        
        for holder_entry in account_holders:
            holder_name = holder_entry["value"]
            source = holder_entry["source"]
            
            # Use LLM to compare names
            match_result = self._compare_names_with_llm(applicant_name, holder_name)
            
            if not match_result["is_match"]:
                severity = "critical" if match_result["confidence"] < 0.3 else "warning"
                mismatches.append({
                    "field": "account_holder",
                    "severity": severity,
                    "applicant_value": applicant_name,
                    "document_value": holder_name,
                    "document_source": source.get("doc_type_display", "Bank Statement"),
                    "reason": f"Account holder name does not match applicant name. {match_result['reason']}",
                    "confidence": match_result["confidence"]
                })
        
        return mismatches
    
    def _compare_names_with_llm(self, name1: str, name2: str) -> Dict[str, Any]:
        """
        Use LLM to intelligently compare two names.
        Handles abbreviations, formatting differences, etc.
        """
        prompt = f"""
Compare these two names and determine if they refer to the same person.
Consider abbreviations, middle names, formatting differences, and common variations.

Name 1: {name1}
Name 2: {name2}

Return a JSON object with:
{{
    "is_match": true/false,
    "confidence": 0.0-1.0 (how confident you are in your determination),
    "reason": "brief explanation of why they match or don't match"
}}

IMPORTANT: 
- If names are COMPLETELY DIFFERENT (different people), return confidence close to 0.0-0.2
- If names are SIMILAR/ABBREVIATED (same person), return confidence 0.7-1.0
- The confidence represents how likely they are the SAME person
- ALWAYS start the reason with a capital letter and use proper sentence capitalization

Examples:
- "Rajesh Kumar" and "R. Kumar" -> is_match: true, confidence: 0.8, reason: "Likely same person with abbreviated first name"
- "Rajesh Kumar" and "RAJESH KUMAR" -> is_match: true, confidence: 1.0, reason: "Exact match with different case"
- "Rajesh Kumar" and "Suresh Kumar" -> is_match: false, confidence: 0.1, reason: "Completely different first names"
- "Pritha" and "Sakshi" -> is_match: false, confidence: 0.05, reason: "Completely different names with no common parts"
- "John Smith" and "J. Smith" -> is_match: true, confidence: 0.7, reason: "Likely same person with abbreviated first name"

Return ONLY the JSON object, no additional text.
"""
        
        try:
            response = self.llm_client.extract_structured_data(prompt)
            
            # Parse response
            if isinstance(response, dict):
                is_match = response.get("is_match", False)
                llm_confidence = response.get("confidence", 0.5)
                reason = response.get("reason", "Unable to determine match")
                
                # CRITICAL FIX: If LLM says no match, invert confidence if it's high
                # The confidence should represent "how likely they are the SAME person"
                # If is_match=false and confidence is high (e.g., 0.9), it means
                # "I'm 90% confident they DON'T match" -> convert to 0.1 (10% chance same person)
                if not is_match and llm_confidence > 0.5:
                    # Invert: high confidence they're different = low confidence they're same
                    adjusted_confidence = 1.0 - llm_confidence
                    logger.info(f"Name mismatch detected. LLM confidence: {llm_confidence}, adjusted to: {adjusted_confidence}")
                    return {
                        "is_match": False,
                        "confidence": adjusted_confidence,
                        "reason": reason
                    }
                
                return {
                    "is_match": is_match,
                    "confidence": llm_confidence,
                    "reason": reason
                }
            else:
                # Fallback to simple comparison
                return self._simple_name_comparison(name1, name2)
        except Exception as e:
            logger.error(f"LLM name comparison failed: {str(e)}")
            return self._simple_name_comparison(name1, name2)
    
    def _compare_addresses_with_llm(self, addr1: str, addr2: str) -> Dict[str, Any]:
        """
        Use LLM to intelligently compare two addresses.
        """
        prompt = f"""
Compare these two addresses and determine if they refer to the same location.
Consider formatting differences, abbreviations, and minor variations.

Address 1: {addr1}
Address 2: {addr2}

Return a JSON object with:
{{
    "is_match": true/false,
    "confidence": 0.0-1.0,
    "reason": "brief explanation"
}}

Examples:
- "123 MG Road, Mumbai" and "123, M.G. Road, Mumbai" -> is_match: true, confidence: 0.95
- "Flat 5, Building A" and "Building A, Flat 5" -> is_match: true, confidence: 0.9
- "123 MG Road, Mumbai" and "456 Park Street, Delhi" -> is_match: false, confidence: 1.0

Return ONLY the JSON object.
"""
        
        try:
            response = self.llm_client.extract_structured_data(prompt)
            
            if isinstance(response, dict):
                return {
                    "is_match": response.get("is_match", False),
                    "confidence": response.get("confidence", 0.5),
                    "reason": response.get("reason", "Unable to determine match")
                }
            else:
                return self._simple_address_comparison(addr1, addr2)
        except Exception as e:
            logger.error(f"LLM address comparison failed: {str(e)}")
            return self._simple_address_comparison(addr1, addr2)
    
    def _simple_name_comparison(self, name1: str, name2: str) -> Dict[str, Any]:
        """
        Fallback simple name comparison without LLM.
        """
        # Normalize names
        n1 = name1.upper().strip().replace(".", "").replace(",", "")
        n2 = name2.upper().strip().replace(".", "").replace(",", "")
        
        # Exact match
        if n1 == n2:
            return {
                "is_match": True,
                "confidence": 1.0,
                "reason": "Names match exactly (case-insensitive)"
            }
        
        # Check if one is contained in the other (abbreviation)
        if n1 in n2 or n2 in n1:
            return {
                "is_match": True,
                "confidence": 0.7,
                "reason": "One name appears to be an abbreviation of the other"
            }
        
        # Check word overlap
        words1 = set(n1.split())
        words2 = set(n2.split())
        overlap = len(words1.intersection(words2))
        
        if overlap > 0:
            confidence = overlap / max(len(words1), len(words2))
            if confidence > 0.5:
                return {
                    "is_match": True,
                    "confidence": confidence,
                    "reason": f"Names share {overlap} common word(s)"
                }
        
        return {
            "is_match": False,
            "confidence": 0.1,
            "reason": "Completely different names"
        }
    
    def _simple_address_comparison(self, addr1: str, addr2: str) -> Dict[str, Any]:
        """
        Fallback simple address comparison without LLM.
        """
        # Normalize addresses
        a1 = addr1.upper().strip().replace(".", "").replace(",", "")
        a2 = addr2.upper().strip().replace(".", "").replace(",", "")
        
        # Exact match
        if a1 == a2:
            return {
                "is_match": True,
                "confidence": 1.0,
                "reason": "Addresses match exactly"
            }
        
        # Check word overlap
        words1 = set(a1.split())
        words2 = set(a2.split())
        overlap = len(words1.intersection(words2))
        
        if overlap > 0:
            confidence = overlap / max(len(words1), len(words2))
            if confidence > 0.6:
                return {
                    "is_match": True,
                    "confidence": confidence,
                    "reason": f"Addresses share {overlap} common word(s)"
                }
        
        return {
            "is_match": False,
            "confidence": 0.7,
            "reason": "Addresses appear to be different"
        }
    
    def _normalize_date(self, date_str: str) -> str:
        """
        Normalize date to YYYY-MM-DD format for comparison.
        """
        if not date_str:
            return ""
        
        # Try to parse common date formats
        from datetime import datetime
        
        formats = [
            "%Y-%m-%d",
            "%d-%m-%Y",
            "%d/%m/%Y",
            "%Y/%m/%d",
            "%d.%m.%Y",
            "%Y.%m.%d"
        ]
        
        for fmt in formats:
            try:
                dt = datetime.strptime(date_str.strip(), fmt)
                return dt.strftime("%Y-%m-%d")
            except:
                continue
        
        # Return original if parsing fails
        return date_str.strip()
    
    def _get_document_type_display(self, doc_type: str) -> str:
        """
        Convert document type code to user-friendly display name.
        """
        type_mapping = {
            "identity_proof": "ID Proof",
            "bank_statement": "Bank Statement",
            "income_proof": "Income Proof",
            "address_proof": "Address Proof",
            "property_document": "Property Document",
            "vehicle_quotation": "Vehicle Quotation",
            "unknown": "Document"
        }
        return type_mapping.get(doc_type.lower(), "Document")
    
    def _determine_overall_status(self, mismatches: List[Dict]) -> str:
        """
        Determine overall validation status based on mismatches.
        """
        if not mismatches:
            return "pass"
        
        critical_count = len([m for m in mismatches if m["severity"] == "critical"])
        
        if critical_count > 0:
            return "critical"
        else:
            return "warning"
    
    def _validate_document_validity(self, fields: Dict) -> List[Dict]:
        """
        Validate document validity and expiry dates.
        """
        mismatches = []
        current_date = datetime.now()
        
        # Check for document issue/expiry dates in extracted data
        for data_entry in fields.get("all_data", []):
            data = data_entry["data"]
            source = data_entry["source"]
            
            # Check for expiry dates
            expiry_fields = ["expiry_date", "valid_until", "expires_on", "validity"]
            for field in expiry_fields:
                if field in data and data[field]:
                    try:
                        expiry_date = self._parse_date(data[field])
                        if expiry_date and expiry_date < current_date:
                            mismatches.append({
                                "field": "document_validity",
                                "severity": "critical",
                                "document_value": data[field],
                                "document_source": source.get("doc_type_display", "Document"),
                                "reason": f"Document has expired on {data[field]}",
                                "confidence": 1.0
                            })
                    except:
                        pass
        
        return mismatches
    
    def _validate_age_eligibility(self, fields: Dict, loan_type: str) -> List[Dict]:
        """
        Validate age eligibility based on loan type.
        """
        mismatches = []
        dobs = fields.get("dobs", [])
        
        # Age requirements by loan type
        age_requirements = {
            "personal": {"min": 21, "max": 65},
            "home": {"min": 23, "max": 70},
            "auto": {"min": 21, "max": 65}
        }
        
        if not loan_type or loan_type not in age_requirements:
            return mismatches
        
        requirements = age_requirements[loan_type]
        current_date = datetime.now()
        
        for dob_entry in dobs:
            dob_str = dob_entry["value"]
            source = dob_entry["source"]
            
            try:
                dob = self._parse_date(dob_str)
                if dob:
                    age = (current_date - dob).days // 365
                    
                    if age < requirements["min"]:
                        mismatches.append({
                            "field": "age_eligibility",
                            "severity": "critical",
                            "document_value": f"{age} years old",
                            "document_source": source.get("doc_type_display", "Document"),
                            "reason": f"Applicant age ({age}) is below minimum requirement ({requirements['min']}) for {loan_type} loan",
                            "confidence": 1.0
                        })
                    elif age > requirements["max"]:
                        mismatches.append({
                            "field": "age_eligibility",
                            "severity": "critical",
                            "document_value": f"{age} years old",
                            "document_source": source.get("doc_type_display", "Document"),
                            "reason": f"Applicant age ({age}) exceeds maximum limit ({requirements['max']}) for {loan_type} loan",
                            "confidence": 1.0
                        })
            except:
                pass
        
        return mismatches
    
    def _validate_income_ratio(self, fields: Dict, loan_amount: float, loan_type: str) -> List[Dict]:
        """
        Validate loan amount vs income ratio (DTI - Debt to Income).
        """
        mismatches = []
        
        if not loan_amount:
            return mismatches
        
        # DTI limits by loan type (monthly income should be at least X times EMI)
        dti_limits = {
            "personal": 0.5,  # 50% of income
            "home": 0.6,     # 60% of income
            "auto": 0.5      # 50% of income
        }
        
        # Rough EMI calculation (assuming 10% interest, loan tenure in years)
        tenure_years = {"personal": 5, "home": 20, "auto": 7}
        
        if loan_type not in dti_limits:
            return mismatches
        
        # Find monthly income from bank statements
        monthly_income = None
        income_source = None
        
        for data_entry in fields.get("all_data", []):
            data = data_entry["data"]
            source = data_entry["source"]
            
            if "monthly_income_estimate" in data and data["monthly_income_estimate"]:
                monthly_income = data["monthly_income_estimate"]
                income_source = source
                break
        
        if monthly_income:
            # Calculate approximate EMI (simplified)
            years = tenure_years.get(loan_type, 5)
            monthly_rate = 0.10 / 12  # 10% annual rate
            months = years * 12
            emi = loan_amount * monthly_rate * (1 + monthly_rate)**months / ((1 + monthly_rate)**months - 1)
            
            dti_ratio = emi / monthly_income
            max_allowed = dti_limits[loan_type]
            
            if dti_ratio > max_allowed:
                mismatches.append({
                    "field": "income_ratio",
                    "severity": "critical",
                    "document_value": f"₹{monthly_income:,.0f}/month",
                    "document_source": income_source.get("doc_type_display", "Bank Statement"),
                    "reason": f"DTI ratio {dti_ratio:.1%} exceeds maximum allowed {max_allowed:.0%} for {loan_type} loan (EMI: ₹{emi:,.0f})",
                    "confidence": 0.8
                })
        
        return mismatches
    
    def _validate_statement_recency(self, fields: Dict) -> List[Dict]:
        """
        Validate that bank statements are recent (within last 3 months).
        """
        mismatches = []
        current_date = datetime.now()
        three_months_ago = current_date - timedelta(days=90)
        
        for data_entry in fields.get("all_data", []):
            data = data_entry["data"]
            source = data_entry["source"]
            
            # Check bank statement end date
            if "statement_period_to" in data and data["statement_period_to"]:
                try:
                    statement_end = self._parse_date(data["statement_period_to"])
                    if statement_end and statement_end < three_months_ago:
                        days_old = (current_date - statement_end).days
                        mismatches.append({
                            "field": "statement_recency",
                            "severity": "warning" if days_old < 180 else "critical",
                            "document_value": data["statement_period_to"],
                            "document_source": source.get("doc_type_display", "Bank Statement"),
                            "reason": f"Bank statement is {days_old} days old. Statements should be within last 90 days",
                            "confidence": 1.0
                        })
                except:
                    pass
        
        return mismatches
    
    def _parse_date(self, date_str: str) -> Optional[datetime]:
        """
        Parse date string to datetime object.
        """
        if not date_str:
            return None
        
        formats = [
            "%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d",
            "%d.%m.%Y", "%Y.%m.%d", "%d %b %Y", "%d %B %Y",
            "%b %d, %Y", "%B %d, %Y"
        ]
        
        for fmt in formats:
            try:
                return datetime.strptime(date_str.strip(), fmt)
            except:
                continue
        
        return None
    
    def _generate_summary_message(self, status: str, mismatches: List[Dict]) -> str:
        """
        Generate a human-readable summary message.
        """
        if status == "pass":
            return "✓ All document information is consistent and valid. No issues found."
        
        critical_count = len([m for m in mismatches if m["severity"] == "critical"])
        warning_count = len([m for m in mismatches if m["severity"] == "warning"])
        
        if critical_count > 0:
            return f"⚠️ Found {critical_count} critical issue(s) and {warning_count} warning(s). Review required before approval."
        else:
            return f"⚠️ Found {warning_count} minor issue(s). These may need attention but are not blocking."
    
    def _validate_required_financial_data(self, fields: Dict, loan_type: str) -> List[Dict]:
        """
        Validate that required financial data is available in documents.
        No fallback values should be used for loan processing.
        """
        mismatches = []
        
        # Check for monthly income data
        monthly_income_found = False
        bank_statement_found = False
        
        for data_entry in fields.get("all_data", []):
            data = data_entry["data"]
            source = data_entry["source"]
            
            # Check if this is a bank statement
            if source.get("doc_type") == "bank_statement":
                bank_statement_found = True
                
                # Check for monthly income estimate or salary credits
                if "monthly_income_estimate" in data and data["monthly_income_estimate"]:
                    monthly_income_found = True
                    break
                if "monthly_salary_credits" in data and data["monthly_salary_credits"] and len(data["monthly_salary_credits"]) > 0:
                    monthly_income_found = True
                    break
        
        # If bank statement exists but no income data extracted
        if bank_statement_found and not monthly_income_found:
            mismatches.append({
                "field": "monthly_income",
                "severity": "critical",
                "document_value": "Not extractable from bank statement",
                "document_source": "Bank Statement",
                "reason": "Monthly income could not be determined from bank statement. Please provide a clearer bank statement with salary credits or income proof document",
                "confidence": 1.0
            })
        
        # If no bank statement at all for income verification
        if not bank_statement_found:
            required_docs = {
                "personal": "Bank statement (last 3 months) or salary slips",
                "home": "Bank statement (last 6 months) and income proof", 
                "auto": "Bank statement (last 3 months) or income proof"
            }
            
            required_doc = required_docs.get(loan_type, "Bank statement or income proof")
            
            mismatches.append({
                "field": "income_verification",
                "severity": "critical",
                "document_value": "Missing",
                "document_source": "Required Documents",
                "reason": f"No income verification documents found. Please upload: {required_doc}",
                "confidence": 1.0
            })
        
        return mismatches
    
    # ==================== RISK ANALYSIS FUNCTIONALITY ====================
    # Added for Risk Analysis section between Document Validation and AI Counter-Offer
    
    def calculate_risk_analysis(self, validation_result: Dict) -> Dict[str, Any]:
        """
        Calculate risk score and AI analysis based on validation mismatches.
        
        Args:
            validation_result: Result from validate_application_documents
            
        Returns:
            Risk analysis with score, level, and AI recommendation
        """
        if not validation_result or not isinstance(validation_result, dict):
            return self._get_default_risk_analysis()
        
        mismatches = validation_result.get('mismatches', [])
        
        # Count mismatches by severity
        critical_count = len([m for m in mismatches if m.get('severity') == 'critical'])
        warning_count = len([m for m in mismatches if m.get('severity') == 'warning'])
        
        # Calculate risk score based on mismatch severity
        risk_score = self._calculate_risk_score(critical_count, warning_count)
        
        # Determine risk level and AI analysis
        risk_level, ai_analysis = self._get_risk_level_and_analysis(risk_score)
        
        return {
            "risk_score": risk_score,
            "risk_level": risk_level,
            "ai_analysis": ai_analysis,
            "critical_issues": critical_count,
            "warning_issues": warning_count,
            "total_issues": critical_count + warning_count
        }
    
    def _calculate_risk_score(self, critical_count: int, warning_count: int) -> int:
        """
        Calculate risk score (0-100) based on mismatch counts.
        """
        # Base score calculation
        score = 0
        
        # Critical issues add significant risk
        score += critical_count * 35  # Each critical = +35 points
        
        # Warning issues add moderate risk  
        score += warning_count * 15   # Each warning = +15 points
        
        # Cap at 100
        return min(score, 100)
    
    def _get_risk_level_and_analysis(self, risk_score: int) -> tuple:
        """
        Determine risk level and AI analysis based on risk score.
        """
        if risk_score >= 70:  # High risk
            return "High", "Rejected"
        elif risk_score >= 30:  # Medium risk
            return "Medium", "Under Review"
        else:  # Low risk
            return "Low", "Approved"
    
    def _get_default_risk_analysis(self) -> Dict[str, Any]:
        """
        Return default risk analysis when validation data is unavailable.
        """
        return {
            "risk_score": 0,
            "risk_level": "Low",
            "ai_analysis": "Approved",
            "critical_issues": 0,
            "warning_issues": 0,
            "total_issues": 0
        }
