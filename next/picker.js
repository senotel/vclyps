/* ═══════════════════════════════════════════════════════════
   picker.js: the template picker (0.107.0)
   window.EthPick.open({ name, spots, kinds, onDone(files, order), onMore })

   Owner (2026-12-04): choosing footage for a template should be like CapCut: you see how long each
   spot is and which clip goes where, in a gallery that is plainly this app's own.

   A web page cannot read the phone's gallery by itself: only the system's picker can hand files over.
   So the gallery here is the app's own shelf: one tap opens the phone's gallery (many at once), and
   what was chosen lands on the shelf with its length on it and stays there for the whole visit. From
   the shelf each clip is placed in a numbered spot; every spot says how long it plays.

     spots: SenotelTemplates.spots(recipe, max): [{ index, role, uses, len, at, need, min }]
     onDone(files, order): files = the distinct files used, order[i] = which of them stands in spot i
       (a spot left empty takes the picked ones in turn)
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const secs = (s) => (s >= 60 ? Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0") : s >= 10 ? Math.round(s) + "s" : (Math.round(s * 10) / 10).toFixed(1) + "s");
  const clock = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

  const CSS = `
  .pk{position:fixed;inset:0;z-index:1600;display:flex;flex-direction:column;background:var(--f-bg,#0e0d0c);color:var(--f-ink,#f2efe8);
    font-family:inherit;opacity:0;transform:translateY(16px);transition:opacity 220ms ease,transform 320ms cubic-bezier(0.2,0,0,1)}
  .pk.in{opacity:1;transform:none}
  .pk-top{flex:0 0 auto;display:grid;grid-template-columns:44px 1fr 44px;align-items:center;gap:8px;padding:max(8px,env(safe-area-inset-top)) 12px 6px}
  .pk-x{width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:22px;background:var(--f-s1,#171614);color:inherit;cursor:pointer;transition:scale 240ms cubic-bezier(0.34,1.56,0.64,1)}
  .pk-x:active{scale:0.92}
  .pk-title{min-width:0;text-align:center}
  .pk-title b{display:block;font-size:17px;font-weight:600;letter-spacing:-0.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pk-title span{display:block;font-size:13px;color:var(--f-t2,#7d786f)}
  .pk-seg{flex:0 0 auto;display:flex;align-self:center;gap:2px;margin:6px 0 10px;padding:2px;border-radius:11px;background:var(--f-s2,#201e1b)}
  .pk-seg button{min-width:84px;height:44px;padding:0 14px;border:0;border-radius:9px;background:transparent;color:var(--f-t1,#aaa59b);font:inherit;font-size:14px;font-weight:600;cursor:pointer;transition:background 160ms ease,color 160ms ease}
  .pk-seg button[aria-pressed="true"]{background:var(--f-bg,#0e0d0c);color:var(--f-ink,#f2efe8);box-shadow:0 1px 3px rgba(0,0,0,0.18)}
  .pk-shelf{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 2px 16px}
  .pk-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}
  @media (min-width:560px){.pk-grid{grid-template-columns:repeat(4,1fr)}}
  @media (min-width:900px){.pk-grid{grid-template-columns:repeat(6,1fr)}.pk-shelf{padding:0 24px 16px}}
  .pk-tile{position:relative;aspect-ratio:1;padding:0;border:0;overflow:hidden;background:var(--f-s1,#171614);color:inherit;cursor:pointer;font:inherit;transition:scale 260ms cubic-bezier(0.34,1.56,0.64,1),opacity 160ms ease}
  .pk-tile:active{scale:0.96}
  .pk-tile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
  .pk-tile.is-off{opacity:0.32}
  .pk-len{position:absolute;right:6px;bottom:6px;padding:2px 6px;border-radius:6px;background:rgba(0,0,0,0.6);color:#fff;font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
  .pk-nums{position:absolute;left:6px;top:6px;display:flex;gap:3px;flex-wrap:wrap;max-width:calc(100% - 12px)}
  .pk-nums i{min-width:22px;height:22px;padding:0 6px;display:grid;place-items:center;border-radius:11px;background:var(--f-acc,#dc143c);color:#fff;font-style:normal;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
  .pk-tile.is-used::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 3px var(--f-acc,#dc143c);pointer-events:none}
  .pk-add{display:grid;place-items:center;align-content:center;gap:6px;font-size:13px;font-weight:600;color:var(--f-t1,#aaa59b)}
  .pk-add svg{width:28px;height:28px}
  .pk-wait{position:absolute;inset:0;display:grid;place-items:center;color:var(--f-t2,#7d786f)}
  .pk-wait svg{width:26px;height:26px}
  .pk-empty{height:100%;min-height:260px;display:grid;place-items:center;align-content:center;gap:14px;padding:24px;text-align:center}
  .pk-empty h3{margin:0;font-size:22px;font-weight:600;letter-spacing:-0.02em}
  .pk-empty p{margin:0;max-width:300px;font-size:15px;line-height:1.45;color:var(--f-t2,#7d786f)}
  .pk-open{height:52px;padding:0 28px;border:0;border-radius:26px;background:var(--f-acc,#dc143c);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer;transition:scale 260ms cubic-bezier(0.34,1.56,0.64,1)}
  .pk-open:active{scale:0.96}
  .pk-other{min-height:44px;padding:0 14px;border:0;background:transparent;color:var(--f-t1,#aaa59b);font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
  .pk-tray{flex:0 0 auto;padding:10px 0 max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--f-hair,#2b2925);background:var(--f-bg,#0e0d0c)}
  @supports ((backdrop-filter:blur(20px)) or (-webkit-backdrop-filter:blur(20px))){.pk-tray{background:color-mix(in srgb,var(--f-bg,#0e0d0c) 78%,transparent);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px)}}
  .pk-say{display:flex;align-items:center;gap:12px;padding:0 16px 10px}
  .pk-say p{flex:1 1 auto;min-width:0;margin:0;font-size:14px;line-height:1.35;color:var(--f-t1,#aaa59b)}
  .pk-say p b{color:var(--f-ink,#f2efe8);font-weight:600}
  .pk-say p.is-warn{color:var(--f-acc,#dc143c)}
  .pk-next{flex:0 0 auto;height:44px;min-width:96px;padding:0 20px;border:0;border-radius:22px;background:var(--f-acc,#dc143c);color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:scale 260ms cubic-bezier(0.34,1.56,0.64,1),opacity 160ms ease}
  .pk-next:active{scale:0.96}
  .pk-next:disabled{opacity:0.35;cursor:default;scale:1}
  .pk-spots{display:flex;gap:8px;overflow-x:auto;padding:4px 16px 2px;scrollbar-width:none;scroll-padding:0 16px}
  .pk-spots::-webkit-scrollbar{display:none}
  .pk-spot{position:relative;flex:0 0 auto;width:68px;padding:0;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;text-align:center}
  .pk-spot.is-wide{width:104px}
  .pk-box{position:relative;display:block;height:68px;border-radius:12px;overflow:hidden;background:var(--f-s1,#171614);box-shadow:inset 0 0 0 1.5px var(--f-hair2,#4a4640);transition:box-shadow 160ms ease,scale 260ms cubic-bezier(0.34,1.56,0.64,1)}
  .pk-spot.is-next .pk-box{box-shadow:inset 0 0 0 2.5px var(--f-acc,#dc143c)}
  .pk-spot.is-full .pk-box{box-shadow:none}
  .pk-spot.pop .pk-box{scale:1.08}
  .pk-box img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .pk-no{position:absolute;inset:0;display:grid;place-items:center;font-size:17px;font-weight:600;color:var(--f-t2,#7d786f);font-variant-numeric:tabular-nums}
  .pk-spot.is-full .pk-no{inset:auto auto 4px 4px;width:20px;height:20px;border-radius:10px;background:rgba(0,0,0,0.6);color:#fff;font-size:11px}
  .pk-rm{position:absolute;right:-6px;top:-6px;width:44px;height:44px;display:none;place-items:start end;padding:8px;border:0;background:transparent;cursor:pointer}
  .pk-rm::after{content:"";width:20px;height:20px;border-radius:10px;background:var(--f-ink,#f2efe8) center/10px no-repeat;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 2l6 6M8 2L2 8' stroke='%23777' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E")}
  .pk-spot.is-full .pk-rm{display:grid}
  .pk-what{display:block;margin-top:5px;font-size:12px;font-weight:600;line-height:1.2;color:var(--f-t1,#aaa59b);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pk-what small{display:block;font-size:11px;font-weight:500;color:var(--f-t2,#7d786f)}
  .pk-fly{position:fixed;z-index:1700;border-radius:10px;object-fit:cover;pointer-events:none;will-change:transform,opacity}
  .pk :focus-visible{outline:2px solid var(--f-acc,#dc143c);outline-offset:2px}
  @media (prefers-reduced-motion:reduce){.pk,.pk-tile,.pk-box,.pk-next,.pk-open,.pk-x{transition:none}.pk{transform:none}}
  `;
  const ICON = {
    x: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/></svg>'
  };

  // the shelf: what the person has brought in during this visit (kept between templates)
  const shelf = [];   // { id, file, kind, url, thumb, duration, w, h, ready }
  let seq = 1, root = null, st = null;
  const kindOf = (f) => (/^video\//.test(f.type) || /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(f.name || "") ? "video" : /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name || "") ? "image" : null);
  const same = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

  // one video at a time gives up its length and a small still (a phone opens only a few videos at once)
  const queue = [];
  let busy = false;
  function probe() {
    if (busy) return;
    const it = queue.shift();
    if (!it) return;
    busy = true;
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto";
    let done = false;
    const end = () => {
      if (done) return; done = true;
      clearTimeout(timer);
      it.ready = true;
      try { v.removeAttribute("src"); v.load(); } catch (e) {}
      busy = false;
      // now that its length is known: a talking video that is too short leaves its spot, and the person is told why
      let why = null;
      if (st) st.fill.forEach((id, i) => { if (id === it.id && st.spots[i].role === "talk") { const ok = fits(it, i); if (ok !== true) { st.fill[i] = null; why = ok; } } });
      paintTile(it); paintSpots(); if (st) { paintMarks(); if (why) st.warn = why; say(st.warn); }
      probe();
    };
    const timer = setTimeout(end, 6000);
    v.onloadedmetadata = () => {
      it.duration = isFinite(v.duration) ? v.duration : 0; it.w = v.videoWidth; it.h = v.videoHeight;
      try { v.currentTime = Math.min(0.2, (it.duration || 1) / 2); } catch (e) { end(); }
    };
    v.onseeked = () => {
      try {
        const side = 240, k = side / Math.min(v.videoWidth, v.videoHeight);
        const cv = document.createElement("canvas");
        cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
        cv.getContext("2d").drawImage(v, 0, 0, cv.width, cv.height);
        it.thumb = cv.toDataURL("image/jpeg", 0.72);
      } catch (e) {}
      end();
    };
    v.onerror = end;
    v.src = it.url;
  }
  function take(files) {
    let n = 0;
    (files || []).forEach((f) => {
      const kind = kindOf(f);
      if (!kind || shelf.some((x) => same(x.file, f))) return;
      const it = { id: seq++, file: f, kind: kind, url: URL.createObjectURL(f), thumb: null, duration: 0, w: 0, h: 0, ready: kind === "image" };
      if (kind === "image") it.thumb = it.url; else queue.push(it);
      shelf.unshift(it); n++;
    });
    probe();
    return n;
  }
  function gallery() {
    const i = document.createElement("input");
    i.type = "file"; i.multiple = true; i.hidden = true;
    i.accept = st && st.only === "video" ? "video/*" : "image/*,video/*";
    i.addEventListener("change", () => { const fs = Array.from(i.files || []); i.remove(); bring(fs); });
    document.body.appendChild(i);
    i.click();   // inside the tap, which browsers require
  }
  // new footage arrives: it goes on the shelf and, the first time, straight into the empty spots in order
  function bring(files) {
    const before = shelf.length;
    take(files);
    const fresh = shelf.slice(0, shelf.length - before).reverse();
    if (!st) return;
    paintShelf();
    if (!st.touched) fresh.forEach((it) => { const i = nextEmpty(); if (i >= 0 && fits(it, i) === true) st.fill[i] = it.id; });
    paintSpots(); paintMarks(); say();
  }

  const byId = (id) => shelf.find((x) => x.id === id);
  const nextEmpty = () => { for (let i = 0; i < st.spots.length; i++) if (st.fill[i] == null) return i; return -1; };
  const target = () => (st.aim != null && st.aim < st.spots.length ? st.aim : nextEmpty());
  // may this clip stand in that spot? true, or the words why not
  function fits(it, i) {
    const sp = st.spots[i];
    if (st.only === "video" && it.kind !== "video") return "This template is made for videos";
    if (sp.role === "talk") {
      if (it.kind !== "video") return "The talking spot needs a video of you speaking";
      if (it.ready && it.duration && it.duration < sp.need - 0.05) return "The talking video must be at least " + Math.ceil(sp.need) + " s long. This one is " + secs(it.duration);
    }
    return true;
  }
  function spotWords(sp) {
    if (sp.role === "talk") return ["Talking", "at least " + Math.ceil(sp.min || sp.need) + "s"];
    const len = secs(sp.len);
    if (sp.role === "drop") return [len, "the drop"];
    if (sp.role === "broll") return [len, sp.uses > 1 ? "b-roll, " + sp.uses + " cuts" : "b-roll"];
    return [len, sp.uses > 1 ? sp.uses + " cuts" : "at " + clock(sp.at)];
  }

  function paintShelf() {
    const box = root.querySelector(".pk-shelf");
    const list = shelf.filter((x) => st.filter === "all" || x.kind === st.filter);
    if (!shelf.length) {
      box.innerHTML = `<div class="pk-empty"><h3>Your clips go here</h3>
        <p>Open your gallery and choose everything you might use. Then put each one in its spot below.</p>
        <button type="button" class="pk-open" data-pk="gallery">Open gallery</button>
        ${st.onMore ? '<button type="button" class="pk-other" data-pk="more">Camera, files and cloud</button>' : ""}</div>`;
      return;
    }
    box.innerHTML = `<div class="pk-grid"><button type="button" class="pk-tile pk-add" data-pk="gallery" aria-label="Add more from your gallery">${ICON.plus}<span>Add</span></button>` +
      list.map((it) => `<button type="button" class="pk-tile" data-id="${it.id}"></button>`).join("") + `</div>`;
    list.forEach(paintTile);
    paintMarks();
  }
  function paintTile(it) {
    if (!root) return;
    const el = root.querySelector('.pk-tile[data-id="' + it.id + '"]');
    if (!el) return;
    const what = (it.kind === "video" ? "Video" : "Photo") + (it.kind === "video" && it.duration ? ", " + secs(it.duration) : "");
    el.setAttribute("aria-label", what);
    el.innerHTML = (it.thumb ? `<img src="${esc(it.thumb)}" alt="" draggable="false">` : `<span class="pk-wait">${ICON.film}</span>`) +
      (it.kind === "video" && it.duration ? `<span class="pk-len">${clock(it.duration)}</span>` : "") + `<span class="pk-nums"></span>`;
    mark(el, it);
  }
  function mark(el, it) {
    const at = [];
    st.fill.forEach((id, i) => { if (id === it.id) at.push(i + 1); });
    el.classList.toggle("is-used", at.length > 0);
    const t = target();
    el.classList.toggle("is-off", t >= 0 && fits(it, t) !== true);
    const nums = el.querySelector(".pk-nums");
    if (nums) nums.innerHTML = at.slice(0, 4).map((n) => `<i>${n}</i>`).join("") + (at.length > 4 ? `<i>+${at.length - 4}</i>` : "");
  }
  function paintMarks() { root.querySelectorAll(".pk-tile[data-id]").forEach((el) => { const it = byId(+el.dataset.id); if (it) mark(el, it); }); }
  function paintSpots() {
    if (!root) return;
    const row = root.querySelector(".pk-spots");
    const t = target();
    row.innerHTML = st.spots.map((sp, i) => {
      const it = st.fill[i] != null ? byId(st.fill[i]) : null;
      const w = spotWords(sp);
      return `<div class="pk-spot${sp.role === "talk" ? " is-wide" : ""}${it ? " is-full" : ""}${i === t ? " is-next" : ""}" data-spot="${i}" role="button" tabindex="0" aria-label="Spot ${i + 1}, ${esc(w[0])}, ${esc(w[1])}${it ? ", filled" : ", empty"}">
        <span class="pk-box">${it && it.thumb ? `<img src="${esc(it.thumb)}" alt="" draggable="false">` : ""}<span class="pk-no">${i + 1}</span></span>
        <button type="button" class="pk-rm" data-rm="${i}" aria-label="Take the clip out of spot ${i + 1}"></button>
        <span class="pk-what">${esc(w[0])}<small>${esc(w[1])}</small></span></div>`;
    }).join("");
    const el = row.querySelector('[data-spot="' + (t >= 0 ? t : st.spots.length - 1) + '"]');
    if (el && el.scrollIntoView) try { el.scrollIntoView({ inline: "center", block: "nearest", behavior: calm() ? "auto" : "smooth" }); } catch (e) {}
  }
  function say(warn) {
    if (!root) return;
    const p = root.querySelector(".pk-say p"), next = root.querySelector(".pk-next");
    const filled = st.fill.filter((x) => x != null).length, n = st.spots.length, t = target();
    const talk = st.spots[0] && st.spots[0].role === "talk";
    let ok = filled > 0;
    if (talk && st.fill[0] == null) ok = false;
    if (talk && ok) { const it = byId(st.fill[0]); if (!it || fits(it, 0) !== true) ok = false; }
    next.disabled = !ok;
    next.textContent = filled && filled < n && ok ? "Next (" + filled + ")" : "Next";
    p.classList.toggle("is-warn", !!warn);
    if (warn) { p.textContent = warn; return; }
    if (!shelf.length) p.innerHTML = "<b>" + n + (n === 1 ? " spot" : " spots") + "</b> to fill. Each one shows how long it plays.";
    else if (t < 0) p.innerHTML = "<b>All " + n + " filled.</b> Tap a spot to change it.";
    else {
      const sp = st.spots[t], w = spotWords(sp);
      p.innerHTML = sp.role === "talk" ? "<b>Spot 1: you talking.</b> A video with " + w[1] + " of speech."
        : "Tap a clip for <b>spot " + (t + 1) + "</b>: it plays " + secs(sp.len) + (sp.uses > 1 ? " over " + sp.uses + " cuts" : "") + "." + (filled && ok ? " Empty spots reuse your clips." : "");
    }
  }
  // the picked clip flies from the shelf to its spot (prompt-motion: one move, one clock, eased out)
  function fly(tile, i) {
    if (calm() || !tile) return;
    const img = tile.querySelector("img"), to = root.querySelector('[data-spot="' + i + '"] .pk-box');
    if (!img || !to || !img.animate) return;
    const a = tile.getBoundingClientRect(), b = to.getBoundingClientRect();
    const g = img.cloneNode();
    g.className = "pk-fly";
    Object.assign(g.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" });
    document.body.appendChild(g);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), k = b.width / a.width;
    g.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${k})`, opacity: 0.9 }], { duration: 300, easing: "cubic-bezier(0.2,0,0,1)" }).onfinish = () => g.remove();
    setTimeout(() => { if (g.parentNode) g.remove(); }, 600);
  }
  function place(it, tile) {
    const i = target();
    if (i < 0) { say("Every spot is filled. Tap a spot first to change it"); return; }
    const ok = fits(it, i);
    if (ok !== true) { say(ok); return; }
    st.touched = true;
    st.fill[i] = it.id;
    st.aim = null;
    const sp = st.spots[i];
    paintSpots(); paintMarks();
    fly(tile, i);
    const el = root.querySelector('[data-spot="' + i + '"]');
    if (el && !calm()) { el.classList.add("pop"); setTimeout(() => el.classList.remove("pop"), 180); }
    if (it.kind === "video" && it.ready && it.duration && sp.role !== "talk" && it.duration < sp.need - 0.05) say("That clip is " + secs(it.duration) + " and its longest cut is " + secs(sp.need) + ": it will be slowed down to fit");
    else say();
  }
  function done() {
    const picked = st.fill.map((id) => (id != null ? byId(id) : null));
    const have = picked.filter(Boolean);
    if (!have.length) return;
    // an empty spot takes the picked ones in turn (the talking video is never reused as b-roll while there is other footage)
    const talk = st.spots[0] && st.spots[0].role === "talk";
    const each = have.filter((x, i) => have.indexOf(x) === i);
    const pool = talk && each.length > 1 ? each.filter((x) => x !== picked[0]) : each;
    let k = 0;
    const full = picked.map((x) => x || pool[k++ % pool.length]);
    const files = [], order = [];
    full.forEach((it) => { let at = files.indexOf(it.file); if (at < 0) { at = files.length; files.push(it.file); } order.push(at); });
    const cb = st.onDone;
    close();
    cb(files, order);
  }
  function close() {
    if (!root) return;
    const r = root; root = null; st = null;
    document.removeEventListener("keydown", onKey);
    r.classList.remove("in");
    setTimeout(() => r.remove(), calm() ? 0 : 240);
  }
  function onKey(e) { if (e.key === "Escape" && root) close(); }

  function open(o) {
    if (root) close();
    if (!document.getElementById("pkStyle")) { const s = document.createElement("style"); s.id = "pkStyle"; s.textContent = CSS; document.head.appendChild(s); }
    const spots = (o.spots || []).slice();
    st = { spots: spots, fill: spots.map(() => null), aim: null, touched: false, filter: "all", only: o.only || null, onDone: o.onDone || (() => {}), onMore: o.onMore || null };
    const total = spots.reduce((a, s) => a + (s.role === "talk" ? 0 : s.len), 0);
    root = document.createElement("div");
    root.className = "pk";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "Choose clips for " + (o.name || "the template"));
    root.innerHTML = `
      <div class="pk-top"><button type="button" class="pk-x" data-pk="close" aria-label="Close">${ICON.x}</button>
        <div class="pk-title"><b>${esc(o.name || "Template")}</b><span>${spots.length} ${spots.length === 1 ? "spot" : "spots"}${o.length ? ", " + Math.round(o.length) + " s" : total ? ", " + Math.round(total) + " s" : ""}</span></div><span></span></div>
      <div class="pk-seg" role="group" aria-label="Show">
        <button type="button" data-f="all" aria-pressed="true">All</button><button type="button" data-f="video" aria-pressed="false">Videos</button><button type="button" data-f="image" aria-pressed="false">Photos</button></div>
      <div class="pk-shelf"></div>
      <div class="pk-tray"><div class="pk-say"><p aria-live="polite"></p><button type="button" class="pk-next" disabled>Next</button></div><div class="pk-spots"></div></div>`;
    document.body.appendChild(root);
    root.addEventListener("click", (e) => {
      st.warn = null;
      const rm = e.target.closest("[data-rm]");
      if (rm) { const i = +rm.dataset.rm; st.fill[i] = null; st.touched = true; st.aim = null; paintSpots(); paintMarks(); say(); return; }
      const sp = e.target.closest("[data-spot]");
      if (sp) { const i = +sp.dataset.spot; st.aim = st.aim === i ? null : i; paintSpots(); paintMarks(); say(); return; }
      const f = e.target.closest("[data-f]");
      if (f) { st.filter = f.dataset.f; root.querySelectorAll("[data-f]").forEach((b) => b.setAttribute("aria-pressed", String(b === f))); paintShelf(); return; }
      const act = e.target.closest("[data-pk]");
      if (act) {
        if (act.dataset.pk === "close") close();
        else if (act.dataset.pk === "gallery") gallery();
        else if (act.dataset.pk === "more" && st.onMore) st.onMore((files) => bring(files));
        return;
      }
      const tile = e.target.closest(".pk-tile[data-id]");
      if (tile) { const it = byId(+tile.dataset.id); if (it) place(it, tile); return; }
      if (e.target.closest(".pk-next")) done();
    });
    root.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[data-spot]")) { e.preventDefault(); e.target.click(); } });
    document.addEventListener("keydown", onKey);
    // footage dropped on the page (a computer)
    root.addEventListener("dragover", (e) => { e.preventDefault(); });
    root.addEventListener("drop", (e) => { e.preventDefault(); bring(Array.from(e.dataTransfer && e.dataTransfer.files || [])); });
    paintShelf(); paintSpots(); say();
    requestAnimationFrame(() => root && root.classList.add("in"));
    const first = root.querySelector(".pk-open") || root.querySelector(".pk-x");
    if (first && !matchMedia("(pointer: coarse)").matches) first.focus({ preventScroll: true });
  }

  window.EthPick = { open: open, close: close, add: (files) => bring(files), shelf: () => shelf.slice(), state: () => st };
})();
