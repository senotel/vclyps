/* ═══════════════════════════════════════════════════════════
   next/shell.js: the app around the editor (0.104.0, 0.105.0; admin 2026-12-02)

   The app has a bottom bar like Instagram and TikTok (a rail on the left on a computer):
     Home   the home page
     Flicks shorts made with Ethlenos, one per screen. Each one shows the account that made
            it (ours sit under the official @ethlenos account) with like, comment, save and
            share. Swipe left on a flick for the creator's profile.
     +      Create: the New project chooser (public.js ethNew)
     Work   a greeting for the time of day, your project, templates to try, your Auto clip
            edits, and one big Create button
     Me     your profile: picture, name, @username, bio, Tokens, and your Videos and
            Templates (two icons). The gear in the corner holds account and settings.
   Back goes to where you were: leaving Me for Settings or the editor comes back to Me.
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
    flicks: svg('<rect x="6.5" y="3" width="11" height="18" rx="3"/><path d="M10.6 9.4v5.2l4.2-2.6z" fill="currentColor" stroke="none"/><path d="M3.5 6.5v11M20.5 6.5v11"/>'),
    results: svg('<path d="M4 19.5h16"/><path d="M5.5 15.5l4-4.6 3.4 2.9 5.6-7"/>'),
    work: svg('<rect x="3.5" y="4.5" width="17" height="4" rx="1.3"/><rect x="3.5" y="10.5" width="10" height="4" rx="1.3"/><rect x="3.5" y="16.5" width="14" height="3" rx="1.2"/>'),
    phone: svg('<rect x="7" y="2.8" width="10" height="18.4" rx="2.4"/><path d="M11 17.6h2"/>'),
    me: svg('<circle cx="12" cy="8.6" r="3.9"/><path d="M4.6 20.2c1.2-3.6 4-5.4 7.4-5.4s6.2 1.8 7.4 5.4"/>'),
    plus: svg('<path d="M12 5.5v13M5.5 12h13"/>', 24),
    sound: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>', 22),
    mute: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>', 22),
    back: svg('<polyline points="15 18 9 12 15 6"/>', 22),
    chev: svg('<polyline points="9 6 15 12 9 18"/>', 18),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>', 24),
    heart: svg('<path d="M12 20.3s-7.6-4.6-7.6-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.6 2.7c0 5.6-7.6 10.2-7.6 10.2z"/>', 28),
    playBig: '<svg viewBox="0 0 24 24" width="64" height="64" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z" fill="currentColor"/></svg>',
    comment: svg('<path d="M20 11.6c0 4.2-3.6 7.4-8 7.4-1.2 0-2.3-.2-3.3-.6L4 20l1.4-3.8A7 7 0 0 1 4 11.6C4 7.4 7.6 4.2 12 4.2s8 3.2 8 7.4z"/>', 28),
    save: svg('<path d="M6.5 4h11a1 1 0 0 1 1 1v15.2l-6.5-4.4-6.5 4.4V5a1 1 0 0 1 1-1z"/>', 28),
    share: svg('<path d="M14 5l6.5 6.2L14 17.4v-3.8c-4.6 0-7.6 1.4-10 4.8.8-5 3.6-9 10-9.8z"/>', 28),
    // the two profile tabs: a play frame (Videos) and stacked frames (Templates)
    vids: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M10.4 9.3v5.4l4.4-2.7z" fill="currentColor" stroke="none"/>', 24),
    grid: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4"/>', 22),
    repost: svg('<path d="M7 7.5h9.5a3 3 0 0 1 3 3v1.5"/><path d="M9.5 4.5 6.5 7.5l3 3"/><path d="M17 16.5H7.5a3 3 0 0 1-3-3V12"/><path d="M14.5 19.5l3-3-3-3"/>', 22),
    link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', 22),
    tpls: svg('<rect x="3.5" y="7.5" width="13" height="13" rx="2.6"/><path d="M7.5 4.5h10a3 3 0 0 1 3 3v10"/>', 24),
    check: '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 .9l1.8 1.3 2.2-.1.7 2.1 1.8 1.3-.7 2.1.7 2.1-1.8 1.3-.7 2.1-2.2-.1L8 15.1l-1.8-1.3-2.2.1-.7-2.1L1.5 10.5l.7-2.1-.7-2.1 1.8-1.3.7-2.1 2.2.1z" fill="#dc143c"/><path d="M5.3 8.1l1.8 1.8 3.6-3.7" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    send: svg('<path d="M4 12h15M13 6l6 6-6 6"/>', 22),
    cloudOff: svg('<path d="M7 18h10.5a3.5 3.5 0 0 0 .6-6.95A6 6 0 0 0 7.2 9.3 4.5 4.5 0 0 0 7 18z"/><path d="M4 4l16 16"/>', 24),
    bell: svg('<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>', 24),
    x: svg('<path d="M6 6l12 12M18 6 6 18"/>', 22),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', 24)
  };
  const TABS = [["home", "Home"], ["flicks", "Flicks"], ["new", "Edit"], ["work", "Work"], ["me", "Me"]];
  const DATA = () => (window.OUTCLIP_ACCOUNTS && window.OUTCLIP_ACCOUNTS.data) || null;
  const accState = () => (window.vcAccount && vcAccount.state ? vcAccount.state() : { signedIn: false });
  const tokensText = (a) => (a.unlimited ? "Unlimited" : (a.tokens || 0).toLocaleString());   // 0.105.14: the word, not ∞ (admin)
  const count = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K" : String(n || 0));
  let tab = "home";

  /* ── the bar ── */
  document.documentElement.classList.add("sh-app");   // 0.143.0: stays while a screen (Create, the editor) hides the bar
  const bar = document.createElement("nav");
  bar.id = "ethTabs"; bar.className = "sh-tabs"; bar.setAttribute("aria-label", "Main");
  bar.innerHTML = TABS.map(([id, label]) => id === "new"
    ? `<button type="button" class="sh-tab sh-new" data-tab="new" aria-label="Create">${IC.plus}<span>Create</span></button>`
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
  /* 0.115.0 (admin: "when you go to a page and you click the back button, it should take you back to the page where
     you were before"): every tab you go to is a step in the history, so Back (the phone's, the browser's, or a Back
     button in the app) goes to the page you were on before, never out of the app. */
  function openTab(id, fromPop) {
    /* 0.189.0 (admin: "why do buttons not work, like the make your first video button"): "new" is not a page but the
       Create action. Opening it as a tab hid every page and showed nothing; anything that asks for it now gets
       New project, the same as the bar's Create. */
    if (id === "new") { create(); return; }
    const prev = tab;
    if (fromPop !== true && id !== prev) { try { history.pushState({ tab: id }, ""); } catch (e) {} }
    if (fromPop !== true) flFrom = null;
    tab = id; resume = null;   // a tab the person picks wins over the one remembered
    closeProfile(true);
    if (pages.search && !pages.search.hidden) closeSearch(true);
    Object.keys(pages).forEach((k) => { if (k !== "profile" && k !== "search") pages[k].hidden = k !== id; });
    document.documentElement.classList.toggle("sh-page-on", id !== "home");
    document.documentElement.classList.toggle("sh-work-on", id === "work");
    if (id === "flicks") renderFlicks(); else pauseFlicks();
    if (id === "work") renderWork();
    if (id === "me") renderMe();
    paintBar();
  }
  function paintBar() {
    bar.querySelectorAll("[data-tab]").forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle("on", on); if (b.dataset.tab !== "new") b.setAttribute("aria-current", on ? "page" : "false"); });
  }
  /* The bar shows on the app's pages, never in the editor or while creating. 0.105.0 (admin: "when clicking out
     of anything it should go to the page before they entered the page not the home page"): when something opens
     over a tab (Settings, the editor, Create, a template), the tab is remembered and comes back when it closes. */
  let resume = null;
  function visible() {
    const d = document.body.dataset, h = document.documentElement.classList;
    const app = (d.screen === "home" || !d.screen) && !d.flow && !h.contains("pub-new-on") && !h.contains("ac-on") && !$("tplPage");
    const waiting = pages.flicks && !pages.flicks.hidden && pages.flicks.classList.contains("is-waiting");
    bar.hidden = !app || waiting;
    h.toggle("sh-bar-on", !bar.hidden);
    if (!app && !waiting && tab !== "home") {
      if (!resume) resume = tab;
      Object.keys(pages).forEach((k) => { pages[k].hidden = true; });
      h.toggle("sh-page-on", false); h.toggle("sh-work-on", false); pauseFlicks();   // toggle, not remove: remove always touches the class and would wake the observer again (a loop)
    } else if (app && resume) {
      const back = resume; resume = null;
      openTab(back);
    }
  }
  new MutationObserver(visible).observe(document.body, { attributes: true, attributeFilter: ["data-screen", "data-flow"], childList: true });
  new MutationObserver(visible).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  visible(); paintBar();
  try { if (!history.state || !history.state.tab) history.replaceState(Object.assign({}, history.state || {}, { tab: tab }), ""); } catch (e) {}
  const OVER = ["at", "ac", "mk", "adm", "pubNew", "ethEditor", "fol"];
  /* A sheet gets its own history entry: the phone's Back closes the sheet (and only the sheet). Call it as the sheet
     opens, with the sheet's own close; it returns what the sheet's close must call (true = Back already closed it). */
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
  function backCloses(sh, close) {
    if (!(history.state && history.state.sheet)) histOverlay().open("sheet");   // a sheet that replaces another keeps its entry
    const onPop = () => { if (!(history.state && history.state.sheet) && sh.isConnected) { window.removeEventListener("popstate", onPop); close(true); } };
    window.addEventListener("popstate", onPop);
    return (fromPop) => { window.removeEventListener("popstate", onPop); if (fromPop !== true) histOverlay().close("sheet"); };
  }
  window.addEventListener("popstate", () => {
    setTimeout(() => {   // after the pages that keep their own place in the history have closed themselves
      const st = history.state || {};
      if (OVER.some((k) => st[k])) return;
      if (pages.profile && !pages.profile.hidden && !st.prof) closeProfile(true, true);
      if (pages.search && !pages.search.hidden && !st.srch && !st.prof) closeSearch(true);
      const want = st.tab || "home";
      if (want !== tab || (pages[want] && pages[want].hidden && document.documentElement.classList.contains("sh-bar-on"))) openTab(want, true);
      else paintWaiting && pages.flicks && paintWaiting();
    }, 0);
  });

  /* ── accounts: ours is the official @ethlenos; the signed-in person's comes from their profile ── */
  const OFFICIAL = { id: "ethlenos", handle: "ethlenos", name: "Ethlenos", bio: "The official account. Every video here was made in Ethlenos.", official: true };

  /* ── Flicks: shorts made with Ethlenos, one per screen, swipe up ── */
  const FLICKS = [
    ["story-short", "site/story/short.mp4", "The story was always there", "Auto clip"],
    ["surf", "site/wall/surf.mp4", "First wave of the summer", "Auto clip"], ["dance", "site/wall/dance.mp4", "Rooftop practice", "Manual edit"],
    ["skate", "site/wall/skate.mp4", "He finally landed it", "Auto clip"], ["cook", "site/wall/cook.mp4", "Dinner in 10 minutes", "Auto clip"],
    ["hike", "site/wall/hike.mp4", "Above the clouds", "Manual edit"], ["puppy", "site/wall/puppy.mp4", "Day one with Mochi", "Auto clip"],
    ["guitar", "site/wall/guitar.mp4", "Wrote this last night", "Manual edit"], ["latte", "site/wall/latte.mp4", "My first latte art", "Auto clip"],
    ["bike", "site/wall/bike.mp4", "City loop", "Manual edit"], ["fest", "site/wall/fest.mp4", "Festival weekend", "Auto clip"],
    ["paint", "site/wall/paint.mp4", "Painting the wall", "Manual edit"], ["picnic", "site/wall/picnic.mp4", "Sunday picnic", "Manual edit"],
    ["hoop", "site/wall/hoop.mp4", "Game winner", "Auto clip"], ["laugh", "site/wall/laugh.mp4", "Could not stop laughing", "Auto clip"],
    ["cupcake", "site/wall/cupcake.mp4", "First time baking these", "Manual edit"]
  ].map(([id, src, title, how]) => ({ id, src, title, how, by: OFFICIAL }));
  const stats = {};   // flick id -> { likes, comments, liked, saved } from the server
  let muted = true, flickIO = null;
  /* 0.105.14: a profile picture when they have one (only https addresses; a broken one falls back to the letter) */
  const avatar = (who, cls) => {
    const letter = esc(((who.name || who.handle || "?")[0] || "?").toUpperCase());
    const pic = !who.official && typeof who.avatar === "string" && /^https:\/\//.test(who.avatar) ? who.avatar : "";
    return `<span class="sh-av ${cls || ""}${who.official ? " is-official" : ""}${pic ? " has-pic" : ""}" data-l="${letter}" aria-hidden="true">${who.official ? '<img src="brand/favicon.svg" alt="" onerror="this.remove()">' : pic ? `<img class="sh-av-pic" src="${esc(pic)}" alt="" loading="lazy" onerror="var p=this.parentNode;p.classList.remove('has-pic');p.textContent=p.dataset.l">` : letter}</span>`;
  };
  function renderFlicks(opts) {
    const p = page("flicks");
    p.hidden = false;
    p.classList.toggle("is-waiting", !!(opts && opts.waiting));
    if (!p.dataset.built) {
      p.dataset.built = "1";
      p.innerHTML = `<div class="fl-top"><button type="button" class="fl-back" data-fl-back aria-label="Back to your edit">${IC.back}<span class="fl-live"></span></button>
        <div class="fl-feeds" role="tablist" aria-label="Feed"><button type="button" role="tab" aria-selected="false" data-fl-feed="following">Following</button><button type="button" role="tab" class="on" aria-selected="true" data-fl-feed="foryou">For You</button></div>
        <button type="button" class="fl-search" data-fl-search aria-label="Search">${IC.search}</button></div>
        <div class="fl-empty" hidden></div>
        <div class="fl-feed" role="feed" aria-label="Flicks">${FLICKS.map((f, i) => `
          <article class="fl-item" data-i="${i}" data-id="${f.id}" aria-label="${esc(f.title)} by ${esc(f.by.name)}">
            <video data-src="${f.src}" muted loop playsinline preload="none"></video>
            <span class="fl-paused" aria-hidden="true">${IC.playBig}</span>
            <span class="fl-hint" aria-hidden="true">${IC.mute}<span>Tap the speaker for sound</span></span>
            <div class="fl-prog" aria-hidden="true"><i></i></div>
            <div class="fl-info">
              <button type="button" class="fl-by" data-fl-prof><b>${esc(f.by.name)}</b>${f.by.official ? IC.check : ""}</button>
              <span class="fl-t">${esc(f.title)}</span>
              <button type="button" class="fl-how" data-fl-make="${f.how === "Manual edit" ? "manual" : "auto"}"><span class="fl-how-k">${esc(f.how)}</span><span class="fl-how-go">Make one like this</span></button>
              <span class="fl-rp" hidden>${IC.repost}<span></span></span>
            </div>
            <div class="fl-side">
              <div class="fl-face-w"><button type="button" class="fl-face" data-fl-prof aria-label="${esc(f.by.name)}'s profile">${avatar(f.by, "sh-av-sm")}</button><button type="button" class="fl-plus" data-fl-follow data-who="${esc(f.by.id || "")}" aria-label="Follow ${esc(f.by.name)}">${IC.plus}</button></div>
              <button type="button" class="fl-act" data-fl-like aria-pressed="false" aria-label="Like">${IC.heart}<span data-n="likes">0</span></button>
              <button type="button" class="fl-act" data-fl-com aria-label="Comments">${IC.comment}<span data-n="comments">0</span></button>
              <button type="button" class="fl-act fl-act-ic" data-fl-save aria-pressed="false" aria-label="Save">${IC.save}</button>
              <button type="button" class="fl-act fl-act-ic" data-fl-share aria-label="Share">${IC.share}</button>
              <button type="button" class="fl-act fl-snd" data-fl-sound aria-label="Sound">${IC.mute}</button>
            </div>
          </article>`).join("")}</div>
        <div class="fl-toast" role="status" aria-live="polite"></div>`;
      p.querySelectorAll("[data-fl-feed]").forEach((b) => b.addEventListener("click", () => setFeed(b.dataset.flFeed)));
      /* 0.142.0 (admin: "work stands out more than just watching"): every flick says how it was made and starts
         the same kind of edit in one tap. FL-MAKE-01: the Add videos sheet opens over Flicks (it used to switch to
         Home first, so Back from the sheet left you on Home). The feed waits under the sheet and plays on if the
         sheet closes with nothing picked; once clips are picked the editor opens over the tab as it does from any
         tab, and closing the editor comes back to Flicks. */
      p.querySelector(".fl-feed").addEventListener("click", (e) => {
        const b = e.target.closest("[data-fl-make]"); if (!b) return;
        e.stopPropagation();
        const go = document.querySelector(b.dataset.flMake === "manual" ? "[data-manual]" : '[data-live="auto"]');
        if (!go) return;
        pauseFlicks();
        const playOn = () => setTimeout(() => {
          const st = history.state || {};
          if (st.ea) { window.addEventListener("popstate", playOn, { once: true }); return; }   // another step of the sheet
          if (tab !== "flicks" || p.hidden || document.body.dataset.screen === "editor" || document.body.dataset.flow) return;
          const cur = [...p.querySelectorAll(".fl-item")].find((it) => { const r = it.getBoundingClientRect(); return r.top > -r.height / 2 && r.top < r.height / 2; });
          if (cur && !cur.classList.contains("is-paused")) cur.querySelector("video").play().catch(() => {});
        }, 0);
        window.addEventListener("popstate", playOn, { once: true });
        go.click();
      });
      p.querySelector("[data-fl-search]").addEventListener("click", () => openSearch(""));
      p.querySelector("[data-fl-back]").addEventListener("click", () => (p.classList.contains("is-waiting") ? closeWaiting() : flFrom && flFrom.who ? (() => { const w = flFrom.who; flFrom = null; paintWaiting(); openProfile(w); })() : flFrom && flFrom.search != null ? (() => { const f = flFrom; flFrom = null; paintWaiting(); openSearch(f.search, f.tk); })() : history.back()));
      const feed = p.querySelector(".fl-feed");
      feed.addEventListener("click", (e) => {
        const it = e.target.closest(".fl-item");
        if (!it) return;
        const f = FLICKS[+it.dataset.i], b = e.target.closest("button");
        if (b && window.EthData) { const act = ["like", "save", "com", "share", "prof", "sound"].find((k) => b.matches("[data-fl-" + k + "]")); if (act) window.EthData.flickAct(act); }
        if (!b) {
          return;   // 0.128.2: a tap on the video itself is read from the finger (pointer events, below), not from click
        }
        if (b.matches("[data-fl-sound]")) { muted = !muted; p.classList.add("sound-known"); p.querySelectorAll("video").forEach((v) => { v.muted = muted; }); p.querySelectorAll("[data-fl-sound]").forEach((x) => { x.innerHTML = muted ? IC.mute : IC.sound; }); }
        else if (b.matches("[data-fl-follow]")) followFrom(f, b);
        else if (b.matches("[data-fl-prof]")) openProfile(f.by);
        else if (b.matches("[data-fl-like]")) toggle("like", f, it, b);
        else if (b.matches("[data-fl-save]")) toggle("save", f, it, b);
        else if (b.matches("[data-fl-com]")) openComments(f, it);
        else if (b.matches("[data-fl-share]")) share(f);
      });
      /* 0.128.2 (admin: "how does tiktok make the pause feel instant"): one tap pauses, two like, read from the finger.
         The second tap counts the moment it lands (pointerdown), not when it lifts and the browser sends click,
         so the wait for it can be short: a lone tap pauses 200 ms after the finger lifts (Android's double-tap
         window is measured the same way, first lift to second touch). A slow double tap that lands after the pause
         (up to 350 ms) still likes it and plays straight on. After a double tap, quick taps are more hearts. */
      const onVideo = (e) => { const it = e.target.closest(".fl-item"); return it && !e.target.closest("button, .fl-prog, a, input") ? it : null; };
      const flip = (it, play) => { const v = it.querySelector("video"); if (play) { v.play().catch(() => {}); it.classList.remove("is-paused"); } else { v.pause(); it.classList.add("is-paused"); } };
      feed.addEventListener("pointerdown", (e) => {
        if (!e.isPrimary || e.button > 0) return;
        const it = onVideo(e); if (!it) return;
        const now = performance.now(), same = tap.it === it;
        tap.down = { x: e.clientX, y: e.clientY, at: now, top: feed.scrollTop, it };
        const double = same && (now < tap.combo || (tap.up && now - tap.up < 350));
        if (!double) return;
        tap.down.used = true;
        clearTimeout(tap.timer); tap.timer = 0;
        if (tap.flipped) flip(it, tap.was);   // a slow double tap: the pause had already happened, so undo it
        tap.flipped = false; tap.up = 0; tap.combo = now + 650;
        burst(it, e.clientX, e.clientY);
        const f = FLICKS[+it.dataset.i], st = stats[f.id];
        if (!(st && st.liked)) toggle("like", f, it, it.querySelector("[data-fl-like]"));
      });
      feed.addEventListener("pointerup", (e) => {
        const d = tap.down; tap.down = null;
        if (!d || !e.isPrimary || d.used || d.it !== onVideo(e)) return;
        const now = performance.now();
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || Math.abs(feed.scrollTop - d.top) > 8 || now - d.at > 500) { tap.up = 0; return; }   // a swipe or a hold, not a tap
        if (now < tap.combo && tap.it === d.it) return;
        const it = d.it, v = it.querySelector("video");
        clearTimeout(tap.timer);
        Object.assign(tap, { it, up: now, combo: 0, flipped: false, was: !v.paused });
        tap.timer = setTimeout(() => { tap.timer = 0; if (Math.abs(feed.scrollTop - d.top) > 8) return; tap.flipped = true; flip(it, v.paused); }, 200);
      });
      feed.addEventListener("pointercancel", () => { tap.down = null; });
      // swipe left on a flick: the creator's profile (TikTok)
      let sx = 0, sy = 0, st = 0;
      feed.addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
      feed.addEventListener("touchend", (e) => {
        const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (dx < -60 && Math.abs(dy) < Math.abs(dx) * 0.6 && Date.now() - st < 700) { const it = e.target.closest(".fl-item"); if (it) openProfile(FLICKS[+it.dataset.i].by); }
      }, { passive: true });
      // only the flick on screen plays; the ones next to it are ready; the rest hold no video at all (phone memory)
      flickIO = new IntersectionObserver((es) => es.forEach((e) => {
        const it = e.target, i = +it.dataset.i, v = it.querySelector("video");
        if (e.isIntersecting && e.intersectionRatio > 0.6) {
          p.querySelectorAll(".fl-item").forEach((o) => { const j = +o.dataset.i, ov = o.querySelector("video"); if (Math.abs(j - i) <= 1) { if (!ov.getAttribute("src")) ov.src = ov.dataset.src; } else if (ov.getAttribute("src")) { ov.pause(); ov.removeAttribute("src"); ov.load(); } });
          v.muted = muted; v.play().catch(() => {});
          if (window.EthData) window.EthData.flickStart(FLICKS[i].id, v, { i: i, wait: p.classList.contains("is-waiting") ? 1 : 0 });   // 0.108.5 learning data: one view
        } else { v.pause(); if (window.EthData && window.EthData._peek().view && window.EthData._peek().view.video === v) window.EthData.flickEnd(); }
      }), { threshold: [0, 0.6, 1] });
      p.querySelectorAll(".fl-item").forEach((it) => flickIO.observe(it));
      // the thin line at the bottom: how far through, and a finger on it scrubs
      p.querySelectorAll(".fl-item video").forEach((v) => v.addEventListener("timeupdate", () => {
        const bar = v.parentNode.querySelector(".fl-prog i"); if (bar && v.duration) bar.style.transform = "scaleX(" + (v.currentTime / v.duration).toFixed(4) + ")";
      }));
      p.querySelectorAll(".fl-prog").forEach((pg) => {
        const seek = (e) => { const v = pg.parentNode.querySelector("video"), r = pg.getBoundingClientRect(); if (v.duration) v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration; };
        pg.addEventListener("pointerdown", (e) => { e.stopPropagation(); pg.setPointerCapture(e.pointerId); pg.classList.add("on"); seek(e); });
        pg.addEventListener("pointermove", (e) => { if (pg.classList.contains("on")) seek(e); });
        const up = () => pg.classList.remove("on");
        pg.addEventListener("pointerup", up); pg.addEventListener("pointercancel", up);
        pg.addEventListener("click", (e) => e.stopPropagation());
      });
      loadStats();
    } else {
      const cur = [...p.querySelectorAll(".fl-item")].find((it) => { const r = it.getBoundingClientRect(); return r.top > -r.height / 2 && r.top < r.height / 2; });
      if (cur) { cur.classList.remove("is-paused"); cur.querySelector("video").play().catch(() => {}); }
      loadStats();   // 0.113.0: counts are fresh each time you come back
    }
    paintWaiting();
  }
  /* ── For You / Following (0.115.0). Following: videos by people you follow, and what your friends (people you
     follow who follow you back) reposted, newest first. ── */
  let feedMode = "foryou", fol = null, folAt = 0;
  async function loadFollowing(force) {
    const D = DATA();
    if (!D || !D.followingFeed) return null;
    if (!force && fol && Date.now() - folAt < 30000) return fol;
    try { fol = await D.followingFeed(); folAt = Date.now(); } catch (e) { fol = fol || { follows: [], reposts: [], err: e.message }; }
    return fol;
  }
  // 0.115.1 like TikTok: a + under the creator's face follows them in one tap; it hides for you and for people you follow
  function paintPlus() {
    const p = pages.flicks; if (!p) return;
    const me = accState(), follows = new Set((fol && fol.follows) || []);
    p.querySelectorAll("[data-fl-follow]").forEach((b) => { if (b.classList.contains("is-done")) return; const w = b.dataset.who; b.hidden = !w || (me.signedIn && (w === me.id || follows.has(w))); });
  }
  async function followFrom(f, b) {
    if (!accState().signedIn) { if (window.vcAccount) vcAccount.openSignIn("account"); return; }
    const D = DATA(), w = f.by.id; if (!D || !D.follow || !w) return;
    const all = [...pages.flicks.querySelectorAll(`[data-fl-follow][data-who="${CSS.escape(w)}"]`)];
    all.forEach((x) => { x.classList.add("is-done"); x.innerHTML = IC.check; });
    setTimeout(() => all.forEach((x) => { x.hidden = true; }), 900);
    try { await D.follow(w, true); fol = null; await loadFollowing(true); }
    catch (e) { all.forEach((x) => { x.classList.remove("is-done"); x.innerHTML = IC.plus; x.hidden = false; }); toast(e.message); }
  }
  async function setFeed(mode) {
    const p = pages.flicks; if (!p) return;
    feedMode = mode;
    p.querySelectorAll("[data-fl-feed]").forEach((b) => { const on = b.dataset.flFeed === mode; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
    const items = [...p.querySelectorAll(".fl-item")], empty = p.querySelector(".fl-empty"), feed = p.querySelector(".fl-feed");
    const show = (ok, label) => items.forEach((it) => { const f = FLICKS[+it.dataset.i], l = label(f); it.hidden = !ok(f); const rp = it.querySelector(".fl-rp"); rp.hidden = !l; rp.querySelector("span").textContent = l || ""; });
    empty.hidden = true;
    if (mode === "foryou") { show(() => true, () => ""); feed.scrollTop = 0; return; }
    if (!accState().signedIn) { show(() => false, () => ""); empty.innerHTML = `<p><b>See who you follow</b>Sign in, then follow people to see their videos here.</p><button type="button" class="sh-btn" data-fl-in>Sign in</button>`; empty.hidden = false; empty.querySelector("[data-fl-in]").addEventListener("click", () => window.vcAccount && vcAccount.openSignIn("account")); return; }
    show(() => false, () => "");
    empty.innerHTML = '<p>Loading</p>'; empty.hidden = false;
    const d = await loadFollowing(true);
    if (feedMode !== "following") return;
    const follows = new Set((d && d.follows) || []), rp = {};
    ((d && d.reposts) || []).forEach((r) => { if (!rp[r.flick]) rp[r.flick] = r; });
    show((f) => follows.has(f.by.id) || !!rp[f.id], (f) => (rp[f.id] && !follows.has(f.by.id) ? (rp[f.id].name || "@" + (rp[f.id].handle || "a friend")) + " reposted" : rp[f.id] ? (rp[f.id].name || "@" + rp[f.id].handle) + " reposted" : ""));
    const any = items.some((it) => !it.hidden);
    empty.hidden = any;
    if (!any) { empty.innerHTML = d && d.err ? `<div class="mv-alert" role="alert"><p><b>${esc(d.err)}</b></p></div>` : `<p><b>Nothing here yet</b>Follow people to see their videos here. When two of you follow each other, you're friends, and their reposts show up here too.</p><button type="button" class="sh-btn" data-fl-find>Find people</button>`; const f = empty.querySelector("[data-fl-find]"); if (f) f.addEventListener("click", () => openSearch("", "u")); }
    feed.scrollTop = 0;
  }

  /* ── Search (0.115.0, admin: "like TikTok ... only top, flicks, templates, and users"): Top shows the best of each ── */
  const norm = (x) => String(x || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; };
  function matches(q, ...fields) {
    const w = norm(q).split(" ").filter(Boolean); if (!w.length) return false;
    const hay = norm(fields.join(" ")), toks = hay.split(" ");
    return w.every((t) => hay.includes(t) || (t.length > 3 && toks.some((x) => near(t, x) || (x.length > 4 && near(t, x.slice(0, t.length))))));
  }
  let srchT = 0;
  function openSearch(q, tabKey) {
    pauseFlicks();
    const p = page("search");
    p.classList.add("sh-srch");
    if (p.hidden) { try { history.pushState({ tab: tab, srch: 1 }, ""); } catch (e) {} }
    p.innerHTML = `<header class="sr-bar"><button type="button" class="sh-ic" data-sr-back aria-label="Back">${IC.back}</button>
        <label class="sr-field">${IC.search}<input type="search" data-sr-q placeholder="Search" aria-label="Search Flicks, templates and people" enterkeyhint="search" autocomplete="off" value="${esc(q || "")}"></label></header>
      <div class="sr-tabs" role="tablist">${[["top", "Top"], ["f", "Flicks"], ["t", "Templates"], ["u", "People"]].map(([k, n]) => `<button type="button" role="tab" data-sr-tab="${k}" class="${k === (tabKey || "top") ? "on" : ""}" aria-selected="${k === (tabKey || "top")}">${n}</button>`).join("")}</div>
      <div class="sh-body sr-body" data-sr-out></div>`;
    p.hidden = false;
    requestAnimationFrame(() => p.classList.add("in"));
    const inp = p.querySelector("[data-sr-q]");
    p.querySelector("[data-sr-back]").addEventListener("click", () => (history.state && history.state.srch ? history.back() : closeSearch()));
    let cur = tabKey || "top";
    p.querySelectorAll("[data-sr-tab]").forEach((b) => b.addEventListener("click", () => { cur = b.dataset.srTab; p.querySelectorAll("[data-sr-tab]").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", String(on)); }); runSearch(p, inp.value, cur); }));
    inp.addEventListener("input", () => { clearTimeout(srchT); srchT = setTimeout(() => runSearch(p, inp.value, cur), 160); });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); inp.blur(); recentAdd(inp.value); runSearch(p, inp.value, cur); } });
    runSearch(p, q || "", cur);
    if (!q) setTimeout(() => inp.focus({ preventScroll: true }), 60);
  }
  function closeSearch(fromPop) {
    const p = pages.search; if (!p || p.hidden) return;
    if (fromPop !== true && history.state && history.state.srch) { try { history.replaceState({ tab: tab }, ""); } catch (e) {} }
    p.classList.remove("in"); p.hidden = true; p.innerHTML = "";
    if (tab === "flicks") renderFlicks();
  }
  /* 0.146.0 (admin: "a more sophisticated app UI"): an empty search shows what you looked for before (kept on this
     device only) and the kinds of templates to browse, not a blank page */
  const RECENT = "eth-recent-search";
  const recentGet = () => { try { const l = JSON.parse(localStorage.getItem(RECENT) || "[]"); return Array.isArray(l) ? l.filter((x) => typeof x === "string").slice(0, 6) : []; } catch (e) { return []; } };
  const recentSet = (l) => { try { localStorage.setItem(RECENT, JSON.stringify(l.slice(0, 6))); } catch (e) {} };
  const recentAdd = (q) => { q = String(q || "").trim().slice(0, 60); if (q.length < 2) return; recentSet([q].concat(recentGet().filter((x) => x.toLowerCase() !== q.toLowerCase()))); };
  function paintBrowse(p, out) {
    const E = window.EthAutoTemplates, rec = recentGet(), inp = p.querySelector("[data-sr-q]");
    const lanes = E && E.LANES ? E.LANES : [];
    out.innerHTML = (rec.length ? `<div class="sr-head"><h3 class="sr-h">Recent</h3><button type="button" class="sr-clear" data-sr-clear>Clear</button></div>
        <div class="sr-recent">${rec.map((r) => `<div class="sr-rec"><button type="button" class="sr-rec-go" data-sr-rec="${esc(r)}">${IC.search}<span>${esc(r)}</span></button><button type="button" class="sr-rec-x" data-sr-recx="${esc(r)}" aria-label="Remove ${esc(r)}">${IC.x}</button></div>`).join("")}</div>` : "")
      + (lanes.length ? `<h3 class="sr-h">Browse templates</h3><div class="sr-chips">${lanes.map((l) => `<button type="button" class="sr-chip" data-sr-lane="${esc(l.name)}">${esc(l.name)}</button>`).join("")}</div>` : "")
      || `<p class="pf-empty">Search for flicks, templates and people.</p>`;
    const go = (q, tk) => { inp.value = q; if (tk) { const b = p.querySelector(`[data-sr-tab="${tk}"]`); if (b) b.click(); else runSearch(p, q, "top"); } else inp.dispatchEvent(new Event("input")); };
    out.querySelectorAll("[data-sr-rec]").forEach((b) => b.addEventListener("click", () => go(b.dataset.srRec)));
    out.querySelectorAll("[data-sr-lane]").forEach((b) => b.addEventListener("click", () => go(b.dataset.srLane, "t")));
    out.querySelectorAll("[data-sr-recx]").forEach((b) => b.addEventListener("click", () => { recentSet(recentGet().filter((x) => x !== b.dataset.srRecx)); paintBrowse(p, out); }));
    const c = out.querySelector("[data-sr-clear]"); if (c) c.addEventListener("click", () => { recentSet([]); paintBrowse(p, out); });
  }
  async function runSearch(p, q, cur) {
    const out = p.querySelector("[data-sr-out]"), D = DATA(), E = window.EthAutoTemplates;
    const qq = String(q || "").trim();
    if (!qq) { paintBrowse(p, out); return; }
    const laneOf = (t) => { const l = E && E.LANES && E.LANES.find((x) => x.id === t.lane); return l ? l.name : ""; };
    const flicks = FLICKS.filter((f) => matches(qq, f.title, f.how, f.by.name, f.by.handle));
    const tpls = E ? (E.all ? E.all() : E.LIST).filter((t) => matches(qq, t.name, t.about, t.lane, laneOf(t), (E.LANE_WORDS && E.LANE_WORDS[t.lane]) || "", t.by)) : [];
    const paint = (users) => {
      if (!out.isConnected) return;
      const off = matches(qq, OFFICIAL.name, OFFICIAL.handle) ? [{ user_id: "ethlenos", handle: "ethlenos", name: "Ethlenos", official: true }] : [];
      const ppl = off.concat(users || []);
      const uRow = (u) => `<button type="button" class="sr-user" data-sr-user="${esc(u.user_id)}">${avatar({ name: u.name || u.handle, handle: u.handle, avatar: u.avatar_url, official: u.official }, "sh-av-sm")}<span><b>${esc(u.name || "@" + u.handle)}${u.official ? IC.check : ""}</b><i>@${esc(u.handle || "")}${u.followers ? " · " + count(u.followers) + (u.followers === 1 ? " follower" : " followers") : ""}</i></span></button>`;
      const tRow = (t) => wkRow({ attr: `data-sr-tpl="${esc(t.id)}"`, pic: t.poster || "", name: t.name, meta: esc((t.by ? "@" + t.by + " · " : "") + (laneOf(t) || "Template")), right: t.tokens + " Tokens" });
      const grid = (l) => `<div class="pf-grid">${l.map(flickCell).join("")}</div>`;
      const none = (w) => `<p class="pf-empty">No ${w} match “${esc(qq)}”.</p>`;
      let h = "";
      if (cur === "top") {
        if (ppl.length) h += `<h3 class="sr-h">People</h3>${ppl.slice(0, 3).map(uRow).join("")}`;
        if (flicks.length) h += `<h3 class="sr-h">Flicks</h3>${grid(flicks.slice(0, 6))}`;
        if (tpls.length) h += `<h3 class="sr-h">Templates</h3><div class="wk-list">${tpls.slice(0, 3).map(tRow).join("")}</div>`;
        if (!h) h = `<p class="pf-empty">Nothing matches “${esc(qq)}”. Try another word.</p>`;
      } else if (cur === "f") h = flicks.length ? grid(flicks) : none("flicks");
      else if (cur === "t") h = tpls.length ? `<div class="wk-list">${tpls.map(tRow).join("")}</div>` : none("templates");
      else h = ppl.length ? ppl.map(uRow).join("") : users === null ? '<p class="pf-empty">Loading</p>' : none("people");
      out.innerHTML = h;
      out.querySelectorAll("[data-pf-flick], [data-sr-tpl], [data-sr-user]").forEach((b) => b.addEventListener("click", () => recentAdd(qq), true));
      out.querySelectorAll("[data-pf-flick]").forEach((b) => b.addEventListener("click", () => { const id = b.dataset.pfFlick; closeSearch(); openTab("flicks"); flFrom = { search: qq, tk: cur }; setFeed("foryou"); paintWaiting(); jumpTo(id); }));
      out.querySelectorAll("[data-sr-tpl]").forEach((b) => b.addEventListener("click", () => { closeSearch(); window.vcAutoTemplates && vcAutoTemplates(b.dataset.srTpl); }));
      out.querySelectorAll("[data-sr-user]").forEach((b) => b.addEventListener("click", () => { const u = ppl.find((x) => String(x.user_id) === b.dataset.srUser); if (!u) return; openProfile(u.official ? OFFICIAL : { id: u.user_id, handle: u.handle, name: u.name || "@" + u.handle, bio: u.bio, avatar: u.avatar_url }); }));
    };
    paint(cur === "top" || cur === "u" ? null : []);
    if ((cur === "top" || cur === "u") && D && D.searchUsers) { const u = await D.searchUsers(qq); if (out.isConnected && p.querySelector("[data-sr-q]").value.trim() === qq) paint(u); }
    else paint([]);
    if (cur !== "u" && D && D.tplSearch && E && E.addMade) D.tplSearch(qq).then((rows) => { if (rows && rows.length) { E.addMade(rows); } }).catch(() => {});
  }
  // Follow on someone's profile (the official account too); followers and following on every profile
  async function wireFollow(root, who, own) {
    const D = DATA();
    const id = own ? accState().id : who.id;
    // 0.141.0: no way to follow here, so the Follow row's reserved space goes too
    if (!D || !D.followInfo || !id) { const r = root.querySelector("[data-pf-follow]"); if (r && r.parentNode) r.parentNode.remove(); return; }
    const info = await D.followInfo(id);
    if (!root.isConnected) return;
    const put = (k, v) => { const el = root.querySelector(`[data-pf-n="${k}"]`); if (el) el.textContent = count(v || 0); };
    put("followers", info.followers); put("following", info.following);
    const b = root.querySelector("[data-pf-follow]");
    if (!b) return;
    let on = !!info.i_follow;
    const paint = () => { b.textContent = on ? (info.follows_me ? "Friends" : "Following") : info.follows_me ? "Follow back" : "Follow"; b.classList.toggle("sh-btn-soft", on); b.setAttribute("aria-pressed", String(on)); };
    paint(); b.hidden = false;
    b.addEventListener("click", async () => {
      if (!accState().signedIn) { if (window.vcAccount) vcAccount.openSignIn("account"); return; }
      on = !on; paint(); info.followers = (info.followers || 0) + (on ? 1 : -1); put("followers", info.followers);
      try { await D.follow(id, on); fol = null; } catch (e) { on = !on; paint(); info.followers += on ? 1 : -1; put("followers", info.followers); toast(e.message); }
    });
  }
  let tap = { it: null, up: 0, combo: 0, timer: 0, flipped: false, was: false, down: null };   // 0.128.2 one tap pauses, two like: the feed's pointer handlers
  function burst(it, x, y) {
    const r = it.getBoundingClientRect(), h = document.createElement("span");
    h.className = "fl-burst"; h.setAttribute("aria-hidden", "true"); h.innerHTML = IC.heart;
    h.style.left = (x - r.left) + "px"; h.style.top = (y - r.top) + "px";
    h.style.setProperty("--tilt", (Math.random() * 30 - 15).toFixed(0) + "deg");
    it.appendChild(h); setTimeout(() => h.remove(), 900);
  }
  // real counts from the server: likes and comments for everyone, your own likes and saves
  async function loadStats() {
    const D = DATA();
    paintPlus(); if (accState().signedIn) loadFollowing().then(paintPlus);
    if (!D || !D.flickStats) return;
    try { Object.assign(stats, await D.flickStats(FLICKS.map((f) => f.id))); } catch (e) { return; }
    paintStats();
  }
  function paintStats() {
    if (!pages.flicks) return;
    pages.flicks.querySelectorAll(".fl-item").forEach((it) => {
      const s = stats[it.dataset.id] || { likes: 0, comments: 0 };
      it.querySelector('[data-n="likes"]').textContent = count(s.likes);
      it.querySelector('[data-n="comments"]').textContent = count(s.comments);
      it.querySelector("[data-fl-like]").setAttribute("aria-pressed", String(!!s.liked));
      it.querySelector("[data-fl-like]").setAttribute("aria-label", (s.liked ? "Unlike" : "Like") + ", " + (s.likes || 0) + " like" + (s.likes === 1 ? "" : "s"));
      it.querySelector("[data-fl-save]").setAttribute("aria-pressed", String(!!s.saved));
    });
  }
  async function needSignIn() {
    if (accState().signedIn) return true;
    if (!window.vcAccount) return false;
    pauseFlicks();
    return !!(await vcAccount.openSignIn("flicks"));
  }
  /* 0.113.0: quick taps no longer race. The screen changes at once; one save at a time goes to the server,
     and when it lands, the latest wish is sent if it differs from what was saved. */
  const sending = {};
  async function toggle(kind, f, it, b) {
    if (!(await needSignIn())) return;
    const D = DATA();
    const s = stats[f.id] || (stats[f.id] = { likes: 0, comments: 0, liked: false, saved: false });
    const key = kind === "like" ? "liked" : kind === "repost" ? "reposted" : "saved", on = !s[key];
    s[key] = on;
    if (kind === "like") s.likes += on ? 1 : -1;
    paintStats();
    if (b) { b.classList.remove("pop"); void b.offsetWidth; if (on) b.classList.add("pop"); }
    if (kind === "save") toast(on ? "Saved. Find it in Me, Saved" : "Removed from saved");
    if (kind === "repost") toast(on ? "Reposted. It shows on your profile" : "Repost removed");   // 0.113.0: there is no Saved tab yet, so no promise of one
    const k = kind + ":" + f.id;
    if (sending[k]) return;   // the save in flight sends the latest wish when it lands
    sending[k] = true;
    let saved = !on;
    try {
      while (D && D.flickToggle && s[key] !== saved) { const want = s[key]; await D.flickToggle(kind, f.id, want); saved = want; }
    } catch (e) {
      if (kind === "like" && s[key] !== saved) s.likes += saved ? 1 : -1;
      s[key] = saved; paintStats(); toast(e.message || "Couldn't save that. Try again.");
    } finally { sending[k] = false; }
  }
  /* 0.114.0 (admin: reposts on the profile): Share opens a small sheet, like TikTok's: Repost (it shows on your
     profile's Reposts), Copy link, and Share to (the phone's own share list, where there is one). */
  function share(f) {
    const old = document.querySelector(".fl-sheet.fl-ssheet"); if (old) old.remove();
    const s = stats[f.id] || {};
    const sh = document.createElement("div");
    sh.className = "fl-sheet fl-ssheet"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Share");
    sh.innerHTML = `<div class="fl-sheet-box"><span class="fl-grab" aria-hidden="true"></span><header class="fl-sheet-head"><b>Share</b><button type="button" class="fl-sheet-x" aria-label="Close">${IC.x}</button></header>
      <div class="fl-share-row">
        <button type="button" class="fl-share-it${s.reposted ? " on" : ""}" data-s="repost" aria-pressed="${!!s.reposted}"><span>${IC.repost}</span>${s.reposted ? "Reposted" : "Repost"}</button>
        <button type="button" class="fl-share-it" data-s="link"><span>${IC.link}</span>Copy link</button>
        ${navigator.share ? `<button type="button" class="fl-share-it" data-s="more"><span>${IC.share}</span>Share to</button>` : ""}
      </div></div>`;
    document.body.appendChild(sh);
    requestAnimationFrame(() => sh.classList.add("in"));
    let unHist = null;
    const close = (fromPop) => { if (unHist) unHist(fromPop === true); unHist = null; sh.classList.remove("in"); setTimeout(() => sh.remove(), 260); };
    unHist = backCloses(sh, close);
    sh.querySelector(".fl-sheet-x").addEventListener("click", () => close());
    sh.addEventListener("click", (e) => { if (e.target === sh) close(); });
    const url = location.origin + location.pathname + "#flick=" + f.id;
    sh.querySelector(".fl-share-row").addEventListener("click", async (e) => {
      const b = e.target.closest("[data-s]"); if (!b) return;
      if (b.dataset.s === "repost") {
        close();
        const it = pages.flicks && pages.flicks.querySelector(`.fl-item[data-id="${f.id}"]`);
        await toggle("repost", f, it, b);
        return;
      }
      if (b.dataset.s === "link") {
        try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch (err) { toast("Couldn't copy the link."); }
        close(); return;
      }
      try { await navigator.share({ title: f.title + " on Ethlenos", url }); close(); }
      catch (err) { if (err && err.name !== "AbortError") toast("Couldn't share. Try again."); }
    });
  }
  let toastT = 0;
  function toast(text) {
    const t = pages.flicks && pages.flicks.querySelector(".fl-toast");
    if (!t) return;
    t.textContent = text; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 1800);
  }

  /* comments: a sheet from the bottom, laid out like TikTok's (0.105.11, admin: "make the comments like tiktoks
     with the reply the like and everything"). Header "N comments"; each comment: round face, name, the words, then
     time and Reply (and Delete on your own); a heart with its count on the right. Replies sit one level under the
     comment, folded behind "View N replies". Reply puts "Replying to Name" over the box. Likes change at once and
     roll back if the save fails. */
  function openComments(f, it) {
    let sh = document.querySelector(".fl-sheet.fl-csheet");   // 0.113.0: only the comments sheet, never Edit profile or Settings
    if (sh) sh.remove();
    sh = document.createElement("div");
    sh.className = "fl-sheet fl-csheet"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Comments");
    const me = accState(), meAv = avatar({ name: (me.profile || {}).name, handle: (me.profile || {}).handle, avatar: (me.profile || {}).avatar_url }, "fl-c-av fl-c-me");
    sh.innerHTML = `<div class="fl-sheet-box fl-c-box"><span class="fl-grab" aria-hidden="true"></span><header class="fl-sheet-head fl-c-head"><span></span><b class="fl-c-count">Comments</b><button type="button" class="fl-sheet-x" aria-label="Close">${IC.x}</button></header>
      <ul class="fl-coms"><li class="fl-com-empty">Loading</li></ul>
      <div class="fl-c-to" hidden><span></span><button type="button" aria-label="Stop replying">${IC.x}</button></div>
      <form class="fl-com-form">${meAv}<input type="text" maxlength="300" placeholder="Add a comment" aria-label="Add a comment" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="Post" disabled>${IC.send}</button></form></div>`;
    document.body.appendChild(sh);   // above the tab bar, so the box to write in is never covered
    requestAnimationFrame(() => sh.classList.add("in"));
    const vv = window.visualViewport;
    // the box to write in stays above the keyboard
    const lift = () => { if (vv) sh.style.setProperty("--kb", Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + "px"); };
    if (vv) { vv.addEventListener("resize", lift); vv.addEventListener("scroll", lift); }
    let unHist = null;
    const close = (fromPop) => { if (unHist) unHist(fromPop === true); unHist = null; if (vv) { vv.removeEventListener("resize", lift); vv.removeEventListener("scroll", lift); } sh.classList.remove("in"); setTimeout(() => sh.remove(), 260); };
    unHist = backCloses(sh, close);
    sh.querySelector(".fl-sheet-x").addEventListener("click", () => close());
    sh.addEventListener("click", (e) => { if (e.target === sh) close(); });
    /* 0.114.0 (admin: "if you just slide down anywhere, it will close the comments"): a downward swipe anywhere on
       the sheet pulls it down, as long as the comments are scrolled to the top (otherwise the swipe scrolls them up).
       Let go past 90 px, or with a quick flick, and it closes. */
    const box = sh.querySelector(".fl-sheet-box"), scroller = sh.querySelector(".fl-coms");
    let y0 = null, x0 = 0, t0 = 0, dy = 0, pulling = false;
    box.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1 || e.target.closest("input")) { y0 = null; return; }
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); dy = 0; pulling = false;
    }, { passive: true });
    box.addEventListener("touchmove", (e) => {
      if (y0 == null) return;
      const d = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
      if (!pulling) {
        if (d > 6 && d > dx && (!scroller.contains(e.target) || scroller.scrollTop <= 0)) { pulling = true; box.style.transition = "none"; }
        else if (Math.abs(d) > 6 || dx > 6) { y0 = null; return; }
      }
      if (pulling) { dy = Math.max(0, d); box.style.translate = "0 " + dy + "px"; if (e.cancelable) e.preventDefault(); }
    }, { passive: false });
    const end = () => {
      if (y0 == null && !pulling) return;
      const fast = dy > 30 && dy / Math.max(1, Date.now() - t0) > 0.6;
      y0 = null; box.style.transition = ""; box.style.translate = "";
      if (pulling && (dy > 90 || fast)) close();
      pulling = false;
    };
    box.addEventListener("touchend", end); box.addEventListener("touchcancel", end);
    // with a mouse: drag the top bar down
    const head = sh.querySelector(".fl-c-head"), grab = sh.querySelector(".fl-grab");
    [grab, head].forEach((el) => {
      el.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" || e.target.closest("button")) return; y0 = e.clientY; t0 = Date.now(); dy = 0; pulling = true; el.setPointerCapture(e.pointerId); box.style.transition = "none"; });
      el.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || !pulling || y0 == null) return; dy = Math.max(0, e.clientY - y0); box.style.translate = "0 " + dy + "px"; });
      el.addEventListener("pointerup", (e) => { if (e.pointerType !== "touch") end(); });
    });
    const list = sh.querySelector(".fl-coms"), inp = sh.querySelector(".fl-com-form input"), post = sh.querySelector(".fl-com-form button");
    const toBar = sh.querySelector(".fl-c-to");
    const D = DATA();
    let rows = [], open = new Set(), replyTo = null;   // replyTo: { id (top-level), name }
    const ago = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? "now" : s < 3600 ? Math.floor(s / 60) + "m" : s < 86400 ? Math.floor(s / 3600) + "h" : s < 604800 ? Math.floor(s / 86400) + "d" : new Date(t).toLocaleDateString([], { day: "numeric", month: "short" }); };
    const who = (r) => r.name || (r.handle ? "@" + r.handle : "Someone");
    const heart = (r) => `<button type="button" class="fl-c-like" data-like="${r.id}" aria-pressed="${r.liked}" aria-label="${r.liked ? "Unlike" : "Like"}, ${r.likes} like${r.likes === 1 ? "" : "s"}">${IC.heart}<span>${r.likes ? count(r.likes) : ""}</span></button>`;
    const one = (r, top) => `<div class="fl-c${top ? "" : " is-reply"}" data-id="${r.id}">${avatar({ name: r.name, handle: r.handle, avatar: r.avatar }, "fl-c-av")}
      <div class="fl-c-main"><span class="fl-c-name">${esc(who(r))}</span><p class="fl-c-body">${esc(r.body)}</p>
        <div class="fl-c-meta"><span>${ago(r.at)}</span><button type="button" data-reply="${top ? r.id : r.parent}" data-name="${esc(who(r))}">Reply</button>${r.mine ? `<button type="button" data-del="${r.id}">Delete</button>` : ""}</div></div>${heart(r)}</div>`;
    const total = () => rows.reduce((n, r) => n + 1 + r.replies.length, 0);
    const paint = () => {
      const n = total();
      sh.querySelector(".fl-c-count").textContent = n ? count(n) + (n === 1 ? " comment" : " comments") : "Comments";
      list.innerHTML = rows.length ? rows.map((r) => `<li class="fl-com">${one(r, true)}${r.replies.length ? `<div class="fl-c-replies">${open.has(r.id) ? r.replies.map((x) => one(x, false)).join("") : ""}
          <button type="button" class="fl-c-more" data-more="${r.id}" aria-expanded="${open.has(r.id)}"><span class="fl-c-rule" aria-hidden="true"></span>${open.has(r.id) ? "Hide" : "View " + r.replies.length + (r.replies.length === 1 ? " reply" : " replies")}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${open.has(r.id) ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"}"/></svg></button></div>` : ""}</li>`).join("")
        : `<li class="fl-com-empty"><b>No comments yet</b><span>Be the first to say something.</span></li>`;
    };
    const load = async () => {
      if (!D || !D.flickComments) { rows = []; paint(); return; }
      try { rows = await D.flickComments(f.id); paint(); }
      catch (e) { list.innerHTML = `<li class="fl-com-empty"><b>Couldn't load comments</b><span>Check your connection and try again.</span></li>`; }
    };
    const setReply = (r) => {
      replyTo = r;
      toBar.hidden = !r;
      if (r) { toBar.querySelector("span").textContent = "Replying to " + r.name; inp.placeholder = "Reply to " + r.name; inp.focus(); }
      else inp.placeholder = "Add a comment";
    };
    const find = (id) => { for (const r of rows) { if (r.id === id) return r; const x = r.replies.find((y) => y.id === id); if (x) return x; } return null; };
    toBar.querySelector("button").addEventListener("click", () => setReply(null));
    inp.addEventListener("input", () => { post.disabled = !inp.value.trim(); });
    list.addEventListener("click", async (e) => {
      const t = e.target.closest("button");
      if (!t) return;
      if (t.dataset.more) { const id = +t.dataset.more; open.has(id) ? open.delete(id) : open.add(id); paint(); return; }
      if (t.dataset.reply) { setReply({ id: +t.dataset.reply, name: t.dataset.name }); return; }
      if (t.dataset.like) {
        if (!(await needSignIn())) return;
        const r = find(+t.dataset.like); if (!r) return;
        r.liked = !r.liked; r.likes += r.liked ? 1 : -1; paint();
        if (r.liked) { const b = list.querySelector(`[data-like="${r.id}"]`); if (b) b.classList.add("pop"); }
        try { await D.flickCommentLike(r.id, r.liked); }
        catch (err) { r.liked = !r.liked; r.likes += r.liked ? 1 : -1; paint(); toast(err.message || "Couldn't save that."); }
        return;
      }
      if (t.dataset.del) {
        const r = find(+t.dataset.del); if (!r) return;
        // 0.113.0: the first tap asks, in place ("Delete?"); the second deletes
        if (!t.classList.contains("is-sure")) { t.classList.add("is-sure"); t.textContent = r.replies.length ? "Delete with replies?" : "Delete?"; setTimeout(() => { if (t.isConnected) { t.classList.remove("is-sure"); t.textContent = "Delete"; } }, 3000); return; }
        try {
          await D.flickCommentDelete(r.id);
          const s = stats[f.id]; if (s) { s.comments = Math.max(0, s.comments - 1 - r.replies.length); paintStats(); }
          await load();
        } catch (err) { toast(err.message || "Couldn't delete that."); }
      }
    });
    let posting = false;
    sh.querySelector(".fl-com-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const body = inp.value.trim();
      if (!body || !D || !D.flickComment || posting) return;   // 0.113.0: never posted twice
      posting = true;
      try { await sendIt(body); } finally { posting = false; }
    });
    const sendIt = async (body) => {
      if (!(await needSignIn())) return;
      if (!(accState().profile || {}).name) { toast("Add your name first, so people know who said it"); editProfile(); return; }
      post.disabled = true;
      try {
        const parent = replyTo && replyTo.id;
        await D.flickComment(f.id, body, parent);
        inp.value = "";
        if (parent) open.add(parent);
        setReply(null);
        const s = stats[f.id] || (stats[f.id] = { likes: 0, comments: 0 }); s.comments++; paintStats();
        await load();
      } catch (err) { toast(err.message || "Couldn't post that."); }
      post.disabled = !inp.value.trim();
    };
    load();
  }

  function pauseFlicks() { if (pages.flicks) pages.flicks.querySelectorAll("video").forEach((v) => v.pause()); if (window.EthData) window.EthData.flickEnd(); }
  // while an Auto clip edit runs, Flicks shows its progress at the top; Back returns to the edit
  function paintWaiting() {
    const p = pages.flicks;
    if (!p) return;
    const w = p.classList.contains("is-waiting");
    p.querySelector("[data-fl-back]").hidden = !w && !flFrom;
    p.querySelector("[data-fl-back]").setAttribute("aria-label", w ? "Back to your edit" : "Back");
    p.querySelector(".fl-live").textContent = w ? (window.ethLiveStep ? "Your edit: " + window.ethLiveStep : "Back to your edit") : "";
  }
  document.addEventListener("eth-live", (e) => { if (!pages.flicks || pages.flicks.hidden) return; const d = e.detail || {}; const el = pages.flicks.querySelector(".fl-live"); if (el) el.textContent = d.done ? d.step + ". Tap to see it" : "Your edit: " + d.step; });
  function closeWaiting() {
    const p = pages.flicks;
    if (!p) return;
    pauseFlicks();
    p.hidden = true; p.classList.remove("is-waiting");
    tab = "home"; document.documentElement.classList.toggle("sh-page-on", false); paintBar(); visible();
  }

  /* 0.137.0 (admin 2026-12-16: "I don't know what plan I'm on; show it on Me, like other apps"): the plan, on Me.
     0.141.0: it is Me's one standout card, and the Tokens balance lives in it (no longer a profile number). */
  // the card is narrow: "January 15, 2027" becomes "Jan 15, 2027", so the line never cuts off
  const shortLine = (t) => String(t || "").replace(/\b(January|February|March|April|June|July|August|September|October|November|December)\b/g, (m) => m.slice(0, 3));
  function planCard(a) {
    const paid = a.plan && a.plan !== "free";
    const has = !a.unlimited && a.signedIn && window.vcAccount && vcAccount.planName;
    const name = has ? vcAccount.planName() + (paid ? " plan" : "") : "Your Tokens";
    const line = !has ? "" : paid ? esc(shortLine(vcAccount.planLine()) || "Tap to manage your plan") : "Get AI edits every month";
    return `<button type="button" class="pf-plan${paid ? " is-paid" : ""}"${has ? " data-pf-up" : " disabled"}>
        <span class="pf-plan-what"><i>${esc(name)}</i><b><span data-pf-n="tokens">${tokensText(a)}</span>${a.unlimited ? "" : " Tokens"}</b><span data-pf-planline>${line}</span></span>
        ${has ? `<span class="pf-plan-go">${paid ? "Manage" : "See plans"}</span>` : ""}</button>`;
  }
  /* ── a profile: picture, name, @username, bio, numbers, then the videos (0.110.0: the Templates tab went with the old templates) ──
     0.141.0 (admin: "a more sophisticated app UI"): the picture and name sit in one row, the numbers in one quiet
     line under them; on my own profile the plan and Tokens card is the one thing that stands out. */
  function profileHTML(who, own) {
    const a = accState();
    const vids = own ? [] : FLICKS.filter((f) => f.by.id === who.id);
    const likes = own ? 0 : FLICKS.filter((f) => f.by.id === who.id).reduce((n, f) => n + ((stats[f.id] && stats[f.id].likes) || 0), 0);
    // 0.115.0: Following and Followers, as on TikTok
    const nums = own ? [["0", "Following", "following"], ["0", "Followers", "followers"]]
      : [["0", "Following", "following"], ["0", "Followers", "followers"], [count(likes), "Likes"]];
    return `<div class="pf-top">
        <div class="pf-id">${avatar(who, "sh-av-lg")}
          <div class="pf-id-t">
            ${who.name ? `<h2 class="pf-name">${esc(who.name)}${who.official ? IC.check : ""}</h2>` : `<button type="button" class="pf-name pf-addname" data-pf-edit-name>Add your name</button>`}
            ${who.handle ? `<p class="pf-handle">@${esc(who.handle)}</p>` : ""}
          </div>
        </div>
        ${who.bio ? `<p class="pf-bio">${esc(who.bio)}</p>` : own ? `<button type="button" class="pf-bio pf-dim pf-bio-add" data-pf-edit-bio>Add a bio so people know what you make</button>` : ""}
        <dl class="pf-nums">${nums.map(([v, k, n]) => n === "followers" || n === "following"
          ? `<div><dd data-pf-n="${n}">${v}</dd><dt><button type="button" class="pf-num-go" data-pf-list="${n}">${k}</button></dt></div>`
          : `<div><dd${n ? ` data-pf-n="${n}"` : ""}>${v}</dd><dt>${k}</dt></div>`).join("")}</dl>
        ${own ? `<div class="pf-acts"><button type="button" class="sh-btn sh-btn-soft" data-pf-edit>Edit profile</button></div>` : `<div class="pf-acts"><button type="button" class="sh-btn" data-pf-follow hidden>Follow</button></div>`}
        ${own ? planCard(a) : ""}
      </div>
      ${pfTabs(own)}
      ${own ? `<div class="pf-grid" data-pf-p="v"></div>` : `<div class="pf-grid" data-pf-p="v">${vids.length ? vids.map(flickCell).join("") : `<p class="pf-empty">No videos yet.</p>`}</div>`}
      <div class="pf-tpls" data-pf-p="t" hidden></div>
      <div class="pf-grid" data-pf-p="r" hidden></div>
      ${own ? `<div class="pf-grid" data-pf-p="s" hidden></div>` : ""}
      ${own ? `<div class="tm" data-pf-p="m" hidden></div>` : ""}
`;
  }
  /* 0.112.0 (admin: "make the me page more like TikTok, where there's your videos, your flicks, and then your
     templates"): a profile's tabs. My own: Videos (my projects), Flicks (what I shared), Templates (what I
     published). Someone else's: their Flicks and their published templates. */
  /* 0.114.0 (admin: "videos, auto templates, reposts and saved", like TikTok but more minimal): icon tabs.
     Saved is only on my own profile; no Likes tab. */
  function pfTabs(own) {
    const t = [["v", "Videos", IC.grid], ["t", "Templates", IC.tpls], ["r", "Reposts", IC.repost]].concat(own ? [["s", "Saved", IC.save]] : [])
      .concat(own && window.EthTeam && EthTeam.tab() ? [["m", "Team", EthTeam.icon]] : []);   // Studio teams (next/team.js): mine only
    return `<div class="pf-tabs pf-tabs-tx" role="tablist">${t.map(([k, n], i) => `<button type="button" role="tab" class="pf-tab${i ? "" : " on"}" aria-selected="${!i}" data-pf-tab="${k}">${n}</button>`).join("")}</div>`;
  }
  // 0.115.0: a still picture, not a video, in the grid (a dozen videos loading at once made the profile slow)
  const flickCell = (f) => `<button type="button" class="pf-cell" data-pf-flick="${f.id}" aria-label="${esc(f.title)}"><img src="${f.src.replace(/\.mp4$/, ".webp")}" alt="" loading="lazy" decoding="async"><span>${esc(f.title)}</span></button>`;
  // a flick tapped on a profile opens in Flicks with a Back that returns to the profile (TikTok)
  let flFrom = null;
  let profWho = null;
  function openFlickFrom(id) {
    const over = pages.profile && !pages.profile.hidden ? profWho : null;   // someone's profile over Flicks: Back reopens it
    closeProfile(true); openTab("flicks"); flFrom = over ? { who: over } : { tab: 1 }; paintWaiting(); jumpTo(id);
  }
  // a grid of flicks from a list of ids (reposts, saved), or a quiet line when there are none
  async function pfFlicks(box, load, empty) {
    if (!box) return;
    box.innerHTML = '<p class="pf-empty">Loading</p>';
    let ids = [];
    try { ids = await load(); } catch (e) { if (box.isConnected) box.innerHTML = '<p class="pf-empty">Couldn\'t load these. Check your connection.</p>'; return; }
    if (!box.isConnected) return;
    const list = ids.map((id) => FLICKS.find((f) => f.id === id)).filter(Boolean);
    box.innerHTML = list.length ? list.map(flickCell).join("") : `<p class="pf-empty">${empty}</p>`;
    box.querySelectorAll("[data-pf-flick]").forEach((b) => b.addEventListener("click", () => openFlickFrom(b.dataset.pfFlick)));
  }
  function pfVideos(box) {
    if (!box || !window.vcProjects) return;
    vcProjects.list().then((l) => {
      if (!box.isConnected) return;
      box.innerHTML = l.length ? l.map((x) => `<button type="button" class="pf-cell" data-pf-pid="${esc(x.pid)}" aria-label="${esc(x.name || "Untitled")}">${x.thumb ? `<img src="${x.thumb}" alt="" loading="lazy">` : ""}<span>${esc(x.name || "Untitled")}</span></button>`).join("")
        : '<p class="pf-empty">Your edits show up here.</p>';
      box.querySelectorAll("[data-pf-pid]").forEach((b) => b.addEventListener("click", () => openingRow(b, () => vcProjects.open(b.dataset.pfPid))));
    }).catch(() => {});
  }
  function pfTemplates(box, who, own) {
    if (!box) return;
    const E = window.EthAutoTemplates;
    const list = E && E.made ? E.made().filter((t) => t.uid !== "draft" && t.row && t.row.visibility === "public" && (own ? t.row.mine : t.row.user_id === who.id)) : [];
    box.innerHTML = (list.length ? `<div class="wk-list">${list.map((t) => wkRow({ attr: `data-pf-tpl="${esc(t.id)}"`, pic: "", name: t.name, meta: esc((t.base === "talk" ? "Talking video" : "Ranking board") + (t.official ? " · Official" : "") + " · used " + (t.row.uses || 0) + (t.row.uses === 1 ? " time" : " times")), right: t.tokens + " Tokens" })).join("")}</div>`
      : `<p class="pf-empty">${own ? "Templates you publish show here." : "No templates yet."}</p>`) +
      (own && window.EthMake ? `<button type="button" class="mk-cta" data-pf-make><b>Make a template<span class="eth-beta">Beta</span></b><span>Build one, suggest one, or remix one</span></button>` : "");
    box.querySelectorAll("[data-pf-tpl]").forEach((b) => b.addEventListener("click", () => { if (!own) closeProfile(); window.vcAutoTemplates && vcAutoTemplates(b.dataset.pfTpl); }));
    const mk = box.querySelector("[data-pf-make]"); if (mk) mk.addEventListener("click", () => EthMake.open());
  }
  /* 0.115.0 (admin: on Me, a video "takes quite a while" to open): the tap shows at once that it is opening (its
     footage is being read from this device), and a second tap does nothing meanwhile */
  function openingRow(b, go) {
    if (b.classList.contains("is-opening")) return Promise.resolve(false);
    b.classList.add("is-opening"); b.setAttribute("aria-busy", "true");
    return new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30))).then(go).then((ok) => ok, () => false)
      .then((ok) => { b.classList.remove("is-opening"); b.removeAttribute("aria-busy"); return ok; });
  }
  function wireProfile(root, who, own) {
    const tabs = root.querySelectorAll("[data-pf-tab]");
    tabs.forEach((b) => b.addEventListener("click", () => {
      const t = b.dataset.pfTab;
      tabs.forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", String(on)); });
      root.querySelectorAll("[data-pf-p]").forEach((x) => { x.hidden = x.dataset.pfP !== t; });
    }));
    if (own) pfVideos(root.querySelector('[data-pf-p="v"]'));
    pfTemplates(root.querySelector('[data-pf-p="t"]'), who, own);
    const D = DATA();
    const isUser = /^[0-9a-f-]{36}$/i.test(String(who.id || ""));
    pfFlicks(root.querySelector('[data-pf-p="r"]'), () => (D && D.flickRepostIds && isUser ? D.flickRepostIds(who.id) : Promise.resolve([])), own ? "Videos you repost show here." : "No reposts yet.");
    if (own) pfFlicks(root.querySelector('[data-pf-p="s"]'), () => (D && D.flickSavedIds ? D.flickSavedIds() : Promise.resolve([])), "Videos you save show here. Only you can see them.");
    if (window.EthMake) EthMake.load();
    if (own && window.EthTeam) EthTeam.mount(root.querySelector('[data-pf-p="m"]'));
    root.querySelectorAll("[data-pf-flick]").forEach((b) => b.addEventListener("click", () => openFlickFrom(b.dataset.pfFlick)));
    const q = (s, f) => { const b = root.querySelector(s); if (b) b.addEventListener("click", f); };
    wireFollow(root, who, own);
    root.querySelectorAll("[data-pf-list]").forEach((b) => b.closest("div").addEventListener("click", () => openFollows(own ? Object.assign({}, who, { id: accState().id }) : who, b.dataset.pfList)));
    q("[data-pf-edit]", editProfile);
    q("[data-pf-edit-name]", editProfile);
    q("[data-pf-edit-bio]", editProfile);
    q("[data-pf-up]", () => { if (!window.vcAccount) return; const a = accState(); if (a.plan && a.plan !== "free" && vcAccount.openManage) vcAccount.openManage(); else vcAccount.openPlans(); });
    // the plan's renewal line arrives from the server after Me is drawn: only the text changes
    if (window.vcAccount && vcAccount.planStatus && root.querySelector("[data-pf-planline]") && accState().plan && accState().plan !== "free") vcAccount.planStatus().then(() => { const l = root.querySelector("[data-pf-planline]"); if (l && vcAccount.planLine()) l.textContent = shortLine(vcAccount.planLine()); });
  }
  function jumpTo(id) {
    const it = pages.flicks && pages.flicks.querySelector(`.fl-item[data-id="${id}"]`);
    if (it) it.scrollIntoView({ block: "start", behavior: "instant" });
  }
  // someone else's profile slides in over Flicks; swipe right or Back closes it
  /* 0.138.0 (admin 2026-12-16: "can't see followers and following lists"): tap Followers or Following for the people.
     A page over the profile (Back closes it), each row opens that person's profile. */
  function openFollows(who, kind) {
    const D = DATA(), p = page("follows");
    if (p.hidden) { try { history.pushState(Object.assign({}, history.state, { fol: 1 }), ""); } catch (e) {} }
    p.classList.add("sh-prof", "sh-fol");
    const tabs = [["followers", "Followers"], ["following", "Following"]];
    p.innerHTML = `<header class="sh-bar3"><button type="button" class="sh-ic" data-fol-back aria-label="Back">${IC.back}</button><b>${esc(who.handle ? "@" + who.handle : who.name || "")}</b><span class="sh-ic-gap"></span></header>
      <div class="pf-tabs" role="tablist">${tabs.map(([k, n]) => `<button type="button" role="tab" class="pf-tab${k === kind ? " on" : ""}" aria-selected="${k === kind}" data-fol-tab="${k}">${n}</button>`).join("")}</div>
      <div class="sh-body fol-list" data-fol-out><p class="pf-empty">Loading</p></div>`;
    p.hidden = false;
    requestAnimationFrame(() => p.classList.add("in"));
    const out = p.querySelector("[data-fol-out]");
    const show = async (k) => {
      kind = k;
      p.querySelectorAll("[data-fol-tab]").forEach((t) => { const on = t.dataset.folTab === k; t.classList.toggle("on", on); t.setAttribute("aria-selected", String(on)); });
      out.innerHTML = '<p class="pf-empty">Loading</p>';
      let l = [];
      try { l = D && D.followList && who.id ? await D.followList(who.id, k) : []; } catch (e) { if (kind === k) out.innerHTML = `<p class="pf-empty">${esc(e.message)}</p>`; return; }
      if (kind !== k || !p.isConnected) return;
      out.innerHTML = l.length ? l.map((u) => {
        const off = u.official || u.id === "ethlenos", nm = off ? OFFICIAL.name : u.name || "@" + u.handle;
        return `<button type="button" class="sr-user" data-fol-user="${esc(u.id)}">${avatar({ name: nm, handle: u.handle, avatar: u.avatar, official: off }, "sh-av-sm")}<span><b>${esc(nm)}${off ? IC.check : ""}</b><i>@${esc(u.handle || "")}${u.me ? " · You" : ""}</i></span></button>`;
      }).join("") : `<p class="pf-empty">${k === "followers" ? "No followers yet." : "Not following anyone yet."}</p>`;
      out.querySelectorAll("[data-fol-user]").forEach((b) => b.addEventListener("click", () => {
        const u = l.find((x) => String(x.id) === b.dataset.folUser); if (!u) return;
        closeFollows(true);
        if (u.me) { openTab("me"); return; }
        openProfile(u.official || u.id === "ethlenos" ? OFFICIAL : { id: u.id, handle: u.handle, name: u.name || "@" + u.handle, avatar: u.avatar });
      }));
    };
    p.querySelectorAll("[data-fol-tab]").forEach((t) => t.addEventListener("click", () => show(t.dataset.folTab)));
    p.querySelector("[data-fol-back]").addEventListener("click", () => (history.state && history.state.fol ? history.back() : closeFollows()));
    show(kind);
  }
  function closeFollows(now) {
    const p = pages.follows;
    if (!p || p.hidden) return;
    if (history.state && history.state.fol) { try { history.replaceState(Object.assign({}, history.state, { fol: 0 }), ""); } catch (e) {} }
    p.classList.remove("in");
    const done = () => { p.hidden = true; p.innerHTML = ""; };
    if (now) done(); else setTimeout(done, 240);
  }
  window.addEventListener("popstate", () => { if (pages.follows && !pages.follows.hidden && !(history.state && history.state.fol)) closeFollows(); });
  function openProfile(who) {
    pauseFlicks(); profWho = who;
    const p = page("profile");
    if (p.hidden) { try { history.pushState({ tab: tab, prof: 1 }, ""); } catch (e) {} }
    p.classList.add("sh-prof");
    p.innerHTML = `<header class="sh-bar3"><button type="button" class="sh-ic" data-pf-back aria-label="Back">${IC.back}</button><b>${esc(who.name)}</b><span class="sh-ic-gap"></span></header><div class="sh-body pf">${profileHTML(who, false)}</div>`;
    p.hidden = false;
    requestAnimationFrame(() => p.classList.add("in"));
    p.querySelector("[data-pf-back]").addEventListener("click", () => (history.state && history.state.prof ? history.back() : closeProfile()));
    let sx = 0;
    p.ontouchstart = (e) => { sx = e.touches[0].clientX; };
    p.ontouchend = (e) => { if (e.changedTouches[0].clientX - sx > 80) closeProfile(); };
    wireProfile(p, who, false);
  }
  /* 0.113.0 (admin: "add a notifications thing so people can be notified of things like approved templates, flicks
     liked, and more"): the inbox. The server writes them (a reply to my comment, a like on my comment, my template or
     idea answered, and for the admin each template and idea sent in); a red dot on Me while one is unread. */
  let unread = 0, unreadT = 0;
  const NI = { reply: "send", comment_like: "heart", template_approved: "check", template_declined: "x", idea_approved: "check", idea_rejected: "x", template_submitted: "tpls", idea_submitted: "tpls" };
  function paintUnread() {
    const me = bar.querySelector('[data-tab="me"]');
    if (me) { let d = me.querySelector(".sh-badge"); if (!d) { d = document.createElement("i"); d.className = "sh-badge"; me.appendChild(d); } d.hidden = !unread; me.setAttribute("aria-label", unread ? "Me, " + unread + " new" : "Me"); }
    const dot = pages.me && pages.me.querySelector(".sh-bell .sh-dot"); if (dot) dot.hidden = !unread;
  }
  function checkUnread() {
    clearTimeout(unreadT);
    const D = DATA();
    if (!D || !D.notifUnread || !accState().signedIn) { unread = 0; paintUnread(); return; }
    D.notifUnread().then((n) => { unread = n; paintUnread(); });
    unreadT = setTimeout(checkUnread, document.hidden ? 300000 : 60000);
  }
  setTimeout(checkUnread, 3000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkUnread(); });
  function openInbox() {
    pauseFlicks();
    const p = page("profile");
    if (p.hidden) { try { history.pushState({ tab: tab, prof: 1 }, ""); } catch (e) {} }
    p.classList.add("sh-prof");
    p.innerHTML = `<header class="sh-bar3"><button type="button" class="sh-ic" data-pf-back aria-label="Back">${IC.back}</button><b>Notifications</b><span class="sh-ic-gap"></span></header><div class="sh-body nt" data-nt><p class="pf-empty">Loading</p></div>`;
    p.hidden = false;
    requestAnimationFrame(() => p.classList.add("in"));
    p.querySelector("[data-pf-back]").addEventListener("click", () => (history.state && history.state.prof ? history.back() : closeProfile()));
    const box = p.querySelector("[data-nt]"), D = DATA();
    if (!D || !D.notifications) { box.innerHTML = '<p class="pf-empty">Notifications need the online app.</p>'; return; }
    D.notifications().then((list) => {
      if (!box.isConnected) return;
      box.innerHTML = list.length ? `<ul class="nt-list">${list.map((n) => `<li><button type="button" class="nt-row${n.read_at ? "" : " is-new"}" data-nt-id="${n.id}"><span class="nt-ic nt-${esc(n.kind)}">${IC[NI[n.kind]] || IC.bell}</span><span class="nt-tx"><b>${esc(n.title)}</b>${n.body ? `<span>${esc(n.body)}</span>` : ""}<i>${esc(wkWhen(Date.parse(n.at)))}</i></span></button></li>`).join("")}</ul>`
        : `<div class="sh-empty"><span class="sh-empty-ic">${IC.bell}</span><b>No notifications yet</b><p>Replies, likes on your comments and answers about your templates show up here.</p></div>`;
      box.querySelectorAll("[data-nt-id]").forEach((b) => b.addEventListener("click", () => {
        const n = list.find((x) => String(x.id) === b.dataset.ntId), l = (n && n.link) || {};
        closeProfile(true);
        if (l.flick) { openTab("flicks"); setTimeout(() => jumpTo(l.flick), 120); }
        else if (l.admin && window.EthAdmin) EthAdmin.open();
        else if (l.template && window.EthMake) EthMake.load().then(() => window.vcAutoTemplates && vcAutoTemplates("u-" + l.template));
        else if (l.idea && window.EthMake) EthMake.open();
      }));
      if (list.some((n) => !n.read_at)) D.notifRead(null).then(() => { unread = 0; paintUnread(); });
    }).catch((e) => { if (box.isConnected) box.innerHTML = `<div class="mv-alert" role="alert"><p><b>${esc(e.message)}</b></p></div>`; });
  }
  function closeProfile(now, fromPop) {
    const p = pages.profile;
    if (!p || p.hidden) return;
    if (fromPop !== true && history.state && history.state.prof) { try { history.replaceState({ tab: tab }, ""); } catch (e) {} }
    p.classList.remove("in");
    const done = () => { p.hidden = true; p.innerHTML = ""; };
    if (now) done(); else setTimeout(done, 240);
    if (!now && tab === "flicks") renderFlicks();
  }

  /* Edit profile: photo, name, username, bio, saved to the server. 0.105.14: the photo can be changed or removed
     (cropped by the person in cropPhoto, a 400 px square JPEG, uploaded only on Save) and a username is required (unique on the server). */
  /* 0.105.15 (admin: cropping is expected): after a photo is picked, a full-screen crop step. Drag to move,
     pinch / the slider / the wheel / + and - to zoom, arrows to nudge; the photo always fills the frame.
     Done makes a 400 px square JPEG of what is inside the frame; Cancel (or Escape) keeps the old photo.
     Resolves with the Blob, or null when cancelled. */
  function cropPhoto(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That picture couldn't be read. Try a JPEG or PNG.")); };
      img.onload = () => {
        const iw = img.naturalWidth, ih = img.naturalHeight;
        if (!iw || !ih) { URL.revokeObjectURL(url); return reject(new Error("That picture couldn't be read.")); }
        const ov = document.createElement("div");
        ov.className = "pf-crop"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Crop your photo");
        ov.innerHTML = `<header class="pf-crop-bar"><button type="button" class="pf-crop-tx" data-c-no>Cancel</button><b>Move and scale</b><button type="button" class="pf-crop-tx pf-crop-ok" data-c-ok>Done</button></header>
          <div class="pf-crop-stage"><div class="pf-crop-frame" tabindex="0" aria-label="Photo. Drag or use the arrow keys to move it, plus and minus to zoom."><img alt="" draggable="false" src="${url}"></div></div>
          <label class="pf-crop-zoom"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="m4 17 5-5 4 4 2.5-2.5L20 18"/></svg><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="m4 17 5-5 4 4 2.5-2.5L20 18"/></svg></label>`;
        document.body.appendChild(ov);
        requestAnimationFrame(() => ov.classList.add("in"));
        const frame = ov.querySelector(".pf-crop-frame"), pic = frame.querySelector("img"), range = ov.querySelector("input");
        let S = 0, base = 1, z = 1, x = 0, y = 0;
        const clamp = () => { const k = base * z, W = iw * k, H = ih * k; x = Math.min(0, Math.max(S - W, x)); y = Math.min(0, Math.max(S - H, y)); };
        const paint = () => { const k = base * z; pic.style.width = iw * k + "px"; pic.style.height = ih * k + "px"; pic.style.transform = `translate(${x}px, ${y}px)`; range.value = String(z); };
        const zoomTo = (nz, fx, fy) => {   // keep the point (fx, fy) inside the frame where it is
          nz = Math.min(4, Math.max(1, nz));
          if (fx == null) { fx = S / 2; fy = S / 2; }
          x = fx - (fx - x) * (nz / z); y = fy - (fy - y) * (nz / z); z = nz; clamp(); paint();
        };
        const fit = () => {   // size the frame; keep the same part of the photo in view
          const oldS = S, cx = S ? (S / 2 - x) / (base * z) : iw / 2, cy = S ? (S / 2 - y) / (base * z) : ih / 2;
          S = frame.clientWidth; base = S / Math.min(iw, ih);
          x = S / 2 - cx * base * z; y = S / 2 - cy * base * z; clamp(); paint();
          return oldS;
        };
        fit();
        const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; if (ro) ro.observe(frame);
        // drag and pinch
        const pts = new Map(); let last = null;
        const local = (e) => { const r = frame.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        const mid = () => { const a = [...pts.values()]; return a.length > 1 ? { cx: (a[0][0] + a[1][0]) / 2, cy: (a[0][1] + a[1][1]) / 2, d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) } : { cx: a[0][0], cy: a[0][1], d: 0 }; };
        frame.addEventListener("pointerdown", (e) => { try { frame.setPointerCapture(e.pointerId); } catch (_) { /* not a live pointer */ } pts.set(e.pointerId, local(e)); last = mid(); e.preventDefault(); });
        frame.addEventListener("pointermove", (e) => {
          if (!pts.has(e.pointerId)) return;
          pts.set(e.pointerId, local(e)); const m = mid();
          if (last) { x += m.cx - last.cx; y += m.cy - last.cy; if (m.d && last.d) zoomTo(z * (m.d / last.d), m.cx, m.cy); else { clamp(); paint(); } }
          last = m;
        });
        const up = (e) => { pts.delete(e.pointerId); last = pts.size ? mid() : null; };
        frame.addEventListener("pointerup", up); frame.addEventListener("pointercancel", up);
        frame.addEventListener("wheel", (e) => { e.preventDefault(); const [fx, fy] = local(e); zoomTo(z * Math.exp(-e.deltaY * 0.0015), fx, fy); }, { passive: false });
        range.addEventListener("input", () => zoomTo(parseFloat(range.value)));
        const finish = (blob) => {
          if (ro) ro.disconnect(); document.removeEventListener("keydown", key, true);
          ov.classList.remove("in"); setTimeout(() => { ov.remove(); URL.revokeObjectURL(url); }, 220);
          resolve(blob);
        };
        const key = (e) => {
          if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(null); return; }
          if (document.activeElement !== frame) return;
          const step = e.shiftKey ? 40 : 10, mv = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
          if (mv) { x += mv[0]; y += mv[1]; clamp(); paint(); e.preventDefault(); }
          else if (e.key === "+" || e.key === "=") { zoomTo(z * 1.1); e.preventDefault(); }
          else if (e.key === "-") { zoomTo(z / 1.1); e.preventDefault(); }
        };
        document.addEventListener("keydown", key, true);
        ov.querySelector("[data-c-no]").addEventListener("click", () => finish(null));
        ov.querySelector("[data-c-ok]").addEventListener("click", () => {
          const k = base * z, out = 400, cv = document.createElement("canvas"); cv.width = cv.height = out;
          const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, out, out);
          g.imageSmoothingQuality = "high";
          g.drawImage(img, -x / k, -y / k, S / k, S / k, 0, 0, out, out);
          cv.toBlob((b) => { if (b) finish(b); else { finish(null); reject(new Error("That picture couldn't be read.")); } }, "image/jpeg", 0.88);
        });
        frame.focus({ preventScroll: true });
      };
      img.src = url;
    });
  }
  function editProfile() {
    const a = accState(), pr = a.profile || {};
    const D = DATA();
    const sh = document.createElement("div");
    sh.className = "fl-sheet sh-edit"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Edit profile");
    sh.innerHTML = `<form class="fl-sheet-box pf-form"><header class="fl-sheet-head"><b>Edit profile</b><button type="button" class="fl-sheet-x" aria-label="Close">${IC.x}</button></header>
      <div class="pf-photo"><span class="pf-photo-av">${avatar({ name: pr.name || a.email, handle: pr.handle, avatar: pr.avatar_url }, "sh-av-lg")}</span>
        <span class="pf-photo-acts"><button type="button" class="sh-btn sh-btn-soft" data-pf-pick>Change photo</button><button type="button" class="pf-photo-rm" data-pf-rm${pr.avatar_url ? "" : " hidden"}>Remove photo</button></span>
        <input type="file" accept="${(window.vcGalleryAccept || ((a) => a))("image/*")}" data-pf-file hidden></div>
      <label>Name<input name="name" maxlength="40" value="${esc(pr.name || "")}" autocomplete="name"></label>
      <label>Username<span class="pf-at"><i>@</i><input name="handle" maxlength="24" value="${esc(pr.handle || "")}" autocapitalize="none" autocomplete="username" spellcheck="false"></span></label>
      <label>Bio<textarea name="bio" maxlength="160" rows="3">${esc(pr.bio || "")}</textarea></label>
      <p class="pf-err" role="alert"></p>
      <button type="submit" class="sh-btn sh-wide">Save</button></form>`;
    document.body.appendChild(sh);
    requestAnimationFrame(() => sh.classList.add("in"));
    const close = () => { sh.classList.remove("in"); setTimeout(() => sh.remove(), 260); };
    sh.querySelector(".fl-sheet-x").addEventListener("click", close);
    sh.addEventListener("click", (e) => { if (e.target === sh) close(); });
    let pic;   // undefined: unchanged, a Blob: new picture, null: removed
    const err = sh.querySelector(".pf-err"), file = sh.querySelector("[data-pf-file]"), rm = sh.querySelector("[data-pf-rm]");
    const showPic = (src) => { sh.querySelector(".pf-photo-av").innerHTML = avatar({ name: sh.querySelector("form").name.value || pr.name || a.email, handle: pr.handle, avatar: src || "" }, "sh-av-lg"); };
    sh.querySelector("[data-pf-pick]").addEventListener("click", () => file.click());
    file.addEventListener("change", async () => {
      const f0 = file.files && file.files[0]; file.value = "";
      if (!f0) return;
      if (!/^image\//.test(f0.type || "image/")) { err.textContent = "Choose a picture."; return; }
      try {
        const cut = await cropPhoto(f0); if (!cut) return;   // cancelled: keep what was there
        pic = cut; err.textContent = "";
        const prev = URL.createObjectURL(pic); showPic(""); const box = sh.querySelector(".pf-photo-av .sh-av");
        box.classList.add("has-pic"); box.innerHTML = `<img class="sh-av-pic" src="${prev}" alt="">`;
        rm.hidden = false;
      } catch (x) { err.textContent = x.message; }
    });
    rm.addEventListener("click", () => { pic = null; showPic(""); rm.hidden = true; });
    sh.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, save = f.querySelector('[type="submit"]');
      const handle = f.handle.value.trim().toLowerCase().replace(/^@/, "");
      if (!handle) { err.textContent = "Choose a username. It's how people tell you apart."; return; }
      if (!/^[a-z0-9_.]{3,24}$/.test(handle)) { err.textContent = "Usernames are 3 to 24 letters, numbers, dots or underscores."; return; }
      if (!D || !D.saveProfile) { err.textContent = "Profiles need the live site."; return; }
      save.disabled = true; err.textContent = "";
      try {
        let avatarUrl;
        if (pic) avatarUrl = await D.uploadAvatar(pic);
        else if (pic === null) avatarUrl = null;
        await D.saveProfile({ handle, name: f.name.value.trim(), bio: f.bio.value.trim(), avatar: avatarUrl });
        if (pic !== undefined && D.cleanAvatars) D.cleanAvatars(avatarUrl || "");
        if (window.vcAccount && vcAccount.reload) await vcAccount.reload();
        close(); renderMe();
      } catch (x) { err.textContent = x.message || "Couldn't save. Try again."; save.disabled = false; }
    });
  }

  /* the gear in the corner: everything about the account, one list */
  function openGear() {
    const a = accState();
    const sh = document.createElement("div");
    sh.className = "fl-sheet sh-gear"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Settings and account");
    sh.innerHTML = `<div class="fl-sheet-box"><header class="fl-sheet-head"><b>Settings and account</b><button type="button" class="fl-sheet-x" aria-label="Close">${IC.x}</button></header>
      <div class="sh-group">
        ${a.signedIn ? `<button type="button" class="sh-row" data-g="acc"><span>Account</span><span class="sh-val">${esc(a.email || "")}</span></button>` : `<button type="button" class="sh-row" data-g="in"><span>Sign in</span>${IC.chev}</button>`}
        ${a.unlimited ? `<div class="sh-row sh-static"><span>Tokens</span><b>Unlimited</b></div>` : `<button type="button" class="sh-row" data-g="plans"><span>Plan</span><span class="sh-val">${esc(window.vcAccount && vcAccount.planName ? vcAccount.planName() : "Free")}</span>${IC.chev}</button>`}
      </div>
      <div class="sh-group">
        <button type="button" class="sh-row" data-g="settings"><span>Settings</span>${IC.chev}</button>
        <button type="button" class="sh-row" data-g="theme" role="switch" aria-checked="${document.body.classList.contains("dark")}"><span>Dark mode</span><i class="sh-sw" aria-hidden="true"></i></button>
      </div>
      <div class="sh-group" data-g-admin hidden><button type="button" class="sh-row" data-g="admin"><span>Admin</span>${IC.chev}</button></div>
      ${a.signedIn ? `<div class="sh-group">
        <button type="button" class="sh-row" data-g="out"><span>Sign out</span></button>
        <button type="button" class="sh-row sh-danger" data-g="del"><span>Delete account</span></button>
      </div>` : ""}</div>`;
    document.body.appendChild(sh);
    requestAnimationFrame(() => sh.classList.add("in"));
    let unHist = null;
    // a row that opens another page waits for Back to land first, so that page keeps its own history entry
    const close = (then) => { const pop = then === true; if (pop) then = null; if (unHist) unHist(pop); unHist = null; sh.classList.remove("in"); setTimeout(() => { sh.remove(); if (typeof then === "function") then(); }, 200); };
    unHist = backCloses(sh, close);
    sh.querySelector(".fl-sheet-x").addEventListener("click", () => close());
    sh.addEventListener("click", (e) => { if (e.target === sh) close(); });
    // 0.111.0 Admin shows only when the server says this is the admin
    if (a.signedIn && window.vcAccount && vcAccount.isAdmin) vcAccount.isAdmin().then((yes) => { const g = sh.querySelector("[data-g-admin]"); if (g) g.hidden = !yes; });
    sh.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => {
      const g = b.dataset.g;
      if (g === "theme") { const t = document.querySelector("[data-theme-toggle]"); if (t) t.click(); b.setAttribute("aria-checked", String(document.body.classList.contains("dark"))); return; }
      close(() => {
        if (g === "acc" || g === "in") { if (window.vcAccount) vcAccount.openAccount(); }
        else if (g === "plans") { if (window.vcAccount) { const p = accState().plan; if (p && p !== "free" && vcAccount.openManage) vcAccount.openManage(); else vcAccount.openPlans(); } }   // 0.145.0: a paid plan opens Manage
        else if (g === "settings") { const s = $("settingsBtn"); if (s) s.click(); }
        else if (g === "out") { if (window.vcAccount) vcAccount.signOut(); }
        else if (g === "del") { if (window.vcAccount) vcAccount.deleteAccount(); }
        else if (g === "admin") { if (window.EthAdmin) EthAdmin.open(); }
      });
    }));
  }

  // 0.140.0 Home's title in the app is the same friendly line as Work's, never the website's tagline
  setTimeout(() => greeting().then((g) => { const h = document.querySelector("[data-app-hi]"); if (h && g && g.nudge) h.textContent = g.nudge; }).catch(() => {}), 0);
  /* ── Work: a greeting for the time of day, what you are making, templates to try, one big Create ── */
  let greet = null;
  async function greeting() {
    if (greet && greet.h === new Date().getHours() && greet.nm === ((accState().profile || {}).name || "").trim().split(/\s+/)[0]) return greet;
    let all = null;
    try {
      const r = await fetch("next/greetings.json.gz");
      const buf = await r.arrayBuffer();
      const u = new Uint8Array(buf);
      // the server may already have unpacked it; a gzip file starts with 1f 8b
      const text = u[0] === 0x1f && u[1] === 0x8b ? await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text() : new TextDecoder().decode(u);
      all = JSON.parse(text);
    } catch (e) { all = null; }
    const h = new Date().getHours();   // the phone's own clock, so the person's own time zone
    /* 0.105.1 (admin): a greeting for the time of day only when location is on; otherwise one of the lines that
       fit any time. Only reads the setting: the app never asks for location just to say hello. */
    let located = false;
    try { located = !!(navigator.permissions && (await navigator.permissions.query({ name: "geolocation" })).state === "granted"); } catch (e) { located = false; }
    const key = !all ? null : located ? Object.keys(all).find((k) => k !== "any" && h >= all[k].from && h < all[k].to) : (all.any ? "any" : null);
    const set = key ? all[key] : { open: ["Welcome back"], nudge: ["What are we making?"] };
    const pick = (l) => l[Math.floor(Math.random() * l.length)];
    // 0.105.5 (admin): the name they set, never "creator"; with no name, ", {name}" goes
    const nm = ((accState().profile || {}).name || "").trim().split(/\s+/)[0];
    const withName = (t) => (nm ? t.replace("{name}", nm) : t.replace(/,? ?{name}/, ""));
    greet = { h, located, nm, open: withName(pick(set.open)), nudge: withName(pick(set.nudge)) };
    return greet;
  }
  /* Project rows (0.106.4), shared by Work and New project: picture, name, how the project was started
     (Auto clip, Auto template, Captions, Manual), the date right of a hairline. o.limit shows that many with a More
     button under them; o.onOpen runs once a project has opened. Resolves to how many projects there are. */
  const WK_KIND = { auto: "Auto clip", autotpl: "Template", template: "Manual", captions: "Captions", designer: "Manual", manual: "Manual" };   // 0.111.0: the old templates are gone; their projects read as Manual
  /* 0.108.1: when a project was last touched, the way people say it: Just now, 5 min ago, today's time,
     Yesterday, then the date. (It was a bare clock time, which says nothing about which day.) */
  const wkWhen = (t) => {
    const d = new Date(t), now = new Date(), mins = Math.floor((now - d) / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return mins + " min ago";
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return "Yesterday";
    return d.toLocaleDateString([], { day: "numeric", month: "short", year: d.getFullYear() === now.getFullYear() ? undefined : "2-digit" });
  };
  const wkLen = (sec) => { sec = Math.max(0, Math.round(sec || 0)); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); };
  const WK_DOTS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  /* The row's own menu (0.108.1): Rename, Duplicate, Delete, on the three dots at the end of every project.
     Delete asks once more inside the menu. Closed by a tap anywhere else, Escape, or a scroll. */
  let wkMenuEl = null;
  function wkMenuClose() {
    if (!wkMenuEl) return;
    const m = wkMenuEl; wkMenuEl = null;
    m.remove();
    document.removeEventListener("pointerdown", wkMenuOut, true);
    document.removeEventListener("keydown", wkMenuKey, true);
    window.removeEventListener("scroll", wkMenuClose, true);
    if (m._from && m._from.isConnected) { m._from.setAttribute("aria-expanded", "false"); }
  }
  /* 0.189.0: a tap on the ⋯ that opened the menu is not "outside"; that tap closes it (below) instead of the
     menu shutting on touch-down and opening again on the click */
  function wkMenuOut(e) { if (wkMenuEl && !wkMenuEl.contains(e.target) && !(wkMenuEl._from && wkMenuEl._from.contains(e.target))) wkMenuClose(); }
  function wkMenuKey(e) {
    if (!wkMenuEl) return;
    if (e.key === "Escape") { e.stopPropagation(); const f = wkMenuEl._from; wkMenuClose(); if (f && f.isConnected) f.focus(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = Array.from(wkMenuEl.querySelectorAll("button")), i = items.indexOf(document.activeElement);
      items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
    }
  }
  function wkMenu(from, items) {
    if (wkMenuEl && wkMenuEl._from === from) { wkMenuClose(); return; }
    wkMenuClose();
    const m = document.createElement("div");
    m.className = "wk-menu"; m.setAttribute("role", "menu"); m._from = from;
    items.forEach((it) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "wk-mi" + (it.danger ? " is-danger" : ""); b.setAttribute("role", "menuitem"); b.textContent = it.label;
      b.addEventListener("click", () => {
        if (it.confirm && !b.classList.contains("sure")) { b.classList.add("sure"); b.textContent = it.confirm; return; }
        wkMenuClose(); it.run();
      });
      m.appendChild(b);
    });
    document.body.appendChild(m);
    const r = from.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + "px";
    m.style.top = (r.bottom + h + 8 > window.innerHeight ? Math.max(8, r.top - h - 4) : r.bottom + 4) + "px";
    from.setAttribute("aria-expanded", "true");
    wkMenuEl = m;
    setTimeout(() => {
      if (wkMenuEl !== m) return;
      document.addEventListener("pointerdown", wkMenuOut, true);
      document.addEventListener("keydown", wkMenuKey, true);
      window.addEventListener("scroll", wkMenuClose, true);
      const first = m.querySelector("button"); if (first) first.focus({ preventScroll: true });
    }, 0);
  }
  // a small box that asks for the project's new name
  function wkAskName(cur) {
    return new Promise((resolve) => {
      const w = document.createElement("div");
      w.className = "wk-ask";
      w.innerHTML = `<form class="wk-ask-box" role="dialog" aria-modal="true" aria-label="Rename project"><h3>Rename project</h3>
        <input type="text" class="wk-ask-in" maxlength="80" spellcheck="false" autocomplete="off" aria-label="Project name">
        <div class="wk-ask-row"><button type="button" class="wk-ask-btn" data-no>Cancel</button><button type="submit" class="wk-ask-btn is-main">Save</button></div></form>`;
      const inp = w.querySelector("input");
      inp.value = cur || "";
      const done = (v) => { document.removeEventListener("keydown", key, true); w.remove(); resolve(v); };
      const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); done(null); } };
      w.addEventListener("pointerdown", (e) => { if (e.target === w) done(null); });
      w.querySelector("[data-no]").addEventListener("click", () => done(null));
      w.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); done(inp.value.trim() || "Untitled"); });
      document.addEventListener("keydown", key, true);
      document.body.appendChild(w);
      requestAnimationFrame(() => { w.classList.add("in"); inp.focus(); inp.select(); });
    });
  }
  const wkRow = (o) => `<button type="button" class="wk-row" ${o.attr}><span class="wk-pic">${o.pic ? `<img src="${o.pic}" alt="" loading="lazy">` : IC.work}${o.live ? '<span class="wk-live" aria-hidden="true"></span>' : ""}</span>
      <span class="wk-tx"><b>${esc(o.name)}</b><i>${o.meta}</i>${o.under ? `<i class="wk-under">${esc(o.right)}</i>` : ""}</span><span class="wk-when">${esc(o.right)}</span></button>`;
  const wkMore = (n) => `<button type="button" class="wk-more" data-w-more><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/></svg><span>More</span><i>${n}</i></button>`;
  /* 0.112.0 (admin: "in the work page, there's a new section called your templates"): the templates I made,
     private or published, with where each stands, and Make a template first */
  const TPL_STATE = (r) => (r.official ? "Official" : r.review === "pending" ? "In review" : r.visibility === "public" ? "Published" : "Private");
  function paintMine(box) {
    if (!box) return;
    const E = window.EthAutoTemplates;
    const mine = E && E.made ? E.made().filter((t) => t.row && t.row.mine && t.uid !== "draft") : [];
    box.innerHTML = `<button type="button" class="wk-row wk-make" data-w-make><span class="wk-pic">${IC.tpls}</span><span class="wk-tx"><b>Make a template<span class="eth-beta">Beta</span></b><i>Build one, suggest one, or remix one</i></span></button>` +
      mine.map((t) => `<div class="wk-item">` + wkRow({ attr: `data-w-mt="${esc(t.id)}"`, pic: "", name: t.name, meta: esc((t.base === "talk" ? "Talking video" : "Ranking board") + " · " + TPL_STATE(t.row)), right: wkWhen(Date.parse(t.row.updated_at) || 0) }) +
        `<button type="button" class="wk-dots" data-w-mtm="${esc(t.id)}" aria-haspopup="menu" aria-expanded="false" aria-label="More for ${esc(t.name)}">${WK_DOTS}</button></div>`).join("");
    box.querySelector("[data-w-make]").addEventListener("click", () => window.EthMake && EthMake.open());
    box.querySelectorAll("[data-w-mt]").forEach((b) => b.addEventListener("click", () => window.vcAutoTemplates && vcAutoTemplates(b.dataset.wMt)));
    box.querySelectorAll("[data-w-mtm]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      if (wkMenuEl && wkMenuEl._from === b) { wkMenuClose(); return; }
      const t = E.get(b.dataset.wMtm), row = b.closest(".wk-item");
      if (!t) return;
      wkMenu(b, [
        { label: "Use", run: () => window.vcAutoTemplates && vcAutoTemplates(t.id) },
        { label: "Edit", run: () => window.EthMake && EthMake.open("edit", t) },
        { label: "Remix", run: () => window.EthMake && EthMake.open("remix", t) },
        { label: "Delete", danger: true, confirm: "Delete for good?", run: () => { if (row) row.classList.add("going"); EthMake.remove(t).then((ok) => { if (!ok && row) row.classList.remove("going"); paintMine(box); }); } }
      ]);
    }));
  }
  document.addEventListener("eth-templates", () => {
    const b = document.querySelector("[data-w-mine]"); if (b && b.isConnected) paintMine(b);
    const t = pages.me && pages.me.querySelector('[data-pf-p="t"]'); if (t && t.isConnected) { const a = accState(); pfTemplates(t, { id: a.id }, true); }
  });

  function paintProjects(box, o) {
    o = o || {};
    const none = o.empty ? '<p class="wk-empty">Your edits show up here.</p>' : "";
    if (!box || !window.vcProjects) { if (box) box.innerHTML = none; return Promise.resolve(0); }
    /* 0.122.1: the list is the signed-in account's (vcProjects.list keeps to it). What this box remembers (the
       backed-up rows, More, Edit) is kept for one owner only, and forgotten when the account changes. */
    const who = vcProjects.owner ? vcProjects.owner() : "guest";
    if (box._owner !== who) { box._owner = who; box._cloud = null; box._cloudAsked = false; box._all = false; box._edit = false; }
    box._o = o;
    return vcProjects.list().then((local) => {
      /* 0.112.0: projects kept in the account's backup but not on this device are listed too (Backed up); opening
         one downloads it. Asked once per list, after the device's own rows are painted. */
      if (!box._cloudAsked && vcProjects.cloud) {
        box._cloudAsked = true;
        vcProjects.cloud().then((rows) => { if (box._owner !== who) return; if (rows && rows.length && box.isConnected) { box._cloud = rows; paintProjects(box, o); } }).catch(() => {});
      }
      const list = local.concat((box._cloud || []).filter((r) => !local.some((x) => x.pid === r.pid))).sort((a, b) => b.at - a.at);
      if (!box.isConnected) return list.length;
      const cur = vcProjects.current(), busy = vcProjects.working();
      const show = o.limit && !box._all ? list.slice(0, o.limit) : list;
      /* 0.106.7 (admin: "allow users to delete their projects"): Edit beside the heading turns every row's date
         into a red Delete. Delete asks once more ("Delete?") and a second tap removes the project, its footage
         copies and its history from this device. The project the AI is editing right now can't be deleted. */
      const h = box.previousElementSibling && box.previousElementSibling.classList.contains("wk-h") ? box.previousElementSibling : null;
      if (!list.length) box._edit = false;
      if (h) {
        let eb = h.querySelector("[data-w-edit]");
        if (!eb) { eb = document.createElement("button"); eb.type = "button"; eb.className = "wk-edit"; eb.dataset.wEdit = ""; h.appendChild(eb); eb.addEventListener("click", () => { box._edit = !box._edit; paintProjects(box, o); }); }
        eb.hidden = !list.length;
        eb.textContent = box._edit ? "Done" : "Edit";
        eb.setAttribute("aria-pressed", String(!!box._edit));
      }
      const editing = !!box._edit;
      box.classList.toggle("is-editing", editing);
      box.innerHTML = list.length ? show.map((x) => {
        const live = busy && x.pid === cur;
        // what it is, how many clips, how long: enough to tell two projects apart without opening them
        const facts = [WK_KIND[x.kind] || (x.auto ? WK_KIND.auto : WK_KIND.manual)];
        if (x.clips > 0) facts.push(x.clips + (x.clips === 1 ? " clip" : " clips"));
        if (x.seconds > 0.5) facts.push(wkLen(x.seconds));
        if (x.cloud) facts.splice(1, facts.length, "Backed up");
        if (window.EthTeam && EthTeam.shared(x.pid)) facts.push("Shared with team");
        const meta = live ? '<span class="wk-now">AI is editing</span>' : esc(facts.join(" · "));
        if (editing) return `<div class="wk-row is-edit"><span class="wk-pic">${x.thumb ? `<img src="${x.thumb}" alt="" loading="lazy">` : IC.work}</span>
          <span class="wk-tx"><b>${esc(x.name || "Untitled")}</b><i>${meta}</i></span>${live ? '<span class="wk-when">Working</span>' : `<button type="button" class="wk-del" data-w-del="${esc(x.pid)}" aria-label="Delete ${esc(x.name || "Untitled")}">Delete</button>`}</div>`;
        return `<div class="wk-item">` + wkRow({ attr: `data-w-pid="${esc(x.pid)}"`, pic: x.thumb, name: x.name || "Untitled", live, meta, right: wkWhen(x.at), under: true }) +
          `<button type="button" class="wk-dots" data-w-menu="${esc(x.pid)}" data-name="${esc(x.name || "Untitled")}" aria-haspopup="menu" aria-expanded="false" aria-label="More for ${esc(x.name || "Untitled")}"${live ? " disabled" : ""}>${WK_DOTS}</button></div>`;
      }).join("") + (show.length < list.length ? wkMore(list.length - show.length) : "") : none;
      box.querySelectorAll("[data-w-pid]").forEach((b) => b.addEventListener("click", () => { openingRow(b, () => vcProjects.open(b.dataset.wPid)).then((ok) => { if (!ok) return; if (o.onOpen) o.onOpen(ok); if (window.vcWatch && vcProjects.working()) vcWatch.enter(); }); }));   // an edit the AI is still making opens on the watch page
      const again = () => paintProjects(box, o).then((n) => { if (o.onCount) o.onCount(n); });
      box.querySelectorAll("[data-w-menu]").forEach((b) => b.addEventListener("click", (e) => {
        e.stopPropagation();
        if (wkMenuEl && wkMenuEl._from === b) { wkMenuClose(); return; }
        const pid = b.dataset.wMenu, row = b.closest(".wk-item");
        wkMenu(b, [
          { label: "Rename", run: () => wkAskName(b.dataset.name).then((name) => { if (name == null || name === b.dataset.name) return; Promise.resolve(vcProjects.rename(pid, name)).then(again); }) },
          { label: "Duplicate", run: () => { if (row) row.classList.add("busy"); Promise.resolve(vcProjects.duplicate(pid)).then((ok) => { if (ok && box._all !== true && o.limit) box._all = box._all || false; again(); }); } },
          ...(window.EthTeam && EthTeam.active() ? [{ label: EthTeam.shared(pid) ? "Shared with team" : "Share with team", run: () => EthTeam.openShare(pid, b.dataset.name) }] : []),
          { label: "Delete", danger: true, confirm: "Delete for good?", run: () => { if (row) row.classList.add("going"); Promise.resolve(vcProjects.remove(pid)).then((ok) => { if (!ok && row) row.classList.remove("going"); setTimeout(again, ok ? 220 : 0); }); } }
        ]);
      }));
      box.querySelectorAll("[data-w-del]").forEach((b) => b.addEventListener("click", () => {
        if (!b.classList.contains("sure")) { box.querySelectorAll(".wk-del.sure").forEach((k) => { k.classList.remove("sure"); k.textContent = "Delete"; }); b.classList.add("sure"); b.textContent = "Delete?"; return; }
        b.disabled = true;
        const row = b.closest(".wk-row"); if (row) row.classList.add("going");
        Promise.resolve(vcProjects.remove(b.dataset.wDel)).then((ok) => { if (!ok && row) row.classList.remove("going"); setTimeout(() => paintProjects(box, o).then((n) => { if (o.onCount) o.onCount(n); }), ok ? 220 : 0); });
      }));
      const m = box.querySelector("[data-w-more]"); if (m) m.addEventListener("click", () => { box._all = true; paintProjects(box, o); });
      // while the AI works, the row keeps up (and settles once it is done)
      clearTimeout(box._wkT);
      if (busy) box._wkT = setTimeout(() => { if (box.isConnected && box.offsetParent) paintProjects(box, o); }, 2500);
      return list.length;
    });
  }
  /* ── Work's Results (0.129.0): how posted videos did, from the person's own YouTube, Instagram and TikTok ──
     next/social.js draws it: the most-viewed recent video, a short list, and one video's numbers on a tap. With
     nothing connected it is one quiet row that opens the Connect sheet. Until the real server is set up
     (data.socialUp), a pretend one answers (next/social-demo.js) and the app says "Preview" wherever it shows. */
  let socialReady = null;
  function socialBackend() {
    if (!socialReady) socialReady = (async () => {
      const D = DATA();
      const up = !!(D && D.social && D.socialUp && await D.socialUp());
      EthSocial.setBackend(up ? D.social : (window.EthSocialDemo || null));
      return up;
    })();
    return socialReady;
  }
  async function paintResults(box, manage) {
    if (!box || !window.EthSocial) { if (box) box.innerHTML = ""; return; }
    const real = await socialBackend();
    if (!box.isConnected) return;
    const openSheet = async () => {
      if (real && !accState().signedIn) { if (!window.vcAccount || !(await vcAccount.openSignIn("account"))) return; }
      await EthSocial.open();
      if (box.isConnected) paintResults(box, manage);
    };
    if (manage) manage.onclick = openSheet;
    const ask = () => {
      if (manage) manage.hidden = true;
      box.classList.remove("es-res");
      box.innerHTML = `<button type="button" class="wk-row" data-w-connect><span class="wk-pic">${IC.results}</span><span class="wk-tx"><b>See how your videos do</b><i>YouTube, Instagram or TikTok</i></span></button>`;
      box.querySelector("[data-w-connect]").addEventListener("click", openSheet);
    };
    if (real && !accState().signedIn) { ask(); return; }
    let out = { connected: 0 };
    try { out = await EthSocial.results(box, { limit: 3 }); } catch (_) {}
    if (!box.isConnected) return;
    if (!out.connected && !out.failed) { ask(); return; }
    if (manage) manage.hidden = false;
  }

  /* ── Work (0.106.2 redesign, from the admin's sketch) ──
     Top to bottom: where projects are kept (with Upgrade), Projects (picture, name, clips and length, the date
     on the right of a hairline), Auto templates in the same rows (0.110.0), the greeting, one big +. Pictures first, few words.
     A project the AI is editing right now says so, and opens straight back into the editor where it is working. */
  function renderWork() {
    const p = page("work");
    p.hidden = false;
    const a = accState();
    const me = a.signedIn ? (a.profile || {}) : {};
    const ghosts = (n) => Array.from({ length: n }, () => '<div class="wk-row wk-ghost"><span class="wk-pic"></span><span class="wk-tx"><b></b><i></i></span></div>').join("");
    /* 0.139.0 (admin 2026-12-16: "a more sophisticated app UI where work stands out more than just making videos"):
       Work reads as a desk, not a shop. The day and a short summary on top (Tokens and plan, edits this week, both
       real numbers), then ONE dark card: carry on with the newest project (or make the first one). That card is the
       page's one standout; Results, your templates and the template carousel stay quiet under it. */
    const wkDay = new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
    const weekEdits = (a.ledger || []).filter((l) => /edit/i.test(l.why || "") && l.at && Date.now() - new Date(l.at).getTime() < 7 * 864e5).length;
    const planNm = a.unlimited ? "Unlimited" : window.vcAccount && vcAccount.planName ? vcAccount.planName() : "Free";
    p.innerHTML = `<header class="sh-bar3"><button type="button" class="sh-ic sh-ic-me" data-w-me aria-label="Your profile">${a.signedIn ? avatar({ name: me.name || a.email, handle: me.handle, avatar: me.avatar_url }, "sh-av-sm") : IC.me}</button><b>Work</b><button type="button" class="sh-ic" data-w-gear aria-label="Settings and account">${IC.gear}</button></header>
      <div class="sh-body wk">
        <p class="wk-day">${esc(wkDay)}</p>
        <p class="wk-hello" data-w-hi>&nbsp;</p>
        <div class="wk-sum">
          <button type="button" class="wk-tile" data-w-tok><i>${a.team ? "Team Tokens" : "Tokens"}</i><b>${esc(tokensText(a))}</b><span>${esc(planNm)}${a.unlimited ? "" : " plan"}</span></button>
          <div class="wk-tile"><i>This week</i><b>${weekEdits}</b><span>${weekEdits === 1 ? "AI edit" : "AI edits"}</span></div>
        </div>
        <div class="wk-hero" data-w-hero><div class="wk-hero-in wk-ghost"></div></div>
        ${a.paid || a.unlimited ? "" : `<div class="wk-store"><span class="wk-store-ic" aria-hidden="true">${IC.cloudOff}</span><p><b>Not backed up</b><span>On the free plan, your projects aren't backed up.</span></p><button type="button" class="wk-up" data-w-up>Upgrade</button></div>`}
        <h2 class="wk-h">Projects</h2>
        <div class="wk-list" data-w-projects>${ghosts(2)}</div>
        <h2 class="wk-h">Results<button type="button" class="wk-edit" data-w-conn hidden>Connections</button></h2>
        <div data-w-results>${ghosts(1)}</div>
        <h2 class="wk-h">Templates<button type="button" class="wk-edit" data-w-all>See all</button></h2>
        <div data-w-tpls></div>
        <h2 class="wk-h">Your templates</h2>
        <div class="wk-list" data-w-mine></div>
      </div>
`;   // 0.111.0 (admin): the big red + is gone: the bar's own + makes a video
    // the one dark card: the newest project, or the first one to make
    (function () {
      const box = p.querySelector("[data-w-hero]");
      const first = () => { box.innerHTML = `<button type="button" class="wk-hero-in" data-w-first><span class="wk-hero-tx"><i>Start here</i><b>Make your first video</b><span>Auto clip, an Auto template or a manual edit</span></span><span class="wk-hero-go" aria-hidden="true">${IC.plus}</span></button>`; box.querySelector("[data-w-first]").addEventListener("click", () => create()); };
      if (!window.vcProjects) return first();
      vcProjects.list().then((l) => {
        if (!box.isConnected) return;
        const x = (l || []).slice().sort((m, n) => n.at - m.at)[0];
        if (!x) return first();
        const live = vcProjects.working && vcProjects.working() === x.pid;
        box.innerHTML = `<button type="button" class="wk-hero-in" data-w-cont><span class="wk-hero-pic">${x.thumb ? `<img src="${x.thumb}" alt="" loading="lazy">` : IC.work}</span><span class="wk-hero-tx"><i>${live ? "AI is editing" : "Continue"}</i><b>${esc(x.name || "Untitled")}</b><span>${esc(wkWhen(x.at))}</span></span><span class="wk-hero-go" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span></button>`;
        const b = box.querySelector("[data-w-cont]");
        b.addEventListener("click", () => openingRow(b, () => vcProjects.open(x.pid)));
      }).catch(first);
    })();
    greeting().then((g) => { const h = p.querySelector("[data-w-hi]"); if (h) h.textContent = g.open; });
    // 0.139.0 with no projects yet the dark card says how to start, so the empty Projects list goes
    paintProjects(p.querySelector("[data-w-projects]"), { limit: 4, empty: true }).then((n) => { const bx = p.querySelector("[data-w-projects]"); if (!n && bx && bx.isConnected) { bx.hidden = true; if (bx.previousElementSibling) bx.previousElementSibling.hidden = true; } });   // 0.108.1: four before More
    // 0.110.0 (admin): the auto templates, each opening its own page (next/flow.js); the old templates are gone
    (function () {
      const box = p.querySelector("[data-w-tpls]"), list = window.EthAutoTemplates ? (EthAutoTemplates.all ? EthAutoTemplates.all() : EthAutoTemplates.LIST) : [];
      if (!box) return;
      const lane = (t) => { const l = EthAutoTemplates.LANES.find((x) => x.id === t.lane); return l ? l.name : "Template"; };
      const allBtn = p.querySelector("[data-w-all]");
      const draw = (all) => {
        if (allBtn) { allBtn.textContent = all ? "Show less" : "See all"; allBtn.hidden = list.length <= 3; }
        box.className = all ? "wk-list" : "wk-car";
        box.innerHTML = all
          ? list.map((t) => wkRow({ attr: `data-w-at="${esc(t.id)}"`, pic: t.poster || "", name: t.name, meta: esc(lane(t)), right: t.tokens + " Tokens" })).join("")
          : list.slice(0, 12).map((t) => `<button type="button" class="wk-card" data-w-at="${esc(t.id)}"><span class="wk-card-pic">${t.poster ? `<img src="${t.poster}" alt="" loading="lazy">` : ""}</span><b>${esc(t.name)}</b><i>${esc(lane(t))} · ${t.tokens} Tokens</i></button>`).join("");
        if (!list.length) box.innerHTML = '<p class="wk-empty">No templates yet.</p>';
        box.querySelectorAll("[data-w-at]").forEach((b) => b.addEventListener("click", () => window.vcAutoTemplates && window.vcAutoTemplates(b.dataset.wAt)));
      };
      if (allBtn) allBtn.addEventListener("click", () => draw(box.className !== "wk-list"));
      draw(false);
    })();
    paintMine(p.querySelector("[data-w-mine]"));
    paintResults(p.querySelector("[data-w-results]"), p.querySelector("[data-w-conn]"));
    if (window.EthMake) EthMake.load();
    const q = (s, f) => { const b = p.querySelector(s); if (b) b.addEventListener("click", f); };
    q("[data-w-up]", () => window.vcAccount && vcAccount.openPlans());
    q("[data-w-tok]", () => window.vcAccount && vcAccount.openPlans());
    q("[data-w-me]", () => openTab("me"));
    q("[data-w-gear]", openGear);
  }

  /* ── Me: your profile, with the gear in the corner ── */
  function renderMe() {
    const p = page("me");
    p.hidden = false;
    const a = accState();
    if (!a.signedIn) {
      p.innerHTML = `<header class="sh-bar3"><span class="sh-ic-gap"></span><b>Me</b><button type="button" class="sh-ic" data-me-gear aria-label="Settings and account">${IC.gear}</button></header>
        <div class="sh-body pf"><div class="pf-top"><div class="pf-id">${avatar({ name: "?" }, "sh-av-lg")}<div class="pf-id-t"><h2 class="pf-name">Not signed in</h2></div></div><p class="pf-bio pf-dim">Sign in to keep your Tokens, your profile and the videos you like.</p>
        <div class="pf-acts"><button type="button" class="sh-btn" data-me-in>Sign in</button></div></div></div>`;
      p.querySelector("[data-me-in]").addEventListener("click", () => window.vcAccount && vcAccount.openSignIn("account"));
    } else {
      const pr = a.profile || {};
      const who = { id: a.id, handle: pr.handle, name: pr.name || "", bio: pr.bio, avatar: pr.avatar_url };   // 0.105.5 (admin): only the name they set
      p.innerHTML = `<header class="sh-bar3"><span class="sh-ic-gap"></span><b>${esc(who.name || "Me")}</b><button type="button" class="sh-ic" data-me-gear aria-label="Settings and account">${IC.gear}</button></header>
        <div class="sh-body pf">${profileHTML(who, true)}</div>`;
      // 0.113.0: the inbox, on the left of my profile's bar
      const gap = p.querySelector(".sh-bar3 .sh-ic-gap");
      if (gap) gap.outerHTML = `<button type="button" class="sh-ic sh-bell" data-me-inbox aria-label="Notifications">${IC.bell}<i class="sh-dot" hidden></i></button>`;
      p.querySelector("[data-me-inbox]").addEventListener("click", openInbox);
      paintUnread();
      wireProfile(p, who, true);
    }
    p.querySelector("[data-me-gear]").addEventListener("click", openGear);
  }
  if (window.vcAccount && vcAccount.onChange) vcAccount.onChange(() => { checkUnread(); });
  // Studio teams (next/team.js): Me gains or drops its Team tab; the Tokens number follows the team balance
  document.addEventListener("eth-team", () => {
    const p = pages.me;
    if (!p || p.hidden || tab !== "me") return;
    const has = !!p.querySelector('[data-pf-tab="m"]');
    if (has !== !!(window.EthTeam && EthTeam.tab())) { renderMe(); return; }
    const n = p.querySelector('[data-pf-n="tokens"]'); if (n) n.textContent = tokensText(accState());
  });
  if (window.vcAccount && vcAccount.onChange) vcAccount.onChange(() => { if (tab === "me" && pages.me && !pages.me.hidden) renderMe(); if (tab === "work" && pages.work && !pages.work.hidden) { const y = pages.work.scrollTop; renderWork(); pages.work.scrollTop = y; } if (pages.flicks) loadStats(); });   // Work's Tokens tile and Upgrade follow a plan bought on top of it
  /* 0.122.1: the account on this device changed (app.js, "eth-owner"): Work's projects and Me's Videos follow
     the same rule (vcProjects.list), so both are painted again; nothing of the last account's stays on screen */
  document.addEventListener("eth-owner", () => {
    document.querySelectorAll("[data-w-projects], [data-pub-plist]").forEach((box) => {
      box._cloud = null; box._cloudAsked = false;
      if (box._o && box.isConnected) paintProjects(box, box._o).then((n) => { if (box._o.onCount) box._o.onCount(n); }).catch(() => {});
    });
    const v = pages.me && pages.me.querySelector('[data-pf-p="v"]');
    if (v && v.isConnected) pfVideos(v);
  });

  /* 0.113.0: a shared link (#flick=<id>) opens that flick, like TikTok's links; also when the link changes */
  function openShared() {
    const m = /#flick=([\w-]+)/.exec(location.hash || "");
    if (!m || !FLICKS.some((f) => f.id === m[1])) return;
    openTab("flicks");
    setTimeout(() => jumpTo(m[1]), 150);
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
  }
  if (document.readyState === "complete") setTimeout(openShared, 300); else window.addEventListener("load", () => setTimeout(openShared, 300));
  window.addEventListener("hashchange", openShared);

  window.ethShell = {
    openTab: openTab,
    // from the Auto clip live bar: Flicks over the editor, with the edit's progress and a way back
    openFlicks: (o) => { renderFlicks(o); },
    closeFlicks: closeWaiting,
    openProfile: () => openProfile(OFFICIAL),
    projectRows: (box, o) => paintProjects(box, o)
  };
})();
