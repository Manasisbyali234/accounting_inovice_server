const m=require('mongoose'),S=m.Schema,O=S.Types.ObjectId;
const Company=m.model('Company',new S({name:{type:String,unique:true},slug:{type:String,unique:true},parentCompanyId:{type:O,ref:'Company',default:null}}));
const User=m.model('User',new S({name:String,email:{type:String,unique:true},password:String,
 role:{type:String,enum:['admin','accountant','staff'],default:'staff'},signature:String,active:{type:Boolean,default:true},
 companyId:{type:O,ref:'Company'}}));
const Party=m.model('Party',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 type:{type:String,enum:['customer','supplier']},
 name:String,businessType:String,category:String,contactPerson:String,
 ownerName:String,managerName:String,designation:String,
 registrationNumber:String,status:{type:String,default:'active'},
 address:{doorNo:String,street:String,area:String,city:String,district:String,state:String,country:{type:String,default:'India'},pinCode:String,full:String},
 branchAddresses:[{doorNo:String,street:String,area:String,city:String,district:String,state:String,country:String,pinCode:String,full:String}],
 mobile:String,alternateMobile:String,ownerMobile:String,managerMobile:String,
 whatsapp:String,email:String,website:String,emergencyContact:String,
 gstin:String,pan:String,gstRegType:{type:String,enum:['registered','unregistered','composition'],default:'unregistered'},
 gstRegDate:Date,gstState:String,taxpayerType:String,
 tdsApplicable:{type:Boolean,default:false},tdsSection:String,tdsPercentage:{type:Number,default:0},
 ownerFullName:String,ownerAadhaar:String,ownerPan:String,
 managerFullName:String,managerContact:String,
 authorizedPerson:String,authorizedDesignation:String,
 bank:{holderName:String,bankName:String,branch:String,accountNo:String,ifsc:String,accountType:String,upiId:String},
 docs:{gstCert:String,panCard:String,aadhaarDoc:String,regCert:String,shopLicense:String,cancelledCheque:String,others:[String]},
 openingBalance:{type:Number,default:0}
}));
// group: bank|cash|receivable|payable|sales|purchase|expense|tax|equity|other
const Account=m.model('Account',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 name:String,type:{type:String,enum:['asset','liability','income','expense','equity']},group:String,bankName:String,accountNo:String,ifsc:String
}));
const Item=m.model('Item',new S({companyId:{type:O,ref:'Company',required:true,index:true},name:String,prefix:String,hsnSac:String,unit:String,kind:{type:String,enum:['product','service']},rate:Number,rateFrom:{type:String,enum:['fixed','negotiable','contract'],default:'fixed'},description:String,gstRate:{type:Number,default:0},cgst:{type:Number,default:0},sgst:{type:Number,default:0},igst:{type:Number,default:0},isActive:{type:Boolean,default:true}}));
const Entry=m.model('Entry',new S({companyId:{type:O,ref:'Company',required:true,index:true},date:Date,voucherType:String,voucherNo:String,ref:String,narration:String,file:String,createdBy:O,
 lines:[{account:{type:O,ref:'Account'},party:{type:O,ref:'Party'},debit:{type:Number,default:0},credit:{type:Number,default:0},cleared:{type:Boolean,default:false}}]},{timestamps:true}));
const Invoice=m.model('Invoice',new S({companyId:{type:O,ref:'Company',required:true,index:true},kind:{type:String,enum:['sales','purchase']},salesType:{type:String,enum:['product','service','reimbursement']},
 party:{type:O,ref:'Party'},number:String,date:Date,dueDate:Date,reminderDays:{type:Number,default:15},description:String,
 companyExpenses:[String],
 amount:Number,tax:{type:Number,default:0},total:Number,qty:Number,rate:Number,signature:String,signedBy:String,signedAt:Date,paid:{type:Number,default:0},file:String,
 status:{type:String,default:'outstanding'}},{timestamps:true}));
