/* ═══════════════════════════════════════════════════════════
   next/onboard.js: the first-run onboarding (0.120.0), window.ethOnboard

   The sign-in screen's sibling (next/auth.js): the same tokens, the same brand
   header, the same step slide. Seven short steps, one thing that stands out on
   each (the crimson button, always in the same place at the bottom).
   - Endowed progress: the bar starts at 12% (opening the app counts).
   - Two one-tap questions (what for, what slows you down), then the person
     TRIES it (next/onboard-demo.js, ethObDemo: rank a few cereals); a goal they
     commit to; where they found us; then "Your plan is ready" (their answers read
     back) and straight into Auto template, where the one free run is (0.150.0).
   - Head, progress bar and foot have fixed heights; only the middle changes.
   - Signed out (a guest): it opens the first time this browser starts a project
     (vcBegin, ethNew and the landing's start buttons); this BROWSER remembers it.
   - 0.122.x signed in: the ACCOUNT decides (vcAccount.state().setup, from the
     server's eth_setup): it opens while setup.onboarded is false, after any kind
     of sign-in (email, Google's button, the redirect, a restored session), at the
     first safe moment (never over an edit or the sign-in screen), never on
     unknown. A new account first picks its username (the "name" step, when the
     server made one up: setup.handleChosen false); answers given here as a guest
     are not asked again. Finishing or skipping marks the account (eth_onboarded).
   State: localStorage "eth-ob" (resumes at the last step; uid: the account it
   belongs to, null for a guest); on finish also "vc-onboard" (next/flow.js
   reads setup.level) and "eth-ob-acct-<id>". Never on the public site.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const KEY = "eth-ob";
  const STEPS = ["hello", "why", "pain", "try", "goal", "found", "ready"];
  const SPRING = "cubic-bezier(0.32, 0.72, 0, 1)";
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const log = (kind, data) => { try { if (window.EthData && EthData.log) EthData.log(kind, data); } catch (e) {} };
  const save = (rec) => { try { if (typeof window.ethOnboardSave === "function") { const p = window.ethOnboardSave(rec); if (p && p.catch) p.catch(() => {}); } } catch (e) {} };

  /* ── storage ── */
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  // uid: the account these answers belong to (null: a guest's); auto: marked done without answers (a device with projects)
  const blank = () => ({ v: 1, uid: null, done: false, skipped: false, auto: false, at: Date.now(), step: STEPS[0], answers: { why: null, pain: null, goal: null, found: null, foundOther: "" }, demo: { done: false, secs: null } });
  let R = (() => { const r = read(); if (!r || r.v !== 1) return blank(); const b = blank(); return Object.assign(b, r, { answers: Object.assign(b.answers, r.answers || {}), demo: Object.assign(b.demo, r.demo || {}) }); })();
  const write = () => { R.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) {} };
  const record = () => JSON.parse(JSON.stringify(R));
  function markDone(skipped) { R.done = true; R.skipped = !!skipped; R.auto = false; write(); }

  /* ── who needs it ──
     A guest: this browser (eth-ob done, the old onboarding's vc-onboard, or projects already on this device).
     Signed in: only the account's server flag; this browser's flags don't count. Unknown (the server couldn't be
     read, or only a copy cached before this page load) counts as done: it never opens on unknown. */
  const MARK = (id) => "eth-ob-acct-" + id;
  const marked = (id) => { try { return !!localStorage.getItem(MARK(id)); } catch (e) { return false; } };
  function acct() {   // a real signed-in account (not the accounts preview), or null
    try { const a = window.vcAccount && vcAccount.state ? vcAccount.state() : null; return a && a.signedIn && !a.preview && a.id ? a : null; } catch (e) { return null; }
  }
  const known = (a) => { const s = a && a.setup; return !!(s && s.fresh !== false && typeof s.onboarded === "boolean"); };
  const acctNeeds = (a) => known(a) && a.setup.onboarded === false && !marked(a.id);
  function isDone() {
    if (window.ETH_PUBLIC) return true;
    const a = acct();
    if (a) return !acctNeeds(a);
    if (R.done) return true;
    try { if (localStorage.getItem("vc-onboard")) return true; } catch (e) {}
    return false;
  }
  function checkProjects() {
    try {
      if (acct() || isDone() || isOpen() || !window.vcProjects || !vcProjects.list) return;
      Promise.resolve(vcProjects.list()).then((l) => { if (Array.isArray(l) && l.length && !R.done && !isOpen() && !acct()) { markDone(false); R.auto = true; write(); } }).catch(() => {});
    } catch (e) {}
  }

  /* ── icons ── */
  const I = {
    back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
    mark: '<svg class="brand-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-in" x="3" y="9.8" width="5" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-cut" x="9.5" y="9.8" width="7.5" height="4.4" rx="1.4" fill="#dc143c"/><rect x="3" y="17.6" width="18" height="4.4" rx="1.4" fill="currentColor"/></svg>',
    tick: '<svg class="ob-tick" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 12.5l4 4 8-9" fill="none"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>'
  };

  /* ── the copy (owner-approved; nothing here promises what isn't always true) ── */
  const WHY = [["business", "My business"], ["brand", "My personal brand"], ["clients", "Clients I work for"], ["fun", "Just for fun"]];
  const PAIN = [["time", "Editing takes too long"], ["ideas", "Not knowing what works"], ["consistency", "Posting consistently"], ["polish", "Making it look professional"]];
  const GOAL = [["w1", "Once a week", "Casual"], ["w3", "3 times a week", "Steady"], ["w5", "5 times a week", "Serious"], ["daily", "Every day", "All in"]];
  const FOUND = [["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["ai", "AI"]];
  // the one free Auto template, in the words the What works page uses (always true: it says how it is given)
  const FREE_LINE = "Each person can get one free Auto template, after signing in with Google. After that, AI edits use Tokens from a plan. Editing by hand is free.";
  // the plan that fits the goal they chose (account.js PLANS "for": Creator "Posting every week", Pro "Posting most days")
  const PLAN_FOR = { w1: "creator", w3: "creator", w5: "pro", daily: "pro" };
  function demoLine(secs) {
    const s = secs == null ? "" : String(secs);
    return {
      time: "No timeline, no keyframes. On your own video you just talk; Ethlenos hears each pick and builds the board.",
      ideas: "Ranking videos are one of the templates in Ethlenos. You talk; it hears each pick and builds the board.",
      consistency: "A format like this is quick to repeat. You talk; Ethlenos hears each pick and builds the board.",
      polish: "Same board, same motion, on your own video. You talk; Ethlenos hears each pick and builds it."
    }[R.answers.pain] || "On your own video you just talk; Ethlenos hears each pick and builds the board.";
  }

  // the hands-on demo (next/onboard-demo.js); without it, the template's own clip
  let tryFallback = false;
  const hasDemo = () => !tryFallback && !!(window.ethObDemo && typeof ethObDemo.mount === "function");
  const tryFallbackHTML = () => `<div class="ob-swap"><div>${head("try", "See it work.", "This is a template: a ranking video that builds itself from what you say.")}</div></div>
    <div class="ob-demo-host ob-demo-fallback"><div class="ob-reel ob-reel-fill"><video src="next/at/r01.mp4" poster="next/at/r01.jpg" muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video></div></div>`;
  function playIn(el) { el.querySelectorAll("video").forEach((v) => { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); }); }

  /* ── the layer ── */
  // seq: this run's steps (a guest: STEPS; an account: the username first if needed, no hello); mode: guest | account | preview
  let seq = STEPS.slice(), mode = "guest", acctId = null, skipBtn;
  let root, bodyEl, barEl, backBtn, primary, quiet, cur = -1, stepEl = null, resolveIt = null, opts = {}, demo = null, timer = 0, onPrimary = null, onQuiet = null, opened = false, lastFocus = null;
  const isOpen = () => !!(root && !root.hidden);
  function mount() {
    root = document.createElement("div");
    root.className = "ob"; root.hidden = true;
    root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Welcome to Ethlenos");
    root.innerHTML = `<header class="ob-head">
        <button type="button" class="ob-icon" data-ob-back aria-label="Back">${I.back}</button>
        <span class="ob-brand">${I.mark}<span class="brand-word">Ethlenos</span></span>
        <button type="button" class="ob-skip" data-ob-skip>Skip</button></header>
      <div class="ob-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><span></span></div>
      <main class="ob-body"></main>
      <footer class="ob-foot"><button type="button" class="ob-primary">Continue</button><div class="ob-quiet-line"><button type="button" class="ob-quiet" hidden></button></div></footer>
      <p class="ob-sr" aria-live="polite"></p>`;
    document.body.appendChild(root);
    bodyEl = root.querySelector(".ob-body"); barEl = root.querySelector(".ob-bar"); backBtn = root.querySelector("[data-ob-back]");
    primary = root.querySelector(".ob-primary"); quiet = root.querySelector(".ob-quiet");
    backBtn.addEventListener("click", back);
    skipBtn = root.querySelector("[data-ob-skip]");
    skipBtn.addEventListener("click", () => { if (seq[cur] !== "name") end("skip"); });
    primary.addEventListener("click", () => { if (!primary.disabled && onPrimary) onPrimary(); });
    quiet.addEventListener("click", () => { if (onQuiet) onQuiet(); });
    root.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); if (cur > 0) back(); return; }
      if (e.key === "Tab") trap(e);
    });
    // the on-screen keyboard: the layer follows the visible part of the screen, so the field and the button stay above it
    if (window.visualViewport) {
      const fit = () => {
        if (!isOpen()) return;
        const vv = window.visualViewport, kb = window.innerHeight - vv.height > 120;
        root.style.height = kb ? vv.height + "px" : "";
        root.style.transform = kb && vv.offsetTop ? `translateY(${vv.offsetTop}px)` : "";
        root.classList.toggle("ob-kb", kb);
      };
      visualViewport.addEventListener("resize", fit); visualViewport.addEventListener("scroll", fit);
    }
  }
  function trap(e) {
    const f = [...root.querySelectorAll("button, input, [tabindex]:not([tabindex='-1'])")].filter((x) => !x.disabled && !x.hidden && x.offsetParent !== null && getComputedStyle(x).visibility !== "hidden" && !x.closest(".ob-step.out"));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ── steps ── */
  function choicesHTML(list, val, name, tag) {
    return `<div class="ob-choices" role="radiogroup" aria-labelledby="ob-h-${name}">${list.map(([v, l, t], i) =>
      `<button type="button" class="ob-choice" role="radio" data-v="${v}" aria-checked="${val === v}" tabindex="${val === v || (!val && i === 0) ? 0 : -1}"><span class="ob-choice-tx">${esc(l)}</span>${tag && t ? `<span class="ob-tag">${esc(t)}</span>` : ""}${I.tick}</button>`).join("")}</div>`;
  }
  // radiogroup: click or Space picks; arrows move the focus and the pick (never auto-advance from the keyboard)
  function wireChoices(el, get, set, auto, extra) {
    const btns = () => [...el.querySelectorAll(".ob-choice[role=radio]")];
    const paint = () => { const v = get(); btns().forEach((b) => { const on = b.dataset.v === v; b.setAttribute("aria-checked", String(on)); b.tabIndex = on || (!btns().some((x) => x.dataset.v === v) && b === btns()[0]) ? 0 : -1; }); };
    btns().forEach((b) => {
      b.addEventListener("click", () => { set(b.dataset.v); paint(); if (auto) { clearTimeout(timer); timer = setTimeout(() => { if (stepEl === el) next(); }, still() ? 0 : 240); } });
      b.addEventListener("keydown", (e) => {
        const all = btns(), i = all.indexOf(b);
        let j = -1;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") j = i + 1;
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") j = i - 1;
        else return;
        e.preventDefault();
        if (extra && j >= all.length && (e.key === "ArrowDown" || e.key === "ArrowRight")) { extra.focus(); return; }
        j = (j + all.length) % all.length;
        set(all[j].dataset.v); paint(); all[j].focus();
      });
    });
    paint();
    return paint;
  }
  function head(id, h1, lead, eyebrow) {
    return `${eyebrow ? `<p class="ob-eyebrow">${esc(eyebrow)}</p>` : ""}<h1 class="ob-h1" id="ob-h-${id}" tabindex="-1">${esc(h1)}</h1>${lead != null ? `<p class="ob-lead">${esc(lead)}</p>` : ""}`;
  }

  /* ── the username (0.122.x): a new account picks its own, like Instagram; never one made up for them ──
     Filled in with the first suggestion (eth_handle_suggest), checked as they type (eth_handle_check, 350 ms after
     the last key; an older answer never overrides a newer one), saved with eth_handle_set. The status line and the
     suggestions keep their room, so nothing moves while typing, checking or showing an error. */
  const RULE = /^[a-z0-9_.]{3,24}$/;
  const machineMade = (h) => !h || /^user\d+$/.test(h) || /\d{4}$/.test(h);
  const cleanHandle = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 24);
  const NAME_MSG = { taken: "That username is taken.", reserved: "That one is reserved.", invalid: "3 to 24 letters, numbers, dots or underscores.", offline: "Can't check right now. Try again.", signin: "Sign in again to save it." };
  // ?onboard=name (a preview, signed in or not): made-up answers, nothing is saved
  const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
  const PREVIEW_API = {
    handleCheck: (h) => wait(420, !RULE.test(h) ? { ok: false, status: "invalid" } : /^(alex|maria|test|alex\.makes\.videos)$/.test(h) ? { ok: false, status: "taken" } : /^(ethlenos|admin|support|help)$/.test(h) ? { ok: false, status: "reserved" } : { ok: true, status: "ok" }),
    handleSuggest: () => wait(300, { ok: true, list: ["alex.makes", "alexvideos", "alex_studio", "hey.alex"] }),
    handleSet: (h) => PREVIEW_API.handleCheck(h)
  };
  const nameApi = () => (mode === "preview" || !window.vcAccount || !vcAccount.handleCheck ? PREVIEW_API : window.vcAccount);
  let N = null;
  function nameStatus(s) {
    if (!N) return;
    const st = N.st;
    st.dataset.s = s || "";
    st.innerHTML = s === "checking" ? '<span class="ob-spin" aria-hidden="true"></span>Checking'
      : s === "ok" ? `${I.tick}Available` : esc(NAME_MSG[s] || "");
  }
  function paintSugs() {
    if (!N) return;
    N.box.querySelectorAll(".ob-sug").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === N.val)));
  }
  function renderSugs() {
    if (!N) return;
    N.box.innerHTML = N.sugs.map((v) => `<button type="button" class="ob-sug" data-v="${esc(v)}" aria-pressed="false">@${esc(v)}</button>`).join("");
    N.box.querySelectorAll(".ob-sug").forEach((b) => b.addEventListener("click", () => { if (N && !N.saving) { N.touched = true; setHandle(b.dataset.v, 0); } }));
    paintSugs();
  }
  function setHandle(v, waitMs) { if (!N) return; N.inp.value = v; checkHandle(v, waitMs); }
  function checkHandle(v, waitMs) {
    const n = N;
    n.val = v; n.ok = ""; clearTimeout(n.t);
    const my = ++n.seq;
    paintSugs(); sync();
    if (!v) { nameStatus(""); return; }
    if (!RULE.test(v)) { nameStatus(""); n.t = setTimeout(() => { if (N === n && my === n.seq) nameStatus("invalid"); }, waitMs); return; }
    nameStatus("checking");
    n.t = setTimeout(() => {
      Promise.resolve(nameApi().handleCheck(v)).catch(() => ({ status: "offline" })).then((r) => {
        if (N !== n || my !== n.seq || n.val !== v) return;   // an older answer, or the step is gone: ignored
        const s = (r && r.status) || "offline";
        if (s === "ok") n.ok = v;
        nameStatus(s); sync();
      });
    }, waitMs);
  }
  function loadSugs(prefill) {
    const n = N;
    Promise.resolve(nameApi().handleSuggest(n.seeds)).catch(() => ({ list: [] })).then((r) => {
      if (N !== n) return;
      n.sugs = ((r && r.list) || []).filter((x) => RULE.test(x)).slice(0, 4);
      renderSugs();
      if (prefill && !n.touched && !n.saving && n.sugs[0]) setHandle(n.sugs[0], 0);
    });
  }
  function wireName(el) {
    const a = acct();
    N = { el, inp: el.querySelector(".ob-name-in"), st: el.querySelector(".ob-status"), box: el.querySelector(".ob-sugs"),
      val: "", ok: "", seq: 0, t: 0, saving: false, touched: false, sugs: [], seeds: [] };
    const n = N, inp = n.inp;
    if (a && a.profile && a.profile.name) n.seeds.push(String(a.profile.name));
    if (a && a.email) n.seeds.push(String(a.email).split("@")[0]);
    // until the suggestions come: the account's handle, unless it looks made up by the server
    const now = a && a.profile && a.profile.handle ? cleanHandle(a.profile.handle) : "";
    if (now && !machineMade(now)) setHandle(now, 0); else nameStatus("");
    loadSugs(true);
    inp.addEventListener("input", () => {
      const raw = inp.value, pos = inp.selectionStart == null ? raw.length : inp.selectionStart, v = cleanHandle(raw);
      if (v !== raw) { const p = cleanHandle(raw.slice(0, pos)).length; inp.value = v; try { inp.setSelectionRange(p, p); } catch (e) {} }
      n.touched = true;
      if (v !== n.val) checkHandle(v, 350);
    });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); if (!primary.disabled) onPrimary(); } });
    inp.addEventListener("focus", () => setTimeout(() => { if (document.activeElement === inp) inp.closest(".ob-field").scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); }, 320));
    if (!n.val) setTimeout(() => { if (N === n && !n.val && !n.touched) inp.focus({ preventScroll: true }); }, still() ? 0 : 320);
  }
  function saveName() {
    const n = N;
    if (!n || n.saving || !n.val || n.ok !== n.val) return;
    const v = n.val;
    n.saving = true; n.inp.readOnly = true; primary.textContent = "Saving"; sync();
    Promise.resolve(nameApi().handleSet(v)).catch(() => ({ status: "offline" })).then((r) => {
      if (N !== n) return;
      n.saving = false; n.inp.readOnly = false; primary.textContent = "Continue";
      const s = (r && r.status) || (r && r.ok ? "ok" : "offline");
      if (s === "ok") { log("onboard_name", { preview: mode === "preview" }); next(); return; }
      n.ok = ""; nameStatus(s); sync();
      if (s === "taken") loadSugs(false);
    });
  }

  const S = {
    name: {
      html: () => `${head("name", "Pick your username.", "This is how people find you on Ethlenos. You can change it later.", mode === "preview" ? "Preview. Nothing is saved." : null)}
        <div class="ob-name">
          <label class="ob-field"><span class="ob-at" aria-hidden="true">@</span><input class="ob-name-in" type="text" name="username" maxlength="24" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Username" aria-describedby="ob-name-st"></label>
          <p class="ob-status" id="ob-name-st" aria-live="polite"></p>
          <p class="ob-sug-h" id="ob-sug-h">Suggestions</p>
          <div class="ob-sugs" role="group" aria-labelledby="ob-sug-h"></div>
        </div>`,
      primary: "Continue",
      ready: () => !!(N && !N.saving && N.val && N.ok === N.val),
      onPrimary() { saveName(); },
      wire(el) { wireName(el); }
    },
    hello: {
      html: () => `${head("hello", "Your first video, in about a minute.", "A few quick taps, then you try it yourself.", "Welcome")}
        <div class="ob-reel"><video src="site/story/short.mp4" poster="site/story/short.webp" muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video></div>`,
      primary: "Get started", quiet: "I already have an account",
      wire(el) { playIn(el); },
      onQuiet() { end("account"); }
    },
    why: {
      html: () => head("why", "What are your videos for?", null) + choicesHTML(WHY, R.answers.why, "why"),
      primary: "Continue", ready: () => !!R.answers.why,
      wire(el) { wireChoices(el, () => R.answers.why, (v) => { R.answers.why = v; write(); sync(); }, true); }
    },
    pain: {
      html: () => head("pain", "What slows you down most?", null) + choicesHTML(PAIN, R.answers.pain, "pain"),
      primary: "Continue", ready: () => !!R.answers.pain,
      wire(el) { wireChoices(el, () => R.answers.pain, (v) => { R.answers.pain = v; write(); sync(); }, true); }
    },
    try: {
      html: () => {
        if (!hasDemo()) return tryFallbackHTML();
        const done = R.demo.done;
        return `<div class="ob-swap${done ? " is-done" : ""}">
            <div class="ob-swap-a" ${done ? 'aria-hidden="true"' : ""}><h1 class="ob-h1" ${done ? "" : 'id="ob-h-try" tabindex="-1"'}>Try it. Rank these cereals.</h1><p class="ob-lead">Tap where each one goes.</p></div>
            <div class="ob-swap-b" ${done ? "" : 'aria-hidden="true"'}><h1 class="ob-h1" ${done ? 'id="ob-h-try" tabindex="-1"' : ""}>You just made a ranking video.</h1><p class="ob-lead" data-ob-demo-line>${esc(demoLine(done ? R.demo.secs : "00"))}</p></div>
          </div><div class="ob-demo-host"></div>`;
      },
      primary: "Continue",
      ready: () => !hasDemo() || R.demo.done,
      quiet: () => (hasDemo() && !R.demo.done ? "Skip the demo" : ""),
      onQuiet() { next(); },
      wire(el) {
        tryFallback = false;
        if (!hasDemo()) return playIn(el);
        const host = el.querySelector(".ob-demo-host");
        // the demo starts fresh each time the step is shown; a finished one keeps its words above
        try {
          demo = ethObDemo.mount(host, {
            onProgress() {},
            onDone(r) {
              if (stepEl !== el) return;
              const secs = r && r.secs != null ? Math.max(1, Math.round(r.secs)) : null;
              R.demo = { done: true, secs }; write();
              const sw = el.querySelector(".ob-swap"), a = sw.querySelector(".ob-swap-a"), b = sw.querySelector(".ob-swap-b");
              b.querySelector("[data-ob-demo-line]").textContent = demoLine(secs);
              a.querySelector("h1").removeAttribute("id"); a.querySelector("h1").removeAttribute("tabindex"); a.setAttribute("aria-hidden", "true");
              b.querySelector("h1").id = "ob-h-try"; b.querySelector("h1").tabIndex = -1; b.removeAttribute("aria-hidden");
              sw.classList.add("is-done");
              root.querySelector(".ob-sr").textContent = "You just made a ranking video. " + demoLine(secs);
              sync();
            }
          }) || null;
        } catch (e) { demo = null; }
        if (!demo) {   // the template isn't there: the fallback, in place
          tryFallback = true;
          el.querySelector(".ob-col").innerHTML = tryFallbackHTML();
          sync(); playIn(el);
          const h = el.querySelector("h1[tabindex]"); if (h && root.contains(document.activeElement)) h.focus({ preventScroll: true });
        }
      }
    },
    goal: {
      html: () => head("goal", "How often do you want to post?", "Pick a goal. You can change it any time.") + choicesHTML(GOAL, R.answers.goal, "goal", true),
      primary: "Commit to my goal", quiet: "Not now", ready: () => !!R.answers.goal,
      onQuiet() { R.answers.goal = null; write(); next(); },
      wire(el) { wireChoices(el, () => R.answers.goal, (v) => { R.answers.goal = v; write(); sync(); }, false); }
    },
    found: {
      html: () => head("found", "Where did you find us?", "It helps us know where to show up.") +
        choicesHTML(FOUND, R.answers.found, "found").replace(/<\/div>$/, `<label class="ob-choice ob-other${R.answers.found === "other" ? " is-on" : ""}"><span class="ob-choice-tx">Other</span><input type="text" class="ob-other-in" placeholder="Tell us where" maxlength="60" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" aria-label="Other: tell us where" value="${esc(R.answers.foundOther || "")}">${I.tick}</label></div>`),
      primary: "Continue", quiet: "Skip",
      ready: () => !!R.answers.found && (R.answers.found !== "other" || !!(R.answers.foundOther || "").trim()),
      onQuiet() { R.answers.found = null; R.answers.foundOther = ""; write(); next(); },
      wire(el) {
        const inp = el.querySelector(".ob-other-in"), row = el.querySelector(".ob-other");
        const paintOther = () => row.classList.toggle("is-on", R.answers.found === "other");
        const paint = wireChoices(el, () => R.answers.found, (v) => { R.answers.found = v; write(); paintOther(); sync(); }, false, inp);
        inp.addEventListener("input", () => {
          R.answers.foundOther = inp.value.slice(0, 60);
          if (inp.value.trim()) R.answers.found = "other"; else if (R.answers.found === "other") R.answers.found = null;
          write(); paint(); paintOther(); sync();
        });
        inp.addEventListener("focus", () => {
          if (inp.value.trim()) { R.answers.found = "other"; write(); paint(); paintOther(); sync(); }
          setTimeout(() => { if (document.activeElement === inp) row.scrollIntoView({ block: "center", behavior: still() ? "auto" : "smooth" }); }, 320);
        });
        inp.addEventListener("keydown", (e) => {
          if (e.key === "ArrowUp") { e.preventDefault(); const r = [...el.querySelectorAll(".ob-choice[role=radio]")]; r[r.length - 1].focus(); }
          if (e.key === "Enter") { e.preventDefault(); if (!primary.disabled) onPrimary(); else inp.blur(); }
        });
        paintOther();
      }
    },
    /* 0.150.0 the end: their answers, read back from their answers (what it's for, the goal), and the one way in that
       matches the real app's first step: Auto template, where Ethlenos picks a proven format for their video. The
       free line says only what is always true; "is free" only when the server says this account still has it. */
    ready: {
      html: () => {
        const a = R.answers, rows = [];
        const why = (WHY.find((x) => x[0] === a.why) || [])[1], goal = (GOAL.find((x) => x[0] === a.goal) || [])[1];
        if (why) rows.push(["Videos for", why]);
        if (goal) rows.push(["Goal", goal]);
        rows.push(["Start with", "Auto template"]);
        return `<div class="ob-done" aria-hidden="true"><svg viewBox="0 0 52 52" width="64" height="64"><circle cx="26" cy="26" r="24" fill="none"/><path d="M15 27l7 7 15-16" fill="none"/></svg></div>
        ${head("ready", "You're all set.", "Add a video. Ethlenos picks the format that fits it and makes the edit.")}
        <dl class="ob-plan">${rows.map(([k, v]) => `<div class="ob-plan-row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        <p class="ob-fine" data-ob-free>${esc(FREE_LINE)}</p>`;
      },
      primary: "Make my first video", quiet: "Look around first",
      onPrimary() { end("primary", "templates"); },
      onQuiet() { end("look"); },
      wire(el) {
        const line = el.querySelector("[data-ob-free]"), A = window.vcAccount;
        if (!line || !acct() || !A || !A.freeState) return;
        Promise.resolve(A.freeState()).then((r) => { if (r && r.free === true && line.isConnected) line.textContent = "Your first Auto template is free. After that, AI edits use Tokens from a plan."; }).catch(() => {});
      }
    }
  };

  // the foot and the head follow the step; their sizes never change
  function sync() {
    const id = seq[cur], d = S[id];
    // a username must be confirmed (one tap: the field is filled in), so the head's Skip steps aside, keeping its place
    const noSkip = id === "name";
    skipBtn.style.visibility = noSkip ? "hidden" : ""; skipBtn.tabIndex = noSkip ? -1 : 0;
    const ok = d.ready ? d.ready() : true;
    primary.disabled = !ok;
    primary.setAttribute("aria-disabled", String(!ok));
    const q = typeof d.quiet === "function" ? d.quiet() : d.quiet || "";
    quiet.textContent = q; quiet.hidden = !q;
  }
  function progress(i) { const n = seq.length, p = i >= n ? 1 : n > 1 ? 0.12 + (i / (n - 1)) * 0.88 : 0.12; barEl.firstChild.style.transform = `scaleX(${p})`; barEl.setAttribute("aria-valuenow", String(Math.round(p * 100))); }

  function show(i, dir) {
    clearTimeout(timer);
    const id = seq[i], d = S[id], from = cur >= 0 ? seq[cur] : (opts.from || "start");
    if (cur >= 0 && cur !== i) leaveStep();
    cur = i;
    if (mode !== "preview") { R.step = id; write(); }
    tryFallback = false;
    backBtn.style.visibility = i > 0 ? "visible" : "hidden";
    backBtn.tabIndex = i > 0 ? 0 : -1;
    progress(i);
    const el = document.createElement("section");
    el.className = "ob-step ob-step-" + id;
    el.innerHTML = `<div class="ob-col">${d.html()}</div>`;
    const old = stepEl;
    stepEl = el;
    if (old) {
      if (!still() && dir) {
        old.classList.add("out", dir < 0 ? "to-r" : "to-l");
        old.style.top = -bodyEl.scrollTop + "px";
        old.setAttribute("aria-hidden", "true"); old.inert = true;
        setTimeout(() => old.remove(), 300);
        el.classList.add("in", dir < 0 ? "from-l" : "from-r");
        el.addEventListener("animationend", () => el.classList.remove("in", "from-l", "from-r"), { once: true });
      } else old.remove();
    }
    bodyEl.appendChild(el);
    bodyEl.scrollTop = 0;
    primary.textContent = d.primary || "Continue";
    onPrimary = d.onPrimary || (() => next());
    onQuiet = d.onQuiet || null;
    sync();
    if (d.wire) d.wire(el);
    const h = el.querySelector("h1[tabindex]");
    if (h) h.focus({ preventScroll: true });
    log("onboard", { step: id, i, from });
  }
  function leaveStep() {
    if (N) { clearTimeout(N.t); N = null; }
    if (demo) { try { demo.destroy && demo.destroy(); } catch (e) {} demo = null; }
    if (stepEl) stepEl.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch (e) {} });
  }
  function next() {
    // the answers go to the server when "found" is left forward (answered or skipped); never blocks
    if (seq[cur] === "found") save(record());
    if (cur < seq.length - 1) show(cur + 1, 1);
    else end("named");   // only the username step can be last without its own ending (an account that answered as a guest)
  }
  function back() { if (cur > 0) show(cur - 1, -1); }

  /* ── open and end ── */
  // this run's steps. A guest: all of them. An account: the username first (if the server made one up), no hello
  // (they already chose to join). Answers this browser gave as a guest (done, and nobody else's) are not asked again.
  function plan(o) {
    if (o.preview === "name") { mode = "preview"; acctId = null; seq = ["name"]; return; }
    const a = acct();
    if (!a) { mode = "guest"; acctId = null; if (R.done) R = blank(); seq = STEPS.slice(); return; }
    mode = "account"; acctId = a.id;
    if (R.uid && R.uid !== a.id) R = blank();   // another account's answers: not theirs; a fresh record
    const needName = !!(a.setup && a.setup.handleChosen === false);
    if (R.done && !R.auto && o.from !== "manual") { seq = needName ? ["name"] : []; return; }
    if (R.done) R = blank();
    R.uid = a.id; write();
    seq = (needName ? ["name"] : []).concat(STEPS.filter((x) => x !== "hello"));
  }
  function histOverlay() { return window.ethHist || (window.ethHist = (() => {   // a function: hoisted, so usable from any point of this file
    /* An overlay's place in the history (shared by addsheet, Settings, account, sign in, sheets, Results, onboarding).
       open(k) adds an entry, or takes over the one an overlay has just given back; close(k) gives it back: Back runs a
       moment later, unless another overlay took the entry over first (an overlay that opens the next one at once).
       close resolves once that Back has landed, for a page that must open after it with an entry of its own. */
    const mark = (st) => Object.assign({}, st || {});
    return {
      open(k) { const st = mark(history.state), spent = st.spent; delete st.spent; st[k] = 1; try { if (spent) history.replaceState(st, ""); else history.pushState(st, ""); } catch (e) {} },
      close(k) {
        if (!(history.state && history.state[k])) return Promise.resolve();
        const st = mark(history.state); delete st[k]; st.spent = 1;
        try { history.replaceState(st, ""); } catch (e) {}
        return new Promise((ok) => setTimeout(() => {
          if (!(history.state && history.state.spent)) { ok(); return; }
          const t = setTimeout(ok, 600); window.addEventListener("popstate", () => { clearTimeout(t); ok(); }, { once: true });
          try { history.back(); } catch (e) { ok(); }
        }, 0));
      }
    };
  })()); }
  function open(o) {
    if (window.ETH_PUBLIC) return Promise.resolve({ how: "public" });
    if (isOpen()) return new Promise((r) => { const prev = resolveIt; resolveIt = (v) => { if (prev) prev(v); r(v); }; });
    if (!root) mount();
    opts = Object.assign({ from: "manual" }, o || {});
    plan(opts);
    if (!seq.length) { quietFinish(); return Promise.resolve({ how: "answered", action: null, skipped: !!R.skipped }); }
    opened = true;
    lastFocus = document.activeElement;
    root.hidden = false;
    document.documentElement.classList.add("ob-on");
    document.body.classList.add("ob-open");
    root.classList.remove("ob-leave");
    if (!still()) { root.classList.add("ob-enter"); setTimeout(() => root.classList.remove("ob-enter"), 420); }
    cur = -1; stepEl = null; bodyEl.innerHTML = "";
    show(startAt(), 0);
    // its own history entry: the phone's Back goes one step back, and from the first step closes it (nothing is marked done)
    if (!(history.state && history.state.ob)) histOverlay().open("ob");
    return new Promise((r) => { resolveIt = r; });
  }
  // back to the step they were on; the username always comes first while it is still needed
  function startAt() { const i = seq.indexOf(R.step); return i < 0 || seq[0] === "name" ? 0 : i; }
  function close() {
    if (!isOpen()) return;
    leaveStep();
    clearTimeout(timer);
    const done = () => { root.hidden = true; root.classList.remove("ob-leave"); root.style.height = ""; root.style.transform = ""; bodyEl.innerHTML = ""; stepEl = null; cur = -1; };
    document.documentElement.classList.remove("ob-on");
    document.body.classList.remove("ob-open");
    if (still()) done(); else { root.classList.add("ob-leave"); setTimeout(done, 260); }
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  /* an account is done with it (finished, skipped, or answered before as a guest): the server's flag (eth_onboarded),
     once more later if that fails, and a mark on this browser so a failed call never reopens it here in a loop */
  function finishAccount(id, retryOnly) {
    if (!id) return;
    if (!retryOnly) { try { localStorage.setItem(MARK(id), String(Date.now())); } catch (e) {} }
    const go = (n) => Promise.resolve(window.vcAccount && vcAccount.markOnboarded ? vcAccount.markOnboarded() : { ok: false })
      .catch(() => ({ ok: false })).then((r) => { if ((!r || !r.ok) && n < 1) setTimeout(() => go(n + 1), 20000); });
    go(0);
  }
  // the guest's answers become this account's (no screen): the record's owner, the answers relinked, the server's flag
  function quietFinish() {
    if (!acctId) return;
    R.uid = acctId; write();
    save(record());
    finishAccount(acctId);
  }
  // how: "primary" (the last step's button or a card), "skip" (head Skip), "look" (Look around first), "account",
  // "named" (the username was the only step: the rest was answered as a guest)
  function end(how, action) {
    const skipped = how === "skip" || how === "account", m = mode, o = opts;
    if (m === "preview") {   // ?onboard=name: nothing is kept
      close();
      const r0 = resolveIt; resolveIt = null;
      leaveHistory().then(() => { if (r0) r0({ how: "preview", action: null, skipped: false }); });
      return;
    }
    if (how === "named") quietFinish();
    else {
      markDone(skipped);
      if (m === "account") { R.uid = acctId; write(); }
      const a = R.answers;
      try {
        const setup = { cat: "all", way: "auto", level: a.goal === "daily" ? "light" : "standard", plan: PLAN_FOR[a.goal] || "creator" };
        localStorage.setItem("vc-onboard", JSON.stringify({ answers: a, setup, at: Date.now() }));
      } catch (e) {}
      log("onboard_done", { skipped, why: a.why, pain: a.pain, goal: a.goal, found: a.found === "other" ? "other:" + (a.foundOther || "") : a.found, demo: R.demo.done ? (R.demo.secs || true) : false, how, step: seq[cur], account: m === "account" });
      save(record());
      if (m === "account") finishAccount(acctId);
    }
    if (how === "named") progress(seq.length);
    close();
    const r = resolveIt; resolveIt = null;
    leaveHistory().then(() => new Promise((ok) => setTimeout(ok, still() ? 0 : 60))).then(() => {
      if (how === "primary") {
        const tpl = action !== "clip" && typeof (window.vcAutoTemplate || window.vcAutoTemplates) === "function";   // 0.150.0: everyone starts where the free run is
        if (tpl) (window.vcAutoTemplate || window.vcAutoTemplates)(); else newRaw();
      } else if (how === "account") {
        if (window.vcAccount && vcAccount.openSignIn) vcAccount.openSignIn("account");
      } else if ((how === "skip" || how === "named") && typeof o.then === "function") {
        try { o.then(); } catch (e) {}
      }
      if (r) r({ how, action: action || null, skipped });
    });
  }
  // close without an answer (the account turned out not to need it), then carry on with what was waiting
  window.addEventListener("popstate", () => {
    if (!isOpen() || (history.state && history.state.ob)) return;
    if (cur > 0) { histOverlay().open("ob"); back(); return; }
    close(); const r = resolveIt; resolveIt = null; if (r) r({ how: "dismissed" });
  });
  // gives the entry back first, so a page the run opens next (o.then) keeps its own entry
  const leaveHistory = () => histOverlay().close("ob");
  async function closeRun(v) {
    const o = opts;
    const r0 = resolveIt; resolveIt = null;   // the Back that leaveHistory makes must not read as a dismissal
    close();
    await leaveHistory();
    resolveIt = r0;
    const r = resolveIt; resolveIt = null;
    if (typeof o.then === "function") { try { o.then(); } catch (e) {} }
    if (r) r(v);
  }

  /* ── triggers ── */
  // the first time a new person starts a project: vcBegin, ethNew (the Create tab, the menu) and the landing's buttons
  const eligible = () => !isDone() && !isOpen() && !document.querySelector(".auth.open") && document.body.dataset.screen !== "editor";
  function intercept(then) { open({ from: "start", then }); }
  let rawNew = null, rawBegin = null;
  function newRaw() { if (typeof rawNew === "function") rawNew(); else if (typeof window.ethNew === "function") window.ethNew(); }
  function wrapGlobal(name, store) {
    let raw = window[name];
    store(raw);
    const wrapped = function () {
      const args = arguments, self = this;
      if (typeof raw !== "function") return;
      if (eligible()) return intercept(() => raw.apply(self, args));
      return raw.apply(self, args);
    };
    try {
      Object.defineProperty(window, name, {
        configurable: true, enumerable: true,
        get: () => (typeof raw === "function" ? wrapped : raw),
        // flow.js sets vcBegin in its start(), maybe after a retry: whoever sets it later is wrapped too
        set: (v) => { raw = v; store(v); }
      });
    } catch (e) {}
  }
  wrapGlobal("vcBegin", (v) => { rawBegin = v; });
  wrapGlobal("ethNew", (v) => { rawNew = v; });
  // the landing's buttons call public.js and landing.js privately, so they are caught before their own handlers run
  const STARTERS = "[data-new], [data-more], [data-auto], [data-home-tpl], [data-home-autotpl], [data-home-manual], [data-home-captions], [data-start]";
  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest ? e.target.closest(STARTERS) : null;
    if (!b || b.closest(".ob, .pub-new, .auth") || !eligible()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    intercept(() => b.click());
  }, true);

  /* ── a signed-in account that still needs it ──
     One idempotent check, called on "eth-signed-in" and "eth-signed-up" (next/auth.js), on every vcAccount change
     and at boot, so every sign-in path is covered (email, Google's button, the redirect back with ?flow=start, a
     session restored on load). Not a safe moment (the sign-in screen, the editor, an AI edit or flow, a full-screen
     page or sheet): it waits (a light poll and a watch on the page's state) and opens as soon as it is safe. A sign-in
     made for an AI edit (reason "edit") never interrupts that edit: it waits for home, Work or Me. Never twice. */
  let waitEdit = false, waitT = 0, waitMO = null, moT = 0, calmSince = 0;
  const openedFor = {}, retried = {};
  function unsafe() {
    const d = document.body.dataset, h = document.documentElement.classList;
    if (document.querySelector(".auth.open") || document.body.classList.contains("auth-open")) return true;
    if (d.screen === "editor" || d.screen === "modes" || d.flow) return true;
    if (h.contains("ac-on") || h.contains("ai-think") || h.contains("ai-watch")) return true;
    if (document.querySelector(".acc-veil.open") || document.getElementById("tplPage")) return true;
    // after a sign-in for an edit: only the app's own pages (home, Work, Me: the tab bar's screens), for a moment
    if (waitEdit) {
      if ((d.screen && d.screen !== "home") || h.contains("pub-new-on")) { calmSince = 0; return true; }
      if (!calmSince) calmSince = Date.now();
      if (Date.now() - calmSince < 1000) return true;
    }
    return false;
  }
  function stopWait() {
    if (waitT) { clearInterval(waitT); waitT = 0; }
    if (waitMO) { waitMO.disconnect(); waitMO = null; }
    clearTimeout(moT); calmSince = 0;
  }
  function startWait() {
    if (!waitT) waitT = setInterval(() => maybeOpenForAccount(), 500);
    if (!waitMO && window.MutationObserver) {
      waitMO = new MutationObserver(() => { clearTimeout(moT); moT = setTimeout(() => maybeOpenForAccount(), 250); });
      waitMO.observe(document.body, { attributes: true, attributeFilter: ["data-screen", "data-flow", "class"] });
      waitMO.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    }
  }
  function maybeOpenForAccount(reason) {
    if (window.ETH_PUBLIC) return false;
    if (reason === "edit") { waitEdit = true; calmSince = 0; }
    const a = acct();
    if (!a) { stopWait(); waitEdit = false; return false; }
    // finished here before but the server didn't hear it: once more (the browser's mark keeps it closed meanwhile)
    if (known(a) && a.setup.onboarded === false && marked(a.id) && !retried[a.id]) { retried[a.id] = true; finishAccount(a.id, true); }
    const needs = acctNeeds(a) && !openedFor[a.id];
    if (isOpen()) {
      stopWait();
      // opened for a guest a moment before the account came in (the redirect back lands on New project): it becomes theirs
      if (mode === "guest" && known(a) && opts.from !== "manual") {
        if (needs) { openedFor[a.id] = true; const was = seq[cur]; plan(Object.assign({}, opts, { from: "signup" })); if (!seq.length) { quietFinish(); closeRun({ how: "answered" }); } else { const i = seq.indexOf(was); show(i < 0 || seq[0] === "name" ? 0 : i, 1); } }
        else if (!acctNeeds(a)) closeRun({ how: "closed" });
      }
      return isOpen();
    }
    if (!needs) { stopWait(); return false; }
    if (unsafe()) { startWait(); return false; }
    stopWait(); waitEdit = false; openedFor[a.id] = true;
    open({ from: "signup" });
    return true;
  }
  const onSignIn = (e) => { const d = (e && e.detail) || {}; if (d.reason === "edit") { waitEdit = true; calmSince = 0; } setTimeout(() => maybeOpenForAccount(d.reason), 300); };
  document.addEventListener("eth-signed-in", onSignIn);
  document.addEventListener("eth-signed-up", onSignIn);
  function watchAccount() {
    if (!window.vcAccount || !vcAccount.onChange) return false;
    vcAccount.onChange(() => { setTimeout(() => maybeOpenForAccount(), 0); });
    return true;
  }

  /* ── API ── */
  window.ethOnboard = {
    open, STEPS: STEPS.slice(),
    close() { if (!isOpen()) return; close(); const r = resolveIt; resolveIt = null; leaveHistory().then(() => { if (r) r({ how: "closed" }); }); },
    isDone, state: () => record(), maybeOpenForAccount: () => maybeOpenForAccount(),
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} R = blank(); }
  };

  function boot() {
    let tries = 0;
    (function w() { if (!watchAccount() && ++tries < 40) setTimeout(w, 250); })();
    setTimeout(checkProjects, 1200);
    const m = location.search.match(/[?&]onboard=(0|1|name)(?:&|$)/);
    if (m && m[1] === "0") { markDone(true); return; }
    if (m && m[1] === "name" && !window.ETH_PUBLIC) { open({ from: "manual", preview: "name" }); return; }   // the username step with made-up answers; nothing is saved
    if (m && m[1] === "1" && !window.ETH_PUBLIC) { if (R.done && !acct()) R = blank(); open({ from: "manual" }); return; }
    setTimeout(() => maybeOpenForAccount(), 400);
    // a guest reloaded part-way through: back to the step they were on
    if (!R.done && R.step && R.step !== STEPS[0] && STEPS.includes(R.step) && !acct() && !isDone()) setTimeout(() => { if (eligible() && !document.body.dataset.flow && !acct()) open({ from: "resume" }); }, 400);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
