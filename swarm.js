// A swarm of design-tool cursors that blanks the page and rebuilds it as you scroll.
// It works on the live DOM: boxes are hidden with a class, text with the CSS Custom Highlight API,
// so layout, links and screen readers are unaffected. Cursors and guides are drawn on one canvas.
(() => {
  const SWARM = {
    agents: 18,       // cursors on desktop
    agentsSmall: 9,   // cursors on phones
    travel: 1500,     // cursor speed between jobs, px/s
    msPerChar: 20,    // typing speed
    fadeOut: 700,     // ms for the live page to fade away on replay
    gather: 1300,     // ms the cursors then circle the logo before they start
    dissolve: 450,    // ms for a placeholder to melt into the real thing
    tourSpeed: 230,   // auto-scroll past finished parts, px/s
    tourCrawl: 80,    // auto-scroll while something on screen is being built, px/s
    tourDelay: 1500,  // ms before auto-scroll starts
    guideEvery: 5000, // ms between ruler guides
    orbitRadius: 110, // idle cursors circle the mouse at this distance, px
    orbitTurn: 7000,  // ms per lap
    orbitLag: 160,    // how loosely they follow, ms
  };
  const NAMES = ["Lola", "Kai", "Noor", "Jonas", "Vera", "Iker", "Mina", "Otto", "Sol"];
  const COLORS = ["#ff5a36", "#a66bff", "#25b8ff", "#17c98a", "#ff7d95", "#ffc81a", "#ec4d8b", "#ff9422", "#12bfd0"];
  const BLUE = "#1c96ff", ORANGE = "#ff4d2e";
  const { max, min, random, hypot, round, PI } = Math;
  const clamp = (v, a, b) => min(max(v, a), b);
  const ease = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const hl = window.Highlight && CSS.highlights ? new Highlight() : null;
  if (hl) CSS.highlights.set("unbuilt", hl);

  let run = null; // state of the current build, null when the page is live

  // ---------- reading the page into layers ----------
  const visible = (c) => c && c !== "transparent" && !/(,\s*0|\/\s*0)\)$/.test(c);
  function hasBox(el) {
    const s = getComputedStyle(el);
    if (visible(s.backgroundColor) || s.backgroundImage !== "none") return true;
    if (["Top", "Right", "Bottom", "Left"].some((k) => parseFloat(s[`border${k}Width`]) && visible(s[`border${k}Color`]))) return true;
    return ["::before", "::after"].some((p) => !["none", "normal"].includes(getComputedStyle(el, p).content));
  }
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());

  function collect() {
    const layers = [];
    const walk = (el, dep, inText) => {
      if (el.matches(".rings, [hidden]") || !el.getClientRects().length) return;
      const add = (kind, d) => {
        const l = { kind, el, dep: d, done: false, taken: false };
        layers.push(l);
        return l;
      };
      if (el.matches("svg, img")) return void (add("media", dep).solid = true);
      let box = dep;
      if (!el.matches("section, main") && hasBox(el)) {
        box = add("box", dep);
        // Repeated components are duplicated from their first sibling.
        const twin = [...el.parentElement.children].find((s) => s.tagName === el.tagName && s.className === el.className && s.getClientRects().length && hasBox(s));
        if (twin && twin !== el && el.offsetWidth > 20) box.twin = twin;
        // Boxes that are only an outline get no grey placeholder.
        const s = getComputedStyle(el);
        box.solid = visible(s.backgroundColor) || s.backgroundImage !== "none" || el.matches(".portrait");
        box.radius = parseFloat(s.borderTopLeftRadius) || 0;
      }
      if (!inText && ownText(el)) {
        const l = add("text", box);
        l.nodes = [];
        l.length = 0;
        const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (tw.nextNode()) { l.nodes.push([tw.currentNode, l.length]); l.length += tw.currentNode.length; }
        l.range = document.createRange();
        l.range.selectNodeContents(el);
        inText = true;
      }
      for (const c of el.children) walk(c, box, inText);
    };
    walk(document.querySelector(".dock"), null, false);
    walk(document.querySelector("main"), null, false);
    layers.forEach((l) => {
      l.inside = layers.filter((k) => k !== l && l.el.contains(k.el));
      if (l.twin) l.source = layers.filter((k) => l.twin.contains(k.el));
    });
    return layers;
  }

  function hide(l) {
    if (l.kind === "box") l.el.classList.add("sw-nobox");
    else if (l.kind === "media") l.el.classList.add("sw-nomedia");
    else if (hl) hl.add((l.rest = l.range.cloneRange()));
    else l.el.classList.add("sw-notext");
  }
  function show(l) {
    if (l.done) return;
    l.done = true;
    if (run) run.count++;
    l.el.classList.remove(l.kind === "box" ? "sw-nobox" : l.kind === "media" ? "sw-nomedia" : "sw-notext");
    if (l.rest) hl.delete(l.rest);
    l.stale = null;
  }
  const at = (l, i) => {
    const [node, from] = l.nodes.findLast(([, f]) => f <= i) || l.nodes[0];
    return [node, clamp(i - from, 0, node.length)];
  };
  function typeTo(l, i) {
    if (!l.rest) return;
    hl.delete(l.rest);
    l.rest.setStart(...at(l, i));
    hl.add(l.rest);
  }
  function caretRect(l, i) {
    const [node, o] = at(l, max(i - 1, 0));
    const r = document.createRange();
    r.setStart(node, o);
    r.setEnd(node, min(o + 1, node.length));
    const b = r.getBoundingClientRect();
    return b.height ? b : l.range.getBoundingClientRect();
  }
  // Show layers that were never built (skipping): melt them in together.
  function reveal(layers) {
    if (layers.some((l) => !l.done)) crossfade(() => layers.forEach(show));
  }
  const rectOf = (l) => (l.range || l.el).getBoundingClientRect();

  // ---------- sound (off until asked for) ----------
  let audio = null, lastTick = 0;
  function blip(freq, vol, len) {
    if (!audio || audio.state !== "running" || audio.currentTime - lastTick < 0.035) return;
    lastTick = audio.currentTime;
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = "triangle";
    o.frequency.value = freq * (0.92 + random() * 0.16);
    g.gain.setValueAtTime(vol, lastTick);
    g.gain.exponentialRampToValueAtTime(0.0001, lastTick + len);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(lastTick + len);
  }

  // ---------- jobs: generators that yield once per frame ----------
  function* travel(a, target) {
    const x = a.x, y = a.y, p = target();
    const d = hypot(p.x - x, p.y - y), time = clamp((d / SWARM.travel) * 1000, 160, 650);
    const bend = (random() - 0.5) * min(d * 0.35, 120);
    for (let t = 0; t < time; t += run.dt) {
      const k = ease(t / time), q = target(), b = Math.sin(k * PI) * bend;
      a.x = mix(x, q.x, k) - (b * (q.y - y)) / (d || 1);
      a.y = mix(y, q.y, k) + (b * (q.x - x)) / (d || 1);
      yield;
    }
    Object.assign(a, target());
  }
  function* hold(ms) { for (let t = 0; t < ms; t += run.dt) yield; }

  function* drawBox(a, l) {
    a.shape = "cross";
    yield* travel(a, () => { const r = rectOf(l); return { x: r.left, y: r.top }; });
    const r0 = rectOf(l), time = clamp(260 + hypot(r0.width, r0.height) * 0.6, 280, 850);
    for (let t = 0; t < time && !l.done; t += run.dt) {
      const k = ease(t / time), r = rectOf(l), w = r.width * k, h = r.height * k;
      a.x = r.left + w; a.y = r.top + h;
      run.draw.push(() => { if (l.solid) placeholder(l, r.left, r.top, w, h); selection(r.left, r.top, w, h, true); });
      yield;
    }
    show(l);
    settle(l, l.solid);
    blip(420, 0.05, 0.09);
    a.shape = "arrow";
    yield* hold(120);
  }
  // The placeholder and its selection frame fade out over the finished layer; the cursor is free to go.
  const settle = (l, solid) => run.fades.push({ l, solid, t: 0 });

  function* typeText(a, l) {
    a.shape = "ibeam";
    yield* travel(a, () => { const r = rectOf(l); return { x: r.left + min(r.width / 2, 40), y: r.top + min(r.height / 2, 16) }; });
    if (l.stale) { // text carried over from the duplicate: select it, then type over it
      l.selected = true;
      yield* hold(260);
      l.stale = null;
    }
    const time = clamp(l.length * SWARM.msPerChar, 220, 2000);
    let shown = -1;
    for (let t = 0; t < time && !l.done; t += run.dt) {
      const n = Math.floor((l.length * t) / time);
      if (n !== shown) { typeTo(l, n); shown = n; blip(1500, 0.012, 0.03); }
      const r = rectOf(l), c = caretRect(l, n), x = n ? c.right : r.left;
      k = 1 - Math.exp(-run.dt / 60);
      a.x = mix(a.x, x + 6, k); a.y = mix(a.y, c.top + c.height * 0.75, k);
      run.draw.push(() => {
        frameRect(r.left - 2, r.top - 1, r.width + 4, r.height + 2, BLUE, 1);
        ctx.fillStyle = "#fff";
        ctx.fillRect(x + 1, c.top + c.height * 0.1, 1.5, c.height * 0.8);
      });
      yield;
    }
    show(l);
    settle(l);
    a.shape = "arrow";
  }

  function* duplicate(a, l) {
    a.shape = "arrow";
    const grip = (r) => ({ x: r.left + r.width * 0.55, y: r.top + r.height * 0.55 });
    const src = () => l.twin.getBoundingClientRect();
    yield* travel(a, () => grip(src()));
    if (l.done) return;
    a.shape = "dup";
    const s0 = src(), d0 = rectOf(l);
    const ghost = l.twin.cloneNode(true);
    ghost.classList.add("sw-ghost");
    ghost.setAttribute("aria-hidden", "true");
    ghost.inert = true;
    ghost.style.cssText = `width:${s0.width}px;height:${s0.height}px`;
    l.twin.parentElement.append(ghost);
    try {
      const time = clamp(280 + hypot(d0.left - s0.left, d0.top - s0.top) * 0.7, 320, 800);
      for (let t = 0; t < time && !l.done; t += run.dt) {
        const k = ease(t / time), s = src(), d = rectOf(l);
        const x = mix(s.left, d.left, k), y = mix(s.top, d.top, k);
        ghost.style.transform = `translate(${x}px, ${y}px)`;
        ghost.style.opacity = mix(0.7, 1, k);
        Object.assign(a, grip({ left: x, top: y, width: s.width, height: s.height }));
        run.draw.push(() => {
          frameRect(s.left, s.top, s.width, s.height, ORANGE, 1);
          frameRect(x, y, s.width, s.height, ORANGE, 1.5);
          const gap = round(max(x - s.right, y - s.bottom));
          if (gap > 0) pill(gap, (x + s.left + s.width) / 2, (y + s.top) / 2 + s.height / 2, ORANGE);
        });
        yield;
      }
    } finally { ghost.remove(); }
    if (l.done) return;
    const old = l.source.filter((k) => k.kind === "text");
    l.inside.concat(l).filter((k) => k.kind === "text" && !k.done).forEach((k, i) => old[i] && (k.stale = staleText(old[i].el)));
    [l, ...l.inside].forEach((k) => k.kind !== "text" && show(k));
    settle(l);
    blip(560, 0.05, 0.1);
    a.shape = "arrow";
    yield* hold(80);
  }

  function* pullGuide(a, l) {
    a.shape = "ew";
    yield* travel(a, () => ({ x: 10, y: clamp(rectOf(l).top + 40, 60, innerHeight - 60) }));
    for (let t = 0; t < 2100; t += run.dt) {
      const x = rectOf(l).left, k = ease(min(t / 750, 1)), gx = mix(10, x, k), fade = min(1, t / 200, (2100 - t) / 300);
      if (t < 850) a.x = gx; else a.shape = "arrow";
      run.draw.push(() => { rulers(fade, gx); guide(gx, k === 1, fade); });
      yield;
    }
  }

  function* wander(a) {
    const tx = clamp(a.x + (random() - 0.5) * 420, 40, innerWidth - 60);
    const ty = clamp(a.y + (random() - 0.5) * 320, 60, innerHeight - 90);
    yield* travel(a, () => ({ x: tx, y: ty }));
    yield* hold(200 + random() * 700);
  }

  // Nothing left to build on screen: join the ring around the visitor's mouse.
  function* orbit(a) {
    a.orbiting = true;
    for (let t = 0; t < 150 && mouse.active; t += run.real) { // short turns, so new work is picked up quickly
      const ring = run.agents.filter((b) => b.orbiting);
      const angle = (ring.indexOf(a) / ring.length + run.clock / SWARM.orbitTurn) * 2 * PI;
      const k = 1 - Math.exp(-run.real / SWARM.orbitLag);
      a.x = mix(a.x, mouse.x + Math.cos(angle) * SWARM.orbitRadius, k);
      a.y = mix(a.y, mouse.y + Math.sin(angle) * SWARM.orbitRadius, k);
      yield;
    }
  }
  // Opening: fly in from the edges and circle the logo while the page fades away.
  function* gather(a) {
    a.orbiting = true;
    const i = run.agents.indexOf(a), radius = SWARM.orbitRadius * (0.8 + random() * 0.6);
    for (let t = 0; ; t += run.real) {
      const angle = (i / run.agents.length + t / 2600) * 2 * PI;
      const k = 1 - Math.exp(-run.real / mix(1100, 200, ease(min(t / 900, 1)))); // slow to leave, then keen
      a.x = mix(a.x, innerWidth / 2 + Math.cos(angle) * radius, k);
      a.y = mix(a.y, innerHeight / 2 + Math.sin(angle) * radius, k);
      yield;
    }
  }
  const mouse = { x: 0, y: 0, active: false };
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") Object.assign(mouse, { x: e.clientX, y: e.clientY, active: true });
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { mouse.active = false; });

  // ---------- drawing ----------
  const canvas = document.createElement("canvas");
  canvas.className = "swarm";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  function fit() {
    const d = min(devicePixelRatio || 1, 2), w = round(innerWidth * d), h = round(innerHeight * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  function frameRect(x, y, w, h, color, lw) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.strokeRect(x, y, w, h);
  }
  function pill(text, x, y, color) {
    ctx.font = "700 11px system-ui, sans-serif";
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, 18, 3); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 9.5);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  }
  function placeholder(l, x, y, w, h) {
    ctx.fillStyle = "#3b3b41";
    ctx.beginPath(); ctx.roundRect(x, y, w, h, min(l.radius || 0, w / 2, h / 2)); ctx.fill();
  }
  function paintFade(f) {
    const r = rectOf(f.l), k = f.t / SWARM.dissolve;
    if (r.bottom < 0 || r.top > innerHeight) return;
    ctx.save();
    if (f.solid) { ctx.globalAlpha = 1 - ease(k); placeholder(f.l, r.left, r.top, r.width, r.height); }
    ctx.globalAlpha = 1 - ease(clamp(k * 1.6 - 0.6, 0, 1)); // the frame lingers, then goes
    selection(r.left, r.top, r.width, r.height, true);
    ctx.restore();
  }
  function selection(x, y, w, h, label) {
    frameRect(x, y, w, h, BLUE, 1.25);
    if (w < 24) return;
    for (const [hx, hy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
      ctx.fillStyle = "#fff"; ctx.fillRect(hx - 3, hy - 3, 6, 6);
      frameRect(hx - 3, hy - 3, 6, 6, BLUE, 1);
    }
    if (label) pill(`${round(w)} × ${round(h)}`, x + w / 2, y + h + 8, BLUE);
  }
  function guide(x, snapped, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = snapped ? ORANGE : BLUE;
    ctx.lineWidth = 1;
    if (!snapped) ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, innerHeight); ctx.stroke();
    ctx.restore();
  }
  function rulers(alpha, mark) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#1b1b1d";
    ctx.fillRect(0, 0, innerWidth, 20); ctx.fillRect(0, 0, 20, innerHeight);
    ctx.fillStyle = "rgba(28,150,255,.45)"; ctx.fillRect(20, 0, max(mark - 20, 0), 20);
    ctx.fillStyle = "#9a9aa2"; ctx.font = "9px system-ui, sans-serif";
    for (let x = 100; x < innerWidth; x += 100) { ctx.fillRect(x, 14, 1, 6); ctx.fillText(x, x + 3, 11); }
    for (let y = 100 - (scrollY % 100); y < innerHeight; y += 100) {
      if (y < 24) continue;
      ctx.fillRect(14, y, 6, 1);
      ctx.save(); ctx.translate(11, y - 3); ctx.rotate(-PI / 2); ctx.fillText(round(y + scrollY), 0, 0); ctx.restore();
    }
    ctx.restore();
  }
  // Text left behind by a duplicated card, painted until someone retypes it.
  function staleText(el) {
    const s = getComputedStyle(el), up = s.textTransform === "uppercase", t = el.textContent.trim().replace(/\s+/g, " ");
    return { text: up ? t.toUpperCase() : t, font: `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, color: s.color, size: parseFloat(s.fontSize), line: parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.4, spacing: s.letterSpacing };
  }
  function paintStale(l) {
    const r = rectOf(l), s = l.stale;
    if (r.bottom < 0 || r.top > innerHeight) return;
    ctx.save();
    ctx.font = s.font;
    if ("letterSpacing" in ctx && s.spacing !== "normal") ctx.letterSpacing = s.spacing;
    const lines = [""], room = max(l.el.getBoundingClientRect().width, 160);
    for (const word of s.text.split(" ")) {
      const next = `${lines.at(-1)} ${word}`.trim();
      if (lines.at(-1) && ctx.measureText(next).width > room) lines.push(word); else lines[lines.length - 1] = next;
    }
    lines.slice(0, max(1, round(r.height / s.line))).forEach((text, i) => {
      const y = r.top + i * s.line;
      if (l.selected) { ctx.fillStyle = "rgba(28,150,255,.4)"; ctx.fillRect(r.left, y, ctx.measureText(text).width, s.line); }
      ctx.fillStyle = s.color;
      ctx.fillText(text, r.left, y + s.line / 2 + s.size * 0.35);
    });
    ctx.restore();
  }

  const ARROW = new Path2D("M0 0 18 7.2 10.4 10.2 7.4 18Z");
  const strokes = { // open shapes, centred on the hot spot
    cross: new Path2D("M-9 0H9M0-9V9"),
    ibeam: new Path2D("M-4-8Q0-8 0-5V5Q0 8-4 8M4-8Q0-8 0-5M0 5Q0 8 4 8"),
    ew: new Path2D("M-9 0H9M-5-4-9 0-5 4M5-4 9 0 5 4"),
  };
  function paintCursor(a) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
    if (strokes[a.shape]) {
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 4.5; ctx.stroke(strokes[a.shape]);
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = a.color; ctx.lineWidth = 2; ctx.stroke(strokes[a.shape]);
    } else {
      const arrow = (fill, line) => { ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = 1.6; ctx.fill(ARROW); ctx.shadowColor = "transparent"; ctx.stroke(ARROW); };
      if (a.shape === "dup") { ctx.translate(5, 5); arrow("#fff", a.color); ctx.translate(-5, -5); }
      arrow(a.color, "#fff");
    }
    ctx.restore();
  }

  // Turn to face the way it flies while circling; settle upright to work.
  function steer(a, dx, dy) {
    const flying = a.orbiting && hypot(dx, dy) > 0.4;
    if (a.orbiting && !flying) return;
    const turn = (flying ? Math.atan2(dy, dx) + PI * 0.75 : 0) - a.rot;
    a.rot += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-run.real / 110));
  }

  // Black cover used for the opening fade, with the site's mark in the middle.
  const veil = document.createElement("div");
  veil.className = "swarm-veil";
  veil.setAttribute("aria-hidden", "true");
  veil.innerHTML = `<b>${document.querySelector(".mark b").textContent}</b>`;

  // ---------- control bar ----------
  const bar = document.createElement("div");
  bar.className = "swarm-bar";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Page build controls");
  bar.innerHTML = `<span class="faces" aria-hidden="true">${NAMES.slice(0, 5).map((n, i) => `<i style="background:${COLORS[i]}">${n[0]}</i>`).join("")}</span>
    <span><b class="n-agents"></b> agents</span><span class="n-layers"></span><progress max="1" value="0" aria-label="Build progress"></progress>
    <button type="button" class="tour"></button><button type="button" class="speed" aria-label="Build speed">1×</button>
    <button type="button" class="sound" aria-pressed="false">Tap for sound</button><button type="button" class="skip" aria-label="Skip the animation">✕</button>`;
  const ui = (s) => bar.querySelector(s);
  function setTour(on) {
    if (!run || run.tour === on) return;
    run.tour = on;
    run.pos = scrollY;
    ui(".tour").textContent = on ? "Touring" : "Tour";
    ui(".tour").setAttribute("aria-pressed", on);
  }
  ui(".tour").onclick = () => { run.wait = 0; setTour(!run.tour); };
  ui(".speed").onclick = () => { run.speed = run.speed === 4 ? 1 : run.speed * 2; ui(".speed").textContent = `${run.speed}×`; };
  ui(".sound").onclick = async () => {
    audio ||= new AudioContext();
    if (audio.state === "running") await audio.suspend(); else await audio.resume();
    const on = audio.state === "running";
    ui(".sound").textContent = on ? "Mute" : "Tap for sound";
    ui(".sound").setAttribute("aria-pressed", on);
  };
  ui(".skip").onclick = () => finish();

  // Any scrolling of your own takes over from the tour.
  const cancel = () => setTour(false);
  addEventListener("wheel", cancel, { passive: true });
  addEventListener("touchmove", cancel, { passive: true });
  addEventListener("click", (e) => e.target.closest('a[href^="#"]') && cancel());
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && run) run.live ? stop() : finish(); // second Esc sends the cursors away
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Tab"].includes(e.key)) cancel();
  });
  addEventListener("beforeprint", () => stop());

  // ---------- main loop ----------
  function nextJob(a) {
    const H = innerHeight;
    a.busy = true;
    a.orbiting = false;
    if (run.intro) return gather(a);
    if (!run.live) for (const l of run.layers) {
      if (l.done || l.taken || (l.dep && !l.dep.done)) continue;
      const r = rectOf(l);
      if (r.top > H) continue;
      if (l.twin && !l.source.every((k) => k.done)) continue;
      if (l.kind === "box" && !l.twin && r.width > 300 && r.height > 120 && run.now > run.nextGuide) {
        run.nextGuide = run.now + SWARM.guideEvery;
        return pullGuide(a, l);
      }
      l.taken = true;
      return l.kind === "text" ? typeText(a, l) : l.twin ? duplicate(a, l) : drawBox(a, l);
    }
    a.busy = false;
    a.shape = "arrow";
    return mouse.active ? orbit(a) : wander(a);
  }

  function stepTour(dt) {
    if ((run.wait -= dt) > 0) { run.pos = scrollY; return; }
    if (Math.abs(scrollY - run.pos) > 4) return cancel(); // scrollbar or find-in-page moved it
    // Cruise when the screen is finished, crawl while it is being built, and brake only if
    // unbuilt work is about to leave at the top. Smoothing twice keeps the speed changes soft.
    const top = run.top / innerHeight, end = document.documentElement.scrollHeight - innerHeight;
    const want = mix(SWARM.tourCrawl, SWARM.tourSpeed, ease(clamp((top - 0.7) / 0.3, 0, 1)))
      * ease(clamp((top - 0.05) / 0.25, 0, 1)) * clamp((end - run.pos) / 240, 0.08, 1);
    const k = 1 - Math.exp(-dt / 260);
    run.want = mix(run.want, want, k);
    run.v = mix(run.v, run.want, k);
    run.pos = min(run.pos + (run.v * dt) / 1000, end);
    scrollTo({ top: run.pos, behavior: "instant" });
  }

  // Opening, timed on the frame clock so a background tab simply waits.
  function stepIntro() {
    run.veil = ease(min(run.clock / SWARM.fadeOut, 1));
    if (run.veil === 1 && !run.ready) { // out of sight: clear the page
      run.ready = true;
      run.layers.forEach(show);
      if (run.replay) scrollTo({ top: 0, behavior: "instant" });
      run.layers = collect();
      run.count = 0;
      run.layers.forEach(hide);
    }
    if (run.clock > SWARM.fadeOut + SWARM.gather) endIntro();
  }
  function endIntro() {
    run.intro = false;
    bar.classList.remove("scan");
    run.agents.forEach((a) => { a.job = null; a.orbiting = false; });
  }

  function frame(now) {
    if (!run) return;
    const real = min(now - run.last, 50);
    run.last = now;
    run.real = real;
    run.clock += real;
    run.dt = real * run.speed;
    run.now += run.dt;
    run.draw = [];
    if (run.intro) stepIntro();
    else if (run.veil) run.veil = max(0, run.veil - real / 350);
    veil.style.opacity = run.veil;
    // Anything already scrolled past (or filtered away) is simply finished.
    run.top = Infinity; // highest unbuilt thing
    if (!run.intro) for (const l of run.layers) {
      if (l.done) continue;
      const r = rectOf(l);
      if (r.bottom < -40 || !(r.width || r.height)) show(l);
      else if (!l.el.closest(".dock")) run.top = min(run.top, r.top);
    }
    if (run.tour && !run.intro) stepTour(run.dt);
    for (const a of run.agents) {
      if (!a.job || (mouse.active && !a.busy && !a.orbiting)) a.job = nextJob(a);
      const { x, y } = a;
      if (a.job.next().done) { a.job = null; a.busy = false; }
      steer(a, a.x - x, a.y - y);
    }
    fit();
    run.fades = run.fades.filter((f) => (f.t += run.dt) < SWARM.dissolve);
    run.fades.forEach((f) => f.solid && paintFade(f));
    if (!run.intro) run.layers.forEach((l) => l.stale && paintStale(l));
    run.fades.forEach((f) => f.solid || paintFade(f));
    run.draw.forEach((d) => d());
    run.agents.forEach(paintCursor);
    ui(".n-layers").textContent = run.intro ? "Scanning page…" : `${run.count} / ${run.layers.length} layers`;
    ui("progress").value = run.intro ? 0 : run.count / run.layers.length;
    if (!run.intro && !run.live && run.count === run.layers.length && !run.agents.some((a) => a.busy)) finish();
    raf = requestAnimationFrame(tick);
  }
  let raf = 0;
  function tick(now) {
    try { frame(now); } catch (e) { console.error(e); stop(); } // never leave the page half built
  }

  // Everything is built: drop the controls and, where there is a mouse, keep the cursors around it.
  function finish() {
    if (!run || run.live) return;
    if (!mouse.active && !matchMedia("(any-hover: hover) and (any-pointer: fine)").matches) return stop(true);
    setTour(false);
    if (run.intro) endIntro();
    reveal(run.layers);
    run.agents.forEach((a) => { if (a.busy) { a.job?.return(); a.job = null; a.busy = false; } });
    run.live = true;
    run.speed = 1;
    bar.classList.add("out");
    setTimeout(() => { if (run?.live) bar.remove(); }, 500);
  }

  function stop(soft) {
    if (!run) return;
    if (soft) reveal(run.layers); else run.layers.forEach(show);
    document.querySelectorAll(".sw-ghost").forEach((g) => g.remove());
    run = null;
    [canvas, bar, veil].forEach((e) => e.classList.add("out"));
    setTimeout(() => { if (!run) [canvas, bar, veil].forEach((e) => e.remove()); }, 500);
  }

  // On replay the current page, built or not, fades away first and its cursors carry on from where they are.
  function start(replay) {
    if (reduced.matches) return;
    cancelAnimationFrame(raf);
    const old = run, n = innerWidth < 700 ? SWARM.agentsSmall : SWARM.agents;
    old?.agents.forEach((a) => a.job?.return());
    run = { layers: old?.layers || [], agents: [], count: 0, speed: 1, tour: null, wait: SWARM.tourDelay, v: 0, want: 0, top: 0, pos: scrollY, now: 0, clock: replay ? 0 : SWARM.fadeOut, real: 0, live: false, nextGuide: 2500, draw: [], fades: [], dt: 0, intro: true, ready: false, veil: 0, replay };
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? -0.05 : 1.05, across = random();
      const from = old?.agents[i] || (i % 4 < 2 ? { x: innerWidth * side, y: innerHeight * across } : { x: innerWidth * across, y: innerHeight * side });
      run.agents.push({ x: from.x, y: from.y, rot: from.rot || 0, color: COLORS[i % COLORS.length], shape: "arrow", job: null, busy: false, orbiting: false });
    }
    ui(".n-agents").textContent = n;
    ui(".speed").textContent = "1×";
    veil.style.opacity = replay ? 0 : 1; // the first build starts already covered
    bar.classList.add("scan");
    [canvas, bar, veil].forEach((e) => e.classList.remove("out"));
    document.body.append(veil, canvas, bar);
    document.documentElement.classList.remove("prebuild");
    setTour(true);
    run.last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  const replay = document.querySelector(".replay");
  replay.hidden = reduced.matches;
  replay.addEventListener("click", () => start(true));
  // Wait for the fonts, so the layers are measured at their real size.
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => run || start());
})();
