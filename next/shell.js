/* ═══════════════════════════════════════════════════════════
   next/shell.js: the app around the editor (0.104.0, admin 2026-12-02)

   "Make the editing part and the app part completely different": the app has
   a bottom bar like Instagram and TikTok, with words under clean icons:
     Home   the home page
     Flicks a full-screen feed of shorts made with Ethlenos (swipe up)
     +      Create: the New project chooser (public.js ethNew)
     Work   your project, your Auto clip edits, and the project's History
     Me     account, Frame tokens, plans, settings
   The editor and the creation screens are full screen with no bar. On a
   computer the bar becomes a rail on the left (Instagram's web layout).
   Developer site only (next/ is never built into the public site).
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const svg = (body, w) => `<svg viewBox="0 0 24 24" width="${w || 26}" height="${w || 26}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  // clean line icons, one stroke weight, soft corners
  const IC = {
    home: svg('<path d="M4 10.4 12 4l8 6.4V19a1.6 1.6 0 0 1-1.6 1.6H14.6v-5.4H9.4v5.4H5.6A1.6 1.6 0 0 1 4 19z"/>'),
    // Flicks: a phone-shaped frame with a play mark and a second frame behind it (a feed you flick through)
    flicks: svg('<rect x="6.5" y="3" width="11" height="18" rx="3"/><path d="M10.6 9.4v5.2l4.2-2.6z" fill="currentColor" stroke="none"/><path d="M3.5 6.5v11M20.5 6.5v11"/>'),
    // Work: the timeline (the app's own editing mark)
    work: svg('<rect x="3.5" y="4.5" width="17" height="4" rx="1.3"/><rect x="3.5" y="10.5" width="10" height="4" rx="1.3"/><rect x="3.5" y="16.5" width="14" height="3" rx="1.2"/>'),
    me: svg('<circle cx="12" cy="8.6" r="3.9"/><path d="M4.6 20.2c1.2-3.6 4-5.4 7.4-5.4s6.2 1.8 7.4 5.4"/>'),
    plus: svg('<path d="M12 5.5v13M5.5 12h13"/>', 24),
    sound: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>', 22),
    mute: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>', 22),
    back: svg('<polyline points="15 18 9 12 15 6"/>', 22),
    chev: svg('<polyline points="9 6 15 12 9 18"/>', 18)
  };
  const TABS = [["home", "Home"], ["flicks", "Flicks"], ["new", "Create"], ["work", "Work"], ["me", "Me"]];
  let tab = "home";

  /* ── the bar ── */
  const bar = document.createElement("nav");
  bar.id = "ethTabs"; bar.className = "sh-tabs"; bar.setAttribute("aria-label", "Main");
  bar.innerHTML = TABS.map(([id, label]) => id === "new"
    ? `<button type="button" class="sh-tab sh-new" data-tab="new" aria-label="Create">${IC.plus}</button>`
    : `<button type="button" class="sh-tab" data-tab="${id}" aria-label="${label}">${IC[id]}<span>${label}</span></button>`).join("");
  document.body.appendChild(bar);
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    const go = () => (b.dataset.tab === "new" ? create() : openTab(b.dataset.tab));
    if (window.ethPress) window.ethPress(b, go); else go();
  });
  function create() { if (window.ethNew) window.ethNew(); }

  /* ── the pages ── */
  const pages = {};
  function page(id) {
    if (pages[id]) return pages[id];
    const p = document.createElement("section");
    p.className = "sh-page sh-" + id; p.id = "sh-" + id; p.hidden = true;
    document.body.appendChild(p);
    pages[id] = p;
    return p;
  }
  function openTab(id) {
    tab = id;
    Object.keys(pages).forEach((k) => { pages[k].hidden = k !== id; });
    document.documentElement.classList.toggle("sh-page-on", id !== "home");
    if (id === "flicks") renderFlicks(); else pauseFlicks();
    if (id === "work") renderWork();
    if (id === "me") renderMe();
    if (id === "home") { const h = $("screen-home"); if (h) h.scrollTop = h.scrollTop; }
    paintBar();
  }
  function paintBar() {
    bar.querySelectorAll("[data-tab]").forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle("on", on); if (b.dataset.tab !== "new") b.setAttribute("aria-current", on ? "page" : "false"); });
  }
  // the bar shows on the app's pages, never in the editor or while creating
  function visible() {
    const d = document.body.dataset, h = document.documentElement.classList;
    const app = (d.screen === "home" || !d.screen) && !d.flow && !h.contains("pub-new-on") && !h.contains("ac-on") && !$("tplPage");
    const waiting = pages.flicks && !pages.flicks.hidden && pages.flicks.classList.contains("is-waiting");
    bar.hidden = !app || waiting;
    document.documentElement.classList.toggle("sh-bar-on", !bar.hidden);
    if (!app && tab !== "home" && !waiting) { Object.keys(pages).forEach((k) => { if (k !== "flicks" || !pages.flicks.classList.contains("is-waiting")) pages[k].hidden = true; }); tab = "home"; document.documentElement.classList.remove("sh-page-on"); pauseFlicks(); paintBar(); }
  }
  new MutationObserver(visible).observe(document.body, { attributes: true, attributeFilter: ["data-screen", "data-flow"], childList: true });
  new MutationObserver(visible).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  visible(); paintBar();

  /* ── Flicks: shorts made with Ethlenos, one per screen, swipe up ── */
  const FLICKS = [
    ["next/templates/golden-hour.mp4", "Golden hour", "Template"],
    ["site/story/short.mp4", "The story was always there", "Auto clip"],
    ["site/wall/surf.mp4", "First wave of the summer", "Auto clip"], ["site/wall/dance.mp4", "Rooftop practice", "Template"],
    ["site/wall/skate.mp4", "He finally landed it", "Auto clip"], ["site/wall/cook.mp4", "Dinner in 10 minutes", "Auto clip"],
    ["site/wall/hike.mp4", "Above the clouds", "Template"], ["site/wall/puppy.mp4", "Day one with Mochi", "Auto clip"],
    ["site/wall/guitar.mp4", "Wrote this last night", "Manual edit"], ["site/wall/latte.mp4", "My first latte art", "Auto clip"],
    ["site/wall/bike.mp4", "City loop", "Template"], ["site/wall/fest.mp4", "Festival weekend", "Auto clip"],
    ["site/wall/paint.mp4", "Painting the wall", "Manual edit"], ["site/wall/picnic.mp4", "Sunday picnic", "Template"],
    ["site/wall/hoop.mp4", "Game winner", "Auto clip"], ["site/wall/laugh.mp4", "Could not stop laughing", "Auto clip"],
    ["site/wall/cupcake.mp4", "First time baking these", "Template"]
  ];
  let muted = true, flickIO = null;
  function renderFlicks(opts) {
    const p = page("flicks");
    p.hidden = false;
    p.classList.toggle("is-waiting", !!(opts && opts.waiting));
    if (!p.dataset.built) {
      p.dataset.built = "1";
      p.innerHTML = `<div class="fl-top"><button type="button" class="fl-back" data-fl-back aria-label="Back to your edit">${IC.back}<span class="fl-live"></span></button><span class="fl-title">Flicks</span></div>
        <div class="fl-feed" role="feed" aria-label="Flicks">${FLICKS.map(([src, title, how], i) => `
          <article class="fl-item" data-i="${i}" aria-label="${esc(title)}">
            <video data-src="${src}" muted loop playsinline preload="none"></video>
            <div class="fl-info"><b>${esc(title)}</b><span>Made with Ethlenos · ${esc(how)}</span></div>
            <div class="fl-side"><button type="button" class="fl-btn" data-fl-sound aria-label="Sound">${IC.mute}</button>
              <button type="button" class="fl-btn fl-make" data-fl-make aria-label="Make one like this">${IC.plus}<span>Make</span></button></div>
          </article>`).join("")}</div>`;
      p.querySelector("[data-fl-back]").addEventListener("click", closeWaiting);
      p.querySelectorAll("[data-fl-sound]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); muted = !muted; p.querySelectorAll("video").forEach((v) => { v.muted = muted; }); p.querySelectorAll("[data-fl-sound]").forEach((x) => { x.innerHTML = muted ? IC.mute : IC.sound; }); }));
      p.querySelectorAll("[data-fl-make]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); if (p.classList.contains("is-waiting")) closeWaiting(); else create(); }));
      p.querySelectorAll(".fl-item").forEach((it) => it.addEventListener("click", () => { const v = it.querySelector("video"); if (v.paused) v.play().catch(() => {}); else v.pause(); }));
      // only the flick on screen plays; the ones next to it are ready; the rest hold no video at all (phone memory)
      flickIO = new IntersectionObserver((es) => es.forEach((e) => {
        const it = e.target, i = +it.dataset.i, v = it.querySelector("video");
        if (e.isIntersecting && e.intersectionRatio > 0.6) {
          p.querySelectorAll(".fl-item").forEach((o) => { const j = +o.dataset.i, ov = o.querySelector("video"); if (Math.abs(j - i) <= 1) { if (!ov.getAttribute("src")) ov.src = ov.dataset.src; } else if (ov.getAttribute("src")) { ov.pause(); ov.removeAttribute("src"); ov.load(); } });
          v.muted = muted; v.play().catch(() => {});
        } else v.pause();
      }), { threshold: [0, 0.6, 1] });
      p.querySelectorAll(".fl-item").forEach((it) => flickIO.observe(it));
    } else {
      const cur = [...p.querySelectorAll(".fl-item")].find((it) => { const r = it.getBoundingClientRect(); return r.top > -r.height / 2 && r.top < r.height / 2; });
      if (cur) cur.querySelector("video").play().catch(() => {});
    }
    paintWaiting();
  }
  function pauseFlicks() { if (pages.flicks) pages.flicks.querySelectorAll("video").forEach((v) => v.pause()); }
  // while an Auto clip edit runs, Flicks shows its progress at the top; Back returns to the edit
  function paintWaiting() {
    const p = pages.flicks;
    if (!p) return;
    const w = p.classList.contains("is-waiting");
    p.querySelector("[data-fl-back]").hidden = !w;
    p.querySelector(".fl-live").textContent = window.ethLiveStep ? "Your edit: " + window.ethLiveStep : "Back to your edit";
  }
  document.addEventListener("eth-live", (e) => { if (!pages.flicks || pages.flicks.hidden) return; const d = e.detail || {}; const el = pages.flicks.querySelector(".fl-live"); if (el) el.textContent = d.done ? d.step + ". Tap to see it" : "Your edit: " + d.step; });
  function closeWaiting() {
    const p = pages.flicks;
    if (!p) return;
    pauseFlicks();
    p.hidden = true; p.classList.remove("is-waiting");
    tab = "home"; document.documentElement.classList.remove("sh-page-on"); paintBar(); visible();
  }

  /* ── Work: what you are making ── */
  function renderWork() {
    const p = page("work");
    p.hidden = false;
    const st = window.vcFlow ? window.vcFlow.state() : { clips: 0, seconds: 0 };
    const name = ($("projectName") && $("projectName").value) || "Untitled";
    let chats = [];
    try { chats = JSON.parse(localStorage.getItem("vc-flow-chats")) || []; } catch (e) {}
    const when = (t) => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString([], { month: "short", day: "numeric" }); };
    const secs = (s) => (s >= 60 ? Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0") : Math.round(s) + " s");
    p.innerHTML = `<header class="sh-head"><h1>Work</h1></header>
      <div class="sh-body">
        <p class="sh-kicker">Your project</p>
        ${st.clips ? `<button type="button" class="sh-card" data-w-open><span class="sh-card-ic">${IC.work}</span><span class="sh-card-tx"><b>${esc(name)}</b><span>${st.clips} clip${st.clips === 1 ? "" : "s"}, ${secs(st.seconds)}</span></span>${IC.chev}</button>
          <button type="button" class="sh-row" data-w-hist><span>Version history</span>${IC.chev}</button>`
        : `<div class="sh-empty"><p>Nothing in progress.</p><button type="button" class="sh-btn" data-w-new>Create a video</button></div>`}
        <p class="sh-kicker sh-mt">Auto clip edits</p>
        ${chats.length ? `<ul class="sh-list">${chats.slice(0, 20).map((c) => `<li class="sh-li"><span>${esc(c.title || "Auto clip")}</span><span class="sh-when">${when(c.at)}</span></li>`).join("")}</ul>`
          : `<p class="sh-note">Your Auto clip edits will be listed here.</p>`}
      </div>`;
    const op = p.querySelector("[data-w-open]"); if (op) op.addEventListener("click", () => window.vcFlow.openEditor());
    const hi = p.querySelector("[data-w-hist]"); if (hi) hi.addEventListener("click", () => { window.vcFlow.openEditor(); setTimeout(() => { const b = $("historyBtn"); if (b) b.click(); }, 350); });
    const nw = p.querySelector("[data-w-new]"); if (nw) nw.addEventListener("click", create);
  }

  /* ── Me: the account, like iOS Settings ── */
  function renderMe() {
    const p = page("me");
    p.hidden = false;
    const acc = window.vcAccount && vcAccount.state ? vcAccount.state() : null;
    const on = !!(acc && acc.signedIn);
    p.innerHTML = `<header class="sh-head"><h1>Me</h1></header>
      <div class="sh-body">
        <div class="sh-me-card"><span class="sh-avatar">${IC.me}</span><span><b>${on ? esc(acc.email || "Your account") : "Not signed in"}</b><span>${on ? (acc.plan && acc.plan !== "free" ? esc(acc.plan[0].toUpperCase() + acc.plan.slice(1)) + " plan" : "Free plan") : "Sign in to keep your Frame tokens"}</span></span></div>
        ${on ? "" : `<button type="button" class="sh-btn sh-wide" data-me-in>Sign in</button>`}
        <div class="sh-group">
          <div class="sh-row sh-static"><span>Frame tokens</span><b>${on ? acc.tokens.toLocaleString() : 0}</b></div>
          <button type="button" class="sh-row" data-me-plans><span>Plans and top-ups</span>${IC.chev}</button>
          ${on ? `<button type="button" class="sh-row" data-me-acc><span>Account and token history</span>${IC.chev}</button>` : ""}
        </div>
        <div class="sh-group">
          <button type="button" class="sh-row" data-me-settings><span>Settings</span>${IC.chev}</button>
          <button type="button" class="sh-row" data-me-theme><span>Dark mode</span><span class="sh-val">${document.body.classList.contains("dark") ? "On" : "Off"}</span></button>
        </div>
      </div>`;
    const q = (s, f) => { const b = p.querySelector(s); if (b) b.addEventListener("click", f); };
    q("[data-me-in]", () => window.vcAccount && vcAccount.openAccount());
    q("[data-me-acc]", () => window.vcAccount && vcAccount.openAccount());
    q("[data-me-plans]", () => window.vcAccount && vcAccount.openPlans());
    q("[data-me-settings]", () => { const b = $("settingsBtn"); if (b) b.click(); });
    q("[data-me-theme]", () => { const t = document.querySelector("[data-theme-toggle]"); if (t) t.click(); setTimeout(renderMe, 60); });
  }
  if (window.vcAccount && vcAccount.onChange) vcAccount.onChange(() => { if (tab === "me") renderMe(); });

  window.ethShell = {
    openTab: openTab,
    // from the Auto clip live bar: Flicks over the editor, with the edit's progress and a way back
    openFlicks: (o) => { renderFlicks(o); },
    closeFlicks: closeWaiting
  };
})();
