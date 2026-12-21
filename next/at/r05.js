/* ═══════════════════════════════════════════════════════════
   next/at/r05.js: the Auto template "Bracket" (ranking format R05)
   Made from real bracket videos (ethlenos-dev NO UPLOAD/autotemplate, examples/rank2/R05-bracket).

   One video. The creator says each matchup ("burger versus pizza") and then the pick. The footage fills the
   whole frame; the only graphics are one yellow headline at the start, each contender's name when it is said
   (the first at the top, the second halfway down, with a thin line between them), the pick's name moving up
   as the other fades, and WINNER! with the name at the end. Texts and keyframes only, so all of it can be
   changed by hand afterwards.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm, clamp = T.clamp;
  const findSaid = T._findSaid;
  // 2026-12-21: a text cut short ends at a word, never inside one (no trailing "and a"); the AI's emoji are dropped (nobody typed them)
  const cutW = (s, n) => { s = String(s || "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim(); if (s.length <= n) return s; const c = s.lastIndexOf(" ", n); return (c > n * 0.4 ? s.slice(0, c) : s.slice(0, n)).replace(/(?:[\s,;:&-]+|\s(?:and|or|a|an|the|of|with|to|in|on|for))+$/i, ""); };
  // the words as said from word i on, as many as the phrase has, without their punctuation
  const saidRun = (words, i, phrase) => { const n = Math.max(1, norm(phrase).split(" ").filter(Boolean).length); return words.slice(i, i + n).map((w) => String(w.w).replace(/^[^\p{L}\p{N}$]+|[^\p{L}\p{N}%+]+$/gu, "")).filter(Boolean).join(" "); };

  const GOLD = "#ffc933";
  const FONT = "Anton";
  // how wide each capital is in Anton, in em (measured), so a text can sit against the left edge
  const ADV = { A: 0.485, B: 0.479, C: 0.474, D: 0.493, E: 0.412, F: 0.399, G: 0.485, H: 0.499, I: 0.227, J: 0.466, K: 0.472, L: 0.398, M: 0.746,
    N: 0.498, O: 0.486, P: 0.472, Q: 0.494, R: 0.477, S: 0.461, T: 0.395, U: 0.474, V: 0.469, W: 0.712, X: 0.484, Y: 0.446, Z: 0.41, " ": 0.234, "!": 0.229, "?": 0.492 };
  const emWidth = (s) => String(s).toUpperCase().split("").reduce((n, c) => n + (ADV[c] != null ? ADV[c] : 0.5), 0);
  const FRAME = 16 / 9;   // the frame is 9:16: a text's height in frame widths
  const PXU = 1920 / 420; // pixels on the 1080 x 1920 frame per text size unit

  /* a text pushed against the left edge: it is centred on x, so x is the edge plus half the text's width.
     size is in the app's text units (size / 420 of the frame's height); it shrinks until the line fits. */
  function leftText(txt, size, edge, o) {
    const s = String(txt).toUpperCase();
    let z = size; const wOf = (q) => emWidth(s) * q / 420 * FRAME;
    while (z > 10 && wOf(z) > 0.86) z -= 1;
    return Object.assign({ text: s, size: z, x: edge + wOf(z) / 2, color: "#ffffff", font: FONT, weight: 400, align: "left", upper: true,
      strokeColor: "#000000", strokeW: 0.064, shadow: false }, o);
  }

  // a soft dark shade down from the top, so white and yellow words read on any footage
  function shade(w, h, a) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "rgba(0,0,0," + a + ")"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    return cv;
  }
  // the thin line between the two contenders
  function seam() {
    const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 6;
    const g = cv.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1080, 6);
    return cv;
  }

  /* 0.128.0 formats: more looks of the same video, each copied from one real bracket video (or made plain).
     FORMATS[0] is the look this template always had. Sizes are pixels on the 1080 x 1920 frame.
     hook:   left = yellow lines top-left / center = two big lines at the chest / top = a small plain title at the top /
             band = one white line at the top, until the first matchup / none
     pair:   stack = A at the top, B halfway down, a thin line between (the first look) / or = two white cards side by
             side with a small round OR / vs = the two names side by side with a black round VS / small = the two
             names small and plain, side by side / label = a small dark label with both names, then "A beats B" /
             none = nothing for the matchups (captions carry them)
     y:      where the pair sits; win: left = WINNER! top-left (first look) / center = WINNER! and the name at the chest /
             card = a white card above the head / small = one small line "Winner: X"; shade = the soft top shade;
             ding = a ding on each pick; cap / capY = the caption style (null keeps the captions as they are) */
  const SANS = "Outfit";
  const FORMATS = [
    { id: "classic", name: "Names top and middle", ref: "https://www.tiktok.com/@themakeshiftproject/video/7425288219962477855",
      hook: "left", pair: "stack", win: "left", shade: true, ding: true, cap: null },
    { id: "or-cards", name: "Or cards", ref: "https://www.tiktok.com/@louislevanti/video/7226812960348392746",
      hook: "top", pair: "or", y: 250, win: "card", shade: false, ding: true, cap: "minimal", capY: 0.72 },
    { id: "vs-badge", name: "VS in the middle", ref: "https://www.tiktok.com/@themakeshiftproject/video/7478450772045303071",
      hook: "band", pair: "vs", y: 1250, win: "center", shade: false, ding: true, cap: "classic", capY: 0.3 },
    { id: "big-title", name: "Big title only", ref: "https://www.tiktok.com/@capsoffpodcast/video/7490660492646550815",
      hook: "center", pair: "none", win: "center", shade: false, ding: false, cap: "classic", capY: 0.72 },
    { id: "captions-only", name: "Captions only", ref: "https://www.tiktok.com/@opeyemifamakin/video/7480902453165067526",
      hook: "none", pair: "none", win: "small", shade: false, ding: false, cap: "classic", capY: 0.7 },
    { id: "winner-only", name: "Just the winner", ref: "https://www.tiktok.com/@games4two/video/7586492457043381518",
      hook: "none", pair: "none", win: "center", shade: false, ding: false, cap: "minimal", capY: 0.74 },
    { id: "beats-label", name: "Beats label", ref: "https://www.tiktok.com/@eater/video/7486182036349226286",
      hook: "top", pair: "label", y: 960, win: "small", shade: false, ding: false, cap: "minimal", capY: 0.74 },
    { id: "small-pair", name: "Small pair", ref: "https://www.tiktok.com/@unkleeats/video/7234568772068052250",
      hook: "top", pair: "small", y: 330, win: "card", shade: false, ding: false, cap: "minimal", capY: 0.74 },
    { id: "split-vs", name: "VS at the chest", ref: "https://www.tiktok.com/@themakeshiftproject/video/7190164745209531694",
      hook: "none", pair: "vs", y: 960, win: "center", shade: false, ding: true, cap: "classic", capY: 0.72 },
    { id: "or-filter", name: "Or above head", ref: "https://www.tiktok.com/@foodwithasb/video/7373344910642089248",
      hook: "none", pair: "or", y: 330, win: "card", shade: false, ding: false, cap: "classic", capY: 0.74 },
    { id: "low-pair", name: "Lower names", ref: "made",
      hook: "top", pair: "small", y: 1270, win: "small", shade: false, ding: false, cap: "minimal", capY: 0.35 }
  ];
  T.add({
    id: "rank-bracket", name: "Bracket", lane: "rank",
    about: "Eight things in a knockout. Say each matchup and pick the winner: the names show as you say them, the pick moves up, and one WINNER! ends it.",
    steps: ["You say each matchup out loud and pick a winner", "Ethlenos listens for the two names and the pick", "The names, the picks and WINNER! show up as you say them. You can change any of it after"],
    needs: [
      { id: "one", say: "One video, already cut or you talking", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say each matchup out loud, like \"burger versus pizza\", then say the winner. Eight things make seven matchups", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    formats: FORMATS,
    tokens: 5,
    preview: "next/at/r05.mp4", poster: "next/at/r05.jpg",

    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Bracket\". The creator's video fills the screen. They run a knockout: they say two things (\"burger versus pizza\") and then pick one. The name of each contender shows on screen when it is said, the pick's name stays and the other one fades, and at the end WINNER! shows with the last winner's name. The creator may say round names (round one, semifinals, the final) and short reasons: those are not matchups, leave them out.\n" +
        "JSON to return:\n{\n \"hook\": [\"line 1\", \"line 2\"],  // the headline over the start, the question the creator asks, 1 or 2 short lines, max 14 letters each, as the creator would say it (\"BEST SNACK\", \"OF ALL TIME?\")\n" +
        " \"matches\": [{\"a\": {\"name\": \"as it should read on screen, max 16 letters\", \"say\": \"the transcript word(s) where it is named in this matchup, copied as written (even misheard)\"}, \"b\": {\"name\": \"...\", \"say\": \"...\"}, \"winner\": \"a or b\", \"pick\": \"the transcript word(s) where the creator says the pick, copied as written; empty if they only give a reason\"}],  // in spoken order, every matchup, first round to the final\n" +
        " \"champion\": \"the transcript word(s) where the creator announces the final winner (winner, champion, wins it all)\",\n" +
        " \"captionStyle\": \"one of the caption styles\"\n}\n" +
        "Each matchup is A said first, then B said right after. The winner is the one the creator picks next. A thing that wins moves on and is named again in a later matchup. Never invent a matchup that was not said.\n" +
        "Caption styles: " + Object.keys(T.CAPS).map((k) => k + " (" + T.CAPS[k] + ")").join("; ") + ". Quiet ones (classic, minimal) suit this template.\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },

    build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      if (!A || !Array.isArray(A.matches) || !A.matches.length) throw new Error("No matchups were heard. Say each one out loud, like \"burger versus pizza\", then say the winner, and try again.");
      const len = ed.length;
      const BAG = T.saidBag(words);   // 2026-12-21: every AI-worded text on screen must be said (T.keepSaid), else the said words or nothing
      const find = (say, name, from) => {
        let i = say ? findSaid(words, say, from) : -1;
        if (i < 0 && name) i = findSaid(words, name, from);
        return i;
      };
      // a contender's name on screen: the AI's wording when all of it was said, else the words said at i
      const shown = (raw, side, i) => cutW(T.keepSaid(cutW(raw, 16), words, null, BAG) || T.keepSaid(saidRun(words, i, (side.say && findSaid(words, side.say, i) === i) ? side.say : raw), words, null, BAG).replace(/^\p{Ll}/u, (c) => c.toUpperCase()), 16);
      // where each matchup is said: A, then B, then the pick (the next time the winner is named, close to B; else right after B)
      let cur = 0; const M = [];
      A.matches.forEach((m) => {
        if (!m || !m.a || !m.b) return;
        const ra = String(m.a.name || m.a.say || "").trim(), rb = String(m.b.name || m.b.say || "").trim();
        if (!ra || !rb) return;
        const ia = find(m.a.say, ra, cur); if (ia < 0) return;
        const ib = find(m.b.say, rb, ia + 1); if (ib < 0) return;
        const an = shown(ra, m.a, ia), bn = shown(rb, m.b, ib);
        if (!an || !bn) return;
        const bEnd = words[ib].e || words[ib].s + 0.3;
        const side = String(m.winner || "").toLowerCase() === "b" || (norm(m.winner) === norm(rb) || norm(m.winner) === norm(bn)) ? "b" : "a";
        const win = side === "b" ? m.b : m.a, wn = side === "b" ? bn : an;
        let iw = find(m.pick || win.say, wn, ib + 1);
        if (iw >= 0 && words[iw].s - bEnd > 2) iw = -1;
        const tW = iw >= 0 ? words[iw].s : bEnd + 0.45;
        cur = iw >= 0 ? iw + 1 : ib + 1;
        M.push({ a: an, b: bn, side: side, win: wn, tA: Math.max(0, words[ia].s - 0.05), tB: Math.max(0, words[ib].s - 0.05), tW: clamp(tW, words[ib].s + 0.3, len - 0.3) });
      });
      if (M.length < 3) throw new Error(M.length ? "Only " + M.length + " matchup" + (M.length === 1 ? "" : "s") + " could be matched to what you said. A bracket needs at least 3. Say each pair clearly (\"burger versus pizza\"), then the winner, and try again." : "The matchups didn't match what you said. Say each pair clearly (\"burger versus pizza\"), then the winner, and try again.");

      // the crown: when the last winner is announced
      let ic = A.champion ? findSaid(words, A.champion, 0) : -1;
      if (ic < 0 || words[ic].s <= M[M.length - 1].tW) {      // the AI's words did not match: look for the announcement itself, right after the last pick
        ic = words.findIndex((w) => w.s > M[M.length - 1].tW && w.s < M[M.length - 1].tW + 5 && /^(winner|winners|champion|champ|champs)$/.test(norm(w.w)));
      }
      const last = M[M.length - 1];
      const said = ic >= 0 && words[ic].s > last.tW;
      let tC = said ? words[ic].s : last.tW + 1.2;
      // when the creator really says it, show it then, never earlier (even if the clip ends soon after); a guessed time keeps a 1.2 s hold
      tC = clamp(tC, last.tW + 0.5, Math.max(last.tW + 0.5, said ? len - 0.5 : len - 1.2));

      const texts = [], overlays = [], sfx = [];
      const champ = last.win;
      const sans = (o) => Object.assign({ font: SANS, weight: 700, color: "#ffffff", strokeColor: "#000000", strokeW: 0.04, shadow: true, shOpacity: 0.6, shBlur: 0.2, x: 0.5, animIn: "fade", animInLen: 0.2 }, o);
      // a name's size so it fits in `w` pixels (roughly 0.6 of the size per letter)
      const fitPx = (s, px, w) => Math.max(28, Math.min(px, w / (0.6 * Math.max(1, String(s).length))));
      const hook = (Array.isArray(A.hook) ? A.hook : A.hook ? [A.hook] : []).map((s) => T.keepSaid(cutW(s, 16), words, null, BAG)).filter(Boolean).slice(0, 2);   // only said lines (2026-12-21)
      const hookEnd = Math.min(M[0].tA, tC);
      const hookLen = Math.max(1.2, hookEnd);

      // the headline, until the first matchup begins
      if (F.hook === "left") hook.forEach((line, k) => texts.push(leftText(line, 27, 60 / 1080, { start: 0, dur: Math.min(hookLen, len), y: (250 + 140 * k) / 1920, strokeW: 0.056,
        color: GOLD, animIn: "fade", animInLen: 0.3, animOut: "fade", animOutLen: 0.2 })));
      else if (F.hook === "center" && hook.length) hook.forEach((line, k) => texts.push({ text: line.toUpperCase(), start: 0, dur: Math.min(Math.max(2.5, hookLen), len), size: fitPx(line, 150, 940) / PXU,
        x: 0.5, y: (820 + 150 * k) / 1920, color: k ? "#ffffff" : GOLD, font: FONT, weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.07, shadow: false, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 }));
      else if (F.hook === "top" && hook.length) texts.push(sans({ text: hook.join(" "), start: 0, dur: Math.min(Math.max(2, hookLen), len), size: 46 / PXU, y: 150 / 1920, animOut: "fade", animOutLen: 0.2 }));
      else if (F.hook === "band" && hook.length) texts.push({ text: hook.join(" ").toUpperCase(), start: 0, dur: Math.min(Math.max(2, hookLen), len), size: fitPx(hook.join(" "), 92, 980) / PXU, x: 0.5, y: 200 / 1920,
        color: "#ffffff", font: FONT, weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.07, shadow: false, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 });

      const yA = 0.125, yB = 0.536;                     // the first look: the two name rows, near the top and halfway down
      // 2026-12-14: the top row was at 3.6% (under the phone's status bar and the feed's top tabs); now 12.5%, inside the top shade
      const name = (txt, start, end, y, o) => leftText(txt, 17, 50 / 1080, Object.assign({ start: start, dur: Math.max(0.3, end - start), y: y, animIn: "fade", animInLen: 0.2 }, o));
      const PY = (F.y || 300) / 1920;
      M.forEach((m, i) => {
        const end = i < M.length - 1 ? Math.max(M[i + 1].tA, m.tW + 0.4) : tC;   // the pick holds until the next matchup (or the crown)
        const aWins = m.side === "a";
        const fade = { animOut: "fade", animOutLen: 0.3 };
        if (F.pair === "stack") {
          // A: top row. It stays if it wins, fades if it loses
          texts.push(name(m.a, m.tA, aWins ? end : m.tW + 0.3, yA, aWins ? {} : fade));
          // B: halfway down. If it wins it moves up to the top row, if it loses it fades
          const dB = m.tW - m.tB;
          texts.push(name(m.b, m.tB, aWins ? m.tW + 0.3 : end, yB, aWins ? fade : {
            kf: { y: [[0, yB, "linear"], [dB, yB, "in"], [dB + 0.3, yA, "out"]] } }));
          // the line between the two, until the pick
          overlays.push({ canvas: seam(), start: m.tB, dur: Math.max(0.3, m.tW - m.tB), x: 0.5, y: 0.5, scale: 1, name: "match line " + (i + 1) });
        } else if (F.pair === "or" || F.pair === "vs" || F.pair === "small") {
          // side by side: A on the left when said, B on the right, a small badge between; the loser fades on the pick
          const card = F.pair === "or", small = F.pair === "small";
          const look = (txt) => card ? { text: txt, font: SANS, weight: 800, color: "#111111", size: fitPx(txt, 62, 340) / PXU, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.25, strokeW: 0, shadow: false }
            : small ? sans({ text: txt, size: fitPx(txt, 50, 380) / PXU })
            : { text: txt.toUpperCase(), font: FONT, weight: 400, upper: true, color: "#ffffff", size: fitPx(txt, 96, 330) / PXU, strokeColor: "#000000", strokeW: 0.07, shadow: false };
          const keepEnd = Math.min(end, m.tW + 1.6);   // the pick stays a moment, then the frame is clear again
          texts.push(Object.assign(look(m.a), { start: m.tA, dur: Math.max(0.3, (aWins ? keepEnd : m.tW + 0.3) - m.tA), x: 0.25, y: PY, animIn: "fade", animInLen: 0.2 }, fade));
          texts.push(Object.assign(look(m.b), { start: m.tB, dur: Math.max(0.3, (aWins ? m.tW + 0.3 : keepEnd) - m.tB), x: 0.75, y: PY, animIn: "fade", animInLen: 0.2 }, fade));
          if (!small) texts.push({ text: card ? "OR" : "VS", start: m.tA, dur: Math.max(0.3, m.tW + 0.3 - m.tA), x: 0.5, y: PY, size: (card ? 40 : 54) / PXU, font: SANS, weight: 900,
            color: "#ffffff", boxOn: true, boxColor: card ? "#e8365d" : "#000000", boxOpacity: 1, boxRadius: 1, strokeW: 0, shadow: false, animIn: "pop", animInLen: 0.2, animOut: "fade", animOutLen: 0.2 });
          else texts.push(sans({ text: "or", start: m.tB, dur: Math.max(0.3, m.tW + 0.3 - m.tB), size: 40 / PXU, y: PY, weight: 500, animOut: "fade", animOutLen: 0.2 }));
        } else if (F.pair === "label") {
          // a small dark label: the two names as they are said, then one line, "A beats B"
          const lab = (txt, o) => Object.assign({ text: txt, font: SANS, weight: 600, color: "#ffffff", size: 40 / PXU, x: 0.5, boxOn: true, boxColor: "#111111", boxOpacity: 0.85, boxRadius: 0.2,
            strokeW: 0, shadow: false, animIn: "fade", animInLen: 0.15 }, o);
          texts.push(lab(m.a, { start: m.tA, dur: Math.max(0.3, m.tW - m.tA), y: PY - 0.027 }));
          texts.push(lab(m.b, { start: m.tB, dur: Math.max(0.3, m.tW - m.tB), y: PY + 0.027 }));
          const lose = aWins ? m.b : m.a, bEnd = Math.min(end, m.tW + 2.2);
          if (bEnd - m.tW > 0.4) texts.push(lab(m.win + " beats " + lose, { start: m.tW, dur: bEnd - m.tW, y: PY, animOut: "fade", animOutLen: 0.2 }));
        }
        if (F.ding) sfx.push({ name: "ding", start: Math.max(0, m.tW - 0.02), gain: F.pair === "stack" ? 0.5 : 0.4, why: m.win + " wins" });
      });

      // the end: the last winner
      const wd = Math.max(0.5, len - tC);
      if (F.win === "left") {
        texts.push(leftText("WINNER!", 33, 60 / 1080, { start: tC, dur: wd, y: 250 / 1920, strokeW: 0.047, color: GOLD, animIn: "pop", animInLen: 0.3 }));
        texts.push(leftText(champ, 22, 60 / 1080, { start: tC, dur: wd, y: 390 / 1920, strokeW: 0.06, animIn: "fade", animInLen: 0.3 }));
      } else if (F.win === "center") {
        texts.push({ text: "WINNER!", start: tC, dur: wd, size: 150 / PXU, x: 0.5, y: 700 / 1920, color: GOLD, font: FONT, weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.06, shadow: false, animIn: "pop", animInLen: 0.3 });
        texts.push({ text: champ.toUpperCase(), start: tC, dur: wd, size: fitPx(champ, 100, 900) / PXU, x: 0.5, y: 850 / 1920, color: "#ffffff", font: FONT, weight: 400, upper: true, strokeColor: "#000000", strokeW: 0.07, shadow: false, animIn: "fade", animInLen: 0.3 });
      } else if (F.win === "card") {
        texts.push({ text: "Winner\n" + champ, start: tC, dur: wd, size: fitPx(champ, 60, 520) / PXU, x: 0.5, y: 330 / 1920, font: SANS, weight: 800, color: "#111111", boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.25,
          strokeW: 0, shadow: false, animIn: "pop", animInLen: 0.3 });
      } else if (F.win === "small") {
        texts.push(sans({ text: "Winner: " + champ, start: tC, dur: wd, size: 50 / PXU, y: 1250 / 1920, animInLen: 0.3 }));
      }
      if (F.ding || F.win === "left") sfx.push({ name: "ding", start: tC, gain: F.win === "left" ? 0.8 : 0.6, why: champ + " is the winner" });

      if (F.shade) overlays.unshift({ canvas: shade(1080, 520, 0.4), start: 0, dur: len, x: 0.5, y: 260 / 1920, scale: 1, name: "top shade" });
      return {
        clip: { ty: 0 },
        texts: texts, overlays: overlays,
        sfx: ed.hasSound("ding") ? sfx : [],
        // the first look leaves the captions as they are (the two names on screen are the words); the others pick a quiet style
        captions: F.cap ? { style: (o && o.capStyle) || F.cap, y: F.capY } : null,
        summary: M.length + " matchups, " + champ + " wins"
      };
    }
  });
})();
