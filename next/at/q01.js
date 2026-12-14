/* ═══════════════════════════════════════════════════════════
   next/at/q01.js: Reply to a comment (auto template reply-comment)
   Made from the wave-2 template Q01 in ethlenos-dev (NO UPLOAD/autotemplate, nw_q01.py and nw_reply.py, fifteen real
   reply videos: dentists, a barber, a makeup artist, a mechanic, a baker, a handyman).

   One take of you answering one viewer. You read the comment out loud first, then answer it. Calm by design: your video
   fills the frame and the only things added are
     - a small white reply card top-left (the reply-sticker look): a tiny grey "Reply to a viewer's comment" line and
       the comment as you read it, from the first frame until you are a few seconds into the answer; once more for 3 s
       if you quote the comment again later
     - plain captions
     - one small white box with your bottom line, when you say it
   The card's words are only words you said (an AI copy that doesn't match what was heard is replaced by the heard
   words), and the handle is always "a viewer", never a made-up username. Everything is an ordinary overlay picture
   (the blank card) and editor texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  function start() {
    const T = window.EthAutoTemplates;
    if (!T) return false;
    const clamp = T.clamp, norm = T.norm, findSaid = T._findSaid;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter";
    const INK = "#161618", GREY = "#8a8a92";
    const CARD_X = 56, CARD_Y = 236, CARD_MAXW = 560, PAD = 26, AV = 30, LABEL = "Reply to a viewer's comment", LINE_H = 1.18;
    const CHIP_Y = 1500, CHIP_HOLD = 3.2, MAX_COMMENT = 90, MAX_LINE = 36;

    // how wide a line is (in frame pixels) at a pixel height, in the template's font
    let ctx = null;
    function widthOf(text, px, weight) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 700) + " " + px + "px " + FONT + ", system-ui, sans-serif";
      return ctx.measureText(String(text)).width;
    }
    function wrap(text, px, maxW) {
      const out = []; let line = "";
      String(text).split(/\s+/).filter(Boolean).forEach((w) => {
        const t = line ? line + " " + w : w;
        if (line && widthOf(t, px, 700) > maxW) { out.push(line); line = w; } else line = t;
      });
      if (line) out.push(line);
      return out;
    }

    // a word for matching: no case or punctuation, number words as digits, no plural s
    const NUM = { zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12" };
    const key = (w) => { let c = norm(w).replace(/\s+/g, ""); c = NUM[c] || c; return c.length > 3 && c.endsWith("s") ? c.slice(0, -1) : c; };
    // every word of a short text is said between word i0 and word i1
    function saidIn(words, text, i0, i1) {
      const have = new Set(words.slice(Math.max(0, i0), i1 + 1).map((w) => key(w.w)));
      const want = String(text || "").split(/\s+/).map(key).filter(Boolean);
      return want.length > 0 && want.every((x) => have.has(x));
    }
    // the words creators say before reading a comment ("someone asked"): not part of the comment
    const LEAD = /^(?:(?:so|okay|ok|alright|hey|well)[,\s]+)*(?:someone|somebody|a viewer|one of you|you guys|you|a customer|a client|this person|this comment|the comment|someone in the comments|somebody in the comments)\s+(?:asked|asks|said|says|wrote|writes|commented|wants to know|wanted to know)\s*(?:me\s+)?[:,]?\s*/i;
    function commentText(words, i0, i1, ai) {
      // the speech model may split "$1,500" as "$1" ",500": joined back here
      const raw = words.slice(i0, Math.max(i0 + 1, i1)).map((w) => w.w).join(" ").replace(/(\d) ([.,]\d)/g, "$1$2").trim();
      let s = ai && saidIn(words, ai, i0, Math.max(i0, i1 - 1)) ? String(ai).trim() : raw;
      s = s.replace(LEAD, "").replace(/\s+/g, " ").trim();
      if (s.length > MAX_COMMENT) s = s.slice(0, MAX_COMMENT).replace(/\s+\S*$/, "").replace(/[,;:]$/, "") + "...";
      return s.charAt(0).toUpperCase() + s.slice(1);
    }

    /* the speech check (shared, wave 2): too few words for the video (music, ASMR, silence: the speech model then makes
       words up) or words that repeat like a song. window.EthSpeech is used when the app has it. */
    function speechOk(words, len) {
      if (window.EthSpeech && window.EthSpeech.check) { const r = window.EthSpeech.check(words, len); return r.ok ? "" : r.reason === "lyrics" ? "lyrics" : "few"; }
      if (words.length < 6 || words.length / Math.max(1, len) < 1.2) return "few";
      const ws = words.map((w) => norm(w.w)).filter(Boolean), grams = {};
      let rep = 0, n = 0;
      for (let i = 0; i + 3 < ws.length; i++) { const g = ws.slice(i, i + 4).join(" "); grams[g] = (grams[g] || 0) + 1; if (grams[g] > 1) rep++; n++; }
      return n && rep / n > 0.3 ? "lyrics" : "";
    }

    // the blank card: white, rounded, a soft shadow, a speech-bubble tail lower-left and a plain grey avatar dot (k: its scale)
    function drawCard(w, h, k) {
      k = k || 1;
      const q = (v) => Math.round(v * k);
      const cv = document.createElement("canvas"); cv.width = w + q(16); cv.height = h + q(34);
      const g = cv.getContext("2d");
      const rr = (x, y, ww, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, ww, hh, r); else g.rect(x, y, ww, hh); g.fill(); };
      g.fillStyle = "rgba(0,0,0,0.16)"; rr(q(4), q(6), w, h, q(22));
      g.fillStyle = "rgba(255,255,255,0.98)"; rr(0, 0, w, h, q(22));
      g.beginPath(); g.moveTo(q(26), h - q(2)); g.lineTo(q(62), h - q(2)); g.lineTo(q(30), h + q(24)); g.closePath(); g.fill();
      g.fillStyle = "#ceced4"; g.beginPath(); g.arc(q(PAD + AV / 2), q(PAD + AV / 2 - 2), q(AV / 2), 0, Math.PI * 2); g.fill();
      return cv;
    }

    /* 0.128.0 formats: more looks of the same reply, each copied from one real reply video (or made plain). build()
       reads these; FORMATS[0] is the look this template always had. Sizes are pixels on the 1080 x 1920 frame.
       card: form (card = the reply sticker / box = the comment in a white text box, centred / quote = the comment in
             plain white words in quotes, no card), x ("left" or "right" for the sticker), y (its top; the box's and the
             quote's centre), scale, hold (answer = until 3 s into the answer / all = the whole video / start = the first 3 s)
       line: how the bottom line shows when said (box = a small white box / big = big plain white capitals at the chest /
             none); cap / capY: the caption style (null = none) */
    const FORMATS = [
      // today's look: the sticker top-left until you're into the answer, plain captions, the bottom line in a white box
      { id: "classic", name: "Reply card", ref: "https://www.tiktok.com/@tiktokcreators/video/7522521478789680439",
        card: { form: "card", x: "left", y: 236, scale: 1, hold: "answer" }, line: "box", cap: "classic", capY: 0.65 },
      // the sticker stays top-left the whole video, nothing else: no captions, no box
      { id: "card-kept", name: "Card only", ref: "https://www.tiktok.com/@drterrysimpson/video/6977158718748167429",
        card: { form: "card", x: "left", y: 236, scale: 1, hold: "all" }, line: "none", cap: null },
      // the sticker by the chest, left, until you're into the answer; small quiet captions under it
      { id: "card-chest", name: "Card by the chest", ref: "https://www.tiktok.com/@adityamadiraju/video/7525971820470635789",
        card: { form: "card", x: "left", y: 860, scale: 0.9, hold: "answer" }, line: "none", cap: "minimal", capY: 0.72 },
      // no sticker: the comment as a white text box at the top, then plain captions
      { id: "question-box", name: "Question box", ref: "https://www.tiktok.com/@chelseadentalclinic/video/7294332085769129248",
        card: { form: "box", y: 300, hold: "answer" }, line: "none", cap: "classic", capY: 0.7 },
      // the sticker top-left all through, bold captions with the spoken word boxed
      { id: "boxed-captions", name: "Card, bold captions", ref: "https://www.tiktok.com/@drerinsheffield/video/7544019791686667550",
        card: { form: "card", x: "left", y: 236, scale: 1, hold: "all" }, line: "none", cap: "red-box", capY: 0.62 },
      // the sticker low on the left all through, small captions under it
      { id: "low-card", name: "Low card", ref: "https://www.tiktok.com/@dentiquesandiego/video/7358936481710329131",
        card: { form: "card", x: "left", y: 1000, scale: 0.9, hold: "all" }, line: "none", cap: "minimal", capY: 0.76 },
      // a small sticker beside the head all through, big two-line captions over the chest
      { id: "side-card", name: "Small side card", ref: "https://www.tiktok.com/@melaniemhasson/video/7379035286753529134",
        card: { form: "card", x: "left", y: 640, scale: 0.75, hold: "all" }, line: "none", cap: "punch", capY: 0.68 },
      // the sticker top-right all through, small captions
      { id: "right-card", name: "Card on the right", ref: "https://www.tiktok.com/@headlesshairdresser/video/7649789853483207966",
        card: { form: "card", x: "right", y: 260, scale: 0.85, hold: "all" }, line: "none", cap: "minimal", capY: 0.64 },
      // the sticker top-left all through and the bottom line in big plain capitals at the chest, no captions
      { id: "big-line", name: "Big bottom line", ref: "https://www.tiktok.com/@headlesshairdresser/video/7055738343404997935",
        card: { form: "card", x: "left", y: 236, scale: 1, hold: "all" }, line: "big", cap: null },
      // a small sticker for the first 3 seconds only, then plain captions
      { id: "short-card", name: "Card first", ref: "https://www.tiktok.com/@drelliephillips/video/7381868520734231838",
        card: { form: "card", x: "left", y: 200, scale: 0.85, hold: "start" }, line: "none", cap: "classic", capY: 0.7 },
      // made: no card, the comment quoted in plain white words at the top for the opening, then quiet captions
      { id: "quoted", name: "Quoted line", ref: "made",
        card: { form: "quote", y: 330, hold: "answer" }, line: "none", cap: "minimal", capY: 0.72 }
    ];
    const soft = { shadow: true, shOpacity: 0.55, shBlur: 0.3, shDist: 0.03, shAngle: 90 };

    function text(o) {
      return Object.assign({ color: INK, font: FONT, weight: 700, strokeW: 0, shadow: false, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.15 }, o);
    }

    T.add({
      id: "reply-comment", name: "Reply to a comment", lane: "reply", look: "talk",
      about: "Answer one viewer's question on camera. Read their comment out loud and it shows as a small reply card at the start; your bottom line shows once when you say it.",
      steps: ["You read a viewer's comment out loud, then answer it in one take", "Ethlenos listens for the comment, where your answer starts and your bottom line", "The reply card and your bottom line appear as you say them. You can change any of it after"],
      needs: [
        { id: "one", say: "One video of you talking to the camera (cutaways of your work are fine if you keep talking)", check: (m) => m.length === 1 && m[0].type === "video" },
        { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
        { id: "say", say: "Read the comment out loud first (\"Someone asked: how often should I get my fade touched up?\"), then answer it. Say your bottom line plainly (\"So the bottom line: every two to three weeks\")", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
      ],
      tokens: 3,
      formats: FORMATS,
      // 0.124.0: the comment may be typed instead of read out (most real replies never read it): it goes in opt.labels[0]
      labels: { say: "The comment, as the viewer wrote it", link: "Not reading the comment out loud? Type it", note: "The card shows what you type here. Your answer still follows what you say.", placeholder: "How often should I get my fade touched up?", min: 1, max: 1, maxLen: 90 },
      preview: "next/at/q01.mp4",
      poster: "next/at/q01.jpg",
      prompt(words, opt) {
        opt = opt || {};
        const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
        const typed = Array.isArray(opt.labels) && opt.labels[0] ? String(opt.labels[0]).slice(0, 90) : "";
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Reply to a comment\". The creator reads a viewer's comment or question out loud, then answers it on camera. The comment shows as a small reply card at the start, the answer runs with captions, and the answer's bottom line shows once in a small box when it is said.\n" +
          "RULES: Only what the creator actually says: never invent or improve the comment, a fact, a price or a promise. \"comment\" is the comment exactly as the creator reads it out, without lead-ins like \"someone asked\" (max 90 letters). Each \"say\" field is transcript word(s) copied as written (even misheard), and each comes after the one before. \"bottomLine.text\" is the creator's own words for the short answer (max 36 letters; numbers may be written as digits); leave it empty if they never sum it up. \"again\" is where the creator quotes the comment a second time later on, or empty.\n" +
          "JSON to return:\n{\n \"comment\": \"the comment as read out\",\n \"readSay\": \"the transcript word(s) where the reading of the comment starts\",\n \"answerSay\": \"the transcript word(s) where the answer starts\",\n \"again\": \"the transcript word(s) where the comment is quoted again, or empty\",\n \"bottomLine\": {\"text\": \"the short answer in their words, or empty\", \"say\": \"the transcript word(s) where it is said\"}\n}\n" +
          (typed ? "The creator TYPED the comment instead of reading it: " + JSON.stringify(typed) + ". Put it in \"comment\" as typed, leave \"readSay\" empty, and set \"answerSay\" to where the answer starts (usually the first words).\n" : "") +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const len = ed.length;
        const op = o || ed.opt || {};
        const typed = Array.isArray(op.labels) && op.labels[0] ? String(op.labels[0]).replace(/\s+/g, " ").trim().slice(0, 90) : "";
        const sp = speechOk(words, len);
        if (sp === "lyrics") throw new Error("This sounds like music more than talking. This template follows what you say: read the comment out loud, then answer it, and try again.");
        if (sp) throw new Error("This template follows what you say. Read the comment out loud, then answer it, and try again.");
        if (!A || typeof A !== "object") throw new Error("Nothing came back for this video. Try again.");
        const ri = typed ? -1 : A.readSay ? findSaid(words, A.readSay, 0) : -1;
        if (ri < 0 && !typed) throw new Error("The comment wasn't heard. Read the comment out loud first (\"Someone asked: ...\"), then answer it, and try again.");
        let ai = A.answerSay ? findSaid(words, A.answerSay, ri + 1) : -1;
        if (ai < 0 && typed) ai = 0;
        if (ai < 0) throw new Error("Your answer couldn't be told apart from the comment. Read the comment, pause, then answer it, and try again.");
        const comment = typed || commentText(words, ri, ai, A.comment);
        if (comment.split(" ").length < 2) throw new Error("The comment was too short to show. Read the whole comment out loud, then answer it, and try again.");

        // 1) when the card shows: from the first frame (or from the reading, if that comes later), until 3 s into the answer
        const tr = ri >= 0 ? words[ri].s : 0, ta = words[ai].s;
        const F = Object.assign({}, FORMATS[0], op.format || {}), CD = Object.assign({}, FORMATS[0].card, F.card || {});
        const c0 = tr < 1.5 ? 0 : Math.max(0, tr - 0.1);
        const c1 = CD.hold === "all" ? len : CD.hold === "start" ? Math.min(len, c0 + 3.2) : Math.min(len, Math.max(c0 + 4, ta + 3), c0 + 12);
        const shows = [[c0, c1]];
        if (A.again && CD.hold !== "all") {
          let gi = findSaid(words, A.again, ai + 1);
          while (gi >= 0 && words[gi].s < c1 + 1) gi = findSaid(words, A.again, gi + 1);
          if (gi >= 0) shows.push([Math.max(0, words[gi].s - 0.1), Math.min(len, words[gi].s + 3)]);
        }

        // 2) the card: the blank picture, then the grey line and the comment over it as texts (or a box, or a quote)
        const texts = [], overlays = [];
        if (CD.form === "box" || CD.form === "quote") {
          const box = CD.form === "box", t = box ? comment : "\u201c" + comment.replace(/\.\.\.$/, "...") + "\u201d";
          let px = box ? 46 : 48, lines;
          for (;;) { lines = wrap(t, px, 860); if (lines.length <= 3 || px <= 34) break; px -= 2; }
          lines = lines.slice(0, 3);
          shows.forEach((sh) => texts.push(text(Object.assign({ text: lines.join("\n"), start: sh[0], dur: Math.max(0.5, sh[1] - sh[0]), size: U(px), lineH: LINE_H, y: CD.y / FH,
            animOut: "fade", animOutLen: 0.25 }, box ? { color: INK, boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.3 } : Object.assign({ color: "#ffffff", weight: 600 }, soft)))));
        } else {
          const k = CD.scale || 1, cpad = PAD * k, cav = AV * k, lpx = 22 * k;
          let px = Math.round(36 * k), lines;
          for (;;) { lines = wrap(comment, px, CARD_MAXW * k - 2 * cpad); if (lines.length <= 4 || px <= Math.round(28 * k)) break; px -= 2; }
          lines = lines.slice(0, 4);
          const tw = Math.max(widthOf(LABEL, lpx, 600) + cav + 10 * k, ...lines.map((l) => widthOf(l, px, 700)));
          const cw = Math.round(Math.min(CARD_MAXW * k, tw + 2 * cpad)), lh = Math.round(px * LINE_H);
          const ch = Math.round(cpad + cav + 6 * k + lh * lines.length + cpad - 6 * k);
          shows.forEach((sh, n) => {
            const dur = Math.max(0.5, sh[1] - sh[0]);
            const cv = drawCard(cw, ch, k);
            const cx = CD.x === "right" ? FW - CARD_X - cv.width : CARD_X, cy = CD.y;
            overlays.push({ canvas: cv, start: sh[0], dur: dur, x: (cx + cv.width / 2) / FW, y: (cy + cv.height / 2) / FH, scale: cv.width / FW, name: n ? "reply card (again)" : "reply card" });
            const lx = cx + cpad + cav + 10 * k, lw = widthOf(LABEL, lpx, 600);
            texts.push(text({ text: LABEL, start: sh[0], dur: dur, size: U(lpx), weight: 600, color: GREY, x: (lx + lw / 2) / FW, y: (cy + cpad + cav / 2 - 2 * k) / FH }));
            const bw = Math.max(...lines.map((l) => widthOf(l, px, 700))), top = cy + cpad + cav + 6 * k;
            texts.push(text({ text: lines.join("\n"), start: sh[0], dur: dur, size: U(px), align: "left", lineH: LINE_H,
              x: (cx + cpad + bw / 2) / FW, y: (top + (lh * lines.length) / 2) / FH }));
          });
        }

        // 3) the bottom line: one white box when its own first word is said (never a line they didn't say)
        let chip = null;
        const bl = A.bottomLine || {};
        let bt = String(bl.text || "").replace(/\s+/g, " ").trim();
        if (F.line !== "none" && bt && bt.length <= MAX_LINE + 4 && bl.say) {
          const bi = findSaid(words, bl.say, ai);
          if (bi >= 0 && saidIn(words, bt, bi - 2, bi + 16)) {
            const k0 = key(bt.split(" ")[0]);
            let fi = bi; for (let j = bi; j < Math.min(words.length, bi + 16); j++) if (key(words[j].w) === k0) { fi = j; break; }
            const t0 = words[fi].s;
            if (t0 < len - 0.6) {
              if (bt.length > MAX_LINE) bt = bt.slice(0, MAX_LINE).replace(/\s+\S*$/, "");
              const cpx = Math.min(50, Math.floor(50 * 900 / Math.max(900, widthOf(bt, 50, 800) + 70)));
              chip = { text: bt, t: t0 };
              if (F.line === "big") {
                // big plain white capitals at the chest, one or two lines
                const up = bt.toUpperCase(); let bpx = 76, bl2;
                for (;;) { bl2 = wrap(up, bpx, 880); if (bl2.length <= 2 || bpx <= 48) break; bpx -= 4; }
                texts.push(text({ text: bl2.slice(0, 2).join("\n"), start: t0, dur: Math.min(CHIP_HOLD, len - t0), size: U(bpx), weight: 800, color: "#ffffff",
                  strokeColor: "#000000", strokeW: 0.08, lineH: 1.12, x: 0.5, y: 1180 / FH, animIn: "fade", animInLen: 0.2 }));
              } else
              texts.push(text({ text: bt, start: t0, dur: Math.min(CHIP_HOLD, len - t0), size: U(Math.max(34, cpx)), weight: 800,
                boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.44, x: 0.5, y: CHIP_Y / FH, animIn: "pop", animInLen: 0.25 }));
            }
          }
        }

        return {
          clip: {},
          texts: texts,
          overlays: overlays,
          sfx: [],
          captions: F.cap ? { style: op.capStyle || F.cap, y: F.capY } : null,
          summary: "Reply card: \"" + comment + "\"" + (shows.length > 1 ? " (shown twice)" : "") + (chip ? "; bottom line: " + chip.text : F.line === "none" ? "" : "; no bottom line heard")
        };
      }
    });
    return true;
  }
  if (!start()) { const iv = setInterval(() => { if (start()) clearInterval(iv); }, 50); setTimeout(() => clearInterval(iv), 15000); }
})();
