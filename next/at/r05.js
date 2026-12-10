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

  const GOLD = "#ffc933";
  const FONT = "Anton";
  // how wide each capital is in Anton, in em (measured), so a text can sit against the left edge
  const ADV = { A: 0.485, B: 0.479, C: 0.474, D: 0.493, E: 0.412, F: 0.399, G: 0.485, H: 0.499, I: 0.227, J: 0.466, K: 0.472, L: 0.398, M: 0.746,
    N: 0.498, O: 0.486, P: 0.472, Q: 0.494, R: 0.477, S: 0.461, T: 0.395, U: 0.474, V: 0.469, W: 0.712, X: 0.484, Y: 0.446, Z: 0.41, " ": 0.234, "!": 0.229, "?": 0.492 };
  const emWidth = (s) => String(s).toUpperCase().split("").reduce((n, c) => n + (ADV[c] != null ? ADV[c] : 0.5), 0);
  const FRAME = 16 / 9;   // the frame is 9:16: a text's height in frame widths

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

    build(A, words, ed) {
      if (!A || !Array.isArray(A.matches) || !A.matches.length) throw new Error("No matchups were heard. Say each one out loud, like \"burger versus pizza\", then say the winner, and try again.");
      const len = ed.length;
      const find = (say, name, from) => {
        let i = say ? findSaid(words, say, from) : -1;
        if (i < 0 && name) i = findSaid(words, name, from);
        return i;
      };
      // where each matchup is said: A, then B, then the pick (the next time the winner is named, close to B; else right after B)
      let cur = 0; const M = [];
      A.matches.forEach((m) => {
        if (!m || !m.a || !m.b) return;
        const an = String(m.a.name || m.a.say || "").trim().slice(0, 18), bn = String(m.b.name || m.b.say || "").trim().slice(0, 18);
        if (!an || !bn) return;
        const ia = find(m.a.say, an, cur); if (ia < 0) return;
        const ib = find(m.b.say, bn, ia + 1); if (ib < 0) return;
        const bEnd = words[ib].e || words[ib].s + 0.3;
        const side = String(m.winner || "").toLowerCase() === "b" || norm(m.winner) === norm(bn) ? "b" : "a";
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
      const yA = 0.036, yB = 0.536;                     // the two name rows: the top, and halfway down
      const name = (txt, start, end, y, o) => leftText(txt, 17, 50 / 1080, Object.assign({ start: start, dur: Math.max(0.3, end - start), y: y, animIn: "fade", animInLen: 0.2 }, o));

      // the headline, until the first matchup begins
      const hook = (Array.isArray(A.hook) ? A.hook : A.hook ? [A.hook] : []).map((s) => String(s || "").trim().slice(0, 16)).filter(Boolean).slice(0, 2);
      const hookEnd = Math.min(M[0].tA, tC);
      const hookLen = Math.max(1.2, hookEnd);
      hook.forEach((line, k) => texts.push(leftText(line, 27, 60 / 1080, { start: 0, dur: Math.min(hookLen, len), y: (250 + 140 * k) / 1920, strokeW: 0.056,
        color: GOLD, animIn: "fade", animInLen: 0.3, animOut: "fade", animOutLen: 0.2 })));

      M.forEach((m, i) => {
        const end = i < M.length - 1 ? Math.max(M[i + 1].tA, m.tW + 0.4) : tC;   // the pick holds until the next matchup (or the crown)
        const aWins = m.side === "a";
        // A: top row. It stays if it wins, fades if it loses
        texts.push(name(m.a, m.tA, aWins ? end : m.tW + 0.3, yA, aWins ? {} : { animOut: "fade", animOutLen: 0.3 }));
        // B: halfway down. If it wins it moves up to the top row, if it loses it fades
        const dB = m.tW - m.tB;
        texts.push(name(m.b, m.tB, aWins ? m.tW + 0.3 : end, yB, aWins ? { animOut: "fade", animOutLen: 0.3 } : {
          kf: { y: [[0, yB, "linear"], [dB, yB, "in"], [dB + 0.3, yA, "out"]] } }));
        // the line between the two, until the pick
        overlays.push({ canvas: seam(), start: m.tB, dur: Math.max(0.3, m.tW - m.tB), x: 0.5, y: 0.5, scale: 1, name: "match line " + (i + 1) });
        sfx.push({ name: "ding", start: Math.max(0, m.tW - 0.02), gain: 0.5, why: m.win + " wins" });
      });

      // the end: WINNER! and the name, top-left
      const champ = last.win;
      texts.push(leftText("WINNER!", 33, 60 / 1080, { start: tC, dur: Math.max(0.5, len - tC), y: 250 / 1920, strokeW: 0.047, color: GOLD, animIn: "pop", animInLen: 0.3 }));
      texts.push(leftText(champ, 22, 60 / 1080, { start: tC, dur: Math.max(0.5, len - tC), y: 390 / 1920, strokeW: 0.06, animIn: "fade", animInLen: 0.3 }));
      sfx.push({ name: "ding", start: tC, gain: 0.8, why: champ + " is the winner" });

      overlays.unshift({ canvas: shade(1080, 520, 0.4), start: 0, dur: len, x: 0.5, y: 260 / 1920, scale: 1, name: "top shade" });
      return {
        clip: { ty: 0 },
        texts: texts, overlays: overlays,
        sfx: ed.hasSound("ding") ? sfx : [],
        captions: null,   // the top bracket videos have none: the two names on screen are the words
        summary: M.length + " matchups, " + champ + " wins"
      };
    }
  });
})();
