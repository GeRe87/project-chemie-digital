import {minkowski} from "./hca.js";
import {center, cosineDistance, covariance, distanceRows, mahalanobis} from "./distances.js";

// The same viewBox and graph colours are used for geometry and measured profiles.
const ink = "var(--pcd-chart-text)";
const grid = "var(--pcd-chart-grid)";
const axis = "var(--pcd-chart-axis)";
const red = "var(--lecture-brick)";
const teal = "var(--lecture-teal)";
const gold = "var(--lecture-cream)";
const surface = "var(--pcd-chart-surface)";
const palette = [ink, teal, red];
const num = (x, places = 2) => Number(x.toFixed(places)).toString();
const rad = degrees => degrees * Math.PI / 180;
const offset = ([x, y], r, angle) => [x + r * Math.cos(rad(angle)), y - r * Math.sin(rad(angle))];

export function svgElement(parent, tag, attributes, value) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, val] of Object.entries(attributes)) element.setAttribute(key, val);
  if (value !== undefined) element.textContent = value;
  parent.append(element);
  return element;
}

function label(svg, x, y, value, color = ink, size = 21, align = "middle", weight = 600) {
  return svgElement(svg, "text", {
    x, y, fill: color, "text-anchor": align,
    "font-size": size, "font-weight": weight
  }, value);
}

function line(svg, points, stroke = axis, width = 2, dash = "") {
  return svgElement(svg, "polyline", {
    points: points.join(" "), stroke, "stroke-width": width,
    "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": dash || "none", fill: "none"
  });
}

function dot(svg, [cx, cy], color, r = 8) {
  return svgElement(svg, "circle", {cx, cy, r, fill: color, stroke: surface, "stroke-width": 2});
}

function arrow(svg, from, to, color, width = 5) {
  const angle = Math.atan2(from[1] - to[1], to[0] - from[0]) * 180 / Math.PI;
  const tip = offset(to, -4 * width, angle);
  line(svg, [from, tip], color, width);
  const corners = [to, offset(tip, width * 1.65, angle + 90), offset(tip, width * 1.65, angle - 90)];
  svgElement(svg, "polygon", {points: corners.join(" "), fill: color});
}

function legend(svg, x, y, items) {
  for (const [name, color, width, dash] of items) {
    line(svg, [[x, y], [x + 34, y]], color, 5, dash);
    label(svg, x + 44, y + 7, name, color, 20, "start");
    x += width;
  }
}

// A diagram always has an accessible description, even when a curve changes.
function graphic(panel, description) {
  const figure = document.createElement("figure");
  figure.className = "figure";
  panel.append(figure);
  return svgElement(figure, "svg", {
    class: "distance-graphic", role: "img",
    viewBox: "0 0 740 460", "aria-label": description
  });
}

function switches(panel, name, items, initial, draw) {
  const group = document.createElement("div");
  group.className = "controls distance-switches";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", name);
  panel.prepend(group);
  const select = i => {
    Array.from(group.children).forEach((el, k) => el.setAttribute("aria-pressed", String(k === i)));
    draw(i);
  };
  items.forEach((text, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", () => select(i));
    group.append(button);
  });
  select(initial);
}

