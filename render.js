// Turns the data in content.js into the page's containers. Runs before main.js and swarm.js.
// Each entry fills the element with that data-fill name in index.html.
{
  const each = (list, html) => (list ?? []).map(html).join("");
  const tags = (list) => (list?.length ? `<ul class="tags">${each(list, (t) => `<li>${t}</li>`)}</ul>` : "");
  const cardTop = (c) => `<div class="card-top"><span class="chip">${c.label}</span><span class="meta">${c.date}</span></div>`;
  const two = (i) => String(i + 1).padStart(2, "0");
  const SCENES = { // what each live sketch shows, for screen readers
    track: "Simulation of a driverless race car following a track marked with blue and yellow cones",
    ghostnet: "The trained GhostNet looking at a drawn fruit: the picture, the feature maps of each layer and the most likely answers",
    pointwise: "A Ghost module: 16 channels are mixed into 26 by a pointwise convolution, and 26 more are derived one by one. It needs 650 weights; a standard convolution needs 7,488",
    distill: "Bar chart of the teacher's scores for a photo of a mango. At temperature 4: mango 42%, orange 22%, kiwi 13%",
    dropout: "Grid of 44 features with about a tenth switched off, and the network's three most likely answers without them",
    drone: "Simulation of a drone finding its way between obstacles",
    aware: "Sketch of a mobile robot seen from above: its camera lights up the floor it can see, it remembers objects and it waits for a person",
    relay: "Diagram of messages travelling between phone, backend and onboard computer",
  };
  const scene = (c) => (c.scene ? `<canvas class="scene" data-scene="${c.scene}" role="img" aria-label="${SCENES[c.scene]}"></canvas>` : "");
  const metrics = (list) => (list?.length ? `<ul class="metrics">${each(list, (m) => `<li><b>${m.value}</b>${m.label}</li>`)}</ul>` : "");
  // Tabs and their panels; ids start with the given prefix, so there can be several sets on the page.
  const tabs = (list, id) => each(list, (s, i) => `<button type="button" role="tab" id="${id}-tab${i}" aria-controls="${id}${i}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${s}</button>`);
  const panels = (list, id, cls = "") => each(list, (html, i) => `<div class="panel ${cls}" role="tabpanel" id="${id}${i}" aria-labelledby="${id}-tab${i}"${i ? " hidden" : ""}>${html}</div>`);
  // Controls under a sketch. scenes.js passes them on to the scene named in data-for.
  const CONTROLS = {
    ghostnet: () => `<div class="pick" role="group" aria-label="Show the network a fruit"><span>Show it</span>${each(GHOSTNET.classes, (f) => `<button type="button" data-for="ghostnet" data-fruit="${f}" aria-pressed="false">${f}</button>`)}</div>`,
    distill: () => `<label class="dial">Temperature <input type="range" min="1" max="10" step="0.5" value="4" data-for="distill"><output>4</output></label>`,
    dropout: () => `<button type="button" class="again" data-for="dropout">Drop again</button>`,
  };
  const controls = (c) => CONTROLS[c.scene]?.() ?? "";
  const notes = (p) => (p.notes?.length ? `
        <div class="tabs" role="tablist" aria-label="How it works">${tabs(p.notes.map((n) => n.tab), "note")}</div>
        ${panels(p.notes.map((n) => `<div><h4>${n.title}</h4><p>${n.text}</p><code>${n.formula}</code></div><div class="figure">${scene(n)}${controls(n)}</div>`), "note", "note")}` : "");
  const used = new Set(CONTENT.projects.flatMap((p) => p.tags ?? []));
  const C = CONTENT;

  const fill = {
    stats: each(C.stats, (s) => `<div><dt>${s.label}</dt><dd>${s.value}</dd></div>`),
    highlights: each(C.highlights, (h, i) => `
      <article>
        <p class="hud-top"><b>${two(i)}.</b><span>${h.tag}</span></p>
        <h2>${h.title}</h2>
        <p>${h.text}</p>
      </article>`) + tags(C.heroTags),
    education: each(C.education, (e) => `
      <article>
        <h3>${e.title}</h3>
        <p class="meta">${e.date}</p>
        <p>${e.text}</p>
      </article>`),
    points: each(C.points, (p) => `<li><h3>${p.title}</h3><p>${p.text}</p></li>`),
    jobs: each(C.jobs, (j) => `
      <article class="card flagship project" data-color="${j.color ?? "red"}">
        ${scene(j)}
        ${cardTop(j)}
        <h3>${j.title}</h3>
        <p>${j.text}</p>
        ${metrics(j.metrics)}
      </article>`),
    tabs: tabs(C.steps.map((s, i) => `${i + 1}: ${s.title}`), "step"),
    panels: panels(C.steps.map((s) => `<h4>${s.title}</h4><p>${s.text}</p>`), "step"),
    filters: each(["All", ...C.filters], (f, i) => `<button type="button" aria-pressed="${!i}" data-filter="${i ? f : "all"}">${f} (${i ? C.projects.filter((p) => p.filter === f).length : C.projects.length})</button>`) + `<button type="button" class="by-tool" aria-pressed="false" hidden></button>`,
    projects: each(C.projects, (p) => `
      <article class="card project ${p.size ?? ""}" data-color="${p.color ?? "red"}" data-cat="${p.filter}" data-tags="${(p.tags ?? []).join("|")}">
        ${scene(p)}${controls(p)}
        ${cardTop(p)}
        <h3>${p.title}</h3>
        <p>${p.text}</p>
        ${metrics(p.metrics)}${notes(p)}
        ${tags(p.tags)}
        ${p.link ? `<a class="btn" href="${p.link.url}">${p.link.title}</a>` : ""}
      </article>`),
    stack: each(C.stack, (s) => `<article class="card"><h3>${s.title}</h3><ul class="tags">${each(s.tags, (t) => `<li>${used.has(t) ? `<button type="button" data-tool="${t}">${t}</button>` : t}</li>`)}</ul></article>`),
    email: `<a href="mailto:${C.email}">${C.email}</a><button class="copy" type="button" data-copy="${C.email}">Copy email</button>`,
    clock: `<time></time> in ${C.city}`,
    links: each(C.links, (l) => `<a href="${l.url}">${l.title}</a>`),
  };

  document.querySelectorAll("[data-fill]").forEach((el) => (el.innerHTML = fill[el.dataset.fill]));
}
