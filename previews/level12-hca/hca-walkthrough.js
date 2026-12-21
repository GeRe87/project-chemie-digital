import katex from "./katex/katex.mjs";
import { hierarchy, cutTree } from "./hca.js";
import { svgElement as svg } from "./distance-figures.js";

const ink = "var(--pcd-foreground)";
const accent = "var(--pcd-accent)";
const teal = "var(--lecture-teal)";
const brick = "var(--lecture-brick)";
const muted = "var(--pcd-chart-axis)";
const grid = "var(--pcd-border)";
const surface = "var(--pcd-surface-strong)";
const tint = (color, amount) => "color-mix(in srgb, " + color + " " + amount + "%, " + surface + ")";
const fmt = value => value == null ? "0" : value.toFixed(2);
const ease = "cubic-bezier(.22,.72,.24,1)";

function html(parent, tag, css, text) {
  const item = document.createElement(tag);
  item.className = css;
  if (text !== undefined) item.textContent = text;
  parent.append(item);
  return item;
}

function control(parent, name, handler) {
  const item = html(parent, "button", "walk-control", name);
  item.type = "button";
  item.addEventListener("click", handler);
  return item;
}

function motion(el, frames, duration, delay = 0, easing = ease) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.animate(frames, {duration, delay, easing, fill: "backwards"});
}

function appear(el, delay = 0, duration = 350) {
  motion(el, [{opacity: 0}, {opacity: 1}], duration, delay);
}

function text(parent, x, y, value, fill = ink, size = 22, weight = 600, anchor = "middle") {
  return svg(parent, "text", {x, y, fill, "font-size": size, "font-weight": weight,
    "text-anchor": anchor, "dominant-baseline": "central"}, value);
}

function card(parent, heading, detail, name) {
  const box = html(parent, "section", "walk-card " + name);
  const title = html(box, "h2", "walk-heading", heading);
  html(title, "span", "", detail);
  const frame = html(box, "div", "walk-frame");
  return svg(frame, "svg", {viewBox: "0 0 560 354", role: "img", "aria-label": heading + ", " + detail});
}

function tile(parent, x, y, w, h, value, background, color, size, weight = 650) {
  const group = svg(parent, "g", {});
  svg(group, "rect", {x: x + 2, y: y + 2, width: w - 4, height: h - 4, rx: 5, fill: background});
  if (value !== "") text(group, x + w / 2, y + h / 2, value, color, size, weight);
  return group;
}

function dataView(parent, samples, pair, progress, animate) {
  const scene = card(parent, "Data matrix", "mg/L", "walk-data");
  scene.setAttribute("aria-label", "Nitrate and chloride in mg/L. " +
    samples.map(s => s.label + " " + s.values.join(", ")).join(". "));
  const cols = [12, 144, 342, 548];
  for (const [j, title] of ["Sample", "Nitrate", "Chloride"].entries()) {
    tile(scene, cols[j], 12, cols[j + 1] - cols[j], 54, title, tint(accent, 15), ink, 21);
  }
  samples.forEach(({label, values}, i) => {
    const active = pair.includes(label);
    const group = svg(scene, "g", {"data-row": label});
    [label, ...values].forEach((value, j) => {
      const bg = active ? tint(teal, j ? 25 : 39) : tint(ink, j ? 4 : 9);
      tile(group, cols[j], 66 + 61 * i, cols[j + 1] - cols[j], 61, value, bg, ink, 24, active ? 800 : 550);
    });
    if (active) {
      svg(group, "rect", {x: 14, y: 68 + 61 * i, width: 532, height: 57, rx: 5,
        fill: "none", stroke: teal, "stroke-width": 2.5});
      if (animate) motion(group, [{opacity: .45}, {opacity: 1}], 420, pair.indexOf(label) * 130);
    }
  });
  const count = samples.length * (samples.length - 1) / 2;
  for (let i = 0; i < count; i++) {
    svg(scene, "rect", {x: 16 + i * 48, y: 328, width: 42, height: 7, rx: 3, fill: i < progress ? teal : grid});
  }
  text(scene, 539, 330, progress + " of " + count + " pairs", muted, 18, 650, "end");
}

