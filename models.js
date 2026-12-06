const m=require('mongoose'),S=m.Schema,O=S.Types.ObjectId;
const User=m.model('User',new S({name:String,email:{type:String,unique:true},password:String,
 role:{type:String,enum:['admin','accountant','staff'],default:'staff'},signature:String,active:{type:Boolean,default:true}}));
const Party=m.model('Party',new S({type:{type:String,enum:['customer','supplier']},name:String,address:String,mobile:String,email:String,gstin:String,openingBalance:{type:Number,default:0}}));
// group: bank|cash|receivable|payable|sales|purchase|expense|tax|equity|other
const Account=m.model('Account',new S({name:{type:String,unique:true},type:{type:String,enum:['asset','liability','income','expense','equity']},group:String,bankName:String,accountNo:String,ifsc:String}));
const Item=m.model('Item',new S({name:String,code:String,description:String,unit:String,rate:Number,gstRate:Number,kind:{type:String,enum:['product','service']}}));
const Entry=m.model('Entry',new S({date:Date,voucherType:String,voucherNo:String,ref:String,narration:String,file:String,createdBy:O,
 lines:[{account:{type:O,ref:'Account'},party:{type:O,ref:'Party'},debit:{type:Number,default:0},credit:{type:Number,default:0},cleared:{type:Boolean,default:false}}]},{timestamps:true}));
const Invoice=m.model('Invoice',new S({kind:{type:String,enum:['sales','purchase']},salesType:{type:String,enum:['product','service','reimbursement']},
 party:{type:O,ref:'Party'},number:String,date:Date,dueDate:Date,reminderDays:{type:Number,default:15},description:String,
 companyExpenses:[String],
 amount:Number,tax:{type:Number,default:0},total:Number,qty:Number,rate:Number,signature:String,signedBy:String,signedAt:Date,paid:{type:Number,default:0},file:String,
 status:{type:String,default:'outstanding'}},{timestamps:true}));
const Setting=m.model('Setting',new S({company:String,address:String,gstin:String,financialYear:String,invoicePrefix:String}));
const SalesTemplate=m.model('SalesTemplate',new S({file:String,fileData:Buffer,mimeType:String,counter:{type:Number,default:0},prefix:{type:String,default:'INV'},year:{type:Number,default:()=>new Date().getFullYear()},
 placement:{numX:{type:Number,default:300},numY:{type:Number,default:700},dateX:{type:Number,default:300},dateY:{type:Number,default:685},colonX:{type:Number,default:400},rowHeight:{type:Number,default:16},valueX:{type:Number,default:420},sigX:{type:Number,default:380},sigY:{type:Number,default:40},sigW:{type:Number,default:130},sigH:{type:Number,default:45}},
 createdAt:{type:Date,default:Date.now}}));
const GeneratedInvoice=m.model('GeneratedInvoice',new S({templateId:{type:O,ref:'SalesTemplate'},invoiceNumber:String,invoiceDate:Date,file:String,fileData:Buffer,createdBy:O,createdAt:{type:Date,default:Date.now}}));
const Log=m.model('Log',new S({user:O,action:String,detail:String},{timestamps:true}));
const PaymentVoucher=m.model('PaymentVoucher',new S({
 voucherNo:String,date:Date,paidTo:String,debitAccount:String,towards:String,amount:{type:Number,default:0},
 amountInWords:String,paymentType:{type:String,enum:['cash','bank','upi','other'],default:'cash'},notes:String,
 cash:{cashAmount:Number,cashDate:Date,receivedBy:String,paidBy:String,cashRef:String},
 bank:{bankName:String,accountHolder:String,accountNo:String,ifsc:String,utrRef:String,transferDate:Date,amountPaid:Number,remarks:String},
 upi:{upiId:String,upiTxnId:String,upiApp:String,txnDate:Date,txnMonth:String,txnAmount:Number,payerName:String,upiRef:String,screenshot:String},
 other:{methodName:String,refNo:String,txnDate:Date,amount:Number,description:String},
 createdBy:O},{timestamps:true}));
const ReimbursementBill=m.model('ReimbursementBill',new S({
 billNumber:String,billDate:Date,referenceNumber:String,billingPeriod:String,description:String,department:String,
 companyName:String,vendorName:String,vendorAddress:String,gstin:String,contactNumber:String,
 status:{type:String,enum:['draft','generated'],default:'draft'},
 signature:String,signedBy:String,
 items:[{category:String,particulars:String,qty:{type:Number,default:1},rate:{type:Number,default:0},amount:{type:Number,default:0},gstPct:{type:Number,default:0},cgst:{type:Number,default:0},sgst:{type:Number,default:0},igst:{type:Number,default:0},total:{type:Number,default:0},remarks:String}],
 subtotal:{type:Number,default:0},totalCgst:{type:Number,default:0},totalSgst:{type:Number,default:0},totalIgst:{type:Number,default:0},otherCharges:{type:Number,default:0},grandTotal:{type:Number,default:0},
 createdBy:O},{timestamps:true}));
module.exports={User,Party,Account,Item,Entry,Invoice,Log,Setting,SalesTemplate,GeneratedInvoice,ReimbursementBill,PaymentVoucher};
