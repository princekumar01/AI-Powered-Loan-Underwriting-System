// frontend/app.js
function clearUploadErrors() {
  const errorElements = document.querySelectorAll('[id^="error-"]');
  errorElements.forEach(el => {
    el.textContent = '';
    el.classList.add('hidden');
  });
}

const API_BASE = 'http://localhost:8006';


// ---------------------- Document Preview Helpers ----------------------
window.currentPreviewDocs = [];
window.currentPreviewIndex = 0;

// Helper function to get document type icon and color
function getDocTypeInfo(filename, extractedData) {
  const fname = (filename || '').toLowerCase();
  const docType = extractedData?.doc_type || extractedData?.document_type || '';
  
  if (fname.includes('pan') || docType.toLowerCase().includes('pan')) {
    return { icon: '🆔', label: 'PAN Card', color: '#8b5cf6', bg: 'linear-gradient(135deg, #f5f3ff, #ede9fe)' };
  } else if (fname.includes('aadhar') || fname.includes('aadhaar') || docType.toLowerCase().includes('aadhar')) {
    return { icon: '👤', label: 'Aadhaar', color: '#3b82f6', bg: 'linear-gradient(135deg, #eff6ff, #dbeafe)' };
  } else if (fname.includes('bank') || fname.includes('statement') || docType.toLowerCase().includes('bank')) {
    return { icon: '💳', label: 'Bank Statement', color: '#10b981', bg: 'linear-gradient(135deg, #f0fdf4, #dcfce7)' };
  } else if (fname.includes('salary') || fname.includes('payslip') || fname.includes('income')) {
    return { icon: '📊', label: 'Income Proof', color: '#f59e0b', bg: 'linear-gradient(135deg, #fffbeb, #fef3c7)' };
  } else if (fname.includes('property') || fname.includes('deed')) {
    return { icon: '🏘️', label: 'Property Doc', color: '#ec4899', bg: 'linear-gradient(135deg, #fdf2f8, #fce7f3)' };
  } else if (fname.includes('vehicle') || fname.includes('quotation')) {
    return { icon: '🚙', label: 'Vehicle Doc', color: '#06b6d4', bg: 'linear-gradient(135deg, #ecfeff, #cffafe)' };
  } else if (fname.includes('tax') || fname.includes('itr') || fname.includes('return')) {
    return { icon: '📈', label: 'Tax Returns', color: '#ef4444', bg: 'linear-gradient(135deg, #fef2f2, #fee2e2)' };
  }
  return { icon: '📋', label: 'Document', color: '#6b7280', bg: 'linear-gradient(135deg, #f9fafb, #f3f4f6)' };
}

function buildDocumentPreviewSection(documents, appId) {
  // Store for modal navigation
  window.currentPreviewDocs = documents || [];
  let html = `
    <div class="data-section" style="margin-bottom:16px;">
      <h4 style="color: #667eea;">📁 Document Previews</h4>
      <p class="small" style="margin-top:6px; margin-bottom:12px;">Click a card to view full document</p>
      <div style="display:flex;gap:16px;flex-wrap:wrap;">
  `;

  (documents || []).forEach((doc) => {
    if (!doc.preview_url) {
      console.warn('buildDocumentPreviewSection: Missing preview_url for document:', { filename: doc.filename, doc_id: doc.doc_id });
    }
    
    const thumb = doc.thumbnail_url || doc.preview_url || '';
    const docInfo = getDocTypeInfo(doc.filename, doc.extracted_json);
    
    // Enhanced card with professional styling
    const imgTag = thumb ? 
      `<img src="${thumb}" style="width:140px;height:180px;object-fit:cover;border-radius:12px;" loading="lazy" />` : 
      `<div style="width:140px;height:180px;display:flex;align-items:center;justify-content:center;background:${docInfo.bg};border-radius:12px;border:2px solid ${docInfo.color};"><span style="font-size:52px;">${docInfo.icon}</span></div>`;
    
    html += `
      <div style="width:160px;position:relative;cursor:pointer;transition:all 0.3s ease;" 
           onclick="openDocumentModal('${appId}','${doc.doc_id}')" 
           onmouseover="this.style.transform='translateY(-6px) scale(1.02)';this.style.boxShadow='0 16px 32px rgba(0,0,0,0.2)'" 
           onmouseout="this.style.transform='translateY(0) scale(1)';this.style.boxShadow='0 6px 16px rgba(0,0,0,0.1)'">
        
        <!-- Document Type Badge -->
        <div style="position:absolute;top:8px;left:8px;background:linear-gradient(135deg, ${docInfo.color}, ${docInfo.color}dd);color:white;padding:6px 10px;border-radius:8px;font-size:10px;font-weight:700;z-index:10;box-shadow:0 4px 12px rgba(0,0,0,0.25);backdrop-filter:blur(4px);">
          ${docInfo.icon} ${docInfo.label}
        </div>
        

        
        <!-- Image/Thumbnail -->
        <div style="border-radius:12px;overflow:hidden;box-shadow:0 6px 16px rgba(0,0,0,0.1);border:2px solid ${docInfo.color};position:relative;">
          ${imgTag}
          <!-- Translucent Icon Overlay -->
          <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:64px;opacity:0.15;filter:blur(1px);pointer-events:none;z-index:1;">
            ${docInfo.icon}
          </div>
        </div>
        
        <!-- Filename -->
        <div style="margin-top:10px;font-size:12px;font-weight:600;color:#374151;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;padding:0 4px;" title="${doc.filename}">
          ${doc.filename}
        </div>
        
        <!-- Quick Actions (shown on hover) -->
        <div style="position:absolute;bottom:50px;left:0;right:0;display:flex;gap:4px;justify-content:center;opacity:0;transition:opacity 0.2s ease;padding:0 8px;" 
             onmouseover="this.style.opacity='1'" 
             onmouseout="this.style.opacity='0'">
          <button onclick="event.stopPropagation();window.open('${doc.preview_url}?download=1','_blank')" 
                  style="background:rgba(102,126,234,0.95);color:white;border:none;padding:6px 10px;border-radius:6px;font-size:11px;cursor:pointer;font-weight:600;box-shadow:0 2px 8px rgba(0,0,0,0.3);" 
                  title="Download">
            ⬇️
          </button>
          <button onclick="event.stopPropagation();openDocumentModal('${appId}','${doc.doc_id}')" 
                  style="background:rgba(16,185,129,0.95);color:white;border:none;padding:6px 10px;border-radius:6px;font-size:11px;cursor:pointer;font-weight:600;box-shadow:0 2px 8px rgba(0,0,0,0.3);" 
                  title="View Full">
            👁️
          </button>
        </div>
      </div>
    `;
  });

  html += `</div></div>`;
  return html;
}

function openDocumentModal(appId, docId) {
  const docs = window.currentPreviewDocs || [];
  const idx = docs.findIndex(d => d.doc_id === docId);
  if (idx === -1) return alert('Document not found');
  window.currentPreviewIndex = idx;
  const doc = docs[idx];
  const url = doc.preview_url;
  
  console.log('openDocumentModal called:', { appId, docId, doc, url });

  // Modal overlay
  const overlay = document.createElement('div');
  overlay.className = 'doc-preview-overlay';
  overlay.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;z-index:2000;padding:20px;box-sizing:border-box;`;

  const container = document.createElement('div');
  container.style.cssText = 'background:white;border-radius:10px;max-width:1000px;width:100%;max-height:90vh;overflow:auto;position:relative;';

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #eef2ff;';
  header.innerHTML = `<div style="font-weight:600;color:#374151;">${doc.filename}</div>`;

  const actions = document.createElement('div');
  actions.innerHTML = `
    <button id="prev-doc-btn" style="margin-right:8px;">◀ Prev</button>
    <button id="next-doc-btn" style="margin-right:8px;">Next ▶</button>
    <button id="download-doc-btn" style="margin-right:8px;">⬇ Download</button>
    <button id="close-doc-btn">✕</button>
  `;
  header.appendChild(actions);

  const body = document.createElement('div');
  body.style.cssText = 'padding:16px;display:flex;justify-content:center;align-items:center;min-height:400px;';

  // Content placeholder
  const contentWrapper = document.createElement('div');
  contentWrapper.style.cssText = 'width:100%;max-width:920px;';

  body.appendChild(contentWrapper);
  container.appendChild(header);
  container.appendChild(body);
  overlay.appendChild(container);
  document.body.appendChild(overlay);

  // Close handler
  document.getElementById('close-doc-btn').addEventListener('click', () => closeDocumentModal(overlay));

  // Download
  document.getElementById('download-doc-btn').addEventListener('click', () => {
    const dlUrl = url + '?download=1';
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = doc.filename || '';
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  // Prev/Next
  document.getElementById('prev-doc-btn').addEventListener('click', () => {
    const newIndex = (window.currentPreviewIndex - 1 + docs.length) % docs.length;
    closeDocumentModal(overlay);
    openDocumentModal(appId, docs[newIndex].doc_id);
  });
  document.getElementById('next-doc-btn').addEventListener('click', () => {
    const newIndex = (window.currentPreviewIndex + 1) % docs.length;
    closeDocumentModal(overlay);
    openDocumentModal(appId, docs[newIndex].doc_id);
  });

  // Render content depending on type
  const lower = (doc.filename || '').toLowerCase();
  if (lower.endsWith('.pdf')) {
    // Use PDF.js to render first page into canvas
    if (window.pdfjsLib) {
      const canvas = document.createElement('canvas');
      contentWrapper.appendChild(canvas);
      console.log('Loading PDF from URL:', url);
      const loadingTask = window.pdfjsLib.getDocument(url);
      loadingTask.promise.then(pdf => {
        console.log('PDF loaded successfully:', pdf);
        pdf.getPage(1).then(page => {
          const viewport = page.getViewport({ scale: 1.5 });
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          const ctx = canvas.getContext('2d');
          const renderContext = { canvasContext: ctx, viewport: viewport };
          page.render(renderContext);
          console.log('PDF page rendered successfully');
        });
      }).catch(err => {
        console.error('PDF.js error:', err);
        contentWrapper.innerHTML = `<div style="padding:16px;color:#6b7280;">Failed to load PDF preview. URL: ${url} | Error: ${err.message || err} <a href="${url}" target="_blank">Open in new tab</a></div>`;
      });
    } else {
      console.warn('PDF.js library not available, using iframe fallback');
      // Fallback to iframe if PDF.js not available
      contentWrapper.innerHTML = `<iframe src="${url}#toolbar=0" style="width:100%;height:600px;border:none;"></iframe>`;
    }
  } else if (lower.match(/\.(png|jpg|jpeg|gif|bmp|webp)$/)) {
    console.log('Loading image from URL:', url);
    const img = document.createElement('img');
    img.src = url;
    img.style.maxWidth = '100%';
    img.style.maxHeight = '80vh';
    img.alt = doc.filename || 'Document';
    img.onerror = () => {
      console.error('Image load failed:', { url, filename: doc.filename });
      contentWrapper.innerHTML = `<div style="padding:16px;color:#d32f2f;">Failed to load image. URL: ${url}</div>`;
    };
    img.onload = () => console.log('Image loaded successfully:', url);
    contentWrapper.appendChild(img);
  } else {
    console.log('Unknown file type, showing download link:', doc.filename);
    // Other types - provide download link / inline attempt
    contentWrapper.innerHTML = `<div style="padding:16px;color:#6b7280;">Preview not available for this file type. <a href="${url}?download=1">Download</a></div>`;
  }

  // Close on overlay click
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeDocumentModal(overlay); });

  // Close on Escape
  const escHandler = (e) => { if (e.key === 'Escape') { closeDocumentModal(overlay); document.removeEventListener('keydown', escHandler); } };
  document.addEventListener('keydown', escHandler);
}

function closeDocumentModal(overlay) {
  try { document.body.removeChild(overlay); } catch(e){}
}

// Loan type to mandatory documents mapping
const MANDATORY_DOCS = {
  personal: [
    { label: 'ID Proof (PAN/Aadhaar/Passport)', key: 'id_proof' },
    { label: 'Address Proof', key: 'address_proof' },
    { label: 'Last 3 Months Bank Statement', key: 'bank_statement' }
  ],
  home: [
    { label: 'ID Proof', key: 'id_proof' },
    { label: 'Address Proof', key: 'address_proof' },
    { label: 'Property Documents', key: 'property_docs' },
    { label: 'Income Proof', key: 'income_proof' },
    { label: 'IT Returns (Last 2 Years)', key: 'it_returns' }
  ],
  auto: [
    { label: 'ID Proof', key: 'id_proof' },
    { label: 'Address Proof', key: 'address_proof' },
    { label: 'Vehicle Quotation/Invoice', key: 'vehicle_docs' },
    { label: 'Bank Statements', key: 'bank_statement' }
  ]
};

const el = (id) => document.getElementById(id);

let currentApplicationId = null;
let mandatoryFiles = {};
let optionalFiles = [];
let uploadedDocs = [];
let allApplications = [];
let currentPage = 1;
const applicationsPerPage = 8;
let userCreditScore = Math.floor(Math.random() * (950 - 300 + 1)) + 300;

// Landing Page Functions
function showMainPortal() {
  document.getElementById('landing-page').style.display = 'none';
  document.getElementById('main-portal').style.display = 'block';
  document.body.style.padding = '24px';
}

function showLandingPage() {
  document.getElementById('landing-page').style.display = 'block';
  document.getElementById('main-portal').style.display = 'none';
  document.body.style.padding = '0';
  window.scrollTo(0, 0);
}

// Make functions globally accessible
window.showMainPortal = showMainPortal;
window.showLandingPage = showLandingPage;

document.addEventListener('DOMContentLoaded', () => {
  const custChoiceEl = el('customer-choice');
  if (custChoiceEl) {
    custChoiceEl.addEventListener('click', (e) => {
      e.preventDefault();
      el('landing-cards').classList.add('hidden');
      el('customer-flow').classList.remove('hidden');
      showCustomerOptions();
      
      // Show chatbot button in customer portal
      const chatbotBtn = document.getElementById('chatbot-toggle');
      if (chatbotBtn) chatbotBtn.style.display = 'flex';
    });
  }

  const adminChoiceEl = el('admin-choice');
  if (adminChoiceEl) {
    adminChoiceEl.addEventListener('click', (e) => {
      e.preventDefault();
      el('landing-cards').classList.add('hidden');
      el('admin-flow').classList.remove('hidden');
      const mainHeadingEl = document.getElementById('main-heading');
      if (mainHeadingEl) {
        mainHeadingEl.classList.add('hidden');
      }
      loadApplications();
    });
  }

  const loanTypeEl = el('loan-type');
  if (loanTypeEl) loanTypeEl.addEventListener('change', onLoanTypeChange);

  const submitAppBtn = el('submit-app-btn');
  if (submitAppBtn) submitAppBtn.addEventListener('click', createUploadAndSubmit);

  const backHomeBtn = el('back-to-home-btn');
  if (backHomeBtn) backHomeBtn.addEventListener('click', backToHome);

  const backHomeAdminBtn = el('back-to-home-admin');
  if (backHomeAdminBtn) backHomeAdminBtn.addEventListener('click', backToHome);

  const applyLoanBtn = el('apply-loan-btn');
  if (applyLoanBtn) applyLoanBtn.addEventListener('click', showApplySection);

  const trackAppBtn = el('track-app-btn');
  if (trackAppBtn) trackAppBtn.addEventListener('click', showTrackSection);

  const trackBtn = el('track-btn');
  if (trackBtn) trackBtn.addEventListener('click', trackApplication);
  
  // Add Enter key support for tracking input
  const trackInput = el('track-app-id');
  if (trackInput) {
    trackInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        trackApplication();
      }
    });
  }

  const backToCustomerBtn = el('back-to-customer-options');
  if (backToCustomerBtn) backToCustomerBtn.addEventListener('click', showCustomerOptions);

  const backToHomeCustomerBtn = el('back-to-home-customer');
  if (backToHomeCustomerBtn) backToHomeCustomerBtn.addEventListener('click', backToHome);

  const backToListBtn = el('back-to-list-btn');
  if (backToListBtn) backToListBtn.addEventListener('click', backToList);

  const optionalFilesEl = el('optional-files');
  if (optionalFilesEl) optionalFilesEl.addEventListener('change', onOptionalFilesChange);

  const validateDocsBtn = el('validate-documents-btn');
  if (validateDocsBtn) validateDocsBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    await performValidateDocuments();
  });

  // Loan Calculator event listeners
  const calculateLoanBtn = el('calculate-max-loan-btn');
  if (calculateLoanBtn) calculateLoanBtn.addEventListener('click', showLoanCalculator);

  const calculateBtn = el('calculate-btn');
  if (calculateBtn) calculateBtn.addEventListener('click', calculateMaxLoan);

  const backFromCalculatorBtn = el('back-from-calculator');
  if (backFromCalculatorBtn) backFromCalculatorBtn.addEventListener('click', showCustomerOptions);

});

function backToHome() {
  el('customer-flow').classList.add('hidden');
  el('admin-flow').classList.add('hidden');
  el('landing-cards').classList.remove('hidden');
  const mainHeading = document.getElementById('main-heading');
  if (mainHeading) mainHeading.classList.remove('hidden');
  resetForm();
  if (el('track-app-id')) el('track-app-id').value = '';
  if (el('track-result')) el('track-result').classList.add('hidden');
  
  // Hide chatbot when going back to home
  const chatbotBtn = document.getElementById('chatbot-toggle');
  const chatbotPanel = document.getElementById('chatbot-panel');
  if (chatbotBtn) chatbotBtn.style.display = 'none';
  if (chatbotPanel) chatbotPanel.classList.remove('open');
}

function showCustomerOptions() {
  el('apply-section').classList.add('hidden');
  el('track-section').classList.add('hidden');
  el('calculator-section').classList.add('hidden');
  if (el('track-app-id')) el('track-app-id').value = '';
  if (el('track-result')) el('track-result').classList.add('hidden');
  if (el('calculator-results')) el('calculator-results').classList.add('hidden');
  resetForm();
  resetCalculator();
  
  // Show chatbot button in customer portal
  const chatbotBtn = document.getElementById('chatbot-toggle');
  if (chatbotBtn) chatbotBtn.style.display = 'flex';
}

function showApplySection() {
  el('apply-section').classList.remove('hidden');
  el('track-section').classList.add('hidden');
}

function showTrackSection() {
  el('track-section').classList.remove('hidden');
  el('apply-section').classList.add('hidden');
  el('calculator-section').classList.add('hidden');
}

function showLoanCalculator() {
  el('calculator-section').classList.remove('hidden');
  el('apply-section').classList.add('hidden');
  el('track-section').classList.add('hidden');
  resetCalculator();
}

function resetCalculator() {
  if (el('calc-monthly-income')) el('calc-monthly-income').value = '';
  if (el('calc-existing-emis')) el('calc-existing-emis').value = '0';
  if (el('calc-loan-type')) el('calc-loan-type').value = 'personal';
  if (el('calc-tenure')) el('calc-tenure').value = '';
  if (el('calculator-results')) el('calculator-results').classList.add('hidden');
  if (el('calc-validation-error')) el('calc-validation-error').classList.add('hidden');
}

async function calculateMaxLoan() {
  const monthlyIncome = parseFloat(el('calc-monthly-income').value);
  const existingEmis = parseFloat(el('calc-existing-emis').value) || 0;
  const loanType = el('calc-loan-type').value;
  const tenureMonths = el('calc-tenure').value ? parseInt(el('calc-tenure').value) : null;
  const creditScoreRaw = el('calc-credit-score') ? el('calc-credit-score').value : '';
  const creditScore = creditScoreRaw ? parseInt(creditScoreRaw) : null;
  const employmentType = el('calc-employment-type') ? el('calc-employment-type').value : 'salaried';
  
  // Validation
  if (!monthlyIncome || monthlyIncome <= 0) {
    showCalculatorError('Please enter a valid monthly income');
    return;
  }

  if (creditScore !== null && (isNaN(creditScore) || creditScore < 300 || creditScore > 900)) {
    showCalculatorError('Please enter a valid credit score between 300 and 900, or leave blank.');
    return;
  }
  
  if (existingEmis < 0) {
    showCalculatorError('Existing EMIs cannot be negative');
    return;
  }
  
  if (existingEmis >= monthlyIncome) {
    showCalculatorError('Existing EMIs cannot exceed monthly income');
    return;
  }
  
  hideCalculatorError();
  
  // Show loading state
  const resultsEl = el('calculator-results');
  resultsEl.innerHTML = `
    <div style="text-align: center; padding: 40px;">
      <div class="loader" style="margin: 0 auto;"></div>
      <p style="margin-top: 20px; color: #667eea; font-weight: 600;">Calculating your maximum loan amount...</p>
      <p class="small" style="color: #6b7280; margin-top: 8px;">AI is analyzing your financial profile</p>
    </div>
  `;
  resultsEl.classList.remove('hidden');
  
  // Disable calculate button
  el('calculate-btn').disabled = true;
  
  try {
    const payload = {
      monthly_income: monthlyIncome,
      existing_emis: existingEmis,
      loan_type: loanType,
      employment_type: employmentType,
      credit_score: creditScore
    };
    
    if (tenureMonths) {
      payload.tenure_months = tenureMonths;
    }
    
    const resp = await fetch(`${API_BASE}/calculate-max-loan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!resp.ok) {
      const errorText = await resp.text();
      throw new Error(errorText || 'Failed to calculate loan amount');
    }
    
    const result = await resp.json();
    displayCalculationResults(result);
    
  } catch (error) {
    console.error('Error:', error);
    resultsEl.innerHTML = `
      <div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 8px; padding: 20px; text-align: center;">
        <h4 style="color: #ef4444; margin-top: 0;">❌ Calculation Error</h4>
        <p style="color: #991b1b; margin-bottom: 12px;">${error.message}</p>
        <p class="small" style="color: #6b7280;">Please check your inputs and try again. Make sure the backend server is running.</p>
      </div>
    `;
  } finally {
    el('calculate-btn').disabled = false;
  }
}

