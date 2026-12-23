/* ═══════════════════════════════════════════════════════════
   next/at/v10.js: Ours vs the copy (auto template review-ours-vs-copy)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "10. Ours vs the copy"). Folder: examples/wave3/V10-ours-vs-the-copy. Goal: convert (it shows why the owner's
   item costs what it does: the viewer sees the difference up close and hears it said).

   One talking video: the owner has their own item and a cheaper copy side by side, says what they did ("I ordered
   the cheap copy of our wallet"), then shows one difference after another up close (the stitching, the lining, the
   weight) and says it, and ends on a line of their own ("you can see where your money goes").
   The hook is that opening line, from frame 0; each next difference keeps people watching; the payoff is the detail
   that wins.
   Calm by design, as the real ones are: the two things fill the frame and only these may be added, per look:
     - the opening line as said (or the creator's typed title)
     - each difference, as said, as a short line when it is said; a small tag with the creator's own word for the side
       it is about ("Ours", "Copy", "Dupe", or the names they type)
     - their closing line, as said; captions (kept off while a line on screen says the same words)
     - pauses tightened, the winning detail first or again slowed at the end, a slow push-in on each difference
   Rules (0.136.0 / 0.153.0): every word on screen is copied from the transcript (or typed by the creator), then checked
   once more with ET.keepSaid, so nothing is ever claimed about the other product that the creator didn't say. A line
   that seems to name another brand or shop (a word the transcript always writes with a capital) is never shown.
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
  const PAD = 64, MAX_DIFFS = 8, TITLE_WORDS = 16, LINE_WORDS = 12, END_WORDS = 12, MAX_TITLE = 60, MAX_TAG = 18, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Show your item next to the copy, say what you did (\"I ordered the cheap copy of our wallet\"), then say each difference as you show it up close. Then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NONE = "No differences were heard. Say each one as you show it up close (\"ours is hand stitched, the copy is glued\"), then try again.";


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
     here. A side-by-side look is talked slowly, so 1.0 words a second is enough when the words don't repeat. */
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
  // a run of words ends at a stop: the last word of the sentence from i (at most `max` words on)
  function sentenceEnd(words, i, max) {
    for (let k = i; k < Math.min(words.length, i + max); k++) if (/[.!?]$/.test(tok(words[k]))) return k;
    return Math.min(words.length - 1, i + max - 1);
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

  // the creator's own words for the two sides; a tag shows only a word said inside that difference
  const OURS_W = new Set(["ours", "our"]);
  const COPY_W = new Set(["copy", "copies", "knockoff", "knockoffs", "dupe", "dupes", "fake", "fakes", "replica", "imitation", "theirs", "their"]);

  /* Looks: the same answer drawn the way one real side-by-side video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/wave3/V10-ours-vs-the-copy/FORMATS.md). formats[0] is the first look. What build() reads:
       title  "lines" (the opening line, plain, upper-middle) | "top" (bold, at the top) | "bubble" (a white card at the
              top, like a question) | "pin" (small at the top, the whole video) | "hold" (centred, held until the closing
              line) | "none";  titleY its middle (px);  titleOnLead: over the winning-detail opener too
       line   "upper" (each difference as said, a line upper-middle) | "low" (a line under the middle) | "none"
       tags   a small tag top-left with the creator's word for the side a difference is about
       zoom   "each" (a slow push-in as each difference is said) | "none"
       order  "best": 1.6 s of the winning detail first (muted);  slow: the winning detail again at the end, slowed
       quick  only the opening line and the differences (15 s at most);  cut  tighten pauses;  end "trim"
       closing  the creator's last line, big, from when it is said
       cap, capY  captions (the creator's own pick wins), "" = none */
  const FORMATS = [
    { id: "detail-lines", name: "Said differences", ref: "https://www.tiktok.com/@aym.studio/video/7481655193365417238",
      title: "lines", titleY: 560, line: "upper", lineY: 560, zoom: "each", closing: true, end: "trim", cap: "" },
    { id: "sentence-captions", name: "Sentence captions", ref: "https://www.tiktok.com/@aym.studio/video/7481655193365417238",
      title: "none", line: "none", zoom: "each", end: "trim", cap: "classic", capY: 0.29 },
    { id: "question-card", name: "Question card", ref: "https://www.tiktok.com/@genoaskin/video/6989610718370761989",
      title: "bubble", titleY: 330, line: "low", lineY: 1240, end: "trim", cap: "" },
    { id: "side-tags", name: "Side tags", ref: "https://www.tiktok.com/@aym.studio/video/7481655193365417238",
      title: "top", titleY: 300, line: "none", tags: true, cut: true, cap: "minimal", capY: 0.72 },
    { id: "close-ups", name: "No text, close-ups", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
      title: "none", line: "none", zoom: "each", cut: true, end: "trim", cap: "" },
    { id: "top-label", name: "Label stays up", ref: "https://www.tiktok.com/@glowing_gallery/video/7297302601220115745",
      title: "pin", titleY: 200, line: "none", cut: true, cap: "punch", capY: 0.62 },
    { id: "win-first", name: "Best detail first", ref: "https://www.tiktok.com/@brookibakehouse/video/7495556478359604496",
      title: "top", titleY: 300, titleOnLead: true, line: "none", order: "best", cap: "minimal", capY: 0.72 },
    { id: "closing-big", name: "Closing line", ref: "https://www.tiktok.com/@genoaskin/video/7056515544094100741",
      title: "none", line: "none", closing: true, cut: true, end: "trim", cap: "" },
    { id: "one-line", name: "One line", ref: "https://www.tiktok.com/@genoaskin/video/7015202615877258501",
      title: "hold", titleY: 860, line: "none", closing: true, end: "trim", cap: "" },
    { id: "quick-cuts", name: "Quick cuts", ref: "https://www.tiktok.com/@americanthreads/video/7177099745788316974",
      title: "top", titleY: 300, line: "none", quick: true, cap: "punch", capY: 0.6 },
    { id: "win-slowed", name: "Best detail slowed", ref: "https://www.tiktok.com/@aym.studio/video/7481655193365417238",
      title: "lines", titleY: 560, line: "none", slow: true, cap: "classic", capY: 0.7 }
  ];
  // what a look leaves out when it doesn't name it
  const QUIET = { title: "none", titleY: 300, titleOnLead: false, line: "none", lineY: 560, tags: false, zoom: "none", order: "", slow: false, quick: false, cut: false, end: "", closing: false, cap: "", capY: 0.7 };

  T.add({
    id: "review-ours-vs-copy", name: "Ours vs the copy", lane: "review", look: "talk",
    about: "Put your item next to a cheaper copy and show the differences up close, saying each one. It opens on your first line, shows each difference as you say it, and ends on your last line.",
    steps: ["Film both side by side and talk: what you did first, then each difference up close", "Ethlenos finds your opening line, each difference and your last line in what you said", "Every word on screen is one you said. Keep it about the two things, and don't name the other brand. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you showing both and talking (one take is best)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 10 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Start with what you did (\"I ordered the cheap copy of our wallet\"), then say each difference as you show it close (\"ours is hand stitched, the copy is glued\"). Only say what you can show, and don't name the other brand or shop", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    labels: { say: "Names for the two, if you want them (yours first)", what: "names", placeholder: "Ours\nThe copy", min: 0, max: 2, maxLen: MAX_TAG, open: true,
      note: "Optional. Used on the small side tags instead of the words you say. Keep the other one generic: never the other brand's name." },
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/v10.mp4?v=w3",
    poster: "next/at/v10.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Ours vs the copy\". A business owner shows their own item next to a cheaper copy, says what they did (\"I ordered the cheap copy of our wallet\"), then shows each difference up close and says it, and ends on a closing line.\n" +
        "RULES: only what is actually said. Every \"say\" is the transcript words copied exactly as written (even misheard), in spoken order, never reworded. " +
        "\"setup\" is the opening sentence (e.g. \"I ordered the cheap copy of our best selling wallet\"); if they stumble and start again, the sentence they start again with; empty if none. " +
        "\"diffs\" are up to " + MAX_DIFFS + " differences, in spoken order: \"say\" is the one sentence that says it (e.g. \"Ours is hand stitched with waxed thread.\"), and \"side\" is \"ours\" if it is about their item, \"copy\" if about the other one, \"both\" if about both. " +
        "Never add a word, a claim, a number or a judgement that is not said; never name or choose a sentence that names another brand, shop or person. " +
        "\"win\" is the words said as the detail that settles it is shown (e.g. \"And look inside\"); empty if none. " +
        "\"end\" is the closing sentence as said (e.g. \"you can see where your money goes\"); empty if none. " +
        "If the transcript is song lyrics or not someone comparing two things, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"setup\": {\"say\": \"\"},\n \"diffs\": [{\"say\": \"\", \"side\": \"ours\"}],\n \"win\": {\"say\": \"\"},\n \"end\": {\"say\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      o = o || {};
      const F = Object.assign({}, QUIET, o.format && typeof o.format === "object" ? o.format : FORMATS[0]);
      const len = +ed.length || 0;
      words = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s)).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) ? +w.e : +w.s + 0.3 }))
        .filter((w) => w.s >= 0 && w.s < Math.max(len, 0.1)).sort((a, b) => a.s - b.s);
      if (len < 5) throw new Error("This video is too short. Film at least 10 seconds of you showing both and saying the differences, then try again.");
      const sp = speechProblem(words, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || Array.isArray(A) || A.notTalk) throw new Error(SAY_IT);
      const str = (x) => (x && typeof x === "object" ? String(x.say == null ? "" : x.say) : typeof x === "string" ? x : "").replace(/\s+/g, " ").trim();
      const firstAt = (t) => { let i = 0; while (i < words.length && words[i].s < t) i++; return i; };
      const t0 = words[0].s;
      const typed = (Array.isArray(o.labels) ? o.labels : []).slice(0, 2).map((x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim().slice(0, MAX_TAG));
      const tagOurs = typed[0] || "", tagCopy = typed[1] || "";

      const extra = typed.filter(Boolean);
      const BAG = T.saidBag ? T.saidBag(words, extra) : null;
      const said = (s) => (T.keepSaid ? T.keepSaid(s, words, extra, BAG) : String(s || ""));

      /* a name: a word the transcript always writes with a capital, never at the start of a sentence (a brand,
         a shop, a person). A line holding one is never shown, and captions step aside while it is said. "I" and the creator's
         own typed names are fine. */
      const lowSeen = new Set(), capSeen = new Set();
      words.forEach((w, k) => {
        const t = tok(w).replace(/^[^A-Za-z0-9]+/, ""), n = norm(t);
        if (!n) return;
        const start = k === 0 || /[.!?]$/.test(tok(words[k - 1]));
        if (/^[a-z]/.test(t)) lowSeen.add(n);
        else if (/^[A-Z]/.test(t) && !start) capSeen.add(n);
      });
      const typedW = new Set(extra.map((x) => norm(x)).join(" ").split(" ").filter(Boolean));
      const isName = (n) => capSeen.has(n) && !lowSeen.has(n) && !/^(i|im|ive|ill|id|ok|okay|oh|ah|yes|yeah|no|wait|wow|hey|so|and|but|the|this|that|it|its|we|you|look|honestly)$/.test(n) && !typedW.has(n);
      const hasName = (i, j) => { for (let k = i; k <= j; k++) if (isName(norm(tok(words[k]).replace(/^[^A-Za-z0-9]+/, "")))) return true; return false; };
      const line = (i, j, max) => {
        const cj = firstClause(words, i, j, max);
        if (cj < i + 1 || hasName(i, cj)) return null;
        const tx = said(spoken(words, i, cj, true));
        return tx ? { i: i, j: cj, s: words[i].s, e: wEnd(words[cj]), text: tx } : null;
      };

      // 1) the opening line, said in the first breath (or after a false start)
      let title = null;
      const sk = str(A.setup);
      const si = sk ? findSaid(words, sk, 0) : -1;
      if (si >= 0 && words[si].s <= Math.max(t0 + 3, Math.min(10, len * 0.3))) title = line(si, endOf(words, si, sk), TITLE_WORDS);

      // 2) the differences, in spoken order, each only as said
      const diffs = [];
      let from = title ? title.j + 1 : si >= 0 ? si + 1 : 0;
      (Array.isArray(A.diffs) ? A.diffs : []).slice(0, MAX_DIFFS + 4).forEach((d) => {
        if (diffs.length >= MAX_DIFFS || !d || typeof d !== "object") return;
        const say = str(d);
        const i = say ? findSaid(words, say, from) : -1;
        if (i < 0) return;
        const j = endOf(words, i, say);
        if (diffs.length && words[i].s - diffs[diffs.length - 1].s < 0.8) return;
        const L = line(i, j, LINE_WORDS);
        const dd = { i: i, j: j, s: words[i].s, e: wEnd(words[j]), text: L ? L.text : "", te: L ? L.e : 0, tj: L ? L.j : -1, tag: "" };
        // the side tag: a word for one side said in this difference (and none for the other)
        let o1 = "", c1 = "";
        for (let k = i; k <= (L ? L.j : j); k++) { const n = norm(tok(words[k])); if (OURS_W.has(n) && !o1) o1 = n; if (COPY_W.has(n) && !c1) c1 = tok(words[k]).replace(/[^A-Za-z'-]/g, ""); }
        if (o1 && !c1) dd.tag = tagOurs || said("Ours");
        else if (c1 && !o1) dd.tag = tagCopy || said(/^their$/i.test(c1) ? "Theirs" : c1.charAt(0).toUpperCase() + c1.slice(1).toLowerCase());
        if (dd.tag && hasName(i, i) && !typed.length) dd.tag = "";
        diffs.push(dd);
        from = j + 1;
      });

      // 3) the winning detail: said after the first difference; else the last difference
      let win = null;
      const wv = str(A.win);
      if (wv && norm(wv).split(" ").length <= 12) {
        const wi = findSaid(words, wv, diffs.length ? diffs[0].i : firstAt(len * 0.3));
        if (wi >= 0) win = { s: words[wi].s, e: wEnd(words[endOf(words, wi, wv)]) };
      }
      if (!win && diffs.length >= 2) { const d = diffs[diffs.length - 1]; win = { s: d.s, e: d.e }; }

      // 4) the closing line, as said, in the last 40% and after the differences
      let closing = null;
      const ev = str(A.end);
      if (ev) {
        const ei = findSaid(words, ev, Math.max(firstAt(len * 0.6), diffs.length ? diffs[diffs.length - 1].i + 1 : 0));
        if (ei >= 0) closing = line(ei, endOf(words, ei, ev), END_WORDS);
      }
      if (!diffs.length) throw new Error(NONE);

      // 5) the cut (as in the other talking templates)
      const last = words[words.length - 1];
      const s0 = title ? title.s : t0;
      const prevEnd = title && title.i > 0 ? wEnd(words[title.i - 1]) : 0;
      const a0 = s0 > 0.6 ? Math.min(s0, Math.max(0, s0 - 0.2, prevEnd + 0.02)) : 0;
      const b0 = F.end === "trim" ? Math.min(len, wEnd(last) + 1.6) : len;
      let keep = [{ a: a0, b: b0 }];
      let quickDone = false;
      if (F.quick) {
        const sp2 = [];
        if (title) sp2.push({ a: a0, b: Math.min(b0, title.e + 0.3) });
        diffs.forEach((d) => { const a = Math.max(a0, d.s - 0.15), b = Math.min(b0, d.e + 0.4, a + 4); if (b - a >= 0.6) sp2.push({ a: a, b: b }); });
        if (win) sp2.push({ a: Math.max(a0, win.s - 0.1), b: Math.min(b0, win.s + 2.4) });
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
          const held = win && ge >= win.s - 0.1 && ge <= win.s + 3;
          if (gs - ge > 0.7 && !held && ge + 0.25 > a && gs - 0.12 < b0) {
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
      let bodyLen = keep.reduce((s, p) => s + p.b - p.a, 0);

      const vid = (ed.media || []).find((x) => x && x.type === "video" && Math.abs((+x.duration || 0) - len) < 0.6) || (ed.media || []).find((x) => x && x.type === "video");
      let opener = null;
      if (F.order === "best" && vid && win) {
        const r0 = clamp(win.s + 0.3, 0, Math.max(0, len - 1.6));
        let o1 = Math.min(len, r0 + 1.6);
        // re-audit 2026-12-22: the video is read again from its start after this, so this read must not stop just short
        // of the file's end (the fast export aborts then, app-hunt B15): at the very end, or 0.6 s before it
        if (len - o1 < 0.6) o1 = len;
        opener = { mediaId: vid.id, in: Math.max(0, o1 - 1.6), out: o1, muted: true, volume: 0 };
        lead = opener.out - opener.in;
      }
      let tail = null;
      if (F.slow && vid && win) {
        const r0 = clamp(win.s + 0.2, 0, Math.max(0, len - 1.6));
        const r1 = Math.min(len, r0 + 1.6);
        if (r1 - r0 >= 0.8) tail = { mediaId: vid.id, in: r0, out: r1, speed: 0.7, muted: true, volume: 0, zoom: 1, kf: { zoom: [[0, 1, "linear"], [+((r1 - r0) / 0.7).toFixed(3), 1.08, "linear"]] } };
      }
      // re-audit 2026-12-22: the body is read again (the tail) after it ends, so it never ends just short of the file's end (B15)
      if (tail && keep.length) { const L = keep[keep.length - 1]; if (len - L.b > 0.001 && len - L.b < 0.6) { L.b = len; bodyLen = keep.reduce((s, p) => s + p.b - p.a, 0); } }
      const tailLen = tail ? (tail.out - tail.in) / 0.7 : 0;
      const editLen = lead + bodyLen + tailLen;
      const bodyEnd = editLen - tailLen;

      const texts = [], skip = [];
      const show = (o2, st, en) => { if (en - st >= 0.4) texts.push(text(Object.assign({}, o2, { start: st, dur: en - st }))); return { s: st, e: en }; };
      const fadeOut = (en) => (en < editLen - 0.05 ? { animOut: "fade", animOutLen: 0.2 } : {});
      const closeAt = closing && F.closing && kept(closing.s) && bodyEnd - edit(closing.s) >= 1 ? edit(closing.s) : Infinity;
      const shownD = diffs.filter((d) => kept(d.s));
      const firstLine = F.line !== "none" ? shownD.find((d) => d.text) : F.tags ? shownD.find((d) => d.tag) : null;

      // 6) the title: the creator's opening line
      let titleShown = "";
      F._titleEnd = 0;
      if (title && F.title !== "none") {
        const st = F.titleOnLead ? 0 : lead;
        const saidS = { s: edit(title.s), e: edit(title.e) };
        let en;
        if (F.title === "pin" || F.title === "bubble") en = Math.min(bodyEnd, closeAt - 0.1);
        else if (F.title === "hold") en = Math.min(bodyEnd, closeAt - 0.1, Math.max(st + 3.2, Math.min(st + 7, shownD.length ? edit(shownD[0].e) + 0.3 : bodyEnd)));
        else {
          en = Math.min(bodyEnd, Math.max(st + 2.8, saidS.e + 0.5, lead + 2.4));
          if (firstLine) en = Math.min(en, Math.max(st + 1.6, edit(firstLine.s) - 0.1));
        }
        let o2 = null;
        if (F.title === "lines") {
          const W = wrap(title.text, 64, FW - 2 * PAD - 120, 44, 600, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 600, shadow: true, shOpacity: 0.65, shBlur: 0.35, strokeW: 0.05, y: F.titleY / FH, animInLen: 0.3 };
        } else if (F.title === "top") {
          const W = wrap(title.text, 56, FW - 2 * PAD - 80, 40, 700, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, shadow: true, shOpacity: 0.6, shBlur: 0.35, strokeW: 0.06, y: (F.titleY + (W.lines.length - 1) * W.px * 0.58) / FH };
        } else if (F.title === "bubble") {
          const W = wrap(title.text, 54, FW - 2 * PAD - 180, 40, 600, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 600, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.3, lineH: 1.15, y: (F.titleY + (W.lines.length - 1) * W.px * 0.58) / FH, animIn: "pop", animInLen: 0.25 };
        } else if (F.title === "pin") {
          const W = wrap(title.text, 44, FW - 2 * PAD - 120, 32, 700, 2);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, boxOn: true, boxColor: "#000000", boxOpacity: 0.45, boxRadius: 0.4, y: (F.titleY + (W.lines.length - 1) * W.px * 0.58) / FH };
        } else if (F.title === "hold") {
          const W = wrap(title.text, 62, FW - 2 * PAD - 140, 44, 700, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, shadow: true, shOpacity: 0.65, shBlur: 0.35, strokeW: 0.06, y: F.titleY / FH, animInLen: 0.3 };
        }
        if (o2 && en - st >= 0.8) {
          show(Object.assign(o2, fadeOut(en)), st, en);
          titleShown = title.text;
          F._titleEnd = F.title === "pin" || F.title === "hold" || F.title === "bubble" ? 0 : en;
          skip.push({ s: Math.max(0, saidS.s - 0.02), e: Math.min(en, saidS.e) + 0.02 });
        }
      }

      // 7) the differences, each from when it is said (only the ones kept in the cut)
      const linesShown = [];
      let tagsShown = 0;
      shownD.forEach((d, k) => {
        const st = edit(d.s);
        if (st < (F._titleEnd || 0) - 0.05) return;
        const nx = k + 1 < shownD.length ? edit(shownD[k + 1].s) - 0.12 : Infinity;
        const en = Math.min(st + 3.8, nx, bodyEnd, closeAt - 0.1);
        if (en - st < 0.9) return;
        if (F.line !== "none" && d.text) {
          const upper = F.line === "upper";
          const W = upper ? wrap(d.text, 60, FW - 2 * PAD - 120, 42, 600, 3) : wrap(d.text, 56, FW - 2 * PAD - 120, 40, 700, 2);
          if (W) {
            const y = (F.lineY + (upper ? 0 : (W.lines.length - 1) * W.px * 0.56)) / FH;
            show(upper ? { text: W.lines.join("\n"), size: U(W.px), weight: 600, shadow: true, shOpacity: 0.65, shBlur: 0.35, strokeW: 0.05, y: y, animOut: "fade", animOutLen: 0.15 }
              : { text: W.lines.join("\n"), size: U(W.px), weight: 700, strokeW: 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35, y: y, animIn: "rise", animInLen: 0.25, animOut: "fade", animOutLen: 0.15 }, st, en);
            skip.push({ s: st + 0.02, e: edit(d.te) - 0.02 });
            linesShown.push(d.text);
          }
        }
        if (F.tags && d.tag) {
          const px = 50, w = widthOf(d.tag, px, 700) + px * 0.9;
          if (w <= 560) { show({ text: d.tag, size: U(px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.92, boxRadius: 0.5, x: (PAD + w / 2) / FW, y: 250 / FH, animIn: "fade", animInLen: 0.15, animOut: "fade", animOutLen: 0.15 }, st, en); tagsShown++; }
        }
      });

      // 8) the closing line, as said, big, from when it is said to the end of the body
      let closingShown = "";
      if (closeAt < Infinity) {
        const W = wrap(closing.text, 68, FW - 2 * PAD - 60, 44, 800, 3);
        if (W) {
          const y = F.title === "hold" ? F.titleY : 1000;
          const sp2 = show({ text: W.lines.join("\n"), size: U(W.px), weight: 800, strokeW: 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35, lineH: 1.08, y: y / FH, animIn: "rise", animInLen: 0.3 }, closeAt, bodyEnd);
          skip.push({ s: sp2.s, e: sp2.e + 1 });
          closingShown = closing.text;
        }
      }

      /* 8b) a word that seems to name another brand or shop: the captions step aside while it is said, so it never
         shows (the engine hides the caption line for that moment; the creator can bring it back by hand) */
      let namesHidden = 0;
      words.forEach((w) => {
        if (!isName(norm(tok(w).replace(/^[^A-Za-z0-9]+/, ""))) || !kept(w.s)) return;
        skip.push({ s: Math.max(0, edit(w.s) - 0.05), e: edit(wEnd(w)) + 0.05 });
        namesHidden++;
      });

      // 9) the zoom: a slow push-in as each difference is said, back to full at the next one (source time)
      const pts = [];
      if (F.zoom === "each") {
        diffs.forEach((d, k) => {
          const nx = k + 1 < diffs.length ? diffs[k + 1].s : closing ? closing.s : len;
          const a = d.s, b = Math.max(a + 0.7, nx - 0.05);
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
      const oneClip = !opener && !tail && keep.length === 1 && keep[0].a === 0 && keep[0].b >= len - 0.01;
      const out = {
        texts: texts,
        sfx: [],
        captions: capStyle ? { style: capStyle, y: F.capY, skip: skip.filter((k) => k.e > k.s) } : undefined,
        summary: (titleShown ? "Opening \"" + titleShown + "\"" : title ? "Opening line heard" : "No opening line found") +
          ", " + diffs.length + " difference" + (diffs.length === 1 ? "" : "s") + (linesShown.length ? ": " + linesShown.map((x) => "\"" + x + "\"").join(", ") : "") +
          (tagsShown ? ", " + tagsShown + " side tag" + (tagsShown === 1 ? "" : "s") : "") +
          (closingShown ? ", closing \"" + closingShown + "\"" : "") +
          (namesHidden ? ", captions kept off " + namesHidden + " word" + (namesHidden === 1 ? "" : "s") + " that may name another brand" : "") +
          (quickDone ? ", cut to " + bodyLen.toFixed(0) + " s" : keep.length > 1 ? ", " + (keep.length - 1) + " pause" + (keep.length === 2 ? "" : "s") + " cut" : "") +
          (opener ? ", the best detail first" : "") + (tail ? ", the best detail again, slowed" : "")
      };
      if (oneClip || !vid) out.clip = clips[0] && clips[0].kf ? { zoom: clips[0].zoom, kf: clips[0].kf } : {};
      else out.clips = (opener ? [opener] : []).concat(clips, tail ? [tail] : []);
      return out;
    }
  });
})();
