/* ═══════════════════════════════════════════════════════════
   next/at/r19.js: Price ladder ($1 vs $10 vs $100)   id "rank-price-ladder"
   A ranking format built from real "same thing at rising prices" videos (ethlenos-dev, NO UPLOAD/autotemplate, R19).
   Your video plays full screen. You open with one sentence that names every price ("one dollar versus ten dollars versus
   a hundred dollar burgers, let's see which is worth it"): each price pops up big on you as you say it. Then, cheapest
   first, each price is named again: it shows big for a second, then slides down into one small chip at the lower left
   (price and a short name). A tiny price list in the top-left corner fills in as each price is named. When you give your
   verdict, the worth-it price turns gold with a small WORTH IT label and the others dim. Nothing else covers the picture.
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
  const GOLD = "#ffc928", WHITE = "#ffffff", SOFT = "#e1e1e1";
  const FONT = "Anton", STACK = '"Anton", "Noto Sans", system-ui, sans-serif';
  const PAD = 56, CHIP_CY = 1560, STICK_CY = 800;
  const BIG = 300, CHIP_PRICE = 140, CHIP_NAME = 62, LABEL = 46, ITEM = 72;
  const LIST_Y = 110, LIST_STEP = 64, LIST_SIZE = 54;
  const STICK_HOLD = 1.0, SLIDE = 0.4;
  const MAX_TIERS = 4;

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
    while (z > (min || 30) && textW(text, z) > maxW) z -= 2;
    return z;
  }
  async function fontReady() {
    try { await Promise.race([document.fonts.load('400 56px "Anton"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  }

  const clean = (s, n) => String(s || "").replace(/\s+/g, " ").trim().toUpperCase().slice(0, n);
  // the price as digits ("10", "2.50"), from what the words say first, then from the AI's reading of them
  function digits(spoken, said) {
    const m = String(spoken || "").replace(/,/g, "").match(/\d+(\.\d+)?/) || String(said || "").replace(/,/g, "").match(/\d+(\.\d+)?/);
    return m ? m[0] : "";
  }
  // the first word of the sentence that holds word i (a word ending . ! ? closes one); never more than 12 words back
  function sentenceStart(words, i, floor) {
    let k = i;
    while (k > floor && i - k < 12 && !/[.!?…]["')\]]*$/.test(words[k - 1].w)) k--;
    return k;
  }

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
    id: "rank-price-ladder", name: "Price ladder ($1 vs $10 vs $100)", lane: "rank",
    about: "Try the same thing at rising prices and say which one is worth it. Each price pops up as you say it, rests as a small chip, and the worth-it price turns gold at your verdict.",
    steps: ["Say every price in one opening sentence, then go price by price, cheapest first, and end with your verdict", "Ethlenos listens for each price and where your verdict starts", "Each price pops up as you say it, a small price list fills in, and the worth-it one turns gold. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you, or your footage with a voice-over, in one take", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Open with every price in one sentence (“One dollar versus ten dollars versus a hundred dollar burgers”). Then for each price, cheapest first, start with a cue word (“First up… Next… Lastly…”), and end with your verdict (“The ten dollar one is the one worth it”). 2 to 4 prices", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/r19.mp4", poster: "next/at/r19.jpg",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Price ladder\". The creator's video plays full screen. They open with ONE sentence that names every price (\"one dollar versus ten dollars versus a hundred dollar burgers, let's see which one is worth it\"). Each price pops up big on the word where it is said. Then they go price by price, cheapest first, starting each with a cue word (\"first up\", \"next\", \"lastly\"). Each price shows big for a second as its part starts, then rests as a small chip with a short name, and a tiny price list fills in. At the end they give a verdict sentence saying which price is worth it; that price turns gold.\n" +
        "JSON to return:\n{\n \"item\": \"what is being tried, one short word in capitals, max 10 letters (e.g. BURGER)\",\n" +
        " \"symbol\": \"the currency symbol the creator's prices use: $, £ or €\",\n" +
        " \"tiers\": [{\"price\": \"the price as digits only, as the creator says it (\\\"10\\\")\", \"name\": \"a short name for this price's version, capitals, max 12 letters (e.g. DINER)\", \"hookSay\": \"the transcript word(s) in the opening sentence where this price is said, copied as written (e.g. \\\"$10\\\" or \\\"ten\\\"), empty if it is not in the opening\", \"intro\": \"the transcript word(s) where this price's own part starts (\\\"first\\\", \\\"next\\\", \\\"lastly\\\"), copied as written\"}],\n" +
        " \"verdict\": {\"tier\": \"the index (0 for the first) of the worth-it tier\", \"from\": \"the transcript word(s) that start the verdict sentence, copied as written\"},\n" +
        " \"captionStyle\": \"one of the caption styles\"\n}\n" +
        "RULES: tiers in the order spoken (cheapest first), 2 to " + MAX_TIERS + ". Use only prices the creator actually said; never invent or change a price. The \"intro\" words of each tier must come after the opening sentence, in order. The verdict is the creator's own answer to which one is worth it. Names are short and plain, with no brand names.\n" +
        "Caption styles: " + Object.keys(ET.CAPS).map((k) => k + " (" + ET.CAPS[k] + ")").join("; ") + ".\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.rules ? "The template's maker set these rules for it (follow them where the transcript allows): " + String(opt.rules).slice(0, 300) + "\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed) {
      if (!A || !Array.isArray(A.tiers) || A.tiers.length < 2) throw new Error("Fewer than two prices were heard. Say each price out loud, in one opening sentence, then go price by price and give your verdict, then try again.");
      const len = ed.length, sym = ["$", "£", "€"].indexOf(A.symbol) >= 0 ? A.symbol : "$";

      // 1. the prices of the opening sentence, in order: each is looked for after the one before
      let cur = 0;
      const tiers = [];
      A.tiers.slice(0, MAX_TIERS).forEach((t, k) => {
        const hi = t && t.hookSay ? findSaid(words, t.hookSay, cur) : -1;
        const num = digits(hi >= 0 ? words[hi].w : "", t && t.price);
        if (!num) return;
        tiers.push({ k: tiers.length, price: sym + num, name: clean(t.name, 12) || "TIER " + (tiers.length + 1), hi: hi, intro: t.intro });
        if (hi >= 0) cur = hi + 1;
      });
      if (tiers.length < 2) throw new Error("Fewer than two prices could be matched to your words. Say each price out loud (“one dollar versus ten dollars…”), then try again.");

      // 2. each price's own start word, after the opening, in order
      let from = cur;
      for (const t of tiers) {
        const i = findSaid(words, t.intro, from);
        if (i < 0) throw new Error("The part for " + t.price + " could not be found. After the opening, start each price with a cue word (“first up”, “next”, “lastly”), cheapest first, then try again.");
        t.t0 = clamp(words[i].s, 0, len - 1); from = i + 1;
      }
      // 3. the verdict sentence
      const vi = A.verdict && A.verdict.from ? findSaid(words, A.verdict.from, from) : -1;
      if (vi < 0) throw new Error("Your verdict wasn't heard. End by saying which price is worth it (“The ten dollar one is the one worth it”), then try again.");
      const vt0 = clamp(words[sentenceStart(words, vi, from)].s, tiers[tiers.length - 1].t0 + 1, len - 0.5);
      const wi = clamp(Math.round(Number(A.verdict.tier)), 0, tiers.length - 1);
      const win = tiers[isFinite(wi) ? wi : 0];
      tiers.forEach((t, k) => { t.end = k + 1 < tiers.length ? tiers[k + 1].t0 : vt0; });
      if (tiers.some((t) => t.end - t.t0 < 1.2)) throw new Error("Two prices came too close together. Give each price a few seconds of its own, then try again.");
      await fontReady();

      const texts = [], item = clean(A.item, 10);
      // 4. the opening: each price pops big on its word, until the next price word (never past the end of the opening)
      const hookEnd = tiers[0].t0;
      const hs = tiers.filter((t) => t.hi >= 0 && words[t.hi].s < hookEnd - 0.4);
      hs.forEach((t, n) => {
        const w = words[t.hi], h0 = w.s;
        const limit = n + 1 < hs.length ? words[hs[n + 1].hi].s - 0.03 : hookEnd - 0.05;
        const h1 = Math.min(Math.max(w.e + 0.35, h0 + 0.8), limit, h0 + 1.2);
        if (h1 - h0 < 0.3) return;
        texts.push(base({ text: t.price, start: h0, dur: h1 - h0, size: px(BIG), color: WHITE, x: 0.5, y: STICK_CY / FH, strokeW: 0.05, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.15 }));
        if (item && n === 0) texts.push(base({ text: item, start: h0, dur: h1 - h0, size: px(ITEM), color: SOFT, x: 0.5, y: (STICK_CY + 190) / FH, strokeW: 0.09, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.15 }));
      });

      // 5. the tiny price list, top-left: a price is added when its part starts; at the verdict the worth-it one is gold, the rest dim
      tiers.forEach((t) => {
        const w = textW(t.price, LIST_SIZE), cx = (PAD + w / 2) / FW, cy = (LIST_Y + t.k * LIST_STEP + 30) / FH;
        const common = { size: px(LIST_SIZE), x: cx, y: cy, strokeW: 0.09 };
        texts.push(base(Object.assign({ text: t.price, start: t.t0, dur: vt0 - t.t0, color: WHITE, animIn: "left", animInLen: 0.2 }, common)));
        const gold = t === win;
        texts.push(base(Object.assign({ text: t.price, start: vt0, dur: Math.max(0.5, len - vt0), color: gold ? GOLD : WHITE, opacity: gold ? 1 : 0.5 }, common)));
      });

      // 6. each price's part: the big price for a second, which then slides down and shrinks into the lower-left chip
      const chipW = (t) => textW(t.price, CHIP_PRICE);
      tiers.forEach((t) => {
        const dur = Math.max(0.5, t.end - t.t0), cx = (PAD + chipW(t) / 2) / FW, cy = CHIP_CY / FH;
        texts.push(base({ text: t.price, start: t.t0, dur: dur, size: px(BIG), color: WHITE, x: 0.5, y: STICK_CY / FH, strokeW: 0.05, animIn: "pop", animInLen: 0.2,
          kf: { x: [[0, 0.5, "linear"], [STICK_HOLD, 0.5, "smooth"], [STICK_HOLD + SLIDE, cx, "linear"]],
            y: [[0, STICK_CY / FH, "linear"], [STICK_HOLD, STICK_CY / FH, "smooth"], [STICK_HOLD + SLIDE, cy, "linear"]],
            size: [[0, px(BIG), "linear"], [STICK_HOLD, px(BIG), "smooth"], [STICK_HOLD + SLIDE, px(CHIP_PRICE), "linear"]] } }));
        // its short name, beside the chip, once the price has landed
        const nx = PAD + chipW(t) + 26, nz = fit(t.name, CHIP_NAME, FW - nx - PAD - 20, 36);
        texts.push(base({ text: t.name, start: t.t0 + STICK_HOLD + 0.1, dur: Math.max(0.5, t.end - t.t0 - STICK_HOLD - 0.1), size: px(nz), color: SOFT, strokeW: 0.08,
          x: (nx + textW(t.name, nz) / 2) / FW, y: (CHIP_CY + 28) / FH, animIn: "fade", animInLen: 0.25 }));
      });

      // 7. the verdict: the worth-it chip in gold with a small WORTH IT label
      {
        const dur = Math.max(0.5, len - vt0), cx = (PAD + chipW(win) / 2) / FW;
        texts.push(base({ text: win.price, start: vt0, dur: dur, size: px(CHIP_PRICE), color: GOLD, x: cx, y: CHIP_CY / FH, strokeW: 0.07, animIn: "pop", animInLen: 0.25 }));
        const nx = PAD + chipW(win) + 26, nz = fit(win.name, CHIP_NAME, FW - nx - PAD - 20, 36);
        texts.push(base({ text: win.name, start: vt0, dur: dur, size: px(nz), color: GOLD, strokeW: 0.08, x: (nx + textW(win.name, nz) / 2) / FW, y: (CHIP_CY + 28) / FH, animIn: "fade", animInLen: 0.25 }));
        texts.push(base({ text: "WORTH IT", start: vt0, dur: dur, size: px(LABEL), color: GOLD, strokeW: 0.09, x: (nx + textW("WORTH IT", LABEL) / 2) / FW, y: (CHIP_CY - 60) / FH, animIn: "fade", animInLen: 0.25 }));
      }

      // sounds: a pop as each price is said or named, a ta-da at the verdict
      const sfx = [], has = (n) => ed.hasSound(n);
      tiers.forEach((t) => {
        if (has("pop")) {
          if (t.hi >= 0 && words[t.hi].s < hookEnd - 0.4) sfx.push({ name: "pop", start: words[t.hi].s, gain: 0.6, why: t.price + " is said" });
          sfx.push({ name: "pop", start: t.t0, gain: 0.7, why: t.price + " is named" });
        }
      });
      if (has("tada")) sfx.push({ name: "tada", start: vt0, gain: 0.6, why: "the verdict" });

      return {
        clip: {},
        texts: texts,
        // a wide picture is sized by its width, so scale is its width over the frame width (1); it sits on the lowest third
        overlays: [{ canvas: shade(), start: 0, dur: len, x: 0.5, y: 1 - 0.19, scale: 1, name: "bottom shade" }],
        sfx: sfx,
        captions: { style: ET.CAPS[A.captionStyle] ? A.captionStyle : "punch", y: 0.69 },
        summary: tiers.length + " prices (" + tiers.map((t) => t.price).join(", ") + "), worth it: " + win.price
      };
    }
  });
})();
