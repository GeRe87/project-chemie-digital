/** Presentation metadata lives on the authored SVG, never in a scene-ID registry. */
export function svgStageContract(count: string | null, mode: string | null) {
  if (!count || !/^(?:[1-9]|10)$/u.test(count) || !['exclusive', 'cumulative'].includes(mode ?? 'exclusive')) return undefined;
  return { count: Number(count), mode: mode ?? 'exclusive' };
}

export function mountAuthoredSvgStages(root: ParentNode, print: boolean): void {
  for (const figure of root.querySelectorAll<HTMLElement>('figure[data-media-type="image/svg+xml"]')) {
    const svg = figure.querySelector('svg[data-teaching-stage-count]');
    if (!svg) continue;
    const contract = svgStageContract(svg.getAttribute('data-teaching-stage-count'), svg.getAttribute('data-teaching-stage-mode'));
    if (!contract) continue;
    figure.dataset.presentationStepCount = String(contract.count);
    const group = svg.getAttribute('data-teaching-stage-group');
    if (group) figure.dataset.presentationStepGroup = `authored-svg-${group}-${contract.count}`;
    figure.dataset.svgStageMode = contract.mode;
    let outgoingNote: Element | undefined;
    const update = (step: number) => {
      const current = Number(figure.dataset.svgStageActive);
      if (current !== step) {
        outgoingNote?.remove();
        if (!print && contract.mode === "exclusive" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const note = svg.querySelector(`[data-svg-stage="${current}"] [data-stage-note="true"]`);
          const target = svg.querySelector(`[data-svg-stage="${step}"]`);
          if (note && target?.querySelector('[data-stage-note="true"]')) {
            const copy = note.cloneNode(true) as Element;
            copy.removeAttribute("data-stage-motion");
            copy.setAttribute("aria-hidden", "true");
            target.prepend(copy);
            outgoingNote = copy;
            const fade = copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 230, fill: "forwards" });
            fade.onfinish = () => copy.remove();
          }
        }
      }
      figure.dataset.svgStageActive = String(Math.max(0, Math.min(contract.count, step)));
      for (const group of svg.querySelectorAll<SVGElement>('[data-svg-stage]')) {
        const at = Number(group.dataset.svgStage);
        const visible = at === step || (contract.mode === 'cumulative' && at > 0 && at <= step);
        group.setAttribute('aria-hidden', String(!visible));
      }
    };
    update(print ? contract.count : 0);
    if (!print) figure.addEventListener('pcd-presentation-step', event => {
      update((event as CustomEvent<{step: number}>).detail.step);
    });
  }
}
