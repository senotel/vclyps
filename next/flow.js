/* ═══════════════════════════════════════════════════════════
   next/flow.js: the AI-first flow (0.83.0, owner 2026-11-18)

   Start  ->  New edit (+)  ->  Templates (or Auto clip)  ->  the agent
   workspace: a Claude-style thread that only edits video. A drop box for
   footage, the effort menu (Low ... Max, Standard recommended, a Fast
   switch), a Token estimate before Edit, live steps while it works, the
   result as a playable card, follow-up instructions. "Fine-tune" opens the
   CapCut timeline on the same project; "Manual edit" on the start screen is
   the free way in without an account.

   It drives the existing app through window.vcFlow (app.js), so the
   Director, the editor and the export are the same ones the live site uses.
   Accounts, plans and Tokens: next/account.js (window.vcAccount).
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  /* The six levels, as the owner set them (2026-11-18). Token ranges are
     the estimates of NO UPLOAD/ai-first-plan.md section 4 for about a
     minute of footage; longer footage scales them. */
  const LEVELS = [
    { id: "low", name: "Low", about: "Quick and simple", tokens: [3, 6] },
    { id: "light", name: "Light", about: "Cleaner cuts", tokens: [6, 12] },
    { id: "standard", name: "Standard", about: "Best for most videos", tokens: [40, 70], rec: true },
    { id: "thorough", name: "Thorough", about: "Tries two versions", tokens: [100, 180] },
    { id: "deep", name: "Deep", about: "Extra checks", tokens: [250, 450] },
    { id: "max", name: "Ultraframe", about: "Everything it has", tokens: [600, 1200] }   // 0.104.0 (admin): Ultraframe replaces Max
  ];
  const FAST_X = 1.6;
  /* 0.114.0 (owner, 2026-12-07 lineup): the AI models. A model is who does the work; the level is how hard it works.
     Cindy: Haiku alone. Spectre 1: Sonnet alone. Arc 2.3: a tiny Haiku call picks Sonnet or Opus for this video,
     which then works alone. Khlon 2: Opus with Haiku helpers. x is the Token cost against Spectre as [low, high]
     (Arc's range is Sonnet's cost to Opus's), from the measured runs in NO UPLOAD/autotemplate/model-tests (Sonnet
     alone $0.99, Opus alone $2.75, Opus with Haiku $2.56). Cindy's is an estimate (Haiku costs 1/20 of Sonnet a
     token) until the model tests measure it. */
  const MODELS = [
    { id: "cindy", name: "Cindy", about: "The lightest, for quick simple edits", x: [0.15, 0.15] },
    { id: "spectre", name: "Spectre 1", about: "Quick everyday edits", x: [1, 1] },
    { id: "arc", name: "Arc 2.3", about: "Picks the right editor for each video", x: [1, 2.8], rec: true },
    { id: "khlon", name: "Khlon 2", about: "The most thorough", x: [2.6, 2.6] }
  ];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = { get(k, d) { try { const v = localStorage.getItem("vc-flow-" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("vc-flow-" + k, JSON.stringify(v)); } catch (e) {} } };
  const I = {
    plus: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
    timeline: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="4" rx="1"/><rect x="3" y="11" width="11" height="4" rx="1"/><rect x="3" y="17" width="15" height="2.5" rx="1"/></svg>',
    auto: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/><path d="M3 9h3M3 15h3M18 9h3M18 15h3"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12 10 17 19 7"/></svg>',
    film: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>',
    tpl: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7.5" height="10" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="6" rx="1.5"/><rect x="3" y="15.5" width="7.5" height="5.5" rx="1.5"/><rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.5"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>'
  };
  const SPIN = '<span class="ldr-line-spinner" aria-hidden="true">' + "<i></i>".repeat(12) + "</span>";


  /* ── state ── */
  // the onboarding answers (next/auth.js) set the starting level and template category
  const OB = (() => { try { return (JSON.parse(localStorage.getItem("vc-onboard")) || {}).setup || {}; } catch (e) { return {}; } })();
  const F = { screen: null, template: null, level: store.get("level", OB.level || "standard"), model: store.get("model", "arc"), fast: store.get("fast", false), busy: false, cat: OB.cat || "all", q: "" };

  /* ── screens ── */
  function build() {
    const root = document.createElement("div");
    root.id = "flowRoot";
    root.innerHTML = `
      <section class="flow-screen" id="flowStart" aria-labelledby="flowStartTitle">
        <header class="flow-head"><button class="flow-brand" type="button" data-home aria-label="Ethlenos home"><svg class="brand-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-in" x="3" y="9.8" width="5" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-cut" x="9.5" y="9.8" width="7.5" height="4.4" rx="1.4" fill="#dc143c"/><rect x="3" y="17.6" width="18" height="4.4" rx="1.4" fill="currentColor"/></svg><span class="brand-word">Ethlenos</span></button><span class="flow-head-gap"></span>
          <button class="flow-nav" type="button" data-history aria-label="History"><svg class="nav-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span class="nav-tx">History</span></button>
          <button class="flow-icon" type="button" data-theme-flow aria-label="Switch theme" title="Theme"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/></svg></button>
          <button class="flow-nav" type="button" data-plans></button>
          <button class="flow-nav" type="button" data-account></button></header>
        <div class="flow-start">
          <div class="flow-start-copy">
            <p class="flow-eyebrow">New project</p>
            <h1 class="flow-title" id="flowStartTitle">What are we making?</h1>
            <!-- 0.97.0: the same New project chooser as the public site (design-skills01); here every mode is live -->
            <div class="flow-actions pub-opts">
              <button class="pub-opt pub-opt-auto pub-live" type="button" id="flowNewAuto"><span class="pub-opt-ic">${I.auto}</span><span class="pub-opt-tx"><b>Auto clip</b></span>${I.next}</button>
              <button class="pub-opt pub-opt-tpl pub-live" type="button" id="flowNew"><span class="pub-opt-ic">${I.tpl}</span><span class="pub-opt-tx"><b>Templates</b></span>${I.next}</button>
              <button class="pub-opt pub-opt-main" type="button" id="flowManual"><span class="pub-opt-ic">${I.timeline}</span><span class="pub-opt-tx"><b>Manual edit</b></span>${I.next}</button>
            </div>
            <p class="flow-small-print"><button class="flow-textlink hidden" type="button" id="flowResume">Continue your last project</button></p>
            <div class="flow-recent" id="flowRecent"></div>
          </div>
          <button class="flow-start-wall" type="button" data-to="library" aria-label="Templates">
            <img src="site/wall/cook.webp" alt="" loading="lazy"><img src="site/wall/skate.webp" alt="" loading="lazy"><img src="site/wall/laugh.webp" alt="" loading="lazy">
          </button>
        </div>
      </section>

      <section class="flow-screen" id="flowLibrary" aria-labelledby="flowLibTitle">
        <header class="flow-head"><button class="flow-icon" type="button" data-to="start" aria-label="Back">${I.back}</button><button class="flow-brand" type="button" data-home aria-label="Ethlenos home"><svg class="brand-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-in" x="3" y="9.8" width="5" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-cut" x="9.5" y="9.8" width="7.5" height="4.4" rx="1.4" fill="#dc143c"/><rect x="3" y="17.6" width="18" height="4.4" rx="1.4" fill="currentColor"/></svg><span class="brand-word">Ethlenos</span></button><span class="flow-head-gap"></span>
          <button class="flow-nav" type="button" data-history aria-label="History"><svg class="nav-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span class="nav-tx">History</span></button>
          <button class="flow-icon" type="button" data-theme-flow aria-label="Switch theme" title="Theme"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/></svg></button>
          <button class="flow-nav" type="button" data-plans></button>
          <button class="flow-nav" type="button" data-account></button></header>
        <div class="flow-lib">
          <h1 class="flow-h1" id="flowLibTitle">Auto clip</h1>
          <div class="flow-auto">
            <div><p class="flow-auto-text">Auto clip</p></div>
            <button class="flow-btn" type="button" id="flowAuto">Start</button>
          </div>
        </div>
      </section>

      <section class="flow-screen" id="flowAgent" aria-labelledby="flowAgentTitle">
        <header class="flow-head">
          <button class="flow-icon" type="button" data-to="library" aria-label="Back">${I.back}</button>
          <h1 class="flow-head-title" id="flowAgentTitle">Auto clip</h1>
          <span class="flow-head-gap"></span>
          <button class="flow-nav" type="button" data-history aria-label="History"><svg class="nav-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span class="nav-tx">History</span></button>
          <button class="flow-nav" type="button" data-plans></button>
          <button class="flow-btn flow-btn-ghost flow-btn-sm" type="button" id="flowFine" title="Open the timeline and edit by hand">Fine-tune</button>
        </header>
        <div class="flow-thread" id="flowThread" aria-live="polite"></div>
        <form class="flow-composer" id="flowComposer" autocomplete="off">
          <div class="flow-clips" id="flowClips"></div>
          <textarea id="flowPrompt" rows="1" aria-label="What should it make?" placeholder="Describe your video"></textarea>
          <div class="flow-bar">
            <button class="flow-add" type="button" id="flowAdd" aria-label="Add videos">${I.plus}<span>Videos</span></button>
            <span class="flow-head-gap"></span>
            <span class="flow-est" id="flowEst"></span>
            <div class="flow-effort-wrap">
              <button class="flow-effort" type="button" id="flowEffort" aria-haspopup="listbox" aria-expanded="false"></button>
              <div class="flow-menu hidden" id="flowMenu" role="listbox" aria-label="Effort"></div>
            </div>
            <button class="flow-send" type="submit" id="flowSend" aria-label="Edit">${I.send}</button>
          </div>
          <input type="file" id="flowFiles" accept="video/*,image/*,audio/*" multiple hidden>
        </form>
      </section>`;
    const hist = document.createElement("aside");
    hist.className = "flow-hist";
    hist.id = "flowHist";
    hist.hidden = true;
    hist.setAttribute("aria-label", "History");
    hist.innerHTML = `<div class="flow-hist-head"><b>History</b><span class="flow-head-gap"></span><button type="button" class="flow-btn flow-btn-sm" data-newchat>New chat</button><button type="button" class="flow-icon" data-histclose aria-label="Close history">${I.x}</button></div><ul class="flow-hist-list" id="flowHistList"></ul>`;
    root.appendChild(hist);
    document.body.appendChild(root);
    wire();
  }

  function wire() {
    $("flowNew").addEventListener("click", () => show("library"));
    $("flowNewAuto").addEventListener("click", () => openAgent(null));
    document.querySelectorAll("#flowRoot [data-home]").forEach((b) => b.addEventListener("click", () => { closeHistory(); leave(); window.vcFlow.home(); }));
    document.querySelectorAll("#flowRoot [data-history]").forEach((b) => b.addEventListener("click", openHistory));
    $("flowHist").querySelector("[data-histclose]").addEventListener("click", closeHistory);
    $("flowHist").querySelector("[data-newchat]").addEventListener("click", () => { closeHistory(); show("library"); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("flowHist").hidden) closeHistory(); });
    // 0.99.0 (admin): clips first, then the editor
    $("flowManual").addEventListener("click", () => {
      const go = (files) => { if (!files || !files.length) return; leave(); if (window.vcStartWith) window.vcStartWith(files); else window.vcFlow.openEditor(); };
      if (window.EthAdd) window.EthAdd.open({ title: "Add videos", onFiles: go }); else { leave(); window.vcFlow.openEditor(); }
    });
    $("flowResume").addEventListener("click", () => { leave(); window.vcFlow.openEditor(); });
    $("flowAuto").addEventListener("click", () => openAutocut());
    document.querySelectorAll("#flowRoot [data-to]").forEach((b) => b.addEventListener("click", () => show(b.dataset.to)));
    document.querySelectorAll("#flowRoot [data-plans]").forEach((b) => b.addEventListener("click", () => window.vcAccount && vcAccount.openPlans()));
    document.querySelectorAll("#flowRoot [data-account]").forEach((b) => b.addEventListener("click", () => window.vcAccount && vcAccount.openAccount()));
    // the same switch as the site and editor (app.js applyTheme), from the hidden top bar
    document.querySelectorAll("#flowRoot [data-status]").forEach((b) => b.addEventListener("click", () => window.vcAccount && vcAccount.openStatus()));
    document.querySelectorAll("#flowRoot [data-theme-flow]").forEach((b) => b.addEventListener("click", () => { const t = document.querySelector("[data-theme-toggle]"); if (t) t.click(); }));
    $("flowFine").addEventListener("click", () => { leave(); window.vcFlow.openEditor(); });
    $("flowAdd").addEventListener("click", openAdd);
    $("flowFiles").addEventListener("change", (e) => { const files = Array.from(e.target.files || []); e.target.value = ""; addFootage(files); });
    $("flowEffort").addEventListener("click", toggleMenu);
    document.addEventListener("click", (e) => { if (!e.target.closest(".flow-effort-wrap")) closeMenu(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
    const ta = $("flowPrompt");
    ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(160, ta.scrollHeight) + "px"; });
    ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("flowComposer").requestSubmit(); } });
    $("flowComposer").addEventListener("submit", (e) => { e.preventDefault(); if (!F.busy) edit(); });   // 0.105.20: Stop is its own button, by the work
    // footage dropped anywhere on the workspace
    const ag = $("flowAgent");
    ag.addEventListener("dragover", (e) => { if (hasFiles(e)) { e.preventDefault(); ag.classList.add("is-drop"); } });
    ag.addEventListener("dragleave", (e) => { if (e.target === ag) ag.classList.remove("is-drop"); });
    ag.addEventListener("drop", (e) => { if (!hasFiles(e)) return; e.preventDefault(); ag.classList.remove("is-drop"); addFootage(Array.from(e.dataTransfer.files || [])); });
    if (window.vcAccount) vcAccount.onChange(paintTokens);
    paintTokens();
    renderEffort();
  }
  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files");

  function show(name) {
    if (name === "library") { openAT(); return; }   // 0.109.0: the old template library is replaced by Auto templates
    // 0.100.0: New project is the shared chooser (public.js), on both sites
    if (name === "start" && window.ethNew) { leave(); if (window.vcFlow) window.vcFlow.home(); window.ethNew(); return; }
    F.screen = name;
    document.body.dataset.flow = name;
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    ["start", "library", "agent"].forEach((n) => $("flow" + n[0].toUpperCase() + n.slice(1)).classList.toggle("active", n === name));
    if (name === "start") { $("flowResume").classList.toggle("hidden", !window.vcHasSession); renderRecent(); }
    if (name === "agent") { renderClips(); estimate(); }
    window.scrollTo(0, 0);
  }
  function leave() {
    if (window.vcFlow && window.vcFlow.returnPreview) window.vcFlow.returnPreview(); F.screen = null; delete document.body.dataset.flow; document.querySelectorAll(".flow-screen").forEach((s) => s.classList.remove("active")); }
  window.vcFlowShow = show;
  window.vcFlowAuto = () => openAutocut();
  window.vcFlowLeave = () => leave();
  window.vcFlowAdd = (files) => addFootage(files);   // tests and the landing drop

  /* 0.110.0 (admin: "completely remove the old templates"): the template library, its page and its recipes are gone.
     Auto templates (below) are the only templates. */
  /* ── the agent workspace ── */
  function openAgent(t) {
    F.template = t;
    F.chat = { id: Date.now(), title: t ? t.name : "Auto clip", tpl: t ? t.id : null, at: Date.now(), items: [] };
    $("flowAgentTitle").textContent = t ? t.name : "Auto clip";
    if (t) window.vcFlow.setMode(t.mode);
    const th = $("flowThread");
    window.vcFlow.returnPreview();
    th.innerHTML = "";
    say(t ? `<p><b>${esc(t.name)}</b></p>`
      : `<p><b>Auto clip</b></p>`, "intro");
    show("agent");
    if (!window.vcFlow.media().length) dropBox();
  }
  /* ── Add videos (owner, 2026-11-22): every place a video can come from, in Ethlenos's own sheet.
     Gallery opens the phone's photo picker (iOS Photos; Android's photo picker, which holds the phone's
     gallery and Google Photos); Files opens the
     file chooser, which also lists the other gallery apps (Samsung Gallery...);
     Camera records straight in; Drive and Dropbox appear once they are set up
     (sources.js). On a computer: one choose button, and drag and drop anywhere. ── */
  const ADD_ICONS = {
    gallery: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.6"/><path d="M21 15.5l-4.6-4.6a1.4 1.4 0 0 0-2 0L5 20"/></svg>',
    camera: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5l6-3v9l-6-3"/></svg>',
    files: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18.5a4.5 4.5 0 0 1-.5-8.97A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 10z"/></svg>',
    computer: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'
  };
  const touch = () => matchMedia("(pointer: coarse)").matches;
  const VIDEO_EXT = ".mp4,.mov,.m4v,.webm,.mkv,.avi,.3gp,.jpg,.jpeg,.png,.heic,.heif,.webp,.gif,.mp3,.wav,.m4a,.aac";
  function picker(accept, capture) {
    const i = document.createElement("input");
    i.type = "file"; i.multiple = !capture; i.accept = accept; i.hidden = true;
    if (capture) i.setAttribute("capture", "environment");
    i.addEventListener("change", () => { const f = Array.from(i.files || []); i.remove(); if (f.length) addFootage(f); });
    document.body.appendChild(i);
    i.click();   // inside the tap, which the browser requires
  }
  function openAdd() {
    // 0.93.0: the shared Add videos sheet (addsheet.js), the same one as the home page and the editor
    if (window.EthAdd) return EthAdd.open({ title: "Add videos", onFiles: addFootage });
    let sh = $("flowAddSheet");
    if (!sh) {
      sh = document.createElement("div");
      sh.id = "flowAddSheet"; sh.className = "flow-addveil";
      sh.innerHTML = '<div class="flow-addsheet" role="dialog" aria-modal="true" aria-labelledby="flowAddTitle"><div class="flow-addhead"><h2 id="flowAddTitle">Add videos</h2><button type="button" class="flow-icon" data-addclose aria-label="Close">' + I.x + '</button></div><div class="flow-addgrid"></div><p class="flow-addstatus" role="status"></p></div>';
      sh.addEventListener("click", (e) => { if (e.target === sh || e.target.closest("[data-addclose]")) closeAdd(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && sh.classList.contains("open")) closeAdd(); });
      $("flowRoot").appendChild(sh);
    }
    const tiles = touch()
      ? [["gallery", "Gallery"], ["camera", "Camera"], ["files", "Files"]]
      : [["computer", "Choose from computer"]];
    const grid = sh.querySelector(".flow-addgrid");
    grid.innerHTML = tiles.map(([k, l]) => '<button type="button" class="flow-addtile" data-add="' + k + '">' + ADD_ICONS[k] + "<span>" + esc(l) + "</span></button>").join("");
    sh.querySelector(".flow-addstatus").textContent = "";
    // the connected sources, only once each is set up
    if (window.SenotelSources) {
      SenotelSources.warm && SenotelSources.warm();
      SenotelSources.available().then((av) => {
        [["drive", "Google Drive"], ["dropbox", "Dropbox"]].forEach(([k, l]) => {
          if (!av[k] || grid.querySelector('[data-add="' + k + '"]')) return;
          grid.insertAdjacentHTML("beforeend", '<button type="button" class="flow-addtile" data-add="' + k + '">' + ADD_ICONS.cloud + "<span>" + esc(l) + "</span></button>");
        });
      }).catch(() => {});
    }
    grid.onclick = (e) => {
      const b = e.target.closest("[data-add]"); if (!b) return;
      const k = b.dataset.add, st = sh.querySelector(".flow-addstatus");
      if (k === "gallery") { closeAdd(); if (window.EthAdd && EthAdd.gallery) EthAdd.gallery({ accept: "image/*,video/*", onFiles: addFootage }); else picker("image/*,video/*"); }
      else if (k === "camera") { closeAdd(); picker("video/*", true); }
      else if (k === "files" || k === "computer") { closeAdd(); picker(VIDEO_EXT + ",video/*,image/*,audio/*"); }
      else {
        const run = k === "drive" ? (o) => SenotelSources.fromDrive(o) : (o) => SenotelSources.fromDropbox(o);
        st.textContent = "Opening " + b.textContent + "...";
        Promise.resolve(run({})).then((got) => { const f = Array.isArray(got) ? got : got ? [got] : []; closeAdd(); if (f.length) addFootage(f); })
          .catch((err) => { st.textContent = (err && err.message) || "That didn't open. Try again."; });
      }
    };
    sh.classList.add("open");
    requestAnimationFrame(() => sh.classList.add("in"));
    const first = grid.querySelector("button"); if (first) first.focus({ preventScroll: true });
  }
  function closeAdd() { const sh = $("flowAddSheet"); if (!sh) return; sh.classList.remove("in", "open"); }

  /* ── chat history (owner, 2026-11-22): every chat is kept on this device and can be reopened ── */
  /* 0.122.1: chats are kept per owner (the signed-in account's id, or "guest"): vc-flow-chats@<owner> and
     vc-flow-pchat@<owner>@<project>. The old keys without an owner were made signed out (or before owners
     existed): they are guest chats, and like every guest thing they go to the first account that signs in. */
  const chatOwner = () => { try { return window.vcProjects && vcProjects.owner ? String(vcProjects.owner()) : "guest"; } catch (e) { return "guest"; } };
  let chatsFor = null;
  function chatKeys() {
    const out = [];
    try { for (let i = 0; i < localStorage.length; i++) out.push(localStorage.key(i) || ""); } catch (e) {}
    return out;
  }
  // the guest's chats (and the old ones without an owner) move to `to`: merged, newest kept, the old keys removed
  function claimChats(to) {
    const from = to === "guest" ? [""] : ["", "@guest"];
    const raw = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
    const drop = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
    const keyC = "vc-flow-chats@" + to;
    let list = Array.isArray(raw(keyC)) ? raw(keyC) : [], moved = false;
    from.forEach((f) => { const k = f ? "vc-flow-chats" + f : "vc-flow-chats"; const l = raw(k); if (Array.isArray(l)) { l.forEach((c) => { if (c && !list.some((x) => x.id === c.id)) list.push(c); }); moved = true; } if (localStorage.getItem(k) != null) drop(k); });
    if (moved) { list.sort((a, b) => (b.at || 0) - (a.at || 0)); try { localStorage.setItem(keyC, JSON.stringify(list.slice(0, 30))); } catch (e) {} }
    chatKeys().forEach((k) => {
      let pid = null;
      if (k.indexOf("vc-flow-pchat-") === 0) pid = k.slice(14);
      else if (to !== "guest" && k.indexOf("vc-flow-pchat@guest@") === 0) pid = k.slice(20);
      if (!pid) return;
      const l = raw(k), key = "vc-flow-pchat@" + to + "@" + pid, have = raw(key);
      if (Array.isArray(l)) { const all = (Array.isArray(have) ? have : []).concat(l).sort((a, b) => (a.at || 0) - (b.at || 0)); try { localStorage.setItem(key, JSON.stringify(all.slice(-40))); } catch (e) {} }
      drop(k);
    });
  }
  function chatScope() {
    const o = chatOwner();
    if (chatsFor !== o) { chatsFor = o; try { claimChats(o); } catch (e) {} }
    return o;
  }
  document.addEventListener("eth-owner", (e) => {
    chatsFor = null;
    const d = (e && e.detail) || {};
    if (d.was && d.was !== "guest" && d.owner !== d.was) {   // an account left: its chat and its pages go with it
      F.chat = null;
      try { closeHistory(); closeAutocut(); closeAT(); } catch (x) {}
      if (F.screen) { try { leave(); } catch (x) {} }
    }
    try { renderRecent(); } catch (x) {}
  });
  const chats = () => store.get("chats@" + chatScope(), []);
  function record(k, t) {
    if (!F.chat || !t) return;
    F.chat.items.push({ k, t: String(t).slice(0, 500) });
    if (k === "you" && F.chat.title === (F.template ? F.template.name : "Auto clip")) F.chat.title = String(t).slice(0, 60);
    F.chat.at = Date.now();
    const list = chats().filter((c) => c.id !== F.chat.id);
    list.unshift(F.chat);
    store.set("chats" + "@" + chatScope(), list.slice(0, 30));   // vc-flow-chats@<owner>
  }
  const when = (t) => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString([], { month: "short", day: "numeric" }); };
  function openHistory() {
    const list = chats();
    $("flowHistList").innerHTML = list.length ? list.map((c) => `<li><button type="button" class="flow-hist-item" data-chat="${c.id}"><span>${esc(c.title)}</span><span class="flow-hist-when">${when(c.at)}</span></button></li>`).join("") : `<li class="flow-hist-empty">No chats yet</li>`;
    $("flowHistList").querySelectorAll("[data-chat]").forEach((b) => b.addEventListener("click", () => { const c = chats().find((x) => String(x.id) === b.dataset.chat); if (c) openChat(c); }));
    $("flowHist").hidden = false;
    const first = $("flowHist").querySelector(".flow-hist-item, [data-newchat]"); if (first) first.focus();
  }
  function closeHistory() { const h = $("flowHist"); if (h) h.hidden = true; }
  // a past chat reopens as its transcript; new messages continue it
  function openChat(c) {
    closeHistory();
    F.chat = c;
    F.template = null;   // 0.111.0: the old template structures are gone
    $("flowAgentTitle").textContent = F.template ? F.template.name : "Auto clip";
    window.vcFlow.returnPreview();
    $("flowThread").innerHTML = "";
    say(`<p><b>${esc(F.template ? F.template.name : "Auto clip")}</b></p>`, "intro");
    c.items.forEach((it) => { const m = say(it.k === "steps" ? `<p class="flow-meta">${esc(it.t)}</p>` : `<p>${esc(it.t)}</p>`, it.k === "you" ? "you" : "agent"); if (it.k === "you") resendable(m, it.t); });
    show("agent");
    if (!window.vcFlow.media().length) dropBox();
  }
  // tap your own message to put it back in the box, change it, and send again
  function resendable(m, text) {
    m.setAttribute("role", "button"); m.tabIndex = 0; m.title = "Edit and send again";
    const go = () => { const ta = $("flowPrompt"); ta.value = text; ta.dispatchEvent(new Event("input")); ta.focus(); };
    m.addEventListener("click", go); m.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  }
  function renderRecent() {
    const list = chats().slice(0, 3), el = $("flowRecent");
    if (!el) return;
    el.innerHTML = list.length ? `<p class="flow-eyebrow">Recent</p>` + list.map((c) => `<button type="button" class="flow-recent-item" data-chat="${c.id}"><span>${esc(c.title)}</span><span class="flow-hist-when">${when(c.at)}</span></button>`).join("") : "";
    el.querySelectorAll("[data-chat]").forEach((b) => b.addEventListener("click", () => { const c = chats().find((x) => String(x.id) === b.dataset.chat); if (c) openChat(c); }));
  }
  function say(html, kind) {
    const m = document.createElement("div");
    m.className = "flow-msg flow-msg-" + (kind || "agent");
    m.innerHTML = html;
    $("flowThread").appendChild(m);
    m.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    return m;
  }
  function dropBox() {
    const m = say(`<button type="button" class="flow-drop">${I.plus}<span><b>Add videos</b></span></button>`, "drop");
    m.querySelector(".flow-drop").addEventListener("click", openAdd);
  }
  function addFootage(files) {
    files = files.filter((f) => /^(video|image|audio)\//.test(f.type));
    if (!files.length) return;
    window.vcFlow.addFiles(files);
    const d = document.querySelector(".flow-msg-drop"); if (d) d.remove();
    // thumbnails arrive as the app reads each file
    renderClips(); setTimeout(renderClips, 800); setTimeout(renderClips, 2500); setTimeout(() => { renderClips(); estimate(); }, 5000);
    estimate();
  }
  function renderClips() {
    const m = window.vcFlow.media();
    $("flowClips").innerHTML = m.map((x) => `<span class="flow-clip" title="${esc(x.name)}">${x.thumb ? `<img src="${x.thumb}" alt="">` : I.film}<span>${x.duration ? fmt(x.duration) : esc(x.type)}</span><button type="button" class="flow-clip-x" data-rm="${x.id}" aria-label="Remove ${esc(x.name)}" ${F.busy ? "disabled" : ""}>${I.x}</button></span>`).join("");
    $("flowClips").querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { if (F.busy) return; window.vcFlow.removeMedia(+b.dataset.rm); renderClips(); estimate(); if (!window.vcFlow.media().length && !document.querySelector(".flow-msg-drop")) dropBox(); }));
    $("flowClips").classList.toggle("hidden", !m.length);
  }
  const fmt = (s) => (s >= 60 ? Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0") : Math.round(s) + " s");

  /* ── effort menu (shaped like Claude's model menu) ── */
  function renderEffort() {
    const lv = LEVELS.find((l) => l.id === F.level) || LEVELS[2];
    $("flowEffort").innerHTML = `${F.fast ? I.bolt : ""}<span>${esc(lv.name)}</span>${I.chev}`;
    $("flowMenu").innerHTML = LEVELS.map((l) => `
      <button type="button" role="option" class="flow-opt${l.id === F.level ? " active" : ""}" aria-selected="${l.id === F.level}" data-level="${l.id}">
        <span class="flow-opt-top"><b>${esc(l.name)}</b>${l.rec ? '<span class="flow-rec">Recommended</span>' : ""}<span class="flow-opt-tok">${l.tokens[0]}-${l.tokens[1]} Tokens</span>${l.id === F.level ? `<span class="flow-opt-check">${I.check}</span>` : ""}</span>
      </button>`).join("") + `
      <label class="flow-fast"><span><b>Fast</b></span>
        <input type="checkbox" id="flowFast" ${F.fast ? "checked" : ""}><span class="flow-switch" aria-hidden="true"></span></label>`;
    $("flowMenu").querySelectorAll("[data-level]").forEach((b) => b.addEventListener("click", () => { F.level = b.dataset.level; store.set("level", F.level); renderEffort(); estimate(); closeMenu(); $("flowEffort").focus(); }));
    $("flowFast").addEventListener("change", (e) => { F.fast = e.target.checked; store.set("fast", F.fast); renderEffort(); estimate(); });
  }
  function toggleMenu() { const open = $("flowMenu").classList.toggle("hidden") === false; $("flowEffort").setAttribute("aria-expanded", String(open)); if (open) { const a = $("flowMenu").querySelector(".active"); if (a) a.focus(); } }
  function closeMenu() { if (!$("flowMenu")) return; $("flowMenu").classList.add("hidden"); $("flowEffort").setAttribute("aria-expanded", "false"); }

  /* ── the Token estimate, before Edit (owner: know before you press) ── */
  function need(levelId) {
    const lv = LEVELS.find((l) => l.id === (levelId || F.level)) || LEVELS[2];
    const secs = window.vcFlow.media().reduce((t, m) => t + (m.duration || 0), 0) || 60;
    const md = MODELS.find((m) => m.id === F.model) || MODELS[2];
    const k = Math.max(1, Math.min(6, 0.6 + secs / 150)) * (F.fast ? FAST_X : 1);
    return [Math.max(1, Math.ceil(lv.tokens[0] * k * md.x[0])), Math.max(1, Math.ceil(lv.tokens[1] * k * md.x[1]))];
  }
  function estimate() {
    const [lo, hi] = need();
    const acc = window.vcAccount && vcAccount.state();
    const bal = acc && acc.signedIn && !acc.unlimited ? acc.tokens : null;   // unlimited: never short
    const el = $("flowEst");
    el.textContent = `${lo}-${hi} Tokens`;
    el.title = bal != null ? `You have ${bal}` : "";
    el.classList.toggle("short", bal != null && bal < hi);
  }
  function paintTokens() {
    const acc = window.vcAccount && vcAccount.state();
    // low balance (research: warn before it runs out): under one Standard edit the label turns red; at 0 it says Top up
    document.querySelectorAll("#flowRoot [data-plans]").forEach((b) => { const on = acc && acc.signedIn; const lab = on ? (acc.unlimited ? "Unlimited" : acc.tokens > 0 ? acc.tokens.toLocaleString() : "") : ""; /* 0.107.1 (owner, a phone screenshot: "Unlimited Tokens" ran over the theme and account icons): the number is the label, and the word Tokens is dropped on a phone (flow.css), as 0.94.0 meant */ if (lab) { b.innerHTML = '<span class="tok-n"></span><span class="tok-w"> Tokens</span>'; b.firstChild.textContent = lab; b.setAttribute("aria-label", (acc.unlimited ? "Unlimited" : lab) + " Tokens"); } else { b.textContent = on ? "Top up" : "Plans"; b.removeAttribute("aria-label"); } b.classList.toggle("low", !!on && !acc.unlimited && acc.tokens < 55); });
    document.querySelectorAll("#flowRoot [data-account]").forEach((b) => { const t = acc && acc.signedIn ? "Account" : "Sign in"; b.setAttribute("aria-label", t); b.innerHTML = (acc && acc.signedIn ? '<svg class="nav-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 19.5c1.3-3.3 4-5 7.2-5s5.9 1.7 7.2 5"/></svg>' : "") + '<span class="nav-tx' + (acc && acc.signedIn ? "" : " nav-keep") + '">' + t + "</span>"; });
    if (F.screen === "agent") estimate();
  }

  /* ── 0.125.0 Tokens are taken by the server BEFORE an Auto clip edit starts (next/account.js begin / end) ──
     beginEdit asks the server to take the edit's Tokens (it works out the price itself, the same sum as need()) and
     hands the run's id to the AI calls (IntelligenceEngine.setRun), so the relay knows which run each one belongs
     to. endEdit closes the run: finished, or stopped / failed (the server may give the Tokens back). In the preview
     nothing is taken until the edit is finished, as before. Not enough Tokens opens the same top-up sheet. */
  const aiRun = (id) => { try { if (window.IntelligenceEngine && IntelligenceEngine.setRun) IntelligenceEngine.setRun(id || null); } catch (e) {} };
  async function beginEdit(lighter) {
    const A = window.vcAccount;
    if (!A || !A.begin) return { ok: true, run: null, mode: "none", cost: 0 };
    const meta = () => { const [a, b] = need(); return { level: (LEVELS.find((l) => l.id === F.level) || LEVELS[2]).id, model: (MODELS.find((m) => m.id === F.model) || MODELS[2]).id, fast: !!F.fast,
      secs: window.vcFlow.media().reduce((t, m) => t + (m.duration || 0), 0), cost: Math.round((a + b) / 2) }; };
    let r = await A.begin(meta());
    if (r && !r.ok && r.why === "tokens") {
      // the server's balance is the true one: read it again, then the same sheet as the check before an edit
      try { if (A.reload) await A.reload(); } catch (e) {}
      const [a, b] = need(), want = Math.max(b, +r.cost || 0);
      const ok = await A.ready({ reason: "edit", need: want, low: Math.min(a, want), lighter });
      if (!ok) return { ok: false, why: "tokens", quiet: true };
      r = await A.begin(meta());
    }
    if (r && r.ok) { aiRun(r.mode === "preview" ? null : r.run); return r; }
    return r && typeof r === "object" ? r : { ok: false, why: "offline" };
  }
  // -> { spent, back }: what the edit took in the end, and the plain words for a stopped or failed one
  async function endEdit(B, ok) {
    aiRun(null);
    const A = window.vcAccount;
    if (!B || !B.run || !A || !A.end) return { spent: 0, back: "Nothing was charged." };
    const r = await A.end(B.run, !!ok);
    if (B.mode === "preview") return { spent: (r && r.spent) || 0, back: "Nothing was charged." };
    const cost = B.mode === "unlimited" ? 0 : +B.cost || 0;
    if (ok) return { spent: cost, back: "" };
    if (!cost) return { spent: 0, back: "Nothing was charged." };
    if (r && r.refunded) return { spent: 0, back: "Your Tokens are back." };
    if (r && r.ok) return { spent: cost, back: "The " + cost + " Tokens for this edit were not returned." };
    return { spent: cost, back: "Couldn't reach Ethlenos to return the Tokens for this edit." };
  }
  const startText = (r) => (window.vcAccount && vcAccount.runText ? vcAccount.runText(r && r.why) : "That didn't start. Try again.");
  // a short line over a page's bottom bar (it floats, so nothing moves), gone after a few seconds
  function footSay(foot, text) {
    if (!foot) return;
    let n = foot.querySelector(".foot-say");
    if (!n) { n = document.createElement("p"); n.className = "foot-say"; n.setAttribute("role", "alert"); foot.appendChild(n); }
    n.textContent = text || ""; n.classList.toggle("on", !!text);
    clearTimeout(n._t); if (text) n._t = setTimeout(() => n.classList.remove("on"), 7000);
  }

  /* ── Edit ── */
  // Stop at any moment (owner: interruptible, like a chat): the edit ends at its next step,
  // a cut already on the timeline is rolled back, and the run is closed as stopped (edit() below)
  function stop() {
    if (!F.ctrl || F.ctrl.signal.aborted) return;
    F.ctrl.abort();
    F.runId++;   // the stopped run no longer owns the screen
    document.querySelectorAll(".flow-stop").forEach((x) => x.remove());
    const now = document.querySelector(".flow-step.now");
    if (now) { now.classList.remove("now"); const sp = now.querySelector(".ldr-line-spinner"); if (sp) sp.outerHTML = "<span class=\"flow-done\"></span>"; }
    setBusy(false);
    // the Tokens for this edit were taken when it started: edit() closes the run and says what came back
    record("agent", "Stopped. Nothing was changed.");
    say(`<p>Stopped. Nothing was changed.</p>`, "agent");
    $("flowPrompt").focus();
  }
  /* 0.105.20 (admin: "the stop button shouldnt be in the same place as the create button"): the send button no
     longer turns into Stop under the thumb. It waits (dimmed) while the AI works, and a clear Stop sits with the
     work itself, in the thread. */
  function setBusy(on) {
    F.busy = on;
    const b = $("flowSend");
    b.disabled = on;
    b.setAttribute("aria-label", on ? "Editing" : "Edit");
    b.title = on ? "Editing" : "Edit";
    if (!on) document.querySelectorAll(".flow-stop").forEach((x) => x.remove());
    renderClips();
  }
  async function edit(again) {
    if (F.busy) return;
    const media = window.vcFlow.media();
    if (!media.length) { dropBox(); return; }
    const prompt = again != null ? again : $("flowPrompt").value.trim();
    let [lo, hi] = need();
    // value first: everything up to here needed no account; the first AI edit does
    if (window.vcAccount) {
      // the strongest lighter level the balance already covers, offered beside the top-up
      const lighter = (bal) => { const fit = LEVELS.slice(0, LEVELS.findIndex((l) => l.id === F.level)).reverse().find((l) => need(l.id)[1] <= bal); return fit && { name: fit.name, low: need(fit.id)[0], need: need(fit.id)[1], apply: () => { F.level = fit.id; store.set("level", F.level); renderEffort(); estimate(); } }; };
      const ok = await vcAccount.ready({ reason: "edit", need: hi, low: lo, lighter });
      if (!ok) return;
    }
    // 0.125.0: the server takes the Tokens now, before the edit starts
    if (F.busy) return;
    F.busy = true;   // held while the server answers, so a second press can't start a second run
    const lighterB = (bal) => { const fit = LEVELS.slice(0, LEVELS.findIndex((l) => l.id === F.level)).reverse().find((l) => need(l.id)[1] <= bal); return fit && { name: fit.name, low: need(fit.id)[0], need: need(fit.id)[1], apply: () => { F.level = fit.id; store.set("level", F.level); renderEffort(); estimate(); } }; };
    const B = await beginEdit(lighterB);
    F.busy = false;
    if (!B.ok) { if (!B.quiet) { record("agent", startText(B)); say(`<p>${esc(startText(B))}</p>`, "agent"); } return; }
    const lv = LEVELS.find((l) => l.id === F.level);
    [lo, hi] = need();   // the level may have changed at the gate
    F.ctrl = new AbortController();
    const signal = F.ctrl.signal;
    const run = (F.runId = (F.runId || 0) + 1);
    const mine = () => run === F.runId;
    setBusy(true);
    F.lastPrompt = prompt;
    $("flowPrompt").value = ""; $("flowPrompt").style.height = "";
    const said = prompt || "Make the best video this footage allows.";
    record("you", said);
    resendable(say(`<p>${esc(said)}</p><p class="flow-meta">${media.length} file${media.length > 1 ? "s" : ""} · ${esc(lv.name)}${F.fast ? " · Fast" : ""}</p>`, "you"), said);
    const work = say(`<div class="flow-steps"><div class="flow-step now">${SPIN}<span>Getting started</span></div></div><button type="button" class="flow-stop">${I.stop}<span>Stop</span></button>`, "work");
    const steps = work.querySelector(".flow-steps");
    work.querySelector(".flow-stop").addEventListener("click", stop);
    let last = "Getting started";
    const step = (s) => {
      if (!s || s === last || signal.aborted) return;
      last = s;
      const now = steps.querySelector(".now");
      if (now) { now.classList.remove("now"); now.querySelector(".ldr-line-spinner").outerHTML = `<span class="flow-done">${I.check}</span>`; }
      const d = document.createElement("div");
      d.className = "flow-step now";
      d.innerHTML = SPIN + "<span>" + esc(s) + "</span>";
      steps.appendChild(d);
      // a step that drags (Google's AI can take minutes when busy) says so instead of looking frozen
      setTimeout(() => { if (d.classList.contains("now")) d.lastElementChild.textContent = s + ". Taking longer than usual"; }, 40000);
      work.scrollIntoView({ block: "end" });
    };
    const brief = prompt;
    let failed = null;
    // Google's free Gemini often answers "high demand" (HTTP 503/429) for a
    // minute: wait and try again twice, saying so, before giving up
    if (F.running) await F.running;   // a stopped edit still winding down
    for (let attempt = 0; attempt < 3 && !signal.aborted; attempt++) {
      failed = null;
      F.running = window.vcFlow.runEdit({ prompt: brief, onProgress: step, onFail: (m) => { failed = m; }, level: F.level, model: F.model, fast: F.fast, signal });
      await F.running; F.running = null;
      if (signal.aborted || !failed || !/\b(503|429)\b|high demand|overloaded|rate limit|quota/i.test(failed) || attempt === 2) break;
      const wait = attempt ? 30 : 12;
      step(`Google's AI is busy right now. Trying again in ${wait} s`);
      const row = steps.querySelector(".now span:last-child");
      for (let s = wait - 1; s > 0 && !signal.aborted; s--) { await new Promise((r) => setTimeout(r, 1000)); if (row && !signal.aborted) row.textContent = `Google's AI is busy right now. Trying again in ${s} s`; }
      if (signal.aborted) break;
      await new Promise((r) => setTimeout(r, 1000));
      step("Trying again");
    }
    if (signal.aborted || !mine()) {
      // stopped: the run is closed as not finished, and the thread says what happened to its Tokens
      const e = await endEdit(B, false);
      if (e.back && B.mode !== "preview" && B.mode !== "none") { record("agent", e.back); say(`<p>${esc(e.back)}</p>`, "agent"); }
      return;
    }
    const now = steps.querySelector(".now");
    if (now) { now.classList.remove("now"); now.querySelector(".ldr-line-spinner").outerHTML = `<span class="flow-done">${failed ? "" : I.check}</span>`; }
    setBusy(false);
    const st = window.vcFlow.state();
    record("steps", [...steps.querySelectorAll(".flow-step")].map((x) => x.textContent.trim()).join(" · "));
    if (failed || !st.clips) {
      // a plain sentence; the technical reason folds away for support
      const e = await endEdit(B, false);
      record("agent", "No edit this time. " + e.back);
      say(`<p>No edit this time. ${esc(e.back)}</p>${failed ? `<details class="flow-why"><summary>What happened</summary><p>${esc(failed)}</p></details>` : ""}`, "agent");
      return;
    }
    const spent = (await endEdit(B, true)).spent || null;
    result(st, spent);
  }
  function result(st, spent) {
    record("agent", `Edit ready: ${fmt(st.seconds)}, ${st.clips} clip${st.clips === 1 ? "" : "s"}${spent ? ", " + spent + " Tokens" : ""}`);
    const r = say(`<div class="flow-result"><div class="flow-player" id="flowPlayer${Date.now()}"></div>
      <div class="flow-result-bar"><span>${fmt(st.seconds)} · ${st.clips} clips${spent ? ` · ${spent} Tokens` : ""}</span></div><div class="flow-next"><button type="button" class="flow-btn" data-export>Download</button><button type="button" class="flow-btn flow-btn-ghost" data-fine>Edit by hand</button><button type="button" class="flow-btn flow-btn-ghost" data-again>New version</button></div></div>`, "agent");
    const player = r.querySelector(".flow-player");
    try { window.vcFlow.mountPreview(player); } catch (e) {}
    r.querySelector("[data-fine]").addEventListener("click", () => { leave(); window.vcFlow.openEditor(); });
    r.querySelector("[data-export]").addEventListener("click", () => { leave(); window.vcFlow.exportNow(); });
    r.querySelector("[data-again]").addEventListener("click", () => edit(F.lastPrompt || ""));
  }

  /* ═══ 0.104.0 Auto clip, redesigned like CapCut's AutoCut (admin) ═══
     No text box. One screen: your footage, how hard it works (the website's effort list: big words, the chosen
     one in ink, Ultraframe at the top), Fast, and one red Make my edit. Then the editor opens and the person
     watches the AI work: a live bar says each step, and when the plan lands every move is replayed onto the
     timeline (vcFlow.reveal). While waiting they can watch Flicks (next/shell.js) and come back. */
  const AC = { el: null, ctrl: null, busy: false };

  /* ── 0.111.0 talking to the AI about an edit it made (admin: "if it's in the project's history, the user should
     be able to reprompt the AI somehow... simplistic yet slightly chatbot themed") ──
     Both auto pages show, under Your edit, a short thread kept with the project on this device (pchat-<project>)
     and one rounded box with a send arrow. What is typed is the change; the AI makes the edit again with it. */
  const PCHAT = (pid) => (pid ? store.get("pchat@" + chatScope() + "@" + pid, []) : []);   // 0.122.1: per owner (see chats)
  function talk(pid, k, t) { if (!pid || !t) return; const l = PCHAT(pid); l.push({ k: k, t: String(t).slice(0, 400), at: Date.now() }); store.set("pchat@" + chatScope() + "@" + pid, l.slice(-40)); }
  const ASK_AV = '<span class="ask-av" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15"><rect x="3" y="2" width="18" height="4.4" rx="1.4" fill="currentColor"/><rect x="3" y="9.8" width="5" height="4.4" rx="1.4" fill="currentColor"/><rect x="9.5" y="9.8" width="7.5" height="4.4" rx="1.4" fill="#dc143c"/><rect x="3" y="17.6" width="18" height="4.4" rx="1.4" fill="currentColor"/></svg></span>';
  const ASK_UP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>';
  function askHTML(pid, hint, cost) {
    const msgs = PCHAT(pid);
    return `<section class="ask" aria-label="Ask for a change">
      ${msgs.length ? `<div class="ask-thread" role="log">${msgs.map((m) => `<div class="ask-msg ${m.k === "you" ? "you" : m.k === "err" ? "ai err" : "ai"}">${m.k === "you" ? "" : ASK_AV}<p>${esc(m.t)}</p></div>`).join("")}</div>` : ""}
      <form class="ask-box"><textarea class="ask-in" rows="1" maxlength="400" placeholder="${esc(hint)}" aria-label="Ask for a change"></textarea><span class="ask-cost">${esc(cost)}</span><button type="submit" class="ask-send" aria-label="Send" disabled>${ASK_UP}</button></form></section>`;
  }
  function wireAsk(root, onSend) {
    const f = root.querySelector(".ask-box"); if (!f) return;
    const ta = f.querySelector("textarea"), go = f.querySelector(".ask-send");
    const fit = () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 140) + "px"; go.disabled = !ta.value.trim() || AC.busy; };
    ta.addEventListener("input", fit);
    ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!go.disabled) f.requestSubmit(); } });
    f.addEventListener("submit", (e) => { e.preventDefault(); const t = ta.value.trim(); if (!t || AC.busy) return; go.disabled = true; onSend(t); });
  }
  /* 0.112.0 (admin: "there's no one action that stands out", "I don't want people to have to read a lot", "if there's an
     issue, make it stand out"): a made edit's page is its picture, one red button at the bottom (Open my edit, or Add your
     video when the video is missing), and the box to ask for a change. A problem is a red alert, never a grey line. */
  const PLAY = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const WARN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.4v.1"/></svg>';
  function madeHTML(st, pid, hint, cost) {
    const m = window.vcFlow.media().filter((x) => x.type !== "audio");
    const pic = m.find((x) => x.thumb && x.type === "video") || m.find((x) => x.thumb);
    if (st.lost || !st.clips) return `<div class="mv-alert" role="alert"><span class="mv-alert-ic">${WARN}</span><p><b>Your video is missing</b><span>Add it again to get this edit back.</span></p></div>`;
    return `<button type="button" class="mv-hero" data-mv-open aria-label="Open my edit"><img alt="" data-mv-pic${pic ? ` src="${pic.thumb}"` : ""}><span class="mv-play">${PLAY}</span><span class="mv-len">${fmt(st.seconds)}</span></button>` +
      askHTML(pid, hint, cost);
  }
  // the hero shows the edit itself (the project's picture in Work), once the list has it
  function madePic(root, pid) {
    if (!window.vcProjects || !pid) return;
    vcProjects.list().then((l) => { const x = (l || []).find((y) => y.pid === pid), img = root.querySelector("[data-mv-pic]"); if (x && x.thumb && img) img.src = x.thumb; }).catch(() => {});
  }
  // the one red button: open the edit, or (video missing) add it again
  function madeGo(close) {
    const st = window.vcFlow.state();
    if (st.lost || !st.clips) { if (window.vcFlow.relink && window.vcFlow.relink()) return; }
    close(true); try { history.replaceState({ ethEditor: 1 }, ""); } catch (e) {}
    window.vcFlow.openEditor();
  }
  const curPid = () => (window.vcProjects && vcProjects.current ? vcProjects.current() : null);
  function autocutPage() {
    if (AC.el) return AC.el;
    const el = document.createElement("section");
    el.id = "autocut"; el.className = "ac-page"; el.hidden = true;
    el.setAttribute("aria-labelledby", "acTitle");
    el.innerHTML = `
      <header class="ac-head"><button class="ac-icon" type="button" data-ac-back aria-label="Back">${I.back}</button>
        <h1 id="acTitle">Auto clip</h1><button class="ac-bal" type="button" data-ac-bal></button></header>
      <div class="ac-body">
        <div class="ac-made" id="acMade" hidden></div>
        <p class="ac-kicker">Your footage</p>
        <div class="ac-clips" id="acClips"></div>
      </div>
      <div class="ac-foot">
        <button type="button" class="ac-model" id="acModel" aria-haspopup="listbox" aria-expanded="false"></button>
        <div class="ac-models" id="acModels" role="listbox" aria-label="AI model" hidden></div>
        <div class="ac-eff" id="acEff">
          <div class="ac-eff-top" aria-live="polite"><span class="ac-eff-name" id="acName"></span><span class="ac-eff-rec" id="acRec">Recommended</span><span class="ac-eff-tok" id="acTok"></span></div>
          <div class="ac-slider" id="acSlider" role="slider" tabindex="0" aria-label="How hard it works" aria-valuemin="0" aria-valuemax="${LEVELS.length - 1}">
            <div class="ac-fill" aria-hidden="true"><span class="ac-grip"></span></div>
            ${LEVELS.map((l, k) => `<span class="ac-dot${l.rec ? " rec" : ""}" style="left:${((k + 0.5) / LEVELS.length) * 100}%" aria-hidden="true"></span>`).join("")}
          </div>
          <div class="ac-ends" aria-hidden="true"><span>${esc(LEVELS[0].name)}</span><span>${esc(LEVELS[LEVELS.length - 1].name)}</span></div>
        </div>
        <div class="ac-row">
          <button type="button" class="ac-fast" id="acFast" aria-pressed="false" aria-label="Fast: quicker, uses ${Math.round((FAST_X - 1) * 100)}% more Tokens">
            <span class="ac-charge" aria-hidden="true"></span>
            <span class="ac-bolt" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z"/></svg></span>
            <span class="ac-fast-tx">Fast</span><span class="ac-fast-cost" aria-hidden="true">+${Math.round((FAST_X - 1) * 100)}% Tokens</span></button>
          <button class="ac-go" type="button" id="acGo">Make my edit</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    el.querySelector("[data-ac-back]").addEventListener("click", closeAutocut);
    el.querySelector("[data-ac-bal]").addEventListener("click", () => window.vcAccount && vcAccount.openPlans());
    // the model: a quiet line that opens a short list (the red button stays the one thing that stands out)
    const mOpen = (on) => { $("acModels").hidden = !on; $("acModel").setAttribute("aria-expanded", String(on)); if (on) paintModels(); };
    $("acModel").addEventListener("click", () => mOpen($("acModels").hidden));
    $("acModels").addEventListener("click", (e) => { const b = e.target.closest("[data-model]"); if (!b || b.disabled) return; F.model = b.dataset.model; store.set("model", F.model); mOpen(false); renderAutocut(); $("acModel").focus(); });
    $("acModels").addEventListener("keydown", (e) => { if (e.key === "Escape") { mOpen(false); $("acModel").focus(); } });
    // Fast is a big button that charges up, not a plain switch
    $("acFast").addEventListener("click", () => {
      const b = $("acFast");
      F.fast = !F.fast; store.set("fast", F.fast);
      if (F.fast) { b.classList.remove("on"); b.classList.add("charging"); setTimeout(() => { b.classList.remove("charging"); b.classList.add("on", "pop"); setTimeout(() => b.classList.remove("pop"), 420); renderAutocut(); }, 520); }
      else renderAutocut();
    });
    /* 0.105.6 (admin: "should be slide-able, not a tap thing", "they are NOT this thin"): a thick bar like iOS
       Control Center, one segment a level. Put a finger anywhere on it and slide: the colour follows the finger
       exactly (the pointer is captured, so it keeps following off the bar); let go and it springs onto the level
       under the finger. Arrow keys step it. */
    const sl = $("acSlider"), N = LEVELS.length;
    // 0.105.8 (admin): dots, not lines; a dot under the colour turns white
    const dots = [...sl.querySelectorAll(".ac-dot")];
    const setP = (p) => { p = Math.max(0.04, Math.min(1, p)); sl.style.setProperty("--p", p.toFixed(4)); const g = p - gripOff(), w = sl.clientWidth || 320; dots.forEach((d, k) => { d.classList.toggle("in", (k + 0.5) / N <= g + 0.001); d.classList.toggle("at", Math.abs((k + 0.5) / N - g) * w < 8); }); };   // 0.105.11: the dot under the grip hides, so the grip takes its place
    // 0.105.10 (admin: "the bar doesnt land on the dot"): the white grip is drawn 10 px inside the colour's edge
    // (.ac-grip right 8px + half its 4px), so every position is measured at the grip: the finger holds the grip,
    // the nearest dot is the level, and letting go puts the grip's centre exactly on that dot.
    const gripOff = () => 10 / (sl.clientWidth || 320);
    const levelAt = (p) => Math.max(0, Math.min(N - 1, Math.round((p - gripOff()) * N - 0.5)));
    const choose = (k) => { const l = LEVELS[k]; if (l && l.id !== F.level) { F.level = l.id; store.set("level", F.level); paintEffort(); if (navigator.vibrate) try { navigator.vibrate(6); } catch (e) {} } };
    const fromX = (x) => { const b = sl.getBoundingClientRect(); return (x - b.left) / b.width + gripOff(); };
    let dragging = false;
    sl.addEventListener("pointerdown", (e) => {
      dragging = true; sl.setPointerCapture(e.pointerId);
      sl.classList.remove("snap"); sl.classList.add("drag");
      const p = fromX(e.clientX); setP(p); choose(levelAt(p));
    });
    sl.addEventListener("pointermove", (e) => { if (!dragging) return; const p = fromX(e.clientX); setP(p); choose(levelAt(p)); });
    const drop = () => { if (!dragging) return; dragging = false; sl.classList.remove("drag"); sl.classList.add("snap"); placeLevel(); };
    sl.addEventListener("pointerup", drop);
    sl.addEventListener("pointercancel", drop);
    sl.addEventListener("keydown", (e) => {
      const i = LEVELS.findIndex((l) => l.id === F.level), d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
      if (!d) return; e.preventDefault(); sl.classList.add("snap"); choose(Math.max(0, Math.min(N - 1, i + d))); placeLevel();
    });
    // the gradient is laid out across the whole bar, so the fill shows its own part of it, never squeezed
    if ("ResizeObserver" in window) new ResizeObserver(() => { sl.style.setProperty("--tw", sl.clientWidth + "px"); if (!dragging) placeLevel(); }).observe(sl);   // 0.105.10: the grip offset depends on the width
    $("acGo").addEventListener("click", () => { const go = () => (AC.el.classList.contains("is-made") ? madeGo(closeAutocut) : runAutocut()); if (window.ethPress) window.ethPress($("acGo"), go); else go(); });
    AC.el = el;
    return el;
  }
  function openAutocut(files) {
    const el = autocutPage();
    AC.view = "";
    leave();
    el.hidden = false;
    document.documentElement.classList.add("ac-on");
    if (!history.state || !history.state.ac) history.pushState({ ac: 1 }, "");
    if (files && files.length) window.vcFlow.addFiles(files);
    renderAutocut();
    setTimeout(renderAutocut, 900);   // thumbnails and lengths arrive a moment after the files
  }
  function closeAutocut(fromPop) {
    if (!AC.el || AC.el.hidden) return;
    AC.el.hidden = true;
    document.documentElement.classList.remove("ac-on");
    if (fromPop !== true && history.state && history.state.ac) history.back();
  }
  window.addEventListener("popstate", () => { if (AC.el && !AC.el.hidden && !(history.state && history.state.ac)) closeAutocut(true); });
  const acState = () => (window.vcAccount && vcAccount.state ? vcAccount.state() : {});
  // one line over the slider: the level, Recommended on Standard, and what it costs. No explanations.
  function placeLevel() {
    const i = Math.max(0, LEVELS.findIndex((l) => l.id === F.level));
    const s = $("acSlider"), off = 10 / (s.clientWidth || 320);   // grip centre on the dot (see gripOff)
    // 0.108.6 (admin): the top level fills the whole bar, not just up to its dot
    s.style.setProperty("--p", (i === LEVELS.length - 1 ? 1 : (i + 0.5) / LEVELS.length + off).toFixed(4));
    s.querySelectorAll(".ac-dot").forEach((d, k) => { d.classList.toggle("in", k <= i); d.classList.toggle("at", k === i); });
  }
  function paintModels() {
    // Khlon is Pro and up (Pro, Studio, everyone on a Studio team: vcAccount.can). Below that it stays in the list,
    // quietly marked "Pro and up", and can't be picked; a saved Khlon choice falls back to Arc.
    const can = (m) => m.id !== "khlon" || !!(window.vcAccount && vcAccount.can && vcAccount.can("khlon"));
    if (!can({ id: F.model })) F.model = "arc";
    const md = MODELS.find((m) => m.id === F.model) || MODELS[2];
    $("acModel").innerHTML = `<span class="ac-model-k">Model</span><b>${esc(md.name)}</b>${I.chev}`;
    $("acModels").innerHTML = MODELS.map((m) => `<button type="button" role="option" class="ac-mopt${m.id === md.id ? " on" : ""}" aria-selected="${m.id === md.id}" data-model="${m.id}"${can(m) ? "" : ' disabled aria-disabled="true"'}>
      <span class="ac-mopt-tx"><b>${esc(m.name)}</b>${m.rec ? '<span class="ac-eff-rec">Recommended</span>' : ""}${can(m) ? "" : '<span class="ac-mopt-tier">Pro and up</span>'}<small>${esc(m.about)}</small></span>${m.id === md.id ? I.check : ""}</button>`).join("");
  }
  function paintEffort() {
    const lv = LEVELS.find((l) => l.id === F.level) || LEVELS[2];
    const [lo, hi] = need();
    $("acEff").dataset.level = lv.id;
    $("acName").textContent = lv.name;
    $("acRec").hidden = !lv.rec;
    $("acTok").textContent = (acState().unlimited ? "Unlimited" : lo + "-" + hi + " Tokens") + (F.fast ? ", Fast +" + Math.round((FAST_X - 1) * 100) + "%" : "");   // 0.108.6: Fast's extra cost is said
    $("acSlider").setAttribute("aria-valuenow", String(LEVELS.indexOf(lv)));
    $("acSlider").setAttribute("aria-valuetext", lv.name);
  }
  const thumbsOf = (m) => m.filter((x) => x.thumb).length;
  function renderAutocut() {
    if (!AC.el) return;
    const m = window.vcFlow.media().filter((x) => x.type !== "audio");
    $("acClips").innerHTML = m.map((x) => `<span class="ac-clip">${x.thumb ? `<img src="${x.thumb}" alt="">` : I.film}<span class="ac-dur">${x.duration ? fmt(x.duration) : ""}</span><button type="button" class="ac-x" data-rm="${x.id}" aria-label="Remove ${esc(x.name)}">${I.x}</button></span>`).join("") +
      `<button type="button" class="ac-add${m.length ? "" : " is-empty"}" data-ac-add><span class="ac-add-sq">${I.plus}</span><span>${m.length ? "Add" : "Add videos"}</span></button>`;
    $("acClips").querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { window.vcFlow.removeMedia(+b.dataset.rm); renderAutocut(); }));
    $("acClips").querySelector("[data-ac-add]").addEventListener("click", () => { if (window.EthAdd) EthAdd.open({ title: "Add videos", onFiles: (f) => { window.vcFlow.addFiles(f); renderAutocut(); setTimeout(renderAutocut, 900); } }); });
    // the slider sits where the level is (not while a finger is on it)
    const sl = $("acSlider"), i = LEVELS.findIndex((l) => l.id === F.level);
    if (!sl.classList.contains("drag")) placeLevel();
    paintModels();
    paintEffort();
    const fb = $("acFast");
    fb.setAttribute("aria-pressed", String(!!F.fast));
    if (!fb.classList.contains("charging")) fb.classList.toggle("on", !!F.fast);
    const acc = window.vcAccount && vcAccount.state();
    AC.el.querySelector("[data-ac-bal]").textContent = acc && acc.signedIn ? (acc.unlimited ? "Unlimited Tokens" : acc.tokens.toLocaleString() + " Tokens") : "Tokens";
    $("acGo").disabled = !m.length || AC.busy;
    /* 0.106.7: a project reopened from Work comes back here with its edit already made. The edit is one tap
       away (Open my edit, nothing re-run, nothing charged); Make my edit becomes Make a new edit. */
    const st = window.vcFlow.state(), made = !!(st.auto && st.clips && !AC.busy);
    const mk = $("acMade");
    const lost = !!(st.auto && st.lost && !AC.busy);
    const mv = (made || lost) && AC.view !== "setup";   // 0.112.0: a made edit gets its own view; Start over shows the settings
    mk.hidden = !mv;
    AC.el.classList.toggle("is-made", mv);
    const pid = curPid(), [clo, chi] = need();
    const sig = mv ? [pid, st.clips, st.lost, Math.round(st.seconds), PCHAT(pid).length, thumbsOf(m), clo, chi].join("|") : "";
    if (mv && mk.dataset.sig !== sig) {   // repainted only when something changed, so a half-typed change survives
      mk.dataset.sig = sig;
      mk.innerHTML = madeHTML(st, pid, "Ask for a change", acState().unlimited ? "" : clo + "-" + chi + " Tokens") +
        `<button type="button" class="mv-link" data-ac-setup>Start over with new settings</button>`;
      const h = mk.querySelector("[data-mv-open]"); if (h) h.addEventListener("click", () => madeGo(closeAutocut));
      mk.querySelector("[data-ac-setup]").addEventListener("click", () => { AC.view = "setup"; renderAutocut(); });
      wireAsk(mk, (t) => runAutocut(t));
      madePic(mk, pid);
    }
    if (!mv) mk.dataset.sig = "";
    $("acGo").textContent = mv ? (st.lost || !st.clips ? "Add your video" : "Open my edit") : made ? "Make a new edit" : "Make my edit";
    $("acGo").disabled = mv ? false : $("acGo").disabled;
  }

  /* ── 0.106.4 the watch page (admin: "its the editor with ai working in it. it shows all the ai's actions like
     cursor clicks", "a properly touched up editor specifically for the users to watch", "while it is thinking
     or planning it should be obvious") ──
     While an Auto clip edit runs, the editor is drawn smaller, as a window on a page made for watching: what
     the AI is doing right now in plain words, a clock that never stops, the four stages (Watch, Listen, Plan,
     Build), the window with the AI's cursors working in it (app.js AIC), and Stop. Thinking has its own look
     (html.ai-think, set by AIC.think): the words shimmer, the window's edge breathes, the cursors show dots.
     The real editor is what is in the window, so nothing shown is a recording. The chevron goes back to the
     full editor with the small bar; Watch on that bar comes back here. */
  const WATCH = { el: null, on: false, t0: 0, tick: 0, ph: -1 };
  const PH = [["watch", "Watch"], ["listen", "Listen"], ["plan", "Plan"], ["build", "Build"]];
  const phaseOf = (t) => (/Watching|Looking at/.test(t) ? 0 : /Transcrib|speech model|Listening/.test(t) ? 1 : /Scoring|Directing|Planning/.test(t) ? 2 : /Getting started/.test(t) ? -1 : 3);
  const sayOf = (t) => (/Directing the edit/.test(t) ? "Planning your edit" : /Scoring/.test(t) ? "Finding the best moments" : /Transcribing/.test(t) ? "Listening to what is said" : /Downloading the speech model/.test(t) ? "Getting ready to listen" : t);
  function watchPage() {
    if (WATCH.el) return WATCH.el;
    const el = document.createElement("section");
    el.id = "aiWatch"; el.className = "aw"; el.hidden = true; el.setAttribute("aria-label", "Auto clip is editing");
    el.innerHTML = `<header class="aw-top"><button type="button" class="aw-ic" data-aw-min aria-label="Back to the editor">${I.back || ""}</button><b>Auto clip</b><span class="aw-clock" id="awClock">0:00</span></header>
      <div class="aw-say" role="status" aria-live="polite"><span class="aw-orb" aria-hidden="true"></span><p><b id="awStep">Getting started</b><span id="awSub"></span></p><span class="aw-chip" aria-hidden="true">Thinking<i class="ai-dots"><u></u><u></u><u></u></i></span></div>
      <ol class="aw-ph" aria-label="Stages">${PH.map(([k, l]) => `<li data-ph="${k}"><i></i>${l}</li>`).join("")}</ol>
      <div class="aw-slot" id="awSlot"></div>
      <footer class="aw-foot"><button type="button" class="aw-btn" data-aw-flicks>Flicks</button><button type="button" class="aw-btn aw-stop" data-aw-stop>${I.stop}<span>Stop</span></button></footer>`;
    document.body.appendChild(el);
    el.querySelector("[data-aw-min]").addEventListener("click", () => exitWatch());
    el.querySelector("[data-aw-flicks]").addEventListener("click", () => { exitWatch(); if (window.ethShell) ethShell.openFlicks({ waiting: true }); });
    el.querySelector("[data-aw-stop]").addEventListener("click", () => { if (AC.ctrl) AC.ctrl.abort(); });
    window.addEventListener("resize", () => { if (WATCH.on) watchLayout(); });
    WATCH.el = el;
    return el;
  }
  // the editor, scaled into the slot (its real size is read with the scaling off)
  function watchLayout() {
    const ed = $("screen-editor"), slot = $("awSlot"), root = document.documentElement;
    if (!ed || !slot) return;
    const was = ed.style.transition;
    ed.style.transition = "none"; root.style.setProperty("--aw-t", "none");
    const a = ed.getBoundingClientRect(), b = slot.getBoundingClientRect();
    const k = Math.min(b.width / Math.max(1, a.width), b.height / Math.max(1, a.height), 1);
    const x = b.left + (b.width - a.width * k) / 2 - a.left, y = b.top + (b.height - a.height * k) / 2 - a.top;
    // the rounded edge sits exactly on the scaled window (shown once the window has arrived)
    const fr = watchFrame(), fs = fr.style;
    if (WATCH.el) fs.setProperty("--aw-bg", getComputedStyle(WATCH.el).backgroundColor);   // the page's colour hides the window's square corners
    fs.translate = (a.left + x).toFixed(1) + "px " + (a.top + y).toFixed(1) + "px"; fs.width = (a.width * k).toFixed(1) + "px"; fs.height = (a.height * k).toFixed(1) + "px";
    clearTimeout(WATCH.frT); WATCH.frT = setTimeout(() => { if (WATCH.on) fr.classList.add("on"); }, WATCH.laid ? 0 : 440);
    if (WATCH.laid) { root.style.setProperty("--aw-t", `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${k.toFixed(4)})`); void ed.offsetWidth; ed.style.transition = was; }
    else { void ed.offsetWidth; ed.style.transition = was; requestAnimationFrame(() => root.style.setProperty("--aw-t", `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${k.toFixed(4)})`)); WATCH.laid = true; }
  }
  function watchFrame() {
    let f = $("awFrame");
    if (!f) { f = document.createElement("div"); f.id = "awFrame"; f.className = "aw-frame"; f.setAttribute("aria-hidden", "true"); document.body.appendChild(f); }
    return f;
  }
  function watchClock() { const c = $("awClock"); if (!c) return; const s = Math.max(0, Math.round((Date.now() - WATCH.t0) / 1000)); c.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function enterWatch(fresh) {
    const el = watchPage();
    if (fresh) { WATCH.t0 = Date.now(); WATCH.ph = -1; el.querySelectorAll("[data-ph]").forEach((li) => li.classList.remove("on", "done")); el.querySelector("[data-aw-stop] span").textContent = "Stop"; el.querySelector("[data-aw-stop]").classList.remove("is-skip"); }
    if (WATCH.on) return;
    WATCH.on = true; WATCH.laid = false;
    el.hidden = false;
    document.documentElement.classList.add("ai-watch", "ai-watch-anim");
    watchLayout();
    clearInterval(WATCH.tick); watchClock(); WATCH.tick = setInterval(watchClock, 1000);
    const b = $("acLive"); if (b) { const w = b.querySelector("[data-ac-watch]"); if (w) w.hidden = true; }
  }
  function exitWatch(done) {
    if (!WATCH.on) return;
    WATCH.on = false;
    clearInterval(WATCH.tick);
    const root = document.documentElement;
    root.style.setProperty("--aw-t", "none");
    clearTimeout(WATCH.frT); watchFrame().classList.remove("on");
    root.classList.remove("ai-watch");
    if (WATCH.el) WATCH.el.hidden = true;
    setTimeout(() => { if (!WATCH.on) root.classList.remove("ai-watch-anim"); }, 460);
    const b = $("acLive"); if (b && !done) { const w = b.querySelector("[data-ac-watch]"); if (w) w.hidden = !AC.busy; }
  }
  function watchSay(step, sub) {
    if (!WATCH.el) return;
    $("awStep").textContent = sayOf(step);
    $("awSub").textContent = sub || "";
    const ph = phaseOf(step);
    if (ph > WATCH.ph) WATCH.ph = ph;
    WATCH.el.querySelectorAll("[data-ph]").forEach((li, i) => { li.classList.toggle("on", i === WATCH.ph); li.classList.toggle("done", i < WATCH.ph); });
  }
  window.vcWatch = { enter: () => { if (AC.busy) enterWatch(false); }, exit: () => exitWatch(), on: () => WATCH.on, say: watchSay, show: () => enterWatch(true) };   // show/say: a test can open it without an AI run

  // the live bar over the editor while the AI works
  function liveBar() {
    let b = $("acLive");
    if (b) return b;
    b = document.createElement("div");
    b.id = "acLive"; b.className = "ac-live"; b.setAttribute("role", "status"); b.setAttribute("aria-live", "polite");
    b.innerHTML = `<span class="ac-live-dot" aria-hidden="true"></span><span class="ac-live-tx"><b id="acLiveStep">Getting started</b><span id="acLiveSub"></span></span>
      <button type="button" class="ac-live-btn" data-ac-watch hidden>Watch</button><button type="button" class="ac-live-btn" data-ac-flicks>Flicks</button><span class="ac-live-sep" aria-hidden="true"></span><button type="button" class="ac-live-btn ac-live-stop" data-ac-stop>${I.stop}<span>Stop</span></button>`;
    document.body.appendChild(b);
    b.querySelector("[data-ac-flicks]").addEventListener("click", () => { if (window.ethShell) ethShell.openFlicks({ waiting: true }); });
    b.querySelector("[data-ac-watch]").addEventListener("click", () => { if (AC.busy) enterWatch(false); });
    b.querySelector("[data-ac-stop]").addEventListener("click", () => { if (AC.ctrl) AC.ctrl.abort(); });
    swipeAway(b);
    return b;
  }
  /* 0.105.6 (admin: "you should be able to swipe away the bar"): the bar follows the finger; flung up or to the
     side it shrinks into a small chip in the corner (the edit keeps going), and a tap on the chip opens it again.
     Once the edit is finished, swiping it away closes it. */
  function swipeAway(b) {
    let x0 = 0, y0 = 0, dx = 0, dy = 0, on = false, id = null;
    b.addEventListener("pointerdown", (e) => {
      if (b.classList.contains("mini")) return;
      x0 = e.clientX; y0 = e.clientY; dx = dy = 0; on = false; id = e.pointerId;
    });
    b.addEventListener("pointermove", (e) => {
      if (id !== e.pointerId || b.classList.contains("mini")) return;
      dx = e.clientX - x0; dy = Math.min(0, e.clientY - y0);
      if (!on && Math.hypot(dx, dy) > 8) { on = true; b.setPointerCapture(e.pointerId); b.classList.add("dragging"); }
      if (on) { b.style.setProperty("--dx", dx + "px"); b.style.setProperty("--dy", dy + "px"); b.style.opacity = String(Math.max(0.35, 1 - Math.hypot(dx, dy) / 260)); }
    });
    const end = (e) => {
      if (id !== e.pointerId) return;
      id = null;
      if (!on) return;
      b._swipedAt = Date.now();   // the click that ends a swipe must not open the chip again
      b.classList.remove("dragging"); b.style.opacity = "";
      b.style.setProperty("--dx", "0px"); b.style.setProperty("--dy", "0px");
      if (Math.abs(dx) > 70 || dy < -36) {
        if (b.classList.contains("is-done")) { b.classList.add("gone"); setTimeout(() => b.remove(), 260); }
        else b.classList.add("mini");
      }
      // a swipe is not a tap on the buttons under the finger
      const stopClick = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      b.addEventListener("click", stopClick, { capture: true, once: true });
      setTimeout(() => b.removeEventListener("click", stopClick, { capture: true }), 50);
    };
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", end);
    b.addEventListener("click", (e) => { if (Date.now() - (b._swipedAt || 0) < 400) { e.stopPropagation(); e.preventDefault(); return; } if (b.classList.contains("mini")) { e.stopPropagation(); b.classList.remove("mini"); } }, true);
  }
  function liveSay(step, sub) {
    const b = liveBar();
    $("acLiveStep").textContent = step;
    $("acLiveSub").textContent = sub || "";
    watchSay(step, sub);
    window.ethLiveStep = step;   // the Flicks pill shows it too
    document.dispatchEvent(new CustomEvent("eth-live", { detail: { step: step, sub: sub || "" } }));
    b.hidden = false;
  }
  function liveDone(ok, text) {
    const b = liveBar();
    b.classList.toggle("is-done", true);
    // 0.112.0 (admin: "if there's an issue, make it stand out"): a failure is a red bar, read out at once
    const fail = !ok && !/^Stopped/.test(text);
    b.classList.toggle("is-fail", fail);
    if (fail) b.setAttribute("role", "alert");
    $("acLiveStep").textContent = text;
    $("acLiveSub").textContent = "";
    b.querySelector("[data-ac-stop]").textContent = "Close";
    b.querySelector("[data-ac-flicks]").hidden = true;
    b.querySelector("[data-ac-watch]").hidden = true;
    exitWatch(true);   // the window grows back into the full editor
    if (ok) {
      const ex = document.createElement("button");
      ex.type = "button"; ex.className = "ac-live-btn ac-live-go"; ex.textContent = "Export";
      ex.addEventListener("click", () => { b.remove(); window.vcFlow.exportNow(); });
      b.insertBefore(ex, b.querySelector("[data-ac-stop]"));
    }
    window.ethLiveStep = null;
    document.dispatchEvent(new CustomEvent("eth-live", { detail: { step: text, done: true } }));
    b.querySelector("[data-ac-stop]").onclick = () => b.remove();
  }
  async function runAutocut(change) {
    AC.view = "";
    if (AC.busy) return;
    change = typeof change === "string" ? change.trim() : "";
    if (AC.pending) { try { await AC.pending; } catch (e) {} AC.pending = null; }
    const media = window.vcFlow.media();
    if (!media.some((x) => x.type !== "audio")) return;
    let [lo, hi] = need();
    if (window.vcAccount) {
      const lighter = (bal) => { const fit = LEVELS.slice(0, LEVELS.findIndex((l) => l.id === F.level)).reverse().find((l) => need(l.id)[1] <= bal); return fit && { name: fit.name, low: need(fit.id)[0], need: need(fit.id)[1], apply: () => { F.level = fit.id; store.set("level", F.level); renderAutocut(); } }; };
      const ok = await vcAccount.ready({ reason: "edit", need: hi, low: lo, lighter });
      if (!ok) return;
    }
    // 0.125.0: the server takes the Tokens now, before the edit starts (this page stays until it has)
    AC.busy = true;
    const lighterB = (bal) => { const fit = LEVELS.slice(0, LEVELS.findIndex((l) => l.id === F.level)).reverse().find((l) => need(l.id)[1] <= bal); return fit && { name: fit.name, low: need(fit.id)[0], need: need(fit.id)[1], apply: () => { F.level = fit.id; store.set("level", F.level); renderAutocut(); } }; };
    const B = await beginEdit(lighterB);
    if (!B.ok) { AC.busy = false; if (AC.el && !AC.el.hidden) renderAutocut(); if (!B.quiet) footSay(AC.el && AC.el.querySelector(".ac-foot"), startText(B)); return; }
    [lo, hi] = need();
    const lv = LEVELS.find((l) => l.id === F.level) || LEVELS[2];
    AC.ctrl = new AbortController();
    const signal = AC.ctrl.signal;
    F.chat = { id: Date.now(), title: "Auto clip, " + lv.name, tpl: null, at: Date.now(), items: [] };
    record("you", change || ("Auto clip: " + media.length + " file" + (media.length > 1 ? "s" : "") + ", " + lv.name + (F.fast ? ", Fast" : "")));
    const pid = curPid();
    if (change) talk(pid, "you", change);
    /* 0.106.7 fix: this page closed with a Back, and that Back landed after the editor had opened, so the app
       went home underneath and the watch page showed an empty window. The editor now takes this page's place
       in the history instead (as Open my edit does). */
    closeAutocut(true); try { history.replaceState({ ethEditor: 1 }, ""); } catch (e) {}
    window.vcFlow.openEditor();
    const old = $("acLive"); if (old) old.remove();
    enterWatch(true);
    liveSay("Getting started", lv.name);
    let failed = null;
    const t0 = Date.now();
    const tick = setInterval(() => { const sub = $("acLiveSub"); if (sub && !signal.aborted) sub.textContent = lv.name + " · " + Math.round((Date.now() - t0) / 1000) + " s"; }, 1000);
    /* 0.105.6 (admin: "the stop button should stop the ai IMMEDIATELY"): Stop answers at once. The work in the
       background ends at its next step and puts the project back as it was (app.js runEdit), and nothing is
       charged. A new edit waits for that, quietly. */
    const stopped = new Promise((res) => signal.addEventListener("abort", () => { if (window.vcFlow.aiCursorHide) window.vcFlow.aiCursorHide(); res(); }, { once: true }));
    const job = window.vcFlow.runEdit({ prompt: change, level: F.level, model: F.model, fast: F.fast, signal, live: true, onProgress: (st) => { if (!signal.aborted) liveSay(st, lv.name); }, onFail: (m) => { failed = m; } }).catch((e) => { failed = (e && e.message) || "Stopped."; });
    AC.pending = job;
    await Promise.race([job, stopped]);
    clearInterval(tick);
    const st = window.vcFlow.state();
    if (signal.aborted || failed || !st.clips) {
      const was = signal.aborted;
      liveDone(false, was ? "Stopped" : "No edit this time");   // at once; what happened to the Tokens follows
      const e = await endEdit(B, false);
      AC.busy = false;
      record("agent", (was ? "Stopped. " : "No edit this time. ") + e.back);
      if (change) talk(pid, was ? "ai" : "err", (was ? "Stopped. " : "That didn't work. ") + e.back);
      const ls = $("acLiveStep"); if (ls && e.back) ls.textContent = (was ? "Stopped. " : "No edit this time. ") + e.back.replace(/\.$/, "");
      return;
    }
    // every move, onto the timeline, by the AI's cursor. The AI is done by now, so Stop becomes Skip: it jumps to the finished edit
    AC.ctrl = new AbortController();
    const sk = $("acLive") && $("acLive").querySelector("[data-ac-stop]"); if (sk) { sk.textContent = "Skip"; sk.classList.remove("ac-live-stop"); }
    if (WATCH.el) { const ws = WATCH.el.querySelector("[data-aw-stop]"); ws.querySelector("span").textContent = "Skip to the end"; ws.classList.add("is-skip"); }
    await window.vcFlow.reveal((say, n, all) => { if (!AC.ctrl.signal.aborted) liveSay(say, n + " of " + all); }, { seconds: F.fast ? 4 : 12, fast: !!F.fast, signal: AC.ctrl.signal });
    const spent = (await endEdit(B, true)).spent || null;
    record("agent", "Edit ready: " + fmt(st.seconds) + ", " + st.clips + " clips" + (spent ? ", " + spent + " Tokens" : ""));
    if (change) talk(pid, "ai", "Done. " + fmt(st.seconds) + ", " + st.clips + " clip" + (st.clips === 1 ? "" : "s") + (spent ? ", " + spent + " Tokens" : "") + ".");
    AC.busy = false;
    liveDone(true, "Your edit is ready");
    window.vcFlow.play();
  }
  window.vcAutocut = (files) => openAutocut(files);
  window.vcLiveBar = { say: liveSay, done: liveDone };   // 0.105.6: lets a test show the bar without an AI run (developer site only)

  /* ═══ 0.109.0 Auto templates (admin: "a new project called auto templates", replacing Templates) ═══
     New project → Auto templates → a format → its page: what it does, what the footage must be (checked live as it
     is added), the footage, a caption style, and Make my edit. Then the same editor-with-the-AI-in-it as Auto
     clip: the watch page, each stage, Stop, and every piece placed on the timeline by the cursor. The formats are
     next/autotemplates.js (made from real reference videos by the factory chats). */
  const AT = { el: null, view: "pick", lane: "all", tpl: null, cap: "" };
  const ATI = { check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 7"/></svg>',
    dot: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>',
    no: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>' };
  const atList = () => (window.EthAutoTemplates ? (EthAutoTemplates.all ? EthAutoTemplates.all() : EthAutoTemplates.LIST) : []);
  /* 0.110.0 (admin: the ranking example "isn't how it works", "it should look more realistic"): the card shows the real
     thing, made the way the edit is made: a person talking to the camera on top (free stock footage), the template's own
     board picture below, each tile popping in over the board and slamming onto its row (the same places the edit puts
     them), the title, and captions in the red box style. One node per template and size, kept, so a redraw of the page
     does not restart it. */
  const AT_DEMO = {};
  function atMock(t, big) {
    if (t.demo) return `<span class="at-mock-slot" data-demo="${esc(t.id)}"${big ? " data-big" : ""}></span>`;
    // 0.116.0: a format with its own filmed preview (next/at/): a short muted clip, played only while it is on screen
    if (t.preview) return `<span class="at-mock at-prev${big ? " big" : ""}" aria-hidden="true"><video src="${esc(t.preview)}"${t.poster ? ` poster="${esc(t.poster)}"` : ""} muted loop playsinline preload="none" data-at-prev></video></span>`;
    /* 0.112.0: a made template without a filmed preview gets a drawn one from its own settings: a talking video's
       hook, pop-up word and captions; a ranking board's own tiers in its own colours */
    const sp = t.spec || {}, E = window.EthAutoTemplates;
    const face = '<span class="atm-face"><i></i></span>';
    if (t.base === "talk" || t.look === "talk") return `<span class="at-mock atm${big ? " big" : ""}" aria-hidden="true">${face}${sp.title !== false ? '<span class="atm-hook">Watch this first</span>' : ""}${sp.pops !== false ? '<span class="atm-pop">HUGE</span>' : ""}<span class="atm-cap">and this is <b>why</b> it works</span></span>`;
    const tiers = sp.tiers && sp.tiers.length ? sp.tiers : ["S", "A", "B", "C"], pal = (E && E.PALETTES && E.PALETTES[sp.palette]) || (E && E.PALETTES && E.PALETTES.classic) || ["#ff7f7f"];
    return `<span class="at-mock atm${big ? " big" : ""}" aria-hidden="true">${face}<span class="atm-board">${tiers.map((x, i) => `<span><b style="background:${pal[Math.round((i / Math.max(1, tiers.length - 1)) * (pal.length - 1))]}">${esc(x)}</b></span>`).join("")}</span></span>`;
  }
  // 0.116.0: preview clips play while visible and stop when scrolled away (a grid of twenty would otherwise all run)
  const atPrevSeen = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting && !matchMedia("(prefers-reduced-motion: reduce)").matches) { v.preload = "auto"; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
  }), { threshold: 0.35 }) : null;
  function atPrevFill(root) { root.querySelectorAll("video[data-at-prev]").forEach((v) => { if (v.dataset.seen) return; v.dataset.seen = "1"; if (atPrevSeen) atPrevSeen.observe(v); }); }
  function atDemoFill(root) {
    atPrevFill(root);
    root.querySelectorAll("[data-demo]").forEach((slot) => {
      const t = window.EthAutoTemplates && EthAutoTemplates.get(slot.dataset.demo);
      if (!t || !t.demo) return;
      const key = t.id + (slot.hasAttribute("data-big") ? ":big" : "");
      const el = AT_DEMO[key] || (AT_DEMO[key] = atDemo(t, slot.hasAttribute("data-big")));
      slot.replaceWith(el);
      const v = el.querySelector("video"); if (v && v.paused) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
    });
  }
  let atBoardPics = {};
  function atDemo(t, big) {
    const D = t.demo, A = EthAutoTemplates, n = D.tiers.length;
    const el = document.createElement("span");
    el.className = "at-mock at-demo" + (big ? " big" : "");
    el.setAttribute("aria-hidden", "true");
    const slots = A.tileSlots(D.items, n, 280 / 1080);
    el.innerHTML = `<video class="atd-vid" src="${D.video}" muted loop playsinline autoplay preload="auto"></video><img class="atd-board" alt="">
      <span class="atd-title">${esc(D.title)}</span>
      ${D.items.map((it, k) => `<span class="atd-tile" style="left:${(slots[k].x * 100).toFixed(2)}%;top:${(slots[k].y * 100).toFixed(2)}%;--s:${slots[k].size}">${esc(it.name)}</span>`).join("")}
      ${D.items.map((it) => `<span class="atd-cap">${it.said.map((w) => `<i>${esc(w)}</i>`).join(" ")}</span>`).join("")}`;
    // the board: the template's own picture, drawn once its font has arrived
    const img = el.querySelector(".atd-board"), bk = D.tiers.join("|");
    const paint = () => { if (!atBoardPics[bk]) atBoardPics[bk] = A.drawBoard(D.tiers).canvas.toDataURL("image/png"); img.src = atBoardPics[bk]; };
    if (document.fonts && document.fonts.load) document.fonts.load('800 60px "Bricolage Grotesque"').then(paint, paint); else paint();
    // the timing: each one named, then its tier said 1.3 s later, the way a creator talks through a list
    const T = 2.1 * D.items.length + 1.4, at = (s) => Math.min(1, Math.max(0, s / T));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !el.animate) { el.classList.add("still"); return el; }
    const loop = { duration: T * 1000, iterations: Infinity };
    el.querySelectorAll(".atd-tile").forEach((tile, k) => {
      const a = 0.5 + k * 2.1, l = a + 1.3, s = slots[k];
      const dx = ((0.6 - s.x) * 100).toFixed(2) + "cqw", dy = ((0.75 - s.y) * 177.78).toFixed(2) + "cqw";
      const off = (sc, sy) => `translate(-50%, -50%) translate(${dx}, ${dy}) scale(${sc}, ${sy || sc})`, on = (sc, sy) => `translate(-50%, -50%) scale(${sc}, ${sy || sc})`;
      tile.animate([
        { offset: 0, opacity: 0, transform: off(0.6) },
        { offset: at(a), opacity: 0, transform: off(0.6), easing: "cubic-bezier(0.2, 0, 0, 1)" },
        { offset: at(a + 0.22), opacity: 1, transform: off(1.08) },
        { offset: at(a + 0.36), opacity: 1, transform: off(1) },
        { offset: at(l - 0.3), opacity: 1, transform: off(1), easing: "cubic-bezier(0.55, 0, 1, 0.45)" },   // the slam
        { offset: at(l), opacity: 1, transform: on(1.1, 0.86), easing: "cubic-bezier(0.2, 0, 0, 1)" },
        { offset: at(l + 0.16), opacity: 1, transform: on(1) },
        { offset: at(T - 0.45), opacity: 1, transform: on(1) },
        { offset: 1, opacity: 0, transform: on(1) }
      ], loop);
    });
    el.querySelectorAll(".atd-cap").forEach((cap, k) => {
      const a = 0.5 + k * 2.1, l = a + 1.3, end = k < D.items.length - 1 ? a + 2.1 : T - 0.45, ws = cap.querySelectorAll("i");
      cap.animate([{ offset: 0, opacity: 0 }, { offset: at(a), opacity: 0 }, { offset: at(a) + 0.0001, opacity: 1 }, { offset: at(end), opacity: 1 }, { offset: Math.min(1, at(end) + 0.0001), opacity: 0 }, { offset: 1, opacity: 0 }], loop);
      // the word being said sits in the red box: the last one (the tier) on the slam
      ws.forEach((w, j) => {
        const from = j === ws.length - 1 ? l - 0.3 : a + j * ((l - 0.3 - a) / Math.max(1, ws.length - 1)), to = j === ws.length - 1 ? end : a + (j + 1) * ((l - 0.3 - a) / Math.max(1, ws.length - 1));
        w.animate([{ offset: 0, backgroundColor: "rgba(220,20,60,0)", transform: "scale(1)" }, { offset: at(from), backgroundColor: "rgba(220,20,60,0)", transform: "scale(1)" }, { offset: at(from) + 0.0001, backgroundColor: "rgba(220,20,60,1)", transform: "scale(1.06)" },
          { offset: at(to), backgroundColor: "rgba(220,20,60,1)", transform: "scale(1.06)" }, { offset: Math.min(1, at(to) + 0.0001), backgroundColor: "rgba(220,20,60,0)", transform: "scale(1)" }, { offset: 1, backgroundColor: "rgba(220,20,60,0)", transform: "scale(1)" }], loop);
      });
    });
    el.querySelector(".atd-title").animate([{ opacity: 0, transform: "translateX(-50%) scale(0.7)" }, { offset: at(0.35), opacity: 1, transform: "translateX(-50%) scale(1)" }, { offset: at(T - 0.45), opacity: 1, transform: "translateX(-50%) scale(1)" }, { offset: 1, opacity: 0, transform: "translateX(-50%) scale(1)" }], loop);
    return el;
  }
  function atPage() {
    if (AT.el) return AT.el;
    const el = document.createElement("section");
    el.id = "autotpl"; el.className = "ac-page at-page"; el.hidden = true;
    el.setAttribute("aria-labelledby", "atTitle");
    el.innerHTML = `<header class="ac-head"><button class="ac-icon" type="button" data-at-back aria-label="Back">${I.back}</button>
        <h1 id="atTitle">Templates</h1><button class="ac-bal" type="button" data-at-bal></button></header>
      <div class="ac-body at-body" id="atBody"></div>
      <div class="ac-foot at-foot" id="atFoot" hidden><p class="at-cost" id="atCost"></p><p class="at-free" id="atFree" hidden></p><button class="ac-go" type="button" id="atGo">Make my edit</button></div>`;
    document.body.appendChild(el);
    el.querySelector("[data-at-back]").addEventListener("click", () => { if (AT.view === "tpl" && !AT.direct && history.state && history.state.atTpl) { history.back(); return; } if ((AT.view === "tpl" && !AT.direct) || (AT.view === "auto" && !AT.direct)) { apStop(); AT.view = "pick"; renderAT(true); } else closeAT(); });   // 0.115.0: a template opened from Work goes back to Work
    el.querySelector("[data-at-bal]").addEventListener("click", () => window.vcAccount && vcAccount.openPlans());
    $("atGo").addEventListener("click", () => { const go = () => (AT.view === "made" ? madeGo(closeAT) : AT.view === "auto" ? apGo() : runAT()); if (window.ethPress) window.ethPress($("atGo"), go); else go(); });
    AT.el = el;
    return el;
  }
  // 0.111.0: an auto template project reopened from Work: its edit, and the chat to change it
  function openATMade(id) {
    const el = atPage();
    leave();
    const E = window.EthAutoTemplates;
    AT.tpl = E ? E.get(id) || E.LIST[0] : null; AT.fmt = "";
    if (!AT.tpl) return;
    AT.view = "made";
    el.hidden = false;
    document.documentElement.classList.add("ac-on");
    if (!history.state || !history.state.at) history.pushState({ at: 1 }, "");
    renderAT(true);
  }
  window.vcAutoTemplateMade = (id) => openATMade(id);
  document.addEventListener("eth-relinked", () => { if (AT.el && !AT.el.hidden) renderAT(true); if (AC.el && !AC.el.hidden) renderAutocut(); });
  function openAT(id) {
    const el = atPage();
    leave();
    // 0.110.0: the Work page opens one template's own page
    const one = id && typeof id === "object" ? id : id && window.EthAutoTemplates ? EthAutoTemplates.get(id) : null;
    AT.view = one ? "tpl" : "pick"; AT.tpl = one; if (one) { AT.cap = ""; AT.fmt = ""; } AT.direct = !!one;
    el.hidden = false;
    document.documentElement.classList.add("ac-on");
    if (!history.state || !history.state.at) history.pushState({ at: 1 }, "");
    renderAT(true);
  }
  /* 0.123.0 (admin: "auto template is now a feature where the ai picks the template for you"): Auto template is its own
     mode. The creator adds a video; Ethlenos listens, picks the template and makes the edit. There is no model to choose.
     Templates (openAT) is where people choose one themselves. */
  function openAuto() {
    const el = atPage();
    leave();
    AT.view = "auto"; AT.tpl = null; AT.direct = true;
    el.hidden = false;
    document.documentElement.classList.add("ac-on");
    if (!history.state || !history.state.at) history.pushState({ at: 1 }, "");
    renderAT(true);
  }
  function closeAT(fromPop) {
    if (!AT.el || AT.el.hidden) return;
    AT.el.hidden = true;
    document.documentElement.classList.remove("ac-on");
    Object.keys(AT_DEMO).forEach((k) => { const v = AT_DEMO[k].querySelector("video"); if (v) v.pause(); });   // the previews' video stops with the page
    if (fromPop !== true && history.state && history.state.at) history.go(history.state.atTpl ? -2 : -1);   // a template page opened from the list has its own entry too
  }
  window.addEventListener("popstate", () => {
    if (AT.el && !AT.el.hidden && !(history.state && history.state.at)) { closeAT(true); return; }
    // Back from a template opened from the list: the list again
    if (AT.el && !AT.el.hidden && AT.view === "tpl" && !AT.direct && !(history.state && history.state.atTpl)) { apStop(); AT.view = "pick"; renderAT(true); }
  });
  // the footage this template has, and each of its needs: ok, not met, waiting for the length, or a tip
  /* 0.125.0 the one free Auto template. Only the server knows whether this account still has it (eth_free_state), so
     the page asks, keeps the answer for this account, and says "free" only when the answer was yes. Until it is
     known the Token price shows, as always. The line under the price is there in every state of the page (empty
     most of the time), so the bar never changes height when the answer arrives. */
  const FREE = { key: "", val: null, at: 0, busy: false };
  const freeKey = () => { const a = acState(); return a.signedIn && !a.preview ? String(a.id || a.email || "") : ""; };
  const freeNow = () => (FREE.key && FREE.key === freeKey() ? FREE.val : null);
  const isFree = () => { const f = freeNow(); return !!(f && f.free); };
  function freeAsk(force) {
    const k = freeKey(), A = window.vcAccount;
    if (!k || !A || !A.freeState) { FREE.key = ""; FREE.val = null; return Promise.resolve(null); }
    if (!force && FREE.key === k && FREE.val && Date.now() - FREE.at < 60000) return Promise.resolve(FREE.val);
    if (FREE.key !== k) { FREE.key = k; FREE.val = null; }
    if (FREE.busy) return FREE.busy;
    const was = FREE.val ? FREE.val.free + "|" + FREE.val.why : "";
    FREE.busy = Promise.resolve(A.freeState()).then((r) => r, () => null).then((r) => {
      FREE.busy = false;
      if (freeKey() !== k) return null;
      // the server refused the free run when one was tried (the device or the network): the price shows from then on
      if (r && r.free && FREE.no && FREE.no.key === k) r = { free: false, why: FREE.no.why };
      FREE.val = r && typeof r === "object" ? r : { free: false, why: "offline" }; FREE.at = Date.now();
      // repaint only when the answer changed (the bar keeps its height: only its words change)
      if (FREE.val.free + "|" + FREE.val.why !== was && AT.el && !AT.el.hidden && AT.view !== "pick") renderAT();
      return FREE.val;
    });
    return FREE.busy;
  }
  // what one run costs, in words: free only when the server said so
  const atPrice = (t) => { const acc = acState(); if (t && t.ai === false) return "Free"; return acc.unlimited ? "Unlimited" : isFree() ? "Your first Auto template is free." : t.tokens + " Tokens"; };
  function atFreeLine() {
    const el = $("atFree"); if (!el) return;
    const a = acState(), live = !!(a.signedIn && !a.preview), f = freeNow();
    el.hidden = !live;   // the preview has no free template: no line, in every state
    const google = live && f && !f.free && f.why === "needs_google" && window.vcAccount && vcAccount.canGoogle && vcAccount.canGoogle();
    if (google) {
      if (!el.querySelector("button")) {
        el.innerHTML = '<button type="button" class="at-free-go">Sign in with Google to get your free template.</button>';
        el.firstChild.addEventListener("click", async () => { const r = await vcAccount.googleSignIn(); if (r && !r.ok) footSay($("atFoot"), r.message || "Google sign-in isn't available right now."); });
      }
    } else el.textContent = "";
  }
  function atNeeds(t) {
    const m = window.vcFlow.media().filter((x) => x.type !== "audio");
    return t.needs.map((n) => {
      if (n.tip) return { n: n, st: "tip" };
      if (!m.length) return { n: n, st: "todo" };
      if (n.wait && n.wait(m)) return { n: n, st: "todo" };
      return { n: n, st: n.check(m) ? "ok" : n.soft ? "soft" : "no" };
    });
  }
  function renderAT(fresh) {
    if (!AT.el) return;
    const body = $("atBody"), acc = window.vcAccount && vcAccount.state();
    AT.el.querySelector("[data-at-bal]").textContent = acc && acc.signedIn ? (acc.unlimited ? "Unlimited Tokens" : acc.tokens.toLocaleString() + " Tokens") : "Tokens";
    if (AT.view !== "pick") { freeAsk(); atFreeLine(); }
    if (AT.view === "pick") {
      $("atTitle").textContent = "Templates";
      $("atFoot").hidden = true;
      const L = window.EthAutoTemplates ? EthAutoTemplates.LANES.filter((l) => atList().some((t) => t.lane === l.id)) : [];
      /* 0.113.0 (admin: "no one's gonna go through a million templates"): a search box over every template, by its
         name, what it is, its kind and its maker; the kinds below it narrow the same list */
      const laneName = (t) => { const l = L.find((x) => x.id === t.lane); return l ? l.name : ""; };
      /* 0.114.0 (admin: "make the template search actually work"): forgiving. Each word may be the start of a word,
         a word without its spaces ("tierlist", "top10"), one typo off ("ranknig"), or one of the kind's search words. */
      const LW = (window.EthAutoTemplates && EthAutoTemplates.LANE_WORDS) || {};
      const toks = (x) => String(x || "").toLowerCase().replace(/[^\p{L}\p{N}@]+/gu, " ").split(" ").filter(Boolean);
      const near = (a, b) => {   // at most one edit (a swap counts as one)
        if (Math.abs(a.length - b.length) > 1) return false;
        let i = 0; while (i < a.length && a[i] === b[i]) i++;
        if (i === a.length && i === b.length) return true;
        return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
      };
      const hit = (t, q) => {
        const qs = toks(q); if (!qs.length) return true;
        const hay = toks([t.name, t.about, laneName(t), t.by ? "@" + t.by : "", (t.tags || []).join(" "), LW[t.lane] || ""].join(" "));
        const joined = hay.join("");
        return qs.every((w) => joined.indexOf(w) >= 0 || hay.some((h) => h.indexOf(w) === 0 ||
          (w.length >= 4 && (near(w, h) || near(w, h.slice(0, w.length)) || near(w, h.slice(0, w.length + 1))))));
      };

      const card = (t) => `<button type="button" class="at-card" data-tpl="${t.id}">${atMock(t)}<span class="at-card-tx"><b>${esc(t.name)}</b><em>${t.made && !t.official ? (t.by ? "@" + esc(t.by) + " · " : "") : ""}${t.ai === false ? "Free" : t.tokens + " Tokens"}</em></span></button>`;   // 0.147.0: name and price only; what it needs is on its page
      body.innerHTML = `<label class="at-search"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" data-at-q placeholder="Search templates" aria-label="Search templates" autocomplete="off" enterkeyhint="search" value="${esc(AT.q || "")}"></label>
        <div class="at-lanes" role="tablist" aria-label="Kinds">${[{ id: "all", name: "All" }].concat(L).map((l) => `<button type="button" role="tab" class="at-lane${AT.lane === l.id ? " on" : ""}" aria-selected="${AT.lane === l.id}" data-lane="${l.id}">${esc(l.name)}</button>`).join("")}</div>
        <div class="at-grid" data-at-grid></div>
        ${window.EthMake ? `<button type="button" class="mk-cta" data-at-make><b>Make your own<span class="eth-beta">Beta</span></b><span>Build one, suggest one, or remix one</span></button>` : ""}`;
      const grid = body.querySelector("[data-at-grid]");
      const paint = () => {
        const list = atList().filter((t) => (AT.lane === "all" || t.lane === AT.lane) && hit(t, AT.q));
        grid.innerHTML = list.length ? list.map(card).join("") : `<p class="at-none">No templates match “${esc(AT.q)}”.${window.EthMake ? ` <button type="button" class="at-none-go" data-at-suggest>Suggest it</button>` : ""}</p>`;
        grid.querySelectorAll("[data-tpl]").forEach((b) => b.addEventListener("click", () => { AT.tpl = EthAutoTemplates.get(b.dataset.tpl); AT.view = "tpl"; AT.direct = false; AT.cap = ""; AT.typed = ""; AT.typeOpen = false; AT.fmt = ""; try { history.pushState(Object.assign({}, history.state, { at: 1, atTpl: 1 }), ""); } catch (e) {} renderAT(true); }));   // the template page has its own entry: Back returns to the list
        const sg = grid.querySelector("[data-at-suggest]"); if (sg) sg.addEventListener("click", () => { closeAT(); setTimeout(() => EthMake.open("suggest"), 60); });
        atDemoFill(grid);
      };
      paint();
      const qi = body.querySelector("[data-at-q]");
      // published templates are fetched again as the page opens, and the list repaints when they arrive (the box keeps its words and focus)
      AT.repaint = paint;
      if (window.EthMake && EthMake.load && fresh) EthMake.load().catch(() => {});
      let qt = 0;
      qi.addEventListener("input", () => {
        AT.q = qi.value.trim(); paint();
        // nothing here: ask the server too, for published templates this device has not loaded
        clearTimeout(qt);
        if (AT.q.length >= 2 && !grid.querySelector("[data-tpl]") && window.OUTCLIP_ACCOUNTS && OUTCLIP_ACCOUNTS.data && OUTCLIP_ACCOUNTS.data.tplSearch) {
          const q = AT.q;
          qt = setTimeout(() => OUTCLIP_ACCOUNTS.data.tplSearch(q).then((rows) => { if (rows && rows.length && AT.q === q && window.EthAutoTemplates) { EthAutoTemplates.addMade(rows); paint(); } }).catch(() => {}), 300);
        }
      });
      const mkb = body.querySelector("[data-at-make]"); if (mkb) mkb.addEventListener("click", () => { closeAT(); setTimeout(() => EthMake.open(), 60); });
      body.querySelectorAll("[data-lane]").forEach((b) => b.addEventListener("click", () => { AT.lane = b.dataset.lane; renderAT(); }));
      atDemoFill(body);
      if (fresh) body.scrollTop = 0;
      return;
    }
    if (AT.view === "auto") { renderPick(fresh); return; }
    const t = AT.tpl;
    $("atTitle").textContent = t.name;
    if (AT.view === "made") {
      const st = window.vcFlow.state(), pid = curPid();
      const sig = [pid, st.clips, st.lost, Math.round(st.seconds), PCHAT(pid).length, thumbsOf(window.vcFlow.media()), AC.busy, isFree()].join("|");
      $("atFoot").hidden = false; $("atCost").hidden = true; $("atFree").hidden = true;
      $("atGo").disabled = false;
      $("atGo").textContent = st.lost || !st.clips ? "Add your video" : "Open my edit";
      if (!fresh && body.dataset.sig === sig) return;
      body.dataset.sig = sig;
      body.innerHTML = madeHTML(st, pid, "Ask for a change", (acc && acc.unlimited) ? "" : t.ai === false || isFree() ? "Free" : t.tokens + " Tokens") +
        `<button type="button" class="mv-link" data-at-fresh>Make another ${esc(t.name.toLowerCase())}</button>`;
      const h = body.querySelector("[data-mv-open]"); if (h) h.addEventListener("click", () => madeGo(closeAT));
      wireAsk(body, (x) => runAT(x));
      madePic(body, pid);
      body.querySelector("[data-at-fresh]").addEventListener("click", () => { if (window.vcProjects && vcProjects.fresh && !vcProjects.fresh("autotpl")) return; AT.view = "tpl"; AT.direct = true; AT.cap = ""; renderAT(true); });
      if (fresh) body.scrollTop = 0;
      return;
    }
    $("atCost").hidden = false;
    body.dataset.sig = "";
    const m = window.vcFlow.media().filter((x) => x.type !== "audio");
    const needs = atNeeds(t);
    const caps = window.EthAutoTemplates ? Object.keys(EthAutoTemplates.CAPS).slice(0, 7) : [];
    body.innerHTML = `${atMock(t, true)}
      <p class="at-about">${esc(t.about)}</p>
      <p class="ac-kicker">How it works</p>
      <ol class="at-steps">${t.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      <p class="ac-kicker">What it needs</p>
      <ul class="at-needs">${needs.map((x) => `<li class="is-${x.st}"><span class="at-need-ic">${x.st === "ok" ? ATI.check : x.st === "no" ? ATI.no : ATI.dot}</span><span>${esc(x.n.say)}</span></li>`).join("")}</ul>
      <p class="ac-kicker">Your footage</p>
      <div class="ac-clips" id="atClips">${m.map((x) => `<span class="ac-clip">${x.thumb ? `<img src="${x.thumb}" alt="">` : I.film}<span class="ac-dur">${x.duration ? fmt(x.duration) : ""}</span><button type="button" class="ac-x" data-rm="${x.id}" aria-label="Remove ${esc(x.name)}">${I.x}</button></span>`).join("")}<button type="button" class="ac-add${m.length ? "" : " is-empty"}" data-at-add><span class="ac-add-sq">${I.plus}</span><span>${m.length ? "Add" : t.input === "media" ? "Add photos or videos" : "Add your video"}</span></button></div>
      ${t.speech === false ? "" : `<p class="ac-kicker">Captions</p>
      <div class="at-lanes at-caps">${[["", "Let it choose"]].concat(caps.map((k) => [k, k.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase())])).map(([k, n]) => `<button type="button" class="at-lane${AT.cap === k ? " on" : ""}" data-cap="${k}" aria-pressed="${AT.cap === k}">${esc(n)}</button>`).join("")}</div>`}
      ${Array.isArray(t.formats) && t.formats.length > 1 ? `<p class="ac-kicker">Look</p>
      <div class="at-lanes at-caps">${[["", "New each time"]].concat(t.formats.map((f) => [f.id, f.name || f.id])).map(([k, n]) => `<button type="button" class="at-lane${(AT.fmt || "") === k ? " on" : ""}" data-fmt="${esc(k)}" aria-pressed="${(AT.fmt || "") === k}">${esc(n)}</button>`).join("")}</div>` : ""}
      ${t.labels ? `<div class="at-type${AT.typeOpen || t.labels.open ? " on" : ""}">${t.labels.open ? `<p class="ac-kicker">${esc(t.labels.say || "Your lines")}</p>` : `<button type="button" class="at-type-link" data-at-type aria-expanded="${!!AT.typeOpen}">${esc(t.labels.link || "No talking in your video? Type your " + (t.labels.what || "items"))}</button>`}
        <div class="at-type-box"><div class="at-type-in"><p class="at-type-note">${esc(t.labels.note || "This template follows what you say. If you don't talk, type each one on its own line and they are placed evenly.")}</p>
        <textarea data-at-typed rows="${Math.max(2, t.labels.max || 6)}" maxlength="${(t.labels.max || 6) * ((t.labels.maxLen || 18) + 1)}" placeholder="${esc(t.labels.placeholder || "One per line")}" aria-label="${esc(t.labels.say || "One per line")}">${esc(AT.typed || "")}</textarea></div></div></div>` : ""}`;
    atDemoFill(body);
    body.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { window.vcFlow.removeMedia(+b.dataset.rm); renderAT(); }));
    body.querySelectorAll("[data-cap]").forEach((b) => b.addEventListener("click", () => { AT.cap = b.dataset.cap; renderAT(); }));
    body.querySelectorAll("[data-fmt]").forEach((b) => b.addEventListener("click", () => { AT.fmt = b.dataset.fmt; renderAT(); }));
    // the chosen look stays in view after the page is drawn again (its row would start back at the left)
    const fOn = body.querySelector("[data-fmt].on");
    if (fOn && fOn.parentNode) fOn.parentNode.scrollLeft = Math.max(0, fOn.offsetLeft - fOn.parentNode.offsetLeft - 20);
    // 0.124.0: typed labels, for a template that takes them (opt.labels), when nobody talks in the video
    const tb = body.querySelector("[data-at-type]");
    if (tb) tb.addEventListener("click", () => { AT.typeOpen = !AT.typeOpen; tb.parentNode.classList.toggle("on", AT.typeOpen); tb.setAttribute("aria-expanded", AT.typeOpen); if (AT.typeOpen) body.querySelector("[data-at-typed]").focus(); });
    const ta = body.querySelector("[data-at-typed]");
    if (ta) ta.addEventListener("input", () => { AT.typed = ta.value; });
    body.querySelector("[data-at-add]").addEventListener("click", () => {
      const got = (f) => {
        if (!f || !f.length) return;
        // a new template starts a new project; the one that was open waits in Projects
        if (!m.length && window.vcProjects && vcProjects.fresh && !vcProjects.fresh("autotpl")) return;
        window.vcFlow.addFiles(f); renderAT(); setTimeout(renderAT, 900); setTimeout(renderAT, 2500);
      };
      if (window.EthAdd) EthAdd.open({ title: t.input === "media" ? "Add photos or videos" : "Add your video", onFiles: got });
    });
    if (fresh) body.scrollTop = 0;
    const ready = needs.every((x) => x.st === "ok" || x.st === "soft" || x.st === "tip");
    $("atFoot").hidden = false;
    // the free line stands alone (What it needs, above, says what is missing); a price is followed by what is still missing
    $("atCost").textContent = t.ai === false ? "Free" + (ready ? "" : m.length ? " · " + (needs.find((x) => x.st === "no" || x.st === "todo").n.say) : (t.input === "media" ? " · add your photos or video first" : " · add your video first")) : isFree() && !(acc && acc.unlimited) ? atPrice(t) : (acc && acc.unlimited ? "Unlimited" : t.tokens + " Tokens") + (ready ? "" : m.length ? " · " + (needs.find((x) => x.st === "no" || x.st === "todo").n.say) : " · add your video first");
    $("atGo").disabled = !ready || AC.busy;
  }
  /* ═══ 0.120.0 Let Ethlenos pick (next/autopick.js) ═══
     0.123.0: this is Auto template, its own mode (openAuto). The creator adds a video; Ethlenos cleans a copy of its sound,
     listens, looks at a few frames and asks the AI once, then makes the edit with the template it ranks first. Its other
     two stay listed on this page, to try one instead. No speech: it says so, and Templates is one tap away.
     The stage below the footage keeps one height in every state, so nothing jumps. */
  const AP = { state: "idle", step: "", res: null, sel: "", ctrl: null, key: "" };
  const AP_STEPS = [["clean", "Cleaning up a copy of the sound"], ["listen", "Listening to what you say"], ["look", "Looking at how it is filmed"], ["choose", "Choosing the template that fits"]];
  const AP_SPARK = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5c.5 3.9 2.6 6 6.5 6.5-3.9.5-6 2.6-6.5 6.5-.5-3.9-2.6-6-6.5-6.5 3.9-.5 6-2.6 6.5-6.5Z"/><path d="M18.5 15.5c.2 1.6 1 2.4 2.5 2.5-1.5.2-2.3 1-2.5 2.5-.2-1.5-1-2.3-2.5-2.5 1.5-.1 2.3-.9 2.5-2.5Z"/></svg>';
  // the templates it may suggest: the built-in ones and the plain talking video (made ones are chosen by hand)
  const apList = () => (window.EthAutoTemplates ? EthAutoTemplates.LIST.concat(EthAutoTemplates.BASES && EthAutoTemplates.BASES.talk ? [EthAutoTemplates.BASES.talk] : []) : []);
  const apGet = (id) => apList().find((t) => t.id === id) || null;
  function apStop() { if (AP.ctrl) AP.ctrl.abort(); AP.ctrl = null; if (AP.state === "picking") AP.state = "idle"; }
  function apStage() {
    if (AP.state === "choose") {
      const top = (AP.res && AP.res.top || []).map((x) => Object.assign({}, x, { t: apGet(x.id) })).filter((x) => x.t);
      return `<p class="ac-kicker">Ethlenos picked</p><p class="ap-note">It made your edit with the first one. To try another, tap it and make the edit again.</p>
        <div class="ap-picks" role="radiogroup" aria-label="Templates Ethlenos picked">${top.map((x) => `<button type="button" class="ap-pick${AP.sel === x.id ? " on" : ""}" role="radio" aria-checked="${AP.sel === x.id}" data-ap="${esc(x.id)}">
          <span class="ap-thumb">${atMock(x.t)}</span><span class="ap-tx"><b>${esc(x.t.name)}</b><span>${esc(x.why || x.t.about)}</span></span><span class="ap-tick">${ATI.check}</span></button>`).join("")}</div>
        <button type="button" class="ap-link" data-ap-all>Choose from all templates</button>`;
    }
    if (AP.state === "nospeech" || AP.state === "error") {
      return `<div class="ap-msg"><span class="ap-msg-ic">${AP_SPARK}</span><p>${AP.state === "nospeech" ? "We couldn't hear anyone talking in this video. Ethlenos picks a template from what is said, so add a video where someone talks, or choose a template yourself." : esc(AP.err || "That didn't work this time.") + " Nothing was charged. Try again, or choose a template yourself."}</p>
        <button type="button" class="ap-ghost" data-ap-all>Choose a template</button></div>`;
    }
    const at = AP_STEPS.findIndex((x) => x[0] === AP.step);
    return `<p class="ac-kicker">${AP.state === "picking" ? "Working on it" : "What happens"}</p><ol class="ap-steps">${AP_STEPS.map((x, i) => {
      const st = AP.state !== "picking" ? "" : i < at ? " done" : i === at ? " now" : "";
      return `<li class="ap-step${st}"><span class="ap-dot">${st === " done" ? ATI.check : ""}</span><span>${esc(x[1])}</span></li>`; }).join("")}
      <li class="ap-step ap-then"><span class="ap-dot"></span><span>Making your edit with the template it picked</span></li></ol>
      ${AP.state === "picking" ? `<button type="button" class="ap-link" data-ap-stop>Stop</button>` : ""}`;
  }
  function apFoot(m) {
    const acc = window.vcAccount && vcAccount.state(), sel = AP.state === "choose" ? apGet(AP.sel) : null;
    const one = m.filter((x) => x.type === "video").length === 1 && m.length === 1;
    $("atFoot").hidden = false; $("atCost").hidden = false;
    $("atCost").textContent = AP.state === "choose" ? (sel ? (acc && acc.unlimited ? "Unlimited" : isFree() ? "Free" : sel.tokens + " Tokens") + " · " + sel.name : "Choose one")
      : AP.state === "picking" ? "Nothing is charged while it chooses" : AP.state === "nospeech" ? "Choose a template yourself" : !m.length ? "Add your video first" : !one ? "Add one video" : isFree() ? "Your first Auto template is free." : "The Tokens depend on the template it picks";
    $("atGo").textContent = "Make my edit";
    $("atGo").disabled = AC.busy || AP.state === "picking" || AP.state === "nospeech" || (AP.state === "choose" ? !sel : !one);
  }
  function renderPick(fresh) {
    const body = $("atBody");
    $("atTitle").textContent = "Auto template";
    const m = window.vcFlow.media().filter((x) => x.type !== "audio");
    // a different video starts over
    const key = m.map((x) => x.id).join(",");
    if (key !== AP.key && AP.state !== "picking") { AP.key = key; AP.state = "idle"; AP.res = null; AP.sel = ""; }
    body.dataset.sig = "";
    // 0.148.0 (admin: mode names only): no paragraph about the mode; What happens below says it step by step
    body.innerHTML = `<p class="ac-kicker">Your video</p>
      <div class="ac-clips" id="atClips">${m.map((x) => `<span class="ac-clip">${x.thumb ? `<img src="${x.thumb}" alt="">` : I.film}<span class="ac-dur">${x.duration ? fmt(x.duration) : ""}</span><button type="button" class="ac-x" data-rm="${x.id}" aria-label="Remove ${esc(x.name)}"${AP.state === "picking" ? " disabled" : ""}>${I.x}</button></span>`).join("")}${m.length ? "" : `<button type="button" class="ac-add is-empty" data-at-add><span class="ac-add-sq">${I.plus}</span><span>Add your video</span></button>`}</div>
      <div class="ap-stage" data-state="${AP.state}" aria-live="polite">${apStage()}</div>`;
    atDemoFill(body);
    body.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { window.vcFlow.removeMedia(+b.dataset.rm); renderAT(); }));
    const add = body.querySelector("[data-at-add]");
    if (add) add.addEventListener("click", () => {
      const got = (f) => {
        if (!f || !f.length) return;
        if (window.vcProjects && vcProjects.fresh && !vcProjects.fresh("autotpl")) return;
        window.vcFlow.addFiles(f); renderAT(); setTimeout(renderAT, 900); setTimeout(renderAT, 2500);
      };
      if (window.EthAdd) EthAdd.open({ title: "Add your video", onFiles: got });
    });
    body.querySelectorAll("[data-ap]").forEach((b) => b.addEventListener("click", () => { AP.sel = b.dataset.ap; renderAT(); }));
    body.querySelectorAll("[data-ap-all]").forEach((b) => b.addEventListener("click", () => { AT.view = "pick"; renderAT(true); }));
    const st = body.querySelector("[data-ap-stop]"); if (st) st.addEventListener("click", () => { apStop(); renderAT(); });
    apFoot(m);
    if (fresh) body.scrollTop = 0;
  }
  // the red button: pick (sure: run it), or run the one the creator chose
  async function apGo() {
    if (AC.busy) return;
    if (AP.state === "choose") { const t = apGet(AP.sel); if (!t) return; AT.tpl = t; AT.cap = ""; AT.fmt = ""; return runAT("", "Chosen from Ethlenos's picks: " + t.name); }
    const m = window.vcFlow.media().filter((x) => x.type === "video");
    const src = m.length === 1 && window.vcFlow.source ? window.vcFlow.source(m[0].id) : null;
    if (!src || !window.EthAutoPick) return;
    AP.state = "picking"; AP.step = "clean"; AP.ctrl = new AbortController();
    const signal = AP.ctrl.signal;
    renderAT();
    try {
      const res = await EthAutoPick.pick(src, { list: apList(), signal, say: (step) => { if (signal.aborted) return; AP.step = step; if (AT.view === "auto") renderAT(); } });
      if (signal.aborted) return;
      AP.res = res; AP.ctrl = null;
      if (res.status === "nospeech") { AP.state = "nospeech"; renderAT(); return; }
      const first = res.top[0] && apGet(res.top[0].id);
      // 0.123.0: Ethlenos always makes the edit with its first pick; the other two stay listed here
      if (first) {
        AP.state = "choose"; AP.sel = first.id;   // coming back here shows what it chose
        AT.tpl = first; AT.cap = ""; AT.fmt = ""; renderAT();   // if the run can't start (signed out), its choice is left showing
        return runAT("", "Ethlenos picked " + first.name + ". " + (res.top[0].why || ""));
      }
      AP.state = "nospeech"; renderAT();
    } catch (e) {
      if (signal.aborted) return;
      AP.ctrl = null; AP.state = "error"; AP.err = String((e && e.message) || "").replace(/\.?$/, ".");
      renderAT();
    }
  }
  async function runAT(change, picked) {
    const t = AT.tpl;
    if (!t || AC.busy) return;
    change = typeof change === "string" ? change.trim() : "";
    if (AC.pending) { try { await AC.pending; } catch (e) {} AC.pending = null; }
    /* 0.125.0: who pays is the server's call. Signed in first; then the server is asked whether this account still has
       its free template. Yes: no Tokens check, the run is free. No: the usual Tokens check, with the reason and, when
       Google sign-in would unlock it, that way in. The server decides again when the run is made (the device and the
       network are only known then), so what the run really was (free, or how many Tokens) is read from its answer. */
    // 0.129.0 a template with no AI (t.ai false) costs nothing and needs no account
    const A = t.ai === false ? null : window.vcAccount;
    let free = null;
    if (A) {
      if (!A.state().signedIn) { const ok = await A.openSignIn("edit"); if (!ok) return; }
      const a0 = A.state();
      if (!a0.preview && !a0.unlimited && A.freeState) free = await freeAsk(true);
      if (!(free && free.free)) {
        const why = free && A.freeText ? A.freeText(free.why) : "";
        const ok = await A.ready({ reason: "edit", need: t.tokens, low: t.tokens, note: why, google: !!(free && free.why === "needs_google") });
        if (!ok) return;
      }
    }
    if (AC.busy) return;
    AC.busy = true; AC.ctrl = new AbortController();
    const signal = AC.ctrl.signal;
    F.chat = { id: Date.now(), title: "Auto template, " + t.name, tpl: t.id, at: Date.now(), items: [] };
    record("you", change || "Auto template: " + t.name);
    if (picked) record("agent", picked);   // 0.120.0: how Let Ethlenos pick chose it
    const pid = curPid();
    if (change) talk(pid, "you", change);
    closeAT(true); try { history.replaceState({ ethEditor: 1 }, ""); } catch (e) {}
    window.vcFlow.openEditor();
    const old = $("acLive"); if (old) old.remove();
    enterWatch(true);
    const head = WATCH.el && WATCH.el.querySelector(".aw-top b"); if (head) head.textContent = "Auto template";
    liveSay("Getting started", t.name);
    let failed = null, res = null, err = null, sent = false, run = null;
    const stopped = new Promise((r) => signal.addEventListener("abort", () => { if (window.vcFlow.aiCursorHide) window.vcFlow.aiCursorHide(); r(); }, { once: true }));
    const typed = t.labels && (AT.typeOpen || t.labels.open) ? String(AT.typed || "").split("\n").map((x) => {
      /* 0.136.0: a line over the limit is cut at the last space (it was cut mid-word) */
      const m = t.labels.maxLen || 18, l = x.trim().replace(/\s+/g, " ");
      if (l.length <= m) return l;
      const c = l.slice(0, m + 1), sp = c.lastIndexOf(" ");
      return (sp >= m * 0.5 ? c.slice(0, sp) : l.slice(0, m)).trim();
    }).filter(Boolean).slice(0, t.labels.max || 6) : [];
    const job = window.vcFlow.runTemplate({ tpl: t, prompt: change, opt: Object.assign({ capStyle: AT.cap || "" }, AT.fmt && !change ? { format: AT.fmt } : {}, typed.length ? { labels: typed } : {}), signal, live: true, expectFree: !!(free && free.free),
      onRun: (x) => { if (x && x.sent) sent = true; else if (x) run = x; },
      onProgress: (st) => { if (!signal.aborted) liveSay(st, t.name); } })
      .then((r) => { res = r; if (r && r.run) run = r.run; }).catch((e) => { err = e; failed = (e && e.message) || "Stopped."; if (e && e.run) run = e.run; });
    AC.pending = job;
    await Promise.race([job, stopped]);
    // what a run took, in words. A run the server answered is used, whatever happened after.
    const tookText = (x) => (!x ? "" : x.mode === "free" ? "Your free template was used." : (x.mode === "paid" || x.mode === "team") && x.cost ? "This edit used " + x.cost + " Tokens." : "");
    if (signal.aborted || failed) {
      AC.busy = false;
      FREE.at = 0;   // the answer may have changed: ask again next time
      if (head) setTimeout(() => { head.textContent = "Auto clip"; }, 500);
      const was = signal.aborted, base = was ? "Stopped" : String(failed).replace(/\.$/, "");
      // nothing sent, or the server refused before taking anything: nothing was charged. Answered: the run is used.
      // Sent but not answered yet (a stop in between, or the connection dropped): it can't be known here.
      const tail = run ? tookText(run) : (!sent || (err && err.notTaken)) ? "Nothing was charged." : was ? "The edit had already been sent, so it may still count." : "";
      /* told free, and the server said no when it saw the device and the network: nothing is taken. The reason and
         the price are said, the price shows on the page from now on, and the next tap is the person's own choice. */
      const notFree = !!(err && err.code === "not_free" && !was);
      if (notFree) FREE.no = { key: freeKey(), why: err.freeWhy || "used" };
      const short = err && err.code === "tokens" && !was;
      const whyFree = (short || notFree) && A && A.freeText ? A.freeText(err.freeWhy) : "";
      const text = notFree ? (whyFree ? whyFree + " " : "") + "This edit costs " + Math.max(t.tokens, +err.cost || 0) + " Tokens. Nothing was charged."
        : (short && whyFree ? whyFree : base + ".") + (tail ? " " + tail : "");
      record("agent", text);
      if (change) talk(pid, was ? "ai" : "err", text);
      liveDone(false, text.replace(/\.$/, ""));
      /* the free template was not given and there are not enough Tokens: the reason, then the usual way on (the
         top-up sheet, with Google sign-in when that is what is missing). Topped up: the edit is made. */
      if (short && A) {
        try { if (A.reload) await A.reload(); } catch (e) {}
        const need1 = Math.max(t.tokens, +err.cost || 0);
        const ok = await A.ready({ reason: "edit", need: need1, low: need1, note: whyFree, google: err.freeWhy === "needs_google" });
        if (ok && A.state().tokens >= need1) { const lb = $("acLive"); if (lb) lb.remove(); return runAT(change, picked); }
      }
      return;
    }
    AC.ctrl = new AbortController();
    const sk = $("acLive") && $("acLive").querySelector("[data-ac-stop]"); if (sk) { sk.textContent = "Skip"; sk.classList.remove("ac-live-stop"); }
    if (WATCH.el) { const ws = WATCH.el.querySelector("[data-aw-stop]"); ws.querySelector("span").textContent = "Skip to the end"; ws.classList.add("is-skip"); }
    await window.vcFlow.reveal((say, n, all) => { if (!AC.ctrl.signal.aborted) liveSay(say, n + " of " + all); }, { seconds: 10, signal: AC.ctrl.signal });
    /* what the run was: with real accounts the server's answer (free, or the Tokens it took before the AI was
       called); in the preview the Tokens come off the balance on this device now, as before */
    let spent = null, how = "";
    if (run) {
      spent = (run.mode === "paid" || run.mode === "team") && run.cost ? run.cost : null;
      how = run.mode === "free" ? "free" : spent ? spent + " Tokens" : "";
      // told it would be free, and the server decided otherwise: say why, beside what it used
      if (spent && free && free.free && run.freeWhy && A && A.freeText && A.freeText(run.freeWhy)) record("agent", A.freeText(run.freeWhy) + " This edit used " + spent + " Tokens.");
    } else if (A && A.begin && A.state().preview) {
      const b = await A.begin({ cost: t.tokens, template: t.id });
      if (b && b.ok) spent = ((await A.end(b.run, true)) || {}).spent || null;
      how = spent ? spent + " Tokens" : "";
    }
    FREE.at = 0; freeAsk(true);
    if (t.made && t.uid !== "draft") { const D = (window.OUTCLIP_ACCOUNTS || {}).data; if (D && D.tplUsed) D.tplUsed(t.uid); }   // 0.112.0: how often a made template is used
    const st = window.vcFlow.state();
    record("agent", "Edit ready: " + fmt(st.seconds) + (res && res.summary ? ", " + res.summary : "") + (how ? ", " + how : ""));
    if (change) talk(pid, "ai", "Done." + (res && res.summary ? " " + String(res.summary).replace(/\.?$/, ".") : "") + (how ? " " + (how === "free" ? "Free." : how + ".") : ""));
    AC.busy = false;
    liveDone(true, "Your edit is ready");
    if (how === "free") { const sub = $("acLiveSub"); if (sub) sub.textContent = "That was your free Auto template."; afterFree(); }
    if (head) setTimeout(() => { head.textContent = "Auto clip"; }, 500);
    window.vcFlow.play();
  }
  /* 0.150.0 the moment after the free run: once its video is exported (they have what they came for), Plans opens
     once for this account, on the plan that fits the goal they chose in onboarding (Creator unless they aim for
     five a week or more). Research: most paid conversions happen on the first day, right after the first result. */
  function afterFree() {
    const a = acState(), id = String(a.id || a.email || ""), K = "eth-free-plans-" + id;
    if (!id) return;
    try { if (localStorage.getItem(K)) return; } catch (e) { return; }
    const onExport = () => {
      document.removeEventListener("eth-exported", onExport);
      try { if (localStorage.getItem(K)) return; localStorage.setItem(K, String(Date.now())); } catch (e) { return; }
      let plan = "creator";
      try { const ob = JSON.parse(localStorage.getItem("vc-onboard") || "null"); if (ob && ob.setup && ob.setup.plan) plan = ob.setup.plan; } catch (e) {}
      const A = window.vcAccount, now = A && A.state ? A.state() : null;
      if (!A || !A.openPlans || !now || now.unlimited || (now.plan && now.plan !== "free")) return;
      setTimeout(() => { if (!document.querySelector(".acc-veil.open")) A.openPlans({ pick: plan, lead: "That was your free Auto template. A plan keeps the AI edits coming every month." }); }, 1200);
    };
    document.addEventListener("eth-exported", onExport);
  }
  window.vcAutoTemplates = (id) => openAT(id);   // Templates: choose one yourself
  window.vcAutoTemplate = () => openAuto();        // Auto template: Ethlenos picks
  document.addEventListener("eth-templates", () => { if (AT.el && !AT.el.hidden && AT.view === "pick" && AT.repaint) AT.repaint(); });

  /* ── entry: the landing's Start buttons open the flow ── */
  function start() {
    if (!window.vcFlow) return setTimeout(start, 50);
    build();
    window.vcBegin = () => show("start");
    // 0.104.0: Auto clip has its own entry; window.vcStartWith stays the editor's (it opened Auto clip from Manual edit)
    window.vcStartAuto = (files) => openAutocut(files);
    // the app's own back button leads home through the flow
    const back = $("backBtn");
    /* 0.108.1: leaving the editor lands on Work, where the project just edited is the first row. It used to
       reopen the New project chooser, as if nothing had been made, and the project had to be found again. */
    if (back) back.addEventListener("click", (e) => {
      const at = document.body.dataset.screen;
      if (at !== "editor" && at !== "modes") return;
      e.stopImmediatePropagation();
      if (at === "editor" && window.ethShell && window.ethShell.openTab) {
        window.ethBackTo = null;
        const land = () => { leave(); if (window.vcFlow) window.vcFlow.home(); window.ethShell.openTab("work"); };
        /* 0.189.0 (button audit): Work was put on top of the editor's history entry, so the phone's Back after this
           arrow landed on that entry and did nothing. The editor's entry is given back first; Work opens once that
           Back has landed (after the shell has followed it), so Back from Work goes where the editor was opened from. */
        if (history.state && history.state.ethEditor) {
          let done = false; const run = () => { if (done) return; done = true; land(); };
          window.addEventListener("popstate", () => setTimeout(run, 0), { once: true }); setTimeout(run, 600);
          try { history.back(); } catch (e) { run(); }
        } else land();
      }
      else show("start");
    }, true);
    if (/[?&]flow=(start|library|agent)/.test(location.search)) show(location.search.match(/flow=(\w+)/)[1] === "agent" ? (openAgent(null), "agent") : location.search.match(/flow=(\w+)/)[1]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
