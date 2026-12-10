/* ═══════════════════════════════════════════════════════════
   next/onboard-demo.js: the first-run Auto templates demo
   window.ethObDemo

   The "Ranking board" template (autotemplates.js rank-board-split), played by
   hand: the person picks each cereal's tier and watches it slam onto the board,
   the way the template does it on its own (flow.js atDemo). No upload, no
   account, no AI call. Everything is drawn from the template's own pieces
   (its demo clip, its board picture, its tile layout), so it is the real look.

   ethObDemo.mount(host, { onProgress(n, total), onDone({ secs, picks }) })
     -> { destroy() }, or null when the template is not there (host left empty)

   Two blocks, both a fixed size from the first frame to the last:
     the frame   9:16, min(44vh, 400px) tall, never wider than the host
     the controls 136px: the question and four tier buttons, then "done"
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
  const FLY = 650, LAND = 430, LOCK = 450, FADE = 160;   // ms: the whole flight, the slam, the tap lock, a cross-fade
  const LABEL_W = 280 / 1080;                            // the board's label column (drawBoard's lw / W)
  const H = 16 / 9 * 100;                                // the frame's height in cqw
  const PICS = {};                                       // the board picture per set of tiers, drawn once

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* Where every placed tile sits. tileSlots gives each tile its size and width and lays a row out left to right;
     a row that would run off the board (two long names on one row) is set on two lines, or made smaller, so tiles
     never overlap. Returns per tile { x, y, k } (centre as frame fractions, k = scale). */
  function layout(A, placed, n) {
    const slots = A.tileSlots(placed.map((p) => ({ name: p.name, row: p.row })), n, LABEL_W);
    const out = slots.map((s) => ({ x: s.x, y: s.y, k: 1 }));
    const x0 = LABEL_W + 0.025, x1 = 0.985, gap = 0.015, avail = x1 - x0, rowH = 0.5 / n;
    const rows = {};
    placed.forEach((p, i) => { (rows[p.row] = rows[p.row] || []).push(i); });
    Object.keys(rows).forEach((r) => {
      const ids = rows[r], ws = ids.map((i) => slots[i].w);
      const lineW = (a) => a.reduce((t, w) => t + w, 0) + gap * Math.max(0, a.length - 1);
      if (lineW(ws) <= avail) return;                                   // fits as tileSlots placed it
      const k1 = avail / lineW(ws);
      let best = null;
      for (let c = 1; c < ws.length; c++) {
        const m = Math.max(lineW(ws.slice(0, c)), lineW(ws.slice(c)));
        if (!best || m < best.m) best = { c: c, m: m };
      }
      const k2 = best ? Math.min(0.9, avail / best.m) : 0;
      const cy = 0.5 + rowH * (+r + 0.5);
      const put = (list, k, y) => {
        let left = x0;
        list.forEach((i) => { const w = slots[i].w * k; out[i] = { x: left + w / 2, y: y, k: k }; left += w + gap * k; });
      };
      if (k2 > k1) {
        const dy = rowH * 0.22;
        put(ids.slice(0, best.c), k2, cy - dy); put(ids.slice(best.c), k2, cy + dy);
      } else put(ids, k1, cy);
    });
    return out;
  }

  function mount(host, opts) {
    const A = window.EthAutoTemplates;
    const T = A && typeof A.get === "function" ? A.get("rank-board-split") : null;
    if (!host || !T || !T.demo || typeof A.drawBoard !== "function" || typeof A.tileSlots !== "function") return null;
    opts = opts || {};
    const D = T.demo, tiers = D.tiers.slice(), n = tiers.length, items = D.items.map((it) => it.name), total = items.length;
    const COLS = (A.PALETTES && A.PALETTES.classic) || ["#ff7f7f", "#ffbf7f", "#ffdf7f", "#ffff7f", "#bfff7f", "#7fff7f", "#7fbfff", "#bf7fff"];
    const colorOf = (i) => COLS[Math.round((i / Math.max(1, n - 1)) * (COLS.length - 1))];
    const still = reduced();

    host.innerHTML = `<div class="obd${still ? " obd-still" : ""}">
      <div class="obd-stage">
        <div class="at-mock at-demo obd-frame" aria-hidden="true">
          <video class="atd-vid" src="${esc(D.video)}" muted loop playsinline preload="auto"${still ? "" : " autoplay"}></video>
          <img class="atd-board" alt="">
          <span class="atd-title obd-title">${esc(D.title)}</span>
          <span class="obd-tiles"></span>
          <span class="atd-cap obd-cap"></span>
        </div>
      </div>
      <div class="obd-ctl">
        <div class="obd-ask">
          <div class="obd-qrow"><p class="obd-q" aria-live="polite"></p><span class="obd-n" aria-hidden="true"></span></div>
          <div class="obd-tiers" role="group" aria-label="Tiers">
            ${tiers.map((t, i) => `<button type="button" class="obd-tier" data-i="${i}"><span class="obd-sw" style="background:${colorOf(i)}"></span><span class="obd-tl">${esc(t)}</span></button>`).join("")}
          </div>
        </div>
        <div class="obd-end" inert>
          <p class="obd-done" aria-live="polite"></p>
          <button type="button" class="obd-again">Do it again</button>
        </div>
      </div>
    </div>`;

    const root = host.firstElementChild, $ = (s) => root.querySelector(s);
    const vid = $(".atd-vid"), img = $(".atd-board"), tilesEl = $(".obd-tiles"), cap = $(".obd-cap");
    const ask = $(".obd-ask"), q = $(".obd-q"), cnt = $(".obd-n"), end = $(".obd-end"), doneP = $(".obd-done"), again = $(".obd-again");
    const btns = Array.prototype.slice.call(root.querySelectorAll(".obd-tier"));

    let dead = false, busy = false, step = 0, t0 = 0, reported = false;
    let placed = [];                       // [{ name, row, pos, tile, anim }]
    const timers = new Set(), anims = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };

    // the clip: muted, looping; a refused autoplay leaves the frame as it is
    vid.muted = true;
    if (!still) { try { const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* no video: the frame still shows */ } }
    else vid.addEventListener("loadeddata", () => { try { if (vid.currentTime === 0) vid.currentTime = 0.04; } catch (e) { /* first frame is fine */ } }, { once: true });

    // the board: the template's own picture, once its font is here (the way atDemo waits), with a fallback paint
    const key = tiers.join("|");
    let painted = false;
    const paint = (final) => {
      if (dead || (painted && !final)) return;
      if (!PICS[key] || final) { try { PICS[key] = A.drawBoard(tiers).canvas.toDataURL("image/png"); } catch (e) { return; } }
      img.src = PICS[key]; painted = true;
    };
    if (PICS[key]) paint();
    else if (document.fonts && document.fonts.load) {
      let fontDone = false;
      document.fonts.load('800 60px "Bricolage Grotesque"').then(() => { fontDone = true; paint(true); }, () => { fontDone = true; paint(); });
      later(() => { if (!fontDone) paint(); }, 1200);
    } else paint();

    const setAsk = () => {
      q.innerHTML = `Where does <b>${esc(items[step])}</b> go?`;
      cnt.textContent = (step + 1) + " of " + total;
    };
    setAsk();

    const place = (p, pos) => {
      p.pos = pos;
      p.el.style.transform = `translate(${(pos.x * 100).toFixed(3)}cqw, ${(pos.y * H).toFixed(3)}cqw) scale(${pos.k.toFixed(4)})`;
    };

    function pick(ti) {
      if (busy || dead || step >= total) return;
      busy = true; root.classList.add("obd-busy");
      btns.forEach((b) => b.setAttribute("aria-disabled", "true"));
      if (!t0) t0 = performance.now();
      const name = items[step], tier = tiers[ti];

      // the tile, in its wrapper (the wrapper glides between slots; the tile itself flies and slams)
      const el = document.createElement("span"); el.className = "obd-pos";
      const tile = document.createElement("span"); tile.className = "atd-tile";
      const s = A.tileSlots([{ name: name, row: ti }], n, LABEL_W)[0];
      tile.style.setProperty("--s", s.size); tile.textContent = name;
      el.appendChild(tile);
      const p = { name: name, row: ti, el: el, tile: tile };
      placed.push(p);
      const pos = layout(A, placed, n);
      placed.forEach((o, i) => { if (o !== p) place(o, pos[i]); });   // the ones already there glide to their new slot
      el.style.transition = "none"; place(p, pos[pos.length - 1]);
      tilesEl.appendChild(el);
      void el.offsetWidth; el.style.transition = "";

      // the caption: the name now, the tier in the red box on the slam
      cap.innerHTML = name.split(" ").map((w) => `<i>${esc(w)}</i>`).join(" ") + ` <i class="obd-said">${esc(tier)}</i>`;
      cap.classList.remove("obd-hit"); cap.classList.add("obd-on");

      q.parentNode.classList.add("obd-fade");

      const k = p.pos.k, me = p.pos;
      if (!still && tile.animate) {
        const dx = (((0.6 - me.x) * 100) / k).toFixed(2) + "cqw", dy = (((0.75 - me.y) * H) / k).toFixed(2) + "cqw";
        const off = (sc) => `translate(-50%, -50%) translate(${dx}, ${dy}) scale(${sc})`, on = (sx, sy) => `translate(-50%, -50%) scale(${sx}, ${sy || sx})`;
        const a = tile.animate([
          { offset: 0, opacity: 0, transform: off(0.6), easing: "cubic-bezier(0.2, 0, 0, 1)" },
          { offset: 0.26, opacity: 1, transform: off(1.08) },
          { offset: 0.38, opacity: 1, transform: off(1), easing: "cubic-bezier(0.55, 0, 1, 0.45)" },   // the slam
          { offset: LAND / FLY, opacity: 1, transform: on(1.1, 0.86), easing: "cubic-bezier(0.2, 0, 0, 1)" },
          { offset: 1, opacity: 1, transform: on(1) }
        ], { duration: FLY, fill: "both" });
        p.anim = a; anims.add(a);
        a.onfinish = () => { anims.delete(a); };
      } else tile.style.opacity = "1";

      later(() => landed(p), still ? 0 : LAND);
    }

    function landed(p) {
      cap.classList.add("obd-hit");
      if (!still) { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* no haptics */ } }
      step++;
      if (typeof opts.onProgress === "function") { try { opts.onProgress(step, total); } catch (e) { /* the caller's */ } }
      if (step < total) {
        setAsk();
        q.parentNode.classList.remove("obd-fade");
        later(unlock, Math.max(0, LOCK - (still ? 0 : LAND)));
        return;
      }
      // the last one: the quiet finished state, in the same box
      const secs = Math.max(1, Math.round((performance.now() - t0) / 1000));
      doneP.textContent = "Your board. Built in " + secs + (secs === 1 ? " second." : " seconds.");
      const hadFocus = root.contains(document.activeElement) && document.activeElement !== document.body;
      later(() => {
        root.classList.add("obd-fin");
        ask.setAttribute("inert", ""); end.removeAttribute("inert");
        if (hadFocus) { try { again.focus({ preventScroll: true }); } catch (e) { again.focus(); } }
        unlock();
      }, still ? 0 : 220);
      if (!reported) {
        reported = true;
        const picks = placed.map((o) => ({ name: o.name, tier: tiers[o.row] }));
        if (typeof opts.onDone === "function") { try { opts.onDone({ secs: secs, picks: picks }); } catch (e) { /* the caller's */ } }
      }
    }

    function unlock() {
      busy = false; root.classList.remove("obd-busy");
      btns.forEach((b) => b.removeAttribute("aria-disabled"));
    }

    function reset() {
      if (busy || dead) return;
      anims.forEach((a) => a.cancel()); anims.clear();
      placed = []; tilesEl.textContent = "";
      cap.classList.remove("obd-on", "obd-hit"); cap.textContent = "";
      step = 0; t0 = 0; setAsk();
      q.parentNode.classList.remove("obd-fade");
      const hadFocus = document.activeElement === again;
      root.classList.remove("obd-fin");
      end.setAttribute("inert", ""); ask.removeAttribute("inert");
      if (hadFocus) { try { btns[0].focus({ preventScroll: true }); } catch (e) { btns[0].focus(); } }
    }

    const onTier = (e) => { const b = e.currentTarget; pick(+b.getAttribute("data-i")); };
    btns.forEach((b) => b.addEventListener("click", onTier));
    again.addEventListener("click", reset);

    return {
      destroy() {
        if (dead) return;
        dead = true;
        timers.forEach((id) => clearTimeout(id)); timers.clear();
        anims.forEach((a) => { try { a.cancel(); } catch (e) { /* gone */ } }); anims.clear();
        try { vid.pause(); vid.removeAttribute("src"); vid.load(); } catch (e) { /* gone */ }
        btns.forEach((b) => b.removeEventListener("click", onTier));
        again.removeEventListener("click", reset);
        if (root.parentNode === host) host.textContent = "";
      }
    };
  }

  window.ethObDemo = { mount: mount };
})();
