// The live sketches: the hero drone and the canvas on each card (<canvas data-scene="...">).
// Each scene is a function that sets itself up and returns step(ctx, w, h, dt, pointer), called once per
// frame while it is on screen. dt is in seconds; pointer is { x, y, clicked } or null.
(() => {
  let HUE = "rgb(239,68,68)", RGB = "239,68,68"; // colour of the card being drawn, set in draw()
  const RED = "#ef4444", PAPER = "#f6f1f0", DIM = "rgba(246,241,240,.16)", BLUE = "#3b8bff", YELLOW = "#ffc81a";
  const { PI, sin, cos, hypot, min, max, atan2, random, floor, exp } = Math;
  const clamp = (v, a, b) => min(max(v, a), b);
  const mix = (a, b, t) => a + (b - a) * t;
  const wrap = (a) => atan2(sin(a), cos(a));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); };

  // The ten fruits GhostNet knows, drawn on 64x64 pixels.
  const leaf=(c,x,y,r)=>{c.save();c.translate(x,y);c.rotate(r);c.fillStyle="#4fa63d";c.beginPath();c.ellipse(6,0,7,3.2,0,0,7);c.fill();c.restore()};
  const stem=(c,x,y)=>{c.strokeStyle="#6d4526";c.lineWidth=2.5;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x,y-6,x+3,y-9);c.stroke()};
  const ball=(c,x,y,r,a,b,d)=>{const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r*1.05);g.addColorStop(0,a);g.addColorStop(.45,b);g.addColorStop(1,d);dot(c,x,y,r,g)};
  const FRUIT={
    apple(c){ball(c,27,35,16,"#ff9a80","#d3232b","#7d0f18");ball(c,38,35,16,"#e8453f","#c81e28","#6d0c14");stem(c,32,24);leaf(c,35,17,-.4)},
    orange(c){ball(c,32,34,20,"#ffc561","#f58a17","#c25a05");c.fillStyle="rgba(150,70,0,.35)";for(let i=0;i<26;i++)c.fillRect(18+(i*17)%29,20+(i*11)%29,1,1);dot(c,33,18,2,"#4c7a2a")},
    banana(c){for(const [w,col] of [[13,"#c99a17"],[10,"#f5cf33"],[3,"#fbe58a"]]){c.strokeStyle=col;c.lineWidth=w;c.lineCap="round";c.beginPath();c.arc(40,16,29,.55*PI,.97*PI);c.stroke()}c.strokeStyle="#6a4d16";c.lineWidth=4;c.beginPath();c.moveTo(11,15);c.lineTo(12,9);c.stroke()},
    watermelon(c){c.fillStyle="#2c7a35";c.beginPath();c.arc(32,20,28,0,PI);c.fill();c.fillStyle="#dcefc0";c.beginPath();c.arc(32,20,25,0,PI);c.fill();c.fillStyle="#e63c48";c.beginPath();c.arc(32,20,22.5,0,PI);c.fill();c.fillStyle="#241012";for(const [x,y] of [[20,26],[28,31],[36,31],[44,26],[32,24],[32,37]])c.fillRect(x-1,y-1.5,2,3.5)},
    strawberry(c){const g=c.createLinearGradient(16,18,48,54);g.addColorStop(0,"#ff5a55");g.addColorStop(.5,"#dd1f2d");g.addColorStop(1,"#8f0f1c");c.fillStyle=g;c.beginPath();c.moveTo(32,56);c.bezierCurveTo(6,38,12,17,32,20);c.bezierCurveTo(52,17,58,38,32,56);c.fill();c.fillStyle="#ffdf8e";for(let y=0;y<5;y++)for(let x=0;x<5-y*.8;x++)c.fillRect(19+y*2.6+x*6+(y%2)*1,26+y*5.5,1.4,2);for(const r of [-2.6,-1.9,-1.2,-.5,0,3.1])leaf(c,32,19,r)},
    kiwi(c){dot(c,32,33,22,"#7a5a33");dot(c,32,33,20,"#8fbf2f");const g=c.createRadialGradient(32,33,3,32,33,20);g.addColorStop(0,"#f2f3c8");g.addColorStop(.3,"#e6eea6");g.addColorStop(.42,"#93c437");g.addColorStop(1,"#6fa51f");dot(c,32,33,19,g);c.fillStyle="#1c1a10";for(let i=0;i<20;i++){const a=i*PI/10;c.save();c.translate(32+cos(a)*9.5,33+sin(a)*9.5);c.rotate(a);c.fillRect(-1.6,-.6,3.2,1.3);c.restore()}},
    cherry(c){c.strokeStyle="#5d7a2a";c.lineWidth=1.8;c.beginPath();c.moveTo(21,38);c.quadraticCurveTo(26,18,40,9);c.moveTo(44,40);c.quadraticCurveTo(44,22,40,9);c.stroke();ball(c,21,43,11,"#ff8080","#c4101f","#5e0610");ball(c,44,45,11,"#ff8080","#c4101f","#5e0610");leaf(c,40,10,.2)},
    avocado(c){c.save();c.translate(32,32);c.rotate(.3);const p=(s,f)=>{c.fillStyle=f;c.beginPath();c.moveTo(0,-25*s);c.bezierCurveTo(12*s,-25*s,19*s,-2*s,19*s,8*s);c.bezierCurveTo(19*s,30*s,-19*s,30*s,-19*s,8*s);c.bezierCurveTo(-19*s,-2*s,-12*s,-25*s,0,-25*s);c.fill()};p(1,"#33451c");p(.92,"#a9c354");p(.8,"#e9ecac");ball(c,0,9,8.5,"#c08a55","#8a5428","#54300f");c.restore()},
    pineapple(c){const g=c.createLinearGradient(18,20,46,58);g.addColorStop(0,"#f2b632");g.addColorStop(1,"#a8641a");c.fillStyle=g;c.beginPath();c.ellipse(32,40,13,18,0,0,7);c.fill();c.save();c.clip();c.strokeStyle="rgba(100,55,10,.75)";c.lineWidth=1;for(let i=-60;i<90;i+=6){c.beginPath();c.moveTo(i,20);c.lineTo(i+40,60);c.moveTo(i,60);c.lineTo(i+40,20);c.stroke()}c.restore();c.fillStyle="#3f7d33";for(const a of [-1,-.65,-.3,0,.3,.65,1]){c.save();c.translate(32,24);c.rotate(a);c.beginPath();c.moveTo(-3,0);c.quadraticCurveTo(-2,-12,0,-20);c.quadraticCurveTo(2,-12,3,0);c.fill();c.restore()}},
    mango(c){c.save();c.translate(32,34);c.rotate(-.5);const g=c.createRadialGradient(-6,-6,2,0,0,23);g.addColorStop(0,"#ffd860");g.addColorStop(.5,"#f39a2a");g.addColorStop(.8,"#dd4f35");g.addColorStop(1,"#6f8a2f");c.fillStyle=g;c.beginPath();c.ellipse(0,0,22,16,0,0,7);c.fill();c.restore();stem(c,43,17)}};
  function drawFruit(name) { // turned, scaled and flipped a little, so no two are the same
    const cv = document.createElement("canvas"), c = cv.getContext("2d", { willReadFrequently: true }), z = .85 + random() * .3;
    cv.width = cv.height = 64;
    c.fillStyle = "#fff"; c.fillRect(0, 0, 64, 64);
    c.translate(32, 32); c.rotate((random() - .5) * .6); c.scale(random() < .5 ? -z : z, z); c.translate(-32, -32);
    FRUIT[name](c);
    return cv;
  }
  let seenByNet = {}; // what the ghostnet scene looked at last; the dropout scene uses it too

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

    // The trained GhostNet (ghostnet.js) looking at a fruit drawn on the spot. Every small square is a real feature map.
    ghostnet(el) {
      const NAMES = ["Stem", "Block 1", "Block 2", "Block 3", "Block 4", "1×1 conv"];
      let cur, old, t = 9, wait = 5, held = false, kind = 9, bars = {};
      const tint = (maps, k) => { // each channel as its own little picture, stretched from its darkest to its brightest value
        const { c, n, d } = maps, half = k > 0 && k < 5 ? c / 2 : c;
        return Array.from({ length: c }, (_, i) => {
          const cv = document.createElement("canvas"), x = cv.getContext("2d"), img = x.createImageData(n, n), part = d.subarray(i * n * n, (i + 1) * n * n);
          let lo = Infinity, hi = -Infinity;
          for (const v of part) { lo = min(lo, v); hi = max(hi, v); }
          const to = i < half ? [246, 241, 240] : [255, 143, 171];
          part.forEach((v, p) => { const g = .07 + .93 * ((v - lo) / (hi - lo || 1)); for (let q = 0; q < 3; q++) img.data[p * 4 + q] = to[q] * g; img.data[p * 4 + 3] = 255; });
          cv.width = cv.height = n; x.putImageData(img, 0, 0);
          return cv;
        });
      };
      function look(name) {
        const cv = drawFruit(name), out = GHOSTNET(cv.getContext("2d").getImageData(0, 0, 64, 64).data);
        old = cur; t = 0;
        cur = { name, cv, probs: out.probs, maps: out.maps.map(tint), sizes: out.maps.map((m) => m.n) };
        cur.top = GHOSTNET.classes.map((n, i) => [n, out.probs[i]]).sort((a, b) => b[1] - a[1]).slice(0, 4);
        seenByNet = { name, pooled: out.pooled };
        document.querySelectorAll("[data-fruit]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.fruit === name));
        if (held) el.setAttribute("aria-label", `GhostNet was shown a drawn ${name} and answers ${cur.top[0][0]}, ${Math.round(cur.top[0][1] * 100)}% sure`);
      }
      const ORDER = ["kiwi", "strawberry", "mango", "pineapple", "banana", "orange", "cherry", "avocado", "apple", "watermelon"];
      const next = () => look(ORDER[kind = (kind + 1) % ORDER.length]);
      el.addEventListener("control", (e) => { held = true; look(e.detail); });
      return (c, w, h, dt, ptr) => {
        if (!cur || ptr?.clicked) next();
        if (!held && !ptr && (wait -= dt) < 0) { wait = 5; next(); }
        t += dt;
        const small = w < 960, pad = small ? 16 : 28, size = small ? 112 : min(180, w * .14), iy = small ? 18 : (h - size) / 2 - 14;
        const font = (n, b = 600) => (c.font = `${b} ${n}px 'Plus Jakarta Sans', system-ui, sans-serif`);
        c.imageSmoothingEnabled = false; c.textBaseline = "alphabetic";
        c.drawImage(cur.cv, pad, iy, size, size);
        font(13); c.fillStyle = PAPER; c.fillText(`Drawn: ${cur.name}`, pad, iy + size + 20);
        font(12, 500); c.fillStyle = "#a8a8b0"; c.fillText("64×64 pixels", pad, iy + size + 37);

        // feature maps, stage by stage
        const x0 = small ? pad : pad + size + 44, x1 = small ? w - pad : w - 250, perRow = small ? 3 : 6, colW = (x1 - x0) / perRow, top = small ? 190 : 0, rowH = small ? (h - top - 28) / 2 : h - 34;
        let zoom;
        cur.maps.forEach((maps, k) => {
          const cols = maps.length > 28 ? (small ? 6 : 4) : 4, rows = Math.ceil(maps.length / cols), cell = floor(min((colW - 16) / cols, (rowH - 52) / (small ? 8 : 11)));
          const x = x0 + (k % perRow) * colW, y = small ? top + floor(k / 3) * rowH : (h - 34 - rows * cell) / 2 - 6, on = clamp((t - .12 - k * .16) / .22, 0, 1), split = k > 0 && k < 5;
          maps.forEach((m, i) => {
            // Ghost blocks: the pointwise half on the left, and beside each map the ghost made from it
            const half = maps.length / 2, j = split ? i % half : i, cx = split ? (j % 2) + (i >= half ? 2 : 0) : i % cols, cy = floor(j / (split ? 2 : cols));
            const px = x + cx * cell + (split && i >= half ? 4 : 0), py = y + cy * cell, s = cell - 2;
            if (on < 1 && old) c.drawImage(old.maps[k][i], px, py, s, s);
            c.globalAlpha = on; c.drawImage(m, px, py, s, s); c.globalAlpha = 1;
            if (ptr && ptr.x >= px && ptr.x < px + cell && ptr.y >= py && ptr.y < py + cell) zoom = { m, px, py, s, label: !split ? "Channel " + (i + 1) : (i < half ? "Pointwise " : "Ghost of ") + (j + 1) };
          });
          const ly = y + rows * cell + 16;
          font(12); c.fillStyle = PAPER; c.fillText(NAMES[k], x, ly);
          font(12, 500); c.fillStyle = "#a8a8b0"; c.fillText(`${maps.length} × ${cur.sizes[k]}²`, x, ly + 16);
        });

        // the answer
        const bx = small ? pad + size + 22 : w - 214, bw = w - pad - bx, by = small ? 30 : h / 2 - 78, step = small ? 32 : 42, ready = t > 1.15;
        cur.top.forEach(([name, p], i) => {
          const at = (bars[i] = mix(bars[i] ?? 0, ready || !old ? p : 0, 1 - exp(-dt * 10))), y = by + i * step;
          font(13, i ? 500 : 700); c.fillStyle = i ? "#a8a8b0" : PAPER; c.fillText(name, bx, y);
          c.textAlign = "right"; c.fillText(`${Math.round(at * 100)}%`, bx + bw, y); c.textAlign = "left";
          c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(bx, y + 6, bw, 5);
          c.fillStyle = i ? "#8d8586" : HUE; c.fillRect(bx, y + 6, bw * at, 5);
        });
        if (!small && (ready || !old)) { font(13, 500); c.fillStyle = "#a8a8b0"; c.fillText(cur.top[0][0] === cur.name ? "Correct" : `Wrong, the answer is ${cur.name}`, bx, by + 4 * step + 4); }

        // key
        const ky = h - 14; font(12, 500);
        c.fillStyle = PAPER; c.fillRect(x0, ky - 9, 10, 10); c.fillStyle = "#c8c8ce"; c.fillText("Pointwise", x0 + 16, ky);
        c.fillStyle = HUE; c.fillRect(x0 + 92, ky - 9, 10, 10); c.fillStyle = "#c8c8ce"; c.fillText("Depthwise “ghosts”", x0 + 108, ky);

        if (zoom) {
          const s = 112, x = clamp(zoom.px + zoom.s / 2 - s / 2, 6, w - s - 6), y = zoom.py > s + 40 ? zoom.py - s - 32 : zoom.py + zoom.s + 8;
          c.fillStyle = "#000"; c.fillRect(x - 5, y - 5, s + 10, s + 30); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1; c.strokeRect(x - 5.5, y - 5.5, s + 11, s + 31);
          c.drawImage(zoom.m, x, y, s, s); font(12); c.fillStyle = PAPER; c.fillText(zoom.label, x, y + s + 17);
        }
      };
    },

    // One Ghost module, 16 channels in and 52 out: a pointwise conv mixes all 16, then each result gets one cheap 3x3 of its own.
    pointwise() {
      let t = 0;
      return (c, w, h, dt, ptr) => {
        t += dt;
        const top = 34, H = h - 128, X = [w * .08, w * .47, w * .86], y = (n, i) => top + ((i + .5) * H) / n;
        const i = ptr && ptr.y < top + H ? clamp(floor(((ptr.y - top) / H) * 26), 0, 25) : floor(t * 1.4) % 26, k = ptr ? 1 : (t * 1.4) % 1;
        c.font = "600 12px 'Plus Jakarta Sans', system-ui, sans-serif"; c.textAlign = "center";
        ["16 in", "26 pointwise", "26 ghosts"].forEach((s, j) => { c.fillStyle = j === 2 ? HUE : PAPER; c.fillText(s, clamp(X[j], 34, w - 34), 18); });
        c.lineWidth = 1;
        for (let a = 0; a < 16; a++) { c.strokeStyle = `rgba(246,241,240,${.5 * min(1, k * 3)})`; c.beginPath(); c.moveTo(X[0] + 14, y(16, a)); c.lineTo(X[1] - 14, y(26, i)); c.stroke(); }
        c.strokeStyle = HUE; c.lineWidth = 2; c.globalAlpha = clamp(k * 3 - 1, 0, 1); c.beginPath(); c.moveTo(X[1] + 14, y(26, i)); c.lineTo(X[2] - 14, y(26, i)); c.stroke();
        const mx = (X[1] + X[2]) / 2, my = clamp(y(26, i), top + 14, top + H - 14); // its 3x3 filter
        c.fillStyle = "#0a0a0a"; c.fillRect(mx - 15, my - 15, 30, 30); c.fillStyle = HUE;
        for (let a = 0; a < 9; a++) c.fillRect(mx - 13 + (a % 3) * 9, my - 13 + floor(a / 3) * 9, 8, 8);
        c.globalAlpha = 1;
        [16, 26, 26].forEach((n, j) => { for (let a = 0; a < n; a++) { const on = !j || a === i; c.fillStyle = j === 2 ? (on ? HUE : `rgba(${RGB},.4)`) : on ? PAPER : "rgba(246,241,240,.4)"; c.fillRect(X[j] - 13, y(n, a) - (H / n) * .33, 26, (H / n) * .66); } });
        c.textAlign = "left";
        [["Standard 3×3", 7488, "#8d8586"], ["Ghost module", 650, HUE]].forEach(([name, v, col], j) => { // cost, to scale
          const by = h - 72 + j * 38;
          c.fillStyle = PAPER; c.fillText(name, 16, by); c.textAlign = "right"; c.fillText(v.toLocaleString("en") + " weights", w - 16, by); c.textAlign = "left";
          c.fillStyle = col; c.fillRect(16, by + 7, ((w - 32) * v) / 7488, 9);
        });
      };
    },

    // Real teacher scores for one training mango (image 00081), softened by the temperature on the slider.
    distill(el) {
      const Z = [-6.06, -.86, 1.4, -1.95, 4.02, 8.86, 6.16, -.33, -1.31, -4.11], at = Z.map(() => 0);
      let T = 4;
      el.addEventListener("control", (e) => (T = +e.detail));
      return (c, w, h, dt) => {
        const e = Z.map((z) => exp((z - 8.86) / T)), sum = e.reduce((a, v) => a + v), row = (h - 24) / 10, x = 96, W = w - x - 60;
        c.font = "600 13px 'Plus Jakarta Sans', system-ui, sans-serif"; c.textBaseline = "middle";
        GHOSTNET.classes.forEach((name, i) => {
          const y = 12 + (i + .5) * row, p = e[i] / sum; at[i] = mix(at[i], p, 1 - exp(-dt * 14));
          c.fillStyle = i === 5 ? PAPER : "#a8a8b0"; c.fillText(name, 14, y);
          c.fillStyle = "rgba(255,255,255,.06)"; c.fillRect(x, y - row * .28, W, row * .56);
          c.fillStyle = i === 5 ? HUE : "#b9b1b1"; c.fillRect(x, y - row * .28, max(1, W * at[i]), row * .56);
          c.textAlign = "right"; c.fillStyle = i === 5 ? PAPER : "#c8c8ce"; c.fillText(p < .005 ? "<1%" : `${Math.round(p * 100)}%`, w - 14, y); c.textAlign = "left";
        });
        c.textBaseline = "alphabetic";
      };
    },

    // The 44 averaged features in front of the last layer, for the fruit in the big picture, with 10% dropout switched on.
    dropout(el) {
      let mask, wait = 0, held = false, bars = [0, 0, 0];
      const drop = () => { mask = Array.from({ length: 44 }, () => random() >= .1); };
      el.addEventListener("control", () => { held = true; drop(); });
      return (c, w, h, dt, ptr) => {
        if (!mask || ptr?.clicked || (!held && (wait -= dt) < 0)) { wait = 2.4; drop(); }
        const f = seenByNet.pooled;
        if (!f) return;
        const cols = 11, s = min((w - 32) / cols, (h - 158) / 4), x0 = (w - s * cols) / 2, lo = min(...f), hi = max(...f);
        c.font = "600 13px 'Plus Jakarta Sans', system-ui, sans-serif";
        f.forEach((v, i) => {
          const x = x0 + (i % cols) * s + 2, y = 14 + floor(i / cols) * s, a = s - 4;
          if (mask[i]) { c.fillStyle = `rgba(246,241,240,${.08 + .85 * ((v - lo) / (hi - lo))})`; c.fillRect(x, y, a, a); return; }
          c.strokeStyle = HUE; c.lineWidth = 1.5; c.strokeRect(x + 1, y + 1, a - 2, a - 2);
          c.beginPath(); c.moveTo(x + a * .3, y + a * .3); c.lineTo(x + a * .7, y + a * .7); c.moveTo(x + a * .7, y + a * .3); c.lineTo(x + a * .3, y + a * .7); c.stroke();
        });
        const gone = mask.filter((m) => !m).length, by = 14 + 4 * s + 24;
        c.fillStyle = "#a8a8b0"; c.fillText(`${gone} of 44 off, shown a drawn ${seenByNet.name}`, x0 + 2, by);
        const probs = GHOSTNET.head(f.map((v, i) => (mask[i] ? v / .9 : 0))).probs, best = probs.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]).slice(0, 3);
        best.forEach(([p, i], j) => {
          const y = by + 26 + j * 30, W = s * cols - 4; bars[j] = mix(bars[j], p, 1 - exp(-dt * 12));
          c.fillStyle = j ? "#a8a8b0" : PAPER; c.fillText(GHOSTNET.classes[i], x0 + 2, y); c.textAlign = "right"; c.fillText(`${Math.round(p * 100)}%`, x0 + 2 + W, y); c.textAlign = "left";
          c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(x0 + 2, y + 6, W, 5); c.fillStyle = j ? "#8d8586" : HUE; c.fillRect(x0 + 2, y + 6, W * bars[j], 5);
        });
      };
    },

    // The idea behind next semester's project: a robot that remembers what its camera has seen and minds what moves.
    aware() {
      const THINGS = [["Table", .3, .42, .085], ["Shelf", .62, .2, .075], ["Plant", .8, .55, .05], ["Boxes", .52, .67, .065], ["Chair", .13, .75, .05]];
      const ROUTE = [[.12, .18], [.42, .13], [.47, .43], [.7, .42], [.91, .2], [.92, .8], [.68, .9], [.36, .9], [.28, .66], [.1, .5]];
      const G = 13, FOV = .62;
      let size = "", me, seen, cols, rows, known, person, near = 0, spin = 0;
      return (c, w, h, dt, ptr) => {
        const m = min(w, h * 1.7), R = m * .3;
        if (size !== w + "x" + h) { size = w + "x" + h; cols = Math.ceil(w / G); rows = Math.ceil(h / G); seen = new Float32Array(cols * rows); known = THINGS.map(() => 0); me = { x: ROUTE[0][0] * w, y: ROUTE[0][1] * h, dir: 0, v: 0, to: 1 }; person = { a: 2, x: 0, y: 0, k: 0 }; }
        const things = THINGS.map(([n, x, y, r]) => [n, x * w, y * h, r * m]);
        person.a += dt * .32;
        const px = ptr ? ptr.x : w * (.5 + .38 * sin(person.a)), py = ptr ? ptr.y : h * (.5 + .4 * sin(person.a * 2 + .6)), ease = 1 - exp(-dt * 6);
        person.x = person.x ? mix(person.x, px, ease) : px; person.y = person.y ? mix(person.y, py, ease) : py;

        // look: rays from the camera light up the floor until something blocks them
        spin += dt; const cam = me.dir + sin(spin * 1.1) * .5, hits = things.map(() => false); let sees = false;
        for (let i = 0; i < seen.length; i++) seen[i] = max(seen[i] - dt * .05, min(seen[i], .3));
        const edge = [];
        for (let a = -FOV; a <= FOV; a += .02) {
          const dx = cos(cam + a), dy = sin(cam + a); let d = 8;
          for (; d < R; d += 5) {
            const x = me.x + dx * d, y = me.y + dy * d;
            if (x < 0 || y < 0 || x >= w || y >= h) break;
            if (hypot(x - person.x, y - person.y) < 9) { sees = true; break; }
            const hit = things.findIndex(([, a, b, r]) => hypot(x - a, y - b) < r);
            if (hit >= 0) { hits[hit] = true; break; }
            seen[floor(y / G) * cols + floor(x / G)] = 1;
          }
          edge.push([me.x + dx * d, me.y + dy * d]);
        }
        hits.forEach((on, i) => (known[i] = on ? 1 : max(known[i] - dt * .05, min(known[i], .5))));
        person.k = mix(person.k, sees ? 1 : 0, 1 - exp(-dt * 7));

        // drive: next corner of the route, waiting for people in the way
        const [gx, gy] = [ROUTE[me.to][0] * w, ROUTE[me.to][1] * h], gap = hypot(person.x - me.x, person.y - me.y), ahead = Math.abs(wrap(atan2(person.y - me.y, person.x - me.x) - me.dir)) < 1;
        const stop = sees && ahead && gap < R * .55; near = mix(near, stop ? 1 : 0, 1 - exp(-dt * 8));
        const turn = wrap(atan2(gy - me.y, gx - me.x) - me.dir);
        if (!stop) me.dir += clamp(turn, -2 * dt, 2 * dt);
        me.v = mix(me.v, stop ? 0 : m * .11 * max(.12, cos(turn)), 1 - exp(-dt * 5));
        me.x += cos(me.dir) * me.v * dt; me.y += sin(me.dir) * me.v * dt;
        if (hypot(gx - me.x, gy - me.y) < 16) me.to = (me.to + 1) % ROUTE.length;

        for (let i = 0; i < seen.length; i++) if (seen[i] > .02) { c.fillStyle = `rgba(246,241,240,${seen[i] * .13})`; c.fillRect((i % cols) * G, floor(i / cols) * G, G - 1, G - 1); }
        c.fillStyle = `rgba(${RGB},.14)`; c.beginPath(); c.moveTo(me.x, me.y); edge.forEach((p) => c.lineTo(...p)); c.closePath(); c.fill();
        c.font = "600 12px 'Plus Jakarta Sans', system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 1.5;
        things.forEach(([name, x, y, r], i) => {
          const k = known[i]; c.beginPath(); c.arc(x, y, r, 0, 7);
          c.fillStyle = `rgba(246,241,240,${.03 + .1 * k})`; c.fill();
          c.strokeStyle = hits[i] ? HUE : `rgba(246,241,240,${.12 + .5 * k})`; c.setLineDash(k ? [] : [3, 5]); c.stroke(); c.setLineDash([]);
          c.fillStyle = `rgba(246,241,240,${k ? .45 + .55 * k : 0})`; c.fillText(name, x, y);
        });
        dot(c, person.x, person.y, 8, `rgba(255,200,26,${.35 + .65 * person.k})`);
        if (person.k > .1) { c.globalAlpha = person.k; c.strokeStyle = YELLOW; c.strokeRect(person.x - 15, person.y - 15, 30, 30); c.fillStyle = YELLOW; c.fillText(ptr ? "You" : "Person", clamp(person.x, 26, w - 26), person.y > 36 ? person.y - 25 : person.y + 27); c.globalAlpha = 1; }
        c.save(); c.translate(me.x, me.y); c.rotate(me.dir); // the robot: two wheels, a round body and a camera that turns
        c.fillStyle = "#000"; c.strokeStyle = "#8f8788"; for (const y of [-14, 9]) { c.fillRect(-7, y, 14, 5); c.strokeRect(-7, y, 14, 5); }
        dot(c, 0, 0, 11, PAPER); c.rotate(cam - me.dir); c.fillStyle = "#1a1213"; c.fillRect(0, -5, 10, 10); dot(c, 9, 0, 3, HUE); c.restore();
        if (near > .1) { c.globalAlpha = near; c.fillStyle = PAPER; c.fillText("Waiting", clamp(me.x, 30, w - 30), me.y > 40 ? me.y - 27 : me.y + 29); c.globalAlpha = 1; }
        c.textAlign = "left"; c.textBaseline = "alphabetic";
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
          dot(c, x, y, r, `rgba(${RGB},.13)`);
          c.strokeStyle = `rgba(${RGB},.45)`; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
          c.strokeStyle = `rgba(${RGB},.14)`; c.beginPath(); c.arc(x, y, r + 14, 0, 7); c.stroke();
          c.beginPath(); c.arc(x, y, r * .55, 0, 7); c.stroke();
        }
        for (let i = 1; i < trail.length; i++) { c.strokeStyle = `rgba(246,241,240,${(.55 * i) / trail.length})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(...trail[i - 1]); c.lineTo(...trail[i]); c.stroke(); }
        for (const [x, y, k] of near) { c.strokeStyle = `rgba(${RGB},${k})`; c.beginPath(); c.moveTo(me.x, me.y); c.lineTo(x, y); c.stroke(); dot(c, x, y, 2.5, `rgba(${RGB},${k})`); }
        c.strokeStyle = PAPER; c.lineWidth = 1.5; // the goal
        c.beginPath(); c.arc(to.x, to.y, 8, 0, 7); c.moveTo(to.x - 13, to.y); c.lineTo(to.x - 4, to.y); c.moveTo(to.x + 4, to.y); c.lineTo(to.x + 13, to.y); c.moveTo(to.x, to.y - 13); c.lineTo(to.x, to.y - 4); c.moveTo(to.x, to.y + 4); c.lineTo(to.x, to.y + 13); c.stroke();
        c.save(); c.translate(me.x, me.y); c.rotate(me.dir); spin += dt * 34;
        c.strokeStyle = PAPER; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, -10); c.lineTo(10, 10); c.moveTo(-10, 10); c.lineTo(10, -10); c.stroke();
        for (const [x, y] of [[-11, -11], [11, 11], [-11, 11], [11, -11]]) { dot(c, x, y, 8, "rgba(246,241,240,.22)"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - cos(spin) * 8, y - sin(spin) * 8); c.lineTo(x + cos(spin) * 8, y + sin(spin) * 8); c.stroke(); }
        c.fillStyle = PAPER; c.beginPath(); c.roundRect(-7, -5, 14, 10, 4); c.fill(); dot(c, 5, 0, 2.2, HUE);
        c.restore();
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
          for (let i = 0; i < 9; i++) { c.globalAlpha = 1 - i / 9; dot(c, ...pos(m.t - i * .012), 5 - i * .45, m.back ? PAPER : HUE); }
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
          dot(c, x, y, R + 10 * g, `rgba(${RGB},${.22 * g})`);
          dot(c, x, y, R, "#15110c");
          c.strokeStyle = g > .05 ? HUE : "rgba(246,241,240,.4)"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke();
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
    const v = { el, ctx: el.getContext("2d"), step: SCENES[el.dataset.scene]?.(el), w: 0, h: 0, ptr: null, rgb: getComputedStyle(el).getPropertyValue("--glow").trim() || "239,68,68" };
    if (!v.step) { console.warn(`content.js: there is no scene called "${el.dataset.scene}"`); return v; }
    const point = (e) => { const r = el.getBoundingClientRect(); v.ptr = { x: e.clientX - r.left, y: e.clientY - r.top, clicked: e.type === "pointerdown" || v.ptr?.clicked }; };
    el.addEventListener("pointermove", point);
    el.addEventListener("pointerdown", point);
    for (const t of ["pointerleave", "pointercancel"]) el.addEventListener(t, () => (v.ptr = null));
    el.addEventListener("control", () => { if (still.matches && v.w) settle(v); });
    new ResizeObserver(() => {
      const d = min(devicePixelRatio || 1, 2);
      v.w = el.clientWidth; v.h = el.clientHeight;
      el.width = v.w * d; el.height = v.h * d;
      v.ctx.setTransform(d, 0, 0, d, 0, 0);
      if (!v.w) return;
      if (still.matches) settle(v);
      else draw(v, 0.001);
    }).observe(el);
    new IntersectionObserver(([e]) => { live[e.isIntersecting ? "add" : "delete"](v); }).observe(el);
    return v;
  });
  function settle(v) { for (let i = 0; i < 240; i++) draw(v, 1 / 60); } // no motion: one picture, a few seconds in
  function draw(v, dt) {
    RGB = v.rgb; HUE = `rgb(${RGB})`;
    v.ctx.clearRect(0, 0, v.w, v.h);
    v.step(v.ctx, v.w, v.h, dt, v.ptr);
    if (v.ptr) v.ptr.clicked = false;
  }

  // Buttons and sliders that steer a scene: <... data-for="scene name">
  document.querySelectorAll("[data-for]").forEach((b) => b.addEventListener(b.type === "range" ? "input" : "click", () =>
    document.querySelector(`[data-scene="${b.dataset.for}"]`).dispatchEvent(new CustomEvent("control", { detail: b.dataset.fruit ?? b.value }))));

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
    live.forEach((v) => v.w && v.step && !v.el.classList.contains("sw-nomedia") && draw(v, dt)); // not while swarm.js still hides it
  }
  requestAnimationFrame(tick);
})();
