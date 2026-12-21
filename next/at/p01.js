/* ═══════════════════════════════════════════════════════════
   next/at/p01.js: Snap cut (auto template progress-snap)
   Made from the progress research in ethlenos-dev (NO UPLOAD/autotemplate/examples/progress, RESEARCH-B B3 "match cut
   on a snap, clap, hand wipe or whip" and N2 "snap chain"). Folder: examples/progress/P01-snap-cut.

   The snap reveal: the "before" plays, the creator snaps (or claps, or taps the phone), and a hard cut lands on the
   finished "after", filmed from the same spot. Or a chain of them, one snap per room. The real ones run 8 to 15 s,
   loop, and are what owners keep asking "how do you do that edit?" about. The edit is the hard part; this does it.
     - the clips come in pairs, in the order added: before, after, before, after … (one pair per room, up to 6)
     - in each "before" it listens for the snap (the sharpest short loud spike in its sound, near the end) and cuts on
       it; the "after" starts on its own snap if it has one, so the hand lines up
     - no clear spike: it cuts at the end of the "before" (where the move is made in the real ones) and says so
     - each clip keeps its own sound, so the snap is heard
     - text: none unless the creator types a line ("Before", a room name, "This is okay but…"); only their words
   Nothing is transcribed and no AI is asked, so it is free.
   Everything is plain editor clips and texts (a white flash frame in one look is a picture), so all of it can be
   changed by hand.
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
    const FONT = "Inter";
    const PAD = 96;                 // keeps text clear of the side buttons in the feed
    const MAX_CLIPS = 12;           // 6 pairs
    const BUDGET = 15;              // seconds: the real ones are 8 to 15 s and loop
    const MAX_LINE = 28;
    const MSG_NONE = "Add your clips first: the before, then the after, filmed from the same spot.";
    const MSG_ONE = "This template cuts from a before to an after on your snap, so it needs two clips: film the before (snap at the end), then the after from the same spot. Add the after, then try again.";
    const MSG_PHOTOS = "This template cuts on the snap or clap you make on camera, so it needs videos with their sound. Your photos would suit a before-and-after photo template instead, or film the before and after as short clips.";

    let ctx = null;
    function widthOf(text, px, weight) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px " + FONT + ", system-ui, sans-serif";
      return ctx.measureText(String(text)).width;
    }
    function fitPx(s, px, maxW, min, weight) {
      while (px > min && widthOf(s, px, weight) > maxW) px -= 2;
      return px;
    }
    // the creator's own line, tidied only (spaces, a stray dot); never reworded
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:-]+|[\s,;:-]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }

    /* Where the snap is: the sharpest short loud spike in a stretch of a clip's sound.
       p: the clip's loudness, `pps` values a second, 0..1 (the loudest moment of the file is 1).
       A snap, clap or tap is loud for one or two values (20-40 ms), much louder than the half second before it, and
       back down a tenth of a second later; a voice, a door swinging or music is not. `prefer` "late" favours spikes near
       the end of the window (the before), "early" near its start (the after).
       Returns { t (its start, seconds), v, score } or null. */
    function findSnap(p, pps, a, b, prefer) {
      if (!p || !p.length || !(pps > 0)) return null;
      const i0 = Math.max(4, Math.floor(a * pps)), i1 = Math.min(p.length - 2, Math.ceil(b * pps));
      if (i1 <= i0) return null;
      let best = null;
      for (let i = i0; i < i1; i++) {
        const v = p[i];
        if (!(v >= 0.18)) continue;
        if (v < p[i - 1] || v < p[i + 1] || v < (p[i - 2] || 0) || v < (p[i + 2] || 0)) continue;
        // the half second before it: its typical level and its loud moments
        const pre = Array.prototype.slice.call(p, Math.max(0, i - 28), Math.max(0, i - 3)).sort((x, y) => x - y);
        if (pre.length < 4) continue;
        const bg = pre[Math.floor(pre.length * 0.5)], hi = pre[Math.floor(pre.length * 0.9)];
        // just before (no slow build) and 0.1-0.2 s after (gone again)
        const lead = Math.max(p[i - 3] || 0, p[i - 4] || 0);
        let tail = 0; for (let k = i + 5; k <= Math.min(p.length - 1, i + 9); k++) tail = Math.max(tail, p[k]);
        // 60 ms on it is already falling (a snap is one or two values wide; a spoken word stays up)
        const body = Math.max(p[i + 2] || 0, p[i + 3] || 0);
        if (v < 2.4 * bg + 0.1 || v < 1.5 * hi || tail > 0.55 * v || lead > 0.6 * v || body > 0.75 * v) continue;
        const sharp = v - Math.max(bg, tail, lead);
        const rel = (i - i0) / Math.max(1, i1 - i0);
        const score = sharp * (prefer === "early" ? 1 - 0.3 * rel : 0.7 + 0.3 * rel);
        if (!best || score > best.score) best = { i: i, t: i / pps, v: v, score: score };
      }
      return best && best.score >= 0.12 ? best : null;
    }

    /* The looks. Each is copied from one real video (ref), or made plain. Times are seconds on screen.
       before: how much of a before plays up to its snap; after: how much of an after plays; lastAfter: the last after's
               hold (the payoff, then the loop)
       line:   where the creator's typed lines go (only when they typed any):
               pill = line 1 in a small dark label top left on the first before, line 2 on the last after
               bold = line 1 bold, low in the middle, on the first before; line 2 on the last after ("This is okay
                      but…" / "This!")
               small = the same places, small and plain
               quiet = line 1 small at the top the whole video (line 2, if typed, takes its place on the last after)
               rooms = one label per pair, small, low left ("Kitchen", "Bathroom")
       lead:   seconds of the last after shown first (the result first, then from the start)
       slow:   seconds of each after played at half speed right after the cut
       flash:  a white frame on each cut; sfx: a sound on each cut; push: a slow push in on the last after
       grid:   pieces rounded to this many seconds (a steady beat for a chain) */
    const FORMATS = [
      { id: "snap", name: "Before, snap", ref: "https://www.tiktok.com/@fergiefam4/video/6912464733744401665",
        before: 3.4, after: 4.0, lastAfter: 4.0, line: "pill" },
      { id: "chain", name: "Room by room", ref: "https://www.tiktok.com/@tidycademypro/video/6967848712550780165",
        before: 1.0, after: 1.3, lastAfter: 2.4, line: "quiet" },
      { id: "wipe-hold", name: "Hold the after", ref: "https://www.tiktok.com/@ellimayyy/video/7006246651589299462",
        before: 3.0, after: 3.2, lastAfter: 4.6, line: "small", push: true },
      { id: "walk-past", name: "Slow build", ref: "https://www.tiktok.com/@ryleighljones/video/7271732722761026858",
        before: 5.2, after: 3.0, lastAfter: 4.4, line: "small" },
      { id: "whip", name: "Whip cut", ref: "https://www.tiktok.com/@torreto_barbershop/video/7323651812656008480",
        before: 2.6, after: 3.0, lastAfter: 5.6, line: "small", sfx: "whoosh" },
      { id: "setup", name: "Setup, then this", ref: "https://www.tiktok.com/@thegraverestorer/video/7549998580828785942",
        before: 3.8, after: 2.4, lastAfter: 3.2, line: "bold" },
      { id: "after-first", name: "After first", ref: "https://www.tiktok.com/@monetmcmichael/video/7507758578317413663",
        before: 2.4, after: 2.4, lastAfter: 3.6, line: "pill", lead: 1.2 },
      { id: "straight", name: "Straight to it", ref: "made",
        before: 1.0, after: 2.0, lastAfter: 6.4, line: "quiet", push: true },
      { id: "slow-after", name: "Slow-mo after", ref: "made",
        before: 3.0, after: 2.2, lastAfter: 3.0, line: "small", slow: 0.7 },
      { id: "flash", name: "Flash cut", ref: "made",
        before: 2.8, after: 2.4, lastAfter: 3.6, line: "pill", flash: true },
      { id: "labels", name: "Room labels", ref: "made",
        before: 1.3, after: 1.6, lastAfter: 2.8, line: "rooms" },
      { id: "beat", name: "Beat chain", ref: "made",
        before: 1.0, after: 1.0, lastAfter: 3.0, line: "quiet", grid: 0.5 }
    ];

    // a text in this template's look: Inter, white, a soft shadow, no outline
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0.04, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
    }
    // one typed line in a style, from `start` for `dur` seconds
    function lineText(s, style, start, dur) {
      if (style === "pill") {
        const px = fitPx(s, 64, FW - 2 * PAD - 60, 32, 600), w = widthOf(s, px, 600) + 72;
        return text({ text: s, start: start, dur: dur, size: U(px), weight: 600, x: (PAD - 30 + w / 2) / FW, y: 250 / FH,
          shadow: false, strokeW: 0, boxOn: true, boxColor: "#141418", boxOpacity: 0.82, boxRadius: 0.35 });
      }
      if (style === "bold") {
        const px = fitPx(s, 66, FW - 2 * PAD, 40, 800);
        return text({ text: s, start: start, dur: dur, size: U(px), weight: 800, y: 1380 / FH, shOpacity: 0.6, shBlur: 0.35 });
      }
      if (style === "quiet") {
        const px = fitPx(s, 40, FW - 2 * PAD, 28, 500);
        return text({ text: s, start: start, dur: dur, size: U(px), weight: 500, y: 240 / FH, shOpacity: 0.7, shBlur: 0.35 });
      }
      if (style === "room") {
        const px = fitPx(s, 44, FW / 2, 28, 600), w = widthOf(s, px, 600);
        return text({ text: s, start: start, dur: dur, size: U(px), weight: 600, x: (PAD + w / 2) / FW, y: 1500 / FH, shOpacity: 0.8, shBlur: 0.4 });
      }
      const px = fitPx(s, 48, FW - 2 * PAD, 32, 600);   // small
      return text({ text: s, start: start, dur: dur, size: U(px), weight: 600, y: 1300 / FH });
    }

    // a full-frame white picture: the flash frame
    let white = null;
    function flashCanvas() {
      if (white) return white;
      const cv = document.createElement("canvas"); cv.width = 108; cv.height = 192;
      const g = cv.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, cv.width, cv.height);
      white = cv; return cv;
    }

    async function loudness(ed, id) {
      if (!ed || typeof ed.peaks !== "function") return null;
      try { return await Promise.race([ed.peaks(id), new Promise((r) => setTimeout(() => r(null), 12000))]); } catch (e) { return null; }
    }

    T.add({
      id: "progress-snap", name: "Snap cut", lane: "change", look: "talk",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Snap, and it's done: your before cuts to your after right on the snap (or clap) you make on camera. One room, or a chain of rooms with one snap each. Your clips keep their sound so the snap is heard. No words unless you type one.",
      steps: ["Film the before, and snap or clap at the end of it. Then film the after from the same spot", "More rooms: add them in pairs, before then after, one pair per room", "Ethlenos finds each snap and cuts on it. You can change any of it after"],
      needs: [
        { id: "two", say: "Two clips or more: the before, then the after (more rooms: before, after, before, after…)", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 2 },
        { id: "video", say: "Videos with their sound: the cut lands on your snap", check: (m) => m.some((x) => x.type === "video") },
        { id: "spot", say: "Film the before and the after from the same spot (a tripod, or a mark on the floor). Snap, clap or tap at the end of the before; snapping again at the start of the after lines the hand up", tip: true },
        { id: "max", say: "Up to 6 rooms (12 clips)", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "A tiny line, if you want one", what: "lines", placeholder: "Before\nAfter", min: 0, max: 6, maxLen: MAX_LINE, open: true,
        note: "Optional. Most snap videos have no words, or just \"Before\". A second line shows on the after. In the room-label look, one line per room. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/p01.mp4?v=0.132.1",
      poster: "next/at/p01.jpg?v=0.132.1",
      _findSnap: findSnap,
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        const pps = (ed && +ed.peaksPerSec) || 50;
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        if (media.length < 2) throw new Error(MSG_ONE);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS); }

        // pairs, in the order added; an odd last clip closes the video (a last look around the finished room)
        const pairs = [];
        for (let k = 0; k + 1 < media.length; k += 2) pairs.push({ b: media[k], a: media[k + 1] });
        const closer = media.length % 2 ? media[media.length - 1] : null;
        const np = pairs.length;
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => tidy(x, MAX_LINE)).filter(Boolean) : [];

        // 1) each pair's cut: the snap in the before (late), and the after's own snap (early) if it has one
        const notes = [];
        for (let k = 0; k < np; k++) {
          const P = pairs[k];
          P.snapB = null; P.snapA = null;
          if (P.b.type === "video") {
            const D = +P.b.duration;
            P.snapB = findSnap(await loudness(ed, P.b.id), pps, Math.min(0.3, D * 0.2), D - 0.04, "late");
            // a snap in the first fifth of a long before is more likely a bump: then keep looking for none
            if (P.snapB && D > 3 && P.snapB.t < D * 0.2) P.snapB = null;
          }
          if (P.a.type === "video") {
            const D = +P.a.duration;
            P.snapA = findSnap(await loudness(ed, P.a.id), pps, 0, Math.min(2, D * 0.5), "early");
          }
          // where the before ends and the after starts (seconds in each clip)
          if (P.b.type === "video") {
            const D = +P.b.duration;
            P.cutB = P.snapB ? Math.min(D, P.snapB.t + 0.06) : Math.max(0.1, D - 0.1);
          }
          if (P.a.type === "video") {
            const D = +P.a.duration;
            if (P.snapA) P.inA = clamp(P.snapB || P.b.type !== "video" ? P.snapA.t + 0.06 : P.snapA.t - 0.03, 0, Math.max(0, D - 0.3));
            else P.inA = Math.min(0.1, D * 0.1);
          }
          const room = np > 1 ? "room " + (k + 1) + ": " : "";
          if (P.b.type !== "video") notes.push(room + "the before is a photo, so it cuts after a short hold");
          else if (P.snapB) notes.push(room + "snap heard at " + P.snapB.t.toFixed(2) + " s");
          else if (P.snapA) notes.push(room + "no snap in the before, so it cuts at its end, onto the snap in the after");
          else notes.push(room + "no clear snap heard, so it cuts at the end of the before");
        }

        // 2) how long each piece is: the look's timing, a single pair a little longer, the whole kept to about 15 s
        const chainLook = F.before < 2;
        let bT = F.before, aT = F.after, lastT = F.lastAfter;
        if (np === 1 && chainLook) { bT = Math.max(bT, 2.4); lastT = Math.max(lastT, 3.6); }
        const avail = (m, from) => (m.type === "image" ? Infinity : Math.max(0.3, +m.duration - from));
        const want = pairs.map((P, k) => ({
          b: P.b.type === "image" ? Math.min(bT, 3) : Math.min(bT, P.cutB),
          a: Math.min(k === np - 1 ? lastT : aT, avail(P.a, P.inA || 0))
        }));
        const lead = F.lead && pairs[np - 1].a ? Math.min(F.lead, 1.4) : 0;
        const closeT = closer ? Math.min(3, avail(closer, 0.1)) : 0;
        const slowExtra = F.slow ? np * F.slow : 0;   // half speed doubles that stretch
        let sum = want.reduce((s, w) => s + w.b + w.a, 0) + lead + closeT + slowExtra;
        if (sum > BUDGET) {
          const fixed = lead + closeT + slowExtra + (want.length ? want[want.length - 1].a : 0);
          const vari = sum - fixed, k = clamp((BUDGET - fixed) / Math.max(0.1, vari), 0.35, 1);
          want.forEach((w, i) => { w.b = Math.max(0.6, w.b * k); if (i < want.length - 1) w.a = Math.max(0.8, w.a * k); });
        }
        // too short to loop well (a short chain look with 2 rooms): stretch it toward 8 s, as far as the clips allow
        if (sum < 8 && np > 1) {
          const k = Math.min(1.8, 8 / Math.max(1, sum));
          want.forEach((w, i) => {
            const P = pairs[i];
            w.b = P.b.type === "image" ? Math.min(3, w.b * k) : Math.min(P.cutB, w.b * k);
            w.a = Math.min(avail(P.a, P.inA || 0), w.a * k);
          });
        }
        if (F.grid) want.forEach((w, i) => {
          const g = F.grid, P = pairs[i];
          const rb = Math.max(g, Math.round(w.b / g) * g), ra = Math.max(g, Math.round(w.a / g) * g);
          w.b = P.b.type === "image" ? rb : Math.min(rb, P.cutB);
          w.a = P.a.type === "image" ? ra : Math.min(ra, avail(P.a, P.inA));
        });

        // 3) the timeline
        const clips = [], cuts = [], pairAt = [];
        let t = 0;
        const push = (c, len) => { clips.push(c); t += len; };
        if (lead) {
          // the result first: a moment of the last after, from its middle, then a hard cut to the start
          const P = pairs[np - 1];
          if (P.a.type === "image") push({ mediaId: P.a.id, dur: lead }, lead);
          else {
            const D = +P.a.duration, s = clamp((P.inA || 0) + want[np - 1].a * 0.5, 0, Math.max(0, D - lead));
            push({ mediaId: P.a.id, in: s, out: Math.min(D, s + lead), muted: true }, Math.min(D - s, lead));
          }
          cuts.push(t);
        }
        pairs.forEach((P, k) => {
          const w = want[k], isLast = k === np - 1;
          const p0 = t;
          if (P.b.type === "image") push({ mediaId: P.b.id, dur: w.b }, w.b);
          else push({ mediaId: P.b.id, in: Math.max(0, P.cutB - w.b), out: P.cutB }, Math.min(w.b, P.cutB));
          cuts.push(t);
          const a0 = t;
          if (P.a.type === "image") {
            const c = { mediaId: P.a.id, dur: w.a };
            if (isLast && F.push) c.kf = { zoom: [[0, 1, "linear"], [w.a, 1.06, "linear"]] };
            push(c, w.a);
          } else {
            const D = +P.a.duration;
            let from = P.inA || 0, rest = w.a;
            if (F.slow && rest > F.slow + 0.4) {
              // the first moment after the cut at half speed (quiet: the snap was heard on the before)
              push({ mediaId: P.a.id, in: from, out: from + F.slow, speed: 0.5, muted: true }, F.slow * 2);
              from += F.slow; rest -= F.slow;
            }
            const len = Math.min(rest, D - from);
            const c = { mediaId: P.a.id, in: from, out: from + len };
            if (isLast && F.push) c.kf = { zoom: [[0, 1, "linear"], [len, 1.06, "linear"]] };
            push(c, len);
          }
          pairAt.push({ s: p0, cut: a0, e: t });
        });
        if (closer) {
          if (closer.type === "image") push({ mediaId: closer.id, dur: closeT }, closeT);
          else push({ mediaId: closer.id, in: Math.min(0.1, +closer.duration * 0.1), out: Math.min(+closer.duration, 0.1 + closeT) }, closeT);
        }
        const len = t;

        // 4) the creator's lines, only if typed
        const texts = [];
        const first = pairAt[0], last = pairAt[np - 1];
        if (typed.length) {
          if (F.line === "rooms") {
            pairAt.forEach((pa, k) => { if (typed[k]) texts.push(lineText(typed[k], "room", pa.s, (k === np - 1 ? len : pa.e) - pa.s)); });
          } else if (F.line === "quiet") {
            const until = typed[1] ? last.cut : len;
            texts.push(lineText(typed[0], "quiet", 0, until));
            if (typed[1]) texts.push(lineText(typed[1], "quiet", last.cut, len - last.cut));
          } else {
            // on the first before, off on the cut (never over the result-first moment: "Before" on the after would be false)
            texts.push(lineText(typed[0], F.line, first.s, first.cut - first.s));
            if (typed[1]) texts.push(lineText(typed[1], F.line, last.cut, len - last.cut));
          }
        }

        // 5) on each cut: a white flash frame, or a soft sound (the snap itself is the clips' own sound)
        const overlays = [], sfx = [];
        const realCuts = pairAt.map((pa) => pa.cut);
        if (F.flash) realCuts.forEach((c) => overlays.push({ canvas: flashCanvas(), start: Math.max(0, c - 0.02), dur: 0.1, x: 0.5, y: 0.5, scale: FH / FW, name: "Flash" }));
        if (F.sfx) realCuts.forEach((c) => sfx.push({ name: F.sfx, start: Math.max(0, c - 0.08), gain: 0.55 }));

        const extra = typed.length > (F.line === "rooms" ? np : 2) ? "; only the first " + (F.line === "rooms" ? np : 2) + " typed lines fit this look" : "";
        return {
          clips: clips,
          texts: texts,
          overlays: overlays,
          sfx: sfx,
          beat: !!F.grid,
          summary: (np === 1 ? "One snap" : np + " rooms, one snap each") + " (" + notes.join("; ") + ")" +
            (closer ? ", the last clip closes it" : "") + (dropped ? ", " + dropped + " clips left out (6 rooms at most)" : "") +
            (lead ? ", the result shown first" : "") + ", " + len.toFixed(1) + " s" +
            (typed.length ? ", your line \"" + typed[0] + "\"" : ", no words") + extra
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
