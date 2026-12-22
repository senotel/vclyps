/* ═══════════════════════════════════════════════════════════
   next/at/g01.js: Beat-word montage (auto template beat-word-montage)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "14. Beat-word montage"). Folder: examples/wave3/G01-beat-words. Goal: viral reach for the product (a short,
   rewatchable montage of the making, cut on the beat, that ends on the thing itself).

   The real one (a coffee bar's 713K, 18 s) is 6 short clips of one drink being made, cut every ~2.4 s on the beat of
   a song, inside a rounded frame. A huge yellow word lands on the beat over the first clip, one word at a time
   ("THE" … "MILK"), the middle runs with no words, and the last clip holds the drink with one more word ("ENJOY").
   Its cousins (a jewellery maker's 4.0M at 8 s, a potter's 183K at 16 s, a macro ASMR maker's 1.4M) cut faster at
   the end, or show one word only, on the finished piece.
     - the clips, in the order added, are the making: the first is the hook (a rich close-up), the last is the thing
       finished (the payoff). Photos can go between them
     - text: only the creator's typed words, one line per beat word ("THE MILK", "THE POUR", "ENJOY"), shown exactly
       as typed (a line's words land one beat apart). The first line goes on the first clip, the last line on the
       last clip, the lines between spread over the clips between, in order
     - a song from the free library under it (the clips' own sound faint), every cut a whole number of beats long
       (a 120 BPM grid) so the app's beat snap settles each cut on the song's beat
   Nothing is transcribed and no AI is asked: it is free. Everything is plain editor clips, texts and one frame
   picture, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp || ((v, a, b) => Math.min(b, Math.max(a, v)));

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const HEAVY = "Anton", FONT = "Inter";
    const PAD = 96;                     // clear of the feed's side buttons
    const BEAT = 0.5;                   // one beat at 120 BPM: every clip is a whole number of beats
    const MAX_CLIPS = 14, MIN_CLIPS = 3, MAX_WORD = 24, MAX_LINE = 60, MAX_LINES = 8;   // MAX_WORD: the hint; a longer typed line is kept whole up to MAX_LINE (re-audit: it was cut at 24, dropping typed words)
    const BUDGET = 24;                  // seconds: the real ones run 8 to 18 s
    const MSG_NONE = "Add your clips first: a rich close-up to start, the making, and the finished thing last.";
    const MSG_FEW = "A beat montage needs a few moments: add at least 3 clips (a close-up to start, the making, the finished thing last), then try again.";
    const MSG_PHOTOS = "This template cuts your clips to a song's beat, so it needs at least one video. Add your clips (photos can go between them), then try again.";
    const MSG_SHORT = "Your clips are too short to cut to the beat. Film a couple of seconds of each moment, then try again.";
    const MSG_WORDS = "Type your beat words first: one short line each (\"the milk\", \"the pour\", \"enjoy\"). Only your words go on screen.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // the creator's own line, tidied only (spaces, stray dashes); never reworded; cut at a space when too long
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—•*]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) { const sp = s.slice(0, n + 1).lastIndexOf(" "); if (sp > n * 0.4) s = s.slice(0, sp); }
      return s.trim();
    }
    // the biggest size from px down at which every one of `lines` fits maxW (never below min unless one word can't)
    function fitAll(lines, px, maxW, min, weight, font) {
      let z = px;
      while (z > min && lines.some((l) => widthOf(l, z, weight, font) > maxW)) z -= 4;
      while (z > 24 && lines.some((l) => widthOf(l, z, weight, font) > maxW)) z -= 2;
      return z;
    }
    // a line's words packed into at most maxLines lines, as big as fits
    function pack(t, px, maxW, min, weight, font, maxLines) {
      const words = String(t).split(" ").filter(Boolean);
      for (let z = px; z >= min; z -= 4) {
        const out = []; let line = "";
        for (const x of words) { const test = line ? line + " " + x : x; if (line && widthOf(test, z, weight, font) > maxW) { out.push(line); line = x; } else line = test; }
        if (line) out.push(line);
        if (out.length <= maxLines && !out.some((l) => widthOf(l, z, weight, font) > maxW)) return { lines: out, px: z };
      }
      const lines = [];
      for (let k = 0; k < words.length; k += Math.ceil(words.length / maxLines)) lines.push(words.slice(k, k + Math.ceil(words.length / maxLines)).join(" "));
      return { lines: lines, px: fitAll(lines, min, maxW, 24, weight, font) };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: HEAVY, weight: 400, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.35, shBlur: 0.25, shDist: 0, x: 0.5, y: 0.5, animIn: "pop", animInLen: 0.12, animOut: null }, o);
    }

    // the rounded frame: black round a rounded window (the footage shows through it), one picture over the clips
    const frames = {};
    function frameCanvas(win) {
      const key = win.w + "x" + win.h + "@" + win.cy;
      if (frames[key]) return frames[key];
      const cv = document.createElement("canvas"); cv.width = 540; cv.height = 960;
      const g = cv.getContext("2d"), k = cv.width / FW;
      g.fillStyle = "#000000"; g.fillRect(0, 0, cv.width, cv.height);
      const w = win.w * k, h = win.h * k, x = (cv.width - w) / 2, y = win.cy * cv.height - h / 2, r = 34 * k;
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r);
      g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); g.fill();
      frames[key] = cv; return cv;
    }
    const WIDE = { w: 1020, h: 640, cy: 0.5 };      // the coffee bar's letterbox: a wide rounded window, middle
    const TALL = { w: 900, h: 1120, cy: 0.42 };     // a 4:5 rounded window, a little high, the words under it

    /* The looks. Each copies one real video (ref), or is made plain. Pace is in beats (0.5 s).
       per / first / last: beats of a middle clip, of the hook clip, of the payoff clip
       fast:  the last `fast` middle clips cut at half that pace (double-time into the end)
       frame: wide (letterbox window) / tall (4:5 window, words under it) / none (full bleed)
       place: where a line goes: big (huge, over the upper middle) / centre (big, the middle) / low (lower third) /
              under (in the black under the tall window) / top (small caps at the top) / stack (a growing list,
              top left)
       reveal: word = a line's words land one beat apart and stay (THE … THE MILK) / flash = each word replaces the last
               on its beat / line = the whole line at once
       spread: all (the first line on the first clip, the last on the last, the rest between) / last (only the last
               line, on the payoff) / chapters (each line held from its clip to the next line's clip)
       colour: the words' colour; late: beats the payoff word waits before it lands; push: slow push-in on the payoff */
    const FORMATS = [
      { id: "letterbox", name: "Letterbox words", ref: "https://www.tiktok.com/@whateverworkscoffee/video/7385522731611082000",
        per: 5, first: 6, last: 6, fast: 0, frame: "wide", place: "big", reveal: "word", spread: "all", colour: "#ffd60a", music: "upbeat funk" },
      { id: "word-per-cut", name: "Word every cut", ref: "https://www.tiktok.com/@whateverworkscoffee/video/7385522731611082000",
        per: 4, first: 4, last: 6, fast: 0, frame: "none", place: "centre", reveal: "line", spread: "all", colour: "#ffffff", music: "upbeat pop" },
      { id: "full-bleed-low", name: "Low and full", ref: "https://www.tiktok.com/@rainflower.jewelry/video/7203376979964546350",
        per: 5, first: 5, last: 7, fast: 0, frame: "none", place: "low", reveal: "line", spread: "all", colour: "#ffffff", music: "dreamy pop" },
      { id: "step-stack", name: "Step list", ref: "https://www.tiktok.com/@whateverworkscoffee/video/7385522731611082000",
        per: 4, first: 4, last: 6, fast: 0, frame: "none", place: "stack", reveal: "line", spread: "all", colour: "#ffffff", music: "upbeat funk" },
      { id: "double-time", name: "Double-time end", ref: "https://www.tiktok.com/@annika.ceramics/video/7020852730411486469",
        per: 4, first: 5, last: 8, fast: 4, frame: "none", place: "centre", reveal: "line", spread: "all", colour: "#ffffff", push: true, music: "upbeat indie" },
      { id: "one-word", name: "One word", ref: "https://www.tiktok.com/@rainflower.jewelry/video/7203376979964546350",
        per: 4, first: 4, last: 7, fast: 0, frame: "none", place: "centre", reveal: "line", spread: "last", colour: "#ffffff", push: true, music: "dreamy pop" },
      { id: "macro", name: "Macro beats", ref: "https://www.tiktok.com/@fu.rui/video/7330832680956726571",
        per: 3, first: 4, last: 6, fast: 0, frame: "none", place: "low", reveal: "flash", spread: "all", colour: "#ffffff", small: true, music: "chill beat" },
      { id: "day-arc", name: "Day arc", ref: "https://www.tiktok.com/@cherrysgoods/video/7528530535908510984",
        per: 4, first: 4, last: 6, fast: 0, frame: "none", place: "top", reveal: "line", spread: "chapters", colour: "#ffffff", music: "upbeat indie" },
      { id: "late-word", name: "Late last word", ref: "https://www.tiktok.com/@whateverworkscoffee/video/7385522731611082000",
        per: 4, first: 5, last: 8, fast: 0, frame: "wide", place: "big", reveal: "word", spread: "all", colour: "#ffd60a", late: 3, push: true, music: "upbeat funk" },
      { id: "tall-frame", name: "Tall frame", ref: "made",
        per: 5, first: 5, last: 6, fast: 0, frame: "tall", place: "under", reveal: "line", spread: "all", colour: "#ffffff", music: "chill beat" },
      { id: "flash-words", name: "Flash words", ref: "https://www.tiktok.com/@whateverworkscoffee/video/7385522731611082000",
        per: 4, first: 5, last: 6, fast: 2, frame: "none", place: "centre", reveal: "flash", spread: "all", colour: "#ffd60a", music: "upbeat funk" }
    ];

    T.add({
      id: "beat-word-montage", name: "Beat-word montage", lane: "beat", look: "rank",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Your clips cut to a song's beat, with your own short words landing big on the beat, the last one on the finished thing. Type the words; no talking needed.",
      steps: ["Film the making in short clips: a rich close-up first, the finished thing last", "Type a few short beat words, one per line (\"the milk\", \"the pour\", \"enjoy\")", "Ethlenos cuts the clips to a song's beat with your words on it. You can change any of it after"],
      needs: [
        { id: "clips", say: "3 clips or more, in order: a close-up first, the finished thing last (6 to 10 works best)", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= MIN_CLIPS },
        { id: "video", say: "At least one video (photos can go between them)", check: (m) => m.some((x) => x.type === "video") },
        { id: "film", say: "Short, close, moving shots cut best: the pour, the press, the hands. No talking needed", tip: true },
        { id: "max", say: "Up to 14 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your beat words", what: "words", placeholder: "THE MILK\nTHE POUR\nENJOY", min: 1, max: MAX_LINES, maxLen: MAX_WORD, open: true,
        note: "One short line per beat word, 1 to 3 words each, shown exactly as you type them (type in capitals for big caps). Your first line lands on your first clip, your last line on your last clip. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/g01.mp4?v=w3",
      poster: "next/at/g01.jpg?v=w3",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0.3)));
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        if (!all.length) throw new Error(MSG_NONE);
        if (!all.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_SHORT);
        if (media.length < MIN_CLIPS) throw new Error(all.length >= MIN_CLIPS ? MSG_SHORT : MSG_FEW);
        const lines = (Array.isArray(opt.labels) ? opt.labels : []).map((x) => tidy(x, MAX_LINE)).filter(Boolean).slice(0, MAX_LINES);
        if (!lines.length) throw new Error(MSG_WORDS);
        let dropped = 0;
        if (media.length > MAX_CLIPS) {   // the hook, the payoff, and an even spread of the making between
          const keep = [media[0]], mid = media.slice(1, -1), k = MAX_CLIPS - 2;
          for (let i = 0; i < k; i++) keep.push(mid[Math.round((i * (mid.length - 1)) / Math.max(1, k - 1))]);
          keep.push(media[media.length - 1]);
          dropped = media.length - MAX_CLIPS; media = keep;
        }
        const n = media.length;

        // 1) beats per clip: the look's pace, double-time into the end, the whole kept under the budget
        const beats = media.map((m, i) => (i === 0 ? F.first : i === n - 1 ? F.last : F.per));
        if (F.fast) for (let i = Math.max(1, n - 1 - F.fast); i < n - 1; i++) beats[i] = Math.max(2, Math.round(F.per / 2));
        let sum = beats.reduce((a, b) => a + b, 0) * BEAT;
        if (sum > BUDGET && n > 2) {
          const ends = (beats[0] + beats[n - 1]) * BEAT, k = clamp((BUDGET - ends) / Math.max(0.1, sum - ends), 0.3, 1);
          for (let i = 1; i < n - 1; i++) beats[i] = Math.max(2, Math.round(beats[i] * k));
        }
        const clips = [], spans = [];
        let t = 0;
        media.forEach((m, i) => {
          const last = i === n - 1;
          let len = beats[i] * BEAT, c;
          if (m.type === "image") {
            c = { mediaId: m.id, dur: len, kf: { zoom: [[0, 1, "linear"], [len, last ? 1.08 : 1.05, "linear"]] } };
          } else {
            const D = +m.duration - 0.05;
            if (len > D) len = D >= BEAT ? Math.floor(D / BEAT) * BEAT : D;   // a short clip: whole beats if it can
            if (len < 0.3) return;
            // the hook from near its start; the payoff from its end (the finished thing); the rest from their middle
            const slack = Math.max(0, D - len);
            const s = i === 0 ? Math.min(0.2, slack) : last ? slack * 0.8 : slack * 0.45;
            c = { mediaId: m.id, in: +s.toFixed(3), out: +(s + len).toFixed(3), volume: 0.15 };
            if (last && F.push) c.kf = { zoom: [[0, 1, "linear"], [len, 1.07, "linear"]] };
          }
          clips.push(c);
          spans.push({ s: t, e: t + len });
          t += len;
        });
        if (spans.length < 2) throw new Error(MSG_SHORT);
        const len = t, ns = spans.length;

        // 2) which line goes on which clip
        const placed = [];   // { line, k (clip index), end (seconds) }
        if (F.spread === "last") placed.push({ line: lines[lines.length - 1], k: ns - 1 });
        else {
          const m = Math.min(lines.length, ns);
          const use = lines.length > m ? lines.slice(0, m - 1).concat(lines[lines.length - 1]) : lines.slice(0, m);
          for (let j = 0; j < m; j++) {
            const k = m === 1 ? (ns > 1 && F.spread !== "chapters" ? ns - 1 : 0) : Math.round((j * (ns - 1)) / (m - 1));
            if (!placed.some((p) => p.k === k)) placed.push({ line: use[j], k: k });
          }
        }
        placed.forEach((p, j) => {
          const nx = placed[j + 1];
          p.s = spans[p.k].s;
          p.end = F.spread === "chapters" ? (nx ? spans[nx.k].s : len) : spans[p.k].e;
          if (p.k === ns - 1 && F.late) p.s = Math.min(p.s + F.late * BEAT, p.end - 1.2);
        });

        // 3) the words
        const texts = [];
        const col = F.colour || "#ffffff";
        const dark = col !== "#ffffff";
        const W = FW - 2 * PAD;
        const win = F.frame === "wide" ? WIDE : F.frame === "tall" ? TALL : null;
        let stackLines = [];
        placed.forEach((p) => {
          const s0 = p.s + 0.02, e0 = p.end - 0.06;
          if (e0 - s0 < 0.35) return;
          const toks = p.line.split(" ").filter(Boolean);
          if (F.place === "stack") {
            // a growing list at the top left: each new line joins it on its cut, the list stays to the end
            stackLines = stackLines.concat([p.line]);
            const px = fitAll(stackLines, 76, W - 40, 44, 400, HEAVY);
            const lh = px * 1.12, wmax = Math.max.apply(null, stackLines.map((l) => widthOf(l, px, 400, HEAVY)));
            const y0 = 300 + (stackLines.length - 1) * lh / 2;
            texts.push(text({ text: stackLines.join("\n"), start: +s0.toFixed(3), dur: +((len - 0.02) - s0).toFixed(3), size: U(px), align: "left", lineH: 1.12,
              x: (PAD + wmax / 2) / FW, y: Math.min(1300, y0) / FH, shOpacity: 0.8, shBlur: 0.35, animIn: null }));
            // the earlier list ends where the longer one starts (never two lists on each other)
            for (let q = texts.length - 2; q >= 0; q--) if (texts[q]._stack) { texts[q].dur = +Math.max(0.3, s0 - texts[q].start).toFixed(3); break; }
            texts[texts.length - 1]._stack = true;
            return;
          }
          if (F.place === "top") {
            const A1 = pack(p.line, 64, W, 40, 400, HEAVY, 2);
            texts.push(text({ text: A1.lines.join("\n"), start: +s0.toFixed(3), dur: +(e0 - s0).toFixed(3), size: U(A1.px), lineH: 1.05,
              y: (250 + (A1.lines.length - 1) * A1.px * 0.52) / FH, shOpacity: 0.5, animIn: "fade", animInLen: 0.2 }));
            return;
          }
          // big / centre / low / under: the line's size and where its middle sits
          const big = F.place === "big" || F.place === "centre";
          const px0 = F.small ? 96 : big ? 190 : F.place === "under" ? 120 : 130;
          const maxW = win && F.place === "big" ? Math.min(W, win.w - 80) : W;
          const cy = F.place === "big" ? (win ? (win.cy * FH - win.h / 2 + 270) : 760) : F.place === "centre" ? 900 : F.place === "under" ? (TALL.cy * FH + TALL.h / 2 + 150) : 1330;
          const shared = { color: col, shOpacity: dark ? 0.3 : 0.7, shBlur: 0.35, strokeW: dark ? 0 : 0.035 };   // re-audit: yellow on white milk faded out (0.45)
          // inside a window: the whole block stays inside it (a long line moves down from the top)
          const keepIn = (h) => (win && F.place === "big" ? clamp(cy, win.cy * FH - win.h / 2 + 40 + h / 2, win.cy * FH + win.h / 2 - 40 - h / 2) : cy);
          const flash = F.reveal === "flash" && toks.length > 1 && (e0 - s0) / toks.length >= 0.4;
          const wordWise = F.reveal === "word" && toks.length > 1 && toks.length <= 4 && (e0 - s0) > toks.length * BEAT * 0.8;
          if (flash) {
            // each word alone, on its own beat, the last one held
            const px = fitAll(toks, px0, maxW, 60, 400, HEAVY);
            const step = Math.min(BEAT, (e0 - s0 - 0.4) / Math.max(1, toks.length - 1));
            toks.forEach((w, j) => {
              const s = s0 + j * step, e = j === toks.length - 1 ? e0 : s0 + (j + 1) * step;
              texts.push(text(Object.assign({ text: w, start: +s.toFixed(3), dur: +(e - s).toFixed(3), size: U(px), y: keepIn(px) / FH }, shared)));
            });
          } else if (wordWise) {
            // the words land one beat apart, one under the other, and stay (THE … THE MILK)
            const px = fitAll(toks, px0, maxW, 60, 400, HEAVY), lh = px * 1.0;
            const top = keepIn(toks.length * lh) - ((toks.length - 1) * lh) / 2;
            toks.forEach((w, j) => {
              const s = s0 + j * BEAT;
              texts.push(text(Object.assign({ text: w, start: +s.toFixed(3), dur: +(e0 - s).toFixed(3), size: U(px), y: (top + j * lh) / FH }, shared)));
            });
          } else {
            const A1 = pack(p.line, px0, maxW, 56, 400, HEAVY, 3);
            const y = keepIn(A1.lines.length * A1.px) + (F.place === "low" || F.place === "under" ? -(A1.lines.length - 1) * A1.px * 0.5 : 0);
            texts.push(text(Object.assign({ text: A1.lines.join("\n"), start: +s0.toFixed(3), dur: +(e0 - s0).toFixed(3), size: U(A1.px), lineH: 1.0, y: y / FH }, shared)));
          }
        });
        texts.forEach((x) => { delete x._stack; });

        // 4) the rounded frame over the clips (a picture: it can be deleted by hand for full bleed)
        const overlays = win ? [{ canvas: frameCanvas(win), start: 0, dur: len, x: 0.5, y: 0.5, scale: FH / FW, name: "Frame" }] : [];

        const notes = [];
        if (dropped) notes.push(dropped + " clips left out (" + MAX_CLIPS + " at most: the first and last kept)");
        if (F.spread === "last" && lines.length > 1) notes.push("this look shows your last line only, on the last clip");
        else if (F.spread !== "last" && placed.length < lines.length) notes.push("only " + placed.length + " of your " + lines.length + " lines fit (one per clip; your last line stays on the last clip)");
        return {
          clips: clips,
          texts: texts,
          overlays: overlays,
          sfx: [],
          music: { query: F.music || "upbeat pop", gain: 0.8 },
          beat: { win: 0.3 },
          summary: "A beat montage of " + ns + " clips, " + len.toFixed(1) + " s, cut every " + (F.per * BEAT).toFixed(1) + " s" +
            (F.fast ? " and twice as fast into the end" : "") + ", " + placed.length + " of your beat words on it" +
            (win ? ", inside a rounded frame" : "") + ", to a song" + (notes.length ? " (" + notes.join("; ") + ")" : "") + "."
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