function displayCalculationResults(result) {
  console.log('displayCalculationResults called with:', result);

  const resultsEl = el('calculator-results');

  // Handle case where user is not eligible
  if (!result.is_eligible) {
    const insights = result.llm_insights || {};
    const explanation = insights.explanation || 'Based on your financial information, you are currently not eligible for a loan with the provided details.';
    const recommendations = Array.isArray(insights.recommendations) ? insights.recommendations : [
      'Consider increasing your monthly income',
      'Reduce existing monthly obligations',
      'Improve your credit score',
      'Contact us for personalized guidance'
    ];

    resultsEl.innerHTML = `
      <div style="background: #fef2f2; border: 2px solid #ef4444; border-radius: 12px; padding: 24px;">
        <h3 style="color: #ef4444; margin-top: 0;">❌ Currently Not Eligible</h3>
        <p style="color: #991b1b; margin-bottom: 20px;">${explanation}</p>

        <div style="background: white; border-radius: 8px; padding: 16px; margin-top: 16px;">
          <h4 style="color: #374151; margin-top: 0;">💡 How to Improve Your Eligibility:</h4>
          <ul style="margin: 0; padding-left: 20px; color: #6b7280;">
            ${recommendations.map(rec => `<li style="margin-bottom: 8px;">${rec}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
    return;
  }

  const insights = result.llm_insights || {};
  
  // Calculate total amount to be paid
  const totalAmountMax = result.max_monthly_emi * result.tenure_months;
  const totalInterestMax = totalAmountMax - result.max_loan_amount;
  const totalAmountRec = result.recommended_monthly_emi * result.tenure_months;
  const totalInterestRec = totalAmountRec - result.recommended_loan_amount;
  
  let html = `
    <div style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05)); padding: 24px; border-radius: 16px; border: 2px solid rgba(102, 126, 234, 0.2); box-shadow: 0 8px 24px rgba(102, 126, 234, 0.15);">
      <h3 style="color: #667eea; margin-top: 0; margin-bottom: 24px; font-size: 1.6rem; text-align: center;">🎉 Your Loan Eligibility Results</h3>
      
      <!-- Amount Comparison Cards -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px;">
        <!-- Recommended Amount Card -->
        <div style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 24px; border-radius: 12px; box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3); position: relative; overflow: hidden;">
          <div style="position: absolute; top: -20px; right: -20px; font-size: 100px; opacity: 0.1;">✓</div>
          <div style="position: relative; z-index: 1;">
            <div style="font-size: 14px; opacity: 0.9; margin-bottom: 8px;">Maximum Eligible Amount</div>
            <div style="font-size: 2.2rem; font-weight: 700; margin-bottom: 12px;">₹${result.recommended_loan_amount.toLocaleString('en-IN')}</div>
            <div style="font-size: 13px; opacity: 0.9;">Monthly EMI: ₹${result.recommended_monthly_emi.toLocaleString('en-IN')}</div>
            <div style="font-size: 13px; opacity: 0.9;">DTI Ratio: ${(result.recommended_dti_ratio * 100).toFixed(1)}%</div>
          </div>
        </div>
        
        <!-- Maximum Amount Card -->
        <div style="background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 24px; border-radius: 12px; box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3); position: relative; overflow: hidden;">
          <div style="position: absolute; top: -20px; right: -20px; font-size: 100px; opacity: 0.1;">💰</div>
          <div style="position: relative; z-index: 1;">
            <div style="font-size: 14px; opacity: 0.9; margin-bottom: 8px;">Recommended Amount</div>
            <div style="font-size: 2.2rem; font-weight: 700; margin-bottom: 12px;">₹${result.max_loan_amount.toLocaleString('en-IN')}</div>
            <div style="font-size: 13px; opacity: 0.9;">Monthly EMI: ₹${result.max_monthly_emi.toLocaleString('en-IN')}</div>
            <div style="font-size: 13px; opacity: 0.9;">DTI Ratio: ${(result.max_dti_ratio * 100).toFixed(1)}%</div>
          </div>
        </div>
      </div>
      
      <!-- Detailed Loan Information Table -->
      <div style="background: white; border-radius: 12px; padding: 20px; margin-bottom: 20px; border: 1px solid rgba(102, 126, 234, 0.2);">
        <h4 style="color: #667eea; margin-top: 0; margin-bottom: 16px;">📊 Loan Details Comparison</h4>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #f9fafb; border-bottom: 2px solid #e5e7eb;">
              <th style="padding: 12px; text-align: left; font-weight: 600; color: #374151; border-right: 1px solid #e5e7eb;">Details</th>
              <th style="padding: 12px; text-align: center; font-weight: 600; color: #667eea;">Maximum Loan</th>
              <th style="padding: 12px; text-align: center; font-weight: 600; color: #10b981;">Recommended Loan</th>
            </tr>
          </thead>
          <tbody>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 12px; font-weight: 600; color: #374151; border-right: 1px solid #e5e7eb;">Loan Amount</td>
              <td style="padding: 12px; text-align: center; font-weight: 700; color: #10b981;">₹${result.recommended_loan_amount.toLocaleString('en-IN')}</td>
              <td style="padding: 12px; text-align: center; font-weight: 700; color: #667eea;">₹${result.max_loan_amount.toLocaleString('en-IN')}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 12px; font-weight: 600; color: #374151; border-right: 1px solid #e5e7eb;">Monthly EMI</td>
              <td style="padding: 12px; text-align: center; color: #374151;">₹${result.recommended_monthly_emi.toLocaleString('en-IN')}</td>
              <td style="padding: 12px; text-align: center; color: #374151;">₹${result.max_monthly_emi.toLocaleString('en-IN')}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 12px; font-weight: 600; color: #374151; border-right: 1px solid #e5e7eb;">Loan Tenure</td>
              <td style="padding: 12px; text-align: center; color: #374151;" colspan="2">${result.tenure_years} years (${result.tenure_months} months)</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 12px; font-weight: 600; color: #374151; border-right: 1px solid #e5e7eb;">Interest Rate</td>
              <td style="padding: 12px; text-align: center; color: #374151;" colspan="2">${(result.interest_rate * 100).toFixed(2)}% per annum</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 12px; font-weight: 600; color: #374151; border-right: 1px solid #e5e7eb;">Total Interest Payable</td>
              <td style="padding: 12px; text-align: center; color: #ef4444;">₹${totalInterestRec.toLocaleString('en-IN')}</td>
              <td style="padding: 12px; text-align: center; color: #ef4444;">₹${totalInterestMax.toLocaleString('en-IN')}</td>
            </tr>
            <tr style="background: #f9fafb;">
              <td style="padding: 12px; font-weight: 700; color: #374151; border-right: 1px solid #e5e7eb;">Total Amount Payable</td>
              <td style="padding: 12px; text-align: center; font-weight: 700; color: #374151;">₹${totalAmountRec.toLocaleString('en-IN')}</td>
              <td style="padding: 12px; text-align: center; font-weight: 700; color: #374151;">₹${totalAmountMax.toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>
      </div>
      
      
      <!-- AI Suggestions Section -->
      ${result.llm_insights && result.llm_insights.recommendations ? `
      <div style="background: linear-gradient(135deg, rgba(245, 158, 11, 0.08), rgba(217, 119, 6, 0.06)); border: 2px solid rgba(245, 158, 11, 0.3); border-radius: 12px; padding: 24px; margin-top: 24px;">
        <h4 style="color: #f59e0b; margin-top: 0; margin-bottom: 16px; font-size: 1.2rem; display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.5rem;">🤖</span>
          AI Recommendations
        </h4>
        <div style="background: white; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
          <p style="color: #374151; line-height: 1.6; margin: 0; font-size: 14px;">${result.llm_insights.explanation || 'Based on your financial profile, here are our recommendations:'}</p>
        </div>
        <div style="background: white; border-radius: 8px; padding: 16px;">
          <h5 style="color: #f59e0b; margin-top: 0; margin-bottom: 12px; font-size: 1rem;">💡 Personalized Suggestions:</h5>
          <ul style="margin: 0; padding-left: 20px; color: #374151; line-height: 1.8;">
            ${result.llm_insights.recommendations.map(rec => `<li style="margin-bottom: 8px;">${rec}</li>`).join('')}
          </ul>
        </div>
      </div>
      ` : ''}
      

      <!-- Financial Summary -->
      <div style="background: white; border-radius: 12px; padding: 20px; margin-bottom: 20px; border: 1px solid rgba(102, 126, 234, 0.2);">
        <h4 style="color: #667eea; margin-top: 0; margin-bottom: 16px;">💰 Your Financial Summary</h4>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div style="background: #f0f9ff; padding: 16px; border-radius: 8px; border-left: 4px solid #0ea5e9;">
            <div style="font-size: 13px; color: #6b7280; margin-bottom: 4px;">Monthly Income</div>
            <div style="font-size: 1.5rem; font-weight: 700; color: #0369a1;">₹${result.calculation_breakdown.gross_income.toLocaleString('en-IN')}</div>
          </div>
          <div style="background: #fef2f2; padding: 16px; border-radius: 8px; border-left: 4px solid #ef4444;">
            <div style="font-size: 13px; color: #6b7280; margin-bottom: 4px;">Existing EMIs</div>
            <div style="font-size: 1.5rem; font-weight: 700; color: #dc2626;">₹${result.calculation_breakdown.existing_obligations.toLocaleString('en-IN')}</div>
          </div>
          <div style="background: #f0fdf4; padding: 16px; border-radius: 8px; border-left: 4px solid #10b981;">
            <div style="font-size: 13px; color: #6b7280; margin-bottom: 4px;">Available for New EMI</div>
            <div style="font-size: 1.5rem; font-weight: 700; color: #059669;">₹${result.calculation_breakdown.available_for_emi.toLocaleString('en-IN')}</div>
          </div>
          <div style="background: #fffbeb; padding: 16px; border-radius: 8px; border-left: 4px solid #f59e0b;">
            <div style="font-size: 13px; color: #6b7280; margin-bottom: 4px;">Remaining After EMI</div>
            <div style="font-size: 1.5rem; font-weight: 700; color: #d97706;">₹${(result.calculation_breakdown.gross_income - result.calculation_breakdown.existing_obligations - result.recommended_monthly_emi).toLocaleString('en-IN')}</div>
          </div>
        </div>
      </div>
      
      <!-- Action Buttons -->
      <div style="display: flex; gap: 12px; justify-content: center; margin-top: 24px; flex-wrap: wrap;">
        <button onclick="applyWithCalculatedAmount(${result.recommended_loan_amount}, '${result.loan_type}')" style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 14px 28px; border: none; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 15px; box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3); transition: all 0.3s ease;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 24px rgba(16, 185, 129, 0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 16px rgba(16, 185, 129, 0.3)'">
          ✓ Apply for ₹${result.max_loan_amount.toLocaleString('en-IN')}
        </button>
        <button onclick="resetCalculator(); el('calc-monthly-income').focus();" style="background: #667eea; color: white; padding: 14px 28px; border: none; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 15px;">
          🔄 Recalculate
        </button>
      </div>
    </div>
  `;
  
  resultsEl.innerHTML = html;
  
  // Scroll to results
  resultsEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function applyWithCalculatedAmount(loanAmount, loanType) {
  // Switch to apply section
  el('calculator-section').classList.add('hidden');
  el('apply-section').classList.remove('hidden');
  
  // Pre-fill loan type and amount
  el('loan-type').value = loanType;
  el('loan-amount').value = loanAmount;
  
  // Trigger loan type change to show form
  el('loan-type').dispatchEvent(new Event('change'));
  
  // Scroll to top of form
  el('apply-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  
  // Focus on name field
  setTimeout(() => {
    el('name').focus();
  }, 500);
}

function showCalculatorError(message) {
  const errorEl = el('calc-validation-error');
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
  errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideCalculatorError() {
  el('calc-validation-error').classList.add('hidden');
}

function backToList() {
  el('app-detail').classList.add('hidden');
  el('apps-list').classList.remove('hidden');
  loadApplications();
}

function resetForm() {
  el('loan-type').value = '';
  el('name').value = '';
  el('email').value = '';
  el('loan-amount').value = '';
  el('reason').value = '';
  el('optional-files').value = '';
  el('status').textContent = '';
  el('app-form').classList.add('hidden');
  el('back-to-home-btn').classList.add('hidden');
  el('validation-error').classList.add('hidden');
  
  // Re-enable form inputs
  el('name').disabled = false;
  el('email').disabled = false;
  el('loan-type').disabled = false;
  el('loan-amount').disabled = false;
  el('reason').disabled = false;
  el('submit-app-btn').disabled = false;
  document.querySelectorAll('input[type="file"]').forEach(input => input.disabled = false);
  
  currentApplicationId = null;
  mandatoryFiles = {};
  optionalFiles = [];
  uploadedDocs = [];
}

function onLoanTypeChange(e) {
  const loanType = e.target.value;
  if (!loanType) {
    el('app-form').classList.add('hidden');
    return;
  }
  
  el('app-form').classList.remove('hidden');
  mandatoryFiles = {};
  
  const container = el('mandatory-uploads');
  container.innerHTML = '';
  
  const docs = MANDATORY_DOCS[loanType];
  docs.forEach(doc => {
    const row = document.createElement('div');
    row.className = 'file-upload-row';
    row.innerHTML = `
      <label>${doc.label}<span class="required">*</span></label>
      <input type="file" id="file-${doc.key}" accept=".pdf" data-key="${doc.key}" />
      <div id="status-${doc.key}" class="file-status pending">Not uploaded</div>
    `;
    container.appendChild(row);
    
    const input = row.querySelector('input');
    input.addEventListener('change', (e) => onMandatoryFileChange(e, doc.key));
  });
}

function onMandatoryFileChange(e, key) {
  const file = e.target.files[0];
  const statusEl = el(`status-${key}`);
  
  if (file) {
    mandatoryFiles[key] = file;
    statusEl.textContent = `✓ ${file.name} selected`;
    statusEl.className = 'file-status';
  } else {
    delete mandatoryFiles[key];
    statusEl.textContent = 'Not uploaded';
    statusEl.className = 'file-status pending';
  }
}

function onOptionalFilesChange(e) {
  optionalFiles = Array.from(e.target.files);
  const statusEl = el('optional-status');
  
  if (optionalFiles.length > 0) {
    statusEl.textContent = `✓ ${optionalFiles.length} file(s) selected`;
    statusEl.className = 'file-status';
  } else {
    statusEl.textContent = '';
    statusEl.className = 'file-status pending';
  }
}

function validateMandatoryFiles() {
  const loanType = el('loan-type').value;
  const required = MANDATORY_DOCS[loanType];
  const missing = [];
  
  required.forEach(doc => {
    if (!mandatoryFiles[doc.key]) {
      missing.push(doc.label);
    }
  });
  
  return missing;
}

async function createUploadAndSubmit() {
  const name = el('name').value.trim();
  const email = el('email').value.trim();
  const loan_type = el('loan-type').value;
  const loan_amount = Number(el('loan-amount').value);
  const reason = el('reason').value.trim();

  if (!name || !email || !loan_type || !loan_amount) {
    showError('Please fill in all required fields (Name, Email, Loan Type, Loan Amount)');
    return;
  }

  const missing = validateMandatoryFiles();
  if (missing.length > 0) {
    showError(`Please upload all mandatory documents:\n• ${missing.join('\n• ')}`);
    return;
  }

  // Use the credit score generated on page load
  const creditScore = userCreditScore;
  
  // Display credit score
  const scoreColor = creditScore >= 100 ? '#10b981' : '#ef4444';
  const scoreStatus = creditScore >= 100 ? '✓ Eligible' : '✗ Not Eligible';
  
  const scoreModal = `
    <div id="credit-score-modal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 2000; display: flex; align-items: center; justify-content: center;">
      <div style="background: white; border-radius: 16px; padding: 40px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,0.3); max-width: 450px; margin: 20px;">
        <div style="font-size: 80px; color: ${scoreColor}; margin-bottom: 20px;">${creditScore >= 100 ? '✓' : '✗'}</div>
        <h2 style="color: #374151; margin: 0 0 16px 0; font-size: 1.8rem; font-weight: 700;">Your Credit Score</h2>
        <div style="background: linear-gradient(135deg, ${scoreColor}20, ${scoreColor}10); padding: 24px; border-radius: 12px; margin: 20px 0; border: 2px solid ${scoreColor};">
          <div style="font-size: 3rem; font-weight: 700; color: ${scoreColor}; margin-bottom: 8px;">${creditScore}</div>
          <div style="font-size: 1.2rem; font-weight: 600; color: ${scoreColor};">${scoreStatus}</div>
        </div>
        <p style="color: #6b7280; margin: 0 0 24px 0; line-height: 1.6; font-size: 14px;">
          ${creditScore >= 100 ? 
            'Congratulations! Your credit score meets our requirements. Click Continue to proceed with your application.' : 
            `Your credit score is below the minimum requirement of 650. We cannot proceed with your loan application at this time. Please work on improving your credit score and reapply later.`}
        </p>
        ${creditScore >= 100 ? 
          `<button onclick="proceedWithApplication(${creditScore})" style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 14px 32px; border: none; border-radius: 10px; cursor: pointer; font-size: 16px; font-weight: 600; box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3); margin-right: 12px;">Continue Application</button>` :
          ''}
        <button onclick="closeCreditScoreModal()" style="background: ${creditScore >= 100 ? '#6b7280' : '#ef4444'}; color: white; padding: 14px 32px; border: none; border-radius: 10px; cursor: pointer; font-size: 16px; font-weight: 600;">${creditScore >= 100 ? 'Cancel' : 'Close'}</button>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', scoreModal);
  
  // Store data for later use
  window.pendingApplicationData = { name, email, loan_type, loan_amount, reason, creditScore };

}

window.closeCreditScoreModal = function() {
  const modal = document.getElementById('credit-score-modal');
  if (modal) modal.remove();
};

window.proceedWithApplication = async function(creditScore) {
  closeCreditScoreModal();
  
  const { name, email, loan_type, loan_amount, reason } = window.pendingApplicationData;
  
  hideError();
  clearUploadErrors();
  el('status').textContent = 'Creating application...';
  el('submit-app-btn').disabled = true;

  try {
    const createResp = await fetch(`${API_BASE}/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, loan_type, loan_amount, reason })
    });

    if (!createResp.ok) {
      const err = await createResp.text();
      throw new Error('Failed to create application: ' + err);
    }

    const created = await createResp.json();
    currentApplicationId = created.application_id;
    el('status').textContent = `Application created (${currentApplicationId}). Uploading documents...`;

    uploadedDocs = [];
    let uploadCount = 0;
    const totalFiles = Object.keys(mandatoryFiles).length + optionalFiles.length;

    for (const [key, file] of Object.entries(mandatoryFiles)) {
      const form = new FormData();
      form.append('file', file);
      
      const uploadResp = await fetch(`${API_BASE}/applications/${currentApplicationId}/upload`, {
        method: 'POST',
        body: form
      });

      if (!uploadResp.ok) {
        const txt = await uploadResp.text();
        console.error(`Failed to upload ${file.name}:`, txt);
        const errorEl = el(`error-${key}`);
        if(errorEl) {
          errorEl.textContent = `Error: ${txt}`;
          errorEl.classList.remove('hidden');
        }
        continue;
      }

      const json = await uploadResp.json();
      uploadedDocs.push({ doc_id: json.doc_id, filename: file.name, type: 'mandatory' });
      uploadCount++;
      el('status').textContent = `Uploading... ${uploadCount}/${totalFiles} files`;
      
      const statusEl = el(`status-${key}`);
      statusEl.textContent = `✓ Uploaded successfully`;
      statusEl.className = 'file-status';
      
      const errorEl = el(`error-${key}`);
      if(errorEl) {
        errorEl.classList.add('hidden');
        errorEl.textContent = '';
      }
    }

    for (const file of optionalFiles) {
      const form = new FormData();
      form.append('file', file);
      
      const uploadResp = await fetch(`${API_BASE}/applications/${currentApplicationId}/upload`, {
        method: 'POST',
        body: form
      });

      if (!uploadResp.ok) {
        const txt = await uploadResp.text();
        console.error(`Failed to upload ${file.name}:`, txt);
        continue;
      }

      const json = await uploadResp.json();
      uploadedDocs.push({ doc_id: json.doc_id, filename: file.name, type: 'optional' });
      uploadCount++;
      el('status').textContent = `Uploading... ${uploadCount}/${totalFiles} files`;
    }

    el('status').textContent = 'Submitting application...';

    const submitResp = await fetch(`${API_BASE}/applications/${currentApplicationId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ doc_ids: uploadedDocs.map(d => d.doc_id) })
    });

    if (!submitResp.ok) {
      const txt = await submitResp.text();
      throw new Error('Failed to submit: ' + txt);
    }

    showSuccessModal(currentApplicationId);
    
  } catch (error) {
    console.error('Error:', error);
    showError('Error: ' + error.message + '\n\nMake sure the backend is running on http://localhost:8000');
    el('submit-app-btn').disabled = false;
  }
}

