// Enhanced buildApplicationCards function - Replace the existing one in app.js (around line 1706)

function buildApplicationCards(json) {
  // Extract data from documents
  let personalData = { name: json.name, email: json.email };
  let bankData = {};
  let vehicleData = {};
  let propertyData = {};
  
  console.log('Application documents:', json.documents);
  
  if (json.documents && json.documents.length > 0) {
    json.documents.forEach(doc => {
      const data = doc.extracted_json;
      if (!data) return;
      
      console.log(`Document ${doc.filename}:`, data);
      
      const docType = (data.doc_type || data.document_type || '').toLowerCase();
      
      // Extract personal information
      if (data.name) personalData.name = data.name;
      if (data.dob) personalData.dob = data.dob;
      if (data.address) personalData.address = data.address;
      if (data.pan_number) personalData.pan_number = data.pan_number;
      if (data.aadhaar_number) personalData.aadhaar_number = data.aadhaar_number;
      if (data.father_name) personalData.father_name = data.father_name;
      
      // Extract bank information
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
        if (data.branch) bankData.branch = data.branch;
        if (data.statement_period_from) bankData.statement_period_from = data.statement_period_from;
        if (data.statement_period_to) bankData.statement_period_to = data.statement_period_to;
        if (data.opening_balance !== null && data.opening_balance !== undefined) bankData.opening_balance = data.opening_balance;
        if (data.closing_balance !== null && data.closing_balance !== undefined) bankData.closing_balance = data.closing_balance;
        if (data.monthly_income_estimate) bankData.monthly_income_estimate = data.monthly_income_estimate;
        if (data.address) bankData.address = data.address;
        if (data.phone) bankData.phone = data.phone;
        if (data.email) bankData.email = data.email;
      }
      
      // Extract vehicle information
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
      
      if (data.extracted_fields) {
        const fields = data.extracted_fields;
        if (fields.Dealer) vehicleData.dealer = fields.Dealer;
        if (fields['Vehicle Model']) vehicleData.vehicle = fields['Vehicle Model'];
        if (fields['Vehicle Type']) vehicleData.type = fields['Vehicle Type'];
        if (fields['On-Road Price']) vehicleData.price = fields['On-Road Price'];
        if (fields['Customer Name']) vehicleData.quotation_holder = fields['Customer Name'];
      }
      
      // Extract property information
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

      if (data.doc_type && data.doc_type.toLowerCase().includes('property')) {
        if (data.address && !propertyData.location) propertyData.location = data.address;
        if (data.name && !propertyData.seller) propertyData.seller = data.name;
      }
      
      if (data.doc_type && (data.doc_type.toLowerCase().includes('vehicle') || data.doc_type.toLowerCase().includes('quotation'))) {
        if (data.name && !vehicleData.quotation_holder) vehicleData.quotation_holder = data.name;
      }
      
      if (data.Address && docType.includes('vehicle')) {
        vehicleData.customer_address = data.Address;
      }
    });
  }
  
  const statusClass = `status-${json.status.replace(/_/g, '-')}`;
  
  let html = '<div style="max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; margin-bottom: 24px; padding: 0 20px;">';
  
  // Row 1: Personal Details and Loan Details
  html += '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; max-width: 100%;">';
  
  // Personal Details Card - ENHANCED
  html += `
    <div class="document-details-section">
      <h4>👤 Personal Details</h4>
      <div style="display: flex; flex-direction: column; gap: 10px;">
        ${personalData.name ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Name:</span><span style="color: #1f2937;">${personalData.name}</span></div>` : ''}
        ${personalData.email ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Email:</span><span style="color: #1f2937;">${personalData.email}</span></div>` : ''}
        ${personalData.dob ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">DOB:</span><span style="color: #1f2937;">${formatDate(personalData.dob)}</span></div>` : ''}
        ${personalData.father_name ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Father's Name:</span><span style="color: #1f2937;">${personalData.father_name}</span></div>` : ''}
        ${personalData.address ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Address:</span><span style="color: #1f2937; text-align: right; max-width: 60%;word-wrap: break-word;">${personalData.address}</span></div>` : ''}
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
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Application Reason:</span><span style="color: #1f2937; text-align: right; max-width: 60%;word-wrap: break-word;">${json.reason || 'Not provided'}</span></div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0;"><span style="font-weight: 600; color: #374151;">Status:</span><span class="status-badge ${statusClass}">${json.status.toUpperCase().replace(/_/g, ' ')}</span></div>
      </div>
    </div>
  `;
  
  html += '</div>'; // Close row 1
  
  // Row 2: Bank Information and Vehicle/Property Details
  const hasAdditionalData = Object.keys(bankData).length > 0 || Object.keys(vehicleData).length > 0 || Object.keys(propertyData).length > 0;
  
  if (hasAdditionalData) {
    html += '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">';
    
    // Bank Information Card - ENHANCED with ALL fields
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
            ${bankData.statement_period_from && bankData.statement_period_to ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Statement Period:</span><span style="color: #1f2937; text-align: right; max-width: 60%;word-wrap: break-word;">${formatDate(bankData.statement_period_from)} to ${formatDate(bankData.statement_period_to)}</span></div>` : ''}
            ${bankData.opening_balance !== null && bankData.opening_balance !== undefined ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Opening Balance:</span><span style="color: #1f2937;">₹${bankData.opening_balance.toLocaleString('en-IN')}</span></div>` : ''}
            ${bankData.closing_balance !== null && bankData.closing_balance !== undefined ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Closing Balance:</span><span style="color: #1f2937;">₹${bankData.closing_balance.toLocaleString('en-IN')}</span></div>` : ''}
            ${bankData.monthly_income_estimate ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Monthly Income:</span><span style="color: #1f2937; font-weight: 700;">₹${bankData.monthly_income_estimate.toLocaleString('en-IN')}</span></div>` : ''}
            ${bankData.account_type ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Account Type:</span><span style="color: #1f2937;">${bankData.account_type}</span></div>` : ''}
            ${bankData.customer_id ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Customer ID:</span><span style="color: #1f2937;">${bankData.customer_id}</span></div>` : ''}
            ${bankData.address ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Bank Address:</span><span style="color: #1f2937; text-align: right; max-width: 60%;word-wrap: break-word;">${bankData.address}</span></div>` : ''}
            ${bankData.phone ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Phone:</span><span style="color: #1f2937;">${bankData.phone}</span></div>` : ''}
            ${bankData.email ? `<div style="display: flex; justify-content: space-between; padding: 8px 0;"><span style="font-weight: 600; color: #374151;">Email:</span><span style="color: #1f2937;">${bankData.email}</span></div>` : ''}
          </div>
        </div>
      `;
    } else {
      html += '<div></div>'; // Empty placeholder
    }
  
    // Vehicle Details Card - ENHANCED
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
            ${vehicleData.customer_address ? `<div style="display: flex; justify-content: space-between; padding: 8px 0;"><span style="font-weight: 600; color: #374151;">Customer Address:</span><span style="color: #1f2937; text-align: right; max-width: 60%;word-wrap: break-word;">${vehicleData.customer_address}</span></div>` : ''}
          </div>
        </div>
      `;
    } else if (Object.keys(propertyData).length > 0) {
      // Property Details Card - ENHANCED
      html += `
        <div class="document-details-section">
          <h4>🏠 Property Details</h4>
          <div style="display: flex; flex-direction: column; gap: 10px;">
            ${propertyData.location ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;"><span style="font-weight: 600; color: #374151;">Location:</span><span style="color: #1f2937; text-align: right; max-width: 60%;word-wrap: break-word;">${propertyData.location}</span></div>` : ''}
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
