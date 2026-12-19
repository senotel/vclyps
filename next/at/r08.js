/* ═══════════════════════════════════════════════════════════
   next/at/r08.js: Guess the order (auto template rank-guess-order)
   Made from the ranking format R08 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r08.py, seven real videos).

   Calm and plain, like the real price-guessing videos. The creator names four things and the scale ("cheapest to
   priciest"). The first look (0.136.0, "street-sentence") keeps the footage in view: the scale as a plain sentence, then
   each pick's one line as it is revealed. The "board" look (the first look until 0.136.0): each name shows as plain white text the moment it is said. When they say the things are mixed up, a quiet
   dark board shows the four names and a plain 3, 2, 1, Time gives viewers a moment to guess. Then, for each
   "number N": a plain #N, and when the pick is named its one line (#N, name, and the price when it is said). At the end the
   four names glide into the true order, then "How many did you get?". Texts, keyframes and two kinds of plain
   backdrop only, so all of it can be changed by hand afterwards.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const { norm, clamp } = T;
  const findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const PX = 1920 / 420;
  const FONT = "Inter";
  const SLOT_WORD = ["one", "two", "three", "four"];
  const TWIN = [["won"], ["too", "to"], ["tree", "free"], ["for", "fore"]];   // how "number one" to "number four" are often misheard
  const DIGIT = { "1": 0, one: 0, "2": 1, two: 1, "3": 2, three: 2, "4": 3, four: 3 };
  const FULL = 1920 / 1080;   // an overlay's scale is of the frame width and a portrait picture is as tall as that wide: this fills the frame
  const TILE = "#23232b";
  // the 2 x 2 cells (centres, as fractions of the frame): one row of names, then the next
  const CELL_X = [0.259, 0.741], CELL_Y = [0.24, 0.385];
  const cell = (i) => ({ x: CELL_X[i % 2], y: CELL_Y[Math.floor(i / 2)] });
  const NAME_Y = 1180 / 1920, BIG_Y = 1130 / 1920, TOP_Y = 172 / 1920;

  // a size (px) that keeps a line of this many letters inside maxw pixels (Inter Bold is about 0.58 em a letter)
  // (2026-12-17: capitals and digits count wider, about 0.7 em; "CHEAPEST TO MOST EXPENSIVE" ran onto a second line)
  const emOf = (s) => { let e = 0; for (const ch of String(s)) e += /[A-Z0-9$#@MW]/.test(ch) ? 0.7 : ch === " " ? 0.3 : 0.58; return Math.max(0.58, e); };
  const fit = (s, px, maxw) => Math.max(40, Math.min(px, maxw / emOf(s)));
  // a line's width in frame pixels, measured in the template's font (the estimate above when there is no canvas)
  let ruler = null;
  const measure = (s, px) => { try { if (!ruler) ruler = document.createElement("canvas").getContext("2d"); ruler.font = "700 " + px + 'px "Inter", system-ui, sans-serif'; return ruler.measureText(String(s)).width; } catch (e) { return emOf(s) * px; } };
  // cut to n letters, at a word when the cut would split one (2026-12-17: "Champagne and a mu")
  const clean = (s, n) => { const x = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); if (x.length <= n) return x; const c = x.slice(0, n), sp = c.lastIndexOf(" "); let r = (x[n] === " " || sp < 1 ? c : c.slice(0, sp)).trim(); for (let k = 0; k < 3; k++) r = r.replace(/\s+(and|a|an|the|of|or|to|with|for|in|on|&|-)$/i, ""); return r; };   // never ends on a joining word (2026-12-19)

  /* 2026-12-17 ── the numbers heard in the words (from r21.js): a number the AI puts on screen (a price, a score) shows only
     when the creator said it where the AI points. Digits ("$1,000", "10k", "2.5") and words ("twenty five", "a hundred"). ── */
  const ONES_W = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
    fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS_W = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const MULT_W = { hundred: 100, thousand: 1000, grand: 1000, k: 1000, million: 1e6, mil: 1e6, billion: 1e9 };
  const numTok = (w) => String(w || "").toLowerCase().replace(/[“”"!?;:()]/g, "").replace(/\.$/, "").trim();
  function digitVal(t) {
    const m = /^[$£€]?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(k|m|bn|million|thousand|grand)?[$£€%]?$/.exec(t.replace(/,$/, ""));
    if (!m) { const u = /^[$£€#]?(\d+(?:\.\d+)?)(am|pm|st|nd|rd|th|s|x|kg|g|lb|lbs|ml|oz)$/.exec(t.replace(/,$/, "")); return u ? parseFloat(u[1]) : null; }   // "6am", "5th"
    let v = parseFloat(m[1].replace(/,/g, ""));
    if (m[2]) v *= m[2] === "k" || m[2] === "thousand" || m[2] === "grand" ? 1000 : m[2] === "bn" ? 1e9 : 1e6;
    return v;
  }
  // every value the words from i on can mean ("five" / "five hundred"; "$1" ",000")
  function valuesAt(words, i) {
    const out = [], parts = [];
    for (let k = i; k < Math.min(words.length, i + 8); k++) numTok(words[k].w).split(/[-/]/).forEach((p) => p && parts.push(p));
    if (!parts.length) return out;
    while (parts.length > 1 && /^[$£€]?\d/.test(parts[0]) && /^[,.]\d/.test(parts[1])) parts.splice(0, 2, parts[0] + parts[1]);
    const d = digitVal(parts[0]);
    if (d != null) {
      out.push(d);
      let v = d;
      for (let k = 1; k < parts.length && MULT_W[parts[k].replace(/[^a-z]/g, "")]; k++) { v *= MULT_W[parts[k].replace(/[^a-z]/g, "")]; out.push(v); }
      // 2026-12-19: "8 and a half" (8.5) and "9 point 5" (9.5)
      const w1 = (k) => String(parts[k] || "").replace(/[^a-z0-9]/g, "");
      if (out.length === 1 && w1(1) === "and" && w1(2) === "a" && w1(3) === "half") out.push(d + 0.5);
      if (out.length === 1 && w1(1) === "point") { const f = digitVal(parts[2] || "") != null ? digitVal(parts[2]) : ONES_W[w1(2)]; if (f != null && f < 10 && f >= 0) out.push(d + f / 10); }
      return out;
    }
    let total = 0, cur = 0, any = false;
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k].replace(/[^a-z]/g, "");
      if (p === "a" && k === 0 && parts[1] && MULT_W[parts[1].replace(/[^a-z]/g, "")]) { cur = 1; continue; }
      if (p === "and" && any && parts[k + 1] === "a" && parts[k + 2] && parts[k + 2].replace(/[^a-z]/g, "") === "half") { cur += 0.5; k += 2; out.push(total + cur); continue; }   // "four and a half (thousand)"
      if (p === "point" && any && parts[k + 1] && ONES_W[parts[k + 1].replace(/[^a-z]/g, "")] != null && ONES_W[parts[k + 1].replace(/[^a-z]/g, "")] < 10) { out.push(total + cur + ONES_W[parts[k + 1].replace(/[^a-z]/g, "")] / 10); break; }   // "nine point five"
      if (p === "and" && any) continue;
      if (ONES_W[p] != null) cur += ONES_W[p];
      else if (TENS_W[p] != null) cur += TENS_W[p];
      else if (MULT_W[p] && (any || cur)) { if (MULT_W[p] === 100) cur = (cur || 1) * 100; else { total += (cur || 1) * MULT_W[p]; cur = 0; } }
      else break;
      any = true;
      out.push(total + cur);
    }
    return out;
  }
  // the numbers written in a shown value ("$12", "8/10", "$1,500", "2.5k")
  function numsIn(s) {
    const out = [];
    for (const m of String(s || "").matchAll(/\d[\d,]*(?:\.\d+)?(k\b)?/gi)) { const v = parseFloat(m[0].replace(/,/g, "")); if (isFinite(v)) out.push(m[1] ? v * 1000 : v); }
    return out;
  }
  // true when every number in `shown` is said between word a and word b, and so is every other word in it ("12 dollars")
  function numsHeard(words, shown, a, b) {
    const want = numsIn(shown), heard = [], said = new Set();
    for (let i = Math.max(0, a); i < Math.min(b, words.length); i++) { valuesAt(words, i).forEach((v) => heard.push(v)); said.add(norm(words[i].w)); }
    const rest = norm(String(shown || "").replace(/\d[\d,]*(?:\.\d+)?k?/gi, " ")).split(" ").filter((x) => x.length > 1);
    // "3.50" said as "three fifty": the whole part and the cents each said
    const got = (v) => heard.some((h) => Math.abs(h - v) < 1e-6) ||
      (v % 1 > 0 && heard.some((h) => h === Math.floor(v)) && heard.some((h) => Math.abs(h - Math.round((v % 1) * 100)) < 1e-6)) ||
      (v % 1 > 0 && v < 100 && heard.some((h) => h >= 100 && Math.abs(h - Math.round(v * 100)) < 1e-6));   // "one fifty" written "150" for $1.50
    return want.every(got) && rest.every((x) => said.has(x));
  }

  // a soft dark shade over the footage (bottom and a little at the top) so white words read on anything
  function shade() {
    const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920;
    const g = cv.getContext("2d");
    let gr = g.createLinearGradient(0, 700, 0, 1920);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.4, "rgba(0,0,0,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0.42)");
    g.fillStyle = gr; g.fillRect(0, 700, 1080, 1220);
    gr = g.createLinearGradient(0, 0, 0, 760);
    gr.addColorStop(0, "rgba(0,0,0,0.3)"); gr.addColorStop(0.7, "rgba(0,0,0,0.26)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 1080, 760);
    return cv;
  }

  /* the quiet near-black ground. With `names` it carries the small scale pill and the four names as plain tiles,
     in the order they were named (the board the viewers guess from); without, only the ground. */
  function ground(names, low, high) {
    const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920;
    const g = cv.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 0, 1920);
    bg.addColorStop(0, "#09090b"); bg.addColorStop(1, "#16161c");
    g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
    const glow = g.createRadialGradient(540, 1000, 0, 540, 1000, 800);
    glow.addColorStop(0, "rgba(140,90,255,0.14)"); glow.addColorStop(1, "rgba(140,90,255,0)");
    g.fillStyle = glow; g.fillRect(0, 0, 1080, 1920);
    if (!names) return cv;
    const font = (z) => "700 " + z + 'px "Inter", system-ui, sans-serif';
    g.textAlign = "center"; g.textBaseline = "middle";
    // the scale pill (only when the scale was said)
    if (low && high) {
      const tx = low + "  →  " + high; g.font = font(44);
      const w = g.measureText(tx).width + 64;
      g.fillStyle = "rgba(255,255,255,0.92)";
      g.beginPath(); g.roundRect ? g.roundRect(540 - w / 2, 130, w, 84, 42) : g.rect(540 - w / 2, 130, w, 84); g.fill();
      g.fillStyle = "#141418"; g.fillText(tx, 540, 174);
    }
    // the four names
    names.forEach((n, i) => {
      const c = cell(i), x = c.x * 1080 - 250, y = c.y * 1920 - 130;
      g.fillStyle = TILE; g.beginPath(); g.roundRect ? g.roundRect(x, y, 500, 260, 40) : g.rect(x, y, 500, 260); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.09)"; g.lineWidth = 2; g.stroke();
      let z = 56; g.font = font(z); while (z > 30 && g.measureText(n).width > 440) { z -= 2; g.font = font(z); }
      g.fillStyle = "#ffffff"; g.fillText(n, c.x * 1080, c.y * 1920 + 2);
    });
    return cv;
  }

  // plain white words with a thin soft outline, the way the real videos set theirs
  const plain = (text, px, y, start, dur, o) => Object.assign({ text: text, start: start, dur: Math.max(0.3, dur), size: px / PX, color: "#ffffff", x: 0.5, y: y,
    font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0.05, shadow: false, animIn: "fade", animInLen: 0.15 }, o || {});

  /* 0.128.0 formats: the same answer drawn in the look of one real price-guessing video each (FORMATS.md in
     ethlenos-dev examples/rank2/R08-guess-the-order says which).
     0.136.0 (owner's call): formats[0] is "street-sentence" (the 6.1M-view reference): plain lines over the footage. The quiet
     dark board this template started with hid the footage twice, which no reference does; it stays as a later look ("board"). */
  const FORMATS = [
    { id: "street-sentence", name: "One sentence", ref: "https://www.tiktok.com/@eliza.co.uk/video/7336506671407107361", shade: false, cap: "minimal", capY: 0.6,
      hook: { y: [880, 950], px: 58 }, names: null, board: "none", timer: null, num: false,
      line: { y: 820, px: 62, rank: "" }, payoff: "none", ask: null },
    { id: "board", name: "Quiet board", ref: "made", shade: true, cap: "minimal", capY: 0.86,
      hook: { y: [520, 610], px: 70 }, names: { y: 1180, px: 84 }, board: "tiles", timer: { y: 1130, px: 300 }, num: true,
      line: { y: 1180, px: 84, rank: "#N  " }, payoff: "glide", ask: { text: "How many did you get?", px: 76, y: 172 } },
    { id: "white-label", name: "White label", ref: "https://www.tiktok.com/@eliza.co.uk/video/7342268050781080864", shade: false, cap: "minimal", capY: 0.69,
      hook: { y: [1220], px: 46, one: true, box: { color: "#ffffff", ink: "#111111" } }, names: null,
      board: "label", chips: { scale: { y: 330, px: 40, box: { color: "#ffd9e2", ink: "#9c1739" } } }, timer: null, num: false,
      line: { y: 1220, px: 50, rank: "", box: { color: "#ffffff", ink: "#111111" } }, payoff: "none", ask: null },
    { id: "yellow-caps", name: "Yellow caps", ref: "https://www.tiktok.com/@johndyso/video/7426700940587175176", shade: false, cap: "minimal", capY: 0.76,
      hook: { y: [560, 630], px: 62, upper: true, color: "#ffe14d" }, names: null, board: "none", timer: null, num: false,
      line: { y: 1100, px: 56, rank: "#N  " }, payoff: "none", ask: null },
    { id: "name-pill", name: "Name pills", ref: "https://www.tiktok.com/@sambucha/video/7357168813122571566", shade: false, cap: "minimal", capY: 0.62,
      hook: { y: [600, 680], px: 66, color: "#5dff7a" }, names: { y: 880, px: 60, box: { color: "#e8505b", ink: "#ffffff", r: 0.45 } },
      board: "none", timer: null, num: false,
      line: { y: 880, px: 60, rank: "", whole: true, vpx: 58, vdy: -110, vbox: { color: "#2fbf4a", ink: "#ffffff", r: 0.45 }, box: { color: "#e8505b", ink: "#ffffff", r: 0.45 } },
      payoff: "none", ask: null },
    { id: "word-pop", name: "One word at a time", ref: "https://www.tiktok.com/@maxklymenko/video/7333012188996652321", shade: false, cap: "one-word", capY: 0.62,
      hook: null, names: null, board: "chips", chips: { y: 1340, step: 86, px: 44, box: { color: "#e53935", ink: "#ffffff" } }, timer: null, num: false,
      line: { y: 760, px: 70, rank: "#N  ", w: 800 }, payoff: "none", ask: null },
    { id: "price-chips", name: "Green chips", ref: "https://www.tiktok.com/@lorynpowell/video/7187545450642263339", shade: false, cap: "minimal", capY: 0.68,
      hook: { y: [130, 195], px: 54, secs: 3 }, names: null, board: "chips", chips: { y: 900, step: 86, px: 44, box: { color: "#43b85c", ink: "#ffffff" } },
      timer: null, num: false, line: { y: 1060, px: 50, rank: "Answer: ", box: { color: "#e53935", ink: "#ffffff" } }, payoff: "none", ask: null },
    { id: "title-then-tag", name: "Title, then tags", ref: "https://www.tiktok.com/@michael.dicostanzo/video/7406018578761239839", shade: false, cap: "minimal", capY: 0.6,
      hook: { y: [640, 712], px: 66, secs: 3, upper2: true }, names: null, board: "none", timer: null, num: false,
      line: { y: 1320, px: 56, rank: "", whole: true, vpx: 84, vdy: 96, vbox: { color: "#ffffff", ink: "#111111", r: 0.1 } }, payoff: "none", ask: null },
    { id: "big-timer", name: "Big timer", ref: "https://www.tiktok.com/@co_op64/video/7709251837714615582", shade: false, cap: "minimal", capY: 0.74,
      hook: { y: [110, 180], px: 62, upper: true }, names: null, board: "none",
      timer: { y: 900, px: 170, box: { color: "#0b0b0b", ink: "#3dff6e", r: 0.2 }, time: false }, num: true,
      line: { y: 160, px: 60, rank: "#N  ", upper: true }, payoff: "none", ask: null },
    { id: "fill-list", name: "List fills in", ref: "https://www.tiktok.com/@co_op64/video/7710812289842171150", shade: false, cap: "minimal", capY: 0.74,
      hook: { y: [110, 170], px: 52 }, names: null, board: "none", timer: null, num: false,
      line: null, payoff: "fill", list: { y: 260, step: 72, px: 56 }, ask: null },
    { id: "quiet-label", name: "Captions and label", ref: "made", shade: false, cap: "classic", capY: 0.72,
      hook: null, names: null, board: "label", chips: { scale: { y: 300, px: 46 } }, timer: null, num: false,
      line: { y: 1000, px: 56, rank: "#N  " }, payoff: "none", ask: null },
    { id: "quiet-title", name: "Title, then quiet", ref: "made", shade: false, cap: "minimal", capY: 0.72,
      hook: { y: [300, 370], px: 60, secs: 3 }, names: null, board: "none", timer: null, num: false,
      line: { y: 1000, px: 56, rank: "" }, payoff: "none", ask: null }
  ];

  T.add({
    id: "rank-guess-order", formats: FORMATS, name: "Guess the order", lane: "rank", look: "rank",
    about: "Four things, and viewers guess the order. You name them and count three, two, one, then each pick is revealed one plain line at a time over your video, with its price when you say it.",
    steps: ["You name four things, say the scale (cheapest to priciest), count three, two, one, then reveal number one to number four", "Ethlenos listens for each name, the countdown and each \"number N\"", "The reveals show up as you say them. You can change any of it after"],
    needs: [
      { id: "one", say: "One video: you talking, or a voiceover over your footage", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 120, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say out loud: the scale (\"cheapest to priciest\"), the four things, \"three, two, one\", then \"number one\" to \"number four\" with each name and, if you like, its price", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 5,
    preview: "next/at/r08.mp4?v=0.136.0",
    poster: "next/at/r08.jpg?v=0.136.0",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Guess the order\". The creator's video fills the screen. They say the scale (\"cheapest to priciest\", \"weakest to strongest\"), name 4 things, tell viewers to guess the order, count down \"three, two, one\" (then \"time\"), and then reveal the true order: \"number one\" is the LOW end of the scale, \"number four\" the high end, each with the name and often a price or score. They end by asking how many you got right. On screen: each name as plain text when it is said, a quiet board of the four names with a 3, 2, 1 and Time, then for each \"number N\" a plain line with its rank, name and price, and the true order at the end.\n" +
        "RULES: exactly 4 things. List \"items\" in the TRUE order, number one first (the reveal order), NOT the order they were first named. The transcript may be misheard: every \"say\" field is the transcript word(s) copied exactly as written there, even if wrong. Never invent a thing the creator did not say.\n" +
        "JSON to return:\n{\n \"hook\": {\"say\": \"the transcript word(s) where the opening question starts\"},\n" +
        " \"criterion\": {\"low\": \"the low end in one word, as said, e.g. cheapest\", \"high\": \"the high end in one word, e.g. priciest\"},\n" +
        " \"lineup\": \"the transcript word(s) where the creator starts naming the 4 things before the countdown (the first thing named)\",\n" +
        " \"items\": [{\"name\": \"as it should read on screen, 1 to 2 words, max 16 letters\", \"say\": \"the transcript word(s) where it is named in the lineup, before the countdown\", \"pick\": \"the transcript word(s) where it is named again in the reveal, after its \\\"number N\\\"\", \"value\": \"its price or score as it should read, e.g. $12, or empty if the creator gives none\", \"valueSay\": \"the transcript word(s) where the value is said in the reveal, or empty\"}],  // 4, true order, number one first\n" +
        " \"board\": \"the transcript word(s) where the creator says they are mixed up or tells viewers to guess (the board shows there)\",\n" +
        " \"countdown\": {\"after\": \"the transcript word(s) just before the count starts, e.g. you have three seconds\", \"steps\": [\"the transcript word(s) for 3\", \"for 2\", \"for 1\"], \"end\": \"the transcript word(s) for time\"},\n" +
        " \"end\": \"the transcript word(s) where they ask how many you got, or empty\"\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      const NEED = "This template needs four things named, a three, two, one, then \"number one\" to \"number four\" said out loud. Say them clearly and try again.";
      if (!A || !Array.isArray(A.items) || A.items.length < 4) throw new Error("Only " + (A && Array.isArray(A.items) ? A.items.length : 0) + " of the four things were heard. " + NEED);
      const len = ed.length, n = 4;
      const crit = A.criterion || {};
      /* 0.136.0: the scale shows only when both ends are said (it fell back to "cheapest" / "priciest", words nobody said) */
      let low = clean(crit.low || "", 14).toLowerCase(), high = clean(crit.high || "", 14).toLowerCase();
      if (!low || !high || findSaid(words, low, 0) < 0 || findSaid(words, high, 0) < 0) low = high = "";
      // the high end as said: "cheapest to most expensive" reads "most expensive", not the AI's one word (2026-12-17)
      if (low) {
        const li = findSaid(words, low, 0), hi = li >= 0 ? findSaid(words, high, li + 1) : -1;
        if (hi > li + 2 && hi <= li + 4 && norm(words[li + 1].w) === "to") high = clean(words.slice(li + 2, hi + 1).map((w) => norm(w.w)).join(" "), 20);
      }

      // 1) the opening, and where each thing is named in the lineup (before the countdown)
      const hi = A.hook && A.hook.say ? findSaid(words, A.hook.say, 0) : -1;
      const hookFrom = Math.max(0, hi >= 0 ? words[hi].s : words[0].s);
      const li = A.lineup ? findSaid(words, A.lineup, 0) : -1;
      const lineFrom = Math.max(0, li);
      // the countdown: the three numbers and "time"; if they were misheard past matching, one second apart after the line before them
      const cd = A.countdown || {};
      const steps = [];
      let at = lineFrom;
      (Array.isArray(cd.steps) ? cd.steps : []).slice(0, 3).forEach((s) => {
        const i = findSaid(words, s, at); if (i < 0) return;
        steps.push(words[i].s); at = i + 1;
      });
      if (steps.length < 3) {
        const ai = cd.after ? findSaid(words, cd.after, lineFrom) : -1;
        if (ai < 0) throw new Error("The countdown wasn't heard. " + NEED);
        const a = words[Math.min(words.length - 1, ai + norm(cd.after).split(" ").length - 1)];
        steps.length = 0; for (let k = 0; k < 3; k++) steps.push(a.e + 0.45 + k);
        // 2026-12-17: the count was not heard, so it is placed; it must end before "number one" is said (a fast creator
        // says it within a second or two): then the three beats share the time up to there
        let n1 = findSaid(words, "number one", ai + 1);
        if (n1 < 0) n1 = findSaid(words, "number 1", ai + 1);
        if (n1 < 0) TWIN[0].some((h) => { n1 = findSaid(words, "number " + h, ai + 1); return n1 >= 0; });
        if (n1 >= 0 && words[n1].s - 0.35 < steps[2] + 0.3 && words[n1].s - a.e > 1.2) {
          const room = words[n1].s - 0.35 - (a.e + 0.15);
          for (let k = 0; k < 3; k++) steps[k] = a.e + 0.15 + (room * k) / 3;
        }
      }
      const ti = cd.end ? findSaid(words, cd.end, at) : -1;
      let tEnd = ti >= 0 && words[ti].s > steps[2] ? words[ti].s : steps[2] + 1;

      const BAG = T.saidBag(words);
      const saidAt = (i, say) => words.slice(i, i + Math.max(1, norm(say).split(" ").length)).map((w) => String(w.w)).join(" ").replace(/[.,!?;:]+(?=\s|$)/g, "").trim();
      const picks = [];
      let nameFrom = lineFrom;
      const seen = [];
      for (let k = 0; k < n; k++) {
        const it = A.items[k] || {};
        const name = clean(it.name || it.say, 18);
        const say = it.say || name;
        if (!name) throw new Error("A name was missing for number " + (k + 1) + ". " + NEED);
        // named in the lineup: the first time it is said after the opening and before the count
        let i = findSaid(words, say, lineFrom);
        if (i < 0 || words[i].s >= steps[0]) i = findSaid(words, name, lineFrom);
        if (i < 0 || words[i].s >= steps[0]) throw new Error("\"" + name + "\" wasn't heard before the countdown. " + NEED);
        // 2026-12-19: a name the AI worded shows only when every word of it was said; else the words said where it is named
        let shown = T.keepSaid(name, words, null, BAG);
        if (!shown) shown = clean(saidAt(i, norm(say) && findSaid(words, say, lineFrom) === i ? say : name), 18);
        picks.push({ name: shown, value: clean(it.value, 9), appear: words[i].s, say: say, pick: it.pick, valueSay: it.valueSay, k: k });
        seen.push(i);
      }
      if (new Set(picks.map((p) => p.appear.toFixed(2))).size < n) throw new Error("Two of the things were heard at the same moment. " + NEED);

      // 2) the reveals: "number N" said after the countdown, then the name, then the value
      // 2026-12-17: with no "time" heard, "number one" may follow the count at once (a misheard count, "Hey, what's up?"):
      // the reveals are looked for right after the last count word, and "Time" then ends where "number one" starts
      let prev = words.findIndex((w) => w.s >= (ti >= 0 && words[ti].s > steps[2] ? tEnd : steps[2] + 0.05));
      if (prev < 0) throw new Error("Nothing was said after the countdown. " + NEED);
      picks.forEach((p, k) => {
        let m = findSaid(words, "number " + SLOT_WORD[k], prev);
        if (m < 0) m = findSaid(words, "number " + (k + 1), prev);
        if (m < 0) TWIN[k].some((h) => { m = findSaid(words, "number " + h, prev); return m >= 0; });
        if (m < 0) throw new Error("\"number " + SLOT_WORD[k] + "\" wasn't heard after the countdown. " + NEED);
        p.num = words[m].s;
        if (k === 0 && p.num < tEnd) tEnd = Math.max(steps[2] + 0.3, p.num - 0.05);
        const afterNum = m + 2;
        let ni = findSaid(words, p.pick || p.say, afterNum);
        if (ni < 0) ni = findSaid(words, p.name, afterNum);
        const nameEnd = ni >= 0 ? words[ni].s : p.num + 0.8;
        p.cut = Math.max(nameEnd, p.num + 0.45);
        let vt = -1;
        if (p.value) {
          let vi = p.valueSay ? findSaid(words, p.valueSay, ni >= 0 ? ni + 1 : afterNum) : -1;
          if (vi < 0) vi = findSaid(words, p.value.replace(/[^0-9a-z]/gi, ""), ni >= 0 ? ni + 1 : afterNum);
          // 2026-12-17: the value shows only when its number is said right there (the AI's "$12" is checked against the words)
          const vn = vi >= 0 ? Math.max(1, norm(p.valueSay || p.value).split(" ").length) : 0;
          if (vi >= 0 && !numsHeard(words, p.value, vi, vi + vn + 2)) vi = -1;
          if (vi >= 0 && words[vi].s - p.cut < 6) { vt = Math.max(words[vi].s, p.cut + 0.15); prev = vi + 1; }
        }
        if (vt < 0) p.value = "";
        p.valueAt = vt > 0 ? Math.max(vt, p.cut + 0.3) : vt;
        if (vt < 0) prev = Math.max(m + 2, ni >= 0 ? ni + 1 : m + 2);
      });
      for (let k = 1; k < n; k++) if (picks[k].num <= picks[k - 1].cut) throw new Error("The numbers were said too close together to tell apart. " + NEED);
      const last = picks[n - 1];
      const rankedAt = clamp((last.valueAt > 0 ? last.valueAt : last.cut) + 0.9, last.cut + 0.8, Math.max(last.cut + 0.8, len - 0.3));
      picks.forEach((p, k) => { p.until = k + 1 < n ? picks[k + 1].num : rankedAt; });
      const ei = A.end ? findSaid(words, A.end, 0) : -1;
      // 2026-12-14: the closing question shows only when the creator asks it (it was added even when never said)
      const endAt = ei >= 0 && words[ei].s > rankedAt - 0.2 ? Math.max(words[ei].s, rankedAt + 0.8) : -1;

      // 3) the board appears when they say the things are mixed up (else a second after the last name)
      const lastNamed = Math.max.apply(null, picks.map((p) => p.appear));
      const bi = A.board ? findSaid(words, A.board, 0) : -1;
      let gridAt = bi >= 0 && words[bi].s > lastNamed ? words[bi].s : lastNamed + 1;
      gridAt = Math.min(Math.max(gridAt, lastNamed + 0.5), steps[0] - 0.2);
      const shuffled = picks.slice().sort((a, b) => a.appear - b.appear);   // the order named = the board's cells
      shuffled.forEach((p, i) => { p.cellIdx = i; });

      // fonts first, so the drawn names use the app's own
      try { if (document.fonts && document.fonts.load) await document.fonts.load('700 56px "Inter"'); } catch (e) { /* the fallback font is fine */ }

      const texts = [], overlays = [], sfx = [];
      if (F.shade) overlays.push({ canvas: shade(), start: 0, dur: len, x: 0.5, y: 0.5, scale: FULL, name: "soft shade" });
      // a format's line look: plain outlined white words, or words in a flat box ({ color, ink })
      const look = (bx, col) => bx ? { color: bx.ink, strokeW: 0, boxOn: true, boxColor: bx.color, boxOpacity: 1, boxRadius: bx.r == null ? 0.3 : bx.r } : col ? { color: col } : {};
      const Low = low.charAt(0).toUpperCase() + low.slice(1), High = high.charAt(0).toUpperCase() + high.slice(1);

      // the opening: the question until the first name (or for a few seconds only)
      const first = shuffled[0].appear;
      const H = F.hook;
      if (H) {
        const hd = H.secs ? Math.min(H.secs, len - hookFrom - 0.5) : Math.min(first, gridAt) - hookFrom;
        // 2026-12-14: "Guess the order" shows only when the creator says it; otherwise the hook is their own scale words alone
        const saidGuess = findSaid(words, "guess the order", 0) >= 0;
        const scale = low ? low + " to " + high : "", Scale = scale.charAt(0).toUpperCase() + scale.slice(1);
        const lines = (H.one ? [H.text || (saidGuess ? "Guess the order" + (scale ? ": " + scale : "") : Scale)] : H.text ? [H.text, H.text2 || scale] : saidGuess ? ["Guess the order", scale] : [Scale]).filter(Boolean);
        const tx = (t, i) => H.upper || (H.upper2 && i === 1) ? t.toUpperCase() : t;
        if (hd >= 0.8) lines.forEach((t, i) => texts.push(plain(tx(t, i), fit(tx(t, i), H.px, 940), H.y[i] / 1920, hookFrom, hd,
          Object.assign({ animOut: "fade", animOutLen: 0.2 }, look(H.box, H.color), H.w ? { weight: H.w } : {}))));
      }
      // naming: each name as plain text from the moment it is said until the next name
      shuffled.forEach((p, i) => {
        const end = i + 1 < n ? shuffled[i + 1].appear : gridAt;
        if (F.names) texts.push(plain(p.name, fit(p.name, F.names.px, 940), F.names.y / 1920, p.appear, end - p.appear, look(F.names.box)));
        sfx.push({ name: "pop", start: p.appear, gain: F.names ? 0.6 : 0.3, why: p.name + " is named" });
      });

      // the board: the first stretch from "mixed up" to the first reveal, then each time "number N" is said until its pick
      const names = shuffled.map((p) => p.name);
      const spans = [{ s: gridAt, e: picks[0].cut }];
      for (let k = 1; k < n; k++) spans.push({ s: picks[k].num, e: picks[k].cut });
      if (F.board === "tiles") {
        const board = ground(names, Low, High);
        spans.forEach((sp, i) => overlays.push({ canvas: board, start: sp.s, dur: Math.max(0.1, sp.e - sp.s), x: 0.5, y: 0.5, scale: FULL, name: "board " + (i + 1) }));
        sfx.push({ name: "swoosh2", start: gridAt, gain: 0.5, why: "the board of four shows" });
      } else if (F.board === "chips" || F.board === "row") {
        // the four names as small chips over the footage (two by two, or one column), with the scale above them
        const C = F.chips, z = Math.min.apply(null, names.map((nm) => fit(nm, C.px, F.board === "row" ? 700 : 420)));
        spans.forEach((sp) => {
          const d = Math.max(0.1, sp.e - sp.s);
          if (C.scale && low) texts.push(plain(Low + "  →  " + High, C.scale.px, C.scale.y / 1920, sp.s, d, Object.assign({ animIn: null }, look(C.scale.box))));
          names.forEach((nm, i) => {
            const at = F.board === "row" ? { x: 0.5, y: (C.y + i * C.step) / 1920 } : { x: [0.29, 0.71][i % 2], y: (C.y + Math.floor(i / 2) * C.step) / 1920 };
            texts.push(plain(nm, z, at.y, sp.s, d, Object.assign({ x: at.x, animIn: sp.s === gridAt ? "fade" : null }, look(C.box))));
          });
        });
      } else if (F.board === "label") {
        // only the scale, as one small label while they guess
        const C = F.chips;
        if (low) spans.forEach((sp) => texts.push(plain(Low + "  →  " + High, C.scale.px, C.scale.y / 1920, sp.s, Math.max(0.1, sp.e - sp.s), Object.assign({ animIn: null }, look(C.scale.box)))));
      }

      // the countdown: 3, 2, 1, Time, one at a time (each from the moment it is said)
      const TM = F.timer;
      const big = (txt, px, s, e) => texts.push(plain(txt, px, TM.y / 1920, s, e - s, Object.assign({ animIn: "pop", animInLen: 0.15, strokeW: 0.04 }, look(TM.box), TM.w ? { weight: TM.w } : {})));
      steps.forEach((s, i) => { if (TM) big(String(3 - i), TM.px, s, i < 2 ? steps[i + 1] : tEnd); sfx.push({ name: "ding", start: s, gain: TM ? 0.5 : 0.3, why: "the timer shows " + (3 - i) }); });
      // "Time" only when there is room for it before "number one" (2026-12-17: it sat on the "#1" for 0.4 s)
      if (TM && TM.time !== false && picks[0].num - tEnd >= 0.4) big("Time", Math.round(TM.px * 0.733), tEnd, Math.min(tEnd + 0.9, picks[0].num - 0.02));
      sfx.push({ name: "ding", start: tEnd, gain: 0.7, why: "time is up" });

      // each reveal: a plain #N while the board waits, then the pick's one line (the price joins it when said)
      const L = F.line;
      if (F.payoff === "none") picks[n - 1].until = len;   // nothing replaces the last line: it stays to the end
      picks.forEach((p, k) => {
        if (F.num && TM) big("#" + (k + 1), TM.px, p.num, p.cut);
        if (!L) { sfx.push({ name: "whoosh", start: p.cut, gain: 0.3, why: "cut to " + p.name }); return; }
        const head = (L.rank ? L.rank.replace("N", k + 1) : "") + p.name, full = p.valueAt > 0 ? head + (L.sep || "  ") + p.value : head;
        const o = look(L.box, L.color);
        if (L.w) o.weight = L.w;
        if (L.upper) o.upper = true;
        if (p.valueAt > 0 && !L.whole) {
          texts.push(plain(head, fit(full, L.px, 960), L.y / 1920, p.cut, p.valueAt - p.cut, o));
          texts.push(plain(full, fit(full, L.px, 960), L.y / 1920, p.valueAt, p.until - p.valueAt, Object.assign({}, o, { animIn: null, animInLen: 0 })));
        } else if (p.valueAt > 0) {
          // the name alone, then the price on its own line under it once said
          texts.push(plain(head, fit(head, L.px, 960), L.y / 1920, p.cut, p.until - p.cut, o));
          texts.push(plain(p.value, L.vpx, (L.y + L.vdy) / 1920, p.valueAt, p.until - p.valueAt, Object.assign({}, look(L.vbox), { animIn: "pop", animInLen: 0.15 })));
        } else texts.push(plain(head, fit(head, L.px, 960), L.y / 1920, p.cut, p.until - p.cut, o));
        sfx.push({ name: "whoosh", start: p.cut, gain: 0.4, why: "cut to " + p.name });
      });

      const labels = picks.map((p, k) => (k + 1) + "  " + p.name + (p.value ? "  " + p.value : ""));
      if (F.payoff === "glide") {
        // the payoff: the four names glide from the order named into the true order, then each gets its line
        overlays.push({ canvas: ground(null), start: rankedAt, dur: Math.max(0.5, len - rankedAt), x: 0.5, y: 0.5, scale: FULL, name: "true order ground" });
        const tile = { color: "#ffffff", font: FONT, weight: 700, shadow: false, boxOn: true, boxColor: TILE, boxOpacity: 1, boxRadius: 0.35 };
        const lbSize = Math.min.apply(null, labels.map((l) => fit(l, 62, 480)));   // one size for the four lines
        picks.forEach((p, k) => {
          const from = cell(p.cellIdx), to = cell(k);
          const labelAt = Math.max(rankedAt + 0.2, Math.min(rankedAt + 0.8, len - 1.1) + 0.12 * k);   // 2026-12-17: still readable when the video ends right after the last reveal
          const g1 = Math.min(0.75, labelAt - rankedAt - 0.02), g0 = Math.min(0.15, g1 / 3);
          if (labelAt - rankedAt >= 0.45) texts.push(Object.assign({}, tile, { text: p.name, start: rankedAt, dur: labelAt - rankedAt, size: fit(p.name, 56, 440) / PX, x: from.x, y: from.y,
            animIn: "fade", animInLen: 0.1,
            kf: { x: [[0, from.x, "linear"], [g0, from.x, "smooth"], [g1, to.x, "linear"]], y: [[0, from.y, "linear"], [g0, from.y, "smooth"], [g1, to.y, "linear"]] } }));
          const la = labelAt - rankedAt >= 0.45 ? labelAt : rankedAt;   // no room to glide: the true order simply shows
          texts.push(Object.assign({}, tile, { text: labels[k], start: la, dur: Math.max(0.5, len - la), size: lbSize / PX, x: to.x, y: to.y, animIn: "fade", animInLen: 0.1 }));
        });
      } else if (F.payoff === "list") {
        // the payoff: the true order as plain lines over the footage, one after the other
        const P = F.list, z = Math.min.apply(null, labels.map((l) => fit(l, P.px, 900)));
        picks.forEach((p, k) => {
          const at = rankedAt + 0.15 * k;
          texts.push(plain(labels[k], z, (P.y + k * P.step) / 1920, at, Math.max(0.5, len - at), look(P.box)));
        });
      } else if (F.payoff === "fill") {
        // a numbered list in a corner from the board on: each line fills in as its pick is revealed
        const P = F.list, z = Math.min.apply(null, labels.map((l) => fit(l, P.px, 900)));
        picks.forEach((p, k) => {
          const y = (P.y + k * P.step) / 1920;
          // left-aligned, so the numbers stand in one column like the reference (2026-12-17: centred lines made them wander)
          const lx = (s) => Math.min(0.5, (90 + measure(s, z) / 2) / 1080);
          texts.push(plain(String(k + 1), z, y, gridAt, Math.max(0.3, p.cut - gridAt), { opacity: 0.6, strokeW: 0.1, animIn: "fade", x: lx(String(k + 1)) }));
          texts.push(plain(labels[k], z, y, p.cut, Math.max(0.5, len - p.cut), { strokeW: 0.1, animIn: "fade", x: lx(labels[k]) }));
        });
      }
      if (F.payoff !== "none") sfx.push({ name: "success", start: rankedAt, gain: 0.5, why: "the true order lands" });
      const AK = F.ask;
      // 0.136.0: the closing question shows only when the creator asks it
      if (endAt > 0 && AK && findSaid(words, AK.text, 0) >= 0) texts.push(plain(AK.text, fit(AK.text, AK.px, 960), AK.y / 1920, endAt, len - endAt, Object.assign({ animIn: "pop", animInLen: 0.2 }, look(AK.box))));

      return {
        clip: { ty: 0 },
        texts: texts, overlays: overlays,
        sfx: sfx.filter((x) => ed.hasSound(x.name)),
        captions: { style: (o && o.capStyle) || F.cap, y: F.capY },
        summary: "four things, true order: " + picks.map((p) => p.name).join(", ")
      };
    }
  });
})();
