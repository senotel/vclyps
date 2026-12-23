/* ═══════════════════════════════════════════════════════════
   next/at/v08.js: Put it to the test (auto template review-put-to-test)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "7. Put it to the test"). Folder: examples/wave3/V08-put-it-to-the-test. Goal: convert (it answers the doubt a buyer
   has, by showing it, not by claiming it), and short enough to be watched twice.

   The real ones (6 to 20 s): a customer's question typed on screen over the product in a hand, one real test (a drop,
   a pour, a pull, a scrub), and the answer typed small over what the test left behind. "Do your products break when
   I drop them?" ... "Yes." was 2.7M views: honest wins. Nothing else is on screen.
     - the clips, in the order filmed: holding it (the question shows here), the test, what it looks like after
       (one clip filmed start to finish also works: its start is the hold, its end the result)
     - the test plays at real speed with its own sound (the crack, the splash). A long one is sped up before its
       loudest moment (the drop) or through its wait (a spill soaking in); the moment itself is never sped
     - text: only the creator's typed lines: line 1 the question, line 2 (optional) the answer, which the result
       must show. No fixed words at all
   Speech is never transcribed and no AI is asked, so it is free.
   Everything is plain editor clips and texts (and one card picture), so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", INK = "#141418";
    const MAX_CLIPS = 6, MAX_Q = 90, MAX_A = 40, MAX_LEN = 24;
    const MSG_NONE = "Add your clips first: you holding it, the test, then how it looks after.";
    const MSG_PHOTOS = "This template shows a real test, so it needs a video of it. Add a clip of the test (a photo of you holding it can go first), then try again.";
    const MSG_Q = "Type the question you are testing first (like \"Does it break if I drop it?\"). It is the first thing people see.";
    const MSG_SHORT = "Your clips are too short to show a test. Film a few seconds of holding it, the test and how it looks after, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // the creator's own line, tidied only (spaces, stray end punctuation that isn't ? ! or .); never reworded
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) {
        // too long for the layout: cut at a word, never mid-word, and marked as cut (…) so it never reads as a different line
        s = s.slice(0, n + 1); const sp = s.lastIndexOf(" "); s = sp > 0 ? s.slice(0, sp) : s.slice(0, n);
        s = s.replace(/\s+(?:a|an|the|to|of|and|or|but|so|in|on|at|for|with|is|it|if)$/i, "").replace(/[\s,;:.\-–—]+$/, "") + "…";
      }
      return s.trim();
    }
    // wrapped into at most maxLines balanced lines no wider than maxW, shrinking to min; never drops a word
    function wrapN(t, px, maxW, min, weight, maxLines, upper) {
      const s = upper ? String(t).toUpperCase() : String(t);
      const words = s.split(" ").filter(Boolean);
      const greedy = (w, z) => {
        const out = []; let line = "";
        for (const x of words) { const test = line ? line + " " + x : x; if (line && widthOf(test, z, weight) > w) { out.push(line); line = x; } else line = test; }
        if (line) out.push(line);
        return out;
      };
      for (let z = px; z >= min; z -= 2) {
        if (words.some((x) => widthOf(x, z, weight) > maxW)) continue;
        const L = greedy(maxW, z);
        if (L.length > maxLines) continue;
        let lo = maxW * 0.4, hi = maxW;
        for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (greedy(mid, z).length <= L.length && !words.some((x) => widthOf(x, z, weight) > mid)) hi = mid; else lo = mid; }
        const B = greedy(hi, z);
        return { lines: B.length <= L.length ? B : L, px: z };
      }
      // a very long word: every word kept, on as many lines as it takes, at the smallest size
      let z = min;
      while (z > 22 && words.some((x) => widthOf(x, z, weight) > maxW)) z -= 2;
      return { lines: greedy(maxW, z), px: z };
    }
    function text(o) {
      const r = Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.6, shBlur: 0.42, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
      // small plain text needs a tight, darker halo to stay readable on bright footage
      if (r.shadow && !r.boxOn && r.size < U(50)) { r.shOpacity = Math.max(r.shOpacity, 0.88); r.shBlur = Math.min(r.shBlur, 0.3); }
      return r;
    }
    // seconds a viewer needs to read a line (about 3.5 words a second, at least 2 s)
    const readS = (s) => clamp(0.9 + String(s).split(" ").filter(Boolean).length * 0.28, 2, 4.2);

    // the card behind a typed question (the comment-reply look): white, rounded, a soft shadow and a small tail
    function drawCard(w, h, tail) {
      const cv = document.createElement("canvas"); cv.width = Math.round(w + 12); cv.height = Math.round(h + (tail ? 30 : 12));
      const g = cv.getContext("2d");
      const rr = (x, y, ww, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, ww, hh, r); else g.rect(x, y, ww, hh); g.fill(); };
      g.fillStyle = "rgba(0,0,0,0.16)"; rr(4, 6, w, h, 24);
      g.fillStyle = "rgba(255,255,255,0.98)"; rr(0, 0, w, h, 24);
      if (tail) { g.beginPath(); g.moveTo(30, h - 2); g.lineTo(68, h - 2); g.lineTo(34, h + 24); g.closePath(); g.fill(); }
      return cv;
    }

    /* the loudest moment of a stretch of a clip's sound (the drop landing, the snap), when it stands out from the
       rest (3 times the typical level); null when nothing does (a pour, a slow pull) or the sound can't be read */
    function peakIn(pk, pps, a, b) {
      if (!pk || !pk.length || !(b > a)) return null;
      const i0 = Math.max(0, Math.floor(a * pps)), i1 = Math.min(pk.length, Math.ceil(b * pps));
      if (i1 - i0 < pps * 0.5) return null;
      const v = Array.prototype.slice.call(pk, i0, i1);
      const sorted = v.slice().sort((x, y) => x - y), med = sorted[Math.floor(sorted.length * 0.5)];
      let bi = 0; for (let i = 1; i < v.length; i++) if (v[i] > v[bi]) bi = i;
      if (!(v[bi] > 0.2) || v[bi] < Math.max(0.05, med) * 3) return null;
      return (i0 + bi) / pps;
    }
    async function peaksOf(ed, id) {
      if (!ed || typeof ed.peaks !== "function") return null;
      try { return await Promise.race([ed.peaks(id), new Promise((ok) => setTimeout(() => ok(null), 8000))]); } catch (e) { return null; }
    }

    /* The looks. Each copies one real test video (ref), or is made plain.
       h / r:   seconds of the hold (the question's shot) and of the result held at the end
       tMax:    the test's longest stretch on screen; a longer one is sped up (up to maxSp) before its loudest moment,
                or through its middle (wait: the last second back at real speed)
       q / a:   where the question and the answer go (see qText / aText)
       stack:   two tests at once, one over the other (needs two test clips); replay: the loud moment again, slower
       tIn:     a transition into the result; music: a song under it (the test's own sound is kept when none) */
    const FORMATS = [
      { id: "drop", name: "Question, test, answer", ref: "https://www.tiktok.com/@genoaskin/video/7015202615877258501",
        h: 3.4, r: 2.2, tMax: 4, maxSp: 3, wait: false, q: "mid", a: "low", stack: false, replay: false, tIn: "", music: "" },
      { id: "reply-card", name: "Reply card", ref: "https://www.tiktok.com/@genoaskin/video/6989610718370761989",
        h: 2.6, r: 2.8, tMax: 5, maxSp: 3, wait: false, q: "card", a: "card-low", stack: false, replay: false, tIn: "", music: "calm acoustic" },
      { id: "line-swap", name: "Line swaps answer", ref: "https://www.tiktok.com/@aym.studio/video/7481655193365417238",
        h: 2.2, r: 2.6, tMax: 6, maxSp: 3, wait: false, q: "small-top", a: "small-top", stack: false, replay: false, tIn: "", music: "" },
      { id: "stacked", name: "Two tests stacked", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
        h: 2.4, r: 2.2, tMax: 4, maxSp: 3, wait: false, q: "low", a: "low-small", stack: true, replay: false, tIn: "", music: "calm acoustic" },
      { id: "loop", name: "Fast loop", ref: "https://www.tiktok.com/@cleanwithpinkstuff/video/7673130717458582806",
        h: 1.4, r: 1.6, tMax: 4.2, maxSp: 4, wait: false, q: "pink", a: "pink", stack: false, replay: false, tIn: "", music: "upbeat pop" },
      { id: "wait", name: "Wait and see", ref: "https://www.tiktok.com/@homewithleanne/video/7620199199098801429",
        h: 2.2, r: 2.4, tMax: 8, maxSp: 6, wait: true, q: "block", a: "block", stack: false, replay: false, tIn: "", music: "calm acoustic" },
      { id: "tag", name: "Answer tag", ref: "https://www.tiktok.com/@genoaskin/video/7056515544094100741",
        h: 1.6, r: 2.4, tMax: 3.4, maxSp: 3, wait: false, q: "upper", a: "tag", stack: false, replay: false, tIn: "", music: "upbeat pop" },
      { id: "comment", name: "Comment card", ref: "https://www.tiktok.com/@genoaskin/video/6989610718370761989",
        h: 3.0, r: 2.4, tMax: 5, maxSp: 3, wait: false, q: "big-card", a: "big-card", stack: false, replay: false, tIn: "", music: "" },
      { id: "dark-box", name: "Dark box", ref: "https://www.tiktok.com/@theaestheticsideofhomes/video/7148086552101408042",
        h: 2.4, r: 2.4, tMax: 6, maxSp: 4, wait: false, q: "dark", a: "dark", stack: false, replay: false, tIn: "fade", music: "upbeat instrumental" },
      { id: "replay", name: "Instant replay", ref: "made",
        h: 2.6, r: 2.0, tMax: 4, maxSp: 3, wait: false, q: "bold-mid", a: "low", stack: false, replay: true, tIn: "", music: "" },
      { id: "big-answer", name: "Big answer", ref: "made",
        h: 2.4, r: 2.4, tMax: 4.5, maxSp: 3, wait: false, q: "top", a: "big", stack: false, replay: false, tIn: "", music: "" }
    ];

    T.add({
      id: "review-put-to-test", name: "Put it to the test", lane: "review", look: "talk",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "A buyer's question on screen, one real test, and the answer it shows: \"Does it break if I drop it?\" Honest and short.",
      steps: ["Film yourself holding it, the test (drop it, pour on it, pull it), then a close look after", "Type the question, and the one-word answer the test shows", "Ethlenos keeps the test at real speed and puts your answer on the result. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in order: holding it, the test, how it looks after (one clip filmed start to finish works too)", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 1 },
        { id: "video", say: "A video of the test itself", check: (m) => m.some((x) => x.type === "video") },
        { id: "honest", say: "The answer you type must be what the test shows. If it breaks, say so: honest ones get watched most", tip: true },
        { id: "max", say: "Up to 6 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "The question, then the answer", what: "lines", placeholder: "Does it break if I drop it?\nNo", min: 1, max: 2, maxLen: MAX_Q, open: true,
        note: "Line 1: the question a customer asked (\"Does it break if I drop it?\"). Line 2, optional: the short answer the test shows (\"No\", \"Yes\", \"Not a scratch\"). Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/v08.mp4?v=w3",
      poster: "next/at/v08.jpg?v=w3",
      _peakIn: peakIn,
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        const pps = (ed && +ed.peaksPerSec) || 50;
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        let dropped = 0;
        // more than 6: the first five and the last (the result is always the last clip)
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS - 1).concat(media[media.length - 1]); }
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)).filter((x) => x.trim()) : [];
        // the question is the line with the "?" when only the second one has it
        if (typed.length >= 2 && /\?\s*$/.test(typed[1]) && !/\?\s*$/.test(typed[0])) typed.splice(0, 2, typed[1], typed[0]);
        // only the creator's typed words go on screen (checked with the shared said-or-typed rule when the app has it)
        const said = (s) => (T.keepSaid ? T.keepSaid(s, [], typed) : s);
        const Q = said(tidy(typed[0], MAX_Q)), ANS = said(tidy(typed[1], MAX_A));
        if (!Q) throw new Error(MSG_Q);
        const n = media.length;
        const isImg = (m) => m.type === "image";
        const D = (m) => (isImg(m) ? Infinity : +m.duration);
        const edge = (m) => Math.min(0.1, D(m) * 0.05);

        // ── 1) the roles: the hold, the test(s), the result ──
        // each is { m, a, b } (the footage it may use); photos are { m } and are shown for a set time
        let hold = null, tests = [], res = null;
        const hNeed = Math.max(F.h, readS(Q));
        if (n === 1) {
          const m = media[0], d = D(m);
          const hb = Math.min(hNeed, d * 0.3), rb = Math.min(F.r, d * 0.22);
          hold = { m: m, a: edge(m), b: Math.max(edge(m) + 0.2, hb) };
          res = { m: m, a: d - edge(m) - rb, b: d - edge(m) };
          tests = [{ m: m, a: hold.b, b: res.a }];
        } else if (n === 2) {
          const m = media[1], d = D(m);
          hold = { m: media[0], a: edge(media[0]), b: D(media[0]) - edge(media[0]) };
          if (isImg(m)) { tests = []; res = { m: m }; }
          else {
            const rb = Math.min(F.r, d * 0.3);
            res = { m: m, a: d - edge(m) - rb, b: d - edge(m) };
            tests = [{ m: m, a: edge(m), b: res.a }];
          }
        } else {
          hold = { m: media[0], a: edge(media[0]), b: D(media[0]) - edge(media[0]) };
          tests = media.slice(1, n - 1).map((m) => ({ m: m, a: edge(m), b: D(m) - edge(m) }));
          const m = media[n - 1];
          res = { m: m, a: isImg(m) ? 0 : Math.max(edge(m), D(m) - edge(m) - F.r), b: D(m) - edge(m) };
        }
        // a test clip that is a photo is not a test: it shows as a still between; tests with no footage go
        tests = tests.filter((x) => isImg(x.m) || x.b - x.a >= 0.2);

        // ── 2) each test's piece(s): real speed, or sped before its loud moment (or through its wait) to fit ──
        const pieces = [];   // { m, in, out, speed, len, role }
        let tLeft = F.tMax * Math.max(1, Math.min(2, tests.length)) * (tests.length > 1 ? 0.75 : 1);
        const loud = [];      // timeline moments to replay: { m, at }
        for (let k = 0; k < tests.length; k++) {
          const x = tests[k];
          const share = tLeft / Math.max(1, tests.length - k);
          if (isImg(x.m)) { const L = Math.min(1.4, share); pieces.push({ m: x.m, len: L, speed: 1, role: "test" }); tLeft -= L; continue; }
          const L0 = x.b - x.a;
          if (L0 <= share + 0.05) { pieces.push({ m: x.m, in: x.a, out: x.b, speed: 1, len: L0, role: "test" }); tLeft -= L0; continue; }
          const pk = await peaksOf(ed, x.m.id);
          const hit = F.wait ? null : peakIn(pk, pps, x.a + 0.3, x.b);
          if (hit != null) {
            // the moment and a beat around it at real speed; the run-up before it sped up; anything after it cut short
            const k0 = Math.max(x.a, hit - 1.0), k1 = Math.min(x.b, hit + clamp(share - 1.4, 1.2, 2.0));
            const keep = k1 - k0, pre = k0 - x.a, room = Math.max(0.4, share - keep);
            if (pre > 0.15) {
              const sp = clamp(pre / room, 1, F.maxSp), use = Math.min(pre, room * sp);
              pieces.push({ m: x.m, in: k0 - use, out: k0, speed: +sp.toFixed(3), len: use / sp, role: "test" });
            }
            pieces.push({ m: x.m, in: k0, out: k1, speed: 1, len: keep, role: "test", hit: hit });
            loud.push({ m: x.m, at: hit });
            tLeft -= Math.min(share, keep + Math.min(pre, room));
          } else {
            // the wait: sped through, the last second back at real speed (the reveal lands at real speed)
            const tail = Math.min(1.0, L0 * 0.3), body = L0 - tail, room = Math.max(0.4, share - tail);
            const sp = clamp(body / room, 1, F.maxSp), use = Math.min(body, room * sp);
            pieces.push({ m: x.m, in: x.b - tail - use, out: x.b - tail, speed: +sp.toFixed(3), len: use / sp, role: "test" });
            pieces.push({ m: x.m, in: x.b - tail, out: x.b, speed: 1, len: tail, role: "test" });
            tLeft -= tail + use / sp;
          }
        }

        // ── 3) the hold and the result pieces ──
        let holdP = null, resP = null;
        if (hold) {
          if (isImg(hold.m)) holdP = { m: hold.m, len: hNeed, speed: 1, role: "hold" };
          else { const L = Math.min(hNeed, hold.b - hold.a); if (L >= 0.2) holdP = { m: hold.m, in: hold.a, out: hold.a + L, speed: 1, len: L, role: "hold" }; }
        }
        if (res) {
          const rNeed = Math.max(F.r, ANS ? 1.4 : 0);
          if (isImg(res.m)) resP = { m: res.m, len: rNeed, speed: 1, role: "result" };
          else {
            // at least 1.2 s; when the result shares its clip with the test it may reach back into what the test left
            // out after its moment, never into what was already shown
            const last = pieces.length ? pieces[pieces.length - 1] : null;
            const floor = last && last.m === res.m ? last.out : hold && hold.m === res.m ? (holdP ? holdP.out : hold.b) : edge(res.m);
            const st = Math.max(floor, res.b - Math.max(rNeed, 1.2));
            if (res.b - st >= 0.3) resP = { m: res.m, in: st, out: res.b, speed: 1, len: res.b - st, role: "result" };
          }
        }

        // ── 4) the order on the timeline ──
        let seq = [holdP].concat(pieces);
        // the replay: the loud moment again, at half speed, right before the result
        let replayP = null;
        if (F.replay) {
          const L = loud[loud.length - 1];
          const lastT = pieces.filter((p) => !isImg(p.m)).slice(-1)[0];
          if (L) replayP = { m: L.m, in: Math.max(0, L.at - 0.45), out: Math.min(D(L.m), L.at + 0.55), speed: 0.5, role: "replay" };
          else if (lastT) replayP = { m: lastT.m, in: Math.max(lastT.in, lastT.out - 0.9), out: lastT.out, speed: 0.5, role: "replay" };
          if (replayP) { replayP.len = (replayP.out - replayP.in) / replayP.speed; if (replayP.len < 0.6) replayP = null; else seq.push(replayP); }
        }
        // two tests at once: the first two test clips' real-speed parts, one over the other, replace them
        let stackP = null;
        if (F.stack) {
          const byClip = [];
          pieces.forEach((p) => { if (!isImg(p.m) && byClip.every((q) => q.m !== p.m)) byClip.push(p); });
          if (byClip.length >= 2) {
            const a = tests.find((x) => x.m === byClip[0].m), b = tests.find((x) => x.m === byClip[1].m);
            const Z = Math.min(F.tMax + 1, a.b - a.a, b.b - b.a);
            if (Z >= 1.2) {
              stackP = { m: a.m, in: a.b - Z, out: a.b, speed: 1, len: Z, role: "stack", other: b.m, otherIn: b.b - Z };
              seq = [holdP, stackP].concat(pieces.filter((p) => p.m !== a.m && p.m !== b.m));
            }
          }
        }
        seq.push(resP);
        seq = seq.filter(Boolean);
        let len = seq.reduce((s, p) => s + p.len, 0);
        // too long (many tests): the sped parts give way first, then each test is cut from its start
        if (len > MAX_LEN) {
          const over = len - MAX_LEN, flex = pieces.filter((p) => seq.indexOf(p) >= 0 && !isImg(p.m));
          const fl = flex.reduce((s, p) => s + p.len, 0);
          if (fl > 0.5) {
            const k = Math.max(0.25, (fl - over) / fl);
            flex.forEach((p) => {
              if (p.hit != null) return;   // the moment itself stays whole
              const want = p.len * k, foot = p.out - p.in, sp = Math.min(F.maxSp, Math.max(p.speed, foot / want));
              const f2 = Math.min(foot, want * sp); p.in = p.out - f2; p.speed = +sp.toFixed(3); p.len = f2 / sp;
            });
          }
          len = seq.reduce((s, p) => s + p.len, 0);
        }
        if (len < 2 || !seq.some((p) => p.role === "test" || p.role === "stack" || p.role === "result")) throw new Error(MSG_SHORT);

        // re-audit 2026-12-22: a clip read again later (the replay) never stops a read just short of its end first (the
        // fast export aborts then, app-hunt B15): such a read runs to the end
        seq.forEach((p, i) => {
          if (isImg(p.m) || !seq.slice(i + 1).some((q) => q.m === p.m && q.in < p.out - 0.05)) return;
          const gap = D(p.m) - p.out;
          if (gap > 0.001 && gap < 0.6) { p.len += gap / (p.speed || 1); p.out = D(p.m); }
        });
        // ── 5) clips ──
        const clips = [];
        let t = 0;
        seq.forEach((p) => {
          p.s = t;
          let c;
          if (isImg(p.m)) c = { mediaId: p.m.id, dur: +p.len.toFixed(3) };
          else {
            const fast = p.speed > 1.01, slow = p.speed < 0.99;
            c = { mediaId: p.m.id, in: +p.in.toFixed(3), out: +p.out.toFixed(3), speed: p.speed, muted: fast || slow, volume: fast || slow ? 0 : 1 };
          }
          if (p === resP && F.tIn && clips.length) { c.tIn = F.tIn; c.tDur = 0.4; }
          if (p === resP && !isImg(p.m) && p.len > 1.6 && (F.a === "small-top" || F.a === "big")) c.kf = { zoom: [[0, 1, "linear"], [+p.len.toFixed(3), 1.06, "linear"]] };
          clips.push(c);
          t += p.len; p.e = t;
        });
        len = t;
        const broll = [];
        if (stackP) {
          broll.push({ mediaId: stackP.m.id, start: stackP.s, dur: stackP.len, in: stackP.in, x: 0.5, y: 0.25, scale: 1, cell: { w: 1, h: 0.5 }, shape: "square", name: "test one" });
          broll.push({ mediaId: stackP.other.id, start: stackP.s, dur: stackP.len, in: stackP.otherIn, x: 0.5, y: 0.75, scale: 1, cell: { w: 1, h: 0.5 }, shape: "square", name: "test two" });
        }

        // ── 6) the question and the answer ──
        const texts = [], overlays = [];
        const resS = resP ? resP.s : len;
        // the question: from frame 1 through the hold (long enough to read), gone before the answer
        const qEnd = (minS) => Math.min(len, Math.max(minS, holdP ? holdP.e : 0, readS(Q)));
        const aStart = resP ? Math.max(0, Math.min(resS + Math.min(0.25, resP.len * 0.2), len - 1.2)) : Math.max(0, len - 1.4);
        const out = (d) => (d < len - 0.05 ? { animOut: "fade", animOutLen: 0.2 } : {});
        const q = F.q;
        let qUntil = 0;
        const pushQ = (o, dur) => { const d = Math.min(len, dur); qUntil = d; texts.push(text(Object.assign(o, { start: 0, dur: d }, out(d)))); };
        if (q === "mid" || q === "bold-mid") {
          const bold = q === "bold-mid", W = wrapN(Q, bold ? 62 : 58, 820, 40, bold ? 700 : 600, 3);
          pushQ({ text: W.lines.join("\n"), size: U(W.px), weight: bold ? 700 : 600, lineH: 1.16, y: (bold ? 640 : 690) / FH, shOpacity: 0.72 }, Math.min(qEnd(2.4), aStart));
        } else if (q === "card" || q === "big-card") {
          const big = q === "big-card";
          const W = wrapN(Q, big ? 54 : 42, big ? 780 : 620, big ? 36 : 30, 700, 4);
          const lh = Math.round(W.px * 1.2), padX = big ? 44 : 34, padY = big ? 34 : 28;
          const bw = Math.max.apply(null, W.lines.map((l) => widthOf(l, W.px, 700)));
          const cw = Math.round(bw + 2 * padX), ch = Math.round(lh * W.lines.length + 2 * padY);
          const cx = big ? (FW - cw) / 2 : 64, cy = big ? 640 - ch / 2 : 220;
          // the reply card stays all through (the real one does); the big comment card leaves before the answer
          const dur = big ? Math.min(qEnd(2.6), aStart) : len;
          const cv = drawCard(cw, ch, !big);
          overlays.push({ canvas: cv, start: 0, dur: dur, x: (cx + cv.width / 2) / FW, y: (cy + cv.height / 2) / FH, scale: cv.width / FW, name: "question card" });
          qUntil = dur;
          texts.push(text(Object.assign({ text: W.lines.join("\n"), start: 0, dur: dur, size: U(W.px), weight: 700, color: INK, shadow: false, lineH: 1.2, align: big ? "center" : "left",
            x: (big ? FW / 2 : cx + padX + bw / 2) / FW, y: (cy + ch / 2) / FH }, out(dur))));
        } else if (q === "small-top") {
          const W = wrapN(Q, 44, 700, 32, 500, 3);
          pushQ({ text: W.lines.join("\n"), size: U(W.px), weight: 500, lineH: 1.18, y: (230 + (W.lines.length - 1) * W.px * 0.59) / FH, shOpacity: 0.72 }, ANS ? aStart : len);
        } else if (q === "low") {
          const W = wrapN(Q, 46, 760, 32, 500, 3);
          pushQ({ text: W.lines.join("\n"), size: U(W.px), weight: 500, lineH: 1.18, y: (1330 - (W.lines.length - 1) * W.px * 0.59) / FH, shOpacity: 0.72 }, ANS ? aStart : len);
        } else if (q === "pink") {
          const W = wrapN(Q, 48, 680, 34, 800, 3, true);
          pushQ({ text: W.lines.join("\n"), size: U(W.px), weight: 800, upper: true, lineH: 1.1, color: "#ff3d9a", strokeColor: "#ffffff", strokeW: 0.14, shadow: false,
            y: (400 + (W.lines.length - 1) * W.px * 0.55) / FH }, Math.min(Math.max(2.2, readS(Q)), aStart));
        } else if (q === "block") {
          const W = wrapN(Q, 50, 800, 34, 600, 4);
          pushQ({ text: W.lines.join("\n"), size: U(W.px), weight: 600, lineH: 1.16, y: (1340 - (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.72 }, ANS ? aStart : len);
        } else if (q === "upper") {
          const W = wrapN(Q, 48, 640, 32, 500, 4);
          pushQ({ text: W.lines.join("\n"), size: U(W.px), weight: 500, lineH: 1.16, y: (280 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.72 }, Math.min(Math.max(qEnd(2.4), stackP ? stackP.e : 0), resS));
        } else if (q === "dark") {
          const W = wrapN(Q, 48, 760, 34, 500, 3);
          pushQ({ text: W.lines.join("\n"), size: U(W.px), weight: 500, lineH: 1.15, shadow: false, boxOn: true, boxColor: "#1c1c1e", boxOpacity: 0.78, boxRadius: 0.3,
            y: (370 + (W.lines.length - 1) * W.px * 0.58) / FH }, Math.min(qEnd(2.6), aStart));
        } else {
          // top: small and plain at the top through the hold and the test
          const W = wrapN(Q, 48, 780, 34, 600, 3);
          pushQ({ text: W.lines.join("\n"), size: U(W.px), weight: 600, lineH: 1.16, y: (300 + (W.lines.length - 1) * W.px * 0.58) / FH, shOpacity: 0.72 }, Math.min(len, Math.max(qEnd(2.4), resS)));
        }
        // a question that has to stay longer than its hold (a short hold, a long line) runs on over the test: fine,
        // but never under the answer in the same place
        if (ANS) {
          const a = F.a, s0 = Math.max(aStart, ["small-top", "block", "big-card", "dark", "pink"].indexOf(a) >= 0 ? qUntil : 0);
          const d = len - s0;
          const fadeIn = { animIn: "fade", animInLen: 0.2 };
          if (d >= 0.4) {
            if (a === "low" || a === "low-small") {
              const W = wrapN(ANS, a === "low" ? 58 : 50, 760, 36, 600, 2);
              texts.push(text(Object.assign({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, y: (a === "low" ? 1270 : 1330) / FH, shOpacity: 0.72 }, fadeIn)));
            } else if (a === "card-low") {
              const W = wrapN(ANS, 58, 760, 38, 600, 2);
              texts.push(text(Object.assign({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, y: 1320 / FH, shOpacity: 0.72 }, fadeIn)));
            } else if (a === "small-top") {
              const W = wrapN(ANS, 48, 700, 32, 500, 2);
              texts.push(text(Object.assign({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 500, lineH: 1.18, y: 230 / FH, shOpacity: 0.72 }, fadeIn)));
            } else if (a === "pink") {
              const W = wrapN(ANS, 52, 600, 34, 800, 2, true);
              texts.push(text(Object.assign({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 800, upper: true, lineH: 1.1, color: "#ff3d9a", strokeColor: "#ffffff", strokeW: 0.14, shadow: false, y: 400 / FH }, fadeIn)));
            } else if (a === "block") {
              const W = wrapN(ANS, 54, 800, 36, 600, 2);
              texts.push(text(Object.assign({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, y: 1340 / FH, shOpacity: 0.72 }, fadeIn)));
            } else if (a === "tag") {
              // small, left, like a before / after tag
              const W = wrapN(ANS, 52, 600, 36, 600, 2), w = Math.max.apply(null, W.lines.map((l) => widthOf(l, W.px, 600)));
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 600, lineH: 1.15, align: "left", x: (126 + w / 2) / FW, y: 1060 / FH, shOpacity: 0.9, shBlur: 0.5 }));
            } else if (a === "big-card") {
              const W = wrapN(ANS, 60, 700, 40, 700, 2);
              texts.push(text(Object.assign({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 700, lineH: 1.15, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.97, boxRadius: 0.35,
                y: 640 / FH, animIn: "pop", animInLen: 0.25 })));
            } else if (a === "dark") {
              const W = wrapN(ANS, 54, 760, 36, 500, 2);
              texts.push(text(Object.assign({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 500, lineH: 1.15, shadow: false, boxOn: true, boxColor: "#1c1c1e", boxOpacity: 0.78, boxRadius: 0.3, y: 370 / FH }, fadeIn)));
            } else {
              // big: the one word, large and calm, in the middle of the result
              const W = wrapN(ANS, 84, 820, 48, 700, 2);
              texts.push(text({ text: W.lines.join("\n"), start: s0, dur: d, size: U(W.px), weight: 700, lineH: 1.08, y: (900 + (W.lines.length - 1) * W.px * 0.54) / FH, shOpacity: 0.72, animIn: "pop", animInLen: 0.25 }));
            }
          }
        }
        // a line on screen for under 0.4 s can't be read: left out
        for (let i = texts.length - 1; i >= 0; i--) if (texts[i].dur < 0.4) texts.splice(i, 1);

        const nTest = pieces.filter((p) => seq.indexOf(p) >= 0).length + (stackP ? 1 : 0);
        const fastest = seq.reduce((s, p) => Math.max(s, p.speed || 1), 1);
        const notes = [];
        if (!ANS) notes.push("no answer typed, so the result speaks for itself");
        if (F.stack && !stackP) notes.push("one test clip, so the tests are not stacked");
        if (F.replay && !replayP) notes.push("the test is too short to replay");
        if (dropped) notes.push(dropped + " clip" + (dropped === 1 ? "" : "s") + " left out (6 at most)");
        if (n === 1) notes.push("one clip, so its start is the hold and its end the result");
        if (!resP) notes.push("no result shot after the test");
        return {
          clips: clips,
          texts: texts,
          overlays: overlays,
          broll: broll.length ? broll : undefined,
          sfx: [],
          // the test's own sound matters (the crack, the splash): a song only in the looks that had one, kept low
          music: F.music ? { query: F.music, gain: 0.3 } : undefined,
          summary: "Put it to the test (" + F.name + "): " + n + " clip" + (n === 1 ? "" : "s") + ", the test " + (nTest ? "in " + nTest + " part" + (nTest === 1 ? "" : "s") : "") +
            (fastest > 1.05 ? " (sped up to " + fastest.toFixed(1) + "x " + (loud.length ? "before its loudest moment" : "through the wait, the end at real speed") + ")" : " at real speed") + (stackP ? ", two tests stacked" : "") + (replayP ? ", the moment replayed slower" : "") +
            ", " + len.toFixed(1) + " s; your question \"" + Q + "\"" + (ANS ? " and answer \"" + ANS + "\"" : "") + (notes.length ? "; " + notes.join("; ") : "")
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
