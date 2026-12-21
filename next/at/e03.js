/* ═══════════════════════════════════════════════════════════
   next/at/e03.js: Did you know? (auto template tips-didyouknow)
   Made from the Expert tips format E03 in ethlenos-dev (NO UPLOAD/autotemplate, nw_e03.py and the shared point
   engine nw_tips.py, ten real "Why did no one tell me that? Part 5" / "Did you know that ..." shorts).

   One take of you talking to the camera. You open with the curiosity line (and the part number if it is a series),
   then say one to four short facts, one sentence each, and end with what to do. Calm by design: you fill the frame
   and the only things added are
     - a small white box with your opening line, at chest height, from the start until the first fact
     - a small dark "Part 3" tag under it, from the moment you say "part three" (only when you say one)
     - per fact, a small red box in the same place with the fact in your words, from the moment you start saying it
       until the next fact (the last one stays to the end)
     - under it, a small white chip with the number you say ("30 minutes", "1,350 ppm"), from when you say it, at
       most two in a video
     - a gentle punch-in on each new fact (the clip's own zoom keyframes)
     - plain captions, low, under the boxes
   Everything is plain editor texts and clip keyframes, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  function start() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    if (T.get && T.get("tips-didyouknow")) return true;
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
    const FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter";
    const RED = "#e5322d", WHITE = "#ffffff", INK = "#16161a";
    const TOP = 1010, MAXW = 892, MAX_FACTS = 4, MAX_KEYS = 2, LINE = 1.15, CAP_Y = 0.77;
    const TALK = "This template follows what you say. Say each fact out loud, then try again.";
    const MUSIC = "This sounds like music more than talking. This template follows what you say: say each fact out loud, then try again.";
    const NUMW = { 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten" };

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
    const cap1 = (s) => s.replace(/^./, (c) => c.toUpperCase());

    /* The speech check: the shared one (next/at/_speech.js) when it has loaded, else the plain words-per-second rule.
       Under ~1.2 words a second (music, ASMR, silence, where the speech model invents a few words) or words that come
       back like song lyrics: the build stops with a kind, plain line. */
    function speech(words, len) {
      if (window.EthSpeech && window.EthSpeech.check) {
        const r = window.EthSpeech.check(words, len);
        return r.ok ? "" : r.reason === "lyrics" ? MUSIC : TALK;
      }
      const n = words.filter((w) => norm(w.w)).length;
      return n >= 12 && n / Math.max(1, len) >= 1.2 ? "" : TALK;
    }

    /* Formats: the same answer drawn the way one real "did you know" video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
       examples/wave2/E03-did-you-know/FORMATS.md). formats[0] is the look above, unchanged. What build() reads (as G):
         hook   "box" | "plain" | "none";  hBg, hFg, hY (top, px), hPx, hCase "as"|"lower"|"upper", hMax (seconds; 0 = until the
                first fact), hStay (to the end)
         part   the small "Part 3" tag under the hook (when said);  partBg;  corner  a small "Part 3" tag top left, all the way
         fact   "box" | "plain" | "list" (each fact stays as a small numbered line) | "none";  fBg (one colour, or a list to take
                in turn), fFg, fY (top, px), fPx, fNum ("1. ..."), fColors (plain words: colours in turn)
         key    "chip" (a small box under the fact) | "big" (big plain words to the right, 2.5 s) | "none";  kBg
         zoom   the punch-in on each fact;  cap, capY  the caption style (the person's own pick wins) and height */
    const FW = 1080;
    const FORMATS = [
      { id: "red-box", name: "Red boxes", ref: "https://www.tiktok.com/@thelondondentist/video/7124742060971740422",
        hook: "box", hBg: WHITE, hFg: INK, part: true, partBg: INK, fact: "box", fBg: RED, key: "chip", kBg: WHITE, zoom: true, cap: "classic", capY: CAP_Y },
      { id: "numbered-top", name: "Numbered heading", ref: "https://www.tiktok.com/@thelondondentist/video/7568089802080324886",
        hook: "plain", hY: 190, hPx: 38, hCase: "lower", fact: "plain", fY: 330, fPx: 56, fNum: true, fColors: ["#b78cff", "#6cb6ff", "#ff9a52", "#ff7ab0"], cap: "minimal", capY: 0.74 },
      { id: "two-boxes", name: "Small colour boxes", ref: "https://www.tiktok.com/@thelondondentist/video/7008216984290643206",
        hook: "box", hBg: "#2f8ff0", hFg: WHITE, hY: 1020, hPx: 42, part: true, partBg: "#2f8ff0", fact: "box", fBg: ["#e5322d", "#35b24a"], fY: 1020, fPx: 42,
        key: "chip", kBg: "same", cap: "minimal", capY: 0.78 },
      { id: "hook-only", name: "Opening line only", ref: "https://www.tiktok.com/@drzmackie/video/6839862361122278662",
        hook: "box", hBg: "#1e88ff", hFg: WHITE, hY: 740, hPx: 52, hMax: 3, fact: "none", cap: "minimal", capY: 0.74 },
      { id: "word-captions", name: "One word captions", ref: "https://www.tiktok.com/@homeloveconstruction/video/7470561692955544878",
        hook: "none", fact: "none", cap: "one-word", capY: 0.55 },
      { id: "hook-card", name: "Hook card", ref: "https://www.tiktok.com/@aprokodoctor/video/7229949973947780357",
        hook: "box", hBg: WHITE, hFg: INK, hY: 900, hPx: 42, hCase: "upper", hMax: 2.5, fact: "none", key: "big", cap: "minimal", capY: 0.64 },
      { id: "question-top", name: "Question on top", ref: "https://www.tiktok.com/@perfectcakesco/video/7485071175979191574",
        hook: "box", hBg: WHITE, hFg: INK, hY: 130, hPx: 50, hMax: 4, fact: "none", cap: "minimal", capY: 0.74 },
      { id: "fact-list", name: "Fact list", ref: "https://www.tiktok.com/@askthedentist/video/7514598307000421678",
        hook: "plain", hY: 150, hPx: 42, hStay: true, fact: "list", fY: 1000, fPx: 36, cap: "minimal", capY: 0.77 },
      { id: "low-captions", name: "Captions low", ref: "https://www.tiktok.com/@usplumbing.org/video/7550895437134302494",
        hook: "none", fact: "none", cap: "karaoke", capY: 0.68 },
      { id: "plain-lines", name: "Plain fact lines", ref: "made", hook: "none", fact: "plain", fY: 1330, fPx: 46, cap: "classic", capY: 0.58 },
      { id: "part-tag", name: "Part tag", ref: "made", hook: "none", fact: "none", corner: true, cap: "classic", capY: 0.7 }
    ];
    // a format leaves out what it doesn't name
    const QUIET = { hook: "none", hBg: WHITE, hFg: INK, hY: TOP, hPx: 56, hCase: "as", hMax: 0, hStay: false, part: false, partBg: INK, corner: false,
      fact: "none", fBg: RED, fFg: WHITE, fY: TOP, fPx: 54, fNum: false, fColors: null, key: "none", kBg: WHITE, zoom: false, cap: "classic", capY: CAP_Y };

    T.add({
      id: "tips-didyouknow", name: "Did you know?", lane: "talk", look: "talk", formats: FORMATS,
      about: "You, to the camera: \"Why did no one tell me this? Part 3.\" Your opening line shows in a small box, then a small red box names each fact as you say it.",
      steps: ["You open with your question (and the part number, if it's a series), then say each fact in a sentence", "Ethlenos listens for your opening line, each fact and any number you say", "A small box shows each one as you say it. You can change any of it after"],
      needs: [
        { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
        { id: "len", say: "15 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 12 && m[0].duration <= 150, wait: (m) => m.length === 1 && !m[0].duration },
        { id: "say", say: "Start with your question or \"did you know\" (and \"part 3\" if it's a series), then say each fact in one sentence and what to do about it. 1 to 4 facts", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
      ],
      tokens: 3,
      preview: "next/at/e03.mp4",
      poster: "next/at/e03.jpg",
      prompt(words, opt) {
        opt = opt || {};
        const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Did you know?\". An expert talks to the camera: a curiosity line first (\"Why did no one tell me that? Part five.\", \"Did you know that ...\"), then 1 to " + MAX_FACTS + " short facts, one after another, then what to do. A small box shows the opening line at the start, a small \"Part N\" tag under it if a part number is said, a small red box names each fact from when its sentence starts, and a small chip shows a number or measurement when it is said.\n" +
          "RULES: Use only what the creator actually says: never add a fact, a number, a result, a price, a product or a promise. Each \"say\"/\"partSay\"/\"keySay\" is transcript word(s) copied exactly as written (even misheard), each after the one before it. \"hook\" is the opening line in the creator's words, split into two short lines. \"part\" is the series number only if the creator says \"part N\", else empty. Facts in spoken order; a fact's \"say\" is the first 2-4 words of the sentence that states it; \"text\" is that fact in short plain words from what is said. \"key\" only when a number or measurement is said for that fact (\"30 minutes\", \"1,350 ppm\"), at most " + MAX_KEYS + " in all; else leave key and keySay empty. If the transcript states no fact at all, return {\"facts\": []}.\n" +
          "JSON to return:\n{\n \"hook\": [\"line one, max 24 letters\", \"line two, max 24 letters\"],\n \"part\": \"the number if said, else empty\",\n \"partSay\": \"the transcript word(s) where the part is said, or empty\",\n" +
          " \"facts\": [{\n  \"say\": \"the transcript word(s) where the fact's sentence starts\",\n  \"text\": \"max 44 letters\",\n  \"keySay\": \"the transcript word(s) where the number is said, or empty\",\n  \"key\": \"max 18 letters, or empty\"\n }]\n}\n" +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const G = Object.assign({}, QUIET, (o && o.format) || FORMATS[0]);
        const len = ed.length;
        const why = speech(words, len);
        /* 2026-12-19 (0.153.0 rule): every word the AI words for the screen must be said; numbers are checked where they
           are said (numsHeard), the other words anywhere in the talk (the shared keepSaid) */
        const BAG = T.saidBag ? T.saidBag(words) : null;
        const said = (t, a, b) => { const x = String(t == null ? "" : t).replace(NUM_RE, " ").replace(/\bone\b/gi, "1").trim(); return !x || !T.keepSaid || !!(a == null ? T.keepSaid(x, words, null, BAG) : T.keepSaid(x, words.slice(Math.max(0, a), b), null)); };   // a, b: said between these words
        if (why) throw new Error(why);
        if (!A || !Array.isArray(A.facts) || !A.facts.length) throw new Error("No fact was heard. Start with your question, then say each fact in one sentence, and try again.");

        // 1) each fact where its sentence starts, in order
        const F = [];
        let from = 0;
        A.facts.forEach((f) => {
          if (!f || F.length >= MAX_FACTS) return;
          const text = short(typeof f.text === "string" ? f.text : "", 44);
          const i = f.say ? findSaid(words, String(f.say), from) : -1;
          if (!text || i < 0 || words[i].s > len - 0.6) return;   // 2026-12-19: never a fact said after the video ends
          F.push({ i: i, t: words[i].s, text: cap1(text), key: short(typeof f.key === "string" || typeof f.key === "number" ? String(f.key) : "", 18), keySay: String(f.keySay || "").trim() });
          from = i + 1;
        });
        if (!F.length) throw new Error("No fact could be matched to what you said. Start with your question, then say each fact in one sentence, and try again.");
        let keys = 0;
        F.forEach((f, k) => {
          f.end = k + 1 < F.length ? F[k + 1].t - 0.05 : len;
          const stop = k + 1 < F.length ? F[k + 1].i : words.length;
          /* 2026-12-19: a number in the AI's words for the fact shows only when it is said in that fact; if not, the fact
             is the said words of its sentence. The chip's number must be said where the AI points (its keySay). */
          if (!numsHeard(words, f.text, f.i, stop) || !said(f.text, f.i, stop)) f.text = cap1(saidRun(words, f.i, stop, 44));
          f.keyAt = -1;
          if (keys < MAX_KEYS && f.key && f.keySay) {
            const j = findSaid(words, f.keySay, f.i);
            const n = norm(f.keySay).split(" ").filter(Boolean).length;
            if (j >= 0 && j < stop && words[j].s < f.end - 0.6 && numsHeard(words, f.key, j, Math.min(stop, j + n + 1)) && said(f.key, f.i, stop)) { f.keyAt = Math.max(words[j].s, f.t + 0.4); keys++; }
          }
        });

        const texts = [];
        const box = (o) => Object.assign({ font: FONT, weight: 700, color: WHITE, boxOn: true, boxColor: RED, boxOpacity: 1, boxRadius: 0.3,
          strokeW: 0, shadow: false, x: 0.5, animIn: "fade", animInLen: 0.2 }, o);
        // plain words: white with a thin black outline, no box
        const plain = (o) => Object.assign({ font: FONT, weight: 700, color: WHITE, boxOn: false, strokeColor: "#000000", strokeW: 0.08, shadow: false,
          x: 0.5, animIn: "fade", animInLen: 0.2 }, o);
        const pick = (c, k) => Array.isArray(c) ? c[k % c.length] : c;

        // 2) the opening line, from the start until the first fact (left out when the first fact comes right away),
        //    for its first seconds, or to the end
        let hook = (Array.isArray(A.hook) ? A.hook : [A.hook]).map((x) => short(typeof x === "string" ? x : "", 26)).filter(Boolean).slice(0, 2);
        // 2026-12-19: the opening line's numbers said there and its words said; else the said words of the opening, in two lines
        if (!numsHeard(words, hook.join(" "), 0, F[0].i + 1) || !hook.every((l) => said(l))) {
          const ws = saidRun(words, 0, F[0].i, 52).split(" ").filter(Boolean);
          hook = [];
          for (let k = Math.ceil(ws.length / 2), d = 0; d < ws.length; d++) {
            for (const c of [k - d, k + d]) { const a = ws.slice(0, c).join(" "), b = ws.slice(c).join(" "); if (!hook.length && c > 0 && a.length <= 26 && b.length <= 26) hook = b ? [a, b] : [a]; }
          }
        }
        hook = hook.map((l) => G.hCase === "upper" ? l.toUpperCase() : G.hCase === "lower" ? l.toLowerCase() : l);
        let hEnd = F[0].t - 0.1;
        if (G.hMax) hEnd = Math.min(hEnd, G.hMax);
        if (G.hStay) hEnd = len;
        let y = G.hY;
        if (G.hook !== "none" && hook.length && hEnd >= 1.0) {
          let px = G.hPx; while (px > (G.hPx >= 50 ? 40 : 30) && Math.max.apply(null, hook.map((l) => widthOf(l, px))) > MAXW) px -= 2;
          const boxed = G.hook === "box", h = boxed ? boxH(hook.length, px) : hook.length * px * LINE;
          const o = { text: hook.join("\n"), start: 0, dur: hEnd, size: U(px), y: (y + h / 2) / FH, animInLen: 0.15 };
          texts.push(boxed ? box(Object.assign(o, { color: G.hFg, boxColor: G.hBg })) : plain(o));
          y += h + 10;
        }
        // 3) "Part 3": under the opening line from the moment it is said (only if said before the first fact), or a small
        //    tag in the top left corner all the way through
        /* 2026-12-19: "Part 3" shows only when "part" and that very number are said (the number was the AI's: "Part 7634"),
           before the first fact */
        let part = String(A.part == null ? "" : A.part).replace(/[^0-9]/g, "").replace(/^0+/, "").slice(0, 4), p = -1;
        if (part) {
          for (let i = 0; i < Math.min(F[0].i, words.length - 1); i++) {
            if (norm(words[i].w) === "part" && gotNum(valuesAt(words, i + 1), +part)) { p = i; break; }
          }
          if (p < 0) part = "";
        }
        if (part && (G.part || G.corner)) {
          if (G.corner) {
            const ph = 40, t = "Part " + part;
            texts.push(box({ text: t, start: 0, dur: len, size: U(ph), boxColor: INK, boxOpacity: 0.85, x: (70 + widthOf(t, ph) / 2 + ph * 0.32) / FW, y: (150 + boxH(1, ph) / 2) / FH }));
          } else if (G.hook !== "none" && p >= 0 && words[p].s < hEnd - 0.5) {
            const ph = Math.min(44, G.hPx), h = boxH(1, ph);
            texts.push(box({ text: "Part " + part, start: words[p].s, dur: hEnd - words[p].s, size: U(ph), boxColor: G.partBg, y: (y + h / 2) / FH, animIn: "pop", animInLen: 0.2 }));
          }
        }

        // 4) per fact: its line (a box, plain words, or a line in a list that stays) and the number, when it is said
        F.forEach((f, k) => {
          if (!f.text) return;
          const label = G.fNum ? (k + 1) + ". " + f.text : f.text;
          let rh = 0;
          if (G.fact === "box" || G.fact === "plain") {
            const r = fitLines(label, G.fPx, MAXW, Math.min(40, G.fPx - 6));
            const boxed = G.fact === "box";
            rh = boxed ? boxH(r.lines.length, r.px) : r.lines.length * r.px * LINE;
            const o = { text: r.lines.join("\n"), start: f.t, dur: Math.max(0.5, f.end - f.t), size: U(r.px), y: (G.fY + rh / 2) / FH };
            texts.push(boxed ? box(Object.assign(o, { color: G.fFg, boxColor: pick(G.fBg, k), animIn: "pop", animInLen: 0.25 }))
              : plain(Object.assign(o, G.fColors ? { color: pick(G.fColors, k) } : {})));
          } else if (G.fact === "list") {
            const lp = G.fPx, step = Math.round(lp * LINE * 1.2), t = (k + 1) + ". " + f.text;
            let z = lp; while (z > 24 && widthOf(t, z) > MAXW) z -= 2;
            texts.push(plain({ text: t, start: f.t, dur: Math.max(0.5, len - f.t), size: U(z), y: (G.fY + k * step + lp * LINE / 2) / FH }));
          }
          if (f.keyAt < 0) return;
          if (G.key === "chip" && rh) {
            const kp = Math.min(48, G.fPx + 4), kh = boxH(1, kp), dark = G.kBg === "same";
            texts.push(box({ text: f.key, start: f.keyAt, dur: Math.max(0.4, f.end - f.keyAt), size: U(kp), color: dark ? WHITE : INK, boxColor: dark ? pick(G.fBg, k) : G.kBg,
              y: (G.fY + rh + 10 + kh / 2) / FH, animInLen: 0.2 }));
          } else if (G.key === "big") {
            const kp = 76, d = Math.min(2.5, f.end - f.keyAt);
            let z = kp; while (z > 40 && widthOf(f.key, z) > 560) z -= 2;
            if (d >= 0.6) texts.push(plain({ text: f.key, start: f.keyAt, dur: d, size: U(z), weight: 800, strokeW: 0.06, x: (FW - 70 - widthOf(f.key, z, 800) / 2) / FW, y: 0.5, animIn: "pop", animInLen: 0.2 }));
          }
        });

        // 5) the punch-in: on each fact the clip eases (0.3 s) in to 1.07, out to 1, in again ...
        const zoom = [[0, 1, "linear"]];
        let prev = 1;
        if (G.zoom) F.forEach((f, k) => {
          const to = k % 2 === 0 ? 1.07 : 1, s = Math.max(0.01, f.t);
          zoom.push([s, prev, "out"], [s + 0.3, to, "linear"]);
          prev = to;
        });

        return {
          clip: G.zoom ? { zoom: 1, kf: { zoom: zoom } } : {},
          texts: texts,
          sfx: [],
          captions: { style: (o && o.capStyle) || G.cap, y: G.capY },
          summary: (part ? "Part " + part + ", " : "") + F.length + (F.length === 1 ? " fact: " : " facts: ") + F.map((f) => f.text).join("; ")
        };
      }
    });
    return true;
  }
  if (!start()) {
    // the template list may load after this file: try again once the page is ready
    const again = () => { if (!start()) setTimeout(start, 300); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", again); else setTimeout(again, 0);
  }
})();
