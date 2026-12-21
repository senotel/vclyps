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
  /* 2026-12-19 ── the numbers heard in the words (as r08.js / r21.js): a number inside a line the AI words (a title, a
     fix, a claim) shows only when the creator said it where the AI points. Digits ("$1,000", "10k", "2.5") and words
     ("twenty five", "a hundred"). ── */
  const ONES_W = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
    fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS_W = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const MULT_W = { hundred: 100, thousand: 1000, grand: 1000, k: 1000, million: 1e6, mil: 1e6, billion: 1e9 };
  const numTok = (w) => String(w || "").toLowerCase().replace(/[“”"!?;:()]/g, "").replace(/\.$/, "").trim();
  function digitVal(t) {
    const m = /^[$£€]?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(k|m|bn|million|thousand|grand)?[$£€%]?$/.exec(t.replace(/,$/, ""));
    if (!m) { const u = /^[$£€#]?(\d+(?:\.\d+)?)(am|pm|st|nd|rd|th|s|x|kg|g|lb|lbs|ml|oz|psi|ppm|min|mins|hr|hrs)$/.exec(t.replace(/,$/, "")); return u ? parseFloat(u[1]) : null; }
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
      return out;
    }
    let total = 0, cur = 0, any = false;
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k].replace(/[^a-z]/g, "");
      if (p === "a" && k === 0 && parts[1] && MULT_W[parts[1].replace(/[^a-z]/g, "")]) { cur = 1; continue; }
      if (p === "and" && any && parts[k + 1] === "a" && parts[k + 2] && parts[k + 2].replace(/[^a-z]/g, "") === "half") { cur += 0.5; k += 2; out.push(total + cur); continue; }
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
  // the numbers written in a shown line: digits, and number words from two up ("nine mistakes"; "no one" is not a count)
  const NUM_RE = /\d[\d,]*(?:\.\d+)?(k\b)?|\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/gi;
  const valOf = (m) => /^\d/.test(m) ? parseFloat(m.replace(/,/g, "")) * (/k$/i.test(m) ? 1000 : 1) : (ONES_W[m.toLowerCase()] != null ? ONES_W[m.toLowerCase()] : TENS_W[m.toLowerCase()]);
  const numsIn = (s) => (String(s == null ? "" : s).match(NUM_RE) || []).map(valOf).filter((v) => isFinite(v));
  // every value said between word a and word b
  function heardIn(words, a, b) {
    const heard = [];
    for (let i = Math.max(0, a); i < Math.min(b, words.length); i++) valuesAt(words, i).forEach((v) => heard.push(v));
    return heard;
  }
  // "3.50" said as "three fifty": the whole part and the cents each said
  const gotNum = (heard, v) => heard.some((h) => Math.abs(h - v) < 1e-6) ||
    (v % 1 > 0 && heard.some((h) => h === Math.floor(v)) && heard.some((h) => Math.abs(h - Math.round((v % 1) * 100)) < 1e-6));
  // true when every number in `shown` is said between word a and word b
  const numsHeard = (words, shown, a, b) => { const heard = heardIn(words, a, b); return numsIn(shown).every((v) => gotNum(heard, v)); };
  // the creator's own words from a to b (to the end of the sentence), punctuation and fillers cleaned, cut at a word
  const FILL = new Set(["um", "uh", "erm", "er", "uhm", "hmm", "mm"]);
  function saidRun(words, a, b, max) {
    const out = [];
    for (let i = Math.max(0, a); i < Math.min(b, words.length); i++) {
      const raw = String(words[i].w), w = raw.replace(/^[^\p{L}\p{N}$£€#]+|[^\p{L}\p{N}%]+$/gu, "");
      if (/^%$/.test(raw.trim()) && out.length) out[out.length - 1] += "%";   // "20 %" heard as two words
      else if (w && !FILL.has(w.toLowerCase())) out.push(w);
      if (out.length >= 2 && /[.!?]["”]?$/.test(raw.trim())) break;
    }
    let s = out.join(" ");
    if (s.length > max) { const c = s.slice(0, max + 1), sp = c.lastIndexOf(" "); s = sp > 0 ? c.slice(0, sp) : ""; }
    return s.replace(/\s+(and|or|the|of|for|to|a|an|with|in|on|at|so|but|is|are|your|my|than|from|about|into|that|because|like)$/i, "").replace(/\s+(and|or|the|of|for|to|a|an|with|in|on|at|so|but|is|are|your|my|than|from|about|into|that|because|like)$/i, "").trim();
  }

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
    return (cut > max * 0.5 ? s.slice(0, cut) : s.slice(0, max)).replace(/[,;:.\-]+$/, "").replace(/\s+(and|or|the|of|for|to|a|an|with|in|on|at|every|your|my|than|from|about|into|but|so|that|because|like)$/i, "").replace(/\s+(and|or|the|of|for|to|a|an|with|in|on|at|every|your|my|than|from|about|into|but|so|that|because|like)$/i, "");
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
  const SAIDN = { one: 1, two: 2, three: 3, four: 4, five: 5, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 };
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
      /* 2026-12-19 (0.153.0 rule): every word the AI words for the screen must be said; numbers are checked where they are
         said (numsHeard), the other words anywhere in the talk (the shared keepSaid) */
      const BAG = T.saidBag ? T.saidBag(words) : null;
      const said = (t, a, b) => { const x = String(t == null ? "" : t).replace(NUM_RE, " ").replace(/\bone\b/gi, "1").trim(); return !x || !T.keepSaid || !!(a == null ? T.keepSaid(x, words, null, BAG) : T.keepSaid(x, words.slice(Math.max(0, a), b), null)); };   // a, b: said between these words
      if (!A || !Array.isArray(A.points) || !A.points.length) throw new Error("No numbered mistakes were heard. Say \"number one\", the mistake, then the fix, for each one, and try again.");

      // 1) each point where it is said, in order; a "say" copied a little wrong is tried as "number N"
      const P = [];
      let from = 0;
      A.points.forEach((p, k) => {
        if (!p || P.length >= MAX_POINTS) return;
        let say = String(p.say || "").trim(), i = say ? findSaid(words, say, from) : -1;
        const nAI = +p.n > 0 ? Math.round(+p.n) : P.length + 1;
        if (i < 0 && NUMW[nAI]) { for (const alt of ["number " + NUMW[nAI], "number " + nAI]) { i = findSaid(words, alt, from); if (i >= 0) { say = alt; break; } } }
        if (i < 0 || words[i].s > len - 0.6) return;   // 2026-12-19: never a point said after the video ends
        // 2026-12-19: the number shown is the one said ("number three" in a countdown), else its place in the list
        const nSaid = norm(say).split(" ").map((x) => SAIDN[x]).find((x) => x > 0);
        const n = nSaid || P.length + 1;
        const mistake = short(typeof p.mistake === "string" ? p.mistake : "", 40);
        if (!mistake) return;
        // the number words at the start of "say" ("number three" of "number three, driving"): the mistake starts after them
        let k2 = 0; const sw = norm(say).split(" ").filter(Boolean);
        while (k2 < sw.length && /^(and|so|okay|ok|number|no|one|two|three|four|five|first|second|third|fourth|fifth|lastly|finally|[1-5])$/.test(sw[k2])) k2++;
        // "number one" comes first and the mistake follows: its box comes with the first word after the number
        const si = isNumbered(say) && i + k2 < words.length ? i + k2 : i;
        // 2026-12-19: two AI points matched to the same spoken point ("number three" and "three, skipping...") would
        // start together and cover each other: the first one stays
        if (P.length && words[si].s < P[P.length - 1].show + 0.8) { from = i + 1; return; }
        P.push({ n: n, t: words[i].s, show: words[si].s, i: i, si: si, mistake: mistake, fix: short(typeof p.fix === "string" ? p.fix : "", 34), fixSay: String(p.fixSay || "").trim() });
        from = i + 1;
      });
      if (P.length < 2) throw new Error("Fewer than 2 mistakes could be matched to what you said. Say \"number one\", the mistake, then the fix, for each one, and try again.");
      P.forEach((p, k) => {
        p.end = k + 1 < P.length ? P[k + 1].t - 0.05 : len;
        const stop = k + 1 < P.length ? P[k + 1].i : words.length;
        p.fixAt = -1;
        const j = p.fix && p.fixSay ? findSaid(words, p.fixSay, p.i + 1) : -1;
        /* 2026-12-19: a number in the AI's words for the mistake or the fix shows only when it is said in that point
           ("do 5 minutes of easy cardio"). If not, the mistake falls back to the said words and the fix is left out. */
        if (!numsHeard(words, p.mistake, p.i, stop) || !said(p.mistake, p.i, stop)) p.mistake = saidRun(words, p.si, j > p.si && j < stop ? j : stop, 40);
        if (p.fix && (!numsHeard(words, p.fix, p.i, stop) || !said(p.fix, p.i, stop))) p.fix = j >= 0 && j < stop ? saidRun(words, j, stop, 34) : "";
        if (p.fix && j >= 0 && j < stop && words[j].s < p.end - 0.4) p.fixAt = Math.max(words[j].s, p.show + 0.4);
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
      let title = (Array.isArray(A.title) ? A.title : [A.title]).map((x) => short(typeof x === "string" ? x : "", 26)).filter(Boolean).slice(0, 2);
      /* 2026-12-19: the count in the title ("3 mistakes I see") is the number said before "number one"; one the creator
         didn't say becomes the real count of mistakes shown, and a title with more than one unsaid number is left out */
      const opening = heardIn(words, 0, P[0].i + 1), bad = numsIn(title.join(" ")).filter((v) => !gotNum(opening, v));
      if (bad.length > 1) title = [];
      else if (bad.length === 1) title = title.map((l) => l.replace(NUM_RE, (m, g, at) => {
        if (gotNum(opening, valOf(m))) return m;
        // the count said in the opening before the same word ("three mistakes"), else the real count
        const next = norm(l.slice(at + m.length)).split(" ")[0];
        for (let i = 0; next && i + 1 <= P[0].i && i + 1 < words.length; i++) {
          const v = valuesAt(words, i)[0];
          if (v > 0 && v < 100 && v === Math.round(v) && norm(words[i + 1].w) === next) return String(v);
        }
        return String(P.length);
      }));
      title = title.filter((l) => said(l)).map((l) => F.tCase === "upper" ? l.toUpperCase() : l);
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
      let label = short(typeof A.label === "string" ? A.label : "", 12).replace(/^./, (c) => c.toUpperCase()) || "Mistake";
      if (numsIn(label).length || !said(label)) label = "Mistake";
      const cap1 = (s) => s.replace(/^./, (c) => c.toUpperCase());
      const head = (p) => !p.mistake ? (F.pLabel === "hash" ? "#" + p.n : F.pLabel === "dot" ? p.n + "." : label + " " + p.n)
        : F.pLabel === "hash" ? "#" + p.n + ": " + p.mistake : F.pLabel === "dot" ? p.n + ". " + cap1(p.mistake) : F.pLabel === "bare" ? cap1(p.mistake) : label + " " + p.n + ": " + p.mistake;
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
