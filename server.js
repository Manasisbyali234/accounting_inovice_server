require('dotenv').config();
const express=require('express'),mongoose=require('mongoose'),cors=require('cors'),path=require('path'),fs=require('fs');
const {seed}=require('./seed');
const app=express();app.use(cors(),express.json({limit:'10mb'}));
app.use('/uploads',express.static(path.join(__dirname,'uploads')));
app.use('/api',require('./routes'));
app.use((e,req,res,next)=>res.status(e.status||400).json({error:e.message||'Server error'}));

async function seedSignature(){
 const sigPath=path.join(__dirname,'..','client','public','signature.jpg');
 if(!fs.existsSync(sigPath))return;
 const {User}=require('./models');
 const sharp=require('sharp');
 const resized=await sharp(sigPath).resize({width:260,height:90,fit:'inside'}).jpeg({quality:85}).toBuffer();
 const data='data:image/jpeg;base64,'+resized.toString('base64');
 await User.updateMany({},{signature:data});
}

mongoose.connect(process.env.MONGO_URI||'mongodb://127.0.0.1:27017/accounting')
 .then(async()=>{await seed();await seedSignature();app.listen(process.env.PORT||5000,()=>console.log('API running'))});
