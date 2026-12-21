/* ═══════════════════════════════════════════════════════════
   next/autotemplates.js: the Auto templates (0.109.0)
   window.EthAutoTemplates

   An auto template is a format made from a real reference video (the factory
   chats, NO UPLOAD/autotemplate in ethlenos-dev). What it looks like and how it
   moves is fixed, in code; what changes from video to video is filled in by ONE
   cheap AI call that reads the creator's timed words. Then code builds the edit
   out of the editor's own pieces (a clip, texts, an overlay, sounds, captions),
   so everything it made can be changed by hand afterwards.

   A template:
     id, name, lane, about       what it is, in a line
     needs                       what the footage must be, checked when it is added
     look                        the drawn preview on its card (class name, see flow.css .at-mock-*)
     tokens                      what one run costs
     prompt(words, opt)          the request (it must name Ethlenos: the AI proxy checks)
     build(answer, words, ed)    the edit, as {clip, texts, broll, sfx, captions, summary}
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  // the lanes of the ten factory chats, in the order the picker shows them
  const LANES = [
    { id: "rank", name: "Rankings" }, { id: "talk", name: "Talking lists" }, { id: "react", name: "Reactions" },
    { id: "beat", name: "Montages" }, { id: "change", name: "Before and after" }, { id: "story", name: "Stories" },
    { id: "life", name: "Day in the life" }, { id: "review", name: "Reviews" }, { id: "quiz", name: "Quizzes" }, { id: "meme", name: "Comedy" },
    // 0.126.0 business templates
    { id: "work", name: "Show the work" }, { id: "reply", name: "Replies" }
  ];
  // 0.114.0: the words people search with, per kind (search finds a template by these too)
  const LANE_WORDS = {
    rank: "rank ranking rankings ranked tier tiers tierlist tier-list list top top5 top10 countdown best worst goat goated overrated underrated bracket versus vs rate rating budget build spend dollars money fix face house dream perfect auction draft bid",
    talk: "talk talking tips tip advice lesson facts story podcast speech explain explainer list hook mistakes mistake myth myths fact did you know expert",
    react: "react reaction reacting duet split stitch commentary greenscreen", beat: "montage beat edit music highlights compilation",
    change: "before after transformation glow up makeover reveal client customer fix repair job progress timelapse year years then now first restore restoration started journey growth day", story: "story storytime text pov", life: "day vlog routine morning grwm",
    review: "review product unboxing haul honest", quiz: "quiz guess trivia question", meme: "meme funny comedy skit joke",
    work: "pack packing order orders package shipping ship small business behind the scenes how to tutorial steps step diy asmr",
    reply: "reply replying comment comments question questions answer asked faq price prices cost costs breakdown why"
  };

  // the caption styles a template may pick from (caption-styles.js ids), with the words the AI reads
  const CAPS = { "punch": "bold white, the spoken word pops", "one-word": "one big word at a time", "karaoke": "words light up as said",
    "hustle-green": "bold, the spoken word green", "red-box": "white words, the spoken one in a red box", "yellow-box": "the spoken word in a yellow box",
    "black-bar": "a black bar behind the line", "minimal": "small and quiet", "neon-cyan": "cyan glow", "marker": "handwritten marker", "classic": "plain subtitle" };

  const norm = (s) => String(s || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’'`]/g, "").replace(/[^\p{L}\p{N}+]+/gu, " ").trim();   // 0.126.0: "that's" is one word (it never matched)
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Where a phrase is said: the first run of words, at or after word `from`, that spells it (punctuation and
     case ignored; "S plus plus" and "s++" both work through the words themselves). -1 if it is not there. */
  function findSaid(words, phrase, from) {
    const want = norm(phrase).split(" ").filter(Boolean);
    if (!want.length) return -1;
    for (let i = Math.max(0, from || 0); i < words.length; i++) {
      let ok = true;
      for (let k = 0; k < want.length; k++) { const w = words[i + k]; if (!w || norm(w.w) !== want[k]) { ok = false; break; } }
      if (ok) return i;
    }
    // one word may hold two ("bench-press"): look for the phrase inside the joined words
    const flat = want.join(" ");
    for (let i = Math.max(0, from || 0); i < words.length; i++) {
      let s = ""; for (let k = i; k < Math.min(words.length, i + 6); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s === flat || s.indexOf(flat) === 0) return i; }
    }
    return -1;
  }

  /* 0.153.0 keepSaid: the owner's rule is that no word goes on screen that the creator didn't say or type. A text the AI
     worded itself (a name, a title, a label, a price) is kept only when every word and number in it was said (or typed:
     pass the typed lines as `extra`); otherwise it is "" and the caller falls back to the said words or leaves it out.
     Forgiving where it must be: case, punctuation, plurals and endings (knead / kneading, cake / cakes), numbers as
     digits or words ("twelve" = 12, "$12" = 12), "&" for "and", and a few joining words the AI may add. */
  const NUMW = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
    thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
    fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
  const GLUE = new Set(["dollar", "a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "with", "vs", "versus", "my", "your", "our", "is", "at", "by"]);
  const stem = (t) => t.replace(/(?:'s|s'|ies|es|s|ing|ed|er|ly)$/, (m) => (m === "ies" ? "y" : "")).replace(/(.)\1$/, "$1").replace(/e$/, "");
  function saidBag(words, extra) {
    const bag = new Set(), add = (t) => { if (!t) return; bag.add(t); bag.add(stem(t)); if (NUMW[t] != null) bag.add(String(NUMW[t])); };
    const all = (words || []).map((w) => (w && (w.w != null ? w.w : w.text)) || "").concat(extra || []);
    let prev = "";
    all.forEach((x) => norm(String(x).replace(/\$\s*(\d[\d,]*(?:\.\d+)?)/g, " $1 dollar ").replace(/&/g, " and ").replace(/(\d),(\d{3})/g, "$1$2")).split(" ").forEach((t) => {
      add(t); if (prev) add(prev + t);   // "cup cake" heard, "cupcake" written
      // "twenty five" → 25
      if (NUMW[prev] >= 20 && NUMW[prev] < 100 && NUMW[t] != null && NUMW[t] < 10) bag.add(String(NUMW[prev] + NUMW[t]));
      prev = t;
    }));
    return bag;
  }
  /* 0.162.0: the AI writes a misheard word as it was meant ("Burger" where the transcript has "berger", "Brownies" for
     "browies"). A word of 5+ letters that starts like a said word and is one or two letters off it (one for short words)
     is that said word, spelled right. A made-up word is far from every said word and still fails. */
  function nearSaid(x, B) {
    if (x.length < 5 || /\d/.test(x)) return false;   // 0.173.0: not 4-letter words ("full" for a said "fall")
    const max = x.length >= 8 ? 2 : 1;
    for (const y of B) {
      if (y.length < 3 || y[0] !== x[0] || Math.abs(y.length - x.length) > max || /\d/.test(y)) continue;
      let prev = Array.from({ length: y.length + 1 }, (_, j) => j), ok = false;
      for (let i = 1; i <= x.length; i++) {
        const cur = [i]; let lo = i;
        for (let j = 1; j <= y.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); lo = Math.min(lo, cur[j]); }
        if (lo > max) break;
        prev = cur; if (i === x.length) ok = prev[y.length] <= max;
      }
      if (ok) return true;
    }
    return false;
  }
  function keepSaid(text, words, extra, bag) {
    const t = String(text == null ? "" : text).trim();
    if (!t) return "";
    const B = bag || saidBag(words, extra);
    const toks = norm(t.replace(/\$\s*(\d[\d,]*(?:\.\d+)?)/g, " $1 dollar ").replace(/&/g, " and ").replace(/(\d),(\d{3})/g, "$1$2")).split(" ").filter(Boolean);
    if (!toks.length) return t;   // only marks ("?", "!"): nothing to check
    return toks.every((x) => GLUE.has(x) || B.has(x) || B.has(stem(x)) || (/^\d+(\.\d+)?$/.test(x) && B.has(String(+x))) || nearSaid(x, B)) ? t : "";
  }

  // ── Ranking board, split screen (from rank-board-split.at.json) ──
  const LETTERS = ["S", "A", "B", "C", "D", "E", "F"];
  const TIER_COLORS = ["#ff7f7f", "#ffbf7f", "#ffdf7f", "#ffff7f", "#bfff7f", "#7fff7f", "#7fbfff", "#bf7fff"];
  const tierKey = (x) => norm(x).replace(/\btier\b/g, " ").replace(/\s+/g, " ").trim();
  // the creator's own tier names; letter boards get the letters they skipped (S++ … F), anything else stays as said
  function boardTiers(said) {
    const seen = new Set(), out = [];
    (said || []).forEach((t) => { const s = String(t || "").replace(/\s*\btier\b\s*/i, " ").trim(); const k = tierKey(s); if (s && k && !seen.has(k)) { seen.add(k); const c = s.charAt(0).toUpperCase() + s.slice(1); out.push(c.length > 14 ? c.slice(0, 14) : c); } });
    const letter = (s) => /^[SABCDEF][+-]*$/i.test(s.replace(/\s+/g, ""));
    if (out.length && out.every(letter)) {
      const up = out.map((s) => s.replace(/\s+/g, "").toUpperCase());
      const base = new Set(up.map((s) => s[0]));
      const all = up.slice();
      LETTERS.forEach((L) => { if (L !== "E" && !base.has(L)) all.push(L); });
      const rank = (s) => LETTERS.indexOf(s[0]) * 10 - (s.split("+").length - 1) + (s.split("-").length - 1) * 0.5;
      return all.sort((a, b) => rank(a) - rank(b));
    }
    return out.length ? out : ["Must Have", "Necessary", "Helpful", "Nice to Have", "Unnecessary"];
  }

  // the board, drawn once as a picture for the bottom half (1080 x 960, the bottom half of a 9:16 frame)
  /* 0.128.0 `look`, a format's board (optional; without it the board is exactly as before): H its height in pixels at
     1080 wide, foot an empty strip under the rows (pixels; footColor its colour), lw the label column, see (0-1) the rows' darkness when the footage shows through them, dark (each label
     in its tier colour on a dark cell instead of a coloured cell), cap the largest label size */
  function drawBoard(tiers, colors, look) {
    const COLS = colors && colors.length ? colors : TIER_COLORS, K = look || {};
    const W = 1080, H = Math.round(K.H || 960), n = tiers.length, rh = (H - (K.foot || 0)) / n, lw = K.lw || 280;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    g.fillStyle = "#1a1a1d"; if (K.see == null) g.fillRect(0, 0, W, H);
    if (K.foot && K.footColor) { g.fillStyle = K.footColor; g.fillRect(0, H - K.foot, W, K.foot); }
    const font = (z) => "800 " + z + 'px "Bricolage Grotesque", "Inter", system-ui, sans-serif';
    const fit = (lines, cap) => { let z = cap; g.font = font(z); while (z > 16 && lines.some((l) => g.measureText(l).width > lw - 30)) { z -= 2; g.font = font(z); } return z; };
    // each label as big as fits its cell: one line, or two when that lets a long name ("Super goated") stay big
    const plan = tiers.map((t) => {
      let lines = [t], size = fit(lines, Math.min(rh * 0.5, K.cap || 84));
      const sp = t.indexOf(" ");
      if (sp > 0 && size < Math.min(rh * 0.3, 60)) {
        const cut = t.lastIndexOf(" ", Math.ceil(t.length / 2) + 2);
        const two = [t.slice(0, cut > 0 ? cut : sp), ""];
        two[1] = t.slice(two[0].length + 1);
        const z2 = fit(two, Math.min(rh * 0.34, 72));
        if (z2 > size) { lines = two; size = z2; }
      }
      return { lines: lines, size: size };
    });
    /* 0.111.0 (admin: "the ranking thing looks bad"): every label the same size, the smallest one's, so the column
       reads as one thing (it was each as big as it could be: Goated small, Mid huge). A two-line label goes back to
       one line when it fits at that size. */
    const Z = Math.min.apply(null, plan.map((x) => x.size));
    g.font = font(Z);
    plan.forEach((x) => { if (x.lines.length === 2 && g.measureText(x.lines.join(" ")).width <= lw - 30) x.lines = [x.lines.join(" ")]; });
    tiers.forEach((t, i) => {
      const y = i * rh;
      const col = COLS[Math.round((i / Math.max(1, n - 1)) * (COLS.length - 1))];
      g.fillStyle = K.dark ? "#121214" : col;
      g.fillRect(0, y, lw, rh);
      g.fillStyle = K.see != null ? "rgba(0,0,0," + K.see + ")" : i % 2 ? "#232327" : "#1d1d21"; g.fillRect(lw, y, W - lw, rh);
      g.fillStyle = K.see != null ? "rgba(0,0,0,0.55)" : "#0d0d0f"; g.fillRect(0, y + rh - 4, W, 4);
      g.fillStyle = K.dark ? col : "#111111"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = font(Z);
      const lines = plan[i].lines;
      lines.forEach((l, k) => g.fillText(l, lw / 2, y + rh / 2 + (k - (lines.length - 1) / 2) * Z * 1.02 + Z * 0.04));
    });
    g.fillStyle = K.see != null ? "rgba(0,0,0,0.55)" : "#0d0d0f"; g.fillRect(lw - 2, 0, 4, H - (K.foot || 0));
    return { canvas: cv, labelW: lw / W };
  }

  /* where each tile ends up: its size, width and centre (fractions of the frame). Used by the build and by the preview
     on the template's card, so the card shows exactly what the edit will look like. */
  const tileW = (name, size) => size * (0.0056 + 0.00194 * name.length);   // measured from the editor's text box
  function tileSlots(items, n, labelW) {
    const L0 = labelW + 0.025, avail = 0.985 - L0, gap = 0.015, rh = 0.5 / n;
    const rowEnd = {}, byRow = {}, wrap = {};
    const own = (name) => { let q = 14; while (q > 9 && tileW(name, q) > 0.68) q--; return q; };
    items.forEach((it, k) => { (byRow[it.row] = byRow[it.row] || []).push(k); });
    /* A row whose things don't all fit side by side: they share one smaller size, and if that is still too wide they wrap onto
       2 to 4 lines inside the row (first line with room), so no tile ever sits on another or runs past the edge. A row that
       fits keeps each tile's own size exactly as before. */
    Object.keys(byRow).forEach((r) => {
      const ks = byRow[r];
      if (ks.length < 2 || ks.reduce((t, k) => t + tileW(items[k].name, own(items[k].name)) + gap, -gap) <= avail) return;
      for (let L = 1; L <= 4; L++) {
        for (let z = Math.min(12, Math.floor(rh * 275 / L)); z >= 8; z--) {
          const used = []; for (let j = 0; j < L; j++) used.push(0);
          const line = [];
          const ok = ks.every((k) => { const w = tileW(items[k].name, z) + (L > 1 ? 0.035 : 0); const j = used.findIndex((u) => u === 0 || u + w <= avail); if (j < 0) return false; used[j] += w + gap; line.push(j); return true; });
          if (ok) { wrap[r] = { size: z, line: line, L: L }; return; }
        }
      }
      // nothing fits even at the smallest size (three long names in one row of a 7-tier board): the smallest size on as many
      // lines as the row's height allows, and the code below keeps every tile inside the frame
      const Lf = Math.max(1, Math.min(4, Math.floor(rh * 275 / 8)));
      wrap[r] = { size: 8, line: ks.map((k, i) => i % Lf), L: Lf };
    });
    const seen = {};
    return items.map((it) => {
      const W = wrap[it.row];
      let size = own(it.name), key = it.row, y = 0.5 + 0.5 * (it.row + 0.5) / n;
      if (W) {
        const i = (seen[it.row] = seen[it.row] != null ? seen[it.row] + 1 : 0), j = W.line[i];
        size = W.size; key = it.row + ":" + j;
        if (W.L > 1) y = 0.5 + rh * (it.row + (j + 0.5) / W.L);
      }
      const w = tileW(it.name, size) + (W && W.L > 1 ? 0.035 : 0);   // small type: the box padding is a bigger share, so allow for it
      const left = rowEnd[key] != null ? rowEnd[key] : L0;
      rowEnd[key] = left + w + gap;
      return { size: size, w: w, x: clamp(left + w / 2, labelW + w / 2, 0.985 - w / 2), y: y };
    });
  }

  /* 0.128.0 formats of the ranking board: the same tier list laid out the way one real tier-list video lays it out
     (ethlenos-dev NO UPLOAD/autotemplate examples/rank-board-split/FORMATS.md). formats[0] is the board as it always
     was. board: where the board sits ({x, y, w, h} fractions of the frame; none = the bottom half), look: how it is
     drawn (drawBoard), tile: white, dark, row (its tier's colour) or plain (outlined words, no box), land: "place" =
     the tile appears on its row on the tier word (nothing waits over the board), title: { y, size, dur, chip, bar }
     or null, cap: a caption style, "ai" (the answer's) or null, clip: the footage's place. */
  const RANK_FORMATS = [
    { id: "split", name: "Split board", ref: "https://www.tiktok.com/@austinfelt/video/7369338514397318443",
      board: null, look: null, tile: "white", land: "hover", title: { y: 0.075, size: 26 }, cap: "ai", capY: 0.415, clip: { ty: -0.17 } }
    ,
    // a small face strip on top, a tall board under it with thin label cells; each thing appears on its row in its tier's colour
    { id: "tall", name: "Tall board", ref: "https://www.tiktok.com/@austinfelt/video/7356021463977037098",
      board: { x: 0, y: 0.25, w: 1, h: 0.57, foot: 0.18 }, look: { lw: 150, cap: 34 }, tile: "row", land: "place", title: null, cap: "one-word", capY: 0.2, clip: { ty: -0.22 } },
    // face on top, a board green at the top and red at the bottom, the things waiting in a light tray under it; no captions
    { id: "tray", name: "Board and tray", ref: "https://www.tiktok.com/@sammyshakiry/video/7651625327277509910",
      board: { x: 0, y: 0.36, w: 1, h: 0.36, foot: 0.28 }, look: { lw: 230, cap: 48, footColor: "#f2f2f2" }, cols: ["#7fdf7f", "#c8f07f", "#ffbf7f", "#ff7f7f"],
      tile: "dark", wait: { x: 0.5, y: 0.77 }, title: null, cap: null, sounds: false, clip: { ty: -0.2 } },
    // a white title chip, a dark board with coloured letters over the top, the face lower down
    { id: "chip", name: "Chip and dark board", ref: "https://www.tiktok.com/@maxs_watches/video/7648825786996198670",
      board: { x: 0, y: 0.125, w: 1, h: 0.46 }, look: { dark: true, see: 0.82, lw: 200 }, tile: "white", title: { y: 0.085, size: 22, chip: true }, cap: "karaoke", capY: 0.78, clip: { ty: 0.3 } },
    // a small board at the top with one quiet line over it; the things appear on their rows, nothing else
    { id: "mini", name: "Small board", ref: "https://www.tiktok.com/@simsa.ladim/video/7591882164774456598",
      board: { x: 0.04, y: 0.1, w: 0.92, h: 0.28 }, look: { lw: 150, cap: 30 }, tile: "white", land: "place", title: { y: 0.075, size: 16, plain: true }, cap: null, clip: { ty: 0.12 } },
    // the title big for the first three seconds only, outlined words on the board, bold captions
    { id: "title-first", name: "Title first", ref: "https://www.tiktok.com/@.ishoya/video/7370005523447532843",
      board: null, tile: "plain", title: { y: 0.1, size: 40, dur: 3, plain: true }, cap: "punch", capY: 0.415, clip: { ty: -0.17 } },
    // the plainest board: no title, no sounds, small captions, each thing just appears on its row
    { id: "quiet", name: "Quiet board", ref: "made",
      board: null, tile: "white", land: "place", title: null, cap: "minimal", capY: 0.44, sounds: false, clip: { ty: -0.17 } },
    // the footage stays full frame; the board is see-through over the lower half, kept above the app's buttons
    { id: "see-through", name: "See-through board", ref: "made",
      board: { x: 0, y: 0.48, w: 1, h: 0.34 }, look: { see: 0.45, dark: true, lw: 220 }, tile: "white", title: { y: 0.1, size: 24, dur: 3 }, cap: "minimal", capY: 0.42, clip: {} },
    // the board on top, the face under it
    { id: "top-board", name: "Board on top", ref: "made",
      board: { x: 0, y: 0.05, w: 1, h: 0.42 }, tile: "white", title: null, cap: "classic", capY: 0.58, clip: { ty: 0.2 } },
    // a narrow board down the left side, the face on the right, a big title for the first seconds only
    { id: "side-board", name: "Side board", ref: "https://www.tiktok.com/@ricoincarnati/video/7424968628166085930",
      board: { x: 0.02, y: 0.16, w: 0.55, h: 0.5 }, look: { lw: 220, cap: 64 }, tileScale: 1.8, tile: "row", land: "place", title: { y: 0.1, size: 30, dur: 3 }, cap: "minimal", capY: 0.74, clip: { tx: 0.2, zoom: 1.45 } },
    //RANK_FORMATS_MORE
  ];

  const RANK = {
    id: "rank-board-split", name: "Ranking board", lane: "rank", look: "rank",
    about: "Your face on top, a tier list below. Each thing drops onto its row when you say its tier.",
    steps: ["You talk through your list: name each thing and say its tier", "Ethlenos listens for each name and tier", "The board fills in as you talk. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 4 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 240, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say each tier out loud: S tier, goated, mid… any words you like", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 5,
    formats: RANK_FORMATS,
    poster: "next/at/rank-board-split.jpg",   // the Work page's row picture: the last frame of the preview below
    /* the card's preview: a stock clip of someone talking to the camera, and a made-up list said in their own tier
       words. It is drawn with this template's own board and tile layout (next/flow.js atDemo). */
    demo: {
      // 0.111.0 (admin: "the footage doesn't even correlate"): someone talking to the camera in front of a wall of cereal
      // boxes, ranking cereals (Mixkit, free licence). The wall behind her is blurred so no real brand or logo can be read.
      video: "next/at/rank-cereal.mp4", title: "Cereals", tiers: ["Goated", "Solid", "Mid", "Trash"], cap: "red-box",
      // made-up names, never real brands
      items: [{ name: "Choc puffs", row: 0, said: ["choc", "puffs", "goated"] }, { name: "Fruit rings", row: 1, said: ["fruit", "rings?", "solid"] },
        { name: "Honey flakes", row: 2, said: ["honey", "flakes,", "mid"] }, { name: "Bran bites", row: 3, said: ["bran", "bites", "trash"] }]
    },
    prompt(words, opt) {
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Ranking board, split screen\". The creator's face fills the top half, a tier-list board the bottom half. Each item appears when the creator names it and slams onto its row on the frame they say its tier (that landing gets a short hit sound by itself). Captions run along the speech.\n" +
        "TIERS: the board's rows are the creator's own tier names, in their own words, whatever system they use: letters (S++, S, A, F), slang (goated, super goated, mid, trash), plain words (best, good enough, okay, skip). Keep them short and as said (\"S\" not \"S Tier\", \"Goated\" not \"Goated Tier\"), best first. Include every tier they name, even one that gets no item. Never invent a tier they didn't say and never keep a default one. Only for letter tiers does the board add the missing letters itself. Only if they name no tiers at all, use: Must Have, Necessary, Helpful, Nice to Have, Unnecessary.\n" +
        "JSON to return:\n{\n \"title\": \"list name, max 16 letters\",\n \"items\": [{\"name\": \"as it should read on screen, max 18 letters\", \"say\": \"the transcript word(s) where it is named, copied as written (even misheard)\", \"tier\": \"its tier name, exactly as in tiers\", \"verdict\": \"the transcript word(s) where its tier is said\"}],\n \"tiers\": [\"the creator's tier names, best first\"],\n \"captionStyle\": \"one of the caption styles\",\n \"sfx\": [{\"say\": \"transcript word(s)\", \"sound\": \"from the sounds\", \"why\": \"the joke or beat it lands\"}]  // only where a sound clearly lands a joke or a beat ON that word. An empty list is better than one sound that doesn't fit.\n}\nItems in spoken order.\n" +
        "Caption styles: " + Object.keys(CAPS).map((k) => k + " (" + CAPS[k] + ")").join("; ") + ".\n" +
        "Sounds (real recordings): " + (opt.sounds || []).join("; ") + ".\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.tiers && opt.tiers.length ? "THIS TEMPLATE'S TIERS ARE FIXED (this overrides the TIERS rule above): use exactly these, best first: " + opt.tiers.join(", ") + ". Put each item on the one closest to the verdict the creator gave it.\n" : "") +
        (opt.rules ? "The template's maker set these rules for it (follow them where the transcript allows): " + String(opt.rules).slice(0, 300) + "\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    // o: a made template's settings (tiers, palette, title, sounds), see fromSpec
    build(A, words, ed, o) {
      o = o || {};
      if (!A || !Array.isArray(A.items) || !A.items.length) throw new Error("No ranked items were heard. Name each thing and say its tier out loud, then try again.");
      // 2026-12-17: a tier name longer than its cell is shortened at a whole word (boardTiers cut it mid-word: "a mu")
      const cutT = (t) => { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= 14) return t; const c = t.slice(0, 14), sp = c.lastIndexOf(" "); return sp >= 2 ? c.slice(0, sp) : c; };
      // 0.153.0 (fuzz): the board shows only words the creator said: an AI-worded tier or name that wasn't said is dropped
      const BAG = saidBag(words);
      const saidT = (A.tiers && A.tiers.length ? A.tiers : A.items.map((x) => x.tier)).map(cutT);
      // "Mid Tier" when only "mid" was said: the board shows "Mid" (the prompt asks for that anyway)
      const keptT = saidT.map((t) => keepSaid(t, words, null, BAG) || keepSaid(t.replace(/\s*\btiers?\b\s*/gi, " ").trim(), words, null, BAG)).filter(Boolean);
      const tiers = o.tiers && o.tiers.length ? o.tiers.slice(0, 8) : boardTiers(keptT.length ? keptT : saidT);
      const row = (name) => { const k = tierKey(name); const i = tiers.findIndex((t) => tierKey(t) === k); return i >= 0 ? i : -1; };
      const len = ed.length;
      // 2026-12-17: a long name or title is shortened at a whole word, never mid-word ("Cheerios and a much lo")
      const cutW = (t, max) => { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= max) return t; const c = t.slice(0, max), sp = c.lastIndexOf(" "); return (sp >= 3 ? c.slice(0, sp) : c).replace(/[\s,;:.!?-]+$/, "").replace(/\s+(and|or|with|of|the|a|an|to|in|on|for|your|my)$/i, ""); };
      // where each item comes in and lands
      let from = 0, late = 0;
      const items = [];
      A.items.forEach((it) => {
        let r = row(it.tier);
        if (r < 0) { const k = tierKey(it.tier); r = tiers.findIndex((t) => tierKey(t).indexOf(k) >= 0 || k.indexOf(tierKey(t)) >= 0); }
        // fixed tiers (a made template): a tier the creator said that isn't on the board goes to the row at the same height
        if (r < 0 && o.tiers && o.tiers.length && Array.isArray(A.tiers) && A.tiers.length) {
          const ai = A.tiers.findIndex((t) => tierKey(t) === tierKey(it.tier));
          if (ai >= 0) r = Math.round((A.tiers.length > 1 ? ai / (A.tiers.length - 1) : 0) * (tiers.length - 1));
        }
        if (r < 0) return;   // a tier that is not on the board: left out rather than put on the wrong row
        const si = findSaid(words, it.say, from), at = si >= 0 ? si : from;
        const appear = si >= 0 ? words[si].s : (items.length ? items[items.length - 1].land + 0.6 : 1);
        // 0.132.0 (re-audit): a tile with no heard verdict of its own only takes a bare tier word close by (it waited for
        // another item's tier word and landed over a later tile)
        let vi = it.verdict ? findSaid(words, it.verdict, at) : -1, guessed = false;
        if (vi < 0) { vi = findSaid(words, tiers[r], at); guessed = true; }
        if (vi >= 0 && words[vi].s - appear > (guessed ? 6 : 25)) vi = -1;   // a tier word far away is another item's
        if (si >= 0) from = si + 1;
        // 2026-12-17 (fuzz): one that would come in too late to land before the video ends (an unheard name near the end,
        // or a transcript longer than the footage) is left out; it used to start after the end with negative keyframes
        if (appear + 0.9 > len - 0.2) { late++; return; }
        const land = clamp(vi >= 0 ? words[vi].s + 0.3 : appear + 1.5, appear + 0.9, len - 0.2);
        const name = cutW(keepSaid(it.name, words, null, BAG) || (si >= 0 ? it.say : ""), 22);   // an unsaid name: its said words, only when they were heard
        if (!name) return;   // nothing to write on its tile
        // 0.153.0 (fuzz): the same thing listed twice on the same row was two tiles stacked on one spot
        if (items.some((x) => x.row === r && x.name.toLowerCase() === name.toLowerCase())) return;
        items.push({ name: name, row: r, appear: appear, land: land });
      });
      if (!items.length) throw new Error(late ? "Your list comes after the video ends, so nothing could land on the board. Use a video that holds all of your talking, then try again." : "The items and the tiers didn't match up. Say each tier clearly and try again.");

      /* 0.128.0 the format (formats[0] is the board as it always was): where the board sits (BR, fractions of the
         frame), how it is drawn, the tiles, the title, the captions and the face */
      const F = Object.assign({}, RANK_FORMATS[0], o.format || {});
      const BR = F.board || { x: 0, y: 0.5, w: 1, h: 0.5 };
      const PAL = PALETTES[o.palette] || F.cols || null;
      const FOOT = BR.foot || 0;   // an empty strip of board under the rows (a fraction of the frame), so no tile sits under the app's buttons
      // 2026-12-17 (re-audit): a thin label column made for letters (S, A, B) gets wider when the tiers are words ("Goated"
      // was too small to read in it)
      const LK = Object.assign({}, F.look || {});
      if (LK.lw && LK.lw < 200 && tiers.some((t) => t.replace(/[+-]/g, "").length > 2)) LK.lw = 210;
      const B = drawBoard(tiers, PAL, Object.assign({ H: ((BR.h + FOOT) * 1920) / BR.w, foot: (FOOT * 1920) / BR.w }, LK)), n = tiers.length;
      const COLS = PAL && PAL.length ? PAL : TIER_COLORS, rowCol = (r) => COLS[Math.round((r / Math.max(1, n - 1)) * (COLS.length - 1))];
      // tileSlots lays tiles out on a board in the bottom half; the same layout moved and scaled onto this board
      const bx = (x) => BR.x + x * BR.w, by = (y) => BR.y + (y - 0.5) * 2 * BR.h;
      let raw = tileSlots(items, n, B.labelW);
      /* 2026-12-17 (re-audit: the side board's things were too small to read): a format's tileScale makes the tiles bigger
         and lays each line of a row out again from the label column, so no tile sits on another; a line that would run past
         the edge is scaled down to fit */
      if (F.tileScale && F.tileScale !== 1) {
        const L0 = B.labelW + 0.025, avail = 0.985 - L0, gap = 0.015, lines = {};
        raw.forEach((s, k) => { const key = items[k].row + ":" + s.y.toFixed(4); (lines[key] = lines[key] || []).push(k); });
        const out = raw.slice();
        Object.keys(lines).forEach((key) => {
          const ks = lines[key], need = ks.reduce((t, k) => t + raw[k].w, 0), kk = Math.min(F.tileScale, (avail - gap * (ks.length - 1)) / need);
          let left = L0;
          ks.forEach((k) => { const w = raw[k].w * kk; out[k] = { size: raw[k].size * kk, w: w, x: left + w / 2, y: raw[k].y }; left += w + gap; });
        });
        raw = out;
      }
      const slots = raw.map((s) => ({ size: s.size * BR.w, x: bx(s.x), y: by(s.y) }));
      const texts = [];
      // the title: over the forehead line the whole video, or the format's own
      const TT = F.title;
      // a big title that wraps onto two lines comes down a little, so its first line never runs off the top
      // 2026-12-17: the title only in the creator's own words (a plural or singular of a said word counts); else no title
      const heard = new Set(); words.forEach((w) => norm(w.w).split(" ").forEach((x) => x && heard.add(x)));
      const saidTok = (x) => heard.has(x) || heard.has(x.replace(/s$/, "")) || heard.has(x + "s");
      let tt = cutW(A.title, TT && TT.dur ? 18 : 24);
      if (tt && !norm(tt).split(" ").every(saidTok)) tt = "";
      if (tt && o.title !== false && TT) texts.push(Object.assign({ text: tt, start: 0, dur: TT.dur ? Math.min(TT.dur, len) : len, size: TT.size, color: "#ffffff", x: 0.5, y: TT.size >= 36 && tt.length > 10 ? Math.max(TT.y, 0.135) : TT.y,
        font: "Bricolage Grotesque", weight: 800, strokeColor: "#000000", strokeW: 0.1, shadow: false, animIn: "pop", animInLen: 0.5 },
        TT.chip ? { color: "#111111", strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.25, animIn: "fade", animInLen: 0.3 } : {},
        TT.bar ? { strokeW: 0, boxOn: true, boxColor: "#000000", boxOpacity: 0.85, boxRadius: 0.1, animIn: "fade", animInLen: 0.3 } : {},
        TT.plain ? { animIn: "fade", animInLen: 0.3 } : {}));
      const TS = { white: { color: "#111111", boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.18 },
        dark: { color: "#ffffff", boxOn: true, boxColor: "#111111", boxOpacity: 0.9, boxRadius: 0.18 },
        plain: { color: "#ffffff", strokeColor: "#000000", strokeW: 0.12 } };
      /* where a tile waits for its tier. 2026-12-17 (re-audit: a waiting tile sat on a row line, over a tile that had already
         landed): it waits just outside the board, on the edge toward the face (the top edge of a board in the lower part
         of the frame, the bottom edge of one at the top), never over a row */
      const hx = F.wait ? F.wait.x : bx(0.6), hy = F.wait ? F.wait.y : BR.y >= 0.3 ? BR.y - 0.018 : Math.min(0.9, BR.y + BR.h + FOOT + 0.03);
      items.forEach((it, k) => {
        const size = slots[k].size, slotX = slots[k].x, y = slots[k].y;
        const hold = Math.max(0.05, it.land - 0.3 - it.appear), drop = it.land - it.appear;
        const look = F.tile === "row" ? { color: "#111111", boxOn: true, boxColor: rowCol(it.row), boxOpacity: 1, boxRadius: 0.18 } : TS[F.tile] || TS.white;
        // "place": nothing waits over the board, the tile appears on its row as the tier is said
        if (F.land === "place") { texts.push(Object.assign({ text: it.name, start: it.land - 0.25, dur: Math.max(0.5, len - it.land + 0.25), size: size,
          font: "Bricolage Grotesque", weight: 800, shadow: false, animIn: "pop", animInLen: 0.3, x: slotX, y: y }, look)); return; }
        texts.push(Object.assign({
          text: it.name, start: it.appear, dur: Math.max(0.5, len - it.appear), size: size,
          font: "Bricolage Grotesque", weight: 800, shadow: false,
          animIn: "pop", animInLen: 0.35, x: hx, y: hy,
          // it waits over the board, then slams onto its row as the tier is said
          kf: { x: [[0, hx, "linear"], [hold, hx, "in"], [drop, slotX, "linear"]], y: [[0, hy, "linear"], [hold, hy, "in"], [drop, y, "linear"]] }
        }, look));
      });
      // one hit as each one lands, heavier at the top, sadder at the bottom; and the AI's own, only with a reason
      const hit = (r) => { const p = n > 1 ? r / (n - 1) : 0; return p === 0 ? "boom" : p < 0.4 ? "ding" : p < 0.75 ? "punch" : p < 1 ? "error" : "sadtrombone"; };
      const sfx = o.sounds === false ? [] : items.map((it) => ({ name: hit(it.row), start: it.land - 0.02, gain: 0.8, why: it.name + " lands in " + tiers[it.row] }));
      (Array.isArray(A.sfx) && o.sounds !== false ? A.sfx : []).slice(0, 4).forEach((c) => {
        if (!c || !c.sound || !c.why || !ed.hasSound(c.sound)) return;
        const i = findSaid(words, c.say, 0); if (i < 0) return;
        let t = words[i].s;
        const near = items.find((it) => t >= it.land - 1 && t <= it.land + 1.5);
        if (near) { const was = sfx.find((s) => Math.abs(s.start - (near.land - 0.02)) < 0.01); if (was) was.name = c.sound; return; }
        sfx.push({ name: c.sound, start: Math.max(0, t), gain: 0.8, why: c.why });
      });
      const capStyle = o.capStyle || (F.cap === "ai" ? (CAPS[A.captionStyle] ? A.captionStyle : "punch") : F.cap);
      return {
        clip: Object.assign({}, F.clip),   // formats[0]: the face up into the top half
        texts: texts,
        board: F.board ? null : B.canvas,  // the bottom half, an overlay for the whole video
        // a format's board sits where it says (a picture as wide as it is tall or wider is sized by its width)
        overlays: F.board ? [{ canvas: B.canvas, start: 0, dur: len, x: BR.x + BR.w / 2, y: BR.y + (BR.h + FOOT) / 2, scale: B.canvas.height > 1080 ? ((BR.h + FOOT) * 1920) / 1080 : BR.w, name: "the board" }] : [],
        sfx: F.sounds === false ? [] : sfx,
        captions: capStyle ? { style: capStyle, y: F.capY } : null,
        summary: items.length + " ranked on " + n + " tiers: " + tiers.join(", ")
      };
    }
  };

  /* ── 0.112.0 Made by creators ──
     Admin: "think of some ways they could make a template in the app that actually works". A made template is
     settings on top of an engine that already works, so it can't come out broken:
       base "rank"  the ranking board: the creator's tiers or fixed ones, the board's colours, title on or off,
                    landing sounds on or off, a caption style, and rules in their own words for the AI
       base "talk"  a talking video: a hook title for the first seconds, key words popping up as they are said,
                    captions, sounds on the beats, and the maker's rules
     Its settings (spec) are kept in user_templates; fromSpec turns a row into a template like the built-in ones. */
  const PALETTES = {
    classic: TIER_COLORS,
    heat: ["#ff3b30", "#ff6b2c", "#ff9f0a", "#ffc83d", "#ffe27a"],
    cool: ["#5e5ce6", "#0a84ff", "#32ade6", "#64d2ff", "#9fe8ff"],
    mono: ["#ffffff", "#d9d9de", "#b4b4bb", "#8e8e96", "#6c6c74"]
  };

  const TALK = {
    id: "talk-video", name: "Talking video", lane: "talk", look: "talk", base: true,
    about: "You talking to the camera, with a hook title, key words popping up as you say them, captions and sounds on the beats.",
    steps: ["You talk to the camera", "Ethlenos picks the hook and the key words from what you say, and the beats", "You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "5 seconds to 4 minutes", check: (m) => m.length === 1 && m[0].duration >= 5 && m[0].duration <= 240, wait: (m) => m.length === 1 && !m[0].duration }
    ],
    tokens: 3,
    prompt(words, opt) {
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Talking video\". The creator talks to the camera. A short hook title shows for the first seconds; a few key words pop up big on the moment they are said; captions run along the speech; a sound lands only where it clearly lands a joke or a beat.\n" +
        "JSON to return:\n{\n \"title\": \"the hook, max 28 letters: the creator's own words, copied as said (usually from their first sentence), or empty\",\n \"pops\": [{\"say\": \"the transcript word(s), copied as written\", \"text\": \"what pops up: those same said words or a part of them, max 16 letters (a number may be written in digits); never a word that is not said there\"}],  // 2 to 6, the words that matter most, spread out\n \"captionStyle\": \"one of the caption styles\",\n \"sfx\": [{\"say\": \"transcript word(s)\", \"sound\": \"from the sounds\", \"why\": \"the joke or beat it lands\"}]  // an empty list is better than one that doesn't fit\n}\n" +
        "Caption styles: " + Object.keys(CAPS).map((k) => k + " (" + CAPS[k] + ")").join("; ") + ".\n" +
        "Sounds (real recordings): " + (opt.sounds || []).join("; ") + ".\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.rules ? "The template's maker set these rules for it (follow them where the transcript allows): " + String(opt.rules).slice(0, 300) + "\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words: " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      o = o || {};
      if (!A || typeof A !== "object") throw new Error("Nothing came back for this video. Try again.");
      const len = ed.length, texts = [];
      // 2026-12-17: shortened at a whole word, never mid-word
      const cutW = (t, max) => { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= max) return t; const c = t.slice(0, max), sp = c.lastIndexOf(" "); return (sp >= 3 ? c.slice(0, sp) : c).replace(/[\s,;:.!?-]+$/, "").replace(/\s+(and|or|with|of|the|a|an|to|in|on|for|your|my)$/i, ""); };
      /* 2026-12-17 (fuzz: "3146 AM" popped up, a number nobody said): a pop shows only words said where it pops. Its words
         (numbers as digits or words) must all be in the transcript around that spot; if not, the said words themselves pop
         (punctuation cleaned), and if those don't fit either, nothing pops there. */
      const NW = { zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12",
        thirteen: "13", fourteen: "14", fifteen: "15", sixteen: "16", seventeen: "17", eighteen: "18", nineteen: "19", twenty: "20", thirty: "30", forty: "40", fifty: "50", hundred: "100", first: "1", second: "2", third: "3" };
      const toks = (t) => norm(String(t || "").replace(/(\d)([a-z])/gi, "$1 $2").replace(/([a-z])(\d)/gi, "$1 $2")).split(" ").filter(Boolean).map((x) => NW[x] || x);
      // the hook title too: only when its words are the creator's own (said somewhere), else no title
      const all = new Set(); words.forEach((w) => toks(w.w).forEach((x) => all.add(x)));
      let title = cutW(A.title, 30);
      if (title && !toks(title).every((x) => all.has(x) || all.has(x.replace(/s$/, "")) || all.has(x + "s"))) title = "";
      if (title && o.title !== false) texts.push({ text: title, start: 0, dur: Math.min(3.2, len), size: 24, color: "#ffffff", x: 0.5, y: 0.16,
        font: "Bricolage Grotesque", weight: 800, boxOn: true, boxColor: "#000000", boxOpacity: 0.78, boxRadius: 0.2, shadow: false, animIn: "pop", animInLen: 0.4 });
      let from = 0, last = -9;
      if (o.pops !== false) (Array.isArray(A.pops) ? A.pops : []).slice(0, 6).forEach((p) => {
        const i = findSaid(words, p && p.say, from); if (i < 0) return;
        const t = words[i].s; if (t - last < 2.5 || t < 2 || t > len - 0.5) return;
        const n = Math.max(1, toks(p.say).length), near = new Set();
        words.slice(Math.max(0, i - 3), i + n + 6).forEach((w) => toks(w.w).forEach((x) => near.add(x)));
        const own = words.slice(i, i + n).map((w) => w.w).join(" ").replace(/[^\p{L}\p{N}'’ -]+/gu, " ").replace(/\s+/g, " ").trim();
        let shown = cutW(p.text, 18);
        if (!shown || !toks(shown).length || !toks(shown).every((x) => near.has(x))) shown = own.length <= 18 ? own : "";
        if (!shown) return;
        from = i + 1; last = t;
        // 2026-12-17 (re-audit): under the chin (y 0.5, was 0.36 right over the face), above the captions
        texts.push({ text: shown.toUpperCase(), start: Math.max(0, t - 0.05), dur: Math.min(1.3, len - t + 0.05), size: 34, color: "#ffffff", x: 0.5, y: 0.5,
          font: "Bricolage Grotesque", weight: 800, strokeColor: "#000000", strokeW: 0.12, shadow: false, animIn: "pop", animInLen: 0.3 });
      });
      const sfx = [];
      if (o.sounds !== false) (Array.isArray(A.sfx) ? A.sfx : []).slice(0, 5).forEach((c) => {
        if (!c || !c.sound || !c.why || !ed.hasSound(c.sound)) return;
        const i = findSaid(words, c.say, 0); if (i >= 0 && words[i].s < len - 0.2) sfx.push({ name: c.sound, start: words[i].s, gain: 0.8, why: c.why });
      });
      return { clip: { ty: 0 }, texts: texts, sfx: sfx, captions: { style: CAPS[A.captionStyle] ? A.captionStyle : "punch", y: 0.72 },
        summary: texts.length + " on-screen words, " + sfx.length + " sound" + (sfx.length === 1 ? "" : "s") };
    }
  };
  const BASES = { rank: RANK, talk: TALK };

  // a made template from its row: { id, name, about, spec, handle, visibility, review, official, remix_of, mine }
  function fromSpec(r) {
    const sp = Object.assign({}, (r && r.spec) || {}), base = BASES[sp.base] || RANK;
    if (Array.isArray(sp.tiers)) sp.tiers = sp.tiers.map((x) => String(x).trim().slice(0, 14)).filter(Boolean).slice(0, 8);
    return {
      id: "u-" + r.id, uid: r.id, made: true, row: r, spec: sp, base: base === TALK ? "talk" : "rank",
      name: String(r.name || "Untitled").slice(0, 40), lane: base.lane, look: base.look,
      about: r.about || base.about, steps: base.steps, needs: base.needs, tokens: base.tokens,
      by: r.handle || "", official: !!r.official, poster: null,
      demo: base === RANK && !(sp.tiers && sp.tiers.length) && !sp.palette ? RANK.demo : null,
      prompt(words, opt) { return base.prompt(words, Object.assign({}, opt, { capStyle: (opt && opt.capStyle) || sp.cap || "", rules: sp.rules || "", tiers: base === RANK ? sp.tiers : null })); },
      build(A, words, ed) { return base.build(A, words, ed, sp); }
    };
  }
  /* the made templates this device knows (the creator's own and the ones published), kept so a project made with
     one reopens on its page after a reload, before the list comes back from the server */
  /* 0.122.1: the copy is kept for one owner (eth-made-tpls-owner: the account's id, or "guest"). It holds that
     account's private templates (mine), so it is never shown to anyone else: another owner's copy is forgotten,
     and the list comes back from the server for whoever is signed in (next/make.js). */
  const MADE = {};
  const tplOwner = () => { try { return window.vcProjects && vcProjects.owner ? String(vcProjects.owner()) : "guest"; } catch (e) { return "guest"; } };
  let madeFor = tplOwner();
  try {
    if (localStorage.getItem("eth-made-tpls-owner") === madeFor) (JSON.parse(localStorage.getItem("eth-made-tpls")) || []).forEach((r) => { if (r && r.id) MADE["u-" + r.id] = fromSpec(r); });
    else { localStorage.removeItem("eth-made-tpls"); localStorage.removeItem("eth-made-tpls-owner"); }
  } catch (e) {}
  // the copy follows the owner: when it is someone else's, it is emptied (the draft being tried stays only for a claim)
  function madeGuard() {
    const who = tplOwner();
    if (who === madeFor) return;
    const wasGuest = madeFor === "guest";
    madeFor = who;
    Object.keys(MADE).forEach((k) => { if (!(k === "u-draft" && wasGuest)) delete MADE[k]; });
    try { localStorage.removeItem("eth-made-tpls"); localStorage.removeItem("eth-made-tpls-owner"); } catch (e) {}
  }
  function addMade(rows, replace) {
    madeGuard();
    if (replace) Object.keys(MADE).forEach((k) => { if (k !== "u-draft") delete MADE[k]; });   // the one being tried stays
    (rows || []).forEach((r) => { if (r && r.id) MADE["u-" + r.id] = fromSpec(r); });
    try { localStorage.setItem("eth-made-tpls", JSON.stringify(Object.keys(MADE).map((k) => MADE[k].row).slice(0, 120))); localStorage.setItem("eth-made-tpls-owner", madeFor); } catch (e) {}
  }
  const made = () => { madeGuard(); return Object.keys(MADE).map((k) => MADE[k]); };
  document.addEventListener("eth-owner", () => { const had = Object.keys(MADE).length; madeGuard(); if (had !== Object.keys(MADE).length) document.dispatchEvent(new CustomEvent("eth-templates")); });

  const LIST = [RANK];
  /* 0.116.0: more built-in formats, one file each in next/at/ (the ranking formats r01-r20, built from real videos in
     ethlenos-dev NO UPLOAD/autotemplate). Each file calls add() with a template shaped like RANK above. A template may
     carry `preview` (a short muted clip) and `poster` instead of a drawn demo. */
  function add(t) {
    // 0.129.0 a template with ai: false has no prompt (nothing is sent to the AI; next/at-prompts.json leaves it out)
    if (!t || !t.id || (t.ai !== false && typeof t.prompt !== "function") || typeof t.build !== "function") return;
    const i = LIST.findIndex((x) => x.id === t.id);
    if (i >= 0) LIST[i] = t; else LIST.push(t);
  }
  /* 0.125.0 what the server is sent for an Auto template (the at-run function; next/account.js atRun adds the device
     and the bot check). The server holds every built-in template's prompt and price, keyed by `tpl`, a BUILT-IN
     template's id; the prompt text never leaves here. A made template (fromSpec) sends the built-in it wraps as `tpl`,
     its own id as `made` (a label only) and its own settings: the same values its prompt() passes to its base.
     words: the transcript, each word's start in seconds and the word (at most 40 characters). */
  /* 0.128.0 formats: a template may carry `formats`, 10 or more looks of the same video, each copied from one real
     video in its niche (or made plain when too few real ones fit). Only the look changes (where and how the words
     sit, captions, title timing, punch-ins); the AI answer and its prompt are the same for every format, so the server
     needs nothing new. A format is { id, name, ref } plus whatever the template's build() reads from opt.format.
     Which one: the one asked for (opt.format, an id), else one this device hasn't used for that template lately, so
     two videos in a row don't look like clones. */
  const FMT_KEY = "vc-at-fmt";
  function pickFormat(t, want) {
    const F = t && Array.isArray(t.formats) ? t.formats.filter((f) => f && f.id) : [];
    if (!F.length) return null;
    const hit = want ? F.find((f) => f.id === want) : null;
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem(FMT_KEY) || "{}") || {}; } catch (e) {}
    const recent = Array.isArray(seen[t.id]) ? seen[t.id] : [];
    let f = hit;
    if (!f) {
      const keep = Math.min(Math.max(0, F.length - 1), 4);
      const fresh = F.filter((x) => recent.slice(-keep).indexOf(x.id) < 0);
      const pool = fresh.length ? fresh : F;
      f = pool[Math.floor(Math.random() * pool.length)];
    }
    try { seen[t.id] = recent.filter((x) => x !== f.id).concat(f.id).slice(-8); localStorage.setItem(FMT_KEY, JSON.stringify(seen)); } catch (e) {}
    return f;
  }
  const BASE_ID = { rank: RANK.id, talk: TALK.id };
  function request(t, words, opt) {
    opt = opt || {};
    const sp = (t && t.made && t.spec) || {};
    const one = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
    return {
      tpl: t && t.made ? BASE_ID[t.base === "talk" ? "talk" : "rank"] : String((t && t.id) || ""),
      made: t && t.made ? String(t.uid || "").slice(0, 60) : "",
      words: (words || []).map((w) => ({ s: Math.round((+w.s || 0) * 100) / 100, w: String(w.w == null ? "" : w.w).slice(0, 40) })),
      capStyle: one(opt.capStyle || sp.cap, 24),
      tiers: t && t.made && t.base !== "talk" && Array.isArray(sp.tiers) ? sp.tiers.slice(0, 8) : [],
      rules: t && t.made ? one(sp.rules, 300) : "",
      note: one(opt.note, 400),
      name: t && t.made ? one(t.name, 40) : "",
      // 0.127.0: typed lines (a template with `labels`): the items, the steps, or the comment
      labels: t && !t.made && t.labels && Array.isArray(opt.labels) ? opt.labels.slice(0, 8).map((x) => one(x, 120)).filter(Boolean) : [],
      // 0.134.0: small JPEG copies of the creator's photos, for a template that looks at them (t.pics)
      pics: (() => {
        // all of them or none: the numbering must match the photos the template places
        const P = t && !t.made && t.pics && Array.isArray(opt.pics) ? opt.pics.slice(0, Math.min(12, +t.pics || 0)) : [];
        return P.length >= 2 && P.every((x) => typeof x === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x) && x.length <= 40000) ? P : [];
      })()
    };
  }
  window.EthAutoTemplates = { request: request, pickFormat: pickFormat, LANES: LANES, LANE_WORDS: LANE_WORDS, LIST: LIST, CAPS: CAPS, BASES: BASES, PALETTES: PALETTES, fromSpec: fromSpec, addMade: addMade, made: made, add: add, norm: norm, clamp: clamp,
    // the ones anyone can pick: the built-in ones, then the approved, then the published
    all: () => LIST.concat(made().filter((t) => t.official), made().filter((t) => !t.official && t.row.visibility === "public")),
    get: (id) => { madeGuard(); return LIST.find((t) => t.id === id) || MADE[id] || null; }, _boardTiers: boardTiers, _findSaid: findSaid, keepSaid: keepSaid, saidBag: saidBag, drawBoard: drawBoard, tileSlots: tileSlots };
})();
