/* panel-kit.js (0.114.1): how the editor's panels, sheets and pickers move. Three rules.

   1. A panel never jumps. While a tool or a sheet stays open its top edge does not drop when
      what is in it gets shorter, and when it has to grow it glides there. (It was sized to
      its content, so switching Speed from Normal to Curve threw the whole panel up and down.)
   2. A segmented control has one highlight that slides from the old choice to the new one.
      The panels are drawn again on every change, so the highlight's last place is remembered
      here and the new bar starts from it.
   3. Hold and slide. Press on a segmented control or a pop-up menu and move without lifting:
      the highlight lifts into clear glass and follows the finger; letting go chooses what is
      under it.

   It watches the page (a MutationObserver) and touches only looks: every choice is still made
   by the app's own click handler. Nothing here is needed for the editor to work. */
(function () {
  "use strict";
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;

  var SEG = ".ins-seg:not(.seg-switch), .aud-tabs";
  var ROOTS = "#inspector, .sheet, #screen-settings, .fp-sheet, #expPostSlot";   // 0.180.1: the post panel's bar, while it sits in the export card
  var MENUS = ".tr-menu, .kf-menu, .wk-menu, .ctx-menu";
  var mem = new Map();          // a bar's key -> where its highlight last was { x, w }
  var locks = new WeakMap();    // a panel or sheet -> { key, h }: the height it holds while open
  var phone = window.matchMedia("(max-width: 760px)");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  function visible(el) { return !!(el && el.offsetWidth && el.getClientRects().length); }
  function buttons(seg) { return Array.prototype.filter.call(seg.children, function (c) { return c.tagName === "BUTTON"; }); }
  function chosen(seg) {
    var b = buttons(seg);
    for (var i = 0; i < b.length; i++) if (b[i].classList.contains("active") || b[i].classList.contains("selected")) return b[i];
    return null;
  }
  function keyOf(seg) {
    if (seg.id) return "#" + seg.id;
    var root = seg.closest(ROOTS) || document.body;
    var all = root.querySelectorAll(SEG), n = Array.prototype.indexOf.call(all, seg);
    return (root.id || root.className) + "|" + (root.dataset && root.dataset.tool || "") + "|" + n + "|" + buttons(seg).length;
  }
  function put(th, x, w) { th.style.width = w + "px"; th.style.transform = "translateX(" + x + "px)"; }

  /* ── 2. the sliding highlight ── */
  function place(seg) {
    if (seg.classList.contains("k-grab")) return;
    var on = chosen(seg);
    var th = seg.querySelector(":scope > .k-thumb"), made = false;
    if (!on || !visible(seg)) { if (th) th.style.opacity = "0"; return; }
    if (!th) {
      th = document.createElement("span");
      th.className = "k-thumb";
      th.setAttribute("aria-hidden", "true");
      seg.insertBefore(th, seg.firstChild);
      made = true;
    }
    seg.classList.add("k-seg");
    // a bar that scrolls sideways keeps its swipe; the others can be held and slid
    seg.classList.toggle("k-drag", seg.scrollWidth <= seg.clientWidth + 1);
    var key = keyOf(seg), x = on.offsetLeft, w = on.offsetWidth, was = mem.get(key);
    th.style.opacity = "1";
    if (made && was && !calm.matches && (Math.abs(was.x - x) > 0.5 || Math.abs(was.w - w) > 0.5)) {
      th.classList.add("k-still");
      put(th, was.x, was.w);
      void th.offsetWidth;            // start from the old place, then let it travel
      th.classList.remove("k-still");
    } else if (made) {
      th.classList.add("k-still");
      put(th, x, w);
      void th.offsetWidth;
      th.classList.remove("k-still");
    }
    put(th, x, w);
    mem.set(key, { x: x, w: w });
  }

  /* ── 1. a panel that holds its height ── */
  function hold(el, key) {
    if (!phone.matches && el.id === "inspector") { el.style.minHeight = ""; locks.delete(el); return; }
    if (!visible(el) || el.classList.contains("min") || el.classList.contains("docked")) { el.style.minHeight = ""; locks.delete(el); return; }
    var lock = locks.get(el);
    el.style.minHeight = "";
    var h = el.offsetHeight;
    if (!lock || lock.key !== key) { locks.set(el, { key: key, h: h }); return; }
    if (h < lock.h - 0.5) { el.style.minHeight = lock.h + "px"; return; }
    if (h > lock.h + 1) {
      if (!calm.matches && el.animate) el.animate([{ height: lock.h + "px" }, { height: h + "px" }], { duration: 340, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
      lock.h = h;
    }
  }

  function sync(scope) {
    (scope || document).querySelectorAll(SEG).forEach(place);
    var ins = document.getElementById("inspector");
    if (ins) hold(ins, "tool:" + ins.dataset.tool);
    document.querySelectorAll(".sheet").forEach(function (s) { hold(s, "open"); });
  }

  var busy = false;
  var watch = new MutationObserver(function (list) {
    if (busy) return;
    var hit = false;
    for (var i = 0; i < list.length && !hit; i++) {
      var t = list[i].target;
      if (t && t.nodeType === 1 && (t.closest(ROOTS) || t.classList.contains("sheet-backdrop") || t === document.body)) hit = true;
    }
    if (!hit) return;
    busy = true;
    try { sync(); } catch (e) {}
    watch.takeRecords();   // what this just changed is not news
    busy = false;
  });
  function start() {
    watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "data-tool", "data-screen"] });
    sync();
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  window.addEventListener("resize", function () { mem.clear(); document.querySelectorAll(".k-thumb").forEach(function (t) { t.classList.add("k-still"); }); sync(); requestAnimationFrame(function () { document.querySelectorAll(".k-thumb").forEach(function (t) { t.classList.remove("k-still"); }); }); });

  /* ── 3. hold and slide ── */
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
  function swallowClick() {
    var until = performance.now() + 450;
    var stop = function (e) {
      if (e.isTrusted && performance.now() < until) { e.stopPropagation(); e.preventDefault(); }
      window.removeEventListener("click", stop, true);
    };
    window.addEventListener("click", stop, true);
    setTimeout(function () { window.removeEventListener("click", stop, true); }, 460);
  }

  var g = null;   // the gesture: { kind: "seg" | "menu", el, id, x0, y0, on, timer, ... }
  function lift() {
    if (!g || g.on) return;
    g.on = true;
    buzz();
    if (g.kind === "seg") {
      g.el.classList.add("k-grab");
      try { g.el.setPointerCapture(g.id); } catch (e) {}
      follow(g.x0);
    } else {
      g.el.classList.add("k-grab");
      try { g.el.setPointerCapture(g.id); } catch (e) {}
      over(g.x0, g.y0);
    }
  }
  function follow(cx) {
    var r = g.el.getBoundingClientRect(), th = g.thumb, w = th.offsetWidth, pad = 3 + w * 0.05;   // lifted, it is a little wider: keep it inside the bar
    var x = Math.max(pad, Math.min(r.width - w - pad, cx - r.left - w / 2));
    g.x = x;
    put(th, x, w);
    var mid = x + w / 2, best = null, bd = 1e9;
    g.btns.forEach(function (b) { var d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = b; } });
    if (best !== g.pick) { if (g.pick) g.pick.classList.remove("k-over"); if (g.pick) buzz(); g.pick = best; best.classList.add("k-over"); }
  }
  function over(cx, cy) {
    var best = null;
    g.btns.forEach(function (b) { var r = b.getBoundingClientRect(); if (cy >= r.top && cy < r.bottom && cx >= r.left - 24 && cx <= r.right + 24 && !b.disabled) best = b; });
    if (best === g.pick) return;
    if (g.pick) g.pick.classList.remove("k-over");
    g.pick = best;
    var gl = g.glass;
    if (!best) { gl.style.opacity = "0"; return; }
    buzz();
    best.classList.add("k-over");
    gl.style.opacity = "1";
    gl.style.width = best.offsetWidth + "px";
    gl.style.height = best.offsetHeight + "px";
    gl.style.transform = "translate(" + best.offsetLeft + "px, " + best.offsetTop + "px)";
  }
  function drop(cancel) {
    if (!g) return;
    var s = g;
    g = null;
    clearTimeout(s.timer);
    if (!s.on) return;
    s.el.classList.remove("k-grab");
    if (s.pick) s.pick.classList.remove("k-over");
    try { s.el.releasePointerCapture(s.id); } catch (e) {}
    if (s.kind === "seg") {
      var cur = chosen(s.el);
      if (!cancel && s.pick && s.pick !== cur) {
        mem.set(keyOf(s.el), { x: s.x, w: s.thumb.offsetWidth });   // the new bar starts where the finger let go
        swallowClick();
        s.pick.click();
        // a bar the app does not draw again (a sheet's own) gets its highlight settled here
        setTimeout(function () { if (s.el.isConnected) place(s.el); }, 0);
      } else place(s.el);
    } else {
      if (s.glass) s.glass.remove();
      if (!cancel && s.pick) { swallowClick(); s.pick.click(); }
    }
  }
  document.addEventListener("pointerdown", function (e) {
    if (g || (e.pointerType === "mouse" && e.button !== 0)) return;
    var seg = e.target.closest && e.target.closest(".k-seg.k-drag");
    if (seg && seg.querySelector(":scope > .k-thumb") && chosen(seg)) {
      g = { kind: "seg", el: seg, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, thumb: seg.querySelector(":scope > .k-thumb"), btns: buttons(seg), pick: null };
      g.timer = setTimeout(lift, 190);   // held still: it lifts under the finger
      return;
    }
    var menu = e.target.closest && e.target.closest(MENUS);
    if (menu) {
      var items = Array.prototype.slice.call(menu.querySelectorAll("button"));
      if (items.length < 2) return;
      var glass = document.createElement("span");
      glass.className = "k-glass";
      glass.setAttribute("aria-hidden", "true");
      glass.style.opacity = "0";
      if (getComputedStyle(menu).position === "static") menu.style.position = "relative";
      menu.appendChild(glass);
      g = { kind: "menu", el: menu, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, glass: glass, btns: items, pick: null };
      g.timer = setTimeout(lift, 190);
    }
  }, true);
  document.addEventListener("pointermove", function (e) {
    if (!g || e.pointerId !== g.id) return;
    var dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.on) {
      var far = g.kind === "seg" ? Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) : Math.abs(dy) > 7;
      if (far) { clearTimeout(g.timer); lift(); }
      else if (Math.hypot(dx, dy) > 12) { clearTimeout(g.timer); if (g.glass) g.glass.remove(); g = null; }   // it was a scroll
      return;
    }
    e.preventDefault();
    if (g.kind === "seg") follow(e.clientX); else over(e.clientX, e.clientY);
  }, true);
  document.addEventListener("pointerup", function (e) { if (g && e.pointerId === g.id) { if (!g.on && g.glass) g.glass.remove(); drop(false); } }, true);
  document.addEventListener("pointercancel", function (e) { if (g && e.pointerId === g.id) { if (!g.on && g.glass) g.glass.remove(); drop(true); } }, true);

  window.ethPanelKit = { sync: sync };
})();
