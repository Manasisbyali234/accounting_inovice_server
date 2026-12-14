require('dotenv').config();
const mongoose = require('mongoose');
const { Company, Contact, PaymentVoucher, ReimbursementBill, CompanyTaxConfig, GstReceived, GstPayable, TdsCollection, TdsDeduction, SalesInvoice, SalesPO } = require('./models');

const d = (y, m, day) => new Date(y, m - 1, day);

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected');

  const co = await Company.findOne({ slug: 'pampa' });
  const cid = co._id;

  let contact = await Contact.findOne({ companyName: 'Blue Cross Laboratories Pvt Ltd', companyId: cid });
  if (!contact) contact = await Contact.create({ companyId: cid, companyName: 'Blue Cross Laboratories Pvt Ltd', contactPerson: 'Ramesh Kumar', mobile: '9876543210', email: 'accounts@bluecross.in', gstin: '29AABCB1234A1Z1', gstRegType: 'registered', address: { city: 'Bengaluru', state: 'Karnataka', country: 'India', pinCode: '560001' }, isActive: true });
  console.log('Contact done');

  if (!await PaymentVoucher.findOne({ voucherNo: 'PV/2024-0001', companyId: cid }))
    await PaymentVoucher.create({ companyId: cid, voucherNo: 'PV/2024-0001', date: d(2024,4,5), paidTo: 'Office Landlord', debitAccount: 'Rent Expense', towards: 'Office Rent Apr 2024', amount: 45000, amountInWords: 'Forty Five Thousand Only', paymentType: 'bank', bank: { bankName: 'HDFC Bank', accountHolder: 'Office Landlord', accountNo: '50100987654321', ifsc: 'HDFC0005678', utrRef: 'UTR2024040500001', transferDate: d(2024,4,5), amountPaid: 45000 } });
  console.log('Payment voucher done');

  if (!await ReimbursementBill.findOne({ billNumber: 'RB/2024-0001', companyId: cid }))
    await ReimbursementBill.create({ companyId: cid, billNumber: 'RB/2024-0001', billDate: d(2024,4,20), billingPeriod: 'April 2024', description: 'Travel & Accommodation – Client Visit Bengaluru', companyName: 'Acme Pvt Ltd', vendorName: 'Ramesh Kumar', department: 'Sales', status: 'generated',
      items: [{ category: 'Travel', particulars: 'Flight BOM-BLR-BOM', qty: 1, rate: 8500, amount: 8500, gstPct: 5, cgst: 212.5, sgst: 212.5, total: 8925 }],
      subtotal: 8500, totalCgst: 212.5, totalSgst: 212.5, grandTotal: 8925 });
  console.log('Reimbursement bill done');

  if (!await CompanyTaxConfig.findOne({ companyId: cid }))
    await CompanyTaxConfig.create({ companyId: cid, companyName: 'Pampa Logistics & Services', gstin: '29AABCA1234A1Z5', pan: 'AABCA1234A', gstRate: 18, cgstRate: 9, sgstRate: 9, igstRate: 18, tdsApplicable: true,
      tdsEntries: [{ section: '194J', rate: 10, description: 'Professional/Technical services', threshold: 30000 }] });
  console.log('Company tax config done');

  if (!await GstReceived.findOne({ invoiceNumber: 'INV-2024-001', companyId: cid }))
    await GstReceived.create({ companyId: cid, invoiceNumber: 'INV-2024-001', invoiceDate: d(2024,4,5), customerName: 'Reliance Retail Ltd', gstin: '27AABCR1234A1Z1', taxableAmount: 100000, cgst: 9000, sgst: 9000, igst: 0, totalGst: 18000, invoiceTotal: 118000, paymentStatus: 'received' });
  console.log('GST received done');

  if (!await GstPayable.findOne({ invoiceNumber: 'PUR-2024-001', companyId: cid }))
    await GstPayable.create({ companyId: cid, invoiceNumber: 'PUR-2024-001', invoiceDate: d(2024,4,1), supplierName: 'Amazon Web Services', supplierGstin: '29AABCA0001F1Z6', taxableAmount: 12000, cgst: 1080, sgst: 1080, igst: 0, totalGst: 2160, invoiceTotal: 14160, paymentStatus: 'paid' });
  console.log('GST payable done');

  if (!await TdsCollection.findOne({ invoiceNumber: 'INV-2024-001', companyId: cid }))
    await TdsCollection.create({ companyId: cid, invoiceNumber: 'INV-2024-001', invoiceDate: d(2024,4,5), customerName: 'Reliance Retail Ltd', pan: 'AABCR1234A', tdsSection: '194J', tdsRate: 10, taxableAmount: 100000, tdsAmount: 10000, netReceivable: 90000, tdsStatus: 'collected' });
  console.log('TDS collection done');

  if (!await TdsDeduction.findOne({ invoiceNumber: 'PUR-2024-001', companyId: cid }))
    await TdsDeduction.create({ companyId: cid, invoiceNumber: 'PUR-2024-001', invoiceDate: d(2024,4,1), supplierName: 'Amazon Web Services', pan: 'AABCA0001F', tdsSection: '194J', tdsRate: 10, taxableAmount: 12000, tdsAmount: 1200, netPayable: 10800, tdsStatus: 'deducted' });
  console.log('TDS deduction done');

  if (!await SalesInvoice.findOne({ invoiceNo: '2024-0001', prefix: 'INV', companyId: cid }))
    await SalesInvoice.create({ companyId: cid, prefix: 'INV', billDate: '2024-04-05', invoiceNo: '2024-0001', contactId: contact._id, contactName: 'Blue Cross Laboratories Pvt Ltd', contactGst: '29AABCB1234A1Z1', placeOfSupply: 'Karnataka', mobile: '9876543210',
      items: [{ item: 'Web Development', gstPct: 18, qty: 40, rate: 2500, amt: 100000, ti: 100000, bRate: 2500, sgst: 9000, cgst: 9000, tGst: 18000, sTot: 118000 }],
      grandTotal: 118000 });
  console.log('Sales invoice done');

  if (!await SalesPO.findOne({ poNumber: '2024-0001', prefix: 'PO', companyId: cid }))
    await SalesPO.create({ companyId: cid, prefix: 'PO', poDate: '2024-04-01', poNumber: '2024-0001', contactId: contact._id, contactName: 'Blue Cross Laboratories Pvt Ltd', contactGst: '29AABCB1234A1Z1', deliveryDate: '2024-04-30', kindAtten: 'Ramesh Kumar', poText: 'Please supply the following items as per agreed terms.',
      items: [{ item: 'Web Development', qty: 40, rate: 2500, gstPct: 18, amt: 100000 }],
      grandTotal: 118000, status: 'confirmed' });
  console.log('Sales PO done');

  console.log('\n✅ seedAll done');
  await mongoose.disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
