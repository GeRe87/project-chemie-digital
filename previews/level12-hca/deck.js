import katex from "./katex/katex.mjs";
import lecture from "./lecture.js";
import { createTeachingCategory } from "./teaching-category.mjs";
import { euclidean } from "./hca.js";
import { stagedScene, drawWalk, cutFigure, stopWalk } from "./hca-walkthrough.js";
import { drawAnalysis } from "./hca-analysis.js";
import { drawTable } from "./kmeans-table.js";
import { drawScatter } from "./kmeans-scatter.js";
import { drawValidation } from "./cluster-validation.js";
import { distanceFigure, svgElement } from "./distance-figures.js";
import { mountScroll, mountPrint } from "./scroll.js";

const deck = document.querySelector("#deck");
const params = new URLSearchParams(location.search);
const printing = params.has("print-pdf");
const scrolling = !printing && params.get("view") !== "deck";
const pages = [];
const previous = document.querySelector("#back");
const next = document.querySelector("#forward");
const counter = document.querySelector("#counter");
const themeButton = document.querySelector("#theme");
const progress = document.querySelector(".progress");
const series = ["--pcd-chart-series-1", "--pcd-chart-series-2", "--pcd-chart-series-4",
  "--pcd-chart-series-3", "--pcd-chart-series-5"];
let colors, ink, muted, grid;
let redraw;
let plotObserver;

function setTheme(theme) {
  document.body.dataset.presentationTheme = theme;
  const dark = theme === "dark";
  themeButton.title = dark ? "Switch to light mode" : "Switch to dark mode";
  themeButton.setAttribute("aria-label", themeButton.title);
  themeButton.setAttribute("aria-pressed", String(!dark));
  const world = new URL("../../", location.href);
  if (!dark) world.searchParams.set("theme", "light");
  if (!scrolling) world.searchParams.set("view", "deck");
  document.querySelector(".overworld").href = world;
  const style = getComputedStyle(document.body);
  ink = style.getPropertyValue("--pcd-chart-text").trim();
  colors = series.map(name => {
    const color = style.getPropertyValue(name).trim();
    return dark ? color : `color-mix(in srgb, ${color} 85%, ${ink})`;
  });
  muted = style.getPropertyValue("--pcd-chart-axis").trim();
  grid = style.getPropertyValue("--pcd-chart-grid").trim();
  redraw?.();
}
themeButton.addEventListener("click", () => {
  const theme = document.body.dataset.presentationTheme === "light" ? "dark" : "light";
  const url = new URL(location.href);
  url.searchParams.set("theme", theme);
  history.replaceState(null, "", url);
  setTheme(theme);
});
setTheme(printing || params.get("theme") === "light" ? "light" : "dark");
const comparisonSamples = lecture.water.slice(0, 4).map(sample => ({ ...sample, values: sample.values.slice(0, 2) }));

function node(tag, value, css) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  if (css) element.className = css;
  return element;
}

function appendMathText(element, content) {
  content.split(/\$([^$]+)\$/u).forEach((part, index) => {
    if (index % 2 === 0) {
      element.append(part);
    } else {
      const math = node("span");
      katex.render(part, math);
      element.append(math);
    }
  });
  return element;
}

function choice(parent, label, entries, value, handler) {
  const wrapper = node("label", label + " ");
  const select = node("select");
  for (const [id, title] of entries) {
    const option = node("option", title);
    option.value = id;
    select.append(option);
  }
  select.value = value;
  select.addEventListener("change", () => handler(select.value));
  wrapper.append(select);
  parent.append(wrapper);
  return select;
}

function canvas(container, label, width, height) {
  const drawing = node("canvas");
  drawing.width = width * 2;
  drawing.height = height * 2;
  drawing.setAttribute("role", "img");
  drawing.setAttribute("aria-label", label);
  const context = drawing.getContext("2d");
  context.scale(2, 2);
  context.lineJoin = "round";
  container.append(drawing);
  return { drawing, context, width, height };
}

