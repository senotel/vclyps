/* next/at/r02.js: the Auto template "Two-person draft" (ranking format R02, built from real drafts).
   Two people take turns picking, then ask who won. A small title sits at the top the whole time, two empty 1-5 lists
   (one per person, in their colour) wait from the first frame, and each pick pops big once in its person's half when
   it is said, then shrinks into its row. When they ask who won, the title turns into WHO WON?. Nothing else covers the
   faces: no tags, edges or end card. Everything is plain texts with keyframes, so it can all be changed by hand. */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm, clamp = T.clamp;

  // the frame is 1080 x 1920 in the design; a text's size is (px / 1920) * 420 in the editor's units
  const FW = 1080, FH = 1920, HALF = FH / 2;
  const U = (px) => (px * 420) / FH;
  const YEL = "#ffd23f", COLS = ["#ff5a36", "#2fd1c4"];
  const LX = 44, LY = 600, RH = 52;        // list: left edge, top of the name line inside a half, row height
  const POP_HOLD = 0.95, POP_MOVE = 0.35;  // a pick stays big this long, then travels to its row over this long

  // how wide a line is (as a share of the frame width) at a text size, measured in the headline font
  let ctx = null;
  function widthOf(text, size) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    const px = (size / 420) * FH;
    ctx.font = '400 ' + px + 'px "Anton", Impact, "Arial Narrow", sans-serif';
    return (ctx.measureText(String(text).toUpperCase()).width + px * 0.1) / FW;
  }
  function fit(text, size, maxW, minSize) {
    while (size > minSize && widthOf(text, size) > maxW) size -= 0.5;
    return size;
  }

  // shorten to `max` letters at a whole word where it can, never mid-word
  function cut(t, max) {
    t = String(t).replace(/\s+/g, " ").trim();
    if (t.length <= max) return t;
    const c = t.slice(0, max), sp = c.lastIndexOf(" ");
    return sp >= 6 ? c.slice(0, sp) : c;
  }

  // a text in the draft's one plain look: Anton capitals, white, a dark outline
  function text(o) {
    return Object.assign({ color: "#ffffff", font: "Anton", weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.09,
      shadow: false, x: 0.5, y: 0.5, animIn: "pop", animInLen: 0.3 }, o);
  }

  T.add({
    id: "rank-draft", name: "Two-person draft", lane: "rank",
    about: "Two people take turns picking. Each pick pops up once, then lands in that person's top five. Then the title asks who won.",
    steps: ["Two of you take turns saying a pick out loud, five each", "Ethlenos listens for each pick and who said it", "The two lists fill in as you talk. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of two people taking turns, one above the other or one after the other", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say each pick out loud, one to three words, taking turns. Then ask who won", tip: true },
      { id: "up", say: "Filmed upright works best, with the lower left of each person's half kept clear", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 4,
    preview: "next/at/r02.mp4", poster: "next/at/r02.jpg",
    prompt(words, opt) {
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Two-person draft\". Two people take turns picking things (for example pizza toppings), up to five each. A small title shows at the top, two empty lists wait, and each pick pops big the moment it is said, then lands in its person's list. At the end they ask the viewers who won, and the title turns into that question.\n" +
        "RULES: Only list picks that are actually said as picks. Never invent a pick, never rate or score them: the viewers decide who won. Picks are short (one to three words, as it should read on screen, max 18 letters). \"by\" is 0 for the person who picks first and 1 for the other. Keep each person's picks in the order said. Give each person a short name if they say it, else \"Player 1\" and \"Player 2\".\n" +
        "JSON to return:\n{\n \"title\": \"a short title for the draft, max 24 letters, like Pizza toppings draft!\",\n \"players\": [\"name of person 0\", \"name of person 1\"],\n \"picks\": [{\"by\": 0, \"name\": \"the pick, as it should read\", \"say\": \"the transcript word(s) where the pick is said, copied as written (even misheard)\"}],\n \"ask\": \"the transcript word(s) where they ask who won, copied as written, or an empty string if they don't\",\n \"captionStyle\": \"none, unless the creator chose a caption style below (the pick pops already show the words, so captions would double them)\"\n}\n" +
        "Caption styles: " + Object.keys(T.CAPS).map((k) => k + " (" + T.CAPS[k] + ")").join("; ") + ".\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed) {
      if (!A || !Array.isArray(A.picks) || !A.picks.length) throw new Error("No picks were heard. Take turns saying each pick out loud (one to three words each), then try again.");
      const len = ed.length;
      // each pick, timed to the moment it is said; five per person at most
      const slots = [0, 0], picks = [];
      let from = 0;
      A.picks.forEach((p) => {
        if (!p || !p.name) return;
        const by = +p.by === 1 ? 1 : 0;
        if (slots[by] >= 5) return;
        const si = findSaid(words, p.say || p.name, from);
        if (si < 0) return;            // a pick that was never said is left out
        from = si + 1;
        const at = Math.max(0, words[si].s - 0.02);
        if (at > len - 1.4) return;
        picks.push({ by: by, slot: slots[by]++, name: cut(p.name, 18), at: at });
      });
      if (!picks.length) throw new Error("The picks didn't match what was said. Say each pick clearly and try again.");
      if (!slots[0] || !slots[1]) throw new Error("Only one person's picks were heard. This format needs two people taking turns.");
      const last = picks.reduce((m, p) => Math.max(m, p.at), 0);

      // when they ask who won: the question, else the first "who" after the last pick, else a little after it
      let end = -1;
      const ai = A.ask ? findSaid(words, A.ask, 0) : -1;
      if (ai >= 0 && words[ai].s > last) end = words[ai].s;
      if (end < 0) for (let i = 0; i < words.length; i++) if (norm(words[i].w) === "who" && words[i].s > last) { end = words[i].s; break; }
      if (end < 0) end = last + 3;
      end = clamp(end, last + 1.5, Math.max(last + 1.5, len - 0.6));
      if (end > len - 0.4) end = len;  // no room: the title just stays

      const texts = [];
      // the title: small, at the top, from the first frame until they ask
      const title = cut(A.title || "Draft", 24);
      texts.push(text({ text: title, start: 0, dur: Math.max(0.5, Math.min(end, len)), size: fit(title, U(70), 0.9, U(40)), y: 80 / FH, strokeW: 0.06, animIn: "fade", animInLen: 0.2 }));
      if (end < len - 0.3) texts.push(text({ text: "Who won?", start: end, dur: len - end, size: U(120), y: 80 / FH, color: YEL, strokeW: 0.05, animInLen: 0.3 }));

      // the two empty lists: a name and 1 to 5, from the first frame
      const names = Array.isArray(A.players) ? A.players : [];
      for (let p = 0; p < 2; p++) {
        const nm = String(names[p] || "Player " + (p + 1)).slice(0, 14);
        texts.push(text({ text: nm, start: 0, dur: len, size: U(46), color: COLS[p], x: (LX + widthOf(nm, U(46)) * FW / 2) / FW, y: (p * HALF + LY + 20) / FH, animIn: "fade", animInLen: 0.2 }));
        texts.push(text({ text: "1.\n2.\n3.\n4.\n5.", start: 0, dur: len, size: U(44), color: COLS[p], lineH: RH / 44, x: (LX + 8 + 15) / FW, y: (p * HALF + LY + 50 + 2 * RH + RH / 2 - 4) / FH, animIn: "fade", animInLen: 0.2 }));
      }

      // each pick: pops big in its person's half, holds, then shrinks and travels into its row and stays
      const fin = U(44);
      picks.forEach((k) => {
        const big = fit(k.name, U(120), 0.8, U(70));
        const small = fin, w = widthOf(k.name, small);
        const rx = (LX + 56 + (w * FW) / 2) / FW, ry = (k.by * HALF + LY + 50 + k.slot * RH + RH / 2 - 4) / FH;
        const py = (k.by * HALF + HALF * 0.42) / FH;
        texts.push(text({ text: k.name, start: k.at, dur: Math.max(0.5, len - k.at), size: big, x: 0.5, y: py, strokeW: 0.07, animInLen: 0.25,
          kf: { x: [[0, 0.5, "linear"], [POP_HOLD, 0.5, "smooth"], [POP_HOLD + POP_MOVE, rx, "linear"]],
                y: [[0, py, "linear"], [POP_HOLD, py, "smooth"], [POP_HOLD + POP_MOVE, ry, "linear"]],
                size: [[0, big, "linear"], [POP_HOLD, big, "smooth"], [POP_HOLD + POP_MOVE, small, "linear"]] } }));
      });

      const sfx = [];
      picks.forEach((k) => { const n = k.by === 0 ? "pop" : "ding"; if (ed.hasSound(n)) sfx.push({ name: n, start: k.at, gain: 0.7, why: k.name + " is picked" }); });
      if (end < len - 0.3 && ed.hasSound("pop")) sfx.push({ name: "pop", start: end, gain: 0.5, why: "the question" });

      return {
        clip: { ty: 0 },     // the footage stays full frame, never dimmed
        texts: texts,
        sfx: sfx,
        // the pick pops already show each pick, so captions are off unless the creator chose a style (they would double the word)
        captions: T.CAPS[A.captionStyle] ? { style: A.captionStyle, y: 0.5 } : null,
        summary: picks.length + " picks (" + slots[0] + " and " + slots[1] + ")"
      };
    }
  });

  // where a phrase is said (same approach as the ranking board)
  function findSaid(words, phrase, from) {
    return T._findSaid(words, phrase, from);
  }
})();
