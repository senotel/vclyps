/* ═══════════════════════════════════════════════════════════
   next/at/r01.js: Moments countdown (Top 5)   id "rank-moments"
   A ranking format built from real top-5 countdown videos (ethlenos-dev, NO UPLOAD/autotemplate, R01).
   The video plays from the first frame. A small two-line title sits at the top and a numbered list sits
   under it, all numerals there from the start. Counting down, each pick's short label eases into its line
   on the word where the creator says it, and stays. The last pick (number 1) is gold. Nothing else.
   Everything here is the editor's own texts (plus one soft shade), so it can all be changed by hand.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const ET = window.EthAutoTemplates;
  if (!ET) return;
  const norm = ET.norm, clamp = ET.clamp, findSaid = ET._findSaid;
  // 0.169.0 (fuzz): a name the AI worded shows only when every word of it was said; else the words said where it is named
  const saidAt = (words, i, say) => { const n = Math.max(1, Math.min(4, norm(say || "").split(" ").filter(Boolean).length || 2));
    return words.slice(i, i + n).map((w) => String(w.w || "")).join(" ").replace(/[^\p{L}\p{N}'&\s-]/gu, "").replace(/\s+/g, " ").trim(); };

  // sizes are given as pixels on a 1080 x 1920 frame, then turned into the editor's text sizes
  const FW = 1080, FH = 1920, REF = 420;
  const px = (p) => (p / FH) * REF;                 // text size for a font of p pixels at 1080 x 1920
  const GOLD = "#ffc928", WHITE = "#ffffff";
  // numeral colours, as in the real ones: 1 red, 2 orange, 3 yellow, then green and blue
  const NUM = { 1: "#ff4060", 2: "#ff9628", 3: "#ffe032", 4: "#5adc6e", 5: "#50aaff" };
  const L = { size: 56, x: 70, labelX: 166, y0: 400, step: 78, maxRight: 0.9 };   // the list, in pixels
  const TITLE = { size: 78, y: 200, sub: 44, subY: 280 };
  const FONT = "Anton", STACK = '"Anton", "Noto Sans", system-ui, sans-serif';

  let ruler = null;
  // the width in pixels (on a 1080 wide frame) one line of text takes, so a line can start at a fixed left edge
  function textW(text, size, F) {
    if (!ruler) ruler = document.createElement("canvas").getContext("2d");
    ruler.font = (F ? F.weight : 400) + " " + size + "px " + (F ? '"' + F.font + '", ' : "") + STACK;
    return ruler.measureText(text).width + size * 0.06;
  }
  // the largest size (not above `size`, not under 40) at which the text ends inside `maxW`
  function fit(text, size, maxW, F) {
    let z = size;
    while (z > 40 && textW(text, z, F) > maxW) z -= 3;
    return z;
  }
  // shorten to `max` letters at a whole word where it can, never mid-word
  function cut(t, max) {
    if (t.length <= max) return t;
    const c = t.slice(0, max), sp = c.lastIndexOf(" ");
    return sp >= 8 ? c.slice(0, sp) : c;
  }
  // wait (briefly) for the heading font, so the widths measured are the ones drawn
  async function fontReady(font) {
    try { await Promise.race([document.fonts.load('400 56px "' + (font || "Anton") + '"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  }
  // a black band across the top, h pixels high (the title sits on it)
  function band(h) {
    const cv = document.createElement("canvas"); cv.width = FW; cv.height = h;
    const g = cv.getContext("2d"); g.fillStyle = "#000000"; g.fillRect(0, 0, FW, h);
    return cv;
  }

  // a soft shade at the top so the title and list read on any footage (a picture, one overlay)
  function shade() {
    const h = Math.round(FH * 0.62), cv = document.createElement("canvas"); cv.width = FW; cv.height = h;
    const g = cv.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 10; i++) grad.addColorStop(i / 10, "rgba(0,0,0," + (0.5 * Math.pow(1 - i / 10, 1.5)).toFixed(3) + ")");
    g.fillStyle = grad; g.fillRect(0, 0, FW, h);
    return cv;
  }

  const base = (o) => Object.assign({ font: FONT, weight: 400, shadow: false, strokeColor: "#000000", strokeW: 0.1, animIn: null }, o);

  /* 0.128.0 formats: the same countdown drawn the way one real top-5 video draws it (ethlenos-dev NO UPLOAD/autotemplate
     examples/rank2/R01-moments-countdown/FORMATS.md). formats[0] is the look this template always had. Sizes in pixels
     on a 1080 x 1920 frame. A format only says what differs from formats[0]. */
  const FORMATS = [
    { id: "color-list", name: "Coloured numbers", ref: "https://www.tiktok.com/@stezhofficial/video/7514513600845810986",
      font: FONT, weight: 400, caps: true, sep: ".", strokeW: 0.1, nums: "rainbow", labels: "white", gold: true, anim: "left", shade: true, mode: "list",
      title: { size: 78, y: 200, sub: 44, subY: 280 }, list: { size: 56, x: 70, labelX: 166, y0: 400, step: 78, maxRight: 0.9 }, clip: {}, cap: null }
    ,
    // the most-watched one: a heavy white title with its last words in yellow, white numbers, white names that just appear
    { id: "white-list", name: "White list", ref: "https://www.tiktok.com/@top5vaulted/video/7471699963504790806",
      font: "Montserrat", weight: 900, nums: "white", gold: false, anim: null,
      title: { size: 70, y: 150, split: true, accent: "#ffd400", sub: 26, subY: 285 }, list: { size: 50, x: 60, labelX: 140, y0: 360, step: 66 } },
    // a black band across the top with a small two-line title, the numbers spread down the left of the footage
    { id: "top-band", name: "Black top band", ref: "https://www.tiktok.com/@best.ranking7/video/7507916454356962582",
      font: "Montserrat", weight: 900, caps: false, strokeW: 0.12, band: 220, shade: false, clip: { ty: 0.06 }, gold: false, nums: "rainbow", anim: "fade",
      title: { size: 46, y: 110, split: true, accent: "#ffd400", sub: 0 }, list: { size: 46, x: 40, labelX: 104, y0: 300, step: 120, label: 40 } },
    // each name in its number's colour; the clip sits smaller in the middle
    { id: "matched", name: "Matching colours", ref: "https://www.tiktok.com/@stezhofficial/video/7516761839347272974",
      font: "Montserrat", weight: 900, labels: "match", gold: false, shade: false, clip: { zoom: 0.74, ty: 0.14 }, anim: null,
      title: { size: 58, y: 150, split: true, accent: "#ffffff", sub: 0 }, list: { size: 42, x: 50, labelX: 110, y0: 270, step: 54 } },
    // small sentence-case names down the left, a small title on top
    { id: "small-list", name: "Small list", ref: "https://www.tiktok.com/@toppinoymoments/video/7517089806082395400",
      font: "Montserrat", weight: 800, caps: false, strokeW: 0.14, gold: false, anim: "fade",
      title: { size: 56, y: 150, split: true, accent: "#ffffff", sub: 0 }, list: { size: 38, x: 40, labelX: 96, y0: 330, step: 56, label: 36 } },
    // a "(WAIT FOR IT)" line under the title, every number yellow, the list lower down
    { id: "wait-for-it", name: "Wait for it", ref: "https://www.tiktok.com/@top_5best2/video/7537796637368880397",
      font: "Montserrat", weight: 900, caps: false, nums: "#ffd400", gold: false, anim: null,
      title: { size: 56, y: 150, sub: 40, subY: 228 }, list: { size: 48, x: 40, labelX: 104, y0: 560, step: 72, label: 42 } },
    // a small title with one line in yellow and a tiny list in the corner: the clip is the show
    { id: "tiny-list", name: "Tiny list", ref: "https://www.tiktok.com/@toptiercentral/video/7541562657850035478",
      font: "Montserrat", weight: 900, gold: false, anim: null, shade: false, strokeW: 0.14,
      title: { size: 44, y: 140, split: true, accent: "#ffd400", sub: 0 }, list: { size: 34, x: 40, labelX: 86, y0: 250, step: 46 } },
    // a black band on top with the title in white and cyan, white numbers, small sentence-case names
    { id: "cyan-band", name: "Cyan title band", ref: "https://www.tiktok.com/@momentsrank/video/7641225639307054354",
      font: "Montserrat", weight: 900, caps: false, band: 260, shade: false, clip: { ty: 0.08 }, nums: "white", gold: false, anim: null,
      title: { size: 50, y: 122, split: true, accent: "#38d9e8", sub: 0 }, list: { size: 54, x: 50, labelX: 120, y0: 420, step: 100, label: 36 } },
    // the title and list on a dark top half, the clip in the bottom half, numbers written "1:"
    { id: "half-list", name: "List on top half", ref: "https://www.tiktok.com/@thefactsgeek/video/7512524483534671134",
      font: "Oswald", weight: 700, caps: false, sep: ":", band: 880, shade: false, clip: { ty: 0.23 }, nums: "white", gold: false, anim: null,
      title: { size: 54, y: 120, sub: 0, caps: false }, list: { size: 40, x: 120, labelX: 170, y0: 330, step: 92, label: 40 } },
    // made: one line at a time, the number and the name of the moment playing, nothing else
    { id: "one-line", name: "One line", ref: "made",
      font: "Montserrat", weight: 800, caps: false, mode: "one", anim: "fade", shade: false, gold: false,
      title: { on: false }, list: { size: 50, y0: 300 } },
    // made: the title for three seconds, then only small captions and a number tag per moment
    { id: "quiet", name: "Title, then captions", ref: "made",
      font: "Montserrat", weight: 800, caps: false, mode: "one", anim: "fade", shade: false, gold: false, box: true,
      title: { size: 64, y: 300, dur: 3, sub: 0, anim: "fade" }, list: { size: 34, y0: 190 }, cap: "minimal", capY: 0.72 },
    //FORMATS_MORE
  ];

  ET.add({
    id: "rank-moments", name: "Moments countdown (Top 5)", lane: "rank",
    about: "Your best moments, up to five, counted down. A small title and a numbered list sit over your video; each moment's name fills its line the moment you say it, and number 1 comes last in gold.",
    steps: ["Cut your clips into one video and talk over it, naming each moment: number five, number four… down to number one", "Ethlenos listens for each moment you name", "The list fills in as you say each one. You can change any of it after"],
    needs: [
      { id: "one", say: "One video, already cut from your clips, in the order you count down", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Talk over it, naming each moment as it plays: “Number five, the snowboard run…”", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/r01.mp4?v=0.136.0", poster: "next/at/r01.jpg?v=0.136.0",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Moments countdown\". The creator's video plays full screen. A small title sits at the top with a numbered list under it. The creator counts down their top moments, five first and number one last (\"number five ... number four ... number one\"). Each moment's short name fills its line on the word where the creator says it.\n" +
        "JSON to return:\n{\n \"title\": \"the list's name in capitals, max 22 letters, e.g. TOP 5 MOMENTS\",\n \"subtitle\": \"a short tag under it in capitals, max 20 letters, only if the creator says one (e.g. WAIT FOR NUMBER ONE), copied from their words; otherwise empty\",\n" +
        " \"picks\": [{\"name\": \"the moment's name, 2 to 4 words, capitals, max 20 letters\", \"say\": \"the transcript word(s) where the creator names it, copied as written (even misheard)\"}]\n}\n" +
        "RULES: picks in the order spoken (five first, number one last), at most 5. If the creator counts fewer than five, list only those. The title says how many (TOP 3 MOMENTS if there are three). Use only what the creator said; invent nothing. \"say\" is the first word that names the moment itself, not the words \"number five\".\n" +
        (opt.rules ? "The template's maker set these rules for it (follow them where the transcript allows): " + String(opt.rules).slice(0, 300) + "\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    formats: FORMATS,

    async build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      const TI = Object.assign({}, FORMATS[0].title, F.title), LI = Object.assign({}, FORMATS[0].list, F.list);
      if (!A || !Array.isArray(A.picks) || !A.picks.length) throw new Error("No moments were heard. Say “number five…”, name the moment, and count down to number one, then try again.");
      const len = ed.length;
      // when each moment is said, in order: one that can't be found is left out rather than shown at the wrong time
      let from = 0, last = -1;
      const picks = [], given = A.picks.slice(0, 5), total = given.length;
      const BAG = ET.saidBag(words);
      given.forEach((p, oi) => {
        const name = cut(String((p && p.name) || "").replace(/\s+/g, " ").trim().toUpperCase(), 20);
        const i = name ? findSaid(words, p.say, from) : -1;
        if (i < 0 || words[i].s <= last) return;
        const shown = ET.keepSaid(name, words, null, BAG) || cut(saidAt(words, i, p.say).toUpperCase(), 20);
        if (!shown) return;
        picks.push({ name: shown, at: clamp(words[i].s, 0, len - 0.3), n: total - oi });   // its own number, even if another pick was dropped
        from = i + 1; last = words[i].s;
      });
      if (picks.length < 2) throw new Error("Only " + (picks.length ? "one moment" : "no moments") + " could be matched to your words. Name at least two, counting down (number five… number four…), then try again.");
      await fontReady(F.font);

      const k = picks.length, texts = [], overlays = [];
      const st = { font: F.font, weight: F.weight, strokeW: F.strokeW };
      const W = (t, z) => textW(t, z, F);
      // a label as the format writes it: capitals (as the AI gives them) or as a sentence
      const say = (t) => (F.caps ? t : t.charAt(0) + t.slice(1).toLowerCase());
      /* 2026-12-17 (fuzz: "TOP 9275 MOMENTS"): the title holds only the creator's words. Its count is the number they said
         or the real count of the list; any other number, or a word nobody said, and the title is the plain TOP N MOMENTS. */
      const NW = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10" };
      const toks = (t) => norm(String(t || "").replace(/(\d)([a-z])/gi, "$1 $2")).split(" ").filter(Boolean).map((x) => NW[x] || x);
      const heard = new Set(["top", "moments", String(total)]);
      words.forEach((w) => toks(w.w).forEach((x) => heard.add(x)));
      let title = cut(String(A.title || "").replace(/\s+/g, " ").trim().toUpperCase(), 22);
      if (!toks(title).every((x) => heard.has(x) || heard.has(x.replace(/s$/, "")) || heard.has(x + "s"))) title = "";
      title = title || ("TOP " + total + " MOMENTS");
      /* 0.136.0: the tag shows only when the creator says it (it used to default to "(WAIT FOR #1)", words nobody said) */
      const sub0 = String(A.subtitle || "").replace(/\s+/g, " ").trim().toUpperCase().slice(0, 20);
      const sub = sub0 && norm(sub0) && (" " + norm(words.map((w) => w.w).join(" ")) + " ").includes(" " + norm(sub0) + " ") ? sub0 : "";
      const tDur = TI.dur ? Math.min(TI.dur, len) : len;
      // a black band behind the title (the footage moved down under it)
      if (F.band) overlays.push({ canvas: band(F.band), start: 0, dur: len, x: 0.5, y: F.band / FH / 2, scale: 1, name: "title band" });
      // the title and its tag, there from the first frame
      if (TI.on !== false) {
        const tt = TI.caps === false ? say(title) : title, tz = fit(tt, TI.size, FW - 140, F);
        if (TI.split) {
          // two lines: the first words white, the last ones in the accent colour (as the reference writes it)
          const ws = tt.split(" "), cutAt = Math.max(1, Math.ceil(ws.length / 2));
          const l1 = ws.slice(0, cutAt).join(" "), l2 = ws.slice(cutAt).join(" ") || " ";
          const z = Math.min(fit(l1, TI.size, FW - 140, F), fit(l2, TI.size, FW - 140, F));
          texts.push(base(Object.assign({ text: l1, start: 0, dur: tDur, size: px(z), color: WHITE, x: 0.5, y: TI.y / FH }, st, { animIn: TI.anim || null })));
          texts.push(base(Object.assign({ text: l2, start: 0, dur: tDur, size: px(z), color: TI.accent || GOLD, x: 0.5, y: (TI.y + z * 1.05) / FH }, st, { animIn: TI.anim || null })));
        } else texts.push(base(Object.assign({ text: tt, start: 0, dur: tDur, size: px(tz), color: WHITE, x: 0.5, y: TI.y / FH }, st, { strokeW: F.strokeW * 0.8, animIn: TI.anim || null })));
        if (TI.sub && sub) texts.push(base(Object.assign({ text: sub, start: 0, dur: tDur, size: px(TI.sub), color: GOLD, x: 0.5, y: TI.subY / FH }, st, { strokeW: F.strokeW * 0.9, animIn: TI.anim || null })));
      }
      const numCol = (n) => (F.nums === "rainbow" ? NUM[n] : F.nums === "white" ? WHITE : F.nums);
      const labCol = (n) => (n === 1 && F.gold ? GOLD : F.labels === "match" ? NUM[n] : WHITE);
      if (F.mode === "one") {
        // one line at a time: the number and the name of the moment playing, from its word until the next
        picks.forEach((p, i) => {
          const end = i + 1 < picks.length ? picks[i + 1].at : len, line = "#" + p.n + " " + say(p.name);
          const z = fit(line, LI.size, FW - 120, F);
          texts.push(base(Object.assign({ text: line, start: p.at, dur: Math.max(0.5, end - p.at), size: px(z), color: labCol(p.n), x: 0.5, y: LI.y0 / FH,
            animIn: F.anim, animInLen: 0.2 }, st, F.box ? { boxOn: true, boxColor: "#000000", boxOpacity: 0.8, boxRadius: 0.12, strokeW: 0 } : {})));
        });
      } else {
        // the list: the first one said is the highest number. Numerals from the start, labels as said.
        const shown = {};
        picks.forEach((p) => { shown[p.n] = 1; });
        const rowY = (n) => (LI.y0 + (n - 1) * LI.step) / FH;
        for (let n = total; n >= 1; n--) {   // every number is there from the start, a dropped pick leaves its line empty rather than shifting the others
          if (shown[n]) continue;
          texts.push(base(Object.assign({ text: n + F.sep, start: 0, dur: len, size: px(LI.size), color: numCol(n), x: (LI.x + W(n + F.sep, LI.size) / 2) / FW, y: rowY(n) }, st)));
        }
        picks.forEach((p) => {
          const n = p.n, cy = rowY(n);
          const nw = W(n + F.sep, LI.size);
          texts.push(base(Object.assign({ text: n + F.sep, start: 0, dur: len, size: px(LI.size), color: numCol(n), x: (LI.x + nw / 2) / FW, y: cy }, st)));
          const nm = say(p.name), lz = LI.label || LI.size, z = fit(nm, lz, FW * LI.maxRight - LI.labelX, F), w = W(nm, z);
          texts.push(base(Object.assign({ text: nm, start: p.at, dur: Math.max(0.5, len - p.at), size: px(z), color: labCol(n),
            x: (LI.labelX + w / 2) / FW, y: cy, animIn: F.anim, animInLen: 0.2 }, st)));
        });
      }
      // a soft shade at the top so the title and list read on any footage (a picture, one overlay)
      if (F.shade) overlays.push({ canvas: shade(), start: 0, dur: len, x: 0.5, y: 0.31, scale: Math.round(FH * 0.62) / FW, name: "top shade" });
      return {
        clip: Object.assign({}, F.clip),
        texts: texts,
        // a tall picture is sized by its height, so scale is its height over the frame width
        overlays: overlays,
        captions: F.cap ? { style: (o && o.capStyle) || F.cap, y: F.capY } : null,   // most have none: the words are the picks' names
        summary: k + " moments counted down: " + picks.map((p) => p.name).join(", ")
      };
    }
  });
})();
