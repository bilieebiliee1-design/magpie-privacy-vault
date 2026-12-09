/* Magpie Privacy Vault | encrypted archive v1 / casebook v2 / selected context v3.
 * No network, host calls, browser storage, plaintext exports, or dependencies.
 * CryptoKeys are non-extractable. Unlocked records exist in browser memory;
 * lock discards references, not guaranteed zeroization of JavaScript strings.
 */
(() => {
  "use strict";

  const web = globalThis.crypto;
  const enc = new TextEncoder();
  const dec = new TextDecoder("utf-8", { fatal: true });
  const limits = Object.freeze({
    envelopeChars: 6291456, plainBytes: 4194304, records: 2000,
    labelChars: 120, kindChars: 40, tags: 12, tagChars: 40, valueBytes: 16384,
    contextBytes: 8192, reviewNoteChars: 600, minPassChars: 12, maxPassChars: 256, scratchBytes: 128*1024,
  });
  const FORMAT = "magpie-privacy-vault";
  const ITER = 600000;
  // Keep v1 byte-compatible with published archives. Version is authenticated;
  // changing even a *supported* header version cannot reinterpret ciphertext.
  const headerFor=version=>({format:FORMAT,version,kdf:"PBKDF2-SHA256",iterations:ITER,cipher:"AES-256-GCM",
    ...(version===3?{feature:"selected-context"}:{})});
  const snapshotAAD=version=>enc.encode("Magpie Privacy Vault | snapshot | "+JSON.stringify(headerFor(version)));
  const reauthAAD = enc.encode("Magpie Privacy Vault | ephemeral reauthentication | v1");
  // Only the UI holds these envelopes, in volatile page memory. The prefix
  // identifies the type/version and the separate AAD prevents substituting
  // an archive or reauthentication payload encrypted by this same key.
  const scratchPrefix="mpv-scratch:1:";
  const scratchAAD=enc.encode("Magpie Privacy Vault | transient form draft | "+scratchPrefix);
  const scratchChars=scratchPrefix.length+16+1+4*Math.ceil((limits.scratchBytes+16)/3);
  const scratchUTF8=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
  const E = (code) => { const error = new Error(code); error.code=code; throw error; };
  const good = (v, code="INVALID_INPUT") => { if(!v) E(code); };
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const dict = o => o !== null && typeof o === "object" && !Array.isArray(o);
  function schema(o, required, optional=[], code="INVALID_INPUT") {
    good(dict(o),code);
    const fields=Object.keys(o);
    good(fields.length<=required.length+optional.length && fields.every(k=>required.includes(k)||optional.includes(k)) && required.every(k=>own(o,k)),code);
  }
  const cleanUnicode = s => !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(s);
  function pass(s) {
    good(typeof s==="string" && s.length<=2*limits.maxPassChars && cleanUnicode(s),"PASSPHRASE");
    const n=Array.from(s).length;
    good(n>=limits.minPassChars && n<=limits.maxPassChars,"PASSPHRASE");
    return s; // Deliberately no trimming or normalization.
  }
  function label(s,max) {
    good(typeof s==="string" && s.length<=2*max && cleanUnicode(s) && s.trim().length>0 && Array.from(s).length<=max && !/[\u0000-\u001F\u007F]/u.test(s));
    return s;
  }
  function value(s) {
    good(typeof s==="string" && s.length>0 && s.length<=limits.valueBytes && cleanUnicode(s) && enc.encode(s).byteLength<=limits.valueBytes);
    return s;
  }
  function review(o) {
    schema(o,["status","note"]);
    good(o.status==="pending" || o.status==="reviewed");
    const s=o.note,max=limits.reviewNoteChars;
    good(typeof s==="string" && s.length<=2*max && cleanUnicode(s) && Array.from(s).length<=max &&
      !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(s));
    return {status:o.status,note:s}; // Detached copy; no retained input reference.
  }
  // UTF-16 offsets match textarea.selectionStart/End. Never infer an occurrence,
  // normalize text or silently retain stale provenance after an edit.
  function context(o,original) {
    schema(o,["text","start","end"],[],"INVALID_CONTEXT");
    const {text,start,end}=o;
    good(typeof original==="string" && typeof text==="string" &&
      text.length<=limits.contextBytes && cleanUnicode(text) &&
      enc.encode(text).byteLength<=limits.contextBytes,"INVALID_CONTEXT");
    good(Number.isSafeInteger(start) && Number.isSafeInteger(end) &&
      start>=0 && start<end && end<=text.length,"INVALID_CONTEXT");
    // A boundary immediately before a low surrogate splits a valid pair.
    const split=i=>{const u=text.charCodeAt(i);return u>=0xDC00 && u<=0xDFFF;};
    good(!split(start) && !split(end) && text.slice(start,end)===original &&
      (/\S/u.test(text.slice(0,start)) || /\S/u.test(text.slice(end))),"INVALID_CONTEXT");
    return {text,start,end};
  }
  function tags(a) {
    good(Array.isArray(a) && a.length<=limits.tags);
    const out=Array.from(a,s=>label(s,limits.tagChars));
    good(new Set(out).size===out.length);
    return out;
  }
  function stamp(s) {
    good(typeof s==="string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s),"ARCHIVE_FORMAT");
    const n=Date.parse(s);
    good(Number.isFinite(n)&&new Date(n).toISOString()===s,"ARCHIVE_FORMAT");
  }
  function validateRecord(r,version) {
    schema(r,["id","label","kind","tags","value","createdAt","updatedAt","deletedAt"],version===3?["review","context"]:version===2?["review"]:[],"ARCHIVE_FORMAT");
    good(typeof r.id==="string" && /^[0-9a-f]{32}$/.test(r.id),"ARCHIVE_FORMAT");
    label(r.label, limits.labelChars); label(r.kind, limits.kindChars); tags(r.tags);
    const isCase=own(r,"review");
    if(isCase) review(r.review);
    if(own(r,"context")) {
      good(isCase,"INVALID_CONTEXT");
      context(r.context,r.value);
    }
    // null is an explicit absence, never a valid substitute in an ordinary record.
    if(!isCase || r.value!==null) value(r.value);
    stamp(r.createdAt); stamp(r.updatedAt); if(r.deletedAt!==null) stamp(r.deletedAt);
    return r;
  }
  function ready() {
    if(!web || !web.subtle || typeof web.getRandomValues!=="function") E("CRYPTO_UNAVAILABLE");
  }
  function random(n) { return web.getRandomValues(new Uint8Array(n)); }
  function id() { return Array.from(random(16),b=>b.toString(16).padStart(2,"0")).join(""); }
  function b64(bytes) {
    let s="";
    for(let i=0;i<bytes.length;i+=16384) s+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(s);
  }
  function unb64(s,min,max) {
    if(typeof s!=="string" || s.length<4*Math.ceil(min/3) || s.length>4*Math.ceil(max/3) || s.length%4!==0) E("ARCHIVE_FORMAT");
    let raw;
    try { raw=atob(s); } catch { E("ARCHIVE_FORMAT"); }
    good(raw.length>=min && raw.length<=max && btoa(raw)===s,"ARCHIVE_FORMAT");
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    return bytes;
  }
  async function derive(password,salt) {
    const p=enc.encode(pass(password));
    try {
      const base=await web.subtle.importKey("raw",p,"PBKDF2",false,["deriveKey"]);
      return await web.subtle.deriveKey({name:"PBKDF2",salt,iterations:ITER,hash:"SHA-256"},base,
        {name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
    } finally { p.fill(0); }
  }
  function aead(iv,aad) { return {name:"AES-GCM",iv,additionalData:aad,tagLength:128}; }
  async function proof(key) {
    const nonce=random(12);
    const token=await web.subtle.encrypt(aead(nonce,reauthAAD),key,new Uint8Array(0));
    return {nonce,token};
  }
  // Includes the empty object/array overhead and a separator per record.
  // Reserve enough space to trash any active row, even at the byte quota.
  // The limit counts JSON bytes including escapes, not just value lengths.
  const emptySize=enc.encode('{"schema":1,"records":[]}').length;
  const recordSize = r => enc.encode(JSON.stringify(r)).length + (r.deletedAt===null ? 22 : 0);
  function metadata(r) {
    const {id,label,kind,tags,createdAt,updatedAt,deletedAt}=r;
    return {id,label,kind,tags:tags.slice(),createdAt,updatedAt,deletedAt,
      hasOriginal:r.value!==null,hasContext:own(r,"context"),review:own(r,"review")?{...r.review}:null};
  }
  function session(key,salt,check,items) {
    const rows=new Map();
    let total=emptySize,epoch=0,rev=0,busy=false;
    for(const r of items) {
      good(!rows.has(r.id),"ARCHIVE_FORMAT");
      total+=recordSize(r)+(rows.size?1:0);
      good(total<=limits.plainBytes,"ARCHIVE_LIMIT");
      rows.set(r.id,r);
    }
    items=null;
    function active() { if(!key) E("LOCKED"); }
    function available() { active(); if(busy) E("BUSY"); }
    function liveEpoch(e) { active(); if(e!==epoch) E("CHANGED"); }
    function get(i) { const r=rows.get(i); if(!r) E("NOT_FOUND"); return r; }
    function write(r) {
      validateRecord(r,3);
      const old=rows.get(r.id);
      if(!old && rows.size>=limits.records) E("ARCHIVE_LIMIT");
      const n=total+(old?-recordSize(old):(rows.size?1:0))+recordSize(r);
      good(n<=limits.plainBytes,"ARCHIVE_LIMIT");
      total=n;rows.set(r.id,r);rev++;
    }
    function mark(i,del) {
      available();
      const r=get(i); if((r.deletedAt!==null)===del) E("RECORD_STATE");
      const t=new Date().toISOString();write({...r,updatedAt:t,deletedAt:del?t:null});
    }
    async function authenticate(pwd,e) {
      const current=check, currentSalt=salt;
      const candidate=await derive(pwd,currentSalt);
      liveEpoch(e);
      try { await web.subtle.decrypt(aead(current.nonce,reauthAAD),candidate,current.token); }
      catch { E("AUTH_FAILED"); }
      liveEpoch(e);
    }
    return Object.freeze({
      list() { available();return Array.from(rows.values(),metadata); },
      add(input) {
        available();schema(input,["label","kind"],["tags","value","review","context"]);
        const isCase=own(input,"review");
        good(isCase || own(input,"value"));
        const details=isCase?{review:review(input.review)}:{};
        const original=isCase && (!own(input,"value") || input.value===null)?null:value(input.value);
        if(own(input,"context")) {
          good(isCase,"INVALID_CONTEXT");
          if(input.context!==null) details.context=context(input.context,original);
        }
        let i=id();while(rows.has(i)) i=id();
        const t=new Date().toISOString();
        write({id:i,label:label(input.label,limits.labelChars),kind:label(input.kind,limits.kindChars),
          value:original,tags:tags(own(input,"tags")?input.tags:[]),createdAt:t,updatedAt:t,deletedAt:null,...details});
        return i;
      },
      update(i,input) {
        available();const r=get(i);if(r.deletedAt!==null) E("RECORD_STATE");
        schema(input,[],["label","kind","value","tags","review","context"]);good(Object.keys(input).length>0);
        const next={...r};
        if(own(input,"review")) {
          if(!own(r,"review")) E("RECORD_STATE"); // Do not relabel legacy notes as findings.
          next.review=review(input.review);
        }
        if(own(input,"label")) next.label=label(input.label,limits.labelChars);
        if(own(input,"kind")) next.kind=label(input.kind,limits.kindChars);
        if(own(input,"tags")) next.tags=tags(input.tags);
        if(own(input,"value")) next.value=value(input.value);
        if(own(input,"context")) {
          good(own(r,"review"),"INVALID_CONTEXT");
          if(input.context===null) delete next.context;
          else next.context=context(input.context,next.value);
        }
        // write validates the resulting pair before touching the current row,
        // including when a caller changed the original but omitted context.
        next.updatedAt=new Date().toISOString();write(next);
      },
      forgetOriginal(i) {
        available();const r=get(i);
        if(r.deletedAt!==null || !own(r,"review")) E("RECORD_STATE");
        if(r.value===null) E("NO_ORIGINAL");
        const next={...r,value:null,updatedAt:new Date().toISOString()};
        delete next.context;
        write(next);
      },
      trash(i) { mark(i,true); },restore(i) { mark(i,false); },
      purge(i) {
        available();const r=get(i);if(r.deletedAt===null) E("RECORD_STATE");
        rows.delete(i);total-=recordSize(r)+(rows.size?1:0);rev++;
      },
      async reveal(i,pwd) {
        available();const r=get(i),e=epoch;if(r.deletedAt!==null) E("RECORD_STATE");
        if(r.value===null) E("NO_ORIGINAL");
        await authenticate(pwd,e);
        available();liveEpoch(e);if(rows.get(i)!==r) E("CHANGED");
        return r.value;
      },
      async revealContext(i,pwd) {
        available();const r=get(i),e=epoch;if(r.deletedAt!==null) E("RECORD_STATE");
        if(!own(r,"context")) E("NO_CONTEXT");
        await authenticate(pwd,e);
        available();liveEpoch(e);if(rows.get(i)!==r) E("CHANGED");
        return {...r.context};
      },
      async sealScratch(text) {
        available();const e=epoch;
        good(typeof text==="string","INVALID_INPUT");
        good(text.length<=limits.scratchBytes,"ARCHIVE_LIMIT");
        good(cleanUnicode(text),"INVALID_INPUT");
        const plain=enc.encode(text);
        try {
          good(plain.length<=limits.scratchBytes,"ARCHIVE_LIMIT");
          const iv=random(12);
          const cipher=await web.subtle.encrypt(aead(iv,scratchAAD),key,plain);
          available();liveEpoch(e);
          return scratchPrefix+b64(iv)+":"+b64(new Uint8Array(cipher));
        } finally { plain.fill(0); }
      },
      async openScratch(envelope) {
        available();const e=epoch;
        good(typeof envelope==="string" && envelope.length<=scratchChars,"ARCHIVE_LIMIT");
        good(envelope.startsWith(scratchPrefix) && envelope[scratchPrefix.length+16]===":","ARCHIVE_FORMAT");
        const iv=unb64(envelope.slice(scratchPrefix.length,scratchPrefix.length+16),12,12);
        const cipher=unb64(envelope.slice(scratchPrefix.length+17),16,limits.scratchBytes+16);
        let plain;
        try {plain=new Uint8Array(await web.subtle.decrypt(aead(iv,scratchAAD),key,cipher));}
        catch {available();liveEpoch(e);E("AUTH_FAILED");}
        try {available();liveEpoch(e);return scratchUTF8.decode(plain);}
        finally {plain.fill(0);}
      },
      async export() {
        available();const e=epoch,v=rev,iv=random(12),saltText=b64(salt);
        const records=Array.from(rows.values());
        const version=records.some(r=>own(r,"context"))?3:records.some(r=>own(r,"review"))?2:1;
        const plain=enc.encode(JSON.stringify({schema:version,records}));
        try {
          good(plain.length<=limits.plainBytes,"ARCHIVE_LIMIT");
          const cipher=await web.subtle.encrypt(aead(iv,snapshotAAD(version)),key,plain);
          available();liveEpoch(e);if(v!==rev) E("CHANGED");
          return JSON.stringify({...headerFor(version),salt:saltText,iv:b64(iv),ct:b64(new Uint8Array(cipher))});
        } finally { plain.fill(0); }
      },
      async changePassphrase(oldPwd,newPwd) {
        available();pass(newPwd);const e=epoch;busy=true;
        try {
          await authenticate(oldPwd,e);
          const nextSalt=random(16), next=await derive(newPwd,nextSalt), nextCheck=await proof(next);
          liveEpoch(e);key=next;salt=nextSalt;check=nextCheck;epoch++;rev++;
        } finally {busy=false;}
      },
      lock() { epoch++;rev++;rows.clear();total=emptySize;key=null;salt=null;check=null; }
    });
  }
  async function create(password) {
    ready();
    const salt=random(16),key=await derive(password,salt);
    return session(key,salt,await proof(key),[]);
  }
  async function open(text,password) {
    ready();
    good(typeof text==="string" && text.length>0 && text.length<=limits.envelopeChars,"ARCHIVE_LIMIT");
    let doc;try {doc=JSON.parse(text);} catch {E("ARCHIVE_FORMAT");}
    good(dict(doc) && own(doc,"version") && (doc.version===1 || doc.version===2 || doc.version===3),"ARCHIVE_FORMAT");
    const fixed=headerFor(doc.version);
    schema(doc,[...Object.keys(fixed),"salt","iv","ct"],[],"ARCHIVE_FORMAT");
    for(const k of Object.keys(fixed)) good(doc[k]===fixed[k],"ARCHIVE_FORMAT");
    const salt=unb64(doc.salt,16,16),iv=unb64(doc.iv,12,12);
    const cipher=unb64(doc.ct,16,limits.plainBytes+16);
    const key=await derive(password,salt);
    let plain;
    try {plain=new Uint8Array(await web.subtle.decrypt(aead(iv,snapshotAAD(doc.version)),key,cipher));}
    catch {E("AUTH_FAILED");}
    let payload;
    try {
      payload=JSON.parse(dec.decode(plain));
      schema(payload,["schema","records"],[],"ARCHIVE_FORMAT");
      good(payload.schema===doc.version && Array.isArray(payload.records) && payload.records.length<=limits.records,"ARCHIVE_FORMAT");
      for(const row of payload.records) validateRecord(row,doc.version);
      if(doc.version===3) good(payload.records.some(r=>own(r,"context")),"ARCHIVE_FORMAT");
    } catch {E("ARCHIVE_FORMAT");} finally {plain.fill(0);}
    return session(key,salt,await proof(key),payload.records);
  }
  Object.defineProperty(globalThis,"VaultCrypto",{value:Object.freeze({create,open,limits}),configurable:false,writable:false});
})();
