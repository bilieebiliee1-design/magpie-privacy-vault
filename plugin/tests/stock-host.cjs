'use strict';
// Harness for an installed package, not a rendered copy. The user supplies
// an unpatched local Magpie executable, Playwright, and an installed browser.
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const net = require('node:net');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const {spawn, spawnSync} = require('node:child_process');
const {once} = require('node:events');
const {setTimeout:sleep}=require('node:timers/promises');
const playwright = require('playwright');
async function freePort() {
  const s=net.createServer(); await new Promise((ok,no)=>s.once('error',no).listen(0,'127.0.0.1',ok));
  const port=s.address().port; await new Promise((ok,no)=>s.close(e=>e?no(e):ok())); return port;
}
async function withStock(packageDir, test) {
  const manifest=JSON.parse(await fs.readFile(path.join(packageDir,'package.json'),'utf8'));
  const binary=process.env.MAGPIE_TEST_BIN;
  assert.ok(binary && path.isAbsolute(binary),'Specify MAGPIE_TEST_BIN as the absolute path of an unmodified Magpie binary.');
  const home=await fs.mkdtemp(path.join(os.tmpdir(),'magpie-stock-plugin-test-'));
  let browser, proc;
  try {
    const addr='127.0.0.1:'+await freePort(), origin='http://'+addr;
    const key=crypto.randomBytes(24).toString('hex');
    const env={HOME:home,USERPROFILE:home,XDG_CONFIG_HOME:path.join(home,'config'),
      XDG_CACHE_HOME:path.join(home,'cache'),XDG_DATA_HOME:path.join(home,'data'),XDG_STATE_HOME:path.join(home,'state'),
      PATH:process.env.PATH,TMPDIR:home,MAGPIE_ADDR:'127.0.0.1:'+await freePort(),MAGPIE_WEB_KEY:key,
      MAGPIE_PLUGIN_MARKET:'off',MAGPIE_UPDATE_FEED:'http://127.0.0.1:1/off',
      NO_PROXY:'127.0.0.1,localhost',HTTP_PROXY:'http://127.0.0.1:1',HTTPS_PROXY:'http://127.0.0.1:1'};
    function cli(...args) {
      const r=spawnSync(binary,args,{cwd:home,env,timeout:40000,encoding:'utf8'});
      assert.equal(r.status,0,r.error?.message || r.stderr || r.stdout);
      return r.stdout+' '+r.stderr;
    }
    const added=cli('plugin','add',packageDir), installed=cli('plugin');
    assert.ok(added.trim() && installed.trim(),'Local installation produced no listing');
    assert.match(added+' '+installed,/reads nothing/i);
    async function start() {
      proc=spawn(binary,['web','--addr',addr,'--no-open'],{cwd:home,env,stdio:'ignore'});
      let started=false;for(let n=0;n<130;n++){try{if((await fetch(origin,{signal:AbortSignal.timeout(700)})).status===401){started=true;break}}catch{}await sleep(150)}
      assert.ok(started,'Magpie did not start its authenticated WebUI');
    }
    await start();
    const engine=process.env.MAGPIE_TEST_BROWSER || 'chromium';assert.ok(['chromium','webkit','firefox'].includes(engine));
    browser=await playwright[engine].launch();
    const ctx=await browser.newContext({viewport:{width:1366,height:900},locale:'en-US',acceptDownloads:false});
    const deniedRequests=[],unhandled=[];
    await ctx.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin) return route.abort();
      return route.continue();
    });
    const page=await ctx.newPage();page.setDefaultTimeout(7000);
    page.on('request',req=>{
      try{if(req.frame().url().includes('/_magpie/plugin/') && !new URL(req.url()).pathname.startsWith('/_magpie/plugin/'))deniedRequests.push(new URL(req.url()).pathname)}catch{}
    });
    page.on('pageerror',e=>unhandled.push(String(e)));
    async function openPlugin() {
      await page.goto(origin);
      const sign=page.locator('input[name=key]');if(await sign.isVisible()) {await sign.fill(key);await sign.press('Enter')}
      const nav=page.locator('button[data-plugin-page]').first();await nav.waitFor({state:'attached'});
      if(!await nav.isVisible()) await page.locator('[data-plugin-pages]').first().click();
      await nav.click();
      const locator=page.locator('iframe[src*="/_magpie/plugin/"]').first();await locator.waitFor({state:'attached'});
      assert.equal(await locator.getAttribute('sandbox'),'allow-scripts');
      const iframe=page.frameLocator('iframe[src*="/_magpie/plugin/"]').first();await iframe.locator('body').waitFor();
      const handle=await locator.elementHandle(), frame=await handle.contentFrame();
      await frame.waitForLoadState('domcontentloaded');
      return frame;
    }
    async function restart(){
      await page.goto('about:blank');
      const ended=once(proc,'exit');proc.kill('SIGTERM');
      await Promise.race([ended,sleep(1800)]);if(proc.exitCode===null&&proc.signalCode===null){proc.kill('SIGKILL');await ended;}
      await start();return openPlugin();
    }
    const frame=await openPlugin();
    await test({page,frame,openPlugin,restart,ctx,home,engine,browserVersion:browser.version()});
    assert.deepEqual(deniedRequests,[],'The plugin attempted a non-asset request');
    assert.deepEqual(unhandled,[],'The browser reported uncaught script errors');
    return {engine,version:browser.version(),packageName:manifest.name};
  } finally {
    if(browser) await browser.close();
    if(proc && proc.exitCode===null && proc.signalCode===null) {
      const exited=once(proc,'exit');proc.kill('SIGTERM');
      await Promise.race([exited,sleep(1800)]);if(proc.exitCode===null&&proc.signalCode===null){proc.kill('SIGKILL');await exited;}
    }
    // Remove only the unique synthetic test profile created above.
    await fs.rm(home,{recursive:true,force:true});
  }
}
module.exports = {withStock};