function columnPlot(container, label, width, height) {
  const plot = canvas(container, label, width, height);
  const {drawing, context} = plot;
  drawing.style.aspectRatio = `${width} / ${height}`;
  plotObserver = new ResizeObserver(([{contentRect: box}]) => {
    if (!drawing.isConnected || !box.width || !box.height) return;
    plot.height = Math.round(width * box.height / box.width);
    drawing.height = 2 * plot.height;
    context.setTransform(2, 0, 0, 2, 0, 0);
    context.lineJoin = "round";
    redraw?.();
  });
  plotObserver.observe(drawing);
  return plot;
}

function segment(context, points, color = ink, width = 2, dash = []) {
  context.beginPath();
  context.strokeStyle = color;
  context.lineWidth = width;
  context.setLineDash(dash);
  points.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
  context.stroke();
  context.setLineDash([]);
}

function text(context, value, x, y, { color = ink, align = "left", size = 17 } = {}) {
  context.font = `650 ${size}px Arial, Helvetica, sans-serif`;
  context.fillStyle = color;
  context.textAlign = align;
  context.fillText(value, x, y);
}

function dot(context, x, y, color, radius = 7) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function format(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

// Supplemental charts read the same values as the main plot. CSS supplies both palettes.
function supportChart(notes, description, height = 190) {
  return svgElement(notes, "svg", {
    class: "support-chart", viewBox: `0 0 360 ${height}`, role: "img", "aria-label": description,
  });
}

function comparisonBars(notes, title, rows) {
  const chart = supportChart(notes, title + ". " + rows.map(([label, value]) => label + " " + format(value)).join(", "));
  svgElement(chart, "text", {x: 18, y: 30, "font-weight": 700}, title);
  const max = Math.max(...rows.map(([, value]) => value));
  const left = rows.some(([label]) => label.length > 4) ? 128 : 64;
  const right = 340 - Math.max(64, format(max).length * 10 + 12);
  rows.forEach(([label, value, colorIndex], i) => {
    const y = 42 + (i + .5) * 136 / rows.length;
    svgElement(chart, "text", {x: 18, y: y + 6}, label);
    svgElement(chart, "rect", {x: left, y: y - 10, width: (right - left) * value / max, height: 20,
      rx: 3, fill: `var(${series[colorIndex ?? i]})`});
    svgElement(chart, "text", {x: 340, y: y + 6, "text-anchor": "end", "font-weight": 700}, format(value));
  });
  return chart;
}

const waterFeatures = [
  "Nitrate (mg/L)", "Chloride (mg/L)", "Sulfate (mg/L)", "Phosphate (mg/L)",
  "Conductivity (µS/cm)", "pH", "Turbidity (NTU)",
];

function teachingTable(caption, headers) {
  const table = node("table", undefined, "matrix teaching-table");
  const head = table.createTHead().insertRow();
  table.createCaption().textContent = caption;
  for (const header of headers) {
    const cell = node("th", header);
    cell.scope = "col";
    head.append(cell);
  }
  table.createTBody();
  return table;
}

function sampleTableFigure(container, view, secondStage) {
  const showAll = secondStage;
  const caption = view !== "seven-features" ? "Illustrative water samples"
    : showAll ? "2/2   Seven variables per sample" : "1/2   Nitrate only";
  const table = teachingTable(caption, ["Sample", ...(showAll ? waterFeatures : waterFeatures.slice(0, 1))]);
  const body = table.tBodies[0];
  for (const {label, values} of lecture.water) {
    const row = body.insertRow();
    const name = node("th", label);
    name.scope = "row";
    row.append(name);
    (showAll ? values : values.slice(0, 1)).forEach(value => { row.insertCell().textContent = value; });
  }
  const viewport = node("div", undefined, "water-table-wrap");
  if (view === "seven-features") viewport.classList.add("staged-table");
  viewport.append(table);
  container.append(viewport);
}

function nitrateAnovaFigure(container) {
  const table = teachingTable("One-way ANOVA for nitrate", ["Source", "DF", "SS", "MS", "F", "p"]);
  const groups = Object.entries(Object.groupBy(lecture.water, sample => sample.site));
  const mean = values => values.reduce((total, value) => total + value, 0) / values.length;
  const nitrate = lecture.water.map(sample => sample.values[0]);
  const grand = mean(nitrate);
  const estimates = groups.map(([site, samples]) => {
    const values = samples.map(sample => sample.values[0]);
    return {site, samples, values, mean: mean(values)};
  });
  const between = estimates.reduce((total, group) => total + group.values.length * (group.mean - grand) ** 2, 0);
  const within = estimates.reduce((total, group) => total + group.values.reduce((ss, value) => ss + (value - group.mean) ** 2, 0), 0);
  const dfBetween = groups.length - 1;
  const dfWithin = nitrate.length - groups.length;
  const msBetween = between / dfBetween;
  const msWithin = within / dfWithin;
  const rows = [
    ["Sampling site", dfBetween, format(between), format(msBetween), format(msBetween / msWithin), lecture.nitrateAnovaP.toExponential(2)],
    ["Residual", dfWithin, format(within), format(msWithin), "—", "—"],
    ["Total", nitrate.length - 1, format(between + within), "—", "—", "—"],
  ];
  rows.forEach(([label, ...values]) => {
    const row = table.tBodies[0].insertRow();
    const name = node("th", label);
    name.scope = "row";
    row.append(name);
    values.forEach(value => { row.insertCell().textContent = value; });
  });
  const sites = node("div", undefined, "site-summary");
  estimates.forEach(group => {
    const card = node("div", undefined, "figure");
    card.append(node("strong", group.site), node("span", `Samples ${group.samples.map(sample => sample.label).join(", ")}`),
      node("span", `Mean ${format(group.mean)} mg/L`));
    sites.append(card);
  });
  container.append(sites, table);
}

function nitrateTukeyFigure(container, notes) {
  const figure = node("div", undefined, "figure");
  container.append(figure, node("p", "Points show differences in site means. Bars show simultaneous 95% confidence intervals.", "announce"));
  const sites = Object.entries(Object.groupBy(lecture.water, sample => sample.site));
  comparisonBars(notes, "Mean nitrate (mg/L)", sites.map(([site, rows]) =>
    [site, rows.reduce((sum, row) => sum + row.values[0], 0) / rows.length]));
  const comparisons = lecture.nitrateTukey;
  const description = comparisons.map(({label, estimate, lower, upper}) =>
    `${label}: difference ${format(estimate)}, interval ${format(lower)} to ${format(upper)} mg/L.`).join(" ");
  const plot = columnPlot(figure, `Tukey–Kramer simultaneous 95% confidence intervals. ${description}`, 680, 400);
  const {context: c, width: w} = plot;
  const x = value => 200 + (value + 1) * (w - 240) / 24;
  function update() {
    const h = plot.height;
    c.clearRect(0, 0, w, h);
    for (const tick of [0, 5, 10, 15, 20]) {
      segment(c, [[x(tick), 18], [x(tick), h - 64]], tick === 0 ? muted : grid, tick === 0 ? 2 : 1, tick === 0 ? [4, 4] : []);
      text(c, tick, x(tick), h - 43, {align: "center", size: 15});
    }
    for (const [index, {label, estimate, lower, upper}] of comparisons.entries()) {
      const y = 12 + (index + .5) * (h - 82) / comparisons.length;
      text(c, label, 10, y + 5, {size: 16});
      segment(c, [[x(lower), y], [x(upper), y]], colors[0], 3);
      for (const bound of [lower, upper]) segment(c, [[x(bound), y - 6], [x(bound), y + 6]], colors[0], 2);
      dot(c, x(estimate), y, colors[0], 6);
      text(c, `[${format(lower)}, ${format(upper)}]`, x(estimate), y + 22, {align: "center", size: 13});
    }
    text(c, "Difference in mean nitrate (mg/L)", 420, h - 13, {align: "center", size: 16});
  }
  update();
  return update;
}

function waterDistanceMatrixFigure(container) {
  const samples = comparisonSamples;
  const labels = samples.map(sample => sample.label);
  const table = teachingTable("Euclidean distances from nitrate and chloride (mg/L)", ["Sample", ...labels]);
  const controls = node("div", undefined, "controls");
  const status = node("p", undefined, "announce");
  status.setAttribute("aria-live", "polite");
  const pairs = samples.flatMap((left, index) => samples.slice(index + 1).map(right => left.label + right.label));
  choice(controls, "Find pair", pairs.map(pair => [pair, [...pair].join("–")]), "BD", update);
  const cells = samples.map(left => {
    const row = table.tBodies[0].insertRow();
    const label = node("th", left.label);
    label.scope = "row";
    row.append(label);
    return samples.map(right => {
      const distance = euclidean(left.values, right.values);
      const cell = row.insertCell();
      cell.textContent = format(distance);
      return { cell, distance, key: left.label + right.label };
    });
  }).flat();
  container.append(controls, table, status);
  function update(pair) {
    const [left, right] = pair;
    const distance = cells.find(value => value.key === pair).distance;
    cells.forEach(({cell,key}) => {
      cell.classList.toggle("minimum", key === pair || key === right + left);
    });
    status.textContent = `${left}–${right} and ${right}–${left} both give ${format(distance)} mg/L.`;
  }
  update("BD");
}

const cutVisuals = new Set(["cut8", "cut12", "rotation"]);
const metricVisuals = new Set(["metrics", "manhattan", "euclidean", "minkowski", "preprocessing",
  "profiles", "distance-comparison"]);

function addNotation(slide, footer, entry) {
  const dialog = node("dialog", undefined, "walk-notation");
  const heading = node("h2", "Symbols and conventions");
  heading.id = "notation-title-" + entry.route;
  dialog.setAttribute("aria-labelledby", heading.id);
  const close = node("button", "Close");
  close.addEventListener("click", () => dialog.close());
  dialog.append(heading, appendMathText(node("p"), entry.notation), close);
  const open = node("button", "Symbols ▸", "notation-button");
  open.setAttribute("aria-haspopup", "dialog");
  open.addEventListener("click", () => {
    stopWalk();
    footer.querySelector(".walk-control:last-child").textContent = "Play";
    dialog.showModal();
  });
  footer.prepend(open);
  slide.append(dialog);
}

function renderSlide(index, step, container) {
  const slideData = lecture.slides[index];
  const stepCount = lastStep(index) + 1;
  const entry = {...slideData, ...slideData.steps?.[step - 1], step, stepCount};
  const slide = node("article", undefined, `slide ${entry.visual}`);
  const title = node("h1", entry.title);
  title.tabIndex = -1;
  slide.append(title);
  slide.append(createTeachingCategory(document, entry.category, entry.categoryLabel));

  if (entry.visual !== "walkthrough") stopWalk();
  if (entry.visual === "walkthrough") {
    const footer = node("div", undefined, "scene-references");
    const previousKey = container.querySelector(".walk-host")?.dataset.step;
    stagedScene(slide, footer, entry, slideData.stepKey, previousKey, (host, animate) => {
      if (printing) animate = false;
      if (entry.route === "hca") drawWalk(host, entry, comparisonSamples, animate);
      else if (entry.route.startsWith("kmeans-")) {
        host.classList.add("analysis", "analysis-" + entry.route);
        const draw = entry.route === "kmeans-table" ? drawTable :
          entry.route === "kmeans-scatter" ? drawScatter : drawValidation;
        draw(host, entry, animate && !matchMedia("(prefers-reduced-motion: reduce)").matches);
      } else drawAnalysis(host, entry, animate);
    });
    addNotation(slide, footer, entry);
    slide.append(footer);
  } else if (entry.visual === "chapter") {
    slide.insertBefore(node("p", entry.section, "chapter-section"), title);
    slide.append(node("p", entry.body, "chapter-question"));
  } else if (entry.visual === "hca-summary") {
    const table = teachingTable(entry.section, ["Choice", "Strength", "Limitation", "What to check"]);
    for (const [label, ...cells] of entry.comparison) {
      const row = table.tBodies[0].insertRow();
      const heading = node("th", label);
      heading.scope = "row";
      row.append(heading);
      cells.forEach(value => { row.insertCell().textContent = value; });
    }
    const wrap = node("div", undefined, "summary-table");
    wrap.append(table);
    slide.append(wrap, node("p", entry.body, "announce"));
  } else if (entry.visual !== "cover") {
    const content = node("div", undefined, cutVisuals.has(entry.visual) ? "content hca" : "content");
    const prose = node("div", undefined, "lead prose");
    const points = node("ul", undefined, "teaching-points");
    for (const line of entry.body.split("\n")) {
      const item = node("li");
      const marker = node("span", undefined, "teaching-point-marker");
      marker.setAttribute("aria-hidden", "true");
      item.append(marker);
      appendMathText(item, line);
      points.append(item);
    }
    if (entry.formula) {
      const formula = node("div", undefined, "math-display");
      katex.render(entry.formula, formula, { displayMode: true });
      prose.append(formula);
    }
    prose.append(points);
    if (entry.legend) {
      const legend = node("details");
      legend.append(node("summary", "Symbols and conventions"), appendMathText(node("p"), entry.legend));
      prose.append(legend);
    }
    const notes = node("div", undefined, "illustrated-notes");
    notes.append(prose);
    const visual = node("section", undefined, "visual");
    const type = entry.visual;
    visual.setAttribute("aria-label", entry.title);
    if (entry.illustration) {
      const illustration = node("img", undefined, "slide-illustration");
      illustration.src = "./illustrations/" + entry.illustration.file;
      illustration.alt = entry.illustration.alt;
      notes.append(illustration);
    }
    if (type.endsWith("-rule") || metricVisuals.has(type)) {
      slide.classList.add("distance-lesson");
      distanceFigure(entry, visual, notes, lecture, teachingTable, appendMathText);
    }
    else if (["nitrate", "seven-features"].includes(type)) sampleTableFigure(visual, type, step === 1);
    else if (type === "anova") nitrateAnovaFigure(visual);
    else if (type === "tukey") {
      plotObserver?.disconnect();
      redraw = nitrateTukeyFigure(visual, notes);
    }
    else if (type === "distance-matrix") waterDistanceMatrixFigure(visual);
    else if (cutVisuals.has(type)) cutFigure(visual, type, comparisonSamples);

    if (visual.classList.contains("worked-panel")) {
      content.dataset.compositionProfile = "worked-tables";
    } else if (visual.querySelector(":scope > .figure:not(.number-line) > :is(canvas, img, .distance-graphic)")) {
      content.dataset.compositionProfile = "info-visual";
    } else if (notes.childElementCount > 1) {
      content.dataset.compositionProfile = "illustrated-table";
    }
    content.append(notes.childElementCount > 1 ? notes : prose, visual);
    slide.append(content);
  }
  if (entry.source) {
    const path = new URL(entry.source).pathname;
    const label = /\/(handbook|pmc)\//.test(path) ? "NIST/SEMATECH Handbook" :
      path.includes("publication/") ? "NIST publication" :
      path.endsWith("NIST.IR.8415.pdf") ? "NIST IR 8415" :
      path.endsWith(".pdf") ? "König & Degen · NIST workshop" : "NIST Dataplot";
    const source = node("a", label + " ↗", "reference-link");
    source.href = entry.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    const references = slide.querySelector(".scene-references") || node("div", undefined, "scene-references");
    references.prepend(source);
    slide.append(references);
  }
  container.replaceChildren(slide);
  container.dataset.step = step;
}

function render(index, step, fromScroll = false) {
  const slot = pages[index] ?? deck;
  const slideData = lecture.slides[index];
  const stepCount = lastStep(index) + 1;
  if (!scrolling || Number(slot.dataset.step) !== step || !fromScroll) renderSlide(index, step, slot);
  pages.forEach(page => { page.inert = page !== slot; });
  const reader = new URL("./script.html", location.href);
  reader.search = location.search;
  reader.searchParams.set("slide", slideData.route + (step ? "/" + (step + 1) : ""));
  if (index) reader.hash = "slide-" + slideData.route;
  document.querySelector("#reader").href = reader;
  previous.disabled = index === 0 && step === 0;
  next.disabled = index === lecture.slides.length - 1 && step === lastStep(index);
  const stageLabel = stepCount > 1 ? `, step ${step + 1} of ${stepCount}` : "";
  counter.textContent = `Slide ${index + 1} of ${lecture.slides.length}${stageLabel}`;
  progress.style.setProperty("--progress", `${100 * (index + (step + 1) / stepCount) / lecture.slides.length}%`);
  if (!fromScroll) slot.scrollIntoView({block:"start", behavior:"instant"});
}

let current = 0;
let currentStep = 0;
const lastStep = index => lecture.slides[index].steps?.length ?? 0;
function readHash() {
  // Bookmarks to the ten-sample exercise now open its replacement.
  if (location.hash === "#17") history.replaceState(null, "", "#noise");
  const [route, rawStep] = location.hash.slice(1).split("/");
  // Old bookmarks for the retired direction comparison lead to the profile lesson.
  const key = route === "cosine" || route === "cosine-example" ? "pearson" : route;
  current = Math.max(0, lecture.slides.findIndex(slide => slide.route === key));
  const step = Number(rawStep) - 1;
  currentStep = Number.isInteger(step) && step > 0 && step <= lastStep(current) ? step : 0;
  render(current, currentStep);
}

function selectPage(index) {
  stopWalk();
  current = index;
  currentStep = Number(pages[index].dataset.step);
  history.replaceState(null, "", "#" + lecture.slides[index].route + (currentStep ? "/" + (currentStep + 1) : ""));
  render(current, currentStep, true);
}
function go(index) {
  stopWalk();
  const back = index < current;
  const candidate = currentStep + (back ? -1 : 1);
  const within = candidate >= 0 && candidate <= lastStep(current);
  const target = within ? current : index;
  if (!lecture.slides[target]) return;
  const step = within ? candidate : back ? lastStep(target) : 0;
  location.hash = lecture.slides[target].route + (step ? "/" + (step + 1) : "");
}
previous.addEventListener("click", () => go(current - 1));
next.addEventListener("click", () => go(current + 1));
window.addEventListener("hashchange", readHash);
matchMedia("(max-width: 700px)").addEventListener("change", () => {
  if (printing) return;
  if (scrolling) {
    pages.forEach((page, index) => {
      if (page.querySelector(".analysis")) renderSlide(index, Number(page.dataset.step), page);
    });
    pages[current].scrollIntoView();
  } else if (deck.querySelector(".analysis")) render(current, currentStep);
});
document.addEventListener("keydown", event => {
  if (printing || document.querySelector("dialog[open]")) return;
  if (event.altKey && event.code === "KeyT") { event.preventDefault(); themeButton.click(); return; }
  if (event.altKey && event.code === "KeyB") {
    event.preventDefault();
    const body = document.body;
    body.dataset.background = body.dataset.background === "off" ? "on" : "off";
    return;
  }
  if (event.ctrlKey || event.altKey || event.metaKey || event.target.closest("input, select, button:not(#back, #forward, .distance-switches button, .walk-control), summary, a")) return;
  if (event.key === " " && event.target.closest("button")) return;
  if (["ArrowRight", "PageDown", " "].includes(event.key)) { event.preventDefault(); go(current + 1); }
  if (["ArrowLeft", "PageUp"].includes(event.key)) { event.preventDefault(); go(current - 1); }
});
const full = document.querySelector("#fullscreen");
full.hidden = !document.fullscreenEnabled;
full.addEventListener("click", async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
});
document.addEventListener("fullscreenchange", () => {
  full.title = document.fullscreenElement ? "Exit full screen" : "Full screen";
  full.setAttribute("aria-label", full.title);
});
if (scrolling || printing) {
  for (const [index, entry] of lecture.slides.entries()) {
    const page = node("div", undefined, "slide-page");
    page.dataset.route = entry.route;
    pages.push(page);
    renderSlide(index, printing ? lastStep(index) : 0, page);
  }
  deck.replaceChildren(...pages);
  if (printing) mountPrint(pages);
  else mountScroll(pages, () => current, direction => go(current + direction), selectPage);
}
if (!printing) readHash();
