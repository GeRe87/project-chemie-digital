import katex from "./katex/katex.mjs";
import lecture from "./lecture.js";
import { createTeachingCategory } from "./teaching-category.mjs";
import { closestPair, cutTree, euclidean, hierarchy, minkowski, standardise } from "./hca.js";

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
const reference = comparisonSamples.find(sample => sample.label === "B");
const gapsFromB = sample => sample.values.map((value, i) => Math.abs(value - reference.values[i]));
const pairSamples = [
  {label: "A", values: [0, 0]}, {label: "B", values: [4, 4]}, {label: "C", values: [6, 0]},
];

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
  if (options.route) {
    const { end, metric } = options.route;
    const points = metric === "manhattan" ? [[0, 0], [end[0], 0], end] : [[0, 0], end];
    segment(c, points.map(([a, b]) => [x(a), y(b)]), colors[1], 3, metric === "minkowski" ? [5, 5] : []);
  }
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
  return { x: [0, 30], xTicks: [0, 5, 10, 15, 20, 25, 30], y: [0, mode === "micro" ? 80000 : 80], xLabel: "Nitrate (mg/L)",
    yLabel: mode === "micro" ? "Chloride (µg/L)" : "Chloride (mg/L)" };
}

// Supplemental charts read the same values as the main plot. CSS supplies both palettes.
function svgElement(parent, tag, attributes, value) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, val] of Object.entries(attributes)) element.setAttribute(key, val);
  if (value !== undefined) element.textContent = value;
  parent.append(element);
  return element;
}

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

function distanceTriangle(notes) {
  const sample = comparisonSamples.find(row => row.label === "D");
  const [dx, dy] = gapsFromB(sample);
  const length = format(euclidean(reference.values, sample.values));
  const chart = supportChart(notes, `B to D. A nitrate gap of ${dx} and a chloride gap of ${dy} give a distance of ${length} mg/L.`);
  svgElement(chart, "text", {x: 18, y: 30, "font-weight": 700}, "Distance from B to D");
  const rise = 210 * dy / dx;
  const top = 128 - rise;
  svgElement(chart, "path", {d: `M36 128H246V${top}Z`, stroke: "var(--pcd-chart-axis)",
    fill: "var(--lecture-teal)", "fill-opacity": .13, "stroke-width": 2, "stroke-dasharray": "5 3"});
  svgElement(chart, "path", {d: "M234 128v-12h12", stroke: "var(--pcd-chart-axis)", fill: "none", "stroke-width": 2});
  svgElement(chart, "path", {d: `M36 128L246 ${top}`, stroke: "var(--lecture-teal)", "stroke-width": 4});
  for (const [x, y, label] of [[36, 128, "B"], [246, top, "D"]]) {
    svgElement(chart, "circle", {cx: x, cy: y, r: 6, fill: "var(--lecture-teal)"});
    svgElement(chart, "text", {x, y: y - 16, "text-anchor": "middle", "font-weight": 700}, label);
  }
  svgElement(chart, "text", {x: 141, y: 166, "text-anchor": "middle"}, `Nitrate  ${dx} mg/L`);
  svgElement(chart, "text", {x: 260, y: 98}, "Chloride");
  svgElement(chart, "text", {x: 260, y: 120}, `${dy} mg/L`);
  svgElement(chart, "text", {x: 141, y: 78, "text-anchor": "middle", "font-weight": 700,
    transform: `rotate(${-Math.atan2(dy, dx) * 180 / Math.PI} 141 98)`}, `${length} mg/L`);
}

