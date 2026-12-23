/* ═══════════════════════════════════════════════════════════
   next/at/m04.js: Product prank (auto template meme-product-prank)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "11. Real-looking product prank"). Folder: examples/wave3/M04-product-prank. Goal: show the skill (a copy so
   real it fools someone), with a friendly reaction as the payoff.

   The real ones (a cake maker at 6.2M, 19.3M and 34.3M views) are:
     - a premise line the creator typed ("Pranking my husband with a realistic ___ cake"), centred over the first,
       strange making shots
     - a few making shots, then the hand-over, with short typed asides in *stars* ("*buys me a gift on his birthday*")
     - the payoff: the moment they find out (the bite, the cut), held to the end
   What the creator gives: the making clips (videos or photos) and then the prank clip(s), in order, plus typed lines:
   the premise, and if they like up to 3 asides, one for each of their last clips. No AI is asked and nothing is sent
   anywhere, so it is free; nothing is listened to either (the asides are the creator's own words). Only what the
   creator typed goes on screen, plus, in two looks, a 3-2-1 countdown and a count of their own making clips.
   It is made for staged, friendly pranks on someone who is in on the filming: nothing in it shows harm or danger.
   Everything is plain editor clips and texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const MAX_CLIPS = 12, MAX_ASIDES = 3, MAX_PREMISE = 80, MAX_ASIDE = 60;
  function tidy(s, n) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—•]+|[\s,;:\-–—•]+$/g, "");
    if (s.length > n) { const c = s.slice(0, n + 1), sp = c.lastIndexOf(" "); s = (sp > n * 0.55 ? c.slice(0, sp) : s.slice(0, n)).replace(/[\s,;:\-–—]+$/, ""); }
    return s.trim();
  }
  // the typed lines: the first is the premise, then up to 3 asides (empty lines dropped)
  function readLines(lines) {
    const L = (Array.isArray(lines) ? lines : []).map((x, i) => tidy(x, i ? MAX_ASIDE : MAX_PREMISE)).filter(Boolean);
    return { premise: L[0] || "", asides: L.slice(1, 1 + MAX_ASIDES), extra: Math.max(0, L.length - 1 - MAX_ASIDES) };
  }
  /* The loudest second of a clip (its laugh or gasp), from its loudness (pps values a second, 0 to 1): seconds, or -1
     when the sound is flat or can't be read. */
  function loudest(p, pps, dur) {
    if (!p || !p.length || !(dur > 0)) return -1;
    const n = Math.min(p.length, Math.ceil(dur * pps));
    if (n < pps) return -1;
    const v = Array.prototype.slice.call(p, 0, n).map((x) => +x || 0);
    const srt = v.slice().sort((a, b) => a - b);
    if (!(srt[Math.floor(n * 0.95)] - srt[Math.floor(n * 0.2)] > 0.06)) return -1;
    let best = -1, bi = -1, sum = 0;
    for (let i = 0; i < n; i++) { sum += v[i]; if (i >= pps) sum -= v[i - pps]; if (i >= pps - 1 && sum > best) { best = sum; bi = i; } }
    return bi < 0 ? -1 : (bi + 1 - pps / 2) / pps;
  }

  const API = { readLines: readLines, loudest: loudest };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", INK = "#141418";
    const MSG_NONE = "Add your clips first: your making clips, then the prank clip last.";
    const MSG_TWO = "This template needs at least two clips: how you made it, then the prank. Add your making clips first and the prank clip last, then try again.";
    const MSG_MANY = (n) => "This template takes up to " + MAX_CLIPS + " clips. You added " + n + ". Keep your best making shots and the prank, then try again.";
    const MSG_PREMISE = "Type your premise on the first line (like \"Pranking my sister with a realistic candle cake\"), then try again.";
    const MSG_ASIDES = (a, c) => "You typed " + a + " aside" + (a === 1 ? "" : "s") + " for " + c + " clip" + (c === 1 ? "" : "s") + ". Each aside goes on one of your last clips, and at least one making clip has to come first. Add clips or type fewer asides, then try again.";
    const MSG_PRANK = "Your last clip is the prank itself: it has to be a video (with its sound). Put the prank video last, then try again.";
    const MSG_SHORT = "Your prank clip is under 2 seconds. Use the full moment they find out (most are 5 to 30 seconds), then try again.";
    const MSG_TINY = "One of your making clips is under half a second. Use clips of at least a second, then try again.";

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

    /* The looks. Each copies one real prank video (ref), or is made plain. Places are pixels on 1080 x 1920.
       prem:   how the premise sits: centre (white, centred over the making) / box (black words in a white box) /
               top (bold italic at the top) / small (a quiet line at the top); premY, premPx; premAll: held over the prank too
       aside:  how the asides sit: italic (white italic words) / box (white box) / small (quiet, low); asideY
       open:   the loudest moment of the prank first (1.5 s), under the premise, then the making
       make:   [most seconds a making clip plays, most seconds of making in all, speed]
       prankMax: most seconds of each prank clip (the loudest moment kept); count: a "1/3" count of the making clips
       countdown: a 3-2-1 in a ring before the prank; end: cut (on the last frame) / freeze (the last frame held, pushing in)
       proof:  the last making clip (the cut that proves it) moved to the very end */
    const FORMATS = [
      { id: "premise-over-make", name: "Premise over make", ref: "https://www.tiktok.com/@cakesbymarian/video/7623478222126173453",
        prem: "centre", premY: 920, premPx: 54, aside: "italic", asideY: 1180, make: [2.4, 10, 1], prankMax: 24, end: "cut" },
      { id: "reaction-first", name: "Reaction first", ref: "https://www.tiktok.com/@cakesbymarian/video/7623478222126173453",
        prem: "centre", premY: 920, premPx: 54, aside: "italic", asideY: 1180, open: true, make: [2.2, 9, 1], prankMax: 24, end: "cut" },
      { id: "countdown", name: "Countdown", ref: "https://www.tiktok.com/@celine_cakedesign45/video/7622394445945687318",
        prem: "box", premY: 580, premPx: 56, aside: "box", asideY: 580, make: [2.4, 10, 1], prankMax: 24, countdown: true, end: "cut" },
      { id: "boxed", name: "Boxed lines", ref: "https://www.tiktok.com/@celine_cakedesign45/video/7622394445945687318",
        prem: "box", premY: 580, premPx: 56, aside: "box", asideY: 580, make: [2.4, 10, 1], prankMax: 24, end: "cut" },
      { id: "freeze-face", name: "Freeze on the face", ref: "https://www.tiktok.com/@cakesbymarian/video/7623478222126173453",
        prem: "centre", premY: 920, premPx: 54, aside: "italic", asideY: 1180, make: [2.4, 10, 1], prankMax: 24, end: "freeze" },
      { id: "fast-make", name: "Making sped up", ref: "https://www.tiktok.com/@cakesbymarian/video/7623478222126173453",
        prem: "centre", premY: 920, premPx: 54, aside: "italic", asideY: 1180, make: [2, 9, 3], count: true, prankMax: 24, end: "cut" },
      { id: "proof-last", name: "Proof at the end", ref: "https://www.tiktok.com/@celine_cakedesign45/video/7622394445945687318",
        prem: "top", premY: 480, premPx: 50, aside: "italic", asideY: 1180, make: [2.4, 9, 1], prankMax: 20, proof: true, end: "cut" },
      { id: "question-top", name: "Line on top", ref: "https://www.tiktok.com/@cakesbymarian/video/7689132139870211342",
        prem: "top", premY: 480, premPx: 50, premAll: true, aside: "italic", asideY: 1180, make: [1.6, 6, 1], prankMax: 12, end: "cut" },
      { id: "short-make", name: "Short make", ref: "https://www.tiktok.com/@cakesbymarian/video/7689132139870211342",
        prem: "centre", premY: 920, premPx: 54, aside: "italic", asideY: 1180, make: [1.1, 4.5, 1], prankMax: 30, end: "freeze" },
      { id: "quiet", name: "Small and quiet", ref: "made",
        prem: "small", premY: 300, premPx: 38, premAll: true, aside: "small", asideY: 1400, make: [2.4, 10, 1], prankMax: 24, end: "cut" }
    ];
    const KEYS = ["prem", "premY", "premPx", "premAll", "aside", "asideY", "open", "make", "prankMax", "count", "countdown", "end", "proof"];

    T.add({
      id: "meme-product-prank", name: "Product prank", lane: "meme", look: "plain",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Show how you made a realistic copy of something, then the moment someone finds out. Your premise sits over the making, your asides over the prank, and it ends on their reaction.",
      steps: ["Film a few making shots, then the prank: the hand-over and the moment they find out", "Type your premise. If you like, add up to 3 short asides, one for each of your last clips", "Ethlenos trims the making, keeps the reaction and puts your words on. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your making clips first, then the prank clip last (2 to " + MAX_CLIPS + " in all)", check: (m) => m.length >= 2 && m.length <= MAX_CLIPS },
        { id: "last", say: "The prank is a video, with its sound", check: (m) => m.length > 0 && m[m.length - 1].type === "video" },
        { id: "kind", say: "Keep it friendly: prank someone who is in on the filming and happy for it to be posted. Nothing unsafe, nothing that embarrasses them", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your premise, then your asides (optional)", what: "premise and asides", placeholder: "Pranking my sister with a realistic candle cake\n*gives it to her on her birthday*\n*she goes to smell it*",
        min: 1, max: 1 + MAX_ASIDES, maxLen: MAX_PREMISE, open: true,
        note: "First line: your premise, shown over the making. Each line after it (up to 3) is an aside for one of your last clips, in order. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/m04.mp4?v=w3",
      poster: "next/at/m04.jpg?v=w3",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const base = Object.assign({}, FORMATS[0]);
        if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
        const F = Object.assign(base, opt.format || {});
        const pps = (ed && +ed.peaksPerSec) || 50;
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "video" || m.type === "image"));
        if (!all.length) throw new Error(MSG_NONE);
        if (all.length < 2) throw new Error(MSG_TWO);
        if (all.length > MAX_CLIPS) throw new Error(MSG_MANY(all.length));

        // 1) the typed lines, and which clips are the making and which the prank (the last one, or one per aside)
        const R = readLines(opt.labels);
        if (!R.premise) throw new Error(MSG_PREMISE);
        const nP = Math.max(1, R.asides.length);
        if (all.length - nP < 1) throw new Error(MSG_ASIDES(R.asides.length, all.length));
        const make = all.slice(0, all.length - nP), prank = all.slice(all.length - nP);
        const last = prank[prank.length - 1];
        if (last.type !== "video") throw new Error(MSG_PRANK);
        if (!(+last.duration >= 2)) throw new Error(MSG_SHORT);
        if (make.some((m) => m.type === "video" && !(+m.duration >= 0.5))) throw new Error(MSG_TINY);

        // 2) the prank pieces: each clip whole, or the stretch round its loudest moment when it is long
        const prankMax = Math.max(4, +F.prankMax || 24);
        const P = [];
        for (const m of prank) {
          const D = +m.duration || 0;
          if (m.type !== "video") { P.push({ m: m, dur: 2.5, peak: -1 }); continue; }
          if (!(D >= 0.8)) continue;
          const pk = loudest(await loudness(ed, m.id), pps, D);
          let a = 0, b = D;
          if (D > prankMax) {
            b = pk >= 0 ? Math.min(D, Math.max(prankMax, pk + 2.5)) : D;
            a = Math.max(0, b - prankMax);
          }
          P.push({ m: m, a: a, b: b, peak: pk });
        }
        if (!P.length) throw new Error(MSG_SHORT);

        // 3) the making pieces: a few seconds of each (the middle of the clip), sped up in one look
        const mk = Array.isArray(F.make) && F.make.length === 3 ? F.make.map((x) => +x || 0) : [2.4, 10, 1];
        const speed = clamp(mk[2] || 1, 1, 4);
        const each = Math.max(0.8, Math.min(mk[0] || 2.4, (mk[1] || 10) / make.length));
        const M = make.map((m) => {
          if (m.type === "image") return { m: m, dur: Math.min(each, 1.6) };
          const D = +m.duration || 0, src = Math.min(D, each * speed), a = Math.max(0, (D - src) * 0.35);
          return { m: m, a: a, b: a + src, speed: speed };
        });
        // the proof look: the last making clip (the cut that shows it was a copy) goes to the very end
        let proof = null;
        if (F.proof && M.length >= 2) proof = M.pop();

        // 4) the timeline
        const clips = [], seg = [];
        let t = 0;
        const put = (x, kind, extra) => {
          let c, len;
          if (x.m.type === "image") { len = x.dur; c = { mediaId: x.m.id, dur: len, zoom: 1, kf: { zoom: [[0, 1, "linear"], [len, 1.05, "linear"]] } }; }
          else {
            const sp = x.speed && x.speed > 1.01 ? x.speed : 1;
            len = (x.b - x.a) / sp;
            c = Object.assign({ mediaId: x.m.id, in: x.a, out: x.b }, sp > 1 ? { speed: sp, muted: true, volume: 0 } : {});
          }
          clips.push(Object.assign(c, extra || {}));
          seg.push({ kind: kind, s: t, e: t + len, x: x });
          t += len;
        };
        // reaction first: 1.5 s round the loudest moment of the last prank clip, under the premise
        if (F.open) {
          const L = P[P.length - 1], D = +L.m.duration || 0;
          const pk = L.peak >= 0 ? L.peak : D * 0.7;
          let a = clamp(pk - 0.6, 0, Math.max(0, D - 1.5));
          // (the same clip plays again later: a first use ending just short of the file's end stops the app's fast
          // export, B15 in audit/app-hunt/BUGS.md, so a piece that nearly reaches the end runs to the very end)
          if (D - (a + 1.5) < 0.6) a = Math.max(0, D - 1.5);
          put({ m: L.m, a: a, b: Math.min(D, a + 1.5) }, "open");
        }
        M.forEach((x) => put(x, "make"));
        const prankAt = t;
        P.forEach((x) => put(x, "prank"));
        if (proof) put(proof, "proof");
        let hold = null;
        if (F.end === "freeze") {
          const lastSeg = seg[seg.length - 1], x = lastSeg.x;
          if (x.m.type === "video") {
            const piece = Math.min(0.15, x.b - x.a), d = 1.4;
            if (piece > 0.04) {
              // the held frame carries on from the clip before it (no jump back in the same file: B15)
              const prev = clips[clips.length - 1], sp0 = +prev.speed || 1;
              if (x.b - x.a > piece + 0.4) { prev.out = +(x.b - piece).toFixed(4); t -= piece / sp0; lastSeg.e -= piece / sp0; }
              clips.push({ mediaId: x.m.id, in: x.b - piece, out: x.b, speed: +(piece / d).toFixed(4), muted: true, volume: 0, zoom: 1, kf: { zoom: [[0, 1, "linear"], [d, 1.1, "smooth"]] } });
              hold = { s: t, e: t + d };
              t += d;
            }
          }
        }
        const LEN = t;

        // 5) the texts: the premise, an aside on each prank clip, the countdown, the count of making clips
        const texts = [];
        const maxW = FW - 2 * 90;
        const premEnd = F.premAll ? LEN : Math.max(Math.min(LEN, 2.2), prankAt);
        if (F.prem === "box") {
          const W2 = wrapN(R.premise, F.premPx || 56, 860, 32, 600, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: premEnd, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
            boxOpacity: 1, boxRadius: 0.24, y: F.premY / FH }));
        } else if (F.prem === "top") {
          const W2 = wrapN(R.premise, F.premPx || 50, maxW - 40, 32, 700, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: premEnd, size: U(W2.px), weight: 700, italic: true, shOpacity: 0.6, shBlur: 0.3,
            y: (F.premY + ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH }));
        } else if (F.prem === "small") {
          const W2 = wrapN(R.premise, F.premPx || 38, 700, 28, 600, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: premEnd, size: U(W2.px), weight: 600, shOpacity: 0.75, shBlur: 0.35,
            y: (F.premY + ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH }));
        } else {
          const W2 = wrapN(R.premise, F.premPx || 54, maxW - 60, 34, 700, 3);
          texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: premEnd, size: U(W2.px), weight: 700, strokeW: 0.04, shOpacity: 0.8, shBlur: 0.35, y: F.premY / FH,
            animOut: premEnd < LEN - 0.05 ? "fade" : null, animOutLen: 0.2 }));
        }
        const prankSegs = seg.filter((s) => s.kind === "prank");
        R.asides.forEach((a, k) => {
          const S = prankSegs[k];
          if (!S) return;
          const isLast = k === prankSegs.length - 1;
          const st = S.s + Math.min(0.3, (S.e - S.s) * 0.1);
          const en = isLast && hold ? hold.e : Math.min(S.e, st + Math.max(2.5, Math.min(4.5, S.e - st)));
          const at = { start: st, dur: Math.max(0.5, en - st - 0.02), animIn: "fade", animInLen: 0.15 };
          if (F.aside === "box") {
            const W2 = wrapN(a, 50, 840, 32, 600, 3);
            texts.push(text(Object.assign({ text: W2.lines.join("\n"), size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
              boxOpacity: 1, boxRadius: 0.24, y: F.asideY / FH }, at)));
          } else if (F.aside === "small") {
            const W2 = wrapN(a, 42, 780, 30, 600, 3);
            texts.push(text(Object.assign({ text: W2.lines.join("\n"), size: U(W2.px), weight: 600, italic: true, shOpacity: 0.75, shBlur: 0.35, y: F.asideY / FH }, at)));
          } else {
            const W2 = wrapN(a, 52, 860, 34, 600, 3);
            texts.push(text(Object.assign({ text: W2.lines.join("\n"), size: U(W2.px), weight: 600, italic: true, shOpacity: 0.7, shBlur: 0.3, y: F.asideY / FH }, at)));
          }
        });
        // 0.187.0 (fuzz): a very short making clip left the premise up over the first aside (same place in the box looks).
        // One line at a time: the premise gives way when the first aside comes in, and an aside never starts under it.
        if (!F.premAll && R.asides.length && texts.length > 1) {
          const P = texts[0], A = texts[1], pe = P.start + P.dur;
          if (pe > A.start) {
            P.dur = Math.max(0.6, A.start - P.start - 0.05);
            const ns = P.start + P.dur + 0.05;
            if (ns > A.start) { const ae = A.start + A.dur; A.start = ns; A.dur = Math.max(0.5, ae - ns); }
            P.animOut = "fade"; P.animOutLen = 0.15;
          }
        }
        if (F.countdown && prankAt > 0.9) {
          // 3, 2, 1 in a soft ring over the last seconds before the prank (as many as fit)
          const n = Math.min(3, Math.floor(prankAt));
          for (let k = n; k >= 1; k--) {
            const s = prankAt - k;
            texts.push(text({ text: "\u2009" + k + "\u2009", start: s, dur: 0.96, size: U(170), weight: 600, color: "#ffffff", shadow: false, boxOn: true, boxColor: "#ffffff",
              boxOpacity: 0.3, boxRadius: 0.5, y: 340 / FH, animIn: "pop", animInLen: 0.15 }));
          }
        }
        if (F.count && make.length > 1) {
          seg.filter((s) => s.kind === "make").forEach((S, k, arr) => {
            const s = (k + 1) + "/" + arr.length, px = 44, w = widthOf(s, px, 700);
            texts.push(text({ text: s, start: S.s, dur: Math.max(0.3, S.e - S.s - 0.02), size: U(px), weight: 700, shOpacity: 0.7, x: (FW - 80 - w / 2) / FW, y: 200 / FH }));
          });
        }

        return {
          clips: clips,
          texts: texts,
          captions: null,
          sfx: [],
          summary: make.length + " making clip" + (make.length === 1 ? "" : "s") + (speed > 1 ? " sped up " + speed + "x" : "") + ", then the prank" +
            (prank.length > 1 ? " (" + prank.length + " clips)" : "") + ", premise \"" + R.premise + "\"" +
            (R.asides.length ? ", " + R.asides.length + " aside" + (R.asides.length === 1 ? "" : "s") : "") +
            (R.extra ? " (" + R.extra + " more typed line" + (R.extra === 1 ? "" : "s") + " left out: up to " + MAX_ASIDES + " asides)" : "") +
            (F.open ? ", opening on their reaction" : "") + (proof ? ", the cut at the very end" : "") + (hold ? ", ending held on their face" : "") + "."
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
