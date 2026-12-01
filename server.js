require('dotenv').config();
const express=require('express'),mongoose=require('mongoose'),cors=require('cors'),path=require('path'),fs=require('fs');

async function seedSignature(){
 const sigPath=path.join(__dirname,'..','client','public','signature.jpg');
 if(!fs.existsSync(sigPath))return;
 const {User}=require('./models');
 const data='data:image/jpeg;base64,'+fs.readFileSync(sigPath).toString('base64');
 await User.updateMany({},{signature:data});
}

const app=express();
const allowedOrigins=[
  process.env.CLIENT_URL,
  'https://accounting-inovice-client.vercel.app',
  'http://localhost:5173'
].filter(Boolean).map(u=>u.replace(/\/$/,''));
const corsOpts={origin:(o,cb)=>cb(null,!o||allowedOrigins.includes(o)?o:false),credentials:true};
app.use(cors(corsOpts));
app.options('*',cors(corsOpts));
app.use(express.json({limit:'10mb'}));
const uploadsDir=process.env.VERCEL?'/tmp':path.join(__dirname,'uploads');
app.use('/uploads',express.static(uploadsDir));
app.use('/api',require('./routes'));
app.use((e,req,res,next)=>res.status(e.status||400).json({error:e.message||'Server error'}));

let connected=false;
async function connectDB(){
  if(connected)return;
  await mongoose.connect(process.env.MONGO_URI||'mongodb://127.0.0.1:27017/accounting');
  const {seed}=require('./seed');
  await seed();
  await seedSignature();
  connected=true;
}

// Serverless handler (Vercel)
module.exports=async(req,res)=>{
  await connectDB();
  app(req,res);
};

// Local dev fallback
if(require.main===module){
  connectDB().then(()=>app.listen(process.env.PORT||5000,()=>console.log('API running')));
}
