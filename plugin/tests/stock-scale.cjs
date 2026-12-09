'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {withStock}=require('./stock-host.cjs');
(async()=>{
 const fixture='synthetic long archive passphrase',expected=2000;
 const meta=await withStock(path.resolve(process.argv[2]||path.join(__dirname,'..')),async({frame:f})=>{
   // Generate only synthetic data, through the same public archive engine.
   const massive=await f.evaluate(async({p,n})=>{const s=await VaultCrypto.create(p);for(let i=0;i<n;i++)s.add({label:'Fiction '+String(i).padStart(4,'0'),kind:'note',value:'Synthetic specimen '+i,tags:['qa']});const a=await s.export();s.lock();return a;},{p:fixture,n:expected});
   const first=await f.evaluate(async p=>{const s=await VaultCrypto.create(p);s.add({label:'Small',kind:'note',value:'small synthetic record'});const a=await s.export();s.lock();await magpie.options.set({privacyVaultEncryptedV1:a,customFixture:'preserve me'});return a;},fixture);
   await f.locator('#import-panel summary').click();await f.locator('#import-text').fill(massive);await f.locator('#open-pass').fill(fixture);
   await f.locator('#open-form button[type=submit]').click();await f.locator('#workspace').waitFor();
   assert.equal(await f.locator('#rows [data-action=select]').count(),25);
   assert.match(await f.locator('#counts').textContent(),/2000/);
   await f.locator('#next').click();assert.match(await f.locator('#pager').textContent(),/2\s*\/\s*80/);
   await f.locator('#query').fill('Fiction 1999');assert.equal(await f.locator('#rows [data-action=select]').count(),1);
   await f.locator('#save').click();await f.waitForFunction(()=>/changed in another window|Too large/.test(document.getElementById('notice').textContent));
   let current=await f.evaluate(()=>magpie.options.get());assert.equal(current.privacyVaultEncryptedV1,first);assert.equal(current.customFixture,'preserve me');
   // Refresh the plugin's base version and repeat the oversize-save case.
   // The existing profile should remain intact, with the custom sibling field.
   await f.locator('#lock').click();await f.locator('#workspace').waitFor({state:'hidden'});
   await f.goto(f.url());await f.locator('#import-panel summary').waitFor();await f.waitForFunction(()=>!document.getElementById('local-panel').hidden);
   await f.locator('#import-panel summary').click();await f.locator('#import-text').fill(massive);await f.locator('#open-pass').fill(fixture);
   await f.locator('#open-form button[type=submit]').click();await f.locator('#workspace').waitFor();
   await f.locator('#save').click();await f.waitForFunction(()=>/Too large/.test(document.getElementById('notice').textContent));
   current=await f.evaluate(()=>magpie.options.get());assert.equal(current.privacyVaultEncryptedV1,first);assert.equal(current.customFixture,'preserve me');
 });
 console.log(JSON.stringify({...meta,fixtureRecords:expected,maxRows:25,pages:80,staleOrOversizedSavePreservedExisting:true}));
})().catch(e=>{console.error(e);process.exitCode=1});
