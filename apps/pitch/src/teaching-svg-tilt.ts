import { positionTeachingSvgMarks, teachingSvgMarks } from "./teaching-svg-orbit.ts";

const durationMs = 1350;

/** Leave the authored final pose in place for print and reduced motion. */
export function mountTeachingSvgTilt(figure: HTMLElement, svg: SVGSVGElement): () => void {
  const panel = svg.querySelector<SVGGElement>("[data-teaching-tilt]");
  const stage = panel?.closest<SVGGElement>("[data-svg-stage]");
  if (!panel || !stage) return () => {};
  const [originX, originY] = panel.dataset.teachingTilt!.split(",").map(Number);
  if (originX === undefined || originY === undefined || !Number.isFinite(originX) || !Number.isFinite(originY)) return () => {};
  const revealStep = Number(stage.dataset.svgStage);
  const marks = teachingSvgMarks(panel);
  const layers = [...panel.querySelectorAll<SVGElement>("[data-tilt-layer]")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const lift = svg.viewBox.baseVal.height * .075;
  let active = false;
  let frame = 0;

  function render(progress: number): void {
    const turn = .57 * progress;
    const pitch = 1.02 * progress;
    const ca = Math.cos(turn), sa = Math.sin(turn), ce = Math.cos(pitch), se = Math.sin(pitch);
    positionTeachingSvgMarks(marks, ([x,y,z]) => {
      const u = x - originX, v = originY - y;
      return [originX + u * ca + v * sa, originY + lift * progress - ((v * ca - u * sa) * ce + z * se)];
    });
    for (const layer of layers) {
      const opacity = layer.dataset.tiltLayer === "appear" ? progress : 1 - progress;
      layer.setAttribute("opacity", opacity.toFixed(3));
    }
  }

  function update(event: Event): void {
    const visible = (event as CustomEvent<{ step: number }>).detail.step === revealStep;
    if (visible === active) return;
    active = visible;
    cancelAnimationFrame(frame);
    if (!active || reducedMotion.matches) {
      render(1);
      return;
    }
    render(0);
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / durationMs));
      render(t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  figure.addEventListener("pcd-presentation-step", update);
  return () => {
    cancelAnimationFrame(frame);
    figure.removeEventListener("pcd-presentation-step", update);
  };
}
