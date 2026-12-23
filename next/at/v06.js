/* ═══════════════════════════════════════════════════════════
   next/at/v06.js: What $X gets you (auto template review-what-x-gets)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "4. What $X gets you (offer reveal)"). Folder: examples/wave3/V06-what-x-gets-you. Goal: convert (bookings,
   visits, enquiries: the viewer sees exactly what their money buys here).

   One talking walk-through: the creator says the amount and the place first ("here's what $95 a night gets you at
   our guesthouse"), then each thing with its price as they show it, and ends on the best bit (the view, the full
   table). The hook is the amount and the place, from frame 0; each next thing and its price keeps people watching;
   the best bit is the payoff.
   Calm by design, as the real ones are: the video fills the frame and only these may be added, per look:
     - the opening sentence as said (or the creator's typed title), as a title for the first seconds, or its amount
       big with the place under it
     - each price as it is said, as a chip, a pill or a line in a small list (never added up: a total shows only if the
       creator says one, in their own closing sentence)
     - captions (kept off while a title or a price on screen says the same words)
     - pauses tightened, the best bit first or slowed at the end, a slow push-in on the best bit
   Owner rule (0.136.0 / 0.153.0): every word and number on screen is copied from the transcript (or typed by the
   creator), then checked once more with ET.keepSaid; a price the AI gives is only used to find the creator's own
   words, never shown itself. Everything is plain editor texts and clips with zoom keyframes, so all of it can be
   changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const clamp = T.clamp, norm = T.norm, findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter";
  const WHITE = "#ffffff", INK = "#16161a", GOLD = "#ffd84d";
  const PAD = 64, MAX_ITEMS = 8, TITLE_WORDS = 14, END_WORDS = 12, NAME_LEN = 20, MAX_TITLE = 60, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Start with the amount and the place (\"here's what $100 gets you in town\"), say each thing with its price as you show it, and end on the best bit. Then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NOT_FOUND = "No prices were heard. Say the amount at the start and each price as you show the thing it buys (\"breakfast is $12\"), then try again.";

  let ctx = null;
  function widthOf(t, px, weight, font) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
    return ctx.measureText(String(t)).width;
  }
  // a line into at most `most` lines no wider than maxW: the fewest lines, balanced, at the biggest size from px down to
  // min; null when it can't fit (the caller then shows nothing rather than a line cut off)
  function wrap(t, px, maxW, min, weight, most, font) {
    const ws = String(t).split(" ").filter(Boolean), M = Math.min(most || 2, ws.length);
    if (!ws.length) return null;
    const wd = (s, z) => widthOf(s, z, weight, font);
    const split = (n, z) => {
      if (n === 1) return { m: wd(ws.join(" "), z), lines: [ws.join(" ")] };
      let best = null;
      const go = (from, left, acc) => {
        if (left === 1) {
          const lines = acc.concat([ws.slice(from).join(" ")]), m = Math.max.apply(null, lines.map((x) => wd(x, z)));
          if (!best || m < best.m) best = { m: m, lines: lines };
          return;
        }
        for (let k = from + 1; ws.length - k >= left - 1; k++) go(k, left - 1, acc.concat([ws.slice(from, k).join(" ")]));
      };
      go(0, n, []);
      return best;
    };
    for (let z = px; z >= min; z -= 2) for (let n = 1; n <= M; n++) { const b = split(n, z); if (b && b.m <= maxW) return { lines: b.lines, px: z }; }
    return null;
  }
  function text(o) {
    return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: false,
      x: 0.5, y: 0.5, lineH: 1.15, animIn: "fade", animInLen: 0.2 }, o);
  }

  /* Can these words carry the template? The shared check (next/at/_speech.js) when the app has it, else the same sums
     here. A walk-through is talked slowly between rooms, so 1.0 words a second is enough when the words don't repeat. */
  const FILLERS = new Set("ooh oh ohh ooo ah yeah yea baby la na hey woah whoa ayy mmm uh".split(" "));
  function lyricsScore(words) {
    if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words);
    const ws = words.map((w) => String(w.w).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9']/g, "")).filter(Boolean), n = ws.length;
    if (n < 6) return 0;
    const mark = new Array(n).fill(0);
    for (let k = 0; k < n; k++) for (let L = 1; L <= 5; L++) {
      if (k + 2 * L > n || (L === 1 && ws[k].length <= 1)) continue;
      let same = true; for (let j = 0; j < L; j++) if (ws[k + j] !== ws[k + L + j]) { same = false; break; }
      if (same) for (let j = k; j < k + 2 * L; j++) mark[j] = 1;
    }
    const cnt = {}, grams = [];
    for (let k = 0; k + 3 < n; k++) { const g = ws.slice(k, k + 4).join(" "); grams.push(g); cnt[g] = (cnt[g] || 0) + 1; }
    let rep = 0; Object.keys(cnt).forEach((g) => { if (cnt[g] > 1) rep += cnt[g]; });
    return mark.reduce((a, b) => a + b, 0) / n + rep / Math.max(1, grams.length) + (2 * ws.filter((w) => FILLERS.has(w)).length) / n;
  }
  function speechProblem(words, len) {
    const n = words.filter((w) => norm(w.w)).length, wps = n / Math.max(1, len || 1), ly = lyricsScore(words);
    if (n < 6 || wps < MIN_WPS) return SAY_IT;
    if (ly >= 0.5 || (wps < 1.2 && ly >= 0.2)) return MUSIC;
    return "";
  }

  // the index of the last word of a phrase said from word i (one transcript word may hold two of the phrase's)
  function endOf(words, i, phrase) {
    const want = norm(phrase);
    let s = "";
    for (let k = i; k < Math.min(words.length, i + 40); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
    return Math.min(words.length - 1, i);
  }
  const wEnd = (w) => (w.e != null && w.e > w.s ? w.e : w.s + 0.3);
  /* the words i..j exactly as heard. The speech model splits a number ("$638 ,000", "$8 .99"): a piece that starts
     with "," or "." and a digit joins the word before, so the screen shows "$638,000" (the characters it heard). */
  function joined(words, i, j) {
    let s = "";
    for (let k = i; k <= j; k++) {
      const w = String(words[k].w).trim();
      if (!w) continue;
      s += s && /^[,.]\d/.test(w) && /\d$/.test(s) ? w : (s ? " " : "") + w;
    }
    return s.replace(/\s+/g, " ");
  }
  // as heard, outer punctuation off, the first letter up
  function heard(words, i, j) {
    const s = joined(words, i, j).replace(/^[\s,.!?;:…-]+|[\s,;:…-]+$/g, "");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const count = (s) => norm(s).split(" ").filter(Boolean).length;
  // a said line too long for the screen: its first clause (to a stop, or a comma not inside a number) when that is 3 to
  // `max` words, else nothing
  function firstClause(words, i, j, max) {
    if (j - i + 1 <= max) return j;
    for (let k = Math.min(j, i + max - 1); k >= i + 2; k--) {
      const w = String(words[k].w).trim(), nx = words[k + 1] ? String(words[k + 1].w).trim() : "";
      if (/[.!?;:]$/.test(w) && !/^\d/.test(nx)) return k;
      if (/,$/.test(w) && !/^\d/.test(nx)) return k;
    }
    return -1;
  }

  /* Prices: only ever the creator's own words. A price is a run of 1 to 5 words that holds a number (digits or a
     number word) and a currency: a sign ($ £ € ¥ ₹) or a money word said with it (dollars, bucks, pounds, k, grand…).
     "1700 square feet" or "two windows" are not prices. */
  const CUR = /[$£€¥₹]/;
  const NUMW = new Set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million".split(" "));
  const MONEYW = new Set("dollars dollar bucks buck pounds pound quid euros euro grand cents cent pence rupees rupee yen".split(" "));
  const tok = (w) => String(w.w).trim();
  const isNumTok = (s) => /\d/.test(s) || NUMW.has(norm(s));
  const isMoneyW = (s) => MONEYW.has(norm(s)) || /^[$£€¥₹]?\d[\d,.]*k$/i.test(String(s).replace(/[^0-9a-z$£€¥₹,.]/gi, ""));
  // the price said at or after word i, before word lim: {i, j} or null
  function priceAt(words, i, lim) {
    for (let k = Math.max(0, i); k < Math.min(lim, words.length); k++) {
      if (!isNumTok(tok(words[k]))) continue;
      // grow while the next word goes on the number: ",000", ".99", "thousand", "and fifty", a money word
      let j = k;
      while (j + 1 < words.length && j - k < 4 && !/[.!?;:]$/.test(tok(words[j]).replace(/\.\d+$/, ""))) {
        const nx = tok(words[j + 1]), nn = norm(nx);
        if (/^[,.]\d/.test(nx) || /^\d[\d,.]*$/.test(nx.replace(/[.,!?;:]+$/, "")) || NUMW.has(nn) ||
            (nn === "and" && j + 2 < words.length && NUMW.has(norm(tok(words[j + 2]))))) j++;
        else if (isMoneyW(nx)) { j++; break; }
        else break;
      }
      let money = false;
      for (let q = k; q <= j; q++) if (CUR.test(tok(words[q])) || isMoneyW(tok(words[q]))) money = true;
      if (money) { while (j > k && norm(tok(words[j])) === "and") j--; return { i: k, j: j }; }
      k = j;
    }
    return null;
  }
  // a price as shown: the heard words, joined, outer punctuation off (a leading $ stays)
  function priceText(words, p) {
    return joined(words, p.i, p.j).replace(/^[\s,.!?;:…-]+|[\s,!?;:…-]+$/g, "").replace(/\.$/, "");
  }
  const digits = (s) => String(s || "").replace(/[^0-9]/g, "");
  // a typed title's amount: the first price-like run in it ("$95", "£20", "570k", "100 dollars")
  function typedAmount(s) {
    const m = String(s).match(/[$£€¥₹]\s?\d[\d,.]*\s?(k|m|bn)?\b|\b\d[\d,.]*\s?(k|dollars|bucks|pounds|euros|quid|grand)\b/i);
    return m ? m[0].trim().replace(/[.,]$/, "") : "";
  }

  // a name is fine when every word of it is said in that item's words (its own words or the 8 after them)
  function nameOk(name, words, i, j) {
    const near = new Set(words.slice(i, Math.min(words.length, j + 9)).map((w) => norm(w.w).replace(/s$/, "")));
    const ws = norm(name).split(" ").filter(Boolean).map((w) => w.replace(/s$/, ""));
    return ws.length > 0 && ws.length <= 3 && ws.every((w) => near.has(w) && !/\d/.test(w));
  }
  function nameHeard(name, words, i, j) {
    const want = norm(name).split(" ").filter(Boolean);
    for (let k = i; k <= Math.min(words.length - 1, j + 8); k++) {
      let ok = true;
      for (let m = 0; m < want.length; m++) if (!words[k + m] || norm(words[k + m].w).replace(/s$/, "") !== want[m].replace(/s$/, "")) { ok = false; break; }
      if (ok) {
        const s = joined(words, k, k + want.length - 1).replace(/^[\s,.!?;:…-]+|[\s,.!?;:…-]+$/g, "");
        return { text: s.charAt(0).toUpperCase() + s.slice(1), s: words[k].s, e: wEnd(words[k + want.length - 1]) };
      }
    }
    return null;
  }

  /* Looks: the same answer drawn the way one real "what $X gets you" video draws it (ethlenos-dev, NO UPLOAD/
     autotemplate, examples/wave3/V06-what-x-gets-you/FORMATS.md). formats[0] is the first look. What build() reads:
       title  "lines" (the opening sentence in plain white lines, centre-upper) | "top" (smaller, at the top) | "big"
              (the amount huge with the place small under it) | "bold" (bold capitals, mid-frame) | "chip" (the amount
              alone on a white chip) | "none";  titleY its middle (px); titleOnLead: over the best-first opener too
       price  "chip" (a white chip as each price is said) | "pill" (the thing and its price, a dark pill low-left) |
              "list" (a small list top-left that grows, one line a price, never added up) | "none"
       zoom   "best" (a slow push-in on the best bit) | "none"
       order  "best": 1.8 s of the best bit first (muted), under the title;  slow: the best bit again at the end, slowed
       quick  only the opening line and each price line (15 s at most);  cut  tighten pauses;  end "trim"
       closing  the creator's last line ("would you live here?"), big, from when it is said
       cap, capY  captions (the creator's own pick wins), "" = none */
  const FORMATS = [
    { id: "two-line", name: "Two-line title", ref: "https://www.tiktok.com/@reythelender/video/7385969399540223275",
      title: "lines", titleY: 780, price: "none", zoom: "best", end: "trim", cap: "" },
    { id: "big-number", name: "Big number", ref: "https://www.tiktok.com/@tylerhassman/video/7525652568903585030",
      title: "big", titleY: 200, price: "none", closing: true, cut: true, cap: "one-word", capY: 0.5 },
    { id: "no-text", name: "No text", ref: "https://www.tiktok.com/@realtimsmith/video/7388171917062065414",
      title: "none", price: "none", cut: true, end: "trim", cap: "" },
    { id: "price-chips", name: "Price chips", ref: "https://www.tiktok.com/@countingcountries/video/7241690697798094122",
      title: "bold", titleY: 880, price: "chip", cap: "one-word", capY: 0.5 },
    { id: "best-first", name: "Best bit first", ref: "https://www.tiktok.com/@insta.noodls/video/7341189683939937541",
      title: "top", titleY: 300, titleOnLead: true, price: "none", order: "best", cap: "" },
    { id: "price-list", name: "Price list", ref: "made",
      title: "top", titleY: 300, price: "list", cut: true, cap: "minimal", capY: 0.72 },
    { id: "small-captions", name: "Small captions", ref: "https://www.tiktok.com/@new9_crystal/video/7496505389798772014",
      title: "top", titleY: 300, price: "none", zoom: "best", cap: "minimal", capY: 0.72 },
    { id: "price-pills", name: "Price by the thing", ref: "https://www.tiktok.com/@insta.noodls/video/7341189683939937541",
      title: "top", titleY: 300, price: "pill", cut: true, cap: "" },
    { id: "best-slowed", name: "Best bit slowed", ref: "https://www.tiktok.com/@reythelender/video/7385969399540223275",
      title: "lines", titleY: 780, price: "none", slow: true, cap: "classic", capY: 0.7 },
    { id: "quick-15", name: "Quick 15", ref: "https://www.tiktok.com/@realtimsmith/video/7388171917062065414",
      title: "none", price: "none", quick: true, cap: "punch", capY: 0.62 },
    { id: "amount-chip", name: "Amount chip", ref: "made",
      title: "chip", titleY: 260, price: "none", cut: true, cap: "karaoke", capY: 0.55 }
  ];
  // what a look leaves out when it doesn't name it
  const QUIET = { title: "none", titleY: 300, titleOnLead: false, price: "none", zoom: "none", order: "", slow: false, quick: false, cut: false, end: "", closing: false, cap: "", capY: 0.7 };

  T.add({
    id: "review-what-x-gets", name: "What $X gets you", lane: "review", look: "talk",
    about: "Walk through what one amount buys at your place, saying each price as you show it. It opens on the amount and the place, shows each price as you say it, and ends on the best bit.",
    steps: ["Film a walk-through and talk: the amount and the place first, then each thing with its price, the best bit last", "Ethlenos finds your opening line, each price and the best bit in what you said", "Every price on screen is one you said. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you walking through it and talking (one take is best)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 10 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Start with the amount and the place (\"here's what $95 a night gets you at our guesthouse\"). Say each price as you show the thing it buys, and save the best bit for last. Only prices you say go on screen", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    labels: { say: "Your title, if you want to type it", what: "title", placeholder: "What $95 a night gets you at our guesthouse", min: 0, max: 1, maxLen: MAX_TITLE, open: true,
      note: "Optional. Shown at the start instead of the sentence you say. The prices on screen are only ever the ones you say, and they are never added up for you." },
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/v06.mp4?v=w3",
    poster: "next/at/v06.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"What $X gets you\". A business owner walks through what one amount buys at their place (a room, a meal, a visit): they say the amount and the place first, then each thing with its price as they show it, and end on the best bit.\n" +
        "RULES: only what is actually said. Every \"say\" is the transcript words copied exactly as written (even misheard), in spoken order, never reworded. " +
        "\"title\" is the opening sentence that says the amount (and the place), e.g. \"Here's what $95 a night gets you at our guesthouse\"; if they stumble and start again, the sentence they start again with; empty if they never say one. " +
        "\"items\" are up to " + MAX_ITEMS + " things shown with a price said for them, in spoken order: \"say\" is the words where that thing starts (e.g. \"breakfast on the terrace\"), \"price\" is that thing's price copied exactly as the transcript writes it, even split (e.g. \"$12\", \"$8 .99\", \"five pounds\"), and \"name\" is 1 to 3 of the words said there that name the thing, max 20 letters (e.g. \"Breakfast\"), never a word not said there. Skip a thing with no price said. " +
        "Never add prices up, never work out a total or a saving, never invent a price, a number or a claim. " +
        "\"best\" is the words said as the best bit is shown (e.g. \"and the best part\", \"the view\"); empty if none. " +
        "\"end\" is the closing sentence as said (e.g. \"would you stay here?\", \"totally worth it\"); empty if none. " +
        "If the transcript is song lyrics or not someone talking through what an amount buys, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"title\": {\"say\": \"\"},\n \"items\": [{\"say\": \"\", \"name\": \"\", \"price\": \"\"}],\n \"best\": {\"say\": \"\"},\n \"end\": {\"say\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      o = o || {};
      const F = Object.assign({}, QUIET, o.format && typeof o.format === "object" ? o.format : FORMATS[0]);
      const len = +ed.length || 0;
      words = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s)).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) ? +w.e : +w.s + 0.3 }))
        .filter((w) => w.s >= 0 && w.s < Math.max(len, 0.1)).sort((a, b) => a.s - b.s);
      if (len < 5) throw new Error("This video is too short. Film at least 10 seconds of you walking through it and saying the prices, then try again.");
      const sp = speechProblem(words, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || Array.isArray(A) || A.notTalk) throw new Error(SAY_IT);
      const str = (x) => (x && typeof x === "object" ? String(x.say == null ? "" : x.say) : typeof x === "string" ? x : "").replace(/\s+/g, " ").trim();
      const firstAt = (t) => { let i = 0; while (i < words.length && words[i].s < t) i++; return i; };
      const t0 = words[0].s;
      const typedTitle = Array.isArray(o.labels) && o.labels.length ? String(o.labels[0] == null ? "" : o.labels[0]).replace(/\s+/g, " ").trim().slice(0, MAX_TITLE).replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "") : "";

      /* 0.153.0 the last check on every word that goes on screen (ET.keepSaid): said, or typed. The bag also holds each
         split number as heard joined ("$638" ",000" → "$638,000"): the same characters, so a said price still passes. */
      const runs = [];
      for (let k = 0; k + 1 < words.length; k++) if (/^[,.]\d/.test(tok(words[k + 1])) && /\d$/.test(tok(words[k]))) { let j = k + 1; while (j + 1 < words.length && /^[,.]\d/.test(tok(words[j + 1]))) j++; runs.push(joined(words, k, j)); }
      const extra = (typedTitle ? [typedTitle] : []).concat(runs);
      const BAG = T.saidBag ? T.saidBag(words, extra) : null;
      const said = (s) => (T.keepSaid ? T.keepSaid(s, words, extra, BAG) : String(s || ""));

      // 1) the opening line: said in the first breath (or after a false start), with the amount in it
      let title = null;
      const tk = str(A.title);
      const ti = tk ? findSaid(words, tk, 0) : -1;
      if (ti >= 0 && words[ti].s <= Math.max(t0 + 3, Math.min(12, len * 0.3))) {
        let tj = endOf(words, ti, tk);
        const amt = priceAt(words, ti, tj + 1);
        let cj = firstClause(words, ti, tj, TITLE_WORDS);
        // a long opening line with no stop inside: its first words, to a whole word that isn't a joining one
        if (cj < 0 && amt && amt.j < ti + TITLE_WORDS) {
          cj = Math.min(tj, ti + TITLE_WORDS - 1);
          while (cj > amt.j && /^(in|at|the|a|an|about|of|to|and|or|for|with|from|on|by|just|only|right)$/.test(norm(words[cj].w))) cj--;
        }
        tj = cj;
        if (tj >= ti && amt && amt.j <= tj) {
          // the place: the words after "in" / "at" in the same line (at most 5), as heard
          let place = "";
          for (let k = amt.j + 1; k <= tj; k++) if (/^(in|at)$/i.test(norm(words[k].w)) && tj - k >= 1 && tj - k <= 5) { place = heard(words, k + 1, tj); break; }
          title = { i: ti, j: tj, s: words[ti].s, e: wEnd(words[tj]), text: said(heard(words, ti, tj).replace(/[,;:.]+$/, "")), amount: said(priceText(words, amt)), place: said(place.replace(/[.!?]+$/, "")) };
          if (!title.text) title = null;
        }
      }

      // 2) the things and their prices, in spoken order; a price is always the creator's own words
      const items = [];
      let from = title ? title.j + 1 : 0;
      const raw = (Array.isArray(A.items) ? A.items : []).slice(0, MAX_ITEMS + 4);
      raw.forEach((it, k) => {
        if (items.length >= MAX_ITEMS || !it || typeof it !== "object") return;
        const say = str(it);
        const i = say ? findSaid(words, say, from) : -1;
        if (i < 0) return;
        // where this thing's words end: the next thing's start (if found), else 25 words on
        let lim = Math.min(words.length, i + 25);
        for (let q = k + 1; q < raw.length; q++) { const nx = raw[q] && typeof raw[q] === "object" ? str(raw[q]) : ""; const ni = nx ? findSaid(words, nx, i + 1) : -1; if (ni > i) { lim = Math.min(lim, ni); break; } }
        const want = digits(it.price);
        let p = null;
        // the AI's price only finds the place: the said run with the same digits in this thing's words
        if (want) for (let q = i, c; q < lim && (c = priceAt(words, q, lim)); q = c.j + 1) if (digits(joined(words, c.i, c.j)) === want) { p = c; break; }
        if (!p && it.price && !want) { const pi = findSaid(words, String(it.price), i); if (pi >= 0 && pi < lim) p = priceAt(words, pi, Math.min(lim, pi + 5)); }
        if (!p) p = priceAt(words, i, lim);
        if (!p) return;
        if (items.length && (p.i <= items[items.length - 1].pj || words[p.i].s - items[items.length - 1].ps < 1.0)) return;   // the same price, or two in a breath: keep the first
        const price = said(priceText(words, p));
        if (!price) return;
        from = p.j + 1;
        const nm = String(it.name == null ? "" : it.name).replace(/\s+/g, " ").trim();
        const nh = nm && nm.length <= NAME_LEN && nameOk(nm, words, i, p.j) ? nameHeard(nm, words, i, p.j) : null;
        let name = nh ? said(nh.text.replace(/[.!?,;:]+$/, "")) : "";
        if (name && /^(um+|uh+|er+|so|okay|ok|and|the)$/i.test(norm(name))) name = "";
        items.push({ s: words[i].s, i: i, pi: p.i, pj: p.j, ps: words[p.i].s, pe: wEnd(words[p.j]), price: price, name: name });
      });

      // 3) the best bit: said after the first thing (or past a third of the video)
      let best = null;
      const bv = str(A.best);
      if (bv && count(bv) <= 10) {
        let bi = findSaid(words, bv, firstAt(Math.max(len * 0.3, items.length ? items[0].s : 0)));
        if (bi < 0) bi = findSaid(words, bv, title ? title.j + 1 : 0);
        if (bi >= 0) best = { s: words[bi].s, e: wEnd(words[endOf(words, bi, bv)]) };
      }
      // no best bit said: the last thing shown (people save the best for last), if it is in the second half.
      // Only the picture is used, never words, so nothing unsaid can reach the screen.
      if (!best && items.length >= 2) {
        const li = items[items.length - 1];
        if (li.s >= len * 0.5) best = { s: li.s, e: li.pe };
      }

      // 4) the closing line, as said, in the last 40%
      let closing = null;
      const ev = str(A.end);
      if (ev) {
        const ei = findSaid(words, ev, firstAt(len * 0.6));
        if (ei >= 0) {
          let ej = endOf(words, ei, ev);
          ej = firstClause(words, ei, ej, END_WORDS);
          const tx = ej >= ei ? said(heard(words, ei, ej)) : "";
          if (tx) closing = { s: words[ei].s, e: wEnd(words[ej]), text: tx, i: ei, j: ej };
        }
      }
      const tAmount = typedTitle ? said(typedAmount(typedTitle)) : "";
      if (!title && !items.length && !tAmount) throw new Error(NOT_FOUND);

      /* 5) the cut. Source spans to keep, in order: the quiet lead-in before the first word goes; a "cut" look also
         tightens the pauses between sentences (never on the best bit); "quick" keeps only the opening line and each
         price line; "end trim" ends 1.6 s after the last word. */
      const last = words[words.length - 1];
      const s0 = title ? title.s : t0;
      const prevEnd = title && title.i > 0 ? wEnd(words[title.i - 1]) : 0;
      const a0 = s0 > 0.6 ? Math.min(s0, Math.max(0, s0 - 0.2, prevEnd + 0.02)) : 0;
      const b0 = F.end === "trim" ? Math.min(len, wEnd(last) + 1.6) : len;
      let keep = [{ a: a0, b: b0 }];
      let quickDone = false;
      if (F.quick && items.length) {
        // the opening line, then each thing from where it is named to just after its price (3.2 s at most each)
        const sp2 = [];
        if (title) sp2.push({ a: a0, b: Math.min(b0, title.e + 0.3) });
        items.forEach((it) => { const a = Math.max(a0, it.s - 0.15, it.pe - 3.2), b = Math.min(b0, it.pe + 0.35); if (b - a >= 0.6) sp2.push({ a: a, b: b }); });
        if (best) sp2.push({ a: Math.max(a0, best.s - 0.1), b: Math.min(b0, best.s + 2.4) });
        sp2.sort((x, y) => x.a - y.a);
        const merged = [];
        sp2.forEach((p) => { const L = merged[merged.length - 1]; if (L && p.a <= L.b + 0.05) L.b = Math.max(L.b, p.b); else merged.push({ a: p.a, b: p.b }); });
        let tot = 0; const capped = [];
        for (const p of merged) { if (tot >= 15) break; const b = Math.min(p.b, p.a + (15 - tot)); if (b - p.a >= 0.5) { capped.push({ a: p.a, b: b }); tot += b - p.a; } }
        if (tot >= 4) { keep = capped; quickDone = true; }
      }
      if (!quickDone && (F.cut || F.quick)) {
        keep = [];
        let a = a0;
        for (let k = 0; k + 1 < words.length; k++) {
          const ge = wEnd(words[k]), gs = words[k + 1].s;
          const held = best && ge >= best.s - 0.1 && ge <= best.s + 4;
          if (gs - ge > 0.7 && !held && ge + 0.25 > a && gs - 0.12 < b0) {
            const x = ge + 0.25, y = gs - 0.12;
            if (y - x >= 0.35) { keep.push({ a: a, b: x }); a = y; }
          }
        }
        keep.push({ a: a, b: b0 });
        keep = keep.filter((p) => p.b - p.a >= 0.2);
        if (!keep.length) keep = [{ a: a0, b: b0 }];
      }
      // source seconds -> edit seconds (a moment inside a cut lands where the next kept part starts)
      let lead = 0;
      const edit = (t) => {
        let at = lead;
        for (const p of keep) { if (t < p.a) return at; if (t <= p.b) return at + (t - p.a); at += p.b - p.a; }
        return at;
      };
      const kept = (t) => keep.some((p) => t >= p.a - 0.01 && t <= p.b + 0.01);
      let bodyLen = keep.reduce((s, p) => s + p.b - p.a, 0);

      const vid = (ed.media || []).find((x) => x && x.type === "video" && Math.abs((+x.duration || 0) - len) < 0.6) || (ed.media || []).find((x) => x && x.type === "video");
      // the opener (best-first): 1.8 s of the best bit, muted, before the walk-through
      let opener = null;
      if (F.order === "best" && vid && best) {
        const r0 = clamp(best.s + 0.3, 0, Math.max(0, len - 1.8));
        let o1 = Math.min(len, r0 + 1.8);
        // re-audit 2026-12-22: the video is read again from its start after this, so this read must not stop just short
        // of the file's end (the fast export aborts then, app-hunt B15): at the very end, or 0.6 s before it
        if (len - o1 < 0.6) o1 = len;
        opener = { mediaId: vid.id, in: Math.max(0, o1 - 1.8), out: o1, muted: true, volume: 0 };
        lead = opener.out - opener.in;
      }
      // the ending (best-slowed): the best bit again, slowed to 0.7x, muted, with a slow push-in
      let tail = null;
      if (F.slow && vid && best) {
        const r0 = clamp(best.s + 0.2, 0, Math.max(0, len - 1.6));
        const r1 = Math.min(len, r0 + 1.6);
        if (r1 - r0 >= 0.8) tail = { mediaId: vid.id, in: r0, out: r1, speed: 0.7, muted: true, volume: 0, zoom: 1, kf: { zoom: [[0, 1, "linear"], [+((r1 - r0) / 0.7).toFixed(3), 1.08, "linear"]] } };
      }
      // re-audit 2026-12-22: the body is read again (the tail) after it ends, so it never ends just short of the file's end (B15)
      if (tail && keep.length) { const L = keep[keep.length - 1]; if (len - L.b > 0.001 && len - L.b < 0.6) { L.b = len; bodyLen = keep.reduce((s, p) => s + p.b - p.a, 0); } }
      const tailLen = tail ? (tail.out - tail.in) / 0.7 : 0;
      const editLen = lead + bodyLen + tailLen;

      const texts = [], skip = [];
      const show = (o2, st, en) => { if (en - st >= 0.4) texts.push(text(Object.assign({}, o2, { start: st, dur: en - st }))); return { s: st, e: en }; };
      const fadeOut = (en) => (en < editLen - 0.05 ? { animOut: "fade", animOutLen: 0.2 } : {});

      // 6) the title: the creator's typed one, else their opening line; from the first frame
      let titleShown = "";
      const tText = typedTitle || (title ? title.text : "");
      const tAmt = typedTitle ? tAmount : title ? title.amount : "";
      const tPlace = typedTitle ? said(((typedTitle.match(/\b(?:in|at)\s+(.{2,40})$/i) || [])[1] || "").replace(/[.!?]+$/, "")) : title ? title.place : "";
      // the said span of the title (its captions stay off while the title is up)
      let saidS = null;
      if (title) saidS = { s: edit(title.s), e: edit(title.e) };
      else if (typedTitle) {
        const rq = norm(typedTitle).split(" ").filter(Boolean), tw = words.map((w) => norm(w.w));
        for (let i = 0; i < Math.min(tw.length, 60) && !saidS; i++) for (let a = 0; a < rq.length; a++) {
          let k = 0; while (i + k < tw.length && a + k < rq.length && tw[i + k] === rq[a + k]) k++;
          if (k >= 3) { saidS = { s: edit(words[i].s), e: edit(wEnd(words[i + k - 1])) }; break; }
        }
      }
      if (tText && F.title !== "none") {
        const st = F.titleOnLead ? 0 : lead;
        const en = Math.min(editLen - tailLen, Math.max(st + 3.2, saidS ? saidS.e + 0.6 : 0, lead + 2.6));
        let o2 = null;
        if (F.title === "lines") {
          const W = wrap(tText, 60, FW - 2 * PAD - 120, 40, 600, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 600, shadow: true, shOpacity: 0.6, shBlur: 0.35, strokeW: 0.05, y: F.titleY / FH, animIn: "fade", animInLen: 0.3 };
        } else if (F.title === "top") {
          const W = wrap(tText, 56, FW - 2 * PAD - 80, 40, 700, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, shadow: true, shOpacity: 0.6, shBlur: 0.35, strokeW: 0.06, y: (F.titleY + (W.lines.length - 1) * W.px * 0.58) / FH };
        } else if (F.title === "bold") {
          const W = wrap(tText.toUpperCase(), 76, FW - 2 * PAD - 40, 50, 800, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 800, strokeW: 0.08, shadow: true, shOpacity: 0.55, shBlur: 0.3, y: F.titleY / FH, lineH: 1.08 };
        } else if (F.title === "big" && tAmt) {
          // the amount huge, the place small under it (both the creator's words)
          let px = 150; while (px > 90 && widthOf(tAmt, px, 800) > FW - 2 * PAD - 40) px -= 6;
          if (widthOf(tAmt, px, 800) <= FW - 2 * PAD - 40) {
            show(Object.assign({ text: tAmt, size: U(px), weight: 800, color: GOLD, strokeW: 0.05, shadow: true, shOpacity: 0.7, shBlur: 0.4, y: F.titleY / FH, animIn: "pop", animInLen: 0.3 }, fadeOut(en)), st, en);
            const Wp = tPlace ? wrap(tPlace.toUpperCase(), 50, FW - 2 * PAD - 120, 34, 800, 1) : null;
            if (Wp) show(Object.assign({ text: Wp.lines[0], size: U(Wp.px), weight: 800, strokeW: 0.08, shadow: true, shOpacity: 0.7, shBlur: 0.35, y: (F.titleY + px * 0.62 + Wp.px * 0.6) / FH, animIn: "fade", animInLen: 0.3 }, fadeOut(en)), st, en);
            titleShown = tAmt + (Wp ? " / " + tPlace : "");
          }
        } else if (F.title === "chip" && tAmt) {
          const px = 84, w = widthOf(tAmt, px, 800);
          if (w <= FW - 2 * PAD - 80) { show(Object.assign({ text: tAmt, size: U(px), weight: 800, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.3, y: F.titleY / FH, animIn: "pop", animInLen: 0.25 }, fadeOut(en)), st, en); titleShown = tAmt; }
        }
        if (o2) { show(Object.assign(o2, fadeOut(en)), st, en); titleShown = tText; }
        if (titleShown && saidS) skip.push({ s: Math.max(0, saidS.s - 0.02), e: Math.min(en, saidS.e) + 0.02 });
        F._titleEnd = titleShown ? en : 0;
      }

      // 7) the prices, each from when it is said (only the ones kept in the cut)
      const shownPrices = [];
      const closeAt = closing && F.closing && kept(closing.s) ? edit(closing.s) : Infinity;
      const bodyEnd = editLen - tailLen;
      let listN = 0;
      items.forEach((it, k) => {
        if (F.price === "none" || !kept(it.ps)) return;
        const st = edit(it.ps);
        if (titleShown && st < (F._titleEnd || 0) + 0.1) return;   // never over the opening title
        const nx = k + 1 < items.length && kept(items[k + 1].ps) ? edit(items[k + 1].ps) - 0.12 : Infinity;
        if (F.price === "chip") {
          const en = Math.min(st + 2.6, nx, bodyEnd, closeAt - 0.1);
          if (en - st < 0.8) return;
          let px = 80; while (px > 48 && widthOf(it.price, px, 800) > FW - 2 * PAD - 120) px -= 4;
          if (widthOf(it.price, px, 800) > FW - 2 * PAD - 120) return;
          show({ text: it.price, size: U(px), weight: 800, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.3, y: 1190 / FH, animIn: "pop", animInLen: 0.25, animOut: "fade", animOutLen: 0.15 }, st, en);
          skip.push({ s: edit(words[it.pi].s) + 0.02, e: edit(it.pe) - 0.02 });
        } else if (F.price === "pill") {
          const en = Math.min(st + 3.2, nx, bodyEnd, closeAt - 0.1);
          if (en - st < 0.8) return;
          const label = (it.name ? it.name + "  " : "") + it.price;
          const px = 48, w = widthOf(label, px, 600) + px * 0.7;
          if (w > FW - 2 * PAD - 160) return;
          show({ text: label, size: U(px), weight: 600, boxOn: true, boxColor: "#000000", boxOpacity: 0.6, boxRadius: 0.5, x: (PAD + w / 2) / FW, y: 1330 / FH, animIn: "fade", animInLen: 0.15, animOut: "fade", animOutLen: 0.15 }, st, en);
          skip.push({ s: edit(words[it.pi].s) + 0.02, e: edit(it.pe) - 0.02 });
        } else if (F.price === "list") {
          // one line a price, added as it is said, kept to the end: a list, never a sum
          if (listN >= 6) return;
          const label = (it.name ? it.name + "  " : "") + it.price;
          const px = 46, w = widthOf(label, px, 600) + px * 0.6;
          if (w > 800) return;
          const en = Math.min(bodyEnd, closeAt - 0.1);
          if (en - st < 0.8) return;
          skip.push({ s: edit(words[it.pi].s) + 0.02, e: edit(it.pe) - 0.02 });
          show({ text: label, size: U(px), weight: 600, boxOn: true, boxColor: "#000000", boxOpacity: 0.5, boxRadius: 0.35, x: (PAD + w / 2) / FW, y: (470 + listN * 80) / FH, animIn: "fade", animInLen: 0.2 }, st, en);
          listN++;
        }
        shownPrices.push(it.price);
      });

      // 8) the closing line, as said, big, from when it is said to the end
      let closingShown = "";
      if (F.closing && closing && kept(closing.s) && editLen - edit(closing.s) >= 1) {
        const W = wrap(closing.text, 72, FW - 2 * PAD - 60, 46, 800, 3);
        if (W) {
          const sp2 = show({ text: W.lines.join("\n"), size: U(W.px), weight: 800, strokeW: 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35, y: 1000 / FH, animIn: "rise", animInLen: 0.3 }, edit(closing.s), editLen);
          skip.push({ s: sp2.s, e: sp2.e + 1 });
          closingShown = closing.text;
        }
      }

      // 9) the zoom: a slow push-in at the best bit, on the source's time, laid on each kept part
      const pts = [];
      if (F.zoom === "best" && best) pts.push([best.s, 1, "smooth"], [best.s + 0.6, 1.08, "linear"], [Math.min(len, best.s + 4), 1.05, "linear"]);
      const zAt = (t) => {
        if (!pts.length || t <= pts[0][0]) return pts.length ? pts[0][1] : 1;
        for (let k = 0; k + 1 < pts.length; k++) if (t <= pts[k + 1][0]) { const p = (t - pts[k][0]) / Math.max(1e-3, pts[k + 1][0] - pts[k][0]); return pts[k][1] + (pts[k + 1][1] - pts[k][1]) * p; }
        return pts[pts.length - 1][1];
      };
      const clips = keep.map((p) => {
        const c = { mediaId: vid ? vid.id : undefined, in: p.a, out: p.b };
        const inside = pts.filter((q) => q[0] > p.a + 0.01 && q[0] < p.b - 0.01);
        if (inside.length || zAt(p.a) !== 1) {
          const kf = [[0, zAt(p.a), "linear"]].concat(inside.map((q) => [q[0] - p.a, q[1], q[2]]), [[p.b - p.a, zAt(p.b), "linear"]]);
          c.zoom = kf[0][1]; c.kf = { zoom: kf };
        }
        return c;
      });

      const capStyle = o.capStyle || F.cap;
      const oneClip = !opener && !tail && keep.length === 1 && keep[0].a === 0 && keep[0].b >= len - 0.01;
      const out = {
        texts: texts,
        sfx: [],
        captions: capStyle ? { style: capStyle, y: F.capY, skip: skip.filter((k) => k.e > k.s) } : undefined,
        summary: (titleShown ? "Title \"" + titleShown + "\"" : tText ? "Opening line heard" : "No opening line found") +
          (shownPrices.length ? ", prices: " + shownPrices.join(", ") : items.length ? ", " + items.length + " price" + (items.length === 1 ? "" : "s") + " heard" : ", no prices heard") +
          (best ? ", best bit at " + edit(best.s).toFixed(1) + " s" : "") + (closingShown ? ", closing \"" + closingShown + "\"" : "") +
          (quickDone ? ", cut to " + bodyLen.toFixed(0) + " s" : keep.length > 1 ? ", " + (keep.length - 1) + " pause" + (keep.length === 2 ? "" : "s") + " cut" : "") +
          (opener ? ", the best bit first" : "") + (tail ? ", the best bit again, slowed" : "")
      };
      if (oneClip || !vid) out.clip = clips[0] && clips[0].kf ? { zoom: clips[0].zoom, kf: clips[0].kf } : {};
      else out.clips = (opener ? [opener] : []).concat(clips, tail ? [tail] : []);
      return out;
    }
  });
})();
