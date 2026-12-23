// The live sketches: the hero drone and the canvas on each card (<canvas data-scene="...">).
// Each scene is a function that sets itself up and returns step(ctx, w, h, dt, pointer), called once per
// frame while it is on screen. dt is in seconds; pointer is { x, y, clicked } or null.
(() => {
  const RED = "#ef4444", PAPER = "#f6f1f0", DIM = "rgba(246,241,240,.16)", BLUE = "#3b8bff", YELLOW = "#ffc81a";
  const { PI, sin, cos, hypot, min, max, atan2, random, floor, exp } = Math;
  const clamp = (v, a, b) => min(max(v, a), b);
  const mix = (a, b, t) => a + (b - a) * t;
  const wrap = (a) => atan2(sin(a), cos(a));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); };

  const SCENES = {
    // A driverless car: it sees the cones in front of it and steers at a point on the line ahead (pure pursuit).
    track() {
      const SHAPE = [[.07, .5], [.12, .2], [.27, .15], [.38, .36], [.5, .5], [.6, .27], [.75, .13], [.91, .23], [.94, .56], [.82, .84], [.66, .72], [.53, .82], [.36, .85], [.17, .84]];
      const N = 420, HALF = 27;
      let line, cones, car, trail = [], size = "";
      function build(w, h) {
        const P = SHAPE.map(([x, y]) => [x * w, y * h]), n = P.length, fine = [];
        for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) { // smooth curve through the points
          const [a, b, c, d] = [-1, 0, 1, 2].map((o) => P[(i + o + n) % n]), t = k / 40;
          fine.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
        }
        const sum = [0]; // then points at even distances along it
        fine.forEach((p, i) => { const q = fine[(i + 1) % fine.length]; sum.push(sum[i] + hypot(q[0] - p[0], q[1] - p[1])); });
        const len = sum.at(-1);
        line = [];
        for (let i = 0, j = 0; i < N; i++) { while (sum[j + 1] < (i / N) * len) j++; line.push(fine[j]); }
        line.gap = len / N;
        const s = min(1, max(.55, h / 340));
        cones = [];
        const every = max(1, Math.round((30 * s) / line.gap));
        for (let i = 0; i < N; i += every) {
          const a = line[(i + N - 3) % N], b = line[(i + 3) % N], d = hypot(b[0] - a[0], b[1] - a[1]) || 1;
          for (const side of [1, -1]) {
            const x = line[i][0] + (side * (b[1] - a[1]) * HALF * s) / d, y = line[i][1] - (side * (b[0] - a[0]) * HALF * s) / d;
            if (line.every((p) => hypot(p[0] - x, p[1] - y) > HALF * s * .8)) cones.push({ x, y, color: i < every ? "#ff7a1a" : side > 0 ? BLUE : YELLOW, seen: 0 });
          }
        }
        const [x, y] = line[0];
        car = { x, y, dir: atan2(line[4][1] - y, line[4][0] - x), v: 0, i: 0, s };
        trail = [];
      }
      return (c, w, h, dt, ptr) => {
        if (size !== w + "x" + h) { size = w + "x" + h; build(w, h); }
        const s = car.s;
        for (let k = 0, best = Infinity, from = car.i; k < 40; k++) { // nearest point, searching forward only
          const i = (from + k) % N, d = hypot(line[i][0] - car.x, line[i][1] - car.y);
          if (d < best) { best = d; car.i = i; }
        }
        const look = 34 * s + car.v * .16, goal = line[(car.i + Math.round(look / line.gap)) % N];
        const steer = clamp(wrap(atan2(goal[1] - car.y, goal[0] - car.x) - car.dir), -1, 1);
        // Slow for corners, stop for the visitor's mouse.
        let bend = 0;
        for (let k = 1; k <= 4; k++) {
          const at = (o) => line[(car.i + Math.round((o * 26 * s) / line.gap)) % N], [p, q, r] = [at(k - 1), at(k), at(k + 1)];
          bend = max(bend, Math.abs(wrap(atan2(r[1] - q[1], r[0] - q[0]) - atan2(q[1] - p[1], q[0] - p[0]))));
        }
        let want = mix(215, 95, clamp(bend / .7, 0, 1)) * s, blocked = false;
        if (ptr) {
          const d = hypot(ptr.x - car.x, ptr.y - car.y), off = Math.abs(wrap(atan2(ptr.y - car.y, ptr.x - car.x) - car.dir));
          if (d < 130 * s && off < .7) { blocked = true; want = d < 60 * s ? 0 : want * .4; }
        }
        car.v += clamp(want - car.v, -420 * s * dt, 120 * s * dt);
        car.dir += ((2 * car.v * sin(steer)) / look) * dt;
        car.x += cos(car.dir) * car.v * dt;
        car.y += sin(car.dir) * car.v * dt;
        trail.push([car.x, car.y]);
        if (trail.length > 150) trail.shift();

        c.lineCap = c.lineJoin = "round";
        c.strokeStyle = "rgba(246,241,240,.045)"; c.lineWidth = HALF * 2 * s;
        c.beginPath(); line.forEach((p) => c.lineTo(...p)); c.closePath(); c.stroke();
        for (let i = 1; i < trail.length; i++) {
          c.strokeStyle = `rgba(239,68,68,${(.5 * i) / trail.length})`; c.lineWidth = 3 * s;
          c.beginPath(); c.moveTo(...trail[i - 1]); c.lineTo(...trail[i]); c.stroke();
        }
        c.strokeStyle = blocked ? RED : PAPER; c.lineWidth = 1.5; c.setLineDash([5, 6]); // the planned path
        c.beginPath(); c.moveTo(car.x, car.y);
        for (let d = 24 * s; d < (blocked ? 60 : 150) * s; d += line.gap) c.lineTo(...line[(car.i + Math.round(d / line.gap)) % N]);
        c.stroke(); c.setLineDash([]);
        for (const k of cones) {
          const d = hypot(k.x - car.x, k.y - car.y), sees = d < 150 * s && Math.abs(wrap(atan2(k.y - car.y, k.x - car.x) - car.dir)) < 1.05;
          k.seen = mix(k.seen, sees ? 1 : 0, 1 - exp(-dt * 9));
          if (k.seen > .05) {
            c.globalAlpha = k.seen * .22; c.strokeStyle = PAPER; c.lineWidth = 1;
            c.beginPath(); c.moveTo(car.x, car.y); c.lineTo(k.x, k.y); c.stroke();
          }
          c.globalAlpha = .55 + .45 * k.seen;
          dot(c, k.x, k.y, (3.8 + 1.8 * k.seen) * s, k.color);
          c.globalAlpha = 1;
        }
        c.save(); // the car, from above
        c.translate(car.x, car.y); c.rotate(car.dir); c.scale(s * 1.15, s * 1.15);
        c.fillStyle = "#000"; c.strokeStyle = "#8f8788"; c.lineWidth = 1;
        for (const [x, y, turn] of [[10, -8, steer * .6], [10, 8, steer * .6], [-9, -8.5, 0], [-9, 8.5, 0]]) {
          c.save(); c.translate(x, y); c.rotate(turn); c.fillRect(-4, -2.2, 8, 4.4); c.strokeRect(-4, -2.2, 8, 4.4); c.restore();
        }
        c.fillStyle = PAPER;
        c.beginPath(); c.moveTo(20, -2); c.lineTo(20, 2); c.lineTo(4, 5.5); c.lineTo(-13, 5); c.lineTo(-13, -5); c.lineTo(4, -5.5); c.closePath(); c.fill();
        c.fillStyle = RED; c.fillRect(-17, -9, 4, 18); c.fillRect(18, -8, 3.5, 16);
        dot(c, -1, 0, 3, "#1a1213");
        c.restore();
      };
    },

    // 64x64 pictures of fruit, augmented: turned, flipped, recoloured, noisy, partly erased.
    fruit() {
      const leaf = (c, x, y, r) => { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = "#4fa63d"; c.beginPath(); c.ellipse(6, 0, 7, 3.2, 0, 0, 7); c.fill(); c.restore(); };
      const stem = (c, x, y) => { c.strokeStyle = "#6d4526"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - 6, x + 3, y - 9); c.stroke(); };
      const shine = (c, x, y) => { c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(x, y, 3, 5.5, .6, 0, 7); c.fill(); };
      const FRUIT = [
        (c) => { c.fillStyle = "#d92f2f"; c.beginPath(); c.arc(25, 35, 14, 0, 7); c.arc(39, 35, 14, 0, 7); c.ellipse(32, 41, 15, 13, 0, 0, 7); c.fill(); stem(c, 32, 25); leaf(c, 35, 18, -.4); shine(c, 20, 31); },
        (c) => { dot(c, 32, 35, 19, "#f28a1c"); c.fillStyle = "#cf6a0c"; for (let i = 0; i < 16; i++) c.fillRect(20 + ((i * 17) % 25), 23 + ((i * 11) % 25), 1.5, 1.5); leaf(c, 32, 17, -.3); shine(c, 24, 28); },
        (c) => { c.strokeStyle = "#f3cd2e"; c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); c.arc(38, 18, 27, .55 * PI, .98 * PI); c.stroke(); c.strokeStyle = "#7a5a1a"; c.lineWidth = 5; c.beginPath(); c.moveTo(11, 14); c.lineTo(11, 11); c.stroke(); },
        (c) => { for (const [x, y] of [[21, 26], [32, 25], [43, 26], [26, 35], [38, 35], [32, 45]]) { dot(c, x, y, 7.5, "#7b3fa8"); dot(c, x - 2, y - 2, 2, "#c79be6"); } stem(c, 32, 20); leaf(c, 34, 14, -.2); },
        (c) => { c.fillStyle = "#2f8a3a"; c.beginPath(); c.arc(32, 22, 27, 0, PI); c.fill(); c.fillStyle = "#eaf5d8"; c.beginPath(); c.arc(32, 22, 23.5, 0, PI); c.fill(); c.fillStyle = "#e8404a"; c.beginPath(); c.arc(32, 22, 21, 0, PI); c.fill(); c.fillStyle = "#241012"; for (const [x, y] of [[20, 27], [28, 32], [36, 32], [44, 27], [32, 25], [32, 38]]) c.fillRect(x - 1, y - 1.5, 2.5, 4); },
        (c) => { c.fillStyle = "#e2303c"; c.beginPath(); c.moveTo(32, 54); c.bezierCurveTo(8, 38, 12, 18, 32, 21); c.bezierCurveTo(52, 18, 56, 38, 32, 54); c.fill(); c.fillStyle = "#ffd98a"; for (const [x, y] of [[23, 28], [32, 30], [41, 28], [27, 37], [37, 37], [32, 45]]) c.fillRect(x, y, 2, 2); leaf(c, 32, 20, -.5); leaf(c, 32, 20, PI + .5); },
      ];
      let tiles = [], size = "", next = 0;
      const roll = (t, first) => {
        const cv = document.createElement("canvas"), c = cv.getContext("2d");
        cv.width = cv.height = 64;
        c.filter = `hue-rotate(${(random() - .5) * 50}deg) brightness(${.75 + random() * .5})`;
        c.fillStyle = `hsl(${random() * 360} 14% ${20 + random() * 18}%)`; c.fillRect(0, 0, 64, 64);
        c.translate(32, 32); c.rotate((random() - .5) * 1.7); c.scale(random() < .5 ? -1 : 1, 1); const z = .75 + random() * .5; c.scale(z, z); c.translate(-32, -32);
        FRUIT[t.kind = first ?? (t.kind + 1 + floor(random() * 5)) % 6](c);
        c.resetTransform(); c.filter = "none";
        const img = c.getImageData(0, 0, 64, 64), noise = 8 + random() * 30;
        for (let i = 0; i < img.data.length; i += 4) { const n = (random() - .5) * noise; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
        c.putImageData(img, 0, 0);
        if (random() < .45) { c.fillStyle = "#000"; c.fillRect(random() * 40, random() * 40, 12 + random() * 10, 12 + random() * 10); }
        t.old = t.now; t.now = cv; t.k = 0;
      };
      const ORDER = [...Array(64).keys()].map((i) => ((i * 37) % 64) / 64); // which 8x8 blocks swap first
      return (c, w, h, dt, ptr) => {
        const rows = 2, s = h / rows, cols = Math.ceil(w / s);
        if (size !== w + "x" + h) { size = w + "x" + h; tiles = Array.from({ length: cols * rows }, (_, i) => { const t = {}; roll(t, (i * 5 + floor(i / 4)) % 6); t.k = 1; return t; }); }
        if ((next -= dt) < 0) { next = .55; roll(tiles[floor(random() * tiles.length)]); }
        c.imageSmoothingEnabled = false;
        const x0 = (w - cols * s) / 2;
        tiles.forEach((t, i) => {
          const x = x0 + (i % cols) * s, y = floor(i / cols) * s, hot = ptr && ptr.x >= x && ptr.x < x + s && ptr.y >= y && ptr.y < y + s;
          if (hot && !t.hot) roll(t);
          t.hot = hot;
          t.k = min(1, t.k + dt * 2.2);
          if (t.k === 1 || !t.old) return c.drawImage(t.now, x, y, s, s);
          c.drawImage(t.old, x, y, s, s);
          for (let b = 0; b < 64; b++) if (ORDER[b] < t.k) { const bx = b % 8, by = floor(b / 8); c.drawImage(t.now, bx * 8, by * 8, 8, 8, x + (bx * s) / 8, y + (by * s) / 8, s / 8 + .5, s / 8 + .5); }
        });
      };
    },

    // A drone seen from above, pulled to its goal and pushed off by obstacles (potential field).
    drone() {
      const ROCKS = [[.2, .3, .075], [.36, .68, .1], [.5, .26, .08], [.66, .6, .11], [.83, .26, .075], [.87, .78, .06], [.1, .8, .06]];
      let me, goal, trail = [], size = "", spin = 0, stuck = 0;
      return (c, w, h, dt, ptr) => {
        if (size !== w + "x" + h) { size = w + "x" + h; me = { x: w * .06, y: h * .5, vx: 0, vy: 0, dir: 0 }; goal = { x: w * .93, y: h * .5 }; trail = []; }
        const rocks = ROCKS.map(([x, y, r]) => [x * w, y * h, r * min(w, h * 1.9)]);
        const free = (x, y) => rocks.every(([a, b, r]) => hypot(a - x, b - y) > r + 26);
        const to = ptr || goal;
        if (!ptr && (hypot(goal.x - me.x, goal.y - me.y) < 16 || (stuck += dt) > 9)) {
          stuck = 0;
          for (let i = 0; i < 40; i++) { goal = { x: mix(.05, .95, random()) * w, y: mix(.12, .88, random()) * h }; if (free(goal.x, goal.y) && hypot(goal.x - me.x, goal.y - me.y) > w * .4) break; }
        }
        const d = hypot(to.x - me.x, to.y - me.y) || 1, go = min(d * 2.2, 170);
        let ax = ((to.x - me.x) / d) * go - me.vx, ay = ((to.y - me.y) / d) * go - me.vy;
        ax *= 2.6; ay *= 2.6;
        const near = [];
        for (const [x, y, r] of rocks) {
          const dx = me.x - x, dy = me.y - y, q = hypot(dx, dy) || 1, gap = q - r - 12;
          if (gap > 62) continue;
          near.push([x + (dx / q) * r, y + (dy / q) * r, 1 - max(gap, 0) / 62]);
          const f = 900 * (1 - max(gap, 0) / 62) ** 2, side = dx * (to.y - me.y) - dy * (to.x - me.x) > 0 ? -1 : 1; // slide round it, on the shorter side
          ax += (dx / q) * f + (dy / q) * side * f * .7; ay += (dy / q) * f - (dx / q) * side * f * .7;
          if (gap < 0) { me.x -= (dx / q) * gap; me.y -= (dy / q) * gap; }
        }
        for (const [p, v, size] of [["x", "vx", w], ["y", "vy", h]]) { // stay in the picture
          const wall = max(0, 1 - me[p] / 34) - max(0, 1 - (size - me[p]) / 34);
          if (v === "vx") ax += wall * 1400; else ay += wall * 1400;
        }
        me.vx += ax * dt; me.vy += ay * dt; me.x = clamp(me.x + me.vx * dt, 16, w - 16); me.y = clamp(me.y + me.vy * dt, 16, h - 16);
        if (hypot(me.vx, me.vy) > 12) me.dir += wrap(atan2(me.vy, me.vx) - me.dir) * (1 - exp(-dt * 6));
        trail.push([me.x, me.y]); if (trail.length > 170) trail.shift();

        c.strokeStyle = "rgba(246,241,240,.05)"; c.lineWidth = 1; c.beginPath();
        for (let x = (w % 32) / 2; x < w; x += 32) { c.moveTo(x, 0); c.lineTo(x, h); }
        for (let y = (h % 32) / 2; y < h; y += 32) { c.moveTo(0, y); c.lineTo(w, y); }
        c.stroke();
        for (const [x, y, r] of rocks) {
          dot(c, x, y, r, "#2a1718");
          c.strokeStyle = "rgba(239,68,68,.45)"; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
          c.strokeStyle = "rgba(239,68,68,.14)"; c.beginPath(); c.arc(x, y, r + 14, 0, 7); c.stroke();
          c.beginPath(); c.arc(x, y, r * .55, 0, 7); c.stroke();
        }
        for (let i = 1; i < trail.length; i++) { c.strokeStyle = `rgba(246,241,240,${(.55 * i) / trail.length})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(...trail[i - 1]); c.lineTo(...trail[i]); c.stroke(); }
        for (const [x, y, k] of near) { c.strokeStyle = `rgba(255,122,110,${k})`; c.beginPath(); c.moveTo(me.x, me.y); c.lineTo(x, y); c.stroke(); dot(c, x, y, 2.5, `rgba(255,122,110,${k})`); }
        c.strokeStyle = PAPER; c.lineWidth = 1.5; // the goal
        c.beginPath(); c.arc(to.x, to.y, 8, 0, 7); c.moveTo(to.x - 13, to.y); c.lineTo(to.x - 4, to.y); c.moveTo(to.x + 4, to.y); c.lineTo(to.x + 13, to.y); c.moveTo(to.x, to.y - 13); c.lineTo(to.x, to.y - 4); c.moveTo(to.x, to.y + 4); c.lineTo(to.x, to.y + 13); c.stroke();
        c.save(); c.translate(me.x, me.y); c.rotate(me.dir); spin += dt * 34;
        c.strokeStyle = PAPER; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, -10); c.lineTo(10, 10); c.moveTo(-10, 10); c.lineTo(10, -10); c.stroke();
        for (const [x, y] of [[-11, -11], [11, 11], [-11, 11], [11, -11]]) { dot(c, x, y, 8, "rgba(246,241,240,.22)"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - cos(spin) * 8, y - sin(spin) * 8); c.lineTo(x + cos(spin) * 8, y + sin(spin) * 8); c.stroke(); }
        c.fillStyle = PAPER; c.beginPath(); c.roundRect(-7, -5, 14, 10, 4); c.fill(); dot(c, 5, 0, 2.2, RED);
        c.restore();
      };
    },

    // File carving: read a disk image until a JPEG start marker (FF D8 FF E0) turns up, keep it all until the end marker (FF D9).
    disk() {
      let bytes, cols, rows, from, to, pos, size = "";
      const hex = () => floor(random() * 256).toString(16).toUpperCase().padStart(2, "0");
      function fresh() {
        bytes = Array.from({ length: cols * rows }, () => (random() < .3 ? "00" : hex()));
        const n = bytes.length;
        from = floor(n * (.15 + random() * .2)); to = min(n - 2, from + floor(n * (.3 + random() * .2)));
        ["FF", "D8", "FF", "E0"].forEach((b, i) => (bytes[from + i] = b));
        bytes[to] = "FF"; bytes[to + 1] = "D9";
        pos = 0;
      }
      return (c, w, h, dt, ptr) => {
        const cw = 25, ch = 20;
        if (size !== w + "x" + h) { size = w + "x" + h; cols = floor((w - 24) / cw); rows = floor((h - 20) / ch); fresh(); }
        pos += dt * cols * rows / 9;
        if (pos > bytes.length * 1.35) fresh();
        const x0 = (w - cols * cw) / 2, y0 = (h - rows * ch) / 2;
        c.font = "600 12px ui-monospace, Menlo, Consolas, monospace"; c.textAlign = "center"; c.textBaseline = "middle";
        bytes.forEach((b, i) => {
          const x = x0 + (i % cols) * cw, y = y0 + floor(i / cols) * ch, read = i < pos, file = read && i >= from && i <= to + 1;
          const mark = file && (i < from + 4 || i >= to), age = pos - i;
          if (file) { c.fillStyle = mark ? RED : "rgba(239,68,68,.2)"; c.fillRect(x, y + 1, cw + .5, ch - 2); }
          const lens = ptr ? clamp(1 - hypot(x + cw / 2 - ptr.x, y + ch / 2 - ptr.y) / 80, 0, 1) : 0;
          const glow = max(lens, age >= 0 && age < 14 ? 1 - age / 14 : 0);
          c.fillStyle = mark ? "#000" : file ? "#ffb4ad" : `rgba(246,241,240,${(read ? .3 : .16) + glow * .7})`;
          c.fillText(b, x + cw / 2, y + ch / 2 + 1);
        });
        c.textAlign = "left"; c.textBaseline = "alphabetic";
      };
    },

    // Commands go phone > backend > onboard computer, telemetry comes back. Click to send one.
    relay() {
      const NODES = ["Phone", "Backend", "Onboard computer"];
      let sent = [], wait = .3, lit = [0, 0, 0];
      return (c, w, h, dt, ptr) => {
        const y = h * .46, X = [w * .19, w * .5, w * .81], R = min(34, w * .08);
        if (ptr?.clicked || (wait -= dt) < 0) { sent.push({ t: 0, back: false }); if (!ptr?.clicked) wait = 2.6; }
        const arc = (k, back) => { const x = mix(X[0], X[2], k), u = (k * 2) % 1; return [x, y + (back ? 1 : -1) * sin(u * PI) * h * .16]; };
        for (const back of [false, true]) { c.strokeStyle = DIM; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= 80; i++) c.lineTo(...arc(i / 80, back)); c.stroke(); }
        sent = sent.filter((m) => {
          const was = m.t;
          m.t += dt * .62;
          for (const n of [0, .5, 1]) if (was <= n && m.t > n) lit[m.back ? 2 - n * 2 : n * 2] = 1;
          const pos = (t) => arc(clamp(m.back ? 1 - t : t, 0, 1), m.back);
          for (let i = 0; i < 9; i++) { c.globalAlpha = 1 - i / 9; dot(c, ...pos(m.t - i * .012), 5 - i * .45, m.back ? PAPER : RED); }
          c.globalAlpha = 1;
          if (m.t < 1) return true;
          if (!m.back) sent.back = true;
          return false;
        });
        if (lit[2] > .97 && !sent.some((m) => m.back && m.t < .05)) sent.push({ t: .001, back: true });
        c.font = "600 13px 'Plus Jakarta Sans', system-ui, sans-serif"; c.textAlign = "center";
        NODES.forEach((name, i) => {
          lit[i] = max(0, lit[i] - dt * 1.6);
          const x = X[i], g = lit[i];
          dot(c, x, y, R + 10 * g, `rgba(239,68,68,${.22 * g})`);
          dot(c, x, y, R, "#1c0f10");
          c.strokeStyle = g > .05 ? RED : "rgba(246,241,240,.4)"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke();
          c.save(); c.translate(x, y); c.scale(R / 34, R / 34); c.strokeStyle = PAPER; c.lineWidth = 2; c.lineJoin = "round"; c.beginPath();
          if (i === 0) { c.roundRect(-8, -15, 16, 30, 4); c.moveTo(-2, 10); c.lineTo(2, 10); }
          if (i === 1) for (const k of [-12, -3, 6]) { c.roundRect(-14, k, 28, 7, 2); c.moveTo(8, k + 3.5); c.lineTo(10, k + 3.5); }
          if (i === 2) { c.roundRect(-10, -10, 20, 20, 3); c.rect(-4, -4, 8, 8); for (const k of [-6, 0, 6]) { c.moveTo(k, -10); c.lineTo(k, -15); c.moveTo(k, 10); c.lineTo(k, 15); c.moveTo(-10, k); c.lineTo(-15, k); c.moveTo(10, k); c.lineTo(15, k); } }
          c.stroke(); c.restore();
          c.fillStyle = "#c9bfbe"; c.fillText(name, x, y + h * .16 + 40);
        });
        c.textAlign = "left";
      };
    },
  };

  // ---------- running them ----------
  const live = new Set();
  const views = [...document.querySelectorAll("canvas[data-scene]")].map((el) => {
    const v = { el, ctx: el.getContext("2d"), step: SCENES[el.dataset.scene]?.(), w: 0, h: 0, ptr: null };
    if (!v.step) { console.warn(`content.js: there is no scene called "${el.dataset.scene}"`); return v; }
    const point = (e) => { const r = el.getBoundingClientRect(); v.ptr = { x: e.clientX - r.left, y: e.clientY - r.top, clicked: e.type === "pointerdown" || v.ptr?.clicked }; };
    el.addEventListener("pointermove", point);
    el.addEventListener("pointerdown", point);
    for (const t of ["pointerleave", "pointercancel"]) el.addEventListener(t, () => (v.ptr = null));
    new ResizeObserver(() => {
      const d = min(devicePixelRatio || 1, 2);
      v.w = el.clientWidth; v.h = el.clientHeight;
      el.width = v.w * d; el.height = v.h * d;
      v.ctx.setTransform(d, 0, 0, d, 0, 0);
      if (!v.w) return;
      if (still.matches) for (let i = 0; i < 240; i++) draw(v, 1 / 60); // no motion: one picture, a few seconds in
      else draw(v, 0.001);
    }).observe(el);
    new IntersectionObserver(([e]) => { live[e.isIntersecting ? "add" : "delete"](v); }).observe(el);
    return v;
  });
  function draw(v, dt) {
    v.ctx.clearRect(0, 0, v.w, v.h);
    v.step(v.ctx, v.w, v.h, dt, v.ptr);
    if (v.ptr) v.ptr.clicked = false;
  }

  // Hero drone: a spring pulls it towards the mouse and, like a real quadcopter, it leans into its acceleration.
  const flyer = document.querySelector(".portrait"), drone = flyer?.querySelector(".drone"), eye = flyer?.querySelector(".eye");
  const d = { x: 0, y: 0, vx: 0, vy: 0, lean: 0, mx: 0, my: 0 };
  addEventListener("pointermove", (e) => { d.mx = (e.clientX / innerWidth) * 2 - 1; d.my = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  function hover(now, dt) {
    if (!drone || scrollY > innerHeight * 1.2) return;
    const tx = d.mx * 20 + sin(now / 1900) * 7, ty = d.my * 16 + sin(now / 1300) * 7;
    const ax = (tx - d.x) * 16 - d.vx * 5, ay = (ty - d.y) * 16 - d.vy * 5;
    d.vx += ax * dt; d.vy += ay * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    d.lean = mix(d.lean, clamp(ax * .03 + d.vx * .05, -14, 14), 1 - exp(-dt * 8));
    drone.setAttribute("transform", `translate(${d.x.toFixed(2)} ${d.y.toFixed(2)}) rotate(${d.lean.toFixed(2)} 320 150)`);
    eye?.setAttribute("transform", `translate(${(d.mx * 5).toFixed(2)} ${(d.my * 4).toFixed(2)})`);
  }

  let last = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = min((now - last) / 1000, .04);
    last = now;
    if (still.matches || !dt) return;
    hover(now, dt);
    live.forEach((v) => v.w && v.step && draw(v, dt));
  }
  requestAnimationFrame(tick);
})();