function streets(panel) {
  const svg = graphic(panel, "A street grid with two shortest paths from A to B and one longer detour.");
  const status = panel.querySelector(".announce");
  const explanation = status.textContent;
  const street = ([x, y]) => [115 + x * 112, 355 - y * 88];
  const colors = [teal, red, gold];
  // Every block counts as one step, whatever its printed width.
  for (let i = -1; i < 5; i++) {
    for (let j = -1; j < 4; j++) {
      const [x, y] = street([i, j + 1]);
      const park = (i === 2 && j === 1) || (i === -1 && j === 2);
      const block = svgElement(svg, "g", {transform: "translate(" + (x + 12) + " " + (y + 12) + ")"});
      svgElement(block, "rect", {
        width: 88, height: 64, rx: 5, fill: park ? teal : axis,
        "fill-opacity": .13, stroke: park ? teal : grid
      });
      if (park) {
        line(block, [[0, 52], [41, 27], [88, 30]], surface, 5);
        for (const [cx, cy] of [[15, 14], [32, 11], [71, 14], [54, 48], [73, 45]]) {
          svgElement(block, "circle", {cx, cy, r: 8, fill: teal, opacity: .56});
        }
      } else {
        const split = 30 + 7 * ((i + j + 2) % 4);
        for (const [bx, by, w, h] of [[6, 6, split - 9, 52], [split + 3, 6, 79 - split, 21], [split + 3, 33, 79 - split, 25]]) {
          svgElement(block, "rect", {x: bx, y: by, width: w, height: h, fill: axis, opacity: .24, rx: 2});
        }
      }
    }
  }
  svgElement(svg, "path", {d: "M683 0H740V460H667Q700 323 683 240T683 0", fill: teal, "fill-opacity": .28});
  const river = label(svg, 712, 230, "East River", teal, 18);
  river.setAttribute("transform", "rotate(-90 712 230)");
  const routes = [
    [[0, 0], [4, 0], [4, 3]],
    [[0, 0], [0, 1], [1, 1], [1, 2], [3, 2], [3, 3], [4, 3]],
    [[0, 0], [1, 0], [1, 1], [0, 1], [0, 2], [4, 2], [4, 3]],
  ];
  const layer = svgElement(svg, "g", {});
  switches(panel, "Street routes", ["Two shortest routes", "Route 1", "Route 2", "Detour"], 0, selected => {
    layer.replaceChildren();
    for (const i of selected === 0 ? [0, 1] : [selected - 1]) {
      const coords = routes[i].map(street);
      line(layer, coords, colors[i], 7, i === 1 ? "14 9" : "");
      for (let k = 1; k < coords.length; k++) {
        const start = coords[k - 1], end = coords[k];
        const mid = start.map((v, j) => v + .6 * (end[j] - v));
        arrow(layer, start.map((v, j) => v + .34 * (end[j] - v)), mid, colors[i], 4.5);
      }
    }
    for (const [name, coords] of [["A", [0, 0]], ["B", [4, 3]]]) {
      const [x, y] = street(coords);
      dot(layer, [x, y], ink, 19);
      label(layer, x, y + 8, name, surface, 23);
    }
    svgElement(layer, "rect", {x: 119, y: 378, width: 437, height: 48, rx: 5, fill: surface});
    const result = selected === 3 ? "5 east + 1 west + 3 north = 9 blocks" : "4 east + 3 north = 7 blocks";
    label(layer, 337, 410, result, ink, 23);
    status.textContent = selected === 3
      ? "The detour takes 9 blocks. The shortest route still takes 7, so the Manhattan distance stays at 7."
      : explanation;
    svg.setAttribute("aria-label", result + ". The minimum is seven blocks.");
  });
}

function pythagoras(panel) {
  const svg = graphic(panel, "A right triangle with sides 4 and 3. The areas of their squares, 16 and 9, add to 25 on the hypotenuse.");
  const a = [208, 262], corner = [368, 262], b = [368, 142];
  for (const [points, color, area, x, y] of [
    [[a, corner, [368, 422], [208, 422]], red, "4² = 16", 288, 350],
    [[corner, b, [488, 142], [488, 262]], gold, "3² = 9", 428, 211],
    [[a, b, [248, -18], [88, 102]], teal, "5² = 25", 228, 130],
  ]) {
    const square = svgElement(svg, "g", {transform: "translate(-30 28)"});
    svgElement(square, "polygon", {points: points.join(" "), stroke: color, fill: color, "fill-opacity": .15, "stroke-width": 3});
    const n = Math.round(Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]) / 40);
    for (let i = 1; i < n; i++) {
      const between = (p, q) => points[p].map((v, j) => v + (points[q][j] - v) * i / n);
      line(square, [between(0, 1), between(3, 2)], color, 1).setAttribute("opacity", ".45");
      line(square, [between(0, 3), between(1, 2)], color, 1).setAttribute("opacity", ".45");
    }
    label(square, x, y, area, color, 24).setAttribute("class", "outlined");
  }
  const triangle = svgElement(svg, "g", {transform: "translate(-30 28)"});
  line(triangle, [a, corner], red, 5);
  line(triangle, [corner, b], gold, 5);
  line(triangle, [a, b], teal, 6);
  line(triangle, [[350, 262], [350, 244], [368, 244]], ink, 2.5);
  dot(triangle, a, ink); dot(triangle, b, ink);
  label(triangle, 186, 289, "A", ink, 25); label(triangle, 382, 126, "B", ink, 25);
  label(svg, 589, 196, "16 + 9 = 25", ink, 29);
  line(svg, [[501, 218], [677, 218]], grid, 2);
  label(svg, 589, 265, "c = √25 = 5", teal, 29);
}