function showError(message) {
  const errorEl = el('validation-error');
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
  errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideError() {
  el('validation-error').classList.add('hidden');
}

async function loadApplications() {
  el('apps-list').classList.remove('hidden');
  el('app-detail').classList.add('hidden');
  currentPage = 1;
  
  try {
    const resp = await fetch(`${API_BASE}/applications`);
    if (!resp.ok) {
      showBackendError();
      return;
    }
    
    allApplications = await resp.json();
    renderStatsDashboard(allApplications);
    renderApplicationsTable(allApplications);
  } catch (error) {
    console.error('Error:', error);
    showBackendError();
  }
}

function showBackendError() {
  el('apps-list').innerHTML = `
    <div style="text-align: center; padding: 60px 20px; background: linear-gradient(135deg, rgba(239, 68, 68, 0.05), rgba(220, 38, 38, 0.05)); border-radius: 12px; border: 2px solid rgba(239, 68, 68, 0.2);">
      <div style="font-size: 48px; color: #ef4444; margin-bottom: 20px;">⚠️</div>
      <h3 style="color: #ef4444; margin-bottom: 16px;">Backend Server Not Running</h3>
      <p style="color: #6b7280; margin-bottom: 24px; line-height: 1.6;">The backend server needs to be started to load applications. Please follow these steps:</p>
      
      <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: left; border: 1px solid #e5e7eb;">
        <h4 style="color: #374151; margin-top: 0;">🚀 Start the Backend Server:</h4>
        <ol style="color: #6b7280; line-height: 1.8; margin: 0; padding-left: 20px;">
          <li>Open a new terminal/command prompt</li>
          <li>Navigate to the backend directory:<br><code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-family: monospace;">cd "loan underwriting\\backend"</code></li>
          <li>Install dependencies (if not done):<br><code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-family: monospace;">pip install -r requirements.txt</code></li>
          <li>Start the server:<br><code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-family: monospace;">uvicorn app.main:app --reload --host 0.0.0.0 --port 8000</code></li>
          <li>Wait for "Application startup complete" message</li>
          <li>Refresh this page</li>
        </ol>
      </div>
      
      <button onclick="loadApplications()" style="background: #ef4444; color: white; padding: 12px 24px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; margin-top: 16px;">
        🔄 Retry Connection
      </button>
    </div>
  `;
}

function renderStatsDashboard(applications) {
  const total = applications.length;
  const pending = applications.filter(app => app.status === 'pending' || app.status === 'counter_offered').length;
  const approved = applications.filter(app => app.status === 'approved' || app.status === 'counter_offer_accepted').length;
  const rejected = applications.filter(app => app.status === 'rejected' || app.status === 'counter_offer_rejected').length;
  
  const statsHTML = `
    <div style="background: transparent; color: #667eea; padding: 20px; border-radius: 12px; text-align: center; box-shadow: rgba(50, 50, 93, 0.25) 0px 6px 12px -2px, rgba(0, 0, 0, 0.3) 0px 3px 7px -3px;">
      <div style="font-size: 2rem; font-weight: 700; margin-bottom: 8px;">${total}</div>
      <div style="font-size: 14px; opacity: 0.9;">Total Applications</div>
    </div>
    <div style="background: transparent; color: #f59e0b; padding: 20px; border-radius: 12px; text-align: center; box-shadow: rgba(50, 50, 93, 0.25) 0px 6px 12px -2px, rgba(0, 0, 0, 0.3) 0px 3px 7px -3px;">
      <div style="font-size: 2rem; font-weight: 700; margin-bottom: 8px;">${pending}</div>
      <div style="font-size: 14px; opacity: 0.9;">Pending Review</div>
    </div>
    <div style="background: transparent; color: #10b981; padding: 20px; border-radius: 12px; text-align: center; box-shadow: rgba(50, 50, 93, 0.25) 0px 6px 12px -2px, rgba(0, 0, 0, 0.3) 0px 3px 7px -3px;">
      <div style="font-size: 2rem; font-weight: 700; margin-bottom: 8px;">${approved}</div>
      <div style="font-size: 14px; opacity: 0.9;">Approved</div>
    </div>
    <div style="background: transparent; color: #ef4444; padding: 20px; border-radius: 12px; text-align: center; box-shadow: rgba(50, 50, 93, 0.25) 0px 6px 12px -2px, rgba(0, 0, 0, 0.3) 0px 3px 7px -3px;">
      <div style="font-size: 2rem; font-weight: 700; margin-bottom: 8px;">${rejected}</div>
      <div style="font-size: 14px; opacity: 0.9;">Rejected</div>
    </div>
  `;
  
  const statsEl = el('stats-dashboard');
  if (statsEl) {
    statsEl.innerHTML = statsHTML;
  }
}

function changePage(newPage) {
  const totalPages = Math.ceil(allApplications.length / applicationsPerPage);
  
  if (newPage < 1 || newPage > totalPages) {
    return;
  }
  
  currentPage = newPage;
  renderApplicationsTable(allApplications);
}

function renderApplicationsTable(applications) {
  if (applications.length === 0) {
    el('apps-list').innerHTML = `
      <div style="margin-bottom: 16px;">
        <input type="text" id="search-input" placeholder="🔍 Search by Application ID, Name, or Loan Type..." style="width: 100%; padding: 12px 16px; border: 2px solid rgba(102, 126, 234, 0.2); border-radius: 10px; font-size: 14px;" />
      </div>
      <div class="small">No applications found. Create one from the Customer portal.</div>
    `;
    return;
  }
  
  // Calculate pagination
  const totalPages = Math.ceil(applications.length / applicationsPerPage);
  const startIndex = (currentPage - 1) * applicationsPerPage;
  const endIndex = startIndex + applicationsPerPage;
  const paginatedApplications = applications.slice(startIndex, endIndex);
  
  let tableHTML = `
    <div style="margin-bottom: 16px;">
      <input type="text" id="search-input" placeholder="🔍 Search by Application ID, Name, or Loan Type..." style="width: 100%; padding: 12px 16px; border: 2px solid rgba(102, 126, 234, 0.2); border-radius: 10px; font-size: 14px; transition: all 0.3s ease;" onkeyup="filterApplications()" onfocus="this.style.borderColor='#667eea'; this.style.boxShadow='0 0 0 3px rgba(102, 126, 234, 0.1)'" onblur="this.style.borderColor='rgba(102, 126, 234, 0.2)'; this.style.boxShadow='none'" />
    </div>
    <table class="apps-table">
      <thead>
        <tr>
          <th>Applicant Name</th>
          <th>Loan Type</th>
          <th>Loan Amount</th>
          <th>Application ID</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody id="apps-table-body">
  `;
  
  paginatedApplications.forEach(app => {
    const statusClass = `status-${app.status.replace(/_/g, '-')}`;
    const loanType = app.loan_type.charAt(0).toUpperCase() + app.loan_type.slice(1);
    const amount = app.loan_amount ? `₹${app.loan_amount.toLocaleString('en-IN')}` : 'N/A';
    
    let displayStatus = app.status.toUpperCase().replace(/_/g, ' ');
    if (app.status === 'counter_offered') displayStatus = 'COUNTER OFFERED';
    if (app.status === 'counter_offer_accepted') displayStatus = 'OFFER ACCEPTED';
    if (app.status === 'counter_offer_rejected') displayStatus = 'OFFER REJECTED';
    
    tableHTML += `
      <tr data-name="${app.name.toLowerCase()}" data-loan-type="${app.loan_type.toLowerCase()}" data-app-id="${String(app.application_id).toLowerCase()}">
        <td><strong>${app.name}</strong></td>
        <td>${loanType} Loan</td>
        <td>${amount}</td>
        <td><span class="small">${app.application_id}</span></td>
        <td><span class="status-badge ${statusClass}">${displayStatus}</span></td>
        <td>
          <button onclick="viewApp('${app.application_id}')" style="padding: 6px 12px; border: none; background: transparent; color: #667eea; cursor: pointer; margin-right: 8px; font-size: 14px; border-radius: 4px; font-weight: 500;">
            View Details
          </button>
          <button onclick="deleteApp('${app.application_id}')" style="padding: 6px; border: none; background: transparent; color: #667eea; cursor: pointer; font-size: 16px; border-radius: 4px;" title="Delete">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>
    `;
  });
  
  tableHTML += `
      </tbody>
    </table>
  `;
  
  // Add pagination controls
  if (totalPages > 1) {
    tableHTML += `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 20px; padding: 16px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05)); border-radius: 12px; border: 1px solid rgba(102, 126, 234, 0.1);">
        <div style="color: #667eea; font-weight: 600; font-size: 14px;">
          Showing ${startIndex + 1}-${Math.min(endIndex, applications.length)} of ${applications.length} applications
        </div>
        <div style="display: flex; gap: 8px; align-items: center;">
          <button 
            onclick="changePage(${currentPage - 1})" 
            ${currentPage === 1 ? 'disabled' : ''}
            style="padding: 8px 16px; border: 1px solid #667eea; background: ${currentPage === 1 ? '#f3f4f6' : 'white'}; color: ${currentPage === 1 ? '#9ca3af' : '#667eea'}; border-radius: 6px; cursor: ${currentPage === 1 ? 'not-allowed' : 'pointer'}; font-size: 14px; font-weight: 500; transition: all 0.3s ease;"
            ${currentPage === 1 ? '' : 'onmouseover="this.style.background=\'#667eea\'; this.style.color=\'white\'" onmouseout="this.style.background=\'white\'; this.style.color=\'#667eea\'"'}
          >
            ← Previous
          </button>
          
          <div style="display: flex; gap: 4px; margin: 0 12px;">`;
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
      if (i === currentPage) {
        tableHTML += `
          <span style="padding: 8px 12px; background: #667eea; color: white; border-radius: 6px; font-weight: 600; font-size: 14px;">${i}</span>
        `;
      } else {
        tableHTML += `
          <button 
            onclick="changePage(${i})" 
            style="padding: 8px 12px; border: 1px solid #e5e7eb; background: white; color: #374151; border-radius: 6px; cursor: pointer; font-size: 14px; transition: all 0.3s ease;"
            onmouseover="this.style.background='#f3f4f6'; this.style.borderColor='#667eea'"
            onmouseout="this.style.background='white'; this.style.borderColor='#e5e7eb'"
          >
            ${i}
          </button>
        `;
      }
    }
    
    tableHTML += `
          </div>
          
          <button 
            onclick="changePage(${currentPage + 1})" 
            ${currentPage === totalPages ? 'disabled' : ''}
            style="padding: 8px 16px; border: 1px solid #667eea; background: ${currentPage === totalPages ? '#f3f4f6' : 'white'}; color: ${currentPage === totalPages ? '#9ca3af' : '#667eea'}; border-radius: 6px; cursor: ${currentPage === totalPages ? 'not-allowed' : 'pointer'}; font-size: 14px; font-weight: 500; transition: all 0.3s ease;"
            ${currentPage === totalPages ? '' : 'onmouseover="this.style.background=\'#667eea\'; this.style.color=\'white\'" onmouseout="this.style.background=\'white\'; this.style.color=\'#667eea\'"'}
          >
            Next →
          </button>
        </div>
      </div>
    `;
  }
  
  el('apps-list').innerHTML = tableHTML;
}

function filterApplications() {
  const searchInput = document.getElementById('search-input');
  if (!searchInput) return;
  
  const searchTerm = searchInput.value.toLowerCase().trim();
  
  if (searchTerm === '') {
    currentPage = 1;
    renderApplicationsTable(allApplications);
    return;
  }
  
  const filteredApplications = allApplications.filter(app => {
    const name = app.name.toLowerCase();
    const loanType = app.loan_type.toLowerCase();
    const loanTypeWithLoan = loanType + ' loan';
    const appId = String(app.application_id).toLowerCase();
    
    return name.includes(searchTerm) || 
           loanType.includes(searchTerm) || 
           loanTypeWithLoan.includes(searchTerm) || 
           appId.includes(searchTerm);
  });
  
  currentPage = 1;
  
  if (filteredApplications.length === 0) {
    el('apps-list').innerHTML = `
      <div style="margin-bottom: 16px;">
        <input type="text" id="search-input" placeholder="🔍 Search by Application ID, Name, or Loan Type..." style="width: 100%; padding: 12px 16px; border: 2px solid rgba(102, 126, 234, 0.2); border-radius: 10px; font-size: 14px;" onkeyup="filterApplications()" value="${searchTerm}" />
      </div>
      <div style="padding: 20px; text-align: center; color: #6b7280; font-size: 14px; background: #f9fafb; border-radius: 8px;">
        <p>No applications found matching "<strong>${searchTerm}</strong>"</p>
        <p class="small">Try searching by Application ID, Name, or Loan Type</p>
      </div>
    `;
  } else {
    renderApplicationsTable(filteredApplications);
    setTimeout(() => {
      const searchInput = document.getElementById('search-input');
      if (searchInput) searchInput.value = searchTerm;
    }, 0);
  }
}

window.filterApplications = filterApplications;
window.changePage = changePage;

async function deleteApp(appId) {
  if (!confirm('Are you sure you want to delete this application? This action cannot be undone.')) {
    return;
  }

  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}`, {
      method: 'DELETE'
    });

    if (!resp.ok) {
      const errorText = await resp.text();
      throw new Error(errorText);
    }

    loadApplications();
  } catch (error) {
    alert('Failed to delete application: ' + error.message);
  }
}

// Helper function to calculate EMI
function calculateEMI(principal, annualRate, months) {
  const monthlyRate = annualRate / 12;
  if (monthlyRate === 0) return principal / months;
  
  const emi = principal * monthlyRate * Math.pow(1 + monthlyRate, months) / (Math.pow(1 + monthlyRate, months) - 1);
  return Math.round(emi);
}

// Counter-offer functions
window.calculateCounterOffer = async function(appId) {
  const counterOfferSection = document.getElementById('counter-offer-section');
  
  // Show professional loading state
  counterOfferSection.innerHTML = `
    <div style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05)); border: 2px solid rgba(102, 126, 234, 0.3); border-radius: 16px; padding: 40px; text-align: center; margin-bottom: 24px;">
      <div style="font-size: 3rem; margin-bottom: 20px;">🤖</div>
      <h4 style="color: #667eea; margin: 0 0 16px 0; font-size: 1.3rem;">AI Analyzing Your Loan Request</h4>
      <div class="loader" style="margin: 20px auto;"></div>
      <p style="color: #6b7280; margin: 16px 0 0 0; font-size: 14px;">Calculating optimal loan amount based on financial analysis...</p>
    </div>
  `;
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}/calculate-counter-offer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    
    if (!resp.ok) {
      throw new Error('Failed to calculate counter-offer');
    }
    
    const result = await resp.json();
    displayCounterOffer(result, appId);
    
  } catch (error) {
    console.error('Error calculating counter-offer:', error);
    counterOfferSection.innerHTML = `
      <div style="background: #fef2f2; border: 2px solid #ef4444; border-radius: 12px; padding: 24px; text-align: center;">
        <div style="font-size: 3rem; color: #ef4444; margin-bottom: 16px;">⚠️</div>
        <h4 style="color: #ef4444; margin: 0 0 12px 0;">Analysis Temporarily Unavailable</h4>
        <p style="color: #991b1b; margin: 0;">Please try again in a moment or contact support if the issue persists.</p>
      </div>
    `;
  }
};

function displayCounterOffer(result, appId) {
  const counterOfferSection = document.getElementById('counter-offer-section');
  
  const { original_request, counter_offer, calculation_details } = result;
  const customerResponseReason = result.customer_response_reason;
  
  // Determine if this is an approval or alternative offer
  const isApproval = counter_offer.amount >= original_request.amount;
  const savings = original_request.emi - counter_offer.emi;
  const originalDTI = ((calculation_details.existing_emis_used + original_request.emi) / calculation_details.monthly_income_used * 100);
  const counterDTI = (calculation_details.dti_ratio * 100);
  
  // Check if customer has responded
  const hasCustomerResponse = customerResponseReason && (customerResponseReason.toLowerCase().includes('accepted') || customerResponseReason.toLowerCase().includes('declined'));
  const isAccepted = customerResponseReason && customerResponseReason.toLowerCase().includes('accepted');
  const responseColor = isAccepted ? '#10b981' : '#ef4444';
  const responseBg = isAccepted ? '#f0fdf4' : '#fef2f2';
  const responseBorder = isAccepted ? '#10b981' : '#ef4444';
  const responseIcon = isAccepted ? '✅' : '❌';
  const responseTitle = isAccepted ? 'Customer Accepted Counter-Offer' : 'Customer Declined Counter-Offer';
  
  // Customer response banner HTML
  const customerResponseHTML = hasCustomerResponse ? `
    <div style="background: ${responseBg}; border: 2px solid ${responseBorder}; border-radius: 12px; padding: 16px; margin-bottom: 20px; display: flex; align-items: flex-start; gap: 12px;">
      <span style="font-size: 1.5rem;">${responseIcon}</span>
      <div style="flex: 1;">
        <h5 style="color: ${responseColor}; margin: 0 0 8px 0; font-size: 1.1rem;">${responseTitle}</h5>
        <p style="color: #1f2937; margin: 0; font-size: 14px; line-height: 1.5;">${customerResponseReason}</p>
      </div>
    </div>
  ` : '';
  
  counterOfferSection.innerHTML = `
    <div style="background: linear-gradient(135deg, rgba(16, 185, 129, 0.05), rgba(5, 150, 105, 0.05)); border: 2px solid rgba(16, 185, 129, 0.3); border-radius: 16px; padding: 24px; margin-bottom: 24px; box-shadow: 0 8px 24px rgba(16, 185, 129, 0.15);">
      <h4 style="color: #10b981; margin-top: 0; margin-bottom: 20px; font-size: 1.4rem; text-align: center; display: flex; align-items: center; justify-content: center; gap: 12px;">
        <span style="font-size: 2rem;">🤖</span>
        AI Smart Loan Recommendation
      </h4>
      
      ${customerResponseHTML}
      <!-- Professional Comparison Cards -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px;">
        <!-- Original Request Card -->
        <div style="background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 24px; border-radius: 12px; box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3); position: relative; overflow: hidden;">
          <div style="position: absolute; top: -20px; right: -20px; font-size: 100px; opacity: 0.1;">📋</div>
          <div style="position: relative; z-index: 1;">
            <div style="font-size: 14px; opacity: 0.9; margin-bottom: 8px;">Your Request</div>
            <div style="font-size: 2.2rem; font-weight: 700; margin-bottom: 12px;">₹${original_request.amount.toLocaleString('en-IN')}</div>
            <div style="font-size: 13px; opacity: 0.9; margin-bottom: 4px;">Monthly EMI: ₹${original_request.emi.toLocaleString('en-IN')}</div>
            <div style="font-size: 13px; opacity: 0.9;">DTI Ratio: ${originalDTI.toFixed(1)}%</div>
          </div>
        </div>
        
        <!-- AI Recommendation Card -->
        <div style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 24px; border-radius: 12px; box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3); position: relative; overflow: hidden;">
          <div style="position: absolute; top: -20px; right: -20px; font-size: 100px; opacity: 0.1;">${isApproval ? '✅' : '💡'}</div>
          <div style="position: relative; z-index: 1;">
            <div style="font-size: 14px; opacity: 0.9; margin-bottom: 8px;">${isApproval ? 'Approved Amount' : 'Smart Alternative'}</div>
            <div style="font-size: 2.2rem; font-weight: 700; margin-bottom: 12px;">₹${counter_offer.amount.toLocaleString('en-IN')}</div>
            <div style="font-size: 13px; opacity: 0.9; margin-bottom: 4px;">Monthly EMI: ₹${counter_offer.emi.toLocaleString('en-IN')}</div>
            <div style="font-size: 13px; opacity: 0.9;">DTI Ratio: ${counterDTI.toFixed(1)}%</div>
          </div>
        </div>
      </div>
      
      <!-- Benefits Section -->
      <div style="background: white; border-radius: 12px; padding: 20px; margin-bottom: 20px; border: 1px solid rgba(16, 185, 129, 0.2);">
        <h5 style="color: #10b981; margin-top: 0; margin-bottom: 16px; font-size: 1.1rem; display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.3rem;">${isApproval ? '🎉' : '💰'}</span>
          ${isApproval ? 'Congratulations! Full Approval' : 'Smart Benefits'}
        </h5>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
          ${!isApproval && savings > 0 ? `
            <div style="background: #f0fdf4; padding: 12px; border-radius: 8px; border-left: 4px solid #10b981;">
              <div style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">Monthly Savings</div>
              <div style="font-size: 1.2rem; font-weight: 700; color: #059669;">₹${savings.toLocaleString('en-IN')}</div>
            </div>
          ` : ''}
          <div style="background: #f0f9ff; padding: 12px; border-radius: 8px; border-left: 4px solid #0ea5e9;">
            <div style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">Approval Probability</div>
            <div style="font-size: 1.2rem; font-weight: 700; color: #0369a1;">${(counter_offer.confidence * 100).toFixed(0)}%</div>
          </div>
          <div style="background: #fffbeb; padding: 12px; border-radius: 8px; border-left: 4px solid #f59e0b;">
            <div style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">Financial Health</div>
            <div style="font-size: 1.2rem; font-weight: 700; color: #d97706;">${counterDTI < 40 ? 'Excellent' : counterDTI < 50 ? 'Good' : 'Manageable'}</div>
          </div>
          ${calculation_details.income_estimated ? `
            <div style="background: #f3f4f6; padding: 12px; border-radius: 8px; border-left: 4px solid #6b7280;">
              <div style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">Analysis Based On</div>
              <div style="font-size: 1rem; font-weight: 600; color: #374151;">AI Estimation</div>
            </div>
          ` : ''}
        </div>
      </div>
      
      <!-- AI Analysis -->
      <div style="background: linear-gradient(135deg, rgba(245, 158, 11, 0.08), rgba(217, 119, 6, 0.06)); border: 2px solid rgba(245, 158, 11, 0.3); border-radius: 12px; padding: 20px; margin-bottom: 20px;">
        <h5 style="color: #f59e0b; margin-top: 0; margin-bottom: 12px; font-size: 1.1rem; display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.3rem;">🧠</span>
          AI Financial Analysis
        </h5>
        <p style="color: #374151; line-height: 1.6; margin: 0; font-size: 15px;">${calculation_details.reasoning}</p>
      </div>
      
      <!-- Action Buttons -->
      <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
        <button onclick="prepareCounterOfferEmail('${appId}')" style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 14px 28px; border: none; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 15px; box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3); transition: all 0.3s ease; display: flex; align-items: center; gap: 8px;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 24px rgba(16, 185, 129, 0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 16px rgba(16, 185, 129, 0.3)'">
          <span style="font-size: 18px;">📧</span>
          ${isApproval ? 'Send Approval Email' : 'Send Smart Offer to Customer'}
        </button>
        <button onclick="handleCounterOfferDecision('${appId}', 'approve_original')" style="background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 14px 28px; border: none; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 15px; box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3); transition: all 0.3s ease; display: flex; align-items: center; gap: 8px;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 24px rgba(102, 126, 234, 0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 16px rgba(102, 126, 234, 0.3)'">
          <span style="font-size: 18px;">👍</span>
          Approve Original Request
        </button>
      </div>
      
      <div id="counter-offer-status" style="margin-top: 16px; text-align: center;"></div>
    </div>
  `;
}

window.handleCounterOfferDecision = async function(appId, decision) {
  const notes = prompt('Enter decision notes (optional):') || '';
  
  const statusEl = document.getElementById('counter-offer-status');
  statusEl.textContent = 'Processing decision...';
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}/counter-offer-decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, notes })
    });
    
    if (!resp.ok) {
      throw new Error('Failed to process decision');
    }
    
    const result = await resp.json();
    statusEl.innerHTML = `<span class="success-text">✓ ${result.message}</span>`;
    
    // Disable buttons after decision
    document.querySelectorAll('.btn-counter-offer, .btn-approve, .btn-reject').forEach(btn => {
      btn.disabled = true;
      btn.style.opacity = '0.6';
    });
    
    // Refresh the application view after 2 seconds
    setTimeout(() => {
      viewApp(appId);
    }, 2000);
    
  } catch (error) {
    console.error('Error processing decision:', error);
    statusEl.innerHTML = `<span class="error-text">Error: ${error.message}</span>`;
  }
};

window.validateDocuments = async function(appId) {
  const validateBtn = document.querySelector(`button[onclick="validateDocuments('${appId}')"]`);
  const originalText = validateBtn ? validateBtn.textContent : '🔍 Validate Documents';
  
  // Show loading state
  if (validateBtn) {
    validateBtn.textContent = '🔄 Validating...';
    validateBtn.disabled = true;
  }
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}/validate`);
    
    if (!resp.ok) {
      throw new Error('Failed to validate documents');
    }
    
    const validationResult = await resp.json();
    
    // Show success feedback
    if (validateBtn) {
      validateBtn.textContent = '✓ Documents Validated';
      validateBtn.style.background = '#10b981';
      setTimeout(() => {
        validateBtn.textContent = originalText;
        validateBtn.style.background = '#f59e0b';
        validateBtn.disabled = false;
      }, 2000);
    }
    
    // Show success message
    alert('✓ Documents validated successfully! Your documents have been verified and uploaded.');
    
  } catch (error) {
    console.error('Validation error:', error);
    
    // Show error feedback
    if (validateBtn) {
      validateBtn.textContent = '❌ Validation Failed';
      validateBtn.style.background = '#ef4444';
      setTimeout(() => {
        validateBtn.textContent = originalText;
        validateBtn.style.background = '#f59e0b';
        validateBtn.disabled = false;
      }, 3000);
    }
    
    alert('Failed to validate documents: ' + error.message);
  }
};

