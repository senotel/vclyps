/* ═══════════════════════════════════════════════════════════
   next/at/l05.js: Shop or van tour (auto template life-shop-tour)
   Made from the wave-3 research in ethlenos-dev (NO UPLOAD/autotemplate/examples/wave3/RESEARCH-RB.md, "14. Shop /
   van tour: what's in here", with the extra references found for it in examples/wave3/L05-shop-tour/NOTES.md).
   Goal: follows (personality and the place: the viewer gets to know the people and the room behind the work).

   The real ones: a salon's "Things in our salon that just make sense ✨" (2.0M), another salon's (110K) and a tattoo
   shop's (17K) are the same shape: one small line over the team or the front desk, then one thing per clip, each with
   a small typed name ("Hair vacuum", "Licensed bar", "Snacks"), to a song, and the funniest or best thing last. The
   tours (a home bakery 45K, a home salon cabin 60K, a farm flower shop 7.9K, two plumbers' vans 48K and 42K, a "would
   you do a van tour?" reply 44K) walk in from the door (or the van's open doors), go thing by thing, and end on the
   wide view again, with a title at the start or no words at all.
     - the clips, in the order added, are the tour: the first is the hook (the door, the desk, the team, the van open),
       one thing per clip after it, the last the payoff (the best thing, or the wide view). Photos can go between them
     - text: only what the creator types. Line 1 is the title ("things in our salon that just make sense"; empty: no
       title, nothing added); every other line names one clip after the first, in order (line 2 on clip 2 …)
     - a song from the free library (the room faint under it), or the clips' own sound (a voice-over tour keeps the
       voice) in the room looks
   Nothing is transcribed and no AI is asked: it is free.
   Everything is plain editor clips and texts, so all of it can be changed by hand after.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function install() {
    const T = window.EthAutoTemplates;
    if (!T || !T.add) return false;
    const clamp = T.clamp || ((v, a, b) => Math.min(b, Math.max(a, v)));

    // the frame is 1080 x 1920; a text's size is its pixel height / 4.571 (the editor measures it against a 420 high frame)
    const FW = 1080, FH = 1920;
    const U = (px) => (px * 420) / FH;
    const FONT = "Inter", HEAVY = "Anton", INK = "#141418";
    const PAD = 96;                     // clear of the feed's side buttons
    const MAX_CLIPS = 14, MIN_CLIPS = 3, MAX_TITLE = 70, MAX_NAME = 70;
    const BUDGET = 60;                  // seconds: the real ones run 24 to 40 s (the long walk-throughs are cut down)
    const MSG_NONE = "Add your clips first: the door (or the desk, or the van open) to start, then one thing per clip.";
    const MSG_FEW = "A tour needs a few things to show: add at least 3 clips (the way in, a thing or two, the best one last), then try again.";
    const MSG_PHOTOS = "This template plays your tour as clips, so it needs at least one video. Add your clips (photos can go between them), then try again.";
    const MSG_SHORT = "Your clips are too short to show. Film a few seconds of each thing, then try again.";

    let ctx = null;
    function widthOf(t, px, weight, font) {
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = (weight || 600) + " " + px + "px \"" + (font || FONT) + "\", system-ui, sans-serif";
      return ctx.measureText(String(t)).width;
    }
    // the creator's own line, tidied only (spaces, stray dashes); never reworded; cut at a space when too long
    function tidy(s, n) {
      s = String(s == null ? "" : s).replace(/\s+/g, " ").trim().replace(/^[\s,;:\-–—•*]+|[\s,;:\-–—]+$/g, "");
      if (s.length > n) { const sp = s.slice(0, n + 1).lastIndexOf(" "); if (sp > n * 0.4) s = s.slice(0, sp); }
      return s.trim();
    }
    // wrapped into at most maxLines balanced lines no wider than maxW, shrinking to min; never drops a word
    function wrapN(t, px, maxW, min, weight, maxLines, font) {
      const words = String(t).split(" ").filter(Boolean);
      const greedy = (w, z) => {
        const out = []; let line = "";
        for (const x of words) { const test = line ? line + " " + x : x; if (line && widthOf(test, z, weight, font) > w) { out.push(line); line = x; } else line = test; }
        if (line) out.push(line);
        return out;
      };
      for (let z = px; z >= min; z -= 2) {
        if (words.some((x) => widthOf(x, z, weight, font) > maxW)) continue;
        const L = greedy(maxW, z);
        if (L.length > maxLines) continue;
        let lo = maxW * 0.4, hi = maxW;
        for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (greedy(mid, z).length <= L.length && !words.some((x) => widthOf(x, z, weight, font) > mid)) hi = mid; else lo = mid; }
        const B = greedy(hi, z);
        return { lines: B.length <= L.length ? B : L, px: z };
      }
      // a single word wider than the frame even at min: it gets the size that fits it
      let z = min;
      words.forEach((x) => { while (z > 12 && widthOf(x, z, weight, font) > maxW) z -= 2; });
      return { lines: greedy(maxW, z), px: z };
    }
    function text(o) {
      return Object.assign({ color: "#ffffff", font: FONT, weight: 600, strokeColor: "#000000", strokeW: 0.03, shadow: true, shColor: "#000000",
        shOpacity: 0.85, shBlur: 0.45, shDist: 0, x: 0.5, y: 0.5, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.15 }, o);
    }

    /* Where words sit (each from a real video):
         mid    = small white lines just above the middle (the 2.0M salon's title)
         item   = small white line under the middle (its names, one per thing)
         low    = small white lines in the lower third (the tattoo shop, the 110K salon)
         top    = small white lines near the top (the home salon cabin)
         box    = bold black words in a white box, upper third (the home bakery)
         card   = a white card top left, black words, like a question you're answering (the van-tour reply)
         corner = a small left-aligned line at the top left (a ticker through the van's drawers)
         big    = a big heavy outlined word in the middle (the tattoo shop's last thing) */
    const STYLE = {
      mid: { px: 58, min: 36, maxW: 780, weight: 600, lines: 3, y: 860 },
      item: { px: 54, min: 36, maxW: 640, weight: 600, lines: 2, y: 1130 },
      low: { px: 54, min: 34, maxW: 760, weight: 600, lines: 3, y: 1330 },
      top: { px: 50, min: 32, maxW: 760, weight: 600, lines: 3, y: 300 },
      box: { px: 64, min: 40, maxW: 820, weight: 800, lines: 3, y: 470, box: true },
      card: { px: 46, min: 32, maxW: 600, weight: 600, lines: 4, y: 330, card: true },
      corner: { px: 50, min: 32, maxW: 680, weight: 600, lines: 2, y: 300, left: true },
      big: { px: 150, min: 70, maxW: 860, weight: 400, lines: 2, y: 1000, font: HEAVY, strokeW: 0.06 }
    };

    /* The looks. Each copies one real video (ref), or is made plain.
       first / per / last: seconds of the hook clip, of each thing, of the payoff clip (photos hold at most 3.2 s)
       title: where line 1 goes (a STYLE, or none); tHold: "clip" (over the whole first clip), "all" (the whole video)
              or seconds from 0 s
       names: where each thing's name goes (a STYLE, or none); lastBig: the last clip's name big and heavy (the punch)
       detail: the second clip plays first, a quick close-up before the way in (the drawer hook)
       sound: music (a song, the room faint under it) / room (the clips' own sound: a voice-over tour keeps the voice)
       push: a slow push-in on the last clip */
    const FORMATS = [
      { id: "make-sense", name: "Things that make sense", ref: "https://www.tiktok.com/@hairven_salon/video/7065309733040721158",
        first: 4.6, per: 4.4, last: 5.0, title: "mid", tHold: "clip", names: "item", sound: "music", music: "upbeat pop" },
      { id: "punch-last", name: "Punch at the end", ref: "https://www.tiktok.com/@laurenvance35/video/7557507725156977950",
        first: 3.6, per: 3.8, last: 4.4, title: "low", tHold: "clip", names: "low", lastBig: true, sound: "music", music: "playful pop" },
      { id: "point-label", name: "Point and name", ref: "https://www.tiktok.com/@neilmacleanhairstudio/video/7065657874566925574",
        first: 6.4, per: 5.0, last: 4.6, title: "low", tHold: "clip", names: "low", sound: "music", music: "upbeat pop" },
      { id: "tour-box", name: "Tour title box", ref: "https://www.tiktok.com/@hg1bakes/video/7370250961375350049",
        first: 4.6, per: 5.4, last: 5.4, title: "box", tHold: 4.2, names: "none", sound: "room" },
      { id: "top-title", name: "Small title, slow", ref: "https://www.tiktok.com/@amylouisebeautyeducation/video/7505315523027012886",
        first: 4.4, per: 6.0, last: 5.6, title: "top", tHold: 3.8, names: "none", sound: "room", push: true },
      { id: "walk-in", name: "Silent walk-in", ref: "https://www.tiktok.com/@hiddenspringsflowers/video/7420481528695754026",
        first: 4.4, per: 3.4, last: 5.0, title: "none", names: "none", sound: "music", music: "soft acoustic", push: true },
      { id: "van-doors", name: "Van doors open", ref: "https://www.tiktok.com/@theplumbersplunger/video/7420846025080098094",
        first: 4.6, per: 2.8, last: 4.6, title: "top", tHold: "clip", names: "corner", sound: "room" },
      { id: "detail-first", name: "Detail first", ref: "https://www.tiktok.com/@therogerwakefield/video/7217927792137178414",
        first: 4.4, per: 4.0, last: 4.6, title: "mid", tHold: "clip", names: "low", detail: 2.0, sound: "room" },
      { id: "reply-card", name: "Answer a question", ref: "https://www.tiktok.com/@professorplumbofficial/video/7328080189991308576",
        first: 4.0, per: 4.0, last: 4.6, title: "card", tHold: "all", names: "none", sound: "room" },
      { id: "quick-list", name: "Quick list", ref: "made",
        first: 3.0, per: 2.2, last: 3.4, title: "mid", tHold: "clip", names: "top", sound: "music", music: "upbeat pop" }
    ];

    T.add({
      id: "life-shop-tour", name: "Shop or van tour", lane: "life", look: "rank",
      input: "media", speech: false, ai: false, tokens: 0,
      about: "A tour of your place, one thing per clip: your title at the start and, in most looks, a short name you type on each thing, to a song (or your clips' own sound). Works for a shop, a studio, a stall or a van.",
      steps: ["Film the way in first (the door, the desk, the van open), then one thing per clip, the best one last", "Type your title, then a short name for each thing, in order", "Ethlenos lines them up with your words on them. You can change any of it after"],
      needs: [
        { id: "clips", say: "3 clips or more, in order: the way in first, then one thing per clip (6 to 10 works best)", check: (m) => m.filter((x) => x.type === "video" || x.type === "image").length >= MIN_CLIPS },
        { id: "video", say: "At least one video (photos can go between them)", check: (m) => m.some((x) => x.type === "video") },
        { id: "film", say: "Point at each thing or open each drawer as you film it. Ask anyone you film before you post, and keep customers' details out of shot", tip: true },
        { id: "max", say: "Up to 14 clips", soft: true, check: (m) => m.length <= MAX_CLIPS },
        { id: "up", say: "Upright clips fill the screen best", soft: true, check: (m) => m.length > 0 && m.every((x) => !x.w || x.h >= x.w) }
      ],
      labels: { say: "Your title and names", what: "lines", placeholder: "things in our salon that just make sense\nhair vacuum\nback massage chairs\niced coffee", min: 0, max: MAX_CLIPS, maxLen: MAX_TITLE, open: true,
        note: "Line 1 is your title. Then one short name per clip after the first, in order: line 2 names your second clip, line 3 your third. A line with just - leaves that clip (or the title) without words. Only your words go on screen." },
      formats: FORMATS,
      preview: "next/at/l05.mp4?v=w3",
      poster: "next/at/l05.jpg?v=w3",
      build(A, words, ed, o) {
        const opt = o || (ed && ed.opt) || {};
        const F = Object.assign({}, FORMATS[0], opt.format || {});
        let media = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || (m.type === "video" && +m.duration > 0.3)));
        const all = ((ed && ed.media) || []).filter((m) => m && (m.type === "image" || m.type === "video"));
        if (!all.length) throw new Error(MSG_NONE);
        if (!all.some((m) => m.type === "video")) throw new Error(MSG_PHOTOS);
        if (!media.some((m) => m.type === "video")) throw new Error(MSG_SHORT);
        if (media.length < MIN_CLIPS) throw new Error(all.length >= MIN_CLIPS ? MSG_SHORT : MSG_FEW);

        // 1) the typed lines: the title, then one name per clip after the first (kept with its clip)
        const raw = Array.isArray(opt.labels) ? opt.labels.map((x) => String(x == null ? "" : x)) : [];
        const title = tidy(raw[0], MAX_TITLE);
        let items = media.map((m, i) => ({ m: m, name: i === 0 ? "" : tidy(raw[i], MAX_NAME) }));
        const typedNames = raw.slice(1).map((x) => tidy(x, MAX_NAME)).filter(Boolean).length;
        let dropped = 0;
        if (items.length > MAX_CLIPS) {   // the way in, the payoff, and an even spread of the things between (each keeps its name)
          const keep = [items[0]], mid = items.slice(1, -1), k = MAX_CLIPS - 2;
          for (let i = 0; i < k; i++) keep.push(mid[Math.round((i * (mid.length - 1)) / Math.max(1, k - 1))]);
          keep.push(items[items.length - 1]);
          dropped = items.length - MAX_CLIPS; items = keep;
        }
        // the detail hook: the second clip (a close-up) plays first, before the way in
        let lead = null;
        if (F.detail && items.length >= 3 && items[1].m.type === "video") { lead = items[1]; items = [items[0]].concat(items.slice(2)); }
        const n = items.length;

        // 2) how long each clip plays: the look's pace, the whole kept under the budget
        const isImg = (m) => m.type === "image";
        const want = items.map((it, i) => (i === 0 ? F.first : i === n - 1 ? F.last : F.per));
        items.forEach((it, i) => { if (isImg(it.m)) want[i] = Math.min(want[i], i === n - 1 ? 3.6 : 3.2); });
        let sum = want.reduce((a, b) => a + b, 0) + (lead ? F.detail : 0);
        if (sum > BUDGET && n > 2) {
          const ends = want[0] + want[n - 1] + (lead ? F.detail : 0), k = clamp((BUDGET - ends) / Math.max(0.1, sum - ends), 0.3, 1);
          for (let i = 1; i < n - 1; i++) want[i] = Math.max(1.8, want[i] * k);
        }
        const clips = [], spans = [];
        let t = 0;
        const vol = F.sound === "music" ? 0.25 : 1;
        function place(m, len0, where, push, name) {
          let len = len0, c;
          if (isImg(m)) {
            c = { mediaId: m.id, dur: len, kf: { zoom: [[0, 1, "linear"], [len, 1.05, "linear"]] } };
          } else {
            const D = +m.duration;
            len = Math.min(len, D - 0.05);
            if (len < 0.3) return;
            const slack = Math.max(0, D - 0.05 - len);
            // the way in from its start; the payoff toward its end; a thing from a little before its middle; the detail from its middle
            const s = where === "first" ? Math.min(0.1, slack) : where === "last" ? slack * 0.7 : where === "detail" ? slack * 0.5 : slack * 0.4;
            c = { mediaId: m.id, in: +s.toFixed(3), out: +(s + len).toFixed(3), volume: vol };
            if (push) c.kf = { zoom: [[0, 1, "linear"], [len, 1.06, "linear"]] };
          }
          clips.push(c);
          spans.push({ s: t, e: t + len, name: name || "", where: where });
          t += len;
        }
        if (lead) place(lead.m, F.detail, "detail", false, lead.name);
        const first = spans.length;   // where the way in sits (after the detail, if any)
        items.forEach((it, i) => place(it.m, want[i], i === 0 ? "first" : i === n - 1 ? "last" : "mid", i === n - 1 && F.push, it.name));
        if (spans.length < 2) throw new Error(MSG_SHORT);
        const len = t;

        // 3) the words
        const texts = [];
        const W = FW - 2 * PAD;
        function lineText(s, styleId, start, dur, extra) {
          const S = STYLE[styleId];
          const A1 = wrapN(s, S.px, Math.min(S.maxW, W), S.min, S.weight, S.lines, S.font);
          const o2 = { text: A1.lines.join("\n"), start: +start.toFixed(3), dur: +dur.toFixed(3), size: U(A1.px), weight: S.weight, lineH: 1.14,
            y: (S.y + (A1.lines.length - 1) * A1.px * 0.57) / FH };
          if (S.font) o2.font = S.font;
          if (S.strokeW) Object.assign(o2, { strokeW: S.strokeW, shOpacity: 0.5, animIn: "pop", animInLen: 0.15 });
          if (S.box) Object.assign(o2, { color: INK, shadow: false, strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.97, boxRadius: 0.2 });
          if (S.card || S.left) {
            const w = Math.max.apply(null, A1.lines.map((l) => widthOf(l, A1.px, S.weight, S.font)));
            Object.assign(o2, { align: "left", x: (PAD + (S.card ? 24 : 0) + w / 2) / FW, y: (S.y + (A1.lines.length - 1) * A1.px * 0.57) / FH });
            if (S.card) Object.assign(o2, { color: INK, shadow: false, strokeW: 0, boxOn: true, boxColor: "#ffffff", boxOpacity: 0.97, boxRadius: 0.25 });
          }
          texts.push(text(Object.assign(o2, extra || {})));
          return A1;
        }
        // the title, from 0 s (over the detail too, when it leads): the hook
        let titleEnd = 0;
        if (title && F.title !== "none") {
          const firstEnd = spans[first].e;
          let d = F.tHold === "all" ? len : F.tHold === "clip" ? firstEnd : Math.min(+F.tHold || 3.5, len - 0.4);
          d = Math.max(d, Math.min(len, clamp(1.6 + title.length * 0.045, 2.6, 5)));   // never shorter than it takes to read
          d = Math.min(d, len);
          lineText(title, F.title, 0, d, F.tHold === "all" ? { animOut: null } : {});
          titleEnd = F.tHold === "all" ? 0 : d;
        }
        // the names: each on its own clip (never while the title is up in the same place)
        let shown = 0, bigShown = false;
        if (F.names !== "none") {
          spans.forEach((sp, i) => {
            if (!sp.name || sp.where === "first") return;
            const last = i === spans.length - 1;
            const big = last && F.lastBig;
            const clash = titleEnd > 0;   // one line at a time: a name waits for the title to go
            const s = Math.max(sp.s + 0.12, clash ? titleEnd + 0.12 : 0), e = (last ? len : sp.e) - 0.1;
            if (e - s < 0.8) return;
            lineText(sp.name, big ? "big" : F.names, s, e - s, last ? { animOut: null } : {});
            shown++; if (big) bigShown = true;
          });
        }

        const notes = [];
        if (!title && F.title !== "none") notes.push("type your title on line 1 to open with it");
        if (dropped) notes.push(dropped + " clips left out (" + MAX_CLIPS + " at most: the first and last kept)");
        if (lead) notes.push("your second clip plays first, as a close-up hook under your title" + (lead.name ? " (its name isn't shown)" : ""));
        if (F.title === "none" && (title || typedNames)) notes.push("this look has no words on screen, as the real one; pick Things that make sense to show yours");
        else if (F.names === "none" && typedNames) notes.push("this look shows your title only, as the real one; pick Things that make sense to name each thing");
        else if (F.names !== "none" && typedNames - (lead && lead.name ? 1 : 0) > shown && !raw.slice(media.length).some((x) => tidy(x, MAX_NAME))) notes.push("only " + shown + " of your " + typedNames + " names fit (one per clip after the first, in order)");
        if (raw.slice(media.length).some((x) => tidy(x, MAX_NAME))) notes.push("you typed more names than clips: the extra ones aren't shown");
        return {
          clips: clips,
          texts: texts,
          sfx: [],
          music: F.sound === "music" ? { query: F.music || "upbeat pop", gain: 0.55 } : undefined,
          beat: F.sound === "music",
          summary: "A tour in " + spans.length + " clips, " + len.toFixed(1) + " s" +
            (F.title === "none" ? ", no words on screen" : title ? ", title \"" + title + "\"" : ", no title typed") +
            (shown ? ", " + shown + " thing" + (shown === 1 ? "" : "s") + " named" + (bigShown ? " (the last one big)" : "") : "") +
            (F.sound === "music" ? ", a song with the room faint under it" : ", your clips' own sound") +
            (notes.length ? " (" + notes.join("; ") + ")" : "") + "."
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
