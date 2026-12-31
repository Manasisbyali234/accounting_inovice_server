const r=require('express').Router(),jwt=require('jsonwebtoken'),bcrypt=require('bcryptjs'),multer=require('multer'),path=require('path');
const {Company,User,Party,Account,Item,Entry,Invoice,Log,Setting,SalesTemplate,GeneratedInvoice,ReimbursementBill,PaymentVoucher,GstReceived,GstPayable,TdsCollection,TdsDeduction,CompanyTaxConfig,Contact,SalesInvoice,SalesPO}=require('./models');const {post,acc,balances}=require('./engine');
const uploadsDir=process.env.VERCEL?'/tmp':path.join(__dirname,'uploads');
const up=multer({storage:multer.diskStorage({destination:uploadsDir,filename:(q,f,cb)=>cb(null,Date.now()+'-'+f.originalname.replace(/\s+/g,'_'))}),
 fileFilter:(q,f,cb)=>cb(null,/pdf|image/.test(f.mimetype))});
const W=fn=>(q,s,n)=>fn(q,s,n).catch(n);
const SECRET=()=>process.env.JWT_SECRET||'dev';
const auth=(...roles)=>(q,s,n)=>{try{q.user=jwt.verify((q.headers.authorization||'').replace('Bearer ',''),SECRET());
 if(roles.length&&!roles.includes(q.user.role))return s.status(403).json({error:'Forbidden'});n()}catch{s.status(401).json({error:'Login required'})}};
const cid=q=>q.user.companyId;
// Returns array of companyIds for super-admin (own + children), or single id otherwise
const cids=async q=>{const children=await Company.find({parentCompanyId:cid(q)}).lean();if(!children.length)return[cid(q)];return[cid(q),...children.map(c=>String(c._id))];}
const cidFilter=async q=>{const ids=await cids(q);return ids.length>1?{$in:ids.map(id=>require('mongoose').Types.ObjectId.isValid(id)?new(require('mongoose').Types.ObjectId)(id):id)}:cid(q);}
const log=(q,action,detail)=>Log.create({user:q.user.id,action,detail,companyId:cid(q)});
// Block masters write (PUT/DELETE) for non-superadmin companies (all except pampa)
const noMastersWrite=async(q,s,n)=>{const co=await Company.findById(cid(q)).lean();if(co&&!['pampa','fdc','mankind'].includes(co.slug))return s.status(403).json({error:'Masters edit/delete is not permitted for this account'});n()};
const file=q=>q.file?'/uploads/'+q.file.filename:undefined;
const bal=a=>a.debit-a.credit;

// ---- auth & admin
r.post('/login',W(async(q,s)=>{const u=await User.findOne({email:(q.body.email||'').trim().toLowerCase(),active:true});
 if(!u||!await bcrypt.compare(q.body.password,u.password))return s.status(401).json({error:'Invalid credentials'});
 const company=u.companyId?await Company.findById(u.companyId).lean():null;
 s.json({token:jwt.sign({id:u._id,role:u.role,name:u.name,companyId:String(u.companyId||'')},SECRET(),{expiresIn:'12h'}),user:{name:u.name,role:u.role,companyName:company?.name||'Pampa Logistics & Services'}})}));
r.get('/users',auth('admin'),W(async(q,s)=>s.json(await User.find({companyId:cid(q)},'-password'))));
r.get('/users/me',auth(),W(async(q,s)=>{const u=await User.findById(q.user.id,'-password');s.json(u)}));
r.post('/users',auth('admin'),W(async(q,s)=>{const u=await User.create({...q.body,companyId:cid(q),password:await bcrypt.hash(q.body.password,10)});await log(q,'user.create',u.email);s.json({id:u._id})}));
r.patch('/users/:id',auth('admin'),W(async(q,s)=>{const b={...q.body};if(b.password)b.password=await bcrypt.hash(b.password,10);s.json(await User.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},b,{new:true,select:'-password'}))}));
r.get('/logs',auth('admin'),W(async(q,s)=>s.json(await Log.find({companyId:cid(q)}).sort('-createdAt').limit(100).populate('user','name'))));

// ---- masters
const upDocs=multer({storage:multer.diskStorage({destination:uploadsDir,filename:(q,f,cb)=>cb(null,'doc-'+Date.now()+'-'+f.originalname.replace(/\s+/g,'_'))}),
 fileFilter:(q,f,cb)=>cb(null,/pdf|jpeg|jpg|png|image/.test(f.mimetype))});
const docFields=['gstCert','panCard','aadhaarDoc','regCert','shopLicense','cancelledCheque','others'];
const parsePartyBody=b=>{const d={...b};['address','bank','docs'].forEach(k=>{if(typeof d[k]==='string')try{d[k]=JSON.parse(d[k])}catch{delete d[k]}});return d;};

for(const [p,M] of [['items',Item],['accounts',Account]]){
 r.get('/'+p,auth(),W(async(q,s)=>s.json(await M.find(q.query.type?{type:q.query.type,companyId:cid(q)}:q.query.group?{group:q.query.group,companyId:cid(q)}:{companyId:cid(q)}).sort('name'))));
 r.put('/'+p+'/:id',auth('admin','accountant'),noMastersWrite,W(async(q,s)=>s.json(await M.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},q.body,{new:true}))));
}
r.get('/parties',auth(),W(async(q,s)=>{
 const f={companyId:cid(q)};
 if(q.query.type)f.type=q.query.type;
 if(q.query.search){const re=new RegExp(q.query.search,'i');f.$or=[{name:re},{mobile:re},{gstin:re},{pan:re},{'address.city':re}];}
 s.json(await Party.find(f).sort('name'));
}));
r.put('/parties/:id',auth('admin','accountant'),noMastersWrite,upDocs.fields(docFields.map(n=>({name:n,maxCount:1}))),W(async(q,s)=>{
 const b=parsePartyBody(q.body);
 if(q.files){const docs=b.docs||{};docFields.forEach(k=>{if(q.files[k]&&q.files[k][0])docs[k]='/uploads/'+q.files[k][0].filename;});b.docs=docs;}
 s.json(await Party.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},b,{new:true}));
}));
r.post('/items',auth('admin','accountant'),W(async(q,s)=>s.json(await Item.create({...q.body,companyId:cid(q)}))));
r.put('/items/:id',auth('admin','accountant'),noMastersWrite,W(async(q,s)=>s.json(await Item.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},q.body,{new:true}))));
r.post('/parties',auth('admin','accountant'),upDocs.fields(docFields.map(n=>({name:n,maxCount:1}))),W(async(q,s)=>{
 const b=parsePartyBody(q.body);
 if(b.gstin){const ex=await Party.findOne({gstin:b.gstin,companyId:cid(q)});if(ex)return s.status(409).json({error:'GSTIN already exists for '+ex.name});}
 if(b.pan){const ex=await Party.findOne({pan:b.pan,companyId:cid(q)});if(ex)return s.status(409).json({error:'PAN already exists for '+ex.name});}
 if(q.files){const docs=b.docs||{};docFields.forEach(k=>{if(q.files[k]&&q.files[k][0])docs[k]='/uploads/'+q.files[k][0].filename;});b.docs=docs;}
 const p=await Party.create({...b,companyId:cid(q)});const ob=+b.openingBalance||0;
 if(ob){const isC=p.type==='customer',a=await acc(isC?'Receivables':'Payables',cid(q)),e=await acc('Opening Balance Equity',cid(q));
  await post({voucherType:'opening',narration:'Opening balance '+p.name,user:q.user.id,companyId:cid(q),
   lines:isC?[{account:a,party:p._id,debit:ob},{account:e,credit:ob}]:[{account:e,debit:ob},{account:a,party:p._id,credit:ob}]})}
 s.json(p)}));
r.post('/accounts',auth('admin','accountant'),W(async(q,s)=>{const b=q.body,type=b.group==='bank'?'asset':'expense';
 const a=await Account.create({name:b.name,type,group:b.group,bankName:b.bankName,accountNo:b.accountNo,ifsc:b.ifsc,companyId:cid(q)});const ob=+b.openingBalance||0;
 if(ob&&type==='asset')await post({voucherType:'opening',narration:'Opening '+a.name,user:q.user.id,companyId:cid(q),lines:[{account:a._id,debit:ob},{account:await acc('Opening Balance Equity',cid(q)),credit:ob}]});
 s.json(a)}));

