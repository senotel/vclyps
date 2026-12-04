/* ═══════════════════════════════════════════════════════════
   picker.js: the template picker (0.107.0, laid out as CapCut's in 0.107.3)
   window.EthPick.open({ name, length, spots, only, onDone(files, order), onMore, autoGallery })

   Owner (2026-12-04): choosing footage for a template should work like CapCut's: you see how long each
   clip is and which goes where, in a gallery that is plainly this app's own.

   CapCut's template picker, as it is laid out on a phone: a black full-screen gallery (close at the left,
   the template's name in the middle), Videos and Photos tabs, a tight 4-column grid where every video
   shows its length in the corner and a round mark that takes the clip's number once it is picked, a
   magnifier to look at a clip full screen first; at the bottom a tray of the template's clips as small
   boxes, each with the length it plays written in it, the one being filled ringed, a picked one showing
   its picture with an x; one line saying what to pick, and Next.

   A web page cannot list the phone's gallery by itself: only the system's picker can hand files over. So
   Use template opens the system gallery at once (autoGallery, inside the same tap), and what comes back is
   laid out here in CapCut's way, kept for the whole visit, with an Add tile for more.

     spots: SenotelTemplates.spots(recipe, max): [{ index, role, uses, len, at, need, min }]
     onDone(files, order): files = the distinct files used, order[i] = which of them stands in spot i
       (a spot left empty takes the picked ones in turn)
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const secs = (s) => (s >= 60 ? Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0") : s >= 10 ? Math.round(s) + "s" : (Math.round(s * 10) / 10).toFixed(1) + "s");
  const clock = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");

  /* Always dark, as a gallery is (pictures read best on black), in Ethlenos's own colours: warm near-black,
     crimson for what is picked and for Next, Switzer. One radius scale (6 / 10 / 999), 44 px targets. */
  const CSS = `
  .pk{--pk-bg:#0b0a09;--pk-s1:#161412;--pk-s2:#211f1c;--pk-hair:rgba(255,255,255,0.09);--pk-ink:#f4f1ea;--pk-t1:#b3ada2;--pk-t2:#807a70;--pk-acc:#dc143c;
    position:fixed;inset:0;z-index:1600;display:flex;flex-direction:column;background:var(--pk-bg);color:var(--pk-ink);color-scheme:dark;
    font-family:"Switzer",-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;
    opacity:0;transform:translateY(24px);transition:opacity 200ms ease,transform 340ms cubic-bezier(0.2,0,0,1)}
  .pk.in{opacity:1;transform:none}
  .pk-top{flex:0 0 auto;display:grid;grid-template-columns:44px 1fr auto;align-items:center;gap:6px;padding:max(6px,env(safe-area-inset-top)) 8px 0}
  .pk-ib svg{width:24px;height:24px}
  .pk-ib{width:44px;height:44px;display:grid;place-items:center;padding:0;border:0;border-radius:999px;background:transparent;color:var(--pk-ink);cursor:pointer;transition:background 140ms ease,scale 240ms cubic-bezier(0.34,1.56,0.64,1)}
  .pk-ib:hover{background:var(--pk-s2)}
  .pk-ib:active{scale:0.9}
  .pk-title{min-width:0;text-align:left;line-height:1.2}
  .pk-acts{display:flex;gap:2px}
  .pk-title b{display:block;font-size:17px;font-weight:600;letter-spacing:-0.015em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pk-title span{display:block;margin-top:2px;font-size:12px;color:var(--pk-t2);font-variant-numeric:tabular-nums}
  .pk-tabs{flex:0 0 auto;display:flex;border-bottom:1px solid var(--pk-hair)}
  .pk-tabs button{position:relative;flex:1 1 0;min-width:44px;height:48px;padding:0;border:0;background:none;color:var(--pk-t2);font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:color 140ms ease}
  .pk-tabs button[aria-pressed="true"]{color:var(--pk-acc)}
  .pk-tabs button[aria-pressed="true"]::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:3px;background:var(--pk-acc)}
  .pk-shelf{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:2px 0 12px}
  .pk-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
  @media (min-width:700px){.pk-grid{grid-template-columns:repeat(5,1fr)}}
  @media (min-width:1100px){.pk-grid{grid-template-columns:repeat(7,1fr)}}
  .pk-tile{position:relative;aspect-ratio:1;overflow:hidden;background:var(--pk-s1);cursor:pointer;transition:opacity 160ms ease}
  .pk-tile > img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transition:scale 260ms cubic-bezier(0.34,1.56,0.64,1)}
  .pk-tile:active > img{scale:0.95}
  .pk-hit{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;background:none;cursor:pointer}
  .pk-tile.is-off{opacity:0.3}
  .pk-tile.is-used::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,0.28);box-shadow:inset 0 0 0 2px var(--pk-acc);pointer-events:none}
  .pk-len{position:absolute;right:10px;bottom:8px;color:#fff;font-size:16px;font-weight:500;letter-spacing:0.01em;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px rgba(0,0,0,0.7);pointer-events:none}
  .pk-mark{position:absolute;top:10px;right:10px;width:26px;height:26px;display:grid;place-items:center;border:2px solid #fff;border-radius:999px;background:rgba(0,0,0,0.12);color:#fff;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;box-shadow:0 1px 3px rgba(0,0,0,0.35);pointer-events:none;transition:background 140ms ease,border-color 140ms ease,scale 240ms cubic-bezier(0.34,1.56,0.64,1)}
  .pk-tile.is-used .pk-mark{border-color:var(--pk-acc);background:var(--pk-acc);z-index:1}
  .pk-tile.pop .pk-mark{scale:1.25}
  .pk-more{position:absolute;top:40px;right:10px;z-index:1;min-width:22px;padding:0 4px;border-radius:999px;background:rgba(0,0,0,0.6);color:#fff;font-size:10px;font-weight:700;line-height:16px;text-align:center;pointer-events:none}
  .pk-wait{position:absolute;inset:0;display:grid;place-items:center;color:var(--pk-t2)}
  .pk-wait svg{width:22px;height:22px}
  .pk-empty{min-height:100%;display:grid;place-items:center;align-content:center;gap:12px;padding:32px 24px;text-align:center}
  .pk-empty-art{display:grid;grid-template-columns:repeat(3,44px);gap:4px;margin-bottom:8px}
  .pk-empty-art i{height:56px;border-radius:6px;background:var(--pk-s2)}
  .pk-empty-art i:nth-child(2){background:var(--pk-acc);opacity:0.9}
  .pk-empty h3{margin:0;font-size:22px;font-weight:600;letter-spacing:-0.02em}
  .pk-empty p{margin:0;max-width:290px;font-size:15px;line-height:1.45;color:var(--pk-t1)}
  .pk-open{height:50px;margin-top:8px;padding:0 28px;border:0;border-radius:999px;background:var(--pk-acc);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer;transition:scale 260ms cubic-bezier(0.34,1.56,0.64,1),filter 140ms ease}
  .pk-open:hover{filter:brightness(1.08)}
  .pk-open:active{scale:0.96}
  .pk-other{min-height:44px;padding:0 14px;border:0;background:transparent;color:var(--pk-t1);font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
  .pk-tray{flex:0 0 auto;padding:12px 0 max(12px,env(safe-area-inset-bottom));border-radius:16px 16px 0 0;background:var(--pk-s1);box-shadow:0 -10px 30px rgba(0,0,0,0.45)}
  .pk-say{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 16px 10px}
  .pk-say p{flex:1 1 auto;min-width:0;margin:0;font-size:14px;line-height:1.35;color:var(--pk-t1)}
  .pk-say p b{color:var(--pk-ink);font-weight:600}
  .pk-say p.is-warn{color:#ff5a76}
  .pk-next{flex:0 0 auto;height:44px;min-width:92px;padding:0 22px;border:0;border-radius:999px;background:var(--pk-acc);color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:scale 260ms cubic-bezier(0.34,1.56,0.64,1),background 160ms ease,color 160ms ease}
  .pk-next:active{scale:0.95}
  .pk-next:disabled{background:var(--pk-s2);color:var(--pk-t2);cursor:default;scale:1}
  .pk-spots{display:flex;gap:8px;overflow-x:auto;padding:2px 16px 4px;scrollbar-width:none;scroll-padding:0 16px}
  .pk-spots::-webkit-scrollbar{display:none}
  .pk-spot{position:relative;flex:0 0 auto;width:60px;height:60px;padding:0;border:0;border-radius:10px;background:var(--pk-s2);color:var(--pk-t1);font:inherit;cursor:pointer;overflow:visible;transition:scale 260ms cubic-bezier(0.34,1.56,0.64,1)}
  .pk-spot.is-wide{width:92px}
  .pk-spot::before{content:"";position:absolute;inset:0;border-radius:10px;box-shadow:inset 0 0 0 1px var(--pk-hair);pointer-events:none;transition:box-shadow 140ms ease}
  .pk-spot.is-next::before{box-shadow:inset 0 0 0 2px var(--pk-ink)}
  .pk-spot.pop{scale:1.08}
  .pk-spot > img{position:absolute;inset:0;width:100%;height:100%;border-radius:10px;object-fit:cover}
  .pk-dur{position:absolute;inset:0;display:grid;place-items:center;align-content:center;gap:1px;font-size:14px;font-weight:600;color:var(--pk-ink);font-variant-numeric:tabular-nums;pointer-events:none}
  .pk-dur small{font-size:10px;font-weight:600;color:var(--pk-t2);letter-spacing:0.02em}
  .pk-spot.is-full .pk-dur{inset:auto 0 0 0;display:block;padding:10px 0 3px;border-radius:0 0 10px 10px;background:linear-gradient(transparent,rgba(0,0,0,0.75));font-size:11px;text-align:center}
  .pk-spot.is-full .pk-dur small{display:none}
  .pk-no{position:absolute;left:5px;top:3px;font-size:10px;font-weight:700;color:var(--pk-t2);font-variant-numeric:tabular-nums;pointer-events:none}
  .pk-spot.is-full .pk-no{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,0.8)}
  .pk-rm{position:absolute;right:0;top:0;z-index:1;width:36px;height:36px;display:none;place-items:start end;padding:4px;border:0;background:transparent;cursor:pointer}
  .pk-rm::after{content:"";width:18px;height:18px;border-radius:999px;background:var(--pk-ink) center/8px no-repeat;box-shadow:0 1px 3px rgba(0,0,0,0.5);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 2l6 6M8 2L2 8' stroke='%230b0a09' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E")}
  .pk-spot.is-full .pk-rm{display:grid}
  .pk-fly{position:fixed;z-index:1700;border-radius:10px;object-fit:cover;pointer-events:none;will-change:transform,opacity}
  .pk-look{position:fixed;inset:0;z-index:1650;display:flex;flex-direction:column;background:#000;opacity:0;transition:opacity 180ms ease}
  .pk-look.in{opacity:1}
  .pk-look-top{display:flex;justify-content:space-between;align-items:center;padding:max(6px,env(safe-area-inset-top)) 8px 6px;color:#fff;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
  .pk-look-media{flex:1 1 auto;min-height:0;display:grid;place-items:center}
  .pk-look-media video,.pk-look-media img{max-width:100%;max-height:100%;object-fit:contain}
  .pk-look-bar{display:flex;justify-content:flex-end;padding:12px 16px max(14px,env(safe-area-inset-bottom))}
  .pk :focus-visible,.pk-look :focus-visible{outline:2px solid var(--pk-acc);outline-offset:2px}
  @media (prefers-reduced-motion:reduce){.pk,.pk-look,.pk-tile > img,.pk-spot,.pk-next,.pk-open,.pk-ib,.pk-mark{transition:none}.pk{transform:none}}
  `;
  const ICON = {
    x: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
    more: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>'
  };

  // the shelf: what the person has brought in during this visit (kept between templates)
  const shelf = [];   // { id, file, kind, url, thumb, duration, w, h, ready }
  let seq = 1, root = null, st = null, look = null, obs = null;
  const kindOf = (f) => (/^video\//.test(f.type) || /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(f.name || "") ? "video" : /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name || "") ? "image" : null);
  const same = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
  const index = new Map();   // id -> item (the device gallery can hold thousands)

  // one video at a time gives up its length and a small still (a phone opens only a few videos at once)
  const queue = [];
  let busy = false;
  function probe() {
    if (busy) return;
    // from the device gallery, the tile that came into view last is read first (it is the one being looked at)
    const it = queue.length && queue[queue.length - 1].lazy ? queue.pop() : queue.shift();
    if (!it) return;
    busy = true;
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "metadata";
    let done = false;
    const end = () => {
      if (done) return; done = true;
      clearTimeout(timer);
      it.ready = true;
      try { v.removeAttribute("src"); v.load(); } catch (e) {}
      busy = false;
      // now that its length is known: a talking video that is too short leaves its spot, and the person is told why
      let why = null;
      if (st) st.fill.forEach((id, i) => { if (id === it.id && st.spots[i] && st.spots[i].role === "talk") { const ok = fits(it, i); if (ok !== true) { st.fill[i] = null; why = ok; } } });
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
  // lazy: from the device gallery, read only once its tile comes into view
  function take(files, lazy) {
    let n = 0;
    const seen = new Set(shelf.map((x) => x.file.name + "|" + x.file.size + "|" + x.file.lastModified));
    (files || []).forEach((f) => {
      const kind = kindOf(f), key = f.name + "|" + f.size + "|" + f.lastModified;
      if (!kind || seen.has(key)) return;
      seen.add(key);
      const it = { id: seq++, file: f, kind: kind, url: null, thumb: null, duration: 0, w: 0, h: 0, ready: kind === "image", lazy: !!lazy };
      if (!lazy) wake(it);
      shelf.push(it); index.set(it.id, it); n++;   // in the order they were chosen, as the gallery showed them
    });
    probe();
    return n;
  }
  function wake(it) {
    if (it.url) return;
    it.url = URL.createObjectURL(it.file);
    if (it.kind !== "image") { queue.push(it); probe(); }
    else if (window.createImageBitmap && it.file.size > 400000) thumbLine = thumbLine.then(() => smallThumb(it));
    else it.thumb = it.url;
  }
  /* 0.107.6: a phone photo is 12 megapixels and more: 48 MB once opened, and a screen of them in the grid ended
     the tab. Each tile gets a small copy instead, made one photo at a time. */
  var thumbLine = Promise.resolve();
  async function smallThumb(it) {
    try {
      const bm = await createImageBitmap(it.file, { resizeWidth: 360, resizeQuality: "medium" });
      const cv = document.createElement("canvas");
      cv.width = bm.width; cv.height = bm.height;
      cv.getContext("2d").drawImage(bm, 0, 0);
      if (bm.close) bm.close();
      it.thumb = cv.toDataURL("image/jpeg", 0.76);
      cv.width = cv.height = 0;
    } catch (e) { it.thumb = it.url; }
    paintTile(it);
    if (st) paintSpots();
  }
  function gallery() {
    const i = document.createElement("input");
    i.type = "file"; i.multiple = true; i.hidden = true;
    i.accept = st && st.only === "video" ? "video/*" : "image/*,video/*";
    i.addEventListener("change", () => { const fs = Array.from(i.files || []); i.remove(); bring(fs); });
    document.body.appendChild(i);
    i.click();   // inside the tap, which browsers require
  }
  /* The device gallery (0.107.5). Owner: the website should ask once for the footage on the device, one button;
     without it there is no gallery. Chrome on Android (132 and later) and on computers lets a page ask for a folder
     (showDirectoryPicker): the person taps Allow, their phone asks them to confirm the Camera folder, and from then on
     every video and photo in it is laid out here, newest first, with no system sheet. The folder is remembered
     (IndexedDB); on a later visit one tap gives the permission again. Safari on iPhone and Firefox have no such
     permission: there the phone's own picker stays. */
  /* 0.107.8 (owner: "don't need to ask for access because it's not necessary"): the picker no longer asks for the
     phone's folders. Gallery opens the phone's own gallery picker, which needs no permission. */
  const canAsk = false;
  const dev = { handle: null, state: canAsk ? "none" : "never", at: 0, reading: false, count: 0 };   // none | prompt | ok | denied | never
  function idb(mode, fn) {
    return new Promise((res, rej) => {
      const q = indexedDB.open("ethlenos-gallery", 1);
      q.onupgradeneeded = () => q.result.createObjectStore("h");
      q.onerror = () => rej(q.error);
      q.onsuccess = () => { const t = q.result.transaction("h", mode); const r = fn(t.objectStore("h")); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); };
    });
  }
  if (canAsk && window.indexedDB) idb("readonly", (o) => o.get("dir")).then(async (h) => {
    if (!h || dev.handle) return;
    dev.handle = h;
    try { dev.state = (await h.queryPermission({ mode: "read" })) === "granted" ? "ok" : "prompt"; } catch (e) { dev.state = "prompt"; }
    if (st) { paintShelf(); if (dev.state === "ok") readDevice(); }
  }).catch(() => {});
  // the one tap: inside it, the browser asks (a folder the first time, the same folder again later)
  async function allow() {
    try {
      if (dev.handle) {
        if ((await dev.handle.requestPermission({ mode: "read" })) !== "granted") { dev.state = "denied"; if (st) paintShelf(); return; }
      } else {
        dev.handle = await window.showDirectoryPicker({ id: "ethlenos-gallery", mode: "read", startIn: "pictures" });
        idb("readwrite", (o) => o.put(dev.handle, "dir")).catch(() => {});
      }
    } catch (e) { if (e && e.name !== "AbortError") dev.state = "denied"; if (st) paintShelf(); return; }
    dev.state = "ok";
    readDevice(true);
  }
  async function walk(dir, depth, out) {
    for await (const [name, h] of dir.entries()) {
      if (out.length >= 4000) return;
      if (name[0] === "." || /^(trashed|thumbnails?)\b/i.test(name)) continue;
      if (h.kind === "directory") { if (depth < 3) await walk(h, depth + 1, out); }
      else if (kindOf({ name: name, type: "" })) out.push(h);
    }
  }
  async function readDevice(force) {
    if (dev.reading || !dev.handle || (!force && Date.now() - dev.at < 120000)) return;
    dev.reading = true; dev.count = 0;
    if (st) paintShelf();
    try {
      const hs = [];
      await walk(dev.handle, 0, hs);
      const files = [];
      for (const h of hs) { try { files.push(await h.getFile()); } catch (e) {} if (++dev.count % 60 === 0 && st) { const c = root && root.querySelector(".pk-count"); if (c) c.textContent = dev.count + " found"; } }
      files.sort((a, b) => b.lastModified - a.lastModified);   // newest first, as a gallery's Recent
      take(files, true);
      // what the device holds comes first, newest first; what was brought in from elsewhere follows
      const mine = shelf.filter((x) => x.lazy).sort((a, b) => b.file.lastModified - a.file.lastModified);
      const rest = shelf.filter((x) => !x.lazy);
      shelf.length = 0; shelf.push(...mine, ...rest);
      dev.at = Date.now();
    } catch (e) { dev.state = "prompt"; }
    dev.reading = false;
    if (st) { paintShelf(); paintSpots(); say(); }
  }

  // new footage arrives: it goes on the shelf and, the first time, straight into the empty spots in order
  function bring(files) {
    const before = shelf.length;
    take(files);
    const fresh = shelf.slice(before);
    if (!st) return;
    if (fresh.length && st.filter !== "all" && fresh.every((x) => x.kind !== st.filter)) setFilter("all");
    paintShelf();
    if (st.free) fresh.forEach((it) => { if (!it.lazy && !(st.only === "video" && it.kind !== "video")) st.fill.push(it.id); });
    else if (!st.touched) fresh.forEach((it) => { const i = nextEmpty(); if (i >= 0 && fits(it, i) === true) st.fill[i] = it.id; });
    paintSpots(); paintMarks(); say();
  }

  const byId = (id) => index.get(id);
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

  function setFilter(f) {
    st.filter = f;
    root.querySelectorAll("[data-f]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.f === f)));
  }
  function paintShelf() {
    const box = root.querySelector(".pk-shelf");
    const list = shelf.filter((x) => st.filter === "all" || x.kind === st.filter);
    if (obs) { obs.disconnect(); obs = null; }
    if (dev.reading) {
      box.innerHTML = `<div class="pk-empty"><div class="pk-empty-art" aria-hidden="true"><i></i><i></i><i></i></div><h3>Opening your gallery</h3><p class="pk-count">${dev.count ? dev.count + " found" : ""}</p></div>`;
      return;
    }
    if (canAsk && dev.state !== "ok" && !shelf.length) {
      const again = dev.state === "prompt";
      box.innerHTML = `<div class="pk-empty"><div class="pk-empty-art" aria-hidden="true"><i></i><i></i><i></i></div>
        <h3>${again ? "Open your gallery" : "Let Ethlenos see your gallery"}</h3>
        <p>${dev.state === "denied" ? "Without access your videos and photos cannot show here. Tap Allow access to try again."
          : again ? "One tap and your videos and photos are here again, newest first."
          : "Your phone shows its folders once. Choose DCIM, then Camera, tap Use this folder, then Allow. If it opens in Drive or Downloads, tap the menu at the top left and pick your phone first. After that your gallery opens here every time."}</p>
        <button type="button" class="pk-open" data-pk="allow">${again ? "Open gallery" : "Allow access"}</button>
        ${st.onMore ? '<button type="button" class="pk-other" data-pk="more">Camera, files or cloud</button>' : ""}</div>`;
      return;
    }
    if (!shelf.length) {
      box.innerHTML = `<div class="pk-empty"><div class="pk-empty-art" aria-hidden="true"><i></i><i></i><i></i></div><h3>Choose from your gallery</h3>
        <p>Pick everything you might use. Each one shows its length here, and goes in the clip it fits below.</p>
        <button type="button" class="pk-open" data-pk="gallery">Open gallery</button>
        ${st.onMore ? '<button type="button" class="pk-other" data-pk="more">Camera, files or cloud</button>' : ""}</div>`;
      return;
    }
    box.innerHTML = `<div class="pk-grid">` +
      list.map((it) => `<div class="pk-tile" data-id="${it.id}"></div>`).join("") + `</div>`;
    // a tile from the device gallery is read and painted as it comes near the screen, so thousands stay light
    const lazy = list.filter((it) => it.lazy && !it.url);
    if (lazy.length && window.IntersectionObserver) {
      obs = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        obs.unobserve(e.target);
        const it = byId(+e.target.dataset.id);
        if (it) { wake(it); paintTile(it); }
      }), { root: box, rootMargin: "400px 0px" });
      list.forEach((it) => { if (it.lazy && !it.url) obs.observe(box.querySelector('.pk-tile[data-id="' + it.id + '"]')); else paintTile(it); });
    } else list.forEach((it) => { wake(it); paintTile(it); });
    paintMarks();
  }
  function paintTile(it) {
    if (!root) return;
    const el = root.querySelector('.pk-tile[data-id="' + it.id + '"]');
    if (!el) return;
    const what = (it.kind === "video" ? "Video" : "Photo") + (it.kind === "video" && it.duration ? ", " + secs(it.duration) : "");
    el.innerHTML = (it.thumb ? `<img src="${esc(it.thumb)}" alt="" draggable="false" decoding="async">` : `<span class="pk-wait">${ICON.film}</span>`) +
      `<button type="button" class="pk-hit" aria-label="${esc(what)}"></button>` +
      (it.kind === "video" && it.duration ? `<span class="pk-len">${clock(it.duration)}</span>` : "") +
      `<span class="pk-mark" aria-hidden="true"></span><span class="pk-more" hidden></span>`;
    mark(el, it);
  }
  function mark(el, it) {
    const at = [];
    st.fill.forEach((id, i) => { if (id === it.id) at.push(i + 1); });
    el.classList.toggle("is-used", at.length > 0);
    const t = target();
    el.classList.toggle("is-off", st.free ? st.only === "video" && it.kind !== "video" : t >= 0 && fits(it, t) !== true);
    const m = el.querySelector(".pk-mark"), more = el.querySelector(".pk-more");
    if (m) m.textContent = at.length ? String(at[0]) : "";
    if (more) { more.hidden = at.length < 2; more.textContent = "+" + (at.length - 1); }
    const hit = el.querySelector(".pk-hit");
    if (hit) hit.setAttribute("aria-pressed", String(at.length > 0));
  }
  function paintMarks() { root.querySelectorAll(".pk-tile[data-id]").forEach((el) => { const it = byId(+el.dataset.id); if (it) mark(el, it); }); }
  function paintSpots() {
    if (!root) return;
    const row = root.querySelector(".pk-spots");
    if (st.free) { row.hidden = true; return; }   // a gallery with no template: there are no clips to fill
    const t = target();
    row.innerHTML = st.spots.map((sp, i) => {
      const it = st.fill[i] != null ? byId(st.fill[i]) : null;
      const w = spotWords(sp);
      return `<div class="pk-spot${sp.role === "talk" ? " is-wide" : ""}${it ? " is-full" : ""}${i === t ? " is-next" : ""}" data-spot="${i}" role="button" tabindex="0" aria-label="Clip ${i + 1}, ${esc(w[0])}, ${esc(w[1])}${it ? ", filled" : ", empty"}">
        ${it && it.thumb ? `<img src="${esc(it.thumb)}" alt="" draggable="false">` : ""}<span class="pk-no">${i + 1}</span>
        <span class="pk-dur">${esc(w[0])}${sp.role === "talk" || sp.role === "drop" ? `<small>${esc(sp.role === "talk" ? w[1] : "drop")}</small>` : ""}</span>
        <button type="button" class="pk-rm" data-rm="${i}" aria-label="Take the clip out of clip ${i + 1}"></button></div>`;
    }).join("");
    const el = row.querySelector('[data-spot="' + (t >= 0 ? t : st.spots.length - 1) + '"]');
    if (el && el.scrollIntoView) try { el.scrollIntoView({ inline: "center", block: "nearest", behavior: calm() ? "auto" : "smooth" }); } catch (e) {}
  }
  function say(warn) {
    if (!root) return;
    const p = root.querySelector(".pk-say p"), next = root.querySelector(".pk-next");
    if (st.free) {
      const k = st.fill.length;
      next.disabled = !k;
      next.textContent = k ? "Add (" + k + ")" : "Add";
      p.classList.toggle("is-warn", !!warn);
      if (warn) p.textContent = warn;
      else p.innerHTML = k ? "<b>" + k + " selected.</b> They are added in this order." : st.only === "video" ? "Tap the videos you want." : "Tap the videos and photos you want.";
      return;
    }
    const filled = st.fill.filter((x) => x != null).length, n = st.spots.length, t = target();
    const talk = st.spots[0] && st.spots[0].role === "talk";
    let ok = filled > 0;
    if (talk && st.fill[0] == null) ok = false;
    if (talk && ok) { const it = byId(st.fill[0]); if (!it || fits(it, 0) !== true) ok = false; }
    next.disabled = !ok;
    next.textContent = filled && filled < n && ok ? "Next (" + filled + "/" + n + ")" : "Next";
    p.classList.toggle("is-warn", !!warn);
    if (warn) { p.textContent = warn; return; }
    if (!shelf.length) p.innerHTML = "Select <b>" + n + (n === 1 ? " clip" : " clips") + "</b>. Each box shows how long it plays.";
    else if (t < 0) p.innerHTML = "<b>All " + n + " clips picked.</b> Tap a box to change it.";
    else {
      const sp = st.spots[t];
      p.innerHTML = sp.role === "talk" ? "<b>Clip 1: you talking.</b> A video with " + spotWords(sp)[1] + " of speech."
        : "Pick clip <b>" + (t + 1) + " of " + n + "</b>, it plays " + secs(sp.len) + (sp.uses > 1 ? " over " + sp.uses + " cuts" : "") + "." + (filled && ok ? " Empty ones reuse your picks." : "");
    }
  }
  // the picked clip flies from the gallery to its box (one move, eased out, 300 ms)
  function fly(tile, i) {
    if (calm() || !tile) return;
    const img = tile.querySelector("img"), to = root.querySelector('[data-spot="' + i + '"]');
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
  // a gallery with no template (0.107.7): a tap picks a clip, a second tap lets it go; the number is the order they are added in
  function toggleFree(it, tile) {
    if (st.only === "video" && it.kind !== "video") { say("Only videos can be added here"); return; }
    const at = st.fill.indexOf(it.id);
    if (at >= 0) st.fill.splice(at, 1); else st.fill.push(it.id);
    st.touched = true;
    paintMarks();
    if (!calm() && tile && at < 0) { tile.classList.add("pop"); setTimeout(() => tile.classList.remove("pop"), 180); }
    say();
  }
  function place(it, tile) {
    wake(it);
    if (st.free) { toggleFree(it, tile); return; }
    const i = target();
    if (i < 0) { say("Every clip is picked. Tap a box below first to change it"); return; }
    const ok = fits(it, i);
    if (ok !== true) { say(ok); return; }
    st.touched = true;
    st.fill[i] = it.id;
    st.aim = null;
    const sp = st.spots[i];
    paintSpots(); paintMarks();
    fly(tile, i);
    if (!calm()) {
      const el = root.querySelector('[data-spot="' + i + '"]');
      if (el) { el.classList.add("pop"); setTimeout(() => el.classList.remove("pop"), 180); }
      if (tile) { tile.classList.add("pop"); setTimeout(() => tile.classList.remove("pop"), 180); }
    }
    if (it.kind === "video" && it.ready && it.duration && sp.role !== "talk" && it.duration < sp.need - 0.05) say("That clip is " + secs(it.duration) + " and this part plays " + secs(sp.need) + ": it will be slowed down to fit");
    else say();
  }
  // a clip full screen before it is picked (CapCut's magnifier), with one button that picks it
  function lookAt(it) {
    wake(it);
    if (look) look.remove();
    look = document.createElement("div");
    look.className = "pk-look";
    look.setAttribute("role", "dialog");
    look.setAttribute("aria-label", it.kind === "video" ? "Video" : "Photo");
    const t = target();
    look.innerHTML = `<div class="pk-look-top"><button type="button" class="pk-ib" data-lk="x" aria-label="Back to the gallery" style="color:#fff">${ICON.x}</button><span>${it.kind === "video" && it.duration ? clock(it.duration) : ""}</span><span style="width:44px"></span></div>
      <div class="pk-look-media">${it.kind === "video" ? `<video src="${esc(it.url)}" playsinline autoplay muted loop controls></video>` : `<img src="${esc(it.url)}" alt="">`}</div>
      <div class="pk-look-bar"><button type="button" class="pk-next" data-lk="use"${!st.free && t < 0 ? " disabled" : ""}>${st.free ? (st.fill.indexOf(it.id) >= 0 ? "Remove" : "Add this") : t < 0 ? "All clips picked" : "Use for clip " + (t + 1)}</button></div>`;
    (root || document.body).appendChild(look);
    const shut = () => { if (!look) return; const v = look.querySelector("video"); if (v) v.pause(); look.remove(); look = null; };
    look.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lk]");
      if (!b) return;
      if (b.dataset.lk === "use") { shut(); place(it, root && root.querySelector('.pk-tile[data-id="' + it.id + '"]')); }
      else shut();
    });
    requestAnimationFrame(() => look && look.classList.add("in"));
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
    if (look) { look.remove(); look = null; }
    if (obs) { obs.disconnect(); obs = null; }
    document.removeEventListener("keydown", onKey);
    r.classList.remove("in");
    setTimeout(() => r.remove(), calm() ? 0 : 240);
  }
  function onKey(e) { if (e.key === "Escape" && root) { if (look) { look.remove(); look = null; } else close(); } }

  function open(o) {
    if (root) close();
    if (!document.getElementById("pkStyle")) { const s = document.createElement("style"); s.id = "pkStyle"; s.textContent = CSS; document.head.appendChild(s); }
    const spots = (o.spots || []).slice();
    st = { spots: spots, fill: spots.map(() => null), aim: null, touched: false, filter: "all", only: o.only || null, onDone: o.onDone || (() => {}), onMore: o.onMore || null, free: !!o.free };
    const total = spots.reduce((a, s) => a + (s.role === "talk" ? 0 : s.len), 0);
    const len = o.length || total;
    root = document.createElement("div");
    root.className = "pk";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "Choose clips for " + (o.name || "the template"));
    root.innerHTML = `
      <div class="pk-top"><button type="button" class="pk-ib" data-pk="close" aria-label="Close">${ICON.x}</button>
        <div class="pk-title"><b>${esc(o.name || "Template")}</b><span>${o.free ? (o.only === "video" ? "Your videos" : "Your videos and photos") : spots.length + (spots.length === 1 ? " clip" : " clips") + (len ? " · " + clock(len) : "")}</span></div>
        <div class="pk-acts"><button type="button" class="pk-ib" data-pk="gallery" aria-label="Add more from your gallery">${ICON.plus}</button>${o.onMore ? `<button type="button" class="pk-ib" data-pk="more" aria-label="Camera, files or cloud">${ICON.more}</button>` : ""}</div></div>
      <div class="pk-tabs" role="group" aria-label="Show">
        <button type="button" data-f="all" aria-pressed="true">All</button>${st.only === "video" ? "" : '<button type="button" data-f="video" aria-pressed="false">Videos</button><button type="button" data-f="image" aria-pressed="false">Photos</button>'}</div>
      <div class="pk-shelf"></div>
      <div class="pk-tray"><div class="pk-say"><p aria-live="polite"></p><button type="button" class="pk-next" disabled>Next</button></div><div class="pk-spots"></div></div>`;
    document.body.appendChild(root);
    root.addEventListener("click", (e) => {
      if (look && look.contains(e.target)) return;
      st.warn = null;
      const rm = e.target.closest("[data-rm]");
      if (rm) { const i = +rm.dataset.rm; st.fill[i] = null; st.touched = true; st.aim = i; paintSpots(); paintMarks(); say(); return; }
      const sp = e.target.closest("[data-spot]");
      if (sp) { const i = +sp.dataset.spot; st.aim = st.aim === i ? null : i; paintSpots(); paintMarks(); say(); return; }
      const f = e.target.closest("[data-f]");
      if (f) { setFilter(f.dataset.f); paintShelf(); return; }
      const lk = e.target.closest("[data-look]");
      if (lk) { const it = byId(+lk.dataset.look); if (it) lookAt(it); return; }
      const act = e.target.closest("[data-pk]");
      if (act) {
        if (act.dataset.pk === "close") close();
        else if (act.dataset.pk === "allow") allow();
        else if (act.dataset.pk === "gallery") { if (canAsk && dev.state !== "ok") allow(); else gallery(); }
        else if (act.dataset.pk === "more" && st.onMore) st.onMore((files) => bring(files));
        return;
      }
      const tile = e.target.closest(".pk-tile[data-id]");
      if (tile && heldAt === tile) { heldAt = null; return; }
      if (tile) { const it = byId(+tile.dataset.id); if (it) place(it, tile); return; }
      if (e.target.closest(".pk-next")) done();
    });
    let held = null, heldAt = null;
    root.addEventListener("pointerdown", (e) => {
      const tile = e.target.closest && e.target.closest(".pk-tile[data-id]");
      if (!tile) return;
      heldAt = null;
      held = setTimeout(() => { heldAt = tile; const it = byId(+tile.dataset.id); if (it) lookAt(it); }, 450);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((k) => root.addEventListener(k, () => clearTimeout(held)));
    root.addEventListener("scroll", () => clearTimeout(held), true);
    root.addEventListener("contextmenu", (e) => { const tile = e.target.closest(".pk-tile[data-id]"); if (!tile) return; e.preventDefault(); clearTimeout(held); if (heldAt !== tile) { const it = byId(+tile.dataset.id); if (it) lookAt(it); } heldAt = null; });
    root.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[data-spot]")) { e.preventDefault(); e.target.click(); } });
    document.addEventListener("keydown", onKey);
    // footage dropped on the page (a computer)
    root.addEventListener("dragover", (e) => { e.preventDefault(); });
    root.addEventListener("drop", (e) => { e.preventDefault(); bring(Array.from(e.dataTransfer && e.dataTransfer.files || [])); });
    paintShelf(); paintSpots(); say();
    requestAnimationFrame(() => root && root.classList.add("in"));
    // as in CapCut, Use template goes straight to the gallery: the phone's own picker opens in the same tap (with
    // footage already on the shelf from earlier in this visit, it does not: that is the gallery then)
    // with the device gallery allowed, it is read straight away; allowed before but not yet this visit, the one tap
    // that opened the template also asks again (no system sheet); where a page cannot ask, the phone's picker opens
    if (canAsk) { if (dev.state === "ok") readDevice(); else if (o.autoGallery && dev.state === "prompt") allow(); }
    else if (o.autoGallery && !shelf.length) gallery();
    const first = root.querySelector(".pk-open") || root.querySelector(".pk-ib");
    if (first && !matchMedia("(pointer: coarse)").matches) first.focus({ preventScroll: true });
  }

  window.EthPick = { open: open, close: close, add: (files) => bring(files), shelf: () => shelf.slice(), state: () => st, device: () => Object.assign({}, dev, { canAsk: canAsk }) };
})();
