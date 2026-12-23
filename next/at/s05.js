/* ═══════════════════════════════════════════════════════════
   next/at/s05.js: The time… (auto template story-disaster)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "6. The time… (storytime / disaster)"). Folder: examples/wave3/S05-disaster-story. Goal: follows (drama, and an
   owner who stays calm and fixes it).

   The real ones (a bakery owner's at 5.1M and 4.6M views, a baker's two-part story at 1.3M, a hairdresser's at 112K,
   a jeweller's at 16.7M) open on one big said line ("This is the biggest cake disaster in the history of my bakery")
   over a shocked face, with a small quiet label at the top ("cake disaster"). Then the story, with clips of the thing
   going wrong, the fix, and the redone result held up to the lens (or the customer's reaction) at the end.
     - the FIRST video is the story, with its sound (you telling it); long pauses are taken out, nothing is reworded
     - the other clips, in the order added, are what happened: the disaster first, then the fix, the result last
     - text: the said words as captions; a small label of up to 3 of your own said words; in some looks your first
       line in a box, or your said "part two" line held at the end; a typed chip ("Part 2") only as typed; one look
       has a fixed "After" chip over the result clip. Nothing else is added
   The AI only points at said lines (the hook, the turn, the result, the cliff) and a said label, and copies them.
   Everything is plain clips, texts, overlays and captions, editable after.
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
    const FONT = "Inter", INK = "#141418";
    const MAX_CLIPS = 12, MAX_CHIP = 24, MAX_STORY = 150, MAX_LINE_WORDS = 30, MAX_LABEL_WORDS = 3;
    const AFTER = "After";
    const MSG_NONE = "Add your clips first: the video of you telling the story, then clips of what happened.";
    const MSG_VIDEO = "This template plays your story with its sound, so it needs a video. Add the video of you telling it first, then clips of what happened.";
    const MSG_TALK = "No story was heard in the first video. Put the video of you telling it (sound on) first, then the clips of what happened, and try again.";
    const MSG_SHORT = "The story is too short to show. Tell it in a few sentences (what went wrong, how you fixed it), then try again.";

    let ctx = null;
    function widthOf(t, px, weight) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + FONT + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }
    function wrapN(t, px, maxW, min, weight, maxLines) {
      const words = String(t).split(" ").filter(Boolean);
      const greedy = (w, z) => {
        const out = []; let line = "";
        for (const x of words) { const test = line ? line + " " + x : x; if (line && widthOf(test, z, weight) > w) { out.push(line); line = x; } else line = test; }
        if (line) out.push(line);
        return out;
      };
      for (let z = px; z >= min; z -= 2) {
        if (words.some((x) => widthOf(x, z, weight) > maxW)) continue;
        const L = greedy(maxW, z);
        if (L.length > maxLines) continue;
        let lo = maxW * 0.4, hi = maxW;
        for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (greedy(mid, z).length <= L.length && !words.some((x) => widthOf(x, z, weight) > mid)) hi = mid; else lo = mid; }
        const B = greedy(hi, z);
        return { lines: B.length <= L.length ? B : L, px: z };
      }
      return null;   // does not fit: the caller leaves it out
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.55, shBlur: 0.3, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: null }, o);
    }
    const clean = (w) => String(w == null ? "" : w).trim().replace(/^[\s"“”‘(\[,.;:…\-–—]+/, "").replace(/[\s"“”(\[\],;:…\-–—]+$/, "").replace(/^'+|'+$/g, "");
    const FILL = new Set(["um", "uh", "uhm", "umm", "erm", "er", "hmm", "mm"]);
    const shownW = (w) => (FILL.has(norm(w)) ? "" : clean(w));
    const endOfWord = (w) => (+w.e > +w.s ? +w.e : +w.s + 0.3);
    const ends = (w) => /[.?!]["”]?$/.test(String(w && w.w).trim());
    function endOf(words, i, phrase) {
      const want = norm(phrase).split(" ").filter(Boolean).length;
      let got = 0;
      for (let k = i; k < words.length; k++) { got += norm(words[k].w).split(" ").filter(Boolean).length; if (got >= want) return k; }
      return words.length - 1;
    }
    function isTalk(words) {
      const toks = words.map((w) => norm(w.w)).filter(Boolean);
      if (toks.length < 6) return false;
      if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words) < (window.EthSpeech.LYRICS_AT || 0.5);
      return true;
    }
    // words i..j as heard: fillers out, a word said twice in a row once, trailing marks tidied
    function heard(W, i, j) {
      const out = [];
      for (let k = i; k <= j; k++) { const s = shownW(W[k].w); if (!s) continue; if (out.length && norm(out[out.length - 1]) === norm(s)) continue; out.push(s); }
      return out.join(" ").replace(/[,;:]+$/, "").trim();
    }

    /* The looks. Each copies one real disaster story (ref), or is made plain. Places are pixels on 1080 x 1920.
       open:  talk (the face for the first line, then the clips) / clip (the clips from 0 s: no face) /
              freeze (the first clip frozen for a moment with a push-in, then the story)
       cover: part (the clips in order between the first line and the result: before the turn the first ones, after it
              the rest; where they run out the face shows) / all (the clips cover the whole story, looped) / none (one take)
       end:   talk (the face for the said result: holding the redone thing up) / result (the last clip over the result line)
              / react (the last clip plays after the story with its own sound) / split (the first clip on top, the last
              below, over the result line) / after (the last clip with a fixed "After" chip)
       label: the said label small at the top: hook (until the first line has been said) / all (all through) / null
       para:  the first line in a dark box over the first seconds (its captions step aside)
       cliff: the said "part two" line held in a box at the end; chip: the typed chip at the end
       first: the first line plays again at 0 s when it is said later; gap: longer pauses are taken out; cut: seconds
              per clip at most; cap / capY: the caption style and height (null = no captions) */
    const FORMATS = [
      { id: "hand-mouth", name: "Hand over mouth", ref: "https://www.tiktok.com/@brookibakehouse/video/7634663756810816775",
        open: "talk", cover: "part", end: "talk", label: "hook", gap: 1.0, cut: 6, cap: "minimal", capY: 0.64 },
      { id: "reaction", name: "Reaction payoff", ref: "https://www.tiktok.com/@brookibakehouse/video/7349795795077483783",
        open: "clip", cover: "all", end: "react", gap: 1.0, cut: 5, cap: "minimal", capY: 0.6 },
      { id: "talk-working", name: "Talk while working", ref: "https://www.tiktok.com/@bakesisbakery/video/7526089909715619103",
        open: "talk", cover: "none", end: "result", gap: 1.2, cut: 6, cap: "red-box", capY: 0.6, cliff: true },
      { id: "paragraph", name: "Paragraph open", ref: "https://www.tiktok.com/@vickicampbell10/video/7623787470181633302",
        open: "talk", cover: "part", end: "talk", para: true, gap: 1.2, cut: 7, cap: "minimal", capY: 0.66, cliff: true },
      { id: "worst-first", name: "Worst first", ref: "https://www.tiktok.com/@massoyanjewelers/video/7659823550035021070",
        open: "clip", cover: "all", end: "after", gap: 0.9, cut: 4, cap: "minimal", capY: 0.5 },
      { id: "freeze", name: "Freeze open", ref: "https://www.tiktok.com/@brookibakehouse/video/7634663756810816775",
        open: "freeze", cover: "part", end: "talk", label: "hook", gap: 1.0, cut: 6, cap: "classic", capY: 0.66 },
      { id: "then-now", name: "Then and now", ref: "https://www.tiktok.com/@brookibakehouse/video/7634663756810816775",
        open: "talk", cover: "part", end: "split", label: "hook", gap: 1.0, cut: 6, cap: "minimal", capY: 0.68 },
      { id: "hands-only", name: "Hands only", ref: "https://www.tiktok.com/@brookibakehouse/video/7349795795077483783",
        open: "clip", cover: "all", end: "result", label: "all", gap: 1.0, cut: 6, cap: "classic", capY: 0.62 },
      { id: "cliff-card", name: "Cliff card", ref: "https://www.tiktok.com/@bakesisbakery/video/7526089909715619103",
        open: "talk", cover: "part", end: "talk", label: "hook", gap: 1.0, cut: 6, cap: "minimal", capY: 0.64, cliff: true, chip: true },
      { id: "quick-cuts", name: "Quick cuts", ref: "made",
        open: "talk", cover: "part", end: "result", label: "all", first: true, gap: 0.5, cut: 3, cap: "karaoke", capY: 0.62 }
    ];
    const KEYS = ["open", "cover", "end", "label", "para", "cliff", "chip", "first", "gap", "cut", "cap", "capY"];

    T.add({
      id: "story-disaster", name: "The time it went wrong", lane: "story", look: "talk",
      input: "media", speech: true, tokens: 3,
      about: "Tell the story of a time something went wrong at work, then how you fixed it. Your clips of what happened play over your voice in the order you add them, your words show as captions, and a few of your own words can sit small at the top.",
      steps: ["Film yourself telling the story, sound on: what went wrong, what you did, how it turned out", "Add clips after it, in order: the problem, the fix, the result last", "Ethlenos takes out the long pauses and lays your clips over your voice. You can change any of it after"],
      needs: [
        { id: "clips", say: "The video of you telling the story first (sound on), then clips of what happened. One video works too", check: (m) => m.some((x) => x.type === "video") },
        { id: "long", say: "A story of 20 seconds to 2 minutes works best", soft: true, check: (m) => { const v = m.find((x) => x.type === "video"); return !v || !v.duration || (v.duration >= 12 && v.duration <= 180); } },
        { id: "max", say: "Up to 12 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "A chip (optional)", what: "chip", placeholder: "Part 1", min: 0, max: 1, maxLen: MAX_CHIP, open: false, instead: false,
        note: "Shown as you type it, small, over the end in the Cliff card look. Leave it empty for none." },
      formats: FORMATS,
      preview: "next/at/s05.mp4?v=w3",
      poster: "next/at/s05.jpg?v=w3",
      prompt(words, opt) {
        opt = opt || {};
        const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"The time it went wrong\". A small business owner tells the story of a time something went wrong at work (a disaster, a mistake, a bad day), then how it was fixed. Their clips of what happened play over their voice; the captions are their words.\n" +
          "RULES: only what is actually said. Every \"say\" is a run of transcript words copied exactly as written (even misheard), in spoken order. Never reword, summarise or add a word. " +
          "\"hook\" is the line that opens the story and promises drama (e.g. \"this is the biggest cake disaster in the history of my bakery\"), 3 to 25 words, usually the first sentence. " +
          "\"label\" is 1 to 3 words in a row from the transcript that name what went wrong (e.g. \"cake disaster\"), or empty. " +
          "\"turn\" is the line where the fix starts (e.g. \"so I got straight to work\"), 3 to 20 words; empty if none. " +
          "\"result\" is the line about how it turned out (e.g. \"and all of these cakes were ready right on time\"), 3 to 20 words; empty if none. " +
          "\"cliff\" is a line at the very end that promises more (e.g. \"we may have to go to part two\"), or empty if there is none. " +
          "Leave a line empty rather than guess. If the transcript is song lyrics, or no story is told, return {\"notTalk\": true}.\n" +
          "JSON to return:\n{\n \"hook\": {\"say\": \"\"},\n \"label\": {\"say\": \"\"},\n \"turn\": {\"say\": \"\"},\n \"result\": {\"say\": \"\"},\n \"cliff\": {\"say\": \"\"}\n}\n" +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what was actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const base = Object.assign({}, FORMATS[0]);
        if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
        const F = Object.assign(base, opt.format || {});
        F.gap = +F.gap || 1.0; F.cut = +F.cut || 6;
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        const Tm = media.find((m) => m.type === "video");
        if (!Tm) throw new Error(MSG_VIDEO);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = [Tm].concat(media.filter((m) => m !== Tm).slice(0, MAX_CLIPS - 1)); }
        const others = media.filter((m) => m !== Tm);
        const TD = +Tm.duration;
        const isImg = (m) => m.type === "image";
        const chip = tidy(Array.isArray(opt.labels) ? opt.labels[0] : "", MAX_CHIP);
        const W = (Array.isArray(words) ? words : []).filter((w) => w && String(w.w == null ? "" : w.w).trim() && norm(w.w) && isFinite(+w.s) && +w.s >= 0 && +w.s < TD - 0.05)
          .map((w) => ({ s: +w.s, e: isFinite(+w.e) ? +w.e : +w.s + 0.3, w: String(w.w) }));
        if (!isTalk(W) || (A && typeof A === "object" && A.notTalk)) throw new Error(MSG_TALK);
        // a shown line is checked against its own stretch of speech: every word of it said there
        const keep = (t, i, j) => !T.keepSaid || !!T.keepSaid(t, W.slice(Math.max(0, i), j + 1), null);

        // ── 1) the marked lines: where the AI pointed, as the transcript has them ──
        const ok = A && typeof A === "object" && !Array.isArray(A);
        const sayOf = (k) => (ok && A[k] && typeof A[k] === "object" && typeof A[k].say === "string" ? A[k].say.trim() : ok && typeof A[k] === "string" ? A[k].trim() : "");
        function line(k, from, maxW) {
          const s = sayOf(k);
          if (!s || !norm(s)) return null;
          const i = findSaid(W, s, from);
          if (i < 0) return null;
          const j = endOf(W, i, s);
          if (j - i + 1 > (maxW || MAX_LINE_WORDS)) return null;
          const shown = heard(W, i, j);
          if (!shown || !keep(shown, i, j)) return null;
          return { i: i, j: j, s: W[i].s, e: Math.min(TD, endOfWord(W[j])), text: shown };
        }
        // the first sentence, as said (the hook when the AI pointed at none)
        function firstLine() {
          let j = 0;
          while (j < W.length - 1 && !ends(W[j]) && j < 24) j++;
          const shown = heard(W, 0, j);
          return shown ? { i: 0, j: j, s: W[0].s, e: Math.min(TD, endOfWord(W[j])), text: shown } : null;
        }
        let hook = line("hook", 0);
        if (hook && hook.s > Math.max(20, TD * 0.5)) hook = null;
        const hookFromAI = !!hook;
        if (!hook) hook = firstLine();
        const turn = line("turn", hook ? hook.j + 1 : 0, 24);
        const result = line("result", turn ? turn.j + 1 : hook ? hook.j + 1 : 0, 24) || line("result", 0, 24);
        let cliff = line("cliff", Math.floor(W.length / 2), 24);
        if (cliff && cliff.j < W.length - 30) cliff = null;   // a cliffhanger is at the very end
        // the label: 1 to 3 said words in a row, in the first line if they are there
        let label = null, labelAt = null;
        const ls = sayOf("label");
        if (ls && norm(ls) && norm(ls).split(" ").length <= MAX_LABEL_WORDS) {
          let i = hook ? findSaid(W, ls, hook.i) : -1;
          if (i < 0 || (hook && i > hook.j)) i = findSaid(W, ls, 0);
          if (i >= 0) {
            const j = endOf(W, i, ls);
            const t = W.slice(i, j + 1).map((w) => shownW(w.w)).filter(Boolean).join(" ").replace(/[.,;:!?]+$/, "").toLowerCase();
            if (t && j - i < MAX_LABEL_WORDS && keep(t, i, j) && norm(t) === norm(ls)) { label = t; labelAt = { s: W[i].s, e: endOfWord(W[j]) }; }
          }
        }

        // ── 2) the story: from the first word to the last (or the cliff), long pauses out ──
        let last = cliff ? cliff.j : W.length - 1;
        let tail = null;
        if (endOfWord(W[last]) - W[0].s > MAX_STORY) {
          const lim = W[0].s + MAX_STORY - (cliff ? cliff.e - cliff.s + 1 : 0);
          let cut = -1;
          for (let k = 0; k <= last; k++) { if (endOfWord(W[k]) > lim) break; if (ends(W[k])) cut = k; }
          if (cut < 5) { cut = 0; while (cut + 1 <= last && endOfWord(W[cut + 1]) <= lim) cut++; }
          if (cliff && cliff.i > cut) tail = cliff;
          last = cut;
        }
        const runs = [];
        let a = Math.max(0, W[0].s - 0.25), prevE = endOfWord(W[0]), pauses = 0;
        for (let k = 1; k <= last; k++) {
          const w = W[k];
          if (w.s - prevE > F.gap) { pauses++; runs.push({ a: a, b: Math.min(TD, prevE + 0.3) }); a = Math.max(prevE + 0.3, w.s - 0.25); }
          prevE = Math.max(prevE, endOfWord(w));
        }
        runs.push({ a: a, b: Math.min(TD, prevE + 0.7) });
        if (tail) runs.push({ a: Math.max(runs[runs.length - 1].b, tail.s - 0.25), b: Math.min(TD, tail.e + 0.7) });
        let hookPiece = null;
        if (F.first && hookFromAI && hook.s > runs[0].a + 2.5) {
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

        // ── 3) the timeline ──
        const clips = [], skip = [];
        let t = 0;
        // the freeze open: the first clip held still for a moment, pushing in (no sound)
        let frozen = 0;
        if (F.open === "freeze" && others.length) {
          const m = others[0], d = 0.9;
          if (isImg(m)) clips.push({ mediaId: m.id, dur: d, zoom: 1, kf: { zoom: [[0, 1, "linear"], [d, 1.08, "smooth"]] } });
          else { const x = Math.min(0.3, Math.max(0, +m.duration - 0.2)), piece = Math.min(0.15, +m.duration - x); clips.push({ mediaId: m.id, in: +x.toFixed(3), out: +(x + piece).toFixed(3), speed: +(piece / d).toFixed(4), muted: true, volume: 0, zoom: 1, kf: { zoom: [[0, 1, "linear"], [d, 1.08, "smooth"]] } }); }
          t = d; frozen = d;
        }
        pieces.forEach((p) => {
          p.s = t;
          clips.push({ mediaId: Tm.id, in: +p.a.toFixed(3), out: +p.b.toFixed(3), speed: 1, muted: false, volume: 1 });
          t += p.b - p.a; p.e = t;
        });
        const storyLen = t;
        const at = (s) => { for (const p of pieces) if (!p.hook && s >= p.a - 0.02 && s <= p.b + 0.02) return p.s + clamp(s - p.a, 0, p.b - p.a); for (const p of pieces) if (p.hook && s >= p.a - 0.02 && s <= p.b + 0.02) return p.s + clamp(s - p.a, 0, p.b - p.a); return null; };
        const atHook = (s) => (hookPiece ? hookPiece.s + clamp(s - hookPiece.a, 0, hookPiece.b - hookPiece.a) : at(s));
        // the reaction: the last clip after the story, with its own sound
        const resultM = others.length >= 2 || (others.length === 1 && (F.end === "react" || F.end === "after" || F.end === "result")) ? others[others.length - 1] : null;
        let reacted = false;
        if (F.end === "react" && resultM) {
          if (isImg(resultM)) clips.push({ mediaId: resultM.id, dur: 2.6 });
          else { const D = +resultM.duration, d = Math.min(6, D); clips.push({ mediaId: resultM.id, in: +Math.max(0, D - d).toFixed(3), out: +D.toFixed(3), speed: 1, muted: false, volume: 1 }); }
          const d = isImg(resultM) ? 2.6 : Math.min(6, +resultM.duration);
          skip.push({ s: +t.toFixed(3), e: +(t + d).toFixed(3) });
          t += d; reacted = true;
        }
        const len = t;

        // ── 4) the clips over the voice (muted, full frame) ──
        const broll = [];
        let shots = 0;
        const hookEnd = clamp((hook ? atHook(hook.e) : null) != null ? atHook(hook.e) + 0.2 : frozen + 3, frozen + 2.2, Math.min(frozen + 7, storyLen * 0.45));
        const resAt0 = result ? at(result.s) : null;
        const resultAt = resAt0 != null && resAt0 > hookEnd + 1.5 ? resAt0 : Math.max(hookEnd + 1, storyLen - Math.min(3, storyLen * 0.2));
        const lay = (m, s, d, n, name) => {
          if (d < 0.5) return false;
          if (isImg(m)) { broll.push({ mediaId: m.id, start: +s.toFixed(3), dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: name }); return true; }
          const D = +m.duration, dd = Math.min(d, D - 0.05);
          if (dd < 0.5) return false;
          const slack = Math.max(0, D - 0.05 - dd), inn = slack * ((n * 0.37 + 0.15) % 1);
          broll.push({ mediaId: m.id, start: +s.toFixed(3), dur: +dd.toFixed(3), in: +inn.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: name });
          return true;
        };
        // clips in order over a span; loop: keep going round until it is covered, else the face shows where they run out
        function fill(list, s, e, loop) {
          if (!list.length || e - s < 0.5) return;
          let x = s, k = 0, guard = 0;
          const used = new Map();
          while (x < e - 0.5 && guard++ < 200) {
            if (!loop && k >= list.length) break;
            const m = list[k % list.length]; k++;
            const n = used.get(m) || 0; used.set(m, n + 1);
            const share = loop ? F.cut : Math.max(F.cut * 0.6, (e - s) / list.length);
            let d = Math.min(share, F.cut * 1.5, e - x);
            if (e - x - d < 0.8) d = e - x;
            if (!isImg(m)) d = Math.min(d, +m.duration - 0.05);
            if (lay(m, x, d, n, "what happened " + (++shots))) x += d; else { shots--; if (list.every((y) => !isImg(y) && +y.duration < 0.6)) break; }
          }
        }
        // the end clip: over the result line to the end of the story (result / after / split)
        const endWith = !reacted && resultM && (F.end === "result" || F.end === "after" || F.end === "split");
        let endS = endWith ? clamp(resultAt, hookEnd + 0.5, Math.max(hookEnd + 0.5, storyLen - 2.4)) : storyLen;
        // a short end clip starts later, so it runs to the very end (the face doesn't flash back after it)
        if (endWith && !isImg(resultM)) {
          let need = +resultM.duration - 0.05;
          if (F.end === "split" && others.length >= 2 && !isImg(others[0])) need = Math.min(need, +others[0].duration - 0.05);
          if (storyLen - endS > need && need >= 0.8) endS = storyLen - need;
        }
        if (others.length && F.cover !== "none") {
          const pool = (endWith || reacted) && others.length >= 2 ? others.slice(0, -1) : (endWith || reacted) ? [] : others.slice();
          if (F.open === "freeze" && pool.length > 1 && pool[0] === others[0]) pool.push(pool.shift());   // it was just seen frozen
          const cs = F.open === "clip" ? 0 : F.open === "freeze" ? hookEnd : hookEnd;
          const ce = endWith ? endS : F.end === "talk" ? Math.max(cs, resultAt - 0.15) : storyLen;
          if (F.cover === "all") fill(pool, cs, ce, true);
          else if (pool.length >= 2) {
            const tA = turn ? at(turn.s) : null;
            const turnAt = tA != null && tA > cs + 1 && tA < ce - 1 ? tA : (cs + ce) / 2;
            const nB = clamp(Math.round(pool.length * (turnAt - cs) / Math.max(1, ce - cs)), 1, pool.length - 1);
            fill(pool.slice(0, nB), cs, turnAt, false);
            fill(pool.slice(nB), turnAt, ce, false);
          } else fill(pool, cs, ce, false);
        }
        let endShown = false;
        if (endWith) {
          const d = storyLen - endS;
          if (F.end === "split" && others.length >= 2) {
            const top = others[0];
            const tIn = isImg(top) ? null : Math.max(0, Math.min(+top.duration - 0.05 - d, 0.2));
            const bIn = isImg(resultM) ? null : Math.max(0, +resultM.duration - 0.05 - d);
            if (d >= 0.8 && (isImg(top) || +top.duration > 0.6) && (isImg(resultM) || +resultM.duration > 0.6)) {
              broll.push(Object.assign({ mediaId: top.id, start: +endS.toFixed(3), dur: +(isImg(top) ? d : Math.min(d, +top.duration - 0.05)).toFixed(3), x: 0.5, y: 0.25, scale: 1, cell: { w: 1, h: 0.5 }, shape: "square", name: "then" }, tIn != null ? { in: +tIn.toFixed(3) } : {}));
              broll.push(Object.assign({ mediaId: resultM.id, start: +endS.toFixed(3), dur: +(isImg(resultM) ? d : Math.min(d, +resultM.duration - 0.05)).toFixed(3), x: 0.5, y: 0.75, scale: 1, cell: { w: 1, h: 0.5 }, shape: "square", name: "now" }, bIn != null ? { in: +bIn.toFixed(3) } : {}));
              shots += 2; endShown = true;
            }
          } else if (d >= 0.6) {
            const inn = isImg(resultM) ? null : Math.max(0, +resultM.duration - 0.05 - d);
            const dd = isImg(resultM) ? d : Math.min(d, +resultM.duration - 0.05);
            if (dd >= 0.5) { broll.push(Object.assign({ mediaId: resultM.id, start: +endS.toFixed(3), dur: +dd.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "how it turned out" }, inn != null ? { in: +inn.toFixed(3) } : {})); shots++; endShown = true; }
          }
        }

        // ── 5) the texts ──
        const texts = [];
        const hush = (s, e) => { if (e > s + 0.05) skip.push({ s: +Math.max(0, s - 0.05).toFixed(3), e: +Math.min(len, e + 0.05).toFixed(3) }); };
        // the said label, small at the top
        if (label && F.label) {
          const to = F.label === "all" ? storyLen : Math.max(2.6, hookEnd);
          const R = wrapN(label, 52, 820, 32, 700, 1);
          if (R) {
            texts.push(text({ text: R.lines.join("\n"), start: 0, dur: +Math.min(len, to).toFixed(3), size: U(R.px), weight: 700, shOpacity: 0.6, shBlur: 0.4, y: 250 / FH, animIn: null }));
            // the same words are not shown twice: the captions step aside while they are said, if the label is up then
            const a0 = labelAt ? at(labelAt.s) : null, a1 = labelAt ? at(labelAt.e) : null;
            if (a0 != null && a1 != null && a0 < to) hush(a0, Math.min(a1, to));
          }
        }
        // the first line in a dark box
        if (F.para && hook) {
          const R = wrapN(hook.text.replace(/^./, (c) => c.toUpperCase()), 46, 860, 32, 600, 5);
          if (R) {
            const st = frozen, en = Math.min(storyLen, Math.max(frozen + 3, hookEnd + 0.3));
            texts.push(text({ text: R.lines.join("\n"), start: +st.toFixed(3), dur: +(en - st).toFixed(3), size: U(R.px), weight: 600, lineH: 1.18, shadow: false,
              boxOn: true, boxColor: "#000000", boxOpacity: 0.82, boxRadius: 0.18, y: 0.7, animIn: null, animOut: "fade", animOutLen: 0.2 }));
            hush(st, en);
          }
        }
        // the fixed "After" chip over the result clip
        if (F.end === "after" && endShown) {
          texts.push(text({ text: AFTER, start: +endS.toFixed(3), dur: +(storyLen - endS).toFixed(3), size: U(40), weight: 700, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.4, y: 260 / FH, animIn: "pop", animInLen: 0.2 }));
        }
        // the said cliff line, held in a box to the end
        let cliffShown = false;
        if (F.cliff && cliff) {
          const c0 = at(cliff.s);
          const R = wrapN(cliff.text.replace(/^./, (c) => c.toUpperCase()), 48, 820, 32, 600, 4);
          if (c0 != null && R && storyLen - c0 >= 0.6) {
            texts.push(text({ text: R.lines.join("\n"), start: +Math.max(0, c0 - 0.05).toFixed(3), dur: +(len - c0).toFixed(3), size: U(R.px), weight: 600, color: INK, shadow: false,
              boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.24, y: (1120 + (R.lines.length - 1) * R.px * 0.6) / FH, animIn: "pop", animInLen: 0.2 }));
            hush(c0, storyLen);
            cliffShown = true;
          }
        }
        // the typed chip, as typed, over the end
        let chipShown = false;
        if (chip && F.chip) {
          const R = wrapN(chip, 44, 720, 30, 700, 2);
          if (R) {
            const d = Math.min(3.2, len);
            texts.push(text({ text: R.lines.join("\n"), start: +(len - d).toFixed(3), dur: +d.toFixed(3), size: U(R.px), weight: 700, lineH: 1.15, color: INK, shadow: false,
              boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.4, y: 330 / FH, animIn: "fade", animInLen: 0.25 }));
            chipShown = true;
          }
        }

        const cap = F.cap ? opt.capStyle || F.cap : null;
        return {
          clips: clips,
          texts: texts,
          overlays: [],
          broll: broll.length ? broll : undefined,
          sfx: [],
          captions: cap ? { style: cap, y: F.capY || 0.62, skip: skip.length ? skip.slice(0, 40) : undefined } : null,
          summary: "The time it went wrong (" + F.name + "): " + storyLen.toFixed(1) + " s of your story" +
            (pauses ? ", " + pauses + " long pause" + (pauses === 1 ? "" : "s") + " taken out" : "") +
            (hookPiece ? "; your first line plays again at the start" : "") +
            (shots ? "; " + shots + " of your clips over your voice" : others.length && F.cover === "none" ? "; one take, as filmed" : others.length ? "" : "; one video, as filmed") +
            (reacted ? "; your last clip plays at the end with its own sound" : "") +
            (label && F.label && texts.length ? "; your words \"" + label + "\" at the top" : "") +
            (cliffShown ? "; your last line held at the end" : "") +
            (tail ? "; a long take was cut to " + MAX_STORY + " s" : "") +
            (chip ? (chipShown ? "; your chip shown" : "; your chip shows in the Cliff card look") : "") +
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
