'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const {withStock}=require('./stock-host.cjs');
(async()=>{
const report={};
const meta=await withStock(path.resolve(process.argv[2] || path.join(__dirname,'..')), async({frame,page})=>{
 Object.assign(report,await frame.evaluate(async()=>{
  const canUseLocalStorage=(()=>{try{return !!localStorage}catch{return false}})();
  const cap={opaqueOrigin:self.origin==='null',secureContext:isSecureContext,webCrypto:!!globalThis.crypto?.subtle,canUseLocalStorage};
  if(cap.webCrypto) {
    const arr=new Uint8Array(2),iv=crypto.getRandomValues(new Uint8Array(12)),
      k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),
      enc=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,arr),plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},k,enc);
    cap.aesGcmRoundTrip=new Uint8Array(plain).length===2;
  }
  return cap;
 }));
 assert.equal(report.opaqueOrigin,true);assert.equal(report.canUseLocalStorage,false);
 // Use the same native file control primitive as a package page. Only a
 // synthetic file provided by this test can be seen through the control.
 const file=await frame.evaluateHandle(()=>{const input=document.createElement('input');input.type='file';document.body.appendChild(input);return input});
 await file.asElement().setInputFiles({name:'fictional.txt',mimeType:'text/plain',buffer:Buffer.from('synthetic ciphertext fixture')});
 report.explicitFileImport=(await file.evaluate(async e=>(await e.files[0].text())==='synthetic ciphertext fixture'));
 assert.equal(report.explicitFileImport,true);
 const msg=[],downloads=[];page.on('console',m=>msg.push(m.text()));page.on('download',d=>downloads.push(d.suggestedFilename()));
 const a=await frame.evaluateHandle(()=>{const a=document.createElement('a');a.download='synthetic-test.txt';a.href=URL.createObjectURL(new Blob(['not user data']));a.textContent='Synthetic download';document.body.appendChild(a);return a});
 await a.asElement().click();await new Promise(r=>setTimeout(r,400));
 report.iframeDownload=downloads.length>0;report.downloadPolicyMessage=msg.find(m=>/download.*(disallow|sandbox)/i.test(m))?true:false;
 assert.equal(report.iframeDownload,false);
 assert.equal(report.aesGcmRoundTrip,true,'Encryption unsupported by this host/browser; do not use a cleartext fallback');
});
console.log(JSON.stringify({...meta,...report}));
})().catch(e=>{console.error(e);process.exitCode=1});
