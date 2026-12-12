/* ═══════════════════════════════════════════════════════════
   next/at/p07.js: I remade my first one (auto template progress-remake)
   Made from the progress research in ethlenos-dev (NO UPLOAD/autotemplate/examples/progress: RESEARCH-A.md A4 "I remade
   my old / first / worst ___", with RESEARCH-C.md C4 sketch-to-finished and RESEARCH-A.md A6 trainer before/after as
   looks). Folder: examples/progress/P07-remake. Goal: viral, with follows through part 2s.

   The evidence: makers' remakes of their own old, bad piece reached 2.5M, 1.7M and 1.4M views, 23x to 42x their usual.
   The hook is the old piece with an admission ("Remaking my most embarrassing cake"), the reason to stay is "will the
   new one be better?", and the payoff is the old one next to the new one. The literal "attempt 1 vs attempt 50"
   montage is rare and small, so this is not that.

   What the creator gives:
     - the FIRST item they add: the old piece (a photo, or a clip, maybe of them holding it and talking)
     - then the clips of making it again; the last item is the new result (a photo or the clip that ends on it)
     - typed line 1: the opening line ("My first cake, 2019"); line 2 (optional): their closing line ("Part 2
       tomorrow"); lines 3 and 4 (optional): a small tag for the old one and the new one ("2019", "Now")
   What it makes: the old piece opens with line 1; the making plays sped up where nobody talks (the talking stays at
   normal speed, with calm captions); the end puts the old one and the new one side by side (or back to back).
   Nothing is written that the creator didn't type or say: no years, no counts, no "before/after" of its own.
   No AI call (free). Everything is plain clips, overlays and texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp || ((v, a, b) => Math.min(b, Math.max(a, v)));

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", SERIF = "Cormorant Garamond";
    const PAD = 96;                  // clear of the feed's side buttons
    const MAX_ITEMS = 24, MAX_LINE = 70, MAX_TAG = 24;
    const SPEED_MAX = 8;             // the fastest a silent part is played
    const TALK_MAX = 60;             // seconds of talking kept at normal speed, at most
    const OLD_TALK_MAX = 9;          // the old clip's own talking, at most (it is the hook, it must be short)
    const MSG_NONE = "Add your old piece first (a photo or a clip), then the clips of making it again.";
    const MSG_ONE = "This template puts your old piece next to the new one, so it needs at least two things: your old piece first (a photo or a clip), then a clip of making it again or the new result. Add one more, then try again.";
    const MSG_LINE = "Type one short line about your old piece, like \"My first cake, 2019\" or \"Remaking my most embarrassing cake\", then try again. (Or talk in your first clip and the captions carry it.)";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // one line, or two balanced lines, as big as fits between `min` and `px`
    function wrap2(s, px, maxW, min, weight, font) {
      const wd = (x, z) => widthOf(x, z, weight, font), words = String(s).split(" ");
      for (let z = px; z >= min; z -= 2) {
        if (wd(s, z) <= maxW) return { lines: [s], px: z };
        let best = null;
        for (let k = 1; k < words.length; k++) {
          const a = words.slice(0, k).join(" "), b = words.slice(k).join(" "), m = Math.max(wd(a, z), wd(b, z));
          if (m <= maxW && (!best || m < best.m)) best = { m: m, lines: [a, b] };
        }
        if (best) return { lines: best.lines, px: z };
      }
      // three lines at the smallest size, as a last resort
      const L = []; let cur = "";
      words.forEach((w) => { const t = cur ? cur + " " + w : w; if (!cur || wd(t, min) <= maxW) cur = t; else { L.push(cur); cur = w; } });
      if (cur) L.push(cur);
      return { lines: L, px: min };
    }
    // the creator's line exactly as typed (spaces tidied); nothing past n letters, cut at a word
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
    }

    /* Real talking, not a song and not the transcriber guessing at silence: 6+ words, said at a talking pace over the
       stretch where they are said, and not repeating like lyrics (the shared check's score when the app has it). */
    function lyrics(words) {
      if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words);
      return 0;
    }
    function talks(words) {
      const w = (words || []).filter((x) => String(x.w || "").trim() && x.e > x.s);
      if (w.length < 6) return false;
      const span = Math.max(1, w[w.length - 1].e - w[0].s);
      return w.length / span >= 1.2 && lyrics(w) < 0.5;
    }
    // the stretches where words are said: words closer than `join` seconds are one stretch, a little room each side
    function talkSpans(words, dur, join) {
      const out = [];
      (words || []).forEach((w) => {
        if (!(w.e > w.s) || w.s >= dur) return;
        const a = Math.max(0, w.s - 0.15), b = Math.min(dur, w.e + 0.3);
        const L = out[out.length - 1];
        if (L && a - L.e <= join) L.e = Math.max(L.e, b); else out.push({ s: a, e: b });
      });
      return out;
    }

    /* The looks. Each is copied from one real video (ref), or made plain. Seconds are on screen.
       open:  old = the old piece first (the real ones) / new = a flash of the new result, then the old one / work = the
              making first, the old piece held back for the end
       old:   how long the old piece opens (a photo; a clip plays this much of its start, or its talking)
       proc:  seconds the making may take when nobody talks (each silent clip sped up to fit, at most 8x)
       gap:   how long a silence between talking becomes (sped up); photo: a photo in the making
       hold:  the new result held at normal speed
       end:   split = old left, new right / stack = old on top, new under / flip = back to the old one, then the new
              held again / hold = the new one held, nothing more / cliff = no result yet: ends on the making and the
              creator's closing line (a part 1) / reveal = the old one shown last, then side by side
       z:     how long the split or stack stays; line: where line 1 sits and how it looks (top / low / serif / centre)
       lineOn: old = over the old piece / open = the first `lineFor` seconds / all = the whole video
       tags:  show typed lines 3 and 4 as small tags on the old and the new; inset: the old piece stays small in a
              corner while it is remade; cap/capY: calm captions when the creator talks */
    const FORMATS = [
      { id: "side-by-side", name: "Side by side", ref: "https://www.tiktok.com/@sideserfcakes/video/7655782177241697567",
        open: "old", old: 2.8, proc: 14, gap: 1.2, photo: 1.2, hold: 2.6, end: "split", z: 3.2, line: "low", lineOn: "old", tags: true, cap: "minimal", capY: 0.8 },
      { id: "back-to-back", name: "Back to back", ref: "https://www.tiktok.com/@sideserfcakes/video/7655782177241697567",
        open: "old", old: 2.8, proc: 14, gap: 1.2, photo: 1.2, hold: 2.2, end: "flip", z: 3, line: "low", lineOn: "old", tags: true, cap: "minimal", capY: 0.8 },
      { id: "part-two", name: "Part 2 title", ref: "https://www.tiktok.com/@sideserfcakes/video/7676115829414579486",
        open: "old", old: 2.4, proc: 16, gap: 1.2, photo: 1.2, hold: 2.6, end: "split", z: 3, line: "top", lineOn: "open", lineFor: 4.2, tags: true, cap: "classic", capY: 0.82 },
      { id: "cliffhanger", name: "To be continued", ref: "https://www.tiktok.com/@sideserfcakes/video/7675482180042231071",
        open: "old", old: 2.6, proc: 16, gap: 1.2, photo: 1.2, hold: 0, end: "cliff", z: 0, line: "top", lineOn: "open", lineFor: 4.2, tags: false, cap: "classic", capY: 0.82 },
      { id: "calm-story", name: "Calm story", ref: "https://www.tiktok.com/@bysofiay/video/7667357546864266526",
        open: "old", old: 3.6, proc: 24, gap: 1.8, photo: 1.8, hold: 3.6, end: "hold", z: 0, line: "serif", lineOn: "old", tags: false, cap: "minimal", capY: 0.56 },
      { id: "old-last", name: "Old one last", ref: "https://www.tiktok.com/@drewpow/video/7371611637725416747",
        open: "work", old: 1.8, proc: 14, gap: 1.2, photo: 1.2, hold: 2.4, end: "reveal", z: 2.8, line: "top", lineOn: "open", lineFor: 3.4, tags: true, cap: "minimal", capY: 0.8 },
      { id: "new-first", name: "New one first", ref: "https://www.tiktok.com/@monetmcmichael/video/7507758578317413663",
        open: "new", old: 2.4, proc: 14, gap: 1.2, photo: 1.2, hold: 2.4, end: "split", z: 3, line: "low", lineOn: "open", lineFor: 3.4, tags: true, cap: "minimal", capY: 0.8 },
      { id: "sketch", name: "Sketch to finished", ref: "https://www.tiktok.com/@joeando/video/7630512603139296542",
        open: "old", old: 1.6, proc: 6, gap: 1, photo: 0.9, hold: 3, end: "flip", z: 2.4, line: "centre", lineOn: "old", tags: true, tagsMid: true, cap: "minimal", capY: 0.8 },
      { id: "trainer", name: "Learner, then trained", ref: "https://www.tiktok.com/@barista.basics/video/7436620816307080456",
        open: "old", old: 3.4, proc: 12, gap: 1.6, photo: 1.4, hold: 3.4, end: "hold", z: 0, line: "top", lineOn: "old", tags: false, cap: "minimal", capY: 0.74 },
      { id: "stacked", name: "Stacked ending", ref: "made",
        open: "old", old: 2.6, proc: 12, gap: 1.2, photo: 1.2, hold: 2.2, end: "stack", z: 3.2, line: "low", lineOn: "old", tags: true, cap: "minimal", capY: 0.8 },
      { id: "quick", name: "Quick remake", ref: "https://www.tiktok.com/@lesbeancoffeee/video/7605338040533306646",
        open: "old", old: 2, proc: 7, gap: 0.8, photo: 0.8, hold: 2, end: "split", z: 2.6, line: "low", lineOn: "all", tags: true, cap: "minimal", capY: 0.8 },
      { id: "old-corner", name: "Old one in the corner", ref: "https://www.tiktok.com/@mieszczuchynawsi/video/7387516078609698080",
        open: "old", old: 2.6, proc: 14, gap: 1.2, photo: 1.2, hold: 2.4, end: "split", z: 3, line: "low", lineOn: "old", tags: true, inset: true, cap: "minimal", capY: 0.8 }
    ];

    T.add({
      id: "progress-remake", name: "I remade my first one", lane: "change", look: "talk",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "Your old piece opens the video with your line, then you make it again: the quiet parts go by fast, and if you talk, it stays at normal speed with captions. The end puts the old one next to the new one. Add the old one first. Only what you type or say goes on screen.",
      steps: ["Add your old piece first (a photo or a clip), then the clips of making it again, the new result last", "Type your opening line, like \"My first cake, 2019\" (and a closing line if you like)", "Ethlenos speeds up the quiet parts and ends on old vs new. You can change any of it after"],
      needs: [
        { id: "two", say: "Your old piece and at least one clip or photo of the new one", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 2 },
        { id: "order", say: "Add the old piece FIRST: the first thing you add opens the video. Add the new result last", tip: true },
        { id: "talk", say: "Talking is optional: if you talk in your first clip, it stays at normal speed with captions", tip: true },
        { id: "len", say: "Each video at least 1 second", check: (m) => m.every((x) => x.type !== "video" || x.duration >= 1), wait: (m) => m.some((x) => x.type === "video" && !x.duration) },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your opening line", what: "lines", placeholder: "My first cake, 2019\nPart 2 tomorrow\n2019\nNow", min: 0, max: 4, maxLen: MAX_LINE, open: true,
        note: "Line 1 opens the video over your old piece. Line 2 (optional) closes it, like \"Part 2 tomorrow\". Lines 3 and 4 (optional) are small tags for the old one and the new one at the end. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/p07.mp4",
      poster: "next/at/p07.jpg",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        if (media.length < 2) throw new Error(MSG_ONE);
        let dropped = 0;
        if (media.length > MAX_ITEMS) {   // the old one, the result and an even spread of the making
          const keep = [media[0]], rest = media.slice(1), k = MAX_ITEMS - 1;
          for (let i = 0; i < k; i++) keep.push(rest[Math.round((i * (rest.length - 1)) / (k - 1))]);
          dropped = media.length - MAX_ITEMS; media = keep;
        }
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => tidy(x, MAX_LINE)) : [];
        const line1 = typed[0] || "", line2 = typed[1] || "";
        const tagOld = tidy(typed[2] || "", MAX_TAG), tagNew = tidy(typed[3] || "", MAX_TAG);

        // who talks: the app transcribes the first video added (speech "maybe"); only real talking counts
        const spokenM = media.find((m) => m.type === "video") || null;
        const talk = !!spokenM && talks(words);
        if (!line1 && !talk) throw new Error(MSG_LINE);

        const old = media[0], rest = media.slice(1);
        // an old clip that talks is the hook itself: it opens the video whatever the look (its words would land at the end)
        if (F.open !== "old" && talk && old === spokenM) { F.open = "old"; if (F.end === "reveal") F.end = "split"; }
        const cliff = F.end === "cliff";
        const result = cliff ? null : rest[rest.length - 1];
        const work = rest;   // the making: every item after the old one (the result's clip plays its making too)

        const clips = [];
        const marks = {};    // where things land on the timeline
        let t = 0;
        const push = (c, len) => { clips.push(c); t += len; return len; };
        // a video part at a speed; muted when sped up (no chipmunk sound), the clip's sound kept at normal speed
        const part = (m, a, b, sp) => {
          sp = clamp(sp || 1, 1, SPEED_MAX);
          if (!(b - a >= 0.08)) return 0;   // nothing worth a clip
          const c = { mediaId: m.id, in: a, out: b };
          if (sp > 1.02) { c.speed = +sp.toFixed(3); c.muted = true; }
          return push(c, (b - a) / sp);
        };
        const photo = (m, d, kf) => push(Object.assign({ mediaId: m.id, dur: d }, kf ? { zoom: 1, kf: { zoom: [[0, 1, "linear"], [d, 1.05, "linear"]] } } : {}), d);

        // the old piece: a photo for F.old seconds, or the start of its clip (its talking, when it talks, kept tight)
        const putOld = (d) => {
          const s0 = t;
          if (old.type === "image") photo(old, d, true);
          else if (talk && old === spokenM) {
            let left = OLD_TALK_MAX;
            const sp = talkSpans(words, old.duration, 0.6);
            for (const x of sp) { if (left <= 0.3) break; const b = Math.min(x.e, x.s + left); if (marks.oldIn == null) marks.oldIn = x.s; part(old, x.s, b, 1); left -= b - x.s; }
            if (t - s0 < 0.5) part(old, 0, Math.min(old.duration, d), 1);
          } else {
            part(old, 0, Math.min(old.duration, d), 1);
          }
          return { s: s0, e: t };
        };

        // the making: talking at normal speed, silences squeezed; silent clips share F.proc seconds
        const silentVids = work.filter((m) => m.type === "video" && !(talk && m === spokenM));
        const photos = work.filter((m) => m.type === "image" && m !== result);
        const SPLIT = F.end === "split" || F.end === "stack" || F.end === "reveal";
        const reserve = SPLIT ? F.z : 0;   // the split plays the result clip's last seconds; the hold comes just before
        const holdTail = (m) => (m === result && m.type === "video" ? Math.min(F.hold + reserve, m.duration * 0.7) : 0);
        const budget = Math.max(2, F.proc - photos.length * F.photo);
        const per = silentVids.length ? Math.max(0.9, budget / silentVids.length) : 0;
        let talked = 0;
        const putWork = () => {
          const s0 = t;
          work.forEach((m) => {
            if (m.type === "image") { if (m !== result) photo(m, F.photo, false); return; }
            const tail = holdTail(m), D = m.duration - tail;
            if (D < 0.3) return;
            if (talk && m === spokenM) {
              // spoken stretches at 1x (to TALK_MAX), the silences between them sped up to about F.gap seconds
              const sp = talkSpans(words, D, 1.2);
              let at = 0;
              const gapTo = (b) => {
                const g = b - at;
                if (g <= 0.05) return;
                if (g <= 1.2) { part(m, at, b, 1); return; }
                let speed = clamp(g / F.gap, 2, SPEED_MAX), a = at;
                if (g / speed > F.gap * 2) { const keep = F.gap * 2 * speed; a = at + (g - keep) / 2; b = a + keep; }
                part(m, a, b, speed);
              };
              for (const x of sp) {
                if (talked >= TALK_MAX) break;
                gapTo(x.s);
                const b = Math.min(x.e, x.s + (TALK_MAX - talked));
                part(m, x.s, b, 1); talked += b - x.s; at = b;
              }
              if (talked < TALK_MAX) gapTo(D);
              return;
            }
            // a silent clip: sped up to fit its share (at least 2x when it is longer than 3 s, so the making reads as
            // a timelapse); a very long one plays its middle at the top speed. The result's own clip keeps only a short
            // run-up to its hold, and none when there is little of it.
            let want = per;
            if (m === result && silentVids.length > 1) { if (D < 1.5) return; want = Math.min(per, 2.4); }
            const sp = clamp(D / want, D > 3 ? 2 : 1, SPEED_MAX);
            if (D / sp > want + 0.05) { const keep = want * SPEED_MAX, a = (D - keep) / 2; part(m, a, a + keep, SPEED_MAX); }
            else part(m, 0, D, sp);
          });
          return { s: s0, e: t };
        };

        // the new result held at normal speed: a photo, or the last seconds of its clip
        const putResult = (d, push2, cut, again) => {
          if (!result) return null;
          const s0 = t;
          if (result.type === "image") photo(result, d, true);   // a still result always drifts in a little
          else {
            // never earlier than where its run-up stopped (no jump back), unless it is shown again on purpose (flash, flip)
            const D = result.duration, end = Math.max(D * 0.3, D - (cut || 0)), from = again ? 0 : D - holdTail(result);
            const a = Math.max(0, from, end - d), len = end - a;
            if (part(result, a, end, 1) && push2) Object.assign(clips[clips.length - 1], { zoom: 1, kf: { zoom: [[0, 1, "linear"], [len, 1.05, "linear"]] } });
          }
          return { s: s0, e: t };
        };

        // 1) the order
        if (F.open === "new" && result) {
          marks.flash = putResult(1.2, false, 0, true);
          marks.old = putOld(F.old);
          marks.work = putWork();
          marks.result = putResult(F.hold, false, reserve);
        } else if (F.open === "work") {
          marks.work = putWork();
          marks.result = putResult(F.hold, false, 0);
          marks.old = putOld(F.old);
        } else {
          marks.old = putOld(F.old);
          marks.work = putWork();
          if (result) marks.result = putResult(F.hold, F.end === "hold", reserve);
        }
        // 2) the ending
        const broll = [];
        let endZ = null;
        if (result && (F.end === "split" || F.end === "stack" || F.end === "reveal")) {
          // under the two halves the new result keeps playing (or holds), so the frame is never empty
          const s0 = t, Z = F.z;
          if (result.type === "image") photo(result, Z, false);
          else {
            const D = result.duration;
            // old-last plays the result again from where its hold began; the others continue right after the hold
            if (D >= Z) part(result, D - Z, D, 1);
            else { const sp = Math.max(0.5, D / Z); push({ mediaId: result.id, in: 0, out: D, speed: +sp.toFixed(3), muted: true }, D / sp); }
          }
          endZ = { s: s0, e: t };
          const stack = F.end === "stack";
          const cell = stack ? { w: 1, h: 0.5 } : { w: 0.5, h: 1 };
          const at = (m, k) => Object.assign({ mediaId: m.id, start: s0, dur: t - s0, x: stack ? 0.5 : (k ? 0.75 : 0.25), y: stack ? (k ? 0.75 : 0.25) : 0.5,
            scale: cell.w, cell: cell, shape: "square", name: k ? "the new one" : "the old one" },
            m.type === "video" ? { in: k ? Math.max(0, m.duration - Math.min(m.duration, t - s0)) : (marks.oldIn || 0) } : {});
          broll.push(at(old, 0), at(result, 1));
        } else if (result && F.end === "flip") {
          // back to the old one for a moment, then the new one held again
          const s0 = t;
          if (old.type === "image") photo(old, 1.2, false); else part(old, 0, Math.min(old.duration, 1.2), 1);
          marks.flipOld = { s: s0, e: t };
          marks.flipNew = putResult(F.z, true, 0, true);
        }

        // the old piece stays small in a corner while it is made again
        if (F.inset && marks.work && marks.work.e - marks.work.s > 1) {
          broll.push(Object.assign({ mediaId: old.id, start: marks.work.s, dur: marks.work.e - marks.work.s, x: 0.8, y: 0.15, scale: 0.28, shape: "square", name: "the old one, small" },
            old.type === "video" ? { in: 0 } : {}));
        }
        const len = t;

        // 3) the words: only the creator's
        const texts = [];
        const LS = { top: { px: 58, min: 38, w: 700, y: 300 }, low: { px: 56, min: 36, w: 700, y: 1400 }, serif: { px: 64, min: 40, w: 500, y: 940, font: SERIF },
          centre: { px: 50, min: 34, w: 600, y: 960 } }[F.line] || { px: 56, min: 36, w: 700, y: 1400 };
        // with captions low, a low line goes up out of their way
        const lineY = talk && Math.abs(LS.y / FH - F.capY) < 0.16 ? 300 : LS.y;
        if (line1) {
          let s = 0, e = len;
          if (F.lineOn === "old" && marks.old) { s = F.open === "old" ? 0 : marks.old.s; e = marks.old.e; }
          else if (F.lineOn === "open") e = Math.min(len, F.lineFor || 3.4);
          if (F.open === "new" && F.lineOn === "old") s = 0;   // from frame 1 always
          if (F.open !== "old" && s > 0) s = 0;
          e = Math.max(e, Math.min(len, 2.2));                  // never shorter than a read
          const W2 = wrap2(line1, LS.px, FW - 2 * PAD, LS.min, LS.w, LS.font);
          texts.push(text({ text: W2.lines.join("\n"), start: s, dur: Math.max(0.5, e - s - 0.02), size: U(W2.px), weight: LS.w, font: LS.font || FONT,
            y: lineY / FH, animOut: e < len - 0.1 ? "fade" : null, animOutLen: 0.25 },
            F.line === "serif" ? { shOpacity: 0.45 } : {}));
        }
        // small tags (typed lines 3 and 4): on each half of the split, or over the old one and the new one
        const tag = (s, at, dur, x, y) => {
          if (!s || dur <= 0.2) return;
          const px = wrap2(s, 48, x === 0.5 ? FW - 2 * PAD : 440, 30, 700).px;
          texts.push(text({ text: s, start: at, dur: dur, size: U(px), weight: 700, x: x, y: y }));
        };
        if (F.tags) {
          const ty = F.tagsMid ? 0.5 : 0.24;
          if (endZ) {
            const Z = endZ.e - endZ.s;
            if (F.end === "stack") { tag(tagOld, endZ.s, Z, 0.5, 0.08); tag(tagNew, endZ.s, Z, 0.5, 0.56); }
            else { tag(tagOld, endZ.s, Z, 0.25, 0.2); tag(tagNew, endZ.s, Z, 0.75, 0.2); }
          }
          if (marks.flipOld) { tag(tagOld, marks.flipOld.s, marks.flipOld.e - marks.flipOld.s - 0.02, 0.5, ty); tag(tagNew, marks.flipNew.s, marks.flipNew.e - marks.flipNew.s, 0.5, ty); }
          if (F.tagsMid && marks.old && !(F.lineOn === "old" && line1)) tag(tagOld, marks.old.s, marks.old.e - marks.old.s - 0.02, 0.5, ty);
          if (F.end === "reveal" && marks.old) tag(tagOld, marks.old.s, marks.old.e - marks.old.s - 0.02, 0.5, ty);
        }
        // the creator's closing line over the last seconds (the part 2 ask, their booking line)
        if (line2) {
          const d = Math.min(cliff ? 3.2 : 2.8, len * 0.4), at = len - d;
          const W2 = wrap2(line2, 50, FW - 2 * PAD - 60, 32, 600);
          const y = cliff ? 0.56 : (talk ? 0.66 : 0.8);
          texts.push(text({ text: W2.lines.join("\n"), start: at, dur: d, size: U(W2.px), weight: 600, y: y,
            shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.94, boxRadius: 0.35, color: "#141418", animIn: "fade", animInLen: 0.3 }));
        }
        // the cliffhanger lingers a little on its last clip so the closing line can be read
        if (cliff && clips.length) clips[clips.length - 1].fadeOut = 0.4;

        const sped = clips.filter((c) => c.speed > 1.02).length;
        return {
          clips: clips,
          texts: texts,
          broll: broll.length ? broll : undefined,
          overlays: [],
          sfx: [],
          captions: talk ? { style: opt.capStyle || F.cap, y: F.capY } : undefined,
          // a song under it as in the song-only references; quiet under talking (the creator can swap or remove it)
          music: { query: talk ? "soft piano" : "warm acoustic", gain: talk ? 0.18 : 0.6 },
          summary: (F.open === "work" ? "The remake first, the old piece last, " : F.open === "new" ? "A glimpse of the new one, then the old piece, " : "Old piece first, ") + work.length + " item" + (work.length === 1 ? "" : "s") + " of the remake" + (sped ? " (" + sped + " part" + (sped === 1 ? "" : "s") + " sped up)" : "") +
            (talk ? ", your talking kept with captions" : "") + (line1 ? ", line \"" + line1 + "\"" : "") + (line2 ? ", closing \"" + line2 + "\"" : "") +
            (dropped ? "; " + dropped + " left out to keep it short" : "") + ", " + len.toFixed(1) + " s, look " + F.id + "."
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
