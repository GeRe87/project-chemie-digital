interface SvgContinuityDeck {
  getCurrentSlide(): HTMLElement | null | undefined;
  getSlide(horizontal: number, vertical: number): HTMLElement | null | undefined;
  isOverview(): boolean;
}

interface SharedArtwork {
  readonly svg: SVGSVGElement;
  readonly shape: SVGGElement;
  readonly slide: HTMLElement;
}

function artwork(shape: SVGGElement): SharedArtwork | undefined {
  const svg = shape.ownerSVGElement;
  const slide = svg?.closest<HTMLElement>("section");
  return svg && slide ? { svg, shape, slide } : undefined;
}

function placeAt(node: SVGSVGElement | HTMLElement, rect: DOMRect): void {
  Object.assign(node.style, {
    position: "absolute",
    left: `${rect.left}px`, top: `${rect.top}px`,
    width: `${rect.width}px`, height: `${rect.height}px`,
    margin: "0",
  });
}

function headingSnapshot(heading: HTMLHeadingElement): HTMLHeadingElement {
  const copy = heading.cloneNode(true) as HTMLHeadingElement;
  const rect = heading.getBoundingClientRect();
  const computed = getComputedStyle(heading);
  const scale = heading.offsetWidth ? rect.width / heading.offsetWidth : 1;
  copy.removeAttribute("id");
  placeAt(copy, rect);
  Object.assign(copy.style, {
    color: computed.color, fontFamily: computed.fontFamily, fontWeight: computed.fontWeight,
    fontSize: `${parseFloat(computed.fontSize) * scale}px`,
    lineHeight: Number.isFinite(parseFloat(computed.lineHeight)) ? `${parseFloat(computed.lineHeight) * scale}px` : computed.lineHeight,
    textAlign: computed.textAlign, textTransform: computed.textTransform,
  });
  return copy;
}

function withoutPlacement(shape: SVGGElement): SVGGElement {
  const clone = shape.cloneNode(true) as SVGGElement;
  clone.removeAttribute("transform");
  clone.removeAttribute("data-portrait-transform");
  return clone;
}

function cssMatrix(matrix: DOMMatrix): string {
  return `matrix(${matrix.a},${matrix.b},${matrix.c},${matrix.d},${matrix.e},${matrix.f})`;
}

