import katex from "./katex/katex.mjs";
import { svgElement as svg } from "./distance-figures.js";
import { hierarchy } from "./hca.js";
import { zSamples, variables, raw, scaled, wss } from "./water100.js";
import { drawLinkage } from "./linkage-demo.js";

const ink = "var(--pcd-foreground)";
const muted = "var(--pcd-chart-axis)";
const grid = "var(--pcd-border)";
const surface = "var(--pcd-surface-strong)";
const teal = "var(--lecture-teal)";
const brick = "var(--lecture-brick)";
const colours = ["#087d80", "#64baac", "#efae4c", "#d86838", "#932e3f"];
const blend = (colour, pct) => "color-mix(in srgb, " + colour + " " + pct + "%, " + surface + ")";
const sorted = node => node.left ? [...sorted(node.left), ...sorted(node.right)] : node.members;
const root = scaled.at(-1).created;
const leaves = sorted(root);
const groups = k => scaled.at(-k).groups;
const height = k => scaled.at(-k).created.height;
const gap = k => height(k - 1) - height(k);
const cut = k => k === 1 ? 5.78 : (height(k - 1) + height(k)) / 2;
const error = k => wss(groups(k));
const fmt = (n, digits = 2) => n.toFixed(digits);
const array = n => Array.from({length: n}, (_, i) => i);

function element(parent, tag, css, value) {
  const el = document.createElement(tag);
  el.className = css;
  if (value !== undefined) el.textContent = value;
  parent.append(el);
  return el;
}

function text(parent, x, y, value, fill = ink, size = 18, anchor = "middle", weight = 600) {
  return svg(parent, "text", {x, y, fill, "font-size": size, "text-anchor": anchor,
    "dominant-baseline": "central", "font-weight": weight}, value);
}

function line(parent, x1, y1, x2, y2, stroke = grid, width = 1) {
  return svg(parent, "line", {x1, y1, x2, y2, stroke, "stroke-width": width});
}

function rect(parent, x, y, width, height, fill, rx = 0) {
  return svg(parent, "rect", {x, y, width, height, fill, rx});
}

function motion(el, frames, duration, delay = 0, easing = "cubic-bezier(.26,.64,.24,1)") {
  el.animate(frames, {duration, delay, easing, fill: "backwards"});
}

function appear(el, delay = 0, duration = 420) {
  motion(el, [{opacity: 0}, {opacity: 1}], duration, delay);
}

function trace(path, delay, duration) {
  path.setAttribute("pathLength", 1);
  path.setAttribute("stroke-dasharray", "1 1");
  motion(path, [{strokeDashoffset: "1"}, {strokeDashoffset: "0"}], duration, delay);
}

function chart(parent, title, detail, w, h, alt) {
  const box = element(parent, "section", "walk-card analysis-chart");
  const heading = element(box, "h2", "walk-heading", title);
  element(heading, "span", "", detail);
  const frame = element(box, "div", "walk-frame");
  frame.style.setProperty("--chart-ratio", w + "/" + h);
  return svg(frame, "svg", {viewBox: "0 0 " + w + " " + h, role: "img", "aria-label": alt});
}

function explain(host, entry, label, formula) {
  const strip = element(host, "div", "walk-explanation");
  const copy = element(strip, "div", "walk-copy");
  element(copy, "strong", "walk-phase", label);
  element(copy, "p", "", entry.body);
  const eq = element(strip, "div", "walk-equation");
  katex.render(formula, eq, {displayMode: true});
}