window.viewApp = async function(id) {
  el('apps-list').classList.add('hidden');
  const det = el('app-detail');
  det.classList.remove('hidden');
  
  // Show loading overlay
  const loadingOverlay = document.createElement('div');
  loadingOverlay.className = 'loading-overlay';
  loadingOverlay.innerHTML = `
    <div class="loading-content">
      <div class="loader"></div>
      <p>Loading application details and validating documents...</p>
    </div>
  `;
  document.body.appendChild(loadingOverlay);
  
  // Show basic structure immediately
  det.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <h3 style="margin:0;">Application Details</h3>
      <button id="back-to-list-btn" onclick="backToList()">Back to List</button>
    </div>
    <div id="app-content">Loading...</div>
  `;
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${id}`);
    if (!resp.ok) {
      alert('Failed to fetch application details');
      el('app-detail').classList.add('hidden');
      el('apps-list').classList.remove('hidden');
      return;
    }
    
    const json = await resp.json();
    console.log('📊 Fetched application from API:', json);
    console.log('📄 Documents in response:', json.documents);
    if (json.documents && json.documents.length > 0) {
      console.log('🖼️ First document preview_url:', json.documents[0].preview_url);
      console.log('🖼️ First document thumbnail_url:', json.documents[0].thumbnail_url);
    }
    
    // Fetch validation results
    let validationResult = null;
    try {
      const validationResp = await fetch(`${API_BASE}/applications/${id}/validate`);
      if (validationResp.ok) {
        validationResult = await validationResp.json();
      }
    } catch (e) {
      console.error('Validation fetch error:', e);
    }
    
    // Build the new card-based layout
    const cardsHTML = buildApplicationCards(json);
    
    // Build validation section HTML
    let validationHTML = '';
    if (validationResult && json.status === 'pending') {
      validationHTML = buildValidationSection(validationResult);
    }
    
    // ==================== RISK ANALYSIS SECTION ====================
    // Added Risk Analysis section between Document Validation and AI Counter-Offer
    let riskAnalysisHTML = '';
    if (json.status === 'pending') {
      riskAnalysisHTML = `
        <div class="data-section" id="risk-analysis-section" style="margin-bottom:24px; background: linear-gradient(135deg, rgba(239, 68, 68, 0.05), rgba(220, 38, 38, 0.05)); border: 2px solid rgba(239, 68, 68, 0.2);">
          <h4 style="color: #ef4444; margin-top: 0; margin-bottom: 16px;">⚖️ Risk Analysis</h4>
          <p class="small" style="margin-bottom: 16px; color: #6b7280;">AI-powered risk assessment based on document validation results</p>
          <div id="risk-analysis-content">
            <button onclick="loadRiskAnalysis('${json.application_id}')" style="background: #ef4444; color: white; padding: 10px 20px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600;">🔍 Analyze Risk</button>
          </div>
        </div>
      `;
    }
    
    // Build document preview section HTML (placed before validation)
    let previewHTML = '';
    if (json.documents && json.documents.length > 0) {
      previewHTML = buildDocumentPreviewSection(json.documents, json.application_id);
    }
    
    // Build customer response section HTML
    let customerResponseHTML = '';
    if (json.customer_response_reason && (json.status === 'counter_offer_accepted' || json.status === 'counter_offer_rejected')) {
      const isAccepted = json.status === 'counter_offer_accepted';
      const responseColor = isAccepted ? '#10b981' : '#ef4444';
      const responseBg = isAccepted ? '#f0fdf4' : '#fef2f2';
      const responseBorder = isAccepted ? '#10b981' : '#ef4444';
      const responseIcon = isAccepted ? '✓' : '✗';
      const responseTitle = isAccepted ? 'Counter-Offer Accepted by Customer' : 'Counter-Offer Declined by Customer';
      
      customerResponseHTML = `
        <div style="background: ${responseBg}; border: 2px solid ${responseBorder}; border-radius: 12px; padding: 24px; margin-bottom: 24px; box-shadow: 0 4px 16px rgba(0,0,0,0.08);">
          <h4 style="color: ${responseColor}; margin-top: 0; margin-bottom: 16px; font-size: 1.2rem; display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 1.5rem;">${responseIcon}</span>
            ${responseTitle}
          </h4>
          <div style="background: white; border-radius: 8px; padding: 16px; margin-top: 12px; border: 1px solid ${responseBorder};">
            <div style="font-weight: 600; color: #374151; margin-bottom: 8px; font-size: 14px;">Customer's Response:</div>
            <div style="color: #1f2937; line-height: 1.6; font-size: 15px;">${json.customer_response_reason}</div>
          </div>
          ${json.ai_counter_offer_amount ? `
            <div style="margin-top: 16px; padding: 16px; background: white; border-radius: 8px; border: 1px solid ${responseBorder};">
              <div style="font-weight: 600; color: #374151; margin-bottom: 12px; font-size: 14px;">💰 Loan Amount Comparison</div>
              <div style="display: grid; grid-template-columns: 200px 1fr; gap: 12px;">
                <div style="font-weight: 600; color: #6b7280;">Original Request:</div>
                <div style="font-size: 15px; color: #374151;">₹${json.loan_amount ? json.loan_amount.toLocaleString('en-IN') : 'N/A'}</div>
                <div style="font-weight: 600; color: #6b7280;">Counter-Offer Amount:</div>
                <div style="font-weight: 700; color: ${responseColor}; font-size: 16px;">₹${json.ai_counter_offer_amount.toLocaleString('en-IN')}</div>
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }
    
    const statusClass = `status-${json.status}`;
    
    // Remove loading overlay
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.remove();
    }
    
    det.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
        <h3 style="margin:0;">Application Details</h3>
        <button id="back-to-list-btn" onclick="backToList()">Back to List</button>
      </div>
      
      ${cardsHTML}
      
      ${previewHTML}
      
      ${validationHTML}
      
      ${riskAnalysisHTML}
      
      ${customerResponseHTML}
      
      <!-- AI Counter-Offer Section -->
      <div class="counter-offer-section" id="counter-offer-section" style="display: none;">
        <div style="background: linear-gradient(135deg, rgba(16, 185, 129, 0.05), rgba(5, 150, 105, 0.05)); border: 2px solid rgba(16, 185, 129, 0.2); border-radius: 12px; padding: 24px; text-align: left;">
          <h4 style="color: #10b981; margin-top: 0; margin-bottom: 16px; font-size: 1.3rem; display: flex; align-items: center; gap: 12px;">
            <span style="font-size: 2rem;">🤖</span>
            AI Counter-Offer Analysis
          </h4>
          <p style="color: #6b7280; margin-bottom: 20px; font-size: 15px;">Get AI-powered loan recommendations based on comprehensive financial analysis</p>
          <button onclick="calculateCounterOffer('${json.application_id}')" style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 14px 28px; border: none; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 15px; box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3); transition: all 0.3s ease; display: flex; align-items: center; gap: 8px;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 24px rgba(16, 185, 129, 0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 16px rgba(16, 185, 129, 0.3)'">
            <span style="font-size: 18px;">🧠</span>
            Generate AI Recommendation
          </button>
        </div>
      </div>
      
      <div class="action-section" id="action-section">
        <h4>Underwriter Action</h4>
        <p class="small">Review the application and extracted data, then approve or reject</p>
        
        <!-- Draft Message Generator -->
        <div style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05)); padding: 16px; border-radius: 8px; margin-bottom: 20px; border: 1px solid rgba(102, 126, 234, 0.1);">
          <h5 style="color: #667eea; margin-top: 0; margin-bottom: 12px; font-size: 1rem; font-weight: 600;">📝 AI Draft Message Generator</h5>
          <p class="small" style="margin-bottom: 12px; color: #6b7280;">Generate professional messages based on application data and validation results</p>
          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <button onclick="openDraftModal('${json.application_id}', 'customer')" style="background: #10b981; color: white; padding: 8px 16px; border: none; border-radius: 6px; font-size: 13px; cursor: pointer;">📧 Draft Email to Customer</button>
            <button onclick="openDraftModal('${json.application_id}', 'internal')" style="background: #f59e0b; color: white; padding: 8px 16px; border: none; border-radius: 6px; font-size: 13px; cursor: pointer;">📋 Draft Internal Note</button>
          </div>
        </div>
        
        <div class="form-row">
          <label>Reason / Comments</label>
          <textarea id="action-reason" rows="3" placeholder="Enter reason for approval or rejection..."></textarea>
        </div>
        <div class="action-buttons">
          <button onclick="validateDocuments('${json.application_id}')" style="background: #f59e0b; color: white; padding: 10px 16px; border: none; border-radius: 6px; cursor: pointer; margin-right: 12px;">🔍 Validate Documents</button>
          <button class="btn-approve" onclick="approveApplication('${json.application_id}')">✓ Approve Application</button>
          <button class="btn-reject" onclick="rejectApplication('${json.application_id}')">✗ Reject Application</button>
        </div>
        <p id="action-status" class="muted" style="margin-top:12px"></p>
      </div>
    `;
    
    // Show counter-offer section for pending applications only
    if (json.status === 'pending') {
      document.getElementById('counter-offer-section').style.display = 'block';
      
      // If counter-offer already exists, display it
      if (json.counter_offer && json.counter_offer.amount) {
        const existingCounterOffer = {
          counter_offer_available: true,
          original_request: {
            amount: json.loan_amount,
            emi: calculateEMI(json.loan_amount, 0.12, 60)
          },
          counter_offer: {
            amount: json.counter_offer.amount,
            emi: json.counter_offer.emi,
            confidence: json.counter_offer.confidence
          },
          calculation_details: {
            monthly_income_used: json.counter_offer.monthly_income_used || 65000,
            existing_emis_used: json.counter_offer.existing_emis_used || 0,
            dti_ratio: (json.counter_offer.existing_emis_used + json.counter_offer.emi) / json.counter_offer.monthly_income_used,
            reasoning: json.counter_offer.reason
          }
        };
        displayCounterOffer(existingCounterOffer, json.application_id);
      }
    }
    
    if (json.status === 'approved' || json.status === 'rejected') {
      const actionSection = document.getElementById('action-section');
      let statusText = json.status === 'approved' ? 'Approved' : 'Rejected';
      actionSection.innerHTML = `
        <h4>Application ${statusText}</h4>
        <p class="small">This application has been ${statusText.toLowerCase()}.</p>
        
        <!-- Draft Message Generator (still available for completed applications) -->
        <div style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05)); padding: 16px; border-radius: 8px; margin-top: 20px; border: 1px solid rgba(102, 126, 234, 0.1);">
          <h5 style="color: #667eea; margin-top: 0; margin-bottom: 12px; font-size: 1rem; font-weight: 600;">📝 AI Draft Message Generator</h5>
          <p class="small" style="margin-bottom: 12px; color: #6b7280;">Generate follow-up messages for this ${json.status} application</p>
          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <button onclick="openDraftModal('${json.application_id}', 'customer')" style="background: #10b981; color: white; padding: 8px 16px; border: none; border-radius: 6px; font-size: 13px; cursor: pointer;">📧 Draft Email to Customer</button>
            <button onclick="openDraftModal('${json.application_id}', 'internal')" style="background: #f59e0b; color: white; padding: 8px 16px; border: none; border-radius: 6px; font-size: 13px; cursor: pointer;">📋 Draft Internal Note</button>
          </div>
        </div>
      `;
      actionSection.style.borderColor = json.status === 'approved' ? '#10b981' : '#ef4444';
    }
  } catch (error) {
    console.error('Error:', error);
    
    // Remove loading overlay on error
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.remove();
    }
    
    alert('Error loading application details');
  }
};

function buildApplicationCards(json) {
  // Extract data from documents
  let personalData = { name: json.name, email: json.email };
  let bankData = {};
  let vehicleData = {};
  let propertyData = {};
  
  // Debug: Log the documents data to console
  console.log('Application documents:', json.documents);
  
  if (json.documents && json.documents.length > 0) {
    json.documents.forEach(doc => {
      const data = doc.extracted_json;
      if (!data) return;
      
      // Debug: Log each document's extracted data
      console.log(`Document ${doc.filename}:`, data);
      
      const docType = (data.doc_type || data.document_type || '').toLowerCase();
      
      // Handle extracted_entities structure
      const entities = data.extracted_entities || data;
      
      // Extract personal information
      if (data.name || entities.person_name) personalData.name = data.name || entities.person_name;
      if (data.dob || data.date_of_birth) personalData.dob = data.dob || data.date_of_birth;
      if (data.address || entities.address) personalData.address = data.address || entities.address;
      if (data.pan_number) personalData.pan_number = data.pan_number;
      if (data.aadhaar_number || entities.document_number) personalData.aadhaar_number = data.aadhaar_number || entities.document_number;
      if (data.father_name) personalData.father_name = data.father_name;
      
      // Extract bank information from any document that contains banking data
      if (docType.includes('bank') || docType.includes('statement') || data.doc_type === 'BANK_STATEMENT' || 
          data.bank_name || data.account_holder || data.account_number) {
        if (data.bank_name) bankData.bank_name = data.bank_name;
        if (data.account_holder) bankData.account_holder = data.account_holder;
        if (data.account_number) bankData.account_number = data.account_number;
        if (data.account_number_masked) bankData.account_number = data.account_number_masked;
        if (data.ifsc_code) bankData.ifsc_code = data.ifsc_code;
        if (data.micr_code) bankData.micr_code = data.micr_code;
        if (data.cif_number) bankData.cif_number = data.cif_number;
        if (data.customer_id) bankData.customer_id = data.customer_id;
        if (data.account_type) bankData.account_type = data.account_type;
        if (data.branch || data.branch_name) bankData.branch = data.branch || data.branch_name;
        if (data.statement_period_from) bankData.statement_period_from = data.statement_period_from;
        if (data.statement_period_to) bankData.statement_period_to = data.statement_period_to;
        if (data.opening_balance !== null && data.opening_balance !== undefined) bankData.opening_balance = data.opening_balance;
        if (data.closing_balance !== null && data.closing_balance !== undefined) bankData.closing_balance = data.closing_balance;
        if (data.monthly_income_estimate) bankData.monthly_income_estimate = data.monthly_income_estimate;
        if (data.address) bankData.address = data.address;
        if (data.phone) bankData.phone = data.phone;
        if (data.email) bankData.email = data.email;
        if (data.monthly_salary_credits) bankData.monthly_salary_credits = data.monthly_salary_credits;
      }
      
      // Extract vehicle information - map actual field names from extracted data
      if (data.Dealer) vehicleData.dealer = data.Dealer;
      if (data['Vehicle Model']) vehicleData.vehicle = data['Vehicle Model'];
      if (data['Vehicle Type']) vehicleData.type = data['Vehicle Type'];
      if (data['On-Road Price']) vehicleData.price = data['On-Road Price'];
      if (data['Customer Name']) vehicleData.quotation_holder = data['Customer Name'];
      if (data['Quotation Validity']) vehicleData.quotation_date = data['Quotation Validity'];
      if (data['Fuel Type']) vehicleData.fuel_type = data['Fuel Type'];
      if (data['Engine Capacity']) vehicleData.engine_capacity = data['Engine Capacity'];
      if (data['Base Price']) vehicleData.base_price = data['Base Price'];
      if (data['Road Tax']) vehicleData.road_tax = data['Road Tax'];
      if (data['Insurance']) vehicleData.insurance = data['Insurance'];
      if (data['Registration + Other Charges']) vehicleData.registration_charges = data['Registration + Other Charges'];
      
      // Also check extracted_fields if present
      if (data.extracted_fields) {
        const fields = data.extracted_fields;
        if (fields.Dealer) vehicleData.dealer = fields.Dealer;
        if (fields['Vehicle Model']) vehicleData.vehicle = fields['Vehicle Model'];
        if (fields['Vehicle Type']) vehicleData.type = fields['Vehicle Type'];
        if (fields['On-Road Price']) vehicleData.price = fields['On-Road Price'];
        if (fields['Customer Name']) vehicleData.quotation_holder = fields['Customer Name'];
      }
      
      // Extract property information - check multiple field name variations
      if (data.property_address) propertyData.location = data.property_address;
      if (data.property_location) propertyData.location = data.property_location;
      if (data.property_type) propertyData.type = data.property_type;
      if (data.property_value) propertyData.rate = data.property_value;
      if (data.property_rate) propertyData.rate = data.property_rate;
      if (data.owner_name) propertyData.seller = data.owner_name;
      if (data.seller) propertyData.seller = data.seller;
      if (data.buyer) propertyData.buyer = data.buyer;
      if (data.survey_number) propertyData.survey_number = data.survey_number;
      if (data.plot_area) propertyData.plot_area = data.plot_area;
      if (data.deed_date) propertyData.deed_date = data.deed_date;

      // Also check for property documents in extracted_fields
      if (data.extracted_fields) {
        const fields = data.extracted_fields;
        if (fields['Property Address']) propertyData.location = fields['Property Address'];
        if (fields['Property Location']) propertyData.location = fields['Property Location'];
        if (fields['Property Type']) propertyData.type = fields['Property Type'];
        if (fields['Property Value']) propertyData.rate = fields['Property Value'];
        if (fields['Property Rate']) propertyData.rate = fields['Property Rate'];
        if (fields['Owner Name']) propertyData.seller = fields['Owner Name'];
        if (fields['Seller']) propertyData.seller = fields['Seller'];
        if (fields['Buyer']) propertyData.buyer = fields['Buyer'];
        if (fields['Rate']) propertyData.rate = fields['Rate'];
        if (fields['Plot Area']) propertyData.plot_area = fields['Plot Area'];
        if (fields['Survey Number']) propertyData.survey_number = fields['Survey Number'];
        if (fields['Deed Date']) propertyData.deed_date = fields['Deed Date'];
      }

      // Check for any property-related fields in the document
      if (data.doc_type && data.doc_type.toLowerCase().includes('property')) {
        // This is a property document, extract any available property info
        if (data.address && !propertyData.location) propertyData.location = data.address;
        if (data.name && !propertyData.seller) propertyData.seller = data.name;
      }
      
      // Check for vehicle-related fields in the document
      if (data.doc_type && (data.doc_type.toLowerCase().includes('vehicle') || data.doc_type.toLowerCase().includes('quotation'))) {
        // This is a vehicle document, ensure we capture all available vehicle info
        if (data.name && !vehicleData.quotation_holder) vehicleData.quotation_holder = data.name;
      }
      
      // Also check if Address field exists for customer address in vehicle docs
      if (data.Address && docType.includes('vehicle')) {
        vehicleData.customer_address = data.Address;
      }
    });
  }
  
  const statusClass = `status-${json.status.replace(/_/g, '-')}`;
  
  const cardStyle = "background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05)); padding: 20px; border-radius: 12px; border: 1px solid rgba(102, 126, 234, 0.2); box-shadow: 0 4px 16px rgba(0,0,0,0.08);";
  const headerStyle = "color: #667eea; margin-top: 0; margin-bottom: 16px; font-size: 1.1rem; border-bottom: 2px solid #667eea; padding-bottom: 8px;";
  
  let html = '<div style="max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; margin-bottom: 24px; padding: 0 20px;">';
  
  // Row 1: Personal Details and Loan Details
  html += '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; max-width: 100%;">';
  
  // Personal Details Card
  html += `
    <div class="document-details-section">
      <h4>👤 Personal Details</h4>
      <div style="display: flex; flex-direction: column; gap: 10px;">
        ${personalData.name ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Name:</span><span style="color: #1f2937;">${personalData.name}</span></div>` : ''}
        ${personalData.email ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Email:</span><span style="color: #1f2937;">${personalData.email}</span></div>` : ''}
        ${personalData.dob ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">DOB:</span><span style="color: #1f2937;">${formatDate(personalData.dob)}</span></div>` : ''}
        ${personalData.father_name ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Father's Name:</span><span style="color: #1f2937;">${personalData.father_name}</span></div>` : ''}
        ${personalData.address ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Address:</span><span style="color: #1f2937; text-align: right; max-width: 60%;">${personalData.address}</span></div>` : ''}
        ${personalData.pan_number ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">PAN:</span><span style="color: #1f2937;">${personalData.pan_number}</span></div>` : ''}
        ${personalData.aadhaar_number ? `<div style="display: flex; justify-content: space-between; padding: 8px 0;"><span style="font-weight: 600; color: #374151;">Aadhaar:</span><span style="color: #1f2937;">${personalData.aadhaar_number.replace(/(\d{8})(\d{4})/, 'XXXX-XXXX-$2')}</span></div>` : ''}
      </div>
    </div>
  `;
  
  // Loan Details Card
  html += `
    <div class="document-details-section">
      <h4>💰 Loan Details</h4>
      <div style="display: flex; flex-direction: column; gap: 10px;">
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Application ID:</span><span style="color: #1f2937;">${json.application_id}</span></div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Loan Type:</span><span style="color: #1f2937;">${json.loan_type.charAt(0).toUpperCase() + json.loan_type.slice(1)} Loan</span></div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Loan Amount:</span><span style="color: #1f2937; font-weight: 700;">₹${json.loan_amount ? json.loan_amount.toLocaleString('en-IN') : 'N/A'}</span></div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Application Reason:</span><span style="color: #1f2937; text-align: right; max-width: 60%;">${json.reason || 'Not provided'}</span></div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0;"><span style="font-weight: 600; color: #374151;">Status:</span><span class="status-badge ${statusClass}">${json.status.toUpperCase().replace(/_/g, ' ')}</span></div>
      </div>
    </div>
  `;
  
  html += '</div>'; // Close row 1
  
  // Row 2: Bank Information and Vehicle/Property Details
  const hasAdditionalData = Object.keys(bankData).length > 0 || Object.keys(vehicleData).length > 0 || Object.keys(propertyData).length > 0;
  
  if (hasAdditionalData) {
    html += '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">';
    
    // Bank Information Card (if available)
    if (Object.keys(bankData).length > 0) {
      html += `
        <div class="document-details-section">
          <h4>🏦 Bank Information</h4>
          <div style="display: flex; flex-direction: column; gap: 10px;">
            ${bankData.bank_name ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Bank Name:</span><span style="color: #1f2937;">${bankData.bank_name}</span></div>` : ''}
            ${bankData.account_holder ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Account Holder:</span><span style="color: #1f2937;">${bankData.account_holder}</span></div>` : ''}
            ${bankData.account_number ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Account Number:</span><span style="color: #1f2937;">${bankData.account_number}</span></div>` : ''}
            ${bankData.ifsc_code ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">IFSC Code:</span><span style="color: #1f2937;">${bankData.ifsc_code}</span></div>` : ''}
            ${bankData.micr_code ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">MICR Code:</span><span style="color: #1f2937;">${bankData.micr_code}</span></div>` : ''}
            ${bankData.cif_number ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">CIF Number:</span><span style="color: #1f2937;">${bankData.cif_number}</span></div>` : ''}
            ${bankData.branch ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Branch:</span><span style="color: #1f2937;">${bankData.branch}</span></div>` : ''}
            ${bankData.statement_period_from && bankData.statement_period_to ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Statement Period:</span><span style="color: #1f2937; text-align: right; max-width: 60%;">${formatDate(bankData.statement_period_from)} to ${formatDate(bankData.statement_period_to)}</span></div>` : ''}
            ${bankData.opening_balance !== null && bankData.opening_balance !== undefined ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Opening Balance:</span><span style="color: #1f2937;">₹${bankData.opening_balance.toLocaleString('en-IN')}</span></div>` : ''}
            ${bankData.closing_balance !== null && bankData.closing_balance !== undefined ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Closing Balance:</span><span style="color: #1f2937;">₹${bankData.closing_balance.toLocaleString('en-IN')}</span></div>` : ''}
            ${bankData.monthly_income_estimate ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Monthly Income:</span><span style="color: #1f2937; font-weight: 700;">₹${bankData.monthly_income_estimate.toLocaleString('en-IN')}</span></div>` : ''}
            ${bankData.account_type ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Account Type:</span><span style="color: #1f2937;">${bankData.account_type}</span></div>` : ''}
            ${bankData.customer_id ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Customer ID:</span><span style="color: #1f2937;">${bankData.customer_id}</span></div>` : ''}
            ${bankData.address ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Bank Address:</span><span style="color: #1f2937; text-align: right; max-width: 60%;">${bankData.address}</span></div>` : ''}
            ${bankData.phone ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Phone:</span><span style="color: #1f2937;">${bankData.phone}</span></div>` : ''}
            ${bankData.email ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Email:</span><span style="color: #1f2937;">${bankData.email}</span></div>` : ''}
            ${bankData.monthly_salary_credits && bankData.monthly_salary_credits.length > 0 ? `<div style="padding: 8px 0;"><span style="font-weight: 600; color: #374151; display: block; margin-bottom: 8px;">Monthly Salary Credits:</span><div style="max-height: 150px; overflow-y: auto; background: #f9fafb; padding: 8px; border-radius: 4px;">${bankData.monthly_salary_credits.map(credit => `<div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #e5e7eb;"><span style="color: #6b7280; font-size: 13px;">${credit.month || credit.date}</span><span style="color: #10b981; font-weight: 600; font-size: 13px;">₹${credit.amount ? credit.amount.toLocaleString('en-IN') : 'N/A'}</span></div>`).join('')}</div></div>` : ''}
          </div>
        </div>
      `;
    } else {
      html += '<div></div>'; // Empty placeholder
    }
  
    // Vehicle Details Card (if available)
    if (Object.keys(vehicleData).length > 0) {
      html += `
        <div class="document-details-section">
          <h4>🚗 Vehicle Details</h4>
          <div style="display: flex; flex-direction: column; gap: 10px;">
            ${vehicleData.dealer ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Dealer:</span><span style="color: #1f2937;">${vehicleData.dealer}</span></div>` : ''}
            ${vehicleData.vehicle ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Vehicle:</span><span style="color: #1f2937;">${vehicleData.vehicle}</span></div>` : ''}
            ${vehicleData.type ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Type:</span><span style="color: #1f2937;">${vehicleData.type}</span></div>` : ''}
            ${vehicleData.fuel_type ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Fuel Type:</span><span style="color: #1f2937;">${vehicleData.fuel_type}</span></div>` : ''}
            ${vehicleData.engine_capacity ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Engine Capacity:</span><span style="color: #1f2937;">${vehicleData.engine_capacity}</span></div>` : ''}
            ${vehicleData.base_price ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Base Price:</span><span style="color: #1f2937; font-weight: 700;">${vehicleData.base_price}</span></div>` : ''}
            ${vehicleData.road_tax ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Road Tax:</span><span style="color: #1f2937;">${vehicleData.road_tax}</span></div>` : ''}
            ${vehicleData.insurance ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Insurance:</span><span style="color: #1f2937;">${vehicleData.insurance}</span></div>` : ''}
            ${vehicleData.registration_charges ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Registration + Other:</span><span style="color: #1f2937;">${vehicleData.registration_charges}</span></div>` : ''}
            ${vehicleData.price ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">On-Road Price:</span><span style="color: #1f2937; font-weight: 700;">${vehicleData.price}</span></div>` : ''}
            ${vehicleData.quotation_date ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Quotation Validity:</span><span style="color: #1f2937;">${vehicleData.quotation_date}</span></div>` : ''}
            ${vehicleData.quotation_holder ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Customer:</span><span style="color: #1f2937;">${vehicleData.quotation_holder}</span></div>` : ''}
            ${vehicleData.customer_address ? `<div style="display: flex; justify-content: space-between; padding: 8px 0;"><span style="font-weight: 600; color: #374151;">Customer Address:</span><span style="color: #1f2937; text-align: right; max-width: 60%;">${vehicleData.customer_address}</span></div>` : ''}
          </div>
        </div>
      `;
    } else if (Object.keys(propertyData).length > 0) {
      // Property Details Card (if available and no vehicle data)
      html += `
        <div class="document-details-section">
          <h4>🏠 Property Details</h4>
          <div style="display: flex; flex-direction: column; gap: 10px;">
            ${propertyData.location ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Location:</span><span style="color: #1f2937; text-align: right; max-width: 60%;">${propertyData.location}</span></div>` : ''}
            ${propertyData.seller ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Seller:</span><span style="color: #1f2937;">${propertyData.seller}</span></div>` : ''}
            ${propertyData.buyer ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Buyer:</span><span style="color: #1f2937;">${propertyData.buyer}</span></div>` : ''}
            ${propertyData.rate ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Rate:</span><span style="color: #1f2937; font-weight: 700;">₹${typeof propertyData.rate === 'number' ? propertyData.rate.toLocaleString('en-IN') : propertyData.rate}</span></div>` : ''}
            ${propertyData.type ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Type:</span><span style="color: #1f2937;">${propertyData.type}</span></div>` : ''}
            ${propertyData.plot_area ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Plot Area:</span><span style="color: #1f2937;">${propertyData.plot_area}</span></div>` : ''}
            ${propertyData.survey_number ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Survey Number:</span><span style="color: #1f2937;">${propertyData.survey_number}</span></div>` : ''}
            ${propertyData.deed_date ? `<div style="display: flex; justify-content: space-between; padding: 8px 0;"><span style="font-weight: 600; color: #374151;">Deed Date:</span><span style="color: #1f2937;">${propertyData.deed_date}</span></div>` : ''}
          </div>
        </div>
      `;
    } else {
      html += '<div></div>'; // Empty placeholder
    }
    
    html += '</div>'; // Close row 2
  }
  

  
  html += '</div>';
  
  return html;
}

window.approveApplication = async function(appId) {
  const reason = document.getElementById('action-reason').value.trim();
  
  if (!reason) {
    alert('Please enter a reason for approval');
    return;
  }
  
  const statusEl = document.getElementById('action-status');
  statusEl.textContent = 'Processing approval...';
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason })
    });
    
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(txt);
    }
    
    statusEl.innerHTML = '<span class="success-text">✓ Application approved successfully!</span>';
    
    document.querySelectorAll('.btn-approve, .btn-reject').forEach(btn => btn.disabled = true);
    document.getElementById('action-reason').disabled = true;
    
    setTimeout(() => {
      viewApp(appId);
    }, 2000);
    
  } catch (error) {
    console.error('Error:', error);
    statusEl.innerHTML = `<span class="error-text">Error: ${error.message}</span>`;
  }
};

