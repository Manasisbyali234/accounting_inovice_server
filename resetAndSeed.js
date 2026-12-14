require('dotenv').config();
const mongoose = require('mongoose');
const {
  Party, Account, Item, Invoice, Entry, Setting,
  Contact, PaymentVoucher, ReimbursementBill,
  CompanyTaxConfig, GstReceived, GstPayable,
  TdsCollection, TdsDeduction, SalesInvoice, SalesPO
} = require('./models');

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected — clearing old data...');

  await Promise.all([
    Party.deleteMany({}),
    Item.deleteMany({}),
    Invoice.deleteMany({}),
    Entry.deleteMany({}),
    Contact.deleteMany({}),
    PaymentVoucher.deleteMany({}),
    ReimbursementBill.deleteMany({}),
    CompanyTaxConfig.deleteMany({}),
    GstReceived.deleteMany({}),
    GstPayable.deleteMany({}),
    TdsCollection.deleteMany({}),
    TdsDeduction.deleteMany({}),
    SalesInvoice.deleteMany({}),
    SalesPO.deleteMany({}),
    Setting.deleteMany({}),
  ]);
  console.log('✅ All collections cleared');

  await mongoose.disconnect();
  console.log('\nNow run:\n  node seedDummy.js\n  node seedAll.js\n  node seedVouchers.js');
}

main().catch(e => { console.error(e); process.exit(1); });
