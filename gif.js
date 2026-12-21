/* ═══════════ GIF (0.163.0) ═══════════
   An animated GIF written on the device, nothing borrowed: every frame
   gets its own 255 colours (median cut over a 15-bit histogram), pixels
   that did not change since the frame before are left see-through so a
   still background costs almost nothing, and the pixels are packed with
   the format's own LZW. encode() asks the app for one drawn frame at a
   time, the same way the video export does. */
(function (global) {
  "use strict";

  /* The colours of one frame. hist counts every 15-bit colour in it; the
     answer is up to `max` colours and, for every colour that occurs, the
     number of the palette entry that stands for it. */
  function quantize(hist, max, first) {
    const bins = [];
    for (let i = 0; i < 32768; i++) if (hist[i]) bins.push(i);
    const n = bins.length;
    const pal = new Uint8Array(768), map = new Uint8Array(32768);
    const boxes = [{ lo: 0, hi: n, pop: 0, axis: 0, span: 0 }];
    const ch = (v, a) => (a === 0 ? v >> 10 : a === 1 ? (v >> 5) & 31 : v & 31);
    const measure = (b) => {
      let pop = 0, r0 = 31, r1 = 0, g0 = 31, g1 = 0, b0 = 31, b1 = 0;
      for (let i = b.lo; i < b.hi; i++) {
        const v = bins[i], r = v >> 10, g = (v >> 5) & 31, bl = v & 31;
        pop += hist[v];
        if (r < r0) r0 = r; if (r > r1) r1 = r;
        if (g < g0) g0 = g; if (g > g1) g1 = g;
        if (bl < b0) b0 = bl; if (bl > b1) b1 = bl;
      }
      // green counts most to the eye, blue least
      const sr = (r1 - r0) * 1.0, sg = (g1 - g0) * 1.4, sb = (b1 - b0) * 0.7;
      b.pop = pop;
      b.axis = sg >= sr && sg >= sb ? 1 : sr >= sb ? 0 : 2;
      b.span = Math.max(sr, sg, sb);
    };
    if (n) measure(boxes[0]);
    const count = new Uint32Array(32);
    while (boxes.length < max) {
      let pick = -1, score = 0;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b.hi - b.lo < 2 || !b.span) continue;
        const s = b.span * Math.sqrt(b.pop);
        if (s > score) { score = s; pick = i; }
      }
      if (pick < 0) break;
      const b = boxes[pick], a = b.axis;
      count.fill(0);
      for (let i = b.lo; i < b.hi; i++) count[ch(bins[i], a)] += hist[bins[i]];
      // the value that halves the box by how many pixels it holds, never leaving a side empty
      let lowest = 31, highest = 0;
      for (let v = 0; v < 32; v++) if (count[v]) { if (v < lowest) lowest = v; if (v > highest) highest = v; }
      let cut = lowest, run = 0;
      for (let v = lowest; v < highest; v++) { run += count[v]; cut = v; if (run * 2 >= b.pop) break; }
      // everything at or under the cut to the left
      let i = b.lo, j = b.hi - 1;
      while (i <= j) {
        if (ch(bins[i], a) <= cut) i++;
        else { const t = bins[i]; bins[i] = bins[j]; bins[j] = t; j--; }
      }
      const right = { lo: i, hi: b.hi, pop: 0, axis: 0, span: 0 };
      b.hi = i;
      measure(b); measure(right);
      boxes.push(right);
    }
    for (let k = 0; k < boxes.length; k++) {
      const b = boxes[k];
      let r = 0, g = 0, bl = 0, pop = 0;
      for (let i = b.lo; i < b.hi; i++) {
        const v = bins[i], c = hist[v];
        r += (v >> 10) * c; g += ((v >> 5) & 31) * c; bl += (v & 31) * c; pop += c;
        map[v] = first + k;
      }
      if (!pop) continue;
      const o = (first + k) * 3, up = (x) => { const q = Math.round(x / pop); return (q << 3) | (q >> 2); };
      pal[o] = up(r); pal[o + 1] = up(g); pal[o + 2] = up(bl);
    }
    return { pal: pal, map: map, used: boxes.length };
  }

  /* The format's LZW, 8-bit pixels in, sub-blocks of at most 255 bytes out. */
  const HSIZE = 9973;
  const hKey = new Int32Array(HSIZE), hVal = new Int16Array(HSIZE);
  function lzw(px, out) {
    const CLEAR = 256, EOI = 257;
    let size = 9, next = 258, acc = 0, bits = 0;
    const block = new Uint8Array(255);
    let fill = 0;
    const byte = (v) => { block[fill++] = v; if (fill === 255) { out.push(255); out.pushBytes(block, 255); fill = 0; } };
    const emit = (code) => {
      acc |= code << bits; bits += size;
      while (bits >= 8) { byte(acc & 255); acc >>>= 8; bits -= 8; }
    };
    hKey.fill(-1);
    out.push(8);
    emit(CLEAR);
    let prefix = px[0];
    for (let i = 1; i < px.length; i++) {
      const c = px[i], key = (prefix << 8) | c;
      let h = key % HSIZE, hit = -1;
      while (hKey[h] !== -1) {
        if (hKey[h] === key) { hit = hVal[h]; break; }
        h++; if (h === HSIZE) h = 0;
      }
      if (hit !== -1) { prefix = hit; continue; }
      emit(prefix);
      if (next < 4096) {
        hKey[h] = key; hVal[h] = next++;
        if (next > (1 << size) && size < 12) size++;
      } else {
        emit(CLEAR);
        hKey.fill(-1); size = 9; next = 258;
      }
      prefix = c;
    }
    emit(prefix);
    emit(EOI);
    if (bits > 0) byte(acc & 255);
    if (fill) { out.push(fill); out.pushBytes(block, fill); }
    out.push(0);
  }

  function sink() {
    const parts = [];
    let buf = new Uint8Array(65536), at = 0;
    const room = (n) => { if (at + n > buf.length) { parts.push(buf.subarray(0, at)); buf = new Uint8Array(Math.max(65536, n)); at = 0; } };
    return {
      push: function (v) { room(1); buf[at++] = v; },
      pushBytes: function (src, n) { room(n); buf.set(n === src.length ? src : src.subarray(0, n), at); at += n; },
      word: function (v) { room(2); buf[at++] = v & 255; buf[at++] = (v >> 8) & 255; },
      text: function (s) { for (let i = 0; i < s.length; i++) this.push(s.charCodeAt(i)); },
      blob: function () { parts.push(buf.subarray(0, at)); return new Blob(parts, { type: "image/gif" }); }
    };
  }

  /* One GIF being written: add(rgba, hundredths of a second) for each
     frame, then finish() for the file. */
  function writer(w, h) {
    const out = sink();
    const total = w * h;
    const hist = new Uint32Array(32768);
    const now = new Uint16Array(total), was = new Uint16Array(total);
    const px = new Uint8Array(total);
    let frames = 0;
    out.text("GIF89a");
    out.word(w); out.word(h);
    out.push(0x70); out.push(0); out.push(0);
    // play for ever
    out.push(0x21); out.push(0xff); out.push(11); out.text("NETSCAPE2.0"); out.push(3); out.push(1); out.word(0); out.push(0);
    return {
      add: function (rgba, delay) {
        hist.fill(0);
        const first = frames > 0;
        let same = 0;
        for (let i = 0, p = 0; i < total; i++, p += 4) {
          const v = ((rgba[p] >> 3) << 10) | ((rgba[p + 1] >> 3) << 5) | (rgba[p + 2] >> 3);
          now[i] = v;
          if (first && was[i] === v) same++; else hist[v]++;
        }
        // colour 0 is "leave what was there"; the frame's own colours start at 1
        const q = quantize(hist, 255, 1);
        if (first) for (let i = 0; i < total; i++) px[i] = was[i] === now[i] ? 0 : q.map[now[i]];
        else for (let i = 0; i < total; i++) px[i] = q.map[now[i]];
        was.set(now);
        out.push(0x21); out.push(0xf9); out.push(4);
        out.push(first ? 0x05 : 0x04);   // keep the last frame under this one; colour 0 see-through after the first
        out.word(Math.max(2, Math.round(delay)));
        out.push(0); out.push(0);
        out.push(0x2c); out.word(0); out.word(0); out.word(w); out.word(h);
        out.push(0x87);   // this frame's own 256 colours
        out.pushBytes(q.pal, 768);
        lzw(px, out);
        frames++;
        return { colours: q.used, same: same };
      },
      finish: function () { out.push(0x3b); return out.blob(); },
      get frames() { return frames; }
    };
  }

  /* opts: { canvas, fps, duration, renderFrame(t) (a promise), cancelled(),
     onProgress(done, all) }. Null if it was cancelled. */
  async function encode(opts) {
    const cv = opts.canvas, w = cv.width, h = cv.height;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    const fps = opts.fps || 12;
    const all = Math.max(1, Math.round(opts.duration * fps));
    const g = writer(w, h);
    for (let k = 0; k < all; k++) {
      if (opts.cancelled && opts.cancelled()) return null;
      await opts.renderFrame(k / fps);
      // hundredths of a second, spread so the whole GIF keeps its real length
      const delay = Math.round(((k + 1) * 100) / fps) - Math.round((k * 100) / fps);
      g.add(ctx.getImageData(0, 0, w, h).data, delay);
      if (opts.onProgress) opts.onProgress(k + 1, all);
      if (k % 2 === 1) await new Promise((r) => setTimeout(r, 0));   // the page stays alive, Cancel still answers
    }
    return g.finish();
  }

  global.SenotelGif = { encode: encode, writer: writer, quantize: quantize };
})(typeof window !== "undefined" ? window : globalThis);
