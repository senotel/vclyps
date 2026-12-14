/* ═══════════════════════════════════════════════════════════
   next/at/p02.js: Hours in seconds (auto template progress-hours)
   Made from progress research C1 + B6 (built as one) and C's N1 (clock-stamped process) in ethlenos-dev
   (NO UPLOAD/autotemplate/examples/progress/P02-hours-in-seconds). Real videos: a 4 hour interior clean "in 1:03"
   (21.1M), "6 hours in 60 seconds" (5.3M), "7 hours in 90 seconds" (1.1M), a chest tattoo timelapse (7.6M), a
   sourdough bake with clock times (2.4M).

   Long silent footage of one job (one long clip, a phone timelapse, or several clips in the order filmed), squeezed
   to a short edit:
     - the first moments of the job at real speed (the worst state), with ONE static typed line for 3 seconds
     - the rest of the job sped up (cut into evenly spaced bits, the loudest = busiest bit of each, when it is very long)
     - the finished result held at real speed for the last 2.5 seconds
   On screen, only: the creator's own typed lines, and the real length of the edit ("in 1:00"), which is always true
   because it is measured from the clips this template lays out. The hours come ONLY from the creator's typed line:
   with no time typed, no time is claimed. Nobody in the real videos uses a running clock or a progress bar, so
   neither does this. No AI, no speech, free. Everything is plain editor clips and texts, so all of it can be changed.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", SERIF = "Cormorant Garamond";
    const WHITE = "#ffffff", INK = "#141418";
    const PAD = 72;
    const OPEN = 2.5, HOLD = 2.5, RF = 2.5, PHOTO = 0.8, HOOK = 3.0;
    const MAXS = 8;            // the fastest a clip plays (the editor's slider goes to 10; phones play 8x smoothly)
    const MIN_SRC = 8;         // seconds of video in all, at least
    const MAX_LINES = 3, MAX_LEN = 64;

    const NO_VIDEO = "This template speeds up video of a job. Add the video you filmed while you worked (one long clip, a timelapse, or a few clips in order), then try again.";
    const TOO_SHORT = "Your video is a little short to speed up. Add at least 10 seconds of the job, or a few clips in the order you filmed them, then try again.";

    let ctx = null;
    function widthOf(text, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 600) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(text)).width;
    }
    // one line if it fits, else the best split into two; the size shrinks (to min) until it fits
    function wrap2(text, px, maxW, min, weight, font) {
      const wd = (t) => widthOf(t, px, weight, font), words = String(text).split(" ");
      for (; px >= min; px -= 2) {
        if (wd(text) <= maxW) return { lines: [text], px: px };
        let best = null;
        for (let k = 1; k < words.length; k++) {
          const a = words.slice(0, k).join(" "), b = words.slice(k).join(" "), m = Math.max(wd(a), wd(b));
          if (m <= maxW && (!best || m < best.m)) best = { m: m, lines: [a, b] };
        }
        if (best) return { lines: best.lines, px: px };
      }
      return { lines: [text], px: min };
    }
    // lines that each fit (each wrapped to at most two), one size for all
    function fitLines(lines, px, maxW, min, weight, font) {
      for (; px >= min; px -= 2) {
        const out = [];
        let ok = true;
        lines.forEach((l) => { const w = wrap2(l, px, maxW, px, weight, font); if (w.px < px || w.lines.some((x) => widthOf(x, px, weight, font) > maxW)) ok = false; out.push.apply(out, w.lines); });
        if (ok) return { lines: out, px: px };
      }
      const out = [];
      lines.forEach((l) => out.push.apply(out, wrap2(l, min, maxW, min, weight, font).lines));
      return { lines: out, px: min };
    }
    function text(o) {
      return Object.assign({ color: WHITE, font: FONT, weight: 600, strokeColor: "#000000", strokeW: 0, shadow: true, shOpacity: 0.55, shBlur: 0.35,
        x: 0.5, y: 0.5, animIn: null, animOut: "fade", animOutLen: 0.3 }, o);
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").replace(/^[\s,;:-]+|[\s,;:-]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }

    /* the creator's lines: the job, how long it really took, and an optional line for the finished result (a price,
       "booking for March"). A short line that is a length of time ("4 hours", "about 9 hours") is the time, wherever it
       is; the others are the job, then the end line, in the order typed. */
    const DUR = /(\b\d+([.,]\d+)?|\b(an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half an?))\s*-?\s*(h|hr|hrs|hour|hours|min|mins|minute|minutes|day|days|week|weeks|month|months|year|years)\b/i;
    // a line that is only a length of time: "4 hours", "about 9 hours", "took me 5 hours" (not "18 hours of building")
    const FILL = /\b(about|around|over|almost|nearly|roughly|just|only|took|takes|taken|me|us|it|total|in total|of work|hrs?|approx)\b|[~+.,!:]/gi;
    const isTime = (s) => DUR.test(s) && !/[$€£¥]/.test(s) && !s.replace(DUR, " ").replace(FILL, " ").trim();
    function readLines(o) {
      const raw = (o && Array.isArray(o.labels) ? o.labels : []).map((x) => tidy(x, MAX_LEN)).filter(Boolean).slice(0, MAX_LINES);
      let hi = raw.findIndex((s, i) => i > 0 && isTime(s));
      if (hi < 0 && raw.length > 1 && isTime(raw[0])) hi = 0;
      const H = hi >= 0 ? raw[hi] : "";
      const rest = raw.filter((s, i) => i !== hi);
      const J = rest[0] || "", E = rest[1] || "";
      return { J: J, H: H, E: E, timed: !!H || DUR.test(J), raw: raw };
    }
    // the real length of the edit, as the real videos write it: "1:03", or "45 seconds" / "90 seconds"
    function lenWords(sec, style) {
      const s = Math.round(sec);
      if (style === "secs" ? s <= 120 : s < 60) return s + " seconds";
      return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    }
    const clockOf = (sec) => { const s = Math.floor(sec); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

    /* Clip times (the brief's rule): only when every clip has one, they are all different and in the order added, the
       clips don't overlap (a camera file is saved when the recording stops, so a clip starts its length earlier), and
       the whole span is believable for one job (10 minutes to 14 days). Anything else: no times at all. */
    function trustedTimes(media) {
      if (media.length < 2 || media.some((x) => !(x.time > 0))) return null;
      const st = media.map((x) => x.time - (x.type === "video" ? x.duration * 1000 : 0));
      for (let i = 1; i < media.length; i++) {
        if (st[i] < media[i - 1].time - 5000) return null;      // overlaps the one before, or out of order
        if (st[i] - st[i - 1] < 60000) return null;            // too close to tell apart
      }
      const span = media[media.length - 1].time - st[0];
      if (span < 10 * 60000 || span > 14 * 86400000 || media[media.length - 1].time > Date.now() + 60000) return null;
      return st;
    }
    function stampOf(ms, first) {
      const d = new Date(ms), d0 = new Date(first);
      const day = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d0.getFullYear(), d0.getMonth(), d0.getDate())) / 86400000);
      let h = d.getHours();
      const ap = h < 12 ? "am" : "pm";
      h = h % 12 || 12;
      return { day: day, t: h + ":" + String(d.getMinutes()).padStart(2, "0") + " " + ap };
    }

    // the busiest stretch of `len` seconds inside [a, b] (loudest on average; work makes noise), or the middle of it
    function busiest(pk, pps, a, b, len) {
      const room = b - a - len;
      if (room <= 0.05) return a;
      if (!pk || !pk.length) return a + room / 2;
      let best = a + room / 2, bestV = -1;
      const steps = Math.min(24, Math.max(2, Math.round(room / 0.5)));
      for (let k = 0; k <= steps; k++) {
        const s = a + (room * k) / steps, i0 = Math.floor(s * pps), i1 = Math.min(pk.length, Math.ceil((s + len) * pps));
        let sum = 0; for (let i = i0; i < i1; i++) sum += pk[i];
        const v = i1 > i0 ? sum / (i1 - i0) : 0;
        if (v > bestV + 1e-4) { bestV = v; best = s; }
      }
      return best;
    }
    async function peaksOf(ed, id) {
      if (!ed || typeof ed.peaks !== "function") return null;
      try { return await Promise.race([ed.peaks(id), new Promise((ok) => setTimeout(() => ok(null), 6000))]); } catch (e) { return null; }
    }

    /* The timeline: [result first], the opening at real speed, the job sped up, the result held at real speed.
       The middle is given exactly what is left of the target, so the edit's length is a whole number of seconds and
       "in 1:00" is exact. Footage shorter than the target plays at real speed (the edit is just shorter). */
    async function plan(media, F, ed) {
      const n = media.length, first = media[0], last = media[n - 1];
      const pieces = [];
      const openLen = first.type === "video" ? Math.min(OPEN, first.duration * 0.3) : OPEN;
      const holdLen = last.type === "video" ? Math.min(HOLD, last.duration * 0.3) : HOLD;
      if (F.open === "result") {
        pieces.push(last.type === "video" ? { mi: n - 1, in: last.duration - Math.min(RF, holdLen), out: last.duration, speed: 1, kind: "rf" } : { mi: n - 1, dur: RF, kind: "rf" });
      }
      pieces.push(first.type === "video" ? { mi: 0, in: 0, out: openLen, speed: 1, kind: "open" } : { mi: 0, dur: OPEN, kind: "open" });
      // the middle: what is left of each clip (the first after its opening, the last before its held end)
      const mid = [];
      media.forEach((x, i) => {
        if (n > 1 && (i === 0 || i === n - 1) && x.type !== "video") return;   // a photo first or last is the opening or the end
        if (x.type === "image") { mid.push({ mi: i, photo: true }); return; }
        const a = i === 0 ? openLen : 0, b = i === n - 1 ? x.duration - holdLen : x.duration;
        if (b - a > 0.3) mid.push({ mi: i, a: a, b: b });
      });
      const photos = mid.filter((x) => x.photo).length;
      const fixed = pieces.reduce((t, p) => t + (p.dur != null ? p.dur : p.out - p.in), 0) + holdLen + photos * PHOTO;
      const S = mid.reduce((t, x) => t + (x.photo ? 0 : x.b - x.a), 0);
      let M = Math.max(2, F.target - fixed);
      const s = S / M;
      const midPieces = [];
      if (s <= 1) {
        // shorter than the target: real speed, trimmed so the length is a whole second
        let total = fixed + S;
        let cut = total - Math.floor(total);
        mid.forEach((x) => { if (!x.photo) midPieces.push({ mi: x.mi, in: x.a, out: x.b, speed: 1, kind: "mid" }); else midPieces.push({ mi: x.mi, dur: PHOTO, kind: "mid" }); });
        for (let k = midPieces.length - 1; k >= 0 && cut > 0.001; k--) {
          const p = midPieces[k]; if (p.dur != null) continue;
          const take = Math.min(cut, p.out - p.in - 0.3); if (take > 0) { p.out -= take; cut -= take; }
        }
      } else if (s <= MAXS) {
        mid.forEach((x) => midPieces.push(x.photo ? { mi: x.mi, dur: PHOTO, kind: "mid" } : { mi: x.mi, in: x.a, out: x.b, speed: S / M, kind: "mid" }));
      } else {
        // too long to just speed up: evenly spaced bits at the top speed, the busiest bit of each stretch
        for (const x of mid) {
          if (x.photo) { midPieces.push({ mi: x.mi, dur: PHOTO, kind: "mid" }); continue; }
          const Si = x.b - x.a, mi = (M * Si) / S;
          const K = Math.max(1, Math.round(mi / F.seg)), out1 = mi / K, src1 = out1 * MAXS, w = Si / K;
          const pk = await peaksOf(ed, media[x.mi].id), pps = (ed && ed.peaksPerSec) || 50;
          for (let k = 0; k < K; k++) {
            const a = busiest(pk, pps, x.a + k * w, x.a + (k + 1) * w, src1);
            midPieces.push({ mi: x.mi, in: a, out: a + src1, speed: MAXS, kind: "mid" });
          }
        }
      }
      pieces.push.apply(pieces, midPieces);
      pieces.push(last.type === "video" ? { mi: n - 1, in: last.duration - holdLen, out: last.duration, speed: 1, kind: "hold" } : { mi: n - 1, dur: HOLD, kind: "hold" });
      // where each piece sits on the timeline
      let t = 0;
      pieces.forEach((p) => { p.t0 = t; p.len = p.dur != null ? p.dur : (p.out - p.in) / p.speed; t += p.len; });
      return { pieces: pieces, total: t, speed: s, holdAt: t - pieces[pieces.length - 1].len };
    }

    /* 0.128.0 formats: twelve looks of the same job, each copied from one real video. Places are pixels on the
       1080 x 1920 frame.
       target  the edit's length in seconds (shorter footage stays at real speed)
       seg     seconds each sped-up bit lasts when the footage must be cut (short = a montage, long = a calm timelapse)
       open    "start" (the worst state first) or "result" (the finished result for 2 s, then from the start)
       line    how the typed line looks: plain (white, soft shadow), box (black on a white box), tag (white on a black
               tag, tilted), serif, note (small, top-left, as typed), guess (a question first, the time on the result)
       say     "stated" = the job, then "<time> in <length>" / "typed" = only the lines as typed, no length
       y, px   where and how big; all = the line stays up until the result
       words   "clock" (1:03) or "secs" (90 seconds)
       skip    a tiny "Skip to 1:27 for the final result" under it when the edit is over a minute
       stamps  each clip's own time, from the files, small at the top-left (only when the times can be trusted) */
    const FORMATS = [
      { id: "line", name: "One line", ref: "https://www.tiktok.com/@elite_kleanz_detailing/video/7423845965309693216",
        target: 60, seg: 1.5, open: "start", line: "plain", say: "stated", y: 1220, px: 50, words: "clock" },
      { id: "long-calm", name: "Long and calm", ref: "https://www.tiktok.com/@thegardenbutler/video/7346891993068342560",
        target: 90, seg: 4, open: "start", line: "plain", say: "stated", y: 900, px: 66, weight: 700, words: "secs", skip: true },
      { id: "thirty", name: "30 seconds", ref: "https://www.tiktok.com/@thegardenbutler/video/7351138541616794912",
        target: 30, seg: 1.2, open: "start", line: "plain", say: "stated", y: 620, px: 58, weight: 700, words: "secs" },
      { id: "white-box", name: "White box", ref: "https://www.tiktok.com/@scoobstattoo/video/7332584282700959008",
        target: 45, seg: 2, open: "start", line: "box", say: "typed", y: 330, px: 46, hook: 3.5 },
      { id: "tag", name: "Tag all through", ref: "https://www.tiktok.com/@tj.bricky/video/7223446543733607726",
        target: 60, seg: 1.5, open: "start", line: "tag", say: "stated", y: 1060, px: 52, all: true, words: "secs" },
      { id: "serif", name: "Serif, no cuts", ref: "https://www.tiktok.com/@balou_tattoo.ink/video/7172902025527627014",
        target: 45, seg: 8, open: "start", line: "serif", say: "typed", y: 720, px: 72 },
      { id: "guess", name: "Guess how long", ref: "https://www.tiktok.com/@monetmcmichael/video/7507758578317413663",
        target: 45, seg: 1.5, open: "start", line: "guess", say: "stated", y: 360, px: 48 },
      { id: "result-first", name: "Result first", ref: "https://www.tiktok.com/@mrmurals/video/7468392281750424865",
        target: 40, seg: 1.5, open: "result", line: "plain", say: "stated", y: 1180, px: 50, words: "clock" },
      { id: "clock", name: "Clock stamps", ref: "https://www.tiktok.com/@shebakesourdough/video/7236393269393952027",
        target: 50, seg: 2.5, open: "start", line: "small-top", say: "typed", y: 250, px: 40, stamps: true },
      { id: "note", name: "Top-left note", ref: "https://www.tiktok.com/@autocleanacademy/video/7218451412978502913",
        target: 33, seg: 1.2, open: "start", line: "note", say: "typed", y: 250, px: 40, hook: 3.8 },
      { id: "twenty", name: "20 seconds", ref: "https://www.tiktok.com/@julimyluv/video/7509355160313892127",
        target: 20, seg: 1.0, open: "start", line: "plain", say: "stated", y: 700, px: 50, words: "secs" },
      { id: "short-loop", name: "Short loop", ref: "https://www.tiktok.com/@topknotartisanbakery/video/7366609289122811182",
        target: 15, seg: 3, open: "start", line: "plain", say: "stated", y: 400, px: 44, weight: 500, all: true, words: "secs" }
    ];

    T.add({
      id: "progress-hours", name: "Hours in seconds", lane: "change", look: "rank",
      about: "Hours of work squeezed into a short video. Your line shows for the first seconds, the job speeds by, and the finished result holds at real speed. The time on screen is only the one you type, and the length is the video's real length.",
      steps: ["Add the video of one job: one long clip, a phone timelapse, or a few clips in the order you filmed them", "Type the job and how long it really took (or leave the time out)", "Ethlenos speeds it up and holds the finished result. You can change any of it after"],
      needs: [
        { id: "video", say: "Video of one job: one long clip, a timelapse, or a few clips in the order you filmed them", check: (m) => m.some((x) => x.type === "video") },
        { id: "len", say: "At least 10 seconds of the job in all", check: (m) => m.filter((x) => x.type === "video").reduce((t, x) => t + (x.duration || 0), 0) >= 10,
          wait: (m) => m.some((x) => x.type === "video" && !x.duration) },
        { id: "end", say: "End on the finished result (a last clip or a photo of it), so it can be held at the end", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your line", what: "line", open: true, placeholder: "4 hour interior deep clean\n$180, book in bio", min: 0, max: MAX_LINES, maxLen: MAX_LEN,
        note: "Line 1: the job, with how long it really took (\"4 hour interior deep clean\", or the time on its own line: \"4 hours\"). Line 2, optional: what shows on the finished result, like your price. Leave the time out and no time is shown." },
      input: "media",
      speech: false,
      ai: false,
      tokens: 0,
      formats: FORMATS,
      preview: "next/at/p02.mp4",
      poster: "next/at/p02.jpg",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        let F = Object.assign({}, FORMATS[0], opt.format || {});
        const media = ((ed && ed.media) || []).filter((x) => x && (x.type === "video" || x.type === "image"));
        const vids = media.filter((x) => x.type === "video" && x.duration > 0.5);
        if (!vids.length) throw new Error(NO_VIDEO);
        if (vids.reduce((t, x) => t + x.duration, 0) < MIN_SRC) throw new Error(TOO_SHORT);
        const L = readLines(opt);
        const notes = [];
        // a look that needs something it doesn't have falls back to the first look's
        let stamps = null;
        if (F.stamps) { stamps = trustedTimes(media); if (!stamps) { F = Object.assign({}, FORMATS[0]); notes.push("clip times not trusted, first look used"); } }
        if (F.line === "guess" && !L.timed) { F = Object.assign({}, FORMATS[0]); notes.push("no time typed, first look used"); }

        const P = await plan(media, F, ed);
        const len = P.total, lw = lenWords(len, F.words);
        const texts = [];
        const maxW = FW - 2 * PAD;
        const firstEnd = F.open === "result" ? P.pieces[0].len : 0;   // the result-first shot, before the job starts

        // the hook lines
        let lines = [];
        if (F.line === "note") lines = L.raw.slice();   // the note is the creator's lines together, as typed (a two-line quote)
        else if (F.say === "typed") lines = [L.J, L.H].filter(Boolean);
        else if (L.H) lines = [L.J, L.H + " in " + lw].filter(Boolean);
        // only a time typed ("6 hours"): the length goes on its own line under it, as the real ones set it
        else if (L.J) lines = DUR.test(L.J) ? (isTime(L.J) ? [L.J, "in " + lw] : [L.J + " in " + lw]) : [L.J];
        // result first: the line sits on the finished result only, and goes as the job starts
        const hookDur = Math.max(1, F.all ? P.holdAt : firstEnd ? firstEnd : Math.min(P.holdAt, F.hook || HOOK));
        if (F.line === "guess") {
          // the open loop: a question over the worst state, the creator's own time on the finished result
          const q = (L.J && L.H ? L.J + "\n" : "") + "Guess how long this took";
          const w = fitLines(q.split("\n"), F.px, maxW, 34, 600);
          texts.push(text({ text: w.lines.join("\n"), lineH: 1.15, start: 0, dur: HOOK, size: U(w.px), y: F.y / FH }));
          const ans = L.H || L.J;
          const a = fitLines([ans], 84, maxW, 44, 800);
          texts.push(text({ text: a.lines.join("\n"), lineH: 1.1, start: P.holdAt, dur: len - P.holdAt, size: U(a.px), weight: 800, y: 900 / FH, animIn: "rise", animInLen: 0.3, animOut: null }));
          const sub = "in " + lw;
          texts.push(text({ text: sub, start: P.holdAt + 0.25, dur: len - P.holdAt - 0.25, size: U(44), weight: 500, y: (900 + a.lines.length * a.px * 0.6 + 50) / FH, animIn: "fade", animInLen: 0.3, animOut: null }));
        } else if (lines.length) {
          const wt = F.weight || (F.line === "serif" ? 500 : F.line === "tag" ? 800 : 600), font = F.line === "serif" ? SERIF : FONT;
          const fl = fitLines(lines, F.px, F.line === "note" ? maxW - 60 : maxW - (F.line === "box" || F.line === "tag" ? 80 : 0), 30, wt, font);
          const base = { text: fl.lines.join("\n"), lineH: 1.18, start: 0, dur: hookDur, size: U(fl.px), weight: wt, font: font, y: F.y / FH };
          if (F.line === "box") Object.assign(base, { color: INK, shadow: false, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.3 });
          else if (F.line === "tag") Object.assign(base, { shadow: false, boxOn: true, boxColor: "#000000", boxOpacity: 0.92, boxRadius: 0.15, rotate: -4 });
          else if (F.line === "note") {
            const w = Math.max.apply(null, fl.lines.map((l) => widthOf(l, fl.px, wt)));
            Object.assign(base, { align: "left", x: (PAD + w / 2) / FW, weight: 500, shOpacity: 0.7 });
          } else if (F.line === "small-top") Object.assign(base, { weight: 600, text: base.text.toUpperCase(), size: U(Math.min(fl.px, 40)) });
          texts.push(text(base));
          // a tiny "skip to" note, true by construction: the held result starts there
          if (F.skip && len > 60) {
            const sk = "Skip to " + clockOf(P.holdAt) + " for the final result";
            texts.push(text({ text: sk, start: 0.8, dur: Math.max(0.5, hookDur - 0.8), size: U(32), weight: 500, y: (F.y + fl.lines.length * fl.px * 0.62 + 70) / FH }));
          }
        }
        // the creator's end line (a price, "booking for March") on the finished result
        if (L.E && F.line !== "note") {
          const e = fitLines([L.E], 50, maxW, 32, 700);
          texts.push(text({ text: e.lines.join("\n"), lineH: 1.15, start: P.holdAt, dur: len - P.holdAt, size: U(e.px), weight: 700, y: (F.line === "guess" ? 1240 : 1180) / FH, animIn: "rise", animInLen: 0.3, animOut: null }));
        }
        // clock stamps: each clip's own start time, top-left, while that clip is on screen (not on the held result)
        if (stamps) {
          const multiDay = stampOf(stamps[stamps.length - 1], stamps[0]).day > 0;
          let run = null;
          const flush = () => {
            if (!run) return;
            const sp = stampOf(stamps[run.mi], stamps[0]);
            const label = (multiDay ? "Day " + (sp.day + 1) + ", " : "") + sp.t;
            const w = widthOf(label, 42, 600);
            texts.push(text({ text: label, start: run.t0, dur: run.t1 - run.t0, size: U(42), weight: 600, x: (PAD + w / 2) / FW, y: 480 / FH, align: "left", animIn: "fade", animInLen: 0.15, animOut: null }));
            run = null;
          };
          P.pieces.forEach((p) => {
            if (p.kind === "hold" || p.kind === "rf") { flush(); return; }
            if (run && run.mi === p.mi) run.t1 = p.t0 + p.len; else { flush(); run = { mi: p.mi, t0: p.t0, t1: p.t0 + p.len }; }
          });
          flush();
        }

        // the clips: real speed keeps its own sound; sped-up parts are muted (sped-up work noise sounds broken)
        const clips = P.pieces.map((p) => {
          const m = media[p.mi];
          if (p.dur != null) return { mediaId: m.id, dur: p.dur };
          return { mediaId: m.id, in: p.in, out: p.out, speed: p.speed, muted: p.speed > 1.01, volume: p.speed > 1.01 ? 0 : 1 };
        });
        const kinds = P.pieces.filter((p) => p.kind === "mid").length;
        return {
          clips: clips,
          texts: texts,
          overlays: [],
          sfx: [],
          /* 0.131.0 a music bed from the free library (the real ones all have one), only if the creator chose none. No
             beat: true: moving the cuts onto a beat would change the length that "in 1:00" states. */
          music: { query: F.seg >= 4 ? "calm acoustic" : "upbeat instrumental", gain: 0.5 },
          summary: "Hours in seconds (" + F.name + "): " + Math.round(len) + " s from " + Math.round(vids.reduce((t, x) => t + x.duration, 0)) + " s of video, " +
            (P.speed > MAXS ? kinds + " bits at " + MAXS + "x" : P.speed > 1 ? "sped up " + P.speed.toFixed(1) + "x" : "real speed") +
            (L.raw.length ? "; line: \"" + L.raw.join(" / ") + "\"" : "; no line typed") + (notes.length ? "; " + notes.join("; ") : "")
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
