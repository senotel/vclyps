/* ═══════════════════════════════════════════════════════════
   next/at/r20.js: Build your perfect (auto template rank-build-perfect)
   Made from the ranking format R20 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r20.py, nine real "keep one thing each round" videos).

   One talking video that fills the frame. A short title sits at the top ("BUILD YOUR PERFECT DINNER", with a small second line
   for the first seconds). Four to six empty slots (a faint square and a one-word label) stand in two columns beside the face.
   Each round every empty slot shows one option (a picture and its name); the creator says what to keep ("I'll keep the burger");
   that one pops and stays, the other slots show new options. After the last keep the title turns into "MY PERFECT DINNER".
   Everything is the editor's own texts (plus a soft shade and the faint squares), so all of it can be changed by hand.
   0.136.0 (owner rule: nothing on screen the creator didn't say): every word on screen is copied from the transcript and
   checked against it here. The passed-over options are only the ones the creator names ("burger or pizza? I'll keep the
   burger"); a slot whose other options were never said just waits as an empty slot until its keep pops in. Slot labels
   and the small second line show only when said; there are no made-up defaults. A picture (emoji) only stands for a
   said name.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm, clamp = T.clamp, findSaid = T._findSaid;

  // sizes are given as pixels on a 1080 x 1920 frame, then turned into the editor's text sizes
  const FW = 1080, FH = 1920, REF = 420;
  const px = (p) => (p / FH) * REF;
  const FONT = "Anton", STACK = '"Anton", "Noto Sans", system-ui, sans-serif';
  const WHITE = "#ffffff";
  const EM = 0.5;                                  // how wide Anton runs, in em per character (a little generous)

  // layout (px at 1080 x 1920): two columns beside the face, the title at the top
  const BOX = 230;                                 // a slot's picture size
  const COLX = [150, FW - 150];
  const ROWS = { 1: [760], 2: [560, 1000], 3: [470, 830, 1190] };
  const TITLE_Y = 120, SUB_Y = 195, SUB_END = 3.2;
  const EMOJI_PX = 170, NAME_PX = 40, LABEL_PX = 40;
  const NAME_DY = BOX / 2 + 22;                    // the name sits under its picture
  const SHUFFLE0 = 0.6, SHUFFLE = 0.7;             // seconds from a round's start until its options settle
  const FLICK = 0.2;                               // the one quick look at another option before it settles
  const STAGGER = 0.08;

  let ruler = null;
  function textW(text, size) {
    if (!ruler) ruler = document.createElement("canvas").getContext("2d");
    ruler.font = "400 " + size + "px " + STACK;
    return ruler.measureText(text).width + size * 0.06;
  }
  // the largest size (not above `size`, not under 28) at which the text ends inside `maxW`
  function fit(text, size, maxW) {
    let z = size;
    while (z > 28 && textW(text, z) > maxW) z -= 2;
    return z;
  }
  async function fontReady() {
    try { await Promise.race([document.fonts.load('400 56px "Anton"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  }

  const base = (o) => Object.assign({ font: FONT, weight: 400, shadow: false, strokeColor: "#000000", strokeW: 0.1, color: WHITE }, o);
  const clean = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().toUpperCase().slice(0, n);
  // an option's name: whole words only, never cut in the middle of one ("MOZZARELLA", not "MOZZARELL"); up to n letters,
  // or the first word alone when even that is longer (the name's size is fitted to its slot afterwards)
  const cleanName = (s, n) => {
    const ws = clean(s, 80).split(" ").filter(Boolean);
    let out = "";
    for (const w of ws) { const nx = out ? out + " " + w : w; if (nx.length > n) break; out = nx; }
    return out || (ws[0] || "").slice(0, n + 4);
  };
  // G8 2026-12-21: an emoji only, never words with it ("Zorblax 💯" is not a picture)
  const emojiOf = (s) => {
    s = String(s || "").trim();
    if (!s || s.length > 12 || !/\p{Extended_Pictographic}/u.test(s) || /[\p{L}\p{N}]/u.test(s)) return "";
    // ONE picture per option (two side by side ran off the edge)
    if (typeof Intl !== "undefined" && Intl.Segmenter) { const g = [...new Intl.Segmenter().segment(s)].map((x) => x.segment).find((x) => /\p{Extended_Pictographic}/u.test(x)); return g || ""; }
    return s;
  };

  // a soft shade at the top so the title reads on any footage
  function shade() {
    const h = Math.round(FH * 0.3), cv = document.createElement("canvas"); cv.width = FW; cv.height = h;
    const g = cv.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 10; i++) grad.addColorStop(i / 10, "rgba(0,0,0," + (0.38 * Math.pow(1 - i / 10, 1.3)).toFixed(3) + ")");
    g.fillStyle = grad; g.fillRect(0, 0, FW, h);
    return cv;
  }
  // an empty slot: a faint rounded square with a thin white outline
  function ghost() {
    const cv = document.createElement("canvas"); cv.width = cv.height = BOX;
    const g = cv.getContext("2d"), r = 40, a = 14, s = BOX - 2 * a;
    g.beginPath(); g.moveTo(a + r, a); g.arcTo(a + s, a, a + s, a + s, r); g.arcTo(a + s, a + s, a, a + s, r); g.arcTo(a, a + s, a, a, r); g.arcTo(a, a, a + s, a, r); g.closePath();
    g.fillStyle = "rgba(20,20,28,0.28)"; g.fill();                       // a dark tint, so the empty slot also shows on a light wall
    g.lineWidth = 5; g.strokeStyle = "rgba(255,255,255,0.85)"; g.stroke();
    return cv;
  }

  // the slot positions: the first half down the left column, the rest down the right
  function positions(n, L) {
    const left = Math.ceil(n / 2), right = n - left, X = (L && L.x) || COLX, R = (L && L.rows) || ROWS;
    const out = [];
    for (let i = 0; i < left; i++) out.push([X[0], R[left][i]]);
    for (let i = 0; i < right; i++) out.push([X[1], R[right][i]]);
    return out;
  }

  /* Formats: the same answer drawn the way one real "keep one thing each round" video draws it (ethlenos-dev,
     NO UPLOAD/autotemplate, examples/rank2/R20-build-your-perfect/FORMATS.md). formats[0] is the look above, unchanged.
     What build() reads:
       title    "top" ("BUILD YOUR PERFECT ..." then "MY PERFECT ...") | "short" ("MY DINNER", all the way) | "none"
       sub      "line" (small plain words) | "pill" (a small box) | "none";  subX, subY (centre, px), subPx, subBg, subFg, subMax (s; 0 = to the end), subCase "upper"|"sentence"
       shade    the soft top shade
       layout   "columns" (two columns beside the face) | "high" (the same, higher and a little smaller) | "ring" (small, close
                round the face) | "corners" (small, in the upper corners) | "row" (each round's options in a row above the head;
                the kept one collects low at the side) | "list" (a numbered list down the left; each keep lands on its number)
       names    the name under each picture;  labels  the slot's one-word label on an empty slot;  ghosts  the faint empty squares
       shuffle  every empty slot shows options each round (off: only the kept thing pops in, when it is kept)
       cap, capY  captions (the person's own pick wins; none set: no captions, as the design has none) */
  const FORMATS = [
    { id: "columns", name: "Two columns", ref: "https://www.tiktok.com/@giannachristineclips/video/7494109914357484846",
      title: "top", sub: "line", shade: true, layout: "columns", names: true, labels: true, ghosts: true, shuffle: true, cap: null },
    { id: "no-title", name: "No title", ref: "https://www.tiktok.com/@martina.chicki/video/7365620052739034411",
      title: "none", layout: "high", labels: true, ghosts: true, shuffle: true },
    { id: "my-title", name: "Short title", ref: "https://www.tiktok.com/@giannachristineclips/video/7494109914357484846",
      title: "short", layout: "corners", names: true, labels: true, shuffle: true },
    { id: "top-row", name: "Row above", ref: "https://www.tiktok.com/@imgabriellahall/video/7407163492110798110",
      title: "none", layout: "row" },
    { id: "ring-pill", name: "Small pill", ref: "https://www.tiktok.com/@julietsiegel/video/7532244764373159198",
      title: "none", sub: "pill", subY: 150, subPx: 36, subBg: "#ffffff", subFg: "#16161a", subMax: 3, subCase: "sentence",
      layout: "ring", labels: true, ghosts: true, shuffle: true },
    { id: "orange-pill", name: "Orange note", ref: "https://www.tiktok.com/@julietsiegel/video/7626495258087476510",
      title: "none", sub: "pill", subY: 1060, subPx: 40, subBg: "#ff8a3d", subFg: "#ffffff", subMax: 3.5, subCase: "sentence",
      layout: "high", ghosts: true, shuffle: true },
    { id: "rule-line", name: "Rule line", ref: "https://www.tiktok.com/@julietsiegel/video/7359381284344401194",
      title: "none", sub: "line", subY: 1370, subPx: 40, subCase: "sentence", layout: "columns", labels: true, ghosts: true, shuffle: true },   // 72% down, on the chest like the ref
    { id: "pink-note", name: "Pink note", ref: "https://www.tiktok.com/@julietsiegel/video/7541122373907516703",
      title: "none", sub: "pill", subY: 330, subPx: 38, subBg: "#ffd9e9", subFg: "#d6246e", subMax: 8, subCase: "sentence",
      layout: "corners", labels: true, shuffle: true },
    { id: "number-list", name: "Numbered list", ref: "https://www.tiktok.com/@cinecinzia/video/7121758428002798854",
      title: "none", layout: "list" },
    { id: "keeps-only", name: "Keeps only", ref: "made", title: "none", layout: "columns", names: true, cap: "minimal", capY: 0.74 },
    { id: "title-captions", name: "Title and captions", ref: "made", title: "top", layout: "corners", names: true, cap: "classic", capY: 0.7 }
  ];
  // a format leaves out what it doesn't name
  const QUIET = { title: "none", sub: "none", subX: FW / 2, subY: SUB_Y, subPx: 40, subBg: "#ffffff", subFg: "#16161a", subMax: SUB_END, subCase: "upper",
    shade: false, layout: "columns", names: false, labels: false, ghosts: false, shuffle: false, cap: null, capY: 0.72 };
  // where the slots stand per layout (px at 1080 x 1920; rows by how many slots a column holds) and how big they are
  const LAYOUT = {
    columns: { x: COLX, rows: ROWS, s: 1 },
    high: { x: COLX, rows: { 1: [520], 2: [380, 760], 3: [340, 640, 940] }, s: 0.86 },
    ring: { x: [235, FW - 235], rows: { 1: [560], 2: [420, 700], 3: [370, 590, 810] }, s: 0.62 },
    corners: { x: [175, FW - 175], rows: { 1: [520], 2: [430, 760], 3: [400, 650, 900] }, s: 0.7 },
    row: { x: [150, FW - 150], rows: { 1: [1360], 2: [1180, 1420], 3: [1000, 1210, 1420] }, s: 0.7 },
    list: { x: COLX, rows: ROWS, s: 1 }
  };
  const PILLS = ["#e5322d", "#f08a24", "#2fa84f", "#3b7bea", "#8e44ad", "#e84393"];

  T.add({
    id: "rank-build-perfect", name: "Build your perfect", lane: "rank", formats: FORMATS,
    about: "Build your perfect dinner, outfit or night: empty slots stand beside your face, you say what to keep, and each keep pops into place until the whole build is on screen.",
    steps: ["You talk to the camera and say what you keep each round: “I'll keep the burger”", "Ethlenos listens for each keep, and for the other options you name and pass over", "Each keep pops in as you say it. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "About 25 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 120, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say what you are building (“Build my perfect dinner, I can only keep one thing each round”), then for 4 to 6 rounds say what you keep, naming it last: “I'll keep the burger”. Name the options you pass over too and they show and shuffle: “Burger or pizza? I'll keep the burger”", tip: true },
      { id: "up", say: "Filmed upright, with your face in the middle of the frame", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 4,
    preview: "next/at/r20.mp4?v=0.136.0",
    poster: "next/at/r20.jpg?v=0.136.0",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Build your perfect\". The creator talks to the camera and builds something one slot at a time (a dinner: main, side, drink; an outfit; a movie night). Four to six empty slots stand beside the face. Each round the creator says which ONE thing to keep (\"I'll keep the burger\"), sometimes after naming the options they pass over; that slot locks in with a pop. The title turns into \"MY PERFECT <topic>\" at the end.\n" +
        "RULES: copy only what is said; never invent a word, a name, a label or an option. One round per keep the creator says, in the order said, each slot kept exactly once; 4 to 6 slots. \"say\" is the transcript word(s) of the keep, ending on the kept thing's name (\"keep the burger\"), copied as written (even misheard). \"item\" is the kept thing's name copied from those words, as written (max 3 words). A slot's options are the kept item plus ONLY the other things the creator names out loud for that round and passes over (\"burger or pizza? I'll keep the burger\": PIZZA), copied as said, each with its own \"say\" (the transcript word(s) where it is named); most videos name none, then options holds just the kept item. Never add an option the creator didn't name. Each option may have ONE emoji that stands for that very thing (a tomato for ketchup is fine), or an empty string if none does; never one for a thing that was not said. A slot's \"label\" is the category word only when the creator says it for that round (\"for the main\", \"drinks round\"), copied as said, else empty. \"sub\" is the creator's own words for the rule of the game, copied exactly (\"I can only keep one thing each round\", max 40 letters), else empty. \"topic\" is what is being built as said (\"build my perfect dinner\": DINNER), else empty. Never invent a keep the creator didn't say.\n" +
        "JSON to return:\n{\n \"topic\": \"what is being built, as said, max 14 letters, or empty\",\n \"sub\": \"the creator's own rule words, copied exactly, or empty\",\n" +
        " \"slots\": [{\"label\": \"the said category word, or empty\", \"options\": [{\"name\": \"BURGER\", \"emoji\": \"🍔\", \"say\": \"the transcript word(s) where it is named\"}]}],\n" +
        " \"rounds\": [{\"slot\": 0, \"item\": \"the kept thing's name, copied from say\", \"say\": \"the transcript word(s) of the keep, ending on the item's name\"}]   // slot is the index in slots; rounds in the order said\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    async build(A, words, ed, o) {
      const F = Object.assign({}, QUIET, (o && o.format) || FORMATS[0]);
      const sorry = "Fewer than 4 keeps could be matched to your words. Say what you keep in each round, ending on its name (“I'll keep the burger”), for 4 to 6 rounds, then try again.";
      if (!A || !Array.isArray(A.slots) || !Array.isArray(A.rounds)) throw new Error(sorry);
      const len = ed.length;

      // 1) the slots, with their options. 0.136.0: only words the creator said reach the screen: a label or an option
      //    that can't be found in the transcript is dropped (the kept one is added below, from the words of the keep)
      const saidAt = (x) => !!x && findSaid(words, x, 0) >= 0;
      const slots = A.slots.slice(0, 8).map((s) => {
        const label = cleanName(s && s.label, 10);
        const all = (Array.isArray(s && s.options) ? s.options : []).slice(0, 4).map((o) => ({ name: cleanName(o && o.name, 12), emoji: emojiOf(o && o.emoji) })).filter((o) => o.name);
        return { label: saidAt(label) ? label : "", all: all, options: all.filter((o) => saidAt(o.name)) };
      });
      const ART = /^(the|a|an|my|some|this|that|those|these)$/;

      // 2) the rounds, in the order said: a keep that can't be found in the words is left out rather than shown at the wrong time
      let from = 0;
      const rounds = [], used = {};
      A.rounds.slice(0, 8).forEach((r) => {
        const si = Math.round(+(r && r.slot));
        const slot = slots[si];
        if (!slot || used[si]) return;
        const aiItem = cleanName(r.item, 12);
        let item = aiItem;
        let i = String(r.say || "").trim() ? findSaid(words, r.say, from) : -1, end = i + String(r.say || "").split(/\s+/).filter(Boolean).length - 1;
        // the words didn't match (misheard): fall back to the item's name, but only where it follows a "keep" word, never a plain mention
        if (i < 0) {
          const cue = /^(keep|keeping|kept|take|taking|choose|choosing|pick|picking)$/;
          for (let j = findSaid(words, item, from); j >= 0; j = findSaid(words, item, j + 1)) {
            let ok = false;
            for (let q = Math.max(from, j - 4); q < j; q++) if (cue.test(norm(words[q].w))) ok = true;
            if (ok) { i = j; break; }
          }
          end = i;
        }
        if (i < 0 || !item) return;
        end = Math.min(words.length - 1, Math.max(i, end));
        if (words[end].s > len - 0.3) return;              // said after the footage ends (footage cut short): not shown at a wrong time
        // the kept thing's name as said: the AI's name when it is in the words of the keep, else the words after the keep
        // word and its "the" ("keep the white T" shows "WHITE T", never a name the creator didn't say)
        const at = findSaid(words, item, i);
        if (at < 0 || at > end) {
          const cue = /^(keep|keeping|kept|take|taking|choose|choosing|pick|picking|go|going|want)$/;
          let q = i; for (let j = i; j <= end; j++) if (cue.test(norm(words[j].w)) || ART.test(norm(words[j].w))) q = j + 1;
          item = cleanName(words.slice(q, end + 1).slice(-3).map((w) => String(w.w).replace(/[^\p{L}\p{N}'&+-]+/gu, " ")).join(" "), 12);
          if (!item) return;
        }
        used[si] = true; from = end + 1;
        let opt = slot.options.find((o) => norm(o.name) === norm(item));
        if (!opt) {
          const ai = slot.all.find((o) => norm(o.name) === norm(aiItem));    // its picture stands for the same said thing
          opt = { name: item, emoji: ai ? ai.emoji : "" }; slot.options.unshift(opt);
        }
        rounds.push({ slot: si, opt: opt, t: clamp(words[end].s, 0.5, len - 0.3) });
      });
      if (rounds.length < 4) throw new Error(sorry);
      if (rounds.length > 6) rounds.length = 6;
      // the slots that were kept, in the order they were kept (kept slots keep their place down the columns by that order)
      const order = rounds.map((r) => r.slot);
      const S = order.map((si) => slots[si]);
      // a slot whose other options were never said has nothing to shuffle: it waits as an empty slot until its keep pops in
      const bare = S.map((s, si) => !s.options.some((o) => o !== rounds[si].opt));
      const n = S.length;
      // the slots keep their own order down the columns (not the order they were kept in)
      const rank = order.map((si) => order.filter((x) => x < si).length), L = LAYOUT[F.layout] || LAYOUT.columns, spots = positions(n, L), pos = rank.map((r) => spots[r]);
      await fontReady();

      // 3) when each round starts and settles: a round starts 0.4 s after the last keep; its options settle just before the creator keeps
      const s0 = Math.min(1.0, Math.max(0.3, rounds[0].t - 1.2));
      rounds.forEach((r, k) => {
        r.a = k === 0 ? s0 : rounds[k - 1].t + 0.4;
        r.settle = Math.min(r.a + (k === 0 ? SHUFFLE0 : SHUFFLE), r.t - 0.35);
        r.settle = Math.max(r.settle, r.a + 0.3);
        if (r.settle > r.t - 0.1) r.settle = Math.max(r.a + 0.1, r.t - 0.1);
      });
      const tf = rounds[n - 1].t;

      // 4) what each slot shows in each round: the others cycle; the kept slot shows its pick in the round it is kept
      const shown = (k, si) => {
        const s = S[si], pick = rounds[si].opt;
        if (k === si) return pick;
        const others = s.options.filter((o) => o !== pick);
        return others[(k + si) % others.length];
      };
      const flick = (k, si) => {
        const s = S[si], pick = rounds[si].opt, now = shown(k, si);
        const others = s.options.filter((o) => o !== now && o !== pick);
        return others.length ? others[(k + 2 * si + 1) % others.length] : null;
      };

      const texts = [], overlays = [], sfx = [];
      const add = (name, start, gain, why) => { if (ed.hasSound(name)) sfx.push({ name: name, start: Math.max(0, start), gain: gain, why: why }); };
      if (F.shade) overlays.push({ canvas: shade(), start: 0, dur: len, x: 0.5, y: 0.15, scale: 1, name: "top shade" });

      // the title: its sub line for the first seconds; at the end it turns into "MY PERFECT ..." (or a short "MY DINNER" all the way)
      const topic = saidAt(clean(A.topic, 14)) ? clean(A.topic, 14) : "";   // only a said topic; none said: no title
      const title = "BUILD YOUR PERFECT" + (topic ? " " + topic : ""), done = "MY PERFECT" + (topic ? " " + topic : "");
      const titleEnd = Math.min(len, tf + 0.35);
      if (F.title === "top" && topic) {
        const tz = fit(title, 76, FW - 120), dz = fit(done, 76, FW - 120);
        texts.push(base({ text: title, start: 0, dur: titleEnd, size: px(tz), x: 0.5, y: TITLE_Y / FH, strokeW: 0.08, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.3 }));
        if (len - titleEnd > 0.4) texts.push(base({ text: done, start: titleEnd, dur: len - titleEnd, size: px(dz), x: 0.5, y: TITLE_Y / FH, strokeW: 0.08, animIn: "fade", animInLen: 0.3 }));
      } else if (F.title === "short" && topic) {
        const t = "MY " + topic;
        texts.push(base({ text: t, start: 0, dur: len, size: px(fit(t, 84, FW - 160)), x: 0.5, y: TITLE_Y / FH, strokeW: 0.1, animIn: "fade", animInLen: 0.2 }));
      }
      // the small second line: the creator's own rule words, only when said (no default)
      const sub0 = clean(A.sub, 80).length <= 40 && saidAt(A.sub) ? clean(A.sub, 40) : "";
      const sub = F.subCase === "sentence" ? sub0.charAt(0) + sub0.slice(1).toLowerCase() : sub0;
      const subEnd = F.subMax ? Math.min(F.subMax, tf) : len;
      if (!sub0) {
        // nothing said for it: no second line
      } else if (F.sub === "line" && (F.subMax ? F.subMax < tf : true)) {
        const plainSub = F.subCase === "sentence";
        texts.push(base(Object.assign({ text: sub, start: 0, dur: subEnd, size: px(plainSub ? F.subPx : fit(sub, F.subPx, FW - 160)), color: plainSub ? WHITE : "#ebebeb",
          x: F.subX / FW, y: F.subY / FH, strokeW: plainSub ? 0.08 : 0.1, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.3 },
          plainSub ? { font: "Inter", weight: 700 } : {})));
      } else if (F.sub === "pill" && subEnd > 0.8) {
        texts.push(base({ text: sub, start: 0, dur: subEnd, size: px(F.subPx), font: "Inter", weight: 700, color: F.subFg, strokeW: 0,
          boxOn: true, boxColor: F.subBg, boxOpacity: 0.95, boxRadius: 0.35, x: F.subX / FW, y: F.subY / FH, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.3 }));
      }

      // one option of a slot at a spot [x, y], at size s: its picture and, under it, its name (no picture: a flat white card with the name)
      const draw = (o, at, s, from, dur, extra) => {
        if (dur < 0.08) return;
        const cx = at[0] / FW, cy = at[1], box = BOX * s;
        const anim = extra && extra.anim ? { animIn: extra.anim, animInLen: extra.animLen || 0.25 } : { animIn: null };
        const kf = extra && extra.kf;
        if (o.emoji) {
          texts.push(base(Object.assign({ text: o.emoji, start: from, dur: dur, size: px(EMOJI_PX * s), x: cx, y: (cy - 12 * s) / FH, strokeW: 0 }, anim, kf ? { kf: kf } : {})));
          if (F.names) {
            const np = NAME_PX * Math.max(s, 0.8), nz = Math.min(np, fit(o.name, np, box + 40));
            texts.push(base(Object.assign({ text: o.name, start: from, dur: dur, size: px(nz), x: cx, y: (cy + (box / 2 + 22 * s)) / FH, strokeW: 0.1 }, anim, kf ? { kf: kf } : {})));
          }
        } else {
          const nz = Math.min(56 * s, fit(o.name, 56 * s, box - 30 * s));
          texts.push(base(Object.assign({ text: o.name, start: from, dur: dur, size: px(nz), color: "#18181e", x: cx, y: cy / FH, strokeW: 0,
            boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.3 }, anim, kf ? { kf: kf } : {})));
        }
      };
      const item = (o, si, from, dur, extra) => draw(o, pos[si], L.s, from, dur, extra);
      // the pop on the word that keeps it (seconds from the item's own start)
      const popKf = (rel) => ({ scale: [[0, 1, "linear"], [rel, 1, "linear"], [rel + 0.14, 1.22, "out"], [rel + 0.34, 1, "smooth"]] });

      // when slot si shows its flick and settles in round k (the slots settle a little one after the other)
      const when = (k, si) => {
        const r = rounds[k], d = STAGGER * (si - k);
        const st = Math.min(r.settle + d, r.t - 0.1);
        return { flick: Math.max(r.a + d, st - FLICK), st: st };
      };

      // the empty slots: a faint square and its label, until the first options come (or, with no shuffle, until it is kept)
      if (F.layout !== "row" && F.layout !== "list" && (F.ghosts || F.labels)) {
        const g = F.ghosts ? ghost() : null, box = BOX * L.s;
        S.forEach((s, si) => {
          const dur = Math.max(0.3, F.shuffle && !bare[si] ? when(0, si).flick : rounds[si].t);
          const [x, y] = pos[si];
          if (g) overlays.push({ canvas: g, start: 0, dur: dur, x: x / FW, y: y / FH, scale: box / FW, name: s.label + " slot" });
          if (F.labels && s.label) texts.push(base({ text: s.label, start: 0, dur: dur, size: px(LABEL_PX * Math.max(L.s, 0.75)), x: x / FW, y: (y + box / 2 + 22 * L.s) / FH, strokeW: 0.1 }));
        });
      }

      if (F.layout === "row") {
        // each round: that slot's options in a row above the head; the kept one then stays low at the side
        const rowY = 290, rs = 0.72, xs = [FW / 2 - 300, FW / 2, FW / 2 + 300];
        rounds.forEach((r, k) => {
          const pick = r.opt, others = S[k].options.filter((x) => x !== pick).slice(0, 2);
          const opts = others.slice(0, 1).concat([pick], others.slice(1));
          const from = r.a, end = r.t;
          if (others.length) {                               // no other option said: no row, the keep just pops in at the side
            opts.forEach((x, i) => draw(x, [xs[i] + (opts.length === 2 ? 150 : 0), rowY], rs, from + i * STAGGER, end - from - i * STAGGER, { anim: "fade", animLen: 0.2 }));
            add("pop", from, 0.3, "round " + (k + 1) + ": the options show");
          }
          draw(pick, pos[k], L.s, r.t, len - r.t, { anim: "pop", animLen: 0.25 });
          add("ding", r.t, 0.5, "keeps " + r.opt.name);
        });
      } else if (F.layout === "list") {
        // a numbered list down the left; each keep lands as a small coloured pill on its number
        const top = 700, step = 96, npx = 46;
        rounds.forEach((r, k) => {
          const y = (top + k * step) / FH;
          texts.push(base({ text: String(k + 1) + ".", start: 0, dur: len, size: px(npx), font: "Inter", weight: 700, color: "#16161a", strokeW: 0,
            boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.2, x: 80 / FW, y: y, animIn: "fade", animInLen: 0.2 }));
          const name = r.opt.name.charAt(0) + r.opt.name.slice(1).toLowerCase();
          texts.push(base({ text: name, start: r.t, dur: len - r.t, size: px(40), font: "Inter", weight: 700, color: WHITE, strokeW: 0,
            boxOn: true, boxColor: PILLS[k % PILLS.length], boxOpacity: 0.95, boxRadius: 0.3, x: (150 + textW(name, 40) * 0.62) / FW, y: y, animIn: "pop", animInLen: 0.25 }));
          add("ding", r.t, 0.5, "keeps " + r.opt.name);
        });
      } else if (F.shuffle) {
        // the rounds
        rounds.forEach((r, k) => {
          let shows = false;
          S.forEach((s, si) => {
            if (si < k) return;                               // already kept
            if (bare[si]) {                                   // nothing said to pass over: the keep pops in on its word
              if (si === k) item(r.opt, si, r.t, len - r.t, { anim: "pop", animLen: 0.25 });
              return;
            }
            shows = true;
            const w = when(k, si), fl = flick(k, si);
            if (fl && w.st - w.flick > 0.1) item(fl, si, w.flick, w.st - w.flick, { anim: "fade", animLen: 0.06 });
            if (si === k) {
              // the kept one stays to the end and pops on the word that keeps it
              item(shown(k, si), si, w.st, len - w.st, { anim: "pop", animLen: 0.25, kf: popKf(Math.max(0.05, r.t - w.st)) });
            } else {
              // the others show until the next round's options come
              item(shown(k, si), si, w.st, when(k + 1, si).flick - w.st, { anim: "pop", animLen: 0.25 });
            }
          });
          if (shows) add("pop", r.settle, 0.3, "round " + (k + 1) + ": the options settle");
          add("ding", r.t, 0.5, "keeps " + r.opt.name);
        });
      } else {
        // no shuffle: only the kept thing pops into its place, on the word that keeps it
        rounds.forEach((r, k) => {
          item(r.opt, k, r.t, len - r.t, { anim: "pop", animLen: 0.25 });
          add("ding", r.t, 0.5, "keeps " + r.opt.name);
        });
      }
      add("tada", tf + 0.1, 0.5, "the build is done");

      const capStyle = (o && o.capStyle) || F.cap;
      return {
        clip: {},
        texts: texts,
        overlays: overlays,
        sfx: sfx,
        captions: capStyle ? { style: capStyle, y: F.capY } : null,   // formats[0] has none: the words on screen are the options
        summary: n + " kept: " + rounds.map((r, k) => (S[k].label ? S[k].label.toLowerCase() + " " : "") + r.opt.name.toLowerCase()).join(", ") +
          (bare.every(Boolean) ? " (no other options were said, so nothing shuffles)" : "")
      };
    }
  });
})();