function metricFigure(container, type, notes) {
  const controls = node("div", undefined, "controls");
  const figure = node("div", undefined, "figure");
  const announcement = node("p", undefined, "announce");
  announcement.setAttribute("aria-live", "polite");
  container.append(controls, figure, announcement);
  const plot = columnPlot(figure, "Coordinate plot with sample points A, B and C", 650, 410);
  let metric = ["manhattan", "euclidean", "minkowski"].includes(type) ? type : "manhattan";
  let power = type === "minkowski" ? 3 : 1;
  let end = 1;
  if (type === "metrics") {
    choice(controls, "Route", [["manhattan", "Manhattan"], ["euclidean", "Euclidean"]], metric,
      value => { metric = value; update(); });
  }
  choice(controls, "Pair", [["1", "A and B"], ["2", "A and C"]], "1",
    value => { end = Number(value); update(); });
  if (type === "minkowski") {
    choice(controls, "Exponent p", [["1", "1"], ["2", "2"], ["3", "3"], ["5", "5"]], String(power),
      value => { power = Number(value); update(); });
  }
  let bars;
  function update() {
    const p = metric === "manhattan" ? 1 : metric === "euclidean" ? 2 : power;
    // Keep unit steps equally long on both axes at every aspect ratio.
    const ratio = (plot.width - 76) / (plot.height - 77);
    const xSpan = Math.max(7, 5 * ratio);
    const ySpan = xSpan / ratio;
    scatter(plot, pairSamples, {
      x: [3 - xSpan / 2, 3 + xSpan / 2], y: [2 - ySpan / 2, 2 + ySpan / 2],
      xTicks: [0, 1, 2, 3, 4, 5, 6], yTicks: [0, 1, 2, 3, 4],
      xLabel: "Feature 1", yLabel: "Feature 2", offsets: {A: [-10, -8]},
      route: { end: pairSamples[end].values, metric: p === 1 ? "manhattan" : p === 2 ? "euclidean" : "minkowski" },
    });
    const values = pairSamples.slice(1).map(sample => minkowski(pairSamples[0].values, sample.values, p));
    bars?.remove();
    bars = comparisonBars(notes, "Distance from A", [["A–B", values[0]], ["A–C", values[1]]]);
    const difference = format(Math.abs(values[0] - values[1]));
    announcement.textContent = (values[0] === values[1] ? "B and C are equally far from A."
      : `${values[0] < values[1] ? "B" : "C"} is closer to A by ${difference} units.`)
      + (p > 2 ? " The dashed line marks the selected pair." : "");
  }
  update();
  return update;
}

function profileFigure(container, notes) {
  const figure = node("div", undefined, "figure");
  container.append(figure);
  const plot = columnPlot(figure, "Four wavelength channels showing profiles A, B and C", 650, 400);
  const profiles = [[1, 3, 2, 4], [2, 6, 4, 8], [4, 2, 3, 1]];
  comparisonBars(notes, "Signal at channel 4", profiles.map((values, i) => ["ABC"[i], values[3]]));
  function update() {
    const {context: c, width: w, height: h} = plot;
    const x = index => 62 + index * (w - 112) / 3;
    const y = value => h - 58 - value * (h - 106) / 8;
    c.clearRect(0, 0, w, h);
    for (let n = 0; n <= 8; n += 2) {
      segment(c, [[62, y(n)], [w - 26, y(n)]], grid, 1);
      text(c, n, 49, y(n) + 4, {align: "right", size: 13});
    }
    profiles.forEach((values, i) => {
      const points = values.map((value, j) => [x(j), y(value)]);
      segment(c, points, colors[i], 3, i === 2 ? [6, 4] : []);
      points.forEach(([a, b]) => dot(c, a, b, colors[i], 5));
      text(c, ["A", "B", "C"][i], points[3][0] + 14, points[3][1] + 5, {color: colors[i]});
    });
    for (let i = 0; i < 4; i += 1) text(c, i + 1, x(i), h - 38, {align: "center", size: 13});
    text(c, "Wavelength channel", w / 2, h - 11, {align: "center", size: 15});
    text(c, "Signal (arbitrary units)", 62, 24, {size: 14});
  }
  update();
  return update;
}

