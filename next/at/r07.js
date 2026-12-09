/* ═══════════════════════════════════════════════════════════
   next/at/r07.js: Ranked by numbers (stats countdown)   id "rank-by-numbers"
   A ranking format built from real "which one has the most" videos (ethlenos-dev, NO UPLOAD/autotemplate, R07).
   Your video plays full screen. The question you ask is a plain white pill for the first seconds. Then it counts
   down: each thing you name gets one small chip at the lower left (rank badge, name, its number counting up with
   its unit), and a tiny list in the top-left corner fills in place by place as each number lands. The biggest
   number is gold. Nothing else covers the picture.
   Everything is the editor's own texts (plus one soft shade), so it can all be changed by hand.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const ET = window.EthAutoTemplates;
  if (!ET) return;
  const norm = ET.norm, clamp = ET.clamp, findSaid = ET._findSaid;

  // sizes are given as pixels on a 1080 x 1920 frame, then turned into the editor's text sizes
  const FW = 1080, FH = 1920, REF = 420;
  const px = (p) => (p / FH) * REF;
  const GOLD = "#ffc928", WHITE = "#ffffff", INK = "#141418";
  const FONT = "Anton", STACK = '"Anton", "Noto Sans", system-ui, sans-serif';
  const PAD = 56, CHIP_CY = 1560, BADGE_R = 44;
  const LIST_Y = 110, LIST_STEP = 64, LIST_SIZE = 50;
  const HOOK = { size: 76, line: 96, cy: 700 };
  const MAX_PICKS = 5;

  let ruler = null;
  // the width in pixels (on a 1080 wide frame) one line of text takes
  function textW(text, size) {
    if (!ruler) ruler = document.createElement("canvas").getContext("2d");
    ruler.font = "400 " + size + "px " + STACK;
    return ruler.measureText(text).width + size * 0.06;
  }
  // the largest size (not above `size`, not under `min`) at which the text ends inside `maxW`
  function fit(text, size, maxW, min) {
    let z = size;
    while (z > (min || 40) && textW(text, z) > maxW) z -= 2;
    return z;
  }
  async function fontReady() {
    try { await Promise.race([document.fonts.load('400 56px "Anton"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  }

  const easeOut = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
  const clean = (s, n) => String(s || "").replace(/\s+/g, " ").trim().toUpperCase().slice(0, n);
  const fmt = (v, dec) => (dec ? v.toFixed(1) : Math.round(v).toLocaleString("en-US"));

  // a soft dark shade over the lowest third, so the chip and captions read on any footage (one picture)
  function shade() {
    const h = Math.round(FH * 0.38), cv = document.createElement("canvas"); cv.width = FW; cv.height = h;
    const g = cv.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 10; i++) grad.addColorStop(i / 10, "rgba(0,0,0," + (0.5 * Math.pow(i / 10, 1.2)).toFixed(3) + ")");
    g.fillStyle = grad; g.fillRect(0, 0, FW, h);
    return cv;
  }

  const base = (o) => Object.assign({ font: FONT, weight: 400, shadow: false, strokeColor: "#000000", strokeW: 0.08, animIn: null }, o);

  ET.add({
    id: "rank-by-numbers", name: "Ranked by numbers (stats countdown)", lane: "rank",
    about: "Count things down by one real number (calories, price, caffeine). Your question opens it, then each thing gets a small chip with its number counting up, and the biggest lands last in gold.",
    steps: ["Ask your question, then name each thing with its number and unit, smallest first", "Ethlenos listens for each name and each number you say", "A chip counts each number up as you say it and a small list fills in. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you, or your footage with a voice-over, in one take", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Ask the question first (“Which drink has the most calories?”), then for each thing say its name, its number and its unit: “Third, a cola. One hundred and forty calories.” 2 to 5 things", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/r07.mp4", poster: "next/at/r07.jpg",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Ranked by numbers\". The creator's video plays full screen. They open with a question (\"which drink has the most calories?\"), shown as a plain white label. Then they count down 2 to 5 things, each with one number they say out loud and its unit (\"third, a cola, 140 calories\"). Each thing gets a small chip: its place, its name, and its number counting up on the word where the number is said. A tiny list in the corner fills in as each number lands. The biggest number is the winner, in gold.\n" +
        "JSON to return:\n{\n \"hook\": {\"lines\": [\"first line, capitals, max 22 letters\", \"second line, capitals, max 22 letters (may be empty)\"], \"say\": \"the transcript word(s) where the question starts, copied as written\"},\n" +
        " \"unit\": \"the unit as a short tag in capitals, max 6 letters, e.g. CAL, G, MG, MIN, KM\",\n" +
        " \"picks\": [{\"name\": \"one short word in capitals, max 9 letters\", \"say\": \"the transcript word that names it, copied as written (even misheard)\", \"num\": \"the transcript word(s) where its number is said, copied as written (\\\"140\\\" or \\\"one hundred\\\")\", \"value\": the number as digits, \"unitSay\": \"the transcript word where the unit is said after the number\"}],\n" +
        " \"captionStyle\": \"one of the caption styles\"\n}\n" +
        "RULES: picks in the order spoken, at most " + MAX_PICKS + ". Use only things and numbers the creator actually said; never invent or round a number. If a thing has no spoken number, leave it out. The hook is the question they ask, in their own words, trimmed to fit two short lines. One unit for the whole list.\n" +
        "Caption styles: " + Object.keys(ET.CAPS).map((k) => k + " (" + ET.CAPS[k] + ")").join("; ") + ".\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.rules ? "The template's maker set these rules for it (follow them where the transcript allows): " + String(opt.rules).slice(0, 300) + "\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed) {
      if (!A || !Array.isArray(A.picks) || !A.picks.length) throw new Error("No numbers were heard. Name each thing and say its number and unit out loud (“a cola, 140 calories”), then try again.");
      const len = ed.length;
      // where each thing is named and where its number is said, in order; one that can't be matched is left out
      let from = 0;
      const picks = [];
      A.picks.slice(0, MAX_PICKS).forEach((p) => {
        const name = clean(p && p.name, 9);
        const si = name ? findSaid(words, p.say, from) : -1;
        if (si < 0) return;
        let ni = findSaid(words, p.num, si);
        if (ni < 0 || words[ni].s - words[si].s > 12) return;
        // the number as the words spell it: digits in the transcript win over the AI's reading of them
        const spoken = String(words[ni].w).replace(/,/g, "").match(/\d+(\.\d+)?/);
        const value = spoken ? parseFloat(spoken[0]) : Number(p.value);
        if (!isFinite(value) || value <= 0 || value > 1e7) return;
        let ui = p.unitSay ? findSaid(words, p.unitSay, ni + 1) : -1;
        if (ui < 0 || ui > ni + 4) ui = -1;
        const t0 = clamp(words[si].s, 0, len - 0.5);
        const g0 = clamp(words[ni].s - 0.05, t0, len - 0.4);
        let g1 = ui >= 0 ? words[ui].s + 0.1 : g0 + 1.2;
        g1 = clamp(Math.max(g1, g0 + 0.7), g0 + 0.7, len - 0.1);
        picks.push({ name: name, value: value, t0: t0, g0: g0, g1: g1 });
        from = ni + 1;
      });
      if (picks.length < 2) throw new Error("Only " + (picks.length ? "one thing" : "nothing") + " could be matched to your words. Name at least two things, each with its number said out loud (“a cola, 140 calories”), then try again.");
      await fontReady();

      const unit = clean(A.unit, 6);
      const dec = picks.some((p) => p.value % 1 !== 0);
      // place by size: 1 is the biggest number, whatever order they were said in
      const byValue = picks.slice().sort((a, b) => b.value - a.value);
      byValue.forEach((p, r) => { p.place = r + 1; });
      const win = byValue[0];
      picks.forEach((p, k) => { p.end = k + 1 < picks.length ? Math.max(p.g1, picks[k + 1].t0 - 0.05) : len; });

      const texts = [];
      // 1) the question, a plain white pill from where it starts until the first thing is named
      const hl = A.hook && Array.isArray(A.hook.lines) ? A.hook.lines.map((l) => clean(l, 22)).filter(Boolean).slice(0, 2) : [];
      if (hl.length) {
        const hi = A.hook.say ? findSaid(words, A.hook.say, 0) : -1;
        const hs = Math.max(0, (hi >= 0 && words[hi].s < picks[0].t0 ? words[hi].s : words[0].s) - 0.05);
        const hd = Math.min(5, picks[0].t0 - 0.1 - hs);
        if (hd >= 0.8) {
          const longest = hl.reduce((a, b) => (textW(a, HOOK.size) > textW(b, HOOK.size) ? a : b));
          const z = fit(longest, HOOK.size, FW - 2 * PAD - 100, 44);
          texts.push(base({ text: hl.join("\n"), start: hs, dur: hd, size: px(z), color: INK, x: 0.5, y: HOOK.cy / FH, strokeW: 0,
            boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.6, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.25 }));
        }
      }

      // 2) the tiny list, top-left: each place appears on its own row when its number has landed
      picks.forEach((p) => {
        const gold = p === win, label = p.place + "  " + p.name, w = textW(label, LIST_SIZE);
        texts.push(base({ text: label, start: p.g1, dur: Math.max(0.5, len - p.g1), size: px(LIST_SIZE), color: gold ? GOLD : WHITE,
          x: (PAD + w / 2) / FW, y: (LIST_Y + (p.place - 1) * LIST_STEP + 30) / FH, strokeW: 0.09, animIn: "left", animInLen: 0.2 }));
      });

      // 3) one chip per thing, lower left: [place] NAME  number unit. The number counts up on the spoken number.
      picks.forEach((p) => {
        const gold = p === win, col = gold ? GOLD : WHITE, dur = Math.max(0.5, p.end - p.t0);
        const cy = CHIP_CY / FH;
        texts.push(base({ text: String(p.place), start: p.t0, dur: dur, size: px(54), color: INK, strokeW: 0, x: (PAD + BADGE_R) / FW, y: cy,
          boxOn: true, boxColor: col, boxOpacity: 1, boxRadius: 1, animIn: "pop", animInLen: 0.2 }));
        const nameX = PAD + 2 * BADGE_R + 22;
        const nz = fit(p.name, 84, 420, 40), nw = textW(p.name, nz);
        texts.push(base({ text: p.name, start: p.t0, dur: dur, size: px(nz), color: col, strokeW: 0.08, x: (nameX + nw / 2) / FW, y: cy, animIn: "pop", animInLen: 0.2 }));
        // the number: right edge fixed so the digits tick in place, the unit after it
        const finalS = fmt(p.value, dec), left = nameX + nw + 40;
        const vz = fit(finalS, 112, FW - PAD - 20 - left - (unit ? textW(unit, 46) + 14 : 0), 60);
        const right = left + textW(finalS, vz);
        const steps = Math.max(2, Math.min(6, Math.floor((p.g1 - p.g0) / 0.12)));
        for (let i = 0; i < steps; i++) {
          const a = p.g0 + (i / steps) * (p.g1 - p.g0), b = i + 1 < steps ? p.g0 + ((i + 1) / steps) * (p.g1 - p.g0) : p.end;
          const s = i + 1 < steps ? fmt(p.value * easeOut((i + 1) / steps), dec) : finalS;
          const w = textW(s, vz);
          texts.push(base({ text: s, start: a, dur: Math.max(0.1, b - a), size: px(vz), color: col, strokeW: 0.07, x: (right - w / 2) / FW, y: (CHIP_CY + 2) / FH,
            animIn: i + 1 === steps ? "pop" : null, animInLen: 0.2 }));
        }
        if (unit) {
          const uw = textW(unit, 46);
          texts.push(base({ text: unit, start: p.g0, dur: Math.max(0.5, p.end - p.g0), size: px(46), color: gold ? GOLD : "#e1e1e1", strokeW: 0.09,
            x: (right + 14 + uw / 2) / FW, y: (CHIP_CY + 26) / FH }));
        }
      });

      // sounds: a pop as a thing is named, a ding as its number lands; the winner gets a boom and a ta-da
      const sfx = [], has = (n) => ed.hasSound(n);
      picks.forEach((p) => {
        if (has("pop")) sfx.push({ name: "pop", start: p.t0 + 0.05, gain: 0.7, why: p.name + " is named" });
        if (p === win) {
          if (has("boom")) sfx.push({ name: "boom", start: p.g1, gain: 0.7, why: p.name + " is the biggest" });
          if (has("tada")) sfx.push({ name: "tada", start: p.g1 + 0.1, gain: 0.6, why: "the winner" });
        } else if (has("ding")) sfx.push({ name: "ding", start: p.g1, gain: 0.6, why: p.name + "'s number lands" });
      });

      return {
        clip: {},
        texts: texts,
        // a wide picture is sized by its width, so scale is its width over the frame width (1); it sits on the lowest third
        overlays: [{ canvas: shade(), start: 0, dur: len, x: 0.5, y: 1 - 0.19, scale: 1, name: "bottom shade" }],
        sfx: sfx,
        captions: { style: ET.CAPS[A.captionStyle] ? A.captionStyle : "punch", y: 0.69 },
        summary: picks.length + " counted down" + (unit ? " in " + unit : "") + ", biggest " + win.name + " (" + fmt(win.value, dec) + ")"
      };
    }
  });
})();
