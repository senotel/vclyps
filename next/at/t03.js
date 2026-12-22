/* ═══════════════════════════════════════════════════════════
   next/at/t03.js: Typed tips (auto template talk-typed-tips)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "7. Typed tips over one clip"). Folder: examples/wave3/T03-typed-tips. Goal: follows (the cheapest follow format:
   a title that promises something, then the tips, fast enough that you watch it twice to read them all).

   The real ones (a cafe owner at 151K, a dentist at 1.8M and 709K, a baker at 4.0M) are one ordinary clip of the
   work, no talking, a song under it, and typed words over it:
     - a title line ("I opened a cafe at 21 using these tips:"), often in a box near the top, held all through
     - then the tips, one at a time, low, about two seconds each; the last line is often the owner's own "follow
       for more"
     - or only the title, over a candid clip, the list kept for the post's caption
   What the creator gives: the clip (or a few) and their lines, typed: line 1 the title, each line after it one tip.
   Every word on screen is a word they typed, exactly as typed (only spaces tidied); no word, number, heading or
   "follow" line is ever added. The clips play muted under a song from the free library (only if none was chosen).
   No AI and no speech, so it is free. Everything is plain editor clips and texts, so all of it can be changed after.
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
    const FONT = "Inter", SERIF = "DM Serif Display", INK = "#141418", WHITE = "#ffffff";
    const MAX_MEDIA = 6, MAX_LINES = 8, MAX_LEN = 32, LINE_LEN = 100;
    const MSG_TYPE = "Type your lines first: your title on line 1, then one tip on each line after it.";
    const MSG_NONE = "Add a clip first: a few seconds of you at work (or a photo) for your tips to sit on.";
    const MSG_SHORT = "Your clip is too short to put your lines on. Add a clip of at least two or three seconds (or a photo), then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // the creator's line as typed: spaces tidied, nothing else changed (a typed line is never cut or reworded here)
    const tidy = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    /* a line wrapped into at most `maxLines` balanced lines no wider than maxW; the size shrinks to min until it
       fits. Still too long: every word kept, on as many lines as it takes. */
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
      // a single very long word: the smallest size, broken where it must be
      let z = min;
      while (z > 22 && words.some((x) => widthOf(x, z, weight, font) > maxW)) z -= 2;
      return { lines: greedy(maxW, z), px: z };
    }
    function text(o) {
      return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: null }, o);
    }
    // seconds to read a line: a short one 1.8 s, a long one up to 4.2 s (the real ones swap every ~1.8 s)
    const nWords = (s) => String(s).split(" ").filter(Boolean).length;
    const readT = (s, pace) => clamp(0.9 + nWords(s) * 0.27, 1.8, 4.2) * (pace || 1);

    /* The looks. Each copies one real typed-tips video (ref), or is made plain. Places are pixels on 1080 x 1920.
       mode:   steps (the title held all through, the tips one at a time under it) / swap (the title, then each tip in
               its place) / paragraph (every line at once, held) / flips (the title, then each tip with a short gap
               between, as the questions flip in the real one) / stack (the tips stack up under the title, each stays) /
               held (the title held, the tips small under it, the last one a small sticker at the end)
       title:  how line 1 looks: box (tBg colour, rounded) / plain / small / serif / chip (a small white chip);
       tY:     its top (px); tPx its size
       tip:    how each tip looks: plain / pointer (👉 in front) / box (white box) / big / serif; y its top (px), px its size
       pace:   reading time x pace; lead: seconds of the title alone before the first tip (steps)
       cut:    the footage cuts to a new clip (or a new part of the one clip) on every tip
       music:  the song's mood (only when the creator chose none) */
    const FORMATS = [
      { id: "red-steps", name: "Title box, tips low", ref: "https://www.tiktok.com/@ruby..rule/video/7362706922228813089",
        mode: "steps", title: "box", tBg: "#e2465b", tY: 300, tPx: 50, tip: "plain", y: 1250, px: 52, pace: 0.9, lead: 1.0, music: "upbeat pop" },
      { id: "quiet-mid", name: "Small line, mid", ref: "https://www.tiktok.com/@denathedentist/video/7685783332382149902",
        mode: "swap", title: "small", tY: 840, tPx: 44, tip: "small", y: 840, px: 44, pace: 1.1, music: "calm acoustic" },
      { id: "serif-mid", name: "Serif, typed in", ref: "https://www.tiktok.com/@denathedentist/video/7690599582497049869",
        mode: "swap", title: "serif", tY: 820, tPx: 58, tip: "serif", y: 820, px: 54, pace: 1.15, type: true, music: "calm acoustic" },
      { id: "top-line", name: "Line on top", ref: "https://www.tiktok.com/@topknotartisanbakery/video/7366609289122811182",
        mode: "swap", title: "plain", tY: 260, tPx: 50, tip: "plain", y: 260, px: 48, pace: 1.0, music: "lofi" },
      { id: "paragraph", name: "All at once", ref: "https://www.tiktok.com/@totesforyouu/video/7082323064809065733",
        mode: "paragraph", tY: 250, tPx: 44, music: "calm acoustic" },
      { id: "flips", name: "Title, then flips", ref: "https://www.tiktok.com/@ravengriim/video/7227527460588391723",
        mode: "flips", title: "plain", tY: 820, tPx: 46, tip: "small", y: 250, px: 44, pace: 0.9, gap: 0.6, music: "upbeat pop" },
      { id: "shout-out", name: "Held line, sticker", ref: "https://www.tiktok.com/@homewithleanne/video/7620199199098801429",
        mode: "held", title: "small", tY: 1080, tPx: 44, tip: "small", y: 1300, px: 40, pace: 1.1, music: "calm acoustic" },
      { id: "stack", name: "Tips stack up", ref: "https://www.tiktok.com/@ruby..rule/video/7362706922228813089",
        mode: "stack", title: "box", tBg: "#e2465b", tY: 240, tPx: 46, tip: "left", y: 1000, px: 42, pace: 1.0, music: "upbeat pop" },
      { id: "pointer", name: "Pointer tips", ref: "https://www.tiktok.com/@ruby..rule/video/7362706922228813089",
        mode: "steps", title: "box", tBg: WHITE, tFg: INK, tY: 290, tPx: 48, tip: "pointer", y: 1240, px: 50, pace: 0.9, lead: 1.0, music: "upbeat pop" },
      { id: "clip-swap", name: "New clip each tip", ref: "https://www.tiktok.com/@ravengriim/video/7227527460588391723",
        mode: "steps", title: "plain", tY: 230, tPx: 46, tip: "box", y: 1180, px: 42, pace: 1.0, lead: 1.4, cut: true, music: "upbeat instrumental" },
      { id: "big-words", name: "Big words", ref: "made",
        mode: "swap", title: "chip", tY: 260, tPx: 44, tip: "big", y: 760, px: 76, pace: 1.0, keepTitle: true, music: "upbeat instrumental" }
    ];
    const KEYS = ["mode", "title", "tBg", "tFg", "tY", "tPx", "tip", "y", "px", "pace", "lead", "gap", "cut", "type", "keepTitle", "music"];

    T.add({
      id: "talk-typed-tips", name: "Typed tips", lane: "talk", look: "talk",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "No talking: one clip of you at work, your title on top, then your tips one at a time, all typed by you. Only your words go on screen, with a song under them if one is found.",
      steps: ["Film a few seconds of you at work (one clip is enough)", "Type your title on the first line, then one tip on each line after it", "Ethlenos times each line so it can be read and looks for a song to go under it. You can change any of it after"],
      needs: [
        { id: "clips", say: "A clip of you at work (or a photo): up to 6", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 1 },
        { id: "max", say: "Up to 6 clips", soft: true, check: (m) => m.length <= MAX_MEDIA },
        { id: "type", say: "Your lines are what people read: a title that says what the tips are for, then short tips (a dozen words or fewer each)", tip: true },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your title, then one tip per line", what: "lines", placeholder: "How I keep my cakes moist:\nBake them the day before\nWrap them warm\nSyrup every layer", min: 1, max: MAX_LINES, maxLen: LINE_LEN, open: true,
        note: "Line 1 is your title. Each line after it shows on its own, in order. Only your words go on screen, exactly as you type them." },
      formats: FORMATS,
      preview: "next/at/t03.mp4?v=w3",
      poster: "next/at/t03.jpg?v=w3",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const base = Object.assign({}, FORMATS[0]);
        if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
        const F = Object.assign(base, opt.format || {});
        if (!F.mode) F.mode = "steps";
        const typed = Array.isArray(opt.labels) ? opt.labels.map(tidy).filter(Boolean).slice(0, MAX_LINES) : [];
        if (!typed.length) throw new Error(MSG_TYPE);
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        if (!all.length) throw new Error(MSG_NONE);
        // a video under a second can't carry a line (it would loop every half second): it is left out
        let media = all.filter((m) => m.type === "image" || +m.duration >= 1);
        if (!media.length) throw new Error(MSG_SHORT);
        let dropped = 0;
        if (media.length > MAX_MEDIA) { dropped = media.length - MAX_MEDIA; media = media.slice(0, MAX_MEDIA); }
        const title = typed[0], tips = typed.slice(1);
        const pace = +F.pace || 1;

        // ── 1) when each line shows (seconds on the edit) ──
        const shows = [];   // { s, e, k: 0 title / 1.. tip }
        let len;
        if (!tips.length) {
          // title only (the candid-clip kind): held over 5 to 9 s
          len = clamp(readT(title, pace) + 3.4, 5, 9);
          shows.push({ k: 0, s: 0, e: len });
        } else if (F.mode === "paragraph") {
          // everything at once: long enough to read it all (you rewatch to finish it)
          len = clamp(typed.reduce((s, l) => s + readT(l, 0.8), 0) + 1, 5, MAX_LEN);
          shows.push({ k: -1, s: 0, e: len });
        } else {
          // the title alone first (held on in steps / held / stack, gone in swap / flips), then each tip
          const plan = (p) => {
            const tT = readT(title, p);
            let t = F.mode === "steps" || F.mode === "held" || F.mode === "stack" ? Math.min(tT, +F.lead || tT) : tT;
            const out = [];
            tips.forEach((l, i) => {
              const d = readT(l, p) + (i === tips.length - 1 ? 0.6 : 0);   // the last one stays a little longer
              out.push({ k: i + 1, s: +t.toFixed(3), e: +(t + d).toFixed(3) });
              t += d + (F.mode === "flips" && i < tips.length - 1 ? (+F.gap || 0.6) : 0);
            });
            if (F.mode === "stack") t += 1.6;   // the whole list held at the end
            return { tipT: out, t: t };
          };
          // too long: every line a little faster, alike (never under 1.8 x 0.75 s)
          let p = pace, P = plan(p);
          while (P.t > MAX_LEN && p > 0.76) { p -= 0.05; P = plan(p); }
          const tipT = P.tipT;
          len = P.t;
          const titleEnd = F.mode === "swap" && !F.keepTitle || F.mode === "flips" ? tipT[0].s : len;
          shows.push({ k: 0, s: 0, e: titleEnd });
          tipT.forEach((x) => shows.push(x));
        }
        len = +len.toFixed(3);

        // ── 2) the footage: the clips in order, each a share of the length, looped if they run out ──
        const isImg = (m) => m.type === "image";
        // a use stops 0.6 s short of the file's end: a clip that plays again after reading to just before its end stops the
        // fast export (app-hunt B15), and a loop or a second part of one clip is a second use
        const avail = (m) => (isImg(m) ? Infinity : Math.max(0, +m.duration - (+m.duration >= 2 ? 0.6 : 0.2)));
        const clips = [];
        const cuts = F.cut && tips.length ? shows.filter((x) => x.k >= 1).map((x) => x.s) : [];
        const bounds = [0].concat(cuts.filter((s) => s > 0.4 && s < len - 0.4)).concat([len]);
        let used = media.map(() => 0.1);   // where each video has got to
        let mi = 0;
        if (cuts.length) {
          // a new clip on every tip (one clip only: a new part of it each time)
          for (let b = 0; b + 1 < bounds.length; b++) {
            const want = bounds[b + 1] - bounds[b];
            const m = media[mi % media.length]; mi++;
            if (isImg(m)) { clips.push({ mediaId: m.id, dur: +want.toFixed(3) }); continue; }
            const D = avail(m), at = media.indexOf(m);
            let need = want, guard = 0;
            while (need > 0.05 && guard++ < 60) {
              let a = used[at];
              if (a + Math.min(need, D) > D + 0.1) a = 0.1;
              const piece = Math.min(need, D + 0.1 - a);
              clips.push({ mediaId: m.id, in: +a.toFixed(3), out: +(a + piece).toFixed(3), muted: true, volume: 0 });
              need -= piece;
              used[at] = a + piece >= D - 0.3 ? 0.1 : a + piece;
            }
          }
        } else {
          // footage a little short of the lines plays a touch slower (down to 0.7x) rather than jump back to its start;
          // only footage far too short loops
          const sum = media.reduce((t, m) => t + avail(m), 0);
          const slow = sum < len - 0.05 && sum >= len * 0.7 ? Math.max(0.7, Math.floor((sum / len) * 1000) / 1000) : 1;
          // each its share; a short clip gives what it can't fill to the others
          const n = media.length, cap = media.map((m) => avail(m) / slow), share = new Array(n).fill(0);
          let left = len, open = media.map((_, i) => i);
          for (let r = 0; r < 4 && open.length && left > 0.05; r++) {
            const each = left / open.length, still = [];
            open.forEach((i) => { const g = Math.min(each, cap[i] - share[i]); share[i] += g; left -= g; if (cap[i] - share[i] > 0.05) still.push(i); });
            open = still;
          }
          media.forEach((m, i) => {
            if (share[i] < 0.3) return;
            clips.push(isImg(m) ? { mediaId: m.id, dur: +share[i].toFixed(3) }
              : Object.assign({ mediaId: m.id, in: 0.1, out: +(0.1 + share[i] * slow).toFixed(3), muted: true, volume: 0 }, slow < 1 ? { speed: slow } : {}));
          });
          // the clips ran out before the lines did: they play again from the start
          const dl = (c) => (c.dur != null ? c.dur : (c.out - c.in) / (c.speed || 1));
          let have = clips.reduce((t, c) => t + dl(c), 0), g = 0;
          const once = clips.slice();
          while (have < len - 0.05 && once.length && g < 200) {
            const c = Object.assign({}, once[g % once.length]); g++;
            const L = dl(c), need = len - have;
            if (L > need) { if (c.dur != null) c.dur = +need.toFixed(3); else c.out = +(c.in + need * (c.speed || 1)).toFixed(3); }
            if (dl(c) < 0.05) break;
            clips.push(c); have += dl(c);
          }
        }
        if (!clips.length) throw new Error(MSG_NONE);

        // ── 3) the lines ──
        const texts = [];
        const maxW = 820;
        const fadeOut = (e) => (e < len - 0.05 ? { animOut: "fade", animOutLen: 0.18 } : {});
        // a block of lines from its top: plain white (soft shadow, thin outline), a box, or a serif line
        function block(s, kind, o) {
          const font = kind === "serif" ? SERIF : FONT, weight = kind === "serif" ? 400 : kind === "small" ? 600 : kind === "big" ? 800 : 700;
          const R = wrapN(s, o.px, o.maxW || maxW, Math.max(30, Math.round(o.px * 0.66)), weight, o.lines || 5, font);
          const boxed = kind === "box" || kind === "chip";
          const lh = 1.18, h = R.lines.length * R.px * lh + (boxed ? R.px * 0.4 : 0);
          const top = o.bottom != null ? o.bottom - h : o.top;
          const t = text({ text: R.lines.join("\n"), size: U(R.px), font: font, weight: weight, lineH: lh, color: boxed ? (o.fg || WHITE) : WHITE,
            y: (top + h / 2) / FH, boxOn: boxed, shadow: !boxed, strokeW: boxed ? 0 : kind === "serif" ? 0.06 : 0.08, shOpacity: kind === "serif" ? 0.75 : 0.85, shBlur: 0.45,
            animIn: boxed ? "pop" : "fade", animInLen: boxed ? 0.2 : 0.22 });
          if (boxed) Object.assign(t, { boxColor: o.bg || WHITE, boxOpacity: kind === "chip" ? 0.95 : 0.94, boxRadius: kind === "chip" ? 0.5 : 0.24 });
          if (o.align) t.align = o.align;
          return { t: t, h: h, w: Math.max.apply(null, R.lines.map((l) => widthOf(l, R.px, weight, font))) + (boxed ? R.px * 0.64 : 0) };
        }
        const put = (B, s, e, extra) => { if (e - s < 0.4) return false; texts.push(Object.assign(B.t, { start: +s.toFixed(3), dur: +(e - s - 0.02).toFixed(3) }, fadeOut(e), extra || {})); return true; };
        const titleKind = F.title === "box" ? "box" : F.title === "chip" ? "chip" : F.title === "serif" ? "serif" : F.title === "small" ? "small" : "plain";
        const tipKind = F.tip === "serif" ? "serif" : F.tip === "box" ? "box" : F.tip === "big" ? "big" : F.tip === "small" ? "small" : "plain";
        const titleOpts = { px: F.tPx || 48, top: F.tY || 280, bg: F.tBg, fg: F.tFg || (titleKind === "chip" ? INK : WHITE), lines: 4, maxW: titleKind === "chip" ? 700 : maxW };
        const typeIn = (B, d) => (F.type ? Object.assign(B.t, { animIn: "type", animInLen: Math.min(1.0, d * 0.35) }) : B.t);

        if (F.mode === "paragraph" && tips.length) {
          // every line at once, a line break between them, top-middle
          const parts = typed.map((l) => wrapN(l, F.tPx || 40, maxW, 26, 600, 6, FONT));
          const px = Math.min.apply(null, parts.map((p) => p.px));
          // the title, a gap, then the lines (a blank line keeps the title apart)
          const join = (z) => typed.map((l, i) => wrapN(l, z, maxW, z, 600, 14, FONT).lines.join("\n") + (i === 0 ? "\n" : "")).join("\n");
          const all = join(px);
          const n = all.split("\n").length, lh = 1.2;
          // the block grows downward from its top; a very long one starts higher and shrinks
          let z = px;
          while (z > 26 && (F.tY || 250) + n * z * lh > 1500) z -= 2;
          const all2 = z === px ? all : join(z);
          const n2 = all2.split("\n").length, h = n2 * z * lh;
          texts.push(text({ text: all2, start: 0, dur: len, size: U(z), weight: 600, lineH: lh, strokeW: 0.08, shOpacity: 0.85, shBlur: 0.4, y: ((F.tY || 250) + h / 2) / FH, animIn: null }));
        } else {
          let stackTop = 0;
          shows.forEach((x) => {
            if (x.k === 0) {
              const B = block(title, titleKind, titleOpts);
              put(F.type ? { t: typeIn(B, x.e - x.s) } : B, x.s, x.e);
              stackTop = Math.max(titleOpts.top + B.h + 40, F.mode === "stack" ? F.y || 1000 : 0);
              return;
            }
            const s = tips[x.k - 1];
            const last = x.k === tips.length;
            if (F.mode === "held" && last && tips.length >= 1) {
              // the last line: a small white sticker, tilted, near the end (the "Thank you" of the real one, in their words)
              const B = block(s, "chip", { px: 40, top: 1360, bg: WHITE, fg: INK, lines: 2, maxW: 640 });
              put(Object.assign(B, { t: Object.assign(B.t, { rotate: -6, animIn: "pop", animInLen: 0.25 }) }), x.s, len);
              return;
            }
            if (F.mode === "stack") {
              // each tip stays, the next under it; left-aligned, a new page when the screen is full
              const B = block(s, "plain", { px: F.px || 38, top: stackTop, lines: 3, maxW: 860, align: "left" });
              if (stackTop + B.h > 1480) {
                // the page is full: what's up goes, the list starts again under the title
                const sTitle = texts.filter((q) => q._stack);
                sTitle.forEach((q) => { q.dur = Math.max(0.4, x.s - q.start - 0.02); delete q.animOut; Object.assign(q, { animOut: "fade", animOutLen: 0.15 }); });
                sTitle.forEach((q) => { q._stack = false; });
                stackTop = Math.max(titleOpts.top + block(title, titleKind, titleOpts).h + 40, F.y || 1000);
                const B2 = block(s, "plain", { px: F.px || 38, top: stackTop, lines: 3, maxW: 860, align: "left" });
                B2.t.x = (110 + B2.w / 2) / FW;
                if (put(B2, x.s, len)) texts[texts.length - 1]._stack = true;
                stackTop += B2.h + 26;
                return;
              }
              B.t.x = (110 + B.w / 2) / FW;
              if (put(B, x.s, len)) texts[texts.length - 1]._stack = true;
              stackTop += B.h + 26;
              return;
            }
            const line = F.tip === "pointer" && s.indexOf("\uD83D\uDC49") < 0 ? "\uD83D\uDC49 " + s : s;
            const kind = F.mode === "held" ? "small" : tipKind;
            const o2 = { px: F.px || 44, lines: kind === "big" ? 5 : 4, maxW: kind === "big" ? 900 : maxW, bg: WHITE, fg: INK };
            // low lines grow upward from their bottom (a long tip never runs into the watermark); top/mid ones downward
            if ((F.y || 0) >= 1100) o2.bottom = (F.y || 1250) + 220; else o2.top = F.y || 260;
            const B = block(line, kind, o2);
            put(F.type ? { t: typeIn(B, x.e - x.s) } : B, x.s, x.e);
          });
        }
        texts.forEach((q) => { delete q._stack; });

        return {
          clips: clips,
          texts: texts,
          overlays: [],
          sfx: [],
          // a song under it (the real ones all have one), only if the creator chose none
          music: F.music ? { query: F.music, gain: 0.5 } : undefined,
          summary: "Typed tips (" + (F.name || F.id || "look") + "): your title \"" + title + "\"" + (tips.length ? " and " + tips.length + " line" + (tips.length === 1 ? "" : "s") + " after it" : ", on its own") +
            ", " + len.toFixed(1) + " s over " + media.length + " clip" + (media.length === 1 ? "" : "s") + (dropped ? " (" + dropped + " left out: 6 at most)" : "") + "."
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
