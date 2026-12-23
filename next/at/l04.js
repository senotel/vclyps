/* ═══════════════════════════════════════════════════════════
   next/at/l04.js: Open the shop with me (auto template life-open-shop)
   Made from the wave-3 research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md, "2. Open (or
   close) the shop with me"). Folder: examples/wave3/L04-open-shop. Goal: follows (a morning ritual people come back
   to, and it shows the place).

   The real ones (one coffee shop's three at 1.6M, 652K and 631K; a POV chain at 436K; a cafe's counter cam at 569K)
   are silent clips filmed in opening order with a song: the door at 0 s with "open my shop with me 8:30am", then one
   small label per job ("milk deliveries", "restock cups", "load up the grinder + dial in"), and the payoff is the
   shop ready: chairs out on the street, the A-board under the sign. Calm: 4 to 8 s a clip, no effects.
     - the clips, in the order added, are the morning: the first is the door, the last is the shop ready (or, for a
       closing video, locked up). Photos can go between them
     - text: only what the creator types. Line 1 is the title ("open my shop with me"; empty: no title, nothing added); a time on its own line
       ("8:30am") goes under it; every other line is one job's label, placed on the clips after the first, in order,
       the last label on the last clip
     - a calm song from the free library under it (the room sound kept faintly), or only the room sound in the POV
       looks; cuts can settle on the song's beat
   Nothing is transcribed (the footage is silent or music: its "words" would be lyrics) and no AI is asked: it is free.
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
    const FONT = "Inter", SERIF = "DM Serif Display";
    const PAD = 96;                     // clear of the feed's side buttons
    const MAX_CLIPS = 12, MIN_CLIPS = 3, MAX_LEN = 64;
    const BUDGET = 62;                  // seconds: the real ones run 35 to 70 s
    const TITLE = "open my shop with me";
    const MSG_NONE = "Add your clips first: the door as you come in, each job as you open up, and the shop ready at the end.";
    const MSG_FEW = "Opening up needs a few moments: add at least 3 clips (the door, a job or two, the shop ready), in the order you film them, then try again.";
    const MSG_PHOTOS = "This template plays your opening routine as clips, so it needs at least one video. Add your clips (photos can go between them), then try again.";
    const MSG_SHORT = "Your clips are too short to show. Film a few seconds of each job, then try again.";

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
        shOpacity: 0.5, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }, o);
    }

    // a line that is only a time ("8:30am", "8.30 am", "at 7am", "7:45"): it goes under the title
    const TIME_ONLY = /^(?:at\s+|around\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?$/i;
    const isTime = (s) => TIME_ONLY.test(s) && (/[:.]\d{2}/.test(s) || /[ap]\.?m/i.test(s));

    /* The looks. Each copies one real opening (or closing) video (ref), or is made plain.
       first / per / last: seconds of the door clip, of each job, of the shop-ready clip (photos hold at most 3.2 s)
       title:  how line 1 shows, from 0 s for tDur seconds:
               small = small white lines in the middle, the time under it (the 1.6M one)
               caps  = big stacked capitals, a word a line (the 652K one)
               giant = huge coloured lowercase words filling the frame (the 631K one)
               tiny  = one very small line in the middle
               type  = a serif line typed on letter by letter, low in the middle
               none  = no words at all
       tasks:  where each job's label goes: same (small, in the middle, where the title was) / corner (small, top left,
               a ticker) / none (the real one shows the title only)
       sound:  music (a calm song, the room faint under it, cuts on its beat) / room (only the room's own sound)
       push:   a slow push-in on the last clip (the shop ready, held) */
    const FORMATS = [
      { id: "checklist", name: "Checklist", ref: "https://www.tiktok.com/@claudiachambers/video/7699531753513323808",
        first: 4.4, per: 4.8, last: 5.2, title: "small", tDur: 3.4, tasks: "same", sound: "music", music: "calm acoustic" },
      { id: "stacked-caps", name: "Stacked caps", ref: "https://www.tiktok.com/@claudiachambers/video/7718490885167664406",
        first: 4.6, per: 5.6, last: 5.0, title: "caps", tDur: 3.2, tasks: "none", sound: "music", music: "soft indie" },
      { id: "giant-title", name: "Giant title", ref: "https://www.tiktok.com/@claudiachambers/video/7678993636733848854",
        first: 4.6, per: 6.6, last: 5.6, title: "giant", tDur: 3.2, tasks: "none", sound: "music", music: "warm acoustic", push: true },
      { id: "pure-pov", name: "Pure POV", ref: "https://www.tiktok.com/@morgandrinkscoffee/video/6942107190819867910",
        first: 3.2, per: 2.8, last: 4.6, title: "none", tasks: "none", sound: "room" },
      { id: "counter-cam", name: "Counter cam", ref: "https://www.tiktok.com/@cafepatcakes/video/7633069670693686535",
        first: 7.0, per: 8.4, last: 6.4, title: "tiny", tDur: 3.4, tasks: "none", sound: "music", music: "gentle piano" },
      { id: "typewriter", name: "Typewriter", ref: "https://www.tiktok.com/@sophiefofi/video/7698377973166083358",
        first: 5.0, per: 5.0, last: 5.0, title: "type", tDur: 3.8, tasks: "none", sound: "music", music: "lofi" },
      { id: "tiny-room", name: "Tiny label", ref: "https://www.tiktok.com/@chelsearose.m/video/7430621056144198958",
        first: 3.8, per: 4.4, last: 5.4, title: "tiny", tDur: 3.0, tasks: "none", sound: "room" },
      { id: "time-ticker", name: "Time ticker", ref: "https://www.tiktok.com/@claudiachambers/video/7699531753513323808",
        first: 4.2, per: 4.0, last: 5.0, title: "small", tDur: 3.4, tasks: "corner", sound: "music", music: "calm acoustic" },
      { id: "sign-bookend", name: "Sign bookend", ref: "https://www.tiktok.com/@claudiachambers/video/7678993636733848854",
        first: 3.6, per: 5.0, last: 6.0, title: "none", tasks: "none", sound: "music", music: "warm acoustic", push: true },
      { id: "wide-reveal", name: "Wide reveal", ref: "https://www.tiktok.com/@morgandrinkscoffee/video/6942107190819867910",
        first: 2.2, per: 2.0, last: 5.0, title: "none", tasks: "none", sound: "music", music: "soft acoustic", push: true },
      { id: "task-labels", name: "Labels only", ref: "made",
        first: 4.0, per: 4.6, last: 5.0, title: "tiny", tDur: 2.6, tasks: "same", sound: "room" }
    ];

    T.add({
      id: "life-open-shop", name: "Open the shop with me", lane: "life", look: "rank",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Your morning routine as a calm ritual: the door at the start, one small label per job, and the shop ready at the end, to a calm song or the room's own sound. Type your title and the jobs; no talking needed. Works for closing up too.",
      steps: ["Film each job as you open up, a few seconds each: the door first, the shop ready (chairs out, sign out) last", "Type your title and a short label for each job, in order", "Ethlenos lines them up (to a calm song in most looks). You can change any of it after"],
      needs: [
        { id: "clips", say: "3 clips or more, in the order you open up: the door first, the shop ready last (5 to 10 works best)", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= MIN_CLIPS },
        { id: "video", say: "At least one video (photos can go between them)", check: (m) => m.some((x) => x.type === "video") },
        { id: "film", say: "Film it the way you do it every morning: door, lights, deliveries, the machine, chairs out. No talking needed, and nobody has to be in shot", tip: true },
        { id: "max", say: "Up to 12 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your title and jobs", what: "lines", placeholder: "open my shop with me\n8:30am\nmilk deliveries\nrestock cups\nchairs out", min: 0, max: 12, maxLen: MAX_LEN, open: true,
        note: "Line 1 is your title (\"open my shop with me\", or \"close the shop with me\"; empty: no title). A time on its own line goes under the title. Then one short label per clip after the first, in order: the last one lands on your last clip. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/l04.mp4?v=w3b",
      poster: "next/at/l04.jpg?v=w3b",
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
        if (media.length > MAX_CLIPS) {   // the door, the shop ready, and an even spread of the jobs between
          const keep = [media[0]], mid = media.slice(1, -1), k = MAX_CLIPS - 2;
          for (let i = 0; i < k; i++) keep.push(mid[Math.round((i * (mid.length - 1)) / Math.max(1, k - 1))]);
          keep.push(media[media.length - 1]);
          dropped = media.length - MAX_CLIPS; media = keep;
        }
        const n = media.length;

        // 1) the typed lines: the title, a time, the jobs
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => tidy(x, MAX_LEN)).filter(Boolean) : [];
        let title = "", time = "";
        const jobs = [];
        typed.forEach((l, i) => {
          if (!time && isTime(l) && i <= 1) time = l;
          else if (i === 0) title = l;
          else jobs.push(l);
        });
        // a title that ends in a time ("open my shop with me 8:30am") keeps it on its own line, as the real one does
        if (title && !time) {
          const m = /^(.*\S)\s+((?:at\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?))$/i.exec(title);
          if (m && isTime(m[2])) { title = m[1]; time = m[2]; }
        }
        const usedDefault = !title;   // nothing typed: no title (only the creator's words go on screen)
        const closing = /\bclos(e|ed|ing)\b|\block(ing)? up\b|\bshut/i.test(title);

        // 2) how long each clip plays: the look's pace, the whole kept under about a minute
        const isImg = (m) => m.type === "image";
        const want = media.map((m, i) => (i === 0 ? F.first : i === n - 1 ? F.last : F.per));
        // the title needs the door clip for its whole time: a short door clip lends the rest to the clip after it
        media.forEach((m, i) => { if (isImg(m)) want[i] = Math.min(want[i], i === n - 1 ? 3.6 : 3.2); });
        let sum = want.reduce((a, b) => a + b, 0);
        if (sum > BUDGET && n > 2) {
          const ends = want[0] + want[n - 1], k = clamp((BUDGET - ends) / Math.max(0.1, sum - ends), 0.3, 1);
          for (let i = 1; i < n - 1; i++) want[i] = Math.max(1.8, want[i] * k);
        }
        const clips = [], spans = [];
        let t = 0;
        const vol = F.sound === "music" ? 0.3 : 1;
        media.forEach((m, i) => {
          let len = want[i], c;
          if (isImg(m)) {
            c = { mediaId: m.id, dur: len, kf: { zoom: [[0, 1, "linear"], [len, 1.05, "linear"]] } };
          } else {
            const D = +m.duration;
            len = Math.min(len, D - 0.05);
            if (len < 0.3) return;
            // the door from its start; the shop ready toward its end (the result); a job from a little before its middle
            const slack = Math.max(0, D - 0.05 - len);
            const s = i === 0 ? Math.min(0.1, slack) : i === n - 1 ? slack * 0.7 : slack * 0.4;
            c = { mediaId: m.id, in: +s.toFixed(3), out: +(s + len).toFixed(3), volume: vol };
            if (i === n - 1 && F.push) c.kf = { zoom: [[0, 1, "linear"], [len, 1.06, "linear"]] };
          }
          clips.push(c);
          spans.push({ i: i, s: t, e: t + len, m: m });
          t += len;
        });
        if (spans.length < 2) throw new Error(MSG_SHORT);
        const len = t;

        // 3) the words: the title at 0 s (the hook), then one label per job
        const texts = [];
        let titleEnd = 0;
        const W = FW - 2 * PAD;
        if (F.title !== "none" && title) {
          const d = Math.min(F.tDur, len - 0.5);
          if (F.title === "small" || F.title === "tiny") {
            const px = F.title === "small" ? 52 : 40, maxW = F.title === "small" ? 520 : 600;
            const A1 = wrapN(title, px, maxW, px - 14, 500, 3);
            const lines = A1.lines.concat(time ? [time] : []);
            const y = (F.title === "small" ? 900 : 880) / FH;
            texts.push(text({ text: lines.join("\n"), start: 0, dur: d, size: U(A1.px), weight: 500, y: y, shOpacity: 0.72, shBlur: 0.4 }));
          } else if (F.title === "caps") {
            const ws = title.toUpperCase().split(" ").filter(Boolean);
            // a word a line (as the real one); a long title pairs words so it stays inside the frame
            let lines = ws.length <= 5 ? ws : [];
            if (!lines.length) for (let k = 0; k < ws.length; k += 2) lines.push(ws.slice(k, k + 2).join(" "));
            if (lines.length > 6) lines = wrapN(title.toUpperCase(), 80, W, 44, 600, 6).lines;
            let px = 92;
            while (px > 40 && (lines.some((l) => widthOf(l, px, 600) > W) || lines.length * px * 1.08 > 1000)) px -= 2;
            texts.push(text({ text: lines.join("\n"), start: 0, dur: d, size: U(px), weight: 600, y: 900 / FH, lineH: 1.0, shOpacity: 0.45 }));
            if (time) texts.push(text({ text: time, start: 0, dur: d, size: U(40), weight: 500, y: (900 + (lines.length * px * 1.0) / 2 + 56) / FH }));
          } else if (F.title === "giant") {
            const ws = title.toLowerCase().split(" ").filter(Boolean);
            let lines = ws.length <= 7 ? ws : wrapN(title.toLowerCase(), 120, W, 60, 500, 7).lines;
            let px = 200;
            while (px > 48 && (lines.some((l) => widthOf(l, px, 500) > W - 40) || lines.length * px * 1.05 > 1560)) px -= 4;
            texts.push(text({ text: lines.join("\n"), start: 0, dur: d, size: U(px), weight: 500, color: "#3346d3", shadow: false, lineH: 0.98, y: 930 / FH }));
          } else if (F.title === "type") {
            const A1 = wrapN(title, 50, W - 40, 34, 400, 2, SERIF);
            const lines = A1.lines.concat(time ? [time] : []);
            texts.push(text({ text: lines.join("\n"), start: 0, dur: d, size: U(A1.px), weight: 400, font: SERIF, y: 1300 / FH, animIn: "type", animInLen: Math.min(1.6, 0.05 * title.length + 0.4), shOpacity: 0.6 }));
          }
          titleEnd = d;
        }

        // the jobs, on the clips after the first: the last label on the last clip, the rest spread in order between
        const placed = [];
        const slots = spans.slice(1);
        if (F.tasks !== "none" && jobs.length && slots.length) {
          const m = Math.min(jobs.length, slots.length);
          // more labels than clips: the first ones in order, and the last label (the payoff) on the last clip
          const use = jobs.length > m ? jobs.slice(0, m - 1).concat(jobs[jobs.length - 1]) : jobs.slice(0, m);
          for (let k = 0; k < m; k++) {
            const at = m === 1 ? 0 : Math.round((k * (slots.length - 1)) / (m - 1));
            if (placed.some((p) => p.slot === at)) continue;
            placed.push({ slot: at, text: use[k] });
          }
          placed.forEach((p) => {
            const sp = slots[p.slot];
            const s = Math.max(sp.s + 0.15, titleEnd + 0.15), e = sp.e - 0.12;
            if (e - s < 0.8) return;
            if (F.tasks === "same") {
              const A1 = wrapN(p.text, 46, 460, 32, 500, 3);
              texts.push(text({ text: A1.lines.join("\n"), start: s, dur: e - s, size: U(A1.px), weight: 500, y: 930 / FH, shOpacity: 0.72, shBlur: 0.4 }));
            } else {
              // corner: a small left-aligned line at the top left, a ticker through the morning
              const A1 = wrapN(p.text, 40, 600, 28, 600, 2);
              const w = Math.max.apply(null, A1.lines.map((l) => widthOf(l, A1.px, 600)));
              texts.push(text({ text: A1.lines.join("\n"), start: s, dur: e - s, size: U(A1.px), weight: 600, align: "left", x: (PAD + w / 2) / FW, y: (300 + (A1.lines.length - 1) * A1.px * 0.6) / FH, shOpacity: 0.6 }));
            }
          });
        }

        const notes = [];
        const cutN = (Array.isArray(opt.labels) ? opt.labels : []).filter((x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim().length > MAX_LEN).length;
        if (cutN) notes.push(cutN + " of your lines " + (cutN === 1 ? "is" : "are") + " longer than " + MAX_LEN + " letters, so " + (cutN === 1 ? "its end was" : "their ends were") + " left out: shorten " + (cutN === 1 ? "it" : "them") + " to show " + (cutN === 1 ? "it" : "them") + " whole")
        if (usedDefault && F.title !== "none") notes.push("type your title on line 1 (\"" + TITLE + "\") to open with it" + (time ? " (your time shows under it)" : ""));
        if (dropped) notes.push(dropped + " clips left out (12 at most: the first and last kept)");
        if (F.title === "none" && typed.length) notes.push("this look has no words on screen, as the real one; pick Checklist to show yours");
        else if (F.tasks === "none" && jobs.length) notes.push("this look shows your title only, as the real one; pick Checklist to show each job");
        else if (jobs.length > placed.length && F.tasks !== "none") notes.push("only " + placed.length + " of your " + jobs.length + " labels fit (one per clip after the first; your last label stays on the last clip)");
        if (time && (F.title === "giant" || F.title === "none")) notes.push("your time isn't shown in this look");
        return {
          clips: clips,
          texts: texts,
          sfx: [],
          music: F.sound === "music" ? { query: F.music || "calm acoustic", gain: 0.55 } : undefined,
          beat: F.sound === "music",
          summary: (closing ? "Closing up" : "Opening up") + " in " + spans.length + " clips, " + len.toFixed(1) + " s" +
            (F.title === "none" ? ", no words on screen" : (title ? ", title \"" + title + "\"" : ", no title typed")) +
            (time && title && F.title !== "giant" && F.title !== "none" ? " with " + time : "") +
            (placed.length && F.tasks !== "none" ? ", " + placed.length + " job label" + (placed.length === 1 ? "" : "s") : "") +
            (F.sound === "music" ? ", a calm song with the room faint under it" : ", the room's own sound") +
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
