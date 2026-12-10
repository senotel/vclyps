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
  function textW(text, size) {
    if (!ruler) ruler = document.createElement("canvas").getContext("2d");
    ruler.font = "400 " + size + "px " + STACK;
    return ruler.measureText(text).width + size * 0.06;
  }
  // the largest size (not above `size`, not under 40) at which the text ends inside `maxW`
  function fit(text, size, maxW) {
    let z = size;
    while (z > 40 && textW(text, z) > maxW) z -= 3;
    return z;
  }
  // shorten to `max` letters at a whole word where it can, never mid-word
  function cut(t, max) {
    if (t.length <= max) return t;
    const c = t.slice(0, max), sp = c.lastIndexOf(" ");
    return sp >= 8 ? c.slice(0, sp) : c;
  }
  // wait (briefly) for the heading font, so the widths measured are the ones drawn
  async function fontReady() {
    try { await Promise.race([document.fonts.load('400 56px "Anton"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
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

  ET.add({
    id: "rank-moments", name: "Moments countdown (Top 5)", lane: "rank",
    about: "Your five best moments, counted down. A small title and a numbered list sit over your video; each moment's name fills its line the moment you say it, and number 1 comes last in gold.",
    steps: ["Cut your clips into one video and talk over it, naming each moment: number five, number four… down to number one", "Ethlenos listens for each moment you name", "The list fills in as you say each one. You can change any of it after"],
    needs: [
      { id: "one", say: "One video, already cut from your clips, in the order you count down", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Talk over it, naming each moment as it plays: “Number five, the snowboard run…”", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/r01.mp4", poster: "next/at/r01.jpg",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Moments countdown\". The creator's video plays full screen. A small title sits at the top with a numbered list under it. The creator counts down their top moments, five first and number one last (\"number five ... number four ... number one\"). Each moment's short name fills its line on the word where the creator says it.\n" +
        "JSON to return:\n{\n \"title\": \"the list's name in capitals, max 22 letters, e.g. TOP 5 MOMENTS\",\n \"subtitle\": \"a short tag under it in capitals, max 20 letters, e.g. (WAIT FOR #1)\",\n" +
        " \"picks\": [{\"name\": \"the moment's name, 2 to 4 words, capitals, max 20 letters\", \"say\": \"the transcript word(s) where the creator names it, copied as written (even misheard)\"}]\n}\n" +
        "RULES: picks in the order spoken (five first, number one last), at most 5. If the creator counts fewer than five, list only those. The title says how many (TOP 3 MOMENTS if there are three). Use only what the creator said; invent nothing. \"say\" is the first word that names the moment itself, not the words \"number five\".\n" +
        (opt.rules ? "The template's maker set these rules for it (follow them where the transcript allows): " + String(opt.rules).slice(0, 300) + "\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed) {
      if (!A || !Array.isArray(A.picks) || !A.picks.length) throw new Error("No moments were heard. Say “number five…”, name the moment, and count down to number one, then try again.");
      const len = ed.length;
      // when each moment is said, in order: one that can't be found is left out rather than shown at the wrong time
      let from = 0, last = -1;
      const picks = [], given = A.picks.slice(0, 5), total = given.length;
      given.forEach((p, oi) => {
        const name = cut(String((p && p.name) || "").replace(/\s+/g, " ").trim().toUpperCase(), 20);
        const i = name ? findSaid(words, p.say, from) : -1;
        if (i < 0 || words[i].s <= last) return;
        picks.push({ name: name, at: clamp(words[i].s, 0, len - 0.3), n: total - oi });   // its own number, even if another pick was dropped
        from = i + 1; last = words[i].s;
      });
      if (picks.length < 2) throw new Error("Only " + (picks.length ? "one moment" : "no moments") + " could be matched to your words. Name at least two, counting down (number five… number four…), then try again.");
      await fontReady();

      const k = picks.length, texts = [];
      const title = String(A.title || "").replace(/\s+/g, " ").trim().toUpperCase().slice(0, 22) || ("TOP " + total + " MOMENTS");
      const sub = String(A.subtitle || "").replace(/\s+/g, " ").trim().toUpperCase().slice(0, 20) || "(WAIT FOR #1)";
      // the title and its tag, there from the first frame
      const tz = fit(title, TITLE.size, FW - 140);
      texts.push(base({ text: title, start: 0, dur: len, size: px(tz), color: WHITE, x: 0.5, y: TITLE.y / FH, strokeW: 0.08 }));
      texts.push(base({ text: sub, start: 0, dur: len, size: px(TITLE.sub), color: GOLD, x: 0.5, y: TITLE.subY / FH, strokeW: 0.09 }));
      // the list: the first one said is the highest number. Numerals from the start, labels as said.
      const shown = {};
      picks.forEach((p) => { shown[p.n] = 1; });
      for (let n = total; n >= 1; n--) {   // every number is there from the start, a dropped pick leaves its line empty rather than shifting the others
        if (shown[n]) continue;
        texts.push(base({ text: n + ".", start: 0, dur: len, size: px(L.size), color: NUM[n], x: (L.x + textW(n + ".", L.size) / 2) / FW, y: (L.y0 + (n - 1) * L.step) / FH }));
      }
      picks.forEach((p) => {
        const n = p.n, cy = (L.y0 + (n - 1) * L.step) / FH;
        const nw = textW(n + ".", L.size);
        texts.push(base({ text: n + ".", start: 0, dur: len, size: px(L.size), color: NUM[n], x: (L.x + nw / 2) / FW, y: cy }));
        const z = fit(p.name, L.size, FW * L.maxRight - L.labelX), w = textW(p.name, z);
        texts.push(base({ text: p.name, start: p.at, dur: Math.max(0.5, len - p.at), size: px(z), color: n === 1 ? GOLD : WHITE,
          x: (L.labelX + w / 2) / FW, y: cy, animIn: "left", animInLen: 0.2 }));
      });
      return {
        clip: {},
        texts: texts,
        // a tall picture is sized by its height, so scale is its height over the frame width
        overlays: [{ canvas: shade(), start: 0, dur: len, x: 0.5, y: 0.31, scale: Math.round(FH * 0.62) / FW, name: "top shade" }],
        captions: null,   // the design has none: the words are the picks' names
        summary: k + " moments counted down: " + picks.map((p) => p.name).join(", ")
      };
    }
  });
})();
