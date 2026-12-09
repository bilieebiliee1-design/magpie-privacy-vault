'use strict';
// Verify a *different* archive so accidental replacement, exposure or
// persistence cannot pass merely because both archives have identical data.
const assert=require('node:assert/strict'), path=require('node:path');
const {withStock}=require('./stock-host.cjs');
(async()=>{
 const result=await withStock(path.resolve(process.argv[2]||path.join(__dirname,'..')),async({frame:f,page})=>{
   const currentPass='fictional active passphrase', backupPass='different backup-only phrase';
   const hiddenLabel='Synthetic external entry', secret='external-demo-archive@example.invalid';
   const original=await f.evaluate(async ({p,label,value})=>{
     const vault=await VaultCrypto.create(p);vault.add({label,kind:'contact',value});
     const trash=vault.add({label:'Fixture in trash',kind:'note',value:'fictional trash value'});
     vault.trash(trash);const cipher=await vault.export();vault.lock();return cipher;
   },{p:backupPass,label:hiddenLabel,value:secret});
   const l=id=>f.locator('#'+id), opts=()=>f.evaluate(()=>magpie.options.get());
   let writes=0;
   page.on('request',r=>{if(new URL(r.url()).pathname!=='/api/plugin-pages/options')return;try{if(JSON.parse(r.postData()||'{}').options!=null)writes++;}catch{}});
   await l('new-pass').fill(currentPass);await l('confirm-pass').fill(currentPass);await l('confirm-pass').press('Enter');
   await l('workspace').waitFor();await l('save').click();await f.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Encrypted snapshot saved'));
   const initial=await opts(),initialWrites=writes;const expected=JSON.parse(original);
   // Change only an authenticated ciphertext byte in our synthetic file.
   expected.ct=(expected.ct[0]==='A'?'B':'A')+expected.ct.slice(1);
   const invalid=JSON.stringify(expected);
   async function verify(cipher,p,ok,file=false){
     await l('verify-open').click();await l('verify-dialog').waitFor();
     if(file)await l('verify-file').setInputFiles({name:'sample.vault',mimeType:'text/plain',buffer:Buffer.from(cipher)});
     else await l('verify-text').fill(cipher);
     await l('verify-pass').fill(p);await l('verify-submit').click();
     if(ok) await f.waitForFunction(()=>document.querySelector('#verify-result').textContent.includes('1 active, 1 in trash'));
     else await l('verify-dialog').locator('.dialog-feedback').getByText(/wrong passphrase|damaged/i).waitFor();
     assert.equal(await l('verify-pass').inputValue(),'');
     assert.ok(!(await f.locator('body').textContent()).includes(secret));
     assert.ok(!(await f.locator('body').textContent()).includes(hiddenLabel));
     if(!ok)assert.ok(!(await l('verify-result').textContent()).includes('Backup decrypts'));
     await l('verify-pass').press('Escape');await l('verify-dialog').waitFor({state:'hidden'});
     assert.equal(await l('verify-text').inputValue(),'');
     assert.equal(await f.locator('#rows [data-action=select]').count(),0);
     assert.deepEqual(await opts(),initial,'Verifying another archive must never replace or merge the saved one');
     assert.equal(writes,initialWrites);
   }
   await verify(original,currentPass,false);
   await verify(invalid,backupPass,false);
   await verify(original,backupPass,true);
   await verify(original,backupPass,true,true);
 });
 console.log(JSON.stringify({...result,checks:['wrong pass and tamper rejected','text and file decrypt to aggregate counts only','open workspace and saved archive unchanged']}));
})().catch(e=>{console.error(e);process.exitCode=1;});
