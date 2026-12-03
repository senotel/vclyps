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
    const clips = t.slots.map((s) => {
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
        if (m.duration < footage) { look.speed = Math.max(0.25, +(m.duration / s.len).toFixed(3)); out = m.duration; }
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
    return { clips: clips, talk: { mediaId: talk.id, need: need, min: t.talk && t.talk.minSpeech || need, rule: talkRule(t) } };
  }

  /* After the talking video is transcribed: each talk part is moved to the earliest place, from just before the next
     word on, where neither its start nor its fixed-length end falls inside a word (and with no more than 0.35 s of
     silence before the talking begins). The parts stay in order and never overlap, so nothing is said twice.
       clips: the edit's clips (talk parts have talk: true); words: [{start, end}] in the talking video's seconds
     Returns { need, covered, missing }: seconds the talk parts last, seconds of them that hold speech, and how many
     talk parts have no word in them at all (the video ran out of talking). */
  function fitTalk(clips, words, duration) {
    const ws = (words || []).filter((w) => w && w.end > w.start).slice().sort((a, b) => a.start - b.start);
    const parts = clips.filter((c) => c.talk);
    let cursor = 0, need = 0, covered = 0, missing = 0;
    parts.forEach((c) => {
      const L = c.out - c.in;
      need += L / (c.speed || 1);
      if (!ws.length) return;
      const first = ws.find((w) => w.start >= cursor - 0.01);
      let inAt = first ? Math.max(cursor, first.start - 0.12) : cursor;
      if (first) {
        // the earliest start, from a little before the first word on, where neither the start nor the end of the
        // part falls inside a word, and that has no more than 0.35 s of silence before the talking begins
        const inside = (y) => ws.some((w) => y > w.start + 0.02 && y < w.end - 0.02);
        const lo = Math.max(cursor, first.start - 0.12), hi = first.start + 3;
        for (let x = lo; x <= hi; x += 0.01) {
          const next = ws.find((w) => w.end > x + 0.02);
          if (!next || next.start - x > 0.35) continue;
          if (!inside(x) && !inside(x + L)) { inAt = x; break; }
        }
      }
      if (duration) inAt = Math.max(0, Math.min(inAt, duration - L));
      c.in = +inAt.toFixed(3);
      c.out = +(inAt + L).toFixed(3);
      cursor = c.out;
      let said = 0;
      ws.forEach((w) => { said += Math.max(0, Math.min(w.end, c.out) - Math.max(w.start, c.in)); });
      if (!said) missing++;
      covered += said / (c.speed || 1);
    });
    return { need: +need.toFixed(3), covered: +covered.toFixed(3), missing: missing };
  }

  function build(t, media, nextId) {
    if (!valid(t)) throw new Error("not a Ethlenos template");
    if (!media.length) throw new Error("no footage");
    if (t.slots.some((s) => s.kind === "talk")) {
      const b = buildTalk(t, media, nextId);
      const ids = (list) => (list || []).map((x) => Object.assign(clone(x), { id: nextId() }));
      return {
        clips: b.clips, talk: b.talk, texts: ids(t.texts), effects: ids(t.effects), sfx: ids(t.sfx),
        capOpts: clone(t.capOpts), music: clone(t.music), vertical: !!t.vertical, aspect: t.aspect || null, mode: t.mode || "entertainment"
      };
    }
    const pickFor = t.slots.some((s) => s.role === "drop") ? assign(t, media.length) : t.slots.map((s, i) => i % media.length);
    const clips = t.slots.map((s, i) => {
      const m = media[pickFor[i]];
      const look = clone(s.look);
      const sp = look.curve ? 1 : look.speed || 1;
      // the slot's length on the timeline, as much as the footage has (a photo holds as long as it is asked)
      let footage = s.len * sp;
      if (look.curve) footage = s.len;   // a curve keeps the clip's length (its presets do), so footage = length
      let inAt = 0, out = footage;
      if (m.type === "video" && m.duration) {
        if (m.duration < footage) {
          // too short for its slot: slowed down to fill it, so every later cut still lands on its beat
          if (!look.curve) look.speed = Math.max(0.25, +(m.duration / s.len).toFixed(3));
          out = m.duration;
        } else {
          // 0.104.0: a slot may name where in the footage it reads from (from: 0 = the start, 1 = the end), so one video
          // can fill several moments of a one-clip template; otherwise the opening second (the camera settling) is skipped
          const from = s.from != null ? s.from : 0.35;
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

  global.SenotelTemplates = { VERSION: VERSION, LOOK: LOOK, make: make, build: build, valid: valid, load: load, refit: refit,
    talkNeed: talkNeed, talkRule: talkRule, fitTalk: fitTalk };
})(typeof window !== "undefined" ? window : globalThis);
