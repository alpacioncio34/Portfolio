// Turns the data in content.js into the page's containers. Runs before main.js and swarm.js.
// Each entry fills the element with that data-fill name in index.html.
{
  const each = (list, html) => (list ?? []).map(html).join("");
  const tags = (list) => (list?.length ? `<ul class="tags">${each(list, (t) => `<li>${t}</li>`)}</ul>` : "");
  const cardTop = (c) => `<div class="card-top"><span class="chip">${c.label}</span><span class="meta">${c.date}</span></div>`;
  const two = (i) => String(i + 1).padStart(2, "0");
  const SCENES = { // what each live sketch shows, for screen readers
    track: "Simulation of a driverless race car following a track marked with blue and yellow cones",
    fruit: "Pixelated 64 by 64 fruit pictures, rotated, recoloured and partly erased as in data augmentation",
    drone: "Simulation of a drone finding its way between obstacles",
    disk: "Hex view of a disk image in which a deleted picture is being recovered",
    relay: "Diagram of messages travelling between phone, backend and onboard computer",
  };
  const scene = (c) => (c.scene ? `<canvas class="scene" data-scene="${c.scene}" role="img" aria-label="${SCENES[c.scene]}"></canvas>` : "");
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
      <article class="card flagship project">
        ${scene(j)}
        ${cardTop(j)}
        <h3>${j.title}</h3>
        <p>${j.text}</p>
        ${j.metrics?.length ? `<ul class="metrics">${each(j.metrics, (m) => `<li><b>${m.value}</b>${m.label}</li>`)}</ul>` : ""}
      </article>`),
    tabs: each(C.steps, (s, i) => `<button role="tab" id="t${i + 1}" aria-controls="s${i + 1}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${i + 1}: ${s.title}</button>`),
    panels: each(C.steps, (s, i) => `<div class="panel" role="tabpanel" id="s${i + 1}" aria-labelledby="t${i + 1}"${i ? " hidden" : ""}><p class="kicker">Step ${two(i)}</p><h4>${s.title}</h4><p>${s.text}</p></div>`),
    filters: each(["All", ...C.filters], (f, i) => `<button type="button" aria-pressed="${!i}" data-filter="${i ? f : "all"}">${f} (${i ? C.projects.filter((p) => p.filter === f).length : C.projects.length})</button>`) + `<button type="button" class="by-tool" aria-pressed="false" hidden></button>`,
    projects: each(C.projects, (p) => `
      <article class="card project" data-cat="${p.filter}" data-tags="${(p.tags ?? []).join("|")}">
        ${scene(p)}
        ${cardTop(p)}
        <h3>${p.title}</h3>
        <p>${p.text}</p>
        ${tags(p.tags)}
      </article>`),
    stack: each(C.stack, (s) => `<article class="card"><h3>${s.title}</h3><ul class="tags">${each(s.tags, (t) => `<li>${used.has(t) ? `<button type="button" data-tool="${t}">${t}</button>` : t}</li>`)}</ul></article>`),
    email: `<a href="mailto:${C.email}">${C.email}</a><button class="copy" type="button" data-copy="${C.email}">Copy email</button>`,
    clock: `<time></time> in ${C.city}`,
    links: each(C.links, (l) => `<a href="${l.url}">${l.title}</a>`),
  };

  document.querySelectorAll("[data-fill]").forEach((el) => (el.innerHTML = fill[el.dataset.fill]));
}
