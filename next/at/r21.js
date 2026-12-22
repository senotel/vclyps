/* ═══════════════════════════════════════════════════════════
   next/at/r21.js: Budget build (auto template rank-budget-build)
   Made from the ranking format R21 in ethlenos-dev (NO UPLOAD/autotemplate/examples/rank2/R21-budget-build: fifteen real
   "fix your face / build your perfect house / fix the beach" budget videos, 97K to 3.6M views).

   One wide, uncut video of two people with the same budget, plus (optional) the creator's own pictures of each build.
   From the first frame: the thing being built as a title at the top (only when it is said), "Budget: $20" (or each
   person's name, when both are said) over each person, and under each person a picture of their build. Each thing is
   named; a small card shows its name and the price as it is said (counting up with every bid when they bid). When it
   is bought the card goes, the buyer's budget drops (red at $0) and that person's picture changes to the next stage.
   It ends on the two finished builds side by side. No verdict, no question, no end card: the real ones leave "who
   won?" to the comments.

   The pictures: after the video, the photos in the order they were added. Person 1's (the left) first, then person
   2's, one per buy; an optional start picture first (one both builds start from, or one each). Without photos each
   person's bought things list up under them instead. Only prices actually said are shown; the code adds the money
   up, not the AI, and never shows a budget it can't work out from said numbers.
   Everything is the editor's own texts and overlays, so all of it can be changed by hand.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const ET = window.EthAutoTemplates;
  if (!ET) return;
  const norm = ET.norm, clamp = ET.clamp, findSaid = ET._findSaid;

  // sizes are pixels on a 1080 x 1920 frame, turned into the editor's text sizes
  const FW = 1080, FH = 1920, REF = 420;
  const px = (p) => (p / FH) * REF;
  const GOLD = "#ffe628", GREEN = "#3cff46", RED = "#ff3c3c", WHITE = "#ffffff";
  const MAX_BUYS = 16, PER_SIDE = 8;
  const STACKS = { Anton: '"Anton", "Noto Sans", system-ui, sans-serif', Inter: '"Inter", system-ui, sans-serif' };

  let ruler = null;
  function textW(text, size, font, weight) {
    if (!ruler) ruler = document.createElement("canvas").getContext("2d");
    ruler.font = (weight || 400) + " " + size + "px " + (STACKS[font || "Anton"] || STACKS.Anton);
    return ruler.measureText(text).width + size * 0.06;
  }
  function fit(text, size, maxW, min, font, weight) {
    let z = size;
    while (z > (min || 22) && textW(text, z, font, weight) > maxW) z -= 2;
    return z;
  }
  async function fontReady() {
    try { await Promise.race([Promise.all([document.fonts.load('400 56px "Anton"'), document.fonts.load('700 56px "Inter"')]), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  }
  // G8 2026-12-21: cut at a word (never "MUCH LO"), with a dangling joining word dropped
  const GLUE_END = /\s+(and|or|the|a|an|of|for|to|with|my|your|&)$/i;
  function cutW(s0, n) {
    let s = String(s0 == null ? "" : s0).replace(/\s+/g, " ").trim();
    if (s.length > n) { const c = s.slice(0, n), sp = c.lastIndexOf(" "); s = sp > 0 ? c.slice(0, sp) : s.split(" ")[0]; }
    for (let k = 0; k < 3 && GLUE_END.test(s); k++) s = s.replace(GLUE_END, "");
    return s.replace(/[\s,;:.-]+$/, "").trim();
  }
  /* the owner's rule: no word on screen that the creator didn't say. The AI's name for a thing is kept only when every
     word of it was said (ET.keepSaid: case, endings, number forms, small mishearings pass); else the thing shows its own
     words as heard where it is named ("ROOF DECK" as said, never the AI's "ROOFTOP DECK"). */
  const FILLER = /^(um+|uh+|erm|er|ah|hmm+|like)$/i;
  function saidRun(words, i, n) {
    const out = [];
    for (let k = i; k < Math.min(words.length, i + n + 2) && out.length < n; k++) {
      const w = String(words[k].w || ""), c = w.replace(/[^\p{L}\p{N}'&+-]+/gu, "");
      if (c && !FILLER.test(c) && !/^\d/.test(c)) out.push(c);
      if (/[.!?,]$/.test(w)) break;
    }
    return cutW(out.join(" ").replace(/^(the|a|an|my|our|some)\s+/i, ""), 24);
  }
  // the creator's words, only re-cased: "build the perfect beach house" -> "Build The Perfect Beach House"
  const titleCase = (s) => s.split(" ").map((w) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(" ");

  /* ── money heard in the words ──
     Each word that starts a number can mean several values ("five" / "five hundred" / "five hundred thousand"); a
     price or budget only counts where one of them equals what the AI says was said. Digits ("$1,000", "10k", "2.5"),
     words ("twenty five", "a million", "three hundred") and a multiplier after digits ("5 thousand", "10 grand"). */
  const ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
    fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const MULT = { hundred: 100, thousand: 1000, grand: 1000, k: 1000, million: 1e6, mil: 1e6, billion: 1e9 };
  const TWIN = { 1: ["won"], 2: ["to", "too"], 3: ["tree", "free"], 4: ["for", "fore"], 8: ["ate"] };
  const tok = (w) => String(w || "").toLowerCase().replace(/[“”"!?;:()]/g, "").replace(/\.$/, "").trim();
  function digitVal(t) {
    const m = /^[$£€]?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(k|m|bn|million|thousand|grand)?[$£€]?$/.exec(t.replace(/,$/, ""));
    if (!m) return null;
    let v = parseFloat(m[1].replace(/,/g, ""));
    if (m[2]) v *= m[2] === "k" || m[2] === "thousand" || m[2] === "grand" ? 1000 : m[2] === "bn" ? 1e9 : 1e6;
    return v;
  }
  function valuesAt(words, i) {
    const out = [];
    const parts = [];   // the words from i on, hyphens split ("twenty-five")
    for (let k = i; k < Math.min(words.length, i + 8); k++) tok(words[k].w).split("-").forEach((p) => p && parts.push(p));
    if (!parts.length) return out;
    // the transcriber may split "$1,000" into "$1" and ",000"
    while (parts.length > 1 && /^[$£€]?\d/.test(parts[0]) && /^,\d{3}/.test(parts[1])) parts.splice(0, 2, parts[0] + parts[1]);
    const d = digitVal(parts[0]);
    if (d != null) {
      out.push(d);
      let v = d;
      for (let k = 1; k < parts.length && MULT[parts[k].replace(/[^a-z]/g, "")]; k++) { v *= MULT[parts[k].replace(/[^a-z]/g, "")]; out.push(v); }
      return out;
    }
    // spelled out
    let total = 0, cur = 0, any = false;
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k].replace(/[^a-z]/g, "");
      if (p === "a" && k === 0 && parts[1] && MULT[parts[1].replace(/[^a-z]/g, "")]) { cur = 1; continue; }
      if (p === "and" && any) continue;
      if (ONES[p] != null) cur += ONES[p];
      else if (TENS[p] != null) cur += TENS[p];
      else if (MULT[p] && (any || cur)) { if (MULT[p] === 100) cur = (cur || 1) * 100; else { total += (cur || 1) * MULT[p]; cur = 0; } }
      else break;
      any = true;
      out.push(total + cur);
    }
    return out;
  }
  const ends = (w) => /[.,!?;:]$/.test(String(w || "").trim());
  function numberAt(words, v, a, b) {
    for (let i = Math.max(0, a); i < Math.min(b, words.length); i++) if (valuesAt(words, i).some((x) => Math.abs(x - v) < 1e-6)) return i;
    const twins = TWIN[v] || [];
    for (let i = Math.max(0, a); i < Math.min(b, words.length); i++)
      if (twins.indexOf(norm(words[i].w)) >= 0 && ends(words[i].w) && (i === 0 || ends(words[i - 1].w))) return i;
    return -1;
  }
  const money = (cur, v) => cur + (Number.isInteger(v) ? v.toLocaleString("en-US") : v.toFixed(2));

  // a calm dark shade behind the words at the top, one picture (only the looks that ask for it)
  function shade() {
    const cv = document.createElement("canvas"); cv.width = FW; cv.height = FH;
    const g = cv.getContext("2d"), top = g.createLinearGradient(0, 0, 0, FH * 0.2);
    for (let i = 0; i <= 8; i++) top.addColorStop(i / 8, "rgba(0,0,0," + (0.32 * (1 - i / 8)).toFixed(3) + ")");
    g.fillStyle = top; g.fillRect(0, 0, FW, FH * 0.2);
    return cv;
  }

  // an empty frame where a build's picture will go, until that person's first buy (when there is no start photo)
  function emptyFrame(ar, round) {
    const cv = document.createElement("canvas"); cv.width = 600; cv.height = Math.round(600 * ar);
    const g = cv.getContext("2d");
    g.beginPath();
    if (round) g.ellipse(300, cv.height / 2, 296, cv.height / 2 - 4, 0, 0, Math.PI * 2); else g.rect(4, 4, 592, cv.height - 8);
    g.fillStyle = "rgba(255,255,255,0.16)"; g.fill();
    g.lineWidth = 6; g.strokeStyle = "rgba(255,255,255,0.6)"; g.stroke();
    return cv;
  }
  // a dark veil over the footage for the side-by-side ending
  function veil() {
    const cv = document.createElement("canvas"); cv.width = 90; cv.height = 160;
    const g = cv.getContext("2d"); g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, 0, 90, 160);
    return cv;
  }

  /* The looks. Each copies how one real video lays it out (ref), or is made plain. Pixels on the 1080 x 1920 frame.
     title: the said title (y, px, two: last word on a second, yellow line); top: the two budget labels (y, px, cx);
     pic: the two build pictures (y centre, w share of the width, ar height/width, cx centres, round); card: the thing
     being bought (price y, name y); list: the bought things when there are no photos; end: "split" = the two finished
     builds fill the frame side by side for the last seconds. */
  const SIDES = [0.27, 0.73];
  const FORMATS = [
    { id: "squares-low", name: "Squares low", ref: "https://www.tiktok.com/@tmw_hq/video/7696711279901297934",
      title: { y: 78, px: 74, color: GOLD }, top: { y: 268, px: 40, cx: SIDES },
      pic: { y: 1460, w: 0.40, ar: 1, cx: SIDES }, card: { py: 930, ny: 1070, ppx: 64, npx: 46 }, list: { px: 42 } },
    { id: "names-over", name: "Names over", ref: "https://www.tiktok.com/@crossoverbros/video/7718894824958643477",
      title: { y: 98, px: 56, color: WHITE, two: GOLD }, top: { y: 1112, px: 48, cx: SIDES, names: true },
      pic: { y: 1370, w: 0.40, ar: 1, cx: SIDES }, card: { py: 820, ny: 975, ppx: 56, npx: 40 }, list: { px: 42 } },
    { id: "names-high", name: "Names high", ref: "https://www.tiktok.com/@waterboyzshow/video/7714403570191224094",
      title: { y: 108, px: 70, color: GOLD }, top: { y: 345, px: 42, cx: [0.25, 0.75], names: true },
      pic: { y: 1505, w: 0.40, ar: 1, cx: SIDES }, card: { py: 1000, ny: 1150, ppx: 54, npx: 40 }, list: { px: 42 } },
    { id: "wide-pictures", name: "Wide pictures", ref: "https://www.tiktok.com/@waterboyzshow/video/7718528831476256014",
      title: { y: 80, px: 54, color: WHITE, two: GOLD }, top: { y: 272, px: 56, cx: [0.25, 0.75], names: true },
      pic: { y: 1290, w: 0.45, ar: 0.55, cx: [0.255, 0.745] }, card: { py: 900, ny: 1060, ppx: 62, npx: 42 }, list: { px: 42 } },
    { id: "round-pictures", name: "Round pictures", ref: "https://www.tiktok.com/@tmw_hq/video/7711088033252117774",
      title: { y: 75, px: 74, color: GOLD }, top: { y: 262, px: 40, cx: SIDES },
      pic: { y: 1445, w: 0.40, ar: 1, cx: SIDES, round: true }, card: { py: 900, ny: 1080, ppx: 64, npx: 44 }, list: { px: 42 } },
    { id: "big-pictures", name: "Big pictures", ref: "https://www.tiktok.com/@tmw_hq/video/7710743435489266957",
      title: { y: 72, px: 58, color: GOLD }, top: { y: 205, px: 38, cx: SIDES },
      pic: { y: 1420, w: 0.47, ar: 1, cx: [0.255, 0.745] }, card: { py: 820, ny: 950, ppx: 56, npx: 40 }, list: { px: 40 } },
    { id: "pictures-top", name: "Pictures on top", ref: "made",
      title: null, top: { y: 690, px: 42, cx: SIDES, names: true },
      pic: { y: 400, w: 0.40, ar: 1, cx: SIDES }, card: { py: 1480, ny: 1610, ppx: 60, npx: 44 }, list: { px: 42 } },
    { id: "corner-pictures", name: "Small corners", ref: "made",
      title: { y: 90, px: 64, color: WHITE }, top: { y: 1395, px: 36, cx: [0.17, 0.83], names: true },
      pic: { y: 1610, w: 0.28, ar: 1, cx: [0.17, 0.83] }, card: { py: 1560, ny: 1680, ppx: 56, npx: 38 }, list: { px: 32 } },
    { id: "finished-split", name: "Split ending", ref: "made",
      title: { y: 78, px: 70, color: GOLD }, top: { y: 268, px: 40, cx: SIDES, names: true },
      pic: { y: 1450, w: 0.40, ar: 1, cx: SIDES }, card: { py: 930, ny: 1070, ppx: 62, npx: 44 }, list: { px: 42 }, end: "split" },
    { id: "quiet-plain", name: "Plain and quiet", ref: "made", font: "Inter", weight: 700, stroke: 0, soft: true,
      title: null, top: { y: 250, px: 38, cx: SIDES, names: true, color: WHITE },
      pic: { y: 1440, w: 0.40, ar: 1, cx: SIDES }, card: { py: 1050, ny: 1130, ppx: 48, npx: 36 }, list: { px: 34 }, shade: true },
    { id: "captions-pictures", name: "Captions and pictures", ref: "made", cap: "classic", capY: 0.5,
      title: null, top: { y: 150, px: 44, cx: SIDES, names: true },
      pic: { y: 1450, w: 0.40, ar: 1, cx: SIDES }, card: { py: 330, ny: 450, ppx: 56, npx: 40 }, list: { px: 42 } }
  ];

  /* Which photo is which. imgs: the photos in the order added; k: buys heard per side. Exact counts first (one per buy,
     plus a shared start or one start each), else half and half (an odd one out is the shared start). */
  function assign(imgs, k) {
    const P = imgs.length, side = [{ start: null, stages: [] }, { start: null, stages: [] }];
    if (P < 2) return { side: side, unused: P, how: P ? "one photo is not enough for two builds" : "no photos" };
    const n = k[0] + k[1];
    let a, b, shared = null, how;
    if (P === n + 2) { a = imgs.slice(0, k[0] + 1); b = imgs.slice(k[0] + 1); side[0].start = a.shift(); side[1].start = b.shift(); how = "a start photo each, then one per buy"; }
    else if (P === n + 1) { shared = imgs[0]; a = imgs.slice(1, 1 + k[0]); b = imgs.slice(1 + k[0]); how = "one start photo, then one per buy"; }
    else if (P === n) { a = imgs.slice(0, k[0]); b = imgs.slice(k[0]); how = "one photo per buy"; }
    else {
      const rest = P % 2 ? imgs.slice(1) : imgs.slice();
      if (P % 2) shared = imgs[0];
      const h = rest.length / 2;
      a = rest.slice(0, h); b = rest.slice(h);
      [a, b].forEach((L, s) => { if (L.length > k[s]) side[s].start = L.shift(); });
      how = "half and half" + (shared ? " after a shared start photo" : "");
    }
    let unused = 0;
    [a, b].forEach((L, s) => {
      if (!a || !b) return;
      if (!side[s].start && shared) side[s].start = shared;
      side[s].stages = L.slice(0, k[s]); unused += Math.max(0, L.length - k[s]);
    });
    return { side: side, unused: unused, how: how };
  }
  /* 0.134.0: which photo is which, as the AI saw it (small copies of up to 12 photos are sent with the words). pics:
     [{ n: photo number from 1, buy: index in the AI's buys list or -1 for a start picture, by: 0 | 1 | -1 }]. Used
     only when it is consistent (each photo and each buy once, the buy's side the same as the photo's) and places at
     least half the buys; else the order-added rule above. A buy with no photo of its own keeps the one before. */
  function aiAssign(P, imgs, buys, k) {
    if (!Array.isArray(P) || !P.length) return null;
    const sent = Math.min(12, imgs.length), seenN = {}, seenB = {};
    const side = [{ start: null, perBuy: new Array(k[0]).fill(null) }, { start: null, perBuy: new Array(k[1]).fill(null) }];
    let placed = 0, shared = null;
    for (const x of P.slice(0, 24)) {
      const n = Math.round(+(x && x.n)), bi = Math.round(+(x && x.buy)), by = Math.round(+(x && x.by));
      if (!(n >= 1 && n <= sent) || seenN[n]) return null;
      seenN[n] = 1;
      const mm = imgs[n - 1];
      if (bi === -1) {
        if (by === 0 || by === 1) { if (side[by].start) return null; side[by].start = mm; }
        else if (by === -1) { if (shared) return null; shared = mm; }
        else return null;
        continue;
      }
      const b = buys.find((y) => y.ai === bi);
      if (!b) continue;                                   // a buy that was left out: its photo isn't used
      if (seenB[bi] || ((by === 0 || by === 1) && by !== b.by)) return null;
      seenB[bi] = 1;
      side[b.by].perBuy[b.n] = mm; placed++;
    }
    if (placed * 2 < k[0] + k[1] || !side[0].perBuy.some(Boolean) || !side[1].perBuy.some(Boolean)) return null;
    [0, 1].forEach((s) => { if (!side[s].start && shared) side[s].start = shared; });
    // the stages, one per buy: a buy without its own photo keeps the last one (before the first, nothing new)
    side.forEach((S) => { let last = null; S.stages = S.perBuy.map((m) => (last = m || last)); });
    const used = Object.keys(seenN).length;
    return { side: side, unused: imgs.length - used, how: "matched by looking at the pictures" };
  }

  const PROMPT_HEAD = "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
    "TEMPLATE: \"Budget build\". One video of two people (sometimes a host too). Both get the same budget and spend it on things to build something each (a face, a house, a beach house, a car, a room, a burger...). Each thing is named, then bought by one of the two: either one person simply buys it at a price, or the two bid against each other out loud and the last bid wins. Each person's picture of their build changes as they buy. The money is added up by the code, not by you.\n" +
    "RULES: copy only what is said; never invent a name, a price or a title. things in the order they are named, at most " + MAX_BUYS + ". \"by\" is who gets the thing: 0 for the person who buys or bids FIRST in the whole video (shown on the left), 1 for the other one; use who answers whom, \"you\" / \"me\" and any names to keep each person on the same side all video. \"bids\" are the numbers said for that thing, in order, as plain numbers (\"I'll go three\", \"five\", \"take it for ten\" give [3, 5, 10]); a straight buy (\"I'll take the pool for 300\") is one number; the last number is the price. A price said twice counts once. Leave bids empty if no price is said. \"budget\" is the amount each person starts with as a number, or 0 if it is never said. If it is never said, look for a remark that gives it away and the code works it out from the prices: someone saying how much they have left (\"I've got 5 left\") gives \"budgetHow\": \"left\" with that number in \"budgetLeft\"; someone saying they have spent all of it (\"that's all my money\", \"I'm out\", \"I'm broke\") gives \"budgetHow\": \"all\". Then \"budgetSay\" is the transcript word(s) of that remark, copied as written, and \"budgetBy\" who said it about their own money (0 or 1). Otherwise \"budgetHow\" is empty. \"names\" are the two people's names as said, left then right, or empty strings. \"title\" is the words where they say what they are building, copied exactly (\"build the perfect beach house\", \"fix your face\"), or empty.\n" +
    "PHOTOS: when pictures are attached, they are the creator's pictures of the two builds at each stage. For each picture you can match, give \"n\" (its number), and either \"buy\": the index in your buys list (0 = the first thing) of the buy it shows the build after (the picture where the pool first appears goes with the pool), or \"buy\": -1 for a start picture from before any buy, with \"by\" 0 or 1 for whose build it is, or -1 for a start both share. Match by what each picture shows and how the pictures follow on from each other; leave out a picture you can't place. With no pictures attached, \"pics\" is [].\n" +
    "JSON to return:\n{\n \"title\": \"the said words, or empty\",\n \"budget\": 100,\n \"cur\": \"$\",\n \"names\": [\"\", \"\"],\n" +
    " \"budgetHow\": \"\", \"budgetLeft\": 0, \"budgetSay\": \"\", \"budgetBy\": 0,\n" +
    " \"pics\": [{\"n\": 1, \"buy\": -1, \"by\": -1}],\n" +
    " \"buys\": [{\"name\": \"the thing, as said, max 24 letters\", \"say\": \"the transcript word(s) where the thing is named, copied as written (even misheard)\", \"by\": 0 or 1, \"bids\": [numbers], \"sold\": \"optional: the transcript word(s) said right after the last number, like take it, or empty\"}]\n}\n";

  ET.add({
    id: "rank-budget-build", formats: FORMATS, name: "Budget build (spend it to build it)", lane: "rank", input: "media",
    about: "Two people, the same budget, five buys each to build something: a face, a house, a beach house, a dream kitchen. Each buy changes that person's picture, the budget drops as prices are said, and it ends on the two finished builds side by side. Add your own pictures of each stage, or it lists the buys instead.",
    steps: ["You film one wide shot of the two of you spending the same budget, naming each thing and its price out loud",
      "After the video, add your build pictures, one per buy (and a start picture if you like). Ethlenos looks at them to match each to its buy; if it can't tell, it uses the order you added them: start, the left person's, then the right person's",
      "Ethlenos listens for each buy and price; the budgets, the price cards and the pictures change as it is said. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of the two of you, one wide shot, no cuts", check: (m) => m.filter((x) => x.type === "video").length === 1 },
      { id: "len", say: "30 seconds to 4 minutes", check: (m) => { const v = m.filter((x) => x.type === "video"); return v.length === 1 && v[0].duration >= 30 && v[0].duration <= 240; },
        wait: (m) => m.some((x) => x.type === "video" && !x.duration) },
      { id: "say", say: "Say what you're building and, if you like, the budget (“We each have $100 to build the perfect face”; if it's never said, it can be worked out from “I've got $5 left”), name each thing before its price, and say prices as plain numbers. Whoever buys or bids first is shown on the left. Usually five buys each", tip: true },
      { id: "pics", say: "Optional: your build pictures after the video, one per buy. They're matched to the buys by what they show; if that can't be told, by the order added (a start picture, the left person's, then the right person's). Without them each person's buys list up under them", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => { const v = m.find((x) => x.type === "video"); return !v || !v.w || v.h >= v.w; } }
    ],
    tokens: 5,
    pics: 12,   // 0.134.0: small copies of up to 12 photos go to the AI, which says which buy each one shows
    preview: "next/at/r21.mp4?v=0.133.0", poster: "next/at/r21.jpg?v=0.133.0",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return PROMPT_HEAD +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      const media = (ed && ed.media) || [];
      if (media.filter((m) => m.type === "video").length !== 1) throw new Error("This template needs one video of the two of you (and, if you like, your build pictures). Add one video, then try again.");
      if (!A || !Array.isArray(A.buys) || !A.buys.length) throw new Error("No buys were heard. Name each thing out loud and say its price as a plain number (“I'll take the pool for 300”), then try again.");
      const len = ed.length;
      const cur = /^[$£€]$/.test(String(A.cur || "")) ? A.cur : "$";

      // 1) each thing where it is named, in order; its numbers after it, before the next thing is named
      let from = 0;
      const named = [];
      const BAG = ET.saidBag ? ET.saidBag(words) : null;
      A.buys.slice(0, MAX_BUYS).forEach((it, ai) => {
        if (!it || (it.by !== 0 && it.by !== 1)) return;
        let name = cutW(it.name, 24);
        if (!name) return;
        let si = findSaid(words, it.say || name, from);
        if (si < 0) si = findSaid(words, name, from);
        if (si < 0) return;
        if (ET.keepSaid && !ET.keepSaid(name, words, null, BAG)) {
          name = saidRun(words, si, Math.max(1, Math.min(4, Math.max(name.split(" ").length, String(it.say || "").split(/\s+/).filter(Boolean).length))));
          if (!name) return;
        }
        named.push({ it: it, name: name.toUpperCase(), si: si, ai: ai });
        from = si + 1;
      });
      if (named.length < 2) throw new Error("Fewer than 2 buys could be matched to your words. Name each thing out loud before its price, then try again.");
      const buys = [], left = [];
      named.forEach((n, k) => {
        const nextS = k + 1 < named.length ? named[k + 1].si : words.length;
        let a = n.si + 1, lost = false;
        const bids = [];
        (Array.isArray(n.it.bids) ? n.it.bids : []).forEach((v0) => {
          const v = +v0;
          if (!(v > 0 && v < 1e12)) return;
          if (bids.length && bids[bids.length - 1].v === v) return;   // a price said twice counts once
          const j = numberAt(words, v, a, nextS);
          if (j < 0) { lost = true; return; }
          lost = false;
          bids.push({ v: v, t: words[j].s, j: j }); a = j + 1;
        });
        // a last price that was not clearly heard is never guessed: the thing is still built, without a price
        const price = bids.length && !lost ? bids[bids.length - 1].v : null;
        if (lost) bids.length = 0;
        const t0 = clamp(words[n.si].s, 0, len - 0.6);
        const nextT = k + 1 < named.length ? words[named[k + 1].si].s : len;
        let end = bids.length ? words[bids[bids.length - 1].j].e : words[Math.min(n.si + Math.max(1, norm(n.it.say || n.name).split(" ").length) - 1, words.length - 1)].e + 1.2;
        if (n.it.sold && bids.length) { const m = findSaid(words, n.it.sold, bids[bids.length - 1].j + 1); if (m >= 0 && m < nextS) end = words[Math.min(m + norm(n.it.sold).split(" ").length - 1, nextS - 1)].e; }
        const tsold = clamp(end + 0.15, t0 + 0.4, Math.max(t0 + 0.4, nextT - 0.05));
        if (tsold >= len - 0.1) { left.push(n.name); return; }
        buys.push({ name: n.name, t0: t0, bids: bids, price: price, tsold: tsold, by: n.it.by, nextT: nextT, ai: n.ai });
      });
      const k = [0, 1].map((s) => buys.filter((b) => b.by === s).length);
      if (buys.length < 2) throw new Error("Fewer than 2 buys could be placed in time. Name each thing and its price out loud, then try again.");
      if (!k[0] || !k[1]) throw new Error("Only one person's buys were heard. This template is for two people, each spending the same budget on their own build. Film the two of you taking turns, then try again.");
      if (k[0] > PER_SIDE || k[1] > PER_SIDE) throw new Error("One person made more than " + PER_SIDE + " buys. This template fits up to " + PER_SIDE + " each (five is usual).");
      buys.forEach((b) => { b.n = buys.filter((x) => x.by === b.by && x.tsold <= b.tsold).length - 1; });

      // 2) the budget, the names and the title: only when said
      let bSaid = +A.budget > 0 && numberAt(words, +A.budget, 0, words.length) >= 0 ? +A.budget : 0, bHow = bSaid ? "said" : "";
      /* 0.134.0: a budget nobody says out loud, worked out from what is said: "I've got 5 left" after spending 15 means
         20; "that's all my money" after spending 20 means 20. Only from heard prices (every buy of theirs before the
         remark has one), and only when the other person never spends more than that. */
      if (!bSaid && (A.budgetHow === "left" || A.budgetHow === "all") && (A.budgetBy === 0 || A.budgetBy === 1) && A.budgetSay) {
        const bi = findSaid(words, A.budgetSay, 0);
        if (bi >= 0) {
          const at = words[bi].s + 0.5, mine = buys.filter((b) => b.by === A.budgetBy && b.tsold <= at + 2);
          const priced = mine.every((b) => b.price != null), spentThen = mine.reduce((m, b) => m + (b.price || 0), 0);
          let v = 0;
          if (A.budgetHow === "left") {
            const lv = +A.budgetLeft, span = norm(A.budgetSay).split(" ").length + 3;
            if (lv >= 0 && (lv === 0 || numberAt(words, lv, bi, Math.min(words.length, bi + span)) >= 0)) v = spentThen + lv;
          } else v = spentThen;
          const most = Math.max.apply(null, [0, 1].map((s) => buys.filter((b) => b.by === s && b.price != null).reduce((m, b) => m + b.price, 0)));
          if (priced && mine.length && v > 0 && most <= v) { bSaid = v; bHow = A.budgetHow; }
        }
      }
      const nm = Array.isArray(A.names) ? A.names.map((x) => (typeof x === "string" ? cutW(x, 14) : "")) : [];
      const names = nm.length === 2 && nm.every((x) => x && findSaid(words, x, 0) >= 0) ? nm.map((x) => x.charAt(0).toUpperCase() + x.slice(1)) : null;
      let title = "";
      if (A.title) { const ti = findSaid(words, A.title, 0); if (ti >= 0) title = titleCase(cutW(A.title, 34)); }

      await fontReady();
      const font = F.font || "Anton", weight = F.weight || 400;
      const base = (...x) => Object.assign.apply(null, [{ font: font, weight: weight, shadow: !!F.soft, strokeColor: "#000000", strokeW: F.stroke == null ? 0.09 : F.stroke, animIn: null }].concat(x));
      const texts = [], overlays = F.shade ? [{ canvas: shade(), start: 0, dur: len, x: 0.5, y: 0.5, scale: FH / FW, name: "light shade" }] : [], broll = [];

      // 3) the title, there from frame 1
      const TI = F.title;
      if (TI && title) {
        let l1 = title, l2 = "";
        if (TI.two) {
          // the thing being built on the yellow line: what follows "perfect" / "dream" / "your" ("Fix Your Perfect | Beach House")
          const ws = title.split(" ");
          let cut = -1;
          for (const set of [["perfect", "dream", "best", "worst", "ultimate", "ideal"], ["your", "the", "a", "my", "our"]]) {
            for (let i = ws.length - 2; i >= 0 && cut < 0; i--) if (set.indexOf(ws[i].toLowerCase()) >= 0) cut = i + 1;
            if (cut > 0) break;
          }
          if (cut <= 0 || ws.length - cut > 3) cut = ws.length - 1;
          if (cut > 0) { l1 = ws.slice(0, cut).join(" "); l2 = ws.slice(cut).join(" "); }
        }
        const tz = fit(l1, TI.px, FW - 160, 30, font, weight);
        texts.push(base({ text: l1, start: 0, dur: len, size: px(tz), color: TI.color, x: 0.5, y: TI.y / FH, animIn: "pop", animInLen: 0.3 }));
        if (l2) texts.push(base({ text: l2, start: 0, dur: len, size: px(fit(l2, TI.px, FW - 200, 30, font, weight)), color: TI.two, x: 0.5, y: (TI.y + TI.px * 1.05) / FH }));
      }

      // 4) the two labels: "Budget: $20" / "Name: $20", the number dropping as each price is said
      const TO = F.top, endT = F.end === "split" ? null : len;
      [0, 1].forEach((s) => {
        const label = names && TO.names ? names[s] + ":" : bSaid ? "Budget:" : "";
        const BZ = fit((label ? label + " " : "") + money(cur, bSaid || 0), TO.px, FW * 0.44, 22, font, weight);
        const labW = label ? textW(label, BZ, font, weight) : 0, gap = label && bSaid ? 12 : 0, numMax = bSaid ? textW(money(cur, bSaid), BZ, font, weight) : 0;
        const L = TO.cx[s] * FW - (labW + gap + numMax) / 2, y = TO.y / FH;
        const labelAt = texts.length;
        if (label) texts.push(base({ text: label, start: 0, dur: len, size: px(BZ), color: TO.color || WHITE, x: (L + labW / 2) / FW, y: y }));
        if (!bSaid) return;
        let money$ = bSaid, t = 0, known = true;
        const put = (amt, a, b, pop) => {
          if (b - a < 0.05) return;
          const w = textW(money(cur, amt), BZ, font, weight);
          texts.push(base({ text: money(cur, amt), start: a, dur: b - a, size: px(BZ), color: amt === 0 && a > 0 ? RED : GREEN, x: (L + labW + gap + w / 2) / FW, y: y, animIn: pop ? "pop" : null, animInLen: 0.25 }));
        };
        buys.filter((b) => b.by === s).forEach((b) => {
          if (!known) return;
          put(money$, t, b.tsold, t > 0); t = b.tsold;
          // a buy without a heard price, or more spent than the budget: what's left can't be shown truthfully from here on
          if (b.price == null || money$ - b.price < 0) {
            known = false;
            // "Budget:" alone would read as broken: it goes too (a name stays)
            if (label && !(names && TO.names)) texts[labelAt].dur = Math.max(0.1, b.tsold);
            return;
          }
          money$ -= b.price;
        });
        if (known) put(money$, t, len, t > 0);
      });

      // 5) the builds: each person's picture changes to the next stage as they buy; without photos their buys list up
      const imgs = media.filter((m) => m.type === "image");
      const asg = aiAssign(A.pics, imgs, buys, k) || assign(imgs, k);
      const PI = F.pic, pw = PI.w, ph = PI.w * PI.ar * FW / FH;   // width and height as shares of the frame
      const cell = { w: 1, h: (PI.ar * FW) / FH };
      const lastSold = Math.max.apply(null, buys.map((b) => b.tsold));
      // (only with photos on both sides: without them the lists stay up under the people, nothing to split)
      const splitAt = F.end === "split" && asg.side[0].stages.some(Boolean) && asg.side[1].stages.some(Boolean) && len - lastSold >= 1.6 ? Math.min(lastSold + 0.6, len - 1.2) : null;
      const picEnd = splitAt || len;
      [0, 1].forEach((s) => {
        const S = asg.side[s], mine = buys.filter((b) => b.by === s);
        const at = { x: PI.cx[s], y: PI.y / FH };
        const pic = (mm, a, b, nameIt) => { if (mm && b - a > 0.05) broll.push({ mediaId: mm.id, start: a, dur: b - a, x: at.x, y: at.y, scale: pw, cell: cell, shape: PI.round ? "round" : "square", name: nameIt }); };
        if (S.stages.some(Boolean)) {
          // (matched by the AI, a person's first buys may have no photo: the start, or the empty frame, stays until one comes)
          const firstJ = Math.max(0, S.stages.findIndex(Boolean)), firstT = mine[Math.min(firstJ, mine.length - 1)].tsold;
          if (S.start) pic(S.start, 0, Math.min(firstT, picEnd), (names ? names[s] : s ? "right" : "left") + " start");
          else if (firstT > 0.3) overlays.push({ canvas: emptyFrame(PI.ar, PI.round), start: 0, dur: Math.min(firstT, picEnd), x: at.x, y: at.y, scale: pw, name: "empty frame " + (s + 1) });
          mine.forEach((b, j) => {
            const mm = S.stages[Math.min(j, S.stages.length - 1)];
            const until = j + 1 < mine.length ? mine[j + 1].tsold : picEnd;
            // (more buys than photos: the last photo stays)
            pic(mm, b.tsold, Math.min(until, picEnd), b.name);
          });
        } else {
          // the list: each bought thing lands under its person, with its price when it was said
          const LZ = F.list.px, top = PI.y - (ph * FH) / 2 + LZ, step = Math.min(LZ * 1.5, (ph * FH - LZ) / Math.max(4, mine.length - 1 || 1));
          mine.forEach((b, j) => {
            const label = b.name + (b.price != null ? " " + money(cur, b.price) : "");
            const z = fit(label, LZ, pw * FW + 60, 20, font, weight);
            texts.push(base({ text: label, start: b.tsold, dur: Math.max(0.5, picEnd - b.tsold), size: px(z), color: WHITE, x: at.x, y: (top + j * step) / FH, animIn: "pop", animInLen: 0.25 }));
          });
        }
      });
      // the split ending: the two finished builds fill the frame side by side, each person's label over it
      if (splitAt) {
        overlays.push({ canvas: veil(), start: splitAt, dur: len - splitAt, x: 0.5, y: 0.5, scale: FH / FW, name: "ending veil" });
        const big = 0.485, by = 0.56;
        [0, 1].forEach((s) => {
          const S = asg.side[s];
          const mm = S.stages[Math.min(k[s], S.stages.length) - 1];
          broll.push({ mediaId: mm.id, start: splitAt, dur: len - splitAt, x: s ? 0.7525 : 0.2475, y: by, scale: big, cell: { w: 1, h: FW / FH }, shape: "square", name: "finished build " + (s + 1) });
          const lab = names ? names[s] : "";
          if (lab) texts.push(base({ text: lab, start: splitAt, dur: len - splitAt, size: px(fit(lab, 56, 460, 30, font, weight)), color: WHITE, x: s ? 0.7525 : 0.2475, y: by - (big * FW / FH) / 2 - 0.035, animIn: "fade", animInLen: 0.2 }));
        });
      }

      // 6) the card for each thing: its name, and the price as it is said (counting up with each bid)
      const CA = F.card;
      buys.forEach((b) => {
        const end = Math.min(b.tsold + 0.25, b.nextT - 0.02, len), dur = end - b.t0;
        if (dur < 0.3) return;
        const nz = fit(b.name, CA.npx, FW - 240, 24, font, weight);
        texts.push(base({ text: b.name, start: b.t0, dur: dur, size: px(nz), color: WHITE, x: 0.5, y: CA.ny / FH, animIn: "fade", animInLen: 0.15 }));
        b.bids.forEach((bd, i) => {
          const a = bd.t, z = i + 1 < b.bids.length ? b.bids[i + 1].t : end;
          if (z - a < 0.05) return;
          texts.push(base({ text: money(cur, bd.v), start: a, dur: z - a, size: px(fit(money(cur, bd.v), CA.ppx, FW - 300, 28, font, weight)), color: WHITE, x: 0.5, y: CA.py / FH, animIn: "pop", animInLen: 0.2 }));
        });
      });

      // 7) sounds, sparse: a soft pop as a thing is named, a cash sound as it is bought
      const sfx = [], has = (n) => ed.hasSound(n), cash = has("kaching") ? "kaching" : "coin";
      buys.forEach((b) => {
        if (has("pop")) sfx.push({ name: "pop", start: b.t0, gain: 0.3, why: b.name + " is named" });
        if (has(cash)) sfx.push({ name: cash, start: b.tsold, gain: 0.35, why: b.name + " is bought" + (b.price != null ? " for " + money(cur, b.price) : "") });
      });

      const spent = [0, 1].map((s) => buys.filter((x) => x.by === s && x.price != null).reduce((m, x) => m + x.price, 0));
      const pics = asg.side[0].stages.filter(Boolean).length + asg.side[1].stages.filter(Boolean).length;
      return {
        clip: {},
        texts: texts,
        overlays: overlays,
        broll: broll.length ? broll : undefined,
        sfx: sfx,
        captions: F.cap || (o && o.capStyle) ? { style: (o && o.capStyle) || F.cap, y: F.capY } : undefined,
        summary: k[0] + " buys on the left (" + money(cur, spent[0]) + "), " + k[1] + " on the right (" + money(cur, spent[1]) + ")" + (bSaid ? " of " + money(cur, bSaid) + " each" + (bHow === "left" || bHow === "all" ? " (worked out from what was said)" : "") : ", no budget heard") +
          ". Pictures: " + (pics ? asg.how + (asg.unused ? " (" + asg.unused + " not used)" : "") : "none, so the buys are listed") +
          (left.length ? ". Left out (named too late): " + left.join(", ") : "") + "."
      };
    }
  });
})();
