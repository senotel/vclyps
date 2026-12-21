/* ═══════════════════════════════════════════════════════════
   next/at/e02.js: Myth or fact (auto template tips-myth)
   Made from the Expert tips format E02 in ethlenos-dev (NO UPLOAD/autotemplate, nw_e02.py and the shared point
   engine nw_tips.py, fifteen real "myth or fact" shorts).

   One take of you talking to the camera. For each myth you say the claim ("myth or fact: ..."), a beat, then
   "myth" or "fact" and why. Calm by design: you fill the frame and the only things added are
     - a quiet white series label at the top ("Fitness myths"), all the way through
     - per myth, a white claim box in the middle of the frame, from the claim's first word until the next myth
     - a MYTH (red) / FACT (green) / PARTLY (amber) stamp landing on the claim box's top left corner, on the word
       where you say it (the one thing that stands out)
     - under the claim, a small dark "why" box from the moment you give the reason (only when you give one)
     - a gentle punch-in on each verdict (the clip's own zoom keyframes)
     - plain captions, low
   Everything is plain editor texts and clip keyframes, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm;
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
  /* Where a phrase is said, at or after word `from` (-1 if not). Like the shared findSaid, but a word the app's norm
     splits in two ("That's" -> "that s", "can't" -> "can t") still matches the same phrase copied by the AI. */
  function findSaid(words, phrase, from) {
    const want = norm(phrase).split(" ").filter(Boolean);
    if (!want.length) return -1;
    for (let i = Math.max(0, from || 0); i < words.length; i++) {
      const got = [];
      for (let j = i; j < words.length && got.length < want.length; j++) got.push.apply(got, norm(words[j].w).split(" ").filter(Boolean));
      if (got.length >= want.length && want.every((x, k) => got[k] === x) && norm(words[i].w).split(" ")[0] === want[0]) return i;
    }
    return -1;
  }

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter";
  const WHITE = "#ffffff", INK = "#16161a";
  const VERDICT = { MYTH: { bg: "#e5322d", fg: WHITE }, FACT: { bg: "#1e9650", fg: WHITE }, PARTLY: { bg: "#f0a01e", fg: INK } };
  const TOP = 250, CLAIM_TOP = 1010, CAP_Y = 0.74, MAXW = 892, MAX_ITEMS = 5, LINE = 1.15;
  const TALK = "This template follows what you say. Say each myth out loud, then whether it's a myth or a fact, and try again.";
  const NONE = "No myth or fact could be matched to what you said. For each one, say the claim (\"myth or fact: ...\"), then \"myth\" or \"fact\" and why, and try again.";
  // a myth video says one of these somewhere; a song that slips past the speech check does not
  const MYTH_WORDS = new Set("myth myths fact facts true false untrue debunk debunked debunking busted misconception".split(" "));
  // the words before a claim ("myth or fact:", "myth number two."): the claim box comes with the first word after them
  const LEAD = new Set("myth or fact number true false fiction one two three four five first second third next 1 2 3 4 5 vs versus".split(" "));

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
  // a text's box in frame pixels (the editor's box: the lines plus 0.32 x size padding each side, 1.2 of it in height)
  const boxH = (n, px) => n * px * LINE + px * 0.32 * 1.2;
  const boxW = (lines, px, weight) => Math.max.apply(null, lines.map((l) => widthOf(l, px, weight))) + px * 0.64;
  // cut to max letters at a word
  function short(s, max) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    if (s.length <= max) return s;
    const cut = s.slice(0, max + 1).lastIndexOf(" ");
    return (cut > max * 0.5 ? s.slice(0, cut) : s.slice(0, max)).replace(/[,;:.\-]+$/, "").replace(/\s+(and|or|the|of|for|to|a|an|with|in|on|at|every|your|my|than|from|about|into|but|so|that|because|like)$/i, "").replace(/\s+(and|or|the|of|for|to|a|an|with|in|on|at|every|your|my|than|from|about|into|but|so|that|because|like)$/i, "");
  }
  function verdictOf(v) {
    v = String(v || "").trim().toUpperCase();
    if (/^(MYTH|FALSE|NOT TRUE|WRONG|FICTION)$/.test(v)) return "MYTH";
    if (/^(FACT|TRUE|RIGHT|CORRECT)$/.test(v)) return "FACT";
    if (/^(PARTLY|PARTLY TRUE|KIND OF|SORT OF|BOTH|IT DEPENDS|HALF)$/.test(v)) return "PARTLY";
    return null;
  }

  /* The speech check (as nw_tips.py + nw_speech.py): fewer than ~1.2 words a second (music, ASMR, silence, where the
     speech model invents a few words) or words that come back like song lyrics; and no myth words at all. */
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
    if (n < 12 || n / Math.max(1, len) < 1.2 || lyricsLike(words)) return false;
    if (window.EthSpeech && window.EthSpeech.check && !window.EthSpeech.check(words, len).ok) return false;
    return words.some((w) => MYTH_WORDS.has(norm(w.w)));
  }

  /* Formats: the same answer drawn the way one real myth-or-fact video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/wave2/E02-myth-or-fact/FORMATS.md). formats[0] is the look above, unchanged. What build() reads:
       series   "label" (plain white words) | "box" | "split" (a small yellow box over a big black one) | "big" (big plain capitals) | "none";
                sBg, sFg, sY (top, px), sPx, sMax (seconds; 0 = to the end), sUpper
       claim    "box" | "plain" | "none";  cBg, cFg, cY (top, px), cPx, cAsk ("Myth or fact?" over it), cNum ('#2. "..."'), cMax (seconds at most)
       verdict  "stamp" (on the claim box's corner) | "under" (a small red box under it: "False. But ...") | "word" (a coloured word over it)
                | "line" (one small coloured line: "Myth. ...") | "swap" (the claim box turns into the answer) | "top" (a stamp high up, 2 s) | "none"
       why      the dark reason box under the claim (with "stamp");  list  every claim stays as a small line in a list
       zoom     the punch-in on each verdict;  cap, capY  the caption style (the person's own pick wins) and height */
  const SAYS = { MYTH: "False.", FACT: "True.", PARTLY: "Partly true." };
  const FORMATS = [
    { id: "stamp-card", name: "Claim card", ref: "https://www.tiktok.com/@tiktokcreators/video/7505127796306431274",
      series: "label", claim: "box", verdict: "stamp", why: true, zoom: true, cap: "classic", capY: CAP_Y },
    { id: "false-but", name: "False, but", ref: "https://www.tiktok.com/@dermdoctor/video/7006127030026652933",
      series: "box", sBg: "#e5322d", sFg: WHITE, sY: 360, sPx: 50, sMax: 3, claim: "box", cBg: "#111114", cFg: WHITE, cY: 520, cPx: 46, verdict: "under", cap: "minimal", capY: 0.74 },
    { id: "pink-line", name: "Title then a line", ref: "https://www.tiktok.com/@salty.beardo/video/6911483552576113925",
      series: "box", sBg: "#e5322d", sFg: WHITE, sY: 200, sPx: 60, sMax: 3, claim: "none", verdict: "line", cap: "minimal", capY: 0.74 },
    { id: "quoted-line", name: "Quoted line", ref: "https://www.tiktok.com/@drdrayzday/video/7273626623541267755",
      series: "split", sY: 820, sMax: 3, claim: "box", cBg: WHITE, cFg: INK, cY: 1110, cPx: 36, cNum: true, verdict: "none", cap: "minimal", capY: 0.76 },
    { id: "label-stays", name: "Label stays", ref: "https://www.tiktok.com/@ingletondermatology/video/7191910622437641518",
      series: "label", sY: 190, sPx: 48, claim: "plain", cY: 1080, cPx: 50, verdict: "word", cap: "minimal", capY: 0.77 },
    { id: "ask-box", name: "Question box", ref: "https://www.tiktok.com/@isomersskincare/video/7296703846372396294",
      series: "none", claim: "box", cBg: "#111114", cFg: WHITE, cY: 760, cPx: 44, cAsk: true, cMax: 3.5, verdict: "none", cap: "minimal", capY: 0.74 },
    { id: "big-word", name: "Big first word", ref: "https://www.tiktok.com/@propertywithharley/video/7426266579005902088",
      series: "big", sY: 700, sPx: 120, sMax: 1.4, claim: "none", verdict: "none", cap: "punch", capY: 0.56 },
    { id: "word-captions", name: "Word captions", ref: "https://www.tiktok.com/@instituteofhumananatomy/video/7457666997971619102",
      series: "none", claim: "none", verdict: "none", cap: "one-word", capY: 0.5 },
    { id: "swap-box", name: "Answer box", ref: "https://www.tiktok.com/@monatsutsui/video/7129256096027381035",
      series: "none", claim: "box", cBg: WHITE, cFg: INK, cY: 1250, cPx: 42, verdict: "swap", cap: "minimal", capY: 0.77 },
    { id: "running-list", name: "Running list", ref: "https://www.tiktok.com/@drdrayzday/video/7422062164149587230",
      series: "label", sY: 240, sPx: 40, claim: "none", list: true, verdict: "none", cap: "minimal", capY: 0.74 },
    { id: "captions-only", name: "Captions only", ref: "https://www.tiktok.com/@kadijahjohnson_/video/7190756283556039982",
      series: "none", claim: "none", verdict: "none", cap: "classic", capY: 0.62 },
    { id: "verdict-only", name: "Answer stamp", ref: "made", series: "none", claim: "none", verdict: "top", cap: "classic", capY: 0.7 }
  ];
  // a format leaves out what it doesn't name
  const QUIET = { series: "none", sBg: WHITE, sFg: INK, sY: TOP, sPx: 52, sMax: 0, claim: "none", cBg: WHITE, cFg: INK, cY: CLAIM_TOP, cPx: 54,
    cAsk: false, cNum: false, cMax: 0, verdict: "none", why: false, list: false, zoom: false, cap: "classic", capY: CAP_Y };

  T.add({
    id: "tips-myth", name: "Myth or fact", lane: "talk", look: "talk", formats: FORMATS,
    about: "You, to the camera: \"myth or fact: ...\", then the answer. A small box shows each claim as you say it, and a red MYTH or green FACT lands on it when you give the answer.",
    steps: ["For each myth you say the claim, a short pause, then \"myth\" or \"fact\" and why", "Ethlenos listens for each claim, answer and reason", "A small box shows each one as you say it. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 8 && m[0].duration <= 200, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "For each myth say \"myth or fact:\" and the claim, pause a beat, then \"myth\" or \"fact\" and one sentence why. 1 to 5 myths", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/e02.mp4",
    poster: "next/at/e02.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Myth or fact\". An expert talks to the camera: for each myth they say a claim (often \"myth or fact: ...\"), then whether it is a myth or a fact, then why. A small label names the series at the top; a small box shows each claim from when it is said; MYTH or FACT lands on it when the verdict is said; a small box shows the reason when it is said.\n" +
        "RULES: 1 to " + MAX_ITEMS + " items, in spoken order. Use only what the creator actually says: never add a fact, a result, a price, a product or a promise, and never decide a verdict yourself: \"verdict\" is MYTH when they say it is a myth, false or not true; FACT when they say it is a fact or true; PARTLY when they say it is partly or kind of true. Each \"say\"/\"verdictSay\"/\"whySay\" is transcript word(s) copied exactly as written (even misheard), each after the one before it. \"say\" is where the claim itself starts (after any \"myth or fact\" or \"myth number two\"). \"claim\" and \"why\" are short plain words from what is said, lower case except names. Leave why and whySay empty when no reason is said. If the transcript has no myths, claims or verdicts at all, return {\"items\": []}.\n" +
        "JSON to return:\n{\n \"series\": \"max 22 letters, the creator's own name for the series if they say one (e.g. Fitness myths), else Myth or fact\",\n" +
        " \"items\": [{\n  \"say\": \"the transcript word(s) where the claim starts\",\n  \"claim\": \"max 44 letters\",\n  \"verdictSay\": \"the transcript word(s) where the verdict is said\",\n  \"verdict\": \"MYTH, FACT or PARTLY\",\n  \"whySay\": \"the transcript word(s) where the reason starts, or empty\",\n  \"why\": \"max 34 letters, or empty\"\n }]\n}\n" +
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
      if (!A || !Array.isArray(A.items) || !A.items.length) throw new Error(NONE);

      // 1) each claim where it is said, in order; then its verdict and reason between it and the next claim
      const P = [];
      let from = 0;
      A.items.forEach((p) => {
        if (!p || P.length >= MAX_ITEMS) return;
        const claim = short(typeof p.claim === "string" ? p.claim : "", 44);
        const say = String(p.say || "").trim();
        if (!claim || !say) return;
        const i = findSaid(words, say, from);
        if (i < 0 || words[i].s > len - 0.6) return;   // 2026-12-19: never a claim said after the video ends
        let j = i;
        if (/^(myth|fact|true)$/.test(norm(words[i].w))) { while (j < Math.min(words.length - 1, i + 4) && LEAD.has(norm(words[j].w))) j++; }
        P.push({ t: words[i].s, show: words[j].s, i: i, j: j, claim: claim, verdict: verdictOf(p.verdict), verdictSay: String(p.verdictSay || "").trim(),
          why: short(typeof p.why === "string" ? p.why : "", 40), whySay: String(p.whySay || "").trim() });
        from = i + 1;
      });
      P.forEach((p, k) => {
        p.end = k + 1 < P.length ? P[k + 1].t - 0.05 : len;
        const stop = k + 1 < P.length ? P[k + 1].i : words.length;
        const before = (j) => j >= 0 && words[j].s < p.end - 0.4 ? j : -1;
        p.vAt = -1; p.whyAt = -1;
        const vi = p.verdict && p.verdictSay ? before(findSaid(words, p.verdictSay, p.i + 1)) : -1;
        /* 2026-12-19: a number in the AI's words for the claim or the reason shows only when it is said in that myth
           ("you need 20% down"). If not, the claim falls back to the said words and the reason is left out. */
        if (!numsHeard(words, p.claim, p.i, stop) || !said(p.claim, p.i, stop)) p.claim = saidRun(words, p.j, vi > p.j ? vi : stop, 44);
        if (p.why && (!numsHeard(words, p.why, p.i, stop) || !said(p.why, p.i, stop))) {
          const wj = p.whySay ? findSaid(words, p.whySay, p.i + 1) : -1;
          p.why = wj > p.i && wj < stop ? saidRun(words, wj, stop, 40) : "";
        }
        if (vi >= 0) p.vAt = Math.max(words[vi].s, p.show + 0.5);
        if (p.vAt >= 0 && p.why) {
          const j = p.whySay ? before(findSaid(words, p.whySay, p.i + 1)) : -1;
          const at = Math.max(j >= 0 ? words[j].s : p.vAt + 0.6, p.vAt + 0.4);
          if (at < p.end - 0.4) p.whyAt = at;
        }
      });
      if (!P.some((p) => p.vAt >= 0)) throw new Error(NONE);

      const texts = [];
      const box = (o) => Object.assign({ font: FONT, weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.3,
        strokeW: 0, shadow: false, x: 0.5, animIn: "fade", animInLen: 0.2 }, o);
      // plain words: white with a thin black outline and a soft shadow, no box
      const plain = (o) => Object.assign({ font: FONT, weight: 700, color: WHITE, strokeColor: "#000000", strokeW: 0.07, shadow: true, shColor: "#000000",
        shOpacity: 0.5, shBlur: 0.15, boxOn: false, x: 0.5, animIn: "fade", animInLen: 0.2 }, o);
      const cap1 = (s) => String(s).replace(/^./, (c) => c.toUpperCase());
      const fitPx = (lines, px, min) => { while (px > min && Math.max.apply(null, lines.map((l) => widthOf(l, px))) > MAXW) px -= 2; return px; };

      // 2) the series name: a quiet label all the way through (or for its first seconds), a box, or big words
      let series = short(typeof A.series === "string" ? A.series : "", 24) || "Myth or fact";
      // 2026-12-19: a number in the series name ("5 fitness myths") shows only when it is said before the first claim
      if (!numsHeard(words, series, 0, P[0].i + 1) || !said(series)) series = "Myth or fact";
      series = cap1(series);
      const sEnd = F.sMax ? Math.min(len, F.sMax) : len;
      if (F.series === "label") {
        const lpx = fitPx([series], F.sPx, 36);
        texts.push(plain({ text: series, start: 0, dur: sEnd, size: U(lpx), y: (F.sY + lpx * LINE / 2) / FH, animInLen: 0.3 }));
      } else if (F.series === "box") {
        const lpx = fitPx([series], F.sPx, 36);
        texts.push(box({ text: series, start: 0, dur: sEnd, size: U(lpx), color: F.sFg, boxColor: F.sBg, y: (F.sY + boxH(1, lpx) / 2) / FH, animInLen: 0.15 }));
      } else if (F.series === "big") {
        const t = series.toUpperCase(), bp = fitPx([t], F.sPx, 60);
        texts.push(plain({ text: t, start: 0, dur: sEnd, size: U(bp), weight: 800, strokeW: 0.05, y: (F.sY + bp * LINE / 2) / FH, animIn: "pop" }));
      } else if (F.series === "split") {
        // "Retinol" small in yellow over a big black "MYTHS" (one word: only the black one)
        const ws = series.split(" "), last = ws.pop().toUpperCase(), first = ws.join(" ").toUpperCase();
        const bp = fitPx([last], 96, 50), bh = boxH(1, bp);
        let y = F.sY;
        if (first) {
          const sp = fitPx([first], 44, 30), sh = boxH(1, sp), sw = widthOf(first, sp, 800) + sp * 0.64, bw = widthOf(last, bp, 800) + bp * 0.64;
          texts.push(box({ text: first, start: 0, dur: sEnd, size: U(sp), weight: 800, color: INK, boxColor: "#ffd400", boxRadius: 0.05,
            x: (FW / 2 - bw / 2 + sw / 2) / FW, y: (y + sh / 2) / FH }));
          y += sh;
        }
        texts.push(box({ text: last, start: 0, dur: sEnd, size: U(bp), weight: 800, color: WHITE, boxColor: "#111114", boxRadius: 0.05, y: (y + bh / 2) / FH }));
      }

      // 3) per myth: the claim (a box, or plain words), and its answer the way the format shows it
      const n = P.length;
      P.forEach((p, k) => {
        const end = F.cMax ? Math.min(p.end, p.show + F.cMax, p.vAt > p.show + 1 ? p.vAt : len) : p.end;
        let ch = 0, cw = 0, cpx = F.cPx;
        if (F.claim !== "none" && p.claim && end - p.show >= 0.5) {
          const boxed = F.claim === "box";
          const body = F.cNum ? "#" + (k + 1) + '. "' + cap1(p.claim) + '"' : (F.claim === "plain" || F.cAsk || F.verdict === "under" || F.verdict === "swap" ? cap1(p.claim) : p.claim);
          const c = fitLines(body, F.cPx, MAXW, Math.min(40, F.cPx - 8));
          const lines = F.cAsk ? ["Myth or fact?"].concat(c.lines) : c.lines;
          cpx = c.px; ch = boxed ? boxH(lines.length, cpx) : lines.length * cpx * LINE; cw = boxW(lines, cpx);
          // "swap": the claim box ends where the answer takes its place
          const cEnd = F.verdict === "swap" && p.vAt >= 0 ? p.vAt : end;
          const o = { text: lines.join("\n"), start: p.show, dur: Math.max(0.5, cEnd - p.show), size: U(cpx), y: (F.cY + ch / 2) / FH };
          texts.push(boxed ? box(Object.assign(o, { color: F.cFg, boxColor: F.cBg, animIn: "pop", animInLen: 0.25 })) : plain(o));
        }
        if (p.vAt < 0) return;
        const V = VERDICT[p.verdict], vd = Math.max(0.4, p.end - p.vAt);
        if (F.verdict === "stamp" && ch) {
          const spx = 64, sh = boxH(1, spx), sw = boxW([p.verdict], spx, 800);
          const left = Math.max(44, (FW - cw) / 2 - 14);
          texts.push(box({ text: p.verdict, start: p.vAt, dur: vd, size: U(spx), weight: 800, color: V.fg, boxColor: V.bg, boxRadius: 0.2,
            x: (left + sw / 2) / FW, y: (F.cY + 6 - sh / 2) / FH, animIn: "slam", animInLen: 0.25 }));
        } else if (F.verdict === "under" && ch) {
          const t = SAYS[p.verdict] + (p.why ? " " + cap1(p.why) : ""), u = fitLines(t, 38, 560, 30), uh = boxH(u.lines.length, u.px), uw = boxW(u.lines, u.px);
          const right = Math.min(FW - 44, (FW + cw) / 2);
          texts.push(box({ text: u.lines.join("\n"), start: p.vAt, dur: vd, size: U(u.px), color: V.fg, boxColor: V.bg, boxRadius: 0.2,
            x: (right - uw / 2) / FW, y: (F.cY + ch + 6 + uh / 2) / FH, animInLen: 0.2 }));
        } else if (F.verdict === "word" && ch) {
          const wpx = 46;
          texts.push(plain({ text: cap1(p.verdict.toLowerCase()), start: p.vAt, dur: vd, size: U(wpx), color: V.bg === "#f0a01e" ? "#ffc44d" : V.bg === "#1e9650" ? "#5fe08f" : "#ff5a52",
            y: (F.cY - 14 - wpx * LINE / 2) / FH, animIn: "pop", animInLen: 0.2 }));
        } else if (F.verdict === "line") {
          const t = SAYS[p.verdict] + (p.why ? " " + cap1(p.why) : ""), l = fitLines(t, 44, MAXW, 32);
          texts.push(plain({ text: l.lines.join("\n"), start: p.vAt, dur: vd, size: U(l.px), color: "#ff9fbf", y: (700 + l.lines.length * l.px * LINE / 2) / FH }));
        } else if (F.verdict === "swap") {
          const t = SAYS[p.verdict] + (p.why ? " " + cap1(p.why) : ""), l = fitLines(t, F.cPx, MAXW, 32), lh = boxH(l.lines.length, l.px);
          texts.push(box({ text: l.lines.join("\n"), start: p.vAt, dur: vd, size: U(l.px), color: F.cFg, boxColor: F.cBg, y: (F.cY + lh / 2) / FH, animIn: "pop", animInLen: 0.2 }));
        } else if (F.verdict === "top") {
          const spx = 60, d = Math.min(2, vd);
          texts.push(box({ text: p.verdict, start: p.vAt, dur: d, size: U(spx), weight: 800, color: V.fg, boxColor: V.bg, boxRadius: 0.2, y: (300 + boxH(1, spx) / 2) / FH, animIn: "pop", animInLen: 0.2 }));
        }
        if (F.why && p.whyAt >= 0 && ch) {
          const w = fitLines(p.why, 44, MAXW - 80, 34), wh = boxH(w.lines.length, w.px);
          texts.push(box({ text: w.lines.join("\n"), start: p.whyAt, dur: Math.max(0.4, p.end - p.whyAt), size: U(w.px), color: WHITE, boxColor: INK, boxOpacity: 0.92,
            y: (F.cY + ch + 8 + wh / 2) / FH, animInLen: 0.2 }));
        }
      });

      // 4) "running list": every claim stays as a small line under the series name; once answered it reads "Myth: ..."
      if (F.list) {
        const lpx = 38, step = Math.round(lpx * LINE * 1.25), top0 = F.sY + 64;
        P.forEach((p, k) => {
          if (!p.claim) return;
          const y = (top0 + k * step + lpx * LINE / 2) / FH;
          const t1 = cap1(p.claim), cut = p.vAt >= 0 ? p.vAt : len;
          const z = (t) => Math.min(lpx, fitPx([t], lpx, 26));
          if (cut - p.show >= 0.3) texts.push(plain({ text: t1, start: p.show, dur: cut - p.show, size: U(z(t1)), y: y }));
          if (p.vAt >= 0) { const t2 = cap1(p.verdict.toLowerCase()) + ": " + p.claim; texts.push(plain({ text: t2, start: p.vAt, dur: len - p.vAt, size: U(z(t2)), y: y, animIn: null })); }
        });
      }

      // 5) the punch-in: on each verdict the clip eases (0.3 s) in to 1.07, out to 1, in again ...
      const zoom = [[0, 1, "linear"]];
      let prev = 1, k = 0;
      if (F.zoom) P.forEach((p) => {
        if (p.vAt < 0) return;
        const to = k % 2 === 0 ? 1.07 : 1, s = Math.max(0.01, p.vAt);
        zoom.push([s, prev, "out"], [s + 0.3, to, "linear"]);
        prev = to; k++;
      });

      return {
        clip: F.zoom ? { zoom: 1, kf: { zoom: zoom } } : {},
        texts: texts,
        sfx: [],
        captions: { style: (o && o.capStyle) || F.cap, y: F.capY },
        summary: P.length + (P.length === 1 ? " myth: " : " myths: ") + P.map((p) => p.claim + (p.vAt >= 0 ? " (" + p.verdict.toLowerCase() + ")" : "")).join("; ")
      };
    }
  });
})();
