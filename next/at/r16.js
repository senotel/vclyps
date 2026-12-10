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

  const clean = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);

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

  T.add({
    id: "rank-this-or-that", name: "This or that", lane: "rank", look: "rank",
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

    async build(A, words, ed) {
      const NEED = "This template needs you to say “this or that”, then each pair like “coffee or tea?” followed by your pick. Say them clearly and try again.";
      if (!A || !Array.isArray(A.pairs) || !A.pairs.length) throw new Error("No pairs were heard. " + NEED);
      const len = ed.length;

      // 1) where each pair is said: the first option, the second, then the pick. One that can't be found is left out.
      let from = 0, lastLeft = -1;
      const pairs = [];
      A.pairs.slice(0, 10).forEach((p) => {
        if (!p) return;
        const left = clean(p.left, 18).toUpperCase(), right = clean(p.right, 18).toUpperCase();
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
      const top = clean(A.cta && A.cta.top, 24).toUpperCase() || "WHICH ONE ARE YOU?", bottom = clean(A.cta && A.cta.bottom, 20).toUpperCase() || "COMMENT YOURS";

      const texts = [], sfx = [];
      // 3) the opening label: from the first frame until the first pair is said (only when there is room for it)
      const firstAt = Math.max(0, pairs[0].tL - 0.05);
      if (firstAt >= 0.9) {
        const title = clean(A.title, 22).toUpperCase() || "THIS OR THAT", ed2 = clean(A.edition, 26).toUpperCase();
        const t1 = fitLabel(title, FS, 640);
        texts.push(label(t1.text, t1.size, 0.5, HOOK_Y, 0, firstAt, {}));
        if (ed2) { const t2 = fitLabel(ed2, FS_SMALL, 640); texts.push(label(t2.text, t2.size, 0.5, SUB_Y, 0, firstAt, {})); }
      }
      // 4) each pair: the first label on its word, the second on its word, the pick settles one and ghosts the other
      pairs.forEach((p, k) => {
        const a0 = Math.max(0, p.tL - 0.05), b0 = Math.max(a0, p.tR - 0.05);
        const end = k + 1 < pairs.length ? Math.max(pairs[k + 1].tL - 0.05, b0 + 0.6) : (ctaAt > 0 ? Math.max(ctaAt - 0.03, b0 + 0.6) : len);
        const stop = Math.min(len, end);
        const tp = clamp(p.pick, b0 + 0.3, stop - 0.2);
        // both labels share one size so the two sit evenly
        const fl = fitLabel(p.left, FS, MAXW), fr = fitLabel(p.right, FS, MAXW), sz = Math.min(fl.size, fr.size);
        const L = fitLabel(p.left, sz, MAXW), R = fitLabel(p.right, sz, MAXW);
        [[L, p.choice === "L", LEFT_X, a0], [R, p.choice === "R", RIGHT_X, b0]].forEach((s) => {
          const lab = s[0], chosen = s[1], at = s[3], d = Math.max(0.3, stop - at), rel = clamp(tp - at, 0.05, d - 0.1);
          const o = !p.choice ? {}                               // no pick could be told: both labels simply stay
            : chosen
            ? { kf: { size: [[0, lab.size / PX, "linear"], [rel, lab.size / PX, "linear"], [rel + 0.25, (lab.size * 1.06) / PX, "smooth"]] } }
            : { kf: { opacity: [[0, 1, "linear"], [rel, 1, "linear"], [rel + 0.25, 0.3, "smooth"]] } };
          texts.push(label(lab.text, lab.size, s[2], LABEL_Y, at, d, o));
        });
        if (p.choice && ed.hasSound("pop")) sfx.push({ name: "pop", start: tp, gain: 0.35, why: (p.choice === "L" ? p.left : p.right) + " is picked" });
      });
      // 5) the closing line, in the same plain label as the opening one
      if (ctaAt > 0 && len - ctaAt > 0.6) {
        const c1 = fitLabel(top, FS, 640), c2 = fitLabel(bottom, FS_SMALL, 640);
        texts.push(label(c1.text, c1.size, 0.5, HOOK_Y, ctaAt, len - ctaAt, {}));
        texts.push(label(c2.text, c2.size, 0.5, SUB_Y, Math.min(ctaAt + 0.5, len - 0.4), Math.max(0.3, len - ctaAt - 0.5), {}));
      }
      return {
        clip: {},
        texts: texts,
        sfx: sfx,
        captions: null,   // the design has none: the labels are the words
        summary: pairs.length + " pairs: " + pairs.map((p) => p.left + " or " + p.right).join(", ")
      };
    }
  });
})();
