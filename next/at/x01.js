/* ═══════════════════════════════════════════════════════════
   next/at/x01.js: Job walk-through (auto template reveal-job)
   Made from the wave-2 template X01 in ethlenos-dev (NO UPLOAD/autotemplate, nw_x01.py on the shared reveal
   engine nw_reveal.py, from real cleaning, pressure washing, detailing and rug videos).

   One video of one job, narrated by the owner: say what the job is in the first breath ("Washing this car,
   starting with the snow foam"), name each step as you start it ("now the hand wash", "then a good rinse"), and
   say "and here it is" or "all done" as you show the result, then hold the shot. Calm by design: your video fills
   the frame and the only things added are
     - the job line, as you said it, in two short lines at the top for the first 3 seconds
     - a small white label lower-left when you name a step (up to 4), made of that step's own words
     - at the reveal: a quick push-in on the video that settles, a quiet whoosh and one big AFTER word
     - plain sentence captions a little below the middle
   No-speech mode (decided 2026-12-16: the biggest references are silent, music plus typed lines): the creator can type
   2 to 5 short lines instead (opt.labels): the job first, then one per step. They show one at a time in the look's own
   text style, evenly from the first frame to the last 3 seconds, which are the reveal (the look's AFTER, push-in or
   whoosh). The words are not used and no captions are added. Lines show as typed (tidied, at most 40 letters, cut at
   a space); the only thing the AI does is say whether the first line names the whole job or is just a step.
   Everything is plain editor texts and the clip's own keyframes, so all of it can be changed by hand after.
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
  const FONT = "Inter";
  const WHITE = "#ffffff", INK = "#141418";
  const PAD = 56, HOOK_Y = 230, STEP_Y = 1440, AFTER_CY = 520;
  // RB-PX 2026-12-19: MAX_HOOK_WORDS 9 -> 12. The prompt asks for 3 to 9 words, but a 10-word job line the AI copies
  // was dropped silently (no job line at all); every hook style wraps 12 words to two lines inside the frame
  const MAX_STEPS = 4, MAX_HOOK_WORDS = 12, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Say each step out loud, then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NO_REVEAL = "The finished result wasn't heard. Say \"and here it is\" or \"all done\" as you show it, then try again.";
  // what owners say as they show the finished job (research: "and it's finished", "it's done", "look at that", "brand new");
  // the reveal words must hold one of these, so a song's words can't pass as a reveal
  const REVEAL_SAYS = ["here it is", "here we go", "there we go", "there you go", "finished", "done", "thats it", "that s it", "the after",
    "afters", "after", "voila", "look at that", "check it out", "final result", "end result", "complete", "brand new", "like new",
    "the result", "and boom", "ready"];

  let ctx = null;
  function widthOf(text, px, weight, font, italic) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (italic ? "italic " : "") + (weight || 800) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
    return ctx.measureText(String(text)).width;
  }
  // one line if it fits, else the split into two lines with the shortest longer line; the size shrinks (to min) until it fits
  function wrap2(text, px, maxW, min, look) {
    const L = look || {}, wd = (t) => widthOf(t, px, L.weight, L.font, L.italic);
    const words = String(text).split(" ");
    for (; px >= min; px -= 2) {
      if (wd(text) <= maxW) return { lines: [text], px: px };
      let best = null;
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k).join(" "), b = words.slice(k).join(" ");
        const m = Math.max(wd(a), wd(b));
        if (m <= maxW && (!best || m < best.m)) best = { m: m, lines: [a, b] };
      }
      if (best) return { lines: best.lines, px: px };
    }
    return { lines: [text], px: min };
  }
  function text(o) {
    return Object.assign({ color: WHITE, font: FONT, weight: 800, strokeColor: "#000000", strokeW: 0.1, shadow: false,
      x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2 }, o);
  }

  /* Can these words carry the template? The shared check (next/at/_speech.js) when the app has it, else the same
     sums here. A job walk-through is talked slowly (the top video: 1.24 words a second), so 1.0 to 1.2 words a
     second is fine here when the words don't repeat like a song. */
  const FILLERS = new Set("ooh oh ohh ooo ah yeah yea baby la na hey woah whoa ayy mmm uh".split(" "));
  function lyricsScore(words) {
    if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words);
    const ws = words.map((w) => String(w.w).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9']/g, "")).filter(Boolean), n = ws.length;
    if (n < 6) return 0;
    const mark = new Array(n).fill(0);
    for (let k = 0; k < n; k++) for (let L = 1; L <= 5; L++) {
      if (k + 2 * L > n || (L === 1 && ws[k].length <= 1)) continue;
      let same = true; for (let j = 0; j < L; j++) if (ws[k + j] !== ws[k + L + j]) { same = false; break; }
      if (same) for (let j = k; j < k + 2 * L; j++) mark[j] = 1;
    }
    const count = {}, grams = [];
    for (let k = 0; k + 3 < n; k++) { const g = ws.slice(k, k + 4).join(" "); grams.push(g); count[g] = (count[g] || 0) + 1; }
    let rep = 0; Object.keys(count).forEach((g) => { if (count[g] > 1) rep += count[g]; });
    return mark.reduce((a, b) => a + b, 0) / n + rep / Math.max(1, grams.length) + (2 * ws.filter((w) => FILLERS.has(w)).length) / n;
  }
  function speechProblem(words, len) {
    const n = words.filter((w) => norm(w.w)).length, wps = n / Math.max(1, len || 1), ly = lyricsScore(words);
    if (n < 6 || wps < MIN_WPS) return SAY_IT;
    if (ly >= 0.5 || (wps < 1.2 && ly >= 0.2)) return MUSIC;
    return "";
  }
  const isReveal = (say) => { const s = " " + norm(say) + " "; return REVEAL_SAYS.some((r) => s.indexOf(" " + r + " ") >= 0); };

  /* typed lines (no-speech mode): one line each, spaces tidied, the first letter up; a line over LINE_LEN letters is
     cut at a space (the run sheet itself already cuts each line at labels.maxLen, mid-word, before it gets here) */
  const MAX_LINES = 5, LINE_LEN = 40, REVEAL_HOLD = 3;
  function tidyLine(s, n) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").replace(/^[\s.,;:-]+|[\s,;:-]+$/g, "");
    if (!s) return "";
    if (s.length > n) { const c = s.slice(0, n + 1), sp = c.lastIndexOf(" "); s = (sp > n * 0.5 ? c.slice(0, sp) : s.slice(0, n)).replace(/[\s,;:-]+$/, ""); }
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const typedLines = (o) => (o && Array.isArray(o.labels) ? o.labels.map((x) => tidyLine(x, LINE_LEN)).filter(Boolean).slice(0, MAX_LINES) : []);

  // the index of the last word of a phrase said from word i (the phrase may be one word of the transcript holding two)
  function endOf(words, i, phrase) {
    const want = norm(phrase);
    let s = "";
    for (let k = i; k < Math.min(words.length, i + 14); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
    return Math.min(words.length - 1, i);
  }
  const heard = (words, i, j) => words.slice(i, j + 1).map((w) => String(w.w).trim()).join(" ").replace(/^[\s,.!?;:]+|[\s,.!?;:]+$/g, "");
  // a step label is fine when every word of it is said in that step (its own words or the 8 after them)
  function labelOk(label, words, i, j) {
    const near = new Set(words.slice(i, Math.min(words.length, j + 9)).map((w) => norm(w.w).replace(/s$/, "")));
    const ws = norm(label).split(" ").filter(Boolean).map((w) => w.replace(/s$/, ""));
    return ws.length > 0 && ws.every((w) => near.has(w));
  }

  /* 0.128.0 formats: more looks of the same walk-through, each copied from one real job video (or made plain).
     FORMATS[0] is the look this template always had. Sizes and places are pixels on the 1080 x 1920 frame.
     hook:   top = the job line in two lines at the top (first look) / plain = a small light title, nothing round it /
             chip = black words on a white chip / ybox = dark italic words in a pale yellow box, lower-left /
             typed = typewriter words in two staggered lines / none; hookY its middle, hookMin its least seconds
     step:   pill = a small white label lower-left (first look) / ybox = the pale yellow box, lower-left / plain = small
             white words with a soft shadow, top-left / none
     after:  big = one big AFTER (first look) / yellow = a big yellow slanted AFTER lower-right / serif = a small yellow
             serif AFTER lower-left (and BEFORE there for the first seconds when before is on) / said = the reveal words
             as heard, in the typed look / none
     zoom:   the push-in at the reveal; whoosh: the quiet whoosh; cap / capY: the caption style and height */
  const YBOX = "#f6d978", SERIF = "DM Serif Display", MONO = "Courier Prime", SLANT = "Montserrat";
  const FORMATS = [
    { id: "classic", name: "Job line on top", ref: "https://www.tiktok.com/@stoneagepc/video/7041668109018615045",
      hook: "top", hookY: HOOK_Y, step: "pill", after: "big", zoom: true, whoosh: true, cap: "classic", capY: 0.615 },
    { id: "captions-only", name: "Captions only", ref: "https://www.tiktok.com/@cleanwithbea/video/7486132431406337303",
      hook: "none", step: "none", after: "none", zoom: false, whoosh: false, cap: "minimal", capY: 0.5 },
    { id: "small-title", name: "Small title", ref: "https://www.tiktok.com/@thegardenbutler/video/7351138541616794912",
      // RA-6 2026-12-14: no captions, as in the reference; they said the title's words again under it at the start
      hook: "plain", hookY: 520, step: "none", after: "none", zoom: false, whoosh: false, cap: "" },
    { id: "middle-line", name: "One middle line", ref: "https://www.tiktok.com/@thejetco/video/7159695070520691969",
      // RA-6 2026-12-14: no captions, as in the reference; they said the line's words again under it at the start
      hook: "plain", hookY: 860, hookMin: 4, step: "none", after: "none", zoom: false, whoosh: false, cap: "" },
    { id: "yellow-steps", name: "Yellow step boxes", ref: "https://www.tiktok.com/@mountainrugcleaning/video/7415927338581380384",
      hook: "none", step: "ybox", after: "yellow", zoom: false, whoosh: false, cap: "classic", capY: 0.3 },
    { id: "yellow-intro", name: "Yellow first box", ref: "https://www.tiktok.com/@mountainrugcleaning/video/7426439282241424672",
      hook: "ybox", hookMin: 4, step: "none", after: "yellow", zoom: false, whoosh: false, cap: "classic", capY: 0.3 },
    { id: "title-chip", name: "Title chip", ref: "https://www.tiktok.com/@abundantlight/video/7272920339229855018",
      // RA-6 2026-12-14: no captions, as in the reference; they said the chip's words again above it at the start
      hook: "chip", hookY: 1270, hookMin: 4, step: "none", after: "none", zoom: false, whoosh: false, cap: "" },
    { id: "typed", name: "Typed lines", ref: "https://www.tiktok.com/@powerwashing.com/video/7112555958596881710",
      // RA-6 2026-12-14: no captions, as in the reference (they repeated the typed lines under them)
      hook: "typed", hookY: 900, step: "none", after: "said", zoom: false, whoosh: false, cap: "" },
    { id: "before-after", name: "Before and after", ref: "https://www.tiktok.com/@detaildave/video/7443110379242147102",
      hook: "none", step: "none", after: "serif", before: true, zoom: false, whoosh: false, cap: "classic", capY: 0.3 },
    { id: "big-captions", name: "Big captions", ref: "https://www.tiktok.com/@powerwashlasvegasllc/video/7433957495745301803",
      hook: "none", step: "none", after: "none", zoom: true, whoosh: false, cap: "classic", capY: 0.56 },
    { id: "step-notes", name: "Step notes", ref: "made",
      hook: "none", step: "plain", after: "none", zoom: false, whoosh: false, cap: "classic", capY: 0.72 },
    /* 0.13x progress looks (AT/examples/progress RESEARCH-B #3/#4, RESEARCH-C C3): the same answer, a different ORDER.
       order: result = 2 s of the finished job first (muted), then the job from the start / before = the job, then its
       first 2 s again at the end under one small "Before" / stripe = 1.6 s of the first clean stripe first (muted),
       then the job. after "end" = one plain AFTER held from the reveal to the end; cap "" = no captions. */
    { id: "result-first", name: "Result first", ref: "https://www.tiktok.com/@monetmcmichael/video/7507758578317413663",
      order: "result", hook: "plain", hookY: 520, hookMin: 4, step: "none", after: "none", zoom: false, whoosh: false, cap: "classic", capY: 0.72 },
    { id: "before-last", name: "Before at the end", ref: "https://www.tiktok.com/@drewpow/video/7371611637725416747",
      order: "before", hook: "plain", hookY: 300, step: "none", after: "none", zoom: false, whoosh: false, cap: "minimal", capY: 0.72 },
    { id: "first-stripe", name: "First stripe first", ref: "https://www.tiktok.com/@mountainrugcleaning/video/7066766613713816837",
      // RA-6 2026-12-14: as in the reference, one plain line at the top that stays up (it said the same words as the captions
      // under it at the same time before), and no captions
      order: "stripe", hook: "plain", hookY: 250, hookMin: 8, step: "none", after: "yellow", zoom: false, whoosh: false, cap: "" },
    { id: "top-down", name: "Calm top-down", ref: "https://www.tiktok.com/@mountainrugcleaning/video/7574826619584482582",
      // RA-6 2026-12-14: the reference's only text is the yellow slanted AFTER lower-right, held on the result
      hook: "none", step: "none", after: "yellow", zoom: false, whoosh: false, cap: "" }
  ];
  // the words of a step where the first clean line usually shows (a wash, rinse or scrape pass), for the stripe opener
  // (first a pass that takes the dirt or foam OFF, else a wash or scrub)
  const PASS_WORDS = [/\b(rinse|rinsing|squeegee|scrape|scraping|blast|jet|spray|spraying|extract|stripe|line|lines|pass|surface|pressure)\b/,
    /\b(wash|washing|scrub|scrubbing|clean|cleaning|steam|wipe)\b/];

  T.add({
    id: "reveal-job", name: "Job walk-through", lane: "change", look: "talk",
    about: "One job from dirty to done, in your own words or your typed lines. The job line shows at the start, each step gets a small label, and the reveal gets a push-in and a big AFTER.",
    steps: ["Film one job on your phone and talk it through (what the job is, each step as you start it), or type those lines", "Ethlenos listens for the job, your steps and your \"here it is\", or places your typed lines in order", "Labels use your own words. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of one job, from the before to the finished result (join your clips first if you filmed several)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Talk it through: say what the job is first, name each step as you start it, and say \"and here it is\" or \"all done\" as you show the result. Hold that last shot for 3 seconds. A silent or music-only video: type the job and your steps instead, and end on the finished result", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    // no-speech mode (2026-12-16): the run sheet offers "type your lines" for a template that carries this
    labels: { say: "Your lines, one per line", what: "lines", placeholder: "Washing this black car\nSnow foam\nHand wash\nRinse",
      note: "This template follows what you say. No talking? Type the job on the first line, then one line per step. They show one at a time, and the last 3 seconds are the reveal, so end on the finished job.",
      min: 2, max: MAX_LINES, maxLen: LINE_LEN },
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/x01.mp4?v=rb1219",
    poster: "next/at/x01.jpg?v=rb1219",
    prompt(words, opt) {
      opt = opt || {};
      const lines = typedLines(opt);
      if (lines.length) {
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template for a creator's video. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Job walk-through\". A cleaner, detailer, pressure washer, landscaper or repairer films one job from the dirty before to the finished result. The video has no usable speech; the creator typed these lines instead, in order: " + JSON.stringify(lines) + "\n" +
          "RULES: never invent, add or rewrite a line. \"job\" is true if the FIRST typed line names the whole job (e.g. \"Washing this black car\", \"Pressure washing this driveway\"), false if it is only a step (e.g. \"Snow foam\", \"Rinse\").\n" +
          "JSON to return:\n{\"job\": true}";
      }
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Job walk-through\". A cleaner, detailer, pressure washer, landscaper or repairer films one job from the dirty before to the finished result and talks it through. The job line shows at the top for the first seconds, each step they name gets a small label, and at the reveal the video pushes in under a big AFTER.\n" +
        "RULES: only what is actually said. Every \"say\" is the transcript word(s) copied exactly as written (even misheard), in spoken order. \"hook\" is the job line from the first sentence, 3 to 9 words (e.g. \"Pressure washing at this house\"); empty if the video doesn't start by saying the job. \"steps\" are up to 4 steps in the order they are named: \"say\" is the words where the step starts (e.g. \"then a good rinse\") and \"label\" is 1 to 3 of those same words, max 16 letters (e.g. \"Rinse\", \"Snow foam\"): never a word that isn't said there. \"reveal\" is the words said as the finished result is shown (e.g. here it is, and it's finished, all done); empty if none. \"stripe\" is the words said as the first clean line or patch shows through the dirt (e.g. look at that line, see the difference), before the reveal; empty if none. \"split\" is true if the first seconds clearly show the job before any work. If the transcript is song lyrics or not someone talking through a job, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"hook\": {\"say\": \"\"},\n \"steps\": [{\"label\": \"\", \"say\": \"\"}],\n \"reveal\": {\"say\": \"\"},\n \"stripe\": {\"say\": \"\"},\n \"split\": true\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      const len = ed.length;
      const lines = typedLines(o);
      if (!lines.length) {
        const sp = speechProblem(words, len);
        if (sp) throw new Error(sp);
        if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      } else if (lines.length < 2) throw new Error("Type at least 2 lines (the job, then a step), then try again.");
      const texts = [], sfx = [];
      // a box hugging its (one or two) lines, pushed against the left edge; y is its middle in pixels
      const leftBox = (lines, px, y, look, extra) => {
        const w = Math.max.apply(null, lines.map((l) => widthOf(l, px, look.weight, look.font, look.italic))) + px * 1.3;
        return text(Object.assign({ text: lines.join("\n"), size: U(px), strokeW: 0, boxOn: true, boxOpacity: 0.96, x: (PAD + w / 2) / FW, y: y / FH,
          animIn: "fade", animInLen: 0.15 }, look, extra));
      };
      const YLOOK = { font: SLANT, weight: 700, italic: true, color: "#1b1b1b", boxColor: YBOX, boxRadius: 0.12 };
      const TYPED = { font: MONO, weight: 700, color: "#ff5a78", strokeColor: "#000000", strokeW: 0.06 };

      // the job line in the look's hook style (`look`), at `at` ({ start, dur }); y is the look's hook height
      const drawHook = (look, line, at, y) => {
        if (look === "top") {
          const W2 = wrap2(line, 64, FW - 2 * PAD - 60, 44), lh = W2.px * 1.18;
          texts.push(text(Object.assign({}, at, { text: W2.lines.join("\n"), size: U(W2.px), strokeW: 0.1,
            x: 0.5, y: (y + 20 + (lh * W2.lines.length) / 2) / FH, animIn: "fade", animInLen: 0.2 })));
        } else if (look === "plain") {
          const W2 = wrap2(line, 50, FW - 2 * PAD - 120, 38, { weight: 700 });
          texts.push(text(Object.assign({}, at, { text: W2.lines.join("\n"), size: U(W2.px), weight: 700, strokeW: 0.07, shadow: true, shOpacity: 0.55, shBlur: 0.35,
            x: 0.5, y: y / FH, animIn: "fade", animInLen: 0.3, animOut: "fade", animOutLen: 0.3 })));
        } else if (look === "chip") {
          const W2 = wrap2(line, 62, FW - 2 * PAD - 240, 44, { weight: 600 });
          texts.push(text(Object.assign({}, at, { text: W2.lines.join("\n"), size: U(W2.px), weight: 600, color: INK, strokeW: 0, boxOn: true, boxColor: WHITE,
            boxOpacity: 1, boxRadius: 0.25, x: 0.5, y: y / FH, animIn: "fade", animInLen: 0.2 })));
        } else if (look === "ybox") {
          // RB-PX 2026-12-19: 36 -> 46 px, as the rug videos' boxes (their words run about 2.7% of the frame's height)
          const W2 = wrap2(line, 46, 700, 32, YLOOK);
          texts.push(leftBox(W2.lines, W2.px, 1420, YLOOK, at));
        } else if (look === "typed") {
          // two typed lines, the first to the left and the second to the right, as a shout written over the job
          const W2 = wrap2(line, 58, 700, 40, TYPED);
          W2.lines.forEach((ln, k) => {
            const w = widthOf(ln, W2.px, 700, MONO), x = k ? FW - PAD - 40 - w / 2 : PAD + 40 + w / 2;
            texts.push(text(Object.assign({}, at, TYPED, { text: ln, size: U(W2.px), x: (W2.lines.length > 1 ? x : FW / 2) / FW, y: (y + k * W2.px * 1.3) / FH,
              animIn: "fade", animInLen: 0.1 })));
          });
        }
      };
      // a step label in the look's step style (`look`), at `at`
      const drawStep = (look, label, at) => {
        if (look === "pill") {
          const px = 36, w = widthOf(label, px) + px * 1.3;
          texts.push(text(Object.assign({}, at, { text: label, size: U(px), color: INK, strokeW: 0, boxOn: true, boxColor: WHITE,
            boxOpacity: 0.96, boxRadius: 0.5, x: (PAD + w / 2) / FW, y: (STEP_Y + 32) / FH, animIn: "fade", animInLen: 0.15 })));
        } else if (look === "ybox") { const W2 = wrap2(label, 46, 700, 32, YLOOK); texts.push(leftBox(W2.lines, W2.px, 1420, YLOOK, at)); }
        else if (look === "plain") {
          const px = 40, w = widthOf(label, px, 700);
          texts.push(text(Object.assign({}, at, { text: label, size: U(px), weight: 700, strokeW: 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35,
            x: (PAD + w / 2) / FW, y: 250 / FH, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 })));
        }
      };

      let hookText = "", hookN = 0, kept = [], tr = 0, ri = -1, rj = -1, hookSaid = null;
      const firstAt = (t) => { let i = 0; while (i < words.length && words[i].s < t) i++; return i; };
      if (lines.length) {
        /* no-speech mode: the typed lines one at a time, evenly from the first frame to the last 3 seconds (the reveal).
           The job line (the first line, unless the AI says it is only a step) takes the look's hook style and the steps
           its step style; a look with only one of the two shows every line in it, a look with neither (captions only,
           calm top-down) shows them as one plain line where its captions would be. */
        tr = clamp(len - REVEAL_HOLD, len * 0.5, Math.max(1, len - 1));
        const job = !(A && typeof A === "object" && A.job === false);
        const hs = F.hook !== "none" ? F.hook : "", ss = F.step !== "none" ? F.step : "";
        const slot = (tr - 0.3) / lines.length;
        lines.forEach((line, k) => {
          const at = { start: k * slot, dur: Math.max(0.8, Math.min(slot - 0.25, 5)) };
          const asJob = k === 0 && job;
          if (asJob) hookText = line; else kept.push({ label: line, t: at.start });
          if (!hs && !ss) drawHook("plain", line, at, F.cap ? (F.capY || 0.5) * FH : 520);
          else if (hs && (asJob || !ss)) drawHook(hs, line, at, F.hookY);
          else drawStep(ss || "plain", line, at);
          if (k === 0) hookN = texts.length;
        });
      } else {
        // 1) the job line, as said, in the first 4 seconds (texts[0 .. hookN) are its lines)
        const hk = String((A.hook && A.hook.say) || "").trim();
        const hi = hk && norm(hk).split(" ").length <= MAX_HOOK_WORDS ? findSaid(words, hk, 0) : -1;
        if (hi >= 0 && words[hi].s < 4) {
          const hj = endOf(words, hi, hk);
          hookText = heard(words, hi, hj);
          const from = words[hi].s, to = Math.max(words[hj].e + 1.0, from + (F.hookMin || 3.0));
          if (hookText) { drawHook(F.hook, hookText, { start: from, dur: to - from }, F.hookY); if (texts.length) hookSaid = { s: from, e: words[hj].e + 0.05 }; }
        }

        hookN = texts.length;

        // 2) the steps, in spoken order; each label made of that step's own words
        const steps = [];
        let from = 0;
        (Array.isArray(A.steps) ? A.steps : []).slice(0, MAX_STEPS + 2).forEach((st) => {
          if (steps.length >= MAX_STEPS || !st) return;
          const say = String(st.say || "").trim(), lab = String(st.label || "").replace(/\s+/g, " ").trim();
          const i = say ? findSaid(words, say, from) : -1;
          if (i < 0) return;
          from = i + 1;
          if (!lab || lab.length > 16 || !labelOk(lab, words, i, endOf(words, i, say))) return;
          steps.push({ label: lab.charAt(0).toUpperCase() + lab.slice(1), t: words[i].s });
        });

        // 3) the reveal: just after the reveal words, after the last step (else anywhere in the last three quarters)
        const rv = String((A.reveal && A.reveal.say) || "").trim();
        if (!rv || !isReveal(rv)) throw new Error(NO_REVEAL);
        ri = findSaid(words, rv, firstAt(Math.max(0.25 * len, steps.length ? steps[steps.length - 1].t + 0.5 : 0)));
        if (ri < 0 && steps.length) ri = findSaid(words, rv, firstAt(steps[steps.length - 1].t + 0.5));
        if (ri < 0) throw new Error(NO_REVEAL);
        rj = endOf(words, ri, rv);
        tr = clamp(words[rj].e + 0.2, 1, Math.max(1, len - 1));

        // 4) the step labels, from when each is said until the next (5 seconds at most)
        kept = steps.filter((s) => s.t < tr - 1);
        kept.forEach((s, k) => {
          const end = Math.min(k + 1 < kept.length ? kept[k + 1].t - 0.2 : tr, s.t + 5);
          drawStep(F.step, s.label, { start: s.t, dur: Math.max(0.5, end - s.t) });
        });
      }
      // 5) the reveal
      const aDur = Math.min(2.5, len - tr);
      if (F.after === "end") texts.push(text({ text: "AFTER", start: tr, dur: Math.max(0.5, len - tr), size: U(120), weight: 800, strokeW: 0.06,
        shadow: true, shOpacity: 0.45, shBlur: 0.3, x: 0.5, y: AFTER_CY / FH, animIn: "fade", animInLen: 0.4 }));
      else if (F.after === "big") texts.push(text({ text: "AFTER", start: tr, dur: aDur, size: U(150), weight: 900, strokeW: 0.08,
        x: 0.5, y: AFTER_CY / FH, animIn: "pop", animInLen: 0.2 }));
      else if (F.after === "yellow") {
        // held on the finished job, as the rug videos do
        const px = 110, w = widthOf("AFTER", px, 900, SLANT, true);
        texts.push(text({ text: "AFTER", start: tr, dur: Math.max(0.5, len - tr), size: U(px), font: SLANT, weight: 900, italic: true, color: "#ffd21f",
          strokeColor: "#1b1b1b", strokeW: 0.05, x: (FW - PAD - w / 2) / FW, y: 1450 / FH, animIn: "fade", animInLen: 0.2 }));
      } else if (F.after === "serif" || F.before) {
        const tag = (word, start, dur) => {
          const px = 64, w = widthOf(word, px, 400, SERIF);
          texts.push(text({ text: word, start: start, dur: dur, size: U(px), font: SERIF, weight: 400, color: "#ffd84a", strokeColor: "#000000", strokeW: 0.05,
            shadow: true, shOpacity: 0.5, shBlur: 0.3, x: (PAD + w / 2) / FW, y: 1440 / FH, animIn: "fade", animInLen: 0.15 }));
        };
        if (F.before) tag("BEFORE", 0, Math.min(3, Math.max(0.8, tr - 0.5)));
        if (F.after === "serif") tag("AFTER", tr, Math.max(0.5, len - tr));
      } else if (F.after === "said") {
        const said = ri >= 0 ? heard(words, ri, rj) : "";   // typed lines: no reveal words, so nothing here
        if (said) {
          const W2 = wrap2(said, 56, 820, 36, TYPED);
          texts.push(text(Object.assign({}, TYPED, { text: W2.lines.join("\n"), start: tr - 0.2, dur: Math.min(2.5, len - tr + 0.2), size: U(W2.px), x: 0.5, y: F.hookY / FH,
            animIn: "fade", animInLen: 0.1 })));
        }
      }
      if (F.whoosh && ed.hasSound("whoosh")) sfx.push({ name: "whoosh", start: Math.max(0, tr - 0.12), gain: 0.3, why: "the reveal" });
      const zoom = [[0, 1, "linear"], [tr, 1, "out"], [Math.min(len, tr + 0.3), 1.08, "linear"], [Math.min(len, tr + 2.8), 1.04, "linear"]];
      const main = F.zoom ? { zoom: 1, kf: { zoom: zoom } } : {};

      /* 6) the order (progress looks). Everything above is placed on the recording's own time; an opener moves it all
         later by its length. The opener is muted, so its words are neither heard twice nor captioned. */
      const vid = (ed.media || []).find((x) => x && x.type === "video");
      let clips = null, lead = 0, how = "";
      if (vid && (F.order === "result" || F.order === "stripe")) {
        let s0 = -1, d = 0;
        if (F.order === "result") { d = Math.min(2, len - tr); s0 = tr; how = "the result first"; }
        else {
          // the first clean stripe: where it is said (the optional "stripe" answer), else a short way into the first
          // wash, rinse or scrape step (else the first step, else 40% of the way to the reveal)
          d = 1.6;
          const ss = lines.length ? "" : String((A.stripe && A.stripe.say) || "").trim(), lo = hookText ? 2 : 0.5, hi = tr - 0.5 - d;
          const si = ss ? findSaid(words, ss, firstAt(lo)) : -1;
          if (si >= 0 && words[si].s <= hi) { s0 = Math.max(lo, words[si].s - 0.2); how = "the first stripe first (where you said \"" + heard(words, si, endOf(words, si, ss)) + "\")"; }
          else {
            const st = kept.find((s) => PASS_WORDS[0].test(norm(s.label))) || kept.find((s) => PASS_WORDS[1].test(norm(s.label))) || kept[0];
            s0 = st ? st.t + 1.2 : lo + 0.4 * (tr - lo);
            if (s0 > hi) s0 = lo + 0.4 * (tr - lo);
            how = "the first stripe first (" + (st ? "a moment into \"" + st.label + "\"" : "partway into the job") + ")";
          }
          if (s0 > hi || s0 < 0) s0 = -1;
        }
        if (s0 >= 0 && d >= 1) {
          lead = d;
          clips = [{ mediaId: vid.id, in: s0, out: s0 + d, muted: true }, Object.assign({ mediaId: vid.id, in: 0, out: len }, main)];
        }
      } else if (vid && F.order === "before") {
        // the job as filmed, then its first seconds again: the payoff is how it used to look
        const d = Math.min(2, len, Math.max(1, tr - 1));
        clips = [Object.assign({ mediaId: vid.id, in: 0, out: len }, main), { mediaId: vid.id, in: 0, out: d, muted: true }];
        const px = 64;
        texts.push(text({ text: "Before", start: len, dur: d, size: U(px), weight: 700, strokeW: 0.06, shadow: true, shOpacity: 0.55, shBlur: 0.35,
          x: 0.5, y: 1250 / FH, animIn: "fade", animInLen: 0.15 }));
        how = "the before at the end";
      }
      if (lead) {
        texts.forEach((t, k) => {
          // the job line shows from the very first frame, over the opener
          if (k < hookN) { t.dur += t.start + lead; t.start = 0; } else t.start += lead;
        });
        sfx.forEach((x) => { x.start += lead; });
      }
      // typed lines: no captions (there is no speech; captions would only show what the speech model made up)
      const capStyle = lines.length ? "" : (o && o.capStyle) || F.cap;
      /* RB-PX 2026-12-19: while the job line shows, the captions leave out the words it already says (they showed the
         same words twice at the start, line on top and caption under it); timeline seconds, so after any opener */
      const skip = hookSaid ? [{ s: hookSaid.s + lead, e: hookSaid.e + lead }] : [];

      return {
        clip: clips ? undefined : main,
        clips: clips || undefined,
        texts: texts,
        sfx: sfx,
        captions: capStyle ? Object.assign({ style: capStyle, y: F.capY }, skip.length ? { skip: skip } : {}) : undefined,
        summary: (lines.length ? "Typed lines, reveal in the last " + (len - tr).toFixed(1) + " s" : "Reveal at " + tr.toFixed(1) + " s") +
          (hookText ? ", job line \"" + hookText + "\"" : "") + (kept.length ? ", steps: " + kept.map((s) => s.label).join(", ") : "") + (how ? ", " + how : "")
      };
    }
  });
})();
