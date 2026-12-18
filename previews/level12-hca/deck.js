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
  "--pcd-chart-series-3", "--pcd-marker-statement", "--pcd-marker-neutral"];
let colors, ink, muted, grid;
let redraw;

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
  for (let i = 0; i <= 4; i += 1) {
    const xv = options.x[0] + (options.x[1] - options.x[0]) * i / 4;
    const yv = options.y[0] + (options.y[1] - options.y[0]) * i / 4;
    segment(c, [[x(xv), 25], [x(xv), h - margin]], grid, 1);
    segment(c, [[margin, y(yv)], [w - 24, y(yv)]], grid, 1);
    text(c, format(xv), x(xv), h - margin + 18, {align: "center", size: 12, color: muted});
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
    dot(c, x(a), y(b), color);
    text(c, sample.label, x(a) + 10, y(b) - 8, {color});
  }
}

function waterOptions(mode) {
  if (mode === "standard") {
    return { x: [-2, 2], y: [-2, 2], xLabel: "Nitrate (z-score)", yLabel: "Chloride (z-score)" };
  }
  return { x: [0, 30], y: [0, mode === "micro" ? 80000 : 80], xLabel: "Nitrate (mg/L)",
    yLabel: mode === "micro" ? "Chloride (µg/L)" : "Chloride (mg/L)" };
}

function metricFigure(container, type) {
  const controls = node("div", undefined, "controls");
  const figure = node("div", undefined, "figure");
  const announcement = node("p", undefined, "announce");
  announcement.setAttribute("aria-live", "polite");
  container.append(controls, figure, announcement);
  const plot = canvas(figure, "Coordinate plot with sample points A, B and C", 650, 310);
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
  function update() {
    const p = metric === "manhattan" ? 1 : metric === "euclidean" ? 2 : power;
    scatter(plot, pairSamples, {
      x: [-.5, 7.5], y: [-.5, 5.5], xLabel: "Feature 1", yLabel: "Feature 2",
      route: { end: pairSamples[end].values, metric: p === 1 ? "manhattan" : p === 2 ? "euclidean" : "minkowski" },
    });
    const values = pairSamples.slice(1).map(sample => format(minkowski(pairSamples[0].values, sample.values, p)));
    announcement.textContent = `A–B: ${values[0]}    A–C: ${values[1]}${p > 2 ? "    Dashed line identifies the selected pair." : ""}`;
  }
  update();
  return update;
}

function profileFigure(container) {
  const figure = node("div", undefined, "figure");
  const plot = canvas(figure, "Four wavelength channels showing profiles A, B and C", 650, 300);
  const {context: c, width: w, height: h} = plot;
  const profiles = [[1, 3, 2, 4], [2, 6, 4, 8], [4, 2, 3, 1]];
  const x = index => 62 + index * 168;
  const y = value => 240 - value * 24;
  function update() {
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
    for (let i = 0; i < 4; i += 1) text(c, i + 1, x(i), 260, {align: "center", size: 13});
    text(c, "Wavelength channel", w / 2, h - 11, {align: "center", size: 15});
    text(c, "Signal (arbitrary units)", 62, 24, {size: 14});
  }
  container.append(figure);
  update();
  return update;
}

