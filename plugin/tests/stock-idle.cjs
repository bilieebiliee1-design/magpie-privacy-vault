'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {withStock}=require('./stock-host.cjs');
(async()=>{
const result=await withStock(path.resolve(process.argv[2]||path.join(__dirname,'..')),async({page,openPlugin})=>{
  // Install virtual time after the host is running, before the app is loaded.
  await page.clock.install();
  const f=await openPlugin(), l=id=>f.locator('#'+id);
  const p='synthetic idle lock fixture', raw='idle-lock-contact@example.invalid';
  await l('new-pass').fill(p);await l('confirm-pass').fill(p);await l('confirm-pass').press('Enter');
  await l('workspace').waitFor();
  await l('add').click();await l('entry-label').fill('Unsaved edited fixture');await l('entry-value').fill(raw);
  await page.clock.fastForward(5*60*1000+500);
  await l('draft-pass').waitFor({state:'visible'});
  assert.equal(await l('entry-value').inputValue(),'');
  assert.equal(await l('rows').textContent(),'');
  assert.deepEqual(await f.evaluate(()=>magpie.options.get()),{});
  await l('draft-pass').fill(p);await l('draft-unlock').click();
  await l('editor').waitFor({state:'visible'});
  assert.equal(await l('entry-value').inputValue(),raw);
  await l('entry-value').press('Escape');
  assert.deepEqual(await f.evaluate(()=>magpie.options.get()),{});
});
console.log(JSON.stringify({...result,check:'5-minute idle lock, scratch scrub, passphrase recovery, no persistence'}));
})().catch(e=>{console.error(e);process.exitCode=1});