// ---- contacts
const upContact=multer({storage:multer.diskStorage({destination:uploadsDir,filename:(q,f,cb)=>cb(null,'con-'+Date.now()+'-'+f.originalname.replace(/\s+/g,'_'))}),fileFilter:(q,f,cb)=>cb(null,/pdf|jpeg|jpg|png|image/.test(f.mimetype))});
const contactDocFields=['gstCert','panCard','aadhaarDoc','regCert','others'];
const parseContactBody=b=>{const d={...b};['address','bank','docs'].forEach(k=>{if(typeof d[k]==='string')try{d[k]=JSON.parse(d[k])}catch{delete d[k]}});return d;};
r.get('/contacts',auth(),W(async(q,s)=>s.json(await Contact.find({companyId:cid(q)}).sort('companyName'))));
r.post('/contacts',auth('admin','accountant'),upContact.fields(contactDocFields.map(n=>({name:n,maxCount:1}))),W(async(q,s)=>{
 const b=parseContactBody(q.body);
 if(q.files){const docs=b.docs||{};contactDocFields.forEach(k=>{if(q.files[k]&&q.files[k][0])docs[k]='/uploads/'+q.files[k][0].filename;});b.docs=docs;}
 s.json(await Contact.create({...b,companyId:cid(q)}));
}));
r.put('/contacts/:id',auth('admin','accountant'),noMastersWrite,upContact.fields(contactDocFields.map(n=>({name:n,maxCount:1}))),W(async(q,s)=>{
 const b=parseContactBody(q.body);
 if(q.files){const docs=b.docs||{};contactDocFields.forEach(k=>{if(q.files[k]&&q.files[k][0])docs[k]='/uploads/'+q.files[k][0].filename;});b.docs=docs;}
 s.json(await Contact.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},b,{new:true}));
}));
r.delete('/contacts/:id',auth('admin'),noMastersWrite,W(async(q,s)=>{await Contact.findOneAndDelete({_id:q.params.id,companyId:cid(q)});s.json({ok:1})}));

// ---- sales & purchase invoices
r.post('/invoices',auth('admin','accountant','staff'),up.single('file'),W(async(q,s)=>{
 const b=q.body,amount=+b.amount,tax=+b.tax||0,total=amount+tax,sales=b.kind==='sales';
 let expenses=[];try{expenses=JSON.parse(b.companyExpenses||'[]')}catch{expenses=[]}
 const inv=await Invoice.create({...b,amount,tax,total,companyExpenses:expenses,file:file(q),companyId:cid(q)});
 const P=inv.party,rec=await acc(sales?'Receivables':'Payables',cid(q));
 await post({date:b.date,voucherType:sales?'sales':'purchase',ref:b.number,user:q.user.id,file:file(q),narration:b.description,companyId:cid(q),
  lines:sales?[{account:rec,party:P,debit:total},{account:await acc('Sales',cid(q)),credit:amount},{account:await acc('GST Output',cid(q)),credit:tax}]
   :[{account:await acc('Purchases',cid(q)),debit:amount},{account:await acc('GST Input',cid(q)),debit:tax},{account:rec,party:P,credit:total}]});
 await log(q,'invoice.create',b.kind+' '+b.number);s.json(inv)}));
r.get('/invoices',auth(),W(async(q,s)=>{const f={companyId:cid(q)};if(q.query.kind)f.kind=q.query.kind;if(q.query.status)f.status=q.query.status;
 s.json(await Invoice.find(f).select('-signature').populate('party','name').sort('-date'))}));
const status=i=>i.paid<=0?'outstanding':i.paid>=i.total?'paid':'partial';
// payment: receipt (sales) / payment (purchase). deduction = TDS/other adjustments (sales only)
r.post('/invoices/:id/payment',auth('admin','accountant'),W(async(q,s)=>{
 const i=await Invoice.findById(q.params.id),amt=+q.body.amount,ded=+q.body.deduction||0,sales=i.kind==='sales';
 const tdsId=q.body.tdsId,tdsDeductAmt=+q.body.tdsDeductAmt||0;
 const totalSettled=sales?amt+ded:amt+tdsDeductAmt;
 if(amt<=0||i.paid+totalSettled>i.total+0.01)throw new Error('Invalid amount');
 const rec=await acc(sales?'Receivables':'Payables',cid(q)),bank=q.body.account;
 let lines;
 if(sales){
  lines=[{account:bank,debit:amt},{account:await acc('TDS & Deductions',cid(q)),debit:ded},{account:rec,party:i.party,credit:amt+ded}];
 }else if(tdsId&&tdsDeductAmt>0){
  // Try TdsCollection first, then TdsDeduction
  let tdsRec=await TdsCollection.findById(tdsId).lean();
  const isColl=!!tdsRec;
  if(!tdsRec)tdsRec=await TdsDeduction.findById(tdsId).lean();
  if(!tdsRec)throw new Error('TDS record not found');
  const alreadyDone=isColl?tdsRec.tdsStatus==='collected':tdsRec.tdsStatus==='deducted';
  if(alreadyDone)throw new Error('TDS already fully deducted for this invoice');
  const remainingTds=+(tdsRec.tdsAmount-(tdsRec.deductedAmount||0)).toFixed(2);
  if(tdsDeductAmt>remainingTds+0.01)throw new Error('TDS deduction exceeds remaining TDS amount');
  const tdsPayable=await acc('TDS Payable',cid(q));
  lines=[{account:rec,party:i.party,debit:amt+tdsDeductAmt},{account:bank,credit:amt},{account:tdsPayable,credit:tdsDeductAmt}];
  const newDeducted=+(( tdsRec.deductedAmount||0)+tdsDeductAmt).toFixed(2);
  const fullyDone=newDeducted>=tdsRec.tdsAmount-0.01;
  const upd={deductedAmount:newDeducted,purchaseInvoiceRef:i._id,paymentRef:i.number};
  if(isColl){
   upd.tdsStatus=fullyDone?'collected':'partially_deducted';
   await TdsCollection.findByIdAndUpdate(tdsId,upd);
  }else{
   upd.tdsStatus=fullyDone?'deducted':'partially_deducted';
   await TdsDeduction.findByIdAndUpdate(tdsId,upd);
  }
 }else{
  lines=[{account:rec,party:i.party,debit:amt},{account:bank,credit:amt}];
 }
 await post({date:q.body.date,voucherType:'payment',ref:i.number,user:q.user.id,companyId:cid(q),lines});
 i.paid=+((i.paid||0)+totalSettled).toFixed(2);i.status=status(i);await i.save();
 await log(q,'payment',i.number+' '+amt);s.json(i)}));
r.post('/invoices/:id/refund',auth('admin','accountant'),W(async(q,s)=>{
 const i=await Invoice.findOne({_id:q.params.id,companyId:cid(q)}),amt=+q.body.amount;if(amt<=0||amt>i.paid)throw new Error('Invalid refund');
 await post({date:q.body.date,voucherType:'refund',ref:i.number,user:q.user.id,companyId:cid(q),
  lines:[{account:await acc('Receivables',cid(q)),party:i.party,debit:amt},{account:q.body.account,credit:amt}]});
 i.paid-=amt;i.status=i.paid<=0?'refund':status(i);await i.save();s.json(i)}));
r.delete('/invoices/:id',auth('admin'),W(async(q,s)=>{const i=await Invoice.findOne({_id:q.params.id,companyId:cid(q)});if(i.paid)throw new Error('Has payments; reverse first');
 await Entry.deleteMany({ref:i.number,voucherType:i.kind,companyId:cid(q)});await i.deleteOne();s.json({ok:1})}));

// ---- expenses
r.post('/expenses',auth('admin','accountant','staff'),up.single('file'),W(async(q,s)=>{const b=q.body,amt=+b.amount;
 s.json(await post({date:b.date,voucherType:'expense',ref:b.ref,narration:b.narration,user:q.user.id,file:file(q),companyId:cid(q),
  lines:[{account:b.head,debit:amt},{account:b.account,credit:amt}]}))}));

r.post('/bank/transfer',auth('admin','accountant'),W(async(q,s)=>{const {from,to,amount,date,ref}=q.body;if(from===to)throw new Error('Same account');
 s.json(await post({date,voucherType:'transfer',ref,user:q.user.id,companyId:cid(q),lines:[{account:to,debit:+amount},{account:from,credit:+amount}]}))}));