const Setting=m.model('Setting',new S({companyId:{type:O,ref:'Company',unique:true},company:String,address:String,gstin:String,financialYear:String,invoicePrefix:String}));
const SalesTemplate=m.model('SalesTemplate',new S({companyId:{type:O,ref:'Company',required:true,index:true},file:String,fileData:Buffer,mimeType:String,counter:{type:Number,default:0},prefix:{type:String,default:'INV'},year:{type:Number,default:()=>new Date().getFullYear()},
 placement:{numX:{type:Number,default:300},numY:{type:Number,default:700},dateX:{type:Number,default:300},dateY:{type:Number,default:685},colonX:{type:Number,default:400},rowHeight:{type:Number,default:16},valueX:{type:Number,default:420},sigX:{type:Number,default:380},sigY:{type:Number,default:40},sigW:{type:Number,default:130},sigH:{type:Number,default:45}},
 createdAt:{type:Date,default:Date.now}}));
const GeneratedInvoice=m.model('GeneratedInvoice',new S({companyId:{type:O,ref:'Company',required:true,index:true},templateId:{type:O,ref:'SalesTemplate'},invoiceNumber:String,invoiceDate:Date,file:String,fileData:Buffer,createdBy:O,createdAt:{type:Date,default:Date.now}}));
const Contact=m.model('Contact',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 companyName:{type:String,required:true},prefix:String,contactPerson:String,
 ownerName:String,managerName:String,designation:String,
 mobile:String,alternateMobile:String,whatsapp:String,
 website:String,email:String,note1:String,note2:String,
 invoiceAddress:String,
 address:{doorNo:String,street:String,area:String,city:String,district:String,state:String,country:{type:String,default:'India'},pinCode:String},
 gstRegType:{type:String,enum:['registered','unregistered','composition'],default:'unregistered'},
 gstin:String,pan:String,gstRegDate:Date,taxpayerType:String,
 ownerFullName:String,ownerMobile:String,ownerEmail:String,ownerPan:String,ownerAadhaar:String,
 managerFullName:String,managerMobile:String,managerEmail:String,
 authorizedPerson:String,authorizedDesignation:String,
 bank:{holderName:String,bankName:String,branch:String,accountNo:String,ifsc:String,accountType:String,upiId:String},
 docs:{gstCert:String,panCard:String,aadhaarDoc:String,regCert:String,others:String},
 isActive:{type:Boolean,default:true}
},{timestamps:true}));
const Log=m.model('Log',new S({companyId:{type:O,ref:'Company'},user:O,action:String,detail:String},{timestamps:true}));
const PaymentVoucher=m.model('PaymentVoucher',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 voucherNo:String,date:Date,paidTo:String,debitAccount:String,towards:String,amount:{type:Number,default:0},
 amountInWords:String,paymentType:{type:String,enum:['cash','bank','upi','other'],default:'cash'},notes:String,
 cash:{cashAmount:Number,cashDate:Date,receivedBy:String,paidBy:String,cashRef:String},
 bank:{bankName:String,accountHolder:String,accountNo:String,ifsc:String,utrRef:String,transferDate:Date,amountPaid:Number,remarks:String},
 upi:{upiId:String,upiTxnId:String,upiApp:String,txnDate:Date,txnMonth:String,txnAmount:Number,payerName:String,upiRef:String,screenshot:String},
 other:{methodName:String,refNo:String,txnDate:Date,amount:Number,description:String},
 receiverPhone:String,receiverSignature:String,
 createdBy:O},{timestamps:true}));
const ReimbursementBill=m.model('ReimbursementBill',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 billNumber:String,billDate:Date,referenceNumber:String,billingPeriod:String,description:String,department:String,
 companyName:String,vendorName:String,vendorAddress:String,gstin:String,contactNumber:String,
 status:{type:String,enum:['draft','generated'],default:'draft'},
 signature:String,signedBy:String,
 items:[{category:String,particulars:String,qty:{type:Number,default:1},rate:{type:Number,default:0},amount:{type:Number,default:0},gstPct:{type:Number,default:0},cgst:{type:Number,default:0},sgst:{type:Number,default:0},igst:{type:Number,default:0},total:{type:Number,default:0},remarks:String}],
 subtotal:{type:Number,default:0},totalCgst:{type:Number,default:0},totalSgst:{type:Number,default:0},totalIgst:{type:Number,default:0},otherCharges:{type:Number,default:0},grandTotal:{type:Number,default:0},
 createdBy:O},{timestamps:true}));
