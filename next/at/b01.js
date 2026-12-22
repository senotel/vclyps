/* ═══════════════════════════════════════════════════════════
   next/at/b01.js: Pack an order with me (auto template work-pack)
   Made from the wave-2 template B01 in ethlenos-dev (NO UPLOAD/autotemplate, nw_b01.py + nw_work.py, fifteen real
   packing videos, the biggest 12M, 5.1M and 1.6M views).

   One video of you packing one order. Say who it's for (first name) and what it is, name each thing as it goes in,
   and end with "ready to ship". Calm by design, like the real ones: your video fills the frame and the only things added are
     - one small line at the top for the first seconds: "Packing an order for Maya" (or "Pack an order with me"),
       with a tiny line under it for what it is ("candle box")
     - a small tag in the upper third as each item is named, with a tiny count ("2/4"), for about 1.5 seconds
     - your own end words ("Ready to ship") in the same place, held to the end
   No word captions, music or sounds are added (most of the big packing videos have none); your own sound stays.

   It follows what you say, so it first runs the shared speech check (next/at/_speech.js, window.EthSpeech): too few
   words for the video's length, or words that look like song lyrics, stop it with a plain message. For a silent or
   ASMR video the creator can type 2 to 6 short item labels instead (opt.labels): they are spaced evenly over the video
   and the words are not used.
   Everything is plain editor texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const findSaid = T._findSaid;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter";
    const PAD = 64, HOOK_Y = 236, SUB_Y = 294, TAG_Y = 560;
    const HOLD = 1.5, GAP = 0.15, MAX_ITEMS = 8, MAX_LABELS = 6;
    const MSG_ITEMS = "This template follows what you say. Name each thing out loud as it goes in the box, then try again.";

    let ctx = null;
    function widthOf(text, px, weight) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px " + FONT + ", system-ui, sans-serif";
      return ctx.measureText(String(text)).width;
    }
    function fitPx(text, px, maxW, min, weight) {
      while (px > min && widthOf(text, px, weight) > maxW) px -= 2;
      return px;
    }
    // a text in this format's one plain look: Inter, white, thin black outline
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 700, strokeColor: "#000000", strokeW: 0.08, shadow: false,
        x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.25 }, o);
    }
    // short, one line, first letter up; nothing past `n` letters
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").replace(/^[\s.,!?:;-]+|[\s.,!?:;-]+$/g, "");
      if (!s) return "";
      s = s.charAt(0).toUpperCase() + s.slice(1);
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }
    // the creator's own words for a phrase found at word i (as heard, so the end line says exactly what was said)
    function heard(words, i, phrase) {
      const n = Math.max(1, T.norm(phrase).split(" ").filter(Boolean).length);
      return words.slice(i, i + n).map((w) => w.w).join(" ");
    }
    // a speech check even if _speech.js has not loaded yet (the shared one is used when it is there)
    function speechCheck(words, seconds) {
      if (window.EthSpeech && window.EthSpeech.check) return window.EthSpeech.check(words, seconds);
      const wps = words.length / Math.max(1, seconds || 1);
      return wps < 1.2 ? { ok: false, reason: "few", message: "This template follows what you say. Say each step out loud, then try again." } : { ok: true };
    }
    function spread(labels, seconds) {
      if (window.EthSpeech && window.EthSpeech.spread) return window.EthSpeech.spread(labels, seconds);
      const a = seconds * 0.1, step = (seconds * 0.75) / labels.length;
      return labels.map((l, k) => ({ label: l, s: a + k * step, e: a + (k + 1) * step }));
    }
    const typedLabels = (o) => (o && Array.isArray(o.labels) ? o.labels.map((x) => tidy(x, 18)).filter(Boolean).slice(0, MAX_LABELS) : []);
    /* G8 2026-12-21, the owner's rule: no word on screen that the creator didn't say or type. The AI's item names, the
       customer's name and "what it is" are kept only when every word was said or typed (T.keepSaid: case, endings,
       number forms and small mishearings pass); else an item shows its own words as heard and the others are left out. */
    const isSaid = (t, words, extra, bag) => !t || !T.keepSaid || !!T.keepSaid(t, words, extra, bag);
    const FILLER = /^(um+|uh+|erm|er|ah|hmm+|like)$/i;
    function saidRun(words, i, n) {
      const out = [];
      for (let k = i; k < Math.min(words.length, i + n + 2) && out.length < n; k++) {
        const w = String(words[k].w || ""), c = w.replace(/[^\p{L}\p{N}'&$%+-]+/gu, "");
        if (c && !FILLER.test(c)) out.push(c);
        if (/[.!?,]$/.test(w)) break;
      }
      return tidy(out.join(" ").replace(/^(the|a|an|my|our|some)\s+/i, ""), 18).replace(/\s+(and|or|the|a|an|of|for|to|with|your|my|&)$/i, "");
    }

    // the app calls build(answer, words, ed) without the options, so the last prompt's options are kept here
    let lastOpt = null;

    /* 0.128.0 formats: more looks of the same packing video, each copied from one real pack-an-order video (or made
       plain). FORMATS[0] is the look this template always had. Places are pixels on the 1080 x 1920 frame.
       hook:  line = one small line at the top with a tiny one under it (first look) / tiny = one tiny plain line, no
              outline / pink = a pink title at the top / serif = "Pack with me" in thin serif capitals, "For Maya" under
              it / none; hookY its height; hookAll keeps it up the whole video
       items: tag = the name with a tiny count (first look) / name = the name alone / none; itemY their height
       end:   the creator's own end words, held to the end
       cap / capY: word captions (the first look adds none, like most packing videos) */
    const SERIF = "Cormorant Garamond";
    const FORMATS = [
      { id: "classic", name: "Item tags", ref: "https://www.tiktok.com/@themarshmallowco/video/7463361278099148050",
        hook: "line", hookY: HOOK_Y, items: "tag", itemY: TAG_Y, end: true, cap: null },
      { id: "tiny-line", name: "One tiny line", ref: "https://www.tiktok.com/@realmcandles.ca/video/6932500078846364933",
        hook: "tiny", hookY: 1000, items: "none", end: false, cap: null },
      { id: "word-captions", name: "Word captions", ref: "https://www.tiktok.com/@mashibox/video/7462941758544956718",
        hook: "none", items: "none", end: false, cap: "red-box", capY: 0.22 },
      { id: "pov-line", name: "Line all through", ref: "https://www.tiktok.com/@shop.olivelynn/video/7489550866895113514",
        hook: "tiny", hookY: 1100, hookAll: true, items: "none", end: false, cap: null },
      { id: "quiet-captions", name: "Quiet captions", ref: "https://www.tiktok.com/@wearneutralground/video/7366410995847171370",
        hook: "none", items: "none", end: false, cap: "minimal", capY: 0.72 },
      { id: "big-captions", name: "Big captions", ref: "https://www.tiktok.com/@harrisonnott/video/7509482105089330454",
        hook: "none", items: "none", end: false, cap: "karaoke", capY: 0.55 },
      { id: "pink-title", name: "Pink title", ref: "https://www.tiktok.com/@stitchesbylope/video/7431984338360667398",
        hook: "pink", hookY: 200, items: "none", end: true, cap: null },
      { id: "serif-title", name: "Serif title", ref: "https://www.tiktok.com/@classievu.jewelry/video/7496542317319408918",
        hook: "serif", hookY: 260, hookAll: true, items: "none", end: false, cap: null },
      { id: "item-names", name: "Item names", ref: "https://www.tiktok.com/@spartacandleco/video/7151944534144896302",
        hook: "none", items: "name", itemY: 560, end: true, cap: null },
      { id: "low-count", name: "Low count", ref: "made",
        hook: "line", hookY: HOOK_Y, items: "tag", itemY: 1300, end: false, cap: null },
      { id: "end-only", name: "Just the end", ref: "made",
        hook: "tiny", hookY: 1000, items: "none", end: true, cap: "minimal", capY: 0.72 }
    ];

    T.add({
      id: "work-pack", name: "Pack an order with me", lane: "work", look: "rank",
      about: "Pack one order on camera and name each thing as it goes in. A small line says who it's for, a small tag names each item with a count, and your own \"ready to ship\" closes it.",
      steps: ["You pack one order and say who it's for, then name each thing as it goes in", "Ethlenos listens for each item and your last words", "A small tag names each item as you say it. You can change any of it after"],
      needs: [
        { id: "one", say: "One video of you packing one order (your hands from above, or you in the frame)", check: (m) => m.length === 1 && m[0].type === "video" },
        { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 12 && m[0].duration <= 200, wait: (m) => m.length === 1 && !m[0].duration },
        { id: "say", say: "Talk while you pack: who it's for (first name only) and what it is, then name each thing as it goes in (\"first, the lavender candle\", \"next up, oat soap\"), and end with \"ready to ship\". A silent or music-only video: type your items instead", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
      ],
      // no-speech mode: the run sheet may offer "type your items" for templates that carry this (see APP-CHANGES.md in ethlenos-dev)
      labels: { say: "Your items, one per line", what: "items", placeholder: "Lavender candle\nOat soap", min: 2, max: MAX_LABELS, maxLen: 18 },
      formats: FORMATS,
      tokens: 4,
      preview: "next/at/b01.mp4",
      poster: "next/at/b01.jpg",
      prompt(words, opt) {
        opt = opt || {}; lastOpt = opt;
        const labels = typedLabels(opt);
        const head = "Ethlenos (formerly vClyps) auto template. You fill in a video template for a creator's video. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Pack an order with me\". A small business owner packs one order on camera. A small line at the top says who it is for; a small tag names each item as it goes in; the creator's own end words (\"ready to ship\") close it.\n";
        if (labels.length) {
          return head + "The video has no usable speech; the creator typed the items instead: " + JSON.stringify(labels) + "\n" +
            "RULES: only from the typed items, never invent. \"what\" is a short name for the whole order if the items make it obvious (e.g. candle box), else empty.\n" +
            "JSON to return:\n{\"what\": \"max 22 letters, or empty\"}";
        }
        const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
        return head +
          "RULES: Only what the creator actually says: never invent an item, a name or a claim. \"for\" is the customer's FIRST name only, and only if said (else empty). Items in spoken order, up to " + MAX_ITEMS + "; include a note, card or sticker only if they say it goes in. Each \"say\" is the transcript word(s) where that item is named, copied exactly as written in the transcript (even misheard), and each comes after the one before. \"name\" is the item as said, short (max 18 letters, e.g. Lavender candle). \"end.say\" is the transcript word(s) where they say it is done (e.g. ready to ship), or empty if they never do. \"timer\" is true only if they say it is a speed pack (as fast as possible, under a minute).\n" +
          "JSON to return:\n{\n \"for\": \"first name or empty\",\n \"what\": \"what the order is, max 22 letters, e.g. candle box, or empty\",\n \"items\": [{\"name\": \"max 18 letters\", \"say\": \"transcript word(s)\"}],\n \"end\": {\"say\": \"transcript word(s), or empty\"},\n \"timer\": false\n}\n" +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || lastOpt || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        // typed items are all a silent video has: a format that shows no items shows them as plain names then
        if (typedLabels(opt).length && F.items === "none") F.items = "name";
        const len = ed.length;
        A = A || {};
        const labels = typedLabels(opt);
        let items = [], end = null;

        if (labels.length) {
          // no-speech mode: the typed items, evenly over the middle of the video; the words are not used
          if (labels.length < 2) throw new Error("Type at least 2 items (one short line each), then try again.");
          items = spread(labels, len).map((x) => ({ name: x.label, s: x.s, e: Math.min(x.e - GAP, x.s + 2.2) }));
        } else {
          // 1) the shared speech check: no template that follows the words runs on silence or a song
          const chk = speechCheck(words, len);
          // RA-6 2026-12-14: point a silent or music-only video to the typed items (the run sheet offers them)
          if (!chk.ok) throw new Error("No talking was found in this video. Name each thing out loud as it goes in, or type your items instead, then try again.");
          // 2) each item where it is said, in order
          let from = 0;
          const BAG = T.saidBag ? T.saidBag(words) : null;
          (Array.isArray(A.items) ? A.items : []).slice(0, MAX_ITEMS + 4).forEach((it) => {
            if (!it || items.length >= MAX_ITEMS) return;
            let name = tidy(it.name, 18); if (!name) return;
            const i = findSaid(words, it.say, from); if (i < 0) return;
            // an unsaid word in the AI's name: the item's own words as heard where it is named
            if (!isSaid(name, words, null, BAG)) { name = saidRun(words, i, Math.max(1, Math.min(4, Math.max(name.split(" ").length, String(it.say || "").split(/\s+/).filter(Boolean).length)))); if (!name) return; }
            items.push({ name: name, s: words[i].s, i: i });
            from = i + 1;
          });
          if (items.length < 2) throw new Error(MSG_ITEMS);
          const es = A.end && A.end.say ? String(A.end.say) : "";
          const ei = es ? findSaid(words, es, from) : -1;
          if (ei >= 0) end = { name: tidy(heard(words, ei, es), 22), s: words[ei].s };
          items.forEach((it, k) => {
            const next = k + 1 < items.length ? items[k + 1].s : end ? end.s : len;
            it.e = Math.max(it.s + 0.4, Math.min(it.s + HOLD, next - GAP));
          });
        }

        const texts = [];
        // 3) the hook: one small line at the top, from frame 1 to about 3 s (or the first item), and a tiny one under it
        let who = labels.length ? "" : tidy(A.for, 16).split(" ")[0];
        if (who && !isSaid(who, words)) who = "";
        const hook = labels.length && opt.hook ? tidy(opt.hook, 30) : who ? "Packing an order for " + who : "Pack an order with me";
        let what = tidy(A.what, 22).toLowerCase();
        if (what && !isSaid(what, labels.length ? [] : words, labels)) what = "";
        const hookEnd = Math.max(2, Math.min(3.2, items[0].s - 0.1));
        const hookDur = F.hookAll ? len : hookEnd + 0.3;
        if (F.hook === "line") {
          const hpx = fitPx(hook, 50, FW - 2 * PAD, 34, 700);
          texts.push(text({ text: hook, start: 0, dur: hookDur, size: U(hpx), y: F.hookY / FH, animIn: null, animOut: "fade", animOutLen: 0.3 }));
          if (what) texts.push(text({ text: what, start: 0, dur: hookDur, size: U(34), weight: 500, strokeW: 0.06, y: (F.hookY + SUB_Y - HOOK_Y) / FH, animIn: null, animOut: "fade", animOutLen: 0.3 }));
        } else if (F.hook === "tiny") {
          const lc = hook.charAt(0).toLowerCase() + hook.slice(1);
          texts.push(text({ text: lc, start: 0, dur: hookDur, size: U(fitPx(lc, 36, FW - 2 * PAD, 28, 500)), weight: 500, strokeW: 0, shadow: true, shOpacity: 0.6, shBlur: 0.3,
            y: F.hookY / FH, animIn: null, animOut: "fade", animOutLen: 0.3 }));
        } else if (F.hook === "pink") {
          texts.push(text({ text: hook, start: 0, dur: hookDur, size: U(fitPx(hook, 56, FW - 2 * PAD, 36, 800)), weight: 800, color: "#ff4f9a", strokeColor: "#ffffff", strokeW: 0.08,
            y: F.hookY / FH, animIn: null, animOut: "fade", animOutLen: 0.3 }));
        } else if (F.hook === "serif") {
          // "PACK WITH ME" in thin serif capitals, and who it is for under it when that was said
          texts.push(text({ text: "PACK WITH ME", start: 0, dur: hookDur, size: U(64), font: SERIF, weight: 500, strokeW: 0, shadow: true, shOpacity: 0.45, shBlur: 0.3,
            y: F.hookY / FH, animIn: "fade", animInLen: 0.4 }));
          if (who) texts.push(text({ text: "For " + who, start: 0, dur: hookDur, size: U(44), font: SERIF, weight: 500, italic: true, strokeW: 0, shadow: true, shOpacity: 0.45, shBlur: 0.3,
            y: (F.hookY + 70) / FH, animIn: "fade", animInLen: 0.4 }));
        }

        // 4) the items: the name (and a tiny count after it in the first look), centred together
        const n = items.length;
        if (F.items !== "none") items.forEach((it, k) => {
          const cnt = F.items === "tag" ? (k + 1) + "/" + n : "", npx = fitPx(it.name, 56, FW - 2 * PAD - (cnt ? 120 : 0), 36, 700), cpx = Math.max(30, Math.round(npx * 0.72));
          const wN = widthOf(it.name, npx, 700), wC = cnt ? widthOf(cnt, cpx, 600) : 0, gap = cnt ? 18 : 0, x0 = (FW - (wN + gap + wC)) / 2;
          const dur = it.e - it.s + 0.3;
          texts.push(text({ text: it.name, start: it.s, dur: dur, size: U(npx), x: (x0 + wN / 2) / FW, y: F.itemY / FH, animIn: "rise", animInLen: 0.25, animOut: "fade", animOutLen: 0.3 }));
          if (cnt) texts.push(text({ text: cnt, start: it.s, dur: dur, size: U(cpx), weight: 600, x: (x0 + wN + gap + wC / 2) / FW, y: (F.itemY + 2) / FH, animIn: "fade", animInLen: 0.25, animOut: "fade", animOutLen: 0.3 }));
        });
        // 5) the end words, as said, held to the end
        if (F.end && end && end.name) {
          const epx = fitPx(end.name, 56, FW - 2 * PAD, 36, 700);
          texts.push(text({ text: end.name, start: end.s, dur: Math.max(0.5, len - end.s), size: U(epx), y: (F.items === "none" ? TAG_Y : F.itemY) / FH, animIn: "rise", animInLen: 0.25 }));
        }

        return {
          clip: {},
          texts: texts,
          overlays: [],
          sfx: [],
          // the first look adds no word captions; a format that copies a captioned video picks a style
          captions: F.cap ? { style: opt.capStyle || F.cap, y: F.capY } : undefined,
          summary: (labels.length ? "Typed items: " : "Items heard: ") + items.map((x) => x.name).join(", ") + (end ? "; ends on \"" + end.name + "\"" : "")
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
