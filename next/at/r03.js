/* ═══════════════════════════════════════════════════════════
   next/at/r03.js: Auto template "Start, bench, cut" (rank-start-bench-cut)
   Made from real #startbenchcut videos (ethlenos-dev NO UPLOAD/autotemplate, R03).

   The creator fills the whole frame for the whole video. Only three things are drawn:
     1. a small title chip near the top, there from the first frame
     2. a strip of three option tiles at the bottom. Each comes in when its name is first said, gets a yellow
        ring while it is talked about, and a ring in its verdict colour once it is judged (the cut one goes dark)
     3. a START / BENCH / CUT label above a tile, on the word that says it. In the closing recap each label
        gives one small pulse on its word.
   No end card. Big captions sit above the strip. Quiet sound: a pop per tile, one hit per verdict.
   The tiles are plain cards (the app only has the one video, so no picture of each option); the names and
   labels are ordinary texts, so all of it can be changed by hand afterwards.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const E = window.EthAutoTemplates;
  if (!E) return;
  const norm = E.norm, clamp = E.clamp;

  const GREEN = "#22d36b", AMBER = "#ffb020", RED = "#ff3b4d", YELLOW = "#ffe14d";
  const COL = { start: GREEN, bench: AMBER, cut: RED };
  const WORD = { start: "START", bench: "BENCH", cut: "CUT" };
  // the ways each verdict is said, in case the creator says "benched" or "cutting"
  const SAYS = { start: ["start", "starts", "starting", "started"], bench: ["bench", "benched", "benching", "benches"], cut: ["cut", "cuts", "cutting"] };
  const FONT = "Anton";
  // layout, in fractions of the frame (the design is 1080 x 1920: 270 px tiles, 40 px apart, top at y 1565)
  const TILE = 270 / 1080, CY = (1565 + 135) / 1920, CX = [200 / 1080, 510 / 1080, 820 / 1080];
  const LABEL_Y = 1491 / 1920, NAME_Y = (1565 + 270 - 34) / 1920;
  const px = (n) => n * 420 / 1920;   // text size is on a 420 px high frame; this turns pixels of a 1920 high one into it
  const CARDS = [["#2a3350", "#141a2c"], ["#42304f", "#1d1426"], ["#1f4a4d", "#0f2427"]];

  // "benched" or "Cutting" as the AI may write it, turned into start, bench or cut ("" if it is none of them)
  const verdictOf = (v) => { const w = norm(v).split(" ")[0]; return Object.keys(SAYS).find((k) => SAYS[k].indexOf(w) >= 0) || ""; };
  // shorten to `max` letters at a whole word where it can, never mid-word, no trailing space
  function cut(t, max) {
    t = String(t).replace(/\s+/g, " ").trim();
    if (t.length <= max) return t;
    const c = t.slice(0, max), sp = c.lastIndexOf(" ");
    return (sp >= 3 ? c.slice(0, sp) : c).trim();
  }

  // where a phrase is said (shared with the other templates): the index of its first word, or -1
  const said = (words, phrase, from) => (E._findSaid ? E._findSaid(words, phrase, from) : -1);

  // one tile as a picture (540 px, shown 270 wide): a plain dark card and a ring. state: wait, talk, start, bench, cut
  function tile(k, state) {
    const S = 540, cv = document.createElement("canvas"); cv.width = S; cv.height = S;
    const g = cv.getContext("2d"), r = 68;
    const path = (i) => { g.beginPath(); g.roundRect(i, i, S - 2 * i, S - 2 * i, r - i); };
    const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, CARDS[k][0]); gr.addColorStop(1, CARDS[k][1]);
    path(0); g.fillStyle = gr; g.fill();
    // judged: bench a little dim, cut almost black
    if (state === "bench") { path(0); g.fillStyle = "rgba(0,0,0,0.25)"; g.fill(); }
    if (state === "cut") { path(0); g.fillStyle = "rgba(0,0,0,0.78)"; g.fill(); }
    const ring = state === "talk" ? YELLOW : COL[state] || "#ffffff";
    g.lineWidth = state === "talk" ? 14 : state === "wait" ? 6 : 10;
    g.strokeStyle = state === "wait" ? "rgba(255,255,255,0.4)" : ring;
    path(g.lineWidth / 2); g.stroke();
    return cv;
  }

  const TPL = {
    id: "rank-start-bench-cut", name: "Start, bench, cut", lane: "rank",
    about: "Three options: you start one, bench one and cut one. You fill the frame; three small tiles at the bottom light up and get a START, BENCH or CUT label as you say it.",
    steps: ["You say start, bench, cut and name three things, then judge each one", "Ethlenos listens for each name and each verdict", "The tiles and labels land on your words. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "15 seconds to 1 minute", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 60, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say \"start, bench, cut\", name three things, then say start, bench or cut for each one", tip: true },
      { id: "up", say: "Filmed upright, with your face in the top part of the frame", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 4,
    preview: "next/at/r03.mp4", poster: "next/at/r03.jpg",
    prompt(words, opt) {
      const heard = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Start, bench, cut\". The creator names exactly three options, then says which one they start, which they bench and which they cut. Three small tiles show along the bottom, one for each option. A tile comes in when its name is first said, lights up while it is talked about, and gets a START, BENCH or CUT label on the word that says it. Captions run along the speech.\n" +
        "JSON to return:\n{\n \"title\": \"the edition, max 18 letters, as said (\\\"Food edition\\\"), empty if none was said\",\n \"options\": [{\"name\": \"as it reads on its tile, max 10 letters\", \"say\": \"the transcript word(s) where it is FIRST named\", \"talk\": \"the transcript word(s) where the creator starts talking about it AFTER all three were named\", \"verdict\": \"start, bench or cut\", \"verdictSay\": \"the transcript word(s) where its verdict is said (start, bench, benched, cut...)\"}],\n \"recap\": \"the transcript words where the closing recap begins (the creator says the three verdicts again), or empty if there is none\",\n \"captionStyle\": \"one of the caption styles\"\n}\n" +
        "Exactly three options, in the order they were first named. Each verdict (start, bench, cut) is used once. Copy transcript words exactly as written, even misheard. Never invent an option the creator didn't say.\n" +
        "Caption styles: " + Object.keys(E.CAPS).map((k) => k + " (" + E.CAPS[k] + ")").join("; ") + ".\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + heard;
    },
    async build(A, words, ed) {
      const sorry = "Three options weren't heard. Say \"start, bench, cut\", name three things, then say start, bench or cut for each one, and try again.";
      if (!A || !Array.isArray(A.options) || A.options.length !== 3) throw new Error(sorry);
      const len = ed.length;
      const opts = A.options.map((o) => ({ name: cut((o && o.name) || "", 10), say: o && o.say, talk: o && o.talk,
        verdict: verdictOf(o && o.verdict), vsay: o && o.verdictSay }));
      if (opts.some((o) => !o.name || !SAYS[o.verdict])) throw new Error(sorry);
      if (new Set(opts.map((o) => o.verdict)).size !== 3) throw new Error("Give each of the three a different verdict: one start, one bench and one cut. Then try again.");
      // when each is first named (its tile comes in on that word)
      opts.forEach((o) => {
        let i = said(words, o.say, 0); if (i < 0) i = said(words, o.name, 0);
        if (i < 0) throw new Error("\"" + o.name + "\" wasn't heard as one of your three. Name all three out loud near the start, then try again.");
        o.first = i;
      });
      const introEnd = Math.max.apply(null, opts.map((o) => o.first));
      // where each is talked about: its name (or the AI's words) said again after all three were named
      opts.forEach((o) => {
        let j = o.talk ? said(words, o.talk, introEnd + 1) : -1; if (j < 0) j = said(words, o.name, introEnd + 1);
        if (j < 0) throw new Error("\"" + o.name + "\" is named but never talked about. Say its name again when you give your verdict, then try again.");
        o.spot = j;
      });
      const order = opts.slice().sort((a, b) => a.spot - b.spot);
      // the recap, if one was said after the last verdict has started
      let rc = A.recap ? said(words, A.recap, order[2].spot) : -1;
      order.forEach((o, n) => {
        const to = n < 2 ? order[n + 1].spot : (rc > o.spot ? rc : words.length);
        let v = o.vsay ? said(words, o.vsay, o.spot) : -1;
        if (v < 0 || v >= to) { v = -1; for (let i = o.spot; i < to && v < 0; i++) if (SAYS[o.verdict].indexOf(norm(words[i].w)) >= 0) v = i; }
        if (v < 0) throw new Error("Didn't hear the verdict for \"" + o.name + "\". Say start, bench or cut right after you talk about it, then try again.");
        o.land = words[v].s;
      });
      // a word that comes after the video ends (a transcript longer than the footage) can't be shown
      const late = opts.find((o) => o.land > len - 0.3 || words[o.first].s > len - 0.3);
      if (late) throw new Error("\"" + late.name + "\" comes after the video ends, so it can't be placed. Use a video that holds all of your talking, then try again.");
      opts.forEach((o) => {
        o.k = opts.indexOf(o);
        o.appear = words[o.first].s; o.talkAt = Math.max(o.appear, words[o.spot].s);
        if (o.land <= o.talkAt + 0.05) o.talkAt = Math.max(o.appear, o.land - 0.05);
        // the recap: the verdict word said again
        o.pulse = -1;
        if (rc >= 0) { for (let i = rc; i < words.length; i++) if (SAYS[o.verdict].indexOf(norm(words[i].w)) >= 0) { o.pulse = words[i].s; break; } }
      });

      const overlays = [], texts = [], sfx = [];
      const put = (o, state, from, to) => {
        if (to - from < 0.05) return;
        overlays.push({ canvas: tile(o.k, state), start: from, dur: to - from, x: CX[o.k], y: CY, scale: TILE, name: o.name + " tile" });
      };
      opts.forEach((o) => {
        put(o, "wait", o.appear, o.talkAt);
        put(o, "talk", o.talkAt, o.land);
        put(o, o.verdict, o.land, len);
        // its name, over the tile (it goes dim with a cut tile)
        const d = o.land - o.appear, nm = o.name.toUpperCase();
        texts.push({ text: nm, start: o.appear, dur: len - o.appear, size: px(nm.length > 7 ? 40 : 52), color: "#ffffff", x: CX[o.k], y: NAME_Y,
          font: FONT, weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.1, shadow: false, animIn: "pop", animInLen: 0.25,
          kf: o.verdict === "cut" ? { opacity: [[0, 1, "linear"], [d, 1, "linear"], [d + 0.25, 0.45, "linear"]] } : null });
        // its verdict label, from the word that says it; it pulses once more in the recap
        const s = px(56), kf = {};
        if (o.pulse > o.land + 0.6) { const p = o.pulse - o.land; kf.size = [[0, s, "linear"], [p, s, "out"], [p + 0.15, s * 1.18, "in"], [p + 0.35, s, "linear"]]; }
        texts.push({ text: WORD[o.verdict], start: o.land, dur: len - o.land, size: s, color: COL[o.verdict], x: CX[o.k], y: LABEL_Y,
          font: FONT, weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.1, shadow: false, animIn: "slam", animInLen: 0.25, kf: kf.size ? kf : null });
        if (ed.hasSound("pop")) sfx.push({ name: "pop", start: o.appear, gain: 0.45 });
        const hit = { start: "ding", bench: "bonk", cut: "buzz" }[o.verdict];
        if (ed.hasSound(hit)) sfx.push({ name: hit, start: o.land, gain: 0.7 });
      });
      // the title chip, from the first frame
      const title = String(A.title || "").replace(/\s+/g, " ").trim().slice(0, 18).toUpperCase();
      texts.unshift({ text: "START, BENCH, CUT" + (title ? ": " + title : ""), start: 0, dur: len, size: px(40), color: "#ffffff", x: 0.5, y: 192 / 1920,
        font: FONT, weight: 400, upper: true, boxOn: true, boxColor: "#0a0c16", boxOpacity: 0.75, boxRadius: 0.5, shadow: false });
      // quiet sound: drop one that lands within a moment of another
      sfx.sort((a, b) => a.start - b.start);
      const keep = sfx.filter((c, i) => c.start < len - 0.2 && !sfx.slice(0, i).some((p) => Math.abs(p.start - c.start) < 0.18));
      return {
        clip: { ty: 0 },
        texts: texts.map((t) => { if (!t.kf) delete t.kf; return t; }),
        overlays: overlays,
        sfx: keep,
        captions: { style: E.CAPS[A.captionStyle] ? A.captionStyle : "punch", y: 1385 / 1920 },
        summary: "3 options: start " + opts.find((o) => o.verdict === "start").name + ", bench " + opts.find((o) => o.verdict === "bench").name + ", cut " + opts.find((o) => o.verdict === "cut").name
      };
    }
  };
  E.add(TPL);
})();