const CompanyTaxConfig=m.model('CompanyTaxConfig',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 companyName:{type:String},gstin:String,pan:String,
 gstRate:{type:Number,default:18},cgstRate:{type:Number,default:9},sgstRate:{type:Number,default:9},igstRate:{type:Number,default:0},
 tdsApplicable:{type:Boolean,default:false},
 tdsEntries:[{section:String,rate:Number,description:String,threshold:{type:Number,default:0}}],
 notes:String},{timestamps:true}));
const GstReceived=m.model('GstReceived',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 invoiceNumber:String,invoiceDate:Date,customerName:String,gstin:String,
 taxableAmount:{type:Number,default:0},cgst:{type:Number,default:0},sgst:{type:Number,default:0},igst:{type:Number,default:0},
 totalGst:{type:Number,default:0},invoiceTotal:{type:Number,default:0},
 paymentStatus:{type:String,enum:['pending','received'],default:'pending'},
 file:String,createdBy:O},{timestamps:true}));
const GstPayable=m.model('GstPayable',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 invoiceNumber:String,invoiceDate:Date,supplierName:String,supplierGstin:String,
 taxableAmount:{type:Number,default:0},cgst:{type:Number,default:0},sgst:{type:Number,default:0},igst:{type:Number,default:0},
 totalGst:{type:Number,default:0},invoiceTotal:{type:Number,default:0},
 paymentStatus:{type:String,enum:['pending','paid'],default:'pending'},
 file:String,createdBy:O},{timestamps:true}));
const TdsCollection=m.model('TdsCollection',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 invoiceNumber:String,invoiceDate:Date,customerName:String,pan:String,
 tdsSection:String,tdsRate:{type:Number,default:0},taxableAmount:{type:Number,default:0},
 tdsAmount:{type:Number,default:0},netReceivable:{type:Number,default:0},
 tdsStatus:{type:String,enum:['pending','partially_deducted','collected'],default:'pending'},
 deductedAmount:{type:Number,default:0},
 purchaseInvoiceRef:{type:O,ref:'Invoice'},
 paymentRef:String,
 file:String,createdBy:O},{timestamps:true}));
const TdsDeduction=m.model('TdsDeduction',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 invoiceNumber:String,invoiceDate:Date,supplierName:String,pan:String,
 tdsSection:String,tdsRate:{type:Number,default:0},taxableAmount:{type:Number,default:0},
 tdsAmount:{type:Number,default:0},netPayable:{type:Number,default:0},
 tdsStatus:{type:String,enum:['pending','partially_deducted','deducted'],default:'pending'},
 deductedAmount:{type:Number,default:0},
 purchaseInvoiceRef:{type:O,ref:'Invoice'},
 paymentRef:String,
 file:String,createdBy:O},{timestamps:true}));
const SalesInvoice=m.model('SalesInvoice',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 prefix:String,billDate:String,invoiceNo:String,
 contactId:{type:O,ref:'Contact'},contactName:String,contactGst:String,
 placeOfSupply:String,mobile:String,pan:String,aadhar:String,
 ewayBill:String,vehicleNo:String,orderRef:String,transporter:String,
 items:[{item:String,gstPct:Number,qty:Number,rate:Number,amt:Number,ti:Number,bRate:Number,sgst:Number,cgst:Number,poNumber:String,dcNumber:String,tGst:Number,sTot:Number}],
 grandTotal:{type:Number,default:0},
 createdBy:O},{timestamps:true}));
const SalesPO=m.model('SalesPO',new S({
 companyId:{type:O,ref:'Company',required:true,index:true},
 prefix:String,poDate:String,poNumber:String,
 contactId:{type:O,ref:'Contact'},contactName:String,contactGst:String,
 deliveryDate:String,kindAtten:String,poText:String,
 items:[{item:String,qty:Number,rate:Number,gstPct:Number,amt:Number}],
 grandTotal:{type:Number,default:0},
 status:{type:String,enum:['draft','confirmed','cancelled'],default:'draft'},
 createdBy:O},{timestamps:true}));
module.exports={Company,User,Party,Account,Item,Entry,Invoice,Log,Setting,SalesTemplate,GeneratedInvoice,ReimbursementBill,PaymentVoucher,GstReceived,GstPayable,TdsCollection,TdsDeduction,CompanyTaxConfig,Contact,SalesInvoice,SalesPO};
