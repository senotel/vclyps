/* ═══════════════════════════════════════════════════════════
   next/at/v04.js: POV: you ordered from us (auto template work-pov-order)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "5. POV: you ordered from us"). Folder: examples/wave3/V04-pov-you-ordered. Goal: convert (the viewer feels what
   it is like to get a parcel from this shop: the box, the card, each layer, then the thing itself in use).

   The real ones are silent, filmed through the customer's eyes, with a song: the closed box at 0 s, the lid, the
   thank-you card, the tissue, the inner box, and the item on the hand, worn or in use, held at the end. The layers
   work like a countdown, so people stay to see what is inside. One typed "pov" line is all the text.
     - the clips, in the order added, are the layers: the first is the closed box, the last the item in use
       (one clip filmed start to finish also works: it is cut into layers along its length)
     - the box opens from the start of its clip; each layer shows its middle-to-late moment (where the reveal is);
       the last clip ends on its own last seconds, held. Every clip plays at real speed
     - text: only the creator's typed lines: line 1 the POV line, line 2 (optional) the shop's name for the end
     - a song from the free library under it (the real ones have one), except the look that keeps the unwrapping sound
   Not "Pack an order with me" (b01.js): that one is the SENDER talking while they pack one order, with item tags from
   what they say. This one is the RECEIVER opening it, silent, several short clips, one typed line.
   Speech is never transcribed (a music-only clip's "words" are song lyrics) and no AI is asked, so it is free.
   Everything is plain editor clips and texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", SERIF = "Cormorant Garamond", INK = "#141418";
    const MAX_CLIPS = 10, MAX_L1 = 90, MAX_L2 = 30, MAX_LEN = 18;
    const MSG_NONE = "Add your clips first: the closed box, each layer as you open it, then the item in use.";
    const MSG_PHOTOS = "This template opens your parcel layer by layer, so it needs at least one video of the unboxing. Add your clips (photos can go between them), then try again.";
    const MSG_SHORT = "Your clips are too short to show the unboxing. Film a few seconds of each layer, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) {
        // too long for the layout: cut at a word, never mid-word, and marked as cut (…) so it never reads as a different line
        s = s.slice(0, n + 1); const sp = s.lastIndexOf(" "); s = sp > 0 ? s.slice(0, sp) : s.slice(0, n);
        s = s.replace(/\s+(?:a|an|the|to|of|and|or|but|so|in|on|at|for|with|is|it|if)$/i, "").replace(/[\s,;:.\-–—]+$/, "") + "…";
      }
      return s.trim();
    }
    // wrapped into at most maxLines balanced lines no wider than maxW, shrinking to min; never drops a word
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
        shOpacity: 0.5, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
    }

    /* The looks. Each copies one real POV-unboxing video (ref), or is made plain.
       box: seconds of the closed box; l0 / l1: the first and the last layer's seconds (in between they speed up or slow
       down evenly); end: the item held at the end; only3: just the box, the middle layer and the item
       lead: seconds of the item shown first; mix: a soft cross-fade between layers; push: a slow push-in on each
       grid: the end is the four last layers side by side; sound: keep the unwrapping sound (no song)
       text: where the POV line goes (top / block / serif / mid / low / centre / pill / typed); l1For: its seconds ("all")
       l2: where the shop's name goes (low / serif / centre) */
    const FORMATS = [
      { id: "layers", name: "Layer by layer", ref: "https://www.tiktok.com/@kozopk.com/video/7579216964560735495",
        box: 1.3, l0: 2.0, l1: 0.8, end: 2.6, text: "top", l1For: 3, l2: "low", music: "soft pop" },
      { id: "pov-all", name: "POV all through", ref: "https://www.tiktok.com/@shopdixi/video/7388845787213614369",
        box: 2.0, l0: 2.0, l1: 2.0, end: 2.8, text: "block", l1For: "all", l2: "low", music: "dreamy acoustic" },
      { id: "serif", name: "Serif note", ref: "https://www.tiktok.com/@shopgirlscrew/video/7359004106851224878",
        box: 1.6, l0: 1.6, l1: 1.4, end: 2.6, text: "serif", l1For: 4, l2: "serif", music: "acoustic" },
      { id: "result-first", name: "Item first", ref: "https://www.tiktok.com/@kozopk.com/video/7609627975620758804",
        box: 1.4, l0: 1.2, l1: 0.9, end: 2.4, lead: 1.0, text: "mid", l1For: 2.6, l2: "low", music: "soft pop" },
      { id: "unwrap", name: "Unwrap sound", ref: "https://www.tiktok.com/@kozopk.com/video/7579216964560735495",
        box: 2.2, l0: 2.6, l1: 2.6, end: 2.8, sound: true, text: "low", l1For: 3, l2: "low", music: "" },
      { id: "soft", name: "Soft and slow", ref: "https://www.tiktok.com/@shopdixi/video/7388845787213614369",
        box: 2.4, l0: 2.4, l1: 2.4, end: 3.0, mix: true, push: true, text: "centre", l1For: 3, l2: "centre", music: "dreamy piano" },
      { id: "quick", name: "Quick cuts", ref: "made",
        box: 1.0, l0: 0.9, l1: 0.6, end: 2.0, text: "pill", l1For: 2.6, l2: "low", music: "upbeat pop" },
      { id: "typed", name: "Typed out", ref: "made",
        box: 1.6, l0: 1.4, l1: 1.4, end: 2.6, text: "typed", l1For: "all", l2: "low", music: "soft pop" },
      { id: "three", name: "Box to hand", ref: "made",
        box: 1.6, l0: 1.8, l1: 1.8, end: 2.8, only3: true, text: "top", l1For: 2.6, l2: "low", music: "soft pop" },
      { id: "shop-end", name: "Shop at the end", ref: "made",
        box: 1.3, l0: 1.6, l1: 1.0, end: 3.2, text: "top", l1For: 2.6, l2: "centre", music: "soft pop" },
      { id: "grid", name: "All of it", ref: "made",
        box: 1.3, l0: 1.6, l1: 1.0, end: 1.8, grid: true, text: "top", l1For: 2.6, l2: "low", music: "soft pop" }
    ];

    T.add({
      id: "work-pov-order", name: "POV: you ordered from us", lane: "work", look: "rank",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Your customer's view of your parcel: the closed box, each layer as it opens, then your item in use. One line you type (\"pov: you ordered from a tiny candle shop\"). No talking needed.",
      steps: ["Film opening one of your parcels as a customer would: the closed box, the card, each layer, the item in use", "Type your POV line, and your shop's name if you like", "Ethlenos cuts the layers into a countdown, with a song in most looks. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in order: the closed box, each layer as you open it, the item worn or in use (one clip filmed start to finish works too)", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 1 },
        { id: "video", say: "At least one video of the unboxing", check: (m) => m.some((x) => x.type === "video") },
        { id: "pov", say: "Film through the customer's eyes: your hands, close, no talking. End the last clip on the item in use", tip: true },
        { id: "max", say: "Up to 10 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your POV line", what: "POV line", placeholder: "pov: you ordered from a tiny jewellery shop\nYour shop's name", min: 1, max: 2, maxLen: MAX_L1, open: true,
        note: "Line 1 is your POV line, shown at the start. Line 2 is optional: your shop's name for the end. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/v04.mp4?v=w3",
      poster: "next/at/v04.jpg?v=w3",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS); }
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x, i) => tidy(x, i ? MAX_L2 : MAX_L1)) : [];
        const L1 = typed[0] || "", L2 = typed[1] || "";
        const isImg = (m) => m.type === "image";

        // ── 1) the layers: { m, a, b } = the stretch of a clip each one may use ──
        let layers;
        const single = media.length === 1;
        if (single) {
          // one clip, start to finish: cut along its length (the box at its start, the item at its end)
          const m = media[0], D = +m.duration;
          const k = clamp(Math.round(D / 2.5), 3, 6);
          layers = [];
          for (let i = 0; i < k; i++) layers.push({ m: m, a: (D * i) / k, b: (D * (i + 1)) / k });
        } else layers = media.map((m) => ({ m: m, a: 0, b: isImg(m) ? Infinity : +m.duration }));
        if (F.only3 && layers.length > 3) layers = [layers[0], layers[Math.floor((layers.length - 1) / 2)], layers[layers.length - 1]];
        const nL = layers.length;

        // each layer's seconds: the box, then the layers speeding up (or slowing) evenly, then the item held
        const mids = Math.max(0, nL - 2);
        const want = layers.map((x, i) => {
          if (i === 0) return nL === 1 ? F.end + F.box : F.box;
          if (i === nL - 1) return F.end;
          return mids <= 1 ? F.l0 : F.l0 + ((F.l1 - F.l0) * (i - 1)) / (mids - 1);
        });
        // keep it short: the middle layers give way first (never below 0.5 s)
        let sum = want.reduce((s, x) => s + x, 0);
        if (sum > MAX_LEN && mids) {
          const fixed = want[0] + want[nL - 1], k = Math.max(0.3, (MAX_LEN - fixed) / Math.max(0.1, sum - fixed));
          for (let i = 1; i < nL - 1; i++) want[i] = Math.max(0.5, want[i] * k);
        }
        // a piece of each layer: the box from its start, the item to its end, the others where the reveal is (middle-late)
        const pieces = layers.map((L, i) => {
          if (isImg(L.m)) return { m: L.m, dur: want[i], len: want[i], i: i };
          // re-audit 2026-12-22: in the looks that read a clip again later (the item first, the grid end), no read may stop just
          // short of the clip's end (the fast export aborts then, app-hunt B15): those keep 0.65 s clear of it
          const tail = (F.lead || F.grid) && +L.m.duration > 2.5 ? 0.65 : i === nL - 1 ? 0.05 : 0;
          const a = Math.max(L.a, i === 0 ? Math.min(0.1, (L.b - L.a) * 0.05) : L.a), b = Math.min(L.b, +L.m.duration - tail);
          const avail = b - a; if (avail < 0.2) return null;
          const len = Math.min(want[i], avail);
          let s;
          if (i === 0) s = a;
          else if (i === nL - 1) s = b - len;
          else s = a + (avail - len) * 0.65;
          return { m: L.m, in: s, out: s + len, len: len, i: i };
        }).filter(Boolean);
        if (!pieces.length || pieces.reduce((s, p) => s + p.len, 0) < 2) throw new Error(MSG_SHORT);
        // re-audit 2026-12-22: the same B15 rule for short clips: a read ending within 0.6 s of its clip's end runs to the end
        if (F.lead || F.grid) pieces.forEach((p) => { if (isImg(p.m)) return; const gap = +p.m.duration - p.out; if (gap > 0.001 && gap < 0.6) { p.len += gap; p.out = +p.m.duration; } });
        const boxP = pieces[0].i === 0 ? pieces[0] : null;
        const lastP = pieces[pieces.length - 1].i === nL - 1 ? pieces[pieces.length - 1] : null;

        // ── 2) the timeline ──
        const seq = [];
        let leadP = null;
        if (F.lead && lastP && pieces.length > 1) {
          // the item first, for a moment (its last second), then back to the closed box
          const p = lastP, L = Math.min(F.lead, p.len);
          leadP = isImg(p.m) ? { m: p.m, dur: L, len: L, lead: true } : { m: p.m, in: p.out - L, out: p.out, len: L, lead: true };
          seq.push(leadP);
        }
        pieces.forEach((p) => seq.push(p));
        const clips = [];
        let t = 0;
        seq.forEach((p, k) => {
          p.s = t;
          const c = isImg(p.m) ? { mediaId: p.m.id, dur: +p.len.toFixed(3) } : { mediaId: p.m.id, in: +p.in.toFixed(3), out: +p.out.toFixed(3), speed: 1,
            muted: !F.sound, volume: F.sound ? 1 : 0 };
          // a photo moves a little (a still frame among moving layers reads as a freeze); the soft look pushes in on all
          if (F.push || isImg(p.m)) c.kf = { zoom: [[0, 1, "linear"], [+p.len.toFixed(3), F.push ? 1.06 : 1.04, "linear"]] };
          if (F.mix && k > 0 && !p.lead) { c.tIn = "mix"; c.tDur = 0.5; }
          clips.push(c);
          t += p.len; p.e = t;
        });
        let len = t;

        // ── 3) the grid end: the last four layers side by side, held ──
        const broll = [];
        let gridS = null;
        if (F.grid && pieces.length >= 4 && lastP && new Set(pieces.slice(-4).map((p) => p.m.id)).size === 4) {   // four different clips (one clip four times is not "all of it")
          const four = pieces.slice(-4), lp = lastP;
          // never longer than the shortest clip in it (a short clip would run out mid-grid)
          let Z = 2.2;
          four.concat([lp]).forEach((p) => { if (!isImg(p.m)) Z = Math.min(Z, +p.m.duration); });
          const inOf = (p) => +clamp(p.out - Z, 0, +p.m.duration - Z).toFixed(3);
          if (Z >= 1) {
            Z = +Z.toFixed(3);
            clips.push(isImg(lp.m) ? { mediaId: lp.m.id, dur: Z } : { mediaId: lp.m.id, in: inOf(lp), out: +(inOf(lp) + Z).toFixed(3), speed: 1, muted: true, volume: 0 });
            gridS = len; len += Z;
            four.forEach((p, k) => broll.push(Object.assign({ mediaId: p.m.id, start: +gridS.toFixed(3), dur: Z, x: k % 2 ? 0.75 : 0.25, y: k < 2 ? 0.25 : 0.75, scale: 0.5,
              cell: { w: 0.5, h: 0.5 }, shape: "square", name: "layer " + (k + 1) }, isImg(p.m) ? {} : { in: inOf(p) })));
          }
        }

        // ── 4) the typed lines ──
        const texts = [];
        const t0 = leadP ? leadP.e : 0;   // the POV line starts on the closed box
        const forL1 = F.l1For === "all" ? len - t0 : Math.min(len - t0, F.l1For);
        const out = (s, d) => (s + d < len - 0.05 ? { animOut: "fade", animOutLen: 0.3 } : {});
        let l1End = 0;
        if (L1) {
          const st = F.text;
          let o = null;
          if (st === "top") {
            const W = wrapN(L1, 54, 820, 38, 700, 3, FONT);
            o = { text: W.lines.join("\n"), size: U(W.px), weight: 700, lineH: 1.15, y: (300 + (W.lines.length - 1) * W.px * 0.58) / FH };
          } else if (st === "block" || st === "typed") {
            const W = wrapN(L1, 40, st === "block" ? 640 : 760, 30, 500, 6, FONT);
            o = { text: W.lines.join("\n"), size: U(W.px), weight: st === "block" ? 500 : 600, lineH: 1.18, y: (250 + (W.lines.length - 1) * W.px * 0.59) / FH, shOpacity: 0.6 };
            if (st === "typed") Object.assign(o, { animIn: "type", animInLen: clamp(L1.length * 0.04, 0.6, 2) });
          } else if (st === "serif") {
            const W = wrapN(L1, 54, 820, 38, 600, 3, SERIF);
            o = { text: W.lines.join("\n"), size: U(W.px), font: SERIF, weight: 600, lineH: 1.12, y: (260 + (W.lines.length - 1) * W.px * 0.56) / FH, shOpacity: 0.6 };
          } else if (st === "mid") {
            const W = wrapN(L1, 54, 800, 38, 700, 3, FONT);
            o = { text: W.lines.join("\n"), size: U(W.px), weight: 700, lineH: 1.12, y: (820 + (W.lines.length - 1) * W.px * 0.56) / FH, shOpacity: 0.6 };
          } else if (st === "low") {
            const W = wrapN(L1, 46, 820, 34, 500, 3, FONT);
            o = { text: W.lines.join("\n"), size: U(W.px), weight: 500, lineH: 1.15, y: (1340 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.6 };
          } else if (st === "centre") {
            const W = wrapN(L1, 56, 800, 40, 600, 3, FONT);
            o = { text: W.lines.join("\n"), size: U(W.px), weight: 600, lineH: 1.12, y: 960 / FH, shOpacity: 0.55, animIn: "fade", animInLen: 0.4 };
          } else if (st === "pill") {
            const W = wrapN(L1, 50, 820, 34, 600, 3, FONT);
            o = { text: W.lines.join("\n"), size: U(W.px), weight: 600, lineH: 1.15, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: W.lines.length > 1 ? 0.3 : 0.5,
              y: (300 + (W.lines.length - 1) * W.px * 0.58) / FH };
          }
          if (o) {
            texts.push(text(Object.assign({ start: t0, dur: forL1 }, out(t0, forL1), o)));
            l1End = t0 + forL1;
          }
        }
        if (L2) {
          // the shop's name on the item at the end (after the POV line has gone, when they share a place)
          // (the grid look: on the item just before the grid, never across the grid's seams)
          const endP = lastP || seq[seq.length - 1];
          let s0 = Math.max(endP.s + 0.3, F.l2 === "serif" && F.text === "serif" ? l1End + 0.2 : 0);
          if (F.l2 === "low" && F.text === "low") s0 = Math.max(s0, l1End + 0.2);
          if (F.l2 === "centre" && F.text === "centre") s0 = Math.max(s0, l1End + 0.2);
          if (endP.e != null && s0 > endP.e - 0.6) s0 = Math.max(endP.s, endP.e - 0.6);
          // sharing a place with the POV line: never on top of it (on a very short edit it is left out)
          const shared = F.l2 === F.text;
          if (shared && L1) s0 = Math.max(s0, l1End + 0.2);
          const until = gridS != null ? gridS : len;
          if (s0 < until - 0.4) {
            const d = until - s0;
            if (F.l2 === "serif") {
              const W = wrapN(L2, 52, 700, 36, 600, 2, SERIF);
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), font: SERIF, weight: 600, lineH: 1.1, y: (260 + (W.lines.length - 1) * W.px * 0.55) / FH, shOpacity: 0.7, strokeW: 0.05, animIn: "fade", animInLen: 0.35 }));
            } else if (F.l2 === "centre") {
              const W = wrapN(L2, 60, 760, 40, 700, 2, FONT);
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 700, lineH: 1.1, y: 960 / FH, shOpacity: 0.75, shBlur: 0.4, animIn: "fade", animInLen: 0.4 }));
            } else {
              const W = wrapN(L2, 48, 760, 34, 600, 1, FONT);
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 600, y: 1420 / FH, shOpacity: 0.75, shBlur: 0.4, strokeW: 0.05, animIn: "fade", animInLen: 0.3,
                animOut: gridS != null ? "fade" : null, animOutLen: 0.25 }));
            }
          }
        }

        return {
          clips: clips,
          texts: texts,
          overlays: [],
          broll: broll.length ? broll : undefined,
          sfx: [],
          // a song under it (the real ones have one), only if the creator chose none; the unwrap look keeps the clips' own sound
          music: F.music ? { query: F.music, gain: 0.55 } : undefined,
          summary: "POV unboxing (" + F.name + "): " + (single ? "one clip cut into " + nL + " layers" : media.length + " clips" + (F.only3 && media.length > 3 ? ", 3 used (box, middle, item)" : "")) +
            ", " + len.toFixed(1) + " s" + (leadP ? ", the item shown first" : "") + (gridS != null ? ", ends on the last four layers together" : "") +
            (F.sound ? ", the unwrapping sound kept" : "") +
            (L1 ? "; your line \"" + L1 + "\"" : "; no POV line typed (add one: it is the hook)") + (L2 ? ", and \"" + L2 + "\" at the end" : "") +
            (dropped ? "; " + dropped + " clips left out (10 at most)" : "")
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
