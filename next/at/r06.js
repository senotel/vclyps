/* next/at/r06.js: the Auto template "Rate it out of 10" (ranking format R06, built from real rating videos).
   Calm and creator-first: the person fills the frame and nothing is dimmed. A small title line ("RATING 5 SNACKS") sits near
   the top until the first score. Each thing's name shows as plain small text the moment it is said, then ONE big coloured
   digit with a small "/10" pops in the middle of the frame on the score word and leaves about a second later. When the
   person says "the best" and names the winner, one gold line ("BEST: ICE CREAM 10/10") stays to the end. No cards, pills,
   circles, lists or boxes. Everything is plain texts, so it can all be changed by hand afterwards. */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm, clamp = T.clamp;
  // 2026-12-21: a text cut short ends at a word, never inside one (no trailing "and a"); the AI's emoji are dropped (nobody typed them)
  const cutW = (s, n) => { s = String(s || "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim(); if (s.length <= n) return s; const c = s.lastIndexOf(" ", n); return (c > n * 0.4 ? s.slice(0, c) : s.slice(0, n)).replace(/(?:[\s,;:&-]+|\s(?:and|or|a|an|the|of|with|to|in|on|for))+$/i, ""); };
  // the words as said from word i on, as many as the phrase has, without their punctuation
  const saidRun = (words, i, phrase) => { const n = Math.max(1, norm(phrase).split(" ").filter(Boolean).length); return words.slice(i, i + n).map((w) => String(w.w).replace(/^[^\p{L}\p{N}$]+|[^\p{L}\p{N}%+]+$/gu, "")).filter(Boolean).join(" "); };

  // the frame is 1080 x 1920 in the design; a text's size is (px / 1920) * 420 in the editor's units
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const GOLD = "#ffcc33", HOLD = 1.2;            // how long a name and its digit stay after the score is said
  const TITLE_Y = 200, NAME_Y = 340;             // the title line and the name each get their own row
  const DIGIT_Y = 1150, SLASH_Y = 1265, MID_X = 540;
  const NUMW = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  // red (bad) to green (great)
  const COL = ["#ff4545", "#ff4545", "#ff4545", "#ff4545", "#ff7a3c", "#ffb02e", "#ffd83c", "#b8e03c", "#74dc4a", "#33d17a", "#22cf86"];

  // a spoken score: "8", "eight" or "ten" give 0 to 10, anything else gives -1
  function scoreOf(w) {
    const n = norm(w);
    if (/^\d+$/.test(n)) { const v = +n; return v >= 0 && v <= 10 ? v : -1; }
    return NUMW.indexOf(n);
  }

  // how wide a line is (in frame pixels) at a text size, measured in the headline font
  let ctx = null;
  function widthOf(text, size) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    const px = (size / 420) * FH;
    ctx.font = "400 " + px + 'px "Anton", Impact, "Arial Narrow", sans-serif';
    return ctx.measureText(String(text)).width;
  }
  function fit(text, size, maxW, minSize) {
    while (size > minSize && widthOf(String(text).toUpperCase(), size) + size * 0.1 * 4.57 > maxW) size -= 0.5;
    return size;
  }

  // a text in this format's one plain look: Anton capitals, white, a dark outline
  function text(o) {
    return Object.assign({ color: "#ffffff", font: "Anton", weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.07,
      shadow: false, x: 0.5, y: 0.5, animIn: "pop", animInLen: 0.22, animOut: "fade", animOutLen: 0.2 }, o);
  }

  /* 0.128.0 formats: more looks of the same video, each copied from one real rating video (or made plain).
     FORMATS[0] is the look this template always had. build() reads:
     title: big = "RATING 5 SNACKS" near the top until the first score (the first look) / top = a small plain line near
            the top for 3 s / low = a small plain line at chest height for 3 s / pill = a white pill near the top for 3 s /
            boxed = a white boxed line at the top for the whole video / corner = a small dark label top-left for the whole
            video / none
     nameAt: big = each name near the top while it is rated (the first look) / none
     score: big = one big coloured digit with "/10" (the first look) / corner = a small "8/10" upper left that stays until
            the next score / small = a small "8/10" in the middle for a moment / block = "Pizza" and "8/10" as one small
            block near the top until the next thing / top = "8/10" near the top for a moment / pill = a white pill
            "8/10 Pizza" until the next thing / tag = a small dark label "Pizza 8/10" under the corner label / low = a
            medium "8/10" low in the frame with the name over it / none
     best:  big = the gold "BEST: …" line (the first look) / small = one small plain line / none
     pop:   a pop on each score; cap / capY = the caption style (null keeps the captions as they are) */
  const SANS = "Outfit";
  const FORMATS = [
    { id: "classic", name: "Big score digit", ref: "https://www.tiktok.com/@edsta/video/7372586578226482474",
      title: "big", nameAt: "big", score: "big", best: "big", pop: true, cap: "minimal", capY: 0.8 },
    { id: "corner-score", name: "Small score corner", ref: "https://www.tiktok.com/@bigdaddybsfoods/video/7555522392748248342",
      title: "top", nameAt: "none", score: "corner", best: "none", pop: false, cap: "minimal", capY: 0.72 },
    { id: "caption-title", name: "Caption title", ref: "https://www.tiktok.com/@adellacos/video/7505363215518321928",
      title: "low", nameAt: "none", score: "small", best: "none", pop: false, cap: "classic", capY: 0.72 },
    { id: "note-block", name: "Note block", ref: "https://www.tiktok.com/@disneydaydreamingg/video/7371521921353092384",
      title: "top", nameAt: "none", score: "block", best: "none", pop: false, cap: "minimal", capY: 0.74 },
    { id: "score-top", name: "Score up top", ref: "https://www.tiktok.com/@ballingerfamily/video/7467288347480755502",
      title: "none", nameAt: "none", score: "top", best: "none", pop: true, cap: "red-box", capY: 0.7 },
    { id: "white-pill", name: "White pills", ref: "https://www.tiktok.com/@basweetiecandy/video/7430102331334692139",
      title: "pill", nameAt: "none", score: "pill", best: "none", pop: false, cap: "minimal", capY: 0.74 },
    { id: "captions-only", name: "Captions only", ref: "https://www.tiktok.com/@keith_lee125/video/7186772307375885610",
      title: "none", nameAt: "none", score: "none", best: "small", pop: false, cap: "classic", capY: 0.72 },
    { id: "corner-tag", name: "Corner label", ref: "made",   // 2026-12-14: the naughtyfork video has one tiny centred label and no scores, so this look is ours
      title: "corner", nameAt: "none", score: "tag", best: "none", pop: false, cap: "minimal", capY: 0.74 },
    { id: "boxed-title", name: "Boxed title", ref: "https://www.tiktok.com/@cc.campbell/video/7562327715102067989",
      title: "boxed", nameAt: "none", score: "none", best: "none", pop: false, cap: "classic", capY: 0.6 },
    { id: "low-score", name: "Score down low", ref: "made",
      title: "none", nameAt: "none", score: "low", best: "small", pop: false, cap: "minimal", capY: 0.3 },
    { id: "title-and-best", name: "Title and best", ref: "made",
      title: "top", nameAt: "none", score: "none", best: "small", pop: false, cap: "black-bar", capY: 0.72 }
  ];
  T.add({
    id: "rank-rate-10", name: "Rate it out of 10", lane: "rank",
    about: "Try things one by one and rate each out of ten. Each score pops up big as you say it, and the best one gets its own line at the end.",
    steps: ["Say what you're rating, then name each thing and say its score out of ten", "Ethlenos listens for each name and score", "The names, big scores and the best line fill in as you talk. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you trying 2 to 6 things in turn", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say each thing's name, then its score: \"next, the burger… six out of ten\". At the end say \"the best\" and name it", tip: true },
      { id: "up", say: "Filmed upright works best, with your face in the middle of the frame", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 4,
    preview: "next/at/r06.mp4?v=0.132.1", poster: "next/at/r06.jpg?v=0.132.1",
    prompt(words, opt) {
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Rate it out of 10\". The creator tries several things in turn and gives each a score out of ten. A small title line (like RATING 5 SNACKS) sits at the top, each thing's name shows as it is said, and its score pops up as one big digit on the moment it is said. At the end the creator names the best one and it gets one line.\n" +
        "RULES: Only list things the creator actually names and scores. Never invent a thing or a score and never change a score: \"score\" is the whole number (0 to 10) the creator says. Names are short, as they should read on screen (max 18 letters). Items in spoken order.\n" +
        "JSON to return:\n{\n \"what\": \"one plain word for the kind of things, like snacks, burgers, phones (max 14 letters)\",\n \"items\": [{\"name\": \"as it should read on screen\", \"say\": \"the transcript word(s) where it is named, copied as written (even misheard)\", \"score\": 8}],\n \"final\": {\"at\": \"the transcript word(s) where the creator says they are naming the best, like the best, or an empty string\", \"win\": \"the transcript word(s) where the best one is named\"},\n \"captionStyle\": \"one of the caption styles\"\n}\n" +
        "Caption styles: " + Object.keys(T.CAPS).map((k) => k + " (" + T.CAPS[k] + ")").join("; ") + ". This format is calm: use karaoke unless the creator chose another style.\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      if (!A || !Array.isArray(A.items) || !A.items.length) throw new Error("No ratings were heard. Name each thing and say its score out of ten, then try again.");
      const len = ed.length;
      const BAG = T.saidBag(words);   // 2026-12-21: every AI-worded text on screen must be said (T.keepSaid), else the said words or nothing

      // each thing, timed to the words: its name, then the score said after it
      const items = [];
      let from = 0;
      // where each next thing is named, so one thing's score is never taken from the next thing's talk
      const nameAt = []; { let p = 0; A.items.forEach((it, n) => { if (!it || !(it.name || it.say)) return; const q = T._findSaid(words, it.say || it.name, p); if (q >= 0) { nameAt[n] = q; p = q + 1; } }); }
      A.items.forEach((it, n) => {
        if (!it || !(it.name || it.say)) return;
        const si = T._findSaid(words, it.say || it.name, from);
        if (si < 0) return;                                   // never said: left out
        let stop = words.length;
        for (let m = n + 1; m < A.items.length; m++) if (nameAt[m] > si) { stop = nameAt[m]; break; }
        const want = Math.round(+it.score);
        // the number said right before "out of ten" first; else the score the AI heard, said on its own
        let j = -1;
        for (let k = si; k < Math.min(words.length - 1, si + 60, stop); k++) if (scoreOf(words[k].w) >= 0 && norm(words[k + 1].w) === "out") { j = k; break; }
        if (j < 0 && want >= 0 && want <= 10) for (let k = si; k < Math.min(words.length, si + 40, stop); k++) if (scoreOf(words[k].w) === want) { j = k; break; }
        if (j < 0) return;                                    // a score that is never said: left out
        // 2026-12-14: a long name is cut at a word, never mid-word ("Strawberry ice cre")
        // 2026-12-21: the AI's name only when every word of it was said; else the words said where it is named
        const nm0 = cutW(T.keepSaid(cutW(it.name || it.say, 24), words, null, BAG) || T.keepSaid(saidRun(words, si, it.say || it.name), words, null, BAG).replace(/^\p{Ll}/u, (c) => c.toUpperCase()), 24);
        if (!nm0) return;
        items.push({ name: nm0, score: scoreOf(words[j].w), name_i: si, score_i: j,
          at: Math.max(0, words[si].s - 0.02), stamp: words[j].s });
        from = j + 1;
      });
      if (items.length < 2) throw new Error("Fewer than two ratings were heard. Say each thing's name, then its score out of ten, and try again.");

      // the end: "the best" (else a little after the last score), then the winner named
      const last = items[items.length - 1];
      let fin = last.stamp + 1.5;
      const fi = T._findSaid(words, (A.final && A.final.at) || "the best", last.score_i + 1);
      if (fi >= 0) fin = words[fi].s;
      fin = clamp(fin, last.stamp + HOLD, Math.max(last.stamp + HOLD, len - 0.8));
      let best = items[0];
      items.forEach((it) => { if (it.score > best.score) best = it; });
      let win = fin + 1.2;
      const wi = T._findSaid(words, (A.final && A.final.win) || best.name, fi >= 0 ? fi : last.score_i + 1);
      if (wi >= 0 && words[wi].s >= fin) win = words[wi].s;
      win = clamp(win, fin, len - 0.4);

      const texts = [];
      // each name and its digit leave together, a second after the score, and always before the best line
      const endOf = (it) => Math.min(it.stamp + HOLD, fin);
      // a score's text stays until the next thing is named (else to the best line, or the end)
      const untilNext = (k) => Math.min(k + 1 < items.length ? items[k + 1].at : fin, len);
      const first = endOf(items[0]);
      // 2026-12-21: the kind of things only when it was said ("snacks"); else no title line (the count is the real count)
      const what = T.keepSaid(cutW(String(A.what || "").replace(/[^\p{L}\p{N} -]/gu, " "), 14), words, null, BAG);
      const title = what ? "RATING " + items.length + " " + what.toUpperCase() : "";
      const plainTitle = what ? "Rating " + items.length + " " + what.toLowerCase() : "";
      const sans = (o) => Object.assign({ font: SANS, weight: 700, color: "#ffffff", upper: false, strokeColor: "#000000", strokeW: 0.04, shadow: true, shOpacity: 0.6, shBlur: 0.2,
        x: 0.5, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }, o);
      const pill = (o) => sans(Object.assign({ color: "#111111", strokeW: 0, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.35 }, o));
      const dark = (o) => sans(Object.assign({ strokeW: 0, shadow: false, boxOn: true, boxColor: "#000000", boxOpacity: 0.6, boxRadius: 0.3, weight: 600 }, o));
      const t3 = Math.min(3, Math.max(1, items[0].at > 1.2 ? Math.max(items[0].at, 2) : 3), len);
      if (!title) { /* nothing said to title it with */ } else if (F.title === "big") texts.push(text({ text: title, start: 0, dur: Math.max(0.5, first), size: fit(title, U(76), FW - 140, U(40)), y: TITLE_Y / FH, animIn: "fade", animInLen: 0.2, animOutLen: 0.3 }));
      else if (F.title === "top") texts.push(sans({ text: plainTitle, start: 0, dur: t3, size: U(52), y: 330 / FH }));
      else if (F.title === "low") texts.push(sans({ text: plainTitle, start: 0, dur: t3, size: U(50), y: 850 / FH }));
      else if (F.title === "pill") texts.push(pill({ text: plainTitle, start: 0, dur: t3, size: U(50), y: 420 / FH }));
      else if (F.title === "boxed") texts.push(pill({ text: plainTitle, start: 0, dur: len, size: U(50), y: 210 / FH, boxRadius: 0.2, animOut: null }));
      else if (F.title === "corner") texts.push(dark({ text: plainTitle, start: 0, dur: len, size: U(38), x: Math.min(0.5, (70 + plainTitle.length * 10.5) / FW), y: 170 / FH, animOut: null }));

      items.forEach((it, k) => {
        const end = endOf(it), dur = end - it.stamp, sc = it.score + "/10", nm = it.name;
        if (F.nameAt === "big") {
          const nu = nm.toUpperCase();
          texts.push(text({ text: nu, start: it.at, dur: Math.max(0.5, end - it.at), size: fit(nu, U(84), FW - 140, U(40)), y: NAME_Y / FH, animIn: "fade", animInLen: 0.2 }));
        }
        const next = untilNext(k), long = next - it.stamp;
        if (F.score === "big") {
          if (dur < 0.3) return;
          // the big digit and the small "/10" side by side, centred as a pair
          const col = COL[clamp(it.score, 0, 10)], ds = it.score < 10 ? 400 : 330;
          const wd = widthOf(String(it.score), U(ds)), wt = widthOf("/10", U(110)), gap = 14;
          const left = MID_X - (wd + gap + wt) / 2;
          texts.push(text({ text: String(it.score), start: it.stamp, dur: dur, size: U(ds), color: col, strokeW: 0.06, x: (left + wd / 2) / FW, y: DIGIT_Y / FH,
            animInLen: 0.22, kf: { scale: [[0, 1.35, "out"], [0.22, 1, "linear"]] } }));
          texts.push(text({ text: "/10", start: it.stamp, dur: dur, size: U(110), strokeW: 0.07, x: (left + wd + gap + wt / 2) / FW, y: SLASH_Y / FH }));
        } else if (F.score === "corner" && long > 0.4) texts.push(sans({ text: sc, start: it.stamp, dur: long, size: U(48), x: 0.24, y: 560 / FH, animOut: null }));
        else if (F.score === "small" && dur > 0.4) texts.push(sans({ text: sc, start: it.stamp, dur: dur + 0.3, size: U(56), y: 1060 / FH }));
        else if (F.score === "block" && long > 0.4) texts.push(sans({ text: nm + "\n" + sc, start: it.stamp, dur: long, size: U(48), y: 560 / FH, weight: 600 }));
        else if (F.score === "top" && dur > 0.4) texts.push(text({ text: sc, start: it.stamp, dur: dur + 0.3, size: U(120), y: 330 / FH, strokeW: 0.07, animIn: "pop", animInLen: 0.22 }));
        else if (F.score === "pill" && long > 0.4) texts.push(pill({ text: sc + " " + nm, start: it.stamp, dur: long, size: U(46), y: 640 / FH, boxRadius: 0.3 }));
        else if (F.score === "tag" && dur > 0.4) {
          const tg = nm + " " + sc;
          texts.push(dark({ text: tg, start: it.stamp, dur: dur + 0.8, size: U(38), x: Math.min(0.5, (70 + tg.length * 10.5) / FW), y: 250 / FH }));
        } else if (F.score === "low" && dur > 0.4) {
          texts.push(sans({ text: nm, start: it.stamp, dur: dur + 0.3, size: U(46), y: 1180 / FH }));
          texts.push(text({ text: sc, start: it.stamp, dur: dur + 0.3, size: U(130), y: 1300 / FH, strokeW: 0.07, animIn: "fade", animInLen: 0.2 }));
        }
      });

      // the one result line, from naming the best to the end
      if (win < len - 0.3) {
        if (F.best === "big") {
          const line = "BEST: " + best.name.toUpperCase() + "  " + best.score + "/10";
          texts.push(text({ text: line, start: win, dur: len - win, size: fit(line, U(84), FW - 140, U(40)), color: GOLD, y: TITLE_Y / FH, animIn: "pop", animInLen: 0.25, animOut: null }));
        } else if (F.best === "small") texts.push(sans({ text: "Best: " + best.name + " " + best.score + "/10", start: win, dur: len - win, size: U(52), y: 420 / FH, animOut: null }));
      }

      const sfx = [];
      if (F.pop && ed.hasSound("pop")) items.forEach((it) => sfx.push({ name: "pop", start: it.stamp, gain: 0.5, why: it.name + " " + it.score + "/10 lands" }));
      if (F.best === "big" && win < len - 0.3 && ed.hasSound("ding")) sfx.push({ name: "ding", start: win, gain: 0.5, why: "the best one is named" });

      return {
        clip: { ty: 0 },     // the footage stays full frame, never dimmed
        texts: texts,
        sfx: sfx,
        // 2026-12-14: every look gets captions (the first look's were null, so it had none at all; the reference has them)
        captions: F.cap ? { style: (o && o.capStyle) || F.cap, y: F.capY } : null,
        summary: items.length + " rated: " + items.map((it) => it.name + " " + it.score).join(", ") + ". Best: " + best.name
      };
    }
  });
})();
