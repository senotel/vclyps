/* ═══════════════════════════════════════════════════════════
   next/at/v01.js: Show me it works (auto template review-demo)
   Made from wave-3 research RA #1 in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3, V01-show-me-it-works),
   from real narrated product demos: a kitchen-tool seller at his counter, a cleaner with one spray, a barista's
   "common mistake", a stain-lifting machine, a "hacks" kitchen video. RA #15 ("3 reasons to pick us") is folded in
   as the use labels: each thing the product does, named as it is shown.

   One video of the owner using the product on camera and saying what it does as it happens. Goal: convert. The
   hook is the first sentence, said while the product is already working (the quiet lead-in before the first word
   is cut, so it starts mid-action); each use is the reason to keep watching; the payoff is the result held to the
   lens and the owner's own offer line ("it's in the shop now").
   Calm by design, as the real ones are: the video fills the frame and only these may be added, per look:
     - the first sentence as said, in a soft dark box or as sticker words, for the first seconds
     - each use named, from the words said there (a chip, a pill or a sticker), up to 4
     - a slow push-in at the result, or quick punch-ins on "look" / "see", or short cut-ins
     - the offer line as said, held to the end
     - sentence captions, kept off while a line on screen says the same words
     - pauses tightened (jump cuts), or the result shown first
   Owner rule (0.136.0): every word on screen is copied from the transcript and checked here; nothing is typed in.
   Everything is plain editor texts, clips and their zoom keyframes, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const clamp = T.clamp, norm = T.norm, findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter", STICK = "Fredoka";
  const WHITE = "#ffffff", INK = "#16161a";
  const PAD = 64, MAX_USES = 4, HOOK_WORDS = 12, OFFER_WORDS = 14, LABEL_LEN = 18, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Talk as you use the product: what it does, each thing as you show it, and where to get it. Then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NOT_FOUND = "The demo wasn't heard clearly. Say what the product does as you start, name each thing as you show it, then try again.";

  let ctx = null;
  function widthOf(text, px, weight, font) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
    return ctx.measureText(String(text)).width;
  }
  // a line into at most `most` lines (2 unless said) no wider than maxW: the fewest lines, balanced, at the biggest size
  // from px down to min; null when it can't fit (the caller then shows nothing rather than a line cut off)
  function wrap(text, px, maxW, min, weight, font, most) {
    const ws = String(text).split(" ").filter(Boolean), M = Math.min(most || 2, ws.length);
    const wd = (t, z) => widthOf(t, z, weight, font);
    // the split of ws into n lines with the narrowest widest line
    const split = (n, z) => {
      if (n === 1) return { m: wd(ws.join(" "), z), lines: [ws.join(" ")] };
      let best = null;
      const go = (from, left, acc) => {
        if (left === 1) {
          const l = ws.slice(from).join(" "), lines = acc.concat([l]), m = Math.max.apply(null, lines.map((x) => wd(x, z)));
          if (!best || m < best.m) best = { m: m, lines: lines };
          return;
        }
        for (let k = from + 1; k <= ws.length - left + 1 - 0; k++) if (ws.length - k >= left - 1) go(k, left - 1, acc.concat([ws.slice(from, k).join(" ")]));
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
     here. A demo is talked slowly while the hands work, so 1.0 words a second is enough when the words don't repeat. */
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
    const count = {}, grams = [];
    for (let k = 0; k + 3 < n; k++) { const g = ws.slice(k, k + 4).join(" "); grams.push(g); count[g] = (count[g] || 0) + 1; }
    let rep = 0; Object.keys(count).forEach((g) => { if (count[g] > 1) rep += count[g]; });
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
  // the words i..j exactly as heard, outer punctuation off, the first letter up
  function heard(words, i, j) {
    const s = words.slice(i, j + 1).map((w) => String(w.w).trim()).join(" ").replace(/\s+/g, " ").replace(/^[\s,.!?;:…-]+|[\s,;:…-]+$/g, "");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const count = (s) => norm(s).split(" ").filter(Boolean).length;
  // a said line too long for the screen: its first clause (to a comma or stop) when that is 3 to `max` words, else nothing
  function firstClause(words, i, j, max) {
    if (j - i + 1 <= max) return j;
    for (let k = Math.min(j, i + max - 1); k >= i + 2; k--) if (/[,.!?;:]$/.test(String(words[k].w).trim())) return k;
    return -1;
  }
  // a use label is fine when every word of it is said in that use (its own words or the 8 after them)
  function labelOk(label, words, i, j) {
    const near = new Set(words.slice(i, Math.min(words.length, j + 9)).map((w) => norm(w.w).replace(/s$/, "")));
    const ws = norm(label).split(" ").filter(Boolean).map((w) => w.replace(/s$/, ""));
    return ws.length > 0 && ws.length <= 3 && ws.every((w) => near.has(w));
  }
  // the label as it is said there (the heard spelling of those words, so it never differs from the transcript)
  function labelHeard(label, words, i, j) {
    const want = norm(label).split(" ").filter(Boolean);
    for (let k = i; k <= Math.min(words.length - 1, j + 8); k++) {
      let ok = true;
      for (let m = 0; m < want.length; m++) if (!words[k + m] || norm(words[k + m].w).replace(/s$/, "") !== want[m].replace(/s$/, "")) { ok = false; break; }
      if (ok) return { text: heard(words, k, k + want.length - 1), s: words[k].s, e: wEnd(words[k + want.length - 1]) };
    }
    return null;
  }
  const LOOK_WORDS = new Set(["look", "see", "watch", "check", "wow"]);

  /* Looks: the same answer drawn the way one real demo video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/wave3/V01-show-me-it-works/FORMATS.md). formats[0] is the first look. What build() reads:
       hook    "box" (the first sentence in a soft dark box at the top) | "sticker" (its first words big and turned,
               the rest small under them) | "plain" (white words with a soft shadow) | "none";  hookY its middle (px)
       label   "chip" (a white chip top-left) | "pill" (a small dark pill low-left) | "sticker" | "none"
       zoom    "result" (a slow push-in at the result) | "looks" (quick punch-ins on "look", "see", "watch") |
               "cutins" (a 1 s close cut-in every few seconds) | "none"
       offer   "box" | "big" | "plain" | "none": the offer line, as said, from when it is said to the end
       cut     tighten pauses (jump cuts on the gaps between sentences, never on the held result)
       order   "result": 1.6 s of the result first (muted), then the demo from the start
       end     "trim": end 1.6 s after the last word
       cap, capY  captions (the creator's own pick wins), "" = none */
  const FORMATS = [
    { id: "magic-line", name: "Line on top", ref: "https://www.tiktok.com/@theaestheticsideofhomes/video/7148086552101408042",
      hook: "box", hookY: 384, label: "none", zoom: "result", offer: "box", cut: false, cap: "subtitle", capY: 0.2 },
    { id: "one-take", name: "One take", ref: "https://www.tiktok.com/@piranhaproducts/video/7527071724005903638",
      hook: "none", label: "none", zoom: "none", offer: "none", cut: true, end: "trim", cap: "" },
    { id: "result-first", name: "Result first", ref: "https://www.tiktok.com/@piranhaproducts/video/7687693074658495766",
      hook: "none", label: "none", zoom: "none", offer: "none", order: "result", cap: "" },
    { id: "close-look", name: "Close look", ref: "https://www.tiktok.com/@piranhaproducts/video/7699930945842990358",
      hook: "none", label: "none", zoom: "looks", offer: "none", cap: "" },
    { id: "word-captions", name: "Word captions", ref: "https://www.tiktok.com/@jason.cleans/video/7569912677712022802",
      hook: "none", label: "none", zoom: "none", offer: "none", cap: "karaoke", capY: 0.5 },
    { id: "sticker-words", name: "Sticker words", ref: "https://www.tiktok.com/@homewithleanne/video/7630990696849116437",
      hook: "sticker", hookY: 1000, label: "sticker", zoom: "none", offer: "none", cap: "" },
    { id: "use-chips", name: "Use chips", ref: "https://www.tiktok.com/@sellwithtiktokshop_us/video/7637288582666800397",
      hook: "none", label: "chip", zoom: "none", offer: "none", cut: true, cap: "classic", capY: 0.72 },
    { id: "small-captions", name: "Small captions", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
      hook: "none", label: "none", zoom: "result", offer: "none", cap: "classic", capY: 0.6 },
    { id: "cut-ins", name: "Close cut-ins", ref: "https://www.tiktok.com/@tiktokforbusiness/video/7027183207250414850",
      hook: "none", label: "none", zoom: "cutins", offer: "none", cap: "classic", capY: 0.7 },
    { id: "offer-end", name: "Offer at the end", ref: "https://www.tiktok.com/@piranhaproducts/video/7698083658221079830",
      hook: "none", label: "none", zoom: "none", offer: "big", cut: true, cap: "classic", capY: 0.7 },
    { id: "use-pills", name: "Use pills", ref: "made",
      hook: "plain", hookY: 330, label: "pill", zoom: "result", offer: "plain", cut: true, end: "trim", cap: "" }
  ];
  // what a look leaves out when it doesn't name it
  const QUIET = { hook: "none", hookY: 300, label: "none", zoom: "none", offer: "none", cut: false, order: "", end: "", cap: "", capY: 0.7 };

  T.add({
    id: "review-demo", name: "Show me it works", lane: "review", look: "talk",
    about: "You use your product on camera and say what it does as it happens. It starts mid-action, names each use in your own words, and ends on the result and where to get it.",
    steps: ["Film yourself using the product and talk as you go: what it does, each use as you show it, the result, where to get it", "Ethlenos finds your first line, each use, the result and your offer line in what you said", "Every word on screen is your own. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you using your product and talking (one take is best)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 10 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Start already using it and say what it does (\"watch what this does to a stain\"). Name each use as you show it, hold the result up to the camera, and end with where to get it, in your own words", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/v01.mp4?v=w3",
    poster: "next/at/v01.jpg?v=w3",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Show me it works\". A shop owner uses their product on camera and says what it does as it happens: the first sentence while it is already working, then each use as it is shown, the result held to the camera, and where to get it.\n" +
        "RULES: only what is actually said. Every \"say\" is the transcript words copied exactly as written (even misheard), in spoken order, never reworded. " +
        "\"hook\" is the first full sentence the creator says about the product (e.g. \"Watch what this does to a red wine stain\"); if they stumble and start again, the sentence they start again with; empty if the video does not start by talking about it. " +
        "\"uses\" are up to 4 things the product is shown doing, in the order said: \"say\" is the words where that use starts (e.g. \"now the carrot\", \"then the foam cleanser\") and \"label\" is 1 to 3 of those same words that name the use, max 18 letters (e.g. \"Foam cleanser\"); never a word not said there, and never a restart or a filler (um, uh). " +
        "\"result\" is the words said as the finished result is shown (e.g. \"look at that\", \"all done\", \"here is the result\"); empty if none. " +
        "\"offer\" is the sentence that says where or how to get it, as said (e.g. \"it's in the shop now\", \"link in my bio\"); empty if none. Never invent a price, a time or a claim. " +
        "If the transcript is song lyrics or not someone talking through a product, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"hook\": {\"say\": \"\"},\n \"uses\": [{\"label\": \"\", \"say\": \"\"}],\n \"result\": {\"say\": \"\"},\n \"offer\": {\"say\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      o = o || {};
      // a look leaves out what it doesn't name; no look at all is the first look
      const F = Object.assign({}, QUIET, o.format && typeof o.format === "object" ? o.format : FORMATS[0]);
      const len = +ed.length || 0;
      words = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s)).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) ? +w.e : +w.s + 0.3 }))
        .filter((w) => w.s >= 0 && w.s < Math.max(len, 0.1)).sort((a, b) => a.s - b.s);
      if (len < 5) throw new Error("This video is too short. Film at least 10 seconds of you using the product, then try again.");
      const sp = speechProblem(words, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || Array.isArray(A) || A.notTalk) throw new Error(SAY_IT);
      const str = (x) => (x && typeof x === "object" ? String(x.say == null ? "" : x.say) : typeof x === "string" ? x : "").replace(/\s+/g, " ").trim();
      const firstAt = (t) => { let i = 0; while (i < words.length && words[i].s < t) i++; return i; };

      // 1) the hook: the first sentence, said in the first 3 seconds of talking
      const t0 = words[0].s;
      let hook = null;
      const hk = str(A.hook);
      const hi = hk ? findSaid(words, hk, 0) : -1;
      // said in the first breath, or after a false start (a restart within the first 10 s: the edit then starts there)
      if (hi >= 0 && words[hi].s <= Math.max(t0 + 3, Math.min(10, len * 0.4))) {
        let hj = endOf(words, hi, hk);
        hj = firstClause(words, hi, hj, HOOK_WORDS);
        if (hj >= hi) hook = { i: hi, j: hj, s: words[hi].s, e: wEnd(words[hj]), text: heard(words, hi, hj) };
      }

      // 2) the uses, in spoken order, each label made of the words said there
      const uses = [];
      let from = hook ? hook.j + 1 : 0;
      (Array.isArray(A.uses) ? A.uses : []).slice(0, MAX_USES + 3).forEach((u) => {
        if (uses.length >= MAX_USES || !u || typeof u !== "object") return;
        const say = str(u), lab = String(u.label == null ? "" : u.label).replace(/\s+/g, " ").trim();
        const i = say ? findSaid(words, say, from) : -1;
        if (i < 0) return;
        const j = endOf(words, i, say);
        from = i + 1;
        if (uses.length && words[i].s - uses[uses.length - 1].s < 1.5) return;   // two labels in a breath: keep the first
        const lh = lab && lab.length <= LABEL_LEN && labelOk(lab, words, i, j) ? labelHeard(lab, words, i, j) : null;
        let label = lh ? lh.text : "";
        if (label && /^(um+|uh+|er+|so|okay|ok)$/i.test(norm(label))) label = "";
        uses.push({ s: words[i].s, label: label.replace(/[.!?,;:]+$/, ""), said: lh });
      });

      // 3) the result: the words said as it is shown, after the first use (or after the first quarter)
      let res = null;
      const rv = str(A.result);
      if (rv && count(rv) <= 10) {
        let ri = findSaid(words, rv, firstAt(Math.max(len * 0.2, uses.length ? uses[0].s : 0)));
        if (ri < 0) ri = findSaid(words, rv, hook ? hook.j + 1 : 0);
        if (ri >= 0) res = { s: words[ri].s, e: wEnd(words[endOf(words, ri, rv)]) };
      }

      // 4) the offer: where to get it, as said, in the second half
      let offer = null;
      const of = str(A.offer);
      if (of) {
        const oi = findSaid(words, of, firstAt(Math.max(len * 0.4, res ? res.s : 0) - 0.01));
        const oi2 = oi >= 0 ? oi : findSaid(words, of, firstAt(len * 0.4));
        if (oi2 >= 0) {
          let oj = endOf(words, oi2, of);
          oj = firstClause(words, oi2, oj, OFFER_WORDS);
          if (oj >= oi2) offer = { s: words[oi2].s, e: wEnd(words[oj]), text: heard(words, oi2, oj) };
        }
      }
      if (!hook && !uses.length && !res && !offer) throw new Error(NOT_FOUND);

      /* 5) the cut. Source spans to keep, in order: the quiet lead-in before the first word goes (the video starts
         mid-action, as the references do); a "cut" look also tightens the pauses between sentences, but never the
         held result; an "end trim" look ends 1.6 s after the last word. */
      const last = words[words.length - 1];
      const s0 = hook ? hook.s : t0;
      // just before the first kept word, and after the last word of a false start (so none of it is heard or captioned)
      const prevEnd = hook && hook.i > 0 ? wEnd(words[hook.i - 1]) : 0;
      const a0 = s0 > 0.6 ? Math.min(s0, Math.max(0, s0 - 0.2, prevEnd + 0.02)) : 0;
      const b0 = F.end === "trim" ? Math.min(len, wEnd(last) + 1.6) : len;
      let keep = [{ a: a0, b: b0 }];
      if (F.cut) {
        keep = [];
        let a = a0;
        for (let k = 0; k + 1 < words.length; k++) {
          const ge = wEnd(words[k]), gs = words[k + 1].s;
          const held = res && ge >= res.s - 0.1 && ge <= res.s + 4;
          if (gs - ge > 0.7 && !held && ge + 0.25 > a && gs - 0.12 < b0) {
            const x = ge + 0.25, y = gs - 0.12;
            if (y - x >= 0.35) { keep.push({ a: a, b: x }); a = y; }
          }
        }
        keep.push({ a: a, b: b0 });
        keep = keep.filter((p) => p.b - p.a >= 0.2);
      }
      // source seconds -> edit seconds (a moment inside a cut lands where the next kept part starts)
      let lead = 0;
      const edit = (t) => {
        let at = lead;
        for (const p of keep) { if (t < p.a) return at; if (t <= p.b) return at + (t - p.a); at += p.b - p.a; }
        return at;
      };

      const texts = [], skip = [];
      const show = (o2, s, e) => { const st = edit(s), en = edit(e); if (en - st >= 0.4) texts.push(text(Object.assign({}, o2, { start: st, dur: en - st }))); return { s: st, e: en }; };

      // the opener (result-first): 1.6 s of the held result, muted, before the demo
      const vid = (ed.media || []).find((x) => x && x.type === "video" && Math.abs((+x.duration || 0) - len) < 0.6) || (ed.media || []).find((x) => x && x.type === "video");
      let opener = null;
      if (F.order === "result" && vid && res) {
        const r0 = clamp(res.s + 0.2, 0, Math.max(0, len - 1.6));
        let o1 = Math.min(len, r0 + 1.6);
        // re-audit 2026-12-22: the same video is read again from its start after this, so this read must not stop
        // just short of the file's end (the fast export aborts then, app-hunt B15): at the very end, or 0.6 s before it
        if (len - o1 < 0.6) o1 = len;
        opener = { mediaId: vid.id, in: o1 - 1.6 < 0 ? 0 : o1 - 1.6, out: o1, muted: true };
        lead = opener.out - opener.in;
      }

      // 6) the hook
      let hookShown = "";
      if (hook && F.hook !== "none") {
        const end = Math.max(hook.e + 0.6, hook.s + 2.6);
        if (F.hook === "box") {
          const W = wrap(hook.text, 58, FW - 2 * PAD - 100, 42, 700, FONT, 3);
          if (W) { const sp2 = show({ text: W.lines.join("\n"), size: U(W.px), weight: 700, boxOn: true, boxColor: "#000000", boxOpacity: 0.62, boxRadius: 0.2,
            y: F.hookY / FH, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }, 0, end); skip.push(sp2); hookShown = hook.text; }
        } else if (F.hook === "plain") {
          const W = wrap(hook.text, 60, FW - 2 * PAD - 80, 42, 700, FONT, 3);
          if (W) { const sp2 = show({ text: W.lines.join("\n"), size: U(W.px), weight: 700, strokeW: 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35, y: F.hookY / FH,
            animIn: "fade", animInLen: 0.25, animOut: "fade", animOutLen: 0.25 }, 0, end); skip.push(sp2); hookShown = hook.text; }
        } else if (F.hook === "sticker") {
          // the first one or two words big and turned (as the hack videos' sticker word), the rest small under them
          const ws = hook.text.split(" ");
          let n = 1;
          if (ws.length > 1 && (ws[0] + " " + ws[1]).length <= 12) n = 2;
          const big = ws.slice(0, n).join(" "), rest = ws.slice(n).join(" ");
          let bpx = 128; while (bpx > 70 && widthOf(big, bpx, 700, STICK) > FW - 2 * PAD - 120) bpx -= 4;
          if (widthOf(big, bpx, 700, STICK) <= FW - 2 * PAD - 120) {
            show({ text: big, size: U(bpx), font: STICK, weight: 700, rotate: -7, shadow: true, shOpacity: 0.45, shBlur: 0.25, y: F.hookY / FH,
              animIn: "pop", animInLen: 0.3, animOut: "fade", animOutLen: 0.2 }, 0, end);
            const W = rest ? wrap(rest, 52, FW - 2 * PAD - 120, 40, 600, FONT, 3) : null;   // re-audit 2026-12-22: was 34 px, unreadable on a phone
            if (W) show({ text: W.lines.join("\n"), size: U(W.px), weight: 600, strokeW: 0.08, shadow: true, shOpacity: 0.6, shBlur: 0.3, y: (F.hookY + bpx * 0.75 + W.lines.length * W.px * 0.6) / FH,
              animIn: "fade", animInLen: 0.25, animOut: "fade", animOutLen: 0.2 }, 0, end);
            skip.push({ s: edit(0), e: edit(end) }); hookShown = hook.text;
          }
        }
      }

      // 7) the use labels, from when each is said until the next (3.5 s at most)
      const shownUses = [];
      const offerAt = offer ? offer.s : Infinity;
      uses.forEach((u, k) => {
        if (!u.label || F.label === "none" || (hook && u.s < hook.e + 0.3) || u.s >= offerAt) return;
        const nx = k + 1 < uses.length ? uses[k + 1].s - 0.15 : Infinity;
        const end = Math.min(nx, u.s + 3.5, offerAt - 0.1, b0);
        if (end - u.s < 0.8) return;
        if (F.label === "chip") {
          const px = 52, w = widthOf(u.label, px, 700) + px * 0.64;
          show({ text: u.label, size: U(px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.3,
            x: (PAD + w / 2) / FW, y: 250 / FH, animIn: "fade", animInLen: 0.15 }, u.s, end);
        } else if (F.label === "pill") {
          const px = 50, w = widthOf(u.label, px, 600) + px * 0.64;
          show({ text: u.label, size: U(px), weight: 600, boxOn: true, boxColor: "#000000", boxOpacity: 0.6, boxRadius: 0.5,
            x: (PAD + w / 2) / FW, y: 1330 / FH, animIn: "fade", animInLen: 0.15 }, u.s, end);
        } else if (F.label === "sticker") {
          let px = 96; while (px > 56 && widthOf(u.label, px, 700, STICK) > FW - 2 * PAD - 120) px -= 4;
          if (widthOf(u.label, px, 700, STICK) > FW - 2 * PAD - 120) return;
          show({ text: u.label, size: U(px), font: STICK, weight: 700, rotate: k % 2 ? 5 : -6, shadow: true, shOpacity: 0.45, shBlur: 0.25,
            y: 1020 / FH, animIn: "pop", animInLen: 0.25 }, u.s, end);
        }
        shownUses.push(u.label);
        // re-audit 2026-12-22: the caption is no longer cut around the label's words (it read "just a on your
        // fingertips"); a short label over a full caption is how the reference chips look
      });

      // 8) the offer line, as said, held to the end
      let offerShown = "";
      if (offer && F.offer !== "none" && edit(b0) - edit(offer.s) >= 1) {
        let o2 = null;
        if (F.offer === "box") {
          const W = wrap(offer.text, 58, FW - 2 * PAD - 100, 42, 700, FONT, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, boxOn: true, boxColor: "#000000", boxOpacity: 0.62, boxRadius: 0.2, y: F.hookY / FH };
        } else if (F.offer === "big") {
          const W = wrap(offer.text, 66, FW - 2 * PAD - 60, 44, 800, FONT, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 800, strokeW: 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35, y: 900 / FH, animIn: "rise", animInLen: 0.3 };
        } else if (F.offer === "plain") {
          const W = wrap(offer.text, 58, FW - 2 * PAD - 80, 42, 700, FONT, 3);
          if (W) o2 = { text: W.lines.join("\n"), size: U(W.px), weight: 700, strokeW: 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35, y: F.hookY / FH };
        }
        if (o2) { const sp2 = show(o2, offer.s, b0); skip.push({ s: sp2.s, e: sp2.e + 1 }); offerShown = offer.text; }
      }

      // 9) the zoom, on the source's time, then laid on each kept part (a clip's keyframes count from its own start)
      const pts = [];   // [source seconds, zoom, ease]
      if (F.zoom === "result" && res) pts.push([res.s, 1, "smooth"], [res.s + 0.6, 1.09, "linear"], [Math.min(len, res.s + 3.5), 1.06, "linear"]);
      else if (F.zoom === "looks") {
        let lastAt = -9, n = 0;
        words.forEach((w) => {
          if (n >= 5 || !LOOK_WORDS.has(norm(w.w)) || w.s - lastAt < 2.2 || w.s < t0 + 1.5) return;
          lastAt = w.s; n++;
          pts.push([w.s - 0.05, 1, "out"], [w.s + 0.15, 1.22, "linear"], [w.s + 1.4, 1.22, "smooth"], [w.s + 1.7, 1, "linear"]);
        });
      } else if (F.zoom === "cutins") {
        // a close cut-in for 1 s every ~4.5 s of talk, after the hook and never on the held result
        for (let t = Math.max(t0 + 3, hook ? hook.e + 0.8 : 0); t + 1 < b0 - 1; t += 4.5) {
          if (res && t + 1 > res.s - 0.3 && t < res.s + 3) continue;
          pts.push([t - 0.034, 1, "linear"], [t, 1.3, "linear"], [t + 1, 1.3, "linear"], [t + 1.034, 1, "linear"]);
        }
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
        summary: (hookShown ? "First line \"" + hookShown + "\"" : "No first line on screen") +
          (shownUses.length ? ", uses: " + shownUses.join(", ") : uses.length ? ", " + uses.length + " use" + (uses.length === 1 ? "" : "s") + " heard" : "") +
          (res ? ", result at " + edit(res.s).toFixed(1) + " s" : "") + (offerShown ? ", offer \"" + offerShown + "\"" : offer ? ", offer heard" : "") +
          (keep.length > 1 ? ", " + (keep.length - 1) + " pause" + (keep.length === 2 ? "" : "s") + " cut" : "") + (opener ? ", the result first" : "")
      };
      if (oneClip || !vid) out.clip = clips[0] && clips[0].kf ? { zoom: clips[0].zoom, kf: clips[0].kf } : {};
      else out.clips = (opener ? [opener] : []).concat(clips);
      return out;
    }
  });
})();
