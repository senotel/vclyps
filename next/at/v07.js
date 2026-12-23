/* ═══════════════════════════════════════════════════════════
   next/at/v07.js: New drop reveal (auto template review-new-drop)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "6. New drop reveal"). Folder: examples/wave3/V07-new-drop-reveal. Goal: convert (launch-day sales for one new
   item), with a question at the end that brings comments and follows.

   The real ones (11 s to 96 s): the finished new thing first (cut open over a face, held to the lens), or the raw
   making first with the break-open saved for the end; a short making montage; then someone tasting or wearing it, or
   the item held still. Text is rare: a name, a "drops Friday" the shop typed, a "what should we make next?".
     - the clips, in the order filmed: how it's made (any number), the finished item, and (optional) someone trying it.
       The try clip is found by its sound: a last clip with talking in it, after a finished-item clip without
     - the making is sped up (muted when sped); the finished item and the try play at real speed with their sound
     - text: only the creator's typed lines: what it is, when or where to get it, and a question for the comments
       (any line ending in "?"). No fixed words at all
     - a song from the free library under it, kept low when someone talks, only if the creator chose none
   Speech is never transcribed and no AI is asked, so it is free.
   Everything is plain editor clips and texts (and one overlay of their own photo), so all of it can be changed by
   hand after.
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
    const FONT = "Inter", INK = "#141418";
    const MAX_CLIPS = 10, MAX_A = 90, MAX_W = 60, MAX_LEN = 30;
    const MSG_NONE = "Add your clips first: how it's made, then the finished new item.";
    const MSG_FEW = "This template shows the new item and how it's made, so it needs two clips or more: at least one of the making, then the finished item. Add them, then try again.";
    const MSG_PHOTOS = "This template needs at least one video (the making, or the finished item in your hand). Add one, then try again.";
    const MSG_SHORT = "Your clips are too short to show the new item. Film a few seconds of the making and of the finished item, then try again.";

    let ctx = null;
    function widthOf(t, px, weight) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + FONT + "\", system-ui, sans-serif";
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
    // wrapped into at most maxLines balanced lines no wider than maxW, shrinking to min; never drops a word
    function wrapN(t, px, maxW, min, weight, maxLines, upper) {
      const s = upper ? String(t).toUpperCase() : String(t);
      const words = s.split(" ").filter(Boolean);
      const greedy = (w, z) => {
        const out = []; let line = "";
        for (const x of words) { const test = line ? line + " " + x : x; if (line && widthOf(test, z, weight) > w) { out.push(line); line = x; } else line = test; }
        if (line) out.push(line);
        return out;
      };
      for (let z = px; z >= min; z -= 2) {
        if (words.some((x) => widthOf(x, z, weight) > maxW)) continue;
        const L = greedy(maxW, z);
        if (L.length > maxLines) continue;
        let lo = maxW * 0.4, hi = maxW;
        for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (greedy(mid, z).length <= L.length && !words.some((x) => widthOf(x, z, weight) > mid)) hi = mid; else lo = mid; }
        const B = greedy(hi, z);
        return { lines: B.length <= L.length ? B : L, px: z };
      }
      let z = min;
      while (z > 22 && words.some((x) => widthOf(x, z, weight) > maxW)) z -= 2;
      return { lines: greedy(maxW, z), px: z };
    }
    function text(o) {
      const r = Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.6, shBlur: 0.42, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
      // small plain text needs a tight, darker halo to stay readable on bright footage
      if (r.shadow && !r.boxOn && r.size < U(50)) { r.shOpacity = Math.max(r.shOpacity, 0.88); r.shBlur = Math.min(r.shBlur, 0.3); }
      return r;
    }
    const readS = (s) => clamp(0.9 + String(s).split(" ").filter(Boolean).length * 0.28, 2, 4.5);

    /* talking in a clip's sound (the try clip: someone tastes it and says what they think). The sound is given as
       loudness, 0 to 1 against the clip's loudest moment: talking has short quiet gaps between words and many
       starts; room tone, a mixer or a song is steady. null when it can't be read. */
    function voiced(pk, pps) {
      if (!pk || pk.length < pps * 1.2) return false;
      let quiet = 0, starts = 0, low = true;
      for (let i = 0; i < pk.length; i++) {
        const v = pk[i];
        if (v < 0.2) quiet++;
        if (low && v > 0.45) { starts++; low = false; } else if (v < 0.2) low = true;
      }
      const q = quiet / pk.length, rate = starts / (pk.length / pps);
      return q > 0.12 && q < 0.8 && rate >= 0.7;
    }
    async function peaksOf(ed, id) {
      if (!ed || typeof ed.peaks !== "function") return null;
      try { return await Promise.race([ed.peaks(id), new Promise((ok) => setTimeout(() => ok(null), 8000))]); } catch (e) { return null; }
    }
    // the quietest moment in [a, b] of a clip's sound (a gap between words, to start a talking piece on)
    function quietAt(pk, pps, a, b) {
      if (!pk || !(b > a)) return a;
      let bi = -1, bv = 2;
      for (let i = Math.max(0, Math.floor(a * pps)); i < Math.min(pk.length, Math.ceil(b * pps)); i++) {
        // the mean of a fifth of a second, so a single quiet sample in a word doesn't count
        let s = 0, c = 0; for (let k = i; k < Math.min(pk.length, i + Math.round(pps * 0.2)); k++) { s += pk[k]; c++; }
        const v = c ? s / c : 1;
        if (v < bv - 1e-6) { bv = v; bi = i; }
      }
      return bi < 0 ? a : bi / pps;
    }

    /* The looks. Each copies one real new-drop video (ref), or is made plain.
       order:   result-first (the item, the making, the try or the item again) / reveal-last (the making, the item held
                last) / plan (the item with the creator's own photo of the plan over it, the making, the item) /
                first-final (the making with the name on top, the final item with the when line on top) / tease (three
                close looks at the item, the making, the full item) / takes (the item and the making in turn) /
                one-take (the making as one fast run, the item at real speed) / ask (the item, two making shots, the
                item with the question) / calm (slow making with soft cuts, the item) / said (the item at real speed
                with its own talking first) / try-first (the try's reaction first)
       r0, r1:  seconds of the item at the start / at the end; m: seconds a making clip gets; maxSp: how fast it may run
       y:       the try's longest stretch; a / w / q: where the name line, the when line and the question go
       music:   a song's mood ("" keeps only the clips' own sound) */
    const FORMATS = [
      { id: "result-first", name: "Result first", ref: "https://www.tiktok.com/@brookibakehouse/video/7495556478359604496",
        order: "result-first", r0: 2.4, r1: 2.2, m: 1.4, maxSp: 4, y: 5, a: "top-small", w: "low", q: "end-top", music: "upbeat acoustic" },
      { id: "reveal-last", name: "Break-open last", ref: "https://www.tiktok.com/@brookibakehouse/video/7497489746688625937",
        order: "reveal-last", r0: 0, r1: 2.8, m: 1.5, maxSp: 6, y: 0, a: "hook-bold", w: "low", q: "end-top", music: "" },
      { id: "plan-vs-real", name: "Plan vs real", ref: "https://www.tiktok.com/@bellabelleshoes/video/7469812286597631262",
        order: "plan", r0: 2.6, r1: 2.2, m: 1.2, maxSp: 4, y: 4, a: "title", w: "low", q: "mid-upper", music: "upbeat pop" },
      { id: "first-vs-final", name: "Making to final", ref: "https://www.tiktok.com/@glowing_gallery/video/7297302601220115745",
        order: "first-final", r0: 0, r1: 3.2, m: 1.6, maxSp: 5, y: 4, a: "label-top", w: "label-top", q: "chip", music: "upbeat instrumental" },
      { id: "tease", name: "Tease, then reveal", ref: "https://www.tiktok.com/@its.greenroom/video/7086254240078875909",
        order: "tease", r0: 2.4, r1: 0, m: 1.2, maxSp: 4, y: 5, a: "box", w: "box", q: "small-box", music: "upbeat pop" },
      { id: "takes", name: "Item between steps", ref: "https://www.tiktok.com/@bellabelleshoes/video/7469812286597631262",
        order: "takes", r0: 1.2, r1: 2.0, m: 1.1, maxSp: 5, y: 4, a: "title", w: "low", q: "mid-upper", music: "upbeat pop" },
      { id: "one-take", name: "One fast take", ref: "https://www.tiktok.com/@brookibakehouse/video/7497489746688625937",
        order: "one-take", r0: 0, r1: 2.6, m: 6, maxSp: 8, y: 5, a: "top-small", w: "low", q: "end-top", music: "upbeat instrumental" },
      { id: "ask-next", name: "Ask what's next", ref: "https://www.tiktok.com/@brookibakehouse/video/7497489746688625937",
        order: "ask", r0: 2.0, r1: 3.2, m: 1.6, maxSp: 4, y: 4, a: "top-small", w: "low", q: "big", music: "calm acoustic" },
      { id: "said-first", name: "Your words first", ref: "https://www.tiktok.com/@brookibakehouse/video/7495556478359604496",
        order: "said", r0: 2.4, r1: 2.0, m: 1.3, maxSp: 4, y: 5, a: "top-small", w: "low", q: "end-top", music: "" },
      { id: "calm", name: "Calm studio", ref: "made",
        order: "calm", r0: 0, r1: 3.0, m: 2.2, maxSp: 2, y: 4, a: "end-pair", w: "end-pair", q: "end-top", music: "calm acoustic" },
      { id: "try-first", name: "Reaction first", ref: "made",
        order: "try-first", r0: 2.0, r1: 2.4, m: 1.3, maxSp: 4, y: 2.6, a: "top-small", w: "low", q: "end-top", music: "upbeat acoustic" }
    ];

    T.add({
      id: "review-new-drop", name: "New drop reveal", lane: "review", look: "talk",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Launch something new: the finished item up close, a quick look at how it's made, then someone trying it. Type what it is, when it's out and a question for the comments.",
      steps: ["Film how it's made (a few short clips), the finished item up close (cut open, held up, worn), and someone trying it if you can", "Type what it is, when or where to get it, and a question for the comments", "Ethlenos speeds up the making and builds the reveal. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in the order you filmed them: how it's made, then the finished item", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 2 },
        { id: "video", say: "At least one video", check: (m) => m.some((x) => x.type === "video") },
        { id: "try", say: "End with someone trying it and saying what they think, if you can: it plays with its sound. A photo of your sketch or plan can go with the making", tip: true },
        { id: "max", say: "Up to 10 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your lines (all optional)", what: "lines", placeholder: "Pistachio brownie cookie\nOut this Saturday\nWhat should we make next?", min: 0, max: 3, maxLen: MAX_A, open: true,
        note: "Line 1: what it is. Line 2: when or where to get it. A line ending in \"?\" is asked at the end. Only your words go on screen; leave it empty for none." },
      formats: FORMATS,
      preview: "next/at/v07.mp4?v=w3",
      poster: "next/at/v07.jpg?v=w3",
      _voiced: voiced,
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        const pps = (ed && +ed.peaksPerSec) || 50;
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        if (media.length < 2) throw new Error(MSG_FEW);
        let dropped = 0;
        // more than 10: the making in the middle gives way (the finished item and the try are the last two)
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS - 2).concat(media.slice(-2)); }
        const n = media.length;
        const isImg = (m) => m.type === "image";
        const D = (m) => (isImg(m) ? Infinity : +m.duration);
        const edge = (m) => (isImg(m) ? 0 : Math.min(0.1, D(m) * 0.05));

        // ── the typed lines: a line ending in "?" is the question; the others, in order, the name and the when ──
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)).filter((x) => x.trim()) : [];
        const said = (s) => (T.keepSaid ? T.keepSaid(s, [], typed) : s);
        let Q = "", rest = [];
        typed.forEach((x) => { if (/\?\s*$/.test(x.trim()) && !Q) Q = x; else rest.push(x); });
        Q = said(tidy(Q, MAX_A));
        const NAME = said(tidy(rest[0], MAX_A)), WHEN = said(tidy(rest[1], MAX_W));

        // ── 1) the roles: the making, the finished item, the try ──
        const pk = {};
        for (const m of media) if (!isImg(m)) pk[m.id] = await peaksOf(ed, m.id);
        const talk = (m) => !!m && !isImg(m) && D(m) >= 1.5 && voiced(pk[m.id], pps);
        const last = media[n - 1], prev = media[n - 2];
        // talking on every video: the creator talks all through (no separate try); otherwise a last clip with talking is
        // the try, as long as there is a making clip before the finished item
        const vids = media.filter((m) => !isImg(m));
        const allTalk = vids.length >= 2 && vids.every(talk);
        const hasTry = n >= 3 && !allTalk && talk(last);
        const R = hasTry ? prev : last, Y = hasTry ? last : null;
        const M = media.slice(0, n - (hasTry ? 2 : 1));
        const plan = M.find(isImg) || null;
        const rTalks = talk(R);

        // ── 2) pieces ──
        // one piece: "start" / "end" of a window at real speed, or "mid" (the middle, sped up to fit, up to maxSp)
        function piece(m, want, where, w, maxSp, role) {
          if (isImg(m)) return want >= 0.3 ? { m: m, len: want, speed: 1, role: role } : null;
          const a = w[0], b = w[1], avail = Math.max(0, b - a);
          if (avail < 0.3 || want < 0.3) return null;
          if (where === "start") { const L = Math.min(want, avail); return { m: m, in: a, out: a + L, speed: 1, len: L, role: role }; }
          if (where === "end") { const L = Math.min(want, avail); return { m: m, in: b - L, out: b, speed: 1, len: L, role: role }; }
          const use = Math.min(avail, Math.max(want, avail * 0.8));
          let sp = clamp(use / want, 1, maxSp);
          const foot = Math.min(avail, want * sp);
          sp = Math.max(1, foot / want);
          const st = a + (avail - foot) / 2;
          return { m: m, in: st, out: st + foot, speed: +sp.toFixed(3), len: foot / sp, role: role };
        }
        const full = (m) => [edge(m), isImg(m) ? Infinity : D(m) - edge(m)];
        const order = F.order;
        // the finished item: its start (the hook) and its end (a later moment), never the same footage twice
        const rd = isImg(R) ? Infinity : D(R) - 2 * edge(R);
        const both = ["result-first", "plan", "takes", "ask", "said", "try-first"].indexOf(order) >= 0;
        let r0 = F.r0, r1 = F.r1;
        if (both && !isImg(R) && rd < r0 + r1 + 0.3) { const k = Math.max(0, rd - 0.3) / Math.max(0.1, r0 + r1); r0 *= k; r1 *= k; }
        let rStart = null, rEnd = null;
        if (order === "said" && rTalks) {
          // the item at real speed with the creator's own words over it, up to 5 s, ending in a gap between words
          const d = D(R), want = Math.min(5, d - edge(R));
          const cut = quietAt(pk[R.id], pps, Math.max(edge(R) + 1.5, want - 1.2), Math.min(d - edge(R), want + 0.2));
          rStart = piece(R, cut - edge(R), "start", full(R), 1, "item");
          r1 = Math.min(r1, Math.max(0, d - edge(R) - (rStart ? rStart.out : 0) - 0.1));
        } else if (r0 > 0) rStart = piece(R, r0, "start", full(R), 1, "item");
        if (r1 > 0) rEnd = piece(R, r1, "end", [rStart && !isImg(R) ? rStart.out : edge(R), full(R)[1]], 1, "item-end");
        // the making: each clip's middle, sped up to fit
        const making = (per, maxSp) => M.map((m) => isImg(m) ? (m === plan && order === "plan" ? null : piece(m, Math.min(per, 1.2), "", null, 1, "make")) : piece(m, per, "mid", full(m), maxSp, "make")).filter(Boolean);
        let mk = [];
        if (order === "one-take") {
          // one fast run: the whole making in about F.m seconds, every clip at the same speed
          const vids = M.filter((m) => !isImg(m)), foot = vids.reduce((s, m) => s + (full(m)[1] - full(m)[0]) * 0.9, 0);
          const sp = clamp(foot / F.m, 1, F.maxSp);
          M.forEach((m) => {
            if (isImg(m)) { mk.push({ m: m, len: 0.6, speed: 1, role: "make" }); return; }
            const w = full(m), use = (w[1] - w[0]) * 0.9, st = w[0] + (w[1] - w[0] - use) / 2;
            if (use / sp >= 0.25) mk.push({ m: m, in: st, out: st + use, speed: +sp.toFixed(3), len: use / sp, role: "make" });
          });
        } else if (order === "ask") {
          // the two longest making clips, in their own order
          const pick = M.filter((m) => !isImg(m)).slice().sort((a, b) => D(b) - D(a)).slice(0, 2);
          mk = M.filter((m) => pick.indexOf(m) >= 0).map((m) => piece(m, F.m, "mid", full(m), F.maxSp, "make")).filter(Boolean);
        } else {
          // more making than fits: each clip gets less (at least 0.8 s)
          const per = clamp(Math.min(F.m, 14 / Math.max(1, M.length)), 0.8, F.m);
          mk = making(per, F.maxSp);
        }
        // the reveal-last look: the first making shot at real speed (the hook is the raw work)
        if (order === "reveal-last" && mk.length && !isImg(mk[0].m)) {
          const m0 = mk[0].m, w = full(m0);
          const p0 = piece(m0, 1.8, "start", w, 1, "make");
          if (p0) mk[0] = p0;
        }
        /* the try: from just before the talking starts (the verdict is what matters), up to F.y seconds; when the talking
           runs longer, it ends in a gap between words. The reaction-first look takes its first F.y seconds of talk. */
        let yP = null;
        if (Y && F.y > 0) {
          const e = D(Y) - edge(Y), p = pk[Y.id];
          let st = edge(Y);
          if (p) {
            const w = Math.max(1, Math.round(pps * 0.1));
            for (let i = 0; i + w <= p.length; i++) {
              let s = 0; for (let k = i; k < i + w; k++) s += p[k];
              if (s / w > 0.35) { st = clamp(i / pps - 0.4, edge(Y), Math.max(edge(Y), e - 1.5)); break; }
            }
          }
          let en = Math.min(e, st + F.y);
          if (en < e - 0.05) en = quietAt(p, pps, Math.max(st + 0.8, en - 1.0), en);
          if (en - st >= 0.8) yP = { m: Y, in: st, out: en, speed: 1, len: en - st, role: "try" };
        }
        // the tease: three close looks at the item (zoomed in, never the whole thing), from its start
        const teases = [];
        if (order === "tease") {
          const spots = [[0.22, -0.14], [-0.24, 0.1], [0.08, 0.26]];
          const w = full(R);
          spots.forEach((sp, i) => {
            const p = isImg(R) ? { m: R, len: 0.8, speed: 1 } : piece(R, 0.8, "start", [w[0] + Math.min(i * 0.9, Math.max(0, rd - 0.9)), w[1]], 1, "tease");
            if (p) { p.role = "tease"; p.zoom = 1.9; p.tx = sp[0]; p.ty = sp[1]; teases.push(p); }
          });
        }

        // ── 3) the order on the timeline ──
        let seq = [];
        const yOrEnd = yP ? [rEnd, yP] : [rEnd];
        if (order === "result-first") seq = [rStart].concat(mk, yP ? [yP] : [rEnd]);
        else if (order === "reveal-last") seq = mk.concat([rEnd]);
        else if (order === "plan") seq = [rStart].concat(mk, yOrEnd);
        else if (order === "first-final") seq = mk.concat(yOrEnd);
        else if (order === "tease") seq = teases.concat(mk, [rStart], yP ? [yP] : []);
        else if (order === "takes") {
          // the item between the making steps: a piece of the item after every making clip, from later and later in it
          const k = Math.min(mk.length, 4), w = full(R), bits = [];
          for (let i = 0; i < k; i++) {
            const a = (rStart && !isImg(R) ? rStart.out : w[0]) + (isImg(R) ? 0 : Math.max(0, rd - (rStart ? rStart.len : 0) - (rEnd ? rEnd.len : 0)) * (i / Math.max(1, k)));
            bits.push(isImg(R) ? { m: R, len: 0.9, speed: 1, role: "item" } : piece(R, 0.9, "start", [a, rEnd ? rEnd.in : w[1]], 1, "item"));
          }
          seq = [rStart];
          mk.forEach((p, i) => { seq.push(p); if (i < k - 1 && bits[i]) seq.push(bits[i]); });
          seq = seq.concat(yOrEnd);
        }
        else if (order === "one-take") seq = mk.concat(yOrEnd);
        else if (order === "ask") seq = [rStart].concat(mk, yP ? [yP] : [], [rEnd]);
        else if (order === "said") seq = [rStart].concat(mk, yP ? [yP] : [rEnd]);
        else if (order === "calm") seq = mk.concat(yOrEnd);
        else seq = (yP ? [yP] : []).concat([rStart], mk, [rEnd]);   // try-first
        seq = seq.filter(Boolean);
        // two pieces of the same photo can't sit side by side (it would look like one long still)
        seq = seq.filter((p, i) => !(i && isImg(p.m) && seq[i - 1].m === p.m && !p.zoom && !seq[i - 1].zoom));
        let len = seq.reduce((s, p) => s + p.len, 0);
        if (len > MAX_LEN) {
          // too long: the making gives way (sped up more, then cut shorter), never the item or the try
          const mkIn = seq.filter((p) => p.role === "make");
          const fl = mkIn.reduce((s, p) => s + p.len, 0), over = len - MAX_LEN;
          const k = Math.max(0.2, (fl - over) / Math.max(0.1, fl));
          mkIn.forEach((p) => {
            const want = p.len * k;
            if (isImg(p.m)) { p.len = want; return; }
            const foot = p.out - p.in, sp = Math.min(F.maxSp, Math.max(p.speed, foot / want)), f2 = Math.min(foot, want * sp);
            p.in = p.in + (foot - f2) / 2; p.out = p.in + f2; p.speed = +sp.toFixed(3); p.len = f2 / sp;
          });
          len = seq.reduce((s, p) => s + p.len, 0);
        }
        if (len < 2 || !seq.some((p) => p.m === R)) throw new Error(MSG_SHORT);

        // re-audit 2026-12-22: a clip read again later (the item's start and end, the teases, the item between steps) never
        // stops a read just short of its end first (the fast export aborts then, app-hunt B15): such a read runs to the end
        seq.forEach((p, i) => {
          if (isImg(p.m) || !seq.slice(i + 1).some((q) => q.m === p.m && (isImg(q.m) || q.in < p.out - 0.05))) return;
          const gap = +p.m.duration - p.out;
          if (gap > 0.001 && gap < 0.6) { p.len += gap / (p.speed || 1); p.out = +p.m.duration; }
        });
        // ── 4) clips ──
        const clips = [];
        let t = 0;
        seq.forEach((p, i) => {
          p.s = t;
          let c;
          if (isImg(p.m)) c = { mediaId: p.m.id, dur: +p.len.toFixed(3), kf: { zoom: [[0, 1, "linear"], [+p.len.toFixed(3), 1.05, "linear"]] } };
          else {
            const fast = p.speed > 1.01;
            c = { mediaId: p.m.id, in: +p.in.toFixed(3), out: +p.out.toFixed(3), speed: p.speed, muted: fast, volume: fast ? 0 : p.role === "try" || (p.role === "item" && rTalks) ? 1 : 0.7 };
          }
          if (p.zoom) { c.zoom = p.zoom; c.tx = p.tx; c.ty = p.ty; }
          // the item held at the end: a slow push in (the break-open look)
          if (p === rEnd && order === "reveal-last" && !isImg(p.m) && p.len > 1.4) c.kf = { zoom: [[0, 1, "linear"], [+p.len.toFixed(3), 1.08, "linear"]] };
          if (order === "calm" && i > 0) { c.tIn = "fade"; c.tDur = 0.4; }
          clips.push(c);
          t += p.len; p.e = t;
        });
        len = t;
        const at = (p) => (p && p.s != null ? p : null);
        const lastP = seq[seq.length - 1];
        // the closing piece (where the when line and the question go): the last piece, but at least the last 2.2 s
        const endS = Math.max(0, Math.min(lastP.s + Math.min(0.3, lastP.len * 0.2), len - 2.2));

        // ── 5) the typed lines ──
        const texts = [], broll = [];
        const fade = (end) => (end < len - 0.05 ? { animOut: "fade", animOutLen: 0.25 } : {});
        const first = seq[0];
        const openEnd = Math.min(len, Math.max(readS(NAME || "x"), first.e));
        let nameEnd = 0;
        if (NAME) {
          const st = F.a;
          if (st === "top-small") {
            // small, near the top, over the opening (not over the creator's own talking in the said look)
            if (!(order === "said" && rTalks)) {
              const W = wrapN(NAME, 50, 820, 34, 600, 2), d = Math.min(openEnd, Math.max(2.2, readS(NAME)), endS);
              if (d >= 0.8) { nameEnd = d; texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, y: (300 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.72 }, fade(d)))); }
            }
          } else if (st === "hook-bold") {
            const W = wrapN(NAME, 56, 820, 38, 800, 3), d = Math.min(len - 1, Math.max(2.2, readS(NAME)));
            nameEnd = d;
            texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: d, size: U(W.px), weight: 800, lineH: 1.08, y: (640 + (W.lines.length - 1) * W.px * 0.54) / FH, shOpacity: 0.72 }, fade(d))));
          } else if (st === "title") {
            const W = wrapN(NAME, 52, 860, 36, 600, 2), d = Math.min(len - 1, Math.max(2.2, readS(NAME)), endS);
            nameEnd = d;
            if (d >= 0.8) texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, y: (480 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.72 }, fade(d))));
          } else if (st === "label-top") {
            // over the making, on top, until the final item (then the when line takes its place)
            const fin = seq.find((p) => p.role === "item-end" || p.role === "item");
            const d = Math.max(1.6, Math.min(fin ? fin.s : len, len - 1.2));
            nameEnd = d;
            const W = wrapN(NAME, 54, 840, 36, 700, 2);
            texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: d, size: U(W.px), weight: 700, lineH: 1.1, y: (250 + (W.lines.length - 1) * W.px * 0.56) / FH, shOpacity: 0.72 }, fade(d))));
          } else if (st === "box") {
            // in a soft blue box, over the close looks (the hook)
            const W = wrapN(NAME, 50, 760, 34, 800, 3, true), d = Math.min(len - 1, Math.max(2.4, teases.filter(at).reduce((x, p) => Math.max(x, p.e), 0), readS(NAME)));
            nameEnd = d;
            texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: d, size: U(W.px), weight: 800, upper: true, lineH: 1.12, shadow: false, boxOn: true, boxColor: "#3e6fd6", boxOpacity: 0.86, boxRadius: 0.25,
              y: (760 + (W.lines.length - 1) * W.px * 0.58) / FH }, fade(d))));
          }
          // end-pair: shown with the when line at the end (below)
        }
        // the plan photo over the opening item, top right, as in the sketch-vs-real look
        if (order === "plan" && plan && at(rStart)) {
          broll.push({ mediaId: plan.id, start: rStart.s, dur: Math.max(0.6, rStart.len), x: 0.7, y: 0.62, scale: 0.36, cell: { w: 0.36, h: 0.36 }, shape: "square", name: "your plan" });
        }
        // the when line and the question, on the closing piece (never under the name in the same place)
        const W0 = Math.max(endS, F.w === "label-top" || F.w === F.a ? nameEnd + (F.w === F.a ? 0.1 : 0) : 0);   // re-audit 2026-12-22: in the same place, after the name
        if (F.w === "end-pair" && (NAME || WHEN)) {
          const s0 = endS, L1 = NAME ? wrapN(NAME, 54, 840, 38, 600, 2) : null, L2 = WHEN ? wrapN(WHEN, 46, 760, 32, 500, 2) : null;
          if (L1) texts.push(text({ text: L1.lines.join("\n"), start: s0, dur: len - s0, size: U(L1.px), weight: 600, lineH: 1.12, y: (1230 - (L1.lines.length - 1) * L1.px * 0.56) / FH, shOpacity: 0.72, animIn: "fade", animInLen: 0.3 }));
          if (L2) texts.push(text({ text: L2.lines.join("\n"), start: s0 + 0.3, dur: len - s0 - 0.3, size: U(L2.px), weight: 500, lineH: 1.15, y: (1330 + (L2.lines.length - 1) * L2.px * 0.58) / FH, shOpacity: 0.72, animIn: "fade", animInLen: 0.3 }));
        } else if (WHEN) {
          const st = F.w, d = len - W0;
          if (d >= 0.5) {
            if (st === "label-top") {
              const W = wrapN(WHEN, 54, 840, 36, 700, 2);
              texts.push(text({ text: W.lines.join("\n"), start: W0, dur: d, size: U(W.px), weight: 700, lineH: 1.1, y: (250 + (W.lines.length - 1) * W.px * 0.56) / FH, shOpacity: 0.72, animIn: "fade", animInLen: 0.2 }));
            } else if (st === "box") {
              const W = wrapN(WHEN, 54, 820, 36, 800, 2, true);
              texts.push(text({ text: W.lines.join("\n"), start: W0, dur: d, size: U(W.px), weight: 800, upper: true, lineH: 1.12, shadow: false, boxOn: true, boxColor: "#3e6fd6", boxOpacity: 0.86, boxRadius: 0.25,
                y: (760 + (W.lines.length - 1) * W.px * 0.58) / FH, animIn: "pop", animInLen: 0.25 }));
            } else {
              const W = wrapN(WHEN, 52, 820, 36, 600, 2);
              texts.push(text({ text: W.lines.join("\n"), start: W0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, y: (1390 - (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.8, shBlur: 0.45, animIn: "fade", animInLen: 0.25 }));
            }
          }
        }
        if (Q) {
          const st = F.q, s0 = Math.max(endS, nameEnd && (st === "mid-upper" || st === "end-top") ? Math.min(nameEnd, len - 1.2) : 0), d = len - s0;
          if (d >= 0.5) {
            if (st === "big") {
              const W = wrapN(Q, 58, 820, 38, 700, 3);
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 700, lineH: 1.1, y: (820 + (W.lines.length - 1) * W.px * 0.55) / FH, shOpacity: 0.72, animIn: "fade", animInLen: 0.3 }));
            } else if (st === "mid-upper") {
              const W = wrapN(Q, 54, 820, 36, 600, 3);
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, y: (560 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.72, animIn: "fade", animInLen: 0.25 }));
            } else if (st === "chip") {
              // the one standout: a small red chip low in the middle
              const W = wrapN(Q, 48, 820, 34, 700, 2);
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 700, lineH: 1.12, shadow: false, boxOn: true, boxColor: "#e5304f", boxOpacity: 1, boxRadius: 0.45,
                y: (1230 - (W.lines.length - 1) * W.px * 0.56) / FH, animIn: "pop", animInLen: 0.25 }));
            } else if (st === "small-box") {
              const W = wrapN(Q, 42, 680, 30, 700, 3);
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 700, lineH: 1.15, shadow: false, boxOn: true, boxColor: "#3e6fd6", boxOpacity: 0.86, boxRadius: 0.3,
                y: (1100 + (W.lines.length - 1) * W.px * 0.58) / FH, animIn: "fade", animInLen: 0.25 }));
            } else {
              const W = wrapN(Q, 54, 860, 36, 600, 3);
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, y: (440 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.72, animIn: "fade", animInLen: 0.25 }));
            }
          }
        }
        for (let i = texts.length - 1; i >= 0; i--) if (texts[i].dur < 0.4) texts.splice(i, 1);

        const nMake = seq.filter((p) => p.role === "make").length;
        const fastest = seq.reduce((s, p) => Math.max(s, p.speed || 1), 1);
        const notes = [];
        if (Y && !yP) notes.push(order === "reveal-last" ? "this look ends on the item, so the try clip is left out" : "the try clip is too short to use");
        if (Y && yP) notes.push("your last clip has talking, so it plays as the try, with its sound");
        if (order === "plan" && !plan) notes.push("no photo of a plan or sketch added, so none is shown over the item");
        if (order === "said" && !rTalks) notes.push("no talking over the finished item, so it opens on the item");
        if (order === "tease" && isImg(R)) notes.push("the item is a photo, so the close looks are of the photo");
        if (dropped) notes.push(dropped + " making clip" + (dropped === 1 ? "" : "s") + " left out (10 at most)");
        if (!typed.length) notes.push("no lines typed, so there are no words on screen");
        return {
          clips: clips,
          texts: texts,
          overlays: [],
          broll: broll.length ? broll : undefined,
          sfx: [],
          music: F.music ? { query: F.music, gain: yP || rTalks ? 0.15 : 0.4 } : undefined,
          summary: "New drop reveal (" + F.name + "): " + n + " clip" + (n === 1 ? "" : "s") + ", " + nMake + " making shot" + (nMake === 1 ? "" : "s") +
            (fastest > 1.05 ? " (sped up to " + fastest.toFixed(1) + "x)" : "") + ", the finished item" + (yP ? " and the try" : "") + ", " + len.toFixed(1) + " s" +
            (NAME ? "; \"" + NAME + "\"" : "") + (WHEN ? ", \"" + WHEN + "\"" : "") + (Q ? ", and your question \"" + Q + "\"" : "") + (notes.length ? "; " + notes.join("; ") : "")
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
