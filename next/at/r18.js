/* ═══════════════════════════════════════════════════════════
   next/at/r18.js: Local tour (Ranking every ___ in my town)   id "rank-local-tour"
   A ranking format built from real "I've been to every coffee shop in my town" videos (ethlenos-dev, NO UPLOAD/autotemplate, R18).
   Your own footage of the places fills the screen. One small white label with the topic stays at the top the whole video.
   Then it counts down, one place at a time, best last: each place gets one small chip at the lower left (rank badge, its
   name, one short line, and its score when you say it). The best place is gold. The last seconds show one small
   "save this list" pill. No map, no bars, no tables.
   Everything is the editor's own texts (plus one soft shade), so it can all be changed by hand.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const ET = window.EthAutoTemplates;
  if (!ET) return;
  const clamp = ET.clamp;
  // where a phrase is said; "number four" also matches when the speech model wrote "number 4" (and the other way round)
  const NUMS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  function findSaid(words, phrase, from) {
    let i = ET._findSaid(words, phrase, from);
    if (i >= 0 || !phrase) return i;
    const asDigit = String(phrase).replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten)\b/gi, (m) => NUMS.indexOf(m.toLowerCase()));
    const asWord = String(phrase).replace(/\b(\d+)\b/g, (m) => NUMS[+m] || m);
    if (asDigit !== phrase) i = ET._findSaid(words, asDigit, from);
    if (i < 0 && asWord !== phrase) i = ET._findSaid(words, asWord, from);
    return i;
  }

  // sizes are given as pixels on a 1080 x 1920 frame, then turned into the editor's text sizes
  const FW = 1080, FH = 1920, REF = 420;
  const px = (p) => (p / FH) * REF;
  const GOLD = "#ffc928", WHITE = "#ffffff", INK = "#141418";
  const FONT = "Anton", STACK = '"Anton", "Noto Sans", system-ui, sans-serif';
  const PAD = 56, BADGE_R = 46;
  const TOPIC_CY = 250, TOPIC_SIZE = 44;
  const CHIP_CY = 1570, NOTE_CY = 1676, CTA_CY = 1590;
  const MIN_PICKS = 2, MAX_PICKS = 6;

  let ruler = null;
  // the width in pixels (on a 1080 wide frame) one line of text takes
  function textW(text, size) {
    if (!ruler) ruler = document.createElement("canvas").getContext("2d");
    ruler.font = "400 " + size + "px " + STACK;
    return ruler.measureText(text).width + size * 0.06;
  }
  // the largest size (not above `size`, not under `min`) at which the text ends inside `maxW`
  function fit(text, size, maxW, min) {
    let z = size;
    while (z > (min || 40) && textW(text, z) > maxW) z -= 2;
    return z;
  }
  async function fontReady() {
    try { await Promise.race([document.fonts.load('400 56px "Anton"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  }
  // capitals, at most n letters; a longer text is cut after its last whole word, never in the middle of one
  // a score as the chip shows it: "7/10" from "seven out of ten" / "7 out of 10" / "7/10"; anything that is not a score is left out (never cut short)
  const scoreOf = (s) => {
    s = String(s || "").toLowerCase().replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten)\b/g, (m) => NUMS.indexOf(m));
    const m = s.match(/(\d+(?:[.,]\d)?)\s*(?:\/|out of)\s*(\d+)/) || s.match(/^\s*(\d+(?:[.,]\d)?)\s*$/);
    return m ? (m[2] ? m[1].replace(",", ".") + "/" + m[2] : m[1].replace(",", ".")).slice(0, 6) : "";
  };
  const clean = (s, n) => {
    s = String(s || "").replace(/\s+/g, " ").trim().toUpperCase();
    if (s.length <= n) return s;
    const cut = s.slice(0, n + 1), sp = cut.lastIndexOf(" ");
    return (sp >= Math.floor(n / 2) ? cut.slice(0, sp) : s.slice(0, n)).replace(/[\s·,;:\-–]+$/, "");
  };

  // a soft dark shade over the lowest third, so the chip and captions read on any footage (one picture)
  function shade() {
    const h = Math.round(FH * 0.38), cv = document.createElement("canvas"); cv.width = FW; cv.height = h;
    const g = cv.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 10; i++) grad.addColorStop(i / 10, "rgba(0,0,0," + (0.5 * Math.pow(i / 10, 1.2)).toFixed(3) + ")");
    g.fillStyle = grad; g.fillRect(0, 0, FW, h);
    return cv;
  }

  const base = (o) => Object.assign({ font: FONT, weight: 400, shadow: false, strokeColor: "#000000", strokeW: 0.08, animIn: null }, o);

  ET.add({
    id: "rank-local-tour", name: "Local tour (every ___ in my town)", lane: "rank",
    about: "Rank every coffee shop, pizzeria or park in your town. Your footage of each place fills the screen; a small chip names each one with a short line and its score, and the best comes last in gold.",
    steps: ["Say what you are ranking, then name each place from last to first with one short line and a score", "Ethlenos listens for each place, its line and its score", "A small chip shows each place as you say it, the best in gold. You can change any of it after"],
    needs: [
      { id: "one", say: "One video: your footage of the places with your voice-over, in one go", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Open with what you are ranking (“I've been to every coffee shop in my town, here are my top four”), then for each place say “number four”, its name, one short line and a score like “seven out of ten”. 2 to 6 places, last place first. Say “save this list” at the end if you want that line shown", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/r18.mp4", poster: "next/at/r18.jpg",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Local tour\". The creator's footage plays full screen. They open by saying what they ranked (\"I've been to every coffee shop in my town, here are my top four\"), shown as one small white label at the top the whole video. Then they count down 2 to 6 places, best last, each with its rank (\"number three\"), its name, one short line and often a score (\"eight out of ten\"). Each place gets a small chip at the lower left: rank badge, name (when said), the short line (when said) and the score (on the word where it is said). The last place is the winner, in gold. If they end by asking people to save the list, a small \"save this list\" pill shows then.\n" +
        "JSON to return:\n{\n \"topic\": \"the label, capitals, max 38 letters, from what they said they ranked, e.g. EVERY COFFEE SHOP IN MY TOWN, RANKED\",\n" +
        " \"picks\": [{\"name\": \"the place's name, capitals, max 14 letters\", \"intro\": \"the transcript word(s) where its rank is said, copied as written, e.g. number three\", \"say\": \"the transcript word(s) where its name is said, copied as written (even misheard)\", \"note\": \"ONE short line, capitals, max 34 letters, only from what they said about it (the area, or what it is good for), may be empty\", \"noteSay\": \"the transcript word(s) where that line starts, copied as written\", \"score\": \"the score as they said it, e.g. 8/10, max 6 letters, empty if they gave none\", \"scoreSay\": \"the transcript word(s) where the score is said, copied as written\"}],\n" +
        " \"cta\": {\"text\": \"SAVE THIS LIST, max 18 letters, in capitals\", \"say\": \"the transcript word where they ask people to save, copied as written\"},   // leave out if they never ask\n" +
        " \"captionStyle\": \"one of the caption styles\"\n}\n" +
        "RULES: picks in the order spoken (last place first), at most " + MAX_PICKS + ". Use only places, lines and scores the creator actually said; never invent a score, a name or a claim. A place with no spoken name is left out.\n" +
        "Caption styles: " + Object.keys(ET.CAPS).map((k) => k + " (" + ET.CAPS[k] + ")").join("; ") + ".\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.rules ? "The template's maker set these rules for it (follow them where the transcript allows): " + String(opt.rules).slice(0, 300) + "\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    async build(A, words, ed) {
      if (!A || !Array.isArray(A.picks) || !A.picks.length) throw new Error("No places were heard. Say what you are ranking, then name each place (“number four, Fernwood”) with a short line and a score, then try again.");
      const len = ed.length;
      // where each place is named, in order; one that can't be matched is left out
      let from = 0, cutShort = false;
      const picks = [];
      A.picks.slice(0, MAX_PICKS).forEach((p) => {
        const name = clean(p && p.name, 16);
        if (!name) return;
        const ni = findSaid(words, p.say, from), ii = p.intro ? findSaid(words, p.intro, from) : -1;
        if (ni < 0 && ii < 0) return;
        const ref = ni >= 0 ? ni : ii;
        // the badge shows on the rank words; the name on the name; both never before they are said
        const t0 = clamp(words[ii >= 0 && ii <= ref ? ii : ref].s - 0.05, 0, len - 0.5);
        const tn = clamp(Math.max(t0, words[ref].s - 0.05), t0, len - 0.4);
        let note = clean(p.note, 42), tl = -1;
        if (note) {
          const li = p.noteSay ? findSaid(words, p.noteSay, ref) : -1;
          if (li >= 0 && words[li].s - words[ref].s < 12) tl = Math.max(tn, words[li].s - 0.05); else note = "";
        }
        let score = scoreOf(p.score), ts = -1;
        if (score) {
          const si = p.scoreSay ? findSaid(words, p.scoreSay, ref) : -1;
          if (si >= 0 && words[si].s - words[ref].s < 20) ts = Math.max(tn, words[si].s - 0.05); else score = "";
        }
        if (t0 > len - 0.6 || tn > len - 0.6) { cutShort = true; return; }   // said after the footage ends: never shown at a wrong time
        if (ts > len - 0.4) { score = ""; ts = -1; }
        if (tl > len - 0.4) { note = ""; tl = -1; }
        // the rank as spoken ("number four"), so a place that is left out never renumbers the others
        let said = 0;
        if (ii >= 0) for (let q = ii; q < Math.min(words.length, ii + 3) && !said; q++) {
          const w = String(words[q].w).toLowerCase().replace(/[^a-z0-9]/g, ""), k = /^\d+$/.test(w) ? +w : NUMS.indexOf(w);
          if (k >= 1 && k <= 10) said = k;
        }
        picks.push({ name: name, note: note, score: score, t0: t0, tn: tn, tl: tl, ts: ts, said: said });
        from = ref + 1;
      });
      if (cutShort) throw new Error("Your video ends before the last places are said, so the countdown would stop short of number one. Use footage that runs to the end of what you say, then try again.");
      if (picks.length < MIN_PICKS) throw new Error("Only " + (picks.length ? "one place" : "nothing") + " could be matched to your words. Name at least two places, each after “number …”, then try again.");
      await fontReady();

      const n = picks.length;
      // ranks: as spoken when every place said its number, counting down, one each; else counted down from the number of places
      const spoken = picks.every((p, k) => p.said && (k === 0 || p.said < picks[k - 1].said));
      picks.forEach((p, k) => { p.rank = spoken ? p.said : n - k; });
      const win = picks[n - 1];
      // the save line, only when it is said after the last place is named
      let cta = null;
      if (A.cta && A.cta.say) {
        const ci = findSaid(words, A.cta.say, 0);
        if (ci >= 0 && words[ci].s > win.tn + 1) cta = { t: Math.max(win.tn + 0.5, words[ci].s - 0.1), text: clean(A.cta.text, 18) || "SAVE THIS LIST" };
      }
      picks.forEach((p, k) => { p.end = k + 1 < n ? Math.max(p.tn + 0.5, picks[k + 1].t0 - 0.05) : (cta ? cta.t : len); });

      const texts = [];
      // 1) the topic label, one small white pill near the top, from the first words to the end, never moves
      const topic = clean(A.topic, 44);
      if (topic) {
        const ti = A.topicSay ? findSaid(words, A.topicSay, 0) : -1;
        const z = fit(topic, TOPIC_SIZE, FW - 2 * PAD - 100, 30);
        texts.push(base({ text: topic, start: ti >= 0 ? Math.max(0, words[ti].s - 0.05) : 0, dur: len, size: px(z), color: INK, x: 0.5, y: TOPIC_CY / FH, strokeW: 0,
          boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 1, animIn: "pop", animInLen: 0.2 }));
      }

      // 2) one chip per place, lower left: [rank] NAME  score / one short line. Each part shows when it is said.
      picks.forEach((p) => {
        const gold = p === win, col = gold ? GOLD : WHITE, cy = CHIP_CY / FH;
        texts.push(base({ text: String(p.rank), start: p.t0, dur: Math.max(0.5, p.end - p.t0), size: px(58), color: INK, strokeW: 0, x: (PAD + BADGE_R) / FW, y: cy,
          boxOn: true, boxColor: col, boxOpacity: 1, boxRadius: 1, animIn: "pop", animInLen: 0.2 }));
        const nameX = PAD + 2 * BADGE_R + 24;
        const nz = fit(p.name, 86, 520, 44), nw = textW(p.name, nz);
        texts.push(base({ text: p.name, start: p.tn, dur: Math.max(0.5, p.end - p.tn), size: px(nz), color: col, strokeW: 0.08, x: (nameX + nw / 2) / FW, y: cy, animIn: "pop", animInLen: 0.2 }));
        if (p.score && p.ts >= 0) {
          const sz = fit(p.score, 96, FW - PAD - 20 - (nameX + nw + 36), 56), sw = textW(p.score, sz);
          texts.push(base({ text: p.score, start: p.ts, dur: Math.max(0.5, p.end - p.ts), size: px(sz), color: col, strokeW: 0.07, x: (nameX + nw + 36 + sw / 2) / FW, y: (CHIP_CY + 2) / FH, animIn: "pop", animInLen: 0.25 }));
        }
        if (p.note && p.tl >= 0) {
          const fz = fit(p.note, 44, FW - 2 * PAD - 80, 30), fw = textW(p.note, fz);
          texts.push(base({ text: p.note, start: p.tl, dur: Math.max(0.5, p.end - p.tl), size: px(fz), color: "#ebebeb", strokeW: 0.09, x: (PAD + 8 + fw / 2) / FW, y: NOTE_CY / FH, animIn: "fade", animInLen: 0.2 }));
        }
      });

      // 3) the save line: one small white pill that takes the chip's place for the last seconds
      if (cta && cta.t < len - 0.5) {
        const z = fit(cta.text, 52, FW - 2 * PAD - 100, 30), w = textW(cta.text, z) + 90;
        texts.push(base({ text: cta.text, start: cta.t, dur: len - cta.t, size: px(z), color: INK, strokeW: 0, x: (PAD + w / 2) / FW, y: CTA_CY / FH,
          boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 1, animIn: "pop", animInLen: 0.25 }));
      }

      // sounds: a pop as a place is named, a ding as its score lands; the winner gets an impact and a ta-da
      const sfx = [], has = (nm) => ed.hasSound(nm);
      picks.forEach((p) => {
        if (has("pop")) sfx.push({ name: "pop", start: p.tn + 0.05, gain: 0.7, why: p.name + " is named" });
        if (p.ts < 0) return;
        if (p === win) {
          if (has("impact")) sfx.push({ name: "impact", start: p.ts + 0.05, gain: 0.7, why: p.name + " is the best" });
          if (has("tada")) sfx.push({ name: "tada", start: p.ts + 0.15, gain: 0.6, why: "the winner" });
        } else if (has("ding")) sfx.push({ name: "ding", start: p.ts + 0.05, gain: 0.6, why: p.name + "'s score lands" });
      });

      return {
        clip: {},
        texts: texts,
        // a wide picture is sized by its width, so scale is its width over the frame width (1); it sits on the lowest third
        overlays: [{ canvas: shade(), start: 0, dur: len, x: 0.5, y: 1 - 0.19, scale: 1, name: "bottom shade" }],
        sfx: sfx,
        captions: { style: ET.CAPS[A.captionStyle] ? A.captionStyle : "punch", y: 0.69 },
        summary: n + " places counted down, best " + win.name + (cta ? ", ending on a save line" : "")
      };
    }
  });
})();
