/* ═══════════════════════════════════════════════════════════
   next/at/v13.js: How to book (auto template work-how-to-book)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "13. How to book (phone-screen walkthrough)"). Folder: examples/wave3/V13-how-to-book. Goal: booking (the viewer
   sees how few taps it takes to book, then the finished work, and books).

   The real one (a barbershop at 102K): the client in the chair, the phone raised to the lens, the booking steps
   (search, service, day and time) cut tight, the "confirmed" screen held, then back to the finished cut. The other
   looks copy an order-by-message video, a walk-in, a result-first bakery video and a course-booking video.
     - the clips, in the order added: the work (the service, the shop) first, then the booking (a screen recording,
       or the phone filmed held to the lens: one clip per step, or one recording for all of it), then the finished
       result. A screen recording is known by its tall shape; without one, the order decides
     - text: only the creator's typed lines: line 1 the opening line ("Book in 3 steps"), the next lines each step,
       in order. With no line 1, the first sentence they SAY in the first video is used (as said). A step's number
       shows only when the opening line says that same number of steps
     - the first video is heard (the app transcribes only that one): the looks with captions show its words
   The template never names an app or a booking site, and adds no logo: the screen speaks for itself.
   No AI is asked, so it is free. Everything is plain editor clips, overlays and texts, so all of it can be changed by
   hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp || ((v, a, b) => Math.min(b, Math.max(a, v)));
    const norm = T.norm || ((s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", INK = "#141418", WHITE = "#ffffff", PAD = 64;
    const MAX_CLIPS = 16, MAX_STEPS = 6, MAX_HOOK = 60, MAX_STEP = 60;
    const MSG_NONE = "Add your clips first: the work, then the booking on your phone, then the finished result.";
    const MSG_VIDEO = "This template needs a video of the booking: a screen recording, or your phone filmed while you book. Add it and try again.";
    const MSG_SHORT = "Your booking clip is too short to follow. Record the whole booking (a few seconds at least), then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // a line into at most `most` lines no wider than maxW, balanced, from px down to min; null when it can't fit
    function wrap(t, px, maxW, min, weight, most) {
      const ws = String(t).split(" ").filter(Boolean), M = Math.min(most || 2, ws.length);
      if (!ws.length) return null;
      const wd = (s, z) => widthOf(s, z, weight);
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
        x: 0.5, y: 0.5, lineH: 1.14, animIn: "fade", animInLen: 0.2 }, o);
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;\-–—]+|[\s,;\-–—]+$/g, "");
      if (s.length > n) {
        s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp);
        s = s.replace(/[\s,;:\-–—]+$/, "").replace(/\s+(?:a|an|the|to|of|and|or|but|so|in|on|at|for|with|is|it|that|which|we|our|your|not|no|never)$/i, "").replace(/[\s,;:\-–—]+$/, "");
      }
      return s.trim();
    }
    const readS = (s) => clamp(0.9 + String(s).split(" ").filter(Boolean).length * 0.3, 2, 4);
    const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
    const numsIn = (s) => norm(s).split(" ").map((t) => (/^\d+$/.test(t) ? +t : NUMW[t] || null)).filter((v) => v != null);
    // a step the creator numbered themselves ("1. Pick a service", "Step 2: …"): its number is already in their words
    const ownNumber = (s) => /^\s*(?:step\s*)?\d+\s*[.):\-–]/i.test(s) || /^\s*step\s+(?:\d+|one|two|three|four|five|six)\b/i.test(s);
    // a screen recording: taller than a camera's 9:16 (phones record their screen at about 9:19.5), or named so
    const isScreen = (m) => m.type === "video" && ((m.w > 0 && m.h / m.w >= 1.95) || /screen[\s_-]?rec|screenrec|screencast/i.test(m.name || ""));

    /* The looks. Each copies one real booking video (ref), or is made plain. What build() reads:
       open:    seconds of the work clip at the start; endS: seconds of the result clip at the end (0 = no ending clip)
       first:   "result": the result clip opens the video (no result at the end)
       per:     seconds each step gets on screen; spd: how much faster than filmed a step may play at most
       hold:    seconds the last step (the confirmed screen) is held, at the speed it was filmed, with a slow push-in
       hook:    the opening line: "bold" (caps, upper middle) | "top" (small, at the top) | "none"; hookFor: seconds (0 = all)
       steps:   each typed step: "chip" (white chip low-left) | "top" (small chips at the top) | "big" (large, mid) |
                "caption" (bold caps upper middle) | "none"; num: the step's number beside it (only when the opening
                line says the same number of steps)
       card:    the booking as a phone-sized picture over the work clip (the work keeps playing behind it)
       cap / capY: captions on the first video's talking; music: a song's mood when nobody talks */
    const BARBER = "https://www.tiktok.com/@barrulbarbershop/video/7466886346158673174";
    const FORMATS = [
      { id: "chair-steps", name: "Steps, then result", ref: BARBER,
        open: 2.4, endS: 2.6, per: 2.2, spd: 1.6, hold: 1.8, hook: "bold", hookFor: 2.4, steps: "chip", cap: "punch", capY: 0.3 },
      { id: "screen-speaks", name: "The screen speaks", ref: BARBER,
        open: 2.2, endS: 2.6, per: 2.4, spd: 1.8, hold: 2, hook: "top", hookFor: 2.2, steps: "none", cap: "minimal", capY: 0.74 },
      { id: "numbered", name: "Numbered steps", ref: BARBER,
        open: 2.2, endS: 2.4, per: 2.4, spd: 1.6, hold: 1.8, hook: "top", hookFor: 2.2, steps: "chip", num: true, cap: "" },
      { id: "phone-card", name: "Phone over the work", ref: BARBER,
        open: 1.8, endS: 2.4, per: 2.4, spd: 1, hold: 1.6, hook: "top", hookFor: 1.8, steps: "top", card: true, cap: "", music: "soft pop" },
      { id: "result-first", name: "Result first", ref: "https://www.tiktok.com/@brookibakehouse/video/7495556478359604496",
        first: "result", open: 0, endS: 2.6, per: 2.2, spd: 1.6, hold: 2.2, hook: "bold", hookFor: 2.6, steps: "chip", cap: "" },
      { id: "one-take", name: "One take, sped up", ref: BARBER,
        open: 1.8, endS: 2.2, per: 1.6, spd: 2.5, hold: 1.8, hook: "top", hookFor: 1.8, steps: "none", cap: "", music: "upbeat instrumental" },
      { id: "thumbs-up", name: "Held to the end", ref: BARBER,
        open: 2, endS: 3.4, per: 2.2, spd: 1.6, hold: 2.4, hook: "none", steps: "chip", cap: "punch", capY: 0.3, endZoom: true },
      { id: "order-by-message", name: "Small steps on top", ref: "https://www.tiktok.com/@kozopk.com/video/7609627975620758804",
        open: 2, endS: 2.8, per: 2.6, spd: 1.5, hold: 1.8, hook: "top", hookFor: 2, steps: "top", cap: "", music: "soft pop" },
      { id: "walk-in", name: "Big steps", ref: "https://www.tiktok.com/@timshelshop/video/7566729283675229453",
        open: 1.8, endS: 2.4, per: 2.2, spd: 1.6, hold: 1.8, hook: "bold", hookFor: 1.8, steps: "big", cap: "" },
      { id: "class-booking", name: "Show, then book", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
        open: 4, endS: 0, per: 2.4, spd: 1.6, hold: 2.4, hook: "top", hookFor: 4, steps: "caption", cap: "classic", capY: 0.72 },
      { id: "quiet-chips", name: "Quiet chips", ref: "made",
        open: 2, endS: 2.4, per: 2.4, spd: 1.6, hold: 2, hook: "top", hookFor: 2, steps: "chip", cap: "minimal", capY: 0.74 }
    ];
    // what a look leaves out when it doesn't name it (formats[0] sets keys the others must not inherit)
    const QUIET = { open: 2, endS: 2.4, first: "", per: 2.2, spd: 1.6, hold: 1.8, hook: "none", hookFor: 0, steps: "none", num: false, card: false,
      endZoom: false, cap: "", capY: 0.7, music: "" };

    T.add({
      id: "work-how-to-book", name: "How to book", lane: "work", look: "rank",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "Show how to book with you: your work first, then the booking on your phone step by step, the confirmed screen held, and the finished result at the end. Only the lines you type (or say) go on screen.",
      steps: ["Film the work, then record your screen (or film your phone) while you book, then film the finished result", "Type your opening line and each step, in order (all optional)", "Ethlenos cuts the booking into short steps between the work and the result. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in order: the work, the booking on your phone (a screen recording or your phone filmed), the finished result", check: (m) => m.some((x) => x.type === "video") },
        { id: "say", say: "Type the steps the way you'd say them (\"Pick your service\"); a number shows only if your opening line says how many steps", tip: true },
        { id: "max", say: "Up to 16 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "brand", say: "Your own booking screen only: the template adds no app names or logos", tip: true }
      ],
      labels: { say: "Your opening line, then each step (all optional)", what: "lines", placeholder: "Book in 3 steps\nPick your service\nChoose a time\nConfirm", min: 0, max: 1 + MAX_STEPS, maxLen: MAX_HOOK, open: true,
        note: "Line 1 opens the video. The next lines are your steps, in order. Only your words go on screen; a step number shows only if your opening line says how many steps." },
      formats: FORMATS,
      preview: "next/at/v13.mp4?v=w3",
      poster: "next/at/v13.jpg?v=w3",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, QUIET, opt.format && typeof opt.format === "object" ? opt.format : FORMATS[0]);
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        if (!all.length) throw new Error(MSG_NONE);
        if (!all.some((m) => m.type === "video")) throw new Error(MSG_VIDEO);
        let media = all.filter((m) => m.type === "image" || +m.duration >= 0.5);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_SHORT);   // every video under half a second
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS); }
        const isImg = (m) => m.type === "image";

        // ── roles: the work, the booking, the result ──
        const sc = media.map(isScreen);
        let open = [], book = [], end = [];
        const fi = sc.indexOf(true), li = sc.lastIndexOf(true);
        if (fi >= 0) { open = media.slice(0, fi); book = media.slice(fi, li + 1); end = media.slice(li + 1); }
        else if (media.length === 1) book = media.slice();
        else if (media.length === 2) { open = [media[0]]; book = [media[1]]; }
        else { open = [media[0]]; book = media.slice(1, -1); end = [media[media.length - 1]]; }
        // a photo can't show a booking being made: the booking is the videos among them
        if (!book.some((m) => m.type === "video")) {
          const v = media.find((m) => m.type === "video");
          open = open.filter((m) => m !== v); end = end.filter((m) => m !== v); book = [v];
        }
        const bookDur = book.reduce((s, m) => s + (isImg(m) ? 1.5 : +m.duration), 0);
        if (bookDur < 1.2) throw new Error(MSG_SHORT);
        const O = open[0] || null, E = end[end.length - 1] || null;

        // ── the typed lines: the opening line, then the steps ──
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)) : [];
        const W = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s) && +w.s >= 0).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) && +w.e > +w.s ? +w.e : +w.s + 0.3 }))
          .sort((a, b) => a.s - b.s);
        const vids = media.filter((m) => m.type === "video");
        // the first video is the one the app heard: the words belong to it
        const talkM = W.length ? (vids.find((m) => Math.abs(+m.duration - (+ed.length || 0)) < 0.6) || vids[0]) : null;
        const talk = talkM ? W.filter((w) => w.s < +talkM.duration - 0.05) : [];
        const talks = talk.length >= 3;
        // 0.153.0 the last check on every word that goes on screen (ET.keepSaid): typed or said only
        const BAG = T.saidBag ? T.saidBag(talk, typed) : null;
        const said = (s) => (T.keepSaid ? T.keepSaid(s, talk, typed, BAG) : String(s || ""));
        let HOOK = said(tidy(typed[0] || "", MAX_HOOK)), hookSaid = null;
        // with no typed line: the first sentence said in the work clip (as heard, at most 12 words)
        if (!HOOK && talks && talkM === O) {
          let k0 = 0;
          while (k0 < talk.length - 3 && /^(um+|uh+|er+|erm|hmm|so|okay|ok|well)$/.test(norm(talk[k0].w))) k0++;
          let j = k0;
          while (j < talk.length - 1 && j - k0 < 11 && !/[.!?]$/.test(talk[j].w.trim())) j++;
          if (/[.!?]$/.test(talk[j].w.trim()) || j === talk.length - 1) {
            let s = "";
            talk.slice(k0, j + 1).forEach((w) => { const x = w.w.trim(); s += s && /^-\w/.test(x) ? x : (s ? " " : "") + x; });
            s = s.replace(/[\s,;:.]+$/, ""); s = s.charAt(0).toUpperCase() + s.slice(1);
            const t2 = said(tidy(s, MAX_HOOK));
            if (t2 && norm(t2).split(" ").length >= 3 && t2 === s) { HOOK = t2; hookSaid = { s: talk[k0].s, e: talk[j].e }; }
          }
        }
        const STEPS = typed.slice(1, 1 + MAX_STEPS).map((s) => said(tidy(s, MAX_STEP)));
        while (STEPS.length && !STEPS[STEPS.length - 1]) STEPS.pop();
        const nSteps = STEPS.filter(Boolean).length;
        // a number beside each step: only when the opening line says that many steps, and they aren't numbered already
        const numOn = F.num && nSteps >= 2 && STEPS.length === nSteps && HOOK && numsIn(HOOK).indexOf(nSteps) >= 0 && !STEPS.some(ownNumber);

        // ── 1) the booking as pieces, one per step ──
        const K = Math.max(1, STEPS.length || 0);
        const parts = [];
        if (!STEPS.length && book.length === 1 && !isImg(book[0]) && +book[0].duration >= 3 * F.per) {
          // one recording and no steps typed: a few short unlabelled cuts through it (not only its confirmed screen)
          const n = clamp(Math.round(+book[0].duration / (F.per * F.spd * 2)), 2, 4);
          for (let q = 0; q < n; q++) parts.push({ m: book[0], k: -1, sub: q, of: n });
        } else if (!STEPS.length || book.length >= K) {
          // one clip per step (any clip past the last step belongs to the last step)
          book.forEach((m, i) => parts.push({ m: m, k: STEPS.length ? Math.min(i, K - 1) : -1 }));
        } else {
          // fewer clips than steps: each clip shares its length among its steps, in order (by length)
          const weights = book.map((m) => (isImg(m) ? 1.5 : +m.duration));
          const tot = weights.reduce((a, b) => a + b, 0);
          let k = 0;
          book.forEach((m, i) => {
            // a photo holds one step; a video shares its length among its steps
            const n = isImg(m) ? 1 : i === book.length - 1 ? K - k : Math.max(1, Math.min(K - k - (book.length - 1 - i), Math.round((weights[i] / tot) * K)));
            for (let q = 0; q < n; q++) parts.push({ m: m, k: k + q, sub: q, of: n });
            k += n;
          });
        }
        // each piece: a window of its stretch, ending where the stretch ends (where the tap lands), played up to F.spd faster
        const pieces = [];
        const lastP = parts.length - 1;
        parts.forEach((p, i) => {
          const m = p.m, last = i === lastP;
          if (isImg(m)) { pieces.push({ m: m, role: "step", k: p.k, dur: last ? Math.max(F.per, F.hold) : F.per, img: true, last: last }); return; }
          const D = +m.duration, a0 = p.of ? (D * p.sub) / p.of : 0, b0 = p.of ? (D * (p.sub + 1)) / p.of : D;
          const span = b0 - a0;
          if (last && F.hold > 0) {
            // the confirmed screen: the end of the booking, as filmed, held a moment
            const h = Math.min(span, Math.max(F.per, F.hold));
            pieces.push({ m: m, role: "step", k: p.k, in: Math.max(a0, b0 - h), out: b0 - 0.02, speed: 1, last: true });
            return;
          }
          const want = F.per * F.spd;
          const w = Math.min(span, want);
          const sp = clamp(w / F.per, 1, F.spd);
          if (w < 0.4) return;
          pieces.push({ m: m, role: "step", k: p.k, in: Math.max(a0, b0 - w), out: b0 - 0.02, speed: sp, last: last });
        });
        if (!pieces.length) throw new Error(MSG_SHORT);

        // ── 2) the work at the start, the result at the end ──
        const lead = [], tail = [];
        let talkSpan = null;
        if (O && F.first !== "result") {
          if (isImg(O)) lead.push({ m: O, role: "open", dur: F.open || 2, img: true });
          else {
            const D = +O.duration;
            let a = Math.min(0.1, D * 0.05), b = Math.min(D, a + (F.open || 2));
            if (O === talkM && talks) {
              // the work clip with talking: from the first word, to the end of the opening line (or a sentence), 8 s at most
              a = Math.max(0, talk[0].s - 0.2);
              const he = hookSaid ? hookSaid.e + 0.35 : a + (F.open || 2);
              b = Math.min(D, Math.max(a + (F.open || 2), Math.min(a + 8, he)));
              talkSpan = { a: a, b: b };
            }
            if (b - a >= 0.5) lead.push({ m: O, role: "open", in: a, out: b });
          }
        }
        const R = E;
        if (R && F.first === "result") {
          if (isImg(R)) lead.push({ m: R, role: "result", dur: F.endS || 2.4, img: true });
          else { const D = +R.duration, d = Math.min(D, F.endS || 2.4); const a = Math.max(0, D - d - 0.05); lead.push({ m: R, role: "result", in: a, out: a + d }); }
        } else if (R && F.endS > 0) {
          if (isImg(R)) tail.push({ m: R, role: "result", dur: F.endS, img: true });
          else { const D = +R.duration, d = Math.min(D, F.endS); const a = Math.max(0, D - d - 0.05); tail.push({ m: R, role: "result", in: a, out: a + d }); }
        }
        // the phone over the work: the work keeps playing behind the booking (only when it is long enough)
        let cardBg = null;
        if (F.card && O && !isImg(O)) {
          const used = lead.length && lead[0].m === O ? lead[0].out : 0;
          const need = pieces.reduce((s, p) => s + (p.img ? p.dur : (p.out - p.in) / (p.speed || 1)), 0);
          // from where the opening part ends, or earlier when the clip is short (behind the phone a replay doesn't show)
          if (+O.duration >= need + 0.1) cardBg = { m: O, in: Math.min(used, +O.duration - need - 0.05), need: need };
        }

        // ── 3) the timeline ──
        const clips = [], broll = [];
        const seq = lead.concat(pieces, tail);
        const lenOf = (p) => (p.img ? p.dur : (p.out - p.in) / (p.speed || 1));
        let t = 0;
        seq.forEach((p) => {
          p.s = t; const d = lenOf(p);
          if (cardBg && p.role === "step") {
            // the step as a phone-sized picture over the work (a phone screen keeps its own shape)
            const b = { mediaId: p.m.id, start: +t.toFixed(3), dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1.3, shape: "original", name: "booking step " + (p.k + 2) };
            if (!p.img) b.in = +p.in.toFixed(3);
            broll.push(b);
          } else {
            let c;
            if (p.img) c = { mediaId: p.m.id, dur: +d.toFixed(3) };
            else {
              const mute = !!F.music || p.m !== talkM;
              c = { mediaId: p.m.id, in: +p.in.toFixed(3), out: +p.out.toFixed(3), speed: +(p.speed || 1).toFixed(3), muted: mute, volume: mute ? 0 : 1 };
              // a screen recording is taller than the frame: shown whole (its top bar and buttons in view), on a soft blur of itself
              if (isScreen(p.m)) Object.assign(c, { fit: "fit", bg: "blur" });
            }
            if (p.img || (p.role === "step" && p.last) || (p.role === "result" && F.endZoom)) c.kf = { zoom: [[0, 1, "linear"], [+d.toFixed(3), p.img ? 1.05 : 1.08, "linear"]] };
            clips.push(c);
          }
          t += d; p.e = t;
        });
        // the work behind the phone pictures: one clip, as long as the booking
        if (cardBg) {
          const st = pieces[0].s, en = pieces[pieces.length - 1].e;
          const bg = { mediaId: cardBg.m.id, in: +cardBg.in.toFixed(3), out: +(cardBg.in + (en - st)).toFixed(3), speed: 1, muted: true, volume: 0 };
          clips.splice(lead.length, 0, bg);
        }
        const len = t;

        // ── 4) the words ──
        const texts = [], skip = [];
        const show = (o2, s, e) => { if (e - s < 0.5) return false; texts.push(text(Object.assign({}, o2, { start: +s.toFixed(3), dur: +(e - s).toFixed(3) }, e < len - 0.05 ? { animOut: "fade", animOutLen: 0.2 } : {}))); return true; };
        const firstStep = pieces[0].s;
        let hookShown = "", hookE = 0;
        if (HOOK && F.hook !== "none") {
          let e = F.hookFor ? Math.max(Math.min(len, F.hookFor), Math.min(len, readS(HOOK))) : len;
          if (talkSpan && hookSaid && F.hookFor) e = Math.max(e, Math.min(len, hookSaid.e - talkSpan.a + 0.4));
          // the opening line belongs to the opening clip: it never sits over the booking screen (when there is a clip before it)
          if (firstStep > 0.6 && e > firstStep) e = firstStep;
          let o2 = null;
          if (F.hook === "bold") {
            const Wr = wrap(HOOK.toUpperCase(), 66, FW - 2 * PAD - 60, 42, 800, 3);
            if (Wr) o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 800, strokeW: 0.08, shadow: true, shOpacity: 0.55, shBlur: 0.3, lineH: 1.06, y: (560 + (Wr.lines.length - 1) * Wr.px * 0.53) / FH };
          } else if (F.hook === "top") {
            const Wr = wrap(HOOK, 56, FW - 2 * PAD - 60, 38, 700, 2);
            if (Wr) o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, strokeW: 0.06, shadow: true, shOpacity: 0.6, shBlur: 0.35, y: (250 + (Wr.lines.length - 1) * Wr.px * 0.57) / FH };
          }
          if (o2 && show(o2, 0, e)) { hookShown = HOOK; hookE = e; }
          // never the same words twice: the captions step aside while the line is up and said
          if (hookShown && hookSaid && talkSpan) skip.push({ s: Math.max(0, hookSaid.s - talkSpan.a - 0.02), e: Math.min(hookE, hookSaid.e - talkSpan.a) + 0.02 });
        }
        // each step, over its pieces (from the first of them to the last)
        const stepsShown = [];
        if (F.steps !== "none" && STEPS.length) {
          for (let k = 0; k < STEPS.length; k++) {
            const nm = STEPS[k]; if (!nm) continue;
            const ps = pieces.filter((p) => p.k === k); if (!ps.length) continue;
            let s = ps[0].s + 0.1;
            const e = ps[ps.length - 1].e - (ps[ps.length - 1].e >= len - 0.05 ? 0 : 0.08);
            if ((F.hook === "top" && F.steps === "top") && s < hookE) s = hookE;
            if ((F.hook === "bold" && (F.steps === "caption" || F.steps === "big")) && s < hookE) s = hookE;
            const lab = numOn ? (k + 1) + "  " + nm : nm;
            if (placeStep(lab, s, e, k)) stepsShown.push(nm);
          }
        }
        function placeStep(nm, s, e, k) {
          if (e - s < 0.5) return false;
          let o2 = null;
          if (F.steps === "chip") {
            const px = 52, w = widthOf(nm, px, 700) + px * 0.8;
            if (w > FW - 2 * PAD - 120) {
              const Wr = wrap(nm, 52, FW - 2 * PAD - 160, 36, 700, 2);
              if (!Wr) return false;
              const w2 = Math.max.apply(null, Wr.lines.map((l) => widthOf(l, Wr.px, 700))) + Wr.px * 0.8;
              o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, boxOn: true, boxColor: INK, boxOpacity: 0.9, boxRadius: 0.35, align: "left", x: (PAD + w2 / 2) / FW, y: 1460 / FH, animIn: "fade", animInLen: 0.12 };
            } else o2 = { text: nm, size: U(px), weight: 700, boxOn: true, boxColor: INK, boxOpacity: 0.9, boxRadius: 0.45, x: (PAD + w / 2) / FW, y: 1480 / FH, animIn: "fade", animInLen: 0.12 };
          } else if (F.steps === "top") {
            const Wr = wrap(nm, 48, FW - 2 * PAD - 120, 34, 700, 2);
            if (!Wr) return false;
            const w = Math.max.apply(null, Wr.lines.map((l) => widthOf(l, Wr.px, 700))) + Wr.px * 0.8;
            o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, boxOn: true, boxColor: INK, boxOpacity: 0.85, boxRadius: 0.4, x: 0.5, y: (F.card ? 210 : 330) / FH, animIn: "fade", animInLen: 0.12 };
            if (w > FW - 2 * PAD) return false;
          } else if (F.steps === "big") {
            const Wr = wrap(nm, 80, FW - 2 * PAD - 100, 50, 700, 2);
            if (!Wr) return false;
            o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, boxOn: true, boxColor: INK, boxOpacity: 0.82, boxRadius: 0.25, lineH: 1.05, y: (1330 + (Wr.lines.length - 1) * Wr.px * 0.52) / FH, animIn: "fade", animInLen: 0.2 };
          } else if (F.steps === "caption") {
            const Wr = wrap(nm.toUpperCase(), 60, FW - 2 * PAD - 60, 40, 800, 2);
            if (!Wr) return false;
            o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 800, strokeW: 0.08, shadow: true, shOpacity: 0.55, shBlur: 0.3, lineH: 1.06, y: (560 + (Wr.lines.length - 1) * Wr.px * 0.53) / FH, animIn: "pop", animInLen: 0.15 };
          }
          if (!o2) return false;
          texts.push(text(Object.assign({}, o2, { start: +s.toFixed(3), dur: +(e - s).toFixed(3) }, e < len - 0.05 ? { animOut: "fade", animOutLen: 0.12 } : {})));
          return true;
        }

        // captions: only on the first video's talking, in the looks that have them
        const capStyle = talks ? (opt.capStyle || F.cap) : "";
        const roleOf = (m) => (open.indexOf(m) >= 0 ? "work" : end.indexOf(m) >= 0 ? "result" : "booking");
        return {
          clips: clips,
          texts: texts,
          broll: broll.length ? broll : undefined,
          overlays: [],
          sfx: [],
          captions: capStyle ? { style: capStyle, y: F.capY, skip: skip.filter((k) => k.e > k.s) } : undefined,
          music: F.music && !(talks && talkM === O) ? { query: F.music, gain: 0.35 } : undefined,
          summary: "How to book (" + F.name + "): " + (lead.length ? (lead[0].role === "result" ? "the result first, then " : "the work, then ") : "") + "the booking in " + pieces.length + " cut" + (pieces.length === 1 ? "" : "s") +
            (tail.length ? ", then the result" : "") + ", " + len.toFixed(1) + " s" +
            (hookShown ? "; opening line \"" + hookShown + "\"" + (hookSaid ? " (as you said it)" : "") : HOOK && F.hook === "none" ? "; this look shows no opening line" : "; no opening line typed or said") +
            (stepsShown.length ? "; steps: " + stepsShown.join(", ") + (numOn ? " (numbered)" : "") : nSteps && F.steps === "none" ? "; this look shows no step names" : "") +
            (cardBg ? "; the booking over your work" : F.card ? "; the booking full screen (your work clip is too short to play behind it)" : "") +
            (talks && capStyle ? "; captions on your talking" : "") + (F.music && !(talks && talkM === O) ? "; with a song" : "") +
            "; clips read as: " + media.map(roleOf).join(", ") + (dropped ? "; " + dropped + " clips left out (16 at most)" : "")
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
