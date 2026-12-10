/* ═══════════════════════════════════════════════════════════
   next/at/r20.js: Build your perfect (auto template rank-build-perfect)
   Made from the ranking format R20 in ethlenos-dev (NO UPLOAD/autotemplate, rk_r20.py, nine real "keep one thing each round" videos).

   One talking video that fills the frame. A short title sits at the top ("BUILD YOUR PERFECT DINNER", with a small second line
   for the first seconds). Four to six empty slots (a faint square and a one-word label) stand in two columns beside the face.
   Each round every empty slot shows one option (a picture and its name); the creator says what to keep ("I'll keep the burger");
   that one pops and stays, the other slots show new options. After the last keep the title turns into "MY PERFECT DINNER".
   Everything is the editor's own texts (plus a soft shade and the faint squares), so all of it can be changed by hand.
   The options nobody said are suggested by the AI: they are only there to be passed over.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const T = window.EthAutoTemplates;
  if (!T) return;
  const norm = T.norm, clamp = T.clamp, findSaid = T._findSaid;

  // sizes are given as pixels on a 1080 x 1920 frame, then turned into the editor's text sizes
  const FW = 1080, FH = 1920, REF = 420;
  const px = (p) => (p / FH) * REF;
  const FONT = "Anton", STACK = '"Anton", "Noto Sans", system-ui, sans-serif';
  const WHITE = "#ffffff";
  const EM = 0.5;                                  // how wide Anton runs, in em per character (a little generous)

  // layout (px at 1080 x 1920): two columns beside the face, the title at the top
  const BOX = 230;                                 // a slot's picture size
  const COLX = [150, FW - 150];
  const ROWS = { 1: [760], 2: [560, 1000], 3: [470, 830, 1190] };
  const TITLE_Y = 120, SUB_Y = 195, SUB_END = 3.2;
  const EMOJI_PX = 170, NAME_PX = 40, LABEL_PX = 40;
  const NAME_DY = BOX / 2 + 22;                    // the name sits under its picture
  const SHUFFLE0 = 0.6, SHUFFLE = 0.7;             // seconds from a round's start until its options settle
  const FLICK = 0.2;                               // the one quick look at another option before it settles
  const STAGGER = 0.08;

  let ruler = null;
  function textW(text, size) {
    if (!ruler) ruler = document.createElement("canvas").getContext("2d");
    ruler.font = "400 " + size + "px " + STACK;
    return ruler.measureText(text).width + size * 0.06;
  }
  // the largest size (not above `size`, not under 28) at which the text ends inside `maxW`
  function fit(text, size, maxW) {
    let z = size;
    while (z > 28 && textW(text, z) > maxW) z -= 2;
    return z;
  }
  async function fontReady() {
    try { await Promise.race([document.fonts.load('400 56px "Anton"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  }

  const base = (o) => Object.assign({ font: FONT, weight: 400, shadow: false, strokeColor: "#000000", strokeW: 0.1, color: WHITE }, o);
  const clean = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().toUpperCase().slice(0, n);
  const emojiOf = (s) => { s = String(s || "").trim(); return s && s.length <= 12 && /\p{Extended_Pictographic}/u.test(s) ? s : ""; };

  // a soft shade at the top so the title reads on any footage
  function shade() {
    const h = Math.round(FH * 0.3), cv = document.createElement("canvas"); cv.width = FW; cv.height = h;
    const g = cv.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 10; i++) grad.addColorStop(i / 10, "rgba(0,0,0," + (0.38 * Math.pow(1 - i / 10, 1.3)).toFixed(3) + ")");
    g.fillStyle = grad; g.fillRect(0, 0, FW, h);
    return cv;
  }
  // an empty slot: a faint rounded square with a thin white outline
  function ghost() {
    const cv = document.createElement("canvas"); cv.width = cv.height = BOX;
    const g = cv.getContext("2d"), r = 40, a = 14, s = BOX - 2 * a;
    g.beginPath(); g.moveTo(a + r, a); g.arcTo(a + s, a, a + s, a + s, r); g.arcTo(a + s, a + s, a, a + s, r); g.arcTo(a, a + s, a, a, r); g.arcTo(a, a, a + s, a, r); g.closePath();
    g.fillStyle = "rgba(20,20,28,0.28)"; g.fill();                       // a dark tint, so the empty slot also shows on a light wall
    g.lineWidth = 5; g.strokeStyle = "rgba(255,255,255,0.85)"; g.stroke();
    return cv;
  }

  // the slot positions: the first half down the left column, the rest down the right
  function positions(n) {
    const left = Math.ceil(n / 2), right = n - left;
    const out = [];
    for (let i = 0; i < left; i++) out.push([COLX[0], ROWS[left][i]]);
    for (let i = 0; i < right; i++) out.push([COLX[1], ROWS[right][i]]);
    return out;
  }

  T.add({
    id: "rank-build-perfect", name: "Build your perfect", lane: "rank",
    about: "Build your perfect dinner, outfit or night: empty slots shuffle beside your face, you say what to keep, and each keep pops into place until the whole build is on screen.",
    steps: ["You talk to the camera and say what you keep each round: “I'll keep the burger”", "Ethlenos listens for each keep and picks the slots and options to go with it", "The slots shuffle and each keep pops in as you say it. You can change any of it after"],
    needs: [
      { id: "one", say: "One video of you talking to the camera", check: (m) => m.length === 1 && m[0].type === "video" },
      { id: "len", say: "About 25 seconds to 2 minutes", check: (m) => m.length === 1 && m[0].duration >= 20 && m[0].duration <= 120, wait: (m) => m.length === 1 && !m[0].duration },
      { id: "say", say: "Say what you are building (“Build my perfect dinner, I can only keep one thing each round”), then for 4 to 6 rounds say what you keep, naming it last: “I'll keep the burger”", tip: true },
      { id: "up", say: "Filmed upright, with your face in the middle of the frame", soft: true, check: (m) => m.length === 1 && (!m[0].w || m[0].h >= m[0].w) }
    ],
    tokens: 4,
    preview: "next/at/r20.mp4",
    poster: "next/at/r20.jpg",
    prompt(words, opt) {
      opt = opt || {};
      const said = words.map((w, i) => i + "|" + w.s.toFixed(2) + "|" + w.w).join(" ");
      return "Ethlenos (formerly vClyps) auto template. You fill in a video template from a creator's timed transcript. Reply with ONE JSON object and nothing else.\n" +
        "TEMPLATE: \"Build your perfect\". The creator talks to the camera and builds something one slot at a time (a dinner: main, side, drink; an outfit; a movie night). Four to six empty slots stand beside the face. Each round the empty slots show an option each; the creator says which ONE thing to keep (\"I'll keep the burger\"); that slot locks in with a pop and the other slots show new options. The title turns into \"MY PERFECT <topic>\" at the end.\n" +
        "RULES: one round per keep the creator says, in the order said, each slot kept exactly once; 4 to 6 slots. A slot is a one-word category of what was kept (MAIN, SIDE, DRINK, SAUCE, DESSERT, TOP, SHOES...), max 8 letters. For every slot give 3 options: the one the creator kept, plus two other plausible ones that the creator did NOT keep (they are only shown and passed over). Each option has a short name in capitals (one word, max 9 letters) and ONE emoji that looks like it. \"say\" is the transcript word(s) of the keep, ending on the kept thing's name (\"keep the burger\"), copied as written (even misheard). Never invent a keep the creator didn't say.\n" +
        "JSON to return:\n{\n \"topic\": \"what is being built, capitals, max 14 letters, e.g. DINNER\",\n \"sub\": \"a short second line in capitals, max 26 letters, e.g. KEEP ONE THING EACH ROUND\",\n" +
        " \"slots\": [{\"label\": \"ONE WORD\", \"options\": [{\"name\": \"BURGER\", \"emoji\": \"🍔\"}]}],\n" +
        " \"rounds\": [{\"slot\": 0, \"item\": \"the kept option's name, exactly as in options\", \"say\": \"the transcript word(s) of the keep, ending on the item's name\"}]   // slot is the index in slots; rounds in the order said\n}\n" +
        (opt.note ? "This is a redo. The creator asked for this change, in their words (follow it where the transcript allows; it never overrides what they actually said): " + String(opt.note).slice(0, 400) + "\n" : "") +
        "TRANSCRIPT (index|start seconds|word):\n" + said;
    },
    async build(A, words, ed) {
      const sorry = "Fewer than 4 keeps could be matched to your words. Say what you keep in each round, ending on its name (“I'll keep the burger”), for 4 to 6 rounds, then try again.";
      if (!A || !Array.isArray(A.slots) || !Array.isArray(A.rounds)) throw new Error(sorry);
      const len = ed.length;

      // 1) the slots, with their options (the kept one is added if the AI left it out)
      const slots = A.slots.slice(0, 8).map((s) => ({
        label: clean(s && s.label, 8),
        options: (Array.isArray(s && s.options) ? s.options : []).slice(0, 4).map((o) => ({ name: clean(o && o.name, 9), emoji: emojiOf(o && o.emoji) })).filter((o) => o.name)
      }));

      // 2) the rounds, in the order said: a keep that can't be found in the words is left out rather than shown at the wrong time
      let from = 0;
      const rounds = [], used = {};
      A.rounds.slice(0, 8).forEach((r) => {
        const si = Math.round(+(r && r.slot));
        const slot = slots[si];
        if (!slot || used[si] || !slot.label) return;
        const item = clean(r.item, 9);
        let i = String(r.say || "").trim() ? findSaid(words, r.say, from) : -1, end = i + String(r.say || "").split(/\s+/).filter(Boolean).length - 1;
        // the words didn't match (misheard): fall back to the item's name, but only where it follows a "keep" word, never a plain mention
        if (i < 0) {
          const cue = /^(keep|keeping|kept|take|taking|choose|choosing|pick|picking)$/;
          for (let j = findSaid(words, item, from); j >= 0; j = findSaid(words, item, j + 1)) {
            let ok = false;
            for (let q = Math.max(from, j - 4); q < j; q++) if (cue.test(norm(words[q].w))) ok = true;
            if (ok) { i = j; break; }
          }
          end = i;
        }
        if (i < 0 || !item) return;
        end = Math.min(words.length - 1, Math.max(i, end));
        if (words[end].s > len - 0.3) return;              // said after the footage ends (footage cut short): not shown at a wrong time
        used[si] = true; from = end + 1;
        let opt = slot.options.find((o) => norm(o.name) === norm(item));
        if (!opt) { opt = { name: item, emoji: "" }; slot.options.unshift(opt); }
        rounds.push({ slot: si, opt: opt, t: clamp(words[end].s, 0.5, len - 0.3) });
      });
      if (rounds.length < 4) throw new Error(sorry);
      if (rounds.length > 6) rounds.length = 6;
      // the slots that were kept, in the order they were kept (kept slots keep their place down the columns by that order)
      const order = rounds.map((r) => r.slot);
      const S = order.map((si) => slots[si]);
      S.forEach((s) => { if (s.options.length < 2) throw new Error("A slot needs at least two options to shuffle. Try again."); });
      const n = S.length;
      // the slots keep their own order down the columns (not the order they were kept in)
      const rank = order.map((si) => order.filter((x) => x < si).length), spots = positions(n), pos = rank.map((r) => spots[r]);
      await fontReady();

      // 3) when each round starts and settles: a round starts 0.4 s after the last keep; its options settle just before the creator keeps
      const s0 = Math.min(1.0, Math.max(0.3, rounds[0].t - 1.2));
      rounds.forEach((r, k) => {
        r.a = k === 0 ? s0 : rounds[k - 1].t + 0.4;
        r.settle = Math.min(r.a + (k === 0 ? SHUFFLE0 : SHUFFLE), r.t - 0.35);
        r.settle = Math.max(r.settle, r.a + 0.3);
        if (r.settle > r.t - 0.1) r.settle = Math.max(r.a + 0.1, r.t - 0.1);
      });
      const tf = rounds[n - 1].t;

      // 4) what each slot shows in each round: the others cycle; the kept slot shows its pick in the round it is kept
      const shown = (k, si) => {
        const s = S[si], pick = rounds[si].opt;
        if (k === si) return pick;
        const others = s.options.filter((o) => o !== pick);
        return others[(k + si) % others.length];
      };
      const flick = (k, si) => {
        const s = S[si], pick = rounds[si].opt, now = shown(k, si);
        const others = s.options.filter((o) => o !== now && o !== pick);
        return others.length ? others[(k + 2 * si + 1) % others.length] : null;
      };

      const texts = [], overlays = [], sfx = [];
      const add = (name, start, gain, why) => { if (ed.hasSound(name)) sfx.push({ name: name, start: Math.max(0, start), gain: gain, why: why }); };
      overlays.push({ canvas: shade(), start: 0, dur: len, x: 0.5, y: 0.15, scale: 1, name: "top shade" });

      // the title: its sub line for the first seconds; at the end it turns into "MY PERFECT ..."
      const topic = clean(A.topic, 14);
      const title = "BUILD YOUR PERFECT" + (topic ? " " + topic : ""), done = "MY PERFECT" + (topic ? " " + topic : "");
      const sub = clean(A.sub, 26) || "KEEP ONE THING EACH ROUND";
      const tz = fit(title, 76, FW - 120), dz = fit(done, 76, FW - 120);
      const titleEnd = Math.min(len, tf + 0.35);
      texts.push(base({ text: title, start: 0, dur: titleEnd, size: px(tz), x: 0.5, y: TITLE_Y / FH, strokeW: 0.08, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.3 }));
      if (len - titleEnd > 0.4) texts.push(base({ text: done, start: titleEnd, dur: len - titleEnd, size: px(dz), x: 0.5, y: TITLE_Y / FH, strokeW: 0.08, animIn: "fade", animInLen: 0.3 }));
      if (SUB_END < tf) texts.push(base({ text: sub, start: 0, dur: SUB_END, size: px(fit(sub, 40, FW - 160)), color: "#ebebeb", x: 0.5, y: SUB_Y / FH, strokeW: 0.1, animIn: "fade", animInLen: 0.2, animOut: "fade", animOutLen: 0.3 }));

      // one option of a slot: its picture and, under it, its name (no picture: a flat white card with the name)
      const item = (o, si, from, dur, extra, tag) => {
        if (dur < 0.08) return;
        const cx = pos[si][0] / FW, cy = pos[si][1];
        const anim = extra && extra.anim ? { animIn: extra.anim, animInLen: extra.animLen || 0.25 } : { animIn: null };
        const kf = extra && extra.kf;
        if (o.emoji) {
          texts.push(base(Object.assign({ text: o.emoji, start: from, dur: dur, size: px(EMOJI_PX), x: cx, y: (cy - 12) / FH, strokeW: 0 }, anim, kf ? { kf: kf } : {})));
          const nz = Math.min(NAME_PX, fit(o.name, NAME_PX, BOX + 40));
          texts.push(base(Object.assign({ text: o.name, start: from, dur: dur, size: px(nz), x: cx, y: (cy + NAME_DY) / FH, strokeW: 0.1 }, anim, kf ? { kf: kf } : {})));
        } else {
          const nz = Math.min(56, fit(o.name, 56, BOX - 30));
          texts.push(base(Object.assign({ text: o.name, start: from, dur: dur, size: px(nz), color: "#18181e", x: cx, y: cy / FH, strokeW: 0,
            boxOn: true, boxColor: "#ffffff", boxOpacity: 0.95, boxRadius: 0.3 }, anim, kf ? { kf: kf } : {})));
        }
      };

      // when slot si shows its flick and settles in round k (the slots settle a little one after the other)
      const when = (k, si) => {
        const r = rounds[k], d = STAGGER * (si - k);
        const st = Math.min(r.settle + d, r.t - 0.1);
        return { flick: Math.max(r.a + d, st - FLICK), st: st };
      };

      // the empty slots: a faint square and its label, until the first options come
      const g = ghost();
      S.forEach((s, si) => {
        const dur = Math.max(0.3, when(0, si).flick);
        const [x, y] = pos[si];
        overlays.push({ canvas: g, start: 0, dur: dur, x: x / FW, y: y / FH, scale: BOX / FW, name: s.label + " slot" });
        texts.push(base({ text: s.label, start: 0, dur: dur, size: px(LABEL_PX), x: x / FW, y: (y + NAME_DY) / FH, strokeW: 0.1 }));
      });

      // the rounds
      rounds.forEach((r, k) => {
        S.forEach((s, si) => {
          if (si < k) return;                               // already kept
          const w = when(k, si), fl = flick(k, si);
          if (fl && w.st - w.flick > 0.1) item(fl, si, w.flick, w.st - w.flick, { anim: "fade", animLen: 0.06 });
          if (si === k) {
            // the kept one stays to the end and pops on the word that keeps it
            const rel = Math.max(0.05, r.t - w.st);
            item(shown(k, si), si, w.st, len - w.st, { anim: "pop", animLen: 0.25,
              kf: { scale: [[0, 1, "linear"], [rel, 1, "linear"], [rel + 0.14, 1.22, "out"], [rel + 0.34, 1, "smooth"]] } });
          } else {
            // the others show until the next round's options come
            item(shown(k, si), si, w.st, when(k + 1, si).flick - w.st, { anim: "pop", animLen: 0.25 });
          }
        });
        add("pop", r.settle, 0.3, "round " + (k + 1) + ": the options settle");
        add("ding", r.t, 0.5, "keeps " + r.opt.name);
      });
      add("tada", tf + 0.1, 0.5, "the build is done");

      return {
        clip: {},
        texts: texts,
        overlays: overlays,
        sfx: sfx,
        captions: null,   // the design has none: the words on screen are the options
        summary: n + " kept: " + rounds.map((r, k) => S[k].label.toLowerCase() + " " + r.opt.name.toLowerCase()).join(", ")
      };
    }
  });
})();
