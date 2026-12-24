# mp4box.js 2.4.1 (vendored)

The MP4 parser that export (export-fast.js) and the clip reader (clips.js) use, served from the app's own
origin so a sound-only export works with no network (bug B09). The app tries this copy first and the CDN second.

- Source: https://registry.npmjs.org/mp4box/-/mp4box-2.4.1.tgz (npm integrity
  sha512-0HGX7nXoDIX6FKLVl4a3wtYjBlwqsN3xuQC3GXzNtKp98FXUOhDSq623azsz8DG5ptd9ZXcXodDkgbdMZOjWvw==), the same files as
  https://cdn.jsdelivr.net/npm/mp4box@2.4.1/dist/ (checked byte for byte).
- Files: dist/mp4box.all.mjs and the two modules it imports, dist/styp-9TIZZDLN.mjs and
  dist/rolldown-runtime-w6R9maHv.mjs, unchanged. LICENSE is the package's own (BSD-3-Clause, GPAC / Telecom ParisTech).
- To update: replace all three files from the new version's dist/ together, and change the version in
  export-fast.js and clips.js (MP4BOX_URL and MP4BOX_LOCAL).
