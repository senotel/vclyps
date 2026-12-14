/* ═══════════════════════════════════════════════════════════
   next/at/r15.js: Until it's a 10 (auto template rank-until-10)
   Made from the ranking format R15 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r15.py, seven real short videos).

   One day of a serial quest ("packing my dad's lunch until he rates one a 10/10"). From the first frame two small plain
   lines sit at the top, the same on every shot: "Day 5" and the goal. When the creator asks for the score, a blank
   sticky note with the question shows over a dark screen. Then ONE closing shot: the judge's score on a sticky note
   (the one big thing: the number), the judge's remarks written in one at a time as they are said, and a single plain
   line under it ("NOT YET."; at a 10, "FINALLY. THAT'S A 10." in gold). Nearly never a 10, so the next
   day is the cliffhanger. The paper is a picture (the notes' paper, a soft shade at the top and the dark screen); every
   word and the number is an editor text, so all of it can be changed by hand after.
   The score is only what is said ("eight out of ten", "8.5 out of 10"); nothing is made up.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm, clamp = T.clamp;
  const findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const PX = 1920 / 420;
  const FW = 1080, FH = 1920;
  const PLAIN = "Outfit", HAND = "Permanent Marker";
  const INK = "#222878", NOTE_TOP = [253, 236, 120], NOTE_BOT = [243, 214, 92];
  const RED = "#be1e28", ORANGE = "#c85514", BLUE = "#146e96", GREEN = "#14823c", GOLD = "#ffc928";
  const ROT = 4;                                      // the notes lean 4 degrees clockwise
  const TOP_DAY_Y = 150, TOP_STEP = 66, TOP_PX = 46;  // the day line and the goal line(s), small and plain
  const ASK = { cx: 540, cy: 1000, k: 1.2, w: 640, h: 620 };
  const SCORE = { cx: 540, cy: 900, k: 1.3, w: 640, h: 620 };
  const FINAL_Y = 1400, FINAL_PX = 50, CAP_Y = 1590 / 1920;
  const MAX_COMMENTS = 3;
  const NUMW = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

  // ── the pictures: the notes' paper, the shade at the top, the dark screen ──
  function canvas(w, h) { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; }

  // a blank sticky note with a soft shadow, leaning ROT degrees. Returned with the room around it, so a text can sit on it.
  function paper(n) {
    const w = n.w * n.k, h = n.h * n.k, pad = 150;
    const c = canvas(w + pad * 2, h + pad * 2), g = c.getContext("2d");
    g.translate(c.width / 2, c.height / 2);
    g.rotate((ROT * Math.PI) / 180);
    g.shadowColor = "rgba(0,0,0,0.55)"; g.shadowBlur = 34; g.shadowOffsetY = 24;
    g.fillStyle = "rgb(" + NOTE_TOP.join(",") + ")";
    g.fillRect(-w / 2, -h / 2, w, h);
    g.shadowColor = "transparent";
    const grad = g.createLinearGradient(0, -h / 2, 0, h / 2);          // a little paper tone, lighter at the top
    grad.addColorStop(0, "rgb(" + NOTE_TOP.join(",") + ")"); grad.addColorStop(1, "rgb(" + NOTE_BOT.join(",") + ")");
    g.fillStyle = grad; g.fillRect(-w / 2, -h / 2, w, h);
    return c;
  }
  // black fading to nothing over the top third, so the small text reads on any footage
  function shade() {
    const c = canvas(216, 115), g = c.getContext("2d");
    for (let y = 0; y < c.height; y++) { g.fillStyle = "rgba(0,0,0," + (0.55 * Math.pow(1 - y / c.height, 1.3)).toFixed(3) + ")"; g.fillRect(0, y, c.width, 1); }
    return c;
  }
  // the dark screen the notes lie on (the footage shows faintly through). A picture's longer side is `scale` frame widths, so it is sized FH / FW.
  function screen() { const c = canvas(54, 96), g = c.getContext("2d"); g.fillStyle = "rgba(22,22,26,0.92)"; g.fillRect(0, 0, c.width, c.height); return c; }

  // ── small helpers ──
  function cleanLine(s, max) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, max); }
  function wordCut(s, max) { const t = cleanLine(s, 400); if (t.length <= max) return t; const c = t.slice(0, max + 1), sp = c.lastIndexOf(" "); return (sp > max / 2 ? c.slice(0, sp) : t.slice(0, max)).replace(/[\s,;:-]+$/, ""); }
  // break text into lines of at most `max` letters at spaces
  function wrap(text, max) {
    const out = []; let cur = "";
    String(text).split(" ").filter(Boolean).forEach((w) => { const t = cur ? cur + " " + w : w; if (cur && t.length > max) { out.push(cur); cur = w; } else cur = t; });
    if (cur) out.push(cur);
    return out;
  }
  const fmtScore = (s) => (Math.abs(s - Math.round(s)) < 1e-9 ? String(Math.round(s)) : s.toFixed(1).replace(/0$/, ""));
  const emHand = (str) => str.split("").reduce((s, ch) => s + (ch === "." ? 0.34 : 0.505), 0);   // Permanent Marker, em per character

  /* every "N out of ten" in the words: { score, i } with i the first word of the number. The transcriber may split 8.5 into
     "8" and ".5", or write it as words ("eight point five"), so both are read. "lunch out of ten" (the question) has no number. */
  function spokenScores(words) {
    const out = [];
    for (let i = 2; i + 2 < words.length; i++) {
      if (norm(words[i].w) !== "out" || norm(words[i + 1].w) !== "of" || ["ten", "10"].indexOf(norm(words[i + 2].w)) < 0) continue;
      const raw = String(words[i - 1].w).trim();
      let m = /^\.(\d+)[,.!?]*$/.exec(raw);
      if (m && i >= 2 && /^\d+[,.]?$/.test(String(words[i - 2].w).trim())) { out.push({ score: parseFloat(parseInt(words[i - 2].w, 10) + "." + m[1]), i: i - 2 }); continue; }
      m = /^(\d+(?:\.\d+)?)[,.!?]*$/.exec(raw);
      if (m) { out.push({ score: parseFloat(m[1]), i: i - 1 }); continue; }
      const n = NUMW[norm(raw)];
      if (n == null) continue;
      if (i >= 3 && norm(words[i - 2].w) === "point" && NUMW[norm(words[i - 3].w)] != null) out.push({ score: NUMW[norm(words[i - 3].w)] + n / 10, i: i - 3 });
      else out.push({ score: n, i: i - 1 });
    }
    return out;
  }

  /* Formats: the same answer drawn the way one real "until it's a 10" video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/rank2/R15-until-its-a-10/FORMATS.md). formats[0] is the look above, unchanged. What build() reads (px on 1080 x 1920):
       top     "lines" (Day and the goal, small, at the top) | "corner" (only "Day 5", top-left) | "none";  topY, topPx, topColor,
               topUntil "score" | "end" | seconds;  topShade  the soft shade behind them
       ask     the question note (askScreen: on the dark screen)
       reveal  "note" (the score on a sticky note) | "plain" (the number in white words) | "pill" (a white pill) | "line" (one coloured line)
               | "under" (one small line under the top lines);  revealY, revealPx, screen (the dark screen behind it), noteK, revealHold (s; 0 = on)
       remarks the judge's remarks written in;  closing  the "NOT YET." line
       cap, capY  captions (the person's own pick wins; none set keeps the editor's own) */
  const FORMATS = [
    { id: "sticky-note", name: "Sticky note", ref: "https://www.tiktok.com/@flowcookofficial/video/7614623142111169822",
      top: "lines", topShade: true, ask: true, askScreen: true, reveal: "note", screen: true, remarks: true, closing: true, cap: null },
    { id: "note-on-footage", name: "Note on footage", ref: "https://www.tiktok.com/@flowcookofficial/video/7608710880548703518",
      top: "lines", topShade: true, reveal: "note", noteK: 1.0, revealY: 960, remarks: true, cap: "minimal", capY: 0.8 },
    { id: "low-caption", name: "Low caption", ref: "https://www.tiktok.com/@lauren_bakes_and_makes/video/7144871830011104517",
      top: "lines", topY: 1330, topPx: 50, topColor: "#9ad8ff", topUntil: 4, reveal: "line", revealY: 560, revealPx: 64, cap: "minimal", capY: 0.5 },
    { id: "top-lines-stay", name: "Top lines stay", ref: "https://www.tiktok.com/@rd_eats/video/7085704527122369835",
      top: "lines", topUntil: "end", reveal: "under", revealPx: 46, cap: "classic", capY: 0.72 },
    { id: "mid-lines", name: "Mid lines", ref: "https://www.tiktok.com/@nourished.by.mads/video/7093666811195051310",
      top: "lines", topY: 560, topPx: 54, topUntil: 3, reveal: "plain", revealY: 640, revealPx: 120, cap: "classic", capY: 0.72 },
    { id: "small-captions", name: "Small captions", ref: "https://www.tiktok.com/@itssandwichking/video/7649765671206800662",
      top: "none", reveal: "pill", revealY: 1190, revealPx: 56, cap: "minimal", capY: 0.5 },
    { id: "bold-words", name: "Bold words", ref: "https://www.tiktok.com/@amateajbben/video/7594119028130598174",
      top: "none", reveal: "plain", revealY: 820, revealPx: 210, revealHold: 3, cap: "punch", capY: 0.72 },
    { id: "score-pill", name: "Score pill", ref: "made",
      top: "lines", topShade: true, reveal: "pill", revealY: 900, revealPx: 80, closing: true, cap: "classic", capY: 0.78 },
    { id: "big-number", name: "Big number", ref: "made",
      top: "lines", topShade: true, reveal: "plain", revealY: 820, revealPx: 230, screen: true, remarks: true, closing: true, cap: "classic", capY: 0.78 },
    { id: "day-corner", name: "Day in the corner", ref: "made",
      top: "corner", reveal: "note", screen: true, closing: true, cap: "classic", capY: 0.78 },
    { id: "question-note", name: "Question note", ref: "made",
      top: "none", ask: true, askScreen: false, reveal: "plain", revealY: 820, revealPx: 200, revealHold: 3, cap: "classic", capY: 0.72 }
  ];
  // what a format doesn't name it leaves out
  const QUIET = { top: "none", topY: TOP_DAY_Y, topPx: TOP_PX, topColor: "#ffffff", topUntil: "score", topShade: false, ask: false, askScreen: false,
    reveal: "note", revealY: SCORE.cy, revealPx: 190, revealHold: 0, screen: false, noteK: SCORE.k, remarks: false, closing: false, cap: null, capY: 0.72 };

  const TPL = {
    id: "rank-until-10", name: "Until it's a 10", lane: "rank", look: "rank", formats: FORMATS,
    about: "One day of a series: \"Day 5\" and your goal sit at the top from the first frame, then a sticky note shows the score you say, with a few of the judge's remarks and one plain line under it.",
    steps: ["You film one day, then say the goal, ask for the score and give the judge's score out loud", "Ethlenos listens for the day, the goal, the score and the remarks", "The score note lands when the score is said, the remarks are written in as they are said. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of one day: you making or doing the thing, with your voice on it", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "About 15 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 12 && m[0].duration <= 150, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say it out loud: the day and the goal (\"day five of packing my dad's lunch until he rates one a ten\"), the question if you like, and the score as \"N out of ten\". A remark or two after the score gets written on the note", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 5,
    preview: "next/at/r15.mp4",
    poster: "next/at/r15.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Until it's a 10\". One day of a series where the creator keeps doing something until a judge scores it a 10 out of 10 (for example packing a dad's lunch). The goal shows as two small lines at the top from the first frame. When the creator asks for the score, a blank sticky note with the question shows. When the judge's score is said, a sticky note with the big number lands, the judge's remarks are written on it one at a time as they are said, and one plain line closes the video.\n" +
        "RULES: take only what is said. Never invent a score, a remark or a day. \"score\" is the one score said for today, a number from 0 to 10, decimals allowed (\"eight and a half out of ten\" is 8.5). \"scoreSay\" is where it is said, from the number through \"ten\", copied as written (even misheard). \"remarks\" are what the judge says about the food, the work or the result after or around the score, as short notes of at most 24 letters each, in the creator's words, at most " + MAX_COMMENTS + " (leave the list empty when there are none); each has \"say\" where it is said. \"day\" is the day number if the creator says it (\"day five\" is 5), else null. \"goal\" is the goal as the creator states it, short, lower case, at most 60 letters, e.g. \"packing my dad's lunch until he rates one a 10/10\" (empty when not said). \"ask\" is the question put to the judge, if the creator asks one (e.g. \"rate today's lunch out of 10\"), with \"say\" where it is asked; leave it out if no question is asked.\n" +
        "JSON to return:\n{\n \"day\": 5,\n \"goal\": \"packing my dad's lunch until he rates one a 10/10\",\n \"ask\": {\"text\": \"rate today's lunch out of 10\", \"say\": \"the transcript word(s) where the question is asked\"},\n \"score\": 8.5,\n \"scoreSay\": \"the transcript word(s) where the score is said\",\n \"remarks\": [{\"text\": \"rice a bit dry\", \"say\": \"the transcript word(s) where it is said\"}]\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, QUIET, (o && o.format) || FORMATS[0]);
      if (!A || typeof A !== "object") throw new Error("Nothing came back for this video. Try again.");
      const len = ed.length;

      // 1) the score and the moment it is said: what was said, never invented
      const spoken = spokenScores(words);
      let score = parseFloat(A.score), at = -1;
      if (spoken.length) {
        const hit = spoken.filter((s) => Math.abs(s.score - score) < 0.01).pop() || spoken[spoken.length - 1];
        score = hit.score; at = hit.i;
      } else if (A.scoreSay) at = findSaid(words, A.scoreSay, 0);
      if (!(score >= 0 && score <= 10) || at < 0) throw new Error("No score was heard. Say the judge's score out loud, like \"eight out of ten\" or \"8.5 out of 10\", then try again.");
      score = Math.round(score * 10) / 10;
      const tScore = Math.max(0.3, words[at].s - 0.05);
      if (len - tScore < 1.5) throw new Error("The score comes too close to the end of the video. Leave a few seconds after it, then try again.");
      const revealEnd = len - tScore > 9.5 ? tScore + 9 : len;
      const win = score >= 10;
      const col = win ? GREEN : score < 5 ? RED : score < 8 ? ORANGE : BLUE;

      // 2) the question: shown from where it is asked, until the score (at most 2.4 s); skipped when there is no room for it
      let ask = null;
      const askText = cleanLine(A.ask && A.ask.text, 44) || "rate it out of 10";
      const ai = A.ask && A.ask.say ? findSaid(words, A.ask.say, 0) : -1;
      if (ai >= 0 && words[ai].s < tScore - 1.0) ask = { t0: Math.max(0, words[ai].s - 0.05), t1: Math.min(words[ai].s + 2.4, tScore - 0.2) };
      else if (ai < 0 && tScore >= 5) ask = { t0: tScore - 2.0, t1: tScore - 0.3 };   // not asked out loud: a beat of the note before the score
      if (ask && ask.t1 - ask.t0 < 1.0 || !F.ask) ask = null;

      // 3) the remarks: written on as they are said, after the score; one not said (or said before the score) comes a beat after the last
      const remarks = [];
      let from = at + 1, prev = tScore + 0.55;
      (F.remarks && Array.isArray(A.remarks) ? A.remarks : []).slice(0, MAX_COMMENTS + 2).forEach((r) => {
        // a remark is never cut inside a word: up to 32 letters, cut at a space, and a long one is written a little smaller
        const text = wordCut(r && r.text, 32);
        if (!text || remarks.length >= MAX_COMMENTS) return;
        const ri = r.say ? findSaid(words, r.say, from) : -1;
        if (r.say && ri < 0) return;   // a remark that cannot be found in the words is not written on the note
        let t = ri >= 0 ? words[ri].s : prev + 0.45 + (remarks.length ? 0 : 0.5);
        if (ri >= 0) from = ri + 1;
        t = Math.max(t, prev + 0.45, tScore + 0.9);
        if (t > revealEnd - 0.8) return;
        remarks.push({ text: text, t: t }); prev = t;
      });
      let tFinal = Math.max(tScore + 1.2, remarks.length ? remarks[remarks.length - 1].t + 0.6 : 0);
      tFinal = Math.min(tFinal, revealEnd - 1.0);

      // 4) the day and the goal, the same on every shot until the score
      const day = parseInt(A.day, 10) > 0 && parseInt(A.day, 10) < 10000 ? parseInt(A.day, 10) : null;
      const goal = cleanLine(A.goal, 64);
      const goalLines = !goal ? [] : goal.length > 33 && goal.indexOf(" until ") > 0 ? [goal.slice(0, goal.indexOf(" until ")), goal.slice(goal.indexOf(" until ") + 1)].reduce((a, l) => a.concat(wrap(l, 33)), []) : wrap(goal, 33);

      const texts = [], sfx = [], overlays = [];
      const text = (o) => {
        const t = Object.assign({ color: "#ffffff", font: PLAIN, weight: 800, shadow: false, animIn: "fade", animInLen: 0.2 }, o, { size: o.px / PX, x: o.cx / FW, y: o.cy / FH });
        delete t.px; delete t.cx; delete t.cy;
        return t;
      };
      // a text sitting on a note: its offset from the note's centre turned with the note
      const sin = Math.sin((ROT * Math.PI) / 180), cos = Math.cos((ROT * Math.PI) / 180);
      const onNote = (n, dx, dy) => ({ cx: n.cx + dx * cos - dy * sin, cy: n.cy + dx * sin + dy * cos, rotate: ROT });
      const plain = { strokeColor: "#000000", strokeW: 0.08 };

      // the day and the goal: small plain lines (at the top, or where the format puts them), or "Day 5" alone in the corner
      const topEnd = F.topUntil === "end" ? len : F.topUntil === "score" ? tScore : Math.min(F.topUntil, tScore);
      const step = TOP_STEP * F.topPx / TOP_PX;
      let underY = F.topY;
      if (F.top === "lines") {
        const col0 = F.topColor;
        if (day != null) texts.push(text(Object.assign({ text: "Day " + day, start: 0, dur: topEnd, px: F.topPx, cx: 540, cy: F.topY, weight: 700, color: col0 }, plain)));
        if (goalLines.length) texts.push(text(Object.assign({ text: goalLines.join("\n"), start: 0, dur: topEnd, px: F.topPx, cx: 540, lineH: step / F.topPx, color: col0,
          cy: (day != null ? F.topY + step : F.topY) + ((goalLines.length - 1) * step) / 2, weight: 600 }, plain)));
        underY = F.topY + step * ((day != null ? 1 : 0) + goalLines.length);
        if (F.topShade && (day != null || goalLines.length)) overlays.push({ canvas: shade(), start: 0, dur: topEnd, x: 0.5, y: 288 / FH, scale: 1, name: "top shade" });
      } else if (F.top === "corner" && day != null) {
        const t = "Day " + day;
        texts.push(text(Object.assign({ text: t, start: 0, dur: topEnd, px: F.topPx, cx: 56 + t.length * F.topPx * 0.3, cy: F.topY, weight: 700 }, plain)));
      }

      // 5) the question note (on the dark screen)
      if (ask) {
        const d = ask.t1 - ask.t0;
        if (F.askScreen) overlays.push({ canvas: screen(), start: ask.t0, dur: d, x: 0.5, y: 0.5, scale: FH / FW, name: "dark screen" });
        const pc = paper(ASK);
        overlays.push({ canvas: pc, start: ask.t0, dur: d, x: ASK.cx / FW, y: ASK.cy / FH, scale: pc.width / FW, name: "question note" });
        const lines = wrap(askText, 17).slice(0, 3), px = 70 * ASK.k, step = 100 * ASK.k;
        texts.push(text(Object.assign({ text: lines.join("\n"), start: ask.t0 + 0.05, dur: d - 0.05, px: px, font: HAND, weight: 400, color: INK, animIn: "pop", animInLen: 0.3, lineH: step / px },
          onNote(ASK, 0, (-80 + (100 * (lines.length - 1)) / 2) * ASK.k))));
        texts.push(text(Object.assign({ text: ":)", start: ask.t0 + 0.2, dur: d - 0.2, px: 80 * ASK.k, font: HAND, weight: 400, color: INK, animIn: "pop", animInLen: 0.3 },
          onNote(ASK, 0, (-80 + 100 * lines.length + 30) * ASK.k))));
        sfx.push({ name: "pop", start: ask.t0, gain: 0.4, why: "the question note shows" });
      }

      // 6) the score: the number is the one big thing (on a note, or in plain words); the remarks and the closing line stay quiet
      const rEnd = F.revealHold ? Math.min(revealEnd, tScore + F.revealHold) : F.reveal === "note" || F.screen ? revealEnd : len;
      const rd = rEnd - tScore, num = fmtScore(score);
      if (F.screen) overlays.push({ canvas: screen(), start: tScore, dur: rd, x: 0.5, y: 0.5, scale: FH / FW, name: "dark screen" });
      let remarkAt = null, closeY = FINAL_Y;
      if (F.reveal === "note") {
        const N = { cx: 540, cy: F.revealY, k: F.noteK, w: SCORE.w, h: SCORE.h };
        const sp = paper(N);
        overlays.push({ canvas: sp, start: tScore, dur: rd, x: N.cx / FW, y: N.cy / FH, scale: sp.width / FW, name: "score note" });
        const nPx = 190 * N.k, tPx = 84 * N.k, wN = emHand(num) * nPx, wT = 1.55 * tPx, gap = 8;
        const ny = (190 - 310) * N.k;
        texts.push(text(Object.assign({ text: num, start: tScore + 0.05, dur: rd - 0.05, px: nPx, font: HAND, weight: 400, color: col, animIn: "pop", animInLen: 0.4 },
          onNote(N, -(wN + gap + wT) / 2 + wN / 2, ny))));
        texts.push(text(Object.assign({ text: "/10", start: tScore + 0.05, dur: rd - 0.05, px: tPx, color: INK, animIn: "pop", animInLen: 0.4 },
          onNote(N, -(wN + gap + wT) / 2 + wN + gap + wT / 2, ny + 32 * N.k))));
        remarkAt = (i) => Object.assign({ px: 52 * N.k, font: HAND, weight: 400, color: INK }, onNote(N, 0, (50 + 74 * i) * N.k));
      } else if (F.reveal === "plain") {
        const nPx = F.revealPx, tPx = Math.round(nPx * 0.42), wN = num.length * nPx * 0.56, wT = 3 * tPx * 0.56, gap = 10, x0 = 540 - (wN + gap + wT) / 2;
        texts.push(text(Object.assign({ text: num, start: tScore + 0.05, dur: rd - 0.05, px: nPx, cx: x0 + wN / 2, cy: F.revealY, animIn: "pop", animInLen: 0.3 }, plain)));
        texts.push(text(Object.assign({ text: "/10", start: tScore + 0.05, dur: rd - 0.05, px: tPx, cx: x0 + wN + gap + wT / 2, cy: F.revealY + nPx * 0.29 - tPx * 0.29 + nPx * 0.1, animIn: "pop", animInLen: 0.3 }, plain)));
        remarkAt = (i) => Object.assign({ px: 50, cx: 540, cy: F.revealY + nPx * 0.6 + 40 + 72 * i, weight: 600 }, plain);
        closeY = Math.max(FINAL_Y, F.revealY + nPx * 0.6 + 40 + 72 * remarks.length + 40);
      } else {
        const line = num + "/10";
        const look = F.reveal === "pill" ? { color: INK, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.4, cy: F.revealY }
          : F.reveal === "line" ? Object.assign({ color: "#ff8fab", cy: F.revealY }, plain)
          : Object.assign({ cy: underY + 6, weight: 700 }, plain);   // "under": one more small line under the top lines
        texts.push(text(Object.assign({ text: line, start: tScore + 0.05, dur: rd - 0.05, px: F.revealPx, cx: 540, animIn: F.reveal === "under" ? "fade" : "pop", animInLen: 0.3 }, look)));
      }
      if (remarkAt) remarks.forEach((r, i) => {
        const at = remarkAt(i);
        texts.push(text(Object.assign({ text: r.text, start: r.t, dur: rEnd - r.t, animIn: "pop", animInLen: 0.25 }, at, r.text.length > 22 ? { px: at.px * 22 / r.text.length } : {})));
        sfx.push({ name: "pop", start: r.t, gain: 0.25, why: "a remark is written in" });
      });
      if (F.closing && tFinal < rEnd - 0.5) {
        // re-audit 2026-12-14: no "DAY N TOMORROW." any more: it promised a next day the creator never said (and the real videos have no such line)
        const closing = win ? "FINALLY. THAT'S A 10." : "NOT YET.";
        texts.push(text(Object.assign({ text: closing, start: tFinal, dur: rEnd - tFinal, px: FINAL_PX, cx: 540, cy: closeY, color: win ? GOLD : "#ffffff" }, plain)));
      }
      sfx.push({ name: "pop", start: tScore, gain: 0.45, why: "the score lands" });
      sfx.push({ name: win ? "tada" : "ding", start: tScore + 0.6, gain: 0.5, why: win ? "a perfect score" : "the score is in" });

      const have = (n) => ed.hasSound(n);
      return {
        clip: {},
        texts: texts,
        overlays: overlays,
        sfx: sfx.filter((x) => have(x.name)),
        // the first look has none of its own: the goal, the question, the score, the remarks and the closing line are all on screen already
        captions: (o && o.capStyle) || F.cap ? { style: (o && o.capStyle) || F.cap, y: F.capY } : null,
        summary: (day != null ? "Day " + day + ": " : "") + num + "/10 at " + tScore.toFixed(1) + " s" + (remarks.length ? ", " + remarks.length + " remark" + (remarks.length === 1 ? "" : "s") : "") + (ask ? ", the question note" : "")
      };
    }
  };

  T.add(TPL);
})();
