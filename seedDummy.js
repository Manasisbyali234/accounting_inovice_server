require('dotenv').config();
const mongoose = require('mongoose');
const { Company, Party, Account, Item, Invoice, Entry, Setting } = require('./models');

const d = (y, m, day) => new Date(y, m - 1, day);

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected');

  const co = await Company.findOne({ slug: 'pampa' });
  const cid = co._id;

  await Setting.updateOne({ companyId: cid }, {
    $setOnInsert: { companyId: cid, company: 'Pampa Logistics & Services', address: '42 MG Road, Bengaluru 560001', gstin: '29AABCA1234A1Z5', financialYear: '2024-25', invoicePrefix: 'INV' }
  }, { upsert: true });

  let customer = await Party.findOne({ type: 'customer', companyId: cid });
  if (!customer) customer = await Party.create({ companyId: cid, type: 'customer', name: 'Reliance Retail Ltd', mobile: '9800000001', email: 'accounts@relianceretail.com', gstin: '27AABCR1234A1Z1', openingBalance: 50000 });

  let supplier = await Party.findOne({ type: 'supplier', companyId: cid });
  if (!supplier) supplier = await Party.create({ companyId: cid, type: 'supplier', name: 'Amazon Web Services', mobile: '9900000001', email: 'billing@aws.amazon.com', gstin: '29AABCA0001F1Z6', openingBalance: 0 });

  console.log('Parties done');

  const acct = {};
  for (const a of [
    { name: 'HDFC Current Account', type: 'asset', group: 'bank' },
    { name: 'Rent Expense', type: 'expense', group: 'expense' },
  ]) {
    let doc = await Account.findOne({ name: a.name, companyId: cid });
    if (!doc) doc = await Account.create({ ...a, companyId: cid });
    acct[a.name] = doc;
  }
  for (const n of ['Cash', 'Receivables', 'Payables', 'Sales', 'Purchases', 'GST Output', 'GST Input', 'Opening Balance Equity']) {
    acct[n] = await Account.findOne({ name: n, companyId: cid });
  }
  console.log('Accounts done');

  if (!await Item.findOne({ code: 'SRV001', companyId: cid }))
    await Item.create({ companyId: cid, name: 'Web Development', code: 'SRV001', unit: 'hrs', rate: 2500, gstRate: 18, kind: 'service' });
  console.log('Items done');

  if (!await Invoice.findOne({ number: 'INV-2024-001', companyId: cid })) {
    const [amount, tax, total] = [100000, 18000, 118000];
    await Invoice.create({ companyId: cid, kind: 'sales', salesType: 'service', party: customer._id, number: 'INV-2024-001', date: d(2024,4,5), dueDate: d(2024,5,5), description: 'Web Development – Apr 2024', qty: 40, rate: 2500, amount, tax, total, paid: 118000, status: 'paid' });
    await Entry.create({ companyId: cid, date: d(2024,4,5), voucherType: 'sales', voucherNo: 'INV-2024-001', narration: 'Web Development – Apr 2024',
      lines: [{ account: acct['Receivables']._id, party: customer._id, debit: total, credit: 0 }, { account: acct['Sales']._id, debit: 0, credit: amount }, { account: acct['GST Output']._id, debit: 0, credit: tax }] });
  }
  console.log('Sales invoice done');

  if (!await Invoice.findOne({ number: 'PUR-2024-001', companyId: cid })) {
    const [amount, tax, total] = [12000, 2160, 14160];
    await Invoice.create({ companyId: cid, kind: 'purchase', party: supplier._id, number: 'PUR-2024-001', date: d(2024,4,1), description: 'AWS Cloud – Apr 2024', qty: 1, rate: 12000, amount, tax, total, paid: 14160, status: 'paid' });
    await Entry.create({ companyId: cid, date: d(2024,4,1), voucherType: 'purchase', voucherNo: 'PUR-2024-001', narration: 'AWS Cloud – Apr 2024',
      lines: [{ account: acct['Purchases']._id, debit: amount, credit: 0 }, { account: acct['GST Input']._id, debit: tax, credit: 0 }, { account: acct['Payables']._id, party: supplier._id, debit: 0, credit: total }] });
  }
  console.log('Purchase invoice done');

  if (!await Entry.findOne({ narration: 'Office rent – Apr 2024', companyId: cid }))
    await Entry.create({ companyId: cid, date: d(2024,4,1), voucherType: 'expense', voucherNo: 'EXP-202404-REN', narration: 'Office rent – Apr 2024',
      lines: [{ account: acct['Rent Expense']._id, debit: 45000, credit: 0 }, { account: acct['HDFC Current Account']._id, debit: 0, credit: 45000 }] });
  console.log('Expense done');

  if (!await Entry.findOne({ voucherType: 'opening', companyId: cid }))
    await Entry.create({ companyId: cid, date: d(2024,4,1), voucherType: 'opening', voucherNo: 'OB-2024-001', narration: 'Opening balances – FY 2024-25',
      lines: [{ account: acct['HDFC Current Account']._id, debit: 250000, credit: 0 }, { account: acct['Opening Balance Equity']._id, debit: 0, credit: 250000 }] });
  console.log('Opening balance done');

  console.log('\n✅ seedDummy done');
  await mongoose.disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