function contours(panel) {
  const svg = graphic(panel, "Unit distance from the origin forms a diamond for p = 1, a circle for p = 2 and a rounded square for p = 3.");
  const mid = [266, 227], r = 185;
  for (const [p, color, dash] of [[3, gold, "10 6"], [2, teal, ""], [1, red, "4 6"]]) {
    const pts = Array.from({length: 361}, (_, i) => {
      const x = Math.cos(rad(i)), y = Math.sin(rad(i));
      const d = minkowski([0, 0], [x, y], p);
      return [mid[0] + r * x / d, mid[1] + r * y / d];
    });
    line(svg, pts, color, 4.5, dash);
  }
  line(svg, [[42, 227], [490, 227]], axis, 2);
  line(svg, [[266, 12], [266, 442]], axis, 2);
  dot(svg, mid, ink, 6);
  for (const [x, y, num] of [[69, 254, "−1"], [466, 254, "1"], [247, 31, "1"], [242, 438, "−1"]]) label(svg, x, y, num, axis, 19);
  for (const [i, [name, color, dash]] of [["Manhattan", red, "4 6"], ["Euclidean", teal, ""], ["Minkowski", gold, "10 6"]].entries()) {
    const y = 120 + i * 102;
    line(svg, [[512, y], [553, y]], color, 5, dash);
    label(svg, 568, y + 7, "p = " + (i + 1), color, 24, "start");
    label(svg, 512, y + 39, name, ink, 22, "start");
  }
}

// Map the points at the same scale on both axes. The constant third signal
// cancels out in the differences, but stays in all vector computations.
function samplePaths(panel, values, manhattan) {
  const svg = graphic(panel, "Horizontal and vertical readings of A, B and C. The third reading is 4 for each sample.");
  const pos = ([u, v]) => [119 + 66 * u, 394 - 66 * v];
  for (let i = 0; i <= 7; i++) {
    line(svg, [pos([i, 0]), pos([i, 5.5])], i ? grid : axis);
    label(svg, pos([i, 0])[0], 421, i, axis, 17);
  }
  for (let i = 0; i <= 5; i++) {
    line(svg, [pos([0, i]), pos([7.5, i])], i ? grid : axis);
    label(svg, 97, pos([0, i])[1] + 6, i, axis, 17);
  }
  label(svg, 118, 22, "Channel 2", axis, 19, "start");
  label(svg, 365, 451, "Channel 1", axis, 19);
  const [a, b, c] = values.map(pos);
  line(svg, [a, [a[0], b[1]], b], manhattan ? teal : axis, manhattan ? 5 : 2, manhattan ? "" : "6 6");
  if (!manhattan) {
    line(svg, [a, b], teal, 5);
    line(svg, [[a[0] + 16, b[1]], [a[0] + 16, b[1] + 16], [a[0], b[1] + 16]], axis, 2);
    const diagonal = label(svg, 352, 226, "√32 ≈ 5.66", teal, 23);
    diagonal.setAttribute("transform", "rotate(-45 352 226)");
    diagonal.setAttribute("class", "outlined");
  }
  line(svg, [a, c], red, 5);
  for (const [x, y, t, color] of [[157, 203, "4", teal], [317, 50, "4", teal], [385, 360, "6", red]]) {
    label(svg, x, y, t, color, 24).setAttribute("class", "outlined");
  }
  for (const [pt, t, color, offset] of [[a, "A", ink, -29], [b, "B", teal, 28], [c, "C", red, 28]]) {
    dot(svg, pt, color, 10);
    label(svg, pt[0] + offset, pt[1] - 11, t, color, 26).setAttribute("class", "outlined");
  }
}