// ---- reports
r.get('/reports/ledger',auth(),W(async(q,s)=>{const {account,party,from,to}=q.query;const f={companyId:cid(q)};if(from||to){f.date={};if(from)f.date.$gte=new Date(from);if(to)f.date.$lte=new Date(to)}
 const es=await Entry.find(f).sort('date').lean();let run=0;const rows=[];
 for(const e of es)for(const l of e.lines){if(account&&String(l.account)!==account)continue;if(party&&String(l.party)!==party)continue;
  run+=l.debit-l.credit;rows.push({date:e.date,voucher:e.voucherNo,ref:e.ref,narration:e.narration,debit:l.debit,credit:l.credit,balance:run})}
 s.json(rows)}));
r.get('/reports/trial',auth(),W(async(q,s)=>{const cf=await cidFilter(q);const ids=Array.isArray(cf)?cf.$in:[cf];const rows=[];for(const id of ids){const b=(await balances({...q.query,companyId:id})).map(a=>({account:a.name,debit:Math.max(bal(a),0),credit:Math.max(-bal(a),0)}));rows.push(...b);}s.json({rows,totalDebit:rows.reduce((x,y)=>x+y.debit,0),totalCredit:rows.reduce((x,y)=>x+y.credit,0)})}));
const pl=async(q,companyId)=>{const b=await balances({...q,companyId});const inc=b.filter(a=>a.type==='income').map(a=>({name:a.name,amount:-bal(a)}));
 const exp=b.filter(a=>a.type==='expense').map(a=>({name:a.name,amount:bal(a)}));
 const I=inc.reduce((x,y)=>x+y.amount,0),E=exp.reduce((x,y)=>x+y.amount,0);return {income:inc,expenses:exp,totalIncome:I,totalExpenses:E,netProfit:I-E}};
r.get('/reports/pl',auth(),W(async(q,s)=>{const cf=await cidFilter(q);const ids=Array.isArray(cf)?cf.$in:[cf];if(ids.length===1)return s.json(await pl(q.query,ids[0]));const results=await Promise.all(ids.map(id=>pl(q.query,id)));const inc=results.flatMap(r=>r.income),exp=results.flatMap(r=>r.expenses);const I=inc.reduce((x,y)=>x+y.amount,0),E=exp.reduce((x,y)=>x+y.amount,0);s.json({income:inc,expenses:exp,totalIncome:I,totalExpenses:E,netProfit:I-E});}));
r.get('/reports/balance-sheet',auth(),W(async(q,s)=>{const cf=await cidFilter(q);const ids=Array.isArray(cf)?cf.$in:[cf];const allB=[];let np=0;for(const id of ids){const b=await balances({to:q.query.to,companyId:id});allB.push(...b);const p=await pl({to:q.query.to},id);np+=p.netProfit;}
 const assets=allB.filter(a=>a.type==='asset').map(a=>({name:a.name,amount:bal(a)}));
 const liab=allB.filter(a=>a.type==='liability').map(a=>({name:a.name,amount:-bal(a)}));
 const eq=allB.filter(a=>a.type==='equity').map(a=>({name:a.name,amount:-bal(a)}));eq.push({name:'Current Profit',amount:np});
 const sum=x=>x.reduce((t,y)=>t+y.amount,0);s.json({assets,liabilities:liab,equity:eq,totalAssets:sum(assets),totalLiabilitiesEquity:sum(liab)+sum(eq)})}));
r.get('/reports/outstanding',auth(),W(async(q,s)=>{const kind=q.query.kind||'sales';
 s.json((await Invoice.find({kind,companyId:await cidFilter(q),status:{$in:['outstanding','partial']},...(q.query.party?{party:q.query.party}:{})}).populate('party','name').sort('dueDate')).map(i=>({number:i.number,party:i.party?.name,dueDate:i.dueDate,total:i.total,paid:i.paid,balance:i.total-i.paid})))}));
r.get('/reports/party-balances',auth(),W(async(q,s)=>{const t=q.query.type||'customer',a=await acc(t==='customer'?'Receivables':'Payables',cid(q));
 const es=await Entry.aggregate([{$unwind:'$lines'},{$match:{'lines.account':a}},{$group:{_id:'$lines.party',d:{$sum:'$lines.debit'},c:{$sum:'$lines.credit'}}}]);
 const ps=await Party.find({type:t,companyId:cid(q)}).lean();s.json(ps.map(p=>{const x=es.find(e=>String(e._id)===String(p._id))||{d:0,c:0};return {name:p.name,balance:t==='customer'?x.d-x.c:x.c-x.d}}))}));
r.get('/dashboard',auth(),W(async(q,s)=>{const cf=await cidFilter(q);const ids=Array.isArray(cf)?cf.$in:[cf];const OID=require('mongoose').Types.ObjectId;
 const allB=[];for(const id of ids){const b=await balances({companyId:id});allB.push(...b);}
 const g=n=>allB.filter(a=>a.group===n),sum=(x,f)=>x.reduce((t,a)=>t+f(a),0),now=new Date(),soon=new Date(now.getTime()+7*864e5);
 const sales=sum(g('sales'),a=>a.credit-a.debit),purch=sum(g('purchase'),a=>a.debit-a.credit),exp=sum(g('expense'),bal)-purch;
 const open={status:{$in:['outstanding','partial']},companyId:cf};
 const oidArr=ids.map(id=>OID.isValid(id)?new OID(id):id);
 const monthly=await Entry.aggregate([{$match:{companyId:{$in:oidArr}}},{$unwind:'$lines'},{$lookup:{from:'accounts',localField:'lines.account',foreignField:'_id',as:'a'}},{$unwind:'$a'},
  {$match:{'a.group':{$in:['sales','purchase','expense']}}},{$group:{_id:{m:{$month:'$date'},g:'$a.group'},v:{$sum:{$subtract:['$lines.credit','$lines.debit']}}}}]);
 s.json({totalSales:sales,totalPurchases:purch,receivables:sum(g('receivable'),bal),payables:-sum(g('payable'),bal),
  bank:sum(g('bank'),bal),cash:sum(g('cash'),bal),income:sales,expenses:purch+exp,netProfit:sales-purch-exp,monthly,
  alerts:{overdueCustomers:await Invoice.countDocuments({...open,kind:'sales',dueDate:{$lt:now}}),
   dueSoon:await Invoice.countDocuments({...open,kind:'sales',dueDate:{$gte:now,$lte:soon}}),
   pendingSuppliers:await Invoice.countDocuments({...open,kind:'purchase'})}})}));
// payment reminders: invoices whose due date is within each invoice's reminderDays
r.get('/reminders',auth(),W(async(q,s)=>{const all=await Invoice.find({kind:'sales',companyId:await cidFilter(q),status:{$in:['outstanding','partial']}}).populate('party','name mobile email');
 s.json(all.filter(i=>i.dueDate&&(i.dueDate-Date.now())/864e5<=i.reminderDays))}));

// ---- settings
r.get('/settings',auth(),W(async(q,s)=>s.json(await Setting.findOne({companyId:cid(q)})||{})));
r.put('/settings',auth('admin'),W(async(q,s)=>s.json(await Setting.findOneAndUpdate({companyId:cid(q)},{company:q.body.company,address:q.body.address,gstin:q.body.gstin,financialYear:q.body.financialYear,invoicePrefix:q.body.invoicePrefix,companyId:cid(q)},{upsert:true,new:true}))));
r.delete('/parties/:id',auth('admin'),noMastersWrite,W(async(q,s)=>{if(await Entry.exists({'lines.party':q.params.id,voucherType:{$ne:'opening'},companyId:cid(q)}))throw new Error('Party has transactions');
 await Entry.deleteMany({'lines.party':q.params.id,voucherType:'opening',companyId:cid(q)});await Party.findOneAndDelete({_id:q.params.id,companyId:cid(q)});s.json({ok:1})}));
r.delete('/accounts/:id',auth('admin'),noMastersWrite,W(async(q,s)=>{const a=await Account.findOne({_id:q.params.id,companyId:cid(q)});if(!['bank','expense'].includes(a.group))throw new Error('System account');
 if(await Entry.exists({'lines.account':a._id,voucherType:{$ne:'opening'},companyId:cid(q)}))throw new Error('Account has transactions');
 await Entry.deleteMany({'lines.account':a._id,voucherType:'opening',companyId:cid(q)});await a.deleteOne();s.json({ok:1})}));
