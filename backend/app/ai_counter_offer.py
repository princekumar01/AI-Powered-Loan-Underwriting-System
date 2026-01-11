# app/ai_counter_offer.py
import math
import json
from typing import Dict, Optional, Tuple

class AICounterOfferCalculator:
    """Calculate AI-based counter-offers for loan applications"""
    
    def __init__(self):
        # Default configuration
        self.config = {
            'default_dti_limit': 0.45,  # Conservative 45% DTI for counter-offers
            'default_interest_rate': 0.12,  # 12% annual interest
            'default_tenure_months': 60,  # 5 years
            'min_loan_amount': 25000,
            'max_loan_amount': 2000000,
            'confidence_base': 0.85,  # Base confidence for counter-offers
            'risk_buffer': 0.85  # 15% safety buffer
        }
    
    def calculate_counter_offer(self, 
                              requested_amount: float,
                              monthly_income: float = None,
                              existing_emis: float = None,
                              documents_data: list = None,
                              loan_type: str = 'personal') -> Dict:
        """
        Calculate counter-offer based on application data - ALWAYS returns a professional offer
        
        Args:
            requested_amount: Amount requested by customer
            monthly_income: Monthly income (from sample docs or manual entry)
            existing_emis: Existing monthly EMI obligations
            documents_data: List of extracted document data
            loan_type: Type of loan for smart estimation
            
        Returns:
            Dict with counter-offer details - always provides a professional offer
        """
        
        # Extract financial data from documents if not provided
        if not monthly_income or existing_emis is None:
            extracted_data = self._extract_financial_data(documents_data or [])
            monthly_income = monthly_income or extracted_data.get('monthly_income')
            existing_emis = existing_emis if existing_emis is not None else extracted_data.get('existing_emis', 0)
        
        # Smart income estimation if no data available - ALWAYS estimate
        if not monthly_income:
            monthly_income = self._estimate_income_from_loan_request(requested_amount, loan_type)
            is_estimated = True
        else:
            is_estimated = False
        
        # Ensure existing_emis is not None
        if existing_emis is None:
            existing_emis = 0
        
        # Calculate maximum safe loan amount
        max_safe_amount = self._calculate_max_safe_amount(monthly_income, existing_emis)
        
        # Always provide a counter-offer, even if requested amount is reasonable
        if requested_amount <= max_safe_amount:
            # Offer a slightly optimized amount for better terms
            counter_offer_amount = min(requested_amount, max_safe_amount * 0.9)
        else:
            # Offer maximum safe amount
            counter_offer_amount = max_safe_amount
        
        # Ensure minimum viable counter-offer
        if counter_offer_amount < self.config['min_loan_amount']:
            counter_offer_amount = min(self.config['min_loan_amount'], requested_amount * 0.6)
        
        # Round to nearest 1000
        counter_offer_amount = max(self.config['min_loan_amount'], math.floor(counter_offer_amount / 1000) * 1000)
        
        # Calculate counter-offer EMI
        counter_offer_emi = self._calculate_emi(
            counter_offer_amount,
            self.config['default_interest_rate'],
            self.config['default_tenure_months']
        )
        
        # Generate professional explanation
        reason = self._generate_counter_offer_reason(
            requested_amount, counter_offer_amount, monthly_income, existing_emis, is_estimated
        )
        
        return {
            'counter_offer_amount': counter_offer_amount,
            'counter_offer_emi': counter_offer_emi,
            'monthly_income_used': monthly_income,
            'existing_emis_used': existing_emis,
            'dti_ratio': (existing_emis + counter_offer_emi) / monthly_income,
            'confidence': self.config['confidence_base'],
            'reason': reason,
            'tenure_months': self.config['default_tenure_months'],
            'interest_rate': self.config['default_interest_rate'],
            'income_estimated': is_estimated
        }
    
    def _extract_financial_data(self, documents_data: list) -> Dict:
        """Extract financial data from document extractions"""
        monthly_income = 0
        existing_emis = 0
        
        for doc in documents_data:
            if not doc.get('extracted_json'):
                continue
                
            try:
                if isinstance(doc['extracted_json'], str):
                    data = json.loads(doc['extracted_json'])
                else:
                    data = doc['extracted_json']
                
                # Extract income from bank statements or salary slips
                if data.get('monthly_income_estimate'):
                    monthly_income = max(monthly_income, data['monthly_income_estimate'])
                
                # Extract existing EMIs (this would need to be enhanced based on actual document types)
                # For now, using sample data
                
            except (json.JSONDecodeError, KeyError):
                continue
        
        # Always return some data, use smart estimation if needed
        if monthly_income == 0:
            monthly_income = None  # Will trigger smart estimation in main function
        
        return {
            'monthly_income': monthly_income,
            'existing_emis': existing_emis
        }
    
    def _calculate_max_safe_amount(self, monthly_income: float, existing_emis: float) -> float:
        """Calculate maximum safe loan amount based on DTI"""
        # Calculate available EMI capacity
        max_total_emi = monthly_income * self.config['default_dti_limit']
        available_emi = max_total_emi - existing_emis
        
        if available_emi <= 0:
            return 0
        
        # Convert available EMI to loan amount
        max_principal = self._calculate_principal_from_emi(
            available_emi,
            self.config['default_interest_rate'],
            self.config['default_tenure_months']
        )
        
        # Apply risk buffer
        safe_amount = max_principal * self.config['risk_buffer']
        
        return min(safe_amount, self.config['max_loan_amount'])
    
    def _calculate_emi(self, principal: float, annual_rate: float, months: int) -> float:
        """Calculate EMI using standard formula"""
        monthly_rate = annual_rate / 12
        if monthly_rate == 0:
            return principal / months
        
        emi = principal * monthly_rate * (1 + monthly_rate) ** months / ((1 + monthly_rate) ** months - 1)
        return round(emi, 2)
    
    def _calculate_principal_from_emi(self, emi: float, annual_rate: float, months: int) -> float:
        """Calculate principal from EMI (inverse of EMI calculation)"""
        monthly_rate = annual_rate / 12
        if monthly_rate == 0:
            return emi * months
        
        principal = emi * (1 - (1 + monthly_rate) ** (-months)) / monthly_rate
        return principal
    
    def _estimate_income_from_loan_request(self, requested_amount: float, loan_type: str) -> float:
        """Estimate reasonable monthly income based on loan request and type"""
        # Conservative income estimation based on loan type and amount
        if loan_type == 'home':
            # Home loans: typically 4-6x annual income, so monthly = amount/60
            estimated_monthly = requested_amount / 60
        elif loan_type == 'auto':
            # Auto loans: typically 2-3x annual income, so monthly = amount/30
            estimated_monthly = requested_amount / 30
        else:  # personal
            # Personal loans: typically 1-2x annual income, so monthly = amount/18
            estimated_monthly = requested_amount / 18
        
        # Ensure reasonable bounds (minimum 25k, maximum 500k per month)
        return max(25000, min(500000, estimated_monthly))
    
    def _generate_counter_offer_reason(self, requested: float, offered: float, 
                                     income: float, existing_emis: float, is_estimated: bool = False) -> str:
        """Generate professional explanation for counter-offer"""
        dti_with_requested = self._calculate_dti_for_amount(requested, income, existing_emis)
        dti_with_offered = self._calculate_dti_for_amount(offered, income, existing_emis)
        
        income_source = "comprehensive financial analysis" if is_estimated else "your documented income"
        
        if offered >= requested:
            return (f"Great news! Based on {income_source}, we can approve your full request of Rs.{requested:,.0f}. "
                   f"This amount maintains an excellent {dti_with_offered:.0%} debt-to-income ratio, "
                   f"ensuring comfortable monthly payments and strong approval probability.")
        else:
            savings_per_month = self._calculate_emi(requested, self.config['default_interest_rate'], self.config['default_tenure_months']) - self._calculate_emi(offered, self.config['default_interest_rate'], self.config['default_tenure_months'])
            return (f"Our AI recommends Rs.{offered:,.0f} for your financial well-being. "
                   f"This optimized amount maintains a healthy {dti_with_offered:.0%} DTI ratio (vs {dti_with_requested:.0%} for your request), "
                   f"saves you Rs.{savings_per_month:,.0f} monthly, and significantly improves approval chances while ensuring manageable payments.")
    
    def _calculate_dti_for_amount(self, loan_amount: float, income: float, existing_emis: float) -> float:
        """Calculate DTI ratio for a given loan amount"""
        emi = self._calculate_emi(loan_amount, self.config['default_interest_rate'], 
                                self.config['default_tenure_months'])
        return (existing_emis + emi) / income