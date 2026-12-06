require('dotenv').config();
const mongoose=require('mongoose');
const {PaymentVoucher}=require('./models');

const d=(y,m,day)=>new Date(y,m-1,day);

const vouchers=[
  {voucherNo:'PV/2025-0001',date:d(2025,1,5),paidTo:'Ramesh Kumar',debitAccount:'Office Expenses',towards:'Office stationery purchase',amount:3500,amountInWords:'Rupees Three Thousand Five Hundred Only',paymentType:'cash',notes:'Purchased A4 paper, pens and files',
   cash:{cashAmount:3500,cashDate:d(2025,1,5),receivedBy:'Ramesh Kumar',paidBy:'Suresh Nair',cashRef:''}},

  {voucherNo:'PV/2025-0002',date:d(2025,1,12),paidTo:'Kavitha Electricals',debitAccount:'Electricity Charges',towards:'January electricity bill payment',amount:8200,amountInWords:'Rupees Eight Thousand Two Hundred Only',paymentType:'bank',notes:'BESCOM bill for January 2025',
   bank:{bankName:'State Bank of India',accountHolder:'Kavitha Electricals',accountNo:'31245678901',ifsc:'SBIN0012345',utrRef:'SBIN25012000123',transferDate:d(2025,1,12),amountPaid:8200,remarks:'BESCOM Jan bill'}},

  {voucherNo:'PV/2025-0003',date:d(2025,1,18),paidTo:'Swiggy Instamart',debitAccount:'Staff Welfare Expenses',towards:'Team lunch expenses',amount:2750,amountInWords:'Rupees Two Thousand Seven Hundred Fifty Only',paymentType:'upi',notes:'Monthly team lunch',
   upi:{upiId:'swiggy@ybl',upiTxnId:'TXN20250118001',upiApp:'Google Pay',txnDate:d(2025,1,18),txnMonth:'January 2025',txnAmount:2750,payerName:'Yashika Associates',upiRef:'GPAY25011800456'}},

  {voucherNo:'PV/2025-0004',date:d(2025,2,3),paidTo:'Airtel Business',debitAccount:'Telephone Charges',towards:'Monthly internet and telephone bill',amount:4999,amountInWords:'Rupees Four Thousand Nine Hundred Ninety Nine Only',paymentType:'bank',notes:'Airtel broadband Feb 2025',
   bank:{bankName:'HDFC Bank',accountHolder:'Airtel Limited',accountNo:'50100234567890',ifsc:'HDFC0001234',utrRef:'HDFC25020300789',transferDate:d(2025,2,3),amountPaid:4999,remarks:'Airtel Feb bill'}},

  {voucherNo:'PV/2025-0005',date:d(2025,2,10),paidTo:'Priya Sharma',debitAccount:'Salary Account',towards:'February salary advance',amount:15000,amountInWords:'Rupees Fifteen Thousand Only',paymentType:'cash',notes:'Salary advance requested by employee',
   cash:{cashAmount:15000,cashDate:d(2025,2,10),receivedBy:'Priya Sharma',paidBy:'Admin',cashRef:'ADV-FEB-001'}},

  {voucherNo:'PV/2025-0006',date:d(2025,2,14),paidTo:'Amazon Business',debitAccount:'Computer Services Charges',towards:'Laptop accessories and peripherals',amount:12500,amountInWords:'Rupees Twelve Thousand Five Hundred Only',paymentType:'upi',notes:'Mouse, keyboard and USB hub',
   upi:{upiId:'amazon@apl',upiTxnId:'TXN20250214002',upiApp:'PhonePe',txnDate:d(2025,2,14),txnMonth:'February 2025',txnAmount:12500,payerName:'Yashika Associates',upiRef:'PHNPE25021400321'}},

  {voucherNo:'PV/2025-0007',date:d(2025,2,20),paidTo:'Bengaluru Municipal Corporation',debitAccount:'License & Renewal Fees',towards:'Trade license renewal fee',amount:6000,amountInWords:'Rupees Six Thousand Only',paymentType:'other',notes:'Annual trade license renewal',
   other:{methodName:'Demand Draft',refNo:'DD-BMC-2025-0045',txnDate:d(2025,2,20),amount:6000,description:'DD drawn on SBI for BMC trade license'}},

  {voucherNo:'PV/2025-0008',date:d(2025,3,1),paidTo:'Mahesh Transport',debitAccount:'Freight Charges',towards:'Goods delivery charges March',amount:9800,amountInWords:'Rupees Nine Thousand Eight Hundred Only',paymentType:'bank',notes:'Freight for March deliveries',
   bank:{bankName:'Axis Bank',accountHolder:'Mahesh Transport',accountNo:'920010012345678',ifsc:'UTIB0001234',utrRef:'AXIS25030100654',transferDate:d(2025,3,1),amountPaid:9800,remarks:'March freight'}},

  {voucherNo:'PV/2025-0009',date:d(2025,3,8),paidTo:'Ravi Pest Control',debitAccount:'Pest Control Charges',towards:'Quarterly pest control service',amount:3200,amountInWords:'Rupees Three Thousand Two Hundred Only',paymentType:'cash',notes:'Q1 pest control treatment',
   cash:{cashAmount:3200,cashDate:d(2025,3,8),receivedBy:'Ravi Kumar',paidBy:'Suresh Nair',cashRef:''}},

  {voucherNo:'PV/2025-0010',date:d(2025,3,15),paidTo:'Zomato for Business',debitAccount:'Staff Welfare Expenses',towards:'Office snacks and beverages',amount:1850,amountInWords:'Rupees One Thousand Eight Hundred Fifty Only',paymentType:'upi',notes:'Weekly office snacks',
   upi:{upiId:'zomato@icici',upiTxnId:'TXN20250315003',upiApp:'Paytm',txnDate:d(2025,3,15),txnMonth:'March 2025',txnAmount:1850,payerName:'Yashika Associates',upiRef:'PAYTM25031500789'}},

  {voucherNo:'PV/2025-0011',date:d(2025,3,22),paidTo:'Suresh Printing Press',debitAccount:'Printing & Stationery',towards:'Business cards and letterhead printing',amount:5500,amountInWords:'Rupees Five Thousand Five Hundred Only',paymentType:'cash',notes:'500 business cards + 1000 letterheads',
   cash:{cashAmount:5500,cashDate:d(2025,3,22),receivedBy:'Suresh Babu',paidBy:'Admin',cashRef:'PRT-2025-011'}},

  {voucherNo:'PV/2025-0012',date:d(2025,4,2),paidTo:'HDFC Bank',debitAccount:'Bank Charges',towards:'Annual maintenance and service charges',amount:1180,amountInWords:'Rupees One Thousand One Hundred Eighty Only',paymentType:'bank',notes:'AMC deducted from account',
   bank:{bankName:'HDFC Bank',accountHolder:'Yashika Associates',accountNo:'50100112233445',ifsc:'HDFC0002345',utrRef:'HDFC25040200111',transferDate:d(2025,4,2),amountPaid:1180,remarks:'AMC charges'}},

  {voucherNo:'PV/2025-0013',date:d(2025,4,10),paidTo:'Anand Travels',debitAccount:'Travelling Expenses',towards:'Client visit travel reimbursement',amount:7200,amountInWords:'Rupees Seven Thousand Two Hundred Only',paymentType:'upi',notes:'Travel to Mysore client site',
   upi:{upiId:'anandtravels@sbi',upiTxnId:'TXN20250410004',upiApp:'Google Pay',txnDate:d(2025,4,10),txnMonth:'April 2025',txnAmount:7200,payerName:'Yashika Associates',upiRef:'GPAY25041000234'}},

  {voucherNo:'PV/2025-0014',date:d(2025,4,18),paidTo:'Deepak Security Services',debitAccount:'Watch and Ward',towards:'Security guard monthly charges',amount:18000,amountInWords:'Rupees Eighteen Thousand Only',paymentType:'bank',notes:'April security services',
   bank:{bankName:'Canara Bank',accountHolder:'Deepak Security Services',accountNo:'0987654321012',ifsc:'CNRB0001234',utrRef:'CNRB25041800567',transferDate:d(2025,4,18),amountPaid:18000,remarks:'April security'}},

  {voucherNo:'PV/2025-0015',date:d(2025,4,25),paidTo:'Vikram Repairs',debitAccount:'Repairs & Maintenance',towards:'AC servicing and repair',amount:4500,amountInWords:'Rupees Four Thousand Five Hundred Only',paymentType:'cash',notes:'2 AC units serviced',
   cash:{cashAmount:4500,cashDate:d(2025,4,25),receivedBy:'Vikram',paidBy:'Suresh Nair',cashRef:''}},
];

async function run(){
  await mongoose.connect(process.env.MONGO_URI||'mongodb://127.0.0.1:27017/accounting');
  await PaymentVoucher.deleteMany({voucherNo:/^PV\/2025-/});
  await PaymentVoucher.insertMany(vouchers);
  console.log('✅ Inserted',vouchers.length,'payment vouchers');
  await mongoose.disconnect();
}

run().catch(e=>{console.error(e);process.exit(1);});
