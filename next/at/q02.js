/* ═══════════════════════════════════════════════════════════
   next/at/q02.js: Price breakdown (auto template reply-price)
   Made from the wave-2 template Q02 in ethlenos-dev (NO UPLOAD/autotemplate, nw_q02.py with the shared nw_reply.py;
   eleven real price-breakdown videos: cake makers, a cookie baker, a coffee stand, a car shop, a plumber).

   Your video of the making (or the finished thing) with you saying what it cost. You say the price, then each cost
   ("forty dollars of ingredients", "five hours of decorating"), then the total if you have one, then ask if it was fair.
   Calm by design: your video fills the frame and the only things added are
     - a small white reply card top-left, only if you read a comment out loud first ("Someone commented: ...")
     - the price in a small white box at the top, when you first say it
     - one plain white line per cost, stacking on the left as you say each one (at most 6)
     - the total in a white box under them, only when you say a total (it is never added up for you)
     - your closing question in the white box at the top, when you ask it
     - plain captions
   Every number on screen is checked against the numbers heard at that moment (digits, or words like "fifteen
   hundred" and "four and a half hours"), with its unit: a line whose number wasn't said is left out, and a cost's name
   that wasn't said is left off. Everything is editor texts (and the blank reply card), so all of it can be changed after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  function start() {
    const T = window.EthAutoTemplates;
    if (!T) return false;
    const norm = T.norm, findSaid = T._findSaid;

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", INK = "#161618", GREY = "#8a8a92", WHITE = "#ffffff";
    const CARD_X = 56, CARD_Y = 236, CARD_MAXW = 560, PAD = 26, AV = 30, LABEL = "Reply to a viewer's comment", LINE_H = 1.18;
    const PRICE_Y = 176, PRICE_HOLD = 3.6, LIST_X = 64, LIST_Y = 560, ROW_H = 78, ROW_PX = 50, TOTAL_PX = 54, Q_PX = 50;
    const MAX_ITEMS = 6, MAX_LABEL = 16, MAX_COMMENT = 90;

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

    // a word for matching labels: no case or punctuation, number words as digits, no plural s
    const NUMW = { zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12" };
    const key = (w) => { let c = norm(w).replace(/\s+/g, ""); c = NUMW[c] || c; return c.length > 3 && c.endsWith("s") ? c.slice(0, -1) : c; };
    function saidIn(words, text, i0, i1) {
      const have = new Set(words.slice(Math.max(0, i0), i1 + 1).map((w) => key(w.w)));
      const want = String(text || "").split(/\s+/).map(key).filter(Boolean);
      return want.length > 0 && want.every((x) => have.has(x));
    }

    /* ── the numbers heard: [{v, i, j, unit}] (i..j the word indexes; unit "money" | "time" | "pct" | "").
       Digits ("$1,300", "£21.38", which the speech model may split as "$27" ".24") and number words the way people say
       prices: "two hundred and twenty five", "fifteen hundred", "seven fifty", "four and a half". ── */
    const ONES = {}; "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ").forEach((w, i) => { ONES[w] = i; });
    const TENS = {}; "twenty thirty forty fifty sixty seventy eighty ninety".split(" ").forEach((w, i) => { TENS[w] = 10 * (i + 2); });
    const SCALE = { hundred: 100, thousand: 1000, k: 1000, grand: 1000 };
    const MONEY = new Set("dollar dollars buck bucks pound pounds quid euro euros cent cents".split(" "));
    const TIME = new Set("hour hours hr hrs minute minutes min mins day days".split(" "));
    const low = (x) => String(x == null ? "" : x).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9$£€%.,'-]/g, "");
    const bareOf = (t) => t.replace(/^[.,'-]+|[.,'-]+$/g, "");
    const digitsOf = (t) => { const m = String(t).match(/\d[\d,]*(?:\.\d+)?/); return m ? parseFloat(m[0].replace(/,/g, "")) : null; };
    function heard(words) {
      const toks = [];
      words.forEach((x, i) => {
        const t = low(x.w);
        if (toks.length && /^[.,]\d/.test(t) && /\d$/.test(toks[toks.length - 1].t)) { const p = toks[toks.length - 1]; p.t += t; p.j = i; }
        else toks.push({ t: t, i: i, j: i });
      });
      const out = [];
      const b = (k) => (k < toks.length ? bareOf(toks[k].t) : "");
      for (let k = 0; k < toks.length;) {
        const t = toks[k].t, bare = bareOf(t);
        let v = null, j = k;
        if (/\d/.test(bare)) {
          v = digitsOf(bare);
          if (v != null && /^\d+(\.\d+)?$/.test(bare) && SCALE[b(k + 1)]) { v *= SCALE[b(k + 1)]; j = k + 1; }
        } else if (bare in ONES || bare in TENS || (bare === "a" && SCALE[b(k + 1)])) {
          let total = 0, cur = 0, last = null, stop = false;
          for (; j < toks.length && !stop; j++) {
            const x = b(j);
            if (x in ONES && last !== "ones") {
              if (last === "tens" && ONES[x] >= 10) break;
              cur += ONES[x]; last = "ones";
            } else if (x in TENS) {
              if (last === "ones" && cur > 0 && cur < 20 && total === 0) cur = cur * 100 + TENS[x];   // "seven fifty"
              else if (last === null || last === "scale" || last === "and") cur += TENS[x];
              else break;
              last = "tens";
            } else if (x === "a" && last === null) { cur = 1; last = "ones"; }
            else if (SCALE[x] && (last === "ones" || last === "tens")) {
              if (SCALE[x] === 100) cur *= 100; else { total += cur * SCALE[x]; cur = 0; }
              last = "scale";
            } else if (x === "and" && (last === "scale" || last === "ones" || last === "tens")) {
              if (b(j + 1) === "a" && b(j + 2) === "half") { cur += 0.5; j += 3; break; }
              if (last === "scale" && (b(j + 1) in ONES || b(j + 1) in TENS)) last = "and"; else break;
            } else break;
            if (/[,.]$/.test(toks[j].t) && last !== "scale") { j++; stop = true; break; }
          }
          j = Math.max(k, j - 1);
          v = total + cur;
        }
        if (v == null) { k++; continue; }
        const n1 = b(j + 1), n2 = b(j + 2);
        let unit = "";
        if (/[$£€]/.test(t) || MONEY.has(n1)) unit = "money";
        else if (/%/.test(t) || n1 === "percent") unit = "pct";
        else if (TIME.has(n1) || ((n1 === "to" || n1 === "or" || n1 === "half") && TIME.has(n2))) unit = "time";
        out.push({ v: Math.round(v * 100) / 100, i: toks[k].i, j: toks[j].j, unit: unit, tu: unit === "time" ? (TIME.has(n1) ? n1 : n2) : "" });
        k = j + 1;
      }
      return out;
    }
    const unitOf = (s) => { s = String(s).toLowerCase(); return /[$£€]|dollar|buck|pound|quid|euro|cent/.test(s) ? "money" : /%|percent/.test(s) ? "pct" : /\b(h|hr|hrs|hour|hours|min|mins|minute|minutes|day|days)\b|\dh\b/.test(s) ? "time" : ""; };
    function valuesOf(s) {
      const m = String(s).match(/\d[\d,]*(?:\.\d+)?/g);
      if (m) return m.map((x) => parseFloat(x.replace(/,/g, "")));
      return heard(String(s).split(/\s+/).map((w) => ({ w: w }))).map((n) => n.v);
    }
    // the heard number (between word i0 and i1) an amount text stands for: every number in it heard there, same unit
    function matchAmount(nums, amount, i0, i1) {
      const vals = valuesOf(amount); if (!vals.length) return null;
      const unit = unitOf(amount);
      const moneyNear = (n) => nums.some((m) => m.unit === "money" && Math.abs(m.i - n.i) <= 12);
      let first = null;
      for (const v of vals) {
        const hit = nums.find((n) => n.i >= i0 && n.i <= i1 && Math.abs(n.v - v) < 0.006 && (!unit || n.unit === unit || n.unit === "") &&
          !(unit === "money" && n.unit === "" && !moneyNear(n)));
        if (!hit) return null;
        first = first || hit;
      }
      return first;
    }
    // G8 2026-12-21: the AI's way of writing an amount only when its words were said ("5 hrs" for "five hours" is fine);
    // else it is written from the heard number
    function tidyAmount(s, n, words) {
      s = String(s || "").replace(/\s+/g, " ").trim();
      const bare = s.replace(/\b(hrs?|hours?|mins?|minutes?)\b/gi, " ").trim();
      // (the transcriber's split numbers, "$1 ,500", are joined first)
      const heardAll = words ? [words.map((w) => w.w).join(" ").replace(/(\d) ([.,]\d)/g, "$1$2")] : null;
      if (s && s.length <= 12 && (!words || !T.keepSaid || !bare || T.keepSaid(bare, [], heardAll))) return s;
      const num = n.v === Math.round(n.v) ? n.v.toLocaleString("en-US") : n.unit === "money" ? n.v.toFixed(2) : String(+n.v.toFixed(2));
      return n.unit === "money" ? "$" + num : n.unit === "time" ? num + (/^min/.test(n.tu || "") ? " min" : /^day/.test(n.tu || "") ? (n.v === 1 ? " day" : " days") : " hrs") : n.unit === "pct" ? num + "%" : num;
    }
    function tidyLabel(words, label, i0, i1) {
      let s = String(label || "").replace(/\s+/g, " ").replace(/^[\s:-]+|[\s:-]+$/g, "");
      if (!s || s.length > MAX_LABEL + 6 || !saidIn(words, s, i0, i1)) return "";
      if (s.length > MAX_LABEL) s = s.slice(0, MAX_LABEL).replace(/\s+\S*$/, "").replace(/\s+(and|or|the|of|for|to|a|an|&)$/i, "");
      return s.charAt(0).toUpperCase() + s.slice(1);
    }

    // the words creators say before reading a comment ("someone commented"): not part of the comment
    const LEAD = /^(?:(?:so|okay|ok|alright|hey|well)[,\s]+)*(?:someone|somebody|a viewer|one of you|you guys|you|a customer|a client|this person|this comment|the comment|someone in the comments|somebody in the comments)\s+(?:asked|asks|said|says|wrote|writes|commented|wants to know|wanted to know)\s*(?:me\s+)?[:,]?\s*/i;
    function commentText(words, i0, i1, ai) {
      // the speech model may split "$1,500" as "$1" ",500": joined back here
      const raw = words.slice(i0, Math.max(i0 + 1, i1)).map((w) => w.w).join(" ").replace(/(\d) ([.,]\d)/g, "$1$2").trim();
      let s = ai && saidIn(words, ai, i0, Math.max(i0, i1 - 1)) ? String(ai).trim() : raw;
      s = s.replace(LEAD, "").replace(/\s+/g, " ").trim();
      if (s.length > MAX_COMMENT) s = s.slice(0, MAX_COMMENT).replace(/\s+\S*$/, "").replace(/[,;:]$/, "") + "...";
      return s.charAt(0).toUpperCase() + s.slice(1);
    }

    // the speech check (shared, wave 2): window.EthSpeech when the app has it, else the same rule inline
    function speechOk(words, len) {
      if (window.EthSpeech && window.EthSpeech.check) { const r = window.EthSpeech.check(words, len); return r.ok ? "" : r.reason === "lyrics" ? "lyrics" : "few"; }
      if (words.length < 6 || words.length / Math.max(1, len) < 1.2) return "few";
      const ws = words.map((w) => norm(w.w)).filter(Boolean), grams = {};
      let rep = 0, n = 0;
      for (let i = 0; i + 3 < ws.length; i++) { const g = ws.slice(i, i + 4).join(" "); grams[g] = (grams[g] || 0) + 1; if (grams[g] > 1) rep++; n++; }
      return n && rep / n > 0.3 ? "lyrics" : "";
    }

    // the blank reply card (the same as Reply to a comment's)
    function drawCard(w, h) {
      const cv = document.createElement("canvas"); cv.width = w + 16; cv.height = h + 34;
      const g = cv.getContext("2d");
      const rr = (x, y, ww, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, ww, hh, r); else g.rect(x, y, ww, hh); g.fill(); };
      g.fillStyle = "rgba(0,0,0,0.16)"; rr(4, 6, w, h, 22);
      g.fillStyle = "rgba(255,255,255,0.98)"; rr(0, 0, w, h, 22);
      g.beginPath(); g.moveTo(26, h - 2); g.lineTo(62, h - 2); g.lineTo(30, h + 24); g.closePath(); g.fill();
      g.fillStyle = "#ceced4"; g.beginPath(); g.arc(PAD + AV / 2, PAD + AV / 2 - 2, AV / 2, 0, Math.PI * 2); g.fill();
      return cv;
    }

    function text(o) {
      return Object.assign({ color: INK, font: FONT, weight: 700, strokeW: 0, shadow: false, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.15 }, o);
    }
    // TikTok's white text box: black bold text
    function box(t, px, start, dur, y) {
      return text({ text: t, start: start, dur: dur, size: U(px), weight: 800, boxOn: true, boxColor: WHITE, boxOpacity: 1, boxRadius: 0.44, x: 0.5, y: y / FH, animIn: "pop", animInLen: 0.25 });
    }

    /* 0.128.0 formats: more looks of the same breakdown, each copied from one real price video. build() reads these;
       FORMATS[0] is the look this template always had. The same numbers show in every look (only heard ones); a look
       may show fewer of them, as its reference does.
       card:  short = the reply card for the first seconds (only if a comment is read) / long = for about 30 s / none
       price: box = a white box top-centre for 3.6 s / black = a black box top-left until the question / line = one small
              plain line in the middle, kept to the end / label = a small dark label top-left, kept / serif = a small
              serif line in the middle for 3.6 s / none
       rows:  list = plain white lines stacking on the left / centre = one line at a time in the middle, the amount first /
              notes = a small yellow box with what it is, the amount big under it, one at a time / tags = a tiny two-line
              label beside the head, one at a time / serif = small serif lines stacking lower-left / none
       total: shown in the rows' own style (list = the white box), only one the creator said
       question: box = the white box at the top / black = a black box lower-left / none
       end:   a plain centred "Price / Total" summary when the total (or the question) is said, nothing before
       cap / capY: the caption style (null = none) */
    const SERIF = "DM Serif Display";
    const FORMATS = [
      // today's look: the price in a white box, the costs stacking on the left, the total boxed, the question at the top
      { id: "classic", name: "Cost list", ref: "https://www.tiktok.com/@favoredflavorsfl/video/7519580375299919117",
        card: "short", price: "box", rows: "list", question: "box", cap: "classic", capY: 0.65 },
      // one cost at a time in plain white words in the middle, amount first, then "= total"; no captions
      { id: "centre-lines", name: "One line at a time", ref: "https://www.tiktok.com/@pamcakescb/video/7337065198617972014",
        card: "short", price: "none", rows: "centre", question: "none", cap: null },
      // only the price and the closing question, each in a white box; nothing else
      { id: "price-question", name: "Price and question", ref: "https://www.tiktok.com/@thesweetimpact/video/7486282237554593066",
        card: "short", price: "box", rows: "none", question: "box", cap: null },
      // each cost: what it is in a small yellow box top-left, the amount big under it
      { id: "yellow-notes", name: "Yellow notes", ref: "https://www.tiktok.com/@barellibakes/video/7427878595504262433",
        card: "short", price: "box", rows: "notes", question: "none", cap: null },
      // the reply card kept for the first 30 seconds, nothing else
      { id: "card-only", name: "Reply card only", ref: "https://www.tiktok.com/@chris_mf_craig/video/7317043590276992299",
        card: "long", price: "none", rows: "none", question: "none", cap: null },
      // bold word captions only
      { id: "bold-captions", name: "Bold captions", ref: "https://www.tiktok.com/@usplumbing.org/video/7550895437134302494",
        card: "short", price: "none", rows: "none", question: "none", cap: "punch", capY: 0.72 },
      // quiet captions and the price in one small label top-left
      { id: "price-label", name: "Small price label", ref: "https://www.tiktok.com/@cowgirlbarista/video/7498010781880077614",
        card: "short", price: "label", rows: "none", question: "none", cap: "minimal", capY: 0.74 },
      // the price as one small plain line in the middle, kept to the end, nothing else
      { id: "one-line", name: "One small line", ref: "https://www.tiktok.com/@microbakerygirl/video/7586888067240267039",
        card: "none", price: "line", rows: "none", question: "none", cap: null },
      // nothing while you work, then "Price / Total" in plain centred lines at the end
      { id: "end-summary", name: "Summary at the end", ref: "https://www.tiktok.com/@muddlethroughmummy/video/7379709958369119520",
        card: "short", price: "none", rows: "none", question: "none", end: true, cap: null },
      // the price in a black box top-left, the question in a black box lower-left
      { id: "black-boxes", name: "Black boxes", ref: "https://www.tiktok.com/@cakesbymelle/video/7370782411933830446",
        card: "short", price: "black", rows: "none", question: "black", cap: null },
      // the reply card first, then each cost as a tiny two-line label beside the head
      { id: "side-tags", name: "Small side tags", ref: "https://www.tiktok.com/@nailsbyhotgirlhan/video/7437279495624609067",
        card: "short", price: "none", rows: "tags", question: "none", cap: null },
      // the price in a small serif line, then a small serif list lower-left ending on the total
      { id: "serif-list", name: "Small serif list", ref: "https://www.tiktok.com/@dreasnails/video/7486692780362911022",
        card: "short", price: "serif", rows: "serif", question: "none", cap: null }
    ];
    const soft = { shadow: true, shOpacity: 0.55, shBlur: 0.3, shDist: 0.03, shAngle: 90 };
    // a plain white line with a soft shadow, its left edge at `left` (or centred when left is null)
    function plain(t, px, start, dur, y, left, extra) {
      const w = left == null ? 0 : widthOf(t, px, (extra && extra.weight) || 700);
      return text(Object.assign({ text: t, start: start, dur: dur, size: U(px), color: WHITE, x: left == null ? 0.5 : (left + w / 2) / FW, y: y / FH,
        align: left == null ? "center" : "left", animIn: "fade", animInLen: 0.2 }, soft, extra || {}));
    }
    // a black box with white words, its left edge at `left`
    function blackBox(t, px, start, dur, y, left) {
      const w = widthOf(t, px, 700) + px * 0.9;
      return text({ text: t, start: start, dur: dur, size: U(px), weight: 700, color: WHITE, boxOn: true, boxColor: "#000000", boxOpacity: 0.92, boxRadius: 0.2,
        x: (left + w / 2) / FW, y: y / FH, animIn: "fade", animInLen: 0.2 });
    }

    T.add({
      id: "reply-price", name: "Price breakdown", lane: "reply", look: "talk",
      about: "Show why something costs what it does. Say the price and each cost over your video; each cost appears as you say it, and your question to viewers shows at the end.",
      steps: ["You film the making or the finished thing and say the price, then each cost", "Ethlenos listens for the price, each cost, a total if you say one, and your closing question", "Each line appears as you say it. You can change any of it after"],
      needs: [
        { id: "one", say: "One video of the making or the finished thing, with you talking over it (on camera or as a voice-over)", check: (m) => m.length === 1 && m[0].type === "video" },
        { id: "len", say: "15 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 15 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
        { id: "say", say: "Say the price first (\"I charged $225 for this cake\"), then each cost as amount and what it's for (\"forty dollars of ingredients\", \"five hours of decorating\"), your total if you have one, then ask \"Was that a fair price?\". Only say numbers you're happy to share", tip: true },
        { id: "up", say: "Filmed upright works best", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
      ],
      tokens: 3,
      formats: FORMATS,
      preview: "next/at/q02.mp4",
      poster: "next/at/q02.jpg",
      prompt(words, opt) {
        opt = opt || {};
        const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
        return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
          "TEMPLATE: \"Price breakdown\". Over footage of their work, the creator says what something cost: the price, then each cost one after another (ingredients, materials, hours of work, delivery), maybe a total, then asks viewers if it was fair. The price shows at the top, each cost appears as a short line as it is said, the total under them only if they say one, and the closing question at the end. Some first read out a comment from a viewer.\n" +
          "RULES: Only what the creator actually says: never invent, round, convert or add up a number, and never make a total they did not say. Each \"amount\" and \"text\" is a number exactly as said, written short with its unit (\"$40\", \"£21.38\", \"5 hrs\", \"75%\"). Each \"label\" is what the cost is for, in the creator's own words (max 16 letters). Each \"say\" field is transcript word(s) copied as written (even misheard) at or just before that number, and the costs are in the order they are said. Leave \"total\" empty unless they say a total; leave \"comment\" and \"readSay\" empty unless they read out a viewer's comment first. \"question\" is their closing question to viewers in their words (max 30 letters), or empty. At most 6 items.\n" +
          "JSON to return:\n{\n \"comment\": \"the viewer's comment as read out, or empty\",\n \"readSay\": \"the transcript word(s) where they start reading it, or empty\",\n \"price\": {\"text\": \"the price as said, e.g. $225\", \"say\": \"transcript word(s)\"},\n \"items\": [{\"label\": \"e.g. Ingredients\", \"amount\": \"e.g. $40 or 5 hrs\", \"say\": \"transcript word(s)\"}],\n \"total\": {\"text\": \"the total as said, or empty\", \"say\": \"transcript word(s), or empty\"},\n \"question\": {\"text\": \"the closing question, or empty\", \"say\": \"transcript word(s)\"}\n}\n" +
          (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
          "TRANSCRIPT (index|start seconds|word):\n" + said;
      },
      build(A, words, ed, o) {
        const len = ed.length;
        const op = o || ed.opt || {};
        const F = Object.assign({}, FORMATS[0], op.format || {});
        const sp = speechOk(words, len);
        if (sp === "lyrics") throw new Error("This sounds like music more than talking. This template follows what you say: say the price and each cost out loud, then try again.");
        if (sp) throw new Error("This template follows what you say. Say the price and each cost out loud, then try again.");
        if (!A || typeof A !== "object") throw new Error("Nothing came back for this video. Try again.");
        const nums = heard(words);
        if (!nums.some((n) => n.unit)) throw new Error("No prices or costs were heard. Say the price and each cost out loud (\"forty dollars of ingredients\"), then try again.");
        const used = new Set(), tag = (n) => n.i + ":" + n.j;
        // where an amount is: its 'say' at or after word `after`, and its number heard near it (6 words before to 12 after)
        function locate(say, after, amount) {
          if (!say || !amount) return null;
          const si = findSaid(words, say, Math.max(0, after));
          if (si < 0) return null;
          const n = matchAmount(nums.filter((x) => !used.has(tag(x))), amount, Math.max(0, si - 6), si + 12);
          return n && n.i >= Math.max(0, after) ? { n: n, si: si } : null;
        }

        // 1) the reply card, only when a comment is read out first (in the first 15 s)
        let card = null, from = 0;
        if (A.readSay) {
          const ri = findSaid(words, A.readSay, 0);
          if (ri >= 0 && words[ri].s < 15) {
            const end = (k) => /[.!?]$/.test(String(words[k].w));
            let k = ri; while (k < Math.min(words.length - 1, ri + 20) && !end(k)) k++;
            let k2 = k + 1;
            if (k2 < words.length && words[k2].s - words[k].e < 0.8 && k2 - ri < 14) { while (k2 < Math.min(words.length - 1, ri + 20) && !end(k2)) k2++; k2++; }
            k2 = Math.min(words.length - 1, k2);
            const ct = commentText(words, ri, k2, A.comment);
            if (ct.split(" ").length >= 2) {
              const tr = words[ri].s, c0 = tr < 1.5 ? 0 : Math.max(0, tr - 0.1);
              card = { text: ct, s: c0, e: Math.min(len, Math.max(c0 + 4, words[k2].s + 1.5), c0 + 10) };
              if (F.card === "long") card.e = Math.min(len, c0 + 30);
              from = k2;
            }
          }
        }

        // 2) the price, the first time it is said after the comment (or in the comment itself)
        let price = null;
        const P = A.price || {};
        const pl = locate(P.say, from, P.text) || (card ? locate(P.say, 0, P.text) : null);
        if (pl) {
          used.add(tag(pl.n));
          let t0 = words[pl.n.i].s;
          if (card && F.card !== "long" && t0 < card.e && card.e < len - 3) t0 = card.e;
          price = { text: tidyAmount(P.text, pl.n, words), t: t0 };
        }

        // 3) the costs, in the order said (before or after the price)
        const rows = []; let last = from, dropped = 0;
        (Array.isArray(A.items) ? A.items : []).forEach((it) => {
          if (!it || rows.length >= MAX_ITEMS) { dropped++; return; }
          const l = locate(it.say, last, it.amount);
          if (!l) { dropped++; return; }
          used.add(tag(l.n));
          const label = tidyLabel(words, it.label, Math.max(0, Math.min(l.si, l.n.i) - 14), Math.max(l.si, l.n.j) + 8);
          rows.push({ label: label, amount: tidyAmount(it.amount, l.n, words), t: words[l.n.i].s });
          last = l.n.i + 1;
        });

        /* 4) the total: only one the creator says. 0.137.1: labelled "Costs", not "Total": next to the price, "Total $68"
           read like a second price (the re-audit's finding) */
        let total = null;
        const TT = A.total || {};
        if (rows.length && TT.text && TT.say) {
          const l = locate(TT.say, last, TT.text);
          if (l) { used.add(tag(l.n)); total = { text: tidyAmount(TT.text, l.n, words), t: words[l.n.i].s }; last = l.n.i + 1; }
        }
        if (!price && rows.length < 2) throw new Error("The price and the costs couldn't be picked out. Say the price first, then each cost as \"forty dollars of ingredients\", and try again.");

        // 5) the closing question, in their words, when it is said
        let question = null;
        const Q = A.question && typeof A.question === "object" ? A.question : { text: A.question || "", say: "" };
        const qt = String(Q.text || "").replace(/\s+/g, " ").trim();
        if (qt && qt.length <= 40) {
          const qw = qt.split(" ");
          const qi = findSaid(words, Q.say || qw.slice(0, 2).join(" "), Math.max(0, last - 1));
          if (qi >= 0 && saidIn(words, qt, qi - 1, qi + qw.length + 3)) {
            const k0 = key(qw[0]); let fi = qi;
            for (let j = qi; j < Math.min(words.length, qi + 8); j++) if (key(words[j].w) === k0) { fi = j; break; }
            if (words[fi].s < len - 0.8) question = { text: /\?$/.test(qt) ? qt : qt.replace(/[.!]+$/, "") + "?", t: words[fi].s };
          }
        }
        const listEnd = question ? question.t : len;

        const texts = [], overlays = [];
        // the card: the blank picture, then the grey line and the comment over it as texts
        if (card && F.card !== "none") {
          let px = 36, lines;
          for (;;) { lines = wrap(card.text, px, CARD_MAXW - 2 * PAD); if (lines.length <= 4 || px <= 28) break; px -= 2; }
          lines = lines.slice(0, 4);
          const tw = Math.max(widthOf(LABEL, 22, 600) + AV + 10, ...lines.map((l) => widthOf(l, px, 700)));
          const cw = Math.round(Math.min(CARD_MAXW, tw + 2 * PAD)), lh = Math.round(px * LINE_H);
          const ch = PAD + AV + 6 + lh * lines.length + PAD - 6, dur = Math.max(0.5, card.e - card.s);
          const cv = drawCard(cw, ch);
          overlays.push({ canvas: cv, start: card.s, dur: dur, x: (CARD_X + cv.width / 2) / FW, y: (CARD_Y + cv.height / 2) / FH, scale: cv.width / FW, name: "reply card" });
          const lx = CARD_X + PAD + AV + 10, lw = widthOf(LABEL, 22, 600);
          texts.push(text({ text: LABEL, start: card.s, dur: dur, size: U(22), weight: 600, color: GREY, x: (lx + lw / 2) / FW, y: (CARD_Y + PAD + AV / 2 - 2) / FH }));
          const bw = Math.max(...lines.map((l) => widthOf(l, px, 700))), top = CARD_Y + PAD + AV + 6;
          texts.push(text({ text: lines.join("\n"), start: card.s, dur: dur, size: U(px), align: "left", lineH: LINE_H, x: (CARD_X + PAD + bw / 2) / FW, y: (top + (lh * lines.length) / 2) / FH }));
        }
        const rowsOn = rows.filter((r) => r.t < listEnd - 0.3);
        const totalOn = total && total.t < listEnd - 0.3 ? total : null;
        // "Costs" for a total of the costs; "Total" when the creator's total is the price itself
        const TW = totalOn && price && norm(price.text) === norm(totalOn.text) ? "Total" : "Costs";
        const nextT = (k) => k + 1 < rowsOn.length ? rowsOn[k + 1].t : totalOn ? totalOn.t : listEnd;
        if (F.rows === "list" || F.price === "box" || F.question === "box") {
          // today's look (and its parts other looks share)
          if (F.price === "box" && price && price.t < len - 0.6) texts.push(box(price.text, 64, price.t, Math.max(0.6, Math.min(PRICE_HOLD, len - price.t, (question ? question.t : len) - price.t - 0.1)), PRICE_Y));
          if (F.rows === "list") {
            rowsOn.forEach((r, k) => {
              const s = r.label ? r.label + "  " + r.amount : r.amount, w = widthOf(s, ROW_PX, 800);
              texts.push(text({ text: s, start: r.t, dur: listEnd - r.t, size: U(ROW_PX), weight: 800, color: WHITE, strokeColor: "#000000", strokeW: 0.1,
                x: (LIST_X + w / 2) / FW, y: (LIST_Y + k * ROW_H) / FH, animIn: "fade", animInLen: 0.18 }));
            });
            if (totalOn) {
              const s = TW + "  " + totalOn.text, w = widthOf(s, TOTAL_PX, 800) + 56;
              const t = box(s, TOTAL_PX, totalOn.t, listEnd - totalOn.t, LIST_Y + rows.length * ROW_H + 18);
              t.x = (LIST_X + w / 2) / FW;
              texts.push(t);
            }
          }
          if (F.question === "box" && question) texts.push(box(question.text, Q_PX, question.t, len - question.t, PRICE_Y));
        }
        if (price && price.t < len - 0.6) {
          const hold = Math.max(0.6, Math.min(PRICE_HOLD, len - price.t));
          if (F.price === "black") texts.push(blackBox(price.text, 48, price.t, Math.max(0.6, (question ? question.t : len) - price.t), 330, 64));
          if (F.price === "line") texts.push(plain(price.text, 46, price.t, len - price.t, 960, null, { weight: 600 }));
          if (F.price === "label") texts.push(blackBox(price.text, 36, price.t, len - price.t, 300, 64));
          if (F.price === "serif") texts.push(plain(price.text, 56, price.t, hold, 960, null, { font: SERIF, weight: 400 }));
        }
        if (F.rows === "centre") {
          // one at a time in the middle, the amount first ("$30 Ingredients"), then "= $177"
          rowsOn.forEach((r, k) => texts.push(plain(r.label ? r.amount + " " + r.label : r.amount, 58, r.t, Math.max(0.6, nextT(k) - r.t - 0.1), 1000, null, { weight: 700 })));
          if (totalOn) texts.push(plain("= " + totalOn.text, 64, totalOn.t, Math.max(0.6, Math.min(4, listEnd - totalOn.t)), 1000, null, { weight: 700 }));
        }
        if (F.rows === "notes") {
          // what it is in a small yellow box top-left, the amount big under it, one at a time
          const note = (lab, amt, t0, dur) => {
            if (lab) { const w = widthOf(lab, 38, 700) + 34; texts.push(text({ text: lab, start: t0, dur: dur, size: U(38), weight: 700, color: INK, boxOn: true, boxColor: "#ffd84a", boxOpacity: 1, boxRadius: 0.2, x: (64 + w / 2) / FW, y: 560 / FH, animIn: "fade", animInLen: 0.2 })); }
            texts.push(plain(amt, 78, t0, dur, lab ? 660 : 600, 64, { weight: 800, strokeColor: "#000000", strokeW: 0.06 }));
          };
          rowsOn.forEach((r, k) => note(r.label, r.amount, r.t, Math.max(0.6, nextT(k) - r.t - 0.1)));
          if (totalOn) note(TW, totalOn.text, totalOn.t, Math.max(0.6, Math.min(4, listEnd - totalOn.t)));
        }
        if (F.rows === "tags") {
          // a tiny two-line label beside the head: what it is over the amount, one at a time
          const tag = (lab, amt, t0, dur) => texts.push(plain(lab ? lab + "\n" + amt : amt, 46, t0, dur, 640, null, { x: 0.22, weight: 600, lineH: 1.1, strokeColor: "#000000", strokeW: 0.05 }));
          rowsOn.forEach((r, k) => tag(r.label, r.amount, r.t, Math.max(0.6, Math.min(4, nextT(k) - r.t - 0.1))));
          if (totalOn) tag(TW, totalOn.text, totalOn.t, Math.max(0.6, Math.min(4, listEnd - totalOn.t)));
        }
        if (F.rows === "serif") {
          // small serif lines stacking lower-left, the total as the last line
          const all = rowsOn.map((r) => ({ t: r.t, s: r.label ? r.label + " " + r.amount : r.amount })).concat(totalOn ? [{ t: totalOn.t, s: TW + ": " + totalOn.text }] : []);
          const top = 1360 - (all.length - 1) * 50;
          all.forEach((r, k) => texts.push(plain(r.s, 40, r.t, Math.max(0.6, len - r.t), top + k * 50, 64, { font: SERIF, weight: 400 })));
        }
        if (F.question === "black" && question) texts.push(blackBox(question.text, 40, question.t, len - question.t, 1250, 64));
        if (F.end && (price || total)) {
          // the summary, when the total (or the question) is said, else for the last 4 s
          const t0 = Math.max(0, Math.min(len - 1, total ? total.t : question ? question.t : len - 4));
          const lines = (price ? ["Price: " + price.text] : []).concat(total && !(price && price.text === total.text) ? ["Costs: " + total.text] : []);
          texts.push(plain(lines.join("\n"), 54, t0, len - t0, 560, null, { weight: 700, lineH: 1.2 }));
        }

        return {
          clip: {},
          texts: texts,
          overlays: overlays,
          sfx: [],
          captions: F.cap ? { style: op.capStyle || F.cap, y: F.capY } : null,
          summary: (card ? "Reply card: \"" + card.text + "\"; " : "") + (price ? "price " + price.text : "no price heard") + "; " + rows.length + " cost" + (rows.length === 1 ? "" : "s") +
            (dropped ? " (" + dropped + " left out: number not heard or more than 6)" : "") + (total ? "; total " + total.text : "") + (question ? "; question: " + question.text : "")
        };
      }
    });
    return true;
  }
  if (!start()) { const iv = setInterval(() => { if (start()) clearInterval(iv); }, 50); setTimeout(() => clearInterval(iv), 15000); }
})();
