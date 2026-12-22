/* ═══════════════════════════════════════════════════════════
   next/at/t06.js: My picks (auto template talk-my-picks)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "12. My top spots / picks"). Folder: examples/wave3/T06-my-picks. Goal: follows (local know-how: the owner's own
   picks, the places or the tools they rate, saved and shared, so the viewer comes back for the next list).

   The real ones (a city food guide at 1.2M, a taco lover at 1.1M with 1,433 comments, a travel eater at 201K, a
   tradesman's van at 48.5K) are one clip per pick: the name big in the upper left with a small "📍 area" line under
   it, or a white address line, or no text at all over a taste to camera. A title line opens it ("places you can't
   miss"), sometimes over a first shot of the town sign or the whole van; some end back on that first place.
   This is not a ranking: there are no numbers, no scores and no winner, only the creator's own picks in their order.
     - the clips (or photos), in the order added, are the picks; one more clip first opens it under the title, one
       more after them closes it
     - text: only what the creator typed, exactly as typed. Line 1 is the title; each line after it is one pick, its
       name and, after a dash, where it is ("Mill Lane Bakery - Old Town"); a last line ending in "?" ("what did I miss?")
       shows at the end. Nothing is added: no number, no address, no logo, no "follow"
     - the music looks put a song from the free library under muted clips; the others keep each clip's own sound
       (talking at each place), and use the whole clip
   No AI and no speech, so it is free. Everything is plain editor clips and texts, editable after.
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
    const FONT = "Inter", COND = "Oswald", SERIF = "DM Serif Display";
    const WHITE = "#ffffff", INK = "#141418", YELLOW = "#ffd84a";
    const PIN = "\uD83D\uDCCD";
    const MAX_PICKS = 9, MAX_LINES = 11, LINE_LEN = 70, MAX_MEDIA = 12;
    const MSG_TYPE = "Type your picks first: your title on line 1, then one pick on each line after it (at least two).";
    const MSG_TWO = "Type at least two picks under your title, one per line, in the order of your clips.";
    const MSG_CLIPS = "Add a clip or photo for each pick (at least two), in the same order as your typed picks, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // the creator's line as typed: spaces tidied, nothing else changed
    const tidy = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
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
      let z = min;
      while (z > 22 && words.some((x) => widthOf(x, z, weight, font) > maxW)) z -= 2;
      return { lines: greedy(maxW, z), px: z };
    }
    function text(o) {
      return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.6, shBlur: 0.35, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: null }, o);
    }
    // seconds to read a line (the title): a short one 1.8 s, a long one up to 3.6 s
    const readT = (s) => clamp(0.9 + String(s).split(" ").filter(Boolean).length * 0.3, 1.8, 3.6);
    // "Mill Lane Bakery - Old Town": the name, and where it is (only when typed after a dash or a bar)
    function split(line) {
      const m = /^(.*?\S)\s+[-–—|]\s+(\S.*)$/.exec(line);
      if (!m) return { name: line.replace(/^[-–—|]\s*/, "").trim(), where: "" };
      return { name: m[1].trim(), where: m[2].trim() };
    }

    /* The looks. Each copies one real "my top spots" video (ref), or is made plain. Places are pixels on 1080 x 1920.
       sound:  music (the clips muted, a song under them: per seconds a pick) | own (each clip's own sound, the whole clip up
               to max seconds)
       title:  how line 1 looks: plain (white, top) | big (giant condensed CAPS, middle) | chip (white chip, top) |
               serif (big serif, yellow or white) | small (a quiet line) ; tY its middle (px), tPx its size
       lab:    how each pick looks: pin (big condensed name upper left, "📍 where" under it) | line (plain white lines at
               the top: the name, where under it) | chip (a white chip: the name, where under it) | low (white name low left, where under it) | box (a coloured box, low) | serif (a serif
               line, centred low) | corner (a small chip, top left) | none ; nY (its top), nPx its size, where (show it)
       hold:   the name stays the whole clip (else nHold seconds); ask: the typed "?" line at the end; music: the song's mood */
    const FORMATS = [
      { id: "name-pin", name: "Name and pin", ref: "https://www.tiktok.com/@wanderingelsewhere_/video/7610312677533027605",
        sound: "music", per: 3.0, title: "plain", tY: 860, tPx: 76, lab: "pin", nY: 470, nPx: 104, where: true, hold: true, ask: true, music: "upbeat acoustic" },
      { id: "big-title", name: "Big title", ref: "https://www.tiktok.com/@wanderingelsewhere_/video/7610312677533027605",
        sound: "music", per: 2.4, title: "big", tY: 860, tPx: 150, lab: "pin", nY: 470, nPx: 92, where: true, hold: true, ask: true, music: "upbeat pop" },
      { id: "quick", name: "Quick, names only", ref: "https://www.tiktok.com/@wanderingelsewhere_/video/7610312677533027605",
        sound: "music", per: 1.6, title: "plain", tY: 860, tPx: 70, lab: "pin", nY: 470, nPx: 84, where: false, hold: true, ask: false, music: "upbeat pop" },
      { id: "address", name: "Address line", ref: "https://www.tiktok.com/@thetacofiend/video/7631344421933534478",
        sound: "own", max: 9, title: "plain", tY: 330, tPx: 56, lab: "line", nY: 300, nPx: 56, where: true, hold: false, nHold: 4, ask: true },
      { id: "to-camera", name: "Name low", ref: "https://www.tiktok.com/@thetacofiend/video/7631344421933534478",
        sound: "own", max: 10, title: "plain", tY: 330, tPx: 54, lab: "low", nY: 1330, nPx: 62, where: true, hold: false, nHold: 4.5, ask: true },
      { id: "bookend", name: "Start and end place", ref: "https://www.tiktok.com/@eatlocalnewyork/video/7512419259834797342",
        sound: "own", max: 10, title: "small", tY: 300, tPx: 44, lab: "low", nY: 1380, nPx: 50, where: false, hold: false, nHold: 3, ask: true },
      { id: "title-only", name: "Title only", ref: "https://www.tiktok.com/@eatlocalnewyork/video/7512419259834797342",
        sound: "own", max: 10, title: "plain", tY: 330, tPx: 56, lab: "none", ask: false },
      { id: "yellow", name: "Yellow title", ref: "https://www.tiktok.com/@forkingaround_tv/video/7356377179770604846",
        sound: "music", per: 3.2, title: "serif", tColor: YELLOW, tY: 360, tPx: 92, lab: "box", nBg: YELLOW, nFg: INK, nY: 1240, nPx: 50, where: true, hold: true, ask: true, music: "upbeat instrumental" },
      { id: "tool-wall", name: "Kit, one by one", ref: "https://www.tiktok.com/@theplumbersplunger/video/7420846025080098094",
        sound: "own", max: 8, title: "chip", tY: 300, tPx: 46, lab: "box", nBg: WHITE, nFg: INK, nY: 1300, nPx: 48, where: true, hold: false, nHold: 4, ask: true },
      { id: "serif-low", name: "Serif names", ref: "made",
        sound: "music", per: 3.2, title: "serif", tColor: WHITE, tY: 820, tPx: 84, lab: "serif", nY: 1180, nPx: 70, where: true, hold: true, ask: true, music: "calm acoustic" },
      { id: "corner", name: "Corner label", ref: "made",
        sound: "music", per: 2.8, title: "small", tY: 300, tPx: 44, lab: "corner", nY: 200, nPx: 40, where: true, hold: true, ask: true, music: "lofi" }
    ];
    const KEYS = ["sound", "per", "max", "title", "tColor", "tY", "tPx", "lab", "nBg", "nFg", "nY", "nPx", "where", "hold", "nHold", "ask", "music"];

    T.add({
      id: "talk-my-picks", name: "My picks", lane: "talk", look: "talk",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Your own picks, not a ranking: the places, dishes or tools you'd send a friend to, one clip each. You type the title and each pick's name (and where it is, if you like); each name shows on its clip, exactly as you typed it. No numbers or scores are added.",
      steps: ["Film a clip of each pick (a first clip for your title, and a last one to close, are optional)", "Type your title on line 1, then one pick per line in the same order: its name, and where it is after a dash if you like", "Ethlenos puts each name on its clip. You can change any of it after"],
      needs: [
        { id: "clips", say: "A clip or photo for each pick, in order: 2 to 9", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 2 },
        { id: "max", say: "Up to 12 clips", soft: true, check: (m) => m.length <= MAX_MEDIA },
        { id: "type", say: "Type your title, then your picks in the order of your clips (\"Mill Lane Bakery - Old Town\"). A last line like \"what did I miss?\" shows at the end", tip: true },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your title, then one pick per line", what: "picks", placeholder: "My top coffee spots in town\nLittle Fern Café - Old Town\nHilltop Beans - Harbour\nMill Lane Bakery\nWhat did I miss?", min: 3, max: MAX_LINES, maxLen: LINE_LEN, open: true,
        note: "Line 1 is your title. Each line after it is one pick, in the order of your clips: its name, then a dash and where it is if you like. Only your words go on screen, exactly as you type them." },
      formats: FORMATS,
      preview: "next/at/t06.mp4?v=w3",
      poster: "next/at/t06.jpg?v=w3",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const base = Object.assign({}, FORMATS[0]);
        if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
        const F = Object.assign(base, opt.format || {});
        if (!F.sound) F.sound = "music";
        const typed = Array.isArray(opt.labels) ? opt.labels.map(tidy).filter(Boolean).slice(0, MAX_LINES) : [];
        if (!typed.length) throw new Error(MSG_TYPE);
        const title = typed[0], rest = typed.slice(1);
        // a last typed line that asks ("what did I miss?") closes it, when there are picks before it
        const ask = rest.length >= 3 && /\?\s*$/.test(rest[rest.length - 1]) ? rest.pop() : "";
        let picks = rest.map(split).filter((p) => p.name);
        if (picks.length < 2) throw new Error(MSG_TWO);
        let cut = 0;
        if (picks.length > MAX_PICKS) { cut += picks.length - MAX_PICKS; picks = picks.slice(0, MAX_PICKS); }
        // the clips: a video under 0.8 s can't carry a name; the order added is the order of the picks
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration >= 0.8))).slice(0, MAX_MEDIA);
        if (media.length < 2) throw new Error(MSG_CLIPS);
        const n = media.length;
        // fewer clips than picks: the first picks get them (the rest are named in the summary)
        if (n < picks.length) { cut += picks.length - n; picks = picks.slice(0, n); }
        const P = picks.length;
        const opener = n >= P + 1 ? media[0] : null, closer = n >= P + 2 ? media[n - 1] : null;
        const pickMedia = opener ? media.slice(1, 1 + P) : media.slice(0, P);
        const unused = n - P - (opener ? 1 : 0) - (closer ? 1 : 0);
        const own = F.sound === "own";

        // ── 1) the footage: opener, one part per pick, closer ──
        const clips = [], spans = [];   // spans: { k (-1 opener, P closer), s, e }
        let t = 0;
        const tT = readT(title);
        const lay = (m, want, k, mid) => {
          let d;
          const c = { mediaId: m.id };
          if (m.type === "image") { d = want; c.dur = +d.toFixed(3); }
          else {
            const D = Math.max(0.5, +m.duration - 0.1);
            d = Math.min(want, D);
            // a music look takes the middle of the clip (the steady part); own sound starts at the start (the talking)
            const a = mid ? clamp((D - d) * 0.4, 0, Math.max(0, D - d)) : 0;
            c.in = +a.toFixed(3); c.out = +(a + d).toFixed(3);
            if (!own) { c.muted = true; c.volume = 0; }
          }
          if (d < 0.3) return;
          clips.push(c); spans.push({ k: k, s: +t.toFixed(3), e: +(t + d).toFixed(3), m: m }); t += d;
        };
        const ownLen = (m, cap) => (m.type === "image" ? 3 : Math.min(cap, Math.max(0.5, +m.duration - 0.1)));
        if (opener) lay(opener, own ? Math.max(tT + 0.6, ownLen(opener, 6)) : tT + 0.6, -1, !own);
        pickMedia.forEach((m, k) => {
          // with no opener the title sits on the first pick's clip first, so that clip runs longer
          const extra = !opener && k === 0 && F.title !== "none" ? tT : 0;
          lay(m, own ? Math.max(ownLen(m, F.max || 9), extra + 2) : (F.per || 3) + extra + (k === P - 1 && !closer && ask && F.ask ? 1.6 : 0), k, !own);
        });
        if (closer) lay(closer, own ? ownLen(closer, 4) : 2.6, P, !own);
        if (!clips.length) throw new Error(MSG_CLIPS);
        const len = +t.toFixed(3);

        // ── 2) the words ──
        const texts = [];
        const fadeOut = (e) => (e < len - 0.05 ? { animOut: "fade", animOutLen: 0.18 } : {});
        const put = (tx, s, e) => { e = Math.min(e, len); if (e - s < 0.4) return false; texts.push(Object.assign(tx, { start: +s.toFixed(3), dur: +(e - s - 0.02).toFixed(3) }, fadeOut(e))); return true; };
        // a block of lines, by its top (or middle): kind plain / chip / box / serif / cond
        function block(s, kind, o) {
          const font = kind === "serif" ? SERIF : kind === "cond" ? COND : FONT;
          const weight = kind === "serif" ? 400 : kind === "cond" ? 700 : kind === "small" ? 600 : kind === "chip" || kind === "box" ? 600 : 800;
          const R = wrapN(s, o.px, o.maxW || 820, Math.max(28, Math.round(o.px * 0.6)), weight, o.lines || 3, font);
          const boxed = kind === "chip" || kind === "box";
          const lh = font === COND ? 1.08 : 1.18, h = R.lines.length * R.px * lh + (boxed ? R.px * 0.42 : 0);
          const top = o.mid != null ? o.mid - h / 2 : o.top;
          const tx = text({ text: R.lines.join("\n"), size: U(R.px), font: font, weight: weight, lineH: lh, color: boxed ? (o.fg || INK) : (o.color || WHITE),
            y: (top + h / 2) / FH, boxOn: boxed, shadow: !boxed, strokeW: boxed ? 0 : 0.06, shOpacity: 0.85, shBlur: 0.45, animIn: boxed ? "pop" : "fade", animInLen: boxed ? 0.2 : 0.24 });
          if (boxed) Object.assign(tx, { boxColor: o.bg || WHITE, boxOpacity: 0.96, boxRadius: kind === "chip" ? 0.3 : 0.2 });
          if (o.left != null) { tx.align = "left"; }
          const w = Math.max.apply(null, R.lines.map((l) => widthOf(l, R.px, weight, font))) + (boxed ? R.px * 0.64 : 0);
          if (o.left != null) tx.x = (o.left + w / 2) / FW;
          return { t: tx, h: h, top: top, w: w, px: R.px };
        }

        // the title: over the opener, or over the first seconds of the first pick
        const first = spans[0];
        // a short first clip: the title gives way early, so the first name still gets 1.8 s
        const titleE0 = opener ? first.e : Math.max(Math.min(first.e - 1.8, first.s + tT), Math.min(first.s + 1.8, first.e - 0.6));
        // the big title holds a little longer, but the first name still starts only after it has gone (fuzz: they met for 0.4 s)
        const titleE = F.title === "big" && !opener ? Math.max(titleE0, Math.min(first.e - 1.8, 2.6)) : titleE0;
        if (F.title && F.title !== "none") {
          const kind = F.title === "big" ? "cond" : F.title === "chip" ? "chip" : F.title === "serif" ? "serif" : F.title === "small" ? "small" : "plain";
          const s = F.title === "big" ? title.toUpperCase() : title;
          const B = block(s, kind, { px: F.tPx || 56, mid: F.tY || 330, maxW: F.title === "big" ? 940 : 840, lines: F.title === "big" ? 4 : 3, color: F.tColor, bg: WHITE, fg: INK });
          put(B.t, 0, F.title === "big" && opener ? Math.max(titleE, Math.min(first.e, 2.6)) : titleE);
        }
        // each pick's name (and where, when typed and the look shows it) on its clip
        spans.filter((x) => x.k >= 0 && x.k < P).forEach((x) => {
          if (F.lab === "none") return;
          const p = picks[x.k];
          const s0 = !opener && x.k === 0 ? Math.min(x.e - 0.5, titleE + 0.05) : x.s + 0.15;
          const e0 = F.hold ? x.e : Math.min(x.e, s0 + (F.nHold || 4));
          if (e0 - s0 < 0.5) return;
          const where = F.where && p.where ? p.where : "";
          if (F.lab === "pin") {
            // the name big upper left, the place under it with a pin
            const B = block(p.name.toUpperCase(), "cond", { px: F.nPx || 100, top: F.nY || 250, left: 90, maxW: 860, lines: 2 });
            if (put(B.t, s0, e0) && where) {
              const W2 = block(PIN + " " + where, "small", { px: 46, top: B.top + B.h + 18, left: 94, maxW: 860, lines: 2 });
              put(W2.t, s0 + 0.12, e0);
            }
          } else if (F.lab === "chip") {
            // one white chip mid-top: the name, and where under it
            const B = block(p.name, "chip", { px: F.nPx || 44, top: F.nY || 520, maxW: 760, lines: 2, bg: WHITE, fg: INK });
            if (put(B.t, s0, e0) && where) {
              const W2 = block(PIN + " " + where, "chip", { px: Math.round((F.nPx || 44) * 0.8), top: B.top + B.h + 14, maxW: 760, lines: 2, bg: WHITE, fg: INK });
              put(W2.t, s0 + 0.12, e0);
            }
          } else if (F.lab === "line") {
            // plain white lines at the top, centred: the name, and where under it
            const B = block(p.name, "plain", { px: F.nPx || 56, top: F.nY || 300, maxW: 860, lines: 2 });
            if (put(B.t, s0, e0) && where) {
              const W2 = block(where, "plain", { px: Math.round((F.nPx || 56) * 0.82), top: B.top + B.h + 6, maxW: 860, lines: 2 });
              put(W2.t, s0, e0);
            }
          } else if (F.lab === "low") {
            const B = block(p.name, "plain", { px: F.nPx || 60, top: F.nY || 1330, left: 90, maxW: 820, lines: 2 });
            if (put(B.t, s0, e0) && where) {
              const W2 = block(PIN + " " + where, "small", { px: 40, top: B.top + B.h + 12, left: 92, maxW: 820, lines: 1 });
              put(W2.t, s0 + 0.12, e0);
            }
          } else if (F.lab === "box") {
            const B = block(p.name, "box", { px: F.nPx || 50, top: F.nY || 1240, maxW: 800, lines: 2, bg: F.nBg || WHITE, fg: F.nFg || INK });
            if (put(B.t, s0, e0) && where) {
              const W2 = block(PIN + " " + where, "small", { px: 40, top: B.top + B.h + 16, maxW: 800, lines: 1 });
              put(W2.t, s0 + 0.12, e0);
            }
          } else if (F.lab === "serif") {
            const B = block(p.name, "serif", { px: F.nPx || 70, top: F.nY || 1180, maxW: 860, lines: 2 });
            if (put(B.t, s0, e0) && where) {
              const W2 = block(where.toUpperCase(), "small", { px: 34, top: B.top + B.h + 14, maxW: 860, lines: 1 });
              put(W2.t, s0 + 0.12, e0);
            }
          } else if (F.lab === "corner") {
            // a small white chip top left, the place under it
            const B = block(p.name, "chip", { px: F.nPx || 40, top: F.nY || 200, left: 80, maxW: 640, lines: 2, bg: WHITE, fg: INK });
            if (put(B.t, s0, e0) && where) {
              const W2 = block(PIN + " " + where, "small", { px: 34, top: B.top + B.h + 12, left: 84, maxW: 640, lines: 1 });
              put(W2.t, s0 + 0.12, e0);
            }
          }
        });
        // the typed "?" line at the end: over the closer, or the last two seconds of the last pick
        if (ask && F.ask) {
          const last = spans[spans.length - 1];
          const s = closer ? last.s + 0.2 : Math.max(last.s + 0.6, last.e - 2.2);
          // the last pick's name makes way for it when they would sit together
          if (!closer) texts.forEach((q) => { if (q.start + q.dur > s - 0.05 && q.start < s && q.start >= last.s - 0.01) q.dur = +Math.max(0.4, s - q.start - 0.05).toFixed(3); });
          const kind = F.lab === "box" && F.nBg === YELLOW ? "box" : "chip";
          const B = block(ask, kind, { px: 50, mid: 1180, maxW: 800, lines: 3, bg: F.lab === "box" ? F.nBg : WHITE, fg: INK });
          put(Object.assign(B.t, { animIn: "pop", animInLen: 0.22 }), s, len);
        }

        const out = { clips: clips, texts: texts, overlays: [], sfx: [] };
        if (!own && F.music) out.music = { query: F.music, gain: 0.5 };
        out.summary = "My picks (" + (F.name || F.id || "look") + "): \"" + title + "\", then " + P + " pick" + (P === 1 ? "" : "s") + ": " + picks.map((p) => p.name).join(", ") +
          (opener ? ". Your first clip opens it" : "") + (closer ? ", your last clip closes it" : "") + (ask && F.ask ? ". Ends on \"" + ask + "\"" : "") +
          (cut ? ". " + cut + " typed pick" + (cut === 1 ? " has" : "s have") + " no clip and " + (cut === 1 ? "was" : "were") + " left out: add one clip per pick" : "") +
          (unused > 0 ? ". " + unused + " clip" + (unused === 1 ? " was" : "s were") + " not used (one per pick, plus a first and a last)" : "") +
          (own ? ". Each clip keeps its own sound" : ". Your clips are muted, with a song under them if one is found") + ", " + len.toFixed(1) + " s.";
        return out;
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
