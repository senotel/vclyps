/* next/pay.js — 0.135.0: paying inside Ethlenos's own checkout page.
   The order is still Polar's (our merchant of record: it charges the card, works out sales tax and sends the
   receipt). Instead of sending people to Polar's page, this file fills in Polar's public checkout API from our own
   form, and the card number goes into Stripe's secure card field (the same field Polar's page uses), styled to
   match the app. Ethlenos never sees or stores a card number: only Stripe's field does.
   The server (polar-checkout) makes the checkout and hands back its one-use client_secret; Tokens are still added
   only by the signed webhook (polar-webhook), never from here. */
(function () {
  "use strict";
  const API = (server) => (server === "production" ? "https://api.polar.sh/v1" : "https://sandbox-api.polar.sh/v1");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cents = (n, cur) => { try { return new Intl.NumberFormat(undefined, { style: "currency", currency: (cur || "usd").toUpperCase() }).format((n || 0) / 100); } catch (e) { return "$" + ((n || 0) / 100).toFixed(2); } };

  // countries a card can be billed in (ISO codes; Polar refuses the few it can't sell to, and says so)
  const COUNTRIES = ("AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IO IQ IS IT JE JM JO JP KE KG KH KI KM KN KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RW SA SB SC SE SG SH SI SK SL SM SN SO SR SS ST SV SX SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW").split(" ");
  const US = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
  const CA = "AB BC MB NB NL NS NT NU ON PE QC SK YT".split(" ");
  const regionName = (() => { try { const d = new Intl.DisplayNames([navigator.language || "en"], { type: "region" }); return (c) => d.of(c) || c; } catch (e) { return (c) => c; } })();
  const US_NAMES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
  const CA_NAMES = { AB: "Alberta", BC: "British Columbia", MB: "Manitoba", NB: "New Brunswick", NL: "Newfoundland and Labrador", NS: "Nova Scotia", NT: "Northwest Territories", NU: "Nunavut", ON: "Ontario", PE: "Prince Edward Island", QC: "Quebec", SK: "Saskatchewan", YT: "Yukon" };
  const guessCountry = () => { const m = /[-_]([A-Z]{2})\b/.exec(navigator.language || ""); return m && COUNTRIES.includes(m[1]) ? m[1] : "US"; };

  let stripeJs = null;
  const loadStripe = () => stripeJs || (stripeJs = new Promise((res, rej) => {
    if (window.Stripe) return res(window.Stripe);
    const s = document.createElement("script");
    s.src = "https://js.stripe.com/v3/";   // Stripe's rules: always loaded from Stripe, never copied
    s.onload = () => (window.Stripe ? res(window.Stripe) : rej(new Error("card field")));
    s.onerror = () => { stripeJs = null; rej(new Error("card field")); };
    document.head.appendChild(s);
  }));

  /* the form; it is drawn whole before anything loads, so nothing on the page moves when the card field arrives */
  function html(email) {
    const opts = COUNTRIES.map((c) => [c, regionName(c)]).sort((a, b) => a[1].localeCompare(b[1])).map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join("");
    return `<form class="pay" novalidate>
      <div class="pay-sec"><p class="pay-h">Card</p>
        <div class="pay-card" data-card><span class="pay-wait">Loading the secure card field…</span></div></div>
      <div class="pay-sec"><p class="pay-h">Billing</p>
        <p class="pay-email">Receipt to <b>${esc(email || "your account email")}</b></p>
        <label class="pay-f">Name on card<input name="name" autocomplete="cc-name" required></label>
        <label class="pay-f">Country<select name="country" autocomplete="country">${opts}</select></label>
        <label class="pay-f">Address<input name="line1" autocomplete="address-line1"></label>
        <div class="pay-2"><label class="pay-f">City<input name="city" autocomplete="address-level2"></label>
          <label class="pay-f">ZIP or postal code<input name="postal" autocomplete="postal-code"></label></div>
        <label class="pay-f" data-statebox><span data-statelabel>State</span><span data-state></span></label></div>
      <p class="pay-msg" role="alert" aria-live="polite"></p>
      <button type="submit" class="acc-btn acc-wide" data-pay disabled>Pay</button>
      <p class="pay-fine">Payments are handled by Polar, our reseller, which charges your card, adds any sales tax and emails your receipt. Ethlenos never sees your card number.</p>
    </form>`;
  }

  /* Stripe's card field, dressed in the app's own look (read from the page, so dark mode matches too) */
  function appearance(el) {
    const cs = getComputedStyle(el), v = (n, d) => (cs.getPropertyValue(n) || "").trim() || d;
    const ink = v("--f-ink", "#111210"), bg = v("--f-bg", "#ffffff"), hair = v("--f-hair2", "#cfcbc2"), t2 = v("--f-t2", "#77746b"), red = v("--f-acc", "#dc143c");
    return {
      fonts: [{ cssSrc: "https://api.fontshare.com/v2/css?f[]=switzer@400,500&display=swap" }],
      appearance: {
        theme: "stripe", labels: "above",
        variables: { fontFamily: '"Switzer", -apple-system, "Segoe UI", Roboto, sans-serif', fontSizeBase: "16px", colorPrimary: ink, colorText: ink, colorTextSecondary: t2, colorTextPlaceholder: t2, colorBackground: bg, colorDanger: red, borderRadius: "4px", spacingUnit: "4px", gridRowSpacing: "16px", gridColumnSpacing: "12px" },
        rules: {
          ".Label": { fontSize: "13px", fontWeight: "500", color: ink, marginBottom: "8px" },
          ".Input": { border: `1px solid ${hair}`, boxShadow: "none", padding: "13px 14px", fontSize: "17px" },
          ".Input:focus": { border: `1px solid ${ink}`, boxShadow: "none" },
          ".Input--invalid": { border: `1px solid ${red}`, boxShadow: "none" },
          ".Error": { fontSize: "13px" },
          ".Tab": { border: `1px solid ${hair}`, boxShadow: "none" },
          ".Tab--selected": { border: `1px solid ${ink}`, boxShadow: "none" }
        }
      }
    };
  }

  /* mount(form's container, a promise of { client_secret, server } from our server, { email, total(cents, tax, cur, behaviour), paid(checkout) })
     The form is drawn at once; the checkout and the card field fill it in as they arrive. */
  async function mount(root, sessP, o) {
    root.innerHTML = html(o.email);
    const f = root.querySelector("form"), btn = f.querySelector("[data-pay]"), msg = f.querySelector(".pay-msg"), cardBox = f.querySelector("[data-card]");
    let base = "";
    const say = (t) => { msg.textContent = t || ""; };
    let ck = null, stripe = null, elements = null, cardDone = false, busy = false, fields = {};

    const call = async (path, method, body) => {
      const r = await fetch(base + path, { method: method || "GET", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new Error(readErr(j)); e.polar = j; throw e; }
      return j;
    };
    const readErr = (j) => {
      if (j && Array.isArray(j.detail) && j.detail.length) {
        const d = j.detail[0], k = (d.loc || []).slice(-1)[0];
        const name = { line1: "address", city: "city", postal_code: "ZIP or postal code", state: "state", country: "country", customer_name: "name on card", customer_email: "email" }[k];
        return name ? `Check the ${name}.` : "Check the details above.";
      }
      // Polar passes the processor's own wording through; long technical ones are put plainly
      const d = j && typeof j.detail === "string" ? j.detail : "";
      if (/declin|insufficient|expired|incorrect|invalid (card|number|cvc)/i.test(d) && d.length < 140) return d.replace(/^The payment failed:\s*/i, "");
      return d && d.length < 120 && !/PaymentIntent|PaymentMethod|payment_method/i.test(d) ? d : "The payment didn't go through. Nothing was charged. Try another card.";
    };

    // the state field: a list for the US and Canada (Polar wants "US-CA"), plain text elsewhere
    const stateBox = f.querySelector("[data-state]"), stateLabel = f.querySelector("[data-statelabel]");
    const drawState = (c) => {
      const list = c === "US" ? US.map((s) => [s, US_NAMES[s]]) : c === "CA" ? CA.map((s) => [s, CA_NAMES[s]]) : null;
      stateLabel.textContent = c === "CA" ? "Province" : c === "US" ? "State" : "State or region";
      stateBox.innerHTML = list ? `<select name="state" autocomplete="address-level1"><option value="">Choose</option>${list.map(([s, n]) => `<option value="${c}-${s}">${esc(n)}</option>`).join("")}</select>` : `<input name="state" autocomplete="address-level1">`;
    };
    const val = (n) => { const x = f.elements[n]; return x ? String(x.value || "").trim() : ""; };
    const address = () => {
      const a = { country: val("country") }, map = { line1: "line1", city: "city", postal_code: "postal", state: "state" };
      for (const k in map) if ((fields[k] || "optional") !== "disabled" && val(map[k])) a[k] = val(map[k]);
      return a;
    };
    const missing = () => {
      if (!val("name")) return "name on card";
      for (const [k, n, label] of [["line1", "line1", "address"], ["city", "city", "city"], ["postal_code", "postal", "ZIP or postal code"], ["state", "state", stateLabel.textContent.toLowerCase()]])
        if (fields[k] === "required" && !val(n)) return label;
      return null;
    };
    const show = (c) => {
      ck = c; fields = c.billing_address_fields || {};
      o.total && o.total(c.total_amount, c.tax_amount, c.currency, c.tax_behavior);
      btn.textContent = `Pay ${cents(c.total_amount, c.currency)}`;
      if (elements && c.is_payment_form_required && c.total_amount) elements.update({ amount: c.total_amount });
      ready();
    };
    const ready = () => { btn.disabled = busy || !ck || (ck.is_payment_form_required && !cardDone); };

    // the address decides the tax: Polar works it out again whenever it changes
    let t = 0, seq = 0;
    const reprice = () => { if (!base) return; clearTimeout(t); t = setTimeout(async () => {
      const my = ++seq;
      try { const c = await call("", "PATCH", { customer_billing_address: address() }); if (my === seq) show(c); }
      catch (e) { if (my === seq) say(e.message); }
    }, 350); };

    const country = f.elements.country;
    country.value = guessCountry(); drawState(country.value);
    country.addEventListener("change", () => { drawState(country.value); say(""); reprice(); });
    f.addEventListener("change", (e) => { if (e.target.name === "state" || e.target.name === "postal") reprice(); });
    f.addEventListener("input", () => { if (msg.textContent) say(""); });

    try {
      const stripeP = loadStripe();
      let sess;
      try { sess = await sessP; } catch (e) { throw new Error((e && e.message) || "Checkout isn't available right now."); }
      if (!sess || !sess.client_secret) throw new Error("Checkout isn't available right now.");
      base = API(sess.server) + "/checkouts/client/" + encodeURIComponent(sess.client_secret);
      const [c, S] = await Promise.all([call("", "PATCH", { customer_billing_address: address() }), stripeP]);
      if (c.status !== "open") throw new Error("This checkout has closed. Go back and start again.");
      show(c);
      if (!c.is_payment_form_required) { cardBox.innerHTML = `<span class="pay-wait">No card needed for this one.</span>`; return; }
      const pk = c.payment_processor_metadata && c.payment_processor_metadata.publishable_key;
      if (c.payment_processor !== "stripe" || !pk) throw new Error("card field");
      stripe = S(pk);
      const a = appearance(root);
      const mode = c.is_payment_setup_required && c.is_payment_required && c.total_amount
        ? { mode: "subscription", setupFutureUsage: "off_session", paymentMethodCreation: "manual", amount: c.total_amount, currency: c.currency }
        : c.is_payment_required && c.total_amount ? { mode: "payment", paymentMethodCreation: "manual", amount: c.total_amount, currency: c.currency }
        : { mode: "setup", paymentMethodCreation: "manual", setupFutureUsage: "off_session", currency: c.currency };
      // cards only: Polar's order takes cards, so nothing else (Cash App, Link…) may be offered
      elements = stripe.elements(Object.assign({ fonts: a.fonts, appearance: a.appearance, paymentMethodTypes: ["card"] }, mode));
      const pe = elements.create("payment", {
        layout: "tabs", paymentMethodOrder: ["card"], wallets: { applePay: "never", googlePay: "never", link: "never" },
        fields: { billingDetails: { name: "never", email: "never", phone: "never", address: "never" } },
        terms: { card: "never" }
      });
      pe.on("change", (e) => { cardDone = !!e.complete; ready(); });
      pe.on("ready", () => { const w = cardBox.querySelector(".pay-wait"); if (w) w.remove(); cardBox.classList.add("in"); });
      pe.on("loaderror", () => say("The card field didn't load. Check your connection and try again."));
      pe.mount(cardBox);
    } catch (e) {
      say(e.message === "card field" ? "The card field didn't load. Check your connection and try again." : e.message);
      btn.disabled = true;
      return;
    }

    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy || !ck) return;
      const m = missing(); if (m) { say(`Add the ${m}.`); return; }
      busy = true; ready(); say(""); btn.textContent = "Paying…";
      const done = (text) => { busy = false; btn.textContent = `Pay ${cents(ck.total_amount, ck.currency)}`; ready(); if (text) say(text); };
      try {
        const body = { customer_name: val("name"), customer_email: o.email, customer_billing_address: address() };
        if (ck.is_payment_form_required) {
          const s = await elements.submit();
          if (s.error) return done(s.error.type === "validation_error" ? "" : s.error.message);
          const name = val("name"), ad = address();
          const r = await stripe.createConfirmationToken({ elements, params: { payment_method_data: { billing_details: { name, email: o.email,
            address: { line1: ad.line1 || null, line2: null, postal_code: ad.postal_code || null, city: ad.city || null, state: ad.state || null, country: ad.country || null }, phone: null } } } });
          if (r.error || !r.confirmationToken) return done((r.error && r.error.message) || "The card couldn't be checked. Nothing was charged.");
          body.confirmation_token_id = r.confirmationToken.id;
          body.payment_method_type = r.confirmationToken.payment_method_preview && r.confirmationToken.payment_method_preview.type;
        }
        const c = await call("/confirm", "POST", body);
        const pm = c.payment_processor_metadata || {};
        if (pm.intent_status === "requires_action" && stripe) {
          // the bank's own check (3-D Secure) opens over the page, then comes back here
          const n = await stripe.handleNextAction({ clientSecret: pm.intent_client_secret });
          if (n.error) return done(n.error.message);
        }
        btn.textContent = "Confirming…";
        // Polar marks the order paid a moment later
        for (let i = 0; i < 40; i++) {
          const s = await call("", "GET");
          if (s.status === "succeeded") { busy = false; return o.paid && o.paid(s); }
          if (s.status === "failed" || s.status === "expired") return done("The payment didn't go through. Nothing was charged.");
          await new Promise((r) => setTimeout(r, 1500));
        }
        busy = false; o.paid && o.paid(null);   // still processing: the order is in, the receipt will follow
      } catch (err) { done(err.message || "Something went wrong. Nothing was charged."); }
    });
  }

  window.EthPay = { mount };
})();