function geometry(groups) {
  const n = groups.length;
  const w = [0, 152, 146, 128, 107][n];
  const h = [0, 94, 86, 77, 66][n];
  const pos = label => label ? groups.findIndex(g => g.label === label) + 1 : 0;
  return (a, b) => ({
    x: 280 + (pos(b) - (n + 1) / 2) * w,
    y: 177 + (pos(a) - (n + 1) / 2) * h, w, h,
  });
}

function cells(stage, callback) {
  const labels = ["", ...stage.groups.map(g => g.label)];
  const rect = geometry(stage.groups);
  labels.forEach((a, i) => labels.forEach((b, j) => {
    const value = !a || !b ? a || b || "d" : fmt(stage.matrix[i - 1][j - 1]);
    callback({a, b, i, j, value, ...rect(a, b)});
  }));
}

function matrixView(parent, state, animate) {
  const {stage, previous, mode, pair, filled, focus} = state;
  const n = stage.groups.length;
  const scene = card(parent, "Distance matrix", n + " × " + n + "  ·  mg/L", "walk-matrix");
  const joined = stage.created?.label;
  const reducing = mode === "reduce" && animate;
  const removed = reducing ? [previous.next.node.left.label, previous.next.node.right.label] : [];
  const previousRect = reducing && geometry(previous.groups);
  // Keep the old axes until their two rows and columns have visibly collapsed.
  if (reducing) {
    const old = svg(scene, "g", {"aria-hidden": "true"});
    cells(previous, ({a, b, x, y, w, h, value}) => {
      if (!removed.includes(a) && !removed.includes(b)) return;
      const item = tile(old, x, y, w, h, value, tint(brick, 25), ink, 22);
      item.style.transformOrigin = (x + w / 2) + "px " + (y + h / 2) + "px";
      item.setAttribute("opacity", "0");
      motion(item, [{opacity: 1, transform: "scale(1)"}, {opacity: .8, offset: .45},
        {opacity: 0, transform: "scale(" + (removed.includes(b) ? ".05" : "1") + "," +
          (removed.includes(a) ? ".05" : "1") + ")"}], 720);
    });
  }
  const descriptions = [];
  let scan = 0;
  const reveal = mode === "find" ? n * (n - 1) * 86 + 140 : 0;
  cells(stage, ({a, b, i, j, value, x, y, w, h}) => {
    const header = !a || !b;
    const diagonal = !header && a === b;
    const key = i < j ? a + b : b + a;
    const blank = filled && !header && !diagonal && !filled.has(key);
    const fresh = mode === "reduce" && (a === joined || b === joined);
    const active = !header && !diagonal && (mode === "pair" ? key === pair.join("") :
      mode === "mean" ? (a === focus && pair.includes(b)) || (b === focus && pair.includes(a)) :
      ["find", "bridge"].includes(mode) && pair.includes(a) && pair.includes(b));
    const highlight = mode === "mean" ? brick : teal;
    const base = header ? tint(accent, 16) : diagonal ? tint(ink, 10) : tint(ink, 3);
    const color = diagonal ? muted : ink;
    const item = tile(scene, x, y, w, h, blank ? "" : value, fresh ? tint(teal, 26) : base,
      color, header ? 21 : n <= 2 ? 26 : 22, header || fresh ? 780 : 540);
    item.dataset.cell = [a, b].join("-");
    if (!header && !blank) descriptions.push(a + " to " + b + " " + value);
    if (mode === "find" && i > 0 && i < j && animate) {
      const cursor = svg(item, "rect", {x: x + 3, y: y + 3, width: w - 6, height: h - 6, rx: 4, fill: tint(teal, 50), opacity: 0});
      motion(cursor, [{opacity: 0}, {opacity: .58}, {opacity: 0}], 315, 170 * scan++);
    }
    if (diagonal && mode === "diagonal" && animate) appear(item.lastChild, 160 * i);
    if (active) {
      const delay = mode === "pair" ? (i < j ? 550 : 960) : reveal;
      const overlay = tile(item, x, y, w, h, value, tint(highlight, 32), ink, n <= 2 ? 26 : 22, 800);
      svg(overlay, "rect", {x: x + 3, y: y + 3, width: w - 6, height: h - 6, rx: 5,
        fill: "none", stroke: highlight, "stroke-width": 3});
      item.dataset.highlight = mode;
      if (mode === "pair") item.children[1].remove();
      if (animate && mode !== "bridge") {
        overlay.style.transformOrigin = (x + w / 2) + "px " + (y + h / 2) + "px";
        motion(overlay, [{opacity: 0, transform: "scale(.8)"}, {opacity: 1, transform: "scale(1.05)", offset: .65},
          {opacity: 1, transform: "scale(1)"}], 440, delay);
      }
    }
    if (reducing) {
      if (fresh) {
        item.style.transformOrigin = (x + w / 2) + "px " + (y + h / 2) + "px";
        motion(item, [{opacity: 0, transform: "scale(.6)"}, {opacity: 1, transform: "scale(1)"}],
          510, 1000 + (header ? 0 : 150 + 55 * (i + j)));
      } else {
        const from = previousRect(a, b);
        const delta = [from.x - x + (from.w - w) / 2, from.y - y + (from.h - h) / 2];
        item.style.transformOrigin = (x + w / 2) + "px " + (y + h / 2) + "px";
        motion(item, [{transform: "translate(" + delta[0] + "px," + delta[1] + "px) scale(" + from.w/w + "," + from.h/h + ")"},
          {transform: "none"}], 720, 510);
      }
    }
  });
  scene.setAttribute("aria-label", "Distance matrix. " + descriptions.join(". "));
  return scene;
}

