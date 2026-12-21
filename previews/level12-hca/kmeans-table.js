import { tableFit, waterOrder } from "./kmeans-model.js";
import { zSamples, variables } from "./water100.js";
import {
  chart, explain, svg, rect, text, line, element, motion, appear, fmt, blend,
  ink, muted, teal, brick, surface, colours,
} from "./hca-analysis.js";

const {seeds, rounds, final} = tableFit;
const first = rounds[0];
const ids = waterOrder;
const example = zSamples.findIndex(s => s.label === "005");
const label = i => zSamples[i].label;
const name = j => "C" + (j + 1);
const score = z => fmt(z).replace("-0.00", "0.00");
const fillZ = z => blend(z < 0 ? teal : brick, Math.min(100, 50 * Math.abs(z)));
const headers = variables.map(v => v.startsWith("Turbidity") ? "Turb." : v.split(" ")[0]);
const headerSize = value => value.length > 3 ? 15 : 17;
const top = 40, rowHeight = 2.4, left = 72, width = 460;
const y = index => top + (index + .5) * rowHeight;
const x = (j, columns = 10) => left + (j + .5) * width / columns;

function grouped(fit) {
  return [...ids].sort((a, b) => fit.assignment[a] - fit.assignment[b]);
}

function axes(scene, columns, order, groups) {
  columns.forEach((value, j) => text(scene, x(j, columns.length), 20, value, ink, headerSize(value)));
  if (groups) {
    let count = 0;
    groups.counts.forEach((size, j) => {
      const start = top + count * rowHeight;
      const height = size * rowHeight;
      rect(scene, left - 11, start, 8, height, colours[j]);
      text(scene, 32, start + height / 2, name(j), ink, 18);
      count += size;
    });
  } else {
    for (const pos of [0, 19, 39, 59, 79, 99]) text(scene, 52, y(pos), label(order[pos]), muted, 17, "end");
  }
}

function shiftRow(row, dy, moving) {
  if (moving && dy) motion(row, [{transform:"translateY(" + dy + "px)"}, {transform:"none"}], 920);
}

function dataView(panels, step, order, groups, before, moving) {
  const seeding = step === "seeds";
  const caption = groups ? (step === "stable" ? "Final groups" : "Grouped by pass " + (rounds.indexOf(groups)+1)) : "100 shuffled rows";
  const scene = chart(panels, "Water samples", caption, 550, 375,
    "The ten standardised measurements of each water sample. Teal is below average and red is above.");
  if (seeding) headers.forEach((v, j) => text(scene, x(j), 20, v, ink, headerSize(v)));
  else axes(scene, headers, order, groups);
  const table = svg(scene, "g", {"data-matrix":"samples", "shape-rendering":"crispEdges"});
  order.forEach((i, pos) => {
    const row = svg(table, "g", {"data-sample":label(i)});
    zSamples[i].values.forEach((z, j) => rect(row, left + j * 46, top + pos * rowHeight, 45, rowHeight, fillZ(z)));
    if (seeding && !seeds.includes(i)) row.setAttribute("opacity", ".23");
    if (moving && step === "heatmap") appear(row, pos * 9);
    shiftRow(row, y(before.indexOf(i)) - y(pos), moving);
  });
  if (seeding) {
    // Leader lines keep neighbouring seed rows individually legible.
    let last = top - 26;
    const positions = seeds.map((i, j) => ({i, j, at:y(order.indexOf(i))})).sort((a,b) => a.at - b.at);
    positions.forEach(({i, j, at}, pos) => {
      const anchor = Math.min(278 - (positions.length - pos - 1) * 26, Math.max(last + 26, at));
      last = anchor;
      const mark = svg(scene, "g", {"data-seed":label(i)});
      text(mark, 23, anchor, name(j), ink, 18);
      line(mark, 42, anchor, left - 2, at, colours[j], 3);
      rect(mark, left - 2, at - 1.8, width + 4, 3.6, "none", 1)
        .setAttribute("style", "stroke:" + colours[j] + ";stroke-width:1.2");
      if (moving) appear(mark, j * 440);
    });
    text(scene, 275, 313, "Five different rows drawn at random", ink, 21);
    text(scene, 275, 345, "Each row supplies all ten coordinates.", muted, 18);
  }
  return scene;
}

