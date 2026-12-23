// A swarm of design-tool cursors that blanks the page and rebuilds it as you scroll.
// It works on the live DOM: boxes are hidden with a class, text with the CSS Custom Highlight API,
// so layout, links and screen readers are unaffected. Cursors and guides are drawn on one canvas.
(() => {
  const SWARM = {
    agents: 18,       // most cursors at work at once, on desktop
    agentsSmall: 9,   // the same on phones
    spare: 2,         // cursors without a job that may stay in sight during the build; the rest leave until needed
    friends: 5,       // cursors that keep the mouse company once the page is built
    travel: 2100,     // cursor speed between jobs, px/s
    msPerChar: 17,    // typing speed
    checkEvery: 2400, // ms between the friends' little checks (select something, measure it)
    fadeOut: 700,     // ms for the live page to fade away on replay
    gather: 1250,     // ms the cursors then swarm round the logo before they start
    dissolve: 520,    // ms for a placeholder to melt into the real thing
    tourSpeed: 420,   // auto-scroll past finished parts, px/s
    tourCrawl: 135,   // auto-scroll while something on screen is being built, px/s
    tourDelay: 1500,  // ms before auto-scroll starts
    guideEvery: 5000, // ms between ruler guides
    // Free cursors are a flock with real momentum. Distances in px, speeds in px/s.
    roam: [58, 155],  // nearest and farthest distance they like to keep from the mouse
    cruise: [130, 290], // slowest and fastest circling speed
    topSpeed: 1500,   // how fast they chase
    personal: 44,     // they steer apart when closer than this
    mouseSize: 30,    // the mouse hits like a ball of this radius
    bounce: 0.75,     // 0 = hits are dead, 1 = perfectly springy
    knock: 380,       // hits faster than this send a cursor tumbling
    recover: 1000,    // ms until a tumbling cursor is back in control
    blast: 340,       // radius of the shockwave when you click
  };
  const NAMES = ["Lola", "Kai", "Noor", "Jonas", "Vera", "Iker", "Mina", "Otto", "Sol"];
  const OUCH = ["Hey!", "Oof", "Careful!", "Rude.", "Again?", "Working here!", "Wheee"];
  const COLORS = ["#ff5a36", "#a66bff", "#25b8ff", "#17c98a", "#ff7d95", "#ffc81a", "#ec4d8b", "#ff9422", "#12bfd0"];
  const BLUE = "#1c96ff", ORANGE = "#ff4d2e";
  const { max, min, random, hypot, round, PI } = Math;
  const clamp = (v, a, b) => min(max(v, a), b);
  const ease = (t) => t * t * (3 - 2 * t);
  const glide = (t) => t * t * t * (t * (6 * t - 15) + 10); // softer start and stop, like a hand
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

  function collect(roots = [document.querySelector(".dock"), document.querySelector("main")]) {
    const layers = [];
    const walk = (el, dep, inText) => {
      if (el.matches(".rings, [hidden]") || !el.getClientRects().length) return;
      const add = (kind, d) => {
        const l = { kind, el, dep: d, done: false, taken: false };
        layers.push(l);
        return l;
      };
      if (el.matches("svg, img, canvas")) return void (add("media", dep).solid = true);
      let box = dep;
      if (el.matches(".hero")) add("box", dep); // just its outline; nothing waits for it
      else if (!el.matches("section, main") && hasBox(el)) {
        box = add("box", dep);
        // Repeated components are duplicated from their first sibling.
        const twin = [...el.parentElement.children].find((s) => s.tagName === el.tagName && s.className === el.className && s.getClientRects().length && hasBox(s));
        if (twin && twin !== el && el.offsetWidth > 20) box.twin = twin;
        // Boxes that are only an outline get no grey placeholder.
        const s = getComputedStyle(el);
        box.solid = visible(s.backgroundColor) || s.backgroundImage !== "none";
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
    roots.forEach((el) => walk(el, null, false));
    layers.forEach((l) => {
      l.inside = layers.filter((k) => k !== l && l.el.contains(k.el));
      if (l.twin) l.source = layers.filter((k) => l.twin.contains(k.el));
      if (!l.source?.length) l.twin = null; // its twin is outside what is being built
    });
    measure(layers);
    return layers;
  }
  // Places are measured once, in page coordinates, so a frame never has to wait for layout.
  function measure(layers) {
    for (const l of layers) {
      const r = (l.range || l.el).getBoundingClientRect();
      l.fixed ??= !!l.el.closest(".dock");
      l.page = { left: r.left, top: r.top + (l.fixed ? 0 : scrollY), width: r.width, height: r.height };
    }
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
  function rectOf(l) {
    const { left, top: y, width, height } = l.page, top = l.fixed ? y : y - scrollY;
    return { left, top, width, height, right: left + width, bottom: top + height };
  }
  new ResizeObserver(() => run && measure(run.layers)).observe(document.body);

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
    const d = hypot(p.x - x, p.y - y), time = clamp(150 + (d / SWARM.travel) * 1000, 190, 720);
    const bend = (random() - 0.5) * min(d * 0.35, 120);
    const { vx, vy } = a; // leave with the speed it already had, so nothing jerks
    a.vx = a.vy = 0;
    for (let t = 0; t < time; t += run.dt) {
      const k = glide(t / time), q = target(), b = Math.sin(k * PI) * bend;
      const u = t / time, carry = (time / 1000) * u * (1 - u) ** 2;
      a.x = mix(x, q.x, k) - (b * (q.y - y)) / (d || 1) + vx * carry;
      a.y = mix(y, q.y, k) + (b * (q.x - x)) / (d || 1) + vy * carry;
      yield;
    }
    Object.assign(a, target());
  }
  function* hold(ms) { for (let t = 0; t < ms; t += run.dt) yield; }

  // Hairlines are drawn with the pen: an anchor, a stretch, an anchor.
  function* drawLine(a, l) {
    a.shape = "pen";
    yield* travel(a, () => { const r = rectOf(l); return { x: r.left, y: r.top }; });
    const time = clamp(rectOf(l).width * 0.9, 300, 900);
    for (let t = 0; t < time && !l.done; t += run.dt) {
      const r = rectOf(l), w = r.width * glide(t / time);
      a.x = r.left + w; a.y = r.top;
      run.draw.push(() => {
        ctx.fillStyle = BLUE; ctx.fillRect(r.left, r.top, w, 1.25);
        for (const x of [r.left, r.left + w]) { ctx.fillStyle = "#fff"; ctx.fillRect(x - 3, r.top - 3, 6, 6); frameRect(x - 3, r.top - 3, 6, 6, BLUE, 1); }
      });
      yield;
    }
    show(l);
    blip(700, 0.04, 0.08);
    a.shape = "arrow";
  }

  // A friend with nothing to build checks a finished piece: selects it, reads its size, lets go.
  function* check(a, l) {
    a.shape = "arrow";
    yield* travel(a, () => { const r = rectOf(l); return { x: r.right - 4, y: r.bottom - 4 }; });
    for (let t = 0; t < 900; t += run.dt) {
      const r = rectOf(l), alpha = min(1, t / 140, (900 - t) / 260), pad = 6 * (1 - glide(min(t / 260, 1)));
      a.x = r.right - 4; a.y = r.bottom - 4;
      run.draw.push(() => { ctx.save(); ctx.globalAlpha = max(alpha, 0); selection(r.left - pad, r.top - pad, r.width + 2 * pad, r.height + 2 * pad, true); ctx.restore(); });
      yield;
    }
  }

  function* drawBox(a, l) {
    a.shape = "cross";
    yield* travel(a, () => { const r = rectOf(l); return { x: r.left, y: r.top }; });
    const r0 = rectOf(l), time = clamp(260 + hypot(r0.width, r0.height) * 0.6, 280, 850);
    for (let t = 0; t < time && !l.done; t += run.dt) {
      const k = glide(t / time), r = rectOf(l), w = r.width * k, h = r.height * k;
      a.x = r.left + w; a.y = r.top + h;
      run.draw.push(() => { if (l.solid) placeholder(l, r.left, r.top, w, h); selection(r.left, r.top, w, h, true); });
      yield;
    }
    show(l);
    settle(l, l.solid);
    blip(420, 0.05, 0.09);
    a.shape = "arrow";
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
      const k = 1 - Math.exp(-run.dt / 60);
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
    for (const e of [ghost, ...ghost.querySelectorAll("*")]) e.classList.remove("sw-nobox", "sw-nomedia", "sw-notext");
    ghost.setAttribute("aria-hidden", "true");
    ghost.inert = true;
    ghost.style.cssText = `width:${s0.width}px;height:${s0.height}px`;
    l.twin.parentElement.append(ghost);
    try {
      const time = clamp(280 + hypot(d0.left - s0.left, d0.top - s0.top) * 0.7, 320, 800);
      for (let t = 0; t < time && !l.done; t += run.dt) {
        const k = glide(t / time), s = src(), d = rectOf(l);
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

  // ---------- physics ----------
  // Cursors with nothing to build fly free: each steers towards its own loose, changing path round the
  // mouse, keeps clear of the others, and has momentum. Cursors at work are knocked off their spot and spring back.
  const mouse = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, still: 0, room: 0, active: false };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    if (!mouse.active) Object.assign(mouse, { px: e.clientX, py: e.clientY, vx: 0, vy: 0 }); // it came from outside: no hit
    Object.assign(mouse, { x: e.clientX, y: e.clientY, active: true });
    // Give links and buttons under the mouse some air, so they stay readable.
    const hot = e.target.closest?.("a, button")?.getBoundingClientRect();
    mouse.room = hot ? min(hot.width / 2, 90) : 0;
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { mouse.active = false; });
  addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || !run || run.intro) return;
    mouse.still = 0;
    run.waves.push({ x: e.clientX, y: e.clientY, t: 0, size: SWARM.blast * 0.6, color: "#fff" });
    for (const a of run.agents) if (!a.away) {
      const dx = a.x + a.ox - e.clientX, dy = a.y + a.oy - e.clientY, d = hypot(dx, dy) || 1;
      if (d < SWARM.blast) push(a, dx / d, dy / d, 1500 * (1 - d / SWARM.blast) + 150);
    }
    blip(180, 0.08, 0.2);
  }, { passive: true });

  const between = ([a, b]) => mix(a, b, random());
  const temper = () => ({ // what makes each cursor fly its own way
    vx: 0, vy: 0, ox: 0, oy: 0, spin: 0, stun: 0, trail: [], says: null, idle: 0, away: false, alpha: 1, pop: 0, last: "arrow",
    roam: between(SWARM.roam), cruise: between(SWARM.cruise), agile: between([3.5, 7]), pull: between([2, 3.6]),
    side: random() < 0.7 ? 0.75 : -0.75, seed: random() * 100, pace: between([0.5, 1.1]),
  });

  // Hit cursor a in direction n. Hard hits make it tumble and complain.
  function push(a, nx, ny, speed) {
    a.vx += nx * speed;
    a.vy += ny * speed;
    if (speed < SWARM.knock) return;
    if (a.stun < 0.4) {
      a.spin = (random() < 0.5 ? -1 : 1) * min(speed / 70, 22);
      if (!run.agents.some((b) => b.says) && random() < 0.6) a.says = { text: `${a.name}: ${OUCH[Math.floor(random() * OUCH.length)]}`, t: 0 };
      run.waves.push({ x: a.x + a.ox, y: a.y + a.oy, t: 0, size: 26, color: a.color });
      blip(260 + random() * 240, 0.06, 0.12);
    }
    a.stun = 1;
  }

  // The mouse as a solid ball. Its whole path since the last frame counts, so fast swipes don't pass through.
  function mouseHits() {
    if (!mouse.active || run.intro) return;
    const sx = mouse.x - mouse.px, sy = mouse.y - mouse.py, len2 = sx * sx + sy * sy;
    for (const a of run.agents) if (!a.away) {
      const ax = a.x + a.ox, ay = a.y + a.oy;
      const u = len2 ? clamp(((ax - mouse.px) * sx + (ay - mouse.py) * sy) / len2, 0, 1) : 1;
      let nx = ax - mouse.px - sx * u, ny = ay - mouse.py - sy * u;
      const d = hypot(nx, ny);
      if (d > SWARM.mouseSize) continue;
      if (d < 0.5) { nx = -sy || 1; ny = sx; } // dead centre: slip off to one side
      const n = hypot(nx, ny);
      nx /= n; ny /= n;
      const closing = (mouse.vx - a.vx) * nx + (mouse.vy - a.vy) * ny;
      if (closing > 0) push(a, nx, ny, min(closing * (1 + SWARM.bounce), 2200));
      if (a.busy) continue;
      a.x += nx * (SWARM.mouseSize - d);
      a.y += ny * (SWARM.mouseSize - d);
    }
  }

  function fly(a, h) {
    const T = run.intro ? { x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0 } : mouse.active ? mouse : null;
    const t = (run.clock / 1000) * a.pace + a.seed, wave = Math.sin(t * 1.3) * 0.6 + Math.sin(t * 2.9 + a.seed) * 0.4;
    let wx, wy; // the velocity it would like to have
    if (a.away) { // off through the nearest side
      const [dx, dy] = [[-1, 0, a.x], [1, 0, innerWidth - a.x], [0, 1, innerHeight - a.y]].sort((p, q) => p[2] - q[2])[0];
      wx = dx * 900; wy = dy * 900;
    } else if (T) {
      const dx = T.x - a.x, dy = T.y - a.y, d = hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const rush = clamp(hypot(T.vx, T.vy) / 900, 0, 1);
      const want = (a.roam + mouse.room) * (1 + 0.38 * wave);
      const near = Math.exp(-(((d - want) / (want + 60)) ** 2));
      // Which way round it goes drifts too: mostly one way, now and then it turns back.
      const side = Math.tanh(3 * (a.side + Math.sin(t * 0.37)));
      const inOut = clamp((d - want) * a.pull, -320, SWARM.topSpeed), round = side * a.cruise * near * (1 - 0.7 * rush) * run.calm;
      wx = ux * inOut - uy * round + T.vx * 0.45 * near;
      wy = uy * inOut + ux * round + T.vy * 0.45 * near;
      // Bow wave: a fast mouse shoves aside whatever is right in front of it.
      const ahead = -(T.vx * ux + T.vy * uy), reach = 1 - d / 120;
      if (reach > 0 && ahead > 0) { a.vx -= ux * ahead * reach * 7 * h; a.vy -= uy * ahead * reach * 7 * h; }
    } else {
      const angle = a.seed + Math.sin(t * 0.4) * 2.4 + t * 0.15;
      wx = Math.cos(angle) * a.cruise * 0.6;
      wy = Math.sin(angle) * a.cruise * 0.6;
    }
    const grip = (1 - a.stun) ** 2 * a.agile;
    a.vx += (wx - a.vx) * min(grip * h, 1);
    a.vy += (wy - a.vy) * min(grip * h, 1);
    const drag = Math.exp(-1.6 * a.stun * h);
    a.vx *= drag; a.vy *= drag;
    a.x += a.vx * h;
    a.y += a.vy * h;
    if (run.intro || a.away) return; // flying in or out
    const R = innerWidth - 14, B = innerHeight - 14;
    if (a.x < 6 || a.x > R) { a.vx = Math.abs(a.vx) * (a.x < 6 ? 0.7 : -0.7); a.x = clamp(a.x, 6, R); }
    if (a.y < 6 || a.y > B) { a.vy = Math.abs(a.vy) * (a.y < 6 ? 0.7 : -0.7); a.y = clamp(a.y, 6, B); }
  }

  // Free cursors keep their distance, and when they do collide they trade speed like billiard balls.
  function mingle(free, h) {
    for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
      const a = free[i], b = free[j], dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy) || 1;
      if (d > SWARM.personal) continue;
      const nx = dx / d, ny = dy / d, shy = 1300 * (1 - d / SWARM.personal) * h;
      a.vx -= nx * shy; a.vy -= ny * shy;
      b.vx += nx * shy; b.vy += ny * shy;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (d > 18 || closing <= 0) continue;
      const swap = (closing * (1 + SWARM.bounce)) / 2;
      push(b, nx, ny, swap);
      push(a, -nx, -ny, swap);
    }
  }

  function physics(real) {
    if (!real) return;
    // Mouse speed, smoothed because pointer events don't line up with frames.
    const k = 1 - Math.exp(-real / 28), moved = mouse.x !== mouse.px || mouse.y !== mouse.py;
    mouse.vx = mix(mouse.vx, ((mouse.x - mouse.px) / real) * 1000, k);
    mouse.vy = mix(mouse.vy, ((mouse.y - mouse.py) / real) * 1000, k);
    mouse.still = moved || !mouse.active ? 0 : mouse.still + real;
    // Left alone, the flock slows down and fades back so the page can be read.
    const rest = run.live ? ease(clamp((mouse.still - 2500) / 2500, 0, 1)) : 0;
    run.calm = mix(run.calm, 1 - 0.6 * rest, 1 - Math.exp(-real / 200));
    mouseHits();
    mouse.px = mouse.x; mouse.py = mouse.y;

    const free = run.agents.filter((a) => !a.busy && (!a.away || a.alpha > 0.02)), steps = Math.ceil(real / 9), h = real / 1000 / steps;
    const scrolled = scrollY - run.scroll; // scrolling drags the flock along a little
    run.scroll = scrollY;
    if (Math.abs(scrolled) < 300) free.forEach((a) => { a.vy -= scrolled * 2.2; });
    for (let s = 0; s < steps; s++) {
      free.forEach((a) => fly(a, h));
      mingle(free, h);
      for (const a of run.agents) if (a.busy) { // damped spring back to its work
        a.vx += (-150 * a.ox - 13 * a.vx) * h; a.vy += (-150 * a.oy - 13 * a.vy) * h;
        a.ox += a.vx * h; a.oy += a.vy * h;
      }
    }
    for (const a of run.agents) {
      a.stun = max(0, a.stun - real / SWARM.recover);
      a.alpha = mix(a.alpha, a.away ? 0 : 1, 1 - Math.exp(-real / (a.away ? 160 : 90)));
      if (a.shape !== a.last) { a.last = a.shape; a.pop = 1; }
      a.pop *= Math.exp(-real / 70);
      if (a.says && (a.says.t += real) > 1500) a.says = null;
      const p = [a.x + a.ox, a.y + a.oy], v = hypot(a.vx, a.vy);
      a.trail.push(p);
      while (a.trail.length > (v > 160 && !a.busy ? 12 : 1)) a.trail.splice(0, a.trail.length > 13 ? 1 : 2);
      // Face the way it flies; tumble when hit; stand upright to work.
      if (a.stun > 0.25) { a.rot += a.spin * (real / 1000); a.spin *= Math.exp(-real / 600); continue; }
      if (!a.busy && v < 25) continue;
      const turn = (a.busy ? 0 : Math.atan2(a.vy, a.vx) + PI * 0.75) - a.rot;
      a.rot += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-real / 90));
    }
  }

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
    if (l.kind !== "media" || w < 60 || h < 50) return;
    ctx.save(); // picture icon
    ctx.translate(x + w / 2, y + h / 2);
    ctx.strokeStyle = "#85858e"; ctx.lineWidth = 1.5; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.roundRect(-13, -10, 26, 20, 3); ctx.moveTo(-10, 7); ctx.lineTo(-3, -1); ctx.lineTo(2, 4); ctx.lineTo(6, 0); ctx.lineTo(11, 5); ctx.moveTo(7, -4.5); ctx.arc(5, -4.5, 2, 0, 7); ctx.stroke();
    ctx.restore();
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

  const PEN = new Path2D("M0 0 11 3.5 15 11 11 15 3.5 11ZM12.5 13.5 17 18"), NIB = new Path2D("M0 0 7 7");
  const ARROW = new Path2D("M0 0 18 7.2 10.4 10.2 7.4 18Z");
  const strokes = { // open shapes, centred on the hot spot
    cross: new Path2D("M-9 0H9M0-9V9"),
    ibeam: new Path2D("M-4-8Q0-8 0-5V5Q0 8-4 8M4-8Q0-8 0-5M0 5Q0 8 4 8"),
    ew: new Path2D("M-9 0H9M-5-4-9 0-5 4M5-4 9 0 5 4"),
  };
  function paintCursor(a) {
    if (a.alpha < 0.02) return;
    const x = a.x + a.ox, y = a.y + a.oy, v = a.busy ? 0 : hypot(a.vx, a.vy);
    ctx.save();
    ctx.globalAlpha = a.alpha * (a.busy ? 1 : mix(0.35, 1, (run.calm - 0.4) / 0.6));
    for (let i = 1; i < a.trail.length; i++) { // tapering wake
      const [p, q] = [a.trail[i - 1], a.trail[i]], f = i / a.trail.length;
      ctx.strokeStyle = a.color; ctx.lineCap = "round"; ctx.lineWidth = 5 * f;
      ctx.save(); ctx.globalAlpha *= 0.3 * f * clamp((v - 160) / 400, 0, 1);
      ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke(); ctx.restore();
    }
    ctx.translate(x, y);
    if (v > 300 && a.stun < 0.25) { // stretch along the flight path
      const dir = Math.atan2(a.vy, a.vx), s = min((v - 300) / 5000, 0.2);
      ctx.rotate(dir); ctx.scale(1 + s, 1 - s); ctx.rotate(-dir);
    }
    ctx.rotate(a.rot);
    ctx.scale(1 - a.pop * 0.45, 1 - a.pop * 0.45); // a small pop when it changes tool
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
    if (strokes[a.shape]) {
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 4.5; ctx.stroke(strokes[a.shape]);
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = a.color; ctx.lineWidth = 2; ctx.stroke(strokes[a.shape]);
    } else if (a.shape === "pen") {
      ctx.fillStyle = a.color; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6;
      ctx.fill(PEN); ctx.shadowColor = "transparent"; ctx.stroke(PEN); ctx.stroke(NIB);
    } else {
      const arrow = (fill, line) => { ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = 1.6; ctx.fill(ARROW); ctx.shadowColor = "transparent"; ctx.stroke(ARROW); };
      if (a.shape === "dup") { ctx.translate(5, 5); arrow("#fff", a.color); ctx.translate(-5, -5); }
      arrow(a.color, "#fff");
    }
    ctx.restore();
  }

  function paintSays(a) {
    if (!a.says) return;
    ctx.save();
    ctx.globalAlpha = min(1, a.says.t / 90, (1500 - a.says.t) / 300);
    ctx.font = "700 12px system-ui, sans-serif";
    const w = ctx.measureText(a.says.text).width + 16;
    const x = clamp(a.x + a.ox + 16, 8, innerWidth - w - 8), y = clamp(a.y + a.oy + 18, 8, innerHeight - 32);
    ctx.fillStyle = a.color;
    ctx.beginPath(); ctx.roundRect(x, y, w, 24, [3, 12, 12, 12]); ctx.fill();
    ctx.fillStyle = "#000"; ctx.textBaseline = "middle";
    ctx.fillText(a.says.text, x + 8, y + 12.5);
    ctx.restore();
  }
  function paintWave(w) {
    const k = w.t / 450;
    ctx.save();
    ctx.globalAlpha = (1 - k) * 0.7;
    ctx.strokeStyle = w.color; ctx.lineWidth = 2.5 * (1 - k) + 0.5;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.size * (1 - (1 - k) ** 3), 0, 2 * PI); ctx.stroke();
    ctx.restore();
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
  bar.innerHTML = `<span class="faces" aria-hidden="true"></span>
    <span class="count"><b class="n-agents">0</b> building</span><span class="n-layers"></span><progress max="1" value="0" aria-label="Build progress"></progress>
    <button type="button" class="tour"></button><button type="button" class="speed" aria-label="Build speed">1×</button>
    <button type="button" class="sound" aria-pressed="false">Tap for sound</button><button type="button" class="again" hidden>Replay</button><button type="button" class="skip" aria-label="Skip the animation">✕</button>`;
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
  ui(".skip").onclick = () => (run?.live ? closeBar() : finish());
  ui(".again").onclick = () => start(true);
  const say = (sel, text) => { const e = ui(sel); if (e.textContent !== text) e.textContent = text; };
  function closeBar() {
    bar.classList.add("out");
    setTimeout(() => { if (!run || run.live) bar.remove(); }, 500);
  }
  function updateBar(real) {
    if (run.live || (run.barWait -= real) > 0) return;
    run.barWait = 180;
    const busy = run.agents.filter((a) => a.busy), faces = busy.slice(0, 5).map((a) => `<i style="background:${a.color}">${a.name[0]}</i>`).join("");
    if (faces !== run.faces) ui(".faces").innerHTML = run.faces = faces;
    say(".n-agents", String(busy.length));
    say(".n-layers", run.intro ? "Scanning page…" : `${run.count} / ${run.layers.length} layers`);
    ui("progress").value = run.intro ? 0 : run.count / run.layers.length;
  }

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
  function jobFor(a, l, r) {
    if (l.kind === "box" && !l.twin && !run.live && r.width > 300 && r.height > 120 && run.now > run.nextGuide) {
      run.nextGuide = run.now + SWARM.guideEvery;
      return pullGuide(a, l); // l itself stays up for grabs
    }
    l.taken = true;
    if (l.kind === "text") return typeText(a, l);
    if (l.twin) return duplicate(a, l);
    return l.kind === "box" && r.height <= 3 && r.width > 60 ? drawLine(a, l) : drawBox(a, l);
  }
  // Everything that can be built right now goes to the nearest free cursor. Those out of sight come in only if needed.
  function assign() {
    const free = run.agents.filter((a) => !a.busy && a.stun < 0.4);
    for (const l of run.layers) {
      if (!free.length) return;
      if (l.done || l.taken || (l.dep && !l.dep.done)) continue;
      const r = rectOf(l);
      if (r.top > innerHeight - 10 || r.left > innerWidth) continue;
      if (l.twin && !l.source.every((k) => k.done || k.kind === "text")) continue;
      const cost = (a) => (a.away ? 650 : hypot(a.x - r.left, a.y - r.top));
      const a = free.reduce((p, q) => (cost(q) < cost(p) ? q : p));
      free.splice(free.indexOf(a), 1);
      if (a.away) enter(a, r.left, r.top);
      a.job = jobFor(a, l, r);
      a.busy = true;
    }
  }
  // Come in over the side of the screen nearest to (x, y).
  function enter(a, x, y) {
    const W = innerWidth, H = innerHeight, near = min(x, W - x, H - y);
    a.x = near === x ? -24 : near === W - x ? W + 24 : clamp(x + (random() - 0.5) * 300, 0, W);
    a.y = near === H - y ? H + 24 : clamp(y + (random() - 0.5) * 200, 0, H);
    Object.assign(a, { away: false, alpha: 0.05, idle: 0, vx: 0, vy: 0, trail: [] });
  }
  // Nobody hangs around: cursors without a job leave, apart from a few.
  function crew(real) {
    if (run.intro) return;
    const idle = run.agents.filter((a) => (a.idle = a.busy ? 0 : a.idle + real) && !a.away).sort((a, b) => b.idle - a.idle);
    const room = !run.live ? SWARM.spare : mouse.active ? SWARM.friends : 0;
    idle.slice(0, max(0, idle.length - room)).forEach((a) => { if (a.idle > 250) a.away = true; });
    if (!run.live || !mouse.active || run.calm < 0.95) return;
    if (idle.length + run.agents.filter((a) => a.busy).length < room && (run.nextFriend -= real) < 0) {
      run.nextFriend = 220;
      const a = run.agents.find((b) => b.away && b.alpha < 0.02);
      if (a) enter(a, mouse.x, mouse.y);
    }
    if ((run.nextCheck -= real) < 0 && idle.length) {
      run.nextCheck = SWARM.checkEvery * (0.6 + random() * 0.8);
      const near = run.page.filter((l) => {
        if (!l.el.isConnected || l.fixed) return false;
        const r = rectOf(l);
        return r.width > 40 && r.width < 760 && r.height > 14 && r.height < 420 && r.top > 70 && r.bottom < innerHeight - 20 && hypot((r.left + r.right) / 2 - mouse.x, (r.top + r.bottom) / 2 - mouse.y) < 520;
      });
      const a = idle.find((b) => b.stun < 0.1);
      if (near.length && a) { a.job = check(a, near[Math.floor(random() * near.length)]); a.busy = true; }
    }
  }
  // Take one part of the finished page down and build it again. main.js asks for this when a tab or filter changes it.
  function rebuild(parts) {
    if (!run?.live || !mouse.active) return;
    run.layers.forEach(show);
    for (const a of run.agents) if (a.busy) { a.job.return(); letGo(a); }
    run.layers = collect(parts);
    run.count = 0;
    run.speed = 2.8; // someone is waiting for it
    run.layers.forEach(hide);
  }
  document.addEventListener("rebuild", (e) => rebuild(e.detail));
  document.addEventListener("dblclick", (e) => {
    const card = e.target.closest(".card, .hud article");
    if (!card || !run?.live || e.target.closest("a, button, canvas")) return;
    getSelection().removeAllRanges();
    rebuild([card]);
  });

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
  }

  // Free for the next job.
  function letGo(a) {
    a.job = null;
    a.busy = false;
    a.shape = "arrow";
    a.x += a.ox; a.y += a.oy;
    a.ox = a.oy = a.idle = 0;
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
      else if (!l.fixed) run.top = min(run.top, r.top);
    }
    if (run.tour && !run.intro) stepTour(run.dt);
    run.waves = run.waves.filter((w) => (w.t += real) < 450);
    for (const a of run.agents) {
      if (a.job?.next().done) letGo(a);
    }
    assign();
    crew(real);
    physics(real);
    fit();
    run.fades = run.fades.filter((f) => (f.t += run.dt) < SWARM.dissolve);
    run.fades.forEach((f) => f.solid && paintFade(f));
    if (!run.intro) run.layers.forEach((l) => l.stale && paintStale(l));
    run.fades.forEach((f) => f.solid || paintFade(f));
    run.draw.forEach((d) => d());
    run.waves.forEach(paintWave);
    run.agents.forEach(paintCursor);
    run.agents.forEach(paintSays);
    updateBar(real);
    if (!run.intro && !run.live && run.count === run.layers.length && !run.agents.some((a) => a.busy)) finish(true);
    raf = requestAnimationFrame(tick);
  }
  let raf = 0;
  function tick(now) {
    try { frame(now); } catch (e) { console.error(e); stop(); } // never leave the page half built
  }

  // Everything is built: drop the controls and, where there is a mouse, keep the cursors around it.
  function finish(built) {
    if (!run || run.live) return;
    if (!mouse.active && !matchMedia("(any-hover: hover) and (any-pointer: fine)").matches) return stop(true);
    const took = round((run.clock - SWARM.fadeOut - SWARM.gather) / 1000);
    setTour(false);
    if (run.intro) endIntro();
    reveal(run.layers);
    run.agents.forEach((a) => { if (a.busy) { a.job.return(); letGo(a); } });
    run.live = true;
    run.speed = 1;
    run.page = run.layers; // what the friends may check
    if (!built) return closeBar();
    say(".n-layers", `Built by ${run.agents.length} cursors in ${took} s. Double-click a card to watch it again.`);
    bar.classList.add("done");
    ui(".again").hidden = false;
    setTimeout(() => { if (run?.live) closeBar(); }, 9000);
  }

  function stop(soft) {
    if (!run) return;
    if (soft) reveal(run.layers); else run.layers.forEach(show);
    document.querySelectorAll(".sw-ghost").forEach((g) => g.remove());
    run = null;
    showSwitch();
    [canvas, bar, veil].forEach((e) => e.classList.add("out"));
    setTimeout(() => { if (!run) [canvas, bar, veil].forEach((e) => e.remove()); }, 500);
  }

  // On replay the current page, built or not, fades away first and its cursors carry on from where they are.
  function start(replay, idle) {
    if (reduced.matches) return;
    cancelAnimationFrame(raf);
    const old = run, n = innerWidth < 700 ? SWARM.agentsSmall : SWARM.agents;
    old?.agents.forEach((a) => a.job?.return());
    run = { layers: old?.layers || [], agents: [], count: 0, speed: 1, tour: null, wait: SWARM.tourDelay, v: 0, want: 0, top: 0, pos: scrollY, now: 0, clock: replay ? 0 : SWARM.fadeOut, real: 0, live: false, nextGuide: 2500, draw: [], fades: [], waves: [], page: [], faces: "", barWait: 0, nextFriend: 0, nextCheck: 1500, calm: 1, scroll: scrollY, dt: 0, intro: true, ready: false, veil: 0, replay };
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? -0.05 : 1.05, across = random();
      const seen = old?.agents[i], from = (seen && !seen.away && seen) || (i % 4 < 2 ? { x: innerWidth * side, y: innerHeight * across } : { x: innerWidth * across, y: innerHeight * side });
      run.agents.push({ ...temper(), x: from.x, y: from.y, rot: from.rot || 0, name: NAMES[i % NAMES.length], color: COLORS[i % COLORS.length], shape: "arrow", job: null, busy: false });
    }
    ui(".speed").textContent = "1×";
    veil.style.opacity = replay ? 0 : 1; // the first build starts already covered
    bar.classList.add("scan");
    bar.classList.remove("done");
    ui(".again").hidden = true;
    [canvas, bar, veil].forEach((e) => e.classList.remove("out"));
    document.body.append(veil, canvas, bar);
    document.documentElement.classList.remove("prebuild");
    if (idle) { run.intro = false; run.live = run.ready = true; run.veil = 0; run.page = collect(); run.agents.forEach((a) => Object.assign(a, { away: true, alpha: 0 })); veil.remove(); bar.remove(); } else setTour(true);
    showSwitch();
    run.last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // The dock's cursor button. "Off" is remembered, and then the page simply loads finished.
  const toggle = document.querySelector(".cursors");
  function showSwitch() { toggle.setAttribute("aria-pressed", !!run); }
  function remember(v) { try { localStorage.setItem("cursors", v); } catch {} } // storage can be blocked
  function off() { try { return localStorage.getItem("cursors") === "off"; } catch { return false; } }
  toggle.hidden = reduced.matches || !matchMedia("(any-hover: hover) and (any-pointer: fine)").matches;
  toggle.addEventListener("click", () => {
    remember(run ? "off" : "on");
    if (run) stop(true); else start(false, true);
  });

  const replay = document.querySelector(".replay");
  replay.hidden = reduced.matches;
  replay.addEventListener("click", () => start(true));
  // Wait for the fonts, so the layers are measured at their real size.
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => run || off() || start());
})();
