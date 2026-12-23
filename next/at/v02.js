/* ═══════════════════════════════════════════════════════════
   next/at/v02.js: Honest unboxing (auto template review-unboxing)
   Made from wave-3 research RA #8 in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3, V02-honest-unboxing),
   from real unboxings that end on one spoken verdict: a jewellery owner ordering from her own shop under a fake
   name, a customer opening a ring, a designer opening the copy of her own dress, a bakery's taste test, a crystal
   seller reading out a mystery box.

   One talking video of the owner (or a customer) opening one order and saying what they think piece by piece.
   Goal: convert. The hook is the said setup ("I ordered from my own shop under a fake name"); each piece is the
   reason to keep watching; the payoff is the verdict, in the creator's own words. There is never a made-up rating:
   if no verdict is heard, the template says so and stops.
   Calm by design, as the real ones are: the video fills the frame and only these may be added, per look:
     - the setup line as said, for the first seconds (a small serif line, a plain title or a soft dark box)
     - each piece named, from the words said there, up to 5
     - the verdict as said, held to the end (serif, big, a white card or a box), with a slow push-in
     - sentence captions, kept off while a line on screen says the same words
     - the verdict first: the moment it is said, moved to the start, then the whole unboxing
   Owner rule (0.136.0): every word on screen is copied from the transcript and checked here; nothing is typed in.
   Everything is plain editor texts, clips and their zoom keyframes, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const clamp = T.clamp, norm = T.norm, findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter", SERIF = "Playfair Display";
  const WHITE = "#ffffff", INK = "#16161a";
  const PAD = 64, MAX_PIECES = 5, SETUP_WORDS = 16, VERDICT_WORDS = 16, LABEL_LEN = 18, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Talk as you open it: why you're opening it, each piece as it comes out, and what you honestly think at the end. Then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NO_VERDICT = "Your verdict wasn't heard. End by saying what you honestly think of it (\"honestly, I love it\"), then try again.";

  let ctx = null;
  function widthOf(text, px, weight, font) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
    return ctx.measureText(String(text)).width;
  }
  // a line into at most `most` lines (2 unless said) no wider than maxW: the fewest lines, balanced, at the biggest size
  // from px down to min; null when it can't fit (the caller then shows nothing rather than a line cut off)
  function wrap(text, px, maxW, min, weight, font, most) {
    const ws = String(text).split(" ").filter(Boolean), M = Math.min(most || 2, ws.length);
    const wd = (t, z) => widthOf(t, z, weight, font);
    const split = (n, z) => {
      if (n === 1) return { m: wd(ws.join(" "), z), lines: [ws.join(" ")] };
      let best = null;
      const go = (from, left, acc) => {
        if (left === 1) {
          const lines = acc.concat([ws.slice(from).join(" ")]), m = Math.max.apply(null, lines.map((x) => wd(x, z)));
          if (!best || m < best.m) best = { m: m, lines: lines };
          return;
        }
        for (let k = from + 1; ws.length - k >= left - 1; k++) go(k, left - 1, acc.concat([ws.slice(from, k).join(" ")]));
      };
      go(0, n, []);
      return best;
    };
    for (let z = px; z >= min; z -= 2) for (let n = 1; n <= M; n++) { const b = split(n, z); if (b && b.m <= maxW) return { lines: b.lines, px: z }; }
    return null;
  }
  function text(o) {
    return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: false,
      x: 0.5, y: 0.5, lineH: 1.15, animIn: "fade", animInLen: 0.2 }, o);
  }

  // Can these words carry the template? The shared check (next/at/_speech.js) when the app has it, else the same sums.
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

  function endOf(words, i, phrase) {
    const want = norm(phrase);
    let s = "";
    for (let k = i; k < Math.min(words.length, i + 40); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
    return Math.min(words.length - 1, i);
  }
  const wEnd = (w) => (w.e != null && w.e > w.s ? w.e : w.s + 0.3);
  function heard(words, i, j) {
    const s = words.slice(i, j + 1).map((w) => String(w.w).trim()).join(" ").replace(/\s+/g, " ").replace(/^[\s,.!?;:…-]+|[\s,;:…-]+$/g, "");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  // a said line too long for the screen: its first clause when that is 3 to `max` words, else nothing
  function firstClause(words, i, j, max) {
    if (j - i + 1 <= max) return j;
    for (let k = Math.min(j, i + max - 1); k >= i + 2; k--) if (/[,.!?;:]$/.test(String(words[k].w).trim())) return k;
    return -1;
  }
  // the verdict too long for the screen: its LAST clause (the verdict is how it ends), 2 to `max` words, else nothing
  function lastClause(words, i, j, max) {
    if (j - i + 1 <= max) return i;
    for (let k = Math.max(i + 1, j - max + 1); k <= j - 1; k++) if (/[,.!?;:]$/.test(String(words[k - 1].w).trim())) return k;
    return -1;
  }
  function labelOk(label, words, i, j) {
    const near = new Set(words.slice(i, Math.min(words.length, j + 9)).map((w) => norm(w.w).replace(/s$/, "")));
    const ws = norm(label).split(" ").filter(Boolean).map((w) => w.replace(/s$/, ""));
    return ws.length > 0 && ws.length <= 3 && ws.every((w) => near.has(w));
  }
  function labelHeard(label, words, i, j) {
    const want = norm(label).split(" ").filter(Boolean);
    for (let k = i; k <= Math.min(words.length - 1, j + 8); k++) {
      let ok = true;
      for (let m = 0; m < want.length; m++) if (!words[k + m] || norm(words[k + m].w).replace(/s$/, "") !== want[m].replace(/s$/, "")) { ok = false; break; }
      if (ok) return { text: heard(words, k, k + want.length - 1), s: words[k].s, e: wEnd(words[k + want.length - 1]) };
    }
    return null;
  }

  /* Looks: the same answer drawn the way one real unboxing draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/wave3/V02-honest-unboxing/FORMATS.md). formats[0] is the first look. What build() reads:
       setup   "serif" (a small serif line at the top) | "title" (a plain white two-line title, held until the first
               piece) | "box" (a soft dark box) | "none";  setupY its middle (px)
       piece   "chip" (a small white chip low-left) | "serif" (a small serif word low-left) | "none"
       verdict "serif" | "big" | "card" (dark words on a white card) | "box" | "none": the verdict as said, to the end;
               verdictY its middle (px)
       push    a slow push-in from the verdict to the end
       first   "verdict": the verdict, with its sound, moved to the start, then the whole unboxing
       quietEnd  no captions after the verdict (the last seconds are only the piece)
       cap, capY  captions (the creator's own pick wins), "" = none */
  const FORMATS = [
    { id: "secret-shopper", name: "Serif lines", ref: "https://www.tiktok.com/@shopgirlscrew/video/7359004106851224878",
      setup: "serif", setupY: 250, piece: "none", verdict: "serif", verdictY: 560, push: true, cap: "documentary", capY: 0.14 },
    { id: "slow-reveal", name: "Title on top", ref: "https://www.tiktok.com/@thepromiseringco/video/7334780002703035680",
      setup: "title", setupY: 220, piece: "none", verdict: "none", push: false, quietEnd: true, cap: "classic", capY: 0.45 },
    { id: "copy-check", name: "Upper captions", ref: "https://www.tiktok.com/@aym.studio/video/7481655193365417238",
      setup: "none", piece: "none", verdict: "none", push: true, cap: "classic", capY: 0.2 },
    { id: "verdict-word", name: "Big verdict", ref: "https://www.tiktok.com/@brookibakehouse/video/7495556478359604496",
      setup: "none", piece: "none", verdict: "big", verdictY: 470, push: true, cap: "" },
    { id: "read-out", name: "Middle captions", ref: "https://www.tiktok.com/@new9_crystal/video/7496505389798772014",
      setup: "none", piece: "none", verdict: "none", push: false, cap: "classic", capY: 0.52 },
    { id: "verdict-first", name: "Verdict first", ref: "https://www.tiktok.com/@shopgirlscrew/video/7359004106851224878",
      setup: "none", piece: "none", verdict: "none", first: "verdict", push: false, cap: "classic", capY: 0.68 },
    { id: "piece-chips", name: "Piece chips", ref: "made",
      setup: "none", piece: "chip", verdict: "card", verdictY: 860, push: false, cap: "classic", capY: 0.68 },
    { id: "quiet-end", name: "Quiet ending", ref: "https://www.tiktok.com/@thepromiseringco/video/7334780002703035680",
      setup: "none", piece: "none", verdict: "none", push: true, quietEnd: true, cap: "classic", capY: 0.62 },
    { id: "serif-pieces", name: "Serif pieces", ref: "https://www.tiktok.com/@shopgirlscrew/video/7359004106851224878",
      setup: "serif", setupY: 250, piece: "serif", verdict: "serif", verdictY: 560, push: false, cap: "" },
    { id: "dark-boxes", name: "Dark boxes", ref: "made",
      setup: "box", setupY: 384, piece: "none", verdict: "box", verdictY: 384, push: true, cap: "subtitle", capY: 0.2 },
    { id: "low-captions", name: "Low captions", ref: "https://www.tiktok.com/@new9_crystal/video/7496505389798772014",
      setup: "none", piece: "none", verdict: "none", push: false, cap: "classic", capY: 0.72 }
  ];
  const QUIET = { setup: "none", setupY: 250, piece: "none", verdict: "none", verdictY: 820, push: false, first: "", quietEnd: false, cap: "", capY: 0.7 };

  T.add({
    id: "review-unboxing", name: "Honest unboxing", lane: "review", look: "talk",
    about: "You open one order on camera and say what you think of each piece. Your setup opens it, and it ends on your own honest verdict, word for word.",
    steps: ["Film yourself opening one order and talk as you go: why you're opening it, each piece as it comes out, your honest verdict at the end", "Ethlenos finds your setup, each piece and your verdict in what you said", "Every word on screen is your own; no ratings are added. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you opening one order and talking (one take is best)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 10 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Start with why you're opening it (\"I ordered from my own shop under a fake name\"), name each piece as it comes out, and end with what you honestly think, in your own words", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/v02.mp4?v=w3",
    poster: "next/at/v02.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Honest unboxing\". A shop owner or a customer opens one order on camera, says why they are opening it, names each piece as it comes out and says what they think, and ends with one clear verdict in their own words.\n" +
        "RULES: only what is actually said. Every \"say\" is the transcript words copied exactly as written (even misheard), in spoken order, never reworded. " +
        "\"setup\" is the first sentence that says what is being opened or why (e.g. \"I ordered from my own shop under a fake name\"); empty if none. " +
        "\"pieces\" are up to 5 things that come out of the box, in the order said: \"say\" is the words where that piece starts (e.g. \"then the little serum bottle\") and \"label\" is 1 to 3 of those same words that name it, max 18 letters (e.g. \"Serum bottle\"); never a word not said there, and never a filler (um, uh). " +
        "\"verdict\" is the sentence near the end where they say what they honestly think of it overall (e.g. \"honestly, I love it\", \"the comparison is crazy\", \"we have to pack these better\"), copied exactly; empty if they never give one. Never write a score, a rating or a word they did not say. " +
        "If the transcript is song lyrics or not someone talking while opening something, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"setup\": {\"say\": \"\"},\n \"pieces\": [{\"label\": \"\", \"say\": \"\"}],\n \"verdict\": {\"say\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      o = o || {};
      const F = Object.assign({}, QUIET, o.format && typeof o.format === "object" ? o.format : FORMATS[0]);
      const len = +ed.length || 0;
      words = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s)).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) ? +w.e : +w.s + 0.3 }))
        .filter((w) => w.s >= 0 && w.s < Math.max(len, 0.1)).sort((a, b) => a.s - b.s);
      if (len < 5) throw new Error("This video is too short. Film at least 10 seconds of you opening it, then try again.");
      const sp = speechProblem(words, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || Array.isArray(A) || A.notTalk) throw new Error(SAY_IT);
      const str = (x) => (x && typeof x === "object" ? String(x.say == null ? "" : x.say) : typeof x === "string" ? x : "").replace(/\s+/g, " ").trim();
      const firstAt = (t) => { let i = 0; while (i < words.length && words[i].s < t) i++; return i; };

      // 1) the verdict first: it must be heard, in the second half, or there is no video (never a made-up rating)
      const vd = str(A.verdict);
      let vi = vd ? findSaid(words, vd, firstAt(len * 0.45)) : -1;
      if (vi < 0 && vd) { const k = findSaid(words, vd, firstAt(len * 0.3)); if (k >= 0) vi = k; }
      if (vi < 0) throw new Error(NO_VERDICT);
      const vjAll = endOf(words, vi, vd);
      const vi2 = lastClause(words, vi, vjAll, VERDICT_WORDS);
      const verdict = { s: words[vi].s, e: wEnd(words[vjAll]), text: vi2 >= 0 ? heard(words, vi2, vjAll) : "", ts: vi2 >= 0 ? words[vi2].s : words[vi].s };

      // 2) the setup: the first sentence, in the first 6 seconds of talking
      const t0 = words[0].s;
      let setup = null;
      const su = str(A.setup);
      const si = su ? findSaid(words, su, 0) : -1;
      if (si >= 0 && words[si].s <= t0 + 6 && words[si].s < verdict.s) {
        const sj = firstClause(words, si, Math.min(endOf(words, si, su), vi - 1), SETUP_WORDS);
        if (sj >= si) setup = { i: si, j: sj, s: words[si].s, e: wEnd(words[sj]), text: heard(words, si, sj) };
      }

      // 3) the pieces, in spoken order, before the verdict; each label made of the words said there
      const pieces = [];
      let from = setup ? setup.j + 1 : 0;
      (Array.isArray(A.pieces) ? A.pieces : []).slice(0, MAX_PIECES + 3).forEach((p) => {
        if (pieces.length >= MAX_PIECES || !p || typeof p !== "object") return;
        const say = str(p), lab = String(p.label == null ? "" : p.label).replace(/\s+/g, " ").trim();
        const i = say ? findSaid(words, say, from) : -1;
        if (i < 0 || i >= vi) return;
        const j = endOf(words, i, say);
        from = i + 1;
        if (pieces.length && words[i].s - pieces[pieces.length - 1].s < 1.5) return;
        const lh = lab && lab.length <= LABEL_LEN && labelOk(lab, words, i, j) ? labelHeard(lab, words, i, j) : null;
        let label = lh ? lh.text : "";
        if (label && /^(um+|uh+|er+|so|okay|ok)$/i.test(norm(label))) label = "";
        pieces.push({ s: words[i].s, label: label.replace(/[.!?,;:]+$/, ""), said: lh });
      });

      // 4) the cut: the quiet lead-in before the first word goes; the verdict-first look opens on the verdict
      const vid = (ed.media || []).find((x) => x && x.type === "video" && Math.abs((+x.duration || 0) - len) < 0.6) || (ed.media || []).find((x) => x && x.type === "video");
      // the edit starts on the setup (a stumble or an "um" before it goes), else just before the first word
      const cutTo = setup && setup.i <= 8 ? setup : null;   // more than a few words before it: they were meant, so they stay
      const s0 = cutTo ? cutTo.s : t0, prevEnd = cutTo && cutTo.i > 0 ? wEnd(words[cutTo.i - 1]) : 0;
      const a0 = s0 > 0.6 ? Math.min(s0, Math.max(0, s0 - 0.2, prevEnd + 0.02)) : 0;
      let lead = 0, opener = null;
      if (F.first === "verdict" && vid) {
        const oa = Math.max(0, verdict.ts - 0.15);
        let ob = Math.min(len, verdict.e + 0.35);
        // re-audit 2026-12-22: the whole video is read again after this, so this read must not stop just short of the
        // file's end (the fast export aborts then, app-hunt B15): at the very end, or 0.6 s before it
        if (len - ob < 0.6) ob = len;
        if (ob - oa >= 0.8 && ob - oa <= 7) { opener = { mediaId: vid.id, in: oa, out: ob }; lead = ob - oa; }
      }
      const edit = (t) => lead + Math.max(0, t - a0);
      const END = edit(len);

      const texts = [], skip = [];
      const show = (o2, st, en) => { if (en - st >= 0.4) texts.push(text(Object.assign({}, o2, { start: st, dur: en - st }))); return { s: st, e: en }; };

      // 5) the setup line
      let setupShown = "";
      if (setup && F.setup !== "none") {
        let end = Math.max(setup.e + 0.6, setup.s + 3);
        if (F.setup === "title") end = Math.max(end, Math.min(pieces.length ? pieces[0].s - 0.1 : setup.e + 4, setup.s + 10));
        end = Math.min(end, verdict.s - 0.3);
        let o2 = null;
        if (F.setup === "serif") {
          const W = wrap(setup.text, 56, FW - 2 * PAD - 120, 42, 600, SERIF, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), font: SERIF, weight: 600, strokeW: 0.04, shadow: true, shOpacity: 0.55, shBlur: 0.3, y: F.setupY / FH };
        } else if (F.setup === "title") {
          const W = wrap(setup.text, 60, FW - 2 * PAD - 120, 44, 700, FONT, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, strokeW: 0.06, shadow: true, shOpacity: 0.5, shBlur: 0.3, y: F.setupY / FH };
        } else if (F.setup === "box") {
          const W = wrap(setup.text, 58, FW - 2 * PAD - 100, 42, 700, FONT, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, boxOn: true, boxColor: "#000000", boxOpacity: 0.62, boxRadius: 0.2, y: F.setupY / FH };
        }
        if (o2 && end - setup.s >= 1) { skip.push(show(Object.assign(o2, { animOut: "fade", animOutLen: 0.25 }), edit(setup.s), edit(end))); setupShown = setup.text; }
      }

      // 6) the piece labels, from when each is said until the next (3.5 s at most)
      const shown = [];
      pieces.forEach((p, k) => {
        if (!p.label || F.piece === "none" || (setup && p.s < setup.e + 0.3)) return;
        const nx = k + 1 < pieces.length ? pieces[k + 1].s - 0.15 : Infinity;
        const end = Math.min(nx, p.s + 3.5, verdict.s - 0.1);
        if (end - p.s < 0.8) return;
        if (F.piece === "chip") {
          const px = 50, w = widthOf(p.label, px, 700) + px * 0.64;
          show({ text: p.label, size: U(px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.95, boxRadius: 0.3,
            x: (PAD + w / 2) / FW, y: 1100 / FH, animIn: "fade", animInLen: 0.15 }, edit(p.s), edit(end));
        } else if (F.piece === "serif") {
          const px = 52, w = widthOf(p.label, px, 600, SERIF);
          show({ text: p.label, size: U(px), font: SERIF, weight: 600, italic: true, strokeW: 0.04, shadow: true, shOpacity: 0.55, shBlur: 0.3,
            x: (PAD + w / 2) / FW, y: 1250 / FH, animIn: "fade", animInLen: 0.25, animOut: "fade", animOutLen: 0.2 }, edit(p.s), edit(end));
        }
        shown.push(p.label);
        // re-audit 2026-12-22: the caption is no longer cut around the label's words (it left half sentences)
      });

      // 7) the verdict, as said, from when it is said to the end
      let verdictShown = "";
      if (verdict.text && F.verdict !== "none" && END - edit(verdict.ts) >= 1) {
        let o2 = null;
        if (F.verdict === "serif") {
          const W = wrap(verdict.text, 72, FW - 2 * PAD - 80, 46, 700, SERIF, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), font: SERIF, weight: 700, strokeW: 0.05, shadow: true, shOpacity: 0.55, shBlur: 0.35, y: F.verdictY / FH, animIn: "fade", animInLen: 0.4 };
        } else if (F.verdict === "big") {
          const W = wrap(verdict.text, 92, FW - 2 * PAD - 60, 52, 800, FONT, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 800, strokeW: 0.07, shadow: true, shOpacity: 0.55, shBlur: 0.35, y: F.verdictY / FH, animIn: "pop", animInLen: 0.3 };
        } else if (F.verdict === "card") {
          const W = wrap(verdict.text, 54, FW - 2 * PAD - 160, 38, 700, FONT, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.22, y: F.verdictY / FH, animIn: "rise", animInLen: 0.3 };
        } else if (F.verdict === "box") {
          const W = wrap(verdict.text, 58, FW - 2 * PAD - 100, 42, 700, FONT, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, boxOn: true, boxColor: "#000000", boxOpacity: 0.62, boxRadius: 0.2, y: F.verdictY / FH };
        }
        if (o2) { const sp2 = show(o2, edit(verdict.ts), END); skip.push({ s: sp2.s - 0.05, e: sp2.e + 1 }); verdictShown = verdict.text; }
      }
      // a quiet ending: no captions once the verdict has been said
      // (from a moment after its last word, so the caption that says the verdict itself still shows in full)
      if (F.quietEnd && END - edit(verdict.e) > 0.9) skip.push({ s: edit(verdict.e) + 0.6, e: END + 1 });

      // 8) the slow push-in, from the verdict to the end (a clip's keyframes count from its own start)
      const main = { mediaId: vid ? vid.id : undefined, in: a0, out: len };
      if (F.push && len - verdict.ts > 0.8) {
        const k0 = verdict.ts - a0, k1 = len - a0;
        main.zoom = 1; main.kf = { zoom: [[0, 1, "linear"], [k0, 1, "smooth"], [Math.min(k1, k0 + 2.5), 1.08, "linear"], [k1, 1.08, "linear"]] };
      }

      const capStyle = o.capStyle || F.cap;
      const out = {
        texts: texts,
        sfx: [],
        captions: capStyle ? { style: capStyle, y: F.capY, skip: skip.filter((k) => k.e > k.s) } : undefined,
        summary: "Verdict \"" + heard(words, vi, vjAll) + "\"" + (verdictShown ? " (on screen)" : "") +
          (setupShown ? ", setup \"" + setupShown + "\"" : "") +
          (shown.length ? ", pieces: " + shown.join(", ") : pieces.length ? ", " + pieces.length + " piece" + (pieces.length === 1 ? "" : "s") + " heard" : "") +
          (opener ? ", the verdict first" : "")
      };
      if (!opener && a0 === 0 && vid) out.clip = main.kf ? { zoom: main.zoom, kf: main.kf } : {};
      else if (!vid) out.clip = {};
      else out.clips = (opener ? [opener] : []).concat([main]);
      return out;
    }
  });
})();
