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

    // the app calls build(answer, words, ed) without the options, so the last prompt's options are kept here
    let lastOpt = null;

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
          if (!chk.ok) throw new Error(chk.message);
          // 2) each item where it is said, in order
          let from = 0;
          (Array.isArray(A.items) ? A.items : []).slice(0, MAX_ITEMS + 4).forEach((it) => {
            if (!it || items.length >= MAX_ITEMS) return;
            const name = tidy(it.name, 18); if (!name) return;
            const i = findSaid(words, it.say, from); if (i < 0) return;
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
        const who = labels.length ? "" : tidy(A.for, 16).split(" ")[0];
        const hook = labels.length && opt.hook ? tidy(opt.hook, 30) : who ? "Packing an order for " + who : "Pack an order with me";
        const what = tidy(A.what, 22).toLowerCase();
        const hookEnd = Math.max(2, Math.min(3.2, items[0].s - 0.1));
        const hpx = fitPx(hook, 50, FW - 2 * PAD, 34, 700);
        texts.push(text({ text: hook, start: 0, dur: hookEnd + 0.3, size: U(hpx), y: HOOK_Y / FH, animIn: null, animOut: "fade", animOutLen: 0.3 }));
        if (what) texts.push(text({ text: what, start: 0, dur: hookEnd + 0.3, size: U(34), weight: 500, strokeW: 0.06, y: SUB_Y / FH, animIn: null, animOut: "fade", animOutLen: 0.3 }));

        // 4) the item tags: the name and a tiny count after it, centred together in the upper third
        const n = items.length;
        items.forEach((it, k) => {
          const cnt = (k + 1) + "/" + n, npx = fitPx(it.name, 56, FW - 2 * PAD - 120, 36, 700), cpx = Math.max(30, Math.round(npx * 0.72));
          const wN = widthOf(it.name, npx, 700), wC = widthOf(cnt, cpx, 600), gap = 18, x0 = (FW - (wN + gap + wC)) / 2;
          const dur = it.e - it.s + 0.3;
          texts.push(text({ text: it.name, start: it.s, dur: dur, size: U(npx), x: (x0 + wN / 2) / FW, y: TAG_Y / FH, animIn: "rise", animInLen: 0.25, animOut: "fade", animOutLen: 0.3 }));
          texts.push(text({ text: cnt, start: it.s, dur: dur, size: U(cpx), weight: 600, x: (x0 + wN + gap + wC / 2) / FW, y: (TAG_Y + 2) / FH, animIn: "fade", animInLen: 0.25, animOut: "fade", animOutLen: 0.3 }));
        });
        // 5) the end words, as said, held to the end
        if (end && end.name) {
          const epx = fitPx(end.name, 56, FW - 2 * PAD, 36, 700);
          texts.push(text({ text: end.name, start: end.s, dur: Math.max(0.5, len - end.s), size: U(epx), y: TAG_Y / FH, animIn: "rise", animInLen: 0.25 }));
        }

        return {
          clip: {},
          texts: texts,
          overlays: [],
          sfx: [],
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