// Subtrees occupy contiguous slots. Only a new merge may change the leaf order.
function leaves(branch) {
  return branch.left ? [...leaves(branch.left), ...leaves(branch.right)] : [branch.label];
}

function treeView(parent, groups, {joining, before, cut, revealed, reversed, animate} = {}) {
  const count = groups.reduce((s, g) => s + g.members.length, 0);
  const scene = card(parent, "Dendrogram", "Height (mg/L)", "walk-tree");
  const order = groups.flatMap(leaves);
  const oldOrder = (before || groups).flatMap(leaves);
  const x = (label, labels) => 105 + labels.indexOf(label) * 395 / (count - 1);
  const mid = (branch, labels) => branch.left ?
    (mid(branch.left, labels) + mid(branch.right, labels)) / 2 : x(branch.label, labels);
  const y = value => 296 - 11 * value;
  const root = groups[0];
  const parts = cut != null && revealed ? cutTree(root, cut) : [];
  const colorOf = branch => {
    const index = parts.findIndex(g => branch.members.every(m => g.members.includes(m)));
    return index < 0 ? ink : [teal, brick, "var(--pcd-chart-series-4)", "var(--pcd-chart-series-5)"][index];
  };
  for (let h = 0; h <= 24; h += 4) {
    svg(scene, "line", {x1: 52, x2: 538, y1: y(h), y2: y(h), stroke: grid, "stroke-dasharray": "4 5"});
    text(scene, 39, y(h), h, muted, 17, 550, "end");
  }
  svg(scene, "path", {d: "M52 22 V296 H540", stroke: muted, fill: "none", "stroke-width": 1.8});
  const heights = [];
  function draw(branch, target) {
    const centre = mid(branch, order);
    const isNew = branch === joining;
    const group = svg(target, "g", {"data-branch": branch.label});
    const color = isNew ? teal : colorOf(branch);
    const moving = animate && (target === scene || target.dataset.branch === joining?.label) && !isNew;
    if (moving) {
      const offset = mid(branch, oldOrder) - centre;
      if (offset) motion(group, [
        {transform: "translate(" + offset + "px,0)"},
        {transform: "translate(" + offset/2 + "px," + (offset > 0 ? -30 : 16) + "px)"},
        {transform: "translate(0,0)"}
      ], 840);
    }
    if (!branch.left) {
      text(group, centre, 325, branch.label, color, 24, 800);
      return;
    }
    draw(branch.left, group);
    draw(branch.right, group);
    const a = mid(branch.left, order), b = mid(branch.right, order);
    const top = y(branch.height);
    heights.push(branch.label + " at " + fmt(branch.height));
    group.dataset.height = branch.height;
    if (isNew) {
      const guide = svg(group, "line", {x1: 52, x2: a, y1: top, y2: top,
        stroke: teal, "stroke-width": 2.2, "stroke-dasharray": "6 4"});
      if (animate) appear(guide, 850);
    }
    const stroke = (x1, y1, x2, y2, delay, duration) => {
      const line = svg(group, "line", {x1, y1, x2, y2, stroke: color,
        "stroke-linecap": "round", "stroke-width": isNew ? 5.2 : 4});
      if (isNew && animate) {
        const length = Math.hypot(x2 - x1, y2 - y1);
        line.setAttribute("stroke-dasharray", length + " " + length);
        motion(line, [{strokeDashoffset: length}, {strokeDashoffset: 0}], duration, delay);
      }
    };
    stroke(a, y(branch.left.height), a, top, 1020, 720);
    stroke(b, y(branch.right.height), b, top, 1020, 720);
    stroke(a, top, b, top, 1720, 650);
    // Keep the label clear of both the next stem and a movable cut line.
    const tagX = branch.members.length === count ? centre : centre - 35;
    const tagY = cut != null && Math.abs(y(cut) - (top - 18)) < 14 ? top + 18 : top - 18;
    const tag = text(group, tagX, tagY, fmt(branch.height), color, 20, 750);
    tag.setAttribute("class", "height-text");
    if (isNew && animate) appear(tag, 950);
  }
  // On the rotation exercise only the root changes orientation.
  if (reversed) {
    const flip = {...root, left: root.right, right: root.left};
    order.splice(0, count, ...leaves(flip));
    draw(flip, scene);
  } else groups.forEach(g => draw(g, scene));
  if (cut != null) {
    svg(scene, "line", {x1: 50, x2: 541, y1: y(cut), y2: y(cut), stroke: accent,
      "stroke-width": 3.2, "stroke-dasharray": "10 6"});
    svg(scene, "rect", {x: 2, y: y(cut) - 13, width: 49, height: 26, rx: 5, fill: accent});
    text(scene, 26, y(cut), Number(cut.toFixed(1)), "var(--pcd-accent-foreground)", 17, 800);
  }
  scene.setAttribute("aria-label", "Dendrogram. Order " + order.join(", ") + ". " + heights.join(". ") +
    (cut != null ? ". Cut at " + cut : ""));
  return scene;
}

