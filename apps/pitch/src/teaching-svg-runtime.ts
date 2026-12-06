import { resolvePublicAssetUrl } from "./public-asset-url.ts";
import type { SceneBlock } from "../../../packages/core/src/scene-document.ts";

/** Only explicit authored media, including media inside semantic groups. */
export function authoredSvgUris(blocks: readonly SceneBlock[]): readonly string[] {
  return blocks.flatMap(block => block.kind === "group" ? authoredSvgUris(block.children)
    : block.kind === "media-reference" && block.mediaType === "image/svg+xml" ? [block.uri] : []);
}

export function hasAuthoredSvgBuild(uri: string): boolean {
  return new URLSearchParams(uri.split("?", 2)[1]).get("stages") === "build";
}

const SVG_NS = "http://www.w3.org/2000/svg";
const tags = new Set(["svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan", "title", "desc"]);
const attributes = new Set(["viewBox", "x", "y", "x1", "x2", "y1", "y2", "cx", "cy", "r", "rx", "ry", "width", "height", "d", "points", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity", "fill-opacity", "stroke-opacity", "transform", "font-family", "font-size", "font-weight", "text-anchor", "dominant-baseline"]);

export function safeSvgAttribute(name: string, value: string): boolean {
  if (name === "lang") return value === "de" || value === "en";
  if (name === "data-drawing-style") return value === "whiteboard";
  if (name === "data-portrait-viewbox") return /^0 0 [1-9]\d{0,3} [1-9]\d{0,3}$/u.test(value);
  if (name === "data-zoom-center") return /^\d{1,4} \d{1,4}$/u.test(value);
  if (name === "data-svg-drop-order") return /^(?:[0-9]|[1-4][0-9])$/u.test(value);
  if (name === "data-svg-continuity-source" || name === "data-svg-continuity-slot") {
    return /^[a-z][a-z0-9-]{0,40}$/u.test(value);
  }
  if (name === "data-svg-continuity-fallback" || name === "data-svg-continuity-replacement"
    || name === "data-svg-build-temporary" || name === "data-svg-portrait-focus") return value === "";
  if (name === "data-portrait-transform") {
    return /^translate\(-?\d{1,4} -?\d{1,4}\) scale\(\d(?:\.\d{1,6})?(?: \d(?:\.\d{1,6})?)?\)$/u.test(value);
  }
  if (!attributes.has(name) || /url\s*\(|[<>\\]|javascript:|https?:|data:/iu.test(value)) return false;
  if (name === "fill" || name === "stroke") {
    return /^(?:none|currentColor|#[a-f\d]{3,8}|var\(--pcd-[a-z\d-]+\)|light-dark\(#[a-f\d]{6}, ?#[a-f\d]{6}\))$/iu.test(value);
  }
  return true;
}

function mountPortraitSvgLayout(svg: SVGSVGElement): () => void {
  const portraitViewBox = svg.getAttribute("data-portrait-viewbox");
  const landscapeViewBox = svg.getAttribute("viewBox");
  if (!portraitViewBox || !landscapeViewBox) return () => {};
  const viewport = window.matchMedia("(max-width: 700px) and (orientation: portrait)");
  const parts = Array.from(svg.querySelectorAll("[data-portrait-transform]"), element =>
    ({ element, landscapeTransform: element.getAttribute("transform") }));
  const update = () => {
    svg.setAttribute("viewBox", viewport.matches ? portraitViewBox : landscapeViewBox);
    for (const { element, landscapeTransform } of parts) {
      const transform = viewport.matches ? element.getAttribute("data-portrait-transform") : landscapeTransform;
      if (transform === null) element.removeAttribute("transform");
      else element.setAttribute("transform", transform);
    }
  };
  update();
  viewport.addEventListener("change", update);
  return () => viewport.removeEventListener("change", update);
}

/** Copy only inert SVG drawing primitives. Never insert fetched markup as HTML. */
export function sanitizeTeachingSvg(text: string, document: Document): SVGSVGElement {
  if (/<!DOCTYPE|<!ENTITY/iu.test(text)) throw new Error("SVG declarations are not allowed");
  const parsed = new DOMParser().parseFromString(text, "image/svg+xml");
  const root = parsed.documentElement;
  if (root.localName !== "svg" || parsed.querySelector("parsererror")) throw new Error("Invalid SVG");
  const copy = (input: Element): Element => {
    if (input.namespaceURI !== SVG_NS || !tags.has(input.localName)) throw new Error("Unsupported SVG element");
    const output = document.createElementNS(SVG_NS, input.localName);
    for (const attribute of input.attributes) {
      if (safeSvgAttribute(attribute.name, attribute.value)) output.setAttribute(attribute.name, attribute.value);
    }
    for (const child of input.childNodes) {
      if (child.nodeType === 1) output.appendChild(copy(child as Element));
      else if (child.nodeType === 3) output.appendChild(document.createTextNode(child.textContent ?? ""));
    }
    return output;
  };
  return copy(root) as SVGSVGElement;
}

// Timed talk illustrations opt into a build or focus sequence with a titled top-level group.
// The original SVG remains a complete illustration for static exports.
function mountSvgSteps(figure: HTMLElement, svg: SVGSVGElement): () => void {
  const layer = Array.from(svg.children).find(child =>
    child.localName === "g" && child.firstElementChild?.localName === "title"
    && (child.firstElementChild.textContent === "Presentation build steps"
      || (child.firstElementChild.textContent === "Presentation focus regions" && child.getAttribute("opacity") === "0")));
  if (!layer) return () => {};

  const regions = Array.from(layer.children).filter(child => child.localName === "g");
  if (!regions.length || regions.length > 12 || regions.length !== layer.children.length - 1) {
    return () => {};
  }
  const build = layer.firstElementChild?.textContent === "Presentation build steps";
  const opening = regions[0]!;
  layer.classList.add(build ? "teaching-svg-build" : "teaching-svg-focus");
  layer.setAttribute("aria-hidden", "true");
  figure.dataset.presentationStepCount = String(regions.length);
  figure.dataset.presentationStepHost = build ? "svg-build" : "svg-focus";

  if (build) {
    const motionClasses = new Map([
      ["Scan sweep", "teaching-svg-sweep"],
      ["Turn clockwise", "teaching-svg-turn"],
      ["Turn counterclockwise", "teaching-svg-turn-reverse"],
      ["Dispatch pulse", "teaching-svg-pulse"],
      ["Delayed arrival", "teaching-svg-delayed"],
      ["Snap module", "teaching-svg-snap-module"],
      ["Click popup", "teaching-svg-popup-step"],
      ["Popup surface", "teaching-svg-popup-surface"],
      ["Editor dialog", "teaching-svg-editor-dialog"],
      ["Adapted port stage", "teaching-svg-adapted-stage"],
      ["Dock data adapter", "teaching-svg-adapter-dock"],
      ["Inherited port names", "teaching-svg-inherited-ports"],
      ["Current stage only", "teaching-svg-stage-local"],
      ["Comic motion", "teaching-svg-comic-motion"],
      ["Comic emphasis", "teaching-svg-comic-emphasis"],
      ["Open cursor", "teaching-svg-popup-open-cursor"],
      ["Close cursor", "teaching-svg-popup-close-cursor"],
      ["Click ring", "teaching-svg-click-ring"],
    ]);
    const zoomCenter = opening.getAttribute("data-zoom-center");
    if (zoomCenter) {
      const [x, y] = zoomCenter.split(" ").map(Number);
      const [,, width = 0, height = 0] = (svg.getAttribute("viewBox") ?? "").trim().split(/\s+/u).map(Number);
      if (width > 0 && height > 0) {
        opening.classList.add("teaching-svg-zoom-out");
        opening.style.setProperty("--pcd-zoom-x", `${width / 2 - 2.5 * x}px`);
        opening.style.setProperty("--pcd-zoom-y", `${height / 2 - 2.5 * y}px`);
      }
    }
    for (const group of layer.querySelectorAll("g")) {
      const dropOrder = group.getAttribute("data-svg-drop-order");
      if (dropOrder !== null) group.style.setProperty("--pcd-brick-delay", `${Number(dropOrder) * 27}ms`);
      if (group.firstElementChild?.localName !== "title") continue;
      const motionClass = motionClasses.get(group.firstElementChild.textContent ?? "");
      if (motionClass) group.classList.add(motionClass);
    }
    regions[0].classList.add("is-visible");
  }

  const popupSteps = build ? regions.filter(region => region.classList.contains("teaching-svg-popup-step")) : [];
  // Keep the captured step order and paint the popups above subsequent steps.
  layer.append(...popupSteps);
  let previousStep = 1;
  const update = (event: Event) => {
    const step = (event as CustomEvent<{step: number}>).detail.step;
    if (step > 1 && opening.classList.contains("teaching-svg-zoom-out")) {
      opening.getAnimations().find(animation =>
        (animation as CSSAnimation).animationName === "teaching-svg-zoom-out")?.finish();
    }
    regions.forEach((region, index) => {
      const focused = index + 1 === step;
      region.classList.toggle("is-focused", focused);
      if (build) {
        const visible = region.hasAttribute("data-svg-build-temporary") ? focused : index < Math.max(1, step);
        region.classList.toggle("is-visible", visible);
      }
    });
    for (const popup of popupSteps) {
      const popupStep = regions.indexOf(popup) + 1;
      popup.classList.toggle("is-opening", step === popupStep
        && (previousStep === popupStep - 1 || (previousStep === step && popup.classList.contains("is-opening"))));
      popup.classList.toggle("is-closing", step === popupStep + 1
        && (previousStep === popupStep || (previousStep === step && popup.classList.contains("is-closing"))));
    }
    previousStep = step;
  };
  figure.addEventListener("pcd-presentation-step", update);
  return () => {
    figure.removeEventListener("pcd-presentation-step", update);
    delete figure.dataset.presentationStepCount;
    delete figure.dataset.presentationStepHost;
  };
}

export async function mountTeachingSvgMedia(
  root: ParentNode,
  { stagedTalkSections }: { stagedTalkSections?: ReadonlySet<Element> } = {},
): Promise<() => void> {
  const cleanup: Array<() => void> = [];
  // Authored SVG stages use isolated images for their named views and animations.
  for (const figure of root.querySelectorAll<HTMLElement>('figure[data-media-type="image/svg+xml"]:not([data-talk-svg-stages])')) {
    const image = figure.querySelector<HTMLImageElement>("img");
    const uri = figure.dataset.mediaUri;
    if (!uri || !image) continue;
    const url = new URL(resolvePublicAssetUrl(uri), window.location.href);
    if (url.origin !== window.location.origin) continue;
    try {
      const response = await fetch(url.href, { credentials: "omit", redirect: "error" });
      if (!response.ok) throw new Error("Local SVG unavailable");
      const text = await response.text();
      const drawingBudget = hasAuthoredSvgBuild(uri) ? 500_000 : 200_000;
      if (text.length > drawingBudget) throw new Error("SVG exceeds drawing budget");
      const svg = sanitizeTeachingSvg(text, figure.ownerDocument);
      svg.classList.add("teaching-svg");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", image.alt);
      if (figure.hasAttribute("data-translation-en")) {
        svg.setAttribute("lang", figure.ownerDocument.documentElement.lang === "en" ? "en" : "de");
      }
      image.replaceWith(svg);
      const unmountPortraitLayout = mountPortraitSvgLayout(svg);
      const slide = figure.closest("section");
      const unmountSteps = hasAuthoredSvgBuild(uri) || (slide && stagedTalkSections?.has(slide))
        ? mountSvgSteps(figure, svg) : undefined;
      cleanup.push(() => {
        unmountSteps?.();
        unmountPortraitLayout();
        svg.replaceWith(image);
      });
    } catch {
      // Accessible image remains; an unsupported SVG never becomes inline markup.
      figure.dataset.mediaEnhancement = "static-fallback";
    }
  }
  return () => { for (const remove of cleanup.reverse()) remove(); };
}
