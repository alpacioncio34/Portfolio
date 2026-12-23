# Portfolio

Static site with no build step. Open `index.html`, or serve the folder:

    python3 -m http.server 8000

- `content.js` holds the data for every card, list, tab and link: **edit this one**. Copy a `{ ... }` block to add an item, delete it to remove one.
- `index.html` holds the page layout, headings and one-off sentences. Content comes from the CV.
- `render.js` turns `content.js` into HTML; touch it only to change how a card is built.
- `styles.css` sets the palette and fonts at the top.
- `main.js` runs the nav highlight, process tabs, project filter, the clock and the copy-email button. Tools in the stack that appear in a project's `tags` become buttons that show those projects.
- `scenes.js` draws the live sketch on each card (chosen with `scene` in `content.js`) and flies the hero drone. Sketches only run while on screen.
- `swarm.js` is the build animation: the page starts covered (on replay it fades out), cursors gather round the logo, then rebuild it as you scroll. It finds the boxes and text by itself, so new content needs no markup. Cursors with nothing to build are a flock with real momentum: they chase and circle the mouse, get knocked away when it runs into them, bump into each other, and scatter on a click. Tune it with the `SWARM` object at the top. Esc skips the build, and Esc again sends the cursors away; the cursor button in the dock turns them off for good (and then the page loads without the build). Delete its `<script>` tag and the `prebuild` one in the `<head>` to remove it. It is skipped for visitors who prefer reduced motion.
- The hero drone is an inline SVG in `.flyer`. Replace it with an `<img>` to use a photo.
- A project's `filter` in `content.js` must match a name in `filters`.
