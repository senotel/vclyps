/* ═══════════════════════════════════════════════════════════
   next/at/r08.js: Guess the order (auto template rank-guess-order)
   Made from the ranking format R08 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r08.py, seven real videos).

   Calm and plain, like the real price-guessing videos. The creator names four things and the scale ("cheapest to
   priciest"). Each name shows as plain white text the moment it is said. When they say the things are mixed up, a quiet
   dark board shows the four names and a plain 3, 2, 1, Time gives viewers a moment to guess. Then, for each
   "number N": a plain #N, and when the pick is named its one line (#N, name, and the price when it is said). At the end the
   four names glide into the true order, then "How many did you get?". Texts, keyframes and two kinds of plain
   backdrop only, so all of it can be changed by hand afterwards.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const { norm, clamp } = T;
  const findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const PX = 1920 / 420;
  const FONT = "Inter";
  const SLOT_WORD = ["one", "two", "three", "four"];
  const TWIN = [["won"], ["too", "to"], ["tree", "free"], ["for", "fore"]];   // how "number one" to "number four" are often misheard
  const DIGIT = { "1": 0, one: 0, "2": 1, two: 1, "3": 2, three: 2, "4": 3, four: 3 };
  const FULL = 1920 / 1080;   // an overlay's scale is of the frame width and a portrait picture is as tall as that wide: this fills the frame
  const TILE = "#23232b";
  // the 2 x 2 cells (centres, as fractions of the frame): one row of names, then the next
  const CELL_X = [0.259, 0.741], CELL_Y = [0.24, 0.385];
  const cell = (i) => ({ x: CELL_X[i % 2], y: CELL_Y[Math.floor(i / 2)] });
  const NAME_Y = 1180 / 1920, BIG_Y = 1130 / 1920, TOP_Y = 172 / 1920;

  // a size (px) that keeps a line of this many letters inside maxw pixels (Inter Bold is about 0.58 em a letter)
  const fit = (s, px, maxw) => Math.max(40, Math.min(px, maxw / (0.58 * Math.max(1, String(s).length))));
  const clean = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);

  // a soft dark shade over the footage (bottom and a little at the top) so white words read on anything
  function shade() {
    const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920;
    const g = cv.getContext("2d");
    let gr = g.createLinearGradient(0, 700, 0, 1920);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.4, "rgba(0,0,0,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0.42)");
    g.fillStyle = gr; g.fillRect(0, 700, 1080, 1220);
    gr = g.createLinearGradient(0, 0, 0, 760);
    gr.addColorStop(0, "rgba(0,0,0,0.3)"); gr.addColorStop(0.7, "rgba(0,0,0,0.26)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 1080, 760);
    return cv;
  }

  /* the quiet near-black ground. With `names` it carries the small scale pill and the four names as plain tiles,
     in the order they were named (the board the viewers guess from); without, only the ground. */
  function ground(names, low, high) {
    const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920;
    const g = cv.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 0, 1920);
    bg.addColorStop(0, "#09090b"); bg.addColorStop(1, "#16161c");
    g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
    const glow = g.createRadialGradient(540, 1000, 0, 540, 1000, 800);
    glow.addColorStop(0, "rgba(140,90,255,0.14)"); glow.addColorStop(1, "rgba(140,90,255,0)");
    g.fillStyle = glow; g.fillRect(0, 0, 1080, 1920);
    if (!names) return cv;
    const font = (z) => "700 " + z + 'px "Inter", system-ui, sans-serif';
    g.textAlign = "center"; g.textBaseline = "middle";
    // the scale pill
    const tx = low + "  →  " + high; g.font = font(44);
    const w = g.measureText(tx).width + 64;
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.beginPath(); g.roundRect ? g.roundRect(540 - w / 2, 130, w, 84, 42) : g.rect(540 - w / 2, 130, w, 84); g.fill();
    g.fillStyle = "#141418"; g.fillText(tx, 540, 174);
    // the four names
    names.forEach((n, i) => {
      const c = cell(i), x = c.x * 1080 - 250, y = c.y * 1920 - 130;
      g.fillStyle = TILE; g.beginPath(); g.roundRect ? g.roundRect(x, y, 500, 260, 40) : g.rect(x, y, 500, 260); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.09)"; g.lineWidth = 2; g.stroke();
      let z = 56; g.font = font(z); while (z > 30 && g.measureText(n).width > 440) { z -= 2; g.font = font(z); }
      g.fillStyle = "#ffffff"; g.fillText(n, c.x * 1080, c.y * 1920 + 2);
    });
    return cv;
  }

  // plain white words with a thin soft outline, the way the real videos set theirs
  const plain = (text, px, y, start, dur, o) => Object.assign({ text: text, start: start, dur: Math.max(0.3, dur), size: px / PX, color: "#ffffff", x: 0.5, y: y,
    font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0.05, shadow: false, animIn: "fade", animInLen: 0.15 }, o || {});

  T.add({
    id: "rank-guess-order", name: "Guess the order", lane: "rank", look: "rank",
    about: "Four things, and viewers guess the order. Each name shows as you say it, a quiet board and a 3, 2, 1 give them time, then each pick is revealed one line at a time and the four glide into the true order.",
    steps: ["You name four things, say the scale (cheapest to priciest), count three, two, one, then reveal number one to number four", "Ethlenos listens for each name, the countdown and each \"number N\"", "The names, the board, the timer and the reveals show up as you say them. You can change any of it after"],
    needs: [
      { id: "one", say: "One video: you talking, or a voiceover over your footage", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 120, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say out loud: the scale (\"cheapest to priciest\"), the four things, \"three, two, one\", then \"number one\" to \"number four\" with each name and, if you like, its price", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 5,
    preview: "next/at/r08.mp4",
    poster: "next/at/r08.jpg",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Guess the order\". The creator's video fills the screen. They say the scale (\"cheapest to priciest\", \"weakest to strongest\"), name 4 things, tell viewers to guess the order, count down \"three, two, one\" (then \"time\"), and then reveal the true order: \"number one\" is the LOW end of the scale, \"number four\" the high end, each with the name and often a price or score. They end by asking how many you got right. On screen: each name as plain text when it is said, a quiet board of the four names with a 3, 2, 1 and Time, then for each \"number N\" a plain line with its rank, name and price, and the true order at the end.\n" +
        "RULES: exactly 4 things. List \"items\" in the TRUE order, number one first (the reveal order), NOT the order they were first named. The transcript may be misheard: every \"say\" field is the transcript word(s) copied exactly as written there, even if wrong. Never invent a thing the creator did not say.\n" +
        "JSON to return:\n{\n \"hook\": {\"say\": \"the transcript word(s) where the opening question starts\"},\n" +
        " \"criterion\": {\"low\": \"the low end in one word, as said, e.g. cheapest\", \"high\": \"the high end in one word, e.g. priciest\"},\n" +
        " \"lineup\": \"the transcript word(s) where the creator starts naming the 4 things before the countdown (the first thing named)\",\n" +
        " \"items\": [{\"name\": \"as it should read on screen, 1 to 2 words, max 16 letters\", \"say\": \"the transcript word(s) where it is named in the lineup, before the countdown\", \"pick\": \"the transcript word(s) where it is named again in the reveal, after its \\\"number N\\\"\", \"value\": \"its price or score as it should read, e.g. $12, or empty if the creator gives none\", \"valueSay\": \"the transcript word(s) where the value is said in the reveal, or empty\"}],  // 4, true order, number one first\n" +
        " \"board\": \"the transcript word(s) where the creator says they are mixed up or tells viewers to guess (the board shows there)\",\n" +
        " \"countdown\": {\"after\": \"the transcript word(s) just before the count starts, e.g. you have three seconds\", \"steps\": [\"the transcript word(s) for 3\", \"for 2\", \"for 1\"], \"end\": \"the transcript word(s) for time\"},\n" +
        " \"end\": \"the transcript word(s) where they ask how many you got, or empty\"\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed) {
      const NEED = "This template needs four things named, a three, two, one, then \"number one\" to \"number four\" said out loud. Say them clearly and try again.";
      if (!A || !Array.isArray(A.items) || A.items.length < 4) throw new Error("Only " + (A && Array.isArray(A.items) ? A.items.length : 0) + " of the four things were heard. " + NEED);
      const len = ed.length, n = 4;
      const crit = A.criterion || {};
      const low = clean(crit.low || "cheapest", 14).toLowerCase(), high = clean(crit.high || "priciest", 14).toLowerCase();

      // 1) the opening, and where each thing is named in the lineup (before the countdown)
      const hi = A.hook && A.hook.say ? findSaid(words, A.hook.say, 0) : -1;
      const hookFrom = Math.max(0, hi >= 0 ? words[hi].s : words[0].s);
      const li = A.lineup ? findSaid(words, A.lineup, 0) : -1;
      const lineFrom = Math.max(0, li);
      // the countdown: the three numbers and "time"; if they were misheard past matching, one second apart after the line before them
      const cd = A.countdown || {};
      const steps = [];
      let at = lineFrom;
      (Array.isArray(cd.steps) ? cd.steps : []).slice(0, 3).forEach((s) => {
        const i = findSaid(words, s, at); if (i < 0) return;
        steps.push(words[i].s); at = i + 1;
      });
      if (steps.length < 3) {
        const ai = cd.after ? findSaid(words, cd.after, lineFrom) : -1;
        if (ai < 0) throw new Error("The countdown wasn't heard. " + NEED);
        const a = words[Math.min(words.length - 1, ai + norm(cd.after).split(" ").length - 1)];
        steps.length = 0; for (let k = 0; k < 3; k++) steps.push(a.e + 0.45 + k);
      }
      const ti = cd.end ? findSaid(words, cd.end, at) : -1;
      const tEnd = ti >= 0 && words[ti].s > steps[2] ? words[ti].s : steps[2] + 1;

      const picks = [];
      let nameFrom = lineFrom;
      const seen = [];
      for (let k = 0; k < n; k++) {
        const it = A.items[k] || {};
        const name = clean(it.name || it.say, 18);
        const say = it.say || name;
        if (!name) throw new Error("A name was missing for number " + (k + 1) + ". " + NEED);
        // named in the lineup: the first time it is said after the opening and before the count
        let i = findSaid(words, say, lineFrom);
        if (i < 0 || words[i].s >= steps[0]) i = findSaid(words, name, lineFrom);
        if (i < 0 || words[i].s >= steps[0]) throw new Error("\"" + name + "\" wasn't heard before the countdown. " + NEED);
        picks.push({ name: name, value: clean(it.value, 9), appear: words[i].s, say: say, pick: it.pick, valueSay: it.valueSay, k: k });
        seen.push(i);
      }
      if (new Set(picks.map((p) => p.appear.toFixed(2))).size < n) throw new Error("Two of the things were heard at the same moment. " + NEED);

      // 2) the reveals: "number N" said after the countdown, then the name, then the value
      let prev = words.findIndex((w) => w.s >= tEnd);
      if (prev < 0) throw new Error("Nothing was said after the countdown. " + NEED);
      picks.forEach((p, k) => {
        let m = findSaid(words, "number " + SLOT_WORD[k], prev);
        if (m < 0) m = findSaid(words, "number " + (k + 1), prev);
        if (m < 0) TWIN[k].some((h) => { m = findSaid(words, "number " + h, prev); return m >= 0; });
        if (m < 0) throw new Error("\"number " + SLOT_WORD[k] + "\" wasn't heard after the countdown. " + NEED);
        p.num = words[m].s;
        const afterNum = m + 2;
        let ni = findSaid(words, p.pick || p.say, afterNum);
        if (ni < 0) ni = findSaid(words, p.name, afterNum);
        const nameEnd = ni >= 0 ? words[ni].s : p.num + 0.8;
        p.cut = Math.max(nameEnd, p.num + 0.45);
        let vt = -1;
        if (p.value) {
          let vi = p.valueSay ? findSaid(words, p.valueSay, ni >= 0 ? ni + 1 : afterNum) : -1;
          if (vi < 0) vi = findSaid(words, p.value.replace(/[^0-9a-z]/gi, ""), ni >= 0 ? ni + 1 : afterNum);
          if (vi >= 0 && words[vi].s - p.cut < 6) { vt = Math.max(words[vi].s, p.cut + 0.15); prev = vi + 1; }
        }
        p.valueAt = vt > 0 ? Math.max(vt, p.cut + 0.3) : vt;
        if (vt < 0) prev = Math.max(m + 2, ni >= 0 ? ni + 1 : m + 2);
      });
      for (let k = 1; k < n; k++) if (picks[k].num <= picks[k - 1].cut) throw new Error("The numbers were said too close together to tell apart. " + NEED);
      const last = picks[n - 1];
      const rankedAt = clamp((last.valueAt > 0 ? last.valueAt : last.cut) + 0.9, last.cut + 0.8, Math.max(last.cut + 0.8, len - 0.3));
      picks.forEach((p, k) => { p.until = k + 1 < n ? picks[k + 1].num : rankedAt; });
      const ei = A.end ? findSaid(words, A.end, 0) : -1;
      const endAt = ei >= 0 && words[ei].s > rankedAt - 0.2 ? Math.max(words[ei].s, rankedAt + 0.8) : rankedAt + 1.6 < len - 0.8 ? rankedAt + 1.6 : -1;

      // 3) the board appears when they say the things are mixed up (else a second after the last name)
      const lastNamed = Math.max.apply(null, picks.map((p) => p.appear));
      const bi = A.board ? findSaid(words, A.board, 0) : -1;
      let gridAt = bi >= 0 && words[bi].s > lastNamed ? words[bi].s : lastNamed + 1;
      gridAt = Math.min(Math.max(gridAt, lastNamed + 0.5), steps[0] - 0.2);
      const shuffled = picks.slice().sort((a, b) => a.appear - b.appear);   // the order named = the board's cells
      shuffled.forEach((p, i) => { p.cellIdx = i; });

      // fonts first, so the drawn names use the app's own
      try { if (document.fonts && document.fonts.load) await document.fonts.load('700 56px "Inter"'); } catch (e) { /* the fallback font is fine */ }

      const texts = [], overlays = [], sfx = [];
      overlays.push({ canvas: shade(), start: 0, dur: len, x: 0.5, y: 0.5, scale: FULL, name: "soft shade" });

      // the opening: one plain sentence until the first name
      const first = shuffled[0].appear;
      const hd = Math.min(first, gridAt) - hookFrom;
      if (hd >= 0.8) {
        texts.push(plain("Guess the order", 70, 520 / 1920, hookFrom, hd, { animOut: "fade", animOutLen: 0.2 }));
        texts.push(plain(low + " to " + high, 70, 610 / 1920, hookFrom, hd, { animOut: "fade", animOutLen: 0.2 }));
      }
      // naming: each name as plain text from the moment it is said until the next name
      shuffled.forEach((p, i) => {
        const end = i + 1 < n ? shuffled[i + 1].appear : gridAt;
        texts.push(plain(p.name, fit(p.name, 84, 940), NAME_Y, p.appear, end - p.appear));
        sfx.push({ name: "pop", start: p.appear, gain: 0.6, why: p.name + " is named" });
      });

      // the board: the first stretch from "mixed up" to the first reveal, then each time "number N" is said until its pick
      const names = shuffled.map((p) => p.name);
      const board = ground(names, low.charAt(0).toUpperCase() + low.slice(1), high.charAt(0).toUpperCase() + high.slice(1));
      const spans = [{ s: gridAt, e: picks[0].cut }];
      for (let k = 1; k < n; k++) spans.push({ s: picks[k].num, e: picks[k].cut });
      spans.forEach((sp, i) => overlays.push({ canvas: board, start: sp.s, dur: Math.max(0.1, sp.e - sp.s), x: 0.5, y: 0.5, scale: FULL, name: "board " + (i + 1) }));
      sfx.push({ name: "swoosh2", start: gridAt, gain: 0.5, why: "the board of four shows" });

      // the countdown: 3, 2, 1, Time, one at a time (each from the moment it is said)
      const big = (txt, px, s, e) => texts.push(plain(txt, px, BIG_Y, s, e - s, { animIn: "pop", animInLen: 0.15, strokeW: 0.04 }));
      steps.forEach((s, i) => { big(String(3 - i), 300, s, i < 2 ? steps[i + 1] : tEnd); sfx.push({ name: "ding", start: s, gain: 0.5, why: "the timer shows " + (3 - i) }); });
      big("Time", 220, tEnd, Math.max(tEnd + 0.5, Math.min(tEnd + 0.9, picks[0].num)));
      sfx.push({ name: "ding", start: tEnd, gain: 0.7, why: "time is up" });

      // each reveal: a plain #N while the board waits, then the pick's one line (the price joins it when said)
      picks.forEach((p, k) => {
        big("#" + (k + 1), 300, p.num, p.cut);
        const head = "#" + (k + 1) + "  " + p.name, full = p.valueAt > 0 ? head + "  " + p.value : head;
        if (p.valueAt > 0) {
          texts.push(plain(head, fit(full, 84, 960), NAME_Y, p.cut, p.valueAt - p.cut));
          texts.push(plain(full, fit(full, 84, 960), NAME_Y, p.valueAt, p.until - p.valueAt, { animIn: null, animInLen: 0 }));
        } else texts.push(plain(head, fit(head, 84, 960), NAME_Y, p.cut, p.until - p.cut));
        sfx.push({ name: "whoosh", start: p.cut, gain: 0.4, why: "cut to " + p.name });
      });

      // the payoff: the four names glide from the order named into the true order, then each gets its line
      overlays.push({ canvas: ground(null), start: rankedAt, dur: Math.max(0.5, len - rankedAt), x: 0.5, y: 0.5, scale: FULL, name: "true order ground" });
      const tile = { color: "#ffffff", font: FONT, weight: 700, shadow: false, boxOn: true, boxColor: TILE, boxOpacity: 1, boxRadius: 0.35 };
      const labels = picks.map((p, k) => (k + 1) + "  " + p.name + (p.value ? "  " + p.value : ""));
      const lbSize = Math.min.apply(null, labels.map((l) => fit(l, 62, 480)));   // one size for the four lines
      picks.forEach((p, k) => {
        const from = cell(p.cellIdx), to = cell(k);
        const labelAt = rankedAt + 0.8 + 0.12 * k;
        texts.push(Object.assign({}, tile, { text: p.name, start: rankedAt, dur: labelAt - rankedAt, size: fit(p.name, 56, 440) / PX, x: from.x, y: from.y,
          animIn: "fade", animInLen: 0.1,
          kf: { x: [[0, from.x, "linear"], [0.15, from.x, "smooth"], [0.75, to.x, "linear"]], y: [[0, from.y, "linear"], [0.15, from.y, "smooth"], [0.75, to.y, "linear"]] } }));
        const label = labels[k];
        texts.push(Object.assign({}, tile, { text: label, start: labelAt, dur: Math.max(0.5, len - labelAt), size: lbSize / PX, x: to.x, y: to.y, animIn: "fade", animInLen: 0.1 }));
      });
      sfx.push({ name: "success", start: rankedAt, gain: 0.5, why: "the true order lands" });
      if (endAt > 0) texts.push(plain("How many did you get?", 76, TOP_Y, endAt, len - endAt, { animIn: "pop", animInLen: 0.2 }));

      return {
        clip: { ty: 0 },
        texts: texts, overlays: overlays,
        sfx: sfx.filter((x) => ed.hasSound(x.name)),
        captions: { style: "minimal", y: 0.86 },   // tiny and quiet, as in the real price-guessing videos (a loud style would fight the names)
        summary: "four things, true order: " + picks.map((p) => p.name).join(", ")
      };
    }
  });
})();