// The same geometry draws sample trees above a strip or along the side of a heatmap.
function branches(parent, node, pos, colour, weight, moving, delay = 0, sideways = false) {
  const [x, y] = pos;
  const point = (a, b) => sideways ? b + "," + a : a + "," + b;
  function visit(g) {
    if (!g.left) return x(g.members[0]);
    const a = visit(g.left), b = visit(g.right), h = y(g.height);
    const path = svg(parent, "path", {fill:"none", stroke: colour(g), "stroke-width": weight(g),
      "stroke-linejoin":"round", d:"M" + point(a, y(g.left.height)) + " L" + point(a, h) +
        " L" + point(b, h) + " L" + point(b, y(g.right.height))});
    if (moving) trace(path, delay + 930 * g.height / node.height, 520);
    return (a + b) / 2;
  }
  visit(node);
}

function tree(parent, {rawData = false, large = false, k, previous, bands = [], moving, animateTree = false}) {
  const top = rawData ? raw.at(-1).created : root;
  const data = rawData ? sorted(top) : leaves;
  const narrow = large && matchMedia("(max-width: 700px)").matches;
  const W = large && !narrow ? 1100 : 550;
  const left = large && !narrow ? 78 : rawData ? 52 : 44, right = W - (large && !narrow ? 30 : 16);
  const span = right - left, bottom = large ? 292 : 296;
  const max = rawData ? 260 : 6;
  const y = h => bottom - h / max * (bottom - 26);
  const x = sample => left + (data.indexOf(sample) + .5) * span / data.length;
  const detail = rawData ? "Raw distances" : k ? "k = " + k : "Autoscaled distances";
  const scene = chart(parent, large ? "100 water samples" : "Average linkage", detail, W, 375,
    detail + ". " + (k ? groups(k).map(g => g.members.length).join(", ") + " samples per cluster." :
      "One colour per simulated source group, in tree order."));
  scene.dataset.tree = rawData ? "raw" : "scaled";
  const gapMode = parent.closest(".analysis-height-gaps") !== null;
  const bottomBand = svg(scene, "g", {});
  for (const n of bands) {
    const band = rect(bottomBand, left, y(height(n - 1)), span, y(height(n)) - y(height(n - 1)),
      blend(n === 2 ? teal : brick, 19));
    if (moving && (!previous || n > previous)) appear(band, 350 + 460 * (n - (previous || n - 1) - 1));
  }
  for (let h = 0; h <= max; h += rawData ? 50 : 1) {
    line(scene, left, y(h), right, y(h));
    text(scene, left - 12, y(h), h, muted, large ? 19 : 17, "end");
  }
  line(scene, left, 16, left, bottom, muted, 1.5);
  const active = k && groups(k);
  const palette = g => {
    if (!active || k === 1 || k > 5) return ink;
    if (g.height > cut(k)) return ink;
    const i = active.findIndex(c => c.members.includes(g.members[0]));
    return k === 2 ? [teal, brick][i] : colours[i % colours.length];
  };
  const branchLayer = svg(scene, "g", {});
  if (large && !rawData && !k && moving) {
    const old = sorted(raw.at(-1).created);
    const ghost = svg(scene, "g", {opacity: 0});
    branches(ghost, raw.at(-1).created, [s => left + (old.indexOf(s) + .5) * span / 100,
      h => bottom - h / 260 * (bottom - 26)], () => ink, () => 1.7, false);
    motion(ghost, [{opacity: 1}, {opacity: 0}], 480);
  }
  branches(branchLayer, top, [x, y], palette, g => g.members.length >= 20 ? 3.2 : large && !narrow ? 1.85 : 1.35,
    moving && animateTree, rawData ? 0 : 400);
  const strip = svg(scene, "g", {"data-strip":"groups"});
  if (gapMode && (!k || k === 2)) {
    for (const [j, title] of ["h₁", "h₂"].entries()) {
      const py = y(height(j + 1));
      const label = text(scene, left + 14, py - 4, title, teal, 19, "start", 750);
      const guide = line(scene, left + 43, py, left + span * (j ? .62 : .34), py, teal, 1.5);
      guide.setAttribute("stroke-dasharray", "4 5");
      if (moving) [label, guide].forEach(el => appear(el, 400 * j));
    }
  }
  const oldOrder = large && !rawData && !k ? sorted(raw.at(-1).created).map(s => s.label) : null;
  data.forEach((s, i) => {
    const bar = rect(strip, left + i * span / 100, bottom + 7, span / 100 + .18, large ? 15 : 10, colours[s.group - 1]);
    svg(bar, "title", {}, "Sample " + s.label + " · simulated group " + s.group);
    if (moving && oldOrder) {
      const dx = (oldOrder.indexOf(s.label) - i) * span / 100;
      motion(bar, [{transform: "translate(" + dx + "px,0)"}, {transform: "none"}], 1180, 170);
    }
  });
  if (k) {
    const ruler = svg(scene, "g", {"data-cut": k});
    const marker = line(ruler, left, y(cut(k)), right, y(cut(k)), brick, 2.8);
    marker.setAttribute("stroke-dasharray", "9 5");
    if (large && !narrow) {
      const readout = svg(ruler, "g", {});
      rect(readout, right - 114, y(cut(k)) - 16, 114, 32, brick, 5);
      text(readout, right - 57, y(cut(k)), "h = " + fmt(cut(k)), "var(--pcd-accent-foreground)", 19);
      if (moving && previous) appear(readout, 620 * (k - previous));
    }
    if (moving && previous) {
      const n = k - previous;
      const stops = array(n + 1).map(i => ({transform:"translateY(" + (y(cut(previous + i)) - y(cut(k))) + "px)"}));
      motion(ruler, stops, 620 * n, 80, "linear");
      // Keep the running count beside the tree in sync with the cut and the WSS points.
      const count = scene.closest(".walk-card").querySelector(".walk-heading span");
      count.style.display = "grid";
      count.textContent = "";
      for (let i = 0; i <= n; i++) {
        const label = element(count, "b", "", "k = " + (previous + i));
        label.style.cssText = "grid-area:1/1;text-align:right;font-weight:inherit";
        if (i === n) appear(label, 620 * i - 95, 140);
        else {
          label.style.opacity = 0;
          motion(label, [{opacity:i ? 0 : 1}, {opacity:1, offset:.2}, {opacity:1, offset:.85}, {opacity:0}],
            620, i * 620 - 95, "linear");
        }
      }
      if (gapMode && (k === 2 || k === 5)) {
        const dy = (y(height(k)) - y(height(k - 1))) * .4;
        motion(marker, [0, -dy, dy, 0].map(offset => ({transform: "translateY(" + offset + "px)"})),
          1950, 900, "ease-in-out");
      }
    } else if (moving) appear(ruler, 210);
  }
  if (large && !rawData) {
    const two = k === 2;
    const clusters = two ? groups(2) : groups(5);
    for (const [i, g] of clusters.entries()) {
      const centre = g.members.reduce((sum, s) => sum + x(s), 0) / g.members.length;
      const title = two ? "Family " + (i + 1) + "   ·   " + g.members.length + " samples" :
        "Group " + (i + 1) + "   ·   " + (k ? g.members.length : "RMS " + fmt(Math.sqrt(wss([g]) / g.members.length)));
      const labels = narrow ? title.split("   ·   ") : [title];
      labels.forEach((value, j) => {
        const t = text(scene, centre, narrow ? 331 + 22 * j : 342, value, ink, narrow ? 16 : 19);
        if (moving) appear(t, k === 2 ? 680 : k === 5 ? 1810 : 1500);
      });
    }
  } else {
    text(scene, (left + right) / 2, 344, large ? "Each colour marks one of the five simulated groups." :
      gapMode && bands.length ? "Shading marks the gaps between merges." : "One leaf per sample", muted, large && !narrow ? 21 : 18);
  }
}