function exponents(panel, [a, b, c]) {
  const svg = graphic(panel, "Distances from A as the exponent increases. A–B decreases while A–C stays at 6.");
  const controls = document.createElement("label");
  controls.className = "controls power-control";
  const slider = document.createElement("input");
  Object.assign(slider, {type: "range", min: "1", max: "5", step: "0.1", value: "3"});
  const result = document.createElement("output");
  controls.append("Exponent p", slider, result);
  panel.prepend(controls);
  const x = p => 70 + (p - 1) * 150, y = d => 370 - (d - 4) * 70;
  const ab = p => minkowski(a, b, p), ac = p => minkowski(a, c, p);
  for (let i = 4; i <= 8; i++) {
    line(svg, [[70, y(i)], [670, y(i)]], grid, 1.5);
    label(svg, 46, y(i) + 6, i, axis, 19);
  }
  for (let i = 1; i <= 5; i++) {
    line(svg, [[x(i), 90], [x(i), 370]], grid, 1.5);
    label(svg, x(i), 401, i, axis, 19);
  }
  label(svg, 370, 441, "Exponent p", axis, 20);
  label(svg, 70, 44, "Distance from A", axis, 21, "start");
  legend(svg, 426, 37, [["A–B", teal, 138], ["A–C", red, 100, "10 5"]]);
  for (const [value, color, dash] of [[ab, teal, ""], [ac, red, "10 5"]]) {
    line(svg, Array.from({length: 201}, (_, i) => [x(1 + i / 50), y(value(1 + i / 50))]), color, 5, dash);
  }
  const cross = Math.log(2) / Math.log(1.5);
  dot(svg, [x(cross), y(ac(cross))], ink, 7);
  line(svg, [[x(cross) - 4, y(6) + 8], [x(cross) - 18, y(6) + 72]], axis);
  const layer = svgElement(svg, "g", {});
  label(svg, x(cross), y(6) + 101, "Tie at p ≈ " + num(cross), ink, 20).setAttribute("class", "outlined");
  slider.oninput = () => {
    layer.replaceChildren();
    const p = Number(slider.value);
    result.textContent = p.toFixed(1);
    line(layer, [[x(p), 80], [x(p), 370]], axis, 2, "4 6");
    for (const [value, color] of [[ab, teal], [ac, red]]) dot(layer, [x(p), y(value(p))], color, 9);
    const side = p > 4.5 ? -1 : 1;
    label(layer, x(p) + 18 * side, y(ab(p)) + (p < cross ? -15 : 30), num(ab(p)), teal, 23, side > 0 ? "start" : "end").setAttribute("class", "outlined");
    label(layer, x(p) + 18 * side, y(ac(p)) + (p < cross ? 32 : -15), "6", red, 23, side > 0 ? "start" : "end").setAttribute("class", "outlined");
    const nearer = ab(p) < ac(p) ? "B" : "C";
    slider.setAttribute("aria-valuetext", p + ". A to B " + num(ab(p)) + ", A to C 6. " + nearer + " is closer.");
    panel.querySelector(".announce").textContent = "A–B = " + num(ab(p)) + " and A–C = 6. " + nearer + " is closer to A.";
  };
  slider.oninput();
}

function angleArc(svg, origin, radius, degrees, shade) {
  const pts = Array.from({length: 61}, (_, i) => offset(origin, radius, degrees * i / 60));
  svgElement(svg, "polygon", {points: [origin, ...pts].join(" "), fill: shade, "fill-opacity": .11});
  line(svg, pts, shade, 2.5);
}

function cosineRule(panel) {
  const svg = graphic(panel, "The angle of two vectors determines cosine distance.");
  switches(panel, "Vector angle", ["Same direction", "45° apart", "At right angles"], 1, i => {
    const angle = i * 45, origin = [170, 366];
    svg.replaceChildren();
    const y = offset(origin, 298, angle);
    if (angle) {
      angleArc(svg, origin, 98, angle, gold);
      label(svg, ...offset(origin, 142, angle / 2), angle + "°", gold, 25);
    }
    const distance = num(1 - Math.cos(rad(angle)), 3);
    arrow(svg, origin, offset(origin, 424, 0), red, 5);
    arrow(svg, origin, y, teal, 5);
    dot(svg, origin, ink, 7);
    label(svg, 146, 397, "0", ink, 22);
    label(svg, 603, 397, "x", red, 28);
    label(svg, y[0] + (angle ? 12 : 0), y[1] - 16, "y", teal, 28);
    label(svg, 565, 100, "cos θ = " + num(Math.cos(rad(angle)), 3), ink, 23);
    label(svg, 565, 143, "d = " + distance, teal, 29);
    svg.setAttribute("aria-label", angle + " degrees apart. Cosine distance " + distance + ".");
  });
}

