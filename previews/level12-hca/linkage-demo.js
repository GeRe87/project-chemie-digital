import katex from "./katex/katex.mjs";
import { euclidean, hierarchy } from "./hca.js";
import { svgElement as svg } from "./distance-figures.js";

// The same three clusters survive the first four merges under all four rules.
const samples = [[1, 2], [3, 1], [6, 3], [6, 8], [9, 8], [10, 1], [12, 1]]
  .map((values, i) => ({label: "ABCDEFG"[i], values}));
const ink = "var(--pcd-chart-text)";
const grid = "var(--pcd-border)";
const muted = "var(--pcd-chart-axis)";
const teal = "var(--lecture-teal)";
const paper = "var(--pcd-surface-strong)";
const colours = ["var(--lecture-brick)", "var(--lecture-cream)", teal];
const fmt = x => x.toFixed(2);
const centroid = g => [0, 1].map(i => g.members.reduce((s, p) => s + p.values[i], 0) / g.members.length);
const rules = {
  single: "d(X,Y)=\\min_{x\\in X,\\,y\\in Y} d(x,y)",
  complete: "d(X,Y)=\\max_{x\\in X,\\,y\\in Y} d(x,y)",
  average: "d(X,Y)=\\frac{\\sum_{x\\in X}\\sum_{y\\in Y} d(x,y)}{n_X\\,n_Y}",
  ward: "\\Delta\\mathrm{WSS}=\\frac{n_X\\,n_Y}{n_X+n_Y}\\,\\|\\bar{x}-\\bar{y}\\|^2"
};

function html(parent, tag, css, value) {
  const item = document.createElement(tag);
  item.className = css;
  if (value) item.textContent = value;
  parent.append(item);
  return item;
}

function card(parent, heading, detail, label) {
  const box = html(parent, "section", "walk-card");
  const title = html(box, "h2", "walk-heading", heading);
  html(title, "span", "", detail);
  const frame = html(box, "div", "walk-frame");
  return svg(frame, "svg", {viewBox: "0 0 560 306", role: "img", "aria-label": label});
}

function text(parent, x, y, value, fill = ink, size = 21, weight = 700, anchor = "middle") {
  return svg(parent, "text", {x, y, fill, "font-size": size, "font-weight": weight,
    "dominant-baseline": "central", "text-anchor": anchor}, value);
}

function line(parent, [x1, y1], [x2, y2], colour, width, delay = null, duration = 420) {
  const item = svg(parent, "line", {x1, x2, y1, y2, stroke: colour,
    "stroke-linecap": "round", "stroke-width": width});
  if (delay != null) {
    const length = Math.hypot(x1 - x2, y1 - y2);
    item.setAttribute("stroke-dasharray", length + " " + length);
    item.animate([{strokeDashoffset: length}, {strokeDashoffset: 0}],
      {delay, duration, easing: "ease-in-out", fill: "backwards"});
  }
  return item;
}

function reveal(el, delay) {
  el.animate([{opacity: 0}, {opacity: 1}], {delay, duration: 300, fill: "backwards"});
}

