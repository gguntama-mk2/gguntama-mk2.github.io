(function () {
  "use strict";
  const base = new URL("./", document.currentScript.src);
  const maxPixels=24e6,maxSide=8192;
  let active=false;
  function candidates(text) {
    const s=String(text||"").normalize("NFKC").replace(/[‐‑‒–—−]/g,"-");
    const grouped=[...s.matchAll(/(?:^|[^A-Za-z0-9-])([A-Za-z0-9]{4})[ \t]*-[ \t]*([A-Za-z0-9]{4})[ \t]*-[ \t]*([A-Za-z0-9]{4})(?![A-Za-z0-9-])/g)].map(m=>m[1]+m[2]+m[3]);
    const plain=[...s.matchAll(/(?:^|[^A-Za-z0-9-])([A-Za-z0-9]{12})(?![A-Za-z0-9-])/g)].map(m=>m[1]).filter(x=>/[A-Za-z]/.test(x)&&/[0-9]/.test(x));
    return [...new Set([...grouped,...plain])].filter(x=>!/^([A-Za-z0-9])\1{11}$/i.test(x));
  }
  // Inspect bounded headers before image decoding, including JPEG SOF and WebP variants.
  async function dimensions(file) {
    if(!file||!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size<12||file.size>8*1024*1024)throw Error("OCR_FILE");
    const a=new Uint8Array(await file.slice(0,Math.min(file.size,262144)).arrayBuffer());
    const v=new DataView(a.buffer), ascii=(i,n)=>String.fromCharCode(...a.slice(i,i+n));
    let w=0,h=0;
    if(file.type==="image/png"&&a.length>=33&&a[0]===137&&ascii(1,3)==="PNG"&&a[4]===13&&a[5]===10&&a[6]===26&&a[7]===10&&v.getUint32(8)===13&&ascii(12,4)==="IHDR"){
      w=v.getUint32(16);h=v.getUint32(20);
    }else if(file.type==="image/jpeg"&&a[0]===255&&a[1]===216){
      let i=2;
      while(i+4<=a.length&&a[i]===255){
        while(a[i]===255)i++;
        const marker=a[i++];if(marker===0xda||marker===0xd9||i+2>a.length)break;
        const len=v.getUint16(i);if(len<2||i+len>a.length)break;
        if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&len>=7){h=v.getUint16(i+3);w=v.getUint16(i+5);break;}
        i+=len;
      }
    }else if(file.type==="image/webp"&&a.length>=30&&ascii(0,4)==="RIFF"&&ascii(8,4)==="WEBP"){
      const kind=ascii(12,4);
      if(kind==="VP8X"){if(a[20]&2)throw Error("OCR_ANIMATED");w=1+a[24]+(a[25]<<8)+(a[26]<<16);h=1+a[27]+(a[28]<<8)+(a[29]<<16);}
      else if(kind==="VP8 "&&a[23]===157&&a[24]===1&&a[25]===42){w=v.getUint16(26,true)&16383;h=v.getUint16(28,true)&16383;}
      else if(kind==="VP8L"&&a[20]===47){const bits=v.getUint32(21,true);w=1+(bits&16383);h=1+((bits>>>14)&16383);}
    }
    if(!w||!h)throw Error("OCR_FORMAT");
    if(w<20||h<20||w>maxSide||h>maxSide||w*h>maxPixels)throw Error("OCR_SIZE");
    return [w,h];
  }
  function canvasPart(bitmap,x,y,w,h,outWidth,maxHeight=2048){
    const c=document.createElement("canvas"),scale=Math.min(outWidth/w,maxHeight/h);
    c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
    const ctx=c.getContext("2d",{alpha:false});ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);
    ctx.drawImage(bitmap,x,y,w,h,0,0,c.width,c.height);return c;
  }
  async function png(c){const b=await new Promise((ok,no)=>c.toBlob(x=>x?ok(x):no(Error("OCR_CANVAS")),"image/png"));return new Uint8Array(await b.arrayBuffer());}
  // Pinned Tesseract 6.0.1 worker protocol. Own the Worker handle before initialization,
  // so initialization/network failures and timeouts always terminate the worker.
  function client(){
    const worker=new Worker(new URL("worker.min.js",base)),workerId="PT-OCR";
    let seq=0,pending=null,closed=false;
    function stop(reason){if(closed)return;closed=true;worker.terminate();if(pending){const p=pending;pending=null;p.reject(Error(reason));}}
    worker.onmessage=e=>{
      const m=e.data,p=pending;if(!p||m.workerId!==workerId||m.jobId!==p.id||m.action!==p.action)return;
      if(m.status==="resolve"){pending=null;p.resolve(m.data);}
      else if(m.status==="reject"){pending=null;p.reject(Error("OCR_WORKER"));}
    };
    worker.onerror=()=>stop("OCR_WORKER");
    worker.onmessageerror=()=>stop("OCR_WORKER");
    function call(action,payload){
      if(closed||pending)return Promise.reject(Error("OCR_WORKER"));
      return new Promise((resolve,reject)=>{const id=String(++seq);pending={id,action,resolve,reject};try{worker.postMessage({workerId,jobId:id,action,payload});}catch(_){stop("OCR_WORKER");}});
    }
    return {call,stop};
  }
  async function recognize(file,{signal}={}){
    if(active)throw Error("OCR_BUSY");
    if(signal?.aborted)throw Error("OCR_CANCELLED");
    active=true;
    let bitmap,worker,c,timer,expired=false,abortHandler;
    try{
      const process=async()=>{
        await dimensions(file);if(expired)throw Error("OCR_TIMEOUT");
        bitmap=await createImageBitmap(file);
        if(expired){bitmap.close();bitmap=null;throw Error("OCR_TIMEOUT");}
        if(bitmap.width*bitmap.height>maxPixels||bitmap.width>maxSide||bitmap.height>maxSide)throw Error("OCR_SIZE");
        worker=client();
        await worker.call("load",{options:{lstmOnly:true,corePath:new URL("tesseract-core-lstm.wasm.js",base).href,logging:false}});
        await worker.call("loadLanguage",{langs:"eng",options:{langPath:base.href,cacheMethod:"none",gzip:true,lstmOnly:true}});
        await worker.call("initialize",{langs:"eng",oem:1,config:{}});
        async function run(part,psm){
          c=part;
          try{await worker.call("setParameters",{params:{tessedit_pageseg_mode:String(psm)}});
            const image=await png(c);if(expired)throw Error("OCR_TIMEOUT");
            return await worker.call("recognize",{image,options:{},output:{text:true}});
          }finally{part.width=0;part.height=0;if(c===part)c=null;}
        }
        const w=bitmap.width,h=bitmap.height;
        // Recognize the labeled ID row first on the known 16:9 profile layout.
        // An unlabeled crop never supplies an automatic result.
        if(w/h>=1.70&&w/h<=1.86&&w>=640){
          const d=await run(canvasPart(bitmap,w*.165,h*.268,w*.205,h*.037,1024,256),7);
          const label=String(d.text||"").match(/TEKKEN\s*ID\b/i);
          if(label){const ids=candidates(d.text.slice(label.index+label[0].length));if(ids.length===1)return {ids,confidence:d.confidence,method:"profile-row"};}
        }
        const d=await run(canvasPart(bitmap,0,0,w,h,Math.min(w,2048)),11);
        return {ids:candidates(d.text),confidence:d.confidence,method:"full-image"};
      };
      return await Promise.race([process(),new Promise((_,reject)=>{
        const cancel=(reason)=>{expired=true;worker?.stop(reason);reject(Error(reason));};
        abortHandler=()=>cancel("OCR_CANCELLED");signal?.addEventListener("abort",abortHandler,{once:true});
        if(signal?.aborted)abortHandler();
        timer=setTimeout(()=>cancel("OCR_TIMEOUT"),45000);
      })]);
    }finally{
      clearTimeout(timer);if(abortHandler)signal?.removeEventListener("abort",abortHandler);worker?.stop("OCR_CLOSED");if(bitmap)bitmap.close();if(c){c.width=0;c.height=0;}active=false;
    }
  }
  window.PTTekkenIdOCR=Object.freeze({recognize,candidates});
})();
