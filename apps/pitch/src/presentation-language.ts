import type { SceneDocument } from "../../../packages/core/src/scene-document.ts";
import { renderScientificTitle } from "../../../packages/renderer-reveal/src/scientific-title.ts";
import { resolvePublicAssetUrl } from "./public-asset-url.ts";

export function mountPresentationLanguage(
  root: HTMLElement,
  controls: HTMLElement,
  documents: readonly SceneDocument[],
  onChange: () => void,
): () => void {
  const titles = documents.flatMap(document => document.scenes)
    .filter(scene => scene.presentationTitle?.german);
  if (!titles.length) return () => undefined;

  const group = document.createElement("div");
  group.className = "pcd-language-switch";
  group.setAttribute("role", "group");
  const languages = [["de", "Deutsch"], ["en", "English"]] as const;
  const buttons = languages.map(([code, name]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = code.toUpperCase();
    button.lang = code;
    button.setAttribute("aria-label", name);
    return button;
  });
  const initialDocumentLanguage = document.documentElement.lang;
  const initialDocumentTitle = document.title;
  const setLanguage = (language: "de" | "en") => {
    document.documentElement.lang = language;
    group.setAttribute("aria-label", language === "de" ? "Vortragssprache" : "Presentation language");
    for (const [index, [code]] of languages.entries()) {
      buttons[index]!.setAttribute("aria-pressed", String(code === language));
    }
    for (const [index, scene] of titles.entries()) {
      const section = root.querySelector<HTMLElement>(`section#${CSS.escape(scene.id)}`);
      if (!section) continue;
      const metadata = scene.presentationTitle!;
      const title = language === "de" ? metadata.german!.title : metadata.title;
      section.innerHTML = renderScientificTitle(metadata, resolvePublicAssetUrl, language);
      section.setAttribute("aria-label", title);
      if (index === 0) document.title = title;
    }
    for (const node of root.querySelectorAll<HTMLElement>("[data-translation-de][data-translation-en]")) {
      const translation = node.getAttribute(`data-translation-${language}`)!;
      if (node.tagName === "H2") {
        node.textContent = translation;
      } else {
        node.querySelector("img")?.setAttribute("alt", translation);
        node.querySelector("svg,video")?.setAttribute("aria-label", translation);
        node.querySelector("svg")?.setAttribute("lang", language);
      }
    }
    onChange();
  };
  for (const [index, [code]] of languages.entries()) {
    buttons[index]!.addEventListener("click", () => {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", code);
      history.replaceState(history.state, "", url);
      setLanguage(code);
    });
  }
  group.append(...buttons);
  controls.prepend(group);
  setLanguage(new URLSearchParams(location.search).get("lang") === "en" ? "en" : "de");
  return () => {
    group.remove();
    document.documentElement.lang = initialDocumentLanguage;
    document.title = initialDocumentTitle;
  };
}
