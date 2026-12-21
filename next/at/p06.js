/* ═══════════════════════════════════════════════════════════
   next/at/p06.js: Day N of ___ (auto template progress-day-n)
   Made from the progress research in ethlenos-dev (NO UPLOAD/autotemplate/examples/progress, RESEARCH-A.md A2 with A7
   folded in). Folder: examples/progress/P06-day-n. Goal: follows (a daily series).

   The evidence: the biggest numbers in the progress research are daily series (one bakery's "Day 28 of 30" at 26.4M,
   82x its usual views; small businesses' Day 1 posts at 22x to 69x). But the counter frames views, it doesn't make
   them: the 26.4M one doesn't even show its day number on screen. Each episode lands on its own words. So this
   template keeps the episode first: the creator's own talking, plain captions, the first sentence as the hook, and
   "Day 37 of opening my bakery" as a quiet label.

   One spoken video a day. What it adds:
     - the day line, small, at the start (or a corner tag, or nothing: the looks differ)
     - plain captions of what is said
     - optionally a typed line for today ("Here's 2 attempts") and a typed sign-off ("Day 38 tomorrow"): each shows
       ONLY when the creator typed it; the template never promises a next day by itself
   Series memory: the series name and the last day number are kept on this device (localStorage "vc-at-dayn"). With
   the box empty it continues the series with the next number (the same number again when it is the same video, so a
   redo doesn't skip a day). The summary always says which day and series were used, so the creator can fix them.
   The series name is only ever what the creator typed, now or on an earlier day. No AI: it is free (tokens 0).
   Everything is plain clips and editor texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const KEY = "vc-at-dayn";

  /* ── the typed lines, parsed forgivingly (no DOM: the unit test loads this part alone) ── */
  const SMALL = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
    thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const tidy = (s, n) => {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    return s.length > (n || 80) ? s.slice(0, n || 80).trim() : s;
  };
  // "37", "2,192", "2 192", "thirty seven", "thirty-seven" at the start of s: { n, rest } or null
  function leadNumber(s) {
    let m = /^#?\s*(\d{1,3}(?:[,.  ]\d{3})+|\d{1,6})(?:st|nd|rd|th)?\b\s*(.*)$/i.exec(s);
    if (m) return { n: parseInt(m[1].replace(/[^\d]/g, ""), 10), rest: m[2] };
    m = /^([a-z]+)(?:[\s-]+([a-z]+))?\b\s*(.*)$/i.exec(s);
    if (!m) return null;
    const a = m[1].toLowerCase(), b = (m[2] || "").toLowerCase();
    if (TENS[a] != null && SMALL[b] != null && SMALL[b] > 0 && SMALL[b] < 10) return { n: TENS[a] + SMALL[b], rest: m[3] };
    if (TENS[a] != null) return { n: TENS[a], rest: ((m[2] || "") + " " + m[3]).trim() };
    if (SMALL[a] != null) return { n: SMALL[a], rest: ((m[2] || "") + " " + m[3]).trim() };
    return null;
  }
  const END_WORDS = /\b(tomorrow|follow|see you|stay tuned|next one|next video|part \d+)\b/i;
  const CONNECT = /^(of|since|until|till|to|in|at|on|for|with|\/)\b|^\//i;
  /* one line: { kind: "day", n, rest, title } (it starts with a day or a number), "end" (a sign-off such as "Day 38
     tomorrow" or "Follow for day 38") or "text" (a series name or today's line) */
  function classify(line) {
    const s = tidy(line, 80);
    if (!s) return null;
    const d = /^(?:day|dag|d[ií]a|jour|tag|giorno)\s*[:#.]?\s*(.*)$/i.exec(s);
    const num = leadNumber(d ? d[1] : s);
    if (num && num.n >= 0 && num.n <= 99999 && (d || /^#?\s*\d/.test(s))) {
      let rest = num.rest.replace(/^[!.,]+\s*/, "").trim();
      if (rest && END_WORDS.test(rest) && !CONNECT.test(rest)) return { kind: "end", text: s };
      // "Day 4: POS is in" is today's title, not a series name
      const title = /^[:\-–—|]\s*/.test(rest) ? rest.replace(/^[:\-–—|]\s*/, "").trim() : "";
      if (title) rest = "";
      return { kind: "day", n: num.n, rest: rest, title: title, text: s };
    }
    if (END_WORDS.test(s)) return { kind: "end", text: s };
    return { kind: "text", text: s };
  }
  const TODAY = /^(?:so,?\s+)?(?:today|tonight|this (?:morning|afternoon|evening)|here['’]?s|here (?:is|are))\b/i;
  const seriesKey = (s) => String(s || "").toLowerCase().replace(/^(of|since|until|till)\s+/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  // a series name typed on its own ("opening my bakery") reads "of opening my bakery": the template's own frame
  const asSeries = (s) => { s = tidy(s, 60).replace(/[.!]+$/, ""); return !s ? "" : CONNECT.test(s) ? s : "of " + s; };

  function readStore() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && typeof v === "object" && +v.day >= 0 ? v : null; } catch (e) { return null; }
  }
  function writeStore(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }

  /* What this episode is: { n (or null), series, title, today, end, how }. lines: the typed lines; store: what this
     device remembers ({series, day, key}); key: this video ("name|seconds"), so a redo of the same video keeps its day */
  function resolve(lines, store, key) {
    const L = (lines || []).map(classify).filter(Boolean);
    let day = null, end = "", name = "", today = "";
    L.forEach((x, i) => {
      if (x.kind === "day" && !day) day = x;
      else if (x.kind === "end" && !end) end = x.text;
      // RB-PX 2026-12-19: a first line that reads as today's line ("Today I'm icing", "Here's 2 attempts") is today's
      // line, never a series name (it read "Day 1 of Today I'm icing")
      else if (x.kind === "text" && i === 0 && !name && !TODAY.test(x.text)) name = x.text;
      else if (x.kind === "text" && !today) today = x.text;
      else if (x.kind === "day" && !today) today = x.text;
    });
    if (name && day) { today = today || name; name = ""; }   // "Here's 2 attempts" above the day line: today's line
    const same = !!(store && key && store.key === key);
    const out = { n: null, series: "", title: "", today: today, end: end, how: "" };
    if (day) {
      out.n = day.n; out.title = day.title;
      if (day.rest) { out.series = day.rest; out.how = "typed"; }
      else if (store && store.series) { out.series = store.series; out.how = "typed-number"; }
      else out.how = "typed-number";
    } else if (name) {
      out.series = asSeries(name);
      if (store && seriesKey(store.series) === seriesKey(out.series)) { out.n = same ? +store.day : +store.day + 1; out.how = same ? "same" : "next"; }
      else { out.n = 1; out.how = "new"; }
    } else if (store) {
      out.series = store.series || ""; out.n = same ? +store.day : +store.day + 1; out.how = same ? "same" : "next";
    } else out.how = "none";
    // only a sign-off naming the next day ("Day 38 tomorrow"): today is the day before it, in the creator's own count
    const nx = !day && end ? /\bday\s*#?\s*(\d{1,6})\b/i.exec(end) : null;
    if (nx && +nx[1] >= 2 && out.n !== +nx[1] - 1) { out.n = +nx[1] - 1; out.how = "from-end"; }
    return out;
  }
  const fmtN = (n) => (n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : String(n));
  const dayText = (r) => (r.n == null ? "" : "Day " + fmtN(r.n));
  const fullText = (r) => {
    const d = dayText(r);
    if (!d) return "";
    if (r.title) return d + ": " + r.title;
    if (!r.series) return d;
    return /^\//.test(r.series) ? d + r.series : d + " " + r.series;
  };

  const API = { classify: classify, resolve: resolve, fullText: fullText, dayText: dayText, KEY: KEY, readStore: readStore };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const norm = T.norm;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", INK = "#141418";
    const PAD = 80, MAXW = FW - 2 * PAD - 40;
    const MIN_WORDS = 6, MIN_WPS = 0.6;
    const NO_TALK = "This template captions today's episode as you talk, and not enough talking was heard. Film yourself saying what you're doing today (to the camera or over the footage), then try again.";
    const MUSIC = "This sounds like music more than talking. This template captions what you say in today's episode: record yourself talking it through, then try again. You can add a song after.";
    const FIRST = "Type your day line the first time, like \"Day 1 of opening my bakery\". After that you can leave it empty: Ethlenos counts on from the last day on this phone.";
    const ONE = "Add one video of today's episode, with you talking, then try again.";

    let ctx = null;
    function widthOf(t, px, weight) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + FONT + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // one line if it fits, else two balanced lines; the size shrinks (to min) until it fits
    function wrap2(t, px, maxW, min, weight) {
      const wd = (s) => widthOf(s, px, weight), words = String(t).split(" ");
      for (; px >= min; px -= 2) {
        if (wd(t) <= maxW) return { lines: [t], px: px };
        let best = null;
        for (let k = 1; k < words.length; k++) {
          const a = words.slice(0, k).join(" "), b = words.slice(k).join(" "), m = Math.max(wd(a), wd(b));
          if (m <= maxW && (!best || m < best.m)) best = { m: m, lines: [a, b] };
        }
        if (best) return { lines: best.lines, px: px };
      }
      return { lines: [t], px: min };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.25 }, o);
    }

    /* Is it someone talking? (the same sums as next/at/_speech.js; a daily vlog can have long quiet b-roll, so the
       words-per-second floor is lower here than for a step-by-step template) */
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
      if (n < MIN_WORDS || wps < MIN_WPS) return NO_TALK;
      if (ly >= 0.5 || (wps < 1.2 && ly >= 0.3)) return MUSIC;
      return "";
    }

    // the first sentence, as said: from the first word to a . ? ! or a pause, 3 to 12 words; "" when there is none
    function firstSentence(words, from) {
      if (!words.length) return null;
      const out = [];
      for (let i = from || 0; i < words.length && out.length < 13; i++) {
        out.push(words[i]);
        const w = String(words[i].w), next = words[i + 1];
        // a comma after 6+ words also closes it: the transcriber often writes "…catering order," where the voice ends the sentence
        if (/[.?!]["”)]?$/.test(w) || (/,$/.test(w) && out.length >= 6) || !next || next.s - words[i].e >= 0.5) break;
      }
      if (out.length < 3 || out.length > 12) return null;
      const last = String(out[out.length - 1].w);
      const after = words[(from || 0) + out.length];
      if (!/[.?!]["”)]?$/.test(last) && !(/,$/.test(last) && out.length >= 6) && after && after.s - out[out.length - 1].e < 0.5) return null;
      /* RB-PX 2026-12-19: the said words without "um"/"uh" and a word said twice in a row ("of of"), as the captions
         show them; the line read "So, um, day 12 of of opening my coffee cart" */
      const kept = [];
      out.forEach((w) => {
        const t = String(w.w).trim(), k = norm(t);
        if (!k || FILL.has(k)) { if (kept.length && /[.?!,]$/.test(t)) kept[kept.length - 1] = kept[kept.length - 1].replace(/[,;:]?$/, t.slice(-1)); return; }
        if (kept.length && norm(kept[kept.length - 1]) === k) { kept[kept.length - 1] = t; return; }
        kept.push(t);
      });
      if (kept.length < 3) return null;
      const t = kept.join(" ").replace(/[\s,;:.]+$/, "").replace(/^(?:so|okay|ok|alright)\b[\s,]+/i, "").replace(/^[\s,;:]+/, "");
      return t ? { text: t.charAt(0).toUpperCase() + t.slice(1), s: out[0].s, e: out[out.length - 1].e, n: out.length } : null;
    }
    const FILL = new Set(["um", "uh", "umm", "uhm", "erm", "er", "hmm", "mm"]);
    // a first sentence that only says the day ("Day 12 of opening my coffee cart") would repeat the day line: the next one
    const saysDay = (t) => /\bday\s+(?:#?\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[a-z]+teen|twenty|thirty|forty|fifty)\b/i.test(t);
    function hookLine(words) {
      const a = firstSentence(words, 0);
      if (!a || !saysDay(a.text)) return a;
      const b = firstSentence(words, a.n);
      return b && !saysDay(b.text) ? b : null;
    }

    /* The looks. Each copies one real daily-series video (ref) or is made plain. Places are pixels on 1080 x 1920.
       counter: two (Day N over the series, two lines) / one (one line, today's line under it) / corner (a small
                "Day N" top-left) / number ("Day N" only, big, for a moment) / hook (Day N over the first sentence, as
                said) / pill (one line on a white pill, low) / end (the day line on the last seconds instead) / none
       y:       its height; hold: seconds on screen ("all" = the whole video)
       cap:     the caption style (null = no captions, as the real one has), capY its height
       cut:     lead = only the quiet before the first word is cut / tight = every pause over half a second is cut
       end:     how a typed sign-off shows: small (a quiet line at the top) / card (a white card in the middle) */
    const FORMATS = [
      { id: "top-two", name: "Day line on top", ref: "https://www.tiktok.com/@lesbeancoffeee/video/7601907131830340886",
        counter: "two", y: 250, hold: "all", cap: "classic", capY: 0.66, cut: "lead", end: "small" },
      { id: "held-line", name: "Held all the way", ref: "https://www.tiktok.com/@lesbeancoffeee/video/7605338040533306646",
        counter: "one", y: 230, hold: "all", cap: "minimal", capY: 0.74, cut: "lead", end: "small" },
      { id: "captions-only", name: "No counter", ref: "https://www.tiktok.com/@bakedbynech/video/7618959620320677133",
        counter: "none", cap: "classic", capY: 0.6, cut: "lead", end: "small" },
      { id: "first-line", name: "Day and first line", ref: "https://www.tiktok.com/@fabledfarmsourdough/video/7669477429743783181",
        counter: "hook", y: 300, hold: 0, cap: null, capY: 0.66, cut: "lead", end: "small" },
      { id: "tight-cuts", name: "Tight cuts", ref: "https://www.tiktok.com/@thedrinkdistrict/video/7647688968527449357",
        counter: "two", y: 250, hold: 3, cap: "punch", capY: 0.62, cut: "tight", end: "small" },
      { id: "word-at-a-time", name: "One word at a time", ref: "https://www.tiktok.com/@thedrinkdistrict/video/7651047850565979406",
        counter: "number", y: 330, hold: 2.5, cap: "one-word", capY: 0.62, cut: "tight", end: "small" },
      { id: "title-line", name: "Day and title", ref: "https://www.tiktok.com/@sideserfcakes/video/7673184337180773663",
        counter: "one", y: 260, hold: 4, cap: "classic", capY: 0.68, cut: "lead", end: "small" },
      { id: "sign-off", name: "Sign-off card", ref: "https://www.tiktok.com/@bakedbynech/video/7609017382480252174",
        counter: "two", y: 250, hold: 4, cap: "classic", capY: 0.6, cut: "lead", end: "card" },
      { id: "corner-tag", name: "Small corner tag", ref: "made",
        counter: "corner", y: 250, hold: "all", cap: "classic", capY: 0.66, cut: "lead", end: "small" },
      { id: "low-pill", name: "Label down low", ref: "made",
        counter: "pill", y: 1150, hold: 4, cap: "minimal", capY: 0.42, cut: "lead", end: "small" },
      { id: "day-at-end", name: "Day at the end", ref: "made",
        counter: "end", y: 860, hold: 3, cap: "classic", capY: 0.66, cut: "lead", end: "small" }
    ];

    T.add({
      id: "progress-day-n", name: "Day N of ___", lane: "change", look: "talk",
      ai: false, tokens: 0,
      about: "One spoken video a day for your series. Your own words lead, with plain captions and a quiet \"Day 37 of opening my bakery\" line. Type your day line once: after that, leave the box empty and it counts on from your last day on this phone.",
      steps: ["Film today's episode and talk it through. Open with what happens today", "Type your day line (\"Day 1 of opening my bakery\") the first time; later, leave it empty to count on", "It adds captions and the day line. You can change any of it after"],
      needs: [
        { id: "one", say: "One video of today's episode, with you talking", check: (m) => m.length === 1 && m[0].type === "video" },
        { id: "len", say: "8 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 8 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
        { id: "say", say: "Open with what happens today, not the day number: the episode is the hook, the day line only frames it", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
      ],
      labels: { say: "Your day line", what: "day line", placeholder: "Day 1 of opening my bakery\nHere's how it went\nDay 2 tomorrow", min: 0, max: 3, maxLen: 60, open: true,
        note: "First line: your day, like \"Day 37 of opening my bakery\", just \"37\", or a new series name. Leave it empty to count on from your last day on this phone. A line for today, or a sign-off like \"Day 38 tomorrow\", shows only if you type it." },
      formats: FORMATS,
      preview: "next/at/p06.mp4?v=0.136.0",
      poster: "next/at/p06.jpg?v=0.136.0",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        const media = ((ed && ed.media) || []).filter((m) => m && m.type === "video");
        const m = media[0];
        if (!m) throw new Error(ONE);
        const dur = +ed.length || +m.duration || 0;
        words = (words || []).filter((w) => w && norm(w.w) && w.s < dur);
        const sp = speechProblem(words, dur);
        if (sp) throw new Error(sp);

        // 1) which day: the typed lines, else this phone's memory
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => tidy(x, 60)).filter(Boolean).slice(0, 3) : [];
        const store = readStore();
        const key = String(m.name || "") + "|" + dur.toFixed(1);
        const R = resolve(typed, store, key);
        if (R.n == null && F.counter !== "none") throw new Error(FIRST);

        // 2) the cut: the quiet before the first word goes (over a second of it); tight looks also cut every pause
        const segs = [];
        const lead = words[0].s > 1.0 ? Math.max(0, words[0].s - 0.3) : 0;
        if (F.cut === "tight") {
          let a = lead, b = words[0].e;
          for (let i = 1; i < words.length; i++) {
            if (words[i].s - b > 0.55) { segs.push([a, Math.min(dur, b + 0.2)]); a = Math.max(b + 0.2, words[i].s - 0.12); }
            b = Math.max(b, words[i].e);
          }
          segs.push([a, Math.min(dur, b + 3.5)]);   // the payoff after the last word stays (up to 3.5 s)
        } else segs.push([lead, dur]);
        const clips = segs.filter((s) => s[1] - s[0] > 0.12).map((s) => ({ mediaId: m.id, in: s[0], out: s[1] }));
        let len = 0; const starts = clips.map((c) => { const t = len; len += c.out - c.in; return t; });
        // a time in the video -> its time in the edit (a time cut away lands where the next part starts)
        const at = (t) => {
          for (let k = 0; k < clips.length; k++) {
            if (t < clips[k].in) return starts[k];
            if (t <= clips[k].out) return starts[k] + (t - clips[k].in);
          }
          return len;
        };

        const texts = [];
        const day = dayText(R), full = fullText(R);
        const holdFor = (h) => (h === "all" ? len : Math.min(len, h));
        // today's typed line, under the counter (or at the top when the look has no counter there)
        let todayY = null, todayDur = Math.min(len, 4.5);
        const lineAt = (s, y, start, dur, px) => {
          const W2 = wrap2(s, px || 46, MAXW, 32, 600);
          texts.push(text({ text: W2.lines.join("\n"), start: start, dur: dur, size: U(W2.px), weight: 600, y: (y + (W2.lines.length - 1) * W2.px * 0.6) / FH,
            animIn: "fade", animInLen: 0.25, animOut: dur < len - start - 0.05 ? "fade" : null, animOutLen: 0.3 }));
          return y + W2.lines.length * W2.px * 1.2;
        };

        // 3) the day line, in the look's way
        let hook = null;
        const c = F.counter;
        if (c === "two" || c === "one" || c === "number" || c === "pill") {
          const d = holdFor(F.hold), fades = d < len - 0.05;
          const base = { start: 0, dur: d, animIn: "fade", animInLen: 0.2, animOut: fades ? "fade" : null, animOutLen: 0.35 };
          let bottom = F.y;
          if (c === "two") {
            const W1 = wrap2(day, 72, MAXW, 48, 800);
            texts.push(text(Object.assign({}, base, { text: day, size: U(W1.px), weight: 800, y: F.y / FH })));
            bottom = F.y + W1.px * 0.75;
            const second = R.title || R.series;
            if (second) {
              const W2 = wrap2(second, 52, MAXW, 34, 600);
              const y2 = bottom + 18 + W2.px * 0.6 + (W2.lines.length - 1) * W2.px * 0.6;
              texts.push(text(Object.assign({}, base, { text: W2.lines.join("\n"), size: U(W2.px), weight: 600, y: y2 / FH })));
              bottom = y2 + W2.lines.length * W2.px * 0.65;
            }
          } else if (c === "one") {
            const W2 = wrap2(full, 56, MAXW, 36, 700);
            const y = F.y + (W2.lines.length - 1) * W2.px * 0.6;
            texts.push(text(Object.assign({}, base, { text: W2.lines.join("\n"), size: U(W2.px), weight: 700, y: y / FH })));
            bottom = y + W2.lines.length * W2.px * 0.65;
          } else if (c === "number") {
            const px = wrap2(day, 104, MAXW, 60, 800).px;
            texts.push(text(Object.assign({}, base, { text: day, size: U(px), weight: 800, strokeW: 0.03, y: F.y / FH })));
            bottom = F.y + px * 0.7;
          } else if (c === "pill") {
            const W2 = wrap2(full, 50, MAXW - 60, 32, 600);
            const w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px, 600))) + W2.px * 1.3;
            texts.push(text(Object.assign({}, base, { text: W2.lines.join("\n"), size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
              boxOpacity: 0.95, boxRadius: W2.lines.length > 1 ? 0.3 : 0.5, x: (PAD + w / 2) / FW, y: F.y / FH })));
            bottom = null;   // today's line goes on top instead
          }
          if (R.today) { if (bottom != null) { todayY = bottom + 46; todayDur = d; } else todayY = 300; }
        } else if (c === "corner") {
          const px = 44, w = widthOf(day, px, 700);
          texts.push(text({ text: day, start: 0, dur: holdFor(F.hold), size: U(px), weight: 700, shOpacity: 0.6, x: (PAD + w / 2) / FW, y: F.y / FH, animIn: "fade", animInLen: 0.2 }));
          if (R.today) todayY = 360;
        } else if (c === "hook") {
          // Day N over the first sentence, as said, held until a beat after it ends
          hook = hookLine(words);
          const dEnd = hook ? Math.max(at(hook.e) + 1.6, 4) : 4.5;
          const d = Math.min(len, dEnd);
          const W1 = wrap2(day, 72, MAXW, 48, 800);
          texts.push(text({ text: day, start: 0, dur: d, size: U(W1.px), weight: 800, y: F.y / FH, animIn: "fade", animInLen: 0.2, animOut: d < len - 0.05 ? "fade" : null, animOutLen: 0.35 }));
          let y = F.y + W1.px * 0.75 + 20;
          const line = hook ? hook.text : R.title || R.series;
          if (line) {
            const W2 = wrap2(line, 52, MAXW, 34, 600);
            const y2 = y + W2.px * 0.6 + (W2.lines.length - 1) * W2.px * 0.6;
            texts.push(text({ text: W2.lines.join("\n"), start: 0, dur: d, size: U(W2.px), weight: 600, y: y2 / FH, animIn: "fade", animInLen: 0.2,
              animOut: d < len - 0.05 ? "fade" : null, animOutLen: 0.35 }));
            y = y2 + W2.lines.length * W2.px * 0.65;
          }
          if (R.today) { todayY = y + 46; todayDur = d; }
        } else if (c === "end") {
          if (R.today) todayY = 300;
        } else if (R.today) todayY = 300;   // none
        if (R.today && todayY != null) lineAt(R.today, todayY, 0, todayDur, 44);

        // 4) the end: a typed sign-off (never one of ours), and the "Day at the end" look's day line. The sign-off sits at
        //    the top, or under whatever is still held there at the end
        let endY = c === "end" ? 560 : 300;
        if (F.hold === "all" && c === "corner" && R.today) endY = 460;
        if (F.hold === "all" && c !== "corner") endY = (todayY != null && todayDur >= len - 0.05 ? todayY : F.y) + 200;
        const tail = Math.min(3, Math.max(1.5, len * 0.2));
        if (c === "end" && full) {
          const W2 = wrap2(full, 60, MAXW, 38, 700);
          texts.push(text({ text: W2.lines.join("\n"), start: Math.max(0, len - tail), dur: tail, size: U(W2.px), weight: 700, y: (F.y + (W2.lines.length - 1) * W2.px * 0.6) / FH,
            animIn: "fade", animInLen: 0.35 }));
        }
        if (R.end) {
          const t0 = Math.max(0, len - tail);
          if (F.end === "card") {
            const W2 = wrap2(R.end, 56, MAXW - 80, 34, 600);
            texts.push(text({ text: W2.lines.join("\n"), start: t0, dur: len - t0, size: U(W2.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
              boxOpacity: 0.95, boxRadius: 0.3, y: (c === "end" ? 560 : 860) / FH, animIn: "fade", animInLen: 0.35 }));
          } else lineAt(R.end, endY, t0, len - t0, 46);
        }

        // 5) remember the series on this phone (the next empty box counts on from here)
        if (R.n != null) writeStore({ series: R.series || "", day: R.n, key: key, t: Date.now() });

        const used = R.n == null ? "No day number yet (type \"Day 1 of …\" to start a series)" :
          "\"" + (full || day) + "\"" + ({
            typed: " as you typed it", "typed-number": R.series ? " (your number; series from your last day on this phone)" : " (your number)",
            next: " (counted on from Day " + fmtN(R.n - 1) + " on this phone: type a number to change it)",
            same: " (the same video as last time, so the same day)",
            new: " (a new series, so Day 1: type a number to change it)",
            "from-end": " (the day before the one in your sign-off)" }[R.how] || "");
        const shown = c === "none" ? "; the day isn't shown in this look" : "";
        return {
          clips: clips,
          texts: texts,
          sfx: [],
          captions: (opt.capStyle || F.cap) ? { style: opt.capStyle || F.cap, y: F.capY } : undefined,
          summary: used + shown + (hook ? ", first line \"" + hook.text + "\"" : "") + (R.today ? ", today's line \"" + R.today + "\"" : "") +
            (R.end ? ", sign-off \"" + R.end + "\"" : "") + (F.cut === "tight" && clips.length > 1 ? ", " + (clips.length - 1) + " pauses cut" : lead > 0 ? ", the quiet start trimmed" : "") + "."
        };
      }
    });
    return true;
  }

  // it can load before or after autotemplates.js
  if (!install()) {
    let tries = 0;
    const again = () => { if (!install() && ++tries < 40) setTimeout(again, 100); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", again, { once: true }); else setTimeout(again, 0);
  }
})();