r.delete('/items/:id',auth('admin'),noMastersWrite,W(async(q,s)=>{await Item.findOneAndDelete({_id:q.params.id,companyId:cid(q)});s.json({ok:1})}));
r.post('/entries/:id/reverse',auth('admin','accountant'),W(async(q,s)=>{const e=await Entry.findOne({_id:q.params.id,companyId:cid(q)});
 if(!['expense','transfer'].includes(e.voucherType))throw new Error('Only expense/transfer can be reversed here; delete invoices or refund payments instead');
 if(await Entry.exists({voucherType:'reversal',ref:e.voucherNo,companyId:cid(q)}))throw new Error('Already reversed');
 s.json(await post({voucherType:'reversal',ref:e.voucherNo,narration:'Reversal of '+e.voucherNo,user:q.user.id,companyId:cid(q),lines:e.lines.map(l=>({account:l.account,party:l.party,debit:l.credit,credit:l.debit}))}))}));
r.get('/vouchers',auth(),W(async(q,s)=>s.json(await Entry.find(q.query.type?{voucherType:q.query.type,companyId:cid(q)}:{companyId:cid(q)}).populate('lines.account','name').populate('lines.party','name').sort('-date').limit(200))));
// TDS lookup — searches TdsCollection (filled at /tax/tds-collection) AND TdsDeduction
r.get('/invoices/:id/tds-lookup',auth(),W(async(q,s)=>{
 const inv=await Invoice.findOne({_id:q.params.id,companyId:cid(q)}).populate('party');
 if(!inv||inv.kind!=='purchase')return s.json(null);
 const party=inv.party;
 const esc=str=>str.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const nameRe=party?.name?new RegExp('^'+esc(party.name.trim())+'$','i'):null;
 const orConds=[];
 if(party?.pan)orConds.push({invoiceNumber:inv.number,pan:party.pan});
 if(nameRe)orConds.push({invoiceNumber:inv.number,supplierName:nameRe});
 if(nameRe)orConds.push({invoiceNumber:inv.number,customerName:nameRe});
 orConds.push({purchaseInvoiceRef:inv._id});
 // Search TdsCollection first (user fills this at /tax/tds-collection)
 let rec=null,source='collection';
 const collMatches=await TdsCollection.find({$or:orConds,companyId:cid(q)}).sort('createdAt').lean();
 const collPending=collMatches.filter(t=>t.tdsStatus!=='collected');
 if(collPending.length>1)return s.json({_warning:'multiple',records:collPending});
 if(collPending.length===1)rec=collPending[0];
 else if(collMatches.length)rec=collMatches[0];
 // Fallback: TdsDeduction
 if(!rec){
  source='deduction';
  const dedMatches=await TdsDeduction.find({$or:orConds,companyId:cid(q)}).sort('createdAt').lean();
  const dedPending=dedMatches.filter(t=>t.tdsStatus!=='deducted');
  if(dedPending.length>1)return s.json({_warning:'multiple',records:dedPending});
  rec=dedPending[0]||dedMatches[0]||null;
 }
 if(!rec)return s.json(null);
 s.json({
  _id:rec._id,_source:source,
  invoiceNumber:rec.invoiceNumber,invoiceDate:rec.invoiceDate,
  supplierName:rec.supplierName||rec.customerName,
  pan:rec.pan,tdsSection:rec.tdsSection,tdsRate:rec.tdsRate,
  taxableAmount:rec.taxableAmount,tdsAmount:rec.tdsAmount,
  netPayable:rec.netPayable||rec.netReceivable,
  tdsStatus:rec.tdsStatus,deductedAmount:rec.deductedAmount||0,
  purchaseInvoiceRef:rec.purchaseInvoiceRef,
 });
}));

r.get('/invoices/:id',auth(),W(async(q,s)=>s.json(await Invoice.findOne({_id:q.params.id,companyId:cid(q)}).populate('party'))));

// ---- digital signature (stored per user; applied to an invoice only by admin/accountant)
r.put('/signature',auth(),W(async(q,s)=>{let d=q.body.data;
 if(d&&!/^data:image\/(png|jpeg);base64,/.test(d))throw new Error('PNG/JPG only');
 if(d)d=await resizeSig(d);
 await User.findByIdAndUpdate(q.user.id,{signature:d||null});s.json({ok:1})}));
r.post('/invoices/:id/sign',auth('admin','accountant'),W(async(q,s)=>{const u=await User.findById(q.user.id);if(!u.signature)throw new Error('Upload your signature in Admin first');
 const i=await Invoice.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},{signature:u.signature,signedBy:u.name,signedAt:new Date()},{new:true});await log(q,'invoice.sign',i.number);s.json({ok:1})}));
// ---- bank reconciliation
r.get('/bank/reconcile',auth(),W(async(q,s)=>{const rows=[];for(const e of await Entry.find({'lines.account':q.query.account,companyId:cid(q)}).sort('date').lean())for(const l of e.lines)
 if(String(l.account)===q.query.account)rows.push({entry:e._id,date:e.date?.toISOString().slice(0,10),voucher:e.voucherNo,ref:e.ref,debit:l.debit,credit:l.credit,cleared:!!l.cleared});s.json(rows)}));
r.post('/bank/reconcile',auth('admin','accountant'),W(async(q,s)=>{await Entry.updateOne({_id:q.body.entry,'lines.account':q.body.account},{$set:{'lines.$.cleared':!!q.body.cleared}});s.json({ok:1})}));
// ---- cash flow statement (cash+bank movement by activity; internal transfers & opening excluded)
r.get('/reports/cashflow',auth(),W(async(q,s)=>{const cf=await cidFilter(q);const ids=(await Account.find({group:{$in:['bank','cash']},companyId:cf})).map(a=>String(a._id)),f={companyId:cf};
 if(q.query.from||q.query.to){f.date={};if(q.query.from)f.date.$gte=new Date(q.query.from);if(q.query.to)f.date.$lte=new Date(q.query.to)}
 const g={};for(const e of await Entry.find(f).lean())if(!['transfer','opening'].includes(e.voucherType))for(const l of e.lines)if(ids.includes(String(l.account)))g[e.voucherType]=(g[e.voucherType]||0)+l.debit-l.credit;
 const rows=Object.entries(g).map(([activity,amount])=>({activity,amount}));s.json({rows,netCashFlow:rows.reduce((t,x)=>t+x.amount,0)})}));

// ---- new reports: customer/vendor balance & ledger, stock balance & ledger
r.get('/reports/customer-balance',auth(),W(async(q,s)=>{
 const recAcc=await acc('Receivables',cid(q));
 const f={type:'customer',companyId:cid(q)};if(q.query.party)f._id=q.query.party;
 const parties=await Party.find(f).lean();
 const df={companyId:cid(q)};if(q.query.from||q.query.to){df.date={};if(q.query.from)df.date.$gte=new Date(q.query.from);if(q.query.to)df.date.$lte=new Date(q.query.to)}
 const entries=await Entry.find(df).lean();
 const rows=parties.map(p=>{
  let sales=0,receipts=0,ob=+(p.openingBalance||0);
  for(const e of entries)for(const l of e.lines){
   if(String(l.account)!==String(recAcc)||String(l.party)!==String(p._id))continue;
   if(e.voucherType==='sales')sales+=l.debit;
   else if(['receipt','payment'].includes(e.voucherType))receipts+=l.credit;
  }
  const outstanding=ob+sales-receipts;
  return{name:p.name,code:p.registrationNumber||'—',openingBalance:ob,totalSales:sales,totalReceipts:receipts,outstanding,type:outstanding>=0?'Dr':'Cr',closingBalance:outstanding};
 });
 s.json(rows);
}));

r.get('/reports/customer-ledger',auth(),W(async(q,s)=>{
 if(!q.query.party)return s.json([]);
 const recAcc=await acc('Receivables',cid(q));
 const f={'lines.party':q.query.party,'lines.account':recAcc,companyId:cid(q)};
 if(q.query.from||q.query.to){f.date={};if(q.query.from)f.date.$gte=new Date(q.query.from);if(q.query.to)f.date.$lte=new Date(q.query.to)}
 const entries=await Entry.find(f).sort('date').lean();
 let run=0;const rows=[];
 for(const e of entries)for(const l of e.lines){
  if(String(l.account)!==String(recAcc)||String(l.party)!==String(q.query.party))continue;
  run+=l.debit-l.credit;
  rows.push({date:e.date?.toISOString().slice(0,10),voucher:e.voucherNo,invoiceNo:e.ref||'',particulars:e.narration||e.voucherType,debit:l.debit,credit:l.credit,balance:run,remarks:e.ref||''});
 }
 s.json(rows);
}));

