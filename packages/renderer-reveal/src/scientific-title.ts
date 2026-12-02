import { validatePresentationTitle, type PresentationTitleMetadata } from "../../core/src/presentation-metadata.ts";

function escape(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

/** Standard layout for any semantically authored scientific work, not a talk-specific slide. */
export function renderScientificTitle(
  metadata: PresentationTitleMetadata,
  assetUrl: (uri: string) => string = uri => uri,
  language: "de" | "en" = metadata.german ? "de" : "en",
): string {
  validatePresentationTitle(metadata);
  const event = metadata.event;
  const german = language === "de" ? metadata.german : undefined;
  const localized = german ?? metadata;
  const shortTitle = metadata.shortTitle;
  const heading = shortTitle && localized.title.startsWith(shortTitle + ": ")
    ? `<h1 aria-label="${escape(localized.title)}">
      <span class="scientific-title-wordmark">${Array.from(shortTitle, letter => `<span>${escape(letter)}</span>`).join("")}</span><span hidden>: </span><span class="scientific-title-continuation">${escape(localized.title.slice(shortTitle.length + 2))}</span>
    </h1>`
    : `<h1>${escape(localized.title)}</h1>`;
  const date = event?.date && metadata.german
    ? new Intl.DateTimeFormat(language === "de" ? "de-DE" : "en-GB", { dateStyle: "long", timeZone: "UTC" })
      .format(new Date(event.date))
    : event?.date;
  const funders = metadata.logos.filter(logo => logo.funder);
  const partners = metadata.logos.filter(logo => !logo.funder);
  const renderLogo = (logo: PresentationTitleMetadata["logos"][number]) => logo.uri
      ? `<span class="scientific-title-logo"><img class="logo-light" src="${escape(assetUrl(logo.uri))}" alt="${escape(logo.label)}">${logo.darkUri && !funders.length ? `<img class="logo-dark" src="${escape(assetUrl(logo.darkUri))}" alt="${escape(logo.label)}">` : ""}</span>`
      : `<span class="scientific-title-logo-placeholder">${escape(logo.label)}</span>`;
  return `<div class="scientific-title" data-presentation-id="${escape(metadata.id)}"${metadata.german ? ` lang="${language}"` : ""}>
    ${event ? `<p class="scientific-title-event">${escape(german?.eventName ?? event.name)}</p>` : ""}
    ${heading}
    ${localized.subtitle ? `<p class="scientific-title-subtitle">${escape(localized.subtitle)}</p>` : ""}
    ${date || event?.location ? `<p>${escape([date, event?.location].filter(Boolean).join(" · "))}</p>` : ""}
    <ol class="scientific-title-authors" aria-label="${german ? "Vortragende" : "Authors"}">${metadata.authors.map(author => `<li data-author-id="${escape(author.id)}"><strong>${escape(author.name)}</strong>${author.affiliations.map(a => `<span class="scientific-title-affiliation" data-affiliation-id="${escape(a.id)}">${(german && a.germanLines ? a.germanLines : a.lines).map(escape).join("<br>")}</span>`).join("")}</li>`).join("")}</ol>
    ${partners.length ? `<div class="scientific-title-logos" aria-label="${german ? "Logos der Projektpartner" : "Institutional and project logos"}">${partners.map(renderLogo).join("")}</div>` : ""}
    ${funders.length ? `<div class="scientific-title-funding"><p>${german ? "Gefördert durch" : "Funded by"}</p><div>${funders.map(renderLogo).join("")}</div></div>` : ""}
  </div>`;
}
