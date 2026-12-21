import { scatterFit, scatterSamples as samples } from "./kmeans-model.js";
import {
  chart, explain, svg, rect, text, line, element, motion, appear, fmt, blend,
  ink, muted, teal, surface, colours
} from "./hca-analysis.js";

let k = 3;
const example = 0;  // The shuffled table starts with sample 16, a non-seed row for every k.
const sample = samples[example];
const pair = ([x, y]) => "(" + fmt(x) + ", " + fmt(y) + ")";
const colour = j => [colours[0], colours[3], colours[2], colours[4], colours[1], "#8471b8"][j];
const point = ([x, y]) => [120 + x * 31, 325 - y * 31]; // Equal scales preserve Euclidean distance.
const moveStart = 1280, moveDuration = 1450;

function centre(parent, x, y, j) {
  const marker = svg(parent, "g", {transform: "translate(" + x + " " + y + ")"});
  svg(marker, "circle", {r: 13, fill: surface, stroke: colour(j), "stroke-width": 4});
  text(marker, 0, 0, j + 1, ink, 17, "middle", 800);
  return marker;
}

// A centre owns the part of the plot closer to it than to each competitor.
// Clip the square along each perpendicular bisector in data coordinates.
function region(centres, j) {
  let polygon = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const [a, b] = centres[j];
  centres.forEach(([u, v], i) => {
    if (i === j) return;
    const side = ([x, y]) => (x - (a + u) / 2) * (u - a) + (y - (b + v) / 2) * (v - b);
    const kept = [];
    polygon.forEach((p, index) => {
      const q = polygon[(index + 1) % polygon.length];
      const s = side(p), t = side(q);
      if (s <= 0) kept.push(p);
      if ((s <= 0) !== (t <= 0)) kept.push(p.map((x, d) => x + (q[d] - x) * s / (s - t)));
    });
    polygon = kept;
  });
  return polygon.map(p => point(p).join(",")).join(" ");
}

function axes(scene) {
  for (let i = 0; i <= 10; i += 2) {
    const [x, y] = point([i, i]);
    line(scene, x, 15, x, 325);
    line(scene, 120, y, 430, y);
    text(scene, x, 340, i, muted, 16);
    text(scene, 106, y, i, muted, 16, "end");
  }
  text(scene, 275, 361, "Variable x", ink, 18);
  text(scene, 65, 170, "Variable y", ink, 18).setAttribute("transform", "rotate(-90 65 170)");
}

function distances(scene, first, moving) {
  const [x, y] = point(sample.values);
  first.centres.forEach((p, j) => {
    const nearest = first.assignment[example] === j;
    const segment = line(scene, x, y, ...point(p), colour(j), nearest ? 5 : 2);
    segment.setAttribute("opacity", nearest ? 1 : .75);
    if (moving) {
      const length = first.distances[example][j] * 31;
      segment.setAttribute("stroke-dasharray", length + " " + length);
      motion(segment, [{strokeDashoffset: length}, {strokeDashoffset: 0}], 510, 420 * j);
    }
  });
}

