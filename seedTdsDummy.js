/**
 * Seed one TDS-linked purchase invoice for testing.
 * Run: node seedTdsDummy.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { Party, Account, Invoice, Entry, TdsDeduction } = require('./models');

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected');

  // 1. Ensure supplier exists with PAN
  let supplier = await Party.findOne({ name: 'Zenex Animal Health India Pvt Ltd' });
  if (!supplier) {
    supplier = await Party.create({
      type: 'supplier',
      name: 'Zenex Animal Health India Pvt Ltd',
      pan: 'AABCZ1234M',
      mobile: '9876543210',
      gstin: '27AABCZ1234M1Z5',
      tdsApplicable: true,
      tdsSection: '194C',
    });
    console.log('Created supplier');
  } else if (!supplier.pan) {
    await Party.findByIdAndUpdate(supplier._id, { pan: 'AABCZ1234M', tdsApplicable: true, tdsSection: '194C' });
    supplier.pan = 'AABCZ1234M';
    console.log('Updated supplier PAN');
  }

  // 2. Ensure Payables + Purchases + GST Input accounts exist
  const getAcc = async (name, type, group) =>
    (await Account.findOneAndUpdate({ name }, { $setOnInsert: { name, type, group } }, { upsert: true, new: true }))._id;

  const payables  = await getAcc('Payables',  'liability', 'payable');
  const purchases = await getAcc('Purchases', 'expense',   'purchase');
  const gstInput  = await getAcc('GST Input', 'asset',     'tax');
  const tdsPayable= await getAcc('TDS Payable','liability','tax');

  // 3. Create purchase invoice if not exists
  const INV_NO = 'PUR-TDS-TEST-001';
  let inv = await Invoice.findOne({ number: INV_NO });
  if (!inv) {
    const amount = 100000, tax = 18000, total = 118000;
    inv = await Invoice.create({
      kind: 'purchase',
      party: supplier._id,
      number: INV_NO,
      date: new Date('2025-01-15'),
      dueDate: new Date('2025-02-15'),
      description: 'Supply of veterinary products – Jan 2025',
      amount, tax, total,
      paid: 0,
      status: 'outstanding',
    });
    await Entry.create({
      date: inv.date, voucherType: 'purchase', voucherNo: INV_NO,
      narration: inv.description,
      lines: [
        { account: purchases, debit: amount, credit: 0 },
        { account: gstInput,  debit: tax,    credit: 0 },
        { account: payables,  party: supplier._id, debit: 0, credit: total },
      ],
    });
    console.log('Created purchase invoice:', INV_NO);
  } else {
    console.log('Purchase invoice already exists:', INV_NO);
  }

  // 4. Create TDS Deduction record linked to this invoice
  const existing = await TdsDeduction.findOne({ invoiceNumber: INV_NO, pan: supplier.pan });
  if (!existing) {
    await TdsDeduction.create({
      invoiceNumber: INV_NO,
      invoiceDate: new Date('2025-01-15'),
      supplierName: supplier.name,
      pan: supplier.pan,
      tdsSection: '194C',
      tdsRate: 2,
      taxableAmount: 100000,
      tdsAmount: 2000,       // 2% of 1,00,000
      netPayable: 98000,
      tdsStatus: 'pending',
      deductedAmount: 0,
      purchaseInvoiceRef: inv._id,
    });
    console.log('Created TDS Deduction record: ₹2,000 @ 2% (194C)');
  } else {
    console.log('TDS Deduction record already exists');
  }

  console.log('\n✅ Done! Now go to /purchase, find invoice', INV_NO, 'and click Pay.');
  console.log('   Expected: TDS ₹2,000 auto-deducted → Net payable ₹98,000 (cash/bank)');
  await mongoose.disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