r.get('/reports/vendor-balance',auth(),W(async(q,s)=>{
 const payAcc=await acc('Payables',cid(q));
 const f={companyId:cid(q)};if(q.query.party)f._id=q.query.party;else f.type='supplier';
 const parties=await Party.find(f).lean();
 const df={companyId:cid(q)};if(q.query.from||q.query.to){df.date={};if(q.query.from)df.date.$gte=new Date(q.query.from);if(q.query.to)df.date.$lte=new Date(q.query.to)}
 const entries=await Entry.find(df).lean();
 const rows=parties.map(p=>{
  let purchases=0,payments=0,ob=+(p.openingBalance||0);
  for(const e of entries)for(const l of e.lines){
   if(String(l.account)!==String(payAcc)||String(l.party)!==String(p._id))continue;
   if(e.voucherType==='purchase')purchases+=l.credit;
   else if(['payment','receipt'].includes(e.voucherType))payments+=l.debit;
  }
  const outstanding=ob+purchases-payments;
  return{name:p.name,code:p.registrationNumber||'—',openingBalance:ob,totalPurchases:purchases,totalPayments:payments,outstanding,type:outstanding>=0?'Cr':'Dr',closingBalance:outstanding};
 });
 s.json(rows);
}));

r.get('/reports/vendor-ledger',auth(),W(async(q,s)=>{
 if(!q.query.party)return s.json([]);
 const payAcc=await acc('Payables',cid(q));
 const f={'lines.party':q.query.party,'lines.account':payAcc,companyId:cid(q)};
 if(q.query.from||q.query.to){f.date={};if(q.query.from)f.date.$gte=new Date(q.query.from);if(q.query.to)f.date.$lte=new Date(q.query.to)}
 const entries=await Entry.find(f).sort('date').lean();
 let run=0;const rows=[];
 for(const e of entries)for(const l of e.lines){
  if(String(l.account)!==String(payAcc)||String(l.party)!==String(q.query.party))continue;
  run+=l.credit-l.debit;
  rows.push({date:e.date?.toISOString().slice(0,10),voucher:e.voucherNo,billNo:e.ref||'',particulars:e.narration||e.voucherType,debit:l.debit,credit:l.credit,balance:run,remarks:e.ref||''});
 }
 s.json(rows);
}));

r.get('/reports/stock-balance',auth(),W(async(q,s)=>{
 const f={companyId:cid(q)};if(q.query.item)f._id=q.query.item;
 const items=await Item.find(f).lean();
 const salesInvs=await SalesInvoice.find({companyId:cid(q)}).lean();
 const purchInvs=await Invoice.find({kind:'purchase',companyId:cid(q)}).lean();
 const rows=items.map(it=>{
  let stockIn=0,stockOut=0;
  for(const inv of purchInvs)if(inv.qty&&(inv.description||'').toLowerCase().includes(it.name.toLowerCase()))stockIn+=+(inv.qty||0);
  for(const inv of salesInvs)for(const row of(inv.items||[]))if((row.item||'').toLowerCase().includes(it.name.toLowerCase()))stockOut+=+(row.qty||0);
  const available=stockIn-stockOut;
  return{code:it.hsnSac||'—',name:it.name,category:it.kind,unit:it.unit||'—',openingStock:0,stockIn,stockOut,available,purchaseRate:+(it.rate||0),stockValue:+(it.rate||0)*available};
 });
 s.json(rows);
}));

r.get('/reports/stock-ledger',auth(),W(async(q,s)=>{
 const f={companyId:cid(q)};if(q.query.item)f._id=q.query.item;
 const items=await Item.find(f).lean();
 const df={};if(q.query.from||q.query.to){df.billDate={};if(q.query.from)df.billDate.$gte=q.query.from;if(q.query.to)df.billDate.$lte=q.query.to}
 const salesInvs=await SalesInvoice.find({companyId:cid(q)}).lean();
 const purchInvs=await Invoice.find({kind:'purchase',companyId:cid(q)}).lean();
 const rows=[];
 for(const it of items){
  let running=0;
  const moves=[];
  for(const inv of purchInvs){
   if(!(inv.description||'').toLowerCase().includes(it.name.toLowerCase()))continue;
   const qty=+(inv.qty||0);if(!qty)continue;
   const d=inv.date?new Date(inv.date).toISOString().slice(0,10):'';
   if(q.query.from&&d<q.query.from)continue;
   if(q.query.to&&d>q.query.to)continue;
   moves.push({date:d,code:it.hsnSac||'—',name:it.name,voucher:inv.number||'',txnType:'Purchase',openQty:running,stockIn:qty,stockOut:0,closingQty:running+qty,rate:+(inv.rate||0),amount:+(inv.total||0)});
   running+=qty;
  }
  for(const inv of salesInvs)for(const row of(inv.items||[])){
   if(!(row.item||'').toLowerCase().includes(it.name.toLowerCase()))continue;
   const qty=+(row.qty||0);if(!qty)continue;
   const d=inv.billDate||'';
   if(q.query.from&&d<q.query.from)continue;
   if(q.query.to&&d>q.query.to)continue;
   moves.push({date:d,code:it.hsnSac||'—',name:it.name,voucher:(inv.prefix||'')+inv.invoiceNo,txnType:'Sale',openQty:running,stockIn:0,stockOut:qty,closingQty:running-qty,rate:+(row.rate||0),amount:+(row.sTot||0)});
   running-=qty;
  }
  moves.sort((a,b)=>a.date.localeCompare(b.date));
  rows.push(...moves);
 }
 s.json(rows);
}));
// ---- extra dashboard charts
r.get('/dashboard/charts',auth(),W(async(q,s)=>{const A={};(await Account.find({companyId:cid(q)}).lean()).forEach(a=>A[a._id]=a);
 const yr=+q.query.year||new Date().getFullYear(),months=Array.from({length:12},(_,i)=>({m:i+1,income:0,expenses:0,profit:0,balance:0})),exp={};let run=0;
 for(const e of await Entry.find({companyId:cid(q)}).sort('date').lean()){const d=new Date(e.date);if(d.getFullYear()>yr)continue;const m=months[d.getMonth()],cur=d.getFullYear()===yr;
  for(const l of e.lines){const a=A[l.account],dr=l.debit-l.credit;
   if(cur&&a.type==='income')m.income-=dr;if(cur&&a.type==='expense'){m.expenses+=dr;if(a.group==='expense')exp[a.name]=(exp[a.name]||0)+dr}
   if(['bank','cash'].includes(a.group)){if(cur)m.balance+=dr;else run+=dr}}}
 months.forEach(m=>{m.profit=m.income-m.expenses;run+=m.balance;m.balance=run});
 const out=async kind=>Object.entries((await Invoice.find({kind,companyId:cid(q),status:{$in:['outstanding','partial']}}).populate('party','name')).reduce((o,i)=>{const n=i.party?.name||'?';o[n]=(o[n]||0)+i.total-i.paid;return o},{})).map(([name,value])=>({name,value}));
 s.json({months,customers:await out('sales'),suppliers:await out('purchase'),expenses:Object.entries(exp).map(([name,value])=>({name,value}))})}));
// ---- send reminder emails (needs SMTP_* in .env)
r.post('/reminders/send',auth('admin','accountant'),W(async(q,s)=>{if(!process.env.SMTP_HOST)throw new Error('Set SMTP_* in server/.env');
 const t=require('nodemailer').createTransport({host:process.env.SMTP_HOST,port:+process.env.SMTP_PORT||587,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS}});let n=0;
 for(const i of await Invoice.find({kind:'sales',companyId:cid(q),status:{$in:['outstanding','partial']}}).populate('party','name email'))
  if(i.party?.email&&i.dueDate&&(i.dueDate-Date.now())/864e5<=i.reminderDays){await t.sendMail({from:process.env.SMTP_USER,to:i.party.email,subject:'Payment reminder: invoice '+i.number,
   text:`Dear ${i.party.name}, invoice ${i.number} has a balance of Rs ${i.total-i.paid} due on ${i.dueDate.toISOString().slice(0,10)}. Please arrange payment.`});n++}
 s.json({sent:n})}));
