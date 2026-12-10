/* ═══════════════════════════════════════════════════════════
   next/team.js: Studio teams (2026-12)

   The owner's decisions (Studio team plan brief):
   - Studio is the team plan: 4 people (the owner and 3 more); each extra person is vcAccount.EXTRA_SEAT dollars a
     month (next/account.js, beside PLANS).
   - One shared Token pool: every member's AI edits spend from the team balance (the server takes them; the preview asks here).
   - Everyone keeps their own account, projects and history. Nothing is seen by the team unless its maker turns on
     "Share with team" for that project (Work, a project's menu). Teammates open a shared project as a copy of their
     own; only its maker changes the original. Someone who leaves or is removed takes their projects with them;
     copies teammates already made stay theirs.
   - The owner invites (email, or a link) and removes people; members can leave.
   - The Team tab on Me: people (with the owner's controls), the team's Tokens, shared projects, and this month's
     numbers counted in the app (AI edits, Tokens used, videos exported). No views or reach: those would need
     social accounts connected, which Ethlenos doesn't have, so nothing pretends to show them.

   Server: NO UPLOAD/backend/supabase/teams-2026-12.sql (not applied until the owner reviews it). With real accounts
   every change goes through those functions, which check on the server who owns the team, how many places are free
   and how many Tokens exist. Without real accounts (preview), the team lives on this device like the preview
   account in next/account.js: it works end to end, charges nothing and gives no Tokens away.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const DATA = () => (window.OUTCLIP_ACCOUNTS && window.OUTCLIP_ACCOUNTS.data) || null;
  const live = () => !!(DATA() && DATA().teamState);
  const acc = () => (window.vcAccount && vcAccount.state ? vcAccount.state() : { signedIn: false });
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const svg = (body, w) => `<svg viewBox="0 0 24 24" width="${w || 22}" height="${w || 22}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const IC = {
    team: svg('<circle cx="9" cy="8.6" r="3.3"/><path d="M3.4 19.4c.9-3.1 3.1-4.7 5.6-4.7s4.7 1.6 5.6 4.7"/><path d="M15.4 5.6a3.1 3.1 0 0 1 0 6"/><path d="M17.2 14.9c1.6.6 2.8 2.1 3.4 4.5"/>', 24),
    plus: svg('<path d="M12 5.5v13M5.5 12h13"/>'),
    link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', 20),
    x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    work: svg('<rect x="3.5" y="4.5" width="17" height="4" rx="1.3"/><rect x="3.5" y="10.5" width="10" height="4" rx="1.3"/><rect x="3.5" y="16.5" width="14" height="3" rx="1.2"/>', 24)
  };
  const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
  const n0 = (n) => (+n || 0).toLocaleString();

  /* ── the team, as this person may see it ──
     T: { id, name, tokens, seats, extra, owner (am I), active, members: [{ id, role, me, email, name, handle, avatar,
     edits, used, exports }], invites (owner only): [{ id, email, token }], shares: [{ owner, pid, name, kind, thumb,
     at, mine, by }] } or null when not on a team. */
  let T = null, err = "", loaded = false, key = "";

  /* ── preview: the team on this device (next/account.js's preview account owns it) ── */
  const PKEY = "vc-team-preview";
  const pLoad = () => { try { return JSON.parse(localStorage.getItem(PKEY)) || null; } catch (e) { return null; } };
  const pSave = (s) => { try { if (s) localStorage.setItem(PKEY, JSON.stringify(s)); else localStorage.removeItem(PKEY); } catch (e) {} };
  const pMine = () => { const s = pLoad(), a = acc(); return s && a.signedIn && s.ownerEmail === a.email ? s : null; };
  function pView(s) {
    const a = acc(), m0 = monthStart(), pr = a.profile || {};
    const stat = (id) => ({
      edits: (s.ledger || []).filter((l) => l.user === id && l.d < 0 && l.at >= m0).length,
      used: (s.ledger || []).filter((l) => l.user === id && l.d < 0 && l.at >= m0).reduce((t, l) => t - l.d, 0),
      exports: (s.exports || []).filter((x) => x.user === id && x.at >= m0).length
    });
    return {
      id: s.id, name: s.name, tokens: s.tokens, seats: 4 + (s.extra || 0), extra: s.extra || 0, owner: true,
      active: a.plan === "studio" || !!a.unlimited,
      members: [Object.assign({ id: "me", role: "owner", me: true, email: a.email, name: pr.name || "", handle: pr.handle || "", avatar: pr.avatar_url || "" }, stat("me"))]
        .concat((s.members || []).map((m) => Object.assign({ role: "member", me: false }, m, stat(m.id)))),
      invites: (s.invites || []).slice(),
      shares: (s.shares || []).map((x) => Object.assign({ mine: true, by: "You" }, x))
    };
  }

  /* ── load: the server's view, or the device's ── */
  function load() {
    const a = acc();
    if (!a.signedIn) { T = null; err = ""; loaded = true; done(); return Promise.resolve(null); }
    if (!live()) { const s = pMine(); T = s ? pView(s) : null; err = ""; loaded = true; done(); return Promise.resolve(T); }
    return DATA().teamState().then((d) => { T = d ? norm(d) : null; err = ""; }, (e) => { T = null; err = (e && e.message) || "Couldn't load your team."; })
      .then(() => { loaded = true; done(); return T; });
  }
  const norm = (d) => ({ id: d.id, name: d.name, tokens: +d.tokens || 0, seats: +d.seats || 4, extra: +d.extra || 0, owner: !!d.owner, active: !!d.active,
    members: (d.members || []).map((m) => ({ id: m.id, role: m.role, me: !!m.me, email: m.email || "", name: m.name || "", handle: m.handle || "", avatar: m.avatar || "", edits: +m.edits || 0, used: +m.used || 0, exports: +m.exports || 0 })),
    invites: d.invites || [], shares: (d.shares || []).map((x) => Object.assign({}, x, { at: Date.parse(x.at) || 0 })) });
  // after any change: the Team tab repaints itself; Me adds or drops the tab; the Tokens number follows
  function done() {
    if (mounted && mounted.isConnected) paint(mounted);
    try { document.dispatchEvent(new CustomEvent("eth-team")); } catch (e) {}
  }
  const taken = () => (T ? T.members.length + T.invites.length : 0);
  const free = () => (T ? Math.max(0, T.seats - taken()) : 0);
  const who = (m) => m.name || (m.handle ? "@" + m.handle : "") || m.email || "Teammate";

  /* ── the pool (next/account.js asks before every AI edit) ── */
  /* 0.125.0: with real accounts the SERVER takes a team edit's Tokens itself, before the edit starts (eth_clip_begin
     and the at-run function), so nothing is taken from here: the team's numbers are simply read again. Only the
     preview's team on this device is charged here. */
  function spend(n, why) {
    if (!T) return 0;
    if (live()) { load(); return 0; }
    n = Math.max(0, Math.min(n, T.tokens));
    T.tokens -= n;
    const me = T.members.find((m) => m.me); if (me) { me.edits++; me.used += n; }
    const s = pMine(); if (s) { s.tokens = Math.max(0, s.tokens - n); (s.ledger = s.ledger || []).push({ at: Date.now(), user: "me", d: -n, why }); pSave(s); }
    done();
    return n;
  }
  // preview only (next/account.js's preview checkout): Studio's Tokens and the owner's top-ups go to the team balance
  function fund(n, why) {
    if (live()) return;
    const a = acc();
    let s = pMine();
    if (!s) s = { id: "t" + Date.now().toString(36), name: "My team", ownerEmail: a.email, tokens: 0, extra: 0, members: [], invites: [], shares: [], ledger: [], exports: [] };
    s.tokens += Math.max(0, n | 0); s.ledger.push({ at: Date.now(), user: "me", d: n, why });
    pSave(s); load();
  }
  function addSeat() { if (live()) return; const s = pMine(); if (!s) return; s.extra = (s.extra || 0) + 1; pSave(s); load(); }

  /* ── people ── */
  async function create(name) {
    if (live()) { await DATA().teamCreate(name); return load(); }
    const a = acc();
    if (a.plan !== "studio" && !a.unlimited) throw new Error("Teams are part of Studio.");
    pSave({ id: "t" + Date.now().toString(36), name: String(name || "").trim().slice(0, 40) || "My team", ownerEmail: a.email, tokens: 0, extra: 0, members: [], invites: [], shares: [], ledger: [], exports: [] });
    return load();
  }
  const linkOf = (tok) => location.origin + location.pathname + "?team=" + encodeURIComponent(tok);
  // an invite for one email (only that email can join with it), or a link anyone can open (email empty)
  async function invite(email) {
    email = String(email || "").trim().toLowerCase();
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("That email doesn't look right.");
    if (!T || !T.owner) throw new Error("Only the team owner can invite.");
    if (email && T.members.some((m) => (m.email || "").toLowerCase() === email)) throw new Error("They're already on the team.");
    const again = T.invites.find((i) => (i.email || "") === email);
    if (!email && again) return again;   // one open link at a time: copying it twice doesn't take two places
    if (live()) { const r = await DATA().teamInvite(email); await load(); return r; }
    const s = pMine();
    s.invites = (s.invites || []).filter((i) => (i.email || "") !== email);
    if (s.members.length + 1 + s.invites.length >= 4 + (s.extra || 0)) throw new Error("All places on the team are taken.");
    const r = { id: "i" + Date.now().toString(36), email: email || null, token: Math.random().toString(36).slice(2) + Date.now().toString(36), at: Date.now() };
    s.invites.push(r); pSave(s); await load();
    return r;
  }
  async function cancelInvite(id) {
    if (live()) { await DATA().teamCancelInvite(id); return load(); }
    const s = pMine(); s.invites = s.invites.filter((i) => i.id !== id); pSave(s); return load();
  }
  // preview only: there is no second person on this device, so the owner can see how a joined invite looks
  function previewJoin(id) {
    const s = pMine(); if (!s) return;
    const i = s.invites.find((x) => x.id === id); if (!i) return;
    s.invites = s.invites.filter((x) => x !== i);
    const nm = i.email ? i.email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Teammate";
    s.members.push({ id: "m" + Date.now().toString(36), email: i.email || "", name: nm, joined: Date.now() });
    pSave(s); load();
  }
  async function remove(id) {
    if (live()) { await DATA().teamRemove(id); return load(); }
    const s = pMine(); s.members = s.members.filter((m) => m.id !== id); s.shares = (s.shares || []).filter((x) => x.owner !== id); pSave(s); return load();
  }
  async function leave() {
    if (live()) { await DATA().teamLeave(); return load(); }
    throw new Error("The owner can't leave their own team.");
  }

  /* ── sharing a project (Work, a project's menu) ── */
  const shared = (pid) => !!(T && T.shares.some((x) => x.mine && x.pid === pid));
  async function setShared(pid, on, row) {
    if (!T) throw new Error("You're not on a team.");
    row = row || {};
    if (live()) {
      // the files teammates copy are the project's backup, so it goes there first and we wait for it
      if (on && !(window.vcProjects && vcProjects.push && (await vcProjects.push(pid)))) throw new Error("Couldn't send the project to your backup. Check your connection and try again.");
      await DATA().teamShare(pid, on, row);
      return load();
    }
    const s = pMine();
    s.shares = (s.shares || []).filter((x) => x.pid !== pid);
    if (on) s.shares.unshift({ owner: "me", pid, name: row.name || "Untitled", kind: row.kind || "", thumb: row.thumb || "", at: Date.now() });
    pSave(s); return load();
  }
  function forget(pid) { if (shared(pid)) setShared(pid, false).catch(() => {}); }
  // a copy of a shared project, as a new project of mine (the original is never changed)
  async function copy(x) {
    if (!window.vcProjects) throw new Error("Projects aren't ready yet.");
    if (live()) {
      const got = await DATA().teamShareGet(x.owner, x.pid);
      const pid = await vcProjects.adopt(got.snap, got.files, { name: (x.name || "Untitled") + " (copy)", kind: got.row.kind || x.kind, thumb: got.row.thumb || x.thumb });
      if (!pid) throw new Error("There isn't room on this device for that project.");
      return pid;
    }
    const pid = await vcProjects.duplicate(x.pid);
    if (!pid) throw new Error("That project couldn't be copied on this device.");
    return pid;
  }

  // a video exported in the app: counted for the Team tab
  document.addEventListener("eth-exported", () => {
    if (!T || !T.active) return;
    const me = T.members.find((m) => m.me); if (me) me.exports++;
    if (live()) DATA().teamExported();
    else { const s = pMine(); if (s) { (s.exports = s.exports || []).push({ at: Date.now(), user: "me" }); pSave(s); } }
    done();
  });

  /* ── a sheet from the bottom, in the comments sheet's style ── */
  let sheetEl = null;
  function sheet(title, html, wire) {
    closeSheet(true);
    const w = document.createElement("div");
    w.className = "fl-sheet tm-sheet";
    w.innerHTML = `<div class="fl-sheet-box" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="fl-sheet-head"><b>${esc(title)}</b><button type="button" class="fl-sheet-x" aria-label="Close">${IC.x}</button></div><div class="tm-sheet-body">${html}</div></div>`;
    const key = (e) => { if (e.key === "Escape") closeSheet(); };
    w._key = key;
    document.addEventListener("keydown", key);
    w.addEventListener("click", (e) => { if (e.target === w) closeSheet(); });
    w.querySelector(".fl-sheet-x").addEventListener("click", () => closeSheet());
    document.body.appendChild(w);
    sheetEl = w;
    requestAnimationFrame(() => w.classList.add("in"));
    if (wire) wire(w);
    return w;
  }
  function closeSheet(now) {
    const w = sheetEl; if (!w) return;
    sheetEl = null;
    document.removeEventListener("keydown", w._key);
    if (now) { w.remove(); return; }
    w.classList.remove("in");
    setTimeout(() => w.remove(), 300);
  }
  const copyText = (t) => (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(() => true, () => false) : Promise.resolve(false));

  /* ── invite people: an email (only they can join with its link) or a link anyone can use. Ethlenos doesn't
     send the email itself, so the link is copied for the owner to send. The sheet keeps one shape in every state:
     no places left only changes the button's words (and it then adds a paid place). ── */
  function openInvite() {
    if (!T || !T.owner) return;
    const seat = window.vcAccount && vcAccount.money ? vcAccount.money(vcAccount.EXTRA_SEAT) : "$6";
    sheet("Invite people", `
      <p class="tm-lead" data-tm-left></p>
      <form class="tm-inv" autocomplete="off"><input type="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Their email" aria-label="Their email" data-tm-mail>
        <button type="submit" class="sh-btn" data-tm-go>Invite</button></form>
      <p class="tm-status is-3" data-tm-status aria-live="polite"></p>
      <button type="button" class="tm-linkbtn" data-tm-link>${IC.link}<span>Copy a link anyone can use</span></button>
      <p class="tm-fine">Ethlenos doesn't send the email: the invite's link is copied for you to send. Anyone who joins keeps their own projects; edits they make use the team's Tokens.${live() ? "" : " Preview: invites stay on this device; Mark joined on the Team tab shows how a joined person looks."}</p>`,
      (w) => {
        const mail = w.querySelector("[data-tm-mail]"), go = w.querySelector("[data-tm-go]"), st = w.querySelector("[data-tm-status]"), lk = w.querySelector("[data-tm-link]");
        const left = () => {
          const f = free();
          w.querySelector("[data-tm-left]").textContent = `Studio includes ${T.seats - T.extra} people${T.extra ? ", plus " + T.extra + " added" : ""}. ${f ? f + (f === 1 ? " place" : " places") + " left." : "No places left."}`;
          go.textContent = f ? "Invite" : "Add a place, " + seat + " a month";
          mail.disabled = !f; lk.disabled = !f && !T.invites.some((i) => !i.email);
        };
        const say = (t, bad) => { st.textContent = t; st.classList.toggle("bad", !!bad); };
        w.querySelector("form").addEventListener("submit", async (e) => {
          e.preventDefault();
          if (!free()) { closeSheet(true); if (window.vcAccount && vcAccount.buySeat) vcAccount.buySeat(false); return; }
          const em = mail.value.trim();
          if (!em) { say("Type their email, or copy a link below.", true); mail.focus(); return; }
          go.disabled = true;
          try {
            const r = await invite(em);
            const ok = await copyText(linkOf(r.token));
            mail.value = "";
            say(ok ? `Invite for ${em} is ready and its link is copied. Only that email can join with it.` : `Invite for ${em} is ready. Its link: ${linkOf(r.token)}`);
          } catch (x) { say(x.message, true); }
          go.disabled = false; left();
        });
        lk.addEventListener("click", async () => {
          lk.disabled = true;
          try {
            const r = await invite("");
            const ok = await copyText(linkOf(r.token));
            say(ok ? "Link copied. Anyone with it can join while a place is free." : "The link: " + linkOf(r.token));
          } catch (x) { say(x.message, true); }
          left();
        });
        left();
      });
  }

  /* ── share one project with the team: one switch ── */
  function openShare(pid, name) {
    if (!T) return;
    const row = { name: name || "Untitled" };
    if (window.vcProjects) vcProjects.list().then((l) => { const x = (l || []).find((y) => y.pid === pid); if (x) { row.kind = x.kind || ""; row.thumb = x.thumb && x.thumb.length <= 60000 ? x.thumb : ""; } }).catch(() => {});
    sheet(name || "Untitled", `
      <div class="tm-switch-row"><label for="tmShare"><b>Share with team</b><span>${esc(T.name)}</span></label>
        <button type="button" role="switch" id="tmShare" class="tm-switch" aria-checked="${shared(pid)}"><i></i></button></div>
      <p class="tm-fine">Teammates can open a copy of it. Only you can change this one, and you can stop sharing any time. If you leave the team, it goes with you.</p>
      <p class="tm-status is-1" data-tm-status aria-live="polite">${shared(pid) ? "Shared with the team." : "Only you can see it."}</p>
      ${live() ? "" : '<p class="tm-fine">Preview: shared on this device only.</p>'}`,
      (w) => {
        const sw = w.querySelector("#tmShare"), st = w.querySelector("[data-tm-status]");
        sw.addEventListener("click", async () => {
          if (sw.disabled) return;
          const on = sw.getAttribute("aria-checked") !== "true";
          sw.setAttribute("aria-checked", String(on)); sw.disabled = true;
          st.classList.remove("bad"); st.textContent = on ? (live() ? "Sending it to your backup" : "Sharing") : "Stopping";
          try { await setShared(pid, on, row); st.textContent = on ? "Shared with the team." : "Only you can see it."; }
          catch (x) { sw.setAttribute("aria-checked", String(!on)); st.textContent = x.message; st.classList.add("bad"); }
          sw.disabled = false;
        });
      });
  }

  /* ── joining from a link (?team=<invite>) ── */
  function pendingJoin() {
    const m = /[?&]team=([\w-]+)/.exec(location.search || "");
    if (m) {
      try { sessionStorage.setItem("eth-team-join", m[1]); } catch (e) {}
      try { const u = new URL(location.href); u.searchParams.delete("team"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
    }
    let tok = null; try { tok = sessionStorage.getItem("eth-team-join"); } catch (e) {}
    if (!tok) return;
    if (!acc().signedIn) { if (m && window.vcAccount) vcAccount.openSignIn("team"); return; }
    try { sessionStorage.removeItem("eth-team-join"); } catch (e) {}
    openJoin(tok);
  }
  async function openJoin(tok) {
    let info = null, why = "";
    if (live()) { try { info = await DATA().teamPeek(tok); } catch (x) { why = x.message; } }
    else { const s = pMine(); why = s && (s.invites || []).some((i) => i.token === tok) ? "This is an invite to your own team." : "Preview: invites can't be checked on this device. They work once accounts are live."; }
    if (info && !info.ok) why = "This invite has expired or was already used.";
    const can = !!(info && info.ok) && !T;
    if (info && info.ok && T) why = "You're already on a team. Leave it first.";
    sheet(info ? "Join " + info.team : "Team invite", `
      ${info ? `<p class="tm-lead">${esc(info.by)} invited you to their Studio team.</p>` : ""}
      <ul class="tm-points"><li>AI edits you make use the team's Tokens.</li><li>Your projects stay yours. Nothing is shared unless you turn on Share with team.</li><li>You can leave any time.</li></ul>
      <p class="tm-status${why ? " bad" : ""}" data-tm-status aria-live="polite">${esc(why)}</p>
      <div class="tm-acts"><button type="button" class="sh-btn" data-tm-join${can ? "" : " disabled"}>Join team</button><button type="button" class="sh-btn sh-btn-soft" data-tm-no>Not now</button></div>`,
      (w) => {
        w.querySelector("[data-tm-no]").addEventListener("click", () => closeSheet());
        const j = w.querySelector("[data-tm-join]"), st = w.querySelector("[data-tm-status]");
        j.addEventListener("click", async () => {
          j.disabled = true; st.classList.remove("bad"); st.textContent = "Joining";
          try { await DATA().teamAccept(tok); await load(); closeSheet(); if (window.ethShell) ethShell.openTab("me"); }
          catch (x) { st.textContent = x.message; st.classList.add("bad"); j.disabled = false; }
        });
      });
  }

  /* ── the Team tab (Me) ── */
  let mounted = null;
  function mount(box) { if (!box) return; mounted = box; paint(box); if (!loaded) load(); }
  const ago = (t) => { const d = Math.floor((Date.now() - t) / 86400000); return d < 1 ? "today" : d === 1 ? "yesterday" : d < 30 ? d + " days ago" : new Date(t).toLocaleDateString([], { day: "numeric", month: "short" }); };
  const face = (m) => { const l = esc((who(m)[0] || "?").replace("@", "").toUpperCase() || "?"); const pic = /^https:\/\//.test(m.avatar || "") ? m.avatar : ""; return `<span class="sh-av sh-av-sm${pic ? " has-pic" : ""}" aria-hidden="true">${pic ? `<img class="sh-av-pic" src="${esc(pic)}" alt="" loading="lazy">` : l}</span>`; };
  function paint(box) {
    const a = acc();
    if (!loaded) { box.innerHTML = '<p class="pf-empty">Loading</p>'; return; }
    if (!T) {
      const studio = a.plan === "studio" || a.unlimited;
      box.innerHTML = `<div class="tm-start">${IC.team}<h3>${studio ? "Start your team" : "Teams are part of Studio"}</h3>
        <p>Studio includes 4 people: you and 3 more. Everyone uses the plan's Tokens and keeps their own projects; nothing is shared unless they choose to share it.</p>
        ${err ? `<p class="tm-status bad">${esc(err)}</p>` : ""}
        ${studio ? `<form class="tm-inv" data-tm-create autocomplete="off"><input maxlength="40" placeholder="Team name" aria-label="Team name" data-tm-name><button type="submit" class="sh-btn">Start team</button></form><p class="tm-status" data-tm-status aria-live="polite"></p>`
          : `<button type="button" class="sh-btn sh-btn-soft" data-tm-plans>See Studio</button>`}</div>`;
      const f = box.querySelector("[data-tm-create]");
      if (f) f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const st = box.querySelector("[data-tm-status]"), b = f.querySelector("button"); b.disabled = true;
        try { await create(f.querySelector("[data-tm-name]").value); } catch (x) { st.textContent = x.message; st.classList.add("bad"); b.disabled = false; }
      });
      const pl = box.querySelector("[data-tm-plans]"); if (pl) pl.addEventListener("click", () => window.vcAccount && vcAccount.openPlans());
      return;
    }
    const own = T.owner, people = T.members, f = free();
    const memberRow = (m) => `<li class="tm-row">${face(m)}<span class="tm-tx"><b>${esc(who(m))}${m.me ? '<span class="tm-you">You</span>' : ""}</b><i>${m.role === "owner" ? "Owner" : "Member"}${m.email && m.email !== who(m) ? " · " + esc(m.email) : ""}</i></span>
      ${own && !m.me ? `<button type="button" class="tm-q" data-tm-rm="${esc(m.id)}" data-name="${esc(who(m))}">Remove</button>` : ""}</li>`;
    const inviteRow = (i) => `<li class="tm-row is-invite"><span class="sh-av sh-av-sm tm-av-wait" aria-hidden="true">${i.email ? esc(i.email[0].toUpperCase()) : IC.link}</span><span class="tm-tx"><b>${esc(i.email || "Invite link")}</b><i>Invited${i.email ? "" : " · anyone with the link"}</i></span>
      ${live() ? `<button type="button" class="tm-q" data-tm-copylink="${esc(i.token)}">Copy link</button>` : `<button type="button" class="tm-q" data-tm-join="${esc(i.id)}">Mark joined</button>`}<button type="button" class="tm-q" data-tm-cancel="${esc(i.id)}">Cancel</button></li>`;
    const shareRow = (x) => `<li class="tm-row tm-share"><span class="tm-pic">${x.thumb ? `<img src="${esc(x.thumb)}" alt="" loading="lazy">` : IC.work}</span><span class="tm-tx"><b>${esc(x.name || "Untitled")}</b><i>${x.mine ? "Shared by you" : "By " + esc(x.by || "a teammate")} · ${ago(x.at)}</i></span>
      ${x.mine ? `<button type="button" class="tm-q" data-tm-unshare="${esc(x.pid)}" data-name="${esc(x.name || "Untitled")}">Sharing</button>` : `<button type="button" class="tm-q" data-tm-copy="${esc(x.owner)}|${esc(x.pid)}">Open a copy</button>`}</li>`;
    box.innerHTML = `
      <div class="tm-head"><h3>${esc(T.name)}</h3><p>Studio · ${people.length} of ${T.seats} people${T.active ? "" : " · Paused until Studio is renewed"}</p></div>
      <div class="tm-bal"><span class="tm-bal-k">Team Tokens</span><b>${n0(T.tokens)}</b><span class="tm-bal-s">One balance. Every AI edit anyone on the team makes uses it.</span>
        ${own && T.active && window.vcAccount && vcAccount.openTopUp ? '<button type="button" class="tm-q" data-tm-top>Top up</button>' : ""}</div>
      <p class="tm-status" data-tm-status aria-live="polite"></p>
      <h4 class="tm-h">People</h4>
      <ul class="tm-list">${people.map(memberRow).join("")}${own ? T.invites.map(inviteRow).join("") : ""}
        ${own && T.active ? `<li><button type="button" class="tm-row tm-add" data-tm-invite><span class="sh-av sh-av-sm" aria-hidden="true">${IC.plus}</span><span class="tm-tx"><b>Invite people</b><i>${f ? f + (f === 1 ? " place" : " places") + " left" : "No places left"}</i></span></button></li>` : ""}</ul>
      <h4 class="tm-h">Shared projects</h4>
      ${T.shares.length ? `<ul class="tm-list">${T.shares.map(shareRow).join("")}</ul>` : `<p class="tm-empty">Nothing shared yet. To share one of yours, open its menu on Work and turn on Share with team.</p>`}
      <h4 class="tm-h">This month in Ethlenos</h4>
      <div class="tm-stats" role="table" aria-label="This month in Ethlenos, per person">
        <div class="tm-st tm-st-h" role="row"><span role="columnheader">Person</span><span role="columnheader">AI edits</span><span role="columnheader">Tokens used</span><span role="columnheader">Videos exported</span></div>
        ${people.map((m) => `<div class="tm-st" role="row"><span role="cell">${esc(who(m))}</span><span role="cell">${n0(m.edits)}</span><span role="cell">${n0(m.used)}</span><span role="cell">${n0(m.exports)}</span></div>`).join("")}
      </div>
      <p class="tm-fine">Counted in this app since the 1st: AI edits and the Tokens they used from the team balance, and videos exported from Ethlenos. Views, likes and reach aren't shown; they stay on each social app.</p>
      ${own ? "" : '<button type="button" class="tm-leave" data-tm-leave>Leave team</button>'}`;
    const st = box.querySelector("[data-tm-status]");
    const fail = (x) => { st.textContent = (x && x.message) || "Couldn't do that. Try again."; st.classList.add("bad"); };
    const q = (sel, fn) => box.querySelectorAll(sel).forEach((b) => b.addEventListener("click", () => fn(b)));
    // a destructive tap asks once, in place ("Remove?"), and acts on the second
    const sure = (b, word, go) => {
      if (!b.classList.contains("is-sure")) { b.classList.add("is-sure"); const was = b.textContent; b.textContent = word; setTimeout(() => { if (b.isConnected) { b.classList.remove("is-sure"); b.textContent = was; } }, 3000); return; }
      b.disabled = true; go().catch(fail);
    };
    q("[data-tm-invite]", () => openInvite());
    q("[data-tm-top]", () => vcAccount.openTopUp());
    q("[data-tm-rm]", (b) => sure(b, "Remove?", () => remove(b.dataset.tmRm)));
    q("[data-tm-cancel]", (b) => sure(b, "Cancel?", () => cancelInvite(b.dataset.tmCancel)));
    q("[data-tm-join]", (b) => previewJoin(b.dataset.tmJoin));
    q("[data-tm-copylink]", (b) => copyText(linkOf(b.dataset.tmCopylink)).then((ok) => { b.textContent = ok ? "Copied" : "Couldn't copy"; setTimeout(() => { if (b.isConnected) b.textContent = "Copy link"; }, 2000); }));
    q("[data-tm-leave]", (b) => sure(b, "Leave the team?", () => leave()));
    q("[data-tm-unshare]", (b) => openShare(b.dataset.tmUnshare, b.dataset.name));
    q("[data-tm-copy]", (b) => {
      const [o, p] = b.dataset.tmCopy.split("|"), x = T.shares.find((s) => s.owner === o && s.pid === p);
      if (!x || b.disabled) return;
      b.disabled = true; b.textContent = "Copying";
      copy(x).then(() => { b.textContent = "Copied to Work"; }, (e) => { b.disabled = false; b.textContent = "Open a copy"; fail(e); });
    });
  }

  // reload when who is signed in, or their plan, changes (not on every Token spent)
  if (window.vcAccount && vcAccount.onChange) vcAccount.onChange(() => { const a = acc(), k = [a.signedIn, a.id || a.email, a.plan].join("|"); if (k !== key) { key = k; load().then(pendingJoin); } });
  if (DATA() && DATA().onSignedIn) DATA().onSignedIn(() => load().then(pendingJoin));
  key = (() => { const a = acc(); return [a.signedIn, a.id || a.email, a.plan].join("|"); })();
  load().then(pendingJoin);

  window.EthTeam = {
    icon: IC.team,
    // the Team tab shows on Me for Studio subscribers and anyone on a team
    tab: () => { const a = acc(); return !!(a.signedIn && (T || a.plan === "studio")); },
    active: () => !!(T && T.active),
    isOwner: () => !!(T && T.owner),
    tokens: () => (T ? T.tokens : 0),
    name: () => (T ? T.name : ""),
    shared, setShared, openShare, openInvite, openJoin, forget, spend, fund, addSeat, mount, load,
    state: () => T
  };
})();
