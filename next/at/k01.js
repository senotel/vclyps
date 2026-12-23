/* ═══════════════════════════════════════════════════════════
   next/at/k01.js: Real or fake? (auto template quiz-real-or-fake)
   Made from the wave 3 research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3, RESEARCH-RC.md #1, folder
   examples/wave3/K01-real-or-fake). Goal: viral reach that shows the craft (cakes that look real, handmade copies,
   faux finishes): the skill IS the answer.

   The evidence: the "real or cake" rounds are some of the biggest small-business videos packed (19.3M, 18.2M, 8.7M,
   34.3M views). Every one is the same machine: a question at 0 s over the objects, a 3-2-1 ring, the knife cut that
   answers it, then the next round, often with a ✓/✗ tally building in a corner. Music only, no talking, so no AI.

   The creator adds two clips per round, in order: the tease (the objects, a hand hovering or pressing) and the
   reveal (the cut or the touch that answers it). They may type the question (else the fixed heading "Real or
   fake?") and one answer per round ("real", "cake", "left", "right", "2") for the tally. The template never says
   which one is real by itself: a tally mark shows only what the creator typed, and with no answers there is none.
   The countdown is real: it runs out exactly when the reveal clip starts.
   Everything is plain editor clips, texts and one small ring picture per round, so all of it can be changed by hand.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const MAX_ROUNDS = 8, MAX_Q = 60;
  const tidy = (s, n) => {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    if (s.length <= (n || 80)) return s;
    const c = s.slice(0, (n || 80) + 1), sp = c.lastIndexOf(" ");
    return (sp >= (n || 80) * 0.5 ? c.slice(0, sp) : s.slice(0, n || 80)).trim();
  };
  // a typed answer, as a tally mark: { kind, mark } or null when the line isn't an answer
  const REAL = /^(real|true|yes|legit|genuine|original|not cake|not fake|✓|✔|✔️|☑️|✅)$/;
  const MADE = /^(fake|cake|made|handmade|hand made|homemade|faux|copy|replica|edible|sugar|chocolate|sponge|false|no|not real|x|✗|✘|❌|🍰|🎂)$/;
  const POS = { left: "left", l: "left", "←": "left", "⬅": "left", "⬅️": "left", right: "right", r: "right", "→": "right", "➡": "right", "➡️": "right",
    middle: "middle", mid: "middle", centre: "middle", center: "middle", "↓": "middle" };
  const ORD = { one: 1, first: 1, "1st": 1, two: 2, second: 2, "2nd": 2, three: 3, third: 3, "3rd": 3, four: 4, fourth: 4, "4th": 4, five: 5, fifth: 5, "5th": 5 };
  function answerOf(line) {
    let s = String(line || "").toLowerCase().replace(/[’'`]/g, "").replace(/[.!?,:;"“”()]+/g, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/^(its|it is|answer|the answer is|round \d+|r\d+|\d+[.)])\s+/, "").replace(/^(the|number|#|no\.?(?=\s*\d))\s*/, "").replace(/\s+(one|side)$/, "").trim();
    // a lone emoji next to the word ("cake 🍰") goes
    const bare = s.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]+/gu, " ").replace(/\s+/g, " ").trim() || s;
    if (REAL.test(bare) || REAL.test(s)) return { kind: "real", mark: "✓" };
    if (MADE.test(bare) || MADE.test(s)) return { kind: "made", mark: "✗" };
    if (POS[bare] || POS[s]) { const p = POS[bare] || POS[s]; return { kind: p, mark: p === "left" ? "←" : p === "right" ? "→" : "•" }; }
    const n = /^#?(\d)$/.exec(bare) ? +bare.replace("#", "") : ORD[bare];
    if (n >= 1 && n <= 5) return { kind: "number", mark: String(n) };
    return null;
  }
  /* The typed lines: { question, answers (one per round, or null), extra }. The question is the first line that isn't an
     answer (or any line with a "?"); every answer line after it is one round's answer, in order. */
  function readLines(lines) {
    const L = (lines || []).map((x) => tidy(x, 400)).filter(Boolean).slice(0, 12);
    let question = "", tooLong = "";
    const answers = [], extra = [];
    L.forEach((l) => {
      const a = answerOf(l);
      if (a && !(/\?/.test(l) && !question && l.length > 6)) { answers.push(a); return; }
      // a question longer than the screen holds is never cut mid-sentence: it is left out (the fixed heading shows)
      if (!question && !tooLong) { if (l.length <= MAX_Q) question = l; else tooLong = l; } else extra.push(tidy(l, MAX_Q));
    });
    return { question: question, answers: answers, extra: extra, tooLong: tooLong };
  }

  const API = { answerOf: answerOf, readLines: readLines };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", INK = "#111114";
    const GREEN = "#30d158", RED = "#ff453a";
    const DEFAULT_Q = "Real or fake?", SPOT = "Did you spot it?", SCORE = "How many did you guess?";
    const MSG_NONE = "Add your clips first: for each round, the tease (the things side by side) and then the reveal (the cut or the touch).";
    const MSG_ONE = "Each round is two clips: the tease (the things side by side, before anyone touches them), then the reveal (the cut or the touch that shows the answer). Add the reveal too, then try again.";
    const MSG_ODD = (n) => "Each round is two clips, the tease and then the reveal, so the clips come in pairs. You added " + n + ". Add the missing reveal (or remove the extra clip), then try again.";
    const MSG_MANY = (n) => "This template plays up to " + MAX_ROUNDS + " rounds (" + MAX_ROUNDS * 2 + " clips). You added " + n + " clips. Keep your best " + MAX_ROUNDS + " rounds, then try again.";
    const MSG_SHORT = "One of your clips is under a second, too short to follow. Use clips of at least 1 second (a tease of 3 to 5 seconds works best), then try again.";
    const MSG_ANS = (a, r) => "You typed " + a + " answer" + (a === 1 ? "" : "s") + " for " + r + " round" + (r === 1 ? "" : "s") + " (" + r * 2 + " clips). Type one answer per round, in order (real, cake, left, right…), or none at all, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, italic) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (italic ? "italic " : "") + (weight || 700) + " " + px + "px \"" + FONT + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // one line if it fits, else two balanced lines; the size shrinks (to min) until it fits
    function wrap2(t, px, maxW, min, weight, italic) {
      const wd = (s) => widthOf(s, px, weight, italic), words = String(t).split(" ");
      for (; px >= min; px -= 2) {
        if (wd(t) <= maxW) return { lines: [t], px: px };
        let best = null;
        for (let k = 1; k < words.length; k++) {
          const a = words.slice(0, k).join(" "), b = words.slice(k).join(" "), m = Math.max(wd(a), wd(b));
          if (m <= maxW && (!best || m < best.m)) best = { m: m, lines: [a, b] };
        }
        if (best) return { lines: best.lines, px: px };
      }
      return { lines: [t], px: min };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.5, shBlur: 0.35, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.15 }, o);
    }
    // the countdown ring: a frosted disc with a thin white rim (the iPhone-timer look of the real ones); the number is a text on it
    function ring() {
      const S = 240, cv = document.createElement("canvas"); cv.width = S; cv.height = S;
      const g = cv.getContext("2d");
      g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 8, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.26)"; g.fill();
      g.lineWidth = 7; g.strokeStyle = "rgba(255,255,255,0.85)"; g.stroke();
      return cv;
    }

    /* The looks, each from one real "real or cake" video (or made plain). Places are pixels on 1080 x 1920.
       q:      how the question sits: pill (black words on a white box) / plain (white words, two lines with "Round N")
               / italic (bold italic white) / small (a quiet line) ; qY its height, qPx its size
       qWhen:  tease (on each round's tease) / first (round 1 only, then only the ring and the tally) / round (the whole
               round) / all (the whole video)
       round:  "Round N" under the question; counter: a small "2/5" top right
       ring:   the 3-2-1 ring (at ringY), running out exactly as the reveal starts
       tally:  one mark per round, top left, as each reveal lands (only from the creator's typed answers)
       tease, reveal: the most seconds used of each clip; slow: the reveal's speed (slow motion on the cut)
       spot:   the question turns into "Did you spot it?" on the reveal; close: "score" = a closing question held */
    const FORMATS = [
      { id: "countdown-cut", name: "Countdown cut", ref: "https://www.tiktok.com/@celine_cakedesign45/video/7622394445945687318",
        q: "pill", qY: 576, qPx: 72, qWhen: "tease", ring: true, ringY: 350, tally: true, tease: 4.6, reveal: 4.2 },
      { id: "first-round", name: "Question once", ref: "https://www.tiktok.com/@celine_cakedesign45/video/7660260104964476193",
        q: "pill", qY: 614, qPx: 70, qWhen: "first", ring: true, ringY: 350, tally: true, tease: 4.4, reveal: 4 },
      { id: "round-label", name: "Round labels", ref: "https://www.tiktok.com/@cakesbymarian/video/7642380652934892813",
        q: "plain", qY: 380, qPx: 62, qWhen: "round", round: true, ring: true, ringY: 720, tally: false, tease: 6, reveal: 5.5 },
      { id: "score-close", name: "Score at the end", ref: "https://www.tiktok.com/@cakesbymarian/video/7675040251626261773",
        q: "plain", qY: 480, qPx: 62, qWhen: "round", round: true, ring: false, tally: false, tease: 5.5, reveal: 5, close: "score" },
      { id: "spot-it", name: "Did you spot it", ref: "https://www.tiktok.com/@cakesbymarian/video/7689132139870211342",
        q: "italic", qY: 460, qPx: 64, qWhen: "round", ring: true, ringY: 820, tally: false, tease: 5, reveal: 4.5, spot: true },
      { id: "touch-tease", name: "Touch, no countdown", ref: "https://www.tiktok.com/@celine_cakedesign45/video/7635367862084914454",
        q: "pill", qY: 1340, qPx: 66, qWhen: "tease", ring: false, tally: true, tease: 5, reveal: 4.5 },
      { id: "quiet-line", name: "One quiet line", ref: "https://www.tiktok.com/@cakesbymarian/video/7642380652934892813",
        q: "small", qY: 300, qPx: 42, qWhen: "all", ring: false, tally: false, tease: 4.5, reveal: 4 },
      { id: "slow-cut", name: "Slow-motion cut", ref: "made",
        q: "pill", qY: 576, qPx: 72, qWhen: "tease", ring: true, ringY: 350, tally: true, tease: 4.2, reveal: 3.4, slow: 0.6 },
      { id: "round-count", name: "Round counter", ref: "made",
        q: "pill", qY: 420, qPx: 68, qWhen: "tease", counter: true, ring: true, ringY: 760, tally: false, tease: 4.6, reveal: 4.2 },
      { id: "quick-rounds", name: "Quick rounds", ref: "made",
        q: "pill", qY: 576, qPx: 66, qWhen: "first", ring: true, ringY: 350, tally: true, tease: 3.1, reveal: 3 }
    ];
    const KEYS = ["q", "qY", "qPx", "qWhen", "round", "counter", "ring", "ringY", "tally", "tease", "reveal", "slow", "spot", "close"];

    T.add({
      id: "quiz-real-or-fake", name: "Real or fake?", lane: "quiz", look: "rank",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Rounds of \"which one is real?\": the real thing next to the one you made, a 3-2-1, then the cut or the touch that gives it away. A tally of your answers builds in the corner. Type your question and one answer per round, or leave it empty.",
      steps: ["For each round add two clips: the tease (the real one next to yours), then the reveal (the cut or the touch)", "Type your question and one answer per round, like real, cake, left (or leave it empty)", "Each round counts down to its reveal and the tally builds. You can change any of it after"],
      needs: [
        { id: "count", say: "2 to 16 clips, two per round: the tease, then the reveal", check: (m) => m.length >= 2 && m.length <= MAX_ROUNDS * 2 && m.length % 2 === 0 },
        { id: "len", say: "Each video at least 1 second", check: (m) => m.every((x) => x.type !== "video" || x.duration >= 1), wait: (m) => m.some((x) => x.type === "video" && !x.duration) },
        { id: "order", say: "Add them in order: tease 1, reveal 1, tease 2, reveal 2… Start each reveal just before the cut or the touch", tip: true },
        { id: "up", say: "Filmed upright, from the same spot each round, works best", soft: true, check: (m) => m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your question and answers", what: "question and answers", placeholder: "Real or cake?\nreal\ncake\ncake", min: 0, max: MAX_ROUNDS + 1, maxLen: MAX_Q, open: true,
        note: "First line: your question, like \"Which one is cake?\" (empty: \"Real or fake?\"). Then one answer per round, in order: real, cake, fake, left, right, middle, or 1, 2, 3. They build the tally in the corner. No answers: no tally." },
      formats: FORMATS,
      preview: "next/at/k01.mp4?v=w3",
      poster: "next/at/k01.jpg?v=w3",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        // formats[0] sets keys the other looks must not inherit (a look leaves out what it doesn't use)
        const base = Object.assign({}, FORMATS[0]);
        if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
        const F = Object.assign(base, opt.format || {});
        const media = ((ed && ed.media) || []).filter((m) => m && (m.type === "video" || m.type === "image"));
        if (!media.length) throw new Error(MSG_NONE);
        if (media.length === 1) throw new Error(MSG_ONE);
        if (media.length > MAX_ROUNDS * 2) throw new Error(MSG_MANY(media.length));
        if (media.length % 2) throw new Error(MSG_ODD(media.length));
        const rounds = media.length / 2;
        // a tease or a reveal under a second can't be followed (the needs ask for at least 1 second each)
        if (media.some((m) => m.type === "video" && !(+m.duration >= 1))) throw new Error(MSG_SHORT);

        // 1) the question and the answers (typed, or the fixed heading and no tally)
        const typed = Array.isArray(opt.labels) ? opt.labels : [];
        const R = readLines(typed);
        if (R.answers.length && R.answers.length !== rounds) throw new Error(MSG_ANS(R.answers.length, rounds));
        const question = R.question || DEFAULT_Q;
        const marks = R.answers.length === rounds ? R.answers : null;

        // 2) the timeline: tease, reveal, tease, reveal…
        const clips = [], spans = [];
        let t = 0;
        const TEASE = Math.max(1, +F.tease || 4.6), REVEAL = Math.max(1, +F.reveal || 4.2), SLOW = F.slow > 0 && F.slow < 1 ? F.slow : 1;
        const last = rounds - 1, closeExtra = F.close === "score" ? 2.2 : 0;
        for (let r = 0; r < rounds; r++) {
          const a = media[2 * r], b = media[2 * r + 1];
          // the tease: from the start (the things before anyone touches them); a photo is held as long
          let tLen;
          if (a.type === "image") { tLen = TEASE; clips.push({ mediaId: a.id, dur: tLen }); }
          else {
            const d = Math.max(0.3, +a.duration || 0), s0 = d > TEASE + 0.6 ? Math.min(0.25, d * 0.05) : 0;
            tLen = Math.min(TEASE, d - s0);
            clips.push({ mediaId: a.id, in: s0, out: s0 + tLen });
          }
          const ts = t; t += tLen;
          // the reveal: from its start (the creator starts it just before the cut), in slow motion on the slow look
          let rLen, want = REVEAL + (r === last ? closeExtra : 0);
          if (b.type === "image") { rLen = Math.min(want, 3); clips.push({ mediaId: b.id, dur: rLen }); }
          else {
            const d = Math.max(0.3, +b.duration || 0), src = Math.min(d, want * SLOW);
            rLen = src / SLOW;
            clips.push(Object.assign({ mediaId: b.id, in: 0, out: src }, SLOW !== 1 ? { speed: SLOW } : {}));
          }
          spans.push({ r: r, ts: ts, te: t, rs: t, re: t + rLen });
          t += rLen;
        }
        const LEN = t;

        // 3) the texts
        const texts = [], overlays = [];
        const maxW = FW - 2 * 90;
        const qText = (s, start, dur, y) => {
          if (dur <= 0.05) return;
          const end = start + dur < LEN - 0.05;
          if (F.q === "pill") {
            const W2 = wrap2(s, F.qPx, maxW - 60, 34, 700);
            texts.push(text({ text: W2.lines.join("\n"), start: start, dur: dur, size: U(W2.px), weight: 700, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
              boxOpacity: 1, boxRadius: W2.lines.length > 1 ? 0.22 : 0.3, y: y / FH, animIn: start < 0.05 ? null : "fade", animOut: end ? "fade" : null, animOutLen: 0.15 }));
          } else if (F.q === "italic") {
            const W2 = wrap2(s, F.qPx, maxW, 36, 800, true);
            texts.push(text({ text: W2.lines.join("\n"), start: start, dur: dur, size: U(W2.px), weight: 800, italic: true, shOpacity: 0.62, y: y / FH,
              animIn: start < 0.05 ? null : "fade", animOut: end ? "fade" : null, animOutLen: 0.15 }));
          } else {
            const W2 = wrap2(s, F.qPx, maxW, 30, 600);
            texts.push(text({ text: W2.lines.join("\n"), start: start, dur: dur, size: U(W2.px), weight: 600, shOpacity: 0.7, y: (y + (W2.lines.length - 1) * W2.px * 0.55) / FH,
              animIn: start < 0.05 ? null : "fade", animOut: end ? "fade" : null, animOutLen: 0.15 }));
          }
        };
        // the question, in the look's way (a "Round N" line goes under it as part of the same text)
        spans.forEach((sp) => {
          const r = sp.r;
          let s = null, e = null;
          if (F.qWhen === "all") { if (r === 0) { s = 0; e = LEN; } }
          else if (F.qWhen === "first") { if (r === 0) { s = 0; e = sp.te; } }
          else if (F.qWhen === "round") { s = sp.ts; e = sp.re; }
          else { s = sp.ts; e = sp.te; }
          if (s == null) return;
          if (F.spot && e > sp.te) e = sp.te;                       // the reveal gets "Did you spot it?" instead
          if (F.close === "score" && r === rounds - 1) e = Math.min(e, LEN - 2.2);
          const label = F.round && rounds > 1 ? question + "\nRound " + (r + 1) : question;
          if (F.round && rounds > 1) {
            // two lines: the question (wrapped to fit) and the round under it, one text block
            const W2 = wrap2(question, F.qPx, maxW, 30, 600), lines = W2.lines.concat("Round " + (r + 1));
            texts.push(text({ text: lines.join("\n"), start: s, dur: e - s - 0.02, size: U(W2.px), weight: 600, shOpacity: 0.7, y: (F.qY + (lines.length - 1) * W2.px * 0.55) / FH,
              animIn: s < 0.05 ? null : "fade", animOut: e < LEN - 0.05 ? "fade" : null, animOutLen: 0.15 }));
          } else qText(label, s, e - s - 0.02, F.qY);
          if (F.spot) qText(SPOT, sp.rs, (F.close === "score" && r === rounds - 1 ? LEN - 2.2 : sp.re) - sp.rs - 0.02, F.qY);
        });
        // the round counter, top right
        if (F.counter && rounds > 1) spans.forEach((sp) => {
          const s = (sp.r + 1) + "/" + rounds, px = 44, w = widthOf(s, px, 700);
          texts.push(text({ text: s, start: sp.ts, dur: sp.re - sp.ts - 0.02, size: U(px), weight: 700, shOpacity: 0.7, x: (FW - 80 - w / 2) / FW, y: 190 / FH, animIn: null }));
        });
        // the 3-2-1: a ring with the number, running out exactly as the reveal starts
        if (F.ring) spans.forEach((sp) => {
          const tLen = sp.te - sp.ts, n = tLen >= 3.15 ? 3 : tLen >= 2.1 ? 2 : 0;
          if (!n) return;
          const c0 = sp.te - n;
          overlays.push({ canvas: ring(), start: c0, dur: n - 0.04, x: 0.5, y: F.ringY / FH, scale: 0.25, name: "countdown " + (sp.r + 1) });
          for (let k = n; k >= 1; k--) {
            const s = sp.te - k;
            texts.push(text({ text: String(k), start: s, dur: k === 1 ? 0.96 : 0.995, size: U(116), weight: 600, shadow: false, opacity: 0.9, y: F.ringY / FH, animIn: "fade", animInLen: 0.06 }));
          }
        });
        // the tally: one mark per round as its reveal lands, only from the creator's own answers
        if (F.tally && marks) {
          const px = 100, gap = 24;
          let x = 72;
          spans.forEach((sp, k) => {
            const m = marks[k], w = widthOf(m.mark, px, 800);
            const at = sp.rs + Math.min(1.4, (sp.re - sp.rs) * 0.45);
            texts.push(text({ text: m.mark, start: at, dur: Math.max(0.3, LEN - at), size: U(px), weight: 800, shOpacity: 0.35,
              color: m.kind === "real" ? GREEN : m.kind === "made" ? RED : "#ffffff", x: (x + w / 2) / FW, y: 190 / FH, animIn: "pop", animInLen: 0.25 }));
            x += w + gap;
          });
        }
        // the closing question, held over the last reveal
        if (F.close === "score") {
          const s = Math.max(spans[rounds - 1].rs + 0.6, LEN - 2.2);
          qText(SCORE, s, LEN - s, F.qY);
        }

        const kinds = marks ? marks.map((m) => m.mark).join(" ") : "";
        return {
          clips: clips,
          texts: texts,
          overlays: overlays,
          sfx: [],
          // the real ones are music-only: a light track under the rounds (the creator can swap it)
          music: { query: "playful upbeat", gain: 0.45 },
          summary: rounds + " round" + (rounds === 1 ? "" : "s") + ", question \"" + question + "\"" + (R.question ? "" : R.tooLong ? " (your question is longer than " + MAX_Q + " letters, so it was left out: shorten it to show it)" : " (type your own on the first line)") +
            (marks ? (F.tally ? ", tally " + kinds : ", answers " + kinds + " (this look has no tally)") : ", no tally (type one answer per round to add one)") +
            (R.extra.length ? "; left out: \"" + R.extra.join("\", \"") + "\"" : "") + "."
        };
      }
    });
    return true;
  }

  // it can load before or after autotemplates.js
  if (!install()) {
    let tries = 0;
    const again = () => { if (!install() && ++tries < 40) setTimeout(again, 100); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", again, { once: true }); else setTimeout(again, 0);
  }
})();
