/* ═══════════════════════════════════════════════════════════
   next/at/r09.js: Street ranking (auto template rank-street)
   Made from the ranking format R09 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r09.py, eleven real street-interview videos).

   One video, already cut from the interviews: a host line that names 3 things, then 2 to 5 different people who each say
   their own order of the same 3 things, then a host line that reads the result. The footage stays untouched, full frame.
   The only graphics are: one small white label ("4 strangers rank 3 summer drinks") from the first frame to the result,
   a small white chip when a pick is said ("1 · Smoothie", about 1.3 s), and at the result a plain numbered list
   (1. 2. 3.) whose numbers show first and whose lines fill in as the host says them. 1st = 3 points, 2nd = 2, 3rd = 1,
   added up by the code from what the people said. Everything is plain editor texts, so all of it can be changed by hand.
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
  const INK = "#0c0c0c", GOLD = "#ffe14d";
  const LABEL_Y = 330 / 1920, CHIP_Y = 1000 / 1920, CAP_Y = 1330 / 1920;
  const LIST_Y = [620, 760, 900];                    // centres of the three result lines
  const LIST_PX = 84;                                // the list's text height at most
  const NUM_X = 86 / 1080, NAME_LEFT = 180, PTS_RIGHT = 900;
  const PTS = { 1: 3, 2: 2, 3: 1 };
  // how wide the heavy font runs, in em per character (measured on the app's text font, a little generous)
  const EM = 0.56;

  // how alike two words are: equal, or one letter off (a mishearing like "ice" for "iced", "smoothy" for "smoothie")
  // 2026-12-21: a text cut short ends at a word, never inside one (no trailing "and a"); the AI's emoji are dropped (nobody typed them)
  const cutW = (s, n) => { s = String(s || "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim(); if (s.length <= n) return s; const c = s.lastIndexOf(" ", n); return (c > n * 0.4 ? s.slice(0, c) : s.slice(0, n)).replace(/(?:[\s,;:&-]+|\s(?:and|or|a|an|the|of|with|to|in|on|for))+$/i, ""); };
  function near(a, b) {
    if (a === b) return true;
    if (a.length < 3 || b.length < 3) return false;
    if (a.indexOf(b) === 0 || b.indexOf(a) === 0) return Math.abs(a.length - b.length) <= 2;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    const x = a.slice(i + 1), y = b.slice(i + 1);
    return a.length === b.length ? x === y : a.length > b.length ? x === b.slice(i) : a.slice(i) === y;
  }
  // the first place at or after `from` where the thing's name is said; a close mishearing ("Ice tea", "Smoothy") still counts,
  // and failing that the first word of a two-word name is enough
  function saidName(words, name, from) {
    const i = findSaid(words, name, from);
    if (i >= 0) return i;
    const want = norm(name).split(" ").filter(Boolean);
    if (!want.length) return -1;
    for (let k = Math.max(0, from || 0); k < words.length; k++) {
      let ok = true;
      for (let j = 0; j < want.length; j++) { const w = words[k + j]; if (!w || !near(norm(w.w), want[j])) { ok = false; break; } }
      if (ok) return k;
    }
    if (want[0].length >= 3) for (let k = Math.max(0, from || 0); k < words.length; k++) if (near(norm(words[k].w), want[0])) return k;
    return -1;
  }

  /* 0.128.0 formats: the same answer drawn in the look of one real street-interview video each (FORMATS.md in
     ethlenos-dev examples/rank2/R09-street-ranking says which). formats[0] is the look this template always had. */
  const WHITE_BOX = { color: "#ffffff", ink: INK };
  const FORMATS = [
    { id: "label-chips", name: "Label and chips", ref: "made", cap: "classic", capY: CAP_Y,
      label: { y: 330, px: 50, box: WHITE_BOX }, chip: { y: 1000, px: 56, box: WHITE_BOX },
      list: { y: 620, step: 140, px: LIST_PX, gold: GOLD, pts: false } },
    { id: "captions-only", name: "Captions only", ref: "https://www.tiktok.com/@josephgskim/video/7202851010484702510", cap: "classic", capY: 0.62,
      label: null, chip: null, list: { y: 560, step: 110, px: 70, center: true, pts: false } },
    { id: "label-green-words", name: "Label, green words", ref: "https://www.tiktok.com/@itsgoneviral/video/7312401605167500576", cap: "hustle-green", capY: 0.73,
      // 2026-12-14: the reference sets its label at about 63% height and the green words at about 73% (was 31% / 38%)
      label: { y: 1215, px: 44, box: WHITE_BOX, text: "topic", w: 600 }, chip: { y: 1000, px: 56, w: 600 },
      list: { y: 880, step: 110, px: 66, center: true, pts: false } },
    { id: "middle-label", name: "One label all along", ref: "https://www.tiktok.com/@interviewingstrangers/video/7259975321544396074", cap: "minimal", capY: 0.8,
      label: { y: 1330, px: 54, text: "topic", w: 600, all: true }, chip: null,
      list: { y: 520, step: 110, px: 70, center: true, pts: false } },
    { id: "big-pick", name: "Big pick", ref: "https://www.tiktok.com/@yami_club/video/7270163778627521825", cap: "punch", capY: 0.48,
      label: null, chip: { y: 1180, px: 96, fmt: "hash", w: 900, upper: true },
      list: { y: 420, step: 120, px: 76, center: true, pts: false } },
    { id: "green-label", name: "Green label", ref: "https://www.tiktok.com/@streetcents/video/7164482078443048197", cap: "minimal", capY: 0.7,
      label: { y: 110, px: 50, box: { color: "#3fbf6a", ink: "#ffffff" }, text: "topic", w: 600 }, chip: { y: 640, px: 54, box: { color: "#5b2bd6", ink: "#ffffff" } },
      list: { y: 560, step: 110, px: 66, center: true, pts: false } },
    { id: "or-chip", name: "This or that chip", ref: "https://www.tiktok.com/@interviewingstrangers/video/7188394027887381806", cap: "minimal", capY: 0.5,
      label: { y: 1290, px: 46, box: WHITE_BOX, text: "stack", w: 600 }, chip: null,
      list: { y: 520, step: 110, px: 70, center: true, pts: false } },
    { id: "side-list", name: "List on the left", ref: "https://www.tiktok.com/@top6rankings/video/7490225022775217430", cap: "minimal", capY: 0.74,
      label: { y: 140, px: 44, box: WHITE_BOX, w: 600 }, chip: null,
      list: { y: 330, step: 104, px: 62, early: true, pts: false, numX: 60 / 1080, nameLeft: 120 } },
    { id: "red-label", name: "Red label", ref: "https://www.tiktok.com/@jubilee/video/7304017464000630058", cap: "minimal", capY: 0.76,
      label: { y: 1340, px: 46, box: { color: "#e5333f", ink: "#ffffff" }, w: 600 }, chip: { y: 330, px: 54, fmt: "ord", w: 600 },
      list: { y: 560, step: 110, px: 66, center: true, pts: false } },
    { id: "title-list", name: "Title and numbers", ref: "https://www.tiktok.com/@mindpopyo/video/7453792906458041646", cap: "one-word", capY: 0.55,
      label: { y: 70, px: 42, w: 800, all: true }, chip: null,
      list: { y: 210, step: 100, px: 64, early: true, pts: false, numColor: GOLD, numX: 60 / 1080, nameLeft: 120 } },
    { id: "quiet-title", name: "Title, then quiet", ref: "made", cap: "classic", capY: 0.7,
      label: { y: 300, px: 54, text: "topic", w: 700, secs: 3 }, chip: null,
      list: { y: 560, step: 110, px: 66, center: true, pts: false } },
    { id: "quiet-chips", name: "Small picks", ref: "made", cap: "minimal", capY: 0.78,
      label: null, chip: { y: 1150, px: 50, w: 600 },
      list: { y: 560, step: 110, px: 66, center: true, pts: false } }
  ];

  const TPL = {
    id: "rank-street", formats: FORMATS, name: "Street ranking", lane: "rank", look: "rank",
    about: "A street poll: strangers each rank the same 3 things. A small label stays on, a chip shows each pick as it is said, and the host's result fills a plain numbered list.",
    steps: ["You upload one video already cut from your interviews: the question, each person's answer, the result", "Ethlenos listens for the 3 things, each person's order and the result", "The label, the pick chips and the list appear as it is said. You can change any of it after"],
    needs: [
      { id: "one", say: "One video, already cut together from your interviews", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "About 25 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 120, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Start with the 3 things (\"Lemonade, iced tea or smoothie?\"). Then 2 to 5 people each say their order out loud (\"Smoothie is my number one, lemonade number two…\"). End with the host reading the result", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 5,
    preview: "next/at/r09.mp4?v=0.136.0",
    poster: "next/at/r09.jpg?v=0.136.0",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Street ranking\". One video cut from street interviews. A host line names 3 things; then 2 to 5 different people each say their own order of those same 3 things; then the host reads the result. A small label \"N strangers rank 3 <topic>\" stays on from the start. A chip shows each pick the moment it is said. At the result a numbered list 1. 2. 3. fills in as the host says each thing. The points (1st = 3, 2nd = 2, 3rd = 1) are added up by the code, not by you.\n" +
        "RULES: the 3 things are the ones the host names first, in the order the host says them, as short names (1 to 3 words). Each new person is a new entry in \"people\". A pick is a thing when that person says it; its \"slot\" is the place they give it: 1 for number one / first / best, 2 for number two / second / in the middle, 3 for number three / third / last. Each person ranks all 3 things, each slot once. Only people who rank the things are people: leave out the host and anyone who only chats.\n" +
        "JSON to return:\n{\n \"topic\": \"what is ranked, lower case, max 22 letters, e.g. summer drinks\",\n \"things\": [\"the 3 things, host order, max 14 letters each\"],\n" +
        " \"people\": [{\"start\": \"the transcript word(s) where this person's answer begins, copied as written\", \"picks\": [{\"thing\": \"one of things, exactly\", \"slot\": 1 to 3, \"say\": \"the transcript word(s) where THIS person names that thing, copied as written (even misheard)\"}]}],  // in the order they speak, picks in the order said\n" +
        " \"result\": {\"start\": \"the transcript word(s) where the host's closing line about the result begins, copied as written\"}\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      if (!A || !Array.isArray(A.things) || !Array.isArray(A.people)) throw new Error("No ranking was heard. Name the 3 things, let each person say their order, then read the result, and try again.");
      const len = ed.length;
      const things = [];
      A.things.forEach((x) => { const s = cutW(x, 16); if (s && !things.some((y) => norm(y) === norm(s))) things.push(s); });
      if (things.length !== 3) throw new Error("This template ranks exactly 3 things, and " + (things.length ? things.length + " were heard" : "none were heard") + ". Name the 3 things at the start (\"Lemonade, iced tea or smoothie?\") and try again.");
      // 2026-12-21: a thing shows as the AI wrote it only when every word was said; else the words said where it is first named
      const BAG = T.saidBag(words);
      const shown = things.map((t) => {
        const ok = T.keepSaid(t, words, null, BAG); if (ok) return ok;
        const wi = saidName(words, t, 0); if (wi < 0) return "";
        const want = norm(t).split(" ").filter(Boolean); let m = 0;
        while (m < want.length && words[wi + m] && near(norm(words[wi + m].w), want[m])) m++;   // only the words that match ("Pepperoni", not "Pepperoni, mushroom")
        const run = words.slice(wi, wi + Math.max(1, m)).map((w) => String(w.w).replace(/^[^\p{L}\p{N}$]+|[^\p{L}\p{N}%+]+$/gu, "")).filter(Boolean).join(" ");
        const r = T.keepSaid(cutW(run, 16), words, null, BAG);
        return r ? r.charAt(0).toUpperCase() + r.slice(1) : "";
      });
      if (shown.some((x) => !x)) throw new Error("One of the 3 things couldn't be matched to what was said. Name the 3 things at the start (\"Lemonade, iced tea or smoothie?\") and try again.");
      const thingIdx = (nm) => { const k = norm(nm); let i = things.findIndex((t) => norm(t) === k); if (i < 0) i = things.findIndex((t) => norm(t).indexOf(k) >= 0 || k.indexOf(norm(t)) >= 0); return i; };

      // 1) each person's picks, in the order they are said: a pick is only real when its word is found after the previous one
      const people = [];
      let from = 0;
      A.people.slice(0, 6).forEach((p) => {
        if (!p || !Array.isArray(p.picks)) return;
        const si = p.start ? findSaid(words, p.start, from) : -1;
        let pos = si >= 0 ? si : from;
        const got = [], slots = {}, used = {};
        p.picks.slice(0, 3).forEach((pk) => {
          const ti = thingIdx(pk && pk.thing), slot = Math.round(+(pk && pk.slot));
          if (ti < 0 || !PTS[slot] || slots[slot] || used[ti]) return;
          const wi = findSaid(words, (pk && pk.say) || things[ti], pos);
          if (wi < 0) return;
          slots[slot] = used[ti] = true; pos = wi + 1;
          got.push({ thing: ti, slot: slot, t: words[wi].s });
        });
        if (got.length < 3) return;                           // someone who did not rank all 3 is left out, so every person counts the same
        people.push({ start: si >= 0 ? words[si].s : got[0].t - 0.2, picks: got });
        from = pos;
      });
      if (people.length < 2) throw new Error("Fewer than 2 people ranked all 3 things in what was said. Each person should say all 3 things with their place (\"Smoothie is my number one…\"), then try again.");

      // 2) where the result starts: the host's closing line, after the last pick
      const lastPick = people[people.length - 1].picks.reduce((m, x) => Math.max(m, x.t), 0);
      const ri = A.result && A.result.start ? findSaid(words, A.result.start, 0) : -1;
      let rs = ri >= 0 && words[ri].s > lastPick + 0.4 ? words[ri].s : Math.min(len - 1.5, lastPick + 2.5);
      if (rs <= lastPick) throw new Error("The host's closing line with the result wasn't found after the last person. End the video with the result and try again.");
      const ri0 = Math.max(0, ri >= 0 ? ri : words.findIndex((w) => w.s >= rs));

      // 3) the points, added up from the picks; a tie keeps the host's order
      /* the points decide the crowd's order only; 0.136.0: they are never shown (numbers nobody said) */
      const pts = [0, 0, 0];
      people.forEach((p) => p.picks.forEach((x) => { pts[x.thing] += PTS[x.slot]; }));
      // 2026-12-14: a tie goes the way the host reads it out (it kept the host's first order, so a three-way tie listed
      // "1. Latte" while the host said "cappuccino comes out on top")
      const hostAt = [0, 1, 2].map((k) => { const wi = saidName(words, things[k], ri0); return wi >= 0 ? wi : 1e9; });
      const order = [0, 1, 2].sort((a, b) => (pts[b] - pts[a]) || (hostAt[a] - hostAt[b]) || (a - b));
      // the host says each thing: its line fills in on that word
      const said = order.map((k) => { const wi = saidName(words, things[k], ri0); return wi >= 0 ? words[wi].s : -1; });
      // a line whose word was not heard never shows before the others: after the last heard one, the crowd's number one last of all
      const lastHeard = said.reduce((m, t) => Math.max(m, t), rs + 0.5);
      const fill = said.slice();
      let at = lastHeard;
      for (let r = 2; r >= 0; r--) if (fill[r] < 0) { at += 0.9; fill[r] = at; }
      for (let r = 0; r < 3; r++) fill[r] = clamp(fill[r], rs + 0.3, len - 0.4);

      // 4) the texts
      const texts = [];
      const look = (bx) => bx ? { color: bx.ink, boxOn: true, boxColor: bx.color, boxOpacity: 1, boxRadius: bx.r == null ? 0.34 : bx.r, strokeW: 0 } : { color: "#ffffff", strokeColor: "#000000", strokeW: 0.07 };
      const topic = T.keepSaid(cutW(A.topic, 22), words, null, BAG);   // 2026-12-21: only a said topic (else the plain fixed wording)
      const LB = F.label;
      if (LB) {
        // the premise label: one fixed place, from the first frame to the result (or the whole video)
        const lines = LB.text === "topic" ? [topic ? topic.charAt(0).toUpperCase() + topic.slice(1) : "Street ranking"]
          : LB.text === "things" ? [shown.join(" or ")]
          : LB.text === "stack" ? [shown[0], "or " + shown[1], "or " + shown[2]]
          : [people.length + " people rank 3" + (topic ? " " + topic : " things")];   // 2026-12-14: "people", not "strangers" (they may not be)
        const labelEnd = LB.secs ? Math.min(LB.secs, len) : LB.all ? len : Math.max(1, rs - 0.2);
        const lpx = Math.min.apply(null, lines.map((l) => Math.min(LB.px, 900 / (EM * l.length))));
        lines.forEach((l, i) => texts.push(Object.assign({ text: LB.upper ? l.toUpperCase() : l, start: 0, dur: labelEnd, size: lpx / PX, x: LB.x == null ? 0.5 : LB.x, y: (LB.y + i * lpx * 1.25) / 1920, font: FONT, weight: LB.w || 800,
          shadow: false, animIn: "fade", animInLen: 0.15, animOut: "fade", animOutLen: 0.2 }, LB.box ? { color: LB.box.ink, boxOn: true, boxColor: LB.box.color, boxOpacity: 1, boxRadius: 0.36 } : look(null))));
      }

      // a chip when a pick is said, one at a time, gone after about 1.3 s
      const sfx = [];
      const add = (name, start, gain, why) => { if (ed.hasSound(name)) sfx.push({ name: name, start: Math.max(0, start), gain: gain, why: why }); };
      const CH = F.chip, ORD = ["", "1st", "2nd", "3rd"];
      people.forEach((p, pi) => {
        const end = pi + 1 < people.length ? people[pi + 1].start : rs;
        p.picks.forEach((x, i) => {
          const nxt = i + 1 < p.picks.length ? p.picks[i + 1].t : 1e9;
          const stop = Math.min(nxt, x.t + 1.3, end - 0.05, len);
          if (stop - x.t < 0.4) return;
          if (CH) {
            const label = CH.fmt === "hash" ? "#" + x.slot + " " + shown[x.thing] : CH.fmt === "ord" ? ORD[x.slot] + "  " + shown[x.thing] : x.slot + " · " + shown[x.thing];
            texts.push(Object.assign({ text: CH.upper ? label.toUpperCase() : label, start: x.t, dur: stop - x.t, size: CH.px / PX, x: 0.5, y: CH.y / 1920, font: FONT, weight: CH.w || 800,
              shadow: false, animIn: "fade", animInLen: 0.18, animOut: "fade", animOutLen: 0.15 }, CH.box ? { color: CH.box.ink, boxOn: true, boxColor: CH.box.color, boxOpacity: 1, boxRadius: 0.32 } : look(null)));
          }
          add("pop", x.t, CH ? 0.3 : 0.2, "person " + (pi + 1) + " says " + things[x.thing] + " (" + x.slot + ")");
        });
      });

      // the result: numbers first (dim), each line filled as the host says it, the crowd's number one in its colour
      const LS = F.list;
      const longest = Math.max.apply(null, shown.map((t) => t.length));
      const lpx0 = LS.px || LIST_PX;
      const px = clamp(Math.min(lpx0, (LS.center ? 760 : 560) / (EM * (longest + (LS.center ? 7 : 0)))), Math.min(56, lpx0), lpx0);
      const stroke = 7 / LIST_PX;
      const rowY = (r) => (LS.y + r * LS.step) / 1920;
      const numFrom = LS.early ? 0 : rs;
      if (LS.title) texts.push(Object.assign({ text: LS.title === "topic" ? (topic ? "The crowd's " + topic : "The crowd's order") : LS.title, start: rs, dur: Math.max(0.5, len - rs), size: Math.round(px * 0.62) / PX,
        x: 0.5, y: (LS.y - LS.step * 0.95) / 1920, font: FONT, weight: 800, shadow: false, animIn: "fade", animInLen: 0.2 }, look(LS.titleBox)));
      order.forEach((k, r) => {
        const cy = rowY(r), ft = fill[r], after = Math.max(0.5, len - ft);
        const base = { font: FONT, weight: 800, strokeColor: "#000000", strokeW: stroke, shadow: false };
        const nm = shown[k] + (LS.pts && LS.center ? "  " + pts[k] : "");
        if (LS.center) {
          // one centred line per place: "1. Lemonade  10", the number dim until the host says it
          if (LS.nums !== false) texts.push(Object.assign({}, base, { text: (r + 1) + ".", start: numFrom, dur: Math.max(0.3, ft - numFrom), size: px / PX, color: "#ffffff", opacity: 0.6, x: 0.5, y: cy, animIn: "fade", animInLen: 0.2 }));
          texts.push(Object.assign({}, base, { text: (LS.nums !== false ? (r + 1) + ".  " : "") + nm, start: ft, dur: after, size: px / PX, color: r === 0 && LS.gold ? LS.gold : "#ffffff", x: 0.5, y: cy, animIn: "fade", animInLen: 0.18 }, LS.box ? look(LS.box) : {}));
        } else {
          const NX = LS.numX == null ? NUM_X : LS.numX, NL = LS.nameLeft == null ? NAME_LEFT : LS.nameLeft;
          texts.push(Object.assign({}, base, { text: (r + 1) + ".", start: numFrom, dur: Math.max(0.3, ft - numFrom), size: px / PX, color: LS.numColor || "#ffffff", opacity: LS.numColor ? 1 : 0.6, x: NX, y: cy, animIn: "fade", animInLen: 0.2 }));
          texts.push(Object.assign({}, base, { text: (r + 1) + ".", start: ft, dur: after, size: px / PX, color: LS.numColor || "#ffffff", x: NX, y: cy }));
          const nw = EM * px * shown[k].length, pw = EM * px * String(pts[k]).length;
          texts.push(Object.assign({}, base, { text: shown[k], start: ft, dur: after, size: px / PX, color: r === 0 && LS.gold ? LS.gold : "#ffffff", x: (NL + nw / 2) / 1080, y: cy, animIn: "fade", animInLen: 0.18 }));
          if (LS.pts) texts.push(Object.assign({}, base, { text: String(pts[k]), start: ft, dur: after, size: px / PX, color: "#ffffff", x: (PTS_RIGHT - pw / 2) / 1080, y: cy, animIn: "fade", animInLen: 0.18 }));
        }
        add(r === 0 ? "ding" : "pop", ft, r === 0 ? 0.5 : 0.4, "crowd #" + (r + 1) + " " + things[k]);
      });

      return {
        clip: {},
        texts: texts,
        sfx: sfx,
        captions: { style: (o && o.capStyle) || F.cap, y: F.capY },
        summary: people.length + " people ranked " + shown.join(", ") + ". The crowd's order: " + order.map((k) => shown[k] + " (" + pts[k] + ")").join(", ")
      };
    }
  };

  T.add(TPL);
})();
