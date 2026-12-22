/* ═══════════════════════════════════════════════════════════
   next/at/p03.js: Restoration (auto template progress-restore)
   Made from the progress research in ethlenos-dev (NO UPLOAD/autotemplate/examples/progress, RESEARCH-C C2
   "restoration" with its N2 "flip" and "Part 1 of N" formats, and RESEARCH-B B5 "result first"). Folder:
   examples/progress/P03-restoration. 5 of the 12 restoration videos studied were over 1M views (8.4M, 3.6M, 2.1M,
   1.5M, 1.3M); the biggest opens on the restored object working, then goes back to the rust.

   One old object brought back, filmed as several clips over days, usually silent. Add the clips in order: the old
   object first, the work, the finished piece last (or one long video of the whole job).
     - the finished object first, for about 2 seconds (the hook), then a hard cut back to the old object
     - the work in order, sped up (quiet stretches up to 8x; a very long clip becomes a few quick bits)
     - the finished object held at the end, at normal speed, matching the opener
     - the creator's typed object line ("1970s chair I found on the curb")
     - the flip look: their own typed prices ("Bought for $20", "Sold for $180"); the sold price shows as "$__" until
       the finished piece, then fills in. Prices come ONLY from typed lines; no sale price typed, no blank
     - the series look: their own typed "Part 1 of 3"
   If the creator talks in the first video, those words play at normal speed with calm captions; quiet stretches are
   sped up and muted. Nothing else is written on screen: no dates, no counts, no prices that weren't typed.
   No AI is asked, so it is free. Everything is plain editor clips, texts and one overlay, so all of it can be changed.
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
    const FONT = "Inter", SERIF = "DM Serif Display";
    const INK = "#141418", WARM = "#ffd84a";
    const PAD = 96;                 // keeps lines clear of the side buttons in the feed
    const MAX_ITEMS = 30;           // more than this: the first, the last and an even spread between
    const MIN_SINGLE = 20;          // one video alone must hold the whole job
    const MAX_LINE = 60;
    const MSG_NONE = "Add your clips first: the old object, the work, and the finished piece last.";
    const MSG_SHORT = "This template shows a restoration from the old object to the finished piece, so it needs the work too. Add your clips in order (the old object first, the finished piece last), or one longer video of at least 20 seconds, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // one line if it fits, else two balanced lines; the size shrinks (to min) until it fits
    function wrap2(t, px, maxW, min, weight, font) {
      const words = String(t).split(" ");
      for (; px >= min; px -= 2) {
        const wd = (s) => widthOf(s, px, weight, font);
        if (wd(t) <= maxW) return { lines: [t], px: px };
        let best = null;
        for (let k = 1; k < words.length; k++) {
          const a = words.slice(0, k).join(" "), b = words.slice(k).join(" "), m = Math.max(wd(a), wd(b));
          if (m <= maxW && (!best || m < best.m)) best = { m: m, lines: [a, b] };
        }
        if (best) return { lines: best.lines, px: px };
      }
      return { lines: [t], px: min };
    }
    // the creator's own line, tidied only (spaces, a stray dash); never reworded
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:-]+|[\s,;:-]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }
    // a text in this template's look: Inter, white, a soft shadow, no outline
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0.04, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.15 }, o);
    }

    /* ── the typed lines ──
       Any order. A line with a price and "sold / listed / selling / asking" is the sale; a line with a price (or
       "free") and "bought / paid / got it / found it / thrifted" is the buy; "Part 1", "Pt 2 of 3"
       is the part; the first other line is the object line, the next one the end line ("Available, DM me").
       One line with both ("Bought for $20, sold for $180") is split at the sale word. */
    const MONEY = /([$£€¥]\s?\d[\d,]*(?:\.\d+)?\s?k?|\d[\d,]*(?:\.\d+)?\s?k?\s?(?:[$£€¥]|dollars?|usd|bucks|pounds?|gbp|euros?|eur)\b|\bfree\b)/i;
    const SOLD = /\b(sold|selling|listed|listing|list it|asking|for sale|resold|flipped it for)\b/i;
    const BOUGHT = /\b(bought|paid|purchased|got it|got this|got her|got him|found (it|this|her|him)|cost|thrifted|picked (it |this )?up|rescued|saved|traded)\b/i;
    const PART = /^\s*(part|pt\.?|ep\.?|episode)\s*\d+/i;
    function readLines(raw) {
      const L = (Array.isArray(raw) ? raw : []).map((x) => tidy(x, MAX_LINE)).filter(Boolean);
      const r = { object: "", bought: "", sold: "", part: "", end: "" };
      L.forEach((s) => {
        if (!r.part && PART.test(s) && s.length <= 24) { r.part = s; return; }
        const m = MONEY.test(s), so = SOLD.exec(s);
        if (m && so && BOUGHT.test(s.slice(0, so.index)) && MONEY.test(s.slice(0, so.index)) && MONEY.test(s.slice(so.index)) && !r.bought && !r.sold) {
          r.bought = tidy(s.slice(0, so.index).replace(/[\s·|,;/→>-]+$/, ""), 30);
          r.sold = tidy(s.charAt(so.index).toUpperCase() + s.slice(so.index + 1), 30);
          return;
        }
        if (m && so && !r.sold) { r.sold = s; return; }
        if (m && !so && !r.bought && BOUGHT.test(s)) { r.bought = s; return; }
        if (!r.object) { r.object = s; return; }
        if (!r.end) r.end = s;
      });
      return r;
    }
    const amount = (s) => { const m = MONEY.exec(s || ""); const a = m ? m[1].trim() : ""; return a.charAt(0).toUpperCase() + a.slice(1); };
    // the sale line with its number held back: "Sold for $180" -> "Sold for $__"
    const blank = (s) => s.replace(MONEY, (a) => a.replace(/\d[\d,]*(?:\.\d+)?(?:\s?k\b)?/i, "__"));

    /* ── the looks ──
       Each is copied from one real restoration video (ref), or made plain. Places are pixels on the 1080 x 1920 frame.
       order:  result = the finished piece first (hook seconds), then the old object / before = the old object first
       beat:   how long the old object plays at normal speed before the work speeds up
       W:      about how many seconds the quiet work may take; maxSp its fastest speed
       hold:   how long the finished piece is held at the end; push: a slow push-in while it is held
       end:    hold / flash (a half-second look back at the old object, then the finished piece again) /
               corner (the old object in a small window in the corner over the held finished piece)
       line:   the object line: low (under the middle, all through) / bar (a black bar at the top, all through) /
               serif (big serif words in the middle over the opening) / chip (black words on a white chip over the
               opening) / top (small, at the top, over the opening) / mid (small, upper middle, over the opening) / none
       price:  stack (both lines at the top, the sale held back as $__ until the finished piece) / arrow (one
               "$20 → $180" line under the object line, all through) / split (the buy over the old object, the sale on
               the finished piece)
       part:   chip (a small white chip, top left) / warm (warm yellow words, top left, as series accounts do) / top
       cap / capY: the caption style and height, used only when the creator talks */
    const FORMATS = [
      { id: "result-first", name: "Result first", ref: "https://www.tiktok.com/@restoration.xeo/video/7650056720886009119",
        order: "result", hook: 2.0, beat: 1.4, W: 18, maxSp: 8, hold: 3.0, end: "hold", line: "low", lineY: 1390, price: "split", part: "chip", cap: "minimal", capY: 0.6 },
      { id: "title-bar", name: "Title bar", ref: "https://www.tiktok.com/@restorix0/video/7496874680029138198",
        order: "before", beat: 2.2, W: 20, maxSp: 8, hold: 3.0, end: "hold", line: "bar", lineY: 230, price: "split", part: "chip", cap: "minimal", capY: 0.68 },
      { id: "series", name: "Part series", ref: "https://www.tiktok.com/@oldtonew04/video/7427284819211586846",
        order: "before", beat: 2.0, W: 20, maxSp: 8, hold: 3.0, end: "hold", line: "bar", lineY: 200, price: "split", part: "warm", cap: "minimal", capY: 0.68 },
      { id: "flip", name: "Bought and sold", ref: "https://www.tiktok.com/@kyliekatich/video/7433499728656092462",
        order: "before", beat: 2.0, W: 18, maxSp: 8, hold: 3.4, end: "hold", line: "mid", lineY: 700, price: "stack", priceY: 250, part: "chip", cap: "minimal", capY: 0.66 },
      { id: "price-arrow", name: "Price under title", ref: "https://www.tiktok.com/@girlwithapowerdrill/video/7492457903442660654",
        order: "before", beat: 2.2, W: 18, maxSp: 8, hold: 3.2, end: "hold", line: "centre", lineY: 520, lineOn: "all", price: "arrow", part: "top", cap: "minimal", capY: 0.7 },
      { id: "serif-title", name: "Serif title", ref: "https://www.tiktok.com/@thefliphut/video/7571939173070834957",
        order: "before", beat: 2.4, W: 18, maxSp: 8, hold: 3.2, end: "hold", line: "serif", lineY: 960, price: "split", part: "top", cap: "classic", capY: 0.7 },
      { id: "white-chip", name: "White chip", ref: "https://www.tiktok.com/@mrfixitdiy/video/6840546935632399622",
        order: "before", beat: 2.6, W: 18, maxSp: 8, hold: 3.0, end: "hold", line: "chip", lineY: 1060, price: "split", part: "top", cap: "classic", capY: 0.72 },
      { id: "end-line", name: "Opening line", ref: "https://www.tiktok.com/@thefurnituredoctor/video/7213741170755702062",
        order: "before", beat: 2.6, W: 18, maxSp: 8, hold: 3.4, end: "hold", line: "mid", lineY: 620, price: "split", part: "top", cap: "minimal", capY: 0.7 },
      { id: "no-words", name: "No words", ref: "https://www.tiktok.com/@theselfcultivation/video/7648539896575151363",
        order: "before", beat: 1.6, W: 14, maxSp: 8, hold: 3.0, end: "hold", push: true, line: "none", price: "none", part: "chip", cap: null },
      { id: "fast-cuts", name: "Quick cuts", ref: "https://www.tiktok.com/@tysytube/video/7298429271356263712",
        order: "before", beat: 1.2, W: 12, maxSp: 12, cut: 1.1, hold: 2.6, end: "hold", line: "top", lineY: 250, price: "split", part: "chip", cap: "minimal", capY: 0.7 },
      { id: "look-back", name: "Look back", ref: "made",
        order: "result", hook: 2.0, beat: 1.4, W: 18, maxSp: 8, hold: 3.2, end: "flash", line: "low", lineY: 1390, price: "split", part: "chip", cap: "minimal", capY: 0.6 },
      { id: "then-corner", name: "Then in a corner", ref: "made",
        order: "result", hook: 2.0, beat: 1.4, W: 18, maxSp: 8, hold: 3.6, end: "corner", line: "top", lineY: 250, price: "split", part: "chip", cap: "minimal", capY: 0.66 }
    ];

    /* ── the creator's talk (first video only: it is the one transcribed) ──
       Runs of words with short gaps between them. Whisper invents a few words on silent footage, so the talk only
       counts when there are enough words for the video's length and they don't read like a song. */
    function talkRuns(words, dur) {
      const ws = (words || []).filter((w) => w && String(w.w || "").trim() && +w.e > +w.s);
      if (ws.length < 8) return null;
      const sec = Math.max(1, dur || ws[ws.length - 1].e);
      if (ws.length / sec < 0.6) return null;
      const ly = window.EthSpeech && window.EthSpeech.lyricsScore ? window.EthSpeech.lyricsScore(ws) : 0;
      if (ly >= 0.5) return null;
      const runs = [];
      ws.forEach((w) => {
        const r = runs[runs.length - 1];
        if (r && w.s - r.e < 1.2) { r.e = w.e; r.n++; } else runs.push({ s: w.s, e: w.e, n: 1 });
      });
      const keep = runs.filter((r) => r.n >= 3).map((r) => ({ s: Math.max(0, r.s - 0.25), e: Math.min(sec, r.e + 0.35) }));
      return keep.length ? keep : null;
    }

    // a stretch of a video split into talk (normal speed) and quiet parts
    function splitTalk(a, b, runs) {
      const out = [];
      let t = a;
      (runs || []).forEach((r) => {
        const s = Math.max(a, r.s), e = Math.min(b, r.e);
        if (e - s < 0.3) return;
        if (s > t) out.push({ a: t, b: s, talk: false });
        out.push({ a: Math.max(t, s), b: e, talk: true });
        t = e;
      });
      if (b > t) out.push({ a: t, b: b, talk: false });
      return out.filter((p) => p.b - p.a > 0.05);
    }

    T.add({
      id: "progress-restore", name: "Restoration", lane: "change", look: "talk",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "One old object brought back. The finished piece shows first, then the work in order, sped up, then the finished piece is held. Add your clips in the order you filmed them: the old object first, the finished piece last. Your own typed line names it; type your prices for the flip look or \"Part 1\" for a series.",
      steps: ["Add your clips in order: the old object first, the work, the finished piece last", "Type what it is, and your prices or part number if you want them", "Ethlenos opens on the finished piece, speeds up the quiet work and holds the result. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips of one object, in order: the old object first, the work, the finished piece last (or one video of the whole job, 20 seconds or more)",
          check: (m) => m.length >= 2 || (m.length === 1 && m[0].type === "video" && m[0].duration >= MIN_SINGLE),
          wait: (m) => m.length === 1 && m[0].type === "video" && !m[0].duration },
        { id: "end", say: "End on the finished piece and hold it still for 3 seconds: it opens the video too", tip: true },
        { id: "talk", say: "Talking is optional. If you talk in your first clip, those words keep their speed and get calm captions; quiet parts are sped up", tip: true },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "What it is, and your prices or part if you want", what: "lines", placeholder: "1970s chair I found on the curb\nBought for $20\nSold for $180\nPart 1 of 3",
        min: 0, max: 5, maxLen: MAX_LINE, open: true,
        note: "One line each. Your prices show only as you type them; the sold price stays hidden as $__ until the finished piece. Nothing you didn't type goes on screen." },
      formats: FORMATS,
      preview: "next/at/p03.mp4",
      poster: "next/at/p03.jpg",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        if (media.length === 1 && (media[0].type !== "video" || media[0].duration < MIN_SINGLE)) throw new Error(MSG_SHORT);
        let dropped = 0;
        if (media.length > MAX_ITEMS) {
          const keep = [];
          for (let k = 0; k < MAX_ITEMS; k++) keep.push(media[Math.round((k * (media.length - 1)) / (MAX_ITEMS - 1))]);
          dropped = media.length - MAX_ITEMS; media = keep;
        }
        const n = media.length, first = media[0], last = media[n - 1];
        const L = readLines(opt.labels);

        // the talk: only the first video is transcribed
        const talker = media.find((m) => m.type === "video");
        const runs = talker ? talkRuns(words, talker.duration) : null;

        // ── the finished piece: the hook (its last seconds) and the hold (the same shot, longer) ──
        const holdLen = F.hold;
        let hookC = null, holdC = [], lastWork = null;
        const hookLen = F.order === "result" ? F.hook || 2 : 0;
        if (last.type === "image") {
          if (hookLen) hookC = { mediaId: last.id, dur: hookLen };
          holdC = [{ mediaId: last.id, dur: holdLen }];
        } else {
          const D = last.duration;
          const hs = n === 1 ? Math.max(0, D - holdLen) : D > holdLen + 1.5 ? D - holdLen : 0;
          if (hookLen) { const b = Math.max(Math.min(D, hookLen), D - 0.3), a = Math.max(0, b - hookLen); hookC = { mediaId: last.id, in: a, out: b }; }
          holdC = [{ mediaId: last.id, in: hs, out: D }];
          if (hs > 0.8) lastWork = { m: last, a: 0, b: hs };
        }

        // ── the work: every clip before the last in order, then the start of the last one ──
        const work = [];
        media.slice(0, n === 1 ? 0 : n - 1).forEach((m) => work.push(m.type === "image" ? { m: m, img: true } : { m: m, a: 0, b: m.duration }));
        if (lastWork) work.push(lastWork);

        // the old object at normal speed first (the before beat), then the rest
        const beat = F.beat;
        const pieces = [];   // { m, a, b, talk } or { m, img }
        work.forEach((w, k) => {
          if (w.img) { pieces.push({ m: w.m, img: true, first: k === 0 }); return; }
          let a = w.a;
          if (k === 0) {
            const e = Math.min(w.b, a + beat);
            pieces.push({ m: w.m, a: a, b: e, talk: true, before: true });
            a = e;
          }
          if (w.b - a < 0.1) return;
          const own = runs && w.m === talker ? runs : null;
          splitTalk(a, w.b, own).forEach((p) => pieces.push({ m: w.m, a: p.a, b: p.b, talk: p.talk }));
        });

        // one speed for all the quiet work, so the job reads at one pace; capped per stretch so one long clip can't take over
        const quiet = pieces.filter((p) => !p.img && !p.talk);
        const quietSec = quiet.reduce((s, p) => s + (p.b - p.a), 0);
        const imgs = pieces.filter((p) => p.img).length;
        const budget = Math.max(3, F.W - imgs * 0.9);
        let sp = clamp(quietSec / budget, 1, F.maxSp);
        if (sp < 1.15) sp = 1;   // a little footage: it plays as filmed
        const cap = Math.max(1.6, Math.min(4.5, budget * 0.25)), CUT = F.cut || 0;

        const clips = [];
        let t = 0, oldAt = null;
        const push = (c, len) => { clips.push(c); t += len; };
        if (hookC) push(hookC, hookC.dur || hookC.out - hookC.in);
        const beforeAt = t;
        pieces.forEach((p) => {
          if (p.img) { const d = p.first ? Math.max(1.4, beat) : 0.9; if (p.first) oldAt = { m: p.m, at: 0 }; push({ mediaId: p.m.id, dur: d }, d); return; }
          const L0 = p.b - p.a;
          if (p.before) { if (!oldAt) oldAt = { m: p.m, at: p.a }; push({ mediaId: p.m.id, in: p.a, out: p.b }, L0); return; }
          if (p.talk) { push({ mediaId: p.m.id, in: p.a, out: p.b }, L0); return; }
          let shown = L0 / sp;
          if (shown < 0.35) return;   // a sliver between words: cut
          const s = sp, mute = s >= 2.5;
          // quick cuts: every stretch becomes short bits; a stretch still too long: a few evenly spread bits
          const pieceLen = CUT ? CUT : cap;
          if (shown > pieceLen * 1.05) {
            const k = CUT ? clamp(Math.round(Math.min(shown, cap) / CUT), 2, 5) : clamp(Math.ceil(shown / cap) + 1, 2, 4);
            const total = Math.min(shown, cap), rawEach = (total / k) * s;
            for (let j = 0; j < k; j++) {
              const a = p.a + ((L0 - rawEach) * j) / (k - 1);
              push({ mediaId: p.m.id, in: a, out: a + rawEach, speed: s, muted: mute }, rawEach / s);
            }
            return;
          }
          push(s > 1.01 ? { mediaId: p.m.id, in: p.a, out: p.b, speed: s, muted: mute } : { mediaId: p.m.id, in: p.a, out: p.b }, shown);
        });
        if (!oldAt) oldAt = { m: first, at: 0 };

        // ── the end: the finished piece held, in the format's way ──
        const holdAt = t;
        const holdDur = (c) => c.dur != null ? c.dur : c.out - c.in;
        const broll = [];
        if (F.end === "flash" && holdDur(holdC[0]) >= 1.6) {
          const h = holdC[0], d = holdDur(h), cut1 = 0.9;
          const a1 = h.dur != null ? { mediaId: h.mediaId, dur: cut1 } : { mediaId: h.mediaId, in: h.in, out: h.in + cut1 };
          const fl = oldAt.m.type === "image" ? { mediaId: oldAt.m.id, dur: 0.5 } : { mediaId: oldAt.m.id, in: oldAt.at, out: Math.min(oldAt.m.duration, oldAt.at + 0.5), muted: true };
          const a2 = h.dur != null ? { mediaId: h.mediaId, dur: d - cut1 + 0.4 } : { mediaId: h.mediaId, in: Math.max(h.in + cut1, h.out - (d - cut1 + 0.4)), out: h.out };
          holdC = [a1, fl, a2];
        }
        if (F.end === "corner") {
          const h = holdC[0];
          if (h.dur != null) h.dur += 0.8; else h.in = Math.max(0, h.in - 0.8);
        }
        holdC.forEach((c, k) => {
          const d = holdDur(c);
          if (F.push && k === holdC.length - 1) c.kf = { zoom: [[0, 1, "linear"], [d, 1.06, "linear"]] };
          push(c, d);
        });
        const len = t;
        if (F.end === "corner") {
          // the old object in a small window, top left, over the held finished piece
          const m = oldAt.m, ar = m.w && m.h ? m.w / m.h : 9 / 16, wFrac = 0.34;
          const scale = ar >= 1 ? wFrac : wFrac / ar;   // the overlay's size is its longer side as a share of the frame's width
          const hFrac = (wFrac / ar) * FW / FH;
          broll.push({ mediaId: m.id, start: holdAt + 0.4, dur: len - holdAt - 0.4, in: m.type === "video" ? oldAt.at : 0,
            x: (60 + (wFrac * FW) / 2) / FW, y: 170 / FH + hFrac / 2, scale: scale, shape: "original", name: "The old object" });
        }

        // ── the words: only the creator's typed lines ──
        const texts = [];
        const openEnd = F.order === "result" ? beforeAt + Math.min(beat, 2) : beat + 0.4;   // the opening: the hook, or the old object's beat
        const line = L.object;
        let lineBottom = 0;
        if (line && F.line !== "none") {
          const all = F.lineOn === "all" || F.line === "low" || F.line === "bar";
          const dur = all ? len : Math.max(2.2, openEnd), st = 0;
          if (F.line === "bar") {
            const W2 = wrap2(line, 52, FW - 2 * PAD, 36, 800);
            const lh = W2.px * 1.22, h = lh * W2.lines.length + 56;
            texts.push(text({ text: W2.lines.join("\n"), start: st, dur: dur, size: U(W2.px), weight: 800, shadow: false, strokeW: 0, boxOn: true, boxColor: "#000000", boxOpacity: 0.82, boxRadius: 0.12,
              y: (F.lineY) / FH, animIn: null }));
            lineBottom = F.lineY + h / 2;
          } else if (F.line === "serif") {
            const W2 = wrap2(line, 78, FW - 2 * PAD, 48, 400, SERIF);
            texts.push(text({ text: W2.lines.join("\n"), start: st, dur: dur, size: U(W2.px), font: SERIF, weight: 400, shOpacity: 0.6, y: F.lineY / FH, animIn: "fade", animInLen: 0.3, animOut: "fade", animOutLen: 0.3 }));
          } else if (F.line === "chip") {
            const W2 = wrap2(line, 50, FW - 2 * PAD - 80, 34, 700);
            texts.push(text({ text: W2.lines.join("\n"), start: st, dur: dur, size: U(W2.px), color: INK, shadow: false, strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.3,
              y: F.lineY / FH, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.25 }));
          } else {
            const st2 = { low: { px: 46, min: 32, w: 600 }, top: { px: 44, min: 30, w: 600, sh: 0.8 }, mid: { px: 48, min: 32, w: 600 }, centre: { px: 60, min: 38, w: 700 } }[F.line] || { px: 46, min: 32, w: 600 };
            const W2 = wrap2(line, st2.px, FW - 2 * PAD, st2.min, st2.w);
            texts.push(text({ text: W2.lines.join("\n"), start: st, dur: dur, size: U(W2.px), weight: st2.w, y: F.lineY / FH, shOpacity: st2.sh || 0.55, shBlur: st2.sh ? 0.4 : 0.3,
              animIn: all ? null : "fade", animOut: all ? null : "fade", animOutLen: 0.3 }));
            lineBottom = F.lineY + (W2.px * 1.2 * W2.lines.length) / 2;
          }
        }

        // the prices, only as typed
        const small = (s, start, dur, y, extra) => {
          const W2 = wrap2(s, 42, FW - 2 * PAD, 30, 600);
          return text(Object.assign({ text: W2.lines.join("\n"), start: start, dur: Math.max(0.5, dur), size: U(W2.px), weight: 600, y: y / FH, shOpacity: 0.8, shBlur: 0.4 }, extra || {}));
        };
        let priceShown = "";
        if (F.price !== "none" && (L.bought || L.sold)) {
          if (F.price === "stack") {
            // both at the top all through; the sale's number held back until the finished piece
            let y = F.priceY || 250;
            if (L.bought) { texts.push(small(L.bought, 0, len, y, { weight: 700 })); y += 66; }
            if (L.sold) {
              texts.push(small(blank(L.sold), 0, holdAt, y, { weight: 700, animIn: null }));
              texts.push(small(L.sold, holdAt, len - holdAt, y, { weight: 800, animIn: "pop", animInLen: 0.25 }));
            }
            priceShown = "stack";
          } else if (F.price === "arrow" && amount(L.bought) && amount(L.sold)) {
            const s = amount(L.bought) + " → " + amount(L.sold);
            texts.push(small(s, 0, len, Math.max(lineBottom + 70, (F.lineY || 520) + 110), { weight: 700 }));
            priceShown = "arrow";
          } else {
            // the buy over the old object, the sale on the finished piece
            // 0.180.0 (fuzz): both sit at y 1500, so the buy leaves before the sale comes in (short clips leave little room)
            const bDur = L.bought ? Math.min(Math.max(1.6, beat + 0.6), Math.max(0.6, holdAt + 0.3 - beforeAt - 0.05)) : 0;
            const sAt = L.bought ? Math.max(holdAt + 0.3, beforeAt + bDur + 0.05) : holdAt + 0.3;
            if (L.bought) texts.push(small(L.bought, beforeAt, bDur, 1500, { shadow: false, strokeW: 0, boxOn: true, boxColor: "#000000", boxOpacity: 0.6, boxRadius: 0.3 }));
            if (L.sold) texts.push(small(L.sold, sAt, len - sAt, 1500, { color: INK, shadow: false, strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.3, animIn: "pop", animInLen: 0.25 }));
            priceShown = "split";
          }
        }
        // the part, as typed, the whole video
        if (L.part) {
          const px = 38, w = widthOf(L.part, px, 700);
          if (F.part === "warm") texts.push(text({ text: L.part, start: 0, dur: len, size: U(46), weight: 800, color: WARM, strokeColor: "#000000", strokeW: 0.06, shadow: false,
            x: (PAD - 30 + widthOf(L.part, 46, 800) / 2) / FW, y: Math.max(330, lineBottom + 60) / FH, animIn: null }));
          else if (F.part === "top") texts.push(text({ text: L.part, start: 0, dur: len, size: U(px), weight: 600, y: 160 / FH, animIn: null }));
          else texts.push(text({ text: L.part, start: 0, dur: len, size: U(px), weight: 700, color: INK, shadow: false, strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.94, boxRadius: 0.35,
            x: (PAD - 30 + (w + px * 1.2) / 2) / FW, y: (F.line === "bar" || F.line === "top" ? Math.max(330, lineBottom + 60) : 170) / FH, animIn: null }));
        }
        // the end line (the creator's own: "Available, DM me"), on the held finished piece
        if (L.end && F.line !== "none") {
          const y = priceShown === "split" && L.sold ? 1400 : 1500;
          const endT = small(L.end, holdAt + 0.4, len - holdAt - 0.4, y, { weight: 600 });
          // a low object line still up there gives way to it (one line at a time in the same place)
          const ob = line && F.line === "low" ? texts[0] : null;
          if (ob && ob.start + ob.dur > endT.start) {
            const half = (tx) => (tx.size * FH / 420) * 0.6 * (String(tx.text).split("\n").length);
            if (Math.abs(ob.y * FH - y) < half(ob) + half(endT) + 12) { ob.dur = Math.max(0.5, endT.start - ob.start - 0.05); ob.animOut = "fade"; ob.animOutLen = 0.25; }
          }
          texts.push(endT);
        }

        // nothing starts at the very end or runs past it (a very short last clip leaves little hold)
        const shown = texts.filter((x) => x.start < len - 0.3).map((x) => Object.assign(x, { dur: Math.min(x.dur, len - x.start) }));

        return {
          clips: clips,
          texts: shown,
          broll: broll,
          overlays: [],
          sfx: [],
          captions: runs && F.cap ? { style: opt.capStyle || F.cap, y: F.capY } : undefined,
          summary: n + " clip" + (n === 1 ? "" : "s") + " in the order added" + (dropped ? " (" + dropped + " left out to keep it short)" : "") +
            (F.order === "result" ? ", the finished piece first" : "") + ", quiet work at " + (Math.round(sp * 10) / 10) + "x" + (runs ? ", talk kept at normal speed" : "") +
            (line ? ", line \"" + line + "\"" : ", no line typed") + (L.bought || L.sold ? ", prices as typed" : "") + (L.part ? ", \"" + L.part + "\"" : "")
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
