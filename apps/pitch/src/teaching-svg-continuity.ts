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

interface ArtworkPair {
  readonly key: string;
  readonly from: SharedArtwork;
  readonly to: SharedArtwork;
}

interface ArtworkFlight {
  readonly to: SharedArtwork;
  readonly figure: SVGGElement;
  readonly start: DOMMatrix;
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
  const pairs: ArtworkPair[] = [];
  const copies: Array<() => void> = [];
  for (const slot of root.querySelectorAll<SVGGElement>(".teaching-svg g[data-svg-continuity-slot]")) {
    const key = slot.getAttribute("data-svg-continuity-slot")!;
    const target = artwork(slot);
    if (!target) continue;
    // Visit slots in slide order so a shape copied to one slide can travel on to the next.
    const shape = Array.from(root.querySelectorAll<SVGGElement>(`.teaching-svg g[data-svg-continuity-source="${CSS.escape(key)}"]`))
      .findLast(candidate => candidate.closest("section") !== target.slide
        && Boolean(candidate.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING));
    const from = shape && artwork(shape);
    if (!from) continue;
    const clone = withoutPlacement(from.shape);
    clone.removeAttribute("data-svg-continuity-source");
    clone.removeAttribute("data-svg-continuity-slot");
    slot.append(clone);
    const to = { ...target, shape: clone };
    from.shape.setAttribute("data-svg-continuity-artwork", key);
    clone.setAttribute("data-svg-continuity-artwork", key);
    to.svg.setAttribute("data-svg-continuity-ready", "");
    pairs.push({ key, from, to }, { key, from: to, to: from });
    copies.push(() => {
      clone.remove();
      from.shape.removeAttribute("data-svg-continuity-artwork");
      to.svg.removeAttribute("data-svg-continuity-ready");
    });
  }
  if (!animate || !pairs.length) return () => copies.forEach(remove => remove());

  const doc = root.ownerDocument;
  const reveal = root.closest(".reveal")!;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let pending: { slide: HTMLElement; overlay: HTMLElement; flights: ArtworkFlight[] } | undefined;
  let running: (() => void) | undefined;

  const finish = () => {
    if (pending) {
      pending.overlay.remove();
      pending.slide.removeAttribute("data-svg-continuity-arrival");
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
    const { indexh, indexv } = event as Event & { indexh: number; indexv: number };
    const slide = deck.getSlide(indexh, indexv);
    if (!current || !slide) return;
    const moving = pairs.flatMap(pair => {
      if (pair.from.slide !== current || pair.to.slide !== slide
        || getComputedStyle(pair.from.shape).visibility === "hidden") return [];
      const start = pair.from.shape.getScreenCTM();
      return start ? [{ pair, start }] : [];
    });
    if (!moving.length) return;

    const overlay = doc.createElement("div");
    overlay.className = "teaching-svg-continuity";
    overlay.setAttribute("aria-hidden", "true");
    for (const svg of new Set(moving.map(({ pair }) => pair.from.svg))) {
      const ghost = svg.cloneNode(true) as SVGSVGElement;
      ghost.classList.add("teaching-svg-continuity-ghost");
      for (const { pair } of moving) {
        ghost.querySelector(`[data-svg-continuity-artwork="${CSS.escape(pair.key)}"]`)?.remove();
      }
      placeAt(ghost, svg.getBoundingClientRect());
      overlay.append(ghost);
    }
    const heading = current.querySelector<HTMLHeadingElement>("h2");
    if (heading) overlay.append(headingSnapshot(heading));

    const stage = doc.createElementNS(moving[0]!.pair.from.svg.namespaceURI!, "svg") as SVGSVGElement;
    stage.classList.add("teaching-svg", "teaching-svg-continuity-stage");
    stage.setAttribute("lang", moving[0]!.pair.from.svg.getAttribute("lang") ?? "de");
    const flights = moving.map(({ pair, start }) => {
      const drawingStyle = getComputedStyle(pair.from.shape);
      const figure = withoutPlacement(pair.from.shape);
      figure.setAttribute("font-family", drawingStyle.fontFamily);
      figure.setAttribute("stroke-linecap", drawingStyle.strokeLinecap);
      figure.setAttribute("stroke-linejoin", drawingStyle.strokeLinejoin);
      figure.style.transform = cssMatrix(start);
      stage.append(figure);
      return { to: pair.to, figure, start };
    });
    overlay.append(stage);
    doc.body.append(overlay);
    root.setAttribute("data-svg-continuity-transition", "");
    slide.setAttribute("data-svg-continuity-arrival", "");
    pending = { slide, overlay, flights };
    const prepared = pending;
    requestAnimationFrame(() => { if (pending === prepared) finish(); });
  };
  const changed = () => {
    if (!pending) return;
    const { slide, overlay, flights } = pending;
    if (deck.getCurrentSlide() !== slide) {
      finish();
      return;
    }
    const destinations = flights.flatMap(flight => {
      const end = flight.to.shape.getScreenCTM();
      if (!end || getComputedStyle(flight.to.shape).visibility === "hidden") {
        flight.figure.remove();
        return [];
      }
      return [{ ...flight, end }];
    });
    if (!destinations.length) {
      finish();
      return;
    }
    pending = undefined;
    const travel = destinations.map(({ to, figure, start, end }) => {
      to.shape.setAttribute("data-svg-continuity-hidden", "");
      return figure.animate([
        { transform: cssMatrix(start) }, { transform: cssMatrix(start), offset: .13 }, { transform: cssMatrix(end) },
      ], { duration: 1050, easing: "cubic-bezier(.36,.04,.18,1)", fill: "both" });
    });
    const fade = Array.from(overlay.querySelectorAll(".teaching-svg-continuity-ghost")).flatMap(ghost => [
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 535, easing: "ease-in-out", fill: "both" }),
      ...Array.from(ghost.querySelectorAll(".teaching-svg-build > g.is-visible:not(:first-of-type)"))
        .map(node => node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "ease-out", fill: "both" })),
    ]);
    const oldHeading = overlay.querySelector("h2");
    if (oldHeading) fade.push(oldHeading.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 225, easing: "ease-out", fill: "both" }));
    const heading = slide.querySelector("h2");
    const fadeIn = Array.from(new Set(destinations.map(({ to }) => to.svg)), svg =>
      svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 605, easing: "ease-in-out", fill: "both" }));
    if (heading) fadeIn.push(heading.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: 210, duration: 295, easing: "ease-in-out", fill: "both",
    }));
    running = () => {
      overlay.remove();
      for (const { to } of destinations) to.shape.removeAttribute("data-svg-continuity-hidden");
      for (const animation of [...travel, ...fade, ...fadeIn]) animation.cancel();
    };
    const completed = running;
    Promise.all(travel.map(animation => animation.finished)).then(() => { if (running === completed) finish(); }, () => {});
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
