require('dotenv').config();
const express=require('express'),mongoose=require('mongoose'),path=require('path'),fs=require('fs');

const app=express();
const allowedOrigins=[process.env.CLIENT_URL,'https://accounting-inovice-client.vercel.app','http://localhost:5173'].filter(Boolean).map(u=>u.replace(/\/$/,''));
app.use((req,res,next)=>{
  const o=req.headers.origin;
  if(!o||allowedOrigins.includes(o))res.setHeader('Access-Control-Allow-Origin',o||'*');
  res.setHeader('Access-Control-Allow-Credentials','true');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');
  if(req.method==='OPTIONS')return res.sendStatus(204);
  next();
});
app.use(express.json({limit:'10mb'}));
const uploadsDir=process.env.VERCEL?'/tmp':path.join(__dirname,'uploads');
app.use('/uploads',express.static(uploadsDir));
// Fallback: serve from MongoDB when /tmp file is gone (Vercel ephemeral fs)
app.get('/uploads/:file',async(req,res)=>{
  try{
    await connectDB();
    const {GeneratedInvoice,SalesTemplate}=require('./models');
    const gi=await GeneratedInvoice.findOne({file:req.params.file});
    if(gi?.fileData){res.setHeader('Content-Type','application/pdf');return res.send(gi.fileData.buffer||Buffer.from(gi.fileData));}
    const tpl=await SalesTemplate.findOne({file:req.params.file});
    if(tpl?.fileData){res.setHeader('Content-Type',tpl.mimeType||'application/pdf');return res.send(tpl.fileData.buffer||Buffer.from(tpl.fileData));}
    res.status(404).json({error:'File not found'});
  }catch(e){res.status(500).json({error:e.message});}
});
app.use('/api',require('./routes'));
app.use((e,req,res,next)=>res.status(e.status||400).json({error:e.message||'Server error'}));

let connected=false;
async function connectDB(){
  if(connected)return;
  await mongoose.connect(process.env.MONGO_URI||'mongodb://127.0.0.1:27017/accounting');
  const {seed}=require('./seed');
  await seed();
  const sigPath=path.join(__dirname,'..','client','public','signature.jpg');
  if(fs.existsSync(sigPath)){
    const {User}=require('./models');
    const data='data:image/jpeg;base64,'+fs.readFileSync(sigPath).toString('base64');
    await User.updateMany({},{signature:data});
  }
  connected=true;
}

// Serverless handler (Vercel)
module.exports=async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin||'*');
  res.setHeader('Access-Control-Allow-Credentials','true');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');
  if(req.method==='OPTIONS')return res.status(204).end();
  try{await connectDB();}catch(e){
    console.error('DB connect failed:',e.message);
    return res.status(500).json({error:'DB connection failed: '+e.message});
  }
  app(req,res);
};

// Local dev fallback
if(require.main===module){
  connectDB().then(()=>app.listen(process.env.PORT||5000,()=>console.log('API running')));
}
