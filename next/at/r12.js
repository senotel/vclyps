/* ═══════════════════════════════════════════════════════════
   next/at/r12.js: Taste-and-rank leaderboard   id "rank-taste"
   A ranking format built from real tasting-and-ranking videos (ethlenos-dev, NO UPLOAD/autotemplate, R12).
   Your video plays full screen. formats[0] is the look of the most-watched reference (cc.campbell, 762K views): your
   opening line ("Tasting and ranking five lunch dishes") in a small white pill at the top for the first seconds, then
   only plain captions carry the names and scores. The other looks add what their own references show: a tiny
   numbered list in the top-left corner that re-sorts by score and a NAME + score chip low on the left (`leaderboard`,
   formerly formats[0], 2026-12-16), a score line, the final order read out, and so on.
   In the corner list rows never overlap: a new score first makes room (the lower rows step down together), then its row appears.
   Everything is the editor's own texts (plus one soft shade in `leaderboard`), so it can all be changed by hand.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const ET = window.EthAutoTemplates;
  if (!ET) return;
  const clamp = ET.clamp, findSaid = ET._findSaid;

  // sizes are given as pixels on a 1080 x 1920 frame, then turned into the editor's text sizes
  const FW = 1080, FH = 1920, REF = 420;
  const px = (p) => (p / FH) * REF;
  const GOLD = "#ffc928", WHITE = "#ffffff", GREY = "#d7d7d7", INK = "#141418";
  const FONT = "Anton", STACK = '"Anton", "Noto Sans", system-ui, sans-serif';
  const PAD = 56, CHIP_CY = 1560;
  const HOOK = { size: 76, cy: 700 };
  // the list: 46 px rows 62 px apart; at the recap it grows once, by GROW, around its top-left corner
  const LIST = { y: 110, step: 62, size: 46, score: 37, numW: 54, gap: 22, mid: 28 };
  const GROW = 66 / 46, GROW_LEN = 0.6;
  const SLIDE = 0.4;   // how long the lower rows take to step down
  const MAX_PICKS = 8;
  const NUM_WORDS = "zero one two three four five six seven eight nine ten".split(" ");

  let ruler = null;
  // the width in pixels (on a 1080 wide frame) one line of text takes
  function textW(text, size, font) {
    if (!ruler) ruler = document.createElement("canvas").getContext("2d");
    ruler.font = font ? "700 " + size + 'px "' + font + '", system-ui, sans-serif' : "400 " + size + "px " + STACK;
    return ruler.measureText(text).width + size * 0.06;
  }
  // the largest size (not above `size`, not under `min`) at which the text ends inside `maxW`
  function fit(text, size, maxW, min, font) {
    let z = size;
    while (z > (min || 40) && textW(text, z, font) > maxW) z -= 2;
    return z;
  }
  async function fontReady() {
    try { await Promise.race([document.fonts.load('400 56px "Anton"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  }

  const PLAIN = "Inter";   // the formats' plain lines (as the reference videos' own plain type)
  // "TASTING AND RANKING" as a person types it: "Tasting and ranking" (the first line capitalised)
  const sentence = (l, first) => { const t = l.toLowerCase(); return first ? t.charAt(0).toUpperCase() + t.slice(1) : t; };
  /* 2026-12-21 re-audit: no word on screen the creator didn't say. Texts are cut at a word (never mid-word, no dangling
     "and"), and an AI-worded name or hook line is kept only when ET.keepSaid finds every word said; a name falls back
     to the words where it was named, a hook line is left out. */
  const GLUE_END = /\s+(and|or|the|a|an|of|to|with|for|in|on|at|my|&)$/i;
  function cutW(s, n) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    if (s.length <= n) return s;
    const c = s.slice(0, n + 1).lastIndexOf(" ");
    if (c <= 0) return s.split(" ")[0];                               // one long word is kept whole (the size shrinks to fit)
    let t = s.slice(0, c).replace(/[\s,;:&-]+$/, "");
    while (GLUE_END.test(t)) t = t.replace(GLUE_END, "");
    return t;
  }
  const clean = (s, n) => cutW(s, n).toUpperCase();
  // the transcript words from word i that spell `phrase` (as findSaid matched them), punctuation cleaned
  function saidSpan(words, i, phrase) {
    if (i < 0 || !words[i]) return "";
    const want = ET.norm(phrase).replace(/ /g, "").length || 1, out = [];
    let got = 0;
    for (let k = i; k < Math.min(words.length, i + 8) && got < want; k++) { out.push(words[k].w); got += ET.norm(words[k].w).replace(/ /g, "").length; }
    return out.join(" ").replace(/(^|\s)[-']+/g, "$1").replace(/[^\p{L}\p{N} '&-]/gu, "").replace(/\s+/g, " ").trim();
  }
  const fmt = (v) => (v % 1 ? v.toFixed(1) : String(v));
  const base = (o) => Object.assign({ font: FONT, weight: 400, shadow: false, strokeColor: "#000000", strokeW: 0.08, animIn: null }, o);

  // the score as the words spell it: digits ("6", "7.5") or a number word ("six"); else null
  function spoken(w) {
    const t = String(w || "").toLowerCase().replace(/,/g, "");
    const d = t.match(/\d+(\.\d+)?/);
    if (d) return parseFloat(d[0]);
    const n = NUM_WORDS.indexOf(t.replace(/[^a-z]/g, ""));
    return n >= 0 ? n : null;
  }
  // the score said at word i, with a decimal that the transcript split off: "8" ".5", "eight point five", "seven and a half"
  // (re-audit 2026-12-14: "8.5 out of 10" came out as "8" and ".5", and the score showed as 8)
  function spokenAt(words, i) {
    const v = spoken(words[i].w);
    if (v == null || /\d[.,]\d/.test(String(words[i].w))) return v;
    const nx = (k) => (words[i + k] ? String(words[i + k].w).toLowerCase() : "");
    const d = nx(1).match(/^[.,](\d+)/);
    if (d) return v + parseFloat("0." + d[1]);
    const w1 = nx(1).replace(/[^a-z]/g, "");
    if (w1 === "point") { const f = spoken(nx(2)); if (f != null && f < 10) return v + f / 10; }
    if (w1 === "and" && nx(2).replace(/[^a-z]/g, "") === "a" && /^half/.test(nx(3))) return v + 0.5;
    return v;
  }

  // a soft dark shade over the lowest third, so the chip and captions read on any footage (one picture)
  function shade() {
    const h = Math.round(FH * 0.38), cv = document.createElement("canvas"); cv.width = FW; cv.height = h;
    const g = cv.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 10; i++) grad.addColorStop(i / 10, "rgba(0,0,0," + (0.5 * Math.pow(i / 10, 1.2)).toFixed(3) + ")");
    g.fillStyle = grad; g.fillRect(0, 0, FW, h);
    return cv;
  }

  /* Formats: the same answer drawn the way one real tasting video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/rank2/R12-taste-and-rank/FORMATS.md). formats[0] is the pill-and-captions look above (2026-12-16: it was
     `leaderboard`, which adds a corner list and chip its reference lacks). Every look is laid over QUIET below, never over
     formats[0], so a look only gets what it names. What build() reads:
       hook   "pill" (white box) | "plain" (white words, no box) | "none";  hookY, hookPx, hookMax (s), hookCase "upper"|"sentence", hookStay (to the end)
       list   "corner" (the re-sorting list) | "end" (the order builds up from last to first, low and centred, at the recap) | "none"
       chip   the lower-left NAME + score chip;  shade  the soft bottom shade
       nameAt null | { y, px, hold }: the thing's name, plain, when it is named (hold 0 = until the next thing)
       score  null | { x, y, px, hold, box }: "8/10" when the score is said (box = a white pill; hold 0 = until the next thing)
       top1   a small "#1 NAME" line when the order is read out
       cap, capY  the caption style (the person's own pick wins) and height;  sfx  the pop on each name */
  const FORMATS = [
    { id: "pill-captions", name: "Pill and captions", ref: "https://www.tiktok.com/@cc.campbell/video/7562327715102067989",
      hook: "pill", hookY: 215, hookPx: 50, hookMax: 3, hookCase: "sentence", capAfterHook: true, list: "none", cap: "classic", capY: 0.74 },
    { id: "leaderboard", name: "Corner list", ref: "https://www.tiktok.com/@cc.campbell/video/7562327715102067989",
      hook: "pill", list: "corner", chip: true, shade: true, nameAt: null, score: null, top1: false, cap: null, capY: 0.69, sfx: true },
    { id: "corner-score", name: "Small corner score", ref: "https://www.tiktok.com/@bigdaddybsfoods/video/7555522392748248342",
      hook: "plain", hookY: 860, hookPx: 58, hookMax: 3, hookCase: "sentence", capAfterHook: true, list: "none",
      score: { x: 0.2, y: 0.2, px: 50, hold: 5 }, cap: "minimal", capY: 0.7 },
    { id: "end-list", name: "List at the end", ref: "https://www.tiktok.com/@paigeeatsgood/video/7641361346893843742",
      hook: "plain", hookY: 1380, hookPx: 58, hookMax: 3, hookCase: "sentence", capAfterHook: true, list: "end", cap: "minimal", capY: 0.42 },
    { id: "name-on-top", name: "Name on top", ref: "https://www.tiktok.com/@abigailfmarquez/video/7487973893106355474",
      hook: "none", list: "none", nameAt: { y: 0.12, px: 44, hold: 1.6 }, score: { x: 0.5, y: 0.12, px: 54, hold: 3 }, cap: "one-word", capY: 0.53 },
    { id: "captions-only", name: "Captions only", ref: "https://www.tiktok.com/@loganconover_/video/7670574549838105886",
      hook: "none", list: "none", top1: true, cap: "classic", capY: 0.72 },
    { id: "score-pill", name: "Score pills", ref: "https://www.tiktok.com/@itscafesunday/video/7585409559888530718",
      hook: "plain", hookY: 560, hookPx: 70, hookMax: 3, hookCase: "sentence", capAfterHook: true, list: "none",
      score: { x: 0.5, y: 0.5, px: 60, hold: 2.5, box: true }, cap: "minimal", capY: 0.1 },
    { id: "name-score", name: "Name and score", ref: "https://www.tiktok.com/@thetacofiend/video/7631344421933534478",
      hook: "none", list: "none", nameAt: { y: 0.16, px: 50, hold: 0 }, score: { x: 0.5, y: 0.195, px: 50, hold: 0 }, cap: "minimal", capY: 0.7 },
    { id: "title-stays", name: "Title stays", ref: "https://www.tiktok.com/@jaceyadler/video/7350045071347338542",
      hook: "plain", hookY: 450, hookPx: 52, hookStay: true, list: "none", score: { x: 0.5, y: 0.31, px: 52, hold: 3 }, cap: "minimal", capY: 0.76 },
    { id: "list-only", name: "List only", ref: "made", hook: "none", list: "corner", cap: "classic", capY: 0.72 },
    { id: "big-score", name: "Big score", ref: "made", hook: "none", list: "none", score: { x: 0.5, y: 0.42, px: 150, hold: 1.6 }, cap: "classic", capY: 0.72 }
  ];
  // a format leaves out what it doesn't name: no chip, no shade, no sounds on names
  const QUIET = { hook: "none", hookY: HOOK.cy, hookPx: HOOK.size, hookMax: 3.8, hookCase: "upper", hookStay: false, list: "none", chip: false, shade: false, nameAt: null, score: null, top1: false, cap: null, capY: 0.69, sfx: false };

  ET.add({
    id: "rank-taste", name: "Taste-and-rank leaderboard", lane: "rank", formats: FORMATS,
    about: "Taste or try things one at a time and say a score for each. What you are ranking sits in a small white label at the top for the first seconds, then your own words carry the names and scores. Some looks add each score on screen, or a small list that re-sorts itself as you go.",
    steps: ["Open with what you are ranking, then name each thing and say its score out loud", "Ethlenos listens for each name and each score you say", "Your names and scores show as you say them, in the look of a real tasting video. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you, or your footage with a voice-over, in one take", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 4 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 240, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Open with what you are ranking (“Tasting and ranking five lunch dishes”). For each thing say its name, then its score: “Next, pizza… eight out of ten.” At the end you can read the order out. 2 to 8 things", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/r12.mp4?v=0.137.1", poster: "next/at/r12.jpg?v=0.137.1",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Taste-and-rank leaderboard\". The creator's video plays full screen. They open by saying what they are ranking (\"tasting and ranking five lunch dishes\"), shown as a plain white label. Then they go through 2 to 8 things one at a time: they name it, react, and say a score out loud (\"eight out of ten\"). Each thing gets a small chip with its name, and its score appears on the word where the score is said. A tiny numbered list in the corner re-sorts by score each time a new score is said. At the end the creator may read the final order out; the list then grows into the final ranking, number one in gold.\n" +
        "JSON to return:\n{\n \"hook\": {\"lines\": [\"first line, capitals, max 22 letters\", \"second line, capitals, max 22 letters (may be empty)\"], \"say\": \"the transcript word(s) where the opening line starts, copied as written\"},\n" +
        " \"outOf\": the top of the scale as a number (10 unless they say another, like \"out of five\"),\n" +
        " \"picks\": [{\"name\": \"one short word in capitals, max 9 letters\", \"say\": \"the transcript word that names it, copied as written (even misheard)\", \"score\": the score as a number, \"scoreSay\": \"the transcript word where the score number is said, copied as written (\\\"6\\\" or \\\"six\\\")\"}],\n" +
        " \"recapSay\": \"the transcript word(s) where they start reading the final order out, copied as written, or an empty string if they never do\",\n" +
        " \"captionStyle\": \"one of the caption styles\"\n}\n" +
        "RULES: picks in the order spoken, at most " + MAX_PICKS + ". Use only things and scores the creator actually said; never invent, round or change a score. If a thing has no spoken score, leave it out. The hook is the opening line in their own words, trimmed to fit two short lines.\n" +
        "Caption styles: " + Object.keys(ET.CAPS).map((k) => k + " (" + ET.CAPS[k] + ")").join("; ") + ". Use \"classic\" (plain, calm) unless the creator chose another: the most-watched tasting videos show almost no text besides the score.\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.rules ? "The template's maker set these rules for it (follow them where the transcript allows): " + String(opt.rules).slice(0, 300) + "\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed, o) {
      const F = Object.assign({}, QUIET, (o && o.format) || FORMATS[0]);
      if (!A || !Array.isArray(A.picks) || !A.picks.length) throw new Error("No scores were heard. Name each thing and say its score out loud (“pizza… eight out of ten”), then try again.");
      const len = ed.length;
      // where each thing is named and where its score is said, in order; one that can't be matched is left out
      const BAG = ET.saidBag ? ET.saidBag(words) : null;
      const kept = (t) => (ET.keepSaid ? ET.keepSaid(t, words, null, BAG) : t);
      let from = 0, lastScoreIdx = 0;
      const picks = [];
      A.picks.slice(0, MAX_PICKS).forEach((p) => {
        if (!p) return;
        const si = findSaid(words, p.say || p.name, from);
        if (si < 0) return;
        // the AI is asked for 9 letters; a longer real word is kept whole, never cut. Only a said name, else the said words
        // a name the AI cut short ("STRAWBERR" for "strawberry") passes keepSaid's spelling check: show the said words whole
        const span = saidSpan(words, si, p.say || p.name), flat = (x) => ET.norm(x).replace(/ /g, "");
        let name = kept(clean(p.name, 12));
        if (!name || (flat(span).indexOf(flat(name)) === 0 && flat(span).length > flat(name).length && flat(span).length <= 14)) name = clean(span, 12);
        if (!name) return;
        const ni = findSaid(words, p.scoreSay, si);
        if (ni < 0 || words[ni].s - words[si].s > 20) return;
        // the score as the words spell it wins over the AI's reading of them
        let value = spokenAt(words, ni);
        if (value == null) value = Number(p.score);
        if (!isFinite(value) || value < 0 || value > 1000) return;
        const t0 = clamp(words[si].s, 0, len - 0.6);
        const g = clamp(words[ni].s, t0 + 0.2, len - 0.4);
        picks.push({ k: picks.length, name: name, value: value, t0: t0, g: g });
        from = ni + 1; lastScoreIdx = ni;
      });
      if (picks.length < 2) throw new Error("Only " + (picks.length ? "one thing" : "nothing") + " could be matched to your words. Name at least two things, each with its score said out loud (“pizza… eight out of ten”), then try again.");
      await fontReady();

      let outOf = Number(A.outOf); if (!isFinite(outOf) || outOf < 1 || outOf > 1000) outOf = 10;
      const top = Math.max.apply(null, picks.map((p) => p.value));
      if (top > outOf) outOf = Math.ceil(top / 10) * 10;
      const tail = kept(String(outOf)) ? "/" + outOf : "";   // "/10" only when the scale was said ("out of ten"); else the bare score

      // the running order after each score lands: highest first, ties keep the order tasted
      const orders = picks.map((p, k) => picks.slice(0, k + 1).sort((a, b) => b.value - a.value || a.k - b.k));
      const finalOrder = orders[orders.length - 1];
      const win = finalOrder[0];
      // the order read out (or, if they never do, a moment after the last score): the list grows once
      let tr = picks[picks.length - 1].g + 1.2;
      const ri = A.recapSay ? findSaid(words, A.recapSay, lastScoreIdx + 1) : -1;
      if (ri >= 0) tr = words[ri].s - 0.1;
      tr = clamp(Math.max(tr, picks[picks.length - 1].g + 0.6), 0, len - 0.4);
      tr = Math.max(tr, picks[picks.length - 1].g + 0.3);
      const grown = tr + GROW_LEN < len;
      picks.forEach((p, k) => { p.end = k + 1 < picks.length ? Math.max(p.g + 0.7, picks[k + 1].t0 - 0.05) : tr; p.end = Math.min(p.end, tr); });

      const texts = [];
      // 1) the opening line from where it starts until the first thing is named (a white pill, or plain words), or to the end
      const hl = A.hook && Array.isArray(A.hook.lines) ? A.hook.lines.map((l) => kept(clean(l, 22))).filter(Boolean).slice(0, 2) : [];   // only said lines
      let hookEnd = 0;
      const capSkip = []; // capAfterHook: captions start when the opening line goes, as in the reference (0.137.1)
      if (hl.length && F.hook !== "none") {
        const hi = A.hook.say ? findSaid(words, A.hook.say, 0) : -1;
        const hs = Math.max(0, (hi >= 0 && words[hi].s < picks[0].t0 ? words[hi].s : words[0].s) - 0.05);
        const hd = F.hookStay ? len - hs : Math.min(F.hookMax, picks[0].t0 - 0.1 - hs);
        if (hd >= 0.8) {
          const lines = F.hookCase === "sentence" ? hl.map((l, i) => sentence(l, i === 0)) : hl;
          const font = F.hookCase === "sentence" ? PLAIN : null;
          const longest = lines.reduce((a, b) => (textW(a, F.hookPx, font) > textW(b, F.hookPx, font) ? a : b));
          const z = fit(longest, F.hookPx, FW - 2 * PAD - 100, font ? 36 : 44, font);
          const pill = F.hook === "pill";
          texts.push(base(Object.assign({ text: lines.join("\n"), start: hs, dur: hd, size: px(z), color: pill ? INK : WHITE, x: 0.5, y: F.hookY / FH, strokeW: pill ? 0 : 0.08,
            boxOn: pill, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.6, animIn: pill && !font ? "pop" : "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.25 },
            font ? { font: PLAIN, weight: 700 } : {})));
          hookEnd = hs + hd;
          if (F.capAfterHook && !F.hookStay) capSkip.push({ s: hs, e: hookEnd });
        }
      }

      if (F.list === "corner") {
      // 2) the list. Each place is a row of three texts (its number, the dish, its score); a dish's row keeps its own
      // texts and steps down by whole rows when a higher score lands, so rows only ever move the same way, together.
      const slotY = (i) => LIST.y + i * LIST.step + LIST.mid;
      const gy = (y) => LIST.y + (y - LIST.y) * GROW, gx = (x) => PAD + (x - PAD) * GROW;
      // one list text: its place over time, as keyframes (times are seconds from its own start)
      function listText(o) {
        const start = o.start;
        const kx = [[0, o.x, "linear"]], ky = [[0, o.y, "linear"]], ks = [[0, o.size, "linear"]];
        let y = o.y, last = 0;
        (o.moves || []).forEach((m) => {   // [time landed, y after]
          const a = Math.max(m[0] - start, last + 0.02);
          ky.push([a, y, "smooth"]); ky.push([a + SLIDE, m[1], "linear"]);
          y = m[1]; last = a + SLIDE;
        });
        if (o.grow && grown) {
          const a = Math.max(tr - start, last + 0.02);
          [[kx, o.x, gx(o.x)], [ky, y, gy(y)], [ks, o.size, o.size * GROW]].forEach((c) => {
            c[0].push([a, c[1], "smooth"]); c[0].push([a + GROW_LEN, c[2], "linear"]);
          });
        }
        const t = base({ text: o.text, start: start, dur: Math.max(0.5, o.stop - start), size: px(o.size), color: o.color, x: o.x / FW, y: o.y / FH, strokeW: 0.09,
          animIn: o.pop === false ? null : "fade", animInLen: 0.2 });
        // the keyframes work in editor units: x and y as fractions of the frame, size as the editor's text size
        t.kf = { x: kx.map((k) => [k[0], k[1] / FW, k[2]]), y: ky.map((k) => [k[0], k[1] / FH, k[2]]), size: ks.map((k) => [k[0], px(k[1]), k[2]]) };
        return t;
      }

      // the numbers: place i shows when the (i+1)th score has landed
      const slotShown = [];
      picks.forEach((p, k) => {
        const slot = orders[k].indexOf(p);
        const displaced = slot < k;
        p.show = p.g + (displaced ? SLIDE : 0.05);   // a row that pushes others down waits until they have stepped away
        slotShown[k] = p.show;
      });
      for (let i = 0; i < picks.length; i++) {
        const gold = i === 0;
        const nz = LIST.size, x = PAD + textW(String(i + 1), nz) / 2;
        const o = { text: String(i + 1), start: slotShown[i], size: nz, x: x, y: slotY(i), grow: true, stop: len };
        if (gold && grown) {
          texts.push(listText(Object.assign({}, o, { color: WHITE, stop: tr, grow: false })));
          texts.push(listText(Object.assign({}, o, { color: GOLD, start: tr, pop: false, stop: len, grow: true })));
        } else texts.push(listText(Object.assign({}, o, { color: WHITE })));
      }
      // the dishes: name and score, each stepping down when a higher score lands above it
      picks.forEach((p, k) => {
        const moves = [];
        let at = orders[k].indexOf(p);
        for (let j = k + 1; j < picks.length; j++) {
          const now = orders[j].indexOf(p);
          if (now !== at) { moves.push([picks[j].g, slotY(now)]); at = now; }
        }
        const nameW = textW(p.name, LIST.size), sc = fmt(p.value), scoreW = textW(sc, LIST.score);
        const nameX = PAD + LIST.numW + nameW / 2;
        const scoreX = PAD + LIST.numW + nameW + LIST.gap + scoreW / 2;
        const slot0 = orders[k].indexOf(p), isWin = p === win && grown;
        const parts = [{ text: p.name, size: LIST.size, x: nameX }, { text: sc, size: LIST.score, x: scoreX }];
        parts.forEach((q, qi) => {
          const o = { text: q.text, start: p.show, size: q.size, x: q.x, y: slotY(slot0) + (qi ? 2 : 0), moves: moves, grow: true, stop: len };
          const off = qi ? 2 : 0;   // the score sits a hair lower than the name, as its baseline does
          o.moves = moves.map((m) => [m[0], m[1] + off]);
          if (isWin) {
            // number one turns gold at the recap: the white text ends there and a gold one carries on
            texts.push(listText(Object.assign({}, o, { color: qi ? GREY : WHITE, stop: tr, grow: false })));
            const gold = Object.assign({}, o, { color: GOLD, start: tr, pop: false, moves: [], y: slotY(0) + off });
            texts.push(listText(gold));
          } else texts.push(listText(Object.assign({}, o, { color: qi ? GREY : WHITE })));
        });
      });

      }

      // 3) one chip per thing, lower left: NAME, then its score when it is said
      if (F.chip) picks.forEach((p) => {
        const dur = Math.max(0.5, p.end - p.t0), cy = CHIP_CY / FH;
        const nz = fit(p.name, 84, 520, 40), nw = textW(p.name, nz);
        texts.push(base({ text: p.name, start: p.t0, dur: dur, size: px(nz), color: WHITE, strokeW: 0.08, x: (PAD + nw / 2) / FW, y: cy, animIn: "pop", animInLen: 0.2 }));
        const sc = fmt(p.value), left = PAD + nw + 36, sw = textW(sc, 112);
        const sdur = Math.max(0.4, p.end - p.g);
        texts.push(base({ text: sc, start: p.g, dur: sdur, size: px(112), color: WHITE, strokeW: 0.07, x: (left + sw / 2) / FW, y: (CHIP_CY + 2) / FH, animIn: "pop", animInLen: 0.2 }));
        const tw = textW(tail, 50);
        if (tail) texts.push(base({ text: tail, start: p.g, dur: sdur, size: px(50), color: "#e1e1e1", strokeW: 0.09, x: (left + sw + 8 + tw / 2) / FW, y: (CHIP_CY + 26) / FH, animIn: "pop", animInLen: 0.2 }));
      });

      // 4) the formats' plain pieces: the name when it is named, the score when it is said (each its own small line)
      const plain = (o) => base(Object.assign({ font: PLAIN, weight: 700, color: WHITE, strokeW: 0.08, animIn: "fade", animInLen: 0.15, x: 0.5 }, o));
      const lastEnd = (p, k) => (k === picks.length - 1 && F.list !== "end" && !F.top1 ? len : p.end);
      picks.forEach((p, k) => {
        const sameRow = F.nameAt && F.score && Math.abs(F.nameAt.y - F.score.y) < 0.03;
        if (F.nameAt) {
          let e = F.nameAt.hold ? p.t0 + F.nameAt.hold : lastEnd(p, k);
          if (sameRow) e = Math.min(e, p.g - 0.05);
          e = Math.min(e, lastEnd(p, k));
          const nm = sentence(p.name, true);
          if (e - p.t0 >= 0.4) texts.push(plain({ text: nm, start: p.t0, dur: e - p.t0, size: px(fit(nm, F.nameAt.px, FW - 2 * PAD, 30, PLAIN)), y: F.nameAt.y }));
        }
        if (F.score) {
          const S = F.score, sc = fmt(p.value) + tail;
          const e = Math.max(p.g + 0.6, Math.min(S.hold ? p.g + S.hold : lastEnd(p, k), k + 1 < picks.length ? (sameRow ? picks[k + 1].t0 : picks[k + 1].g) - 0.1 : len, len));
          texts.push(plain(Object.assign({ text: sc, start: p.g, dur: Math.min(e, len) - p.g, size: px(S.px), y: S.y,
            x: S.x < 0.5 ? (PAD + textW(sc, S.px, PLAIN) / 2) / FW : S.x, animIn: S.px > 100 ? "pop" : "fade", animInLen: 0.2 },
            S.box ? { color: INK, strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.5 } : {})));
        }
      });
      // 5) the order read out: built up from last place to first, low and centred (as the tasting videos type it)
      if (F.list === "end") {
        const n = finalOrder.length, step = 64, rpx = 50, bottom = 1470;
        const room = Math.max(0.3, len - 0.4 - tr), gap = Math.min(0.5, room / n);
        finalOrder.forEach((p, i) => {
          const t = tr + (n - 1 - i) * gap, line = "#" + (i + 1) + " " + sentence(p.name, true);
          texts.push(plain({ text: line, start: t, dur: Math.max(0.3, len - t), size: px(rpx), y: (bottom - (n - 1 - i) * step) / FH, color: i === 0 ? GOLD : WHITE }));
        });
      }
      // 6) a small "#1 NAME" line once the order is read out
      if (F.top1 && tr < len - 0.6) texts.push(plain({ text: "#1 " + sentence(win.name, true), start: tr, dur: len - tr, size: px(54), y: 0.6 }));

      // sounds, few and quiet: a pop as a thing is named, a ding as its score lands, a ta-da as the order is read out
      const sfx = [], has = (n) => ed.hasSound(n);
      picks.forEach((p) => {
        if (F.sfx && has("pop")) sfx.push({ name: "pop", start: p.t0 + 0.05, gain: 0.5, why: p.name + " is named" });
        if (has("ding")) sfx.push({ name: "ding", start: p.g, gain: 0.5, why: p.name + "'s score lands" });
      });
      const finale = F.list === "corner" ? grown : (F.list === "end" || F.top1) && tr < len - 0.6;
      if (finale && has("tada")) sfx.push({ name: "tada", start: tr, gain: 0.55, why: "the final order" });

      return {
        clip: {},
        texts: texts,
        // a wide picture is sized by its width, so scale is its width over the frame width (1); it sits on the lowest third
        overlays: F.shade ? [{ canvas: shade(), start: 0, dur: len, x: 0.5, y: 1 - 0.19, scale: 1, name: "bottom shade" }] : [],
        sfx: sfx,
        captions: { style: (o && o.capStyle) || F.cap || (ET.CAPS[A.captionStyle] ? A.captionStyle : "classic"), y: F.capY, skip: capSkip },
        summary: picks.length + " ranked out of " + outOf + ", first place " + win.name + " (" + fmt(win.value) + ")"
      };
    }
  });
})();
