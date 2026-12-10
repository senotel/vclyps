/* ═══════════════════════════════════════════════════════════
   next/at/_speech.js: the speech check every "follow what you say" template shares (window.EthSpeech)
   The same check as at/nw_speech.py in ethlenos-dev (NO UPLOAD/autotemplate); keep the two in step.

   Many of the most-viewed work videos (packing, cleaning, nails) have no speech at all, only ASMR or music.
   The speech model then invents words (recipe lines on a packing video, song lyrics on others), so a template
   that follows the words must not run on them. Before a template uses the words:

     EthSpeech.check(words, seconds) -> { ok, reason, wps, lyrics, message }
       reason "few"     fewer than 1.2 words per second of video (narrated packing videos: 2.4 to 4.3)
       reason "lyrics"  the words look like a song: short chunks said twice in a row, the same 4 words coming
                        back, song fillers (ooh, yeah, baby, la). Score = echo + repeat4 + 2 x filler, a song at 0.5
       message          a kind, plain line to show the creator (no promise that it "hears" anything)
     EthSpeech.spread(labels, seconds) -> [{ label, s, e }]   typed labels (no-speech mode), evenly over 10-85 %

   Plain script with no dependencies: it can load before or after anything else. A copy that loads twice keeps
   the first one.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  if (window.EthSpeech && window.EthSpeech.check) return;

  const MIN_WPS = 1.2, LYRICS_AT = 0.5, MIN_WORDS = 6;
  const FILLERS = new Set("ooh oh ohh ooo ah yeah yea baby la na hey woah whoa ayy mmm uh".split(" "));
  const MESSAGES = {
    few: "This template follows what you say. Say each step out loud, then try again.",
    lyrics: "This sounds like music more than talking. This template follows what you say: say each step out loud, then try again."
  };
  const norm = (w) => String(w == null ? "" : w).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9']/g, "");
  const said = (x) => (x && typeof x === "object" ? (x.w != null ? x.w : x.text) : x);

  // echo + repeat4 + 2 x filler: talking is usually under 0.3, songs 0.5 to 1.9
  function lyricsScore(words) {
    const ws = (words || []).map((x) => norm(said(x))).filter(Boolean), n = ws.length;
    if (n < MIN_WORDS) return 0;
    const mark = new Array(n).fill(0);
    for (let k = 0; k < n; k++) {
      for (let L = 1; L <= 5; L++) {
        if (k + 2 * L > n || (L === 1 && ws[k].length <= 1)) continue;
        let same = true;
        for (let j = 0; j < L; j++) if (ws[k + j] !== ws[k + L + j]) { same = false; break; }
        if (same) for (let j = k; j < k + 2 * L; j++) mark[j] = 1;
      }
    }
    const echo = mark.reduce((a, b) => a + b, 0) / n;
    const count = {}, grams = [];
    for (let k = 0; k + 3 < n; k++) { const g = ws.slice(k, k + 4).join(" "); grams.push(g); count[g] = (count[g] || 0) + 1; }
    let rep = 0; Object.keys(count).forEach((g) => { if (count[g] > 1) rep += count[g]; });
    const rep4 = rep / Math.max(1, grams.length);
    const fill = ws.filter((w) => FILLERS.has(w)).length / n;
    return Math.round((echo + rep4 + 2 * fill) * 1000) / 1000;
  }

  function check(words, seconds) {
    const ws = (words || []).filter((x) => norm(said(x)));
    const last = ws.length ? +(ws[ws.length - 1].e != null ? ws[ws.length - 1].e : ws[ws.length - 1].end) || 0 : 0;
    const sec = Math.max(1, +seconds || last || 1);
    const wps = Math.round((ws.length / sec) * 100) / 100;
    const lyrics = lyricsScore(ws);
    const reason = ws.length < MIN_WORDS || wps < MIN_WPS ? "few" : lyrics >= LYRICS_AT ? "lyrics" : "";
    return { ok: !reason, reason: reason, wps: wps, lyrics: lyrics, message: MESSAGES[reason] || "" };
  }

  function spread(labels, seconds, first, last) {
    const L = (labels || []).map((x) => String(x == null ? "" : x).trim()).filter(Boolean);
    if (!L.length) return [];
    const a = seconds * (first == null ? 0.1 : first), b = seconds * (last == null ? 0.85 : last), step = (b - a) / L.length;
    return L.map((l, k) => ({ label: l, s: a + k * step, e: a + (k + 1) * step }));
  }

  window.EthSpeech = { check: check, spread: spread, lyricsScore: lyricsScore, MESSAGES: MESSAGES, MIN_WPS: MIN_WPS, LYRICS_AT: LYRICS_AT };
  if (typeof module !== "undefined" && module.exports) module.exports = window.EthSpeech;
})();
