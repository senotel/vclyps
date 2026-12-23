/* ═══════════════════════════════════════════════════════════
   next/at/s01.js: Free for a stranger (auto template story-free-stranger)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "4. Free for a stranger"). Folder: examples/wave3/S01-free-stranger. Goal: viral reach that shows the service
   (a real before and after) and builds trust through goodwill.

   The real ones (a pressure washer's at 30.2M, 20.6M and 460K views, a barber's street haircut at 4.6M) all run the
   same way: the owner asks a stranger, at the door or on the street, if they can do the job for free; the answer;
   a long quiet stretch of the work under a song; the clean result; and, when there is one, what the person says
   about it. Text is sparse: only a few said lines, big, in the top third, as they are said ("HELLO",
   "IT'LL LOOK LIKE NEW CONCRETE"). One barber look has small captions all the way through instead.
     - the FIRST video is the ask: the app hears only that one. It is played around the ask and the answer, with
       its own sound
     - the other clips, in the order added, are the work; the LAST one is the result (with one long video only,
       the work is taken from its middle and the result from its end)
     - text: only said words, taken from the transcript at the place the AI pointed to (never the AI's own wording);
       a typed line (optional) only in the looks that show one, as typed. Nothing is added to the creator's words,
       and nothing says how the person felt or what they agreed to beyond what they are heard saying
     - a song from the free library under the work, low under the talking
   The AI only points at three said lines (the ask, the answer, what is said about the result) and copies them.
   Everything is plain editor clips, overlays and texts, so all of it can be changed by hand after.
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
    const ROUND = "Fredoka", FONT = "Inter", MARKER = "Permanent Marker", INK = "#141418";
    const MAX_CLIPS = 14, MAX_LINE = 70, MAX_QUOTE_WORDS = 20;
    const MSG_NONE = "Add your clips first: you asking (one video with the talking), the work, then the result.";
    const MSG_VIDEO = "This template plays your ask with its sound, so it needs at least one video. Add the clip of you asking first, then the work and the result.";
    const MSG_ASK = "Your ask wasn't heard in the first video. Put the clip of you asking (\"can I do it for free?\") first, or type a line on the template page, then try again.";
    const MSG_SHORT = "Your clips are too short to show. Film a few seconds of each part, then try again.";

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
        shOpacity: 0.5, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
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
      for (let k = i; k < Math.min(words.length, i + 40); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
      return Math.min(words.length - 1, i);
    }
    // is it talking, or song words the speech model "heard" in music?
    function isTalk(words) {
      const toks = words.map((w) => norm(w.w)).filter(Boolean);
      if (toks.length < 4) return false;
      if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words) < (window.EthSpeech.LYRICS_AT || 0.5);
      return true;
    }

    /* The looks. Each copies one real "free for a stranger" video (ref), or is made plain. Times are seconds.
       lead: seconds of the walk-up before the first said line; gap: a pause longer than this between the ask and the
       answer is cut out; cut: each work shot; work: the most seconds of work; end: the result held
       quotes: how the said lines show (big = big round capitals in the top third, as said / none)
       title: the verdict held at the top from the work on (only when it was said); first: the strongest line over the
       result at 0 s, then back to the start; split: before/after split, "open" at 0 s or "end" after the result
       sign: the typed line as a handwritten card at the start; line: the typed line small at the top over the ask
       caps: small captions all the way through (no big lines); endSound: the result keeps its own sound (the reaction),
       quiet: no text over the end */
    const FORMATS = [
      { id: "door-knock", name: "Door knock", ref: "https://www.tiktok.com/@sbpressurewashing/video/7636773061974363423",
        lead: 1.2, gap: 3, cut: 1.7, work: 14, end: 3.0, quotes: "big", music: "feel good acoustic" },
      { id: "offer-first", name: "Offer first", ref: "https://www.tiktok.com/@sbpressurewashing/video/7454743080961395998",
        lead: 0.15, gap: 2, cut: 1.6, work: 13, end: 2.4, quotes: "big", split: "end", music: "feel good acoustic" },
      { id: "quote-first", name: "Best line first", ref: "https://www.tiktok.com/@sbpressurewashing/video/7221612537089936682",
        lead: 0.6, gap: 2.5, cut: 1.5, work: 12, end: 2.6, quotes: "big", first: true, music: "warm acoustic" },
      { id: "street-stop", name: "Street stop", ref: "https://www.tiktok.com/@vicblends/video/7596062115115388190",
        lead: 0.8, gap: 4, cut: 2.2, work: 15, end: 3.6, quotes: "none", caps: true, endSound: true, music: "lofi chill" },
      { id: "verdict-title", name: "Their words on top", ref: "https://www.tiktok.com/@sbpressurewashing/video/7636773061974363423",
        lead: 1.0, gap: 3, cut: 1.7, work: 14, end: 3.0, quotes: "big", title: true, music: "feel good acoustic" },
      { id: "fast-cut", name: "Fast cut", ref: "https://www.tiktok.com/@sbpressurewashing/video/7454743080961395998",
        lead: 0.15, gap: 1.0, cut: 0.8, work: 5, end: 2.2, quotes: "big", music: "upbeat pop" },
      { id: "reaction", name: "Hold on the reaction", ref: "https://www.tiktok.com/@vicblends/video/7596062115115388190",
        lead: 0.8, gap: 3, cut: 2.0, work: 13, end: 4.2, quotes: "big", endSound: true, quiet: true, music: "lofi chill" },
      { id: "sign", name: "Sign first", ref: "https://www.tiktok.com/@1015aesthetics/video/7589035659252239638",
        lead: 2.0, gap: 2.5, cut: 1.6, work: 12, end: 3.0, quotes: "big", sign: true, music: "upbeat acoustic" },
      { id: "split-open", name: "Before/after open", ref: "https://www.tiktok.com/@sbpressurewashing/video/7454743080961395998",
        lead: 0.6, gap: 2.5, cut: 1.6, work: 12, end: 2.6, quotes: "big", split: "open", music: "feel good acoustic" },
      { id: "silent", name: "No captions", ref: "https://www.tiktok.com/@sbpressurewashing/video/7636773061974363423",
        lead: 1.2, gap: 3, cut: 1.9, work: 15, end: 3.2, quotes: "none", line: true, music: "calm acoustic" }
    ];

    T.add({
      id: "story-free-stranger", name: "Free for a stranger", lane: "story", look: "talk",
      input: "media", speech: true, tokens: 3,
      about: "Offer your service free to someone, then show the work and the result. The lines you and they actually say show big as they're said; a song carries the work.",
      steps: ["Film yourself asking (\"can I do this for you for free?\") with their answer, then the work, then the result", "Ethlenos hears the ask, picks the lines that were said and cuts the work to a song", "Only words that were said go on screen. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in order: you asking (with talking) first, then the work, the result last. One long video works too", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 1 },
        { id: "video", say: "The first clip is a video of you asking, with the sound on", check: (m) => m.some((x) => x.type === "video") },
        { id: "ok", say: "Only film people who are happy to be filmed, and ask them before you post. Blur anyone who didn't agree", tip: true },
        { id: "max", say: "Up to 14 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "A line of your own (optional)", what: "line", placeholder: "Free haircut for a stranger", min: 0, max: 1, maxLen: MAX_LINE, open: false,
        note: "Shown as you type it, in the looks with a sign or a top line. Leave it empty to show only what is said." },
      formats: FORMATS,
      preview: "next/at/s01.mp4?v=w3",
      poster: "next/at/s01.jpg?v=w3",
      prompt(words, opt) {
        opt = opt || {};
        const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Free for a stranger\". A small business owner (cleaning, haircuts, nails, detailing, repairs, food) films themself offering their service free to a stranger at a door or on the street, the stranger's answer, the work, and the result. A few of the lines actually said show big as they are said.\n" +
          "RULES: only what is actually said. Every \"say\" is a run of transcript words copied exactly as written (even misheard), in spoken order, 2 to 14 words. Never reword, summarise or add a word. " +
          "\"ask\" is the offer itself (e.g. \"can I pressure wash your driveway for free\", \"want a free haircut\"), said near the start. " +
          "\"yes\" is the answer to the offer, said right after it (e.g. \"sure go ahead\", \"for real\"); empty if no answer is heard. " +
          "\"verdict\" is a line said about the finished result, after the work (e.g. \"it looks brand new\", \"I love it\"); empty if none is heard. " +
          "\"first\" names the strongest of the three to open the video on: \"ask\", \"yes\" or \"verdict\". " +
          "Leave a line empty rather than guess. If the transcript is song lyrics, or nobody offers anything, return {\"notTalk\": true}.\n" +
          "JSON to return:\n{\n \"ask\": {\"say\": \"\"},\n \"yes\": {\"say\": \"\"},\n \"verdict\": {\"say\": \"\"},\n \"first\": \"ask\"\n}\n" +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        const Tm = media.find((m) => m.type === "video");
        if (!Tm) throw new Error(MSG_VIDEO);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.filter((m) => m === Tm).concat(media.filter((m) => m !== Tm).slice(0, MAX_CLIPS - 1)); }
        const others = media.filter((m) => m !== Tm);
        const TD = +Tm.duration;
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => tidy(x, MAX_LINE)).filter(Boolean) : [];
        const L1 = typed[0] || "";
        const isImg = (m) => m.type === "image";
        const W = (Array.isArray(words) ? words : []).filter((w) => w && String(w.w == null ? "" : w.w).trim() && isFinite(+w.s) && +w.s >= 0 && +w.s < TD + 0.5);
        const BAG = T.saidBag ? T.saidBag(W, typed) : null;
        const keep = (s) => (T.keepSaid ? T.keepSaid(s, W, typed, BAG) : s);

        // ── 1) the said lines: found where the AI pointed, shown as the transcript has them ──
        const talk = isTalk(W) && A && typeof A === "object" && !Array.isArray(A) && !A.notTalk;
        const sayOf = (k) => (A && A[k] && typeof A[k] === "object" && typeof A[k].say === "string" ? A[k].say.trim() : "");
        function quote(k, from, minS, maxS) {
          const s = sayOf(k);
          if (!talk || !s || !norm(s)) return null;
          const i = findSaid(W, s, from);
          if (i < 0) return null;
          const j = endOf(W, i, s);
          if (j - i + 1 > MAX_QUOTE_WORDS) return null;
          const st = +W[i].s, en = Math.min(TD, endOfWord(W[j]));
          if (st < minS || st > maxS || en <= st) return null;
          const shown = W.slice(i, j + 1).map((w) => shownW(w.w)).filter(Boolean).join(" ");
          if (!shown || !keep(shown)) return null;
          return { k: k, i: i, j: j, s: st, e: en, text: shown };
        }
        const ask = quote("ask", 0, 0, Math.max(25, TD * 0.6));
        const yes = quote("yes", ask ? ask.j + 1 : 0, ask ? ask.e - 0.05 : 0, ask ? ask.e + 15 : Math.max(25, TD * 0.6));
        const fromV = (yes || ask) ? (yes || ask).j + 1 : 0;
        let verdict = quote("verdict", fromV, (yes || ask) ? (yes || ask).e + 1.5 : TD * 0.3, TD);
        const opening = [ask, yes].filter(Boolean);
        if (!opening.length && !verdict && !L1) throw new Error(MSG_ASK);

        // ── 2) the ask: the first video around the ask and the answer, with its sound ──
        const tPieces = [];   // { a, b } in the first video, in order
        if (opening.length) {
          const q0 = opening[0], qN = opening[opening.length - 1];
          const a0 = Math.max(0, q0.s - F.lead);
          if (opening.length === 2 && yes.s - ask.e > F.gap) {
            tPieces.push({ a: a0, b: Math.min(TD, ask.e + 0.35) });
            tPieces.push({ a: Math.max(ask.e + 0.35, yes.s - 0.3), b: Math.min(TD, yes.e + 0.5) });
          } else tPieces.push({ a: a0, b: Math.min(TD, qN.e + 0.5) });
        } else {
          // nothing usable said at the start: its first seconds, as filmed
          tPieces.push({ a: 0, b: Math.min(TD, verdict ? Math.min(4, Math.max(1, verdict.s - 1.5)) : 4) });
        }
        const openEnd = tPieces[tPieces.length - 1].b;
        // the verdict: its own moment of the first video (a long take), after the work and the result
        let vPiece = null;
        if (verdict && verdict.s > openEnd + 1) vPiece = { a: Math.max(openEnd + 0.3, verdict.s - 1.4), b: Math.min(TD, verdict.e + 0.9) };
        else if (verdict && verdict.s <= openEnd) verdict = null;
        if (vPiece && vPiece.b - vPiece.a < 0.6) { vPiece = null; verdict = null; }

        // ── 3) the work: the middle of a long first video, then the other clips (the last one is the result) ──
        const resultM = others.length ? others[others.length - 1] : null;
        const sources = [];
        const midA = openEnd + 0.3, midB = (vPiece ? vPiece.a : TD - (resultM ? 0 : F.end)) - 0.3;
        if (midB - midA >= 2.5) sources.push({ m: Tm, a: midA, b: midB });
        others.slice(0, -1).forEach((m) => sources.push({ m: m, a: 0, b: isImg(m) ? Infinity : +m.duration }));
        const maxCuts = Math.max(1, Math.floor(F.work / F.cut));
        // how many shots from each source: one each, more from long ones, never more than the budget
        let per = sources.map((s) => (isImg(s.m) ? 1 : Math.max(1, Math.min(s.m === Tm ? 6 : 3, Math.ceil((s.b - s.a) / 4.5)))));
        while (per.reduce((x, y) => x + y, 0) > maxCuts && per.some((x) => x > 1)) { const k = per.indexOf(Math.max.apply(null, per)); per[k]--; }
        let use = sources.map((s, k) => k);
        if (sources.length > maxCuts) use = Array.from({ length: maxCuts }, (_, k) => Math.round((k * (sources.length - 1)) / Math.max(1, maxCuts - 1)));
        const work = [];
        use.forEach((k) => {
          const s = sources[k], n = per[k];
          if (isImg(s.m)) { work.push({ m: s.m, dur: F.cut, len: F.cut }); return; }
          const span = s.b - s.a;
          if (span < 0.4) return;
          const len = Math.min(F.cut, span / n);
          for (let q = 0; q < n; q++) {
            const c = s.a + (span * (q + 0.5)) / n;
            const a = clamp(c - len / 2, s.a, s.b - len);
            work.push({ m: s.m, in: a, out: a + len, len: len });
          }
        });
        // the result: the end of the last clip (or of the one long video)
        let result = null;
        if (resultM) {
          if (isImg(resultM)) result = { m: resultM, dur: F.end, len: F.end };
          else { const L = Math.min(F.end, +resultM.duration); if (L >= 0.3) result = { m: resultM, in: +resultM.duration - L, out: +resultM.duration, len: L }; }
        } else if (!vPiece) {
          const a = Math.max(openEnd, TD - F.end);
          if (TD - a >= 0.5) result = { m: Tm, in: a, out: TD, len: TD - a };
        }

        // ── 4) the timeline ──
        const seq = [];
        const firstLine = F.first ? (verdict && verdict.k === "verdict" && A.first === "verdict" ? verdict : A.first === "yes" && yes ? yes : A.first === "ask" && ask ? ask : verdict || yes || ask) : null;
        const resultShot = result || (vPiece ? { m: Tm, in: Math.max(vPiece.a, vPiece.b - 1.6), out: vPiece.b, len: Math.min(1.6, vPiece.b - vPiece.a) } : null);
        // a piece shown again later in the edit (the opener, the split) must not stop just short of its file's end:
        // the app's fast export then fails on the second use (B15 in audit/app-hunt/BUGS.md); it runs to the very end
        if (resultShot && !isImg(resultShot.m) && +resultShot.m.duration - resultShot.out > 0.001 && +resultShot.m.duration - resultShot.out < 0.6) {
          const d = +resultShot.m.duration - resultShot.out; resultShot.in += d; resultShot.out += d;
        }
        let lead = null;
        if (F.first && resultShot && resultShot.len >= 0.8) {
          const L = Math.min(1.8, resultShot.len);
          lead = isImg(resultShot.m) ? { m: resultShot.m, dur: L, len: L, role: "lead" } : { m: resultShot.m, in: resultShot.out - L, out: resultShot.out, len: L, role: "lead" };
          seq.push(lead);
        }
        let splitOpen = null;
        if (F.split === "open" && resultShot && (work.length || tPieces.length)) {
          const L = Math.min(1.8, resultShot.len);
          if (L >= 0.8) { splitOpen = isImg(resultShot.m) ? { m: resultShot.m, dur: L, len: L, role: "split" } : { m: resultShot.m, in: resultShot.out - L, out: resultShot.out, len: L, role: "split" }; seq.push(splitOpen); }
        }
        tPieces.forEach((p) => seq.push({ m: Tm, in: p.a, out: p.b, len: p.b - p.a, role: "talk", src: p }));
        work.forEach((p) => seq.push(Object.assign({ role: "work" }, p)));
        if (result) seq.push(Object.assign({ role: "result" }, result));
        if (vPiece) seq.push({ m: Tm, in: vPiece.a, out: vPiece.b, len: vPiece.b - vPiece.a, role: "talk", src: vPiece, verdict: true });
        let splitEnd = null;
        if (F.split === "end" && resultShot) {
          const L = Math.min(2.4, resultShot.len);
          if (L >= 0.8) { splitEnd = isImg(resultShot.m) ? { m: resultShot.m, dur: L, len: L, role: "split" } : { m: resultShot.m, in: resultShot.out - L, out: resultShot.out, len: L, role: "split" }; seq.push(splitEnd); }
        }
        const real = seq.filter((p) => p.len > 0.05);
        if (!real.length || real.reduce((s, p) => s + p.len, 0) < 2) throw new Error(MSG_SHORT);
        // a piece of a video that is used again later must not stop just short of the file's end: the app's fast
        // export then fails on the next use (B15 in audit/app-hunt/BUGS.md); such a piece runs to the very end
        real.forEach((p, k) => {
          if (!p.m || p.m.type !== "video" || p.in == null) return;
          const D = +p.m.duration, out = p.in + p.len;
          if (!(D - out > 0.001 && D - out < 0.6) || !real.slice(k + 1).some((q) => q.m === p.m)) return;
          p.len = D - p.in; p.out = D;
        });

        const clips = [];
        let t = 0;
        real.forEach((p) => {
          p.s = t;
          const sound = p.role === "talk" || (p.role === "result" && F.endSound && !isImg(p.m));
          const c = isImg(p.m) ? { mediaId: p.m.id, dur: +p.len.toFixed(3) }
            : { mediaId: p.m.id, in: +p.in.toFixed(3), out: +(p.in + p.len).toFixed(3), speed: 1, muted: !sound, volume: sound ? 1 : 0 };
          // a photo moves a little: a still frame among moving clips reads as a freeze
          if (isImg(p.m)) c.kf = { zoom: [[0, 1, "linear"], [+p.len.toFixed(3), 1.05, "linear"]] };
          clips.push(c);
          t += p.len; p.e = t;
        });
        const len = t;
        // where a moment of the first video lands on the timeline (null if it was cut out)
        const at = (s) => { for (const p of real) if (p.role === "talk" && s >= p.in - 0.02 && s <= p.in + p.len + 0.02) return p.s + clamp(s - p.in, 0, p.len); return null; };

        // ── 5) the before/after split (the first work shot, or the walk-up, above; the result below) ──
        const broll = [];
        const beforeShot = work.length ? work[0] : tPieces.length ? { m: Tm, in: tPieces[0].a, len: 1 } : null;
        [splitOpen, splitEnd].forEach((sp) => {
          if (!sp || !beforeShot) return;
          const bIn = isImg(beforeShot.m) ? undefined : +clamp(beforeShot.in, 0, Math.max(0, +beforeShot.m.duration - sp.len)).toFixed(3);
          broll.push(Object.assign({ mediaId: beforeShot.m.id, start: +sp.s.toFixed(3), dur: +sp.len.toFixed(3), x: 0.5, y: 0.25, scale: 1, cell: { w: 1, h: 0.5 }, shape: "square", name: "before" }, bIn != null ? { in: bIn } : {}));
          broll.push(Object.assign({ mediaId: sp.m.id, start: +sp.s.toFixed(3), dur: +sp.len.toFixed(3), x: 0.5, y: 0.75, scale: 1, cell: { w: 1, h: 0.5 }, shape: "square", name: "after" }, isImg(sp.m) ? {} : { in: +sp.in.toFixed(3) }));
        });

        // ── 6) the said lines, big, in the top third, a few words at a time as they are said ──
        const texts = [];
        // a dark edge and a soft shadow keep the white readable on a white wall or a bright sky
        const BIG = { font: ROUND, weight: 700, strokeColor: "#0b1f33", strokeW: 0.11, shadow: true, shOpacity: 0.7, shBlur: 0.4 };
        const QY = 360;
        function sayChunks(q, until) {
          const groups = []; let cur = [];
          for (let k = q.i; k <= q.j; k++) {
            if (!shownW(W[k].w)) continue;
            cur.push(k);
            const txt = cur.map((x) => shownW(W[x].w)).join(" ");
            const wk = String(W[k].w).trim();
            const brk = (/[.?!]["”]?$/.test(wk) && cur.length >= 2) || (/[,;:]$/.test(wk) && cur.length >= 3);
            if (cur.length >= 4 || txt.length >= 22 || brk) { groups.push(cur); cur = []; }
          }
          if (cur.length) { if (groups.length && cur.length === 1) groups[groups.length - 1].push(cur[0]); else groups.push(cur); }
          const out = [];
          groups.forEach((g, n) => {
            const s0 = at(+W[g[0]].s);
            if (s0 == null) return;
            const nx = n + 1 < groups.length ? at(+W[groups[n + 1][0]].s) : null;
            let e0 = nx != null ? nx : at(Math.min(TD, endOfWord(W[g[g.length - 1]]))) ;
            if (e0 == null) e0 = s0 + 0.6;
            if (nx == null) e0 += 0.45;
            e0 = Math.min(e0, until, len);
            out.push({ text: g.map((x) => shownW(W[x].w)).join(" ").toUpperCase(), s: Math.max(0, s0 - 0.05), e: e0 });
          });
          // never a flash: a short one runs on into the next one's time
          for (let n = 0; n < out.length; n++) if (out[n].e - out[n].s < 0.5) { out[n].e = Math.min(until, len, out[n].s + 0.5); if (out[n + 1]) out[n + 1].s = Math.max(out[n + 1].s, out[n].e); }
          return out.filter((c) => c.e - c.s >= 0.3);
        }
        const pieceEnd = (s) => { for (const p of real) if (s >= p.s - 0.01 && s < p.e) return p.e; return len; };
        const shown = [];
        const lineQs = [];
        if (F.quotes === "big") {
          opening.forEach((q) => lineQs.push(q));
          if (verdict && !F.title && !F.quiet) lineQs.push(verdict);
        }
        // the line that opens the video over the result is not shown again when it is said (never twice)
        const opener = lead && firstLine && firstLine.j - firstLine.i < 9 ? firstLine : null;
        lineQs.forEach((q, n) => {
          if (q === opener) return;
          const s0 = at(q.s);
          if (s0 == null) return;
          // it ends before the next said line starts (two lines never share the place)
          const nx = lineQs[n + 1] ? at(lineQs[n + 1].s) : null;
          sayChunks(q, Math.min(pieceEnd(s0), nx != null && nx > s0 ? nx - 0.02 : Infinity)).forEach((c) => {
            const Wr = wrapN(c.text, 68, 860, 48, 700, 2, ROUND);
            texts.push(text(Object.assign({}, BIG, { text: Wr.lines.join("\n"), start: +c.s.toFixed(3), dur: +(c.e - c.s).toFixed(3), size: U(Wr.px), lineH: 1.08,
              y: (QY + (Wr.lines.length - 1) * Wr.px * 0.54) / FH, animIn: "pop", animInLen: 0.15 })));
          });
          shown.push(q.k);
        });

        // the strongest line over the result at 0 s (only a short one: a long one waits for its own moment)
        if (opener) {
          const firstLine = opener;
          const Wr = wrapN(firstLine.text.toUpperCase(), 74, 860, 52, 700, 3, ROUND);
          texts.push(text(Object.assign({}, BIG, { text: Wr.lines.join("\n"), start: 0, dur: +lead.len.toFixed(3), size: U(Wr.px), lineH: 1.08,
            y: (QY + (Wr.lines.length - 1) * Wr.px * 0.54) / FH, animIn: "pop", animInLen: 0.15, animOut: "fade", animOutLen: 0.2 })));
        }
        // the verdict as the title, from the work on (it was said; the moment it is said shows no second copy)
        if (F.title && verdict) {
          const s0 = tPieces.length ? real.filter((p) => p.role === "talk" && !p.verdict).reduce((m, p) => Math.max(m, p.e), 0) : 0;
          if (len - s0 > 1) {
            const Wr = wrapN(verdict.text.toUpperCase(), 58, 860, 40, 700, 3, ROUND);
            texts.push(text(Object.assign({}, BIG, { text: Wr.lines.join("\n"), start: +s0.toFixed(3), dur: +(len - s0).toFixed(3), size: U(Wr.px), lineH: 1.08,
              y: (250 + (Wr.lines.length - 1) * Wr.px * 0.54) / FH, animIn: "fade", animInLen: 0.3 })));
          }
        }
        // the typed line: a handwritten card at the start (sign), or small at the top over the ask (line);
        // with nothing said at the start, it is the opening line of every look
        const noneSaid = !opening.length;
        if (L1 && (F.sign || F.line || noneSaid)) {
          const firstQ = texts.length ? Math.min.apply(null, texts.map((x) => x.start)) : len;
          if (F.sign) {
            const Wr = wrapN(L1, 64, 720, 44, 400, 3, MARKER);
            // the sign stands alone, as in the real one: it goes when the first said line comes up
            const d = Math.min(2.4, len, Math.max(1.2, firstQ - 0.05));
            texts.push(text({ text: Wr.lines.join("\n"), start: 0, dur: d, size: U(Wr.px), font: MARKER, weight: 400, color: INK, shadow: false, lineH: 1.12,
              boxOn: true, boxColor: "#f6f3ec", boxOpacity: 1, boxRadius: 0.08, y: 980 / FH, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }));
          } else {
            const Wr = wrapN(L1, 44, 820, 32, 600, 3, FONT);
            const d = Math.max(0.6, Math.min(F.line ? 4.5 : 5, len, noneSaid && !F.line ? firstQ : len));
            texts.push(text({ text: Wr.lines.join("\n"), start: 0, dur: +d.toFixed(3), size: U(Wr.px), weight: 600, lineH: 1.15, shOpacity: 0.8, shBlur: 0.45, strokeW: 0.05,
              y: (F.quotes === "big" && !noneSaid ? 1180 : 300 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH, animIn: "fade", animInLen: 0.3, animOut: "fade", animOutLen: 0.3 }));
          }
        }

        return {
          clips: clips,
          texts: texts,
          overlays: [],
          broll: broll.length ? broll : undefined,
          sfx: [],
          // small captions all the way through (the street look); elsewhere only the few big said lines
          captions: F.caps ? { style: opt.capStyle || "classic", y: 0.64 } : undefined,
          music: F.music ? { query: F.music, gain: 0.32 } : undefined,
          summary: "Free for a stranger (" + F.name + "): " + len.toFixed(1) + " s, " + work.length + " work shot" + (work.length === 1 ? "" : "s") +
            (result ? ", the result held " + result.len.toFixed(1) + " s" : "") +
            (shown.length ? "; said lines shown: " + shown.join(", ") : F.caps ? "; captions through the talking" : "") +
            (opening.length ? "" : "; no ask was heard, so " + (L1 ? "your line opens it" : "it opens on the first seconds")) +
            (verdict ? "; what was said about the result is kept" : "") +
            (dropped ? "; " + dropped + " clips left out (14 at most)" : "")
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
