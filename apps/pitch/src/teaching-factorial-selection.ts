const FACTORS = ["A", "B", "C", "D"];
const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const PAIR_NAMES = PAIRS.map(([a, b]) => FACTORS[a] + FACTORS[b]);

export const factorialRuns = Array.from({ length: 16 }, (_, run) =>
  FACTORS.map((_, factor) => (run & (1 << factor)) ? 1 : -1));

function matrixRank(rows: readonly number[][]): number {
  const working = rows.map(row => [...row]);
  let rank = 0;
  for (let column = 0; column < 5 && rank < working.length; column++) {
    const pivot = working.findIndex((row, i) => i >= rank && Math.abs(row[column]) > 1e-10);
    if (pivot < 0) continue;
    [working[rank], working[pivot]] = [working[pivot], working[rank]];
    for (let i = rank + 1; i < working.length; i++) {
      const multiplier = working[i][column] / working[rank][column];
      for (let j = column; j < 5; j++) working[i][j] -= multiplier * working[rank][j];
    }
    rank++;
  }
  return rank;
}

export function inspectFactorialSelection(rows: readonly number[][]) {
  const sums = FACTORS.map((_, i) => rows.reduce((total, row) => total + row[i], 0));
  const cross = (a: number, b: number, c?: number) => rows.reduce(
    (total, row) => total + row[a] * row[b] * (c === undefined ? 1 : row[c]), 0);
  const mainDots = PAIRS.map(([a, b], i) => ({ name: PAIR_NAMES[i], value: cross(a, b) }));
  const mainPairDots = FACTORS.flatMap((main, i) => PAIRS.map(([a, b], j) =>
    ({ name: main + " with " + PAIR_NAMES[j], value: cross(i, a, b) })));
  const aliases = PAIRS.flatMap(([a, b], i) => PAIRS.slice(i + 1).flatMap(([c, d], offset) => {
    const dot = rows.reduce((total, row) => total + row[a] * row[b] * row[c] * row[d], 0);
    return rows.length && Math.abs(dot) === rows.length
      ? [PAIR_NAMES[i] + " = " + (dot < 0 ? "−" : "") + PAIR_NAMES[i + 1 + offset]] : [];
  }));
  const rank = matrixRank(rows.map(row => [1, ...row]));
  return { sums, mainDots, mainPairDots, aliases, rank,
    solved: rows.length === 8 && sums.every(value => value === 0) && rank === 5
      && [...mainDots, ...mainPairDots].every(({ value }) => value === 0) };
}

function sign(value: number) {
  return value === 1 ? "+1" : "−1";
}

export function mountTeachingFactorialSelection(svg: SVGSVGElement): () => void {
  if (svg.getAttribute("data-teaching-factorial") !== "true") return () => {};
  const document = svg.ownerDocument;
  const panel = document.createElement("div");
  panel.className = "pcd-factorial-selection";
  const controls = panel.appendChild(document.createElement("div"));
  controls.className = "pcd-factorial-controls";
  const count = controls.appendChild(document.createElement("b"));
  const reset = controls.appendChild(document.createElement("button"));
  reset.type = "button";
  reset.textContent = "Reset to 16";

  const columns = panel.appendChild(document.createElement("div"));
  columns.className = "pcd-factorial-columns";
  const scroller = columns.appendChild(document.createElement("div"));
  scroller.className = "pcd-factorial-runs";
  const table = scroller.appendChild(document.createElement("table"));
  table.setAttribute("aria-label", "Four-factor full factorial run sheet");
  const header = table.createTHead().insertRow();
  for (const name of ["Keep", "Run", ...FACTORS]) {
    const cell = header.appendChild(document.createElement("th"));
    cell.scope = "col";
    cell.textContent = name;
  }
  const body = table.createTBody();
  const inputs = factorialRuns.map((run, i) => {
    const row = body.insertRow();
    const input = row.insertCell().appendChild(document.createElement("input"));
    input.type = "checkbox";
    input.checked = true;
    input.setAttribute("aria-label", "Keep run " + (i + 1));
    const label = row.appendChild(document.createElement("th"));
    label.scope = "row";
    label.textContent = String(i + 1);
    for (const value of run) row.insertCell().textContent = sign(value);
    return input;
  });

  const report = columns.appendChild(document.createElement("div"));
  report.className = "pcd-factorial-report";
  const verdict = report.appendChild(document.createElement("p"));
  verdict.setAttribute("role", "status");
  const list = report.appendChild(document.createElement("dl"));
  const values = ["Column sums", "Main-effects dot products", "Main-effects rank",
    "Main effects vs. two-factor terms", "Exact two-factor aliases"].map(label => {
    list.appendChild(document.createElement("dt")).textContent = label;
    return list.appendChild(document.createElement("dd"));
  });

  function refresh() {
    const rows = factorialRuns.filter((_, i) => inputs[i].checked);
    const { sums, mainDots, mainPairDots, aliases, rank, solved } = inspectFactorialSelection(rows);
    count.textContent = String(rows.length) + " / 16 kept";
    verdict.dataset.solved = String(solved);
    verdict.textContent = solved ? "Eight runs meet the screening goal." : "Keep eight runs and check the design.";
    const nonzero = (dots: typeof mainDots) => dots.filter(({ value }) => value !== 0);
    const summary = (dots: typeof mainDots) => {
      const conflicts = nonzero(dots);
      return conflicts.length
        ? conflicts.length + " nonzero · " + conflicts[0].name + " = " + conflicts[0].value
        : "All zero";
    };
    values[0].textContent = rows.length ? FACTORS.map((name, i) => name + " " + sums[i]).join(" · ") : "—";
    values[1].textContent = rows.length ? summary(mainDots) : "—";
    values[2].textContent = rows.length ? rank + " / 5 (including intercept)" : "—";
    values[3].textContent = rows.length ? summary(mainPairDots) : "—";
    values[4].textContent = rows.length ? aliases.join(" · ") || "None" : "—";
  }
  for (const input of inputs) input.addEventListener("change", refresh);
  reset.addEventListener("click", () => {
    for (const input of inputs) input.checked = true;
    refresh();
  });
  panel.addEventListener("keydown", event => {
    if ([" ", "Enter", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) event.stopPropagation();
  });
  refresh();
  svg.replaceWith(panel);
  return () => panel.replaceWith(svg);
}
