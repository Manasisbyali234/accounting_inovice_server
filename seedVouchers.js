require('dotenv').config();
const mongoose = require('mongoose');
const { Company, PaymentVoucher } = require('./models');

const d = (y, m, day) => new Date(y, m - 1, day);

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const co = await Company.findOne({ slug: 'pampa' });
  const cid = co._id;

  await PaymentVoucher.deleteMany({ companyId: cid, voucherNo: /^PV\/2025-/ });
  await PaymentVoucher.create({ companyId: cid, voucherNo: 'PV/2025-0001', date: d(2025,1,5), paidTo: 'Ramesh Kumar', debitAccount: 'Office Expenses', towards: 'Office stationery purchase', amount: 3500, amountInWords: 'Rupees Three Thousand Five Hundred Only', paymentType: 'cash',
    cash: { cashAmount: 3500, cashDate: d(2025,1,5), receivedBy: 'Ramesh Kumar', paidBy: 'Suresh Nair', cashRef: '' } });

  console.log('✅ 1 payment voucher inserted');
  await mongoose.disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });
