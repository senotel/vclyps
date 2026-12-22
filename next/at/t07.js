/* ═══════════════════════════════════════════════════════════
   next/at/t07.js: Explain with pictures (auto template talk-pictures)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "13. Picture-behind-me explainer (green screen)"). Folder: examples/wave3/T07-picture-explainer. Goal: follows
   (educate: the owner explains something about their trade, and the pictures make it easy to follow).

   The real ones (an electrician at 4.0M and 1.1M, a dentist at 1.4M, a food reviewer, a stylist) talk to camera while
   a picture of what they talk about shows with them: a new picture every few seconds, sometimes a short label for
   the point ("1. ___"), sometimes one said word stamped in a box. Most of them key out their wall (green screen).
   This app does not cut a person out of their background, so this template never pretends to: it uses the honest
   layouts the same videos also use, where the picture and the creator's video sit side by side or take turns:
     - the picture on top and the creator below it (the video slides down while a picture is up)
     - the picture as a card in front of the creator (the dentist's own look)
     - the picture full screen for a moment, then back to the face (the electrician's 1.1M look)
     - the picture large and the creator small in the corner beneath it
   What the creator gives: one video of them talking, then their own pictures or screenshots (or short clips), in
   the order they talk about them. The AI only points at where each point starts, and may pick a short run of the
   creator's own words to name it; every shown word is checked against the transcript (window.EthAutoTemplates.
   keepSaid, the run must be unbroken and keep every "not" of its sentence), else it is left out. A point's number
   shows only when every point was numbered out loud. Everything is plain clips (with keyframes), overlays, texts
   and captions, so all of it can be changed by hand after.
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
  const FONT = "Inter", SERIF = "DM Serif Display";
  const WHITE = "#ffffff", INK = "#141418", YELLOW = "#ffd60a";
  // the numbered labels' colours, one per point (as the dentist's "1. / 2. / 3." labels change colour)
  const HUES = ["#8e44c9", "#1f7fd1", "#d9730d", "#1f9d55", "#d6336c", "#3b5bdb", "#b07d00", "#7a5c3e"];
  const MAX_PICS = 8, MAX_POINTS = 8, MAX_LABEL = 30, MAX_TITLE = 64, MIN_GAP = 2.5, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Explain your points out loud to the camera, then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NO_VID = "Add the video of you talking first, then your pictures.";
  const NO_PICS = "Add at least one picture or screenshot of your own (up to 8), in the order you talk about them, then try again.";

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
  const cap1 = (s) => String(s).replace(/^./, (c) => c.toUpperCase());

  function speechProblem(words, len) {
    const n = words.filter((w) => norm(w.w)).length, wps = n / Math.max(1, len || 1);
    if (n < 8 || wps < MIN_WPS) return SAY_IT;
    if (window.EthSpeech && window.EthSpeech.check && window.EthSpeech.check(words, len).reason === "lyrics") return MUSIC;
    return "";
  }
  const okWord = (w) => w && norm(w.w) && isFinite(+w.s) && isFinite(+w.e) && +w.e >= +w.s;
  const FILL = new Set(["um", "uh", "erm", "er", "uhm", "umm", "hmm", "mm"]);
  // the transcript words i..j as heard, fillers and straight repeats out
  function heardW(W, i, j) {
    const out = [];
    for (let k = Math.max(0, i); k <= Math.min(j, W.length - 1); k++) {
      const raw = String(W[k].w).trim(), t = norm(raw);
      if (!t || FILL.has(t)) continue;
      if (out.length && norm(out[out.length - 1]) === t) { out[out.length - 1] = raw; continue; }
      out.push(raw);
    }
    return out;
  }
  const clean = (ws) => ws.join(" ").replace(/\s+/g, " ").replace(/^[\s,;:\-–—.]+|[\s,;:\-–—.]+$/g, "").trim();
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
  // words that turn a line round: a shorter run of a said sentence must keep every one of them
  const NEG = new Set(["not", "never", "no", "dont", "doesnt", "isnt", "arent", "wasnt", "werent", "wont", "wouldnt", "shouldnt", "cant", "cannot", "couldnt",
    "didnt", "aint", "nothing", "nobody", "none", "neither", "nor", "without", "stop", "hardly", "barely", "only", "avoid"]);
  const endsSentence = (w) => /[.!?]["”]?$/.test(String(w).trim());
  // the sentence around words a..b, kept inside lo..hi
  function sentence(W, a, b, lo, hi) {
    let s = a, e = b;
    while (s > lo && !endsSentence(W[s - 1].w) && a - s < 30) s--;
    while (e < hi && !endsSentence(W[e].w) && e - b < 30) e++;
    return { s: s, e: e };
  }
  /* a short run of the creator's words inside lo..hi that spells `label`: { a, b, text } or null. The run is
     unbroken, in spoken order, and keeps every turning word ("not", "never") of the sentence it comes from. */
  function runOf(W, label, lo, hi) {
    const want = norm(label).split(" ").filter(Boolean);
    if (!want.length || want.length > 6) return null;
    const toks = [], owner = [];
    for (let k = lo; k <= hi; k++) norm(W[k].w).split(" ").filter(Boolean).forEach((t) => { toks.push(t); owner.push(k); });
    for (let x = 0; x + want.length <= toks.length; x++) {
      let ok = true;
      for (let y = 0; y < want.length; y++) if (toks[x + y] !== want[y]) { ok = false; break; }
      if (!ok) continue;
      const a = owner[x], b = owner[x + want.length - 1];
      // a word that holds two (the run starts or ends halfway into it) is not a clean run
      if ((x > 0 && owner[x - 1] === a) || (x + want.length < toks.length && owner[x + want.length] === b)) continue;
      const S = sentence(W, a, b, lo, hi);
      let lost = false;
      for (let k = S.s; k <= S.e; k++) if ((k < a || k > b) && norm(W[k].w).split(" ").some((t) => NEG.has(t))) { lost = true; break; }
      if (lost) return null;
      return { a: a, b: b, text: clean(heardW(W, a, b)) };
    }
    return null;
  }
  const NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
  const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8 };
  const numOf = (t) => (NUMS[t] != null ? NUMS[t] : ORD[t] != null ? ORD[t] : /^\d$/.test(t) ? +t : 0);
  // a number said at or just before a point's start ("number two", "the second one", "first,")
  function saidNumber(W, i) {
    for (let k = Math.max(0, i - 3); k < Math.min(W.length, i + 3); k++) {
      const t = norm(W[k].w), nx = k + 1 < W.length ? norm(W[k + 1].w) : "";
      if ((t === "number" || t === "point" || t === "step") && numOf(nx)) return numOf(nx);
      if (ORD[t] != null) return ORD[t];
    }
    return 0;
  }

  /* The looks. Each copies one real talk-with-pictures video (ref), or is made plain.
     lay:   split (the picture in the top `band` of the frame, the video slid down under it) | low (the video slid up,
            the picture in the bottom band) | card (the picture whole, as a card near the top, `cardY` its middle; the
            video slides a little down) | full (the picture fills the screen: a wide one letterboxed on black, an
            upright one filling it; the face is hidden while it shows) | desk (the picture large on top, the video
            small in the lower-left corner beneath it)
     open:  pic (the first picture from the very first frame) | face (pictures start with the first point)
     hold:  seconds each picture shows before the face comes back (0: until the next picture)
     lab:   chip (a white chip on the picture's edge) | num (coloured words at the top, "1. ___" only when numbered out
            loud) | serif (a serif line on the edge) | yellow (a highlighter box) | stamp (one said word in a black box)
            | none
     title: serif (the opening line said, big yellow serif, for the first seconds) | null
     end:   face (the last seconds are the face alone, no picture); cap, capY: the caption style and height (null: none) */
  const FORMATS = [
    { id: "pic-top", name: "Picture on top", ref: "https://www.tiktok.com/@thelondondentist/video/7568089802080324886",
      lay: "split", band: 0.46, open: "pic", hold: 0, lab: "chip", cap: "minimal", capY: 0.83 },
    { id: "card-num", name: "Card and number", ref: "https://www.tiktok.com/@thelondondentist/video/7568089802080324886",
      lay: "card", cardY: 1130, open: "face", hold: 0, lab: "num", cap: "classic", capY: 0.86 },
    { id: "face-still", name: "Face, then picture", ref: "https://www.tiktok.com/@the_fat_electrician/video/7400540963216674090",
      lay: "full", open: "face", hold: 3.2, lab: "none", cap: "classic", capY: 0.78 },
    { id: "quick-flash", name: "Quick picture flash", ref: "https://www.tiktok.com/@the_fat_electrician/video/7400540963216674090",
      lay: "full", fill: true, open: "pic", hold: 1.4, lab: "none", cap: "minimal", capY: 0.8 },
    { id: "desk", name: "You in the corner", ref: "https://www.tiktok.com/@the_fat_electrician/video/7184561709116378410",
      lay: "desk", open: "pic", hold: 0, lab: "side", cap: null },
    { id: "stamp", name: "Stamped word", ref: "https://www.tiktok.com/@the_fat_electrician/video/7184561709116378410",
      lay: "split", band: 0.5, open: "pic", hold: 0, lab: "stamp", cap: "minimal", capY: 0.85 },
    { id: "highlight", name: "Highlighted line", ref: "https://www.tiktok.com/@the_fat_electrician/video/7184561709116378410",
      lay: "card", cardY: 1060, open: "pic", hold: 0, lab: "yellow", cap: "classic", capY: 0.88 },
    { id: "serif-line", name: "Serif line", ref: "https://www.tiktok.com/@hairbykenziek/video/7082855510760017198",
      lay: "split", band: 0.5, open: "face", hold: 0, lab: "serif", end: "face", cap: null },
    { id: "big-title", name: "Big serif title", ref: "https://www.tiktok.com/@forkingaround_tv/video/7356377179770604846",
      lay: "split", band: 0.46, open: "pic", hold: 0, lab: "none", title: "serif", cap: "yellow-box", capY: 0.8 },
    { id: "pic-below", name: "Picture below", ref: "made",
      lay: "low", band: 0.44, open: "pic", hold: 0, lab: "chip", cap: "minimal", capY: 0.5 },
    { id: "card-quiet", name: "Quiet card", ref: "made",
      lay: "card", cardY: 1130, open: "pic", hold: 0, lab: "none", cap: "karaoke", capY: 0.86 }
  ];
  const KEYS = ["lay", "band", "cardY", "open", "hold", "fill", "lab", "title", "end", "cap", "capY"];

  T.add({
    id: "talk-pictures", name: "Explain with pictures", lane: "talk", look: "talk",
    input: "media",
    about: "You explain something to the camera, and your own pictures or screenshots show while you talk, one for each point: on top of you, as a card, or full screen for a moment. Your video stays as you filmed it; nothing is cut out of your background. A short label in your own words can name each point.",
    steps: ["Film yourself explaining, one point after another (\"first ...\", \"the second thing ...\")", "Add your own pictures or screenshots after the video, in the order you talk about them", "Ethlenos finds where each point starts and shows its picture there. You can change any of it after"],
    needs: [
      { id: "vid", say: "A video of you talking to the camera (add it first)", check: (m) => m.some((x) => x.type === "video") },
      { id: "pics", say: "1 to 8 pictures or screenshots of your own (short clips work too), in the order you talk about them", check: (m) => { const v = m.find((x) => x.type === "video"); return !!v && m.filter((x) => x !== v && (x.type === "image" || x.type === "video")).length >= 1; } },
      { id: "len", say: "15 seconds to 3 minutes of talking", check: (m) => { const v = m.find((x) => x.type === "video"); return !!v && v.duration >= 10 && v.duration <= 200; }, wait: (m) => { const v = m.find((x) => x.type === "video"); return !!v && !v.duration; } },
      { id: "say", say: "Say when you move to the next point (\"next\", \"number two\", \"the other thing\"). Only use pictures you took or made yourself", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => { const v = m.find((x) => x.type === "video"); return !v || !v.w || v.h >= v.w; } }
    ],
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/t07.mp4?v=w3",
    poster: "next/at/t07.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Explain with pictures\". A business owner or expert explains something to camera, point by point, and shows one of their own pictures for each point, in order.\n" +
        "RULES: only what is actually said. Every \"say\", \"label\" and \"stamp\" is transcript words copied exactly as written (even misheard), in spoken order. Never reword, summarise or add a word. " +
        "\"hook\" is the opening sentence that says what the video is about (e.g. \"here's why your tap keeps dripping\"), 3 to 14 words, or empty. " +
        "\"points\" are where each new point or part of the explanation starts, 1 to " + MAX_POINTS + ", in spoken order, usually at a said marker (\"first\", \"number two\", \"next\", \"the other thing\", \"but\"): \"say\" is the first 3 to 8 words of the point; " +
        "\"label\" is the shortest unbroken run of the point's own words that names it, 1 to 4 words (e.g. \"the washer\"), keeping any \"not\", \"never\" or \"don't\" of its sentence, or empty; " +
        "\"stamp\" is one strong word said in the point (e.g. \"massive\"), or empty. If the transcript is song lyrics, or not someone talking, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"hook\": {\"say\": \"\"},\n \"points\": [{\"say\": \"\", \"label\": \"\", \"stamp\": \"\"}]\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const opt = o || (ed && ed.opt) || {};
      const base = Object.assign({}, FORMATS[0]);
      if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
      const F = Object.assign(base, opt.format || {});
      if (!F.lay) F.lay = "split";
      const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "video" || m.type === "image"));
      const vid = all.find((m) => m.type === "video") || null;
      if (!vid) throw new Error(NO_VID);
      const W0 = (words || []).filter(okWord).map((w) => ({ s: +w.s, e: +w.e, w: String(w.w) }));
      const len = +(ed && ed.length) || +vid.duration || (W0.length ? W0[W0.length - 1].e + 0.5 : 0);
      const sp = speechProblem(W0, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      let pics = all.filter((m) => m !== vid && (m.type === "image" || +m.duration >= 0.8));
      if (!pics.length) throw new Error(NO_PICS);
      let dropped = 0;
      if (pics.length > MAX_PICS) { dropped = pics.length - MAX_PICS; pics = pics.slice(0, MAX_PICS); }
      if (len < 6) throw new Error("Your video is too short to explain something in. Film at least 15 seconds of you talking, then try again.");
      const W = W0.filter((w) => w.s < len - 0.05);
      if (W.length < 8) throw new Error(SAY_IT);
      const BAG = T.saidBag ? T.saidBag(W) : null;
      const keep = (t) => !T.keepSaid || !!T.keepSaid(t, W, null, BAG);

      // 1) where each point starts, in order, at least MIN_GAP apart
      const P = [];
      let from = 0;
      (Array.isArray(A.points) ? A.points.slice(0, MAX_POINTS + 6) : []).forEach((it) => {
        if (!it || P.length >= MAX_POINTS) return;
        const say = typeof it === "string" ? it : typeof it === "object" ? it.say : "";
        if (!say || !String(say).trim()) return;
        const q = place(W, say, from, 24);
        if (!q) return;
        const s = W[q.i].s;
        if (s > len - 1.5 || (P.length && s < P[P.length - 1].s + MIN_GAP)) return;
        P.push({ i: q.i, s: s, label: typeof it === "object" && typeof it.label === "string" ? it.label : "", stamp: typeof it === "object" && typeof it.stamp === "string" ? it.stamp : "" });
        from = q.i + 1;
      });
      P.forEach((p, k) => { p.hi = k + 1 < P.length ? P[k + 1].i - 1 : W.length - 1; p.end = k + 1 < P.length ? P[k + 1].s : len; });

      // 2) each point's label and stamp: the creator's own words only
      P.forEach((p) => {
        p.lab = null; p.st = null;
        if (p.label && p.label.trim()) {
          const r = runOf(W, p.label, p.i, p.hi);
          if (r && r.text && r.text.length <= MAX_LABEL && keep(r.text)) p.lab = { a: r.a, b: r.b, text: cap1(r.text.replace(/[,;:!?]+$/, "")) };
        }
        const sw = norm(p.stamp).split(" ").filter(Boolean);
        if (sw.length === 1 && sw[0].length >= 3 && sw[0].length <= 14 && !/^\d+$/.test(sw[0])) {
          for (let k = p.i; k <= p.hi; k++) {
            if (norm(W[k].w) !== sw[0]) continue;
            // "not massive": never stamp a word whose turning word is just before it
            const before = [k - 1, k - 2].filter((x) => x >= 0).map((x) => norm(W[x].w));
            if (before.some((t) => t.split(" ").some((x) => NEG.has(x)))) break;
            const word = String(W[k].w).trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}']+$/gu, "");
            if (word && keep(word)) p.st = { k: k, s: W[k].s, e: W[k].e, text: word.toUpperCase() };
            break;
          }
        }
      });
      P.forEach((p) => { p.n = saidNumber(W, p.i); });
      // numbered only when every point was numbered out loud (an opening line before "number one" may stay unnumbered)
      const body = P.length > 2 && P[0].n === 0 && P[0].s < 4 ? P.slice(1) : P;
      const numbered = body.length > 1 && body.every((p) => p.n > 0) && new Set(body.map((p) => p.n)).size === body.length;

      // 3) the opening line (one look shows it as a title)
      let title = null;
      const hSay = A.hook && typeof A.hook === "object" ? A.hook.say : typeof A.hook === "string" ? A.hook : "";
      if (F.title && hSay && String(hSay).trim()) {
        const q = place(W, hSay, 0, 24);
        if (q && W[q.i].s < Math.min(5, len * 0.3)) {
          let ws = heardW(W, q.i, q.j);
          while (ws.length > 3 && /^(so|okay|ok|alright|hey|hi|um|well|and|today)$/.test(norm(ws[0]))) ws.shift();
          let s = clean(ws);
          if (s.length > MAX_TITLE) {
            // a long one: up to its first comma, if that keeps every turning word
            const k = ws.findIndex((w, x) => x >= 2 && /,$/.test(w) && ws.slice(0, x + 1).join(" ").length <= MAX_TITLE);
            const head = k >= 0 ? ws.slice(0, k + 1) : null;
            const negAll = norm(ws.join(" ")).split(" ").filter((t) => NEG.has(t)).length;
            s = head && norm(head.join(" ")).split(" ").filter((t) => NEG.has(t)).length === negAll ? clean(head) : "";
          }
          if (s && ws.length >= 2 && keep(s)) title = { s: W[q.i].s, e: W[q.j].e, text: cap1(s) };
        }
      }

      // 4) when each picture shows: one per point (from the first point, or the first frame); more pictures than
      //    points share the longest points; with no points found, the pictures are spread evenly over the talk
      const segs = [];
      if (P.length) P.forEach((p, k) => segs.push({ s: k === 0 && F.open === "pic" ? 0 : p.s, e: p.end, p: p }));
      else segs.push({ s: F.open === "pic" ? 0 : Math.min(W[0].s, 3), e: len, p: null });
      const shares = segs.map(() => 1);
      let extra = pics.length - segs.length;
      while (extra > 0) {
        let best = -1, bl = 0;
        segs.forEach((g, k) => { const per = (g.e - g.s) / (shares[k] + 1); if (per >= MIN_GAP + 0.5 && per > bl) { bl = per; best = k; } });
        if (best < 0) break;
        shares[best]++; extra--;
      }
      const slots = [];
      let pi = 0;
      segs.forEach((g, k) => {
        const n = shares[k], d = (g.e - g.s) / n;
        for (let x = 0; x < n && pi < pics.length; x++) slots.push({ s: g.s + x * d, e: g.s + (x + 1) * d, m: pics[pi++], p: x === 0 ? g.p : null });
      });
      const unused = pics.length - pi;
      // how long each shows, and the face alone at the end in one look
      slots.forEach((sl) => {
        if (F.hold) sl.e = Math.min(sl.e, sl.s + F.hold);
        sl.e = Math.min(sl.e, len);
      });
      if (F.end === "face" && slots.length) { const last = slots[slots.length - 1]; if (len - 2 - last.s >= MIN_GAP) last.e = Math.min(last.e, len - 2); }
      const shown = slots.filter((sl) => sl.e - sl.s >= 0.8);
      if (!shown.length) throw new Error("There wasn't room for your pictures in this video. Film a little longer (15 seconds or more), then try again.");

      // 5) the pictures, as overlays (a box the picture fills, or the whole picture)
      const broll = [];
      const arOf = (m) => (m.w > 0 && m.h > 0 ? m.w / m.h : 0);
      const L = F.lay;
      const bandH = clamp(+F.band || 0.46, 0.3, 0.6);
      // the whole picture inside a box (bw x bh px) centred at cx, cy (px)
      const whole = (m, cx, cy, bw, bh) => {
        const ar = arOf(m);
        if (!ar) return { x: cx / FW, y: cy / FH, cell: { w: bw / FW, h: bh / FH }, shape: "square" };
        const w = Math.min(bw, bh * ar), h = w / ar;
        return { x: cx / FW, y: cy / FH, cell: { w: w / FW, h: h / FH }, shape: "square", _h: h };
      };
      let cardBottom = 0;
      shown.forEach((sl, k) => {
        let g;
        if (L === "split") g = { x: 0.5, y: bandH / 2, cell: { w: 1, h: bandH }, shape: "square" };
        else if (L === "low") g = { x: 0.5, y: 1 - bandH / 2, cell: { w: 1, h: bandH }, shape: "square" };
        else if (L === "desk") g = { x: 0.5, y: 0.33, cell: { w: 1, h: 0.66 }, shape: "square" };
        else if (L === "card") { g = whole(sl.m, FW / 2, F.cardY || 1130, 920, 700); cardBottom = Math.max(cardBottom, (F.cardY || 1130) + (g._h || 700) / 2); }
        else {
          // full: an upright picture (or one look) fills the screen; a wide one is shown whole, on black
          const ar = arOf(sl.m);
          g = F.fill || !ar || ar < 0.8 ? { x: 0.5, y: 0.5, cell: { w: 1, h: 1 }, shape: "square" } : whole(sl.m, FW / 2, FH / 2, FW, FH);
        }
        delete g._h;
        // a picture followed straight away by the next one stays up until that one is on (no black flash between them)
        const nx = shown[k + 1], join = nx && nx.s - sl.e < 0.35 ? nx.s + 0.04 - sl.s : 0;
        const want = join || sl.e - sl.s - 0.01;
        const d = sl.m.type === "video" && +sl.m.duration > 0 ? Math.min(want, +sl.m.duration) : want;
        broll.push(Object.assign({ mediaId: sl.m.id, start: +sl.s.toFixed(3), dur: +Math.max(0.3, Math.min(d, len - sl.s)).toFixed(3), scale: g.cell.w, name: "picture " + (k + 1) }, g,
          sl.m.type === "video" ? { in: 0 } : {}));
      });

      // 6) the talking video moves out of the picture's way while it shows (keyframes on the clip), back after
      // split: the video slides down under the picture, keeping its top 12% hidden (a talker's head sits in the upper
      // third, so it lands just under the picture); what slides off the bottom is desk and hands
      const at = L === "split" ? { ty: +(bandH - 0.12).toFixed(3), zoom: 1, tx: 0 } : L === "low" ? { ty: -0.1, zoom: 1, tx: 0 } : L === "card" ? { ty: 0, zoom: 1, tx: 0 }
        : L === "desk" ? { ty: 0.33, zoom: 0.34, tx: -0.293 } : { ty: 0, zoom: 0.02, tx: 0 };
      const glide = L === "split" || L === "low";
      const kf = { tx: [], ty: [], zoom: [] };
      const key = (t, v, ease) => ["tx", "ty", "zoom"].forEach((p) => { const list = kf[p]; const tt = +clamp(t, 0, len).toFixed(3); if (list.length && tt <= list[list.length - 1][0] + 0.012) list.pop(); list.push([tt, v[p], ease || "linear"]); });
      const rest = { tx: 0, ty: 0, zoom: 1 };
      key(0, rest);
      // pictures that follow each other with no gap keep the video where it is
      const runs = [];
      shown.forEach((sl) => { const r = runs[runs.length - 1]; if (r && sl.s - r.e < 0.35) r.e = sl.e; else runs.push({ s: sl.s, e: sl.e }); });
      runs.forEach((r) => {
        const tr = glide ? Math.min(0.3, (r.e - r.s) / 4) : 0.03;
        // from the first frame: already in place (the poster frame shows the finished layout)
        if (r.s <= 0.04) key(0, at, "linear");
        // a hard cut is a 0.02 s move eased so any frame inside it still looks like the side it comes from
        else if (glide) { key(r.s - 0.03, rest, "smooth"); key(r.s + tr, at, "linear"); }
        else { key(r.s - 0.02, rest, "in"); key(r.s, at, "linear"); }
        if (r.e < len - 0.05) {
          if (glide) { key(r.e - tr - 0.02, at, "smooth"); key(r.e - 0.02, rest, "linear"); }
          else { key(r.e - 0.03, at, "out"); key(r.e - 0.01, rest, "linear"); }
        }
      });
      const clip = kf.ty.length > 1 ? { kf: kf } : {};
      if (runs.length && runs[0].s <= 0.04) Object.assign(clip, { tx: at.tx, ty: at.ty, zoom: at.zoom });

      // 7) the texts: each picture's label (or stamped word), the opening title
      const texts = [], skip = [];
      const put = (t, a, b) => { if (b - a < 0.4) return false; texts.push(Object.assign(t, { start: +a.toFixed(3), dur: +(b - a - 0.02).toFixed(3) })); return true; };
      const hush = (a, b) => { if (b > a + 0.05) skip.push({ s: +Math.max(0, a - 0.05).toFixed(3), e: +(b + 0.05).toFixed(3) }); };
      const lineY = L === "split" ? bandH * FH : L === "low" ? (1 - bandH) * FH : L === "card" ? cardBottom + 80 : L === "full" ? 1440 : 1440;
      shown.forEach((sl, k) => {
        const p = sl.p;
        if (!p) return;
        const a = sl.s, b = sl.e;
        if (F.lab === "stamp") {
          if (!p.st) return;
          const s0 = clamp(p.st.s, a, Math.max(a, b - 1)), s1 = Math.min(b, s0 + 1.8);
          const px = 64, w = widthOf(p.st.text, px, 900) + px * 0.7;
          if (put(text({ text: p.st.text, size: U(px), weight: 900, color: WHITE, shadow: false, boxOn: true, boxColor: "#111111", boxOpacity: 0.92, boxRadius: 0.08,
            x: (90 + w / 2) / FW, y: 210 / FH, animIn: "pop", animInLen: 0.15 }), s0, s1)) hush(p.st.s, p.st.e);
          return;
        }
        if (!p.lab || F.lab === "none" || !F.lab) return;
        const s = numbered && F.lab === "num" && p.n > 0 ? p.n + ". " + p.lab.text : p.lab.text;
        let t;
        if (F.lab === "num") {
          const R = wrapN(s, 56, 860, 38, 800, 2);
          t = text({ text: R.lines.join("\n"), size: U(R.px), weight: 800, color: HUES[k % HUES.length], shadow: false, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.3,
            y: (250 + (R.lines.length - 1) * R.px * 0.6) / FH, animIn: "pop", animInLen: 0.2 });
        } else if (F.lab === "serif") {
          const R = wrapN(s, 66, 900, 44, 400, 2, SERIF);
          t = text({ text: R.lines.join("\n"), size: U(R.px), font: SERIF, weight: 400, strokeW: 0, shOpacity: 0.8, shBlur: 0.45, y: lineY / FH });
        } else if (F.lab === "yellow") {
          const R = wrapN(s, 50, 860, 36, 700, 2);
          t = text({ text: R.lines.join("\n"), size: U(R.px), weight: 700, color: INK, shadow: false, boxOn: true, boxColor: YELLOW, boxOpacity: 1, boxRadius: 0.12, y: lineY / FH, animIn: "pop", animInLen: 0.18 });
        } else if (F.lab === "side") {
          // beside the small video, in the dark under the picture (left of the watermark's corner)
          const R = wrapN(s, 54, 540, 36, 700, 3);
          const w = Math.max.apply(null, R.lines.map((l) => widthOf(l, R.px, 700)));
          t = text({ text: R.lines.join("\n"), size: U(R.px), weight: 700, align: "left", strokeW: 0, shOpacity: 0.4, x: (450 + w / 2) / FW, y: lineY / FH });
        } else {
          const R = wrapN(s, 60, 820, 36, 700, 2);
          t = text({ text: R.lines.join("\n"), size: U(R.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: WHITE, boxOpacity: 0.97, boxRadius: 0.3, y: lineY / FH, animIn: "pop", animInLen: 0.2 });
        }
        if (put(t, a, b)) hush(Math.max(a, W[p.lab.a].s), Math.min(b, W[p.lab.b].e));
      });
      if (title && F.title === "serif") {
        const R = wrapN(title.text, 84, 940, 52, 400, 3, SERIF);
        const y = L === "split" ? bandH * FH : 900;
        const b = Math.min(len, Math.max(2.6, title.e + 0.5), 5.5, shown[0].p && shown.length > 1 ? Math.max(2.6, shown[1].s) : 5.5);
        if (put(text({ text: R.lines.join("\n"), size: U(R.px), font: SERIF, weight: 400, color: YELLOW, lineH: 1.05, strokeColor: "#3b2a00", strokeW: 0.06, shOpacity: 0.7, shBlur: 0.4, y: y / FH, animIn: null }), 0, b)) hush(title.s, Math.min(b, title.e));
        // nothing under the title: the first label waits
        texts.forEach((t) => { if (t.font !== SERIF && t.start < b) { const e = t.start + t.dur; t.start = +b.toFixed(3); t.dur = +(e - b).toFixed(3); } });
        for (let k = texts.length - 1; k >= 0; k--) if (texts[k].dur < 0.4) texts.splice(k, 1);
      }

      const out = { texts: texts, broll: broll, sfx: [], clip: clip };
      out.captions = F.cap ? { style: opt.capStyle || F.cap, y: F.capY || 0.8, highlight: false, skip: skip.slice(0, 40) } : null;
      const nl = shown.filter((sl) => sl.p && sl.p.lab).length;
      out.summary = shown.length + " picture" + (shown.length === 1 ? "" : "s") + " placed" + (P.length ? " at " + P.length + " point" + (P.length === 1 ? "" : "s") + " you made" : ", spread over your talk (no clear points were heard)") +
        (nl && F.lab !== "none" && F.lab !== "stamp" ? ", " + nl + " named in your words" : "") + (title && F.title ? ". Your opening line: \"" + title.text + "\"" : "") +
        (unused + dropped ? ". " + (unused + dropped) + " picture" + (unused + dropped === 1 ? " was" : "s were") + " left out: there were more than your points had room for" : "") +
        (P.length > pi && pics.length < P.length ? ". Add more pictures to show one for every point" : "") + ".";
      return out;
    }
  });
})();