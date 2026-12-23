/* ═══════════════════════════════════════════════════════════
   next/at/k02.js: Guess the price (auto template quiz-guess-price)
   Made from the wave 3 research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3, RESEARCH-RC.md #3, folder
   examples/wave3/K02-guess-price). Goal: show the product and anchor its price; the comments do the rest (one held-back
   video had 3,196 comments on 241k views).

   The evidence: the piece is shown first with the question ("Guess the price", "Can you guess the price of this ring
   set?"), there is a real stretch to guess in (the making, or just the piece), and then the price lands on a cut (a tag
   close-up, a number popping up), or it is held back and the answer goes to the comments.

   The creator adds the finished piece first, then any process clips (one item), or one clip per item (2 to 5 items).
   They type each item's name and price, like "Ring set: $1,450", and may type their own question. The price on screen
   is EXACTLY what they typed (never worked out, rounded or invented); an item without a price is held back, and the
   question comes back at the end instead. No countdown, no timer: the guessing window is simply the time before the
   price appears. No AI (tokens 0). Everything is plain editor clips and texts, so all of it can be changed by hand.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const MAX_ITEMS = 5, MAX_LINE = 60;
  const tidy = (s, n) => {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    if (s.length <= (n || 80)) return s;
    const c = s.slice(0, (n || 80) + 1), sp = c.lastIndexOf(" ");
    return (sp >= (n || 80) * 0.5 ? c.slice(0, sp) : s.slice(0, n || 80)).trim();
  };
  // a price as typed: a currency sign or word with a number, or a number alone ("$1,450", "£85", "1.2k €", "250 dollars")
  const CUR = "[$€£¥₹₱₩₦₺₽฿]|(?:US|AU|CA|NZ|HK|SG|NT|R)\\$|USD|EUR|GBP|AUD|CAD|NZD|PHP|INR|CHF|SEK|NOK|DKK|ZAR|AED|SAR|MXN|BRL|R";
  const WORDS = "dollars?|bucks|euros?|pounds?|quid|pesos?|rupees?|kr|zł|zl|lei|usd|eur|gbp|aud|cad|nzd|php|inr|chf";
  const NUM = "\\d[\\d,.\\s]*\\d|\\d";
  const VALUE = new RegExp("^(?:(?:" + CUR + ")\\s?(?:" + NUM + ")(?:\\s?[kKmM])?(?:\\s?(?:" + WORDS + "))?|(?:" + NUM + ")(?:\\s?[kKmM])?\\s?(?:" + CUR + "|" + WORDS + ")?)(?:\\s?(?:each|per \\w+|a \\w+|\\+|\\/\\s?\\w+))?$", "i");
  const HELD = /^(\?+|hidden|secret|held back|hold back|no price|comment|comments|guess)$/i;
  const isValue = (s) => VALUE.test(String(s).trim());
  // one typed line: { name, value } (value "" = held back), or { question } for a line asking something
  function readLine(l) {
    // read the whole line first (a price at the end of a long line is never lost), then fit the name
    const r = readWhole(tidy(l, 400));
    if (r && r.name && r.name.length > MAX_LINE) r.name = tidy(r.name, MAX_LINE);
    if (r && r.question && r.question.length > MAX_LINE) return null;   // a question too long for the screen: the fixed one shows
    return r;
  }
  function readWhole(s) {
    if (!s) return null;
    if (isValue(s)) return { name: "", value: s };
    // "Name: $1,450", "Name - $1,450", "Name — 1450", "Name = £85", "Name | €40": the part after the LAST separator
    const seps = [": ", " - ", " – ", " — ", " = ", " | ", " / ", ", "];
    let cut = -1, sep = "";
    seps.forEach((x) => { const i = s.lastIndexOf(x); if (i > cut) { cut = i; sep = x; } });
    if (cut > 0) {
      const a = s.slice(0, cut).trim(), b = s.slice(cut + sep.length).trim();
      if (b && isValue(b)) return { name: a, value: b };
      if (b && HELD.test(b)) return { name: a, value: "" };
    }
    // "Ring set $1,450", "Bouquet 85 euros": a value with a currency at the end, after the name
    const m = new RegExp("^(.*?\\S)\\s+((?:" + CUR + ")\\s?(?:" + NUM + ")(?:\\s?[kKmM])?(?:\\s?(?:" + WORDS + "))?(?:\\s?(?:each|per \\w+|a \\w+|\\/\\s?\\w+))?|(?:" + NUM + ")(?:\\s?[kKmM])?\\s?(?:" + CUR + "|" + WORDS + ")(?:\\s?(?:each|per \\w+|a \\w+|\\/\\s?\\w+))?)$", "i").exec(s);
    if (m && isValue(m[2])) return { name: m[1].replace(/[\s:,–—-]+$/, ""), value: m[2] };
    if (/\?\s*$/.test(s) || /^(guess|can you guess|how much|what do you think|what would you pay|what would you)\b/i.test(s)) return { question: s };
    return { name: s, value: "" };
  }
  /* The typed lines: { question, items: [{name, value}] }. A name on its own line followed by a price on the next is one
     item ("Ring set" / "$1,450"). */
  function readItems(lines) {
    const L = (lines || []).map(readLine).filter(Boolean).slice(0, 14);
    let question = "";
    const items = [];
    L.forEach((x) => {
      if (x.question != null) { if (!question) question = x.question; else items.push({ name: x.question.replace(/\?+$/, ""), value: "" }); return; }
      const prev = items[items.length - 1];
      if (!x.name && x.value && prev && prev.name && !prev.value && !prev.joined) { prev.value = x.value; prev.joined = true; return; }
      items.push({ name: x.name, value: x.value });
    });
    return { question: question, items: items.map((x) => ({ name: x.name, value: x.value })) };
  }

  const API = { readLine: readLine, readItems: readItems, isValue: isValue };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", SERIF = "Cormorant Garamond", SCRIPT = "Dancing Script", INK = "#111114", GOLD = "#ffd60a";
    const HEAD = "Guess the price", REVEAL = "Price reveal";
    const MSG_NONE = "Add your photos or videos first: the finished piece first, then any clips of you making it.";
    const MSG_MANY = (n) => "This template shows up to " + MAX_ITEMS + " items. You typed " + n + ". Keep your best " + MAX_ITEMS + ", then try again.";
    const MSG_MATCH = (i, c) => "With more than one item, add one clip or photo per item, in the same order as your lines (you typed " + i + " items and added " + c + "). Then try again.";
    const MSG_SHORT = (many) => (many ? "Each item's clip" : "The clip of the finished piece") + " needs to be at least 2 seconds, so people have time to guess. Use a longer clip (or a photo), then try again.";
    const MSG_MEDIA = (c) => "This template shows the finished piece and up to 6 clips of the making (7 in all). You added " + c + ". Keep the best ones, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font, italic) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (italic ? "italic " : "") + (weight || 700) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // one line if it fits, else two (or three) balanced lines; the size shrinks (to min) until it fits
    function wrap(t, px, maxW, min, weight, font, most) {
      const wd = (s) => widthOf(s, px, weight, font), words = String(t).split(" ");
      for (; px >= min; px -= 2) {
        if (wd(t) <= maxW) return { lines: [t], px: px };
        let best = null;
        for (let k = 1; k < words.length; k++) {
          const a = words.slice(0, k).join(" "), b = words.slice(k).join(" "), m = Math.max(wd(a), wd(b));
          if (m <= maxW && (!best || m < best.m)) best = { m: m, lines: [a, b] };
        }
        if (!best && (most || 2) >= 3) for (let k = 1; k < words.length - 1; k++) for (let j = k + 1; j < words.length; j++) {
          const p = [words.slice(0, k).join(" "), words.slice(k, j).join(" "), words.slice(j).join(" ")], m = Math.max.apply(null, p.map(wd));
          if (m <= maxW && (!best || m < best.m)) best = { m: m, lines: p };
        }
        if (best) return { lines: best.lines, px: px };
      }
      return { lines: [t], px: min };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0, shadow: true, shColor: "#000000",
        shOpacity: 0.5, shBlur: 0.35, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2 }, o);
    }

    /* The looks, each from one real "guess the price" video (or made plain). Places are pixels on 1080 x 1920.
       q:      how the question sits: game (big gold "Guess the price" with the item's name under it) / serif (a thin
               serif line) / block (bold outlined lines held the whole video) / script / plain / small (a quiet line)
       qY, qPx: its height and size; qAll: held the whole video
       guess:  seconds of the piece with the question (the guessing window, before process clips or the price)
       beat:   seconds per process clip (one item); fast: process clips come first and quick, the piece last
       show:   seconds the price is held (it lands on a cut, then pops a beat later)
       price:  big (a big number in the middle) / gold (a big gold number) / tag (a white tag low on the left) / line (a
               small line at the top) / serif / script / pill (a white pill under the held question) / corner / list
               (every price together at the end)
       pY:     the price's height; cue: "Price reveal" for the last second before the cut */
    const FORMATS = [
      { id: "game-show", name: "Game show", ref: "https://www.tiktok.com/@johndyso/video/7426700940587175176",
        q: "game", qY: 300, qPx: 84, guess: 4.2, beat: 2, show: 3, price: "gold", pY: 760, cue: true },
      { id: "serif-line", name: "Serif question", ref: "https://www.tiktok.com/@calliejewelry/video/7567935149875137823",
        q: "serif", qY: 1180, qPx: 66, guess: 4, beat: 2.4, show: 3.2, price: "serif", pY: 1180 },
      { id: "quick-cuts", name: "Quick cuts", ref: "https://www.tiktok.com/@september__studio/video/7420368794234768648",
        q: "small", qY: 250, qPx: 46, guess: 2.6, beat: 0.9, fast: true, show: 3.2, price: "big", pY: 860 },
      { id: "held-question", name: "Held question", ref: "https://www.tiktok.com/@pflourhouse/video/7495153860684614955",
        q: "block", qY: 520, qPx: 58, qAll: true, guess: 4.5, beat: 2.6, show: 3.2, price: "pill", pY: 0 },
      { id: "price-line", name: "Price on top", ref: "https://www.tiktok.com/@thejonnycakes/video/7226797661901376811",
        q: "plain", qY: 420, qPx: 58, guess: 3.6, beat: 2, show: 3, price: "line", pY: 290 },
      { id: "script-hook", name: "Script hook", ref: "https://www.tiktok.com/@fiorellabakeshop/video/7079826761005010182",
        q: "script", qY: 300, qPx: 78, guess: 3.8, beat: 2.2, show: 3.2, price: "script", pY: 330 },
      { id: "big-number", name: "Big number", ref: "https://www.tiktok.com/@blushing_blooms/video/7221643796558269738",
        q: "plain", qY: 300, qPx: 56, guess: 3.8, beat: 2.2, show: 3.4, price: "big", pY: 300 },
      { id: "price-tag", name: "Price tag", ref: "https://www.tiktok.com/@johndyso/video/7426700940587175176",
        q: "plain", qY: 330, qPx: 60, guess: 4, beat: 2, show: 3, price: "tag", pY: 1330 },
      { id: "all-at-end", name: "All prices at the end", ref: "made",
        q: "plain", qY: 330, qPx: 58, guess: 4, beat: 2, show: 2.2, price: "list", pY: 760 },
      { id: "quiet-corner", name: "Quiet corner", ref: "made",
        q: "corner", qY: 210, qPx: 44, guess: 4, beat: 2.2, show: 3, price: "corner", pY: 210 }
    ];
    const KEYS = ["q", "qY", "qPx", "qAll", "guess", "beat", "fast", "show", "price", "pY", "cue"];

    T.add({
      id: "quiz-guess-price", name: "Guess the price", lane: "quiz", look: "rank",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "Your finished piece with \"Guess the price\", a real moment to guess (or the making), then the price you typed lands on a cut. Leave the price out and it is held back, with the question asked again at the end. Up to 5 items in a row.",
      steps: ["Add the finished piece first, then any clips of you making it. Or one clip per item, up to 5", "Type each item and its price, like Ring set: $1,450. Leave the price out to hold it back", "It asks, waits, then shows the price you typed. You can change any of it after"],
      needs: [
        { id: "count", say: "1 to 7 photos or videos: the finished piece first, then the making (or one per item)", check: (m) => m.length >= 1 && m.length <= 7 },
        { id: "len", say: "Each video at least 2 seconds", check: (m) => m.every((x) => x.type !== "video" || x.duration >= 2), wait: (m) => m.some((x) => x.type === "video" && !x.duration) },
        { id: "first", say: "Start with the finished piece, filmed close and steady: it is the hook and the reveal", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your items and prices", what: "items and prices", placeholder: "Ring set: $1,450", min: 0, max: 11, maxLen: MAX_LINE, open: true,
        note: "One item per line with its price, exactly as it should read: \"Ring set: $1,450\". Leave the price out (\"Ring set\") to hold it back for the comments. A line ending in ? is your own question. More than one item: one clip or photo each, in the same order." },
      formats: FORMATS,
      preview: "next/at/k02.mp4?v=w3",
      poster: "next/at/k02.jpg?v=w3",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const base = Object.assign({}, FORMATS[0]);
        if (opt.format && opt.format.id && opt.format.id !== base.id) KEYS.forEach((k) => { delete base[k]; });
        const F = Object.assign(base, opt.format || {});
        const media = ((ed && ed.media) || []).filter((m) => m && (m.type === "video" || m.type === "image"));
        if (!media.length) throw new Error(MSG_NONE);

        // 1) the items and their prices, exactly as typed
        const R = readItems(Array.isArray(opt.labels) ? opt.labels : []);
        let items = R.items.length ? R.items : [{ name: "", value: "" }];
        if (items.length > MAX_ITEMS) throw new Error(MSG_MANY(items.length));
        if (items.length > 1 && media.length !== items.length) throw new Error(MSG_MATCH(items.length, media.length));
        if (items.length === 1 && media.length > 7) throw new Error(MSG_MEDIA(media.length));
        const many = items.length > 1;
        // the guessing window is real: every piece shown with the question is on screen for at least 2 seconds
        const shortOne = (many ? media : media.slice(0, 1)).find((m) => m.type === "video" && !(+m.duration >= 2));
        if (shortOne) throw new Error(MSG_SHORT(many));

        // 2) the timeline. A piece with a guess part and a reveal part that starts on a cut.
        const GUESS = Math.max(2.4, +F.guess || 4), SHOW = Math.max(2.2, +F.show || 3), BEAT = Math.max(0.6, +F.beat || 2);
        const clips = [];
        let t = 0;
        const put = (m, a, len, extra) => {
          if (m.type === "image") clips.push(Object.assign({ mediaId: m.id, dur: len }, extra || {}));
          else clips.push(Object.assign({ mediaId: m.id, in: a, out: a + len }, extra || {}));
          const s = t; t += len; return { s: s, e: t };
        };
        const dOf = (m) => (m.type === "image" ? 1e9 : Math.max(0.3, +m.duration || 0));
        // the guess part from the start; the reveal part from the end of the clip (a jump cut) or, when the clip is short, a replay
        // (a guess part that would stop just short of the clip's end runs to its very end: a replay after a stop in its
        // last half second breaks the app's fast export, B15)
        const guessPart = (m, want) => { const d = dOf(m); return put(m, 0, d - want < 0.55 ? Math.min(want + 0.55, d) : want); };
        const revealPart = (m, used, want) => {
          const d = dOf(m);
          if (m.type === "image") return put(m, 0, want, { zoom: 1, kf: { zoom: [[0, 1, "linear"], [want, 1.05, "linear"]] } });
          const len = Math.min(want, d);
          return put(m, d >= used + len + 0.6 ? d - len : d >= used + len ? used : Math.max(0, d - len), len);
        };
        const rounds = [];   // { k, item, qs, qe, rs, re }: the guessing window [qs, rs) and the reveal [rs, re)
        if (many) {
          items.forEach((it, k) => {
            const m = media[k];
            const g = guessPart(m, GUESS), r = revealPart(m, g.e - g.s, SHOW);
            rounds.push({ k: k, item: it, qs: g.s, rs: r.s, re: r.e });
          });
        } else {
          const hero = media[0], proc = media.slice(1);
          const it = items[0];
          if (F.fast && proc.length) {
            // the making first, quick, then the piece with the price
            proc.forEach((m) => { const d = dOf(m); put(m, m.type === "image" ? 0 : Math.max(0, Math.min(d * 0.3, d - BEAT)), Math.min(BEAT, d)); });
            const g = guessPart(hero, Math.min(GUESS, 2.2)), r = revealPart(hero, g.e - g.s, SHOW);
            rounds.push({ k: 0, item: it, qs: 0, rs: r.s, re: r.e });
          } else {
            const g = guessPart(hero, proc.length ? GUESS : GUESS + 0.6);
            proc.forEach((m) => { const d = dOf(m); put(m, m.type === "image" ? 0 : Math.max(0, Math.min(d * 0.3, d - BEAT)), Math.min(BEAT, d)); });
            const r = revealPart(hero, g.e - g.s, SHOW);
            rounds.push({ k: 0, item: it, qs: 0, qe: g.e, rs: r.s, re: r.e });
          }
        }
        const LEN = t;
        // a slow push-in on each reveal: the piece is the payoff
        // (clips are plain parts; the push is on the reveal clip only)
        rounds.forEach((rd) => {
          const c = clips.find((x, i) => { let s = 0; for (let j = 0; j < i; j++) s += clips[j].dur != null ? clips[j].dur : clips[j].out - clips[j].in; return Math.abs(s - rd.rs) < 0.01; });
          if (c && !c.kf) { const d = rd.re - rd.rs; c.zoom = 1; c.kf = { zoom: [[0, 1, "linear"], [d, 1.04, "linear"]] }; }
        });

        // 3) the words: the question, the round, the cue, the price (as typed) or the question again when it is held back
        const texts = [];
        const maxW = FW - 2 * 90;
        const anyName = items.some((x) => x.name);
        const ask = R.question || (!many && items[0].name && F.q !== "game" ? HEAD + ": " + items[0].name : HEAD);
        const fadeOut = (s, d) => (s + d < LEN - 0.05 ? "fade" : null);
        const put1 = (o) => { if (o.dur > 0.05) texts.push(text(Object.assign({ animOut: fadeOut(o.start, o.dur), animOutLen: 0.2 }, o))); };
        const block = (str, start, dur, y, px, min, weight, font, extra, most) => {
          const W2 = wrap(str, px, maxW, min, weight, font, most);
          put1(Object.assign({ text: W2.lines.join("\n"), start: start, dur: dur, size: U(W2.px), weight: weight, font: font || FONT, y: (y + (W2.lines.length - 1) * W2.px * 0.58) / FH }, extra || {}));
          return W2;
        };
        const qStyle = {
          game: { weight: 900, color: GOLD, strokeW: 0.07, shOpacity: 0.35 },
          serif: { weight: 600, font: SERIF, shOpacity: 0.7 },
          block: { weight: 800, strokeW: 0.09, shadow: false },
          script: { weight: 700, font: SCRIPT, shOpacity: 0.45 },
          plain: { weight: 700, shOpacity: 0.7 },
          small: { weight: 600, shOpacity: 0.7 },
          corner: { weight: 600, shOpacity: 0.7 }
        }[F.q] || { weight: 700 };
        const qLine = (str, start, dur) => {
          if (F.q === "corner") {
            const W2 = wrap(str, F.qPx, 640, 30, 600);
            const w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px, 600)));
            put1(Object.assign({ text: W2.lines.join("\n"), start: start, dur: dur, size: U(W2.px), weight: 600, align: "left", x: (80 + w / 2) / FW, y: (F.qY + (W2.lines.length - 1) * W2.px * 0.58) / FH }, qStyle));
            return;
          }
          const s = F.q === "game" ? String(str).toUpperCase() : str;
          block(s, start, dur, F.qY, F.qPx, F.q === "game" ? 48 : 32, qStyle.weight, qStyle.font, Object.assign({}, qStyle, { animIn: start < 0.05 ? null : "fade" }), F.q === "block" ? 3 : 2);
        };
        const priceAt = (rd) => rd.rs + 0.35;   // the cut lands first, the number a beat after
        rounds.forEach((rd) => {
          const it = rd.item, qEnd = F.qAll ? LEN : (rd.qe != null ? rd.qe : rd.rs);
          // the question: from the start of the round (or the whole video), until the guessing ends
          if (!F.qAll || rd.k === 0) qLine(ask, rd.qs, qEnd - rd.qs - 0.03);
          // under it: the item's name (game show), and the round
          let y = F.qY;
          if (F.q === "game") {
            const top = wrap(ask.toUpperCase(), F.qPx, maxW, 48, 900);
            y = F.qY + (top.lines.length - 1) * top.px * 1.16 + top.px * 0.7;
            const nm = it.name ? it.name.toUpperCase() : "";
            if (nm) { const W2 = block(nm, rd.qs, (rd.qe != null ? rd.qe : rd.rs) - rd.qs - 0.03, y + 46, 60, 36, 800, FONT, { color: GOLD, strokeW: 0.07, shOpacity: 0.35, animIn: rd.qs < 0.05 ? null : "fade" }); y += 46 + W2.lines.length * W2.px * 1.1; }
          } else if (many && it.name && F.price !== "list") {
            const qW = wrap(F.q === "game" ? ask.toUpperCase() : ask, F.qPx, maxW, 32, qStyle.weight, qStyle.font, F.q === "block" ? 3 : 2);
            const ny = F.qY + (qW.lines.length - 1) * qW.px * 1.16 + qW.px * 0.62 + 40;
            if (F.q !== "corner" && F.q !== "block" && F.price !== "line") block(it.name, rd.qs, rd.rs - rd.qs - 0.03, ny, 46, 30, 600, FONT, { shOpacity: 0.7, animIn: rd.qs < 0.05 ? null : "fade" });
          }
          if (many) {
            const s = "Round " + (rd.k + 1), px = 40, w = widthOf(s, px, 700);
            put1({ text: s, start: rd.qs, dur: rd.re - rd.qs - 0.03, size: U(px), weight: 700, shOpacity: 0.7, x: (FW - 80 - w / 2) / FW, y: 170 / FH, animIn: rd.qs < 0.05 ? null : "fade" });
          }
          // the cue, in the last second of the guessing window
          if (F.cue && it.value && rd.rs - rd.qs >= 3) put1({ text: REVEAL, start: rd.rs - 0.95, dur: 0.92, size: U(54), weight: 700, shOpacity: 0.6, y: F.pY / FH, animIn: "fade" });
          // the price, as typed, or held back
          if (F.price === "list") return;
          const at = priceAt(rd), dur = rd.re - at - 0.02;
          if (!it.value) {
            // held back: the question again on the piece, for the comments
            if (!F.qAll) qLine(ask, rd.rs + 0.2, rd.re - rd.rs - 0.22);
            return;
          }
          const v = it.value;
          if (F.price === "gold" || F.price === "big") {
            const W2 = wrap(v, F.price === "gold" ? 150 : 170, maxW, 64, 900);
            put1({ text: W2.lines.join("\n"), start: at, dur: dur, size: U(W2.px), weight: 900, color: F.price === "gold" ? GOLD : "#ffffff", strokeW: F.price === "gold" ? 0.05 : 0, shOpacity: 0.5, y: F.pY / FH, animIn: "pop", animInLen: 0.35 });
            if (F.price === "big" && it.name && F.q !== "game") block(it.name, at, dur, F.pY + W2.px * 0.75 + 30, 46, 30, 600, FONT, { shOpacity: 0.7 });
          } else if (F.price === "serif") {
            block(v, at, dur, F.pY, 96, 50, 600, SERIF, { shOpacity: 0.7, animIn: "fade", animInLen: 0.4 });
          } else if (F.price === "script") {
            block(v, at, dur, F.pY, 110, 56, 700, SCRIPT, { shOpacity: 0.45, animIn: "fade", animInLen: 0.4 });
          } else if (F.price === "line") {
            const s = it.name ? v + " · " + it.name : v;
            block(s, at, dur, F.pY, 64, 36, 700, FONT, { shOpacity: 0.7, animIn: "fade" });
          } else if (F.price === "tag" || F.price === "pill") {
            const W2 = wrap(v, F.price === "tag" ? 96 : 76, 760, 40, 800);
            const w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px, 800))) + W2.px * 0.64;
            let y = F.pY;
            if (F.price === "pill") { const qW = wrap(ask, F.qPx, maxW, 32, 800, FONT, 3); y = F.qY + (qW.lines.length - 1) * qW.px * 1.16 + qW.px * 0.6 + 70 + W2.px * 0.7; }
            put1({ text: W2.lines.join("\n"), start: at, dur: dur, size: U(W2.px), weight: 800, color: INK, shadow: false, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.3,
              x: F.price === "tag" ? Math.min(0.5, (90 + w / 2) / FW) : 0.5, y: y / FH, animIn: "pop", animInLen: 0.3 });
          } else if (F.price === "corner") {
            const W2 = wrap(v, 64, 640, 36, 800), w = Math.max.apply(null, W2.lines.map((l) => widthOf(l, W2.px, 800)));
            put1({ text: W2.lines.join("\n"), start: at, dur: dur, size: U(W2.px), weight: 800, align: "left", shOpacity: 0.7, x: (80 + w / 2) / FW, y: (F.pY + 90) / FH, animIn: "fade" });
          }
        });
        // all at the end: every price together on the last piece, one line each, as typed
        if (F.price === "list") {
          const last = rounds[rounds.length - 1], rows = items.filter((x) => x.value);
          if (rows.length) {
            const lines = rows.map((x) => (x.name && many ? x.name + "  " + x.value : x.value));
            const W2 = wrap(lines[0], many ? 76 : 130, maxW, 34, 800);
            const px = many ? Math.min.apply(null, lines.map((l) => wrap(l, 76, maxW, 34, 800).px)) : W2.px;
            put1({ text: lines.join("\n"), start: last.rs + 0.35, dur: last.re - last.rs - 0.37, size: U(px), weight: 800, shOpacity: 0.6, y: (F.pY + (lines.length - 1) * px * 0.58) / FH, animIn: "pop", animInLen: 0.35 });
          } else qLine(ask, last.rs + 0.2, last.re - last.rs - 0.22);
          if (rows.length < items.length && rows.length) { /* the others stay held back: their names don't get a price */ }
        }

        const shown = items.filter((x) => x.value).map((x) => (x.name ? x.name + " " : "") + x.value);
        const held = items.filter((x) => !x.value).length;
        return {
          clips: clips,
          texts: texts,
          overlays: [],
          sfx: [],
          music: { query: "light playful", gain: 0.4 },
          summary: (many ? items.length + " items" : "One piece" + (media.length > 1 ? " and " + (media.length - 1) + " making clip" + (media.length === 2 ? "" : "s") : "")) +
            ", question \"" + ask + "\"" + (shown.length ? "; price" + (shown.length > 1 ? "s" : "") + " shown as you typed: " + shown.join(", ") : "") +
            (held ? "; " + (held === items.length ? (many ? "all prices" : "the price") : held + " held back") + (held === items.length ? " held back" : "") + " (type it after the name to show it)" : "") +
            (anyName || R.question ? "" : "; type the item's name and price, like Ring set: $1,450") +
            ((Array.isArray(opt.labels) ? opt.labels : []).some((x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim().length > MAX_LINE + 12) ? "; a name longer than " + MAX_LINE + " letters lost its end: shorten it to show it whole" : "") + "."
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
