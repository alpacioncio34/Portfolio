// Page behaviour: nav highlight, tabs, project filter, clock, copy email. The build animation is in swarm.js.
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// Melt from the current page into the changed one, where the browser can.
function crossfade(change) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const t = document.startViewTransition(change);
  t.ready.catch(() => {}); // skipped, e.g. in a background tab; the change is still made
  return t;
}

// Ask the cursors to build this part again (swarm.js); without them it is simply there.
const redraw = (...parts) => document.dispatchEvent(new CustomEvent("rebuild", { detail: parts }));

// ---------- nav highlight ----------
const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) $$(".dock nav a").forEach((a) => { if (a.hash === `#${e.target.id}`) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  movePill();
}), { rootMargin: "-50% 0px -50% 0px" });
$$("main > section").forEach((s) => seen.observe(s));

// One pill glides between the links (.dock nav::before).
const nav = $(".dock nav");
function movePill() {
  const a = nav.querySelector("[aria-current]");
  nav.classList.toggle("on", !!a);
  if (!a) return;
  nav.style.setProperty("--x", `${a.offsetLeft}px`);
  nav.style.setProperty("--w", `${a.offsetWidth}px`);
}
new ResizeObserver(movePill).observe(nav); // fonts arriving, phone layout

// ---------- light behind the page ----------
// It takes the colour of the card in the middle of the screen, and is red where there is none.
const lights = $$(".aura i");
const middle = new Set();
const mood = new IntersectionObserver((entries) => {
  entries.forEach((e) => middle[e.isIntersecting ? "add" : "delete"](e.target));
  const color = [...middle].at(-1)?.dataset.color ?? "red";
  lights.forEach((l) => l.classList.toggle("on", l.dataset.color === color));
}, { rootMargin: "-50% 0px -50% 0px" });
$$(".project").forEach((p) => mood.observe(p));

// ---------- tabs ----------
$$("[role=tablist]").forEach((list) => {
  const tabs = [...list.children];
  function selectTab(tab) {
    if (tab.getAttribute("aria-selected") === "true") return;
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    redraw(document.getElementById(tab.getAttribute("aria-controls")));
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      const next = tabs[(i + d + tabs.length) % tabs.length];
      next.focus();
      selectTab(next);
    });
  });
});
$(".dial input")?.addEventListener("input", (e) => (e.target.nextElementSibling.value = e.target.value));

// ---------- project filter ----------
const cards = $$(".bento .project");
const filters = $$(".filters button");
const byTool = $(".by-tool");
let filtering;
function filterCards(btn, keep) {
  // Named cards glide to their new places instead of jumping.
  cards.forEach((p, i) => (p.style.viewTransitionName = `card-${i}`));
  const t = filtering = crossfade(() => {
    byTool.hidden = btn !== byTool;
    filters.forEach((b) => b.setAttribute("aria-pressed", b === btn));
    const fresh = cards.filter((p) => p.hidden && keep(p));
    cards.forEach((p) => (p.hidden = !keep(p)));
    $(".bento").toggleAttribute("data-one", cards.filter((p) => !p.hidden).length === 1);
    if (fresh.length) redraw(...fresh);
  });
  Promise.resolve(t?.finished).finally(() => { if (t === filtering) cards.forEach((p) => (p.style.viewTransitionName = "")); });
}
const showAll = () => filterCards(filters[0], () => true);
filters.forEach((btn) => btn.addEventListener("click", () => {
  const f = btn.dataset.filter;
  if (btn === byTool) { showAll(); filters[0].focus({ preventScroll: true }); }
  else filterCards(btn, (p) => f === "all" || p.dataset.cat === f);
}));
// Tools in the stack show the projects that use them.
$$("[data-tool]").forEach((b) => b.addEventListener("click", () => {
  byTool.textContent = `Uses ${b.dataset.tool} ✕`;
  byTool.setAttribute("aria-label", `Showing projects that use ${b.dataset.tool}. Show all`);
  filterCards(byTool, (p) => p.dataset.tags.split("|").includes(b.dataset.tool));
  byTool.focus({ preventScroll: true });
  $("#projects").scrollIntoView();
}));

// ---------- my local time ----------
function tellTime() {
  $(".clock time").textContent = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: CONTENT.timeZone });
}
tellTime();
setInterval(tellTime, 10000);

// ---------- copy email ----------
const toast = $(".toast");
let toastTimer;
$(".copy").addEventListener("click", async (e) => {
  const text = e.currentTarget.dataset.copy;
  try {
    await navigator.clipboard.writeText(text);
    toast.textContent = "Email copied";
  } catch { toast.textContent = `Couldn't copy. Write to ${text}`; }
  toast.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("on"), 3000);
});

// ---------- glow that follows the pointer ----------
$$(".project").forEach((p) => p.addEventListener("pointermove", (e) => {
  const r = p.getBoundingClientRect();
  p.style.setProperty("--mx", `${e.clientX - r.left}px`);
  p.style.setProperty("--my", `${e.clientY - r.top}px`);
}));