function walkState(entry, samples, stages) {
  const [mode, arg, focus] = entry.stepKey.split("-");
  const filling = mode === "diagonal" || mode === "pair";
  const round = filling || mode === "move" ? 0 : Number(arg);
  const merged = mode === "reduce";
  const stage = stages[merged ? round : Math.max(0, round - 1)];
  const previous = stages[round - 1];
  const next = previous?.next.node;
  const pair = mode === "pair" ? arg.split("") : next ? [next.left.label, next.right.label] : [];
  const filled = filling ? new Set(entry.steps.slice(0, entry.step).map(s => s.stepKey.split("-")[1])) : null;
  const base = {mode, stage, previous, next, pair, filled, focus, round};
  const shown = ["bridge", "mean", "reduce"].includes(mode) ? round : Math.max(0, round - 1);
  return {...base, groups: stages[shown].groups, count: samples.length};
}

function equation(state, samples, stages) {
  const {mode, pair, next, stage, focus, round} = state;
  const [a, b] = pair;
  const distance = (s, u, v) => {
    const index = name => s.groups.findIndex(g => g.label === name);
    return s.matrix[index(u)][index(v)];
  };
  if (mode === "diagonal") return "d(A,A)=0";
  if (mode === "pair") {
    const values = name => samples.find(s => s.label === name).values;
    const terms = values(a).map((v, j) => Math.abs(v - values(b)[j]) + "^2");
    return "d(" + a + "," + b + ")=\\sqrt{" + terms.join("+") + "}\\approx " + fmt(distance(stage, a, b));
  }
  if (mode === "move") return "\\min_{i<j} d(i,j)\\;=\\;?";
  if (mode === "mean") {
    const left = distance(stage, a, focus), right = distance(stage, b, focus);
    const result = distance(stages[round], next.label, focus);
    return "d(" + next.label + "," + focus + ")\\approx\\frac{" + fmt(left) + "+" + fmt(right) + "}{2}\\approx " + fmt(result);
  }
  if (mode === "reduce") {
    return (stage.groups.length + 1) + "-2+1=" + stage.groups.length + (stage.next ? "" : "\\quad D=[0]");
  }
  const value = fmt(next.height);
  return mode === "find" ? "d(" + a + "," + b + ")\\approx " + value : "h_{" + round + "}\\approx " + value + "\\;\\mathrm{mg/L}";
}

