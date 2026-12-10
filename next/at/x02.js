/* ═══════════════════════════════════════════════════════════
   next/at/x02.js: Chair chat reveal (auto template reveal-chair)
   Made from the wave-2 template X02 in ethlenos-dev (NO UPLOAD/autotemplate, nw_x02.py on the shared reveal
   engine nw_reveal.py, from real barber and salon makeover videos).

   One video of a client in the chair: you ask what they want, they answer, you do the work, then you show them
   ("turn around", "let's see it") and they react. Calm by design: your video fills the frame and the only things
   added are
     - a small white BEFORE tag top-left for the first 2 seconds
     - what the client asked for, in quotes, near the top, from the moment they say it until the reveal
     - at the reveal: a quick push-in on the video that settles, a quiet whoosh and a small AFTER tag
     - your closing question ("Rate it one to ten?") on a small white card, only if you ask one
     - big captions, the spoken word green, a little below the middle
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
  const PAD = 56, TAG_Y = 172, QUOTE_Y = 320, MAX_WANT_WORDS = 10;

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
  // the small white tag top-left (BEFORE / AFTER)
  function tag(word, start, dur) {
    const px = 34, w = widthOf(word, px) + px * 1.3;
    return text({ text: word, start: start, dur: dur, size: U(px), color: INK, strokeW: 0, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.5,
      x: (PAD + w / 2) / FW, y: TAG_Y / FH, animIn: "fade", animInLen: 0.15 });
  }

  /* Can these words carry the template? Too few for the video's length (talking well under ~1.2 words a second), or
     the same few words over and over (song lyrics: the speech model hears words in music) means no. */
  function speechProblem(words, len) {
    const toks = words.map((w) => norm(w.w)).filter(Boolean);
    if (!len || toks.length < 6 || toks.length / len < 1.2) return "few";
    let same = 0; for (let i = 1; i < toks.length; i++) if (toks[i] === toks[i - 1]) same++;
    const grams = [], cnt = {};
    for (let i = 0; i + 2 < toks.length; i++) { const g = toks[i] + " " + toks[i + 1] + " " + toks[i + 2]; grams.push(g); cnt[g] = (cnt[g] || 0) + 1; }
    const rep = grams.filter((g) => cnt[g] >= 3).length / Math.max(1, grams.length);
    if (same / Math.max(1, toks.length - 1) > 0.2 || rep > 0.3) return "music";
    return "";
  }
  const SAY_IT = "This template follows what you say. Say each step out loud, then try again.";

  // the index just past a phrase said at word i (the phrase may be one word of the transcript holding two)
  function endOf(words, i, phrase) {
    const want = norm(phrase);
    let s = "";
    for (let k = i; k < Math.min(words.length, i + 14); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
    return Math.min(words.length - 1, i);
  }

  T.add({
    id: "reveal-chair", name: "Chair chat reveal", lane: "change", look: "talk",
    about: "A client makeover in one video. What they asked for stays up in quotes while you work, then the reveal gets a quick push-in and a small AFTER tag as they see it.",
    steps: ["Film the client in the chair: ask what they want, do the work, then show them the result", "Ethlenos listens for what they ask for and for your reveal words", "Their ask shows in quotes until the reveal. You can change any of it after"],
    needs: [
      { id: "one", say: "One video, from the chat in the chair to their reaction (join your clips first if you filmed several)", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Ask what they want and keep their answer in. Say \"turn around\" or \"let's see it\" right before you show them. Ask your client before you post", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/x02.mp4",
    poster: "next/at/x02.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Chair chat reveal\". A barber, stylist, nail tech or makeup artist films one video of a client: they ask what the client wants, the client answers, the work is done, then the client is shown the result and reacts. What the client asked for shows in quotes near the top from when it is said until the reveal; at the reveal the video pushes in and a small AFTER tag shows; a closing question the creator asks (\"rate it\") shows on a small card.\n" +
        "RULES: only what is actually said. Every \"say\" is the transcript word(s) copied exactly as written (even misheard), in spoken order. \"want\" is the client's own words for what they want, 3 to 10 words, the heart of the ask (e.g. \"shorter on the sides, keep the length on top\"); leave it empty if they never say it. \"reveal\" is the word(s) the creator says right before the client sees the result (e.g. turn around, let's see it, are you ready, three two one); empty if there are none. \"reaction\" is the client's first words after seeing it. \"question\" only if the creator asks the viewers or the client to rate or judge it after the reveal: its \"say\" is where it starts and its \"text\" is the question as said, max 26 letters (numbers may be written as digits). If the transcript is song lyrics or not a conversation at all, return {\"notTalk\": true}.\n" +
        "JSON to return:\n{\n \"want\": {\"say\": \"\"},\n \"reveal\": {\"say\": \"\"},\n \"reaction\": {\"say\": \"\"},\n \"question\": {\"say\": \"\", \"text\": \"\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed) {
      const len = ed.length;
      const sp = speechProblem(words, len);
      if (sp === "music") throw new Error("This sounds like music rather than talking. " + SAY_IT);
      if (sp) throw new Error(SAY_IT);
      if (!A || typeof A !== "object" || A.notTalk) throw new Error(SAY_IT);
      const sayOf = (k) => String((A[k] && A[k].say) || "").trim();

      // 1) the client's ask (shown only if it is short and comes before the reveal)
      const want = sayOf("want");
      let wi = want ? findSaid(words, want, 0) : -1;
      const wantN = norm(want).split(" ").filter(Boolean).length;
      if (wantN > MAX_WANT_WORDS) wi = -1;

      // 2) the reveal: just after the reveal words (in the last three quarters, after the ask); else just before the reaction
      const after = wi >= 0 ? endOf(words, wi, want) + 1 : 0;
      const lateFrom = (() => { let i = after; while (i < words.length && words[i].s < 0.25 * len) i++; return i; })();
      let tr = -1, how = "";
      const rv = sayOf("reveal");
      if (rv) {
        let ri = findSaid(words, rv, lateFrom); if (ri < 0) ri = findSaid(words, rv, after);
        if (ri >= 0) { tr = words[endOf(words, ri, rv)].e + 0.2; how = "your reveal words"; }
      }
      const re = sayOf("reaction");
      if (tr < 0 && re) {
        const ji = findSaid(words, re, lateFrom);
        if (ji >= 0) { tr = Math.max(words[Math.max(0, after - 1)] ? words[Math.max(0, after - 1)].e : 0, words[ji].s - 0.8); how = "the reaction"; }
      }
      if (tr < 0) throw new Error("The reveal wasn't heard. Say \"turn around\" or \"let's see it\" right before you show the result, then try again.");
      tr = clamp(tr, 1, Math.max(1, len - 1));

      const texts = [], sfx = [];
      // 3) BEFORE, top-left, the first 2 seconds (the 'before' is in frame 1)
      const bEnd = Math.min(2.2, tr - 0.3);
      if (bEnd > 0.8) texts.push(tag("BEFORE", 0, bEnd));

      // 4) the ask, in quotes, from when it is said until the reveal: the transcript's own words
      let wantText = "";
      if (wi >= 0 && words[wi].s < tr - 1) {
        const last = endOf(words, wi, want);
        wantText = words.slice(wi, last + 1).map((w) => String(w.w).trim()).join(" ").replace(/^[\s,.!?;:]+|[\s,.!?;:]+$/g, "");
        if (wantText) {
          const W2 = wrap2("“" + wantText + "”", 60, FW - 2 * PAD - 40, 40);
          const lh = W2.px * 1.18;
          texts.push(text({ text: W2.lines.join("\n"), start: words[wi].s, dur: Math.max(0.5, tr - 0.15 - words[wi].s), size: U(W2.px), strokeW: 0.1,
            x: 0.5, y: (QUOTE_Y + (lh * W2.lines.length) / 2) / FH, animIn: "fade", animInLen: 0.2 }));
        }
      }

      // 5) the reveal: AFTER, a quiet whoosh and the push-in on the video (the clip's own zoom keyframes)
      texts.push(tag("AFTER", tr, Math.min(2.2, len - tr)));
      if (ed.hasSound("whoosh")) sfx.push({ name: "whoosh", start: Math.max(0, tr - 0.12), gain: 0.3, why: "the reveal" });
      const zoom = [[0, 1, "linear"], [tr, 1, "out"], [Math.min(len, tr + 0.3), 1.08, "linear"], [Math.min(len, tr + 2.8), 1.04, "linear"]];

      // 6) the closing question on a white card, only if it is said after the reveal
      let q = "";
      const qs = A.question && String(A.question.say || "").trim(), qt = A.question && String(A.question.text || "").replace(/\s+/g, " ").trim().slice(0, 26);
      if (qs && qt) {
        let from = 0; while (from < words.length && words[from].s < tr - 0.5) from++;
        const qi = findSaid(words, qs, from);
        if (qi >= 0 && words[qi].s < len - 0.6) {
          q = qt;
          texts.push(text({ text: qt, start: words[qi].s, dur: len - words[qi].s, size: U(50), color: INK, strokeW: 0, boxOn: true, boxColor: WHITE, boxOpacity: 0.98, boxRadius: 0.3,
            x: 0.5, y: (QUOTE_Y + 70) / FH, animIn: "pop", animInLen: 0.25 }));
        }
      }

      return {
        clip: { zoom: 1, kf: { zoom: zoom } },
        texts: texts,
        sfx: sfx,
        captions: { style: "hustle-green", y: 0.615 },
        summary: "Reveal at " + tr.toFixed(1) + " s (" + how + ")" + (wantText ? ", their ask in quotes until then" : "") + (q ? ", closing question \"" + q + "\"" : "")
      };
    }
  });
})();
