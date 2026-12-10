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
        out.push({ v: Math.round(v * 100) / 100, i: toks[k].i, j: toks[j].j, unit: unit });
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
    function tidyAmount(s, n) {
      s = String(s || "").replace(/\s+/g, " ").trim();
      if (s && s.length <= 12) return s;
      const num = n.v === Math.round(n.v) ? String(n.v) : n.v.toFixed(2);
      return n.unit === "money" ? "$" + num : n.unit === "time" ? num + " hrs" : n.unit === "pct" ? num + "%" : num;
    }
    function tidyLabel(words, label, i0, i1) {
      let s = String(label || "").replace(/\s+/g, " ").replace(/^[\s:-]+|[\s:-]+$/g, "");
      if (!s || s.length > MAX_LABEL + 6 || !saidIn(words, s, i0, i1)) return "";
      if (s.length > MAX_LABEL) s = s.slice(0, MAX_LABEL).replace(/\s+\S*$/, "");
      return s.charAt(0).toUpperCase() + s.slice(1);
    }

    // the words creators say before reading a comment ("someone commented"): not part of the comment
    const LEAD = /^(?:(?:so|okay|ok|alright|hey|well)[,\s]+)*(?:someone|somebody|a viewer|one of you|you guys|you|a customer|a client|this person|this comment|the comment|someone in the comments|somebody in the comments)\s+(?:asked|asks|said|says|wrote|writes|commented|wants to know|wanted to know)\s*(?:me\s+)?[:,]?\s*/i;
    function commentText(words, i0, i1, ai) {
      const raw = words.slice(i0, Math.max(i0 + 1, i1)).map((w) => w.w).join(" ").trim();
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
      build(A, words, ed) {
        const len = ed.length;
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
          if (card && t0 < card.e && card.e < len - 3) t0 = card.e;
          price = { text: tidyAmount(P.text, pl.n), t: t0 };
        }

        // 3) the costs, in the order said (before or after the price)
        const rows = []; let last = from, dropped = 0;
        (Array.isArray(A.items) ? A.items : []).forEach((it) => {
          if (!it || rows.length >= MAX_ITEMS) { dropped++; return; }
          const l = locate(it.say, last, it.amount);
          if (!l) { dropped++; return; }
          used.add(tag(l.n));
          const label = tidyLabel(words, it.label, Math.max(0, Math.min(l.si, l.n.i) - 14), Math.max(l.si, l.n.j) + 8);
          rows.push({ label: label, amount: tidyAmount(it.amount, l.n), t: words[l.n.i].s });
          last = l.n.i + 1;
        });

        // 4) the total: only one the creator says
        let total = null;
        const TT = A.total || {};
        if (rows.length && TT.text && TT.say) {
          const l = locate(TT.say, last, TT.text);
          if (l) { used.add(tag(l.n)); total = { text: tidyAmount(TT.text, l.n), t: words[l.n.i].s }; last = l.n.i + 1; }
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
        if (card) {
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
        // the price, top-centre (gone before the question takes its place)
        if (price && price.t < len - 0.6) texts.push(box(price.text, 64, price.t, Math.max(0.6, Math.min(PRICE_HOLD, len - price.t, (question ? question.t : len) - price.t - 0.1)), PRICE_Y));
        // the costs, one plain white line each, stacking on the left until the question
        rows.forEach((r, k) => {
          if (r.t >= listEnd - 0.3) return;
          const s = r.label ? r.label + "  " + r.amount : r.amount, w = widthOf(s, ROW_PX, 800);
          texts.push(text({ text: s, start: r.t, dur: listEnd - r.t, size: U(ROW_PX), weight: 800, color: WHITE, strokeColor: "#000000", strokeW: 0.1,
            x: (LIST_X + w / 2) / FW, y: (LIST_Y + k * ROW_H) / FH, animIn: "fade", animInLen: 0.18 }));
        });
        if (total && total.t < listEnd - 0.3) {
          const s = "Total  " + total.text, w = widthOf(s, TOTAL_PX, 800) + 56;
          const t = box(s, TOTAL_PX, total.t, listEnd - total.t, LIST_Y + rows.length * ROW_H + 18);
          t.x = (LIST_X + w / 2) / FW;
          texts.push(t);
        }
        if (question) texts.push(box(question.text, Q_PX, question.t, len - question.t, PRICE_Y));

        return {
          clip: {},
          texts: texts,
          overlays: overlays,
          sfx: [],
          captions: { style: "classic", y: 0.65 },
          summary: (card ? "Reply card: \"" + card.text + "\"; " : "") + (price ? "price " + price.text : "no price heard") + "; " + rows.length + " cost" + (rows.length === 1 ? "" : "s") +
            (dropped ? " (" + dropped + " left out: number not heard or more than 6)" : "") + (total ? "; total " + total.text : "") + (question ? "; question: " + question.text : "")
        };
      }
    });
    return true;
  }
  if (!start()) { const iv = setInterval(() => { if (start()) clearInterval(iv); }, 50); setTimeout(() => clearInterval(iv), 15000); }
})();
