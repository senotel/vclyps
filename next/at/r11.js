/* ═══════════════════════════════════════════════════════════
   next/at/r11.js: Auction draft (auto template rank-auction)
   Made from the ranking format R11 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r11.py, eight real budget-auction videos).

   One wide, uncut video of two players (a host is fine). From the first frame: a yellow title at the top, "Budget: $20" over
   each player and an empty 1 to 5 list under each. The host names a thing; as the players bid out loud a small card shows
   its price counting up ($0, then every bid said). When it is sold the card goes, the winner's budget drops (red at $0) and
   the thing lands in his list with its price. In the last seconds one plain "WHO WON?" pill. Nothing else covers the footage
   but a very light shade behind the small type. Only prices actually said count; the code adds the money up, not the AI.
   Everything is the editor's own texts (plus a shade and one flat tile per thing), so all of it can be changed by hand.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const ET = window.EthAutoTemplates;
  if (!ET) return;
  const norm = ET.norm, clamp = ET.clamp, findSaid = ET._findSaid;

  // sizes are given as pixels on a 1080 x 1920 frame, then turned into the editor's text sizes
  const FW = 1080, FH = 1920, REF = 420;
  const px = (p) => (p / FH) * REF;
  const FONT = "Anton", STACK = '"Anton", "Noto Sans", system-ui, sans-serif';
  const GOLD = "#ffe628", GREEN = "#3cff46", RED = "#ff3c3c", WHITE = "#ffffff", INK = "#141418";
  // where things sit (read off the real videos: title at the top, budgets at 43 percent, card at 60, lists at 70 to 90)
  const TITLE_CY = 100, SUB_CY = 190, BUDGET_CY = 830, CARD = 300, CARD_CY = 1150;
  const ROW0 = 1360, ROW_STEP = 68, LIST_X = [70, 590], SIDE_CX = [270, 810], ASK_CY = 1745;
  const SLOTS = 5, MAX_ITEMS = 10;
  const NUMW = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");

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
    while (z > (min || 24) && textW(text, z) > maxW) z -= 2;
    return z;
  }
  async function fontReady() {
    try { await Promise.race([document.fonts.load('400 56px "Anton"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  }
  // cut to n letters, at a word when the cut would split one (2026-12-17: "WAFFLES AN")
  // (2026-12-19: and never ends on a joining word: "DESSERT AND A")
  const cutAt = (x, n) => { if (x.length <= n) return x; const c = x.slice(0, n), sp = c.lastIndexOf(" "); let r = (x[n] === " " || sp < 1 ? c : c.slice(0, sp)).trim(); for (let k = 0; k < 3; k++) r = r.replace(/\s+(and|a|an|the|of|or|to|with|for|in|on|&|-)$/i, ""); return r; };
  const clean = (s, n) => cutAt(String(s || "").replace(/\s+/g, " ").trim().toUpperCase(), n);

  // the first word between word `a` and word `b` that says the number v, as a digit or spelled out. When it is not there, a bid
  // that was misheard as its twin ("For." for four, "To." for two) still counts, but only as a one-word sentence of its own,
  // so an ordinary "for" or "to" inside a sentence is never taken for a bid
  const TWIN = { 1: ["won"], 2: ["to", "too"], 3: ["tree", "free"], 4: ["for", "fore"], 8: ["ate"] };
  const ends = (w) => /[.,!?;:]$/.test(String(w || "").trim());
  function numberAt(words, v, a, b) {
    const forms = [String(v)];
    if (v < NUMW.length) forms.push(NUMW[v]);
    for (let i = a; i < Math.min(b, words.length); i++) if (forms.indexOf(norm(words[i].w)) >= 0) return i;
    const twins = TWIN[v] || [];
    for (let i = a; i < Math.min(b, words.length); i++)
      if (twins.indexOf(norm(words[i].w)) >= 0 && ends(words[i].w) && (i === 0 || ends(words[i - 1].w))) return i;
    return -1;
  }

  // a soft dark shade at the top and behind the lists, one picture, so the small type reads on any footage
  function shade() {
    const cv = document.createElement("canvas"); cv.width = FW; cv.height = FH;
    const g = cv.getContext("2d");
    const top = g.createLinearGradient(0, 0, 0, FH * 0.16), low = g.createLinearGradient(0, FH * 0.58, 0, FH * 0.8);
    for (let i = 0; i <= 8; i++) {
      top.addColorStop(i / 8, "rgba(0,0,0," + (0.3 * (1 - i / 8)).toFixed(3) + ")");
      low.addColorStop(i / 8, "rgba(0,0,0," + (0.38 * i / 8).toFixed(3) + ")");
    }
    g.fillStyle = top; g.fillRect(0, 0, FW, FH * 0.16);
    g.fillStyle = low; g.fillRect(0, FH * 0.58, FW, FH * 0.22);
    g.fillStyle = "rgba(0,0,0,0.38)"; g.fillRect(0, FH * 0.8, FW, FH * 0.2);
    return cv;
  }
  // one calm flat square per thing, in a colour taken from its name (no pictures to fetch, nothing to promise)
  function tile(name) {
    let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
    const cv = document.createElement("canvas"); cv.width = cv.height = 600;
    const g = cv.getContext("2d");
    g.fillStyle = "hsl(" + h + ",48%,72%)";
    g.beginPath(); g.roundRect(0, 0, 600, 600, 52); g.fill();
    return cv;
  }

  const base = (...o) => Object.assign.apply(null, [{ font: FONT, weight: 400, shadow: false, strokeColor: "#000000", strokeW: 0.09, animIn: null }].concat(o));

  /* 0.128.0 formats: the same answer drawn in the look of one real budget-auction video each (FORMATS.md in
     ethlenos-dev examples/rank2/R11-auction-draft says which). formats[0] is the look this template always had. */
  const FORMATS = [
    { id: "yellow-title", name: "Yellow title", ref: "https://www.tiktok.com/@waterboyzshow/video/7662791960134044958", shade: "full",
      title: { y: TITLE_CY, px: 84, color: GOLD, sub: { y: SUB_CY, px: 40 } },
      budget: { y: BUDGET_CY, px: 50, label: "Budget:", cx: SIDE_CX },
      list: { y: ROW0, step: ROW_STEP, px: 40, x: LIST_X, nums: true },
      card: { y: CARD_CY, size: CARD, tile: true },
      ask: { text: "WHO WON?", px: 64, y: ASK_CY, box: true } },
    { id: "green-title", name: "Green title", ref: "https://www.tiktok.com/@waterboyzshow/video/7708939010688765197", shade: "full",
      title: { y: 70, px: 96, color: GREEN, sub: { y: 140, px: 38 } },
      budget: { y: 310, px: 46, label: "Budget:", cx: SIDE_CX },
      list: { y: 1290, step: 62, px: 38, x: LIST_X, nums: false },
      card: { y: 760, size: 200, tile: true, price: "above", ppx: 56, ndy: 135, npx: 44 },
      ask: { text: "WHO WON?", px: 60, y: 1680, box: true } },   // 2026-12-17: was 1540, on list row 5 (1538)
    { id: "small-card", name: "Small card", ref: "https://www.tiktok.com/@waterboyzshow/video/7713304920878763294", shade: "full",
      title: { y: 105, px: 64, color: GOLD },
      budget: { y: 335, px: 40, label: "Budget:", cx: SIDE_CX },
      list: { y: 1260, step: 62, px: 38, x: LIST_X, nums: false },
      card: { y: 480, size: 140, tile: true, ppx: 44, ndy: 100, npx: 38 },
      ask: null },
    { id: "budgets-high", name: "Budgets up top", ref: "https://www.tiktok.com/@tmw_hq/video/7682147505039002893", shade: "full",
      title: { y: 62, px: 66, color: GOLD, sub: { y: 112, px: 34 } },
      budget: { y: 200, px: 44, label: "Budget", cx: SIDE_CX },
      list: { y: 1200, step: 64, px: 38, x: LIST_X, nums: false },
      card: { y: 840, size: 170, tile: true, price: "above", ppx: 60, ndy: 120, npx: 44 },
      ask: null },
    { id: "card-by-face", name: "Card by the face", ref: "https://www.tiktok.com/@tmw_hq/video/7713038535783189774", shade: "full",
      title: { y: 70, px: 66, color: GOLD, sub: { y: 116, px: 34 } },
      budget: { y: 262, px: 40, label: "Budget:", cx: SIDE_CX },
      list: { y: 1250, step: 62, px: 38, x: LIST_X, nums: false },
      card: { y: 560, size: 150, tile: true, price: "above", ppx: 56, ndy: 108, npx: 38 },
      ask: null },
    { id: "two-colours", name: "Two colours", ref: "https://www.tiktok.com/@breadbasketofficial/video/7653563181331123470", shade: "full",
      sides: ["#7fa6ff", "#ffd23c"],
      title: { y: 115, px: 64, color: WHITE, sub: { y: 165, px: 38 } },
      budget: { y: 300, px: 40, label: "Budget:", cx: [230, 850] },
      list: { y: 900, step: 58, px: 40, x: [60, 580], nums: true },
      card: { y: 1340, size: 170, tile: true, price: "side", ppx: 66, ndy: 120, npx: 40 },
      ask: null },
    { id: "tiny-card", name: "Tiny card", ref: "https://www.tiktok.com/@waterboyzshow/video/7661335118077807902", shade: "full",
      title: { y: 80, px: 76, color: GOLD, sub: { y: 128, px: 44 } },
      budget: { y: 450, px: 46, label: "Budget:", cx: SIDE_CX },
      list: { y: 1270, step: 62, px: 38, x: LIST_X, nums: true },
      card: { y: 260, size: 100, tile: true, price: "below", ppx: 48, ndy: -70, npx: 30 },
      ask: null },
    { id: "big-budgets", name: "Big budgets", ref: "https://www.tiktok.com/@mcgente/video/7372602812296908078", shade: "full",
      title: null,
      budget: { y: 110, px: 72, label: "Budget:", cx: SIDE_CX, color: WHITE },
      list: { y: 1300, step: 64, px: 38, x: LIST_X, nums: true },
      card: { y: 1020, size: 260, tile: true },
      ask: { text: "WHO WON?", px: 56, y: 1700, box: true } },   // 2026-12-17: was 1560, on list row 5 (1556)
    { id: "quiet-plain", name: "Plain and quiet", ref: "made", shade: false,
      title: { y: 150, px: 64, color: WHITE, secs: 3 },
      budget: { y: 260, px: 44, label: "", cx: SIDE_CX, color: WHITE },
      list: { y: 1320, step: 60, px: 36, x: LIST_X, nums: false },
      card: { y: 1040, size: 0, tile: false, ppx: 56, npx: 64, pdy: -84 },
      ask: null },
    { id: "captions-only", name: "Captions and lists", ref: "made", shade: "full", cap: "classic", capY: 0.56,
      title: null,
      budget: { y: 120, px: 44, label: "Budget:", cx: SIDE_CX },
      list: { y: 1300, step: 62, px: 36, x: LIST_X, nums: false },
      card: { y: 330, size: 0, tile: false, ppx: 50, npx: 52, pdy: -72 },
      ask: null }
  ];

  ET.add({
    id: "rank-auction", formats: FORMATS, name: "Auction draft (highest bid takes it)", lane: "rank",
    about: "Two players bid out loud on things the host names. A card counts each price up, the winner's budget drops and the thing lands in their list of five. One wide shot, nothing hides the people.",
    steps: ["You film one wide shot of two players bidding; a host names each thing", "Ethlenos listens for each thing and each bid said", "The budgets, lists and price cards run as it is said. You can change any of it after"],
    needs: [
      { id: "one", say: "One video, one wide shot of two players (a host is fine), no cuts", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "30 seconds to 4 minutes", check: (m) => m.length === 1 && m[0].duration >= 30 && m[0].duration <= 240, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Name each thing out loud (“Your next drink is coffee”). The two players take turns bidding with plain numbers (“I'll go three”, “four”). The player who bids first in the video is shown on the left. Up to 5 things each, $20 each", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 5,
    preview: "next/at/r11.mp4", poster: "next/at/r11.jpg",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Auction draft\". One wide video of two players, sometimes with a host. Each player has a budget (usually $20) and a list of 5 slots. The host (or one of the players) names a thing; the two players then bid against each other out loud with plain numbers (\"I'll go three\", \"four\", \"five\"); the last bid wins and its number is the price. A card shows the price counting up with each bid said; when it is sold the price comes off the winner's budget and the thing lands in his list. The money is added up by the code, not by you.\n" +
        "RULES: things in the order they are named, at most " + MAX_ITEMS + ", each with a short name in capitals (max 10 letters). Only bids that were actually said: copy each number the way it is said, in order, never invent or round a bid. Bids go up; the last one is the price. \"by\" is the player who said that bid: 0 for the player who bids FIRST in the whole video (shown on the left), 1 for the other one. Players take turns, so use who answers whom and any names or \"you\" / \"me\" to keep each person on the same side all video. If a thing gets no bid at all, leave it out. The budget is the number the players start with (max 20; 20 if it is not said).\n" +
        "JSON to return:\n{\n \"title\": \"the game's name in capitals, max 16 letters, e.g. DRINK DRAFT!\",\n \"sub\": \"a short second line in brackets, max 24 letters, e.g. (Highest Bid Takes It!), or empty\",\n \"budget\": 20,\n" +
        " \"items\": [{\"name\": \"CAPITALS, max 10 letters\", \"say\": \"the transcript word(s) where the thing is named, copied as written (even misheard)\", \"bids\": [{\"v\": the number as a digit, \"by\": 0 or 1}], \"sold\": \"optional: the transcript word(s) said right after the last bid, like take it, or empty\"}]\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      if (!A || !Array.isArray(A.items) || !A.items.length) throw new Error("No bidding was heard. Name each thing out loud and let the two players bid with plain numbers, then try again.");
      const len = ed.length;
      // the budget: the said one, else the template's own $20 (2026-12-17: an unsaid budget is no longer taken from the AI)
      let B = clamp(Math.round(+A.budget) || 20, 5, 20);
      if (B !== 20 && numberAt(words, B, 0, words.length) < 0) B = 20;

      // 1) where each thing is named: in the order said, each after the one before
      let from = 0;
      const named = [];
      const BAG = ET.saidBag(words);
      A.items.slice(0, MAX_ITEMS).forEach((it) => {
        const name = clean(it && it.name, 14);   // 2026-12-17: 14 (fit() sizes it); at 10 "ORANGE JUICE" read "ORANGE"
        if (!name || !it || !Array.isArray(it.bids) || !it.bids.length) return;
        let si = findSaid(words, it.say || name, from);
        if (si < 0) si = findSaid(words, name, from);
        if (si < 0) return;
        // 2026-12-19: a name the AI worded shows only when all of it was said; else the words said where it is named
        let shown = ET.keepSaid(name, words, null, BAG);
        if (!shown && it.say && findSaid(words, it.say, si) === si) shown = clean(words.slice(si, si + Math.max(1, norm(it.say).split(" ").length)).map((w) => String(w.w)).join(" ").replace(/[.,!?;:]+(?=\s|$)/g, ""), 14);
        if (!shown) return;
        named.push({ it: it, name: shown, si: si });
        from = si + 1;
      });
      if (named.length < 2) throw new Error("Fewer than 2 things could be matched to your words. Name each thing out loud (“Your next drink is coffee”) before its bids, then try again.");

      // 2) its bids, found in order after its name and before the next thing is named; the last bid is the price
      const items = [], left = [];
      let spent = [0, 0], rows = [0, 0], last = 1;
      named.forEach((n, k) => {
        const nextS = k + 1 < named.length ? named[k + 1].si : words.length;
        let a = n.si + 1;
        const bids = [];
        n.it.bids.forEach((bd) => {
          const v = Math.round(+(bd && bd.v));
          if (!(v >= 1 && v <= 20)) return;
          const j = numberAt(words, v, a, nextS);
          if (j < 0) { n.lostLast = true; return; }
          n.lostLast = false;
          const by = bd.by === 0 || bd.by === 1 ? bd.by : bids.length ? 1 - bids[bids.length - 1].by : 0;
          bids.push({ v: v, by: by, t: words[j].s, e: words[j].e, j: j }); a = j + 1;
        });
        // a price that was not clearly heard is never guessed: that thing is left out
        if (!bids.length || n.lostLast) { left.push(n.name); return; }
        const win = bids[bids.length - 1].by, price = bids[bids.length - 1].v;
        let end = words[bids[bids.length - 1].j].e;
        if (n.it.sold) { const m = findSaid(words, n.it.sold, bids[bids.length - 1].j + 1); if (m >= 0 && m < nextS) end = words[Math.min(m + norm(n.it.sold).split(" ").length - 1, nextS - 1)].e; }
        const t0 = clamp(words[n.si].s, 0, len - 0.6);
        const nextT = k + 1 < named.length ? words[named[k + 1].si].s : len;
        const tsold = clamp(end + 0.15, t0 + 0.4, Math.max(t0 + 0.4, nextT - 0.05));
        if (tsold >= len - 0.1) { left.push(n.name); return; }
        spent[win] += price;
        if (spent[win] > B) throw new Error((win ? "The right" : "The left") + " player would spend $" + spent[win] + " of $" + B + " by " + n.name + ". Each player has $" + B + ", so a bid above what is left can't be the last one. Check the bids said and try again.");
        if (rows[win] >= SLOTS) throw new Error((win ? "The right" : "The left") + " player would win more than " + SLOTS + " things (" + n.name + "). Each list has " + SLOTS + " places.");
        items.push({ name: n.name, t0: t0, bids: bids, tsold: tsold, win: win, price: price, row: rows[win], k: k, nextT: nextT });
        rows[win]++;
      });
      if (items.length < 2) throw new Error("Fewer than 2 things had a bid you can hear. Say each bid as a plain number (“I'll go three”) and try again.");
      await fontReady();

      // (re-audit 2026-12-14: every look now fills the frame; at scale 1 the shade showed as a dark box over the middle of the frame)
      const texts = [], overlays = F.shade ? [{ canvas: shade(), start: 0, dur: len, x: 0.5, y: 0.5, scale: F.shade === "full" ? FH / FW : 1, name: "light shade" }] : [];
      const tx = (cx, w) => (cx) / FW;
      const sideCol = (s, c) => F.sides ? F.sides[s] : c;

      // 3) the title and the two budgets, there from frame 1
      const TI = F.title;
      if (TI) {
        const tdur = TI.secs ? Math.min(TI.secs, len) : len;
        const title = ET.keepSaid(clean(A.title, 16), words, null, BAG) || "AUCTION DRAFT";   // 2026-12-19: only a said title; else the fixed heading
        const tz = fit(title, TI.px, FW - 140, 40);
        texts.push(base({ text: title, start: 0, dur: tdur, size: px(tz), color: TI.color, x: 0.5, y: TI.y / FH, strokeW: TI.stroke == null ? 0.1 : TI.stroke, animIn: "pop", animInLen: 0.3 },
          TI.box ? { strokeW: 0, boxOn: true, boxColor: TI.box.color, boxOpacity: 1, boxRadius: 0.3, color: TI.box.ink } : {}, TI.font ? { font: TI.font, weight: TI.weight || 800 } : {}, TI.secs ? { animOut: "fade", animOutLen: 0.2 } : {}));
        // the second line only when its words were said (2026-12-17: the AI wrote "(Highest Bid Takes It!)" from the prompt's
        // example even when nobody said it)
        const said = new Set(words.map((w) => norm(w.w)));
        const subRaw = cutAt(String(A.sub || "").replace(/\s+/g, " ").trim(), 24);
        const sub = norm(subRaw).split(" ").filter((x) => x.length > 2).every((x) => said.has(x)) ? ET.keepSaid(subRaw, words, null, BAG) : "";
        if (sub && TI.sub) texts.push(base({ text: sub, start: 0, dur: tdur, size: px(fit(sub, TI.sub.px, FW - 200, 24)), color: TI.sub.color || WHITE, x: 0.5, y: TI.sub.y / FH, strokeW: 0.08 },
          TI.font ? { font: TI.font, weight: TI.weight || 800 } : {}));
      }

      const BU = F.budget;
      const BZ = BU.px, labW = BU.label ? textW(BU.label, BZ) : 0, gap = BU.label ? 14 : 0, numMax = textW("$" + B, BZ);
      [0, 1].forEach((s) => {
        const L = BU.cx[s] - (labW + gap + numMax) / 2, y = BU.y / FH;
        if (BU.label) texts.push(base({ text: BU.label, start: 0, dur: len, size: px(BZ), color: sideCol(s, WHITE), x: tx(L + labW / 2), y: y, strokeW: 0.08 }));
        // the number: one text per amount, from when it is true until the next sale
        const mine = items.filter((it) => it.win === s);
        let left$ = B, t = 0;
        const put = (amt, a, b, pop) => {
          if (b - a < 0.05) return;
          const w = textW("$" + amt, BZ);
          texts.push(base({ text: "$" + amt, start: a, dur: b - a, size: px(BZ), color: amt === 0 && a > 0 ? RED : sideCol(s, BU.color || GREEN), x: tx(L + labW + gap + w / 2), y: y, strokeW: 0.08,
            animIn: pop ? "pop" : null, animInLen: 0.25 }));
        };
        mine.forEach((it) => { put(left$, t, it.tsold, t > 0); t = it.tsold; left$ -= it.price; });
        put(left$, t, len, t > 0);
      });

      // 4) the lists: the places are always there; each thing lands beside its place when it is sold
      const LI = F.list;
      [0, 1].forEach((s) => {
        if (LI.nums) for (let r = 0; r < SLOTS; r++) {
          const y = (LI.y + r * LI.step) / FH, num = (r + 1) + ".", nw = textW(num, LI.px);
          texts.push(base({ text: num, start: 0, dur: len, size: px(LI.px), color: sideCol(s, WHITE), x: tx(LI.x[s] + nw / 2), y: y, strokeW: 0.08 }));
        }
        items.filter((it) => it.win === s).forEach((it) => {
          const label = it.name + " ($" + it.price + ")", z = fit(label, LI.px, LI.w || 440, 26), w = textW(label, z), nw = LI.nums ? textW((it.row + 1) + ".", LI.px) + 16 : 0;
          texts.push(base({ text: label, start: it.tsold, dur: Math.max(0.5, len - it.tsold), size: px(z), color: sideCol(s, WHITE), strokeW: 0.08,
            x: tx(LI.x[s] + nw + w / 2), y: (LI.y + it.row * LI.step) / FH, animIn: "fade", animInLen: 0.22 }));
        });
      });

      // 5) the card for each thing: a flat square, its name over it, the price counting up with each bid said
      const CA = F.card;
      items.forEach((it) => {
        const end = Math.min(it.tsold + 0.25, it.nextT - 0.02, len), dur = end - it.t0;
        if (dur < 0.3) return;
        const cx = CA.x == null ? FW / 2 : CA.x, sz = CA.size;
        if (CA.tile) overlays.push({ canvas: tile(it.name), start: it.t0, dur: dur, x: cx / FW, y: CA.y / FH, scale: sz / FW, name: it.name + " card" });
        const nz = fit(it.name, CA.npx || 60, CA.tile ? sz - 30 : FW - 200, 30);
        texts.push(base({ text: it.name, start: it.t0, dur: dur, size: px(nz), color: WHITE, x: cx / FW, y: (CA.y + (CA.ndy || 0)) / FH, strokeW: 0.1, animIn: "fade", animInLen: 0.15 },
          CA.nbox ? { strokeW: 0, color: CA.nbox.ink, boxOn: true, boxColor: CA.nbox.color, boxOpacity: 1, boxRadius: 0.3 } : {}));
        const cut = [it.t0].concat(it.bids.map((b) => b.t)).concat([end]);
        for (let i = 0; i < cut.length - 1; i++) {
          const a = cut[i], b = cut[i + 1], amt = i === 0 ? 0 : it.bids[i - 1].v;
          if (b - a < 0.05) continue;
          const pz = CA.ppx || 70, w = textW("$" + amt, pz);
          // where the price sits: over the card's top-left corner (today), centred above or under it, or beside it in the bidder's colour
          const by = i === 0 ? -1 : it.bids[i - 1].by;
          const at = CA.pdy ? { x: cx, y: CA.y + CA.pdy } : CA.price === "above" ? { x: cx, y: CA.y - sz / 2 - 44 } : CA.price === "below" ? { x: cx, y: CA.y + sz / 2 + 44 }
            : CA.price === "side" ? { x: by === 1 ? cx + sz / 2 + 30 + w / 2 : cx - sz / 2 - 30 - w / 2, y: CA.y }
            : { x: cx - sz / 2 + 4 + w / 2, y: CA.y - sz / 2 - 36 };
          texts.push(base({ text: "$" + amt, start: a, dur: b - a, size: px(pz), color: CA.price === "side" && by >= 0 ? sideCol(by, WHITE) : WHITE, x: tx(at.x), y: at.y / FH, strokeW: 0.09,
            animIn: i === 0 ? "fade" : "pop", animInLen: 0.2 }));
        }
      });

      // 6) the closing question, one plain pill in the last seconds
      const tf = Math.max.apply(null, items.map((it) => it.tsold));
      const ta = Math.min(tf + 0.5, len - 1.2);
      const AS = F.ask;
      if (AS && len - ta >= 0.8 && ta > tf) texts.push(base({ text: AS.text, start: ta, dur: len - ta, size: px(AS.px || 64), color: AS.box ? INK : WHITE, x: 0.5, y: AS.y / FH, strokeW: AS.box ? 0 : 0.09,
        animIn: "pop", animInLen: 0.3 }, AS.box ? { boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.6 } : {}));

      // 7) sounds, sparse: a soft pop as a thing is named, a cash sound as it is sold
      const sfx = [], has = (n) => ed.hasSound(n), cash = has("kaching") ? "kaching" : "coin";
      items.forEach((it) => {
        if (has("pop")) sfx.push({ name: "pop", start: it.t0, gain: 0.3, why: it.name + " is named" });
        if (has(cash)) sfx.push({ name: cash, start: it.tsold, gain: 0.35, why: it.name + " is sold for $" + it.price });
      });

      const tot = [0, 1].map((s) => items.filter((it) => it.win === s).reduce((m, it) => m + it.price, 0));
      return {
        clip: {},
        texts: texts,
        overlays: overlays,
        sfx: sfx,
        captions: F.cap || (o && o.capStyle) ? { style: (o && o.capStyle) || F.cap, y: F.capY } : undefined,
        summary: items.length + " things sold: left spent $" + tot[0] + ", right spent $" + tot[1] + " of $" + B + (left.length ? ". Left out (no bid heard): " + left.join(", ") : "")
      };
    }
  });
})();
