/* ═══════════════════════════════════════════════════════════
   next/at/s06.js: Story in parts (auto template story-parts)
   Made from the wave-3 follow research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md,
   "10. Story in parts (Part N)"). Folder: examples/wave3/S06-story-in-parts. Goal: follows (a story told across
   videos; the open end is the reason to follow, and the comments run high: 1,048 on 1.3M views).

   The real ones (a baker's "part two of how my cake…" at 1.3M, a hairdresser's "Part 1" at 112K, a cafe owner's
   "(Part 2)" at 2.0M, a bakery owner's "in part 2" at 982K) open on the part number and a one-line recap, tell the
   story to camera, and stop on an open line ("we may have to go to part two for this story").
     - the FIRST video is the story, with its sound; long pauses are taken out; it ends on the open line (the cliff)
       or the said "follow for part three" line, whichever comes last; nothing is reworded
     - the part number shows ONLY as typed ("Part 2", "Part 2 of 3") or as said ("part two of …" in the first seconds)
     - the next part ("Part 3 →") shows only when the creator said it; a said follow line can be held at the end
     - clips added after the video play first in one look (with a fixed "Previously" chip) or over the middle in two
     - a typed series title is shown as typed; nothing else is added
   The AI only points at said lines (the recap, the cliff, the follow line) and copies them.
   Everything is plain clips, texts and captions, editable after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp || ((v, a, b) => Math.min(b, Math.max(a, v)));
    const norm = T.norm || ((s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
    const findSaid = T._findSaid;

    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", SERIF = "DM Serif Display", INK = "#141418";
    const MAX_CLIPS = 12, MAX_LINE = 40, MAX_STORY = 170, MAX_LINE_WORDS = 30;
    const PREV = "Previously";
    const MSG_NONE = "Add the video of you telling this part of the story first.";
    const MSG_VIDEO = "This template plays your story with its sound, so it needs a video. Add the video of you telling this part first.";
    const MSG_TALK = "No story was heard in the first video. Put the video of you telling this part (sound on) first, and try again.";
    const MSG_SHORT = "This part is too short to show. Tell it in a few sentences, then try again.";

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
      return null;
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
    function heard(W, i, j) {
      const out = [];
      for (let k = i; k <= j; k++) { const s = shownW(W[k].w); if (!s) continue; if (out.length && norm(out[out.length - 1]) === norm(s)) continue; out.push(s); }
      return out.join(" ").replace(/[,;:]+$/, "").trim();
    }

    // a part number as said: "part two", "part 2", "pt 3", "part two of three"
    const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
      thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20 };
    const num = (w) => { const t = norm(w && w.w); if (/^\d{1,2}$/.test(t)) return +t || 0; return NUM[t] || 0; };
    function saidParts(W, from, to) {
      const out = [];
      for (let k = Math.max(0, from); k < Math.min(W.length - 1, to); k++) {
        const t = norm(W[k].w);
        if (t !== "part" && t !== "pt") continue;
        const n = num(W[k + 1]);
        if (!n) continue;
        const of = W[k + 2] && norm(W[k + 2].w) === "of" ? num(W[k + 3]) : 0;
        out.push({ n: n, of: of > n ? of : 0, i: k, j: of > n ? k + 3 : k + 1 });
      }
      return out;
    }
    // a typed part: "Part 2", "Pt. 2 of 3", "Ep 4"
    const PART = /^\s*(part|pt\.?|ep\.?|episode)\s*(\d{1,3})(?:\s*(?:of|\/)\s*(\d{1,3}))?\s*$/i;

    /* The looks. Each copies one real series video (ref), or is made plain. Places are pixels on 1080 x 1920.
       part:  big (a big white "PART 2" chip in the upper middle for the first seconds) / role (small chip at the top
              with the typed title and "(Part 2)", all through) / spine (dots for the parts, "Part 2 of 3" under them, all
              through; plain small when the count isn't known) / small (small at the top for the first seconds) / serif (big
              serif part (under the typed title) over the first seconds) / corner (small chip top left, all through)
       para:  the recap line in a dark box over the first seconds (the part under it)
       next:  the said next part as a card ("Part 3 →") over the last seconds
       follow: the said follow line held in a box at the end
       freeze: the last frame held, pushing in
       prev:  the clips added after the video play first, muted, with the fixed "Previously" chip
       over:  the clips added after the video play over the middle of the story (muted)
       gap, cap, capY: pauses longer than this out; the caption style and height (null = none) */
    const FORMATS = [
      { id: "part-chip", name: "Big part chip", ref: "https://www.tiktok.com/@bakesisbakery/video/7526089909715619103",
        part: "big", gap: 1.0, cap: "red-box", capY: 0.6 },
      { id: "recap-para", name: "Recap paragraph", ref: "https://www.tiktok.com/@vickicampbell10/video/7623787470181633302",
        part: null, para: true, gap: 1.2, cap: null },
      { id: "role-chip", name: "Part under title", ref: "https://www.tiktok.com/@cherrysgoods/video/7675291388518419719",
        part: "role", gap: 1.0, cap: "classic", capY: 0.64 },
      { id: "next-card", name: "Next part card", ref: "https://www.tiktok.com/@bakesisbakery/video/7526089909715619103",
        part: "small", next: true, over: true, gap: 1.0, cap: "classic", capY: 0.64 },
      { id: "spine", name: "Series dots", ref: "https://www.tiktok.com/@vickicampbell10/video/7623787470181633302",
        part: "spine", gap: 1.0, cap: "minimal", capY: 0.62 },
      { id: "freeze-cliff", name: "Freeze on cliff", ref: "https://www.tiktok.com/@bakesisbakery/video/7526089909715619103",
        part: "small", freeze: true, gap: 1.0, cap: "minimal", capY: 0.62 },
      { id: "previously", name: "Previously", ref: "https://www.tiktok.com/@cherrysgoods/video/7675291388518419719",
        part: "small", prev: true, gap: 1.0, cap: "minimal", capY: 0.62 },
      { id: "follow-close", name: "Follow line held", ref: "https://www.tiktok.com/@madisonleighco/video/7196452899562556714",
        part: "small", follow: true, over: true, gap: 1.0, cap: "classic", capY: 0.64 },
      { id: "same-opener", name: "Same opener", ref: "https://www.tiktok.com/@cherrysgoods/video/7675291388518419719",
        part: "serif", gap: 1.0, cap: "fade", capY: 0.62 },
      { id: "jump-cuts", name: "Jump cuts", ref: "made",
        part: "corner", gap: 0.5, cap: "karaoke", capY: 0.62 }
    ];
    const KEYS = ["part", "para", "next", "follow", "freeze", "prev", "over", "gap", "cap", "capY"];

    T.add({
      id: "story-parts", name: "Story in parts", lane: "story", look: "talk",
      input: "media", speech: true, tokens: 3,
      about: "Tell a longer story across videos. This part ends on your open line, so the story carries on in the next one. The part number shows only if you say it (\"part two of…\") or type it. Your words show as captions.",
      steps: ["Film yourself telling this part, sound on. Say the part near the start (\"part two of…\") or type it here", "End on the open moment, and say what comes next if you like (\"part three tomorrow\")", "Ethlenos takes out the long pauses and ends on your open line. You can change any of it after"],
      needs: [
        { id: "clips", say: "The video of you telling this part first (sound on). Clips from earlier parts or of your work can come after it", check: (m) => m.some((x) => x.type === "video") },
        { id: "long", say: "A part of 20 seconds to 3 minutes works best", soft: true, check: (m) => { const v = m.find((x) => x.type === "video"); return !v || !v.duration || (v.duration >= 12 && v.duration <= 200); } },
        { id: "max", say: "Up to 12 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Part number and series title (optional)", what: "lines", placeholder: "Part 2\nThe wedding cake order", min: 0, max: 2, maxLen: MAX_LINE, open: false, instead: false,
        note: "Shown as you type them. Leave them empty to use the part you say, or none." },
      formats: FORMATS,
      preview: "next/at/s06.mp4?v=w3",
      poster: "next/at/s06.jpg?v=w3",
      prompt(words, opt) {
        opt = opt || {};
        const said = (words || []).map((w, i) => i + "|" + (+w.s || 0).toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Story in parts\". A small business owner tells one part of a longer story to camera; the video ends on an open line so viewers come back for the next part.\n" +
          "RULES: only what is actually said. Every \"say\" is a run of transcript words copied exactly as written (even misheard), in spoken order, 3 to 25 words. Never reword, summarise or add a word. " +
          "\"recap\" is the line near the start that says what the story is or what happened so far (e.g. \"part two of how my cake exposed that my man is married\"); empty if none. " +
          "\"cliff\" is the open line the video should end on, where the story is left hanging (e.g. \"and then I got a phone call from his wife\"), near the end; empty if none. " +
          "\"follow\" is a said line near the end about the next part or following (e.g. \"we may have to go to part two for this story\"); empty if none. " +
          "Leave a line empty rather than guess. If the transcript is song lyrics, or no story is told, return {\"notTalk\": true}.\n" +
          "JSON to return:\n{\n \"recap\": {\"say\": \"\"},\n \"cliff\": {\"say\": \"\"},\n \"follow\": {\"say\": \"\"}\n}\n" +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what was actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const base = Object.assign({}, FORMATS[0]);
        if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
        const F = Object.assign(base, opt.format || {});
        F.gap = +F.gap || 1.0;
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0)));
        if (!media.length) throw new Error(MSG_NONE);
        const Tm = media.find((m) => m.type === "video");
        if (!Tm) throw new Error(MSG_VIDEO);
        if (media.length > MAX_CLIPS) media = [Tm].concat(media.filter((m) => m !== Tm).slice(0, MAX_CLIPS - 1));
        const others = media.filter((m) => m !== Tm);
        const TD = +Tm.duration;
        const isImg = (m) => m.type === "image";
        const W = (Array.isArray(words) ? words : []).filter((w) => w && String(w.w == null ? "" : w.w).trim() && norm(w.w) && isFinite(+w.s) && +w.s >= 0 && +w.s < TD - 0.05)
          .map((w) => ({ s: +w.s, e: isFinite(+w.e) ? +w.e : +w.s + 0.3, w: String(w.w) }));
        if (!isTalk(W) || (A && typeof A === "object" && A.notTalk)) throw new Error(MSG_TALK);
        const keep = (t, i, j) => !T.keepSaid || !!T.keepSaid(t, W.slice(Math.max(0, i), j + 1), null);

        // ── 1) the typed lines: the part (as typed) and a series title (as typed) ──
        const typedL = (Array.isArray(opt.labels) ? opt.labels : []).map((x) => tidy(x, MAX_LINE)).filter(Boolean);
        let part = "", partN = 0, partOf = 0, title = "", partAt = null;
        typedL.forEach((s) => {
          const m = PART.exec(s);
          if (m && !part) { part = s.replace(/^./, (c) => c.toUpperCase()); partN = +m[2]; partOf = m[3] && +m[3] > partN ? +m[3] : 0; }
          else if (!title) title = s;
        });
        // the part as said, in the first seconds: "part two (of three)"
        let partFrom = "typed";
        if (!part) {
          const early = saidParts(W, 0, Math.min(W.length, 60)).filter((p) => W[p.i].s < Math.min(20, TD * 0.4));
          const p = early[0];
          if (p) {
            const s = "Part " + p.n + (p.of ? " of " + p.of : "");
            if (keep(s, p.i, p.j)) { part = s; partN = p.n; partOf = p.of; partFrom = "said"; partAt = { s: W[p.i].s, e: endOfWord(W[p.j + 1] && norm(W[p.j + 1].w) === "of" ? W[p.j + 1] : W[p.j]) }; }
          }
        }

        // a typed part that is also said at the start ("Part 2" typed, "part two of…" said): its caption steps aside too
        if (part && !partAt) {
          const p = saidParts(W, 0, Math.min(W.length, 60)).find((q) => q.n === partN && W[q.i].s < Math.min(20, TD * 0.4));
          if (p) partAt = { s: W[p.i].s, e: endOfWord(W[p.j + 1] && norm(W[p.j + 1].w) === "of" ? W[p.j + 1] : W[p.j]) };
        }

        // ── 2) the said lines ──
        const ok = A && typeof A === "object" && !Array.isArray(A);
        const sayOf = (k) => (ok && A[k] && typeof A[k] === "object" && typeof A[k].say === "string" ? A[k].say.trim() : ok && typeof A[k] === "string" ? A[k].trim() : "");
        function line(k, from) {
          const s = sayOf(k);
          if (!s || !norm(s)) return null;
          const i = findSaid(W, s, from);
          if (i < 0) return null;
          const j = endOf(W, i, s);
          if (j - i + 1 > MAX_LINE_WORDS) return null;
          const shown = heard(W, i, j);
          if (!shown || !keep(shown, i, j)) return null;
          return { i: i, j: j, s: W[i].s, e: Math.min(TD, endOfWord(W[j])), text: shown };
        }
        let recap = line("recap", 0);
        if (recap && recap.s > Math.min(25, TD * 0.4)) recap = null;
        if (!recap) {   // the first sentence, as said
          let j = 0;
          while (j < W.length - 1 && !ends(W[j]) && j < 26) j++;
          const shown = heard(W, 0, j);
          if (shown) recap = { i: 0, j: j, s: W[0].s, e: Math.min(TD, endOfWord(W[j])), text: shown };
        }
        const lateFrom = Math.floor(W.length * 0.6);
        let cliff = line("cliff", lateFrom);
        if (cliff && cliff.j < Math.min(lateFrom, W.length - 30)) cliff = null;
        let follow = line("follow", lateFrom);
        if (follow && follow.j < Math.min(lateFrom, W.length - 30)) follow = null;
        // the story ends on the cliff, or on the said follow line when it comes after it
        let last = W.length - 1, cutAfter = 0;
        if (cliff || follow) {
          const endJ = Math.max(cliff ? cliff.j : -1, follow ? follow.j : -1);
          cutAfter = W.length - 1 - endJ;
          last = endJ;
        }
        // the next part, only as said (in the follow line, the cliff or the last words kept)
        let next = null;
        const lateParts = saidParts(W, Math.max(0, last - 40), last + 1).filter((p) => (!partN || p.n > partN) && p.n >= 2);
        if (lateParts.length) {
          const p = lateParts[lateParts.length - 1];
          const s = "Part " + p.n;
          if (keep(s, p.i, p.j)) next = { text: s, i: p.i, s: W[p.i].s, e: endOfWord(W[p.j]) };
        }

        // ── 3) the story: first word to the end, long pauses out ──
        let tail = null;
        if (endOfWord(W[last]) - W[0].s > MAX_STORY) {
          const endLine = follow && cliff ? (follow.j > cliff.j ? follow : cliff) : follow || cliff;
          const lim = W[0].s + MAX_STORY - (endLine ? endLine.e - endLine.s + 1 : 0);
          let c = -1;
          for (let k = 0; k <= last; k++) { if (endOfWord(W[k]) > lim) break; if (ends(W[k])) c = k; }
          if (c < 5) { c = 0; while (c + 1 <= last && endOfWord(W[c + 1]) <= lim) c++; }
          if (endLine && endLine.i > c) tail = endLine;
          last = c;
        }
        const runs = [];
        let a = Math.max(0, W[0].s - 0.25), prevE = endOfWord(W[0]), pauses = 0;
        for (let k = 1; k <= last; k++) {
          const w = W[k];
          if (w.s - prevE > F.gap) { pauses++; runs.push({ a: a, b: Math.min(TD, prevE + 0.25) }); a = Math.max(prevE + 0.25, w.s - 0.2); }
          prevE = Math.max(prevE, endOfWord(w));
        }
        // a hard cut on the cliff (a breath after it); the plain end keeps a little more
        runs.push({ a: a, b: Math.min(TD, prevE + (cliff || follow ? 0.35 : 0.6)) });
        if (tail) runs.push({ a: Math.max(runs[runs.length - 1].b, tail.s - 0.25), b: Math.min(TD, tail.e + 0.35) });
        const pieces = runs.filter((p) => p.b - p.a >= 0.25);
        if (!pieces.length || pieces.reduce((s, p) => s + p.b - p.a, 0) < 3) throw new Error(MSG_SHORT);

        // ── 4) the timeline ──
        const clips = [], skip = [], broll = [], texts = [];
        let t = 0, shots = 0;
        // previously: the clips added after the video, first, muted (up to 4 s in all)
        let prevLen = 0;
        if (F.prev && others.length) {
          const list = others.slice(0, 3), each = Math.min(2, 4 / list.length);
          list.forEach((m) => {
            if (isImg(m)) { clips.push({ mediaId: m.id, dur: +each.toFixed(3), muted: true, volume: 0 }); t += each; shots++; return; }
            const D = +m.duration, d = Math.min(each, D - 0.05);
            if (d < 0.4) return;
            const x = Math.max(0, (D - d) / 2);
            clips.push({ mediaId: m.id, in: +x.toFixed(3), out: +(x + d).toFixed(3), speed: 1, muted: true, volume: 0 }); t += d; shots++;
          });
          prevLen = t;
        }
        pieces.forEach((p) => {
          p.s = t;
          clips.push({ mediaId: Tm.id, in: +p.a.toFixed(3), out: +p.b.toFixed(3), speed: 1, muted: false, volume: 1 });
          t += p.b - p.a; p.e = t;
        });
        const storyEnd = t;
        const at = (s) => { for (const p of pieces) if (s >= p.a - 0.02 && s <= p.b + 0.02) return p.s + clamp(s - p.a, 0, p.b - p.a); return null; };
        // freeze: the last frame held, pushing in (no sound)
        let froze = false;
        if (F.freeze) {
          const lp = pieces[pieces.length - 1], d = 1.3, piece = Math.min(0.15, lp.b - lp.a);
          if (piece > 0.05) {
            // the held frame carries on from the story's last clip (trimmed by the same piece), never jumps back in the
            // file: a jump back just before a file's end stops the fast export
            const lc = clips[clips.length - 1];
            lc.out = +(lp.b - piece).toFixed(3); t -= piece;
            clips.push({ mediaId: Tm.id, in: +(lp.b - piece).toFixed(3), out: +lp.b.toFixed(3), speed: +(piece / d).toFixed(4), muted: true, volume: 0, zoom: 1, kf: { zoom: [[0, 1, "linear"], [d, 1.1, "smooth"]] } });
            skip.push({ s: +t.toFixed(3), e: +(t + d).toFixed(3) });
            t += d; froze = true;
          }
        }
        const len = t;
        const hush = (s, e) => { if (e > s + 0.05) skip.push({ s: +Math.max(0, s - 0.05).toFixed(3), e: +Math.min(len, e + 0.05).toFixed(3) }); };
        const recapEnd = recap && at(recap.e) != null ? at(recap.e) : prevLen + 3;
        const openTo = clamp(recapEnd + 0.3, prevLen + 2.4, Math.min(prevLen + 6, storyEnd));

        // over: the added clips over the middle of the story, muted, each up to 5 s, the face between them
        if (F.over && others.length) {
          const s0 = openTo + 0.5;
          const endLine = cliff || follow;
          const e0 = Math.min(storyEnd - 2.5, endLine && at(endLine.s) != null ? at(endLine.s) - 0.3 : storyEnd - 2.5);
          if (e0 - s0 >= 2) {
            const slot = (e0 - s0) / others.length;
            others.forEach((m, k) => {
              const st = s0 + k * slot, d = Math.min(5, slot * 0.7, isImg(m) ? 5 : +m.duration - 0.05);
              if (d < 0.8) return;
              broll.push(Object.assign({ mediaId: m.id, start: +st.toFixed(3), dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "your clip " + (k + 1) },
                isImg(m) ? {} : { in: +Math.max(0, (+m.duration - d) * 0.3).toFixed(3) }));
              shots++;
            });
          }
        }

        // ── 5) the texts ──
        if (F.prev && prevLen > 0) texts.push(text({ text: PREV, start: 0, dur: +prevLen.toFixed(3), size: U(40), weight: 700, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.4, y: 260 / FH, animIn: null }));
        let partShown = false;
        const P0 = prevLen;
        if (part && F.part) {
          if (F.part === "big") {
            const s = part.toUpperCase(), R = wrapN(s, 88, 820, 48, 800, 1);
            if (R) { texts.push(text({ text: R.lines[0], start: P0, dur: +Math.min(2.4, storyEnd - P0).toFixed(3), size: U(R.px), weight: 800, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.22, y: 380 / FH, animIn: "fade", animInLen: 0.2 })); partShown = true; }
          } else if (F.part === "role") {
            const s = title ? title + " (" + part + ")" : part, R = wrapN(s, 44, 860, 30, 700, 2);
            if (R) { texts.push(text({ text: R.lines.join("\n"), start: 0, dur: +len.toFixed(3), size: U(R.px), weight: 700, lineH: 1.15, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.3, y: (240 + (R.lines.length - 1) * R.px * 0.6) / FH, animIn: null })); partShown = true; }
          } else if (F.part === "spine") {
            if (partOf && partOf <= 12) {
              const dots = Array.from({ length: partOf }, (_, k) => (k + 1 <= partN ? "\u25CF" : "\u25CB")).join(" ");
              texts.push(text({ text: dots, start: 0, dur: +len.toFixed(3), size: U(38), weight: 400, strokeW: 0.06, shOpacity: 0.8, shBlur: 0.45, y: 200 / FH, animIn: null }));
            }
            texts.push(text({ text: part, start: 0, dur: +len.toFixed(3), size: U(44), weight: 700, strokeW: 0.06, shOpacity: 0.8, shBlur: 0.45, y: (partOf ? 268 : 230) / FH, animIn: null }));
            partShown = true;
          } else if (F.part === "serif") {
            const L = title ? [title, part] : [part];
            let y = 820;
            L.forEach((s, k) => {
              const R = wrapN(s, k === 0 && title ? 76 : 64, 880, 40, 400, 2, SERIF);
              if (!R) return;
              texts.push(text({ text: R.lines.join("\n"), start: P0, dur: +Math.min(2.2, storyEnd - P0).toFixed(3), size: U(R.px), font: SERIF, weight: 400, lineH: 1.08, shOpacity: 0.75, shBlur: 0.55, y: (y + (R.lines.length - 1) * R.px * 0.54) / FH, animIn: "fade", animInLen: 0.25, animOut: "fade", animOutLen: 0.25 }));
              y += R.lines.length * R.px * 1.1 + 30;
            });
            hush(P0, P0 + Math.min(2.2, storyEnd - P0));
            partShown = true;
          } else if (F.part === "corner") {
            const w = widthOf(part, 42, 700) + 42 * 1.2;
            texts.push(text({ text: part, start: 0, dur: +len.toFixed(3), size: U(42), weight: 700, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.94, boxRadius: 0.35, x: Math.min(0.5, (90 + w / 2) / FW), y: 230 / FH, animIn: null }));
            partShown = true;
          } else {   // small, at the top, for the first seconds
            texts.push(text({ text: part, start: P0, dur: +Math.min(openTo - P0 + 0.5, storyEnd - P0).toFixed(3), size: U(50), weight: 700, strokeW: 0.06, shOpacity: 0.8, shBlur: 0.45, y: 250 / FH, animIn: null }));
            partShown = true;
          }
        }
        // the recap paragraph (with the part under it, inside the box)
        if (F.para && recap) {
          const R = wrapN(recap.text.replace(/^./, (c) => c.toUpperCase()), 46, 860, 32, 600, 5);
          if (R) {
            const lines = R.lines.slice();
            // the part under the recap, unless the recap already says it ("Part 2 of the wedding cake…")
            if (part && !new RegExp("\\b(part|pt|ep|episode)\\s+(" + partN + "|" + (Object.keys(NUM).find((k) => NUM[k] === partN) || "-") + ")\\b", "i").test(recap.text)) lines.push(part);
            if (part) partShown = true;
            texts.push(text({ text: lines.join("\n"), start: P0, dur: +(openTo - P0).toFixed(3), size: U(R.px), weight: 600, lineH: 1.18, shadow: false,
              boxOn: true, boxColor: "#000000", boxOpacity: 0.82, boxRadius: 0.18, y: 0.7, animIn: null, animOut: "fade", animOutLen: 0.2 }));
            hush(P0, openTo);
          }
        }
        // a said part is not shown twice: the captions step aside while it is said
        if (partShown && partAt) {
          const a0 = at(partAt.s), a1 = at(partAt.e);
          if (a0 != null && a1 != null) hush(a0, a1);
        }
        // the said next part, as a card over the last seconds
        let nextShown = false;
        if (F.next && next) {
          const d = Math.min(1.8, storyEnd - P0);
          texts.push(text({ text: next.text + " \u2192", start: +(storyEnd - d).toFixed(3), dur: +(len - storyEnd + d).toFixed(3), size: U(64), weight: 800, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.22, y: 0.4, animIn: "pop", animInLen: 0.18 }));
          nextShown = true;
          const a0 = at(next.s), a1 = at(next.e);
          if (a0 != null && a1 != null && a1 > storyEnd - d) hush(Math.max(a0, storyEnd - d), a1);
        }
        // the said follow line, held to the end
        let followShown = false;
        if (F.follow && follow) {
          const f0 = at(follow.s), R = wrapN(follow.text.replace(/^./, (c) => c.toUpperCase()), 48, 820, 32, 600, 4);
          if (f0 != null && R && len - f0 >= 0.6) {
            texts.push(text({ text: R.lines.join("\n"), start: +Math.max(0, f0 - 0.05).toFixed(3), dur: +(len - f0).toFixed(3), size: U(R.px), weight: 600, color: INK, shadow: false,
              boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.24, y: (1120 + (R.lines.length - 1) * R.px * 0.6) / FH, animIn: "pop", animInLen: 0.2 }));
            hush(f0, storyEnd);
            followShown = true;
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
          summary: "Story in parts (" + F.name + "): " + (storyEnd - prevLen).toFixed(1) + " s of your story" +
            (pauses ? ", " + pauses + " long pause" + (pauses === 1 ? "" : "s") + " taken out" : "") +
            (cliff || follow ? "; it ends on your open line" + (cutAfter > 0 ? " (" + cutAfter + " words after it left out)" : "") : "") +
            (part ? (partShown ? "; \"" + part + "\" shown, as " + partFrom : "; \"" + part + "\" heard (shown in other looks)") : "; no part number (say it or type it to show one)") +
            (nextShown ? "; your next part shown at the end" : "") + (followShown ? "; your follow line held at the end" : "") +
            (prevLen ? "; your added clips play first" : "") + (broll.length ? "; " + broll.length + " of your clips over the story" : "") +
            (froze ? "; the last frame is held" : "") + (tail ? "; a long take was cut to " + MAX_STORY + " s" : "") +
            (others.length && !prevLen && !broll.length ? "; your other clips show in the Previously, Next part card and Follow line held looks" : "")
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
