/** @type {Readonly<Record<string, string>>} */
const categoryPaths = {
  "cd:TitleSlide": "M3 5h18v14H3z M7 10h10m-10 4h6",
  "cd:ChapterSlide": "M6 3h12v18l-6-4-6 4z",
  "cd:UseCaseSlide": "M8 5V3h8v2 M5 5h14v16H5z M8 13l3 3 5-6",
  "cd:ExplorationSlide": "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6",
  "cd:DerivationSlide": "M4 5h5v5H4z M15 14h5v5h-5z M9 7.5h8.5V14",
  "cd:WorkedCalculationSlide": "M5 3h14v18H5z M8 7h8 M8 12h2m4 0h2m-8 5h2m4 0h2",
  "cd:InterpretationSlide": "M4 4h16v12H10l-6 4z M8 10l3 3 5-6",
};

/**
 * @param {Document} document
 * @param {string} kind
 * @param {string} label
 */
export function createTeachingCategory(document, kind, label) {
  if (!Object.hasOwn(categoryPaths, kind)) return null;
  const badge = document.createElement("span");
  badge.className = "pcd-teaching-category";
  badge.dataset.teachingCategory = kind;
  badge.title = label;
  badge.setAttribute("role", "img");
  badge.setAttribute("aria-label", label);
  const namespace = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(namespace, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(namespace, "path");
  path.setAttribute("d", categoryPaths[kind]);
  icon.append(path);
  badge.append(icon);
  return badge;
}
