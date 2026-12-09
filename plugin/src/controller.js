(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const hide = (id, flag = true) => { el(id).hidden = flag; };
  const set = (id, str) => { el(id).textContent = str; };
  const PAGE = 25, IDLE_MS = 5 * 60 * 1000;
  const allowedKinds = ["contact", "note", "identifier", "other"];
  const mag = window.magpie;
  const canCrypto = !!window.VaultCrypto && !!window.crypto?.subtle;
  const localHost = ["localhost","127.0.0.1","[::1]","wails.localhost"].includes(location.hostname.toLowerCase());
  const usable = canCrypto && localHost;
  const utf8 = new TextEncoder();
  let session = null, selected = null, page = 0, recycle = false, busy = false;
  let dirty = false, localKnown = false, stored = null, unlockedFromLocal = false;
  let volatileDraft = null, lockQueued = false, sealing = false, queuedForm = null, formBaseline = "";
  let recoveryForm = null, verifyNote = null;
  let notice = null, noticeTimer, secretTimer, idleTimer, revealEpoch = 0;
  let zh = /^zh/i.test(navigator.language), languageOverride = false;
  const t = (a,b) => zh ? a : b;
  const kind = k => ({contact:t("联系信息","Contact"),note:t("私密笔记","Private note"),
    identifier:t("标识信息","Identifier"),other:t("其他","Other")})[k] || k;
  const speak = (a,b,sticky=false) => {
    clearTimeout(noticeTimer);
    notice=[a,b]; set("notice",t(a,b));
    if(!sticky) noticeTimer=setTimeout(()=>{notice=null;set("notice","");},6000);
    const dialog=document.querySelector("dialog[open]");
    if (dialog) {
      let status=dialog.querySelector(".dialog-feedback");
      if(!status) { status=node("p","hint dialog-feedback"); status.setAttribute("role","status"); dialog.firstElementChild.append(status); }
      status.textContent=t(a,b);
    }
  };
  const generic = e => {
    if (e?.code === "ARCHIVE_LIMIT") {
      return speak("档案超过容量限制。请拆分档案。","Archive exceeds its limits. Split it into smaller archives.");
    }
    if (e?.code === "AUTH_FAILED") return speak("口令不正确，或加密副本已经损坏。","Wrong passphrase or damaged encrypted copy.");
    if (e?.code === "PASSPHRASE") return speak("请输入 12 至 256 个字符的口令。","Enter a passphrase of 12 to 256 characters.");
    speak("操作未完成。请确认输入长度、口令或档案格式，再试一次。","Operation not completed. Check input length, passphrase or archive format and retry.");
  };
  function lang() {
    document.documentElement.lang = zh ? "zh-CN" : "en";
    if (notice) set("notice",t(...notice));
    if (verifyNote) set("verify-result",t(...verifyNote));
    for (const option of document.querySelectorAll("option[data-en][data-zh]")) option.textContent=zh?option.dataset.zh:option.dataset.en;
    if (el("query").dataset.enPlaceholder) el("query").placeholder=zh?el("query").dataset.zhPlaceholder:el("query").dataset.enPlaceholder;
    if(!busy) render();
  }
  const profile = window.VaultProfileStore.create({
    getOptions:async()=>{
      if(!localHost || !mag?.options) throw Error("no options bridge");
      await mag.ready;
      return mag.options.get();
    },
    setOptions:async payload=>mag.options.set(payload),
  });
  async function refresh() {
    try {
      stored=await profile.read();
      localKnown=true;
    } catch {
      localKnown=false;
    }
    if (el("new-panel") && stored && !session) el("new-panel").open=false;
    if(!busy) render();
  }
  const confirmAction = (title, content) => {
    set("confirm-title",title);
    set("confirm-message",content);
    const dialog = el("confirm-dialog");
    dialog.returnValue = "";
    dialog.showModal();
    return new Promise(resolve => dialog.addEventListener("close",() => resolve(dialog.returnValue === "yes"),{once:true}));
  };
  function node(tag, cls, str) {
    const x = document.createElement(tag);
    if (cls) x.className = cls;
    if (str != null) x.textContent = str;
    return x;
  }
  function action(label, mode, id) {
    const b = node("button","secondary",label); b.type = "button";
    b.dataset.action = mode; if(id) b.dataset.id = id;
    return b;
  }
  const dtime = v => {
    try { return new Intl.DateTimeFormat(zh?"zh-CN":"en",{dateStyle:"medium",timeStyle:"short"}).format(new Date(v)); }
    catch { return ""; }
  };
  function conceal() {
    revealEpoch++;
    clearTimeout(secretTimer);
    set("secret-output","");
    hide("secret-output");
    el("reveal-pass").value = "";
  }
  function detail(meta) {
    const area = el("detail");
    area.replaceChildren();
    if (!meta) {
      area.append(node("p","muted",t("选择记录，查看或编辑其详情。","Select a record to see or edit its details.")));
      return;
    }
    const head = node("div","detail-head");
    const heading=node("h2","",meta.label);
    heading.tabIndex=-1;
    head.append(node("span","badge",kind(meta.kind)), heading);
    const body = node("div","stack");
    body.append(node("p","muted",t("最近更新：","Updated: ")+dtime(meta.updatedAt)));
    if(meta.tags.length) {
      const tags = node("div","actions");
      for(const tag of meta.tags) tags.append(node("span","badge",tag));
      body.append(tags);
    }
    const actions = node("div","actions");
    if (!meta.deletedAt) {
      actions.append(action(t("验证口令后查看原文","Verify to reveal"),"reveal",meta.id),
        action(t("编辑","Edit"),"edit",meta.id),action(t("移入回收站","Move to trash"),"trash",meta.id));
    } else {
      actions.append(action(t("恢复","Restore"),"restore",meta.id),action(t("永久删除","Delete permanently"),"purge",meta.id));
    }
    area.append(head,body,actions);
  }
  function render() {
    const protectedView = !session || lockQueued || sealing || offscreen();
    hide("gate",!protectedView); hide("workspace",protectedView);
    hide("draft-panel",!volatileDraft || sealing);
    hide("local-panel",!stored || !!volatileDraft || sealing || lockQueued);
    hide("new-panel",!!volatileDraft || sealing || lockQueued);
    hide("import-panel",!!volatileDraft || sealing || lockQueued);
    if (el("local-status")) set("local-status",sealing || lockQueued ? t("正在加密并锁定…","Protecting the workspace…") : stored ? t("已找到本机加密档案。","Encrypted archive found in this profile.") :
      localKnown ? t("本机尚未保存档案。","No archive saved in this profile.") :
      t("无法读取本机存储；仍可手动导入加密副本。","Local storage is unavailable; encrypted copies can still be imported."));
    if (protectedView) {
      el("rows").replaceChildren(); detail(null);
      for(const id of ["counts","pager","vault-status"]) set(id,"");
      return;
    }
    el("save").disabled = !localKnown || busy;
    const size=stored ? (utf8.encode(stored).length/1024).toFixed(1) : null;
    set("vault-status",(dirty ? t("有未保存修改","Unsaved changes") :
      unlockedFromLocal ? t("已从本机存档打开","Opened from local archive") : t("未在本机归档","Not saved to this profile")) +
      (size && unlockedFromLocal ? t(` · 本机密文 ${size} KiB`,` · ${size} KiB encrypted locally`) : ""));
    const all = session.list();
    const query = el("query").value.trim().toLocaleLowerCase();
    const type = el("kind-filter").value;
    const matches = all.filter(x => (!!x.deletedAt === recycle) &&
      (!type || type==="all" || x.kind === type) &&
      (!query || [x.label,x.kind,kind(x.kind),...x.tags].some(s=>s.toLocaleLowerCase().includes(query))));
    const sort = el("sort").value;
    matches.sort((a,b) => sort==="label" ? a.label.localeCompare(b.label) :
      sort==="created" ? b.createdAt.localeCompare(a.createdAt) : b.updatedAt.localeCompare(a.updatedAt));
    const pages = Math.max(1,Math.ceil(matches.length/PAGE));
    page = Math.max(0,Math.min(page,pages-1));
    const rows = el("rows"); rows.replaceChildren();
    if (!matches.length) rows.append(node("p","muted",query ?
      t("没有符合条件的记录。","No records match this search.") :
      recycle ? t("回收站为空。","Trash is empty.") : t("还没有记录。从新建开始。","No records yet. Add one to get started.")));
    for (const x of matches.slice(PAGE*page,PAGE*(page+1))) {
      const row = action("", "select", x.id);
      row.className="record";
      row.setAttribute("aria-pressed",String(selected===x.id));
      row.append(node("span","record-name",x.label),node("span","badge",kind(x.kind)),
        node("span","record-meta",dtime(x.updatedAt)));
      rows.append(row);
    }
    el("prev").disabled = page<=0;
    el("next").disabled = page>=pages-1;
    set("pager",t("第 ","Page ")+(page+1)+" / "+pages);
    const trashed = all.filter(x=>x.deletedAt).length;
    set("counts",t(`有效 ${all.length-trashed} · 回收站 ${trashed}`,`${all.length-trashed} active · ${trashed} in trash`));
    el("active").setAttribute("aria-pressed",String(!recycle));
    el("trash").setAttribute("aria-pressed",String(recycle));
    detail(matches.find(x=>x.id===selected));
  }
  const offscreen=()=>document.hidden || mag?.visible===false;
  const scratchIds={
    editor:["entry-id","entry-label","entry-kind","entry-tags","entry-value"],
    "handoff-dialog":["handoff-label","handoff-kind","handoff-tags","handoff-value"],
  };
  function scratchForm() {
    for(const [dialog,fields] of Object.entries(scratchIds)) {
      if(!el(dialog).open) continue;
      const d={dialog,fields:fields.map(id=>el(id).value)};
      return JSON.stringify(d)===formBaseline ? null : d;
    }
    return null;
  }
  function rememberBaseline() {
    formBaseline="";
    const snapshot=scratchForm();
    formBaseline=snapshot ? JSON.stringify(snapshot) : "";
  }
  function restoreForm(draft) {
    if(!draft || !Object.hasOwn(scratchIds,draft.dialog)) return;
    const ids=scratchIds[draft.dialog];
    if(!Array.isArray(draft.fields) || draft.fields.length!==ids.length ||
      draft.fields.some(x=>typeof x!=="string")) return;
    if(draft.dialog==="editor") editor(draft.fields[0]||null);
    else handoff();
    ids.forEach((id,i)=>{el(id).value=draft.fields[i];});
  }
  function scrubWorkspace() {
    conceal();
    for(const d of document.querySelectorAll("dialog[open]")) d.close();
    for(const id of ["edit-form","handoff-form","rotate-form","reveal-form","verify-form"]) el(id).reset();
    el("query").value="";
    el("export-text").value="";
    set("verify-result",""); verifyNote=null;
    el("rows").replaceChildren();
    el("detail").replaceChildren();
    formBaseline="";
  }
  function idle() {
    clearTimeout(idleTimer);
    if (session && !lockQueued && !sealing) idleTimer=setTimeout(requestLock,IDLE_MS);
  }
  function requestLock() {
    clearTimeout(idleTimer);
    if(lockQueued || sealing || (!session && !busy)) return;
    lockQueued=true;
    try { queuedForm=session ? (recoveryForm || scratchForm()) : null; }
    finally {
      recoveryForm=null;
      scrubWorkspace();
      render();
    }
    if(!busy) void finishLock();
  }
  async function finishLock() {
    if(!lockQueued || busy || sealing) return;
    if(!session) {lockQueued=false;queuedForm=null;render();return;}
    sealing=true; render();
    let editorDraft=queuedForm; queuedForm=null;
    try {
      if(dirty || editorDraft || !unlockedFromLocal) {
        const scratch=editorDraft ? await session.sealScratch(JSON.stringify(editorDraft)) : null;
        const cipher=await session.export();
        volatileDraft={cipher,scratch,dirty,fromLocal:unlockedFromLocal,form:!!editorDraft};
      }
      session.lock(); session=null;
      selected=null; dirty=false; unlockedFromLocal=false;
      for(const f of document.querySelectorAll("form")) f.reset();
      speak(volatileDraft ? "已锁定，草稿已在当前页面加密。刷新会清除草稿。" : "已锁定。",
            volatileDraft ? "Vault locked. Draft sealed for this page session; reloading clears it." : "Vault locked.");
    } catch {
      // Browser crypto failure must never destroy uncommitted edits. Keep them
      // inaccessible while this frame is hidden, then let the owner retry.
      recoveryForm=editorDraft;
      speak("未能加密草稿，未清除已接受的修改。返回页面后请保存并重试锁定。",
            "Could not seal the draft. Applied changes were not discarded. Return, save, and retry locking.",true);
    } finally {
      editorDraft=null; sealing=false; lockQueued=false;
      if(offscreen() && session) { hide("workspace"); }
      else {render(); recoverVisible();}
      idle();
    }
  }
  function recoverVisible() {
    if(session && recoveryForm && !offscreen() && !lockQueued && !sealing) {
      const d=recoveryForm; recoveryForm=null; restoreForm(d);
    }
  }
  async function settle() {
    busy=false;
    if(lockQueued) await finishLock();
    else {render();idle();recoverVisible();}
  }
  function joined(s, persisted) {
    session=s; dirty=false; unlockedFromLocal=persisted; selected=null; page=0; recycle=false;
    el("query").value="";
    render(); idle();
  }
  function updated() { dirty=true; idle(); render(); }
  function form(id, run) {
    const f = el(id);
    const submit = async ev => {
      ev.preventDefault();
      if (busy || sealing || lockQueued || !usable || !f.reportValidity()) return;
      busy=true;
      try { await run(f); }
      catch(e) { generic(e); }
      finally { await settle(); }
    };
    // Magpie intentionally has no allow-forms. Input validation is local;
    // native submission is suppressed in this sandbox.
    f.addEventListener("submit",submit);
    f.addEventListener("click", ev => {
      const control=ev.target.closest('button, input[type="submit"]');
      if (control?.type==="submit" && control.form===f) submit(ev);
    });
    f.addEventListener("keydown", ev => {
      if (ev.key==="Enter" && !ev.isComposing && ev.target instanceof HTMLInputElement &&
          ["text","password","search"].includes(ev.target.type)) submit(ev);
    });
  }
  function click(id, run) {
    el(id).addEventListener("click", async () => {
      if (busy || sealing || lockQueued || !usable) return;
      busy=true;
      try { await run(); }
      catch(e) { generic(e); }
      finally { await settle(); }
    });
  }
  const value = id => el(id).value;
  form("new-form", async f => {
    const pass = value("new-pass"), repeat = value("confirm-pass");
    f.reset();
    if (pass!==repeat) return speak("两次口令不一致。","The passphrases do not match.");
    joined(await VaultCrypto.create(pass),false);
    speak("档案已创建。保存到本机或复制加密副本后，下次才能继续使用。","Archive created. Save it locally or keep an encrypted copy to reopen later.");
  });
  form("local-form",async f => {
    const pass=value("local-pass"); f.reset();
    const fresh = await profile.read();
    if (typeof fresh!=="string") return speak("找不到本机档案。请导入加密副本。","No local archive found. Import an encrypted copy.");
    stored=fresh;
    joined(await VaultCrypto.open(fresh,pass),true);
    speak("本机档案已解锁。","Local archive unlocked.");
  });
  form("open-form",async f => {
    const file=el("archive-file").files?.[0];
    const pass=value("open-pass"), pasted=value("import-text").trim();
    el("open-pass").value="";
    if (file && pasted) return speak("请选择文件或粘贴密文，二选一。","Choose one method: a file or pasted encrypted text.");
    if (file?.size>VaultCrypto.limits.envelopeChars) return speak("加密文件过大。","Encrypted file is too large.");
    const text=file ? (await file.text()).trim() : pasted;
    joined(await VaultCrypto.open(text,pass),false);
    f.reset();
    speak("已打开加密副本。只有明确保存才会更新本机档案。","Encrypted copy opened. It will not replace the local archive unless you save.");
  });
  const saveError = err => {
    if(err?.code==="PROFILE_STALE") return speak("本机档案已在另一个窗口更改。请先导出副本，再重新打开插件。",
      "The local archive changed in another window. Export a copy, then reopen the plugin.",true);
    if(err?.code==="PROFILE_LIMIT") return speak("超过本机保存容量。请复制加密副本，或将档案拆小。原本机档案未修改。",
      "Too large to save locally. Keep an encrypted copy or split the archive. The previous saved archive is unchanged.",true);
    return speak("未能确认保存。可先复制加密副本；请稍后重试。",
      "Save was not confirmed. Keep an encrypted copy and try again shortly.",true);
  };
  click("save",async () => {
    if (!session || !localKnown) return;
    if(!dirty && unlockedFromLocal) {
      try {
        if((await profile.read())!==stored) return saveError({code:"PROFILE_STALE"});
        if(!lockQueued) speak("已加密保存；没有新修改。","Encrypted snapshot saved; no new changes.");
      } catch(err) { saveError(err); }
      return;
    }
    const snap=await session.export();
    const request={expected:stored,envelope:snap};
    try {
      await profile.check(request);
      if (lockQueued) return;
      if (stored && !unlockedFromLocal &&
        !await confirmAction(t("替换本机档案？","Replace the local archive?"),
          t("此前本机存档将被覆盖。请先在另一处保留其加密副本。","This replaces the previous local snapshot. Keep a separate encrypted copy of it first."))) return;
      if (lockQueued) return;
      const saved=await profile.save(request);
      stored=saved.envelope; dirty=false; unlockedFromLocal=true;
      speak("已加密保存到此 Magpie 配置。仍建议另存加密副本。","Encrypted snapshot saved in this Magpie profile. Keep an encrypted backup too.");
    } catch(err) {saveError(err);}
  });
  click("lock",async () => requestLock());
  form("draft-form",async () => {
    if(!volatileDraft) return;
    const pass=el("draft-pass").value; el("draft-pass").value="";
    const draft=volatileDraft;
    const opened=await VaultCrypto.open(draft.cipher,pass);
    let editorDraft=null;
    try {
      editorDraft=draft.scratch ? JSON.parse(await opened.openScratch(draft.scratch)) : null;
    } catch(e) { opened.lock(); throw e; }
    volatileDraft=null;
    joined(opened,draft.fromLocal);
    dirty=draft.dirty;
    if(editorDraft) {
      if(lockQueued || offscreen()) { queuedForm=editorDraft; lockQueued=true; }
      else restoreForm(editorDraft);
    }
    speak("已恢复当前页面的草稿，尚未写入本机档案。","Page-session draft restored. It has not been written to the local archive.");
  });
  click("draft-discard",async () => {
    if(volatileDraft && await confirmAction(t("放弃当前加密草稿？","Discard this encrypted draft?"),
       t("已保存的档案不会改变；本次未保存的编辑不能再恢复。","Saved archives are unchanged; these unsaved edits cannot be recovered."))) {
      volatileDraft=null; el("draft-form").reset();
      speak("已放弃本次草稿。","This draft was discarded.");
    }
  });
  function editor(id) {
    const x=session.list().find(r=>r.id===id);
    el("edit-form").reset();
    el("entry-id").value=x?.id || "";
    el("entry-label").value=x?.label || "";
    el("entry-kind").value=x ? (allowedKinds.includes(x.kind) ? x.kind : "other") : "contact";
    el("entry-tags").value=x?.tags.join(", ") || "";
    el("entry-value").required=!x;
    el("editor").showModal();
    rememberBaseline();
  }
  click("add",async () => editor(null));
  form("edit-form",async f => {
    const id=value("entry-id"), original=value("entry-value");
    const patch={label:value("entry-label"),kind:value("entry-kind"),
      tags:[...new Set(value("entry-tags").split(/[,，]/u).map(s=>s.trim()).filter(Boolean))]};
    if (original || !id) patch.value=original;
    if (id) { session.update(id,patch); selected=id; }
    else { selected=session.add(patch); page=0; recycle=false; el("query").value=""; el("kind-filter").selectedIndex=0; }
    f.reset();
    el("editor").close(); updated();
    speak("记录已更新，尚未保存。","Record updated. Changes are not saved yet.");
  });
  function handoff() {
    el("handoff-form").reset();
    el("handoff-dialog").showModal();
    rememberBaseline();
  }
  click("handoff-open",async () => handoff());
  form("handoff-form",async f => {
    selected=session.add({label:value("handoff-label"),kind:value("handoff-kind"),
      tags:[...new Set(value("handoff-tags").split(/[,，]/u).map(x=>x.trim()).filter(Boolean))],
      value:value("handoff-value")});
    f.reset(); el("handoff-dialog").close();
    page=0; recycle=false; el("query").value=""; el("kind-filter").selectedIndex=0;
    updated();
    speak("已添加到工作区。请点击「保存到 Magpie」完成本机加密归档。",
      "Added to the workspace. Choose Save in Magpie to finish the encrypted archive.");
  });
  function clearVerify() { el("verify-form").reset(); set("verify-result",""); verifyNote=null; }
  click("verify-open",async () => { clearVerify();el("verify-dialog").showModal(); });
  form("verify-form",async () => {
    const file=el("verify-file").files?.[0], pasted=value("verify-text").trim(), pass=value("verify-pass");
    el("verify-pass").value="";
    set("verify-result",""); verifyNote=null;
    if(file && pasted) return speak("请选择文件或粘贴密文，二选一。","Choose one method: a file or pasted encrypted text.");
    if(file?.size>VaultCrypto.limits.envelopeChars) return speak("加密文件过大。","Encrypted file is too large.");
    const archive=file ? (await file.text()).trim() : pasted;
    const sample=await VaultCrypto.open(archive,pass);
    try {
      if(lockQueued || !el("verify-dialog").open) return;
      const meta=sample.list(), trashed=meta.filter(x=>x.deletedAt).length, active=meta.length-trashed;
      el("verify-form").reset();
      verifyNote=[`备份可解密：${active} 条有效，${trashed} 条在回收站。当前档案未改变。`,
        `Backup decrypts: ${active} active, ${trashed} in trash. The current archive is unchanged.`];
      set("verify-result",t(...verifyNote));
    } finally {sample.lock();}
  });
  form("reveal-form",async () => {
    const id=selected, pass=value("reveal-pass"), epoch=++revealEpoch;
    el("reveal-pass").value="";
    const secret=await session.reveal(id,pass);
    if (id!==selected || revealEpoch!==epoch || !el("reveal-dialog").open ||
      document.hidden || mag?.visible===false) return;
    set("secret-output",secret); hide("secret-output",false);
    clearTimeout(secretTimer);
    secretTimer=setTimeout(() => { conceal(); el("reveal-dialog").close(); },15000);
    speak("原文显示 15 秒，按 Esc 立即隐藏。","Original visible for 15 seconds. Press Escape to hide it now.");
  });
  click("export",async () => {
    const snapshot=await session.export();
    el("export-text").value=snapshot;
    el("export-dialog").showModal();
  });
  if(el("copy-export")) el("copy-export").addEventListener("click", () => {
    el("export-text").focus(); el("export-text").select();
    speak("已选中密文。按 Ctrl+C 或 ⌘C 复制。","Encrypted text selected. Press Ctrl+C or ⌘C to copy.");
  });
  const clearExport=()=>{el("export-text").value="";};
  if(el("export-done")) el("export-done").addEventListener("click",()=>{clearExport();el("export-dialog").close();});
  el("export-dialog").addEventListener("cancel",clearExport);
  el("export-dialog").addEventListener("close",clearExport);
  click("rotate",async () => { el("rotate-form").reset(); el("rotate-dialog").showModal(); });
  form("rotate-form",async f=>{
    const previous=value("old-pass"), next=value("next-pass"), repeat=value("repeat-pass");
    f.reset();
    if (next!==repeat) return speak("两次新口令不一致。","The new passphrases do not match.");
    await session.changePassphrase(previous,next);
    el("rotate-dialog").close(); updated();
    speak("口令已更换。请重新保存；旧副本仍用旧口令。","Passphrase changed. Save again; old copies still use the old passphrase.");
  });
  async function delegate(ev) {
    const b=ev.target.closest("[data-action][data-id]");
    if(!b || busy || !session || lockQueued || sealing) return;
    busy=true;
    try {
      const id=b.dataset.id, a=b.dataset.action;
      if(a==="select") { conceal(); selected=id; }
      if(a==="edit") editor(id);
      if(a==="reveal") { conceal(); selected=id; el("reveal-dialog").showModal(); }
      if(a==="trash") { session.trash(id); selected=null; updated(); }
      if(a==="restore") { session.restore(id); selected=null; updated(); }
      if(a==="purge" && await confirmAction(t("永久删除此记录？","Delete this record permanently?"),
        t("当前档案无法恢复。以前保存的副本不受影响。","This cannot be undone in the current archive. Older copies are unchanged."))) {
        session.purge(id); selected=null; updated();
      }
    } catch(e) { generic(e); }
    finally {
      await settle();
      if(b.dataset.action==="select" && ev.detail===0) el("detail").querySelector("h2")?.focus();
    }
  }
  el("rows").addEventListener("click",delegate);
  el("detail").addEventListener("click",delegate);
  for (const [id,fn] of Object.entries({
    lang: () => {languageOverride=true; zh=!zh;lang();}, active: () => {recycle=false; selected=null; page=0;},
    trash: () => {recycle=true; selected=null; page=0;}, prev: () => page--, next: () => page++,
  })) el(id).addEventListener("click",()=>{ if(id!=="lang"&&(busy||lockQueued||sealing))return; fn(); render(); });
  for(const id of ["query","kind-filter","sort"])
    el(id).addEventListener(id==="query"?"input":"change",()=>{if(busy||lockQueued||sealing)return;page=0; render(); idle();});
  for(const control of document.querySelectorAll("[data-close]")) control.addEventListener("click", ev=>{
    ev.preventDefault();
    if(control.dataset.close==="reveal-dialog") conceal();
    if(control.dataset.close==="export-dialog") clearExport();
    if(control.dataset.close==="editor") el("edit-form").reset();
    if(control.dataset.close==="handoff-dialog") el("handoff-form").reset();
    if(control.dataset.close==="verify-dialog") clearVerify();
    if(control.dataset.close==="rotate-dialog") el("rotate-form").reset();
    el(control.dataset.close)?.close();
  });
  el("confirm-yes").addEventListener("click",e=>{e.preventDefault();el("confirm-dialog").close("yes");});
  el("confirm-no").addEventListener("click",e=>{e.preventDefault();el("confirm-dialog").close("no");});
  for (const dialog of document.querySelectorAll("dialog"))
    dialog.addEventListener("close",()=>dialog.querySelector(".dialog-feedback")?.remove());
  el("reveal-dialog").addEventListener("cancel",conceal);
  el("reveal-dialog").addEventListener("close",conceal);
  for(const event of ["cancel","close"]) {
    el("editor").addEventListener(event,()=>el("edit-form").reset());
    el("rotate-dialog").addEventListener(event,()=>el("rotate-form").reset());
    el("handoff-dialog").addEventListener(event,()=>el("handoff-form").reset());
    el("verify-dialog").addEventListener(event,clearVerify);
  }
  const visibility=()=>{
    if(offscreen()) {conceal();requestLock();}
    else if(!busy && !sealing) {render();recoverVisible();}
  };
  mag?.onVisibility?.(visibility);
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("pagehide",()=>{conceal();requestLock();});
  for(const event of ["pointerdown","keydown","wheel","input"]) document.addEventListener(event,idle,{passive:true});
  for(const id of ["import-text","verify-text"]) el(id).maxLength=window.VaultCrypto?.limits.envelopeChars || 6291456;
  for(const id of ["entry-value","handoff-value"]) el(id).maxLength=16384;
  for(const id of ["entry-tags","handoff-tags"]) el(id).maxLength=600;
  for(const pass of document.querySelectorAll('input[type="password"]')) pass.maxLength=512;
  lang(); refresh();
  const applyLanguage=theme=>{
    if (!languageOverride && typeof theme?.lang==="string") zh=/^zh/i.test(theme.lang);
    lang();
  };
  mag?.onTheme?.(applyLanguage);
  mag?.ready?.then(applyLanguage,()=>{});
  if(!usable){
    for (const id of ["new-form","local-form","open-form","draft-form","verify-form"])
      for(const control of el(id).elements) control.disabled=true;
    if (!localHost) speak("此插件只在本机回环地址运行。请通过原版 Magpie 的本机 WebUI 打开。","This plugin runs only at a local loopback address. Open it from the local Magpie WebUI.",true);
    else speak("当前页面环境不支持 Web Crypto；不能安全创建或打开档案。请使用支持加密的本机 WebUI。","Web Crypto is unavailable here; archives cannot be opened safely. Use a supported local WebUI.",true);
  }
})();
