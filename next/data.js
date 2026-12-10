/* ═══════════════════════════════════════════════════════════
   next/data.js: learning data (0.108.5)

   What people watch in Flicks and how they edit, sent to Ethlenos's own
   database so its own editing models can be trained later (owner,
   2026-12-06; NO UPLOAD/research/own-model-2026-12.md).

   What is sent: small facts. Seconds of a flick watched and where the
   viewer left; the prompt typed into Auto clip and the shape of the edit
   it made; the NAME of each editing step afterwards ("Trim clip", "Undo")
   with how many pieces the timeline holds; that a video was exported.
   What is NEVER sent: footage, audio, pictures, transcripts, file names.

   The server only accepts new events (eth_log); nothing in the app can
   read them back (NO UPLOAD/backend/supabase/data.sql). A person can turn
   this off in Settings and erase what they sent. A browser that sends the
   Global Privacy Control signal starts with it off.

   Events wait in a small queue (kept across reloads), go out in batches,
   and a failed send is retried later. Nothing here may ever break the
   app: every public function swallows its own errors.
   Exposes window.EthData. Also runs in Node for the tests.
   ═══════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  const KEY_ON = "eth-data", KEY_ANON = "eth-data-id", KEY_Q = "eth-data-q";
  const MAX_Q = 300, BATCH = 40, FLUSH_MS = 15000, STEP_FLUSH = 30, STEP_IDLE_MS = 45000;

  const LS = () => { try { return global.localStorage || null; } catch (e) { return null; } };
  const get = (k) => { try { const s = LS(); return s ? s.getItem(k) : null; } catch (e) { return null; } };
  const set = (k, v) => { try { const s = LS(); if (s) s.setItem(k, v); } catch (e) {} };
  const now = () => Date.now();
  const rid = (n) => {
    const a = new Uint8Array(n || 16);
    try { (global.crypto || require("node:crypto").webcrypto).getRandomValues(a); } catch (e) { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); }
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  };

  /* ───────── on / off ───────── */
  function on() {
    const v = get(KEY_ON);
    if (v === "off") return false;
    if (v === "on") return true;
    try { if (global.navigator && global.navigator.globalPrivacyControl) return false; } catch (e) {}
    return true;
  }
  function setOn(yes) { set(KEY_ON, yes ? "on" : "off"); if (!yes) { queue = []; saveQ(); steps = null; view = null; } }

  function anon() {
    let a = get(KEY_ANON);
    if (!a || !/^[a-f0-9]{32}$/.test(a)) { a = rid(16); set(KEY_ANON, a); }
    return a;
  }
  const sess = rid(8);

  /* ───────── keep it small: no long strings, no deep or huge objects ───────── */
  function clean(v, depth, cap) {
    if (v == null) return null;
    if (typeof v === "number") return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null;
    if (typeof v === "boolean") return v;
    if (typeof v === "string") return v.slice(0, cap || 400);
    if (depth > 5) return null;
    if (Array.isArray(v)) return v.slice(0, 120).map((x) => clean(x, depth + 1, cap));
    if (typeof v === "object") {
      const o = {};
      Object.keys(v).slice(0, 40).forEach((k) => { const c = clean(v[k], depth + 1, k === "prompt" ? 2000 : cap); if (c !== null) o[String(k).slice(0, 32)] = c; });
      return o;
    }
    return null;
  }

  /* ───────── the queue ───────── */
  let queue = [];
  try { const q = JSON.parse(get(KEY_Q) || "[]"); if (Array.isArray(q)) queue = q.slice(-MAX_Q); } catch (e) {}
  const saveQ = () => set(KEY_Q, JSON.stringify(queue.slice(-MAX_Q)));
  let timer = null, sending = false, backoff = 0;

  function log(kind, data) {
    try {
      if (!on() || !/^[a-z][a-z0-9_]{1,31}$/.test(kind)) return false;
      queue.push({ k: kind, t: now(), d: clean(data || {}, 0) || {} });
      if (queue.length > MAX_Q) queue = queue.slice(-MAX_Q);
      saveQ();
      if (queue.length >= BATCH) flush(); else arm();
      return true;
    } catch (e) { return false; }
  }
  function arm() {
    if (timer || !global.setTimeout) return;
    timer = global.setTimeout(() => { timer = null; flush(); }, FLUSH_MS + backoff);
    if (timer && timer.unref) timer.unref();
  }

  function config() { return global.OUTCLIP_CONFIG || {}; }
  // the signed-in person's own session, if there is one and it has not run out; else the public key
  function bearer(C) {
    try {
      const ref = String(C.supabaseUrl).replace(/^https?:\/\//, "").split(".")[0];
      const s = JSON.parse(get("sb-" + ref + "-auth-token") || "null");
      if (s && s.access_token && (!s.expires_at || s.expires_at * 1000 > now() + 30000)) return s.access_token;
    } catch (e) {}
    return C.supabaseKey;
  }
  function version() { try { return global.SenotelVersion ? String(global.SenotelVersion.stamp().version) : ""; } catch (e) { return ""; } }

  function flush(leaving) {
    try {
      const C = config();
      if (!queue.length || sending || !C.supabaseUrl || !C.supabaseKey || !global.fetch) return Promise.resolve(false);
      if (!on()) { queue = []; saveQ(); return Promise.resolve(false); }
      const batch = queue.slice(0, BATCH);
      sending = true;
      return global.fetch(C.supabaseUrl + "/rest/v1/rpc/eth_log", {
        method: "POST", keepalive: !!leaving,
        headers: { "Content-Type": "application/json", apikey: C.supabaseKey, Authorization: "Bearer " + bearer(C) },
        body: JSON.stringify({ p_events: batch, p_anon: anon(), p_sess: sess, p_app: version() })
      }).then((r) => {
        sending = false;
        // 2xx: taken (or refused for good by the server's limits; either way they are done).
        // 4xx other than 401/429: this batch can never be taken, so it is dropped rather than retried forever.
        if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 429)) {
          queue = queue.slice(batch.length); saveQ(); backoff = 0;
          if (queue.length) arm();
          return r.ok;
        }
        backoff = Math.min(300000, (backoff || 15000) * 2); arm();
        return false;
      }).catch(() => { sending = false; backoff = Math.min(300000, (backoff || 15000) * 2); arm(); return false; });
    } catch (e) { sending = false; return Promise.resolve(false); }
  }

  /* ───────── Flicks: one event a view ─────────
     Started when a flick takes the screen, ended when it leaves it (or the
     page goes away). Watched seconds are counted from the video's own clock,
     so a paused or stalled video adds nothing. */
  let view = null;
  function flickStart(id, video, info) {
    try {
      flickEnd();
      if (!on() || !id) return;
      const v = { id: String(id), at: now(), w: 0, max: 0, loops: 0, last: null, pauses: 0, acts: [], video: video || null, info: info || {} };
      if (video && video.addEventListener) {
        v.tick = () => {
          const t = video.currentTime || 0;
          if (v.last != null) {
            const d = t - v.last;
            if (d > 0 && d < 1.5) v.w += d;
            else if (d < -0.5 && v.last > 0.5) v.loops++;   // jumped back to the start: it looped
          }
          v.last = t; if (t > v.max) v.max = t;
        };
        v.pause = () => { if (!video.ended) v.pauses++; };
        video.addEventListener("timeupdate", v.tick);
        video.addEventListener("pause", v.pause);
      }
      view = v;
    } catch (e) {}
  }
  function flickAct(what) { try { if (view && view.acts.length < 12 && !view.acts.includes(what)) view.acts.push(String(what).slice(0, 16)); } catch (e) {} }
  function flickEnd() {
    try {
      const v = view; view = null;
      if (!v) return;
      const el = v.video;
      if (el && el.removeEventListener) { el.removeEventListener("timeupdate", v.tick); el.removeEventListener("pause", v.pause); }
      const dur = el && Number.isFinite(el.duration) ? el.duration : 0;
      if (now() - v.at < 300 && v.w < 0.2 && !v.acts.length) return;   // scrolled straight past: not a view
      log("flick_view", Object.assign({ flick: v.id, w: v.w, dur: dur, max: v.max, left: v.last || 0, loops: v.loops,
        ms: now() - v.at, snd: el ? (el.muted ? 0 : 1) : null, acts: v.acts }, v.info));
    } catch (e) {}
  }

  /* ───────── the editor: steps after (or without) an AI edit ─────────
     Each step is [seconds since the first step of this batch, name, pieces...].
     A batch goes out every 30 steps, after 45 quiet seconds, on export and on leaving. */
  let steps = null, stepTimer = null;
  const runs = {};   // project id -> { run, at, n } : the last Auto clip run on it and the steps made since
  function step(name, shape, auto, project) {
    try {
      if (!on()) return;
      const p = String(project || "");
      if (steps && steps.project !== p) stepsOut();
      if (!steps) steps = { project: p, t0: now(), list: [] };
      const r = runs[p]; if (r) r.n++;
      const s = shape || {};
      steps.auto = auto ? 1 : 0;
      steps.list.push([Math.round((now() - steps.t0) / 100) / 10, String(name || "").slice(0, 60), s.c | 0, s.t | 0, s.b | 0, s.s | 0, s.a | 0, s.e | 0, s.m | 0, s.cap | 0, Math.round((+s.d || 0) * 10) / 10]);
      if (steps.list.length >= STEP_FLUSH) return stepsOut();
      if (stepTimer && global.clearTimeout) global.clearTimeout(stepTimer);
      if (global.setTimeout) { stepTimer = global.setTimeout(stepsOut, STEP_IDLE_MS); if (stepTimer && stepTimer.unref) stepTimer.unref(); }
    } catch (e) {}
  }
  function stepsOut() {
    try {
      if (stepTimer && global.clearTimeout) global.clearTimeout(stepTimer);
      stepTimer = null;
      const b = steps; steps = null;
      if (!b || !b.list.length) return;
      const r = runs[b.project];
      log("edit_steps", { project: b.project, auto: b.auto, run: r ? r.run : null, since_run: r ? r.n : null,
        cols: "dt,name,clips,texts,broll,sfx,audio,effects,music,captions,dur", steps: b.list });
    } catch (e) {}
  }

  /* ───────── Auto clip: a run, what came back, and whether it was a fix of the last one ───────── */
  function runStart(info) {
    try {
      if (!on()) return null;
      stepsOut();
      const i = info || {}, p = String(i.project || ""), prev = runs[p] || null, run = rid(8);
      log("auto_run", Object.assign({}, i, { run: run, prev: prev ? prev.run : null,
        steps_since_prev: prev ? prev.n : null, s_since_prev: prev ? Math.round((now() - prev.at) / 1000) : null }));
      runs[p] = { run: run, at: now(), n: 0 };
      return run;
    } catch (e) { return null; }
  }
  function runEnd(run, info) { try { if (run) log("auto_done", Object.assign({ run: run }, info || {})); } catch (e) {} }
  function exported(info) {
    // the Team tab counts videos exported (next/team.js), whether or not "Help improve Ethlenos" is on
    try { document.dispatchEvent(new CustomEvent("eth-exported")); } catch (e) {}
    try {
      stepsOut();
      const i = info || {}, r = runs[String(i.project || "")];
      log("export", Object.assign({}, i, { run: r ? r.run : null, steps_since_run: r ? r.n : null, s_since_run: r ? Math.round((now() - r.at) / 1000) : null }));
      flush();
    } catch (e) {}
  }

  /* ───────── erase mine ───────── */
  function forget() {
    try {
      const C = config(), a = anon();
      queue = []; saveQ(); steps = null; view = null;
      if (!C.supabaseUrl || !C.supabaseKey || !global.fetch) return Promise.resolve(false);
      return global.fetch(C.supabaseUrl + "/rest/v1/rpc/eth_data_forget", {
        method: "POST", headers: { "Content-Type": "application/json", apikey: C.supabaseKey, Authorization: "Bearer " + bearer(C) },
        body: JSON.stringify({ p_anon: a })
      }).then((r) => { if (r.ok) set(KEY_ANON, rid(16)); return r.ok; }).catch(() => false);
    } catch (e) { return Promise.resolve(false); }
  }

  /* ───────── leaving the page: close what is open and send ───────── */
  function leave() { try { flickEnd(); stepsOut(); flush(true); } catch (e) {} }
  try {
    if (global.addEventListener) {
      global.addEventListener("pagehide", leave);
      if (global.document) global.document.addEventListener("visibilitychange", () => { if (global.document.visibilityState === "hidden") leave(); });
    }
  } catch (e) {}

  /* ───────── Settings: one switch and "Erase my data" (built here so the public site, which ships without next/, has neither) ───────── */
  function mountSettings() {
    try {
      const doc = global.document, wrap = doc && doc.querySelector("#screen-settings .page-wrap");
      if (!wrap || doc.getElementById("dataSeg")) return;
      const g = doc.createElement("div");
      g.className = "set-group"; g.id = "dataGroup";
      g.innerHTML = '<label>Help improve Ethlenos<span class="set-note">Shares how you watch Flicks and how you edit (the steps you take, your Auto clip prompts) so Ethlenos edits better. Never your videos, sound or pictures.</span></label>' +
        '<div class="ins-seg seg-switch" id="dataSeg" role="group" aria-label="Help improve Ethlenos"><button type="button" data-d="0">Off</button><button type="button" data-d="1">On</button></div>' +
        '<button class="secondary-btn" id="dataForget" type="button">Erase my data</button>' +
        '<p class="set-note" id="dataStatus" role="status" aria-live="polite"></p>';
      const groups = wrap.querySelectorAll(".set-group");
      const after = groups.length > 1 ? groups[1] : groups[0];
      if (after && after.nextSibling) wrap.insertBefore(g, after.nextSibling); else wrap.appendChild(g);
      const paint = () => g.querySelectorAll("#dataSeg button").forEach((b) => b.classList.toggle("active", (b.dataset.d === "1") === on()));
      g.querySelectorAll("#dataSeg button").forEach((b) => b.addEventListener("click", () => { setOn(b.dataset.d === "1"); paint(); }));
      const st = g.querySelector("#dataStatus"), fb = g.querySelector("#dataForget");
      fb.addEventListener("click", () => {
        fb.disabled = true; st.textContent = "Erasing…";
        forget().then((ok) => { fb.disabled = false; st.textContent = ok ? "Erased. Nothing you shared before is kept." : "Couldn't reach Ethlenos. Check your connection and try again."; });
      });
      paint();
    } catch (e) {}
  }
  try {
    if (global.document) {
      if (global.document.readyState === "loading") global.document.addEventListener("DOMContentLoaded", mountSettings); else mountSettings();
    }
  } catch (e) {}

  const api = { log, flush, on, setOn, forget, anonId: anon,flickStart, flickAct, flickEnd, step, stepsOut, runStart, runEnd, exported, mountSettings,
    _peek: () => ({ queue: queue.slice(), steps: steps, view: view, runs: runs }) };
  global.EthData = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