function elbow(parent, k, previous, moving) {
  const err = array(10).map(i => error(i + 1));
  const scene = chart(parent, "Elbow criterion", "Within-cluster sum of squares", 550, 375,
    "WSS at successive cuts. " + err.slice(0, k).map((w, j) => (j + 1) + " groups " + fmt(w)).join(". "));
  const x = n => 75 + (n - 1) * 48;
  const y = w => 302 - w * .26;
  for (let w = 0; w <= 1000; w += 200) {
    line(scene, 65, y(w), 521, y(w));
    text(scene, 57, y(w), w, muted, 17, "end");
  }
  line(scene, 65, 27, 65, 302, muted, 1.5);
  for (let n = 1; n <= 10; n++) {
    text(scene, x(n), 321, n, n === k ? brick : muted, 17);
    if (n > k) continue;
    const px = x(n), py = y(err[n - 1]);
    const delay = Math.max(0, (n - previous - 1) * 620);
    const stroke = n === 2 || n === 5 || n === k ? brick : teal;
    if (n > 1) {
      const curve = line(scene, x(n - 1), y(err[n - 2]), px, py, teal, 4);
      if (moving && n > previous) trace(curve, delay, 560);
    }
    const dot = svg(scene, "g", {"data-k":n});
    svg(dot, "circle", {cx:px, cy:py, r:n === k || stroke === brick ? 7 : 5, fill:stroke, stroke:surface, "stroke-width":1.5});
    if ([1, 2, 5, 10].includes(n)) {
      text(dot, px + (n === 10 ? -3 : 10), py - 18, fmt(err[n - 1], 1), stroke, 18, n === 10 ? "end" : "start", 750);
    }
    if (moving && n > previous) appear(dot, delay + (n > 1 ? 440 : 0));
  }
  if (k === 10) {
    const tag = svg(scene, "g", {});
    text(tag, 361, 114, "Smaller gains after k = 5", brick, 19);
    line(tag, 282, 135, x(5), y(err[4]) - 10, brick, 2);
    if (moving) appear(tag, 3000);
  }
  text(scene, 286, 353, "Number of clusters k", ink, 19);
}

