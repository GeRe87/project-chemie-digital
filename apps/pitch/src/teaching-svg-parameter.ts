const number = "-?\\d{1,4}(?:\\.\\d{1,6})?";
const rangePattern = new RegExp("^" + number + "(?:," + number + "){3}$", "u");
const binding = "(?:y1|y2|cy|text):" + number + ":" + number;
const bindingPattern = new RegExp("^" + binding + "(?:," + binding + ")?$", "u");

export function validTeachingParameterAttribute(name: string, value: string): boolean {
  if (name === "data-teaching-parameter") return rangePattern.test(value);
  if (name === "data-parameter-binding") return bindingPattern.test(value);
  return (name === "data-parameter-label" || name === "data-parameter-result") && value.trim().length > 0 && value.length <= 80;
}

/** A single bounded slider updates numeric attributes on authored SVG marks. */
export function mountTeachingSvgParameter(svg: SVGSVGElement): () => void {
  const range = svg.getAttribute("data-teaching-parameter");
  const label = svg.getAttribute("data-parameter-label");
  const parent = svg.parentElement;
  if (!range || !rangePattern.test(range) || !label || !parent) return () => {};

  const [min, max, initial, step] = range.split(",").map(Number) as [number, number, number, number];
  if (max <= min || initial < min || initial > max || step <= 0 || (max - min) / step > 1000) return () => {};

  const marks = Array.from(svg.querySelectorAll("[data-parameter-binding]")).flatMap(element => {
    const specification = element.getAttribute("data-parameter-binding") ?? "";
    if (!bindingPattern.test(specification)) return [];
    return specification.split(",").flatMap(part => {
      const [attribute, offset, slope] = part.split(":") as [string, string, string];
      const tag = element.localName;
      const supported = tag === "line" && (attribute === "y1" || attribute === "y2")
        || tag === "circle" && attribute === "cy"
        || (tag === "text" || tag === "tspan") && attribute === "text";
      return supported ? [{ element, attribute, offset: Number(offset), slope: Number(slope) }] : [];
    });
  });
  if (!marks.length) return () => {};

  const document = svg.ownerDocument;
  const controls = document.createElement("div");
  controls.className = "pcd-svg-parameter";
  const caption = document.createElement("label");
  const input = document.createElement("input");
  const output = document.createElement("output");
  const summary = document.createElement("span");
  summary.className = "pcd-parameter-summary";
  summary.setAttribute("role", "status");
  const reset = document.createElement("button");
  input.type = "range";
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(initial);
  caption.append(label, input);
  reset.type = "button";
  reset.textContent = "Reset";
  output.setAttribute("aria-live", "off");
  controls.append(caption, output, reset, summary);
  parent.append(controls);

  const update = () => {
    const parameter = input.valueAsNumber;
    output.value = String(parameter);
    input.setAttribute("aria-valuetext", String(parameter));
    const results: string[] = [];
    for (const { element, attribute, offset, slope } of marks) {
      const value = String(Number((offset + slope * parameter).toFixed(4)));
      if (attribute === "text") {
        element.textContent = value;
        const result = element.getAttribute("data-parameter-result");
        if (result) results.push(`${result} ${value}`);
      }
      else element.setAttribute(attribute, value);
    }
    if (results.length) summary.textContent = results.join(". ") + ".";
  };
  const resetValue = () => {
    input.value = String(initial);
    update();
  };
  input.addEventListener("input", update);
  input.addEventListener("keydown", event => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) {
      event.stopPropagation();
    }
  });
  reset.addEventListener("click", resetValue);
  update();
  return () => controls.remove();
}