function waterFigure(container, scaling, notes) {
  const controls = node("div", undefined, "controls");
  const figure = node("div", undefined, "figure");
  const status = node("p", undefined, "announce");
  if (scaling) {
    choice(controls, "Distance input", [["raw", "mg/L for both"], ["micro", "Chloride in µg/L"],
      ["standard", "Both features standardised"]], "raw", update);
    container.append(controls);
  }
  container.append(figure);
  const plot = columnPlot(figure, "Nitrate and chloride concentrations in ten water samples", 650, 440);
  if (scaling) container.append(status);
  else measurementTables(notes);
  let currentMode = "raw";
  let bars;
  function update(mode = currentMode) {
    currentMode = mode;
    const points = mode === "standard" ? waterZ : mode === "micro" ? water.map(sample => ({
      ...sample, values: [sample.values[0], 1000 * sample.values[1]],
    })) : water;
    const pair = closestPair(points);
    const groupColors = scaling ? new Map([...pair.label].map(label => [label, colors[1]])) : new Map(water.map(sample => [
      sample.label, sample === reference ? colors[1] : comparisonSamples.includes(sample) ? colors[0] : muted,
    ]));
    scatter(plot, points, {...waterOptions(mode), groupColors, focus: scaling ? undefined : reference,
      offsets: {B: [-14, 6], D: [-10, 6], F: [9, 12], G: [-10, 7], H: [-8, -8], I: [9, 13], J: [9, -5]}});
    if (!scaling) return;
    bars?.remove();
    const values = new Map(points.map(sample => [sample.label, sample.values]));
    bars = comparisonBars(notes, "Distances on the current scale", ["AC", "BD", "HI"].map(([left, right]) =>
      [left + "–" + right, euclidean(values.get(left), values.get(right)), left + right === pair.label ? 1 : 0]));
    status.textContent = `Closest pair by Euclidean distance: ${pair.label} (${format(pair.distance)}).`;
  }
  update();
  return update;
}

