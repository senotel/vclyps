/* ═══════════════════════════════════════════════════════════
   next/at/v14.js: Is it worth it? (auto template review-worth-it)
   Made from the wave-3 convert research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RA.md,
   "14. Is it worth it? (pros, cons, verdict)"), with more references found for it. Folder:
   examples/wave3/V14-worth-it. Goal: convert (an honest yes-or-no builds trust; the verdict is the payoff).

   The real ones (a drinkware maker at 47.6K, a "yes or no" freebie review, a talking shop owner, a gua sha "does it
   break?" at 2.7M): the question on screen in the first second ("Pros and cons of … and is it worth it?"), then one
   line per clip (one product held up per line, "PRO: …", "CON: …"), and the verdict last over the whole stock or the
   creator ("So is it worth it? 150% …"). Text is the creator's own lines; nothing else.
     - the clips, in the order added: the opening clip (you, or the product), then one clip (or photo) per pro or con,
       then the clip for your verdict. Fewer clips than lines works too: a clip then carries several lines
     - text: only the creator's typed lines, exactly as typed: line 1 the question, the next lines each pro or con,
       the last line the verdict. A line that starts "Pro", "Con", "+", "-", a thumb or a tick is that kind; a look
       with headings shows "PRO", "CON" or "VERDICT" for those only (the creator's own marker moves into the heading)
     - with no line 1, the first sentence they SAY in the first video is the question (as said)
     - the first video is heard (the app transcribes only that one): the looks with captions show its words
   There is never a score, a star or a number the creator didn't type. No AI is asked, so it is free. Everything is
   plain editor clips and texts, so all of it can be changed by hand after.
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
    const FONT = "Inter", SERIF = "Playfair Display", INK = "#141418", WHITE = "#ffffff", PAD = 64;
    const MAX_CLIPS = 14, MAX_POINTS = 8, MAX_LINE = 140, MAX_Q = 90;
    const MSG_NONE = "Add your clips first: your opening clip, one clip for each pro or con, then the clip for your verdict.";
    const MSG_VIDEO = "This template needs at least one video. Add your clips and try again.";
    const MSG_LINES = "Type your lines first: your question, then each pro or con (one per line), and your verdict as the last line. Only your words go on screen.";
    const MSG_SHORT = "Your clips are too short to read the lines over. Film a few seconds of each, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // a line into at most `most` lines no wider than maxW, balanced, from px down to min; null when it can't fit
    function wrap(t, px, maxW, min, weight, most, font) {
      const ws = String(t).split(" ").filter(Boolean), M = Math.min(most || 2, ws.length);
      if (!ws.length) return null;
      const wd = (s, z) => widthOf(s, z, weight, font);
      const greedy = (w, z) => {
        const out = []; let line = "";
        for (const x of ws) { const test = line ? line + " " + x : x; if (line && wd(test, z) > w) { out.push(line); line = x; } else line = test; }
        if (line) out.push(line);
        return out;
      };
      for (let z = px; z >= min; z -= 2) {
        if (ws.some((x) => wd(x, z) > maxW)) continue;
        const L = greedy(maxW, z);
        if (L.length > M) continue;
        // balance: the narrowest width that still needs no more lines
        let lo = maxW * 0.4, hi = maxW;
        for (let k = 0; k < 12; k++) { const mid = (lo + hi) / 2; if (greedy(mid, z).length <= L.length && !ws.some((x) => wd(x, z) > mid)) hi = mid; else lo = mid; }
        const B = greedy(hi, z);
        return { lines: B.length <= L.length ? B : L, px: z };
      }
      return null;
    }
    function text(o) {
      return Object.assign({ color: WHITE, font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: false,
        x: 0.5, y: 0.5, lineH: 1.14, animIn: "fade", animInLen: 0.2 }, o);
    }
    const tidy = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    const readS = (s) => clamp(1.1 + String(s).split(" ").filter(Boolean).length * 0.3, 2.2, 5.5);

    /* A typed line's kind, from the creator's own marker at its start: "Pro: …", "Cons - …", "+ …", "- …", a thumb or a
       tick. `rest` is the line without the marker (only used where a look shows the marker as its heading). */
    const MARK = [
      // ("Pro tip: …", "Pros and cons …", "Con artist …" are ordinary lines, not a marker)
      { kind: "pro", re: /^\s*(?:pros?\s*(?:[:\-–—.)]|\s(?!\s*(?:tips?|and|&|level|-?level)\b))\s*|\+\s*|👍\s*|✅\s*|✔️?\s*)/i },
      { kind: "con", re: /^\s*(?:cons?\s*(?:[:\-–—.)]|\s(?!\s*(?:artists?|man|job)\b))\s*|[-–—]\s+|👎\s*|❌\s*|✖️?\s*)/i },
      { kind: "verdict", re: /^\s*(?:verdict|overall|final verdict)\s*[:\-–—.)]\s*/i }
    ];
    function kindOf(line) {
      for (const k of MARK) {
        const m = line.match(k.re);
        if (m) { const rest = line.slice(m[0].length).trim(); if (rest) return { kind: k.kind, rest: rest }; }
      }
      return { kind: "", rest: line };
    }
    const HEAD = { pro: "PRO", con: "CON", verdict: "VERDICT" };
    const ICON = { pro: "👍", con: "👎" }, TICK = { pro: "✅", con: "❌" };

    /* The looks. Each copies one real "is it worth it" video (ref), or is made plain. What build() reads:
       place:   where each line sits: "mid" (centre) | "low" (lower third) | "top" (upper) | "box" (white box, upper middle)
       px:      the lines' size; serif: the lines in a serif face; caps: the question in capitals
       head:    "tag" (a small PRO / CON / VERDICT chip above a marked line) | "icon" (a thumb before it) | "tick" (a tick or
                cross before it) | "" (the line exactly as typed, marker and all)
       q:       the question: "mid" (centre, its own clip) | "held" (small at the top, all through) | "top"
       order:   "verdict-first" (the verdict clip and line open, then the pros and cons; no ending)
       pace:    how long each line stays, against reading time; vbig: the verdict big; push: slow push-in on the verdict
       cap / capY: captions on the first video's talking; music: a song's mood */
    const DRINK = "https://www.tiktok.com/@acentialdrinkware/video/7256136922853018923";
    const FORMATS = [
      { id: "line-per-cup", name: "One line per clip", ref: DRINK,
        place: "mid", px: 64, serif: true, head: "", q: "mid", pace: 1, push: true, cap: "" },
      { id: "pro-con-tags", name: "PRO and CON tags", ref: DRINK,
        place: "mid", px: 58, head: "tag", q: "mid", pace: 1, push: true, cap: "" },
      { id: "yes-or-no", name: "Question held on top", ref: "https://www.tiktok.com/@injamieskitchen/video/7525423842962017566",
        place: "low", px: 50, head: "icon", q: "held", pace: 1.05, push: false, cap: "minimal", capY: 0.62 },
      { id: "tick-cross", name: "Ticks and crosses", ref: "https://www.tiktok.com/@barista.basics/video/7449511217556688136",
        place: "top", px: 50, head: "tick", q: "top", pace: 1, push: true, cap: "" },
      { id: "verdict-first", name: "Verdict first", ref: "https://www.tiktok.com/@shopgirlscrew/video/7359004106851224878",
        place: "mid", px: 54, head: "", q: "top", order: "verdict-first", pace: 0.95, vbig: true, push: false, cap: "" },
      { id: "quiet-low", name: "Small and low", ref: "https://www.tiktok.com/@genoaskin/video/7015202615877258501",
        place: "low", px: 46, head: "", q: "mid", pace: 1, push: false, cap: "", music: "soft acoustic" },
      { id: "talk-first", name: "Talk, then lines", ref: "https://www.tiktok.com/@lilypaperslibrary/video/7271684428856970538",
        place: "box", px: 44, head: "", q: "top", pace: 1.1, push: false, cap: "classic", capY: 0.7 },
      { id: "white-box", name: "White boxes", ref: "https://www.tiktok.com/@lilypaperslibrary/video/7271684428856970538",
        place: "box", px: 46, head: "tag", q: "mid", pace: 1, push: true, cap: "" },
      { id: "big-verdict", name: "Big verdict", ref: "https://www.tiktok.com/@countingcountries/video/7241690697798094122",
        place: "mid", px: 54, head: "", q: "mid", pace: 1, vbig: true, push: true, cap: "punch", capY: 0.3 },
      { id: "quick", name: "Quick lines", ref: DRINK,
        place: "mid", px: 62, head: "", q: "mid", caps: true, pace: 0.75, push: false, cap: "", music: "upbeat pop" },
      { id: "lines-on-top", name: "Lines on top", ref: "https://www.tiktok.com/@reythelender/video/7385969399540223275",
        place: "top", px: 48, head: "", q: "top", pace: 1, push: false, cap: "" },
      { id: "calm-serif", name: "Calm serif", ref: "made",
        place: "low", px: 56, serif: true, head: "tag", q: "mid", pace: 1.1, push: true, cap: "", music: "calm piano" }
    ];
    const QUIET = { place: "mid", px: 48, serif: false, caps: false, head: "", q: "mid", order: "", pace: 1, vbig: false, push: false, cap: "", capY: 0.7, music: "" };

    T.add({
      id: "review-worth-it", name: "Is it worth it?", lane: "review", look: "rank",
      input: "media", speech: "maybe", ai: false, tokens: 0,
      about: "Your honest yes or no: your question opens it, then each pro and con over its own clip, and your verdict at the end. Only your lines go on screen, as you type them (or say the question); some looks turn a Pro: or Con: marker into a tag or icon.",
      steps: ["Film your opening (you, or the product), one short clip for each pro or con, and one for your verdict", "Type your question, then each pro or con (start a line with Pro or Con if you like), and your verdict last", "Ethlenos puts each line over its clip. You can change any of it after"],
      needs: [
        { id: "clips", say: "Your clips in order: the opening, one per pro or con, then your verdict clip. Fewer clips work too", check: (m) => m.some((x) => x.type === "video") },
        { id: "lines", say: "Your question, at least one pro or con, and your verdict, typed one per line", tip: true },
        { id: "say", say: "Nothing is added to your words: no scores or stars unless you type them", tip: true },
        { id: "max", say: "Up to 14 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your question, each pro or con, then your verdict", what: "lines", placeholder: "Is our sourdough worth the 2-day wait?\nPro: the crust shatters\nPro: it keeps for days\nCon: you have to pre-order\nVerdict: worth every minute", min: 3, max: 2 + MAX_POINTS, maxLen: MAX_LINE, open: true,
        note: "Line 1 is your question. Then one line per pro or con, in the order of your clips. The last line is your verdict. Your words show exactly as typed." },
      formats: FORMATS,
      preview: "next/at/v14.mp4?v=w3",
      poster: "next/at/v14.jpg?v=w3",
      async build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, QUIET, opt.format && typeof opt.format === "object" ? opt.format : FORMATS[0]);
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        if (!all.length) throw new Error(MSG_NONE);
        if (!all.some((m) => m.type === "video")) throw new Error(MSG_VIDEO);
        let media = all.filter((m) => m.type === "image" || +m.duration >= 0.8);
        if (!media.length) throw new Error(MSG_SHORT);
        let dropped = 0;
        if (media.length > MAX_CLIPS) { dropped = media.length - MAX_CLIPS; media = media.slice(0, MAX_CLIPS); }
        const isImg = (m) => m.type === "image";

        // the words: typed exactly; the first video's talking only for the question when none is typed
        const typedRaw = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)) : [];
        const W = (Array.isArray(words) ? words : []).filter((w) => w && norm(w.w) && isFinite(+w.s) && +w.s >= 0).map((w) => ({ w: String(w.w), s: +w.s, e: isFinite(+w.e) && +w.e > +w.s ? +w.e : +w.s + 0.3 }))
          .sort((a, b) => a.s - b.s);
        const vids = media.filter((m) => m.type === "video");
        const talkM = W.length ? (vids.find((m) => Math.abs(+m.duration - (+ed.length || 0)) < 0.6) || vids[0]) : null;
        const talk = talkM ? W.filter((w) => w.s < +talkM.duration - 0.05) : [];
        const talks = talk.length >= 3;
        // 0.153.0 the last check on every word that goes on screen (ET.keepSaid): typed or said only
        const BAG = T.saidBag ? T.saidBag(talk, typedRaw) : null;
        const said = (s) => (T.keepSaid ? T.keepSaid(s, talk, typedRaw, BAG) : String(s || ""));
        const lines = typedRaw.slice(0, 2 + MAX_POINTS).map((s) => tidy(s).slice(0, MAX_LINE)).map((s) => (s && said(s) === s ? s : ""));
        let Q = lines[0] && lines[0].length <= MAX_Q ? lines[0] : "", qSaid = null;
        const rest = lines.slice(1).filter(Boolean);
        if (rest.length < 2) throw new Error(rest.length ? "Add at least one pro or con between your question and your verdict (one per line), then try again. Only your words go on screen." : MSG_LINES);
        // the verdict is the last line (or the one the creator marked "Verdict:"); the rest are the pros and cons
        let vi = rest.findIndex((s) => kindOf(s).kind === "verdict");
        if (vi < 0) vi = rest.length - 1;
        const V = { line: rest[vi], k: kindOf(rest[vi]) };
        if (V.k.kind !== "verdict") V.k = { kind: "verdict-unmarked", rest: V.line };
        const P = rest.filter((s, i) => i !== vi).map((s) => ({ line: s, k: kindOf(s) }));
        // the question as said, when none is typed: the first sentence of the opening clip's talking (as heard)
        if (!Q && talks && talkM === media[0]) {
          let k0 = 0;
          while (k0 < talk.length - 3 && /^(um+|uh+|er+|erm|hmm|so|okay|ok|well)$/.test(norm(talk[k0].w))) k0++;
          let j = k0;
          while (j < talk.length - 1 && j - k0 < 14 && !/[.!?]$/.test(talk[j].w.trim())) j++;
          if (/[.!?]$/.test(talk[j].w.trim()) || j === talk.length - 1) {
            let s = "";
            talk.slice(k0, j + 1).forEach((w) => { const x = w.w.trim(); s += s && /^-\w/.test(x) ? x : (s ? " " : "") + x; });
            s = s.replace(/[\s,;:.]+$/, ""); s = s.charAt(0).toUpperCase() + s.slice(1);
            if (s.length <= MAX_Q && said(s) === s && norm(s).split(" ").length >= 3) { Q = s; qSaid = { s: talk[k0].s, e: talk[j].e }; }
          }
        }

        // ── 1) which clip carries which line ──
        // the segments, in order: the question (if any), each point, the verdict (verdict-first: the verdict opens)
        const segs = [];
        const vFirst = F.order === "verdict-first";
        if (vFirst) segs.push({ role: "verdict", it: V });
        else if (Q || media.length > P.length + 1) segs.push({ role: "q" });
        P.forEach((it) => segs.push({ role: "point", it: it }));
        if (!vFirst) segs.push({ role: "verdict", it: V });
        // clips onto segments: the opening clip, one per point, the verdict clip last. Extra clips in the middle are
        // left out; with fewer clips than lines, a clip carries several lines in a row (it plays on through them)
        const M = media.length, S = segs.length;
        const assign = new Array(S);
        if (M >= S) {
          // the first S-1 clips in order, and the LAST clip for the last segment
          for (let i = 0; i < S - 1; i++) assign[i] = i;
          assign[S - 1] = M - 1;
          // the verdict clip opens; the points keep their own clips (the opening clip is left out when there is one more)
          if (vFirst) { assign[0] = M - 1; for (let i = 1; i < S; i++) assign[i] = M - 1 >= S ? i : i - 1; }
        } else {
          // spread the lines over the clips, in order (the longer the clip, the more lines it carries)
          const wts = media.map((m) => (isImg(m) ? 2.5 : Math.max(1, +m.duration)));
          const tot = wts.reduce((a, b) => a + b, 0);
          let i = 0;
          media.forEach((m, c) => {
            const left = M - 1 - c;
            const n = c === M - 1 ? S - i : Math.max(1, Math.min(S - i - left, Math.round((wts[c] / tot) * S)));
            for (let q = 0; q < n && i < S; q++) assign[i++] = c;
          });
          if (vFirst && M >= 2) {
            // the verdict still opens on the verdict clip (the last one)
            for (let k = 0; k < S; k++) if (assign[k] === M - 1 && k > 0) assign[k] = M - 2;
            assign[0] = M - 1;
          }
        }
        const used = new Set(assign);
        const left = M - used.size;

        // ── 2) each segment's length and the part of its clip ──
        const durOf = (sg) => {
          if (sg.role === "q") return Q ? clamp(readS(Q) * 0.85, 2, 4) * F.pace : 1.6;
          const t = sg.it.line;
          const d = readS(t) * F.pace;
          return sg.role === "verdict" ? Math.max(d + 0.6, 2.8) : d;
        };
        segs.forEach((sg, i) => { sg.c = assign[i]; sg.m = media[sg.c]; sg.d = durOf(sg); });
        // the opening clip with talking: it runs from the first word to the end of the question (or a sentence), 8 s at most
        const first = segs[0];
        if (first.role === "q" && talks && first.m === talkM) {
          const a = Math.max(0, talk[0].s - 0.2);
          const e = qSaid ? qSaid.e + 0.35 : Math.min(+talkM.duration, a + first.d);
          first.talkA = a; first.d = clamp(e - a, first.d, 8);
        }
        // the clip's own seconds: segments sharing a clip play it on in order; a video too short slows nothing, its
        // segment just ends early (never less than 1.2 s, never a frozen frame)
        const byClip = {};
        segs.forEach((sg) => { (byClip[sg.c] = byClip[sg.c] || []).push(sg); });
        Object.keys(byClip).forEach((c) => {
          const L = byClip[c], m = media[c];
          if (isImg(m)) { L.forEach((sg) => { sg.img = true; }); return; }
          const D = +m.duration, need = L.reduce((s, sg) => s + sg.d, 0);
          let a = L[0].talkA != null ? L[0].talkA : need < D ? Math.max(0, Math.min(D * 0.15, D - need)) : 0;
          const k = need > D - a ? (D - a) / need : 1;
          L.forEach((sg) => { sg.d = Math.max(Math.min(1.2, sg.d), sg.d * k); sg.in = a; sg.out = Math.min(D, a + sg.d); sg.d = sg.out - sg.in; a = sg.out; });
        });
        const ok = segs.filter((sg) => sg.d >= 0.5);
        if (!ok.length || ok.reduce((s, sg) => s + sg.d, 0) < 2) throw new Error(MSG_SHORT);

        // ── 3) the timeline (a clip's lines in a row play as one stretch of it) ──
        const clips = [];
        let t = 0;
        ok.forEach((sg, i) => {
          sg.s = t;
          const prev = ok[i - 1];
          const joined = prev && prev.c === sg.c && !sg.img && Math.abs(prev.out - sg.in) < 0.01 && clips.length;
          if (joined) {
            const c = clips[clips.length - 1]; c.out = +sg.out.toFixed(3);
          } else if (sg.img) clips.push({ mediaId: sg.m.id, dur: +sg.d.toFixed(3) });
          else {
            const mute = !!F.music || sg.m !== talkM;
            clips.push({ mediaId: sg.m.id, in: +sg.in.toFixed(3), out: +sg.out.toFixed(3), speed: 1, muted: mute, volume: mute ? 0 : 1 });
          }
          const c = clips[clips.length - 1];
          if (sg.img) c.kf = { zoom: [[0, 1, "linear"], [+sg.d.toFixed(3), 1.05, "linear"]] };
          if (sg.role === "verdict" && F.push && !sg.img && !joined) c.kf = { zoom: [[0, 1, "linear"], [+sg.d.toFixed(3), 1.07, "linear"]] };
          t += sg.d; sg.e = t;
        });
        const len = t;

        // ── 4) the words ──
        const texts = [], skip = [];
        const fade = (e) => (e < len - 0.05 ? { animOut: "fade", animOutLen: 0.18 } : {});
        const put = (o2, s, e) => { if (e - s < 0.45) return false; texts.push(text(Object.assign({}, o2, { start: +s.toFixed(3), dur: +(e - s - 0.02).toFixed(3) }, fade(e)))); return true; };
        const font = F.serif ? SERIF : FONT, wt = F.serif ? 700 : 700;
        const Y = { mid: 900, low: 1300, top: 380, box: 560 };
        // a block of lines at the look's place; returns its top and bottom (px) or null when it can't fit
        function block(s, s0, e0, o3) {
          o3 = o3 || {};
          const px = o3.px || F.px, place = o3.place || F.place;
          const boxed = place === "box";
          // a centred line reads as a column (the reference's five short lines), not a banner
          const maxW = FW - 2 * PAD - (boxed ? 140 : place === "mid" ? 200 : 80);
          const Wr = wrap(s, px, maxW, Math.max(30, Math.round(px * 0.62)), wt, o3.most || 6, boxed ? FONT : font);
          if (!Wr) return null;
          const lh = 1.16, h = Wr.lines.length * Wr.px * lh;
          let cy = o3.y != null ? o3.y : Y[place] || 900;
          if (place === "low") cy = Math.min(cy, 1600 - h / 2);   // clear of the watermark and the bottom bar
          if (place === "top" || place === "box") cy = Math.max(cy, 300 + h / 2);
          const o2 = boxed
            ? { text: Wr.lines.join("\n"), size: U(Wr.px), weight: 600, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.95, boxRadius: 0.2, lineH: lh, y: cy / FH }
            : { text: Wr.lines.join("\n"), size: U(Wr.px), font: font, weight: wt, strokeW: F.serif ? 0.05 : 0.07, shadow: true, shOpacity: 0.6, shBlur: 0.35, lineH: lh, y: cy / FH };
          if (o3.animIn) o2.animIn = o3.animIn;
          if (!put(o2, s0, e0)) return null;
          return { top: cy - h / 2 - (boxed ? Wr.px * 0.3 : 0), bot: cy + h / 2 + (boxed ? Wr.px * 0.3 : 0) };
        }
        // a heading the format needs: PRO / CON / VERDICT in a small chip above the line, or a thumb / tick before it
        function heading(kind, top, s0, e0) {
          const h = HEAD[kind === "verdict-unmarked" ? "verdict" : kind]; if (!h) return;
          const px = 40, w = widthOf(h, px, 800) + px * 1.1;
          const dark = kind === "con";
          put({ text: h, size: U(px), weight: 800, color: dark ? WHITE : INK, boxOn: true, boxColor: dark ? "#1c1c1e" : WHITE, boxOpacity: 0.95, boxRadius: 0.45,
            x: 0.5, y: (top - 46) / FH, animIn: "pop", animInLen: 0.15 }, s0, e0);
          void w;
        }
        const shown = [];
        let qShown = "";
        // the question
        if (Q) {
          const qs = ok.find((sg) => sg.role === "q");
          if (F.q === "held") {
            const Wr = wrap(Q, 52, FW - 2 * PAD - 100, 36, 700, 2);
            if (Wr && put({ text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, color: INK, boxOn: true, boxColor: WHITE, boxOpacity: 0.95, boxRadius: 0.3, y: (250 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH }, 0, len)) qShown = Q;
          } else if (qs) {
            const q2 = F.caps ? Q.toUpperCase() : Q;
            const r = F.q === "top" ? block(q2, qs.s, qs.e, { place: "top", px: Math.min(50, F.px + 2), most: 3 }) : block(q2, qs.s, qs.e, { place: "mid", px: Math.min(56, F.px + 2), most: 4 });
            if (r) qShown = Q;
          } else if (vFirst && ok[0]) {
            // the verdict-first look: the question small on top over the opening verdict
            const Wr = wrap(Q, 48, FW - 2 * PAD - 100, 34, 700, 2);
            if (Wr && put({ text: Wr.lines.join("\n"), size: U(Wr.px), weight: 700, strokeW: 0.06, shadow: true, shOpacity: 0.6, shBlur: 0.35, y: (300 + (Wr.lines.length - 1) * Wr.px * 0.58) / FH }, ok[0].s, ok[0].e)) qShown = Q;
          }
          if (qShown && qSaid && qs) skip.push({ s: Math.max(0, qs.s - 0.02), e: Math.min(qs.e, qSaid.e - (first.talkA || 0)) + 0.02 });
        }
        // each pro or con, and the verdict
        ok.forEach((sg) => {
          if (sg.role === "q") return;
          const it = sg.it, kind = it.k.kind;
          const marked = kind === "pro" || kind === "con" || kind === "verdict";
          const isV = sg.role === "verdict";
          let s = it.line;
          // a heading look: the creator's marker becomes the heading (PRO, CON, VERDICT); the rest shows as typed
          if (marked && F.head === "tag") s = it.k.rest;
          else if (marked && kind !== "verdict" && (F.head === "icon" || F.head === "tick")) s = (F.head === "icon" ? ICON : TICK)[kind] + " " + it.k.rest;
          const o3 = {};
          if (isV && F.vbig) { o3.px = Math.max(F.px + 16, 62); o3.most = 4; o3.animIn = "pop"; }
          if (F.q === "held" && F.place === "top") o3.y = 520;
          const r = block(s, sg.s + 0.05, sg.e, o3);
          if (!r) return;
          shown.push(it.line);
          if (F.head === "tag" && (marked || kind === "verdict-unmarked")) heading(kind, r.top, sg.s + 0.05, sg.e);
        });

        // captions: only on the first video's talking, in the looks that have them, and never under a line
        const capStyle = talks ? (opt.capStyle || F.cap) : "";
        if (capStyle) ok.forEach((sg) => { if (sg.role !== "q" && sg.m === talkM) skip.push({ s: sg.s, e: sg.e }); });
        const nP = P.length, shownP = shown.filter((l) => l !== V.line).length;
        return {
          clips: clips,
          texts: texts,
          overlays: [],
          sfx: [],
          captions: capStyle ? { style: capStyle, y: F.capY, skip: skip.filter((k) => k.e > k.s) } : undefined,
          music: F.music ? { query: F.music, gain: talks ? 0.15 : 0.4 } : undefined,
          summary: "Is it worth it? (" + F.name + "): " + (qShown ? "question \"" + qShown + "\"" + (qSaid ? " (as you said it)" : "") : "no question typed or said") +
            ", " + shownP + " of " + nP + " pro" + (nP === 1 ? "" : "s") + " and cons" + ", verdict " + (shown.indexOf(V.line) >= 0 ? "\"" + V.line + "\"" : "not shown (too long for the screen)") +
            (vFirst ? ", the verdict first" : "") + ", " + len.toFixed(1) + " s" +
            (M < S ? "; some clips carry more than one line (add one clip per line for a cut on each)" : "") +
            (left ? "; " + left + " clip" + (left === 1 ? "" : "s") + " left out (one per line)" : "") + (dropped ? "; " + dropped + " clips left out (14 at most)" : "") +
            (talks && capStyle ? "; captions on your talking" : "") + (F.music ? "; with a song" : "")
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
