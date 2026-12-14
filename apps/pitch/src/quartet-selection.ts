import "./quartet-selection.css";

const selectionGoals = new Map([
  ["ex:l11-ten-factor-v-five-options", 5],
  ["ex:l11-ten-factor-v-six-options", 4],
  ["ex:l11-ten-factor-v-options", 3],
]);

export function compatibleQuartets(first: string, second: string): boolean {
  return [...first].filter(letter => second.includes(letter)).length <= 2;
}

export function mountQuartetSelection(root: ParentNode): () => void {
  const cleanups: (() => void)[] = [];
  for (const table of root.querySelectorAll<HTMLTableElement>("table[data-resource-id]")) {
    const ids = table.dataset.resourceId?.split(/\s+/u) ?? [];
    const goal = ids.map(id => selectionGoals.get(id)).find(value => value !== undefined);
    if (goal === undefined) continue;

    const doc = table.ownerDocument;
    const entries = Array.from(table.querySelectorAll<HTMLTableCellElement>("tbody td"), cell => {
      const word = cell.textContent?.trim() ?? "";
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = word;
      return { cell, word, button };
    }).filter(({ word }) => /^[A-G]{4}$/u.test(word));
    if (!entries.length) continue;

    table.dataset.quartetSelection = "true";
    const footer = doc.createElement("tfoot");
    const toolbar = footer.insertRow().insertCell();
    toolbar.colSpan = table.tHead?.rows[0]?.cells.length ?? 1;
    const controls = doc.createElement("div");
    controls.className = "pcd-quartet-controls";
    const status = doc.createElement("p");
    status.setAttribute("role", "status");
    const reset = doc.createElement("button");
    reset.type = "button";
    reset.textContent = "Reset";
    controls.append(status, reset);
    toolbar.append(controls);
    table.append(footer);

    const events = new AbortController();
    const selected = new Set<string>();
    function render() {
      let remaining = 0;
      for (const { cell, word, button } of entries) {
        const picked = selected.has(word);
        const conflict = picked ? undefined : [...selected].find(existing => !compatibleQuartets(existing, word));
        const disabled = !picked && (conflict !== undefined || selected.size === goal);
        if (!picked && conflict === undefined) remaining++;
        cell.dataset.quartetState = picked ? "selected" : conflict ? "blocked" : "available";
        button.setAttribute("aria-pressed", String(picked));
        button.disabled = disabled;
        button.title = conflict ? `${word} shares three letters with ${conflict}` : "";
      }
      reset.disabled = selected.size === 0;
      const count = `${selected.size} of ${goal} selected`;
      status.textContent = selected.size === goal ? `${count} · target reached`
        : remaining === 0 ? `${count} · no compatible quartets left`
          : `${count} · ${remaining} compatible options`;
    }
    const options = { signal: events.signal };
    for (const { cell, word, button } of entries) {
      cell.replaceChildren(button);
      button.addEventListener("click", () => {
        if (selected.has(word)) selected.delete(word);
        else selected.add(word);
        render();
      }, options);
    }
    reset.addEventListener("click", () => { selected.clear(); render(); }, options);
    table.addEventListener("keydown", event => {
      if (event.target instanceof HTMLButtonElement && (event.key === " " || event.key === "Enter")) {
        event.stopPropagation();
      }
    }, options);
    render();
    cleanups.push(() => {
      events.abort();
      footer.remove();
      delete table.dataset.quartetSelection;
      for (const { cell, word } of entries) {
        delete cell.dataset.quartetState;
        cell.textContent = word;
      }
    });
  }
  return () => { for (const cleanup of cleanups) cleanup(); };
}
