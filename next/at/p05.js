/* ═══════════════════════════════════════════════════════════
   next/at/p05.js: Same thing, every year (auto template progress-every-year)
   Made from the progress research in ethlenos-dev (NO UPLOAD/autotemplate/examples/progress, RESEARCH-D.md D5 and
   D7, RESEARCH-A.md A1/A4/A5). The two real videos it copies were both about 8x their account's usual views: a
   maker's same pour filmed each year (one big year label per clip) and a shop's "1 day vs 1 week vs 1 year vs 10
   years" staff ladder (one small typed label per person). The open loop is "which one is best?", and people answer it
   in the comments.

   3 to 6 clips or photos of the SAME signature task (a pour, a cut, a fold, a pipe), one from each year or stage,
   added oldest first. Calm by design: each clip fills the frame for a short beat, one small label names it, and the
   newest one is held at the end. Nothing else on screen: no sounds, no captions, no words the creator didn't give (a quiet song is asked for, see music below).

   Where the labels come from, in this order:
     1. the creator's typed lines, one per clip ("2019", "2021", "Now", or "Day 1", "10 years")
     2. the year each file was saved, ONLY when every clip has a date, the dates are all different, they run in the
        order the clips were added, every clip is from a different year and the span is believable (2000 to now, at
        most 30 years); a look that isn't about years (the staff ladder) never uses them
     3. else a plain order number (1, 2, 3), which is always true
   No AI and no speech: it is free and works on silent or music-only clips.
   Everything is plain editor clips and texts, so all of it can be changed by hand after.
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
    const PAD = 64, MIN_N = 3, MAX_N = 6, MAX_LEN = 32;
    const MSG_FEW = "This template compares the same task across the years, so it needs 3 to 6 clips or photos, one from each year or stage. Add the older ones too, then try again.";
    const MSG_MANY = (n) => "This template shows 3 to 6 clips or photos, one from each year or stage. You added " + n + ". Keep your best 6, then try again.";
    const MSG_LABELS = (c, l) => "Type one label for each clip, in the same order (you added " + c + " clip" + (c === 1 ? "" : "s") + " and typed " + l + " line" + (l === 1 ? "" : "s") + "). Or clear the box to let Ethlenos label them.";

    let ctx = null;
    function widthOf(t, px, weight, font, italic) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (italic ? "italic " : "") + (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // one line if it fits, else two balanced lines; the size shrinks (to min) until it fits
    function wrap2(t, px, maxW, min, weight, font, italic) {
      const wd = (s) => widthOf(s, px, weight, font, italic), words = String(t).split(" ");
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
      return Object.assign({ color: "#ffffff", font: FONT, weight: 800, strokeColor: "#000000", strokeW: 0.03, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.12 }, o);
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
      return s.length > n ? s.slice(0, n).trim() : s;
    }
    const typedLabels = (o) => (o && Array.isArray(o.labels) ? o.labels.map((x) => tidy(x, MAX_LEN)).filter(Boolean) : []);

    /* The brief's clip-time rule: a year is shown only when every clip has a date, the dates are all different and
       run in the order the clips were added, every clip falls in a different year, and the span is believable. */
    function fileYears(media) {
      const ts = media.map((m) => +m.time || 0);
      if (ts.some((t) => !(t > 0))) return null;
      for (let i = 1; i < ts.length; i++) if (!(ts[i] > ts[i - 1])) return null;
      const now = Date.now();
      if (ts[ts.length - 1] > now + 864e5) return null;
      const ys = ts.map((t) => new Date(t).getFullYear());
      if (ys[0] < 2000 || ys[ys.length - 1] - ys[0] > 30) return null;
      if (new Set(ys).size !== ys.length) return null;
      return ys.map(String);
    }

    /* Looks, each from a real "same thing over the years" video (or made plain). Places are pixels on 1080 x 1920.
       order:  old = oldest first (the real ones) / new = newest first, rewinding to the start
       beat:   seconds per video clip (never more than the clip has); pbeat per photo; hold = the last clip (the payoff)
       label:  big = one big bold label (the pour video) / soft = a smaller medium label, two lines when long (the staff
               ladder) / bar = small words on a dark band (the latte diary) / serif = small serif in the middle (the cake
               "then vs now") / corner = a tiny tag top-left / strip = every label in a row, the current one lit
       px, y:  label size and height; years: may use the files' years when nothing is typed
       end:    hold = the newest held / flip = back to the first for a moment, then the newest held / split = the first
               and the newest side by side (the app places it since 0.131.0 via out.broll; an older app ends it as flip)
       push:   a slow push-in on the held last clip */
    const FORMATS = [
      { id: "big-year", name: "Big year", ref: "https://www.tiktok.com/@kikizcosmeticz/video/7681815120015625486",
        order: "old", beat: 3.2, pbeat: 2.0, hold: 5, label: "big", px: 116, y: 400, years: true, end: "hold", push: true },
      { id: "staff-ladder", name: "Staff ladder", ref: "https://www.tiktok.com/@themarshmallowco/video/7631850261266386183",
        order: "old", beat: 4.2, pbeat: 2.4, hold: 4.5, label: "soft", px: 58, y: 250, years: false, end: "hold", push: false },
      { id: "slow-pours", name: "Slow and calm", ref: "https://www.tiktok.com/@kikizcosmeticz/video/7681815120015625486",
        order: "old", beat: 6, pbeat: 3, hold: 7, label: "soft", px: 64, y: 330, years: true, end: "hold", push: true },
      { id: "quick-flips", name: "Quick flips", ref: "https://www.tiktok.com/@med_chr.nicles/video/7640883553781157142",
        order: "old", beat: 1.2, pbeat: 0.9, hold: 3, label: "bar", px: 40, y: 250, years: true, end: "hold", push: false },
      { id: "centre-tag", name: "Centre label", ref: "https://www.tiktok.com/@kylakrackzz/video/7646387169833143583",
        order: "old", beat: 1.5, pbeat: 1.1, hold: 3, label: "serif", px: 56, y: 960, years: true, end: "hold", push: false },
      { id: "newest-first", name: "Newest first", ref: "made",
        order: "new", beat: 2.6, pbeat: 1.8, hold: 4, label: "big", px: 104, y: 400, years: true, end: "hold", push: false },
      { id: "side-by-side", name: "Side by side", ref: "https://www.tiktok.com/@sideserfcakes/video/7655782177241697567",
        order: "old", beat: 3, pbeat: 1.8, hold: 3, label: "soft", px: 64, y: 330, years: true, end: "split", push: false },
      { id: "back-to-start", name: "Back to the start", ref: "https://www.tiktok.com/@bysofiay/video/7698919262873783583",
        order: "old", beat: 2.8, pbeat: 1.8, hold: 3, label: "big", px: 104, y: 400, years: true, end: "flip", push: true },
      { id: "corner-tag", name: "Corner tag", ref: "made",
        order: "old", beat: 3, pbeat: 1.8, hold: 4.5, label: "corner", px: 48, y: 150, years: true, end: "hold", push: false },
      { id: "low-label", name: "Low label", ref: "made",
        order: "old", beat: 2.8, pbeat: 1.8, hold: 4.5, label: "soft", px: 72, y: 1460, years: true, end: "hold", push: true },
      { id: "year-strip", name: "Year strip", ref: "made",
        order: "old", beat: 3, pbeat: 1.8, hold: 4.5, label: "strip", px: 50, y: 230, years: true, end: "hold", push: false }
    ];

    T.add({
      id: "progress-every-year", name: "Same thing, every year", lane: "change", look: "rank",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "The same task you do every day (a pour, a cut, a fold), one clip from each year or stage, oldest first. Each one gets a short beat and one small label, and the newest is held at the end. People argue about which year is best. Type your labels, or it uses each file's year when the dates are clear, else 1, 2, 3.",
      steps: ["Add 3 to 6 clips or photos of the same task, oldest first", "Type one label per clip, like 2019, 2022, Now (or leave it empty)", "Each clip gets a short beat and its label; the newest is held at the end. You can change any of it after"],
      needs: [
        { id: "count", say: "3 to 6 clips or photos of the same task, one from each year or stage", check: (m) => m.length >= MIN_N && m.length <= MAX_N },
        { id: "len", say: "Each video at least 1 second", check: (m) => m.every((x) => x.type !== "video" || x.duration >= 1), wait: (m) => m.some((x) => x.type === "video" && !x.duration) },
        { id: "order", say: "Add them oldest first. The same task each time, filmed from a similar spot, works best", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your labels, one per clip", what: "labels", placeholder: "2019\n2022\nNow", min: MIN_N, max: MAX_N, maxLen: MAX_LEN, open: true,
        note: "One short label per clip, in the same order: a year, \"Day 1\", \"10 years\". Leave it empty and Ethlenos uses each file's year when the dates are clear, else 1, 2, 3." },
      formats: FORMATS,
      preview: "next/at/p05.mp4",
      poster: "next/at/p05.jpg",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        const media = ((ed && ed.media) || []).filter((m) => m && (m.type === "video" || m.type === "image"));
        if (media.length < MIN_N) throw new Error(MSG_FEW);
        if (media.length > MAX_N) throw new Error(MSG_MANY(media.length));
        const n = media.length;

        // 1) the labels: typed, else the files' years (only under the clip-time rule), else 1, 2, 3
        let labels = typedLabels(opt), from = "typed";
        if (labels.length && labels.length !== n) throw new Error(MSG_LABELS(n, labels.length));
        if (!labels.length) {
          const ys = F.years ? fileYears(media) : null;
          if (ys) { labels = ys; from = "years"; } else { labels = media.map((m, i) => String(i + 1)); from = "order"; }
        }

        // 2) the order and the beats: each clip a short window from a little after its start, the last one held
        let seq = media.map((m, i) => ({ m: m, label: labels[i], k: i }));
        if (F.order === "new") seq = seq.slice().reverse();
        const piece = (m, want) => {
          if (m.type === "image") return { mediaId: m.id, dur: want, len: want };
          const d = Math.max(0.3, +m.duration || 0), len = Math.min(want, d), a = Math.max(0, (d - len) * 0.3);
          return { mediaId: m.id, in: a, out: a + len, len: len };
        };
        const clips = [], spans = [];
        let t = 0;
        const put = (s, want, extra) => {
          const p = piece(s.m, want), len = p.len; delete p.len;
          clips.push(Object.assign(p, extra || {}));
          spans.push({ s: t, e: t + len, label: s.label, k: s.k, m: s.m });
          t += len;
        };
        seq.forEach((s, i) => {
          const last = i === seq.length - 1, isImg = s.m.type === "image";
          const want = last ? (F.end === "hold" ? F.hold : Math.min(F.hold, 3)) : isImg ? F.pbeat : F.beat;
          put(s, want);
        });
        // the end: the newest held (already), or a quick look back at the first before the newest is held again
        const canSplit = !!(ed && ed.broll);   // out.broll, in the app since 0.131.0; without it split ends as flip
        let split = null;
        if (F.end === "flip" || (F.end === "split" && !canSplit)) {
          put(seq[0], seq[0].m.type === "image" ? 0.9 : 1.0);
          put(seq[seq.length - 1], F.hold);
        } else if (F.end === "split") {
          // the newest fills the frame, the first sits over its left half as an overlay, both labelled
          const L = seq[seq.length - 1], Z = 2.6;
          split = { s: t, e: t + Z };
          put(L, Z);
          split.e = t;   // a short last video holds less than Z
          split.first = seq[0]; split.last = L;
        }
        // a slow push-in on the held last clip
        if (F.push && clips.length) {
          const c = clips[clips.length - 1], sp = spans[spans.length - 1], d = sp.e - sp.s;
          c.zoom = 1; c.kf = { zoom: [[0, 1, "linear"], [d, 1.06, "linear"]] };
        }

        // 3) one label per clip, from its first frame to its last
        const texts = [];
        const maxW = FW - 2 * PAD;
        const lab = (s, e, label, look) => {
          const dur = Math.max(0.3, e - s - 0.02);   // ends a frame early, so two labels never share a frame
          if (look === "big") {
            const W2 = wrap2(label, F.px, maxW, 56, 800);
            texts.push(text({ text: W2.lines.join("\n"), start: s, dur: dur, size: U(W2.px), weight: 800, strokeW: 0.04, shOpacity: 0.6, y: F.y / FH, animIn: null }));
          } else if (look === "soft") {
            const W2 = wrap2(label, F.px, maxW, 36, 700);
            texts.push(text({ text: W2.lines.join("\n"), start: s, dur: dur, size: U(W2.px), weight: 700, strokeW: 0.03, y: (F.y + (W2.lines.length - 1) * W2.px * 0.55) / FH }));
          } else if (look === "bar") {
            const px = wrap2(label, F.px, maxW - 80, 28, 600).px;
            texts.push(text({ text: label, start: s, dur: dur, size: U(px), weight: 600, shadow: false, strokeW: 0, boxOn: true, boxColor: "#000000", boxOpacity: 0.55, boxRadius: 0.12, y: F.y / FH, animIn: null }));
          } else if (look === "serif") {
            const W2 = wrap2(label, F.px, maxW, 34, 500, SERIF);
            texts.push(text({ text: W2.lines.join("\n"), start: s, dur: dur, size: U(W2.px), font: SERIF, weight: 500, shOpacity: 0.5, y: F.y / FH, animIn: null }));
          } else if (look === "corner") {
            const px = wrap2(label, F.px, 560, 28, 700).px, w = widthOf(label, px, 700);
            texts.push(text({ text: label, start: s, dur: dur, size: U(px), weight: 700, shOpacity: 0.5, x: (PAD + w / 2) / FW, y: F.y / FH }));
          }
        };
        // the strip: every label in one row, dim, the current one lit on top; only when the row fits, else soft labels
        let look = F.label;
        let strip = null;
        if (look === "strip") {
          const gap = 56, px = F.px;
          const ws = labels.map((l) => widthOf(l, px, 700)), total = ws.reduce((a, b) => a + b, 0) + gap * (n - 1);
          if (total <= maxW && labels.every((l) => l.length <= 10)) {
            let x = (FW - total) / 2;
            strip = ws.map((w) => { const c = x + w / 2; x += w + gap; return c; });
          } else { look = "soft"; F.px = 64; F.y = 330; }
        }
        if (strip) {
          const end = t;
          labels.forEach((l, k) => texts.push(text({ text: l, start: 0, dur: end, size: U(F.px), weight: 700, opacity: 0.45, x: strip[k] / FW, y: F.y / FH, animIn: null })));
          spans.forEach((sp) => texts.push(text({ text: sp.label, start: sp.s, dur: sp.e - sp.s, size: U(F.px), weight: 700, x: strip[sp.k] / FW, y: F.y / FH, animIn: null })));
        } else {
          spans.forEach((sp) => { if (!split || sp.s < split.s) lab(sp.s, sp.e, sp.label, look); });
        }
        // the split's two small labels, one over each half
        const broll = [];
        if (split) {
          const f = split.first.m, Z = split.e - split.s;
          broll.push(Object.assign({ mediaId: f.id, start: split.s, dur: Z, x: 0.25, y: 0.5, scale: 0.5, cell: { w: 0.5, h: 1 }, shape: "square", name: "the first one" },
            f.type === "video" ? { in: Math.max(0, (f.duration - Math.min(f.duration, Z)) * 0.3) } : {}));
          [[split.first.label, 0.25], [split.last.label, 0.75]].forEach((x) => {
            // each label stays inside its own half: two balanced lines and a smaller size when it is long
            const W2 = wrap2(x[0], 52, 440, 30, 700);
            texts.push(text({ text: W2.lines.join("\n"), start: split.s, dur: Z, size: U(W2.px), weight: 700, x: x[1], y: (330 + (W2.lines.length - 1) * W2.px * 0.55) / FH }));
          });
        }

        const said = from === "typed" ? "Your labels: " : from === "years" ? "Years from your files' dates: " : "Numbered in the order you added them (type labels to name them): ";
        return {
          clips: clips,
          texts: texts,
          broll: broll.length ? broll : undefined,
          // 0.131.0: the references are song-only; a quiet track under it (the creator can swap it)
          music: { query: "warm acoustic", gain: 0.6 },
          overlays: [],
          sfx: [],
          summary: said + labels.join(", ") + (F.order === "new" ? "; newest first" : "") + "."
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
