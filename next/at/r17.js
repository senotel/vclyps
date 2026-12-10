/* ═══════════════════════════════════════════════════════════
   next/at/r17.js: Auto template "Save one" (rank-save-one)
   Made from real "save one" / "one gotta go" videos (ethlenos-dev NO UPLOAD/autotemplate, R17).

   The creator fills the whole frame for the whole video. Only a few small things are drawn:
     1. a title chip near the top from the first frame ("SAVE ONE: FOOD EDITION"), and under it a small
        "ROUND 2 OF 3" that changes with each round
     2. one strip of small tiles at the bottom, the round's group. Each tile comes in when its name is said.
        When the pick is said the others go dark with a thin red cross and the one that stays gets a gold
        ring and a SAVED label
     3. a tiny list at the left that adds one line per round (the one that stayed). On the closing words
        the list turns gold, so the last frame is the recap.
   No end card. Big captions sit above the strip. Quiet sound: a pop per tile, a bonk and a ding on each pick.
   The tiles are plain cards (the app only has the one video, so no picture of each thing); the names, the
   labels and the list are ordinary texts, so all of it can be changed by hand afterwards.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const E = window.EthAutoTemplates;
  if (!E) return;
  const norm = E.norm, clamp = E.clamp;

  const GOLD = "#ffc928", RED = "#ff3b4d", GREY = "#c9ccd6";
  const FONT = "Anton";
  // layout, in pixels of the design (1080 x 1920); the app's text size is on a 420 px high frame, px() turns one into the other
  const W = 1080, H = 1920;
  const px = (n) => n * 420 / H;
  const PAD = 56, GAP = 26, TSMAX = 236, TY = 1545;
  const CHIP_Y = 170, ROUND_Y = 262, LIST_X = 44, LIST_Y = 350, LIST_STEP = 64;
  // the plain cards the tiles are drawn on (one per place in the strip)
  const CARDS = [["#2a3350", "#141a2c"], ["#42304f", "#1d1426"], ["#1f4a4d", "#0f2427"], ["#4d3a24", "#26190d"], ["#3a2430", "#1c0f17"]];

  const said = (words, phrase, from) => (E._findSaid ? E._findSaid(words, phrase, from) : -1);
  const tileSize = (n) => Math.min(TSMAX, Math.floor((W - 2 * PAD - (n - 1) * GAP) / n));

  // how wide a line of Anton is at a size in design pixels (the real font if the page has it, else a close guess)
  let ctx = null;
  function wide(str, size) {
    try { if (!ctx) ctx = document.createElement("canvas").getContext("2d"); ctx.font = size + "px " + FONT + ", Impact, sans-serif"; return ctx.measureText(str).width; }
    catch (e) { return str.length * size * 0.46; }
  }

  // one tile as a picture: a plain card. state: wait (thin white ring), keep (thick gold ring), out (dark, thin red cross)
  function tile(k, state) {
    const S = 480, cv = document.createElement("canvas"); cv.width = S; cv.height = S;
    const g = cv.getContext("2d"), r = 70;
    const path = (i) => { g.beginPath(); g.roundRect(i, i, S - 2 * i, S - 2 * i, Math.max(2, r - i)); };
    const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, CARDS[k % CARDS.length][0]); gr.addColorStop(1, CARDS[k % CARDS.length][1]);
    path(0); g.fillStyle = gr; g.fill();
    if (state === "out") {
      path(0); g.fillStyle = "rgba(0,0,0,0.62)"; g.fill();
      g.strokeStyle = "rgba(255,59,77,0.92)"; g.lineWidth = 18; g.lineCap = "round";
      g.beginPath(); g.moveTo(82, 82); g.lineTo(S - 82, S - 82); g.moveTo(S - 82, 82); g.lineTo(82, S - 82); g.stroke();
      g.lineWidth = 6; g.strokeStyle = "rgba(255,255,255,0.28)"; path(3); g.stroke();
    } else if (state === "keep") {
      g.lineWidth = 20; g.strokeStyle = GOLD; path(10); g.stroke();
    } else {
      g.lineWidth = 6; g.strokeStyle = "rgba(255,255,255,0.45)"; path(3); g.stroke();
    }
    return cv;
  }

  const TPL = {
    id: "rank-save-one", name: "Save one", lane: "rank",
    about: "Groups of things, round after round: you keep ONE and the rest go. You fill the frame; small tiles show each group, the others get crossed out when you pick, and a tiny list of what you saved turns gold at the end.",
    steps: ["You say the rule, read out a group of things, then say which one stays. Repeat for each round", "Ethlenos listens for each name and each pick", "The tiles, crosses and list land on your words. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 1 minute", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 60, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say the rule, name the things in each round (2 to 5), then say the one you keep. End with a closing line", tip: true },
      { id: "up", say: "Filmed upright, with your face in the top part of the frame", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 4,
    preview: "next/at/r17.mp4", poster: "next/at/r17.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const heard = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Save one\". The creator plays a game in rounds. Each round they read out a group of things (2 to 5), then say which ONE they keep; the rest go. A small tile comes in for each thing on the word that names it; on the pick the other tiles get crossed out and the kept one is marked SAVED. A tiny list at the left adds the kept thing of each round. On the closing line the list turns gold. There are no captions: the tiles carry the words.\n" +
        "JSON to return:\n{\n \"title\": \"the edition, max 18 letters, as said (\\\"Food edition\\\"), empty if none was said\",\n \"rounds\": [{\"label\": \"what this round is, one short word, max 9 letters (\\\"Lunch\\\")\", \"items\": [{\"name\": \"as it reads on its tile, max 12 letters\", \"say\": \"the transcript word(s) where it is named in the group\"}], \"keep\": \"the name of the one thing kept, exactly as in items\", \"keepSay\": \"the transcript word(s) where the creator says the pick AFTER reading the group (copied as written)\"}],\n \"final\": \"the transcript word(s) where the closing line begins (the creator wraps up after the last pick), or empty if there is none\"\n}\n" +
        "Rounds in spoken order, 2 to 4 of them. Exactly one kept thing per round. Copy transcript words exactly as written, even misheard. Never invent a thing the creator didn't say. Ignore the rule being explained at the start: it is not a round.\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + heard;
    },
    async build(A, words, ed) {
      const sorry = "No rounds were heard. Say the rule, name the things in each round, then say the one you keep, and try again.";
      if (!A || !Array.isArray(A.rounds)) throw new Error(sorry);
      const len = ed.length;
      const rounds = A.rounds.slice(0, 4).map((r) => ({
        label: String((r && r.label) || "").replace(/\s+/g, " ").trim().slice(0, 9),
        items: (r && Array.isArray(r.items) ? r.items : []).slice(0, 5).map((it) => ({ name: String((it && it.name) || "").replace(/\s+/g, " ").trim().slice(0, 12), say: it && it.say })),
        keep: r && r.keep, keepSay: r && r.keepSay
      })).filter((r) => r.items.length);
      if (rounds.length < 2) throw new Error("Only one round was heard. Play at least two rounds: name a group, say the one you keep, then do it again. Then try again.");
      rounds.forEach((r, n) => {
        if (r.items.length < 2 || r.items.some((it) => !it.name)) throw new Error("Round " + (n + 1) + " needs at least two things named. Name each one out loud, then try again.");
      });

      // when each thing is named (its tile comes in on that word), in spoken order
      let from = 0;
      rounds.forEach((r, n) => {
        r.items.forEach((it, k) => {
          let i = said(words, it.say, from); if (i < 0) i = said(words, it.name, from);
          if (i < 0) throw new Error("\"" + it.name + "\" wasn't heard in round " + (n + 1) + ". Name every thing out loud, one after the other, then try again.");
          it.k = k; it.first = i; it.appear = Math.max(0, words[i].s - 0.02); from = i + 1;
        });
        r.intro = from;      // the first word after the group was read out
      });
      // where the pick is said: after the group, before the next round starts
      const notes = [];
      rounds.forEach((r, n) => {
        const keep = r.items.find((it) => norm(it.name) === norm(r.keep)) || r.items.find((it) => norm(it.name).indexOf(norm(r.keep)) >= 0 && norm(r.keep));
        if (!keep) throw new Error("Round " + (n + 1) + ": the one you keep isn't one of the things you named. Say its name again as your pick, then try again.");
        r.keepK = keep.k;
        const nextFirst = n + 1 < rounds.length ? rounds[n + 1].items[0].first : words.length;
        let j = r.keepSay ? said(words, r.keepSay, r.intro) : -1; if (j < 0) j = said(words, keep.name, r.intro);
        if (j >= nextFirst) j = -1;
        const lastNamed = words[r.intro - 1];
        if (j < 0) { notes.push(n); r.land = Math.min(len - 0.3, lastNamed.e + 1.0); }
        else r.land = Math.max(words[j].s, lastNamed.e + 0.05);
        r.t0 = r.items[0].appear;
      });
      // a round whose pick comes after the footage ends can't be shown at its right time: leave it (and any after it) out
      const fit = rounds.findIndex((r) => r.land > len - 0.4 || r.t0 > len - 0.6);
      if (fit >= 0) rounds.length = fit;
      if (rounds.length < 2) throw new Error("Your video ends before the second round is played. Play at least two rounds, each with the one you keep, within the video, then try again.");
      rounds.forEach((r, n) => { r.end = n + 1 < rounds.length ? rounds[n + 1].t0 : len; });
      // the closing line: the list turns gold on it
      const last = rounds[rounds.length - 1];
      const fi = A.final ? said(words, A.final, last.intro) : -1;
      const final = fi >= 0 && words[fi].s > last.land ? words[fi].s : Math.max(last.land + 1, len - 3);

      try { if (document.fonts && document.fonts.load) await document.fonts.load("50px " + FONT); } catch (e) {}

      const overlays = [], texts = [], sfx = [];
      const keepOnly = (t) => { Object.keys(t).forEach((k) => { if (t[k] == null) delete t[k]; }); return t; };

      // the title chip, from the first frame; big and on a dark box so it reads over the footage
      const title = String(A.title || "").replace(/\s+/g, " ").trim().slice(0, 18).toUpperCase();
      texts.push({ text: "SAVE ONE" + (title ? ": " + title : ""), start: 0, dur: len, size: px(58), color: "#ffffff", x: 0.5, y: CHIP_Y / H,
        font: FONT, weight: 400, upper: true, boxOn: true, boxColor: "#0a0c16", boxOpacity: 0.88, boxRadius: 0.5, shadow: false });

      rounds.forEach((r, n) => {
        // which round it is, under the chip, from the first thing of the round
        texts.push({ text: "ROUND " + (n + 1) + " OF " + rounds.length, start: r.t0, dur: Math.max(0.2, r.end - r.t0), size: px(40), color: "#ffffff", x: 0.5, y: ROUND_Y / H,
          font: FONT, weight: 400, upper: true, boxOn: true, boxColor: "#0a0c16", boxOpacity: 0.7, boxRadius: 0.5, shadow: false, animIn: "fade", animInLen: 0.2 });

        const ts = tileSize(r.items.length), x0 = (W - (r.items.length * ts + (r.items.length - 1) * GAP)) / 2;
        r.items.forEach((it) => {
          const cx = (x0 + it.k * (ts + GAP) + ts / 2) / W, cy = (TY + ts / 2) / H;
          const kept = it.k === r.keepK;
          const out = r.land + 0.06 * it.k;                    // the crosses come in one after another, 60 ms apart
          const put = (state, a, b) => { if (b - a >= 0.05) overlays.push({ canvas: tile(it.k, state), start: a, dur: b - a, x: cx, y: cy, scale: ts / W, name: it.name + " tile" }); };
          if (kept) { put("wait", it.appear, r.land); put("keep", r.land, r.end); }
          else { put("wait", it.appear, out); put("out", out, r.end); }
          // its name on the tile: as big as fits, and dim once it is gone
          const nm = it.name.toUpperCase(); let sz = 50; while (sz > 26 && Math.max(wide(nm, sz), nm.length * sz * 0.5) > ts - 24) sz -= 2;
          const d = out - it.appear;
          texts.push(keepOnly({ text: nm, start: it.appear, dur: Math.max(0.2, r.end - it.appear), size: px(sz), color: "#ffffff", x: cx, y: (TY + ts - 32) / H,
            font: FONT, weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.1, shadow: false, animIn: "pop", animInLen: 0.25,
            kf: kept ? null : { opacity: [[0, 1, "linear"], [d, 1, "linear"], [d + 0.25, 0.4, "linear"]] } }));
          if (kept) texts.push({ text: "SAVED", start: r.land, dur: Math.max(0.2, r.end - r.land), size: px(52), color: GOLD, x: cx, y: (TY - 40) / H,
            font: FONT, weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.1, shadow: false, animIn: "slam", animInLen: 0.25 });
          if (ed.hasSound("pop")) sfx.push({ name: "pop", start: it.appear, gain: 0.4 });
        });
        if (ed.hasSound("bonk")) sfx.push({ name: "bonk", start: r.land, gain: 0.45 });
        if (ed.hasSound("ding")) sfx.push({ name: "ding", start: r.land + 0.2, gain: 0.55 });

        // the tiny list: the round's small label, then the one that stayed; white, then gold on the closing line
        const from2 = r.land + 0.55, name = r.items[r.keepK].name.toUpperCase(), lab = r.label.toUpperCase();
        const lw = lab ? wide(lab, 34) + 16 : 0, nw = wide(name, 56);
        const y = (LIST_Y + n * LIST_STEP) / H, lx = lab ? (LIST_X + lw / 2 - 8) / W : 0;
        const nx = (LIST_X + lw + nw / 2) / W;
        const dim = (c, a, b) => {
          if (b - a < 0.05) return;
          if (lab) texts.push({ text: lab, start: a, dur: b - a, size: px(34), color: GREY, x: lx, y: y + 6 / H, font: FONT, weight: 400, upper: true,
            strokeColor: "#000000", strokeW: 0.1, shadow: false, animIn: a === from2 ? "left" : null, animInLen: 0.25 });
          texts.push({ text: name, start: a, dur: b - a, size: px(56), color: c, x: nx, y: y, font: FONT, weight: 400, upper: true,
            strokeColor: "#000000", strokeW: 0.1, shadow: false, animIn: a === from2 ? "left" : null, animInLen: 0.25 });
        };
        if (from2 < final) { dim("#ffffff", from2, final); dim(GOLD, final, len); } else dim(GOLD, from2, len);
      });
      texts.forEach((t) => { if (!t.animIn) { delete t.animIn; delete t.animInLen; } });
      if (ed.hasSound("tada")) sfx.push({ name: "tada", start: final, gain: 0.5 });

      // quiet sound: drop one that lands within a moment of another
      sfx.sort((a, b) => a.start - b.start);
      const keep = sfx.filter((c, i) => c.start < len - 0.2 && !sfx.slice(0, i).some((p) => Math.abs(p.start - c.start) < 0.16));
      return {
        clip: { ty: 0 },
        texts: texts,
        overlays: overlays,
        sfx: keep,
        captions: null,   // none: the tiles and the list carry the words, and the top videos have no captions
        summary: rounds.length + " rounds: " + rounds.map((r) => r.items[r.keepK].name).join(", ") + (notes.length ? " (a pick wasn't said again in " + notes.length + " round" + (notes.length > 1 ? "s" : "") + ")" : "")
      };
    }
  };
  E.add(TPL);
})();