// ---- sales entry (template upload + auto invoice generation)
const {PDFDocument,rgb,StandardFonts}=require('pdf-lib');
const fs=require('fs'),fsp=require('fs').promises;
let sharp;try{sharp=require('sharp')}catch{}

// Actual coordinates measured from the real template PDF content stream:
//   Invoice.No.  label x=307.55  colon x=420.95  y=705.75
//   Invoice.Date label x=307.55  colon x=420.95  y=693.75
// Colon glyph (~5pt wide at 10pt) right edge â‰ˆ 426pt â†’ value starts at 432pt.
// These are the HARD defaults used when no placement is saved.
const PDF_DEFAULTS={valueX:433,numY:705.75,dateY:693.75}; // dateY measured from template: Invoice.Date label baseline

function stampPage(page,font,p,invoiceNumber,dateStr,signerName,signerDate){
 // Use saved valueX; fall back to measured default. NEVER use colonX as the text X.
 const tx=+(p.valueX||p.numX||PDF_DEFAULTS.valueX);
 const numY=+(p.numY||PDF_DEFAULTS.numY);
 const dateY=+(p.dateY||PDF_DEFAULTS.dateY);
 // Single drawText per value â€” no rectangles, no backgrounds.
 page.drawText(invoiceNumber,{x:tx,y:numY,size:10,font,color:rgb(0,0,0)});
 page.drawText(dateStr,{x:tx,y:dateY,size:10,font,color:rgb(0,0,0)});
 if(signerName){
  const d=signerDate?new Date(signerDate):new Date();
  const pad=n=>String(n).padStart(2,'0');
  const ts=d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())+" +05'30'";
  page.drawText('Chidanand Mudakavi',{x:52.45,y:479,size:8,font,color:rgb(0,0,0)});
  page.drawText('Digitally signed by: Chidanand Mudakavi',{x:52.45,y:467,size:7,font,color:rgb(0,0,0)});
  page.drawText('Date: '+ts,{x:52.45,y:455,size:7,font,color:rgb(0,0,0)});
 }
}

const resizeSig=async data=>{
 if(!sharp)return data; // skip resize if sharp unavailable (Vercel)
 const b64=data.split(',')[1],isPng=/png/.test(data);
 const buf=Buffer.from(b64,'base64');
 const resized=await sharp(buf).resize({width:260,height:90,fit:'inside'})[isPng?'png':'jpeg']({quality:85}).toBuffer();
 return `data:image/${isPng?'png':'jpeg'};base64,`+resized.toString('base64');
};

const upTemplate=multer({storage:multer.memoryStorage(),
 fileFilter:(q,f,cb)=>cb(null,/pdf|image/.test(f.mimetype)),limits:{fileSize:4*1024*1024}});

// Serve template file bytes directly from MongoDB â€” no auth required (loaded in iframe)
r.get('/sales-entry/template/file',W(async(q,s)=>{
 const cId=q.user?.companyId||(jwt.decode((q.headers.authorization||'').replace('Bearer ',''))||{}).companyId;
 const t=await SalesTemplate.findOne(cId?{companyId:cId}:{});
 if(!t)return s.status(404).json({error:'No template'});
 if(t.fileData){
  const buf=Buffer.isBuffer(t.fileData)?t.fileData:Buffer.from(t.fileData);
  s.setHeader('Content-Type','application/pdf');
  s.setHeader('Content-Disposition','inline; filename="template.pdf"');
  s.setHeader('Content-Length',buf.length);
  return s.end(buf);
 }
 const fp=path.join(uploadsDir,t.file);
 if(fs.existsSync(fp)){s.setHeader('Content-Type','application/pdf');s.setHeader('Content-Disposition','inline; filename="template.pdf"');return s.sendFile(fp);}
 s.status(404).json({error:'Template file not found; please re-upload'})}));

// Upload / replace template
r.post('/sales-entry/template',auth('admin','accountant'),upTemplate.single('file'),W(async(q,s)=>{
 if(!q.file)throw new Error('File required');
 const existing=await SalesTemplate.findOne({companyId:cid(q)});
 const counter=existing?.counter||0,year=existing?.year||new Date().getFullYear();
 const fileData=q.file.buffer;
 const filename='tpl-'+Date.now()+'-'+q.file.originalname.replace(/\s+/g,'_');
 await fsp.writeFile(path.join(uploadsDir,filename),fileData).catch(()=>{});
 await SalesTemplate.deleteMany({companyId:cid(q)});
 const t=await SalesTemplate.create({file:filename,fileData,mimeType:q.file.mimetype,prefix:q.body.prefix||'INV',counter,year,companyId:cid(q)});
 s.json({id:t._id,file:'/uploads/'+t.file,mimeType:t.mimeType,counter:t.counter,prefix:t.prefix,year:t.year,placement:t.placement})}));

// Save placement coordinates
r.put('/sales-entry/template/placement',auth('admin','accountant'),W(async(q,s)=>{
 const t=await SalesTemplate.findOne({companyId:cid(q)});if(!t)throw new Error('No template');
 const p=q.body;
 const placement={labelX:+p.labelX||307,colonX:+p.colonX||420.95,valueX:+p.valueX||432,numX:+p.valueX||432,numY:+p.numY||705.75,dateX:+p.valueX||432,dateY:p.dateY!=null&&+p.dateY!==0?+p.dateY:693.75,rowHeight:+p.rowHeight||12,sigX:+p.sigX||52,sigY:+p.sigY||443,sigW:+p.sigW||200,sigH:+p.sigH||30};
 await SalesTemplate.findByIdAndUpdate(t._id,{placement});
 s.json({ok:1,placement})}));



// Get current template info
r.get('/sales-entry/template',auth(),W(async(q,s)=>{
 const t=await SalesTemplate.findOne({companyId:cid(q)});
 if(!t)return s.json(null);
 s.json({id:t._id,file:'/uploads/'+t.file,mimeType:t.mimeType,counter:t.counter,prefix:t.prefix,year:t.year,placement:t.placement,hasData:!!t.fileData})}));

// Generate invoice from template â€” uses saved placement coords, year-aware serial
r.post('/sales-entry/generate',auth('admin','accountant','staff'),W(async(q,s)=>{
 const t=await SalesTemplate.findOne({companyId:cid(q)}).select('+fileData');if(!t)throw new Error('No template uploaded yet');
 const thisYear=new Date().getFullYear();
 if(t.year!==thisYear)await SalesTemplate.findByIdAndUpdate(t._id,{$set:{counter:0,year:thisYear}});
 const updated=await SalesTemplate.findByIdAndUpdate(t._id,{$inc:{counter:1}},{new:true});
 const invoiceNumber=`${updated.prefix}/${updated.year}-${String(updated.counter).padStart(4,'0')}`;
 const invoiceDate=new Date();
 const d=invoiceDate,dd=String(d.getDate()).padStart(2,'0'),mm=String(d.getMonth()+1).padStart(2,'0'),yyyy=d.getFullYear();
 const dateStr=`${dd}/${mm}/${yyyy}`;
 const p=updated.placement||{};
 const tplPath=path.join(uploadsDir,t.file);
 const isPdf=/pdf/.test(t.mimeType);
 let outFilename,outBytes;
 if(isPdf){
  let pdfBytes;
  if(t.fileData){
   pdfBytes=Buffer.isBuffer(t.fileData)?t.fileData:Buffer.from(t.fileData);
  }else if(fs.existsSync(tplPath)){
   pdfBytes=await fsp.readFile(tplPath);
  }else{
   throw new Error('Template file not found; please re-upload the template');
  }
  const pdfDoc=await PDFDocument.load(pdfBytes,{updateMetadata:false});
  const font=await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sn1=q.user?.name||''; const sd1=new Date(); for(const page of pdfDoc.getPages())stampPage(page,font,p,invoiceNumber,dateStr,sn1,sd1);
  const genBytes=await pdfDoc.save({useObjectStreams:false});
  outFilename='gen-'+invoiceNumber.replace(/[^a-zA-Z0-9]/g,'-')+'.pdf';
  await fsp.writeFile(path.join(uploadsDir,outFilename),genBytes).catch(()=>{});
  const gi=await GeneratedInvoice.create({templateId:t._id,invoiceNumber,invoiceDate,file:outFilename,fileData:Buffer.from(genBytes),createdBy:q.user.id,companyId:cid(q)});
  await log(q,'salesentry.generate',invoiceNumber);
  return s.json({id:gi._id,invoiceNumber,invoiceDate,file:'/uploads/'+outFilename,isPdf});
 }else{
  outFilename=t.file;
 }
 const gi=await GeneratedInvoice.create({templateId:t._id,invoiceNumber,invoiceDate,file:outFilename,createdBy:q.user.id,companyId:cid(q)});
 await log(q,'salesentry.generate',invoiceNumber);
 s.json({id:gi._id,invoiceNumber,invoiceDate,file:'/uploads/'+outFilename,isPdf});
}));

