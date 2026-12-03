import { clampPresentationStep } from "./presentation-step-runtime.ts";
import { resolvePublicAssetUrl } from "./public-asset-url.ts";

export interface TalkSvgStages {
  readonly url: string;
  readonly count: number;
  readonly layered?: true;
}

/** SVG views use ?stages=N. With &mode=layers, each view adds a transparent overlay. */
export function parseTalkSvgStages(uri: string, baseHref: string): TalkSvgStages | undefined {
  try {
    const base = new URL(baseHref);
    const url = new URL(resolvePublicAssetUrl(uri, baseHref), base);
    if (!/^https?:$/u.test(url.protocol) || url.origin !== base.origin || url.hash) return undefined;
    if (!/\.svg$/u.test(url.pathname)) return undefined;
    const rawCount = url.searchParams.get("stages") ?? "";
    const layered = url.searchParams.get("mode") === "layers";
    if ([...url.searchParams].length !== (layered ? 2 : 1) || !/^[1-9]\d*$/u.test(rawCount)) return undefined;
    const count = Number(rawCount);
    if (!Number.isSafeInteger(count) || count > (layered ? 24 : 1000)) return undefined;
    return layered ? { url: url.href, count, layered: true } : { url: url.href, count };
  } catch {
    return undefined;
  }
}

export function talkSvgStageUrl(stages: TalkSvgStages, step: number): string {
  const stage = clampPresentationStep(step, stages.count);
  if (!stage) return stages.url;
  const url = new URL(stages.url);
  // Keep each layer in its own SVG image resource and animation timeline.
  if (stages.layered) url.searchParams.set("layer", String(stage));
  url.hash = `stage-${stage}`;
  return url.href;
}

/** Reuse the shared Reveal fragment runtime, never fetch or inline authored SVG. */
export function mountTalkSvgStages(root: ParentNode, baseHref: string): () => void {
  const cleanups: Array<() => void> = [];
  for (const figure of root.querySelectorAll<HTMLElement>('figure[data-media-type="image/svg+xml"]')) {
    const image = figure.querySelector<HTMLImageElement>("img");
    const stages = parseTalkSvgStages(figure.dataset.mediaUri ?? "", baseHref);
    if (!image || !stages || figure.hasAttribute("data-presentation-step-count")) continue;
    const names = ["data-presentation-step-count", "data-presentation-step-host", "data-talk-svg-stages"];
    const originals = names.map(name => figure.getAttribute(name));
    const originalSrc = image.getAttribute("src");
    figure.setAttribute(names[0], String(stages.count));
    figure.setAttribute(names[1], "authored-svg");
    figure.setAttribute(names[2], stages.layered ? "layers" : "true");
    const overlays: HTMLImageElement[] = [];
    const apply = (step: number): void => {
      const src = talkSvgStageUrl(stages, stages.layered ? 0 : step);
      if (image.getAttribute("src") !== src) image.setAttribute("src", src);
      if (!stages.layered) return;
      const visible = clampPresentationStep(step, stages.count);
      while (overlays.length > visible) overlays.pop()?.remove();
      while (overlays.length < visible) {
        const index = overlays.length + 1;
        const overlay = figure.ownerDocument.createElement("img");
        overlay.setAttribute("src", talkSvgStageUrl(stages, index));
        overlay.setAttribute("alt", "");
        overlay.setAttribute("aria-hidden", "true");
        overlay.setAttribute("data-talk-svg-layer", String(index));
        figure.append(overlay);
        overlays.push(overlay);
      }
    };
    const onStep = (event: Event): void => {
      const step = (event as CustomEvent<{ step?: unknown }>).detail?.step;
      apply(typeof step === "number" ? step : 0);
    };
    figure.addEventListener("pcd-presentation-step", onStep);
    apply(0);
    cleanups.push(() => {
      figure.removeEventListener("pcd-presentation-step", onStep);
      for (const overlay of overlays) overlay.remove();
      names.forEach((name, index) => originals[index] === null
        ? figure.removeAttribute(name) : figure.setAttribute(name, originals[index]!));
      if (originalSrc === null) image.removeAttribute("src");
      else image.setAttribute("src", originalSrc);
    });
  }
  let destroyed = false;
  return () => {
    if (destroyed) return;
    destroyed = true;
    for (const cleanup of cleanups.reverse()) cleanup();
  };
}
