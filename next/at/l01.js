/* ═══════════════════════════════════════════════════════════
   next/at/l01.js: POV line over the real day (auto template life-pov-line)
   Made from the wave-3 reach research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RC.md,
   "13. POV line over the real day"). Folder: examples/wave3/L01-pov-line. Goal: follows (brand story: the viewer
   follows the people behind the place, it doesn't sell one thing).

   The real ones (a bakery's opening day at 5.6M, a cookie business at 353K, a nail salon's joke line at 223K) are one
   small typed line ("pov: opening my dream bakery in the city", "POV: you've birthed your own nail tech") over the real
   day with a song, and nothing else: no captions, no headings. The first frame is the striking one (the queue, the
   owner's face, the room), the cuts are quick, and the end is a wide or busy shot, sometimes with a typed end line
   ("12:45am… thank you for making my dreams come true").
     - the clips, in the order added, are the day: the first is the hook, the last is the payoff (the wide, the busy
       room, the late night). Photos can go between them
     - text: only what the creator types. Line 1 is the POV line, shown exactly as typed (empty: no line). With two
       lines or more, the LAST line is the end line (on the last clip); lines in between are small stamps ("6:00am",
       "10am - 3pm service"), one per clip in order, shown in the looks that have them
     - a song from the free library (the room faint under it), or the room's own sound in one look
   Nothing is transcribed (the footage is music or room sound) and no AI is asked: it is free.
   Everything is plain editor clips and texts, so all of it can be changed by hand after.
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
    const FONT = "Inter", SERIF = "DM Serif Display", INK = "#141418";
    const PAD = 96;                     // clear of the feed's side buttons
    const MAX_CLIPS = 14, MIN_CLIPS = 3, MAX_LINE = 180, MAX_STAMP = 40;
    const BUDGET = 46;                  // seconds: the real ones that do this well run 20 to 45 s of footage
    const MSG_NONE = "Add your clips first: the real day, in order, with the most striking moment first.";
    const MSG_FEW = "This needs a few moments of the day: add at least 3 clips (the first one striking, the last one wide or busy), then try again.";
    const MSG_PHOTOS = "This template plays your day as clips, so it needs at least one video. Add your clips (photos can go between them), then try again.";
    const MSG_SHORT = "Your clips are too short to show. Film a few seconds of each moment, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 600) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // the creator's own line, tidied only (spaces, stray dashes); never reworded; cut at a space when too long
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—•*]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.5) s = s.slice(0, sp); }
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
      // a single word wider than the frame even at min: it gets the size that fits it
      let z = min;
      words.forEach((x) => { while (z > 12 && widthOf(x, z, weight, font) > maxW) z -= 2; });
      return { lines: greedy(maxW, z), px: z };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 600, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.6, shBlur: 0.35, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }, o);
    }

    /* The line's styles (each from one real video):
         small = small white lines in the middle (the 5.6M bakery)
         lower = small bold white lines low in the middle (the 353K cookie one)
         held  = bigger bold white with a thin outline, a little under the middle (the 223K salon joke line)
         low   = the same in the lower third, so faces up top stay clear
         top   = a small serif line near the top
         box   = black words in a white box, upper middle */
    const STYLE = {
      small: { px: 52, min: 36, maxW: 720, weight: 600, lines: 4, y: 960 },
      lower: { px: 48, min: 34, maxW: 680, weight: 700, lines: 4, y: 1480 },
      held: { px: 60, min: 38, maxW: 820, weight: 700, lines: 4, y: 1150, strokeW: 0.05 },
      low: { px: 56, min: 36, maxW: 820, weight: 700, lines: 4, y: 1380, strokeW: 0.05 },
      top: { px: 50, min: 34, maxW: 800, weight: 400, lines: 3, y: 330, font: SERIF },
      box: { px: 48, min: 32, maxW: 760, weight: 700, lines: 4, y: 470, box: true }
    };

    /* The looks. Each copies one real video (ref).
       first / per / last: seconds of the hook clip, of each middle clip, of the payoff clip (photos hold at most 3 s)
       line: the line's style; hold: "all" (the whole video), "first" (only the first clip), or seconds from 0 s
       stamps: the in-between lines as small stamps, one per clip; end: "line" (the end line over the last clip) /
       "card" (the last clip fades to black under it, a thank-you card) / "turn" (the end line takes over from the line
       at the middle of the video and holds to the end); whip: a whip-pan cut (a whoosh and a fast slide) after the
       first clip; push: a slow push-in on the last clip; sound: music / room */
    const FORMATS = [
      { id: "queue-open", name: "Queue open", ref: "https://www.tiktok.com/@cherrysgoods/video/7528530535908510984",
        first: 3.4, per: 2.2, last: 4.2, line: "small", hold: 3.2, stamps: false, end: "line", sound: "music", music: "warm happy acoustic" },
      { id: "gasp-whip", name: "Gasp and whip", ref: "https://www.tiktok.com/@brookibakehouse/video/7669765484622974226",
        first: 2.4, per: 2.6, last: 4.4, line: "lower", hold: "first", stamps: false, end: "line", whip: true, push: true, sound: "music", music: "upbeat indie" },
      { id: "held-joke", name: "Held joke line", ref: "https://www.tiktok.com/@1015aesthetics/video/7624633979681000726",
        first: 3.4, per: 3.4, last: 3.8, line: "held", hold: "all", stamps: false, end: "none", sound: "music", music: "playful pop" },
      { id: "line-low", name: "Line at the bottom", ref: "https://www.tiktok.com/@1015aesthetics/video/7624633979681000726",
        first: 3.0, per: 3.0, last: 3.6, line: "low", hold: "all", stamps: false, end: "none", sound: "music", music: "soft pop" },
      { id: "time-stamps", name: "Time stamps", ref: "https://www.tiktok.com/@cherrysgoods/video/7528530535908510984",
        first: 3.4, per: 2.8, last: 4.2, line: "small", hold: 3.2, stamps: true, end: "line", sound: "music", music: "warm happy acoustic" },
      { id: "thank-you", name: "Thank-you close", ref: "https://www.tiktok.com/@cherrysgoods/video/7528530535908510984",
        first: 3.2, per: 2.4, last: 5.2, line: "small", hold: 3.0, stamps: false, end: "card", sound: "music", music: "gentle piano" },
      { id: "empty-full", name: "Empty to full", ref: "https://www.tiktok.com/@brookibakehouse/video/7669765484622974226",
        first: 3.4, per: 1.7, last: 4.8, line: "lower", hold: "first", stamps: false, end: "line", push: true, sound: "music", music: "building indie" },
      { id: "top-serif", name: "Serif line, room sound", ref: "https://www.tiktok.com/@shopgirlscrew/video/7359004106851224878",
        first: 3.2, per: 3.2, last: 4.0, line: "top", hold: "all", stamps: false, end: "none", sound: "room" },
      { id: "joke-box", name: "Joke line in a box", ref: "https://www.tiktok.com/@brookibakehouse/video/7669765484622974226",
        first: 3.0, per: 2.6, last: 3.8, line: "box", hold: "all", stamps: false, end: "none", sound: "music", music: "playful acoustic" },
      { id: "turn", name: "Line that turns", ref: "https://www.tiktok.com/@brookibakehouse/video/7669765484622974226",
        first: 3.0, per: 2.6, last: 4.4, line: "held", hold: "all", stamps: false, end: "turn", push: true, sound: "music", music: "emotional piano" }
    ];

    T.add({
      id: "life-pov-line", name: "POV line over the day", lane: "life", look: "rank",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "One line you type over the real day: your clips play in order to a song (or the room's own sound), with your words and nothing added. Type an end line too if you want one on the last clip.",
      steps: ["Film the real day in short clips: the most striking moment first (the queue, your face, the room), a wide or busy shot last", "Type your line (\"pov: …\"), and an end line if you want one", "Ethlenos lines the clips up (to a song in most looks) with your line over them. You can change any of it after"],
      needs: [
        { id: "clips", say: "3 clips or more, in order: the most striking one first, a wide or busy one last (5 to 10 works best)", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= MIN_CLIPS },
        { id: "video", say: "At least one video (photos can go between them)", check: (m) => m.some((x) => x.type === "video") },
        { id: "film", say: "No talking needed. Ask anyone you film before you post", tip: true },
        { id: "max", say: "Up to 14 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your line", what: "line", placeholder: "pov: opening my own bakery\n6:00am\n10am - 3pm service\nthank you for coming", min: 0, max: 10, maxLen: MAX_LINE, open: true,
        note: "Line 1 is your line, shown exactly as you type it. With more lines, your last line is the end line on the last clip; any lines between are small stamps (a time, a moment), one per clip in order, shown in the looks that have them. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/l01.mp4?v=w3b",
      poster: "next/at/l01.jpg?v=w3b",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0.3)));
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        if (!all.length) throw new Error(MSG_NONE);
        if (!all.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_SHORT);
        if (media.length < MIN_CLIPS) throw new Error(all.length >= MIN_CLIPS ? MSG_SHORT : MSG_FEW);
        let dropped = 0;
        if (media.length > MAX_CLIPS) {   // the hook, the payoff, and an even spread of the day between
          const keep = [media[0]], mid = media.slice(1, -1), k = MAX_CLIPS - 2;
          for (let i = 0; i < k; i++) keep.push(mid[Math.round((i * (mid.length - 1)) / Math.max(1, k - 1))]);
          keep.push(media[media.length - 1]);
          dropped = media.length - MAX_CLIPS; media = keep;
        }
        const n = media.length;

        // 1) the typed lines: the line, the stamps between, the end line (the last one)
        const raw = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)) : [];
        const line = tidy(raw[0], MAX_LINE);
        const rest = raw.slice(1).map((x, i, a) => tidy(x, i === a.length - 1 ? MAX_LINE : MAX_STAMP)).filter(Boolean);
        const endLine = rest.length ? rest[rest.length - 1] : "";
        const stamps = rest.slice(0, -1);

        // 2) how long each clip plays: the look's pace, the whole kept under the budget
        const isImg = (m) => m.type === "image";
        const want = media.map((m, i) => (i === 0 ? F.first : i === n - 1 ? F.last : F.per));
        media.forEach((m, i) => { if (isImg(m)) want[i] = Math.min(want[i], i === n - 1 ? 3.6 : 3.0); });
        let sum = want.reduce((a, b) => a + b, 0);
        if (sum > BUDGET && n > 2) {
          const ends = want[0] + want[n - 1], k = clamp((BUDGET - ends) / Math.max(0.1, sum - ends), 0.3, 1);
          for (let i = 1; i < n - 1; i++) want[i] = Math.max(1.2, want[i] * k);
        }
        const clips = [], spans = [];
        let t = 0;
        const vol = F.sound === "music" ? 0.25 : 1;
        media.forEach((m, i) => {
          let len = want[i], c;
          const last = i === n - 1;
          if (isImg(m)) {
            c = { mediaId: m.id, dur: len, kf: { zoom: [[0, 1, "linear"], [len, 1.05, "linear"]] } };
          } else {
            const D = +m.duration;
            len = Math.min(len, D - 0.05);
            if (len < 0.3) return;
            // the hook from its start (the striking first frame); the payoff toward its end; the rest from a little before the middle
            const slack = Math.max(0, D - 0.05 - len);
            const s = i === 0 ? Math.min(0.1, slack) : last ? slack * 0.7 : slack * 0.4;
            c = { mediaId: m.id, in: +s.toFixed(3), out: +(s + len).toFixed(3), volume: vol };
            if (last && F.push) c.kf = { zoom: [[0, 1, "linear"], [len, 1.07, "linear"]] };
          }
          if (last && F.end === "card" && endLine) c.fadeOut = Math.min(1.4, len * 0.4);
          clips.push(c);
          spans.push({ i: i, s: t, e: t + len, m: m });
          t += len;
        });
        if (spans.length < 2) throw new Error(MSG_SHORT);
        const len = t;
        // the whip: the first clip slides out fast at its end, the next slides in (a whoosh on the cut)
        const sfx = [];
        if (F.whip && spans.length >= 2) {
          const c0 = clips[0], c1 = clips[1], l0 = spans[0].e - spans[0].s, w = Math.min(0.28, l0 * 0.2);
          const k0 = Object.assign({}, c0.kf || {}), k1 = Object.assign({}, c1.kf || {});
          k0.tx = [[0, 0, "linear"], [l0 - w, 0, "in"], [l0, -0.9, "linear"]];
          k0.zoom = [[0, 1, "linear"], [l0 - w, 1, "in"], [l0, 1.25, "linear"]];
          k1.tx = [[0, 0.9, "out"], [w, 0, "linear"]];
          if (!k1.zoom) k1.zoom = [[0, 1.25, "out"], [w, 1, "linear"]];
          c0.kf = k0; c1.kf = k1;
          sfx.push({ name: "whoosh", start: +Math.max(0, spans[1].s - 0.2).toFixed(3), gain: 0.5 });
        }

        // 3) the words: the line at 0 s (the hook), the stamps, the end line
        const texts = [];
        const S = STYLE[F.line] || STYLE.small;
        const W = FW - 2 * PAD;
        function lineText(s, start, dur, extra) {
          const A1 = wrapN(s, S.px, Math.min(S.maxW, W), S.min, S.weight, S.lines, S.font);
          const y = (S.y + (A1.lines.length - 1) * A1.px * 0.55) / FH;
          const o2 = { text: A1.lines.join("\n"), start: +start.toFixed(3), dur: +dur.toFixed(3), size: U(A1.px), weight: S.weight, lineH: 1.14, y: y };
          if (S.font) o2.font = S.font;
          if (S.strokeW) Object.assign(o2, { strokeW: S.strokeW, shOpacity: 0.7, shBlur: 0.4 });
          if (S.box) Object.assign(o2, { color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.22 });
          texts.push(text(Object.assign(o2, extra || {})));
        }
        let lineEnd = 0;
        const turnAt = F.end === "turn" && endLine ? spans[Math.max(1, Math.floor(spans.length / 2))].s : null;
        if (line) {
          let d = F.hold === "all" ? len : F.hold === "first" ? spans[0].e - spans[0].s : Math.min(+F.hold || 3, len - 0.4);
          // never shorter than it takes to read (a long line on a short first clip runs into the next one)
          if (F.hold !== "all") d = Math.max(d, clamp(1.4 + line.length * 0.04, 2.4, 4.6));
          if (turnAt != null) d = turnAt;
          if (endLine && (F.end === "line" || F.end === "card") && F.hold !== "all") d = Math.min(d, Math.max(spans[0].e - spans[0].s, spans[spans.length - 1].s - 0.2));
          if (F.end === "line" && endLine && F.hold === "all") d = Math.min(d, spans[spans.length - 1].s);
          d = Math.max(0.8, Math.min(d, len));
          lineText(line, 0, d, F.hold === "all" && turnAt == null && !(F.end === "line" && endLine) ? { animOut: null } : {});
          lineEnd = d;
        }
        // the stamps: one per middle clip, in order (never while the line is up)
        let placed = 0;
        const slots = spans.slice(1, -1).filter((sp) => sp.e - Math.max(sp.s + 0.15, lineEnd + 0.15) >= 0.9);
        if (F.stamps && stamps.length && slots.length) {
          const m = Math.min(stamps.length, slots.length);
          for (let k = 0; k < m; k++) {
            const sp = slots[m === 1 ? 0 : Math.round((k * (slots.length - 1)) / (m - 1))];
            const s = Math.max(sp.s + 0.15, lineEnd + 0.15), e = sp.e - 0.1;
            const A1 = wrapN(stamps[k], 44, 600, 30, 600, 2);
            texts.push(text({ text: A1.lines.join("\n"), start: +s.toFixed(3), dur: +(e - s).toFixed(3), size: U(A1.px), weight: 600, lineH: 1.14, y: (1060 + (A1.lines.length - 1) * A1.px * 0.55) / FH }));
            placed++;
          }
        }
        // the end line: over the last clip (or the turn: from the middle to the end, in the line's place)
        let endShown = false;
        const lastSp = spans[spans.length - 1];
        if (endLine && F.end === "turn" && turnAt != null) { lineText(endLine, turnAt, len - turnAt, { animOut: null }); endShown = true; }
        else if (endLine && (F.end === "line" || F.end === "card")) {
          const s = Math.max(lastSp.s + (F.end === "card" ? 0.5 : 0.25), lineEnd + 0.15);
          if (len - s >= 0.8) {
            const card = F.end === "card";
            const A1 = wrapN(endLine, card ? 54 : 48, card ? 760 : 700, 32, card ? 400 : 600, 4, card ? SERIF : FONT);
            texts.push(text({ text: A1.lines.join("\n"), start: +s.toFixed(3), dur: +(len - s).toFixed(3), size: U(A1.px), weight: card ? 400 : 600, font: card ? SERIF : FONT,
              lineH: 1.16, y: (930 + (A1.lines.length - 1) * A1.px * 0.55) / FH, animOut: null, animInLen: card ? 0.5 : 0.25 }));
            endShown = true;
          }
        }

        const notes = [];
        if (!line) notes.push("type your line on line 1 to open with it");
        if (line && line.length < String(raw[0]).replace(/\s+/g, " ").trim().length) notes.push("your line is longer than " + MAX_LINE + " letters, so its end was left out: shorten it to show it all");
        if (dropped) notes.push(dropped + " clips left out (" + MAX_CLIPS + " at most: the first and last kept)");
        if (stamps.length && !F.stamps) notes.push("your " + stamps.length + " in-between line" + (stamps.length === 1 ? " isn't" : "s aren't") + " shown in this look; pick Time stamps to show them");
        else if (F.stamps && stamps.length > placed) notes.push("only " + placed + " of your " + stamps.length + " stamps fit (one per clip between the first and last)");
        if (endLine && !endShown) notes.push(F.end === "none" ? "this look holds your first line only, as the real one; your end line isn't shown" : "your end line didn't fit on the last clip (make it longer)");
        return {
          clips: clips,
          texts: texts,
          sfx: sfx,
          music: F.sound === "music" ? { query: F.music || "warm acoustic", gain: 0.55 } : undefined,
          beat: F.sound === "music" && !F.whip,
          summary: "Your day in " + spans.length + " clips, " + len.toFixed(1) + " s" +
            (line ? ", your line \"" + line + "\"" : ", no line typed") +
            (placed ? ", " + placed + " stamp" + (placed === 1 ? "" : "s") : "") +
            (endShown ? (F.end === "turn" ? ", turning to \"" + endLine + "\" half way" : ", ending on \"" + endLine + "\"") : "") +
            (F.sound === "music" ? ", a song with the room faint under it" : ", the room's own sound") +
            (notes.length ? " (" + notes.join("; ") + ")" : "") + "."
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
