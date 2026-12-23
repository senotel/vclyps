/* ═══════════════════════════════════════════════════════════
   next/at/v11.js: We have N of them (auto template work-range-reveal)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "11. We have N of them (range reveal)"). Folder: examples/wave3/V11-range-reveal. Goal: convert (the viewer sees
   the whole range a shop carries, one by one, and finds the one they want).

   The real ones (a flavour stack at 399K, a novelty-bar pile at 2.1M, an order queue at 481K): the whole range
   first (a stack built in three seconds, a shelf, a full table), then each one held up to the lens for a second or
   two, with its name said or typed, and an ending on the last one or back on the whole range. Text is a line at the
   start ("we have 14 different flavours") and the names; nothing else.
     - the clips, in the order added: the first is the whole range (the stack, the shelf), then one clip (or photo)
       per item. One video filmed start to finish works too
     - text: only the creator's typed lines: line 1 the opening line, the next lines each item's name in order. With
       no line 1, the first sentence they SAY in the first video is used (as said). A counter ("3/6") shows only when
       the opening line says that same number of items
     - the first video is heard (the app transcribes only that one): the looks with captions show its words
   No AI is asked, so it is free. Everything is plain editor clips, overlays and texts, so all of it can be changed by
   hand after.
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
    const FONT = "Inter", INK = "#141418", WHITE = "#ffffff", PAD = 64;
    const MAX_CLIPS = 21, MAX_HOOK = 60, MAX_NAME = 28, MAX_LEN = 45, MAX_ONE = 60;
    const MSG_NONE = "Add your clips first: all of them together (the stack, the shelf), then each one on its own.";
    const MSG_VIDEO = "This template needs at least one video. Add a clip of the whole range, then a clip or photo of each one, and try again.";
    const MSG_FEW = "Add at least two clips (all of them together, then each one), or one video of you showing them one by one, then try again.";
    const MSG_SHORT = "Your clips are too short to show the range. Film a second or two of each one, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // a line into at most `most` lines no wider than maxW, balanced, from px down to min; null when it can't fit
    function wrap(t, px, maxW, min, weight, most) {
      const ws = String(t).split(" ").filter(Boolean), M = Math.min(most || 2, ws.length);
      if (!ws.length) return null;
      const wd = (s, z) => widthOf(s, z, weight);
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
        x: 0.5, y: 0.5, lineH: 1.14, animIn: "fade", animInLen: 0.2 }, o);
    }
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;\-–—]+|[\s,;\-–—]+$/g, "");
      if (s.length > n) {
        s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp);
        s = s.replace(/[\s,;:\-–—]+$/, "").replace(/\s+(?:a|an|the|to|of|and|or|but|so|in|on|at|for|with|is|it|that|which|we|our)$/i, "").replace(/[\s,;:\-–—]+$/, "");
      }
      return s.trim();
    }
    const readS = (s) => clamp(0.9 + String(s).split(" ").filter(Boolean).length * 0.3, 2, 4.2);
    const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
      fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20 };
    // the numbers a line says ("14", "fourteen")
    const numsIn = (s) => norm(s).split(" ").map((t) => (/^\d+$/.test(t) ? +t : NUMW[t] || null)).filter((v) => v != null);

    async function loudness(ed, id) {
      if (!ed || typeof ed.peaks !== "function") return null;
      try { return await Promise.race([ed.peaks(id), new Promise((r) => setTimeout(() => r(null), 8000))]); } catch (e) { return null; }
    }
    function soundStart(pk, pps, D) {
      if (!pk || !pk.length) return null;
      const n = Math.min(pk.length, Math.round(D * pps));
      if (n < 5) return null;
      let mx = 0, sum = 0;
      for (let i = 0; i < n; i++) { const v = +pk[i] || 0; if (v > mx) mx = v; sum += v; }
      const avg = sum / n;
      if (mx < 0.06 || mx < avg * 1.8) return null;
      const th = Math.max(0.05, avg + (mx - avg) * 0.35);
      for (let i = 0; i < n; i++) if ((+pk[i] || 0) >= th) return i / pps;
      return null;
    }

    /* The looks. Each copies one real range video (ref), or is made plain. What build() reads:
       open:    seconds of the whole-range clip at the start (0 = straight to the first item)
       per:     seconds each item gets; most: items shown at most (the rest are left out)
       end:     "last" (the last item held endHold s) | "range" (the whole range again, its last seconds) |
                "grid" (every item in a grid, filling one by one)
       hook:    the opening line: "bold" (caps, mid-upper) | "top" (small, at the top) | "none"; hookFor: seconds (0 = all)
       names:   each item's typed name: "chip" (white chip low-left) | "caption" (bold caps mid-upper) | "big" (large,
                mid-frame) | "corner" (small dark pill top-left) | "none"
       counter: "3/6" top-right, only when the opening line says that number of items
       zoom:    a slow push-in on each item; sound: items keep their own sound; music: a song's mood
       cap / capY: captions on the first video's talking */
    const FORMATS = [
      { id: "stack-build", name: "Stack, then each", ref: "https://www.tiktok.com/@mashibox/video/7454398106499730734",
        open: 3, per: 1.6, end: "last", endHold: 2.4, hook: "bold", hookFor: 3, names: "caption", cap: "punch", capY: 0.3 },
      { id: "back-to-you", name: "Back to the range", ref: "https://www.tiktok.com/@piranhaproducts/video/7698083658221079830",
        open: 1.6, per: 2.2, end: "range", endHold: 2.6, hook: "none", names: "none", sound: true, cap: "minimal", capY: 0.72 },
      { id: "aisle-walk", name: "Line on top", ref: "https://www.tiktok.com/@timshelshop/video/7566729283675229453",
        open: 2, per: 2, end: "last", endHold: 2.2, hook: "top", hookFor: 0, names: "chip", cap: "" },
      { id: "wall-of-all", name: "Wide, close, wide", ref: "https://www.tiktok.com/@abbyrosecases/video/7699167394886896910",
        open: 2.4, per: 1.8, end: "range", endHold: 2.4, hook: "bold", hookFor: 2.4, names: "chip", zoom: true, cap: "" },
      { id: "count-up", name: "Counter", ref: "https://www.tiktok.com/@mashibox/video/7454398106499730734",
        open: 2.4, per: 1.4, end: "last", endHold: 2, hook: "top", hookFor: 2.4, names: "corner", counter: true, cap: "" },
      { id: "colour-run", name: "Quick run", ref: "https://www.tiktok.com/@bellabelleshoes/video/7469812286597631262",
        open: 1.2, per: 0.8, end: "range", endHold: 2, hook: "none", names: "none", music: "upbeat pop", cap: "" },
      { id: "hidden-drawer", name: "Open it up", ref: "https://www.tiktok.com/@kozopk.com/video/7579216964560735495",
        open: 3.2, per: 1.5, end: "range", endHold: 2.8, zoomEnd: true, hook: "none", names: "none", music: "soft pop", cap: "" },
      { id: "picks", name: "One by one, said", ref: "https://www.tiktok.com/@brookibakehouse/video/7495556478359604496",
        open: 2, per: 3.4, end: "range", endHold: 2.2, hook: "top", hookFor: 2.6, names: "chip", sound: true, cap: "" },
      { id: "grid", name: "Grid fills up", ref: "https://www.tiktok.com/@shopgirlscrew/video/7359004106851224878",
        open: 0, per: 1.0, end: "grid", endHold: 2.8, hook: "top", hookFor: 2.8, names: "none", music: "upbeat instrumental", cap: "" },
      { id: "quick-6", name: "Six in six", ref: "https://www.tiktok.com/@realtimsmith/video/7388171917062065414",
        open: 0, per: 1.0, most: 6, end: "last", endHold: 1.6, hook: "bold", hookFor: 2.2, names: "none", music: "upbeat pop", cap: "" },
      { id: "names-big", name: "Big names", ref: "made",
        open: 2.4, per: 2.0, end: "last", endHold: 2.4, hook: "bold", hookFor: 2.4, names: "big", cap: "" }
    ];
    // what a look leaves out when it doesn't name it (formats[0] sets keys the others must not inherit)
    const QUIET = { open: 2, per: 1.6, most: 0, end: "last", endHold: 2.2, zoomEnd: false, hook: "none", hookFor: 0, names: "none", counter: false,
      zoom: false, sound: false, music: "", cap: "", capY: 0.7 };

    T.add({
      id: "work-range-reveal", name: "We have N of them", lane: "work", look: "rank",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "Show your whole range: all of it together first, then each one up close, with the names you type. It opens on your own line (\"we have 14 flavours\") and ends on the last one or back on the whole range.",
      steps: ["Film all of them together (the stack, the shelf), then each one held up for a second or two", "Type your opening line and each one's name, in order", "Ethlenos cuts your clips into the reveal. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in order: all of them together first, then one clip or photo of each. One video showing them one by one works too", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= 2 || m.some((x) => x.type === "video" && +x.duration >= 4) },
        { id: "video", say: "At least one video", check: (m) => m.some((x) => x.type === "video") },
        { id: "say", say: "Say your opening line in the first clip if you like (\"we have six kinds\"): only the first video is heard. A number shows on screen only if you say or type it", tip: true },
        { id: "max", say: "Up to 20 items", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your opening line, then each one's name (all optional)", what: "lines", placeholder: "We have 6 kinds of slime\nBlueberry cloud\nBubblegum\nLemon drop", min: 0, max: 1 + 20, maxLen: MAX_HOOK, open: true,
        note: "Line 1 opens the video. The next lines name your items in the order you added them (an empty line skips one). Only your words go on screen; a count shows only if you type or say it." },
      formats: FORMATS,
      preview: "next/at/v11.mp4?v=w3b",
      poster: "next/at/v11.jpg?v=w3b",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, QUIET, opt.format && typeof opt.format === "object" ? opt.format : FORMATS[0]);
        const pps = (ed && +ed.peaksPerSec) || 50;
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        if (!all.length) throw new Error(MSG_NONE);
        if (!all.some((m) => m.type === "video")) throw new Error(MSG_VIDEO);
        let media = all.filter((m) => m.type === "image" || +m.duration >= 0.5);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_SHORT);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS); }
        const isImg = (m) => m.type === "image";
        if (media.length < 2 && !(+media[0].duration >= 3)) throw new Error(MSG_FEW);

        // the typed lines: the opening line, then one name per item in the order added
        const typed = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)) : [];
        // the first video is the one the app heard: the words belong to it
        const W = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s) && +w.s >= 0).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) && +w.e > +w.s ? +w.e : +w.s + 0.3 }))
          .sort((a, b) => a.s - b.s);
        const vids = media.filter((m) => m.type === "video");
        const talkM = W.length ? (vids.find((m) => Math.abs(+m.duration - (+ed.length || 0)) < 0.6) || vids[0]) : null;
        const talk = talkM ? W.filter((w) => w.s < +talkM.duration - 0.05) : [];
        const talks = talk.length >= 3;
        // 0.153.0 the last check on every word that goes on screen (ET.keepSaid): typed or said only
        const BAG = T.saidBag ? T.saidBag(talk, typed) : null;
        const said = (s) => (T.keepSaid ? T.keepSaid(s, talk, typed, BAG) : String(s || ""));
        /* where the talking starts: past a lone "um" and past a false start (the same 2-3 words said twice in a row in
           the first few words: "so we have, so we have six soaps" starts at the second one) */
        let k0 = 0;
        if (talks) {
          const tn = talk.map((w) => norm(w.w));
          const FILLW = /^(um+|uh+|er+|erm|hmm|so|okay|ok|well|like|im)$/;
          for (let i = 0; i < Math.min(8, tn.length); i++) for (let L = 3; L >= 2; L--) {
            if (i + 2 * L > tn.length) continue;
            let same = true; for (let q = 0; q < L; q++) if (tn[i + q] !== tn[i + L + q]) { same = false; break; }
            if (same && i + L > k0) { k0 = i + L; i = 99; break; }
          }
          if (k0 === 0) while (k0 < tn.length - 3 && FILLW.test(tn[k0])) k0++;
          if (k0 > 0 && talk[k0].s - talk[0].s > 6) k0 = 0;
        }
        const talkFrom = talks ? Math.max(0, talk[k0].s - 0.2, k0 > 0 ? talk[k0 - 1].e + 0.02 : 0) : 0;

        // the opening line: typed, else the first sentence said (as said, at most 12 words)
        let HOOK = said(tidy(typed[0] || "", MAX_HOOK)), hookSaid = null;
        if (!HOOK && talks) {
          let j = k0;
          while (j < talk.length - 1 && j - k0 < 13 && !/[.!?]$/.test(talk[j].w.trim())) j++;
          if (/[.!?]$/.test(talk[j].w.trim()) || j === talk.length - 1) {
            // as heard: a piece the speech model split off ("hand" "-made") joins its word again; the end stop goes
            let s = "";
            talk.slice(k0, j + 1).forEach((w) => { const x = w.w.trim(); s += s && /^-\w/.test(x) ? x : (s ? " " : "") + x; });
            s = s.replace(/[\s,;:.]+$/, "");
            s = s.charAt(0).toUpperCase() + s.slice(1);
            const t2 = said(tidy(s, MAX_HOOK));
            if (t2 && norm(t2).split(" ").length >= 3) { HOOK = t2; hookSaid = { s: talk[k0].s, e: talk[j].e }; }
          }
        }
        // where the typed line is said out loud (3+ of its words in a row): its captions step aside while it is up
        if (HOOK && !hookSaid && talks) {
          const rq = norm(HOOK).split(" ").filter(Boolean), tw = talk.map((w) => norm(w.w));
          for (let i = 0; i < tw.length && !hookSaid; i++) for (let a = 0; a < rq.length; a++) {
            let k = 0; while (i + k < tw.length && a + k < rq.length && tw[i + k] === rq[a + k]) k++;
            if (k >= 3) { hookSaid = { s: talk[i].s, e: talk[i + k - 1].e }; break; }
          }
        }

        const one = media.length === 1;
        const R = one ? null : media[0];
        let items = one ? [] : media.slice(1).map((m, k) => ({ m: m, mi: k + 1 }));
        let left = 0;
        if (F.most && items.length > F.most) { left = items.length - F.most; items = items.slice(0, F.most); }
        const nameOf = (mi) => said(tidy(typed[mi] || "", MAX_NAME));

        // ── 1) pieces ──
        const pieces = [];
        const RD = R && !isImg(R) ? +R.duration : 0;
        if (one) {
          const m = media[0], D = +m.duration;
          let a = 0;
          if (m === talkM && talks) a = talkFrom;
          else { const st = soundStart(await loudness(ed, m.id), pps, D); if (st != null && st > 0.6) a = Math.max(0, st - 0.25); }
          let b = Math.min(D, a + MAX_ONE);
          if (m === talkM && talks) { const lw = talk[talk.length - 1]; if (lw.e + 1.2 < b && lw.e > a + 2) b = Math.min(D, lw.e + 1.2); }
          if (b - a < 1.5) throw new Error(MSG_SHORT);
          pieces.push({ m: m, role: "one", in: a, out: b });
        } else {
          // the whole range at the start: its first seconds, or the opening line as said there
          // a look with no opening shot still opens on the whole range when there are only a few items (else it is over in a blink)
          const OPEN = F.open > 0 ? F.open : (items.length < 4 ? 1.6 : 0);
          if (OPEN > 0) {
            if (isImg(R)) pieces.push({ m: R, role: "range", dur: OPEN, img: true });
            else {
              let a = Math.min(0.05, RD * 0.05), b = Math.min(RD, a + OPEN);
              if (R === talkM && talks) {
                a = talkFrom;
                const hs = hookSaid && hookSaid.s >= talkFrom - 0.05 ? hookSaid.e + 0.35 : a + OPEN;
                b = Math.min(RD, Math.max(a + OPEN, Math.min(a + 7, hs)));
              }
              if (b - a >= 0.4) pieces.push({ m: R, role: "range", in: a, out: b, open: true });
            }
          }
          // each item: a stretch where it is held up (its sound starts there in the looks that keep it), else its middle
          let per = F.per;
          const endLen = F.end === "last" ? F.endHold : 0;
          const fixed = (pieces[0] ? (pieces[0].img ? pieces[0].dur : pieces[0].out - pieces[0].in) : 0) + (F.end === "last" ? 0 : F.endHold);
          if (items.length && fixed + items.length * per + Math.max(0, endLen - per) > MAX_LEN) per = Math.max(0.7, (MAX_LEN - fixed - Math.max(0, endLen - per)) / items.length);
          for (let k = 0; k < items.length; k++) {
            const it = items[k], m = it.m, last = k === items.length - 1 && F.end === "last";
            const want = last ? Math.max(per, F.endHold) : per;
            if (isImg(m)) { pieces.push({ m: m, role: "item", it: it, dur: want, img: true }); continue; }
            const D = +m.duration;
            if (D <= want + 0.2) { pieces.push({ m: m, role: "item", it: it, in: Math.min(0.05, D * 0.05), out: D }); continue; }
            let a = clamp(D * 0.5 - want / 2, 0, D - want);
            if (F.sound) { const st = soundStart(await loudness(ed, m.id), pps, D); if (st != null) a = clamp(st - 0.25, 0, D - want); }
            pieces.push({ m: m, role: "item", it: it, in: a, out: a + want });
          }
          // the whole range again at the end: its last seconds (after the opening, when it is long enough)
          if (F.end === "range" || (F.end === "grid" && items.length < 2)) {
            if (isImg(R)) pieces.push({ m: R, role: "range-end", dur: F.endHold, img: true });
            else {
              const op = pieces.find((p) => p.role === "range");
              const lo = op ? op.out + 0.1 : 0;
              let a = Math.max(lo, RD - F.endHold - 0.05);
              if (RD - a < 0.8) a = Math.max(0, RD - F.endHold - 0.05);
              const b = Math.min(RD - 0.02, a + F.endHold);
              if (b - a >= 0.6) pieces.push({ m: R, role: "range-end", in: a, out: b });
            }
          }
          if (!pieces.some((p) => p.role === "item") && !pieces.length) throw new Error(MSG_SHORT);
        }
        // a clip used again later (the range at the end, the items in the grid) never stops in its last half second the
        // first time: it runs to its very end instead (a replay after such a stop breaks the app's fast export, B15)
        const reused = (m) => (m === R && (pieces.some((q) => q.role === "range-end") || (F.end === "grid" && items.length >= 2))) || (F.end === "grid" && items.length >= 2 && pieces.some((q) => q.m === m && q.role === "item"));
        pieces.forEach((p) => { if (!p.img && p.role !== "range-end" && reused(p.m)) { const D = +p.m.duration; if (D - p.out < 0.55 && D - p.out > 0.01) p.out = D; } });
        const lenOf = (p) => (p.img ? p.dur : p.out - p.in);
        if (pieces.reduce((s, p) => s + lenOf(p), 0) < 1.5) throw new Error(MSG_SHORT);

        // ── 2) the timeline ──
        const clips = [];
        let t = 0;
        pieces.forEach((p) => {
          p.s = t;
          const d = lenOf(p);
          let c;
          if (p.img) c = { mediaId: p.m.id, dur: +d.toFixed(3) };
          else {
            const mute = !!F.music || (p.role === "item" && !F.sound && p.m !== talkM);
            c = { mediaId: p.m.id, in: +p.in.toFixed(3), out: +p.out.toFixed(3), speed: 1, muted: mute, volume: mute ? 0 : 1 };
          }
          const lastItem = p.role === "item" && p === pieces.filter((q) => q.role === "item").slice(-1)[0] && F.end === "last";
          if (p.img || (F.zoom && p.role === "item") || lastItem || (p.role === "range-end" && F.zoomEnd)) c.kf = { zoom: [[0, 1, "linear"], [+d.toFixed(3), p.img || F.zoom ? 1.06 : 1.08, "linear"]] };
          clips.push(c);
          t += d; p.e = t;
        });
        let len = t;

        // ── 3) the grid ending: every item in a tile, filling one by one ──
        const broll = [];
        let gridS = null;
        // (a range clip under 0.65 s is too short to hold the grid: it ends on the last item instead)
        if (F.end === "grid" && items.length >= 2 && (isImg(R) || RD >= 0.65)) {
          const g = items.slice(0, 9), n = g.length, cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
          gridS = len;
          const step = 0.3, hold = F.endHold, total = (n - 1) * step + hold;
          // under the tiles: the whole range, muted (seen in the empty tiles)
          // (a short range clip makes the grid as long as it is)
          const tot = isImg(R) ? total : Math.max(0.6, Math.min(total, RD - 0.05));
          if (isImg(R)) clips.push({ mediaId: R.id, dur: +tot.toFixed(3) });
          else { const a = Math.max(0, RD - tot - 0.05); clips.push({ mediaId: R.id, in: +a.toFixed(3), out: +(a + tot).toFixed(3), speed: 1, muted: true, volume: 0 }); }
          const stp = Math.min(step, Math.max(0, tot - 0.6) / Math.max(1, n - 1));
          g.forEach((it, i) => {
            const c = i % cols, r = Math.floor(i / cols), st = gridS + i * stp;
            const pc = pieces.find((p) => p.it === it);
            const b = { mediaId: it.m.id, start: +st.toFixed(3), dur: +(gridS + tot - st).toFixed(3), x: (c + 0.5) / cols, y: (r + 0.5) / rows, scale: 1 / cols,
              cell: { w: 1 / cols, h: 1 / rows }, shape: "square", name: "item " + (i + 1) };
            if (!isImg(it.m)) b.in = +(pc && !pc.img ? pc.in : 0).toFixed(3);
            broll.push(b);
          });
          len += tot;
        }

        // ── 4) the words ──
        const texts = [], skip = [];
        const fadeOut = (e) => (e < len - 0.05 ? { animOut: "fade", animOutLen: 0.2 } : {});
        const show = (o2, s, e) => { if (e - s >= 0.5) texts.push(text(Object.assign({}, o2, { start: +s.toFixed(3), dur: +(e - s).toFixed(3) }, fadeOut(e)))); return e - s >= 0.5; };
        // a moment of the heard video, on the timeline (the first piece of it that holds it)
        const atEdit = (s) => { for (const p of pieces) if (p.m === talkM && !p.img && s >= p.in - 0.02 && s <= p.out + 0.02) return p.s + clamp(s - p.in, 0, p.out - p.in); return null; };
        let hookShown = "", hookE = 0;
        if (HOOK && F.hook !== "none") {
          const textEnd = gridS != null ? len : len;
          let e = F.hookFor ? Math.min(textEnd, Math.max(F.hookFor, readS(HOOK))) : textEnd;
          if (hookSaid) { const he = atEdit(hookSaid.e); if (he != null && F.hookFor) e = Math.min(textEnd, Math.max(e, he + 0.4)); }
          let o2 = null;
          if (F.hook === "bold") {
            const Wr = wrap(HOOK.toUpperCase(), 66, FW - 2 * PAD - 60, 42, 800, 3);
            if (Wr) o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 800, strokeW: 0.08, shadow: true, shOpacity: 0.55, shBlur: 0.3, lineH: 1.06, y: (560 + (Wr.lines.length - 1) * Wr.px * 0.53) / FH };
          } else if (F.hook === "top") {
            const Wr = wrap(HOOK, 56, FW - 2 * PAD - 60, 38, 700, 2);
            if (Wr) o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, strokeW: 0.06, shadow: true, shOpacity: 0.6, shBlur: 0.35, y: (290 + (Wr.lines.length - 1) * Wr.px * 0.57) / FH };
          }
          if (o2 && show(o2, 0, e)) { hookShown = HOOK; hookE = e; }
          // never the same words twice: the captions step aside while the line is up and said
          if (hookShown && hookSaid) { const s1 = atEdit(hookSaid.s), e1 = atEdit(hookSaid.e); if (s1 != null && e1 != null && s1 < hookE) skip.push({ s: Math.max(0, s1 - 0.02), e: Math.min(hookE, e1) + 0.02 }); }
        }
        // the counter: only when the opening line says the number of items shown
        const shownItems = pieces.filter((p) => p.role === "item");
        const N = shownItems.length;
        const counterOn = F.counter && N >= 2 && !left && HOOK && numsIn(HOOK).indexOf(N) >= 0;
        const namesShown = [];
        let named = 0;
        if (one) {
          // one video: each typed name, from when it is said, for two seconds (its captions step aside)
          if (F.names !== "none" && talks) {
            let from = 0;
            for (let mi = 1; mi < typed.length; mi++) {
              const nm = nameOf(mi); if (!nm) continue;
              const i = findSaid(talk, nm, from); if (i < 0) continue;
              from = i + 1;
              let s = atEdit(talk[i].s); if (s == null) continue;
              // over a big opening line in the same place: from when that line goes
              if ((F.names === "caption" || F.names === "big") && s < hookE) s = hookE;
              const e = Math.min(len, Math.max(s + 1.2, atEdit(talk[i].s) + 2));
              const ne = atEdit(talk[Math.min(talk.length - 1, i + norm(nm).split(" ").length - 1)].e);
              if (placeName(nm, s, e)) { namesShown.push(nm); if (ne != null) skip.push({ s: Math.max(0, s - 0.02), e: Math.min(e, ne) + 0.02 }); }
            }
          }
        } else {
          shownItems.forEach((p, k) => {
            const s = Math.max(p.s + 0.1, F.names === "caption" || F.names === "big" ? hookE : 0), e = Math.min(p.e - 0.08, gridS != null ? gridS : len);
            if (counterOn) {
              const ct = (k + 1) + "/" + N, px = 44, w = widthOf(ct, px, 700) + px * 0.7;
              if (e - Math.max(p.s + 0.05, hookE ? 0 : 0) >= 0.4) texts.push(text({ text: ct, start: +(p.s + 0.05).toFixed(3), dur: +(e - p.s - 0.05).toFixed(3), size: U(px), weight: 700, boxOn: true, boxColor: "#000000", boxOpacity: 0.5, boxRadius: 0.45,
                x: (FW - PAD - w / 2) / FW, y: 420 / FH, animIn: "fade", animInLen: 0.12 }));
            }
            const nm = nameOf(p.it.mi);
            if (!nm || F.names === "none") return;
            if (placeName(nm, s, e)) { namesShown.push(nm); named++; }
          });
        }
        function placeName(nm, s, e) {
          if (e - s < 0.5) return false;
          let o2 = null;
          if (F.names === "chip") {
            const px = 48, w = widthOf(nm, px, 700) + px * 0.8;
            if (w > FW - 2 * PAD - 200) return false;
            o2 = { text: nm, size: U(px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.94, boxRadius: 0.45, x: (PAD + w / 2) / FW, y: 1330 / FH, animIn: "fade", animInLen: 0.12 };
          } else if (F.names === "caption") {
            const Wr = wrap(nm.toUpperCase(), 64, FW - 2 * PAD - 60, 42, 800, 2);
            if (!Wr) return false;
            o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 800, strokeW: 0.08, shadow: true, shOpacity: 0.55, shBlur: 0.3, lineH: 1.06, y: (560 + (Wr.lines.length - 1) * Wr.px * 0.53) / FH, animIn: "pop", animInLen: 0.15 };
          } else if (F.names === "big") {
            const Wr = wrap(nm, 92, FW - 2 * PAD - 40, 56, 700, 2);
            if (!Wr) return false;
            o2 = { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, shadow: true, shOpacity: 0.6, shBlur: 0.4, strokeW: 0.04, lineH: 1.05, y: (940 + (Wr.lines.length - 1) * Wr.px * 0.52) / FH, animIn: "fade", animInLen: 0.2 };
          } else if (F.names === "corner") {
            const px = 44, w = widthOf(nm, px, 600) + px * 0.7;
            if (w > FW - 2 * PAD - 220) return false;
            o2 = { text: nm, size: U(px), weight: 600, boxOn: true, boxColor: "#000000", boxOpacity: 0.5, boxRadius: 0.45, x: (PAD + w / 2) / FW, y: 420 / FH, animIn: "fade", animInLen: 0.12 };
          }
          if (!o2) return false;
          texts.push(text(Object.assign({}, o2, { start: +s.toFixed(3), dur: +(e - s).toFixed(3) }, e < len - 0.05 ? { animOut: "fade", animOutLen: 0.12 } : {})));
          return true;
        }

        // captions: only on the first video's talking, in the looks that have them
        const capStyle = talks ? (opt.capStyle || F.cap) : "";
        const nNamed = typed.slice(1).filter((x) => tidy(x, MAX_NAME)).length;
        return {
          clips: clips,
          texts: texts,
          broll: broll.length ? broll : undefined,
          overlays: [],
          sfx: [],
          captions: capStyle ? { style: capStyle, y: F.capY, skip: skip.filter((k) => k.e > k.s) } : undefined,
          music: F.music ? { query: F.music, gain: talks ? 0.15 : 0.4 } : undefined,
          summary: "We have N of them (" + F.name + "): " + (one ? "one video, as filmed" : (pieces.some((p) => p.role === "range") ? "the whole range, then " : "") + N + " item" + (N === 1 ? "" : "s")) +
            ", " + len.toFixed(1) + " s" + (hookShown ? "; opening line \"" + hookShown + "\"" + (hookSaid && !said(tidy(typed[0] || "", MAX_HOOK)) ? " (as you said it)" : "") : HOOK && F.hook === "none" ? "; this look shows no opening line" : "; no opening line typed or said") +
            (namesShown.length ? "; names: " + namesShown.join(", ") : nNamed && F.names === "none" ? "; this look shows no names" : "") +
            (counterOn ? "; a counter to " + N : F.counter && N >= 2 ? "; no counter (your opening line doesn't say " + N + ")" : "") +
            (gridS != null ? "; ends on a grid of them" : F.end === "range" && !one ? "; ends back on the whole range" : "") +
            (talks && capStyle ? "; captions on your talking" : "") + (F.music ? "; with a song" : "") +
            (left ? "; " + left + " left out (this look shows " + F.most + ")" : "") + (dropped ? "; " + dropped + " clips left out (20 items at most)" : "")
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
