/* ═══════════════════════════════════════════════════════════
   next/at/v05.js: Can you make me… (auto template work-custom-request)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "3. Can you make me… (custom request)"). Folder: examples/wave3/V05-custom-request. Goal: convert (custom orders
   and DMs: the viewer sees that this maker will make the odd thing they want).

   The real ones: a customer's odd request is the hook, on screen from the first frame (a small white box at the top,
   or read out by the maker), then each try or each order is held up to the lens ("mm-hmm"), and the finished piece
   is the payoff, held still at the end. Two ways people film it, both work here:
     - a skit: one short take per try (the maker holding each version to the lens), the last one the final piece
     - real orders: the maker's intro (talking), then the making and each finished piece, a name for each order typed
   What goes on screen is only what the creator types: line 1 the request, the next lines a name for each clip
   (optional). Nothing else is written: no prices, no counts, no "custom made" claims.
     - the clips, in the order added; each try keeps its own sound (the "mm-hmm" is the joke); the last is held
     - a photo added first, before any video, is the customer's picture ("a case that matches my cake"): some looks
       keep it in a corner or put it beside the final piece at the end
     - the first video is heard (the app transcribes only that one): if the maker talks there, the looks with
       captions show them, kept off while the request box says the same words
   No AI is asked (the request is typed), so it is free. Everything is plain editor clips, overlays and texts, so
   all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp, norm = T.norm;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", INK = "#141418", WHITE = "#ffffff";
    const MAX_CLIPS = 12, MAX_REQ = 90, MAX_TAG = 24, MAX_LEN = 75, PHOTO = 1.8;
    const MSG_NONE = "Add your clips first: each version you hold up (or each order), the finished piece last.";
    const MSG_PHOTOS = "This template needs at least one video of you holding up what you made. Add your clips (photos can go between them), then try again.";
    const MSG_SHORT = "Your clips are too short to show the pieces. Film a few seconds of each one held up to the camera, then try again.";
    const MSG_ONE = "Add at least two clips (each try, then the finished piece), or one video of a few seconds or more, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // a line into at most `most` lines no wider than maxW: the fewest lines, balanced, at the biggest size from px down to
    // min; null when it can't fit (the caller then shows nothing rather than a line cut off)
    function wrap(t, px, maxW, min, weight, most, font) {
      const ws = String(t).split(" ").filter(Boolean), M = Math.min(most || 2, ws.length);
      if (!ws.length) return null;
      const wd = (s, z) => widthOf(s, z, weight, font);
      const split = (n, z) => {
        if (n === 1) return { m: wd(ws.join(" "), z), lines: [ws.join(" ")] };
        let best = null;
        const go = (from, left, acc) => {
          if (left === 1) {
            const lines = acc.concat([ws.slice(from).join(" ")]), m = Math.max.apply(null, lines.map((x) => wd(x, z)));
            if (!best || m < best.m) best = { m: m, lines: lines };
            return;
          }
          for (let k = from + 1; ws.length - k >= left - 1; k++) go(k, left - 1, acc.concat([ws.slice(from, k).join(" ")]));
        };
        go(0, n, []);
        return best;
      };
      for (let z = px; z >= min; z -= 2) for (let n = 1; n <= M; n++) { const b = split(n, z); if (b && b.m <= maxW) return { lines: b.lines, px: z }; }
      return null;
    }
    function text(o) {
      return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: false,
        x: 0.5, y: 0.5, lineH: 1.16, animIn: "fade", animInLen: 0.2 }, o);
    }
    // typed text: one line, outer spaces and stray separators off; never longer than n letters (cut at a word)
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;\-–—]+|[\s,;\-–—]+$/g, "");
      if (s.length > n) {
        // too long for the layout: cut at a word, never mid-word, and marked as cut (…) so it never reads as a different line
        s = s.slice(0, n + 1); const sp = s.lastIndexOf(" "); s = sp > 0 ? s.slice(0, sp) : s.slice(0, n);
        s = s.replace(/\s+(?:a|an|the|to|of|and|or|but|so|in|on|at|for|with|is|it|if)$/i, "").replace(/[\s,;:.\-–—]+$/, "") + "…";
      }
      return s.trim();
    }

    async function loudness(ed, id) {
      if (!ed || typeof ed.peaks !== "function") return null;
      try { return await Promise.race([ed.peaks(id), new Promise((r) => setTimeout(() => r(null), 8000))]); } catch (e) { return null; }
    }
    // where the sound is in a clip (seconds): the first and last moment clearly louder than its quiet parts; null if flat
    function soundSpan(pk, pps, D) {
      if (!pk || !pk.length) return null;
      const n = Math.min(pk.length, Math.round(D * pps));
      if (n < 5) return null;
      let mx = 0, sum = 0;
      for (let i = 0; i < n; i++) { const v = +pk[i] || 0; if (v > mx) mx = v; sum += v; }
      const avg = sum / n;
      if (mx < 0.06 || mx < avg * 1.8) return null;
      const th = Math.max(0.05, avg + (mx - avg) * 0.35);
      let a = -1, b = -1;
      for (let i = 0; i < n; i++) if ((+pk[i] || 0) >= th) { if (a < 0) a = i; b = i; }
      return a < 0 ? null : { s: a / pps, e: (b + 1) / pps };
    }

    /* The looks. Each copies one real "can you make me" video (ref), or is made plain. What build() reads:
       req:   where the typed request goes: "box" (a small white box at the top, the whole video) | "plain" (white words
              at the top for the first seconds) | "bubble" (a message bubble for the first seconds) | "low" (a small low
              line, the whole video) | "read" (centred like a caption on the first clip; left off when the maker reads
              it out, since the captions show it then)
       per:   seconds of each try at most (a longer clip is cut to its sound); end: seconds of the final piece at most
       hold:  a slow push-in on the final piece; tags: the typed clip names, "chip" (under the request) | "corner" | none
       inset: the customer's photo kept in the top-right corner; split: the final piece beside the customer's photo
              (or beside the first try) at the end; lead: seconds of the final piece first (muted)
       fast:  the tries between the first and the last at 2x, muted; mute + music: a song instead of the clips' sound
       cap / capY: captions on the first video when the maker talks there */
    const FORMATS = [
      { id: "request-box", name: "Request on top", ref: "https://www.tiktok.com/@abbyrosecases/video/7652526069110639886",
        req: "box", per: 6, end: 3.2, hold: true, tags: "chip", cap: "" },
      { id: "their-photo", name: "Their photo", ref: "https://www.tiktok.com/@abbyrosecases/video/7678528137575025933",
        req: "box", per: 6, end: 3.0, hold: false, tags: "chip", inset: true, split: "photo", cap: "" },
      { id: "order-chips", name: "Order chips", ref: "https://www.tiktok.com/@abbyrosecases/video/7699167394886896910",
        req: "plain", reqFor: 3.2, per: 7, end: 3.4, hold: true, tags: "chip", cap: "classic", capY: 0.7 },
      { id: "read-out", name: "Read it out", ref: "https://www.tiktok.com/@new9_crystal/video/7496505389798772014",
        req: "read", per: 5, end: 3.2, hold: true, tags: "none", cap: "classic", capY: 0.5 },
      { id: "message", name: "Message bubble", ref: "https://www.tiktok.com/@bellabelleshoes/video/7469812286597631262",
        req: "bubble", reqFor: 3.2, per: 4.5, end: 3.0, hold: true, tags: "none", cap: "" },
      { id: "low-line", name: "Low line", ref: "https://www.tiktok.com/@new9_crystal/video/7496505389798772014",
        req: "low", per: 6, end: 3.2, hold: false, tags: "none", cap: "" },
      { id: "quick-tries", name: "Quick tries", ref: "https://www.tiktok.com/@abbyrosecases/video/7652526069110639886",
        req: "box", per: 2.6, end: 3.6, hold: true, tags: "none", cap: "" },
      { id: "reaction", name: "Their reaction", ref: "https://www.tiktok.com/@shopgirlscrew/video/7359004106851224878",
        req: "plain", reqFor: 3.0, per: 6, end: 4.0, hold: false, tags: "none", fast: true, cap: "minimal", capY: 0.72 },
      { id: "first-to-final", name: "First try to final", ref: "https://www.tiktok.com/@glowing_gallery/video/7297302601220115745",
        req: "plain", reqFor: 3.0, per: 5, end: 3.0, hold: false, tags: "corner", split: "first", cap: "" },
      { id: "with-song", name: "With a song", ref: "https://www.tiktok.com/@kozopk.com/video/7609627975620758804",
        req: "low", reqFor: 3.4, per: 3.4, end: 3.0, hold: true, tags: "none", mute: true, music: "soft pop", cap: "" },
      { id: "final-first", name: "Final first", ref: "made",
        req: "box", per: 5, end: 3.0, hold: true, tags: "chip", lead: 1.4, cap: "" }
    ];
    // what a look leaves out when it doesn't name it (formats[0] sets keys the others must not inherit)
    const QUIET = { req: "box", reqFor: 0, per: 6, end: 3, hold: false, tags: "none", inset: false, split: "", lead: 0, fast: false, mute: false, music: "", cap: "", capY: 0.7 };

    T.add({
      id: "work-custom-request", name: "Can you make me…", lane: "work", look: "rank",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "A customer's odd request is the hook, typed by you and on screen from the first second. Then each try you hold up to the camera (or each order you make), and the finished piece held at the end.",
      steps: ["Film each try held up to the camera, or each order as you make it. The finished piece goes last", "Type the request as your customer asked it, and a name for each clip if you like", "Ethlenos cuts your clips around the request. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in order: each version you hold up (or each order), the finished piece last. One video filmed start to finish works too", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 2 || m.some((x) => x.type === "video" && +x.duration >= 4) },
        { id: "video", say: "At least one video of you holding up what you made", check: (m) => m.some((x) => x.type === "video") },
        { id: "film", say: "Hold each piece close to the camera for a few seconds. Talking is optional: only your first video is heard, so read the request or say your intro there. A photo added first is your customer's picture (the cake, the outfit)", tip: true },
        { id: "max", say: "Up to 12 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "The request, then a name for each clip if you like", what: "request", placeholder: "pov: you ask for a cake that matches your sneakers\nMaya's order\nJo's order", min: 1, max: 1 + 8, maxLen: MAX_REQ, open: true,
        note: "Line 1 is the request, as your customer asked it. It is the hook, on screen from the first second. Any next lines name your clips in order (\"Maya's order\"); some looks show them. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/v05.mp4?v=w3",
      poster: "next/at/v05.jpg?v=w3",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, QUIET, opt.format && typeof opt.format === "object" ? opt.format : FORMATS[0]);
        const pps = (ed && +ed.peaksPerSec) || 50;
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        if (!all.length) throw new Error(MSG_NONE);
        if (!all.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        let media = all.filter((m) => m.type === "image" || +m.duration >= 0.6);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_SHORT);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS); }
        if (media.length < 2 && !(media[0].type === "video" && +media[0].duration >= 3)) throw new Error(MSG_ONE);
        const isImg = (m) => m.type === "image";

        // the typed lines: the request, then one name per clip in the order added (an empty line skips a clip)
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)) : [];
        // 0.153.0 the last check on every word that goes on screen (ET.keepSaid): typed (or said) only
        const BAG = T.saidBag ? T.saidBag(words || [], typed) : null;
        const said = (s) => (T.keepSaid ? T.keepSaid(s, words || [], typed, BAG) : String(s || ""));
        const REQ = said(tidy(typed[0] || "", MAX_REQ));
        const tagOf = (mi) => said(tidy(typed[mi + 1] || "", MAX_TAG));

        // the customer's photo: a photo added first, before the videos (only when there is more to show after it)
        const refPhoto = media.length >= 3 && isImg(media[0]) ? media[0] : null;

        // the first video is the one the app heard: the words belong to it
        const W = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s)).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) && +w.e > +w.s ? +w.e : +w.s + 0.3 }))
          .sort((a, b) => a.s - b.s);
        const vids = media.filter((m) => m.type === "video");
        const talkM = W.length ? (vids.find((m) => Math.abs(+m.duration - (+ed.length || 0)) < 0.6) || vids[0]) : null;
        const talk = talkM ? W.filter((w) => w.s < +talkM.duration - 0.05) : [];
        const talks = talk.length >= 3;
        /* where the talking really starts: past a lone "um" and past a false start (the same 2-3 words said twice in a
           row in the first few words: "today we have, today we have three orders" starts at the second one) */
        let k0 = 0;
        if (talks) {
          const tn = talk.map((w) => norm(w.w));
          const FILL = /^(um+|uh+|er+|erm|hmm|so|okay|ok|well|like)$/;
          for (let i = 0; i < Math.min(8, tn.length); i++) for (let L = 3; L >= 2; L--) {
            if (i + 2 * L > tn.length) continue;
            let same = true; for (let q = 0; q < L; q++) if (tn[i + q] !== tn[i + L + q]) { same = false; break; }
            if (same && i + L > k0) { k0 = i + L; i = 99; break; }
          }
          while (k0 < tn.length - 3 && FILL.test(tn[k0])) k0++;
          // never past the request read out loud (that is the hook)
          if (k0 > 0 && talk[k0].s - talk[0].s > 6) k0 = 0;
        }
        const talkFrom = talks ? Math.max(0, talk[k0].s - 0.2, k0 > 0 ? talk[k0 - 1].e + 0.02 : 0) : 0;

        // ── 1) a piece of each clip: { m, mi, in, out } for a video, { m, mi, dur } for a photo ──
        const n = media.length, lastI = n - 1;
        const pieces = [];
        for (let mi = 0; mi < n; mi++) {
          const m = media[mi];
          if (isImg(m)) { pieces.push({ m: m, mi: mi, dur: mi === lastI ? F.end : m === refPhoto ? 2.2 : PHOTO, img: true }); continue; }
          const D = +m.duration;
          if (n === 1) {
            // one video, start to finish: the quiet start before the first word (or sound) goes, the rest is kept
            let a = 0, b = D;
            if (m === talkM && talks) { a = talkFrom; }
            else { const sp = soundSpan(await loudness(ed, m.id), pps, D); if (sp && sp.s > 0.6) a = Math.max(0, sp.s - 0.25); }
            b = Math.min(D, a + MAX_LEN);
            pieces.push({ m: m, mi: mi, in: a, out: b });
            continue;
          }
          if (m === talkM && talks && mi !== lastI) {
            // the maker talking: from just before the first word to just after the last (cut at a sentence end past 16 s)
            let a = talkFrom, j = talk.length - 1;
            const cap = a + 16;
            if (talk[j].e > cap) {
              let k = j; while (k > 0 && (talk[k].e > cap || !/[.!?]$/.test(talk[k].w.trim()))) k--;
              if (k <= 0) { k = j; while (k > 0 && talk[k].e > cap) k--; }
              j = Math.max(0, k);
            }
            pieces.push({ m: m, mi: mi, in: a, out: Math.min(D, talk[j].e + 0.45), talk: true });
            continue;
          }
          const want = mi === lastI ? F.end : F.per;
          if (D <= want + 0.3) { pieces.push({ m: m, mi: mi, in: Math.min(0.05, D * 0.05), out: D }); continue; }
          let a;
          if (mi === lastI) a = D - want;   // the final piece: its last seconds, as it is held up
          else {
            const sp = soundSpan(await loudness(ed, m.id), pps, D);
            // a try with talking: from just before the sound; a silent one: late in the take, where the piece is held up
            a = sp ? clamp(sp.s - 0.25, 0, D - want) : clamp(D * 0.85 - want, 0, D - want);
          }
          pieces.push({ m: m, mi: mi, in: a, out: a + want });
        }
        // keep it short: the tries in the middle give way first (never below 1.2 s)
        const lenOf = (p) => (p.img ? p.dur : (p.out - p.in) / (F.fast && p.mi > 0 && p.mi < lastI && !p.talk ? 2 : 1));
        let sum = pieces.reduce((s, p) => s + lenOf(p), 0);
        if (sum > MAX_LEN && pieces.length > 2) {
          const mids = pieces.slice(1, -1).filter((p) => !p.talk);
          const fixed = sum - mids.reduce((s, p) => s + lenOf(p), 0), k = Math.max(0.1, (MAX_LEN - fixed) / Math.max(0.1, sum - fixed));
          mids.forEach((p) => { if (p.img) p.dur = Math.max(1.2, p.dur * k); else p.out = p.in + Math.max(1.2, (p.out - p.in) * k); });
          sum = pieces.reduce((s, p) => s + lenOf(p), 0);
        }
        if (sum < 2) throw new Error(MSG_SHORT);
        const finalP = pieces[pieces.length - 1];
        // re-audit 2026-12-22: the looks that read a clip again (the split end, the final piece first) never stop a read
        // just short of its clip's end (the fast export aborts then, app-hunt B15): such a read runs to the end
        if (F.split || F.lead) pieces.forEach((p) => { if (p.img || p.talk) return; const gap = +p.m.duration - p.out; if (gap > 0.001 && gap < 0.6) p.out = +p.m.duration; });

        // ── 2) the timeline ──
        const clips = [];
        let t = 0, leadLen = 0;
        if (F.lead && pieces.length > 1 && !finalP.img && finalP.out - finalP.in >= F.lead + 0.4) {
          // the finished piece first, for a moment (its last seconds, muted), then back to the request
          clips.push({ mediaId: finalP.m.id, in: +(finalP.out - F.lead).toFixed(3), out: +finalP.out.toFixed(3), speed: 1, muted: true, volume: 0 });
          t = leadLen = F.lead;
        }
        pieces.forEach((p, k) => {
          p.s = t;
          const fast = F.fast && k > 0 && k < pieces.length - 1 && !p.talk && !p.img;
          const mute = F.mute || fast;
          let c;
          if (p.img) c = { mediaId: p.m.id, dur: +p.dur.toFixed(3) };
          else c = { mediaId: p.m.id, in: +p.in.toFixed(3), out: +p.out.toFixed(3), speed: fast ? 2 : 1, muted: mute, volume: mute ? 0 : 1 };
          const d = lenOf(p);
          // a photo moves a little; the final piece pushes in slowly as it is held (the "hold" looks)
          if (p.img) c.kf = { zoom: [[0, 1, "linear"], [+d.toFixed(3), 1.05, "linear"]] };
          else if (p === finalP && F.hold) c.kf = { zoom: [[0, 1, "linear"], [+Math.max(0, d - 2.2).toFixed(3), 1, "smooth"], [+d.toFixed(3), 1.07, "linear"]] };
          clips.push(c);
          t += d; p.e = t;
        });
        let len = t;

        // ── 3) the side-by-side end: the final piece beside the customer's photo, or beside the first try ──
        const broll = [];
        let splitS = null, splitWith = "";
        if (F.split && pieces.length >= 2) {
          const other = F.split === "photo" ? (refPhoto ? pieces.find((p) => p.m === refPhoto) : null)
            : pieces.find((p) => p !== finalP && !p.talk && p.m !== refPhoto) || null;
          if (other && other !== finalP) {
            let Z = 2.4;
            if (!finalP.img) Z = Math.min(Z, +finalP.m.duration);
            if (!other.img) Z = Math.min(Z, +other.m.duration);
            if (Z >= 1) {
              Z = +Z.toFixed(3);
              const fin = finalP.img ? { mediaId: finalP.m.id, dur: Z } : (() => { const a = +clamp(finalP.out - Z, 0, +finalP.m.duration - Z).toFixed(3); return { mediaId: finalP.m.id, in: a, out: +(a + Z).toFixed(3), speed: 1, muted: true, volume: 0, a: a }; })();
              const finIn = fin.a; delete fin.a;
              clips.push(fin);
              splitS = len; len += Z;
              const otherIn = other.img ? 0 : +clamp(other.out - Z, 0, +other.m.duration - Z).toFixed(3);
              // the first try (or their photo) on the left, the final piece on the right
              broll.push(Object.assign({ mediaId: other.m.id, start: +splitS.toFixed(3), dur: Z, x: 0.25, y: 0.5, scale: 0.5, cell: { w: 0.5, h: 1 }, shape: "square", name: other.m === refPhoto ? "their photo" : "the first try" }, other.img ? {} : { in: otherIn }));
              broll.push(Object.assign({ mediaId: finalP.m.id, start: +splitS.toFixed(3), dur: Z, x: 0.75, y: 0.5, scale: 0.5, cell: { w: 0.5, h: 1 }, shape: "square", name: "the final piece" }, finalP.img ? {} : { in: finIn }));
              splitWith = other.m === refPhoto ? "their photo" : "the first try";
            }
          }
        }

        // ── 4) the customer's photo in the corner, after it has been shown, until the end (or the split) ──
        if (F.inset && refPhoto) {
          const rp = pieces.find((p) => p.m === refPhoto);
          const st = rp ? rp.e : 0, until = splitS != null ? splitS : len;
          if (until - st > 1.5) broll.push({ mediaId: refPhoto.id, start: +st.toFixed(3), dur: +(until - st).toFixed(3), x: 0.8, y: 0.3, scale: 0.24, shape: "square", name: "their photo" });
        }

        // ── 5) the typed words ──
        const texts = [], skip = [];
        const t0 = leadLen;   // the request starts on the first clip (after a "final first" lead)
        const textEnd = splitS != null ? splitS : len;
        const out = (s, d) => (s + d < len - 0.05 ? { animOut: "fade", animOutLen: 0.25 } : {});
        // where the maker says the request out loud (3+ of its words in a row), in edit seconds
        const talkP = pieces.find((p) => p.talk || (p.m === talkM && talks));
        const toEdit = (p, s) => p.s + (clamp(s, p.in, p.out) - p.in) / (F.fast && p !== pieces[0] && p !== finalP && !p.talk ? 2 : 1);
        let readAt = null;
        if (REQ && talkP && !talkP.img) {
          const rq = norm(REQ).split(" ").filter(Boolean), tw = talk.map((w) => norm(w.w));
          for (let i = 0; i < tw.length && !readAt; i++) {
            for (let a = 0; a < rq.length; a++) {
              let k = 0; while (i + k < tw.length && a + k < rq.length && tw[i + k] === rq[a + k]) k++;
              if (k >= 3) { readAt = { s: talk[i].s, e: talk[i + k - 1].e }; break; }
            }
          }
          if (readAt) {
            // the caption saying the request stays off while the request is on screen (never the same words twice)
            let j = talk.findIndex((w) => w.s >= readAt.e - 0.01);
            readAt.e = j > 0 ? talk[j - 1].e : readAt.e;
          }
        }
        let reqShown = "", reqS = 0, reqE = 0;
        if (REQ) {
          const forT = F.reqFor ? Math.min(textEnd - t0, F.reqFor) : textEnd - t0;
          let o2 = null, at = t0, d = forT;
          if (F.req === "box") {
            const Wr = wrap(REQ, 52, 760, 36, 700, 4);
            if (Wr) o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.96, boxRadius: 0.22,
              y: (290 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH, h: Wr.lines.length * Wr.px * 1.16 };
          } else if (F.req === "plain") {
            const Wr = wrap(REQ, 54, 860, 38, 700, 3);
            if (Wr) o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, strokeW: 0.07, shadow: true, shOpacity: 0.55, shBlur: 0.35,
              y: (300 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH, h: Wr.lines.length * Wr.px * 1.16 };
          } else if (F.req === "bubble") {
            // the request as a message: on the customer's photo when there is one, else on the first try
            const Wr = wrap(REQ, 52, 740, 36, 500, 4);
            if (Wr) o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 500, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.97, boxRadius: 0.42,
              y: 1180 / FH, animIn: "pop", animInLen: 0.3, h: Wr.lines.length * Wr.px * 1.16 };
          } else if (F.req === "low") {
            const Wr = wrap(REQ, 46, 820, 34, 600, 3);
            if (Wr) o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 600, shadow: true, shOpacity: 0.65, shBlur: 0.35,
              y: (1320 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH, h: Wr.lines.length * Wr.px * 1.16 };
          } else if (F.req === "read") {
            // read out by the maker: the captions carry it; typed only (centred like a caption) when it isn't said
            if (!readAt) {
              const first = pieces[0], fe = Math.max(first.e, t0 + 2.6);
              const Wr = wrap(REQ, 46, 820, 34, 600, 3);
              if (Wr) { o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 600, strokeW: 0.08, shadow: true, shOpacity: 0.5, shBlur: 0.3, y: 960 / FH, h: Wr.lines.length * Wr.px * 1.16 }; d = Math.min(textEnd - t0, fe - t0, talks ? 3.4 : Infinity); }
            }
          }
          if (o2 && d >= 0.6) {
            const h = o2.h; delete o2.h;
            texts.push(text(Object.assign({ start: at, dur: d }, out(at, d), o2)));
            reqShown = REQ; reqS = at; reqE = at + d; o2.h = h;
            F._reqBottom = o2.y * FH + h / 2 + (o2.boxOn ? 0.3 * o2.size * FH / 420 : 0);
          }
        }
        if (readAt && talkP && (reqShown || F.req === "read")) {
          const s = toEdit(talkP, readAt.s), e = toEdit(talkP, readAt.e);
          // with the request on screen: off where they say it; "read" looks keep the captions (they ARE the request then)
          if (reqShown && e > reqS && s < reqE) skip.push({ s: Math.max(0, s - 0.02), e: e + 0.02 });
        }
        // the "read" look types the request where its captions go when it isn't said: no captions under it then
        if (reqShown && F.req === "read") skip.push({ s: Math.max(0, reqS - 0.02), e: reqE + 0.02 });
        // "mm-hmm" heard as stray letters ("M -M -A -T"): no captions for those (they read as junk on screen)
        if (talkP) {
          const junk = (w) => { const t = String(w.w || w.text || "").replace(/[.,!?;:]+$/, ""); return /^-?[a-z]-?$/i.test(t) && !/^(a|i)$/i.test(t); };
          talk.forEach((w) => { if (junk(w) && w.s >= talkP.in && w.s < talkP.out) { const s = toEdit(talkP, w.s), e = toEdit(talkP, Math.min(w.e != null ? w.e : w.s + 0.2, talkP.out)); skip.push({ s: Math.max(0, s - 0.01), e: e + 0.01 }); } });
        }

        // the clip names, one per clip as typed, while that clip is on screen
        const tagsShown = [];
        if (F.tags !== "none") {
          pieces.forEach((p) => {
            const tg = tagOf(p.mi);
            if (!tg || p.m === refPhoto) return;
            const s = p.s + 0.15, e = Math.min(p.e, textEnd) - 0.1;
            if (e - s < 0.8) return;
            if (F.tags === "chip") {
              const px = 44, w = widthOf(tg, px, 700);
              if (w > 760) return;
              // under the request box when it is up the whole time, else in its place
              const y = reqShown && (F.req === "box" || F.req === "plain") && reqE > s ? (F._reqBottom || 360) + 60 : 300;
              texts.push(text({ text: tg, start: s, dur: e - s, size: U(px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.9, boxRadius: 0.5,
                y: y / FH, animIn: "fade", animInLen: 0.15 }));
            } else if (F.tags === "corner") {
              const px = 46, w = widthOf(tg, px, 600) + px * 0.64;
              if (w > 700) return;
              // after the request has gone (top-left, where the request was)
              const s2 = Math.max(s, reqShown && F.req === "plain" ? reqE + 0.1 : s);
              if (e - s2 < 0.8) return;
              texts.push(text({ text: tg, start: s2, dur: e - s2, size: U(px), weight: 600, boxOn: true, boxColor: "#000000", boxOpacity: 0.55, boxRadius: 0.45,
                x: (64 + w / 2) / FW, y: 250 / FH, animIn: "fade", animInLen: 0.15 }));
            }
            tagsShown.push(tg);
          });
        }

        // captions: only on the first video's talking, in the looks that have them
        const capStyle = (opt.capStyle && talks ? opt.capStyle : "") || (talks ? F.cap : "");
        const typedTags = typed.slice(1).map((x) => tidy(x, MAX_TAG)).filter(Boolean);
        return {
          clips: clips,
          texts: texts,
          broll: broll.length ? broll : undefined,
          overlays: [],
          sfx: [],
          captions: capStyle ? { style: capStyle, y: F.capY, skip: skip } : undefined,
          music: F.music ? { query: F.music, gain: 0.5 } : undefined,
          summary: (reqShown ? "Request \"" + reqShown + "\"" : REQ && F.req === "read" && readAt ? "Request read out (in the captions)" : REQ ? "Request typed but too long to show here" : "No request typed (type it: it is the hook)") +
            ", " + pieces.length + " clip" + (pieces.length === 1 ? "" : "s") + ", " + len.toFixed(1) + " s" +
            (leadLen ? ", the final piece first" : "") + (splitS != null ? ", ends beside " + splitWith : F.split === "photo" ? " (add their photo first to show it beside the final piece)" : "") +
            (F.inset && refPhoto ? ", their photo in the corner" : "") + (talks && capStyle ? ", captions on your talking" : "") +
            (tagsShown.length ? ", names: " + tagsShown.join(", ") : typedTags.length && F.tags === "none" ? " (this look shows no clip names)" : "") +
            (F.mute ? ", with a song" : "") + (dropped ? "; " + dropped + " clips left out (12 at most)" : "")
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