export function mountTeachingSvgContinuity(root: HTMLElement, deck: SvgContinuityDeck, animate: boolean): () => void {
  const pairs = new Map<HTMLElement, { from: SharedArtwork; to: SharedArtwork }>();
  const copies: Array<() => void> = [];
  for (const shape of root.querySelectorAll<SVGGElement>(".teaching-svg g[data-svg-continuity-source]")) {
    const key = shape.getAttribute("data-svg-continuity-source")!;
    const slot = root.querySelector<SVGGElement>(`.teaching-svg g[data-svg-continuity-slot="${CSS.escape(key)}"]`);
    const from = artwork(shape);
    if (!slot || !from) continue;
    const clone = withoutPlacement(shape);
    clone.removeAttribute("data-svg-continuity-source");
    slot.append(clone);
    const to = artwork(clone);
    if (!to || from.slide === to.slide) {
      clone.remove();
      continue;
    }
    shape.setAttribute("data-svg-continuity-artwork", "");
    clone.setAttribute("data-svg-continuity-artwork", "");
    to.svg.setAttribute("data-svg-continuity-ready", "");
    pairs.set(from.slide, { from, to });
    pairs.set(to.slide, { from: to, to: from });
    copies.push(() => {
      clone.remove();
      shape.removeAttribute("data-svg-continuity-artwork");
      to.svg.removeAttribute("data-svg-continuity-ready");
    });
  }
  if (!animate || !pairs.size) return () => copies.forEach(remove => remove());

  const doc = root.ownerDocument;
  const reveal = root.closest(".reveal")!;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let pending: { to: SharedArtwork; overlay: HTMLElement; stage: SVGSVGElement; start: DOMMatrix } | undefined;
  let running: (() => void) | undefined;

  const finish = () => {
    if (pending) {
      pending.overlay.remove();
      pending.to.slide.removeAttribute("data-svg-continuity-arrival");
    }
    pending = undefined;
    running?.();
    running = undefined;
    root.removeAttribute("data-svg-continuity-transition");
  };
  const before = (event: Event) => {
    finish();
    if (motion.matches || deck.isOverview() || doc.body.dataset.presentationMode === "script") return;
    const current = deck.getCurrentSlide();
    const pair = current && pairs.get(current);
    const { indexh, indexv } = event as Event & { indexh: number; indexv: number };
    if (!pair || deck.getSlide(indexh, indexv) !== pair.to.slide) return;
    const start = pair.from.shape.getScreenCTM();
    if (!start) return;

    const overlay = doc.createElement("div");
    overlay.className = "teaching-svg-continuity";
    overlay.setAttribute("aria-hidden", "true");
    const ghost = pair.from.svg.cloneNode(true) as SVGSVGElement;
    ghost.classList.add("teaching-svg-continuity-ghost");
    ghost.querySelector("[data-svg-continuity-artwork]")?.remove();
    placeAt(ghost, pair.from.svg.getBoundingClientRect());
    const heading = pair.from.slide.querySelector<HTMLHeadingElement>("h2");
    overlay.append(ghost);
    if (heading) overlay.append(headingSnapshot(heading));

    const stage = doc.createElementNS(pair.from.svg.namespaceURI!, "svg") as SVGSVGElement;
    stage.classList.add("teaching-svg", "teaching-svg-continuity-stage");
    stage.setAttribute("lang", pair.from.svg.getAttribute("lang") ?? "de");
    const drawingStyle = getComputedStyle(pair.from.shape);
    stage.setAttribute("font-family", drawingStyle.fontFamily);
    stage.setAttribute("stroke-linecap", drawingStyle.strokeLinecap);
    stage.setAttribute("stroke-linejoin", drawingStyle.strokeLinejoin);
    const figure = withoutPlacement(pair.from.shape);
    figure.style.transform = cssMatrix(start);
    stage.append(figure);
    overlay.append(stage);
    doc.body.append(overlay);
    root.setAttribute("data-svg-continuity-transition", "");
    pair.to.slide.setAttribute("data-svg-continuity-arrival", "");
    pending = { to: pair.to, overlay, stage, start };
    const prepared = pending;
    requestAnimationFrame(() => { if (pending === prepared) finish(); });
  };
  const changed = () => {
    if (!pending) return;
    const { to, overlay, stage, start } = pending;
    if (deck.getCurrentSlide() !== to.slide) {
      finish();
      return;
    }
    const end = to.shape.getScreenCTM();
    if (!end) {
      finish();
      return;
    }
    pending = undefined;
    to.shape.setAttribute("data-svg-continuity-hidden", "");
    const figure = stage.firstElementChild as SVGGElement;
    const travel = figure.animate([
      { transform: cssMatrix(start) }, { transform: cssMatrix(start), offset: .13 }, { transform: cssMatrix(end) },
    ], {
      duration: 1050, easing: "cubic-bezier(.36,.04,.18,1)", fill: "both",
    });
    const ghost = overlay.querySelector(".teaching-svg-continuity-ghost")!;
    const fade = [
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 535, easing: "ease-in-out", fill: "both" }),
      ...Array.from(ghost.querySelectorAll(".teaching-svg-build > g.is-visible:not(:first-of-type)"))
        .map(node => node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "ease-out", fill: "both" })),
    ];
    const oldHeading = overlay.querySelector("h2");
    if (oldHeading) fade.push(oldHeading.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 225, easing: "ease-out", fill: "both" }));
    const heading = to.slide.querySelector("h2");
    const fadeIn = [to.svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 605, easing: "ease-in-out", fill: "both" })];
    if (heading) fadeIn.push(heading.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: 210, duration: 295, easing: "ease-in-out", fill: "both",
    }));
    running = () => {
      overlay.remove();
      to.shape.removeAttribute("data-svg-continuity-hidden");
      for (const animation of [travel, ...fade, ...fadeIn]) animation.cancel();
    };
    const completed = running;
    travel.finished.then(() => { if (running === completed) finish(); }, () => {});
  };

  reveal.addEventListener("beforeslidechange", before);
  reveal.addEventListener("slidechanged", changed);
  reveal.addEventListener("fragmentshown", finish);
  window.addEventListener("resize", finish);
  const preferences = new MutationObserver(finish);
  preferences.observe(doc.documentElement, { attributeFilter: ["lang"] });
  preferences.observe(doc.body, { attributeFilter: ["data-presentation-theme"] });
  return () => {
    finish();
    reveal.removeEventListener("beforeslidechange", before);
    reveal.removeEventListener("slidechanged", changed);
    reveal.removeEventListener("fragmentshown", finish);
    window.removeEventListener("resize", finish);
    preferences.disconnect();
    copies.forEach(remove => remove());
  };
}
