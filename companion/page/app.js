// No automatic imports, host reads, storage, telemetry or original-value access.
// Raw input is consumed only by the submit action; only projected reports survive.
(() => {
  "use strict";
  const id = k => document.getElementById(k);
  const word = {
    title:["Vault inspector","档案诊断台"],language:["Language","语言"],auto:["Follow Magpie","跟随 Magpie"],
    intro:["Inspect one aggregate report or compare two. This page does not connect to your archive.","检查一份汇总报告，或对比两份报告。本页不会连接档案库。"],
    step1:["01 / INPUT","01 / 报告输入"],step2:["02 / RESULTS","02 / 诊断结果"],input:["Report input","输入报告"],private:["Local only","仅本地处理"],
    command:["Run on a host with Privacy Vault V4","在装有隐私档案库 V4 的主机上运行"],
    warning:["Paste only this command’s JSON output, not an archive, a passphrase or an original value. No files are opened.","仅粘贴上述命令输出的 JSON，不要粘贴档案文件、口令或敏感原文。本页不会打开文件。"],
    current:["Current report","当前报告"],baseline:["Baseline report (optional)","基准报告（可选）"],inspect:["Inspect reports","检查报告"],sample:["Try sample data","试用示例数据"],clear:["Clear","清空"],
    resultsTitle:["Report summary","报告摘要"],footer:["This companion cannot browse records, reveal originals or test backups. Use the native vault and its CLI for those operations.","本插件不能浏览档案条目、查看敏感原文或测试备份。此类操作请使用原生档案库及其命令行。"],
    empty:["No report loaded. Paste the CLI output above, or choose “Try sample data” to see a comparison.","尚未载入报告。请粘贴命令输出，或选择「试用示例数据」查看对比效果。"],
    none:["No date reported","无日期"], yes:["Yes","是"], no:["No","否"], enabled:["Enabled","已开启"],off:["Off","已关闭"],
    phantom:["Synthetic sample","合成示例"], pasted:["Pasted report","已粘贴报告"], valid:["Report loaded. Pasted text removed.","报告已载入，粘贴的原始文本已清除。"], demo:["Showing two fictional reports. No archive was read.","正在展示两份虚构报告，未读取档案。"],
    reset:["Input and results cleared.","输入和结果已清空。"], badCurrent:["Current input is not a supported doctor report (16 KiB maximum). Both inputs and prior results were cleared.","当前输入不是受支持的诊断报告（上限 16 KiB）。已清空两处输入及之前的结果。"],
    badBase:["Baseline input is not a supported doctor report (16 KiB maximum). Both inputs and prior results were cleared.","基准输入不是受支持的诊断报告（上限 16 KiB）。已清空两处输入及之前的结果。"],
    integrity:["Reported integrity","报告中的完整性"],configured:["Vault configured","档案库已配置"],captureEnabled:["Automatic capture","自动归档"], ok:["Check passed","检查通过"],failed:["Check failed","检查失败"],not_checked:["Not checked","未检查"],
    active:["Active entries","归档条目"],trashed:["Recycle bin","回收站条目"],schema:["Schema version","架构版本"],approxDatabaseBytes:["Database bytes (approx.)","数据库大小（约，字节）"],reusableBytes:["Reusable bytes","可复用空间（字节）"],oldest:["Oldest entry (UTC)","最早条目（UTC）"],newest:["Newest entry (UTC)","最新条目（UTC）"],
    comparison:["Current minus baseline; positive means larger, not necessarily better.","差值为当前减去基准。正数仅表示增加，不代表改善。"],solo:["A single report is shown. Add a baseline to calculate change.","当前显示一份报告。加入基准报告即可计算变化。"],
    measure:["Measure","指标"],now:["Current","当前"],before:["Baseline","基准"],change:["Change","变化"],same:["Same","相同"],changed:["Changed","已变化"],
    note:["Reported values only. Database bytes are approximate. An integrity check is not a test restore or a passphrase check.","仅显示报告所述数据；数据库大小为估算值。完整性检查不能代替恢复测试，也不能验证口令。"],
  };
  const boolKeys = ["configured","captureEnabled"];
  const countKeys = ["active","trashed","schema","approxDatabaseBytes","reusableBytes"];
  const dateKeys = ["oldest","newest"];
  const integrityStates = new Set(["ok","failed","not_checked"]);
  let lang = "en", hostLang = navigator.language, state = null, notice = "";
  const t = k => word[k][lang === "zh" ? 1 : 0];
  const elem = (tag,text,cls) => { const e=document.createElement(tag); if(text!==undefined)e.textContent=text; if(cls)e.className=cls; return e; };
  function report(raw) {
    if (!raw || raw.length > 16384 || new TextEncoder().encode(raw).length > 16384) throw Error();
    const o=JSON.parse(raw);
    if (!o || typeof o!=="object" || Array.isArray(o)) throw Error();
    const r=Object.create(null);
    for (const key of boolKeys) {
      if (!Object.hasOwn(o,key) || typeof o[key]!=="boolean") throw Error();
      r[key]=o[key];
    }
    for (const key of countKeys) {
      if (!Object.hasOwn(o,key) || !Number.isSafeInteger(o[key]) || o[key]<0) throw Error();
      r[key]=o[key];
    }
    if (r.reusableBytes>r.approxDatabaseBytes || !Object.hasOwn(o,"integrity") || !integrityStates.has(o.integrity)) throw Error();
    r.integrity=o.integrity;
    for (const key of dateKeys) {
      if (!Object.hasOwn(o,key)) {r[key]=null;continue;}
      // Go's doctor produces UTC RFC3339Nano. Reject normalization of bad dates.
      const s=o[key];
      if (typeof s!=="string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(s)) throw Error();
      const whole=s.slice(0,19), ms=Date.parse(whole+"Z");
      if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,19)!==whole) throw Error();
      r[key]=s;
    }
    return r;
  }
  function value(r,key) {
    if (key==="integrity") return t(r.integrity);
    if (key==="configured") return t(r.configured?"yes":"no");
    if (key==="captureEnabled") return t(r.captureEnabled?"enabled":"off");
    if (dateKeys.includes(key)) return r[key]===null?t("none"):r[key];
    return r[key].toLocaleString(lang==="zh"?"zh-CN":"en-US");
  }
  function draw() {
    const target=id("results"),badge=id("badge");
    target.replaceChildren(); badge.hidden=!state; badge.textContent=state?t(state.sample?"phantom":"pasted"):"";
    id("status").textContent=notice?t(notice):"";
    if (!state) {target.append(elem("p",t("empty"),"empty"));return;}
    const {now,base}=state, tiles=elem("div",undefined,"tiles");
    for (const k of ["integrity","configured","captureEnabled"]) {
      const tile=elem("div",undefined,"tile");tile.append(elem("span",t(k)),elem("b",value(now,k)));tiles.append(tile);
    }
    const table=elem("table"),cap=elem("caption",t(base?"comparison":"solo"));table.append(cap);
    const h=table.createTHead().insertRow();
    for (const label of base?["measure","before","now","change"]:["measure","now"]) {
      const c=elem("th",t(label));c.scope="col";h.append(c);
    }
    const tbody=table.createTBody();
    for (const k of [...countKeys,...(base?["configured","captureEnabled","integrity"]:[]),...dateKeys]) {
      const tr=tbody.insertRow(),name=elem("th",t(k));name.scope="row";tr.append(name);
      if(base)tr.insertCell().textContent=value(base,k);
      tr.insertCell().textContent=value(now,k);
      if(base) {
        const delta=countKeys.includes(k)?now[k]-base[k]:null;
        tr.insertCell().textContent=delta===null?t(now[k]===base[k]?"same":"changed"):(delta>0?"+":"")+delta.toLocaleString(lang==="zh"?"zh-CN":"en-US");
      }
    }
    target.append(tiles,table,elem("p",t("note"),"small"));
  }
  function paint() {
    const chosen=id("locale").value;
    lang=(chosen==="auto"?String(hostLang||"en"):chosen).toLowerCase().startsWith("zh")?"zh":"en";
    document.documentElement.lang=lang==="zh"?"zh-CN":"en";
    document.title=t("title");
    document.querySelectorAll("[data-i]").forEach(e=>{e.textContent=t(e.dataset.i);});
    draw();
  }
  function emptyInputs(){id("current").value="";id("baseline").value="";}
  id("inspect").addEventListener("click",()=>{
    let which="badCurrent";state=null;
    try{
      const now=report(id("current").value);which="badBase";
      const input=id("baseline").value;
      const base=input===""?null:report(input);
      state={now,base,sample:false};notice="valid";
    }catch{notice=which;}
    finally{emptyInputs();draw();}
  });
  id("sample").addEventListener("click",()=>{
    emptyInputs();
    const base={configured:true,captureEnabled:false,active:12,trashed:2,schema:1,approxDatabaseBytes:98304,reusableBytes:4096,integrity:"not_checked",oldest:"2026-01-01T08:00:00Z",newest:"2026-01-09T08:00:00Z"};
    state={base,now:{...base,active:18,trashed:1,captureEnabled:true,approxDatabaseBytes:114688,reusableBytes:8192,integrity:"ok",newest:"2026-01-12T08:00:00Z"},sample:true};
    notice="demo";draw();
  });
  function reset(){state=null;emptyInputs();notice="reset";draw();}
  id("clear").addEventListener("click",reset);
  window.addEventListener("pagehide",reset);
  id("locale").addEventListener("change",paint);
  paint();
  // Only the stock bridge's ready/theme protocol is used. No read permissions.
  if (window.magpie) {
    const sync=theme=>{hostLang=theme?.lang||navigator.language;paint();};
    window.magpie.onTheme(sync);
    window.magpie.ready.then(sync).catch(()=>{ /* manual language still works */ });
  }
})();