function cosinePairs(panel, [a, b, c]) {
  const svg = graphic(panel, "Cosine compares two angles from A. Both pairs are drawn using unit vectors in their own plane.");
  [b, c].forEach((value, i) => {
    const ox = 64 + 354 * i, origin = [ox, 313];
    const distance = cosineDistance(a, value);
    const angle = Math.acos(1 - distance) * 180 / Math.PI;
    const name = i ? "C" : "B", color = i ? red : teal;
    label(svg, ox + 121, 55, "A–" + name, color, 28);
    angleArc(svg, origin, 76, angle, color);
    arrow(svg, origin, offset(origin, 244, 0), ink, 4.5);
    arrow(svg, origin, offset(origin, 244, angle), color, 4.5);
    dot(svg, origin, ink, 6);
    label(svg, ox + 245, 344, "A", ink, 24);
    const tip = offset(origin, 244, angle);
    label(svg, tip[0] + 16, tip[1] - 9, name, color, 24);
    label(svg, ...offset(origin, 140, angle / 2), angle.toFixed(1) + "°", color, 22);
    label(svg, ox + 121, 404, "d = " + num(distance, 3), color, 26);
  });
  line(svg, [[370, 32], [370, 424]], grid, 2);
}

function traces(panel, values, rule, intro) {
  const svg = graphic(panel, "Signal profiles at successive wavelength channels.");
  const base = rule ? [[1, 3, 2, 4], [4, 6, 5, 7]] : values;
  function show(centred) {
    svg.replaceChildren();
    const data = centred ? base.map(center) : base;
    const n = data[0].length;
    const x = i => 109 + i * 504 / (n - 1), y = v => centred ? 232 - 49 * v : 385 - 42 * v;
    const ticks = centred ? [-3, -2, -1, 0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6, 7];
    for (const v of ticks) {
      line(svg, [[85, y(v)], [654, y(v)]], v === 0 ? axis : grid, v === 0 ? 2 : 1.5);
      label(svg, 61, y(v) + 6, v, axis, 18);
    }
    for (let i = 0; i < n; i++)label(svg, x(i), 416, i + 1, axis, 19);
    label(svg, 366, 448, "Wavelength channel", axis, 20);
    label(svg, 70, 40, centred ? "Signal minus profile mean" : "Signal (a.u.)", ink, 20, "start");
    legend(svg, rule ? 458 : 405, 34, data.map((_, i) => [rule ? ["x", "y"][i] : "ABC"[i], palette[i], 102, i === 1 ? "10 7" : ""]));
    data.forEach((row, i) => {
      const points = row.map((v, j) => [x(j), y(v)]);
      line(svg, points, palette[i], i === 0 ? 6 : 4, i === 1 ? "10 7" : "");
      for (const pt of points) dot(svg, pt, palette[i], i === 0 ? 11 : i === 1 ? 8 : 6);
    });
    svg.setAttribute("aria-label", (centred ? "Mean-centred" : "Raw") + " signals. " + data.map((v, i) =>
      (rule ? "xy" : "ABC")[i] + " " + v.map(q => num(q)).join(", ")).join(". "));
    if (!intro) panel.querySelector(".announce").textContent = rule ?
      (centred ? "Both traces now coincide. The correlation is +1." : "Every reading of y is 3 units above x.") :
      (centred ? "A and B point in opposite directions. A and C are uncorrelated." : "Before centring, all three profiles share the same final reading of 4.");
  }
  if (intro) show(false);
  else switches(panel, "Show profiles", ["Raw signals", "Subtract each mean"], rule ? 0 : 1, show);
}

function ellipses(panel, profiles, matrix, rule) {
  const svg = graphic(panel, rule
    ? "Two steps with the same Euclidean length along the long and short axes of the covariance ellipse."
    : "Mahalanobis contours centred on A. B lies at distance 2, while C lies outside that ellipse.");
  const [a, b, c] = rule ? [[0, 0, 0], [2, 2, 0], [2, -2, 0]] : profiles;
  const ab = mahalanobis(a, b, matrix), ac = mahalanobis(a, c, matrix);
  const x = 246, y = 228, scale = rule ? 44 : 27;
  // This reference has equal marginal variances and a positive covariance.
  // Its unit-ellipse semiaxes are the square roots of the two eigenvalues.
  const [variance, cross] = matrix[0];
  const major = scale * Math.sqrt(variance + cross), minor = scale * Math.sqrt(variance - cross);
  for (const [d, color] of [[ac, red], [ab, teal]]) {
    svgElement(svg, "ellipse", {
      cx: x, cy: y, rx: major * d, ry: minor * d, transform: "rotate(-45 " + x + " " + y + ")",
      stroke: color, "stroke-width": 3.5, fill: color, "fill-opacity": .08
    });
  }
  line(svg, [[x - 204, y], [x + 204, y]], grid, 1.8);
  line(svg, [[x, y - 206], [x, y + 206]], grid, 1.8);
  label(svg, x - 14, 31, "Channel 2", axis, 18, "end");
  label(svg, x + 192, y - 10, "Channel 1", axis, 18, "start");
  for (const [angle, r] of [[45, major], [135, minor]]) {
    line(svg, [offset([x, y], -r * ac, angle), offset([x, y], r * ac, angle)], axis, 1.8, "6 6");
  }
  for (const [k, v] of [b, c].entries()) {
    const color = k === 0 ? teal : red;
    const dest = [x + scale * (v[0] - a[0]), y - scale * (v[1] - a[1])];
    const name = rule ? "PQ"[k] : "BC"[k];
    arrow(svg, [x, y], dest, color, 4);
    dot(svg, dest, color, 7);
    label(svg, dest[0] + 17, dest[1] + (k ? 23 : -12), name, color, 25).setAttribute("class", "outlined");
    const yy = 155 + k * 133;
    label(svg, 591, yy, "A–" + name, color, 25);
    label(svg, 591, yy + 40, "d = " + num(k === 0 ? ab : ac, 3), color, 30);
  }
  dot(svg, [x, y], ink, 8);
  label(svg, x - 24, y - 6, "A", ink, 24).setAttribute("class", "outlined");
}