function waterFigure(container, scaling) {
  const controls = node("div", undefined, "controls");
  const figure = node("div", undefined, "figure");
  const plot = canvas(figure, "Scatterplot of illustrative water samples", 650, 340);
  const status = node("p", undefined, "announce");
  if (scaling) {
    choice(controls, "Distance input", [["raw", "mg/L for both"], ["micro", "Chloride in µg/L"],
      ["standard", "Both features standardised"]], "raw", update);
    container.append(controls);
  }
  container.append(figure);
  if (scaling) container.append(status);
  let currentMode = "raw";
  function update(mode = currentMode) {
    currentMode = mode;
    const points = mode === "standard" ? waterZ : mode === "micro" ? water.map(sample => ({
      ...sample, values: [sample.values[0], 1000 * sample.values[1]],
    })) : water;
    scatter(plot, points, waterOptions(mode));
    const pair = closestPair(points);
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

function sampleTableFigure(container, view) {
  const controls = node("div", undefined, "controls");
  const table = teachingTable("Illustrative water samples", ["Sample", ...waterFeatures]);
  const body = table.tBodies[0];
  const status = node("p", undefined, "announce");
  status.setAttribute("aria-live", "polite");
  let showAll = view === "sample-table";
  let sample = "B";
  if (view === "seven-features") {
    choice(controls, "Measurements shown", [["one", "Nitrate only"], ["all", "All seven variables"]], "one", value => {
      showAll = value === "all";
      update();
    });
  } else if (view === "sample-table") {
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
    values.forEach(value => { row.insertCell().textContent = value; });
  }
  if (view !== "nitrate") container.append(controls);
  const viewport = node("div", undefined, "water-table-wrap");
  viewport.append(table);
  container.append(viewport);
  if (view !== "nitrate") container.append(status);

  function update() {
    for (const row of table.rows) {
      for (const cell of [...row.cells].slice(2)) cell.hidden = !showAll;
    }
    for (const [index, row] of [...body.rows].entries()) {
      row.classList.toggle("selected-sample", view === "sample-table" && lecture.water[index].label === sample);
    }
    status.textContent = view === "sample-table"
      ? `Read sample ${sample} from left to right. Its feature vector has seven values. The data matrix has ten rows and seven measurement columns.`
      : showAll ? "Multivariate · Seven measured variables per sample." : "Univariate · One measured variable per sample.";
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

function nitrateTukeyFigure(container) {
  const figure = node("div", undefined, "figure");
  const comparisons = lecture.nitrateTukey;
  const description = comparisons.map(({label, estimate, lower, upper}) =>
    `${label}: difference ${format(estimate)}, interval ${format(lower)} to ${format(upper)} mg/L.`).join(" ");
  const {context: c, width: w} = canvas(figure, `Tukey–Kramer simultaneous 95% confidence intervals. ${description}`, 680, 285);
  container.append(figure, node("p", "Points show differences in site means. Bars show simultaneous 95% confidence intervals.", "announce"));
  const x = value => 200 + (value + 1) * (w - 240) / 24;
  function update() {
    c.clearRect(0, 0, w, 285);
    for (const tick of [0, 5, 10, 15, 20]) {
      segment(c, [[x(tick), 26], [x(tick), 214]], tick === 0 ? muted : grid, tick === 0 ? 2 : 1, tick === 0 ? [4, 4] : []);
      text(c, tick, x(tick), 235, {align: "center", size: 15});
    }
    for (const [index, {label, estimate, lower, upper}] of comparisons.entries()) {
      const y = 55 + index * 64;
      text(c, label, 10, y + 5, {size: 16});
      segment(c, [[x(lower), y], [x(upper), y]], colors[0], 3);
      for (const bound of [lower, upper]) segment(c, [[x(bound), y - 6], [x(bound), y + 6]], colors[0], 2);
      dot(c, x(estimate), y, colors[0], 6);
      text(c, `[${format(lower)}, ${format(upper)}]`, x(estimate), y + 22, {align: "center", size: 13});
    }
    text(c, "Difference in mean nitrate (mg/L)", 420, 272, {align: "center", size: 16});
  }
  update();
  return update;
}

function dataCubeFigure(container) {
  const cube = node("div", undefined, "cube-layers");
  for (let round = 1; round <= 3; round += 1) {
    const layer = node("div", undefined, "figure cube-layer");
    const grid = node("div", undefined, "cube-grid");
    grid.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 70; i += 1) grid.append(node("span"));
    layer.append(node("strong", `Round ${round}`), grid, node("span", "10 samples × 7 variables"));
    cube.append(layer);
  }
  container.append(cube, node("p", "Data cube shape · 10 samples × 7 variables × 3 rounds", "announce"));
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

function similarityFigure(container) {
  const controls = node("div", undefined, "controls");
  const table = teachingTable("Distances from sample B (mg/L)", ["Pair", "Nitrate gap", "Chloride gap", "Distance"]);
  const status = node("p", undefined, "announce");
  status.setAttribute("aria-live", "polite");
  const reference = water.find(sample => sample.label === "B");
  const candidates = water.filter(sample => ["A", "C", "D"].includes(sample.label));
  choice(controls, "Distance uses", [["one", "Nitrate only"], ["both", "Nitrate and chloride"]], "one", update);
  container.append(controls, table, status);

  function update(mode) {
    const features = mode === "one" ? 1 : 2;
    const distances = candidates.map(sample => ({
      name: sample.label,
      gaps: sample.values.map((value, index) => Math.abs(value - reference.values[index])),
      distance: euclidean(reference.values.slice(0, features), sample.values.slice(0, features)),
    })).sort((a, b) => a.distance - b.distance);
    const nearest = distances[0].distance;
    table.tHead.rows[0].cells[2].textContent = features === 1 ? "Chloride gap (excluded)" : "Chloride gap";
    table.tBodies[0].replaceChildren();
    for (const {name, gaps, distance} of distances) {
      const row = table.tBodies[0].insertRow();
      const label = node("th", "B–" + name);
      label.scope = "row";
      row.append(label);
      row.insertCell().textContent = format(gaps[0]);
      const chloride = row.insertCell();
      chloride.textContent = format(gaps[1]);
      chloride.classList.toggle("excluded-feature", features === 1);
      const cell = row.insertCell();
      cell.textContent = format(distance);
      if (distance === nearest) cell.classList.add("minimum");
    }
    const names = distances.filter(pair => pair.distance === nearest).map(pair => pair.name);
    status.textContent = names.length > 1
      ? `${names.join(" and ")} tie as most similar to B using nitrate alone (distance ${format(nearest)} mg/L).`
      : `${names[0]} is most similar to B among these candidates using both variables (straight-line distance ${format(nearest)} mg/L).`;
  }
  update("one");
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

function render(index) {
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
    if (entry.illustration) {
      const illustration = node("img", undefined, "slide-illustration");
      illustration.src = "./illustrations/" + entry.illustration.file;
      illustration.alt = entry.illustration.alt;
      if (entry.visual === "recap") {
        content.append(prose, illustration);
      } else {
        content.dataset.compositionProfile = "illustrated-table";
        const notes = node("div", undefined, "illustrated-notes");
        notes.append(prose, illustration);
        content.append(notes);
      }
    } else {
      content.append(prose);
    }
    if (entry.visual !== "recap") {
      const visual = node("section", undefined, "visual");
      visual.setAttribute("aria-label", "Interactive illustration");
      content.append(visual);
      if (metricVisuals.has(entry.visual)) redraw = metricFigure(visual, entry.visual);
      else if (["nitrate", "seven-features", "sample-table"].includes(entry.visual)) sampleTableFigure(visual, entry.visual);
      else if (entry.visual === "anova") nitrateAnovaFigure(visual);
      else if (entry.visual === "tukey") redraw = nitrateTukeyFigure(visual);
      else if (entry.visual === "distance-matrix") waterDistanceMatrixFigure(visual);
      else if (entry.visual === "data-cube") dataCubeFigure(visual);
      else if (entry.visual === "image-tensor") imageTensorFigure(visual);
      else if (entry.visual === "similarity") similarityFigure(visual);
      else if (entry.visual === "profiles") redraw = profileFigure(visual);
      else if (entry.visual === "water" || entry.visual === "scaling") redraw = waterFigure(visual, entry.visual === "scaling");
      else if (hcaVisuals.has(entry.visual)) redraw = hcaFigure(visual, entry.visual);
    }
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
  previous.disabled = index === 0;
  next.disabled = index === lecture.slides.length - 1;
  counter.textContent = `Slide ${index + 1} of ${lecture.slides.length}`;
  progress.style.setProperty("--progress", `${100 * (index + 1) / lecture.slides.length}%`);
  window.scrollTo(0, 0);
}

let current = 0;
function readHash() {
  const route = location.hash.slice(1);
  current = Math.max(0, lecture.slides.findIndex(slide => slide.route === route));
  render(current);
}
function go(index) {
  if (index >= 0 && index < lecture.slides.length) location.hash = lecture.slides[index].route;
}
previous.addEventListener("click", () => go(current - 1));
next.addEventListener("click", () => go(current + 1));
window.addEventListener("hashchange", readHash);
document.addEventListener("keydown", event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.target.closest("input, select, button, summary, a")) return;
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
