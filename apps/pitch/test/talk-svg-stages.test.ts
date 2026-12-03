import assert from "node:assert/strict";
import test from "node:test";
import { mountTalkSvgStages, parseTalkSvgStages, talkSvgStageUrl } from "../src/talk-svg-stages.ts";
import { initialPresentationStep, mountPresentationStepRuntime } from "../src/presentation-step-runtime.ts";

const base = "https://example.test/talks/index.html";

test("only explicitly opted-in same-origin SVG media are staged", () => {
  assert.deepEqual(parseTalkSvgStages("/talks-eglv/scene.svg?stages=3", base), {
    url: "https://example.test/talks/talks-eglv/scene.svg?stages=3", count: 3,
  });
  for (const uri of ["scene.svg", "scene.svg?stages=0", "scene.svg?stages=-1", "scene.svg?stages=1.5",
    "scene.svg?stages=01", "scene.svg?stages=1001", "scene.svg?stages=Infinity",
    "scene.svg?stages=2&stages=3", "scene.svg?stages=2&other=1", "scene.svg?stages=2#stage-1",
    "scene.png?stages=2", "https://other.test/scene.svg?stages=2", "//other.test/scene.svg?stages=2",
    "data:image/svg+xml,<svg/>", "javascript:alert(1)"]) {
    assert.equal(parseTalkSvgStages(uri, base), undefined, uri);
  }
});

test("stage zero is the authored default, subsequent hashes clamp in both directions", () => {
  const stages = parseTalkSvgStages("scene.svg?stages=3", base)!;
  for (const [step, suffix] of [[0, ""], [1, "#stage-1"], [3, "#stage-3"], [2, "#stage-2"],
    [-1, ""], [99, "#stage-3"], [NaN, ""], [Infinity, ""], [1.9, "#stage-1"]] as const) {
    assert.equal(talkSvgStageUrl(stages, step), stages.url + suffix);
  }
});

class Attributes extends EventTarget {
  readonly attributes = new Map<string, string>();
  readonly dataset: Record<string, string> = {};
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  hasAttribute(name: string): boolean { return this.attributes.has(name); }
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  removeAttribute(name: string): void { this.attributes.delete(name); }
}

function fixture(uri = "scene.svg?stages=3") {
  const image = new Attributes();
  image.setAttribute("src", uri);
  image.setAttribute("alt", "Authored accessible description");
  const figure = new Attributes();
  figure.dataset.mediaUri = uri;
  let visible = 0;
  const slide = {
    querySelectorAll: () => Array.from({ length: visible }, () => ({ dataset: { pcdStepFor: "svg" } })),
    getAttribute: () => null,
  };
  Object.assign(figure, { querySelector: () => image, closest: () => slide });
  const root = {
    querySelectorAll: () => [figure],
    querySelector: () => slide,
  } as unknown as HTMLElement;
  return { image, figure, root, setVisible: (count: number) => { visible = count; } };
}

test("shared Reveal lifecycle drives forward/reverse stages and slide reentry without replacing img", () => {
  const { root, image, figure, setVisible } = fixture();
  const remove = mountTalkSvgStages(root, base);
  assert.equal(initialPresentationStep(figure as unknown as Element), 0);
  assert.equal(figure.getAttribute("data-presentation-step-count"), "3");
  figure.setAttribute("data-presentation-step-id", "svg");
  const listeners = new Map<string, () => void>();
  const unmountRuntime = mountPresentationStepRuntime(root, {
    on: (event, listener) => { listeners.set(event, listener); },
    off: event => { listeners.delete(event); },
  });
  const url = "https://example.test/talks/scene.svg?stages=3";
  assert.equal(image.getAttribute("src"), url);
  for (const step of [1, 2, 3, 2, 1, 0]) {
    setVisible(step);
    listeners.get(step > 1 ? "fragmentshown" : "fragmenthidden")!();
    assert.equal(image.getAttribute("src"), url + (step ? `#stage-${step}` : ""));
  }
  setVisible(3);
  listeners.get("slidechanged")!();
  assert.equal(image.getAttribute("src"), url + "#stage-3");
  assert.equal(image.getAttribute("alt"), "Authored accessible description");
  unmountRuntime();
  assert.equal(listeners.size, 0);
  remove(); remove();
  assert.equal(image.getAttribute("src"), "scene.svg?stages=3");
  assert.equal(figure.getAttribute("data-presentation-step-host"), null);
  assert.equal(figure.getAttribute("data-talk-svg-stages"), null);
  figure.dispatchEvent(new CustomEvent("pcd-presentation-step", { detail: { step: 2 } }));
  assert.equal(image.getAttribute("src"), "scene.svg?stages=3");
});

test("layer mode preserves the base and the earlier overlays across forward and reverse clicks", () => {
  const uri = "scene.svg?stages=3&mode=layers";
  assert.equal(parseTalkSvgStages(uri, base)?.layered, true);
  assert.equal(parseTalkSvgStages("scene.svg?stages=25&mode=layers", base), undefined);
  assert.equal(parseTalkSvgStages("scene.svg?stages=3&mode=layers&mode=layers", base), undefined);
  const { root, figure, image } = fixture(uri);
  const overlays = new Set<Attributes>();
  Object.assign(figure, {
    ownerDocument: {
      createElement: () => {
        const overlay = new Attributes();
        return Object.assign(overlay, { remove: () => overlays.delete(overlay) });
      },
    },
    append: (overlay: Attributes) => overlays.add(overlay),
  });
  const remove = mountTalkSvgStages(root, base);
  const setStep = (step: number) => figure.dispatchEvent(new CustomEvent("pcd-presentation-step", { detail: { step } }));
  assert.equal(figure.getAttribute("data-talk-svg-stages"), "layers");
  const start = image.getAttribute("src");
  assert.ok(start && !new URL(start).hash);
  setStep(1);
  const first = [...overlays][0];
  assert.equal(first.getAttribute("src"), start + "&layer=1#stage-1");
  assert.equal(first.getAttribute("alt"), "");
  assert.equal(first.getAttribute("aria-hidden"), "true");
  setStep(3);
  assert.deepEqual([...overlays].map(overlay => overlay.getAttribute("data-talk-svg-layer")), ["1", "2", "3"]);
  assert.equal([...overlays][0], first);
  assert.equal(image.getAttribute("src"), start);
  setStep(1);
  assert.deepEqual([...overlays], [first]);
  assert.equal(image.getAttribute("src"), start);
  remove();
  assert.equal(overlays.size, 0);
  assert.equal(image.getAttribute("src"), uri);
});

test("ordinary and external SVGs retain their existing enhancement path", () => {
  for (const uri of ["scene.svg", "https://other.test/scene.svg?stages=3"]) {
    const { root, image, figure } = fixture(uri);
    mountTalkSvgStages(root, base)();
    assert.equal(image.getAttribute("src"), uri);
    assert.equal(figure.getAttribute("data-presentation-step-count"), null);
  }
});
