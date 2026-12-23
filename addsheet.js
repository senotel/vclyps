/* addsheet.js: the one "Add videos" sheet (0.93.0), used by the home page, the AI app and the editor.
   Tiles like a phone's share sheet: the device first (Gallery, Camera, Files on a phone; one button on a
   computer), then every connected service with its real logo (brand/sources, CC0 from gilbarbara/logos).
   Gallery asks for photos and videos only, which is what opens the phone's own photo picker (iOS Photos with
   every album and iCloud; Android's picker with Google Photos and the other gallery apps). Files adds one other
   type, which sends Android to its file browser, where every other gallery and storage app is listed.
   window.EthAdd.open({ title, ways, onFiles, sources }) ; window.EthAdd.icon(name) for other sheets. */
(function () {
  "use strict";
  const svg = (body) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  // 0.102.3: the app's own icon style, thin line icons on flat soft squares (they were filled glyphs on gradients)
  const GLYPH = {
    gallery: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 15.5l-4.6-4.6a1.2 1.2 0 0 0-1.7 0L6 19.6"/>'),
    camera: svg('<rect x="2.5" y="6" width="13.5" height="12" rx="3"/><path d="M16 10.4l4.6-2.7a.6.6 0 0 1 .9.5v7.6a.6.6 0 0 1-.9.5L16 13.6"/>'),
    files: svg('<path d="M3 7.6A2.6 2.6 0 0 1 5.6 5h3.6c.5 0 .9.2 1.2.5l1.6 1.7h6.4A2.6 2.6 0 0 1 21 9.8v7.6a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 17.4z"/>'),
    computer: svg('<rect x="3" y="4" width="18" height="12" rx="2.6"/><path d="M8.5 20h7M12 16v4"/>')
  };
  const SOURCES = [["drive", "Google Drive", "google-drive"], ["dropbox", "Dropbox", "dropbox"], ["zoom", "Zoom", "zoom"], ["vimeo", "Vimeo", "vimeo"]];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const touch = () => matchMedia("(pointer: coarse)").matches;
  const base = () => (document.querySelector("base") || {}).href || location.href;
  function icon(name) {
    if (GLYPH[name]) return `<span class="ea-ic ea-ic-${name}">${GLYPH[name]}</span>`;
    const s = SOURCES.find((x) => x[0] === name);
    return s ? `<span class="ea-ic ea-ic-brand"><img src="${new URL("brand/sources/" + s[2] + ".svg", base()).href}" alt="" width="30" height="30"></span>` : "";
  }

  const CSS = `
  .ea-veil{position:fixed;inset:0;z-index:2000;display:none;align-items:flex-end;justify-content:center;background:rgba(12,11,10,.42);
    --ea-bg:#fff;--ea-ink:#111210;--ea-t1:#6f6c64;--ea-hair:#e7e4dd;--ea-tile:#f4f2ed;font-family:"Switzer",-apple-system,"Segoe UI",Roboto,sans-serif}
  body.dark .ea-veil{--ea-bg:#191816;--ea-ink:#f1eee7;--ea-t1:#9b978d;--ea-hair:#2c2a26;--ea-tile:#24221e}
  .ea-veil.open{display:flex}
  .ea-sheet{width:100%;max-width:520px;padding:6px 20px max(22px,env(safe-area-inset-bottom));border-radius:16px 16px 0 0;background:var(--ea-bg);color:var(--ea-ink);
    transform:translateY(28px);opacity:0;transition:transform .28s cubic-bezier(.2,.8,.2,1),opacity .2s ease}
  .ea-veil.in .ea-sheet{transform:none;opacity:1}
  @media (min-width:761px){.ea-veil{align-items:center}.ea-sheet{border-radius:16px;padding:6px 24px 24px;border:1px solid var(--ea-hair)}}
  .ea-grip{width:36px;height:4px;margin:6px auto 2px;border-radius:2px;background:var(--ea-hair)}
  @media (min-width:761px){.ea-grip{display:none}}
  .ea-head{display:flex;align-items:flex-start;gap:8px;min-height:54px;padding:10px 0 6px}
  .ea-head h2{flex:1;min-width:0;margin:0;padding-top:9px;font-size:19px;font-weight:600;line-height:1.25;letter-spacing:-.02em}
  .ea-note{margin:-2px 0 12px;font-size:14px;line-height:1.4;color:var(--ea-t1)}
  .ea-note:empty{display:none}
  .ea-x{display:grid;place-items:center;width:44px;height:44px;margin-right:-10px;border:0;border-radius:10px;background:none;color:var(--ea-t1);cursor:pointer}
  .ea-x:hover{color:var(--ea-ink)}
  .ea-label{margin:14px 0 10px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ea-t1)}
  .ea-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px 8px}
  .ea-tile{display:flex;flex-direction:column;align-items:center;gap:8px;min-height:44px;padding:8px 2px 6px;border:0;border-radius:14px;background:none;color:var(--ea-ink);
    font:inherit;font-size:13px;font-weight:500;letter-spacing:-.01em;text-align:center;cursor:pointer;transition:background .12s ease}
  .ea-tile:hover{background:var(--ea-tile)}
  .ea-tile:active .ea-ic{scale:.92}
  .ea-tile:disabled{opacity:.45;cursor:default}
  .ea-ic{display:grid;place-items:center;width:56px;height:56px;border-radius:16px;transition:scale .22s cubic-bezier(0.2, 0, 0, 1)}
  .ea-ic-gallery,.ea-ic-computer{background:#dc143c;color:#fff}
  .ea-ic-camera,.ea-ic-files{background:rgba(127,120,110,.14);color:var(--ea-ink)}
  .ea-ic-brand{background:var(--ea-tile);border:1px solid var(--ea-hair)}
  .ea-wide{grid-template-columns:1fr}
  .ea-wide .ea-tile{flex-direction:row;gap:14px;padding:10px 12px;font-size:15px;text-align:left;background:var(--ea-tile)}
  .ea-wide .ea-tile:hover{filter:brightness(.98)}
  .ea-two span{display:grid;gap:2px}.ea-two b{font-weight:600}.ea-two i{font-style:normal;font-size:13px;color:var(--ea-t1)}
  .ea-two{min-height:76px}
  .ea-foot{display:flex;align-items:center;gap:12px;min-height:22px;margin-top:14px}
  .ea-status{flex:1;margin:0;font-size:13px;color:var(--ea-t1)}
  .ea-cancel{border:0;background:none;color:var(--ea-ink);font:inherit;font-size:13px;font-weight:600;text-decoration:underline;cursor:pointer;min-height:44px}
  @media (prefers-reduced-motion:reduce){.ea-sheet{transition:none;transform:none;opacity:1}}`;

  let root, opts, ctl;
  function ensure() {
    if (root) return root;
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement("div");
    root.className = "ea-veil";
    root.innerHTML = '<div class="ea-sheet" role="dialog" aria-modal="true" aria-labelledby="eaTitle"><div class="ea-grip"></div><div class="ea-head"><h2 id="eaTitle">Add videos</h2>' +
      '<button type="button" class="ea-x" data-eaclose aria-label="Close"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<p class="ea-note" id="eaNote"></p><div class="ea-body"></div><div class="ea-foot"><p class="ea-status" role="status"></p><button type="button" class="ea-cancel" hidden>Cancel</button></div></div>';
    root.addEventListener("click", (e) => { if (e.target === root || e.target.closest("[data-eaclose]")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("open")) close(); });
    root.querySelector(".ea-cancel").addEventListener("click", () => { if (ctl) ctl.abort(); });
    document.body.appendChild(root);
    return root;
  }
  const status = (t) => { root.querySelector(".ea-status").textContent = t || ""; };

  function picker(accept, capture) {
    const i = document.createElement("input");
    i.type = "file"; i.multiple = !capture; i.accept = accept; i.hidden = true;
    if (capture) i.setAttribute("capture", "environment");
    i.addEventListener("change", () => { const f = Array.from(i.files || []); i.remove(); if (f.length) opts.onFiles(f); });
    document.body.appendChild(i);
    i.click();   // inside the tap, which browsers require
  }

  /* 0.105.20 (admin: "why is there only camera and files?"): 0.105.16 added a non-media type on Android to get
     the app list (Gallery, Google Photos, Files); Chrome answers that with only Camera and Files. Taken back out:
     photos and videos only, so Android opens its own photo picker, which shows everything on the phone (what the
     Gallery app shows) and the Google Photos library. A website can't list other apps; that needs a native app.
     vcGalleryAccept stays as a pass-through so its callers keep working. */
  const galleryAccept = (a) => a;
  window.vcGalleryAccept = galleryAccept;
  /* 0.106.4 (admin: "when people click gallery i want them to be able to pick between these two things, google
     photos and their default gallery, nothing else"): Gallery opens a second step with exactly two choices.
       Your gallery    the phone's own photo picker (photos and videos only, which is what opens it)
       Google Photos   Google's Photos Picker (sources.js); it works once Google Photos is connected there
     On the public site the second step only shows while Google Photos is connected: one choice is not a choice.
     EthAdd.gallery({ accept, onFiles, title }) is the same step for the other add sheets. */
  /* 0.106.16 (owner: "take Google Photos completely out ... only their gallery apps ... don't need to ask for
     access"): Gallery opens the phone's own gallery picker, at once, with nothing asked and nothing in between. */
  function gallery(o) {
    if (o) opts = Object.assign({ onFiles: () => {} }, o);
    close();
    picker(galleryAccept((o && o.accept) || "image/*,video/*"));
  }
  const DEFAULT_WAYS = { gallery: "image/*,video/*", files: "video/*,image/*,audio/*,.mov,.mkv,.heic", camera: "video/*" };
  function open(o) {
    opts = Object.assign({ title: "Add videos", ways: DEFAULT_WAYS, onFiles: () => {}, sources: ["drive", "dropbox"] }, o || {});
    const w = Object.assign({}, DEFAULT_WAYS, opts.ways || {});
    ensure();
    root.querySelector("#eaTitle").textContent = opts.title;
    root.querySelector("#eaNote").textContent = opts.note || "";   // 0.107.1: the details, in smaller type under a short title
    const dev = touch()
      ? [w.gallery ? ["gallery", "Gallery"] : null, w.camera ? ["camera", "Camera"] : null, ["files", "Files"]].filter(Boolean)
      : [["computer", "Choose from this computer"]];
    const tile = (k, l) => `<button type="button" class="ea-tile" data-ea="${k}">${icon(k)}<span>${esc(l)}</span></button>`;
    root.querySelector(".ea-body").innerHTML = `<div class="ea-grid${touch() ? "" : " ea-wide"}">${dev.map(([k, l]) => tile(k, l)).join("")}</div><div class="ea-more" hidden><p class="ea-label">Connected</p><div class="ea-grid ea-src"></div></div>`;
    status(""); root.querySelector(".ea-cancel").hidden = true;
    if (window.SenotelSources && opts.sources.length) {
      SenotelSources.warm && SenotelSources.warm();
      SenotelSources.available().then((av) => {
        const on = SOURCES.filter(([k]) => opts.sources.includes(k) && av[k]);
        if (!on.length) return;
        root.querySelector(".ea-src").innerHTML = on.map(([k, l]) => tile(k, l)).join("");
        root.querySelector(".ea-more").hidden = false;
      }).catch(() => {});
    }
    root.querySelector(".ea-body").onclick = (e) => {
      const b = e.target.closest("[data-ea]"); if (!b || ctl) return;
      const k = b.dataset.ea;
      if (k === "gallery") gallery({ accept: w.gallery, onFiles: opts.onFiles });
      else if (k === "camera") { close(); picker(w.camera, true); }
      else if (k === "files" || k === "computer") { close(); picker(w.files); }
      else if (opts.onSource && opts.onSource(k)) close();
      else runSource(k, b.textContent.trim());
    };
    root.classList.add("open");
    requestAnimationFrame(() => root.classList.add("in"));
    // the phone's Back closes the sheet (and only the sheet), like every other page in the app
    if (!history.state || !history.state.ea) histOverlay().open("ea");
    // keyboard users start on the first tile; on a phone no ring is drawn round Gallery (0.103.6)
    const first = root.querySelector(".ea-tile"); if (first && !touch()) first.focus({ preventScroll: true });
  }
  async function runSource(k, label) {
    const S = window.SenotelSources;
    ctl = new AbortController();
    root.querySelectorAll(".ea-tile").forEach((t) => { t.disabled = true; });
    root.querySelector(".ea-cancel").hidden = false;
    status("Opening " + label + "...");
    const o = { signal: ctl.signal, onProgress: (got, total) => status("Downloading " + (got / 1048576).toFixed(1) + (total ? " of " + (total / 1048576).toFixed(1) : "") + " MB") };
    try {
      const got = k === "drive" ? await S.fromDrive(o) : k === "dropbox" ? await S.fromDropbox(o)
        : await (S[k] && S[k].pick ? S[k].pick(o) : Promise.reject(new Error(label + " opens in the editor's Add media.")));
      const f = Array.isArray(got) ? got : got ? [got] : [];
      ctl = null; await close();
      if (f.length) opts.onFiles(f);
    } catch (err) {
      ctl = null;
      root.querySelectorAll(".ea-tile").forEach((t) => { t.disabled = false; });
      root.querySelector(".ea-cancel").hidden = true;
      status(err && err.name === "AbortError" || (S.Cancelled && err instanceof S.Cancelled) ? "" : (err && err.message) || "That didn't open. Try again.");
    }
  }
  // fromPop: Back already took the sheet's history entry; otherwise give it back, so Back is not spent on a closed sheet
  function histOverlay() { return window.ethHist || (window.ethHist = (() => {   // a function: hoisted, so usable from any point of this file
    /* An overlay's place in the history (shared by addsheet, Settings, account, sign in, sheets, Results, onboarding).
       open(k) adds an entry, or takes over the one an overlay has just given back; close(k) gives it back: Back runs a
       moment later, unless another overlay took the entry over first (an overlay that opens the next one at once).
       close resolves once that Back has landed, for a page that must open after it with an entry of its own. */
    const mark = (st) => Object.assign({}, st || {});
    return {
      open(k) { const st = mark(history.state), spent = st.spent; delete st.spent; st[k] = 1; try { if (spent) history.replaceState(st, ""); else history.pushState(st, ""); } catch (e) {} },
      close(k) {
        if (!(history.state && history.state[k])) return Promise.resolve();
        const st = mark(history.state); delete st[k]; st.spent = 1;
        try { history.replaceState(st, ""); } catch (e) {}
        return new Promise((ok) => setTimeout(() => {
          if (!(history.state && history.state.spent)) { ok(); return; }
          const t = setTimeout(ok, 600); window.addEventListener("popstate", () => { clearTimeout(t); ok(); }, { once: true });
          try { history.back(); } catch (e) { ok(); }
        }, 0));
      }
    };
  })()); }
  function close(fromPop) {
    if (!root) return; if (ctl) ctl.abort();
    const was = root.classList.contains("open");
    root.classList.remove("in", "open");
    // resolves once Back has landed, so a page opened next keeps its own history entry
    return was && fromPop !== true ? histOverlay().close("ea") : Promise.resolve();
  }
  window.addEventListener("popstate", () => { if (root && root.classList.contains("open") && !(history.state && history.state.ea)) close(true); });

  window.EthAdd = { open, close, icon, gallery };
})();
