const bcrypt=require('bcryptjs');const {User,Account}=require('./models');
const base=[['Cash','asset','cash'],['Receivables','asset','receivable'],['Payables','liability','payable'],['Sales','income','sales'],
['Purchases','expense','purchase'],['GST Output','liability','tax'],['GST Input','asset','tax'],['TDS & Deductions','asset','tax'],
['TDS Payable','liability','tax'],
['Opening Balance Equity','equity','equity'],['Capital','equity','equity']];
exports.seed=async()=>{
 for(const [name,type,group] of base) await Account.updateOne({name},{$setOnInsert:{name,type,group}},{upsert:true});
 if(!await User.findOne({email:'admin@demo.com'})) await User.create({name:'Admin',email:'admin@demo.com',password:await bcrypt.hash('admin123',10),role:'admin'});
};