// Carry the selected distance to the height it sets in the dendrogram.
function carryHeight(panels, node) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const from = panels.querySelector('[data-highlight="bridge"]');
  const to = panels.querySelector('[data-branch="' + node.label + '"] > .height-text');
  const value = html(panels, "span", "walk-flight", fmt(node.height));
  value.setAttribute("aria-hidden", "true");
  requestAnimationFrame(() => {
    if (!panels.isConnected) return;
    const frame = panels.getBoundingClientRect();
    const position = el => {
      const box = el.getBoundingClientRect();
      return [box.x + box.width / 2 - frame.x, box.y + box.height / 2 - frame.y];
    };
    const [x, y] = position(from);
    const [u, v] = position(to);
    const at = (a, b) => "translate(" + a + "px," + b + "px) translate(-50%, -50%)";
    motion(value, [
      {transform: at(x, y), opacity: 0},
      {transform: at(x, y), opacity: 1, offset: .12},
      {transform: at((x + u) / 2, (y + v) / 2 - 25), opacity: 1, offset: .52},
      {transform: at(u, v), opacity: 1, offset: .9},
      {transform: at(u, v), opacity: 0}
    ], 1050, 0, "ease-in-out");
  });
}

export function drawWalk(parent, entry, samples, animate) {
  const stages = hierarchy(samples, "average");
  parent.replaceChildren();
  const state = walkState(entry, samples, stages);
  const {mode, filled, next, stage, groups, pair} = state;
  const panels = html(parent, "div", "walk-panels");
  if (filled) dataView(panels, samples, pair, filled.size, animate);
  matrixView(panels, state, animate);
  if (!filled) {
    treeView(panels, groups, {joining: mode === "bridge" ? next : null,
      before: stage.groups, animate: animate && mode === "bridge"});
    if (animate && mode === "bridge") carryHeight(panels, next);
  }
  if (mode === "move" && animate) {
    const outgoing = html(panels, "div", "walk-ghost");
    outgoing.setAttribute("aria-hidden", "true");
    dataView(outgoing, samples, [], 6, false);
    const shift = matchMedia("(max-width: 700px)").matches ?
      "translateY(calc(100% + var(--walk-gap)))" : "translateX(calc(100% + var(--walk-gap)))";
    motion(outgoing, [{opacity: 1}, {opacity: 0, transform: "scale(.92)"}], 430);
    motion(panels.querySelector(".walk-matrix"), [{transform: shift}, {transform: "none"}], 850, 300);
    appear(panels.querySelector(".walk-tree"), 960, 470);
  }
  const explanation = html(parent, "div", "walk-explanation");
  const body = html(explanation, "div", "walk-copy");
  html(body, "strong", "walk-phase", filled ? "Euclidean distance" :
    mode === "mean" ? "Average linkage" : mode === "move" ? "Hierarchical cluster analysis" :
      "Merge " + state.round + " of " + (samples.length - 1));
  html(body, "p", "", entry.body);
  const maths = html(explanation, "div", "walk-equation");
  katex.render(equation(state, samples, stages), maths, {displayMode: true});
  if (animate && ["find", "pair", "mean", "reduce"].includes(mode)) {
    appear(maths, {find: stage.groups.length * (stage.groups.length - 1) * 86 + 140, pair: 220, mean: 430, reduce: 900}[mode]);
  }
}

