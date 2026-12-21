/* ═══════════════════════════════════════════════════════════
   next/at/r13.js: Verdict stamps (auto template rank-verdict)
   Made from the ranking format R13 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r13.py, nine real short videos).

   One video of you talking to the camera, filling the frame the whole time. Each thing you name shows its name as plain
   white text, and when you say your verdict on it, ONE solid coloured stamp pops in under the name (red, green or blue)
   and stays until the next thing is named. A small row at the top shows the labels of the set from the first frame.
   If you close with a tally ("so that is one overrated, one underrated..."), the name and stamp are replaced by a row of
   counts, each showing as its label is said. Calm by design: no cards, bars, lists or boards.

   Four label sets, picked by the AI from what is said:
     overrated  OVERRATED (red), UNDERRATED (green), RATED RIGHT (blue)
     keeptoss   KEEP (green), TOSS (red)
     flags      RED FLAG (red), GREEN FLAG (green)
     worth      WORTH IT (green), NOT WORTH IT (red)
   Everything is plain editor texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm, clamp = T.clamp;
  const findSaid = T._findSaid;

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const PX = 1920 / 420;
  const FONT = "Bricolage Grotesque";
  const EM = 0.66;                                   // how wide the heavy capitals run, in em per character (a little generous)
  const PADX = 0.64;                                 // a box adds 0.32 em each side
  const RED = "#e2343c", GREEN = "#26aa5a", BLUE = "#3676e2";
  const MAX_ITEMS = 6;
  const INK = "#141418", LOW = 0.56;                 // dark words on a white box; how wide mixed-case bold runs, in em per character
  // one plain white line (bold, a thin black edge), centred at y
  const plainText = (text, px, y, x, start, dur) => ({ text: text, start: start, dur: Math.max(0.3, dur), size: px / PX, color: "#ffffff", x: x, y: y, font: FONT, weight: 700,
    strokeColor: "#000000", strokeW: 0.08, shadow: false, animIn: "fade", animInLen: 0.2 });

  const SETS = {
    overrated: { say: "overrated / underrated / rated right", labels: [["OVERRATED", RED], ["UNDERRATED", GREEN], ["RATED RIGHT", BLUE]] },
    keeptoss: { say: "keep / toss", labels: [["KEEP", GREEN], ["TOSS", RED]] },
    flags: { say: "red flag / green flag", labels: [["RED FLAG", RED], ["GREEN FLAG", GREEN]] },
    worth: { say: "worth it / not worth it", labels: [["WORTH IT", GREEN], ["NOT WORTH IT", RED]] }
  };

  // which of a set's labels the AI meant: the same words, else one that holds the other ("not worth it" before "worth it")
  function labelOf(set, said) {
    const k = norm(said);
    if (!k) return -1;
    const L = set.labels.map((x) => norm(x[0]));
    let i = L.indexOf(k);
    if (i < 0) {
      const hit = L.map((l, j) => ({ j: j, l: l })).filter((x) => x.l.indexOf(k) >= 0 || k.indexOf(x.l) >= 0).sort((a, b) => b.l.length - a.l.length);
      if (hit.length) i = hit[0].j;
    }
    return i;
  }

  /* 2026-12-21 re-audit: no word on screen the creator didn't say. A thing's name is the AI's wording only when T.keepSaid
     finds every word of it said; else the words where it was named (punctuation cleaned); else no name, only the stamp.
     The set's labels and questions are fixed format words. */
  function saidSpan(words, i, phrase) {
    if (i < 0 || !words[i]) return "";
    const want = norm(phrase).replace(/ /g, "").length || 1, out = [];
    let got = 0;
    for (let k = i; k < Math.min(words.length, i + 10) && got < want; k++) { out.push(words[k].w); got += norm(words[k].w).replace(/ /g, "").length; }
    return out.join(" ").replace(/(^|\s)[-']+/g, "$1").replace(/[^\p{L}\p{N} '&-]/gu, "").replace(/\s+/g, " ").trim();
  }
  // cut long names at a word, never mid-word (a 16-letter cut showed "ASKS THE WAITER'"), and no dangling "and"
  const GLUE_END = /\s+(and|or|the|a|an|of|to|with|for|in|on|at|my|&)$/i;
  function cutName(name) {
    name = String(name || "").replace(/\s+/g, " ").trim();
    if (name.length > 24) { const c = name.slice(0, 25).lastIndexOf(" "); name = c > 0 ? name.slice(0, c) : name.split(" ")[0]; }
    name = name.replace(/[\s,;:&-]+$/, "");
    while (GLUE_END.test(name)) name = name.replace(GLUE_END, "");
    return name;
  }

  // the set as one plain question, for the formats that title it in words instead of the row of labels
  const ASK = { overrated: "Overrated or underrated?", keeptoss: "Keep or toss?", flags: "Red flag or green flag?", worth: "Worth it or not?" };

  /* Formats: the same answer drawn the way one real verdict video draws it (ethlenos-dev, NO UPLOAD/autotemplate,
     examples/rank2/R13-verdict-stamps/FORMATS.md). formats[0] is the look above, unchanged. What build() reads (px on 1080 x 1920):
       title  "row" (the labels as coloured chips) | "pill" (the question in a white box) | "plain" (the question, white words) | "none"
              titleY, titlePx, titleDur (seconds; 0 = the whole video)
       nameStyle "plain" | "box" (white box, dark words) | "none";  nameY, namePx
       stamp  "box" (a solid coloured stamp) | "word" (the label in its colour, no box) | "line" ("Overrated: popcorn", one plain line);
              stampY, stampPx, stampX (0.5 centre, else from the left edge), stampHold (seconds; 0 = until the next thing)
       tally  the closing row of counts;  cap, capY  caption style (the person's own pick wins) and height;  sfx  the pop on each name */
  const FORMATS = [
    { id: "stamps", name: "Stamps", ref: "https://www.tiktok.com/@baytakes/video/7189371245643697451",
      title: "row", titleY: 160, titleDur: 0, nameStyle: "plain", nameY: 1010, namePx: 72, stamp: "box", stampY: 1170, stampPx: 88, tally: true, cap: "classic", capY: 1420 / 1920, sfx: true },
    { id: "coloured-word", name: "Coloured word", ref: "https://www.tiktok.com/@sohosoldiers/video/7195263248571059462",
      title: "plain", titleY: 360, titlePx: 56, titleDur: 0, nameStyle: "none", stamp: "word", stampY: 1400, stampPx: 84, cap: "classic", capY: 0.5 },
    { id: "pill-start", name: "Pill at the start", ref: "https://www.tiktok.com/@amrelhady_/video/6983814111951949062",
      title: "pill", titleY: 1260, titlePx: 50, titleDur: 3, nameStyle: "none", stamp: "box", stampY: 1260, stampPx: 46, cap: "minimal", capY: 0.76 },
    { id: "score-label", name: "Label under name", ref: "https://www.tiktok.com/@ricklox/video/7353115757162663214",
      title: "pill", titleY: 1380, titlePx: 44, titleDur: 3, nameStyle: "plain", nameY: 1170, namePx: 50, stamp: "box", stampY: 1290, stampPx: 64, tally: true, cap: "minimal", capY: 0.4 },
    { id: "question", name: "Question title", ref: "https://www.tiktok.com/@chefchrischo/video/7619444302887849230",
      title: "plain", titleY: 900, titlePx: 66, titleDur: 3, nameStyle: "none", stamp: "word", stampY: 1130, stampPx: 54, cap: "classic", capY: 0.52 },
    { id: "pill-stays", name: "Pill stays", ref: "https://www.tiktok.com/@sabrina.zohar/video/7274605269588380971",
      title: "pill", titleY: 280, titlePx: 50, titleDur: 0, nameStyle: "none", stamp: "box", stampY: 390, stampPx: 38, cap: "classic", capY: 0.7 },
    { id: "name-box", name: "Name in a box", ref: "https://www.tiktok.com/@co_op64/video/7574902628509879583",
      title: "plain", titleY: 480, titlePx: 60, titleDur: 3, nameStyle: "box", nameY: 1270, namePx: 54, stamp: "box", stampY: 1390, stampPx: 48, tally: true, cap: "minimal", capY: 0.4 },
    { id: "one-line", name: "One plain line", ref: "https://www.tiktok.com/@acentialdrinkware/video/7256136922853018923",
      title: "plain", titleY: 940, titlePx: 50, titleDur: 3, nameStyle: "none", stamp: "line", stampY: 900, stampPx: 58, cap: "minimal", capY: 0.62 },
    { id: "verdict-only", name: "Verdict only", ref: "made",
      title: "none", nameStyle: "none", stamp: "word", stampY: 860, stampPx: 110, stampHold: 1.6, cap: "classic", capY: 0.7 },
    { id: "corner", name: "Corner stamp", ref: "made",
      title: "none", nameStyle: "plain", nameY: 190, namePx: 42, nameX: 0, stamp: "box", stampY: 262, stampPx: 36, stampX: 0, cap: "classic", capY: 0.72 },
    { id: "quiet-title", name: "Quiet title", ref: "made",
      title: "plain", titleY: 230, titlePx: 46, titleDur: 3, nameStyle: "none", stamp: "box", stampY: 1200, stampPx: 44, cap: "classic", capY: 0.7 }
  ];
  // what a format doesn't name it leaves out
  const QUIET = { title: "none", titleY: 160, titlePx: 40, titleDur: 3, nameStyle: "none", nameY: 1010, namePx: 72, nameX: 0.5, stamp: "box", stampY: 1170, stampPx: 88, stampX: 0.5, stampHold: 0, tally: false, cap: null, capY: 1420 / 1920, sfx: false };

  const TPL = {
    id: "rank-verdict", name: "Verdict stamps", lane: "rank", look: "rank", formats: FORMATS,
    about: "You give a verdict on each thing you name. It gets one coloured stamp (overrated, underrated, rated right, or keep, toss, or red flag, green flag, or worth it, not) the moment you say it.",
    steps: ["You talk to the camera: name each thing and say your verdict out loud", "Ethlenos listens for each thing, your verdict on it, and which set of words you used", "The name shows as you say it and the stamp lands on your verdict. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "About 20 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 150, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "2 to 6 things. Name each one, give your take, then say your verdict out loud (\"overrated\", \"keep\", \"red flag\", \"worth it\"). You can end with a tally (\"so that is one overrated, one underrated…\")", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 5,
    preview: "next/at/r13.mp4",
    poster: "next/at/r13.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Verdict stamps\". The creator talks to the camera and gives a verdict on each thing they name. The thing's name shows as plain text when they name it; when they say the verdict, one coloured stamp lands under it. A small row of the labels of the set stays at the top. If the creator closes with a tally, a row of counts replaces the name and stamp.\n" +
        "LABEL SETS (pick the ONE the creator uses, from the words they say as verdicts):\n" +
        Object.keys(SETS).map((k) => " " + k + ": " + SETS[k].say).join("\n") + "\n" +
        "RULES: an item is one thing the creator names and then judges. Its verdict is the label the creator says about it, one of the set's labels, in the creator's words. Only verdicts the creator actually says count: never invent one, and leave out a thing with no spoken verdict. Items in spoken order, at most " + MAX_ITEMS + ". \"say\" is where the creator turns to that thing, right before their take on it (not an earlier line that lists them all). \"verdict\" is where the verdict is said, after that. Names are short, as the creator says them, max 14 letters.\n" +
        "JSON to return:\n{\n \"set\": \"overrated | keeptoss | flags | worth\",\n \"items\": [{\"name\": \"as it should read on screen\", \"say\": \"the transcript word(s) where it is named, copied as written (even misheard)\", \"verdict\": \"the transcript word(s) where the verdict is said, copied as written\", \"label\": \"one label of the set, e.g. OVERRATED\"}],\n \"tally\": {\"start\": \"the transcript word(s) where a closing tally line begins, copied as written\"}  // leave out when the creator gives no tally\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, QUIET, (o && o.format) || FORMATS[0]);
      if (!A || !Array.isArray(A.items) || !A.items.length) throw new Error("No verdicts were heard. Name each thing and say your verdict on it out loud (\"overrated\", \"keep\", \"red flag\", \"worth it\"), then try again.");
      const len = ed.length;

      // 1) which label set: the AI's pick, else the one that holds the most of the labels it gave
      let key = SETS[norm(A.set).replace(/ /g, "")] ? norm(A.set).replace(/ /g, "") : "";
      if (!key) {
        let best = 0;
        Object.keys(SETS).forEach((k) => { const n = A.items.filter((x) => labelOf(SETS[k], x && x.label) >= 0).length; if (n > best) { best = n; key = k; } });
      }
      if (!key) throw new Error("The verdicts didn't match one set of words. Use one set, like overrated / underrated / rated right, or keep / toss, and try again.");
      const set = SETS[key];

      // 2) each thing: when it is named, and when its verdict is said (never before, and in spoken order)
      const BAG = T.saidBag ? T.saidBag(words) : null;
      const kept = (t) => (T.keepSaid ? T.keepSaid(t, words, null, BAG) : t);
      const items = [];
      let from = 0;
      A.items.slice(0, MAX_ITEMS + 2).forEach((it) => {
        if (!it || items.length >= MAX_ITEMS) return;
        let li = labelOf(set, it.label);
        if (li < 0) return;
        const si = findSaid(words, it.say, from);
        const vi = findSaid(words, it.verdict || it.label, si >= 0 ? si + 1 : from);
        if (vi < 0 || (si >= 0 && words[vi].s - words[si].s > 40)) return;   // no verdict said, or one that belongs to another thing
        // the verdict as the words spell it wins over the AI's label (a set's label said right there, the longest one)
        let spoken = -1, spokenN = 0;
        set.labels.forEach((l, j) => {
          const n = norm(l[0]).split(" ").length;
          if (n > spokenN && norm(words.slice(vi, vi + n).map((w) => w.w).join(" ")) === norm(l[0])) { spoken = j; spokenN = n; }
        });
        if (spoken >= 0) li = spoken;
        const tv = words[vi].s;
        const t0 = si >= 0 ? words[si].s : Math.max(from > 0 ? words[from - 1].e : 0, tv - 1.2);
        if (items.length && t0 < items[items.length - 1].tv + 0.3) return;
        // the size already shrinks to fit 900 px
        const name = kept(cutName(it.name)) || cutName(saidSpan(words, si, it.say));
        items.push({ name: name, t0: t0, tv: tv, li: li });
        from = vi + 1;
      });
      if (items.length < 2) throw new Error("Fewer than 2 things with a spoken verdict were found. Name each thing, then say your verdict on it (" + set.say + "), and try again.");

      // 3) the optional closing tally
      const lastV = items[items.length - 1].tv;
      const ti = A.tally && A.tally.start ? findSaid(words, A.tally.start, 0) : -1;
      const tf = F.tally && ti >= 0 && words[ti].s > lastV + 0.4 && words[ti].s < len - 0.8 ? words[ti].s : null;
      items.forEach((p, k) => { p.end = k + 1 < items.length ? items[k + 1].t0 - 0.05 : (tf != null ? tf - 0.05 : len); });
      items[items.length - 1].end = Math.max(items[items.length - 1].end, lastV + 1.5);
      if (tf != null) items[items.length - 1].end = Math.min(items[items.length - 1].end, tf - 0.05);
      items.forEach((p) => { p.end = Math.min(p.end, len); });

      const texts = [], sfx = [];
      const add = (name, start, gain, why) => { if (ed.hasSound(name)) sfx.push({ name: name, start: Math.max(0, start), gain: gain, why: why }); };
      const chip = (text, col, px, y, x, start, dur, inLen) => ({ text: text, start: start, dur: Math.max(0.3, dur), size: px / PX, color: "#ffffff", x: x, y: y, font: FONT, weight: 800,
        boxOn: true, boxColor: col, boxOpacity: 1, boxRadius: 0.4, shadow: false, animIn: "pop", animInLen: inLen });

      // 4) the title: the set's labels as a row of chips from the first frame (sizes fit the row, never under 22 px),
      // or the set as a question, in a white pill or plain words, for its first seconds or the whole video
      const labels = set.labels, nL = labels.length, SEP_PX = 30, GAP = 22;
      let tEnd = F.titleDur ? Math.min(len, F.titleDur) : len;
      // a title in the stamp's own place gives way to the first stamp (a verdict said in the first seconds stacked on it)
      if (F.title !== "row" && Math.abs(F.titleY - F.stampY) < 120) tEnd = Math.max(0.3, Math.min(tEnd, items[0].tv - 0.05));
      if (F.title === "row") {
        const sepOf = (k) => (k === nL - 2 ? "OR" : "/");
        const TY = F.titleY / 1920;
        let tpx = 40;
        const rowW = (px) => labels.reduce((s, l, k) => s + EM * px * l[0].length + PADX * px + (k < nL - 1 ? GAP * 2 + EM * SEP_PX * sepOf(k).length : 0), 0);
        while (tpx > 22 && rowW(tpx) > 960) tpx--;
        let x = 540 - rowW(tpx) / 2;
        labels.forEach((l, k) => {
          const w = EM * tpx * l[0].length + PADX * tpx;
          texts.push(Object.assign(chip(l[0], l[1], tpx, TY, (x + w / 2) / 1080, 0, tEnd, 0.2), { animIn: "fade" }));
          x += w;
          if (k < nL - 1) {
            const sw = EM * SEP_PX * sepOf(k).length;
            x += GAP;
            texts.push({ text: sepOf(k), start: 0, dur: tEnd, size: SEP_PX / PX, color: "#ffffff", x: (x + sw / 2) / 1080, y: TY, font: FONT, weight: 800, strokeColor: "#000000", strokeW: 0.1, shadow: false, animIn: "fade", animInLen: 0.2 });
            x += sw + GAP;
          }
        });
      } else if (F.title !== "none") {
        const q = ASK[key], pill = F.title === "pill";
        const tpx = clamp(Math.min(F.titlePx, 900 / (LOW * q.length + (pill ? PADX : 0))), 30, F.titlePx);
        texts.push(Object.assign(plainText(q, tpx, F.titleY / 1920, 0.5, 0, tEnd), pill ? { color: INK, strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.5 } : {}));
      }

      // 5) each thing: its name when said, then its verdict, both until the next thing is named (or for stampHold seconds)
      const xAt = (X, w) => (X === 0.5 ? 0.5 : (56 + w / 2) / 1080);
      const capSkip = [];
      items.forEach((p) => {
        const lab = labels[p.li];
        if (F.nameStyle !== "none" && p.name) {
          const box = F.nameStyle === "box";
          const npx = clamp(Math.min(F.namePx, 900 / (EM * p.name.length + (box ? PADX : 0))), 30, F.namePx);
          const w = EM * npx * p.name.length + (box ? PADX * npx : 0);
          texts.push(Object.assign({ text: p.name, start: p.t0, dur: Math.max(0.5, p.end - p.t0), size: npx / PX, color: "#ffffff", x: xAt(F.nameX, w), y: F.nameY / 1920, font: FONT, weight: 800, upper: true,
            strokeColor: "#000000", strokeW: 0.1, shadow: false, animIn: "fade", animInLen: 0.15 }, box ? { color: INK, strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.35 } : {}));
        }
        const sEnd = F.stampHold ? Math.min(p.end, p.tv + F.stampHold) : p.end, sy = F.stampY / 1920;
        if (F.stamp === "box") {
          const lpx = clamp(Math.min(F.stampPx, 900 / (EM * lab[0].length + PADX)), 30, F.stampPx);
          texts.push(chip(lab[0], lab[1], lpx, sy, xAt(F.stampX, EM * lpx * lab[0].length + PADX * lpx), p.tv, sEnd - p.tv, 0.28));
        } else if (F.stamp === "word") {
          const lpx = clamp(Math.min(F.stampPx, 960 / (EM * lab[0].length)), 30, F.stampPx);
          texts.push({ text: lab[0], start: p.tv, dur: Math.max(0.3, sEnd - p.tv), size: lpx / PX, color: lab[1], x: 0.5, y: sy, font: FONT, weight: 800,
            strokeColor: "#000000", strokeW: 0.12, shadow: false, animIn: "pop", animInLen: 0.25 });
        } else {
          const line = lab[0].charAt(0) + lab[0].slice(1).toLowerCase() + (p.name ? ": " + p.name : "");
          const lpx = clamp(Math.min(F.stampPx, 960 / (LOW * line.length)), 30, F.stampPx);
          texts.push(plainText(line, lpx, sy, 0.5, p.tv, sEnd - p.tv));
        }
        if (F.sfx) add("pop", p.t0, 0.3, (p.name || "a thing") + " is named");
        add("ding", p.tv, 0.4, (p.name || "a thing") + ": " + lab[0].toLowerCase());
        // 0.137.1: the verdict shows once: no caption line while its stamp pops (it showed as stamp and caption at once)
        capSkip.push({ s: p.tv - 0.15, e: p.tv + 0.5 });
      });

      // 6) the tally row: one chip per label used, each showing as its label is said (else a beat after the line starts)
      let tallyN = 0;
      if (tf != null) {
        const used = labels.map((l, j) => ({ lab: l, n: items.filter((p) => p.li === j).length })).filter((x) => x.n > 0);
        tallyN = used.length;
        const GAPT = 20, txt = (u) => u.n + " " + u.lab[0];
        const rw = (px) => used.reduce((s, u) => s + EM * px * txt(u).length + PADX * px, 0) + (used.length - 1) * GAPT;
        let px = 58;
        while (px > 24 && rw(px) > 980) px--;
        let xx = 540 - rw(px) / 2, pos = 0;
        used.forEach((u, k) => {
          const w = EM * px * txt(u).length + PADX * px;
          const wi = findSaid(words, u.lab[0], ti >= 0 ? ti : 0);
          const st = clamp(wi >= 0 && words[wi].s >= tf ? words[wi].s : tf + 0.5 + k * 0.9, tf, len - 0.4);
          pos = st;
          texts.push(chip(txt(u), u.lab[1], px, F.stampY / 1920, (xx + w / 2) / 1080, st, len - st, 0.25));
          if (k === 0) add("pop", st, 0.3, "the tally starts");
          xx += w + GAPT;
        });
      }

      return {
        clip: {},
        texts: texts,
        sfx: sfx,
        captions: { style: (o && o.capStyle) || F.cap || "classic", y: F.capY, skip: capSkip },
        summary: items.length + " verdicts (" + key + "): " + items.map((p) => (p.name || "(unnamed)") + " " + labels[p.li][0].toLowerCase()).join(", ") + (tallyN ? ", then a tally" : "")
      };
    }
  };

  T.add(TPL);
})();
