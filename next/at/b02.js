/* ═══════════════════════════════════════════════════════════
   next/at/b02.js: How-to steps (auto template work-steps)
   Made from the wave-2 template B02 in ethlenos-dev (NO UPLOAD/autotemplate, nw_b02.py + nw_work.py, fourteen real
   tutorial videos: cooking, barbers, plumbing, cleaning, a shop showing how to use its product; the biggest 2.0M views).

   One video of you showing how to do one thing. Say what it is first ("here's how to fix a dripping tap"), then each
   step as you do it ("step one, turn the water off", "next, ..."), and end on the result. Calm by design, like the real
   ones: your video fills the frame and the only things added are
     - a white title box a little below the middle for the first seconds, one or two short lines ("How to fix a / dripping tap")
     - a small tag lower-left as each step starts: a tiny "Step 2" over the step itself ("Change the washer"),
       for up to 3 seconds, never two at once
     - nothing at the end: the result is held with no text, as the real ones do
   No word captions, music or sounds are added (most of the big tutorials have none); your own sound stays.

   It follows what you say, so it first runs the shared speech check (next/at/_speech.js, window.EthSpeech): too few
   words for the video's length, or words that look like song lyrics, stop it with a plain message. For a silent or
   music-only video the creator can type 2 to 6 short steps instead (opt.labels): they are spaced evenly over the video
   and the words are not used (the 2.0M dripping-tap video does exactly this by hand).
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
    const PAD = 64, TITLE_Y = 1150, STEP_Y = 1350, LABEL_Y = 1418, NUM_Y = 1300;
    const HOLD = 3.0, GAP = 0.15, MAX_STEPS = 8, MAX_LABELS = 6;
    const MSG_STEPS = "This template follows what you say. Say each step out loud as you do it (\"step one, ...\", \"next, ...\"), then try again.";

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
    // short, one line, first letter up; nothing past `n` letters (cut at a space)
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").replace(/^[\s.,!?:;-]+|[\s.,!?:;-]+$/g, "");
      if (!s) return "";
      s = s.charAt(0).toUpperCase() + s.slice(1);
      if (s.length > n) { s = s.slice(0, n); const sp = s.lastIndexOf(" "); if (sp > n * 0.6) s = s.slice(0, sp); }
      return s.trim();
    }
    // the title: one or two short lines; a second line goes on the sentence, so it starts small (unless it is a name or "I")
    function titleLines(t) {
      const raw = (Array.isArray(t) ? t : t ? [t] : []).slice(0, 2).map((x) => (typeof x === "string" || typeof x === "number" ? String(x).trim() : ""));
      const out = raw.map((x) => tidy(x, 24)).filter(Boolean);
      if (out.length === 2 && !/^([A-Z]{2}|I\b)/.test(raw[1])) out[1] = out[1].charAt(0).toLowerCase() + out[1].slice(1);
      return out;
    }
    // a typed title in at most two lines of about 24 letters
    function twoLines(s) {
      const out = [""];
      String(s).replace(/\s+/g, " ").trim().split(" ").forEach((w) => {
        const l = out[out.length - 1];
        if (l && (l + " " + w).length > 24 && out.length < 2) out.push(w); else out[out.length - 1] = l ? l + " " + w : w;
      });
      return out;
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
    const typedLabels = (o) => (o && Array.isArray(o.labels) ? o.labels.map((x) => tidy(x, 22)).filter(Boolean).slice(0, MAX_LABELS) : []);
    /* G8 2026-12-21, the owner's rule: no word on screen that the creator didn't say or type. The AI's wording of a step
       or the title is kept only when every word in it was said or typed (T.keepSaid: case, endings, number forms and
       small mishearings pass); else a step shows its own words as heard ("Need the dough", never the AI's "Knead") and
       an unsaid title is left out. Said digits also count as their number words ("3" said, "Three" written). */
    const NUMS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
    function bagOf(words, extra) {
      const more = (extra || []).slice();
      (words || []).forEach((w) => { const d = /^(\d{1,2})\W*$/.exec(String((w && w.w) || "")); if (d && NUMS[+d[1]]) more.push(NUMS[+d[1]]); });
      return T.saidBag ? T.saidBag(words, more) : null;
    }
    const isSaid = (t, words, extra, bag) => !t || !T.keepSaid || !!T.keepSaid(t, words, extra, bag);
    const FILLER = /^(um+|uh+|erm|er|ah|hmm+|like)$/i;
    // the words heard from word i on: about as many as the step has, stopping at a sentence end, fillers left out
    function saidRun(words, i, n, upto) {
      const out = [];
      for (let k = i; k < Math.min(words.length, upto == null ? words.length : upto, i + n + 2) && out.length < n; k++) {
        const w = String(words[k].w || ""), c = w.replace(/[^\p{L}\p{N}'&$%+-]+/gu, "");
        if (c && !FILLER.test(c)) out.push(c);
        if (/[.!?]$/.test(w)) break;
      }
      return tidy(out.join(" "), 22).replace(/\s+(and|or|the|a|an|of|for|to|with|your|my|&)$/i, "");
    }

    /* 0.128.0 formats: ten more looks of the same video, each copied from one real how-to video (or made plain).
       build() reads these; FORMATS[0] is the look this template always had. Sizes are pixels on the 1080 x 1920 frame.
       title: look (box = white box, dark text / plain = small white words with a soft shadow / yellow = bold yellow
              capitals, dark edge / bold = bold white, black edge / grey = small white words on a see-through grey
              band / none), y, px (largest size), upper (capitals), keep (on the whole video, else about 3 s)
       steps: tag = a tiny "Step 2" over the step, lower-left / line = one plain line per step, centred / top = the
              step takes the title's place at the top / colon = "Step 1: the step" in one small line / serif = the
              step in a serif word in the middle / num = only the tiny "Step 2", lower-left / none
              (with sy = where, spx = size, slook = the title look the step uses)
       cap / capY: the caption style (null = none). Typed steps (no speech) never get captions, and a look with no
       step texts falls back to one plain line per step there, as the silent 2.0M tap video does. */
    const FORMATS = [
      // today's look: a white title box a little below the middle, then "Step 2" and the step lower-left
      { id: "classic", name: "Title box", ref: "https://www.tiktok.com/@jorges_fades/video/7165139748581870890",
        // RA-6 2026-12-14: the reference's box sits a little below the middle (about 61% down) and is bigger than it was
        title: { look: "box", y: 1150, px: 70 }, steps: "tag", cap: null },
      // a big yellow capitals title at the top for 3 s, nothing else: the steps are only said
      { id: "yellow-title", name: "Big yellow title", ref: "https://www.tiktok.com/@matthewinthekitchen/video/7129544278866464042",
        title: { look: "yellow", y: 250, px: 80, upper: true }, steps: "none", cap: null },
      // small plain white words low in the middle: the title, then one short line per step, in the same place
      { id: "small-lines", name: "Small plain lines", ref: "https://www.tiktok.com/@srvsocial/video/7159744554290236677",
        title: { look: "plain", y: 1250, px: 44 }, steps: "line", sy: 1250, spx: 44, slook: "plain", cap: null },
      // a bold white title at the top, then each step takes its place there, no numbers
      { id: "top-swap", name: "Step on top", ref: "https://www.tiktok.com/@ricecuts/video/7572774262373666079",
        title: { look: "bold", y: 270, px: 74 }, steps: "top", sy: 270, spx: 66, slook: "bold", cap: null },
      // a loud capitals title for 3 s, then two-word captions low
      { id: "title-captions", name: "Title and captions", ref: "https://www.tiktok.com/@howtofade101/video/7499340327166283051",
        title: { look: "bold", y: 300, px: 70, upper: true }, steps: "none", cap: "punch", capY: 0.72 },
      // no title, bold captions in the middle of the frame and nothing else
      { id: "captions-mid", name: "Middle captions", ref: "https://www.tiktok.com/@learn2diy/video/7568927956278496534",
        title: { look: "none" }, steps: "none", cap: "classic", capY: 0.6 },
      // small white words on a grey band at the top: the title, then each step in the same band
      { id: "grey-note", name: "Grey note on top", ref: "https://www.tiktok.com/@jeeves_ny/video/7265724095046683946",
        title: { look: "grey", y: 250, px: 38 }, steps: "top", sy: 250, spx: 38, slook: "grey", cap: null },
      // a small plain two-line title upper-middle, then "Step 1: ..." small in the same area
      { id: "step-colon", name: "Step 1: lines", ref: "https://www.tiktok.com/@sincerelysarahjane/video/6938957714299096326",
        title: { look: "plain", y: 640, px: 48 }, steps: "colon", sy: 600, spx: 42, slook: "plain", cap: null },
      // a small title on top the whole video, each step a serif word in the middle
      { id: "serif-words", name: "Serif step words", ref: "https://www.tiktok.com/@doctorbowl/video/7470636865465617666",
        title: { look: "plain", y: 250, px: 44, keep: true }, steps: "serif", sy: 960, spx: 76, cap: null },
      // a small white title box kept at the top all through, plain word captions under the face
      { id: "title-kept", name: "Title all through", ref: "https://www.tiktok.com/@plumbingdoctors/video/7517402630860164374",
        title: { look: "box", y: 250, px: 40, keep: true }, steps: "none", cap: "classic", capY: 0.7 },
      // made: small quiet captions and only the tiny "Step 2" lower-left
      { id: "captions-only", name: "Quiet captions", ref: "made",
        title: { look: "none" }, steps: "num", cap: "minimal", capY: 0.74 }
    ];
    // how each look draws a text
    function look(name, px) {
      const soft = { shadow: true, shOpacity: 0.55, shBlur: 0.3, shDist: 0.03, shAngle: 90 };
      switch (name) {
        case "box": return { color: "#111111", strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.98, boxRadius: 0.4 };
        case "plain": return Object.assign({ weight: 600, strokeW: 0 }, soft);
        case "yellow": return { color: "#ffd02e", weight: 900, strokeColor: "#3b2600", strokeW: 0.12 };
        case "bold": return { weight: 800, strokeColor: "#000000", strokeW: 0.12 };
        case "grey": return { weight: 500, strokeW: 0, boxOn: true, boxColor: "#3a3a3a", boxOpacity: 0.55, boxRadius: 0.12 };
        case "serif": return Object.assign({ font: "DM Serif Display", weight: 400, strokeW: 0 }, soft);
        default: return {};
      }
    }

    // the app may call build(answer, words, ed) without the options, so the last prompt's options are kept here
    let lastOpt = null;

    T.add({
      id: "work-steps", name: "How-to steps", lane: "work", look: "rank",
      about: "Show how to do one thing, step by step. A white title says what it is, and a small tag names each step as you say it. The result ends it, with no text over it.",
      steps: ["You say what you'll show, then each step as you do it", "Ethlenos listens for each step", "A small tag names each step as you say it. You can change any of it after"],
      needs: [
        { id: "one", say: "One video of you showing how to do one thing (your hands close up, or you in the frame)", check: (m) => m.length === 1 && m[0].type === "video" },
        { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 12 && m[0].duration <= 200, wait: (m) => m.length === 1 && !m[0].duration },
        { id: "say", say: "Talk while you show it: first what it is (\"here's how to fix a dripping tap\"), then each step as you do it (\"step one, turn the water off\", \"next, ...\"), and end on the result. A silent or music-only video: type your steps instead", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
      ],
      // no-speech mode: the run sheet may offer "type your steps" for templates that carry this (see APP-CHANGES.md in ethlenos-dev)
      formats: FORMATS,
      labels: { say: "Your steps, one per line", what: "steps", placeholder: "Turn the water off\nChange the washer", min: 2, max: MAX_LABELS, maxLen: 22 },
      tokens: 4,
      preview: "next/at/b02.mp4",
      poster: "next/at/b02.jpg",
      prompt(words, opt) {
        opt = opt || {}; lastOpt = opt;
        const labels = typedLabels(opt);
        const head = "Ethlenos (formerly vClyps) auto template. You fill in a video template for a creator's video. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"How-to steps\". A creator shows how to do one thing, step by step. A white title box at the top says what it is; a small tag names each step as it starts; the result ends it with no text.\n";
        if (labels.length) {
          return head + "The video has no usable speech; the creator typed the steps instead: " + JSON.stringify(labels) + "\n" +
            "RULES: only from the typed steps, never invent. \"title\" is what the whole thing is, as \"How to ...\" in one or two short lines (max 24 letters each), only if the typed steps make it obvious, else an empty list. No time, price or result that was not typed.\n" +
            "JSON to return:\n{\"title\": [\"max 24\", \"max 24\"]}";
        }
        const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
        return head +
          "RULES: Only what the creator actually says: never invent a step, a time, a price, a result or a claim. " +
          "\"title\" is what they show how to do, in one or two short lines (max 24 letters each), from their opening words (e.g. [\"How to fix a\", \"dripping tap\"]); keep any number or time only if they said it. " +
          "\"steps\" in spoken order, up to " + MAX_STEPS + ": each step they do or tell the viewer to do. \"label\" is the step, short, starting with the action as said (max 22 letters, e.g. Turn the water off). " +
          "Each \"say\" is the transcript word(s) where that step's action is first said (not the words \"step one\" before it), copied exactly as written in the transcript (even misheard), and each comes after the one before. " +
          "\"done.say\" is the transcript word(s) where they show or say it is finished (e.g. there you go, all done), or empty if they never do.\n" +
          "JSON to return:\n{\n \"title\": [\"max 24\", \"max 24\"],\n \"steps\": [{\"n\": 1, \"label\": \"max 22 letters\", \"say\": \"transcript word(s)\"}],\n \"done\": {\"say\": \"transcript word(s), or empty\"}\n}\n" +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || lastOpt || {};
        const len = ed.length;
        A = A || {};
        const labels = typedLabels(opt);
        let steps = [];

        if (labels.length) {
          // no-speech mode: the typed steps, evenly over the middle of the video; the words are not used
          if (labels.length < 2) throw new Error("Type at least 2 steps (one short line each), then try again.");
          steps = spread(labels, len).map((x) => ({ name: x.label, s: x.s, e: Math.min(x.e - GAP, x.s + 2.2) }));
        } else {
          // 1) the shared speech check: no template that follows the words runs on silence or a song
          const chk = speechCheck(words, len);
          // RA-6 2026-12-14: point a silent or music-only video to the typed steps (the run sheet offers them)
          if (!chk.ok) throw new Error("No talking was found in this video. Say each step out loud as you do it, or type your steps instead, then try again.");
          // 2) each step where its action is said, in order
          let from = 0;
          const BAG = bagOf(words);
          (Array.isArray(A.steps) ? A.steps : []).slice(0, MAX_STEPS + 4).forEach((st) => {
            if (!st || steps.length >= MAX_STEPS) return;
            let name = tidy(st.label, 22); if (!name) return;
            const i = findSaid(words, st.say, from); if (i < 0) return;
            // an unsaid word in the AI's label: the step's own words as heard (about as many as the label has)
            if (!isSaid(name, words, null, BAG)) {
              name = saidRun(words, i, Math.max(2, Math.min(6, Math.max(name.split(" ").length, String(st.say || "").split(/\s+/).filter(Boolean).length))));
              if (!name) return;
            }
            steps.push({ name: name, s: words[i].s, i: i });
            from = i + 1;
          });
          if (steps.length < 2) throw new Error(MSG_STEPS);
          // 3) the done words: the last tag leaves before them, so the result is held clean
          const ds = A.done && A.done.say ? String(A.done.say) : "";
          const di = ds ? findSaid(words, ds, from) : -1;
          const stop = di >= 0 ? words[di].s : len;
          steps.forEach((st, k) => {
            const next = k + 1 < steps.length ? steps[k + 1].s : stop;
            st.e = Math.max(st.s + 0.6, Math.min(st.s + HOLD, next - GAP));
          });
        }

        const F = Object.assign({}, FORMATS[0], opt.format || {}), TI = Object.assign({}, FORMATS[0].title, F.title || {});
        // typed steps: no captions (there is no speech), and the steps always show
        const sStyle = labels.length && (F.steps === "none" || F.steps === "num") ? "line" : F.steps;
        const sLook = F.slook || (sStyle === "line" ? "plain" : "bold");
        const texts = [];
        // 4) the title, from frame 1 to about 3 s (or the first step); "keep" keeps it on the whole video
        let title = labels.length && opt.hook ? titleLines(twoLines(opt.hook)) : titleLines(A.title);
        // the AI's title only when all of it was said (or typed); a typed title is the creator's own
        if (!(labels.length && opt.hook) && title.length && !isSaid(title.join(" "), words, labels, bagOf(words, labels))) title = [];
        let tEnd = 0;
        if (title.length && TI.look !== "none") {
          tEnd = TI.keep ? len : Math.max(2, Math.min(3.2, steps[0].s - 0.1));
          const lines = TI.upper ? title.map((l) => l.toUpperCase()) : title;
          const wt = TI.look === "yellow" ? 900 : TI.look === "bold" ? 800 : TI.look === "plain" ? 600 : TI.look === "grey" ? 500 : 700;
          const tpx = Math.min.apply(null, lines.map((l) => fitPx(l, TI.px, FW - 2 * PAD - 120, Math.min(36, TI.px - 6), wt)));
          texts.push(text(Object.assign({ text: lines.join("\n"), start: 0, dur: TI.keep ? len : tEnd + 0.3, size: U(tpx), y: TI.y / FH,
            lineH: 1.18, animIn: null, animOut: TI.keep ? null : "fade", animOutLen: 0.3 }, look(TI.look))));
        }

        // 5) the steps
        steps.forEach((st, k) => {
          let s0 = st.s, dur = st.e - st.s + 0.3;
          const anim = { animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.25 };
          if (sStyle === "tag" || sStyle === "num") {
            // a tiny "Step 2" over the step itself, both left-aligned at the same edge, lower-left
            const cap = "Step " + (k + 1), cpx = 36, wC = widthOf(cap, cpx, 600);
            const rise = { animIn: "rise", animInLen: 0.25, animOut: "fade", animOutLen: 0.3 };
            texts.push(text(Object.assign({ text: cap, start: s0, dur: dur, size: U(cpx), weight: 600, align: "left", x: (PAD + wC / 2) / FW,
              y: (sStyle === "num" ? NUM_Y : STEP_Y) / FH }, rise)));
            if (sStyle === "tag") {
              const lpx = fitPx(st.name, 54, FW - 2 * PAD, 36, 700), wL = widthOf(st.name, lpx, 700);
              texts.push(text(Object.assign({ text: st.name, start: s0, dur: dur, size: U(lpx), align: "left", x: (PAD + wL / 2) / FW, y: LABEL_Y / FH }, rise)));
            }
            return;
          }
          if (sStyle === "none") return;
          // a step never shows over a title in the same place
          if ((sStyle === "top" || sStyle === "line" || sStyle === "colon") && tEnd && s0 < tEnd + 0.3 && Math.abs((F.sy || 0) - TI.y) < 260) {
            const cut = tEnd + 0.35; dur -= cut - s0; s0 = cut;
            if (dur < 0.6) return;
          }
          if (sStyle === "serif") {
            const px = fitPx(st.name, F.spx || 76, FW - 2 * PAD, 40, 400);
            texts.push(text(Object.assign({ text: st.name, start: s0, dur: dur, size: U(px), y: F.sy / FH }, look("serif"), anim)));
            return;
          }
          const t = sStyle === "colon" ? "Step " + (k + 1) + ": " + st.name.charAt(0).toLowerCase() + st.name.slice(1) : st.name;
          const wt = sLook === "bold" ? 800 : sLook === "grey" ? 500 : 600;
          const px = fitPx(t, F.spx || 44, FW - 2 * PAD - 40, 30, wt);
          texts.push(text(Object.assign({ text: t, start: s0, dur: dur, size: U(px), y: (F.sy || 1250) / FH }, look(sLook), anim)));
        });

        return {
          clip: {},
          texts: texts,
          overlays: [],
          sfx: [],
          // the first look has no captions (most big tutorials have none); the caption formats pick a quiet style
          captions: F.cap && !labels.length ? { style: opt.capStyle || F.cap, y: F.capY } : null,
          summary: (labels.length ? "Typed steps: " : "Steps heard: ") + steps.map((x, k) => (k + 1) + ". " + x.name).join(", ")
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
