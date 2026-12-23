/* ═══════════════════════════════════════════════════════════
   next/at/s04.js: Story over the work (auto template story-over-work)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "3. Story over the work"). Folder: examples/wave3/S04-story-over-work. Goal: follows (the story gives a reason to
   care about the person; the work keeps the eyes busy).

   The real ones (a baker's at 26.4M, 11.4M, 7.9M, 6.2M and 2.2M views, a bakery owner's at 12M, 1.9M and 982K, a
   bedding maker's at 171K, a cafe owner's at 110K) all run the same way: the owner tells one real story (how they
   started, the year it nearly failed, the decision everyone said was wrong) in their own voice, while calm work
   clips play (dough, ovens, packing), changing every 5 to 15 seconds. The first sentence promises a turn ("I should
   have not posted my kids, but it changed everything for us"). Small captions in the middle carry every word; no
   other text. It ends on the present day and a said sign-off ("I'll see you on the next one"), often to camera.
     - the FIRST video carries the story's sound (talking while working, or a clip of you telling it): the app hears
       only that one. Long pauses are taken out; nothing is reworded or reordered (one look plays the first line again
       at the start)
     - the other clips, in the order added, are the work, shown over the voice (muted); the last one can be the
       finished thing for the end
     - text: the said words as captions; in some looks one said line (the turn, the present day, the first line) big
       for the moment it is said (its captions step aside); a typed chip ("Part 2") only as typed. Nothing is added
   The AI only points at four said lines (the first line, the turn, the present day, the sign-off) and copies them.
   Everything is plain clips, overlays, texts and captions, editable after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp || ((v, a, b) => Math.min(b, Math.max(a, v)));
    const norm = T.norm || ((s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
    const findSaid = T._findSaid;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", SERIF = "DM Serif Display", INK = "#141418";
    const MAX_CLIPS = 16, MAX_CHIP = 24, MAX_STORY = 150, MAX_LINE_WORDS = 24;
    const MSG_NONE = "Add your clips first: the video with your story (you telling it), then your work clips.";
    const MSG_VIDEO = "This template plays your story with its sound, so it needs a video. Add the video of you telling the story first, then your work clips.";
    const MSG_TALK = "No story was heard in the first video. Put the video of you telling it (sound on) first, then your work clips, and try again.";
    const MSG_SHORT = "The story is too short to show. Tell it for at least a few sentences, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }
    function wrapN(t, px, maxW, min, weight, maxLines, font) {
      const words = String(t).split(" ").filter(Boolean);
      const greedy = (w, z) => {
        const out = []; let line = "";
        for (const x of words) { const test = line ? line + " " + x : x; if (line && widthOf(test, z, weight, font) > w) { out.push(line); line = x; } else line = test; }
        if (line) out.push(line);
        return out;
      };
      for (let z = px; z >= min; z -= 2) {
        if (words.some((x) => widthOf(x, z, weight, font) > maxW)) continue;
        const L = greedy(maxW, z);
        if (L.length > maxLines) continue;
        let lo = maxW * 0.4, hi = maxW;
        for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (greedy(mid, z).length <= L.length && !words.some((x) => widthOf(x, z, weight, font) > mid)) hi = mid; else lo = mid; }
        const B = greedy(hi, z);
        return { lines: B.length <= L.length ? B : L, px: z };
      }
      return { lines: greedy(maxW, min), px: min };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
    }
    const clean = (w) => String(w == null ? "" : w).trim().replace(/^[\s"“”‘(\[,.;:…\-–—]+/, "").replace(/[\s"“”(\[\],.;:…\-–—]+$/, "").replace(/^'+|'+$/g, "");
    const FILL = new Set(["um", "uh", "uhm", "umm", "erm", "er", "hmm", "mm"]);
    const shownW = (w) => (FILL.has(norm(w)) ? "" : clean(w));
    const endOfWord = (w) => (+w.e > +w.s ? +w.e : +w.s + 0.3);
    const ends = (w) => /[.?!]["”]?$/.test(String(w && w.w).trim());
    function endOf(words, i, phrase) {
      const want = norm(phrase);
      let s = "";
      for (let k = i; k < Math.min(words.length, i + 60); k++) { s = (s + " " + norm(words[k].w)).trim(); if (s.length >= want.length) return k; }
      return Math.min(words.length - 1, i);
    }
    function isTalk(words) {
      const toks = words.map((w) => norm(w.w)).filter(Boolean);
      if (toks.length < 6) return false;
      if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words) < (window.EthSpeech.LYRICS_AT || 0.5);
      return true;
    }

    /* The looks. Each copies one real story-over-work video (ref). Times are seconds.
       open: what is seen under the first line (work = the first work clip / talk = the story video itself / last =
       the last clip, today, then the story from the start); cut: seconds per work shot; gap: a pause longer than this
       is taken out; first: the first line (the hook) is played again at 0 s when it is said later
       big: one said line shown big for the moment it is said (hook = the first line / turn / now = the present day)
       end: what is seen under the sign-off (talk = the story video, often to camera / result = the last work clip)
       cap / capY: the caption style and height; chip: the typed chip (start = small at the top for the first seconds /
       end = small over the last seconds); music: a quiet song under the voice ("" = only the voice) */
    const CLEAR = { first: false, big: null, chip: null, music: "" };
    const FORMATS = [
      { id: "reveal-line", name: "Reveal + line", ref: "https://www.tiktok.com/@bakedbynech/video/7631600277883292942",
        open: "work", cut: 9, gap: 1.1, first: true, end: "result", cap: "classic", capY: 0.6, music: "soft piano" },
      { id: "one-long-job", name: "One long job", ref: "https://www.tiktok.com/@bakedbynech/video/7598224358733106445",
        open: "talk", cut: 16, gap: 1.3, end: "talk", cap: "dim-ahead", capY: 0.62 },
      { id: "family-voice", name: "Big captions", ref: "https://www.tiktok.com/@bakedbynech/video/7618959620320677133",
        open: "work", cut: 12, gap: 1.2, end: "talk", cap: "soft", capY: 0.6, music: "warm acoustic" },
      { id: "failing-now", name: "Talk, then work", ref: "https://www.tiktok.com/@brookibakehouse/video/7463051326822321409",
        open: "talk", cut: 5, gap: 0.9, end: "talk", cap: "minimal", capY: 0.62 },
      { id: "from-zero", name: "Today's work", ref: "https://www.tiktok.com/@mynt.lab/video/7196937136371764482",
        open: "work", cut: 7, gap: 1.0, big: "now", end: "result", cap: "fade", capY: 0.5, music: "calm acoustic" },
      { id: "rewind", name: "Rewind", ref: "https://www.tiktok.com/@cherrysgoods/video/7431128451664432391",
        open: "last", cut: 6, gap: 1.0, end: "result", cap: "minimal", capY: 0.5 },
      { id: "everyone-told-me", name: "Everyone told me", ref: "https://www.tiktok.com/@brookibakehouse/video/7212574965290257665",
        open: "talk", cut: 6, gap: 1.0, first: true, big: "turn", end: "talk", cap: "minimal", capY: 0.52 },
      { id: "lesson-year", name: "Fast year", ref: "https://www.tiktok.com/@brookibakehouse/video/7234775348569836802",
        open: "work", cut: 3.2, gap: 0.8, end: "result", cap: "minimal", capY: 0.3, chip: "end" },
      { id: "series", name: "Series opener", ref: "https://www.tiktok.com/@bakedbynech/video/7647950784985877773",
        open: "work", cut: 12, gap: 1.2, end: "talk", cap: "fade", capY: 0.62, chip: "start", music: "soft piano" },
      { id: "hook-card", name: "First line big", ref: "https://www.tiktok.com/@bakedbynech/video/7631989636235136270",
        open: "work", cut: 8, gap: 1.1, first: true, big: "hook", end: "talk", cap: "fade", capY: 0.62 }
    ];

    T.add({
      id: "story-over-work", name: "Story over the work", lane: "story", look: "talk",
      input: "media", speech: true, tokens: 3,
      about: "Tell a real story (how you started, the year it nearly failed) while your work plays. Your words show as captions as you say them, long pauses are taken out, and it ends on your own closing words.",
      steps: ["Film yourself telling one story, talking while you work or to camera, sound on", "Add your work clips after it (the last one can be the finished thing)", "Ethlenos takes out the long pauses and lays your work over your voice. You can change any of it after"],
      needs: [
        { id: "clips", say: "The video of you telling your story first (sound on), then your work clips. One long video works too", check: (m) => m.some((x) => x.type === "video") },
        { id: "long", say: "A story of 30 seconds to 2 minutes works best", soft: true, check: (m) => { const v = m.find((x) => x.type === "video"); return !v || !v.duration || (v.duration >= 15 && v.duration <= 180); } },
        { id: "max", say: "Up to 16 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "A chip (optional)", what: "chip", placeholder: "Part 2", min: 0, max: 1, maxLen: MAX_CHIP, open: false, instead: false,
        note: "Shown as you type it, small, in the looks with a chip (at the start of a series, or over the end). Leave it empty for none." },
      formats: FORMATS,
      preview: "next/at/s04.mp4?v=w3",
      poster: "next/at/s04.jpg?v=w3",
      prompt(words, opt) {
        opt = opt || {};
        const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Story over the work\". A small business owner tells one real story about their business or life (how they started, a hard year, a decision) while their work plays. The captions are their words; a few of their lines are marked.\n" +
          "RULES: only what is actually said. Every \"say\" is a run of transcript words copied exactly as written (even misheard), in spoken order, 3 to 20 words. Never reword, summarise or add a word. " +
          "\"hook\" is the line that best opens the story and promises a turn (e.g. \"three years ago I almost closed this bakery\"), usually the first sentence. " +
          "\"turn\" is the line where things change (e.g. \"that cake changed everything\"); empty if none. " +
          "\"now\" is the line about the present day (e.g. \"now we sell out every Saturday\"); empty if none. " +
          "\"close\" is the sign-off at the very end (e.g. \"I'll see you on the next one\"); empty if there is none. " +
          "Leave a line empty rather than guess. If the transcript is song lyrics, or no story is told, return {\"notTalk\": true}.\n" +
          "JSON to return:\n{\n \"hook\": {\"say\": \"\"},\n \"turn\": {\"say\": \"\"},\n \"now\": {\"say\": \"\"},\n \"close\": {\"say\": \"\"}\n}\n" +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what was actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        // formats[0]'s first-line replay and song are its own: the other looks set what they use
        const F = Object.assign({}, FORMATS[0], opt.format ? CLEAR : {}, opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        const Tm = media.find((m) => m.type === "video");
        if (!Tm) throw new Error(MSG_VIDEO);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.filter((m) => m === Tm).concat(media.filter((m) => m !== Tm).slice(0, MAX_CLIPS - 1)); }
        const others = media.filter((m) => m !== Tm);
        const TD = +Tm.duration;
        const isImg = (m) => m.type === "image";
        const chip = tidy(Array.isArray(opt.labels) ? opt.labels[0] : "", MAX_CHIP);
        const typed = chip ? [chip] : [];
        const W = (Array.isArray(words) ? words : []).filter((w) => w && String(w.w == null ? "" : w.w).trim() && isFinite(+w.s) && +w.s >= 0 && +w.s < TD - 0.05);
        const BAG = T.saidBag ? T.saidBag(W, typed) : null;
        const keep = (s) => (T.keepSaid ? T.keepSaid(s, W, typed, BAG) : s);
        if (!isTalk(W) || (A && typeof A === "object" && A.notTalk)) throw new Error(MSG_TALK);

        // ── 1) the marked lines: where the AI pointed, as the transcript has them ──
        const ok = A && typeof A === "object" && !Array.isArray(A);
        const sayOf = (k) => (ok && A[k] && typeof A[k] === "object" && typeof A[k].say === "string" ? A[k].say.trim() : "");
        function line(k, from) {
          const s = sayOf(k);
          if (!s || !norm(s)) return null;
          const i = findSaid(W, s, from);
          if (i < 0) return null;
          const j = endOf(W, i, s);
          if (j - i + 1 > MAX_LINE_WORDS) return null;
          const st = +W[i].s, en = Math.min(TD, endOfWord(W[j]));
          if (en <= st) return null;
          const shown = W.slice(i, j + 1).map((w) => shownW(w.w)).filter(Boolean).join(" ");
          if (!shown || !keep(shown)) return null;
          return { k: k, i: i, j: j, s: st, e: en, text: shown };
        }
        const hook = line("hook", 0);
        const turn = line("turn", 0);
        const now = line("now", turn ? turn.i : 0) || line("now", 0);
        let close = line("close", Math.floor(W.length / 2));
        if (close && close.j < W.length - 25) close = null;   // a sign-off is at the very end

        // ── 2) the story: from the first word to the sign-off (or the last word), long pauses out ──
        let first = 0, last = close ? close.j : W.length - 1;
        // a very long take: the first MAX_STORY seconds, to a sentence end, then the sign-off
        let tail = null;
        if (endOfWord(W[last]) - +W[first].s > MAX_STORY) {
          const lim = +W[first].s + MAX_STORY - (close ? close.e - close.s + 1 : 0);
          let cut = -1;
          for (let k = first; k <= last; k++) { if (endOfWord(W[k]) > lim) break; if (ends(W[k])) cut = k; }
          if (cut < first + 5) { cut = first; while (cut + 1 <= last && endOfWord(W[cut + 1]) <= lim) cut++; }
          if (close && close.i > cut) tail = close;
          last = cut;
        }
        const runs = [];
        let a = Math.max(0, +W[first].s - 0.25), prevE = endOfWord(W[first]), pauses = 0;
        for (let k = first + 1; k <= last; k++) {
          const w = W[k];
          if (+w.s - prevE > F.gap) { pauses++; runs.push({ a: a, b: Math.min(TD, prevE + 0.3) }); a = Math.max(prevE + 0.3, +w.s - 0.25); }
          prevE = Math.max(prevE, endOfWord(w));
        }
        runs.push({ a: a, b: Math.min(TD, prevE + (close && !tail ? 0.9 : 0.6)) });
        if (tail) runs.push({ a: Math.max(runs[runs.length - 1].b, tail.s - 0.25), b: Math.min(TD, tail.e + 0.9) });
        // the first line again at 0 s (only when it is said later): its place in the story is then taken out
        let hookPiece = null;
        if (F.first && hook && hook.s > runs[0].a + 2.5) {
          hookPiece = { a: Math.max(0, hook.s - 0.12), b: Math.min(TD, hook.e + 0.3), hook: true };
          // the story plays the same video again after it: a first use that stops just short of the file's end stops the
          // app's fast export (B15 in audit/app-hunt/BUGS.md), so it ends 0.6 s before the end, or at the very end
          if (TD - hookPiece.b > 0.001 && TD - hookPiece.b < 0.6) hookPiece.b = hook.e + 0.05 <= TD - 0.6 ? TD - 0.6 : TD;
          const out = [];
          runs.forEach((r) => {
            if (r.b <= hookPiece.a || r.a >= hookPiece.b) { out.push(r); return; }
            if (r.a < hookPiece.a) out.push({ a: r.a, b: hookPiece.a });
            if (r.b > hookPiece.b) out.push({ a: hookPiece.b, b: r.b });
          });
          runs.length = 0; out.forEach((r) => runs.push(r));
        }
        const pieces = (hookPiece ? [hookPiece] : []).concat(runs).filter((p) => p.b - p.a >= 0.25);
        if (!pieces.length || pieces.reduce((s, p) => s + p.b - p.a, 0) < 3) throw new Error(MSG_SHORT);

        // ── 3) the timeline: the story video, with its sound ──
        const clips = [];
        let t = 0;
        pieces.forEach((p) => {
          p.s = t;
          clips.push({ mediaId: Tm.id, in: +p.a.toFixed(3), out: +p.b.toFixed(3), speed: 1, muted: false, volume: 1 });
          t += p.b - p.a; p.e = t;
        });
        const len = t;
        // where a moment of the story video lands on the timeline (a replayed first line counts at its own place)
        const at = (s) => { for (const p of pieces) if (!p.hook && s >= p.a - 0.02 && s <= p.b + 0.02) return p.s + clamp(s - p.a, 0, p.b - p.a); for (const p of pieces) if (p.hook && s >= p.a - 0.02 && s <= p.b + 0.02) return p.s + clamp(s - p.a, 0, p.b - p.a); return null; };
        const atHook = (s) => (hookPiece ? hookPiece.s + clamp(s - hookPiece.a, 0, hookPiece.b - hookPiece.a) : at(s));

        // ── 4) the work over the voice (muted, full frame) ──
        const broll = [];
        let shots = 0;
        if (others.length) {
          // the first line's end: the talk look shows the story video until then
          let firstEnd = hookPiece ? hookPiece.e : (() => { for (let k = 0; k < W.length; k++) if (ends(W[k]) || k === W.length - 1) { const x = at(endOfWord(W[k])); return x != null ? x + 0.2 : 3; } return 3; })();
          firstEnd = clamp(firstEnd, 2.2, Math.min(6.5, len * 0.4));
          const coverS = F.open === "talk" ? firstEnd : 0;
          // the sign-off: on the story video (talk) or on the last clip (result)
          const closeAt = close ? at(close.s) : null;
          let coverE = len;
          if (F.end === "talk") coverE = closeAt != null && closeAt > coverS + 2 ? closeAt - 0.15 : Math.max(coverS, len - 2.4);
          const resultM = F.end === "result" && others.length >= 2 ? others[others.length - 1] : null;
          const resultHold = resultM ? Math.min(isImg(resultM) ? 3.2 : Math.max(0.8, +resultM.duration - 0.05), Math.max(2.4, closeAt != null ? len - closeAt + 0.3 : 3), Math.max(0, coverE - coverS)) : 0;
          const workE = coverE - resultHold;
          let pool = resultM ? others.slice(0, -1) : others.slice();
          // rewind: today's shot (the last clip) first, under the first line
          const order = [];
          if (F.open === "last") order.push(others[others.length - 1]);
          let next = 0;
          const used = new Map();
          let at0 = coverS;
          let guard = 0;
          while (at0 < workE - 0.4 && guard++ < 200) {
            const m = order.length ? order.shift() : pool[next++ % pool.length];
            const room = workE - at0;
            const want = Math.min(F.cut, room);
            if (isImg(m)) {
              const d = room - want < 0.8 ? room : want;
              broll.push({ mediaId: m.id, start: +at0.toFixed(3), dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "work " + (++shots) });
              at0 += d; continue;
            }
            const D = +m.duration;
            // a different part of the clip each time it comes back
            const n = used.get(m) || 0; used.set(m, n + 1);
            let d = Math.min(want, D - 0.1);
            if (room - d < 0.8 && D - 0.1 >= room) d = room;
            if (d < 0.5) { if (pool.every((x) => !isImg(x) && +x.duration < 0.6)) break; continue; }
            const slack = Math.max(0, D - 0.05 - d);
            const inn = slack * ((n * 0.37 + 0.15) % 1);
            broll.push({ mediaId: m.id, start: +at0.toFixed(3), dur: +d.toFixed(3), in: +inn.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "work " + (++shots) });
            at0 += d;
          }
          if (resultM && resultHold >= 0.6) {
            const s0 = Math.max(at0, coverE - resultHold);
            const d = coverE - s0;
            if (d >= 0.5) {
              const inn = isImg(resultM) ? null : Math.max(0, +resultM.duration - 0.05 - d);
              broll.push(Object.assign({ mediaId: resultM.id, start: +s0.toFixed(3), dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "the finished one" }, inn != null ? { in: +inn.toFixed(3) } : {}));
              shots++;
            }
          }
        }

        // ── 5) the texts ──
        const texts = [];
        const skip = [];
        // one said line, big, for the moment it is said (its captions step aside)
        const bigQ = F.big === "hook" ? hook : F.big === "turn" ? turn : F.big === "now" ? now : null;
        if (bigQ) {
          const s0 = F.big === "hook" ? atHook(bigQ.s) : at(bigQ.s), e0 = F.big === "hook" ? atHook(bigQ.e) : at(bigQ.e);
          if (s0 != null && e0 != null && e0 > s0) {
            const st = Math.max(0, s0 - 0.08), en = Math.min(len, e0 + 0.5);
            const Wr = wrapN(bigQ.text, 76, 880, 48, 400, 4, SERIF);
            texts.push(text({ text: Wr.lines.join("\n"), start: +st.toFixed(3), dur: +(en - st).toFixed(3), size: U(Wr.px), font: SERIF, weight: 400, lineH: 1.08, shOpacity: 0.75, shBlur: 0.55,
              y: (860 + (Wr.lines.length - 1) * Wr.px * 0.54) / FH, animIn: "fade", animInLen: 0.25, animOut: "fade", animOutLen: 0.25 }));
            skip.push({ s: +st.toFixed(3), e: +en.toFixed(3) });
          }
        }
        // the typed chip, as typed
        let chipShown = false;
        if (chip && F.chip) {
          const d = Math.min(3.2, len);
          const st = F.chip === "end" ? Math.max(0, len - d) : 0;
          const Wr = wrapN(chip, 44, 720, 30, 700, 2, FONT);
          texts.push(text({ text: Wr.lines.join("\n"), start: +st.toFixed(3), dur: +d.toFixed(3), size: U(Wr.px), weight: 700, lineH: 1.15, color: INK, shadow: false,
            boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.4, y: (F.chip === "end" ? 330 : 250) / FH, animIn: "fade", animInLen: 0.25 }));
          chipShown = true;
        }

        const cap = opt.capStyle || F.cap;
        return {
          clips: clips,
          texts: texts,
          overlays: [],
          broll: broll.length ? broll : undefined,
          sfx: [],
          captions: { style: cap, y: F.capY || 0.6, skip: skip.length ? skip : undefined },
          music: F.music ? { query: F.music, gain: 0.12 } : undefined,
          summary: "Story over the work (" + F.name + "): " + len.toFixed(1) + " s of your story" +
            (pauses ? ", " + pauses + " long pause" + (pauses === 1 ? "" : "s") + " taken out" : "") +
            (hookPiece ? "; your first line plays again at the start" : "") +
            (shots ? "; " + shots + " work shot" + (shots === 1 ? "" : "s") + " over your voice" : others.length ? "" : "; one video, as filmed") +
            (bigQ && texts.length ? "; one of your lines shown big" : "") +
            (close ? "; it ends on your sign-off" : "") + (tail ? "; a long take was cut to " + MAX_STORY + " s" : "") +
            (chip ? (chipShown ? "; your chip shown" : "; your chip shows in the Fast year and Series looks") : "") +
            (dropped ? "; " + dropped + " clips left out (" + MAX_CLIPS + " at most)" : "")
        };
      }
    });
    return true;
  }

  if (!install()) {
    let tries = 0;
    const again = () => { if (!install() && ++tries < 40) setTimeout(again, 100); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", again, { once: true }); else setTimeout(again, 0);
  }
})();
