const bcrypt=require('bcryptjs');
const {Company,User,Account,Party,Entry,Invoice,Contact,SalesInvoice,SalesPO,Item,
 ReimbursementBill,PaymentVoucher,GstReceived,GstPayable,TdsCollection,TdsDeduction,
 CompanyTaxConfig,SalesTemplate,GeneratedInvoice,Log,Setting}=require('./models');

const BASE_ACCOUNTS=[
 ['Cash','asset','cash'],['Receivables','asset','receivable'],['Payables','liability','payable'],
 ['Sales','income','sales'],['Purchases','expense','purchase'],
 ['GST Output','liability','tax'],['GST Input','asset','tax'],
 ['TDS & Deductions','asset','tax'],['TDS Payable','liability','tax'],
 ['Opening Balance Equity','equity','equity'],['Capital','equity','equity']
];

exports.seed=async()=>{
 // Drop old unique index on accounts.name if it exists
 try{
  const mongoose=require('mongoose');
  await mongoose.connection.collection('accounts').dropIndex('name_1');
 }catch(e){/* index may not exist */}
 // Drop old unique index on companytaxconfigs.companyName if it exists
 try{
  const mongoose=require('mongoose');
  await mongoose.connection.collection('companytaxconfigs').dropIndex('companyName_1');
 }catch(e){/* index may not exist */}
 // 1. Ensure companies exist
 const companies=[
  {name:'Pampa Logistics & Services',slug:'pampa'},
  {name:'MAY Logistics',slug:'may'},
  {name:'MY Pharma',slug:'mypharma'},
  {name:'FDC Limited',slug:'fdc'},
  {name:'Mankind Pharma Ltd',slug:'mankind'},
 ];
 const companyDocs={};
 for(const c of companies){
  const doc=await Company.findOneAndUpdate({slug:c.slug},{$setOnInsert:c},{upsert:true,new:true});
  companyDocs[c.slug]=doc;
 }
 const pampa=companyDocs['pampa'],may=companyDocs['may'],pharma=companyDocs['mypharma'];
 const fdc=companyDocs['fdc'],mankind=companyDocs['mankind'];
 // Set FDC and Mankind as children of MY Pharma
 await Company.updateOne({slug:'fdc'},{$set:{parentCompanyId:pharma._id}});
 await Company.updateOne({slug:'mankind'},{$set:{parentCompanyId:pharma._id}});

 // 2. Seed base accounts for each company
 for(const co of [pampa,may,pharma,fdc,mankind]){
  for(const [name,type,group] of BASE_ACCOUNTS){
   await Account.updateOne({name,companyId:co._id},{$setOnInsert:{name,type,group,companyId:co._id}},{upsert:true});
  }
 }

 // 3. Migrate existing data (no companyId) to Pampa
 const models=[Party,Account,Entry,Invoice,Contact,SalesInvoice,SalesPO,Item,
  ReimbursementBill,PaymentVoucher,GstReceived,GstPayable,TdsCollection,TdsDeduction,
  CompanyTaxConfig,SalesTemplate,GeneratedInvoice,Log];
 for(const M of models){
  await M.updateMany({companyId:{$exists:false}},{$set:{companyId:pampa._id}});
 }
 await Setting.updateMany({companyId:{$exists:false}},{$set:{companyId:pampa._id}});

 // 4. Seed users
 const users=[
  {name:'Super Admin',email:'admin@demo.com',password:'Admin@123',companyId:pampa._id},
  {name:'MAY Admin',email:'mayadmin@demo.com',password:'May@123',companyId:may._id},
  {name:'Pharma Admin',email:'pharmaadmin@demo.com',password:'Pharma@123',companyId:pharma._id},
  {name:'FDC Admin',email:'fdc@demo.com',password:'Fdc@123',companyId:fdc._id},
  {name:'Mankind Admin',email:'mankind@demo.com',password:'Mankind@123',companyId:mankind._id},
 ];
 for(const u of users){
  const hashed=await bcrypt.hash(u.password,10);
  const existing=await User.findOne({email:u.email});
  if(!existing){
   await User.create({...u,password:hashed,role:'admin'});
  } else {
   await User.updateOne({email:u.email},{$set:{companyId:u.companyId,password:hashed,role:'admin',active:true}});
  }
 }
};
