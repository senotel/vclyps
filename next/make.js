/* ═══════════════════════════════════════════════════════════
   next/make.js: Make a template (0.112.0)
   window.EthMake.open(view?, arg?)

   Admin: "there's the submit an auto template page, and then when you go into it, there's different ways to
   make it". Three ways, one page each:
   - Build it yourself: pick a format that already works (Ranking board, Talking video), set its rules, try it on
     your own video, then keep it private, publish it (your profile, anyone can use it with the AI), or publish it
     and send it to be an official Auto template.
   - Suggest an idea: a name and what happens. If it is approved, Ethlenos makes it, launches it and credits you;
     if not, nothing is made.
   - Remix one: start from any template and change it, then the same three choices.
   The made templates are settings on top of a working engine (next/autotemplates.js fromSpec), so whatever is
   chosen here runs.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const D = () => (window.OUTCLIP_ACCOUNTS || {}).data || null;
  const E = () => window.EthAutoTemplates;
  const signedIn = () => !!(window.vcAccount && vcAccount.state && (vcAccount.state() || {}).signedIn);
  const BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
  const GO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  const ICON = {
    build: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M4 12h16M4 17h7"/><circle cx="17" cy="7" r="2.4"/><circle cx="14" cy="17" r="2.4"/></svg>',
    idea: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2.2h5c.1-1 .5-1.7 1.1-2.2A6 6 0 0 0 12 3z"/></svg>',
    remix: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h11l-3-3M20 17H9l3 3"/></svg>',
    warn: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.4v.1"/></svg>',
    done: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
  };
  const CAP_NAMES = { "": "AI picks", punch: "Punch", "one-word": "One word", karaoke: "Karaoke", "hustle-green": "Green", "red-box": "Red box", "yellow-box": "Yellow box", "black-bar": "Black bar", minimal: "Minimal", "neon-cyan": "Neon", marker: "Marker", classic: "Classic" };
  const SHARE = [
    { id: "private", name: "Keep private", say: "Only you can see and use it. It's in Work, Your templates." },
    { id: "public", name: "Publish", say: "On your profile. Anyone can use it with the AI." },
    { id: "submit", name: "Publish and submit", say: "Published now, and sent to Ethlenos to become an official template." }
  ];
  const M = { el: null, view: "hub", draft: null, err: "", busy: false, done: null };

  function page() {
    if (M.el) return M.el;
    const el = document.createElement("section");
    el.id = "ethMake"; el.className = "ac-page mk"; el.hidden = true;
    el.setAttribute("aria-labelledby", "mkTitle");
    el.innerHTML = `<header class="ac-head"><button class="ac-icon" type="button" data-mk-back aria-label="Back">${BACK}</button><h1 id="mkTitle">Make a template</h1><span class="eth-beta">Beta</span></header>
      <div class="ac-body mk-body" id="mkBody"></div><div class="ac-foot mk-foot" id="mkFoot" hidden></div>`;
    document.body.appendChild(el);
    el.querySelector("[data-mk-back]").addEventListener("click", back);
    window.addEventListener("popstate", () => { if (!el.hidden && !(history.state && history.state.mk)) close(true); });
    M.el = el;
    return el;
  }
  function open(view, arg) {
    const el = page();
    M.err = ""; M.done = null;
    if (view === "remix" && arg) M.draft = draftFrom(arg); else if (view === "edit" && arg) M.draft = draftFrom(arg, true);
    else if (view === "build") M.draft = blank();
    M.view = view === "edit" || (view === "remix" && arg) ? "build" : view || "hub";
    M.fixed = !!(M.draft && M.draft.spec.tiers && M.draft.spec.tiers.length);
    el.hidden = false;
    document.documentElement.classList.add("ac-on");
    if (!history.state || !history.state.mk) history.pushState({ mk: 1 }, "");
    render(true);
  }
  function close(fromPop) {
    if (!M.el || M.el.hidden) return;
    M.el.hidden = true;
    document.documentElement.classList.remove("ac-on");
    if (fromPop !== true && history.state && history.state.mk) history.back();
    document.dispatchEvent(new CustomEvent("eth-templates"));
  }
  function back() {
    if (M.view !== "hub" && !M.done && M.view !== "mine") { M.view = "hub"; M.err = ""; render(true); return; }
    close();
  }

  const blank = () => ({ id: null, name: "", about: "", remix_of: null, spec: { base: "rank", tiers: [], palette: "classic", title: true, sounds: true, pops: true, cap: "", rules: "" } });
  // a template to remix (or one of mine to edit): its settings, a fresh name
  function draftFrom(t, mine) {
    const d = blank();
    if (t.made) {
      Object.assign(d.spec, JSON.parse(JSON.stringify(t.spec || {})));
      d.about = t.about || "";
      if (mine) { d.id = t.uid; d.name = t.name; d.remix_of = t.row && t.row.remix_of; d.visibility = t.row && t.row.visibility; d.review = t.row && t.row.review; }
    } else d.spec.base = t.lane === "talk" ? "talk" : "rank";
    if (!mine) { d.name = (t.name + " remix").slice(0, 40); d.remix_of = t.id; }
    return d;
  }

  function render(fresh) {
    const body = M.el.querySelector("#mkBody"), foot = M.el.querySelector("#mkFoot"), title = M.el.querySelector("#mkTitle");
    const alert = M.err ? `<div class="mv-alert" role="alert"><span class="mv-alert-ic">${ICON.warn}</span><p><b>${esc(M.err)}</b></p></div>` : "";
    foot.hidden = true; foot.innerHTML = "";
    if (M.done) {
      title.textContent = M.done.title;
      body.innerHTML = `<div class="mk-done"><span class="mk-done-ic">${ICON.done}</span><h2>${esc(M.done.head)}</h2><p>${esc(M.done.say)}</p></div>`;
      foot.hidden = false;
      foot.innerHTML = (M.done.use ? `<button type="button" class="ac-go" data-mk-use>Use it now</button>` : "") + `<button type="button" class="mk-sec" data-mk-close>Done</button>`;
      const u = foot.querySelector("[data-mk-use]"); if (u) u.addEventListener("click", () => { const t = M.done.use; close(); setTimeout(() => window.vcAutoTemplates && vcAutoTemplates(t.id), 60); });
      foot.querySelector("[data-mk-close]").addEventListener("click", () => close());
      return;
    }
    if (M.view === "hub") {
      title.textContent = "Make a template";
      body.innerHTML = alert + `<div class="mk-ways">
        ${way("build", "Build it yourself", "Pick a format, set the rules, try it on your video.")}
        ${way("idea", "Suggest an idea", "Tell us the format. If we approve it, we make it and credit you.")}
        ${way("remix", "Remix one", "Start from a template and make it yours.")}
        </div><div data-mk-ideas></div>`;
      body.querySelectorAll("[data-mk-way]").forEach((b) => b.addEventListener("click", () => {
        const w = b.dataset.mkWay; M.err = "";
        if (w === "build") { M.draft = blank(); M.fixed = false; M.view = "build"; } else if (w === "idea") M.view = "suggest"; else M.view = "remix";
        render(true);
      }));
      ideas(body.querySelector("[data-mk-ideas]"));
    } else if (M.view === "remix") {
      title.textContent = "Remix one";
      const list = E() ? E().all().concat(E().made().filter((t) => t.row && t.row.mine && t.row.visibility !== "public" && t.uid !== "draft")) : [];
      body.innerHTML = alert + `<p class="at-lead">Pick one to start from.</p><div class="mk-list">${list.map((t) => `<button type="button" class="mk-row" data-mk-pick="${esc(t.id)}"><span class="mk-row-tx"><b>${esc(t.name)}</b><span>${esc(t.official || !t.made ? "Template" : t.by ? "@" + t.by : "Yours")} · ${t.tokens} Tokens</span></span>${GO}</button>`).join("")}</div>`;
      body.querySelectorAll("[data-mk-pick]").forEach((b) => b.addEventListener("click", () => { const t = E().get(b.dataset.mkPick); if (!t) return; M.draft = draftFrom(t, false); M.fixed = !!M.draft.spec.tiers.length; M.view = "build"; render(true); }));
    } else if (M.view === "suggest") {
      title.textContent = "Suggest an idea";
      body.innerHTML = alert + `<form class="mk-form" data-mk-sug>
        <label class="mk-f"><span>Name</span><input name="name" maxlength="80" required placeholder="Ranking my followers' outfits" autocomplete="off"></label>
        <label class="mk-f"><span>What happens in it</span><textarea name="what" maxlength="500" rows="4" required placeholder="What's on screen, and when"></textarea></label>
        <label class="mk-f"><span>Example link <i>optional</i></span><input name="link" maxlength="200" inputmode="url" placeholder="A video that does it" autocomplete="off"></label>
        <p class="mk-terms"><b>If we approve it</b>, we make it, launch it for everyone and credit you. <b>If not</b>, nothing is made.</p></form>`;
      foot.hidden = false;
      foot.innerHTML = `<button type="button" class="ac-go" data-mk-send${M.busy ? " disabled" : ""}>${M.busy ? "Sending" : "Send idea"}</button>`;
      const f = body.querySelector("form");
      f.addEventListener("submit", (e) => e.preventDefault());
      foot.querySelector("[data-mk-send]").addEventListener("click", () => sendIdea(f));
    } else if (M.view === "build") {
      buildView(body, foot, title, alert);
    }
    if (fresh) body.scrollTop = 0;
  }
  const way = (k, t, s) => `<button type="button" class="mk-way" data-mk-way="${k}"><span class="mk-way-ic">${ICON[k]}</span><span class="mk-way-tx"><b>${esc(t)}</b><span>${esc(s)}</span></span>${GO}</button>`;

  // my ideas and where they stand
  function ideas(box) {
    if (!box || !D() || !D().mySuggestions || !signedIn()) return;
    D().mySuggestions().then((l) => {
      if (!l.length || !box.isConnected) return;
      const st = (s) => (s === "approved" ? ["Approved", "ok"] : s === "rejected" || s === "declined" ? ["Not this time", "no"] : ["Waiting", ""]);
      box.innerHTML = `<p class="ac-kicker">Your ideas</p><div class="mk-list">${l.map((r) => `<div class="mk-row is-static"><span class="mk-row-tx"><b>${esc(r.name)}</b><span>${esc(r.note || "")}</span></span><span class="mk-chip ${st(r.status)[1]}">${st(r.status)[0]}</span></div>`).join("")}</div>`;
    }).catch(() => {});
  }

  async function sendIdea(f) {
    if (M.busy) return;
    const v = { name: f.name.value.trim(), what: f.what.value.trim(), link: f.link.value.trim() };
    if (!v.name || !v.what) { M.err = !v.name ? "Give your idea a name." : "Say what happens in it."; render(); restore(f, v); return; }
    if (!D() || !D().tplSuggest) { M.err = "Sending ideas needs the online app."; render(); restore(f, v); return; }
    if (!signedIn()) { if (window.vcAccount) await vcAccount.openSignIn("template"); if (!signedIn()) return; }
    M.busy = true; M.err = ""; render(); restore(M.el.querySelector("form"), v);
    try {
      await D().tplSuggest(v);
      M.done = { title: "Suggest an idea", head: "Idea sent", say: "You'll see the answer under Your ideas on Make a template." };
    } catch (e) { M.err = e.message; }
    M.busy = false; render();
    if (!M.done) restore(M.el.querySelector("form"), v);
  }
  const restore = (f, v) => { if (!f) return; Object.keys(v).forEach((k) => { if (f[k]) f[k].value = v[k]; }); };

  /* ── Build: the format, its settings, the rules; Try it; Save (private, publish, publish and submit) ── */
  function buildView(body, foot, title, alert) {
    const d = M.draft, sp = d.spec, rank = sp.base !== "talk";
    title.textContent = d.id ? "Edit template" : d.remix_of ? "Remix" : "Build it yourself";
    const seg = (key, opts) => `<div class="mk-seg" role="radiogroup">${opts.map((o) => `<button type="button" role="radio" aria-checked="${sp[key] === o[0]}" class="${sp[key] === o[0] ? "on" : ""}" data-mk-set="${key}" data-v="${esc(o[0])}">${esc(o[1])}</button>`).join("")}</div>`;
    const tog = (key, name) => `<button type="button" class="mk-tog" role="switch" aria-checked="${sp[key] !== false}" data-mk-tog="${key}"><span>${esc(name)}</span><i aria-hidden="true"></i></button>`;
    const P = E() ? E().PALETTES : {};
    body.innerHTML = alert + `
      <label class="mk-f"><span>Name</span><input data-mk-in="name" maxlength="40" value="${esc(d.name)}" placeholder="My ranking board" autocomplete="off"></label>
      <p class="ac-kicker">Format</p>
      ${seg("base", [["rank", "Ranking board"], ["talk", "Talking video"]])}
      <p class="mk-hint">${rank ? "Your face on top, a tier list below. Things land on their row as you say the tier." : "You talking to the camera, with a hook title, key words popping up and sounds on the beats."}</p>
      ${rank ? `<p class="ac-kicker">Tiers</p>
        <div class="mk-seg" role="radiogroup"><button type="button" role="radio" aria-checked="${!sp.tiers.length && !M.fixed}" class="${!sp.tiers.length && !M.fixed ? "on" : ""}" data-mk-tiers="said">The ones I say</button><button type="button" role="radio" aria-checked="${!!(sp.tiers.length || M.fixed)}" class="${sp.tiers.length || M.fixed ? "on" : ""}" data-mk-tiers="fixed">Always the same</button></div>
        ${sp.tiers.length || M.fixed ? `<label class="mk-f"><span>Tiers, best first</span><input data-mk-in="tiers" maxlength="120" value="${esc(sp.tiers.join(", "))}" placeholder="S, A, B, C, F" autocomplete="off"></label>` : ""}
        <p class="ac-kicker">Colours</p>
        <div class="mk-pals" role="radiogroup">${Object.keys(P).map((k) => `<button type="button" role="radio" aria-label="${esc(k)}" aria-checked="${(sp.palette || "classic") === k}" class="mk-pal${(sp.palette || "classic") === k ? " on" : ""}" data-mk-set="palette" data-v="${k}">${P[k].slice(0, 5).map((c) => `<i style="background:${c}"></i>`).join("")}</button>`).join("")}</div>
        <div class="mk-togs">${tog("title", "Title on top")}${tog("sounds", "Sound as each one lands")}</div>`
      : `<div class="mk-togs">${tog("title", "Hook title")}${tog("pops", "Key words pop up")}${tog("sounds", "Sounds on the beats")}</div>`}
      <p class="ac-kicker">Captions</p>
      <div class="mk-chips">${Object.keys(CAP_NAMES).map((k) => `<button type="button" class="at-lane${(sp.cap || "") === k ? " on" : ""}" aria-pressed="${(sp.cap || "") === k}" data-mk-set="cap" data-v="${k}">${esc(CAP_NAMES[k])}</button>`).join("")}</div>
      <label class="mk-f"><span>Rules for the AI <i>optional</i></span><textarea data-mk-in="rules" maxlength="300" rows="3" placeholder="${rank ? "Only rank foods. Keep item names to one word." : "Pop up numbers and prices. No sounds in the first 5 seconds."}">${esc(sp.rules || "")}</textarea></label>
      <label class="mk-f"><span>One line about it <i>optional</i></span><input data-mk-in="about" maxlength="160" value="${esc(d.about)}" placeholder="What people get" autocomplete="off"></label>`;
    foot.hidden = false;
    foot.innerHTML = `<div class="ac-row mk-row2"><button type="button" class="mk-sec" data-mk-try>Try it</button><button type="button" class="ac-go" data-mk-save${M.busy ? " disabled" : ""}>${M.busy ? "Saving" : "Save"}</button></div>`;
    body.querySelectorAll("[data-mk-in]").forEach((i) => i.addEventListener("input", () => {
      const k = i.dataset.mkIn;
      if (k === "name" || k === "about") d[k] = i.value;
      else if (k === "tiers") sp.tiers = i.value.split(/[,\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 8);
      else sp[k] = i.value;
    }));
    body.querySelectorAll("[data-mk-set]").forEach((b) => b.addEventListener("click", () => { sp[b.dataset.mkSet] = b.dataset.v; keep(); }));
    body.querySelectorAll("[data-mk-tog]").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.mkTog; sp[k] = sp[k] === false; keep(); }));
    body.querySelectorAll("[data-mk-tiers]").forEach((b) => b.addEventListener("click", () => { M.fixed = b.dataset.mkTiers === "fixed"; if (!M.fixed) sp.tiers = []; keep(); }));
    foot.querySelector("[data-mk-try]").addEventListener("click", tryIt);
    foot.querySelector("[data-mk-save]").addEventListener("click", askShare);
  }
  // repaint where the page was
  function keep() { const b = M.el.querySelector("#mkBody"), y = b.scrollTop; render(); b.scrollTop = y; }
  function check() {
    const d = M.draft;
    if (!String(d.name).trim()) return "Give your template a name.";
    if (d.spec.base !== "talk" && M.fixed && d.spec.tiers.length < 2) return "Add at least two tiers, with commas between them.";
    return "";
  }
  const rowOf = (d, id) => ({ id: id, name: String(d.name).trim(), about: d.about, spec: JSON.parse(JSON.stringify(d.spec)), remix_of: d.remix_of, visibility: "private", review: "none", mine: true });
  function tryIt() {
    const bad = check(); if (bad) { M.err = bad; render(); return; }
    M.err = "";
    E().addMade([rowOf(M.draft, "draft")]);
    close();
    setTimeout(() => window.vcAutoTemplates && vcAutoTemplates("u-draft"), 60);
  }
  function askShare() {
    const bad = check(); if (bad) { M.err = bad; render(); return; }
    M.err = ""; render();
    const veil = document.createElement("div");
    veil.className = "mk-veil";
    veil.innerHTML = `<div class="mk-sheet" role="dialog" aria-modal="true" aria-label="Who can use it"><span class="mk-grab" aria-hidden="true"></span><h2>Who can use it?</h2>
      ${SHARE.map((o) => `<button type="button" class="mk-share" data-share="${o.id}"><b>${esc(o.name)}</b><span>${esc(o.say)}</span></button>`).join("")}
      <button type="button" class="mk-sec" data-share-x>Cancel</button></div>`;
    M.el.appendChild(veil);   // inside the page, so it has the page's colours
    requestAnimationFrame(() => veil.classList.add("on"));
    const shut = () => { veil.classList.remove("on"); setTimeout(() => veil.remove(), 280); };
    veil.addEventListener("click", (e) => { if (e.target === veil) shut(); });
    veil.querySelector("[data-share-x]").addEventListener("click", shut);
    veil.querySelectorAll("[data-share]").forEach((b) => b.addEventListener("click", () => { shut(); save(b.dataset.share); }));
  }
  async function save(how) {
    if (M.busy) return;
    if (!D() || !D().tplSave) { M.err = "Saving templates needs the online app."; render(); return; }
    if (!signedIn()) { if (window.vcAccount) await vcAccount.openSignIn("template"); if (!signedIn()) return; }
    const d = M.draft;
    M.busy = true; render();
    try {
      const row = await D().tplSave({ id: d.id, name: d.name, about: d.about, spec: d.spec, remix_of: d.remix_of,
        visibility: how === "private" ? "private" : "public", review: how === "submit" ? "pending" : d.review === "pending" ? "pending" : "none" });
      row.mine = true;
      E().addMade([row]);
      const t = E().get("u-" + row.id);
      M.done = { title: d.name, use: t,
        head: how === "private" ? "Saved" : how === "submit" ? "Published and submitted" : "Published",
        say: how === "private" ? "It's in Work, under Your templates. Only you can see it." : how === "submit" ? "It's on your profile now. If it's approved, it becomes an official template with your name on it." : "It's on your profile. Anyone can use it with the AI." };
    } catch (e) { M.err = e.message; }
    M.busy = false; render(true);
  }

  // my templates and the published ones, into EthAutoTemplates (the pickers, Work and profiles read them there)
  let loading = null;
  function load() {
    if (!D() || !D().tplPublic || !E()) return Promise.resolve([]);
    if (loading) return loading;
    const who = owner();
    loading = Promise.all([D().tplPublic().catch(() => []), signedIn() ? D().tplMine().catch(() => []) : []]).then(([pub, mine]) => {
      if (owner() !== who) return [];   // 0.122.1: the account changed meanwhile; these were the last one's
      const seen = {}, all = [];
      mine.concat(pub).forEach((r) => { if (!seen[r.id]) { seen[r.id] = 1; all.push(r); } });
      E().addMade(all, true);
      document.dispatchEvent(new CustomEvent("eth-templates"));
      return all;
    }).finally(() => { setTimeout(() => { loading = null; }, 1000); });
    return loading;
  }
  async function remove(t) {
    if (!t || !t.uid || !D()) return false;
    try { await D().tplDelete(t.uid); await load(); return true; } catch (e) { return false; }
  }

  // 0.122.1: whose templates these are (app.js vcProjects.owner); another account signing in loads its own
  const owner = () => { try { return window.vcProjects && vcProjects.owner ? String(vcProjects.owner()) : "guest"; } catch (e) { return "guest"; } };
  document.addEventListener("eth-owner", (e) => { const d = (e && e.detail) || {}; if (d.owner === d.was) return; loading = null; load(); });
  window.EthMake = { open: open, load: load, remove: remove };
  // the list arrives once the app has settled, so a reopened project finds its template
  setTimeout(() => load(), 2500);
})();
