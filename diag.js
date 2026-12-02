const {PDFDocument,PDFName}=require('pdf-lib');
const fs=require('fs'),zlib=require('zlib');
(async()=>{
  const bytes=fs.readFileSync('uploads/tpl-1796209069950-ZHL_Nov_26_DN.pdf');
  const doc=await PDFDocument.load(bytes,{ignoreEncryption:true});
  for(let pi=0;pi<doc.getPageCount();pi++){
    const page=doc.getPages()[pi];
    const contentsRef=page.node.get(PDFName.of('Contents'));
    const stream=doc.context.lookup(contentsRef);
    const raw=stream.contents;
    let decoded;
    try{decoded=zlib.inflateSync(raw);}catch{decoded=raw;}
    const str=decoded.toString('latin1');
    console.log('=== Page',pi,'content length:',str.length);
    // Find Tm (text matrix): a b c d e f Tm  -- e=x, f=y
    const tms=[...str.matchAll(/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+Tm/g)];
    const lowTm=tms.filter(m=>+m[6]<200);
    console.log('Low-Y Tm (y<200):',lowTm.map(m=>'y='+m[6]+' x='+m[5]).join(' | '));
    // Also show all Tm y values to understand layout
    console.log('All Tm y values:',tms.map(m=>+m[6]).sort((a,b)=>a-b).join(', '));
    // Decode hex strings near low-y positions
    lowTm.forEach(m=>{
      const pos=m.index;
      const after=str.substring(pos,pos+200);
      const hex=after.match(/<([0-9A-Fa-f]+)>/g);
      if(hex) hex.forEach(h=>{
        const txt=Buffer.from(h.slice(1,-1),'hex').toString('utf8');
        console.log('  y='+m[6]+' text:',txt);
      });
    });
  }
})();
