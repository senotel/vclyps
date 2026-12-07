/* ═══════════════════════════════════════════════════════════════════════
   next/admin.js: the admin dashboard (0.111.0)

   Only one account is the admin: the server says so (eth_is_admin, one confirmed
   address) and every number here comes from eth_admin_overview, which refuses
   anyone else. This page holding no secrets is the point: the browser only shows
   what the server already decided to hand over.

   Top to bottom: the numbers, Projects (the latest AI runs on the server, and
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
    try { o = await vcAccount.adminOverview(); } catch (e) { body.innerHTML = `<p class="adm-wait">${esc(e.message)}</p>`; return; }
    const local = window.vcProjects ? await vcProjects.list().catch(() => []) : [];
    render(body, o || {}, local || []);
  }

  function render(body, o, local) {
    const tpls = window.EthAutoTemplates ? EthAutoTemplates.LIST : [];
    const runs = (o.runs || []).filter((r) => r.kind !== "auto_done");
    const used = (t) => (o.spends || []).filter((s) => String(s.reason || "").toLowerCase().indexOf(t.name.toLowerCase()) >= 0 || String(s.reason || "").indexOf(t.id) >= 0).length;
    const pending = (o.requests || []).filter((r) => r.status === "pending"), done = (o.requests || []).filter((r) => r.status !== "pending");
    const tplName = (id) => { const t = tpls.find((x) => x.id === id); return t ? t.name : id; };
    const kindName = (r) => (r.mode === "autotpl" ? "Auto template · " + tplName(r.level) : "Auto clip" + (r.level ? " · " + lv(r.level) : ""));
    const lv = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
    body.innerHTML = `
      <dl class="adm-nums"><div><dt>Accounts</dt><dd>${(o.accounts || 0).toLocaleString()}</dd></div><div><dt>Paying</dt><dd>${(o.paid || 0).toLocaleString()}</dd></div><div><dt>AI edits</dt><dd>${runs.length >= 40 ? "40+" : runs.length}</dd></div></dl>

      <h2 class="adm-h">Projects</h2>
      <p class="adm-note">The latest AI edits, from everyone. What is in them stays on each person's device.</p>
      <ul class="adm-list">${runs.length ? runs.slice(0, 12).map((r) => `<li><span class="adm-tx"><b>${esc(kindName(r))}</b><i>${r.handle ? "@" + esc(r.handle) : "Someone not signed in"}</i></span><span class="adm-when">${esc(when(r.at))}</span></li>`).join("") : '<li class="adm-empty">No AI edits yet.</li>'}</ul>
      <p class="adm-note">On this device: ${local.length} project${local.length === 1 ? "" : "s"}.</p>

      <h2 class="adm-h">Auto templates</h2>
      <ul class="adm-list">${tpls.map((t) => `<li><button type="button" class="adm-row" data-adm-tpl="${esc(t.id)}">${t.poster ? `<img src="${esc(t.poster)}" alt="">` : ""}<span class="adm-tx"><b>${esc(t.name)}</b><i>${t.tokens} Tokens · used ${used(t)} time${used(t) === 1 ? "" : "s"} lately</i></span><span class="adm-when">Live</span></button></li>`).join("")}</ul>

      <h2 class="adm-h">Submitted for approval</h2>
      <ul class="adm-list">${pending.length ? pending.map((r) => `<li><span class="adm-tx"><b>${esc(r.name || "Untitled")}</b><i>${r.handle ? "@" + esc(r.handle) : "No profile"}${r.note ? " · " + esc(r.note) : ""}</i></span><span class="adm-when">${esc(when(r.created_at))}</span></li>`).join("") : '<li class="adm-empty">Nothing is waiting.</li>'}</ul>
      ${done.length ? `<p class="adm-note">${done.length} already looked at.</p>` : ""}

      <h2 class="adm-h">This device</h2>
      <ul class="adm-list"><li><button type="button" class="adm-row" data-adm-device><span class="adm-tx"><b>Training data and brand</b><i>What this browser has kept, and the logo on exports</i></span></button></li></ul>`;
    body.querySelectorAll("[data-adm-tpl]").forEach((b) => b.addEventListener("click", () => { close(); setTimeout(() => window.vcAutoTemplates && vcAutoTemplates(b.dataset.admTpl), 60); }));
    const dv = body.querySelector("[data-adm-device]"); if (dv) dv.addEventListener("click", () => { close(); setTimeout(() => window.vcOpenDeviceAdmin && vcOpenDeviceAdmin(), 60); });
  }

  window.EthAdmin = { open: open };
})();
