/* ═══════════════════════════════════════════════════════════
   next/at/w01.js: Our recipe (auto template work-recipe)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "11. Our recipe (house recipe reveal)"). Folder: examples/wave3/W01-our-recipe. Goal: follows (a recipe is
   saved and shared, and the viewer comes back for the next one).

   The real ones (a bakery at 6.4M, a home cook at 2.0M, a chef at 1.4M, a recipe page at 444K) are the same few
   parts: the finished thing first (held up to the face, a bite, or a taste), a small name for it, then quick
   overhead steps, each with its amount in a small chip ("50g butter"), and the finished thing again at the end.
   What the creator gives: the finished dish first, then one clip (or photo) per step, in order; and typed lines:
     line 1: the recipe's name (shown over the finished dish)
     each line after it: the text for the next step clip, in order ("50g butter"); a line that is only "-" means
       no text on that clip
     one line more than there are step clips: shown over the ending
   Every word on screen is a word they typed, exactly as typed (only spaces tidied; never cut, re-cased or
   reworded); no ingredient, amount, count, time or heading is ever added. Steps follow the clips: one clip, one
   step, in the order added. Each clip keeps its own sound; some looks add a quiet song from the free library (only
   if none was chosen). No AI and no speech, so it is free. Everything is plain clips and texts, editable after.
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
    const FONT = "Inter", INK = "#141418", WHITE = "#ffffff", YELLOW = "#ffd60a";
    const MAX_MEDIA = 12, MAX_LINES = 12, LINE_LEN = 60, IMG = 2.2;
    const MSG_TYPE = "Type your recipe's name on the first line, then one line for each step clip (\"50g butter\"), then try again.";
    const MSG_FEW = "Add the finished dish first, then a clip (or photo) of each step, in order: at least two in all.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // the creator's line as typed: spaces tidied, nothing else changed
    const tidy = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    const SKIP = /^[-–—.]+$/;
    // at most maxLines balanced lines no wider than maxW, shrinking to min; never drops a word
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
      let z = min;
      while (z > 22 && words.some((x) => widthOf(x, z, weight, font) > maxW)) z -= 2;
      return { lines: greedy(maxW, z), px: z };
    }
    function text(o) {
      return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.18, animOut: null }, o);
    }
    const nWords = (s) => String(s).split(" ").filter(Boolean).length;
    // seconds to read a line (a short chip 1.6 s; the real ones swap steps every 1.5 to 3 s)
    const readT = (s) => clamp(0.8 + nWords(s) * 0.3, 1.6, 3.6);

    /* The looks. Each copies one real recipe video (ref), or is made plain. Places are pixels on 1080 x 1920.
       open:   hero (the finished dish first, `heroT` seconds) | steps (the steps first, the finished dish last)
       title:  small (line 1 small, mid-frame, over the dish, as the 6.4M one) | big (line 1 big and bold at the top for
               3 s) | none; tY its middle
       chip:   chip (a small white chip, low middle) | label (small plain words) | bold (bold white, dark edge) | top
               (plain words at the top) | none; cY its middle
       pace:   seconds per step clip at least (a long line gets longer)
       end:    last (the last step held a little longer) | hero (the finished dish again; the ending line over it, if typed)
               | loop (back to the first frame of the finished dish, so it loops)
       list:   every step line in one list over the ending (the ingredient lineup)
       endBig: the ending line big in the middle (the verdict); music: a quiet song (only if none was chosen) */
    const FORMATS = [
      { id: "amount-chips", name: "Amount chips", ref: "https://www.tiktok.com/@brookibakehouse/video/7443650557073575169",
        open: "hero", heroT: 2.6, title: "small", tY: 1010, chip: "chip", cY: 1240, pace: 2.0, end: "last", music: "soft acoustic" },
      { id: "hero-face", name: "Dish at the start and end", ref: "https://www.tiktok.com/@brookibakehouse/video/7443650557073575169",
        open: "hero", heroT: 3.0, title: "small", tY: 1010, chip: "label", cY: 1000, pace: 2.2, end: "hero", music: "soft acoustic" },
      { id: "bite-open", name: "Quick bite first", ref: "https://www.tiktok.com/@brookibakehouse/video/7443650557073575169",
        open: "hero", heroT: 1.5, title: "small", tY: 1010, chip: "chip", cY: 1240, pace: 1.8, end: "last", music: "upbeat acoustic" },
      { id: "big-title", name: "Big title", ref: "https://www.tiktok.com/@matthewinthekitchen/video/7129544278866464042",
        open: "hero", heroT: 3.0, title: "big", tY: 250, chip: "none", pace: 2.0, end: "last", endBig: true },
      { id: "verdict", name: "Ends on your verdict", ref: "https://www.tiktok.com/@matthewinthekitchen/video/7129544278866464042",
        open: "steps", title: "big", tY: 250, chip: "label", cY: 1300, pace: 2.0, end: "hero", endBig: true },
      { id: "fast-steps", name: "Fast steps", ref: "https://www.tiktok.com/@matthewinthekitchen/video/7129544278866464042",
        open: "hero", heroT: 2.0, title: "big", tY: 250, chip: "bold", cY: 1200, pace: 1.4, end: "last", music: "upbeat pop" },
      { id: "taste-first", name: "Taste first, loop", ref: "https://www.tiktok.com/@chefklosangeles/video/7524784139527114014",
        open: "hero", heroT: 2.4, title: "none", chip: "bold", cY: 1180, pace: 1.8, end: "loop" },
      { id: "lineup", name: "Everything in a list", ref: "https://www.tiktok.com/@chefklosangeles/video/7524784139527114014",
        open: "hero", heroT: 2.4, title: "small", tY: 1010, chip: "none", pace: 2.0, end: "last", list: true, music: "soft acoustic" },
      { id: "overhead", name: "Steps, then the dish", ref: "https://www.tiktok.com/@thatrecipe.us/video/7488085771505716511",
        open: "steps", title: "small", tY: 1010, chip: "label", cY: 1300, pace: 2.4, end: "hero" },
      { id: "top-lines", name: "Lines on top", ref: "made",
        open: "hero", heroT: 2.4, title: "small", tY: 1010, chip: "top", cY: 280, pace: 2.2, end: "last", music: "lofi" },
      { id: "quiet", name: "Quiet labels", ref: "made",
        open: "hero", heroT: 2.6, title: "small", tY: 1010, chip: "label", cY: 1420, pace: 2.4, end: "hero", music: "calm piano" }
    ];
    const KEYS = ["open", "heroT", "title", "tY", "chip", "cY", "pace", "end", "list", "endBig", "music"];

    T.add({
      id: "work-recipe", name: "Our recipe", lane: "work", look: "rank",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Your own recipe: the finished dish, then each step as you filmed it, with your typed amount or step on each one, and the dish again at the end in some looks. Only your words go on screen, exactly as you type them.",
      steps: ["Film the finished dish (held up, a bite or a taste), then a short clip of each step", "Add the dish first, then the steps in order. Type the recipe's name, then one line per step (\"50g butter\")", "Ethlenos puts each line on its step and keeps it quick. You can change any of it after"],
      needs: [
        { id: "clips", say: "The finished dish first, then a clip or photo of each step: 2 to 12 in all", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 2 },
        { id: "max", say: "Up to 12 clips", soft: true, check: (m) => m.length <= MAX_MEDIA },
        { id: "type", say: "Type the name, then one line per step clip with the amount as you'd say it. A line with only \"-\" leaves a clip without text", tip: true },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your recipe's name, then one line per step", what: "lines", placeholder: "Single serve choc chip cookie\n50g butter\n30g brown sugar\n1 egg yolk\n70g flour\n-\nWorth it?", min: 1, max: MAX_LINES, maxLen: LINE_LEN, open: true,
        note: "Line 1 is the name, over your finished dish. Each line after it goes on your next step clip, in order (\"-\" for none). One more line than you have steps shows over the ending. Only your words go on screen, exactly as you type them." },
      formats: FORMATS,
      preview: "next/at/w01.mp4?v=w3",
      poster: "next/at/w01.jpg?v=w3",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const base = Object.assign({}, FORMATS[0]);
        if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
        const F = Object.assign(base, opt.format || {});
        const typed = Array.isArray(opt.labels) ? opt.labels.map(tidy).filter(Boolean).slice(0, MAX_LINES) : [];
        if (!typed.length || SKIP.test(typed[0])) throw new Error(MSG_TYPE);
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        // a video under 0.6 s can't carry a step: it is left out
        let media = all.filter((m) => m.type === "image" || +m.duration >= 0.6);
        if (media.length < 2) throw new Error(MSG_FEW);
        let dropped = 0;
        if (media.length > MAX_MEDIA) { dropped = media.length - MAX_MEDIA; media = media.slice(0, MAX_MEDIA); }
        const hero = media[0], stepsM = media.slice(1);
        const title = typed[0];
        const lines = typed.slice(1).map((l) => (SKIP.test(l) ? "" : l));
        const stepLines = stepsM.map((_, k) => lines[k] || "");
        const endLine = lines.length > stepsM.length ? lines[stepsM.length] : "";
        const unused = Math.max(0, lines.length - stepsM.length - 1);
        const isImg = (m) => m.type === "image";
        const D = (m) => (isImg(m) ? Infinity : Math.max(0.3, +m.duration - 0.1));

        // ── 1) the timeline: the finished dish, the steps in order, the ending ──
        const clips = [], marks = [];   // marks: what shows when { s, e, kind, line }
        let t = 0;
        const addClip = (m, want, from, kind, line, slow) => {
          let c;
          if (isImg(m)) c = { mediaId: m.id, dur: +want.toFixed(3) };
          else {
            const d = D(m);
            let a, b, sp = 1;
            if (d >= want) { a = from === "end" ? Math.max(0.05, d - want) : from === "start" ? 0.05 : Math.max(0.05, (d - want) / 2); b = a + want; }
            else if (slow && d >= want * 0.5) { a = 0.05; b = d; sp = Math.max(0.5, Math.floor((d / want) * 100) / 100); }
            else { a = 0.05; b = d; }
            c = { mediaId: m.id, in: +a.toFixed(3), out: +b.toFixed(3) };
            if (sp < 1) c.speed = sp;
            want = (b - a) / sp;
          }
          clips.push(c);
          marks.push({ s: t, e: t + want, kind: kind, line: line || "" });
          t += want;
          return want;
        };
        const heroT = clamp(+F.heroT || 2.6, 1.2, 5);
        if (F.open !== "steps") addClip(hero, Math.max(heroT, title ? readT(title) * 0.9 : 0), "start", "hero", title);
        stepsM.forEach((m, k) => {
          const ln = stepLines[k];
          const want = Math.max(+F.pace || 2, ln ? readT(ln) : 0);
          addClip(m, want, "mid", "step", ln, false);
        });
        // the ending: the dish again (its last seconds), back to its first frame (a loop), or the last step held
        const endNeed = Math.max(F.list ? 2.8 : 1.8, endLine ? readT(endLine) + 0.4 : 0);
        if (F.open === "steps") addClip(hero, Math.max(2.4, endNeed), "end", "end", endLine);
        else if (F.end === "hero") addClip(hero, Math.max(2.2, endNeed), "end", "end", endLine);
        else if (F.end === "loop") addClip(hero, Math.max(1.6, endNeed), "start", "end", endLine);
        else {
          // the last step stays up a little longer (a touch slower if its clip runs out)
          const last = clips[clips.length - 1], mk = marks[marks.length - 1], m = stepsM[stepsM.length - 1];
          const need = (mk.e - mk.s) + endNeed;
          if (last.dur != null) last.dur = +need.toFixed(3);
          else {
            const d = D(m);
            delete last.speed;
            if (d - last.in >= need) last.out = +(last.in + need).toFixed(3);
            else if (d - 0.05 >= need) { last.in = 0.05; last.out = +(0.05 + need).toFixed(3); }
            else { last.in = 0.05; last.out = +d.toFixed(3); const sp = Math.max(0.5, Math.floor(((d - 0.05) / need) * 100) / 100); if (sp < 1) last.speed = sp; }
          }
          const got = last.dur != null ? last.dur : (last.out - last.in) / (last.speed || 1);
          mk.e = mk.s + got; t = mk.e;
          marks.push({ s: Math.max(mk.s + 0.6, mk.e - endNeed), e: mk.e, kind: "end", line: endLine, over: true });
        }
        const len = +t.toFixed(3);

        // ── 2) the lines ──
        const texts = [];
        const put = (o2, s, e) => { if (e - s < 0.4) return false; texts.push(Object.assign(o2, { start: +s.toFixed(3), dur: +(e - s - 0.02).toFixed(3) }, e < len - 0.05 ? { animOut: "fade", animOutLen: 0.15 } : {})); return true; };
        function block(s, kind, y, opt2) {
          opt2 = opt2 || {};
          const w = kind === "chip" ? 600 : kind === "big" ? 820 : kind === "bold" ? 800 : 700;
          const px = opt2.px || (kind === "big" ? 78 : kind === "bold" ? 60 : kind === "chip" ? 58 : 56);   // re-audit: chips 50 → 58, labels 50 → 56 (read on a phone)
          const R = wrapN(s, px, opt2.maxW || (kind === "chip" ? 760 : 860), Math.max(28, Math.round(px * 0.62)), w, opt2.lines || 3);
          const boxed = kind === "chip";
          const t2 = text({ text: R.lines.join("\n"), size: U(R.px), weight: w, lineH: 1.16, y: y / FH, color: boxed ? INK : kind === "big" && opt2.yellow ? YELLOW : WHITE,
            shadow: !boxed, boxOn: boxed, strokeW: kind === "big" ? 0.1 : kind === "bold" ? 0.08 : boxed ? 0 : 0.05, strokeColor: kind === "big" && opt2.yellow ? "#3b2600" : "#000000",
            shOpacity: kind === "label" || kind === "top" ? 0.9 : 0.6, shBlur: 0.5, animIn: boxed ? "pop" : "fade" });
          if (boxed) Object.assign(t2, { boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.35 });
          return t2;
        }
        // line 1, the name, over the finished dish (or at the top for the first 3 s)
        const heroMark = marks.find((x) => x.kind === "hero") || marks.find((x) => x.kind === "end" && !x.over);
        if (F.title === "big") {
          const a = F.open === "steps" ? 0 : heroMark ? heroMark.s : 0;
          put(block(title, "big", F.tY || 250, { yellow: true, lines: 3 }), a, Math.min(len, a + Math.max(3, readT(title))));
        } else if (F.title === "small" && heroMark && F.open !== "steps") {
          put(block(title, "label", F.tY || 1010, { px: 62, lines: 2, maxW: 860 }), heroMark.s, heroMark.e);
        }
        // each step's line, on its own clip
        if (F.chip && F.chip !== "none") {
          // the ending's own line (or list) takes over the held last step: never two lines at once
          const over = marks.find((x) => x.over && (x.line || F.list));
          marks.filter((x) => x.kind === "step" && x.line).forEach((x) => {
            const kind = F.chip === "top" ? "label" : F.chip;
            put(block(x.line, kind, F.cY || 1240, { px: F.chip === "top" ? 54 : undefined, lines: 3 }), x.s + 0.12, over && over.s > x.s ? Math.min(x.e, over.s) : x.e);
          });
        }
        // the ending: the ending line (and the list, in one look)
        const endM = marks.find((x) => x.kind === "end");
        if (endM) {
          if (F.list) {
            const items = stepLines.filter(Boolean);
            if (items.length) {
              const n = items.length, px = n > 7 ? 40 : n > 4 ? 48 : 56, lh = 1.28;
              const body = items.map((l) => wrapN(l, px, 860, px, 600, 3).lines.join("\n")).join("\n");
              const rows = body.split("\n").length, h = rows * px * lh;
              let z = px; while (z > 26 && rows * z * lh > 980) z -= 2;
              put(text({ text: z === px ? body : items.map((l) => wrapN(l, z, 860, z, 600, 3).lines.join("\n")).join("\n"), size: U(z), weight: 600, lineH: lh, shadow: false, boxOn: true, boxColor: "#000000", boxOpacity: 0.5, boxRadius: 0.25,
                strokeW: 0, y: (300 + Math.min(h, rows * z * lh) / 2) / FH }), endM.s, len);
            }
          }
          if (endLine) {
            if (F.endBig) put(block(endLine, "big", 900, { lines: 3 }), endM.s + 0.1, len);
            // under the name when the name shows over the same shot (the steps-first looks)
            else put(block(endLine, F.chip === "chip" ? "chip" : "bold", F.list ? 1400 : F.open === "steps" && F.title === "small" ? 1300 : 1180, { lines: 3 }), endM.s + 0.1, len);
          }
        }
        // the dish at the end, after the steps: its name over it (the steps-first looks)
        if (F.open === "steps" && F.title === "small" && endM) put(block(title, "label", F.tY || 1010, { px: 62, lines: 2, maxW: 860 }), endM.s, endLine ? Math.min(len, endM.s + 1.6) : len);

        return {
          clips: clips,
          texts: texts,
          overlays: [],
          sfx: [],
          music: F.music ? { query: F.music, gain: 0.3 } : undefined,
          summary: "Our recipe (" + (F.name || F.id || "look") + "): \"" + title + "\", " + stepsM.length + " step" + (stepsM.length === 1 ? "" : "s") +
            ", " + stepLines.filter(Boolean).length + " with your lines" + (endLine ? ", your ending line" : "") + ", " + len.toFixed(1) + " s." +
            (unused ? " " + unused + " line" + (unused === 1 ? " was" : "s were") + " left out: add a clip for each step to show them." : "") +
            (dropped ? " " + dropped + " clip" + (dropped === 1 ? " was" : "s were") + " left out (12 at most)." : "")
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