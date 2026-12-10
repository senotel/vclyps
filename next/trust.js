/* ═══════════════════════════════════════════════════════════
   next/trust.js: what the server is told about this browser (0.83.0; 0.125.0)

   Design: NO UPLOAD/research/free-run-abuse-design-2026-12.md.
   Each person gets one free Auto template. The SERVER decides who has had
   theirs (the at-run function); nothing here grants anything, and nothing
   about that decision is kept in the browser. This file only gathers what
   is sent with an Auto template request:
   - a device id kept in three stores (clearing one does not reset it);
   - a fingerprint of this browser, hashed here (no raw values leave the
     device). Visitors in a European time zone send none: there the server
     uses the device id and its own signals only;
   - a Cloudflare Turnstile token, only when OUTCLIP_CONFIG.turnstileSiteKey
     is set. Without a key nothing is loaded and nothing is sent.
   The privacy policy names all of this.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const ID = "vc_did";

  // ── a device id in localStorage, IndexedDB and a first-party cookie ──
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const ck = { get: (k) => { try { return (document.cookie.match(new RegExp("(?:^|; )" + k + "=([^;]*)")) || [])[1] || null; } catch (e) { return null; } },
    set: (k, v) => { try { document.cookie = `${k}=${v}; max-age=${60 * 60 * 24 * 400}; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; } catch (e) {} } };
  const idb = {
    db: () => new Promise((ok) => { try { const r = indexedDB.open("vc-trust", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null); } catch (e) { ok(null); } }),
    async get(k) { const d = await idb.db(); if (!d) return null; return new Promise((ok) => { try { const q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch (e) { ok(null); } }); },
    async set(k, v) { const d = await idb.db(); if (!d) return; try { d.transaction("kv", "readwrite").objectStore("kv").put(v, k); } catch (e) {} }
  };
  const isId = (v) => typeof v === "string" && /^[0-9a-f]{32}$/.test(v);
  async function everywhere(key, make) {
    let v = [ls.get(key), ck.get(key), await idb.get(key)].find(isId) || null;
    if (!v && make) v = make();
    if (v) { ls.set(key, v); ck.set(key, v); await idb.set(key, v); }
    return v;
  }
  const rand = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

  // ── a fingerprint: stable traits of this browser and machine, hashed ──
  async function fingerprint() {
    const parts = [navigator.userAgent, navigator.language, (navigator.languages || []).join(","), navigator.platform, navigator.hardwareConcurrency, navigator.deviceMemory,
      screen.width + "x" + screen.height + "x" + screen.colorDepth, devicePixelRatio, zone(), navigator.maxTouchPoints];
    try {
      const c = document.createElement("canvas"); c.width = 240; c.height = 60; const x = c.getContext("2d");
      x.textBaseline = "top"; x.font = "16px 'Arial'"; x.fillStyle = "#dc143c"; x.fillRect(4, 4, 80, 20); x.fillStyle = "#111"; x.fillText("Ethlenos 0.83 é中", 6, 30);
      parts.push(c.toDataURL());
    } catch (e) {}
    try {
      const g = document.createElement("canvas").getContext("webgl"); const d = g && g.getExtension("WEBGL_debug_renderer_info");
      if (d) parts.push(g.getParameter(d.UNMASKED_VENDOR_WEBGL), g.getParameter(d.UNMASKED_RENDERER_WEBGL));
    } catch (e) {}
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(parts.join("|")));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  function zone() { try { return String(Intl.DateTimeFormat().resolvedOptions().timeZone || ""); } catch (e) { return ""; } }
  // Europe (EU ePrivacy Art. 5(3), EDPB Guidelines 2/2023): no fingerprint is made or sent; the device id still is
  const noFingerprint = () => zone().indexOf("Europe/") === 0;

  // what goes with an Auto template request: { device, fp }. Never throws; a part that can't be read is "".
  async function signals() {
    let device = "", fp = "";
    try { device = (await everywhere(ID, rand)) || ""; } catch (e) {}
    if (!noFingerprint()) { try { fp = await fingerprint(); } catch (e) { fp = ""; } }
    return { device: device, fp: fp };
  }

  /* ── Cloudflare Turnstile: a fresh, single-use token, or "" ──
     Off unless OUTCLIP_CONFIG.turnstileSiteKey is set: then Cloudflare's script loads on first use and an invisible
     widget runs in a fixed, off-screen box (it never takes room on the page, so nothing moves). Each call makes a
     new token: one is only good once. Anything that goes wrong gives "", and the server decides what that means. */
  const siteKey = () => { const C = window.OUTCLIP_CONFIG || {}; return typeof C.turnstileSiteKey === "string" ? C.turnstileSiteKey.trim() : ""; };
  let tsLoad = null, tsBox = null, tsBusy = Promise.resolve("");
  function tsScript() {
    if (window.turnstile && window.turnstile.render) return Promise.resolve();
    return tsLoad || (tsLoad = new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; s.defer = true;
      s.onload = () => ok(); s.onerror = () => { tsLoad = null; s.remove(); no(new Error("turnstile")); };
      document.head.appendChild(s);
    }));
  }
  function tsOnce(key) {
    return new Promise((done) => {
      let id = null, over = false;
      const end = (tok) => { if (over) return; over = true; clearTimeout(timer); try { if (id != null) window.turnstile.remove(id); } catch (e) {} done(typeof tok === "string" ? tok : ""); };
      const timer = setTimeout(() => end(""), 15000);
      tsScript().then(() => {
        if (over) return;
        if (!tsBox) {
          tsBox = document.createElement("div");
          tsBox.setAttribute("aria-hidden", "true");
          tsBox.style.cssText = "position:fixed;left:-10000px;top:0;width:300px;height:65px;overflow:hidden;pointer-events:none;opacity:0";
          document.body.appendChild(tsBox);
        }
        const slot = document.createElement("div"); tsBox.appendChild(slot);
        const fin = (tok) => { end(tok); slot.remove(); };
        id = window.turnstile.render(slot, { sitekey: key, size: "invisible", appearance: "interaction-only", callback: (tok) => fin(tok),
          "error-callback": () => { fin(""); return true; }, "expired-callback": () => fin(""), "timeout-callback": () => fin("") });
      }).catch(() => end(""));
    });
  }
  function turnstile() {
    const key = siteKey();
    if (!key) return Promise.resolve("");   // no key: nothing is loaded, nothing is sent
    // one at a time, so two requests never share a widget
    const next = tsBusy.then(() => tsOnce(key), () => tsOnce(key));
    tsBusy = next.catch(() => "");
    return next;
  }

  window.vcTrust = { signals: signals, turnstile: turnstile, enabled: () => !!siteKey() };
})();
