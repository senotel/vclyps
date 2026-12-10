/* ═══════════════════════════════════════════════════════════
   next/at/x01.js: Job walk-through (auto template reveal-job)
   Made from the wave-2 template X01 in ethlenos-dev (NO UPLOAD/autotemplate, nw_x01.py on the shared reveal
   engine nw_reveal.py, from real cleaning, pressure washing, detailing and rug videos).

   One video of one job, narrated by the owner: say what the job is in the first breath ("Washing this car,
   starting with the snow foam"), name each step as you start it ("now the hand wash", "then a good rinse"), and
   say "and here it is" or "all done" as you show the result, then hold the shot. Calm by design: your video fills
   the frame and the only things added are
     - the job line, as you said it, in two short lines at the top for the first 3 seconds
     - a small white label lower-left when you name a step (up to 4), made of that step's own words
     - at the reveal: a quick push-in on the video that settles, a quiet whoosh and one big AFTER word
     - plain sentence captions a little below the middle
   Everything is plain editor texts and the clip's own keyframes, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const clamp = T.clamp, norm = T.norm;
  const findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter";
  const WHITE = "#ffffff", INK = "#141418";
  const PAD = 56, HOOK_Y = 230, STEP_Y = 1440, AFTER_CY = 520;
  const MAX_STEPS = 4, MAX_HOOK_WORDS = 9, MIN_WPS = 1.0;
  const SAY_IT = "This template follows what you say. Say each step out loud, then try again.";
  const MUSIC = "This sounds like music more than talking. " + SAY_IT;
  const NO_REVEAL = "The finished result wasn't heard. Say \"and here it is\" or \"all done\" as you show it, then try again.";
  // what owners say as they show the finished job (research: "and it's finished", "it's done", "look at that", "brand new");
  // the reveal words must hold one of these, so a song's words can't pass as a reveal
  const REVEAL_SAYS = ["here it is", "here we go", "there we go", "there you go", "finished", "done", "thats it", "that s it", "the after",
    "afters", "after", "voila", "look at that", "check it out", "final result", "end result", "complete", "brand new", "like new",
    "the result", "and boom", "ready"];

  let ctx = null;
  function widthOf(text, px, weight) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 800) + " " + px + "px " + FONT + ", system-ui, sans-serif";
    return ctx.measureText(String(text)).width;
  }
  // one line if it fits, else the split into two lines with the shortest longer line; the size shrinks (to min) until it fits
  function wrap2(text, px, maxW, min) {
    const words = String(text).split(" ");
    for (; px >= min; px -= 2) {
      if (widthOf(text, px) <= maxW) return { lines: [text], px: px };
      let best = null;
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k).join(" "), b = words.slice(k).join(" ");
        const m = Math.max(widthOf(a, px), widthOf(b, px));
        if (m <= maxW && (!best || m < best.m)) best = { m: m, lines: [a, b] };
      }
      if (best) return { lines: best.lines, px: px };
    }
    return { lines: [text], px: min };
  }
  function text(o) {
    return Object.assign({ color: WHITE, font: FONT, weight: 800, strokeColor: "#000000", strokeW: 0.1, shadow: false,
      x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2 }, o);
  }

  /* Can these words carry the template? The shared check (next/at/_speech.js) when the app has it, else the same
     sums here. A job walk-through is talked slowly (the top video: 1.24 words a second), so 1.0 to 1.2 words a
     second is fine here when the words don't repeat like a song. */
  const FILLERS = new Set("ooh oh ohh ooo ah yeah yea baby la na hey woah whoa ayy mmm uh".split(" "));
  function lyricsScore(words) {
    if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words);
    const ws = words.map((w) => String(w.w).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9']/g, "")).filter(Boolean), n = ws.length;
    if (n < 6) return 0;
    const mark = new Array(n).fill(0);
    for (let k = 0; k < n; k++) for (let L = 1; L <= 5; L++) {
      if (k + 2 * L > n || (L === 1 && ws[k].length <= 1)) continue;
      let same = true; for (let j = 0; j < L; j++) if (ws[k + j] !== ws[k + L + j]) { same = false; break; }
      if (same) for (let j = k; j < k + 2 * L; j++) mark[j] = 1;
    }
    const count = {}, grams = [];
    for (let k = 0; k + 3 < n; k++) { const g = ws.slice(k, k + 4).join(" "); grams.push(g); count[g] = (count[g] || 0) + 1; }
    let rep = 0; Object.keys(count).forEach((g) => { if (count[g] > 1) rep += count[g]; });
    return mark.reduce((a, b) => a + b, 0) / n + rep / Math.max(1, grams.length) + (2 * ws.filter((w) => FILLERS.has(w)).length) / n;
  }
  function speechProblem(words, len) {
    const n = words.filter((w) => norm(w.w)).length, wps = n / Math.max(1, len || 1), ly = lyricsScore(words);
    if (n < 6 || wps < MIN_WPS) return SAY_IT;
    if (ly >= 0.5 || (wps < 1.2 && ly >= 0.2)) return MUSIC;
    return "";
  }
  const isReveal = (say) => { const s = " " + norm(say) + " "; return REVEAL_SAYS.some((r) => s.indexOf(" " + r + " ") >= 0); };

  // the index of the last word of a phrase said from word i (the phrase may be one word of the transcript holding two)
  function endOf(words, i, phrase) {
    const want = norm(phrase);
    let s = "";
    for (let k = i; k < Math.min(words.length, i + 14); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
    return Math.min(words.length - 1, i);
  }
  const heard = (words, i, j) => words.slice(i, j + 1).map((w) => String(w.w).trim()).join(" ").replace(/^[\s,.!?;:]+|[\s,.!?;:]+$/g, "");
  // a step label is fine when every word of it is said in that step (its own words or the 8 after them)
  function labelOk(label, words, i, j) {
    const near = new Set(words.slice(i, Math.min(words.length, j + 9)).map((w) => norm(w.w).replace(/s$/, "")));
    const ws = norm(label).split(" ").filter(Boolean).map((w) => w.replace(/s$/, ""));
    return ws.length > 0 && ws.every((w) => near.has(w));
  }

  T.add({
    id: "reveal-job", name: "Job walk-through", lane: "change", look: "talk",
    about: "One job from dirty to done, in your own words. The job line shows at the start, each step you name gets a small label, and the reveal gets a push-in and a big AFTER.",
    steps: ["Film one job on your phone and talk it through: what the job is, each step as you start it", "Ethlenos listens for the job, your steps and your \"here it is\"", "Labels use your own words. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of one job, from the before to the finished result (join your clips first if you filmed several)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Talk it through: say what the job is first, name each step as you start it, and say \"and here it is\" or \"all done\" as you show the result. Hold that last shot for 3 seconds", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/x01.mp4",
    poster: "next/at/x01.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Job walk-through\". A cleaner, detailer, pressure washer, landscaper or repairer films one job from the dirty before to the finished result and talks it through. The job line shows at the top for the first seconds, each step they name gets a small label, and at the reveal the video pushes in under a big AFTER.\n" +
        "RULES: only what is actually said. Every \"say\" is the transcript word(s) copied exactly as written (even misheard), in spoken order. \"hook\" is the job line from the first sentence, 3 to 9 words (e.g. \"Pressure washing at this house\"); empty if the video doesn't start by saying the job. \"steps\" are up to 4 steps in the order they are named: \"say\" is the words where the step starts (e.g. \"then a good rinse\") and \"label\" is 1 to 3 of those same words, max 16 letters (e.g. \"Rinse\", \"Snow foam\"): never a word that isn't said there. \"reveal\" is the words said as the finished result is shown (e.g. here it is, and it's finished, all done); empty if none. \"split\" is true if the first seconds clearly show the job before any work. If the transcript is song lyrics or not someone talking through a job, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"hook\": {\"say\": \"\"},\n \"steps\": [{\"label\": \"\", \"say\": \"\"}],\n \"reveal\": {\"say\": \"\"},\n \"split\": true\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed) {
      const len = ed.length;
      const sp = speechProblem(words, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      const texts = [], sfx = [];

      // 1) the job line, as said, in the first 4 seconds: two short lines at the top for about 3 seconds
      const hk = String((A.hook && A.hook.say) || "").trim();
      let hookText = "";
      const hi = hk && norm(hk).split(" ").length <= MAX_HOOK_WORDS ? findSaid(words, hk, 0) : -1;
      if (hi >= 0 && words[hi].s < 4) {
        const hj = endOf(words, hi, hk);
        hookText = heard(words, hi, hj);
        if (hookText) {
          const W2 = wrap2(hookText, 64, FW - 2 * PAD - 60, 44), lh = W2.px * 1.18;
          const from = words[hi].s, to = Math.max(words[hj].e + 1.0, from + 3.0);
          texts.push(text({ text: W2.lines.join("\n"), start: from, dur: to - from, size: U(W2.px), strokeW: 0.1,
            x: 0.5, y: (HOOK_Y + 20 + (lh * W2.lines.length) / 2) / FH, animIn: "fade", animInLen: 0.2 }));
        }
      }

      // 2) the steps, in spoken order; each label made of that step's own words
      const steps = [];
      let from = 0;
      (Array.isArray(A.steps) ? A.steps : []).slice(0, MAX_STEPS + 2).forEach((st) => {
        if (steps.length >= MAX_STEPS || !st) return;
        const say = String(st.say || "").trim(), lab = String(st.label || "").replace(/\s+/g, " ").trim();
        const i = say ? findSaid(words, say, from) : -1;
        if (i < 0) return;
        from = i + 1;
        if (!lab || lab.length > 16 || !labelOk(lab, words, i, endOf(words, i, say))) return;
        steps.push({ label: lab.charAt(0).toUpperCase() + lab.slice(1), t: words[i].s });
      });

      // 3) the reveal: just after the reveal words, after the last step (else anywhere in the last three quarters)
      const rv = String((A.reveal && A.reveal.say) || "").trim();
      if (!rv || !isReveal(rv)) throw new Error(NO_REVEAL);
      const firstAt = (t) => { let i = 0; while (i < words.length && words[i].s < t) i++; return i; };
      let ri = findSaid(words, rv, firstAt(Math.max(0.25 * len, steps.length ? steps[steps.length - 1].t + 0.5 : 0)));
      if (ri < 0 && steps.length) ri = findSaid(words, rv, firstAt(steps[steps.length - 1].t + 0.5));
      if (ri < 0) throw new Error(NO_REVEAL);
      const tr = clamp(words[endOf(words, ri, rv)].e + 0.2, 1, Math.max(1, len - 1));

      // 4) the step labels, lower-left, from when each is said until the next (5 seconds at most)
      const kept = steps.filter((s) => s.t < tr - 1);
      kept.forEach((s, k) => {
        const end = Math.min(k + 1 < kept.length ? kept[k + 1].t - 0.2 : tr, s.t + 5);
        const px = 36, w = widthOf(s.label, px) + px * 1.3;
        texts.push(text({ text: s.label, start: s.t, dur: Math.max(0.5, end - s.t), size: U(px), color: INK, strokeW: 0, boxOn: true, boxColor: WHITE,
          boxOpacity: 0.96, boxRadius: 0.5, x: (PAD + w / 2) / FW, y: (STEP_Y + 32) / FH, animIn: "fade", animInLen: 0.15 }));
      });

      // 5) the reveal: one big AFTER near the top, a quiet whoosh and the push-in on the video (the clip's own zoom keyframes)
      texts.push(text({ text: "AFTER", start: tr, dur: Math.min(2.5, len - tr), size: U(150), weight: 900, strokeW: 0.08,
        x: 0.5, y: AFTER_CY / FH, animIn: "pop", animInLen: 0.2 }));
      if (ed.hasSound("whoosh")) sfx.push({ name: "whoosh", start: Math.max(0, tr - 0.12), gain: 0.3, why: "the reveal" });
      const zoom = [[0, 1, "linear"], [tr, 1, "out"], [Math.min(len, tr + 0.3), 1.08, "linear"], [Math.min(len, tr + 2.8), 1.04, "linear"]];

      return {
        clip: { zoom: 1, kf: { zoom: zoom } },
        texts: texts,
        sfx: sfx,
        captions: { style: "classic", y: 0.615 },
        summary: "Reveal at " + tr.toFixed(1) + " s" + (hookText ? ", job line \"" + hookText + "\"" : "") +
          (kept.length ? ", steps: " + kept.map((s) => s.label).join(", ") : "")
      };
    }
  });
})();