const waterFeatures = [
  "Nitrate (mg/L)", "Chloride (mg/L)", "Sulfate (mg/L)", "Phosphate (mg/L)",
  "Conductivity (µS/cm)", "pH", "Turbidity (NTU)",
];
const examplePixels = [
  [[224, 242, 239], [90, 177, 224], [224, 242, 239], [224, 242, 239]],
  [[90, 177, 224], [40, 121, 186], [90, 177, 224], [224, 242, 239]],
  [[224, 242, 239], [36, 98, 167], [224, 242, 239], [224, 242, 239]],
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
  const controls = node("div", undefined, "controls");
  const showAll = view === "sample-table" || secondStage;
  const caption = view !== "seven-features" ? "Illustrative water samples"
    : showAll ? "2/2   Seven variables per sample" : "1/2   Nitrate only";
  const table = teachingTable(caption, ["Sample", ...(showAll ? waterFeatures : waterFeatures.slice(0, 1))]);
  const body = table.tBodies[0];
  const status = node("p", undefined, "announce");
  status.setAttribute("aria-live", "polite");
  let sample = "B";
  if (view === "sample-table") {
    choice(controls, "Read sample", lecture.water.map(row => [row.label, row.label]), sample, value => {
      sample = value;
      update();
    });
  }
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
  if (view === "sample-table") container.append(controls);
  container.append(viewport);
  if (view !== "sample-table") return;
  container.append(status);

  function update() {
    for (const [index, row] of [...body.rows].entries()) {
      row.classList.toggle("selected-sample", lecture.water[index].label === sample);
    }
    status.textContent = `Read sample ${sample} from left to right. Its feature vector has seven values. The data matrix has ten rows and seven measurement columns.`;
  }
  update();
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
  const samples = water.slice(0, 4);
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

function imageTensorFigure(container) {
  const controls = node("div", undefined, "controls");
  const figure = node("div", undefined, "figure pixel-figure");
  const pixels = node("div", undefined, "pixel-grid");
  const shape = node("p", "3 rows × 4 columns × 3 channels", "array-shape");
  const status = node("p", undefined, "announce");
  status.setAttribute("aria-live", "polite");
  const channels = ["Red", "Green", "Blue"];
  let channel = -1;
  let selected = 5;
  choice(controls, "Image view", [["-1", "RGB image"], ...channels.map((name, index) => [String(index), name + " channel"])],
    "-1", value => { channel = Number(value); update(); });
  const cells = examplePixels.flat().map((rgb, index) => {
    const row = Math.floor(index / 4) + 1;
    const column = index % 4 + 1;
    const cell = button("", () => { selected = index; update(); });
    cell.className = "pixel";
    pixels.append(cell);
    return { cell, row, column, rgb };
  });
  figure.append(pixels, shape);
  container.append(controls, figure, status);

  function update() {
    cells.forEach(({ cell, row, column, rgb }, index) => {
      const shown = channel < 0 ? rgb : rgb.map((value, i) => i === channel ? value : 0);
      cell.style.backgroundColor = `rgb(${shown.join(",")})`;
      cell.textContent = channel < 0 ? "" : rgb[channel];
      cell.setAttribute("aria-pressed", String(selected === index));
      cell.setAttribute("aria-label", `Row ${row}, column ${column}, ${channel < 0 ? "RGB " + rgb.join(", ") : channels[channel] + " " + rgb[channel]}`);
    });
    const {row, column, rgb} = cells[selected];
    const location = `Row ${row}, column ${column}`;
    status.textContent = channel < 0
      ? `${location} · Red ${rgb[0]}, green ${rgb[1]}, blue ${rgb[2]}. Each channel ranges from 0 to 255.`
      : `${location}, ${channels[channel].toLowerCase()} channel · ${rgb[channel]}.`;
  }
  update();
}

function firstMeasurementRound(notes) {
  const sample = lecture.water.find(row => row.label === reference.label);
  const value = sample.values[0] + " mg/L";
  const chart = supportChart(notes, `Round 1. Sample B, nitrate in the first column, ${value}.`, 218);
  svgElement(chart, "text", {x: 18, y: 30, "font-weight": 700}, "Round 1");
  lecture.water.forEach((row, i) => {
    const y = 44 + 16 * i;
    row.values.forEach((_, j) => {
      const selected = row === sample && j === 0;
      svgElement(chart, "rect", {x: 18 + j * 23, y, width: 21, height: 14, rx: 1,
        fill: selected ? "var(--lecture-teal)" : "var(--lecture-divider)", opacity: selected ? 1 : .45});
    });
    if (row === sample) {
      svgElement(chart, "path", {d: `M29 ${y + 7}H196`, stroke: "var(--lecture-teal)", "stroke-width": 2});
      for (const [k, label] of ["Sample B", "Nitrate", value].entries()) {
        svgElement(chart, "text", {x: 206, y: y + 13 + 26 * k, "font-weight": k === 1 ? 400 : 700}, label);
      }
    }
  });
}

function measurementTables(notes) {
  const tables = node("div", undefined, "measurement-tables");
  for (const [index, title] of waterFeatures.slice(0, 2).entries()) {
    const table = teachingTable(title, ["Sample", ...comparisonSamples.map(sample => sample.label)]);
    for (const [label, read] of [["Level", sample => sample.values[index]], ["Gap to B", sample => gapsFromB(sample)[index]]]) {
      const row = table.tBodies[0].insertRow();
      const name = node("th", label);
      name.scope = "row";
      row.append(name);
      for (const sample of comparisonSamples) {
        const cell = row.insertCell();
        cell.textContent = read(sample);
        if (sample === reference) cell.classList.add("reference-value");
      }
    }
    tables.append(table);
  }
  notes.append(tables);
}

function similarityFigure(container) {
  const stack = node("div", undefined, "distance-tables");
  const pairs = comparisonSamples.filter(sample => sample !== reference).map(sample => ({
    label: "B–" + sample.label,
    gaps: gapsFromB(sample),
    distance: euclidean(reference.values, sample.values),
  }));
  for (const both of [false, true]) {
    const caption = both ? "Nitrate and chloride (mg/L)" : "Nitrate only (mg/L)";
    const table = teachingTable(caption, ["Pair", "Nitrate gap", "Chloride gap", "Distance"]);
    const nearest = Math.min(...pairs.map(pair => both ? pair.distance : pair.gaps[0]));
    for (const {label, gaps, distance} of pairs) {
      const row = table.tBodies[0].insertRow();
      const name = node("th", label);
      name.scope = "row";
      row.append(name);
      row.insertCell().textContent = format(gaps[0]);
      const chloride = row.insertCell();
      chloride.textContent = both ? format(gaps[1]) : "—";
      if (!both) chloride.setAttribute("aria-label", "Chloride excluded");
      const value = both ? distance : gaps[0];
      const result = row.insertCell();
      result.textContent = format(value);
      if (value === nearest) {
        result.classList.add("minimum");
        result.append(node("span", " (nearest)", "sr-only"));
      }
    }
    stack.append(table);
  }
  container.append(stack);
}

function palette(groups) {
  const result = new Map();
  groups.forEach((group, i) => group.members.forEach(sample => result.set(sample.label, colors[i % colors.length])));
  return result;
}

function numberLine(plot, groups) {
  const {context: c, width: w, height: h} = plot;
  const x = value => 30 + value * (w - 60) / 10;
  const y = h / 2;
  const map = palette(groups);
  c.clearRect(0, 0, w, h);
  segment(c, [[28, y], [w - 28, y]], muted, 2);
  for (const sample of lecture.line) {
    const value = sample.values[0];
    const color = map.get(sample.label);
    dot(c, x(value), y, color);
    text(c, sample.label, x(value), y - 10, {color, align: "center", size: 14});
    text(c, value, x(value), y + 22, {color: muted, align: "center", size: 14});
  }
}

function matrixTable(target, stage, maskMinimum = false) {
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
      const displayed = value === null ? "—" : minimum && maskMinimum ? "?" : format(value);
      const cell = node("td", displayed, minimum ? "minimum" : updated ? "updated" : "");
      if (minimum && !maskMinimum) cell.setAttribute("aria-label", `Smallest active distance: ${format(value)}`);
      row.append(cell);
    });
    body.append(row);
  });
  table.append(body);
  target.replaceChildren(table);
}

