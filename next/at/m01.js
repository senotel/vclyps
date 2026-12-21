/* ═══════════════════════════════════════════════════════════
   next/at/m01.js: Customer types (auto template meme-customer-types)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "2. Customer types (based on your ___)"). Folder: examples/wave3/M01-customer-types. Goal: viral reach through
   personality (the staff know their customers; people tag the friend who is "the oat latte one").

   The real ones (3.7M, 3.0M, 1.4M views) are one person playing each customer type to camera, in short bits:
     - one premise line the creator typed ("Getting served at a pub based on your age"), held at the top all through
     - a big label that changes with each bit ("16", "20" … "100"; "1 day" … "2 years"; the drink they order)
     - the real speech is the sound, with yellow word captions low in the frame
     - the bits get more extreme; the last one is the payoff
   What the creator gives: the premise and one label per bit (typed), and either one clip per bit (in order) or one
   video of all the bits with a short pause between them (then it is cut at the pauses, as many bits as labels).
   Each bit loses the dead air at its start and end (from its own sound), so the cuts are tight like the real ones.
   Text on screen is only what the creator typed (premise, labels) and, on one video, captions of what was said.
   A count badge shows the real number of bits. No AI is asked and nothing is sent anywhere, so it is free.
   Everything is plain editor clips and texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const MAX_BITS = 8, MAX_PREMISE = 90, MAX_LABEL = 60;
  function tidy(s, n) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—•*]+|[\s,;:\-–—•*]+$/g, "");
    if (s.length > n) { const c = s.slice(0, n + 1), sp = c.lastIndexOf(" "); s = (sp > n * 0.55 ? c.slice(0, sp) : s.slice(0, n)).replace(/[\s,;:\-–—]+$/, ""); }
    return s.trim();
  }
  // the typed lines: the first is the premise, every line after it is one bit's label, in order
  function readLines(lines) {
    const L = (Array.isArray(lines) ? lines : []).map((x, i) => tidy(x, i ? MAX_LABEL : MAX_PREMISE)).filter(Boolean);
    return { premise: L[0] || "", labels: L.slice(1) };
  }
  /* One video of all the bits: the bits are the stretches of talk between the n-1 longest pauses. A pause has to be at
     least MIN_GAP and every bit at least MIN_BIT seconds with 2 words, else null (we can't tell where one ends). */
  const MIN_GAP = 0.5, MIN_BIT = 1.2;
  function splitAtPauses(words, n) {
    const W = (words || []).filter((w) => w && String(w.w || "").trim() && isFinite(+w.s) && isFinite(+w.e) && +w.e >= +w.s);
    if (n < 2 || W.length < n * 2) return null;
    const gaps = [];
    for (let i = 0; i + 1 < W.length; i++) gaps.push({ i: i, g: +W[i + 1].s - +W[i].e });
    gaps.sort((a, b) => b.g - a.g || a.i - b.i);
    const cuts = [];
    const ok = (c) => {
      const all = cuts.concat(c).sort((a, b) => a - b);
      let from = 0;
      for (let k = 0; k <= all.length; k++) {
        const to = k < all.length ? all[k] : W.length - 1;
        if (to - from + 1 < 2 || +W[to].e - +W[from].s < MIN_BIT) return false;
        from = to + 1;
      }
      return true;
    };
    for (const g of gaps) {
      if (cuts.length === n - 1) break;
      if (g.g < MIN_GAP) break;
      if (ok(g.i)) cuts.push(g.i);
    }
    if (cuts.length !== n - 1) return null;
    cuts.sort((a, b) => a - b);
    const bits = [];
    let from = 0;
    cuts.concat(W.length - 1).forEach((to) => { bits.push({ w0: from, w1: to, s: +W[from].s, e: +W[to].e }); from = to + 1; });
    return bits;
  }
  /* Where the talk in a clip starts and ends, from its loudness (pps values a second, 0 to 1): { s, e } in seconds,
     or null when the sound is flat (no talking, or it couldn't be read). */
  function talkSpan(p, pps, dur) {
    if (!p || !p.length || !(dur > 0)) return null;
    const n = Math.min(p.length, Math.ceil(dur * pps));
    if (n < pps) return null;
    const v = Array.prototype.slice.call(p, 0, n).map((x) => +x || 0), srt = v.slice().sort((a, b) => a - b);
    const lo = srt[Math.floor(n * 0.15)], hi = srt[Math.floor(n * 0.95)];
    if (!(hi - lo > 0.06)) return null;
    const thr = lo + (hi - lo) * 0.28;
    let a = -1, b = -1;
    for (let i = 0; i < n; i++) if (v[i] > thr) { a = i; break; }
    for (let i = n - 1; i >= 0; i--) if (v[i] > thr) { b = i; break; }
    if (a < 0 || b <= a) return null;
    return { s: a / pps, e: (b + 1) / pps, thr: thr, v: v };
  }
  // the last quiet moment (0.15 s under the line) between `from` and `to` seconds, to end a bit on a pause; -1 if none
  function quietBefore(sp, pps, from, to) {
    if (!sp) return -1;
    const run = Math.max(2, Math.round(0.15 * pps));
    for (let i = Math.floor(to * pps); i - run >= Math.ceil(from * pps); i--) {
      let q = true;
      for (let k = i - run; k < i; k++) if (sp.v[k] > sp.thr) { q = false; break; }
      if (q) return (i - run / 2) / pps;
    }
    return -1;
  }

  const API = { readLines: readLines, splitAtPauses: splitAtPauses, talkSpan: talkSpan };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", SERIF = "DM Serif Display", INK = "#141418";
    const MSG_NONE = "Add your clips first: one clip for each customer type, in order (or one video of all of them with a short pause between).";
    const MSG_PHOTO = "Each customer type is a video of you acting it out. Take out the photos, then try again.";
    const MSG_SHORT = "One of your clips is under a second, too short for a bit. Use clips of at least a second (most bits are 3 to 8 seconds), then try again.";
    const MSG_MANY = (n) => "This template plays up to " + MAX_BITS + " customer types. You added " + n + " clips. Keep your best " + MAX_BITS + ", then try again.";
    const MSG_PREMISE = "Type your premise on the first line (like \"How we serve you based on your order\"), then one label per customer type, in order. Then try again.";
    const MSG_LABELS = (l, c) => "You typed " + l + " label" + (l === 1 ? "" : "s") + " for " + c + " clips. Type one label per clip, in the same order (under your premise line), then try again.";
    const MSG_FEW = "Type at least two customer types under your premise, one per line, then try again.";
    const MSG_SPLIT = (n) => "We couldn't hear where one customer type ends and the next starts in your video. Pause for a second between the " + n + " types (or add one clip per type), then try again.";
    const MSG_SPLIT_MANY = "One video holds up to " + MAX_BITS + " customer types. Type up to " + MAX_BITS + " labels, or add one clip per type, then try again.";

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
    async function loudness(ed, id) {
      if (!ed || typeof ed.peaks !== "function") return null;
      try { return await Promise.race([ed.peaks(id), new Promise((r) => setTimeout(() => r(null), 12000))]); } catch (e) { return null; }
    }

    /* The looks. Each copies one real "based on your ___" video (ref), or is made plain. Places are pixels on 1080 x 1920.
       prem:   how the premise sits: plain (white words, soft shadow, top) / box (black words on a white box, top) /
               small (a quiet line mid-frame); premY its middle, premPx its size; premFor "all" or "first" (first bit only)
       label:  chest (big white word mid-chest) / sticker (small tilted white sticker, top right) / chin (a dark pill
               under the chin) / serif (a big serif name low, like a name being called) / pill (a white pill at chest);
               labY, labPx
       count:  a small badge with the bit's number, counting down to 1 (the real number of bits)
       cap:    caption style when the bits come from one video (captions need its transcript); capY its height
       pace:   [first, last] most seconds of a bit (they shrink evenly, so the pace builds); the last bit is never cut short
       pad:    seconds kept before and after the talk in each bit */
    const FORMATS = [
      { id: "chest-label", name: "Chest label", ref: "https://www.tiktok.com/@tod.hollow/video/7682053696967970070",
        prem: "plain", premY: 380, premPx: 60, premFor: "all", label: "chest", labY: 1230, labPx: 104, cap: "classic", capY: 0.8, pace: [12, 12], pad: 0.25 },
      { id: "age-ladder", name: "Climbing numbers", ref: "https://www.tiktok.com/@tod.hollow/video/7682053696967970070",
        prem: "plain", premY: 380, premPx: 60, premFor: "all", label: "chest", labY: 1230, labPx: 120, cap: "classic", capY: 0.8, pace: [9, 4], pad: 0.15 },
      { id: "order-types", name: "What they order", ref: "https://www.tiktok.com/@tod.hollow/video/7668666847859887382",
        prem: "plain", premY: 360, premPx: 54, premFor: "all", label: "chest", labY: 1160, labPx: 88, cap: "classic", capY: 0.72, pace: [12, 12], pad: 0.25 },
      { id: "tenure-box", name: "Premise box", ref: "https://www.tiktok.com/@tod.hollow/video/7686111828136512790",
        prem: "box", premY: 300, premPx: 48, premFor: "all", label: "chest", labY: 1230, labPx: 100, cap: "classic", capY: 0.8, pace: [12, 12], pad: 0.25 },
      { id: "label-only", name: "Label only", ref: "https://www.tiktok.com/@tod.hollow/video/7686111828136512790",
        prem: "box", premY: 300, premPx: 48, premFor: "all", label: "chest", labY: 1230, labPx: 104, cap: "", pace: [12, 12], pad: 0.2 },
      { id: "sticker", name: "Label sticker", ref: "https://www.tiktok.com/@tod.hollow/video/7668666847859887382",
        prem: "box", premY: 300, premPx: 48, premFor: "all", label: "sticker", labY: 580, labPx: 58, cap: "classic", capY: 0.8, pace: [12, 12], pad: 0.25 },
      { id: "under-chin", name: "Under the chin", ref: "https://www.tiktok.com/@mistieunderhill/video/7057552697867865390",
        prem: "box", premY: 260, premPx: 42, premFor: "all", label: "chin", labY: 920, labPx: 60, cap: "", pace: [12, 12], pad: 0.3 },
      { id: "name-call", name: "Name called", ref: "https://www.tiktok.com/@cheekygrincoffee/video/7660000181873675541",
        prem: "small", premY: 900, premPx: 40, premFor: "first", label: "serif", labY: 1540, labPx: 130, cap: "", pace: [8, 8], pad: 0.2 },
      { id: "countdown", name: "Countdown", ref: "https://www.tiktok.com/@tod.hollow/video/7682053696967970070",
        prem: "plain", premY: 380, premPx: 60, premFor: "all", label: "chest", labY: 1250, labPx: 100, count: true, cap: "classic", capY: 0.8, pace: [12, 12], pad: 0.25 },
      { id: "premise-once", name: "Premise first", ref: "https://www.tiktok.com/@cheekygrincoffee/video/7660000181873675541",
        prem: "plain", premY: 700, premPx: 58, premFor: "first", label: "chest", labY: 1230, labPx: 104, cap: "classic", capY: 0.8, pace: [12, 12], pad: 0.25 },
      { id: "quick", name: "Quick bits", ref: "made",
        prem: "plain", premY: 380, premPx: 52, premFor: "all", label: "pill", labY: 1230, labPx: 84, cap: "classic", capY: 0.8, pace: [6, 3.5], pad: 0.1 }
    ];
    const KEYS = ["prem", "premY", "premPx", "premFor", "label", "labY", "labPx", "count", "cap", "capY", "pace", "pad"];

    T.add({
      id: "meme-customer-types", name: "Customer types", lane: "meme", look: "talk",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "You play each kind of customer, one short bit each, under one premise you type (\"How we serve you based on your order\"). A big label changes with each bit.",
      steps: ["Film yourself acting out each customer type, one clip each (or one video with a short pause between types)", "Type your premise, then one label per type, in the same order", "Ethlenos trims the dead air and puts your premise and labels on. You can change any of it after"],
      needs: [
        { id: "clips", say: "One clip per customer type, in order (2 to 8), or one video of all of them", check: (m) => { const v = m.filter((x) => x.type === "video").length; return v >= 1 && v <= MAX_BITS; } },
        { id: "video", say: "Videos of you acting it out, with their sound", check: (m) => m.length > 0 && m.every((x) => x.type === "video") },
        { id: "len", say: "Each clip at least 1 second", check: (m) => m.every((x) => x.type !== "video" || x.duration >= 1), wait: (m) => m.some((x) => x.type === "video" && !x.duration) },
        { id: "order", say: "Put the most extreme type last: it is the payoff. One video? Pause for a second between types", tip: true },
        { id: "up", say: "Filmed upright, to camera, works best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your premise, then one label per type", what: "premise and labels", placeholder: "How we serve you based on your order\nEspresso\nOat latte, extra hot\nIced matcha\nJust water",
        min: 3, max: MAX_BITS + 1, maxLen: MAX_PREMISE, open: true,
        note: "First line: your premise. Then one short label per customer type, in the order of your clips (a drink, an age, \"Day 1\"…). Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/m01.mp4?v=w3",
      poster: "next/at/m01.jpg?v=w3",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const base = Object.assign({}, FORMATS[0]);
        if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
        const F = Object.assign(base, opt.format || {});
        const pps = (ed && +ed.peaksPerSec) || 50;
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "video" || m.type === "image"));
        if (!all.length) throw new Error(MSG_NONE);
        if (all.some((m) => m.type !== "video")) throw new Error(MSG_PHOTO);
        const media = all.filter((m) => +m.duration > 0);
        if (media.length !== all.length || media.some((m) => !(+m.duration >= 1))) throw new Error(MSG_SHORT);
        if (media.length > MAX_BITS) throw new Error(MSG_MANY(media.length));

        // 1) the premise and the labels (typed)
        const R = readLines(opt.labels);
        if (!R.premise) throw new Error(MSG_PREMISE);
        const single = media.length === 1;
        if (!single && R.labels.length !== media.length) throw new Error(R.labels.length ? MSG_LABELS(R.labels.length, media.length) : MSG_PREMISE);
        if (single && R.labels.length < 2) throw new Error(MSG_FEW);
        if (single && R.labels.length > MAX_BITS) throw new Error(MSG_SPLIT_MANY);
        const nB = R.labels.length;

        // 2) the bits: { m, a, b } = the stretch of the clip each one plays
        const PAD = Math.max(0, +F.pad || 0.2);
        const pace = Array.isArray(F.pace) && F.pace.length === 2 ? F.pace.map((x) => Math.max(2, +x || 12)) : [12, 12];
        const capOf = (k) => (k === nB - 1 ? 14 : nB <= 2 ? pace[0] : pace[0] + ((pace[1] - pace[0]) * k) / (nB - 2));
        const bits = [];
        let capWords = false;
        if (single) {
          const m = media[0], D = +m.duration;
          const W = (words || []).filter((w) => w && String(w.w || "").trim() && isFinite(+w.s) && isFinite(+w.e) && +w.s < D);
          const parts = splitAtPauses(W, nB);
          if (!parts) throw new Error(MSG_SPLIT(nB));
          parts.forEach((p, k) => {
            const prevEnd = k ? +W[parts[k - 1].w1].e : 0, nextStart = k < nB - 1 ? +W[parts[k + 1].w0].s : D;
            const a = Math.max(prevEnd + 0.05, p.s - PAD, 0), cap = capOf(k);
            let b = Math.min(nextStart - 0.05, p.e + PAD + (k === nB - 1 ? 0.35 : 0), D);
            if (b - a > cap) {
              // end on the last pause between words before the cap (never mid-word)
              let cut = -1;
              for (let i = p.w1; i > p.w0; i--) { const e = +W[i - 1].e; if (e - a <= cap && e - a >= cap * 0.5 && +W[i].s - e >= 0.18) { cut = e; break; } }
              b = cut > 0 ? cut + Math.min(PAD, 0.15) : a + cap;
            }
            bits.push({ m: m, a: a, b: Math.max(a + 0.6, b) });
          });
          capWords = W.length > 0;
        } else {
          for (let k = 0; k < nB; k++) {
            const m = media[k], D = +m.duration;
            const sp = talkSpan(await loudness(ed, m.id), pps, D);
            let a = 0, b = D;
            if (sp) {
              // the dead air goes, but never more than 40 % of the clip (a quiet bit is still a bit)
              a = clamp(sp.s - PAD, 0, D * 0.4);
              b = clamp(sp.e + PAD + (k === nB - 1 ? 0.35 : 0), Math.max(a + 0.8, D * 0.6), D);
            }
            const cap = capOf(k);
            if (b - a > cap) {
              const q = quietBefore(sp, pps, a + cap * 0.6, a + cap);
              b = q > 0 ? q : a + cap;
            }
            bits.push({ m: m, a: a, b: Math.max(Math.min(D, a + 0.8), b) });
          }
        }

        // 3) the timeline
        const clips = [], spans = [];
        let t = 0;
        bits.forEach((B, k) => {
          const len = Math.max(0.3, B.b - B.a);
          clips.push({ mediaId: B.m.id, in: B.a, out: B.a + len });
          spans.push({ k: k, s: t, e: t + len });
          t += len;
        });
        const LEN = t;

        // 4) the texts: the premise (held), one label per bit, the count badge
        const texts = [];
        const maxW = FW - 2 * 90;
        const premEnd = F.premFor === "first" ? Math.min(LEN, Math.max(spans[0].e, 2.5)) : LEN;
        if (F.prem === "box") {
          const W2 = wrapN(R.premise, F.premPx, maxW - 80, 30, 600, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: premEnd, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
            boxOpacity: 0.97, boxRadius: 0.22, y: (F.premY + ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH }));
        } else if (F.prem === "small") {
          const W2 = wrapN(R.premise, F.premPx, maxW - 120, 30, 600, 2);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: premEnd, size: U(W2.px), weight: 600, shOpacity: 0.75, shBlur: 0.35, y: F.premY / FH,
            animOut: premEnd < LEN - 0.05 ? "fade" : null, animOutLen: 0.25 }));
        } else {
          const W2 = wrapN(R.premise, F.premPx, maxW, 34, 600, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: premEnd, size: U(W2.px), weight: 600, strokeW: 0.06, shOpacity: 0.6, shBlur: 0.3,
            y: (F.premY + ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH, animOut: premEnd < LEN - 0.05 ? "fade" : null, animOutLen: 0.25 }));
        }
        spans.forEach((sp, k) => {
          const lab = R.labels[k], at = { start: sp.s, dur: Math.max(0.3, sp.e - sp.s - 0.02) };
          const pop = k ? { animIn: "pop", animInLen: 0.18 } : {};
          let labH = F.labPx * 1.2;
          if (F.label === "sticker") {
            const W2 = wrapN(lab, F.labPx, 520, 32, 700, 2), w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px, 700))) + W2.px * 1.2;
            texts.push(text(Object.assign({ text: W2.lines.join("\n"), size: U(W2.px), weight: 700, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
              boxOpacity: 1, boxRadius: 0.2, rotate: -6, x: (FW - 96 - w / 2) / FW, y: F.labY / FH }, at, pop)));
          } else if (F.label === "chin") {
            const W2 = wrapN(lab, F.labPx, 760, 36, 700, 2);
            texts.push(text(Object.assign({ text: W2.lines.join("\n"), size: U(W2.px), weight: 700, shadow: false, boxOn: true, boxColor: "#000000",
              boxOpacity: 0.5, boxRadius: 0.3, y: F.labY / FH }, at, k ? { animIn: "fade", animInLen: 0.12 } : {})));
          } else if (F.label === "serif") {
            const W2 = wrapN(lab, F.labPx, maxW, 64, 400, 2, SERIF);
            texts.push(text(Object.assign({ text: W2.lines.join("\n"), size: U(W2.px), weight: 400, font: SERIF, shOpacity: 0.7, shBlur: 0.4,
              y: (F.labY - ((W2.lines.length - 1) * W2.px * 1.1) / 2) / FH }, at, k ? { animIn: "fade", animInLen: 0.12 } : {})));
          } else if (F.label === "pill") {
            const W2 = wrapN(lab, F.labPx, maxW - 80, 36, 700, 2);
            texts.push(text(Object.assign({ text: W2.lines.join("\n"), size: U(W2.px), weight: 700, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
              boxOpacity: 1, boxRadius: 0.5, y: F.labY / FH }, at, pop)));
          } else {
            const W2 = wrapN(lab, F.labPx, maxW, 52, 700, 2);
            labH = W2.lines.length * W2.px * 1.2;
            texts.push(text(Object.assign({ text: W2.lines.join("\n"), size: U(W2.px), weight: 700, strokeW: 0.05, shOpacity: 0.7, shBlur: 0.35,
              y: F.labY / FH }, at, pop)));
          }
          if (F.count) {
            const n = String(nB - k), px = 76;
            texts.push(text(Object.assign({ text: n, size: U(px), weight: 700, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.5,
              y: (F.labY - labH / 2 - 92) / FH }, at, pop)));
          }
        });

        // 5) captions of what was said (only when the bits come from one video: its transcript is the one there is)
        const caps = single && capWords && F.cap ? { style: F.cap, y: F.capY || 0.8 } : null;
        const how = single ? "cut from one video at its pauses" : "one clip each";
        return {
          clips: clips,
          texts: texts,
          captions: caps,
          sfx: [],
          summary: nB + " customer types (" + how + "), premise \"" + R.premise + "\", labels " + R.labels.map((l) => "\"" + l + "\"").join(", ") +
            (caps ? ", captions of what you said" : "") + "."
        };
      }
    });
    return true;
  }

  // it can load before or after autotemplates.js
  if (!install()) {
    let tries = 0;
    const again = () => { if (!install() && ++tries < 40) setTimeout(again, 100); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", again, { once: true }); else setTimeout(again, 0);
  }
})();
