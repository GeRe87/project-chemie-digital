import { resolvePresentationCollection, type PresentationCollection } from "../../../packages/core/src/presentation-collection.ts";
import type { CanonicalRuntimeSceneDocumentBinding } from "../../../packages/core/src/canonical-runtime.ts";
export type { PresentationCollection } from "../../../packages/core/src/presentation-collection.ts";
import { resolvePublicAssetUrl } from "./public-asset-url.ts";

export interface WorldDocument { readonly id: string; readonly pathId: string; readonly sceneIds: readonly string[]; readonly runtime: string }

export function resolveTalks(collection: PresentationCollection, documents: readonly WorldDocument[], bindings: readonly CanonicalRuntimeSceneDocumentBinding[]) {
  return resolvePresentationCollection(collection, documents, bindings);
}

const escape = (v: string) => v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const graphicalAbstracts = new Map([
  ["https://w3id.org/project-chemie-digital/resource/talk-eglv-forum-wissen-2026", {
    file: "abstract-forum-wissen.svg",
    alt: "An industrial discharge enters a river. A marked sampling point leads to a chemical fingerprint with one highlighted signal.",
  }],
  ["https://w3id.org/project-chemie-digital/resource/talk-environmental-health-2026", {
    file: "abstract-environmental-health.svg",
    alt: "Microplastic particles, a checked record of the processing steps, and the resulting analytical signal.",
  }],
  ["https://w3id.org/project-chemie-digital/resource/talk-microplastics-ted-gc-ms", {
    file: "abstract-gerstel.svg",
    alt: "A heated sample chamber feeds a transfer line. The analytical result is shown as a chromatogram with separated peaks.",
  }],
]);

function renderTalkCard(talk: ReturnType<typeof resolveTalks>[number]): string {
  const abstract = graphicalAbstracts.get(talk.id);
  return `<li><article class="pitch-world-card">
    ${abstract ? `<img class="talks-card-abstract" src="${escape(resolvePublicAssetUrl(`/talks-assets/${abstract.file}`))}" alt="${escape(abstract.alt)}" width="360" height="144">` : ""}
    <div class="talks-card-content">
      ${talk.event ? `<p class="talks-card-event">${escape(talk.event.name)}</p>` : ""}
      <h2>${escape(talk.title)}</h2>
      <div class="talks-card-actions">
        <button type="button" class="pitch-world-start" data-scene-document-id="${escape(talk.document.id)}">Open presentation <span aria-hidden="true">→</span></button>
        ${talk.document.id === "ex:path-talk-environmental-health-2026--scene-document"
          ? '<a href="/microplastics-eh2026/">Watch with narration</a>'
          : ""}
      </div>
    </div>
  </article></li>`;
}

export function renderTalksWorld(collection: PresentationCollection, talks: ReturnType<typeof resolveTalks>): string {
  return `<section class="talks-world" aria-labelledby="pitch-course-world-title">
    <p class="pitch-world-kicker">SCIENTIFIC PRESENTATIONS</p>
    <h1 id="pitch-course-world-title" tabindex="-1">${escape(collection.title)}</h1>
    <p>Select a talk to enter its presentation.</p>
    <ol class="talks-world-grid">${talks.map(renderTalkCard).join("")}</ol>
    <p class="talks-reference">Reference: <a href="https://chemometrics.odea-project.org/">Chemometrics course ↗</a></p>
    <p><a href="${escape(resolvePublicAssetUrl("course-runtime/static-course.html"))}">Read static presentation</a></p>
  </section>`;
}
