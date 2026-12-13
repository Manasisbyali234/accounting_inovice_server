// Central accounting engine: every transaction goes through post() -> balanced double entry.
const {Entry,Account}=require('./models');
const cache={};
// acc() is now company-scoped: cache key = companyId+name
exports.acc=async(n,companyId)=>{
 const key=String(companyId)+':'+n;
 if(cache[key])return cache[key];
 const type=n.includes('Payable')?'liability':'asset';
 const group=n.includes('Payable')||n.includes('Output')||n.includes('Input')||n.includes('TDS')?'tax':'other';
 const doc=await Account.findOneAndUpdate({name:n,companyId},{$setOnInsert:{name:n,companyId,type,group}},{upsert:true,new:true});
 cache[key]=doc._id;
 return doc._id;
};
exports.post=async({date,voucherType,ref,narration,lines,file,user,companyId})=>{
 lines=lines.filter(l=>(l.debit||0)||(l.credit||0));
 const d=lines.reduce((s,l)=>s+(l.debit||0),0),c=lines.reduce((s,l)=>s+(l.credit||0),0);
 if(!lines.length||Math.round((d-c)*100)!==0) throw new Error('Unbalanced entry');
 const count=await Entry.countDocuments({voucherType,companyId});
 return Entry.create({date:date||new Date(),voucherType,voucherNo:voucherType.slice(0,3).toUpperCase()+'-'+(count+1),ref,narration,lines,file,createdBy:user,companyId});
};
// balances per account within period (and optional party), scoped to companyId
exports.balances=async({from,to,party,companyId}={})=>{
 const match={companyId:new (require('mongoose').Types.ObjectId)(companyId)};
 if(from||to){match.date={};if(from)match.date.$gte=new Date(from);if(to)match.date.$lte=new Date(to)}
 const r=await Entry.aggregate([{$match:match},{$unwind:'$lines'},...(party?[{$match:{'lines.party':new (require('mongoose').Types.ObjectId)(party)}}]:[]),
  {$group:{_id:'$lines.account',debit:{$sum:'$lines.debit'},credit:{$sum:'$lines.credit'}}}]);
 const accs=await Account.find({companyId}).lean();const map={};r.forEach(x=>map[x._id]=x);
 return accs.map(a=>({...a,debit:map[a._id]?.debit||0,credit:map[a._id]?.credit||0}));
};
