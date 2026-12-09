'use strict';
// Tests the user-controlled destination of a single-value handoff in stock
// Magpie. Never reads the OS clipboard, a real masking record or its API.
const assert=require('node:assert/strict');
const path=require('node:path');
const {withStock}=require('./stock-host.cjs');

(async () => {
  const result=await withStock(path.resolve(process.argv[2]||path.join(__dirname,'..')), async ({page,ctx,openPlugin,restart,engine}) => {
    const p='synthetic magpie handoff phrase', w='incorrect synthetic phrase';
    const label='Fictional handoff 731', value='qa-handoff-731@example.invalid', cancelled='cancel-273@example.invalid';
    const slot='privacyVaultEncryptedV1';
    // Exercise both genuine mouse (Chromium) and keyboard (WebKit) navigation.
    const chooseHostNav=b=>engine==='webkit'?b.press('Enter'):b.click();
    // Install a denial sentinel only inside test plugin frames, before page code.
    // It returns no clipboard content even if a regression attempts to read it.
    await ctx.addInitScript(() => {
      if (!location.pathname.startsWith('/_magpie/plugin/')) return;
      globalThis.__testClipboardAccesses=0;
      Object.defineProperty(navigator,'clipboard',{configurable:true,get(){
        globalThis.__testClipboardAccesses++;
        throw new Error('Test blocked unexpected Clipboard API access');
      }});
    });
    let f=await openPlugin();
    const loc=id=>f.locator('#'+id), show=id=>loc(id).waitFor({state:'visible'});
    const hide=id=>loc(id).waitFor({state:'hidden'});
    const opts=()=>f.evaluate(()=>magpie.options.get());
    const submit=id=>loc(id).locator('button[type=submit]').click();
    const noReads=async()=>assert.equal(await f.evaluate(()=>globalThis.__testClipboardAccesses),0,'Clipboard must remain user controlled');
    const buttons=()=>f.locator('#rows button[data-action=select]');
    let writes=0, sentPlain=false;
    page.on('request',req=>{
      const url=new URL(req.url());const body=req.postData()||'';
      if (body.includes(value)||body.includes(cancelled)||body.includes(label)) sentPlain=true;
      if(url.pathname==='/api/plugin-pages/options' && body) {
        try{if(JSON.parse(body).options!=null)writes++;}catch{}
      }
    });
    async function syntheticPaste(v) {
      // Untrusted clipboard fixtures do not trigger the browser's default
      // text insertion. Emulate only that insertion if the paste wasn't handled.
      // keyboard.insertText never touches the machine's clipboard.
      const target=loc('handoff-value');await target.focus();
      const needsInsertion=await target.evaluate((el,s)=>{
        const data=new DataTransfer();data.setData('text/plain',s);
        const ev=new Event('paste',{bubbles:true,cancelable:true});
        Object.defineProperty(ev,'clipboardData',{value:data});
        return el.dispatchEvent(ev);
      },v);
      if(needsInsertion) await page.keyboard.insertText(v);
      assert.equal(await target.inputValue(),v);
    }
    async function assertCleared(s) {
      assert.ok(!await f.locator('input,textarea').evaluateAll((nodes,x)=>nodes.some(n=>n.value.includes(x)),s));
      assert.ok(!(await f.locator('body').textContent()).includes(s),'Unrevealed source value exposed in text content');
    }
    await show('new-pass');await loc('new-pass').fill(p);await loc('confirm-pass').fill(p);
    await loc('confirm-pass').press('Enter');await show('workspace');
    const initial=await opts();const startWrites=writes;
    await loc('handoff-open').click();await show('handoff-dialog');
    assert.equal(await loc('handoff-keep-original').isChecked(),false);
    await loc('handoff-keep-original').check();await syntheticPaste(cancelled);await loc('handoff-cancel').click();await hide('handoff-dialog');
    await assertCleared(cancelled);assert.equal(await buttons().count(),0);
    await loc('handoff-open').click();await show('handoff-dialog');assert.equal(await loc('handoff-value').inputValue(),'');
    assert.equal(await loc('handoff-keep-original').isChecked(),false);
    await loc('handoff-keep-original').check();await syntheticPaste(value);await loc('handoff-label').fill(label);await loc('handoff-kind').selectOption('contact');
    await loc('handoff-tags').fill('synthetic-handoff');await loc('handoff-commit').click();await hide('handoff-dialog');
    await buttons().filter({hasText:label}).waitFor();await assertCleared(value);await noReads();
    assert.deepEqual(await opts(),initial);assert.equal(writes,startWrites,'Accepting record must not persist it without Save');
    // Real navigation, without reloading the hidden iframe. This is the same
    // host visibility event that previously left unsaved archives unlocked.
    await chooseHostNav(page.locator('button[data-view=agents]:visible').first());
    await f.waitForFunction(()=>!document.getElementById('draft-panel').hidden,{},{timeout:10000,polling:50});
    assert.equal(await f.locator('#rows').textContent(),'');await assertCleared(value);
    const nav=page.locator('button[data-plugin-page]').first();
    if(!await nav.isVisible()) await page.locator('[data-plugin-pages]').first().click();
    await chooseHostNav(nav);await show('draft-panel');await noReads();
    await loc('draft-pass').fill(w);await submit('draft-form');
    await f.waitForFunction(()=>document.querySelector('#notice').textContent.match(/wrong|damaged|incorrect/i));
    await show('draft-panel');await hide('workspace');
    await loc('draft-pass').fill(p);await submit('draft-form');await show('workspace');
    await buttons().filter({hasText:label}).waitFor();await assertCleared(value);
    assert.deepEqual(await opts(),initial);assert.equal(writes,startWrites,'Resuming volatile draft must not perform a write');
    await loc('save').click();await f.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Encrypted snapshot saved'));
    const envelope=(await opts())[slot];assert.ok(envelope && JSON.parse(envelope).cipher==='AES-256-GCM');
    assert.equal(writes,startWrites+1,'Explicit Save must perform exactly one host write');
    for(const s of [label,value,cancelled,p])assert.ok(!envelope.includes(s));
    await noReads();
    // An unfinished form is not an accepted entry, but must also be protected
    // when the user changes host views. Cancel after resume must not add it.
    const draftValue='not-submitted-319@example.invalid', partial='Unfinished fixture';
    await loc('query').fill('synthetic-handoff');
    await loc('handoff-open').click();await show('handoff-dialog');
    const draftNote='Fictional deferred follow-up 913';
    await loc('handoff-keep-original').check();await syntheticPaste(draftValue);await loc('handoff-label').fill(partial);
    await loc('handoff-note').fill(draftNote);
    await chooseHostNav(page.locator('button[data-view=agents]:visible').first());
    await f.waitForFunction(()=>!document.getElementById('draft-panel').hidden,{},{timeout:10000,polling:50});
    await assertCleared(draftValue);await assertCleared(draftNote);assert.equal(await loc('query').inputValue(),'','Search terms must not remain on the lock screen');
    if(!await nav.isVisible()) await page.locator('[data-plugin-pages]').first().click();
    await chooseHostNav(nav);await show('draft-panel');await loc('draft-pass').fill(p);await submit('draft-form');
    await show('handoff-dialog');assert.equal(await loc('handoff-label').inputValue(),partial);
    assert.equal(await loc('handoff-keep-original').isChecked(),true);
    assert.equal(await loc('handoff-note').inputValue(),draftNote);
    assert.equal(await loc('handoff-value').inputValue(),draftValue);
    await loc('handoff-cancel').click();await hide('handoff-dialog');
    await assertCleared(draftValue);assert.equal(await buttons().filter({hasText:partial}).count(),0);
    assert.equal((await opts())[slot],envelope,'An abandoned editor must not change the saved snapshot');
    assert.equal(writes,startWrites+1);await noReads();
    f=await restart();await show('local-pass');
    await loc('local-pass').fill(p);await submit('local-form');await show('workspace');
    await buttons().filter({hasText:label}).click();
    await f.locator('#detail [data-action=reveal]').click();await loc('reveal-pass').fill(p);
    await submit('reveal-form');await show('secret-output');assert.equal(await loc('secret-output').textContent(),value);
    await loc('reveal-pass').press('Escape');await hide('reveal-dialog');await noReads();
    assert.ok(!sentPlain,'A local request unexpectedly contained synthetic plaintext');
  });
  console.log(JSON.stringify({...result,checks:['cancel/accept synthetic user paste','no background clipboard or plaintext requests',
    'host hide seals unsaved records without writing','wrong-pass denial / draft resume / explicit save','unfinished handoff form restored and cancelled','restart+reveal exact value']}));
})().catch(e=>{console.error(e);process.exitCode=1;});
