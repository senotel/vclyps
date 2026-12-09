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
    tokens: 5,
    preview: "next/at/r04.mp4",
    poster: "next/at/r04.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Blind ranking\". The creator fills the screen and ranks 3 to 5 things one by one without knowing what comes next. A column of numbers 1 to 5 runs down the left. Each pick shows as one square tile the moment it is named, then shrinks into its number when the creator says \"number N\". A short hook (\"Rank these\" / \"street snacks (blindly)\") shows from the opening words until the first pick.\n" +
        "RULES: a pick is each thing named after the opening hook. Its slot is the number the creator says for it (\"number one\" means 1). A slot can only be used once: if the creator talks about a slot that is already taken (\"number one is gone\"), do not make that a pick; put it in that pick's \"deny\" instead.\n" +
        "JSON to return:\n{\n \"hook\": {\"top\": \"2 to 3 words, max 14 letters, e.g. Rank these\", \"bottom\": \"what is ranked, max 26 letters, e.g. street snacks (blindly)\", \"say\": \"the transcript word(s) where the hook starts, copied as written\"},\n" +
        " \"items\": [{\"name\": \"as it should read on the tile, 1 to 3 words, max 18 letters\", \"say\": \"the transcript word(s) where it is named, copied as written (even misheard)\", \"slot\": 1 to 5, \"lock\": \"the transcript words where its slot is said, e.g. number three\", \"lockLast\": true only when the creator says that same \\\"number N\\\" more than once and the LAST one is the real lock, else leave out,\n" +
        "   \"deny\": optional {\"say\": \"the transcript word(s) where the creator says a slot is taken\", \"slot\": the taken slot 1 to 5}}],  // in the order named, 3 to 5\n" +
        " \"captionStyle\": \"punch\",\n" +
        " \"sfx\": [{\"sound\": \"gasp or sadtrombone or another sound from the list\", \"say\": \"the transcript word(s) where it lands\", \"why\": \"the reason in a few words\"}]  // 0 to 3, only for real regret or surprise\n}\n" +
        "Sounds (real recordings): " + (opt.sounds || []).join("; ") + ".\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed) {
      if (!A || !Array.isArray(A.items) || !A.items.length) throw new Error("No picks were heard. Say what you are ranking, name each pick, then say \"number one\", \"number two\"… and try again.");
      const len = ed.length;
      // 1) where each pick is named and where its number is said
      const items = [];
      let from = 0, prevLand = 0;
      A.items.slice(0, 5).forEach((it) => {
        const name = String((it && (it.name || it.say)) || "").replace(/\s+/g, " ").trim().slice(0, 22);
        const slot = Math.round(+(it && it.slot)) - 1;
        if (!name || !(slot >= 0 && slot <= 4)) return;
        const si = findSaid(words, it.say || name, from);
        if (si < 0) return;                                  // a pick that is never said is left out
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
      // 2) the number column, from the first frame to the end
      for (let s = 0; s < 5; s++) {
        texts.push({ text: String(s + 1), start: 0, dur: len, size: 76 / PX, color: "#ffffff", x: NUM_X, y: rowY(s), font: FONT, weight: 400,
          strokeColor: "#000000", strokeW: 0.066, shadow: false });
      }
      // 3) the hook, from the first opening word to just before the first pick (never longer than 5 s)
      const h = A.hook || {};
      const top = String(h.top || "Rank these").slice(0, 16), bottom = String(h.bottom || "").slice(0, 30);
      const hi = h.say ? findSaid(words, h.say, 0) : -1;
      const hs = Math.max(0, (hi >= 0 && words[hi].s < items[0].rev ? words[hi].s : words[0].s) - 0.05);
      const hd = Math.min(5, items[0].rev - 0.1 - hs);
      if (hd >= 0.8) {
        [[top, 150, 735 / 1920, GOLD], [bottom, 84, 875 / 1920, "#ffffff"]].forEach((r) => {
          if (!r[0]) return;
          texts.push({ text: r[0], start: hs, dur: hd, size: r[1] / PX, color: r[3], x: 0.54, y: r[2], font: FONT, weight: 400, upper: true,
            strokeColor: "#000000", strokeW: r[1] > 100 ? 0.067 : 0.12, shadow: false, animIn: "pop", animInLen: 0.18, animOut: "fade", animOutLen: 0.2 });
        });
      }
      // 4) one tile per pick: pops up over the chest when named, shrinks into its number on "number N"
      const tile = (it, o) => {
        const sz = tileSizes(tileLines(it.name)), x2 = Math.max(0.157, (100 + sz.smallW * 1080 / 2) / 1080), y2 = rowY(it.slot);
        const col = o && o.red ? RED : TILE_COLORS[it.k % TILE_COLORS.length];
        return { sz: sz, x2: x2, y2: y2, base: { text: tileLines(it.name).join("\n"), color: "#ffffff", font: FONT, weight: 400, shadow: false,
          boxOn: true, boxColor: col, boxOpacity: 1, boxRadius: 0.35 } };
      };
      items.forEach((it) => {
        const t = tile(it), a = it.fly0 - it.rev, b = it.land - it.rev;
        texts.push(Object.assign({}, t.base, { start: it.rev, dur: Math.max(0.5, len - it.rev), size: t.sz.big, x: 0.5, y: BIG_Y, animIn: "pop", animInLen: 0.22,
          kf: { x: [[0, 0.5, "linear"], [a, 0.5, "smooth"], [b, t.x2, "linear"]], y: [[0, BIG_Y, "linear"], [a, BIG_Y, "smooth"], [b, t.y2, "linear"]],
            size: [[0, t.sz.big, "linear"], [a, t.sz.big, "smooth"], [b, t.sz.small, "linear"]] } }));
      });
      // 5) a slot that is already taken: its number and its tile shake red for a moment
      const shake = (x) => [[0, x, "linear"], [0.1, x + 0.014, "linear"], [0.2, x - 0.014, "linear"], [0.3, x + 0.01, "linear"], [0.4, x - 0.01, "linear"], [0.5, x, "linear"]];
      items.forEach((it) => {
        if (!it.deny) return;
        const own = items.find((o) => o.slot === it.deny.slot && o.land <= it.deny.t), s = it.deny.slot;
        texts.push({ text: String(s + 1), start: it.deny.t, dur: 0.9, size: 76 / PX, color: "#ff4650", x: NUM_X, y: rowY(s), font: FONT, weight: 400,
          strokeColor: "#000000", strokeW: 0.066, shadow: false, kf: { x: shake(NUM_X) } });
        const t = tile(own, { red: true });
        texts.push(Object.assign({}, t.base, { start: it.deny.t, dur: 0.9, size: t.sz.small, x: t.x2, y: t.y2, kf: { x: shake(t.x2) } }));
      });
      // 6) sounds: a pop on the name, a swoosh and a thud on the lock, a buzz on a taken slot, the AI's own only with a reason
      const sfx = [];
      const add = (name, start, gain, why) => { if (ed.hasSound(name)) sfx.push({ name: name, start: Math.max(0, start), gain: gain, why: why }); };
      items.forEach((it) => {
        add("pop", it.rev + 0.02, 0.7, it.name + " is named");
        add("swoosh2", it.fly0, 0.4, it.name + " flies to its number");
        add("punch", it.land, 0.8, it.name + " locks into " + (it.slot + 1));
        if (it.deny) add("error", it.deny.t, 0.7, "slot " + (it.deny.slot + 1) + " is taken");
      });
      (Array.isArray(A.sfx) ? A.sfx : []).slice(0, 3).forEach((c) => {
        if (!c || !c.sound || !c.why || !ed.hasSound(c.sound)) return;
        const i = findSaid(words, c.say, 0); if (i < 0) return;
        add(c.sound, words[i].s, 0.8, String(c.why).slice(0, 60));
      });
      return {
        clip: {},
        texts: texts,
        sfx: sfx,
        captions: { style: "punch", y: 0.84 },
        summary: items.length + " picks locked into " + items.map((x) => SLOT_WORD[x.slot]).join(", ")
      };
    }
  };

  T.add(TPL);
})();
