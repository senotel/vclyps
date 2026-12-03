/* ═══════════════════════════════════════════════════════════
   next/account.js: plans, Tokens, top-ups, checkout, account (0.85.0)

   Research: NO UPLOAD/research/accounts-pricing-abuse-2026-11.md
   - Prices in edits, not only Tokens; the estimate before every AI edit; a
     top-up calculator; a gate that offers a top-up or a lighter level BEFORE
     an edit starts, so running out mid-edit is rare. Tokens never expire.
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
    { id: "free", name: "Free", month: 0, tokens: 60, for: "Try the AI editor", lines: ["60 Tokens once", "Free manual editing"] },
    { id: "creator", name: "Creator", month: 9.99, tokens: 1000, for: "Posting every week", lines: ["1,000 Tokens a month", "About 18 edits"] },
    { id: "pro", name: "Pro", month: 24.99, tokens: 2800, rec: true, for: "Posting most days", lines: ["2,800 Tokens a month", "About 50 edits"] },
    { id: "studio", name: "Studio", month: 59.99, tokens: 7500, for: "Teams and agencies", lines: ["7,500 Tokens a month", "About 130 edits"] }
  ];
  // pay per edit: no bundle, a card on file, each edit billed at its Token price monthly
  const FLEX = { id: "flex", name: "Flex", perToken: 0.012, lines: ["No monthly bundle", "Pay only for the edits you make", "Billed once a month, cancel any time"] };
  const TOKEN_PRICE = 0.01, MIN_TOPUP = 10;   // a $10 minimum: payment fees have a fixed part
  const STANDARD = 55, LOW = 5;               // Tokens for a typical edit, for "about N edits"

  const CFG = Object.assign({ auth: null, pay: null }, window.OUTCLIP_ACCOUNTS || window.VCLYPS_ACCOUNTS || {});
  const LIVE = !!(CFG.auth && CFG.pay);          // payments switched on
  const DATA = CFG.data || null;                // real accounts (next/supabase.js)
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "$" + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0);
  const KEY = "vc-account-preview";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const save = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  let acc = load();
  const subs = [];
  const changed = () => { save(acc); subs.forEach((f) => { try { f(); } catch (e) {} }); };
  const X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  /* ── one surface: a full page (plans, checkout, account, status) or a sheet (quick top-up) ── */
  let veil, resolveIt = null;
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
    box.innerHTML = (page ? `<header class="acc-head"><button type="button" class="flow-brand" data-brandclose aria-label="Close"><svg class="brand-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-in" x="3" y="9.8" width="5" height="4.4" rx="1.4" fill="currentColor"/><rect class="bm-cut" x="9.5" y="9.8" width="7.5" height="4.4" rx="1.4" fill="#dc143c"/><rect x="3" y="17.6" width="18" height="4.4" rx="1.4" fill="currentColor"/></svg><span class="brand-word">Ethlenos</span></button><span class="flow-head-gap"></span>${LIVE ? "" : '<span class="acc-tag">Preview</span>'}<button type="button" class="acc-x" aria-label="Close">${X}</button></header><div class="acc-page-body">` : `<button type="button" class="acc-x" aria-label="Close">${X}</button>`) + html + (page ? "</div>" : "");
    box.querySelector(".acc-x").addEventListener("click", () => close(false));
    const bc = box.querySelector("[data-brandclose]"); if (bc) bc.addEventListener("click", () => close(false));
    veil.classList.add("open");
    box.scrollTop = 0;
    if (onMount) onMount(box);
    const f = box.querySelector("[autofocus]") || box.querySelector(".acc-btn, input");
    if (f) f.focus({ preventScroll: true });
    return new Promise((r) => { resolveIt = r; });
  }
  function close(v) { if (!veil) return; veil.classList.remove("open"); const r = resolveIt; resolveIt = null; if (r) r(v); }

  /* ── sign in: next/auth.js; without it, a plain preview account ── */
  function openSignIn(reason) {
    if (window.vcAuth) return vcAuth.open(reason);
    return adopt("preview@device", { isNew: true }).then(() => true);
  }
  // the preview keeps one balance per email and gives the welcome Tokens once (vcTrust)
  async function adopt(email, opts) {
    if (DATA) {   // real account: the server decides the welcome Tokens and keeps the balance
      // 0.105.13: the public site has no AI, so no welcome Tokens and no device check (trust.js is not shipped there)
      if (opts && opts.isNew && !window.ETH_PUBLIC) { const sig = window.vcTrust ? await vcTrust.signals() : {}; await DATA.claimWelcome(sig); }
      const me = await DATA.me();
      acc = Object.assign({ signedIn: !!me, preview: false, ledger: [] }, me || {});
      changed();
      return;
    }
    if (acc && acc.preview && acc.email === email) { acc.signedIn = true; changed(); return; }
    const t = window.vcTrust ? await vcTrust.check() : { grant: 60 };
    acc = { preview: !LIVE, signedIn: true, email, tokens: t.grant, plan: "free", ledger: t.grant ? [{ at: Date.now(), d: t.grant, why: "Free Tokens" }] : [] };   // 0.104.0 (admin): free tokens are just tokens; nothing is said when this device already had them
    changed();
  }

  /* ── plans (0.105.17 redesign; admin: "looks vibe coded") ──
     Apple's subscription picker in the home page's language: an iOS segmented control (Monthly | Yearly, equal
     halves, one thumb that slides), the plans as one list of radio rows on hairlines (name and edits on the left,
     the full billing price on the right, the monthly breakdown under a yearly price), ONE selection outline that
     slides from row to row (prompt-motion: one shape through every state), prices that roll when the billing
     changes (masked), the title revealed once, and the red button pinned at the bottom on a phone. Arrow keys
     move both radio groups; everything rests under reduced motion. */
  function openPlans() {
    let yearly = false;
    const subs = PLANS.filter((p) => p.month > 0);
    const mine = (p) => acc && acc.signedIn && acc.plan === p.id;
    let pick = ((subs.find((p) => p.rec && !mine(p)) || subs.find((p) => !mine(p)) || subs[0]) || {}).id;
    const total = (p) => (yearly ? p.month * 10 : p.month);
    const per = (p) => (yearly ? "a year" : "a month");
    const sub = (p) => (yearly ? money(Math.round(p.month * 10 / 12 * 100) / 100) + " a month" : "");
    const edits = (p) => "About " + Math.floor(p.tokens / STANDARD) + " edits a month";
    const row = (p) => `<button type="button" class="pl-row" role="radio" data-pick="${p.id}" aria-checked="${p.id === pick}" tabindex="${p.id === pick ? 0 : -1}"${mine(p) ? " disabled" : ""}>
        <span class="pl-dot" aria-hidden="true"></span>
        <span class="pl-what"><span class="pl-name">${esc(p.name)}${p.rec ? '<span class="pl-rec">Recommended</span>' : ""}</span>
          <span class="pl-meta">${mine(p) ? "Your plan" : edits(p) + '<span class="pl-tk"> · ' + p.tokens.toLocaleString() + " Tokens</span>"}</span></span>
        <span class="pl-cost"><span class="pl-amt"><span class="pl-roll">${money(total(p))}</span></span><span class="pl-per">${per(p)}</span><span class="pl-sub">${sub(p)}</span></span>
      </button>`;
    const still = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    return open(`<div class="pl">
      <h2 id="accTitle" class="pl-h"><span class="pl-mask"><span>Choose a plan</span></span></h2>
      <p class="pl-lead">The editor is free. A plan adds AI edits every month.</p>
      <div class="pl-seg" role="radiogroup" aria-label="Billing"><span class="pl-thumb" aria-hidden="true"></span><button type="button" role="radio" data-bill="m" aria-checked="true" tabindex="0">Monthly</button><button type="button" role="radio" data-bill="y" aria-checked="false" tabindex="-1">Yearly</button></div>
      <p class="pl-save">Yearly gets 2 months free.</p>
      <div class="pl-list" role="radiogroup" aria-label="Plans"><span class="pl-ring" aria-hidden="true"></span>${subs.map(row).join("")}</div>
      <div class="pl-bar"><button type="button" class="acc-btn pl-go" data-upgrade>Continue</button>
        <p class="pl-fine" aria-live="polite"></p>
        ${acc && acc.signedIn ? "" : '<button type="button" class="pl-in" data-plan-in>Already subscribed? Sign in</button>'}</div>
    </div>`,
      (box) => {
        const list = box.querySelector(".pl-list"), ring = box.querySelector(".pl-ring"), seg = box.querySelector(".pl-seg"), thumb = box.querySelector(".pl-thumb");
        const place = (instant) => {   // the one outline sits on the chosen row; the thumb on the chosen billing
          const r = list.querySelector(`[data-pick="${pick}"]`), b = seg.querySelector(`[data-bill="${yearly ? "y" : "m"}"]`);
          [ring, thumb].forEach((el) => { if (instant || still()) el.style.transition = "none"; });
          if (r) { ring.style.height = r.offsetHeight + "px"; ring.style.transform = `translateY(${r.offsetTop}px)`; }
          if (b) { thumb.style.width = b.offsetWidth + "px"; thumb.style.transform = `translateX(${b.offsetLeft - 3}px)`; }
          if (instant || still()) { void ring.offsetWidth; ring.style.transition = thumb.style.transition = ""; }
        };
        const words = () => {
          const p = subs.find((x) => x.id === pick);
          box.querySelector("[data-upgrade]").textContent = "Continue with " + p.name;
          box.querySelector(".pl-fine").textContent = `${money(total(p))} ${per(p)}. Cancel any time. Tokens never expire.`;
        };
        const choosePlan = (id, focus) => {
          pick = id;
          list.querySelectorAll(".pl-row").forEach((r) => { const on = r.dataset.pick === id; r.setAttribute("aria-checked", String(on)); r.tabIndex = on ? 0 : -1; if (on && focus) r.focus(); });
          place(); words();
        };
        const roll = () => {   // each price rolls: the old one rises out of its mask, the new one rises in
          subs.forEach((p) => {
            const r = list.querySelector(`[data-pick="${p.id}"]`); if (!r) return;
            r.querySelector(".pl-per").textContent = per(p); r.querySelector(".pl-sub").textContent = sub(p);
            const amt = r.querySelector(".pl-amt"), old = amt.querySelector(".pl-roll:last-child"), nu = document.createElement("span");
            nu.className = "pl-roll"; nu.textContent = money(total(p));
            if (still()) { amt.replaceChildren(nu); return; }
            nu.classList.add("is-in"); amt.appendChild(nu);
            old.classList.add("is-out");
            requestAnimationFrame(() => requestAnimationFrame(() => nu.classList.remove("is-in")));
            setTimeout(() => old.remove(), 420);
          });
        };
        const setBill = (y, focus) => {
          if (y === yearly) return;
          yearly = y;
          seg.querySelectorAll("[data-bill]").forEach((b) => { const on = (b.dataset.bill === "y") === y; b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
          roll(); words(); requestAnimationFrame(() => place());
        };
        list.addEventListener("click", (e) => { const r = e.target.closest(".pl-row"); if (r && !r.disabled) choosePlan(r.dataset.pick); });
        seg.addEventListener("click", (e) => { const b = e.target.closest("[data-bill]"); if (b) setBill(b.dataset.bill === "y"); });
        const arrows = (e, items, cur, go) => {
          const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!k) return;
          e.preventDefault(); const i = items.indexOf(cur); go(items[(i + k + items.length) % items.length]);
        };
        list.addEventListener("keydown", (e) => { const ids = subs.filter((p) => !mine(p)).map((p) => p.id); arrows(e, ids, pick, (id) => choosePlan(id, true)); });
        seg.addEventListener("keydown", (e) => arrows(e, ["m", "y"], yearly ? "y" : "m", (v) => setBill(v === "y", true)));
        box.querySelector("[data-upgrade]").addEventListener("click", () => choose(pick, yearly));
        const si = box.querySelector("[data-plan-in]"); if (si) si.addEventListener("click", () => { close(false); openSignIn("plans"); });
        words();
        place(true);
        if (window.ResizeObserver) { const ro = new ResizeObserver(() => place(true)); ro.observe(list); }
        (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => place(true));
        const t = box.querySelector(".pl-mask > span"); if (t && !still()) { t.classList.add("is-in"); requestAnimationFrame(() => requestAnimationFrame(() => t.classList.remove("is-in"))); }
      }, true);
  }
  async function choose(id, yearly) {
    if (id === "free") { close(false); if (!acc || !acc.signedIn) openSignIn("plans"); return; }
    if (!acc || !acc.signedIn) { close(false); const ok = await openSignIn("plans"); if (!ok) return; }
    if (LIVE) return CFG.pay.checkout({ plan: id, yearly });
    const p = id === "flex" ? { id, name: FLEX.name, month: 0 } : PLANS.find((x) => x.id === id);
    checkout({ kind: "plan", plan: p, yearly });
  }

  /* ── checkout PREVIEW: the real steps, nothing charged ──
     Live, the payment provider's own secure checkout opens here (card, Apple
     Pay, Google Pay, local tax); Ethlenos never sees card details, so this
     preview shows the order and hands over, exactly as the live one will. */
  function checkout(o) {
    const isPlan = o.kind === "plan", flex = isPlan && o.plan.id === "flex";
    const amount = isPlan ? (flex ? 0 : (o.yearly ? o.plan.month * 10 : o.plan.month)) : Math.max(MIN_TOPUP, o.tokens * TOKEN_PRICE);
    const what = isPlan ? (flex ? "Flex, pay per edit" : `${o.plan.name}, ${o.yearly ? "yearly" : "monthly"}`) : `${o.tokens.toLocaleString()} Tokens`;
    const gets = isPlan ? (flex ? "Edits billed at $0.012 a Token, once a month" : `${(o.plan.tokens || 0).toLocaleString()} Tokens ${o.yearly ? "every month for a year" : "every month"}`) : `About ${Math.floor(o.tokens / STANDARD)} Standard edits; never expire`;
    return open(`
      <p class="acc-eyebrow">Checkout</p>
      <h2 id="accTitle" class="acc-h1">Review and pay</h2>
      <dl class="acc-order"><div><dt>Item</dt><dd>${esc(what)}</dd></div><div><dt>You get</dt><dd>${esc(gets)}</dd></div>
        <div><dt>${flex ? "Today" : "Total"}</dt><dd><b>${money(amount)}</b>${isPlan && !flex ? (o.yearly ? " a year" : " a month") : ""}</dd></div></dl>
      <button type="button" class="acc-btn acc-wide" data-pay>Continue to secure checkout</button>
      ${LIVE ? "" : DATA ? `<p class="acc-preview-note">Payments open soon. Nothing is charged.</p>` : `<p class="acc-preview-note">Preview: the live site opens the provider's checkout here. This one charges nothing and adds ${isPlan ? "the plan" : "the Tokens"} to your preview balance.</p>`}`,
      (box) => box.querySelector("[data-pay]").addEventListener("click", () => {
        if (LIVE) return CFG.pay.checkout(o);
        // real accounts, payments not connected yet: no pretend Tokens on a real balance
        if (DATA) { const b = box.querySelector("[data-pay]"); b.disabled = true; b.textContent = "Payments open soon"; return; }
        if (isPlan) { acc.plan = o.plan.id; if (!flex) { acc.tokens += o.plan.tokens; acc.ledger.push({ at: Date.now(), d: o.plan.tokens, why: o.plan.name + " plan (preview, nothing charged)" }); } }
        else { acc.tokens += o.tokens; acc.ledger.push({ at: Date.now(), d: o.tokens, why: "Top-up (preview, nothing charged)" }); }
        changed();
        paid(o, what);
      }), true);
  }
  function paid(o, what) {
    const r = resolveIt; resolveIt = null;
    open(`<div class="acc-done" aria-hidden="true"><svg viewBox="0 0 52 52" width="64" height="64"><circle cx="26" cy="26" r="24" fill="none"/><path d="M15 27l7 7 15-16" fill="none"/></svg></div>
      <h2 id="accTitle" class="acc-h1">${o.kind === "plan" ? "You're on " + esc(o.plan.name) : "Tokens added"}</h2>
      <p class="acc-lead">${esc(what)}. Your balance is ${acc.tokens.toLocaleString()} Tokens.${LIVE ? "" : " Preview: nothing was charged."}</p>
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
      box.querySelector("#accPrice").textContent = money(Math.max(MIN_TOPUP, v * TOKEN_PRICE));
      box.querySelector("#accEdits").textContent = `about ${Math.floor(v / STANDARD)} edits`; };
    r.addEventListener("input", () => set(r.value));
    n.addEventListener("change", () => set(n.value));
    set(start);
    box.querySelector("#accBuy").addEventListener("click", async () => {
      if (!acc || !acc.signedIn) { close(false); if (!(await openSignIn("plans"))) return; }
      const after = onDone;
      checkout({ kind: "topup", tokens: +n.value }).then((v) => { if (after) after(v); });
    });
  }

  /* ── the gate before an AI edit: enough Tokens for the UPPER estimate ── */
  async function ready({ reason, need, low, lighter }) {
    if (!acc || !acc.signedIn) { const ok = await openSignIn(reason); if (!ok) return false; }
    if (acc.unlimited || acc.tokens >= need) return true;   // 0.105.0: the owner's accounts are unlimited
    if (typeof lighter === "function") lighter = lighter(acc.tokens);
    const start = Math.max(1000, Math.ceil((need - acc.tokens) / 100) * 100);
    // its own promise: a checkout opened from here replaces the sheet, and its result decides
    return new Promise((res) => {
      let settled = false;
      const fin = (v) => { if (!settled) { settled = true; res(v); } };
      open(`
      <h2 id="accTitle" class="acc-h2">Top up first</h2>
      <p class="acc-lead">Needs ${low}-${need} Tokens. You have ${acc.tokens.toLocaleString()}.</p>
      ${calcHtml(Math.max(100, Math.ceil((need - acc.tokens) / 100) * 100))}
      ${lighter ? `<button type="button" class="acc-btn acc-ghost acc-wide" data-lighter>Use ${esc(lighter.name)} instead (${lighter.low}-${lighter.need})</button>` : `<p class="acc-fine">Or choose a lighter effort level: Low edits use about ${LOW} Tokens.</p>`}`,
        (box) => {
          calcWire(box, start, (v) => fin(!!v && acc.tokens >= need));
          const l = box.querySelector("[data-lighter]");
          if (l) l.addEventListener("click", () => { lighter.apply(); close(true); fin(true); });
        }).then((v) => { if (!v) fin(false); });
    });
  }
  // if a long edit still runs out (backend era), this lets it carry on
  function continueSheet(more) {
    return open(`<p class="acc-eyebrow">Almost done</p><h2 id="accTitle" class="acc-h2">Keep going?</h2><p class="acc-lead">The edit needs about ${more} more Tokens to finish. Top up and it carries on from where it stopped; nothing done so far is lost.</p>${calcHtml(Math.max(100, Math.ceil(more / 100) * 100))}`,
      (box) => calcWire(box, Math.max(1000, Math.ceil(more / 100) * 100), () => {}));
  }
  function charge(n, meta) {
    if (!acc) return null;
    if (acc.unlimited) {   // logged on the server as a 0 (unlimited); the balance never moves
      const w = meta && meta.level ? meta.level[0].toUpperCase() + meta.level.slice(1) + (meta.fast ? " + Fast" : "") + " edit" : "Edit";
      (acc.ledger = acc.ledger || []).push({ at: Date.now(), d: 0, why: w + " (unlimited)" }); changed();
      if (DATA) DATA.spend(n, w).catch(() => {});
      return 0;
    }
    n = Math.min(n, acc.tokens);
    const why = meta && meta.level ? meta.level[0].toUpperCase() + meta.level.slice(1) + (meta.fast ? " + Fast" : "") + " edit" : "Edit";
    // instant on screen; the server confirms the real balance a moment later
    acc.tokens -= n; (acc.ledger = acc.ledger || []).push({ at: Date.now(), d: -n, why });
    changed();
    if (DATA) DATA.spend(n, why).then((left) => { if (left != null && acc) { acc.tokens = left; changed(); } });
    return n;
  }

  /* ── account ── */
  function openAccount() {
    if (!acc || !acc.signedIn) return openSignIn("account");
    const plan = acc.plan === "flex" ? "Flex" : (PLANS.find((p) => p.id === acc.plan) || PLANS[0]).name;
    return open(`<p class="acc-eyebrow">Account</p><h2 id="accTitle" class="acc-h1 acc-mail" style="--n:${(acc.email || "Your account").length}" title="${esc(acc.email || "")}">${esc(acc.email || "Your account")}</h2>
      <dl class="acc-order"><div><dt>Plan</dt><dd>${esc(plan)}</dd></div>${window.ETH_PUBLIC ? "" : `<div><dt>Tokens</dt><dd><b>${acc.unlimited ? "Unlimited" : acc.tokens.toLocaleString()}</b></dd></div>`}<div><dt>Member since</dt><dd>${acc.since ? new Date(acc.since).toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" }) : "Today"}</dd></div><div><dt>Edits made</dt><dd>${(acc.ledger || []).filter((l) => /edit/i.test(l.why || "")).length}</dd></div></dl>
      <div class="acc-actions">${acc.unlimited || window.ETH_PUBLIC ? "" : '<button type="button" class="acc-btn" data-plans>Upgrade</button>'}<button type="button" class="acc-btn acc-ghost" data-out>Sign out</button></div>
      <p class="acc-eyebrow acc-mt">History</p><ul class="acc-ledger">${acc.ledger.filter((l) => !(l.d === 0 && /welcome/i.test(l.why || ""))).map((l) => (/welcome/i.test(l.why || "") ? Object.assign({}, l, { why: "Free Tokens" }) : l)).slice(-20).reverse().map((l) => `<li><span>${esc(l.why)}</span><b>${l.d > 0 ? "+" : ""}${l.d}</b></li>`).join("")}</ul>`,
      (box) => {
        const pl = box.querySelector("[data-plans]"); if (pl) pl.addEventListener("click", () => { close(false); openPlans(); });
        // 0.105.11: the CSS size is a guess from the length; measure and step down until the email truly fits on one line
        const fit = () => { const h = box.querySelector(".acc-mail"); if (!h || !h.clientWidth) return; h.style.fontSize = ""; let fs = parseFloat(getComputedStyle(h).fontSize); while (h.scrollWidth > h.clientWidth && fs > 14) { fs -= 1; h.style.fontSize = fs + "px"; } };
        requestAnimationFrame(fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
        box.querySelector("[data-out]").addEventListener("click", () => { acc = Object.assign({}, acc, { signedIn: false }); changed(); close(false); if (CFG.auth && CFG.auth.signOut) CFG.auth.signOut(); });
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
    ["Partial", "Free-plan protection", "The device check runs now; the server rules (email, network, bot check) are written and wait to be deployed."],
    ["Not yet", "Apple and Google sign-in", "Needs the sign-in service and Apple and Google developer accounts (owner)."]
  ];
  function openStatus() {
    return open(`<p class="acc-eyebrow">Preview build</p><h2 id="accTitle" class="acc-h1">What works right now</h2>
      <p class="acc-lead">Everything below can be tried. Nothing is charged and nothing about you leaves this device until accounts and payments are connected.</p>
      <ul class="acc-status">${STATUS.map(([s, t, d]) => `<li><span class="acc-state" data-s="${s.replace(" ", "").toLowerCase()}">${s}</span><div><b>${esc(t)}</b><p>${esc(d)}</p></div></li>`).join("")}</ul>`, null, true);
  }

  if (DATA) {
    // 0.93.0: the server decides who is signed in; a stale local copy (signed out elsewhere, session expired) is cleared
    const refresh = () => DATA.me().then((me) => { if (me) { acc = Object.assign({ signedIn: true, preview: false }, me); changed(); } else if (acc && acc.signedIn) { acc = Object.assign({}, acc, { signedIn: false }); changed(); } }).catch(() => {});
    refresh();
    DATA.onSignedIn(refresh);
  }

  window.vcAccount = {
    state: () => ({ signedIn: !!(acc && acc.signedIn), tokens: acc ? acc.tokens : 0, plan: acc && acc.plan, preview: !DATA,
      // 0.105.0: who they are (Me and the profile page), and the owner's unlimited tokens
      email: acc && acc.email, unlimited: !!(acc && acc.unlimited), since: acc && acc.since, profile: acc && acc.profile, id: acc && acc.id, ledger: (acc && acc.ledger) || [],
      // 0.94.0: paid = a paid plan or Tokens bought; everyone else exports with the Ethlenos mark
      paid: !!(acc && acc.signedIn && (acc.unlimited || (acc.plan && acc.plan !== "free") || (acc.ledger || []).some((l) => /top-up|plan|purchase/i.test(l.why || "")))) }),
    onChange: (f) => subs.push(f),
    // 0.105.0: read the account again (after the profile is saved)
    reload: () => (DATA ? DATA.me().then((me) => { if (me) { acc = Object.assign({ signedIn: true, preview: false }, me); changed(); } }) : Promise.resolve()),
    ready, charge, continueSheet, openPlans, openAccount, openSignIn, openStatus, adopt, PLANS, FLEX
  };
})();
