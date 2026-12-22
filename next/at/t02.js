/* ═══════════════════════════════════════════════════════════
   next/at/t02.js: Unpopular opinion (auto template talk-hot-take)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "5. Unpopular opinion (hot take)"). Folder: examples/wave3/T02-hot-take. Goal: follows, through comments (the
   real ones draw many comments for their views: 411 on 45K, 1,428 on 1.2M, 1,658 on 1.8M).

   The real ones (a stylist at 98.5K, a colourist at 45K, a stylist in her car at 1.2M, a tattooist at 1.8M) are one
   take to camera: one strong opinion about the trade, said in the first seconds and put in a plain box ("Using a hair
   mask to slick your hair is POINTLESS"), then the reasons, often a "you're gonna come at me for this", and an ask
   ("who else agrees with me, or am I on my own with this?"). Nothing else on screen; the face carries it.
     - the opinion box holds the creator's own claim sentence, as heard, or a shorter run of its own words that the AI
       picked (only a run in the same order, and never one that drops a said "not" or "never"); one said word of it
       can be stressed in CAPS, as the real ones do
     - a fixed format tag ("Unpopular opinion") appears only in the looks that copy a video with one; it never sits in
       front of the creator's words
     - the said ask can be held in a box at the end; one look adds a thumbs up and a thumbs down beside it (no words)
     - clips added after the video can play over the reasons (muted, the voice goes on), in two looks
     - captions step aside while a box shows the same words
   The AI only points at the claim, the reasons and the ask, and copies their words.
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
  const FONT = "Inter";
  const RED = "#e5322d", WHITE = "#ffffff", INK = "#141418";
  const TAG = "Unpopular opinion";
  const MAX_CLAIM = 84, MAX_REASONS = 8, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Say your opinion out loud to the camera, then why, then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NO_CLAIM = "We couldn't find your opinion in what you said. Say it plainly near the start (\"... is overrated\", \"I don't think ...\"), then why, and try again.";
  // words that turn a claim round: a shorter run of the claim must keep every one of them that the claim has
  const NEG = new Set(["not", "never", "no", "dont", "doesnt", "isnt", "arent", "wasnt", "werent", "wont", "wouldnt", "shouldnt", "cant", "cannot", "couldnt",
    "didnt", "aint", "nothing", "nobody", "none", "neither", "nor", "without", "stop", "hardly", "barely", "only", "overrated", "underrated"]);
  // the said words that carry a hot take (flashed big in one look, stressed in CAPS when the AI names none)
  const STRONG = new Set(["never", "pointless", "overrated", "underrated", "worst", "waste", "wrong", "useless", "unnecessary", "ridiculous", "scam", "myth",
    "nobody", "always", "stop", "hate", "best", "lie", "obsessed", "honestly", "controversial", "unpopular", "rip", "ripoff", "fake", "terrible", "awful", "love"]);

  let ctx = null;
  function widthOf(t, px, weight, font) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
    return ctx.measureText(String(t)).width;
  }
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
  const GLUE_END = /\s+(and|or|the|of|for|to|a|an|with|in|on|at|as|so|but|is|are|was|your|my|our|than|from|about|into|that|because|like|i|you|it|its|this|these|be|if|who|when|which|not|never|no)$/i;
  function cut(s, max) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "");
    if (s.length > max) { const c = s.slice(0, max + 1), sp = c.lastIndexOf(" "); s = sp > max * 0.45 ? c.slice(0, sp) : s.slice(0, max); }
    for (let k = 0; k < 3; k++) s = s.replace(/[\s,;:\-–—]+$/, "").replace(GLUE_END, "");
    return s.trim();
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
  // the transcript words i..j as heard, fillers and restarts ("is is") out, spaces tidied
  function heardW(W, i, j) {
    const out = [];
    for (let k = Math.max(0, i); k <= Math.min(j, W.length - 1); k++) {
      const raw = String(W[k].w).trim(), t = norm(raw);
      if (!t || FILL.has(t)) continue;
      if (out.length && norm(out[out.length - 1]) === t) { out[out.length - 1] = raw; continue; }
      out.push(raw);
    }
    // a restart said again ("I don't think, I don't think roses ..."): the run once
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
  // the claim's own words that the shorter title runs over, in order: the title's tokens, or null
  function runIn(title, claimWs) {
    const tt = norm(title).split(" ").filter(Boolean), ct = norm(claimWs.join(" ")).split(" ").filter(Boolean);
    if (tt.length < 2) return null;
    for (let a = 0; a + tt.length <= ct.length; a++) {
      let ok = true;
      for (let k = 0; k < tt.length; k++) if (ct[a + k] !== tt[k]) { ok = false; break; }
      if (!ok) continue;
      // every turning word of the claim is kept (a run that drops "not" says the opposite)
      for (let k = 0; k < ct.length; k++) if (NEG.has(ct[k]) && (k < a || k >= a + tt.length)) return null;
      return { a: a, b: a + tt.length - 1 };
    }
    return null;
  }

  /* The looks. Each copies one real hot-take video (ref), or is made plain. Places are pixels on 1080 x 1920.
     card:   box (a white box, dark words) | plain (white words, soft outline) | caps (big white CAPS) | none: the claim;
             cardY (its middle), cardPx, cardEnd ("claim": until the claim has been said, at least 2.8 s from the start,
             or a number of seconds at most), key (one said word of the claim in CAPS)
     tag:    chip (the fixed tag "Unpopular opinion" small, top right, all through) | head (the same tag in red over the
             claim box while it shows) | null
     ask:    box (the said ask held in a box to the end) | thumbs (the same, with a thumbs up and down beside it) | null
     broll:  reasons (a clip added after the video over each reason, 3.5 s) | over (the added clips cover the talk from the
             end of the claim to the ask) | null
     flash:  each said hot-take word ("never", "overrated") flashes big for half a second
     cut:    pauses longer than 0.6 s are cut out (jump cuts); zoom: a closer frame all through
     cap, capY, hl: the caption style, its height and whether its coloured key word stays on (null cap = none) */
  const FORMATS = [
    { id: "claim-card", name: "Claim card", ref: "https://www.tiktok.com/@rachelvalentinehair/video/7683947141806542102",
      card: "box", cardY: 1180, cardPx: 52, cardEnd: 4.5, key: true, cap: "subtitle", capY: 0.78, hl: false },
    { id: "corner-tag", name: "Corner tag", ref: "https://www.tiktok.com/@courtneypaige_hairology/video/7377467726165593376",
      card: "none", tag: "chip", ask: "box", cap: "subtitle", capY: 0.74, hl: false },
    { id: "question-top", name: "Title on top", ref: "https://www.tiktok.com/@samanthasantor/video/7317772742948949290",
      card: "plain", cardY: 300, cardPx: 58, cardEnd: 3.5, cap: null },
    { id: "big-caps", name: "Big captions", ref: "https://www.tiktok.com/@themindfultattooist/video/7595327210798517534",
      card: "caps", cardY: 900, cardPx: 70, cardEnd: "claim", cap: "karaoke", capY: 0.6, hl: true },
    { id: "rant-proof", name: "Rant, then proof", ref: "https://www.tiktok.com/@thetacofiend/video/7631344421933534478",
      card: "plain", cardY: 330, cardPx: 56, cardEnd: 3.5, broll: "reasons", cap: "classic", capY: 0.7, hl: false },
    { id: "over-work", name: "Over your work", ref: "https://www.tiktok.com/@brookibakehouse/video/7212574965290257665",
      card: "none", broll: "over", cap: "subtitle", capY: 0.5, hl: false },
    { id: "agree", name: "Agree or not", ref: "https://www.tiktok.com/@courtneypaige_hairology/video/7377467726165593376",
      card: "box", cardY: 1180, cardPx: 52, cardEnd: 4.5, key: true, ask: "thumbs", cap: "subtitle", capY: 0.78, hl: false },
    { id: "jump-cuts", name: "Jump cuts", ref: "https://www.tiktok.com/@samanthasantor/video/7317772742948949290",
      card: "box", cardY: 300, cardPx: 50, cardEnd: 3.2, cut: true, cap: "minimal", capY: 0.72, hl: false },
    { id: "word-flash", name: "Word flash", ref: "https://www.tiktok.com/@rachelvalentinehair/video/7683947141806542102",
      card: "box", cardY: 1180, cardPx: 50, cardEnd: 3.2, flash: true, cap: "minimal", capY: 0.78, hl: false },
    { id: "close-mic", name: "Close up", ref: "https://www.tiktok.com/@themindfultattooist/video/7595327210798517534",
      card: "caps", cardY: 1240, cardPx: 62, cardEnd: 3.5, zoom: 1.14, cap: "tall", capY: 0.62, hl: true },
    { id: "tag-card", name: "Tag and card", ref: "made",
      card: "box", cardY: 330, cardPx: 50, cardEnd: "claim", tag: "head", ask: "box", cap: "subtitle-light", capY: 0.72, hl: false }
  ];
  const KEYS = ["card", "cardY", "cardPx", "cardEnd", "key", "tag", "ask", "broll", "flash", "cut", "zoom", "cap", "capY", "hl"];

  T.add({
    id: "talk-hot-take", name: "Unpopular opinion", lane: "talk", look: "talk",
    about: "One strong opinion about your trade, said to the camera, then why. Your opinion shows in a box, in your own words, for the first seconds; the rest plays as captions. Clips you add after the video can play over your reasons in some looks.",
    steps: ["Film yourself saying your opinion plainly near the start, then why. End with a question for the comments if you like (\"who else agrees?\")", "Add clips of your work after the video if you want (optional)", "Ethlenos finds your opinion in what you said and puts it in a box. You can change any of it after"],
    needs: [
      { id: "one", say: "A video of you talking to the camera first (clips of your work can come after it)", check: (m) => m.length >= 1 && m[0].type === "video" },
      { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length >= 1 && m[0].type === "video" && m[0].duration >= 10 && m[0].duration <= 200, wait: (m) => m.length >= 1 && !m[0].duration },
      { id: "say", say: "Say your opinion in one sentence near the start (\"getting a fade every week is pointless\"), then your reasons", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length >= 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/t02.mp4?v=w3",
    poster: "next/at/t02.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Unpopular opinion\". A business owner or expert says one strong opinion about their trade to camera, then why. Their opinion shows in a box for the first seconds, in their own words; the rest plays as captions.\n" +
        "RULES: only what is actually said. Every \"say\" and \"title\" is transcript words copied exactly as written (even misheard), in spoken order. Never reword, summarise, soften or add a word, and never add certainty the creator did not say. " +
        "\"claim\": \"say\" is the whole sentence that states the opinion (e.g. \"using a hair mask to slick your hair is pointless\"), 4 to 30 words, usually near the start (not the words \"unpopular opinion\" on their own); " +
        "\"title\" is the shortest unbroken run of that sentence's words that still says the opinion, 3 to 12 words, keeping every \"not\", \"never\" or \"don't\" in it; " +
        "\"key\" is one word of the title to stress (e.g. \"pointless\"), or empty. " +
        "\"reasons\" are where each reason starts, up to " + MAX_REASONS + ", in spoken order, 2 to 8 words each. " +
        "\"ask\" is a said question for the viewers (e.g. \"who else agrees with me\"), or empty. If there is no opinion, or the transcript is song lyrics, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"claim\": {\"say\": \"\", \"title\": \"\", \"key\": \"\"},\n \"reasons\": [{\"say\": \"\"}],\n \"ask\": {\"say\": \"\"}\n}\n" +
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
      const keep = (t, a, b) => !T.keepSaid || !!T.keepSaid(t, Wn.slice(Math.max(0, a), b), null);

      // 1) the claim: where it is said (in the first half), as heard
      const C = A.claim && typeof A.claim === "object" ? A.claim : { say: typeof A.claim === "string" ? A.claim : "" };
      const q = typeof C.say === "string" && C.say.trim() ? place(Wn, C.say, 0, 40) : null;
      if (!q || Wn[q.i].s > Math.max(15, len * 0.5)) throw new Error(NO_CLAIM);
      const claimWs = heardW(Wn, q.i, q.j);
      if (claimWs.length < 3) throw new Error(NO_CLAIM);
      // the words shown: the AI's shorter run when it is an unbroken run of the claim that keeps its "not"s, else the claim
      let shown = claimWs.slice();
      const tl = typeof C.title === "string" ? C.title.trim() : "";
      const r = tl ? runIn(tl, claimWs) : null;
      if (r) {
        // the run, in the words as heard (one transcript word may hold two of the title's: map by tokens)
        const toks = [], owner = [];
        claimWs.forEach((w, k) => norm(w).split(" ").filter(Boolean).forEach((t) => { toks.push(t); owner.push(k); }));
        shown = claimWs.slice(owner[r.a], owner[r.b] + 1);
      }
      let claim = tidy(shown).replace(/[,;:.!]+$/, "");
      if (claim.length > MAX_CLAIM) {
        // a long sentence: up to its first comma or "but" when that still holds every turning word; else no box
        const ws = claim.split(" ");
        let k = -1;
        for (let x = 3; x < ws.length && ws.slice(0, x).join(" ").length <= MAX_CLAIM; x++) if (/[,;:]$/.test(ws[x - 1]) || /^(but|because|so|and)$/i.test(norm(ws[x]))) k = x;
        const head = k > 0 ? ws.slice(0, k).join(" ").replace(/[,;:]+$/, "") : "";
        claim = head && runIn(head, claimWs) ? head : "";
      }
      if (claim && !keep(claim, q.i, q.j + 1)) claim = "";
      claim = cap1(claim);
      // one said word in CAPS: the AI's key, else a hot-take word of the claim
      let keyWord = "";
      if (claim && F.key) {
        const kAI = typeof C.key === "string" ? norm(C.key) : "";
        const ws = claim.split(" ");
        const pick = ws.findIndex((w) => kAI && norm(w) === kAI) >= 0 ? ws.findIndex((w) => norm(w) === kAI) : ws.findIndex((w) => STRONG.has(norm(w)));
        if (pick >= 0 && ws[pick].length > 2) { keyWord = norm(ws[pick]); ws[pick] = ws[pick].toUpperCase(); claim = ws.join(" "); }
      }

      // 2) the reasons (where the added clips go) and the ask
      const reasons = [];
      let from = q.j + 1;
      (Array.isArray(A.reasons) ? A.reasons.slice(0, MAX_REASONS + 4) : []).forEach((x) => {
        const say = x && typeof x === "object" ? x.say : typeof x === "string" ? x : "";
        if (!say || reasons.length >= MAX_REASONS) return;
        const p = place(Wn, say, from, 24);
        if (!p) return;
        if (reasons.length && Wn[p.i].s < reasons[reasons.length - 1].s + 1.5) return;
        reasons.push({ i: p.i, s: Wn[p.i].s });
        from = p.i + 1;
      });
      let ask = null;
      const aSay = A.ask && typeof A.ask === "object" ? A.ask.say : typeof A.ask === "string" ? A.ask : "";
      if (aSay && String(aSay).trim()) {
        const p = place(Wn, aSay, q.j + 1, 24);
        if (p && Wn[p.i].s > Wn[q.j].e && Wn[p.i].s < len - 0.3 && Wn[p.i].s > len * 0.45) {
          const s = cut(tidy(heardW(Wn, p.i, p.j)), 72);
          if (s && keep(s, p.i, p.j + 1)) ask = { i: p.i, s: Wn[p.i].s, e: Wn[p.j].e, text: cap1(s) };
        }
      }

      // 3) the cut (one look): pauses longer than 0.6 s out
      let segs = null;
      if (F.cut && Wn.length) {
        segs = [];
        let a = Math.max(0, Wn[0].s - 0.25), b = Wn[0].e;
        for (let k = 1; k < Wn.length; k++) {
          if (Wn[k].s - b > 0.6) { segs.push({ a: a, b: Math.min(len, b + 0.2) }); a = Math.max(b + 0.2, Wn[k].s - 0.2); }
          b = Math.max(b, Wn[k].e);
        }
        segs.push({ a: a, b: Math.min(len, b + 0.5) });
        segs = segs.filter((g) => g.b - g.a >= 0.3);
        if (segs.length < 2) segs = null;
      }
      let total = len;
      if (segs) { let t = 0; segs.forEach((g) => { g.t = t; t += g.b - g.a; }); total = t; }
      const map = (x) => {
        if (!segs) return clamp(x, 0, len);
        for (const g of segs) { if (x < g.a) return g.t; if (x <= g.b) return g.t + (x - g.a); }
        return total;
      };

      // 4) the texts, on the source timeline, then mapped
      const texts = [], skip = [];
      const put = (o, s, e) => { const a = map(s), b = Math.min(total, map(e)); if (b - a >= 0.4) texts.push(Object.assign(o, { start: +a.toFixed(3), dur: +(b - a - 0.02).toFixed(3) })); return b - a >= 0.4; };
      const hush = (s, e) => { const a = map(s), b = map(e); if (b > a + 0.05) skip.push({ s: +Math.max(0, a - 0.05).toFixed(3), e: +(b + 0.05).toFixed(3) }); };
      const claimS = Wn[q.i].s, claimE = Wn[q.j].e;
      // the claim shows from the start (the hook), until it has been said or for a few seconds
      let cardTo = 0;
      if (F.card && F.card !== "none" && claim) {
        cardTo = F.cardEnd === "claim" ? Math.max(2.8, claimE + 0.4) : Math.max(Math.min(+F.cardEnd || 4, len), Math.min(claimE + 0.4, 9));
        cardTo = Math.min(cardTo, len);
        const boxed = F.card === "box", caps = F.card === "caps";
        const s = caps ? claim.toUpperCase() : claim;
        const R = wrapN(s, F.cardPx || 52, boxed ? 760 : 860, 34, boxed ? 600 : 800, 4);
        const lh = R.px * 1.2, h = R.lines.length * lh;
        const tx = text({ text: R.lines.join("\n"), size: U(R.px), weight: boxed ? 600 : 800, color: boxed ? INK : WHITE, y: (F.cardY || 1180) / FH,
          shadow: !boxed, strokeW: boxed ? 0 : 0.06, shOpacity: 0.6, shBlur: 0.35, animIn: boxed ? "pop" : "fade", animInLen: 0.22, animOut: "fade", animOutLen: 0.2 });
        if (boxed) Object.assign(tx, { boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.22 });
        if (put(tx, 0, cardTo)) {
          // nothing else under it: the captions wait until it has gone
          hush(0, cardTo);
          // the fixed tag over the box, red, only while the box shows
          if (F.tag === "head") {
            const top = (F.cardY || 330) - h / 2 - (boxed ? R.px * 0.3 : 0) - 70;
            put(text({ text: TAG.toUpperCase(), size: U(40), weight: 800, color: WHITE, shadow: false, boxOn: true, boxColor: RED, boxOpacity: 1, boxRadius: 0.2, y: Math.max(130, top) / FH, animIn: "pop", animInLen: 0.2 }), 0, cardTo);
          }
        }
      }
      // the fixed tag, small, top right, all through
      if (F.tag === "chip") {
        const px = 40, w = widthOf(TAG, px, 600) + px * 1.2;
        put(text({ text: TAG, size: U(px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.24, x: (FW - 70 - w / 2) / FW, y: 190 / FH }), 0, len);
      }
      // each said hot-take word, big, for half a second
      if (F.flash) {
        let last = -9, n = 0;
        Wn.forEach((w) => {
          const t = norm(w.w);
          if (n >= 6 || !(STRONG.has(t) || (keyWord && t === keyWord)) || w.s < cardTo + 0.2 || w.s - last < 2.5) return;
          const word = String(w.w).trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}']+$/gu, "").toUpperCase();
          if (!word) return;
          if (put(text({ text: word, size: U(120), weight: 900, strokeW: 0.05, shOpacity: 0.55, y: 0.46, animIn: "pop", animInLen: 0.12 }), w.s, Math.min(len, w.s + 0.6))) { hush(w.s, w.e); last = w.s; n++; }
        });
      }
      // the said ask, held to the end (with a thumbs up and down beside it: no words)
      if (ask && (F.ask === "box" || F.ask === "thumbs")) {
        const R = wrapN(ask.text, 48, 820, 34, 600, 3);
        const y = 1120 + ((R.lines.length - 1) * R.px * 1.2) / 2;
        const tx = text({ text: R.lines.join("\n"), size: U(R.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.24, y: y / FH, animIn: "pop", animInLen: 0.22 });
        if (put(tx, ask.s, len)) {
          hush(ask.s, ask.e);
          if (F.ask === "thumbs") {
            const below = y + (R.lines.length * R.px * 1.2) / 2 + 110;
            put(text({ text: "\uD83D\uDC4D", size: U(96), shadow: false, x: 0.38, y: below / FH, animIn: "pop", animInLen: 0.2 }), ask.s + 0.3, len);
            put(text({ text: "\uD83D\uDC4E", size: U(96), shadow: false, x: 0.62, y: below / FH, animIn: "pop", animInLen: 0.2 }), ask.s + 0.45, len);
          }
        }
      }

      // 5) the added clips over the reasons (muted, full frame), or over the talk from the claim's end to the ask
      const extras = media.filter((m) => !vid || m.id !== vid.id);
      const broll = [];
      const lay = (m, s, e, k) => {
        const a = map(s), b = Math.min(total, map(e));
        if (b - a < 0.8) return;
        const d = m.type === "video" && +m.duration > 0 ? Math.min(b - a, +m.duration) : b - a;
        broll.push(Object.assign({ mediaId: m.id, start: +a.toFixed(3), dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "your clip " + (k + 1) },
          m.type === "video" ? { in: 0 } : {}));
      };
      if (F.broll && extras.length) {
        const endAt = ask ? ask.s - 0.2 : len - 1.5;
        if (F.broll === "reasons") {
          const at = reasons.length ? reasons.map((x) => x.s) : [];
          if (!at.length) for (let t = claimE + 1; t < endAt - 2 && at.length < extras.length; t += 6) at.push(t);
          at.slice(0, extras.length).forEach((s, k) => lay(extras[k], s, Math.min(endAt, s + 3.5, k + 1 < at.length ? at[k + 1] - 0.3 : endAt), k));
        } else {
          // each added clip once (a clip placed twice breaks the fast export and repeats the same shot), the face between them
          const span = endAt - (claimE + 0.5), n = extras.length, gapF = n > 1 ? Math.max(0, (span - n * 5) / (n - 1)) : 0;
          let t = claimE + 0.5;
          extras.slice(0, 24).forEach((m, k) => {
            if (t >= endAt - 1) return;
            const d = Math.min(endAt - t, m.type === "video" && +m.duration > 0 ? Math.min(5, +m.duration) : 4);
            lay(m, t, t + d, k); t += d + Math.min(gapF, 4);
          });
        }
      }

      const out = { texts: texts, sfx: [], summary: "" };
      if (segs && vid) out.clips = segs.map((g) => ({ mediaId: vid.id, in: +g.a.toFixed(3), out: +g.b.toFixed(3) }));
      else out.clip = F.zoom ? { zoom: F.zoom } : {};
      if (broll.length) out.broll = broll;
      out.captions = F.cap ? { style: opt.capStyle || F.cap, y: F.capY || 0.75, highlight: F.hl !== false, skip: skip.slice(0, 40) } : null;
      out.summary = (!claim ? "Your opinion was found but is too long for a box, so it plays as captions" : F.card === "none" ? "Your opinion plays as captions: \"" + claim + "\"" : "Your opinion: \"" + claim + "\"") +
        (ask && F.ask ? ". Your question is held at the end" : "") + (broll.length ? ". " + broll.length + " of your clips over " + (F.broll === "over" ? "your talk" : "your reasons") : F.broll ? ". Add clips of your work after the video to show them over your reasons" : "") +
        (segs ? ". Pauses cut out (" + Math.round(len - total) + " s)" : "") + ".";
      return out;
    }
  });
})();
