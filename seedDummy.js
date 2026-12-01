/**
 * Dummy data seeder — run once:  node seedDummy.js
 * Adds sample parties, items, invoices, expenses, bank entries, payments.
 * Safe to re-run (skips already-existing records).
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { Party, Account, Item, Invoice, Entry, Setting } = require('./models');

const d = (y, m, day) => new Date(y, m - 1, day);

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected');

  // ── Settings ────────────────────────────────────────────────────────────────
  await Setting.updateOne({}, {
    $setOnInsert: {
      company: 'Acme Pvt Ltd', address: '42 MG Road, Bengaluru 560001',
      gstin: '29AABCA1234A1Z5', financialYear: '2024-25', invoicePrefix: 'INV'
    }
  }, { upsert: true });

  // ── Customers & Suppliers — use existing, fallback to defaults ─────────────
  const fallbackCustomers = [
    { type: 'customer', name: 'Reliance Retail Ltd',   mobile: '9800000001', email: 'accounts@relianceretail.com', gstin: '27AABCR1234A1Z1', openingBalance: 50000 },
    { type: 'customer', name: 'Infosys BPM Ltd',       mobile: '9800000002', email: 'ap@infosysbpm.com',           gstin: '29AABCI5678B1Z2', openingBalance: 0 },
    { type: 'customer', name: 'Tata Consultancy Svcs', mobile: '9800000003', email: 'finance@tcs.com',             gstin: '27AABCT9012C1Z3', openingBalance: 25000 },
    { type: 'customer', name: 'Wipro Technologies',    mobile: '9800000004', email: 'billing@wipro.com',           gstin: '29AABCW3456D1Z4', openingBalance: 0 },
    { type: 'customer', name: 'HCL Technologies',      mobile: '9800000005', email: 'ar@hcl.com',                  gstin: '06AABCH7890E1Z5', openingBalance: 15000 },
  ];
  const fallbackSuppliers = [
    { type: 'supplier', name: 'Amazon Web Services',   mobile: '9900000001', email: 'billing@aws.amazon.com',     gstin: '29AABCA0001F1Z6', openingBalance: 0 },
    { type: 'supplier', name: 'Microsoft India',       mobile: '9900000002', email: 'invoices@microsoft.com',     gstin: '29AABCM0002G1Z7', openingBalance: 5000 },
    { type: 'supplier', name: 'Zoho Corporation',      mobile: '9900000003', email: 'billing@zoho.com',           gstin: '33AABCZ0003H1Z8', openingBalance: 0 },
    { type: 'supplier', name: 'Airtel Business',       mobile: '9900000004', email: 'enterprise@airtel.com',      gstin: '27AABCA0004I1Z9', openingBalance: 2000 },
    { type: 'supplier', name: 'Stationery World',      mobile: '9900000005', email: 'orders@stationeryworld.in',  gstin: '29AABCS0005J2Z0', openingBalance: 0 },
  ];

  // Prefer existing DB parties; create fallbacks only if DB has none
  let dbCustomers = await Party.find({ type: 'customer' });
  let dbSuppliers = await Party.find({ type: 'supplier' });

  if (!dbCustomers.length) {
    for (const p of fallbackCustomers) await Party.create(p);
    dbCustomers = await Party.find({ type: 'customer' });
  }
  if (!dbSuppliers.length) {
    for (const p of fallbackSuppliers) await Party.create(p);
    dbSuppliers = await Party.find({ type: 'supplier' });
  }

  // Build lookup by name
  const partyDocs = {};
  for (const p of [...dbCustomers, ...dbSuppliers]) partyDocs[p.name] = p;

  // Map invoice party names to actual DB parties (by name match, else first of type)
  const pickParty = (name, type) =>
    partyDocs[name] || (type === 'customer' ? dbCustomers[0] : dbSuppliers[0]);

  console.log(`Parties: ${dbCustomers.length} customers, ${dbSuppliers.length} suppliers`);

  // ── Extra Accounts ───────────────────────────────────────────────────────────
  const extraAccounts = [
    { name: 'HDFC Current Account', type: 'asset',     group: 'bank',    bankName: 'HDFC Bank', accountNo: '50100123456789', ifsc: 'HDFC0001234' },
    { name: 'ICICI Savings Account', type: 'asset',    group: 'bank',    bankName: 'ICICI Bank', accountNo: '123456789012',  ifsc: 'ICIC0001234' },
    { name: 'Petty Cash',            type: 'asset',    group: 'cash' },
    { name: 'Rent Expense',          type: 'expense',  group: 'expense' },
    { name: 'Salary Expense',        type: 'expense',  group: 'expense' },
    { name: 'Internet & Telecom',    type: 'expense',  group: 'expense' },
    { name: 'Software Subscriptions',type: 'expense',  group: 'expense' },
    { name: 'Office Supplies',       type: 'expense',  group: 'expense' },
  ];
  const acctDocs = {};
  for (const a of extraAccounts) {
    let doc = await Account.findOne({ name: a.name });
    if (!doc) doc = await Account.create(a);
    acctDocs[a.name] = doc;
  }
  // also grab base accounts
  for (const n of ['Cash','Receivables','Payables','Sales','Purchases','GST Output','GST Input']) {
    acctDocs[n] = await Account.findOne({ name: n });
  }
  console.log('Accounts done');

  // ── Items / Products ─────────────────────────────────────────────────────────
  const items = [
    { name: 'Web Development',      code: 'SRV001', unit: 'hrs',  rate: 2500,  gstRate: 18, kind: 'service' },
    { name: 'SEO Consulting',       code: 'SRV002', unit: 'month',rate: 15000, gstRate: 18, kind: 'service' },
    { name: 'Cloud Hosting',        code: 'SRV003', unit: 'month',rate: 5000,  gstRate: 18, kind: 'service' },
    { name: 'Laptop (Dell XPS)',    code: 'PRD001', unit: 'pcs',  rate: 85000, gstRate: 18, kind: 'product' },
    { name: 'Office Chair',         code: 'PRD002', unit: 'pcs',  rate: 8500,  gstRate: 18, kind: 'product' },
    { name: 'Annual Support Plan',  code: 'SRV004', unit: 'year', rate: 30000, gstRate: 18, kind: 'service' },
  ];
  for (const i of items) {
    if (!await Item.findOne({ code: i.code })) await Item.create(i);
  }
  console.log('Items done');

  // ── Sales Invoices ───────────────────────────────────────────────────────────
  const salesInvoices = [
    { party: 'Reliance Retail Ltd',   number: 'INV-2024-001', date: d(2024,4,5),  dueDate: d(2024,5,5),  qty: 40,  rate: 2500,  gstRate: 18, description: 'Web Development – Apr 2024', paid: 118000, status: 'paid' },
    { party: 'Infosys BPM Ltd',       number: 'INV-2024-002', date: d(2024,4,10), dueDate: d(2024,5,10), qty: 1,   rate: 15000, gstRate: 18, description: 'SEO Consulting – Apr 2024',  paid: 0,      status: 'outstanding' },
    { party: 'Tata Consultancy Svcs', number: 'INV-2024-003', date: d(2024,5,1),  dueDate: d(2024,6,1),  qty: 1,   rate: 30000, gstRate: 18, description: 'Annual Support Plan',        paid: 35400,  status: 'paid' },
    { party: 'Wipro Technologies',    number: 'INV-2024-004', date: d(2024,5,15), dueDate: d(2024,6,15), qty: 20,  rate: 2500,  gstRate: 18, description: 'Web Development – May 2024', paid: 29500,  status: 'partial' },
    { party: 'HCL Technologies',      number: 'INV-2024-005', date: d(2024,6,1),  dueDate: d(2024,7,1),  qty: 1,   rate: 5000,  gstRate: 18, description: 'Cloud Hosting – Jun 2024',   paid: 0,      status: 'outstanding' },
    { party: 'Reliance Retail Ltd',   number: 'INV-2024-006', date: d(2024,6,20), dueDate: d(2024,7,20), qty: 60,  rate: 2500,  gstRate: 18, description: 'Web Development – Jun 2024', paid: 0,      status: 'outstanding' },
    { party: 'Infosys BPM Ltd',       number: 'INV-2024-007', date: d(2024,7,5),  dueDate: d(2024,8,5),  qty: 1,   rate: 15000, gstRate: 18, description: 'SEO Consulting – Jul 2024',  paid: 17700,  status: 'paid' },
    { party: 'Tata Consultancy Svcs', number: 'INV-2024-008', date: d(2024,8,1),  dueDate: d(2024,9,1),  qty: 2,   rate: 85000, gstRate: 18, description: 'Laptop (Dell XPS) × 2',      paid: 0,      status: 'outstanding' },
  ];

  for (const inv of salesInvoices) {
    if (await Invoice.findOne({ number: inv.number })) continue;
    const amount = inv.qty * inv.rate;
    const tax    = +(amount * inv.gstRate / 100).toFixed(2);
    const total  = amount + tax;
    const party  = pickParty(inv.party, 'customer');
    const doc    = await Invoice.create({
      kind: 'sales', salesType: 'service',
      party: party._id, number: inv.number, date: inv.date, dueDate: inv.dueDate,
      description: inv.description, qty: inv.qty, rate: inv.rate,
      amount, tax, total, paid: inv.paid, status: inv.status,
    });
    // journal entry
    await Entry.create({
      date: inv.date, voucherType: 'sales', voucherNo: inv.number,
      narration: inv.description,
      lines: [
        { account: acctDocs['Receivables']._id, party: party._id, debit: total,  credit: 0 },
        { account: acctDocs['Sales']._id,                          debit: 0,      credit: amount },
        { account: acctDocs['GST Output']._id,                     debit: 0,      credit: tax },
      ],
    });
    if (inv.paid > 0) {
      await Entry.create({
        date: new Date(inv.dueDate.getTime() - 5 * 86400000),
        voucherType: 'receipt', voucherNo: `RCP-${inv.number}`,
        narration: `Payment received – ${inv.number}`,
        lines: [
          { account: acctDocs['HDFC Current Account']._id, debit: inv.paid, credit: 0 },
          { account: acctDocs['Receivables']._id, party: party._id, debit: 0, credit: inv.paid },
        ],
      });
    }
  }
  console.log('Sales invoices done');

  // ── Purchase Invoices ────────────────────────────────────────────────────────
  const purchaseInvoices = [
    { party: 'Amazon Web Services',  number: 'PUR-2024-001', date: d(2024,4,1),  qty: 1, rate: 12000, gstRate: 18, description: 'AWS Cloud – Apr 2024',       paid: 14160 },
    { party: 'Microsoft India',      number: 'PUR-2024-002', date: d(2024,4,1),  qty: 5, rate: 1200,  gstRate: 18, description: 'MS 365 licences × 5',        paid: 7080  },
    { party: 'Zoho Corporation',     number: 'PUR-2024-003', date: d(2024,5,1),  qty: 1, rate: 8000,  gstRate: 18, description: 'Zoho One – May 2024',         paid: 9440  },
    { party: 'Airtel Business',      number: 'PUR-2024-004', date: d(2024,5,5),  qty: 1, rate: 3500,  gstRate: 18, description: 'Broadband – May 2024',        paid: 4130  },
    { party: 'Stationery World',     number: 'PUR-2024-005', date: d(2024,6,10), qty: 1, rate: 4500,  gstRate: 5,  description: 'Office stationery',           paid: 0     },
    { party: 'Amazon Web Services',  number: 'PUR-2024-006', date: d(2024,7,1),  qty: 1, rate: 15000, gstRate: 18, description: 'AWS Cloud – Jul 2024',        paid: 17700 },
  ];

  for (const inv of purchaseInvoices) {
    if (await Invoice.findOne({ number: inv.number })) continue;
    const amount = inv.qty * inv.rate;
    const tax    = +(amount * inv.gstRate / 100).toFixed(2);
    const total  = amount + tax;
    const party  = pickParty(inv.party, 'supplier');
    await Invoice.create({
      kind: 'purchase', party: party._id, number: inv.number, date: inv.date,
      description: inv.description, qty: inv.qty, rate: inv.rate,
      amount, tax, total, paid: inv.paid,
      status: inv.paid >= total ? 'paid' : inv.paid > 0 ? 'partial' : 'outstanding',
    });
    await Entry.create({
      date: inv.date, voucherType: 'purchase', voucherNo: inv.number,
      narration: inv.description,
      lines: [
        { account: acctDocs['Purchases']._id,  debit: amount, credit: 0 },
        { account: acctDocs['GST Input']._id,  debit: tax,    credit: 0 },
        { account: acctDocs['Payables']._id, party: party._id, debit: 0, credit: total },
      ],
    });
    if (inv.paid > 0) {
      await Entry.create({
        date: new Date(inv.date.getTime() + 3 * 86400000),
        voucherType: 'payment', voucherNo: `PAY-${inv.number}`,
        narration: `Payment made – ${inv.number}`,
        lines: [
          { account: acctDocs['Payables']._id, party: party._id, debit: inv.paid, credit: 0 },
          { account: acctDocs['HDFC Current Account']._id, debit: 0, credit: inv.paid },
        ],
      });
    }
  }
  console.log('Purchase invoices done');

  // ── Expense Vouchers ─────────────────────────────────────────────────────────
  const expenses = [
    { date: d(2024,4,1),  acct: 'Rent Expense',           amount: 45000, narration: 'Office rent – Apr 2024' },
    { date: d(2024,4,30), acct: 'Salary Expense',          amount: 180000,narration: 'Salaries – Apr 2024' },
    { date: d(2024,5,1),  acct: 'Rent Expense',            amount: 45000, narration: 'Office rent – May 2024' },
    { date: d(2024,5,31), acct: 'Salary Expense',          amount: 185000,narration: 'Salaries – May 2024' },
    { date: d(2024,6,1),  acct: 'Rent Expense',            amount: 45000, narration: 'Office rent – Jun 2024' },
    { date: d(2024,6,30), acct: 'Salary Expense',          amount: 185000,narration: 'Salaries – Jun 2024' },
    { date: d(2024,7,1),  acct: 'Rent Expense',            amount: 45000, narration: 'Office rent – Jul 2024' },
    { date: d(2024,4,15), acct: 'Internet & Telecom',      amount: 3500,  narration: 'Airtel broadband – Apr' },
    { date: d(2024,5,15), acct: 'Internet & Telecom',      amount: 3500,  narration: 'Airtel broadband – May' },
    { date: d(2024,6,15), acct: 'Software Subscriptions',  amount: 8000,  narration: 'Zoho One – Jun 2024' },
    { date: d(2024,4,20), acct: 'Office Supplies',         amount: 2200,  narration: 'Printer cartridges' },
    { date: d(2024,6,10), acct: 'Office Supplies',         amount: 4500,  narration: 'Stationery restock' },
  ];

  for (const e of expenses) {
    const exists = await Entry.findOne({ narration: e.narration, voucherType: 'expense' });
    if (exists) continue;
    await Entry.create({
      date: e.date, voucherType: 'expense',
      voucherNo: `EXP-${e.date.getFullYear()}${String(e.date.getMonth()+1).padStart(2,'0')}-${e.acct.slice(0,3).toUpperCase()}`,
      narration: e.narration,
      lines: [
        { account: acctDocs[e.acct]._id,                      debit: e.amount, credit: 0 },
        { account: acctDocs['HDFC Current Account']._id,       debit: 0,        credit: e.amount },
      ],
    });
  }
  console.log('Expenses done');

  // ── Bank Transfer ────────────────────────────────────────────────────────────
  if (!await Entry.findOne({ narration: 'Transfer HDFC → ICICI' })) {
    await Entry.create({
      date: d(2024,5,10), voucherType: 'transfer', voucherNo: 'TRF-2024-001',
      narration: 'Transfer HDFC → ICICI',
      lines: [
        { account: acctDocs['ICICI Savings Account']._id, debit: 50000, credit: 0 },
        { account: acctDocs['HDFC Current Account']._id,  debit: 0,     credit: 50000 },
      ],
    });
  }
  console.log('Bank transfer done');

  // ── Opening Balances ─────────────────────────────────────────────────────────
  if (!await Entry.findOne({ voucherType: 'opening' })) {
    const ob = await Account.findOne({ name: 'Opening Balance Equity' });
    await Entry.create({
      date: d(2024,4,1), voucherType: 'opening', voucherNo: 'OB-2024-001',
      narration: 'Opening balances – FY 2024-25',
      lines: [
        { account: acctDocs['HDFC Current Account']._id,  debit: 250000, credit: 0 },
        { account: acctDocs['ICICI Savings Account']._id, debit: 100000, credit: 0 },
        { account: acctDocs['Cash']._id,                  debit: 25000,  credit: 0 },
        { account: ob._id,                                debit: 0,      credit: 375000 },
      ],
    });
  }
  console.log('Opening balances done');

  console.log('\n✅  Dummy data seeded successfully!');
  await mongoose.disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
