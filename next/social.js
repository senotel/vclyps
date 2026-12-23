/* next/social.js: connect YouTube, Instagram and TikTok, and show what the videos did.

   0.129.0: placed in the Work page's Results section (next/shell.js, paintResults). The source, the server
   (a Supabase Edge Function), its tables and tests are in the private repo: NO UPLOAD/connections.

   window.EthSocial
     .setBackend(fn)       fn(path, body) -> Promise<json>: the call to the "social" Edge Function as the signed-in
                           person (path is "status", "begin", "sync", "stats" or "disconnect"). Until it is set,
                           the sheet says connections aren't available.
     .open(opts)           the Connect sheet. opts.title / opts.note change its words for the moment it is shown at
                           (after a first export, in settings...). Returns a promise that settles when it closes.
     .connect([names])     start connecting without the sheet (one name, or several = "Connect all")
     .status()             -> { available, connections } (asks the server; cached for the sheet)
     .results(el, opts)    draw the results into `el`: the most-viewed recent video, then a short list; a tap opens
                           one video's numbers. Resolves { connected } (0 = nothing to show; `el` is left empty).
     .on(fn)               fn(status) whenever something connects or disconnects

   One window for everything: "Connect all" opens a single window that walks through each platform's own approval
   screen in turn (the server hands it from one to the next). Each platform still shows its own Allow button; that
   is their rule and cannot be skipped. On phones and inside in-app browsers pop-ups are unreliable, so the whole
   page goes instead and comes back to where it was.

   Read-only: the app asks each platform for stats access only. Ethlenos cannot post, edit or delete there. */