function addRow(table, name, cells) {
  const row = table.tBodies[0].insertRow();
  const header = document.createElement("th");
  header.scope = "row";
  header.textContent = name;
  row.append(header);
  for (const value of cells) row.insertCell().textContent = value;
  return row;
}

const names = {
  manhattan: "Manhattan", euclidean: "Euclidean", minkowski: "Minkowski (p = 3)",
  cosine: "Cosine (1 − cos θ)", pearson: "Pearson (1 − r)", mahalanobis: "Mahalanobis"
};

function comparison(panel, rows, water, table) {
  const caption = water ? "2/2   Water samples" : "1/2   Signal profiles";
  const results = table(caption, ["Distance rule", "A–B", "A–C", "Closer to A"]);
  results.classList.add("distance-results");
  for (const {key, ab, ac} of rows) {
    const closer = ab < ac ? "B" : ab > ac ? "C" : "Tie";
    const row = addRow(results, names[key], [num(ab, 3), num(ac, 3), closer]);
    row.dataset.measure = key;
    if (ab !== ac) row.cells[ab < ac ? 1 : 2].classList.add("minimum");
  }
  panel.append(results);
}

// The lecture data are authored once in TriG. The chart and the final rows
// always read the same three vectors, including their third channel.
export function distanceFigure(entry, panel, notes, lecture, secondStage, table, writeMath) {
  const type = entry.visual;
  const water = type === "distance-comparison" && secondStage;
  const samples = water ? lecture.water : lecture.signals;
  const values = samples.map(s => s.values.slice(0, 3));
  const matrix = water ? covariance(values) : lecture.referenceCovariance;
  const profiles = values.slice(0, 3);
  const worked = !type.endsWith("-rule");
  if (worked) {
    const source = table(water ? "Concentrations (mg/L)" : "Signal by channel (a.u.)",
      water ? ["Sample", "NO₃⁻", "Cl⁻", "SO₄²⁻"] : ["Sample", "1", "2", "3"]);
    source.classList.add("signal-table");
    profiles.forEach((v, i) => addRow(source, samples[i].label, v));
    notes.append(source);
  }
  if (type === "distance-comparison") {
    comparison(panel, distanceRows(profiles, matrix), water, table);
    return;
  }
  const status = document.createElement("div");
  status.setAttribute("class", "announce");
  status.setAttribute("aria-live", "polite");
  panel.append(status);
  if (entry.takeaway) writeMath(status, entry.takeaway);
  switch (type) {
    case "metrics": traces(panel, profiles, false, true); break;
    case "manhattan-rule": streets(panel); break;
    case "euclidean-rule": pythagoras(panel); break;
    case "manhattan": case "euclidean": samplePaths(panel, profiles, type === "manhattan"); break;
    case "minkowski-rule": contours(panel); break;
    case "minkowski": exponents(panel, profiles); break;
    case "cosine-rule": cosineRule(panel); break;
    case "cosine": cosinePairs(panel, profiles); break;
    case "pearson-rule": case "profiles": traces(panel, profiles, type === "pearson-rule", false); break;
    case "mahalanobis-rule": case "mahalanobis": ellipses(panel, profiles, matrix, type === "mahalanobis-rule"); break;
    default: throw new Error("Missing distance graphic for " + type);
  }
  if (status.childNodes.length) panel.append(status);
  else status.remove();
}
