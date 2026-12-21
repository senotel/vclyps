/* ═══════════════════════════════════════════════════════════
   next/at/x03.js: Customer fix story (auto template reveal-fix)
   Made from the wave-2 template X03 in ethlenos-dev (NO UPLOAD/autotemplate, nw_x03.py on the shared reveal
   engine nw_reveal.py, from real repair, cleaning and lawn-care videos told by the owner over the work).

   One video, told by you over the job: start with the customer's problem in one sentence, talk over the fix,
   then show the finished job ("here it is", "all done") and end with one line about the customer. Calm by
   design: your video fills the frame and the only things added are
     - the customer's problem, in your own words, as two big white lines in the upper third for the first
       seconds, each line showing as you say it
     - at the result: a gentle push-in on the video that settles, a quiet whoosh and a plain white AFTER above
       the work, held to the end
     - small white captions, low in the frame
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
  const WHITE = "#ffffff";
  const PAD = 56, HOOK_CY = 470, HOOK_PX = 76, HOOK_MIN = 52, AFTER_CY = 400, MAX_HOOK_CHARS = 52;
  // a told story runs 2.3 to 4.3 words a second in the real ones; music the speech model "heard" sits near 1.2
  // RA-6 2026-12-14: was 1.6, which refused a real 35 s bike-fix story told at 1.56 words a second (the held, quiet
  // reveal at the end pulls the rate down); music is still caught by the shared check (fewer than 6 words, or lyrics)
  const MIN_WPS = 1.3;
  const SAY_IT = "This template follows what you say. Say each step out loud, then try again.";
  const NO_PROBLEM = "The customer's problem wasn't heard at the start. Start by saying their problem in one sentence, then try again.";
  const NO_RESULT = "The finished result wasn't heard. Say \"here it is\" or \"all done\" as you show the finished job, then try again.";

  let ctx = null;
  function widthOf(text, px, weight, font) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 800) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
    return ctx.measureText(String(text)).width;
  }
  // the words on one line if they fit, else two balanced lines; the size shrinks (to min) until they fit
  function split2(parts, px, maxW, min, weight, font) {
    const wd = (t) => widthOf(t, px, weight, font);
    for (; px >= min; px -= 2) {
      if (wd(parts.join(" ")) <= maxW) return { cut: parts.length, px: px };
      let best = null;
      for (let k = 1; k < parts.length; k++) {
        const m = Math.max(wd(parts.slice(0, k).join(" ")), wd(parts.slice(k).join(" ")));
        if (m <= maxW && (!best || m < best.m)) best = { m: m, cut: k };
      }
      if (best) return { cut: best.cut, px: px };
    }
    return { cut: parts.length, px: min };
  }
  function text(o) {
    return Object.assign({ color: WHITE, font: FONT, weight: 800, strokeColor: "#000000", strokeW: 0.1, shadow: false,
      x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2 }, o);
  }

  /* Can these words carry the template? The app's shared check (next/at/_speech.js) when it is loaded, else the same
     rule here: too few words for the video's length, or the same few words over and over (song lyrics). */
  function speech(words, len) {
    const toks = words.map((w) => norm(w.w)).filter(Boolean);
    const wps = len ? toks.length / len : 0;
    if (window.EthSpeech && window.EthSpeech.check) {
      const r = window.EthSpeech.check(words, len);
      if (!r.ok) return r.message || SAY_IT;
    } else {
      if (toks.length < 6 || wps < 1.2) return SAY_IT;
      let same = 0; for (let i = 1; i < toks.length; i++) if (toks[i] === toks[i - 1]) same++;
      const cnt = {}, grams = [];
      for (let i = 0; i + 3 < toks.length; i++) { const g = toks.slice(i, i + 4).join(" "); grams.push(g); cnt[g] = (cnt[g] || 0) + 1; }
      const rep = grams.filter((g) => cnt[g] > 1).length / Math.max(1, grams.length);
      if (same / Math.max(1, toks.length - 1) > 0.2 || rep > 0.3) return "This sounds like music more than talking. " + SAY_IT;
    }
    if (wps < MIN_WPS) return SAY_IT;
    return "";
  }

  // the index of the last word of a phrase said from word i (a heard word may hold two of the phrase's)
  function endOf(words, i, phrase) {
    const want = norm(phrase);
    let s = "";
    for (let k = i; k < Math.min(words.length, i + 20); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
    return Math.min(words.length - 1, i);
  }
  const tidy = (w) => String(w).trim().replace(/^[\s,.!?;:"“”]+|[\s,.!?;:"“”]+$/g, "");

  /* 0.128.0 formats: more looks of the same fix story, each copied from one real repair or service video (or made
     plain). FORMATS[0] is the look this template always had. Places are pixels on the 1080 x 1920 frame.
     hook:   big = the problem in two big white capital lines in the upper third, each as it is said (first look) /
             cyan = the same in pale blue capitals at the middle / serif = a plain serif line, not in capitals /
             chip = black words on a white chip at the top / plain = one small white line at the top / none
     hookY:  the middle of the problem's lines
     after:  plain = a plain white AFTER above the work (first look) / small = a small "After", not in capitals / none;
             afterY its height, afterPx its size
     zoom / whoosh: the push-in and the quiet whoosh at the result; cap / capY: the caption style and height */
  const SERIF = "DM Serif Display";
  const FORMATS = [
    { id: "classic", name: "Big problem lines", ref: "https://www.tiktok.com/@sbmowing/video/7204648505346903342",
      hook: "big", hookY: HOOK_CY, after: "plain", afterY: AFTER_CY, afterPx: 64, zoom: true, whoosh: true, cap: "classic", capY: 0.77 },
    { id: "small-after", name: "Small After", ref: "https://www.tiktok.com/@massoyanjewelers/video/7659823550035021070",
      hook: "none", after: "small", afterY: 470, afterPx: 56, zoom: false, whoosh: false, cap: "minimal", capY: 0.77 },
    { id: "after-on-hand", name: "AFTER in the middle", ref: "https://www.tiktok.com/@massoyanjewelers/video/7411290302960405802",
      hook: "none", after: "plain", afterY: 1100, afterPx: 80, zoom: false, whoosh: false, cap: "minimal", capY: 0.1 },
    { id: "top-captions", name: "Captions on top", ref: "https://www.tiktok.com/@massoyanjewelers/video/7457641876615712046",
      hook: "none", after: "plain", afterY: 440, afterPx: 64, zoom: false, whoosh: false, cap: "minimal", capY: 0.1 },
    { id: "story-only", name: "Captions only", ref: "https://www.tiktok.com/@massoyanjewelers/video/7380914943446535467",
      hook: "none", after: "none", zoom: false, whoosh: false, cap: "minimal", capY: 0.1 },
    { id: "blue-caps", name: "Blue capitals", ref: "https://www.tiktok.com/@timthelawnmowerman/video/7156052992611945729",
      hook: "cyan", hookY: 960, after: "none", zoom: false, whoosh: false, cap: "classic", capY: 0.77 },
    { id: "quiet", name: "Low captions", ref: "https://www.tiktok.com/@thesweetimpact/video/7486282237554593066",
      hook: "none", after: "none", zoom: false, whoosh: false, cap: "classic", capY: 0.8 },
    { id: "serif-title", name: "Serif title", ref: "https://www.tiktok.com/@chuckthejeweler/video/7512481375656742187",
      hook: "serif", hookY: 560, after: "none", zoom: false, whoosh: false, cap: "one-word", capY: 0.62 },
    { id: "top-chip", name: "Chip on top", ref: "https://www.tiktok.com/@idoctoruk/video/7457563404836900129",
      hook: "chip", hookY: 230, after: "none", zoom: false, whoosh: false, cap: "classic", capY: 0.77 },
    { id: "to-camera", name: "Middle captions", ref: "https://www.tiktok.com/@cobblerexpress60/video/7509245834114960671",
      hook: "none", after: "none", zoom: false, whoosh: false, cap: "minimal", capY: 0.6 },
    { id: "problem-line", name: "Problem line", ref: "made",
      hook: "plain", hookY: 250, after: "small", afterY: 250, afterPx: 56, zoom: false, whoosh: false, cap: "classic", capY: 0.77 },
    /* progress look (AT/examples/progress RESEARCH-A A6, a trainer showing a learner's first try next to the fixed one):
       at the result the frame splits for up to 3 s, the start of the video (the problem) on the left and the result on
       the right, each half under one small word; then the result plays on full frame */
    { id: "side-by-side", name: "Side by side end", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
      hook: "plain", hookY: 250, after: "split", zoom: false, whoosh: false, cap: "classic", capY: 0.62 }
  ];

  T.add({
    id: "reveal-fix", name: "Customer fix story", lane: "change", look: "talk",
    about: "Tell a customer's job over the work: their problem shows big as you say it, then the finished result gets a gentle push-in and a plain AFTER.",
    steps: ["Say the customer's problem in one sentence, talk over the fix, then show the finished job", "Ethlenos listens for the problem and for when you show the result", "The problem shows big at the start and AFTER at the result. You can change any of it after"],
    needs: [
      { id: "one", say: "One video, from the problem to the finished job (join your clips first if you filmed several)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Talk all the way through: start with the customer's problem, say what you're doing, and say \"here it is\" or \"all done\" as you show the result. Use first names only, and ask your customer before you post", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 3,
    preview: "next/at/x03.mp4?v=rb1219",
    poster: "next/at/x03.jpg?v=rb1219",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Customer fix story\". A business owner (repairs, cleaning, detailing, lawn care, custom orders) narrates one video over a job for a customer: first the customer's problem, then the fix step by step, then the finished result and a last line about the customer. The problem shows in big letters at the start; at the result the video pushes in and a plain AFTER shows.\n" +
        "RULES: only what is actually said. Every \"say\" is transcript word(s) copied exactly as written (even misheard), in spoken order. \"problem\" is the heart of the customer's problem in 3 to 9 words, said near the start, at most 48 letters (e.g. \"lost the diamond from this ring\"); copy a run of words, don't summarise. \"result\" is the word(s) the creator says as the finished job is shown (e.g. here it is, all done, finished, and there we are, now they fit perfectly); empty if there are none. \"closing\" is the start of the creator's last line about the customer after the result, 3 to 8 words; empty if none. If the transcript is song lyrics, or nobody tells a job, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"problem\": {\"say\": \"\"},\n \"result\": {\"say\": \"\"},\n \"closing\": {\"say\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      const len = ed.length;
      const sp = speech(words, len);
      if (sp) throw new Error(sp);
      if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      const sayOf = (k) => String((A[k] && A[k].say) || "").trim();

      // 1) the problem: said in the first 40% of the video
      const prob = sayOf("problem");
      let pi = prob ? findSaid(words, prob, 0) : -1;
      if (pi >= 0 && words[pi].s > 0.4 * len) pi = -1;
      if (pi < 0) throw new Error(NO_PROBLEM);
      const pe = endOf(words, pi, prob);
      const probEnd = words[pe].e;

      // 2) the result: after the problem, in the last 60% (searched from a quarter in, as the engine does)
      const rs = sayOf("result");
      let tr = -1;
      if (rs) {
        let from = pe + 1; while (from < words.length && words[from].s < 0.25 * len) from++;
        let ri = findSaid(words, rs, from); if (ri < 0) ri = findSaid(words, rs, pe + 1);
        if (ri >= 0) tr = words[endOf(words, ri, rs)].e + 0.2;
      }
      if (tr < 0.4 * len) throw new Error(NO_RESULT);
      tr = clamp(tr, 1, Math.max(1, len - 1));

      const texts = [], sfx = [];
      // 3) the problem, big, in the upper third: each line from when its first word is said (the transcript's own words)
      let parts = words.slice(pi, pe + 1).map((w) => tidy(w.w)).filter(Boolean);
      let hookText = "", hookShown = false, hookE = probEnd;
      /* RB-PX 2026-12-19: a problem over MAX_HOOK_CHARS used to vanish (no big lines at all). Now it keeps its said words
         up to the last one that fits, never ending on a joining word ("…buried under"), and needs 3 words or more */
      if (parts.join(" ").length > MAX_HOOK_CHARS) {
        const JOIN = /^(a|an|the|and|or|but|so|of|to|in|on|at|for|with|under|over|from|by|was|were|is|are|had|has|have|her|his|their|my|our|your|its|this|that|because|she|he|they|we|i|it|just|really|so|very|all)$/i;
        let k = parts.length;
        while (k > 0 && (parts.slice(0, k).join(" ").length > MAX_HOOK_CHARS || JOIN.test(parts[k - 1]))) k--;
        if (k >= 3) {
          // the transcript word that holds the k-th kept part
          let n = 0, j = pi;
          for (; j <= pe; j++) { if (!tidy(words[j].w)) continue; if (++n === k) break; }
          parts = parts.slice(0, k); hookE = words[Math.min(j, pe)].e;
        }
      }
      if (parts.length && parts.join(" ").length <= MAX_HOOK_CHARS && F.hook !== "none") {
        hookText = parts.join(" ");
        const hookEnd = Math.min(Math.max(hookE + 1.2, 3.0), words[pi].s + 5.5, tr - 0.3);
        if (F.hook === "big" || F.hook === "cyan") {
          const up = parts.map((p) => p.toUpperCase());
          const sp2 = split2(up, HOOK_PX, FW - 2 * PAD - 20, HOOK_MIN);
          const lines = sp2.cut < up.length ? [[0, sp2.cut], [sp2.cut, up.length]] : [[0, up.length]];
          const lh = sp2.px * 1.12;
          const top = F.hookY - (lh * lines.length) / 2;
          // the start of each line: its first word, found among the hook's heard words
          lines.forEach((ln, k) => {
            let first = pi;
            for (let n = 0, j = pi; j <= pe; j++) { if (!tidy(words[j].w)) continue; if (n === ln[0]) { first = j; break; } n++; }
            const st = words[first].s;
            if (hookEnd - st < 0.4) return;
            texts.push(text({ text: up.slice(ln[0], ln[1]).join(" "), start: st, dur: hookEnd - st, size: U(sp2.px), strokeW: 0.12,
              color: F.hook === "cyan" ? "#8fe3ff" : WHITE, x: 0.5, y: (top + lh * (k + 0.5)) / FH, animIn: "rise", animInLen: 0.2 }));
          });
        } else {
          // one block for the whole problem, from its first word
          const st = words[pi].s, dur = Math.max(0.5, hookEnd - st);
          const look = F.hook === "serif" ? { font: SERIF, weight: 400, px: 72, min: 50, strokeW: 0.04, shadow: true, shOpacity: 0.6, shBlur: 0.3 }
            : F.hook === "chip" ? { font: FONT, weight: 600, px: 54, min: 40, strokeW: 0, color: "#141418", boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.25 }
            : { font: FONT, weight: 700, px: 50, min: 36, strokeW: 0.09 };
          const sp2 = split2(parts, look.px, F.hook === "chip" ? 760 : FW - 2 * PAD - 80, look.min, look.weight, look.font);
          const txt = sp2.cut < parts.length ? parts.slice(0, sp2.cut).join(" ") + "\n" + parts.slice(sp2.cut).join(" ") : parts.join(" ");
          const L = Object.assign({}, look); delete L.px; delete L.min;
          texts.push(text(Object.assign(L, { text: txt, start: st, dur: dur, size: U(sp2.px), x: 0.5, y: F.hookY / FH, animIn: "fade", animInLen: 0.2,
            animOut: "fade", animOutLen: 0.2 })));
        }
      }

      hookShown = texts.length > 0;
      // 4) the result: a plain AFTER above the work, the push-in (the clip's own zoom keyframes) and a quiet whoosh
      let aEnd = len;
      if (len - tr > 10) {
        aEnd = tr + 4;
        const cl = sayOf("closing");
        if (cl) {
          let from = 0; while (from < words.length && words[from].s < tr - 0.5) from++;
          const ci = findSaid(words, cl, from);
          if (ci >= 0) aEnd = Math.max(aEnd, Math.min(len, words[endOf(words, ci, cl)].e + 0.6));
        }
      }
      if (F.after === "plain") texts.push(text({ text: "AFTER", start: tr, dur: Math.max(0.5, aEnd - tr), size: U(F.afterPx), strokeW: 0.07,
        shadow: true, shOpacity: 0.5, shBlur: 0.3, shDist: 0.04, shAngle: 90, x: 0.5, y: F.afterY / FH, animIn: "fade", animInLen: 0.2 }));
      else if (F.after === "small") texts.push(text({ text: "After", start: tr, dur: Math.max(0.5, aEnd - tr), size: U(F.afterPx), weight: 600, strokeW: 0.06,
        shadow: true, shOpacity: 0.6, shBlur: 0.3, x: 0.5, y: F.afterY / FH, animIn: "fade", animInLen: 0.3 }));
      // the split: the problem as first filmed (left) beside the result (right), both from the one recording
      const broll = [];
      const vid = (ed.media || []).find((x) => x && x.type === "video");
      const sbs = Math.min(3, len - tr);
      if (F.after === "split" && vid && sbs >= 1.5) {
        const was = Math.max(0, Math.min(words[pi].s, tr - sbs - 0.5));
        [[was, 0.25, "Before", "the problem"], [tr, 0.75, "After", "the result"]].forEach((h) => {
          broll.push({ mediaId: vid.id, start: tr, dur: sbs, in: h[0], x: h[1], y: 0.5, scale: 0.5, cell: { w: 0.5, h: 1 }, shape: "square", name: h[3] });
          texts.push(text({ text: h[2], start: tr, dur: sbs, size: U(52), weight: 700, strokeW: 0.07, shadow: true, shOpacity: 0.55, shBlur: 0.3,
            x: h[1], y: 330 / FH, animIn: "fade", animInLen: 0.15 }));
        });
      }
      if (F.whoosh && ed.hasSound("whoosh")) sfx.push({ name: "whoosh", start: Math.max(0, tr - 0.12), gain: 0.2, why: "the result" });
      const zoom = [[0, 1, "linear"], [tr, 1, "out"], [Math.min(len, tr + 0.3), 1.08, "linear"], [Math.min(len, tr + 2.8), 1.04, "linear"]];

      return {
        clip: F.zoom ? { zoom: 1, kf: { zoom: zoom } } : {},
        texts: texts,
        broll: broll.length ? broll : undefined,
        sfx: sfx,
        // RB-PX 2026-12-19: while the problem shows, the captions leave out the words it already says (they said the
        // same words a second time under it)
        captions: Object.assign({ style: (o && o.capStyle) || F.cap, y: F.capY }, hookShown ? { skip: [{ s: words[pi].s, e: hookE + 0.05 }] } : {}),
        summary: "Result at " + tr.toFixed(1) + " s" + (hookText ? ", the problem at the start (\"" + hookText + "\")" : "") +
          (broll.length ? ", side by side for " + sbs.toFixed(1) + " s" : "")
      };
    }
  });
})();
