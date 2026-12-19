/* ═══════════════════════════════════════════════════════════
   next/at/r16.js: This or that (auto template rank-this-or-that)
   Made from the ranking format R16 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r16.py, seven real videos).

   Calm and plain, like the real ones. Your video fills the screen the whole time. The first seconds carry one plain
   "THIS OR THAT" label (and the edition under it). Then, for each pair you say ("Coffee or tea?"), two plain white labels sit
   side by side near the top: each one shows on the word where you say its option. When you say your pick, the chosen
   label settles a touch bigger and the other fades to a ghost, with one quiet tick. The next pair replaces them. After the
   last pair one plain line asks viewers to comment theirs. No captions, no score, no table.
   Only the editor's own texts and keyframes, so all of it can be changed by hand afterwards.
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
  const INK = "#141418";
  const LABEL_Y = 0.17, HOOK_Y = 0.158, SUB_Y = 0.223;       // rows, as fractions of the frame height
  const LEFT_X = 0.27, RIGHT_X = 0.73;                        // centres of the two labels
  const FS = 62, FS_SMALL = 50, FS_MIN = 44, MAXW = 380;      // pixels at 1080 wide; no label is ever under 44

  // a text field, cut to n letters at a word (2026-12-17: no "Tell me in the comme"; a true/false from the AI is no text)
  const clean = (s, n) => { if (s == null || typeof s === "boolean" || typeof s === "object") return ""; const x = String(s).replace(/\s+/g, " ").trim(); if (x.length <= n) return x; const c = x.slice(0, n), sp = c.lastIndexOf(" "); let r = (x[n] === " " || sp < 1 ? c : c.slice(0, sp)).trim(); for (let k = 0; k < 3; k++) r = r.replace(/\s+(and|a|an|the|of|or|to|with|for|in|on|&|-)$/i, ""); return r; };   // never ends on a joining word (2026-12-19)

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
  // only the numbers of a text (the option words themselves may be the AI's spelling of a misheard word)
  const numsOnly = (s) => String(s || "").replace(/[^0-9.,$£€\s]/g, " ");
  // the words said from word i, n of them, as a plain label (punctuation cleaned)
  const saidText = (words, i, n) => words.slice(i, i + n).map((w) => String(w.w).replace(/[^\p{L}\p{N}'’$£€%.-]+/gu, "").replace(/^[.'’-]+|[.'’-]+$/g, "")).filter(Boolean).join(" ");

  let ruler = null;
  // the width in pixels (on a 1080 wide frame) of one line of bold text
  function lineW(text, size) {
    if (!ruler) ruler = document.createElement("canvas").getContext("2d");
    ruler.font = "700 " + size + 'px "Inter", system-ui, sans-serif';
    return ruler.measureText(text).width;
  }
  /* a label that fits its half of the screen: one line at full size when it fits, else two balanced lines, else a smaller
     size (never under FS_MIN). Returns { text, size } with the text ready for the editor (lines joined by a newline). */
  function fitLabel(text, size, maxw) {
    let z = size;
    const ws = text.split(" ");
    if (lineW(text, z) <= maxw) return { text: text, size: z };
    if (ws.length > 1) {
      let best = 1, bw = 1e9;
      for (let c = 1; c < ws.length; c++) {
        const w = Math.max(lineW(ws.slice(0, c).join(" "), z), lineW(ws.slice(c).join(" "), z));
        if (w < bw) { bw = w; best = c; }
      }
      if (bw <= maxw) return { text: ws.slice(0, best).join(" ") + "\n" + ws.slice(best).join(" "), size: z };
      const two = ws.slice(0, best).join(" ") + "\n" + ws.slice(best).join(" ");
      while (z > FS_MIN && Math.max(lineW(ws.slice(0, best).join(" "), z), lineW(ws.slice(best).join(" "), z)) > maxw) z -= 2;
      return { text: two, size: z };
    }
    while (z > FS_MIN && lineW(text, z) > maxw) z -= 2;
    return { text: text, size: z };
  }

  // one plain white rounded label with dark text
  const label = (text, px, x, y, start, dur, o) => Object.assign({ text: text, start: start, dur: Math.max(0.3, dur), size: px / PX, color: INK, x: x, y: y,
    font: FONT, weight: 700, upper: true, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.3, shadow: false,
    animIn: "fade", animInLen: 0.15, animOut: "fade", animOutLen: 0.12 }, o || {});

  /* Formats: the same answer drawn the way one real this-or-that video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/rank2/R16-this-or-that/FORMATS.md). formats[0] is the look above, unchanged. What build() reads:
       lab    the pair labels: { px, box (colour or null), boxL/boxR (one colour each side), ink, upper (else "Coffee"),
              stroke (outline when there is no box), q (a "?" after each) }
       row    "row" (side by side at y, xL/xR) | "stack" (one over the other, centred, at yA and yB)
       title  null | { y, px, max (s), sub (the edition under it), box, ink, upper, sy }: the opening label, from the first
              frame until the first pair (or `max` seconds)
       pick   "grow" (the pick grows, the other fades) | "green" (the pick turns green) | "none" (the person shows it)
       or     null | { y }: a small "OR" in a dark circle between stacked options, with the pair's count under it
       count  null | { y, px }: the pair's number over a stacked pair
       cta    the closing line (true/false);  ctaY
       cap, capY  captions (none unless the format or the person names a style) */
  const PILL = { px: FS, box: "#ffffff", ink: INK, upper: true, stroke: 0 };
  const FORMATS = [
    { id: "white-labels", name: "White labels", ref: "https://www.tiktok.com/@brookemonk_/video/6895505660964834566",
      lab: PILL, row: "row", y: LABEL_Y, title: { y: HOOK_Y, px: FS, sub: true, upper: true, box: "#ffffff" }, pick: "grow", cta: true },
    { id: "quiet-pills", name: "Quiet pills", ref: "https://www.tiktok.com/@brookemonk_/video/6895505660964834566",
      lab: { px: 46, box: "#ffffff", ink: INK, upper: false }, row: "row", y: 0.2, xL: 0.3, xR: 0.72 },
    { id: "red-words", name: "Red words", ref: "https://www.tiktok.com/@catherinebertholddd/video/6894064091036519685",
      lab: { px: 64, box: null, ink: "#ff5470", upper: false, stroke: 0.1, strokeColor: "#ffffff" }, row: "row", y: 0.19, xL: 0.24, xR: 0.76 },
    { id: "color-pills", name: "Colour pills", ref: "https://www.tiktok.com/@thuso.mbedu/video/6913780778618932485",
      lab: { px: 48, boxL: "#4cc35b", boxR: "#2f8fe8", ink: "#ffffff", upper: false }, row: "row", y: 0.09, xL: 0.24, xR: 0.78,
      title: { y: 0.1, px: 48, max: 3, sub: true, box: "#ee3b3b", ink: "#ffffff", upper: false, sy: 0.145 } },
    { id: "plain-words", name: "Plain words", ref: "https://www.tiktok.com/@acredius/video/7151440433216769285",
      lab: { px: 58, box: null, ink: "#ffffff", upper: false, stroke: 0.06 }, row: "row", y: 0.18, xL: 0.25, xR: 0.75,
      title: { y: 0.18, px: 58, max: 1.5, ink: "#ffffff", upper: false } },
    { id: "corner-words", name: "Corner words", ref: "https://www.tiktok.com/@jakebsweet/video/7126973913787059461",
      lab: { px: 50, box: null, ink: "#ffffff", upper: true, stroke: 0.14, q: true }, row: "row", y: 0.22, xL: 0.25, xR: 0.75, pick: "green" },
    { id: "stacked", name: "Stacked", ref: "https://www.tiktok.com/@foryour5oul/video/7433338358358707488",
      lab: { px: 76, box: null, ink: "#ffffff", upper: false, stroke: 0.08 }, row: "stack", yA: 0.36, yB: 0.5, count: { y: 0.27, px: 64 },
      title: { y: 0.4, px: 120, max: 3, sub: true, ink: "#ffffff", upper: false, sy: 0.5, stroke: 0.08 }, cta: true, ctaY: 0.42 },
    { id: "top-bottom", name: "Top and bottom", ref: "https://www.tiktok.com/@wouldyoudilemmas/video/7269945549711756575",
      lab: { px: 70, box: null, ink: "#ffffff", upper: false, stroke: 0.1 }, row: "stack", yA: 0.22, yB: 0.62, or: { y: 0.42 } },
    { id: "question-line", name: "One question", ref: "made",
      lab: { px: 60, box: null, ink: "#ffffff", upper: false, stroke: 0.08 }, row: "line", y: 0.14 },
    { id: "captions-only", name: "Captions only", ref: "made",
      lab: null, title: { y: 0.12, px: 52, max: 3, box: "#ffffff", ink: INK, upper: false }, cap: "classic", capY: 0.7 },
    { id: "low-labels", name: "Low labels", ref: "made",
      lab: { px: 54, box: "#ffffff", ink: INK, upper: false }, row: "row", y: 0.74, pick: "grow" }
  ];
  const QUIET = { lab: PILL, row: "row", y: LABEL_Y, yA: 0.36, yB: 0.5, xL: LEFT_X, xR: RIGHT_X, title: null, pick: "none", or: null, count: null, cta: false, ctaY: HOOK_Y, cap: null, capY: 0.7 };
  const sentence = (t) => { const l = String(t).toLowerCase(); return l.charAt(0).toUpperCase() + l.slice(1); };

  T.add({
    id: "rank-this-or-that", name: "This or that", lane: "rank", look: "rank", formats: FORMATS,
    about: "A quick run of either-or pairs over your video. Two plain white labels show as you say each pair, your pick stays and the other fades, then the next pair. One line at the end asks viewers to comment theirs.",
    steps: ["You say “This or that”, then each pair (“Coffee or tea?”) and your pick, and end by asking viewers to comment theirs", "Ethlenos listens for each pair and each pick", "The labels show as you say them. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you, or a voiceover over your footage", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "15 seconds to 90 seconds", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 90, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say out loud: “This or that”, then for each pair “Coffee or tea?” and your pick (“Tea.”). Three to ten pairs work best", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/r16.mp4",
    poster: "next/at/r16.jpg",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"This or that\". The creator's video fills the screen. They open with \"this or that\" (and maybe an edition name such as \"coffee shop edition\"), then for each pair say the two options (\"coffee or tea?\") and then their pick (\"tea\"). Two plain labels, one per option, show on the words where each option is said; the picked one stays and the other fades. At the end they ask viewers to comment theirs (\"which one are you, comment yours\").\n" +
        "JSON to return:\n{\n \"title\": \"the opening label in capitals, max 22 letters, e.g. THIS OR THAT\",\n \"edition\": \"the edition under it in capitals, max 26 letters, e.g. COFFEE SHOP EDITION, or an empty string if none was said\",\n" +
        " \"pairs\": [{\"left\": \"the option said FIRST, 1 to 3 words, capitals, max 16 letters\", \"right\": \"the option said SECOND, same rules\",\n" +
        "   \"leftSay\": \"the transcript word(s) where the first option is said, copied as written (even misheard)\", \"rightSay\": \"the transcript word(s) where the second option is said, copied as written\",\n" +
        "   \"pickSay\": \"the transcript word(s) where the creator says which one they pick, copied as written, or an empty string if you can't tell\", \"choice\": \"L if they picked the first option, R if the second\"}],\n" +
        " \"cta\": {\"say\": \"the transcript word(s) where the closing question to viewers starts (\\\"which one are you\\\"), or an empty string\", \"top\": \"the closing line in capitals, max 24 letters, e.g. WHICH ONE ARE YOU?\", \"bottom\": \"a short second line in capitals, max 20 letters, e.g. COMMENT YOURS\"}\n}\n" +
        "RULES: pairs in the order spoken, at most 10. \"left\" is always the option said first, \"right\" the one said second, whatever the creator's order of preference. Each pair's words come after the words of the pair before it. The opening \"this or that\" and the edition are not a pair, even if an option word is also said in them. If the creator doesn't say which they pick, leave pickSay empty and choice as your best guess from the words. Use only what the creator said; invent nothing.\n" +
        (opt.rules ? "The template's maker set these rules for it (follow them where the transcript allows): " + String(opt.rules).slice(0, 300) + "\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed, o) {
      const F = Object.assign({}, QUIET, (o && o.format) || FORMATS[0]);
      const NEED = "This template needs you to say “this or that”, then each pair like “coffee or tea?” followed by your pick. Say them clearly and try again.";
      if (!A || !Array.isArray(A.pairs) || !A.pairs.length) throw new Error("No pairs were heard. " + NEED);
      const len = ed.length;

      // 1) where each pair is said: the first option, the second, then the pick. One that can't be found is left out.
      let from = 0, lastLeft = -1;
      const BAG = T.saidBag(words);
      const pairs = [];
      A.pairs.slice(0, 10).forEach((p) => {
        if (!p) return;
        let left = clean(p.left, 18).toUpperCase(), right = clean(p.right, 18).toUpperCase();
        if (!left || !right) return;
        let li = findSaid(words, p.leftSay || p.left, from);
        if (li < 0) li = findSaid(words, p.left, from);
        if (li < 0 || words[li].s <= lastLeft) return;
        const ln = norm(p.leftSay || p.left).split(" ").filter(Boolean).length || 1;
        let ri = findSaid(words, p.rightSay || p.right, li + ln);
        if (ri < 0) ri = findSaid(words, p.right, li + ln);
        if (ri < 0) return;
        // the option word may also be said earlier, in the opening ("coffee shop edition"): take the one nearest the second option
        for (let nl = findSaid(words, p.leftSay || p.left, li + 1); nl >= 0 && nl + ln <= ri; nl = findSaid(words, p.leftSay || p.left, nl + 1)) li = nl;
        if (words[ri].s - words[li].s > 8) return;
        if (words[ri].s > len - 0.7) return;                 // said after the footage ends: never shown at a wrong time
        const rn = norm(p.rightSay || p.right).split(" ").filter(Boolean).length || 1;
        // 2026-12-17: a number in an option ("6AM") shows only when it is said right there; else the label is the said words
        if (!numsHeard(words, numsOnly(left), li, li + ln + 1)) left = clean(saidText(words, li, ln), 18).toUpperCase();
        if (!numsHeard(words, numsOnly(right), ri, ri + rn + 1)) right = clean(saidText(words, ri, rn), 18).toUpperCase();
        // 2026-12-19: and every word of an option must be said, else the label is the words said there
        if (!T.keepSaid(left, words, null, BAG)) left = clean(saidText(words, li, ln), 18).toUpperCase();
        if (!T.keepSaid(right, words, null, BAG)) right = clean(saidText(words, ri, rn), 18).toUpperCase();
        if (!left || !right) return;
        // the pick: where the AI heard it, else the word right after the second option
        let pi = p.pickSay ? findSaid(words, p.pickSay, ri + 1) : -1;
        if (pi < 0 || words[pi].s - words[ri].s > 6) pi = ri + rn < words.length ? ri + rn : -1;
        pairs.push({ left: left, right: right, tL: words[li].s, tR: words[ri].s, pick: pi >= 0 ? words[pi].s : words[ri].s + 1.2, choice: p.choice === "L" ? "L" : p.choice === "R" ? "R" : "" });
        from = Math.max(li + ln, ri + rn); lastLeft = words[li].s;
      });
      if (pairs.length < 3) throw new Error("Only " + (pairs.length ? (pairs.length === 1 ? "one pair" : "two pairs") : "no pairs") + " could be matched to your words. " + NEED);
      try { if (document.fonts && document.fonts.load) await document.fonts.load('700 56px "Inter"'); } catch (e) { /* the fallback font is fine */ }

      // 2) when the closing line starts: where they ask, never before the last pick has landed
      const last = pairs[pairs.length - 1];
      const ci = A.cta && A.cta.say ? findSaid(words, A.cta.say, 0) : -1;
      let ctaAt = ci >= 0 && words[ci].s > last.pick + 0.3 ? words[ci].s : -1;
      if (ctaAt < 0) ctaAt = last.pick + 2.2 < len - 1 ? last.pick + 2.2 : -1;
      // a number in the title, edition or closing lines shows only when it is said somewhere (else that line falls back or goes)
      const said = (s) => numsHeard(words, numsOnly(s), 0, words.length) && !!T.keepSaid(s, words, null, BAG);   // 2026-12-19: every word said too
      // (2026-12-17: an empty second line no longer falls back to a copy of the first: "COMMENT YOURS" twice)
      const ctaTop = clean(A.cta && A.cta.top, 28).toUpperCase(), ctaBot = clean(A.cta && A.cta.bottom, 28).toUpperCase();
      const top = (said(ctaTop) ? ctaTop : "") || "WHICH ONE ARE YOU?";
      let bottom = said(ctaBot) ? ctaBot : "";
      if (!bottom && top === "WHICH ONE ARE YOU?") bottom = "COMMENT YOURS";
      if (norm(bottom) === norm(top)) bottom = "";

      const texts = [], sfx = [];
      // the format's look for a label: box or no box, colours, case
      const look = (L, side) => {
        const box = side === "L" && L.boxL ? L.boxL : side === "R" && L.boxR ? L.boxR : L.box;
        const st = { color: L.ink || INK, upper: !!L.upper, boxOn: !!box, strokeW: box ? 0 : (L.stroke || 0.08) };
        if (box) { st.boxColor = box; st.boxOpacity = 0.96; st.boxRadius = 0.3; } else { st.boxOn = false; st.strokeColor = L.strokeColor || "#000000"; }
        return st;
      };
      const say = (t, L) => (L.upper ? t : sentence(t)) + (L.q ? "?" : "");
      // 3) the opening label: from the first frame until the first pair is said (only when there is room for it)
      const firstAt = Math.max(0, pairs[0].tL - 0.05);
      if (F.title && firstAt >= 0.9) {
        const H = F.title, until = Math.min(firstAt, H.max || firstAt);
        const ti = clean(A.title, 22), ed1 = clean(A.edition, 26);
        const title = (said(ti) ? ti : "").toUpperCase() || "THIS OR THAT", ed2 = (said(ed1) ? ed1 : "").toUpperCase();
        const L = { box: H.box || null, ink: H.ink || INK, upper: H.upper, stroke: H.stroke };
        const big = H.px > 90;   // a big centred title, one word to a line
        const t1 = big ? { text: say(title, L).split(" ").join("\n"), size: H.px } : fitLabel(say(title, L), H.px, 640);
        texts.push(label(t1.text, t1.size, 0.5, H.y, 0, until, Object.assign(look(L), { animIn: null })));   // on screen at frame 1 (the thumbnail), like the refs
        if (ed2 && H.sub) {
          const t2 = fitLabel(say(ed2, L), Math.round(H.px * (big ? 0.42 : FS_SMALL / FS)), 640);
          const sy = H.sy || SUB_Y;
          texts.push(label(t2.text, t2.size, 0.5, big ? H.y + (t1.text.split("\n").length * H.px * 0.72) / 1920 : sy, 0, until, Object.assign(look(L), { animIn: null })));
        }
      }
      // 4) each pair: the first label on its word, the second on its word, the pick settles one and ghosts the other
      if (F.lab) pairs.forEach((p, k) => {
        const L = F.lab;
        const a0 = Math.max(0, p.tL - 0.05), b0 = Math.max(a0, p.tR - 0.05);
        const end = k + 1 < pairs.length ? Math.max(pairs[k + 1].tL - 0.05, b0 + 0.6) : (F.cta && ctaAt > 0 ? Math.max(ctaAt - 0.03, b0 + 0.6) : len);
        const stop = Math.min(len, end);
        const tp = clamp(p.pick, b0 + 0.3, stop - 0.2);
        if (F.row === "line") {
          // one line, the question as it is said: "Coffee or tea?" (the second option joins on its word)
          const q1 = sentence(p.left) + " or", q2 = sentence(p.left) + " or " + p.right.toLowerCase() + "?";
          const f2 = fitLabel(q2, L.px, 900);
          texts.push(label(q1, f2.size, 0.5, F.y, a0, Math.max(0.3, b0 - a0), Object.assign(look(L), { animOut: null })));
          texts.push(label(f2.text, f2.size, 0.5, F.y, b0, stop - b0, Object.assign(look(L), { animIn: null })));
          return;
        }
        const stack = F.row === "stack", maxw = stack ? 900 : MAXW;
        // both labels share one size so the two sit evenly
        const lt = say(p.left, L), rt = say(p.right, L);
        const fl = fitLabel(lt, L.px, maxw), fr = fitLabel(rt, L.px, maxw), sz = Math.min(fl.size, fr.size);
        const Lf = fitLabel(lt, sz, maxw), Rf = fitLabel(rt, sz, maxw);
        const at = stack ? [[0.5, F.yA], [0.5, F.yB]] : [[F.xL, F.y], [F.xR, F.y]];
        [[Lf, p.choice === "L", at[0], a0, "L"], [Rf, p.choice === "R", at[1], b0, "R"]].forEach((s) => {
          const lab = s[0], chosen = s[1], pos = s[2], t0 = s[3], d = Math.max(0.3, stop - t0), rel = clamp(tp - t0, 0.05, d - 0.1);
          const st = look(L, s[4]);
          if (F.pick === "green" && p.choice && chosen) {
            texts.push(label(lab.text, lab.size, pos[0], pos[1], t0, rel, Object.assign({}, st, { animOut: null })));
            texts.push(label(lab.text, lab.size, pos[0], pos[1], t0 + rel, d - rel, Object.assign({}, st, { color: "#3ee05a", animIn: null })));
            return;
          }
          const re = Math.min(rel + 0.25, d - 0.01);   // 2026-12-17: the settle ends inside the label's own time
          const o2 = F.pick !== "grow" || !p.choice ? {}
            : chosen
            ? { kf: { size: [[0, lab.size / PX, "linear"], [rel, lab.size / PX, "linear"], [re, (lab.size * 1.06) / PX, "smooth"]] } }
            : { kf: { opacity: [[0, 1, "linear"], [rel, 1, "linear"], [re, 0.3, "smooth"]] } };
          texts.push(label(lab.text, lab.size, pos[0], pos[1], t0, d, Object.assign({}, st, o2)));
        });
        if (F.or) {
          texts.push(label("OR\n" + (k + 1) + "/" + pairs.length, 48, 0.5, F.or.y, a0, stop - a0, { color: "#ffffff", boxOn: true, boxColor: "#111111", boxOpacity: 0.92, boxRadius: 1, upper: true }));
        }
        if (F.count) texts.push(label(String(k + 1), F.count.px, 0.5, F.count.y, a0, stop - a0, { color: "#ffffff", boxOn: false, strokeW: 0.08, strokeColor: "#000000" }));
        if (F.pick !== "none" && p.choice && ed.hasSound("pop")) sfx.push({ name: "pop", start: tp, gain: 0.35, why: (p.choice === "L" ? p.left : p.right) + " is picked" });
      });
      // 5) the closing line, in the same plain label as the opening one
      if (F.cta && ctaAt > 0 && len - ctaAt > 0.6) {
        const H = F.title || {}, L = { box: H.box || null, ink: H.ink || INK, upper: H.upper !== false, stroke: H.stroke };
        const c1 = fitLabel(say(top, L), FS, 640), c2 = fitLabel(say(bottom, L), FS_SMALL, 640);
        texts.push(label(c1.text, c1.size, 0.5, F.ctaY, ctaAt, len - ctaAt, look(L)));
        if (bottom) texts.push(label(c2.text, c2.size, 0.5, F.ctaY === HOOK_Y ? SUB_Y : F.ctaY + 0.085, Math.min(ctaAt + 0.5, len - 0.4), Math.max(0.3, len - ctaAt - 0.5), look(L)));
      }
      return {
        clip: {},
        texts: texts,
        sfx: sfx,
        captions: (o && o.capStyle) || F.cap ? { style: (o && o.capStyle) || F.cap, y: F.capY } : null,   // formats[0] has none: the labels are the words
        summary: pairs.length + " pairs: " + pairs.map((p) => p.left + " or " + p.right).join(", ")
      };
    }
  });
})();
