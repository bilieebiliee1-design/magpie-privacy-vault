/* Persistence for the plugin's own encrypted option. No host API other than
 * the supplied get/set bridge; no clipboard, network, DOM or browser storage.
 * Magpie replaces the options object without CAS. A shared Web Lock can only
 * coordinate participating writers in the same origin/storage partition.
 */
(() => {
  "use strict";
  const key="privacyVaultEncryptedV1", capacityBytes=56*1024;
  const encoder=new TextEncoder(), own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const object=o=>o!==null && typeof o==="object" && !Array.isArray(o);
  const fail=code=>{ const e=new Error(code);e.code=code;throw e; };
  const scopedLock="magpie-privacy-vault:profile:encrypted-v1";
  const fixed={format:"magpie-privacy-vault",kdf:"PBKDF2-SHA256",iterations:600000,cipher:"AES-256-GCM"};
  // Never accept arbitrary strings or plaintext JSON as the value sent to the
  // bridge. The crypto engine authenticates at unlock; this is shape checking
  // (not proof of authenticity) for an engine-produced v1/v2/v3 envelope.
  // The option and lock names intentionally stay the same. Stale saved bases
  // conflict across versions rather than creating a parallel/overwritten vault.
  function encrypted(text,writing) {
    if(typeof text!=="string" || !text.length) fail("PROFILE_FORMAT");
    if(text.length>(writing?capacityBytes:6*1024*1024)) fail(writing?"PROFILE_LIMIT":"PROFILE_FORMAT");
    let o;try {o=JSON.parse(text);} catch {fail("PROFILE_FORMAT");}
    if(!object(o) || !own(o,"version") || ![1,2,3].includes(o.version) ||
      Object.keys(o).length!==(o.version===3?9:8) ||
      (o.version===3 && (!own(o,"feature") || o.feature!=="selected-context")) ||
      Object.keys(fixed).some(k=>!own(o,k)||o[k]!==fixed[k]) ||
      !["salt","iv","ct"].every(k=>own(o,k)&&typeof o[k]==="string") ||
      !/^[A-Za-z0-9+/]{22}==$/.test(o.salt) || !/^[A-Za-z0-9+/]{16}$/.test(o.iv) ||
      o.ct.length<24 || o.ct.length%4!==0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(o.ct) ||
      writing && JSON.stringify(o)!==text) fail("PROFILE_FORMAT");
    return text;
  }
  function previous(o) {
    if(!object(o)) fail("PROFILE_FORMAT");
    // Malformed or unsupported records must not look like a free slot.
    return own(o,key)?encrypted(o[key],false):null;
  }
  function autoLocks() { try {return globalThis.navigator?.locks;} catch {return null;} }
  function create({getOptions,setOptions,locks=autoLocks(),timeoutMs=10000}={}) {
    if(typeof getOptions!=="function" || typeof setOptions!=="function") fail("PROFILE_UNAVAILABLE");
    if(!Number.isFinite(timeoutMs) || timeoutMs<=0 || timeoutMs>120000) fail("PROFILE_FORMAT");
    let coordinated=!!locks && typeof locks.request==="function";
    let chain=Promise.resolve(), afterWrite=0;
    const mode=()=>coordinated?"web-lock":"single-window";
    const timestamp=()=>globalThis.performance?.now() ?? Date.now();
    async function bounded(fn,code) {
      let timer;
      try {
        return await Promise.race([Promise.resolve().then(fn),
          new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("timeout")),timeoutMs);})]);
      } catch {fail(code);} finally {clearTimeout(timer);}
    }
    const fetchOptions=()=>bounded(getOptions,"PROFILE_UNAVAILABLE");
    async function read() {return previous(await fetchOptions());}
    async function prepare({expected,envelope}) {
      // Cheap lexical/size validation occurs before bridge reads or copying.
      encrypted(envelope,true);
      const opts=await fetchOptions(), current=previous(opts);
      if(current!==expected) fail("PROFILE_STALE");
      const payload={...opts,[key]:envelope};
      let json;try {json=JSON.stringify(payload);} catch {fail("PROFILE_FORMAT");}
      if(encoder.encode(json).byteLength>capacityBytes) fail("PROFILE_LIMIT");
      return payload;
    }
    async function check(args) {await prepare(args);}
    async function write(args) {
      // The actual options set is rate-limited by stock Magpie to 1/second.
      // This instance spaces its own attempts; other, noncooperating writers
      // can still consume the budget and must never trigger silent retries.
      const wait=afterWrite-timestamp();
      if(wait>0) await new Promise(resolve=>setTimeout(resolve,Math.ceil(wait)));
      const payload=await prepare(args);
      let echo;
      try {echo=await bounded(()=>setOptions(payload),"PROFILE_UNCONFIRMED");}
      finally {afterWrite=timestamp()+1050;}
      if(!object(echo) || !own(echo,key) || echo[key]!==args.envelope) fail("PROFILE_UNCONFIRMED");
      return {envelope:args.envelope,coordination:mode()};
    }
    async function protectedWrite(args) {
      if(coordinated) {
        let entered=false;
        try {
          return await locks.request(scopedLock,{mode:"exclusive",ifAvailable:true},lock=>{
            entered=true;
            if(!lock) fail("PROFILE_BUSY");
            return write(args);
          });
        } catch(e) {
          if(entered) throw e; // never retry a callback that might have written
          if(!["SecurityError","NotSupportedError"].includes(e?.name)) fail("PROFILE_UNAVAILABLE");
          coordinated=false; // opaque iframe or unavailable; no policy override
        }
      }
      return write(args);
    }
    function save(args) {
      // Capture the immutable strings, not the caller's mutable request object.
      const spec={expected:args?.expected,envelope:args?.envelope};
      const op=chain.then(()=>protectedWrite(spec));
      chain=op.catch(()=>{});
      return op;
    }
    return Object.freeze({read,check,save,get coordination(){return mode();}});
  }
  Object.defineProperty(globalThis,"VaultProfileStore",{value:Object.freeze({create,key,capacityBytes})});
})();
