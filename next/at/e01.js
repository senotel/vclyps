/* ═══════════════════════════════════════════════════════════
   next/at/e01.js: Mistakes countdown (auto template tips-mistakes)
   Made from the Expert tips format E01 in ethlenos-dev (NO UPLOAD/autotemplate, nw_e01.py and the shared point
   engine nw_tips.py, twelve real "3 mistakes I see as a ___" shorts).

   One take of you talking to the camera. You say who you are and how many mistakes, then "number one", the mistake,
   and the fix, for each. Calm by design: you fill the frame and the only things added are
     - a small red title box at the top (two short lines), from the start until "number one"
     - per mistake, a small red box at the same place: "Mistake 1: brushing way too hard", from the first word after
       the number until the next number (the last one stays to the end)
     - under it, a small white "Do: ..." box from the moment you say the fix (only when you say one)
     - a gentle punch-in on each new number (the clip's own zoom keyframes)
     - plain captions, low
   Everything is plain editor texts and clip keyframes, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const findSaid = T._findSaid, norm = T.norm;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter";
  const RED = "#e5322d", WHITE = "#ffffff", INK = "#16161a";
  const TOP = 250, MAXW = 892, MAX_POINTS = 5, LINE = 1.15;
  const TALK = "This template follows what you say. Say each mistake out loud, then try again.";

  let ctx = null;
  function widthOf(text, px, weight) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 700) + " " + px + "px " + FONT + ", system-ui, sans-serif";
    return ctx.measureText(String(text)).width;
  }
  /* A short text into at most two lines that fit maxW, at the biggest pixel height from px down to min. Two lines are
     split where the longer one is shortest, so no lone word hangs on the second line. */
  function fitLines(text, px, maxW, min) {
    const ws = String(text).split(/\s+/).filter(Boolean);
    for (let z = px; z >= min; z -= 2) {
      if (widthOf(ws.join(" "), z) <= maxW) return { lines: [ws.join(" ")], px: z };
      let best = null;
      for (let k = 1; k < ws.length; k++) {
        const a = ws.slice(0, k).join(" "), b = ws.slice(k).join(" "), w = Math.max(widthOf(a, z), widthOf(b, z));
        if (w <= maxW && (!best || w < best.w)) best = { w: w, lines: [a, b] };
      }
      if (best) return { lines: best.lines, px: z };
    }
    return { lines: [ws.join(" ")], px: min };
  }
  // a text's box height in frame pixels (the editor's box: the lines plus 0.32 x size padding, 1.2 of it in height)
  const boxH = (n, px) => n * px * LINE + px * 0.32 * 1.2;
  // cut to max letters at a word
  function short(s, max) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    if (s.length <= max) return s;
    const cut = s.slice(0, max + 1).lastIndexOf(" ");
    return (cut > max * 0.5 ? s.slice(0, cut) : s.slice(0, max)).replace(/[,;:.\-]+$/, "").replace(/\s+(and|or|the|of|for|to|a|an|with|in|on|at|every|your|my)$/i, "");
  }

  /* The speech check (as nw_tips.py): fewer than ~1.2 words a second (music, ASMR, silence, where the speech model
     invents a few words) or words that come back like song lyrics. */
  function lyricsLike(words) {
    const lines = []; let cur = [];
    words.forEach((w, i) => {
      const c = norm(w.w); if (c) cur.push(c);
      const gap = i + 1 < words.length ? words[i + 1].s - (w.e != null ? w.e : w.s) : 9;
      if (gap > 0.45 || /[.!?,]$/.test(String(w.w).trim())) { if (cur.length >= 3) lines.push(cur.join(" ")); cur = []; }
    });
    if (lines.length >= 4) {
      const seen = {}; lines.forEach((l) => { seen[l] = (seen[l] || 0) + 1; });
      const rep = Object.keys(seen).reduce((a, k) => a + (seen[k] > 1 ? seen[k] : 0), 0);
      if (rep / lines.length >= 0.35) return true;
    }
    const toks = words.map((w) => norm(w.w)).filter(Boolean), tri = {};
    let n = 0;
    for (let i = 0; i + 2 < toks.length; i++) { const k = toks[i] + " " + toks[i + 1] + " " + toks[i + 2]; tri[k] = (tri[k] || 0) + 1; n++; }
    if (n >= 12 && Object.keys(tri).reduce((a, k) => a + (tri[k] >= 3 ? tri[k] : 0), 0) / n >= 0.25) return true;
    return false;
  }
  function talked(words, len) {
    const n = words.filter((w) => norm(w.w)).length;
    return n >= 12 && n / Math.max(1, len) >= 1.2 && !lyricsLike(words);
  }

  const NUMW = { 1: "one", 2: "two", 3: "three", 4: "four", 5: "five" };
  const isNumbered = (say) => norm(say).split(" ").some((x) => x === "number" || /^(one|two|three|four|five|first|second|third|fourth|fifth|lastly|finally|[1-5])$/.test(x));

  /* Formats: the same answer drawn the way one real "mistakes" video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/wave2/E01-mistakes-countdown/FORMATS.md). formats[0] is the look above, unchanged. What build() reads:
       title    "box" | "plain" | "none";  tBg, tFg (box colours), tY (top, px), tPx, tCase "as"|"upper",
                tStay (to the end), tMax (seconds at most; 0 = until the first number), tAt (starts this late, if there's room)
       point    "box" | "plain" | "none";  pBg, pFg, pY (top, px; under the title when it stays), pPx,
                pLabel "label" ("Mistake 1: ...") | "hash" ("#1: ...") | "dot" ("1. ...") | "bare"
       fix      "box" (a white "Do: ..." box under it, when said) | "bracket" (the fix in brackets, in the same box) | "none"
       num      null | { px, color, y (centre, fraction), hold }: a big "#2" on each number
       counter  a tiny "2/3" in the top right corner
       zoom     the punch-in on each number;  cap, capY  the caption style (the person's own pick wins) and height */
  const BLUE = "#2346d4", BLACK = "#111114";
  const FORMATS = [
    { id: "red-box", name: "Red boxes", ref: "https://www.tiktok.com/@drspf/video/7205679605552909614",
      title: "box", tBg: RED, tFg: WHITE, point: "box", pBg: RED, pFg: WHITE, pLabel: "label", fix: "box", zoom: true, cap: "classic", capY: 0.65 },
    { id: "fix-brackets", name: "Fix in brackets", ref: "https://www.tiktok.com/@drspf/video/7178923941350804782",
      title: "box", tBg: WHITE, tFg: INK, tY: 150, tPx: 48, point: "box", pBg: RED, pFg: WHITE, pY: 150, pPx: 44, pLabel: "hash", fix: "bracket", cap: "minimal", capY: 0.72 },
    { id: "black-title", name: "Black title", ref: "https://www.tiktok.com/@drweijian/video/7194817587937627419",
      title: "box", tBg: BLACK, tFg: WHITE, tY: 150, tPx: 50, tStay: true, point: "plain", pPx: 40, pLabel: "bare", cap: "minimal", capY: 0.72 },
    { id: "low-line", name: "Numbered line low", ref: "https://www.tiktok.com/@drdrayzday/video/7494420710752963886",
      title: "plain", tY: 170, tPx: 54, point: "plain", pY: 1330, pPx: 44, pLabel: "dot", cap: "minimal", capY: 0.6 },
    { id: "title-stays", name: "Blue title stays", ref: "https://www.tiktok.com/@yandhconsulting.ltd/video/7513968736429264150",
      title: "box", tBg: BLUE, tFg: WHITE, tY: 170, tPx: 52, tStay: true, point: "none", cap: "punch", capY: 0.68 },
    { id: "mid-lines", name: "Numbered lines", ref: "https://www.tiktok.com/@doctoryoun/video/7429748839965297951",
      title: "plain", tY: 150, tPx: 58, point: "plain", pY: 760, pPx: 48, pLabel: "dot", cap: "minimal", capY: 0.72 },
    { id: "stop-hook", name: "Big first words", ref: "https://www.tiktok.com/@howtofade101/video/7499340327166283051",
      title: "plain", tY: 170, tPx: 92, tCase: "upper", tMax: 3, point: "none", cap: "red-box", capY: 0.7 },
    { id: "red-mid", name: "Red tags lower", ref: "https://www.tiktok.com/@drspf/video/7161868252644412718",
      title: "box", tBg: RED, tFg: WHITE, tY: 1000, tPx: 50, tAt: 2.5, point: "box", pBg: RED, pFg: WHITE, pY: 1000, pPx: 44, pLabel: "hash", cap: "minimal", capY: 0.72 },
    { id: "number-pop", name: "Number pop", ref: "https://www.tiktok.com/@mikesherrard/video/7426368724971588870",
      title: "box", tBg: WHITE, tFg: INK, tY: 300, tPx: 60, tCase: "upper", tMax: 3, point: "none",
      num: { px: 130, color: "#ffd23f", y: 0.5, hold: 1.6 }, cap: "punch", capY: 0.62 },
    { id: "quiet-title", name: "Quiet title", ref: "https://www.tiktok.com/@melissa.san.roman/video/7359011067839696174",
      title: "plain", tY: 1060, tPx: 50, tMax: 4, point: "none", cap: "minimal", capY: 0.76 },
    { id: "white-label", name: "White label", ref: "https://www.tiktok.com/@marjoriealcazar_realtor/video/7635676253831417102",
      title: "box", tBg: WHITE, tFg: INK, tY: 780, tPx: 46, tStay: true, point: "none", cap: "minimal", capY: 0.74 },
    { id: "small-counter", name: "Small counter", ref: "made", title: "none", point: "none", counter: true, cap: "classic", capY: 0.68 }
  ];
  // a format leaves out what it doesn't name
  const QUIET = { title: "none", tBg: RED, tFg: WHITE, tY: TOP, tPx: 58, tCase: "as", tStay: false, tMax: 0, tAt: 0,
    point: "none", pBg: RED, pFg: WHITE, pY: TOP, pPx: 56, pLabel: "label", fix: "none", num: null, counter: false, zoom: false, cap: "classic", capY: 0.65 };

  T.add({
    id: "tips-mistakes", name: "Mistakes countdown", lane: "talk", look: "talk", formats: FORMATS,
    about: "You, to the camera: \"three mistakes I see as a dentist\" (or whatever you do). A small red box names each mistake as you say its number, and a small white box shows the fix when you say it.",
    steps: ["You say who you are and how many mistakes, then \"number one\", the mistake and the fix, for each", "Ethlenos listens for each number, mistake and fix", "A small box names each one as you say it. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 200, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say who you are and how many mistakes (\"I'm a dentist, three mistakes I see every week\"), then for each: \"number one\", the mistake, then the fix. 2 to 5 mistakes", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/e01.mp4",
    poster: "next/at/e01.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Mistakes countdown\". An expert talks to the camera: who they are and how many mistakes, then each mistake by number (\"number one ...\"), each followed by the fix. A small title box shows at the start; a small red box names each mistake from when its number is said; a small white box shows the fix when it is said.\n" +
        "RULES: 2 to " + MAX_POINTS + " points, in spoken order. Use only what the creator actually says: never add a fact, a result, a price, a product or a promise. Each \"say\"/\"fixSay\" is transcript word(s) copied exactly as written (even misheard), each after the one before it. \"mistake\" and \"fix\" are short plain words from what is said, lower case except names. \"fix\" is what to do instead, starting with a verb as said (\"use a soft brush\"); leave fix and fixSay empty when no fix is said. If the transcript has no numbered points or mistakes at all, return {\"points\": []}.\n" +
        "JSON to return:\n{\n \"title\": [\"line one, max 24 letters\", \"line two, max 24 letters\"],  // the creator's opening line, e.g. 3 mistakes I see / every single week\n" +
        " \"label\": \"the word the creator uses for the points, singular, max 12 letters (Mistake if unsure)\",\n" +
        " \"points\": [{\n  \"n\": 1,\n  \"say\": \"the transcript word(s) where the point starts, e.g. number one\",\n  \"mistake\": \"max 40 letters\",\n  \"fixSay\": \"the transcript word(s) where the fix starts, or empty\",\n  \"fix\": \"max 34 letters, or empty\"\n }]\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, QUIET, (o && o.format) || FORMATS[0]);
      const len = ed.length;
      if (!talked(words, len)) throw new Error(TALK);
      if (!A || !Array.isArray(A.points) || !A.points.length) throw new Error("No numbered mistakes were heard. Say \"number one\", the mistake, then the fix, for each one, and try again.");

      // 1) each point where it is said, in order; a "say" copied a little wrong is tried as "number N"
      const P = [];
      let from = 0;
      A.points.forEach((p, k) => {
        if (!p || P.length >= MAX_POINTS) return;
        let say = String(p.say || "").trim(), i = say ? findSaid(words, say, from) : -1;
        const n = +p.n > 0 ? Math.round(+p.n) : P.length + 1;
        if (i < 0 && NUMW[n]) { for (const alt of ["number " + NUMW[n], "number " + n]) { i = findSaid(words, alt, from); if (i >= 0) { say = alt; break; } } }
        if (i < 0) return;
        const mistake = short(p.mistake, 40);
        if (!mistake) return;
        const k2 = norm(say).split(" ").filter(Boolean).length;
        // "number one" comes first and the mistake follows: its box comes with the first word after the number
        const show = isNumbered(say) && i + k2 < words.length ? words[i + k2].s : words[i].s;
        P.push({ n: n, t: words[i].s, show: show, i: i, mistake: mistake, fix: short(p.fix, 34), fixSay: String(p.fixSay || "").trim() });
        from = i + 1;
      });
      if (P.length < 2) throw new Error("Fewer than 2 mistakes could be matched to what you said. Say \"number one\", the mistake, then the fix, for each one, and try again.");
      P.forEach((p, k) => {
        p.end = k + 1 < P.length ? P[k + 1].t - 0.05 : len;
        p.fixAt = -1;
        if (p.fix && p.fixSay) {
          const j = findSaid(words, p.fixSay, p.i + 1);
          if (j >= 0 && words[j].s < p.end - 0.4) p.fixAt = Math.max(words[j].s, p.show + 0.4);
        }
      });

      const texts = [];
      const box = (o) => Object.assign({ font: FONT, weight: 700, color: WHITE, boxOn: true, boxColor: RED, boxOpacity: 1, boxRadius: 0.3,
        strokeW: 0, shadow: false, x: 0.5, animIn: "fade", animInLen: 0.2 }, o);
      // plain words: white with a thin black outline, no box
      const plain = (o) => Object.assign({ font: FONT, weight: 700, color: WHITE, boxOn: false, strokeColor: "#000000", strokeW: 0.08, shadow: false,
        x: 0.5, animIn: "fade", animInLen: 0.2 }, o);
      // a block's height in frame pixels: boxed (with the box's padding) or plain
      const blockH = (n, px, boxed) => boxed ? boxH(n, px) : n * px * LINE;
      const draw = (kind, bg, fg, o) => kind === "box" ? box(Object.assign({ boxColor: bg, color: fg }, o)) : plain(o);

      // 2) the title, from the start until the first number (left out when the first number comes right away),
      //    or for a few seconds, or to the end
      const title = (Array.isArray(A.title) ? A.title : [A.title]).map((x) => short(x, 26)).filter(Boolean).slice(0, 2)
        .map((l) => F.tCase === "upper" ? l.toUpperCase() : l);
      const tStart = F.tAt && P[0].t - 0.1 - F.tAt >= 1.5 ? F.tAt : 0;
      let tEnd = F.tStay ? len : P[0].t - 0.1;
      if (F.tMax && !F.tStay) tEnd = Math.min(tEnd, tStart + F.tMax);
      let under = F.pY;   // where the points start (under a title that stays)
      if (F.title !== "none" && title.length && (F.tStay || tEnd - tStart >= 1.0)) {
        let px = F.tPx; while (px > 40 && Math.max.apply(null, title.map((l) => widthOf(l, px))) > MAXW) px -= 2;
        const th = blockH(title.length, px, F.title === "box");
        texts.push(draw(F.title, F.tBg, F.tFg, { text: title.join("\n"), start: tStart, dur: Math.max(0.5, tEnd - tStart), size: U(px), y: (F.tY + th / 2) / FH, animInLen: 0.15 }));
        if (F.tStay) under = Math.max(F.pY, F.tY + th + 14);
      }

      // 3) per point: its line (a box or plain words) and the fix, when it is said
      const label = short(A.label || "Mistake", 12).replace(/^./, (c) => c.toUpperCase()) || "Mistake";
      const cap1 = (s) => s.replace(/^./, (c) => c.toUpperCase());
      const head = (p) => F.pLabel === "hash" ? "#" + p.n + ": " + p.mistake : F.pLabel === "dot" ? p.n + ". " + cap1(p.mistake) : F.pLabel === "bare" ? cap1(p.mistake) : label + " " + p.n + ": " + p.mistake;
      if (F.point !== "none") P.forEach((p) => {
        const boxed = F.point === "box";
        let r = fitLines(head(p), F.pPx, MAXW, 40);
        let lines = r.lines, px = r.px;
        if (F.fix === "bracket" && p.fix) {
          const f = fitLines("(" + cap1(p.fix) + ")", px, MAXW, 32);
          px = Math.min(px, f.px);
          if (f.px < r.px) lines = fitLines(head(p), px, MAXW, 32).lines;
          lines = lines.concat(f.lines);
        }
        const rh = blockH(lines.length, px, boxed);
        texts.push(draw(F.point, F.pBg, F.pFg, { text: lines.join("\n"), start: p.show, dur: Math.max(0.5, p.end - p.show), size: U(px), y: (under + rh / 2) / FH, animIn: boxed ? "pop" : "fade", animInLen: boxed ? 0.25 : 0.2 }));
        if (F.fix === "box" && p.fixAt >= 0) {
          const f = fitLines("Do: " + p.fix, 46, MAXW - 40, 36);
          const fh = boxH(f.lines.length, f.px);
          texts.push(box({ text: f.lines.join("\n"), start: p.fixAt, dur: Math.max(0.4, p.end - p.fixAt), size: U(f.px), color: INK, boxColor: WHITE,
            y: (under + rh + 10 + fh / 2) / FH, animInLen: 0.2 }));
        }
      });

      // 4) the formats' small extras: a big "#2" on each number, or a tiny "2/3" in the corner
      P.forEach((p) => {
        if (F.num) {
          const d = Math.min(F.num.hold, p.end - p.t);
          if (d >= 0.4) texts.push(plain({ text: "#" + p.n, start: p.t, dur: d, size: U(F.num.px), color: F.num.color, strokeW: 0.06, y: F.num.y, animIn: "pop", animInLen: 0.2 }));
        }
        if (F.counter) {
          const t = p.n + "/" + P.length, cpx = 44;
          texts.push(plain({ text: t, start: p.show, dur: Math.max(0.5, p.end - p.show), size: U(cpx), x: (FW - 70 - widthOf(t, cpx) / 2) / FW, y: 150 / FH }));
        }
      });

      // 5) the punch-in: on each number the clip eases (0.3 s) in to 1.07, out to 1, in again ...
      const zoom = [[0, 1, "linear"]];
      let prev = 1;
      if (F.zoom) P.forEach((p, k) => {
        const to = k % 2 === 0 ? 1.07 : 1, s = Math.max(0.01, p.t);
        zoom.push([s, prev, "out"], [s + 0.3, to, "linear"]);
        prev = to;
      });

      return {
        clip: F.zoom ? { zoom: 1, kf: { zoom: zoom } } : {},
        texts: texts,
        sfx: [],
        captions: { style: (o && o.capStyle) || F.cap, y: F.capY },
        summary: P.length + " mistakes: " + P.map((p) => p.mistake).join("; ")
      };
    }
  });
})();
