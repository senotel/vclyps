/* ═══════════════════════════════════════════════════════════
   next/at/v03.js: Silent quick fix (auto template review-quick-fix)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "2. Silent quick fix"). Folder: examples/wave3/V03-silent-quick-fix. Goal: convert (the product doing its one job,
   and a loop that sends the viewer back to the start).

   The real ones (8 to 25 s, no talking, a song under them): the mess at 0 s, the product in shot by about 1 s, the
   work sped up, the clean result at the end, then a hard cut back to the start. One small typed line names the
   problem for the first two seconds. Nothing else is on screen.
     - the clips, in the order added: the mess (before), your product, it working, the clean result
       (one clip filmed start to finish also works: its start is the before, its end the result)
     - the before is the START of the first clip, the result the END of the last: that is where they are when you
       film it. The work in between is sped up (sped parts are muted; real-speed parts keep their own sound)
     - text: only the creator's typed lines. Line 1, the problem (or a question), at the start; line 2, optional,
       their product's name or a one-word answer, near the end. The only fixed words are the small "before" and
       "after" tags of one look, which that format is built on
     - a song from the free library under it (the real ones all have one), only if the creator chose none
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
    const FONT = "Inter", SERIF = "DM Serif Display", INK = "#141418";
    const PAD = 96, MAXW = FW - 2 * PAD;
    const MAX_CLIPS = 8, MAX_L1 = 90, MAX_L2 = 30, MAX_LEN = 22;
    const MSG_NONE = "Add your clips first: the mess, your product, it working, then the clean result.";
    const MSG_PHOTOS = "This template shows the fix happening, so it needs at least one video of it. Add a clip of your product at work (photos of the before and after can go around it), then try again.";
    const MSG_SHORT = "Your clips are too short to show a fix. Add a few seconds of the mess, the work and the clean result, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // the creator's own line, tidied only (spaces, stray end punctuation that isn't ? ! or .); never reworded
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) {
        // too long for the layout: cut at a word, never mid-word, and marked as cut (…) so it never reads as a different line
        s = s.slice(0, n + 1); const sp = s.lastIndexOf(" "); s = sp > 0 ? s.slice(0, sp) : s.slice(0, n);
        s = s.replace(/\s+(?:a|an|the|to|of|and|or|but|so|in|on|at|for|with|is|it|if)$/i, "").replace(/[\s,;:.\-–—]+$/, "") + "…";
      }
      return s.trim();
    }
    /* a line wrapped into at most `maxLines` lines no wider than maxW, the lines balanced (as narrow as they can be
       for that many lines); the size shrinks to min until it fits. A single word too long for the width shrinks too. */
    function wrapN(t, px, maxW, min, weight, maxLines, font, upper) {
      const s = upper ? String(t).toUpperCase() : String(t);
      const words = s.split(" ").filter(Boolean);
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
        // balance: the narrowest width that keeps the same number of lines
        let lo = maxW * 0.4, hi = maxW;
        for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (greedy(mid, z).length <= L.length && !words.some((x) => widthOf(x, z, weight, font) > mid)) hi = mid; else lo = mid; }
        const B = greedy(hi, z);
        return { lines: B.length <= L.length ? B : L, px: z };
      }
      // still too long: every word kept, on as many lines as it takes (a typed line is never cut)
      return { lines: greedy(maxW, min), px: min };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.5, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
    }

    /* The looks. Each copies one real silent-fix video (ref), or is made plain.
       t:      seconds on screen: b the before, p the product (when a clip for it was added), a the work, r the result
       maxSp:  how fast the work may be sped up; slowEnd: the last second of the work at real speed (the wait)
       order:  std (before, product, work, result) / run (one process, start real, middle fast, end real) /
               spots (each clip is one spot, cleaned in turn) / tags (the work first, then a tagged before and after) /
               product (the product first) / shelf (std, then the product to close) / side (std, then before and after
               side by side)
       l1:     where line 1 goes: tiny, pink, block, serif, pill, question, dark, caps, quiet
       l2:     where line 2 goes: low, answer, chip, end
       tIn:    a transition into the result (the wipe); music: the song's mood */
    const FORMATS = [
      { id: "loop", name: "8-second loop", ref: "https://www.tiktok.com/@cleanwithpinkstuff/video/7673130717458582806",
        t: { b: 1.0, p: 1.0, a: 4.5, r: 1.5 }, maxSp: 3, order: "std", l1: "tiny", l2: "low", music: "upbeat pop" },
      { id: "wait", name: "Wait for it", ref: "https://www.tiktok.com/@cleanwithpinkstuff/video/7658570674780392726",
        t: { b: 1.2, p: 0.8, a: 4.8, r: 1.8 }, maxSp: 3, slowEnd: 1, flip: 0.5, order: "std", l1: "pink", l2: "low", music: "upbeat pop" },
      { id: "line-through", name: "Line all through", ref: "https://www.tiktok.com/@homewithleanne/video/7620199199098801429",
        t: { b: 2.0, p: 1.5, a: 9, r: 2.6 }, maxSp: 4, order: "std", l1: "block", l2: "low", music: "calm acoustic" },
      { id: "worst-spot", name: "Spot by spot", ref: "https://www.tiktok.com/@homewithleanne/video/7639302762492235028",
        t: { b: 1.2, p: 0, a: 3.2, r: 2.2 }, maxSp: 3, order: "spots", l1: "serif", l2: "low", music: "calm acoustic" },
      { id: "process", name: "Process run", ref: "https://www.tiktok.com/@instantlyunique/video/6957081076690898181",
        t: { b: 1.6, p: 0, a: 8, r: 2.6 }, maxSp: 6, order: "run", l1: "pill", l2: "end", music: "upbeat instrumental" },
      { id: "tags", name: "Before, after tags", ref: "https://www.tiktok.com/@genoaskin/video/7056515544094100741",
        t: { b: 1.6, p: 0, a: 3.4, r: 2.4 }, maxSp: 3, order: "tags", l1: "block-top", l2: "after", music: "upbeat pop" },
      { id: "product-first", name: "Product first", ref: "https://www.tiktok.com/@homewithleanne/video/7630990696849116437",
        t: { b: 1.0, p: 1.4, a: 4.6, r: 1.8 }, maxSp: 3, order: "product", l1: "caps", l2: "chip", music: "upbeat pop" },
      { id: "question", name: "Question, answer", ref: "https://www.tiktok.com/@genoaskin/video/7015202615877258501",
        t: { b: 2.8, p: 0.8, a: 2.6, r: 2.2 }, maxSp: 2, order: "std", l1: "question", l2: "answer", music: "" },
      { id: "wipe", name: "Wipe reveal", ref: "https://www.tiktok.com/@theaestheticsideofhomes/video/7148086552101408042",
        t: { b: 1.6, p: 1.0, a: 5, r: 2.6 }, maxSp: 3, order: "std", l1: "dark", l2: "low", tIn: "soft-right", music: "upbeat instrumental" },
      { id: "shelf", name: "Ends on the product", ref: "https://www.tiktok.com/@jason.cleans/video/7569912677712022802",
        t: { b: 1.2, p: 1.6, a: 4.6, r: 1.8 }, maxSp: 3, order: "shelf", l1: "caps", l2: "end", music: "upbeat pop" },
      { id: "side", name: "Side by side end", ref: "made",
        t: { b: 1.0, p: 1.0, a: 4.2, r: 1.2 }, maxSp: 3, order: "side", l1: "tiny", l2: "low", music: "upbeat pop" },
      { id: "quiet", name: "Quiet note", ref: "made",
        t: { b: 1.4, p: 1.0, a: 6, r: 2.4 }, maxSp: 3, order: "std", l1: "quiet", l2: "low", music: "calm acoustic" }
    ];

    T.add({
      id: "review-quick-fix", name: "Silent quick fix", lane: "review", look: "talk",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "No talking: the mess, your product, it working, then the clean result, cut short so it plays round again. One small line you type names the problem.",
      steps: ["Film the mess, your product, it working and the clean result (short clips, or one clip start to finish)", "Type the problem in a few words, and your product's name if you like", "Ethlenos speeds up the work and cuts it to loop. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in order: the mess, your product, it working, the clean result (one clip filmed start to finish works too)", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 1 },
        { id: "video", say: "At least one video of the fix happening", check: (m) => m.some((x) => x.type === "video") },
        { id: "ends", say: "Start the first clip on the mess and end the last one on the clean result: the edit takes the start of the first and the end of the last", tip: true },
        { id: "max", say: "Up to 8 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your line: the problem, in a few words", what: "line", placeholder: "Burnt-on pan marks\nYour product's name", min: 0, max: 2, maxLen: MAX_L1, open: true,
        note: "Line 1 shows at the start: the problem (\"Burnt-on pan marks\"), or a question. Line 2 is optional: your product's name, or a one-word answer, near the end. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/v03.mp4?v=w3",
      poster: "next/at/v03.jpg?v=w3",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        const T0 = Object.assign({}, FORMATS[0].t, F.t || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS); }
        const n = media.length;
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x, i) => tidy(x, i ? MAX_L2 : MAX_L1)) : [];
        const L1 = typed[0] || "", L2 = typed[1] || "";

        // ── 1) each clip's part: where its footage is, what it plays ──
        const isImg = (m) => m.type === "image";
        const win = (m, a, b) => (isImg(m) ? [0, Infinity] : [clamp(a, 0, +m.duration), clamp(b, 0, +m.duration)]);
        const full = (m) => win(m, Math.min(0.1, +m.duration * 0.05), +m.duration - Math.min(0.1, +m.duration * 0.05));
        // one piece of a clip: "start" (from the window's start, real speed), "end" (ending at the window's end, real speed),
        // "mid" (the middle, sped up to fit `want` seconds, up to maxSp)
        function piece(m, want, where, w, maxSp, role) {
          if (isImg(m)) return { m: m, dur: want, len: want, speed: 1, role: role };
          const a = w[0], b = w[1], avail = Math.max(0, b - a);
          if (avail < 0.15 || want < 0.15) return null;
          if (where === "start") { const L = Math.min(want, avail); return { m: m, in: a, out: a + L, speed: 1, len: L, role: role }; }
          if (where === "end") { const L = Math.min(want, avail); return { m: m, in: b - L, out: b, speed: 1, len: L, role: role }; }
          // the middle: use up to 80% of what is there, centred, sped up so it fits
          const use = Math.min(avail, Math.max(want, avail * 0.8));
          let sp = clamp(use / want, 1, maxSp);
          const foot = Math.min(avail, want * sp);
          sp = Math.max(1, foot / want);
          const st = a + (avail - foot) / 2;
          return { m: m, in: st, out: st + foot, speed: +sp.toFixed(3), len: foot / sp, role: role };
        }
        // the work: several clips share `total` seconds, a short clip giving its unused share to the others
        function work(list, total, maxSp) {
          const k = list.length; if (!k) return [];
          const cap = list.map((x) => (isImg(x.m) ? total : Math.max(0, x.w[1] - x.w[0])));
          const share = new Array(k).fill(0);
          let left = total, open = list.map((_, i) => i);
          for (let r = 0; r < 4 && open.length && left > 0.05; r++) {
            const each = left / open.length, still = [];
            open.forEach((i) => { const g = Math.min(each, cap[i] - share[i]); share[i] += g; left -= g; if (cap[i] - share[i] > 0.05) still.push(i); });
            open = still;
          }
          return list.map((x, i) => piece(x.m, share[i], "mid", x.w, maxSp, "work")).filter(Boolean);
        }
        const D = (m) => (isImg(m) ? Infinity : +m.duration);
        const first = media[0], last = media[n - 1];
        const prod = n >= 4 && ["std", "product", "shelf", "side"].indexOf(F.order) >= 0 ? media[1] : null;
        // no clip for the product: its seconds go to the work (it is in shot there)
        if (!prod) T0.a += T0.p || 0;
        let before = null, product = null, result = null, mids = [];
        const order = F.order;
        if (order === "spots") {
          // each clip is one spot: its middle sped up; the last one ends on its clean end, held
          mids = media.slice(0, n).map((m, i) => ({ m: m, w: i === n - 1 && !isImg(m) ? win(m, 0.1, D(m) * 0.6) : full(m) }));
        } else if (n === 1) {
          const m = first, d = D(m);
          before = piece(m, T0.b, "start", win(m, 0.1, d * 0.22), 1, "before");
          mids = [{ m: m, w: win(m, d * 0.22, d * 0.78) }];
          result = piece(m, T0.r, "end", win(m, d * 0.78, d - 0.1), 1, "result");
        } else {
          const d0 = D(first), dl = D(last);
          const shareFirst = order === "run" || n === 2;
          before = piece(first, T0.b, "start", shareFirst ? win(first, 0.1, Math.min(d0 * 0.3, 0.1 + T0.b)) : full(first), 1, "before");
          if (prod) product = piece(prod, T0.p, "mid", full(prod), 1.5, "product");
          const from = prod ? 2 : 1;
          // re-audit 2026-12-22: the first clip is read again later in some looks (the flip, the tags, the side end), so its
          // work never reads up to just short of its end (the fast export aborts then, app-hunt B15)
          if (shareFirst && !isImg(first)) mids.push({ m: first, w: win(first, before ? before.out : d0 * 0.3, d0 > 2.5 ? d0 - 0.65 : d0 - 0.1) });
          media.slice(from, n - 1).forEach((m) => mids.push({ m: m, w: full(m) }));
          if (order === "run" && !isImg(last)) {
            const rw = win(last, Math.max(0.1, dl - 0.1 - T0.r), dl - 0.1);
            mids.push({ m: last, w: win(last, 0.1, rw[0]) });
            result = piece(last, T0.r, "end", rw, 1, "result");
          } else if (order === "side" && !isImg(last) && dl > 2.5) result = piece(last, T0.r, "end", win(last, 0.1, dl - 0.65), 1, "result");   // read again at the side end (B15)
          else result = piece(last, T0.r, "end", full(last), 1, "result");
        }
        let workP;
        if (order === "spots") {
          const per = Math.min(T0.a, 14 / Math.max(1, n));
          workP = mids.map((x) => piece(x.m, per, "mid", x.w, F.maxSp, "work")).filter(Boolean);
          const lm = media[n - 1];
          result = isImg(lm) ? null : piece(lm, T0.r, "end", win(lm, D(lm) * 0.6, D(lm) - 0.1), 1, "result");
        } else workP = work(mids.filter((x) => isImg(x.m) || x.w[1] - x.w[0] > 0.2), T0.a, F.maxSp);
        // the wait: the last second of the work back at real speed, just before the result
        if (F.slowEnd && workP.length) {
          const p = workP[workP.length - 1];
          if (!isImg(p.m) && p.speed > 1.2 && p.out - p.in > F.slowEnd + 0.6) {
            const keep = p.len, foot = p.out - p.in, slowIn = p.out - F.slowEnd;
            const sp = clamp((foot - F.slowEnd) / Math.max(0.3, keep - F.slowEnd), 1, F.maxSp);
            workP[workP.length - 1] = Object.assign({}, p, { out: slowIn, speed: +sp.toFixed(3), len: (foot - F.slowEnd) / sp });
            workP.push({ m: p.m, in: slowIn, out: p.out, speed: 1, len: F.slowEnd, role: "work" });
          }
        }

        // ── 2) the order on the timeline ──
        let seq = [];
        if (order === "tags") seq = workP.concat([before, result]);
        else if (order === "product") seq = [product, before].concat(workP, [result]);
        else if (order === "spots") seq = workP.concat([result]);
        else seq = [before, product].concat(workP, [result]);
        let closer = null;
        if (order === "shelf" && product) {
          // the product closes it: a second, later moment of its clip (the thing to buy)
          const pm = product.m;
          closer = isImg(pm) ? { m: pm, dur: 1.6, len: 1.6, speed: 1, role: "closer" } : piece(pm, 1.6, "end", full(pm), 1, "closer");
          seq = seq.filter((x) => x !== product);
          seq.push(closer);
        }
        // the flip: half a second of the mess again right before the result (the reveal lands harder)
        if (F.flip && before && result && seq.indexOf(result) > 0) {
          const fl = isImg(before.m) ? { m: before.m, dur: F.flip, len: F.flip, speed: 1, role: "flip" } :
            { m: before.m, in: before.in, out: Math.min(before.out, before.in + F.flip), speed: 1, len: Math.min(before.out - before.in, F.flip), role: "flip" };
          seq.splice(seq.indexOf(result), 0, fl);
        }
        seq = seq.filter(Boolean);
        // keep it short: a long one is trimmed from the work's share, never from the before or the result
        let len = seq.reduce((s, p) => s + p.len, 0);
        if (len > MAX_LEN) {
          const k = Math.max(0.3, (MAX_LEN - (len - workP.reduce((s, p) => s + p.len, 0))) / Math.max(0.1, workP.reduce((s, p) => s + p.len, 0)));
          workP.forEach((p) => {
            if (isImg(p.m)) { p.dur = p.len = p.len * k; return; }
            const foot = p.out - p.in, want = p.len * k;
            const sp = Math.min(F.maxSp, foot / want);
            const f2 = want * sp; p.in = p.in + (foot - f2) / 2; p.out = p.in + f2; p.speed = +Math.max(1, sp).toFixed(3); p.len = (p.out - p.in) / p.speed;
          });
          len = seq.reduce((s, p) => s + p.len, 0);
        }
        if (len < 2) throw new Error(MSG_SHORT);

        // re-audit 2026-12-22: a clip read again later (the flip, the tags, the side end) never stops just short of its
        // end the first time (the fast export aborts then, app-hunt B15): a read ending within 0.6 s of it runs to the end
        seq.forEach((p, i) => {
          if (isImg(p.m) || !(seq.slice(i + 1).some((q) => q.m === p.m && q.in < p.out - 0.05) || order === "side")) return;
          const d = +p.m.duration, gap = d - p.out;
          if (gap > 0.001 && gap < 0.6) { p.len += gap / (p.speed || 1); p.out = d; }
        });
        len = seq.reduce((s, p) => s + p.len, 0);
        // ── 3) clips, with each piece's place ──
        const clips = [];
        let t = 0;
        seq.forEach((p) => {
          p.s = t;
          let c;
          if (isImg(p.m)) c = { mediaId: p.m.id, dur: +p.len.toFixed(3) };
          else {
            const fast = p.speed > 1.01;
            c = { mediaId: p.m.id, in: +p.in.toFixed(3), out: +p.out.toFixed(3), speed: p.speed, muted: fast, volume: fast ? 0 : 0.7 };
          }
          if (p === result && F.tIn && clips.length) { c.tIn = F.tIn; c.tDur = 0.6; }
          clips.push(c);
          t += p.len; p.e = t;
        });
        len = t;
        const at = (p) => (p && p.s != null ? p : null);

        // ── 4) the typed lines ──
        const texts = [];
        let l1End = 0;   // when line 1 leaves (line 2's chip waits for it when they share the lower middle)
        const firstWork = workP.find((p) => p.s != null) || null;
        const fadeOut = (dur, end) => (dur < len - 0.05 && end !== false ? { animOut: "fade", animOutLen: 0.25 } : {});
        // line 1
        const l1Span = (minEnd) => {
          // the start: from frame 1 to the end of the before (and product), at least `minEnd` s
          const head = [before, product].filter((p) => at(p) && p.s < 3);
          const e = head.length ? Math.max.apply(null, head.map((p) => p.e)) : 0;
          return Math.min(len, Math.max(minEnd, e));
        };
        if (L1) {
          const st = F.l1;
          if (st === "tiny" || st === "pink") {
            const W = wrapN(L1, 48, 680, 34, 800, 3, FONT, true);
            const d = Math.min(len, 2.2);
            texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: d, size: U(W.px), weight: 800, upper: true, lineH: 1.1, y: (400 + (W.lines.length - 1) * W.px * 0.55) / FH },
              st === "pink" ? { color: "#ff3d9a", strokeColor: "#ffffff", strokeW: 0.14, shadow: false } : { shOpacity: 0.55 }, fadeOut(d))));
          } else if (st === "block" || st === "block-top") {
            const W = wrapN(L1, 52, 840, 36, 600, 5, FONT);
            if (st === "block") {
              texts.push(text({ text: W.lines.join("\n"), start: 0, dur: len, size: U(W.px), weight: 600, lineH: 1.15, y: (1320 - (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.6 }));
            } else {
              // over the work that opens the video, gone before the tagged before and after
              const d = firstWork && order === "tags" ? Math.max(1.5, workP[workP.length - 1].e) : Math.min(len, 3.4);
              texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: Math.min(len, d), size: U(W.px), weight: 600, lineH: 1.15, y: (330 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.6 }, fadeOut(d))));
            }
          } else if (st === "serif") {
            const W = wrapN(L1, 64, 820, 44, 400, 2, SERIF);
            const d = Math.min(len - 0.3, 2.6);
            if (d > 0.4) texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0.3, dur: d, size: U(W.px), font: SERIF, weight: 400, lineH: 1.08, y: (480 + (W.lines.length - 1) * W.px * 0.54) / FH,
              shOpacity: 0.55, animIn: "type", animInLen: Math.min(0.9, d * 0.35) }, fadeOut(d + 0.3))));
          } else if (st === "pill") {
            const W = wrapN(L1, 54, 740, 36, 700, 2, FONT);
            const d = Math.min(len, Math.max(3, l1Span(3)));
            texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: d, size: U(W.px), weight: 700, lineH: 1.12, shadow: false, boxOn: true, boxColor: "#e5304f", boxOpacity: 1, boxRadius: 0.3,
              rotate: -6, y: (430 + (W.lines.length - 1) * W.px * 0.56) / FH }, fadeOut(d))));
          } else if (st === "question") {
            const W = wrapN(L1, 50, 780, 34, 600, 3, FONT);
            const d = l1Span(2.5);
            texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, y: (620 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.55 }, fadeOut(d))));
          } else if (st === "dark") {
            const W = wrapN(L1, 48, 780, 36, 500, 3, FONT);
            const d = l1Span(2.5);
            texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: d, size: U(W.px), weight: 500, lineH: 1.15, shadow: false, boxOn: true, boxColor: "#1c1c1e", boxOpacity: 0.78, boxRadius: 0.3,
              y: (380 + (W.lines.length - 1) * W.px * 0.58) / FH }, fadeOut(d))));
          } else if (st === "caps") {
            const W = wrapN(L1, 54, 820, 40, 800, 3, FONT, true);
            // over the before (in the product-first look, after the product)
            const s0 = order === "product" && at(before) ? before.s : 0;
            const e0 = at(before) ? Math.max(before.e, s0 + 2) : 2.2;
            const d = Math.min(len - s0, e0 - s0);
            l1End = s0 + d;
            texts.push(text(Object.assign({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 800, upper: true, lineH: 1.1, y: (1150 + (W.lines.length - 1) * W.px * 0.55) / FH, shOpacity: 0.65 }, fadeOut(d + s0))));
          } else if (st === "quiet") {
            const W = wrapN(L1, 52, 840, 36, 500, 2, FONT);
            texts.push(text({ text: W.lines.join("\n"), start: 0, dur: len, size: U(W.px), weight: 500, lineH: 1.15, y: (300 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.6 }));
          }
        }
        // the before / after tags (the tag look)
        const tag = (word, p, y) => {
          if (!at(p) || p.e - p.s < 0.5) return;   // too short to read: no tag (it would land on the wrong shot)
          const px = 52, w = widthOf(word, px, 600);
          texts.push(text({ text: word, start: p.s, dur: p.e - p.s, size: U(px), weight: 600, x: (PAD + 30 + w / 2) / FW, y: y / FH, shOpacity: 0.6 }));
        };
        if (order === "tags") { tag("before", before, 1170); tag("after", result, 1170); }
        // line 2
        if (L2) {
          const st = F.l2;
          const endP = closer && at(closer) ? closer : at(result) ? result : seq[seq.length - 1];
          if (st === "chip") {
            const W = wrapN(L2, 50, 680, 34, 700, 1, FONT);
            const P = order === "product" && at(product) ? product : firstWork;
            if (P) {
              // on the product only (line 1 comes after it, in the same place)
              const s0 = Math.max(P.s + Math.min(0.3, P.len * 0.2), P === product ? 0 : l1End + 0.1), d = Math.max(0.8, Math.min(2, P.e - s0));
              if (s0 < len - 0.5)
              texts.push(text({ text: W.lines[0], start: s0, dur: Math.min(d, len - s0), size: U(W.px), weight: 700, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.5,
                y: 1260 / FH, animIn: "pop", animInLen: 0.25, animOut: "fade", animOutLen: 0.2 }));
            }
          } else if (st === "answer") {
            const W = wrapN(L2, 56, 700, 40, 600, 2, FONT);
            const s0 = Math.max(0, Math.min(endP.s + Math.min(0.3, endP.len * 0.25), len - 1.2));
            texts.push(text({ text: W.lines.join("\n"), start: s0, dur: len - s0, size: U(W.px), weight: 600, lineH: 1.15, y: (1270 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.55, animIn: "fade", animInLen: 0.2 }));
          } else if (st === "end") {
            const W = wrapN(L2, 48, 700, 34, 700, 2, FONT);
            const s0 = Math.max(0, Math.min(endP.s + Math.min(0.2, endP.len * 0.2), len - 1.2));
            texts.push(text({ text: W.lines.join("\n"), start: s0, dur: len - s0, size: U(W.px), weight: 700, lineH: 1.12, y: (1250 + (W.lines.length - 1) * W.px * 0.56) / FH, shOpacity: 0.6, animIn: "fade", animInLen: 0.25 }));
          } else if (st === "after") {
            // under the "after" tag
            if (at(result)) {
              const W = wrapN(L2, 48, 700, 34, 600, 1, FONT), w = widthOf(W.lines[0], W.px, 600);
              texts.push(text({ text: W.lines[0], start: result.s, dur: result.e - result.s, size: U(W.px), weight: 600, x: (PAD + 30 + w / 2) / FW, y: 1240 / FH, shOpacity: 0.6 }));
            }
          } else {
            // low: small, on the product (when there is one, in the first seconds) else on the result
            const P = at(product) && order !== "spots" ? product : endP;
            const W = wrapN(L2, 48, 760, 34, 600, 1, FONT);
            const s0 = P.s, d = P === product ? Math.max(1.2, P.e - s0) : len - s0;
            texts.push(text({ text: W.lines[0], start: s0, dur: Math.min(d, len - s0), size: U(W.px), weight: 600, y: 1420 / FH, shOpacity: 0.6, animIn: "fade", animInLen: 0.2,
              animOut: P === product ? "fade" : null, animOutLen: 0.2 }));
          }
        }

        // ── 5) the side-by-side end: the before on the left, the result on the right, over the result's last moment ──
        const broll = [];
        let sideS = null;
        if (order === "side" && at(before) && at(result) && before.m !== result.m) {
          const sm = result.m;
          // as long as both clips have footage for (at most 2.2 s; under a second it is left out)
          const Z = Math.min(2.2, isImg(sm) ? 9 : result.out, isImg(before.m) ? 9 : +before.m.duration - before.in);
          if (Z >= 1) {
          // the result plays on: a second piece of it (or the same photo) after the cut, with the two halves over it
          const extra = isImg(sm) ? { mediaId: sm.id, dur: Z } : { mediaId: sm.id, in: result.out - Z, out: result.out, speed: 1, muted: true, volume: 0 };
          clips.push(extra);
          sideS = len; len += Z;
          broll.push(Object.assign({ mediaId: before.m.id, start: sideS, dur: Z, x: 0.25, y: 0.5, scale: 0.5, cell: { w: 0.5, h: 1 }, shape: "square", name: "the before" },
            isImg(before.m) ? {} : { in: before.in }));
          broll.push(Object.assign({ mediaId: sm.id, start: sideS, dur: Z, x: 0.75, y: 0.5, scale: 0.5, cell: { w: 0.5, h: 1 }, shape: "square", name: "the result" },
            isImg(sm) ? {} : { in: result.out - Z }));
          // a text on the result that ran to the end now runs to the new end
          texts.forEach((x) => { if (Math.abs(x.start + x.dur - sideS) < 0.05) x.dur = len - x.start; });
          }
        }

        // a line on screen for under 0.4 s can't be read (a very short last clip): left out, and said so
        const sliver = texts.filter((x) => x.dur < 0.4).length;
        for (let i = texts.length - 1; i >= 0; i--) if (texts[i].dur < 0.4) texts.splice(i, 1);
        const nWork = workP.length, fastest = workP.reduce((s, p) => Math.max(s, p.speed || 1), 1);
        const parts = [];
        if (at(before)) parts.push("before " + before.len.toFixed(1) + " s");
        if (at(product)) parts.push("product " + product.len.toFixed(1) + " s");
        if (nWork) parts.push("the work " + workP.reduce((s, p) => s + p.len, 0).toFixed(1) + " s" + (fastest > 1.05 ? " (up to " + fastest.toFixed(1) + "x)" : ""));
        if (at(result)) parts.push("result " + result.len.toFixed(1) + " s");
        if (closer) parts.push("product to close");
        if (sideS != null) parts.push("before and after side by side");
        return {
          clips: clips,
          texts: texts,
          overlays: [],
          broll: broll.length ? broll : undefined,
          sfx: [],
          // a song under it (the real ones all have one), only if the creator chose none; the question look keeps the clips' own sound
          music: F.music ? { query: F.music, gain: 0.5 } : undefined,
          summary: "Silent quick fix (" + F.name + "): " + n + " clip" + (n === 1 ? "" : "s") + ", " + parts.join(", ") + ", " + len.toFixed(1) + " s" +
            (L1 ? "; your line \"" + L1 + "\"" : "; no line typed") + (L2 ? ", and \"" + L2 + "\"" : "") +
            (dropped ? "; " + dropped + " clips left out (8 at most)" : "") + (sliver ? "; the last clip is too short to show your end line on" : "") +
            (n === 1 ? "; one clip, so its start is the before and its end the result" : "")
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
