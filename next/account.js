/* ═══════════════════════════════════════════════════════════
   next/account.js: plans, Tokens, top-ups, checkout, account (0.85.0)

   Research: NO UPLOAD/research/accounts-pricing-abuse-2026-11.md
   - Prices in edits, not only Tokens; the estimate before every AI edit; a
     top-up calculator; a gate that offers a top-up or a lighter level BEFORE
     an edit starts, so running out mid-edit is rare. Plan Tokens carry over one month; bought Tokens never expire.
   - Sign-in itself is next/auth.js (vcAuth).
   - Pages, not pop-ups: plans, checkout, account and "What works" are full
     screens in the home page's style; only the quick top-up before an edit
     is a sheet.

   Accounts and payments are NOT live: the owner picks the providers
   (window.OUTCLIP_ACCOUNTS {auth, pay}). Until then every surface runs as a
   labelled PREVIEW so it can be seen and tried: a balance on this device, a
   checkout that walks through the real steps and charges nothing.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  // One place for names and prices (owner decides; see ai-first-plan.md section 5).
  const PLANS = [
    { id: "free", name: "Free", month: 0, tokens: 0, for: "The editor", lines: ["Free manual editing"] },
    { id: "creator", name: "Creator", month: 9.99, tokens: 1000, for: "Posting every week", lines: ["1,000 Tokens a month", "About 18 edits"] },
    { id: "pro", name: "Pro", month: 24.99, tokens: 2800, rec: true, for: "Posting most days", lines: ["2,800 Tokens a month", "About 50 edits"] },
    // the team plan (next/team.js): 4 people (the owner and 3 more) share one Token balance; each keeps their own projects
    { id: "studio", name: "Studio", month: 59.99, tokens: 7500, seats: 4, for: "Teams and agencies", lines: ["7,500 Tokens a month, shared by the team", "4 people included", "About 130 edits"] }
  ];
  // each person beyond Studio's 4, dollars a month (owner decides; a year follows yearOf, like the plans)
  const EXTRA_SEAT = 6;
  // pay per edit: no bundle, a card on file, each edit billed at its Token price monthly
  const FLEX = { id: "flex", name: "Flex", perToken: 0.012, lines: ["No monthly bundle", "Pay only for the edits you make", "Billed once a month, cancel any time"] };
  // 0.106.6 (admin: "yearly drip yes and 10 percent discount"): a year is 12 months less 10 percent, paid once;
  // the Tokens still arrive one month at a time (the server's outclip_yearly_drip), never the year at once
  const yearOf = (p) => Math.round(p.month * 12 * 0.9 * 100) / 100;
  const TOKEN_PRICE = 0.01, MIN_TOPUP = 10;   // a $10 minimum: payment fees have a fixed part
  const STANDARD = 55, LOW = 5;               // Tokens for a typical edit, for "about N edits"

  const CFG = Object.assign({ auth: null, pay: null }, window.OUTCLIP_ACCOUNTS || window.VCLYPS_ACCOUNTS || {});
  const LIVE = !!(CFG.auth && CFG.pay);          // payments switched on
  const DATA = CFG.data || null;                // real accounts (next/supabase.js)
  // 0.137.0 prices in every currency, from the table the payment server charges from (next/money.js shows them)
  if (DATA && DATA.prices && window.EthMoney) setTimeout(() => EthMoney.load(() => DATA.prices()), 0);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "$" + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0);
  const KEY = "vc-account-preview";
  // Studio teams (next/team.js): while someone is on an active team, their AI edits use the team's Tokens, not their own
  const team = () => (window.EthTeam && EthTeam.active && EthTeam.active() ? window.EthTeam : null);
  const balance = () => { const t = team(); return t ? t.tokens() : (acc ? acc.tokens : 0); };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const save = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  let acc = load();
  const subs = [];
  const changed = () => { save(acc); subs.forEach((f) => { try { f(); } catch (e) {} }); };
  /* 0.122.x the server's word on this account's setup (eth_setup: picked a username? finished the onboarding?).
     Kept with the account's id, so a copy cached for one account never answers for another; "fresh" only once it
     was read on this page load (a cached copy may be out of date: next/onboard.js never opens on a stale one). */
  let setupFresh = null;
  const fromServer = (me) => {
    if (me) { me.setup = me.setup && typeof me.setup === "object" ? { uid: me.id, handleChosen: me.setup.handleChosen !== false, onboarded: me.setup.onboarded !== false } : null; setupFresh = me.id; }
    return me;
  };
  const setupOf = () => (acc && acc.signedIn && acc.setup && acc.id && acc.setup.uid === acc.id
    ? { handleChosen: acc.setup.handleChosen, onboarded: acc.setup.onboarded, fresh: setupFresh === acc.id } : null);
  const X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  /* ── one surface: a full page (plans, checkout, account, status) or a sheet (quick top-up) ── */
  let veil, resolveIt = null;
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
  function open(html, onMount, page) {
    if (!veil) {
      veil = document.createElement("div");
      veil.className = "acc-veil";
      veil.innerHTML = '<div class="acc-sheet" role="dialog" aria-modal="true" aria-labelledby="accTitle"></div>';
      veil.addEventListener("click", (e) => { if (e.target === veil) close(false); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && veil.classList.contains("open")) close(false); });
      document.body.appendChild(veil);
    }
    veil.classList.toggle("acc-page", !!page);
    const box = veil.firstChild;
    box.innerHTML = (page ? `<header class="acc-head"><button type="button" class="flow-brand" data-brandclose aria-label="Close"><svg class="brand-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-in" x="3" y="9.8" width="5" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-cut" x="9.5" y="9.8" width="7.5" height="4.4" rx="1.4" fill="#dc143c"/><rect x="3" y="17.6" width="18" height="4.4" rx="1.4" fill="currentColor"/></svg><span class="brand-word">Ethlenos</span></button><span class="flow-head-gap"></span><button type="button" class="acc-x" aria-label="Close">${X}</button></header><div class="acc-page-body">` : `<button type="button" class="acc-x" aria-label="Close">${X}</button>`) + html + (page ? "</div>" : "");
    box.querySelector(".acc-x").addEventListener("click", () => close(false));
    const bc = box.querySelector("[data-brandclose]"); if (bc) bc.addEventListener("click", () => close(false));
    // one history entry while the page is up (a page that replaces another keeps it): Back closes it
    if (!veil.classList.contains("open") && !(history.state && history.state.acc)) histOverlay().open("acc");
    veil.classList.add("open");
    box.scrollTop = 0;
    if (onMount) onMount(box);
    const f = box.querySelector("[autofocus]") || box.querySelector(".acc-btn, input");
    if (f) f.focus({ preventScroll: true });
    return new Promise((r) => { resolveIt = r; });
  }
  function close(v, fromPop) {
    if (!veil) return;
    const was = veil.classList.contains("open");
    veil.classList.remove("open"); const r = resolveIt; resolveIt = null; if (r) r(v);
    if (was && fromPop !== true) histOverlay().close("acc");
  }
  window.addEventListener("popstate", () => { if (veil && veil.classList.contains("open") && !(history.state && history.state.acc)) close(false, true); });

  /* ── sign in: next/auth.js; without it, a plain preview account ── */
  function openSignIn(reason) {
    if (window.vcAuth) return vcAuth.open(reason);
    return adopt("preview@device", { isNew: true }).then(() => true);
  }
  // 0.105.18: subscriptions only; nobody is given Tokens on sign-up (preview or server)
  async function adopt(email, opts) {
    if (DATA) {   // real account: the server keeps the balance
      // 0.125.0: nobody is given Tokens on sign-up. The one free Auto template is a run the server reserves (at-run), never Tokens
      const me = fromServer(await DATA.me());
      acc = Object.assign({ signedIn: !!me, preview: false, ledger: [] }, me || {});
      changed();
      return;
    }
    if (acc && acc.preview && acc.email === email) { acc.signedIn = true; changed(); return; }
    acc = { preview: !LIVE, signedIn: true, email, tokens: 0, plan: "free", ledger: [] };   // 0.105.18: no free Tokens; a plan adds them
    changed();
  }

  /* ── plans (0.105.17 redesign; admin: "looks vibe coded") ──
     Apple's subscription picker in the home page's language: the plans as one list of radio rows (name and edits
     on the left, the full price on the right), ONE selection outline that slides from row to row, the title revealed
     once, and the red button pinned at the bottom on a phone. Arrow keys move the choice.
     0.137.0 (admin 2026-12-16: "can't cancel, can't upgrade, can't add Tokens, don't know what plan I'm on, show
     each plan's perks, local currency, yearly 10% off clearly for yearly only"): one page for all of it. Your plan
     sits on top with Manage; the chosen plan's perks under the list; prices in the person's own currency
     (next/money.js, the same table the server charges from); a top-up row at the bottom. Someone already paying
     for a plan switches here (polar-manage), never buys a second plan. */
  const M = () => window.EthMoney;
  const fmtM = (n, c) => (M() ? M().fmt(n, c) : money(n / 100));
  const priceOf = (id, yearly) => (M() ? M().price(id + (yearly ? "_y" : "_m")) : Math.round((yearly ? yearOf(PLANS.find((p) => p.id === id)) : PLANS.find((p) => p.id === id).month) * 100));
  const curNow = () => (M() ? M().cur() : "usd");
  const saveOf = (id) => (M() ? M().save(id) : 10);
  const topupPrice = (n) => (M() ? M().topup(n) : Math.round(Math.max(MIN_TOPUP, n * TOKEN_PRICE) * 100));
  // what each plan includes, beyond its Tokens (owner 2026-12-16: "Creator doesn't get Khlon; Studio shares one Token pool")
  const PERKS = {
    creator: ["1,000 Tokens a month, about 18 edits", "Every AI editor except Khlon", "Exports without the Ethlenos mark", "Unused Tokens roll over for a month"],
    pro: ["2,800 Tokens a month, about 50 edits", "Khlon 2 AI editor included", "Everything in Creator"],
    studio: ["7,500 Tokens a month, about 130 edits", "4 people share one Token pool", "Invite your team from Me, each keeps their own projects", "Khlon for everyone on the team", "Everything in Pro"]
  };
  const paidPlan = () => !!(acc && acc.signedIn && PERKS[acc.plan]);
  const dateOf = (s) => (s ? new Date(s).toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" }) : "");
  // the server's word on this person's plan (polar-manage "status"); the preview makes one up from this device
  let mine0 = null;
  function planStatus() {
    if (!acc || !acc.signedIn) return Promise.resolve(null);
    if (LIVE && DATA && DATA.manage) return DATA.manage("status").then((s) => (mine0 = s)).catch(() => mine0);
    const p = acc.plan || "free";
    return Promise.resolve(mine0 = { plan: p, yearly: !!acc.yearly, preview: true,
      subscription: PERKS[p] ? { currency: curNow(), amount: priceOf(p, !!acc.yearly), renews: acc.ends ? null : new Date(Date.now() + 30 * 864e5).toISOString(), ends: acc.ends || null } : null,
      pending: acc.pending || null, refund: null });
  }
  const planWord = (id) => (id === "flex" ? "Flex" : (PLANS.find((p) => p.id === id) || PLANS[0]).name);
  // one line on the plan: "Renews 16 January 2027" / "Ends …" / "Free"
  const planLine = (s, short) => !s || !s.subscription ? (s && s.plan && s.plan !== "free" ? planWord(s.plan) + " plan" : "The editor is free. A plan adds AI edits every month.")
    : (s.yearly ? "Yearly" : "Monthly") + " · " + (short ? "" : fmtM(s.subscription.amount, s.subscription.currency) + (s.yearly ? " a year" : " a month") + " · ")
      + (s.subscription.ends ? "Ends " + dateOf(s.subscription.ends) : "Renews " + dateOf(s.subscription.renews));

  // o (0.150.0, optional): { pick: a plan id to start on, lead: the line under the heading for someone on Free }
  function openPlans(o) {
    o = o && typeof o === "object" && !o.type ? o : {};
    let yearly = !!(mine0 && mine0.yearly);
    const subs = PLANS.filter((p) => p.month > 0);
    const mine = (p) => acc && acc.signedIn && acc.plan === p.id && (!mine0 || !!mine0.yearly === yearly);
    let pick = ((subs.find((p) => p.id === o.pick && !mine(p)) || subs.find((p) => p.rec && !mine(p)) || subs.find((p) => !mine(p)) || subs[0]) || {}).id;
    const per = () => (yearly ? "a year" : "a month");
    const edits = (p) => "about " + Math.floor(p.tokens / STANDARD) + " edits";
    const meta = (p) => (mine(p) ? "Your plan" : yearly ? p.tokens.toLocaleString() + " Tokens · save " + saveOf(p.id) + "%" : p.tokens.toLocaleString() + " Tokens · " + (p.seats ? p.seats + " people" : edits(p)));
    const row = (p) => `<button type="button" class="pl-row" role="radio" data-pick="${p.id}" aria-checked="${p.id === pick}" tabindex="${p.id === pick ? 0 : -1}"${mine(p) ? " disabled" : ""}>
        <span class="pl-dot" aria-hidden="true"></span>
        <span class="pl-what"><span class="pl-name">${esc(p.name)}${p.rec ? '<span class="pl-rec">Recommended</span>' : ""}</span>
          <span class="pl-meta">${meta(p)}</span></span>
        <span class="pl-cost"><span class="pl-amt">${fmtM(priceOf(p.id, yearly))}</span><span class="pl-per">${per(p)}</span></span>
      </button>`;
    // every plan's perks drawn in one cell, only the chosen one shown: the page keeps the height of the longest
    const perks = () => `<div class="pl-perks" aria-live="polite">${subs.map((p) => `<ul class="pl-perk" data-perk="${p.id}"${p.id === pick ? "" : " hidden"} aria-label="${esc(p.name)} includes">${PERKS[p.id].map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`).join("")}</div>`;
    const saveAll = Math.round(subs.reduce((n, p) => n + saveOf(p.id), 0) / subs.length);   // each row shows its own exact saving
    const still = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const on = !!(acc && acc.signedIn);
    return open(`<div class="pl">
      <h2 id="accTitle" class="pl-h"><span class="pl-mask"><span>${paidPlan() ? "Your plan" : "Choose a plan"}</span></span></h2>
      ${o.lead && !paidPlan() ? `<p class="pl-lead">${esc(o.lead)}</p>` : on ? `<div class="pl-now"><span class="pl-now-what"><b data-now-name>${esc(planWord(acc.plan))}</b><span data-now-line>${esc(mine0 ? planLine(mine0) : paidPlan() ? "Checking your plan…" : planLine(null))}</span></span>
        <button type="button" class="pl-now-go" data-manage>${paidPlan() ? "Manage" : "Details"}</button></div>` : `<p class="pl-lead">The editor is free. A plan adds AI edits every month.</p>`}
      <div class="pl-seg" role="group" aria-label="Billing"><button type="button" data-bill="m" aria-pressed="${!yearly}">Monthly</button><button type="button" data-bill="y" aria-pressed="${yearly}">Yearly<span>Save ~${saveAll}%</span></button></div>
      <p class="pl-seg-note" data-segnote>${yearly ? "Paid once a year. Tokens still arrive every month." : `Yearly only: pay once a year and save about ${saveAll}%.`}</p>
      <div class="pl-list" role="radiogroup" aria-label="Plans"><span class="pl-ring" aria-hidden="true"></span>${subs.map(row).join("")}</div>
      ${perks()}
      <button type="button" class="pl-top" data-topup><span><b>Need Tokens now?</b><span>Top up from ${fmtM(topupPrice(1000))} for 1,000 Tokens. Bought Tokens never expire.</span></span><span aria-hidden="true">›</span></button>
      <div class="pl-bar"><button type="button" class="acc-btn pl-go" data-upgrade>Continue</button>
        <p class="pl-fine" aria-live="polite"></p>
        ${on ? "" : '<button type="button" class="pl-in" data-plan-in>Already subscribed? Sign in</button>'}</div>
    </div>`,
      (box) => {
        const list = box.querySelector(".pl-list"), ring = box.querySelector(".pl-ring");
        const place = (instant) => {   // the one outline sits on the chosen row
          const r = list.querySelector(`[data-pick="${pick}"]`); if (!r) return;
          if (instant || still()) ring.style.transition = "none";
          ring.style.height = r.offsetHeight + "px"; ring.style.transform = `translateY(${r.offsetTop}px)`;
          if (instant || still()) { void ring.offsetWidth; ring.style.transition = ""; }
        };
        const words = () => {
          const p = subs.find((x) => x.id === pick), go = box.querySelector("[data-upgrade]");
          const up = paidPlan() && mine0 && !!mine0.yearly === yearly && p.tokens > ((PLANS.find((x) => x.id === acc.plan) || {}).tokens || 0);
          go.textContent = !paidPlan() ? "Continue with " + p.name : up ? "Upgrade to " + p.name : "Switch to " + p.name;
          go.disabled = mine(p);
          box.querySelector(".pl-fine").textContent = paidPlan()
            ? (up ? "Starts now. You pay only the difference for the rest of this period." : "Starts at your next renewal. Nothing is charged today.")
            : `${fmtM(priceOf(p.id, yearly))} ${per()}. Cancel any time.`;
          box.querySelectorAll("[data-perk]").forEach((u) => { u.hidden = u.dataset.perk !== pick; });
        };
        const choosePlan = (id, focus) => {
          pick = id;
          list.querySelectorAll(".pl-row").forEach((r) => { const on = r.dataset.pick === id; r.setAttribute("aria-checked", String(on)); r.tabIndex = on ? 0 : -1; if (on && focus) r.focus(); });
          place(); words();
        };
        const paint = () => list.querySelectorAll(".pl-row").forEach((r) => {
          const p = subs.find((x) => x.id === r.dataset.pick);
          r.querySelector(".pl-amt").textContent = fmtM(priceOf(p.id, yearly)); r.querySelector(".pl-per").textContent = per();
          r.querySelector(".pl-meta").textContent = meta(p); r.disabled = !!mine(p);
        });
        list.addEventListener("click", (e) => { const r = e.target.closest(".pl-row"); if (r && !r.disabled) choosePlan(r.dataset.pick); });
        list.addEventListener("keydown", (e) => {
          const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!k) return;
          e.preventDefault(); const ids = subs.filter((p) => !mine(p)).map((p) => p.id), i = ids.indexOf(pick);
          if (ids.length) choosePlan(ids[(i + k + ids.length) % ids.length], true);
        });
        box.querySelectorAll("[data-bill]").forEach((b) => b.addEventListener("click", () => {
          yearly = b.dataset.bill === "y";
          box.querySelectorAll("[data-bill]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          box.querySelector("[data-segnote]").textContent = yearly ? "Paid once a year. Tokens still arrive every month." : `Yearly only: pay once a year and save about ${saveAll}%.`;
          paint();
          if (mine(subs.find((x) => x.id === pick))) { const n = subs.find((x) => !mine(x)); if (n) return choosePlan(n.id); }
          words();
        }));
        box.querySelector("[data-upgrade]").addEventListener("click", () => choose(pick, yearly));
        box.querySelector("[data-topup]").addEventListener("click", () => { if (!on) { close(false); openSignIn("plans"); return; } openTopUp(); });
        const mg = box.querySelector("[data-manage]"); if (mg) mg.addEventListener("click", () => openManage());
        const si = box.querySelector("[data-plan-in]"); if (si) si.addEventListener("click", () => { close(false); openSignIn("plans"); });
        words();
        place(true);
        // the server's word on the plan and the person's own prices arrive after the page is drawn: the text changes, never the layout
        if (on) planStatus().then((s) => { if (!s || !box.isConnected) return; const l = box.querySelector("[data-now-line]"); if (l) l.textContent = planLine(s); paint(); words(); });
        if (M()) M().onChange(() => { if (box.isConnected) { paint(); words(); const t = box.querySelector("[data-topup] span span"); if (t) t.textContent = `Top up from ${fmtM(topupPrice(1000))} for 1,000 Tokens. Bought Tokens never expire.`; } });
        if (window.ResizeObserver) { const ro = new ResizeObserver(() => place(true)); ro.observe(list); }
        (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => place(true));
        const t = box.querySelector(".pl-mask > span"); if (t && !still()) { t.classList.add("is-in"); requestAnimationFrame(() => requestAnimationFrame(() => t.classList.remove("is-in"))); }
      }, true);
  }
  async function choose(id, yearly) {
    if (id === "free") { close(false); if (!acc || !acc.signedIn) openSignIn("plans"); return; }
    if (!acc || !acc.signedIn) { close(false); const ok = await openSignIn("plans"); if (!ok) return; }
    const p = id === "flex" ? { id, name: FLEX.name, month: 0 } : PLANS.find((x) => x.id === id);
    // already paying for a plan: a switch, never a second plan
    if (paidPlan()) return openChange(p, yearly);
    // 0.134.1: live too, a plan goes through Review and pay, so a refused checkout can say so there
    checkout({ kind: "plan", plan: p, yearly, currency: curNow() });
  }

  /* ── 0.137.0 Manage plan: what you're on, when it renews, change, cancel or resume, and a refund when one is allowed
     (admin 2026-12-16: within 14 days, unused, minus what the refund itself costs: Polar's fee is kept). Every amount
     is the server's (polar-manage); this page only shows it. ── */
  function openManage(note) {
    if (!acc || !acc.signedIn) return openSignIn("account");
    const s0 = mine0;
    // 0.144.0 (admin: "a more sophisticated app UI"): the plan and Tokens as one card, then the things to do in one list
    return open(`<div class="mg-card"><span class="mg-k">Your plan</span>
        <h2 id="accTitle" class="mg-name" data-m-name>${esc(planWord(s0 ? s0.plan : acc.plan))}</h2>
        <span class="mg-line" data-m-line>${esc(s0 ? planLine(s0) : "Checking your plan…")}</span>
        <dl class="mg-nums"><div><dt>${team() ? "Team Tokens" : "Tokens"}</dt><dd>${acc.unlimited ? "Unlimited" : balance().toLocaleString()}</dd></div>
          <div><dt>Includes</dt><dd data-m-perk>${esc(PERKS[acc.plan] ? PERKS[acc.plan][1] : "Manual editing")}</dd></div></dl></div>
      <div class="mg-pend" data-m-pend hidden><span data-m-pend-t></span><button type="button" class="acc-link" data-keep>Keep current plan</button></div>
      <p class="acc-msg" role="status" aria-live="polite">${esc(note || "")}</p>
      <div class="mg-group"><button type="button" class="mg-row" data-change>${paidPlan() ? "Change plan" : "See plans"}</button><button type="button" class="mg-row" data-top>Top up Tokens</button></div>
      <div class="acc-refund mg-refund" data-m-ref hidden><p class="acc-fine" data-m-ref-t></p><div class="mg-group"><button type="button" class="mg-row" data-refund></button></div></div>
      <div class="mg-group mg-danger"><button type="button" class="mg-row acc-del" data-cancel hidden>Cancel plan</button></div>
      <p class="acc-fine mg-fine" data-m-rule>Purchases can be refunded within 14 days while none of their Tokens have been used. The payment provider's fee isn't refunded.</p>`,
      (box) => {
        const msg = box.querySelector(".acc-msg");
        const paint = (s) => {
          if (!s || !box.isConnected) return;
          box.querySelector("[data-m-name]").textContent = planWord(s.plan);
          box.querySelector("[data-m-line]").textContent = planLine(s);
          const pend = box.querySelector("[data-m-pend]"); pend.hidden = !s.pending;
          if (s.pending) box.querySelector("[data-m-pend-t]").textContent = `${planWord(s.pending.plan)}, ${s.pending.yearly ? "yearly" : "monthly"}, from ${dateOf(s.pending.at)}.`;
          const rf = box.querySelector("[data-m-ref]"); rf.hidden = !s.refund;
          if (s.refund) {
            box.querySelector("[data-m-ref-t]").textContent = `Your ${s.refund.what && s.refund.what.startsWith("topup") ? "top-up" : planWord(String(s.refund.what).split("_")[0]) + " payment"} can be refunded. You'd get ${fmtM(s.refund.back, s.refund.currency)} back${s.refund.kept ? " (" + fmtM(s.refund.kept, s.refund.currency) + " is the payment provider's fee, which isn't refunded)" : ""}. Its ${(+s.refund.tokens).toLocaleString()} Tokens are removed${s.refund.what && !s.refund.what.startsWith("topup") ? " and the plan ends now" : ""}.`;
            box.querySelector("[data-refund]").textContent = "Refund " + fmtM(s.refund.back, s.refund.currency);
          }
          box.querySelector("[data-m-rule]").hidden = !!s.refund;
          const c = box.querySelector("[data-cancel]"); c.hidden = !s.subscription;
          if (s.subscription) c.textContent = s.subscription.ends ? "Keep my plan (undo cancel)" : "Cancel plan";
          c.classList.toggle("acc-undo", !!(s.subscription && s.subscription.ends));
        };
        const run = async (btn, action, extra, done) => {
          btn.disabled = true; msg.textContent = "";
          try { paint(await manageAct(action, extra)); msg.textContent = done; } catch (e) { msg.textContent = e.message || "That didn't go through. Try again."; }
          btn.disabled = false;
        };
        box.querySelector("[data-change]").addEventListener("click", () => openPlans());
        box.querySelector("[data-top]").addEventListener("click", () => openTopUp());
        box.querySelector("[data-keep]").addEventListener("click", (e) => run(e.currentTarget, "keep", null, "Done. You stay on your current plan."));
        box.querySelector("[data-cancel]").addEventListener("click", (e) => {
          const s = mine0;
          if (s && s.subscription && s.subscription.ends) return run(e.currentTarget, "resume", null, "Done. Your plan renews as usual.");
          openConfirm({ h: `Cancel ${planWord(s ? s.plan : acc.plan)}?`, p: `You keep it, and its Tokens, until ${dateOf(s && s.subscription ? s.subscription.renews : null) || "the end of the period you paid for"}. Nothing more is charged. After that you're on Free.`, yes: "Cancel plan", no: "Keep my plan",
            action: "cancel", done: "Cancelled. Nothing more is charged." });
        });
        box.querySelector("[data-refund]").addEventListener("click", (e) => {
          const r = mine0 && mine0.refund; if (!r) return;
          openConfirm({ h: `Refund ${fmtM(r.back, r.currency)}?`, p: box.querySelector("[data-m-ref-t]").textContent + " The money goes back to your card in 5 to 10 days.", yes: "Refund", no: "Not now",
            action: "refund", extra: { order: r.order }, done: "Refunded. The payment provider emails you a receipt." });
        });
        if (s0) paint(s0);
        planStatus().then(paint);
      }, true);
  }
  // one plan action, on the server (or this device in the preview); the new status comes back
  async function manageAct(action, extra) {
    let s;
    if (LIVE && DATA && DATA.manage) s = mine0 = await DATA.manage(action, extra);
    else { previewManage(action, extra); s = await planStatus(); }
    try { await window.vcAccount.reload(); } catch (e) {}
    return s;
  }
  // a yes-or-no page in the app's own look; yes runs the action here, then Manage plan says how it went
  function openConfirm(o) {
    return open(`<h2 id="accTitle" class="acc-h2">${esc(o.h)}</h2><p class="acc-lead">${esc(o.p)}</p>
      <p class="acc-msg" role="alert" aria-live="polite"></p>
      <button type="button" class="acc-btn acc-wide" data-yes>${esc(o.yes)}</button>
      <button type="button" class="acc-btn acc-ghost acc-wide acc-mt8" data-no>${esc(o.no)}</button>`,
      (box) => {
        box.querySelector("[data-no]").addEventListener("click", () => openManage());
        box.querySelector("[data-yes]").addEventListener("click", async (e) => {
          const b = e.currentTarget, was = b.textContent; b.disabled = true; b.textContent = "One moment…";
          try { await manageAct(o.action, o.extra); openManage(o.done); }
          catch (err) { box.querySelector(".acc-msg").textContent = err.message || "That didn't go through. Try again."; b.disabled = false; b.textContent = was; }
        });
      }, true);
  }
  // switching from one plan to another: an upgrade now, anything else at the renewal
  function openChange(p, yearly) {
    const s = mine0, cur = PLANS.find((x) => x.id === acc.plan) || {};
    const up = !!(s && !!s.yearly === yearly && p.tokens > (cur.tokens || 0));
    const when = s && s.subscription ? dateOf(s.subscription.renews || s.subscription.ends) : "your next renewal";
    const price = `${fmtM(priceOf(p.id, yearly))} ${yearly ? "a year" : "a month"}`;
    return open(`<p class="acc-eyebrow">Change plan</p><h2 id="accTitle" class="acc-h1">${up ? "Upgrade to " : "Switch to "}${esc(p.name)}</h2>
      <p class="acc-lead">${up
        ? `Starts now. Today you pay only the difference for the rest of this ${s && s.yearly ? "year" : "month"}, and the extra ${(p.tokens - (cur.tokens || 0)).toLocaleString()} Tokens are added right away. Then ${price}.`
        : `Starts on ${esc(when)}, when your plan renews. Until then you keep ${esc(cur.name || "your plan")} and its Tokens. Then ${price}. Nothing is charged today.`}</p>
      <dl class="acc-order"><div><dt>New plan</dt><dd>${esc(p.name)}, ${yearly ? "yearly" : "monthly"}</dd></div><div><dt>Includes</dt><dd>${esc(PERKS[p.id][1])}</dd></div></dl>
      <p class="acc-msg" role="alert" aria-live="polite"></p>
      <button type="button" class="acc-btn acc-wide" data-go>${up ? "Upgrade now" : "Switch on " + esc(when)}</button>
      <button type="button" class="acc-btn acc-ghost acc-wide acc-mt8" data-back>Not now</button>`,
      (box) => {
        box.querySelector("[data-back]").addEventListener("click", () => openPlans());
        box.querySelector("[data-go]").addEventListener("click", async (e) => {
          const b = e.currentTarget; b.disabled = true; b.textContent = up ? "Upgrading…" : "Saving…";
          try {
            await manageAct("change", { plan: p.id, yearly, up });
            if (up) return (LIVE ? arrived : paid)({ kind: "plan", plan: p, yearly }, `${p.name}, ${yearly ? "yearly" : "monthly"}`);
            openManage(`Done. ${p.name} starts on ${when}.`);
          } catch (err) { box.querySelector(".acc-msg").textContent = err.message || "That didn't go through. Try again."; b.disabled = false; b.textContent = up ? "Upgrade now" : "Switch on " + when; }
        });
      }, true);
  }
  // the preview (no payments): the same steps on this device only, nothing charged
  function previewManage(action, x) {
    if (action === "change") { if (x.up) { const p = PLANS.find((q) => q.id === x.plan), was = PLANS.find((q) => q.id === acc.plan) || { tokens: 0 }; acc.tokens += p.tokens - was.tokens; acc.ledger.push({ at: Date.now(), d: p.tokens - was.tokens, why: "Upgrade to " + p.name + " plan (preview, nothing charged)" }); acc.plan = x.plan; acc.yearly = x.yearly; acc.pending = null; } else acc.pending = { plan: x.plan, yearly: x.yearly, at: new Date(Date.now() + 30 * 864e5).toISOString() }; }
    if (action === "keep") acc.pending = null;
    if (action === "cancel") acc.ends = new Date(Date.now() + 30 * 864e5).toISOString();
    if (action === "resume") acc.ends = null;
    changed();
  }

  /* ── checkout PREVIEW: the real steps, nothing charged ──
     Live (0.135.0), the card is taken in this same page (next/pay.js): Stripe's
     secure card field in our style, Polar as the seller. Ethlenos never sees
     card details. The preview shows the order and charges nothing. */
  function checkout(o) {
    const isPlan = o.kind === "plan", flex = isPlan && o.plan.id === "flex", seat = o.kind === "seat";
    // 0.137.0 in the person's own currency (next/money.js); Flex and a team seat stay in US dollars
    const usd = seat || flex;
    if (!usd && !o.currency) o.currency = curNow();
    const amount = seat ? Math.round((o.yearly ? yearOf({ month: EXTRA_SEAT }) : EXTRA_SEAT) * 100) : isPlan ? (flex ? 0 : priceOf(o.plan.id, o.yearly)) : topupPrice(o.tokens);
    const show = (n) => (usd ? money(n / 100) : fmtM(n));
    const what = seat ? "One more person on Studio" : isPlan ? (flex ? "Flex, pay per edit" : `${o.plan.name}, ${o.yearly ? "yearly" : "monthly"}`) : `${o.tokens.toLocaleString()} Tokens`;
    const gets = seat ? "A place on your team for one more person" : isPlan ? (flex ? "Edits billed at $0.012 a Token, once a month" : `${(o.plan.tokens || 0).toLocaleString()} Tokens ${o.yearly ? "every month for a year" : "every month"}${o.plan.seats ? ", shared by up to " + o.plan.seats + " people" : ""}`) : `About ${Math.floor(o.tokens / STANDARD)} Standard edits; never expire${team() ? ", added to the team balance" : ""}`;
    const per = (isPlan && !flex) || seat ? (o.yearly ? " a year" : " a month") : "";
    // 0.135.0: live, the card is taken right here, in our own page (next/pay.js), not on another site
    const HERE = LIVE && CFG.pay.here && window.EthPay;
    if (HERE) return open(`
      <p class="acc-eyebrow">Checkout</p>
      <h2 id="accTitle" class="acc-h1">Review and pay</h2>
      <dl class="acc-order"><div><dt>Item</dt><dd>${esc(what)}</dd></div><div><dt>You get</dt><dd>${esc(gets)}</dd></div>
        <div><dt>Tax</dt><dd data-tax>From your address</dd></div>
        <div><dt>${flex ? "Today" : "Total"}</dt><dd><b data-total>${show(amount)}</b>${per}</dd></div></dl>
      <div class="pay-box" data-payform></div>`,
      (box) => {
        const tax = box.querySelector("[data-tax]"), tot = box.querySelector("[data-total]");
        const fmt = (c, cur) => fmtM(c, cur);
        EthPay.mount(box.querySelector("[data-payform]"), CFG.pay.here(o), {
          email: acc && acc.email,
          // where the price already includes tax (VAT countries), the total stays and the tax line says so
          total: (c, t, cur, how) => { tot.textContent = fmt(c, cur); tax.textContent = t == null ? "From your address" : how === "inclusive" ? fmt(t, cur) + " included" : fmt(t, cur); },
          paid: () => arrived(o, what)
        });
      }, true);
    return open(`
      <p class="acc-eyebrow">Checkout</p>
      <h2 id="accTitle" class="acc-h1">Review and pay</h2>
      <dl class="acc-order"><div><dt>Item</dt><dd>${esc(what)}</dd></div><div><dt>You get</dt><dd>${esc(gets)}</dd></div>
        <div><dt>${flex ? "Today" : "Total"}</dt><dd><b>${show(amount)}</b>${per}</dd></div></dl>
      <button type="button" class="acc-btn acc-wide" data-pay>Continue to secure checkout</button>
      ${LIVE ? "" : DATA ? `<p class="acc-preview-note">Payments open soon. Nothing is charged.</p>` : `<p class="acc-preview-note">Preview: the live site opens the provider's checkout here. This one charges nothing and adds ${seat ? "the place to your preview team" : (isPlan ? "the plan" : "the Tokens") + " to your preview balance"}.</p>`}`,
      (box) => box.querySelector("[data-pay]").addEventListener("click", () => {
        if (LIVE) {
          // 0.134.1: Polar's page opens; if the server refuses (test mode, or Polar is down) the button says so for a moment
          const b = box.querySelector("[data-pay]"), was = b.textContent;
          b.disabled = true; b.textContent = "Opening secure checkout…";
          // the message goes in the button itself, so the sheet never changes height
          return Promise.resolve(CFG.pay.checkout(o)).catch(() => { b.textContent = "Checkout isn't available right now"; b.setAttribute("role", "alert"); setTimeout(() => { b.disabled = false; b.textContent = was; b.removeAttribute("role"); }, 3500); });
        }
        // real accounts, payments not connected yet: no pretend Tokens on a real balance
        if (DATA) { const b = box.querySelector("[data-pay]"); b.disabled = true; b.textContent = "Payments open soon"; return; }
        // Studio's Tokens and a team owner's top-ups go into the team balance (next/team.js), as on the server
        if (seat) { if (window.EthTeam) EthTeam.addSeat(); }
        else if (isPlan) { acc.plan = o.plan.id; if (!flex) { if (o.plan.seats && window.EthTeam) { acc.ledger.push({ at: Date.now(), d: 0, why: o.plan.name + " plan (preview, nothing charged; Tokens to the team)" }); changed(); EthTeam.fund(o.plan.tokens, o.plan.name + " plan (preview, nothing charged)"); } else { acc.tokens += o.plan.tokens; acc.ledger.push({ at: Date.now(), d: o.plan.tokens, why: o.plan.name + " plan (preview, nothing charged)" }); } } }
        else if (team() && EthTeam.isOwner()) EthTeam.fund(o.tokens, "Top-up (preview, nothing charged)");
        else { acc.tokens += o.tokens; acc.ledger.push({ at: Date.now(), d: o.tokens, why: "Top-up (preview, nothing charged)" }); }
        changed();
        paid(o, what);
      }), true);
  }
  /* 0.135.0: paid in our own page. The Tokens come from Polar's signed message to our server (polar-webhook),
     usually within seconds: wait for the account to show them, then say so. Nothing is added from here. */
  async function arrived(o, what) {
    const was = JSON.stringify([acc && acc.tokens, acc && acc.plan, team() && team().tokens()]);
    const r0 = resolveIt;   // whoever opened the checkout still gets its answer, after the screens below
    open(`<p class="acc-eyebrow">Checkout</p><h2 id="accTitle" class="acc-h1">Payment received</h2>
      <p class="acc-lead">Adding it to your account…</p>`, null, true);
    for (let i = 0; i < 20; i++) {
      try { await window.vcAccount.reload(); if (window.EthTeam && EthTeam.reload) await EthTeam.reload(); } catch (e) {}
      if (JSON.stringify([acc && acc.tokens, acc && acc.plan, team() && team().tokens()]) !== was) { resolveIt = r0; return paid(o, what); }
      await new Promise((r) => setTimeout(r, 1500));
    }
    const r = r0; resolveIt = null;
    open(`<h2 id="accTitle" class="acc-h1">Payment received</h2>
      <p class="acc-lead">${esc(what)}. It can take a minute to show on your account; your receipt is on its way by email.</p>
      <button type="button" class="acc-btn acc-wide" data-back>Back to editing</button>`,
      (box) => box.querySelector("[data-back]").addEventListener("click", () => close(true)), true).then((v) => { if (r) r(v); });
  }
  function paid(o, what) {
    const r = resolveIt; resolveIt = null;
    open(`<div class="acc-done" aria-hidden="true"><svg viewBox="0 0 52 52" width="64" height="64"><circle cx="26" cy="26" r="24" fill="none"/><path d="M15 27l7 7 15-16" fill="none"/></svg></div>
      <h2 id="accTitle" class="acc-h1">${o.kind === "plan" ? "You're on " + esc(o.plan.name) : o.kind === "seat" ? "Place added" : "Tokens added"}</h2>
      <p class="acc-lead">${esc(what)}. ${team() ? "The team balance is " : "Your balance is "}${balance().toLocaleString()} Tokens.${LIVE ? "" : " Preview: nothing was charged."}</p>
      <button type="button" class="acc-btn acc-wide" data-back>Back to editing</button>`,
      (box) => box.querySelector("[data-back]").addEventListener("click", () => close(true)), true).then((v) => { if (r) r(v); });
  }

  /* ── the top-up calculator (any amount) ── */
  function calcHtml(min) {
    return `<div class="acc-calc"><label for="accTokN">Tokens</label>
      <div class="acc-calc-row"><input id="accTok" type="range" min="${min || 1000}" max="20000" step="100" aria-label="Tokens"><input id="accTokN" type="number" inputmode="numeric" min="${min || 1000}" max="100000" step="100"></div>
      <p class="acc-calc-out"><b id="accPrice"></b> <span id="accEdits"></span></p>
      <button type="button" class="acc-btn" id="accBuy">Top up</button></div>`;
  }
  function calcWire(box, start, onDone) {
    const r = box.querySelector("#accTok"), n = box.querySelector("#accTokN");
    const set = (v) => { v = Math.max(+r.min, Math.round(+v / 100) * 100 || +r.min); r.value = Math.min(v, +r.max); n.value = v;
      box.querySelector("#accPrice").textContent = fmtM(topupPrice(v));
      box.querySelector("#accEdits").textContent = `about ${Math.floor(v / STANDARD)} edits`; };
    r.addEventListener("input", () => set(r.value));
    n.addEventListener("change", () => set(n.value));
    set(start);
    box.querySelector("#accBuy").addEventListener("click", async () => {
      if (!acc || !acc.signedIn) { close(false); if (!(await openSignIn("plans"))) return; }
      const after = onDone;
      checkout({ kind: "topup", tokens: +n.value, currency: curNow() }).then((v) => { if (after) after(v); });
    });
  }

  /* ── the gate before an AI edit: enough Tokens for the UPPER estimate ── */
  async function ready({ reason, need, low, lighter, note, google }) {
    if (!acc || !acc.signedIn) { const ok = await openSignIn(reason); if (!ok) return false; }
    if (acc.unlimited || balance() >= need) return true;   // 0.105.0: the owner's accounts are unlimited
    const have = balance(), member = team() && !EthTeam.isOwner();
    if (typeof lighter === "function") lighter = lighter(have);
    const start = Math.max(1000, Math.ceil((need - have) / 100) * 100);
    // its own promise: a checkout opened from here replaces the sheet, and its result decides
    return new Promise((res) => {
      let settled = false;
      const fin = (v) => { if (!settled) { settled = true; res(v); } };
      open(`
      <h2 id="accTitle" class="acc-h2">${member ? "Not enough team Tokens" : "Top up first"}</h2>
      ${note ? `<p class="acc-lead acc-why">${esc(note)}</p>` : ""}${google && canGoogle() ? '<button type="button" class="acc-btn acc-ghost acc-wide acc-google" data-google>Continue with Google</button><p class="acc-err" data-google-err role="alert"></p>' : ""}
      <p class="acc-lead">Needs ${low === need ? need : low + "-" + need} Tokens. ${team() ? "The team has" : "You have"} ${have.toLocaleString()}.${member ? " The team owner can top up the team balance." : ""}</p>
      ${member ? "" : calcHtml(Math.max(100, Math.ceil((need - have) / 100) * 100))}
      ${lighter ? `<button type="button" class="acc-btn acc-ghost acc-wide" data-lighter>Use ${esc(lighter.name)} instead (${lighter.low}-${lighter.need})</button>` : `<p class="acc-fine">Or choose a lighter effort level: Low edits use about ${LOW} Tokens.</p>`}`,
        (box) => {
          if (!member) calcWire(box, start, (v) => fin(!!v && balance() >= need));
          const l = box.querySelector("[data-lighter]");
          if (l) l.addEventListener("click", () => { lighter.apply(); close(true); fin(true); });
          const g = box.querySelector("[data-google]");
          if (g) g.addEventListener("click", async () => { g.disabled = true; const r = await googleSignIn(); if (r && !r.ok) { g.disabled = false; box.querySelector("[data-google-err]").textContent = r.message || "Google sign-in isn't available right now."; } });
        }).then((v) => { if (!v) fin(false); });
    });
  }
  // if a long edit still runs out (backend era), this lets it carry on
  function continueSheet(more) {
    return open(`<p class="acc-eyebrow">Almost done</p><h2 id="accTitle" class="acc-h2">Keep going?</h2><p class="acc-lead">The edit needs about ${more} more Tokens to finish. Top up and it carries on from where it stopped; nothing done so far is lost.</p>${calcHtml(Math.max(100, Math.ceil(more / 100) * 100))}`,
      (box) => calcWire(box, Math.max(1000, Math.ceil(more / 100) * 100), () => {}));
  }
  // a top-up on its own (the Team tab's Top up: a team owner's top-up goes to the team balance)
  function openTopUp() {
    if (!acc || !acc.signedIn) return openSignIn("plans");
    return open(`<h2 id="accTitle" class="acc-h2">Top up</h2><p class="acc-lead">${team() ? "Added to the team balance. The team has" : "You have"} ${balance().toLocaleString()} Tokens. Bought Tokens never expire.</p>${calcHtml(1000)}`,
      (box) => calcWire(box, 1000, () => {}));
  }
  /* ── 0.125.0 the server takes an edit's Tokens BEFORE it starts (free-run.sql) ──
     Live accounts: begin(meta) asks the server (eth_clip_begin), which works out the price itself and takes it from
     the right balance (the team's, the person's, or nothing for an unlimited account); end(run, ok) closes the run,
     and a stopped or failed one may get its Tokens back. An Auto template goes through atRun (the at-run function),
     which reserves the free run or the Tokens and makes the AI call in one step. The browser decides no price.
     The preview (no accounts, DATA null) has no server: begin takes nothing and end(run, true) takes the Tokens
     from the balance on this device, exactly as the old charge did after an edit. */
  const whyOf = (meta) => (meta && meta.level ? meta.level[0].toUpperCase() + meta.level.slice(1) + (meta.fast ? " + Fast" : "") + " edit" : meta && meta.template ? "Auto template" : "Edit");
  const PREVIEW_RUNS = {};
  let previewSeq = 0;
  // after the server answered: its number is the balance; the history and the team's numbers are read again
  function settle(r) {
    if (!acc) return;
    if (r && typeof r.left === "number" && isFinite(r.left)) acc.tokens = r.left;
    changed();
    if (DATA) DATA.me().then(fromServer).then((me) => { if (me && acc && acc.signedIn && me.id === acc.id) { acc = Object.assign({ signedIn: true, preview: false }, me); changed(); } }).catch(() => {});
    if (window.EthTeam && EthTeam.load && (team() || (r && r.mode === "team"))) { try { EthTeam.load(); } catch (e) {} }
  }
  function localCharge(n, meta) {
    if (!acc) return 0;
    const why0 = whyOf(meta);
    if (acc.unlimited) { (acc.ledger = acc.ledger || []).push({ at: Date.now(), d: 0, why: why0 + " (unlimited)" }); changed(); return 0; }
    if (team()) {   // from the team balance; this person's own history notes the edit, their own Tokens don't move
      n = EthTeam.spend(n, why0);
      (acc.ledger = acc.ledger || []).push({ at: Date.now(), d: 0, why: why0 + " (team Tokens)" }); changed();
      return n;
    }
    n = Math.min(n, acc.tokens);
    acc.tokens -= n; (acc.ledger = acc.ledger || []).push({ at: Date.now(), d: -n, why: why0 });
    changed();
    return n;
  }
  // meta: { level, model, fast, secs, cost } (cost: the preview's price; the server works out its own)
  async function begin(meta) {
    meta = meta || {};
    if (!acc || !acc.signedIn) return { ok: false, why: "signin" };
    if (!DATA) {
      const run = "preview-" + (++previewSeq);
      PREVIEW_RUNS[run] = { cost: Math.max(0, Math.round(+meta.cost || 0)), meta: meta };
      return { ok: true, run: run, cost: PREVIEW_RUNS[run].cost, mode: "preview", left: balance() };
    }
    if (!DATA.clipBegin) return { ok: false, why: "offline" };
    let r = null;
    try { r = await DATA.clipBegin(meta.level, meta.model, !!meta.fast, meta.secs); } catch (e) { r = null; }
    if (!r || typeof r !== "object") return { ok: false, why: "offline" };
    if (r.ok) settle(r);
    return r;
  }
  // ok: the edit finished. Returns { ok, refunded, left, spent }: spent is what the edit took in the end
  async function end(run, ok) {
    if (!run) return { ok: false, refunded: false, spent: 0 };
    if (!DATA) {
      const p = PREVIEW_RUNS[run]; delete PREVIEW_RUNS[run];
      if (!p) return { ok: false, refunded: false, spent: 0 };
      const spent = ok ? localCharge(p.cost, p.meta) : 0;
      return { ok: true, refunded: false, left: balance(), spent: spent };
    }
    if (!DATA.clipEnd) return { ok: false, refunded: false, why: "offline" };
    let r = null;
    try { r = await DATA.clipEnd(run, !!ok); } catch (e) { r = null; }
    if (!r || typeof r !== "object") r = { ok: false, why: "offline" };
    settle(r);
    return Object.assign({ refunded: false }, r);
  }
  // an Auto template's AI call, live accounts only (the preview keeps the on-device path in app.js)
  async function atRun(body) {
    if (!DATA || !DATA.atRun) return { ok: false, why: "offline" };
    if (!acc || !acc.signedIn) return { ok: false, why: "signin" };
    let sig = { device: "", fp: "" }, tok = "";
    try { if (window.vcTrust && vcTrust.signals) sig = await vcTrust.signals(); } catch (e) {}
    try { if (window.vcTrust && vcTrust.turnstile) tok = (await vcTrust.turnstile()) || ""; } catch (e) { tok = ""; }
    let r = null;
    try { r = await DATA.atRun(Object.assign({}, body || {}, { device: (sig && sig.device) || "", fp: (sig && sig.fp) || "", turnstile: tok })); } catch (e) { r = null; }
    if (!r || typeof r !== "object") r = { ok: false, why: "offline" };
    settle(r);   // a refusal carries no balance; the read that follows still brings the true one
    return r;
  }
  // is the one free Auto template there for this account? Only ever "free" when the server says so.
  async function freeState() {
    if (!DATA || !DATA.freeState) return { free: false, why: "preview" };
    if (!acc || !acc.signedIn) return { free: false, why: "signin" };
    if (acc.unlimited) return { free: false, why: "unlimited" };
    try { const r = await DATA.freeState(); return r && typeof r === "object" ? { free: r.free === true, why: r.free === true ? null : r.why || "off" } : { free: false, why: "offline" }; }
    catch (e) { return { free: false, why: "offline" }; }
  }
  /* The words for why the free template was not given (the server's free_why), and for a run that could not start.
     Plain, and none of them promises anything. "" when there is nothing to say (signed out, switched off). */
  const FREE_WHY = {
    needs_google: "Sign in with Google to get your free template.",
    used: "Your free template has been used.",
    device: "This device has already used its free template.",
    device_missing: "This device has already used its free template.",
    network: "Free templates aren't available on a VPN or a server network. Turn it off and try again.",
    budget: "Free templates are done for today. Back tomorrow.",
    busy: "Busy right now. Try again in a minute.",
    bot: "Couldn't check this browser. Reload and try again."
  };
  const freeText = (why) => FREE_WHY[why] || "";
  const RUN_WHY = {
    tokens: "Not enough Tokens for this edit.",
    busy: "Busy right now. Try again in a minute.",
    account: "Your account isn't ready yet. Sign out, sign in again and try once more.",
    signin: "Sign in to make this edit.",
    no_speech: "No speech was heard. This template needs you talking.",
    too_long: "This video is too long for a template. Use one under 4 minutes.",
    bad: "This template couldn't be started. Reload the app and try again.",
    plan: "Khlon is part of Pro and Studio.",
    ai: "The AI couldn't fill the template this time. Try again.",
    offline: "Couldn't reach Ethlenos. Check your connection and try again.",
    server: "Something went wrong on our side. Try again in a minute."
  };
  const runText = (why) => RUN_WHY[why] || RUN_WHY.server;
  // Google sign-in from a sheet (the free template needs it): the same email lands on the same account
  const canGoogle = () => { const C = window.OUTCLIP_CONFIG || {}; return !!(CFG.auth && CFG.auth.redirect && DATA && (C.oauth || []).indexOf("google") >= 0); };
  async function googleSignIn() {
    if (!canGoogle()) return { ok: false, message: "Google sign-in isn't available right now." };
    try { sessionStorage.setItem("eth-auth-redirect", JSON.stringify({ reason: "edit", at: Date.now() })); } catch (e) {}
    try { const r = await CFG.auth.redirect("google"); if (r && !r.ok) { try { sessionStorage.removeItem("eth-auth-redirect"); } catch (e) {} } return r || { ok: true }; }
    catch (e) { return { ok: false, message: "Google sign-in isn't available right now." }; }
  }

  /* ── account ── */
  function openAccount() {
    if (!acc || !acc.signedIn) return openSignIn("account");
    const plan = acc.plan === "flex" ? "Flex" : (PLANS.find((p) => p.id === acc.plan) || PLANS[0]).name;
    return open(`<p class="acc-eyebrow">Account</p><h2 id="accTitle" class="acc-h1 acc-mail" style="--n:${(acc.email || "Your account").length}" title="${esc(acc.email || "")}">${esc(acc.email || "Your account")}</h2>
      <dl class="acc-order"><div><dt>Plan</dt><dd>${esc(plan)}${window.ETH_PUBLIC ? "" : ' <button type="button" class="acc-link" data-manage>Manage</button>'}</dd></div>${window.ETH_PUBLIC ? "" : `<div><dt>${team() ? "Team Tokens" : "Tokens"}</dt><dd><b>${acc.unlimited ? "Unlimited" : balance().toLocaleString()}</b></dd></div>`}<div><dt>Member since</dt><dd>${acc.since ? new Date(acc.since).toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" }) : "Today"}</dd></div><div><dt>Edits made</dt><dd>${(acc.ledger || []).filter((l) => /edit/i.test(l.why || "")).length}</dd></div></dl>
      <div class="acc-actions">${acc.unlimited || window.ETH_PUBLIC ? "" : '<button type="button" class="acc-btn" data-plans>${paidPlan() ? "Plans" : "Upgrade"}</button>'}<button type="button" class="acc-btn acc-ghost" data-out>Sign out</button></div>${DATA ? '<button type="button" class="acc-del" data-del>Delete account</button>' : ""}
      <p class="acc-eyebrow acc-mt">History</p><ul class="acc-ledger">${acc.ledger.filter((l) => !(l.d === 0 && /welcome/i.test(l.why || ""))).map((l) => (/welcome/i.test(l.why || "") ? Object.assign({}, l, { why: "Free Tokens" }) : l)).slice(-20).reverse().map((l) => `<li><span>${esc(l.why)}</span><b>${l.d > 0 ? "+" : ""}${l.d}</b></li>`).join("")}</ul>`,
      (box) => {
        const pl = box.querySelector("[data-plans]"); if (pl) pl.addEventListener("click", () => openPlans());
        const mg = box.querySelector("[data-manage]"); if (mg) mg.addEventListener("click", () => openManage());
        // 0.105.11: the CSS size is a guess from the length; measure and step down until the email truly fits on one line
        const fit = () => { const h = box.querySelector(".acc-mail"); if (!h || !h.clientWidth) return; h.style.fontSize = ""; let fs = parseFloat(getComputedStyle(h).fontSize); while (h.scrollWidth > h.clientWidth && fs > 14) { fs -= 1; h.style.fontSize = fs + "px"; } };
        requestAnimationFrame(fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
        box.querySelector("[data-out]").addEventListener("click", () => { close(false); signOut(); });
        const del = box.querySelector("[data-del]"); if (del) del.addEventListener("click", () => { close(false); setTimeout(deleteAccount, 220); });
      }, true);
  }

  /* ── what works right now (the owner asked to see it plainly) ── */
  const STATUS = [
    ["Works", "Templates, Auto clip and the workspace", "Pick, drop footage, edit, steer, Fine-tune. Runs on the live site."],
    ["Works", "The AI edit", "Today's AI editor, on the live site (not on a local copy). The new editor with real effort levels comes when the Claude key is on (December)."],
    ["Works", "Manual editor and export", "The full timeline and 1080p export, free."],
    ["Estimate", "Effort levels and Token estimates", "The menu, estimates and the top-up check work; the numbers become exact once real edits are measured."],
    DATA ? ["Works", "Sign up, sign in, reset password", "Real accounts on Ethlenos's server. Codes arrive by email."] : ["Preview", "Sign up, sign in, reset password", "Every screen works on this device. The code shows as an in-app notice instead of an email."],
    ["Preview", "Plans, top-ups and checkout", "Every step works and adds to a preview balance; nothing is charged until payments are connected."],
    DATA ? ["Works", "Tokens balance", "Kept on the server with your account."] : ["Preview", "Tokens balance", "Kept on this device only."],
    ["Works", "One free Auto template", "Each person can get one free Auto template, after signing in with Google. It is a single run, never Tokens. Auto clip needs Tokens, and plans are subscriptions."],
    DATA ? ["Works", "Tokens are taken on the server", "The server takes an edit's Tokens before the edit starts. A stopped or failed Auto clip gets them back, a limited number of times a day."] : ["Preview", "Tokens are taken on the server", "With real accounts the server takes an edit's Tokens before it starts. On this device the preview balance stands in."],
    ["Works", "Yearly plans", "10% off, paid once a year. The Tokens arrive one month at a time, with the same one-month rollover."],
    ["Not yet", "Apple and Google sign-in", "Needs the sign-in service and Apple and Google developer accounts (owner)."]
  ];
  function openStatus() {
    return open(`<p class="acc-eyebrow">Preview build</p><h2 id="accTitle" class="acc-h1">What works right now</h2>
      <p class="acc-lead">Everything below can be tried. Nothing is charged and nothing about you leaves this device until accounts and payments are connected.</p>
      <ul class="acc-status">${STATUS.map(([s, t, d]) => `<li><span class="acc-state" data-s="${s.replace(" ", "").toLowerCase()}">${s}</span><div><b>${esc(t)}</b><p>${esc(d)}</p></div></li>`).join("")}</ul>`, null, true);
  }

  if (DATA) {
    // 0.93.0: the server decides who is signed in; a stale local copy (signed out elsewhere, session expired) is cleared
    const refresh = () => DATA.me().then(fromServer).then((me) => { if (me) { acc = Object.assign({ signedIn: true, preview: false }, me); changed(); } else if (acc && acc.signedIn) { acc = Object.assign({}, acc, { signedIn: false }); changed(); } }).catch(() => {});
    refresh();
    DATA.onSignedIn(refresh);
  }

  // 0.111.0 sign out and delete account, from the account page and from Settings
  function signOut() {
    acc = Object.assign({}, acc, { signedIn: false, unlimited: false, admin: false }); changed();
    if (CFG.auth && CFG.auth.signOut) CFG.auth.signOut();
  }
  function deleteAccount() {
    if (!acc || !acc.signedIn || !DATA || !DATA.deleteAccount) return;
    const em = acc.email || "";
    return open(`<p class="acc-eyebrow">Delete account</p><h2 id="accTitle" class="acc-h1">Delete your account?</h2>
      <p class="acc-lead">Your sign-in, Tokens, plan, profile, likes and comments are deleted for good. This can't be undone.</p>
      <p class="acc-lead">Your projects on this device are deleted too.</p>
      <label class="acc-field"><span>Type DELETE to confirm</span><input data-del-word autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
      <p class="acc-err" data-del-err role="alert"></p>
      <div class="acc-actions"><button type="button" class="acc-btn acc-danger" data-del-go disabled>Delete my account</button><button type="button" class="acc-btn acc-ghost" data-del-no>Keep it</button></div>`,
      (box) => {
        const word = box.querySelector("[data-del-word]"), go = box.querySelector("[data-del-go]"), err = box.querySelector("[data-del-err]");
        word.addEventListener("input", () => { go.disabled = word.value.trim().toUpperCase() !== "DELETE"; });
        box.querySelector("[data-del-no]").addEventListener("click", () => close(false));
        go.addEventListener("click", async () => {
          go.disabled = true; go.textContent = "Deleting"; err.textContent = "";
          try {
            await DATA.deleteAccount();
            // 0.122.x this account's things on this device go too: its projects (the projects code listens for
            // "eth-account-deleted"), its onboarding mark and its cached setup; an open onboarding closes
            const gone = acc && acc.id;
            try { document.dispatchEvent(new CustomEvent("eth-account-deleted", { detail: { id: gone } })); } catch (e) {}
            if (gone) { try { localStorage.removeItem("eth-ob-acct-" + gone); } catch (e) {} }
            if (acc) acc.setup = null;
            setupFresh = null;
            acc = null; try { localStorage.removeItem(KEY); } catch (e) {} changed();
            try { if (window.ethOnboard && ethOnboard.close) ethOnboard.close(); } catch (e) {}
            open(`<p class="acc-eyebrow">Delete account</p><h2 id="accTitle" class="acc-h1">Your account is deleted</h2><p class="acc-lead">${esc(em)} and everything on it are gone from Ethlenos.</p><div class="acc-actions"><button type="button" class="acc-btn" data-ok>Done</button></div>`,
              (b2) => b2.querySelector("[data-ok]").addEventListener("click", () => close(false)), true);
          } catch (x) { err.textContent = x.message; go.disabled = false; go.textContent = "Delete my account"; }
        });
      }, true);
  }
  /* 0.122.x the username step and "onboarded" (next/onboard.js). Thin pass-throughs to next/supabase.js; in the preview
     (no accounts) harmless stand-ins that save nothing. A success updates this account here and repaints (Me). */
  const RULE = /^[a-z0-9_.]{3,24}$/;
  const offline = { ok: false, status: "offline" };
  function handleCheck(h) {
    const v = String(h || "");
    if (!RULE.test(v)) return Promise.resolve({ ok: false, status: "invalid" });
    if (!DATA || !DATA.handleCheck) return Promise.resolve({ ok: true, status: "ok" });
    return Promise.resolve(DATA.handleCheck(v)).catch(() => offline);
  }
  function handleSuggest(seeds) {
    if (!DATA || !DATA.handleSuggest) return Promise.resolve({ ok: true, status: "ok", list: [] });
    return Promise.resolve(DATA.handleSuggest(seeds || [])).catch(() => ({ ok: false, status: "offline", list: [] }));
  }
  function handleSet(h) {
    const v = String(h || "");
    if (!RULE.test(v)) return Promise.resolve({ ok: false, status: "invalid" });
    if (!acc || !acc.signedIn) return Promise.resolve({ ok: false, status: "signin" });
    const p = DATA && DATA.handleSet ? Promise.resolve(DATA.handleSet(v)).catch(() => offline) : Promise.resolve({ ok: true, status: "ok" });
    return p.then((r) => {
      if (r && r.ok && acc) {
        acc.profile = Object.assign({}, acc.profile || {}, { handle: v });
        if (acc.setup && acc.setup.uid === acc.id) acc.setup = Object.assign({}, acc.setup, { handleChosen: true });
        changed();
      }
      return r || offline;
    });
  }
  function markOnboarded() {
    if (!acc || !acc.signedIn) return Promise.resolve({ ok: false, status: "signin" });
    const p = DATA && DATA.markOnboarded ? Promise.resolve(DATA.markOnboarded()).catch(() => offline) : Promise.resolve({ ok: true, status: "ok" });
    return p.then((r) => {
      if (r && r.ok && acc && acc.setup && acc.setup.uid === acc.id) { acc.setup = Object.assign({}, acc.setup, { onboarded: true }); changed(); }
      return r || offline;
    });
  }
  const isAdmin = () => (DATA && DATA.isAdmin && acc && acc.signedIn ? DATA.isAdmin() : Promise.resolve(false));

  window.vcAccount = {
    state: () => ({ signedIn: !!(acc && acc.signedIn), tokens: balance(), ownTokens: acc ? acc.tokens : 0, team: !!team(), plan: acc && acc.plan, preview: !DATA,
      // 0.105.0: who they are (Me and the profile page), and the owner's unlimited tokens
      email: acc && acc.email, unlimited: !!(acc && acc.unlimited), since: acc && acc.since, profile: acc && acc.profile, id: acc && acc.id, ledger: (acc && acc.ledger) || [],
      // 0.122.x { handleChosen, onboarded, fresh } from the server, or null (signed out, the preview, or unknown)
      setup: setupOf(),
      // 0.94.0: paid = a paid plan or Tokens bought; everyone else exports with the Ethlenos mark
      paid: !!(acc && acc.signedIn && (acc.unlimited || (acc.plan && acc.plan !== "free") || (acc.ledger || []).some((l) => /top-up|plan|purchase/i.test(l.why || "")))) }),
    onChange: (f) => subs.push(f),
    // 0.105.0: read the account again (after the profile is saved)
    reload: () => (DATA ? DATA.me().then(fromServer).then((me) => { if (me) { acc = Object.assign({ signedIn: true, preview: false }, me); changed(); } }) : Promise.resolve()),
    /* what a plan may use. Khlon is Pro and up: Pro, Studio, and everyone on an active Studio team (the server's
       eth_can_khlon says the same). Free and Creator see it in the list but can't pick it. */
    can: (what) => what !== "khlon" || !!(acc && acc.signedIn && (acc.unlimited || acc.plan === "pro" || acc.plan === "studio" || team())),
    // a place for one more person on a Studio team (next/team.js): the same checkout, nothing charged in preview
    buySeat: (yearly) => checkout({ kind: "seat", yearly: !!yearly }), EXTRA_SEAT, seatPrice: (yearly) => (yearly ? yearOf({ month: EXTRA_SEAT }) : EXTRA_SEAT), money,
    handleCheck, handleSuggest, handleSet, markOnboarded,
    ready, begin, end, atRun, freeState, freeText, runText, googleSignIn, canGoogle,
    adminFree: () => (DATA && DATA.adminFree ? Promise.resolve(DATA.adminFree()).catch(() => null) : Promise.resolve(null)),
    continueSheet, openPlans, openManage, openTopUp, planName: () => planWord(acc && acc.signedIn ? acc.plan : "free"), planLine: () => (mine0 ? planLine(mine0, true) : ""), planStatus, openAccount, openSignIn, openStatus, adopt, signOut, deleteAccount, isAdmin, adminOverview: () => DATA.adminOverview(), adminOnboarding: () => (DATA && DATA.adminOnboarding ? DATA.adminOnboarding() : Promise.resolve(null)), PLANS, FLEX
  };
})();
