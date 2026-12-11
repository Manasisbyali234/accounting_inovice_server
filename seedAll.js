require('dotenv').config();
const mongoose = require('mongoose');
const {
  Contact, PaymentVoucher, ReimbursementBill,
  CompanyTaxConfig, GstReceived, GstPayable,
  TdsCollection, TdsDeduction, SalesInvoice, SalesPO, Party
} = require('./models');

const d = (y, m, day) => new Date(y, m - 1, day);

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected');

  // ── Contacts ────────────────────────────────────────────────────────────────
  const contacts = [
    { companyName: 'Blue Cross Laboratories Pvt Ltd', contactPerson: 'Ramesh Kumar', mobile: '9876543210', email: 'accounts@bluecross.in', gstin: '29AABCB1234A1Z1', gstRegType: 'registered', address: { city: 'Bengaluru', state: 'Karnataka', country: 'India', pinCode: '560001' }, isActive: true },
    { companyName: 'MAY Logistics', contactPerson: 'Suresh Nair', mobile: '9876543211', email: 'ops@maylogistics.com', gstin: '27AABCM5678B1Z2', gstRegType: 'registered', address: { city: 'Mumbai', state: 'Maharashtra', country: 'India', pinCode: '400001' }, isActive: true },
    { companyName: 'MY Pharma', contactPerson: 'Anita Sharma', mobile: '9876543212', email: 'billing@mypharma.in', gstRegType: 'unregistered', address: { city: 'Delhi', state: 'Delhi', country: 'India', pinCode: '110001' }, isActive: true },
    { companyName: 'Yashika Associates', contactPerson: 'Vijay Patel', mobile: '9876543213', email: 'info@yashika.co.in', gstin: '24AABCY9012C1Z3', gstRegType: 'registered', address: { city: 'Ahmedabad', state: 'Gujarat', country: 'India', pinCode: '380001' }, isActive: true },
    { companyName: 'Zenex Animal Health India Pvt Ltd', contactPerson: 'Priya Menon', mobile: '9876543214', email: 'finance@zenex.in', gstin: '32AABCZ3456D1Z4', gstRegType: 'registered', address: { city: 'Kochi', state: 'Kerala', country: 'India', pinCode: '682001' }, isActive: true },
    { companyName: 'Zydus Healthcare Limited', contactPerson: 'Deepak Joshi', mobile: '9876543215', email: 'ap@zydushealthcare.com', gstin: '24AABCZ7890E1Z5', gstRegType: 'registered', address: { city: 'Ahmedabad', state: 'Gujarat', country: 'India', pinCode: '380054' }, isActive: true },
    { companyName: 'Zydus Lifesciences Limited', contactPerson: 'Meena Rao', mobile: '9876543216', email: 'accounts@zyduslife.com', gstin: '24AABCZ0001F1Z6', gstRegType: 'registered', address: { city: 'Ahmedabad', state: 'Gujarat', country: 'India', pinCode: '380054' }, isActive: true },
  ];
  for (const c of contacts) {
    if (!await Contact.findOne({ companyName: c.companyName })) await Contact.create(c);
  }
  console.log('Contacts done');

  // ── Payment Vouchers ─────────────────────────────────────────────────────────
  const pvouchers = [
    { voucherNo: 'PV/2024-0001', date: d(2024,4,5),  paidTo: 'Office Landlord', debitAccount: 'Rent Expense',       towards: 'Office Rent Apr 2024',    amount: 45000, amountInWords: 'Forty Five Thousand Only',    paymentType: 'bank',  bank: { bankName: 'HDFC Bank', accountHolder: 'Office Landlord', accountNo: '50100987654321', ifsc: 'HDFC0005678', utrRef: 'UTR2024040500001', transferDate: d(2024,4,5), amountPaid: 45000 } },
    { voucherNo: 'PV/2024-0002', date: d(2024,4,30), paidTo: 'Staff Salaries',  debitAccount: 'Salary Expense',     towards: 'Salaries Apr 2024',       amount: 180000,amountInWords: 'One Lakh Eighty Thousand Only', paymentType: 'bank',  bank: { bankName: 'HDFC Bank', accountHolder: 'Staff Salaries', accountNo: '50100111222333', ifsc: 'HDFC0001234', utrRef: 'UTR2024043000002', transferDate: d(2024,4,30), amountPaid: 180000 } },
    { voucherNo: 'PV/2024-0003', date: d(2024,5,3),  paidTo: 'Airtel Business', debitAccount: 'Internet & Telecom', towards: 'Broadband May 2024',      amount: 3500,  amountInWords: 'Three Thousand Five Hundred Only', paymentType: 'upi',  upi: { upiId: 'airtel@axisbank', upiTxnId: 'TXN20240503001', upiApp: 'GPay', txnDate: d(2024,5,3), txnAmount: 3500, payerName: 'Acme Pvt Ltd' } },
    { voucherNo: 'PV/2024-0004', date: d(2024,5,10), paidTo: 'Stationery World',debitAccount: 'Office Supplies',    towards: 'Office stationery',       amount: 4500,  amountInWords: 'Four Thousand Five Hundred Only',  paymentType: 'cash', cash: { cashAmount: 4500, cashDate: d(2024,5,10), receivedBy: 'Store Manager', paidBy: 'Accounts Dept' } },
    { voucherNo: 'PV/2024-0005', date: d(2024,6,1),  paidTo: 'Office Landlord', debitAccount: 'Rent Expense',       towards: 'Office Rent Jun 2024',    amount: 45000, amountInWords: 'Forty Five Thousand Only',    paymentType: 'bank',  bank: { bankName: 'HDFC Bank', accountHolder: 'Office Landlord', accountNo: '50100987654321', ifsc: 'HDFC0005678', utrRef: 'UTR2024060100003', transferDate: d(2024,6,1), amountPaid: 45000 } },
    { voucherNo: 'PV/2024-0006', date: d(2024,6,15), paidTo: 'Zoho Corporation', debitAccount: 'Software Subscriptions', towards: 'Zoho One Jun 2024', amount: 8000,  amountInWords: 'Eight Thousand Only',          paymentType: 'upi',  upi: { upiId: 'zoho@icici', upiTxnId: 'TXN20240615002', upiApp: 'PhonePe', txnDate: d(2024,6,15), txnAmount: 8000, payerName: 'Acme Pvt Ltd' } },
  ];
  for (const pv of pvouchers) {
    if (!await PaymentVoucher.findOne({ voucherNo: pv.voucherNo })) await PaymentVoucher.create(pv);
  }
  console.log('Payment vouchers done');

  // ── Reimbursement Bills ──────────────────────────────────────────────────────
  const rbills = [
    {
      billNumber: 'RB/2024-0001', billDate: d(2024,4,20), billingPeriod: 'April 2024',
      description: 'Travel & Accommodation – Client Visit Bengaluru',
      companyName: 'Acme Pvt Ltd', vendorName: 'Ramesh Kumar', department: 'Sales',
      status: 'generated',
      items: [
        { category: 'Travel', particulars: 'Flight BOM-BLR-BOM', qty: 1, rate: 8500, amount: 8500, gstPct: 5, cgst: 212.5, sgst: 212.5, total: 8925 },
        { category: 'Accommodation', particulars: 'Hotel stay 2 nights', qty: 2, rate: 3500, amount: 7000, gstPct: 12, cgst: 420, sgst: 420, total: 7840 },
        { category: 'Meals', particulars: 'Client dinner', qty: 1, rate: 2200, amount: 2200, gstPct: 5, cgst: 55, sgst: 55, total: 2310 },
      ],
      subtotal: 17700, totalCgst: 687.5, totalSgst: 687.5, grandTotal: 19075,
    },
    {
      billNumber: 'RB/2024-0002', billDate: d(2024,5,15), billingPeriod: 'May 2024',
      description: 'Office Supplies & Equipment Reimbursement',
      companyName: 'Acme Pvt Ltd', vendorName: 'Anita Sharma', department: 'Admin',
      status: 'generated',
      items: [
        { category: 'Stationery', particulars: 'Printer cartridges × 4', qty: 4, rate: 550, amount: 2200, gstPct: 18, cgst: 198, sgst: 198, total: 2596 },
        { category: 'Equipment', particulars: 'USB hub & cables', qty: 1, rate: 1800, amount: 1800, gstPct: 18, cgst: 162, sgst: 162, total: 2124 },
      ],
      subtotal: 4000, totalCgst: 360, totalSgst: 360, grandTotal: 4720,
    },
    {
      billNumber: 'RB/2024-0003', billDate: d(2024,6,30), billingPeriod: 'June 2024',
      description: 'Conference & Training Expenses',
      companyName: 'Acme Pvt Ltd', vendorName: 'Vijay Patel', department: 'HR',
      status: 'draft',
      items: [
        { category: 'Training', particulars: 'AWS certification course', qty: 1, rate: 12000, amount: 12000, gstPct: 18, cgst: 1080, sgst: 1080, total: 14160 },
        { category: 'Travel', particulars: 'Local conveyance', qty: 1, rate: 1500, amount: 1500, gstPct: 0, cgst: 0, sgst: 0, total: 1500 },
      ],
      subtotal: 13500, totalCgst: 1080, totalSgst: 1080, grandTotal: 15660,
    },
  ];
  for (const rb of rbills) {
    if (!await ReimbursementBill.findOne({ billNumber: rb.billNumber })) await ReimbursementBill.create(rb);
  }
  console.log('Reimbursement bills done');

  // ── Company Tax Config ───────────────────────────────────────────────────────
  const taxConfigs = [
    {
      companyName: 'Acme Pvt Ltd', gstin: '29AABCA1234A1Z5', pan: 'AABCA1234A',
      gstRate: 18, cgstRate: 9, sgstRate: 9, igstRate: 18,
      tdsApplicable: true,
      tdsEntries: [
        { section: '194C', rate: 1, description: 'Contractor payments', threshold: 30000 },
        { section: '194J', rate: 10, description: 'Professional/Technical services', threshold: 30000 },
        { section: '194I', rate: 10, description: 'Rent', threshold: 240000 },
      ],
      notes: 'Standard GST rates apply. TDS deducted at source for applicable payments.',
    },
    {
      companyName: 'Blue Cross Laboratories Pvt Ltd', gstin: '29AABCB1234A1Z1', pan: 'AABCB1234B',
      gstRate: 12, cgstRate: 6, sgstRate: 6, igstRate: 12,
      tdsApplicable: false,
      tdsEntries: [],
      notes: 'Pharma products attract 12% GST.',
    },
  ];
  for (const tc of taxConfigs) {
    if (!await CompanyTaxConfig.findOne({ companyName: tc.companyName })) await CompanyTaxConfig.create(tc);
  }
  console.log('Company tax configs done');

  // ── GST Received ─────────────────────────────────────────────────────────────
  const gstReceived = [
    { invoiceNumber: 'INV-2024-001', invoiceDate: d(2024,4,5),  customerName: 'Reliance Retail Ltd',   gstin: '27AABCR1234A1Z1', taxableAmount: 100000, cgst: 9000, sgst: 9000, igst: 0, totalGst: 18000, invoiceTotal: 118000, paymentStatus: 'received' },
    { invoiceNumber: 'INV-2024-002', invoiceDate: d(2024,4,10), customerName: 'Infosys BPM Ltd',       gstin: '29AABCI5678B1Z2', taxableAmount: 15000,  cgst: 1350, sgst: 1350, igst: 0, totalGst: 2700,  invoiceTotal: 17700,  paymentStatus: 'pending'  },
    { invoiceNumber: 'INV-2024-003', invoiceDate: d(2024,5,1),  customerName: 'Tata Consultancy Svcs', gstin: '27AABCT9012C1Z3', taxableAmount: 30000,  cgst: 2700, sgst: 2700, igst: 0, totalGst: 5400,  invoiceTotal: 35400,  paymentStatus: 'received' },
    { invoiceNumber: 'INV-2024-004', invoiceDate: d(2024,5,15), customerName: 'Wipro Technologies',    gstin: '29AABCW3456D1Z4', taxableAmount: 50000,  cgst: 4500, sgst: 4500, igst: 0, totalGst: 9000,  invoiceTotal: 59000,  paymentStatus: 'pending'  },
    { invoiceNumber: 'INV-2024-005', invoiceDate: d(2024,6,1),  customerName: 'HCL Technologies',      gstin: '06AABCH7890E1Z5', taxableAmount: 5000,   cgst: 0,    sgst: 0,    igst: 900, totalGst: 900, invoiceTotal: 5900,   paymentStatus: 'pending'  },
    { invoiceNumber: 'INV-2024-007', invoiceDate: d(2024,7,5),  customerName: 'Infosys BPM Ltd',       gstin: '29AABCI5678B1Z2', taxableAmount: 15000,  cgst: 1350, sgst: 1350, igst: 0, totalGst: 2700,  invoiceTotal: 17700,  paymentStatus: 'received' },
  ];
  for (const g of gstReceived) {
    if (!await GstReceived.findOne({ invoiceNumber: g.invoiceNumber })) await GstReceived.create(g);
  }
  console.log('GST received done');

  // ── GST Payable ──────────────────────────────────────────────────────────────
  const gstPayable = [
    { invoiceNumber: 'PUR-2024-001', invoiceDate: d(2024,4,1),  supplierName: 'Amazon Web Services', supplierGstin: '29AABCA0001F1Z6', taxableAmount: 12000, cgst: 1080, sgst: 1080, igst: 0, totalGst: 2160, invoiceTotal: 14160, paymentStatus: 'paid'    },
    { invoiceNumber: 'PUR-2024-002', invoiceDate: d(2024,4,1),  supplierName: 'Microsoft India',     supplierGstin: '29AABCM0002G1Z7', taxableAmount: 6000,  cgst: 540,  sgst: 540,  igst: 0, totalGst: 1080, invoiceTotal: 7080,  paymentStatus: 'paid'    },
    { invoiceNumber: 'PUR-2024-003', invoiceDate: d(2024,5,1),  supplierName: 'Zoho Corporation',    supplierGstin: '33AABCZ0003H1Z8', taxableAmount: 8000,  cgst: 720,  sgst: 720,  igst: 0, totalGst: 1440, invoiceTotal: 9440,  paymentStatus: 'paid'    },
    { invoiceNumber: 'PUR-2024-004', invoiceDate: d(2024,5,5),  supplierName: 'Airtel Business',     supplierGstin: '27AABCA0004I1Z9', taxableAmount: 3500,  cgst: 315,  sgst: 315,  igst: 0, totalGst: 630,  invoiceTotal: 4130,  paymentStatus: 'paid'    },
    { invoiceNumber: 'PUR-2024-005', invoiceDate: d(2024,6,10), supplierName: 'Stationery World',    supplierGstin: '29AABCS0005J2Z0', taxableAmount: 4500,  cgst: 112.5,sgst: 112.5,igst: 0, totalGst: 225,  invoiceTotal: 4725,  paymentStatus: 'pending' },
    { invoiceNumber: 'PUR-2024-006', invoiceDate: d(2024,7,1),  supplierName: 'Amazon Web Services', supplierGstin: '29AABCA0001F1Z6', taxableAmount: 15000, cgst: 1350, sgst: 1350, igst: 0, totalGst: 2700, invoiceTotal: 17700, paymentStatus: 'paid'    },
  ];
  for (const g of gstPayable) {
    if (!await GstPayable.findOne({ invoiceNumber: g.invoiceNumber })) await GstPayable.create(g);
  }
  console.log('GST payable done');

  // ── TDS Collection ───────────────────────────────────────────────────────────
  const tdsCollection = [
    { invoiceNumber: 'INV-2024-001', invoiceDate: d(2024,4,5),  customerName: 'Reliance Retail Ltd',   pan: 'AABCR1234A', tdsSection: '194J', tdsRate: 10, taxableAmount: 100000, tdsAmount: 10000, netReceivable: 90000, tdsStatus: 'collected' },
    { invoiceNumber: 'INV-2024-003', invoiceDate: d(2024,5,1),  customerName: 'Tata Consultancy Svcs', pan: 'AABCT9012C', tdsSection: '194J', tdsRate: 10, taxableAmount: 30000,  tdsAmount: 3000,  netReceivable: 27000, tdsStatus: 'collected' },
    { invoiceNumber: 'INV-2024-004', invoiceDate: d(2024,5,15), customerName: 'Wipro Technologies',    pan: 'AABCW3456D', tdsSection: '194J', tdsRate: 10, taxableAmount: 50000,  tdsAmount: 5000,  netReceivable: 45000, tdsStatus: 'pending'   },
    { invoiceNumber: 'INV-2024-008', invoiceDate: d(2024,8,1),  customerName: 'Tata Consultancy Svcs', pan: 'AABCT9012C', tdsSection: '194C', tdsRate: 1,  taxableAmount: 170000, tdsAmount: 1700,  netReceivable: 168300,tdsStatus: 'pending'   },
  ];
  for (const t of tdsCollection) {
    if (!await TdsCollection.findOne({ invoiceNumber: t.invoiceNumber })) await TdsCollection.create(t);
  }
  console.log('TDS collection done');

  // ── TDS Deduction ────────────────────────────────────────────────────────────
  const tdsDeduction = [
    { invoiceNumber: 'PUR-2024-001', invoiceDate: d(2024,4,1),  supplierName: 'Amazon Web Services', pan: 'AABCA0001F', tdsSection: '194J', tdsRate: 10, taxableAmount: 12000, tdsAmount: 1200, netPayable: 10800, tdsStatus: 'deducted' },
    { invoiceNumber: 'PUR-2024-002', invoiceDate: d(2024,4,1),  supplierName: 'Microsoft India',     pan: 'AABCM0002G', tdsSection: '194J', tdsRate: 10, taxableAmount: 6000,  tdsAmount: 600,  netPayable: 5400,  tdsStatus: 'deducted' },
    { invoiceNumber: 'PUR-2024-003', invoiceDate: d(2024,5,1),  supplierName: 'Zoho Corporation',    pan: 'AABCZ0003H', tdsSection: '194J', tdsRate: 10, taxableAmount: 8000,  tdsAmount: 800,  netPayable: 7200,  tdsStatus: 'deducted' },
    { invoiceNumber: 'PUR-2024-006', invoiceDate: d(2024,7,1),  supplierName: 'Amazon Web Services', pan: 'AABCA0001F', tdsSection: '194J', tdsRate: 10, taxableAmount: 15000, tdsAmount: 1500, netPayable: 13500, tdsStatus: 'pending'  },
  ];
  for (const t of tdsDeduction) {
    if (!await TdsDeduction.findOne({ invoiceNumber: t.invoiceNumber })) await TdsDeduction.create(t);
  }
  console.log('TDS deduction done');

  // ── Sales Invoices (SalesInvoice model — detailed line-item invoices) ─────────
  const contacts2 = await Contact.find().lean();
  const pickContact = name => contacts2.find(c => c.companyName === name) || contacts2[0];

  const salesInvoices = [
    {
      prefix: 'INV', billDate: '2024-04-05', invoiceNo: '2024-0001',
      contactName: 'Blue Cross Laboratories Pvt Ltd', contactGst: '29AABCB1234A1Z1',
      placeOfSupply: 'Karnataka', mobile: '9876543210',
      items: [
        { item: 'Web Development', gstPct: 18, qty: 40, rate: 2500, amt: 100000, ti: 100000, bRate: 2500, sgst: 9000, cgst: 9000, tGst: 18000, sTot: 118000 },
      ],
      grandTotal: 118000,
    },
    {
      prefix: 'INV', billDate: '2024-04-10', invoiceNo: '2024-0002',
      contactName: 'MAY Logistics', contactGst: '27AABCM5678B1Z2',
      placeOfSupply: 'Maharashtra', mobile: '9876543211',
      items: [
        { item: 'SEO Consulting', gstPct: 18, qty: 1, rate: 15000, amt: 15000, ti: 15000, bRate: 15000, sgst: 1350, cgst: 1350, tGst: 2700, sTot: 17700 },
      ],
      grandTotal: 17700,
    },
    {
      prefix: 'INV', billDate: '2024-05-01', invoiceNo: '2024-0003',
      contactName: 'Yashika Associates', contactGst: '24AABCY9012C1Z3',
      placeOfSupply: 'Gujarat', mobile: '9876543213',
      items: [
        { item: 'Annual Support Plan', gstPct: 18, qty: 1, rate: 30000, amt: 30000, ti: 30000, bRate: 30000, sgst: 2700, cgst: 2700, tGst: 5400, sTot: 35400 },
      ],
      grandTotal: 35400,
    },
    {
      prefix: 'INV', billDate: '2024-05-15', invoiceNo: '2024-0004',
      contactName: 'Zenex Animal Health India Pvt Ltd', contactGst: '32AABCZ3456D1Z4',
      placeOfSupply: 'Kerala', mobile: '9876543214',
      items: [
        { item: 'Web Development', gstPct: 18, qty: 20, rate: 2500, amt: 50000, ti: 50000, bRate: 2500, sgst: 4500, cgst: 4500, tGst: 9000, sTot: 59000 },
        { item: 'Cloud Hosting', gstPct: 18, qty: 1, rate: 5000, amt: 5000, ti: 5000, bRate: 5000, sgst: 450, cgst: 450, tGst: 900, sTot: 5900 },
      ],
      grandTotal: 64900,
    },
    {
      prefix: 'INV', billDate: '2024-06-20', invoiceNo: '2024-0005',
      contactName: 'Zydus Healthcare Limited', contactGst: '24AABCZ7890E1Z5',
      placeOfSupply: 'Gujarat', mobile: '9876543215',
      items: [
        { item: 'Web Development', gstPct: 18, qty: 60, rate: 2500, amt: 150000, ti: 150000, bRate: 2500, sgst: 13500, cgst: 13500, tGst: 27000, sTot: 177000 },
      ],
      grandTotal: 177000,
    },
    {
      prefix: 'INV', billDate: '2024-07-05', invoiceNo: '2024-0006',
      contactName: 'Zydus Lifesciences Limited', contactGst: '24AABCZ0001F1Z6',
      placeOfSupply: 'Gujarat', mobile: '9876543216',
      items: [
        { item: 'SEO Consulting', gstPct: 18, qty: 1, rate: 15000, amt: 15000, ti: 15000, bRate: 15000, sgst: 1350, cgst: 1350, tGst: 2700, sTot: 17700 },
        { item: 'Annual Support Plan', gstPct: 18, qty: 1, rate: 30000, amt: 30000, ti: 30000, bRate: 30000, sgst: 2700, cgst: 2700, tGst: 5400, sTot: 35400 },
      ],
      grandTotal: 53100,
    },
  ];
  for (const si of salesInvoices) {
    if (!await SalesInvoice.findOne({ invoiceNo: si.invoiceNo, prefix: si.prefix })) {
      const c = pickContact(si.contactName);
      await SalesInvoice.create({ ...si, contactId: c?._id });
    }
  }
  console.log('Sales invoices (detailed) done');

  // ── Sales PO ─────────────────────────────────────────────────────────────────
  const salesPOs = [
    {
      prefix: 'PO', poDate: '2024-04-01', poNumber: '2024-0001',
      contactName: 'Blue Cross Laboratories Pvt Ltd', contactGst: '29AABCB1234A1Z1',
      deliveryDate: '2024-04-30', kindAtten: 'Ramesh Kumar',
      poText: 'Please supply the following items as per agreed terms.',
      items: [
        { item: 'Web Development', qty: 40, rate: 2500, gstPct: 18, amt: 100000 },
      ],
      grandTotal: 118000, status: 'confirmed',
    },
    {
      prefix: 'PO', poDate: '2024-05-01', poNumber: '2024-0002',
      contactName: 'MAY Logistics', contactGst: '27AABCM5678B1Z2',
      deliveryDate: '2024-05-31', kindAtten: 'Suresh Nair',
      poText: 'Kindly provide SEO consulting services for May 2024.',
      items: [
        { item: 'SEO Consulting', qty: 1, rate: 15000, gstPct: 18, amt: 15000 },
      ],
      grandTotal: 17700, status: 'confirmed',
    },
    {
      prefix: 'PO', poDate: '2024-06-01', poNumber: '2024-0003',
      contactName: 'Yashika Associates', contactGst: '24AABCY9012C1Z3',
      deliveryDate: '2024-06-30', kindAtten: 'Vijay Patel',
      poText: 'Annual support plan renewal for FY 2024-25.',
      items: [
        { item: 'Annual Support Plan', qty: 1, rate: 30000, gstPct: 18, amt: 30000 },
        { item: 'Cloud Hosting', qty: 3, rate: 5000, gstPct: 18, amt: 15000 },
      ],
      grandTotal: 53100, status: 'draft',
    },
    {
      prefix: 'PO', poDate: '2024-07-10', poNumber: '2024-0004',
      contactName: 'Zenex Animal Health India Pvt Ltd', contactGst: '32AABCZ3456D1Z4',
      deliveryDate: '2024-08-10', kindAtten: 'Priya Menon',
      poText: 'Supply of laptops and office equipment.',
      items: [
        { item: 'Laptop (Dell XPS)', qty: 2, rate: 85000, gstPct: 18, amt: 170000 },
        { item: 'Office Chair', qty: 5, rate: 8500, gstPct: 18, amt: 42500 },
      ],
      grandTotal: 251150, status: 'confirmed',
    },
  ];
  for (const po of salesPOs) {
    if (!await SalesPO.findOne({ poNumber: po.poNumber, prefix: po.prefix })) {
      const c = pickContact(po.contactName);
      await SalesPO.create({ ...po, contactId: c?._id });
    }
  }
  console.log('Sales POs done');

  console.log('\n✅  All dummy data seeded successfully!');
  await mongoose.disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
