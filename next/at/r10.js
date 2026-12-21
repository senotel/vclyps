/* next/at/r10.js: the Auto template "Fixing their ranking" (ranking format R10, built from real "fixing their list" videos).
   Calm and plain. Someone else's list of 3 to 6 rows sits at the top of the frame from the first second, the creator
   below it, small captions at the bottom. When the creator names a row it lights up; when they say where it goes
   ("to number four") it slides to its new place, the rows it passes shift, and it turns green (up) or red (down) with
   a small arrow and the number of places it moved. At "my fixed list" the label turns gold FIXED, each row turns gold
   as it is read out, and a check lands on the last word. The rows are plain texts over one picture of empty row
   plates, so every one can be moved, recoloured or deleted by hand afterwards. No stamps, cards or pop-ups. */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm, clamp = T.clamp;

  // the frame is 1080 x 1920 in the design; a text's size is (px / 1920) * 420 in the editor's units
  const FW = 1080, FH = 1920;
  const U = (px) => (px * 420) / FH;
  const ROW_X = 50, ROW_W = 980, LIST_Y = 190, PLATE_H = 840, SLIDE = 0.5;
  const GOLD = "#ffc928", GREEN = "#3ee082", RED = "#ff525c", NAMED = "#b8c4ff", PLAIN = "#ffffff", GREY = "#969cbe";
  const NUMW = ["zero", "one", "two", "three", "four", "five", "six"];
  const HOMO = { 1: ["won"], 2: ["too", "to"], 3: ["tree", "free"], 4: ["for", "fore"], 5: [], 6: ["sicks"] };   // how a place is often misheard

  // how wide a line is (in frame pixels) at a text size, measured in the headline font
  let ctx = null;
  function widthOf(text, size) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = "400 " + (size / 420) * FH + 'px "Anton", Impact, "Arial Narrow", sans-serif';
    return ctx.measureText(String(text)).width;
  }
  function fit(text, size, maxW, minSize) {
    while (size > minSize && widthOf(text, size) > maxW) size -= 0.5;
    return size;
  }

  /* 2026-12-21 re-audit: no word on screen the creator didn't say. A text is cut at a word (never mid-word, no dangling
     "and"); an AI-worded name or topic is kept only when T.keepSaid finds every word said, else the said words are shown. */
  const GLUE_END = /\s+(and|or|the|a|an|of|to|with|for|in|on|at|my|&)$/i;
  function cutW(s, n) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    if (s.length <= n) return s;
    const c = s.slice(0, n + 1).lastIndexOf(" ");
    if (c <= 0) return s.split(" ")[0];                               // one long word is kept whole (the size shrinks to fit)
    let t = s.slice(0, c).replace(/[\s,;:&-]+$/, "");
    while (GLUE_END.test(t)) t = t.replace(GLUE_END, "");
    return t;
  }
  // the transcript words from word i that spell `phrase` (as findSaid matched them), punctuation cleaned
  function saidSpan(words, i, phrase) {
    if (i < 0 || !words[i]) return "";
    const want = norm(phrase).replace(/ /g, "").length || 1, out = [];
    let got = 0;
    for (let k = i; k < Math.min(words.length, i + 8) && got < want; k++) { out.push(words[k].w); got += norm(words[k].w).replace(/ /g, "").length; }
    return out.join(" ").replace(/(^|\s)[-']+/g, "$1").replace(/[^\p{L}\p{N} '&-]/gu, "").replace(/\s+/g, " ").trim();
  }

  // a text in this format's one plain look: Anton capitals, no outline, no shadow, no animation of its own
  function text(o) {
    return Object.assign({ color: PLAIN, font: "Anton", weight: 400, upper: true, strokeW: 0, shadow: false,
      x: 0.5, y: 0.5, animIn: null, animOut: null }, o);
  }

  // the empty row plates on the navy page, one picture for the top of the frame (a format may move the page, leave a
  // hole in it for the creator, draw no page, or no plates)
  function drawPlates(n, pitch, F) {
    const cv = document.createElement("canvas"); cv.width = FW; cv.height = F.ph;
    const g = cv.getContext("2d");
    if (F.page) { g.fillStyle = F.page; g.fillRect(0, 0, FW, F.ph); }
    if (F.hole) { const h = F.hole; g.clearRect(h.x, h.y, h.w, h.h); }
    if (F.plate) {
      g.fillStyle = F.plate;
      for (let i = 0; i < n; i++) {
        const y = LIST_Y + i * pitch, h = pitch - 14, r = 26;
        g.beginPath();
        if (g.roundRect) g.roundRect(ROW_X, y, ROW_W, h, r);
        else g.rect(ROW_X, y, ROW_W, h);
        g.fill();
      }
    }
    return cv;
  }

  // a soft dark shade over the top of the frame (to `h` px), for formats that set the list straight on the footage
  function shade(h) {
    const cv = document.createElement("canvas"); cv.width = FW; cv.height = FH;
    const g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(0.75, "rgba(0,0,0,0.4)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, FW, h);
    return cv;
  }

  /* 0.128.0 formats: the same answer drawn in the look of one real "fixing their list" or tier-list video each
     (FORMATS.md in ethlenos-dev examples/rank2/R10-fix-their-ranking says which). formats[0] is the look this
     template always had. oy: where the list's page starts (frame px); ph: its height; clip: where the creator sits. */
  const FORMATS = [
    { id: "list-top", name: "List on top", ref: "made", oy: 0, ph: PLATE_H, page: "#0c0f1e", plate: "#1e223c", clip: { ty: 0.3 },
      cap: "", capY: 0.93, colors: true, arrows: true, check: true, nums: true, topic: true, pills: ["THEIR LIST", "FIXED"] },
    { id: "corner-cam", name: "White list, corner cam", ref: "https://www.tiktok.com/@maxs_watches/video/7687268793411751199",
      oy: 0, ph: FH, page: "#000000", plate: "#f2f2f2", hole: { x: 22, y: 768, w: 432, h: 768 }, clip: { zoom: 0.4, tx: -0.28, ty: 0.1 },
      pal: { plain: "#111111", grey: "#7a7a7a", gold: "#a87400", green: "#0f8a45", red: "#d11f2b", named: "#2f55d4", pill: "#ffffff", pillInk: "#111111", topic: "#ffffff" },
      cap: "minimal", capY: 0.74, colors: true, arrows: true, check: true, nums: true, topic: true, pills: ["THEIR LIST", "FIXED"] },
    { id: "pill-title", name: "Title pill", ref: "https://www.tiktok.com/@maxs_watches/video/7648825786996198670",
      oy: 0, ph: FH, page: "#0b1424", plate: "#17243c", hole: { x: 20, y: 806, w: 518, h: 1114 }, clip: { zoom: 0.48, tx: -0.242, ty: 0.16 },
      title: { y: 92, px: 46, box: { color: "#ffffff", ink: "#111111" } },
      cap: "minimal", capY: 0.78, colors: true, arrows: true, check: false, nums: true, topic: false, pills: null },
    { id: "cam-top", name: "You on top", ref: "https://www.tiktok.com/@finnmickk/video/7649541088864128287",
      oy: 700, ph: 1220, page: "#111111", plate: "#262626", clip: { ty: -0.3 },
      title: { y: 80, px: 40, stroke: 0.06 },
      cap: "punch", capY: 0.31, colors: true, arrows: true, check: true, nums: true, topic: false, pills: ["THEIR LIST", "FIXED"] },
    { id: "cam-strip", name: "Thin cam strip", ref: "https://www.tiktok.com/@austinfelt/video/7369338514397318443",
      oy: 520, ph: 1400, page: "#141414", plate: "#232323", clip: { ty: -0.36 },
      cap: "one-word", capY: 0.33, colors: true, arrows: false, check: false, nums: true, topic: false, pills: null },
    { id: "inset-cam", name: "Cam top right", ref: "https://www.tiktok.com/@tier.list.everything/video/7639126045895036174",
      oy: 600, ph: 1320, page: "#121212", plate: "#2a2a2a", hole: { x: 670, y: -600, w: 367, h: 653 + 600 }, clip: { zoom: 0.34, tx: 0.29, ty: -0.32 },
      cap: "minimal", capY: 0.79, colors: true, arrows: true, check: true, nums: true, topic: false, pills: ["THEIR LIST", "FIXED"] },
    { id: "on-footage", name: "List on the video", ref: "https://www.tiktok.com/@co_op64/video/7574902628509879583",
      oy: 140, ph: PLATE_H, page: null, plate: null, shade: 1000, clip: {},
      title: { y: 110, px: 54, stroke: 0.06 },
      cap: "classic", capY: 0.72, colors: true, arrows: true, check: false, nums: true, topic: false, pills: null },
    { id: "move-labels", name: "Move labels", ref: "https://www.tiktok.com/@baytakes/video/7189371245643697451",
      mode: "chips", chips: { y: 820, px: 80, box: true, listY: 430, listPx: 84 }, page: null, plate: null, oy: 0, ph: PLATE_H, clip: {},
      title: { y: 330, px: 40, box: { color: "#ffffff", ink: "#111111" } },
      cap: "minimal", capY: 0.76, colors: true, arrows: false, check: false, nums: false, topic: false, pills: null },
    { id: "quiet-moves", name: "Quiet moves", ref: "made",
      mode: "chips", chips: { y: 1000, px: 88, box: false, listY: 330, listPx: 84 }, page: null, plate: null, oy: 0, ph: PLATE_H, clip: {},
      cap: "minimal", capY: 0.78, colors: true, arrows: false, check: false, nums: false, topic: false, pills: null },
    { id: "plain-list", name: "Plain list", ref: "made", oy: 0, ph: PLATE_H, page: "#0c0f1e", plate: "#1e223c", clip: { ty: 0.3 },
      cap: "minimal", capY: 0.8, colors: false, arrows: false, check: false, nums: true, topic: true, pills: null }
  ];

  T.add({
    id: "rank-fix-theirs", name: "Fixing their ranking", lane: "rank", formats: FORMATS,
    about: "React to someone else's list. Their list sits on top, and each thing slides to its new place as you say where it goes, green for up and red for down.",
    steps: ["Say whose list you're fixing, then name each thing and say where it moves: \"curls drop to number four\"", "Ethlenos listens for each thing and its new place", "Their list is drawn at the top and each thing slides as you talk. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "20 seconds to 3 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 180, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Name 3 to 6 things from their list, one by one, with the place each had: \"curls at number one\". Then say where it goes: \"curls drop to number four\". At the end say \"this is my fixed list\" and read it top to bottom", tip: true },
      { id: "up", say: "Filmed upright works best, with your face in the middle of the frame", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 4,
    preview: "next/at/r10.mp4", poster: "next/at/r10.jpg",
    prompt(words, opt) {
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Fixing their ranking\". The creator reacts to someone else's ranked list and fixes it. Their list (3 to 6 rows, in the order they had it) is drawn at the top of the screen. When the creator names a thing its row lights up; when they say where it goes (like \"to number four\") the row slides there and turns green (moved up) or red (moved down). At the end the creator reads out their fixed list top to bottom and each row turns gold as it is read.\n" +
        "RULES: Only list things the creator actually names and moves. Never invent a thing or a place. \"from\" is the place it had in THEIR list and \"to\" the place the creator gives it, both whole numbers from 1 up to the number of things; each place is used once in \"from\" and once in \"to\". A thing the creator keeps where it was has to = from. Names are short, as they should read on screen (max 12 letters). Things in the order they are first moved in the speech.\n" +
        "JSON to return:\n{\n \"topic\": \"what the list is about, max 26 letters\",\n \"picks\": [{\"name\": \"as it should read on screen\", \"from\": 1, \"to\": 4, \"say\": \"the transcript word(s) where it is named, copied as written (even misheard)\", \"move\": \"the transcript words where its new place is said, like to number four\", \"final\": \"the transcript word(s) naming it in the closing read-out of the fixed list, or an empty string\"}],\n \"fixed\": \"the transcript words where the closing read-out starts, like fixed list, or an empty string\",\n \"end\": \"the transcript word of the last beat, like wrong, or an empty string\",\n \"captionStyle\": \"minimal, unless the creator chose a caption style below\"\n}\n" +
        "Caption styles: " + Object.keys(T.CAPS).map((k) => k + " (" + T.CAPS[k] + ")").join("; ") + ".\n" +
        (opt.capStyle ? "The creator chose the caption style " + opt.capStyle + ": use it.\n" : "") +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    build(A, words, ed, o) {
      const F = Object.assign({}, FORMATS[0], (o && o.format) || {});
      const OY = F.oy;
      const P = Object.assign({ plain: PLAIN, grey: GREY, gold: GOLD, green: GREEN, red: RED, named: NAMED, pill: "#5a6082", pillInk: PLAIN, topic: "#bec4e1" }, F.pal || {});
      const len = ed.length;
      if (!A || !Array.isArray(A.picks) || A.picks.length < 3) throw new Error("Fewer than three moves were heard. Name each thing from their list and say where it goes (\"curls drop to number four\"), then try again.");

      // each thing, timed to the words: named, then its new place said, one after the other
      const BAG = T.saidBag ? T.saidBag(words) : null;
      const kept = (t) => (T.keepSaid ? T.keepSaid(t, words, null, BAG) : t);
      let from = 0, lastLand = -1;
      const picks = [];
      A.picks.slice(0, 6).forEach((it) => {
        if (!it || !(it.name || it.say)) return;
        const si = T._findSaid(words, it.say || it.name, from);
        if (si < 0) return;                                              // never said: left out
        const to = Math.round(+it.to);
        let mi = it.move ? T._findSaid(words, it.move, si) : -1, mlen = it.move ? norm(it.move).split(" ").length : 0;
        if (mi < 0 || mi - si > 40) {                                    // else the place said as a number word
          const phrase = "number " + NUMW[to];
          mi = to >= 1 && to <= 6 ? T._findSaid(words, phrase, si) : -1; mlen = 2;
          if ((mi < 0 || mi - si > 40) && to >= 1 && to <= 6) HOMO[to].some((h) => { mi = T._findSaid(words, "number " + h, si); return mi >= 0 && mi - si <= 40; });
          if (mi >= 0 && mi - si > 40) mi = -1;
        }
        if (mi < 0) return;                                              // a move that is never said: left out
        const li = mi + Math.max(1, mlen) - 1;
        const land = words[li].s + 0.04;
        if (land <= lastLand + 0.3) return;                              // moves come one at a time, in order
        // the name as the AI wrote it when every word of it was said, else the words where it was named
        let name = kept(cutW(String(it.name || "").replace(/[^\p{L}\p{N} '-]/gu, ""), 16));
        const span = saidSpan(words, si, it.say || it.name), flat = (x) => norm(x).replace(/ /g, "");
        // a name the AI cut short ("Leg ext" for "leg extensions") shows the said words whole; up to 16 letters, the row shrinks to fit
        if (!name || (flat(span).indexOf(flat(name)) === 0 && flat(span).length > flat(name).length && span.length <= 16)) name = cutW(span, 16);
        if (!name) return;
        // the place the creator said (shown in the move labels only if it is still that place once all are counted)
        const mt = norm(words.slice(mi, li + 1).map((w) => w.w).join(" ")).split(" ");
        const toSaid = mt.indexOf(String(to)) >= 0 || mt.indexOf(NUMW[to]) >= 0 || (HOMO[to] || []).some((h) => mt.indexOf(h) >= 0) ? to : 0;
        picks.push({ toSaid: toSaid, key: "p" + picks.length, name: name.toUpperCase(), from: Math.round(+it.from), to: to, say: it.say || it.name, final: it.final || "",
          name_t: Math.max(0, words[si].s - 0.02), land: land });
        from = li + 1; lastLand = land;
      });
      const n = picks.length;
      if (n < 3) throw new Error("Fewer than three moves could be matched to what you said. Name each thing, then say where it goes (\"curls drop to number four\"), and try again.");
      // places counted again among the things that were heard, so a thing that was missed leaves no gap
      const rank = (key) => { const s = picks.map((p) => p[key]).sort((a, b) => a - b); picks.forEach((p) => { p["r" + key] = s.indexOf(p[key]) + 1; }); return new Set(s).size === n; };
      if (!picks.every((p) => p.from >= 1 && p.to >= 1) || !rank("from") || !rank("to"))
        throw new Error("The places didn't add up. Say each thing's place in their list, and its new place, once each, then try again.");
      picks.forEach((p) => { p.from = p.rfrom; p.to = p.rto; p.up = p.to < p.from; p.d = Math.abs(p.to - p.from); });

      // the closing read-out: "fixed list", then each thing named top to bottom, then the last beat
      let fi = -1;
      [A.fixed, "fixed list", "updated list", "my list", "final list", "new list"].some((ph) => { if (ph) fi = T._findSaid(words, ph, from); return fi >= 0; });
      let tFixed = fi >= 0 ? words[fi].s : lastLand + 2.5;
      tFixed = clamp(tFixed, lastLand + 0.6, Math.max(lastLand + 0.6, len - 1));
      let c = fi >= 0 ? fi + 1 : from, prev = tFixed;
      picks.slice().sort((a, b) => a.to - b.to).forEach((p, k) => {
        let i = p.final ? T._findSaid(words, p.final, c) : -1;
        if (i < 0) i = T._findSaid(words, p.say, c);
        if (i >= 0 && words[i].s > prev) { p.final_t = words[i].s; c = i + 1; }
        else p.final_t = prev + 0.7;                                     // never read out: gold a beat after the last
        p.final_t = clamp(p.final_t, tFixed + 0.05, Math.max(tFixed + 0.05, len - 0.4));
        prev = p.final_t;
      });
      let tEnd = prev + 1.4;
      const ei = T._findSaid(words, A.end || "wrong", c - 1);
      if (ei >= 0 && words[ei].s > prev) tEnd = words[ei].s;
      tEnd = clamp(tEnd, prev + 0.2, Math.max(prev + 0.2, len - 0.3));

      // where each row is at any moment: their order, each thing taken out and put at its new place as it lands
      const pitch = n <= 5 ? 118 : 104, rowH = pitch - 14;
      const slotY = (i) => OY + LIST_Y + i * pitch + rowH / 2 + 3;            // centre of a row, frame pixels
      // (rows are keyed by pick, not by name, so two things shown with the same words still move apart)
      let cur = picks.slice().sort((a, b) => a.from - b.from).map((p) => p.key);
      const steps = [{ t: -1, order: cur.slice() }];
      picks.slice().sort((a, b) => a.land - b.land).forEach((p) => { cur = cur.filter((x) => x !== p.key); cur.splice(p.to - 1, 0, p.key); steps.push({ t: p.land, order: cur.slice() }); });
      const fin = picks.slice().sort((a, b) => a.to - b.to).map((p) => p.key);
      if (fin.join("|") !== cur.join("|")) steps.push({ t: tFixed, order: fin });
      const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
      const yAt = (name, t) => {
        let a = 0, b = 0, t0 = -1;
        steps.forEach((s, k) => { if (s.t <= t) { b = s.order.indexOf(name); a = k ? steps[k - 1].order.indexOf(name) : b; t0 = s.t; } });
        return slotY(a) + (slotY(b) - slotY(a)) * (t0 >= 0 ? ease((t - t0) / SLIDE) : 1);
      };

      // a row's y as keyframes over [a, b] (seconds from a), sampled while something slides; null if it does not move
      const yKeys = (name, a, b) => {
        const keys = [[0, yAt(name, a) / FH, "linear"]];
        steps.forEach((s) => {
          if (s.t < 0 || s.t >= b || s.t + SLIDE <= a) return;
          if (yAt(name, Math.max(a, s.t)) === yAt(name, Math.min(b, s.t + SLIDE)) && s.order.indexOf(name) === steps[steps.indexOf(s) - 1].order.indexOf(name)) return;
          for (let t = Math.max(a, s.t); t < Math.min(b, s.t + SLIDE) + 0.001; t += 1 / 12) keys.push([t - a, yAt(name, t) / FH, "linear"]);
          keys.push([Math.min(b, s.t + SLIDE) - a, yAt(name, Math.min(b, s.t + SLIDE)) / FH, "linear"]);
        });
        keys.push([b - a, yAt(name, b) / FH, "linear"]);
        keys.sort((p, q) => p[0] - q[0]);
        const out = keys.filter((k, i) => !i || k[0] - keys[i - 1][0] > 1 / 60);
        return out.every((k) => Math.abs(k[1] - out[0][1]) < 1e-6) ? null : out;
      };

      const nameSize = U(n <= 5 ? 70 : 62), NAME_L = ROW_X + 120, NAME_MAXW = 640;
      const texts = [];
      // the label (THEIR LIST, then a gold FIXED) and the topic, on the line above the rows
      const pill = (label, col, ink, start, dur) => {
        const sz = U(44), w = widthOf(label, sz), pad = 44 * 0.32 * 2;
        texts.push(text({ text: label, start: start, dur: dur, size: sz, color: ink, boxOn: true, boxColor: col, boxOpacity: 1, boxRadius: 0.5,
          x: (ROW_X + (w + pad) / 2) / FW, y: (OY + 135) / FH }));
        return w + pad;
      };
      const PL = F.pills;
      const pw1 = PL ? pill(PL[0], P.pill, P.pillInk, 0, tFixed) : 0;
      const pw2 = PL ? pill(PL[1], P.gold, "#14141e", tFixed, len - tFixed) : 0;
      // only a said topic (else no topic line). The topic is the headline, so near-spellings don't count here: every word
      // of it must be said as it is, or with another ending ("exercise" / "exercises"); keepSaid alone took "full" for "fall"
      const stem = (t) => t.replace(/(?:s|es|ing|ed|er|ly)$/, "");
      const heard = new Set(); words.forEach((w) => norm(w.w).split(" ").forEach((x) => { if (x) { heard.add(x); heard.add(stem(x)); } }));
      const GLUE_W = /^(a|an|the|and|or|of|to|in|on|for|with|vs|my|your|is|at|by)$/;
      const strict = (t) => (norm(t).split(" ").filter(Boolean).every((x) => GLUE_W.test(x) || heard.has(x) || heard.has(stem(x))) ? t : "");
      const topic = strict(kept(cutW(String(A.topic || "").replace(/[^\p{L}\p{N} '&-]/gu, ""), 26))).toUpperCase();
      if (topic && F.topic) {
        const tsz = fit(topic, U(40), FW - ROW_X * 2 - Math.max(pw1, pw2) - 50, U(24)), tw = widthOf(topic, tsz);
        texts.push(text({ text: topic, start: 0, dur: len, size: tsz, color: P.topic, x: PL ? (FW - ROW_X - tw / 2) / FW : 0.5, y: (OY + 136) / FH }));
      }

      if (F.title) {
        // one plain title line (their topic, or a fixed label) in a fixed place
        const TT = F.title, tt = (TT.text || topic || "THEIR LIST").toUpperCase(), tz = fit(tt, U(TT.px), FW - 120, U(24));
        texts.push(text(Object.assign({ text: tt, start: 0, dur: TT.secs ? Math.min(TT.secs, len) : len, size: tz, y: TT.y / FH, color: TT.color || PLAIN },
          TT.box ? { color: TT.box.ink, boxOn: true, boxColor: TT.box.color, boxOpacity: 1, boxRadius: 0.25 } : { strokeColor: "#000000", strokeW: TT.stroke || 0 },
          TT.secs ? { animOut: "fade", animOutLen: 0.2 } : {})));
      }
      if (F.mode !== "chips") {
        // each row: its name in one plain text per state, all following the same path
        picks.forEach((p) => {
          const sz = fit(p.name, nameSize, NAME_MAXW, U(40)), w = widthOf(p.name, sz), x = (NAME_L + w / 2) / FW;
          const kept = p.d === 0;
          const C = F.colors, segs = [[0, p.name_t, P.plain], [p.name_t, p.land, C ? P.named : P.plain], [p.land, tFixed, kept || !C ? P.plain : p.up ? P.green : P.red], [tFixed, p.final_t, P.plain], [p.final_t, len, C ? P.gold : P.plain]];
          segs.forEach((s, k) => {
            const a = s[0], b = s[1];
            if (b - a < 0.05) return;
            const o = text({ text: p.name, start: a, dur: b - a, size: sz, color: s[2], x: x, y: yAt(p.key, a) / FH });
            const keys = yKeys(p.key, a, b);
            if (keys) o.kf = { y: keys };
            if (k === 2 && !kept && C) o.kf = Object.assign(o.kf || {}, { scale: [[0, 1.1, "out"], [0.25, 1, "linear"]] });
            texts.push(o);
          });
          // the arrow and the number of places it moved, from landing to the read-out
          if (F.arrows && !kept && tFixed - p.land > 0.3) {
            const o = text({ text: (p.up ? "▲ " : "▼ ") + p.d, start: p.land, dur: tFixed - p.land, size: U(n <= 5 ? 60 : 54), color: p.up ? P.green : P.red, x: (ROW_X + ROW_W - 110) / FW, y: yAt(p.key, p.land) / FH });
            const keys = yKeys(p.key, p.land, tFixed);
            if (keys) o.kf = { y: keys };
            texts.push(o);
          }
        });
        // the place numbers stay with their rows' slots; each turns gold as its row is read out
        for (let s = 0; s < n; s++) {
          const who = picks.find((p) => p.to === s + 1), y = slotY(s) / FH;
          if (!F.nums) continue;
          texts.push(text({ text: String(s + 1), start: 0, dur: len, size: U(n <= 5 ? 70 : 62), color: P.grey, x: (ROW_X + 60) / FW, y: y }));
          if (who && F.colors && len - who.final_t > 0.05) texts.push(text({ text: String(s + 1), start: who.final_t, dur: len - who.final_t, size: U(n <= 5 ? 70 : 62), color: P.gold, x: (ROW_X + 60) / FW, y: y }));
        }
        // the check, right after FIXED, on the last word
        if (F.check && PL && len - tEnd > 0.3) texts.push(text({ text: "✓", start: tEnd, dur: len - tEnd, size: U(80), color: P.green, x: (ROW_X + pw2 + 60) / FW, y: (OY + 135) / FH, animIn: "pop", animInLen: 0.25 }));
      } else {
        // one move at a time, as two small labels in the middle of the frame (the thing, then where it goes); the fixed list at the end
        const CH = F.chips;
        picks.forEach((p, k) => {
          const next = k + 1 < n ? picks[k + 1].name_t : tFixed;
          const stop = Math.max(p.land + 0.6, Math.min(next - 0.05, p.land + 2.2, tFixed));
          const sz = fit(p.name, U(CH.px), 900, U(30));
          texts.push(text(Object.assign({ text: p.name, start: p.name_t, dur: stop - p.name_t, size: sz, y: CH.y / FH, animIn: "fade", animInLen: 0.15 },
            CH.box ? { color: "#14141e", boxOn: true, boxColor: "#ffffff", boxOpacity: 1, boxRadius: 0.3 } : { strokeColor: "#000000", strokeW: 0.06 })));
          const num = p.to === p.toSaid ? " " + p.to : "";   // a place re-counted after a missed thing is not the said one: no number
          const mv = p.d === 0 ? (num ? "STAYS AT" + num : "STAYS") : (p.up ? (num ? "UP TO" : "UP") : (num ? "DOWN TO" : "DOWN")) + num;
          const col = p.d === 0 ? "#5a6082" : p.up ? P.green : P.red;
          texts.push(text(Object.assign({ text: mv, start: p.land, dur: stop - p.land, size: U(CH.px * 0.8), y: (CH.y + CH.px * 1.4) / FH, animIn: "pop", animInLen: 0.2 },
            CH.box ? { color: "#ffffff", boxOn: true, boxColor: col, boxOpacity: 1, boxRadius: 0.3 } : { color: "#ffffff", strokeColor: "#000000", strokeW: 0.06 })));
        });
        const fin = picks.slice().sort((a, b) => a.to - b.to);
        const fz = Math.min.apply(null, fin.map((p, i) => fit((i + 1) + "  " + p.name, U(CH.listPx), 900, U(28))));
        fin.forEach((p, i) => {
          const at = Math.min(p.final_t, tFixed + 0.6 + 0.15 * i);
          texts.push(text({ text: (i + 1) + "  " + p.name, start: at, dur: Math.max(0.4, len - at), size: fz, y: (CH.listY + i * CH.listPx * 1.4) / FH,
            strokeColor: "#000000", strokeW: 0.06, color: P.plain, animIn: "fade", animInLen: 0.2 }));
        });
      }

      // sparse sounds: one soft pop as each thing lands, one ding on the check
      const sfx = [];
      if (ed.hasSound("pop")) picks.forEach((p) => sfx.push({ name: "pop", start: p.land, gain: 0.4, why: p.name + " lands at " + p.to }));
      if (ed.hasSound("ding") && len - tEnd > 0.3) sfx.push({ name: "ding", start: tEnd, gain: 0.45, why: "the fixed list is done" });

      return {
        clip: Object.assign({}, F.clip),         // where the creator sits (today: down under the list)
        overlays: (F.shade ? [{ canvas: shade(F.shade), start: 0, dur: len, x: 0.5, y: 0.5, scale: FH / FW, name: "soft shade" }] : [])
          .concat(F.page || F.plate ? [{ canvas: drawPlates(n, pitch, F), start: 0, dur: len, x: 0.5, y: (OY + F.ph / 2) / FH, scale: F.ph > FW ? F.ph / FW : 1, name: "their list" }] : []),
        texts: texts,
        sfx: sfx,
        captions: { style: (o && o.capStyle) || F.cap || (T.CAPS[A.captionStyle] ? A.captionStyle : "minimal"), y: F.capY },
        summary: n + " moved: " + picks.map((p) => p.name + " " + p.from + " to " + p.to).join(", ")
      };
    }
  });
})();