// Serve generated invoice file by ID from MongoDB
r.get('/sales-entry/generated',auth(),W(async(q,s)=>{
 const list=await GeneratedInvoice.find({companyId:cid(q)}).sort('-invoiceDate').limit(200).populate('createdBy','name');
 s.json(list);
}));
r.get('/sales-entry/invoice-file/:id',W(async(q,s)=>{
 const gi=await GeneratedInvoice.findById(q.params.id);
 if(!gi)return s.status(404).json({error:'Not found'});
 const disp=(q.query.dl?'attachment':'inline')+'; filename="'+gi.file+'"';
 if(gi.fileData){
  const buf=Buffer.isBuffer(gi.fileData)?gi.fileData:Buffer.from(gi.fileData);
  s.setHeader('Content-Type','application/pdf');
  s.setHeader('Content-Disposition',disp);
  s.setHeader('Content-Length',buf.length);
  return s.end(buf);
 }
 const fp=path.join(uploadsDir,gi.file);
 if(fs.existsSync(fp)){s.setHeader('Content-Disposition',disp);return s.sendFile(fp);}
 s.status(404).json({error:'File not found; please regenerate'})}));


// Bulk generate: one invoice per page of uploaded PDF
const upBulk=multer({storage:multer.memoryStorage(),
 fileFilter:(q,f,cb)=>cb(null,f.mimetype==='application/pdf'),limits:{fileSize:4*1024*1024}});

r.post('/sales-entry/generate-bulk',auth('admin','accountant','staff'),upBulk.single('file'),W(async(q,s)=>{
 if(!q.file)throw new Error('PDF required');
 const t=await SalesTemplate.findOne({companyId:cid(q)}).select('+fileData');if(!t)throw new Error('No template uploaded yet');
 const srcBytes=q.file.buffer;
 const srcDoc=await PDFDocument.load(srcBytes,{updateMetadata:false});
 const pageCount=srcDoc.getPageCount();
 if(pageCount<1)throw new Error('Empty PDF');
 const thisYear=new Date().getFullYear();
 // If year rolled over, reset counter to 0 first so $inc starts fresh
 if(t.year!==thisYear)await SalesTemplate.findByIdAndUpdate(t._id,{$set:{counter:0,year:thisYear}});
 // Atomically reserve pageCount sequential numbers
 const updated=await SalesTemplate.findByIdAndUpdate(
  t._id,
  {$inc:{counter:pageCount}},
  {new:true}
 );
 const startCounter=updated.counter-pageCount+1;
 const p=updated.placement||{};
 const invoiceDate=new Date();
 const d=invoiceDate;
 const dateStr=String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
 const results=[];
 for(let i=0;i<pageCount;i++){
  const counter=startCounter+i;
  const invoiceNumber=`${updated.prefix}/${updated.year}-${String(counter).padStart(4,'0')}`;
  // Create a new single-page PDF from the source page
  const outDoc=await PDFDocument.create();
  const [copiedPage]=await outDoc.copyPages(srcDoc,[i]);
  outDoc.addPage(copiedPage);
  const page=outDoc.getPages()[0];
  const font=await outDoc.embedFont(StandardFonts.Helvetica);
  const sn2=q.user?.name||''; const sd2=new Date(); stampPage(page,font,p,invoiceNumber,dateStr,sn2,sd2);
  const outBytes=await outDoc.save({useObjectStreams:false});
  const outFilename='gen-'+invoiceNumber.replace(/[^a-zA-Z0-9]/g,'-')+'.pdf';
  await fsp.writeFile(path.join(uploadsDir,outFilename),outBytes).catch(()=>{});
  const gi=await GeneratedInvoice.create({templateId:t._id,invoiceNumber,invoiceDate,file:outFilename,fileData:Buffer.from(outBytes),createdBy:q.user.id,companyId:cid(q)});
  await log(q,'salesentry.generate',invoiceNumber);
  results.push({id:gi._id,invoiceNumber,invoiceDate,file:'/uploads/'+outFilename});
 }
 s.json(results);
}));

// ---- reimbursement bills
r.get('/reimbursement-bills',auth(),W(async(q,s)=>s.json(await ReimbursementBill.find({companyId:cid(q)}).sort('-createdAt').limit(200))));
r.get('/reimbursement-bills/:id',auth(),W(async(q,s)=>s.json(await ReimbursementBill.findOne({_id:q.params.id,companyId:cid(q)}))));
r.post('/reimbursement-bills',auth('admin','accountant','staff'),W(async(q,s)=>{
 const b=q.body;
 const yr=new Date().getFullYear();
 const last=await ReimbursementBill.findOne({billNumber:{$regex:`^RB/${yr}-`},companyId:cid(q)}).sort('-billNumber');
 let seq=1;
 if(last){const m=last.billNumber.match(/(\d+)$/);if(m)seq=+m[1]+1;}
 const billNumber=`RB/${yr}-${String(seq).padStart(4,'0')}`;
 const bill=await ReimbursementBill.create({...b,billNumber,billDate:b.billDate||new Date(),createdBy:q.user.id,companyId:cid(q)});
 await log(q,'reimbursement.create',billNumber);
 s.json(bill)}));
r.put('/reimbursement-bills/:id',auth('admin','accountant','staff'),W(async(q,s)=>{
 const bill=await ReimbursementBill.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},q.body,{new:true});
 s.json(bill)}));
r.delete('/reimbursement-bills/:id',auth('admin'),W(async(q,s)=>{
 await ReimbursementBill.findOneAndDelete({_id:q.params.id,companyId:cid(q)});s.json({ok:1})}));
r.post('/reimbursement-bills/:id/sign',auth('admin','accountant'),W(async(q,s)=>{
 const u=await User.findById(q.user.id);
 const bill=await ReimbursementBill.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},{signedBy:u.name,signedAt:new Date(),status:'generated'},{new:true});
 await log(q,'reimbursement.sign',bill.billNumber);s.json(bill)}));

// ---- payment vouchers
const upUpi=multer({storage:multer.diskStorage({destination:uploadsDir,filename:(q,f,cb)=>cb(null,Date.now()+'-'+f.originalname.replace(/\s+/g,'_'))}),fileFilter:(q,f,cb)=>cb(null,/image/.test(f.mimetype))});
r.get('/payment-vouchers',auth(),W(async(q,s)=>{
 const f={companyId:cid(q)};
 if(q.query.paymentType)f.paymentType=q.query.paymentType;
 if(q.query.from||q.query.to){f.date={};if(q.query.from)f.date.$gte=new Date(q.query.from);if(q.query.to)f.date.$lte=new Date(q.query.to)}
 s.json(await PaymentVoucher.find(f).sort('-date').limit(500));
}));
r.get('/payment-vouchers/:id',auth(),W(async(q,s)=>s.json(await PaymentVoucher.findOne({_id:q.params.id,companyId:cid(q)}))));
r.post('/payment-vouchers',auth('admin','accountant','staff'),upUpi.single('screenshot'),W(async(q,s)=>{
 const yr=new Date().getFullYear();
 const last=await PaymentVoucher.findOne({voucherNo:{$regex:`^PV/${yr}-`},companyId:cid(q)}).sort('-voucherNo');
 let seq=1;if(last){const m=last.voucherNo.match(/(\d+)$/);if(m)seq=+m[1]+1;}
 const voucherNo=`PV/${yr}-${String(seq).padStart(4,'0')}`;
 const b=q.body;
 let upiData={};
 try{upiData=JSON.parse(b.upi||'{}')}catch{}
 if(q.file)upiData.screenshot='/uploads/'+q.file.filename;
 const doc=await PaymentVoucher.create({voucherNo,date:b.date,paidTo:b.paidTo,debitAccount:b.debitAccount,towards:b.towards,
  amount:+b.amount,amountInWords:b.amountInWords,paymentType:b.paymentType,notes:b.notes,
  cash:JSON.parse(b.cash||'{}'),bank:JSON.parse(b.bank||'{}'),upi:upiData,other:JSON.parse(b.other||'{}'),
  receiverPhone:b.receiverPhone||'',receiverSignature:b.receiverSignature||'',createdBy:q.user.id,companyId:cid(q)});
 await log(q,'paymentvoucher.create',voucherNo);
 s.json(doc);
}));
r.put('/payment-vouchers/:id',auth('admin','accountant','staff'),upUpi.single('screenshot'),W(async(q,s)=>{
 const b=q.body;
 let upiData={};
 try{upiData=JSON.parse(b.upi||'{}')}catch{}
 if(q.file)upiData.screenshot='/uploads/'+q.file.filename;
 const doc=await PaymentVoucher.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},{date:b.date,paidTo:b.paidTo,debitAccount:b.debitAccount,towards:b.towards,
  amount:+b.amount,amountInWords:b.amountInWords,paymentType:b.paymentType,notes:b.notes,
  cash:JSON.parse(b.cash||'{}'),bank:JSON.parse(b.bank||'{}'),upi:upiData,other:JSON.parse(b.other||'{}'),
  receiverPhone:b.receiverPhone||'',receiverSignature:b.receiverSignature||''},{new:true});
 s.json(doc);
}));
r.delete('/payment-vouchers/:id',auth('admin'),W(async(q,s)=>{await PaymentVoucher.findOneAndDelete({_id:q.params.id,companyId:cid(q)});s.json({ok:1})}));

