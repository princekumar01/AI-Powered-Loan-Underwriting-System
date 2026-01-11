# app/email_templates.py
"""
Email templates for loan application communications
"""

def generate_critical_mismatch_email(applicant_name: str, applicant_email: str, loan_type: str, 
                                   loan_amount: float, mismatches: list, application_id: int) -> str:
    """
    Generate email for critical mismatches requiring reapplication.
    
    Args:
        applicant_name: Name of the applicant
        applicant_email: Email of the applicant
        loan_type: Type of loan (personal, home, auto)
        loan_amount: Loan amount requested
        mismatches: List of critical mismatches found
        application_id: Application ID for reference
    
    Returns:
        Complete email content ready to send
    """
    
    # Format loan type for display
    loan_type_display = {
        'personal': 'Personal Loan',
        'home': 'Home Loan', 
        'auto': 'Auto Loan'
    }.get(loan_type.lower(), loan_type.title() + ' Loan')
    
    # Format loan amount with Indian currency
    formatted_amount = f"₹{loan_amount:,.0f}"
    
    # Generate mismatch details
    mismatch_details = ""
    if mismatches:
        mismatch_details = "\n".join([
            f"• {mismatch.get('reason', 'Document discrepancy found')}"
            for mismatch in mismatches[:5]  # Limit to top 5 issues
        ])
    
    email_content = f"""Subject: Action Required: Loan Application #{application_id} - Document Verification Issues

Dear {applicant_name},

Thank you for your interest in our {loan_type_display} for {formatted_amount}. We have completed the initial review of your application (Reference: #{application_id}).

Unfortunately, we have identified critical discrepancies in your submitted documents that prevent us from proceeding with the current application:

{mismatch_details}

REQUIRED ACTION:
Due to these significant inconsistencies, we cannot approve your loan application in its current form. To ensure compliance with regulatory requirements and maintain the integrity of our verification process, we must request that you submit a new application with corrected documentation.

NEXT STEPS:
1. Please review all your documents carefully to ensure consistency across all information fields
2. Verify that names, addresses, dates of birth, and other personal details match exactly across all documents
3. Submit a fresh loan application through our portal with the corrected documents
4. Ensure all documents are clear, legible, and contain consistent information

IMPORTANT NOTES:
• This decision is based on document verification requirements and does not reflect your creditworthiness
• You may reapply immediately once you have the corrected documentation ready
• Our customer service team is available to assist you with any questions about document requirements
• All previously submitted documents will be securely disposed of as per our data protection policy

We understand this may cause inconvenience, and we appreciate your understanding. Our priority is to ensure accurate and compliant loan processing for all our customers.

If you have any questions about the specific document requirements or need assistance with your reapplication, please contact our customer service team at:
• Phone: 1800-XXX-XXXX
• Email: support@loancompany.com
• Business Hours: Monday to Friday, 9:00 AM to 6:00 PM

We look forward to assisting you with your corrected application.

Best regards,
"""
    
    return email_content

def get_current_date() -> str:
    """Get current date in DD/MM/YYYY format"""
    from datetime import datetime
    return datetime.now().strftime("%d/%m/%Y")