// A pass changes assignments first, then moves the centres to the new means.
// The static SVG is the completed pass for replay, reverse navigation and reduced motion.
function scatter(scene, fit, step, pass, moving) {
  const {rounds, final} = fit;
  const first = rounds[0];
  const repeat = step === "repeat";
  const stable = step === "stable";
  const grouped = ["assign", "update", "repeat", "stable"].includes(step);
  const current = stable ? final : rounds[pass-1];
  const previous = rounds[pass-2];
  if (stable) {
    final.centres.forEach((c, j) => {
      const area = svg(scene, "polygon", {points:region(final.centres, j), fill:blend(colour(j), 17),
        stroke:colour(j), "stroke-width":1.4, "stroke-opacity":.6, "data-region":j+1});
      if (moving) appear(area, j * 120);
    });
  }
  axes(scene);
  const [x, y] = point(sample.values);
  if (step === "points") {
    line(scene, 120, y, x, y, muted, 2).setAttribute("stroke-dasharray", "5 4");
    line(scene, x, 325, x, y, muted, 2).setAttribute("stroke-dasharray", "5 4");
  }
  if (step === "distances") distances(scene, first, moving);
  samples.forEach(({label, values}, i) => {
    const [cx, cy] = point(values);
    const group = current.assignment[i];
    const dot = svg(scene, "circle", {cx, cy, r:5.7, fill:grouped ? colour(group) : muted,
      stroke:surface, "stroke-width":1, "data-sample":label});
    svg(dot, "title", {}, "Sample " + label + " " + pair(values) + (grouped ? " · Group " + (group + 1) : ""));
    if (moving && step === "points") appear(dot, i * 18);
    if (moving && step === "assign") motion(dot, [{fill:muted}, {fill:colour(group)}], 310, i * 29);
    if (repeat && previous.assignment[i] !== group) {
      dot.setAttribute("data-changed", label);
      if (moving) {
        const ring = svg(scene, "circle", {cx, cy, r:9, stroke:ink, "stroke-width":1.7,
          fill:"none", opacity:0});
        motion(ring, [{opacity:0}, {opacity:1, offset:.2}, {opacity:1, offset:.75}, {opacity:0}],
          1150, 100, "linear");
        motion(dot, [{fill:colour(previous.assignment[i])}, {fill:colour(group)}], 470, 450);
      }
    }
  });
  if (!stable) svg(scene, "circle", {cx:x, cy:y, r:11, fill:"none", stroke:ink, "stroke-width":2.5});
  if (step === "points") return;

  const updating = step === "update" || (repeat && current.changed > 0);
  const means = updating ? current.next : current.centres;
  means.forEach((c, j) => {
    const [cx, cy] = point(c);
    const [x0, y0] = point(current.centres[j]);
    if (updating && Math.hypot(cx-x0, cy-y0) >= 13) {
      const trail = svg(scene, "g", {});
      line(trail, x0, y0, cx, cy, colour(j), 3).setAttribute("stroke-dasharray", "5 3");
      svg(trail, "circle", {cx:x0, cy:y0, r:9, fill:"none", stroke:colour(j), "stroke-width":2});
      if (moving && repeat) appear(trail, moveStart, 400);
    }
  });
  means.forEach((c, j) => {
    const [cx, cy] = point(c);
    const marker = svg(scene, "g", {"data-centre": j+1});
    centre(marker, cx, cy, j);
    if (!moving) return;
    const offset = p => {
      const [a, b] = point(p);
      return {transform:"translate(" + (a - cx) + "px," + (b - cy) + "px)"};
    };
    if (step === "seeds") appear(marker, j * 380);
    if (updating) motion(marker, [offset(current.centres[j]), offset(c)], moveDuration,
      repeat ? moveStart : 300, "ease-in-out");
  });
}

function details(parent, fit, step, pass, moving) {
  const {rounds, seeds, final} = fit;
  const first = rounds[0];
  const winner = first.assignment[example];
  const current = rounds[pass-1];
  const previousGroup = rounds[pass-2]?.assignment[example];
  const group = current.assignment[example];
  const tracking = !current.changed ? "No assignments change. The centres stay fixed." :
    "Sample " + sample.label + (previousGroup === group ? " stays in C" : " moves from C" + (previousGroup + 1) + " to C") +
    (group + 1) + ".";
  const [title, subtitle, headers, caption] = {
    points:["Two measurements", "First six rows", ["Sample", "x", "y"], "The ring marks sample " + sample.label + "."],
    seeds:["Initial centres", "Random sample rows", ["Centre", "Sample", "Coordinates"], "Each number marks the centre of one group."],
    distances:["Sample " + sample.label, "Euclidean distances", ["Centre", "Distance", "Value"], "Centre " + (winner + 1) + " is closest to sample " + sample.label + "."],
    assign:["Group sizes", "First assignment", ["Group", "Number of samples", "Count"], "Each sample belongs to one group."],
    update:["Moving the centres", "First update", ["Centre", "Starting point", "Group mean"], "Only the centres move."],
    repeat:["Tracking each pass", "After update " + pass, ["Pass", "Reassigned", "WSS"], tracking],
    stable:["Final groups", "k = " + k, ["Group", "Samples", "Centre"], "Change k to compare the partitions."]
  }[step];
  const summary = {
    points: "Sample " + sample.label + " has coordinates " + pair(sample.values),
    seeds: "Selected rows " + seeds.map(i => samples[i].label).join(", "),
    distances: "Distances in centre order " + first.distances[example].map(d => fmt(d)).join(", "),
    assign: "Samples per group " + first.counts.join(", "),
    update: "New centres " + first.next.map(pair).join(", "),
    repeat: "Samples reassigned after pass one " + rounds.slice(1, pass).map(r => r.changed).join(", "),
    stable: "Samples per group " + final.counts.join(", ")
  }[step];
  const scene = chart(parent, title, subtitle, 550, 375, summary + ". " + caption);
  const x = [70, 235, 425];
  const bars = step === "distances" || step === "assign";
  if (bars) { x[1] = 285; x[2] = 483; }
  headers.forEach((s, i) => text(scene, x[i], 32, s, muted, 19));
  line(scene, 14, 58, 536, 58);
  const n = step === "points" ? 6 : step === "repeat" ? pass : k;
  const slots = step === "repeat" ? rounds.length : n;
  for (let j = 0; j < n; j++) {
    const row = svg(scene, "g", {"data-row": j+1});
    const y = 62 + 254 * (j+.5) / slots;
    const value = (col, s, weight = 600) => text(row, x[col], y, s, ink, 21, "middle", weight);
    const focus = (step === "points" && j === example) || (step === "distances" && j === winner)
      || (step === "repeat" && j === n - 1);
    if (focus || j % 2 === 0) rect(row, 14, y - 20, 522, 40, blend(focus ? teal : muted, focus ? 15 : 5), 4);
    if (step === "points") {
      value(0, samples[j].label, focus ? 800 : 600);
      samples[j].values.forEach((v, i) => value(i + 1, fmt(v)));
      if (moving) appear(row, j * 135);
    } else if (step === "repeat") {
      value(0, j+1);
      value(1, j ? rounds[j].changed : "First assignment");
      const wss = value(2, fmt(rounds[j].wss), 750);
      if (moving && focus) {
        appear(row, 520, 360);
        appear(wss, current.changed ? moveStart + moveDuration - 200 : 900, 380);
      }
    } else {
      centre(row, x[0], y, j);
      if (step === "seeds") {
        value(1, samples[seeds[j]].label);
        value(2, pair(first.centres[j]));
        if (moving) appear(row, j * 380);
      } else if (bars) {
        const distance = step === "distances";
        const values = distance ? first.distances[example] : first.counts;
        const width = 300 * values[j] / Math.max(...values);
        const bar = rect(row, x[1]-150, y - 9, width, 18, colour(j), 4);
        value(2, distance ? fmt(values[j]) : values[j], 750);
        if (moving) {
          const delay = distance ? j * 420 : 0;
          bar.style.transformOrigin = (x[1] - 150) + "px 0";
          motion(bar, [{transform:"scaleX(0)"}, {transform:"scaleX(1)"}], distance ? 510 : 1750, delay);
          if (distance) appear(row, delay, 260);
        }
      } else if (step === "update") {
        value(1, pair(first.centres[j]));
        text(row, 325, y, "→", muted, 21);
        const result = value(2, pair(first.next[j]), 750);
        if (moving) appear(result, 1170);
      } else {
        value(1, final.counts[j]);
        value(2, pair(final.centres[j]));
        if (moving) appear(row, j * 120);
      }
    }
  }
  const note = text(scene, 275, 345, caption, ink, 19);
  if (moving && step === "distances") appear(note, k * 420 + 100);
  if (moving && step === "repeat") appear(note, 900);
}

