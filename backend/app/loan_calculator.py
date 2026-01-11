# app/loan_calculator.py
"""
Loan Calculator Service with LLM-powered insights
Calculates maximum loan eligibility and provides personalized recommendations
"""

import math
import json
from typing import Dict, Optional, List
from .llm_client import LLMClient
import logging

logger = logging.getLogger(__name__)


class LoanCalculator:
    """Calculate maximum loan eligibility with LLM-powered insights"""
    
    def __init__(self):
        # Configuration
        self.config = {
            'default_dti_limit': 0.45,  # 45% DTI for safe lending
            'conservative_dti_limit': 0.40,  # 40% for recommended amount
            'default_interest_rates': {
                'personal': 0.14,  # 14% for personal loans
                'home': 0.09,      # 9% for home loans
                'auto': 0.11       # 11% for auto loans
            },
            'default_tenures': {
                'personal': 60,    # 5 years
                'home': 240,       # 20 years
                'auto': 84         # 7 years
            },
            'min_loan_amount': 25000,
            'max_loan_amounts': {
                'personal': 2000000,   # 20 lakhs
                'home': 10000000,      # 1 crore
                'auto': 2000000        # 20 lakhs
            },
            'safety_buffer': 0.85  # 15% safety buffer
        }
        
        self.llm_client = LLMClient()
    
    def calculate_max_loan(self, 
                          monthly_income: float,
                          existing_emis: float,
                          loan_type: str = 'personal',
                          tenure_months: int = None,
                          employment_type: str = 'salaried',
                          credit_score: int = None) -> Dict:
        """
        Calculate maximum loan amount with detailed breakdown
        
        Args:
            monthly_income: Monthly income in rupees
            existing_emis: Existing monthly EMI obligations
            loan_type: Type of loan (personal/home/auto)
            tenure_months: Desired tenure in months
            employment_type: Employment type (salaried/self_employed)
            credit_score: Credit score (optional)
            
        Returns:
            Dictionary with calculation results and breakdown
        """
        
        # Validate inputs
        if monthly_income <= 0:
            raise ValueError("Monthly income must be positive")
        if existing_emis < 0:
            raise ValueError("Existing EMIs cannot be negative")
        if existing_emis >= monthly_income:
            raise ValueError("Existing EMIs cannot exceed monthly income")
        
        # Get loan-specific parameters
        loan_type = loan_type.lower()
        # Base interest rate for loan type
        interest_rate = self.config['default_interest_rates'].get(loan_type, 0.12)

        # Adjust interest rate based on credit score and employment type
        try:
            cs = int(credit_score) if credit_score is not None else None
        except Exception:
            cs = None

        # credit score adjustment (annual rate deltas)
        cs_delta = 0.0
        if cs is not None:
            if cs >= 750:
                cs_delta = -0.01
            elif cs >= 700:
                cs_delta = -0.005
            elif cs >= 650:
                cs_delta = 0.005
            else:
                cs_delta = 0.01

        emp_delta = 0.0
        if employment_type and str(employment_type).lower() not in ['salaried', 'salaried']:  # non-salaried gets premium
            emp_delta = 0.01

        interest_rate = max(0.0, interest_rate + cs_delta + emp_delta)
        
        if tenure_months is None:
            tenure_months = self.config['default_tenures'].get(loan_type, 60)
        
        max_loan_cap = self.config['max_loan_amounts'].get(loan_type, 2000000)
        
        # Calculate maximum safe loan amount
        max_loan_amount = self._calculate_max_safe_amount(
            monthly_income, existing_emis, interest_rate, tenure_months
        )
        
        # Apply loan type cap
        max_loan_amount = min(max_loan_amount, max_loan_cap)
        
        # Calculate recommended (conservative) amount
        # Calculate recommended (conservative) amount and then apply credit-score based conservatism
        recommended_amount = self._calculate_recommended_amount(
            monthly_income, existing_emis, interest_rate, tenure_months
        )

        # Apply credit score multiplier to recommended amount (more conservative for lower scores)
        rec_mult = 1.0
        if cs is not None:
            if cs >= 750:
                rec_mult = 1.0
            elif cs >= 700:
                rec_mult = 0.95
            elif cs >= 650:
                rec_mult = 0.90
            else:
                rec_mult = 0.80

        if employment_type and str(employment_type).lower() not in ['salaried', 'salaried']:
            rec_mult *= 0.90

        recommended_amount = recommended_amount * rec_mult
        recommended_amount = min(recommended_amount, max_loan_cap)
        
        # Ensure minimum loan amount
        if max_loan_amount < self.config['min_loan_amount']:
            max_loan_amount = 0
            recommended_amount = 0
        
        # Calculate EMIs
        max_emi = self._calculate_emi(max_loan_amount, interest_rate, tenure_months) if max_loan_amount > 0 else 0
        recommended_emi = self._calculate_emi(recommended_amount, interest_rate, tenure_months) if recommended_amount > 0 else 0
        
        # Calculate DTI ratios
        max_dti = (existing_emis + max_emi) / monthly_income if max_loan_amount > 0 else 0
        recommended_dti = (existing_emis + recommended_emi) / monthly_income if recommended_amount > 0 else 0
        
        # Calculate available EMI capacity
        max_total_emi = monthly_income * self.config['default_dti_limit']
        available_emi = max_total_emi - existing_emis
        
        # Prepare calculation breakdown
        calculation_breakdown = {
            'gross_income': monthly_income,
            'existing_obligations': existing_emis,
            'max_emi_capacity': max_total_emi,
            'available_for_emi': available_emi,
            'safety_buffer_applied': self.config['safety_buffer'],
            'interest_rate_used': interest_rate,
            'tenure_months': tenure_months,
            'dti_limit_used': self.config['default_dti_limit']
        }
        
        return {
            'max_loan_amount': round(max_loan_amount, 2),
            'recommended_loan_amount': round(recommended_amount, 2),
            'max_monthly_emi': round(max_emi, 2),
            'recommended_monthly_emi': round(recommended_emi, 2),
            'max_dti_ratio': round(max_dti, 4),
            'recommended_dti_ratio': round(recommended_dti, 4),
            'interest_rate': interest_rate,
            'tenure_months': tenure_months,
            'tenure_years': round(tenure_months / 12, 1),
            'loan_type': loan_type,
            'calculation_breakdown': calculation_breakdown,
            'is_eligible': max_loan_amount >= self.config['min_loan_amount']
        }
    
    def get_llm_insights(self, 
                        calculation_result: Dict,
                        user_profile: Dict) -> Dict:
        """
        Generate LLM-powered insights for the calculation
        
        Args:
            calculation_result: Result from calculate_max_loan
            user_profile: User profile information
            
        Returns:
            Dictionary with LLM-generated insights
        """
        
        if not calculation_result['is_eligible']:
            return self._get_ineligibility_insights(calculation_result, user_profile)
        
        try:
            # Generate comprehensive insights
            insights = {
                'explanation': self._get_calculation_explanation(calculation_result, user_profile),
                'recommendations': self._get_improvement_recommendations(calculation_result, user_profile),
                'risk_assessment': self._get_risk_assessment(calculation_result, user_profile),
                'comparison': self._get_benchmark_comparison(calculation_result, user_profile),
                'suggested_amount': calculation_result['recommended_loan_amount'],
                'reasoning': self._get_optimal_amount_reasoning(calculation_result, user_profile)
            }
            
            return insights
            
        except Exception as e:
            logger.error(f"Error generating LLM insights: {str(e)}")
            # Return fallback insights
            return self._get_fallback_insights(calculation_result, user_profile)
    
    def _calculate_max_safe_amount(self, monthly_income: float, existing_emis: float,
                                   interest_rate: float, tenure_months: int) -> float:
        """Calculate maximum safe loan amount based on DTI"""
        max_total_emi = monthly_income * self.config['default_dti_limit']
        available_emi = max_total_emi - existing_emis
        
        if available_emi <= 0:
            return 0
        
        # Convert available EMI to loan amount
        max_principal = self._calculate_principal_from_emi(
            available_emi, interest_rate, tenure_months
        )
        
        # Apply safety buffer
        safe_amount = max_principal * self.config['safety_buffer']
        
        return safe_amount
    
    def _calculate_recommended_amount(self, monthly_income: float, existing_emis: float,
                                     interest_rate: float, tenure_months: int) -> float:
        """Calculate recommended (conservative) loan amount"""
        conservative_total_emi = monthly_income * self.config['conservative_dti_limit']
        available_emi = conservative_total_emi - existing_emis
        
        if available_emi <= 0:
            return 0
        
        recommended_principal = self._calculate_principal_from_emi(
            available_emi, interest_rate, tenure_months
        )
        
        return recommended_principal
    
    def _calculate_emi(self, principal: float, annual_rate: float, months: int) -> float:
        """Calculate EMI using standard formula"""
        if principal <= 0:
            return 0
            
        monthly_rate = annual_rate / 12
        if monthly_rate == 0:
            return principal / months
        
        emi = principal * monthly_rate * (1 + monthly_rate) ** months / ((1 + monthly_rate) ** months - 1)
        return emi
    
    def _calculate_principal_from_emi(self, emi: float, annual_rate: float, months: int) -> float:
        """Calculate principal from EMI (inverse calculation)"""
        if emi <= 0:
            return 0
            
        monthly_rate = annual_rate / 12
        if monthly_rate == 0:
            return emi * months
        
        principal = emi * (1 - (1 + monthly_rate) ** (-months)) / monthly_rate
        return principal
    
    def _get_calculation_explanation(self, calc_result: Dict, user_profile: Dict) -> str:
        """Generate explanation of calculation using LLM"""
        
        prompt = f"""
You are a financial advisor explaining loan eligibility to a customer.

Customer Profile:
- Monthly Income: Rs. {calc_result['calculation_breakdown']['gross_income']:,.0f}
- Existing EMIs: Rs. {calc_result['calculation_breakdown']['existing_obligations']:,.0f}
- Loan Type: {calc_result['loan_type'].title()} Loan
- Desired Tenure: {calc_result['tenure_years']} years

Calculation Results:
- Maximum Eligible Loan: Rs. {calc_result['max_loan_amount']:,.0f}
- Recommended Loan: Rs. {calc_result['recommended_loan_amount']:,.0f}
- Monthly EMI (Max): Rs. {calc_result['max_monthly_emi']:,.0f}
- DTI Ratio (Max): {calc_result['max_dti_ratio']:.1%}

Explain in 2-3 clear sentences how we calculated the maximum loan amount using the 45% DTI rule. 
Make it easy to understand for someone without financial background.
Return only the explanation text, no additional formatting.
"""
        
        try:
            explanation = self.llm_client.get_text_response(prompt)
            return explanation.strip()
        except Exception as e:
            logger.error(f"LLM explanation error: {str(e)}")
            return self._get_fallback_explanation(calc_result)
    
    def _get_improvement_recommendations(self, calc_result: Dict, user_profile: Dict) -> List[str]:
        """Generate improvement recommendations using LLM"""
        
        prompt = f"""
You are a financial advisor providing actionable recommendations.

Customer Profile:
- Monthly Income: Rs. {calc_result['calculation_breakdown']['gross_income']:,.0f}
- Existing EMIs: Rs. {calc_result['calculation_breakdown']['existing_obligations']:,.0f}
- Maximum Eligible: Rs. {calc_result['max_loan_amount']:,.0f}
- Loan Type: {calc_result['loan_type'].title()}

Provide exactly 4 specific, actionable recommendations to increase loan eligibility.
Focus on practical steps like:
- Reducing existing EMIs
- Increasing income
- Extending tenure
- Improving credit score

Format as a JSON array of strings. Each recommendation should be one clear sentence.
Example: ["Reduce existing EMIs by Rs. 5,000 to increase eligibility", "Consider extending tenure to 7 years"]

Return only the JSON array, nothing else.
"""
        
        try:
            response = self.llm_client.get_text_response(prompt)
            # Parse JSON response
            if '```json' in response:
                response = response.split('```json')[1].split('```')[0].strip()
            elif '```' in response:
                response = response.split('```')[1].split('```')[0].strip()
            
            recommendations = json.loads(response)
            return recommendations[:4]  # Ensure max 4 recommendations
        except Exception as e:
            logger.error(f"LLM recommendations error: {str(e)}")
            return self._get_fallback_recommendations(calc_result)
    
    def _get_risk_assessment(self, calc_result: Dict, user_profile: Dict) -> str:
        """Generate risk assessment using LLM"""
        
        prompt = f"""
You are a financial risk analyst assessing borrowing capacity.

Financial Profile:
- Monthly Income: Rs. {calc_result['calculation_breakdown']['gross_income']:,.0f}
- Existing EMIs: Rs. {calc_result['calculation_breakdown']['existing_obligations']:,.0f}
- Proposed New EMI: Rs. {calc_result['recommended_monthly_emi']:,.0f}
- Total DTI Ratio: {calc_result['recommended_dti_ratio']:.1%}
- Available Buffer: Rs. {calc_result['calculation_breakdown']['gross_income'] - calc_result['calculation_breakdown']['existing_obligations'] - calc_result['recommended_monthly_emi']:,.0f}

Provide a 2-3 sentence risk assessment. Explain if this is a safe borrowing level and why.
Mention the financial buffer available for emergencies.
Return only the assessment text, no additional formatting.
"""
        
        try:
            assessment = self.llm_client.get_text_response(prompt)
            return assessment.strip()
        except Exception as e:
            logger.error(f"LLM risk assessment error: {str(e)}")
            return self._get_fallback_risk_assessment(calc_result)
    
    def _get_benchmark_comparison(self, calc_result: Dict, user_profile: Dict) -> str:
        """Generate benchmark comparison using LLM"""
        
        income = calc_result['calculation_breakdown']['gross_income']
        eligible_amount = calc_result['max_loan_amount']
        
        # Calculate typical multiplier
        multiplier = eligible_amount / income if income > 0 else 0
        
        prompt = f"""
You are a financial analyst comparing loan eligibility with market benchmarks.

Customer Details:
- Monthly Income: Rs. {income:,.0f}
- Annual Income: Rs. {income * 12:,.0f}
- Eligible Loan Amount: Rs. {eligible_amount:,.0f}
- Income Multiplier: {multiplier:.1f}x
- Loan Type: {calc_result['loan_type'].title()}

Typical benchmarks for {calc_result['loan_type']} loans:
- Personal: 8-10x monthly income
- Home: 40-60x monthly income
- Auto: 10-15x monthly income

Provide a 2 sentence comparison explaining how this customer's eligibility compares to typical borrowers.
Be encouraging but realistic.
Return only the comparison text, no additional formatting.
"""
        
        try:
            comparison = self.llm_client.get_text_response(prompt)
            return comparison.strip()
        except Exception as e:
            logger.error(f"LLM comparison error: {str(e)}")
            return self._get_fallback_comparison(calc_result)
    
    def _get_optimal_amount_reasoning(self, calc_result: Dict, user_profile: Dict) -> str:
        """Generate reasoning for optimal loan amount using LLM"""
        
        prompt = f"""
You are a financial advisor recommending the optimal loan amount.

Analysis:
- Maximum Eligible: Rs. {calc_result['max_loan_amount']:,.0f}
- Recommended Amount: Rs. {calc_result['recommended_loan_amount']:,.0f}
- Difference: Rs. {calc_result['max_loan_amount'] - calc_result['recommended_loan_amount']:,.0f}
- Max DTI: {calc_result['max_dti_ratio']:.1%}
- Recommended DTI: {calc_result['recommended_dti_ratio']:.1%}

Explain in 2-3 sentences why we recommend applying for Rs. {calc_result['recommended_loan_amount']:,.0f} 
instead of the maximum Rs. {calc_result['max_loan_amount']:,.0f}.
Focus on financial safety, approval probability, and repayment comfort.
Return only the reasoning text, no additional formatting.
"""
        
        try:
            reasoning = self.llm_client.get_text_response(prompt)
            return reasoning.strip()
        except Exception as e:
            logger.error(f"LLM reasoning error: {str(e)}")
            return self._get_fallback_reasoning(calc_result)
    
    def _get_ineligibility_insights(self, calc_result: Dict, user_profile: Dict) -> Dict:
        """Generate insights for ineligible customers"""
        
        income = calc_result['calculation_breakdown']['gross_income']
        existing_emis = calc_result['calculation_breakdown']['existing_obligations']
        
        return {
            'explanation': f"Based on your monthly income of Rs. {income:,.0f} and existing EMIs of Rs. {existing_emis:,.0f}, you currently don't meet the minimum eligibility criteria for a loan.",
            'recommendations': [
                f"Reduce existing EMIs to below Rs. {income * 0.30:,.0f} (30% of income)",
                f"Increase monthly income to at least Rs. {existing_emis / 0.30:,.0f}",
                "Consider debt consolidation to reduce monthly obligations",
                "Wait 6-12 months while improving financial position"
            ],
            'risk_assessment': "Current debt obligations are too high relative to income, making new borrowing financially risky.",
            'comparison': "Your current DTI ratio exceeds safe lending limits. Most lenders require DTI below 45%.",
            'suggested_amount': 0,
            'reasoning': "Focus on reducing existing debt before taking on new loans to maintain financial health."
        }
    
    # Fallback methods (when LLM fails)
    
    def _get_fallback_explanation(self, calc_result: Dict) -> str:
        income = calc_result['calculation_breakdown']['gross_income']
        existing = calc_result['calculation_breakdown']['existing_obligations']
        available = calc_result['calculation_breakdown']['available_for_emi']
        max_loan = calc_result['max_loan_amount']
        
        return (f"Based on your monthly income of Rs. {income:,.0f}, we can safely allocate up to 45% "
                f"(Rs. {income * 0.45:,.0f}) for loan EMIs. After accounting for your existing EMIs of "
                f"Rs. {existing:,.0f}, you have Rs. {available:,.0f} available for a new loan. "
                f"This allows you to borrow up to Rs. {max_loan:,.0f} over {calc_result['tenure_years']} years.")
    
    def _get_fallback_recommendations(self, calc_result: Dict) -> List[str]:
        income = calc_result['calculation_breakdown']['gross_income']
        existing = calc_result['calculation_breakdown']['existing_obligations']
        
        return [
            f"Reduce existing EMIs by Rs. {existing * 0.3:,.0f} to increase eligibility by approximately 30%",
            f"Increase monthly income by 10% to Rs. {income * 1.1:,.0f} to boost eligible amount",
            f"Extend loan tenure to {calc_result['tenure_months'] + 24} months for higher loan amount",
            "Maintain good credit score (750+) for better interest rates and higher eligibility"
        ]
    
    def _get_fallback_risk_assessment(self, calc_result: Dict) -> str:
        dti = calc_result['recommended_dti_ratio']
        buffer = calc_result['calculation_breakdown']['gross_income'] - calc_result['calculation_breakdown']['existing_obligations'] - calc_result['recommended_monthly_emi']
        
        if dti <= 0.35:
            risk_level = "very safe"
        elif dti <= 0.40:
            risk_level = "safe"
        else:
            risk_level = "moderate"
        
        return (f"Your recommended DTI ratio of {dti:.1%} is {risk_level} and within healthy limits. "
                f"You'll have Rs. {buffer:,.0f} remaining each month for other expenses and emergencies, "
                f"providing a comfortable financial buffer.")
    
    def _get_fallback_comparison(self, calc_result: Dict) -> str:
        income = calc_result['calculation_breakdown']['gross_income']
        eligible = calc_result['max_loan_amount']
        multiplier = eligible / income
        
        return (f"Your eligible loan amount of Rs. {eligible:,.0f} is {multiplier:.1f}x your monthly income, "
                f"which is in line with typical lending standards for {calc_result['loan_type']} loans.")
    
    def _get_fallback_reasoning(self, calc_result: Dict) -> str:
        recommended = calc_result['recommended_loan_amount']
        max_amount = calc_result['max_loan_amount']
        
        return (f"We recommend applying for Rs. {recommended:,.0f} (instead of the maximum Rs. {max_amount:,.0f}) "
                f"to ensure comfortable repayment and maintain a healthy financial buffer for unexpected expenses. "
                f"This amount has a higher approval probability and reduces financial stress.")
    
    def _get_fallback_insights(self, calc_result: Dict, user_profile: Dict) -> Dict:
        """Complete fallback insights when LLM is unavailable"""
        return {
            'explanation': self._get_fallback_explanation(calc_result),
            'recommendations': self._get_fallback_recommendations(calc_result),
            'risk_assessment': self._get_fallback_risk_assessment(calc_result),
            'comparison': self._get_fallback_comparison(calc_result),
            'suggested_amount': calc_result['recommended_loan_amount'],
            'reasoning': self._get_fallback_reasoning(calc_result)
        }
