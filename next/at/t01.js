/* ═══════════════════════════════════════════════════════════
   next/at/t01.js: Things I'd never do (auto template talk-never-do)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "4. Things I'd never do as a ___"). Folder: examples/wave3/T01-never-do. Goal: follows (authority plus an insider
   confession: "5 things I would never do with my own dog as a vet").

   The real ones (a vet at 459K with 1,017 comments, a dog trainer at 411K, a dermatologist at 280K, a tattooist at
   2.4M) are one take to camera. The opening line names who they are and how many ("here are five things I would never
   do as a vet", fingers up); a box at the top carries that line for the first seconds. Then each thing, by number,
   with a small box naming it while it is said, sometimes a picture as proof. It ends on the last thing and, often,
   a said "let me know in the comments".
     - the video plays as filmed (one look cuts it down to the lines that matter)
     - the title is the creator's own opening line, as heard (lead-ins like "so, here are" left out, a said "five" as 5)
     - each item's box holds at most six of the creator's words from that item, checked against what was said there;
       its number shows only when the creator said it ("number four")
     - a count ("2/5") shows only when the count was said in the title and every item was numbered aloud
     - pictures or clips added after the video show with the items, in order, in the looks that use them
     - captions step aside while a box shows the same words
   The AI only points at the title, the items, a said "who I am" line and the comment ask, and copies their words.
   Everything is plain clips, texts, overlays and captions, editable after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm, findSaid = T._findSaid;
  const clamp = T.clamp || ((v, a, b) => Math.min(b, Math.max(a, v)));

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter", COND = "Oswald", SERIF = "DM Serif Display";
  const RED = "#e5322d", WHITE = "#ffffff", INK = "#141418", BLACK = "#111114";
  const MAX_ITEMS = 8, MAX_TITLE = 72, MAX_LABEL = 44, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Say your list out loud to the camera (\"three things I'd never do as a ...\", then each one), then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const FEW = "Fewer than 2 things could be matched to what you said. Say the first thing, then the next (\"number one ...\", \"number two ...\"), and try again.";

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
    return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
      shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: null }, o);
  }
  const GLUE_END = /\s+(and|or|the|of|for|to|a|an|with|in|on|at|as|so|but|is|are|was|your|my|our|than|from|about|into|that|because|like|i|you|it|its|this|these|be|if|who|has|have|when|which|without|while)$/i;
  // cut to max letters at a word, without a dangling joining word
  function cut(s, max) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "");
    if (s.length > max) { const c = s.slice(0, max + 1), sp = c.lastIndexOf(" "); s = sp > max * 0.45 ? c.slice(0, sp) : s.slice(0, max); }
    for (let k = 0; k < 3; k++) s = s.replace(/[\s,;:\-–—]+$/, "").replace(GLUE_END, "");
    return s.trim();
  }
  const cap1 = (s) => String(s).replace(/^./, (c) => c.toUpperCase());

  // the speech check every "follow what you say" template shares (next/at/_speech.js), else the same sums here
  function speechProblem(words, len) {
    const n = words.filter((w) => norm(w.w)).length, wps = n / Math.max(1, len || 1);
    if (n < 8 || wps < MIN_WPS) return SAY_IT;
    if (window.EthSpeech && window.EthSpeech.check && window.EthSpeech.check(words, len).reason === "lyrics") return MUSIC;
    return "";
  }
  const okWord = (w) => w && norm(w.w) && isFinite(+w.s) && isFinite(+w.e) && +w.e >= +w.s;
  const FILL = new Set(["um", "uh", "erm", "er", "uhm", "umm", "hmm", "mm"]);
  // the transcript words i..j as heard, fillers out, spaces tidied (what goes on screen is only ever these)
  function heard(W, i, j) {
    const out = [];
    for (let k = Math.max(0, i); k <= Math.min(j, W.length - 1); k++) {
      const raw = String(W[k].w).trim();
      if (FILL.has(norm(raw))) continue;
      out.push(raw);
    }
    return out.join(" ").replace(/\s+/g, " ").replace(/ -(?=\w)/g, "-").replace(/^[\s,;:\-–—.]+|[\s,;:\-–—]+$/g, "").trim();
  }
  function endOf(W, i, phrase) {
    const want = norm(phrase).split(" ").filter(Boolean).length;
    let got = 0;
    for (let k = i; k < W.length; k++) { got += norm(W[k].w).split(" ").filter(Boolean).length; if (got >= want) return k; }
    return W.length - 1;
  }
  /* Where a run the AI copied is, from word `from` on: { i, j } or null. The whole run first; else its first and last
     three words (the AI copied the middle wrong), as long as they are close together. */
  function place(W, say, from, maxWords) {
    const s = String(say || "").trim();
    const toks = norm(s).split(" ").filter(Boolean);
    if (!toks.length || toks.length > (maxWords || 40)) return null;
    let i = findSaid(W, s, from);
    if (i >= 0) return { i: i, j: Math.max(i, endOf(W, i, s)) };
    if (toks.length < 4) return null;
    const a = toks.slice(0, 3).join(" "), b = toks.slice(-3).join(" ");
    i = findSaid(W, a, from);
    if (i < 0) return null;
    const k = findSaid(W, b, i + 1);
    if (k < 0) return null;
    const j = endOf(W, k, b);
    return j - i <= toks.length + 6 && j - i >= Math.floor(toks.length / 2) ? { i: i, j: j } : null;
  }
  const sentenceEnd = (w) => /[.!?]["”]?$/.test(String(w && w.w).trim());

  // numbers said as words, for the count in the title and the number of each item
  const NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
  const numOf = (t) => (NUMS[t] != null ? NUMS[t] : ORD[t] != null ? ORD[t] : /^\d{1,2}$/.test(t) ? +t : 0);
  // "number four", "four,", "the fourth thing", "4." at the start of an item: its said number, else 0
  function saidNumber(W, i, si) {
    for (let k = Math.max(0, i - 2); k < Math.min(W.length, Math.max(si, i + 1) + 1); k++) {
      const t = norm(W[k].w);
      if (t === "number" && k + 1 < W.length && numOf(norm(W[k + 1].w))) return numOf(norm(W[k + 1].w));
      if (ORD[t] != null) return ORD[t];
      if (k >= i && k < si && numOf(t)) return numOf(t);
    }
    return 0;
  }
  // the words at the start of an item that only number it ("and number two, the second thing is")
  const LEAD_ITEM = /^(and|so|okay|ok|alright|now|number|no|the|my|next|then|lastly|finally|last|also|thing|things|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\d{1,2})$/;
  // the words before a title that only lead in to it ("so, okay, here are")
  const LEAD_TITLE = /^(so|okay|ok|alright|right|well|and|hey|hi|hello|guys|everyone|here|heres|are|there|theres|today|now|like|um|uh)$/;

  /* The looks. Each copies one real "things I'd never do" video (ref), or is made plain. Places are pixels on 1080 x 1920.
     title:  box | plain | none: the said opening line; tBg tFg (box colours), tFont, tCase ("upper" | "as"), tY (top, px),
             tPx, tStay (held to the end), tMax (seconds at most; it ends sooner when the first item starts)
     item:   box | plain | serif | none: each item's words while it is said; iBg iFg, iFont, iCase, iY (top, px), iPx,
             iHold (seconds; 0 = until the next item)
     pic:    card (a picture added after the video pops top-centre for 2.5 s with each item) | full (it fills the frame
             for the first 3 s of the item, the item's words over it) | null
     num:    a big said number pops when it is said; counter: a small "2/5" top right (only when said)
     cred:   the said "who I am" line in a small box low for a few seconds; ask: box (the said comment ask, held) | none
     cut:    only the title, each item's first lines and the ask are kept (jump cuts); zoom: a gentle punch-in per item
     cap, capY, hl: the caption style, its height and whether its coloured key word stays on (null cap = none) */
  const FORMATS = [
    { id: "red-title", name: "Red title", ref: "https://www.tiktok.com/@ben.the.vet/video/7675729665276890401",
      title: "box", tBg: RED, tFg: WHITE, tFont: COND, tCase: "upper", tY: 250, tPx: 58, tMax: 9,
      item: "box", iBg: WHITE, iFg: INK, iFont: COND, iCase: "upper", iY: 250, iPx: 52, iHold: 4.5, ask: "box", zoom: true, cap: "subtitle-light", capY: 0.72, hl: false },
    { id: "title-held", name: "Title held", ref: "https://www.tiktok.com/@jglam6/video/7123303083555261701",
      title: "box", tBg: RED, tFg: WHITE, tFont: FONT, tCase: "as", tY: 1120, tPx: 50, tStay: true, item: "none", cap: null },
    { id: "white-title", name: "White title", ref: "https://www.tiktok.com/@shereeneidriss/video/7319877036003183902",
      title: "box", tBg: WHITE, tFg: INK, tFont: FONT, tCase: "as", tY: 230, tPx: 54, tMax: 4, item: "none", ask: "box", cap: "minimal", capY: 0.7, hl: false },
    { id: "picture-items", name: "Picture per item", ref: "https://www.tiktok.com/@hairbykenziek/video/7082855510760017198",
      title: "plain", tFont: SERIF, tCase: "upper", tY: 840, tPx: 64, tMax: 8, item: "serif", iFont: SERIF, iCase: "as", iY: 1180, iPx: 58, iHold: 0, pic: "full", cap: null },
    { id: "mic-caps", name: "Big captions", ref: "https://www.tiktok.com/@themindfultattooist/video/7614975677040692511",
      title: "none", item: "none", zoom: true, cap: "karaoke", capY: 0.6, hl: true },
    { id: "proof-card", name: "Proof card", ref: "https://www.tiktok.com/@ben.the.vet/video/7675729665276890401",
      title: "box", tBg: RED, tFg: WHITE, tFont: COND, tCase: "upper", tY: 250, tPx: 58, tMax: 9,
      item: "box", iBg: WHITE, iFg: INK, iFont: COND, iCase: "upper", iY: 250, iPx: 50, iHold: 2.5, pic: "card", cap: "subtitle-light", capY: 0.72, hl: false },
    { id: "counter", name: "Finger counter", ref: "https://www.tiktok.com/@shereeneidriss/video/7319877036003183902",
      title: "box", tBg: WHITE, tFg: INK, tFont: FONT, tCase: "as", tY: 1100, tPx: 48, tMax: 5, item: "none", counter: true, cap: "classic", capY: 0.7, hl: false },
    { id: "who-i-am", name: "Who I am", ref: "https://www.tiktok.com/@themindfultattooist/video/7614975677040692511",
      title: "plain", tFont: FONT, tCase: "upper", tY: 230, tPx: 54, tMax: 6, cred: true,
      item: "plain", iFont: FONT, iCase: "as", iY: 230, iPx: 50, iHold: 3.5, cap: "minimal", capY: 0.72, hl: false },
    { id: "quick-cut", name: "Quick cut", ref: "https://www.tiktok.com/@denathedentist/video/7690599582497049869",
      title: "box", tBg: WHITE, tFg: INK, tFont: FONT, tCase: "as", tY: 1060, tPx: 52, tMax: 6,
      item: "box", iBg: RED, iFg: WHITE, iFont: FONT, iCase: "as", iY: 250, iPx: 48, iHold: 0, cut: true, ask: "box", cap: "punch", capY: 0.7, hl: true },
    { id: "plain-mid", name: "Plain and low", ref: "https://www.tiktok.com/@jglam6/video/7123303083555261701",
      title: "plain", tFont: FONT, tCase: "as", tY: 1060, tPx: 56, tMax: 7, item: "plain", iFont: FONT, iCase: "as", iY: 1160, iPx: 50, iHold: 3.5, cap: "minimal", capY: 0.8, hl: false },
    { id: "number-pop", name: "Number pop", ref: "https://www.tiktok.com/@shereeneidriss/video/7319877036003183902",
      title: "box", tBg: BLACK, tFg: WHITE, tFont: FONT, tCase: "as", tY: 230, tPx: 48, tMax: 5, item: "none", num: true, zoom: true, cap: "classic", capY: 0.72, hl: false }
  ];
  const KEYS = ["title", "tBg", "tFg", "tFont", "tCase", "tY", "tPx", "tStay", "tMax", "item", "iBg", "iFg", "iFont", "iCase", "iY", "iPx", "iHold",
    "pic", "num", "counter", "cred", "ask", "cut", "zoom", "cap", "capY", "hl"];

  T.add({
    id: "talk-never-do", name: "Things I'd never do", lane: "talk", look: "talk",
    about: "You, to the camera: \"three things I'd never do as a vet\" (or whatever you do), then each one. Your opening line shows in a box at the start and, in most looks, each thing gets a small box in your own words as you say it. Pictures you add after the video can show with each thing.",
    steps: ["Film yourself saying how many things and who you are, then each one (\"number one ...\"). End with a question for the comments if you like", "Add a picture for each thing after the video if you want (optional)", "Ethlenos listens for your opening line and each thing and puts them in boxes. You can change any of it after"],
    needs: [
      { id: "one", say: "A video of you talking to the camera first (pictures or clips for the things can come after it)", check: (m) => m.length >= 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length >= 1 && m[0].type === "video" && m[0].duration >= 15 && m[0].duration <= 200, wait: (m) => m.length >= 1 && !m[0].duration },
      { id: "say", say: "Say who you are and how many (\"four things I would never do as a dentist\"), then each one by number. 2 to 8 things", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length >= 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/t01.mp4?v=w3",
    poster: "next/at/t01.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Things I'd never do\". An expert or business owner says to camera how many things they would never do in their trade (\"five things I would never do as a vet\"), then each one, usually by number. Their opening line shows in a box; each thing gets a small box with a few of their own words while it is said.\n" +
        "RULES: only what is actually said. Every \"say\" is a run of transcript words copied exactly as written (even misheard), in spoken order. Never reword, summarise or add a word. " +
        "\"title\" is the opening line that names the list (e.g. \"here are five things I would never do with my own dog as a vet\"), 4 to 20 words; empty if there is none. " +
        "\"job\" is the creator's trade as said (e.g. \"vet\"), 1 to 3 transcript words, or empty. " +
        "\"intro\" is the line where they say who they are (e.g. \"I've been a dentist for twelve years\"), or empty. " +
        "\"items\" are the things, 2 to " + MAX_ITEMS + ", in spoken order: \"say\" is the words where the thing starts (with its number if one is said, e.g. \"number four I wouldn't use\"), \"label\" is 2 to 6 words copied from that thing's own sentence that name it (e.g. \"use a retractable lead\"), as said. " +
        "\"ask\" is a said question for the comments (e.g. \"let me know in the comments\"), or empty. If the transcript is song lyrics, or not someone talking, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"title\": {\"say\": \"\"},\n \"job\": \"\",\n \"intro\": {\"say\": \"\"},\n \"items\": [{\"n\": 1, \"say\": \"\", \"label\": \"\"}],\n \"ask\": {\"say\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const opt = o || (ed && ed.opt) || {};
      const base = Object.assign({}, FORMATS[0]);
      if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
      const F = Object.assign(base, opt.format || {});
      const W = (words || []).filter(okWord).map((w) => ({ s: +w.s, e: +w.e, w: String(w.w) }));
      const media = ((ed && ed.media) || []).filter((m) => m && (m.type === "video" || m.type === "image"));
      const vid = media.find((m) => m.type === "video") || null;
      const len = +(ed && ed.length) || (vid && +vid.duration) || (W.length ? W[W.length - 1].e + 0.5 : 0);
      const sp = speechProblem(W, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      const Wn = W.filter((w) => w.s < len - 0.05);
      const BAG = T.saidBag ? T.saidBag(Wn) : null;
      const keep = (t, a, b) => !T.keepSaid || !!(a == null ? T.keepSaid(t, Wn, null, BAG) : T.keepSaid(t, Wn.slice(Math.max(0, a), b), null));

      // 1) the items, where they are said, in order
      const raw = Array.isArray(A.items) ? A.items.slice(0, MAX_ITEMS + 6) : [];
      const P = [];
      let from = 0;
      raw.forEach((it, k) => {
        if (!it || typeof it !== "object" || P.length >= MAX_ITEMS) return;
        let say = typeof it.say === "string" ? it.say.trim() : "";
        let at = say ? place(Wn, say, from, 30) : null;
        const nAI = Math.round(+it.n);
        if (!at && nAI >= 1 && nAI <= 12) {
          const nw = Object.keys(NUMS).find((x) => NUMS[x] === nAI);
          for (const alt of ["number " + nw, "number " + nAI]) { const q = place(Wn, alt, from, 4); if (q) { at = q; say = alt; break; } }
        }
        if (!at || Wn[at.i].s > len - 0.8) return;
        let si = at.i;
        while (si < Wn.length - 1 && si <= at.j + 1 && LEAD_ITEM.test(norm(Wn[si].w))) si++;
        if (P.length && Wn[at.i].s < P[P.length - 1].t + 1.0) { from = at.i + 1; return; }
        P.push({ i: at.i, si: si, t: Wn[at.i].s, show: Wn[si].s, n: saidNumber(Wn, at.i, si), label: typeof it.label === "string" ? it.label : "" });
        from = at.i + 1;
      });
      if (P.length < 2) throw new Error(FEW);

      // 2) the said opening line (the title), before the first item
      let title = "", tI = -1, tJ = -1, tCount = 0;
      const tSay = A.title && typeof A.title === "object" ? A.title.say : typeof A.title === "string" ? A.title : "";
      if (tSay && String(tSay).trim()) {
        const q = place(Wn, tSay, 0, 40);
        if (q && q.i < P[0].i && Wn[q.i].s < Math.max(12, len * 0.3)) {
          let a = q.i; const b = Math.min(q.j, P[0].i - 1);
          while (a < b && (LEAD_TITLE.test(norm(Wn[a].w)) || FILL.has(norm(Wn[a].w)))) a++;
          if (b - a >= 2) {
            tI = a; tJ = b;
            const ws = heard(Wn, a, b).split(" ");
            // a count said at the start ("five things") is shown as a numeral (5 things), as the real ones do
            const c0 = NUMS[norm(ws[0])];
            if (c0 >= 2) { ws[0] = String(c0); tCount = c0; } else if (/^\d{1,2}$/.test(norm(ws[0]))) tCount = +norm(ws[0]);
            title = ws.join(" ").replace(/[.!?,;:]+$/, "");
            if (title.length > MAX_TITLE) {
              // a long line: up to its trade ("... as a vet") when the job is said in it, else cut at a word
              const job = typeof A.job === "string" ? norm(A.job) : "";
              const nt = title.split(" ");
              let end = -1;
              if (job) for (let k = 0; k < nt.length; k++) { if (norm(nt.slice(0, k + 1).join(" ")).endsWith(job) && nt.slice(0, k + 1).join(" ").length <= MAX_TITLE) end = k; }
              // else end before a clause ("... my own houseplants | as somebody who ..."), else cut at a word
              let br = -1;
              if (end < 3) for (let k = 4; k < nt.length; k++) { if (nt.slice(0, k).join(" ").length > MAX_TITLE) break; if (/^(as|who|because|since|when|which|while|but|so|after|before|and)$/i.test(norm(nt[k])) || /[,;:]$/.test(nt[k - 1])) br = k; }
              title = end >= 3 ? nt.slice(0, end + 1).join(" ") : br > 0 ? nt.slice(0, br).join(" ") : cut(title, MAX_TITLE);
              title = title.replace(/[.!?,;:]+$/, "");
            }
            if (!keep(title, a, b + 1)) title = "";
          }
        }
      }

      // 3) each item's words: the AI's label when every word of it is said in that item, else the said words
      P.forEach((p, k) => {
        const stop = k + 1 < P.length ? P[k + 1].i : Wn.length;
        let lab = cut(p.label, MAX_LABEL);
        if (lab.split(" ").length > 7 || !keep(lab, p.i, stop)) lab = "";
        if (!lab) {
          // the said words from the first word after the number to a comma or the sentence's end (11 at most, a restart said once)
          const got = [];
          for (let q = p.si; q < stop && got.length < 11; q++) {
            const raw = String(Wn[q].w).trim(), t = norm(raw);
            if (FILL.has(t)) { if (got.length >= 2) break; continue; }
            if (!got.length || norm(got[got.length - 1]) !== t) got.push(raw);
            if (sentenceEnd(Wn[q]) || (got.length >= 3 && /[,;:]$/.test(raw))) break;
          }
          // "I would never" is the list's own frame: the thing is what follows it
          while (got.length > 2 && /^(i|id|ive|would|wouldnt|never|not|ever|will|wont|dont|do)$/.test(norm(got[0]))) got.shift();
          lab = cut(got.join(" ").replace(/[.!?]+$/, ""), MAX_LABEL);
          if (lab && !keep(lab, p.i, stop)) lab = "";
        }
        p.label = lab.replace(/[.!?,;:]+$/, "");
        p.stop = stop;
        // when the label's words are said: captions step aside for them while the box shows
        const lt = norm(p.label).split(" ").filter(Boolean);
        p.saidTo = -1;
        if (lt.length) for (let q = p.si; q < Math.min(stop, p.si + 16); q++) if (norm(Wn[q].w) === lt[lt.length - 1]) { p.saidTo = Wn[q].e; break; }
      });
      const numbered = P.every((p) => p.n > 0);

      // 4) the said "who I am" line and the comment ask
      let cred = null, ask = null;
      const cSay = A.intro && typeof A.intro === "object" ? A.intro.say : "";
      if (F.cred && cSay && String(cSay).trim()) {
        const q = place(Wn, cSay, 0, 24);
        if (q && Wn[q.i].s < len * 0.5) { const s = cut(heard(Wn, q.i, q.j).replace(/[.!?]+$/, ""), 84); if (s && keep(s, q.i, q.j + 1)) cred = { s: Wn[q.i].s, e: Wn[q.j].e, text: cap1(s) }; }
      }
      if (F.cred && !cred && typeof A.job === "string" && A.job.trim()) {
        // only the trade, as said, while the title is said
        const j = cut(A.job, 24);
        const ji = findSaid(Wn, j, 0);
        // (not when the opening line already says it: "Dentist" under "... as a dentist" is the same word twice)
        const inTitle = title && (" " + norm(title) + " ").indexOf(" " + norm(j) + " ") >= 0;
        if (j && ji >= 0 && ji < P[0].i && j.split(" ").length <= 3 && keep(j) && !inTitle) cred = { s: Wn[ji].s, e: Wn[ji].e + 2, text: cap1(j) };
      }
      const aSay = A.ask && typeof A.ask === "object" ? A.ask.say : typeof A.ask === "string" ? A.ask : "";
      if (aSay && String(aSay).trim()) {
        const last = P[P.length - 1];
        const q = place(Wn, aSay, last.i + 1, 24);
        if (q && Wn[q.i].s > last.t + 1 && Wn[q.i].s < len - 0.3) { const s = cut(heard(Wn, q.i, q.j), 64); if (s && keep(s, q.i, q.j + 1)) ask = { i: q.i, s: Wn[q.i].s, e: Wn[q.j].e, text: cap1(s) }; }
      }

      // 5) item spans on the source timeline
      P.forEach((p, k) => {
        const next = k + 1 < P.length ? P[k + 1].t - 0.05 : (ask && F.ask === "box" ? ask.s - 0.05 : len);
        p.end = Math.max(p.show + 0.5, next);
      });

      // 6) the cut (one look): the title, each item's first lines and the ask; everything else is mapped onto it
      let segs = null;
      if (F.cut) {
        segs = [];
        const add = (a, b) => { a = clamp(a, 0, len); b = clamp(b, 0, len); if (b - a < 0.3) return; const L = segs[segs.length - 1]; if (L && a <= L.b + 0.05) L.b = Math.max(L.b, b); else segs.push({ a: a, b: b }); };
        if (tI >= 0) add(Wn[tI].s < 2 ? 0 : Wn[tI].s - 0.15, Wn[tJ].e + 0.25);
        else add(0, Math.min(P[0].t - 0.1, 2.5));
        P.forEach((p, k) => {
          let e = p.si, n = 0;
          const stopW = k + 1 < P.length ? P[k + 1].i : ask ? ask.i : Wn.length;
          while (e < stopW - 1 && Wn[e].e - p.t < 6.5) { if (sentenceEnd(Wn[e]) && ++n >= 1 && Wn[e].e - p.t > 2.2) break; e++; }
          add(p.t - 0.15, Math.min(Wn[Math.min(e, Wn.length - 1)].e + 0.3, k + 1 < P.length ? P[k + 1].t - 0.05 : len));
        });
        if (ask) add(ask.s - 0.15, Math.min(len, ask.e + 0.6));
        if (!segs.length) segs = null;
      }
      let total = len;
      if (segs) { let t = 0; segs.forEach((g) => { g.t = t; t += g.b - g.a; }); total = t; }
      const map = (x) => {
        if (!segs) return clamp(x, 0, len);
        for (const g of segs) { if (x < g.a) return g.t; if (x <= g.b) return g.t + (x - g.a); }
        return total;
      };

      // 7) the texts, placed on the source timeline then mapped
      const texts = [], skip = [];
      const put = (o, s, e) => { const a = map(s), b = Math.min(total, map(e)); if (b - a >= 0.4) texts.push(Object.assign(o, { start: +a.toFixed(3), dur: +(b - a - 0.02).toFixed(3) })); return b - a >= 0.4; };
      const hush = (s, e) => { const a = map(s), b = map(e); if (b > a + 0.05) skip.push({ s: +Math.max(0, a - 0.05).toFixed(3), e: +(b + 0.05).toFixed(3) }); };
      const maxW = FW - 2 * 100;
      const kase = (s, c) => (c === "upper" ? s.toUpperCase() : s);
      function block(kind, s, o) {
        // a box (bg/fg), plain white words with a soft shadow, or a serif line; top at o.top
        const font = o.font || FONT, weight = font === SERIF ? 400 : font === COND ? 600 : 700;
        const R = wrapN(s, o.px, o.maxW || maxW, Math.max(34, Math.round(o.px * 0.66)), weight, o.lines || 3, font);
        const lh = R.px * (font === COND ? 1.12 : 1.2);
        const h = R.lines.length * lh + (kind === "box" ? R.px * 0.4 : 0);
        const boxed = kind === "box";
        const t = text({ text: R.lines.join("\n"), size: U(R.px), font: font, weight: weight, color: boxed ? o.fg : WHITE, y: (o.top + h / 2) / FH,
          boxOn: boxed, shadow: !boxed, strokeW: boxed ? 0 : 0.06, shOpacity: kind === "serif" ? 0.7 : 0.6, shBlur: 0.35, animIn: boxed ? "pop" : "fade", animInLen: boxed ? 0.22 : 0.25 });
        if (boxed) Object.assign(t, { boxColor: o.bg, boxOpacity: 1, boxRadius: 0.22 });
        return t;
      }
      const titleEndSrc = Math.min(F.tStay ? len : P[0].t - 0.1, F.tStay ? len : (F.tMax || 6));
      let titleShown = false;
      if (F.title !== "none" && title && (F.tStay || titleEndSrc >= 1.4)) {
        const tx = block(F.title, kase(title, F.tCase), { px: F.tPx || 54, top: F.tY || 250, bg: F.tBg, fg: F.tFg, font: F.tFont, lines: 3, maxW: 800 });
        titleShown = put(tx, 0, F.tStay ? len : titleEndSrc);
        // the title's words are not captioned while it shows
        if (titleShown && tI >= 0 && Wn[tI].s < titleEndSrc) hush(Wn[tI].s, Math.min(Wn[tJ].e, F.tStay ? len : titleEndSrc));
      }
      // the items: a box, plain words or a serif line, from the first word after the number
      const showItems = F.item && F.item !== "none";
      const extras = media.filter((m) => !vid || m.id !== vid.id);
      const broll = [];
      P.forEach((p, k) => {
        const pic = F.pic && extras[k] ? extras[k] : null;
        // with a proof card the label waits until the card has gone
        const s0 = pic && F.pic === "card" ? p.show + 2.6 : p.show;
        const hold = F.iHold ? Math.min(p.end, s0 + F.iHold) : p.end;
        if (showItems && p.label && hold - s0 >= 0.8) {
          const head = numbered && F.item !== "serif" ? p.n + ". " + cap1(p.label) : cap1(p.label);
          const top = F.iY || 250;
          const tx = block(F.item === "serif" ? "serif" : F.item, kase(head, F.iCase), { px: F.iPx || 50, top: top, bg: F.iBg, fg: F.iFg, font: F.iFont, lines: 2 });
            // the number said just before ("number one") is in the box too: its caption steps aside with the rest
          const from0 = numbered && F.item !== "serif" && !(pic && F.pic === "card") ? Math.min(p.t, s0) : s0;
          if (put(tx, s0, hold) && p.saidTo > s0) hush(from0, Math.min(hold, p.saidTo));
        }
        if (pic) {
          const a = map(p.show), b = map(Math.min(p.end, p.show + (F.pic === "card" ? 2.5 : 3)));
          if (b - a >= 0.5) {
            const card = F.pic === "card";
            const cell = card ? { w: 0.6, h: 0.19 } : { w: 1, h: 1 };
            broll.push(Object.assign({ mediaId: pic.id, start: +a.toFixed(3), dur: +(b - a).toFixed(3), x: 0.5, y: card ? 0.13 : 0.5, scale: cell.w, cell: cell, shape: "square", name: "item " + (k + 1) },
              pic.type === "video" ? { in: 0 } : {}));
          }
        }
        // a big said number as it is said ("number four")
        if (F.num && p.n > 0) {
          const s = p.t, e = Math.min(p.end, p.t + 1.4);
          if (e - s >= 0.5) put(text({ text: String(p.n), size: U(150), font: FONT, weight: 800, color: WHITE, strokeW: 0.05, shOpacity: 0.5, y: 0.34, animIn: "pop", animInLen: 0.2 }), s, e);
        }
        // a small "2/5" while the item is said: only when the count was said and every item was numbered aloud
        if (F.counter && numbered && tCount >= P.length && p.n <= tCount) {
          const s = p.n + "/" + tCount, px = 46, w = widthOf(s, px, 700);
          put(text({ text: s, size: U(px), weight: 700, x: (FW - 80 - w / 2) / FW, y: 200 / FH, shOpacity: 0.7 }), p.show, p.end);
        }
      });
      // the said "who I am" line, low, for a few seconds
      if (cred) {
        const s = cred.s, e = Math.min(len, Math.max(cred.e + 0.6, s + 2.6), s + 4);
        const R = wrapN(cred.text, 44, 800, 32, 600, 3);
        const tx = text({ text: R.lines.join("\n"), size: U(R.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.24,
          y: (1330 + ((R.lines.length - 1) * R.px * 1.2) / 2) / FH });
        // the captions stay away for as long as the box shows (they sit at the same height)
        if (put(tx, s, e)) hush(s, e);
      }
      // the said comment ask, held to the end
      if (ask && F.ask === "box") {
        const R = wrapN(ask.text, 48, 820, 34, 600, 3);
        const tx = text({ text: R.lines.join("\n"), size: U(R.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.24,
          y: (1180 + ((R.lines.length - 1) * R.px * 1.2) / 2) / FH, animIn: "pop", animInLen: 0.22 });
        if (put(tx, ask.s, len)) hush(ask.s, ask.e);
      }

      // 8) the punch-in: on each item the clip eases in to 1.07, out to 1, in again ...
      const out = { texts: texts, sfx: [], summary: "" };
      if (segs) out.clips = segs.map((g) => ({ mediaId: vid ? vid.id : 0, in: +g.a.toFixed(3), out: +g.b.toFixed(3) }));
      else if (F.zoom) {
        const zoom = [[0, 1, "linear"]];
        let prev = 1;
        P.forEach((p, k) => { const to = k % 2 === 0 ? 1.07 : 1, s = Math.max(0.01, p.t); zoom.push([s, prev, "out"], [s + 0.3, to, "linear"]); prev = to; });
        out.clip = { zoom: 1, kf: { zoom: zoom } };
      } else out.clip = {};
      if (out.clips && !vid) delete out.clips;
      if (broll.length) out.broll = broll;
      out.captions = F.cap ? { style: opt.capStyle || F.cap, y: F.capY || 0.72, highlight: F.hl !== false, skip: skip.slice(0, 40) } : null;
      out.summary = P.length + " thing" + (P.length === 1 ? "" : "s") + ": " + P.map((p) => p.label || "(said)").join("; ") +
        (title ? ". Title: \"" + title + "\"" : ". No opening line was found, so there is no title") +
        (F.pic && !extras.length ? ". Add a picture for each thing after your video to show it with them" : "") + (segs ? ". Cut down to " + Math.round(total) + " s" : "") + ".";
      return out;
    }
  });
})();