// Playback crosses hash changes, but manual navigation cancels the pending advance.
let timer;
let expected;
export function stopWalk() {
  clearTimeout(timer);
  expected = undefined;
}

export function stagedScene(parent, footer, entry, firstKey, previousKey, draw) {
  const automatic = expected === entry.route + "/" + entry.stepKey;
  stopWalk();
  const keys = [firstKey, ...entry.steps.map(item => item.stepKey)];
  const last = keys.length - 1;
  const target = step => entry.route + (step ? "/" + (step + 1) : "");
  const advance = step => { location.hash = target(step); };
  const host = html(parent, "section", "walk-host");
  host.setAttribute("aria-label", entry.title);
  host.dataset.step = entry.stepKey;
  const tools = html(footer, "div", "walk-tools");
  const count = html(tools, "span", "walk-position", (entry.step + 1) + " / " + keys.length);
  count.setAttribute("aria-label", "Step " + count.textContent);
  const seek = html(tools, "input", "walk-seek");
  seek.type = "range";
  seek.setAttribute("aria-label", "Jump to a step");
  seek.min = 1;
  seek.max = keys.length;
  seek.value = entry.step + 1;
  seek.addEventListener("input", () => {
    stopWalk();
    play.textContent = "Play";
    count.textContent = seek.value + " / " + keys.length;
  });
  seek.addEventListener("change", () => advance(Number(seek.value) - 1));
  control(tools, "Replay step", () => {
    stopWalk();
    play.textContent = "Play";
    host.replaceChildren();
    draw(host, true);
  });
  function run() {
    play.textContent = "Pause";
    const next = entry.step < last ? entry.step + 1 : 0;
    expected = entry.route + "/" + keys[next];
    timer = setTimeout(() => advance(next), entry.step === last ? 0 : entry.route === "hca" ? 4900 : 7500);
  }
  const play = control(tools, "Play", () => {
    if (expected) {
      stopWalk();
      play.textContent = "Play";
    } else run();
  });
  host.addEventListener("focusin", event => {
    if (event.target.matches("select")) {
      stopWalk();
      play.textContent = "Play";
    }
  });
  if (automatic && entry.step < last) run();
  // Backward and arbitrary jumps show the finished frame immediately.
  const animate = !previousKey || keys.indexOf(previousKey) === entry.step - 1;
  draw(host, animate);
}

export function cutFigure(panel, type, samples) {
  const root = hierarchy(samples, "average").at(-1).created;
  const controls = html(panel, "div", "controls");
  const label = html(controls, "label", "", "Cut height ");
  const range = html(label, "input", "");
  range.type = "range";
  range.min = 0;
  range.max = 24;
  range.step = 0.1;
  range.value = type === "cut8" ? 8 : 12;
  let reversed = false;
  let revealed = type === "rotation";
  const reveal = control(controls, "Show groups", () => { revealed = !revealed; update(); });
  if (type === "rotation") control(controls, "Rotate branches", () => { reversed = !reversed; update(); });
  const diagram = html(panel, "div", "cut-diagram");
  const status = html(panel, "p", "announce");
  status.setAttribute("aria-live", "polite");
  panel.classList.add("cut-panel");
  range.addEventListener("input", update);
  function update() {
    const cut = Number(range.value);
    const groups = cutTree(root, cut);
    diagram.replaceChildren();
    treeView(diagram, [root], {cut, revealed, reversed});
    reveal.textContent = revealed ? "Hide groups" : "Show groups";
    status.textContent = "Cut at " + cut + " mg/L. " + (revealed ?
      groups.length + (groups.length === 1 ? " group " : " groups ") +
      groups.map(g => "{" + g.members.map(s => s.label).join(", ") + "}").join("  ") :
      "Follow the branches below the line.");
  }
  update();
}
