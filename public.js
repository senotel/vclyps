/* Ethlenos public site (pre-launch). The + button and the New project chooser:
   Manual edit (open now, free), Auto clip and Templates (coming soon, not pressable).
   The + square grows into the Manual edit card: one shape, a spring, no crossfade. */
(function () {
  "use strict";
  var SPRING = "cubic-bezier(0.32, 0.72, 0, 1)";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  var I = {
    back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>',
    manual: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="4" rx="1"/><rect x="3" y="11" width="11" height="4" rx="1"/><rect x="3" y="17" width="15" height="2.5" rx="1"/></svg>',
    auto: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/></svg>',
    // 0.123.0 Auto template: Ethlenos picks (a template card with a spark)
    autotpl: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7.5" height="10" rx="1.5"/><rect x="3" y="15.5" width="7.5" height="5.5" rx="1.5"/><path d="M17 4c.4 2.9 1.9 4.4 4.8 4.8-2.9.4-4.4 1.9-4.8 4.8-.4-2.9-1.9-4.4-4.8-4.8 2.9-.4 4.4-1.9 4.8-4.8Z"/><rect x="13.5" y="16" width="7.5" height="5" rx="1.5"/></svg>',
    tpl: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7.5" height="10" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="6" rx="1.5"/><rect x="3" y="15.5" width="7.5" height="5.5" rx="1.5"/><rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.5"/></svg>'
  };
  var MARK = document.querySelector(".lp-brand .brand-mark");
  var PUB = !!window.ETH_PUBLIC;
  /* 0.159.0 (admin: "no text explain what the templates do"): the mode cards carry only a name; Auto template shows three
     finished videos instead of a sentence */
  var FAN = '<span class="em-fan" aria-hidden="true"><img src="site/wall/latte.webp" alt=""><img src="site/wall/dance.webp" alt=""><img src="site/wall/surf.webp" alt=""></span>';   // 0.100.0: this file serves both sites; the developer site has every mode live

  var el = document.createElement("section");
  el.className = "pub-new"; el.id = "pubNew"; el.hidden = true;
  el.setAttribute("aria-labelledby", "pubNewTitle");
  el.innerHTML =
    '<header class="pub-new-head"><button class="pub-icon" type="button" data-back aria-label="Back">' + I.back + "</button>" +
      '<span class="pub-new-brand">' + (MARK ? MARK.outerHTML : "") + '<span>Ethlenos</span></span></header>' +
    '<div class="pub-new-body">' +
      '<h1 class="pub-new-title" id="pubNewTitle">New project</h1>' +
      // 0.103.7 (admin): Manual edit leads (it is what works today); on the public site Auto clip and Templates follow it, plainly not open yet
      (PUB
        ? ''
        // the developer site: every mode is live (Auto clip and Templates open the AI chat and the template library)
        /* 0.151.0 (admin: "make auto template the new big thing"; "don't make the other modes look out of place, like
           they are inferior"): Auto template is the one big card; every other way to start is a card of the same
           family (same shape, icon, name and one line saying what it does), four in a grid. em-* in next/shell.css */
        : '<button class="pub-opt pub-opt-auto pub-live em-hero" type="button" data-live="autotpl"><span class="pub-opt-ic em-ic">' + I.autotpl + '</span><span class="pub-opt-tx em-tx"><b>Auto template</b></span>' + FAN + '</button>' +
          '<div class="pub-group em-grid">' +
          '<button class="pub-opt pub-opt-tpl pub-live em-card" type="button" data-live="auto"><span class="pub-opt-ic em-ic">' + I.auto + '</span><span class="pub-opt-tx em-tx"><b>Auto clip</b></span></button>' +
          '<button class="pub-opt pub-opt-tpl pub-live em-card" type="button" data-live="templates"><span class="pub-opt-ic em-ic">' + I.tpl + '</span><span class="pub-opt-tx em-tx"><b>Templates</b></span></button>') +
      '<button class="pub-opt pub-opt-main' + (PUB ? '' : ' em-card') + '" type="button" data-manual>' +
        '<span class="pub-opt-ic em-ic">' + I.manual + '</span><span class="pub-opt-tx em-tx"><b>Manual edit</b></span>' +
        '<span class="pub-tag pub-tag-free">Free</span>' + (PUB ? I.chev : '') + "</button>" +
      // 0.99.1 (admin + design-skills01): More reveals more tool cards right here (progressive disclosure), no other page
      '<div class="pub-extra" id="pubExtra" hidden></div>' + (PUB ? '' : '</div>') +
      '<button class="pub-more" type="button" data-more-new aria-expanded="false" aria-controls="pubExtra"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></svg><span class="pub-more-tx">More</span></button>' +
      // 0.106.4 (admin: "projects here"): the projects kept on this device, to go back into one
      '<div class="pub-projects" data-pub-projects><h2 class="wk-h">Projects</h2><p class="pub-proj-none" data-pub-none hidden>You don\'t have any projects yet. Start one above.</p><div class="wk-list" data-pub-plist></div></div>' +
      (PUB ? '<p class="pub-now">Coming soon</p>' +
          '<div class="pub-opt pub-opt-auto is-soon" aria-disabled="true"><span class="pub-opt-ic">' + I.auto + '</span><span class="pub-opt-tx"><b>Auto clip</b></span></div>' +
          '<div class="pub-opt pub-opt-tpl is-soon" aria-disabled="true"><span class="pub-opt-ic">' + I.autotpl + '</span><span class="pub-opt-tx"><b>Auto template</b></span></div>' +
          '<div class="pub-opt pub-opt-tpl is-soon" aria-disabled="true"><span class="pub-opt-ic">' + I.tpl + '</span><span class="pub-opt-tx"><b>Templates</b></span></div>' : '') +
    "</div>";
  document.body.appendChild(el);

  var from = null;
  /* 0.115.4: the projects kept on this device, for the public site. Without this list a project that was left
     for a new one could not be opened again there. A row opens its project; the three dots rename, copy or
     delete it (Delete asks once more). The same vcProjects calls the developer site's Work page uses. */
  var ppMenu = null;
  function ppEsc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ppWhen(t) {
    var d = Math.max(0, Date.now() - (t || 0)), m = Math.round(d / 60000);
    if (m < 1) return "Just now";
    if (m < 60) return m + " min ago";
    if (m < 1440) return Math.round(m / 60) + " h ago";
    if (m < 10080) return Math.round(m / 1440) + " d ago";
    return new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }
  function ppLen(sec) { sec = Math.max(0, Math.round(sec || 0)); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); }
  function ppClose() {
    if (!ppMenu) return;
    var m = ppMenu; ppMenu = null; m.remove();
    document.removeEventListener("pointerdown", ppOut, true);
    document.removeEventListener("keydown", ppKey, true);
    if (m._from && m._from.isConnected) m._from.setAttribute("aria-expanded", "false");
  }
  /* 0.189.0: a tap on the ⋯ that opened it is not "outside": the menu shut on touch-down and the ⋯'s click opened
     it again, so ⋯ could never close its own menu */
  function ppOut(e) { if (ppMenu && !ppMenu.contains(e.target) && !(ppMenu._from && ppMenu._from.contains(e.target))) ppClose(); }
  function ppKey(e) { if (e.key === "Escape" && ppMenu) { e.stopPropagation(); var f = ppMenu._from; ppClose(); if (f && f.isConnected) f.focus(); } }
  function ppOpenMenu(fromBtn, items) {
    ppClose();
    var m = document.createElement("div");
    m.className = "pp-menu"; m.setAttribute("role", "menu"); m._from = fromBtn;
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pp-mi" + (it.danger ? " is-danger" : ""); b.setAttribute("role", "menuitem"); b.textContent = it.label;
      b.addEventListener("click", function () {
        if (it.confirm && !b.classList.contains("sure")) { b.classList.add("sure"); b.textContent = it.confirm; return; }
        ppClose(); it.run();
      });
      m.appendChild(b);
    });
    el.appendChild(m);
    var r = fromBtn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + "px";
    m.style.top = (r.bottom + h + 8 > window.innerHeight ? Math.max(8, r.top - h - 4) : r.bottom + 4) + "px";
    fromBtn.setAttribute("aria-expanded", "true");
    ppMenu = m;
    setTimeout(function () { if (ppMenu !== m) return; document.addEventListener("pointerdown", ppOut, true); document.addEventListener("keydown", ppKey, true); }, 0);
  }
  function ppAskName(cur) {
    return new Promise(function (resolve) {
      var w = document.createElement("div");
      w.className = "pp-ask";
      w.innerHTML = '<form class="pp-ask-box" role="dialog" aria-modal="true" aria-label="Rename project"><h3>Rename project</h3>' +
        '<input type="text" class="pp-ask-in" maxlength="80" spellcheck="false" autocomplete="off" aria-label="Project name">' +
        '<div class="pp-ask-row"><button type="button" class="pp-ask-btn" data-no>Cancel</button><button type="submit" class="pp-ask-btn is-main">Save</button></div></form>';
      var inp = w.querySelector("input"); inp.value = cur || "";
      var key = function (e) { if (e.key === "Escape") { e.stopPropagation(); done(null); } };
      var done = function (v) { document.removeEventListener("keydown", key, true); w.remove(); resolve(v); };
      w.addEventListener("pointerdown", function (e) { if (e.target === w) done(null); });
      w.querySelector("[data-no]").addEventListener("click", function () { done(null); });
      w.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); done(inp.value.trim() || "Untitled"); });
      document.addEventListener("keydown", key, true);
      el.appendChild(w);
      requestAnimationFrame(function () { w.classList.add("in"); inp.focus(); inp.select(); });
    });
  }
  function pubRows(box, o) {
    o = o || {};
    if (!box || !window.vcProjects) return Promise.resolve(0);
    return vcProjects.list().then(function (list) {
      list = list.slice().sort(function (a, b) { return b.at - a.at; });
      if (!box.isConnected) return list.length;
      var again = function () { pubRows(box, o).then(function (n) { if (o.onCount) o.onCount(n); }); };
      box.innerHTML = list.map(function (x) {
        var name = ppEsc(x.name || "Untitled"), facts = [];
        if (x.clips > 0) facts.push(x.clips + (x.clips === 1 ? " clip" : " clips"));
        if (x.seconds > 0.5) facts.push(ppLen(x.seconds));
        facts.push(ppWhen(x.at));
        return '<div class="pp-item"><button type="button" class="pp-row" data-pp="' + ppEsc(x.pid) + '"><span class="pp-pic">' + (x.thumb ? '<img src="' + ppEsc(x.thumb) + '" alt="" loading="lazy">' : "") + '</span>' +
          '<span class="pp-tx"><b>' + name + '</b><i>' + ppEsc(facts.join(" · ")) + '</i></span></button>' +
          '<button type="button" class="pp-dots" data-pp-menu="' + ppEsc(x.pid) + '" data-name="' + name + '" aria-haspopup="menu" aria-expanded="false" aria-label="More for ' + name + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg></button></div>';
      }).join("");
      box.querySelectorAll("[data-pp]").forEach(function (b) {
        b.addEventListener("click", function () {
          if (b.classList.contains("is-opening")) return;
          b.classList.add("is-opening");
          Promise.resolve(vcProjects.open(b.dataset.pp)).then(function (ok) { b.classList.remove("is-opening"); if (ok && o.onOpen) o.onOpen(ok); }, function () { b.classList.remove("is-opening"); });
        });
      });
      box.querySelectorAll("[data-pp-menu]").forEach(function (b) {
        b.addEventListener("click", function (e) {
          e.stopPropagation();
          if (ppMenu && ppMenu._from === b) { ppClose(); return; }
          var pid = b.dataset.ppMenu, row = b.closest(".pp-item"), name = b.dataset.name;
          ppOpenMenu(b, [
            { label: "Rename", run: function () { ppAskName(name).then(function (n) { if (n == null || n === name) return; Promise.resolve(vcProjects.rename(pid, n)).then(again); }); } },
            { label: "Duplicate", run: function () { if (row) row.classList.add("busy"); Promise.resolve(vcProjects.duplicate(pid)).then(again); } },
            { label: "Delete", danger: true, confirm: "Delete for good?", run: function () { if (row) row.classList.add("going"); Promise.resolve(vcProjects.remove(pid)).then(function (ok) { if (!ok && row) row.classList.remove("going"); setTimeout(again, ok ? 220 : 0); }); } }
          ]);
        });
      });
      return list.length;
    });
  }
  function paintProjects() {
    var wrap = el.querySelector("[data-pub-projects]"), box = el.querySelector("[data-pub-plist]");
    // 0.115.0 (admin): with no projects the heading stays, with a line saying there are none yet
    var none = function (n) { var p = el.querySelector("[data-pub-none]"); if (p) p.hidden = !!n; box.hidden = !n; };
    if (!wrap) return;
    // 0.115.4: the public site has no shell (next/shell.js), so it lists the projects itself (pubRows below)
    var rows = window.ethShell && ethShell.projectRows ? ethShell.projectRows : pubRows;
    // an Auto clip project opens on the Auto clip page (it keeps its own place in the history), the rest in the editor
    rows(box, { onOpen: function (how) { closeNew(true); if (how !== "auto") intoEditor(); }, onCount: function (n) { none(n); } }).then(function (n) { none(n); });
  }
  // 0.122.1: the list belongs to whoever is signed in (app.js "eth-owner"); the developer site's shell repaints its own rows
  document.addEventListener("eth-owner", function () { if (!el.hidden && !(window.ethShell && ethShell.projectRows)) paintProjects(); });
  function openNew(srcBtn, withExtra) {
    // 0.143.0: the app shows every way to start at once (More held only Captions), so nothing grows or jumps
    setExtra(!!withExtra || (!PUB && document.documentElement.classList.contains("sh-app")), true);
    paintProjects();
    if (window.ethMenuClose) window.ethMenuClose(true);
    from = srcBtn || null;
    el.hidden = false;
    document.documentElement.classList.add("pub-new-on");
    if (!history.state || !history.state.pubNew) history.pushState({ pubNew: 1 }, "");
    var manual = el.querySelector(".pub-opt-main"), card = PUB ? manual : (el.querySelector('[data-live="autotpl"]') || manual);   // the + grows into what works today, never into a mode that is not open yet (admin)
    var sq = srcBtn && srcBtn.querySelector(".pub-plus-sq");
    if (!reduce.matches) {
      el.querySelectorAll(PUB ? ".pub-new-title, .pub-opt-auto, .pub-opt-tpl, .pub-now" : ".pub-new-title, .em-hero, .em-card").forEach(function (n, i) {
        n.animate([{ transform: "translateY(14px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, delay: 80 + i * 50, easing: SPRING, fill: "backwards" });
      });
      if (sq) {
        // the red square leaves the + button and becomes the Manual edit card (its colour turning into the card's)
        var a = sq.getBoundingClientRect(), b = card.getBoundingClientRect();
        var ghost = document.createElement("div");
        ghost.className = "pub-morph";
        document.body.appendChild(ghost);
        card.style.visibility = "hidden";
        var anim = ghost.animate([
          { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", borderRadius: "24px", backgroundColor: "#dc143c" },
          { left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px", borderRadius: "20px", backgroundColor: getComputedStyle(card).backgroundColor }
        ], { duration: 560, easing: SPRING });
        anim.onfinish = function () { ghost.remove(); card.style.visibility = ""; };
      }
    }
    if (withExtra) { var x = extra.querySelector(".pub-opt"); if (x) { x.focus({ preventScroll: true, focusVisible: false }); setTimeout(function () { extra.scrollIntoView({ block: "nearest", behavior: reduce.matches ? "auto" : "smooth" }); }, 120); } }
    else manual.focus({ preventScroll: true, focusVisible: false });
  }
  function closeNew(fromPop) {
    if (el.hidden) return;
    el.hidden = true;
    document.documentElement.classList.remove("pub-new-on");
    if (!fromPop && history.state && history.state.pubNew) history.back();
    if (from) from.focus({ preventScroll: true });
  }
  window.ethNew = function () { openNew(null); };
  // the Add videos sheet first; the editor opens only with clips in it (the card grows into the editor once they are picked)
  function pickThen(b, open, title, kind) {
    var go = function (files) {
      if (!files || !files.length) return;
      // 0.106.4 (admin): New project always starts a new project; the one that was open waits in Projects
      if (window.vcProjects && vcProjects.fresh && !vcProjects.fresh(kind)) return;
      var run = function () { open(files); };
      if (window.ethMorph) window.ethMorph(b, window.ethScreenColor("app"), run); else run();
    };
    var ask = function () { if (window.EthAdd) window.EthAdd.open({ title: title || "Add videos", onFiles: go }); else go([]); };
    if (window.ethPress) window.ethPress(b, ask); else ask();
  }
  // the editor takes the place of New project / More in the history, so one Back goes home
  /* 0.189.0: from Home's own cards there is no New project entry to take over; replacing Home's entry left nothing
     behind the editor, so the phone's Back left Ethlenos. There the editor gets an entry of its own, and Back is Home. */
  function intoEditor() {
    try {
      var st = history.state || {};
      if (st.ethEditor) return;
      if (st.pubNew || st.at || st.ac || st.mk) history.replaceState({ ethEditor: 1 }, "");
      else history.pushState({ ethEditor: 1 }, "");
    } catch (e) {}
  }
  window.addEventListener("popstate", function () {
    if (document.body.dataset.screen === "editor" && !(history.state && history.state.ethEditor) && window.vcFlow) window.vcFlow.home();
  });
  // the developer site: Auto clip asks for footage, then opens the AI chat with it; Templates opens the library
  function startAuto(b) {
    // 0.104.0: footage first, then the AutoCut-style screen (next/flow.js vcAutocut)
    pickThen(b, function (files) { closeNew(true); if (window.vcAutocut) window.vcAutocut(files); else { intoEditor(); if (window.vcFlowAuto) window.vcFlowAuto(); if (window.vcFlowAdd) window.vcFlowAdd(files); } }, "Add videos", "auto");
  }
  // 0.109.0: Templates became Auto templates (next/flow.js): a format, your footage, and it builds itself
  function startTemplates() { closeNew(true); if (window.vcAutoTemplates) window.vcAutoTemplates(); }
  function startAutoTemplate() { closeNew(true); if (window.vcAutoTemplate) window.vcAutoTemplate(); else if (window.vcAutoTemplates) window.vcAutoTemplates(); }
  el.querySelectorAll("[data-live]").forEach(function (b) {
    b.addEventListener("click", function () { if (b.dataset.live === "auto") startAuto(b); else { var go = function () { if (b.dataset.live === "autotpl") startAutoTemplate(); else startTemplates(); }; if (window.ethPress) window.ethPress(b, go); else go(); } });
  });
  document.querySelectorAll("[data-auto]").forEach(function (b) { b.addEventListener("click", function () { startAuto(b); }); });
  // 0.140.0 the app's Home has Auto template beside Templates
  document.querySelectorAll("[data-home-autotpl]").forEach(function (b) { b.addEventListener("click", function () { var go = function () { startAutoTemplate(); }; if (window.ethPress) window.ethPress(b, go); else go(); }); });
  // 0.151.0 Home lists every way to start: Manual edit and Captions open as they do from New project
  document.querySelectorAll("[data-home-manual]").forEach(function (b) { b.addEventListener("click", function () { pickThen(b, function (files) { closeNew(true); intoEditor(); if (window.vcStartWith) window.vcStartWith(files); else if (window.vcFlow) window.vcFlow.openEditor(); }, null, "manual"); }); });
  document.querySelectorAll("[data-home-captions]").forEach(function (b) { b.addEventListener("click", function () { pickThen(b, function (files) { closeNew(true); intoEditor(); if (window.vcFlow && vcFlow.openFocus) vcFlow.openFocus("captions", files); }, "Add a video", "captions"); }); });
  document.querySelectorAll("[data-home-tpl]").forEach(function (b) { b.addEventListener("click", function () { var go = function () { startTemplates(); }; if (window.ethPress) window.ethPress(b, go); else go(); }); });
  document.querySelectorAll("[data-nav-account]").forEach(function (b) {
    b.addEventListener("click", function () { if (window.vcAccount) window.vcAccount.openAccount(); });
    var paint = function () { var st = window.vcAccount && window.vcAccount.state ? window.vcAccount.state() : null; b.textContent = st && st.signedIn ? "Account" : "Sign in"; };
    var wait = setInterval(function () { if (window.vcAccount) { clearInterval(wait); paint(); if (window.vcAccount.onChange) window.vcAccount.onChange(paint); } }, 200);
    setTimeout(function () { clearInterval(wait); }, 10000);
  });
  window.addEventListener("popstate", function () {
    if (document.body.dataset.flow && !(history.state && history.state.ethEditor)) { if (window.vcFlowLeave) window.vcFlowLeave(); if (window.vcFlow) window.vcFlow.home(); }
  });
  // ethlenos.com/#new opens New project straight away (links in posts and bios)
  if (location.hash === "#new") setTimeout(function () { openNew(null); }, 0);

  // audit 2: on a phone the main action waits at the bottom once the page's own + has scrolled away
  var dock = document.createElement("div");
  dock.className = "pub-dock"; dock.hidden = true;
  dock.innerHTML = '<button class="pub-plus" type="button" data-new><span class="pub-plus-sq" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span><span class="pub-plus-tx"><b>Create a video</b><span>' + (PUB ? "Manual editing is open now" : "Auto clip, a template or by hand") + '</span></span></button>';
  var home = document.getElementById("screen-home");
  if (home) home.appendChild(dock);
  var seen = new Set();
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }); dock.hidden = seen.size > 0 || document.body.dataset.screen !== "home"; }, { threshold: 0.2 });
    document.querySelectorAll(".pub-hero .pub-plus, .pub-end .pub-plus").forEach(function (b) { io.observe(b); });
  }
  document.querySelectorAll("[data-new]").forEach(function (b) { b.addEventListener("click", function () { var go = function () { openNew(b); }; if (window.ethPress) window.ethPress(b, go); else go(); }); });
  el.querySelector("[data-back]").addEventListener("click", function () { closeNew(); });
  // More: the extra tools slide in under Manual edit; the button becomes Less
  var CAP = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 13h4M13 13h4M7 16h7"/></svg>';
  var extra = el.querySelector("#pubExtra"), moreBtn = el.querySelector("[data-more-new]");
  function renderExtra() {
    extra.innerHTML =
      '<button class="pub-opt pub-opt-main' + (PUB ? '' : ' em-card') + '" type="button" data-focus="captions"><span class="pub-opt-ic em-ic">' + CAP + '</span><span class="pub-opt-tx em-tx"><b>Captions</b></span><span class="pub-tag pub-tag-free">Free</span>' + (PUB ? I.chev : '') + '</button>';   // 0.109.0: the old Template designer and Your templates are gone; Auto templates replace them
    extra.querySelectorAll("[data-focus]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.focus, open = function (files) { closeNew(true); intoEditor(); if (window.vcFlow && vcFlow.openFocus) vcFlow.openFocus(k, files); window.ethBackTo = function () { openNew(null, true); }; };
        pickThen(b, open, k === "captions" ? "Add a video" : "Add clips", k === "captions" ? "captions" : "designer");
      });
    });
  }
  function setExtra(open, still) {
    if (open) renderExtra();
    extra.hidden = !open;
    moreBtn.setAttribute("aria-expanded", String(open));
    moreBtn.querySelector(".pub-more-tx").textContent = open ? "Less" : "More";
    if (open && !still && !reduce.matches) extra.querySelectorAll(".pub-opt").forEach(function (c, i) {
      // each card grows out of the More button's row, a spring, one after another
      c.animate([{ transform: "translateY(-10px) scale(0.97)", opacity: 0.001 }, { transform: "none", opacity: 1 }], { duration: 380, delay: i * 50, easing: SPRING, fill: "backwards" });
    });
  }
  moreBtn.addEventListener("click", function () { var go = function () { setExtra(extra.hidden); }; if (window.ethPress) window.ethPress(moreBtn, go); else go(); });
  el.querySelector("[data-manual]").addEventListener("click", function () {
    // 0.99.0 (admin): clips first, then the editor, so it never opens on an empty gap
    var b = this, open = function (files) { closeNew(true); intoEditor(); if (window.vcStartWith) window.vcStartWith(files); else if (window.vcFlow) window.vcFlow.openEditor(); window.ethBackTo = function () { openNew(null); }; };
    return pickThen(b, open, null, "manual");
  });
  // Back to New project's own entry (from Templates, Auto template or Auto clip opened here) shows New project again
  window.addEventListener("popstate", function () {
    if (history.state && history.state.pubNew) { if (el.hidden && document.body.dataset.screen !== "editor") openNew(null); }
    else closeNew(true);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !el.hidden) closeNew(); });

  // the + squares ease in once
  if (!reduce.matches) document.querySelectorAll(".pub-hero .pub-plus-sq").forEach(function (s) {
    // starts at 70%, never at nothing: a paused background tab must still show the button
    s.animate([{ transform: "scale(0.86)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 420, easing: "cubic-bezier(0.2, 0, 0, 1)" });   // 0.122.1: settles, no overshoot
  });

  /* 0.99.1 (admin, decided with design-skills01 + Nielsen's heuristics): the home page More opens New project
     with the extra tools already shown. One place to start anything (consistency, recognition over recall,
     Apple's single hierarchy with progressive disclosure), no second page that lists the same things. */
  window.ethMore = function () { openNew(null, true); };
  document.querySelectorAll("[data-more]").forEach(function (b) { b.addEventListener("click", function () { var go = function () { openNew(b, true); }; if (window.ethPress) window.ethPress(b, go); else go(); }); });
  if (location.hash === "#more") setTimeout(function () { openNew(null, true); }, 0);
})();