// Use the same physical scale in both directions so segment lengths show distances.
function candidates(panel, stage, key, animate) {
  const {groups, matrix, next: {i, j, node}} = stage;
  const {left, right, height} = node;
  const distances = left.members.flatMap(a => right.members.map(b =>
    ({a, b, d: euclidean(a.values, b.values)})));
  const ward = key === "ward";
  const pair = distances.find(p => p.d === height);
  const detail = ward ? "+ Centroids" :
    key === "average" ? "All six distances" : "Pair " + pair.a.label + "–" + pair.b.label;
  const plane = card(panel, "Possible merges", detail,
    groups.map(g => g.label).join(", ") + ". " + left.label + " and " + right.label +
    " have the lowest cost, " + fmt(height) + ". " + detail + ".");
  const point = ([x, y]) => [12 + x * 31, 292 - y * 31];
  for (let x = 1; x <= 12; x++) line(plane, point([x, .4]), point([x, 8.6]), grid, 1);
  for (let y = 1; y <= 8; y++) line(plane, point([.45, y]), point([12.55, y]), grid, 1);

  groups.forEach((g, index) => {
    const points = g.members.map(p => point(p.values).join(",")).join(" ");
    svg(plane, "polyline", {points, fill: "none", stroke: colours[index], opacity: .16,
      "stroke-width": 49, "stroke-linecap": "round", "stroke-linejoin": "round"});
  });
  const ends = p => [point(p.a.values), point(p.b.values)];
  if (ward) {
    const a = point(centroid(left)), b = point(centroid(right));
    line(plane, a, b, teal, 5, animate ? 650 : null, 780);
    for (const [cx, cy] of [a, b]) {
      const centre = svg(plane, "g", {});
      svg(centre, "circle", {cx, cy, r: 12, fill: paper, stroke: teal, "stroke-width": 2});
      line(centre, [cx - 6, cy], [cx + 6, cy], teal, 3);
      line(centre, [cx, cy - 6], [cx, cy + 6], teal, 3);
      if (animate) reveal(centre, 240);
    }
  } else {
    distances.forEach((p, index) => {
      const average = key === "average";
      const segment = line(plane, ...ends(p), average ? teal : muted, average ? 3.2 : 2,
        animate ? index * (average ? 190 : 125) : null);
      segment.setAttribute("opacity", average ? .8 : .3);
    });
    if (pair) line(plane, ...ends(pair), teal, 6, animate ? 950 : null, 590);
  }
  groups.forEach((g, index) => {
    for (const p of g.members) {
      const [cx, cy] = point(p.values);
      svg(plane, "circle", {cx, cy, r: 16, fill: colours[index]});
      text(plane, cx, cy, p.label, paper, 20, 800);
    }
  });
  line(plane, [418, 14], [418, 292], grid, 1.5);
  [[0, 1], [0, 2], [1, 2]].forEach(([a, b], index) => {
    const best = i === a && j === b;
    const y = 60 + index * 93;
    const cost = svg(plane, "g", {});
    if (best) svg(cost, "rect", {x: 426, y: y - 40, width: 126, height: 80, rx: 7, fill: teal});
    text(cost, 489, y - 16, groups[a].label + " + " + groups[b].label, best ? paper : muted, 18);
    text(cost, 489, y + 14, fmt(matrix[a][b]), best ? paper : ink, 26, 800);
    if (animate) reveal(cost, best ? 1480 : 650 + index * 210);
  });

  if (ward) {
    const n = left.members.length, m = right.members.length;
    return "\\frac{" + n + "\\cdot " + m + "}{" + n + "+" + m + "}\\cdot " +
      fmt(euclidean(centroid(left), centroid(right)) ** 2) + "=" + fmt(height);
  }
  const d = "d(" + left.label + "," + right.label + ")";
  if (key === "average") {
    const total = distances.reduce((s, p) => s + p.d, 0);
    return d + "\\approx\\frac{" + fmt(total) + "}{" + distances.length + "}\\approx " + fmt(height);
  }
  return d + "=d(" + pair.a.label + "," + pair.b.label + ")\\approx " + fmt(height);
}

function dendrogram(panel, stages, key, animate) {
  const root = stages.at(-1).created;
  const join = stages.at(-3).next.node;
  const ward = key === "ward";
  const tree = card(panel, "Dendrogram", ward ? "Increase in WSS" : "Distance",
    "The highlighted branch joins " + join.left.label + " and " + join.right.label +
    " at " + fmt(join.height) + ". The final merge occurs at " + fmt(root.height) + ".");
  const ceiling = ward ? 80 : 12;
  const y = h => 260 - h * 228 / ceiling;
  for (let h = 0; h <= ceiling; h += ceiling / 4) {
    line(tree, [83, y(h)], [542, y(h)], grid, 1).setAttribute("stroke-dasharray", "4 6");
    if (Math.abs(y(h) - y(join.height)) >= 20) text(tree, 69, y(h), h, muted, 18, 550, "end");
  }
  line(tree, [83, 18], [83, 260], muted, 1.7);
  const marker = svg(tree, "g", {});
  text(marker, 69, y(join.height), fmt(join.height), teal, 21, 800, "end");
  if (animate) reveal(marker, 1750);
  let index = 0;
  function branch(g) {
    if (!g.left) {
      const centre = 117 + 66 * index++;
      text(tree, centre, 282, g.label, ink, 22, 750);
      return centre;
    }
    const a = branch(g.left), b = branch(g.right);
    const top = y(g.height);
    const selected = g === join;
    const colour = selected ? teal : g === root ? muted : ink;
    const width = selected ? 5.5 : 3.4;
    const delay = selected ? 1800 : g === root ? 2840 : stages.findIndex(s => s.created === g) * 195;
    if (selected) {
      line(marker, [83, top], [a, top], teal, 2).setAttribute("stroke-dasharray", "5 5");
    }
    const draw = (x, child) => line(tree, [x, y(child.height)], [x, top], colour,
      width, animate ? delay : null, selected ? 530 : 210);
    draw(a, g.left);
    draw(b, g.right);
    line(tree, [a, top], [b, top], colour, width,
      animate ? delay + (selected ? 500 : 195) : null, selected ? 460 : 220);
    return (a + b) / 2;
  }
  branch(root);
}

export function drawLinkage(container, key, animate = true) {
  container.replaceChildren();
  const moving = animate && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stages = hierarchy(samples, key);
  const host = html(container, "div", "walk-host");
  const panels = html(host, "div", "walk-panels");
  panels.style.minHeight = "clamp(235px, 35vh, 430px)";
  const worked = candidates(panels, stages.at(-3), key, moving);
  dendrogram(panels, stages, key, moving);
  const maths = html(host, "div", "walk-explanation");
  const rule = html(maths, "div", "walk-equation");
  rule.style.border = "0";
  const result = html(maths, "div", "walk-equation");
  katex.render(rules[key], rule, {displayMode: true});
  katex.render(worked, result, {displayMode: true});
  if (moving) reveal(result, 1500);
}
