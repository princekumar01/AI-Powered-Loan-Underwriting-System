from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.enums import TA_LEFT, TA_CENTER

# Create PDF
pdf_file = "knowledgebase/faq.pdf"
doc = SimpleDocTemplate(pdf_file, pagesize=letter, topMargin=0.5*inch, bottomMargin=0.5*inch)

# Container for PDF elements
elements = []
styles = getSampleStyleSheet()

# Custom styles
title_style = ParagraphStyle(
    'CustomTitle',
    parent=styles['Heading1'],
    fontSize=20,
    spaceAfter=20,
    alignment=TA_CENTER
)

heading_style = ParagraphStyle(
    'CustomHeading',
    parent=styles['Heading2'],
    fontSize=14,
    spaceAfter=12,
    spaceBefore=12
)

# Title
elements.append(Paragraph("Loan Application - Frequently Asked Questions", title_style))
elements.append(Spacer(1, 0.3*inch))

# FAQ Content
faqs = [
    {
        "question": "What documents are required for a home loan?",
        "answer": """For a home loan application, you need to upload the following mandatory documents:
        <br/>• ID Proof (PAN Card, Aadhaar Card, or Passport)
        <br/>• Address Proof (Utility bill, Aadhaar, or Passport)
        <br/>• Property Documents (Sale deed, property papers, or title documents)
        <br/>• Income Proof (Salary slips, bank statements, or IT returns)
        <br/>• IT Returns for the last 2 years
        <br/><br/>All documents must be in PDF format with clear, readable text."""
    },
    {
        "question": "What documents are required for a personal loan?",
        "answer": """For a personal loan application, you need to upload:
        <br/>• ID Proof (PAN Card, Aadhaar Card, or Passport)
        <br/>• Address Proof (Utility bill, Aadhaar, or Passport)
        <br/>• Last 3 months Bank Statement showing salary credits
        <br/><br/>All documents must be in PDF format."""
    },
    {
        "question": "What documents are required for an auto loan?",
        "answer": """For an auto loan application, you need to upload:
        <br/>• ID Proof (PAN Card, Aadhaar Card, or Passport)
        <br/>• Address Proof (Utility bill, Aadhaar, or Passport)
        <br/>• Vehicle Quotation or Invoice from the dealer
        <br/>• Bank Statements (last 3-6 months)
        <br/><br/>All documents must be in PDF format."""
    },
    {
        "question": "Why do I need to upload an income certificate or bank statement?",
        "answer": """Income proof is essential because it:
        <br/>• Verifies your monthly salary and income stability
        <br/>• Helps the system calculate your loan affordability
        <br/>• Determines your EMI capacity based on your income
        <br/>• Ensures you can comfortably repay the loan
        <br/>• Calculates your Debt-to-Income (DTI) ratio for risk assessment
        <br/><br/>Bank statements showing regular salary credits are the best proof of income."""
    },
    {
        "question": "What is the Debt-to-Income (DTI) ratio?",
        "answer": """DTI ratio is the percentage of your monthly income used for loan payments:
        <br/>• 45% or less: Safe borrowing limit (maximum allowed)
        <br/>• 40% or less: Recommended for financial comfort
        <br/>• Above 45%: May face difficulty in loan approval
        <br/><br/>Example: If your monthly income is ₹85,000 and existing EMIs are ₹15,000, your DTI is 17.6%. You can safely take additional loans up to 45% DTI."""
    },
    {
        "question": "What are the current interest rates?",
        "answer": """Our current interest rates are:
        <br/>• Personal Loan: 14% per annum
        <br/>• Home Loan: 9% per annum
        <br/>• Auto Loan: 11% per annum
        <br/><br/>Interest rates may vary based on your credit score, employment type, and loan tenure."""
    },
    {
        "question": "How do I calculate my maximum eligible loan amount?",
        "answer": """Use our Loan Calculator feature to find out:
        <br/>1. Enter your monthly income
        <br/>2. Enter existing monthly EMIs (if any)
        <br/>3. Select loan type (Personal, Home, or Auto)
        <br/>4. Choose loan tenure (optional)
        <br/>5. Enter your credit score (optional but recommended)
        <br/><br/>The calculator will show:
        <br/>• Maximum loan amount you can borrow (45% DTI)
        <br/>• Recommended loan amount (40% DTI for comfort)
        <br/>• Monthly EMI for both amounts
        <br/>• AI-powered insights and recommendations"""
    },
    {
        "question": "What is the minimum credit score required?",
        "answer": """While we don't have a strict minimum, credit scores affect your approval:
        <br/>• 750+: Excellent - Best interest rates and higher loan amounts
        <br/>• 650-749: Good - Standard rates and approval likely
        <br/>• 600-649: Fair - May get approval with higher rates
        <br/>• Below 600: Poor - Approval difficult, consider improving score
        <br/><br/>A good credit score (650+) significantly improves your chances of approval."""
    },
    {
        "question": "How long does the application process take?",
        "answer": """The typical timeline is:
        <br/>• Document Upload: 10-15 minutes
        <br/>• AI Document Processing: Instant (automatic)
        <br/>• Underwriter Review: 2-3 business days
        <br/>• Approval Decision: Within 3 business days
        <br/>• Disbursement: 5-7 business days after approval
        <br/><br/>You'll receive email notifications at each stage of the process."""
    },
    {
        "question": "Can I track my application status?",
        "answer": """Yes! You can track your application by:
        <br/>1. Click 'Track Application' in the Customer Portal
        <br/>2. Enter your Application ID (provided when you submitted)
        <br/>3. View current status and any messages from underwriters
        <br/><br/>Application statuses:
        <br/>• Pending: Under review by underwriter
        <br/>• Counter-Offered: Alternative loan amount suggested
        <br/>• Approved: Loan approved, ready for disbursement
        <br/>• Rejected: Application not approved (reason provided)"""
    },
    {
        "question": "What is a counter-offer?",
        "answer": """A counter-offer is an alternative loan amount suggested by our AI system when:
        <br/>• Your requested amount exceeds safe borrowing limits
        <br/>• Your DTI ratio would be too high with the requested amount
        <br/>• A lower amount would be more financially comfortable
        <br/><br/>Benefits of accepting a counter-offer:
        <br/>• Lower monthly EMI for better cash flow
        <br/>• Improved debt-to-income ratio
        <br/>• Immediate approval - no need to reapply
        <br/>• Better chances of timely repayment
        <br/><br/>You can accept or decline the counter-offer through your application tracking page."""
    },
    {
        "question": "What loan tenures are available?",
        "answer": """Available loan tenures vary by loan type:
        <br/>• Personal Loan: 1-7 years (12-84 months)
        <br/>• Home Loan: 5-20 years (60-240 months)
        <br/>• Auto Loan: 1-7 years (12-84 months)
        <br/><br/>Longer tenure = Lower EMI but higher total interest
        <br/>Shorter tenure = Higher EMI but lower total interest
        <br/><br/>Use our calculator to see how tenure affects your EMI."""
    },
    {
        "question": "What if my documents have mismatches?",
        "answer": """Our AI system validates all documents for consistency. If mismatches are found:
        <br/>• Critical Mismatches: You'll need to reapply with corrected documents
        <br/>• Minor Warnings: May still be approved with clarification
        <br/><br/>Common mismatches include:
        <br/>• Name spelling differences across documents
        <br/>• Date of birth inconsistencies
        <br/>• Address variations
        <br/><br/>Ensure all documents have consistent information before uploading."""
    },
    {
        "question": "Can I apply for multiple loans?",
        "answer": """Yes, but consider:
        <br/>• Each loan application is evaluated separately
        <br/>• Existing EMIs affect your eligibility for new loans
        <br/>• Your total DTI ratio should not exceed 45%
        <br/>• Multiple loans increase your financial burden
        <br/><br/>Use the loan calculator to check if you can afford multiple loans."""
    },
    {
        "question": "What happens after my loan is approved?",
        "answer": """After approval:
        <br/>1. You'll receive an approval email with loan details
        <br/>2. Download your approval certificate from the portal
        <br/>3. Our team will contact you for final verification
        <br/>4. Sign loan agreement documents
        <br/>5. Loan amount will be disbursed to your account
        <br/>6. EMI deductions start from next month
        <br/><br/>Disbursement typically takes 5-7 business days after approval."""
    },
    {
        "question": "How do I contact support?",
        "answer": """You can reach us at:
        <br/>• Technical Support: support@loanportal.com
        <br/>• Loan Inquiries: loans@loanportal.com
        <br/>• Customer Service Hours: Monday-Friday, 9 AM - 6 PM
        <br/><br/>For faster assistance, include your Application ID in all communications."""
    },
    {
        "question": "Are my documents secure?",
        "answer": """Yes, we take security seriously:
        <br/>• All documents are encrypted during upload
        <br/>• Sensitive data (Aadhaar, account numbers) is masked
        <br/>• Access is restricted to authorized underwriters only
        <br/>• Documents are stored securely on our servers
        <br/>• We comply with data protection regulations
        <br/><br/>Your privacy and data security are our top priorities."""
    },
    {
        "question": "Can I edit my application after submission?",
        "answer": """No, applications cannot be edited after submission. However:
        <br/>• You can track your application status
        <br/>• Underwriters may request additional documents
        <br/>• If rejected, you can submit a new application
        <br/>• Ensure all information is correct before submitting
        <br/><br/>Double-check all details and documents before final submission."""
    },
    {
        "question": "What if I need to upload additional documents?",
        "answer": """If the underwriter requests additional documents:
        <br/>1. You'll receive an email notification
        <br/>2. Check your application tracking page for details
        <br/>3. Contact support@loanportal.com to upload additional files
        <br/>4. Provide your Application ID for reference
        <br/><br/>Upload requested documents promptly to avoid delays."""
    },
    {
        "question": "How is my loan amount calculated?",
        "answer": """Loan amount calculation considers:
        <br/>• Monthly Income: Your gross monthly earnings
        <br/>• Existing EMIs: Current loan obligations
        <br/>• DTI Ratio: Maximum 45% of income for all EMIs
        <br/>• Loan Type: Different rates for different loans
        <br/>• Credit Score: Better scores = higher amounts
        <br/>• Employment Type: Salaried vs Self-employed
        <br/><br/>Formula: Available EMI = (Monthly Income × 0.45) - Existing EMIs
        <br/>Loan Amount = Available EMI × Tenure / Interest Factor"""
    }
]

# Add FAQs to PDF
for i, faq in enumerate(faqs, 1):
    elements.append(Paragraph(f"<b>Q{i}. {faq['question']}</b>", heading_style))
    elements.append(Paragraph(faq['answer'], styles['Normal']))
    elements.append(Spacer(1, 0.2*inch))
    
    # Add page break after every 4 questions for better readability
    if i % 4 == 0 and i < len(faqs):
        elements.append(PageBreak())

# Build PDF
doc.build(elements)
print(f"FAQ PDF generated successfully: {pdf_file}")
