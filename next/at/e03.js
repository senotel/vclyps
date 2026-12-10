/* ═══════════════════════════════════════════════════════════
   next/at/e03.js: Did you know? (auto template tips-didyouknow)
   Made from the Expert tips format E03 in ethlenos-dev (NO UPLOAD/autotemplate, nw_e03.py and the shared point
   engine nw_tips.py, ten real "Why did no one tell me that? Part 5" / "Did you know that ..." shorts).

   One take of you talking to the camera. You open with the curiosity line (and the part number if it is a series),
   then say one to four short facts, one sentence each, and end with what to do. Calm by design: you fill the frame
   and the only things added are
     - a small white box with your opening line, at chest height, from the start until the first fact
     - a small dark "Part 3" tag under it, from the moment you say "part three" (only when you say one)
     - per fact, a small red box in the same place with the fact in your words, from the moment you start saying it
       until the next fact (the last one stays to the end)
     - under it, a small white chip with the number you say ("30 minutes", "1,350 ppm"), from when you say it, at
       most two in a video
     - a gentle punch-in on each new fact (the clip's own zoom keyframes)
     - plain captions, low, under the boxes
   Everything is plain editor texts and clip keyframes, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  function start() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    if (T.get && T.get("tips-didyouknow")) return true;
    const findSaid = T._findSaid, norm = T.norm;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter";
    const RED = "#e5322d", WHITE = "#ffffff", INK = "#16161a";
    const TOP = 1010, MAXW = 892, MAX_FACTS = 4, MAX_KEYS = 2, LINE = 1.15, CAP_Y = 0.77;
    const TALK = "This template follows what you say. Say each fact out loud, then try again.";
    const MUSIC = "This sounds like music more than talking. This template follows what you say: say each fact out loud, then try again.";
    const NUMW = { 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten" };

    let ctx = null;
    function widthOf(text, px, weight) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px " + FONT + ", system-ui, sans-serif";
      return ctx.measureText(String(text)).width;
    }
    /* A short text into at most two lines that fit maxW, at the biggest pixel height from px down to min. Two lines are
       split where the longer one is shortest, so no lone word hangs on the second line. */
    function fitLines(text, px, maxW, min) {
      const ws = String(text).split(/\s+/).filter(Boolean);
      for (let z = px; z >= min; z -= 2) {
        if (widthOf(ws.join(" "), z) <= maxW) return { lines: [ws.join(" ")], px: z };
        let best = null;
        for (let k = 1; k < ws.length; k++) {
          const a = ws.slice(0, k).join(" "), b = ws.slice(k).join(" "), w = Math.max(widthOf(a, z), widthOf(b, z));
          if (w <= maxW && (!best || w < best.w)) best = { w: w, lines: [a, b] };
        }
        if (best) return { lines: best.lines, px: z };
      }
      return { lines: [ws.join(" ")], px: min };
    }
    // a text's box height in frame pixels (the editor's box: the lines plus 0.32 x size padding, 1.2 of it in height)
    const boxH = (n, px) => n * px * LINE + px * 0.32 * 1.2;
    // cut to max letters at a word
    function short(s, max) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
      if (s.length <= max) return s;
      const cut = s.slice(0, max + 1).lastIndexOf(" ");
      return (cut > max * 0.5 ? s.slice(0, cut) : s.slice(0, max)).replace(/[,;:.\-]+$/, "");
    }
    const cap1 = (s) => s.replace(/^./, (c) => c.toUpperCase());

    /* The speech check: the shared one (next/at/_speech.js) when it has loaded, else the plain words-per-second rule.
       Under ~1.2 words a second (music, ASMR, silence, where the speech model invents a few words) or words that come
       back like song lyrics: the build stops with a kind, plain line. */
    function speech(words, len) {
      if (window.EthSpeech && window.EthSpeech.check) {
        const r = window.EthSpeech.check(words, len);
        return r.ok ? "" : r.reason === "lyrics" ? MUSIC : TALK;
      }
      const n = words.filter((w) => norm(w.w)).length;
      return n >= 12 && n / Math.max(1, len) >= 1.2 ? "" : TALK;
    }

    T.add({
      id: "tips-didyouknow", name: "Did you know?", lane: "talk", look: "talk",
      about: "You, to the camera: \"Why did no one tell me this? Part 3.\" Your opening line shows in a small box, then a small red box names each fact as you say it.",
      steps: ["You open with your question (and the part number, if it's a series), then say each fact in a sentence", "Ethlenos listens for your opening line, each fact and any number you say", "A small box shows each one as you say it. You can change any of it after"],
      needs: [
        { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
        { id: "len", say: "15 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 12 && m[0].duration <= 150, wait: (m) => m.length === 1 && !m[0].duration },
        { id: "say", say: "Start with your question or \"did you know\" (and \"part 3\" if it's a series), then say each fact in one sentence and what to do about it. 1 to 4 facts", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
      ],
      tokens: 3,
      preview: "next/at/e03.mp4",
      poster: "next/at/e03.jpg",
      prompt(words, opt) {
        opt = opt || {};
        const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Did you know?\". An expert talks to the camera: a curiosity line first (\"Why did no one tell me that? Part five.\", \"Did you know that ...\"), then 1 to " + MAX_FACTS + " short facts, one after another, then what to do. A small box shows the opening line at the start, a small \"Part N\" tag under it if a part number is said, a small red box names each fact from when its sentence starts, and a small chip shows a number or measurement when it is said.\n" +
          "RULES: Use only what the creator actually says: never add a fact, a number, a result, a price, a product or a promise. Each \"say\"/\"partSay\"/\"keySay\" is transcript word(s) copied exactly as written (even misheard), each after the one before it. \"hook\" is the opening line in the creator's words, split into two short lines. \"part\" is the series number only if the creator says \"part N\", else empty. Facts in spoken order; a fact's \"say\" is the first 2-4 words of the sentence that states it; \"text\" is that fact in short plain words from what is said. \"key\" only when a number or measurement is said for that fact (\"30 minutes\", \"1,350 ppm\"), at most " + MAX_KEYS + " in all; else leave key and keySay empty. If the transcript states no fact at all, return {\"facts\": []}.\n" +
          "JSON to return:\n{\n \"hook\": [\"line one, max 24 letters\", \"line two, max 24 letters\"],\n \"part\": \"the number if said, else empty\",\n \"partSay\": \"the transcript word(s) where the part is said, or empty\",\n" +
          " \"facts\": [{\n  \"say\": \"the transcript word(s) where the fact's sentence starts\",\n  \"text\": \"max 44 letters\",\n  \"keySay\": \"the transcript word(s) where the number is said, or empty\",\n  \"key\": \"max 18 letters, or empty\"\n }]\n}\n" +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed) {
        const len = ed.length;
        const why = speech(words, len);
        if (why) throw new Error(why);
        if (!A || !Array.isArray(A.facts) || !A.facts.length) throw new Error("No fact was heard. Start with your question, then say each fact in one sentence, and try again.");

        // 1) each fact where its sentence starts, in order
        const F = [];
        let from = 0;
        A.facts.forEach((f) => {
          if (!f || F.length >= MAX_FACTS) return;
          const text = short(f.text, 44);
          const i = f.say ? findSaid(words, String(f.say), from) : -1;
          if (!text || i < 0) return;
          F.push({ i: i, t: words[i].s, text: cap1(text), key: short(f.key, 18), keySay: String(f.keySay || "").trim() });
          from = i + 1;
        });
        if (!F.length) throw new Error("No fact could be matched to what you said. Start with your question, then say each fact in one sentence, and try again.");
        let keys = 0;
        F.forEach((f, k) => {
          f.end = k + 1 < F.length ? F[k + 1].t - 0.05 : len;
          f.keyAt = -1;
          if (keys < MAX_KEYS && f.key && f.keySay) {
            const j = findSaid(words, f.keySay, f.i);
            if (j >= 0 && words[j].s < f.end - 0.6) { f.keyAt = Math.max(words[j].s, f.t + 0.4); keys++; }
          }
        });

        const texts = [];
        const box = (o) => Object.assign({ font: FONT, weight: 700, color: WHITE, boxOn: true, boxColor: RED, boxOpacity: 1, boxRadius: 0.3,
          strokeW: 0, shadow: false, x: 0.5, animIn: "fade", animInLen: 0.2 }, o);

        // 2) the opening line, from the start until the first fact (left out when the first fact comes right away)
        const hook = (Array.isArray(A.hook) ? A.hook : [A.hook]).map((x) => short(x, 26)).filter(Boolean).slice(0, 2);
        const hEnd = F[0].t - 0.1;
        let y = TOP;
        if (hook.length && hEnd >= 1.0) {
          let px = 56; while (px > 40 && Math.max.apply(null, hook.map((l) => widthOf(l, px))) > MAXW) px -= 2;
          const h = boxH(hook.length, px);
          texts.push(box({ text: hook.join("\n"), start: 0, dur: hEnd, size: U(px), color: INK, boxColor: WHITE, y: (y + h / 2) / FH, animInLen: 0.15 }));
          y += h + 10;
        }
        // 3) "Part 3" under it, from the moment it is said, only if it is said before the first fact
        const part = String(A.part == null ? "" : A.part).replace(/[^0-9]/g, "");
        if (part) {
          let p = -1;
          for (const ph of [String(A.partSay || ""), "part " + part, NUMW[+part] ? "part " + NUMW[+part] : ""]) { if (ph.trim() && (p = findSaid(words, ph, 0)) >= 0) break; }
          if (p >= 0 && words[p].s < hEnd - 0.5) {
            const ph = 44, h = boxH(1, ph);
            texts.push(box({ text: "Part " + part, start: words[p].s, dur: hEnd - words[p].s, size: U(ph), boxColor: INK, y: (y + h / 2) / FH, animIn: "pop", animInLen: 0.2 }));
          }
        }

        // 4) per fact: the red box, and the white number chip under it when the number is said
        F.forEach((f) => {
          const r = fitLines(f.text, 54, MAXW, 40);
          const rh = boxH(r.lines.length, r.px);
          texts.push(box({ text: r.lines.join("\n"), start: f.t, dur: Math.max(0.5, f.end - f.t), size: U(r.px), y: (TOP + rh / 2) / FH, animIn: "pop", animInLen: 0.25 }));
          if (f.keyAt >= 0) {
            const kp = 48, kh = boxH(1, kp);
            texts.push(box({ text: f.key, start: f.keyAt, dur: Math.max(0.4, f.end - f.keyAt), size: U(kp), color: INK, boxColor: WHITE,
              y: (TOP + rh + 10 + kh / 2) / FH, animInLen: 0.2 }));
          }
        });

        // 5) the punch-in: on each fact the clip eases (0.3 s) in to 1.07, out to 1, in again ...
        const zoom = [[0, 1, "linear"]];
        let prev = 1;
        F.forEach((f, k) => {
          const to = k % 2 === 0 ? 1.07 : 1, s = Math.max(0.01, f.t);
          zoom.push([s, prev, "out"], [s + 0.3, to, "linear"]);
          prev = to;
        });

        return {
          clip: { zoom: 1, kf: { zoom: zoom } },
          texts: texts,
          sfx: [],
          captions: { style: "classic", y: CAP_Y },
          summary: (part ? "Part " + part + ", " : "") + F.length + (F.length === 1 ? " fact: " : " facts: ") + F.map((f) => f.text).join("; ")
        };
      }
    });
    return true;
  }
  if (!start()) {
    // the template list may load after this file: try again once the page is ready
    const again = () => { if (!start()) setTimeout(start, 300); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", again); else setTimeout(again, 0);
  }
})();