function deltas(parent, k, previous, moving) {
  const scene = chart(parent, "Top-down gaps", "Absolute change in height", 550, 375,
    "The largest gaps are at two and five clusters. Heights in descending order.");
  const length = n => 146 * gap(n);
  text(scene, 35, 29, "k", muted, 19);
  text(scene, 135, 29, "Merge heights", muted, 17);
  text(scene, 362, 29, "Gap", muted, 17);
  text(scene, 502, 29, "Δ", muted, 20);
  line(scene, 16, 51, 532, 51);
  const maxK = k === 5 ? 6 : k;
  for (let n = 2; n <= 6; n++) {
    const y = 82 + (n - 2) * 54;
    const colour = n === 2 ? teal : n === 5 ? brick : muted;
    text(scene, 35, y, n, ink, 20);
    text(scene, 135, y, fmt(height(n-1), 3) + " − " + fmt(height(n), 3), ink, 17);
    line(scene, 226, y, 471, y);
    if (n > maxK) continue;
    const bar = rect(scene, 226, y - 10, length(n), 20, colour, 2);
    const number = text(scene, 502, y, fmt(gap(n), 3), colour, 17);
    if (moving && n > previous) {
      const delay = 270 + (n - previous - 1) * 520;
      bar.style.transformOrigin = "226px 0";
      motion(bar, [{transform: "scaleX(0)"}, {transform: "none"}], 570, delay);
      appear(number, delay + 340);
    }
  }
  text(scene, 275, 348, "A wider gap allows more cut heights.", muted, 18);
}


