/* ═══════════════════════════════════════════════════════════
   next/at/v09.js: Perfect for someone who… (auto template review-gift-for)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "9. Perfect for someone who… (gift matcher)"). Folder: examples/wave3/V09-perfect-for-someone. Goal: convert
   (gift sales before gifting dates: the viewer thinks of a person for each thing and buys it for them).

   One talking video: the owner holds one thing after another up to the camera and says who it suits ("if you know
   someone who's always cold, this candle is the one"), and may end on the offer ("three for $25, order by Friday").
   The hook is the first thing held up (or the best one, first); "who is next?" keeps people watching while they
   think of someone; the payoff is the offer, or the last and best thing.
   Calm by design, as the real ones are: the owner and the thing fill the frame and only these may be added, per look:
     - the opening sentence as said (or the creator's typed title), for the first seconds
     - for each thing, the words they said about who it is for ("someone who's always cold"), as a chip under the
       thing, a line at the top, a pill or a short growing list, from when it is said
     - their closing offer line, as said, big at the end
     - captions (kept off while a chip or line on screen says the same words), pauses tightened, the best thing first,
       a slow push-in on each thing
   Owner rule (0.136.0 / 0.153.0): every word on screen is copied from the transcript (or typed by the creator), then
   checked once more with ET.keepSaid; nothing is added in front of the creator's words (no "for the …" made up).
   Everything is plain editor texts and clips with zoom keyframes, so all of it can be changed by hand after.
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
  const WHITE = "#ffffff", INK = "#16161a";
  const PAD = 64, MAX_ITEMS = 10, TITLE_WORDS = 14, WHO_WORDS = 11, END_WORDS = 14, MAX_TITLE = 60, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Hold each thing up to the camera and say who it suits (\"if you know someone who's always cold, this candle is the one\"), then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const FEW = "Fewer than two things were heard. Hold up each one and say who it suits as you show it (\"for someone who loves tea, the speckled mug\"), then try again.";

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
     here. Holding things up is talked slowly, so 1.0 words a second is enough when the words don't repeat. */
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
  const tok = (w) => String(w.w).trim();
  // the words i..j exactly as heard; a split number ("$8 .99") or word ("best -selling") is joined back
  function joined(words, i, j) {
    let s = "";
    for (let k = i; k <= j; k++) {
      const w = tok(words[k]);
      if (!w) continue;
      s += s && ((/^[,.]\d/.test(w) && /\d$/.test(s)) || (/^-[a-z]/i.test(w) && /[a-z]$/i.test(s))) ? w : (s ? " " : "") + w;
    }
    return s.replace(/\s+/g, " ");
  }

  // a said line too long for the screen: its first clause (to a stop or a comma not inside a number) when that is 3 to
  // `max` words, else -1
  function firstClause(words, i, j, max) {
    if (j - i + 1 <= max) return j;
    for (let k = Math.min(j, i + max - 1); k >= i + 2; k--) {
      const w = tok(words[k]), nx = words[k + 1] ? tok(words[k + 1]) : "";
      if (/[.!?;:,]$/.test(w) && !/^\d/.test(nx)) return k;
    }
    return -1;
  }

  /* a said line, tidied for the screen: a leading "so" / "okay" / "um" goes, "um" / "uh" go, a word said twice in a row
     ("let's, let's", "who, uh, who") shows once. Only the creator's words, in their order. A line where they correct
     themselves ("a heavy linen, wait, a heavy washed linen") is "" (it is left to the captions). */
  const FILL = /^(um+|uh+|er+m?|hmm+|mm+)$/, OPEN = /^(so|okay|ok|well|right|and|oh|um+|uh+|er+m?|like)$/;
  function spoken(words, i, j, commas) {
    const out = [];
    let k = i;
    while (k < j && OPEN.test(norm(words[k].w))) k++;
    for (; k <= j; k++) {
      let w = tok(words[k]);
      const n = norm(w);
      if (!n || FILL.test(n)) continue;
      if (k < j && (/^(wait|sorry|actually)$/.test(n) || (n === "i" && norm(words[k + 1].w) === "mean") || (n === "no" && /^(wait|no|sorry)$/.test(norm(words[k + 1].w))))) return "";
      if (!commas) w = w.replace(/[,;:]+$/, "");
      if (out.length && norm(out[out.length - 1]) === n) { out[out.length - 1] = w; continue; }
      out.push(w);
    }
    let s = "";
    out.forEach((w) => { s += s && ((/^[,.]\d/.test(w) && /\d$/.test(s)) || (/^-[a-z]/i.test(w) && /[a-z]$/i.test(s))) ? w : (s ? " " : "") + w; });
    s = s.replace(/^[\s,.!?;:…-]+|[\s,.;:…-]+$/g, "").replace(/,(?=\s*$)/, "");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  // joining words a cut line must not end on
  const JOIN_END = /^(in|at|the|a|an|about|of|to|and|or|for|with|from|on|by|just|only|who|whos|that|is|this|my|your|our|their|his|her|some|bit|got|has|have|loves|really|so|um|uh)$/;

  /* the words about who a thing is for, as said: from "someone / somebody / anyone / a friend …" to the end of that
     clause (at most WHO_WORDS words). Leading "and", "so", "if you know", "if you've got" go: nothing is added. */
  const LEAD = new Set("and so um uh okay ok well if you know youve got have ve".split(" "));
  const PERSON = new Set("someone somebody anyone anybody everyone friend friends mum mom dad brother sister nan gran grandma grandad grandpa partner wife husband boyfriend girlfriend people person teacher boss kid kids child children colleague neighbour neighbor".split(" "));
  function whoSpan(words, a, b) {
    while (a <= b && LEAD.has(norm(words[a].w))) a++;
    if (a > b) return null;
    // the clause ends at the first mark after "who…" (a mark on an "uh", or before a restart like "who, uh, who", doesn't count)
    for (let m = a + 2; m < b; m++) {
      if (!/[,.!?;:]$/.test(tok(words[m])) || FILL.test(norm(words[m].w))) continue;
      let n = m + 1; while (n <= b && FILL.test(norm(words[n].w))) n++;
      const nx = n <= b ? norm(words[n].w) : "";
      let again = false; for (let q = a; q <= m; q++) if (norm(words[q].w) === nx) again = true;
      if (!again) { b = m; break; }
    }
    let j = b;
    const cj = firstClause(words, a, j, WHO_WORDS);
    if (cj >= a + 1) j = cj;
    else if (j - a + 1 > WHO_WORDS) {
      // too long: end before the last "and" / "but" / "or" that leaves 3+ words; no clean place, no chip (never half a thought)
      let cut = -1;
      for (let k = Math.min(b, a + WHO_WORDS); k >= a + 3; k--) if (/^(and|but|or)$/.test(norm(words[k].w))) { cut = k - 1; break; }
      if (cut < 0) return null;
      j = cut;
    }
    while (j > a + 1 && /^(um+|uh+|er+m?|and|so|then)$/.test(norm(words[j].w))) j--;
    if (j - a + 1 < 2) return null;
    return { i: a, j: j };
  }
  // no "who" from the AI: look for "someone who…" / "for anybody who…" in the thing's own words
  function whoFind(words, i, lim) {
    for (let k = Math.max(0, i); k < Math.min(lim, words.length); k++) {
      const n = norm(words[k].w);
      if (!PERSON.has(n)) continue;
      const nx = words[k + 1] ? norm(words[k + 1].w) : "";
      if (!/^(who|whos|that|thats|with)$/.test(nx)) continue;
      // the start may hold an "a" / "your" just before ("a friend who…", "your dad who…")
      const a = k > 0 && /^(a|your|the|any)$/.test(norm(words[k - 1].w)) ? k - 1 : k;
      // to the end of that clause: the first word after "who" that ends in a mark (a comma, a stop)
      let b = Math.min(words.length - 1, lim - 1, k + WHO_WORDS + 2);
      for (let m = k + 2; m <= b; m++) if (/[,.!?;:]$/.test(tok(words[m]))) { b = m; break; }
      return whoSpan(words, a, b);
    }
    return null;
  }

  /* Looks: the same answer drawn the way one real gift-matcher video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/wave3/V09-perfect-for-someone/FORMATS.md). formats[0] is the first look. What build() reads:
       title  "top" (the opening line, top, the first seconds) | "lines" (centre-upper, plain) | "pin" (small at the top
              the whole video) | "none";  titleOnLead: over the best-thing opener too
       chip   "chip" (a white chip under the thing, as its who-words are said) | "top" (a bold line at the top) |
              "pill" (a dark pill low-left) | "list" (a short list top-left that grows) | "none"
       zoom   "each" (a slow push-in as each thing's who-words are said) | "none"
       order  "best": 1.6 s of the best thing first (muted)
       quick  only the opening line, each thing's who-words and the offer (15 s at most);  cut  tighten pauses
       end    "trim": end 1.4 s after the last word;  offer  the creator's closing line, big, from when it is said
       cap, capY  captions (the creator's own pick wins), "" = none */
  const FORMATS = [
    { id: "held-chip", name: "Chip under it", ref: "https://www.tiktok.com/@piranhaproducts/video/7698083658221079830",
      title: "top", titleY: 300, chip: "chip", offer: true, end: "trim", cap: "" },
    { id: "best-first", name: "Best one first", ref: "https://www.tiktok.com/@piranhaproducts/video/7698083658221079830",
      title: "top", titleY: 300, titleOnLead: true, chip: "chip", order: "best", end: "trim", cap: "" },
    { id: "top-line", name: "Line at the top", ref: "https://www.tiktok.com/@piranhaproducts/video/7698083658221079830",
      title: "lines", titleY: 780, chip: "top", offer: true, cut: true, cap: "minimal", capY: 0.74 },
    { id: "quick-picks", name: "Quick picks", ref: "https://www.tiktok.com/@mashibox/video/7454398106499730734",
      title: "top", titleY: 300, chip: "chip", quick: true, cap: "" },
    { id: "word-captions", name: "Word captions", ref: "https://www.tiktok.com/@mashibox/video/7454398106499730734",
      title: "none", chip: "none", cut: true, end: "trim", cap: "one-word", capY: 0.22 },
    { id: "pinned-title", name: "Title stays up", ref: "https://www.tiktok.com/@insta.noodls/video/7341189683939937541",
      title: "pin", titleY: 210, chip: "pill", end: "trim", cap: "" },
    { id: "no-text", name: "No text", ref: "https://www.tiktok.com/@kozopk.com/video/7579216964560735495",
      title: "none", chip: "none", zoom: "each", cut: true, end: "trim", cap: "" },
    { id: "small-captions", name: "Small captions", ref: "https://www.tiktok.com/@new9_crystal/video/7496505389798772014",
      title: "top", titleY: 300, chip: "none", end: "trim", cap: "minimal", capY: 0.72 },
    { id: "push-in", name: "Push-in each", ref: "https://www.tiktok.com/@piranhaproducts/video/7698083658221079830",
      title: "none", chip: "chip", zoom: "each", offer: true, cut: true, cap: "" },
    { id: "offer-end", name: "Offer at the end", ref: "https://www.tiktok.com/@sellwithtiktokshop_us/video/7637288582666800397",
      title: "none", chip: "none", offer: true, cut: true, cap: "karaoke", capY: 0.58 },
    { id: "who-list", name: "Who it's for list", ref: "made",
      title: "top", titleY: 300, chip: "list", cut: true, end: "trim", cap: "" }
  ];
  // what a look leaves out when it doesn't name it
  const QUIET = { title: "none", titleY: 300, titleOnLead: false, chip: "none", zoom: "none", order: "", quick: false, cut: false, end: "", offer: false, cap: "", capY: 0.7 };

  T.add({
    id: "review-gift-for", name: "Perfect for someone who", lane: "review", look: "talk",
    about: "Hold up your products one at a time and say who each one suits. Each one gets the words you said about who it's for, and the video ends on your offer if you say one.",
    steps: ["Film yourself holding each thing up to the camera and saying who it suits, your offer last", "Ethlenos finds each thing and the words you said about who it's for", "Every word on screen is one you said. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you holding the things up and talking (one take is best)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 10 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Hold up one thing at a time and say who it suits (\"if you know someone who's always cold, this candle is the one\"). Say your offer at the end if you have one. Only words you say go on screen", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    labels: { say: "Your title, if you want to type it", what: "title", placeholder: "Gifts for the hard to buy for", min: 0, max: 1, maxLen: MAX_TITLE, open: true,
      note: "Optional. Shown at the start instead of the sentence you say. The words about who each thing is for are always your own." },
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/v09.mp4?v=w3",
    poster: "next/at/v09.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Perfect for someone who…\". A shop owner holds up their products one at a time and says who each one suits (\"if you know someone who's always cold, this candle is the one\"), and may end with an offer.\n" +
        "RULES: only what is actually said. Every \"say\" and \"who\" is the transcript words copied exactly as written (even misheard), in spoken order, never reworded. " +
        "\"hook\" is the opening sentence (e.g. \"Last minute gifts from our little shop\"); if they stumble and start again, the sentence they start again with; empty if none. " +
        "\"items\" are up to " + MAX_ITEMS + " things held up, in spoken order: \"say\" is the first words said about that thing (e.g. \"If you know someone who's always cold\"), and \"who\" is the words that say who it suits, copied exactly (e.g. \"someone who's always cold\", \"a friend who never stops drinking tea\"), at most " + WHO_WORDS + " words; empty if they don't say who. " +
        "Never add a word, a name, a price or a claim that is not said. " +
        "\"best\" is the words said about the funniest or best thing (copied from its \"say\"); empty if none stands out. " +
        "\"offer\" is the closing sentence with the offer or the call to buy, as said (e.g. \"three for 25 pounds, order by Friday\"); empty if none. " +
        "If the transcript is song lyrics or not someone talking through things and who they suit, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"hook\": {\"say\": \"\"},\n \"items\": [{\"say\": \"\", \"who\": \"\"}],\n \"best\": {\"say\": \"\"},\n \"offer\": {\"say\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      o = o || {};
      const F = Object.assign({}, QUIET, o.format && typeof o.format === "object" ? o.format : FORMATS[0]);
      const len = +ed.length || 0;
      words = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s)).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) ? +w.e : +w.s + 0.3 }))
        .filter((w) => w.s >= 0 && w.s < Math.max(len, 0.1)).sort((a, b) => a.s - b.s);
      if (len < 5) throw new Error("This video is too short. Film at least 10 seconds of you holding things up and saying who they suit, then try again.");
      const sp = speechProblem(words, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || Array.isArray(A) || A.notTalk) throw new Error(SAY_IT);
      const str = (x) => (x && typeof x === "object" ? String(x.say == null ? "" : x.say) : typeof x === "string" ? x : "").replace(/\s+/g, " ").trim();
      const firstAt = (t) => { let i = 0; while (i < words.length && words[i].s < t) i++; return i; };
      const t0 = words[0].s;
      const typedTitle = Array.isArray(o.labels) && o.labels.length ? String(o.labels[0] == null ? "" : o.labels[0]).replace(/\s+/g, " ").trim().slice(0, MAX_TITLE).replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "") : "";

      // 0.153.0 the last check on every word that goes on screen (ET.keepSaid): said, or typed
      const extra = typedTitle ? [typedTitle] : [];
      const BAG = T.saidBag ? T.saidBag(words, extra) : null;
      const said = (s) => (T.keepSaid ? T.keepSaid(s, words, extra, BAG) : String(s || ""));

      // 1) the opening line: said in the first breath (or after a false start)
      let title = null;
      const hk = str(A.hook);
      const hi = hk ? findSaid(words, hk, 0) : -1;
      if (hi >= 0 && words[hi].s <= Math.max(t0 + 3, Math.min(10, len * 0.3))) {
        let hj = endOf(words, hi, hk);
        hj = firstClause(words, hi, hj, TITLE_WORDS);
        if (hj >= hi + 1) {
          const tx = said(spoken(words, hi, hj, true));
          if (tx) title = { i: hi, j: hj, s: words[hi].s, e: wEnd(words[hj]), text: tx };
        }
      }

      // 2) the things, in spoken order, each with the words about who it suits (only ever as said)
      const items = [];
      let from = title ? title.j + 1 : 0;
      const raw = (Array.isArray(A.items) ? A.items : []).slice(0, MAX_ITEMS + 4).filter((it) => it && typeof it === "object");
      const starts = raw.map(() => -1);
      // where each said start is (searched in order, so a phrase said twice lands on the right one)
      { let f = from; raw.forEach((it, k) => { const s = str(it); const i = s ? findSaid(words, s, f) : -1; if (i >= 0) { starts[k] = i; f = i + 1; } }); }
      raw.forEach((it, k) => {
        if (items.length >= MAX_ITEMS) return;
        let i = starts[k];
        const who = String(it.who == null ? "" : it.who).replace(/\s+/g, " ").trim();
        if (i < 0 && who) { const wi = findSaid(words, who, from); if (wi >= 0) i = wi; }
        if (i < 0 || i < from) return;
        let lim = Math.min(words.length, i + 30);
        for (let q = k + 1; q < raw.length; q++) if (starts[q] > i) { lim = Math.min(lim, starts[q]); break; }
        let w = null;
        if (who && norm(who).split(" ").length <= WHO_WORDS + 4) {
          const wi = findSaid(words, who, i);
          if (wi >= 0 && wi < lim) w = whoSpan(words, wi, Math.min(endOf(words, wi, who), lim - 1));
        }
        if (!w) w = whoFind(words, i, lim);
        let chip = "";
        if (w) {
          chip = said(spoken(words, w.i, w.j, false));
          if (chip && /^(um+|uh+|so|okay|ok|and|the)$/i.test(norm(chip))) chip = "";
        }
        if (items.length && words[i].s - items[items.length - 1].s < 1.0) return;   // two in a breath: keep the first
        const it2 = { i: i, s: words[i].s, chip: chip, wi: w ? w.i : -1, wj: w ? w.j : -1 };
        it2.cs = w ? words[w.i].s : it2.s;
        it2.ce = w ? wEnd(words[w.j]) : wEnd(words[Math.min(lim - 1, i + 4)]);
        items.push(it2);
        from = Math.max(i + 1, w ? w.j + 1 : i + 1);
      });
      if (items.length < 2) throw new Error(FEW);

      // 3) the best thing: the item whose words hold the said "best" line; else the last one (people save it for last)
      let best = null;
      const bv = str(A.best);
      if (bv) {
        const bi = findSaid(words, bv, items[0].i);
        if (bi >= 0) for (let k = items.length - 1; k >= 0; k--) if (items[k].i <= bi) { best = items[k]; break; }
      }
      if (!best) best = items[items.length - 1];

      // 4) the offer, as said, after the last thing's who-words and in the last half
      let offer = null;
      const ov = str(A.offer);
      if (ov) {
        const lastIt = items[items.length - 1];
        const oi = findSaid(words, ov, Math.max(firstAt(len * 0.5), lastIt.wj >= 0 ? lastIt.wj + 1 : lastIt.i + 1));
        if (oi >= 0) {
          let oj = endOf(words, oi, ov);
          oj = firstClause(words, oi, oj, END_WORDS);
          const tx = oj >= oi + 1 ? said(spoken(words, oi, oj, true)) : "";
          if (tx) offer = { s: words[oi].s, e: wEnd(words[oj]), text: tx, i: oi, j: oj };
        }
      }

      /* 5) the cut. Source spans to keep, in order: the quiet lead-in goes; "cut" tightens pauses between sentences;
         "quick" keeps the opening line, each thing from its first words to just after its who-words, and the offer;
         "end trim" ends 1.4 s after the last word. */
      const last = words[words.length - 1];
      const s0 = title ? title.s : t0;
      const prevEnd = title && title.i > 0 ? wEnd(words[title.i - 1]) : 0;
      const a0 = s0 > 0.6 ? Math.min(s0, Math.max(0, s0 - 0.2, prevEnd + 0.02)) : 0;
      const b0 = F.end === "trim" ? Math.min(len, wEnd(last) + 1.4) : len;
      let keep = [{ a: a0, b: b0 }];
      let quickDone = false;
      if (F.quick) {
        const sp2 = [];
        if (title) sp2.push({ a: a0, b: Math.min(b0, title.e + 0.3) });
        items.forEach((it) => { const a = Math.max(a0, Math.min(it.s, it.cs) - 0.15, it.ce - 3.4), b = Math.min(b0, it.ce + 0.6); if (b - a >= 0.6) sp2.push({ a: a, b: b }); });
        if (offer) sp2.push({ a: Math.max(a0, offer.s - 0.1), b: Math.min(b0, offer.e + 0.8) });
        sp2.sort((x, y) => x.a - y.a);
        const merged = [];
        sp2.forEach((p) => { const L = merged[merged.length - 1]; if (L && p.a <= L.b + 0.05) L.b = Math.max(L.b, p.b); else merged.push({ a: p.a, b: p.b }); });
        let tot = 0; const capped = [];
        for (const p of merged) { if (tot >= 15) break; const b = Math.min(p.b, p.a + (15 - tot)); if (b - p.a >= 0.5) { capped.push({ a: p.a, b: b }); tot += b - p.a; } }
        if (tot >= 4 && capped.length >= 2) { keep = capped; quickDone = true; }
      }
      if (!quickDone && (F.cut || F.quick)) {
        keep = [];
        let a = a0;
        for (let k = 0; k + 1 < words.length; k++) {
          const ge = wEnd(words[k]), gs = words[k + 1].s;
          if (gs - ge > 0.7 && ge + 0.25 > a && gs - 0.12 < b0) {
            const x = ge + 0.25, y = gs - 0.12;
            if (y - x >= 0.35) { keep.push({ a: a, b: x }); a = y; }
          }
        }
        keep.push({ a: a, b: b0 });
        keep = keep.filter((p) => p.b - p.a >= 0.2);
        if (!keep.length) keep = [{ a: a0, b: b0 }];
      }
      let lead = 0;
      const edit = (t) => {
        let at = lead;
        for (const p of keep) { if (t < p.a) return at; if (t <= p.b) return at + (t - p.a); at += p.b - p.a; }
        return at;
      };
      const kept = (t) => keep.some((p) => t >= p.a - 0.01 && t <= p.b + 0.01);
      const bodyLen = keep.reduce((s, p) => s + p.b - p.a, 0);

      const vid = (ed.media || []).find((x) => x && x.type === "video" && Math.abs((+x.duration || 0) - len) < 0.6) || (ed.media || []).find((x) => x && x.type === "video");
      // the opener (best-first): 1.6 s of the best thing, muted, before the rest (only when it isn't the first thing)
      let opener = null;
      if (F.order === "best" && vid && best && best !== items[0]) {
        const r0 = clamp(best.cs + 0.2, 0, Math.max(0, len - 1.6));
        let o1 = Math.min(len, r0 + 1.6);
        // re-audit 2026-12-22: the video is read again from its start after this, so this read must not stop just short
        // of the file's end (the fast export aborts then, app-hunt B15): at the very end, or 0.6 s before it
        if (len - o1 < 0.6) o1 = len;
        opener = { mediaId: vid.id, in: Math.max(0, o1 - 1.6), out: o1, muted: true, volume: 0 };
        lead = opener.out - opener.in;
      }
      const editLen = lead + bodyLen;

      const texts = [], skip = [];
      const show = (o2, st, en) => { if (en - st >= 0.4) texts.push(text(Object.assign({}, o2, { start: st, dur: en - st }))); return { s: st, e: en }; };
      const fadeOut = (en) => (en < editLen - 0.05 ? { animOut: "fade", animOutLen: 0.2 } : {});

      // 6) the offer (shown from when it is said to the end) and where the chips must stop
      const offerAt = offer && F.offer && kept(offer.s) && editLen - edit(offer.s) >= 1 ? edit(offer.s) : Infinity;

      // 7) the title: the creator's typed one, else their opening line
      let titleShown = "";
      const tText = typedTitle || (title ? title.text : "");
      let saidS = title ? { s: edit(title.s), e: edit(title.e) } : null;
      const firstChip = items.find((it) => it.chip && kept(it.cs));
      F._titleEnd = 0;
      if (tText && F.title !== "none") {
        const st = F.titleOnLead ? 0 : lead;
        const pin = F.title === "pin";
        let en = pin ? Math.min(editLen, offerAt) : Math.min(editLen, Math.max(st + 2.8, saidS ? saidS.e + 0.5 : 0, lead + 2.4));
        // a title (not pinned) gives way to the first chip
        if (!pin && firstChip && F.chip !== "none") en = Math.min(en, Math.max(st + 1.6, edit(firstChip.cs) - 0.1));
        let o2 = null;
        if (F.title === "top") {
          const W = wrap(tText, 56, FW - 2 * PAD - 80, 40, 700, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, shadow: true, shOpacity: 0.6, shBlur: 0.35, strokeW: 0.06, y: (F.titleY + (W.lines.length - 1) * W.px * 0.58) / FH };
        } else if (F.title === "lines") {
          const W = wrap(tText, 60, FW - 2 * PAD - 120, 40, 600, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 600, shadow: true, shOpacity: 0.6, shBlur: 0.35, strokeW: 0.05, y: F.titleY / FH, animInLen: 0.3 };
        } else if (pin) {
          const W = wrap(tText, 48, FW - 2 * PAD - 120, 36, 700, 2);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, boxOn: true, boxColor: "#000000", boxOpacity: 0.45, boxRadius: 0.4, y: (F.titleY + (W.lines.length - 1) * W.px * 0.58) / FH };
        }
        if (o2 && en - st >= 0.8) { show(Object.assign(o2, fadeOut(en)), st, en); titleShown = tText; F._titleEnd = pin ? 0 : en; }
        if (titleShown && saidS) skip.push({ s: Math.max(0, saidS.s - 0.02), e: Math.min(en, saidS.e) + 0.02 });
      }

      // 8) the who-words, one per thing, from when they are said (only the ones kept in the cut)
      const shown = [];
      let listN = 0;
      const chipped = items.filter((it) => it.chip && kept(it.cs));
      chipped.forEach((it, k) => {
        if (F.chip === "none") return;
        const st = edit(it.cs);
        if (st < (F._titleEnd || 0) - 0.05) return;   // never over the opening title
        const nx = k + 1 < chipped.length ? edit(chipped[k + 1].cs) - 0.12 : Infinity;
        const sayS = { s: edit(it.cs) + 0.02, e: edit(it.ce) - 0.02 };
        if (F.chip === "chip") {
          const en = Math.min(st + 3.6, nx, editLen, offerAt - 0.1);
          if (en - st < 1.0) return;
          const W = wrap(it.chip, 64, FW - 2 * PAD - 160, 44, 700, 3);
          if (!W) return;
          show({ text: W.lines.join("\n"), size: U(W.px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.95, boxRadius: 0.35, lineH: 1.12, y: (1250 + (W.lines.length - 1) * W.px * 0.56) / FH, animIn: "pop", animInLen: 0.25, animOut: "fade", animOutLen: 0.15 }, st, en);
        } else if (F.chip === "top") {
          const en = Math.min(st + 3.6, nx, editLen, offerAt - 0.1);
          if (en - st < 1.0) return;
          const W = wrap(it.chip, 64, FW - 2 * PAD - 80, 44, 800, 3);
          if (!W) return;
          show({ text: W.lines.join("\n"), size: U(W.px), weight: 800, strokeW: 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35, lineH: 1.08, y: (330 + (W.lines.length - 1) * W.px * 0.54) / FH, animIn: "rise", animInLen: 0.25, animOut: "fade", animOutLen: 0.15 }, st, en);
        } else if (F.chip === "pill") {
          const en = Math.min(st + 3.6, nx, editLen, offerAt - 0.1);
          if (en - st < 1.0) return;
          const px = 52, w = widthOf(it.chip, px, 600) + px * 0.7;
          if (w > FW - 2 * PAD - 160) {
            const W = wrap(it.chip, 52, FW - 2 * PAD - 200, 40, 600, 2);
            if (!W) return;
            const ww = Math.max.apply(null, W.lines.map((l) => widthOf(l, W.px, 600))) + W.px * 0.7;
            show({ text: W.lines.join("\n"), size: U(W.px), weight: 600, boxOn: true, boxColor: "#000000", boxOpacity: 0.6, boxRadius: 0.4, x: (PAD + ww / 2) / FW, y: (1330 + W.px * 0.56) / FH, animIn: "fade", animInLen: 0.15, animOut: "fade", animOutLen: 0.15 }, st, en);
          } else show({ text: it.chip, size: U(px), weight: 600, boxOn: true, boxColor: "#000000", boxOpacity: 0.6, boxRadius: 0.5, x: (PAD + w / 2) / FW, y: 1330 / FH, animIn: "fade", animInLen: 0.15, animOut: "fade", animOutLen: 0.15 }, st, en);
        } else if (F.chip === "list") {
          // one line a thing, added as it is said, kept until the offer: a short list, never more than 6
          if (listN >= 6) return;
          const W = wrap(it.chip, 52, FW - 2 * PAD - 90, 40, 600, 1);
          if (!W) return;
          const px = W.px, w = widthOf(it.chip, px, 600) + px * 0.6;
          const en = Math.min(editLen, offerAt - 0.1);
          if (en - st < 1.0) return;
          show({ text: it.chip, size: U(px), weight: 600, boxOn: true, boxColor: "#000000", boxOpacity: 0.5, boxRadius: 0.35, x: (PAD + w / 2) / FW, y: (470 + listN * 96) / FH, animIn: "fade", animInLen: 0.2 }, st, en);
          listN++;
        }
        skip.push(sayS);
        shown.push(it.chip);
      });

      // 9) the offer, as said, big, from when it is said to the end
      let offerShown = "";
      if (offerAt < Infinity) {
        const W = wrap(offer.text, 66, FW - 2 * PAD - 60, 44, 800, 3);
        if (W) {
          const sp2 = show({ text: W.lines.join("\n"), size: U(W.px), weight: 800, strokeW: 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35, lineH: 1.08, y: 1020 / FH, animIn: "rise", animInLen: 0.3 }, offerAt, editLen);
          skip.push({ s: sp2.s, e: sp2.e + 1 });
          offerShown = offer.text;
        }
      }

      // 10) the zoom: a slow push-in as each thing's who-words are said, back to full at the next thing (source time)
      const pts = [];
      if (F.zoom === "each") {
        items.forEach((it, k) => {
          const nx = k + 1 < items.length ? Math.min(items[k + 1].s, items[k + 1].cs) : len;
          const a = it.cs, b = Math.max(a + 0.7, nx - 0.05);
          if (b <= a + 0.6) return;
          pts.push([a, 1, "smooth"], [a + 0.6, 1.07, "linear"], [b, 1.09, "linear"], [Math.min(len, b + 0.01), 1, "linear"]);
        });
      }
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
      const oneClip = !opener && keep.length === 1 && keep[0].a === 0 && keep[0].b >= len - 0.01;
      const out = {
        texts: texts,
        sfx: [],
        captions: capStyle ? { style: capStyle, y: F.capY, skip: skip.filter((k) => k.e > k.s) } : undefined,
        summary: (titleShown ? "Title \"" + titleShown + "\"" : tText ? "Opening line heard" : "No opening line found") +
          ", " + items.length + " things" + (shown.length ? ", who they're for: " + shown.map((x) => "\"" + x + "\"").join(", ") : chipped.length ? ", " + chipped.length + " heard who they're for" : "") +
          (offerShown ? ", offer \"" + offerShown + "\"" : "") +
          (quickDone ? ", cut to " + bodyLen.toFixed(0) + " s" : keep.length > 1 ? ", " + (keep.length - 1) + " pause" + (keep.length === 2 ? "" : "s") + " cut" : "") +
          (opener ? ", the best one first" : "")
      };
      if (oneClip || !vid) out.clip = clips[0] && clips[0].kf ? { zoom: clips[0].zoom, kf: clips[0].kf } : {};
      else out.clips = (opener ? [opener] : []).concat(clips);
      return out;
    }
  });
})();
