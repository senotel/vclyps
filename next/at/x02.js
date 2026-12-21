/* ═══════════════════════════════════════════════════════════
   next/at/x02.js: Chair chat reveal (auto template reveal-chair)
   Made from the wave-2 template X02 in ethlenos-dev (NO UPLOAD/autotemplate, nw_x02.py on the shared reveal
   engine nw_reveal.py, from real barber and salon makeover videos).

   One video of a client in the chair: you ask what they want, they answer, you do the work, then you show them
   ("turn around", "let's see it") and they react. Calm by design: your video fills the frame and the only things
   added are
     - a small white BEFORE tag top-left for the first 2 seconds
     - what the client asked for, in quotes, near the top, from the moment they say it until the reveal
     - at the reveal: a quick push-in on the video that settles, a quiet whoosh and a small AFTER tag
     - your closing question ("Rate it one to ten?") on a small white card, only if you ask one
     - big captions, the spoken word green, a little below the middle
   Everything is plain editor texts and the clip's own keyframes, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const clamp = T.clamp, norm = T.norm;
  const findSaid = T._findSaid;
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
  const WHITE = "#ffffff", INK = "#141418";
  const PAD = 56, TAG_Y = 172, QUOTE_Y = 320, MAX_WANT_WORDS = 10;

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
  // the small white tag top-left (BEFORE / AFTER)
  function tag(word, start, dur) {
    const px = 34, w = widthOf(word, px) + px * 1.3;
    return text({ text: word, start: start, dur: dur, size: U(px), color: INK, strokeW: 0, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.5,
      x: (PAD + w / 2) / FW, y: TAG_Y / FH, animIn: "fade", animInLen: 0.15 });
  }

  /* Can these words carry the template? Too few for the video's length (talking well under ~1.2 words a second), or
     the same few words over and over (song lyrics: the speech model hears words in music) means no. */
  function speechProblem(words, len) {
    const toks = words.map((w) => norm(w.w)).filter(Boolean);
    if (!len || toks.length < 6 || toks.length / len < 1.2) return "few";
    let same = 0; for (let i = 1; i < toks.length; i++) if (toks[i] === toks[i - 1]) same++;
    const grams = [], cnt = {};
    for (let i = 0; i + 2 < toks.length; i++) { const g = toks[i] + " " + toks[i + 1] + " " + toks[i + 2]; grams.push(g); cnt[g] = (cnt[g] || 0) + 1; }
    const rep = grams.filter((g) => cnt[g] >= 3).length / Math.max(1, grams.length);
    if (same / Math.max(1, toks.length - 1) > 0.2 || rep > 0.3) return "music";
    return "";
  }
  const SAY_IT = "This template follows what you say. Talk with your client on camera (what they want, then the reveal), then try again.";

  // the index just past a phrase said at word i (the phrase may be one word of the transcript holding two)
  function endOf(words, i, phrase) {
    const want = norm(phrase);
    let s = "";
    for (let k = i; k < Math.min(words.length, i + 14); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
    return Math.min(words.length - 1, i);
  }

  /* 0.128.0 formats: more looks of the same chair video, each copied from one real barber or salon video (or made
     plain). FORMATS[0] is the look this template always had. Places are pixels on the 1080 x 1920 frame.
     tags:   BEFORE / AFTER tags top-left (first look) or not
     want:   quote = the ask in quotes near the top (first look) / corner = in quotes top-right, smaller / chip = a small
             white chip at the top for 3 seconds / tab = a small white chip top-right, in capitals, until the reveal /
             italic = a soft italic line low in the frame, and the client's first words after the reveal the same way / none
     question: card = the closing question on a white card (first look) / plain = small white words, no card / none
     zoom / whoosh: the push-in and the quiet whoosh at the reveal; cap / capY: the caption style and height */
  const ITALIC = "Cormorant Garamond";
  const FORMATS = [
    { id: "classic", name: "Ask in quotes", ref: "https://www.tiktok.com/@nguyensteadycutting/video/7351844024484891946",
      tags: true, want: "quote", question: "card", zoom: true, whoosh: true, cap: "hustle-green", capY: 0.615 },
    { id: "quote-corner", name: "Quote top-right", ref: "https://www.tiktok.com/@nguyensteadycutting/video/7478738601128267051",
      tags: false, want: "corner", question: "none", zoom: false, whoosh: false, cap: "classic", capY: 0.72 },
    { id: "small-captions", name: "Small captions", ref: "https://www.tiktok.com/@vicblends/video/7596062115115388190",
      tags: false, want: "none", question: "none", zoom: false, whoosh: false, cap: "minimal", capY: 0.55 },
    { id: "top-chip", name: "Chip on top", ref: "https://www.tiktok.com/@sharon.simplyinsane/video/7337374634695953710",
      tags: false, want: "chip", question: "none", zoom: false, whoosh: false, cap: "minimal", capY: 0.17 },
    { id: "plain-question", name: "Plain question", ref: "https://www.tiktok.com/@sharon.simplyinsane/video/7442005206520401195",
      // RA-6 2026-12-14: the reference's small captions sit under the faces, about two thirds down (were 42%, over them)
      tags: false, want: "none", question: "plain", zoom: false, whoosh: false, cap: "minimal", capY: 0.64 },
    { id: "italic-line", name: "Italic line", ref: "https://www.tiktok.com/@queenstouchexperiencellc/video/7350719699354799406",
      tags: false, want: "italic", question: "none", zoom: false, whoosh: false, cap: "minimal", capY: 0.25 },
    { id: "corner-tab", name: "Corner tab", ref: "https://www.tiktok.com/@barberdreamsbyriggs/video/7376702614202797355",
      tags: false, want: "tab", question: "none", zoom: false, whoosh: false, cap: "karaoke", capY: 0.62 },
    { id: "one-word", name: "One word", ref: "https://www.tiktok.com/@cam_barber/video/7628395694860078350",
      tags: false, want: "none", question: "none", zoom: false, whoosh: false, cap: "one-word", capY: 0.6 },
    { id: "low-captions", name: "Low captions", ref: "https://www.tiktok.com/@imtorielyse/video/7493754675959926062",
      tags: false, want: "none", question: "none", zoom: false, whoosh: false, cap: "classic", capY: 0.78 },
    { id: "big-caps", name: "Big capitals", ref: "https://www.tiktok.com/@torresimagebarbershop_/video/7473248668301184298",
      tags: false, want: "none", question: "none", zoom: true, whoosh: false, cap: "punch", capY: 0.66 },
    { id: "tags-only", name: "Before and after tags", ref: "made",
      tags: true, want: "none", question: "none", zoom: false, whoosh: false, cap: "classic", capY: 0.72 }
  ];

  T.add({
    id: "reveal-chair", name: "Chair chat reveal", lane: "change", look: "talk",
    about: "A client makeover in one video. What they asked for stays up in quotes while you work, then the reveal gets a quick push-in and a small AFTER tag as they see it.",
    steps: ["Film the client in the chair: ask what they want, do the work, then show them the result", "Ethlenos listens for what they ask for and for your reveal words", "Their ask shows in quotes until the reveal. You can change any of it after"],
    needs: [
      { id: "one", say: "One video, from the chat in the chair to their reaction (join your clips first if you filmed several)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Ask what they want and keep their answer in. Say \"turn around\" or \"let's see it\" right before you show them. Ask your client before you post", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/x02.mp4",
    poster: "next/at/x02.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Chair chat reveal\". A barber, stylist, nail tech or makeup artist films one video of a client: they ask what the client wants, the client answers, the work is done, then the client is shown the result and reacts. What the client asked for shows in quotes near the top from when it is said until the reveal; at the reveal the video pushes in and a small AFTER tag shows; a closing question the creator asks (\"rate it\") shows on a small card.\n" +
        "RULES: only what is actually said. Every \"say\" is the transcript word(s) copied exactly as written (even misheard), in spoken order. \"want\" is the client's own words for what they want, 3 to 10 words, the heart of the ask (e.g. \"shorter on the sides, keep the length on top\"); leave it empty if they never say it. \"reveal\" is the word(s) the creator says right before the client sees the result (e.g. turn around, let's see it, are you ready, three two one); empty if there are none. \"reaction\" is the client's first words after seeing it. \"question\" only if the creator asks the viewers or the client to rate or judge it after the reveal: its \"say\" is where it starts and its \"text\" is the question as said, max 26 letters (numbers may be written as digits). If the transcript is song lyrics or not a conversation at all, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"want\": {\"say\": \"\"},\n \"reveal\": {\"say\": \"\"},\n \"reaction\": {\"say\": \"\"},\n \"question\": {\"say\": \"\", \"text\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      const len = ed.length;
      const sp = speechProblem(words, len);
      if (sp === "music") throw new Error("This sounds like music rather than talking. " + SAY_IT);
      if (sp) throw new Error(SAY_IT);
      if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      const sayOf = (k) => String((A[k] && A[k].say) || "").trim();

      // 1) the client's ask (shown only if it is short and comes before the reveal)
      const want = sayOf("want");
      let wi = want ? findSaid(words, want, 0) : -1;
      const wantN = norm(want).split(" ").filter(Boolean).length;
      if (wantN > MAX_WANT_WORDS) wi = -1;

      // 2) the reveal: just after the reveal words (in the last three quarters, after the ask); else just before the reaction
      const after = wi >= 0 ? endOf(words, wi, want) + 1 : 0;
      const lateFrom = (() => { let i = after; while (i < words.length && words[i].s < 0.25 * len) i++; return i; })();
      let tr = -1, how = "";
      const rv = sayOf("reveal");
      if (rv) {
        let ri = findSaid(words, rv, lateFrom); if (ri < 0) ri = findSaid(words, rv, after);
        if (ri >= 0) { tr = words[endOf(words, ri, rv)].e + 0.2; how = "your reveal words"; }
      }
      const re = sayOf("reaction");
      if (tr < 0 && re) {
        const ji = findSaid(words, re, lateFrom);
        if (ji >= 0) { tr = Math.max(words[Math.max(0, after - 1)] ? words[Math.max(0, after - 1)].e : 0, words[ji].s - 0.8); how = "the reaction"; }
      }
      if (tr < 0) throw new Error("The reveal wasn't heard. Say \"turn around\" or \"let's see it\" right before you show the result, then try again.");
      tr = clamp(tr, 1, Math.max(1, len - 1));

      const texts = [], sfx = [];
      // 3) BEFORE, top-left, the first 2 seconds (the 'before' is in frame 1)
      const bEnd = Math.min(2.2, tr - 0.3);
      if (F.tags && bEnd > 0.8) texts.push(tag("BEFORE", 0, bEnd));

      // 4) the ask, in quotes, from when it is said until the reveal: the transcript's own words
      let wantText = "";
      if (wi >= 0 && words[wi].s < tr - 1) {
        const last = endOf(words, wi, want);
        wantText = words.slice(wi, last + 1).map((w) => String(w.w).trim()).join(" ").replace(/^[\s,.!?;:]+|[\s,.!?;:]+$/g, "");
        const from = words[wi].s, untilReveal = Math.max(0.5, tr - 0.15 - from);
        if (wantText && F.want === "quote") {
          const W2 = wrap2("“" + wantText + "”", 60, FW - 2 * PAD - 40, 40);
          const lh = W2.px * 1.18;
          texts.push(text({ text: W2.lines.join("\n"), start: from, dur: untilReveal, size: U(W2.px), strokeW: 0.1,
            x: 0.5, y: (QUOTE_Y + (lh * W2.lines.length) / 2) / FH, animIn: "fade", animInLen: 0.2 }));
        } else if (wantText && F.want === "corner") {
          // the quote stays up in the top-right corner until the reveal, as a note over the before
          const W2 = wrap2("“" + wantText + "”", 52, 560, 36), lh = W2.px * 1.18;
          const w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px)));
          texts.push(text({ text: W2.lines.join("\n"), start: from, dur: untilReveal, size: U(W2.px), strokeW: 0.1,
            x: (FW - PAD - w / 2) / FW, y: (260 + (lh * W2.lines.length) / 2) / FH, animIn: "fade", animInLen: 0.2 }));
        } else if (wantText && F.want === "chip") {
          // RA-6 2026-12-14: a little bigger, as in the reference's top chip (34 px read as fine print on a phone)
          const W2 = wrap2(wantText, 42, 820, 30, { weight: 600 });
          texts.push(text({ text: W2.lines.join("\n"), start: from, dur: Math.min(3, untilReveal), size: U(W2.px), weight: 600, color: INK, strokeW: 0,
            boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.25, x: 0.5, y: 220 / FH, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }));
        } else if (wantText && F.want === "tab") {
          // RA-6 2026-12-14: bigger, as in the reference (its tab letters are about twice the 34 px they were; too small on a phone)
          const up = wantText.toUpperCase(), W2 = wrap2(up, 46, 640, 32, { weight: 700 });
          const w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px, 700))) + W2.px * 1.2;
          texts.push(text({ text: W2.lines.join("\n"), start: from, dur: untilReveal, size: U(W2.px), weight: 700, color: INK, strokeW: 0,
            boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.15, x: (FW - PAD - w / 2) / FW, y: 220 / FH, animIn: "fade", animInLen: 0.15 }));
        } else if (wantText && F.want === "italic") {
          const look = { font: ITALIC, weight: 700, italic: true };
          const W2 = wrap2(wantText, 66, FW - 2 * PAD - 80, 44, look);
          texts.push(text(Object.assign({ text: W2.lines.join("\n"), start: from, dur: untilReveal, size: U(W2.px), strokeW: 0, shadow: true, shOpacity: 0.7, shBlur: 0.3,
            x: 0.5, y: 1160 / FH, animIn: "fade", animInLen: 0.3, animOut: "fade", animOutLen: 0.2 }, look)));
        }
      }
      // the italic look also writes the client's first words after the reveal, the same way
      if (F.want === "italic") {
        const re2 = sayOf("reaction");
        let from = 0; while (from < words.length && words[from].s < tr - 0.5) from++;
        const ji = re2 && norm(re2).split(" ").length <= 8 ? findSaid(words, re2, from) : -1;
        if (ji >= 0 && words[ji].s < len - 0.8) {
          const jj = endOf(words, ji, re2);
          const said = words.slice(ji, jj + 1).map((w) => String(w.w).trim()).join(" ").replace(/^[\s,.!?;:]+|[\s,.!?;:]+$/g, "");
          const look = { font: ITALIC, weight: 700, italic: true };
          const W2 = wrap2(said, 66, FW - 2 * PAD - 80, 44, look);
          if (said) texts.push(text(Object.assign({ text: W2.lines.join("\n"), start: words[ji].s, dur: Math.min(3, len - words[ji].s), size: U(W2.px), strokeW: 0,
            shadow: true, shOpacity: 0.7, shBlur: 0.3, x: 0.5, y: 1160 / FH, animIn: "fade", animInLen: 0.3 }, look)));
        }
      }

      // 5) the reveal: AFTER, a quiet whoosh and the push-in on the video (the clip's own zoom keyframes)
      if (F.tags) texts.push(tag("AFTER", tr, Math.min(2.2, len - tr)));
      if (F.whoosh && ed.hasSound("whoosh")) sfx.push({ name: "whoosh", start: Math.max(0, tr - 0.12), gain: 0.3, why: "the reveal" });
      const zoom = [[0, 1, "linear"], [tr, 1, "out"], [Math.min(len, tr + 0.3), 1.08, "linear"], [Math.min(len, tr + 2.8), 1.04, "linear"]];

      // 6) the closing question on a white card, only if it is said after the reveal
      let q = "";
      const qs = A.question && String(A.question.say || "").trim();
      let qt = A.question && typeof A.question.text === "string" ? A.question.text.replace(/\s+/g, " ").trim() : "";
      if (qs && qt && F.question !== "none") {
        let from = 0; while (from < words.length && words[from].s < tr - 0.5) from++;
        const qi = findSaid(words, qs, from);
        /* 2026-12-19: the card holds the question as said. The AI's text stands only when every word and number of it is
           said where it is asked ("Rate it 1 to 10?" for "rate it one to ten"); else the said words, cut at a word */
        if (qi >= 0) {
          const stop = Math.min(words.length, qi + 14), heard = new Set(words.slice(qi, stop).map((w) => norm(w.w)).join(" ").split(" "));
          const ok = numsHeard(words, qt, qi, stop) && norm(qt.replace(NUM_RE, " ")).split(" ").filter(Boolean).every((x) => heard.has(x));
          // up to 32 letters (the prompt asks for 26; a question cut short reads worse than a slightly long one)
          if (!ok) qt = saidRun(words, qi, stop, 32);
          else if (qt.length > 32) { const c = qt.slice(0, 33), sp = c.lastIndexOf(" "); qt = sp > 0 ? c.slice(0, sp).replace(/[\s,;:-]+$/, "").replace(/\s+(out|of|to|a|an|the|and|or|it)$/i, "").replace(/\s+(out|of|to|a|an|the|and|or|it)$/i, "") : ""; }
          if (qt && !ok && /\b(what|how|who|would|do|does|is|are|can|rate|which)\b/i.test(qt) && !/[?!.]$/.test(qt)) qt += "?";
        }
        if (qt && qi >= 0 && words[qi].s < len - 0.6) {
          q = qt;
          if (F.question === "plain") texts.push(text({ text: qt, start: words[qi].s, dur: len - words[qi].s, size: U(46), weight: 700, strokeW: 0.08,
            x: 0.5, y: (QUOTE_Y + 40) / FH, animIn: "fade", animInLen: 0.25 }));
          else texts.push(text({ text: qt, start: words[qi].s, dur: len - words[qi].s, size: U(50), color: INK, strokeW: 0, boxOn: true, boxColor: WHITE, boxOpacity: 0.98, boxRadius: 0.3,
            x: 0.5, y: (QUOTE_Y + 70) / FH, animIn: "pop", animInLen: 0.25 }));
        }
      }

      return {
        clip: F.zoom ? { zoom: 1, kf: { zoom: zoom } } : {},
        texts: texts,
        sfx: sfx,
        captions: { style: (o && o.capStyle) || F.cap, y: F.capY },
        summary: "Reveal at " + tr.toFixed(1) + " s (" + how + ")" + (wantText && F.want !== "none" ? ", their ask on screen" : "") + (q ? ", closing question \"" + q + "\"" : "")
      };
    }
  });
})();