function heatmap(parent, step, moving) {
  const cols = variables.map((name, j) => ({label: name.split(" ")[0], j,
    values: zSamples.map(sample => sample.values[j])}));
  const colTree = hierarchy(cols, "average").at(-1).created;
  const rows = step >= 1 ? leaves : zSamples;
  const order = step >= 2 ? sorted(colTree) : cols;
  const narrow = matchMedia("(max-width: 700px)").matches;
  const scene = chart(parent, "100 samples × 10 variables", "Autoscaled values", narrow ? 875 : 1100, narrow ? 657 : 420,
    "Teal represents negative z-scores and red represents positive z-scores. " +
    ["Original row and column order.", "Sample tree on the left.", "Sample tree and variable tree.",
      "Group two has high pH and high dissolved oxygen."][step]);
  const top = 117, left = 173, w = 64, h = narrow ? 3.6 : 2.85, right = left + 10 * w;
  const x = col => left + (order.indexOf(col) + .5) * w;
  const y = s => top + (rows.indexOf(s) + .5) * h;
  const opacity = value => Math.min(1, Math.abs(value) / 2);
  const colour = value => blend(value < 0 ? teal : brick, opacity(value) * 100);
  // Insert one variable at a time. Lift the moving label over its neighbours.
  const frames = [cols];
  if (moving && step === 2) {
    order.forEach((col, j) => {
      const next = [...frames.at(-1)];
      const source = next.indexOf(col);
      if (source === j) return;
      next.splice(source, 1);
      next.splice(j, 0, col);
      frames.push(next);
    });
  }
  const shiftDuration = (frames.length - 1) * 490;
  if (step >= 1) {
    const tree = svg(scene, "g", {"data-axis":"samples"});
    branches(tree, root, [y, a => left - 14 - 143 * a / root.height], () => ink,
      g => g.members.length >= 20 ? 2.55 : 1, step === 1 && moving, 880, true);
    for (let i = 0; i < 5; i++) {
      const strip = rect(scene, left - 10, top + i * 20 * h, 7, h * 20, colours[i]);
      const name = text(scene, right + 26, top + (10 + i * 20) * h, "G" + (i + 1), ink, 17);
      if (step === 1 && moving) [strip, name].forEach(el => appear(el, 1150));
    }
  } else {
    for (let i = 0; i < 100; i += 20) {
      text(scene, left - 14, top + (i + 10) * h, rows[i].label + "–" + rows[i + 19].label, muted, 17, "end");
    }
    text(scene, 90, 92, "Sample ID", ink, 18);
  }
  if (step >= 2) {
    const tree = svg(scene, "g", {"data-axis":"variables"});
    branches(tree, colTree, [x, a => 73 - 62 * a / colTree.height], () => ink, () => 2.6, step === 2 && moving, shiftDuration);
  } else {
    text(scene, (left + right) / 2, 45, "Measurements in their original order", muted, 20);
  }
  const shortName = c => c.label === "Turbidity" ? "Turb." : c.label;
  function moveColumn(el, c, j, lift) {
    if (!shiftDuration) return;
    const positions = frames.map(row => (row.indexOf(c) - j) * w);
    const framesForColumn = [{transform:"translateX(" + positions[0] + "px)"}];
    for (let i = 1; i < positions.length; i++) {
      const a = positions[i - 1], b = positions[i];
      const up = b < a ? -lift : 0;
      framesForColumn.push({transform:"translate(" + a + "px," + up + "px)"},
        {transform:"translate(" + b + "px," + up + "px)"}, {transform:"translate(" + b + "px,0)"});
    }
    motion(el, framesForColumn, shiftDuration, 0, "linear");
  }
  order.forEach((c, j) => {
    const name = text(scene, x(c), 95, shortName(c), ink, narrow ? 20 : 17, "middle", 750);
    svg(name, "title", {}, variables[c.j]);
    moveColumn(name, c, j, 32);
  });
  const matrix = svg(scene, "g", {"data-heatmap":"z", "shape-rendering":"crispEdges"});
  const across = step === 2;
  const bands = (across ? order : rows).map((obj, index) => {
    const g = svg(matrix, "g", {});
    if (moving && step === 1) motion(g, [{transform:"translateY(" + (zSamples.indexOf(obj) - index) * h + "px)"},
      {transform:"none"}], 1230, index * 3, "ease-in-out");
    if (across) moveColumn(g, obj, index, 9);
    if (moving && step === 0) appear(g, index * 6);
    return g;
  });
  rows.forEach((s, i) => order.forEach((c, j) => {
    rect(bands[across ? j : i], left + j * w, top + i * h, w - 1, h, colour(s.values[c.j]));
  }));
  if (step > 0) {
    for (let n = 1; n <= 4; n++) {
      const divider = line(scene, left, top + n * h * 20, right, top + n * h * 20, surface, 2.1);
      if (moving && step === 1) appear(divider, 1280);
    }
  }
  if (step === 3) {
    const box = svg(scene, "rect", {x: Math.min(x(cols[5]), x(cols[9])) - w / 2, y: top + 20 * h, width: 2 * w, height: 20 * h,
      fill: "none", stroke: ink, "stroke-width": 3.5, rx: 3});
    if (moving) trace(box, 180, 1100);
  }
  const legend = svg(scene, "g", {transform: narrow ? "translate(215 463) scale(1.3) translate(-982 0)" : ""});
  text(legend, 982, 56, "Standard score z", ink, 20);
  array(100).forEach(i => rect(legend, 888 + 1.88*i, 80, 2.1, 21, colour((i - 49.5) / 24.75)));
  ["−2", "0", "+2"].forEach((v, i) => text(legend, 895 + i * 88, 123, v, muted, 17));
  if (!narrow) line(scene, 886, 153, 1078, 153);
  const selection = svg(scene, "rect", {fill:"none", stroke: ink, "stroke-width":2, width:w - 2, height:6, visibility:"hidden"});
  const inspect = svg(scene, "g", {"aria-live":"polite",
    transform:narrow ? "translate(628 570) scale(1.25) translate(-982 -240)" : ""});
  function show(i, j) {
    inspect.replaceChildren();
    const s = rows[i], c = order[j];
    text(inspect, 982, 194, "Sample " + s.label, ink, 21);
    text(inspect, 982, 237, variables[c.j], muted, 18);
    text(inspect, 982, 279, "z = " + fmt(s.values[c.j]), ink, 24);
    if (!narrow) {
      text(inspect, 982, 345, "Point to a cell", muted, 17);
      text(inspect, 982, 366, "to inspect it.", muted, 17);
    }
    selection.setAttribute("x", left + j * w + 1);
    selection.setAttribute("y", top + (i + .5) * h - 3);
    selection.setAttribute("visibility", "visible");
  }
  if (step === 3) {
    const means = groups(5)[1].members;
    text(inspect, 982, 193, "Group 2 means", ink, 20);
    [5, 9].forEach((j, i) => text(inspect, 982, 243 + i * 42,
      cols[j].label + "    z = +" + fmt(means.reduce((sum, s) => sum + s.values[j], 0) / means.length), brick, 20));
    if (moving) appear(inspect, 1050);
  } else {
    text(inspect, 982, 237, "Point to a cell", muted, 18);
    text(inspect, 982, 262, "to inspect it.", muted, 18);
  }
  const overlay = rect(scene, left, top, 10*w, 100*h, "transparent");
  overlay.style.cursor = "crosshair";
  if (moving && (step === 1 || step === 2)) {
    motion(overlay, [{pointerEvents:"none"}, {pointerEvents:"none"}], step === 1 ? 1550 : shiftDuration);
  }
  const locate = event => {
    const bounds = overlay.getBoundingClientRect();
    const i = Math.max(0, Math.min(99, Math.floor(100 * (event.clientY - bounds.top) / bounds.height)));
    const j = Math.max(0, Math.min(9, Math.floor(10 * (event.clientX - bounds.left) / bounds.width)));
    show(i, j);
  };
  overlay.addEventListener("pointermove", locate);
  overlay.addEventListener("pointerdown", locate);
}


