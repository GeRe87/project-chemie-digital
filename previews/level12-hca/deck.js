import katex from "./katex/katex.mjs";
import lecture from "./lecture.js";
import { createTeachingCategory } from "./teaching-category.mjs";
import { euclidean, hierarchy, standardise } from "./hca.js";
import { stagedScene, drawWalk, cutFigure, stopWalk } from "./hca-walkthrough.js";
import { drawAnalysis } from "./hca-analysis.js";
import { distanceFigure, svgElement } from "./distance-figures.js";

const deck = document.querySelector("#deck");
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
  themeButton.title = dark ? "Light mode" : "Dark mode";
  themeButton.setAttribute("aria-label", themeButton.title);
  themeButton.firstElementChild.textContent = dark ? "☾" : "☼";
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
setTheme(new URLSearchParams(location.search).get("theme") === "light" ? "light" : "dark");
const water = lecture.water.map(sample => ({ ...sample, values: sample.values.slice(0, 2) }));
const waterZ = standardise(water);
const comparisonSamples = water.slice(0, 4);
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

function button(text, handler) {
  const element = node("button", text);
  element.type = "button";
  element.addEventListener("click", handler);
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

// Only the primary plot adapts to its column. The composite HCA views use
// coordinated drawing sizes for the tree, matrix and number line.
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

function scatter(plot, points, options) {
  const {context: c, width: w, height: h} = plot;
  const margin = 52;
  const x = value => margin + (value - options.x[0]) * (w - margin - 24) / (options.x[1] - options.x[0]);
  const y = value => h - margin - (value - options.y[0]) * (h - margin - 25) / (options.y[1] - options.y[0]);
  c.clearRect(0, 0, w, h);
  const ticks = ([a, b]) => Array.from({length: 5}, (_, i) => a + (b - a) * i / 4);
  for (const xv of options.xTicks ?? ticks(options.x)) {
    segment(c, [[x(xv), 25], [x(xv), h - margin]], grid, 1);
    text(c, format(xv), x(xv), h - margin + 18, {align: "center", size: 12, color: muted});
  }
  for (const yv of options.yTicks ?? ticks(options.y)) {
    segment(c, [[margin, y(yv)], [w - 24, y(yv)]], grid, 1);
    text(c, format(yv), margin - 6, y(yv) + 4, {align: "right", size: 12, color: muted});
  }
  segment(c, [[margin, 25], [margin, h - margin], [w - 24, h - margin]], muted, 1.5);
  text(c, options.xLabel, (w + margin) / 2, h - 9, {align: "center", size: 14});
  text(c, options.yLabel, margin, 17, {size: 14});
  for (const sample of points) {
    const [a, b] = sample.values;
    const color = options.groupColors?.get(sample.label) ?? colors[0];
    const selected = sample === options.focus;
    const [dx, dy] = options.offsets?.[sample.label] ?? [10, -8];
    dot(c, x(a), y(b), color, selected ? 9 : 5);
    text(c, sample.label, x(a) + dx, y(b) + dy, {color, align: dx < 0 ? "right" : "left"});
  }
}

function waterOptions(mode) {
  if (mode === "standard") {
    return { x: [-2, 2], y: [-2, 2], xLabel: "Nitrate (z-score)", yLabel: "Chloride (z-score)" };
  }
  const factor = mode === "micro" ? 1000 : 1;
  return { x: [0, 30 * factor], xTicks: [0, 5, 10, 15, 20, 25, 30].map(x => x * factor), y: [0, 80],
    xLabel: mode === "micro" ? "Nitrate (µg/L)" : "Nitrate (mg/L)", yLabel: "Chloride (mg/L)" };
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

function palette(groups) {
  const result = new Map();
  groups.forEach((group, i) => group.members.forEach(sample => result.set(sample.label, colors[i % colors.length])));
  return result;
}

function matrixTable(target, stage) {
  const table = node("table", undefined, "matrix");
  const size = stage.groups.length;
  table.append(node("caption", `${size} × ${size} distance matrix`));
  const header = node("tr");
  header.append(node("th", ""));
  stage.groups.forEach(group => {
    const cell = node("th", group.label);
    cell.scope = "col";
    header.append(cell);
  });
  const head = node("thead");
  head.append(header);
  table.append(head);
  const body = node("tbody");
  stage.matrix.forEach((values, i) => {
    const row = node("tr");
    const label = node("th", stage.groups[i].label);
    label.scope = "row";
    row.append(label);
    values.forEach((value, j) => {
      const minimum = stage.next && ((i === stage.next.i && j === stage.next.j) || (j === stage.next.i && i === stage.next.j));
      const updated = stage.created && i !== j && [stage.groups[i], stage.groups[j]].includes(stage.created);
      const displayed = value === null ? "0" : format(value);
      const cell = node("td", displayed, minimum ? "minimum" : updated ? "updated" : "");
      if (minimum) cell.setAttribute("aria-label", `Smallest active distance: ${format(value)}`);
      row.append(cell);
    });
    body.append(row);
  });
  table.append(body);
  target.replaceChildren(table);
}

function tree(plot, stage, root, limit) {
  const {context: c, width: w, height: h} = plot;
  const left = 43;
  const base = h - 40;
  const max = Math.max(root.height, 1);
  const y = height => base - height / max * (base - 20);
  const slots = new Map();
  const leaves = [];
  function visit(branch) {
    if (!branch.left) leaves.push(branch.label);
    else {
      visit(branch.left);
      visit(branch.right);
    }
  }
  visit(root);
  leaves.forEach((label, index) => slots.set(label, left + 24 + index * (w - left - 49) / Math.max(1, leaves.length - 1)));
  c.clearRect(0, 0, w, h);
  segment(c, [[left, 15], [left, base], [w - 10, base]], muted, 1.5);
  for (const value of [...new Set([0, ...limit])].sort((a, b) => a - b)) {
    if (value > max) continue;
    segment(c, [[left - 4, y(value)], [w - 10, y(value)]], grid, 1);
    text(c, format(value), left - 7, y(value) + 4, {align: "right", size: 12});
  }
  const map = palette(stage.groups);
  function branch(node) {
    if (!node.left) return slots.get(node.label);
    const a = branch(node.left);
    const b = branch(node.right);
    segment(c, [[a, y(node.left.height)], [a, y(node.height)], [b, y(node.height)], [b, y(node.right.height)]], ink, 2.4);
    return (a + b) / 2;
  }
  stage.groups.forEach(branch);
  for (const label of leaves) {
    text(c, label, slots.get(label), base + 23, {align: "center", color: map.get(label), size: 14});
  }
  plot.drawing.setAttribute("aria-label", `Dendrogram at ${stage.groups.length} active clusters`);
}

function transferFigure(container) {
  let step = 0;
  let transformed = false;
  const controls = node("div", undefined, "controls");
  const status = node("p", undefined, "announce");
  status.setAttribute("aria-live", "polite");
  const gridBox = node("div", undefined, "diagram-grid transfer-grid");
  const pointsFrame = node("div", undefined, "figure");
  const overview = canvas(pointsFrame, "Water samples in two dimensions", 440, 285);
  const treeFrame = node("div", undefined, "figure");
  const dendrogram = canvas(treeFrame, "Dendrogram", 390, 285);
  const table = node("div", undefined, "table-wrap");
  const matrixDetails = node("details");
  matrixDetails.append(node("summary", "Show distance matrix"), table);
  gridBox.append(pointsFrame, treeFrame);
  container.append(controls, gridBox, status, matrixDetails);
  choice(controls, "Features", [["raw", "Raw concentrations"], ["standard", "Standardised"]], "raw", value => {
    transformed = value === "standard";
    step = 0;
    update();
  });
  const back = button("Previous merge", () => { step--; update(); });
  const forward = button("Next merge", () => { step++; update(); });
  controls.append(back, forward, button("Show two groups", () => { step = water.length - 2; update(); }));
  function update() {
    const points = transformed ? waterZ : water;
    const stages = hierarchy(points, "average");
    const stage = stages[step];
    const root = stages.at(-1).created;
    scatter(overview, points, { ...waterOptions(transformed ? "standard" : "raw"), groupColors: palette(stage.groups) });
    matrixTable(table, stage);
    tree(dendrogram, stage, root, [root.height / 2, root.height]);
    back.disabled = step === 0;
    forward.disabled = step === stages.length - 1;
    status.textContent = stage.created
      ? `Average linkage joined ${stage.created.left.label} and ${stage.created.right.label} at ${format(stage.created.height)}. Active groups: ${stage.groups.length}.`
      : "Ten samples start as ten separate clusters. Find the smallest off-diagonal distance.";
  }
  update();
  return update;
}

const cutVisuals = new Set(["cut8", "cut12", "rotation"]);
const metricVisuals = new Set(["metrics", "manhattan", "euclidean", "minkowski", "preprocessing",
  "profiles", "distance-comparison"]);

function render(index, step) {
  plotObserver?.disconnect();
  plotObserver = undefined;
  const slideData = lecture.slides[index];
  const stepCount = lastStep(index) + 1;
  const entry = {...slideData, ...slideData.steps?.[step - 1], step, stepCount};
  const slide = node("article", undefined, `slide ${entry.visual}`);
  const title = node("h1", entry.title);
  title.tabIndex = -1;
  slide.append(title);
  slide.append(createTeachingCategory(document, entry.category, entry.categoryLabel));

  redraw = undefined;
  if (entry.visual !== "walkthrough") stopWalk();
  if (entry.visual === "walkthrough") {
    const footer = node("div", undefined, "scene-references");
    const previousKey = deck.querySelector(".walk-host")?.dataset.step;
    stagedScene(slide, footer, entry, slideData.stepKey, previousKey, (host, animate) => {
      if (entry.route === "hca") drawWalk(host, entry, comparisonSamples, animate);
      else drawAnalysis(host, entry, animate);
    });
    slide.append(footer);
  } else if (entry.visual !== "cover") {
    const content = node("div", undefined, (cutVisuals.has(entry.visual) || entry.visual === "transfer") ? "content hca" : "content");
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
      if (type === "recap") {
        const figure = node("figure", undefined, "figure");
        figure.append(illustration);
        visual.append(figure);
      } else {
        notes.append(illustration);
      }
    }
    if (type.endsWith("-rule") || metricVisuals.has(type)) {
      slide.classList.add("distance-lesson");
      distanceFigure(entry, visual, notes, lecture, teachingTable, appendMathText);
    }
    else if (["nitrate", "seven-features"].includes(type)) sampleTableFigure(visual, type, step === 1);
    else if (type === "anova") nitrateAnovaFigure(visual);
    else if (type === "tukey") redraw = nitrateTukeyFigure(visual, notes);
    else if (type === "distance-matrix") waterDistanceMatrixFigure(visual);
    else if (cutVisuals.has(type)) cutFigure(visual, type, comparisonSamples);
    else if (type === "transfer") redraw = transferFigure(visual);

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
      path.endsWith(".pdf") ? "T. Degen · NIST workshop" : "NIST Dataplot";
    const source = node("a", label + " ↗", "reference-link");
    source.href = entry.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    const references = slide.querySelector(".scene-references") || node("div", undefined, "scene-references");
    references.prepend(source);
    slide.append(references);
  }
  deck.replaceChildren(slide);
  previous.disabled = index === 0 && step === 0;
  next.disabled = index === lecture.slides.length - 1 && step === lastStep(index);
  const stageLabel = stepCount > 1 ? `, step ${step + 1} of ${stepCount}` : "";
  counter.textContent = `Slide ${index + 1} of ${lecture.slides.length}${stageLabel}`;
  progress.style.setProperty("--progress", `${100 * (index + (step + 1) / stepCount) / lecture.slides.length}%`);
  window.scrollTo(0, 0);
}

let current = 0;
let currentStep = 0;
const lastStep = index => lecture.slides[index].steps?.length ?? 0;
function readHash() {
  const [route, rawStep] = location.hash.slice(1).split("/");
  // Old bookmarks for the retired direction comparison lead to the profile lesson.
  const key = route === "cosine" || route === "cosine-example" ? "pearson" : route;
  current = Math.max(0, lecture.slides.findIndex(slide => slide.route === key));
  const step = Number(rawStep) - 1;
  currentStep = Number.isInteger(step) && step > 0 && step <= lastStep(current) ? step : 0;
  render(current, currentStep);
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
  if (deck.querySelector(".analysis")) render(current, currentStep);
});
document.addEventListener("keydown", event => {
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
readHash();
