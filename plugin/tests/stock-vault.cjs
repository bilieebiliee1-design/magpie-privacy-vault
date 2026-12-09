'use strict';
// Acceptance through the installed Page, including native button and Enter
// interactions. Never dispatch "submit": the stock sandbox lacks allow-forms.
const path=require('node:path'), fs=require('node:fs/promises'), assert=require('node:assert/strict');
const {withStock}=require('./stock-host.cjs');
const output=[];
(async()=>{
const meta=await withStock(path.resolve(process.argv[2]||path.join(__dirname,'..')),async({frame,page,restart,home})=>{
 let f=frame; const l=id=>f.locator('#'+id);
 const pass='fictional-vault-test-882', wrong='wrong-test-pass-example';
 const label='Fixture card 457', val='example.invalid private test value / 493',tag='test-only-491';
 const row=()=>f.locator('#rows [data-action=select]').filter({hasText:label});
 const act=a=>f.locator('#detail [data-action="'+a+'"]');
 const visible=async(id,yes=true)=>l(id).waitFor({state:yes?'visible':'hidden'});
 const textHas=async(id,s)=>f.waitForFunction(({id,s})=>document.getElementById(id)?.textContent.includes(s),{id,s},{timeout:12000});
 async function disclose(field) {
   const locator=l(field);if(await locator.isVisible())return;
   const ancestors=await locator.evaluate(e=>{let a=[];for(let n=e.parentElement;n;n=n.parentElement)if(n.matches('details:not([open])'))a.push(n.id);return a.reverse()});
   for(const id of ancestors) {
     if(id) await l(id).locator('summary').first().click();else throw Error('Cannot open unnamed details');
   }
 }
 async function submit(id) {
   const button=l(id).locator('button[type=submit],input[type=submit]').first();
   assert.ok(await button.count(),'Missing visible user submit button for '+id);
   // Wait for a new completion, not the previous identical validation error.
   await f.evaluate(()=>{const n=document.getElementById('notice');n.dataset.qaPending='yes';const m=new MutationObserver(()=>{delete n.dataset.qaPending;m.disconnect()});m.observe(n,{childList:true,characterData:true,subtree:true})});
   await button.click();await f.waitForFunction(()=>!document.getElementById('notice').dataset.qaPending);
 }
 async function select(){await row().first().click()}
 async function show(openPass,ok=true){
   await act('reveal').click();await l('reveal-pass').fill(openPass);await submit('reveal-form');
   if(ok){await visible('secret-output');assert.equal(await l('secret-output').textContent(),val)}
   else{await textHas('notice','Wrong passphrase or damaged encrypted copy');assert.notEqual(await l('secret-output').textContent(),val)}
   await l('reveal-pass').press('Escape');await visible('reveal-dialog',false);
   assert.equal(await l('secret-output').textContent(),'');
 }
 async function noValues(){
   const b=await f.locator('body').innerText();assert.ok(!b.includes(val));
   assert.ok(!await f.locator('input,textarea').evaluateAll((es,v)=>es.some(e=>e.value===v),val));
 }
 async function localOpen(p,ok=true){
   await disclose('local-pass');await l('local-pass').fill(p);await submit('local-form');
   if(ok) await visible('workspace');else{await textHas('notice','Wrong passphrase or damaged encrypted copy');await visible('workspace',false)}
 }
 async function importCopy(data,p,method='text',ok=true){
   await disclose('open-pass');if(method==='text')await l('import-text').fill(data);
   else await l('archive-file').setInputFiles({name:'synthetic.magpie.json',mimeType:'application/json',buffer:Buffer.from(data)});
   await l('open-pass').fill(p);await submit('open-form');
   if(ok)await visible('workspace');else{await textHas('notice','Wrong passphrase or damaged encrypted copy');await visible('workspace',false)}
 }
 await disclose('new-pass');await l('new-pass').fill(pass);await l('confirm-pass').fill(pass);
 // A real keyboard action in the sandbox, not a synthetic submit event.
 await l('confirm-pass').press('Enter');await visible('workspace');
 assert.equal(await f.locator('#rows [data-action=select]').count(),0);
 await l('add').click();await visible('editor');await l('entry-label').fill(label);
 await l('entry-kind').selectOption('contact');await l('entry-tags').fill(tag);await l('entry-value').fill(val);
 await submit('edit-form');await visible('editor',false);await row().first().waitFor();
 await noValues();
 await l('query').fill(val);assert.equal(await row().count(),0);
 await l('query').fill(tag);await row().first().waitFor();
 await l('query').fill('');await l('kind-filter').selectOption('note');assert.equal(await row().count(),0);
 await l('kind-filter').selectOption({index:0});await select();await show(wrong,false);await show(pass);
 output.push('add, metadata-only search, kind filter, invalid/valid per-item reveal, Escape conceal');
 await act('edit').click();await visible('editor');assert.equal(await l('entry-value').inputValue(),'');
 await l('entry-tags').fill(tag+', second');await submit('edit-form');await visible('editor',false);
 await select();await act('trash').click();assert.equal(await row().count(),0);
 await l('trash').click();await select();await act('restore').click();await l('active').click();await select();
 await show(pass);await l('save').click();await textHas('notice','Encrypted snapshot saved');
 const opts=await f.evaluate(()=>magpie.options.get()), local=opts.privacyVaultEncryptedV1;assert.ok(local);
 const envelope=JSON.parse(local);for(const x of [label,val,tag,pass])assert.ok(!JSON.stringify(opts).includes(x));
 assert.equal(envelope.cipher,'AES-256-GCM');
 // Inspect only the known options file in the synthetic home we just created.
 const disk=await fs.readFile(path.join(home,'config','magpie','plugins.json'),'utf8');
 const onDisk=JSON.parse(disk).plugins.find(e=>e.options?.privacyVaultEncryptedV1===local);
 assert.ok(onDisk,'The host options file did not contain the exact encrypted snapshot');
 for(const s of [label,val,tag,pass])assert.ok(!disk.includes(s),'Unexpected synthetic secret or metadata in the options file');
 
 await l('export').click();await visible('export-dialog');const copy=await l('export-text').inputValue();
 assert.equal(JSON.parse(copy).format,'magpie-privacy-vault');assert.notEqual(JSON.parse(copy).iv,envelope.iv);
 for(const s of [label,val,tag,pass])assert.ok(!copy.includes(s));
 await l('export-done').click();await visible('export-dialog',false);await f.waitForFunction(()=>document.getElementById('export-text').value==='');
 await l('lock').click();await visible('workspace',false);await noValues();
 assert.equal(await f.locator('#rows').textContent(),'');
 output.push('edit without reveal, trash/restore, encrypted-only host options and portable snapshot, lock scrubs');
 // Restart the actual host and discard the entire iframe JS heap; this exercises
 // persistence in the Magpie profile, not a cached unlocked JS session.
 f=await restart();await localOpen(wrong,false);await localOpen(pass);
 await select();await show(pass);await l('lock').click();await visible('workspace',false);
 const altered=JSON.parse(copy);altered.ct=(altered.ct[0]==='A'?'B':'A')+altered.ct.slice(1);
 await importCopy(JSON.stringify(altered),pass,'text',false);
 await importCopy(copy,wrong,'text',false);await importCopy(copy,pass);await select();await show(pass);
 // A portable archive, even an unmodified one, has not been saved in this
 // profile. Lock now protects it as a volatile draft. To test an independent
 // file import, explicitly discard that draft; never overwrite it implicitly.
 await l('lock').click();await visible('draft-panel');
 await l('draft-discard').click();await visible('confirm-dialog');
 await l('confirm-yes').click();await visible('draft-panel',false);
 await importCopy(copy,pass,'file');await select();await show(pass);
 output.push('restart unmodified Magpie then unlock, wrong pass/tamper rejected, portable text and explicit file import');
});
console.log(JSON.stringify({...meta,success:output},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
