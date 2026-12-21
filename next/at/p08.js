/* ═══════════════════════════════════════════════════════════
   next/at/p08.js: First vs now (auto template progress-first-now)
   Made from the progress research in ethlenos-dev (NO UPLOAD/autotemplate/examples/progress, RESEARCH-A A1 "first ___
   vs now" + A5 "a year of ___", and RESEARCH-D D1, the photo dump, for what to avoid). Folder:
   examples/progress/P08-first-vs-now.

   A camera-roll montage of your work, from your first piece to now, with no talking. The most common progress video
   among barbers, bakers and tattooists; small accounts broke out at 28x and 79x their usual views with it.
     - your photos and clips play in the order you added them: the first one you add is your first piece, the last
       one is your newest, and the newest is held longest
     - your one typed line ("My first cake vs my latest") is held over it; an optional second typed line (your own
       call to action, "Booking link in bio") shows on the newest piece
     - 8 or more pieces: "a year of ___" mode, the middle goes by quicker so the video stays short
   Nothing else is written on screen: no dates, no years, no counts. Nothing is transcribed and no AI is asked, so it
   is free. The clips' own sound is muted (the real ones carry a song); add your song after.

   Why it is built this way (the D1 lesson): a photo dump fails when the first picture already gives the answer away
   and nothing opens a loop. Here the first piece opens on its own with the "vs now" line from frame 1, the middle is
   kept quick, and the payoff (the newest) is held.

   Everything is plain editor clips and texts (one picture for the split ending), so all of it can be changed by hand.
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
    const PAD = 96;                 // keeps the line clear of the side buttons in the feed
    const MAX_ITEMS = 40;           // more than this: the first, the newest and an even spread between
    const MANY = 8;                 // from 8 pieces on: "a year of ___" pacing
    const MID_BUDGET = 11;          // seconds the middle may take in the many-pieces mode
    const MAX_LINE = 64;           // the label box cuts each line here (flow.js), so a real sentence must fit: 44 cut "…booking for next"
    const MSG_ONE = "This template shows your first piece next to your newest, so it needs at least two. Add another photo or video (your first and your latest), then try again.";
    const MSG_NONE = "Add your photos or videos first: your first piece, then newer ones, in that order.";

    let ctx = null;
    function widthOf(text, px, weight) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px " + FONT + ", system-ui, sans-serif";
      return ctx.measureText(String(text)).width;
    }
    // one line, or two balanced lines, as big as fits between `min` and `px`
    function wrap2(s, px, maxW, min, weight) {
      if (widthOf(s, px, weight) <= maxW) return { lines: [s], px: px };
      const words = s.split(" ");
      let best = null;
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k).join(" "), b = words.slice(k).join(" ");
        const w = Math.max(widthOf(a, px, weight), widthOf(b, px, weight));
        if (!best || w < best.w) best = { lines: [a, b], w: w };
      }
      let z = px;
      const lines = best ? best.lines : [s];
      while (z > min && lines.some((l) => widthOf(l, z, weight) > maxW)) z -= 2;
      return { lines: lines, px: z };
    }
    // the creator's own line, tidied only (spaces, a stray dot); never reworded
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:-]+|[\s,;:-]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }

    /* The looks. Each is copied from one real video (ref), or made plain. Times are seconds on screen.
       first / mid / last: how long the first piece, each piece between and the newest stay up
       line:  top (white, soft shadow) / quiet (small, thin) / centre / pill (in a black box) / big (bold, outlined) /
              low (in a dark box low down)
       lineY: its height in pixels on the 1080 x 1920 frame; lineOn: all (held the whole video) / first (only over the
              first piece, then the work alone)
       end:   hold (the newest held) / split (the first over the newest, stacked, for the last seconds) / flip (a quick
              look back at the first piece, then the newest held) / push (the newest held with a slow push in)
       ctaY:  where the optional second line sits on the newest piece */
    const FORMATS = [
      { id: "jump", name: "First, then now", ref: "https://www.tiktok.com/@official.tkblendz/video/7187283678727425326",
        first: 3.2, mid: 1.7, last: 3.0, line: "top", lineY: 300, lineOn: "all", end: "hold", ctaY: 1430 },
      { id: "climb", name: "Steady climb", ref: "https://www.tiktok.com/@kylakrackzz/video/7646387169833143583",
        first: 2.0, mid: 1.1, last: 2.4, line: "centre", lineY: 960, lineOn: "all", end: "hold", ctaY: 1430 },
      { id: "flicker", name: "Flicker, then hold", ref: "https://www.tiktok.com/@med_chr.nicles/video/7640883553781157142",
        first: 1.2, mid: 0.5, last: 3.2, line: "centre", lineY: 900, lineOn: "all", end: "hold", ctaY: 1430 },
      { id: "split", name: "Split ending", ref: "https://www.tiktok.com/@sideserfcakes/video/7655782177241697567",
        first: 3.0, mid: 1.5, last: 1.8, line: "top", lineY: 300, lineOn: "all", end: "split", split: 2.8, ctaY: 1430 },
      { id: "pill", name: "Black label", ref: "https://www.tiktok.com/@nimbalocs/video/7480052939940252974",
        first: 4.0, mid: 2.2, last: 4.0, line: "pill", lineY: 250, lineOn: "all", end: "hold", ctaY: 1430 },
      { id: "quiet", name: "Quiet top line", ref: "https://www.tiktok.com/@cakedupbyelisha/video/7646334164165315870",
        first: 3.0, mid: 1.9, last: 2.6, line: "quiet", lineY: 240, lineOn: "all", end: "hold", ctaY: 1430 },
      { id: "first-only", name: "Line on the first", ref: "https://www.tiktok.com/@megandavies_tattoo/video/7620460249710972173",
        first: 3.4, mid: 1.8, last: 3.4, line: "top", lineY: 560, lineOn: "first", end: "hold", ctaY: 560 },
      { id: "big", name: "Big centre line", ref: "https://www.tiktok.com/@gbl3ndit/video/7564836629559463182",
        first: 3.6, mid: 0.9, last: 3.6, line: "big", lineY: 1000, lineOn: "all", end: "hold", ctaY: 1430 },
      { id: "year", name: "A year of it", ref: "https://www.tiktok.com/@bysofiay/video/7698919262873783583",
        first: 2.6, mid: 0.7, last: 3.6, line: "quiet", lineY: 520, lineOn: "all", end: "push", ctaY: 1430 },
      { id: "low", name: "Low label", ref: "https://www.tiktok.com/@gbl3ndit/video/7679953270235827469",
        first: 3.6, mid: 1.6, last: 3.0, line: "low", lineY: 1380, lineOn: "first", end: "hold", ctaY: 1380 },
      { id: "flip", name: "Look back", ref: "made",
        first: 2.6, mid: 1.3, last: 3.0, line: "top", lineY: 300, lineOn: "all", end: "flip", ctaY: 1430 },
      { id: "push", name: "Slow push", ref: "made",
        first: 2.8, mid: 1.4, last: 3.6, line: "centre", lineY: 330, lineOn: "all", end: "push", ctaY: 1430 }
    ];

    // a text in this template's look: Inter, white, a soft shadow, no outline
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
    }
    // the line, in the format's style
    function lineText(s, F, start, dur, y) {
      const st = {
        top: { px: 58, min: 38, w: 700 }, quiet: { px: 44, min: 32, w: 500 }, centre: { px: 52, min: 34, w: 600 },
        pill: { px: 56, min: 36, w: 600 }, big: { px: 74, min: 44, w: 800 }, low: { px: 48, min: 32, w: 600 }
      }[F.line] || { px: 56, min: 36, w: 700 };
      const boxed = F.line === "pill" || F.line === "low";
      const W2 = wrap2(s, st.px, FW - 2 * PAD - (boxed ? 60 : 0), st.min, st.w);
      const o = { text: W2.lines.join("\n"), start: start, dur: dur, size: U(W2.px), weight: st.w, y: y / FH };
      if (boxed) Object.assign(o, { shadow: false, boxOn: true, boxColor: "#000000", boxOpacity: F.line === "pill" ? 0.85 : 0.62, boxRadius: 0.3 });
      if (F.line === "big") Object.assign(o, { strokeW: 0.07, shOpacity: 0.35 });
      if (F.line === "quiet") Object.assign(o, { shOpacity: 0.7, shBlur: 0.35 });
      return text(o);
    }

    // where a photo or video is, to draw it (the split ending); null when it can't be read
    function srcOf(id) {
      try { const s = window.vcFlow && window.vcFlow.source ? window.vcFlow.source(id) : null; return s && s.url ? s.url : null; } catch (e) { return null; }
    }
    function loadFrame(item, at) {
      const url = srcOf(item.id);
      if (!url) return Promise.resolve(null);
      const timeout = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), 5000))]);
      if (item.type === "image") {
        return timeout(new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url; }));
      }
      return timeout(new Promise((res) => {
        const v = document.createElement("video");
        v.muted = true; v.playsInline = true; v.preload = "auto";
        v.addEventListener("loadeddata", () => { v.currentTime = clamp(at, 0, Math.max(0, (v.duration || 0) - 0.05)); }, { once: true });
        v.addEventListener("seeked", () => res(v), { once: true });
        v.addEventListener("error", () => res(null), { once: true });
        v.src = url;
      }));
    }
    // the first piece over the newest, each filling its half, a thin white line between
    async function splitPicture(a, b) {
      const [fa, fb] = await Promise.all([loadFrame(a.m, a.at), loadFrame(b.m, b.at)]);
      if (!fa || !fb) return null;
      const cv = document.createElement("canvas"); cv.width = FW; cv.height = FH;
      const g = cv.getContext("2d");
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, FW, FH);
      const GAP = 8, h = (FH - GAP) / 2;
      const cover = (src, y) => {
        const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
        if (!sw || !sh) return false;
        const k = Math.max(FW / sw, h / sh), w = FW / k, hh = h / k;
        try { g.drawImage(src, (sw - w) / 2, (sh - hh) / 2, w, hh, 0, y, FW, h); return true; } catch (e) { return false; }
      };
      const ok = cover(fa, 0) && cover(fb, h + GAP);
      [fa, fb].forEach((x) => { if (x && x.tagName === "VIDEO") { x.removeAttribute("src"); try { x.load(); } catch (e) {} } });
      return ok ? cv : null;
    }

    // a piece on the timeline: a photo for `d` seconds, or part of a video (stretched a little when it is too short
    // to hold, never below half speed)
    function piece(m, d, from0, slow) {
      if (m.type === "image") return { c: { mediaId: m.id, dur: d, muted: true }, len: d, at: 0 };
      const D = Math.max(0.1, +m.duration || 0);
      if (D >= d) {
        const a = from0 ? 0 : Math.min(0.4, D - d);
        return { c: { mediaId: m.id, in: a, out: a + d, muted: true }, len: d, at: a + d * 0.5 };
      }
      const sp = slow ? Math.max(0.5, D / d) : 1;
      return { c: { mediaId: m.id, in: 0, out: D, speed: sp, muted: true }, len: D / sp, at: D * 0.5 };
    }

    T.add({
      id: "progress-first-now", name: "First vs now", lane: "change", look: "talk",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Your work from your first piece to now, in the order you add them: add your first piece first and your newest last. Your one typed line is held over it, and the newest is held longest. No talking needed, and no words go on screen that you didn't type.",
      steps: ["Add your first piece first, then newer ones, your newest last (photos or clips, 2 or more)", "Type your line, and a last line if you want one (your booking line)", "Ethlenos cuts them in that order and holds your newest. You can change any of it after"],
      needs: [
        { id: "two", say: "At least 2 photos or videos of your work: your first piece and your newest", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 2 },
        { id: "order", say: "Add them oldest first: the first one you add opens the video, the last one you add closes it", tip: true },
        { id: "many", say: "8 or more pieces makes it \"a year of ___\": the middle goes by quicker", tip: true },
        { id: "up", say: "Upright photos and clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your line, and a last line if you want", what: "lines", placeholder: "My first cake vs my latest\nBooking link in bio", min: 0, max: 2, maxLen: MAX_LINE, open: true,
        note: "The first line is held over the video. The second, if you type one, shows on your newest piece. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/p08.mp4",
      poster: "next/at/p08.jpg",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        if (media.length < 2) throw new Error(MSG_ONE);
        // order: as added (the first added is the first piece). Too many: the first, the newest and an even spread
        let dropped = 0;
        if (media.length > MAX_ITEMS) {
          const keep = [];
          for (let k = 0; k < MAX_ITEMS; k++) keep.push(media[Math.round((k * (media.length - 1)) / (MAX_ITEMS - 1))]);
          dropped = media.length - MAX_ITEMS; media = keep;
        }
        const n = media.length, many = n >= MANY;
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => tidy(x, MAX_LINE)).filter(Boolean) : [];
        const line = typed[0] || "", cta = typed[1] || "";

        // pacing: the middle gets quicker with more pieces, never under 0.4 s; the first and the newest keep theirs
        let mid = F.mid;
        if (many) mid = clamp(MID_BUDGET / (n - 2), 0.4, Math.min(F.mid, 0.9));
        const last = Math.max(F.last, cta ? 2.6 : 0);

        const clips = [];
        let t = 0, firstAt = 0, lastAt = 0, lastStart = 0, firstLen = F.first;
        media.forEach((m, k) => {
          const isFirst = k === 0, isLast = k === n - 1;
          const d = isFirst ? F.first : isLast ? last : mid;
          if (isLast && F.end === "flip") {
            // a quick look back at the first piece just before the newest is held
            const p1 = piece(m, 0.8, false, false), p2 = piece(media[0], 0.45, true, false);
            clips.push(p1.c, p2.c); t += p1.len + p2.len;
          }
          const p = piece(m, d, isFirst, isFirst || isLast);
          if (isLast) { lastStart = t; lastAt = p.at; if (F.end === "push") p.c.kf = { zoom: [[0, 1, "linear"], [p.len, 1.07, "linear"]] }; }
          if (isFirst) { firstAt = p.at; firstLen = p.len; }
          clips.push(p.c); t += p.len;
        });
        let len = t;

        // the split ending: the first piece over the newest, for the last seconds (left out if they can't be read)
        const overlays = [];
        let split = false;
        if (F.end === "split") {
          const sd = F.split || 2.8;
          const pic = await splitPicture({ m: media[0], at: firstAt }, { m: media[n - 1], at: lastAt });
          if (pic) {
            const under = piece(media[n - 1], sd, false, true);   // the newest, under the picture
            clips.push(under.c);
            // a tall picture's overlay size is its height as a share of the frame's width: 16/9 fills a 9:16 frame
            overlays.push({ canvas: pic, start: len, dur: under.len, x: 0.5, y: 0.5, scale: FH / FW, name: "First and now" });
            len += under.len; split = true;
          } else {
            // no split: the newest is simply held a little longer
            const c = clips[clips.length - 1];
            if (c.dur != null) { c.dur += 1.2; len += 1.2; }
          }
        }

        const texts = [];
        // the line: from frame 1, over the whole video or only the first piece
        if (line) {
          // RB-PX 2026-12-19: "only over the first piece" ends with that piece (a short first clip is shorter than F.first,
          // and the last line sits at the same height on the next piece)
          const dur = F.lineOn === "first" ? Math.min(F.first, firstLen) : len;
          const tx = lineText(line, F, 0, dur, F.lineY);
          if (F.lineOn === "first") Object.assign(tx, { animOut: "fade", animOutLen: 0.3 });
          texts.push(tx);
        }
        // the creator's last line, on the newest piece (and over the split), held to the end
        if (cta) {
          const at = lastStart, y = F.ctaY;
          const S2 = wrap2(cta, 46, FW - 2 * PAD - 60, 30, 600);
          texts.push(text({ text: S2.lines.join("\n"), start: at + 0.3, dur: Math.max(0.6, len - at - 0.3), size: U(S2.px), weight: 600, y: y / FH,
            shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.94, boxRadius: 0.35, color: "#141418", animIn: "fade", animInLen: 0.3 }));
        }

        return {
          clips: clips,
          texts: texts,
          overlays: overlays,
          sfx: [],
          // when music is on the project, the cuts may move onto its beat (see NOTES "App changes wanted")
          beat: true,
          // 0.131.0: a song under it, as in every reference (the creator can swap it); cuts then snap to its beat
          music: { query: "upbeat acoustic", gain: 0.6 },
          summary: n + " pieces in the order added" + (dropped ? " (" + dropped + " left out to keep it short)" : "") + (many ? ", a-year-of pacing" : "") +
            (line ? ", line \"" + line + "\"" : ", no line typed") + (cta ? ", last line \"" + cta + "\"" : "") + (F.end === "split" && !split ? "; the split ending couldn't read your pieces, so the newest is held" : "")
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
