/* ═══════════════════════════════════════════════════════════
   next/at/p04.js: Started in ___, now ___ (auto template progress-started-now)
   Made from the progress research in ethlenos-dev (NO UPLOAD/autotemplate/examples/progress, RESEARCH-D.md D6, which
   absorbed D4 and the milestone form of D2, and RESEARCH-A.md A3). Goal: viral when the "now" moment is big (an
   opening day, a new space, a big pop-up), follows otherwise.

   The evidence: the long-arc posts that beat their account's usual views show today's big moment with ONE typed line
   about where it started ("Started making coffee in my kitchen, now ..."), on screen from frame 1, over a song. The
   two-photo "how it started vs how it's going" meme and the years-long recap both do badly, so this is not that.

   What the creator gives:
     - footage of today's moment: one clip up to a day's worth of clips (photos allowed among them)
     - line 1 (typed): where it started, in their words. Line 2 (typed, optional): where it is now, or a milestone
       ("1,000 orders"). Nothing else is written on screen: no year, count or claim the creator didn't type.
     - optional: one old photo added FIRST, before the videos. It flashes for under a second at the very start.
   Calm by design: the footage fills the frame, the line is small, white and centred like the real ones. If the
   creator talks in their first video, plain quiet captions are added; if not (most of the best ones are song only),
   none. No AI call: it is free and works from the order of the media and the typed lines.
   Everything is plain clips and editor texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter";
    const MAXW = 760;               // the real ones keep the line narrow, about 60-70 % of the width
    const LINE_PX = 50, MIN_PX = 34, LEAD = 1.22;
    const FLASH_MAX = 0.9;          // the old photo is on screen for under 1 second
    const STILL = 1.6;              // a photo among today's footage
    const TALK_MAX = 90, CAP_ALL = 75, MAX_ITEMS = 14;
    const ASK_LINE = "Type one line about where it started, in your own words (like \"Started selling from my kitchen in 2021\"), then try again.";
    const ASK_VIDEO = "Add a video of today's moment (an old photo can go first), then try again.";

    let ctx = null;
    function widthOf(text, px, weight) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 600) + " " + px + "px " + FONT + ", system-ui, sans-serif";
      return ctx.measureText(String(text)).width;
    }
    // greedy wrap into at most `most` lines no wider than maxW; the size shrinks (to min) until it fits
    function wrap(text, px, maxW, min, weight, most) {
      const words = String(text).split(" ").filter(Boolean);
      for (; px >= min; px -= 2) {
        const lines = []; let cur = "";
        for (const w of words) {
          const t = cur ? cur + " " + w : w;
          if (!cur || widthOf(t, px, weight) <= maxW) cur = t; else { lines.push(cur); cur = w; }
        }
        if (cur) lines.push(cur);
        if (lines.length <= (most || 3) && lines.every((l) => widthOf(l, px, weight) <= maxW)) {
          // even the lines out (no lone last word): the narrowest width that still needs no more lines
          let best = lines;
          for (let w = maxW - 20; w > maxW * 0.45 && lines.length > 1; w -= 20) {
            const L = []; let c = "";
            for (const x of words) { const t = c ? c + " " + x : x; if (!c || widthOf(t, px, weight) <= w) c = t; else { L.push(c); c = x; } }
            if (c) L.push(c);
            if (L.length > lines.length || L.some((l) => widthOf(l, px, weight) > w)) break;
            best = L;
          }
          return { lines: best, px: px };
        }
        if (px - 2 < min) return { lines: lines, px: px };
      }
      return { lines: [String(text)], px: min };
    }
    // the creator's line exactly as typed (spaces tidied); nothing past n letters, cut at a word
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }
    // a milestone is a typed line that holds a number with a word after it ("1,000 orders", "50K followers", "100th cake")
    const isMilestone = (s) => /(^|\s)\d[\d,.]*\s?(k|K|m|M|st|nd|rd|th)?\+?\s+\p{L}/u.test(String(s || ""));
    function speechOk(words, seconds) {
      if (!words || words.length < 6) return false;
      if (window.EthSpeech && window.EthSpeech.check) return !!window.EthSpeech.check(words, seconds).ok;
      return words.length / Math.max(1, seconds || 1) >= 1.2;
    }
    // the one plain look: Inter, white, a thin dark edge and a soft shadow (like the platform's own text)
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 600, strokeColor: "#000000", strokeW: 0.05, shadow: true, shOpacity: 0.35, shBlur: 0.25,
        x: 0.5, y: 0.5, animIn: null }, o);
    }

    /* 0.128.0 formats: each look is copied from one real "started in → now" video (or made plain where too few fit).
       text:  hold = the line over everything, from frame 1 to the end (first look) / open = line 1 over the first
              seconds, then the footage plays clean, line 2 over the last seconds / swap = line 1 over the start (the
              old photo when there is one), line 2 takes its place when today's footage starts / stack = line 2 joins
              under line 1 after a beat / end = line 1 through the video, line 2 alone over a calm ending /
              milestone = the typed number line, bold and calm, with the other line small under it / intro = line 1
              for the first seconds, quiet captions carry the rest when the creator talks
       y:     the line's centre (share of the height); per: the longest any one clip plays when there are several;
       flash: how long the old photo shows; teaser: quick half-second cuts open the video; push: today's first clip
       settles in from a slight zoom; fadeEnd: the last clip fades out; cap/capY: quiet captions when they talk */
    const FORMATS = [
      { id: "one-line", name: "One line", ref: "https://www.tiktok.com/@cc.campbell/video/7716579460086107393",
        text: "hold", y: 0.56, per: 5, flash: 0.8, cap: "minimal", capY: 0.84 },
      { id: "open-close", name: "Open and close", ref: "https://www.tiktok.com/@cherrysgoods/video/7528530535908510984",
        text: "open", y: 0.48, per: 3.2, flash: 0.7, cap: "minimal", capY: 0.84 },
      { id: "milestone", name: "Milestone", ref: "https://www.tiktok.com/@wearneutralground/video/7706309129425505566",
        text: "milestone", y: 0.45, per: 4.5, flash: 0.8, cap: "minimal", capY: 0.84 },
      { id: "low-line", name: "Low line, reveal", ref: "https://www.tiktok.com/@cc.campbell/video/7681505627709000980",
        text: "hold", y: 0.64, per: 4, flash: 0.8, push: true, cap: "minimal", capY: 0.86 },
      { id: "quick-open", name: "Quick cuts open", ref: "https://www.tiktok.com/@wearneutralground/video/7696642087743147294",
        text: "hold", y: 0.5, per: 6, flash: 0.6, teaser: true, cap: "minimal", capY: 0.84 },
      { id: "then-now", name: "Then, now", ref: "https://www.tiktok.com/@thatonepotatoguy/video/7661041607935937823",
        text: "swap", y: 0.5, per: 4, flash: 0.9, cap: "minimal", capY: 0.84 },
      { id: "spoken", name: "Spoken story", ref: "https://www.tiktok.com/@brookibakehouse/video/7231116109485739290",
        text: "intro", y: 0.2, per: 5, flash: 0.8, cap: "minimal", capY: 0.8 },
      { id: "quiet-low", name: "Quiet low line", ref: "https://www.tiktok.com/@brookibakehouse/video/7235163314093853953",
        text: "hold", y: 0.74, px: 40, weight: 500, per: 7, flash: 0.8, cap: "minimal", capY: 0.86 },
      { id: "line-top", name: "Line at the top", ref: "made",
        text: "hold", y: 0.2, per: 5, flash: 0.8, cap: "minimal", capY: 0.84 },
      { id: "stacked", name: "Second line joins", ref: "made",
        text: "stack", y: 0.52, per: 5, flash: 0.8, cap: "minimal", capY: 0.84 },
      { id: "calm-end", name: "Calm ending", ref: "made",
        text: "end", y: 0.5, per: 5, flash: 0.8, fadeEnd: true, cap: "minimal", capY: 0.84 },
      { id: "slow-moment", name: "One long moment", ref: "made",
        text: "hold", y: 0.56, per: 9, flash: 0.8, push: true, fadeEnd: true, cap: "minimal", capY: 0.84 }
    ];

    T.add({
      id: "progress-started-now", name: "Started in, now", lane: "change", look: "rank",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "Show today's big moment and type one line about where it started. Your line sits over the footage from the first second; a second line for where you are now, or a milestone, is optional. Nothing else is written for you.",
      steps: ["Add your footage of today's moment, one clip or several (an old photo first, if you like)", "Type where it started, in your words, and if you like where it is now", "Your line goes over the moment. Add a song after, and change any of it"],
      needs: [
        { id: "moment", say: "A video of today's big moment: an opening day, a new space, a big order going out (one clip or several)", check: (m) => m.some((x) => x.type === "video") },
        { id: "line", say: "Type where it started, in your words, like \"Started selling from my kitchen in 2021\"", tip: true },
        { id: "photo", say: "An old photo is optional: add it first and it flashes for under a second at the start", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.filter((x) => x.type === "video").every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Where it started", what: "lines", placeholder: "Started selling from my kitchen in 2021\n1,000 orders later", min: 1, max: 2, maxLen: 80, open: true,
        note: "Line 1: where it started, in your words. Line 2 (optional): where it is now, or a milestone like \"1,000 orders\". Only what you type goes on screen." },
      formats: FORMATS,
      preview: "next/at/p04.mp4?v=cb1221",
      poster: "next/at/p04.jpg?v=cb1221",
      build(A, words, ed, o) {
        o = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], o.format || {});
        const media = (ed && Array.isArray(ed.media) ? ed.media : []).filter((x) => x && (x.type === "video" || x.type === "image")).slice(0, MAX_ITEMS + 1);
        const vids = media.filter((x) => x.type === "video" && x.duration > 0.3);
        if (!vids.length) throw new Error(ASK_VIDEO);

        const typed = Array.isArray(o.labels) ? o.labels.map((x) => tidy(x, 80)).filter(Boolean) : [];
        const line1 = typed[0] || "", line2 = typed[1] || "";
        // the creator talks in their first video (the one transcribed): quiet captions then, and that clip is kept whole
        const talk = speechOk(words || [], vids[0].duration);
        if (!line1 && !talk) throw new Error(ASK_LINE);

        // 1) the clips: the old photo (first item, a video after it) for under a second, then today's moment
        const clips = [];
        let rest = media.slice();
        let flash = 0;
        if (media[0].type === "image" && media.slice(1).some((x) => x.type === "video")) {
          flash = Math.min(FLASH_MAX, F.flash || 0.8);
          clips.push({ mediaId: media[0].id, dur: flash });
          rest = media.slice(1);
        }
        const nowVids = rest.filter((x) => x.type === "video" && x.duration > 0.3);
        // quick half-second cuts across the footage open the video (never over talking: the words would repeat)
        let teaser = 0;
        if (F.teaser && !talk) {
          const picks = nowVids.length >= 3 ? nowVids.slice(0, 5).map((v) => [v, 0.5]) : nowVids.length === 2 ? [[nowVids[0], 0.35], [nowVids[1], 0.35], [nowVids[0], 0.7], [nowVids[1], 0.7]] : [[nowVids[0], 0.3], [nowVids[0], 0.55], [nowVids[0], 0.8]];
          picks.forEach(([v, at]) => {
            if (v.duration < 1.2) return;
            const a = Math.max(0, Math.min(v.duration - 0.5, v.duration * at));
            clips.push({ mediaId: v.id, in: a, out: a + 0.5 }); teaser += 0.5;
          });
        }
        const t0 = flash + teaser;   // where today's footage starts
        let total = t0, first = true;
        const single = nowVids.length === 1;
        for (const x of rest) {
          if (total >= CAP_ALL) break;
          let c;
          if (x.type === "image") c = { mediaId: x.id, dur: STILL, zoom: 1, kf: { zoom: [[0, 1, "linear"], [STILL, 1.05, "linear"]] } };
          else {
            if (!(x.duration > 0.3)) continue;
            const talking = talk && x.id === vids[0].id;
            const most = talking ? TALK_MAX : single ? CAP_ALL : F.per;
            const len = Math.min(x.duration, most, CAP_ALL - total + (talking ? TALK_MAX : 0));
            c = { mediaId: x.id, in: 0, out: Math.max(0.3, len) };
          }
          const d = c.dur != null ? c.dur : c.out - c.in;
          if (first && F.push) { c.zoom = 1.08; c.kf = { zoom: [[0, 1.08, "out"], [Math.min(1.4, d), 1, "linear"]] }; }
          first = false;
          clips.push(c); total += d;
        }
        if (F.fadeEnd && clips.length) clips[clips.length - 1].fadeOut = 0.8;
        const len = total;

        // 2) the words: only what the creator typed
        const texts = [];
        const px0 = F.px || LINE_PX, wt = F.weight || 600;
        const block = (s, y, start, dur, o2) => {
          if (!s || dur <= 0.1) return 0;
          const W = wrap(s, (o2 && o2.px) || px0, MAXW, MIN_PX, (o2 && o2.weight) || wt, 3);
          texts.push(text(Object.assign({ text: W.lines.join("\n"), start: start, dur: dur, size: U(W.px), weight: wt, y: y }, o2 || {}, { size: U(W.px) })));
          return W.lines.length * W.px * LEAD;   // the block's height in pixels
        };
        // line 2 under line 1: line 1's height decides where line 2 sits
        const pair = (y, start, dur, start2) => {
          const h1 = (wrap(line1, px0, MAXW, MIN_PX, wt, 3).lines.length * px0 * LEAD);
          block(line1, y, start, dur);
          if (line2) {
            const W2 = wrap(line2, px0, MAXW, MIN_PX, wt, 2), h2 = W2.lines.length * W2.px * LEAD;
            const y2 = y + (h1 / 2 + 24 + h2 / 2) / FH;
            block(line2, y2, start2 != null ? start2 : start, dur - ((start2 != null ? start2 : start) - start), start2 != null ? { animIn: "fade", animInLen: 0.4 } : null);
          }
        };
        const fadeOut = { animOut: "fade", animOutLen: 0.3 };
        let mode = F.text;
        const ms = isMilestone(line2) ? line2 : isMilestone(line1) && line1.length <= 32 ? line1 : "";
        if (mode === "milestone" && !ms) mode = "hold";
        if (mode === "intro" && !talk) mode = "open";   // no talking: line 1 over the start, at the top, then the footage plays clean

        if (line1) {
          if (mode === "hold") pair(F.y, 0, len);
          else if (mode === "stack") pair(F.y, 0, len, line2 ? Math.min(len - 1, Math.max(1.6, t0 + 1.2)) : null);
          else if (mode === "open") {
            const a = Math.min(3.2, Math.max(2.2, t0 + 1.8), len * 0.5);
            block(line1, F.y, 0, a, fadeOut);
            if (line2) { const b = Math.max(a + 1, len - 3.2); block(line2, F.y, b, len - b, { animIn: "fade", animInLen: 0.4 }); }
          } else if (mode === "swap") {
            if (line2) {
              const a = Math.max(t0, Math.min(2.2, len * 0.4));   // long enough to read, even when the old photo only flashes
              block(line1, F.y, 0, a, null);
              block(line2, F.y, a, len - a, null);
            } else block(line1, F.y, 0, len);
          } else if (mode === "end") {
            if (line2 && len > 6) {
              const b = len - 3;
              block(line1, F.y, 0, b, fadeOut);
              block(line2, F.y, b + 0.15, len - b - 0.15, { animIn: "fade", animInLen: 0.5 });
            } else block(line1, F.y, 0, len);
          } else if (mode === "milestone") {
            // the number line, bold and calm (no pop, no colour), the other line small under it
            const other = ms === line2 ? line1 : line2;
            const Wm = wrap(ms, 72, MAXW, 44, 800, 2), hm = Wm.lines.length * Wm.px * LEAD;
            texts.push(text({ text: Wm.lines.join("\n"), start: 0, dur: len, size: U(Wm.px), weight: 800, strokeW: 0, shOpacity: 0.45, shBlur: 0.3, y: F.y }));
            if (other) {
              const Wo = wrap(other, 40, MAXW, MIN_PX, 500, 3), ho = Wo.lines.length * Wo.px * LEAD;
              texts.push(text({ text: Wo.lines.join("\n"), start: 0, dur: len, size: U(Wo.px), weight: 500, y: F.y + (hm / 2 + 20 + ho / 2) / FH }));
            }
          } else if (mode === "intro") {
            const a = Math.min(3, len);
            block(line1, F.y, 0, a, fadeOut);
            if (line2) { const b = Math.max(a + 1, len - 3); block(line2, F.y, b, len - b, { animIn: "fade", animInLen: 0.4 }); }
          }
        }

        return {
          clips: clips,
          texts: texts,
          sfx: [],
          // captions only when someone talks; quiet ones, low, out of the line's way
          captions: talk ? { style: o.capStyle || F.cap, y: F.capY } : undefined,
          // 0.131.0: song-only when nobody talks, as in the best references (the creator can swap it)
          music: talk ? undefined : { query: "uplifting acoustic", gain: 0.6 },
          summary: (line1 ? "Line: \"" + line1 + "\"" + (line2 ? " / \"" + line2 + "\"" : "") : "Spoken, with captions") +
            "; " + clips.length + " clip" + (clips.length === 1 ? "" : "s") + (flash ? ", old photo first" : "") + ", " + len.toFixed(1) + " s, look " + F.id
        };
      }
    });
    return true;
  }

  // it can load before or after autotemplates.js
  if (!install()) {
    let tries = 0;
    const again = () => { if (!install() && ++tries < 40) setTimeout(again, 100); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", again, { once: true }); else setTimeout(again, 0);
  }
})();
