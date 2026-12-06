import fs from "node:fs";
import { validateCanonicalRuntimeArtifact } from "../packages/core/src/canonical-runtime.ts";
import { resolvePresentationCollection } from "../packages/core/src/presentation-collection.ts";

const artifact = JSON.parse(fs.readFileSync(process.argv[2]!, "utf8"));
validateCanonicalRuntimeArtifact(artifact);
const collection = artifact.presentationCollection;
if (collection.id !== process.argv[3]) throw new Error("Collection identity mismatch");
resolvePresentationCollection(collection, artifact.sceneDocuments.map((d: {id: string; sourcePathId: string; scenes: {id: string}[]}) => ({
  id: d.id, pathId: d.sourcePathId, sceneIds: d.scenes.map(s => s.id), runtime: "",
})), artifact.sceneDocumentBindings);
// Preserve canonical RDF identifiers, provenance and asset paths unchanged.
// The publication restriction applies to audience-visible titles, labels,
// descriptions, narration, and to promotional text within source-code excerpts.
// A source IRI is not an assertion that a product name should appear in copy.
const CANONICAL_SOURCE_IRI = /https:\/\/cogniflow\.odea-project\.org\/[A-Za-z0-9_./#%~-]+/g;
const FORBIDDEN_BRAND = /cogniflow/i;
const WORKSHOP_COLLECTION_ID = "https://w3id.org/project-chemie-digital/resource/cogniflow-vision";
const WORKSHOP_ID = "https://w3id.org/project-chemie-digital/resource/talk-cogniflow-workshop-2026";
const WORKSHOP_DOCUMENT_ID = "ex:path-talk-cogniflow-workshop-2026--scene-document";
const workshopCollection = collection.id === WORKSHOP_COLLECTION_ID;
if (workshopCollection
  ? collection.talks.length !== 1 || collection.talks[0]?.id !== WORKSHOP_ID
  : collection.talks.some((talk: {id: string}) => talk.id === WORKSHOP_ID)) {
  throw new Error("The CogniFlow workshop must use its dedicated direct collection");
}
const WORKSHOP_TITLES = new Set([
  "CogniFlow als Baukasten",
  "CogniFlow as a modular toolkit",
  "CogniFlow",
  "CogniFlow: Einführung und Vision",
  "CogniFlow: Introduction and Vision",
  "Erster CogniFlow Workshop",
  "First CogniFlow Workshop",
  "Cogniflow [Stonecastle] - Modulkarte",
  "Cogniflow [Stonecastle] - Module Map",
]);
const VISIBLE_TEXT_FIELDS = new Set([
  "title", "shortTitle", "subtitle", "name", "eventName", "label", "description", "text", "term",
  "narration", "prompt", "alternativeText", "body",
]);
function assertPublicPresentationPolicy(value: unknown): void {
  const check = (node: unknown, path: string, key?: string, workshop = false): void => {
    if (typeof node === "string") {
      if (key && VISIBLE_TEXT_FIELDS.has(key) && FORBIDDEN_BRAND.test(node)
        && !(workshop && WORKSHOP_TITLES.has(node))) {
        throw new Error(`Internal branding in presentation text at ${path}`);
      }
      if (key === "code" || key === "fallback") {
        // Inspectable TriG retains authoritative vocabulary IRIs.
        const proseOnly = node.replaceAll(CANONICAL_SOURCE_IRI, "");
        if (FORBIDDEN_BRAND.test(proseOnly)) {
          throw new Error(`Unrelated internal branding in public presentation transport at ${path}`);
        }
      }
      return;
    }
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      node.forEach((item, index) => check(item, `${path}[${index}]`, undefined, workshop));
    } else {
      const id = (node as { id?: string }).id;
      const workshopRecord = workshopCollection && ((path === "collection" && id === WORKSHOP_COLLECTION_ID)
        || (path.startsWith("collection.talks[") && key === undefined && id === WORKSHOP_ID)
        || (path.startsWith("sceneDocuments[") && key === undefined && id === WORKSHOP_DOCUMENT_ID));
      for (const [field, child] of Object.entries(node)) {
        check(child, `${path}.${field}`, key === "translations" ? "text" : field, workshop || workshopRecord);
      }
    }
  };
  // Do not mistake machine-readable snapshot identifiers or reference URLs for
  // displayed labels. The scoped canonical snapshot is separately validated.
  check((value as {presentationCollection?: unknown}).presentationCollection, "collection");
  check((value as {sceneDocuments?: unknown}).sceneDocuments, "sceneDocuments");
  check((value as {teachingOfferingDocuments?: unknown}).teachingOfferingDocuments, "teachingOfferings");
}
assertPublicPresentationPolicy(artifact);
console.log(JSON.stringify({ title: collection.title }));
