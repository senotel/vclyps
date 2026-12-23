/* ═══════════════════════════════════════════════════════════
   next/at/l03.js: Day in my life (owner) (auto template life-day-owner)
   Made from the wave-3 research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md, "1. Day in my
   life (owner)"). Folder: examples/wave3/L03-day-owner. Goal: follows (the viewer follows the person behind the shop).

   The real ones (a bakery owner's at 2.0M, 1.5M and 1.2M, a cafe owner's at 2.7M and 2.0M, a shop owner's ASMR day at
   15.5M) open on a strong first action (the door unlocked, the apron going on, a pan sizzling) with one small identity
   line, "day in my life as a bakery owner", said or typed. Then the day plays out in clips of 3 to 6 s, with a new
   place each time and now and then a small time stamp ("7:00am", "3:23pm home time"), and it ends leaving (the door,
   the apron off, the car). Calm: small white text or none, no effects, no counters.
     - the clips, in the order added, are the day: the first is the arrival, the last is leaving
     - talking: the app hears the FIRST video only. When it talks (an intro to camera, or a whole voice-over filmed as
       one clip), it opens the video; a long talk carries on under the day's clips (they play over it, muted), as the
       real voice-over ones do, with captions in the looks that have them
     - text: only the creator's words. Typed line 1 opens it, shown as typed ("day in my life as a bakery owner", or just "bakery owner"; nothing is added to it); the other
       typed lines are the day's moments and times ("7:00am", "3:23pm home time", "thanks for watching"), spread over
       the clips in order, the last on the last clip. Said times ("around 6:30am") show as said, only in looks without
       captions (never twice). No time is ever taken from the files or made up
     - a calm song from the free library (low under talking), or only the room's sound in the ASMR look
   No AI is asked, talking or not: the talking is read by code (the first sentence, the said "day in my life as …"
   line, the said times), so the template is free. Everything is plain clips, overlays and texts, editable after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp || ((v, a, b) => Math.min(b, Math.max(a, v)));
    const norm = T.norm || ((s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", SERIF = "Cormorant Garamond", SCRIPT = "Dancing Script", INK = "#141418";
    const PAD = 96;
    const MIN_ITEMS = 4, MAX_ITEMS = 24, MAX_LEN = 64;
    const BUDGET = 75;            // seconds: the music ones run about a minute
    const TALK_MAX = 45;          // the most talking kept
    const LONG_TALK = 8;          // talking longer than this carries on under the day's clips
    const MSG_NONE = "Add your clips first: your day from arriving to leaving, in order.";
    const MSG_FEW = "A day in your life needs a few moments: add at least 4 clips (arriving, two or more jobs, leaving), in the order they happened, then try again.";
    const MSG_SHORT = "Your clips are too short to show. Film a few seconds of each moment, then try again.";
    const MSG_PHOTOS = "This template plays your day as clips, so it needs at least one video. Add your clips (photos can go between them), then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 600) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—•*]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.5) s = s.slice(0, sp); }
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
      let z = min;
      words.forEach((x) => { while (z > 12 && widthOf(x, z, weight, font) > maxW) z -= 2; });
      return { lines: greedy(maxW, z), px: z };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 600, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.7, shBlur: 0.4, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.25 }, o);
    }

    /* ── the talking, read by code ── */
    const FILLERS = new Set("ooh oh ohh ooo ah yeah yea baby la na hey woah whoa ayy mmm".split(" "));
    function lyricsScore(words) {
      if (window.EthSpeech && window.EthSpeech.lyricsScore) return window.EthSpeech.lyricsScore(words);
      const ws = words.map((w) => norm(w.w)).filter(Boolean), n = ws.length;
      if (n < 6) return 0;
      const count = {}; let rep = 0, grams = 0;
      for (let k = 0; k + 3 < n; k++) { const g = ws.slice(k, k + 4).join(" "); grams++; count[g] = (count[g] || 0) + 1; }
      Object.keys(count).forEach((g) => { if (count[g] > 1) rep += count[g]; });
      return rep / Math.max(1, grams) + (2 * ws.filter((w) => FILLERS.has(w)).length) / n;
    }
    // real talking: 6+ words, at a talking pace where it is said, not a song
    function talks(words, dur) {
      if (words.length < 6) return false;
      const span = Math.max(1, words[words.length - 1].e - words[0].s);
      return words.length / span >= 1.2 && words.length / Math.max(1, dur) >= 0.45 && lyricsScore(words) < 0.5;
    }
    const ends = (w) => /[.?!]["”)]?$/.test(String(w.w));
    // the sentences, as said: [{ i0, i1, s, e }]
    function sentences(words) {
      const out = []; let i0 = 0;
      for (let i = 0; i < words.length; i++) {
        const nx = words[i + 1];
        if (ends(words[i]) || !nx || nx.s - words[i].e >= 0.6) { out.push({ i0: i0, i1: i, s: words[i0].s, e: words[i].e }); i0 = i + 1; }
      }
      return out;
    }
    // "day in my life as a bakery owner" (or "day in the life of …"), as said, to the end of its sentence
    function saidWho(words) {
      for (let i = 0; i + 3 < words.length; i++) {
        if (norm(words[i].w) !== "day" || norm(words[i + 1].w) !== "in" || !/^(my|the)$/.test(norm(words[i + 2].w)) || norm(words[i + 3].w) !== "life") continue;
        let j = i + 3;
        while (j + 1 < words.length && j - i < 13 && !ends(words[j]) && words[j + 1].s - words[j].e < 0.6) j++;
        const t = words.slice(i, j + 1).map((w) => String(w.w).trim())
          .filter((w) => !/^(u+m+|u+h+|e+r+m*|u+h+m+|hmm+)[,.!?]*$/i.test(w))      // the "um"s stay in the voice, not on screen
          .join(" ").replace(/\s+([,;:.!?])/g, "$1").replace(/,(\s*,)+/g, ",").replace(/[\s,;:.!?]+$/, "");
        return { text: t, s: words[i].s, e: words[j].e };
      }
      return null;
    }
    // the times said ("6:30am", "6 .30 am", "7 .30 a .m.", "3pm", "seven am"): [{ text, s }], shown as said
    const HOURS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
    function saidTimes(words) {
      let joined = "";
      const at = [];
      words.forEach((w, i) => { if (i) joined += " "; at.push(joined.length); joined += String(w.w); });
      const wordAt = (c) => { let k = 0; while (k + 1 < at.length && at[k + 1] <= c) k++; return k; };
      const out = [];
      const RE = /(^|[^\w.:])(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s*[:.]\s*(\d{2})|\s+(thirty|fifteen|forty[\s-]five))?\s*(a\s*\.?\s*m\b\.?|p\s*\.?\s*m\b\.?|o'?clock\b)/gi;
      let m;
      while ((m = RE.exec(joined))) {
        const h = /\d/.test(m[2]) ? +m[2] : HOURS[m[2].toLowerCase()];
        if (!(h >= 1 && h <= 12)) continue;
        const mm = m[3] || (m[4] ? { thirty: "30", fifteen: "15" }[m[4].toLowerCase()] || "45" : "");
        if (mm && +mm > 59) continue;
        const ap = m[5].toLowerCase().replace(/[\s.]/g, "");
        const t = h + (mm ? ":" + mm : "") + (ap === "am" || ap === "pm" ? ap : " o'clock");
        const k = wordAt(m.index + m[1].length);
        out.push({ text: t, s: words[k].s });
      }
      return out;
    }

    /* ── the typed lines ── */
    const SIGN_OFF = /\b(thanks? (you )?for watching|see you|that'?s (a|my|the) day|that'?s it|follow( along)?|bye|good ?night|until tomorrow|part \d+ tomorrow)\b/i;
    const STAMP = /^(?:at\s+|around\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)/i;
    // who they are: a whole line ("day in my life as a bakery owner", "DIML cafe owner") or a role ("bakery owner")
    function who(line) {
      const s = tidy(line, MAX_LEN);
      if (!s) return null;
      if (/\bday in (my|the) life\b|\bdiml\b|\ba day (with|in)\b|\bspend the day\b/i.test(s)) return { whole: s };
      // a role alone ("bakery owner") shows as typed: no heading is added to it (every word on screen is the creator's)
      return { role: s, line: s };
    }

    /* The looks. Each copies one real day-in-the-life video (ref).
       first / per / endHold: the opening clip's seconds (no talking), each moment's seconds, extra seconds on the last
       label:  how the identity line shows at the start (lDur seconds): small (small, in the middle) / low (small, low)
               / diml (small, a little low) / chip (bold, centre) / script (pink handwriting,
               typed on) / box (black on a white box, low) / top (big white title at the top) / caption (like a caption,
               low) / none. talkLabel: also shown when the talking says it (false: the voice carries it)
       cap:    captions while the first clip talks (null: none, as the real one), capY their height
       lines:  how the other typed lines and the times go: small (small, a little under the middle) / serif (italic
               serif lines in the middle) / boxes (white boxes, low, as typed) / caption (low, like a caption) /
               end (only a sign-off, on the last clip) / none
       stamps: said times shown (only without captions)
       sound:  music (a calm song; the room faint) / room (only the room's own sound)
       fast:   very quick cuts (cuts settle on the song's beat) */
    const FORMATS = [
      { id: "door-to-door", name: "Door to door", ref: "https://www.tiktok.com/@brookibakehouse/video/7511580851512069377",
        first: 4.0, per: 3.6, endHold: 1.4, label: "small", talkLabel: false, lDur: 3.0, cap: null, lines: "small", stamps: true, sound: "music", music: "calm acoustic" },
      { id: "apron", name: "Apron bookend", ref: "https://www.tiktok.com/@brookibakehouse/video/7464080808526105872",
        first: 4.4, per: 4.4, endHold: 1.2, label: "low", talkLabel: true, lDur: 3.4, cap: null, lines: "end", stamps: false, sound: "music", music: "warm acoustic" },
      { id: "problem", name: "Problem first", ref: "https://www.tiktok.com/@brookibakehouse/video/7483428516927638800",
        first: 4.0, per: 3.2, endHold: 2.0, label: "diml", talkLabel: true, lDur: 3.4, cap: "minimal", capY: 0.62, lines: "small", stamps: true, sound: "music", music: "upbeat acoustic" },
      { id: "centre-chip", name: "Centre chip", ref: "https://www.tiktok.com/@cherrysgoods/video/7684982844925562133",
        first: 4.2, per: 4.8, endHold: 1.4, label: "chip", talkLabel: true, lDur: 3.2, cap: null, lines: "serif", stamps: true, sound: "music", music: "soft indie" },
      { id: "part-two", name: "Chip, slower", ref: "https://www.tiktok.com/@cherrysgoods/video/7675291388518419719",
        first: 4.6, per: 5.4, endHold: 2.2, label: "chip", talkLabel: true, lDur: 3.6, cap: null, lines: "serif", stamps: true, sound: "music", music: "dreamy acoustic", ly: 900 },
      { id: "asmr-script", name: "Shop door script", ref: "https://www.tiktok.com/@stardustbyallie/video/7470675281934617898",
        first: 5.4, per: 6.0, endHold: 1.6, label: "script", talkLabel: true, lDur: 3.0, cap: null, lines: "none", stamps: false, sound: "room" },
      { id: "said-intro", name: "Said intro", ref: "https://www.tiktok.com/@cc.campbell/video/7608364884878740756",
        first: 4.0, per: 3.6, endHold: 1.2, label: "caption", talkLabel: false, lDur: 3.0, cap: "classic", capY: 0.72, lines: "caption", stamps: false, sound: "music", music: "upbeat acoustic" },
      { id: "no-text", name: "No text", ref: "https://www.tiktok.com/@cc.campbell/video/7281253515895262469",
        first: 4.0, per: 4.2, endHold: 1.8, label: "none", talkLabel: false, cap: null, lines: "none", stamps: false, sound: "music", music: "soft acoustic" },
      { id: "task-list", name: "Task list", ref: "https://www.tiktok.com/@twistedwestern/video/7288830234885934343",
        first: 4.0, per: 4.5, endHold: 1.4, label: "box", talkLabel: true, lDur: 3.4, cap: null, lines: "boxes", stamps: true, sound: "music", music: "upbeat acoustic" },
      { id: "big-title", name: "Big title, fast", ref: "https://www.tiktok.com/@williamhelfgott/video/7607572435302452511",
        first: 2.4, per: 1.7, endHold: 1.2, label: "top", talkLabel: true, lDur: 2.2, cap: null, lines: "end", stamps: false, sound: "music", music: "upbeat acoustic", fast: true },
      { id: "life-then-work", name: "Quiet captions", ref: "https://www.tiktok.com/@cc.campbell/video/7487739007397317943",
        first: 3.6, per: 4.4, endHold: 1.6, label: "caption", talkLabel: false, lDur: 3.0, cap: "minimal", capY: 0.74, lines: "caption", stamps: false, sound: "music", music: "soft acoustic" },
      { id: "follow-along", name: "Follow along", ref: "https://www.tiktok.com/@madisonleighco/video/7196452899562556714",
        first: 4.0, per: 4.0, endHold: 2.2, label: "small", talkLabel: false, lDur: 3.0, cap: "minimal", capY: 0.73, lines: "end", stamps: false, sound: "music", music: "soft acoustic", ly: 1400 }
    ];

    T.add({
      id: "life-day-owner", name: "Day in my life", lane: "life", look: "rank",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "A day of running your business, from arriving to leaving: short clips of each moment, your \"day in my life as a bakery owner\" line at the start in most looks, and your own times and notes if you type them. Talk in your first clip if you like (an intro, or the whole voice-over), or let a calm song (or the room's own sound) carry it.",
      steps: ["Film your day as it happens, a few seconds of each moment: arriving first, leaving last", "Type who you are (\"bakery owner\"), and any times or notes for the day, in order", "Ethlenos cuts your day together. You can change any of it after"],
      needs: [
        { id: "clips", say: "4 clips or more, in the order of your day: arriving first, leaving last (6 to 20 works best)", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= MIN_ITEMS },
        { id: "video", say: "At least one video (photos can go between them)", check: (m) => m.some((x) => x.type === "video") },
        { id: "film", say: "Open on a real first action: the door unlocked, the apron on, the oven on. End on leaving. Talking is optional: only your first video is heard, so put your intro (or the whole voice-over) there", tip: true },
        { id: "max", say: "Up to 24 clips", soft: true, check: (m) => m.length <= MAX_ITEMS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Who you are, and your day", what: "lines", placeholder: "day in my life as a bakery owner\n7:00am\nfirst batch out\n3:23pm home time\nthanks for watching", min: 0, max: 12, maxLen: MAX_LEN, open: true,
        note: "Line 1 opens the video, shown as you type it (\"day in my life as a bakery owner\", or just \"bakery owner\"). The other lines are times and moments of your day, spread over your clips in order; the last one lands on your last clip. Only your words go on screen: no times are added for you." },
      formats: FORMATS,
      preview: "next/at/l03.mp4?v=w3b",
      poster: "next/at/l03.jpg?v=w3b",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        let media = all.filter((m) => m.type === "image" || +m.duration > 0.3);
        if (!all.length) throw new Error(MSG_NONE);
        if (!all.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_SHORT);
        if (media.length < MIN_ITEMS) throw new Error(all.length >= MIN_ITEMS ? MSG_SHORT : MSG_FEW);
        const isImg = (m) => m.type === "image";
        const notes = [];
        const cutN = (Array.isArray(opt.labels) ? opt.labels : []).filter((x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim().length > MAX_LEN).length;
        if (cutN) notes.push(cutN + " of your lines " + (cutN === 1 ? "is" : "are") + " longer than " + MAX_LEN + " letters, so " + (cutN === 1 ? "its end was" : "their ends were") + " left out: shorten " + (cutN === 1 ? "it" : "them") + " to show " + (cutN === 1 ? "it" : "them") + " whole")

        // 1) the talking: the app hears the first video added
        const talkM = all.find((m) => m.type === "video") || null;
        const TD = talkM ? +talkM.duration || 0 : 0;
        let W = (words || []).filter((w) => w && norm(w.w) && isFinite(+w.s) && +w.s < TD).map((w) => ({ w: String(w.w), s: +w.s, e: Math.min(TD, isFinite(+w.e) && +w.e > +w.s ? +w.e : +w.s + 0.3) }));
        const talk = !!talkM && media.indexOf(talkM) >= 0 && talks(W, TD);
        if (!talk) W = [];
        let ta = 0, tb = 0;
        if (talk) {
          ta = Math.max(0, W[0].s - 0.25);
          tb = Math.min(TD, W[W.length - 1].e + 0.5);
          if (tb - ta > TALK_MAX) {
            const cut = sentences(W).filter((x) => x.e <= ta + TALK_MAX).pop();
            tb = Math.min(TD, (cut ? cut.e : ta + TALK_MAX) + 0.4);
            notes.push("talking kept to its first " + Math.round(tb - ta) + " s");
          }
          W = W.filter((w) => w.s < tb);
          // it opens the video (the hook), wherever it was added
          media = [talkM].concat(media.filter((m) => m !== talkM));
        }
        if (media.length > MAX_ITEMS) {
          const keep = [media[0]], mid = media.slice(1, -1), k = MAX_ITEMS - 2;
          for (let i = 0; i < k; i++) keep.push(mid[Math.round((i * (mid.length - 1)) / Math.max(1, k - 1))]);
          keep.push(media[media.length - 1]);
          notes.push((media.length - MAX_ITEMS) + " clips left out (24 at most)");
          media = keep;
        }

        // 2) the typed lines
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => tidy(x, MAX_LEN)).filter(Boolean) : [];
        const me = typed.length ? who(typed[0]) : null;
        const day = typed.slice(1);
        // a sign-off goes last whatever its place
        const dayLines = day.filter((l) => !SIGN_OFF.test(l)).concat(day.filter((l) => SIGN_OFF.test(l)));
        const said = talk ? saidWho(W) : null;

        // 3) the timeline: the talking (or the first clip), then the day
        const clips = [], broll = [], segs = [];   // segs: where each day moment is seen { s, e }
        let t = 0;
        const vol = F.sound === "music" ? 0.3 : 1;
        const rest = media.slice(1);
        const fast = !!F.fast;
        let hookEnd;
        // the window of a clip to use: the first from its start, the last toward its end, the others a little early
        const windowOf = (m, len, pos) => {
          const D = +m.duration, l = Math.min(len, D - 0.05), slack = Math.max(0, D - 0.05 - l);
          const s = pos === "first" ? Math.min(0.1, slack) : pos === "last" ? slack * 0.6 : slack * 0.3;
          return { a: +s.toFixed(3), b: +(s + l).toFixed(3), len: l };
        };
        let used = 0;   // how many of `rest` were laid over the talking
        if (talk) {
          clips.push({ mediaId: talkM.id, in: +ta.toFixed(3), out: +tb.toFixed(3), volume: 1 });
          const len = tb - ta;
          const S = sentences(W);
          const firstEnd = S.length ? S[0].e - ta : 3.5;
          hookEnd = clamp(firstEnd + 0.2, 2.5, Math.min(6, len));
          if (len > LONG_TALK && rest.length >= 2) {
            // the day plays over the voice, muted; the last sentence comes back on camera when it is short
            const last = S.length > 1 ? S[S.length - 1] : null;
            const close = last && tb - last.s <= 6 && last.s - ta - hookEnd >= 4 ? last.s - ta - 0.1 : len;
            const span = close - hookEnd;
            const per = fast ? F.per : Math.max(2.2, F.per * 0.85);
            const k = clamp(Math.round(span / per), 1, rest.length - 1);   // at least one clip is kept for after the talking
            const each = span / k;
            let at = hookEnd;
            for (let i = 0; i < k; i++) {
              const m = rest[i];
              const d = isImg(m) ? each : Math.min(each, +m.duration - 0.05);
              if (d > 0.4) {
                const w = isImg(m) ? null : windowOf(m, d, "mid");
                broll.push(Object.assign({ mediaId: m.id, start: +at.toFixed(3), dur: +d.toFixed(3), x: 0.5, y: 0.5, scale: 1, cell: { w: 1, h: 1 }, shape: "square", name: "day " + (i + 1) },
                  w ? { in: w.a } : {}));
                segs.push({ s: at, e: at + d, over: true });
              }
              at += each;
            }
            used = k;
          }
          t = len;
        } else {
          const m = media[0];
          if (isImg(m)) { const d = Math.min(F.first, 3); clips.push({ mediaId: m.id, dur: d, kf: { zoom: [[0, 1, "linear"], [d, 1.05, "linear"]] } }); t = d; }
          else { const w = windowOf(m, F.first, "first"); clips.push({ mediaId: m.id, in: w.a, out: w.b, volume: vol }); t = w.len; }
          hookEnd = t;
        }
        const talkEnd = t;
        // the rest of the day, after the talking
        let after = rest.slice(used);
        const want = after.map((m, i) => (i === after.length - 1 ? F.per + F.endHold : F.per));
        let sum = want.reduce((a, b) => a + b, 0);
        if (t + sum > BUDGET && after.length > 1) {
          const room = Math.max(after.length * 1.2, BUDGET - t - F.endHold);
          const k = clamp(room / Math.max(0.1, sum - F.endHold), 0.3, 1);
          want.forEach((v, i) => { want[i] = i === after.length - 1 ? Math.max(1.6, F.per * k) + F.endHold : Math.max(fast ? 1.0 : 1.6, v * k); });
        }
        after.forEach((m, i) => {
          const isLast = i === after.length - 1;
          let len = want[i];
          if (isImg(m)) {
            len = Math.min(len, isLast ? 3.6 : 2.8);
            clips.push({ mediaId: m.id, dur: +len.toFixed(3), kf: { zoom: [[0, 1, "linear"], [len, 1.05, "linear"]] } });
          } else {
            const w = windowOf(m, len, isLast ? "last" : "mid");
            if (w.len < 0.3) return;
            len = w.len;
            clips.push({ mediaId: m.id, in: w.a, out: w.b, volume: vol });
          }
          segs.push({ s: t, e: t + len, over: false });
          t += len;
        });
        const total = t;
        if (!segs.length && clips.length < 2) throw new Error(MSG_SHORT);

        // 4) the words
        const texts = [];
        const capOn = talk && !!(opt.capStyle || F.cap);
        const skip = [];
        let labelEnd = 0;
        // the identity line: typed wins; else, said ("day in my life as …") when the look shows it over talking
        let L = null;
        if (F.label !== "none") {
          // a typed role the voice says in full ("bakery owner" in "day in my life as a bakery owner"): the said line
          if (me && me.role && said && F.talkLabel && (" " + norm(said.text) + " ").indexOf(" " + norm(me.role) + " ") >= 0) L = { whole: said.text, said: true };
          else if (me) L = me;
          else if (said && F.talkLabel) L = { whole: said.text, said: true };
          if (talk && !F.talkLabel && !me) L = null;
          if (talk && !F.talkLabel && me && said) L = null;   // the voice says it already
        }
        if (L) {
          // under captions, a said line stays up until the voice has finished it (the captions skip that span)
          const d = Math.min(Math.max(F.lDur || 3, capOn && L.said && said ? said.e + 0.3 : 0), total - 0.4);
          const line = L.whole || L.line;
          const st = F.label === "script" ? 0.4 : 0;
          if (F.label === "small" || F.label === "low" || F.label === "caption") {
            const big = F.label === "caption";
            const A1 = wrapN(line, big ? 50 : 50, big ? 820 : 720, 34, 600, 3);
            const y = F.label === "low" ? 1530 : F.label === "caption" ? 1380 : (F.ly || 960);
            texts.push(text({ text: A1.lines.join("\n"), start: st, dur: d, size: U(A1.px), weight: 600, y: y / FH, strokeW: big ? 0.06 : 0 }));
          } else if (F.label === "diml") {
            const s = line;
            const A1 = wrapN(s, 46, 760, 32, 600, 2);
            texts.push(text({ text: A1.lines.join("\n"), start: 0, dur: d, size: U(A1.px), weight: 500, y: 1360 / FH }));
          } else if (F.label === "chip") {
            const A1 = wrapN(line, 52, 700, 32, 700, 3);
            texts.push(text({ text: A1.lines.join("\n"), start: 0, dur: d, size: U(A1.px), weight: 700, y: (F.ly || 960) / FH, lineH: 1.08 }));
          } else if (F.label === "script") {
            const A1 = wrapN(line, 60, 820, 40, 700, 2, SCRIPT);
            texts.push(text({ text: A1.lines.join("\n"), start: st, dur: d, size: U(A1.px), weight: 700, font: SCRIPT, color: "#ff6fae", strokeColor: "#ffffff", strokeW: 0.1, shOpacity: 0.35,
              y: 900 / FH, animIn: "type", animInLen: Math.min(1.8, 0.05 * line.length + 0.4) }));
          } else if (F.label === "box") {
            const A1 = wrapN(L.said ? line.charAt(0).toUpperCase() + line.slice(1) : line, 42, 760, 30, 600, 2);
            texts.push(text({ text: A1.lines.join("\n"), start: 0, dur: d, size: U(A1.px), weight: 600, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.25, y: 1500 / FH }));
          } else if (F.label === "top") {
            const A1 = wrapN(L.said ? line.charAt(0).toUpperCase() + line.slice(1) : line, 64, 760, 40, 600, 4);
            texts.push(text({ text: A1.lines.join("\n"), start: 0, dur: d, size: U(A1.px), weight: 600, y: (300 + (A1.lines.length - 1) * A1.px * 0.6) / FH }));
          }
          labelEnd = st + d;
          // over talking with captions, the captions step aside while the line is up (never the same words twice)
          if (capOn) skip.push({ s: 0, e: labelEnd + 0.1 });
        } else if (!me && !talk && F.label !== "none") notes.push("type your opening line on line 1 (\"day in my life as a bakery owner\") to open with it");

        // the day's lines, spread over the moments (not under captions), the last on the last one
        const lineStyle = (s, st, du) => {
          if (F.lines === "serif") {
            const A1 = wrapN(s, 46, 600, 32, 600, 3, SERIF);
            return text({ text: A1.lines.join("\n"), start: st, dur: du, size: U(A1.px), weight: 600, font: SERIF, italic: true, y: ((F.ly || 960) + 0) / FH });
          }
          if (F.lines === "boxes") {
            // as typed: no numbers are added (type "1. ..." to number them)
            const A1 = wrapN(s, 40, 820, 28, 500, 2);
            return text({ text: A1.lines.join("\n"), start: st, dur: du, size: U(A1.px), weight: 500, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.96, boxRadius: 0.25, y: 1500 / FH });
          }
          if (F.lines === "caption") {
            const A1 = wrapN(s, 44, 820, 30, 600, 2);
            return text({ text: A1.lines.join("\n"), start: st, dur: du, size: U(A1.px), weight: 600, strokeW: 0.06, y: 1400 / FH });
          }
          const A1 = wrapN(s, 46, 680, 32, 500, 3);   // small (and the end-only sign-off)
          return text({ text: A1.lines.join("\n"), start: st, dur: du, size: U(A1.px), weight: 500, y: (F.ly || 1080) / FH });
        };
        const busy = [];   // the times a day line is up
        let placed = 0;
        const slots = segs.filter((g) => !(capOn && g.s < talkEnd - 0.05));
        if (F.lines !== "none" && dayLines.length && slots.length) {
          let use = dayLines;
          if (F.lines === "end") use = dayLines.filter((l) => SIGN_OFF.test(l)).slice(-1);
          const m = Math.min(use.length, slots.length);
          const pick = use.length > m ? use.slice(0, m - 1).concat(use[use.length - 1]) : use.slice(0, m);
          for (let k = 0; k < m; k++) {
            const at = F.lines === "end" ? slots.length - 1 : m === 1 ? 0 : Math.round((k * (slots.length - 1)) / (m - 1));
            const g = slots[at];
            const s = Math.max(g.s + 0.15, labelEnd + 0.15), e = g.e - 0.1;
            if (e - s < 0.8 || busy.some((b) => b.s < e && s < b.e)) continue;
            texts.push(lineStyle(pick[k], s, e - s));
            busy.push({ s: s, e: e });
            placed++;
          }
          if (placed < dayLines.length && F.lines !== "end") notes.push("only " + placed + " of your " + dayLines.length + " day lines fit (one per moment)");
        }
        // said times, as said, where nothing else is up (only in looks without captions)
        let stamped = 0;
        if (F.stamps && talk && !capOn) {
          // a time the creator also typed shows once (as typed), never twice
          const typedT = typed.map((l) => " " + norm(l).replace(/\s+/g, "") + " ");
          saidTimes(W).forEach((x) => {
            const tk = norm(x.text).replace(/\s+/g, "");
            if (typedT.some((l) => l.indexOf(tk) >= 0)) return;
            const s = x.s - ta, e = Math.min(s + 2.6, total - 0.1);
            if (s < labelEnd + 0.1 || e - s < 1 || busy.some((b) => b.s < e + 0.2 && s < b.e + 0.2)) return;
            texts.push(lineStyle(x.text, s, e - s, 0));
            busy.push({ s: s, e: e });
            stamped++;
          });
        }
        if (F.lines === "none" && dayLines.length) notes.push("this look shows no day lines, as the real one; pick Door to door or Centre chip to show yours");

        const music = F.sound === "music" ? { query: F.music || "calm acoustic", gain: talk ? 0.18 : 0.55 } : undefined;
        return {
          clips: clips,
          broll: broll,
          texts: texts,
          sfx: [],
          music: music,
          beat: !!music && !talk,
          captions: capOn ? { style: opt.capStyle || F.cap, y: F.capY, skip: skip } : undefined,
          summary: "Your day in " + (clips.length + broll.length) + " moments, " + total.toFixed(1) + " s" +
            (talk ? (broll.length ? ", your talking runs under " + broll.length + " clips" : ", your talking opens it") + (capOn ? " with captions" : "") : "") +
            (L ? ", opening line \"" + (L.whole || L.line).replace(/\n/g, " ") + "\"" + (L.said ? " (as you said it)" : "") : "") +
            (placed ? ", " + placed + " of your day lines" : "") + (stamped ? ", " + stamped + " time" + (stamped === 1 ? "" : "s") + " as you said " + (stamped === 1 ? "it" : "them") : "") +
            (F.sound === "music" ? ", a calm song" : ", the room's own sound") + (notes.length ? " (" + notes.join("; ") + ")" : "") + "."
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