window.rejectApplication = async function(appId) {
  const reason = document.getElementById('action-reason').value.trim();
  
  if (!reason) {
    alert('Please enter a reason for rejection');
    return;
  }
  
  const statusEl = document.getElementById('action-status');
  statusEl.textContent = 'Processing rejection...';
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason })
    });
    
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(txt);
    }
    
    statusEl.innerHTML = '<span class="error-text">✓ Application rejected.</span>';
    
    document.querySelectorAll('.btn-approve, .btn-reject').forEach(btn => btn.disabled = true);
    document.getElementById('action-reason').disabled = true;
    
    setTimeout(() => {
      viewApp(appId);
    }, 2000);
    
  } catch (error) {
    console.error('Error:', error);
    statusEl.innerHTML = `<span class="error-text">Error: ${error.message}</span>`;
  }
};

window.openDraftModal = function(appId, type, isCounterOffer = false) {
  const modalTitle = isCounterOffer ? '📧 Send Alternative Offer Email' : (type === 'customer' ? '📧 Draft Email to Customer' : '📋 Draft Internal Note');
  const modalHTML = `
    <div id="draft-modal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center;">
      <div style="background: white; border-radius: 12px; width: 90%; max-width: 700px; max-height: 85vh; display: flex; flex-direction: column; box-shadow: 0 20px 60px rgba(0,0,0,0.3);">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; display: flex; justify-content: space-between; align-items: center; border-radius: 12px 12px 0 0;">
          <h3 style="margin: 0; font-size: 1.3rem;">${modalTitle}</h3>
          <button onclick="closeDraftModal()" style="background: rgba(255,255,255,0.2); border: none; color: white; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 16px;">✕</button>
        </div>
        <div style="padding: 24px; flex: 1; display: flex; flex-direction: column; overflow: hidden;">
          <div id="modal-status" style="margin-bottom: 16px; padding: 12px; background: #f0f9ff; border-radius: 6px; color: #0369a1; flex-shrink: 0;">🤖 Generating ${type === 'customer' ? 'email' : 'note'}...</div>
          <textarea id="modal-draft-content" style="width: 100%; max-height: 300px; min-height: 200px; border: 2px solid #e5e7eb; border-radius: 8px; padding: 16px; font-size: 14px; line-height: 1.5; font-family: 'Segoe UI', Arial, sans-serif; resize: none; box-sizing: border-box; overflow-y: auto;" placeholder="Generating message..."></textarea>
          <div style="display: flex; gap: 12px; margin-top: 16px; justify-content: flex-end; flex-shrink: 0;">
            ${type === 'customer' ? 
              `<button onclick="sendEmail()" style="background: #10b981; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">${isCounterOffer ? '📧 Send Alternative Offer' : '📧 Send Email'}</button>` : 
              `<button onclick="copyModalContent()" style="background: #6b7280; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">📋 Copy</button>`
            }
            <button onclick="closeDraftModal()" style="background: #667eea; color: white; padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">Close</button>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
  window.currentDraftAppId = appId;
  window.currentIsCounterOffer = isCounterOffer;
  generateDraftMessage(appId, type, isCounterOffer);
};

window.closeDraftModal = function() {
  const modal = document.getElementById('draft-modal');
  if (modal) modal.remove();
};

window.copyModalContent = function() {
  const contentEl = document.getElementById('modal-draft-content');
  contentEl.select();
  document.execCommand('copy');
  
  const copyBtn = event.target;
  const originalText = copyBtn.textContent;
  copyBtn.textContent = '✓ Copied!';
  copyBtn.style.background = '#10b981';
  
  setTimeout(() => {
    copyBtn.textContent = originalText;
    copyBtn.style.background = '#6b7280';
  }, 2000);
};

window.sendEmail = async function() {
  const contentEl = document.getElementById('modal-draft-content');
  const emailContent = contentEl.value;
  const appId = window.currentDraftAppId;
  const isCounterOffer = window.currentIsCounterOffer;
  
  if (!emailContent.trim()) {
    alert('Please generate or enter email content first.');
    return;
  }
  
  const sendBtn = event.target;
  const originalText = sendBtn.textContent;
  sendBtn.textContent = '📧 Sending...';
  sendBtn.disabled = true;
  
  // Show loading overlay with email generation message
  const loadingOverlay = document.createElement('div');
  loadingOverlay.className = 'loading-overlay';
  loadingOverlay.innerHTML = `
    <div class="loading-content">
      <div class="loader"></div>
      <p>Generating and sending email to customer...</p>
      <div class="small" style="margin-top: 8px; color: #6b7280;">Please wait while we process your request</div>
    </div>
  `;
  document.body.appendChild(loadingOverlay);
  
  try {
    // If this is a counter-offer email, update the application status FIRST
    if (isCounterOffer) {
      const counterResp = await fetch(`${API_BASE}/applications/${appId}/counter-offer-decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          decision: 'offer_counter',
          notes: 'Counter-offer sent to customer via email'
        })
      });
      
      if (!counterResp.ok) {
        const errorText = await counterResp.text();
        throw new Error(`Failed to update counter-offer status: ${errorText}`);
      }
    }
    
    // Store email in database
    const resp = await fetch(`${API_BASE}/applications/${appId}/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        email_content: emailContent,
        email_type: isCounterOffer ? 'counter_offer' : 'customer'
      })
    });
    
    if (!resp.ok) throw new Error('Failed to send email');
    
    // Remove loading overlay
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.remove();
    }
    
    // Close current modal
    closeDraftModal();
    
    // Show success modal
    showEmailSentModal();
    
    // Refresh the application view
    setTimeout(() => {
      viewApp(appId);
    }, 2000);
    
  } catch (error) {
    // Remove loading overlay on error
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.remove();
    }
    
    alert('Error sending email: ' + error.message);
    sendBtn.textContent = originalText;
    sendBtn.disabled = false;
  }
};

function showEmailSentModal() {
  const successModalHTML = `
    <div id="success-modal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1001; display: flex; align-items: center; justify-content: center;">
      <div style="background: white; border-radius: 12px; padding: 40px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,0.3); max-width: 400px;">
        <div style="font-size: 60px; color: #10b981; margin-bottom: 20px;">✓</div>
        <h3 style="color: #10b981; margin: 0 0 10px 0; font-size: 1.5rem;">Email Sent Successfully!</h3>
        <p style="color: #6b7280; margin: 0 0 30px 0;">The email has been sent to the customer and stored in the system.</p>
        <button onclick="closeSuccessModal()" style="background: #10b981; color: white; padding: 12px 24px; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">OK</button>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', successModalHTML);
}

window.closeSuccessModal = function() {
  const modal = document.getElementById('success-modal');
  if (modal) modal.remove();
};

window.prepareCounterOfferEmail = function(appId) {
  // Open draft modal with counter-offer information pre-filled
  openDraftModal(appId, 'customer', true);
};

// New function to handle counter-offer responses from modal
window.handleCustomerCounterResponseFromModal = async function(appId, response) {
  const actionText = response === 'accept' ? 'accept' : 'decline';
  
  let reason = '';
  if (response === 'reject') {
    reason = prompt('Please provide a reason for declining the counter-offer:');
    if (!reason || reason.trim() === '') {
      alert('Please provide a reason for declining the counter-offer.');
      return;
    }
  } else {
    if (!confirm(`Are you sure you want to ${actionText} this counter-offer?`)) {
      return;
    }
  }
  
  // Update counter-offer status in modal
  const statusEl = document.getElementById('counter-offer-status');
  const buttonsEl = document.getElementById('counter-offer-buttons');
  
  if (statusEl) {
    statusEl.innerHTML = `<div style="color: #667eea; font-weight: 600;">Processing your ${actionText} response...</div>`;
  }
  
  if (buttonsEl) {
    buttonsEl.style.opacity = '0.5';
    buttonsEl.style.pointerEvents = 'none';
  }
  
  try {
    // Call backend to save customer response
    const resp = await fetch(`${API_BASE}/applications/${appId}/customer-counter-response`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ response, reason: reason.trim() })
    });
    
    if (!resp.ok) {
      const errorText = await resp.text();
      throw new Error(errorText || 'Failed to process response');
    }
    
    // Update status in modal
    const successColor = response === 'accept' ? '#10b981' : '#ef4444';
    const successIcon = response === 'accept' ? '✅' : '❌';
    const successTitle = response === 'accept' ? 'Counter-Offer Accepted!' : 'Counter-Offer Declined';
    const successMessage = response === 'accept' 
      ? 'Thank you for accepting our counter-offer! Your loan application has been approved.' 
      : (reason ? `Your response has been recorded. Reason: ${reason}` : 'Your response has been recorded.');
    
    if (statusEl) {
      statusEl.innerHTML = `
        <div style="background: ${response === 'accept' ? '#f0fdf4' : '#fef2f2'}; border: 1px solid ${successColor}; border-radius: 8px; padding: 12px; margin-top: 8px;">
          <div style="color: ${successColor}; font-weight: 600; margin-bottom: 4px;">${successIcon} ${successTitle}</div>
          <div style="color: #6b7280; font-size: 13px;">${successMessage}</div>
        </div>
      `;
    }
    
    if (buttonsEl) {
      buttonsEl.innerHTML = `
        <div style="background: #f3f4f6; padding: 12px; border-radius: 8px; color: #6b7280; font-size: 14px;">
          Response submitted successfully. You can close this window.
        </div>
      `;
    }
    
    // Auto-close modal after 4 seconds and refresh tracking
    setTimeout(() => {
      const modal = document.querySelector('div[style*="position: fixed"]');
      if (modal && modal.style.zIndex === '1000') {
        modal.remove();
      }
      // Refresh tracking if we're in customer portal
      if (document.getElementById('track-section') && !document.getElementById('track-section').classList.contains('hidden')) {
        trackApplication();
      }
    }, 4000);
    
  } catch (error) {
    console.error('Error:', error);
    
    if (statusEl) {
      statusEl.innerHTML = `<div style="color: #ef4444; font-weight: 600;">Error: ${error.message}</div>`;
    }
    
    if (buttonsEl) {
      buttonsEl.style.opacity = '1';
      buttonsEl.style.pointerEvents = 'auto';
    }
  }
};

window.handleCustomerCounterResponse = async function(appId, response) {
  const actionText = response === 'accept' ? 'accept' : 'decline';
  
  let reason = '';
  if (response === 'reject') {
    reason = prompt('Please provide a reason for declining the counter-offer:');
    if (!reason || reason.trim() === '') {
      alert('Please provide a reason for declining the counter-offer.');
      return;
    }
  } else {
    if (!confirm(`Are you sure you want to ${actionText} this counter-offer?`)) {
      return;
    }
  }
  
  // Close the message modal first
  const messageModal = document.querySelector('#close-message-modal');
  if (messageModal) {
    messageModal.click();
  }
  
  // Show loading overlay
  const loadingOverlay = document.createElement('div');
  loadingOverlay.className = 'loading-overlay';
  loadingOverlay.innerHTML = `
    <div class="loading-content">
      <div class="loader"></div>
      <p>Processing your ${actionText} response...</p>
      <div class="small" style="margin-top: 8px; color: #6b7280;">Updating application status</div>
    </div>
  `;
  document.body.appendChild(loadingOverlay);
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}/customer-counter-response`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ response, reason: reason.trim() })
    });
    
    if (!resp.ok) {
      const errorText = await resp.text();
      throw new Error(errorText || 'Failed to process response');
    }
    
    const result = await resp.json();
    
    // Remove loading overlay
    if (loadingOverlay) {
      loadingOverlay.remove();
    }
    
    // Show success message with appropriate styling
    const successColor = response === 'accept' ? '#10b981' : '#ef4444';
    const successIcon = response === 'accept' ? '✓' : '✗';
    const successTitle = response === 'accept' ? 'Counter-Offer Accepted!' : 'Counter-Offer Declined';
    
    const successModal = `
      <div id="response-modal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center;">
        <div style="background: white; border-radius: 12px; padding: 30px; text-align: center; max-width: 450px; box-shadow: 0 20px 60px rgba(0,0,0,0.3);">
          <div style="font-size: 60px; color: ${successColor}; margin-bottom: 16px;">${successIcon}</div>
          <h3 style="color: ${successColor}; margin-bottom: 12px; font-size: 1.5rem;">${successTitle}</h3>
          <p style="color: #6b7280; margin-bottom: 20px; line-height: 1.5; font-size: 14px;">${result.message}</p>
          <button onclick="document.getElementById('response-modal').remove(); trackApplication();" style="background: #667eea; color: white; padding: 12px 24px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px;">OK</button>
        </div>
      </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', successModal);
    
  } catch (error) {
    console.error('Error:', error);
    
    // Remove loading overlay on error
    if (loadingOverlay) {
      loadingOverlay.remove();
    }
    
    alert('Error processing response: ' + error.message);
  }
};

async function downloadApprovalPDF(appId) {
  try {
    // Show loading state
    const btn = event.target;
    const originalText = btn.innerHTML;
    btn.innerHTML = '🔄 Generating PDF...';
    btn.disabled = true;
    
    const response = await fetch(`${API_BASE}/applications/${appId}/download-approval-pdf`);
    
    if (!response.ok) {
      throw new Error('Failed to generate PDF');
    }
    
    // Get the PDF blob
    const blob = await response.blob();
    
    // Create download link
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Loan_Approval_${appId}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    // Reset button
    btn.innerHTML = '✓ Downloaded!';
    btn.style.background = '#059669';
    setTimeout(() => {
      btn.innerHTML = originalText;
      btn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
      btn.disabled = false;
    }, 2000);
    
  } catch (error) {
    console.error('Error downloading PDF:', error);
    alert('Failed to download PDF. Please try again.');
    const btn = event.target;
    btn.innerHTML = '💾 Download Approval PDF';
    btn.disabled = false;
  }
}

// ==================== RISK ANALYSIS FUNCTIONS ====================
// Added for Risk Analysis functionality

async function loadRiskAnalysis(appId) {
  const contentEl = document.getElementById('risk-analysis-content');
  if (!contentEl) return;
  
  // Show loading state
  contentEl.innerHTML = `
    <div style="text-align: center; padding: 20px;">
      <div class="loader" style="margin: 0 auto;"></div>
      <p style="margin-top: 15px; color: #ef4444;">Analyzing risk factors...</p>
    </div>
  `;
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}/risk-analysis`);
    
    if (!resp.ok) {
      throw new Error('Failed to load risk analysis');
    }
    
    const riskData = await resp.json();
    displayRiskAnalysis(riskData);
    
  } catch (error) {
    console.error('Risk analysis error:', error);
    contentEl.innerHTML = `
      <div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 8px; padding: 16px; color: #991b1b;">
        <h5 style="margin-top: 0; color: #ef4444;">❌ Risk Analysis Unavailable</h5>
        <p style="margin-bottom: 0; font-size: 14px;">Unable to calculate risk analysis. Please try refreshing the page.</p>
      </div>
    `;
  }
}

function displayRiskAnalysis(riskData) {
  const contentEl = document.getElementById('risk-analysis-content');
  if (!contentEl) return;
  
  // Determine colors based on risk level
  let riskColor, riskBg, riskIcon, aiIcon, aiColor;
  
  switch(riskData.risk_level) {
    case 'High':
      riskColor = '#ef4444';
      riskBg = '#fef2f2';
      riskIcon = '🔴';
      aiIcon = '❌';
      aiColor = '#ef4444';
      break;
    case 'Medium':
      riskColor = '#f59e0b';
      riskBg = '#fffbeb';
      riskIcon = '🟡';
      aiIcon = '⚠️';
      aiColor = '#f59e0b';
      break;
    default: // Low
      riskColor = '#10b981';
      riskBg = '#f0fdf4';
      riskIcon = '🟢';
      aiIcon = '✅';
      aiColor = '#10b981';
  }
  
  contentEl.innerHTML = `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
      <!-- Risk Score Card -->
      <div style="background: ${riskBg}; border: 2px solid ${riskColor}; border-radius: 12px; padding: 20px; text-align: center;">
        <h5 style="color: ${riskColor}; margin-top: 0; margin-bottom: 12px; font-size: 1.1rem;">Risk Score</h5>
        <div style="font-size: 3rem; font-weight: 700; color: ${riskColor}; margin-bottom: 8px;">${riskData.risk_score}</div>
        <div style="display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 12px;">
          <span style="font-size: 1.5rem;">${riskIcon}</span>
          <span style="font-size: 1.2rem; font-weight: 600; color: ${riskColor};">${riskData.risk_level} Risk</span>
        </div>
        <div style="font-size: 13px; color: #6b7280;">
          ${riskData.critical_issues} critical, ${riskData.warning_issues} warnings
        </div>
      </div>
      
      <!-- AI Analysis Card -->
      <div style="background: white; border: 2px solid ${aiColor}; border-radius: 12px; padding: 20px; text-align: center;">
        <h5 style="color: ${aiColor}; margin-top: 0; margin-bottom: 12px; font-size: 1.1rem;">Analysis by AI</h5>
        <div style="font-size: 2.5rem; margin-bottom: 12px;">${aiIcon}</div>
        <div style="font-size: 1.3rem; font-weight: 700; color: ${aiColor}; margin-bottom: 8px;">${riskData.ai_analysis}</div>
        <div style="font-size: 14px; color: #6b7280; line-height: 1.4;">
          ${riskData.ai_analysis === 'Rejected' ? 'High risk detected in documents' : 
            riskData.ai_analysis === 'Under Review' ? 'Moderate risk requires review' : 
            'Low risk, documents appear consistent'}
        </div>
      </div>
    </div>
    
    ${riskData.total_issues > 0 ? `
      <div style="background: white; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; margin-top: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
        <div style="font-size: 15px; color: #374151; font-weight: 700; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 18px;">📊</span>
          Risk Assessment Summary
        </div>
        <div style="font-size: 14px; color: #6b7280; line-height: 1.6;">
          This assessment is based on ${riskData.total_issues} validation ${riskData.total_issues === 1 ? 'issue' : 'issues'} identified during document analysis.
          ${riskData.critical_issues > 0 ? `<br><strong style="color: #ef4444;">Critical Issues:</strong> ${riskData.critical_issues} ${riskData.critical_issues === 1 ? 'issue' : 'issues'} requiring immediate attention.` : ''}
          ${riskData.warning_issues > 0 ? `<br><strong style="color: #f59e0b;">Warning Issues:</strong> ${riskData.warning_issues} ${riskData.warning_issues === 1 ? 'inconsistency' : 'inconsistencies'} requiring review.` : ''}
        </div>
        <div style="margin-top: 12px; padding: 12px; background: #f8fafc; border-radius: 6px; border-left: 3px solid #667eea;">
          <div style="font-size: 13px; color: #475569; font-style: italic;">
            For detailed findings and recommendations, please review the Document Consistency Validation section above.
          </div>
        </div>
      </div>
    ` : ''}
  `;
}

// Helper function to extract plain text from HTML
function extractPlainTextFromHTML(html) {
  if (!html) return '';
  
  // Create a temporary div to parse HTML
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;
  
  // Get text content and clean it up
  let text = tempDiv.textContent || tempDiv.innerText || '';
  
  // Remove extra whitespace and line breaks
  text = text.replace(/\s+/g, ' ').trim();
  
  return text;
}

// Make sure functions are globally accessible
if (typeof window !== 'undefined') {
  window.trackApplication = trackApplication;
  window.handleCustomerCounterResponse = handleCustomerCounterResponse;
  window.handleCustomerCounterResponseFromModal = handleCustomerCounterResponseFromModal;
  window.downloadApprovalPDF = downloadApprovalPDF;
  window.loadRiskAnalysis = loadRiskAnalysis;
  window.displayRiskAnalysis = displayRiskAnalysis;
  window.extractPlainTextFromHTML = extractPlainTextFromHTML;
}

// ---------------------- Chatbot Functions ----------------------
function toggleChatbot() {
  const panel = document.getElementById('chatbot-panel');
  const btn = document.getElementById('chatbot-toggle');
  
  if (panel.classList.contains('open')) {
    panel.classList.remove('open');
    btn.style.transform = 'scale(1)';
  } else {
    panel.classList.add('open');
    btn.style.transform = 'scale(0.9)';
  }
}

async function sendChatMessage() {
  const input = document.getElementById('chatbot-input');
  const message = input.value.trim();
  
  if (!message) return;
  
  // Add user message to chat
  addChatMessage(message, 'user');
  input.value = '';
  
  // Show typing indicator
  showTypingIndicator();
  
  try {
    // Call /ask API with GET method and query parameter
    const response = await fetch(`${API_BASE}/ask?query=${encodeURIComponent(message)}`);
    
    if (!response.ok) {
      throw new Error('Failed to get response');
    }
    
    const data = await response.json();
    removeTypingIndicator();
    addChatMessage(data.answer, 'bot');
  } catch (error) {
    console.error('Chatbot error:', error);
    removeTypingIndicator();
    addChatMessage('Sorry, I encountered an error. Please try again.', 'bot');
  }
}

function addChatMessage(text, sender) {
  const messagesContainer = document.getElementById('chatbot-messages');
  
  const messageDiv = document.createElement('div');
  messageDiv.className = `chat-message ${sender}`;
  
  const avatar = document.createElement('div');
  avatar.className = `message-avatar ${sender}`;
  avatar.textContent = sender === 'bot' ? '🤖' : '👤';
  
  const content = document.createElement('div');
  content.className = `message-content ${sender}`;
  content.textContent = text;
  
  if (sender === 'user') {
    messageDiv.appendChild(content);
    messageDiv.appendChild(avatar);
  } else {
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
  }
  
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showTypingIndicator() {
  const messagesContainer = document.getElementById('chatbot-messages');
  
  const typingDiv = document.createElement('div');
  typingDiv.className = 'chat-message bot';
  typingDiv.id = 'typing-indicator';
  
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar bot';
  avatar.textContent = '🤖';
  
  const content = document.createElement('div');
  content.className = 'message-content bot';
  content.innerHTML = '<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>';
  
  typingDiv.appendChild(avatar);
  typingDiv.appendChild(content);
  
  messagesContainer.appendChild(typingDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function removeTypingIndicator() {
  const indicator = document.getElementById('typing-indicator');
  if (indicator) indicator.remove();
}

function generateBotResponse(userMessage) {
  const msg = userMessage.toLowerCase();
  
  // Loan eligibility questions
  if (msg.includes('eligib') || msg.includes('qualify')) {
    return 'To check your loan eligibility, you can use our Loan Calculator feature. Generally, you need to be at least 21 years old, have a stable income, and maintain a good credit score. Would you like to calculate your maximum eligible loan amount?';
  }
  
  // Document requirements
  if (msg.includes('document') || msg.includes('paper') || msg.includes('upload')) {
    return 'Required documents vary by loan type:\n\n• Personal Loan: ID Proof, Address Proof, Bank Statement (3 months)\n• Home Loan: ID Proof, Address Proof, Property Documents, Income Proof, IT Returns (2 years)\n• Auto Loan: ID Proof, Address Proof, Vehicle Quotation, Bank Statements\n\nAll documents should be in PDF format.';
  }
  
  // Application process
  if (msg.includes('apply') || msg.includes('application') || msg.includes('process')) {
    return 'The application process is simple:\n1. Use the Loan Calculator to check eligibility\n2. Click "Apply for Loan" and fill in your details\n3. Upload required documents\n4. Submit your application\n5. Track your application status\n\nApplications are typically reviewed within 2-3 business days.';
  }
  
  // Interest rates
  if (msg.includes('interest') || msg.includes('rate') || msg.includes('emi')) {
    return 'Our current interest rates are:\n• Personal Loan: 14% per annum\n• Home Loan: 9% per annum\n• Auto Loan: 11% per annum\n\nUse our Loan Calculator to see your estimated EMI based on your loan amount and tenure.';
  }
  
  // Tracking
  if (msg.includes('track') || msg.includes('status') || msg.includes('check')) {
    return 'You can track your application by clicking "Track Application" and entering your Application ID. You\'ll receive email notifications for any status updates. Your Application ID was provided when you submitted your application.';
  }
  
  // Loan types
  if (msg.includes('type') || msg.includes('kind') || msg.includes('personal') || msg.includes('home') || msg.includes('auto')) {
    return 'We offer three types of loans:\n\n• Personal Loan: For personal expenses, medical bills, education, etc.\n• Home Loan: For purchasing or constructing residential property\n• Auto Loan: For purchasing new or used vehicles\n\nEach has different requirements and interest rates. Which one interests you?';
  }
  
  // Processing time
  if (msg.includes('how long') || msg.includes('time') || msg.includes('when')) {
    return 'Application processing typically takes 2-3 business days. You\'ll receive email notifications at each stage. For urgent cases, please contact our support team at loans@loanportal.com.';
  }
  
  // Contact/support
  if (msg.includes('contact') || msg.includes('support') || msg.includes('help') || msg.includes('phone') || msg.includes('email')) {
    return 'You can reach us at:\n• Email: support@loanportal.com (Technical)\n• Email: loans@loanportal.com (Loan inquiries)\n• Hours: Monday-Friday, 9 AM - 6 PM\n\nFor immediate assistance, please email us with your Application ID.';
  }
  
  // Credit score
  if (msg.includes('credit') || msg.includes('score') || msg.includes('cibil')) {
    return 'A good credit score (650+) improves your chances of approval and may get you better interest rates. We consider credit scores between 300-900. Use our Loan Calculator to see how your credit score affects your eligibility.';
  }
  
  // Default response
  return 'I\'m here to help! I can assist you with:\n• Loan eligibility and calculator\n• Document requirements\n• Application process\n• Interest rates and EMI\n• Application tracking\n• Loan types\n\nWhat would you like to know more about?';
}

// Make chatbot functions globally accessible
window.toggleChatbot = toggleChatbot;
window.sendChatMessage = sendChatMessage;

function showSuccessModal(applicationId) {
  const successModalHTML = `
    <div id="application-success-modal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 1001; display: flex; align-items: center; justify-content: center;">
      <div style="background: white; border-radius: 16px; padding: 40px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,0.3); max-width: 500px; margin: 20px;">
        <div style="font-size: 80px; color: #10b981; margin-bottom: 20px;">✓</div>
        <h2 style="color: #10b981; margin: 0 0 16px 0; font-size: 1.8rem; font-weight: 700;">Application Submitted Successfully!</h2>
        <div style="background: linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(5, 150, 105, 0.1)); padding: 16px; border-radius: 12px; margin: 20px 0; border: 1px solid rgba(16, 185, 129, 0.2);">
          <p style="color: #374151; margin: 0 0 8px 0; font-size: 16px;"><strong>Application ID:</strong> ${applicationId}</p>
          <p style="color: #6b7280; margin: 0; font-size: 14px;">Please save this ID for tracking your application</p>
        </div>
        <p style="color: #6b7280; margin: 0 0 30px 0; line-height: 1.6;">Your loan application has been submitted and is now pending review by our underwriting team. You will receive email notifications about your application status.</p>
        <button onclick="closeApplicationSuccessModal()" style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 14px 32px; border: none; border-radius: 10px; cursor: pointer; font-size: 16px; font-weight: 600; box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3); transition: all 0.3s ease;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 8px 24px rgba(16, 185, 129, 0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 16px rgba(16, 185, 129, 0.3)'">OK</button>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', successModalHTML);
}

