/* ═══════════════════════════════════════════════════════════
   next/at/l02.js: Asking my staff (auto template life-ask-staff)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "15. Asking my staff (wrong answers only)"). Folder: examples/wave3/L02-ask-staff. Goal: follows (team personality:
   viewers meet the people who will serve them, which also helps hiring).

   The real ones (a cafe's "wrong answers only" behind the counter, the same cafe's regular voicing over a make, a
   bar's "based on how long they've worked together" at 3.0M, and the street-ask videos they borrow from) run the same
   way: the owner holds a phone or a tiny mic out to the team mid-shift, asks each one a question, and cuts to their
   answer. A small typed premise at 0 s ("wrong answers only"), each question as a small caption as it is asked, the
   laugh or the best answer last, sometimes the owner's own last word.
     - the FIRST video is the asking: the app hears only that one, so every staff answer is cut from it (keep filming
       between people, or join your clips into one video first). It plays with its own sound
     - any other clips (optional) are the work (a coffee being made): one look plays the asking's sound over them
     - text: the typed premise as typed (or, when nothing is typed, the premise as it was said); each question only
       as it was asked; answers only as said (captions, or a said score shown big); the owner's last word only as said;
       typed tags (a name, "1 week") only as typed, and only when there is one for every answer
   The AI only points at the said premise, each question and answer, a said score and the owner's last word, and picks
   which answer to end on; every pointed-at line is found in the transcript and shown as the transcript has it.
   Everything is plain clips, texts and captions, editable after.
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
    const MAX_CLIPS = 12, MAX_P = 80, MAX_TAG = 28, MAX_QA = 8, MAX_ANS_WORDS = 45, MAX_Q_WORDS = 24;
    const MSG_NONE = "Add your video first: you asking your team your questions, with their answers (sound on).";
    const MSG_VIDEO = "This template plays your team's answers with their sound, so it needs a video. Add the video of you asking them first.";
    const MSG_ANS = "No answers were heard in the first video. Put the video of you asking your team (sound on) first, keep filming between people or join your clips into one video, then try again.";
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
      let z = min;
      words.forEach((x) => { while (z > 12 && widthOf(x, z, weight, font) > maxW) z -= 2; });
      return { lines: greedy(maxW, z), px: z };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.6, shBlur: 0.35, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
    }
    // a heard word as it is shown: its own letters, without the commas and full stops around it (a "?" or "!" stays)
    const clean = (w) => String(w == null ? "" : w).trim().replace(/^[\s"“”‘(\[,.;:…\-–—]+/, "").replace(/[\s"“”(\[\],.;:…\-–—]+$/, "").replace(/^'+|'+$/g, "");
    const FILL = new Set(["um", "uh", "uhm", "umm", "erm", "er", "hmm", "mm"]);
    const shownW = (w) => (FILL.has(norm(w)) ? "" : clean(w));
    const endOfWord = (w) => (+w.e > +w.s ? +w.e : +w.s + 0.3);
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
    const NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
    function numOf(w) {
      const s = String(w == null ? "" : w).trim().toLowerCase();
      const m = /^(\d{1,3})(?:[.,]5)?(?:\/10)?[.,!?]*$/.exec(s);
      if (m) return /[.,]5/.test(s) ? s.replace(/\/10.*$|[!?]+$/g, "").replace(/[.,]$/, "").replace(",", ".") : String(+m[1]);
      const k = norm(s);
      return NUM[k] != null ? String(NUM[k]) : null;
    }

    /* The looks. Each copies one real video (ref). Times are seconds.
       lead / tail: seconds kept before a question (or answer) and after an answer; max: the longest answer kept;
       n: how many staff at most; ask: the question as asked is kept before each answer
       head: how the premise sits (low = small white low in the middle for its first seconds / lowheld = the same,
       held all video / box = a green box at the top, held / white = black words in a white box at the top, held /
       shrink = huge for a second, then small at the top / top = small at the top, held)
       qtext: each question shown as asked, small, in the premise's place (captions step aside for it)
       cap: caption style for the answers (null = none); capY; score: a said score big; grid: the faces 2x2 at the end;
       walk: seconds of walking up kept before the first question; tags: the typed tag per person (name = a small box
       low, big = big in the middle); whoosh: a whoosh on each cut; final: the owner's said last word ends it;
       voice: the asking's sound plays over the other clips (the work); best: the chosen answer goes last */
    const CLEAR = { ask: true, walk: 0, score: false, grid: false, tags: null, whoosh: false, final: false, voice: false, best: false, qtext: false, cap: null, capY: 0.79 };
    const FORMATS = [
      { id: "wrong-answers", name: "Wrong answers only", ref: "https://www.tiktok.com/@cheekygrincoffee/video/7539328984186735878",
        lead: 0.2, tail: 0.6, max: 9, n: 6, ask: true, head: "low", qtext: true, cap: "minimal", capY: 0.8, best: true },
      { id: "faces-only", name: "Faces carry it", ref: "https://www.tiktok.com/@cheekygrincoffee/video/7539328984186735878",
        lead: 0.2, tail: 0.7, max: 9, n: 6, ask: true, head: "lowheld", qtext: true, cap: null, best: true },
      { id: "topic-box", name: "Topic box", ref: "https://www.tiktok.com/@streetcents/video/7164482078443048197",
        lead: 0.25, tail: 0.45, max: 8, n: 6, ask: true, head: "box", cap: "minimal", capY: 0.68, final: true, best: false },
      { id: "tenure-tags", name: "Tags big", ref: "https://www.tiktok.com/@tod.hollow/video/7686111828136512790",
        lead: 0.2, tail: 0.5, max: 8, n: 8, ask: true, head: "white", cap: "minimal", capY: 0.72, tags: "big", best: false },
      { id: "rate-each-other", name: "Rate each other", ref: "https://www.tiktok.com/@josephgskim/video/7202851010484702510",
        lead: 0.25, tail: 0.6, max: 10, n: 6, ask: true, head: "low", cap: "fade", capY: 0.6, score: true, best: true },
      { id: "fast-five", name: "Fast five", ref: "https://www.tiktok.com/@interviewingstrangers/video/7259975321544396074",
        lead: 0.1, tail: 0.25, max: 3, n: 5, ask: false, head: "shrink", cap: "clean", capY: 0.66, whoosh: true, best: true },
      { id: "walk-up", name: "Walk-up", ref: "https://www.tiktok.com/@theschoolofhardknocks/video/7701032536281074974",
        lead: 0.3, tail: 0.6, max: 14, n: 4, ask: true, walk: 2.4, head: "low", cap: "editorial", capY: 0.52, best: true },
      { id: "final-word", name: "Owner's last word", ref: "https://www.tiktok.com/@streetcents/video/7164482078443048197",
        lead: 0.2, tail: 0.5, max: 9, n: 5, ask: true, head: "top", qtext: true, cap: "minimal", capY: 0.78, final: true, best: false },
      { id: "staff-grid", name: "Team grid end", ref: "https://www.tiktok.com/@josephgskim/video/7202851010484702510",
        lead: 0.25, tail: 0.5, max: 9, n: 4, ask: true, head: "top", cap: "fade", capY: 0.62, score: true, grid: true, best: false },
      { id: "over-the-make", name: "Voices over the work", ref: "https://www.tiktok.com/@cheekygrincoffee/video/7543905707863690501",
        lead: 0.2, tail: 0.5, max: 10, n: 6, ask: true, head: "top", cap: null, voice: true, best: true },
      { id: "name-tags", name: "Name tags", ref: "https://www.tiktok.com/@interviewingstrangers/video/7259975321544396074",
        lead: 0.2, tail: 0.5, max: 9, n: 8, ask: true, head: "top", qtext: true, cap: null, tags: "name", best: false }
    ];

    T.add({
      id: "life-ask-staff", name: "Asking my staff", lane: "life", look: "talk",
      input: "media", speech: true, tokens: 3,
      about: "Your team, mid-shift, one question each. Each question shows as you asked it and each answer is cut tight; most looks end on the best answer. Type a premise like \"wrong answers only\" if you want one on screen.",
      steps: ["Film yourself asking your team questions, one after another, in one video with the sound on", "Type your premise (or just say it on camera), and a tag per person if you want one", "Ethlenos cuts each question and answer tight; most looks keep the best one for last. You can change any of it after"],
      needs: [
        { id: "clips", say: "One video of you asking your team, with their answers (keep filming between people, or join your clips first)", check: (m) => m.some((x) => x.type === "video") },
        { id: "ok", say: "Ask your team before you film them, and before you post", tip: true },
        { id: "more", say: "More clips (optional): the work, which one look plays your asking over", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your premise", what: "premise", placeholder: "Asking my staff, wrong answers only\nIzzy\nSam\nJo", min: 0, max: 9, maxLen: MAX_P, open: true,
        note: "Line 1 is your premise, shown as you type it (leave it empty to use it as you said it, or none). More lines are optional tags, one per person in the order filmed (a first name, or how long they've worked here), shown only in the looks with tags and only when there is one for every person." },
      formats: FORMATS,
      preview: "next/at/l02.mp4?v=w3",
      poster: "next/at/l02.jpg?v=w3",
      prompt(words, opt) {
        opt = opt || {};
        const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Asking my staff\". A small business owner holds a phone or mic out to their team at work and asks each person a question (often \"wrong answers only\"). The video is cut to each question and its answer; the best answer goes last.\n" +
          "RULES: only what is actually said. Every \"say\" is a run of transcript words copied exactly as written (even misheard), in spoken order. Never reword, summarise or add a word. " +
          "\"premise\" is the owner's setup line if it is said (e.g. \"wrong answers only\"), 2 to 12 words, else empty. " +
          "\"qa\" are the questions and answers in the order said, one per staff answer (at most 8): \"q\" is the question asked just before that answer (empty if not heard), never including the premise; \"a\" is the whole answer from its first word to its last, 1 to 40 words, never including the question; \"score\" is only the number word of a rating said in the answer, copied as written (e.g. \"seven\", \"10\"), else empty. Skip hellos and anything that is not an answer. " +
          "\"last\" is the index in qa of the best answer to end on (the funniest). \"verdict\" is the owner's own closing line after the last answer, if one is said (e.g. \"you're all fired\"), else empty. " +
          "If the transcript is song lyrics, or nobody answers a question, return {\"notTalk\": true}.\n" +
          "JSON to return:\n{\n \"premise\": {\"say\": \"\"},\n \"qa\": [{\"q\": {\"say\": \"\"}, \"a\": {\"say\": \"\"}, \"score\": \"\"}],\n \"last\": 0,\n \"verdict\": {\"say\": \"\"}\n}\n" +
          (opt.labels && opt.labels.length ? "The creator's typed premise (context only, never copy it into a say): " + String(opt.labels[0]).slice(0, 120) + "\n" : "") +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what was actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        // formats[0]'s settings belong to it alone: the other looks set what they use and inherit nothing else from it
        const F = Object.assign({}, FORMATS[0], opt.format ? CLEAR : {}, opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        const Tm = media.find((m) => m.type === "video");
        if (!Tm) throw new Error(MSG_VIDEO);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.filter((m) => m === Tm).concat(media.filter((m) => m !== Tm).slice(0, MAX_CLIPS - 1)); }
        const others = media.filter((m) => m !== Tm);
        const TD = +Tm.duration;
        const raw = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)) : [];
        const P = tidy(raw[0], MAX_P);
        const tags = raw.slice(1).map((x) => tidy(x, MAX_TAG)).filter(Boolean);
        const typed = [P].concat(tags).filter(Boolean);
        const W = (Array.isArray(words) ? words : []).filter((w) => w && String(w.w == null ? "" : w.w).trim() && isFinite(+w.s) && +w.s >= 0 && +w.s < TD + 0.5);
        const BAG = T.saidBag ? T.saidBag(W, null) : null;
        // every shown said line must be all said words (never the typed ones standing in for them)
        const keep = (s) => (T.keepSaid ? T.keepSaid(s, W, null, BAG) : s);

        // ── 1) the said lines, found where the AI pointed and shown as the transcript has them ──
        const talk = isTalk(W) && A && typeof A === "object" && !Array.isArray(A) && !A.notTalk;
        const sayStr = (x) => (typeof x === "string" ? x.trim() : x && typeof x === "object" && typeof x.say === "string" ? x.say.trim() : "");
        function locate(s, from, maxWords) {
          if (!s || !norm(s) || !findSaid) return null;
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
        const asked = talk && Array.isArray(A.qa) ? A.qa : [];
        const qa = [];
        let from = 0;
        asked.forEach((x, k) => {
          if (qa.length >= MAX_QA || !x || typeof x !== "object") return;
          const a = locate(sayStr(x.a), from, MAX_ANS_WORDS);
          if (!a) return;
          // the question asked just before it (never inside the answer, never long before)
          let q = null;
          const qs = sayStr(x.q);
          if (qs) { const c = locate(qs, from, MAX_Q_WORDS); if (c && c.j < a.i && c.s >= a.s - 12) q = c; }
          let score = null;
          const sc = typeof x.score === "string" || typeof x.score === "number" ? String(x.score).trim() : "";
          if (sc && numOf(sc.split(/\s+/)[0]) != null) {
            const want = numOf(sc.split(/\s+/)[0]);
            for (let k2 = a.i; k2 <= a.j; k2++) if (numOf(W[k2].w) === want && keep(want)) { score = { k: k2, s: +W[k2].s, e: endOfWord(W[k2]), text: want }; break; }
          }
          qa.push({ n: k, a: a, q: q, score: score });
          from = a.j + 1;
        });
        if (!qa.length) throw new Error(MSG_ANS);
        // the said premise: before the first answer (it opens the video)
        let sp = talk ? locate(sayStr(A.premise), 0, 14) : null;
        if (sp && sp.j >= qa[0].a.i) sp = null;
        if (sp && qa[0].q && sp.j >= qa[0].q.i) sp = null;
        // the owner's said last word: after the last answer
        let verdict = null;
        if (talk && F.final) { const v = locate(sayStr(A.verdict), qa[qa.length - 1].a.j + 1, 20); if (v) verdict = v; }
        const pShown = P || (sp ? sp.text : "");

        // ── 2) which answers, in what order: as filmed, the chosen one last, at most the look's number ──
        let lastK = -1;
        if (F.best && A && A.last != null && isFinite(+A.last)) lastK = qa.findIndex((x) => x.n === Math.round(+A.last));
        let list = qa.slice();
        if (list.length > F.n) {
          const pick = lastK >= 0 ? [qa[lastK]] : [];
          list = qa.filter((x) => pick.indexOf(x) < 0).slice(0, F.n - pick.length).concat(pick).sort((p, q) => p.a.s - q.a.s);
        }
        if (lastK >= 0 && list.indexOf(qa[lastK]) >= 0) list = list.filter((x) => x !== qa[lastK]).concat([qa[lastK]]);
        // tags only when there is one for every answer heard (then each tag is the person filmed in that place)
        const tagOf = F.tags && tags.length === qa.length ? (x) => tags[qa.indexOf(x)] : null;

        // ── 3) the pieces of the first video: each question and answer, cut tight ──
        const pieces = [];
        list.forEach((x, k) => {
          const useQ = F.ask && x.q && x.a.s - x.q.e < 5;
          let a = useQ ? x.q.s - F.lead : x.a.s - F.lead;
          // the said premise opens the first piece when it comes just before it
          const firstAt = k === 0 && sp && (useQ ? x.q.s : x.a.s) - sp.e < 6 && sp.s < (useQ ? x.q.s : x.a.s) ? sp : null;
          if (firstAt) a = firstAt.s - F.lead;
          if (k === 0 && F.walk) a -= F.walk;
          a = Math.max(0, a);
          // never from inside a word said before this piece's first word (the walk-up or lead reaching into the last answer)
          const i0 = firstAt ? firstAt.i : useQ ? x.q.i : x.a.i;
          if (i0 > 0 && endOfWord(W[i0 - 1]) > a) a = Math.min(+W[i0].s - 0.05, Math.max(a, endOfWord(W[i0 - 1]) + 0.05));
          let endW = x.a.j;
          const st0 = useQ ? x.q.s : x.a.s;
          const lim = st0 + F.max + (firstAt ? st0 - firstAt.s : 0) + (k === 0 && F.walk ? F.walk : 0) + (k === list.length - 1 ? Math.min(3, F.max * 0.6) : 0);
          if (endOfWord(W[endW]) > lim) {
            let best = -1, clause = -1, last = -1;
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
          if (W[endW + 1] && +W[endW + 1].s < b + 0.05) b = Math.max(endOfWord(W[endW]) + 0.05, +W[endW + 1].s - 0.08);
          if (b - a < 0.6) b = Math.min(TD, a + 0.6);
          if (b - a < 0.3) return;
          const sc = x.score && x.score.k <= endW ? x.score : null;
          pieces.push({ x: x, a: a, b: b, endW: endW, q: useQ ? x.q : null, score: sc, prem: firstAt });
        });
        // the owner's last word: its own short piece at the end
        if (verdict) {
          const lastB = pieces.length ? Math.max.apply(null, pieces.map((p) => p.b)) : 0;
          const a = Math.max(lastB, verdict.s - 0.15), b = Math.min(TD, verdict.e + 0.6);
          if (b - a >= 0.5 && verdict.j - verdict.i < 20) pieces.push({ x: null, a: a, b: b, verdict: verdict });
          else verdict = null;
        }
        // pieces of the same video never overlap
        const bySrc = pieces.slice().sort((p, q) => p.a - q.a);
        for (let k = 1; k < bySrc.length; k++) if (bySrc[k].a < bySrc[k - 1].b) {
          const mid = Math.max(bySrc[k - 1].a + 0.3, Math.min(bySrc[k].a + 0.15, bySrc[k - 1].b));
          bySrc[k - 1].b = mid; bySrc[k].a = Math.max(bySrc[k].a, mid);
        }
        const real = pieces.filter((p) => p.b - p.a >= 0.3);
        const ans = real.filter((p) => p.x);
        if (!ans.length || ans.reduce((s, p) => s + p.b - p.a, 0) < 1.5) throw new Error(MSG_SHORT);
        if (verdict && !real.some((p) => p.verdict)) verdict = null;

        // ── 4) the timeline ──
        const clips = [];
        let t = 0;
        real.forEach((p) => {
          p.s = t;
          clips.push({ mediaId: Tm.id, in: +p.a.toFixed(3), out: +(p.b).toFixed(3), speed: 1, muted: false, volume: 1 });
          t += p.b - p.a; p.e = t;
        });
        const talkEnd = t;
        const broll = [];
        // the work, full frame and silent over the asking's sound (the look that voices over the make)
        let voiced = 0;
        if (F.voice && others.length) {
          // the work covers the whole asking: its clips in turn, a few seconds each (a short one comes back from another point)
          const use = others.slice(0, 8), segN = Math.max(use.length, Math.round(talkEnd / 3.2)), seg = talkEnd / segN;
          for (let k = 0; k < segN; k++) {
            const m = use[k % use.length], round = Math.floor(k / use.length);
            const vid = m.type === "video", D = vid ? +m.duration : 0;
            const d = vid ? Math.min(seg, Math.max(0, D - 0.05)) : seg;
            if (d < 0.5) continue;
            const slack = vid ? Math.max(0, D - 0.05 - d) : 0;
            const inn = vid ? (slack * ((0.3 + round * 0.37) % 1)) : 0;
            broll.push({ mediaId: m.id, start: +(k * seg).toFixed(3), dur: +d.toFixed(3), in: +inn.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "the work " + (k + 1) });
            voiced++;
          }
          voiced = Math.min(voiced, use.length);
        }
        // the team grid: the faces, 2x2 (or two halves), each with the score they said
        const gridFaces = F.grid ? ans.filter((p) => p.x.a.e - p.x.a.s > 0.2).slice(0, 4) : [];
        let gridS = null;
        if (gridFaces.length >= 2) {
          const G = 2.6;
          const lastP = ans[ans.length - 1];
          const a = Math.max(lastP.a, lastP.b - G);
          const gl = Math.min(G, lastP.b - a);
          clips.push({ mediaId: Tm.id, in: +a.toFixed(3), out: +(a + gl).toFixed(3), speed: 1, muted: true, volume: 0 });
          gridS = { s: t, e: t + gl, faces: gridFaces };
          const nF = gridFaces.length;
          gridFaces.forEach((p, k) => {
            // 2: two halves; 3: one across the top, two below; 4: 2x2
            const wide = nF === 2 || (nF === 3 && k === 0);
            const cell = wide ? { w: 1, h: 0.5 } : { w: 0.5, h: 0.5 };
            const x = wide ? 0.5 : nF === 3 ? (k === 1 ? 0.25 : 0.75) : (k % 2 ? 0.75 : 0.25);
            const y = nF === 2 ? (k ? 0.75 : 0.25) : nF === 3 ? (k ? 0.75 : 0.25) : (k < 2 ? 0.25 : 0.75);
            const inn = clamp(p.x.a.s, 0, Math.max(0, TD - gl - 0.05));
            p.cell = { x: x, y: y, w: cell.w, h: cell.h };
            broll.push({ mediaId: Tm.id, start: +gridS.s.toFixed(3), dur: +gl.toFixed(3), in: +inn.toFixed(3), x: x, y: y, scale: cell.w, cell: cell, shape: "square", name: "face " + (k + 1) });
          });
          t += gl;
        }
        const len = t;
        const at = (s) => { for (const p of real) if (s >= p.a - 0.02 && s <= p.b + 0.02) return p.s + clamp(s - p.a, 0, p.b - p.a); return null; };

        // ── 5) the texts ──
        const texts = [];
        const skip = [];
        const LOWY = 1530, TOPY = 260;
        const cap = F.cap ? (opt.capStyle || F.cap) : null;
        // the said premise is heard at the start: its words are not captioned while the premise is on screen
        const premSaid = real[0] && real[0].prem ? real[0].prem : null;
        let premEnd = 0;
        if (pShown && F.head) {
          const held = F.head === "lowheld" || F.head === "box" || F.head === "white" || F.head === "top";
          let e0 = held ? talkEnd : Math.min(talkEnd, Math.max(2.8, Math.min(3.6, 1.2 + pShown.length * 0.06)));
          if (F.head === "low") {
            // up until the first question is asked (that one takes its place)
            const q0 = real[0].q ? at(real[0].q.s) : null;
            if (q0 != null && F.qtext && q0 > 0.9) e0 = Math.min(e0, Math.max(1.2, q0));
          }
          if (F.head === "low" || F.head === "lowheld") {
            const Wr = wrapN(pShown, 46, 780, 32, 700, 2, FONT);
            texts.push(text({ text: Wr.lines.join("\n"), start: 0, dur: +e0.toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.14, shOpacity: 0.75, shBlur: 0.4,
              y: (F.head === "lowheld" ? 1640 : LOWY) / FH }, F.head === "low" ? { animOut: "fade", animOutLen: 0.15 } : {}));
          } else if (F.head === "box") {
            const Wr = wrapN(pShown, 50, 760, 34, 700, 3, FONT);
            texts.push(text({ text: Wr.lines.join("\n"), start: 0, dur: +e0.toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.16, shadow: false, boxOn: true, boxColor: "#5fbf6a",
              boxOpacity: 1, boxRadius: 0.16, y: (TOPY + (Wr.lines.length - 1) * Wr.px * 0.58) / FH }));
          } else if (F.head === "white") {
            const Wr = wrapN(pShown, 46, 860, 32, 600, 3, FONT);
            texts.push(text({ text: Wr.lines.join("\n"), start: 0, dur: +e0.toFixed(3), size: U(Wr.px), weight: 600, lineH: 1.16, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff",
              boxOpacity: 0.97, boxRadius: 0.18, y: (TOPY - 20 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH }));
          } else if (F.head === "shrink") {
            const big = wrapN(pShown, 92, 900, 56, 800, 4, FONT);
            const b1 = Math.min(1.2, Math.max(0.6, real[0].e - 0.2));
            texts.push(text({ text: big.lines.join("\n"), start: 0, dur: +b1.toFixed(3), size: U(big.px), weight: 800, lineH: 1.06, strokeW: 0.05, shOpacity: 0.8, shBlur: 0.5,
              y: 880 / FH, animIn: "pop", animInLen: 0.15 }));
            if (talkEnd - b1 > 0.5) {
              const sm = wrapN(pShown, 40, 860, 30, 700, 2, FONT);
              texts.push(text({ text: sm.lines.join("\n"), start: +b1.toFixed(3), dur: +(talkEnd - b1).toFixed(3), size: U(sm.px), weight: 700, lineH: 1.16, strokeW: 0.05, shOpacity: 0.85, shBlur: 0.45,
                y: (TOPY + (sm.lines.length - 1) * sm.px * 0.58) / FH }));
            }
            e0 = talkEnd;
          } else {
            const Wr = wrapN(pShown, 50, 880, 34, 700, 2, FONT);
            texts.push(text({ text: Wr.lines.join("\n"), start: 0, dur: +e0.toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.16, strokeW: 0.05, shOpacity: 0.85, shBlur: 0.45,
              y: (TOPY + (Wr.lines.length - 1) * Wr.px * 0.58) / FH }));
          }
          premEnd = e0;
        }
        // nothing is captioned under the premise in its low place (they would stack)
        if (premEnd && cap && F.head === "low") skip.push({ s: 0, e: +premEnd.toFixed(3) });
        if (premSaid) { const s0 = at(premSaid.s), e1 = at(premSaid.e); if (s0 != null && e1 != null) skip.push({ s: +Math.max(0, s0 - 0.05).toFixed(3), e: +(e1 + 0.1).toFixed(3) }); }
        // each question as it was asked, small, in the premise's low place (never captioned as well)
        let qShown = 0;
        if (F.qtext) {
          ans.forEach((p) => {
            if (!p.q) return;
            const s0 = at(p.q.s);
            if (s0 == null) return;
            const e1 = at(p.q.e);
            skip.push({ s: +Math.max(0, s0 - 0.05).toFixed(3), e: +((e1 != null ? e1 : s0 + 0.5) + 0.08).toFixed(3) });
            // after the premise (it takes the premise's place); with captions, only until the answer starts (they share the place)
            const s1 = Math.max(s0, F.head === "low" ? premEnd : 0);
            const aAt = at(p.x.a.s);
            const e0 = cap && aAt != null ? Math.min(p.e, aAt + 0.1) : p.e;
            if (e0 - s1 < 0.6) return;
            // a question the premise on screen already says ("Rate the new guy" over "rate the new guy, one to ten") stays in the voice only
            if (pShown && s1 < premEnd + 0.5 && (" " + norm(p.q.text) + " ").indexOf(" " + norm(pShown) + " ") >= 0) return;
            const q = p.q.text.charAt(0).toUpperCase() + p.q.text.slice(1);
            const Wr = wrapN(q, cap ? 48 : 46, 840, 32, 700, 2, FONT);
            const y = F.head === "lowheld" ? 1520 : LOWY;
            texts.push(text({ text: Wr.lines.join("\n"), start: +s1.toFixed(3), dur: +(e0 - s1).toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.14, shOpacity: 0.75, shBlur: 0.4,
              y: (y - (Wr.lines.length - 1) * Wr.px * 0.58) / FH, animIn: "fade", animInLen: 0.12 }));
            qShown++;
          });
        }
        // a said score, big, from the moment it is said to the end of the answer (its caption word is left out)
        if (F.score) {
          ans.forEach((p) => {
            if (!p.score) return;
            const s0 = at(p.score.s);
            if (s0 == null || p.e - s0 < 0.4) return;
            texts.push(text({ text: p.score.text, start: +s0.toFixed(3), dur: +(p.e - s0).toFixed(3), size: U(230), weight: 800, strokeW: 0.04, shOpacity: 0.7, shBlur: 0.5,
              y: 760 / FH, animIn: "pop", animInLen: 0.18 }));
            const e0 = at(p.score.e);
            skip.push({ s: +Math.max(0, s0 - 0.05).toFixed(3), e: +((e0 != null ? e0 : s0 + 0.3) + 0.05).toFixed(3) });
          });
        }
        if (gridS) {
          gridS.faces.forEach((p) => {
            if (!p.score) return;
            texts.push(text({ text: p.score.text, start: +gridS.s.toFixed(3), dur: +(gridS.e - gridS.s).toFixed(3), size: U(110), weight: 800, strokeW: 0.05, shOpacity: 0.8, shBlur: 0.5,
              x: p.cell.x, y: p.cell.y - p.cell.h * 0.3, animIn: "pop", animInLen: 0.15 }));
          });
        }
        // the tags, as typed, while each person is on
        let tagsShown = 0;
        if (tagOf) {
          ans.forEach((p) => {
            const tg = tagOf(p.x);
            if (!tg) return;
            if (F.tags === "big") {
              const Wr = wrapN(tg, 96, 860, 56, 800, 2, FONT);
              texts.push(text({ text: Wr.lines.join("\n"), start: +p.s.toFixed(3), dur: +(p.e - p.s).toFixed(3), size: U(Wr.px), weight: 800, lineH: 1.04, strokeW: 0.04, shOpacity: 0.7, shBlur: 0.5, y: 1080 / FH }));
            } else {
              const d = Math.min(2.6, p.e - p.s);
              if (d < 0.6) return;
              const Wr = wrapN(tg, 48, 760, 32, 600, 2, FONT);
              texts.push(text({ text: Wr.lines.join("\n"), start: +p.s.toFixed(3), dur: +d.toFixed(3), size: U(Wr.px), weight: 600, lineH: 1.16, shadow: false, boxOn: true, boxColor: "#000000",
                boxOpacity: 0.7, boxRadius: 0.3, y: (1260 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }));
            }
            tagsShown++;
          });
        }
        // no captions over the grid (nothing is said there)
        if (len - talkEnd > 0.1) skip.push({ s: +talkEnd.toFixed(3), e: +len.toFixed(3) });

        const sfx = [];
        if (F.whoosh) ans.slice(1).forEach((p) => sfx.push({ name: "whoosh", start: +Math.max(0, p.s - 0.12).toFixed(3), gain: 0.5 }));

        const nA = ans.length;
        return {
          clips: clips,
          texts: texts,
          overlays: [],
          broll: broll.length ? broll : undefined,
          sfx: sfx,
          captions: cap ? Object.assign({ style: cap, y: F.capY || 0.79, highlight: false }, skip.length ? { skip: skip.slice(0, 40) } : {}) : undefined,
          summary: "Asking my staff (" + F.name + "): " + len.toFixed(1) + " s, " + nA + " answer" + (nA === 1 ? "" : "s") +
            (qa.length > nA ? " of " + qa.length + " heard" : "") +
            (lastK >= 0 && F.best ? ", the best one last" : "") +
            (pShown ? (P ? "; your premise on screen" : "; the premise as you said it") : (F.head ? "; no premise typed or said (type one to show it)" : "")) +
            (F.qtext ? "; " + qShown + " question" + (qShown === 1 ? "" : "s") + " shown as asked" : "") +
            (F.score ? "; " + ans.filter((p) => p.score).length + " said score" + (ans.filter((p) => p.score).length === 1 ? "" : "s") + " shown big" : "") +
            (F.tags ? (tagsShown ? "; " + tagsShown + " tags" : tags.length ? "; tags left out (" + tags.length + " typed for " + qa.length + " answers: type one per person)" : "; no tags typed") : "") +
            (F.final ? (verdict ? "; your last word at the end" : "; no last word heard after the answers") : "") +
            (F.voice ? (voiced ? "; your asking plays over " + voiced + " clip" + (voiced === 1 ? "" : "s") + " of the work" : "; add clips of the work to play your asking over them") : "") +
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
