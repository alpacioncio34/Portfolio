# Portfolio

Static site with no build step. Open `index.html`, or serve the folder:

    python3 -m http.server 8000

- `content.js` holds the data for every card, list, tab and link: **edit this one**. Copy a `{ ... }` block to add an item, delete it to remove one.
- `index.html` holds the page layout, headings and one-off sentences. Content comes from the CV.
- `render.js` turns `content.js` into HTML; touch it only to change how a card is built.
- `styles.css` sets the palette and fonts at the top.
- `main.js` runs the nav highlight, process tabs, project filter and copy-email button.
- `swarm.js` is the build animation: the page starts covered (on replay it fades out), cursors gather round the logo, then rebuild it as you scroll. It finds the boxes and text by itself, so new content needs no markup. Tune it with the `SWARM` object at the top (`fadeOut`, `gather` and `dissolve` set the transitions, `tourSpeed` and `tourCrawl` the auto-scroll); delete its `<script>` tag and the `prebuild` one in the `<head>` to turn it off. Cursors with nothing left to build circle the mouse (`orbit*` settings); Esc skips the build, and Esc again sends them away. It is skipped for visitors who prefer reduced motion.
- The hero illustration is an inline SVG in `.portrait`. Replace it with an `<img>` to use a photo.
- A project's `filter` in `content.js` must match a name in `filters`.