window.closeApplicationSuccessModal = function() {
  const modal = document.getElementById('application-success-modal');
  if (modal) modal.remove();
  backToHome();
};

async function generateDraftMessage(appId, type, isCounterOffer = false) {
  const statusEl = document.getElementById('modal-status');
  const contentEl = document.getElementById('modal-draft-content');
  
  // Show enhanced loading state with progress indication
  const messageType = isCounterOffer ? 'alternative offer email' : (type === 'customer' ? 'customer email' : 'internal note');
  statusEl.innerHTML = `🤖 Generating ${messageType} with AI...`;
  statusEl.style.background = '#f0f9ff';
  statusEl.style.color = '#0369a1';
  contentEl.value = `AI is analyzing application data and generating personalized ${messageType}...\n\nThis may take a few moments.`;
  contentEl.disabled = true;
  
  // Add progress animation
  let dots = 0;
  const progressInterval = setInterval(() => {
    dots = (dots + 1) % 4;
    const dotString = '.'.repeat(dots);
    statusEl.innerHTML = `🤖 Generating ${messageType} with AI${dotString}`;
  }, 500);
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}/draft-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        type, 
        email_purpose: isCounterOffer ? 'alternative_offer' : 'draft'
      })
    });
    
    clearInterval(progressInterval);
    
    if (!resp.ok) throw new Error('Failed to generate draft message');
    
    const result = await resp.json();
    
    if (result.status === 'success') {
      contentEl.value = result.draft_message;
      contentEl.disabled = false;
      if (isCounterOffer) {
        statusEl.innerHTML = '✅ Alternative offer email generated successfully! This email offers an alternative loan amount instead of rejecting the application.';
      } else {
        statusEl.innerHTML = '✅ Message generated successfully! You can edit it below before sending.';
      }
      statusEl.style.background = '#f0fdf4';
      statusEl.style.color = '#166534';
    } else {
      throw new Error(result.error || 'Failed to generate message');
    }
    
  } catch (error) {
    clearInterval(progressInterval);
    statusEl.innerHTML = `❌ Error: ${error.message}`;
    statusEl.style.background = '#fef2f2';
    statusEl.style.color = '#dc2626';
    contentEl.value = 'Error generating message. Please try again or enter your message manually.';
    contentEl.disabled = false;
  }
}

function formatExtractedData(data, docNumber) {
  if (!data) return '<div class="small">No data extracted</div>';
  
  let html = `<h4>Document ${docNumber}</h4>`;
  
  const docType = data.doc_type || 'UNKNOWN';
  
  if (docType === 'PAN') {
    html += formatPANData(data);
  } else if (docType === 'AADHAAR') {
    html += formatAadhaarData(data);
  } else if (docType === 'BANK_STATEMENT') {
    html += formatBankStatementData(data);
  } else if (docType === 'PROPERTY_DOCUMENT' || data.document_type === 'property_document') {
    html += formatPropertyDocumentData(data);
  } else {
    html += formatGenericData(data);
  }
  
  return html;
}

function formatExtractedDataInline(data) {
  if (!data) return '';

  let html = '';

  const docTypeRaw = (data.doc_type || data.document_type || 'unknown').toLowerCase().trim();

  let vehicleData = data;
  if (data.extracted_fields) {
    vehicleData = data.extracted_fields;
  }
  if (
    docTypeRaw === 'auto_loan' ||
    docTypeRaw === 'vehicle' ||
    docTypeRaw === 'vehicle quotation' ||
    docTypeRaw === 'vehicle_quotation' ||
    docTypeRaw === 'quotation' ||
    'Dealer' in vehicleData ||
    'Vehicle' in vehicleData ||
    'On-road Price' in vehicleData ||
    'Quotation Date' in vehicleData ||
    'Quotation For' in vehicleData
  ) {
    html += '<div class="document-section">';
    html += `<div class="data-row"><div class="data-label">Dealer:</div><div class="data-value">${String(vehicleData['Dealer'] ?? '')}</div></div>`;
    html += `<div class="data-row"><div class="data-label">Vehicle:</div><div class="data-value">${String(vehicleData['Vehicle'] ?? '')}</div></div>`;
    html += `<div class="data-row"><div class="data-label">On-road Price:</div><div class="data-value">${String(vehicleData['On-road Price'] ?? '')}</div></div>`;
    html += `<div class="data-row"><div class="data-label">Quotation Date:</div><div class="data-value">${String(vehicleData['Quotation Date'] ?? '')}</div></div>`;
    if (vehicleData['Quotation Holder']) {
      html += `<div class="data-row"><div class="data-label">Quotation For:</div><div class="data-value">${String(vehicleData['Quotation Holder'])}</div></div>`;
    }
    html += '</div>';
  } else if (docTypeRaw === 'pan') {
    html += formatPANDataInline(data);
  } else if (docTypeRaw === 'aadhaar' || docTypeRaw === 'identity_proof') {
    html += formatAadhaarDataInline(data);
  } else if (docTypeRaw === 'bank_statement' || docTypeRaw === 'bankstatement') {
    html += formatBankStatementDataInline(data);
  } else {
    html += formatGenericDataInline(data);
  }

  return html;
}

function formatPANData(data) {
  let html = '<div class="data-row"><div class="data-label">Document Type:</div><div class="data-value">PAN Card</div></div>';
  
  if (data.name) {
    html += `<div class="data-row"><div class="data-label">Name:</div><div class="data-value">${data.name}</div></div>`;
  }
  if (data.pan_number) {
    html += `<div class="data-row"><div class="data-label">PAN Number:</div><div class="data-value">${data.pan_number}</div></div>`;
  }
  if (data.father_name) {
    html += `<div class="data-row"><div class="data-label">Father's Name:</div><div class="data-value">${data.father_name}</div></div>`;
  }
  if (data.dob) {
    html += `<div class="data-row"><div class="data-label">Date of Birth:</div><div class="data-value">${formatDate(data.dob)}</div></div>`;
  }
  if (data.confidence) {
    html += `<div class="data-row"><div class="data-label">Confidence:</div><div class="data-value">${(data.confidence * 100).toFixed(0)}%</div></div>`;
  }
  
  return html;
}

function formatPANDataInline(data) {
  let html = '';
  
  if (data.pan_number) {
    html += `<div class="data-row"><div class="data-label">PAN Number:</div><div class="data-value">${data.pan_number}</div></div>`;
  }
  if (data.father_name) {
    html += `<div class="data-row"><div class="data-label">Father's Name:</div><div class="data-value">${data.father_name}</div></div>`;
  }
  if (data.dob) {
    html += `<div class="data-row"><div class="data-label">Date of Birth:</div><div class="data-value">${formatDate(data.dob)}</div></div>`;
  }
  
  return html;
}

function formatAadhaarData(data) {
  let html = '<div class="data-row"><div class="data-label">Document Type:</div><div class="data-value">Aadhaar Card</div></div>';
  
  if (data.name) {
    html += `<div class="data-row"><div class="data-label">Name:</div><div class="data-value">${data.name}</div></div>`;
  }
  if (data.aadhaar_number) {
    html += `<div class="data-row"><div class="data-label">Aadhaar Number:</div><div class="data-value">${data.aadhaar_number}</div></div>`;
  }
  if (data.address) {
    html += `<div class="data-row"><div class="data-label">Address:</div><div class="data-value">${data.address}</div></div>`;
  }
  if (data.dob) {
    html += `<div class="data-row"><div class="data-label">Date of Birth:</div><div class="data-value">${formatDate(data.dob)}</div></div>`;
  }
  if (data.confidence) {
    html += `<div class="data-row"><div class="data-label">Confidence:</div><div class="data-value">${(data.confidence * 100).toFixed(0)}%</div></div>`;
  }
  
  return html;
}

function formatAadhaarDataInline(data) {
  let html = '';

  if (data.aadhaar_number) {
    const masked = data.aadhaar_number.replace(/(\d{8})(\d{4})/, 'XXXXXXXX$2');
    html += `<div class="data-row"><div class="data-label">Aadhaar Number:</div><div class="data-value">${masked}</div></div>`;
  }
  if (data.address) {
    html += `<div class="data-row"><div class="data-label">Address:</div><div class="data-value">${data.address}</div></div>`;
  }
  if (data.dob) {
    html += `<div class="data-row"><div class="data-label">Date of Birth:</div><div class="data-value">${formatDate(data.dob)}</div></div>`;
  }

  return html;
}

function formatBankStatementData(data) {
  let html = '<div class="document-section">';
  html += '<div class="data-row"><div class="data-label">Document Type:</div><div class="data-value">Bank Statement</div></div>';

  if (data.bank_name) {
    html += `<div class="data-row"><div class="data-label">Bank Name:</div><div class="data-value">${data.bank_name}</div></div>`;
  }
  if (data.account_holder) {
    html += `<div class="data-row"><div class="data-label">Account Holder:</div><div class="data-value">${data.account_holder}</div></div>`;
  }
  if (data.account_number_masked) {
    html += `<div class="data-row"><div class="data-label">Account Number:</div><div class="data-value">${data.account_number_masked}</div></div>`;
  } else if (data.account_number) {
    html += `<div class="data-row"><div class="data-label">Account Number:</div><div class="data-value">${data.account_number}</div></div>`;
  }
  if (data.branch) {
    html += `<div class="data-row"><div class="data-label">Branch:</div><div class="data-value">${data.branch}</div></div>`;
  }
  if (data.statement_period_from && data.statement_period_to) {
    html += `<div class="data-row"><div class="data-label">Statement Period:</div><div class="data-value">${formatDate(data.statement_period_from)} to ${formatDate(data.statement_period_to)}</div></div>`;
  }
  if (data.monthly_income_estimate) {
    html += `<div class="data-row"><div class="data-label">Monthly Income (Est.):</div><div class="data-value">₹${data.monthly_income_estimate.toLocaleString('en-IN')}</div></div>`;
    let annualIncome = data.monthly_income_estimate * 12;
    html += `<div class="data-row"><div class="data-label">Average Annual Income (Est.):</div><div class="data-value">₹${annualIncome.toLocaleString('en-IN')}</div></div>`;
  }
  if (data.transactions_sample && data.transactions_sample.length > 0) {
    const docTypeRaw = (data.doc_type || data.document_type || 'unknown').toLowerCase().trim();
    if (docTypeRaw !== 'home_loan' && docTypeRaw !== 'home loan') {
      html += '<div class="data-row"><div class="data-label">Recent Transactions:</div><div class="data-value"><ul>';
      const recentTransactions = data.transactions_sample.slice(0, 3);
      recentTransactions.forEach(tx => {
        html += `<li>${formatDate(tx.date) || 'N/A'} - ${tx.description || 'No Description'} - ${tx.amount || ''} (Balance: ${tx.balance || 'N/A'})</li>`;
      });
      html += '</ul></div></div>';
    }
  }
  if (data.confidence) {
    html += `<div class="data-row"><div class="data-label">Confidence:</div><div class="data-value">${(data.confidence * 100).toFixed(0)}%</div></div>`;
  }

  html += '</div>';
  return html;
}

function formatBankStatementDataInline(data) {
  let html = '';
  
  if (data.bank_name) {
    html += `<div class="data-row"><div class="data-label">Bank Name:</div><div class="data-value">${data.bank_name}</div></div>`;
  }
  if (data.account_holder) {
    html += `<div class="data-row"><div class="data-label">Account Holder:</div><div class="data-value">${data.account_holder}</div></div>`;
  }
  if (data.account_number) {
    html += `<div class="data-row"><div class="data-label">Account Number:</div><div class="data-value">${data.account_number}</div></div>`;
  }
  if (data.ifsc_code) {
    html += `<div class="data-row"><div class="data-label">IFSC Code:</div><div class="data-value">${data.ifsc_code}</div></div>`;
  }
  if (data.micr_code) {
    html += `<div class="data-row"><div class="data-label">MICR Code:</div><div class="data-value">${data.micr_code}</div></div>`;
  }
  if (data.cif_number) {
    html += `<div class="data-row"><div class="data-label">CIF Number:</div><div class="data-value">${data.cif_number}</div></div>`;
  }
  if (data.branch) {
    html += `<div class="data-row"><div class="data-label">Branch:</div><div class="data-value">${data.branch}</div></div>`;
  }
  if (data.statement_period_from && data.statement_period_to) {
    html += `<div class="data-row"><div class="data-label">Statement Period:</div><div class="data-value">${formatDate(data.statement_period_from)} to ${formatDate(data.statement_period_to)}</div></div>`;
  }
  if (data.opening_balance !== null && data.opening_balance !== undefined) {
    html += `<div class="data-row"><div class="data-label">Opening Balance:</div><div class="data-value">₹${data.opening_balance.toLocaleString('en-IN')}</div></div>`;
  }
  if (data.closing_balance !== null && data.closing_balance !== undefined) {
    html += `<div class="data-row"><div class="data-label">Closing Balance:</div><div class="data-value">₹${data.closing_balance.toLocaleString('en-IN')}</div></div>`;
  }
  if (data.monthly_income_estimate) {
    html += `<div class="data-row"><div class="data-label">Monthly Income (Est.):</div><div class="data-value">₹${data.monthly_income_estimate.toLocaleString('en-IN')}</div></div>`;
  }
  if (data.account_type) {
    html += `<div class="data-row"><div class="data-label">Account Type:</div><div class="data-value">${data.account_type}</div></div>`;
  }
  if (data.customer_id) {
    html += `<div class="data-row"><div class="data-label">Customer ID:</div><div class="data-value">${data.customer_id}</div></div>`;
  }
  if (data.address) {
    html += `<div class="data-row"><div class="data-label">Address:</div><div class="data-value">${data.address}</div></div>`;
  }
  if (data.phone) {
    html += `<div class="data-row"><div class="data-label">Phone:</div><div class="data-value">${data.phone}</div></div>`;
  }
  if (data.email) {
    html += `<div class="data-row"><div class="data-label">Email:</div><div class="data-value">${data.email}</div></div>`;
  }
  
  return html;
}

function formatGenericData(data) {
  let html = '';
  
  const skipFields = ['extraction_method', 'confidence'];
  
  for (const [key, value] of Object.entries(data)) {
    if (skipFields.includes(key) || value === null || value === undefined) continue;
    
    const label = key.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    let displayValue = value;
    
    if (typeof value === 'object') {
      displayValue = JSON.stringify(value, null, 2);
    }
    
    html += `<div class="data-row"><div class="data-label">${label}:</div><div class="data-value">${displayValue}</div></div>`;
  }
  
  if (data.confidence) {
    html += `<div class="data-row"><div class="data-label">Confidence:</div><div class="data-value">${(data.confidence * 100).toFixed(0)}%</div></div>`;
  }
  
  return html || '<div class="small">No data available</div>';
}

function formatGenericDataInline(data) {
  let html = '';
  
  const skipFields = ['extraction_method', 'confidence', 'doc_type', 'name'];
  
  for (const [key, value] of Object.entries(data)) {
    if (skipFields.includes(key) || value === null || value === undefined) continue;
    
    const label = key.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    let displayValue = value;
    
    if (typeof value === 'object') {
      displayValue = JSON.stringify(value, null, 2);
    }
    
    html += `<div class="data-row"><div class="data-label">${label}:</div><div class="data-value">${displayValue}</div></div>`;
  }
  
  return html;
}

function formatPropertyDocumentData(data) {
  let html = '<div class="document-section">';
  html += '<div class="data-row"><div class="data-label">Document Type:</div><div class="data-value">Property Document</div></div>';

  if (data.property_address) {
    html += `<div class="data-row"><div class="data-label">Property Address:</div><div class="data-value">${data.property_address}</div></div>`;
  }
  if (data.property_type) {
    html += `<div class="data-row"><div class="data-label">Property Type:</div><div class="data-value">${data.property_type}</div></div>`;
  }
  if (data.property_value) {
    html += `<div class="data-row"><div class="data-label">Property Value:</div><div class="data-value">₹${data.property_value.toLocaleString('en-IN')}</div></div>`;
  }
  if (data.owner_name) {
    html += `<div class="data-row"><div class="data-label">Owner Name:</div><div class="data-value">${data.owner_name}</div></div>`;
  }
  if (data.confidence) {
    html += `<div class="data-row"><div class="data-label">Confidence:</div><div class="data-value">${(data.confidence * 100).toFixed(0)}%</div></div>`;
  }

  html += '</div>';
  return html;
}

