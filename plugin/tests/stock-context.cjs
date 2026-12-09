'use strict';
// Real, unpatched Magpie + locally installed package. All passages are fictional;
// this never opens a host traffic record, uses an OS clipboard or contacts a website.
// The independent input was produced by the released 0.3.0 vault-crypto.js
// (sha256 e7ae90b19d80fec1eeb0f079e36ccd5791daa583a1a466a0373e6d5ed39f234e).
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {withStock} = require('./stock-host.cjs');

(async () => {
  const slot = 'privacyVaultEncryptedV1';
  const legacy = (await fs.readFile(path.join(__dirname, 'fixtures/stock-context-v03.json'), 'utf8')).trim();
  assert.equal(JSON.parse(legacy).version, 2);
  const pass = 'context fixture qa phrase 04', wrong = 'deliberately incorrect phrase qa04';
  const oldCase = 'Legacy reviewed callback 74', oldValue = 'fixture-before-74@example.invalid';
  const decision = 'Synthetic reviewer confirmed callback 74.';
  const onlyCase = 'Unchanged value only 88', onlyValue = 'single-88@example.invalid';
  const newCase = 'Three-line synthetic callback 307', freshDecision = 'Check the second fictional callback.';
  const value = '虚构🐦307@example.invalid', a = 'header-unit-307', b = 'middle-unit-307', c = 'tail-unit-307';
  // Emoji before and within the selection challenge code-point vs UTF-16 offsets.
  // Markup-like text must be treated as literal content, not DOM.
  const excerpt = a+' 🐦: '+value+'\n'+b+' <em>第二处</em>: '+value+'\n'+c+'：不是完整请求。';
  const revised = 'revised-74@example.invalid', d = 'case-open-74', e = 'case-resolved-74';
  const attached = d+': '+revised+'\n🐿 '+e+': '+revised+' — second mention.';
  const privateMarkers = [value,a,b,c,revised,d,e,oldValue,onlyValue];
  const requestMarkers = [...privateMarkers, pass,wrong,oldCase,decision,onlyCase,newCase,freshDecision];
  let stage = 'host-start';
  function step(name) {stage = name;}
  const result = await withStock(path.resolve(process.argv[2] || path.join(__dirname, '..')),
    async ({frame,page,home,engine,restart,ctx,openPlugin}) => {
    let f = frame, writes = 0;
    const leaked = [];
    page.on('request', req => {
      const url = new URL(req.url()), body = req.postData() || '';
      let decoded = url.href; try {decoded = decodeURIComponent(decoded);} catch {}
      if (requestMarkers.some(x => decoded.includes(x) || body.includes(x))) leaked.push(url.pathname);
      if (url.pathname === '/api/plugin-pages/options' && body) {
        try {if (JSON.parse(body).options != null) writes++;} catch {}
      }
    });
    await ctx.addInitScript(() => {
      if (!location.pathname.startsWith('/_magpie/plugin/')) return;
      globalThis.__stockContextClipboard = 0;
      Object.defineProperty(navigator, 'clipboard', {configurable:true, get() {
        globalThis.__stockContextClipboard++;
        throw Error('Stock fixture denies clipboard access.');
      }});
    });
    // Use the browser clock so the obsolete 15-second timeout cannot pass by accident.
    await page.clock.install();
    let clipboardChecks = 0;
    const noClipboard = async () => {
      assert.equal(await f.evaluate(() => globalThis.__stockContextClipboard), 0, 'Unexpected Clipboard API access'); clipboardChecks++;
    };
    f = await openPlugin();
    const l = id => f.locator('#'+id), visible = id => l(id).waitFor({state:'visible'}), hidden = id => l(id).waitFor({state:'hidden'});
    const action = key => l('detail').locator('[data-action="'+key+'"]');
    const row = label => l('rows').locator('[data-action=select]').filter({hasText:label});
    const submit = form => l(form).locator('button[type=submit]').click();
    const opts = () => f.evaluate(() => magpie.options.get());
    const unlock = async () => {
      await visible('local-pass'); await l('local-pass').fill(pass); await submit('local-form'); await visible('workspace');
    };
    const detail = async label => {await row(label).click(); await visible('detail');};
    const noDOM = async (markers = privateMarkers) => {
      const found = await f.locator('body').evaluate((el,ms)=>{
        const html = el.outerHTML;
        return ms.some(m=>html.includes(m) || Array.from(el.querySelectorAll('input,textarea')).some(n=>n.value.includes(m)));
      },markers);
      assert.equal(found,false,'Protected material remained in rendered/hidden DOM or a form field');
    };
    const blankOutput = async () => {
      assert.equal(await l('context-output').textContent(),'');
      assert.equal(await l('context-output').locator('mark').count(),0);
      assert.equal(await l('secret-output').textContent(),'');
      assert.equal(await l('reveal-pass').inputValue(),'');
    };
    const chooseHost = btn => engine === 'webkit' ? btn.press('Enter') : btn.click();
    const checkDisk = async () => {
      const file = await fs.readFile(path.join(home,'config','magpie','plugins.json'),'utf8');
      const options = await opts();
      const stored = JSON.parse(file).plugins.find(p => p.options?.[slot] === options[slot]);
      assert.ok(stored,'Saved option must exist in the disposable host profile');
      assert.equal(stored.options.unrelatedSyntheticSetting,'preserve-this');
      for (const str of requestMarkers) {
        assert.ok(!JSON.stringify(options).includes(str),'Plaintext in host options');
        assert.ok(!file.includes(str),'Plaintext in host profile');
      }
      assert.deepEqual(leaked,[],'A browser request included fixture plaintext');
    };
    const pinSecond = async (prefix, text, target) => {
      const input = l(prefix+'-text');
      const start = text.lastIndexOf(target);
      assert.ok(start > text.indexOf(target) && text.indexOf(target) >= 0);
      await input.fill(text); await input.focus();
      await input.evaluate((el,{s,e})=>{el.setSelectionRange(s,e);el.dispatchEvent(new Event('select',{bubbles:true}));},
        {s:start,e:start+target.length});
      await l(prefix+'-pin').click();
    };
    const auth = async () => {
      await visible('reveal-pass'); await l('reveal-pass').fill(pass); await submit('reveal-form');
    };
    const assertPassage = async (text,target) => {
      await visible('context-output'); await visible('context-source-hint');
      const rendered = await l('context-output').evaluate(el=>{
        const mark = el.querySelector('mark');
        const pre = document.createRange(); if(mark){pre.selectNodeContents(el);pre.setEndBefore(mark);}
        return {all:el.textContent,mark:mark?.textContent,start:mark ? pre.toString().length : null,
          marks:el.querySelectorAll('mark').length,unexpected:el.querySelectorAll('em,script').length};
      });
      assert.deepEqual(rendered,{all:text,mark:target,start:text.lastIndexOf(target),marks:1,unexpected:0},
        'Exactly the second occurrence must be marked in the exact original surrounding text');
      await hidden('secret-output');
    };
    const save = async (version) => {
      await l('save').click();
      if(version) {
        await visible('confirm-dialog'); assert.match(await l('confirm-dialog').innerText(),/v3/i);
        await l('confirm-yes').click(); await hidden('confirm-dialog');
      }
      await f.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Encrypted snapshot saved'));
    };
    const checkLocks = async () => {await blankOutput();await noDOM();await noClipboard();};
    step('seed frozen v2 and test value-only fallback');
    const initial = {[slot]:legacy,unrelatedSyntheticSetting:'preserve-this'};
    await f.evaluate(o=>magpie.options.set(o),initial); await noClipboard();
    f = await restart(); await unlock();
    await detail(onlyCase); assert.equal(await action('view-context').count(),0,'Single stored value is not source context');
    await action('reveal').click(); await auth(); await visible('secret-output');
    await page.clock.fastForward(22000); await visible('secret-output');
    assert.equal(await l('secret-output').textContent(),onlyValue);await hidden('context-output');await hidden('context-source-hint');
    await l('hide-protected-view').click();await hidden('reveal-dialog');await checkLocks();
    assert.equal(writes,1);assert.deepEqual(await opts(),initial);
    step('attach to already reviewed finding');
    await detail(oldCase);assert.equal(await row(oldCase).getAttribute('data-review'),'reviewed');
    await action('attach-context').click();await visible('context-attach-dialog');
    assert.equal(await l('context-attach-text').inputValue(),'','Existing secret must not prefill the attachment form');
    await pinSecond('context-attach',attached,revised);
    await l('context-attach-commit').click();await visible('confirm-dialog');
    await l('confirm-yes').click();await hidden('confirm-dialog');await hidden('context-attach-dialog');
    await noDOM();assert.equal(await row(oldCase).getAttribute('data-review'),'reviewed');
    assert.ok((await l('detail').innerText()).includes(decision));
    step('explicit excerpt consent and second occurrence in new finding');
    await l('handoff-open').click();await visible('handoff-dialog');
    assert.equal(await l('handoff-keep-context').isChecked(),false);
    await l('handoff-label').fill(newCase);await l('handoff-note').fill(freshDecision);
    await l('handoff-keep-context').check();await pinSecond('handoff-context',excerpt,value);
    await l('handoff-keep-context').uncheck();assert.equal(await l('handoff-context-text').inputValue(),'');
    await l('handoff-keep-context').check();await pinSecond('handoff-context',excerpt,value);
    await l('handoff-context-text').fill(excerpt+' edited');
    await l('handoff-commit').click();await visible('handoff-dialog');
    assert.ok(!await row(newCase).count(),'An edit after pinning must not use stale offsets');
    // 3 UTF-8 bytes * 2800 exceeds the 8 KiB excerpt limit, despite <8192 UTF-16 units.
    await l('handoff-context-text').fill('改'.repeat(2800));
    assert.equal(await l('handoff-context-text').inputValue(),excerpt+' edited','Oversize input must not silently truncate');
    await pinSecond('handoff-context',excerpt,value);
    await l('handoff-commit').click();await hidden('handoff-dialog');await row(newCase).waitFor();
    assert.equal(await row(newCase).getAttribute('data-review'),'pending');
    await noDOM();
    for (const term of [value,b,revised]) {
      await l('query').fill(term);assert.equal(await l('rows').locator('[data-action=select]').count(),0,
        'Search must not index source text or the protected value');
    }
    await l('query').fill('');assert.deepEqual(await opts(),initial);assert.equal(writes,1);
    step('cancel upgrade then save v3 with explicit confirmation');
    await l('save').click();await visible('confirm-dialog');assert.match(await l('confirm-dialog').innerText(),/v3/i);
    await l('confirm-no').click();await hidden('confirm-dialog');assert.deepEqual(await opts(),initial);assert.equal(writes,1);
    await save(3);const ciphertext = (await opts())[slot];assert.equal(JSON.parse(ciphertext).version,3);assert.equal(writes,2);
    await checkDisk();await noClipboard();
    step('process restart, passphrase rejection, precise context, Escape wipe');
    f=await restart();await unlock();await noDOM();await detail(newCase);
    await action('view-context').click();await visible('reveal-dialog');await hidden('context-output');await hidden('context-source-hint');
    await l('reveal-pass').fill(wrong);await submit('reveal-form');
    await l('reveal-dialog').locator('.dialog-feedback').getByText(/wrong|incorrect/i).waitFor();
    await blankOutput();await noDOM();
    await auth();await assertPassage(excerpt,value);
    await l('reveal-pass').press('Escape');await hidden('reveal-dialog');await checkLocks();
    step('real host hide erases authenticated passage');
    await action('view-context').click();await auth();await assertPassage(excerpt,value);
    await chooseHost(page.locator('button[data-view=agents]:visible').first());
    await f.waitForFunction(()=>document.querySelector('#context-output').textContent==='' && !document.querySelector('#reveal-dialog').open,
      null,{polling:60,timeout:10000});
    await checkLocks();const nav=page.locator('button[data-plugin-page]').first();
    if(!await nav.isVisible()) await page.locator('[data-plugin-pages]').first().click();await chooseHost(nav);await unlock();
    step('message remains readable past the obsolete 15-second timer; inactive vault still locks');
    await detail(oldCase);await action('view-context').click();await auth();await assertPassage(attached,revised);
    await page.clock.fastForward(22000);await assertPassage(attached,revised);
    await page.clock.fastForward(5*60*1000+500);
    await hidden('reveal-dialog');await checkLocks();await unlock();await detail(oldCase);
    step('forget original+excerpt without erasing review decision');
    await action('forget-original').click();await visible('confirm-dialog');await l('confirm-no').click();await hidden('confirm-dialog');
    await action('view-context').waitFor();await action('forget-original').click();await visible('confirm-dialog');
    await l('confirm-yes').click();await hidden('confirm-dialog');await row(oldCase).and(f.locator('[data-has-original=false]')).waitFor();
    assert.equal((await opts())[slot],ciphertext,'Forget must not modify already saved bytes before Save');assert.equal(writes,2);
    await save();assert.equal(writes,3);await checkDisk();await noClipboard();
    f=await restart();await unlock();await detail(oldCase);assert.equal(await row(oldCase).getAttribute('data-review'),'reviewed');
    assert.ok((await l('detail').innerText()).includes(decision));assert.equal(await action('view-context').count(),0);
    assert.equal(await action('reveal').count(),0);await noDOM();
    await detail(newCase);await action('view-context').click();await auth();await assertPassage(excerpt,value);
    await l('reveal-pass').press('Escape');await hidden('reveal-dialog');await checkLocks();
    await checkDisk();assert.equal(writes,3);assert.ok(clipboardChecks>=5);
  }).catch(error => {error.message = 'Stage '+stage+': '+error.message; throw error;});
  console.log(JSON.stringify({...result,checks:['frozen 0.3 v2 and value-only fallback','explicit consent and v3 migration',
    'new + existing reviewed case, oversize rejection, stale pin rejection','exact second UTF-16 occurrence after process restart',
    'no short reader timeouts, wrong passphrase, Hide, Escape, host hide, idle lock','protected inputs excluded from catalog, host options, profile and requests',
    'forget removes protected content but preserves review decision across restart','no clipboard access']}));
})().catch(error => {console.error(error);process.exitCode=1;});
