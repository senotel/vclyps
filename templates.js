/* ═══════════════════════════════════════════════════════════
   templates.js — video templates (ccl20 stage 1, 0.50.0)
   window.SenotelTemplates

   CapCut's Templates: "drop your photos and videos in, get this exact
   edit". Stage 1 of the plan, with no server and no money: an edit is
   saved as a template file (slots with their lengths and looks, the texts,
   stickers, effects, sounds, captions style and library music; never the
   person's own footage), kept on the device and shared as a file; a new
   project starts from it with your own clips.

     make(state, info) → template (plain JSON)
     build(template, media) → {clips, texts, effects, sfx, capOpts, music, vertical, aspect}
       media: [{id, type, duration}] in the order chosen; slots take them
       in turn (and round again if there are fewer than slots)
   ═══════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  const VERSION = 1;
  // what of a clip is its look (and so belongs to the template): never its footage, crop or analysis
  const LOOK = ["speed", "curve", "curvePreset", "filter", "filterAmt", "adj", "kb", "fit", "bg", "bgColor", "rot", "flipH", "flipV",
    "animIn", "animOut", "animLoop", "animInLen", "animOutLen", "animLoopSpeed", "tIn", "tDur", "tAudio", "retouch",
    "volume", "muted", "fadeIn", "fadeOut", "voice", "voiceAmt", "denoise", "cutout", "kf", "name"];
  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const pick = (o, keys) => { const r = {}; keys.forEach((k) => { if (o[k] !== undefined) r[k] = clone(o[k]); }); return r; };

  function make(st, info) {
    const disp = info.dispDur;
    const slots = st.clips.map((c) => {
      const look = pick(c, LOOK);
      if (c.mask && c.mask.shape && c.mask.shape !== "none") { look.mask = clone(c.mask); delete look.mask.track; }   // a tracked path belongs to that footage
      // a talking part stays one (0.106.1), so a talking edit saved as a template is still a talking template
      return { len: +disp(c).toFixed(3), kind: c.talk ? "talk" : info.kindOf(c) === "image" ? "image" : "video", look: look };
    });
    const strip = (x) => { const o = clone(x); delete o.id; delete o.track; return o; };
    const music = st.music && st.music.url && !/^blob:/.test(st.music.url) ? clone(st.music) : null;
    return {
      vclypsTemplate: VERSION,
      name: String(info.name || "Template").slice(0, 60),
      made: new Date().toISOString().slice(0, 10),
      app: info.app || "",
      mode: st.mode || "entertainment",
      vertical: !!st.vertical, aspect: st.aspect || null,
      slots: slots,
      texts: (st.texts || []).filter((t) => !t.cap).map(strip),
      effects: (st.effects || []).map(strip),
      sfx: (st.sfx || []).map(strip),
      capOpts: clone(st.capOpts || null),
      music: music,
      talk: st.clips.some((c) => c.talk) ? { minSpeech: +st.clips.reduce((a, c) => a + (c.talk ? disp(c) : 0), 0).toFixed(1) } : undefined,
      thumb: info.thumb || null
    };
  }

  function valid(t) {
    return !!(t && t.vclypsTemplate >= 1 && Array.isArray(t.slots) && t.slots.length && t.slots.every((s) => s && s.len > 0 && s.look));
  }

  // nextId: a function handing out ids, as the editor does
  /* Which footage goes in which slot (0.103.9). A slot with role "drop" (the payoff on the music's drop) takes the
     FIRST thing the person picked, so "pick your best one first" puts it there; the other slots take the rest in
     timeline order, and round again if there are fewer than slots (never the same one twice in a row when there
     are three or more). */
  function assign(t, n) {
    const order = t.slots.map((s, i) => i).sort((a, b) => (t.slots[b].role === "drop") - (t.slots[a].role === "drop"));
    const out = new Array(t.slots.length);
    const rest = n > 1 ? n - 1 : 1;
    let k = 0;
    order.forEach((i) => {
      if (t.slots[i].role === "drop") { out[i] = 0; return; }
      out[i] = n > 1 ? 1 + (k++ % rest) : 0;
    });
    return out;
  }
  /* Talking templates (0.106.1). A slot of kind "talk" is someone speaking to camera: the FIRST video picked is the
     talking one, and the talk slots read it in order, one after another, with its sound on, so what is said runs on
     from one talking part to the next. Every other slot is b-roll: the rest of the footage in turn, muted (the
     template's music plays there instead), each reuse of a clip reading a different moment of it. With only one
     video, the b-roll is cut from that same video, still muted.
     talkNeed(t): the seconds of talking footage the template uses (the sum of its talk slots). */
  function talkNeed(t) {
    return +t.slots.reduce((a, s) => a + (s.kind === "talk" ? s.len * (s.look && s.look.speed || 1) : 0), 0).toFixed(3);
  }
  function talkRule(t) {
    const need = talkNeed(t), min = t.talk && t.talk.minSpeech || need;
    return "This template needs a talking video first, at least " + min.toFixed(1) + " s long with you speaking the whole time (" +
      t.slots.filter((s) => s.kind === "talk").length + " talking parts, " + need.toFixed(1) + " s in all), then your b-roll";
  }
  /* 0.107.9 (owner, on Love me: "it's just cutting clips too short ... it looks really choppy and crappy"): a montage
     of 7-frame cuts only reads as a montage when every cut is a different shot. With a person's own few clips it
     cycled the same four shots every 0.23 s. Now a b-roll shot holds 2 to 4 of the template's cuts (fewer clips, longer
     holds): every cut still lands on one of the template's own cut points, so the music and the text stay on it.
       holdFor(nb): how many template cuts one b-roll shot lasts, for nb b-roll clips
       talkShots(t, nb): the template's slots grouped into shots [{ slots: [i...], len, kind }] */
  function holdFor(nb) { return nb >= 12 ? 2 : nb >= 6 ? 3 : 4; }
  function talkShots(t, nb) {
    const hold = holdFor(nb), out = [];
    let run = [];
    const flush = () => {
      for (let i = 0; i < run.length; i += hold) {
        const g = run.slice(i, i + hold);
        // a last piece of one cut joins the shot before it: no flash at the end of a montage
        if (g.length === 1 && hold > 1 && out.length && out[out.length - 1].kind !== "talk" && i > 0) out[out.length - 1].slots.push(g[0]);
        else out.push({ slots: g, kind: "broll" });
      }
      run = [];
    };
    t.slots.forEach((s, i) => {
      if (s.kind === "talk") { flush(); out.push({ slots: [i], kind: "talk" }); }
      else run.push(i);
    });
    flush();
    out.forEach((g) => { g.len = +g.slots.reduce((a, i) => a + t.slots[i].len, 0).toFixed(3); });
    return out;
  }
  function buildTalk(t, media, nextId) {
    const talk = media[0];
    if (!talk || talk.type !== "video") throw new Error(talkRule(t) + ". The first thing you picked is not a video");
    const need = talkNeed(t), lead = t.talk && t.talk.lead != null ? t.talk.lead : 0.2;
    if (talk.duration && talk.duration < need + lead - 0.05) {
      throw new Error(talkRule(t) + ". Your talking video is " + talk.duration.toFixed(1) + " s");
    }
    const broll = media.length > 1 ? media.slice(1) : [talk];
    const used = new Map();
    let cursor = lead, k = 0;
    const clips = talkShots(t, broll.length).map((g) => {
      const s = Object.assign({}, t.slots[g.slots[0]], { len: g.len });
      const look = clone(s.look);
      const sp = look.speed || 1, footage = s.len * sp;
      if (s.kind === "talk") {
        const inAt = +cursor.toFixed(3);
        cursor += footage;
        return Object.assign({ speed: 1, volume: 1, filter: "none", fadeIn: 0, fadeOut: 0 }, look,
          { id: nextId(), mediaId: talk.id, in: inAt, out: +(inAt + footage).toFixed(3), muted: false, talk: true });
      }
      const m = broll[k++ % broll.length];
      const n = used.get(m) || 0;
      used.set(m, n + 1);
      let inAt = 0, out = footage;
      if (m.type === "video" && m.duration) {
        if (m.duration < footage) { look.speed = Math.max(0.25, +(m.duration / s.len).toFixed(5)); out = m.duration; }
        else {
          // the first use reads the slot's own moment, every reuse a new one (golden-ratio steps never repeat)
          const from = ((s.from != null ? s.from : 0.35) + n * 0.618) % 1;
          inAt = +((m.duration - footage) * from).toFixed(3);
          out = inAt + footage;
        }
      }
      return Object.assign({ speed: 1, volume: 1, filter: "none", fadeIn: 0, fadeOut: 0 }, look,
        { id: nextId(), mediaId: m.id, in: inAt, out: Math.max(inAt + 0.2, out), muted: true });
    });
    // 0.106.3: a talking video filmed upright (a phone held the usual way) makes the whole edit upright, so the person
    // is never cropped to a band across their face; the texts keep their share of the frame's width
    const upright = !t.vertical && talk.w > 0 && talk.h > talk.w * 1.05;
    return { clips: clips, upright: upright, talk: { mediaId: talk.id, need: need, min: t.talk && t.talk.minSpeech || need, rule: talkRule(t) } };
  }

  /* After the talking video is transcribed (0.106.3, rewritten): a person does not talk in the template's lengths. A real
     take has breaths, restarts and long pauses, and more to say than the template has room for. So the talking parts are
     chosen, not read off in a row:
       - a talking SCENE is the talk slots that stand next to each other (the reference cuts between two cameras inside
         a scene), and it keeps its exact length on the timeline, so every cut after it still lands on the music;
       - each scene takes a run of the person's words that starts at the beginning of a sentence and ends at the end of
         one where it can (after a comma or a pause otherwise, in the middle of a phrase only as a last resort), the
         scenes in order and never the same words twice;
       - inside a scene every pause longer than 0.35 s is cut out (a jump cut, with the punch-in alternating across it,
         the way the reference changes camera), and the scene is played between 0.9x and 1.12x, pitch kept, so the words
         fill it exactly; a scene with too few words lets the take run on after the last word.
       clips: the edit's clips, changed in place (a scene's clips are replaced by its pieces); words: [{text, start, end}]
       in the talking video's seconds; duration: its length; nextId: hands out ids for the new pieces
     Returns { need, covered, missing, scenes }: seconds the talking scenes last, seconds of them that hold speech, how
     many scenes hold no word, and for each scene the words it says. */
  const PAUSE = 0.35, PUNCH = { s0: 1.18, s1: 1.18, x0: 0, x1: 0, y0: -0.03, y1: -0.03 };
  function fitTalk(clips, words, duration, nextId) {
    const ws = (words || []).filter((w) => w && w.end > w.start).slice().sort((a, b) => a.start - b.start);
    const dur = (c) => (c.out - c.in) / (c.speed || 1);
    // the scenes: runs of talk clips that stand next to each other
    const scenes = [];
    clips.forEach((c, i) => {
      if (!c.talk) return;
      const last = scenes[scenes.length - 1];
      if (last && last.to === i) { last.to = i + 1; last.len += dur(c); last.parts.push(c); }
      else scenes.push({ from: i, to: i + 1, len: dur(c), parts: [c] });
    });
    const need = +scenes.reduce((a, sc) => a + sc.len, 0).toFixed(3);
    const N = ws.length;
    if (!scenes.length) return { need: 0, covered: 0, missing: 0, scenes: [] };
    if (!N) return { need: need, covered: 0, missing: scenes.length, scenes: scenes.map(() => "") };

    // how good a place to cut is the gap BEFORE word i (i = N: after the last word): 0 a sentence, 1 a phrase, 2 mid-phrase
    const gapQ = (i) => {
      if (i <= 0 || i >= N) return 0;
      const prev = ws[i - 1], gap = ws[i].start - prev.end, txt = String(prev.text || "");
      if (/[.!?…]["')\]]?$/.test(txt) || gap >= 0.6) return 0;
      if (/[,;:—-]["')\]]?$/.test(txt) || gap >= 0.22) return 1;
      return 2;
    };
    const Q = []; for (let i = 0; i <= N; i++) Q.push(gapQ(i));
    const QCOST = [0, 0.7, 3];
    // seconds words a..b-1 take once the pauses are cut out (each piece keeps a little air around it)
    const tight = (a, b) => {
      let d = 0.2;
      for (let i = a; i < b; i++) {
        d += ws[i].end - ws[i].start;
        if (i + 1 < b) { const g = ws[i + 1].start - ws[i].end; d += g > PAUSE ? 0.16 : Math.max(0, g); }
      }
      return d;
    };
    const fitCost = (D, L) => {
      const r = D / L;
      if (r > 1.12) return Infinity;
      if (r >= 0.9) return Math.abs(r - 1) * 2;
      return 0.2 + (L - D / 0.9) * 0.8;   // too few words: the scene runs on after them
    };
    // best[k][p]: the least cost of filling scenes 0..k-1 with words before p
    const K = scenes.length;
    const best = [], from = [];
    for (let k = 0; k <= K; k++) { best.push(new Array(N + 1).fill(Infinity)); from.push(new Array(N + 1).fill(null)); }
    for (let p = 0; p <= N; p++) best[0][p] = (p ? ws[p - 1].end - ws[0].start : 0) * 0.12 + (p ? 0.2 : 0);   // the opening is the hook: starting later costs
    for (let k = 1; k <= K; k++) {
      const L = scenes[k - 1].len;
      // the cheapest way to have done k-1 scenes by word a (they may stop earlier: what lies between is left out)
      let run = Infinity, runAt = -1;
      const upTo = [], upAt = [];
      for (let a = 0; a <= N; a++) {
        if (k === 1) { upTo.push(best[0][a]); upAt.push(a); continue; }   // the first scene pays for what it skips
        if (best[k - 1][a] < run) { run = best[k - 1][a]; runAt = a; }
        upTo.push(run); upAt.push(runAt);
      }
      for (let a = 0; a < N; a++) {
        if (upTo[a] === Infinity) continue;
        for (let b = a + 1; b <= N; b++) {
          const D = tight(a, b);
          if (D > L * 1.12) break;
          const c = upTo[a] + QCOST[Q[a]] + QCOST[Q[b]] + fitCost(D, L) + (k === K ? (ws[N - 1].end - ws[b - 1].end) * 0.06 : 0);   // and the ending is the point: stopping before it costs
          if (c < best[k][b]) { best[k][b] = c; from[k][b] = { a: a, prev: upAt[a] }; }
        }
      }
    }
    let end = -1, cost = Infinity;
    for (let p = 0; p <= N; p++) if (best[K][p] < cost) { cost = best[K][p]; end = p; }
    const runs = [];
    if (end >= 0) for (let k = K, p = end; k >= 1; k--) { const f = from[k][p]; runs.unshift([f.a, p]); p = f.prev; }
    else {
      // not enough words for every scene: the scenes take what there is, in order, the rest stay empty
      let a = 0;
      scenes.forEach((sc) => { let b = a; while (b < N && tight(a, b + 1) <= sc.len * 1.12) b++; runs.push([a, b]); a = b; });
    }

    let covered = 0, missing = 0;
    const said = [];
    const id = nextId || (() => undefined);
    // from the last scene back, so the indexes of the earlier ones stay true
    for (let k = K - 1; k >= 0; k--) {
      const sc = scenes[k], a = runs[k][0], b = runs[k][1], L = sc.len;
      said[k] = ws.slice(a, b).map((w) => w.text || "").join(" ");
      if (b <= a) { missing++; continue; }
      // the pieces: the run, split at every pause
      const pieces = [];
      let s0 = a;
      for (let i = a; i < b; i++) {
        if (i + 1 === b || ws[i + 1].start - ws[i].end > PAUSE) { pieces.push([s0, i + 1]); s0 = i + 1; }
      }
      const lo = a > 0 ? ws[a - 1].end : 0, hi = b < N ? ws[b].start : (duration || ws[N - 1].end + 0.5);
      let src = pieces.map((pc, j) => {
        const first = ws[pc[0]], lastW = ws[pc[1] - 1];
        const before = j ? ws[pc[0] - 1].end : lo, after = j + 1 < pieces.length ? ws[pc[1]].start : hi;
        return [Math.max(first.start - 0.08, (before + first.start) / 2, 0), Math.min(lastW.end + 0.08, (lastW.end + after) / 2)];
      });
      let S0 = src.reduce((x, p) => x + (p[1] - p[0]), 0);
      const speed = Math.max(0.9, Math.min(1.12, +(S0 / L).toFixed(3)));
      // what the scene still has room for (or has too much of) goes on the end of the last piece
      const lastP = src[src.length - 1];
      lastP[1] += L * speed - S0;
      if (duration) lastP[1] = Math.min(lastP[1], duration);
      if (lastP[1] < lastP[0] + 0.1) lastP[1] = lastP[0] + 0.1;
      S0 = src.reduce((x, p) => x + (p[1] - p[0]), 0);
      if (S0 < L * speed - 1e-6) src[0][0] = Math.max(0, src[0][0] - (L * speed - S0));   // the video ended: start earlier instead
      // one piece where the template has a camera change: cut it there too, on the nearest gap between words
      const looks = sc.parts.map((c) => c);
      if (src.length === 1 && sc.parts.length > 1) {
        const at = src[0][0] + dur(sc.parts[0]) * speed;
        let cut = at, bestD = 0.45;
        for (let i = a; i + 1 < b; i++) { const g = (ws[i].end + ws[i + 1].start) / 2, d = Math.abs(g - at); if (d < bestD) { bestD = d; cut = g; } }
        if (cut > src[0][0] + 0.3 && cut < src[0][1] - 0.3) src = [[src[0][0], cut], [cut, src[0][1]]];
      }
      const plain = looks[0], punch = looks.find((c) => c.kb && (c.kb.s0 > 1.01 || c.kb.s1 > 1.01));
      const made = src.map((p, j) => {
        const base = Object.assign({}, plain);
        delete base.kb;
        if (j % 2) base.kb = JSON.parse(JSON.stringify(punch ? punch.kb : PUNCH));
        const c = Object.assign(base, { in: +p[0].toFixed(4), out: +p[1].toFixed(4), speed: speed, talk: true, muted: false });
        if (j) c.id = id();
        return c;
      });
      // the scene keeps its length to the millisecond
      const got = made.reduce((x, c) => x + dur(c), 0);
      made[made.length - 1].out = +(made[made.length - 1].out + (L - got) * speed).toFixed(4);
      clips.splice(sc.from, sc.to - sc.from, ...made);
      ws.slice(a, b).forEach((w) => { covered += (w.end - w.start) / speed; });
    }
    return { need: need, covered: +covered.toFixed(3), missing: missing, scenes: said };
  }

  function build(t, media, nextId) {
    if (!valid(t)) throw new Error("not a Ethlenos template");
    if (!media.length) throw new Error("no footage");
    if (t.slots.some((s) => s.kind === "talk")) {
      const b = buildTalk(t, media, nextId);
      const ids = (list) => (list || []).map((x) => Object.assign(clone(x), { id: nextId() }));
      const texts = ids(t.texts);
      if (b.upright) {
        // a text's size is a share of the frame's height, and upright the frame is 3.16 times as tall for its width: 0.42 keeps the lyric a little wider than in the landscape frame, as upright edits do
        const k = 0.42, small = (x) => { if (x && x.size) x.size = +(x.size * k).toFixed(2); };
        texts.forEach((x) => { small(x); if (x.flicker && x.flicker.looks) x.flicker.looks.forEach(small); });
      }
      return {
        clips: b.clips, talk: b.talk, texts: texts, effects: ids(t.effects), sfx: ids(t.sfx),
        // upright, a caption has half the width: fewer words at a time, a little smaller, so every caption is the same size
        capOpts: b.upright && t.capOpts ? Object.assign(clone(t.capOpts), { words: Math.min(3, t.capOpts.words || 3), scale: 0.8 }) : clone(t.capOpts),
        music: clone(t.music), vertical: b.upright || !!t.vertical, aspect: b.upright ? "9:16" : t.aspect || null,
        mode: t.mode || "entertainment"
      };
    }
    // 0.106.4: a hidden slot (it sits under a title card) shows nothing, so it takes no pick of its own: it holds the next slot's footage
    let turnOf = 0;
    const pickFor = t.slots.some((s) => s.role === "drop") ? assign(t, media.length) : t.slots.map((s) => (s.hidden ? turnOf : turnOf++) % media.length);
    const used = new Map();
    const clips = t.slots.map((s, i) => {
      const m = media[pickFor[i]];
      // how often this footage has been shown already (a hidden clip shows nothing, so it does not count)
      const seen = used.get(m) || 0;
      if (!s.hidden) used.set(m, seen + 1);
      const look = clone(s.look);
      // 0.106.4: a slot may turn landscape footage on its side to fill an upright frame (turn: 90 or 270), as the
      // sideways film edits do; footage that is already upright stays as it is
      if (s.turn && m.w > 0 && m.h > 0 && m.w > m.h * 1.05) look.rot = s.turn;
      const sp = look.curve ? 1 : look.speed || 1;
      // the slot's length on the timeline, as much as the footage has (a photo holds as long as it is asked)
      let footage = s.len * sp;
      if (look.curve) footage = s.len;   // a curve keeps the clip's length (its presets do), so footage = length
      let inAt = 0, out = footage;
      if (m.type === "video" && m.duration) {
        if (m.duration < footage) {
          // too short for its slot: slowed down to fill it, so every later cut still lands on its beat
          if (!look.curve) look.speed = Math.max(0.25, +(m.duration / s.len).toFixed(5));
          out = m.duration;
        } else {
          // 0.104.0: a slot may name where in the footage it reads from (from: 0 = the start, 1 = the end), so one video
          // can fill several moments of a one-clip template; otherwise the opening second (the camera settling) is skipped
          // 0.107.0: footage used again (fewer clips picked than the template has) reads a new moment each time, so
          // two cuts never show the same seconds (golden-ratio steps never repeat); a slot that names its moment keeps it
          const from = s.from != null ? s.from : (0.35 + seen * 0.618) % 1;
          inAt = +((m.duration - footage) * Math.max(0, Math.min(1, from))).toFixed(3);
          out = inAt + footage;
        }
      }
      return Object.assign({ speed: 1, volume: 1, muted: false, filter: "none", fadeIn: 0, fadeOut: 0 }, look,
        { id: nextId(), mediaId: m.id, in: inAt, out: Math.max(inAt + 0.2, out) });
    });
    const ids = (list) => (list || []).map((x) => Object.assign(clone(x), { id: nextId() }));
    return {
      clips: clips, texts: ids(t.texts), effects: ids(t.effects), sfx: ids(t.sfx),
      capOpts: clone(t.capOpts), music: clone(t.music), vertical: !!t.vertical, aspect: t.aspect || null, mode: t.mode || "entertainment"
    };
  }

  /* The picker's spots (0.107.0): what a person is asked to choose, in the order build() reads the footage. Spot i
     is the i-th thing picked; it says where that footage lands: how many of the template's clips it fills (uses), how
     long they are together on the timeline (len), where the first one starts (at), the longest piece of footage one
     of them reads (need: a video shorter than that is slowed down to fit), and its role: "talk" (the talking video,
     with min = the seconds of speech it must hold), "broll", "drop" (the payoff on the music's drop) or null.
       max: the most things the template takes (the library's media.max); fewer than its clips means footage is reused */
  function spots(t, max) {
    if (!valid(t)) return [];
    const talk = t.slots.some((s) => s.kind === "talk");
    let n, pickFor;
    if (talk) {
      const br = t.slots.filter((s) => s.kind !== "talk").length;
      n = Math.max(1, Math.min(max > 0 ? max : br + 1, br + 1));
      // the b-roll is read in shots (talkShots), so a spot's uses and length are counted in shots
      const shots = talkShots(t, Math.max(1, n - 1));
      let k = 0;
      const tt = { slots: shots.map((g) => Object.assign({}, t.slots[g.slots[0]], { len: g.len })) };
      const spotsOut = [];
      for (let i = 0; i < n; i++) spotsOut.push({ index: i, role: null, uses: 0, len: 0, at: null, need: 0 });
      let acc = 0;
      tt.slots.forEach((s) => {
        const sp = spotsOut[s.kind === "talk" || n < 2 ? 0 : 1 + (k++ % (n - 1))];
        sp.uses++; sp.len += s.len;
        if (sp.at == null) sp.at = acc;
        if (s.kind !== "talk") sp.need = Math.max(sp.need, s.len * (s.look.speed || 1));
        if (s.kind === "talk") sp.role = "talk"; else if (!sp.role) sp.role = "broll";
        acc += s.len;
      });
      spotsOut.forEach((sp) => {
        sp.len = +sp.len.toFixed(3); sp.at = +(sp.at || 0).toFixed(3); sp.need = +sp.need.toFixed(3);
        if (sp.role === "talk") { sp.need = +(talkNeed(t) + (t.talk && t.talk.lead != null ? t.talk.lead : 0.2)).toFixed(3); sp.min = t.talk && t.talk.minSpeech || talkNeed(t); }
      });
      return spotsOut;
    } else {
      const vis = t.slots.filter((s) => !s.hidden).length;
      n = Math.max(1, Math.min(max > 0 ? max : vis, vis));
      let turnOf = 0;
      pickFor = t.slots.some((s) => s.role === "drop") ? assign(t, n) : t.slots.map((s) => (s.hidden ? turnOf : turnOf++) % n);
    }
    const out = [];
    for (let i = 0; i < n; i++) out.push({ index: i, role: null, uses: 0, len: 0, at: null, need: 0 });
    let acc = 0;
    t.slots.forEach((s, i) => {
      const sp = out[pickFor[i]];
      if (!s.hidden) {
        sp.uses++; sp.len += s.len;
        if (sp.at == null) sp.at = acc;
        if (s.kind !== "talk") sp.need = Math.max(sp.need, s.len * (s.look.curve ? 1 : s.look.speed || 1));
      }
      if (s.kind === "talk") sp.role = "talk";
      else if (s.role === "drop") sp.role = "drop";
      else if (talk && !sp.role) sp.role = "broll";
      acc += s.len;
    });
    out.forEach((sp) => {
      sp.len = +sp.len.toFixed(3); sp.at = +(sp.at || 0).toFixed(3); sp.need = +sp.need.toFixed(3);
      if (sp.role === "talk") { sp.need = +(talkNeed(t) + (t.talk && t.talk.lead != null ? t.talk.lead : 0.2)).toFixed(3); sp.min = t.talk && t.talk.minSpeech || talkNeed(t); }
    });
    return out;
  }

  /* The library's templates are stored compressed (gzip, a 3 KB recipe is about 1 KB) and unpacked only when one
     is opened (0.103.9). */
  async function load(url) {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error("template not found");
    let text;
    if (/\.gz$/.test(url) && typeof DecompressionStream !== "undefined") {
      text = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).text();
    } else text = await res.text();
    const t = JSON.parse(text);
    if (!valid(t)) throw new Error("not a Ethlenos template");
    return t;
  }

  /* Beat-fit (0.105.1): a library template knows its own beat (t.beat, seconds) and where its drop is (t.drop).
     refit() re-times the whole template to another piece of music, so a person can use their own sound: every
     length and time is scaled by the new beat over the old one (the new beat doubled or halved when that keeps the
     template nearer its own length), so every cut, text and effect still lands on a beat. Short accents (0.35 s or
     less: flashes, hits, shakes, pops) keep their own length, they are not stretched.
       to: { period: seconds per beat of the new music, dropAt: where its drop is (optional), music: its music object }
     Returns a new template; music.offset says where in the new music the template starts, so the two drops meet. */
  function refit(t, to) {
    if (!valid(t) || !(t.beat > 0) || !to || !(to.period > 0)) return t;
    let p = to.period;
    while (p < t.beat / 1.42) p *= 2;
    while (p > t.beat * 1.42) p /= 2;
    const k = p / t.beat, r = (x) => +(x * k).toFixed(3);
    const o = clone(t);
    o.beat = +p.toFixed(4);
    o.bpm = +(60 / p).toFixed(1);
    if (o.length != null) o.length = r(o.length);
    if (o.drop != null) o.drop = r(o.drop);
    o.slots.forEach((s) => {
      s.len = r(s.len);
      ["tDur", "fadeIn", "fadeOut"].forEach((key) => { if (s.look[key] > 0.35) s.look[key] = r(s.look[key]); });
    });
    const timed = (x) => { x.start = r(x.start || 0); if (x.dur > 0.35) x.dur = r(x.dur); };
    (o.texts || []).forEach(timed); (o.effects || []).forEach(timed);
    (o.sfx || []).forEach((x) => { if (x.start != null) x.start = r(x.start); if (x.t != null) x.t = r(x.t); });
    if (to.music) {
      o.music = clone(to.music);
      // start the new music so its drop meets the template's; never before the music begins
      let off = to.dropAt != null && o.drop != null ? to.dropAt - o.drop : 0;
      while (off < 0) off += p * 4;
      o.music.offset = +off.toFixed(3);
    }
    return o;
  }

  global.SenotelTemplates = { VERSION: VERSION, LOOK: LOOK, make: make, build: build, valid: valid, load: load, refit: refit, talkShots: talkShots, holdFor: holdFor,
    talkNeed: talkNeed, talkRule: talkRule, fitTalk: fitTalk, spots: spots };
})(typeof window !== "undefined" ? window : globalThis);