function buildValidationSection(validationResult) {
  if (!validationResult) return '';
  
  const status = validationResult.overall_status || 'unknown';
  let statusIcon = '✓';
  let statusColor = '#10b981';
  let borderColor = '#10b981';
  
  if (status === 'critical') {
    statusIcon = '⚠️';
    statusColor = '#ef4444';
    borderColor = '#ef4444';
  } else if (status === 'warning') {
    statusIcon = '⚠️';
    statusColor = '#f59e0b';
    borderColor = '#f59e0b';
  } else if (status === 'pass') {
    statusIcon = '✓';
    statusColor = '#10b981';
    borderColor = '#10b981';
  }
  
  let html = `
    <div class="data-section" style="border-color: ${borderColor}; background: ${status === 'pass' ? '#f0fdf4' : status === 'critical' ? '#fef2f2' : '#fffbeb'};">
      <h4 style="color: ${statusColor};">${statusIcon} Document Consistency Validation</h4>
      <p class="small" style="margin-bottom: 16px;">${validationResult.message || 'Validation completed'}</p>
  `;
  
  if (validationResult.mismatches && validationResult.mismatches.length > 0) {
    html += '<div style="margin-top: 16px;">';
    html += '<h5 style="margin-bottom: 12px; font-size: 14px;">Mismatches Found:</h5>';
    
    // Display cards horizontally using flexbox
    html += '<div style="display: flex; gap: 12px; flex-wrap: wrap; margin-top: 12px;">';
    
    validationResult.mismatches.forEach((mismatch, index) => {
      const severityColor = mismatch.severity === 'critical' ? '#ef4444' : '#f59e0b';
      const severityBg = mismatch.severity === 'critical' ? '#fef2f2' : '#fffbeb';
      const severityLabel = mismatch.severity === 'critical' ? 'CRITICAL' : 'WARNING';
      
      html += `
        <div style="background: white; border: 1px solid ${severityColor}; border-radius: 8px; padding: 12px; flex: 1; min-width: 280px; max-width: 350px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <strong style="color: ${severityColor}; font-size: 13px;">${mismatch.field.toUpperCase().replace(/_/g, ' ')}</strong>
            <span style="background: ${severityBg}; color: ${severityColor}; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold;">${severityLabel}</span>
          </div>
          <p style="font-size: 13px; color: #6b7280; margin-bottom: 8px;">${mismatch.reason}</p>
      `;
      
      if (mismatch.applicant_value && mismatch.document_value) {
        html += `
          <div style="font-size: 12px; margin-top: 8px;">
            <div style="margin-bottom: 4px;">
              <span style="color: #6b7280;">Applicant:</span> 
              <strong>${mismatch.applicant_value}</strong>
            </div>
            <div>
              <span style="color: #6b7280;">Document (${mismatch.document_source}):</span> 
              <strong>${mismatch.document_value}</strong>
            </div>
          </div>
        `;
      } else if (mismatch.document1_value && mismatch.document2_value) {
        html += `
          <div style="font-size: 12px; margin-top: 8px;">
            <div style="margin-bottom: 4px;">
              <span style="color: #6b7280;">${mismatch.document1_source}:</span> 
              <strong>${mismatch.document1_value}</strong>
            </div>
            <div>
              <span style="color: #6b7280;">${mismatch.document2_source}:</span> 
              <strong>${mismatch.document2_value}</strong>
            </div>
          </div>
        `;
      }
      
      html += '</div>';
    });
    
    html += '</div>'; // Close flex container
    html += '</div>';
  } else if (status === 'pass') {
    html += '<p style="color: #10b981; font-weight: 500;">✓ All information is consistent across documents.</p>';
  }
  
  html += '</div>';
  
  return html;
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';

  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch (e) {
    return dateStr;
  }
}

async function generateCriticalMismatchEmail(appId) {
  try {
    const response = await fetch(`${API_BASE}/applications/${appId}/generate-critical-mismatch-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to generate email: ${errorText}`);
    }

    const result = await response.json();

    if (result.status === 'no_critical_issues') {
      alert('No critical mismatches found. This application may not require a reapplication email.');
      return;
    }

    // Display the email in a modal or new window
    showEmailModal(result.email_content, result.applicant_email, appId);

  } catch (error) {
    console.error('Error generating critical mismatch email:', error);
    alert('Failed to generate critical mismatch email. Please try again.');
  }
}

function showEmailModal(emailContent, applicantEmail, appId) {
  // Create modal overlay
  const modalOverlay = document.createElement('div');
  modalOverlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    box-sizing: border-box;
  `;

  // Create modal content
  const modal = document.createElement('div');
  modal.style.cssText = `
    background: white;
    border-radius: 12px;
    max-width: 800px;
    width: 100%;
    max-height: 90vh;
    overflow-y: auto;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  `;

  modal.innerHTML = `
    <div style="padding: 24px; border-bottom: 1px solid #e5e7eb;">
      <h3 style="margin: 0; color: #dc2626; font-size: 1.4rem;">Critical Mismatch Email - Reapplication Required</h3>
      <p style="margin: 8px 0 0 0; color: #6b7280; font-size: 14px;">Application ID: ${appId} | Recipient: ${applicantEmail}</p>
    </div>
    
    <div style="padding: 24px;">
      <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
        <h4 style="margin: 0 0 12px 0; color: #374151; font-size: 1.1rem;">Email Preview:</h4>
        <pre style="white-space: pre-wrap; font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; line-height: 1.6; margin: 0; color: #1f2937;">${emailContent}</pre>
      </div>
      
      <div style="display: flex; gap: 12px; justify-content: flex-end;">
        <button id="copy-email-btn" style="background: #10b981; color: white; padding: 10px 16px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600;">
          📋 Copy Email
        </button>
        <button id="close-modal-btn" style="background: #6b7280; color: white; padding: 10px 16px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600;">
          Close
        </button>
      </div>
    </div>
  `;

  modalOverlay.appendChild(modal);
  document.body.appendChild(modalOverlay);

  // Add event listeners
  modal.querySelector('#copy-email-btn').addEventListener('click', () => {
    navigator.clipboard.writeText(emailContent).then(() => {
      const btn = modal.querySelector('#copy-email-btn');
      const originalText = btn.textContent;
      btn.textContent = '✓ Copied!';
      btn.style.background = '#059669';
      setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = '#10b981';
      }, 2000);
    }).catch(() => {
      alert('Failed to copy email to clipboard');
    });
  });

  modal.querySelector('#close-modal-btn').addEventListener('click', () => {
    document.body.removeChild(modalOverlay);
  });

  // Close on overlay click
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
      document.body.removeChild(modalOverlay);
    }
  });

  // Close on Escape key
  const handleEscape = (e) => {
    if (e.key === 'Escape') {
      document.body.removeChild(modalOverlay);
      document.removeEventListener('keydown', handleEscape);
    }
  };
  document.addEventListener('keydown', handleEscape);
}
async function trackApplication() {
  const appId = el('track-app-id').value.trim();
  const resultEl = el('track-result');
  
  if (!appId) {
    resultEl.innerHTML = `
      <div style="background: #fffbeb; border: 1px solid #f59e0b; border-radius: 8px; padding: 16px; color: #92400e;">
        <h4 style="margin-top: 0; color: #f59e0b;">⚠️ Application ID Required</h4>
        <p style="margin-bottom: 12px;">Please enter your Application ID to track your loan application.</p>
        <p style="margin-bottom: 0; font-size: 14px;"><strong>Need help?</strong> Your Application ID is a number (like 1, 2, 3) that was provided when you submitted your application.</p>
      </div>
    `;
    resultEl.classList.remove('hidden');
    return;
  }
  
  // Validate that it's a number
  if (!/^\d+$/.test(appId)) {
    resultEl.innerHTML = `
      <div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 8px; padding: 16px; color: #991b1b;">
        <h4 style="margin-top: 0; color: #ef4444;">❌ Invalid Application ID Format</h4>
        <p style="margin-bottom: 0;">Application ID should be a number (like 1, 2, 3). Please check and try again.</p>
      </div>
    `;
    resultEl.classList.remove('hidden');
    return;
  }
  
  resultEl.innerHTML = '<div style="text-align: center; padding: 20px;"><div class="loader" style="margin: 0 auto;"></div><p style="margin-top: 15px; color: #667eea;">Loading application details...</p></div>';
  resultEl.classList.remove('hidden');
  
  try {
    const resp = await fetch(`${API_BASE}/applications/${appId}`);
    
    if (!resp.ok) {
      if (resp.status === 404) {
        resultEl.innerHTML = `
          <div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 8px; padding: 16px; color: #991b1b;">
            <h4 style="margin-top: 0; color: #ef4444;">❌ Application Not Found</h4>
            <p style="margin-bottom: 12px;">No application found with ID: <strong>${appId}</strong></p>
            <p style="margin-bottom: 12px; font-size: 14px;">Please check your Application ID and try again.</p>
            <div style="background: #f9fafb; border-radius: 6px; padding: 12px; margin-top: 12px;">
              <p style="margin: 0; font-size: 13px; color: #6b7280;"><strong>Possible reasons:</strong></p>
              <ul style="margin: 8px 0 0 0; padding-left: 16px; font-size: 13px; color: #6b7280;">
                <li>The Application ID was typed incorrectly</li>
                <li>The application hasn't been created yet</li>
                <li>The backend server is not running</li>
              </ul>
            </div>
          </div>
        `;
      } else {
        resultEl.innerHTML = `
          <div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 8px; padding: 16px; color: #991b1b;">
            <h4 style="margin-top: 0; color: #ef4444;">❌ Server Error</h4>
            <p style="margin-bottom: 0;">Unable to load application details. Please try again later or contact support.</p>
          </div>
        `;
      }
      return;
    }
    
    const app = await resp.json();
    console.log('Application data:', app); // Debug log
    displayTrackingResult(app);
    
  } catch (error) {
    console.error('Error:', error);
    resultEl.innerHTML = `
      <div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 8px; padding: 16px; color: #991b1b;">
        <h4 style="margin-top: 0; color: #ef4444;">🔌 Connection Error</h4>
        <p style="margin-bottom: 12px;">Unable to connect to the server. This usually means the backend server is not running.</p>
        <div style="background: #f9fafb; border-radius: 6px; padding: 12px; margin-top: 12px;">
          <p style="margin: 0 0 8px 0; font-size: 13px; color: #6b7280;"><strong>To fix this:</strong></p>
          <ol style="margin: 0; padding-left: 16px; font-size: 13px; color: #6b7280;">
            <li>Double-click <code>start_backend.bat</code> in the main folder</li>
            <li>Wait for "Application startup complete" message</li>
            <li>Try tracking your application again</li>
          </ol>
        </div>
      </div>
    `;
  }
}

function displayTrackingResult(app) {
  const resultEl = el('track-result');
  const statusClass = `status-${app.status.replace(/_/g, '-')}`;
  const loanType = app.loan_type.charAt(0).toUpperCase() + app.loan_type.slice(1);
  
  let messageButton = '';
  let counterOfferSection = '';
  
  // Always show View Messages button for all applications
  // Fetch email count for the button
  fetch(`${API_BASE}/applications/${app.application_id}/emails`)
    .then(resp => resp.json())
    .then(data => {
      const emailCount = data.emails ? data.emails.length : 0;
      const btn = document.querySelector(`#view-messages-btn-${app.application_id}`);
      if (btn) {
        btn.textContent = emailCount > 0 ? `📧 View Messages (${emailCount})` : '📧 View Messages';
      }
    })
    .catch(err => console.error('Error fetching email count:', err));
  
  messageButton = `<button id="view-messages-btn-${app.application_id}" onclick="viewUnderwriterMessage('${app.application_id}')" style="background: #667eea; color: white; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; margin-top: 12px;">📧 View Messages</button>`;
  
  if (app.status === 'counter_offered') {
    console.log('Counter offer data:', app.counter_offer); // Debug log
    console.log('Full app data:', app); // Debug log
    
    // Try different possible field structures for counter offer data
    let counterOfferAmount = null;
    let counterOfferEmi = null;
    let counterOfferReason = null;
    
    if (app.counter_offer) {
      counterOfferAmount = app.counter_offer.amount || app.counter_offer.ai_counter_offer_amount;
      counterOfferEmi = app.counter_offer.emi || app.counter_offer.ai_counter_offer_emi;
      counterOfferReason = app.counter_offer.reason || app.counter_offer.ai_counter_offer_reason;
    } else {
      // Check if counter offer data is directly on the app object
      counterOfferAmount = app.ai_counter_offer_amount;
      counterOfferEmi = app.ai_counter_offer_emi;
      counterOfferReason = app.ai_counter_offer_reason;
    }
    
    // Check if customer can still respond (counter offer is pending)
    const canRespond = app.counter_offer && app.counter_offer.status === 'pending_customer_response';
    
    if (counterOfferAmount) {
      counterOfferSection = `
        <div class="counter-offer-details">
          <h4 style="color: #f59e0b; margin-top: 0;">📋 Counter-Offer Details</h4>
          <div style="display: grid; grid-template-columns: 200px 1fr; gap: 12px; margin-bottom: 16px;">
            <div style="font-weight: 600; color: #374151;">Original Request:</div>
            <div>₹${app.loan_amount.toLocaleString('en-IN')}</div>
            
            <div style="font-weight: 600; color: #374151;">Counter-Offer Amount:</div>
            <div style="font-weight: 700; color: #f59e0b;">₹${counterOfferAmount.toLocaleString('en-IN')}</div>
            
            <div style="font-weight: 600; color: #374151;">Monthly EMI:</div>
            <div>₹${counterOfferEmi ? counterOfferEmi.toLocaleString('en-IN') : 'Calculating...'}</div>
            
            <div style="font-weight: 600; color: #374151;">AI Analysis:</div>
            <div style="font-size: 14px; line-height: 1.4;">${counterOfferReason || 'Based on financial analysis and risk assessment'}</div>
          </div>
          
          ${app.counter_offer && app.counter_offer.customer_response_reason ? `
            <div style="background: #f3f4f6; padding: 12px; border-radius: 6px; margin: 16px 0; border-left: 4px solid ${app.status === 'counter_offer_accepted' ? '#10b981' : '#ef4444'};">
              <div style="font-weight: 600; color: #374151; margin-bottom: 4px;">Customer Response:</div>
              <div style="font-size: 14px; color: #6b7280;">${app.counter_offer.customer_response_reason.replace(/^Customer (accepted|declined) counter-offer[^-]*(-\s*Reason:\s*)?/, '')}</div>
            </div>
          ` : ''}
          
          <div class="customer-response-buttons">
            ${canRespond ? `
              <button class="btn-accept" onclick="handleCustomerCounterResponse('${app.application_id}', 'accept')">
                ✓ Accept Counter-Offer
              </button>
              <button class="btn-decline" onclick="handleCustomerCounterResponse('${app.application_id}', 'reject')">
                ✗ Decline Counter-Offer
              </button>
            ` : `
              <div style="background: #f3f4f6; padding: 12px; border-radius: 6px; color: #6b7280; font-size: 14px;">
                ${app.status === 'counter_offer_accepted' ? '✓ You have accepted this counter-offer' : 
                  app.status === 'counter_offer_rejected' ? '✗ You have declined this counter-offer' : 
                  'Counter-offer response processed'}
              </div>
            `}
            <button id="view-messages-btn-counter-${app.application_id}" onclick="viewUnderwriterMessage('${app.application_id}')" style="background: #667eea; color: white; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-weight: 500; transition: all 0.3s ease;" onmouseover="this.style.background='#5568d3'" onmouseout="this.style.background='#667eea'">
              📧 View Messages
            </button>
          </div>
        </div>
      `;
    } else {
      counterOfferSection = `
        <div style="background: #fffbeb; border: 1px solid #f59e0b; border-radius: 6px; padding: 12px; margin: 16px 0; color: #92400e;">
          <strong>Counter-Offer Processing:</strong> Your counter-offer details are being prepared. Please check back shortly or contact us for more information.
          <div style="margin-top: 12px;">
            <button id="view-messages-btn-counter-alt-${app.application_id}" onclick="viewUnderwriterMessage('${app.application_id}')" style="background: #667eea; color: white; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-weight: 500;">📧 View Messages</button>
          </div>
        </div>
      `;
    }
  }
  
  // Add Download PDF button for approved applications
  let downloadButton = '';
  if (app.status === 'approved' || app.status === 'counter_offer_accepted') {
    downloadButton = `<button onclick="downloadApprovalPDF('${app.application_id}')" style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; transition: all 0.3s ease;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(16, 185, 129, 0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">💾 Download Approval PDF</button>`;
  }
  
  resultEl.innerHTML = `
    <div style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05)); padding: 20px; border-radius: 12px; border: 1px solid rgba(102, 126, 234, 0.2);">
      <h3 style="color: #667eea; margin-top: 0;">Application Details</h3>
      
      <div style="display: grid; grid-template-columns: 200px 1fr; gap: 12px; margin-bottom: 16px;">
        <div style="font-weight: 600; color: #374151;">Application ID:</div>
        <div>${app.application_id}</div>
        
        <div style="font-weight: 600; color: #374151;">Applicant Name:</div>
        <div>${app.name}</div>
        
        <div style="font-weight: 600; color: #374151;">Email:</div>
        <div>${app.email}</div>
        
        <div style="font-weight: 600; color: #374151;">Loan Type:</div>
        <div>${loanType} Loan</div>
        
        <div style="font-weight: 600; color: #374151;">Loan Amount:</div>
        <div>₹${app.loan_amount ? app.loan_amount.toLocaleString('en-IN') : 'N/A'}</div>
        
        <div style="font-weight: 600; color: #374151;">Status:</div>
        <div><span class="status-badge ${statusClass}">${app.status.toUpperCase()}</span></div>
      </div>
      
      ${getStatusMessage(app.status)}
      ${counterOfferSection}
      <div style="margin-top: 12px; display: flex; gap: 12px; flex-wrap: wrap;">
        ${messageButton}
        ${downloadButton}
      </div>
    </div>
  `;
}

function getStatusMessage(status) {
  switch(status) {
    case 'pending':
      return '<div style="background: #fffbeb; border: 1px solid #f59e0b; border-radius: 6px; padding: 12px; color: #92400e;"><strong>Status:</strong> Your application is under review by our underwriting team. You will be notified once a decision is made.</div>';
    case 'approved':
      return '<div style="background: #f0fdf4; border: 1px solid #10b981; border-radius: 6px; padding: 12px; color: #065f46;"><strong>Congratulations!</strong> Your loan application has been approved. Please check your email for next steps.</div>';
    case 'rejected':
      return '<div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 6px; padding: 12px; color: #991b1b;"><strong>Application Status:</strong> Unfortunately, your application could not be approved at this time. Please check the message below for details.</div>';
    case 'counter_offered':
      return '<div style="background: #fffbeb; border: 1px solid #f59e0b; border-radius: 6px; padding: 12px; color: #92400e;"><strong>Counter-Offer Received:</strong> We have a counter-offer for your loan application. Please review the details below and choose your response.</div>';
    case 'counter_offer_accepted':
      return '<div style="background: #f0fdf4; border: 1px solid #10b981; border-radius: 6px; padding: 12px; color: #065f46;"><strong>Counter-Offer Accepted!</strong> You have accepted our counter-offer. Your loan has been approved for the alternative amount.</div>';
    case 'counter_offer_rejected':
      return '<div style="background: #fef2f2; border: 1px solid #ef4444; border-radius: 6px; padding: 12px; color: #991b1b;"><strong>Counter-Offer Declined:</strong> You have declined our counter-offer. Our team will review your application for other options.</div>';
    default:
      return '<div style="background: #f3f4f6; border: 1px solid #9ca3af; border-radius: 6px; padding: 12px; color: #374151;">Application status is being processed.</div>';
  }
}

async function viewUnderwriterMessage(appId) {
  // Show loading overlay while fetching emails
  const loadingOverlay = document.createElement('div');
  loadingOverlay.className = 'loading-overlay';
  loadingOverlay.innerHTML = `
    <div class="loading-content">
      <div class="loader"></div>
      <p>Loading messages from database...</p>
      <div class="small" style="margin-top: 8px; color: #6b7280;">Fetching stored communications</div>
    </div>
  `;
  document.body.appendChild(loadingOverlay);
  
  try {
    // First, try to get stored emails from database
    const emailResp = await fetch(`${API_BASE}/applications/${appId}/emails`);
    if (emailResp.ok) {
      const emailData = await emailResp.json();
      
      if (emailData.emails && emailData.emails.length > 0) {
        // Remove loading overlay
        const loadingOverlay = document.querySelector('.loading-overlay');
        if (loadingOverlay) {
          loadingOverlay.remove();
        }
        
        // Show all emails in Gmail-style list
        showEmailListModal(emailData.emails, appId);
        return;
      }
    }
    
    // If no stored emails, get application details to generate message
    const appResp = await fetch(`${API_BASE}/applications/${appId}`);
    if (!appResp.ok) {
      throw new Error('Unable to load application details.');
    }
    
    const app = await appResp.json();
    const isCounterOffer = app.status === 'counter_offered';
    
    // Generate message if no stored emails
    const resp = await fetch(`${API_BASE}/applications/${appId}/draft-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        type: 'customer',
        email_purpose: isCounterOffer ? 'alternative_offer' : 'draft'
      })
    });
    
    if (!resp.ok) {
      throw new Error('Unable to generate message at this time.');
    }
    
    const result = await resp.json();
    
    // Remove loading overlay
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.remove();
    }
    
    // If no stored emails, show single message modal as fallback
    showMessageModal(result.draft_message || 'No message available', null, appId, isCounterOffer, null);
    
  } catch (error) {
    console.error('Error:', error);
    
    // Remove loading overlay on error
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.remove();
    }
    
    alert('Error loading messages: ' + error.message);
  }
}

// Gmail-style email list modal
function showEmailListModal(emails, appId) {
  const modalOverlay = document.createElement('div');
  modalOverlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    box-sizing: border-box;
  `;

  const modal = document.createElement('div');
  modal.style.cssText = `
    background: white;
    border-radius: 12px;
    max-width: 800px;
    width: 100%;
    max-height: 85vh;
    overflow-y: auto;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  `;

  // Sort emails to show counter-offers first
  const sortedEmails = [...emails].sort((a, b) => {
    if (a.email_type === 'counter_offer' && b.email_type !== 'counter_offer') return -1;
    if (a.email_type !== 'counter_offer' && b.email_type === 'counter_offer') return 1;
    return 0;
  });

  // Build email list HTML
  let emailListHTML = '';
  sortedEmails.forEach((email, index) => {
    const emailDate = email.sent_at ? new Date(email.sent_at).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }) : 'Date unknown';
    
    // Extract preview (first 100 characters)
    const preview = extractPlainTextFromHTML(email.content).substring(0, 100) + '...';
    
    // Determine email type icon and badge
    const isCounterOffer = email.email_type === 'counter_offer';
    const emailIcon = isCounterOffer ? '💰' : '📧';
    const badgeHTML = isCounterOffer ? '<span style="background: #f59e0b; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-left: 8px;">COUNTER-OFFER</span>' : '';
    
    emailListHTML += `
      <div class="email-item" id="email-${index}" style="border-bottom: 1px solid #e5e7eb; transition: background 0.2s ease; ${isCounterOffer ? 'background: linear-gradient(135deg, rgba(245, 158, 11, 0.05), rgba(217, 119, 6, 0.05));' : ''}">
        <div class="email-header" onclick="toggleEmail(${index})" style="padding: 16px; cursor: pointer; display: flex; justify-content: space-between; align-items: start; gap: 12px;">
          <div style="flex: 1; min-width: 0;">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">
              <span style="font-size: 18px;">${emailIcon}</span>
              <h4 style="margin: 0; color: #374151; font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${email.subject || 'No Subject'}</h4>
              ${badgeHTML}
            </div>
            <p style="margin: 4px 0 0 26px; color: #6b7280; font-size: 13px;">${emailDate}</p>
            <p class="email-preview-${index}" style="margin: 8px 0 0 26px; color: #9ca3af; font-size: 13px; line-height: 1.4;">${preview}</p>
          </div>
          <button class="expand-btn-${index}" style="background: #f3f4f6; border: none; color: #6b7280; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 18px; flex-shrink: 0; transition: all 0.2s ease;" onmouseover="this.style.background='#e5e7eb'" onmouseout="this.style.background='#f3f4f6'">
            ▶
          </button>
        </div>
        <div class="email-content-${index}" style="display: none; padding: 0 16px 16px 16px; border-top: 1px solid #f3f4f6;">
          <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-top: 12px;">
            <div style="font-family: 'Segoe UI', Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #1f2937;">${formatEmailContent(email.content)}</div>
          </div>
          <div style="display: flex; gap: 8px; margin-top: 12px; justify-content: flex-end;">
            <button onclick="openSingleEmailModal(${index}, '${appId}')" style="background: #667eea; color: white; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 600;">
              🌐 Translate & Listen
            </button>
          </div>
        </div>
      </div>
    `;
  });

  // Store sorted emails for modal access
  window.currentEmails = sortedEmails;

  modal.innerHTML = `
    <div style="padding: 24px; border-bottom: 1px solid #e5e7eb; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 12px 12px 0 0;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <h3 style="margin: 0; font-size: 1.4rem;">📬 Messages from Underwriter</h3>
          <p style="margin: 4px 0 0 0; font-size: 13px; opacity: 0.9;">${emails.length} message${emails.length !== 1 ? 's' : ''}</p>
        </div>
        <button onclick="closeEmailListModal()" style="background: rgba(255,255,255,0.2); border: none; color: white; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 16px; font-weight: bold;">
          ✕
        </button>
      </div>
    </div>
    
    <div style="padding: 0;">
      ${emailListHTML}
    </div>
    
    <div style="padding: 16px; border-top: 1px solid #e5e7eb; background: #f9fafb; border-radius: 0 0 12px 12px;">
      <button onclick="closeEmailListModal()" style="background: #667eea; color: white; padding: 10px 20px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; width: 100%;">
        Close
      </button>
    </div>
  `;

  modalOverlay.appendChild(modal);
  document.body.appendChild(modalOverlay);
  
  // Store emails globally for access in other functions (already done above)
  window.currentEmailAppId = appId;

  // Close on overlay click
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
      closeEmailListModal();
    }
  });
}