export function drawScatter(host, entry, moving) {
  const pass = entry.stepKey.startsWith("pass") ? Number(entry.stepKey.slice(4)) : 1;
  const step = pass > 1 ? "repeat" : entry.stepKey;
  const fit = scatterFit(k);
  const first = fit.rounds[0];
  const panels = element(host, "div", "walk-panels");
  const scene = chart(panels, samples.length + " samples", "Clusters k ", 510, 375,
    "Two variables on the same scale. " + (step === "points" ? "The ring marks sample " + sample.label + "." :
      "The numbers identify the " + k + " group centres."));
  // Keep the choice across steps, redraws and replays without changing the slide URL.
  const select = element(panels.querySelector(".walk-heading span"), "select", "scatter-k");
  select.setAttribute("aria-label", "Number of clusters");
  select.style.padding = "0 .35em";
  for (let n = 2; n <= 6; n++) element(select, "option", "", n).value = n;
  select.value = k;
  select.addEventListener("change", () => {
    k = Number(select.value);
    host.replaceChildren();
    drawScatter(host, entry, !matchMedia("(prefers-reduced-motion: reduce)").matches);
  });
  scatter(scene, fit, step, pass, moving);
  details(panels, fit, step, pass, moving);
  const j = first.assignment[example];
  const [label, equation] = step === "repeat" ? [
    fit.rounds[pass-1].changed ? "Reassign, then update" : "Convergence",
    "\\mathrm{WSS}:\\; " + fmt(fit.rounds[pass-2].wss) + "\\to " + fmt(fit.rounds[pass-1].wss)
  ] : {
    points:["Read one row as a point", "(x,y)\\approx " + pair(sample.values)],
    seeds:["Choose k distinct rows", "k=" + k + "\\qquad C_1\\approx " + pair(first.centres[0])],
    distances:["Measure the straight-line distances", "d(S_{" + sample.label + "}, C_{" + (j + 1) + "})\\approx " + fmt(first.distances[example][j])],
    assign:["Group samples by their nearest centre", "\\sum_{j=1}^{" + k + "} n_j=" + samples.length],
    update:["Average each variable within each group", "C_j\\leftarrow (\\bar x_j,\\bar y_j)"],
    stable:["One region per centre", "k=" + k + "\\qquad\\mathrm{WSS}\\approx " + fmt(fit.final.wss)]
  }[step];
  explain(host, entry, label, equation);
}
