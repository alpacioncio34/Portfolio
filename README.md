# Portfolio

Static site with no build step. Open `index.html`, or serve the folder:

    python3 -m http.server 8000

- `index.html` holds all the content. Content comes from the CV.
- `styles.css` sets the palette and fonts at the top.
- `main.js` runs the nav highlight, process tabs, project filter and copy-email button.
- `swarm.js` is the build animation: cursors blank the page and rebuild it as you scroll. It finds the boxes and text by itself, so new content needs no markup. Tune it with the `SWARM` object at the top; delete its `<script>` tag to turn it off. Cursors with nothing left to build circle the mouse (`orbit*` settings); Esc skips the build, and Esc again sends them away. It is skipped for visitors who prefer reduced motion.
- The hero illustration is an inline SVG in `.portrait`. Replace it with an `<img>` to use a photo.
- Projects are `.project` cards; `data-cat` ties them to the filter buttons.
