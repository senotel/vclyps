/* ═══════════════════════════════════════════════════════════
   next/at/t04.js: Questions I get (auto template reply-faq)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "8. Questions I get every day"). Folder: examples/wave3/T04-questions-i-get. Goal: follows (educate: the owner
   answers what everyone asks, and the comments hand them the next video).

   The real ones (a tattooist at 24K and 55K, a lash tech at 61K, a tattoo artist answering "my most asked questions"
   at 94K) are one take to camera. The owner says the question ("so how much does a tattoo actually cost? that's the
   most common question I get"), then answers it; the question sits as text near the top while they answer, the
   answer runs as captions, and many end on "leave your questions in the comments".
     - the video plays as filmed (two looks cut it: one starts on the first question said again, one cuts the pauses)
     - each question shows in the creator's own words: as said (heard words only, the "someone asked me" lead-in left
       out, so no question is ever put in a named customer's mouth), or as typed, exactly, when they type them
     - its number only when they said it ("question two"); a count only when it was said and every one was numbered
     - an opening line ("answering my most asked questions") and the comment ask show only when said
     - captions step aside while a card shows the same words
   This is not the reply-to-a-comment template: there is no comment bubble and no viewer handle; these are the
   questions the owner chose. The AI only points at the questions, where each answer starts, the opening line and
   the ask. Everything is plain clips, texts and captions, so all of it can be changed by hand after.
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
  const FONT = "Inter";
  const WHITE = "#ffffff", INK = "#141418", DARK = "#1c1c1e";
  const MAX_QA = 6, MAX_Q = 96, MAX_TITLE = 70, MAX_ASK = 64, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Say each question out loud (or type them), then answer it to the camera, and try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NONE = "No question could be matched to what you said. Say the question first (\"the question I get the most is ...\"), then answer it, or type your questions, and try again.";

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
    let z = min;
    while (z > 22 && words.some((x) => widthOf(x, z, weight, font) > maxW)) z -= 2;
    return { lines: greedy(maxW, z), px: z };
  }
  function text(o) {
    return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
      shOpacity: 0.6, shBlur: 0.35, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: null }, o);
  }
  const tidy = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  const cap1 = (s) => String(s).replace(/^./, (c) => c.toUpperCase());

  function speechProblem(words, len) {
    const n = words.filter((w) => norm(w.w)).length, wps = n / Math.max(1, len || 1);
    if (n < 8 || wps < MIN_WPS) return SAY_IT;
    if (window.EthSpeech && window.EthSpeech.check && window.EthSpeech.check(words, len).reason === "lyrics") return MUSIC;
    return "";
  }
  const okWord = (w) => w && norm(w.w) && isFinite(+w.s) && isFinite(+w.e) && +w.e >= +w.s;
  const FILL = new Set(["um", "uh", "erm", "er", "uhm", "umm", "hmm", "mm"]);
  // the transcript words i..j as heard, fillers and straight repeats out (what goes on screen is only ever these)
  function heardW(W, i, j) {
    const out = [];
    for (let k = Math.max(0, i); k <= Math.min(j, W.length - 1); k++) {
      const raw = String(W[k].w).trim(), t = norm(raw);
      if (!t || FILL.has(t)) continue;
      if (out.length && norm(out[out.length - 1]) === t) { out[out.length - 1] = raw; continue; }
      if (/^-\w/.test(raw) && out.length) { out[out.length - 1] += raw; continue; }
      out.push(raw);
    }
    return out;
  }
  function endOf(W, i, phrase) {
    const want = norm(phrase).split(" ").filter(Boolean).length;
    let got = 0;
    for (let k = i; k < W.length; k++) { got += norm(W[k].w).split(" ").filter(Boolean).length; if (got >= want) return k; }
    return W.length - 1;
  }
  // where a run the AI copied is, from word `from`: { i, j } or null (whole run, else its first and last three words)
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
  // words that turn a line round: a shorter part of a said line must keep every one of them
  const NEG = new Set(["not", "never", "no", "dont", "doesnt", "isnt", "arent", "wasnt", "werent", "wont", "wouldnt", "shouldnt", "cant", "cannot", "couldnt",
    "didnt", "aint", "nothing", "nobody", "none", "without", "only", "stop"]);
  const NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
  const numOf = (t) => (NUMS[t] != null ? NUMS[t] : ORD[t] != null ? ORD[t] : /^\d{1,2}$/.test(t) ? +t : 0);
  // a number said just before or at the start of a question ("question two", "number three", "the first question")
  function saidNumber(W, i) {
    for (let k = Math.max(0, i - 3); k < Math.min(W.length, i + 3); k++) {
      const t = norm(W[k].w), nx = k + 1 < W.length ? norm(W[k + 1].w) : "";
      if ((t === "number" || t === "question") && numOf(nx)) return { n: numOf(nx), k: k };
      if (ORD[t] != null && (nx === "question" || nx === "one")) return { n: ORD[t], k: k };
    }
    return { n: 0, k: -1 };
  }
  // the words in front of a question that only lead in to it, or say who asked it (never shown: no question is put
  // in a named customer's mouth)
  const LEAD = /^(so|okay|ok|alright|right|well|and|now|next|the|a|my|our|question|questions|number|one|two|three|four|five|six|first|second|third|fourth|fifth|sixth|last|lastly|finally|another|is|um|uh|like)$/;
  const ASKED = /^(asked|asks|ask|asking|wondering|wonder|wants|wanted|messaged|dmed|commented|says|said)$/;
  const WHO = /^(you|people|someone|somebody|they|everyone|everybody|customers|clients|guests|always|often|are|he|she|lot)$/;
  function stripLead(ws) {
    let a = 0;
    const n = Math.min(ws.length - 2, 10);
    for (let k = 0; k < n; k++) {
      const t = norm(ws[k]), prev = k ? norm(ws[k - 1]) : "", next = k + 1 < ws.length ? norm(ws[k + 1]) : "";
      // "Jess asked me", "a lot of you ask", "someone wanted to know": only a verb of asking with who asked round it
      // ("can I ask for a refund" is the question itself and stays)
      const named = k > 0 && /^[A-Z]/.test(String(ws[k - 1])) && prev !== "i";
      if (ASKED.test(t) && (WHO.test(prev) || named || /^(me|us)$/.test(next))) {
        let b = k + 1;
        while (b < ws.length - 2 && /^(me|us|to|know|is|was|about|this)$/.test(norm(ws[b]))) b++;
        a = b;
      }
      // "the one I get every day is", "the other one I get is", "the question I hear the most is"
      if ((t === "is" || t === "was") && k >= 2 && ws.slice(Math.max(0, k - 5), k).some((x) => /^(get|hear|asked|question|one|thing)$/.test(norm(x)))) a = k + 1;
    }
    while (a < ws.length - 2 && LEAD.test(norm(ws[a]))) a++;
    return ws.slice(a);
  }

  /* The looks. Each copies one real "most asked questions" video (ref), or is made plain. Places are pixels on 1080 x 1920.
     q:      card (a box: qBg qFg) | plain (white words, soft outline) | chip (a small "Q" tag, then the words) | none;
             qY its top, qPx its size, qHold how long after the answer starts it stays (0: until the next question)
     title:  the said opening line: start (mid, the first seconds) | held (a small box at the top all through) | none
     ask:    the said comment ask in a box, held to the end; cut: tight (the pauses cut out) | hook (the first question
             said again at 0 s); counter: "2/3" top right (only when said); cap, capY: the caption style and height */
  const FORMATS = [
    { id: "q-card", name: "Question card", ref: "https://www.tiktok.com/@themindfultattooist/video/7559692143355301151",
      q: "card", qBg: WHITE, qFg: INK, qY: 250, qPx: 48, qHold: 3.5, title: "start", ask: true, cap: "classic", capY: 0.74 },
    { id: "rapid-top", name: "Question on top", ref: "https://www.tiktok.com/@ravengriim/video/7227527460588391723",
      q: "plain", qY: 230, qPx: 44, qHold: 0, title: "start", cap: "minimal", capY: 0.78 },
    { id: "caps-mid", name: "Big captions", ref: "https://www.tiktok.com/@themindfultattooist/video/7559692143355301151",
      q: "none", title: "none", cap: "karaoke", capY: 0.6 },
    { id: "lets-talk", name: "Said, then talk", ref: "https://www.tiktok.com/@themindfultattooist/video/7623479434229681439",
      q: "plain", qY: 300, qPx: 50, qHold: 1.2, title: "none", cap: "yellow-box", capY: 0.68 },
    { id: "quick-title", name: "Question as title", ref: "https://www.tiktok.com/@lannalashes/video/7190481362703420718",
      q: "plain", qY: 200, qPx: 54, qHold: 0, title: "none", cap: "black-bar", capY: 0.72 },
    { id: "q-chip", name: "Q tag", ref: "https://www.tiktok.com/@ravengriim/video/7227527460588391723",
      q: "chip", qY: 250, qPx: 42, qHold: 0, counter: true, title: "start", cap: "minimal", capY: 0.76 },
    { id: "big-q", name: "Big question", ref: "https://www.tiktok.com/@lannalashes/video/7190481362703420718",
      q: "plain", qY: 1000, qPx: 68, qHold: 2.5, title: "none", cap: "minimal", capY: 0.84 },
    { id: "hook", name: "Question first", ref: "https://www.tiktok.com/@themindfultattooist/video/7559692143355301151",
      q: "card", qBg: WHITE, qFg: INK, qY: 250, qPx: 48, qHold: 3, cut: "hook", title: "none", cap: "punch", capY: 0.7 },
    { id: "tight", name: "Jump cuts", ref: "https://www.tiktok.com/@lannalashes/video/7190481362703420718",
      q: "card", qBg: DARK, qFg: WHITE, qY: 260, qPx: 46, qHold: 0, cut: "tight", title: "none", cap: "classic", capY: 0.72 },
    { id: "title-held", name: "Title held", ref: "https://www.tiktok.com/@ravengriim/video/7227527460588391723",
      q: "card", qBg: WHITE, qFg: INK, qY: 1080, qPx: 44, qHold: 3, title: "held", cap: "minimal", capY: 0.8 },
    { id: "ask-end", name: "Ends on your ask", ref: "https://www.tiktok.com/@themindfultattooist/video/7623479434229681439",
      q: "plain", qY: 250, qPx: 46, qHold: 4, title: "none", ask: true, cap: "karaoke", capY: 0.7 },
    { id: "dark-card", name: "Dark card", ref: "made",
      q: "card", qBg: DARK, qFg: WHITE, qY: 1120, qPx: 42, qHold: 3, title: "none", cap: "minimal", capY: 0.82 }
  ];
  const KEYS = ["q", "qBg", "qFg", "qY", "qPx", "qHold", "title", "ask", "cut", "counter", "cap", "capY"];

  T.add({
    id: "reply-faq", name: "Questions I get", lane: "reply", look: "talk",
    // typed questions never stand in for talking: with no speech the run stops before the AI (app change wanted, see NOTES)
    mustTalk: true,
    about: "You, to the camera: the questions people ask you most, each said (or typed) and then answered. Each question shows near the top in your own words while you answer it; the rest plays as captions.",
    steps: ["Film yourself saying each question, then answering it (one take, or join your clips first)", "Type your questions if you'd rather they read exactly your way (optional)", "Ethlenos finds each question and answer and puts the question on screen. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 8 && m[0].duration <= 200, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say each question before you answer it (\"the one I get every day is ...\"). 1 to 6 questions", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    labels: { say: "Your questions, one per line (optional)", what: "questions", link: "Rather type your questions? Type them here", placeholder: "How long does a full set last?\nCan I bring my own design?",
      min: 0, max: MAX_QA, maxLen: 90, open: false,
      note: "Optional, and you still answer them out loud. Each typed question shows exactly as you type it, when you start answering it, in order. Empty: the questions as you say them." },
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/t04.mp4?v=w3",
    poster: "next/at/t04.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
      const typed = Array.isArray(opt.labels) && opt.labels.length ? opt.labels : null;
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Questions I get\". A business owner answers the questions people ask them most, one after another, to camera. Each question shows on screen while they answer it.\n" +
        "RULES: only what is actually said. Every \"say\" is a run of transcript words copied exactly as written (even misheard), in spoken order. Never reword, summarise or add a word. " +
        "\"qa\" are the questions, 1 to " + MAX_QA + ", in spoken order: \"q\" is the question itself as said, from its first word to its last (e.g. \"how long does a full set last\"), WITHOUT who asked it or any lead-in (\"so someone asked me\", \"question two\"); empty if the question is not said; \"a\" is the first 3 to 8 words of the answer. " +
        "\"title\" is an opening line that names the video (e.g. \"answering your most asked questions\"), 3 to 14 words, or empty. \"ask\" is a said ask for comments or questions near the end (e.g. \"leave your questions in the comments\"), or empty. If the transcript is song lyrics, or not someone talking, return {\"notTalk\": true}.\n" +
        (typed ? "TYPED QUESTIONS (the creator typed these, in order; for each qa give \"typed\": the index in this list of the question being answered, or -1): " + JSON.stringify(typed) + "\n" : "") +
        "JSON to return:\n{\n \"title\": {\"say\": \"\"},\n \"qa\": [{\"q\": {\"say\": \"\"}, \"typed\": -1, \"a\": {\"say\": \"\"}}],\n \"ask\": {\"say\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const opt = o || (ed && ed.opt) || {};
      const base = Object.assign({}, FORMATS[0]);
      if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
      const F = Object.assign(base, opt.format || {});
      const W0 = (words || []).filter(okWord).map((w) => ({ s: +w.s, e: +w.e, w: String(w.w) }));
      const media = ((ed && ed.media) || []).filter((m) => m && m.type === "video");
      const vid = media[0] || null;
      const len = +(ed && ed.length) || (vid && +vid.duration) || (W0.length ? W0[W0.length - 1].e + 0.5 : 0);
      const sp = speechProblem(W0, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      const W = W0.filter((w) => w.s < len - 0.05);
      const keep = (t, a, b) => !T.keepSaid || !!T.keepSaid(t, W.slice(Math.max(0, a), b), null);
      const typed = Array.isArray(opt.labels) ? opt.labels.map(tidy).filter(Boolean).slice(0, MAX_QA) : [];

      // 1) each question and where its answer starts, in order
      const raw = Array.isArray(A.qa) ? A.qa.slice(0, MAX_QA + 6) : [];
      const P = [], usedT = new Set();
      let from = 0;
      raw.forEach((it) => {
        if (!it || typeof it !== "object" || P.length >= MAX_QA) return;
        const qSay = it.q && typeof it.q === "object" ? it.q.say : typeof it.q === "string" ? it.q : "";
        const aSay = it.a && typeof it.a === "object" ? it.a.say : typeof it.a === "string" ? it.a : "";
        const q = qSay && String(qSay).trim() ? place(W, qSay, from, 40) : null;
        const a = aSay && String(aSay).trim() ? place(W, aSay, q ? q.j + 1 : from, 16) : null;
        if (!q && !a) return;
        const s = q ? W[q.i].s : W[a.i].s;
        if (s > len - 1 || (P.length && s < P[P.length - 1].s + 1.5)) return;
        // a typed question: the index the AI gave, if unused; else the next one not used yet (in order)
        let ti = -1;
        if (typed.length) {
          const k = Math.round(+it.typed);
          if (Number.isInteger(k) && k >= 0 && k < typed.length && !usedT.has(k)) ti = k;
          else for (let x = 0; x < typed.length; x++) if (!usedT.has(x)) { ti = x; break; }
          if (ti >= 0) usedT.add(ti);
        }
        // the question as said: its words as heard, lead-in and who asked left out, checked against what was said there
        let said = "";
        if (q) {
          let ws = stripLead(heardW(W, q.i, q.j));
          const allT = norm(heardW(W, q.i, q.j).join(" ")).split(" ");
          // "(she asked) if I cut curly hair": not a question in their own words, so no card from it
          if (ws.length && /^(if|whether)$/.test(norm(ws[0]))) ws = [];
          if (ws.length >= 3) {
            let s1 = ws.join(" ").replace(/[,;:\-–—]+$/, "");
            if (s1.length > MAX_Q) {
              // a long one: up to its first "?" or comma, if that keeps every "not" the question has
              const k = ws.findIndex((w, x) => x >= 3 && /[?,]$/.test(w) && ws.slice(0, x + 1).join(" ").length <= MAX_Q);
              const head = k >= 0 ? ws.slice(0, k + 1) : null;
              const lost = head ? allT.filter((t) => NEG.has(t)).length > norm(head.join(" ")).split(" ").filter((t) => NEG.has(t)).length : true;
              s1 = head && !lost ? head.join(" ").replace(/,$/, "") : "";
            }
            if (s1 && !/[?!.]$/.test(s1)) s1 += "?";
            if (s1 && keep(s1, q.i, q.j + 1)) said = cap1(s1);
          }
        }
        const shown = ti >= 0 ? typed[ti] : said;
        if (!shown) { if (q || a) from = (q ? q.j : a.j) + 1; return; }
        const aS = a ? W[a.i].s : q ? W[q.j].e : s;
        const num = q ? saidNumber(W, q.i) : { n: 0, k: -1 };
        P.push({ s: ti >= 0 && !q ? aS : s, qs: q ? W[q.i].s : -1, qe: q ? W[q.j].e : -1, qi: q ? q.i : -1, aS: Math.max(aS, s), text: shown, typed: ti >= 0, n: num.n, ns: num.k >= 0 && num.k < (q ? q.i : 0) ? W[num.k].s : -1 });
        from = (a ? a.j : q.j) + 1;
      });
      if (!P.length) throw new Error(NONE);
      const numbered = P.length > 1 && P.every((p) => p.n > 0);
      // where each card starts: with the said number ("question two") when every question was numbered, else the question
      P.forEach((p) => { p.cs = numbered && p.ns >= 0 && p.ns < p.s ? p.ns : p.s; });
      P.forEach((p, k) => { p.end = k + 1 < P.length ? P[k + 1].cs - 0.05 : len; });

      // 2) the said opening line and the comment ask
      let title = null, ask = null, tCount = 0;
      const tSay = A.title && typeof A.title === "object" ? A.title.say : typeof A.title === "string" ? A.title : "";
      if (tSay && String(tSay).trim()) {
        const q = place(W, tSay, 0, 24);
        if (q && W[q.i].s < P[0].s && W[q.i].s < Math.max(10, len * 0.3)) {
          let ws = heardW(W, q.i, Math.min(q.j, P[0].qi >= 0 ? P[0].qi - 1 : q.j));
          while (ws.length > 3 && /^(so|okay|ok|alright|hey|hi|today|um|well|and)$/.test(norm(ws[0]))) ws.shift();
          let s = ws.join(" ").replace(/[,;:.]+$/, "");
          if (s.length > MAX_TITLE) s = "";
          const c = norm(s).split(" ").map((t) => NUMS[t] || (/^\d{1,2}$/.test(t) ? +t : 0)).find((v) => v >= 2);
          if (c) tCount = c;
          if (s && ws.length >= 3 && keep(s, q.i, q.j + 1)) title = { s: W[q.i].s, e: W[q.j].e, text: cap1(s) };
        }
      }
      const aSay = A.ask && typeof A.ask === "object" ? A.ask.say : typeof A.ask === "string" ? A.ask : "";
      if (aSay && String(aSay).trim()) {
        const last = P[P.length - 1];
        const q = place(W, aSay, 0, 20);
        if (q && W[q.i].s > last.aS + 1 && W[q.i].s < len - 0.4) {
          const s = heardW(W, q.i, q.j).join(" ").replace(/[,;:]+$/, "");
          if (s.length <= MAX_ASK && keep(s, q.i, q.j + 1)) ask = { s: W[q.i].s, e: W[q.j].e, text: cap1(s) };
        }
      }
      if (ask) P[P.length - 1].end = Math.min(P[P.length - 1].end, ask.s - 0.05);

      // 3) the cut: the pauses out (tight), or the first question said again at the start (hook); else as filmed
      let segs = null;
      if (F.cut === "tight") {
        segs = [];
        let a = Math.max(0, W[0].s - 0.25), b = W[0].e;
        for (let k = 1; k < W.length; k++) {
          if (W[k].s - b > 0.7) { segs.push({ a: a, b: Math.min(len, b + 0.2) }); a = W[k].s - 0.2; }
          b = Math.max(b, W[k].e);
        }
        segs.push({ a: a, b: Math.min(len, Math.max(b + 0.5, len - 0.05 > b + 3 ? b + 0.5 : len)) });
        if (segs.length < 2) segs = null;
      } else if (F.cut === "hook" && P[0].qs >= 0 && P[0].qs > 1.5) {
        const a = Math.max(0, P[0].qs - 0.15), b = Math.min(len, P[0].qe + 0.35);
        if (b - a >= 1 && b - a <= 7) segs = [{ a: a, b: b, hook: true }, { a: 0, b: len }];
      }
      let total = len;
      if (segs) { let t = 0; segs.forEach((g) => { g.t = t; t += g.b - g.a; }); total = t; }
      // a moment of the video on the edit (the main pass; a cut-out pause goes to the next kept part)
      const map = (x) => {
        if (!segs) return clamp(x, 0, len);
        let hit = null;
        segs.forEach((g) => { if (!g.hook && x >= g.a - 1e-6 && x <= g.b + 1e-6) hit = g.t + (x - g.a); });
        if (hit != null) return hit;
        for (const g of segs) if (!g.hook && x < g.a) return g.t;
        return total;
      };

      // 4) the texts
      const texts = [], skip = [];
      const putE = (o, a, b) => { if (b - a < 0.4) return false; texts.push(Object.assign(o, { start: +a.toFixed(3), dur: +(b - a - 0.02).toFixed(3) })); return true; };
      const hushE = (a, b) => { if (b > a + 0.05) skip.push({ s: +Math.max(0, a - 0.05).toFixed(3), e: +(b + 0.05).toFixed(3) }); };
      function block(s, kind, o) {
        const R = wrapN(s, o.px, o.maxW || 840, Math.max(30, Math.round(o.px * 0.66)), kind === "card" ? 600 : 700, o.lines || 4);
        const boxed = kind === "card";
        const lh = 1.18, h = R.lines.length * R.px * lh + (boxed ? R.px * 0.4 : 0);
        const t = text({ text: R.lines.join("\n"), size: U(R.px), weight: boxed ? 600 : 700, lineH: lh, color: boxed ? o.fg : WHITE, y: (o.top + h / 2) / FH,
          boxOn: boxed, shadow: !boxed, strokeW: boxed ? 0 : 0.08, shOpacity: 0.7, animIn: boxed ? "pop" : "fade", animInLen: boxed ? 0.2 : 0.22 });
        if (boxed) Object.assign(t, { boxColor: o.bg, boxOpacity: o.bg === WHITE ? 0.97 : 0.9, boxRadius: 0.26 });
        return { t: t, h: h, R: R, w: Math.max.apply(null, R.lines.map((l) => widthOf(l, R.px, boxed ? 600 : 700))) + (boxed ? R.px * 0.64 : 0) };
      }
      // the said opening line
      if (title && F.title === "start") {
        const B = block(title.text, "plain", { px: 52, top: 820, lines: 3 });
        const a = map(Math.min(title.s, 0.3) < 0.5 ? 0 : title.s), b = Math.min(map(P[0].s) - 0.05, Math.max(a + 2.2, map(title.e) + 0.4));
        if (putE(B.t, a, b)) hushE(map(title.s), Math.min(b, map(title.e)));
      } else if (title && F.title === "held") {
        const B = block(title.text, "card", { px: 38, top: 220, bg: WHITE, fg: INK, lines: 2, maxW: 760 });
        if (putE(B.t, 0, total)) hushE(map(title.s), map(title.e));
      }
      // each question
      const drawQ = (p, a, b, k) => {
        if (F.q === "none") return;
        const head = numbered ? p.n + ". " + p.text : p.text;
        const kind = F.q === "card" ? "card" : "plain";
        let top = F.qY || 250;
        if (F.title === "held" && F.qY < 400) top = 420;
        if (F.q === "chip") {
          // a small "Q" tag, the question beside it, left-aligned
          const tag = text({ text: "Q", size: U(40), weight: 800, color: INK, shadow: false, boxOn: true, boxColor: WHITE, boxOpacity: 0.97, boxRadius: 0.3,
            x: (96 + 30) / FW, y: (top + 34) / FH, animIn: "pop", animInLen: 0.2 });
          const B = block(head, "plain", { px: F.qPx || 42, top: top, lines: 4, maxW: 780 });
          B.t.align = "left"; B.t.x = (182 + B.w / 2) / FW;
          if (putE(tag, a, b)) putE(B.t, a, b);
        } else {
          const B = block(head, kind, { px: F.qPx || 46, top: top, bg: F.qBg || WHITE, fg: F.qFg || INK, lines: 4 });
          if (!putE(B.t, a, b)) return;
        }
        // the question's own words are not captioned while it shows
        if (p.qs >= 0 && !p.typed) hushE(Math.max(a, map(numbered && p.ns >= 0 ? Math.min(p.ns, p.qs) : p.qs)), Math.min(b, map(p.qe)));
        if (F.counter && numbered && tCount >= P.length && p.n <= tCount) {
          const s = p.n + "/" + tCount, w = widthOf(s, 44, 700);
          putE(text({ text: s, size: U(44), weight: 700, x: (FW - 80 - w / 2) / FW, y: 150 / FH, strokeW: 0.05 }), a, b);
        }
      };
      P.forEach((p, k) => {
        // numbered: the card comes with the said number ("question two"), whose words it holds
        const a = map(p.cs), endE = map(p.end);
        const b = F.qHold ? Math.min(endE, Math.max(map(p.aS) + F.qHold, a + 2.4)) : endE;
        drawQ(p, a, Math.min(b, total), k);
      });
      // the hook: the first question said again at the very start, with its card
      if (segs && segs[0].hook) {
        const p = P[0], g = segs[0];
        const B = block(p.text, "card", { px: F.qPx || 48, top: F.qY || 250, bg: F.qBg || WHITE, fg: F.qFg || INK, lines: 4 });
        if (putE(Object.assign(B.t, { animIn: null }), 0, g.b - g.a)) hushE(0, g.b - g.a);
      }
      // the said comment ask, held to the end
      if (ask && F.ask) {
        const B = block(ask.text, "card", { px: 46, top: 1160, bg: WHITE, fg: INK, lines: 3, maxW: 800 });
        const a = map(ask.s);
        if (putE(B.t, a, total)) hushE(a, map(ask.e));
      }

      const out = { texts: texts, sfx: [], captions: F.cap ? { style: opt.capStyle || F.cap, y: F.capY || 0.74, skip: skip.slice(0, 40) } : null };
      if (segs && vid) out.clips = segs.map((g) => ({ mediaId: vid.id, in: +g.a.toFixed(3), out: +g.b.toFixed(3) }));
      else out.clip = {};
      out.summary = P.length + " question" + (P.length === 1 ? "" : "s") + ": " + P.map((p) => "\"" + p.text + "\"" + (p.typed ? " (typed)" : "")).join("; ") +
        (title ? ". Opening line: \"" + title.text + "\"" : "") + (ask && F.ask ? ". Ends on your ask" : "") + (segs ? (segs[0].hook ? ". Starts on your first question" : ". Pauses cut, " + Math.round(total) + " s") : "") + ".";
      return out;
    }
  });
})();
