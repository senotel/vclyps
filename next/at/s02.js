/* ═══════════════════════════════════════════════════════════
   next/at/s02.js: POV: a real moment on the job (auto template story-pov-moment)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "8. POV: real moment on the job"). Folder: examples/wave3/S02-pov-real-moment. Goal: trust and follows (behind
   the scenes with a little drama; the owner's calm and the quality of the work carry it).

   The real ones (a mobile car detailer's at 3.0M, 1.8M and 1.1M views) are filmed first person: a short typed
   premise in small capitals at the top ("POV: client didn't want to pay for a job after we agreed on a price"),
   held over a live moment with the customer, whose line shows in quotes as it is said ("Record this bro"); then the
   work, quiet, under a song; then the result, sometimes with one plain line of the owner's at the end
   ("Well he got it for free at least").
     - the FIRST video is the live moment: the app hears only that one. It plays around the lines said, with its sound
     - the other clips, in the order added, are the work; the LAST one is the result (with one long video only, the
       work comes from its middle and the result from its end)
     - text: line 1 the creator typed (the premise) and line 2 (optional, the end line), shown as typed; the said
       lines are taken from the transcript where the AI pointed (never the AI's own wording). Nothing is added: no
       "POV:" unless it was typed, no names, no claims, nothing about who said what
   The AI only points at up to three said lines. Everything is plain editor clips, overlays and texts, editable after.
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
    const MAX_CLIPS = 14, MAX_PREMISE = 110, MAX_END = 60, MAX_QUOTE_WORDS = 18, MAX_QUOTES = 3;
    const MSG_NONE = "Add your clips first: the moment with your customer (one video, sound on), the work, then the result.";
    const MSG_VIDEO = "This template plays the moment with its sound, so it needs at least one video. Add the clip of the moment first, then the work and the result.";
    const MSG_EMPTY = "Type your POV line on the template page (what happened, e.g. \"POV: the client asked me to film the whole job\"), then try again.";
    const MSG_SHORT = "Your clips are too short to show. Film a few seconds of each part, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;\-–—]+|[\s,;\-–—]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }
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
    const clean = (w) => String(w == null ? "" : w).trim().replace(/^[\s"“”‘(\[,.;:…\-–—]+/, "").replace(/[\s"“”(\[\],.;:…\-–—]+$/, "").replace(/^'+|'+$/g, "");
    const FILL = new Set(["um", "uh", "uhm", "umm", "erm", "er", "hmm", "mm"]);
    const shownW = (w) => (FILL.has(norm(w)) ? "" : clean(w));
    const endOfWord = (w) => (+w.e > +w.s ? +w.e : +w.s + 0.3);
    function endOf(words, i, phrase) {
      const want = norm(phrase);
      let s = "";
      for (let k = i; k < Math.min(words.length, i + 40); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
      return Math.min(words.length - 1, i);
    }
    function isTalk(words) {
      const toks = words.map((w) => norm(w.w)).filter(Boolean);
      if (toks.length < 3) return false;
      if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words) < (window.EthSpeech.LYRICS_AT || 0.5);
      return true;
    }
    function band(h) {
      const c = document.createElement("canvas");
      c.width = FW; c.height = h;
      const g = c.getContext("2d");
      g.fillStyle = "#000000"; g.fillRect(0, 0, FW, h);
      return c;
    }

    /* The looks. Each copies one real POV-on-the-job video (ref), or is made plain. Times are seconds.
       lead: the seconds before the first said line; live: the most seconds of the moment; cut / work: each work shot
       and the most seconds of work; end: the result held
       prem: how the typed premise shows (caps = small capitals at the top / stack = capitals broken at its commas into
       a header / pill = a small white pill / low = the lower third / none); premFor: its seconds ("live" = through
       the moment, "all" = the whole video); bars: black bands above and below for the first seconds
       q: how the said lines show (quote = in quotes, middle / box = small black boxes / top = in quotes at the top /
       big = the first one big at 0 s / none); caps: small captions through the moment instead
       endL: how the typed end line shows (box = a small dark box / white = a white box, big / lesson = big, centred,
       on a darkened end / none); first: the end line (or a said line) at 0 s over the result, then back to the start
       loop: the last moment is the first frame again, so it loops; quiet: no song */
    const FORMATS = [
      { id: "letterbox", name: "Caps premise", ref: "https://www.tiktok.com/@atfcardetailing1/video/7678476205384797471",
        lead: 0.4, live: 12, cut: 1.8, work: 13, end: 3.0, prem: "caps", premFor: "live", bars: 2.2, q: "quote", endL: "box", music: "chill lofi" },
      { id: "black-box", name: "Black boxes", ref: "https://www.tiktok.com/@atfcardetailing1/video/7678476205384797471",
        lead: 0.4, live: 12, cut: 1.8, work: 13, end: 3.2, prem: "caps", premFor: 4, q: "box", endL: "white", music: "chill lofi" },
      { id: "risky", name: "Straight in", ref: "https://www.tiktok.com/@atfcardetailing1/video/7602399957890436366",
        lead: 0, live: 10, cut: 2.2, work: 14, end: 4.0, prem: "caps", premFor: "live", q: "quote", endL: "box", music: "smooth rnb" },
      { id: "stat-header", name: "Header lines", ref: "https://www.tiktok.com/@atfcardetailing1/video/7406181448794901803",
        lead: 0.4, live: 12, cut: 2.0, work: 14, end: 3.0, prem: "stack", premFor: "live+", q: "none", caps: true, endL: "box", music: "chill hip hop" },
      { id: "outcome-first", name: "Ending first", ref: "https://www.tiktok.com/@atfcardetailing1/video/7678476205384797471",
        lead: 0.4, live: 12, cut: 1.8, work: 12, end: 3.0, first: true, prem: "caps", premFor: "live", q: "quote", endL: "none", music: "chill lofi" },
      { id: "quote-only", name: "Their line first", ref: "https://www.tiktok.com/@atfcardetailing1/video/7602399957890436366",
        lead: 0, live: 10, cut: 2.0, work: 13, end: 3.4, prem: "none", q: "big", endL: "box", music: "smooth rnb" },
      { id: "chest-cam", name: "Real time", ref: "https://www.tiktok.com/@connordoescoffee/video/7690579400382795030",
        lead: 1.0, live: 20, cut: 3.6, work: 18, end: 3.6, prem: "pill", premFor: "all", q: "quote", endL: "none", music: "" },
      { id: "lesson", name: "Lesson at the end", ref: "https://www.tiktok.com/@atfcardetailing1/video/7678476205384797471",
        lead: 0.4, live: 12, cut: 1.8, work: 12, end: 3.6, prem: "caps", premFor: "live", q: "quote", endL: "lesson", music: "chill lofi" },
      { id: "loop", name: "Loops back", ref: "https://www.tiktok.com/@atfcardetailing1/video/7602399957890436366",
        lead: 0.2, live: 10, cut: 2.0, work: 13, end: 2.8, loop: true, prem: "caps", premFor: "live", q: "quote", endL: "box", music: "smooth rnb" },
      { id: "premise-low", name: "Premise low", ref: "https://www.tiktok.com/@atfcardetailing1/video/7678476205384797471",
        lead: 0.4, live: 12, cut: 1.8, work: 13, end: 3.0, prem: "low", premFor: "live", q: "top", endL: "box", music: "chill lofi" }
    ];

    T.add({
      id: "story-pov-moment", name: "POV: a real moment", lane: "story", look: "talk",
      input: "media", speech: true, tokens: 3,
      about: "A real moment with a customer, then the job: your typed POV line, the lines actually said shown in quotes as they're said, then the work and the result.",
      steps: ["Film the moment with your customer (sound on), then the work, then the result", "Type your POV line, and a last line if you like", "Ethlenos shows the lines that were said and cuts the work to a song. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in order: the moment with your customer (talking) first, then the work, the result last. One long video works too", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 1 },
        { id: "video", say: "The first clip is a video of the moment, with the sound on", check: (m) => m.some((x) => x.type === "video") },
        { id: "ok", say: "Ask your customer before you post, and keep faces, names and number plates out unless they agreed", tip: true },
        { id: "max", say: "Up to 14 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your POV line", what: "POV line", placeholder: "POV: the client asked me to film the whole job\nAlways film your jobs", min: 1, max: 2, maxLen: MAX_PREMISE, open: true,
        note: "Line 1 is your POV line, shown at the start as you type it. Line 2 is optional: one last line for the end. Only your words and what was said go on screen." },
      formats: FORMATS,
      preview: "next/at/s02.mp4?v=w3",
      poster: "next/at/s02.jpg?v=w3",
      prompt(words, opt) {
        opt = opt || {};
        const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"POV: a real moment\". A small business owner (detailing, cleaning, haircuts, repairs, food) films a real moment with a customer first person, then the work and the result. Their typed POV line sits at the top; up to three lines actually said in the moment show in quotes as they are said.\n" +
          "RULES: only what is actually said. Every \"say\" is a run of transcript words copied exactly as written (even misheard), in spoken order, 2 to 12 words. Never reword, summarise or add a word. " +
          "\"quotes\" are the 1 to 3 strongest lines of the moment, in the order said: a surprising request, a complaint, a reaction, a short reply. Skip greetings and filler. Fewer is better than weak ones. " +
          "If the transcript is song lyrics, or nothing is said, return {\"notTalk\": true}.\n" +
          "JSON to return:\n{\n \"quotes\": [{\"say\": \"\"}]\n}\n" +
          (opt.labels && opt.labels.length ? "The creator's POV line (context only, never copy it into a say): " + String(opt.labels[0]).slice(0, 120) + "\n" : "") +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        // formats[0]'s black bands belong to it alone (the other looks don't inherit them)
        const F = Object.assign({}, FORMATS[0], opt.format ? { bars: 0 } : {}, opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        const Tm = media.find((m) => m.type === "video");
        if (!Tm) throw new Error(MSG_VIDEO);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.filter((m) => m === Tm).concat(media.filter((m) => m !== Tm).slice(0, MAX_CLIPS - 1)); }
        const others = media.filter((m) => m !== Tm);
        const TD = +Tm.duration;
        const raw = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)) : [];
        const P = tidy(raw[0], MAX_PREMISE), E = tidy(raw[1], MAX_END);
        const typed = [P, E].filter(Boolean);
        const isImg = (m) => m.type === "image";
        const W = (Array.isArray(words) ? words : []).filter((w) => w && String(w.w == null ? "" : w.w).trim() && isFinite(+w.s) && +w.s >= 0 && +w.s < TD + 0.5);
        const BAG = T.saidBag ? T.saidBag(W, typed) : null;
        const keep = (s) => (T.keepSaid ? T.keepSaid(s, W, typed, BAG) : s);

        // ── 1) the said lines: where the AI pointed, shown as the transcript has them, in the order said ──
        const talk = isTalk(W) && A && typeof A === "object" && !Array.isArray(A) && !A.notTalk;
        const asked = talk && Array.isArray(A.quotes) ? A.quotes : [];
        const quotes = [];
        let from = 0, late = null;   // late: a line said after the work (the reaction to the result, in one long take)
        for (const q of asked) {
          if (quotes.length >= MAX_QUOTES) break;
          const s = q && typeof q === "object" && typeof q.say === "string" ? q.say.trim() : "";
          if (!s || !norm(s)) continue;
          const i = findSaid(W, s, from);
          if (i < 0) continue;
          const j = endOf(W, i, s);
          if (j - i + 1 > MAX_QUOTE_WORDS) continue;
          const st = +W[i].s, en = Math.min(TD, endOfWord(W[j]));
          if (en <= st) continue;
          const shown = W.slice(i, j + 1).map((w) => shownW(w.w)).filter(Boolean).join(" ");
          if (!shown || !keep(shown)) continue;
          const far = quotes.length ? st - quotes[quotes.length - 1].e > F.live : st > Math.max(40, TD * 0.75);
          if (far) {
            // too far from the moment: kept only as the reaction at the end, said in the last half of a long take
            if (!late && quotes.length && st >= TD * 0.5) { late = { i: i, j: j, s: st, e: en, text: shown }; from = j + 1; }
            continue;
          }
          quotes.push({ i: i, j: j, s: st, e: en, text: shown });
          from = j + 1;
        }
        if (!P && !quotes.length) throw new Error(MSG_EMPTY);

        // ── 2) the moment: the first video around the said lines, with its sound ──
        const live = [];
        if (quotes.length) {
          let a = Math.max(0, quotes[0].s - F.lead), b = Math.min(TD, quotes[0].e + 0.6);
          for (let k = 1; k < quotes.length; k++) {
            const q = quotes[k];
            if (q.s - b > 2.5) { live.push({ a: a, b: b }); a = Math.max(b, q.s - 0.4); }
            b = Math.min(TD, q.e + 0.6);
          }
          live.push({ a: a, b: b });
          // never longer than the look allows: the later lines go first
          while (live.length > 1 && live.reduce((s, p) => s + p.b - p.a, 0) > F.live) live.pop();
          if (live[0].b - live[0].a > F.live) live[0].b = live[0].a + F.live;
          // the moment needs a few seconds even when the line is short
          const L0 = live.reduce((s, p) => s + p.b - p.a, 0);
          if (L0 < 2.5) live[live.length - 1].b = Math.min(TD, live[live.length - 1].b + (2.5 - L0));
        } else live.push({ a: 0, b: Math.min(TD, F.premFor === "all" ? F.live : 5) });
        const liveEnd = live[live.length - 1].b;
        // the reaction: its own moment of the long take, after the result
        let lPiece = late && late.s > liveEnd + 2 ? { a: Math.max(liveEnd + 0.3, late.s - 1.2), b: Math.min(TD, late.e + (E ? 2.6 : 0.8)) } : null;   // room for the end line after it
        if (lPiece && lPiece.b - lPiece.a < 0.6) lPiece = null;
        const kept = quotes.filter((q) => live.some((p) => q.s >= p.a - 0.01 && q.s < p.b)).concat(lPiece ? [late] : []);

        // ── 3) the work: the middle of a long first video, then the other clips; the last clip is the result ──
        const resultM = others.length ? others[others.length - 1] : null;
        const sources = [];
        const midA = liveEnd + 0.3, midB = (lPiece ? lPiece.a : TD - (resultM ? 0 : F.end)) - 0.3;
        if (midB - midA >= 2.5) sources.push({ m: Tm, a: midA, b: midB });
        others.slice(0, -1).forEach((m) => sources.push({ m: m, a: 0, b: isImg(m) ? Infinity : +m.duration }));
        const maxCuts = Math.max(1, Math.floor(F.work / F.cut));
        const per = sources.map((s) => (isImg(s.m) ? 1 : Math.max(1, Math.min(s.m === Tm ? 6 : 3, Math.ceil((s.b - s.a) / Math.max(4.5, F.cut * 2))))));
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
        let result = null;
        if (resultM) {
          if (isImg(resultM)) result = { m: resultM, dur: F.end, len: F.end };
          else { const L = Math.min(F.end, +resultM.duration); if (L >= 0.3) result = { m: resultM, in: +resultM.duration - L, out: +resultM.duration, len: L }; }
        } else if (!lPiece) {
          const a = Math.max(liveEnd, TD - F.end);
          if (TD - a >= 0.5) result = { m: Tm, in: a, out: TD, len: TD - a };
        }

        // ── 4) the timeline ──
        const seq = [];
        let lead = null;
        const opener = F.first ? (E ? { text: E, typed: true } : kept.length ? kept.reduce((b, q) => (q.j - q.i < b.j - b.i ? q : b)) : null) : null;
        if (F.first && result && result.len >= 0.8 && opener) {
          const L = Math.min(1.8, result.len);
          lead = isImg(result.m) ? { m: result.m, dur: L, len: L, role: "lead" } : { m: result.m, in: result.out - L, out: result.out, len: L, role: "lead" };
          seq.push(lead);
        }
        live.forEach((p) => seq.push({ m: Tm, in: p.a, out: p.b, len: p.b - p.a, role: "live" }));
        work.forEach((p) => seq.push(Object.assign({ role: "work" }, p)));
        if (result) seq.push(Object.assign({ role: "result" }, result));
        if (lPiece) seq.push({ m: Tm, in: lPiece.a, out: lPiece.b, len: lPiece.b - lPiece.a, role: "live", late: true });
        if (F.loop && live.length) seq.push({ m: Tm, in: live[0].a, out: Math.min(TD, live[0].a + 0.8), len: Math.min(0.8, TD - live[0].a), role: "loop" });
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
          const sound = p.role === "live" || (F.quiet !== false && p.role === "result" && !F.music && !isImg(p.m));
          const c = isImg(p.m) ? { mediaId: p.m.id, dur: +p.len.toFixed(3) }
            : { mediaId: p.m.id, in: +p.in.toFixed(3), out: +(p.in + p.len).toFixed(3), speed: 1, muted: !sound, volume: sound ? 1 : 0 };
          if (isImg(p.m)) c.kf = { zoom: [[0, 1, "linear"], [+p.len.toFixed(3), 1.05, "linear"]] };
          clips.push(c);
          t += p.len; p.e = t;
        });
        const len = t;
        const at = (s) => { for (const p of real) if (p.role === "live" && s >= p.in - 0.02 && s <= p.in + p.len + 0.02) return p.s + clamp(s - p.in, 0, p.len); return null; };
        const liveTL = real.filter((p) => p.role === "live" && !p.late);
        const liveS = liveTL.length ? liveTL[0].s : 0, liveE = liveTL.length ? liveTL[liveTL.length - 1].e : 0;
        const resP = real.find((p) => p.role === "result");

        // ── 5) the texts ──
        const texts = [], overlays = [];
        const caps = (s) => s.toUpperCase();
        // the premise, as typed (in capitals where the look has them)
        let premBox = null;
        const showPrem = P && (F.prem !== "none" || !kept.length);
        if (showPrem) {
          const st = F.prem === "none" ? "caps" : F.prem;
          const s0 = lead ? lead.e : 0;
          let d = F.premFor === "all" ? len - s0 : F.premFor === "live" ? Math.max(3, liveE - s0) : F.premFor === "live+" ? Math.max(4, (work.length ? Math.min(len, liveE + work[0].len) : liveE) - s0) : +F.premFor;
          d = Math.max(0.8, Math.min(d, len - s0));
          let o = null;
          if (st === "caps") {
            const Wr = wrapN(caps(P), 50, 880, 32, 700, 4, FONT);
            o = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, lineH: 1.35, strokeW: 0.05, shBlur: 0.45, y: (150 + (Wr.lines.length - 1) * Wr.px * 0.68) / FH, shOpacity: 0.85 };
            premBox = { top: 150 - Wr.px, bottom: 150 + (Wr.lines.length) * Wr.px * 1.36 };
          } else if (st === "stack") {
            // a header: the line broken where the creator put commas (or " - " / "|"), one part to a line
            const parts = P.split(/\s*(?:,|\||\s[-–—]\s)\s*/).map((x) => x.trim()).filter(Boolean);
            const lines = [];
            let px = 48;
            parts.forEach((x) => { const Wr = wrapN(caps(x), 48, 880, 30, 700, 2, FONT); px = Math.min(px, Wr.px); Wr.lines.forEach((l) => lines.push(l)); });
            const shownL = lines.slice(0, 6);
            if (shownL.length < lines.length) { const Wr = wrapN(caps(P), 40, 880, 28, 700, 5, FONT); shownL.length = 0; Wr.lines.forEach((l) => shownL.push(l)); px = Wr.px; }
            o = { text: shownL.join("\n"), size: U(px), weight: 700, lineH: 1.4, strokeW: 0.05, shBlur: 0.45, y: (170 + (shownL.length - 1) * px * 0.7) / FH, shOpacity: 0.85 };
          } else if (st === "pill") {
            const Wr = wrapN(P, 44, 760, 30, 600, 3, FONT);
            o = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 600, lineH: 1.18, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95,
              boxRadius: Wr.lines.length > 1 ? 0.3 : 0.5, y: (210 + (Wr.lines.length - 1) * Wr.px * 0.59) / FH };
          } else if (st === "low") {
            const Wr = wrapN(caps(P), 50, 880, 32, 700, 4, FONT);
            o = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, lineH: 1.35, strokeW: 0.05, shBlur: 0.45, y: (1270 + (Wr.lines.length - 1) * Wr.px * 0.68) / FH, shOpacity: 0.85 };
          }
          if (o) texts.push(text(Object.assign({ start: +s0.toFixed(3), dur: +d.toFixed(3) }, s0 + d < len - 0.05 ? { animOut: "fade", animOutLen: 0.3 } : {}, o)));
          // black bands above and below for the first seconds of the moment (the premise sits in the top one)
          if (F.bars && st === "caps" && liveTL.length) {
            const bd = Math.min(F.bars, liveTL[0].len);
            if (bd >= 0.6) {
              const h = Math.round(Math.max(330, (premBox ? premBox.bottom : 300) + 40));
              overlays.push({ canvas: band(h), start: +liveS.toFixed(3), dur: +bd.toFixed(3), x: 0.5, y: h / 2 / FH, scale: 1, name: "top band" });
              overlays.push({ canvas: band(330), start: +liveS.toFixed(3), dur: +bd.toFixed(3), x: 0.5, y: 1 - 165 / FH, scale: 1, name: "bottom band" });
            }
          }
        }

        // the said lines, as they are said
        const QSTY = {
          quote: { px: 56, min: 34, w: 860, y: 1180, weight: 600 },
          top: { px: 56, min: 34, w: 860, y: 330, weight: 600 },
          box: { px: 44, min: 30, w: 800, y: 1060, weight: 600, box: true },
          big: { px: 44, min: 32, w: 820, y: 1180, weight: 600 }
        };
        let skipCaps = [];
        const qs = F.caps ? null : QSTY[F.q] || null;
        if (qs) {
          kept.forEach((q, n) => {
            if (opener === q && lead) return;   // it opened the video already: never twice
            const s0 = at(q.s);
            if (s0 == null) return;
            const pe = (() => { for (const p of real) if (s0 >= p.s - 0.01 && s0 < p.e) return p.e; return len; })();
            // one block for a short line; a long one a few words at a time
            const ids = []; for (let k = q.i; k <= q.j; k++) if (shownW(W[k].w)) ids.push(k);
            const groups = [];
            if (ids.length <= 7) groups.push(ids);
            else {
              // a few words at a time, broken where a sentence or a clause ends
              let cur = [];
              ids.forEach((k) => { cur.push(k); const wk = String(W[k].w).trim(); if (cur.length >= 6 || (cur.length >= 2 && /[.?!]["”]?$/.test(wk)) || (cur.length >= 4 && /[,;:]$/.test(wk))) { groups.push(cur); cur = []; } });
              if (cur.length) groups.push(cur);
            }
            if (groups.length > 1 && groups[groups.length - 1].length < 2) { const x = groups.pop(); groups[groups.length - 1] = groups[groups.length - 1].concat(x); }
            groups.forEach((g, gi) => {
              const a0 = at(+W[g[0]].s);
              if (a0 == null) return;
              const nx = gi + 1 < groups.length ? at(+W[groups[gi + 1][0]].s) : null;
              let e0 = nx != null ? nx : (at(Math.min(TD, endOfWord(W[g[g.length - 1]]))) || a0 + 0.8) + 0.6;
              const nq = kept[n + 1] ? at(kept[n + 1].s) : null;
              e0 = Math.min(e0, pe, len, nq != null && nq > a0 ? nq - 0.07 : Infinity);
              if (e0 - a0 < 0.6) e0 = Math.min(pe, len, a0 + 0.6, nq != null && nq > a0 ? nq - 0.07 : Infinity, nx != null && nx > a0 ? nx - 0.07 : Infinity);
              if (e0 - a0 < 0.3) return;
              let words = g.map((x) => shownW(W[x].w)).join(" ");
              if (!qs.box) words = (gi === 0 ? "“" : "") + words + (gi === groups.length - 1 ? "”" : "");
              const big = F.q === "big" && n === 0;
              const Wr = wrapN(words, big ? 64 : qs.px, big ? 860 : qs.w, big ? 44 : qs.min, big ? 700 : qs.weight, 3, FONT);
              const o = { text: Wr.lines.join("\n"), start: +Math.max(0, a0 - 0.05).toFixed(3), dur: +(e0 - Math.max(0, a0 - 0.05)).toFixed(3), size: U(Wr.px),
                weight: big ? 700 : qs.weight, lineH: 1.16, y: ((big ? 900 : qs.y) + (Wr.lines.length - 1) * Wr.px * 0.58) / FH, animIn: "fade", animInLen: 0.15 };
              if (qs.box) Object.assign(o, { shadow: false, boxOn: true, boxColor: "#000000", boxOpacity: 0.82, boxRadius: 0.18 });
              texts.push(text(o));
            });
          });
        }
        // the end line, as typed, over the result (or at 0 s in the look that opens on it)
        let endShown = false;
        if (lead && opener) {
          const Wr = opener.typed ? wrapN(opener.text, 52, 820, 36, 700, 3, FONT) : wrapN("“" + opener.text + "”", 52, 820, 36, 700, 3, FONT);
          texts.push(text({ text: Wr.lines.join("\n"), start: 0, dur: +lead.len.toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.15, y: (900 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH,
            animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }));
          endShown = !!opener.typed;
        }
        if (E && !endShown && F.endL !== "none") {
          let s0 = resP ? resP.s + 0.3 : Math.max(0, len - 2.5);
          // after the reaction has been said (never over it)
          const lateE = lPiece ? at(Math.min(TD, late.e)) : null;
          if (lateE != null) s0 = Math.max(s0, lateE + 0.3);
          const e0 = F.loop && resP ? resP.e : len;
          if (e0 - s0 >= 0.8) {
            if (F.endL === "white") {
              const Wr = wrapN(E, 56, 760, 40, 700, 3, FONT);
              texts.push(text({ text: Wr.lines.join("\n"), start: +s0.toFixed(3), dur: +(e0 - s0).toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.15, color: INK, shadow: false,
                boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.22, y: (1180 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH, animIn: "pop", animInLen: 0.2 }));
            } else if (F.endL === "lesson") {
              const Wr = wrapN(E, 74, 860, 48, 400, 4, SERIF);
              texts.push(text({ text: Wr.lines.join("\n"), start: +s0.toFixed(3), dur: +(e0 - s0).toFixed(3), size: U(Wr.px), font: SERIF, weight: 400, lineH: 1.1, shOpacity: 0.8, shBlur: 0.5,
                y: 900 / FH, animIn: "fade", animInLen: 0.5 }));
            } else {
              const Wr = wrapN(E, 48, 800, 32, 600, 3, FONT);
              texts.push(text({ text: Wr.lines.join("\n"), start: +s0.toFixed(3), dur: +(e0 - s0).toFixed(3), size: U(Wr.px), weight: 600, lineH: 1.18, shadow: false,
                boxOn: true, boxColor: "#000000", boxOpacity: 0.72, boxRadius: 0.2, y: (1300 + (Wr.lines.length - 1) * Wr.px * 0.59) / FH, animIn: "fade", animInLen: 0.3 }));
            }
            endShown = true;
          }
        }

        return {
          clips: clips,
          texts: texts,
          overlays: overlays,
          sfx: [],
          // the header look has small captions through the moment (no quotes then, so nothing shows twice)
          captions: F.caps ? { style: opt.capStyle || "minimal", y: 0.6 } : undefined,
          music: F.music ? { query: F.music, gain: 0.32 } : undefined,
          summary: "POV moment (" + F.name + "): " + len.toFixed(1) + " s, the moment " + (liveE - liveS).toFixed(1) + " s, " + work.length + " work shot" + (work.length === 1 ? "" : "s") +
            (kept.length ? "; " + kept.length + " said line" + (kept.length === 1 ? "" : "s") + (qs ? " in quotes" : F.caps ? " in captions" : "") : "; no said line was used") +
            (P ? (showPrem ? "; your POV line at the top" : "") : "; no POV line typed (it is the hook: add one)") + (E ? (endShown ? ", your last line at the end" : "") : "") +
            (dropped ? "; " + dropped + " clips left out (14 at most)" : "")
        };
      }
    });
    return true;
  }

  if (!install()) {
    let tries = 0;
    const again = () => { if (!install() && ++tries < 40) setTimeout(again, 100); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", again, { once: true }); else setTimeout(again, 0);
  }
})();
