/* ═══════════════════════════════════════════════════════════
   next/at/e02.js: Myth or fact (auto template tips-myth)
   Made from the Expert tips format E02 in ethlenos-dev (NO UPLOAD/autotemplate, nw_e02.py and the shared point
   engine nw_tips.py, fifteen real "myth or fact" shorts).

   One take of you talking to the camera. For each myth you say the claim ("myth or fact: ..."), a beat, then
   "myth" or "fact" and why. Calm by design: you fill the frame and the only things added are
     - a quiet white series label at the top ("Fitness myths"), all the way through
     - per myth, a white claim box in the middle of the frame, from the claim's first word until the next myth
     - a MYTH (red) / FACT (green) / PARTLY (amber) stamp landing on the claim box's top left corner, on the word
       where you say it (the one thing that stands out)
     - under the claim, a small dark "why" box from the moment you give the reason (only when you give one)
     - a gentle punch-in on each verdict (the clip's own zoom keyframes)
     - plain captions, low
   Everything is plain editor texts and clip keyframes, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm;
  /* Where a phrase is said, at or after word `from` (-1 if not). Like the shared findSaid, but a word the app's norm
     splits in two ("That's" -> "that s", "can't" -> "can t") still matches the same phrase copied by the AI. */
  function findSaid(words, phrase, from) {
    const want = norm(phrase).split(" ").filter(Boolean);
    if (!want.length) return -1;
    for (let i = Math.max(0, from || 0); i < words.length; i++) {
      const got = [];
      for (let j = i; j < words.length && got.length < want.length; j++) got.push.apply(got, norm(words[j].w).split(" ").filter(Boolean));
      if (got.length >= want.length && want.every((x, k) => got[k] === x) && norm(words[i].w).split(" ")[0] === want[0]) return i;
    }
    return -1;
  }

  // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const FONT = "Inter";
  const WHITE = "#ffffff", INK = "#16161a";
  const VERDICT = { MYTH: { bg: "#e5322d", fg: WHITE }, FACT: { bg: "#1e9650", fg: WHITE }, PARTLY: { bg: "#f0a01e", fg: INK } };
  const TOP = 250, CLAIM_TOP = 1010, CAP_Y = 0.74, MAXW = 892, MAX_ITEMS = 5, LINE = 1.15;
  const TALK = "This template follows what you say. Say each myth out loud, then whether it's a myth or a fact, and try again.";
  const NONE = "No myth or fact could be matched to what you said. For each one, say the claim (\"myth or fact: ...\"), then \"myth\" or \"fact\" and why, and try again.";
  // a myth video says one of these somewhere; a song that slips past the speech check does not
  const MYTH_WORDS = new Set("myth myths fact facts true false untrue debunk debunked debunking busted misconception".split(" "));
  // the words before a claim ("myth or fact:", "myth number two."): the claim box comes with the first word after them
  const LEAD = new Set("myth or fact number true false fiction one two three four five first second third next 1 2 3 4 5 vs versus".split(" "));

  let ctx = null;
  function widthOf(text, px, weight) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (weight || 700) + " " + px + "px " + FONT + ", system-ui, sans-serif";
    return ctx.measureText(String(text)).width;
  }
  /* A short text into at most two lines that fit maxW, at the biggest pixel height from px down to min. Two lines are
     split where the longer one is shortest, so no lone word hangs on the second line. */
  function fitLines(text, px, maxW, min) {
    const ws = String(text).split(/\s+/).filter(Boolean);
    for (let z = px; z >= min; z -= 2) {
      if (widthOf(ws.join(" "), z) <= maxW) return { lines: [ws.join(" ")], px: z };
      let best = null;
      for (let k = 1; k < ws.length; k++) {
        const a = ws.slice(0, k).join(" "), b = ws.slice(k).join(" "), w = Math.max(widthOf(a, z), widthOf(b, z));
        if (w <= maxW && (!best || w < best.w)) best = { w: w, lines: [a, b] };
      }
      if (best) return { lines: best.lines, px: z };
    }
    return { lines: [ws.join(" ")], px: min };
  }
  // a text's box in frame pixels (the editor's box: the lines plus 0.32 x size padding each side, 1.2 of it in height)
  const boxH = (n, px) => n * px * LINE + px * 0.32 * 1.2;
  const boxW = (lines, px, weight) => Math.max.apply(null, lines.map((l) => widthOf(l, px, weight))) + px * 0.64;
  // cut to max letters at a word
  function short(s, max) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    if (s.length <= max) return s;
    const cut = s.slice(0, max + 1).lastIndexOf(" ");
    return (cut > max * 0.5 ? s.slice(0, cut) : s.slice(0, max)).replace(/[,;:.\-]+$/, "");
  }
  function verdictOf(v) {
    v = String(v || "").trim().toUpperCase();
    if (/^(MYTH|FALSE|NOT TRUE|WRONG|FICTION)$/.test(v)) return "MYTH";
    if (/^(FACT|TRUE|RIGHT|CORRECT)$/.test(v)) return "FACT";
    if (/^(PARTLY|PARTLY TRUE|KIND OF|SORT OF|BOTH|IT DEPENDS|HALF)$/.test(v)) return "PARTLY";
    return null;
  }

  /* The speech check (as nw_tips.py + nw_speech.py): fewer than ~1.2 words a second (music, ASMR, silence, where the
     speech model invents a few words) or words that come back like song lyrics; and no myth words at all. */
  function lyricsLike(words) {
    const lines = []; let cur = [];
    words.forEach((w, i) => {
      const c = norm(w.w); if (c) cur.push(c);
      const gap = i + 1 < words.length ? words[i + 1].s - (w.e != null ? w.e : w.s) : 9;
      if (gap > 0.45 || /[.!?,]$/.test(String(w.w).trim())) { if (cur.length >= 3) lines.push(cur.join(" ")); cur = []; }
    });
    if (lines.length >= 4) {
      const seen = {}; lines.forEach((l) => { seen[l] = (seen[l] || 0) + 1; });
      const rep = Object.keys(seen).reduce((a, k) => a + (seen[k] > 1 ? seen[k] : 0), 0);
      if (rep / lines.length >= 0.35) return true;
    }
    const toks = words.map((w) => norm(w.w)).filter(Boolean), tri = {};
    let n = 0;
    for (let i = 0; i + 2 < toks.length; i++) { const k = toks[i] + " " + toks[i + 1] + " " + toks[i + 2]; tri[k] = (tri[k] || 0) + 1; n++; }
    if (n >= 12 && Object.keys(tri).reduce((a, k) => a + (tri[k] >= 3 ? tri[k] : 0), 0) / n >= 0.25) return true;
    return false;
  }
  function talked(words, len) {
    const n = words.filter((w) => norm(w.w)).length;
    if (n < 12 || n / Math.max(1, len) < 1.2 || lyricsLike(words)) return false;
    if (window.EthSpeech && window.EthSpeech.check && !window.EthSpeech.check(words, len).ok) return false;
    return words.some((w) => MYTH_WORDS.has(norm(w.w)));
  }

  T.add({
    id: "tips-myth", name: "Myth or fact", lane: "talk", look: "talk",
    about: "You, to the camera: \"myth or fact: ...\", then the answer. A small box shows each claim as you say it, and a red MYTH or green FACT lands on it when you give the answer.",
    steps: ["For each myth you say the claim, a short pause, then \"myth\" or \"fact\" and why", "Ethlenos listens for each claim, answer and reason", "A small box shows each one as you say it. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "10 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 8 && m[0].duration <= 200, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "For each myth say \"myth or fact:\" and the claim, pause a beat, then \"myth\" or \"fact\" and one sentence why. 1 to 5 myths", tip: true },
      { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 3,
    preview: "next/at/e02.mp4",
    poster: "next/at/e02.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Myth or fact\". An expert talks to the camera: for each myth they say a claim (often \"myth or fact: ...\"), then whether it is a myth or a fact, then why. A small label names the series at the top; a small box shows each claim from when it is said; MYTH or FACT lands on it when the verdict is said; a small box shows the reason when it is said.\n" +
        "RULES: 1 to " + MAX_ITEMS + " items, in spoken order. Use only what the creator actually says: never add a fact, a result, a price, a product or a promise, and never decide a verdict yourself: \"verdict\" is MYTH when they say it is a myth, false or not true; FACT when they say it is a fact or true; PARTLY when they say it is partly or kind of true. Each \"say\"/\"verdictSay\"/\"whySay\" is transcript word(s) copied exactly as written (even misheard), each after the one before it. \"say\" is where the claim itself starts (after any \"myth or fact\" or \"myth number two\"). \"claim\" and \"why\" are short plain words from what is said, lower case except names. Leave why and whySay empty when no reason is said. If the transcript has no myths, claims or verdicts at all, return {\"items\": []}.\n" +
        "JSON to return:\n{\n \"series\": \"max 22 letters, the creator's own name for the series if they say one (e.g. Fitness myths), else Myth or fact\",\n" +
        " \"items\": [{\n  \"say\": \"the transcript word(s) where the claim starts\",\n  \"claim\": \"max 44 letters\",\n  \"verdictSay\": \"the transcript word(s) where the verdict is said\",\n  \"verdict\": \"MYTH, FACT or PARTLY\",\n  \"whySay\": \"the transcript word(s) where the reason starts, or empty\",\n  \"why\": \"max 34 letters, or empty\"\n }]\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed) {
      const len = ed.length;
      if (!talked(words, len)) throw new Error(TALK);
      if (!A || !Array.isArray(A.items) || !A.items.length) throw new Error(NONE);

      // 1) each claim where it is said, in order; then its verdict and reason between it and the next claim
      const P = [];
      let from = 0;
      A.items.forEach((p) => {
        if (!p || P.length >= MAX_ITEMS) return;
        const claim = short(p.claim, 44);
        const say = String(p.say || "").trim();
        if (!claim || !say) return;
        const i = findSaid(words, say, from);
        if (i < 0) return;
        let j = i;
        if (/^(myth|fact|true)$/.test(norm(words[i].w))) { while (j < Math.min(words.length - 1, i + 4) && LEAD.has(norm(words[j].w))) j++; }
        P.push({ t: words[i].s, show: words[j].s, i: i, claim: claim, verdict: verdictOf(p.verdict), verdictSay: String(p.verdictSay || "").trim(),
          why: short(p.why, 40), whySay: String(p.whySay || "").trim() });
        from = i + 1;
      });
      P.forEach((p, k) => {
        p.end = k + 1 < P.length ? P[k + 1].t - 0.05 : len;
        const before = (j) => j >= 0 && words[j].s < p.end - 0.4 ? j : -1;
        p.vAt = -1; p.whyAt = -1;
        if (p.verdict && p.verdictSay) {
          const j = before(findSaid(words, p.verdictSay, p.i + 1));
          if (j >= 0) p.vAt = Math.max(words[j].s, p.show + 0.5);
        }
        if (p.vAt >= 0 && p.why) {
          const j = p.whySay ? before(findSaid(words, p.whySay, p.i + 1)) : -1;
          const at = Math.max(j >= 0 ? words[j].s : p.vAt + 0.6, p.vAt + 0.4);
          if (at < p.end - 0.4) p.whyAt = at;
        }
      });
      if (!P.some((p) => p.vAt >= 0)) throw new Error(NONE);

      const texts = [];
      const box = (o) => Object.assign({ font: FONT, weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.3,
        strokeW: 0, shadow: false, x: 0.5, animIn: "fade", animInLen: 0.2 }, o);

      // 2) the series label, quiet: white with a thin black outline, top, all the way through
      let series = short(A.series || "Myth or fact", 24) || "Myth or fact";
      series = series.charAt(0).toUpperCase() + series.slice(1);
      let lpx = 52; while (lpx > 36 && widthOf(series, lpx) > MAXW) lpx -= 2;
      texts.push({ text: series, start: 0, dur: len, size: U(lpx), x: 0.5, y: (TOP + lpx * LINE / 2) / FH, font: FONT, weight: 700, color: WHITE,
        strokeColor: "#000000", strokeW: 0.07, shadow: true, shColor: "#000000", shOpacity: 0.5, shBlur: 0.15, boxOn: false, animIn: "fade", animInLen: 0.3 });

      // 3) per myth: the claim box, the verdict stamp on its top left corner, the reason box under it
      P.forEach((p) => {
        const c = fitLines(p.claim, 54, MAXW, 40);
        const ch = boxH(c.lines.length, c.px), cw = boxW(c.lines, c.px);
        texts.push(box({ text: c.lines.join("\n"), start: p.show, dur: Math.max(0.5, p.end - p.show), size: U(c.px), y: (CLAIM_TOP + ch / 2) / FH, animIn: "pop", animInLen: 0.25 }));
        if (p.vAt >= 0) {
          const V = VERDICT[p.verdict], spx = 64, sh = boxH(1, spx), sw = boxW([p.verdict], spx, 800);
          const left = Math.max(44, (FW - cw) / 2 - 14);
          texts.push(box({ text: p.verdict, start: p.vAt, dur: Math.max(0.4, p.end - p.vAt), size: U(spx), weight: 800, color: V.fg, boxColor: V.bg, boxRadius: 0.2,
            x: (left + sw / 2) / FW, y: (CLAIM_TOP + 6 - sh / 2) / FH, animIn: "slam", animInLen: 0.25 }));
        }
        if (p.whyAt >= 0) {
          const w = fitLines(p.why, 44, MAXW - 80, 34), wh = boxH(w.lines.length, w.px);
          texts.push(box({ text: w.lines.join("\n"), start: p.whyAt, dur: Math.max(0.4, p.end - p.whyAt), size: U(w.px), color: WHITE, boxColor: INK, boxOpacity: 0.92,
            y: (CLAIM_TOP + ch + 8 + wh / 2) / FH, animInLen: 0.2 }));
        }
      });

      // 4) the punch-in: on each verdict the clip eases (0.3 s) in to 1.07, out to 1, in again ...
      const zoom = [[0, 1, "linear"]];
      let prev = 1, k = 0;
      P.forEach((p) => {
        if (p.vAt < 0) return;
        const to = k % 2 === 0 ? 1.07 : 1, s = Math.max(0.01, p.vAt);
        zoom.push([s, prev, "out"], [s + 0.3, to, "linear"]);
        prev = to; k++;
      });

      return {
        clip: { zoom: 1, kf: { zoom: zoom } },
        texts: texts,
        sfx: [],
        captions: { style: "classic", y: CAP_Y },
        summary: P.length + (P.length === 1 ? " myth: " : " myths: ") + P.map((p) => p.claim + (p.vAt >= 0 ? " (" + p.verdict.toLowerCase() + ")" : "")).join("; ")
      };
    }
  });
})();