// Linked row readouts let the full matrices stay in view at lecture scale.
function focusRow(scene, order, refresh) {
  const marker = svg(scene, "g", {"pointer-events":"none"});
  rect(marker, left - 4, -2.9, width + 8, 5.8, "none", 2)
    .setAttribute("style", "stroke:" + ink + ";stroke-width:1.75");
  const hit = rect(scene, left, top, width, rowHeight * order.length, "transparent");
  hit.style.cursor = "crosshair";
  hit.setAttribute("tabindex", "0");
  hit.setAttribute("role", "slider");
  hit.setAttribute("aria-label", "Inspect a sample row");
  hit.setAttribute("aria-orientation", "vertical");
  hit.setAttribute("aria-valuemin", 1);
  hit.setAttribute("aria-valuemax", order.length);
  hit.addEventListener("keydown", e => {
    const pos = Number(hit.getAttribute("aria-valuenow")) - 1;
    const targets = {ArrowUp:pos - 1, ArrowDown:pos + 1, Home:0, End:order.length - 1};
    if (!Object.hasOwn(targets, e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    refresh(order[Math.max(0, Math.min(targets[e.key], order.length - 1))]);
  });
  const inspect = e => {
    const bounds = hit.getBoundingClientRect();
    const pos = Math.floor(order.length * (e.clientY - bounds.top) / bounds.height);
    refresh(order[Math.max(0, Math.min(pos, order.length - 1))]);
  };
  hit.addEventListener("pointermove", inspect);
  hit.addEventListener("pointerdown", inspect);
  hit.addEventListener("pointerleave", e => {
    if (e.pointerType === "mouse") refresh(example);
  });
  return i => {
    const pos = order.indexOf(i);
    marker.setAttribute("transform", "translate(0 " + y(pos) + ")");
    hit.setAttribute("aria-valuenow", pos + 1);
    hit.setAttribute("aria-valuetext", "Sample " + label(i));
  };
}

function dataDetail(scene) {
  const detail = svg(scene, "g", {"data-readout":"z"});
  text(scene, 275, 349, "Select a row to inspect its z-scores", muted, 18);
  return i => {
    detail.replaceChildren();
    text(detail, 34, 312, label(i), ink, 19);
    zSamples[i].values.forEach((z, j) => {
      rect(detail, left + j * 46, 295, 45, 34, blend(z < 0 ? teal : brick, 14), 3);
      text(detail, x(j), 312, score(z), ink, 16);
    });
  };
}

function oneProfile(panels, moving) {
  const scene = chart(panels, "One sample", "Ten coordinates", 550, 375,
    "A row of the heatmap becomes a point in ten dimensions.");
  const centre = 278, scale = 72;
  const title = text(scene, 18, 22, "", ink, 18, "start");
  for (const tick of [-2, -1, 0, 1, 2]) {
    const at = centre + tick * scale;
    text(scene, at, 22, tick, muted, 17);
    line(scene, at, 43, at, 357, tick ? "var(--pcd-border)" : muted);
  }
  text(scene, 516, 22, "z", muted, 18);
  const bars = headers.map((v, j) => {
    const cy = 59 + 31.2 * j;
    text(scene, 18, cy, v, ink, 18, "start");
    const bar = rect(scene, centre, cy - 9, 0, 18, teal, 2);
    const value = text(scene, 532, cy, "", ink, 19, "end");
    return {bar, value};
  });
  return i => {
    title.textContent = "ID " + label(i);
    bars.forEach(({bar, value}, j) => {
      const z = zSamples[i].values[j];
      bar.setAttribute("x", centre + Math.min(z, 0) * scale);
      bar.setAttribute("width", Math.abs(z) * scale);
      bar.setAttribute("fill", z < 0 ? teal : brick);
      value.textContent = score(z);
      if (moving) {
        bar.style.transformOrigin = centre + "px 0";
        motion(bar, [{transform:"scaleX(0)"}, {transform:"none"}], 540, j * 100);
      }
    });
    moving = false;
  };
}

function nitrateMean(scene, order, moving) {
  const j = first.assignment[example];
  const members = order.filter(i => first.assignment[i] === j);
  const scores = members.map(i => zSamples[i].values[0]);
  const note = svg(scene, "g", {});
  const start = top + rowHeight * order.indexOf(members[0]);
  const height = rowHeight * members.length;
  const region = rect(note, left - 1, start, 47, height, "none", 2);
  region.setAttribute("stroke", ink);
  region.setAttribute("stroke-width", 3);
  text(note, 275, 311, "Sum the " + scores.length + " nitrate z-scores in " + name(j), ink, 19);
  const total = scores.reduce((sum,z) => sum + z, 0);
  text(note, 275, 345, score(scores[0]) + " + " + score(scores[1]) + " + … + " +
    score(scores.at(-1)) + " ≈ " + score(total), teal, 21);
  if (moving) {
    appear(note, 1270);
    region.style.transformOrigin = "0 " + start + "px";
    motion(region, [{transform:"scaleY(0)"}, {transform:"none"}], 760, 1270);
  }
}

function centreView(panels, updating, moving) {
  const title = updating ? "New centres" : "Starting centres";
  const values = updating ? first.next : first.centres;
  const scene = chart(panels, title, "5 × 10 coordinates", 550, 375,
    updating ? "Every centre is a row of ten column means, computed within its own cluster." :
      seeds.map((i, j) => name(j) + " starts at " + label(i)).join(". "));
  text(scene, 42, 20, updating ? "n" : "ID", muted, 17);
  headers.forEach((v, j) => text(scene, x(j), 20, v, ink, headerSize(v)));
  values.forEach((row, cluster) => {
    const group = svg(scene, "g", {"data-centre":name(cluster)});
    const cy = 62 + cluster * 44;
    rect(group, 6, cy - 19, 7, 38, colours[cluster], 2);
    text(group, 42, cy - 9, name(cluster), ink, 17);
    text(group, 42, cy + 10, updating ? first.counts[cluster] : label(seeds[cluster]), muted, 16);
    row.forEach((z, j) => {
      const cell = rect(group, left + j * 46, cy - 20, 45, 40, blend(z < 0 ? teal : brick, Math.abs(z) * 20), 3);
      text(group, x(j), cy, score(z), ink, 16);
      if (updating && cluster === first.assignment[example] && j === 0)
        cell.setAttribute("style", "stroke:" + ink + ";stroke-width:2");
    });
    if (moving) {
      const delay = updating ? 1070 + cluster * 175 : 240 + cluster * 440;
      const start = updating ? 0 : y(ids.indexOf(seeds[cluster])) - cy;
      motion(group, [{opacity:0,transform:"translate(" + (updating ? -28 : -155) + "px," + start + "px)"},
        {opacity:1,transform:"none"}], 630, delay);
    }
  });
  const note = svg(scene, "g", {});
  if (updating) {
    const j = first.assignment[example];
    text(note, 275, 295, name(j) + "  ·  Nitrate z-scores of " + first.counts[j] + " samples", ink, 20);
    text(note, 275, 334, "Starting value  " + score(first.centres[j][0]) + "    →    Mean  " + score(first.next[j][0]), teal, 21);
  } else {
    text(note, 275, 295, "The colours represent z-scores.", muted, 18);
    text(note, 275, 334, "Each centre starts at one sample.", ink, 21);
  }
  if (moving) appear(note, 2180);
}

function distances(panels, step, order, groups, before, fit, moving) {
  const assign = step !== "distances";
  const pass = rounds.indexOf(fit) + 1;
  const previous = rounds[pass - 2];
  const scene = chart(panels, "Distances to centres", "Pass " + pass + " · 100 × 5", 550, 375,
    "Five Euclidean distances for every row of the data matrix." +
    (assign ? " A coloured cell marks the closest centre in each row." : " Stronger teal indicates smaller distances."));
  axes(scene, seeds.map((_, j) => name(j)), order, groups);
  const matrix = svg(scene, "g", {"data-matrix":"distances", "shape-rendering":"crispEdges"});
  const max = Math.max(...rounds.flatMap(r => r.distances.flat()));
  const shade = d => blend(teal, 5 + 75 * (1 - d / max));
  order.forEach((i, pos) => {
    const row = svg(matrix, "g", {"data-sample":label(i)});
    const cy = top + pos * rowHeight;
    const winner = fit.assignment[i];
    const delay = (pass > 2 ? 1100 : 0) + pos * 14;
    shiftRow(row, y(before.indexOf(i)) - y(pos), moving);
    fit.distances[i].forEach((d, j) => {
      const cell = rect(row, left + j * 92, cy, 91, rowHeight, shade(d));
      cell.dataset.distance = fmt(d);
      if (moving && step === "distances") appear(cell, delay + j * 135, 350);
      if (moving && previous) motion(cell, [{fill:shade(previous.distances[i][j])}, {fill:shade(d)}], 530, delay);
      if (assign) {
        if (moving && step === "assign") motion(cell, [{opacity:1}, {opacity:.18}], 380, delay);
        cell.setAttribute("opacity", ".18");
      }
    });
    if (assign) {
      const mark = rect(row, left + winner * 92, cy, 91, rowHeight, colours[winner]);
      mark.dataset.nearest = name(winner);
      if (moving && step === "assign") appear(mark, delay, 320);
      if (previous && previous.assignment[i] !== winner) {
        const from = previous.assignment[i];
        mark.dataset.from = name(from);
        const cue = rect(row, left - 1, cy, width, rowHeight, blend(brick, 25));
        row.insertBefore(cue, row.firstChild);
        if (moving) {
          appear(cue, delay, 200);
          motion(mark, [{transform:"translateX(" + ((from - winner) * 92) + "px)",fill:colours[from]},
            {transform:"none",fill:colours[winner]}], 1150, delay + 450);
        }
      }
    }
  });
  const detail = svg(scene, "g", {"data-readout":"distances"});
  const show = i => {
    detail.replaceChildren();
    const winner = fit.assignment[i];
    text(detail, 34, 312, label(i), ink, 19);
    fit.distances[i].forEach((d, j) => {
      if (assign && j === winner) {
        rect(detail, left + j * 92, 295, 91, 34, blend(colours[j], 22), 3)
          .setAttribute("style", "stroke:" + colours[j] + ";stroke-width:2");
      }
      text(detail, x(j, 5), 312, fmt(d), ink, 21, "middle", assign && j === winner ? 800 : 540);
    });
    const transition = previous ? name(previous.assignment[i]) + "  →  " : "";
    const caption = assign ? "Sample " + label(i) + "    ·    " + transition + name(winner) +
      "    ·    Minimum " + fmt(fit.distances[i][winner]) : "Stronger teal means a shorter distance.";
    text(detail, 275, 349, caption, ink, 18);
  };
  if (moving) appear(detail, pass > 2 ? 2140 : previous ? 1200 : 810);
  return {scene, show};
}

function explanation(host, entry, fit) {
  const j = first.assignment[example];
  const nitrate = first.next[j][0];
  const n = first.counts[j];
  const phase = {
    heatmap: ["Choose the number of clusters", "Z\\in\\mathbb{R}^{100\\times 10}\\qquad k=5"],
    seeds: ["One starting row per cluster", "\\boldsymbol\\mu_1^{(0)}=\\mathbf z_{" + label(seeds[0]) + "}"],
    distances: ["Euclidean distance in ten dimensions", "d_{ic}=\\sqrt{\\sum_{j=1}^{10}(z_{ij}-\\mu_{cj})^2}"],
    assign: ["One minimum per row", "100\\times 5=500\\;\\text{distances}"],
    update: ["A separate mean for each variable", "\\mu_{" + (j + 1) + ",1}^{(1)}\\approx\\frac{" +
      fmt(nitrate * n) + "}{" + n + "}\\approx " + fmt(nitrate)],
    stable: ["Assignments and centres are unchanged", final.counts.join("+") + "=100"],
  };
  if (phase[entry.stepKey]) return explain(host, entry, ...phase[entry.stepKey]);
  const pass = rounds.indexOf(fit) + 1;
  explain(host, entry, "Pass " + pass + "   ·   " + fit.changed + " samples switch groups",
    "\\mathrm{WSS}\\quad " + fmt(rounds[pass-2].wss, 1) + "\\to " + fmt(fit.wss, 1));
}

export function drawTable(host, entry, moving) {
  const step = entry.stepKey;
  const panels = element(host, "div", "walk-panels");
  // Both panels first move to the last assignment. Only then change the winners.
  const pass = step === "stable" ? rounds.length : step.startsWith("pass") ? Number(step.slice(4)) : 1;
  const fit = rounds[pass-1];
  const groups = step === "update" ? first : rounds[pass-2];
  const order = groups ? grouped(groups) : ids;
  const before = pass > 2 ? grouped(rounds[pass-3]) : pass === 2 ? order : ids;
  const data = dataView(panels, step, order, groups, before, moving);
  if (step === "seeds" || step === "update") {
    centreView(panels, step === "update", moving);
    if (step === "update") nitrateMean(data, order, moving);
  } else {
    const views = [dataDetail(data)];
    const refresh = i => views.forEach(show => show(i));
    views.push(focusRow(data, order, refresh));
    if (step === "heatmap") views.push(oneProfile(panels, moving));
    else {
      const right = distances(panels, step, order, groups, before, fit, moving);
      views.push(right.show, focusRow(right.scene, order, refresh));
    }
    refresh(example);
  }
  explanation(host, entry, fit);
}
