/* ═══════════════════════════════════════════════════════════
   next/at/m03.js: "When a customer…" skit (auto template meme-customer-skit)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "7. When a customer… (script skit)"). Folder: examples/wave3/M03-customer-skit. Goal: viral reach through
   personality: a short skit of a customer moment every peer knows (the discount ask, "just a trim"), ending on the
   owner's comeback.

   The real ones (a deli at 621K, a bakery at 774K, a nail salon at 223K) are a tiny skit filmed at the counter:
     - one premise line the creator typed ("when the customer goes off script"), small and held, or in a white box,
       or a sign shown first
     - the back and forth as it was said, with small sentence captions (or none: the faces carry it)
     - it ends on the comeback, held a beat on the face
   What the creator gives: one video of the skit (both parts played by them or by staff) and the premise typed (and,
   if they like, their real answer on a second line, for the "Your answer" ending). The AI only reads the transcript
   and points at each line of the skit (copied words) and at the comeback; the template finds those words in the
   transcript and cuts each line out tight, so restarts and asides go. Every word on screen is the transcript's own
   words at that place, or what the creator typed. Everything is plain editor clips, texts and captions, so all of it
   can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const clamp = T.clamp, norm = T.norm;
  const findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter", MONO = "Courier Prime", HAND = "Caveat", INK = "#141418";
  const MAX_LINES = 14, MAX_LINE_WORDS = 34, MAX_PREMISE = 90, MAX_ANSWER = 90, MIN_WPS = 0.8;
  const SAY_IT = "This template cuts your skit into the lines you say. Act it out loud, both parts, to camera, then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const FEW = "We found fewer than 2 lines in your skit. Say at least a line and your comeback out loud (most of these have 3 to 8 lines), then try again.";

  let ctx = null;
  function widthOf(t, px, weight, font) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
    return ctx.measureText(String(t)).width;
  }
  // at most maxLines balanced lines no wider than maxW, shrinking to min; never drops a word
  function wrapN(t, px, maxW, min, weight, maxLines, font) {
    const words = String(t).split(" ").filter(Boolean);
    const greedy = (w, z) => {
      const out = []; let line = "";
      for (const x of words) { const test = line ? line + " " + x : x; if (line && widthOf(test, z, weight, font) > w) { out.push(line); line = x; } else line = test; }
      if (line) out.push(line);
      return out;
    };
    for (let z = px; z >= min; z -= 2) {
      if (words.some((x) => widthOf(x, z, weight, font) > maxW)) continue;
      const L = greedy(maxW, z);
      if (L.length > maxLines) continue;
      let lo = maxW * 0.4, hi = maxW;
      for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (greedy(mid, z).length <= L.length && !words.some((x) => widthOf(x, z, weight, font) > mid)) hi = mid; else lo = mid; }
      const B = greedy(hi, z);
      return { lines: B.length <= L.length ? B : L, px: z };
    }
    return { lines: greedy(maxW, min), px: min };
  }
  function text(o) {
    return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
      shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
  }
  function tidy(s, n) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—•*]+|[\s,;:\-–—•]+$/g, "");
    if (s.length > n) { const c = s.slice(0, n + 1), sp = c.lastIndexOf(" "); s = (sp > n * 0.55 ? c.slice(0, sp) : s.slice(0, n)).replace(/[\s,;:\-–—]+$/, ""); }
    return s.trim();
  }

  // the speech check every "follow what you say" template shares (next/at/_speech.js), else the same sums here
  function speechProblem(words, len) {
    const n = words.filter((w) => norm(w.w)).length, wps = n / Math.max(1, len || 1);
    if (window.EthSpeech && window.EthSpeech.check) {
      const c = window.EthSpeech.check(words, len);
      if (n < 5 || wps < MIN_WPS) return SAY_IT;
      if (c.reason === "lyrics") return MUSIC;
      return "";
    }
    return n < 5 || wps < MIN_WPS ? SAY_IT : "";
  }
  const okWord = (w) => w && norm(w.w) && isFinite(+w.s) && isFinite(+w.e) && +w.e >= +w.s;
  // the transcript words i..j as heard, spaces tidied (what goes on screen is only ever these)
  const heard = (W, i, j) => {
    const s = W.slice(i, j + 1).map((w) => String(w.w).trim()).join(" ").replace(/\s+/g, " ").replace(/ -(?=\w)/g, "-").replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "").trim();
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  // the index of the last word of a phrase said from word i (a word of the transcript may hold two of the phrase)
  function endOf(W, i, phrase) {
    const want = norm(phrase).split(" ").filter(Boolean).length;
    let got = 0;
    for (let k = i; k < W.length; k++) { got += norm(W[k].w).split(" ").filter(Boolean).length; if (got >= want) return k; }
    return W.length - 1;
  }
  /* The line said with an "um" in it that the AI left out (or put in): the words match once the fillers go on both
     sides. { i, j } of the transcript or null. */
  const FILL = { um: 1, umm: 1, uh: 1, uhh: 1, er: 1, erm: 1, hmm: 1, mm: 1, ah: 1 };
  function loose(W, toks, from) {
    const want = toks.filter((x) => !FILL[x]);
    if (want.length < 2) return null;
    const seq = [];
    for (let k = Math.max(0, from); k < W.length; k++) norm(W[k].w).split(" ").filter(Boolean).forEach((x) => { if (!FILL[x]) seq.push({ x: x, k: k }); });
    for (let p = 0; p + want.length <= seq.length; p++) {
      let ok = true;
      for (let q = 0; q < want.length; q++) if (seq[p + q].x !== want[q]) { ok = false; break; }
      if (ok) return { i: seq[p].k, j: seq[p + want.length - 1].k };
    }
    return null;
  }
  /* Where one line the AI pointed at is, from word `from` on: { i, j } or null. The whole line first; else its first
     and last three words (the AI copied the middle wrong, or left an "um" out), as long as they are close together. */
  function place(W, say, from) {
    const s = String(say || "").trim();
    const toks = norm(s).split(" ").filter(Boolean);
    if (!toks.length || toks.length > MAX_LINE_WORDS + 10) return null;
    let i = findSaid(W, s, from);
    if (i >= 0) return { i: i, j: Math.max(i, endOf(W, i, s)) };
    const L = loose(W, toks, from);
    if (L) return L;
    if (toks.length < 4) return null;
    const a = toks.slice(0, 3).join(" "), b = toks.slice(-3).join(" ");
    i = findSaid(W, a, from);
    if (i < 0) return null;
    const k = findSaid(W, b, i + 1);
    if (k < 0) return null;
    // a restart ("can you just, sorry, can you just check…"): the line starts at the last time its first words are said
    for (let n = findSaid(W, a, i + 1); n >= 0 && n + 3 <= k; n = findSaid(W, a, n + 1)) i = n;
    const j = endOf(W, k, b);
    return j - i <= toks.length + 6 && j - i >= Math.floor(toks.length / 2) ? { i: i, j: j } : null;
  }

  /* The looks. Each copies one real customer skit (ref), or is made plain. Places are pixels on 1080 x 1920.
     prem:   how the typed premise sits: small (a quiet white line held mid-frame) / box (black words in a white box,
             held at the top) / sign (a handwritten-style card shown first, then gone) / big (a bold white line held) /
             top (a quiet line held at the top) / open (big over the cold open, then gone) / tag (a small white box
             top-left, held) / none; premY its middle, premPx its size
     show:   how the lines show: cap (captions of what is said) / none (no captions: the faces carry it) / type (each
             line typed out in quotes at the top, two to a screen) / quote (each line in a white box while it is said)
     cap, capY: the caption style and height
     end:    hold (the face held a beat after the comeback) / cut (out on the last word) / freeze (the last frame held,
             slowly pushing in, with a drum hit) / answer (the last frame held under the creator's typed answer)
     stare:  seconds of the face kept after the comeback; pad: seconds kept round each line; max: most lines kept */
  const FORMATS = [
    { id: "tiny-premise", name: "Tiny premise", ref: "https://www.tiktok.com/@third.culture.deli/video/7538067404337745174",
      prem: "small", premY: 1075, premPx: 38, show: "cap", cap: "classic", capY: 0.77, end: "hold", stare: 0.8, pad: 0.15 },
    { id: "premise-box", name: "Premise box", ref: "https://www.tiktok.com/@mistieunderhill/video/7057552697867865390",
      prem: "box", premY: 250, premPx: 52, show: "none", end: "hold", stare: 0.7, pad: 0.2 },
    { id: "sign-first", name: "Sign first", ref: "https://www.tiktok.com/@1015aesthetics/video/7589035659252239638",
      prem: "sign", premY: 860, premPx: 92, show: "cap", cap: "classic", capY: 0.66, end: "answer", stare: 0.5, pad: 0.15 },
    { id: "typed-lines", name: "Typed lines", ref: "https://www.tiktok.com/@cafe.hyale/video/7540593701509254407",
      prem: "none", show: "type", end: "hold", stare: 0.8, pad: 0.15, max: 4 },
    { id: "pov-held", name: "POV held", ref: "https://www.tiktok.com/@1015aesthetics/video/7624633979681000726",
      prem: "big", premY: 1110, premPx: 58, show: "none", end: "hold", stare: 0.8, pad: 0.2 },
    { id: "quote-boxes", name: "Quote boxes", ref: "https://www.tiktok.com/@cafe.hyale/video/7540593701509254407",
      prem: "top", premY: 250, premPx: 38, show: "quote", end: "hold", stare: 0.7, pad: 0.15 },
    { id: "freeze-end", name: "Freeze ending", ref: "https://www.tiktok.com/@third.culture.deli/video/7538067404337745174",
      prem: "small", premY: 1075, premPx: 38, show: "cap", cap: "classic", capY: 0.77, end: "freeze", stare: 0.25, pad: 0.15 },
    { id: "your-answer", name: "Your answer", ref: "https://www.tiktok.com/@1015aesthetics/video/7589035659252239638",
      prem: "box", premY: 250, premPx: 50, show: "cap", cap: "classic", capY: 0.78, end: "answer", stare: 0.3, pad: 0.15 },
    { id: "cold-open", name: "Cold open", ref: "https://www.tiktok.com/@1015aesthetics/video/7624633979681000726",
      prem: "open", premY: 1010, premPx: 62, show: "cap", cap: "classic", capY: 0.78, end: "hold", stare: 0.7, pad: 0.15 },
    { id: "quick-cuts", name: "Quick cuts", ref: "made",
      prem: "tag", show: "cap", cap: "one-word", capY: 0.68, end: "cut", stare: 0, pad: 0.06 },
    { id: "film-subs", name: "Film subtitles", ref: "made",
      prem: "top", premY: 250, premPx: 38, show: "cap", cap: "film-subtitle", capY: 0.84, end: "hold", stare: 0.6, pad: 0.15 }
  ];
  const KEYS = ["prem", "premY", "premPx", "show", "cap", "capY", "end", "stare", "pad", "max"];

  T.add({
    id: "meme-customer-skit", name: "When a customer…", lane: "meme", look: "talk",
    about: "A short skit of a customer moment from your work, under one premise you type (\"When the customer asks for a discount\"). The lines are cut tight, as you said them, and it ends on your comeback.",
    steps: ["Film the skit in one go: play both parts yourself, or with a colleague, and end on your comeback", "Type your premise. If you like, add your real answer on a second line", "Ethlenos cuts out the pauses and restarts and puts your premise on. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of the skit (join your clips first if you filmed several)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "6 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 6 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say every line out loud. Keep it friendly: a staged moment, not a real customer filmed without asking", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    labels: { say: "Your premise (and your real answer, if you like)", what: "premise", placeholder: "When the customer asks for a discount\nWe don't haggle, but regulars get a free cookie",
      min: 0, max: 2, maxLen: MAX_PREMISE, open: true,
      note: "First line: your premise, held on screen. Second line (optional): your real answer, shown at the end of the \"Your answer\" and \"Sign first\" looks. Only your words go on screen." },
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/m03.mp4?v=w3",
    poster: "next/at/m03.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + (+w.s).toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"When a customer…\" skit. A shop owner or staff member acts out a short skit of a customer moment (a customer asking for a discount, a strange order), playing both parts or with a colleague, ending on the owner's comeback. Each line of the skit becomes its own tight cut.\n" +
        "RULES: only what is actually said. Every \"say\" is transcript words copied exactly as written (even misheard), in spoken order, from the first word of the line to its last. \"lines\" are the lines of the skit, up to " + MAX_LINES + ", in the order said: each is one person's turn (at most " + MAX_LINE_WORDS + " words). Leave out: the premise if it is said at the start (\"when the customer asks for a discount\"), false starts and restarts (keep only the last, complete take of a line), fillers on their own (um, okay, so), words to the viewer or the camera (\"wait, let me start again\") and any sign-off. \"punch\" is the index in \"lines\" of the comeback or punchline the skit builds to (usually the last line). \"premise\" is the words of the premise if one is said at the start, else empty. If the transcript is song lyrics, or not a skit of people talking, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"premise\": {\"say\": \"\"},\n \"lines\": [{\"say\": \"\"}],\n \"punch\": 0\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const opt = o || (ed && ed.opt) || {};
      const base = Object.assign({}, FORMATS[0]);
      if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
      const F = Object.assign(base, opt.format || {});
      // (a word the speech model stretched over a pause, "is" from 2.5 to 4.4 s, is taken as said at its end, for the cut)
      const W = (words || []).filter(okWord).map((w) => ({ i: w.i, s: +w.e - +w.s > 1.2 ? +w.e - 0.5 : +w.s, o: +w.s, e: +w.e, w: String(w.w) }));
      const len = +(ed && ed.length) || (W.length ? W[W.length - 1].e + 0.5 : 0);
      const media = ((ed && ed.media) || []).filter((m) => m && m.type === "video");
      const sp = speechProblem(W, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      const vid = media.length ? media[0] : null;
      if (!vid) throw new Error("Add the video of your skit first.");
      const D = +vid.duration > 0 ? +vid.duration : len;
      const BAG = T.saidBag ? T.saidBag(W) : null;
      const said = (s) => !!s && (!T.keepSaid || !!T.keepSaid(s, W, null, BAG));

      // 1) the said premise (if one is said at the start), then each line of the skit, in order, as transcript words
      let cur = 0, saidPrem = null;
      const pSay = A.premise && typeof A.premise === "object" ? A.premise.say : typeof A.premise === "string" ? A.premise : "";
      if (pSay && String(pSay).trim()) {
        const P = place(W, pSay, 0);
        if (P && W[P.i].s < Math.min(8, D * 0.3) && P.j - P.i < 24) { saidPrem = P; cur = P.j + 1; }
      }
      const raw = Array.isArray(A.lines) ? A.lines.slice(0, MAX_LINES + 6) : [];
      const lines = [];
      let punchK = -1;
      const punchIdx = Number.isInteger(+A.punch) && A.punch !== null && A.punch !== "" ? +A.punch : -1;
      raw.forEach((L, k) => {
        const say = L && typeof L === "object" ? L.say : typeof L === "string" ? L : "";
        if (!say || lines.length >= MAX_LINES) return;
        const P = place(W, say, cur);
        if (!P || P.j - P.i + 1 > MAX_LINE_WORDS + 6) return;
        const shown = heard(W, P.i, P.j);
        if (!said(shown)) return;
        if (k === punchIdx) punchK = lines.length;
        lines.push({ i: P.i, j: P.j, text: shown });
        cur = P.j + 1;
      });
      if (lines.length < 2) throw new Error(FEW);
      // the skit ends on its comeback: lines after it would only blunt it (a comeback first or second is taken as the last)
      if (punchK < 1) punchK = lines.length - 1;
      const dropped = lines.length - 1 - punchK;
      lines.length = punchK + 1;
      // a look that keeps a few lines keeps the opening one and the ones closest to the comeback
      let keep = lines.map((_, k) => k);
      if (F.max && keep.length > F.max) keep = [0].concat(keep.slice(keep.length - (F.max - 1)));

      // 2) the clips: each line cut tight, from just before its first word to just after its last (the comeback keeps
      //    a beat of the face after it); a long pause inside a line is cut out too
      const PAD = clamp(+F.pad || 0.12, 0, 0.4), GAP = 0.75;
      const clips = [], spans = [], skip = [], sfx = [];
      let t = 0;
      const nextHeard = (j) => (j + 1 < W.length ? W[j + 1].o : D);

      // the cold open: the silent beat right after the comeback, first, under the premise (when the footage has one)
      let cold = 0;
      const last = lines[punchK];
      if (F.prem === "open") {
        const a = W[last.j].e + 0.05;
        let b = Math.min(D, nextHeard(last.j) - 0.05, a + 1.5);
        // the skit plays this video again after it: a first use that stops just short of the file's end stops the app's
        // fast export (B15 in audit/app-hunt/BUGS.md), so it ends 0.6 s before the end, or at the very end
        if (D - b > 0.001 && D - b < 0.6) b = D - 0.6 - a >= 0.6 ? D - 0.6 : D;
        // (a short beat is slowed to 1.8 s, silent, so the premise over it can be read)
        if (b - a >= 0.6) {
          const sp2 = Math.min(1, (b - a) / 1.8);
          clips.push(Object.assign({ mediaId: vid.id, in: a, out: b }, sp2 < 0.98 ? { speed: +sp2.toFixed(4), muted: true, volume: 0 } : {}));
          cold = t = (b - a) / (sp2 < 0.98 ? +sp2.toFixed(4) : 1); skip.push({ s: 0, e: cold });
        }
      }
      keep.forEach((k) => {
        const L = lines[k], s0 = t, isLast = k === punchK;
        const parts = [];
        let p0 = L.i;
        for (let q = L.i; q < L.j; q++) if (W[q + 1].s - W[q].e > GAP) { parts.push([p0, q]); p0 = q + 1; }
        parts.push([p0, L.j]);
        parts.forEach(([pi, pj], n) => {
          const end = n === parts.length - 1;
          const prevE = pi > 0 ? W[pi - 1].e : 0, nextS = nextHeard(pj);
          const a = Math.max(0, Math.min(W[pi].s, Math.max(prevE + 0.04, W[pi].s - PAD)));
          const stare = end && isLast ? Math.max(0, +F.stare || 0) : 0;
          let b = Math.min(D, Math.max(W[pj].e, Math.min(nextS - 0.04, W[pj].e + PAD + stare)));
          if (b - a < 0.4) b = Math.min(D, a + 0.4);
          if (!(b > a)) return;
          clips.push({ mediaId: vid.id, in: a, out: b });
          if (end) spans.push({ k: k, s: s0, e: t + (b - a), speak: t + (W[pj].e - a), text: L.text, src: b });
          t += b - a;
        });
      });
      if (!spans.length) throw new Error(FEW);

      // 3) the premise: typed, else the one said at the start (its words); the answer: the typed second line
      const typedL = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x).trim()) : [];
      const typedPrem = tidy(typedL[0] || "", MAX_PREMISE);
      const typedAns = tidy(typedL.slice(1).filter(Boolean)[0] || "", MAX_ANSWER);
      const saidP = saidPrem ? tidy(heard(W, saidPrem.i, saidPrem.j), MAX_PREMISE).replace(/[.,;:!]+$/, "") : "";
      const premise = typedPrem || (said(saidP) ? saidP : "");

      // 4) the ending: the last frame held (slowly pushing in, or under the typed answer); the edit's length after it
      const endSrc = spans[spans.length - 1].src;
      let hold = null;
      if (F.end === "freeze" || (F.end === "answer" && typedAns)) {
        const d = F.end === "freeze" ? 1.3 : 2.8, piece = Math.min(0.2, endSrc);
        if (piece > 0.05) {
          const speed = +(piece / d).toFixed(4);
          // the held frame carries on from the last clip (no jump back in the same file, which can stop the fast export)
          const prev = clips[clips.length - 1];
          if (prev && prev.mediaId === vid.id && Math.abs(prev.out - endSrc) < 0.001 && prev.out - prev.in > piece + 0.4) {
            prev.out = endSrc - piece; t -= piece; spans[spans.length - 1].e -= piece;
          }
          hold = { s: t, e: t + d };
          clips.push(Object.assign({ mediaId: vid.id, in: endSrc - piece, out: endSrc, speed: speed, muted: true, volume: 0 },
            F.end === "freeze" ? { zoom: 1, kf: { zoom: [[0, 1, "linear"], [d, 1.08, "smooth"]] } } : {}));
          skip.push({ s: t, e: t + d });
          if (F.end === "freeze" && ed && ed.hasSound && ed.hasSound("rimshot")) sfx.push({ name: "rimshot", start: t + 0.02, gain: 0.45, why: "the comeback lands" });
          t += d;
        }
      }
      const LEN = t;

      const texts = [];
      const maxW = FW - 2 * 90;
      if (premise) {
        if (F.prem === "box") {
          const W2 = wrapN(premise, F.premPx || 44, 820, 30, 600, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: LEN, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
            boxOpacity: 1, boxRadius: 0.24, y: (F.premY + ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH }));
        } else if (F.prem === "small" || F.prem === "top") {
          const W2 = wrapN(premise, F.premPx || 38, 700, 28, 600, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: LEN, size: U(W2.px), weight: 600, shOpacity: 0.75, shBlur: 0.35,
            y: (F.premY + (F.prem === "top" ? ((W2.lines.length - 1) * W2.px * 1.2) / 2 : 0)) / FH }));
        } else if (F.prem === "big") {
          const W2 = wrapN(premise, F.premPx || 58, maxW - 40, 34, 700, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: LEN, size: U(W2.px), weight: 700, strokeW: 0.04, shOpacity: 0.65, shBlur: 0.3, y: F.premY / FH }));
        } else if (F.prem === "sign") {
          // a card held up first, like the hand-written sign in the real one; gone once the skit is going
          const W2 = wrapN(premise, F.premPx || 92, 760, 48, 700, 4, HAND), dur = Math.min(LEN, Math.max(1.8, Math.min(2.6, spans[0].speak)));
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: dur, size: U(W2.px), weight: 700, font: HAND, color: INK, shadow: false, boxOn: true, boxColor: "#fbfaf6",
            boxOpacity: 1, boxRadius: 0.08, rotate: -3, y: F.premY / FH, animOut: "fade", animOutLen: 0.2 }));
          skip.push({ s: 0, e: dur });
        } else if (F.prem === "open") {
          const dur = cold > 0 ? cold : Math.min(LEN, Math.max(1.8, Math.min(2.6, spans[0].speak)));
          const W2 = wrapN(premise, F.premPx || 62, maxW - 40, 36, 700, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: dur, size: U(W2.px), weight: 700, strokeW: 0.04, shOpacity: 0.65, shBlur: 0.3, y: F.premY / FH,
            animOut: "fade", animOutLen: 0.15 }));
          if (!cold) skip.push({ s: 0, e: dur });
        } else if (F.prem === "tag") {
          const W2 = wrapN(premise, 42, 620, 28, 600, 2), w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px, 600))) + W2.px * 1.2;
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: LEN, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
            boxOpacity: 0.95, boxRadius: 0.24, x: (72 + w / 2) / FW, y: (210 + ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH }));
        }
      }

      // 5) the lines, in the look's way (a line shown as a text keeps captions off: never shown twice)
      if (F.show === "type") {
        // quoted lines typed out at the top as they are said, two to a screen, like the real one
        let onPage = [], y = 300;
        const flush = (end) => { onPage.forEach((x) => { x.dur = Math.max(0.3, end - x.start - 0.02); }); onPage = []; y = 300; };
        spans.forEach((S) => {
          const W2 = wrapN("\u201C" + S.text + "\u201D", 50, 860, 32, 700, 4, MONO), h = W2.lines.length * W2.px * 1.18;
          if (onPage.length >= 2 || y + h > 760) flush(S.s);
          const tx = text({ text: W2.lines.join("\n"), start: S.s, dur: LEN - S.s, size: U(W2.px), weight: 700, font: MONO, strokeW: 0.06, shOpacity: 0.5,
            y: (y + h / 2) / FH, animIn: "type", animInLen: clamp((S.speak - S.s) * 0.85, 0.3, 1.6) });
          texts.push(tx); onPage.push(tx);
          y += h + 26;
        });
      } else if (F.show === "quote") {
        spans.forEach((S) => {
          const W2 = wrapN(S.text, 48, 760, 32, 600, 4);
          texts.push(text({ text: W2.lines.join("\n"), start: S.s, dur: Math.max(0.3, S.e - S.s - 0.03), size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true,
            boxColor: "#ffffff", boxOpacity: 0.97, boxRadius: 0.3, y: (1330 + ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH, animIn: "pop", animInLen: 0.16 }));
        });
      }

      // 6) the typed answer, on the held last frame
      if (F.end === "answer" && typedAns && hold) {
        const W2 = wrapN(typedAns, 58, 800, 34, 600, 4);
        texts.push(text({ text: W2.lines.join("\n"), start: hold.s + 0.1, dur: hold.e - hold.s - 0.1, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true,
          boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.24, y: 1000 / FH, animIn: "fade", animInLen: 0.2 }));
      }

      // (highlight: false asks for plain sentence captions like the real ones; the app reads it once "App changes wanted" #1 lands)
      const caps = F.show === "cap" && F.cap ? { style: F.cap, y: F.capY || 0.77, skip: skip, highlight: F.cap === "one-word" } : null;
      return {
        clips: clips,
        texts: texts,
        captions: caps,
        sfx: sfx,
        summary: spans.length + " lines of your skit" + (lines.length > spans.length ? " (of " + lines.length + ")" : "") + ", ending on your comeback" +
          (dropped > 0 ? " (" + dropped + " line" + (dropped === 1 ? "" : "s") + " after it left out)" : "") +
          (premise ? ", premise \"" + premise + "\"" + (typedPrem ? "" : " (as you said it)") : ". Type your premise to put it on screen") +
          (F.end === "answer" ? (typedAns ? ", your answer at the end" : " (type your real answer on a second line to end on it)") : "") +
          (F.prem === "none" && typedPrem ? " (this look shows the lines only, not the premise)" : "") + "."
      };
    }
  });
})();
