'use strict';
// End-to-end with the genuine sandboxed Magpie Page, a real host restart and
// synthetic data only. This reads only the host profile created by withStock.
// The frozen fixture comes from the published 0.2.0 archive, not the engine
// being tested (page/vault-crypto.js SHA-256 b21010d77cda39b0f77a7e4f1350053f49d1ac1d0b84c7e27df04170ec5e4099).
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {withStock}=require('./stock-host.cjs');
(async()=>{
 const legacy=await fs.readFile(path.join(__dirname,'fixtures','stock-casebook-v02.json'),'utf8');
 const pass='old synthetic archive phrase', slot='privacyVaultEncryptedV1';
 const oldLabel='Synthetic 0.2 original', oldValue='legacy-qa-421@example.invalid';
 const customLabel='Imported sample custom 92',customValue='custom synthetic specimen 7';
 const task='Fictional invoice 379', note='Verify return address for sample 379';
 const withOriginal='Fictional callback 246', original='casebook-246@example.invalid', revised='Called sample owner and closed 246';
 const markers=[pass,oldLabel,oldValue,customLabel,customValue,task,note,withOriginal,original,revised];
 const info=await withStock(path.resolve(process.argv[2]||path.join(__dirname,'..')),async({frame,page,home,restart})=>{
   let f=frame,writes=0;const leaks=[];
   const l=id=>f.locator('#'+id), open=id=>l(id).waitFor({state:'visible'}), close=id=>l(id).waitFor({state:'hidden'});
   const action=a=>f.locator('#detail [data-action="'+a+'"]');
   const rows=()=>f.locator('#rows [data-action=select]'), row=label=>rows().filter({hasText:label});
   const options=()=>f.evaluate(()=>magpie.options.get());
   const button=id=>l(id).locator('button[type=submit]');
   page.on('request',r=>{
     const u=new URL(r.url()), body=r.postData()||'';
     if(markers.some(s=>u.href.includes(encodeURIComponent(s))||body.includes(s)))leaks.push(u.pathname);
     if(u.pathname==='/api/plugin-pages/options'&&body){try{if(JSON.parse(body).options!=null)writes++;}catch{}}
   });
   // Seed ONLY this disposable profile, through the documented Page bridge.
   // An unrelated sibling option must survive both cancellation and migration.
   const initial={[slot]:legacy.trim(),syntheticSibling:'keep-fixture'};
   await f.evaluate(o=>magpie.options.set(o),initial);assert.equal(writes,1);
   async function unlock(){await open('local-pass');await l('local-pass').fill(pass);await button('local-form').click();await open('workspace');}
   async function checkRow(label,status,retains) {
     // Closing the host-sandbox dialog dispatches a separate close task; the
     // row may still show the old metadata until its handler re-renders.
     await row(label).and(f.locator('[data-review="'+status+'"][data-has-original="'+String(retains)+'"]')).waitFor();
     assert.equal(await row(label).getAttribute('data-review'),status);
     assert.equal(await row(label).getAttribute('data-has-original'),String(retains));
   }
   async function detail(label){await row(label).click();await l('detail').waitFor();}
   async function noPlain() {
     const opts=await options(),file=await fs.readFile(path.join(home,'config','magpie','plugins.json'),'utf8');
     assert.ok(JSON.parse(file).plugins.some(p=>p.options?.[slot]===opts[slot]));
     for(const m of markers){assert.ok(!JSON.stringify(opts).includes(m),'Plaintext in options');assert.ok(!file.includes(m),'Plaintext in on-disk options');}
     assert.equal(opts.syntheticSibling,initial.syntheticSibling);assert.deepEqual(leaks,[]);
   }
   async function handoff(label,decision,source) {
     await l('handoff-open').click();await open('handoff-dialog');
     assert.equal(await l('handoff-keep-original').isChecked(),false);
     await close('handoff-original-wrap');assert.equal(await l('handoff-value').inputValue(),'');
     await l('handoff-label').fill(label);await l('handoff-note').fill(decision);
     if(source) {await l('handoff-keep-original').check();await open('handoff-original-wrap');await l('handoff-value').fill(source);
       // Revoking consent must immediately erase the unsaved pasted value.
       await l('handoff-keep-original').uncheck();await close('handoff-original-wrap');assert.equal(await l('handoff-value').inputValue(),'');
       await l('handoff-keep-original').check();await l('handoff-value').fill(source);}
     await l('handoff-commit').click();await close('handoff-dialog');
   }
   async function reveal(expected){
     await action('reveal').click();await open('reveal-dialog');await close('secret-output');
     await l('reveal-pass').fill('deliberately wrong synthetic pass');await button('reveal-form').click();
     await l('reveal-dialog').locator('.dialog-feedback').getByText(/wrong|incorrect/i).waitFor();
     assert.ok(!(await l('secret-output').textContent()).includes(expected));
     await l('reveal-pass').fill(pass);await button('reveal-form').click();
     await open('secret-output');assert.equal(await l('secret-output').textContent(),expected);
     await l('reveal-pass').press('Escape');await close('reveal-dialog');assert.equal(await l('secret-output').textContent(),'');
   }
   async function noReveal(){assert.equal(await action('reveal').count(),0);assert.equal(await action('forget-original').count(),0);}
   f=await restart();await unlock();assert.equal(await l('review-filter').inputValue(),'all');
   await checkRow(oldLabel,'ordinary',true);
   // Search both the stable category key and the active UI's category label.
   // A reveal must never make the secret value a searchable field.
   await l('lang').click();assert.equal(await f.locator('html').getAttribute('lang'),'zh-CN');
   for(const term of ['contact','联系']){await l('query').fill(term);await checkRow(oldLabel,'ordinary',true);}
   await l('query').fill('constructor');await checkRow(customLabel,'ordinary',true);
   await detail(customLabel);await action('edit').click();await open('editor');
   assert.equal(await l('entry-kind').inputValue(),'constructor');await l('entry-kind').press('Escape');await close('editor');
   await l('query').fill('fictional-no-such-field');assert.equal(await rows().count(),0);
   await l('query').fill(oldValue);assert.equal(await rows().count(),0);
   await l('query').fill('');await l('lang').click();await detail(oldLabel);assert.equal(await action('mark-reviewed').count(),0);await reveal(oldValue);
   await l('review-filter').selectOption('pending');assert.equal(await rows().count(),0);
   await l('review-filter').selectOption('ordinary');await checkRow(oldLabel,'ordinary',true);
   assert.deepEqual(await options(),initial);assert.equal(writes,1,'Opening/filtering/revealing 0.2 records must not rewrite them');
   await l('review-filter').selectOption('all');await handoff(task,note);await checkRow(task,'pending',false);
   await l('query').fill('return address');await checkRow(task,'pending',false);assert.equal(await rows().count(),1);await l('query').fill('');
   await l('review-filter').selectOption('pending');assert.equal(await rows().count(),1);await detail(task);
   await noReveal();assert.ok((await l('detail').innerText()).includes(note));await action('mark-reviewed').click();
   assert.equal(await rows().count(),0);await l('review-filter').selectOption('reviewed');await checkRow(task,'reviewed',false);
   await detail(task);await action('reopen').click();assert.equal(await rows().count(),0);
   await l('review-filter').selectOption('pending');await detail(task);await action('mark-reviewed').click();
   await l('review-filter').selectOption('all');await handoff(withOriginal,'Follow up 246',original);
   await checkRow(withOriginal,'pending',true);await detail(withOriginal);await reveal(original);
   await action('edit').click();await open('entry-review-fields');await l('entry-note').fill(revised);
   await button('edit-form').click();await close('editor');await detail(withOriginal);await action('mark-reviewed').click();
   assert.deepEqual(await options(),initial);assert.equal(writes,1,'Unsaved decisions must not alter old ciphertext');
   // Upgrade consent is separate from adding records: cancel retains 0.2 bytes.
   await l('save').click();await open('confirm-dialog');assert.match(await l('confirm-dialog').innerText(),/0\.2/);
   await l('confirm-no').click();await close('confirm-dialog');
   assert.deepEqual(await options(),initial);assert.equal(writes,1);
   await l('save').click();await open('confirm-dialog');await l('confirm-yes').click();await close('confirm-dialog');
   await f.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Encrypted snapshot saved'));
   const saved=(await options())[slot];assert.equal(JSON.parse(saved).version,2);assert.equal(writes,2);await noPlain();
   f=await restart();await unlock();await detail(withOriginal);await reveal(original);
   await action('forget-original').click();await open('confirm-dialog');await l('confirm-no').click();await close('confirm-dialog');
   await checkRow(withOriginal,'reviewed',true);await action('forget-original').click();await open('confirm-dialog');
   await l('confirm-yes').click();await close('confirm-dialog');await checkRow(withOriginal,'reviewed',false);await detail(withOriginal);await noReveal();
   assert.ok((await l('detail').innerText()).includes(revised));assert.equal((await options())[slot],saved);assert.equal(writes,2);
   await l('save').click();await f.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Encrypted snapshot saved'));
   assert.notEqual((await options())[slot],saved);assert.equal(writes,3);await noPlain();
   f=await restart();await unlock();await l('review-filter').selectOption('reviewed');assert.equal(await rows().count(),2);
   for(const [label,decision] of [[task,note],[withOriginal,revised]]){
     await checkRow(label,'reviewed',false);await detail(label);await noReveal();assert.ok((await l('detail').innerText()).includes(decision));
   }
   await l('review-filter').selectOption('ordinary');assert.equal(await rows().count(),2);
   await checkRow(oldLabel,'ordinary',true);await detail(oldLabel);await reveal(oldValue);
   assert.equal(writes,3);await noPlain();
 });
 console.log(JSON.stringify({...info,checks:['published 0.2 opens without modification or classification','note-only review, reopen, review again',
   'original opt-in/revoke, protected reveal, edit review note','explicit Save and cancelable v2 migration','forget confirmation, encrypted save, retained decisions after process restart']}));
})().catch(e=>{console.error(e);process.exitCode=1;});
