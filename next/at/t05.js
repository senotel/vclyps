/* ═══════════════════════════════════════════════════════════
   next/at/t05.js: One tip (auto template talk-one-tip)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "9. One tip, said (mistake → right way)"). Folder: examples/wave3/T05-one-tip. Goal: educate, then follow (one
   useful tip from the trade, shown on the work itself, so the viewer wants the next one).

   The real ones (a barista teacher at 1.4M, a chef at 1.4M, an overhead cook at 444K, a dentist at 538K) are close-ups
   of the hands with the voice over them: the wrong way first with a red ✗ ("not combining your milk and froth is a
   common beginner barista mistake"), then the right way, then the result (latte art, the plate). Or the result first
   ("make your rice my way"), then each step named as it goes in. Small text or none; the work fills the frame.
     - the video plays as filmed (some looks move the result to the start, cut the pauses or replay the right way slowly)
     - the tip line is the creator's own tip sentence as heard, or a shorter unbroken run of it that keeps every "not",
       "never" or "don't" in it; checked against what was said there
     - a red ✗ shows while the wrong way is said, a green ✓ while the right way is said (drawn marks, no words); their
       little labels are at most three of the creator's own words from that sentence, kept only with its "not"s
     - a said line to the viewer ("make your rice my way", "grab a mirror") can open it, as said
     - clips added after the video (the finished result) show at the end, muted; the voice goes on
     - captions step aside while a box shows the same words
   The AI only points at the tip, the wrong way, the right way, the steps, the result and a line to the viewer, and
   copies their words. Everything is plain clips, texts, overlays and captions, editable after.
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
  const RED = "#e5322d", GREEN = "#1fa851", WHITE = "#ffffff", INK = "#141418";
  const MAX_TIP = 84, MAX_HOOK = 64, MAX_STEPS = 8, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Say your tip out loud over the work (the wrong way, then the right way), then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NO_TIP = "We couldn't find your tip in what you said. Say it plainly (\"... is a common mistake\", \"do this instead\"), then show the right way, and try again.";
  // words that turn a line round: a shorter run of a said line must keep every one of them that the line has
  const NEG = new Set(["not", "never", "no", "dont", "doesnt", "isnt", "arent", "wasnt", "werent", "wont", "wouldnt", "shouldnt", "cant", "cannot", "couldnt",
    "didnt", "aint", "nothing", "nobody", "none", "neither", "nor", "without", "stop", "hardly", "barely", "only", "avoid", "less"]);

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
      shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: null }, o);
  }
  const cap1 = (s) => String(s).replace(/^./, (c) => c.toUpperCase());

  function speechProblem(words, len) {
    const n = words.filter((w) => norm(w.w)).length, wps = n / Math.max(1, len || 1);
    if (n < 8 || wps < MIN_WPS) return SAY_IT;
    if (window.EthSpeech && window.EthSpeech.check && window.EthSpeech.check(words, len).reason === "lyrics") return MUSIC;
    return "";
  }
  const okWord = (w) => w && norm(w.w) && isFinite(+w.s) && isFinite(+w.e) && +w.e >= +w.s;
  const FILL = new Set(["um", "uh", "erm", "er", "uhm", "umm", "hmm", "mm"]);
  // the transcript words i..j as heard, fillers and restarts ("is is") out
  function heardW(W, i, j) {
    const out = [];
    for (let k = Math.max(0, i); k <= Math.min(j, W.length - 1); k++) {
      const raw = String(W[k].w).trim(), t = norm(raw);
      if (!t || FILL.has(t)) continue;
      if (out.length && norm(out[out.length - 1]) === t) { out[out.length - 1] = raw; continue; }
      if (/^-\w/.test(raw) && out.length) { out[out.length - 1] += raw; continue; }
      out.push(raw);
    }
    // a restart said again ("give the jug, give the jug a swirl"): the run once
    for (let n = 4; n >= 2; n--) for (let k = 0; k + 2 * n <= out.length; k++) {
      let same = true;
      for (let x = 0; x < n; x++) if (norm(out[k + x]) !== norm(out[k + n + x])) { same = false; break; }
      if (same) { out.splice(k, n); k--; }
    }
    return out;
  }
  const tidy = (ws) => ws.join(" ").replace(/\s+/g, " ").replace(/ -(?=\w)/g, "-").replace(/^[\s,;:\-–—.]+|[\s,;:\-–—]+$/g, "").trim();
  function endOf(W, i, phrase) {
    const want = norm(phrase).split(" ").filter(Boolean).length;
    let got = 0;
    for (let k = i; k < W.length; k++) { got += norm(W[k].w).split(" ").filter(Boolean).length; if (got >= want) return k; }
    return W.length - 1;
  }
  // where a run the AI copied is, from word `from`: { i, j } or null (the whole run, else its first and last three words)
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
  // the sentence a run starts in: from word i to its end (a "." "!" "?"), at most 30 words, never past word stop
  function sentenceFrom(W, i, stop) {
    let j = i;
    while (j < Math.min(W.length - 1, stop - 1, i + 29) && !sentenceEnd(W[j])) j++;
    return j;
  }
  /* a short run (a label, a title) inside a said line: the run's own words in the line, in order, unbroken, and every
     turning word of the line kept ("not swirling" may not lose its "not"). Returns { a, b } (token places) or null. */
  function runIn(run, lineWs) {
    const tt = norm(run).split(" ").filter(Boolean), ct = norm(lineWs.join(" ")).split(" ").filter(Boolean);
    if (!tt.length || tt.length > ct.length) return null;
    for (let a = 0; a + tt.length <= ct.length; a++) {
      let ok = true;
      for (let k = 0; k < tt.length; k++) if (ct[a + k] !== tt[k]) { ok = false; break; }
      if (!ok) continue;
      for (let k = 0; k < ct.length; k++) if (NEG.has(ct[k]) && (k < a || k >= a + tt.length)) return null;
      return { a: a, b: a + tt.length - 1 };
    }
    return null;
  }
  // the heard words of a line that a token run covers (one transcript word may hold two tokens)
  function wordsOfRun(lineWs, r) {
    const owner = [];
    lineWs.forEach((w, k) => norm(w).split(" ").filter(Boolean).forEach(() => owner.push(k)));
    return lineWs.slice(owner[r.a], owner[r.b] + 1);
  }

  /* drawn marks (no words), as the real one draws them: a bold red ✗ on its own, a green ✓ in a rounded square;
     overlay pictures, movable and deletable */
  function mark(kind, size) {
    const S = size || 240, cv = document.createElement("canvas"); cv.width = S; cv.height = S;
    const g = cv.getContext("2d");
    g.lineCap = "round"; g.lineJoin = "round";
    if (kind === "x") {
      const a = S * 0.16, b = S * 0.84;
      const cross = () => { g.beginPath(); g.moveTo(a, a); g.lineTo(b, b); g.moveTo(b, a); g.lineTo(a, b); g.stroke(); };
      g.lineWidth = S * 0.21; g.strokeStyle = "rgba(0,0,0,0.28)"; cross();
      g.lineWidth = S * 0.17; g.strokeStyle = RED; cross();
    } else {
      const r = S * 0.2, m = S * 0.08, w = S - 2 * m;
      g.beginPath(); g.moveTo(m + r, m); g.arcTo(m + w, m, m + w, m + w, r); g.arcTo(m + w, m + w, m, m + w, r); g.arcTo(m, m + w, m, m, r); g.arcTo(m, m, m + w, m, r); g.closePath();
      g.fillStyle = GREEN; g.fill();
      g.lineWidth = S * 0.11; g.strokeStyle = WHITE;
      g.beginPath(); g.moveTo(S * 0.28, S * 0.52); g.lineTo(S * 0.44, S * 0.68); g.lineTo(S * 0.73, S * 0.34); g.stroke();
    }
    return cv;
  }

  /* The looks. Each copies one real one-tip video (ref), or is made plain. Places are pixels on 1080 x 1920.
     tip:    box (white box, dark words) | plain (white words, soft outline) | caps (big white CAPS) | none: the said tip line;
             tipY (its middle), tipPx, tipEnd ("fix": until the right way starts, or a number of seconds at most)
     marks:  sticker (a red ✗ while the wrong way is said, a green ✓ while the right way is) | stamp (the same, big and
             short) | chip (the mark with its said label in a box at the top) | fix (only the ✓) | wrong (only the ✗) | null;
             markX, markY (the sticker's middle, shares of the frame)
     split:  after the right way, the right way (top, ✓) over the wrong way (bottom, ✗) for a few seconds
     payoff: the result plays first (a clip added after the video, else the result part of the video), the said line
             to the viewer over it; the video then ends on its last word (a loop)
     pops:   each said step's words pop near the hands as they are said
     hook:   the said line to the viewer: box (top, while said) | plain (top, held 3 s) | null
     slow:   the right way plays again at half speed, muted, with a ✓
     cut:    pauses longer than 0.6 s out, ending on the last word; zoom: a gentle punch-in on the right way
     cap, capY, hl: the caption style, its height and whether its coloured key word stays on (null cap = none) */
  const FORMATS = [
    { id: "red-x", name: "Red ✗, then ✓", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
      tip: "none", marks: "sticker", markX: 0.5, markY: 0.24, cap: "subtitle", capY: 0.64, hl: false },
    { id: "split", name: "Right over wrong", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
      tip: "none", marks: "wrong", markX: 0.5, markY: 0.24, split: true, cap: "subtitle", capY: 0.64, hl: false },
    { id: "tip-box", name: "Tip in a box", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
      tip: "box", tipY: 330, tipPx: 50, tipEnd: "fix", marks: "sticker", markX: 0.5, markY: 0.36, cap: "subtitle-light", capY: 0.74, hl: false },
    { id: "payoff-first", name: "Result first", ref: "https://www.tiktok.com/@chefklosangeles/video/7524784139527114014",
      tip: "none", payoff: true, hook: "caps", marks: null, cap: "block", capY: 0.62, hl: true },
    { id: "step-pops", name: "Steps pop", ref: "https://www.tiktok.com/@chefklosangeles/video/7524784139527114014",
      tip: "caps", tipY: 330, tipPx: 54, tipEnd: 3.5, pops: true, marks: null, cap: "minimal", capY: 0.8, hl: false },
    { id: "genius-line", name: "One line on top", ref: "https://www.tiktok.com/@thatrecipe.us/video/7488085771505716511",
      tip: "none", hook: "plain", marks: null, cap: null },
    { id: "quiet", name: "Captions only", ref: "https://www.tiktok.com/@thatrecipe.us/video/7488085771505716511",
      tip: "none", marks: null, cap: "classic", capY: 0.76, hl: false },
    { id: "try-it", name: "Try it now", ref: "https://www.tiktok.com/@drzmackie/video/6839862361122278662",
      tip: "plain", tipY: 330, tipPx: 52, tipEnd: "fix", hook: "box", marks: "fix", markX: 0.5, markY: 0.27, cap: "classic", capY: 0.74, hl: false },
    { id: "stamp", name: "Big ✗ stamp", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
      tip: "plain", tipY: 300, tipPx: 50, tipEnd: "fix", marks: "stamp", markX: 0.5, markY: 0.47, cap: "subtitle", capY: 0.76, hl: false },
    { id: "slow-right", name: "Right way, slowed", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
      tip: "box", tipY: 300, tipPx: 44, tipEnd: "fix", marks: "fix", markX: 0.5, markY: 0.27, slow: true, cap: "subtitle-light", capY: 0.74, hl: false },
    { id: "tight-loop", name: "Tight loop", ref: "https://www.tiktok.com/@chefklosangeles/video/7524784139527114014",
      tip: "caps", tipY: 330, tipPx: 56, tipEnd: "fix", cut: true, zoom: true, marks: null, cap: "punch", capY: 0.7, hl: true },
    { id: "chips", name: "✗ and ✓ labels", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
      tip: "none", marks: "chip", cap: "subtitle", capY: 0.66, hl: false }
  ];
  const KEYS = ["tip", "tipY", "tipPx", "tipEnd", "marks", "markX", "markY", "split", "payoff", "pops", "hook", "slow", "cut", "zoom", "cap", "capY", "hl"];

  T.add({
    id: "talk-one-tip", name: "One tip", lane: "talk", look: "talk",
    about: "One tip from your trade, said over a close-up of the work: the wrong way, then the right way, then the result. A red ✗ and a green ✓ mark the wrong and the right way in most looks; any words on screen are your own, as you said them. A clip of the result added after the video plays at the end (first, in the Result first look).",
    steps: ["Film the work close up and say your tip over it: the wrong way first, then the right way, then show the result", "Add a clip of the finished result after the video if you want (optional)", "Ethlenos finds your tip, the wrong way and the right way in what you said. You can change any of it after"],
    needs: [
      { id: "one", say: "A video of the work with you talking over it first (a clip of the result can come after it)", check: (m) => m.length >= 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 2 minutes", check: (m) => m.length >= 1 && m[0].type === "video" && m[0].duration >= 8 && m[0].duration <= 130, wait: (m) => m.length >= 1 && !m[0].duration },
      { id: "say", say: "Say the mistake (\"not swirling the milk is a common mistake\"), then the right way, then the result", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length >= 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/t05.mp4?v=w3",
    poster: "next/at/t05.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"One tip\". A business owner or expert gives one tip from their trade over a close-up of the work: usually the wrong way first, then the right way, then the result. Their tip shows on screen in their own words; a red cross marks the wrong way and a green tick the right way.\n" +
        "RULES: only what is actually said. Every \"say\", \"title\" and \"label\" is transcript words copied exactly as written (even misheard), in spoken order. Never reword, summarise, soften or add a word, and never drop a \"not\", \"never\" or \"don't\". " +
        "\"tip\": \"say\" is the whole sentence that states the tip or the mistake (e.g. \"not swirling your milk before you pour is a common beginner mistake\"), 4 to 30 words; \"title\" is the shortest unbroken run of that sentence that still says the tip, 3 to 12 words, keeping every \"not\", \"never\" or \"don't\" in it. " +
        "\"mistake\": \"say\" is where the wrong way is said, 2 to 12 words, empty if no wrong way is said; \"label\" is 1 to 3 words copied unbroken from that sentence that name the wrong way (with its \"not\" or \"no\" if it has one). " +
        "\"fix\": the same for the right way. " +
        "\"steps\": each step named as it is done (e.g. \"add the egg\"), up to " + MAX_STEPS + ", in spoken order, \"say\" 2 to 8 words where it is said and \"label\" 1 to 3 of those words; empty if there are none. " +
        "\"result\": \"say\" is where the finished result is shown or named (e.g. \"and look at that\"), or empty. " +
        "\"hook\": \"say\" is a line said straight to the viewer (e.g. \"make your rice my way\", \"grab a mirror\", \"how did I not learn this before\"), 3 to 12 words, or empty. " +
        "If there is no tip, or the transcript is song lyrics, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"tip\": {\"say\": \"\", \"title\": \"\"},\n \"mistake\": {\"say\": \"\", \"label\": \"\"},\n \"fix\": {\"say\": \"\", \"label\": \"\"},\n \"steps\": [{\"say\": \"\", \"label\": \"\"}],\n \"result\": {\"say\": \"\"},\n \"hook\": {\"say\": \"\"}\n}\n" +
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
      if (Wn.length < 4) throw new Error(SAY_IT);
      const keep = (t, a, b) => !T.keepSaid || !!T.keepSaid(t, Wn.slice(Math.max(0, a), b), null);
      const sayOf = (x) => (x && typeof x === "object" ? x.say : typeof x === "string" ? x : "");
      const str = (x) => (typeof x === "string" ? x.trim() : "");

      // 1) the tip: where it is said (in the first two thirds), as heard; the shown line a shorter run that keeps its "not"s
      const TP = A.tip && typeof A.tip === "object" ? A.tip : { say: sayOf(A.tip) };
      const tq = str(TP.say) ? place(Wn, TP.say, 0, 40) : null;
      const tipAt = tq && Wn[tq.i].s <= Math.max(12, len * 0.67) ? tq : null;
      let tip = "";
      if (tipAt) {
        const lineWs = heardW(Wn, tipAt.i, tipAt.j);
        let shown = lineWs.slice();
        const r = str(TP.title) ? runIn(TP.title, lineWs) : null;
        if (r && r.b - r.a >= 2) shown = wordsOfRun(lineWs, r);
        let s = tidy(shown).replace(/[,;:.!]+$/, "");
        if (s.length > MAX_TIP) {
          // a long sentence: up to its first comma or "but"/"because" when that keeps every turning word; else no box
          const ws = s.split(" ");
          let k = -1;
          for (let x = 3; x < ws.length && ws.slice(0, x).join(" ").length <= MAX_TIP; x++) if (/[,;:]$/.test(ws[x - 1]) || /^(but|because|so|and|which)$/i.test(norm(ws[x]))) k = x;
          const head = k > 0 ? ws.slice(0, k).join(" ").replace(/[,;:]+$/, "") : "";
          s = head && runIn(head, lineWs) ? head : "";
        }
        if (s && s.split(" ").length >= 3 && keep(s, tipAt.i, tipAt.j + 1)) tip = cap1(s);
      }

      // 2) the wrong way and the right way: where each is said, and a label of at most three of that sentence's words
      function part(P, from) {
        const say = sayOf(P);
        const q = str(say) ? place(Wn, say, from, 24) : null;
        if (!q) return null;
        const j = sentenceFrom(Wn, q.i, Wn.length);
        const lineWs = heardW(Wn, q.i, Math.max(q.j, j));
        let label = "";
        const lab = P && typeof P === "object" ? str(P.label) : "";
        const r = lab && lab.split(/\s+/).length <= 3 ? runIn(lab, lineWs) : null;
        if (r) { const s = tidy(wordsOfRun(lineWs, r)).replace(/[,;:.!?]+$/, ""); if (s && keep(s, q.i, Math.max(q.j, j) + 1)) label = cap1(s); }
        return { i: q.i, qj: q.j, j: Math.max(q.j, j), s: Wn[q.i].s, e: Wn[Math.max(q.j, j)].e, label: label };
      }
      let wrong = part(A.mistake, 0);
      // a wrong way said as a warning ("do not stir it", "never rinse"): its words are the advice, so a ✗ beside them
      // would read the other way round ("✗ Do not stir"); the ✗ still marks the moment, without the label
      if (wrong && /^(do\s+not|don'?t|dont|never|avoid|stop|no\s+need)\b/i.test(wrong.label.replace(/[’]/g, "'"))) wrong.label = "";
      // the right way usually comes after the wrong way; said first ("toss it, and don't stir it"), it is still the right way
      let right = part(A.fix, wrong ? wrong.i + 1 : 0) || (wrong ? part(A.fix, 0) : null);
      if (wrong && right && (Math.abs(right.s - wrong.s) < 1 || (right.i <= wrong.qj && right.qj >= wrong.i))) right = null;
      if (!tip && !wrong && !right) throw new Error(NO_TIP);
      // each span ends where the other one starts (or after 6 s)
      if (wrong) wrong.end = Math.min(right && right.s > wrong.s ? right.s - 0.1 : len, Math.max(wrong.e + 0.3, wrong.s + 1.6), wrong.s + 6);
      // the result: where it is said, else the last 2.2 s
      const rq = str(sayOf(A.result)) ? place(Wn, sayOf(A.result), Math.max(right ? right.i + 1 : 0, wrong ? wrong.i + 1 : 0), 16) : null;
      const resS = rq && Wn[rq.i].s > Math.max(right ? right.s + 0.8 : 0, wrong ? wrong.s + 0.8 : 0) && Wn[rq.i].s < len - 0.6 ? Wn[rq.i].s : null;
      if (right) right.end = Math.min(wrong && wrong.s > right.s ? wrong.s - 0.1 : len, resS != null && resS > right.s + 1.2 ? resS - 0.05 : len, Math.max(right.e + 0.4, right.s + 1.8), right.s + 6);

      // 3) the steps (one look pops their words) and the said line to the viewer
      const steps = [];
      if (F.pops) {
        let from = 0;
        (Array.isArray(A.steps) ? A.steps.slice(0, MAX_STEPS + 4) : []).forEach((x) => {
          if (steps.length >= MAX_STEPS || !x || typeof x !== "object") return;
          const q = str(x.say) ? place(Wn, x.say, from, 12) : null;
          if (!q || (steps.length && Wn[q.i].s < steps[steps.length - 1].s + 1.2)) return;
          const lineWs = heardW(Wn, q.i, q.j);
          const lab = str(x.label);
          const r = lab && lab.split(/\s+/).length <= 3 ? runIn(lab, lineWs) : null;
          // the AI's words when they are an unbroken run of the step's own words; else the step's first said words
          let s = r ? tidy(wordsOfRun(lineWs, r)) : lineWs.length <= 3 ? tidy(lineWs) : "";
          s = s.replace(/[,;:.!?]+$/, "");
          if (s && keep(s, q.i, q.j + 1)) { steps.push({ s: Wn[q.i].s, e: Wn[q.j].e, text: s }); from = q.i + 1; }
        });
      }
      let hook = null;
      // the result-first look takes the line where it is said with the result (said again at the end), if it is
      const resI = rq && resS != null ? rq.i : -1;
      const hq = !str(sayOf(A.hook)) ? null : (F.payoff && resI >= 0 && place(Wn, sayOf(A.hook), Math.max(0, resI - 2), 16)) || place(Wn, sayOf(A.hook), 0, 16);
      if (hq) {
        const s = tidy(heardW(Wn, hq.i, hq.j)).replace(/[,;:]+$/, "");
        if (s.length <= MAX_HOOK && s.split(" ").length >= 2 && keep(s, hq.i, hq.j + 1)) hook = { s: Wn[hq.i].s, e: Wn[hq.j].e, text: cap1(s) };
      }

      // 4) the edit's own order: as filmed, or the result first (payoff), or the pauses out (cut), or the right way again,
      //    slowed (slow). segs: parts of the video in order; "extra" parts (the result first, the slow replay) are
      //    repeats that the words are not mapped onto
      const extras = media.filter((m) => !vid || m.id !== vid.id);
      const lastE = Wn[Wn.length - 1].e;
      let segs = null, payClip = null;
      if (F.payoff) {
        const endAt = Math.min(len, lastE + 0.5);
        if (extras.length) payClip = extras[0];
        else {
          // it stops 0.6 s short of the file's end: the whole video plays again after it, and a part read to just before the
          // end, then played again, stops the fast export (app-hunt B15)
          const a = resS != null ? resS : Math.max(0, endAt - 2.2), b = Math.min(endAt, a + 2.4, len - 0.6);
          // its sound plays only when the said line to the viewer is in it (then that line is the hook, heard twice as a loop)
          const heard = !!(hook && hook.s >= a - 0.05 && hook.e <= b + 0.05);
          if (b - a >= 1 && a > 2) segs = [{ a: a, b: b, extra: true, muted: !heard }, { a: 0, b: endAt }];
        }
        if (!segs && endAt < len - 0.3) segs = [{ a: 0, b: endAt }];
      } else if (F.cut) {
        segs = [];
        let a = Math.max(0, Wn[0].s - 0.25), b = Wn[0].e;
        for (let k = 1; k < Wn.length; k++) {
          if (Wn[k].s - b > 0.6) { segs.push({ a: a, b: Math.min(len, b + 0.2) }); a = Math.max(b + 0.2, Wn[k].s - 0.2); }
          b = Math.max(b, Wn[k].e);
        }
        segs.push({ a: a, b: Math.min(len, b + 0.45) });
        segs = segs.filter((g) => g.b - g.a >= 0.3);
        if (segs.length < 2) segs = null;
      } else if (F.slow && right) {
        const a = right.s, b = Math.min(right.end, right.s + 2.2), at = Math.min(len, right.end);
        // the replay goes in where the right way ends; when that is the video's last moments, after the whole video (a part
        // read to just before the file's end and then played again stops the fast export: app-hunt B15)
        if (b - a >= 0.8 && at < len - 0.6) segs = [{ a: 0, b: at }, { a: a, b: b, extra: true, muted: true, sp: 0.5 }, { a: at, b: len }];
        else if (b - a >= 0.8) segs = [{ a: 0, b: len }, { a: a, b: b, extra: true, muted: true, sp: 0.5 }];
      }
      let total = len;
      if (segs) { let t = 0; segs.forEach((g) => { g.sp = g.sp || 1; g.t = t; t += (g.b - g.a) / g.sp; }); total = t; }
      // a moment of the video on the edit (the main pass; a cut-out pause goes to the next kept part)
      const map = (x) => {
        if (!segs) return clamp(x, 0, len);
        for (const g of segs) if (!g.extra && x >= g.a - 1e-6 && x <= g.b + 1e-6) return g.t + (x - g.a);
        for (const g of segs) if (!g.extra && x < g.a) return g.t;
        return total;
      };

      // 5) the texts and marks, placed on the video's own time, then mapped
      const texts = [], skip = [], overlays = [], broll = [];
      const putE = (o, a, b) => { b = Math.min(total, b); if (b - a < 0.4) return false; texts.push(Object.assign(o, { start: +a.toFixed(3), dur: +(b - a - 0.02).toFixed(3) })); return true; };
      const put = (o, s, e) => putE(o, map(s), map(e));
      const hushE = (a, b) => { if (b > a + 0.05) skip.push({ s: +Math.max(0, a - 0.05).toFixed(3), e: +(b + 0.05).toFixed(3) }); };
      const hush = (s, e) => hushE(map(s), map(e));
      const markE = (kind, a, b, sc, x, y, nm) => { b = Math.min(total, b); if (b - a >= 0.4) overlays.push({ canvas: mark(kind), start: +a.toFixed(3), dur: +(b - a).toFixed(3), x: x, y: y, scale: sc, name: nm }); };
      function block(s, kind, o) {
        const boxed = kind === "box", caps = kind === "caps";
        const t0 = caps ? s.toUpperCase() : s, weight = boxed ? 600 : 800;
        const R = wrapN(t0, o.px, o.maxW || (boxed ? 780 : 860), Math.max(32, Math.round(o.px * 0.66)), weight, o.lines || 4);
        const lh = 1.18, h = R.lines.length * R.px * lh + (boxed ? R.px * 0.4 : 0);
        const t = text({ text: R.lines.join("\n"), size: U(R.px), weight: weight, lineH: lh, color: boxed ? (o.fg || INK) : WHITE, y: (o.mid != null ? o.mid : o.top + h / 2) / FH,
          shadow: !boxed, strokeW: boxed ? 0 : 0.07, shOpacity: 0.65, shBlur: 0.35, animIn: boxed ? "pop" : "fade", animInLen: 0.22 });
        if (boxed) Object.assign(t, { boxOn: true, boxColor: o.bg || WHITE, boxOpacity: o.bg && o.bg !== WHITE ? 1 : 0.97, boxRadius: 0.24 });
        return { t: t, h: h, w: Math.max.apply(null, R.lines.map((l) => widthOf(l, R.px, weight))) + (boxed ? R.px * 0.64 : 0), px: R.px };
      }

      // the result first (payoff): the clip added after the video, else the result part of the video, under the said line
      let open = 0;
      if (F.payoff) {
        if (payClip) {
          // the added clip covers the first seconds, muted; the voice goes on under it
          const d = Math.min(2.4, total, payClip.type === "video" && +payClip.duration > 0 ? +payClip.duration : 2.4);
          if (d >= 1) { broll.push(Object.assign({ mediaId: payClip.id, start: 0, dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "your result" }, payClip.type === "video" ? { in: 0 } : {})); open = d; }
        } else if (segs && segs[0].extra) open = (segs[0].b - segs[0].a) / segs[0].sp;
        if (hook && open >= 1) {
          const B = block(hook.text, F.hook === "caps" ? "caps" : "plain", { px: 60, mid: 820, lines: 3 });
          const hookTo = Math.max(open, Math.min(map(hook.e) + 0.3, 3.2));
          if (putE(Object.assign(B.t, { animIn: "pop", animInLen: 0.18 }), 0, hookTo)) hushE(0, hookTo);
        }
        if (segs && segs[0].extra) hushE(0, open);
      }
      // the said line to the viewer, at the top: in a box while it is said, or plain for 3 s
      if (hook && !F.payoff && (F.hook === "box" || F.hook === "plain")) {
        const boxed = F.hook === "box";
        const B = block(hook.text, boxed ? "box" : "plain", { px: boxed ? 46 : 54, top: 280, lines: 3 });
        const a = hook.s < 1.5 ? 0 : hook.s, b = boxed ? Math.max(hook.e + 0.5, a + 2.4) : Math.max(hook.e + 0.6, a + 3);
        if (put(B.t, a, b)) hush(hook.s, Math.min(b, hook.e));
      }
      // the tip line, from the start (or as it is said, when that is later), until the right way starts or a few seconds
      let tipTo = 0;
      if (tip && F.tip && F.tip !== "none") {
        const from = hook && !F.payoff && F.hook && hook.s < 3 ? Math.max(hook.e + 0.3, tipAt ? Wn[tipAt.i].s : 0) : tipAt && Wn[tipAt.i].s > 4 ? Wn[tipAt.i].s : 0;
        const tipE = tipAt ? Wn[tipAt.j].e : from + 3;
        tipTo = F.tipEnd === "fix" ? (right ? Math.max(right.s - 0.1, Math.min(tipE + 0.4, from + 5)) : Math.max(tipE + 0.4, from + 4)) : Math.max(from + (+F.tipEnd || 4), Math.min(tipE + 0.4, from + 9));
        tipTo = Math.min(tipTo, len, from + 9);
        const B = block(tip, F.tip, { px: F.tipPx || 46, mid: F.tipY || 1180, lines: 4 });
        if (put(B.t, from, tipTo)) { if (tipAt) hush(Math.max(from, Wn[tipAt.i].s), Math.min(tipTo, tipE)); } else tipTo = 0;
      }
      // the marks: a red ✗ on the wrong way, a green ✓ on the right way
      const mx = F.markX != null ? F.markX : 0.5, my = F.markY != null ? F.markY : 0.27;
      if (F.marks === "sticker" || F.marks === "fix" || F.marks === "wrong") {
        if (wrong && F.marks !== "fix") markE("x", map(wrong.s), map(Math.min(wrong.end, wrong.s + 3.2)), 0.25, mx, my, "wrong way ✗");
        if (right && F.marks !== "wrong") markE("v", map(right.s), map(Math.min(right.end, right.s + 2.6)), 0.2, mx, my, "right way ✓");
      } else if (F.marks === "stamp") {
        if (wrong) markE("x", map(wrong.s), map(Math.min(wrong.end, wrong.s + 1.4)), 0.42, mx, my, "wrong way ✗");
        if (right) markE("v", map(right.s), map(Math.min(right.end, right.s + 1.4)), 0.42, mx, my, "right way ✓");
      } else if (F.marks === "chip") {
        // the mark, its said label beside it in a box, top centre
        [[wrong, "x", RED], [right, "v", GREEN]].forEach(([p, kind, col]) => {
          if (!p) return;
          const a = map(p.s), b = map(p.end);
          if (!p.label) { markE(kind, a, b, 0.13, 0.5, 300 / FH, kind === "x" ? "wrong way ✗" : "right way ✓"); return; }
          const B = block(p.label, "box", { px: 48, mid: 300, bg: col, fg: WHITE, lines: 1, maxW: 640 });
          const mW = 0.13 * FW, gap = 24, all = mW + gap + B.w, x0 = (FW - all) / 2;
          B.t.x = (x0 + mW + gap + B.w / 2) / FW;
          if (putE(B.t, a, b)) { markE(kind, a, b, 0.13, (x0 + mW / 2) / FW, 300 / FH, kind === "x" ? "wrong way ✗" : "right way ✓"); hushE(a, Math.min(b, map(p.e))); }
        });
      }
      // right over wrong (split): after the right way, both halves for a few seconds, each with its mark and label
      if (F.split && wrong && right && vid) {
        const a = map(Math.max(right.end, wrong.end)) - 0.05, d = Math.min(3.6, total - a);
        const wIn = wrong.s, rIn = right.s;
        if (d >= 1.6 && wIn >= 0 && rIn < len - 0.5) {
          [[rIn, 0.25, "\u2705", right.label, "the right way"], [wIn, 0.75, "\u274C", wrong.label, "the wrong way"]].forEach(([inAt, y, sym, lab, nm]) => {
            broll.push({ mediaId: vid.id, start: +a.toFixed(3), dur: +d.toFixed(3), in: +inAt.toFixed(3), x: 0.5, y: y, scale: 1, cell: { w: 1, h: 0.5 }, shape: "square", name: nm });
            // the mark (as the real one: the emoji) and the said label, top left of each half; texts sit over the halves
            const B = block(lab ? sym + " " + lab : sym, "plain", { px: 54, mid: y * FH - FH * 0.25 + 170, lines: 1, maxW: 860 });
            B.t.align = "left"; B.t.x = (70 + B.w / 2) / FW;
            putE(Object.assign(B.t, { animIn: "pop", animInLen: 0.18 }), a, a + d);
          });
          hushE(a, a + d);
        }
      }
      // each said step's words pop near the hands as they are said
      if (F.pops) steps.forEach((st, k) => {
        const e = Math.min(st.s + 1.5, k + 1 < steps.length ? steps[k + 1].s - 0.05 : len);
        const B = block(st.text, "caps", { px: 74, mid: 1080, lines: 2, maxW: 900 });
        if (put(Object.assign(B.t, { animIn: "pop", animInLen: 0.14 }), st.s, e)) hush(st.s, Math.min(e, st.e));
      });
      // the right way again, slowed: its ✓ over the replay, and no captions there (nothing is said in it)
      if (segs && F.slow) segs.filter((g) => g.extra).forEach((g) => { const d = (g.b - g.a) / g.sp; markE("v", g.t, g.t + d, 0.2, mx, my, "right way ✓"); hushE(g.t, g.t + d); });
      // clips added after the video (the result): over the end, muted, each up to 3 s (not in the payoff look)
      if (!F.payoff && extras.length) {
        const from = resS != null ? map(resS) : right ? map(right.end) : Math.max(0, total - 3 * Math.min(2, extras.length));
        let t = Math.max(0, from);
        extras.slice(0, 2).forEach((m, k) => {
          const d = Math.min(3, total - t, m.type === "video" && +m.duration > 0 ? +m.duration : 3);
          if (d < 1) return;
          broll.push(Object.assign({ mediaId: m.id, start: +t.toFixed(3), dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "your result " + (k + 1) }, m.type === "video" ? { in: 0 } : {}));
          t += d;
        });
      }

      // 6) the clip: as filmed, the parts in order, or a gentle punch-in on the right way
      const out = { texts: texts, sfx: [], overlays: overlays, summary: "" };
      if (segs && vid) out.clips = segs.map((g) => Object.assign({ mediaId: vid.id, in: +g.a.toFixed(3), out: +g.b.toFixed(3) }, g.sp !== 1 ? { speed: g.sp } : {}, g.muted ? { muted: true, volume: 0 } : {}));
      else if (F.zoom && right) out.clip = { zoom: 1, kf: { zoom: [[0, 1, "linear"], [Math.max(0.01, map(right.s)), 1, "out"], [map(right.s) + 0.35, 1.08, "linear"]] } };
      else out.clip = {};
      if (F.zoom && right && out.clips) {
        // the punch-in on the part where the right way starts
        const k = segs.findIndex((g) => !g.extra && right.s >= g.a && right.s <= g.b);
        if (k >= 0) out.clips[k].kf = { zoom: [[0, 1, "linear"], [Math.max(0.01, right.s - segs[k].a), 1, "out"], [right.s - segs[k].a + 0.35, 1.08, "linear"]] };
      }
      if (broll.length) out.broll = broll;
      out.captions = F.cap ? { style: opt.capStyle || F.cap, y: F.capY || 0.74, highlight: F.hl !== false, skip: skip.slice(0, 40) } : null;
      out.summary = (tip ? "Your tip: \"" + tip + "\"" : "Your tip plays as captions") +
        (wrong ? ". The wrong way at " + wrong.s.toFixed(1) + " s" : "") + (right ? ", the right way at " + right.s.toFixed(1) + " s" : "") +
        (F.pops ? ". " + steps.length + " step" + (steps.length === 1 ? "" : "s") + " named" : "") + (hook && (F.hook || F.payoff) ? ". Opens on \"" + hook.text + "\"" : "") +
        (F.payoff ? (open ? ". The result plays first" : ". Add a clip of the result after your video to open on it") : "") +
        (F.split && !broll.some((b) => b.cell && b.cell.h === 0.5) ? ". The right-over-wrong split needs both the wrong and the right way said" : "") +
        (segs && F.cut ? ". Pauses cut out (" + Math.round(len - total) + " s)" : "") + (segs && F.slow ? ". The right way plays again, slowed" : "") + ".";
      return out;
    }
  });
})();