function tree(plot, stage, root, limit, cut, revealed, reversed) {
  const {context: c, width: w, height: h} = plot;
  const left = 43;
  const base = h - 40;
  const max = Math.max(root.height, cut ?? 0, 1);
  const y = height => base - height / max * (base - 20);
  const slots = new Map();
  const leaves = [];
  function visit(branch) {
    if (!branch.left) leaves.push(branch.label);
    else {
      visit(reversed ? branch.right : branch.left);
      visit(reversed ? branch.left : branch.right);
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
  const groups = cut !== undefined && revealed ? cutTree(root, cut) : stage.groups;
  const map = palette(groups);
  function branch(node) {
    if (!node.left) return slots.get(node.label);
    const a = branch(node.left);
    const b = branch(node.right);
    segment(c, [[a, y(node.left.height)], [a, y(node.height)], [b, y(node.height)], [b, y(node.right.height)]], ink, 2.4);
    return (a + b) / 2;
  }
  stage.groups.forEach(branch);
  for (const label of leaves) {
    text(c, label, slots.get(label), base + 23, {align: "center", color: cut !== undefined && !revealed ? ink : map.get(label), size: 14});
  }
  if (cut !== undefined) segment(c, [[left, y(cut)], [w - 10, y(cut)]], colors[2], 2, [7, 5]);
  plot.drawing.setAttribute("aria-label", cut === undefined
    ? `Dendrogram at ${stage.groups.length} active clusters`
    : `Dendrogram with a cut at height ${format(cut)}`);
}

function hcaFigure(container, type) {
  const transfer = type === "transfer";
  const isCut = ["cut3", "cut5", "rotation"].includes(type);
  const initial = {start: 0, first: 1, linkage: 1, build: 0, last: 3};
  let step = initial[type] ?? (transfer ? 0 : 4);
  let method = "complete";
  let transformed = false;
  let revealed = false;
  let reversed = false;
  let cut = type === "cut5" ? 5 : 3;
  const controls = node("div", undefined, "controls");
  const status = node("p", undefined, "announce");
  status.setAttribute("aria-live", "polite");
  const top = node("div", undefined, "figure number-line");
  const overview = canvas(top, transfer ? "Water samples in two dimensions" : "Five samples on a number line",
    transfer ? 440 : 640, transfer ? 285 : 65);
  const gridBox = node("div", undefined, "diagram-grid");
  const table = node("div", undefined, "table-wrap");
  const treeFrame = node("div", undefined, "figure");
  const dendrogram = canvas(treeFrame, "Dendrogram", 390, 285);
  if (transfer) {
    const matrixDetails = node("details");
    matrixDetails.append(node("summary", "Show distance matrix"), table);
    gridBox.classList.add("transfer-grid");
    gridBox.append(top, treeFrame);
    container.append(controls, gridBox, status, matrixDetails);
  } else {
    gridBox.append(table, treeFrame);
    container.append(controls, top, gridBox, status);
  }
  let back;
  let forward;
  let reveal;
  if (["linkage", "build"].includes(type)) {
    choice(controls, "Linkage", [["complete", "Complete"], ["single", "Single"]], method, value => {
      method = value;
      step = initial[type];
      update();
    });
  }
  if (transfer) {
    choice(controls, "Features", [["raw", "Raw concentrations"], ["standard", "Standardised"]], "raw", value => {
      transformed = value === "standard";
      step = 0;
      update();
    });
  }
  if (["build", "last", "transfer"].includes(type)) {
    back = button("Previous merge", () => { step -= 1; update(); });
    forward = button("Next merge", () => { step += 1; update(); });
    controls.append(back, forward);
    if (transfer) controls.append(button("Show two groups", () => { step = water.length - 2; update(); }));
  }
  if (isCut) {
    const label = node("label", "Cut height ");
    const range = node("input");
    range.type = "range";
    range.min = 0;
    range.max = 10.5;
    range.step = 0.1;
    range.value = cut;
    range.addEventListener("input", () => { cut = Number(range.value); update(); });
    label.append(range);
    reveal = button("Show groups", () => { revealed = !revealed; update(); });
    controls.append(label, reveal);
    if (type === "rotation") controls.append(button("Rotate branches", () => { reversed = !reversed; update(); }));
    table.hidden = true;
    gridBox.classList.add("cut-grid");
  }
  function update() {
    const points = transfer ? (transformed ? waterZ : water) : lecture.line;
    const stages = hierarchy(points, method);
    const stage = stages[step];
    const root = stages.at(-1).created;
    const active = isCut && revealed ? cutTree(root, cut) : stage.groups;
    if (transfer) {
      scatter(overview, points, { ...waterOptions(transformed ? "standard" : "raw"), groupColors: palette(active) });
    } else {
      numberLine(overview, isCut && !revealed ? stages[0].groups : active);
    }
    if (!isCut) matrixTable(table, stage, type === "last" && step === 3);
    const heights = transfer ? [root.height / 2, root.height] : [2, 4, 6, 8, 10];
    tree(dendrogram, stage, root, heights, isCut ? cut : undefined, revealed, reversed);
    if (back) back.disabled = step === 0;
    if (forward) forward.disabled = step === stages.length - 1;
    if (reveal) reveal.textContent = revealed ? "Hide groups" : "Show groups";
    if (isCut) {
      status.textContent = `Cut at ${format(cut)}${revealed ? ` · ${active.length} groups: ${active.map(group => group.label).join(" / ")}.` : " · Trace the branches before revealing."}`;
    } else if (type === "first" || type === "linkage") {
      status.textContent = type === "first" ? "A–C = 4 and B–C = 3. Which value should go into the new matrix?"
        : `AB–C = ${method === "complete" ? 4 : 3} under ${method} linkage. Updated distances have a violet background.`;
    } else if (type === "last" && step === 3) {
      status.textContent = "Two groups remain. Use the farthest cross-cluster pair to verify the matrix entry.";
    } else {
      status.textContent = stage.created
        ? `Merged ${stage.created.left.label} and ${stage.created.right.label} at height ${format(stage.created.height)}. ${stage.groups.length} active groups.`
        : `${stage.groups.length} active groups. The highlighted entries mark the next pair.`;
    }
  }
  update();
  return update;
}

const hcaVisuals = new Set(["start", "first", "linkage", "build", "last", "cut3", "cut5", "rotation", "transfer"]);
const metricVisuals = new Set(["metrics", "manhattan", "euclidean", "minkowski"]);

function render(index, secondStage) {
  plotObserver?.disconnect();
  plotObserver = undefined;
  const entry = lecture.slides[index];
  const slide = node("article", undefined, `slide ${entry.visual}`);
  const title = node("h1", entry.title);
  title.tabIndex = -1;
  slide.append(title);
  slide.append(createTeachingCategory(document, entry.category, entry.categoryLabel));

  redraw = undefined;
  if (entry.visual !== "cover") {
    const content = node("div", undefined, hcaVisuals.has(entry.visual) ? "content hca" : "content");
    const prose = node("div", undefined, "lead prose");
    const points = node("ul", undefined, "teaching-points");
    for (const line of (secondStage ? entry.nextBody : entry.body).split("\n")) {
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
      if (type === "recap" || type === "data-cube") {
        const figure = node("figure", undefined, "figure");
        figure.append(illustration);
        visual.append(figure);
      } else {
        notes.append(illustration);
      }
    }
    if (metricVisuals.has(type)) redraw = metricFigure(visual, type, notes);
    else if (["nitrate", "seven-features", "sample-table"].includes(type)) sampleTableFigure(visual, type, secondStage);
    else if (type === "anova") nitrateAnovaFigure(visual);
    else if (type === "tukey") redraw = nitrateTukeyFigure(visual, notes);
    else if (type === "distance-matrix") waterDistanceMatrixFigure(visual);
    else if (type === "data-cube") firstMeasurementRound(notes);
    else if (type === "image-tensor") imageTensorFigure(visual);
    else if (type === "similarity") {
      distanceTriangle(notes);
      similarityFigure(visual);
    }
    else if (type === "profiles") redraw = profileFigure(visual, notes);
    else if (type === "water" || type === "scaling") redraw = waterFigure(visual, type === "scaling", notes);
    else if (hcaVisuals.has(type)) redraw = hcaFigure(visual, type);

    if (visual.querySelector(":scope > .figure:not(.number-line) > :is(canvas, img)")) {
      content.dataset.compositionProfile = "info-visual";
    } else if (notes.childElementCount > 1) {
      content.dataset.compositionProfile = "illustrated-table";
    }
    content.append(notes.childElementCount > 1 ? notes : prose, visual);
    slide.append(content);
    if (entry.source) {
      const label = new URL(entry.source).pathname.includes("/handbook/") ? "NIST/SEMATECH Handbook" : "NIST Dataplot";
      const source = node("a", label + " ↗", "reference-link");
      source.href = entry.source;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      const references = node("div", undefined, "scene-references");
      references.append(source);
      slide.append(references);
    }
  }
  deck.replaceChildren(slide);
  previous.disabled = index === 0 && !secondStage;
  next.disabled = index === lecture.slides.length - 1 && (!entry.nextBody || secondStage);
  const stageLabel = entry.nextBody ? `, step ${secondStage ? 2 : 1} of 2` : "";
  counter.textContent = `Slide ${index + 1} of ${lecture.slides.length}${stageLabel}`;
  progress.style.setProperty("--progress", `${100 * (index + 1) / lecture.slides.length}%`);
  window.scrollTo(0, 0);
}

let current = 0;
let secondStage = false;
function readHash() {
  const [route, step] = location.hash.slice(1).split("/");
  current = Math.max(0, lecture.slides.findIndex(slide => slide.route === route));
  secondStage = Boolean(lecture.slides[current].nextBody && step === "2");
  render(current, secondStage);
}
function go(index) {
  const back = index < current;
  const entry = lecture.slides[current];
  if (entry.nextBody && (back ? secondStage : !secondStage)) {
    location.hash = entry.route + (back ? "" : "/2");
  } else if (lecture.slides[index]) {
    const target = lecture.slides[index];
    location.hash = target.route + (back && target.nextBody ? "/2" : "");
  }
}
previous.addEventListener("click", () => go(current - 1));
next.addEventListener("click", () => go(current + 1));
window.addEventListener("hashchange", readHash);
document.addEventListener("keydown", event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.target.closest("input, select, button:not(#back, #forward), summary, a")) return;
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