(function (global) {
  "use strict";
  const doc = global.document;
  const PLATFORMS = [
    { id: "youtube", name: "YouTube", gives: "Views, watch time, where viewers leave" },
    { id: "instagram", name: "Instagram", gives: "Views, reach, shares and saves", needs: "Business or Creator account" },
    { id: "tiktok", name: "TikTok", gives: "Views, likes, comments, shares" }
  ];
  const byId = (id) => PLATFORMS.find((p) => p.id === id);
  const esc = (s) => String(s === null || s === undefined ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const base = () => (doc.querySelector("base") || {}).href || global.location.href;
  const logo = (id) => new URL((global.ETH_SOCIAL_ASSETS || "brand/sources/") + id + ".svg", base()).href;
  const rid = () => { const a = new Uint8Array(16); global.crypto.getRandomValues(a); return Array.prototype.map.call(a, (b) => b.toString(16).padStart(2, "0")).join(""); };
  /* 12400 -> "12.4K". One decimal under 100 of a unit, none above. */
  function short(n) {
    if (n === null || n === undefined || isNaN(n)) return "";
    const a = Math.abs(n);
    const f = (v, u) => (v < 100 ? (Math.round(v * 10) / 10).toString().replace(/\.0$/, "") : Math.round(v).toString()) + u;
    return a >= 1e9 ? f(n / 1e9, "B") : a >= 1e6 ? f(n / 1e6, "M") : a >= 1e3 ? f(n / 1e3, "K") : String(Math.round(n));
  }
  /* Pop-ups are blocked or lose their link back in in-app browsers (TikTok, Instagram, Facebook...) and are
     awkward on phones, so those go by full page. */
  function pageMode() {
    const ua = global.navigator.userAgent || "";
    return /FBAN|FBAV|FB_IAB|Instagram|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\/|Twitter|LinkedInApp|Pinterest/i.test(ua) ||
      (global.matchMedia && global.matchMedia("(pointer: coarse)").matches && global.innerWidth < 900);
  }

  let backend = null, state = { available: {}, connections: [] }, loaded = false;
  const listeners = [];
  const tell = () => listeners.forEach((fn) => { try { fn(state); } catch (e) {} });
  const conn = (id) => state.connections.find((c) => c.provider === id) || null;

  async function status() {
    if (!backend) return state;
    const s = await backend("status");
    if (s && s.connections) { state = { available: s.available || {}, connections: s.connections }; loaded = true; tell(); }
    return state;
  }

  /* ── connecting ── */
  const KEY = "eth.social.pending";
  let waiting = null;   // { nonce, resolve, win, channel, timer }
  function stopWaiting() {
    if (!waiting) return;
    if (waiting.channel) waiting.channel.close();
    clearTimeout(waiting.timer);
    waiting = null;
  }
  function cancel() {
    if (!waiting) return;
    const w = waiting;
    stopWaiting();
    try { if (w.win) w.win.close(); } catch (e) {}
    w.resolve({ cancelled: true, results: {} });
  }
  /* -> { results: { youtube: "ok" | "cancelled" | "a reason" }, error?, cancelled? } */
  function connect(names) {
    names = (Array.isArray(names) ? names : [names]).filter(byId);
    if (!backend) return Promise.resolve({ error: "Connections aren't available here yet.", results: {} });
    if (waiting) cancel();
    /* the pretend server (dev preview, before the real one is set up): no window, it just answers */
    if (backend.demo) return backend("begin", { providers: names }).then((r) => after({ results: (r && r.results) || {} }));
    const nonce = rid();
    const back = global.location.href.replace(/#.*$/, "");
    const page = pageMode();
    const ask = (mode) => backend("begin", { providers: names, origin: global.location.origin, back: back, mode: mode, nonce: nonce });
    if (page) {
      try { global.sessionStorage.setItem(KEY, JSON.stringify({ nonce: nonce, names: names, t: Date.now() })); } catch (e) {}
      return ask("page").then((r) => {
        if (!r || !r.url) return { error: (r && r.error) || "Couldn't start. Try again.", results: {} };
        global.location.assign(r.url);
        return new Promise(() => {});   // the page is leaving
      }, () => ({ error: "Couldn't reach Ethlenos. Check your connection.", results: {} }));
    }
    /* The window has to open inside the tap itself or the browser blocks it, so it opens empty first and is sent
       on once the server answers. */
    const win = global.open("", "eth-social", "width=520,height=720");
    if (!win) return Promise.resolve({ error: "Your browser blocked the window. Allow pop-ups for Ethlenos and try again.", results: {} });
    try { win.document.write("<!doctype html><meta charset=utf-8><title>Ethlenos</title><body style=\"font:15px/1.5 system-ui,sans-serif;padding:28px;background:#fff;color:#111\">Opening…</body>"); } catch (e) {}
    return new Promise((resolve) => {
      const done = (out) => { stopWaiting(); resolve(out); };
      waiting = { nonce: nonce, resolve: resolve, win: win, channel: null, timer: null };
      try {
        waiting.channel = new BroadcastChannel("vclyps-oauth");
        waiting.channel.onmessage = (e) => {
          const d = e.data;
          if (!waiting || !d || d.type !== "vclyps-oauth" || d.provider !== "social" || d.nonce !== nonce) return;
          done({ results: d.results || {} });
        };
      } catch (e) {}
      waiting.timer = setTimeout(() => { if (waiting && waiting.nonce === nonce) done({ error: "That took too long. Try again.", results: {} }); }, 15 * 60 * 1000);
      ask("popup").then((r) => {
        if (!waiting || waiting.nonce !== nonce) return;
        if (!r || !r.url) { try { win.close(); } catch (e) {} done({ error: (r && r.error) || "Couldn't start. Try again.", results: {} }); return; }
        try { win.location.replace(r.url); } catch (e) { win.location.href = r.url; }
      }, () => { try { win.close(); } catch (e) {} if (waiting && waiting.nonce === nonce) done({ error: "Couldn't reach Ethlenos. Check your connection.", results: {} }); });
    }).then(after);
  }
  /* After any connect: read the new state, and fetch stats for what just connected (not waited for). */
  async function after(out) {
    if (out && out.results && Object.keys(out.results).some((k) => out.results[k] === "ok")) {
      try { await status(); } catch (e) {}
      backend("sync", {}).catch(() => {});
    }
    return out;
  }
  /* Coming back from a full-page connect: the result is in the address. Take it out at once. */
  function returned() {
    const m = /#eth-social=([^&]+)/.exec(global.location.hash || "");
    if (!m) return null;
    try { global.history.replaceState(null, "", global.location.pathname + global.location.search); } catch (e) {}
    let d = null, pend = null;
    try { d = JSON.parse(decodeURIComponent(m[1])); } catch (e) {}
    try { pend = JSON.parse(global.sessionStorage.getItem(KEY) || "null"); global.sessionStorage.removeItem(KEY); } catch (e) {}
    if (!d || !pend || d.nonce !== pend.nonce) return null;
    return { results: d.results || {} };
  }

  async function disconnect(id) {
    if (!backend) return;
    await backend("disconnect", { provider: id });
    state.connections = state.connections.filter((c) => c.provider !== id);
    tell();
  }

  /* ═══════════ the Connect sheet ═══════════ */
  const EASE = "cubic-bezier(0.2, 0, 0, 1)";
  const CSS = `
  .es-veil{position:fixed;inset:0;z-index:2100;display:none;align-items:flex-end;justify-content:center;background:rgba(12,11,10,0);transition:background-color .24s ease;
    --es-bg:#fff;--es-ink:#111210;--es-t1:#6f6c64;--es-hair:#e7e4dd;--es-tile:#f4f2ed;--es-red:#dc143c;--es-bad:#c2182f;
    font-family:"Switzer",-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;letter-spacing:-.006em}
  body.dark .es-veil,body.dark .es-res{--es-bg:#191816;--es-ink:#f1eee7;--es-t1:#9b978d;--es-hair:#2c2a26;--es-tile:#24221e;--es-bad:#ff6b7f}
  .es-veil.open{display:flex}
  .es-veil.in{background:rgba(12,11,10,.42)}
  .es-sheet{width:100%;max-width:480px;max-height:100dvh;overflow-y:auto;overscroll-behavior:contain;padding:6px 20px max(20px,env(safe-area-inset-bottom));border-radius:20px 20px 0 0;background:var(--es-bg);color:var(--es-ink);
    transform:translateY(24px);opacity:0;transition:transform .3s ${EASE},opacity .2s ease}
  .es-veil.in .es-sheet{transform:none;opacity:1}
  .es-sheet:focus{outline:0}
  @media (min-width:761px){.es-veil{align-items:center}.es-sheet{border-radius:20px;padding:8px 24px 24px;border:1px solid var(--es-hair)}.es-grip{display:none}}
  .es-grip{width:36px;height:4px;margin:6px auto 2px;border-radius:2px;background:var(--es-hair)}
  .es-head{display:flex;align-items:flex-start;gap:8px;padding:12px 0 0}
  .es-head h2{flex:1;min-width:0;margin:0;padding-top:8px;font-size:21px;font-weight:600;line-height:1.2;letter-spacing:-.025em}
  .es-x{display:grid;place-items:center;flex:none;width:44px;height:44px;margin-right:-10px;border:0;border-radius:12px;background:none;color:var(--es-t1);cursor:pointer}
  .es-x:hover{color:var(--es-ink)}
  .es-note{margin:4px 0 16px;max-width:36ch;font-size:15px;line-height:1.4;color:var(--es-t1)}
  .es-list{display:grid;gap:8px;margin:0;padding:0;list-style:none}
  .es-row{position:relative;display:flex;align-items:center;gap:14px;height:76px;padding:0 12px 0 14px;border-radius:16px;background:var(--es-tile);overflow:hidden}
  .es-logo{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:12px;background:#fff;border:1px solid var(--es-hair)}   /* always white: the Instagram and TikTok marks are black */
  .es-logo img{width:26px;height:26px;object-fit:contain}
  .es-what{flex:1;min-width:0;display:grid;gap:2px}
  .es-what b{font-size:16px;font-weight:600;letter-spacing:-.015em}
  .es-what span{font-size:13px;line-height:1.3;color:var(--es-t1);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
  .es-row.bad .es-what span{color:var(--es-bad)}
  .es-row.off{opacity:.5}
  .es-btn{flex:none;min-width:88px;height:44px;padding:0 16px;border:0;border-radius:12px;background:var(--es-bg);color:var(--es-ink);border:1px solid var(--es-hair);font:inherit;font-size:14px;font-weight:600;cursor:pointer;transition:scale .18s ${EASE},background-color .15s ease}
  .es-btn:active{scale:.96}
  .es-btn:disabled{opacity:.55;cursor:default}
  .es-on{display:flex;align-items:center;gap:2px;flex:none;color:var(--es-ink)}
  .es-on svg{display:block}
  .es-more{display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:12px;background:none;color:var(--es-t1);cursor:pointer}
  .es-more:hover{color:var(--es-ink)}
  /* "Disconnect?" slides over the row; the row never changes size */
  .es-ask{position:absolute;inset:0;display:flex;align-items:center;gap:8px;padding:0 12px 0 16px;background:var(--es-tile);transform:translateX(100%);transition:transform .28s ${EASE};visibility:hidden}
  .es-row.asking .es-ask{transform:none;visibility:visible}
  .es-ask p{flex:1;min-width:0;margin:0;font-size:15px;font-weight:500}
  .es-ask .es-btn{min-width:0}
  .es-ask .es-btn.go{color:var(--es-bad)}
  .es-wait{width:18px;height:18px;margin:0 35px;border-radius:50%;border:2px solid var(--es-hair);border-top-color:var(--es-ink);animation:es-spin .8s linear infinite}
  @keyframes es-spin{to{transform:rotate(360deg)}}
  .es-foot{margin-top:16px}
  .es-main{display:block;width:100%;height:52px;border:0;border-radius:14px;background:var(--es-ink);color:var(--es-bg);font:inherit;font-size:16px;font-weight:600;letter-spacing:-.01em;cursor:pointer;transition:scale .18s ${EASE},background-color .2s ease,color .2s ease}
  .es-main.red{background:var(--es-red);color:#fff}
  .es-main.quiet{background:var(--es-tile);color:var(--es-ink)}
  .es-main:active{scale:.98}
  .es-fine{height:34px;margin:12px 0 0;font-size:13px;line-height:1.3;text-align:center;color:var(--es-t1)}
  .es-fine.bad{color:var(--es-bad)}
  @media (prefers-reduced-motion:reduce){.es-sheet,.es-ask,.es-veil{transition:none}.es-wait{animation-duration:2s}}

  /* results: one video stands out, the rest is a plain list; the detail is one tap away */
  .es-res{--es-bg:#fff;--es-ink:#111210;--es-t1:#6f6c64;--es-hair:#e7e4dd;--es-tile:#f4f2ed;--es-red:#dc143c;--es-bad:#c2182f;color:var(--es-ink);
    font-family:"Switzer",-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;letter-spacing:-.006em}
  .es-tag{display:inline-block;margin:0 0 10px;padding:4px 8px;border-radius:8px;background:var(--es-tile);font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--es-t1)}
  .es-tabs{position:relative;display:grid;grid-template-columns:repeat(var(--n),1fr);height:50px;margin-bottom:12px;padding:3px;border-radius:13px;background:var(--es-tile)}
  .es-tabs i{position:absolute;top:3px;bottom:3px;left:3px;width:calc((100% - 6px)/var(--n));border-radius:10px;background:var(--es-bg);box-shadow:0 1px 2px rgba(0,0,0,.08);transform:translateX(calc(var(--i)*100%));transition:transform .3s ${EASE}}
  .es-tabs button{position:relative;border:0;background:none;color:var(--es-t1);font:inherit;font-size:14px;font-weight:600;cursor:pointer;transition:color .2s ease}
  .es-tabs button[aria-selected=true]{color:var(--es-ink)}
  .es-hero{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 12px;width:100%;padding:16px 14px 16px 18px;border:0;border-radius:18px;background:var(--es-tile);color:var(--es-ink);font:inherit;text-align:left;cursor:pointer;transition:scale .2s ${EASE}}
  .es-hero:active{scale:.985}
  .es-hero small{grid-column:1/-1;font-size:13px;font-weight:500;color:var(--es-t1)}
  .es-hero b{font-size:19px;font-weight:600;line-height:1.25;letter-spacing:-.02em;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
  .es-hero strong{grid-column:1;margin-top:6px;font-size:30px;font-weight:600;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
  .es-hero strong span{margin-left:6px;font-size:15px;font-weight:500;letter-spacing:-.01em;color:var(--es-t1)}
  .es-hero svg{grid-column:2;grid-row:2/4;color:var(--es-t1)}
  .es-vids{margin:6px 0 0;padding:0;list-style:none}
  .es-vid{display:flex;align-items:center;gap:14px;width:100%;min-height:64px;padding:8px 4px;border:0;border-radius:14px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:scale .2s ${EASE}}
  .es-vid:active{scale:.985}
  .es-th{flex:none;width:36px;height:48px;border-radius:8px;background:var(--es-tile) center/cover no-repeat}
  .es-vid b{flex:1;min-width:0;font-size:16px;font-weight:500;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .es-vid span:last-child{flex:none;font-size:15px;color:var(--es-t1);font-variant-numeric:tabular-nums}
  .es-moreb{display:inline-flex;align-items:center;min-height:44px;margin:6px 0 0 4px;padding:0 14px;border:0;border-radius:12px;background:var(--es-tile);color:var(--es-ink);font:inherit;font-size:15px;font-weight:600;cursor:pointer}
  .es-empty{margin:4px;font-size:14px;line-height:1.45;color:var(--es-t1)}
  /* one video's detail: always the same height */
  .es-d-title{flex:1;min-width:0;height:52px;margin:0;padding-top:6px;font-size:19px;font-weight:600;line-height:1.25;letter-spacing:-.02em;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
  .es-d-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0 0}
  .es-d-nums div{height:76px;padding:12px 12px 0;border-radius:14px;background:var(--es-tile)}
  .es-d-nums dt{font-size:12px;color:var(--es-t1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .es-d-nums dd{margin:6px 0 0;font-size:22px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
  .es-d-curve{display:grid;align-content:center;height:150px;margin:8px 0 0;padding:0 2px}
  .es-d-curve svg{display:block;width:100%;height:96px;color:var(--es-ink);overflow:visible}
  .es-d-curve .d{fill:var(--es-red)}
  .es-d-curve p{margin:10px 0 0;font-size:15px;line-height:1.35}
  .es-d-curve p.q{margin:0;text-align:center;color:var(--es-t1)}
  a.es-main{display:grid;place-items:center;text-decoration:none;box-sizing:border-box}
  a.es-main[aria-disabled=true]{opacity:.45;pointer-events:none}
  `;
  function style() {
    if (doc.getElementById("es-css")) return;
    const s = doc.createElement("style");
    s.id = "es-css"; s.textContent = CSS;
    doc.head.appendChild(s);
  }
  const CHECK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Connected"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const DOTS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
  const CLOSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  let veil = null, sheet = null, busy = null, notes = {}, asking = null, fine = null, closeFn = null, lastFocus = null;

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
  function open(opts) {
    opts = opts || {};
    style();
    if (!veil) {
      veil = doc.createElement("div");
      veil.className = "es-veil";
      veil.innerHTML = '<div class="es-sheet" role="dialog" aria-modal="true" aria-labelledby="es-title" tabindex="-1"></div>';
      sheet = veil.firstChild;
      doc.body.appendChild(veil);
      veil.addEventListener("click", (e) => { if (e.target === veil) close(); });
      veil.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { if (asking) { asking = null; paint(); } else close(); }
        if (e.key === "Tab") {   // keep the keyboard inside the sheet
          const f = sheet.querySelectorAll("button:not(:disabled)");
          if (!f.length) return;
          if (e.shiftKey && doc.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && doc.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        }
      });
      sheet.addEventListener("click", onTap);
    }
    veil._title = opts.title || "Connect your socials";
    veil._note = opts.note || "See how each video does after you post it.";
    notes = opts.results ? outcome(opts.results) : {};
    fine = null; asking = null; busy = null;
    lastFocus = doc.activeElement;
    paint();
    // Back closes the sheet: it has its own history entry while it is up
    if (!veil._up && !(history.state && history.state.es)) histOverlay().open("es");
    veil.classList.add("open"); veil._up = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { veil.classList.add("in"); sheet.focus({ preventScroll: true }); }));
    if (backend && !opts.results) status().then(paint, () => { fine = { bad: true, text: "Couldn't load your connections. Check your connection." }; paint(); });
    return new Promise((res) => { closeFn = res; });
  }
  window.addEventListener("popstate", () => { if (veil && veil._up && !(history.state && history.state.es)) close(true); });
  function close(fromPop) {
    if (!veil || !veil._up) return;
    veil._up = false;
    if (fromPop !== true) histOverlay().close("es");
    if (waiting) cancel();
    veil.classList.remove("in");
    setTimeout(() => { veil.classList.remove("open"); }, 260);
    try { if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); } catch (e) {}
    if (closeFn) { closeFn(state); closeFn = null; }
  }
  /* what to say on a row after a try */
  function outcome(results) {
    const o = {};
    Object.keys(results || {}).forEach((k) => { const v = results[k]; if (v !== "ok") o[k] = v === "cancelled" ? "Not connected. Access wasn't allowed." : String(v); });
    return o;
  }
  const open_ = (id) => !conn(id) && state.available[id];   // can be connected now

  function paint() {
    if (!sheet) return;
    const left = PLATFORMS.filter((p) => open_(p.id) || (conn(p.id) && conn(p.id).status === "expired"));
    const rows = PLATFORMS.map((p) => {
      const c = conn(p.id), can = !!state.available[p.id], wait = busy && busy.includes(p.id);
      let sub = p.needs ? p.needs : p.gives, cls = "", act = "";
      if (c && c.status === "ok") {
        sub = [c.handle || c.name, c.followers !== null && c.followers !== undefined ? short(c.followers) + " followers" : ""].filter(Boolean).join(" · ") || "Connected";
        act = '<span class="es-on">' + CHECK + '<button class="es-more" data-ask="' + p.id + '" aria-label="' + esc(p.name) + ' options">' + DOTS + "</button></span>";
      } else if (wait) {
        sub = "Waiting for you to allow it";
        act = '<span class="es-wait" role="status" aria-label="Waiting"></span>';
      } else if (c) {
        sub = "Access ended"; cls = " bad";
        act = '<button class="es-btn" data-connect="' + p.id + '"' + (busy ? " disabled" : "") + ">Reconnect</button>";
      } else if (!backend || (loaded && !can)) {
        sub = "Not available"; cls = " off";
      } else {
        if (notes[p.id]) { sub = notes[p.id]; cls = " bad"; }
        act = '<button class="es-btn" data-connect="' + p.id + '"' + (busy || !loaded ? " disabled" : "") + ">Connect</button>";
      }
      return '<li class="es-row' + cls + (asking === p.id ? " asking" : "") + '">' +
        '<span class="es-logo"><img src="' + logo(p.id) + '" alt=""></span>' +
        '<span class="es-what"><b>' + esc(p.name) + "</b><span>" + esc(sub) + "</span></span>" + act +
        '<div class="es-ask"' + (asking === p.id ? "" : ' aria-hidden="true"') + "><p>Disconnect " + esc(p.name) + '?</p><button class="es-btn" data-keep' + (asking === p.id ? "" : ' tabindex="-1"') + '>Keep</button><button class="es-btn go" data-drop="' + p.id + '"' + (asking === p.id ? "" : ' tabindex="-1"') + ">Disconnect</button></div></li>";
    }).join("");
    let main;
    if (busy) main = '<button class="es-main quiet" data-cancel>Cancel</button>';
    else if (left.length >= 2) main = '<button class="es-main red" data-all>Connect all</button>';
    else main = '<button class="es-main" data-done>Done</button>';
    const f = fine || (busy ? { text: "Allow each one in the window that opened." } : { text: "Ethlenos only reads your video stats. It can't post or change anything." });
    sheet.innerHTML = '<div class="es-grip"></div>' + (backend && backend.demo ? '<span class="es-tag" style="margin:10px 0 -6px">Preview \u00b7 nothing is connected</span>' : "") + '<div class="es-head"><h2 id="es-title">' + esc(veil._title) + '</h2><button class="es-x" data-done aria-label="Close">' + CLOSE + "</button></div>" +
      '<p class="es-note">' + esc(veil._note) + '</p><ul class="es-list">' + rows + '</ul><div class="es-foot">' + main + '<p class="es-fine' + (f.bad ? " bad" : "") + '" role="status">' + esc(f.text) + "</p></div>";
  }

  async function run(names) {
    busy = names; notes = {}; fine = null; asking = null;
    paint();
    const out = await connect(names);
    busy = null;
    if (out.cancelled) { paint(); return; }
    notes = outcome(out.results);
    fine = out.error ? { bad: true, text: out.error } : null;
    paint();
  }
  function onTap(e) {
    const t = e.target.closest("button");
    if (!t) return;
    const d = t.dataset;
    if ("done" in d) close();
    else if ("cancel" in d) { cancel(); }
    else if ("all" in d) run(PLATFORMS.filter((p) => open_(p.id) || (conn(p.id) && conn(p.id).status === "expired")).map((p) => p.id));
    else if (d.connect) run([d.connect]);
    else if (d.ask) { asking = d.ask; paint(); const k = sheet.querySelector(".es-row.asking [data-keep]"); if (k) k.focus({ preventScroll: true }); }
    else if ("keep" in d) { asking = null; paint(); }
    else if (d.drop) {
      const id = d.drop;
      asking = null;
      disconnect(id).then(() => { fine = null; paint(); }, () => { fine = { bad: true, text: "Couldn't disconnect. Try again." }; paint(); });
    }
  }

  /* ═══════════ results ═══════════
     Deliberately little on the page: the most-viewed recent video on top, then a plain list with one number
     each (views). Everything else about a video is in its own sheet, one tap away. */
  const CHEV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const pic = (v) => '<span class="es-th"' + (v.thumb ? " style=\"background-image:url('" + esc(encodeURI(v.thumb)) + "')\"" : "") + "></span>";
  const secs = (n) => (n >= 60 ? Math.floor(n / 60) + ":" + String(Math.round(n % 60)).padStart(2, "0") : (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10) + " s");

  async function results(el, opts) {
    opts = opts || {};
    style();
    el.classList.add("es-res");
    if (!backend) { el.innerHTML = ""; return { connected: 0 }; }
    let data;
    try { data = await backend("stats", opts.exports ? { exports: opts.exports } : {}); }
    catch (e) { el.innerHTML = '<p class="es-empty">Couldn’t load your results. Check your connection.</p>'; return { connected: 0, failed: true }; }
    const have = PLATFORMS.filter((p) => data && data.platforms && data.platforms[p.id] && data.platforms[p.id].videos.length);
    if (!have.length) { el.innerHTML = ""; return { connected: 0 }; }
    const limit = opts.limit || 3;
    let on = have.some((p) => p.id === el._esOn) ? el._esOn : have[0].id, all = false;
    const body = () => {
      const vids = data.platforms[on].videos;
      const top = vids.filter((v) => v.views !== null).sort((a, b) => b.views - a.views)[0] || vids[0];
      const rest = vids.filter((v) => v !== top), show = all ? rest : rest.slice(0, limit);
      const more = top.vs_usual !== null && top.vs_usual !== undefined && top.vs_usual >= 1.5 ? "<span>" + top.vs_usual.toFixed(1) + "× your usual</span>" : "<span>views</span>";
      return '<button type="button" class="es-hero" data-v="' + esc(top.video_id) + '"><small>Most viewed lately</small><b>' + esc(top.title || "Untitled") + "</b>" + CHEV +
        "<strong>" + esc(short(top.views)) + more + "</strong></button>" +
        '<ul class="es-vids">' + show.map((v) => '<li><button type="button" class="es-vid" data-v="' + esc(v.video_id) + '">' + pic(v) + "<b>" + esc(v.title || "Untitled") + "</b><span>" + esc(short(v.views)) + "</span></button></li>").join("") + "</ul>" +
        (!all && rest.length > limit ? '<button type="button" class="es-moreb" data-more>More</button>' : "");
    };
    const tabs = have.length > 1 ? '<div class="es-tabs" role="tablist" style="--n:' + have.length + ";--i:" + have.findIndex((p) => p.id === on) + '"><i></i>' +
      have.map((p) => '<button type="button" role="tab" data-tab="' + p.id + '" aria-selected="' + (p.id === on) + '">' + esc(p.name) + "</button>").join("") + "</div>" : "";
    el.innerHTML = (backend.demo ? '<span class="es-tag">Preview · pretend numbers</span>' : "") + tabs + '<div class="es-body">' + body() + "</div>";
    const box = el.querySelector(".es-body");
    const swap = () => {
      /* what sits under the results never jumps up when a shorter list comes in */
      box.style.minHeight = Math.max(parseFloat(box.style.minHeight) || 0, box.getBoundingClientRect().height) + "px";
      box.innerHTML = body();
    };
    el.onclick = (e) => {
      const t = e.target.closest("button");
      if (!t) return;
      if (t.dataset.tab) {
        if (t.dataset.tab === on) return;
        on = el._esOn = t.dataset.tab; all = false;
        const bar = el.querySelector(".es-tabs");
        bar.style.setProperty("--i", have.findIndex((p) => p.id === on));   // the highlight slides; the bar is not redrawn
        bar.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === t)));
        swap();
      } else if ("more" in t.dataset) { all = true; swap(); }
      else if (t.dataset.v) { const v = data.platforms[on].videos.find((x) => String(x.video_id) === t.dataset.v); if (v) detail(v, byId(on)); }
    };
    return { connected: have.length };
  }

  /* One video. Three numbers, and on YouTube the curve of who is still watching with its biggest drop marked.
     The sheet is the same height for every video on every platform. */
  let dveil = null, dFocus = null;
  function closeDetail() {
    if (!dveil || !dveil.classList.contains("open")) return;
    dveil.classList.remove("in");
    setTimeout(() => dveil.classList.remove("open"), 260);
    try { if (dFocus && dFocus.focus) dFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function bigCurve(v) {
    const r = v.retention;
    const top = Math.max(1, Math.max.apply(null, r.map((p) => p[1])));
    const X = (x) => (x * 300).toFixed(1), Y = (y) => (92 - (y / top) * 88).toFixed(1);
    const path = r.map((p, i) => (i ? "L" : "M") + X(p[0]) + " " + Y(p[1])).join("");
    let dot = "";
    if (v.drop && v.duration_s) {
      const x = v.drop.at_s / v.duration_s;
      let y = r[0][1];
      for (let i = 0; i < r.length; i++) if (r[i][0] <= x) y = r[i][1];
      dot = '<circle class="d" cx="' + X(x) + '" cy="' + Y(y) + '" r="5"/>';
    }
    return '<svg viewBox="0 0 300 96" preserveAspectRatio="none" role="img" aria-label="Viewers still watching, from the start of the video to the end"><path d="' + path + "L300 96L" + X(r[0][0]) + ' 96Z" fill="currentColor" opacity=".06"/><path d="' + path + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' + dot + "</svg>";
  }
  function detail(v, plat) {
    style();
    if (!dveil) {
      dveil = doc.createElement("div");
      dveil.className = "es-veil";
      dveil.innerHTML = '<div class="es-sheet" role="dialog" aria-modal="true" aria-labelledby="es-d-title" tabindex="-1"></div>';
      doc.body.appendChild(dveil);
      dveil.addEventListener("click", (e) => { if (e.target === dveil || e.target.closest("[data-done]")) closeDetail(); });
      dveil.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDetail(); });
    }
    const dash = "–";
    const n = (label, val) => "<div><dt>" + esc(label) + "</dt><dd>" + esc(val === "" || val === null || val === undefined ? dash : val) + "</dd></div>";
    const second = v.hook !== null && v.hook !== undefined ? n("Watching at 3 s", Math.round(v.hook * 100) + "%")
      : v.avg_watch_s !== null && v.avg_watch_s !== undefined ? n("Average watch", secs(v.avg_watch_s)) : n("Likes", short(v.likes));
    const third = v.shares !== null && v.shares !== undefined ? n("Shares", short(v.shares)) : v.saves !== null && v.saves !== undefined ? n("Saves", short(v.saves)) : n("Comments", short(v.comments));
    let curve;
    if (v.retention && v.retention.length >= 5) {
      curve = bigCurve(v) + "<p>" + (v.drop ? Math.round(v.drop.lost * 100) + "% of viewers left around " + esc(secs(v.drop.at_s)) + "." : "No sharp drop. Viewers left gradually.") + "</p>";
    } else {
      curve = '<p class="q">' + (plat.id === "youtube" ? "No drop-off curve for this video." : esc(plat.name) + " doesn’t share where viewers leave.") + "</p>";
    }
    dveil.firstChild.innerHTML = '<div class="es-grip"></div><div class="es-head"><h2 class="es-d-title" id="es-d-title">' + esc(v.title || "Untitled") + '</h2><button type="button" class="es-x" data-done aria-label="Close">' + CLOSE + "</button></div>" +
      '<dl class="es-d-nums">' + n("Views", short(v.views)) + second + third + '</dl><div class="es-d-curve">' + curve + "</div>" +
      '<div class="es-foot"><a class="es-main quiet"' + (v.url ? ' href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer"' : ' aria-disabled="true"') + ">Open on " + esc(plat.name) + "</a></div>";
    dFocus = doc.activeElement;
    dveil.classList.add("open");
    requestAnimationFrame(() => requestAnimationFrame(() => { dveil.classList.add("in"); dveil.firstChild.focus({ preventScroll: true }); }));
  }

  global.EthSocial = {
    platforms: PLATFORMS,
    setBackend(fn) {
      backend = fn; loaded = false;
      /* back from a full-page connect: show what happened, in the sheet they left from */
      const back = returned();
      if (back) status().catch(() => {}).then(() => { after(back); open({ results: back.results }); });
    },
    open: open, close: close, connect: connect, disconnect: disconnect, status: status, results: results,
    get preview() { return !!(backend && backend.demo); },
    on(fn) { listeners.push(fn); },
    get state() { return state; },
    _short: short
  };
})(window);
