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
  // 0.169.0 (fuzz): a name the AI worded shows only when every word of it was said; else the words said where it is named
  const saidAt = (words, i, say) => { const n = Math.max(1, Math.min(4, norm(say || "").split(" ").filter(Boolean).length || 2));
    return words.slice(i, i + n).map((w) => String(w.w || "")).join(" ").replace(/[^\p{L}\p{N}'&\s-]/gu, "").replace(/\s+/g, " ").trim(); };

  // the frame is 1080 x 1920 in the design; a text's size is (px / 1920) * 420 in the editor's units
  const FW = 1080, FH = 1920, HALF = FH / 2;
  const U = (px) => (px * 420) / FH;
  const YEL = "#ffd23f", COLS = ["#ff5a36", "#2fd1c4"];
  const LX = 44, LY = 340, RH = 92;        // list: left edge, top of the name line inside a half, row height
  // 2026-12-16: the halves' lists were half the size of the references' (rows 2.7% of the frame high vs 5.8% in jackcote30);
  // they are now 76 px type on 92 px rows (4.8%), the list starts higher in each half so its last row still ends ~80 px
  // above the middle (where captions sit) and ~80 px above the bottom, and each pick is fitted into the left ~60% of the
  // frame (shrunk per line, never cut), so the right of each half (the face, the watermark) stays clear.
  const POP_HOLD = 0.95, POP_MOVE = 0.35;  // a pick stays big this long, then travels to its row over this long

  // how wide a line is (as a share of the frame width) at a text size, measured in the headline font
  let ctx = null;
  function widthOf(text, size, F) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    const px = (size / 420) * FH;
    ctx.font = (F ? F.weight : 400) + ' ' + px + 'px ' + (F ? '"' + F.font + '", ' : "") + '"Anton", Impact, "Arial Narrow", sans-serif';
    return (ctx.measureText(String(text).toUpperCase()).width + px * 0.1) / FW;
  }
  function fit(text, size, maxW, minSize, F) {
    while (size > minSize && widthOf(text, size, F) > maxW) size -= 0.5;
    return size;
  }

  // shorten to `max` letters at a whole word where it can, never mid-word
  function cut(t, max) {
    t = String(t).replace(/\s+/g, " ").trim();
    if (t.length <= max) return t;
    const c = t.slice(0, max), sp = c.lastIndexOf(" ");
    // never end on a joining word ("Pepperoni and" from "Pepperoni and sausage")
    return (sp >= 6 ? c.slice(0, sp) : c).replace(/\s+(and|or|with|of|the|&|n)$/i, "");
  }

  // a text in the draft's one plain look: Anton capitals, white, a dark outline
  function text(o) {
    return Object.assign({ color: "#ffffff", font: "Anton", weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.09,
      shadow: false, x: 0.5, y: 0.5, animIn: "pop", animInLen: 0.3 }, o);
  }

  /* 0.128.0 formats: the same draft drawn the way one real draft video draws it (ethlenos-dev NO UPLOAD/autotemplate
     examples/rank2/R02-two-person-draft/FORMATS.md). formats[0] is the look this template always had. Pixels on a
     1080 x 1920 frame. lists: each person's list, its top left corner; rh the row height; num the list's type size;
     names: each list headed by its person's name; pop: big (in the person's half), small (at popAt) or none (the pick
     just appears in its row); ask: the size of WHO WON? at the end (0 = none); cap: a caption style, "ai" or null.
     hdr / hdrY: how far below a list's top its rows start, and where its name line sits (default 50 / 20, for ~44 px type);
     rowMaxX: the right edge (px) a pick in its row may reach, shrunk per line to fit (default: none); popY: where in its
     person's half a big pop sits (share of the half, default 0.42). */
  const FORMATS = [
    { id: "halves", name: "Two halves", ref: "https://www.tiktok.com/@jackcote30/video/7369348555414228267",
      font: "Anton", weight: 400, title: { y: 80, size: 70 }, lists: [{ x: LX, y: LY }, { x: LX, y: HALF + LY }], rh: RH, num: 76, names: true,
      hdr: 92, hdrY: 38, rowMaxX: 640, popY: 0.28, nums: "player", pop: "big", ask: 120, cap: "ai", capY: 0.5 }
    ,
    // a bold title on top, the two lists side by side low down, each pick shown small in the middle first
    { id: "side-by-side", name: "Side-by-side lists", ref: "https://www.tiktok.com/@waterboyzshow/video/7662791960134044958",
      font: "Montserrat", weight: 900, title: { y: 150, size: 56 }, lists: [{ x: 40, y: 1160 }, { x: 580, y: 1160 }], rh: 48, num: 34, names: false,
      nums: "white", pop: "small", popAt: { x: 540, y: 980 }, popSize: 60, ask: 0, cap: null },
    // the title across the middle with the two lists right under it, close together; the picks just fill in
    { id: "middle", name: "Lists in the middle", ref: "https://www.tiktok.com/@themakeshiftproject/video/7439851903577558302",
      font: "Anton", weight: 400, title: { y: 880, size: 76 }, lists: [{ x: 50, y: 930 }, { x: 560, y: 930 }], rh: 58, num: 44, names: false,
      nums: "white", pop: "none", ask: 0, cap: null },
    // a yellow title on the chest, two columns of plain names under it
    { id: "yellow-title", name: "Yellow title", ref: "https://www.tiktok.com/@themakeshiftproject/video/7220521186327940394",
      font: "Oswald", weight: 700, title: { y: 860, size: 64, color: "#ffd23f" }, lists: [{ x: 40, y: 910 }, { x: 560, y: 910 }], rh: 62, num: 42, names: false,
      nums: "white", pop: "none", ask: 0, cap: null },
    // a plain title on top, each person's name and list in the top corners, the right one mirrored
    { id: "corners", name: "Top corners", ref: "https://www.tiktok.com/@breadbasketofficial/video/7364073957646929195",
      font: "Inter", weight: 600, title: { y: 140, size: 56 }, lists: [{ x: 20, y: 200 }, { x: 20, y: 200, right: true }], rh: 56, num: 40, names: true,
      cols: ["#ffffff", "#ffffff"], nums: "white", pop: "none", ask: 0, cap: null },
    // a title on top, the lists low on the left and right edges (the right one mirrored), each pick big in the middle first
    { id: "mirrored", name: "Mirrored lists", ref: "https://www.tiktok.com/@mercbros/video/7677706172039793951",
      font: "Montserrat", weight: 900, title: { y: 110, size: 60 }, lists: [{ x: 24, y: 1060 }, { x: 24, y: 1060, right: true }], rh: 62, num: 48, names: false,
      nums: "white", pop: "small", popAt: { x: 540, y: 900 }, popSize: 84, ask: 0, cap: null },
    // the two names and lists in the middle, captions under them carry the talk
    { id: "with-captions", name: "Lists and captions", ref: "https://www.tiktok.com/@brianfitt7/video/7673268208467463438",
      font: "Montserrat", weight: 900, title: null, lists: [{ x: 24, y: 820 }, { x: 560, y: 820 }], rh: 54, num: 38, names: true, cols: ["#ffffff", "#ffffff"],
      nums: "white", pop: "none", ask: 0, cap: "punch", capY: 0.72 },
    // only one red tag in the middle the whole time; each pick shows for a moment as it is said
    { id: "red-tag", name: "Red tag", ref: "https://www.tiktok.com/@you_shouldknow.fan/video/7287398858387148075",
      font: "Montserrat", weight: 900, title: { y: 800, size: 46, bar: "#e5283a" }, lists: null, popAt: { x: 540, y: 1180 }, popSize: 64, ask: 0, cap: null },
    // nothing but small captions; the picks are in the words
    { id: "captions-only", name: "Captions only", ref: "https://www.tiktok.com/@karissaeats/video/7549671120983657758",
      font: "Montserrat", weight: 800, title: { on: false }, lists: null, popAt: { x: 540, y: 1180 }, popSize: 0, ask: 0, cap: "minimal", capY: 0.62, sounds: false, noPicks: true },
    // a yellow title on top, the lists low and side by side; picks just fill in, then WHO WON? in the title's place
    { id: "yellow-top", name: "Yellow title on top", ref: "https://www.tiktok.com/@waterboyzshow/video/7661335118077807902",
      font: "Montserrat", weight: 900, title: { y: 150, size: 60, color: "#ffd23f" }, lists: [{ x: 40, y: 1240 }, { x: 580, y: 1240 }], rh: 46, num: 34, names: false,
      nums: "white", pop: "none", ask: 90, cap: null },
    // made: the two lists in their halves as always, but no pop and no sounds: the names just appear in their rows
    { id: "quiet-halves", name: "Quiet halves", ref: "made",
      font: "Anton", weight: 400, title: { y: 140, size: 60 }, lists: [{ x: LX, y: LY }, { x: LX, y: HALF + LY }], rh: RH, num: 76, names: true,
      hdr: 92, hdrY: 38, rowMaxX: 640, nums: "player", pop: "none", ask: 0, cap: null, sounds: false }
    //FORMATS_MORE
  ];

  T.add({
    id: "rank-draft", name: "Two-person draft", lane: "rank",
    about: "Two people take turns picking. Each pick pops up once, then lands in that person's top five. When you ask who won, the title turns into that question.",
    steps: ["Two of you take turns saying a pick out loud, five each", "Ethlenos listens for each pick and who said it", "The two lists fill in as you talk. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of two people taking turns, one above the other or one after the other", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say each pick out loud, one to three words, taking turns. Then ask who won", tip: true },
      { id: "up", say: "Filmed upright works best, with the lower left of each person's half kept clear", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 4,
    preview: "next/at/r02.mp4?v=cb1221", poster: "next/at/r02.jpg?v=cb1221",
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
    formats: FORMATS,
    build(A, words, ed, o) {
      if (!A || !Array.isArray(A.picks) || !A.picks.length) throw new Error("No picks were heard. Take turns saying each pick out loud (one to three words each), then try again.");
      const len = ed.length;
      // each pick, timed to the moment it is said; five per person at most
      const slots = [0, 0], picks = [];
      const BAG = T.saidBag(words);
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
        const shown = T.keepSaid(p.name, words, null, BAG) || cut(saidAt(words, si, p.say), 18);
        if (!shown) return;
        picks.push({ by: by, slot: slots[by]++, name: shown, at: at });
      });
      if (!picks.length) throw new Error("The picks didn't match what was said. Say each pick clearly and try again.");
      if (!slots[0] || !slots[1]) throw new Error("Only one person's picks were heard. This format needs two people taking turns.");
      const last = picks.reduce((m, p) => Math.max(m, p.at), 0);

      // when they ask who won: the question, else the first "who" after the last pick, else a little after it
      let end = -1;
      const ai = A.ask ? findSaid(words, A.ask, 0) : -1;
      if (ai >= 0 && words[ai].s > last) end = words[ai].s;
      if (end < 0) for (let i = 0; i < words.length; i++) if (norm(words[i].w) === "who" && words[i].s > last) { end = words[i].s; break; }
      // 2026-12-14: WHO WON? only shows when they really ask it; otherwise the title just stays (no words they didn't say)
      if (end < 0) end = len;
      else end = clamp(end, last + 1.5, Math.max(last + 1.5, len - 0.6));
      if (end > len - 0.4) end = len;  // no room: the title just stays

      const texts = [];
      // a look is laid over formats[0]; the keys only the halves set (hdr, hdrY, rowMaxX, popY) are cleared first, so the
      // other looks keep their own defaults instead of inheriting the halves' big list
      const F = Object.assign({}, FORMATS[0], { hdr: 0, hdrY: 0, rowMaxX: 0, popY: 0 }, (o && o.format) || FORMATS[0]), TI = F.title ? Object.assign({}, FORMATS[0].title, F.title) : { on: false, y: 80 };
      const st = { font: F.font, weight: F.weight };
      const W = (t, z) => widthOf(t, z, F), FIT = (t, z, m, mn) => fit(t, z, m, mn, F);
      const cols = F.cols || COLS, ncol = (p) => (F.nums === "white" ? "#ffffff" : cols[p]);
      // the title: small, at the top, from the first frame until they ask (or for its own few seconds)
      // 2026-12-17: the title only in the creator's words (a topic they never said, "Pizza toppings draft!" for a video
      // that never says pizza, is not shown); else the plain "Draft"
      const heard = new Set(["draft"]); words.forEach((w) => norm(w.w).split(" ").forEach((x) => x && heard.add(x)));
      let title = cut(A.title || "", 24);
      if (!norm(title) || !norm(title).split(" ").every((x) => heard.has(x) || heard.has(x.replace(/s$/, "")) || heard.has(x + "s"))) title = "Draft";
      const tEnd = TI.dur ? Math.min(TI.dur, end, len) : Math.min(end, len);
      if (TI.on !== false) texts.push(text(Object.assign({ text: title, start: 0, dur: Math.max(0.5, tEnd), size: FIT(title, U(TI.size), 0.9, U(Math.round((TI.size * 4) / 7))), y: TI.y / FH, strokeW: 0.06, animIn: "fade", animInLen: 0.2 }, st,
        TI.chip ? { color: "#111111", strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.25 } : {},
        TI.bar ? { strokeW: 0, boxOn: true, boxColor: TI.bar, boxOpacity: 1, boxRadius: 0.1 } : {}, TI.color ? { color: TI.color } : {})));
      if (F.ask && end < len - 0.3) texts.push(text(Object.assign({ text: "Who won?", start: end, dur: len - end, size: U(F.ask), y: (F.askY || TI.y) / FH, color: YEL, strokeW: 0.05, animInLen: 0.3 }, st,
        TI.chip ? { color: "#111111", strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.25 } : {})));

      // the two empty lists: a name and 1 to 5, from the first frame. LS: each list's top left corner, in pixels
      const LS = F.lists, RHs = F.rh, NZ = U(F.num), names = Array.isArray(A.players) ? A.players : [];
      // a list with right: true is mirrored (numbers at the right edge, names ending before them)
      const X = (L, x) => (L.right ? FW - x : x) / FW;
      const HDR = F.hdr || 50;
      for (let p = 0; p < 2 && LS; p++) {
        const L = LS[p], top = L.y + (F.names ? HDR : 0);
        if (F.names) {
          // 2026-12-17 (fuzz: "Player 8"): a name shows only when it is said in the talk; else the plain Player 1 / Player 2
          const said = names[p] && cut(String(names[p]), 14), nm = said && findSaid(words, said, 0) >= 0 ? said : "Player " + (p + 1);
          texts.push(text(Object.assign({ text: nm, start: 0, dur: len, size: U(F.num + 2), color: cols[p], x: X(L, L.x + W(nm, U(F.num + 2)) * FW / 2), y: (L.y + (F.hdrY || 20)) / FH, animIn: "fade", animInLen: 0.2 }, st)));
        }
        texts.push(text(Object.assign({ text: "1.\n2.\n3.\n4.\n5.", start: 0, dur: len, size: NZ, color: ncol(p), lineH: RHs / F.num, x: X(L, L.x + 8 + (15 * F.num) / 44), y: (top + 2 * RHs + RHs / 2 - 4) / FH, animIn: "fade", animInLen: 0.2 }, st)));
      }

      // each pick: pops once (big in its person's half, or small in the middle), holds, then shrinks into its row and stays
      const fin = NZ;
      picks.forEach((k) => {
        if (!LS) {
          if (F.noPicks) return;
          // no lists: the pick shows for a moment where it is said, then goes
          const z = FIT(k.name, U(F.popSize), 0.8, U(40));
          texts.push(text(Object.assign({ text: k.name, start: k.at, dur: Math.min(1.6, len - k.at), size: z, x: F.popAt.x / FW, y: F.popAt.y / FH, strokeW: 0.08, animIn: "fade", animInLen: 0.2 }, st)));
          return;
        }
        const L = LS[k.by], top = L.y + (F.names ? HDR : 0), lead = (56 * F.num) / 44;
        // a long pick is shrunk to end by rowMaxX (each line on its own, never under 60% of the list's type)
        const small = F.rowMaxX ? FIT(k.name, fin, (F.rowMaxX - L.x - lead) / FW, fin * 0.6) : fin, w = W(k.name, small);
        const rx = X(L, L.x + lead + (w * FW) / 2), ry = (top + k.slot * RHs + RHs / 2 - 4) / FH;
        if (F.pop === "none") { texts.push(text(Object.assign({ text: k.name, start: k.at, dur: Math.max(0.5, len - k.at), size: small, x: rx, y: ry, animIn: "fade", animInLen: 0.25 }, st))); return; }
        const big = F.pop === "small" ? FIT(k.name, U(F.popSize), 0.6, U(40)) : FIT(k.name, U(120), 0.8, U(70));
        const px0 = F.pop === "small" ? F.popAt.x / FW : 0.5, py = F.pop === "small" ? F.popAt.y / FH : (k.by * HALF + HALF * (F.popY || 0.42)) / FH;
        const hold = F.pop === "small" ? 1.3 : POP_HOLD;
        texts.push(text(Object.assign({ text: k.name, start: k.at, dur: Math.max(0.5, len - k.at), size: big, x: px0, y: py, strokeW: 0.07, animInLen: 0.25,
          kf: { x: [[0, px0, "linear"], [hold, px0, "smooth"], [hold + POP_MOVE, rx, "linear"]],
                y: [[0, py, "linear"], [hold, py, "smooth"], [hold + POP_MOVE, ry, "linear"]],
                size: [[0, big, "linear"], [hold, big, "smooth"], [hold + POP_MOVE, small, "linear"]] } }, st)));
      });

      const sfx = [];
      if (F.sounds !== false) {
        picks.forEach((k) => { const n = k.by === 0 ? "pop" : "ding"; if (ed.hasSound(n)) sfx.push({ name: n, start: k.at, gain: 0.7, why: k.name + " is picked" }); });
        if (F.ask && end < len - 0.3 && ed.hasSound("pop")) sfx.push({ name: "pop", start: end, gain: 0.5, why: "the question" });
      }
      const capStyle = (o && o.capStyle) || (F.cap === "ai" ? (T.CAPS[A.captionStyle] ? A.captionStyle : null) : F.cap);

      return {
        clip: { ty: 0 },     // the footage stays full frame, never dimmed
        texts: texts,
        sfx: sfx,
        // the pick pops already show each pick, so captions are off unless the creator chose a style (they would double the word)
        captions: capStyle ? { style: capStyle, y: F.capY } : null,
        summary: picks.length + " picks (" + slots[0] + " and " + slots[1] + ")"
      };
    }
  });

  // where a phrase is said (same approach as the ranking board)
  function findSaid(words, phrase, from) {
    return T._findSaid(words, phrase, from);
  }
})();
