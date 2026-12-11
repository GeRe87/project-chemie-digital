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

function copySource(target: HTMLElement, source: HTMLElement | undefined) {
  for (const name of ["data-resource-id", "data-relation-path", "data-provenance-ids"]) {
    const value = source?.getAttribute(name);
    if (value) target.setAttribute(name, value);
  }
}

export function mountTeachingFactorialSelection(target: SVGSVGElement | HTMLTableElement): () => void {
  const authoredTable = target instanceof HTMLTableElement ? target : undefined;
  const mode = authoredTable ? "balance" : target.getAttribute("data-teaching-factorial");
  if (mode !== "true" && mode !== "balance") return () => {};
  const balanceOnly = mode === "balance";
  const document = target.ownerDocument;
  const authoredRows = Array.from(authoredTable?.tBodies[0]?.rows ?? []);
  const runSheet = authoredTable
    ? authoredRows.map(row => Array.from(row.cells).slice(1).map(cell => Number(cell.textContent?.replace("−", "-"))))
    : factorialRuns;
  if (runSheet.length !== 16 || runSheet.some(row => row.length !== 4 || row.some(value => Math.abs(value) !== 1))
    || new Set(runSheet.map(row => row.join(","))).size !== 16) return () => {};
  const panel = document.createElement("div");
  panel.className = "pcd-factorial-selection";
  panel.dataset.presentationInteractive = "true";
  const controls = panel.appendChild(document.createElement("div"));
  controls.className = "pcd-factorial-controls";
  const count = controls.appendChild(document.createElement("b"));
  const random = controls.appendChild(document.createElement("button"));
  random.type = "button";
  random.textContent = "Random 8";
  random.title = "Select eight runs at random";
  const reset = controls.appendChild(document.createElement("button"));
  reset.type = "button";
  reset.textContent = "Reset to 16";

  const columns = panel.appendChild(document.createElement("div"));
  columns.className = "pcd-factorial-columns";
  const scroller = columns.appendChild(document.createElement("div"));
  scroller.className = "pcd-factorial-runs";
  const table = scroller.appendChild(document.createElement("table"));
  table.setAttribute("aria-label", authoredTable?.caption?.textContent ?? "Four-factor full factorial run sheet");
  copySource(table, authoredTable);
  const header = table.createTHead().insertRow();
  const columnLabels = authoredTable ? Array.from(authoredTable.tHead?.rows[0]?.cells ?? [], cell => cell.textContent) : ["Run", ...FACTORS];
  for (const [index, name] of ["Keep", ...columnLabels].entries()) {
    const cell = header.appendChild(document.createElement("th"));
    cell.scope = "col";
    cell.textContent = name;
    copySource(cell, authoredTable?.tHead?.rows[0]?.cells[index - 1]);
  }
  const headers = Array.from(header.cells).slice(2);
  const body = table.createTBody();
  const inputs = runSheet.map((run, i) => {
    const row = body.insertRow();
    const authoredRow = authoredRows[i];
    copySource(row, authoredRow);
    const input = row.insertCell().appendChild(document.createElement("input"));
    input.type = "checkbox";
    input.checked = true;
    input.setAttribute("aria-label", "Keep run " + (i + 1));
    const label = row.appendChild(document.createElement("th"));
    label.scope = "row";
    label.textContent = authoredRow?.cells[0]?.textContent ?? String(i + 1);
    copySource(label, authoredRow?.cells[0]);
    for (const [index, value] of run.entries()) {
      const cell = row.insertCell();
      copySource(cell, authoredRow?.cells[index + 1]);
      const code = cell.appendChild(document.createElement("span"));
      code.className = "pcd-factorial-code";
      code.dataset.level = value > 0 ? "high" : "low";
      code.textContent = sign(value);
    }
    row.addEventListener("click", event => {
      if (event.target !== input) input.click();
    });
    return input;
  });
  const totals = table.createTFoot().insertRow();
  const totalsLabel = totals.appendChild(document.createElement("th"));
  totalsLabel.scope = "row";
  totalsLabel.colSpan = 2;
  totalsLabel.textContent = "Sum";
  const sumCells = FACTORS.map(() => totals.insertCell());

  const report = columns.appendChild(document.createElement("div"));
  report.className = "pcd-factorial-report";
  const verdict = report.appendChild(document.createElement("p"));
  verdict.className = "pcd-factorial-verdict";
  verdict.setAttribute("role", "status");
  const face = verdict.appendChild(document.createElement("span"));
  face.className = "pcd-factorial-face";
  face.setAttribute("aria-hidden", "true");
  const verdictText = verdict.appendChild(document.createElement("span"));
  const pairHeading = report.appendChild(document.createElement("h3"));
  pairHeading.textContent = "Pairwise product sums";
  const pairs = report.appendChild(document.createElement("dl"));
  pairs.className = "pcd-factorial-pairs";
  const pairCells = PAIRS.map(([a, b]) => {
    const item = pairs.appendChild(document.createElement("div"));
    item.appendChild(document.createElement("dt")).textContent = FACTORS[a] + " · " + FACTORS[b];
    return item.appendChild(document.createElement("dd"));
  });
  const hint = report.appendChild(document.createElement("p"));
  hint.className = "pcd-factorial-hint";
  hint.textContent = "Amber: unbalanced column. Purple: nonzero pair sum.";
  if (balanceOnly && !authoredTable) {
    const counts = report.appendChild(document.createElement("p"));
    counts.className = "pcd-factorial-selection-counts";
    counts.appendChild(document.createElement("strong")).textContent = "10 of 12,870";
    counts.append(" eight-run plans pass both checks.");
  }
  const list = report.appendChild(document.createElement("dl"));
  const values = (balanceOnly ? [] : ["Main-effects rank",
    "Main effects vs. two-factor terms", "Exact two-factor aliases"]).map(label => {
    list.appendChild(document.createElement("dt")).textContent = label;
    return list.appendChild(document.createElement("dd"));
  });

  function refresh() {
    const rows = runSheet.filter((_, i) => inputs[i].checked);
    const { sums, mainDots, mainPairDots, aliases, rank, solved } = inspectFactorialSelection(rows);
    const balanced = sums.every(value => value === 0);
    const orthogonal = mainDots.every(({ value }) => value === 0);
    const meetsGoal = balanceOnly ? rows.length === 8 && balanced && orthogonal : solved;
    count.textContent = String(rows.length) + " / 16 kept";
    const healthy = rows.length > 0 && balanced && orthogonal;
    verdict.dataset.state = meetsGoal ? "solved" : healthy ? "balanced" : rows.length ? "warning" : "empty";
    face.textContent = healthy ? "😃" : rows.length ? "🙁" : "–";
    verdictText.textContent = !rows.length ? "Keep at least one run to check the plan."
      : meetsGoal ? (balanceOnly ? "Eight runs pass both checks." : "Eight runs meet the screening goal.")
      : balanced && orthogonal ? "Both checks pass. Can you reach eight runs?"
      : "Aim for eight runs with all totals at zero.";
    const signed = (value: number) => !rows.length ? "—"
      : value === 0 ? "0" : (value > 0 ? "+" : "−") + Math.abs(value);
    const coupled = new Set(PAIRS.flatMap((pair, i) => mainDots[i].value === 0 ? [] : pair));
    for (const [i, header] of headers.entries()) {
      header.toggleAttribute("data-unbalanced", sums[i] !== 0);
      header.toggleAttribute("data-coupled", coupled.has(i));
      header.title = [sums[i] !== 0 ? "Unbalanced" : "", coupled.has(i) ? "Nonzero pair sum" : ""]
        .filter(Boolean).join(" · ");
      sumCells[i].textContent = signed(sums[i]);
      sumCells[i].toggleAttribute("data-unbalanced", sums[i] !== 0);
    }
    for (const [i, cell] of pairCells.entries()) {
      const { value } = mainDots[i];
      cell.textContent = signed(value);
      cell.parentElement!.toggleAttribute("data-coupled", value !== 0);
    }
    if (!balanceOnly) {
      values[0].textContent = rows.length ? rank + " / 5 (including intercept)" : "—";
      const conflicts = mainPairDots.filter(({ value }) => value !== 0);
      values[1].textContent = !rows.length ? "—" : conflicts.length
        ? conflicts.length + " nonzero · " + conflicts[0].name + " = " + conflicts[0].value : "All zero";
      values[2].textContent = rows.length ? aliases.join(" · ") || "None" : "—";
    }
  }
  for (const input of inputs) input.addEventListener("change", refresh);
  // This seed gives the balance exercise its first passing random draw at 100.
  let randomState = 747;
  random.addEventListener("click", () => {
    const indices = inputs.map((_, i) => i);
    for (let i = 0; i < 8; i++) {
      randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
      const j = i + Math.floor((randomState / 0x100000000) * (indices.length - i));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const chosen = new Set(indices.slice(0, 8));
    inputs.forEach((input, i) => { input.checked = chosen.has(i); });
    refresh();
  });
  reset.addEventListener("click", () => {
    for (const input of inputs) input.checked = true;
    refresh();
  });
  panel.addEventListener("keydown", event => {
    if ([" ", "Enter", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) event.stopPropagation();
  });
  refresh();
  target.replaceWith(panel);
  return () => panel.replaceWith(target);
}
