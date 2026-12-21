/* ═══════════════════════════════════════════════════════════
   next/at/r03.js: Auto template "Start, bench, cut" (rank-start-bench-cut)
   Made from real #startbenchcut videos (ethlenos-dev NO UPLOAD/autotemplate, R03).

   The creator fills the whole frame for the whole video. Only three things are drawn:
     1. a small title chip near the top, there from the first frame
     2. a strip of three option tiles at the bottom. Each comes in when its name is first said, gets a yellow
        ring while it is talked about, and a ring in its verdict colour once it is judged (the cut one goes dark)
     3. a START / BENCH / CUT label above a tile, on the word that says it. In the closing recap each label
        gives one small pulse on its word.
   No end card. Big captions sit above the strip. Quiet sound: a pop per tile, one hit per verdict.
   The tiles are plain cards (the app only has the one video, so no picture of each option); the names and
   labels are ordinary texts, so all of it can be changed by hand afterwards.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const E = window.EthAutoTemplates;
  if (!E) return;
  const norm = E.norm, clamp = E.clamp;

  const GREEN = "#22d36b", AMBER = "#ffb020", RED = "#ff3b4d", YELLOW = "#ffe14d";
  const COL = { start: GREEN, bench: AMBER, cut: RED };
  const WORD = { start: "START", bench: "BENCH", cut: "CUT" };
  // the ways each verdict is said, in case the creator says "benched" or "cutting"
  const SAYS = { start: ["start", "starts", "starting", "started"], bench: ["bench", "benched", "benching", "benches"], cut: ["cut", "cuts", "cutting"] };
  const FONT = "Anton";
  // layout, in fractions of the frame (the design is 1080 x 1920: 270 px tiles, 40 px apart; formats[0] puts their top at y 1505)
  const TILE = 270 / 1080, CY = (1565 + 135) / 1920, CX = [200 / 1080, 510 / 1080, 820 / 1080];
  const LABEL_Y = 1491 / 1920, NAME_Y = (1565 + 270 - 34) / 1920;
  const px = (n) => n * 420 / 1920;   // text size is on a 420 px high frame; this turns pixels of a 1920 high one into it
  const CARDS = [["#2a3350", "#141a2c"], ["#42304f", "#1d1426"], ["#1f4a4d", "#0f2427"]];

  // "benched" or "Cutting" as the AI may write it, turned into start, bench or cut ("" if it is none of them)
  const verdictOf = (v) => { const w = norm(v).split(" ")[0]; return Object.keys(SAYS).find((k) => SAYS[k].indexOf(w) >= 0) || ""; };
  // shorten to `max` letters at a whole word where it can, never mid-word, no trailing space
  function cut(t, max) {
    t = String(t).replace(/\s+/g, " ").trim();
    if (t.length <= max) return t;
    const c = t.slice(0, max), sp = c.lastIndexOf(" ");
    return (sp >= 3 ? c.slice(0, sp) : c).trim();
  }

  // where a phrase is said (shared with the other templates): the index of its first word, or -1
  const said = (words, phrase, from) => (E._findSaid ? E._findSaid(words, phrase, from) : -1);

  // one tile as a picture (540 px, shown 270 wide): a plain dark card and a ring. state: wait, talk, start, bench, cut
  function tile(k, state) {
    const S = 540, cv = document.createElement("canvas"); cv.width = S; cv.height = S;
    const g = cv.getContext("2d"), r = 68;
    const path = (i) => { g.beginPath(); g.roundRect(i, i, S - 2 * i, S - 2 * i, r - i); };
    const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, CARDS[k][0]); gr.addColorStop(1, CARDS[k][1]);
    path(0); g.fillStyle = gr; g.fill();
    // judged: bench a little dim, cut almost black
    if (state === "bench") { path(0); g.fillStyle = "rgba(0,0,0,0.25)"; g.fill(); }
    if (state === "cut") { path(0); g.fillStyle = "rgba(0,0,0,0.78)"; g.fill(); }
    const ring = state === "talk" ? YELLOW : COL[state] || "#ffffff";
    g.lineWidth = state === "talk" ? 14 : state === "wait" ? 6 : 10;
    g.strokeStyle = state === "wait" ? "rgba(255,255,255,0.4)" : ring;
    path(g.lineWidth / 2); g.stroke();
    return cv;
  }

  /* 0.128.0 formats: the same three verdicts drawn the way one real start-bench-cut video draws them (ethlenos-dev
     NO UPLOAD/autotemplate examples/rank2/R03-start-bench-cut/FORMATS.md). formats[0] is the look this template always
     had. Pixels on a 1080 x 1920 frame. strip: tiles (the cards), names (the three names in a row, no cards),
     headings (START. BENCH. CUT. at the top, each name goes under its word), tag (a short tag on each verdict) or none;
     tile: the cards' size (1 = 270 px), stripY their centre, spread how far apart; label: the verdict's type size;
     title: the chip ({ y, size, dur, color, ink, plain }) or null; recap: a 3-line pill at the end; cap: caption style. */
  const FORMATS = [
    { id: "tiles", name: "Three tiles", ref: "https://www.tiktok.com/@sportscenternext/video/7498948408028237086",
      // 2026-12-17: the strip a little higher (centre 1640, was 1700) so the right tile's name clears the Ethlenos mark
      // and the feed's bottom bar; the captions move up with it. Small quiet captions (the AI's pick let loud punch
      // captions sit on top of the tiles and labels; the reference has none); a style the creator chose still wins
      font: FONT, weight: 400, strip: "tiles", tile: 1, stripY: 1640, spread: 1, label: 56, slam: true, pulse: true,
      title: { y: 192, size: 40 }, recap: false, cap: "minimal", capY: 1290, clip: {} }
    ,
    // START. BENCH. CUT. across the top from the first frame; each name goes under its word when it is judged
    { id: "headings", name: "Top headings", ref: "https://www.tiktok.com/@kenlovehoops/video/7344520111665220910",
      strip: "headings", headY: 230, headColor: false, label: 64, title: null, cap: "minimal", capY: 1250 },
    // one big caption line in the middle; on each verdict a small yellow tag, nothing else
    { id: "yellow-tag", name: "Yellow tags", ref: "https://www.tiktok.com/@nflondazn/video/7362192098520501547",
      strip: "tag", tagY: 1240, tagColor: "#ffe14d", label: 46, title: null, cap: "punch", capY: 960 },
    // only small captions: the talk carries it
    { id: "captions-only", name: "Captions only", ref: "https://www.tiktok.com/@petetakes/video/7656334489022516510",
      strip: "none", title: null, cap: "minimal", capY: 1060, sounds: false },
    // a black banner with the three words at the top, the three names in a row under it
    { id: "banner", name: "Top banner", ref: "https://www.tiktok.com/@guru_griff/video/6952948318523657478",
      strip: "names", stripY: 440, spread: 1, label: 44, slam: false, pulse: false, title: { y: 190, size: 48, color: "#000000", opacity: 1 }, cap: "minimal", capY: 1250 },
    // a small gold chip in the middle of the frame for the whole video, big captions under it (a podcast clip)
    { id: "gold-chip", name: "Gold chip", ref: "made",
      strip: "none", title: { y: 760, size: 36, color: "#f2c14e", opacity: 1, ink: "#111111" }, cap: "karaoke", capY: 980 },
    // a dark three-line recap at the end (START: A / BENCH: B / CUT: C), the person fills the frame until then
    { id: "recap", name: "Recap at the end", ref: "made",
      strip: "none", title: { y: 1150, size: 36, color: "#1e3a8a", opacity: 0.9, dur: 3 }, recap: true, recapY: 1150, cap: "classic", capY: 1360, sounds: false },
    // smaller cards kept above the app's buttons, no title, quiet captions
    { id: "small-tiles", name: "Small tiles", ref: "made",
      tile: 0.72, stripY: 1430, spread: 0.78, label: 44, title: null, cap: "minimal", capY: 1110 },
    // the names in a row near the bottom, the title only for the first seconds
    { id: "names-row", name: "Names in a row", ref: "made",
      strip: "names", stripY: 1400, label: 46, slam: false, pulse: false, title: { y: 200, size: 40, dur: 3 }, cap: "classic", capY: 1150 },
    // a plain title for three seconds and the recap at the end, captions in between
    { id: "title-recap", name: "Title, then recap", ref: "made",
      strip: "none", title: { y: 300, size: 52, dur: 3, plain: true }, recap: true, recapY: 1200, cap: "minimal", capY: 1380, sounds: false }
    //FORMATS_MORE
  ];

  const TPL = {
    id: "rank-start-bench-cut", name: "Start, bench, cut", lane: "rank",
    about: "Three options: you start one, bench one and cut one. You fill the frame; three small tiles at the bottom light up and get a START, BENCH or CUT label as you say it.",
    steps: ["You say start, bench, cut and name three things, then judge each one", "Ethlenos listens for each name and each verdict", "The tiles and labels land on your words. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "15 seconds to 1 minute", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 60, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say \"start, bench, cut\", name three things, then say start, bench or cut for each one", tip: true },
      { id: "up", say: "Filmed upright, with your face in the top part of the frame", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 4,
    preview: "next/at/r03.mp4?v=cb1221", poster: "next/at/r03.jpg?v=cb1221",
    prompt(words, opt) {
      const heard = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Start, bench, cut\". The creator names exactly three options, then says which one they start, which they bench and which they cut. Three small tiles show along the bottom, one for each option. A tile comes in when its name is first said, lights up while it is talked about, and gets a START, BENCH or CUT label on the word that says it. Captions run along the speech.\n" +
        "JSON to return:\n{\n \"title\": \"the edition, max 18 letters, as said (\\\"Food edition\\\"), empty if none was said\",\n \"options\": [{\"name\": \"as it reads on its tile, max 10 letters\", \"say\": \"the transcript word(s) where it is FIRST named\", \"talk\": \"the transcript word(s) where the creator starts talking about it AFTER all three were named\", \"verdict\": \"start, bench or cut\", \"verdictSay\": \"the transcript word(s) where its verdict is said (start, bench, benched, cut...)\"}],\n \"recap\": \"the transcript words where the closing recap begins (the creator says the three verdicts again), or empty if there is none\",\n \"captionStyle\": \"one of the caption styles\"\n}\n" +
        "Exactly three options, in the order they were first named. Each verdict (start, bench, cut) is used once. Copy transcript words exactly as written, even misheard. Never invent an option the creator didn't say.\n" +
        "Caption styles: " + Object.keys(E.CAPS).map((k) => k + " (" + E.CAPS[k] + ")").join("; ") + ".\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + heard;
    },
    formats: FORMATS,
    async build(A, words, ed, opt) {
      const sorry = "Three options weren't heard. Say \"start, bench, cut\", name three things, then say start, bench or cut for each one, and try again.";
      if (!A || !Array.isArray(A.options) || A.options.length !== 3) throw new Error(sorry);
      const len = ed.length;
      const opts = A.options.map((o) => ({ name: cut((o && o.name) || "", 10), say: o && o.say, talk: o && o.talk,
        verdict: verdictOf(o && o.verdict), vsay: o && o.verdictSay }));
      if (opts.some((o) => !o.name || !SAYS[o.verdict])) throw new Error(sorry);
      if (new Set(opts.map((o) => o.verdict)).size !== 3) throw new Error("Give each of the three a different verdict: one start, one bench and one cut. Then try again.");
      // when each is first named (its tile comes in on that word)
      opts.forEach((o) => {
        let i = said(words, o.say, 0); if (i < 0) i = said(words, o.name, 0);
        if (i < 0) throw new Error("\"" + o.name + "\" wasn't heard as one of your three. Name all three out loud near the start, then try again.");
        o.first = i;
        /* 2026-12-17: the tile shows the creator's word. A name the AI wrote that isn't said anywhere becomes the words
           said where the option is first named (punctuation cleaned) */
        if (said(words, o.name, 0) < 0) {
          const n = Math.max(1, norm(o.say || o.name).split(" ").filter(Boolean).length);
          const own = cut(words.slice(i, i + n).map((w) => w.w).join(" ").replace(/[^\p{L}\p{N}'’ -]+/gu, " ").replace(/\s+(and|or|with|of|the|&)$/i, ""), 10);
          if (own) o.name = own;
        }
      });
      const introEnd = Math.max.apply(null, opts.map((o) => o.first));
      // where each is talked about: its name (or the AI's words) said again after all three were named
      opts.forEach((o) => {
        let j = o.talk ? said(words, o.talk, introEnd + 1) : -1; if (j < 0) j = said(words, o.name, introEnd + 1);
        if (j < 0) throw new Error("\"" + o.name + "\" is named but never talked about. Say its name again when you give your verdict, then try again.");
        o.spot = j;
      });
      const order = opts.slice().sort((a, b) => a.spot - b.spot);
      // the recap, if one was said after the last verdict has started
      let rc = A.recap ? said(words, A.recap, order[2].spot) : -1;
      order.forEach((o, n) => {
        const to = n < 2 ? order[n + 1].spot : (rc > o.spot ? rc : words.length);
        let v = o.vsay ? said(words, o.vsay, o.spot) : -1;
        if (v < 0 || v >= to) { v = -1; for (let i = o.spot; i < to && v < 0; i++) if (SAYS[o.verdict].indexOf(norm(words[i].w)) >= 0) v = i; }
        if (v < 0) throw new Error("Didn't hear the verdict for \"" + o.name + "\". Say start, bench or cut right after you talk about it, then try again.");
        o.land = words[v].s;
      });
      // a word that comes after the video ends (a transcript longer than the footage) can't be shown
      const late = opts.find((o) => o.land > len - 0.3 || words[o.first].s > len - 0.3);
      if (late) throw new Error("\"" + late.name + "\" comes after the video ends, so it can't be placed. Use a video that holds all of your talking, then try again.");
      opts.forEach((o) => {
        o.k = opts.indexOf(o);
        o.appear = words[o.first].s; o.talkAt = Math.max(o.appear, words[o.spot].s);
        if (o.land <= o.talkAt + 0.05) o.talkAt = Math.max(o.appear, o.land - 0.05);
        // the recap: the verdict word said again
        o.pulse = -1;
        if (rc >= 0) { for (let i = rc; i < words.length; i++) if (SAYS[o.verdict].indexOf(norm(words[i].w)) >= 0) { o.pulse = words[i].s; break; } }
      });

      const overlays = [], texts = [], sfx = [];
      const F = Object.assign({}, FORMATS[0], (opt && opt.format) || {}), TI = F.title;
      // the strip's place: tiles TS wide (fractions of the frame width), their centre at SY (pixels)
      const TS = F.tile * TILE, SY = F.stripY, cy = SY / 1920, labelY = (SY - 135 * F.tile - 74 * Math.min(1, F.tile + 0.2)) / 1920, nameY = (SY + 135 * F.tile - 34 * F.tile) / 1920;
      const cx = (k) => 0.5 + (CX[k] - 0.5) * F.spread;
      const put = (o, state, from, to) => {
        if (to - from < 0.05) return;
        overlays.push({ canvas: tile(o.k, state), start: from, dur: to - from, x: cx(o.k), y: cy, scale: TS, name: o.name + " tile" });
      };
      const lab = (o, extra) => Object.assign({ font: F.font, weight: F.weight, upper: true, strokeColor: "#000000", strokeW: 0.1, shadow: false }, extra);
      // the verdicts in the order they were given, for the recap pill and the headings
      const byV = { start: opts.find((o) => o.verdict === "start"), bench: opts.find((o) => o.verdict === "bench"), cut: opts.find((o) => o.verdict === "cut") };
      opts.forEach((o) => {
        const d = o.land - o.appear, nm = o.name.toUpperCase();
        if (F.strip === "tiles") {
          put(o, "wait", o.appear, o.talkAt);
          put(o, "talk", o.talkAt, o.land);
          put(o, o.verdict, o.land, len);
          // its name, over the tile (it goes dim with a cut tile)
          texts.push(lab(o, { text: nm, start: o.appear, dur: len - o.appear, size: px((nm.length > 7 ? 40 : 52) * Math.min(1, F.tile + 0.1)), color: "#ffffff", x: cx(o.k), y: nameY,
            animIn: "pop", animInLen: 0.25, kf: o.verdict === "cut" ? { opacity: [[0, 1, "linear"], [d, 1, "linear"], [d + 0.25, 0.45, "linear"]] } : null }));
        } else if (F.strip === "names") {
          // no tiles: the three names in a row, the cut one dims
          texts.push(lab(o, { text: nm, start: o.appear, dur: len - o.appear, size: px(nm.length > 7 ? 40 : 48), color: "#ffffff", x: cx(o.k), y: cy, animIn: "fade", animInLen: 0.25,
            kf: o.verdict === "cut" ? { opacity: [[0, 1, "linear"], [d, 1, "linear"], [d + 0.25, 0.45, "linear"]] } : null }));
        }
        // its verdict: a label over its tile or name, a heading's row, a short tag, or nothing until the recap
        const s = px(F.label), kf = {};
        if (F.strip === "tiles" || F.strip === "names") {
          if (o.pulse > o.land + 0.6 && F.pulse) { const p = o.pulse - o.land; kf.size = [[0, s, "linear"], [p, s, "out"], [p + 0.15, s * 1.18, "in"], [p + 0.35, s, "linear"]]; }
          texts.push(lab(o, { text: WORD[o.verdict], start: o.land, dur: len - o.land, size: s, color: COL[o.verdict], x: cx(o.k), y: F.strip === "names" ? cy - 0.04 : labelY,
            animIn: F.slam ? "slam" : "fade", animInLen: 0.25, kf: kf.size ? kf : null }));
        } else if (F.strip === "headings") {
          // the three words wait at the top from the first frame; the name goes under its word when it is said
          const hx = { start: 0.2, bench: 0.5, cut: 0.8 }[o.verdict];
          texts.push(lab(o, { text: nm, start: o.land, dur: len - o.land, size: px(nm.length > 7 ? 46 : 56), color: "#ffffff", x: hx, y: (F.headY + 80) / 1920, animIn: "fade", animInLen: 0.25 }));
        } else if (F.strip === "tag") {
          // a small tag in the lower middle for a moment: START  PIZZA
          // it leaves when the next verdict's tag comes, so two tags never sit on one spot
          const nx = opts.reduce((m, q) => (q !== o && q.land > o.land - 0.01 && q.land < m ? q.land : m), len);
          texts.push(lab(o, { text: WORD[o.verdict] + ": " + nm, start: o.land, dur: Math.max(0.3, Math.min(2.2, nx - o.land - 0.05)), size: s, color: "#111111", strokeW: 0, x: 0.5, y: F.tagY / 1920,
            boxOn: true, boxColor: F.tagColor || COL[o.verdict], boxOpacity: 1, boxRadius: 0.2, animIn: "fade", animInLen: 0.2 }));
        }
        if (F.sounds !== false) {
          if (F.strip === "tiles" && ed.hasSound("pop")) sfx.push({ name: "pop", start: o.appear, gain: 0.45 });
          const hit = { start: "ding", bench: "bonk", cut: "buzz" }[o.verdict];
          if (ed.hasSound(hit)) sfx.push({ name: hit, start: o.land, gain: 0.7 });
        }
      });
      if (F.strip === "headings") ["start", "bench", "cut"].forEach((v, i) => texts.push(lab(null, { text: WORD[v] + ".", start: 0, dur: len, size: px(F.label), color: F.headColor ? COL[v] : "#ffffff", x: 0.2 + i * 0.3, y: F.headY / 1920 })));
      if (F.recap) {
        // the closing recap: three short lines on one dark pill, from the last verdict (or the recap) to the end
        const at = Math.min(len - 0.5, Math.max.apply(null, opts.map((o) => o.land)) + 0.6);
        texts.push(lab(null, { text: ["start", "bench", "cut"].map((v) => WORD[v] + ": " + byV[v].name.toUpperCase()).join("\n"), start: at, dur: len - at, size: px(46), color: "#ffffff", strokeW: 0,
          x: 0.5, y: F.recapY / 1920, lineH: 1.25, boxOn: true, boxColor: F.recapColor || "#0a0c16", boxOpacity: 0.85, boxRadius: 0.25, animIn: "fade", animInLen: 0.3 }));
      }
      // the title chip, from the first frame
      // the edition only in the creator's words (2026-12-17: it was shown unchecked); else the chip is just START, BENCH, CUT
      const heard = new Set(); words.forEach((w) => norm(w.w).split(" ").forEach((x) => x && heard.add(x)));
      let title = cut(String(A.title || ""), 18).toUpperCase();
      if (!norm(title) || !norm(title).split(" ").every((x) => heard.has(x) || heard.has(x.replace(/s$/, "")) || heard.has(x + "s"))) title = "";
      if (TI) texts.unshift(Object.assign({ text: "START, BENCH, CUT" + (title ? ": " + title : ""), start: 0, dur: TI.dur ? Math.min(TI.dur, len) : len, size: px(TI.size), color: "#ffffff", x: 0.5, y: TI.y / 1920,
        font: F.font, weight: F.weight, upper: true, boxOn: true, boxColor: TI.color || "#0a0c16", boxOpacity: TI.opacity || 0.75, boxRadius: 0.5, shadow: false },
        TI.ink ? { color: TI.ink } : {}, TI.plain ? { boxOn: false, strokeColor: "#000000", strokeW: 0.1 } : {}));
      // quiet sound: drop one that lands within a moment of another
      sfx.sort((a, b) => a.start - b.start);
      const keep = sfx.filter((c, i) => c.start < len - 0.2 && !sfx.slice(0, i).some((p) => Math.abs(p.start - c.start) < 0.18));
      const capStyle = (opt && opt.capStyle) || (F.cap === "ai" ? (E.CAPS[A.captionStyle] ? A.captionStyle : "punch") : F.cap);
      return {
        clip: Object.assign({ ty: 0 }, F.clip),
        texts: texts.map((t) => { if (!t.kf) delete t.kf; return t; }),
        overlays: overlays,
        sfx: keep,
        captions: capStyle ? { style: capStyle, y: F.capY / 1920 } : null,
        summary: "3 options: start " + opts.find((o) => o.verdict === "start").name + ", bench " + opts.find((o) => o.verdict === "bench").name + ", cut " + opts.find((o) => o.verdict === "cut").name
      };
    }
  };
  E.add(TPL);
})();
