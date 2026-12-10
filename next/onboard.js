/* ═══════════════════════════════════════════════════════════
   next/onboard.js: the first-run onboarding (0.120.0), window.ethOnboard

   The sign-in screen's sibling (next/auth.js): the same tokens, the same brand
   header, the same step slide. Seven short steps, one thing that stands out on
   each (the crimson button, always in the same place at the bottom).
   - Endowed progress: the bar starts at 12% (opening the app counts).
   - Two one-tap questions (what for, what slows you down), then the person
     TRIES it (next/onboard-demo.js, ethObDemo: rank a few cereals); a goal they
     commit to; where they found us; then "You're set" and straight into Auto
     templates (or the New project chooser).
   - Head, progress bar and foot have fixed heights; only the middle changes.
   - It opens the first time a new person starts a project (vcBegin, ethNew and
     the landing's start buttons), or right after a new account is made.
   State: localStorage "eth-ob" (resumes at the last step); on finish also
   "vc-onboard" (next/flow.js reads setup.level). Never on the public site.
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
  const blank = () => ({ v: 1, done: false, skipped: false, at: Date.now(), step: STEPS[0], answers: { why: null, pain: null, goal: null, found: null, foundOther: "" }, demo: { done: false, secs: null } });
  let R = (() => { const r = read(); if (!r || r.v !== 1) return blank(); const b = blank(); return Object.assign(b, r, { answers: Object.assign(b.answers, r.answers || {}), demo: Object.assign(b.demo, r.demo || {}) }); })();
  const write = () => { R.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) {} };
  const record = () => JSON.parse(JSON.stringify(R));
  function markDone(skipped) { R.done = true; R.skipped = !!skipped; write(); }

  // who has already started: the old onboarding, an account older than a day, a saved project
  const DAY = 864e5;
  function accountOld() {
    try { const a = window.vcAccount && vcAccount.state ? vcAccount.state() : null; return !!(a && a.signedIn && a.since && Date.now() - a.since > DAY); } catch (e) { return false; }
  }
  function isDone() {
    if (window.ETH_PUBLIC) return true;
    if (R.done) return true;
    try { if (localStorage.getItem("vc-onboard")) return true; } catch (e) {}
    if (accountOld() && !isOpen()) { markDone(false); return true; }
    return false;
  }
  function checkProjects() {
    try {
      if (isDone() || isOpen() || !window.vcProjects || !vcProjects.list) return;
      Promise.resolve(vcProjects.list()).then((l) => { if (Array.isArray(l) && l.length && !R.done && !isOpen()) markDone(false); }).catch(() => {});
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
  const GOAL_LINE = { w1: "Your goal: one video a week.", w3: "Your goal: three videos a week.", w5: "Your goal: five videos a week.", daily: "Your goal: a video a day." };
  function demoLine(secs) {
    const s = secs == null ? "" : String(secs);
    return {
      time: "No timeline, no keyframes. On your own video you just talk; Auto templates hears each pick and builds the board.",
      ideas: "Ranking videos are one of the formats in Auto templates. You talk; it hears each pick and builds the board.",
      consistency: "A format like this is quick to repeat. You talk; Auto templates hears each pick and builds the board.",
      polish: "Same board, same motion, on your own video. You talk; Auto templates hears each pick and builds it."
    }[R.answers.pain] || "On your own video you just talk; Auto templates hears each pick and builds the board.";
  }

  // the hands-on demo (next/onboard-demo.js); without it, the template's own clip
  let tryFallback = false;
  const hasDemo = () => !tryFallback && !!(window.ethObDemo && typeof ethObDemo.mount === "function");
  const tryFallbackHTML = () => `<div class="ob-swap"><div>${head("try", "See it work.", "This is an Auto template: a ranking video that builds itself from what you say.")}</div></div>
    <div class="ob-demo-host ob-demo-fallback"><div class="ob-reel ob-reel-fill"><video src="next/at/r01.mp4" poster="next/at/r01.jpg" muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video></div></div>`;
  function playIn(el) { el.querySelectorAll("video").forEach((v) => { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); }); }

  /* ── the layer ── */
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
    root.querySelector("[data-ob-skip]").addEventListener("click", () => end("skip"));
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

  const S = {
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
    ready: {
      html: () => `<div class="ob-done" aria-hidden="true"><svg viewBox="0 0 52 52" width="64" height="64"><circle cx="26" cy="26" r="24" fill="none"/><path d="M15 27l7 7 15-16" fill="none"/></svg></div>
        ${head("ready", "You're set.", GOAL_LINE[R.answers.goal] || "")}
        <div class="ob-cards">
          <button type="button" class="ob-card" data-ob-go="templates"><span class="ob-card-tx"><b>Auto templates</b><span>Pick a format and talk. It builds the video from what you say.</span></span>${I.chev}</button>
          <button type="button" class="ob-card" data-ob-go="clip"><span class="ob-card-tx"><b>Auto clip</b><span>Add your footage. The AI watches it and makes the edit.</span></span>${I.chev}</button>
        </div>
        <p class="ob-fine">AI edits use Tokens. Editing by hand is free.</p>`,
      primary: "Make my first video", quiet: "Look around first",
      onPrimary() { end("primary", "templates"); },
      onQuiet() { end("look"); },
      wire(el) { el.querySelectorAll("[data-ob-go]").forEach((b) => b.addEventListener("click", () => end("primary", b.dataset.obGo))); }
    }
  };

  // the foot and the head follow the step; their sizes never change
  function sync() {
    const id = STEPS[cur], d = S[id];
    const ok = d.ready ? d.ready() : true;
    primary.disabled = !ok;
    primary.setAttribute("aria-disabled", String(!ok));
    const q = typeof d.quiet === "function" ? d.quiet() : d.quiet || "";
    quiet.textContent = q; quiet.hidden = !q;
  }
  function progress(i) { const p = 0.12 + (i / (STEPS.length - 1)) * 0.88; barEl.firstChild.style.transform = `scaleX(${p})`; barEl.setAttribute("aria-valuenow", String(Math.round(p * 100))); }

  function show(i, dir) {
    clearTimeout(timer);
    const id = STEPS[i], d = S[id], from = cur >= 0 ? STEPS[cur] : (opts.from || "start");
    if (cur >= 0 && cur !== i) leaveStep();
    cur = i; R.step = id; write();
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
    const id = STEPS[cur];
    if (demo) { try { demo.destroy && demo.destroy(); } catch (e) {} demo = null; }
    if (stepEl) stepEl.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch (e) {} });
  }
  function next() {
    // the answers go to the server when "found" is left forward (answered or skipped); never blocks
    if (STEPS[cur] === "found") save(record());
    if (cur < STEPS.length - 1) show(cur + 1, 1);
  }
  function back() { if (cur > 0) show(cur - 1, -1); }

  /* ── open and end ── */
  function open(o) {
    if (window.ETH_PUBLIC) return Promise.resolve({ how: "public" });
    if (isOpen()) return new Promise((r) => { const prev = resolveIt; resolveIt = (v) => { if (prev) prev(v); r(v); }; });
    if (!root) mount();
    opts = Object.assign({ from: "manual" }, o || {});
    opened = true;
    if (R.done) { R = blank(); }
    lastFocus = document.activeElement;
    root.hidden = false;
    document.documentElement.classList.add("ob-on");
    document.body.classList.add("ob-open");
    root.classList.remove("ob-leave");
    if (!still()) { root.classList.add("ob-enter"); setTimeout(() => root.classList.remove("ob-enter"), 420); }
    cur = -1; stepEl = null; bodyEl.innerHTML = "";
    const at = Math.max(0, STEPS.indexOf(R.step));
    show(at, 0);
    return new Promise((r) => { resolveIt = r; });
  }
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
  // how: "primary" (the last step's button or a card), "skip" (head Skip), "look" (Look around first), "account"
  function end(how, action) {
    const skipped = how === "skip" || how === "account";
    markDone(skipped);
    const a = R.answers;
    try {
      const setup = { cat: "all", way: "auto", level: a.goal === "daily" ? "light" : "standard" };
      localStorage.setItem("vc-onboard", JSON.stringify({ answers: a, setup, at: Date.now() }));
    } catch (e) {}
    log("onboard_done", { skipped, why: a.why, pain: a.pain, goal: a.goal, found: a.found === "other" ? "other:" + (a.foundOther || "") : a.found, demo: R.demo.done ? (R.demo.secs || true) : false, how, step: STEPS[cur] });
    save(record());
    const o = opts;
    close();
    const r = resolveIt; resolveIt = null;
    setTimeout(() => {
      if (how === "primary") {
        const tpl = action !== "clip" && R.answers.why !== "clients" && typeof window.vcAutoTemplates === "function";
        if (tpl) window.vcAutoTemplates(); else newRaw();
      } else if (how === "account") {
        if (window.vcAccount && vcAccount.openSignIn) vcAccount.openSignIn("account");
      } else if (how === "skip" && typeof o.then === "function") {
        try { o.then(); } catch (e) {}
      }
      if (r) r({ how, action: action || null, skipped });
    }, still() ? 0 : 60);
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
  const STARTERS = "[data-new], [data-more], [data-auto], [data-home-tpl], [data-start]";
  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest ? e.target.closest(STARTERS) : null;
    if (!b || b.closest(".ob, .pub-new, .auth") || !eligible()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    intercept(() => b.click());
  }, true);

  // a new account: right after sign-up (auth.js fires "eth-signed-up"), or a sign-in whose account is minutes old
  let signupTried = false;
  function afterSignup() {
    if (signupTried) return;
    signupTried = true;
    let n = 0;
    const tryOpen = () => {
      if (document.querySelector(".auth.open")) { if (++n < 60) setTimeout(tryOpen, 250); return; }
      if (isDone() || isOpen() || document.body.dataset.screen === "editor" || document.body.dataset.flow) return;
      open({ from: "signup" });
    };
    setTimeout(tryOpen, 300);
  }
  document.addEventListener("eth-signed-up", afterSignup);
  function watchAccount() {
    if (!window.vcAccount || !vcAccount.onChange) return false;
    let was = !!(vcAccount.state().signedIn);
    vcAccount.onChange(() => {
      const a = vcAccount.state();
      if (a.signedIn && !was && a.since && Date.now() - a.since < 10 * 60e3) afterSignup();
      if (a.signedIn && a.since && Date.now() - a.since > DAY && !isOpen()) isDone();
      was = !!a.signedIn;
    });
    return true;
  }

  /* ── API ── */
  window.ethOnboard = {
    open, STEPS: STEPS.slice(),
    close() { if (!isOpen()) return; close(); const r = resolveIt; resolveIt = null; if (r) r({ how: "closed" }); },
    isDone, state: () => record(),
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} R = blank(); signupTried = false; }
  };

  function boot() {
    let tries = 0;
    (function w() { if (!watchAccount() && ++tries < 40) setTimeout(w, 250); })();
    setTimeout(checkProjects, 1200);
    const m = location.search.match(/[?&]onboard=([01])/);
    if (m && m[1] === "0") { markDone(true); return; }
    if (m && m[1] === "1" && !window.ETH_PUBLIC) { if (R.done) R = blank(); open({ from: "manual" }); return; }
    // reloaded part-way through: back to the step they were on
    if (!R.done && R.step && R.step !== STEPS[0] && STEPS.includes(R.step) && !isDone()) setTimeout(() => { if (eligible() && !document.body.dataset.flow) open({ from: "resume" }); }, 400);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
