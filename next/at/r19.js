/* ═══════════════════════════════════════════════════════════
   next/at/r19.js: Price ladder ($1 vs $10 vs $100)   id "rank-price-ladder"
   A ranking format built from real "same thing at rising prices" videos (ethlenos-dev, NO UPLOAD/autotemplate, R19).
   Your video plays full screen. You open with one sentence that names every price ("one dollar versus ten dollars versus
   a hundred dollar burgers, let's see which is worth it"): each price pops up big on you as you say it. Then, cheapest
   first, each price is named again: it shows big for a second, then slides down into one small chip at the lower left
   (price and a short name). When you give your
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

  /* 2026-12-21 re-audit: no word or price on screen the creator didn't say. Names and the item are cut at a word (never
     mid-word) and kept only when ET.keepSaid finds every word said, else left out (the price shows alone). A price is the
     one the words spell where it is said; the AI's reading is used only if that number was said. */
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
  const NUMV = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
    fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
    seventy: 70, eighty: 80, ninety: 90 };
  // the number the words spell from word i ("five", "twenty five", "a hundred", "two hundred"), as digits; "" if none
  function wordsNum(words, i) {
    let v = 0, cur = 0, got = false;
    for (let k = i; k < Math.min(words.length, i + 4); k++) {
      const t = norm(words[k].w);
      if (NUMV[t] != null) { if (cur % 10 || (cur && NUMV[t] >= 10)) break; cur += NUMV[t]; got = true; }
      else if (t === "a" && k === i) continue;
      else if (t === "hundred") { cur = (cur || 1) * 100; got = true; }
      else if (t === "thousand") { v += (cur || 1) * 1000; cur = 0; got = true; }
      else break;
    }
    return got ? String(v + cur) : "";
  }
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

  /* Formats: the same answer drawn the way one real price video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/rank2/R19-price-ladder/FORMATS.md). formats[0] is the look above, unchanged. What build() reads:
       main   "chip" (big price that slides into the lower-left chip, gold WORTH IT chip at the verdict) | "none"
       shade  the soft bottom shade
       pop    null | { px, y, color, item }: each price of the opening pops on its word (item: the thing under the first)
       title  null | { y, px, box, stay, max }: "$1 vs $10 vs $100" over the thing's name, plain (box = a white pill);
              shown from the start for `max` seconds (never into the first price's part), or the whole video (stay)
       tag    null | { y, x, px, two, box, ink, color, hold, tint, shrink }: each price's own small label as its part
              starts ("$10" and, with two, its name under it); hold 0 = the whole part; tint = the cheapest red, the
              dearest green; shrink = it shows big, then shrinks to a small label in place
       worth  null | { y, px }: one small "Worth it: $10" line at the verdict
       cap, capY  captions (the person's own pick wins) */
  const FORMATS = [
    { id: "big-chip", name: "Big price chips", ref: "https://www.tiktok.com/@blatantreviews/video/7498841980470873387",
      main: "chip", shade: true, pop: { px: BIG, y: STICK_CY / FH, color: WHITE, item: true }, cap: null, capY: 0.69 },
    { id: "chest-price", name: "Price on the chest", ref: "https://www.tiktok.com/@blatantreviews/video/7498841980470873387",
      pop: { px: 200, y: 0.46, color: "#35d04a", item: false }, cap: "minimal", capY: 0.72 },
    { id: "title-stays", name: "Title stays", ref: "https://www.tiktok.com/@baileyr1111/video/7457275949542034734",
      title: { y: 0.075, px: 50, stay: true }, cap: "minimal", capY: 0.74 },
    { id: "green-tags", name: "Green price tags", ref: "https://www.tiktok.com/@lorynpowell/video/7187545450642263339",
      title: { y: 0.08, px: 52, max: 3.5 }, tag: { x: 0.84, y: 0.5, px: 60, box: "#35c759", ink: WHITE, hold: 2.5 }, cap: "minimal", capY: 0.6 },
    { id: "shelf-tag", name: "Shelf tags", ref: "https://www.tiktok.com/@michael.dicostanzo/video/7406018578761239839",
      title: { y: 0.72, px: 54, max: 3 }, tag: { y: 0.72, px: 64, two: true, box: "#ffffff", ink: "#141418", hold: 0 }, cap: "minimal", capY: 0.6 },
    { id: "small-label", name: "Small labels", ref: "https://www.tiktok.com/@jetbentlee/video/7380799729514319110",
      title: { y: 0.6, px: 44, max: 3 }, tag: { y: 0.62, px: 54, two: true, tint: true, hold: 4 }, cap: "minimal", capY: 0.74 },
    { id: "big-then-small", name: "Big then small", ref: "https://www.tiktok.com/@dannygrubs/video/7472431076711992618",
      tag: { y: 0.4, px: 110, color: "#ffd21f", shrink: true, hold: 0, item: true }, cap: "minimal", capY: 0.56 },
    { id: "plain-start", name: "Plain start", ref: "https://www.tiktok.com/@theitalianfoodaholic/video/7535607121975610647",
      title: { y: 0.47, px: 46, max: 3 }, tag: { y: 0.55, px: 44, two: true, hold: 3 }, cap: "classic", capY: 0.73 },
    { id: "low-pill", name: "Low pill", ref: "https://www.tiktok.com/@emiiyjade/video/7555910081599048982",
      title: { y: 0.77, px: 46, box: true, max: 3, one: true }, cap: "classic", capY: 0.66 },
    { id: "word-captions", name: "Word by word", ref: "https://www.tiktok.com/@robegrill/video/7411327397808672006",
      tag: { x: 0.5, y: 0.08, px: 52, box: "#ffffff", ink: "#141418", hold: 0 }, cap: "one-word", capY: 0.5 },
    { id: "corner-price", name: "Corner price", ref: "made",
      tag: { x: 0.12, y: 0.08, px: 64, hold: 0 }, cap: "classic", capY: 0.72 },
    { id: "verdict-only", name: "Verdict only", ref: "made",
      worth: { y: 0.15, px: 56 }, cap: "classic", capY: 0.72 }
  ];
  // a format leaves out what it doesn't name
  const QUIET = { main: "none", shade: false, pop: null, title: null, tag: null, worth: null, cap: null, capY: 0.72 };
  const PLAIN = "Inter";
  let pruler = null;
  function plainW(text, size) {
    if (!pruler) pruler = document.createElement("canvas").getContext("2d");
    pruler.font = "700 " + size + 'px "Inter", system-ui, sans-serif';
    return pruler.measureText(text).width;
  }
  function plainFit(text, size, maxW, min) {
    let z = size;
    const longest = String(text).split("\n").reduce((a, b) => (plainW(a, z) > plainW(b, z) ? a : b));
    while (z > (min || 30) && plainW(longest, z) > maxW) z -= 2;
    return z;
  }
  const plain = (o) => base(Object.assign({ font: PLAIN, weight: 700, color: WHITE, strokeW: 0.08, animIn: "fade", animInLen: 0.15, x: 0.5 }, o));
  const cap1 = (s) => { const t = String(s || "").toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };

  ET.add({
    id: "rank-price-ladder", name: "Price ladder ($1 vs $10 vs $100)", lane: "rank", formats: FORMATS,
    about: "Try the same thing at rising prices and say which one is worth it. Each price pops up as you say it, rests as a small chip, and the worth-it price turns gold at your verdict.",
    steps: ["Say every price in one opening sentence, then go price by price, cheapest first, and end with your verdict", "Ethlenos listens for each price and where your verdict starts", "Each price pops up as you say it, rests as a small chip, and the worth-it one turns gold. You can change any of it after"],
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

    async build(A, words, ed, o) {
      const F = Object.assign({}, QUIET, (o && o.format) || FORMATS[0]);
      if (!A || !Array.isArray(A.tiers) || A.tiers.length < 2) throw new Error("Fewer than two prices were heard. Say each price out loud, in one opening sentence, then go price by price and give your verdict, then try again.");
      const len = ed.length, sym = ["$", "£", "€"].indexOf(A.symbol) >= 0 ? A.symbol : "$";

      // 1. the prices of the opening sentence, in order: each is looked for after the one before
      const BAG = ET.saidBag ? ET.saidBag(words) : null;
      const kept = (t) => (ET.keepSaid ? ET.keepSaid(t, words, null, BAG) : t);
      let cur = 0;
      const tiers = [];
      A.tiers.slice(0, MAX_TIERS).forEach((t, k) => {
        const hi = t && t.hookSay ? findSaid(words, t.hookSay, cur) : -1;
        // the price as the words spell it at its word (digits, else number words), else the AI's, only if that was said
        let num = hi >= 0 ? digits(words[hi].w, "") || wordsNum(words, hi) : "";
        if (!num) { num = digits("", t && t.price); if (num && !kept(num)) num = ""; }
        if (!num) return;
        // name: the AI's short name for this price, only when said (it matches the verdict either way); else none
        tiers.push({ k: tiers.length, orig: k, price: sym + num, name: kept(clean(t.name, 12)), ai: clean(t.name, 12), hi: hi, intro: t.intro });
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
      // the worth-it price: the AI's index (counted among the prices it listed), else the price or name said in the verdict sentence
      const vtier = A.verdict.tier == null || A.verdict.tier === "" ? NaN : Number(A.verdict.tier);
      let win = isFinite(vtier) ? tiers.find((t) => t.orig === Math.round(vtier)) : null;
      if (!win) {
        const seen = words.slice(sentenceStart(words, vi, from), vi + 16).map((w) => norm(w.w)).join(" ");
        win = tiers.find((t) => seen.split(" ").indexOf(t.price.replace(/^\D+/, "")) >= 0 || (t.ai.length > 2 && (" " + seen + " ").indexOf(" " + norm(t.ai) + " ") >= 0));
      }
      if (!win) throw new Error("It wasn't clear which price is worth it. End by saying it plainly (“The ten dollar one is the one worth it”), then try again.");
      tiers.forEach((t, k) => { t.end = k + 1 < tiers.length ? tiers[k + 1].t0 : vt0; });
      if (tiers.some((t) => t.end - t.t0 < 1.2)) throw new Error("Two prices came too close together. Give each price a few seconds of its own, then try again.");
      await fontReady();

      const texts = [], item = kept(clean(A.item, 10));   // the thing, only as said
      // 4. the opening: each price pops big on its word, until the next price word (never past the end of the opening)
      const hookEnd = tiers[0].t0;
      const hs = tiers.filter((t) => t.hi >= 0 && words[t.hi].s < hookEnd - 0.4);
      if (F.pop) hs.forEach((t, n) => {
        const w = words[t.hi], h0 = w.s;
        const limit = n + 1 < hs.length ? words[hs[n + 1].hi].s - 0.03 : hookEnd - 0.05;
        const h1 = Math.min(Math.max(w.e + 0.35, h0 + 0.8), limit, h0 + 1.2);
        if (h1 - h0 < 0.3) return;
        texts.push(base({ text: t.price, start: h0, dur: h1 - h0, size: px(F.pop.px), color: F.pop.color, x: 0.5, y: F.pop.y, strokeW: 0.05, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.15 }));
        if (item && n === 0 && F.pop.item) texts.push(base({ text: item, start: h0, dur: h1 - h0, size: px(ITEM), color: SOFT, x: 0.5, y: F.pop.y + 190 / FH, strokeW: 0.09, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.15 }));
      });

      // 6. each price's part: the big price for a second, which then slides down and shrinks into the lower-left chip
      const chipW = (t) => textW(t.price, CHIP_PRICE);
      if (F.main === "chip") tiers.forEach((t) => {
        const dur = Math.max(0.5, t.end - t.t0), cx = (PAD + chipW(t) / 2) / FW, cy = CHIP_CY / FH;
        texts.push(base({ text: t.price, start: t.t0, dur: dur, size: px(BIG), color: WHITE, x: 0.5, y: STICK_CY / FH, strokeW: 0.05, animIn: "pop", animInLen: 0.2,
          kf: { x: [[0, 0.5, "linear"], [STICK_HOLD, 0.5, "smooth"], [STICK_HOLD + SLIDE, cx, "linear"]],
            y: [[0, STICK_CY / FH, "linear"], [STICK_HOLD, STICK_CY / FH, "smooth"], [STICK_HOLD + SLIDE, cy, "linear"]],
            size: [[0, px(BIG), "linear"], [STICK_HOLD, px(BIG), "smooth"], [STICK_HOLD + SLIDE, px(CHIP_PRICE), "linear"]] } }));
        // its short name, beside the chip, once the price has landed
        const nx = PAD + chipW(t) + 26, nz = fit(t.name, CHIP_NAME, FW - nx - PAD - 20, 36);
        if (t.name) texts.push(base({ text: t.name, start: t.t0 + STICK_HOLD + 0.1, dur: Math.max(0.5, t.end - t.t0 - STICK_HOLD - 0.1), size: px(nz), color: SOFT, strokeW: 0.08,
          x: (nx + textW(t.name, nz) / 2) / FW, y: (CHIP_CY + 28) / FH, animIn: "fade", animInLen: 0.25 }));
      });

      // 7. the verdict: the worth-it chip in gold with a small WORTH IT label
      if (F.main === "chip") {
        const dur = Math.max(0.5, len - vt0), cx = (PAD + chipW(win) / 2) / FW;
        texts.push(base({ text: win.price, start: vt0, dur: dur, size: px(CHIP_PRICE), color: GOLD, x: cx, y: CHIP_CY / FH, strokeW: 0.07, animIn: "pop", animInLen: 0.25 }));
        const nx = PAD + chipW(win) + 26, nz = fit(win.name, CHIP_NAME, FW - nx - PAD - 20, 36);
        if (win.name) texts.push(base({ text: win.name, start: vt0, dur: dur, size: px(nz), color: GOLD, strokeW: 0.08, x: (nx + textW(win.name, nz) / 2) / FW, y: (CHIP_CY + 28) / FH, animIn: "fade", animInLen: 0.25 }));
        texts.push(base({ text: "WORTH IT", start: vt0, dur: dur, size: px(LABEL), color: GOLD, strokeW: 0.09, x: (nx + textW("WORTH IT", LABEL) / 2) / FW, y: (CHIP_CY - 60) / FH, animIn: "fade", animInLen: 0.25 }));
      }

      // 8. the formats' plain pieces: a title, each price's own small label, a "Worth it" line
      if (F.title) {
        const T = F.title, ladder = tiers.map((t) => t.price).join(" vs ");
        const lines = T.one ? [ladder + (item ? " " + item.toLowerCase() : "")] : [ladder].concat(item ? [cap1(item)] : []);
        const t0 = Math.max(0, words.length ? words[0].s - 0.05 : 0);
        const t1 = T.stay ? len : Math.min(t0 + (T.max || 3), tiers[0].t0 - 0.05);
        if (t1 - t0 >= 0.8) {
          const z = plainFit(lines.join("\n"), T.px, FW - 2 * PAD - (T.box ? 60 : 0), 30);
          texts.push(plain(Object.assign({ text: lines.join("\n"), start: t0, dur: t1 - t0, size: px(z), y: T.y },
            T.box ? { color: "#141418", strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.4 } : {})));
        }
      }
      if (F.tag) tiers.forEach((t, k) => {
        const G = F.tag, end = G.hold ? Math.min(t.end, t.t0 + G.hold) : t.end, dur = Math.max(0.5, end - t.t0);
        const line = G.item && item ? t.price + " " + item : t.price;
        const text = G.two && t.name ? line + "\n" + cap1(t.name) : line;
        let color = G.box ? (G.ink || "#141418") : (G.color || WHITE);
        if (G.tint) color = k === 0 ? "#ff4d4d" : k === tiers.length - 1 ? "#3fe06b" : WHITE;
        const z = plainFit(text, G.px, FW - 2 * PAD - 40, 28);
        const wide = Math.max.apply(null, text.split("\n").map((l) => plainW(l, z)));
        let x = G.x == null ? 0.5 : G.x;
        x = clamp(x, (PAD + wide / 2 + (G.box ? 24 : 0)) / FW, 1 - (PAD + wide / 2 + (G.box ? 24 : 0)) / FW);
        const tx = plain(Object.assign({ text: text, start: t.t0, dur: dur, size: px(z), y: G.y, x: x, color: color, strokeW: G.box ? 0 : 0.08 },
          G.box ? { boxOn: true, boxColor: G.box, boxOpacity: 0.96, boxRadius: 0.3 } : {}));
        if (G.shrink) {
          tx.font = FONT; tx.weight = 400; tx.strokeW = 0.1; tx.animIn = "pop"; tx.animInLen = 0.2;
          tx.kf = { size: [[0, px(z), "linear"], [0.7, px(z), "smooth"], [1.0, px(z * 0.5), "linear"]] };
        }
        texts.push(tx);
      });
      if (F.worth && len - vt0 > 0.6) {
        const line = "Worth it: " + win.price;
        texts.push(plain({ text: line, start: vt0, dur: len - vt0, size: px(F.worth.px), y: F.worth.y }));
      }

      // sounds: a pop as each price is said or named, a ta-da at the verdict
      const sfx = [], has = (n) => ed.hasSound(n);
      tiers.forEach((t) => {
        if (has("pop") && (F.main === "chip" || F.pop)) {
          if (F.pop && t.hi >= 0 && words[t.hi].s < hookEnd - 0.4) sfx.push({ name: "pop", start: words[t.hi].s, gain: 0.6, why: t.price + " is said" });
          if (F.main === "chip") sfx.push({ name: "pop", start: t.t0, gain: 0.7, why: t.price + " is named" });
        }
      });
      if (has("tada") && (F.main === "chip" || F.worth)) sfx.push({ name: "tada", start: vt0, gain: 0.6, why: "the verdict" });

      return {
        clip: {},
        texts: texts,
        // a wide picture is sized by its width, so scale is its width over the frame width (1); it sits on the lowest third
        overlays: F.shade ? [{ canvas: shade(), start: 0, dur: len, x: 0.5, y: 1 - 0.19, scale: 1, name: "bottom shade" }] : [],
        sfx: sfx,
        captions: { style: (o && o.capStyle) || F.cap || (ET.CAPS[A.captionStyle] ? A.captionStyle : "punch"), y: F.capY },
        summary: tiers.length + " prices (" + tiers.map((t) => t.price).join(", ") + "), worth it: " + win.price
      };
    }
  });
})();
