/* ═══════════════════════════════════════════════════════════
   next/at/r04.js: Blind ranking (auto template rank-blind)
   Made from the ranking format R04 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r04.py, ten real videos).

   The creator fills the whole frame and says "Rank these … without knowing what comes next". A slim column of numbers
   1 to 5 runs down the left edge from the first frame. Each pick is ONE square tile that pops up over the chest the
   moment it is named, then shrinks into its number when the creator says "number N". A number that is already taken
   shakes red. The end is simply the full list. Everything is plain editor texts with keyframes, so it can all be
   changed by hand afterwards.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const { norm, clamp } = T;
  const findSaid = T._findSaid;
  // 2026-12-21: a text cut short ends at a word, never inside one (and the AI's emoji are dropped: nobody typed them)
  const cutW = (s, n) => { s = String(s || "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim(); if (s.length <= n) return s; const c = s.lastIndexOf(" ", n); return (c > n * 0.4 ? s.slice(0, c) : s.slice(0, n)).replace(/(?:[\s,;:&-]+|\s(?:and|or|a|an|the|of|with|to|in|on|for))+$/i, ""); };
  // the words as said from word i on, as many as the phrase has, without their punctuation
  const saidRun = (words, i, phrase) => { const n = Math.max(1, norm(phrase).split(" ").filter(Boolean).length); return words.slice(i, i + n).map((w) => String(w.w).replace(/^[^\p{L}\p{N}$]+|[^\p{L}\p{N}%+]+$/gu, "")).filter(Boolean).join(" "); };

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const PX = 1920 / 420;
  const FONT = "Anton";
  const TILE_COLORS = ["#7a3cff", "#ff2d8d", "#139fe8", "#ff8a1f", "#e8365d"];
  const GOLD = "#ffd23c", RED = "#ff3040";
  const NUM_X = 0.053;                                   // the number column, left edge
  const rowY = (s) => (378 + s * 188) / 1920;            // centre of row s (0 to 4)
  const BIG_Y = 1110 / 1920;                             // the tile over the chest
  const SLOT_WORD = ["one", "two", "three", "four", "five"];
  const DIGITS = { "1": 0, "2": 1, "3": 2, "4": 3, "5": 4, one: 0, two: 1, three: 2, four: 3, five: 4 };

  // a pick's name on the tile: one word per line when 2 to 3 words, else two balanced lines
  function tileLines(name) {
    const ws = String(name || "").toUpperCase().replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    if (ws.length <= 3) return ws;
    let best = 1, gap = 1e9;
    for (let k = 1; k < ws.length; k++) {
      const d = Math.abs(ws.slice(0, k).join(" ").length - ws.slice(k).join(" ").length);
      if (d < gap) { gap = d; best = k; }
    }
    return [ws.slice(0, best).join(" "), ws.slice(best).join(" ")];
  }

  // the tile's two text sizes (big over the chest, small in its row) and how wide the small one is, as fractions of the frame
  function tileSizes(lines) {
    const longest = Math.max.apply(null, lines.map((l) => l.length));
    const big = Math.max(40, Math.min(82, 285 / (0.5 * longest), 265 / (1.15 * lines.length)));
    const small = Math.max(18, big * 156 / 340);
    return { big: big / PX, small: small / PX, smallW: (longest * 0.5 * small + 0.64 * small) / 1080 };
  }

  // the slot number said at or after word `from`: "number one", "number 3"; the first, or the last when asked
  function findSlot(words, from, last) {
    let hit = -1;
    for (let i = Math.max(0, from); i < words.length - 1; i++) {
      if (norm(words[i].w) !== "number") continue;
      const d = DIGITS[norm(words[i + 1].w)];
      if (d == null) continue;
      hit = i;
      if (!last) break;
    }
    return hit;
  }

  /* 0.128.0 formats: ten more looks of the same video, each copied from one real blind-ranking video (or made plain).
     build() reads these; FORMATS[0] is the look this template always had. Sizes are pixels on the 1080 x 1920 frame.
     col:  the number column (show: always / filled = a number shows only once its row is taken / none;
           style: anton, dot "1.", colon "1:", pill = the number in a box; x, top and step of the rows; nameL = where a
           placed name starts)
     tile: how a pick shows when it is named (style: box = coloured boxes, text = coloured words with no box,
           square = a coloured square, card = a white card, dark = a dark card, none; y = where; scale = how big)
     place: shrink = the tile shrinks into its row; label = a small "#3 Name" label shows for a moment instead
     hook: center = big two lines at the chest, row = the same with "1 2 3 4 5" under it, top = a small title at the
           top for the whole video, chin = one small tilted question at chin height, low = one plain line for the
           first 3 seconds, corner = one small label top-left for the whole video, none
     end:  list = the finished list as small plain lines at the end; shake = a taken slot shakes (else it only turns
           red); sfx: all / lock / none (the AI's own sounds with a reason stay); cap / capY = the caption style */
  const SANS = "Outfit";
  const FORMATS = [
    { id: "classic", name: "Colour tiles", ref: "https://www.tiktok.com/@themakeshiftproject/video/7208568835773844779",
      col: { show: "always", style: "anton", x: 0.053, top: 378, step: 188, size: 76, nameL: 100, minX: 0.157 },
      tile: { style: "box", y: 1110, scale: 1 }, place: "shrink", hook: "center", end: "", shake: true, sfx: "all", cap: null },
    { id: "small-title", name: "Small title list", ref: "https://www.tiktok.com/@itsjie77/video/7668439097236524295",
      col: { show: "always", style: "dot", x: 0.06, top: 470, step: 112, size: 50, nameL: 118, minX: 0 },
      tile: { one: true, style: "text", y: 790, scale: 0.85 }, place: "shrink", hook: "top", end: "", shake: false, sfx: "lock", cap: "minimal", capY: 0.74 },
    { id: "black-pills", name: "Black number pills", ref: "https://www.tiktok.com/@arsenal/video/7504233574762188055",
      col: { show: "always", style: "pill", pill: "#111111", ink: "#ffffff", x: 0.05, top: 190, step: 116, size: 52, nameL: 118, minX: 0 },
      tile: { one: true, style: "card", x: 0.6, y: 540, scale: 0.5 }, place: "shrink", hook: "none", end: "", shake: false, sfx: "lock", cap: "classic", capY: 0.74 },
    { id: "head-square", name: "Square above head", ref: "https://www.tiktok.com/@motogp/video/7385175688015285537",
      col: { show: "always", style: "pill", pill: "#000000", pillOp: 0.35, ink: "#ffffff", radius: 0.12, x: 0.05, top: 190, step: 112, size: 50, nameL: 124, minX: 0 },
      tile: { one: true, style: "square", x: 0.6, y: 330, scale: 0.62 }, place: "shrink", hook: "none", end: "", shake: false, sfx: "lock", cap: "minimal", capY: 0.74 },
    { id: "colon-labels", name: "Numbers row hook", ref: "https://www.tiktok.com/@themakeshiftproject/video/7498096537533402398",
      col: { show: "always", style: "colon", x: 0.05, top: 900, step: 120, size: 64, nameL: 112, minX: 0 },
      tile: { one: true, style: "card", x: 0.6, y: 760, scale: 0.7 }, place: "shrink", hook: "row", end: "", shake: false, sfx: "lock", cap: null },
    { id: "chin-question", name: "Tilted question", ref: "https://www.tiktok.com/@blindtobes/video/7349992363424582945",
      col: { show: "always", style: "pill", pill: "#ffffff", pillOp: 0.85, ink: "#e0245e", radius: 0.3, x: 0.05, top: 190, step: 112, size: 48, nameL: 124, minX: 0 },
      tile: { one: true, style: "dark", x: 0.6, y: 300, scale: 0.5 }, place: "shrink", hook: "chin", end: "", shake: false, sfx: "lock", cap: "minimal", capY: 0.74 },
    { id: "fill-in", name: "List fills in", ref: "https://www.tiktok.com/@shepgold/video/7658082288235826446",
      col: { show: "filled", style: "anton", x: 0.053, top: 420, step: 150, size: 64, nameL: 100, minX: 0 },
      tile: { one: true, style: "dark", y: 260, scale: 0.6 }, place: "shrink", hook: "none", end: "", shake: false, sfx: "none", cap: "classic", capY: 0.74 },
    { id: "small-labels", name: "Small labels", ref: "https://www.tiktok.com/@paigeeatsgood/video/7511028163539930399",
      col: { show: "none", style: "anton", x: 0.053, top: 378, step: 188, size: 76, nameL: 100, minX: 0 },
      tile: { style: "none" }, place: "label", hook: "low", end: "list", shake: false, sfx: "none", cap: "minimal", capY: 0.8 },
    { id: "captions-only", name: "Captions only", ref: "made",
      col: { show: "none", style: "anton", x: 0.053, top: 378, step: 188, size: 76, nameL: 100, minX: 0 },
      tile: { style: "none" }, place: "none", hook: "corner", end: "", shake: false, sfx: "none", cap: "classic", capY: 0.72 },
    { id: "plain-sans", name: "Plain list", ref: "made",
      col: { show: "always", style: "sans", x: 0.055, top: 560, step: 120, size: 54, nameL: 112, minX: 0 },
      tile: { one: true, style: "plain", y: 1180, scale: 0.75 }, place: "shrink", hook: "low", end: "", shake: false, sfx: "none", cap: "minimal", capY: 0.76 },
    { id: "soft-pills", name: "Soft pills", ref: "https://www.tiktok.com/@yinrun_hello/video/7359144436770540833",
      col: { show: "always", style: "pill", pill: "#ffffff", pillOp: 0.6, ink: "#333333", radius: 0.35, x: 0.05, top: 170, step: 112, size: 46, nameL: 124, minX: 0 },
      tile: { one: true, style: "card", x: 0.6, y: 230, scale: 0.5 }, place: "shrink", hook: "none", end: "", shake: false, sfx: "lock", cap: "classic", capY: 0.74 }
  ];
  const TPL = {
    id: "rank-blind", name: "Blind ranking", lane: "rank", look: "rank",
    about: "Rank five things without knowing what comes next. A number column down the left, and each pick pops up as you name it, then shrinks into its number.",
    steps: ["You say what you are ranking, then name each pick and say its number", "Ethlenos listens for each name and each \"number N\"", "The tiles pop up and lock into place as you talk. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 120, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say what you are ranking, then each pick by name and \"number one\", \"number two\"… for 3 to 5 picks", tip: true },
      { id: "up", say: "Filmed upright with your face and chest in view works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 5,
    preview: "next/at/r04.mp4",
    poster: "next/at/r04.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Blind ranking\". The creator fills the screen and ranks 3 to 5 things one by one without knowing what comes next. A column of numbers 1 to 5 runs down the left. Each pick shows as one square tile the moment it is named, then shrinks into its number when the creator says \"number N\". A short hook (\"Rank these\" / \"street snacks (blindly)\") shows from the opening words until the first pick.\n" +
        "RULES: a pick is each thing named after the opening hook. Its slot is the number the creator says for it (\"number one\" means 1). A slot can only be used once: if the creator talks about a slot that is already taken (\"number one is gone\"), do not make that a pick; put it in that pick's \"deny\" instead.\n" +
        "JSON to return:\n{\n \"hook\": {\"top\": \"2 to 3 words, max 14 letters, e.g. Rank these\", \"bottom\": \"what is ranked, max 26 letters, e.g. street snacks; add (blindly) only if the creator says blind or blindly\", \"say\": \"the transcript word(s) where the hook starts, copied as written\"},\n" +
        " \"items\": [{\"name\": \"as it should read on the tile, 1 to 3 words, max 18 letters\", \"say\": \"the transcript word(s) where it is named, copied as written (even misheard)\", \"slot\": 1 to 5, \"lock\": \"the transcript words where its slot is said, e.g. number three\", \"lockLast\": true only when the creator says that same \\\"number N\\\" more than once and the LAST one is the real lock, else leave out,\n" +
        "   \"deny\": optional {\"say\": \"the transcript word(s) where the creator says a slot is taken\", \"slot\": the taken slot 1 to 5}}],  // in the order named, 3 to 5\n" +
        " \"captionStyle\": \"punch\",\n" +
        " \"sfx\": [{\"sound\": \"gasp or sadtrombone or another sound from the list\", \"say\": \"the transcript word(s) where it lands\", \"why\": \"the reason in a few words\"}]  // 0 to 2, only for real regret or surprise\n}\n" +
        "Sounds (real recordings): " + (opt.sounds || []).join("; ") + ".\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      if (!A || !Array.isArray(A.items) || !A.items.length) throw new Error("No picks were heard. Say what you are ranking, name each pick, then say \"number one\", \"number two\"… and try again.");
      const len = ed.length;
      const BAG = T.saidBag(words);   // 2026-12-21: every AI-worded text on screen must be said (T.keepSaid), else the said words or nothing
      // 1) where each pick is named and where its number is said
      const items = [];
      let from = 0, prevLand = 0;
      A.items.slice(0, 5).forEach((it) => {
        const raw = String((it && (it.name || it.say)) || "").replace(/\s+/g, " ").trim();
        const slot = Math.round(+(it && it.slot)) - 1;
        if (!raw || !(slot >= 0 && slot <= 4)) return;
        const si = findSaid(words, it.say || raw, from);
        if (si < 0) return;                                  // a pick that is never said is left out
        // the name as the AI wrote it only when every word of it was said; else the words said where it is named
        const name = cutW(T.keepSaid(cutW(raw, 18), words, null, BAG) || T.keepSaid(saidRun(words, si, it.say || raw), words, null, BAG).replace(/^\p{Ll}/u, (c) => c.toUpperCase()), 18);
        if (!name) return;
        const rev = Math.max(0, words[si].s - 0.05);
        if (rev < prevLand - 0.3) return;
        let m = -1;
        if (it.lock) {
          let li = findSaid(words, it.lock, si + 1);
          while (li >= 0 && it.lockLast) { m = li; li = findSaid(words, it.lock, li + 1); }   // the same phrase said again: the last one counts
          if (m < 0) m = li;
        }
        if (m < 0) m = findSlot(words, si + 1, !!it.lockLast);
        if (m < 0 || DIGITS[norm(words[m + 1] && words[m + 1].w)] !== slot) {
          const alt = findSlot(words, si + 1, !!it.lockLast);   // the AI's slot and the spoken one differ: believe the spoken one
          if (alt < 0) return;
          m = alt;
        }
        const spokenSlot = DIGITS[norm(words[m + 1].w)];
        if (items.some((x) => x.slot === spokenSlot)) return;   // that number was already locked: not a second pick
        const land = clamp(Math.max(words[m + 1].s, rev + 1.2), rev + 1.2, len - 0.2);
        const fly0 = Math.max(land - 0.4, rev + 0.9);
        let deny = null;
        if (it.deny && it.deny.say) {
          const di = findSaid(words, it.deny.say, si + 1), ds = Math.round(+it.deny.slot) - 1;
          if (di >= 0 && ds >= 0 && ds <= 4) deny = { t: words[di].s, slot: ds };
        }
        from = m + 2; prevLand = land;
        items.push({ name: name, slot: spokenSlot, rev: rev, fly0: fly0, land: land, deny: deny, k: items.length });
      });
      if (items.length < 3) throw new Error("Only " + items.length + " pick" + (items.length === 1 ? "" : "s") + " matched what you said. Name each pick and say its number (\"number one\"…), then try again.");
      items.sort((a, b) => a.rev - b.rev);
      // a denied slot only counts when someone really holds it by then
      items.forEach((it) => { if (it.deny && !items.some((o) => o.slot === it.deny.slot && o.land <= it.deny.t)) it.deny = null; });

      const texts = [];
      const C = F.col, TL = F.tile;
      const rowAt = (s) => (C.top + s * C.step) / 1920;
      const numText = (s) => C.style === "dot" ? (s + 1) + "." : C.style === "colon" ? (s + 1) + ":" : String(s + 1);
      // one number of the column, in this format's look
      const numLook = (s, o) => {
        const t = { text: numText(s), size: C.size / PX, color: "#ffffff", x: C.x, y: rowAt(s), shadow: false };
        if (C.style === "anton" || C.style === "colon") Object.assign(t, { font: FONT, weight: 400, strokeColor: "#000000", strokeW: 0.066 });
        else if (C.style === "pill") Object.assign(t, { font: SANS, weight: 700, color: C.ink, strokeW: 0, boxOn: true, boxColor: C.pill, boxOpacity: C.pillOp || 1, boxRadius: C.radius != null ? C.radius : 0.3 });
        else Object.assign(t, { font: SANS, weight: 700, strokeColor: "#000000", strokeW: 0.04, shadow: true, shOpacity: 0.6, shBlur: 0.2 });
        return Object.assign(t, o);
      };
      // 2) the number column: from the first frame to the end (or, "filled", from when its row is taken)
      if (C.show !== "none") {
        for (let s = 0; s < 5; s++) {
          let st = 0;
          if (C.show === "filled") { const own = items.find((x) => x.slot === s); if (!own) continue; st = own.land; }
          texts.push(numLook(s, { start: st, dur: len - st }, st ? { animIn: "fade", animInLen: 0.2 } : {}));
        }
      }
      // 3) the hook, from the first opening word to just before the first pick (never longer than 5 s)
      const h = A.hook || {};
      const hi = h.say ? findSaid(words, h.say, 0) : -1;
      // only a said hook line (2026-12-21); else the words said where the hook starts ("Rank these")
      const top = T.keepSaid(cutW(h.top || "Rank these", 14), words, null, BAG) || (hi >= 0 ? T.keepSaid(cutW(saidRun(words, hi, h.say), 14), words, null, BAG) : "");
      // 0.136.0: "(blindly)" only when the creator says blind / blindly (it could be added when nobody said it)
      const saidBlind = words.some((w) => /^blind/.test(norm(w.w)));
      const bottom = T.keepSaid(cutW(saidBlind ? String(h.bottom || "") : String(h.bottom || "").replace(/\s*\(?\bblind(ly)?\b\)?/gi, "").trim(), 30), words, null, BAG);
      const hs = Math.max(0, (hi >= 0 && words[hi].s < items[0].rev ? words[hi].s : words[0].s) - 0.05);
      const hd = Math.min(5, items[0].rev - 0.1 - hs);
      const both = (top + " " + bottom).trim();
      const sans = (o) => Object.assign({ font: SANS, weight: 700, color: "#ffffff", strokeColor: "#000000", strokeW: 0.04, shadow: true, shOpacity: 0.65, shBlur: 0.2, x: 0.5 }, o);
      if (F.hook === "center" || F.hook === "row") {
        if (hd >= 0.8) {
          const rows = F.hook === "row" ? [[top, 112, 840 / 1920, GOLD], [bottom, 78, 968 / 1920, "#ffffff"]] : [[top, 150, 735 / 1920, GOLD], [bottom, 84, 875 / 1920, "#ffffff"]];
          rows.forEach((r) => {
            if (!r[0]) return;
            // 2026-12-21: one line always (a long "coffee drinks (blindly)" wrapped onto the 1 2 3 4 5 row)
            texts.push({ text: r[0], start: hs, dur: hd, size: Math.min(r[1], 820 / (0.55 * Math.max(1, r[0].length))) / PX, color: r[3], x: 0.54, y: r[2], font: FONT, weight: 400, upper: true,
              strokeColor: "#000000", strokeW: r[1] > 100 ? 0.067 : 0.12, shadow: false, animIn: "pop", animInLen: 0.18, animOut: "fade", animOutLen: 0.2 });
          });
          // the five open places, side by side under the hook
          if (F.hook === "row") for (let s = 0; s < 5; s++) texts.push({ text: String(s + 1), start: hs, dur: hd, size: 92 / PX, color: "#ffffff", x: 0.3 + s * 0.1, y: 1112 / 1920,
            font: FONT, weight: 400, strokeColor: "#000000", strokeW: 0.07, shadow: false, animIn: "fade", animInLen: 0.18, animOut: "fade", animOutLen: 0.2 });
        }
      } else if (F.hook === "top" && both) {
        texts.push(sans({ text: both, start: 0, dur: len, size: 46 / PX, y: 175 / 1920, weight: 600 }));
      } else if (F.hook === "chin" && hd >= 0.8) {
        if (top) texts.push({ text: top, start: hs, dur: hd, size: 44 / PX, color: "#ffffff", x: 0.46, y: 1060 / 1920, font: SANS, weight: 800, strokeColor: "#e0245e", strokeW: 0.14, shadow: false, rotate: -6, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 });
        if (bottom) texts.push({ text: bottom.toUpperCase(), start: hs, dur: hd, size: Math.min(96, 1500 / Math.max(8, bottom.length)) / PX, color: "#ffffff", x: 0.5, y: 1150 / 1920, font: SANS, weight: 900,
          strokeColor: "#e0245e", strokeW: 0.12, shadow: false, rotate: -6, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 });
      } else if (F.hook === "low" && both) {
        texts.push(sans({ text: both, start: hs, dur: Math.min(3, Math.max(1, items[0].rev - hs)), size: 52 / PX, y: 1300 / 1920, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }));
      } else if (F.hook === "corner" && both) {
        texts.push(sans({ text: both, start: 0, dur: len, size: 38 / PX, x: Math.min(0.5, (70 + both.length * 10.5) / 1080), y: 150 / 1920, weight: 600,
          strokeW: 0, shadow: false, boxOn: true, boxColor: "#000000", boxOpacity: 0.55, boxRadius: 0.3 }));
      }
      // 4) one tile per pick: shows when named, then shrinks into its row on "number N" (or a small label instead)
      const tile = (it, o) => {
        const soft = TL.style === "card" || TL.style === "dark" || TL.style === "plain";
        let lines, sz;
        if (TL.one) {
          // the newer looks: the name on one line, so it still reads once it sits small in its row
          const nm = String(it.name).toUpperCase(), em = 0.6, small = C.size * 0.8;
          lines = [soft ? nm.charAt(0) + it.name.slice(1) : nm];
          sz = { big: Math.min(110, 820 / (em * nm.length)) * (TL.scale || 1) / PX, small: small / PX, smallW: (nm.length * em * small + 0.64 * small) / 1080 };
        } else { lines = tileLines(it.name); sz = tileSizes(lines); }
        const x2 = Math.max(C.minX || 0, (C.nameL + sz.smallW * 1080 / 2) / 1080), y2 = rowAt(it.slot);
        const col = o && o.red ? RED : TILE_COLORS[it.k % TILE_COLORS.length];
        const base = { text: lines.join("\n"), color: "#ffffff", font: FONT, weight: 400, shadow: false };
        if (TL.style === "box") Object.assign(base, { boxOn: true, boxColor: col, boxOpacity: 1, boxRadius: 0.35 });
        else if (TL.style === "square") Object.assign(base, { boxOn: true, boxColor: col, boxOpacity: 1, boxRadius: 0.06 });
        else if (TL.style === "text") Object.assign(base, { color: col, strokeColor: "#000000", strokeW: 0.09 });
        else if (TL.style === "card") Object.assign(base, { font: SANS, weight: 700, color: o && o.red ? RED : "#111111", boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.2 });
        else if (TL.style === "dark") Object.assign(base, { font: SANS, weight: 700, color: o && o.red ? RED : "#ffffff", boxOn: true, boxColor: "#16161a", boxOpacity: 0.88, boxRadius: 0.3 });
        else if (TL.style === "plain") Object.assign(base, { font: SANS, weight: 700, color: o && o.red ? RED : "#ffffff", strokeColor: "#000000", strokeW: 0.04, shadow: true, shOpacity: 0.7, shBlur: 0.2 });
        return { sz: sz, x2: x2, y2: y2, base: base };
      };
      const bigY = (TL.y || 1110) / 1920, bigX = TL.x || 0.5;
      if (TL.style !== "none") items.forEach((it) => {
        const t = tile(it), a = it.fly0 - it.rev, b = it.land - it.rev;
        /* 2026-12-21: a card shown above the head sits at the height of the list, so a name already placed in that row ran
           into it ("Chocolate cake Ice cream cone" read as one line). The card now starts right of any placed name it
           would touch, smaller if it must, so it stays inside the frame. */
        let cx = bigX, big = t.sz.big;
        if (TL.one && TL.x) {
          const L = String(it.name).length, bpx = big * PX, halfW = (L * 0.6 * bpx + 0.64 * bpx) / 2, halfH = bpx * 0.75;
          let left = 0;
          items.forEach((o) => {
            if (o === it || o.land >= it.land) return;
            const ot = tile(o), spx = ot.sz.small * PX;
            if (Math.abs(ot.y2 * 1920 - bigY * 1920) < halfH + spx * 0.75) left = Math.max(left, ot.x2 * 1080 + ot.sz.smallW * 1080 / 2 + 28);
          });
          if (left && bigX * 1080 - halfW < left) {
            const f = Math.min(1, (1040 - left) / (2 * halfW));
            if (f >= 0.6) { big = t.sz.big * f; cx = (left + halfW * f) / 1080; }
          }
        }
        texts.push(Object.assign({}, t.base, { start: it.rev, dur: Math.max(0.5, len - it.rev), size: big, x: cx, y: bigY, animIn: "pop", animInLen: 0.22,
          kf: { x: [[0, cx, "linear"], [a, cx, "smooth"], [b, t.x2, "linear"]], y: [[0, bigY, "linear"], [a, bigY, "smooth"], [b, t.y2, "linear"]],
            size: [[0, big, "linear"], [a, big, "smooth"], [b, t.sz.small, "linear"]] } }));
      });
      if (F.place === "label") items.forEach((it, n) => {
        // 2026-12-21: the last label ends where the finished list starts (it sat under the list, a second "#4 Name")
        const nx = items[n + 1], end = Math.min(len, it.land + 2.2, nx ? nx.rev : len, F.end === "list" ? Math.max.apply(null, items.map((x) => x.land)) + 0.4 : len);
        if (end - it.land < 0.5) return;
        texts.push(sans({ text: "#" + (it.slot + 1) + " " + it.name, start: it.land, dur: end - it.land, size: 46 / PX, x: 0.68, y: 1380 / 1920, animIn: "fade", animInLen: 0.15, animOut: "fade", animOutLen: 0.15 }));
      });
      // the finished list, small and plain, once the last pick is placed
      if (F.end === "list") {
        const t0 = Math.max.apply(null, items.map((x) => x.land)) + 0.4;
        if (t0 < len - 0.8) {
          const list = items.slice().sort((a, b) => a.slot - b.slot).map((x) => "#" + (x.slot + 1) + " " + x.name).join("\n");
          texts.push(sans({ text: list, start: t0, dur: len - t0, size: 44 / PX, y: 1190 / 1920, animIn: "fade", animInLen: 0.25 }));
        }
      }
      // 5) a slot that is already taken: its number and its tile turn red for a moment (and shake, in the first look)
      const shake = (x) => [[0, x, "linear"], [0.1, x + 0.014, "linear"], [0.2, x - 0.014, "linear"], [0.3, x + 0.01, "linear"], [0.4, x - 0.01, "linear"], [0.5, x, "linear"]];
      if (C.show !== "none" && TL.style !== "none") items.forEach((it) => {
        if (!it.deny) return;
        const own = items.find((o) => o.slot === it.deny.slot && o.land <= it.deny.t), s = it.deny.slot;
        const n = numLook(s, { start: it.deny.t, dur: 0.9 });
        if (C.style === "pill") n.boxColor = "#e8365d"; else n.color = "#ff4650";
        if (F.shake) n.kf = { x: shake(C.x) };
        texts.push(n);
        const t = tile(own, { red: true });
        const r = Object.assign({}, t.base, { start: it.deny.t, dur: 0.9, size: t.sz.small, x: t.x2, y: t.y2 });
        if (F.shake) r.kf = { x: shake(t.x2) };
        texts.push(r);
      });
      // 6) sounds: a pop on the name, a thud on the lock, a buzz on a taken slot, the AI's own only with a reason
      const sfx = [];
      const add = (name, start, gain, why) => { if (ed.hasSound(name)) sfx.push({ name: name, start: Math.max(0, start), gain: gain, why: why }); };
      items.forEach((it) => {
        if (F.sfx === "all") add("pop", it.rev + 0.02, 0.7, it.name + " is named");
        if (F.sfx !== "none") add("punch", it.land, F.sfx === "all" ? 0.8 : 0.6, it.name + " locks into " + (it.slot + 1));
        if (it.deny && F.sfx === "all") add("error", it.deny.t, 0.7, "slot " + (it.deny.slot + 1) + " is taken");
      });
      (Array.isArray(A.sfx) ? A.sfx : []).slice(0, 2).forEach((c) => {
        if (!c || !c.sound || !c.why || !ed.hasSound(c.sound)) return;
        const i = findSaid(words, c.say, 0); if (i < 0) return;
        add(c.sound, words[i].s, 0.8, String(c.why).slice(0, 60));
      });
      return {
        clip: {},
        texts: texts,
        sfx: sfx,
        // the first look leaves the captions as they are (the tile already shows each name); the others pick a quiet style
        captions: F.cap ? { style: (o && o.capStyle) || F.cap, y: F.capY } : null,
        summary: items.length + " picks locked into " + items.map((x) => SLOT_WORD[x.slot]).join(", ")
      };
    }
  };

  T.add(TPL);
})();