export function drawAnalysis(host, entry, animate) {
  const {step, route, stepKey} = entry;
  const moving = animate && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  host.classList.add("analysis", "analysis-" + route);
  if (route === "linkage") {
    const figure = element(host, "div", "linkage-figure");
    drawLinkage(figure, stepKey, moving);
    element(host, "p", "linkage-interpretation", entry.body);
    return;
  }
  const panels = element(host, "div", "walk-panels");
  if (route === "water-100" || route === "cluster-count") {
    panels.classList.add("analysis-wide");
    const sizes = route === "cluster-count";
    const k = sizes ? (step ? 5 : 2) : null;
    tree(panels, {large:true, rawData:!sizes && !step, k, previous: sizes && step ? 2 : null,
      moving, animateTree:!sizes});
    if (sizes) {
      explain(host, entry, "Two levels in one tree", step ?
        "k=5\\qquad (2+3)\\times 20=100" : "k=2\\qquad 40+60=100");
    } else {
      explain(host, entry, step ? "Autoscaling each variable" : "Ten measurements per simulated sample", step ?
        "z_{ij}=\\frac{x_{ij}-\\bar x_j}{s_j}" : "\\mathrm{EC}\\;(\\mu\\mathrm{S/cm})\\quad\\mathrm{Fe}\\;(\\mu\\mathrm{g/L})");
    }
  } else if (route === "elbow") {
    const steps = [1, 2, 5, 10];
    const k = steps[step], previous = steps[step - 1] || 0;
    tree(panels, {k, previous, moving});
    elbow(panels, k, previous, moving);
    const gain = j => fmt(error(j-1) - error(j), 1);
    const equations = [
      "\\mathrm{WSS}(k)=\\sum_{g=1}^k\\sum_{i\\in G_g}\\|z_i-\\bar z_g\\|^2",
      "\\mathrm{WSS}(1)-\\mathrm{WSS}(2)\\approx " + gain(2),
      "\\mathrm{WSS}(4)-\\mathrm{WSS}(5)\\approx " + gain(5),
      "4\\to5:\\; -" + gain(5) + "\\qquad 5\\to6:\\; -" + gain(6)
    ];
    explain(host, entry, "Variation within groups", equations[step]);
  } else if (route === "height-gaps") {
    const steps = [1, 2, 4, 5];
    const k = steps[step], previous = steps[step - 1] || 1;
    tree(panels, {k:step ? k : null, previous, moving, bands:[[], [2], [3, 4], [2, 5]][step]});
    deltas(panels, k, previous, moving);
    const formula = ["\\Delta_k=h_{k-1}-h_k",
      "\\Delta_2\\approx " + fmt(gap(2), 3) + "\\quad (" + fmt(100*gap(2)/height(1),1) + "\\%\\;\\mathrm{of}\\; h_1)",
      "\\Delta_3\\approx " + fmt(gap(3),3) + "\\qquad\\Delta_4\\approx " + fmt(gap(4),3),
      "\\Delta_5\\approx " + fmt(gap(5), 3) + "\\quad (" + fmt(100*gap(5)/height(4),1) + "\\%\\;\\mathrm{of}\\; h_4)"];
    explain(host, entry, "Top-down comparison of merge heights", formula[step]);
  } else if (route === "two-way") {
    panels.classList.add("analysis-wide");
    heatmap(panels, step, moving);
    const labels = ["Read the colour scale", "Cluster the rows", "Cluster the columns", "Read a block"];
    const equations = ["Z\\in\\mathbb{R}^{100\\times 10}",
      "d(i,j)=\\sqrt{\\sum_{v=1}^{10}(z_{iv}-z_{jv})^2}",
      "d(u,v)=\\sqrt{\\sum_{i=1}^{100}(z_{iu}-z_{iv})^2}",
      "20\\;\\mathrm{samples}\\times 2\\;\\mathrm{variables}"];
    explain(host, entry, labels[step], equations[step]);
  }
}