window.toggleEmail = function(index) {
  const contentEl = document.querySelector(`.email-content-${index}`);
  const previewEl = document.querySelector(`.email-preview-${index}`);
  const btnEl = document.querySelector(`.expand-btn-${index}`);
  
  if (contentEl.style.display === 'none') {
    // Expand
    contentEl.style.display = 'block';
    previewEl.style.display = 'none';
    btnEl.textContent = '▼';
    btnEl.style.background = '#667eea';
    btnEl.style.color = 'white';
  } else {
    // Collapse
    contentEl.style.display = 'none';
    previewEl.style.display = 'block';
    btnEl.textContent = '▶';
    btnEl.style.background = '#f3f4f6';
    btnEl.style.color = '#6b7280';
  }
};

window.openSingleEmailModal = function(index, appId) {
  const email = window.currentEmails[index];
  const isCounterOffer = email.email_type === 'counter_offer';
  
  // Close the list modal first
  closeEmailListModal();
  
  // Open single email modal with translation and TTS features
  showMessageModal(email.content, email.subject, appId, isCounterOffer, email);
};

window.closeEmailListModal = function() {
  const modal = document.querySelector('.loading-overlay');
  if (modal) modal.remove();
  
  // Remove any modal overlay
  const overlays = document.querySelectorAll('div[style*="position: fixed"]');
  overlays.forEach(overlay => {
    if (overlay.style.zIndex === '1000' && overlay.style.background.includes('rgba(0, 0, 0, 0.5)')) {
      overlay.remove();
    }
  });
}

// TRANSLATION FEATURE: Store original message for translation
let originalMessageContent = '';
let currentLanguage = 'English';

// TEXT-TO-SPEECH FEATURE: Store speech synthesis instance
let currentSpeechUtterance = null;
let isSpeaking = false;

function showMessageModal(messageContent, subject = null, appId = null, isCounterOffer = false, emailData = null) {
  // Store original message content for translation
  originalMessageContent = messageContent;
  currentLanguage = 'English';
  
  // Check if the message content is raw JSON and format it properly
  let formattedContent = messageContent;
  
  try {
    // Try to parse as JSON to see if it's raw document data
    const parsed = JSON.parse(messageContent);
    if (parsed.document_type || parsed.extracted_fields) {
      formattedContent = formatDocumentExtractionForDisplay(parsed);
    }
  } catch (e) {
    // Not JSON, use as-is - format as professional email
    formattedContent = formatEmailContent(messageContent);
  }
  
  const modalOverlay = document.createElement('div');
  modalOverlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    box-sizing: border-box;
  `;

  const modal = document.createElement('div');
  modal.style.cssText = `
    background: white;
    border-radius: 12px;
    max-width: 700px;
    width: 100%;
    max-height: 80vh;
    overflow-y: auto;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  `;

  // Add counter-offer buttons if this is a counter-offer email
  let counterOfferButtons = '';
  if (isCounterOffer && appId) {
    counterOfferButtons = `
      <div id="counter-offer-response-section" style="background: linear-gradient(135deg, rgba(245, 158, 11, 0.08), rgba(217, 119, 6, 0.06)); border: 2px solid rgba(245, 158, 11, 0.3); border-radius: 12px; padding: 20px; margin: 16px 0;">
        <h4 style="color: #f59e0b; margin-top: 0; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">💰 Counter-Offer Response Required</h4>
        <p style="color: #6b7280; margin-bottom: 16px; font-size: 14px; line-height: 1.5;">This email contains a counter-offer for your loan application. Please review the terms and choose your response:</p>
        <div id="counter-offer-buttons" style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
          <button class="btn-accept-counter" onclick="handleCustomerCounterResponseFromModal('${appId}', 'accept')" style="background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 14px 28px; border: none; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 15px; box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3); transition: all 0.3s ease; display: flex; align-items: center; gap: 8px;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 24px rgba(16, 185, 129, 0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 16px rgba(16, 185, 129, 0.3)'">
            <span style="font-size: 18px;">✅</span>
            Accept Counter-Offer
          </button>
          <button class="btn-decline-counter" onclick="handleCustomerCounterResponseFromModal('${appId}', 'reject')" style="background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 14px 28px; border: none; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 15px; box-shadow: 0 4px 16px rgba(239, 68, 68, 0.3); transition: all 0.3s ease; display: flex; align-items: center; gap: 8px;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 24px rgba(239, 68, 68, 0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 16px rgba(239, 68, 68, 0.3)'">
            <span style="font-size: 18px;">❌</span>
            Decline Counter-Offer
          </button>
        </div>
        <div id="counter-offer-status" style="margin-top: 12px; text-align: center; font-size: 14px;"></div>
      </div>
    `;
    
    // Check application status and disable buttons if already responded
    setTimeout(() => {
      fetch(`${API_BASE}/applications/${appId}`)
        .then(resp => resp.json())
        .then(app => {
          const buttonsEl = document.getElementById('counter-offer-buttons');
          const statusEl = document.getElementById('counter-offer-status');
          
          if (app.status === 'counter_offer_accepted' || app.status === 'counter_offer_rejected') {
            const responseType = app.status === 'counter_offer_accepted' ? 'accepted' : 'declined';
            const responseColor = app.status === 'counter_offer_accepted' ? '#10b981' : '#ef4444';
            const responseIcon = app.status === 'counter_offer_accepted' ? '✅' : '❌';
            
            if (buttonsEl) {
              buttonsEl.innerHTML = `
                <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; color: #6b7280; font-size: 14px; text-align: center;">
                  ${responseIcon} You have already ${responseType} this counter-offer
                </div>
              `;
            }
            
            if (statusEl && app.customer_response_reason) {
              statusEl.innerHTML = `
                <div style="background: ${app.status === 'counter_offer_accepted' ? '#f0fdf4' : '#fef2f2'}; border: 1px solid ${responseColor}; border-radius: 8px; padding: 12px; margin-top: 8px;">
                  <div style="color: ${responseColor}; font-weight: 600; margin-bottom: 4px;">Your Response:</div>
                  <div style="color: #6b7280; font-size: 13px;">${app.customer_response_reason}</div>
                </div>
              `;
            }
          }
        })
        .catch(err => console.error('Error checking application status:', err));
    }, 100);
  }

  modal.innerHTML = `
    <div style="padding: 24px; border-bottom: 1px solid #e5e7eb;">
      <h3 style="margin: 0; color: #667eea; font-size: 1.4rem;">📧 Message from Underwriter</h3>
      ${subject ? `<p style="margin: 8px 0 0 0; color: #6b7280; font-size: 14px; font-weight: 500;">${subject}</p>` : ''}
    </div>
    
    <div style="padding: 24px;">
      <!-- TRANSLATION & TEXT-TO-SPEECH FEATURES: Language selector and audio controls -->
      <div style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05)); border: 1px solid rgba(102, 126, 234, 0.2); border-radius: 8px; padding: 16px; margin-bottom: 20px;">
        <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 12px;">
          <label style="font-weight: 600; color: #374151; font-size: 14px; margin: 0;">🌐 Translate to:</label>
          <select id="message-language-selector" style="padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px; cursor: pointer; background: white;">
            <option value="English">English (Original)</option>
            <option value="Spanish">Spanish (Español)</option>
            <option value="French">French (Français)</option>
            <option value="German">German (Deutsch)</option>
            <option value="Hindi">Hindi (हिन्दी)</option>
            <option value="Chinese">Chinese (中文)</option>
            <option value="Arabic">Arabic (العربية)</option>
            <option value="Portuguese">Portuguese (Português)</option>
            <option value="Russian">Russian (Русский)</option>
            <option value="Japanese">Japanese (日本語)</option>
            <option value="Italian">Italian (Italiano)</option>
          </select>
          <button id="translate-message-btn" style="background: #10b981; color: white; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 14px; transition: all 0.3s ease;" onmouseover="this.style.background='#059669'" onmouseout="this.style.background='#10b981'">
            🔄 Translate
          </button>
          <span id="translation-status" style="font-size: 13px; color: #6b7280;"></span>
        </div>
        <!-- TEXT-TO-SPEECH FEATURE: Audio controls -->
        <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding-top: 12px; border-top: 1px solid rgba(102, 126, 234, 0.15);">
          <label style="font-weight: 600; color: #374151; font-size: 14px; margin: 0;">🔊 Audio:</label>
          <button id="listen-message-btn" style="background: #667eea; color: white; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 14px; transition: all 0.3s ease;" onmouseover="this.style.background='#5568d3'" onmouseout="this.style.background='#667eea'">
            ▶️ Listen to Message
          </button>
          <button id="pause-speech-btn" style="background: #f59e0b; color: white; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 14px; display: none; transition: all 0.3s ease;" onmouseover="this.style.background='#d97706'" onmouseout="this.style.background='#f59e0b'">
            ⏸️ Pause
          </button>
          <button id="stop-speech-btn" style="background: #ef4444; color: white; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 14px; display: none; transition: all 0.3s ease;" onmouseover="this.style.background='#dc2626'" onmouseout="this.style.background='#ef4444'">
            ⏹️ Stop
          </button>
          <span id="speech-status" style="font-size: 13px; color: #6b7280; font-weight: 500;"></span>
        </div>
      </div>
      
      <div id="message-content-area" style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
        <div style="font-family: 'Segoe UI', Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #1f2937;">${formattedContent}</div>
      </div>
      
      ${counterOfferButtons}
      
      <div style="display: flex; justify-content: flex-end;">
        <button id="close-message-modal" style="background: #667eea; color: white; padding: 10px 16px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600;">
          Close
        </button>
      </div>
    </div>
  `;

  modalOverlay.appendChild(modal);
  document.body.appendChild(modalOverlay);

  // TRANSLATION FEATURE: Add event listener for translate button
  const translateBtn = modal.querySelector('#translate-message-btn');
  const languageSelector = modal.querySelector('#message-language-selector');
  const translationStatus = modal.querySelector('#translation-status');
  const messageContentArea = modal.querySelector('#message-content-area');
  
  if (translateBtn && languageSelector) {
    translateBtn.addEventListener('click', async () => {
      const targetLanguage = languageSelector.value;
      
      // If English is selected, show original message
      if (targetLanguage === 'English') {
        currentLanguage = 'English';
        let formattedContent = originalMessageContent;
        try {
          const parsed = JSON.parse(originalMessageContent);
          if (parsed.document_type || parsed.extracted_fields) {
            formattedContent = formatDocumentExtractionForDisplay(parsed);
          }
        } catch (e) {
          formattedContent = formatEmailContent(originalMessageContent);
        }
        messageContentArea.innerHTML = `<div style="font-family: 'Segoe UI', Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #1f2937;">${formattedContent}</div>`;
        translationStatus.textContent = '';
        return;
      }
      
      // Show loading state
      translateBtn.disabled = true;
      translateBtn.textContent = '🔄 Translating...';
      translationStatus.textContent = 'Translating message...';
      translationStatus.style.color = '#0369a1';
      
      try {
        // Extract plain text from original message for better translation
        let textToTranslate = originalMessageContent;
        
        // Try to extract plain text if it's HTML formatted
        try {
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = originalMessageContent;
          const plainText = tempDiv.textContent || tempDiv.innerText || originalMessageContent;
          if (plainText && plainText.trim().length > 0) {
            textToTranslate = plainText;
          }
        } catch (e) {
          // Use original if extraction fails
          textToTranslate = originalMessageContent;
        }
        
        // Call translation API with retry logic
        let response;
        let retryCount = 0;
        const maxRetries = 2;
        
        while (retryCount <= maxRetries) {
          try {
            response = await fetch(`${API_BASE}/translate-message`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                message_text: textToTranslate,
                target_language: targetLanguage
              })
            });
            
            if (response.ok) {
              break; // Success, exit retry loop
            }
            
            // If not ok and we have retries left, try again
            if (retryCount < maxRetries) {
              retryCount++;
              translationStatus.textContent = `Retrying... (${retryCount}/${maxRetries})`;
              await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second before retry
              continue;
            }
            
            // If we've exhausted retries, throw error
            const errorText = await response.text();
            throw new Error(errorText || 'Translation failed');
            
          } catch (fetchError) {
            if (retryCount < maxRetries) {
              retryCount++;
              translationStatus.textContent = `Retrying... (${retryCount}/${maxRetries})`;
              await new Promise(resolve => setTimeout(resolve, 1000));
              continue;
            }
            throw fetchError;
          }
        }
        
        const result = await response.json();
        
        if (!result.translated_text || result.translated_text.trim() === '') {
          throw new Error('Empty translation received');
        }
        
        // Update message content with translated text
        const translatedFormatted = formatEmailContent(result.translated_text);
        messageContentArea.innerHTML = `<div style="font-family: 'Segoe UI', Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #1f2937;">${translatedFormatted}</div>`;
        
        // Update status
        currentLanguage = targetLanguage;
        translationStatus.textContent = `✓ Translated to ${targetLanguage}`;
        translationStatus.style.color = '#10b981';
        
        // Reset button
        translateBtn.disabled = false;
        translateBtn.textContent = '🔄 Translate';
        
      } catch (error) {
        console.error('Translation error:', error);
        translationStatus.textContent = `❌ Translation failed: ${error.message || 'Please try again'}`;
        translationStatus.style.color = '#ef4444';
        
        // Reset button
        translateBtn.disabled = false;
        translateBtn.textContent = '🔄 Translate';
        
        // Show more detailed error in console for debugging
        console.error('Full error details:', error);
      }
    });
  }

  // TEXT-TO-SPEECH FEATURE: Add event listeners for audio controls
  const listenBtn = modal.querySelector('#listen-message-btn');
  const pauseBtn = modal.querySelector('#pause-speech-btn');
  const stopBtn = modal.querySelector('#stop-speech-btn');
  const speechStatus = modal.querySelector('#speech-status');
  
  if (listenBtn) {
    listenBtn.addEventListener('click', () => {
      // Extract plain text from the current message content
      const messageText = extractPlainTextFromHTML(messageContentArea.textContent || messageContentArea.innerText);
      
      if (!messageText || messageText.trim() === '') {
        speechStatus.textContent = '⚠️ No text to read';
        speechStatus.style.color = '#ef4444';
        return;
      }
      
      // Check if browser supports speech synthesis
      if (!('speechSynthesis' in window)) {
        speechStatus.textContent = '⚠️ Text-to-speech not supported in this browser';
        speechStatus.style.color = '#ef4444';
        return;
      }
      
      // Stop any ongoing speech
      window.speechSynthesis.cancel();
      
      // Create speech utterance
      currentSpeechUtterance = new SpeechSynthesisUtterance(messageText);
      
      // Set language based on current translation
      const languageCode = getLanguageCode(currentLanguage);
      currentSpeechUtterance.lang = languageCode;
      
      // Set speech properties
      currentSpeechUtterance.rate = 0.9; // Slightly slower for clarity
      currentSpeechUtterance.pitch = 1.0;
      currentSpeechUtterance.volume = 1.0;
      
      // Event handlers
      currentSpeechUtterance.onstart = () => {
        isSpeaking = true;
        listenBtn.style.display = 'none';
        pauseBtn.style.display = 'inline-block';
        stopBtn.style.display = 'inline-block';
        pauseBtn.textContent = '⏸️ Pause';
        speechStatus.textContent = '🔊 Speaking...';
        speechStatus.style.color = '#10b981';
      };
      
      currentSpeechUtterance.onend = () => {
        isSpeaking = false;
        listenBtn.style.display = 'inline-block';
        pauseBtn.style.display = 'none';
        stopBtn.style.display = 'none';
        speechStatus.textContent = '✓ Finished';
        speechStatus.style.color = '#6b7280';
        setTimeout(() => { speechStatus.textContent = ''; }, 3000);
      };
      
      currentSpeechUtterance.onerror = (event) => {
        isSpeaking = false;
        listenBtn.style.display = 'inline-block';
        pauseBtn.style.display = 'none';
        stopBtn.style.display = 'none';
        speechStatus.textContent = '⚠️ Error occurred';
        speechStatus.style.color = '#ef4444';
      };
      
      // Start speaking
      window.speechSynthesis.speak(currentSpeechUtterance);
    });
  }
  
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        pauseBtn.textContent = '▶️ Resume';
        speechStatus.textContent = '⏸️ Paused';
        speechStatus.style.color = '#f59e0b';
      } else if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        pauseBtn.textContent = '⏸️ Pause';
        speechStatus.textContent = '🔊 Speaking...';
        speechStatus.style.color = '#10b981';
      }
    });
  }
  
  if (stopBtn) {
    stopBtn.addEventListener('click', () => {
      window.speechSynthesis.cancel();
      isSpeaking = false;
      listenBtn.style.display = 'inline-block';
      pauseBtn.style.display = 'none';
      stopBtn.style.display = 'none';
      speechStatus.textContent = '⏹️ Stopped';
      speechStatus.style.color = '#6b7280';
      setTimeout(() => { speechStatus.textContent = ''; }, 2000);
    });
  }

  modal.querySelector('#close-message-modal').addEventListener('click', () => {
    // TEXT-TO-SPEECH FEATURE: Stop speech when modal closes
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    document.body.removeChild(modalOverlay);
  });

  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
      // TEXT-TO-SPEECH FEATURE: Stop speech when modal closes
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      document.body.removeChild(modalOverlay);
    }
  });
}

// TEXT-TO-SPEECH FEATURE: Helper function to extract plain text from HTML
function extractPlainTextFromHTML(text) {
  if (!text) return '';
  
  // Remove HTML tags
  let plainText = text.replace(/<[^>]*>/g, ' ');
  
  // Replace common HTML entities
  plainText = plainText
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"');
  
  // Remove extra whitespace
  plainText = plainText.replace(/\s+/g, ' ').trim();
  
  // Remove common email artifacts
  plainText = plainText.replace(/Subject:\s*/gi, '');
  plainText = plainText.replace(/Dear\s+/gi, 'Dear ');
  
  return plainText;
}

// TEXT-TO-SPEECH FEATURE: Helper function to get language code for speech synthesis
function getLanguageCode(language) {
  const languageCodes = {
    'English': 'en-US',
    'Spanish': 'es-ES',
    'French': 'fr-FR',
    'German': 'de-DE',
    'Hindi': 'hi-IN',
    'Chinese': 'zh-CN',
    'Arabic': 'ar-SA',
    'Portuguese': 'pt-PT',
    'Russian': 'ru-RU',
    'Japanese': 'ja-JP',
    'Italian': 'it-IT'
  };
  
  return languageCodes[language] || 'en-US';
}

function formatEmailContent(content) {
  if (!content) return 'No content available';
  
  // Clean up the content and format it properly
  let formatted = content
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>') // Convert **text** to <strong>text</strong>
    .replace(/\* \*\*([^*]+)\*\*:/g, '<br><strong>$1:</strong>') // Fix bullet points with bold
    .replace(/\* ([^\n]+)/g, '<br>• $1') // Convert * to bullet points
    .replace(/\n\n/g, '<br><br>') // Convert double newlines to paragraph breaks
    .replace(/\n/g, '<br>') // Convert single newlines to line breaks
    .replace(/Subject: ([^\n<]+)/g, '<div style="background: #f0f9ff; padding: 12px; border-radius: 6px; margin-bottom: 16px; border-left: 4px solid #0ea5e9;"><strong style="color: #0369a1;">Subject:</strong> $1</div>') // Format subject line
    .replace(/Dear ([^,\n<]+),/g, '<div style="margin-bottom: 16px;"><strong>Dear $1,</strong></div>') // Format greeting
    .replace(/(Best regards|Sincerely|Kind regards),?\s*<br>/gi, '<br><div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid #e5e7eb;"><strong>$1,</strong></div>') // Format closing
    .replace(/Loan Officer/g, '<strong>Loan Officer</strong>'); // Bold signature
  
  return formatted;
}

function formatDocumentExtractionForDisplay(data) {
  let html = '<div style="background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px; padding: 16px; margin-bottom: 16px;">';
  html += '<h4 style="color: #0369a1; margin-top: 0;">📄 Document Extraction Results</h4>';
  
  if (data.document_type) {
    html += `<p><strong>Document Type:</strong> ${data.document_type.replace(/_/g, ' ').toUpperCase()}</p>`;
  }
  
  if (data.extraction_method) {
    html += `<p><strong>Extraction Method:</strong> ${data.extraction_method.replace(/_/g, ' ')}</p>`;
  }
  
  if (data.confidence) {
    html += `<p><strong>Confidence:</strong> ${(data.confidence * 100).toFixed(0)}%</p>`;
  }
  
  if (data.extracted_fields) {
    html += '<h5 style="color: #0369a1; margin-top: 16px;">Extracted Information:</h5>';
    html += '<ul style="margin: 8px 0; padding-left: 20px;">';
    
    for (const [key, value] of Object.entries(data.extracted_fields)) {
      if (value && value !== '') {
        const label = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        html += `<li><strong>${label}:</strong> ${value}</li>`;
      }
    }
    
    html += '</ul>';
  }
  
  if (data.note) {
    html += `<div style="background: #fffbeb; border: 1px solid #f59e0b; border-radius: 6px; padding: 12px; margin-top: 16px;"><strong>Note:</strong> ${data.note}</div>`;
  }
  
  html += '</div>';
  return html;
}

async function performValidateDocuments() {
  const resultEl = el('validation-result');
  resultEl.style.display = 'none';
  resultEl.innerHTML = '';

  // Collect any selected files (mandatoryFiles and optionalFiles)
  const form = new FormData();

  Object.entries(mandatoryFiles || {}).forEach(([key, file]) => {
    if (file) form.append('files', file, file.name);
  });

  // (optionalFiles || []).forEach(f => form.append('files', f, f.name));

  if (form.getAll('files').length === 0) {
    showError('Please upload at least one document to validate.');
    return;
  }

  // Show immediate feedback
  resultEl.style.display = 'block';
  resultEl.innerHTML = `<div style="padding:12px; border-radius:8px; background:#fffbea; border:1px solid #f59e0b;">🔄 Validating documents...</div>`;

  try {
    const resp = await fetch(`${API_BASE}/validate-documents`, {
      method: 'POST',
      body: form
    });

    if (!resp.ok) {
      const txt = await resp.text();
      resultEl.innerHTML = `<div class="error-text">❌ Validation failed: ${txt}</div>`;
      return;
    }

    const json = await resp.json();

    // Use the message directly (already 1-2 sentences from backend)
    let summary = json.message || 'Validation completed.';

    resultEl.innerHTML = `<div style="padding:12px; border-radius:8px; background:#f0fdf4; border:1px solid #10b981;">✓ ${summary}</div>`;
    // scroll into view
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  } catch (err) {
    console.error('Validation request failed', err);
    resultEl.innerHTML = `<div class="error-text">❌ Validation error: ${err.message}</div>`;
  }
}