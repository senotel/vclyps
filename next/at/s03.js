/* ═══════════════════════════════════════════════════════════
   next/at/s03.js: Ask the customer (auto template story-ask-customer)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "5. Ask the customer (tiny mic)"). Folder: examples/wave3/S03-ask-customer. Goal: social proof (real customers on
   camera, in their own words), which builds trust and brings comments.

   The real ones (a campus "rate 1 to 10" at 9.4M views, a street "dating in ___" at 583K, a walk-up at 7.7M, a
   street "go-to coffee order" at 115K, a cafe's staff version) all run the same way: one question, the mic held
   out, one answer per person, cut tight. Either the question sits on screen the whole time (a typed topic line or
   box) and the faces carry it, or the question is heard and captioned each time. Each new face is the reason to keep
   watching; the best answer is saved for last.
     - the FIRST video is the asking: the app hears only that one, so the answers are cut from it (keep filming
       between people, or join your clips into one video first). It plays with its own sound
     - any other clips (optional) are the thing being talked about (the order being made, the product); two looks
       end on them
     - text: the typed question as typed (or, when nothing is typed, the question as it was asked); the answers only
       as said (captions, or the said score shown big); typed name tags only as typed, and only when there is one
       for every answer. Nothing says who someone is or what they think beyond what is heard
   The AI only points at the said question, each answer (and the question asked just before it) and a said score,
   and picks which answer to end on. Everything is plain clips, texts and captions, editable after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp || ((v, a, b) => Math.min(b, Math.max(a, v)));
    const norm = T.norm || ((s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
    const findSaid = T._findSaid;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", SERIF = "DM Serif Display", INK = "#141418";
    const MAX_CLIPS = 12, MAX_Q = 80, MAX_TAG = 32, MAX_ANS = 8, MAX_ANS_WORDS = 45;
    const MSG_NONE = "Add your video first: you asking people your question, with their answers (sound on).";
    const MSG_VIDEO = "This template plays the answers with their sound, so it needs a video. Add the video of you asking first.";
    const MSG_ANS = "No answers were heard in the first video. Put the video of you asking people (sound on) first, keep filming between people or join your clips into one video, then try again.";
    const MSG_SHORT = "The answers are too short to show. Film a few seconds of each person answering, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }
    // wrapped into at most maxLines balanced lines no wider than maxW, shrinking to min; never drops a word
    function wrapN(t, px, maxW, min, weight, maxLines, font) {
      const words = String(t).split(" ").filter(Boolean);
      const greedy = (w, z) => {
        const out = []; let line = "";
        for (const x of words) { const test = line ? line + " " + x : x; if (line && widthOf(test, z, weight, font) > w) { out.push(line); line = x; } else line = test; }
        if (line) out.push(line);
        return out;
      };
      for (let z = px; z >= min; z -= 2) {
        if (words.some((x) => widthOf(x, z, weight, font) > maxW)) continue;
        const L = greedy(maxW, z);
        if (L.length > maxLines) continue;
        let lo = maxW * 0.4, hi = maxW;
        for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (greedy(mid, z).length <= L.length && !words.some((x) => widthOf(x, z, weight, font) > mid)) hi = mid; else lo = mid; }
        const B = greedy(hi, z);
        return { lines: B.length <= L.length ? B : L, px: z };
      }
      return { lines: greedy(maxW, min), px: min };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
    }
    // a heard word as it is shown: its own letters, without the commas and full stops around it (a "?" or "!" stays)
    const clean = (w) => String(w == null ? "" : w).trim().replace(/^[\s"“”‘(\[,.;:…\-–—]+/, "").replace(/[\s"“”(\[\],.;:…\-–—]+$/, "").replace(/^'+|'+$/g, "");
    const FILL = new Set(["um", "uh", "uhm", "umm", "erm", "er", "hmm", "mm"]);
    const shownW = (w) => (FILL.has(norm(w)) ? "" : clean(w));
    const endOfWord = (w) => (+w.e > +w.s ? +w.e : +w.s + 0.3);
    // the index of the last word of a phrase said from word i (a heard word may hold two of the phrase's)
    function endOf(words, i, phrase) {
      const want = norm(phrase);
      let s = "";
      for (let k = i; k < Math.min(words.length, i + 60); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
      return Math.min(words.length - 1, i);
    }
    function isTalk(words) {
      const toks = words.map((w) => norm(w.w)).filter(Boolean);
      if (toks.length < 4) return false;
      if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words) < (window.EthSpeech.LYRICS_AT || 0.5);
      return true;
    }
    // a said score as digits ("eight" → 8, "8/10" → 8); null when the word is not a number
    const NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
    function numOf(w) {
      const s = String(w == null ? "" : w).trim().toLowerCase();
      const m = /^(\d{1,3})(?:[.,]5)?(?:\/10)?[.,!?]*$/.exec(s);
      if (m) return /[.,]5/.test(s) ? s.replace(/\/10.*$|[!?]+$/g, "").replace(/[.,]$/, "").replace(",", ".") : String(+m[1]);
      const k = norm(s);
      return NUM[k] != null ? String(NUM[k]) : null;
    }

    /* The looks. Each copies one real "ask the customer" video (ref). Times are seconds.
       lead: seconds kept before an answer; tail: after it; max: the longest answer kept; n: how many answers at most
       ask: the question as asked to each person is kept (and captioned) before their answer
       head: how the question sits on screen (top = small white at the top, all video / box = a green box at the top /
       line = one line held low over the faces / shrink = huge for a second, then small at the top / said = the
       question asked to each person, as a header over their answer / none = only when nothing is heard asked first)
       cap: caption style (null = no word captions); capY; score: the said score big; grid: the faces in a 2x2 grid at
       the end with their said scores; walk: the seconds of walking up kept before the first question; tags: the typed
       name tags; whoosh: a whoosh on each cut; product: the other clips (the thing talked about) end it; best: the
       chosen answer goes last */
    const CLEAR = { product: false, ask: false, walk: 0, score: false, grid: false, tags: false, whoosh: false, best: false, cap: null, capY: 0.66 };
    const FORMATS = [
      { id: "topic-box", name: "Topic box", ref: "https://www.tiktok.com/@streetcents/video/7164482078443048197",
        lead: 0.25, tail: 0.4, max: 8, n: 7, head: "box", cap: "minimal", capY: 0.68, product: true, best: true },
      { id: "rate-it", name: "Rate it 1 to 10", ref: "https://www.tiktok.com/@josephgskim/video/7202851010484702510",
        lead: 0.25, tail: 0.6, max: 12, n: 6, ask: true, head: "none", cap: "fade", capY: 0.58, score: true, best: true },
      { id: "held-line", name: "One held line", ref: "https://www.tiktok.com/@interviewingstrangers/video/7259975321544396074",
        lead: 0.25, tail: 0.45, max: 9, n: 8, head: "line", cap: null, best: true },
      { id: "walk-up", name: "Walk-up", ref: "https://www.tiktok.com/@theschoolofhardknocks/video/7701032536281074974",
        lead: 0.3, tail: 0.6, max: 16, n: 4, ask: true, walk: 2.4, head: "none", cap: "editorial", capY: 0.5, best: true },
      { id: "behind-counter", name: "Behind the counter", ref: "https://www.tiktok.com/@cheekygrincoffee/video/7539328984186735878",
        lead: 0.3, tail: 0.5, max: 10, n: 6, ask: true, head: "none", cap: "minimal", capY: 0.8, best: true },
      { id: "score-grid", name: "Scores grid", ref: "https://www.tiktok.com/@josephgskim/video/7202851010484702510",
        lead: 0.25, tail: 0.5, max: 10, n: 4, head: "top", cap: "fade", capY: 0.6, score: true, grid: true, best: false },
      { id: "fast-five", name: "Fast five", ref: "https://www.tiktok.com/@interviewingstrangers/video/7259975321544396074",
        lead: 0.1, tail: 0.25, max: 3, n: 5, head: "shrink", cap: "clean", capY: 0.66, whoosh: true, best: true },
      { id: "their-order", name: "Their order, made", ref: "https://www.tiktok.com/@streetcents/video/7164482078443048197",
        lead: 0.25, tail: 0.4, max: 8, n: 5, head: "top", cap: "minimal", capY: 0.68, product: true, best: false },
      { id: "name-tags", name: "Name tags", ref: "https://www.tiktok.com/@interviewingstrangers/video/7259975321544396074",
        lead: 0.25, tail: 0.45, max: 9, n: 8, head: "top", cap: null, tags: true, best: false },
      { id: "hot-seat", name: "Hot seat", ref: "https://www.tiktok.com/@josephgskim/video/7202851010484702510",
        lead: 0.2, tail: 0.5, max: 10, n: 4, ask: true, head: "said", cap: "fade", capY: 0.62, score: true, best: false }
    ];

    T.add({
      id: "story-ask-customer", name: "Ask the customer", lane: "story", look: "talk",
      input: "media", speech: true, tokens: 3,
      about: "One question, many answers. Hold the mic out to your customers; each answer is cut tight, your question stays on screen or is heard each time, and most looks end on the best answer.",
      steps: ["Film yourself asking customers one question, one after another, in one video with the sound on", "Type your question (or just ask it on camera)", "Ethlenos cuts each answer tight; most looks keep the best one for last. You can change any of it after"],
      needs: [
        { id: "clips", say: "One video of you asking people your question, with their answers (keep filming between people, or join your clips first)", check: (m) => m.some((x) => x.type === "video") },
        { id: "ok", say: "Ask people before you film them, and before you post", tip: true },
        { id: "more", say: "More clips (optional): the thing they're talking about, shown at the end in some looks", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your question", what: "question", placeholder: "What's your go-to order here?\nMaya, regular\nSam, first visit", min: 0, max: 9, maxLen: MAX_Q, open: true,
        note: "Line 1 is your question, shown as you type it (leave it empty to use the question as you asked it). More lines are optional name tags, one per person in the order filmed, shown only in the Name tags look." },
      formats: FORMATS,
      preview: "next/at/s03.mp4?v=w3",
      poster: "next/at/s03.jpg?v=w3",
      prompt(words, opt) {
        opt = opt || {};
        const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Ask the customer\". A small business owner holds a mic out to customers or passers-by and asks one question (\"what's your go-to order?\", \"rate our croissant 1 to 10\"). The video is cut to one answer per person; the best answer goes last.\n" +
          "RULES: only what is actually said. Every \"say\" is a run of transcript words copied exactly as written (even misheard), in spoken order. Never reword, summarise or add a word. " +
          "\"question\" is the owner's question the first time it is asked, 3 to 16 words; empty if it is never asked out loud. " +
          "\"answers\" are the answers in the order said, one per person (at most 8): \"say\" is the whole answer from its first word to its last, 1 to 40 words, never including the question; \"ask\" is the question as asked to that person just before their answer (empty if not heard); \"score\" is only the number word of a rating said in the answer, copied as written (e.g. \"eight\", \"10\"), else empty. Skip hellos, thank-yous and anything that is not an answer. " +
          "\"last\" is the index in answers of the best one to end on (the funniest or most heartfelt). " +
          "If the transcript is song lyrics, or nobody answers a question, return {\"notTalk\": true}.\n" +
          "JSON to return:\n{\n \"question\": {\"say\": \"\"},\n \"answers\": [{\"ask\": {\"say\": \"\"}, \"say\": \"\", \"score\": \"\"}],\n \"last\": 0\n}\n" +
          (opt.labels && opt.labels.length ? "The creator's typed question (context only, never copy it into a say): " + String(opt.labels[0]).slice(0, 120) + "\n" : "") +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what was actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        // formats[0]'s end shots belong to it alone: the other looks set what they use and inherit nothing else from it
        const F = Object.assign({}, FORMATS[0], opt.format ? CLEAR : {}, opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        const Tm = media.find((m) => m.type === "video");
        if (!Tm) throw new Error(MSG_VIDEO);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.filter((m) => m === Tm).concat(media.filter((m) => m !== Tm).slice(0, MAX_CLIPS - 1)); }
        const others = media.filter((m) => m !== Tm);
        const TD = +Tm.duration;
        const isImg = (m) => m.type === "image";
        const raw = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)) : [];
        const Q = tidy(raw[0], MAX_Q);
        const tags = raw.slice(1).map((x) => tidy(x, MAX_TAG)).filter(Boolean);
        const typed = [Q].concat(tags).filter(Boolean);
        const W = (Array.isArray(words) ? words : []).filter((w) => w && String(w.w == null ? "" : w.w).trim() && isFinite(+w.s) && +w.s >= 0 && +w.s < TD + 0.5);
        const BAG = T.saidBag ? T.saidBag(W, typed) : null;
        const keep = (s) => (T.keepSaid ? T.keepSaid(s, W, typed, BAG) : s);

        // ── 1) the said lines, found where the AI pointed and shown as the transcript has them ──
        const talk = isTalk(W) && A && typeof A === "object" && !Array.isArray(A) && !A.notTalk;
        const sayStr = (x) => (typeof x === "string" ? x.trim() : x && typeof x === "object" && typeof x.say === "string" ? x.say.trim() : "");
        function locate(s, from, maxWords) {
          if (!s || !norm(s)) return null;
          const i = findSaid(W, s, from);
          if (i < 0) return null;
          const j = endOf(W, i, s);
          if (j - i + 1 > maxWords) return null;
          const st = +W[i].s, en = Math.min(TD, endOfWord(W[j]));
          if (en <= st) return null;
          const shown = W.slice(i, j + 1).map((w) => shownW(w.w)).filter(Boolean).join(" ");
          if (!shown || !keep(shown)) return null;
          return { i: i, j: j, s: st, e: en, text: shown };
        }
        const asked = talk && Array.isArray(A.answers) ? A.answers : [];
        let answers = [];
        let from = 0;
        asked.forEach((x, k) => {
          if (answers.length >= MAX_ANS || !x || typeof x !== "object") return;
          const a = locate(sayStr(x), from, MAX_ANS_WORDS);
          if (!a) return;
          // the question asked just before it (never inside the last answer, never long before)
          let q = null;
          const qs = sayStr(x.ask);
          if (qs) { const c = locate(qs, from, 24); if (c && c.j < a.i && c.s >= a.s - 12) q = c; }
          // the said score: a number word inside the answer
          let score = null;
          const sc = typeof x.score === "string" || typeof x.score === "number" ? String(x.score).trim() : "";
          if (sc && numOf(sc.split(/\s+/)[0]) != null) {
            const want = numOf(sc.split(/\s+/)[0]);
            for (let k2 = a.i; k2 <= a.j; k2++) if (numOf(W[k2].w) === want && keep(want)) { score = { k: k2, s: +W[k2].s, e: endOfWord(W[k2]), text: want }; break; }
          }
          answers.push({ n: k, a: a, q: q, score: score });
          from = a.j + 1;
        });
        if (!answers.length) throw new Error(MSG_ANS);
        const sq = talk ? locate(sayStr(A.question), 0, 24) : null;
        // the question shown: as typed; else as it was asked (the first time)
        const qShown = Q || (sq ? sq.text : answers[0].q ? answers[0].q.text : "");

        // ── 2) which answers, in what order: as filmed, the chosen one last, at most the look's number ──
        let lastK = -1;
        if (F.best && A && A.last != null && isFinite(+A.last)) lastK = answers.findIndex((x) => x.n === Math.round(+A.last));
        let list = answers.slice();
        if (list.length > F.n) {
          // keep the chosen one, then the first ones filmed
          const pick = lastK >= 0 ? [answers[lastK]] : [];
          list = answers.filter((x) => pick.indexOf(x) < 0).slice(0, F.n - pick.length).concat(pick).sort((p, q) => p.a.s - q.a.s);
        }
        if (lastK >= 0 && list.indexOf(answers[lastK]) >= 0) list = list.filter((x) => x !== answers[lastK]).concat([answers[lastK]]);
        // name tags only when there is one for every answer found (then each tag is the person filmed in that place)
        const tagOf = F.tags && tags.length === answers.length ? (x) => tags[answers.indexOf(x)] : null;

        // ── 3) the pieces of the first video: each answer, cut tight (with the question asked before it in some looks) ──
        const pieces = [];
        list.forEach((x, k) => {
          const useQ = F.ask && x.q && x.a.s - x.q.e < 4;
          let a = useQ ? x.q.s - 0.15 : x.a.s - F.lead;
          if (k === 0 && F.walk) a -= F.walk;
          a = Math.max(0, a);
          // the end: the answer's end, or the last word said before the look's longest answer runs out
          let endW = x.a.j;
          // the last answer is the payoff: it gets a little more room so its punchline is kept
          const lim = (useQ ? x.q.s : x.a.s) + F.max + (k === 0 && F.walk ? F.walk : 0) + (k === list.length - 1 ? Math.min(3, F.max * 0.6) : 0);
          if (endOfWord(W[endW]) > lim) {
            let best = -1;
            // the last sentence end that fits; else the last clause end; else the last word that fits
            let clause = -1, last = -1;
            for (let k2 = x.a.i; k2 <= x.a.j; k2++) {
              if (endOfWord(W[k2]) > lim) break;
              const wk = String(W[k2].w).trim();
              last = k2;
              if (/[.?!]["”]?$/.test(wk)) best = k2; else if (/[,;:]$/.test(wk)) clause = k2;
            }
            if (best < 0 || best - x.a.i < 2) best = clause - x.a.i >= 2 ? clause : last;
            endW = best >= x.a.i ? best : x.a.i;
          }
          let b = Math.min(TD, endOfWord(W[endW]) + F.tail);
          // never into the next word said after it (the next person's first word)
          if (W[endW + 1] && +W[endW + 1].s < b + 0.05) b = Math.max(endOfWord(W[endW]) + 0.05, +W[endW + 1].s - 0.08);
          if (b - a < 0.6) b = Math.min(TD, a + 0.6);
          if (b - a < 0.3) return;
          const sc = x.score && x.score.k <= endW ? x.score : null;
          pieces.push({ x: x, a: a, b: b, endW: endW, q: useQ ? x.q : null, score: sc });
        });
        // pieces of the same video never overlap (two answers close together share no seconds)
        const bySrc = pieces.slice().sort((p, q) => p.a - q.a);
        for (let k = 1; k < bySrc.length; k++) if (bySrc[k].a < bySrc[k - 1].b) {
          const mid = Math.max(bySrc[k - 1].a + 0.3, Math.min(bySrc[k].a + 0.15, bySrc[k - 1].b));
          bySrc[k - 1].b = mid; bySrc[k].a = Math.max(bySrc[k].a, mid);
        }
        const real = pieces.filter((p) => p.b - p.a >= 0.3);
        if (!real.length || real.reduce((s, p) => s + p.b - p.a, 0) < 1.5) throw new Error(MSG_SHORT);
        // a piece that stops just short of the video's end, with more of the video after it in the edit, stops the
        // app's fast export (B15 in audit/app-hunt/BUGS.md): it runs to the very end instead
        real.forEach((p, k) => { if ((k < real.length - 1 || F.grid) && TD - p.b > 0.001 && TD - p.b < 0.6) p.b = TD; });

        // ── 4) the timeline ──
        const clips = [];
        let t = 0;
        real.forEach((p) => {
          p.s = t;
          clips.push({ mediaId: Tm.id, in: +p.a.toFixed(3), out: +p.b.toFixed(3), speed: 1, muted: false, volume: 1 });
          t += p.b - p.a; p.e = t;
        });
        const talkEnd = t;
        // the thing talked about (the other clips), quiet, at the end
        const prod = [];
        if (F.product && others.length) {
          const use = others.slice(0, 4);
          use.forEach((m, k) => {
            const last = k === use.length - 1;
            const L = last ? 2.4 : 1.5;
            if (isImg(m)) { clips.push({ mediaId: m.id, dur: L, kf: { zoom: [[0, 1, "linear"], [L, 1.05, "linear"]] } }); prod.push({ s: t, e: t + L }); t += L; return; }
            const D = +m.duration, l = Math.min(L, D - 0.05);
            if (l < 0.4) return;
            const a = last ? Math.max(0, D - l - 0.05) : Math.max(0, (D - l) * 0.4);
            clips.push({ mediaId: m.id, in: +a.toFixed(3), out: +(a + l).toFixed(3), speed: 1, muted: true, volume: 0 });
            prod.push({ s: t, e: t + l }); t += l;
          });
        }
        // the scores grid: the faces, 2x2 (or two halves), each with the score they said
        const broll = [];
        const gridFaces = F.grid ? real.filter((p) => p.x.a.e - p.x.a.s > 0.2).slice(0, 4) : [];
        let gridS = null;
        if (gridFaces.length >= 2) {
          const G = 2.6;
          const lastP = real[real.length - 1];
          const a = Math.max(lastP.a, Math.min(lastP.b, TD - 0.6) - G);   // (the grid reads this video five times at once: no piece near its end, B15)
          clips.push({ mediaId: Tm.id, in: +a.toFixed(3), out: +(a + Math.min(G, lastP.b - a)).toFixed(3), speed: 1, muted: true, volume: 0 });
          const gl = Math.min(G, lastP.b - a);
          gridS = { s: t, e: t + gl, faces: gridFaces };
          const four = gridFaces.length >= 3;
          gridFaces.forEach((p, k) => {
            const cell = four ? { w: 0.5, h: 0.5 } : { w: 1, h: 0.5 };
            const x = four ? (k % 2 ? 0.75 : 0.25) : 0.5, y = four ? (k < 2 ? 0.25 : 0.75) : (k ? 0.75 : 0.25);
            const inn = clamp(p.x.a.s, 0, Math.max(0, TD - gl - 0.6));
            p.cell = { x: x, y: y, w: cell.w, h: cell.h };
            broll.push({ mediaId: Tm.id, start: +gridS.s.toFixed(3), dur: +gl.toFixed(3), in: +inn.toFixed(3), x: x, y: y, scale: cell.w, cell: cell, shape: "square", name: "face " + (k + 1) });
          });
          t += gl;
        }
        const len = t;
        // where a moment of the first video lands on the timeline (null if it was cut out)
        const at = (s) => { for (const p of real) if (s >= p.a - 0.02 && s <= p.b + 0.02) return p.s + clamp(s - p.a, 0, p.b - p.a); return null; };

        // ── 5) the texts ──
        const texts = [];
        const skip = [];
        const headY = 250;
        const firstQ = real[0].q;
        // the question on screen: as typed (or as asked); in looks that hear it each time, only when the first one isn't heard
        const head = F.head === "none" ? (firstQ ? "" : "first") : F.head;
        if (qShown && head && head !== "said") {
          const s0 = 0, e0 = head === "first" ? Math.min(real[0].e, 3.2) : talkEnd;
          if (head === "line") {
            const Wr = wrapN(qShown, 50, 860, 34, 700, 3, FONT);
            texts.push(text({ text: Wr.lines.join("\n"), start: s0, dur: +(e0 - s0).toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.16, strokeW: 0.04, shOpacity: 0.85, shBlur: 0.45,
              y: (1290 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH }));
          } else if (head === "box") {
            const Wr = wrapN(qShown, 54, 760, 36, 700, 3, FONT);
            texts.push(text({ text: Wr.lines.join("\n"), start: s0, dur: +(e0 - s0).toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.16, shadow: false, boxOn: true, boxColor: "#5fbf6a",
              boxOpacity: 1, boxRadius: 0.16, y: (headY + (Wr.lines.length - 1) * Wr.px * 0.58) / FH }));
          } else if (head === "shrink") {
            // huge for a moment, then small at the top for the rest
            const big = wrapN(qShown, 92, 900, 56, 800, 4, FONT);
            const b1 = Math.min(1.1, Math.max(0.6, real[0].e - 0.2));
            texts.push(text({ text: big.lines.join("\n"), start: 0, dur: +b1.toFixed(3), size: U(big.px), weight: 800, lineH: 1.06, strokeW: 0.05, shOpacity: 0.8, shBlur: 0.5,
              y: 880 / FH, animIn: "pop", animInLen: 0.15 }));
            if (e0 - b1 > 0.5) {
              const sm = wrapN(qShown, 42, 860, 30, 700, 3, FONT);
              texts.push(text({ text: sm.lines.join("\n"), start: +b1.toFixed(3), dur: +(e0 - b1).toFixed(3), size: U(sm.px), weight: 700, lineH: 1.16, strokeW: 0.05, shOpacity: 0.85, shBlur: 0.45,
                y: (headY + (sm.lines.length - 1) * sm.px * 0.58) / FH }));
            }
          } else {
            const Wr = wrapN(qShown, 46, 860, 32, 700, 3, FONT);
            texts.push(text({ text: Wr.lines.join("\n"), start: s0, dur: +(e0 - s0).toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.16, strokeW: 0.05, shOpacity: 0.85, shBlur: 0.45,
              y: (headY + (Wr.lines.length - 1) * Wr.px * 0.58) / FH }, head === "first" ? { animOut: "fade", animOutLen: 0.2 } : {}));
          }
        }
        // hot seat: the question as asked to them, as the header over their answer (never captioned as well)
        if (head === "said") {
          real.forEach((p) => {
            // the first one is the main question: as typed when it was typed; the others as asked
            const qq = p === real[0] && Q ? { text: Q, typed: true } : p.q || (p === real[0] && qShown ? { text: qShown } : null);
            if (!qq) return;
            const Wr = wrapN(qq.text.charAt(0).toUpperCase() + qq.text.slice(1), 46, 860, 32, 700, 3, FONT);
            texts.push(text({ text: Wr.lines.join("\n"), start: +p.s.toFixed(3), dur: +(p.e - p.s).toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.16, color: INK, shadow: false,
              boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.2, y: (headY + (Wr.lines.length - 1) * Wr.px * 0.58) / FH, animIn: "fade", animInLen: 0.15 }));
            if (p.q) { const s0 = at(p.q.s), e0 = at(p.q.e); if (s0 != null && e0 != null) skip.push({ s: +Math.max(0, s0 - 0.05).toFixed(3), e: +(e0 + 0.05).toFixed(3) }); }
          });
        }
        // the said score, big, from the moment it is said to the end of the answer (its caption word is left out)
        if (F.score) {
          real.forEach((p) => {
            if (!p.score) return;
            const s0 = at(p.score.s);
            if (s0 == null || p.e - s0 < 0.4) return;
            texts.push(text({ text: p.score.text, start: +s0.toFixed(3), dur: +(p.e - s0).toFixed(3), size: U(230), weight: 800, strokeW: 0.04, shOpacity: 0.7, shBlur: 0.5,
              y: 760 / FH, animIn: "pop", animInLen: 0.18 }));
            const e0 = at(p.score.e);
            skip.push({ s: +Math.max(0, s0 - 0.05).toFixed(3), e: +((e0 != null ? e0 : s0 + 0.3) + 0.05).toFixed(3) });
          });
        }
        // the grid's scores, each on its own face
        if (gridS) {
          gridS.faces.forEach((p) => {
            if (!p.score) return;
            // near the top of its face (clear of the bottom corner)
            const yy = p.cell.y - p.cell.h * 0.3;
            texts.push(text({ text: p.score.text, start: +gridS.s.toFixed(3), dur: +(gridS.e - gridS.s).toFixed(3), size: U(110), weight: 800, strokeW: 0.05, shOpacity: 0.8, shBlur: 0.5,
              x: p.cell.x, y: yy, animIn: "pop", animInLen: 0.15 }));
          });
        }
        // the name tags, as typed, as each person starts
        let tagsShown = 0;
        if (tagOf) {
          real.forEach((p) => {
            const tg = tagOf(p.x);
            if (!tg) return;
            const d = Math.min(2.6, p.e - p.s);
            if (d < 0.6) return;
            const Wr = wrapN(tg, 48, 720, 30, 600, 2, FONT);
            texts.push(text({ text: Wr.lines.join("\n"), start: +p.s.toFixed(3), dur: +d.toFixed(3), size: U(Wr.px), weight: 600, lineH: 1.16, shadow: false, boxOn: true, boxColor: "#000000",
              boxOpacity: 0.7, boxRadius: 0.3, y: (1330 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }));
            tagsShown++;
          });
        }
        // no captions over the end shots and the grid (nothing is said there)
        if (len - talkEnd > 0.1) skip.push({ s: +talkEnd.toFixed(3), e: +len.toFixed(3) });

        // a whoosh on each cut (the fast one)
        const sfx = [];
        if (F.whoosh) real.slice(1).forEach((p) => sfx.push({ name: "whoosh", start: +Math.max(0, p.s - 0.12).toFixed(3), gain: 0.5 }));

        const cap = F.cap ? (opt.capStyle || F.cap) : null;
        return {
          clips: clips,
          texts: texts,
          overlays: [],
          broll: broll.length ? broll : undefined,
          sfx: sfx,
          captions: cap ? Object.assign({ style: cap, y: F.capY || 0.66 }, skip.length ? { skip: skip.slice(0, 40) } : {}) : undefined,
          summary: "Ask the customer (" + F.name + "): " + len.toFixed(1) + " s, " + real.length + " answer" + (real.length === 1 ? "" : "s") +
            (answers.length > real.length ? " of " + answers.length + " heard" : "") +
            (lastK >= 0 && F.best ? ", the best one last" : "") +
            (qShown ? (Q ? "; your question on screen" : "; the question as you asked it") : "; no question typed or heard (type one to show it)") +
            (F.score ? "; " + real.filter((p) => p.score).length + " said score" + (real.filter((p) => p.score).length === 1 ? "" : "s") + " shown big" : "") +
            (F.tags ? (tagsShown ? "; " + tagsShown + " name tags" : tags.length ? "; name tags left out (" + tags.length + " typed for " + answers.length + " answers: type one per person)" : "") : "") +
            (prod.length ? "; " + prod.length + " end shot" + (prod.length === 1 ? "" : "s") : "") +
            (dropped ? "; " + dropped + " clips left out (" + MAX_CLIPS + " at most)" : "")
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
