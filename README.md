# Portfolio

Static site with no build step. Open `index.html`, or serve the folder:

    python3 -m http.server 8000

- `content.js` holds the data for every card, list, tab and link: **edit this one**. Copy a `{ ... }` block to add an item, delete it to remove one.
- `index.html` holds the page layout, headings and one-off sentences. Content comes from the CV.
- `render.js` turns `content.js` into HTML; touch it only to change how a card is built.
- `styles.css` sets the palette, gradients and fonts at the top. A project's `color` in `content.js` picks its light there (`[data-color]`): it tints the card, its sketch and the page behind it.
- `main.js` runs the nav highlight, process tabs, project filter, the clock and the copy-email button. Tools in the stack that appear in a project's `tags` become buttons that show those projects.
- `ghostnet.js` is the trained fruit classifier: the weights and a small forward pass, no library. `scenes.js` shows its real feature maps. After retraining, the weights have to be exported again.
- `scenes.js` draws the live sketch on each card (chosen with `scene` in `content.js`) and flies the hero drone. Sketches only run while on screen.
- `swarm.js` is the build animation: the page starts covered (on replay it fades out), cursors gather round the logo, then rebuild it as you scroll. It finds the boxes and text by itself, so new content needs no markup. Everything that can be built goes to the nearest free cursor; cursors without a job leave the screen until they are needed.
  - Once the page is built a few cursors (`friends`) stay with the mouse. They chase and circle it, get knocked away when it runs into them, scatter on a click, and now and then select something nearby to check it.
  - Changing a tab or filter, or double-clicking a card, makes them build that part again (the `rebuild` event).
  - Tune it with the `SWARM` object at the top. Esc skips the build, and Esc again sends the cursors away; the cursor button in the dock turns them off for good (and then the page loads without the build). It is skipped for visitors who prefer reduced motion. To remove it, delete its `<script>` tag and the `prebuild` one in the `<head>`.
- The hero drone is an inline SVG in `.portrait`. Replace it with an `<img>` to use a photo.
- A project's `filter` in `content.js` must match a name in `filters`.