// ---- Company Tax Config
r.get('/tax/company-configs',auth(),W(async(q,s)=>s.json(await CompanyTaxConfig.find({companyId:cid(q)}).sort('companyName'))));
r.get('/tax/company-configs/:id',auth(),W(async(q,s)=>s.json(await CompanyTaxConfig.findOne({_id:q.params.id,companyId:cid(q)}))));
r.post('/tax/company-configs',auth('admin','accountant'),W(async(q,s)=>{
 const b=q.body;let tdsEntries=[];
 try{tdsEntries=JSON.parse(b.tdsEntries||'[]')}catch{}
 s.json(await CompanyTaxConfig.create({...b,tdsEntries,companyId:cid(q)}));
}));
r.put('/tax/company-configs/:id',auth('admin','accountant'),W(async(q,s)=>{
 const b=q.body;let tdsEntries=[];
 try{tdsEntries=JSON.parse(b.tdsEntries||'[]')}catch{tdsEntries=b.tdsEntries||[]}
 s.json(await CompanyTaxConfig.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},{...b,tdsEntries},{new:true}));
}));
r.delete('/tax/company-configs/:id',auth('admin'),W(async(q,s)=>{await CompanyTaxConfig.findOneAndDelete({_id:q.params.id,companyId:cid(q)});s.json({ok:1})}));

// ---- Tax Management: GST Received / Payable, TDS Collection / Deduction
const upTax=multer({storage:multer.diskStorage({destination:uploadsDir,filename:(q,f,cb)=>cb(null,'tax-'+Date.now()+'-'+f.originalname.replace(/\s+/g,'_'))}),
 fileFilter:(q,f,cb)=>cb(null,/pdf|image|spreadsheet|excel|officedocument/.test(f.mimetype)||/xlsx|xls/.test(f.originalname))});

function taxRoutes(prefix,Model,dupFields){
 r.get('/tax/'+prefix,auth(),W(async(q,s)=>{
  const f={companyId:await cidFilter(q)};
  if(q.query.paymentStatus)f.paymentStatus=q.query.paymentStatus;
  if(q.query.tdsStatus)f.tdsStatus=q.query.tdsStatus;
  if(q.query.from||q.query.to){f.invoiceDate={};if(q.query.from)f.invoiceDate.$gte=new Date(q.query.from);if(q.query.to)f.invoiceDate.$lte=new Date(q.query.to)}
  if(q.query.search){const re=new RegExp(q.query.search,'i');f.$or=[{invoiceNumber:re},{customerName:re},{supplierName:re},{gstin:re},{supplierGstin:re},{pan:re}]}
  s.json(await Model.find(f).sort('-invoiceDate').limit(500));
 }));
 r.get('/tax/'+prefix+'/summary',auth(),W(async(q,s)=>{
  const all=await Model.find({companyId:await cidFilter(q)}).lean();
  const sum=(arr,k)=>arr.reduce((t,x)=>t+(x[k]||0),0);
  const pending=all.filter(x=>x.paymentStatus==='pending'||x.tdsStatus==='pending');
  const done=all.filter(x=>x.paymentStatus!=='pending'&&x.tdsStatus!=='pending');
  s.json({total:all.length,totalGst:sum(all,'totalGst'),totalTds:sum(all,'tdsAmount'),
   pendingGst:sum(pending,'totalGst'),pendingTds:sum(pending,'tdsAmount'),
   receivedGst:sum(done,'totalGst'),collectedTds:sum(done,'tdsAmount'),
   totalTaxable:sum(all,'taxableAmount'),totalInvoice:sum(all,'invoiceTotal')});
 }));
 r.post('/tax/'+prefix,auth('admin','accountant','staff'),upTax.single('file'),W(async(q,s)=>{
  const b=q.body;
  const dup={companyId:cid(q)};
  dupFields.forEach(f=>{if(b[f])dup[f]=b[f]});
  if(Object.keys(dup).length>1&&await Model.exists(dup))return s.status(409).json({error:'Duplicate invoice (same number/GSTIN/PAN/date)'});
  const doc=await Model.create({...b,file:q.file?'/uploads/'+q.file.filename:undefined,createdBy:q.user.id,companyId:cid(q)});
  s.json(doc);
 }));
 r.put('/tax/'+prefix+'/:id',auth('admin','accountant','staff'),upTax.single('file'),W(async(q,s)=>{
  const upd={...q.body};if(q.file)upd.file='/uploads/'+q.file.filename;
  s.json(await Model.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},upd,{new:true}));
 }));
 r.delete('/tax/'+prefix+'/:id',auth('admin'),W(async(q,s)=>{
  await Model.findOneAndDelete({_id:q.params.id,companyId:cid(q)});s.json({ok:1});
 }));
}

taxRoutes('gst-received',GstReceived,['invoiceNumber','gstin']);
taxRoutes('gst-payable',GstPayable,['invoiceNumber','supplierGstin']);
taxRoutes('tds-collection',TdsCollection,['invoiceNumber','pan']);
taxRoutes('tds-deduction',TdsDeduction,['invoiceNumber','pan']);

// ---- sales PO
r.get('/sales-po',auth(),W(async(q,s)=>s.json(await SalesPO.find({companyId:cid(q)}).sort('-createdAt').limit(200))));
r.post('/sales-po',auth('admin','accountant','staff'),W(async(q,s)=>{
 const b=q.body;let items=b.items;try{if(typeof items==='string')items=JSON.parse(items)}catch{items=[];}
 const doc=await SalesPO.create({...b,items,grandTotal:+b.grandTotal||0,createdBy:q.user.id,companyId:cid(q)});
 s.json(doc);
}));
r.put('/sales-po/:id',auth('admin','accountant','staff'),W(async(q,s)=>{
 const b=q.body;let items=b.items;try{if(typeof items==='string')items=JSON.parse(items)}catch{items=b.items||[];}
 s.json(await SalesPO.findOneAndUpdate({_id:q.params.id,companyId:cid(q)},{...b,items,grandTotal:+b.grandTotal||0},{new:true}));
}));
r.delete('/sales-po/:id',auth('admin'),W(async(q,s)=>{await SalesPO.findOneAndDelete({_id:q.params.id,companyId:cid(q)});s.json({ok:1})}));

r.post('/sales-invoices',auth('admin','accountant','staff'),W(async(q,s)=>{
 const b=q.body;
 let items=b.items;try{if(typeof items==='string')items=JSON.parse(items)}catch{items=[];}
 const grandTotal=+b.grandTotal||0;
 const doc=await SalesInvoice.create({...b,items,grandTotal,createdBy:q.user.id,companyId:cid(q)});
 s.json({id:doc._id});
}));
r.get('/sales-invoices',auth(),W(async(q,s)=>s.json(await SalesInvoice.find({companyId:cid(q)}).sort('-createdAt').limit(200))));

module.exports=r;
