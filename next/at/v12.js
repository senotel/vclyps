/* ═══════════════════════════════════════════════════════════
   next/at/v12.js: Customer's visit (auto template story-customer-visit)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "12. Customer's visit (testimonial)"). Folder: examples/wave3/V12-customer-visit. Goal: convert (bookings: the
   viewer sees a real visit through the customer's eyes and hears what the customer said about it).

   The real ones (a brow studio's visit at 38K, a customer's own video reposted by the shop at 43.6K): the visit seen
   as the customer had it (arriving, the chair, the work, the result), a few small white boxes with the studio and
   the town at the start, and an ending on the customer: their own words, or the rating they gave, over the two of
   them. Calm: the footage fills the frame.
     - the clips, in the order filmed: the visit (arriving, the work, the result last). A clip of the customer talking
       about it goes FIRST: the app hears only the first video. It is placed where each look wants it
     - text: the creator's typed lines (the service, the place), shown as typed. A typed line that is the customer's
       words is shown only if it is heard in that first video, as it was heard, and only while that clip (the person
       saying it) is on screen. A rating shows only when it is heard there ("ten out of ten"): never typed in for them
     - captions on the customer's talking, in the looks that have them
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
    const findSaid = T._findSaid;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", INK = "#141418", WHITE = "#ffffff", PAD = 64;
    const MAX_CLIPS = 16, MAX_LINE = 70, MAX_VOICE = 20, MAX_LEN = 60, MAX_QUOTE = 24;
    const MSG_NONE = "Add your clips first: the visit as your customer had it (arriving, the work, the result), and a clip of them talking about it if you have one.";
    const MSG_VIDEO = "This template needs at least one video of the visit. Add your clips, then try again.";
    const MSG_FEW = "Add at least two clips of the visit (the work, then the result), or one clip of your customer talking about it, then try again.";
    const MSG_SHORT = "Your clips are too short to show the visit. Film a few seconds of each step, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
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
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); s = s.replace(/[\s,;:\-–—]+$/, ""); }
      return s.trim();
    }
    const QUOTES = /["“”«»]/;
    const unquote = (s) => String(s).replace(/["“”«»]/g, "").replace(/\s+[-–—]\s*[^\s-–—][^-–—]{0,30}$/, "").trim();
    // a typed score ("10/10", "5 stars", "ten out of ten", "★★★★★"); "Out of town bride" or "Stars & Co" are ordinary lines
    const RATING = /\d\s*\/\s*\d|\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)(?:\.5)?\s*(?:stars?\b|out of\b)|[★⭐]/i;
    const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, hundred: 100 };
    const numOf = (t) => (/^\d{1,3}$/.test(t) ? +t : NUMW[t] != null ? NUMW[t] : null);
    const FILL = new Set(["um", "uh", "umm", "uhm", "erm", "er", "hmm", "mm"]);
    const clean = (w) => String(w).trim().replace(/^["“”(\[]+|["“”)\]]+$/g, "");

    async function loudness(ed, id) {
      if (!ed || typeof ed.peaks !== "function") return null;
      try { return await Promise.race([ed.peaks(id), new Promise((r) => setTimeout(() => r(null), 8000))]); } catch (e) { return null; }
    }

    /* The looks. Each copies one real customer-visit video (ref), or is made plain. What build() reads:
       order:  "visit-voice" (the visit, the result, then the customer) | "voice-visit" (the customer first, then the
               visit) | "quote-first" (the customer saying their typed line first, the visit, then all they said) |
               "ends" (the first step, the result, the customer) | "frame" (the customer's voice over the visit, their
               face in a round frame) | "result-first" (the result, the steps fast, the customer) | "wall" (every
               clip a second, then all of them together) | "cta" (the result, the steps, the customer, the result
               held with your closing line) | "over" (the customer talking, the visit over their voice, back to them
               for their line and the end) | "quick" (the visit fast, then only the customer's line)
       per:    seconds a step gets; endHold: seconds of the result; labels: your lines "stack" (white boxes at the
               start) | "top" (the first one small at the top) | "chip" (the first one, a small chip) | "none"
       quote:  the customer's line, big, as it is said ("none" = captions only); rating: "box" | "stamp" | "none"
       cta:    your last line held over the end; music: a song's mood; cap / capY: captions on the customer */
    const FORMATS = [
      { id: "stacked-labels", name: "Stacked labels", ref: "https://www.tiktok.com/@myatrysit/video/7227486957465570603",
        order: "visit-voice", per: 2.0, endHold: 2.6, labels: "stack", quote: "big", rating: "box", music: "soft pop", cap: "classic", capY: 0.62 },
      { id: "their-own-video", name: "Their own video", ref: "https://www.tiktok.com/@thepromiseringco/video/7334780002703035680",
        order: "voice-visit", per: 2.6, endHold: 3.0, labels: "top", quote: "none", rating: "box", cap: "minimal", capY: 0.6 },
      { id: "line-first", name: "Their line first", ref: "https://www.tiktok.com/@thepromiseringco/video/7334780002703035680",
        order: "quote-first", per: 1.8, endHold: 2.4, labels: "none", quote: "big", rating: "box", cap: "minimal", capY: 0.62 },
      { id: "door-to-mirror", name: "Door to mirror", ref: "https://www.tiktok.com/@myatrysit/video/7227486957465570603",
        order: "visit-voice", per: 2.2, endHold: 3.2, labels: "none", quote: "none", rating: "none", music: "calm acoustic", cap: "" },
      { id: "first-and-last", name: "First and last", ref: "https://www.tiktok.com/@gbl3ndit/video/7679953270235827469",
        order: "ends", per: 2.2, endHold: 3.2, labels: "chip", quote: "big", rating: "box", cta: true, cap: "minimal", capY: 0.62 },
      { id: "round-frame", name: "Their face in a frame", ref: "https://www.tiktok.com/@thepromiseringco/video/7334780002703035680",
        order: "frame", per: 2.4, endHold: 2.6, labels: "stack", quote: "big", rating: "box", cap: "classic", capY: 0.5 },
      { id: "rating-stamp", name: "Result, then rating", ref: "https://www.tiktok.com/@myatrysit/video/7227486957465570603",
        order: "result-first", per: 1.2, endHold: 1.8, labels: "none", quote: "none", rating: "stamp", music: "upbeat pop", cap: "classic", capY: 0.68 },
      { id: "photo-wall", name: "All together", ref: "https://www.tiktok.com/@abbyrosecases/video/7698821514765798669",
        order: "wall", per: 1.0, endHold: 3.0, labels: "top", quote: "none", rating: "none", music: "upbeat pop", cap: "" },
      { id: "book-line", name: "Closing line", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
        order: "cta", per: 1.8, endHold: 2.8, labels: "stack", quote: "big", rating: "none", cta: true, cap: "minimal", capY: 0.62 },
      { id: "voice-over", name: "Their voice over it", ref: "made",
        order: "over", per: 3.0, endHold: 2.4, labels: "none", quote: "big", rating: "box", cap: "minimal", capY: 0.66 },
      { id: "quick-visit", name: "Quick visit", ref: "made",
        order: "quick", per: 1.0, endHold: 2.0, labels: "stack", quote: "big", rating: "box", music: "soft pop", cap: "" }
    ];
    const QUIET = { order: "visit-voice", per: 2, endHold: 2.6, labels: "none", quote: "none", rating: "none", cta: false, music: "", cap: "", capY: 0.62 };

    T.add({
      id: "story-customer-visit", name: "Customer's visit", lane: "story", look: "talk",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "A customer's visit as they had it: arriving, the work, the result. Your typed lines (the service, the place) open it, and it ends on your customer, with their own words when you add a clip of them talking.",
      steps: ["Add a clip of your customer talking about the visit first, if you have one, then the visit clips in order (the result last)", "Type the service and the place, and the words your customer said that you want shown", "Ethlenos builds the visit and checks those words against the clip. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips: the visit in the order it happened (the result last). A clip of your customer talking goes first", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 2 || m.some((x) => x.type === "video" && +x.duration >= 4) },
        { id: "video", say: "At least one video", check: (m) => m.some((x) => x.type === "video") },
        { id: "ask", say: "Film your customer only with their OK. Their words go on screen only as they said them in the first clip, and a rating only if they say it (\"ten out of ten\")", tip: true },
        { id: "max", say: "Up to 16 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your lines (all optional)", what: "lines", placeholder: "Bridal hair and makeup\nOur studio in town\n\"I feel like myself, only better\"", min: 0, max: 5, maxLen: MAX_LINE, open: true,
        note: "Short lines about the visit (the service, the place) show as you type them. A line in quotes is your customer's words: it shows only if they say it in the first clip. A rating shows only when they say it." },
      formats: FORMATS,
      preview: "next/at/v12.mp4?v=w3",
      poster: "next/at/v12.jpg?v=w3",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, QUIET, opt.format && typeof opt.format === "object" ? opt.format : FORMATS[0]);
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        if (!all.length) throw new Error(MSG_NONE);
        if (!all.some((m) => m.type === "video")) throw new Error(MSG_VIDEO);
        let media = all.filter((m) => m.type === "image" || +m.duration >= 0.6);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_SHORT);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS); }
        const isImg = (m) => m.type === "image";

        // ── the customer's clip: the first video, heard by the app, when there is talking in it ──
        const W = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s) && +w.s >= 0).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) && +w.e > +w.s ? +w.e : +w.s + 0.3 }))
          .sort((a, b) => a.s - b.s);
        const vids = media.filter((m) => m.type === "video");
        const talkM = W.length ? (vids.find((m) => Math.abs(+m.duration - (+ed.length || 0)) < 0.6) || vids[0]) : null;
        const talk = talkM ? W.filter((w) => w.s < +talkM.duration - 0.05) : [];
        const V = talk.length >= 6 && +talkM.duration >= 1.5 ? talkM : null;
        const visit = media.filter((m) => m !== V);
        if (!V && visit.length < 2 && !(visit[0] && !isImg(visit[0]) && +visit[0].duration >= 3)) throw new Error(MSG_FEW);

        // ── the typed lines: the customer's words (in quotes, or heard as typed), a rating (only ever heard), the rest yours ──
        const typed = (Array.isArray(opt.labels) ? opt.labels : []).map((x) => tidy(x, MAX_LINE)).filter(Boolean);
        const BAGW = T.saidBag ? T.saidBag(talk, null) : null;
        const heardOnly = (s) => (T.keepSaid ? T.keepSaid(s, talk, null, BAGW) : "");
        const BAG = T.saidBag ? T.saidBag(talk, typed) : null;
        const said = (s) => (T.keepSaid ? T.keepSaid(s, talk, typed, BAG) : String(s || ""));
        let quote = null, quoteTyped = "", ratingTyped = false;
        const plain = [];
        const endOf = (i, phrase) => { const want = norm(phrase); let s = ""; for (let k = i; k < Math.min(talk.length, i + 60); k++) { s = (s + " " + norm(talk[k].w)).trim(); if (s.length >= want.length) return k; } return i; };
        typed.forEach((line) => {
          const u = unquote(line);
          const nw = norm(u).split(" ").filter(Boolean).length;
          const i = V && nw >= 3 ? findSaid(talk, u, 0) : -1;
          if (QUOTES.test(line) || i >= 0) {
            if (!quoteTyped) quoteTyped = line;
            if (!quote && i >= 0) {
              const j = endOf(i, u);
              if (j - i + 1 <= MAX_QUOTE) {
                const shown = talk.slice(i, j + 1).map((w) => (FILL.has(norm(w.w)) ? "" : clean(w.w))).filter(Boolean).join(" ").replace(/[\s,;:]+$/, "");
                if (shown && heardOnly(shown)) quote = { i: i, j: j, s: talk[i].s, e: talk[j].e, text: shown.charAt(0).toUpperCase() + shown.slice(1) };
              }
            }
          } else if (RATING.test(line)) ratingTyped = true;
          else { const p = said(line); if (p) plain.push(p); }
        });
        // a rating the customer says: "ten out of ten", "10/10", "five stars"
        let rating = null;
        if (V) {
          const tk = talk.map((w) => norm(w.w));
          for (let k = 0; k < tk.length && !rating; k++) {
            // a rating said with a "not" just before it ("I wouldn't say ten out of ten") is not their rating
            if (tk.slice(Math.max(0, k - 3), k).some((x) => /^(not|never|no|wouldn ?t|isn ?t|wasn ?t|didn ?t|don ?t|can ?t|couldn ?t)$/.test(x))) continue;
            const raw = String(talk[k].w).replace(/[^\d/]/g, "");
            const m = /^(\d{1,3})\/(\d{1,3})$/.exec(raw);
            if (m && +m[1] <= +m[2] && +m[2] <= 100) { rating = { s: talk[k].s, e: talk[k].e, text: m[1] + "/" + m[2] }; break; }
            const n = numOf(tk[k]);
            if (n == null || n < 1) continue;
            if (tk[k + 1] === "out" && tk[k + 2] === "of" && numOf(tk[k + 3] || "") != null) {
              const d = numOf(tk[k + 3]);
              if (n <= d && (d === 5 || d === 10 || d === 100)) rating = { s: talk[k].s, e: talk[k + 3].e, text: n + "/" + d };
            } else if ((tk[k + 1] === "stars" || tk[k + 1] === "star") && n <= 5) rating = { s: talk[k].s, e: talk[k + 1].e, text: n + (n === 1 ? " star" : " stars") };
          }
          if (rating && !heardOnly(rating.text)) rating = null;
        }

        // ── the customer's talking: from the first word to the last (20 s at most, keeping their line and rating) ──
        let vp = null;
        if (V) {
          const D = +V.duration;
          let k0 = 0; while (k0 < talk.length - 3 && FILL.has(norm(talk[k0].w))) k0++;
          let a = Math.max(0, talk[k0].s - 0.25, k0 > 0 ? talk[k0 - 1].e + 0.02 : 0), b = Math.min(D, talk[talk.length - 1].e + 0.45);
          if (b - a > MAX_VOICE) {
            const keepS = Math.min(quote ? quote.s : Infinity, rating ? rating.s : Infinity), keepE = Math.max(quote ? quote.e : 0, rating ? rating.e : 0);
            if (isFinite(keepS) && keepE - keepS < MAX_VOICE - 1) {
              // start at a sentence start before what must stay, up to 6 s earlier
              let st = keepS;
              for (let k = 0; k < talk.length; k++) { if (talk[k].s > keepS) break; if (talk[k].s >= keepS - 6 && (k === 0 || /[.!?]$/.test(talk[k - 1].w.trim()))) { st = talk[k].s; break; } }
              a = Math.max(a, st - 0.2);
            }
            let lim = a + MAX_VOICE, cut = -1;
            for (let k = 0; k < talk.length; k++) { if (talk[k].s < a) continue; if (talk[k].e > lim) break; if (/[.!?]$/.test(talk[k].w.trim())) cut = k; }
            b = cut >= 0 && talk[cut].e > a + 3 ? Math.min(D, talk[cut].e + 0.45) : Math.min(D, lim);
            b = Math.max(b, Math.min(D, keepE + 0.45));
          }
          vp = { m: V, role: "voice", in: a, out: b };
          if (quote && (quote.s < a - 0.05 || quote.e > b + 0.05)) quote = null;
          if (rating && (rating.s < a - 0.05 || rating.e > b + 0.05)) rating = null;
        }

        // ── the visit: a stretch of each step, the result's last seconds held ──
        const VL = visit.length;
        let per = F.per;
        const vLen = vp ? vp.out - vp.in : 0;
        if (VL > 1 && vLen + (VL - 1) * per + F.endHold > MAX_LEN) per = Math.max(0.7, (MAX_LEN - vLen - F.endHold) / (VL - 1));
        const step = (m, want, where) => {
          if (isImg(m)) return { m: m, role: "visit", dur: want, img: true };
          const D = +m.duration;
          if (D <= want + 0.2) return { m: m, role: "visit", in: Math.min(0.05, D * 0.05), out: D };
          const a = where === "end" ? D - want - 0.05 : where === "start" ? Math.min(0.1, D - want) : clamp(D * 0.5 - want / 2, 0, D - want);
          return { m: m, role: "visit", in: Math.max(0, a), out: Math.max(0, a) + want };
        };
        const steps = visit.slice(0, Math.max(0, VL - 1)).map((m) => step(m, per, ""));
        const result = VL ? Object.assign(step(visit[VL - 1], F.endHold, "end"), { role: "result" }) : null;
        const resultHead = () => {   // the result for a moment at the start (its first seconds, never the held end)
          if (!result) return null;
          const m = result.m;
          if (isImg(m)) return { m: m, role: "head", dur: 1.6, img: true };
          const D = +m.duration, a = Math.min(0.1, D * 0.05), b = Math.min(result.in - 0.05 > a + 1 ? result.in - 0.05 : D, a + 1.6);
          return b - a >= 0.6 ? { m: m, role: "head", in: a, out: b } : null;
        };
        const qPiece = quote ? { m: V, role: "quote", in: Math.max(vp.in, quote.s - 0.2), out: Math.min(vp.out, quote.e + 0.5) } : null;

        let order = F.order;
        // the visit goes over their voice only when they talk long enough to carry it (8 s); else it comes first
        const shortVoice = !!vp && (order === "frame" || order === "over") && vLen < 8;
        if (!vp || shortVoice) { if (order === "frame" || order === "over") order = "visit-voice"; }
        let seq = [];
        if (order === "visit-voice") seq = steps.concat([result, vp]);
        else if (order === "voice-visit") seq = [vp].concat(steps, [result]);
        else if (order === "quote-first") seq = (qPiece ? [qPiece] : []).concat(steps, [result, vp]);
        else if (order === "ends") seq = [steps[0] || null, result, vp];
        else if (order === "result-first") { seq = [resultHead()].concat(steps.map((p) => Object.assign(p, { fast: true })), [vp || result]); }
        else if (order === "wall") seq = steps.concat([result]);
        else if (order === "cta") seq = [resultHead()].concat(steps, [vp, result]);
        else if (order === "quick") seq = steps.concat([result, qPiece]);
        else seq = [vp];   // frame, over: the customer's talking is the timeline, the visit goes over it
        seq = seq.filter((p, i, s) => p && s.indexOf(p) === i);
        if (!seq.length) throw new Error(MSG_SHORT);

        if (order === "wall") seq.forEach((p) => { if (p.role === "visit" && !p.img) { const D = +p.m.duration; if (D - p.out < 0.55 && D - p.out > 0.01) p.out = D; } });
        // ── the timeline ──
        const lenOf = (p) => (p.img ? p.dur : (p.out - p.in) / (p.fast ? 1.5 : 1));
        const clips = [];
        let t = 0;
        const muteVisit = !!F.music || !!vp;
        seq.forEach((p) => {
          p.s = t;
          const d = lenOf(p);
          let c;
          if (p.img) c = { mediaId: p.m.id, dur: +d.toFixed(3), kf: { zoom: [[0, 1, "linear"], [+d.toFixed(3), 1.05, "linear"]] } };
          else {
            const mute = p.m === V ? false : muteVisit || !!p.fast;
            c = { mediaId: p.m.id, in: +p.in.toFixed(3), out: +p.out.toFixed(3), speed: p.fast ? 1.5 : 1, muted: mute, volume: mute ? 0 : p.m === V ? 1 : 0.6 };
            if (p.role === "result" && d > 1.4) c.kf = { zoom: [[0, 1, "linear"], [+d.toFixed(3), 1.07, "linear"]] };
          }
          clips.push(c);
          t += d; p.e = t;
        });
        let len = t;
        if (len < 2) throw new Error(MSG_SHORT);

        // ── the visit over the customer's voice (frame / over): their face first, at their line and at the end ──
        const broll = [];
        let covered = 0;
        if ((order === "frame" || order === "over") && vp && VL) {
          const vs = vp.s, toEdit = (s) => vs + (s - vp.in);
          const holes = [];
          if (quote && F.quote !== "none") holes.push([toEdit(quote.s) - 0.3, toEdit(quote.e) + 0.6]);
          if (rating && F.rating !== "none") holes.push([toEdit(rating.s) - 0.3, toEdit(rating.e) + 0.8]);
          const c0 = Math.min(1.6, len * 0.25), c1 = len - Math.min(2.0, len * 0.2);
          let spans = [[c0, c1]];
          holes.forEach((h) => { const out = []; spans.forEach((s) => { if (h[1] <= s[0] || h[0] >= s[1]) { out.push(s); return; } if (h[0] > s[0]) out.push([s[0], h[0]]); if (h[1] < s[1]) out.push([h[1], s[1]]); }); spans = out; });
          spans = spans.filter((s) => s[1] - s[0] >= 1);
          const pool = steps.concat(result ? [result] : []);
          let k = 0;
          spans.forEach((sp) => {
            let at = sp[0];
            while (at < sp[1] - 0.5 && k < 60) {
              const p = pool[k % pool.length], m = p.m;
              const left = sp[1] - at;
              let d = Math.min(F.per, left);
              if (left - d < 0.8) d = left;
              if (!isImg(m)) d = Math.min(d, +m.duration - 0.05);
              if (d < 0.5) { k++; if (k > pool.length * 3) break; continue; }
              const inn = isImg(m) ? null : clamp(p.in != null ? p.in : 0, 0, Math.max(0, +m.duration - d - 0.02));
              broll.push(Object.assign({ mediaId: m.id, start: +at.toFixed(3), dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "visit " + (k + 1) }, inn != null ? { in: +inn.toFixed(3) } : {}));
              covered++; at += d; k++;
            }
            // their face in a round frame over the visit (the same moment of their clip, so it is them talking)
            if (order === "frame" && sp[1] - sp[0] >= 1) broll.push({ mediaId: V.id, start: +sp[0].toFixed(3), dur: +(sp[1] - sp[0]).toFixed(3), in: +(vp.in + sp[0] - vs).toFixed(3),
              x: 0.27, y: 0.74, scale: 0.34, cell: { w: 0.34, h: 0.34 * FW / FH }, shape: "round", name: "your customer" });
          });
        }

        // ── the photo wall: every step together at the end ──
        if (order === "wall" && VL >= 2) {
          // the steps together over the result (it shows through in the last cell, never a second copy of it); a step never stops in its last half
          // second before it is used again here (a replay after such a stop breaks the app's fast export, B15)
          const g = visit.slice(0, Math.min(VL - 1, 8)), n = g.length + 1, cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), st0 = result.s;
          g.forEach((m, i) => {
            const c = i % cols, r = Math.floor(i / cols), st = st0 + Math.min(i * 0.2, Math.max(0, len - st0 - 1));
            const p = seq.find((q) => q.m === m);
            const b = { mediaId: m.id, start: +st.toFixed(3), dur: +(len - st).toFixed(3), x: (c + 0.5) / cols, y: (r + 0.5) / rows, scale: 1 / cols, cell: { w: 1 / cols, h: 1 / rows }, shape: "square", name: "step " + (i + 1) };
            if (!isImg(m)) b.in = +(p && !p.img ? p.in : 0).toFixed(3);
            broll.push(b);
          });
        }

        // ── the words ──
        const texts = [], skip = [];
        const fadeOut = (e) => (e < len - 0.05 ? { animOut: "fade", animOutLen: 0.2 } : {});
        const put = (o2, s, e) => { if (e - s < 0.5) return false; texts.push(text(Object.assign({}, o2, { start: +s.toFixed(3), dur: +(e - s).toFixed(3) }, fadeOut(e)))); return true; };
        // where a moment of the customer's talking is on the timeline (in the piece that plays it; a replayed line counts first)
        const vPieces = seq.filter((p) => p.m === V && !p.img);
        const atV = (s, prefer) => { const ps = prefer ? vPieces.filter((p) => p.role === prefer).concat(vPieces) : vPieces; for (const p of ps) if (s >= p.in - 0.02 && s <= p.out + 0.02) return p.s + clamp(s - p.in, 0, p.out - p.in) / (p.fast ? 1.5 : 1); return null; };
        const ctaOn = F.cta && plain.length >= 1 && (F.order === "cta" ? true : plain.length >= 2);
        const tops = ctaOn ? plain.slice(0, -1) : plain.slice();
        const CTA = ctaOn ? plain[plain.length - 1] : "";
        const shown = [];
        let labelsE = 0;
        const first = seq[0];
        // where their line starts on screen (the labels make way for it)
        const qStart = quote && F.quote === "big" ? atV(quote.s, "quote") : null;
        if (tops.length && F.labels !== "none") {
          let e = Math.min(len - 0.6, Math.max(3, Math.min(first.e, 4.2)));
          if (qStart != null && qStart < e && qStart - 0.1 >= 1.5) e = qStart - 0.1;
          if (F.labels === "stack") {
            // up to three small white boxes, stacked, in the lower middle (the creator's lines, as typed)
            const L = tops.slice(0, 3), px = 50, gap = 90;
            const y0 = 1160 - (L.length - 1) * gap / 2;
            L.forEach((ln, i) => {
              const Wr = wrap(ln, px, 860, 32, 600, 1);
              if (Wr && put({ text: Wr.lines[0], size: U(Wr.px), weight: 600, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.2, y: (y0 + i * gap) / FH, animIn: "fade", animInLen: 0.25 }, 0, e)) shown.push(ln);
            });
          } else if (F.labels === "top") {
            const Wr = wrap(tops[0], 54, 880, 36, 700, 2);
            const e2 = order === "voice-visit" && vp ? Math.min(len, vp.e) : e;
            if (Wr && put({ text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, strokeW: 0.06, shadow: true, shOpacity: 0.6, shBlur: 0.35, y: (260 + (Wr.lines.length - 1) * Wr.px * 0.57) / FH }, 0, e2)) shown.push(tops[0]);
          } else if (F.labels === "chip") {
            const px = 48, w = widthOf(tops[0], px, 700) + px * 0.8;
            if (w <= FW - 2 * PAD - 80 && put({ text: tops[0], size: U(px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.94, boxRadius: 0.45, y: 300 / FH }, 0, e)) shown.push(tops[0]);
          }
          if (shown.length) {
            labelsE = e;
            // over the customer talking: no captions under the boxes (never two lines of words in one place)
            if (first.m === V && F.labels === "stack") skip.push({ s: 0, e: e + 0.02 });
          }
        }
        // the customer's line, big, only while their clip is on screen, from when they say it
        let quoteShown = "";
        if (quote && F.quote === "big") {
          const s = atV(quote.s, "quote"), e0 = atV(quote.e, "quote");
          if (s != null && e0 != null) {
            const qp = vPieces.find((p) => quote.s >= p.in - 0.02 && quote.s <= p.out + 0.02 && (p.role === "quote" || !vPieces.some((x) => x.role === "quote")));
            const st = Math.max(s - 0.05, labelsE), en = Math.min(qp ? qp.e : len, Math.max(e0 + 0.9, st + 1.8));
            const Wr = wrap("“" + quote.text + "”", 58, 860, 38, 600, 4);
            if (Wr && put({ text: Wr.lines.join("\n"), size: U(Wr.px), weight: 600, shadow: true, shOpacity: 0.85, shBlur: 0.32, strokeW: 0.05, lineH: 1.12, y: (1010 + (Wr.lines.length - 1) * Wr.px * 0.56) / FH, animIn: "fade", animInLen: 0.25 }, st, en)) {
              quoteShown = quote.text; skip.push({ s: Math.max(0, st - 0.02), e: en + 0.02 });
            }
          }
        }
        // the rating, from when it is said, while their clip is on screen
        let ratingShown = "";
        if (rating && F.rating !== "none") {
          const s = atV(rating.s);
          const rp = vPieces.find((p) => rating.s >= p.in - 0.02 && rating.s <= p.out + 0.02);
          if (s != null && rp) {
            const en = Math.min(len, rp.e);
            const ok = F.rating === "stamp"
              ? put({ text: rating.text, size: U(150), weight: 800, color: WHITE, strokeW: 0.05, shadow: true, shOpacity: 0.6, shBlur: 0.4, y: 760 / FH, animIn: "pop", animInLen: 0.3 }, s, en)
              : put({ text: rating.text, size: U(56), weight: 800, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.3, y: 430 / FH, animIn: "pop", animInLen: 0.25 }, s, en);
            if (ok) {
              ratingShown = rating.text;
              // the same words are on screen as the rating: no caption of them at that moment
              const e1 = atV(rating.e);
              skip.push({ s: Math.max(0, s - 0.02), e: (e1 != null ? e1 : s + 1) + 0.02 });
            }
          }
        }
        // your closing line, held over the end
        let ctaShown = "";
        if (CTA) {
          const s = Math.max(labelsE, len - Math.min(2.8, len * 0.4));
          const Wr = wrap(CTA, 48, 840, 34, 700, 2);
          if (Wr && put({ text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.35, y: (1470 - (Wr.lines.length - 1) * Wr.px * 0.57) / FH, animIn: "fade", animInLen: 0.25 }, s, len)) ctaShown = CTA;
        }

        const capStyle = vp && vPieces.length ? (opt.capStyle || F.cap) : "";
        const notes = [];
        if (quoteTyped && !quote) notes.push(V ? "the line in quotes isn't heard in your customer's clip, so it isn't shown" : "a line in quotes shows only when the first clip is your customer saying it");
        if (ratingTyped && !rating) notes.push("a rating shows only when your customer says it, so the typed one isn't shown");
        if (vp && !vPieces.length) notes.push("this look leaves out your customer's clip");
        if (!V && W.length) notes.push("too little talking in the first clip to use it as your customer's");
        if (shortVoice) notes.push("your customer's clip is short, so the visit plays first and they close it");
        if (dropped) notes.push(dropped + " clips left out (16 at most)");
        return {
          clips: clips,
          texts: texts,
          broll: broll.length ? broll : undefined,
          overlays: [],
          sfx: [],
          captions: capStyle ? { style: capStyle, y: F.capY, skip: skip.filter((k) => k.e > k.s) } : undefined,
          music: F.music ? { query: F.music, gain: vPieces.length ? 0.12 : 0.4 } : undefined,
          summary: "Customer's visit (" + F.name + "): " + VL + " visit clip" + (VL === 1 ? "" : "s") + (vPieces.length ? " and your customer talking" : "") + ", " + len.toFixed(1) + " s" +
            (shown.length ? "; your lines: " + shown.join(", ") : "") + (quoteShown ? "; their words \"" + quoteShown + "\"" : "") + (ratingShown ? "; their rating " + ratingShown : "") +
            (ctaShown ? "; closing line \"" + ctaShown + "\"" : "") + (covered ? "; the visit over their voice" : "") + (notes.length ? "; " + notes.join("; ") : "")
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
