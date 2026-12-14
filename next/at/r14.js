/* ═══════════════════════════════════════════════════════════
   next/at/r14.js: Cheap vs expensive (auto template rank-cheap-expensive)
   Made from the ranking format R14 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r14.py, eight real taste-test shorts).

   One video, in rounds. Each round you name two versions of one thing, taste A, taste B, say which one you think is
   the expensive one, then say the prices. Calm by design: your video fills the frame and the only things added are
     - two plain hook lines at the very start, until round one is named
     - a small "Round 1: Cookies" line top-left
     - one small chip lower-left while A is tasted, while B is tasted, and while you give your guess ("My guess")
     - a small shelf-style price tag for each side, each one showing as its price is said, with the guessed side
       getting a green tick or a red cross a moment later
     - a small score top-right after the first reveal (gold on the last)
   Everything is plain editor texts (and the blank white tags), so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const clamp = T.clamp;
  const findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter";
  const WHITE = "#ffffff", INK = "#141418", GREY = "#6e6e76", GREEN = "#3ccd6e", RED = "#eb4646", GOLD = "#ffc928";
  const PAD = 56, CHIP_Y = 1560, ROUND_Y = 122, SCORE_Y = 122, MAX_ROUNDS = 5;
  const CARD_W = 350, CARD_H = 210, CARD_CX = [225, 865], CARD_CY = 1570;   // the two price tags, A left and B right

  // how wide a line is (in frame pixels) at a pixel height, measured in the template's font
  let ctx = null;
  function widthOf(text, px, weight) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 700) + " " + px + "px " + FONT + ", system-ui, sans-serif";
    return ctx.measureText(String(text)).width;
  }
  // the biggest pixel height (down to `min`) that keeps the line inside `maxW`
  function fitPx(text, px, maxW, min, weight) {
    while (px > min && widthOf(text, px, weight) > maxW) px -= 2;
    return px;
  }

  // a text in this format's one plain look: Inter, white, black outline, no shadow
  function text(o) {
    return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0.1, shadow: false,
      x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2 }, o);
  }

  // one blank shelf-style tag: a white card with a soft shadow (the letter, price and words are texts over it)
  function drawCard() {
    const cv = document.createElement("canvas"); cv.width = CARD_W; cv.height = CARD_H;
    const g = cv.getContext("2d");
    const rr = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
    g.fillStyle = "rgba(0,0,0,0.28)"; rr(14, 14, CARD_W - 20, CARD_H - 20, 22);
    g.fillStyle = "rgba(255,255,255,0.96)"; rr(6, 6, CARD_W - 20, CARD_H - 20, 22);
    return cv;
  }

  const side = (v) => { const s = String(v == null ? "" : v).trim().toUpperCase(); return s === "A" ? 0 : s === "B" ? 1 : -1; };

  /* Formats: the same answer drawn the way one real cheap-vs-expensive video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/rank2/R14-cheap-vs-expensive/FORMATS.md). formats[0] is the look above, unchanged. What build() reads (px on 1080 x 1920):
       hook   "lines" (two plain lines) | "pill" (one small white pill) | "none";  hookY, hookPx, hookMax (s), hookStay (to the end)
       round  "corner" (top-left line) | "center" (the round's name in the middle for 2 s) | "none";  chips  the Taste A / Taste B / My guess chip
       tags   "card" (shelf tags) | "colour" ("$2 (cheap)" in red or green) | "plain" ("A  $2", white) | "big" (the price alone, big, for tagHold s)
              | "pill" (white pill) | "none";  tagY, tagPx, tagSides (left and right, else one under the other), tagColor, tagHold
       guess  the "Guess: B" pill at the guess and the "Answer: B $4" pill at the reveal;  mark  the tick or cross;  score  the small score
       cap, capY  caption style (the person's own pick wins) and height;  sfx  the pops on each round, A and B */
  const FORMATS = [
    { id: "shelf-tags", name: "Shelf tags", ref: "https://www.tiktok.com/@michael.dicostanzo/video/7406018578761239839",
      hook: "lines", hookStep: 84, round: "corner", chips: true, tags: "card", mark: true, score: true, cap: "classic", capY: 0.65, sfx: true },
    { id: "colour-labels", name: "Coloured labels", ref: "https://www.tiktok.com/@jetbentlee/video/7380799729514319110",
      hook: "lines", hookY: 1150, hookPx: 46, hookMax: 3, tags: "colour", tagY: 1330, tagPx: 54, tagSides: true, cap: "minimal", capY: 0.45 },
    { id: "guess-answer", name: "Guess and answer", ref: "https://www.tiktok.com/@lorynpowell/video/7187545450642263339",
      hook: "lines", hookY: 140, hookPx: 52, hookMax: 3, tags: "none", guess: true, cap: "minimal", capY: 0.74 },
    { id: "big-price", name: "Big price", ref: "https://www.tiktok.com/@blatantreviews/video/7498841980470873387",
      hook: "none", tags: "big", tagY: 860, tagPx: 130, tagColor: "#3ccd6e", tagHold: 1.6, cap: "classic", capY: 0.72 },
    { id: "plain-prices", name: "Plain prices", ref: "https://www.tiktok.com/@eliza.co.uk/video/7336506671407107361",
      hook: "lines", hookY: 900, hookPx: 54, hookMax: 3, tags: "plain", tagY: 1150, tagPx: 54, cap: "minimal", capY: 0.76 },
    { id: "title-stays", name: "Title stays", ref: "https://www.tiktok.com/@baileyr1111/video/7457275949542034734",
      hook: "lines", hookY: 150, hookPx: 46, hookStay: true, tags: "plain", tagY: 560, tagPx: 42, cap: "classic", capY: 0.72 },
    { id: "small-pill", name: "Small pill", ref: "https://www.tiktok.com/@emiiyjade/video/7555910081599048982",
      hook: "pill", hookY: 1470, hookPx: 34, hookMax: 3, tags: "pill", tagY: 1470, tagPx: 42, tagSides: true, cap: "minimal", capY: 0.6 },
    { id: "side-labels", name: "Side labels", ref: "https://www.tiktok.com/@theitalianfoodaholic/video/7535607121975610647",
      hook: "lines", hookY: 900, hookPx: 46, hookMax: 3, tags: "plain", tagY: 860, tagPx: 56, tagSides: true, cap: "minimal", capY: 0.74 },
    { id: "one-word", name: "Word by word", ref: "https://www.tiktok.com/@rosannapansino/video/7475467600588229934",
      hook: "none", tags: "big", tagY: 1240, tagPx: 50, tagColor: "#3ccd6e", tagHold: 0, cap: "one-word", capY: 0.76 },
    { id: "round-score", name: "Round and score", ref: "made",
      hook: "lines", round: "corner", score: true, tags: "plain", tagY: 1250, tagPx: 46, cap: "classic", capY: 0.72 },
    { id: "round-title", name: "Round titles", ref: "made",
      hook: "none", round: "center", tags: "plain", tagY: 1250, tagPx: 46, cap: "classic", capY: 0.72 }
  ];
  // what a format doesn't name it leaves out
  const QUIET = { hook: "none", hookY: 390, hookPx: 66, hookStep: 0, hookMax: 0, hookStay: false, round: "none", chips: false, tags: "none", tagY: CARD_CY, tagPx: 96, tagSides: false,
    tagColor: WHITE, tagHold: 0, guess: false, mark: false, score: false, cap: null, capY: 0.65, sfx: false };

  T.add({
    id: "rank-cheap-expensive", name: "Cheap vs expensive", lane: "rank", look: "rank", formats: FORMATS,
    about: "A taste test in rounds. Taste A, taste B, say which one you think costs more, then say the prices. A small price tag lands as each price is said, with a tick or a cross on your guess.",
    steps: ["You taste two versions of something, round by round: say A, then B, then your guess, then the prices", "Ethlenos listens for each round, your guess and each price", "Price tags land as you say them and a small score builds. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you with the two things in front of you, tasting them", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "30 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 25 && m[0].duration <= 200, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "2 to 5 rounds. Open with \"cheap versus expensive\". Each round say: \"round one, cookies\", \"cookie A\", \"cookie B\", \"I say B is the expensive one\", then the prices (\"B costs four dollars, A costs two\")", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 5,
    preview: "next/at/r14.mp4",
    poster: "next/at/r14.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Cheap vs expensive\". The creator does a taste test in rounds: each round they name two versions of one thing (A and B), taste A, taste B, say which one they think is the expensive one, then say the prices. A small chip shows while A and B are tasted and while the guess is said; a small price tag lands for each side as its price is said, with a tick or cross on the guessed side; a small score builds top-right.\n" +
        "RULES: 2 to " + MAX_ROUNDS + " rounds, in spoken order. Only things the creator actually says: never invent a price or a side. Each \"say\" field is the transcript word(s) where that moment is said, copied as written (even misheard), and each comes after the one before it. \"guessSide\" is the side the creator guesses is the expensive one; \"expensive\" is the side whose price is really higher, worked out from the two prices the creator says. Prices are short, as said, with the money sign if the creator says the currency (\"$4\", \"11\"), max 8 characters. Names are short (max 14 letters).\n" +
        "JSON to return:\n{\n \"hook\": [\"line one, max 22 letters\", \"line two, max 22 letters\"],  // the creator's opening line in two short lines, e.g. Cheap vs expensive / can you guess which?\n" +
        " \"rounds\": [{\n  \"name\": \"what the round is about, e.g. Cookies\",\n  \"intro\": \"the transcript word(s) where the round is named, e.g. round one\",\n  \"a\": \"the transcript word(s) where item A is introduced to taste\",\n  \"b\": \"the transcript word(s) where item B is introduced to taste\",\n  \"guess\": \"the transcript word(s) where the guess starts, e.g. I say\",\n  \"guessSide\": \"A or B\",\n  \"sayA\": \"the transcript word(s) where A's price is said, e.g. two\",\n  \"sayB\": \"the transcript word(s) where B's price is said, e.g. four\",\n  \"priceA\": \"A's price\",\n  \"priceB\": \"B's price\",\n  \"expensive\": \"A or B\"\n }]\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, QUIET, (o && o.format) || FORMATS[0]);
      if (!A || !Array.isArray(A.rounds) || !A.rounds.length) throw new Error("No rounds were heard. Say \"round one\", taste A, taste B, give your guess, then say the prices, and try again.");
      const len = ed.length;

      // 1) each round's moments, found in the words in the order they are said
      const R = [];
      let from = 0;
      A.rounds.slice(0, MAX_ROUNDS + 2).forEach((r) => {
        if (!r || R.length >= MAX_ROUNDS) return;
        const gs = side(r.guessSide), ex = side(r.expensive);
        if (gs < 0 || ex < 0) return;
        const ii = findSaid(words, r.intro, from); if (ii < 0) return;
        const ai = findSaid(words, r.a, ii); if (ai < 0) return;
        const bi = findSaid(words, r.b, ai + 1); if (bi < 0) return;
        const gi = findSaid(words, r.guess, bi + 1); if (gi < 0) return;
        // each price when it is said (the two can come in either order); one that is never said follows the other
        // (re-audit 2026-12-14: "I say B is the expensive one." then "B costs one" put B's tag on the guess's "one", 5 s early.
        // So prices are looked for after the guess sentence ends, and never on a word right after "expensive" or "cheap")
        let pg = gi + 1;
        for (let k = gi; k < Math.min(words.length, gi + 15); k++) if (/[.!?]$/.test(String(words[k].w).trim())) { pg = k + 1; break; }
        const priceAt = (say) => {
          for (let f = pg, k; (k = findSaid(words, say, f)) >= 0; f = k + 1)
            if (!(k > 0 && /^(the|expensive|cheap|cheaper|cheapest|pricier|pricey)$/i.test(String(words[k - 1].w).replace(/[^a-z]/gi, "")))) return k;
          return findSaid(words, say, gi + 1);
        };
        let pa = priceAt(r.sayA), pb = priceAt(r.sayB);
        if (pa < 0 && pb < 0) return;
        const tA = pa >= 0 ? words[pa].s : words[pb].s + 1.5, tB = pb >= 0 ? words[pb].s : words[pa].s + 1.5;
        const price = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, 8);
        if (!price(r.priceA) || !price(r.priceB)) return;
        const name = String(r.name || "").replace(/\s+/g, " ").trim().slice(0, 14);
        R.push({ name: name, gs: gs, ex: ex, price: [price(r.priceA), price(r.priceB)],
          tIntro: words[ii].s, tA: words[ai].s, tB: words[bi].s, tGuess: words[gi].s, tPrice: [tA, tB] });
        from = Math.max(pa, pb, gi) + 1;
      });
      if (R.length < 2) throw new Error("Fewer than 2 rounds could be matched to what you said. Each round: name it, say A, say B, say your guess, then say both prices, and try again.");
      R.forEach((r, k) => {
        r.end = k + 1 < R.length ? Math.min(R[k + 1].tIntro - 0.05, Math.max(r.tPrice[0], r.tPrice[1]) + 5) : len;   // a round that was not matched in between must not leave its tags on the wrong footage
        r.tFirst = Math.min(r.tPrice[0], r.tPrice[1]);
        r.right = r.gs === r.ex;
        r.mk = r.tPrice[r.gs] + 0.5 < r.end - 0.2;                 // room for the tick or cross
        r.tMark = r.tPrice[r.gs] + 0.5;
        r.tScore = r.mk ? r.tMark : Math.min(r.end - 0.1, r.tFirst + 0.5);
        r.tIntro = Math.min(r.tIntro, r.tA - 0.1);
      });
      let score = 0;
      R.forEach((r) => { score += r.right ? 1 : 0; r.score = score; });

      const texts = [], overlays = [], sfx = [];
      const add = (name, start, gain, why) => { if (ed.hasSound(name)) sfx.push({ name: name, start: Math.max(0, start), gain: gain, why: why }); };

      // 2) the hook: two plain lines (or one small pill) at the start, until round one is named (left out when round one comes right away)
      const hook = (Array.isArray(A.hook) ? A.hook : []).map((h) => String(h || "").replace(/\s+/g, " ").trim().slice(0, 24)).filter(Boolean).slice(0, 2);
      const hookEnd = F.hookStay ? len : F.hookMax ? Math.min(R[0].tIntro - 0.1, F.hookMax) : R[0].tIntro - 0.1;
      if (hook.length && F.hook !== "none" && hookEnd > 1.2) {
        if (F.hook === "pill") {
          const line = hook.join(" ");
          texts.push(text({ text: line, start: 0, dur: hookEnd, size: U(fitPx(line, F.hookPx, FW - 2 * PAD - 60, 24, 700)), y: F.hookY / FH, color: INK, strokeW: 0,
            boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.4, animInLen: 0.15 }));
        } else {
          const hpx = fitPx(hook.reduce((a, b) => (b.length > a.length ? b : a), ""), F.hookPx, FW - 2 * PAD - 40, 32, 700);
          hook.forEach((h, i) => texts.push(text({ text: h, start: 0, dur: hookEnd, size: U(hpx), x: 0.5, y: (F.hookY + (F.hookStep || Math.round(hpx * 1.3)) * i) / FH, strokeW: 0.1, animInLen: 0.15 })));
        }
      }

      R.forEach((r, k) => {
        const n = k + 1, L = ["A", "B"];
        // 3) the round line: top-left from the moment the round is named, or its name in the middle for two seconds
        const label = "Round " + n + (r.name ? ": " + r.name : "");
        if (F.round === "corner") {
          const lpx = fitPx(label, 44, FW - 2 * PAD - 220, 30, 700);
          texts.push(text({ text: label, start: r.tIntro, dur: Math.max(0.5, r.end - r.tIntro), size: U(lpx), x: (PAD + widthOf(label, lpx, 700) / 2) / FW, y: ROUND_Y / FH, animInLen: 0.25 }));
        } else if (F.round === "center") {
          const lpx = fitPx(label, 64, FW - 2 * PAD, 34, 800);
          texts.push(text({ text: label, start: r.tIntro, dur: Math.min(2, Math.max(0.6, r.tA - r.tIntro + 1)), size: U(lpx), weight: 800, y: 0.42, animInLen: 0.2 }));
        }

        // 4) the lower-left chip: a round letter badge and one short word, while A is tasted, B is tasted and the guess is said
        const chips = F.chips ? [["A", "Taste A", r.tA, r.tB], ["B", "Taste B", r.tB, r.tGuess], [L[r.gs], "My guess", r.tGuess, r.tFirst]] : [];
        chips.forEach((c) => {
          const dur = c[3] - c[2];
          if (dur < 0.4) return;
          const bpx = 52, bw = widthOf(c[0], bpx, 800) + bpx * 0.64;
          texts.push(text({ text: c[0], start: c[2], dur: dur, size: U(bpx), color: INK, weight: 800, strokeW: 0, boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.5,
            x: (PAD + bw / 2) / FW, y: CHIP_Y / FH, animIn: "pop", animInLen: 0.25 }));
          const x0 = PAD + bw + 22;
          texts.push(text({ text: c[1], start: c[2], dur: dur, size: U(54), x: (x0 + widthOf(c[1], 54, 700) / 2) / FW, y: CHIP_Y / FH, animInLen: 0.2 }));
        });
        if (F.sfx) { add("pop", r.tIntro, 0.45, "round " + n + " is named"); add("pop", r.tA, 0.35, "A is tasted"); add("pop", r.tB, 0.35, "B is tasted"); }

        // 5) the prices, each as it is said: shelf tags (a tick or cross follows on the guessed side), or a plainer label
        [0, 1].forEach((s) => {
          const t0 = r.tPrice[s], dur = Math.max(0.5, r.end - t0), exp = r.ex === s, letter = L[s];
          if (F.tags === "card") {
            const cx = CARD_CX[s], x0 = cx - CARD_W / 2 + 6;
            overlays.push({ canvas: drawCard(), start: t0, dur: dur, x: cx / FW, y: CARD_CY / FH, scale: CARD_W / FW, name: "price tag " + n + letter });
            texts.push(text({ text: letter, start: t0, dur: dur, size: U(42), color: GREY, weight: 800, strokeW: 0, x: (x0 + 28 + widthOf(letter, 42, 800) / 2) / FW, y: (CARD_CY - 65) / FH, animIn: "fade" }));
            const ppx = fitPx(r.price[s], 96, 270, 40, 800);
            texts.push(text({ text: r.price[s], start: t0, dur: dur, size: U(ppx), color: INK, weight: 800, strokeW: 0, x: cx / FW, y: (CARD_CY - 21) / FH, animIn: "pop", animInLen: 0.25 }));
            texts.push(text({ text: exp ? "EXPENSIVE" : "CHEAP", start: t0, dur: dur, size: U(30), color: GREY, strokeW: 0, x: cx / FW, y: (CARD_CY + 45) / FH, animIn: "fade" }));
            return;
          }
          if (F.tags === "none") return;
          const x = F.tagSides ? [0.28, 0.72][s] : 0.5;
          const y = (F.tagY + (!F.tagSides && F.tags !== "big" ? (s - 0.5) * F.tagPx * 1.4 : 0)) / FH;   // one under the other, A above B
          let t = { start: t0, dur: dur, x: x, y: y, size: U(F.tagPx), animInLen: 0.2 };
          if (F.tags === "colour") t = Object.assign(t, { text: r.price[s] + "\n(" + (exp ? "expensive" : "cheap") + ")", color: exp ? GREEN : RED, strokeW: 0.08 });
          else if (F.tags === "plain") t = Object.assign(t, { text: F.tagSides ? letter + "\n" + r.price[s] : letter + "  " + r.price[s], strokeW: 0.1 });
          else if (F.tags === "pill") t = Object.assign(t, { text: letter + "  " + r.price[s], color: INK, strokeW: 0, weight: 800, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.4 });
          else {   // "big": the price alone, in the middle, each in turn
            const next = s === 0 && r.tPrice[1] > t0 ? r.tPrice[1] : r.end;
            const e = Math.min(F.tagHold ? t0 + F.tagHold : r.end, next - 0.05, r.end);
            t = Object.assign(t, { text: r.price[s], dur: Math.max(0.5, e - t0), size: U(fitPx(r.price[s], F.tagPx, FW - 2 * PAD, 40, 800)), color: F.tagColor, weight: 800, strokeW: 0.1, animIn: "pop" });
          }
          texts.push(text(t));
        });
        // the guess and the answer, as two small pills (white for the guess, green or red for the answer)
        if (F.guess) {
          const gEnd = r.end, gq = "Guess: " + L[r.gs], an = "Answer: " + L[r.ex] + " " + r.price[r.ex];
          texts.push(text({ text: gq, start: r.tGuess, dur: Math.max(0.5, gEnd - r.tGuess), size: U(44), color: INK, strokeW: 0, weight: 800, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.4, y: 1180 / FH, animIn: "pop", animInLen: 0.2 }));
          const ta = r.tPrice[r.ex];
          texts.push(text({ text: an, start: ta, dur: Math.max(0.5, gEnd - ta), size: U(44), weight: 800, strokeW: 0, boxOn: true, boxColor: r.right ? GREEN : RED, boxOpacity: 1, boxRadius: 0.4, y: 1262 / FH, animIn: "pop", animInLen: 0.2 }));
        }
        if (F.mark && r.mk) {
          texts.push(text({ text: r.right ? "✓" : "✕", start: r.tMark, dur: Math.max(0.3, r.end - r.tMark), size: U(34), weight: 800, strokeW: 0,
            boxOn: true, boxColor: r.right ? GREEN : RED, boxOpacity: 1, boxRadius: 0.5,
            x: (CARD_CX[r.gs] + CARD_W / 2 - 42) / FW, y: (CARD_CY - 67) / FH, animIn: "pop", animInLen: 0.25 }));
        }
        if ((F.mark && r.mk) || F.guess) { if (r.right) add("ding", r.tMark, 0.5, "a right guess"); else add("buzz", r.tMark, 0.25, "a wrong guess"); }

        // 6) the small score, top-right, from the first reveal; gold after the last round
        if (F.score) {
          const sc = r.score + " / " + R.length, last = k === R.length - 1, spx = 52;
          const sEnd = last ? len : Math.max(r.tScore + 0.4, R[k + 1].tScore);
          texts.push(text({ text: sc, start: r.tScore, dur: sEnd - r.tScore, size: U(spx), weight: 800,
            color: last ? GOLD : WHITE, x: (FW - PAD - widthOf(sc, spx, 800) / 2) / FW, y: SCORE_Y / FH, animIn: "pop", animInLen: 0.25 }));
        }
      });

      return {
        clip: {},
        texts: texts,
        overlays: overlays,
        sfx: sfx,
        captions: { style: (o && o.capStyle) || F.cap || "classic", y: F.capY },
        summary: R.length + " rounds, " + score + " guessed right: " + R.map((r) => (r.name || "round") + " " + (r.right ? "right" : "wrong")).join(", ")
      };
    }
  });
})();
