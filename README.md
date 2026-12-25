# mplshassan.surge.sh

Plain HTML, CSS and JS. No build step.

## Deploy
    cp index.html 200.html
    surge

`200.html` is what surge serves for `/projects`, `/resume` and `/contact`. It must match `index.html`.

## Where things live
- `index.html`: home, projects, résumé, contact (edit this, never `200.html`)
- `assets/css/site.css`: fonts, type scale, colors, header, footer, entry lists
- `assets/css/main.css`: main page only. `assets/css/blog.css`: posts only

## New blog post
1. Copy `blog/_template/index.html` to `blog/<slug>/index.html` and replace the CAPITALS.
2. Add an entry at the top of `blog/index.html` (newest first, same date and summary).

Rules:
- Lead, meta description and index summary are the same sentence.
- Dates read `December 24, 2026`, with the matching `datetime="2026-12-24"`.
- Headings are `h2` and `h3` only; `toc.js` builds the side menu from them.
- References go last, numbered, cited as `[1]`.
- Charts and examples get a caption. Equations are MathML.
