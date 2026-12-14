import "./screening-pair-stages.css";

const signPairs = [
  ["+1", "+1"],
  ["+1", "−1"],
  ["−1", "+1"],
  ["−1", "−1"],
] as const;

export function mountScreeningPairStages(root: ParentNode, interactive: boolean): () => void {
  const matrix = root.querySelector<HTMLTableElement>('table[data-resource-id~="ex:l11-pb-matrix-table"]');
  const section = matrix?.closest("section");
  if (!matrix || !section) return () => {};

  const stages = Array.from(section.querySelectorAll<HTMLElement>("[data-authored-stage]"));
  if (stages.length !== signPairs.length + 2) return () => {};
  const labels = Array.from(matrix.tHead?.rows[0]?.cells ?? [], cell => cell.textContent?.trim() ?? "");
  const rows = Array.from(matrix.tBodies[0]?.rows ?? [], row =>
    Array.from(row.cells, cell => cell.textContent?.trim() ?? ""));
  const pairs = labels.slice(1).flatMap((a, index) =>
    labels.slice(index + 2).map((b, offset) => ({
      label: a + " and " + b,
      columns: [index + 1, index + offset + 2] as const,
    })));
  const countsFor = ([a, b]: readonly [number, number]) =>
    signPairs.map(([left, right]) => rows.filter(row => row[a] === left && row[b] === right).length);
  const balanced = pairs.filter(pair => countsFor(pair.columns).every(count => count === 3)).length;

  const doc = matrix.ownerDocument;
  const events = new AbortController();
  const added: HTMLElement[] = [];
  const views: { stage: number; table: HTMLTableElement; select?: HTMLSelectElement; status: HTMLElement }[] = [];
  let pairIndex = 0;
  for (const stage of stages.slice(1)) {
    const target = stage.querySelector(".pcd-stage-visual-material");
    if (!target) continue;
    const table = matrix.cloneNode(true) as HTMLTableElement;
    const number = Number(stage.dataset.authoredStage);
    table.dataset.screeningPairTable = "true";
    const controls = doc.createElement("div");
    controls.className = "pcd-screening-pair-controls";
    const status = doc.createElement("span");
    status.setAttribute("role", "status");
    let select: HTMLSelectElement | undefined;
    if (interactive) {
      const field = doc.createElement("label");
      field.append("Factor pair ");
      select = doc.createElement("select");
      select.dataset.presentationInteractive = "true";
      for (const [index, pair] of pairs.entries()) {
        const option = doc.createElement("option");
        option.value = String(index);
        option.textContent = pair.label;
        select.append(option);
      }
      field.append(select);
      controls.append(field);
      select.addEventListener("change", () => {
        pairIndex = Number(select?.value);
        refresh();
      }, { signal: events.signal });
      select.addEventListener("keydown", event => {
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", " "].includes(event.key)) event.stopPropagation();
      }, { signal: events.signal });
    }
    controls.append(status);
    table.caption?.append(controls);
    target.appendChild(table);
    added.push(table);
    views.push({ stage: number, table, select, status });
  }

  function refresh() {
    const pair = pairs[pairIndex];
    if (!pair) return;
    const [a, b] = pair.columns;
    const counts = countsFor(pair.columns);
    for (const { stage, table, select, status } of views) {
      if (select) select.value = String(pairIndex);
      const signs = signPairs[stage - 1];
      for (const [index, cell] of Array.from(table.tHead?.rows[0]?.cells ?? []).entries()) {
        cell.toggleAttribute("data-screening-pair-column", index === a || index === b);
      }
      for (const [index, row] of Array.from(table.tBodies[0]?.rows ?? []).entries()) {
        const settings = rows[index];
        const match = !!signs && settings?.[a] === signs[0] && settings[b] === signs[1];
        row.toggleAttribute("data-screening-pair-row", match);
        for (const [column, cell] of Array.from(row.cells).entries()) {
          cell.toggleAttribute("data-screening-pair-column", column === a || column === b);
        }
      }
      table.toggleAttribute("data-screening-sign-step", Boolean(signs));
      const pattern = (values: readonly string[]) => values.map(value => value[0]).join("");
      status.textContent = signs
        ? (select ? "" : pair.label + " · ") + pattern(signs) + " · " + counts[stage - 1] + " runs"
        : balanced + "/" + pairs.length + " pairs balanced · " + signPairs.map((s, i) => pattern(s) + " " + counts[i]).join("  ·  ");
    }
  }

  refresh();
  return () => {
    events.abort();
    for (const table of added) table.remove();
  };
}
