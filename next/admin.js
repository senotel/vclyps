/* ═══════════════════════════════════════════════════════════════════════
   next/admin.js: the admin dashboard (0.111.0)

   Only one account is the admin: the server says so (eth_is_admin, one confirmed
   address) and every number here comes from eth_admin_overview, which refuses
   anyone else. This page holding no secrets is the point: the browser only shows
   what the server already decided to hand over.

   Top to bottom: the numbers, Where people found us (the onboarding's answers), Free templates (0.125.0), Projects (the latest AI runs on the server, and
   the projects on this device), Auto templates (each one and how often it was
   used), then Submitted for approval.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
  const when = (t) => {
    const d = new Date(t), s = (Date.now() - d) / 1000;
    if (s < 60) return "Just now";
    if (s < 3600) return Math.round(s / 60) + " min ago";
    if (s < 86400) return Math.round(s / 3600) + " h ago";
    return d.toLocaleDateString([], { day: "numeric", month: "short" });
  };
  let el = null;

  function page() {
    if (el) return el;
    el = document.createElement("section");
    el.id = "ethAdmin"; el.className = "ac-page adm"; el.hidden = true;
    el.setAttribute("aria-labelledby", "admTitle");
    el.innerHTML = `<header class="ac-head"><button class="ac-icon" type="button" data-adm-back aria-label="Back">${BACK}</button><h1 id="admTitle">Admin</h1><span></span></header>
      <div class="ac-body adm-body" id="admBody"></div>`;
    document.body.appendChild(el);
    el.querySelector("[data-adm-back]").addEventListener("click", () => close());
    window.addEventListener("popstate", () => { if (!el.hidden && !(history.state && history.state.adm)) close(true); });
    return el;
  }
  function close(fromPop) {
    if (!el || el.hidden) return;
    el.hidden = true;
    document.documentElement.classList.remove("ac-on");
    if (fromPop !== true && history.state && history.state.adm) history.back();
  }
  async function open() {
    if (!window.vcAccount || !vcAccount.isAdmin) return;
    if (!(await vcAccount.isAdmin())) return;   // not the admin: nothing opens
    const p = page();
    p.hidden = false;
    document.documentElement.classList.add("ac-on");
    if (!history.state || !history.state.adm) history.pushState({ adm: 1 }, "");
    const body = p.querySelector("#admBody");
    body.innerHTML = '<p class="adm-wait">Loading</p>';
    let o = null;
    // 0.120.0 the onboarding's answers load alongside; if eth_admin_onboarding isn't there yet, the section says so
    const obP = vcAccount.adminOnboarding ? Promise.resolve().then(() => vcAccount.adminOnboarding()).catch(() => null) : Promise.resolve(null);
    // 0.125.0 the free template's numbers load alongside too (eth_admin_free); null when they can't be read
    const frP = vcAccount.adminFree ? Promise.resolve().then(() => vcAccount.adminFree()).catch(() => null) : Promise.resolve(null);
    // 0.135.0 community sounds waiting for a yes or no (empty when the tables aren't there)
    const SD = (window.OUTCLIP_ACCOUNTS || {}).data;
    const sdP = SD && SD.soundsWaiting ? Promise.resolve().then(() => SD.soundsWaiting()).catch(() => []) : Promise.resolve([]);
    try { o = await vcAccount.adminOverview(); } catch (e) { body.innerHTML = `<p class="adm-wait">${esc(e.message)}</p>`; return; }
    const local = window.vcProjects ? await vcProjects.list().catch(() => []) : [];
    render(body, Object.assign({}, o || {}, { onboarding: await obP, free: await frP, sounds: await sdP }), local || []);
  }

  /* 0.120.0 "Where people found us": what new people answered in the onboarding (onboarding.sql). Counts only, a
     thin ink bar for each answer's share, the newest "Other" answers as typed (escaped), then why, pain and goal. */
  const OB_FOUND = [["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["ai", "An AI assistant"], ["other", "Other"], ["none", "Skipped"]];
  const OB_MORE = [["why", "Why", [["business", "My business"], ["brand", "My brand"], ["clients", "Clients"], ["fun", "For fun"]]],
    ["pain", "Slowed by", [["time", "Time"], ["ideas", "Ideas"], ["consistency", "Consistency"], ["polish", "Polish"]]],
    ["goal", "Wants to post", [["w1", "Once a week"], ["w3", "3 a week"], ["w5", "5 a week"], ["daily", "Daily"]]]];
  function onboardSection(ob) {
    const n = (x) => Math.max(0, Math.round(+x || 0));
    const head = '<h2 class="adm-h">Where people found us</h2>';
    if (!ob || typeof ob !== "object" || !n(ob.total)) return head + '<ul class="adm-list"><li class="adm-empty">No answers yet.</li></ul>';
    const total = n(ob.total), f = ob.found || {}, wk = ob.last7 || {};
    const bar = (v) => `<span aria-hidden="true" style="display:block;height:3px;margin-top:6px;border-radius:2px;background:var(--s-line);overflow:hidden"><span style="display:block;height:100%;width:${Math.round((v / total) * 100)}%;background:var(--s-ink)"></span></span>`;
    const rows = OB_FOUND.map(([k, label]) => { const v = n(f[k]); return `<li><span class="adm-tx"><b>${esc(label)}</b>${bar(v)}</span><span class="adm-when">${v.toLocaleString()} · ${Math.round((v / total) * 100)}%</span></li>`; }).join("");
    const texts = (Array.isArray(ob.other_texts) ? ob.other_texts : []).filter((t) => typeof t === "string" && t.trim()).slice(0, 30);
    const more = OB_MORE.map(([k, label, opts]) => { const x = ob[k] || {}; return `<p class="adm-note">${esc(label)}: ${opts.map(([v, l]) => esc(l) + " " + n(x[v]).toLocaleString()).join(" · ")}</p>`; }).join("");
    return head + `<p class="adm-note">${total.toLocaleString()} started, ${n(ob.finished).toLocaleString()} finished, ${n(ob.demo_done).toLocaleString()} tried the demo.${n(wk.total) ? " " + n(wk.total).toLocaleString() + " in the last 7 days." : ""}</p>
      <ul class="adm-list">${rows}</ul>
      ${texts.length ? `<p class="adm-note">Recent "Other" answers</p><ul class="adm-list">${texts.map((t) => `<li><span class="adm-tx"><span class="adm-say">${esc(t)}</span></span></li>`).join("")}</ul>` : ""}
      ${more}`;
  }

  /* 0.125.0 "Free templates": each person's one free Auto template (free-run.sql, eth_admin_free). Used today against
     the daily limit (a thin ink bar), this week, all time, failed, today's refusals by reason, how many who had the
     free one later subscribed, and new accounts in the last hour. One quiet line once today reaches 80% of the limit. */
  const FREE_REFUSED = [["device", "Device already used one"], ["device_missing", "No device id sent"], ["network", "VPN or server network"], ["budget", "Daily limit reached"],
    ["busy", "Too many at once"], ["bot", "Browser check failed"], ["used", "Already used"], ["needs_google", "No Google sign-in"], ["off", "Switched off"]];
  function freeSection(fr) {
    const n = (x) => Math.max(0, Math.round(+x || 0));
    const head = '<h2 class="adm-h">Free templates</h2>';
    if (!fr || typeof fr !== "object") return head + '<ul class="adm-list"><li class="adm-empty">These numbers couldn\'t be read.</li></ul>';
    const cap = n(fr.cap), today = n(fr.today), share = cap ? Math.min(1, today / cap) : 0;
    const bar = `<span aria-hidden="true" style="display:block;height:3px;margin-top:6px;border-radius:2px;background:var(--s-line);overflow:hidden"><span style="display:block;height:100%;width:${Math.round(share * 100)}%;background:var(--s-ink)"></span></span>`;
    const ref = fr.refusals && typeof fr.refusals === "object" ? fr.refusals : {};
    const known = FREE_REFUSED.map(([k]) => k);
    const rows = FREE_REFUSED.filter(([k]) => n(ref[k])).map(([k, label]) => [label, n(ref[k])])
      .concat(Object.keys(ref).filter((k) => known.indexOf(k) < 0 && n(ref[k])).map((k) => [String(k).slice(0, 40), n(ref[k])]));
    const li = (label, val, extra) => `<li><span class="adm-tx"><b>${esc(label)}</b>${extra || ""}</span><span class="adm-when">${esc(val)}</span></li>`;
    return head + `<p class="adm-note">${fr.on === false ? "Switched off. " : ""}One free Auto template for each person, up to a daily limit for everyone together.</p>
      ${cap && today >= cap * 0.8 ? `<p class="adm-note" role="status">${today >= cap ? "Today's limit is reached. New people see \"back tomorrow\"." : "Today's free templates are past 80% of the limit."}</p>` : ""}
      <ul class="adm-list">${li("Used today", today.toLocaleString() + " of " + cap.toLocaleString(), bar)}${li("This week", n(fr.week).toLocaleString())}${li("All time", n(fr.all).toLocaleString())}${li("Failed", n(fr.failed).toLocaleString())}${li("Later subscribed", n(fr.subscribed).toLocaleString())}${li("New accounts, last hour", n(fr.new_hour).toLocaleString())}</ul>
      <p class="adm-note">Refused today</p>
      <ul class="adm-list">${rows.length ? rows.map(([label, v]) => li(label, v.toLocaleString())).join("") : '<li class="adm-empty">None today.</li>'}</ul>`;
  }

  function render(body, o, local) {
    const tpls = window.EthAutoTemplates ? EthAutoTemplates.LIST : [];
    const runs = (o.runs || []).filter((r) => r.kind !== "auto_done");
    const used = (t) => (o.spends || []).filter((s) => String(s.reason || "").toLowerCase().indexOf(t.name.toLowerCase()) >= 0 || String(s.reason || "").indexOf(t.id) >= 0).length;
    const pending = (o.requests || []).filter((r) => r.status === "pending"), done = (o.requests || []).filter((r) => r.status !== "pending");
    // 0.112.0: made templates waiting for approval, and the published ones
    const review = (o.made || []).filter((r) => r.review === "pending"), pub = (o.made || []).filter((r) => r.visibility === "public" || r.official);
    const base = (r) => (r.spec && r.spec.base === "talk" ? "Talking video" : "Ranking board");
    const rules = (r) => (r.spec && r.spec.rules ? `<span class="adm-say">${esc(r.spec.rules)}</span>` : "");
    const mb = (b) => (b >= 1e9 ? (b / 1e9).toFixed(2) + " GB" : Math.round(b / 1e6) + " MB");
    const tplName = (id) => { const t = tpls.find((x) => x.id === id); return t ? t.name : id; };
    const kindName = (r) => (r.mode === "autotpl" ? "Auto template · " + tplName(r.level) : "Auto clip" + (r.level ? " · " + lv(r.level) : ""));
    const lv = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
    body.innerHTML = `
      <dl class="adm-nums"><div><dt>Accounts</dt><dd>${(o.accounts || 0).toLocaleString()}</dd></div><div><dt>Paying</dt><dd>${(o.paid || 0).toLocaleString()}</dd></div><div><dt>AI edits</dt><dd>${runs.length >= 40 ? "40+" : runs.length}</dd></div></dl>

      ${onboardSection(o.onboarding)}

      ${freeSection(o.free)}

      <h2 class="adm-h">Projects</h2>
      <p class="adm-note">The latest AI edits, from everyone. What is in them stays on each person's device.</p>
      <ul class="adm-list">${runs.length ? runs.slice(0, 12).map((r) => `<li><span class="adm-tx"><b>${esc(kindName(r))}</b><i>${r.handle ? "@" + esc(r.handle) : "Someone not signed in"}</i></span><span class="adm-when">${esc(when(r.at))}</span></li>`).join("") : '<li class="adm-empty">No AI edits yet.</li>'}</ul>
      <p class="adm-note">On this device: ${local.length} project${local.length === 1 ? "" : "s"}.</p>

      <h2 class="adm-h">Templates</h2>
      <ul class="adm-list">${tpls.map((t) => `<li><button type="button" class="adm-row" data-adm-tpl="${esc(t.id)}">${t.poster ? `<img src="${esc(t.poster)}" alt="">` : ""}<span class="adm-tx"><b>${esc(t.name)}</b><i>${t.tokens} Tokens · used ${used(t)} time${used(t) === 1 ? "" : "s"} lately</i></span><span class="adm-when">Live</span></button></li>`).join("")}</ul>

      <h2 class="adm-h">Templates to approve</h2>
      <p class="adm-note">Approve makes it an official template, credited to its maker.</p>
      <ul class="adm-list">${review.length ? review.map((r) => `<li class="adm-rv"><span class="adm-tx"><b>${esc(r.name)}</b><i>${r.handle ? "@" + esc(r.handle) : "No profile"} · ${esc(base(r))}${r.about ? " · " + esc(r.about) : ""}</i>${rules(r)}</span>
        <span class="adm-acts"><button type="button" class="adm-try" data-adm-try="${esc(r.id)}">Try</button><button type="button" class="adm-no" data-adm-rv="template" data-id="${esc(r.id)}" data-ok="0">Decline</button><button type="button" class="adm-ok" data-adm-rv="template" data-id="${esc(r.id)}" data-ok="1">Approve</button></span></li>`).join("") : '<li class="adm-empty">Nothing is waiting.</li>'}</ul>

      <h2 class="adm-h">Sounds to approve</h2>
      <p class="adm-note">Listen first. Approve shows it to everyone; decline keeps it off. A reported sound stays live until you decline it.</p>
      <ul class="adm-list">${(o.sounds || []).length ? o.sounds.map((r) => `<li class="adm-rv"><span class="adm-tx"><b>${esc(r.name)}</b><i>${r.handle ? "@" + esc(r.handle) : "No profile"} · ${r.seconds.toFixed(1)}s${r.state === "ok" ? " · live, reported " + r.reports + (r.reports === 1 ? " time" : " times") : ""}</i></span>
        <span class="adm-acts"><button type="button" class="adm-try" data-adm-hear="${esc(r.url)}">Listen</button><button type="button" class="adm-no" data-adm-rv="sound" data-id="${esc(r.id)}" data-ok="0">Decline</button><button type="button" class="adm-ok" data-adm-rv="sound" data-id="${esc(r.id)}" data-ok="1">${r.state === "ok" ? "Keep" : "Approve"}</button></span></li>`).join("") : '<li class="adm-empty">Nothing is waiting.</li>'}</ul>

      <h2 class="adm-h">Ideas</h2>
      <p class="adm-note">Approve means you will make it and credit them. Decline means nothing is made.</p>
      <ul class="adm-list">${pending.length ? pending.map((r) => `<li class="adm-rv"><span class="adm-tx"><b>${esc(r.name || "Untitled")}</b><i>${r.handle ? "@" + esc(r.handle) : "No profile"} · ${esc(when(r.created_at))}</i>${r.note ? `<span class="adm-say">${esc(r.note)}</span>` : ""}${r.contact ? `<span class="adm-say">${esc(r.contact)}</span>` : ""}</span>
        <span class="adm-acts"><button type="button" class="adm-no" data-adm-rv="suggestion" data-id="${esc(r.id)}" data-ok="0">Decline</button><button type="button" class="adm-ok" data-adm-rv="suggestion" data-id="${esc(r.id)}" data-ok="1">Approve</button></span></li>`).join("") : '<li class="adm-empty">No new ideas.</li>'}</ul>
      ${done.length ? `<p class="adm-note">${done.length} already answered.</p>` : ""}

      <h2 class="adm-h">Published by creators</h2>
      <ul class="adm-list">${pub.length ? pub.slice(0, 30).map((r) => `<li><span class="adm-tx"><b>${esc(r.name)}</b><i>${r.handle ? "@" + esc(r.handle) : "No profile"} · ${esc(base(r))} · used ${r.uses || 0} time${r.uses === 1 ? "" : "s"}</i></span><span class="adm-when">${r.official ? "Official" : "Public"}</span></li>`).join("") : '<li class="adm-empty">None yet.</li>'}</ul>

      <h2 class="adm-h">Backups</h2>
      <p class="adm-note">${(o.backups && o.backups.projects) || 0} project${((o.backups && o.backups.projects) || 0) === 1 ? "" : "s"} backed up, ${mb((o.backups && o.backups.bytes) || 0)} in all.</p>

      <h2 class="adm-h">This device</h2>
      <ul class="adm-list"><li><button type="button" class="adm-row" data-adm-device><span class="adm-tx"><b>Training data and brand</b><i>What this browser has kept, and the logo on exports</i></span></button></li></ul>`;
    body.querySelectorAll("[data-adm-tpl]").forEach((b) => b.addEventListener("click", () => { close(); setTimeout(() => window.vcAutoTemplates && vcAutoTemplates(b.dataset.admTpl), 60); }));
    body.querySelectorAll("[data-adm-rv]").forEach((b) => b.addEventListener("click", async () => {
      const D = (window.OUTCLIP_ACCOUNTS || {}).data;
      if (!D || !D.adminReview) return;
      const li = b.closest("li"); li.querySelectorAll("button").forEach((x) => { x.disabled = true; });
      try { await D.adminReview(b.dataset.admRv, b.dataset.id, b.dataset.ok === "1"); li.classList.add("adm-gone"); setTimeout(() => open(), 260); if (window.EthMake) EthMake.load(); }
      catch (e) { li.querySelectorAll("button").forEach((x) => { x.disabled = false; }); li.insertAdjacentHTML("beforeend", `<p class="adm-err" role="alert">${esc(e.message)}</p>`); }
    }));
    let hear = null;
    body.querySelectorAll("[data-adm-hear]").forEach((b) => b.addEventListener("click", () => {
      if (hear) { try { hear.pause(); } catch (_) {} }
      hear = new Audio(b.dataset.admHear);
      hear.play().catch(() => {});
    }));
    body.querySelectorAll("[data-adm-try]").forEach((b) => b.addEventListener("click", () => {
      const r = (o.made || []).find((x) => x.id === b.dataset.admTry), E = window.EthAutoTemplates;
      if (!r || !E || !E.fromSpec) return;
      E.addMade([Object.assign({}, r, { visibility: r.visibility })]);
      close(); setTimeout(() => window.vcAutoTemplates && vcAutoTemplates("u-" + r.id), 60);
    }));
    const dv = body.querySelector("[data-adm-device]"); if (dv) dv.addEventListener("click", () => { close(); setTimeout(() => window.vcOpenDeviceAdmin && vcOpenDeviceAdmin(), 60); });
  }

  window.EthAdmin = { open: open };
})();
