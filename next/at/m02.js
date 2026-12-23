/* ═══════════════════════════════════════════════════════════
   next/at/m02.js: Things customers say (auto template meme-customers-say)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "6. Things customers say"). Folder: examples/wave3/M02-things-customers-say. Goal: viral reach through being
   relatable (every peer in the trade recognises the lines; the owner's patience and humour show).

   The real ones (a mechanic series at 709K and 3.7M, a bakery at 774K, a deli at 621K) are one person, to camera,
   saying the odd things customers say, one line after another, with a jump cut between lines:
     - a series box at the start ("New technicians say the darndest things… (Pt.5)"), or a box held all through
     - the lines as big captions, the line that lands hardest often first
     - nothing else: the face carries it
   What the creator gives: one video of them saying the lines (pauses, restarts and all) and, if they like, the series
   title typed. The AI only reads the transcript and points at each line (copied words) and at the line that lands
   hardest; the template finds those words in the transcript and cuts each line out tight. Every word on screen is
   the transcript's own words at that place (or the typed title, or the fixed heading "Things customers say"), so no
   word the creator didn't say ever shows. A count is the real number of lines.
   Everything is plain editor clips, texts and captions, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const clamp = T.clamp, norm = T.norm;
  const findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter", MONO = "Courier Prime", INK = "#141418";
  const MAX_LINES = 15, MAX_LINE_WORDS = 30, MAX_TITLE = 60, MIN_WPS = 1.0;
  const HEADING = "Things customers say";
  const SAY_IT = "This template cuts your video into the lines you say. Say each customer line out loud to camera, then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const FEW = "We found fewer than 2 customer lines in your video. Say at least 2 (most of these have 6 to 12), with a short pause between them, then try again.";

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
  function tidy(s, n) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "");
    if (s.length > n) { const c = s.slice(0, n + 1), sp = c.lastIndexOf(" "); s = (sp > n * 0.55 ? c.slice(0, sp) : s.slice(0, n)).replace(/[\s,;:\-–—]+$/, ""); }
    return s.trim();
  }

  // the speech check every "follow what you say" template shares (next/at/_speech.js), else the same sums here
  function speechProblem(words, len) {
    const n = words.filter((w) => norm(w.w)).length, wps = n / Math.max(1, len || 1);
    if (window.EthSpeech && window.EthSpeech.check) {
      const c = window.EthSpeech.check(words, len);
      if (n < 6 || wps < MIN_WPS) return SAY_IT;
      if (c.reason === "lyrics") return MUSIC;
      return "";
    }
    return n < 6 || wps < MIN_WPS ? SAY_IT : "";
  }
  const okWord = (w) => w && norm(w.w) && isFinite(+w.s) && isFinite(+w.e) && +w.e >= +w.s;
  // the transcript words i..j as heard, spaces tidied (what goes on screen is only ever these)
  const heard = (W, i, j) => {
    const s = W.slice(i, j + 1).map((w) => String(w.w).trim()).join(" ").replace(/\s+/g, " ").replace(/ -(?=\w)/g, "-").replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "").trim();
    return s.charAt(0).toUpperCase() + s.slice(1);   // a capital to start the line, the words as heard
  };
  // the index of the last word of a phrase said from word i (a word of the transcript may hold two of the phrase)
  function endOf(W, i, phrase) {
    const want = norm(phrase).split(" ").filter(Boolean).length;
    let got = 0;
    for (let k = i; k < W.length; k++) { got += norm(W[k].w).split(" ").filter(Boolean).length; if (got >= want) return k; }
    return W.length - 1;
  }
  /* Where one line the AI pointed at is, from word `from` on: { i, j } or null. The whole line first; else its first
     and last three words (the AI copied the middle wrong), as long as they are close together. */
  function place(W, say, from) {
    const s = String(say || "").trim();
    const toks = norm(s).split(" ").filter(Boolean);
    if (!toks.length || toks.length > MAX_LINE_WORDS + 10) return null;
    let i = findSaid(W, s, from);
    if (i >= 0) return { i: i, j: Math.max(i, endOf(W, i, s)) };
    if (toks.length < 4) return null;
    const a = toks.slice(0, 3).join(" "), b = toks.slice(-3).join(" ");
    i = findSaid(W, a, from);
    if (i < 0) return null;
    const k = findSaid(W, b, i + 1);
    if (k < 0) return null;
    // a restart ("can you just, sorry, can you just check…"): the line starts at the last time its first words are said
    for (let n = findSaid(W, a, i + 1); n >= 0 && n + 3 <= k; n = findSaid(W, a, n + 1)) i = n;
    const j = endOf(W, k, b);
    return j - i <= toks.length + 6 && j - i >= Math.floor(toks.length / 2) ? { i: i, j: j } : null;
  }

  /* The looks. Each copies one real "things customers say" video (ref), or is made plain. Places are pixels on 1080 x 1920.
     box:    the series title: start (a white box over the first ~2 s) / held (a white box held all through) / tag (a
             small box top-left held all through) / small (a tiny quiet line held all through) / none; boxY its middle
     show:   how each line shows: cap (captions of what is said) / type (typed-out quote in a mono font) / bubble (a
             message bubble, stacking up the screen) / quote (the line in a white speech box) / big (one line, huge)
     cap, capY: the caption style and height; order: said (as said) / best-first / best-last / best-only
     stare:  seconds of the creator's silent face kept after each line (if the footage has them); pad: seconds kept
             round each line; count: a small "1/8" counter top right (the real count of lines) */
  const FORMATS = [
    { id: "series-box", name: "Series box", ref: "https://www.tiktok.com/@eichbrothers/video/7680232647259442462",
      box: "start", boxY: 1060, show: "cap", cap: "karaoke", capY: 0.68, order: "best-first", stare: 0, pad: 0.12 },
    { id: "held-box", name: "Box held", ref: "https://www.tiktok.com/@mistieunderhill/video/7057552697867865390",
      box: "held", boxY: 290, show: "none", order: "said", stare: 0.3, pad: 0.2 },
    { id: "typed-quote", name: "Typed quote", ref: "https://www.tiktok.com/@cafe.hyale/video/7540593701509254407",
      box: "none", show: "type", order: "best-first", stare: 0.2, pad: 0.15 },
    { id: "series-tag", name: "Series tag", ref: "https://www.tiktok.com/@eichbrothers/video/7675031789106138398",
      box: "tag", show: "cap", cap: "karaoke", capY: 0.7, order: "said", stare: 0, pad: 0.12 },
    { id: "countdown", name: "Counting up", ref: "https://www.tiktok.com/@eichbrothers/video/7680232647259442462",
      box: "start", boxY: 1060, show: "cap", cap: "karaoke", capY: 0.68, order: "best-last", count: true, stare: 0, pad: 0.12 },
    { id: "stare", name: "The stare", ref: "https://www.tiktok.com/@mistieunderhill/video/7057552697867865390",
      box: "held", boxY: 290, show: "cap", cap: "classic", capY: 0.8, order: "said", stare: 1.0, pad: 0.15 },
    { id: "bubbles", name: "Message bubbles", ref: "https://www.tiktok.com/@cafe.hyale/video/7540593701509254407",
      box: "none", show: "bubble", order: "said", stare: 0.2, pad: 0.15 },
    { id: "one-line", name: "One line, big", ref: "https://www.tiktok.com/@cafe.hyale/video/7540593701509254407",
      box: "none", show: "big", order: "best-only", stare: 1.2, pad: 0.2 },
    { id: "off-script", name: "Small and quiet", ref: "https://www.tiktok.com/@third.culture.deli/video/7538067404337745174",
      box: "small", boxY: 1020, show: "cap", cap: "minimal", capY: 0.8, order: "said", stare: 0.1, pad: 0.15 },
    { id: "quote-hook", name: "Quote first", ref: "https://www.tiktok.com/@eichbrothers/video/7675031789106138398",
      box: "none", show: "quote", cap: "karaoke", capY: 0.68, order: "best-first", stare: 0, pad: 0.12 },
    { id: "quick-fire", name: "Quick fire", ref: "made",
      box: "start", boxY: 820, show: "cap", cap: "one-word", capY: 0.64, order: "best-first", stare: 0, pad: 0.05, max: 8 }
  ];
  const KEYS = ["box", "boxY", "show", "cap", "capY", "order", "count", "stare", "pad", "max"];

  T.add({
    id: "meme-customers-say", name: "Things customers say", lane: "meme", look: "talk",
    about: "You say the odd things your customers say, one after another, to camera. Each line becomes its own quick cut (in most looks the one that lands hardest comes first), under your series title.",
    steps: ["Film yourself saying the things customers say, one line at a time with a short pause between (restarts are fine)", "Type your series title if you like (\"Things customers say… Pt. 3\")", "Ethlenos cuts out the pauses and restarts and lines them up. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you saying the lines (join your clips first if you filmed several)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 10 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say each line as the customer says it, to camera, with a short pause between lines. Act it out: the face is the joke", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    labels: { say: "Your series title (optional)", what: "series title", placeholder: "Things customers say… Pt. 3", min: 0, max: 1, maxLen: MAX_TITLE, open: true,
      note: "Optional. Shown in a box at the start. Empty: the title you say at the start (if you say one), else \"Things customers say\"." },
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/m02.mp4?v=w3",
    poster: "next/at/m02.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + (+w.s).toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Things customers say\". A shop owner or staff member says to camera, one after another, the odd or funny things their customers say to them, acting the customer. Each line becomes its own quick cut.\n" +
        "RULES: only what is actually said. Every \"say\" is transcript words copied exactly as written (even misheard), in spoken order, from the first word of the line to its last. \"lines\" are the customer lines, up to " + MAX_LINES + ", in the order said, each one sentence or two that belong together (at most " + MAX_LINE_WORDS + " words). Leave out: the series title or intro said at the start (\"things customers say part three\"), false starts and restarts (keep only the last, complete take of a line), fillers on their own (um, okay, so), words to the viewer (\"wait, let me start again\") and any sign-off. \"best\" is the index in \"lines\" of the line that lands hardest, the one a viewer would quote. \"intro\" is the words of the series title or intro if one is said at the start (e.g. \"things customers say at the bakery\"), else empty. If the transcript is song lyrics, or not someone saying lines, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"intro\": {\"say\": \"\"},\n \"lines\": [{\"say\": \"\"}],\n \"best\": 0\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const opt = o || (ed && ed.opt) || {};
      const base = Object.assign({}, FORMATS[0]);
      if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
      const F = Object.assign(base, opt.format || {});
      // (a word the speech model stretched over a pause, "is" from 2.5 to 4.4 s, is taken as said at its end, for the cut)
      const W = (words || []).filter(okWord).map((w) => ({ i: w.i, s: +w.e - +w.s > 1.2 ? +w.e - 0.5 : +w.s, o: +w.s, e: +w.e, w: String(w.w) }));
      const len = +(ed && ed.length) || (W.length ? W[W.length - 1].e + 0.5 : 0);
      const media = ((ed && ed.media) || []).filter((m) => m && m.type === "video");
      const sp = speechProblem(W, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      const vid = media.length ? media[0] : null;
      if (!vid) throw new Error("Add the video of you saying the lines first.");
      const D = vid && +vid.duration > 0 ? +vid.duration : len;
      const BAG = T.saidBag ? T.saidBag(W) : null;

      // 1) the said intro (its words can be the series title), then each line, in order, as transcript words
      let cur = 0, intro = null;
      const iSay = A.intro && typeof A.intro === "object" ? A.intro.say : typeof A.intro === "string" ? A.intro : "";
      if (iSay && String(iSay).trim()) {
        const P = place(W, iSay, 0);
        if (P && W[P.i].s < Math.min(8, D * 0.3)) { intro = P; cur = P.j + 1; }
      }
      const raw = Array.isArray(A.lines) ? A.lines.slice(0, MAX_LINES + 5) : [];
      const lines = [];
      let bestK = -1;
      const bestIdx = Number.isInteger(+A.best) ? +A.best : -1;
      raw.forEach((L, k) => {
        const say = L && typeof L === "object" ? L.say : typeof L === "string" ? L : "";
        if (!say || lines.length >= MAX_LINES) return;
        const P = place(W, say, cur);
        if (!P || P.j - P.i + 1 > MAX_LINE_WORDS + 6) return;
        const shown = heard(W, P.i, P.j);
        if (!shown || (T.keepSaid && !T.keepSaid(shown, W, null, BAG))) return;
        if (k === bestIdx) bestK = lines.length;
        lines.push({ i: P.i, j: P.j, text: shown });
        cur = P.j + 1;
      });
      if (lines.length < 2 && F.order !== "best-only") throw new Error(FEW);
      if (!lines.length) throw new Error(FEW);
      if (bestK < 0) bestK = 0;

      // 2) the order: as said, the best one first, the best one last, or only the best one
      let order = lines.map((_, k) => k);
      if (F.order === "best-first" && bestK > 0) order = [bestK].concat(order.filter((k) => k !== bestK));
      else if (F.order === "best-last" && bestK < lines.length - 1) order = order.filter((k) => k !== bestK).concat(bestK);
      else if (F.order === "best-only") order = [bestK];
      if (F.max && order.length > F.max) {
        // keep the best and the first ones said
        const keep = new Set([bestK]);
        for (let k = 0; keep.size < F.max && k < order.length; k++) keep.add(order[k]);
        order = order.filter((k) => keep.has(k));
      }

      // 3) the clips: each line cut tight, from just before its first word to just after its last (plus the stare);
      //    a long pause inside a line (a breath, a misheard word far from the rest) is cut out too
      const PAD = clamp(+F.pad || 0.12, 0, 0.4), GAP = 0.75;
      const clips = [], spans = [];
      let t = 0;
      order.forEach((k, oi) => {
        const L = lines[k], s0 = t;
        const parts = [];
        let p0 = L.i;
        for (let q = L.i; q < L.j; q++) if (W[q + 1].s - W[q].e > GAP) { parts.push([p0, q]); p0 = q + 1; }
        parts.push([p0, L.j]);
        parts.forEach(([pi, pj], n) => {
          const last = n === parts.length - 1;
          const prevE = pi > 0 ? W[pi - 1].e : 0, nextS = pj + 1 < W.length ? W[pj + 1].o : D;   // the next word's start as heard: its caption stays out
          const a = Math.max(0, Math.min(W[pi].s, Math.max(prevE + 0.04, W[pi].s - PAD)));
          const stare = last ? Math.max(0, +F.stare || 0) : 0;
          let b = Math.min(D, Math.max(W[pj].e, Math.min(nextS - 0.04, W[pj].e + PAD + stare)));
          if (b - a < 0.4) b = Math.min(D, a + 0.4);
          // more of the video plays after this piece (the best line moved first): a piece that stops just short of
          // the file's end stops the app's fast export (B15 in audit/app-hunt/BUGS.md), so it runs to the very end
          if (!(last && oi === order.length - 1) && D - b > 0.001 && D - b < 0.6) b = D;
          if (!(b > a)) return;
          clips.push({ mediaId: vid.id, in: a, out: b });
          if (last) spans.push({ k: k, s: s0, e: t + (b - a), speak: t + (W[pj].e - a), text: L.text });
          t += b - a;
        });
      });
      if (!spans.length) throw new Error(FEW);
      const LEN = t;

      // 4) the series title: typed, else the intro as said, else the fixed heading
      const typed = Array.isArray(opt.labels) ? tidy(opt.labels.filter((x) => String(x || "").trim())[0] || "", MAX_TITLE) : "";
      const saidTitle = intro ? tidy(heard(W, intro.i, intro.j), MAX_TITLE).replace(/[.,;:!]+$/, "") : "";
      const title = typed || (saidTitle && (!T.keepSaid || T.keepSaid(saidTitle, W, null, BAG)) ? saidTitle.charAt(0).toUpperCase() + saidTitle.slice(1) : "") || HEADING;

      const texts = [], skip = [];
      const maxW = FW - 2 * 90;
      const firstE = spans[0].e;
      if (F.box === "start" || F.box === "held") {
        const W2 = wrapN(title, 56, 820, 34, 600, 3), dur = F.box === "held" ? LEN : Math.min(LEN, Math.max(1.8, Math.min(2.6, firstE)));
        texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: dur, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
          boxOpacity: 1, boxRadius: 0.24, y: (F.boxY + ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH, animOut: dur < LEN - 0.05 ? "fade" : null, animOutLen: 0.2 }));
      } else if (F.box === "tag") {
        const W2 = wrapN(title, 34, 560, 26, 600, 2), w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px, 600))) + W2.px * 1.2;
        texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: LEN, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
          boxOpacity: 0.95, boxRadius: 0.24, x: (72 + w / 2) / FW, y: (210 + ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH }));
      } else if (F.box === "small") {
        const W2 = wrapN(title, 34, 640, 26, 600, 2);
        texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: LEN, size: U(W2.px), weight: 600, shOpacity: 0.7, shBlur: 0.35, y: F.boxY / FH }));
      }

      // 5) each line, in the look's way (a line shown as a text keeps captions off for its span: never shown twice)
      if (F.show === "type") {
        spans.forEach((S) => {
          const W2 = wrapN("\u201C" + S.text + "\u201D", 58, 820, 34, 700, 4, MONO);
          texts.push(text({ text: W2.lines.join("\n"), start: S.s, dur: S.e - S.s - 0.03, size: U(W2.px), weight: 700, font: MONO, strokeW: 0.06, shOpacity: 0.5,
            y: (330 + ((W2.lines.length - 1) * W2.px * 1.15) / 2) / FH, animIn: "type", animInLen: Math.min(1.2, (S.speak - S.s) * 0.8) }));
        });
      } else if (F.show === "bubble") {
        // message bubbles stacking down the lower half (the face stays clear), a new screen of them once 3 are up
        const TOP = 1000, BOTTOM = 1600;
        let y = 0, onPage = [];
        const flush = (end) => { onPage.forEach((x) => { x.dur = Math.max(0.3, end - x.start - 0.02); }); onPage = []; y = 0; };
        spans.forEach((S) => {
          const W2 = wrapN(S.text, 50, 780, 34, 600, 4), h = W2.lines.length * W2.px * 1.25 + 46;
          if (onPage.length >= 3 || TOP + y + h > BOTTOM) flush(S.s);
          const w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px, 600))) + W2.px * 1.3;
          const tx = text({ text: W2.lines.join("\n"), start: S.s, dur: LEN - S.s, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
            boxOpacity: 0.97, boxRadius: 0.38, x: (80 + w / 2) / FW, y: (TOP + y + h / 2) / FH, animIn: "pop", animInLen: 0.18, align: "left" });
          texts.push(tx); onPage.push(tx);
          y += h + 22;
        });
      } else if (F.show === "big") {
        const S = spans[0], W2 = wrapN("\u201C" + S.text + "\u201D", 92, maxW, 50, 700, 5);
        texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: LEN, size: U(W2.px), weight: 700, strokeW: 0.05, shOpacity: 0.65, shBlur: 0.35, y: (1240 - ((W2.lines.length - 1) * W2.px * 1.2) / 2) / FH }));
      } else if (F.show === "quote") {
        // the first line (the best one) in a white speech box while it is said; the captions take over after it
        const S = spans[0], W2 = wrapN(S.text, 52, 720, 34, 600, 4);
        texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: S.e - 0.02, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
          boxOpacity: 1, boxRadius: 0.3, y: 1010 / FH, animOut: "fade", animOutLen: 0.15 }));
        skip.push({ s: 0, e: S.e });
      }
      if (F.count && spans.length > 1) spans.forEach((S, n) => {
        const s = (n + 1) + "/" + spans.length, px = 46, w = widthOf(s, px, 700);
        texts.push(text({ text: s, start: S.s, dur: S.e - S.s - 0.02, size: U(px), weight: 700, shOpacity: 0.7, x: (FW - 80 - w / 2) / FW, y: 200 / FH }));
      });
      const caps = (F.show === "cap" || F.show === "quote") && F.cap ? { style: F.cap, y: F.capY || 0.7, skip: skip } : null;

      return {
        clips: clips,
        texts: texts,
        captions: caps,
        sfx: [],
        summary: spans.length + " line" + (spans.length === 1 ? "" : "s") + (lines.length > spans.length ? " (of " + lines.length + " found)" : "") +
          (F.order === "best-first" ? ", the one that lands hardest first" : F.order === "best-last" ? ", the one that lands hardest last" : F.order === "best-only" ? ", only the one that lands hardest" : ", as you said them") +
          (F.box !== "none" ? ", series title \"" + title + "\"" + (typed ? "" : saidTitle ? " (as you said it)" : " (type your own to change it)") : "") + "."
      };
    }
  });
})();
