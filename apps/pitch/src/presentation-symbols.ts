import { createExplanationDialog } from "./explanation-dialog.ts";

/** Keep the equation and all its definitions available together in a bounded view. */
export function mountPresentationSymbols(root: HTMLElement, { stagedFigures = false } = {}): () => void {
  const dialog = createExplanationDialog("pcd-symbol-dialog", "pcd-symbol-dialog-title");
  const earlyControls = new Map<HTMLButtonElement, HTMLDListElement[]>();
  if (stagedFigures) {
    for (const slide of root.querySelectorAll<HTMLElement>("section:has(svg[data-teaching-stage-count])")) {
      const heading = slide.querySelector(":scope > :is(h1,h2)");
      const units = [...slide.querySelectorAll('.formula-with-legend:has([data-presentation-disclosure-mode="progressive"])')];
      const legends = units.flatMap(unit => [...unit.querySelectorAll<HTMLDListElement>(".symbol-legend-disclosure > dl")]);
      if (!heading || !legends.length) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pcd-stage-symbols";
      button.dataset.presentationInteractive = "true";
      button.setAttribute("aria-haspopup", "dialog");
      button.textContent = "Symbols ▸";
      heading.append(" ", button);
      earlyControls.set(button, legends);
    }
  }
  const onClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const early = event.target.closest<HTMLButtonElement>(".pcd-stage-symbols");
    const summary = event.target.closest<HTMLElement>(".symbol-legend-disclosure > summary");
    const invoker = early ?? summary;
    const legend = summary?.parentElement?.querySelector("dl");
    const legends = early ? earlyControls.get(early) : legend ? [legend] : undefined;
    if (!invoker || !legends?.length) return;
    event.preventDefault();
    const scope = summary?.closest(".mathematical-derivation, .formula-with-legend");
    const formulas = [...scope?.querySelectorAll<HTMLElement>(".math-display, .derivation-formula") ?? []];
    const formula = formulas.filter(element => element.getClientRects().length &&
      getComputedStyle(element).visibility === "visible" &&
      !element.closest('[aria-hidden="true"], .fragment:not(.visible)')).at(-1);
    const content = document.createElement("div");
    content.className = "pcd-symbol-dialog-content";
    if (formula) {
      const equation = document.createElement("div");
      equation.className = "pcd-symbol-equation";
      equation.append(formula.cloneNode(true));
      content.append(equation);
    }
    for (const list of legends) content.append(list.cloneNode(true));
    for (const node of content.querySelectorAll("[id]")) node.removeAttribute("id");
    dialog.open(early ? "Symbols" : "Formula & symbols", content, invoker);
  };
  root.addEventListener("click", onClick);
  return () => {
    root.removeEventListener("click", onClick);
    for (const button of earlyControls.keys()) button.remove();
    dialog.destroy();
  };
}
