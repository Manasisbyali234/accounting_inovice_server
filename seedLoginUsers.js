// server/seedLoginUsers.js
// Run: node seedLoginUsers.js
require('dotenv').config();
const mongoose=require('mongoose');
const bcrypt=require('bcryptjs');
const {Company,User,Account}=require('./models');

const BASE_ACCOUNTS=[
  ['Cash','asset','cash'],['Receivables','asset','receivable'],['Payables','liability','payable'],
  ['Sales','income','sales'],['Purchases','expense','purchase'],
  ['GST Output','liability','tax'],['GST Input','asset','tax'],
  ['TDS & Deductions','asset','tax'],['TDS Payable','liability','tax'],
  ['Opening Balance Equity','equity','equity'],['Capital','equity','equity'],
];

const COMPANIES=[
  {slug:'pampa',  name:'Pampa Logistics & Services'},
  {slug:'zydus',  name:'Zydus Life Sciences Ltd & Zydus Healthcare Ltd'},
  {slug:'zenex',  name:'Zenex Animal Health India Pvt Ltd'},
  {slug:'bluecross',name:'Bluecross Laboratories Pvt Ltd'},
];

const USERS=[
  {email:'admin@demo.com',     password:'Admin@123',     name:'Super Admin',     slug:'pampa'},
  {email:'zydus@demo.com',     password:'Zydus@123',     name:'Zydus Admin',     slug:'zydus'},
  {email:'zenex@demo.com',     password:'Zenex@123',     name:'Zenex Admin',     slug:'zenex'},
  {email:'bluecross@demo.com', password:'Bluecross@123', name:'Bluecross Admin', slug:'bluecross'},
];

async function run(){
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // 1. Upsert companies
  const coMap={};
  for(const c of COMPANIES){
    const doc=await Company.findOneAndUpdate(
      {slug:c.slug},
      {$setOnInsert:{name:c.name,slug:c.slug}},
      {upsert:true,new:true}
    );
    coMap[c.slug]=doc;
    console.log('Company ready:',c.name,'->',doc._id);
  }

  // 2. Seed base accounts for each company
  for(const c of COMPANIES){
    const co=coMap[c.slug];
    for(const [name,type,group] of BASE_ACCOUNTS){
      await Account.updateOne(
        {name,companyId:co._id},
        {$setOnInsert:{name,type,group,companyId:co._id}},
        {upsert:true}
      );
    }
    console.log('Accounts seeded for:',c.name);
  }

  // 3. Upsert users — always update password so re-running fixes wrong hashes
  for(const u of USERS){
    const hash=await bcrypt.hash(u.password,10);
    const co=coMap[u.slug];
    await User.findOneAndUpdate(
      {email:u.email},
      {name:u.name,email:u.email,password:hash,role:'admin',active:true,companyId:co._id},
      {upsert:true,new:true}
    );
    console.log('User ready:',u.email,'password:',u.password,'company:',co.name);
  }

  console.log('\nAll done. Login credentials:');
  USERS.forEach(u=>console.log(' ',u.email,'/',u.password));
  await mongoose.disconnect();
}

run().catch(e=>{console.error(e);process.exit(1)});
