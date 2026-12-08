import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { presentationRuntimeSource } from "./runtime-source.ts";
import {
  canonicalDatasetFingerprint,
  canonicalDatasetSnapshot,
  compilePitchSceneDocuments,
  compilePitchSceneDocumentsFromArtifact,
} from "../src/graph-scene-data.ts";

const STANDARD_DEVIATION_PATH_ID = "ex:path-standard-deviation";
import { installNoNetworkGuard, isAllowedLocalRuntimeRequest, mountSceneDocuments, type MinimalElement } from "../src/preview.ts";

class FakeElement implements MinimalElement {
  private html = ""; className = ""; textContent: string | null = null; children: FakeElement[] = []; attributes = new Map<string,string>();
  get innerHTML(): string { return this.html; }
  set innerHTML(value: string) { this.html = value; this.children = []; this.textContent = value.replace(/<[^>]*>/gu,"").replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&quot;",'"').replaceAll("&#39;","'").replaceAll("&amp;","&"); }
  appendChild(node: MinimalElement): void { this.children.push(node as FakeElement); }
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
}

test("authored footer keeps references before one or several teaching statements", () => {
  const source = [{ resourceId: "urn:source" }];
  const heading = { id: "heading", kind: "prose", text: "Experiment", source, intent: { kind: "introduce" } } as const;
  const image = { id: "image", kind: "media-reference", mediaType: "image/svg+xml", uri: "/figure.svg", alternativeText: "Diagram", source } as const;
  const reference = { id: "reference", kind: "media-reference", mediaType: "text/html", uri: "https://example.org/ref", alternativeText: "Reference", source } as const;
  const question = { id: "question", kind: "prose", text: "What changes?", source, intent: { kind: "explain" } } as const;
  const answer = { ...question, id: "answer", text: "The signal increases.",
    disclosure: { mode: "progressive", order: 4, step: 3, triggerResourceId: "urn:source" } } as const;
  for (const footerBlocks of [[question], [question, answer]]) {
    const root = new FakeElement();
    const blocks = [heading, image, ...footerBlocks, reference];
    const layout = { footerBlockIds: footerBlocks.map(block => block.id), source };
    mountSceneDocuments({ root, createElement: () => new FakeElement() }, [{
      version: "1.14", id: "doc", sourcePathId: "urn:path",
      scenes: [{ id: "scene", source, layout, blocks, readingOrder: blocks.map(block => block.id) }],
    }]);
    const footer = root.children[0]!.children.find(child => child.attributes.has("data-authored-footer"))!;
    assert.equal(footer.children[0]!.className, "scene-references");
    assert.deepEqual(footer.children.slice(1).map(child => child.textContent), footerBlocks.map(block => block.text));
    assert.equal(footer.children.length, footerBlocks.length + 1);
    if (footerBlocks.length === 2) {
      assert.equal(footer.children[2]!.attributes.get("data-presentation-disclosure-step"), "3");
    }
  }
});

test("authored footer keeps a formula and visual in the existing composition", () => {
  const source = [{ resourceId: "urn:source" }];
  const blocks = [
    { id: "heading", kind: "prose", text: "Result", source, intent: { kind: "introduce" } },
    { id: "image", kind: "media-reference", mediaType: "image/svg+xml", uri: "/figure.svg", alternativeText: "Diagram", source },
    { id: "formula", kind: "math", expression: "x", spokenText: "x", source },
    { id: "takeaway", kind: "prose", text: "The result increases.", source, intent: { kind: "explain" } },
  ] as const;
  const scene = { id: "scene", source, blocks, readingOrder: blocks.map(block => block.id) };
  const doc = { version: "1.14", id: "doc", sourcePathId: "urn:path" } as const;
  const render = (layout?: { footerBlockIds: string[]; source: typeof source }) => {
    const root = new FakeElement();
    mountSceneDocuments({ root, createElement: () => new FakeElement() }, [{ ...doc, scenes: [{ ...scene, layout }] }]);
    return root.children[0]!;
  };
  const original = render();
  const authored = render({ footerBlockIds: ["takeaway"], source });
  assert.equal(authored.attributes.get("data-composition-profile"), original.attributes.get("data-composition-profile"));
  assert.equal(authored.attributes.get("data-composition-main-count"), original.attributes.get("data-composition-main-count"));
  assert.equal(authored.children.at(-1)?.children[0]?.textContent, "The result increases.");
});

test("symbol legends start collapsed under one keyboard-native Symbols control", () => {
  const source=[{resourceId:"urn:symbol",relationPath:"cd:presentationDefinition"}];
  const block={id:"legend",kind:"definition-list" as const,source,entries:[{id:"z",symbol:true,expression:"z",term:"standardized value",description:"- z: concrete standardized value.\n- Unitless; not a probability.",explanation:"Longer authored context, kept separately.",source}]};
  const heading={id:"heading",kind:"prose" as const,text:"Symbols",intent:{kind:"introduce" as const},source};
  const root=new FakeElement();
  mountSceneDocuments({root,createElement:()=>new FakeElement()},[{version:"1.14",id:"doc",sourcePathId:"urn:path",scenes:[{id:"scene",source,blocks:[heading,block],readingOrder:[heading.id,block.id]}]}]);
  const all=(e:FakeElement):FakeElement[]=>[e,...e.children.flatMap(all)];
   const details=all(root).find(e=>e.className==="symbol-legend-disclosure")!;
  assert.ok(details);assert.equal(details.attributes.has("open"),false);
   assert.equal(details.children[0]!.textContent,"Symbols");
   assert.equal(details.children[1]!.className,"definition-list");
   const explanation=all(details).find(e=>e.className==="symbol-explanation")!;
   assert.match(explanation.innerHTML,/Longer authored context/);
  const visible=all(root).find(e=>e.className==="definition-list-description")!;
  assert.match(visible.innerHTML,/<ul\b/);assert.match(visible.innerHTML,/not a probability/);
  assert.equal(details.attributes.get("data-presentation-interactive"),"true");
});

test("authored topic is stable source-linked context outside content composition", () => {
  const block = { id: "heading", kind: "prose" as const, text: "A specific step", intent: { kind: "introduce" as const }, source: [{ resourceId: "urn:heading" }] };
  const scene = { id: "generic-scene", source: [{ resourceId: "urn:scene" }], blocks: [block], readingOrder: [block.id] };
  const root = new FakeElement();
  const topic = { label: "Sampling · Student-t", source: [{ resourceId: "urn:subject", relationPath: "dct:subject" }] };
  mountSceneDocuments({ root, createElement: () => new FakeElement() }, [{ version: "1.13", id: "doc", sourcePathId: "urn:path", scenes: [{ ...scene, topic }] }]);
  const section = root.children[0]!;
  const context = section.children.find(child => child.className === "scene-topic")!;
  assert.equal(context.textContent, topic.label);
  assert.equal(context.attributes.get("data-relation-path"), "dct:subject");
  assert.equal(section.attributes.get("aria-describedby"), "generic-scene-topic");
  assert.equal(section.children.filter(child => child.attributes.get("data-component-kind") === "heading").length, 1);
  mountSceneDocuments({ root, createElement: () => new FakeElement() }, [{ version: "1.0", id: "doc", sourcePathId: "urn:path", scenes: [scene] }]);
  assert.equal(root.children[0]!.children.some(child => child.className === "scene-topic"), false);
  assert.equal(root.children[0]!.attributes.has("aria-describedby"), false);
});

test("generic formula cards preserve paired source-linked text and independent KaTeX expressions", () => {
  const [document] = compilePitchSceneDocuments();
  assert.ok(document);
  const blocks = [
    { id: "heading", kind: "prose" as const, text: "Unrelated mathematical examples", intent: { kind: "introduce" as const }, source: [{ resourceId: "ex:heading" }] },
    ...["u=7", "v=11", "w=13"].flatMap((expression, index) => [
      { id: `description-${index}`, kind: "definition-list" as const, entries: [{ id: `entry-${index}`, term: `CASE ${index}`, description: "Authored  spacing", source: [{ resourceId: `ex:description-${index}` }] }], source: [{ resourceId: `ex:description-${index}` }] },
      { id: `math-${index}`, kind: "math" as const, expression, spokenText: expression, source: [{ resourceId: `ex:math-${index}` }] },
    ]),
  ];
  const scene = { id: "other-scene", source: [{ resourceId: "ex:scene" }], blocks, readingOrder: blocks.map(block => block.id) };
  const root = new FakeElement();
  mountSceneDocuments({ root, createElement: () => new FakeElement() }, [{ ...document, version: "1.4", scenes: [scene] }]);
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-composition-profile"), "definition-deck");
  const main = section.children.find(child => child.attributes.get("data-composition-region-container") === "main")!;
  assert.equal(main.children.length, 1);
  assert.equal(main.children[0]!.className, "definition-list");
  assert.equal(main.children[0]!.attributes.get("data-component-item-count"), "3");
  main.children[0]!.children.forEach((card, index) => {
    assert.equal(card.className, "definition-list-entry");
    assert.equal(card.attributes.get("data-definition-entry-index"), String(index));
    assert.equal(card.children[0]!.children.length,1);
    assert.equal(card.children[0]!.children[0]!.className,"definition-list-title");
    assert.equal(card.children[0]!.children[0]!.textContent, `CASE ${index}`);
    const formula = card.children.at(-1)!.children[0]!;
    assert.equal(formula.attributes.get("data-resource-id"), `ex:math-${index}`);
    assert.match(formula.innerHTML, /<math/u);
  });
});

test("formulas reuse shared infocard styling without a separate formula card layout", () => {
  const learningCss = readFileSync(new URL("../src/learning-stage-primitives.css", import.meta.url), "utf8");
  const cardCss = readFileSync(new URL("../src/card-primitives.css", import.meta.url), "utf8");
  assert.doesNotMatch(learningCss, /formula-deck|pcd-formula-card/u);
  assert.match(cardCss, /\.definition-list-entry \.math-display/u);
});

test("canonical runtime exposes one fingerprinted Dataset snapshot", () => {
  assert.match(canonicalDatasetFingerprint, /^sha256:[0-9a-f]{64}$/);
  assert.equal(canonicalDatasetSnapshot.identity, canonicalDatasetFingerprint);
  assert.ok(canonicalDatasetSnapshot.entities.some((entity) => entity.id === "ex:standard-deviation"));
  assert.ok(canonicalDatasetSnapshot.entities.some((entity) => entity.id === "ex:sd-precision-poll"));
  assert.ok(canonicalDatasetSnapshot.statements.length > 0);
});

test("accepts a valid single SceneDocument without Standard Deviation path coupling", () => {
  const [standardDeviationDocument] = compilePitchSceneDocuments();
  assert.ok(standardDeviationDocument);
  const genericPathId = "ex:path-chemometrics-mean-values-lecture";
  const documents = compilePitchSceneDocumentsFromArtifact({
    artifactVersion: "1.0",
    datasetFingerprint: canonicalDatasetFingerprint,
    datasetSnapshot: canonicalDatasetSnapshot,
    sceneDocuments: [{ ...standardDeviationDocument, sourcePathId: genericPathId }],
  });
  assert.equal(documents.length, 1);
  assert.equal(documents[0]?.sourcePathId, genericPathId);
});

test("retains exactly-one SceneDocument cardinality for generic preview loading", () => {
  assert.throws(
    () => compilePitchSceneDocumentsFromArtifact({
      artifactVersion: "1.0",
      datasetFingerprint: canonicalDatasetFingerprint,
      datasetSnapshot: canonicalDatasetSnapshot,
      sceneDocuments: [],
    }),
    /exactly one SceneDocument/,
  );
});

test("rejects unsupported canonical runtime artifact versions at runtime", () => {
  const [document] = compilePitchSceneDocuments();
  assert.ok(document);
  assert.throws(
    () => compilePitchSceneDocumentsFromArtifact({
      artifactVersion: "2.0",
      datasetFingerprint: canonicalDatasetFingerprint,
      datasetSnapshot: canonicalDatasetSnapshot,
      sceneDocuments: [document],
    }),
    /Unsupported canonical runtime artifact: 2\.0/,
  );
});

test("renders the complete nine-scene Standardabweichung path with RDF provenance", () => {
  const documents = compilePitchSceneDocuments();
  assert.equal(documents.length, 1);
  assert.equal(documents[0]?.sourcePathId, STANDARD_DEVIATION_PATH_ID);
  assert.equal(documents[0]?.scenes.length, 9);
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, documents);
  assert.equal(root.children.length, 9);
  const first = root.children[0]!;
  assert.equal(first.attributes.get("data-source-path-id"), STANDARD_DEVIATION_PATH_ID);
  assert.equal(first.attributes.get("data-composition"), "learning-stage");
  assert.equal(first.attributes.get("data-composition-profile"), "statement-support");
  assert.equal(first.children[0]?.textContent, "Standardabweichung");
  const mainRegion = first.children[1]!;
  assert.equal(mainRegion.attributes.get("data-composition-region-container"), "main");
  const definition = mainRegion.children[0]!;
  assert.equal(definition.attributes.get("data-component-kind"), "info-surface");
  assert.equal(definition.attributes.get("data-composition-region"), "main");
  assert.equal(definition.attributes.get("data-resource-id"), "ex:sd-definition-basic-de");
  assert.match(definition.attributes.get("data-provenance-ids") ?? "", /graph\/specifications\/standard-deviation/);
  assert.equal(definition.attributes.get("data-relation-path"), "cd:hasDefinition");
  destroy(); assert.equal(root.children.length, 0); destroy();
});

test("mounts generic composition fit markers for an inferred scene", () => {
  const [document] = compilePitchSceneDocuments();
  assert.ok(document);
  const sourceScene = document.scenes[0]!;
  const heading = sourceScene.blocks.find(
    (block) => block.kind === "prose" && block.intent?.kind === "introduce",
  );
  assert.ok(heading, "expected a graph-backed heading in the canonical fixture");

  const inferredScene = {
    ...sourceScene,
    id: "scene:generic-layout-marker",
    blocks: [heading],
    readingOrder: [heading.id],
  };

  const inferredDocument = {
    ...document,
    id: "document:generic-layout-marker",
    scenes: [inferredScene],
  };
  const root = new FakeElement();
  const destroy = mountSceneDocuments(
    { root, createElement: () => new FakeElement() },
    [inferredDocument],
  );
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-layout"), undefined);
  assert.equal(section.attributes.get("data-composition-variant"), "default");
  assert.equal(section.attributes.get("data-composition-density"), "comfortable");
  assert.ok(["within-budget", "over-budget"].includes(section.attributes.get("data-lecture-budget") ?? ""));
  assert.match(section.attributes.get("data-lecture-budget-score") ?? "", /^\d+\.\d$/);
  assert.match(section.attributes.get("data-lecture-primary-regions") ?? "", /^\d+$/);
  destroy();
});

test("wraps rendered list text in a neutral marker span without changing semantic text", () => {
  const [document] = compilePitchSceneDocuments();
  assert.ok(document);
  const sourceScene = document.scenes[0]!;
  const heading = sourceScene.blocks.find(
    (block) => block.kind === "prose" && block.intent?.kind === "introduce",
  );
  assert.ok(heading, "expected a graph-backed heading in the canonical fixture");

  const listBlock = {
    kind: "list" as const,
    id: "block:generic-marker-list",
    listStyle: "unordered" as const,
    source: [{ resourceId: "resource:generic-marker-list" }],
    items: [
      {
        id: "item:generic-marker-one",
        text: "Generic highlighted statement",
        source: [{ resourceId: "resource:generic-marker-one" }],
      },
    ],
    disclosure: {
      order: 1,
      mode: "progressive" as const,
      step: 2,
      triggerResourceId: "resource:generic-trigger",
    },
  };
  const listScene = {
    ...sourceScene,
    id: "scene:generic-marker-list",
    blocks: [heading, listBlock],
    readingOrder: [heading.id, listBlock.id],
  };
  const listDocument = {
    ...document,
    id: "document:generic-marker-list",
    scenes: [listScene],
  };

  const root = new FakeElement();
  const destroy = mountSceneDocuments(
    { root, createElement: () => new FakeElement() },
    [listDocument],
  );
  const listSection = root.children[0]!;
  assert.equal(listSection.attributes.get("data-layout"), undefined);
  assert.equal(listSection.attributes.get("data-composition"), "stack");
  assert.equal(listSection.attributes.get("data-composition-main-count"), "1");
  const list = listSection.children[1]!;
  assert.equal(list.className, "keypoint-list");
  assert.equal(list.attributes.get("data-presentation-disclosure-mode"), "progressive");
  assert.equal(list.attributes.get("data-presentation-disclosure-step"), "2");
  assert.equal(
    list.attributes.get("data-presentation-disclosure-trigger-resource-id"),
    "resource:generic-trigger",
  );
  assert.equal(list.attributes.get("data-presentation-disclosure-visible"), "false");
  assert.equal(list.attributes.get("aria-hidden"), "true");
  const item = list.children[0]!;
  assert.equal(item.attributes.get("data-list-item-id"), "item:generic-marker-one");
  const textSpan = item.children[0]!;
  assert.equal(textSpan.className, "pcd-list-item-text");
  assert.equal(textSpan.textContent, "Generic highlighted statement");
  destroy();
});

test("generic card primitive restores definition entries as visual cards", () => {
  const sharedCss = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const cardCss = readFileSync(new URL("../src/card-primitives.css", import.meta.url), "utf8");

  // A definition entry always retains its wrapper, including supporting legends
  // and footer cards; flattening it interleaves terms and descriptions.
  assert.match(
    sharedCss,
    /\.reveal \.definition-list > \.definition-list-entry\s*\{\s*display:\s*flex;\s*flex-direction:\s*column;/u,
  );
  assert.match(
    cardCss,
    /data-component-kind="card-collection"[\s\S]*?> \.definition-list-entry\s*\{[\s\S]*?display:\s*flex;[\s\S]*?flex-direction:\s*column;/u,
  );
  assert.match(cardCss, /data-composition="learning-stage"/u);
  assert.match(cardCss, /data-composition-profile="definition-deck"/u);
  assert.doesNotMatch(cardCss, /data-composition="card-deck"/u);
  assert.doesNotMatch(cardCss, /data-layout=/u);
});

test("definition-list renderer separates authored points and caps adaptive spacing", () => {
  const [document] = compilePitchSceneDocuments();
  assert.ok(document);
  const sourceScene = document.scenes[0]!;
  const heading = sourceScene.blocks.find(
    (block) => block.kind === "prose" && block.intent?.kind === "introduce",
  );
  assert.ok(heading);

  const cards = {
    id: "block:generic-labeled-cards",
    kind: "definition-list" as const,
    entries: [
      {
        id: "entry:multi",
        term: "MULTI",
        description: `First logical point\nSecond point wraps naturally in the browser\nThird logical point`,
        visualMotif: "discussion" as const,
        visualMotifRole: "highlight" as const,
        source: [{ resourceId: "resource:entry:multi" }],
      },
      {
        id: "entry:single",
        term: "SINGLE",
        description: "One continuous description",
        source: [{ resourceId: "resource:entry:single" }],
      },
      {
        id: "entry:blank-lines",
        term: "BLANKS",
        description: `Alpha\n\n   \nBeta`,
        source: [{ resourceId: "resource:entry:blank-lines" }],
      },
      {
        id: "entry:subordinate",
        term: "HIERARCHY",
        description: `Main statement\n|> A subordinate example wraps below the example text`,
        source: [{ resourceId: "resource:entry:subordinate" }],
      },
    ],
    intent: { kind: "explain" as const },
    source: [{ resourceId: "resource:generic-labeled-cards" }],
  };
  const takeaway = {
    id: "block:generic-labeled-takeaway",
    kind: "prose" as const,
    text: "Generic takeaway",
    intent: { kind: "explain" as const },
    source: [{ resourceId: "resource:generic-labeled-takeaway" }],
  };
  const scene = {
    ...sourceScene,
    id: "scene:generic-labeled-cards",
    blocks: [heading, cards, takeaway],
    readingOrder: [heading.id, cards.id, takeaway.id],
  };
  const renderedDocument = {
    ...document,
    version: "1.4" as const,
    id: "document:generic-labeled-cards",
    scenes: [scene],
  };

  const root = new FakeElement();
  const destroy = mountSceneDocuments(
    { root, createElement: () => new FakeElement() },
    [renderedDocument],
  );
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-layout"), undefined);

  assert.equal(section.attributes.get("data-composition"), "learning-stage");
  assert.equal(section.attributes.get("data-composition-profile"), "definition-deck");
  const cardRegion = section.children[1]!;
  assert.equal(cardRegion.attributes.get("data-composition-region-container"), "main");
  const definitionList = cardRegion.children[0]!;
  const multiEntry = definitionList.children[0]!;
  assert.equal(multiEntry.attributes.get("data-visual-motif"), "discussion");
  assert.equal(multiEntry.attributes.get("data-visual-motif-role"), "highlight");
  const motif = multiEntry.children[1]!;
  assert.equal(motif.className, "definition-list-visual-motif");
  assert.equal(motif.attributes.get("data-visual-motif"), "discussion");
  assert.equal(motif.attributes.get("data-visual-motif-role"), "highlight");
  const multiDescription = multiEntry.children[2]!;
  assert.equal(multiDescription.attributes.get("data-adaptive-point-spacing"), "true");
  const multiPoints = multiDescription.children[0]!;
  assert.equal(multiPoints.className, "definition-list-points");
  assert.deepEqual(
    multiPoints.children.map((child) => [child.className, child.textContent]),
    [
      ["definition-list-point", "First logical point"],
      ["definition-list-point-spacer", null],
      ["definition-list-point", "Second point wraps naturally in the browser"],
      ["definition-list-point-spacer", null],
      ["definition-list-point", "Third logical point"],
    ],
  );
  assert.deepEqual(
    multiPoints.children
      .filter((child) => child.className === "definition-list-point")
      .map((child) => child.attributes.get("data-definition-point-index")),
    ["0", "1", "2"],
  );
  assert.ok(
    multiPoints.children
      .filter((child) => child.className === "definition-list-point-spacer")
      .every((child) => child.attributes.get("aria-hidden") === "true"),
  );

  const singleDescription = definitionList.children[1]!.children[1]!;
  assert.equal(singleDescription.attributes.get("data-adaptive-point-spacing"), undefined);
  assert.equal(singleDescription.textContent, "One continuous description");
  assert.equal(singleDescription.children.length, 0);

  const blankDescription = definitionList.children[2]!.children[1]!;
  const blankPoints = blankDescription.children[0]!;
  assert.deepEqual(
    blankPoints.children
      .filter((child) => child.className === "definition-list-point")
      .map((child) => child.textContent),
    ["Alpha", "Beta"],
  );

  const subordinateDescription = definitionList.children[3]!.children[1]!;
  const subordinatePoints = subordinateDescription.children[0]!;
  assert.deepEqual(
    subordinatePoints.children.map((child) => [child.className, child.textContent]),
    [
      ["definition-list-point", "Main statement"],
      ["definition-list-point-spacer", null],
      ["definition-list-point", "A subordinate example wraps below the example text"],
    ],
  );
  assert.equal(subordinatePoints.children[1]!.attributes.get("data-followed-by-indented-point"), "true");
  assert.equal(subordinatePoints.children[2]!.attributes.get("data-definition-point-level"), "1");
  assert.equal(subordinatePoints.children[2]!.textContent?.startsWith("|>"), false);
  assert.equal(multiPoints.children[1]!.attributes.get("data-followed-by-indented-point"), undefined);

  const sharedStyles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const cardStyles = readFileSync(new URL("../src/card-primitives.css", import.meta.url), "utf8");
  assert.match(sharedStyles, /\.definition-list-point-spacer/);
  assert.match(sharedStyles, /--pcd-point-gap-min:\s*2\.4rem/);
  assert.match(sharedStyles, /--pcd-point-gap-max:\s*3\.2rem/);
  const spacerRule = cardStyles.match(/\.definition-list-point-spacer\s*\{([^}]+)\}/u)?.[1] ?? "";
  assert.match(spacerRule, /min-height:\s*var\(--pcd-point-gap-min\)/u);
  assert.match(spacerRule, /max-height:\s*var\(--pcd-point-gap-max\)/u);
  assert.match(sharedStyles, /max-height:\s*var\(--pcd-point-gap-max\)/);
  assert.match(cardStyles, /definition-list-description\[data-adaptive-point-spacing="true"\]/);
  assert.match(cardStyles, /flex:\s*1 1 auto/);
  assert.match(cardStyles, /\.definition-list-point-spacer::before/);
  assert.match(cardStyles, /repeating-linear-gradient\(/);
  assert.match(cardStyles, /width:\s*2px/);
  assert.match(cardStyles, /top:\s*\.12rem/);
  assert.match(cardStyles, /bottom:\s*\.12rem/);
  assert.match(cardStyles, /bottom:\s*\.67rem/);
  const arrowRule = cardStyles.match(/\.definition-list-point-spacer::after\s*\{([^}]+)\}/u)?.[1] ?? "";
  assert.match(arrowRule, /bottom:\s*\.12rem/u);
  assert.doesNotMatch(arrowRule, /top:\s*50%/u);
  assert.match(cardStyles, /\.definition-list-point-spacer::after/);
  assert.match(cardStyles, /border-left:\s*\.35rem solid transparent/);
  assert.match(cardStyles, /border-right:\s*\.35rem solid transparent/);
  assert.match(cardStyles, /border-top:\s*\.55rem solid color-mix/);
  assert.doesNotMatch(cardStyles, /content:\s*"↓"/);
  assert.match(cardStyles, /data-followed-by-indented-point="true"/u);
  assert.match(cardStyles, /data-definition-point-level="1"/u);
  assert.match(cardStyles, /content:\s*none;/u);
  assert.match(cardStyles, /Font Awesome Free 6\.7\.2 "arrow-right"/u);
  assert.match(cardStyles, /\.definition-list-point\[data-definition-point-level="1"\]::before/u);
  assert.match(cardStyles, /linear-gradient\(135deg, var\(--pcd-card-stroke/u);
  assert.match(cardStyles, /mask: var\(--pcd-example-arrow-mask\) center \/ contain no-repeat/u);
  assert.doesNotMatch(cardStyles.toLowerCase(), /chemometrics|lecturer|research/);

  destroy();
});

test("chart stage host publishes chart and annotation resources for semantic disclosure", () => {
  const [document] = compilePitchSceneDocuments();
  assert.ok(document);
  const sourceScene = document.scenes[0]!;
  const heading = sourceScene.blocks.find(
    (block) => block.kind === "prose" && block.intent?.kind === "introduce",
  );
  assert.ok(heading);

  const chart = {
    id: "block:semantic-chart",
    kind: "chart" as const,
    chartType: "bar" as const,
    label: "Generic chart",
    description: "Generic evidence",
    xAxis: { label: "Category" },
    yAxis: { label: "Value" },
    data: [{
      id: "datum:a",
      category: "A",
      value: 1,
      source: [{ resourceId: "resource:datum-a" }],
    }],
    annotations: [{
      id: "annotation:a",
      kind: "point" as const,
      datumId: "datum:a",
      label: "Generic focus",
      source: [{ resourceId: "resource:annotation-a" }],
    }],
    source: [{ resourceId: "resource:chart-a" }],
  };
  const scene = {
    ...sourceScene,
    id: "scene:semantic-chart-host",
    blocks: [heading, chart],
    readingOrder: [heading.id, chart.id],
  };
  const renderedDocument = {
    ...document,
    version: "1.2" as const,
    id: "document:semantic-chart-host",
    scenes: [scene],
  };

  const root = new FakeElement();
  const destroy = mountSceneDocuments(
    { root, createElement: () => new FakeElement() },
    [renderedDocument],
  );
  const chartHost = root.children[0]!.children[1]!;
  assert.equal(
    chartHost.attributes.get("data-presentation-step-resource-id"),
    "resource:chart-a resource:annotation-a",
  );
  destroy();
});

test("renders the canonical formula locally as KaTeX math", () => {
  const documents = compilePitchSceneDocuments();
  const formulaBlock = documents[0]!.scenes[3]!.blocks[1]!;
  assert.equal(formulaBlock.kind, "math");
  if (formulaBlock.kind !== "math") throw new Error("expected math block");
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, documents);
  const formulaNode = root.children[3]!.children[1]!;
  assert.equal(formulaNode.className, "math-display");
  assert.equal(formulaNode.attributes.get("role"), "math");
  assert.equal(formulaNode.attributes.get("aria-label"), formulaBlock.spokenText);
  assert.equal(formulaNode.attributes.get("data-resource-id"), "ex:sample-sd-formula");
  assert.match(formulaNode.innerHTML, /class="katex-display"/);
  assert.match(formulaNode.innerHTML, /<math/);
  destroy();
});

test("renders canonical graph-backed audience poll before the executable R code", () => {
  const documents = compilePitchSceneDocuments();
  const pollBlock = documents[0]!.scenes[8]!.blocks[3]!;
  assert.equal(pollBlock.kind, "prompt");
  if (pollBlock.kind !== "prompt") throw new Error("expected prompt block");
  assert.equal(pollBlock.responseMode, "single-choice");
  assert.deepEqual(pollBlock.options, ["Messreihe A", "Messreihe B"]);
  assert.deepEqual(pollBlock.source.map((source) => source.resourceId), [
    "ex:sd-precision-poll",
    "ex:sd-precision-option-a",
    "ex:sd-precision-option-b",
  ]);
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, documents);
  const exercise = root.children[8]!;
  assert.equal(exercise.children.length, 5);
  const shell = exercise.children[3]!;
  assert.equal(shell.className, "live-poll");
  assert.equal(shell.attributes.get("data-poll-key"), "ex:sd-precision-poll");
  assert.equal(shell.attributes.get("data-poll-option-ids"), "ex:sd-precision-option-a ex:sd-precision-option-b");
  assert.equal(shell.attributes.get("data-relation-path"), "cd:hasAudiencePoll cd:hasPollOption");
  assert.match(shell.attributes.get("data-provenance-ids") ?? "", /graph\/specifications\/standard-deviation/);
  assert.match(shell.children[0]?.textContent ?? "", /Welche Messreihe ist präziser/);
  assert.deepEqual(shell.children[1]?.children.map((item) => item.textContent), ["Messreihe A", "Messreihe B"]);
  destroy();
});

test("renders canonical R code as an executable static shell", () => {
  const documents = compilePitchSceneDocuments();
  const codeBlock = documents[0]!.scenes[8]!.blocks[4]!;
  assert.equal(codeBlock.kind, "code");
  if (codeBlock.kind !== "code") throw new Error("expected code block");
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, documents);
  const exercise = root.children[8]!;
  assert.equal(exercise.children.length, 5);
  const shell = exercise.children[4]!;
  assert.equal(shell.className, "code-block");
  assert.equal(shell.attributes.get("data-code-block-id"), codeBlock.id);
  assert.equal(shell.attributes.get("data-language"), "r");
  assert.equal(shell.attributes.get("data-editable"), "true");
  assert.equal(shell.attributes.get("data-executable"), "true");
  assert.equal(shell.attributes.get("data-resource-id"), "ex:sd-r-code-example");
  assert.equal(shell.attributes.get("data-relation-path"), "cd:hasCodeExample");
  assert.equal(shell.children[0]?.className, "code-static-fallback");
  assert.equal(shell.children[0]?.children[0]?.textContent, "x <- c(6, 8, 10)\nsd(x)");
  destroy();
});

test("renderer runtime contains no audience-authored Standardabweichung prose", () => {
  const runtime = [
    "../src/preview.ts",
    "../src/main.ts",
    "../src/graph-scene-data.ts",
    "../src/code-runtime.ts",
    "../src/poll-runtime.ts",
  ].map((path) => readFileSync(new URL(path, import.meta.url), "utf8")).join("\n");
  assert.equal(runtime.includes("Die Standardabweichung beschreibt, wie stark Werte"), false);
  assert.equal(runtime.includes("Koffeinbestimmung"), false);
  assert.equal(runtime.includes("x <- c(6, 8, 10)"), false);
  assert.equal(runtime.includes("Messreihe A: 9, 10, 11"), false);
});

test("keeps a complete nine-item static fallback boundary", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const documents = compilePitchSceneDocuments();
  const sceneIds = [...html.matchAll(/data-pitch-step="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(sceneIds, documents[0]!.scenes.map((scene) => scene.id));
  for (const scene of documents[0]!.scenes) {
    for (const block of scene.blocks) {
      if (block.kind === "prose") assert.ok(html.includes(block.text), `static fallback is missing ${block.id}`);
      if (block.kind === "math") {
        assert.ok(html.includes(block.expression), `static fallback is missing math expression ${block.id}`);
        assert.ok(html.includes(block.spokenText), `static fallback is missing spoken math alternative ${block.id}`);
      }
      if (block.kind === "prompt") {
        assert.ok(html.includes(block.prompt), `static fallback is missing poll prompt ${block.id}`);
        for (const option of block.options ?? []) assert.ok(html.includes(option), `static fallback is missing poll option ${option}`);
      }
      if (block.kind === "code") {
        assert.ok(html.includes("x &lt;- c(6, 8, 10)"), `static fallback is missing code ${block.id}`);
        assert.ok(html.includes('data-language="r"'), `static fallback is missing code language ${block.id}`);
      }
    }
  }
  assert.match(html, /math-fallback/);
  assert.match(html, /poll-fallback/);
  assert.match(html, /code-fallback/);
  assert.match(html, /Introductory Statistics|NIST\/SEMATECH/);
});

test("rejects missing compiled input before partial mounting", () => {
  const root = new FakeElement();
  assert.throws(() => mountSceneDocuments({ root, createElement: () => new FakeElement() }, []), /at least one/);
  assert.equal(root.children.length, 0);
});

test("prohibits external runtime network calls while allowing pinned same-origin vendor assets", async () => {
  const requested: string[] = [];
  const original: typeof fetch = async (input) => {
    requested.push(String(input));
    return new Response("ok");
  };
  const target: { fetch?: typeof fetch; XMLHttpRequest?: unknown; WebSocket?: unknown } = { fetch: original };
  const base = "http://127.0.0.1:5173/pitch";
  assert.equal(isAllowedLocalRuntimeRequest("/vendor/webr/v0.6.0/R.wasm", base), true);
  assert.equal(isAllowedLocalRuntimeRequest("https://example.invalid/runtime.js", base), false);
  assert.equal(isAllowedLocalRuntimeRequest("/chemie-review/vendor/webr/v0.6.0/R.wasm", "http://127.0.0.1:5196/chemie-review/?theme=light"), true);
  assert.equal(isAllowedLocalRuntimeRequest("/vendor/webr/v0.6.0/R.wasm", "http://127.0.0.1:5196/chemie-review/"), false);
  const restore = installNoNetworkGuard(target, base);
  assert.throws(() => target.fetch?.("https://example.invalid/runtime.js"), /prohibited/);
  await target.fetch?.("/vendor/webr/v0.6.0/R.wasm");
  assert.deepEqual(requested, ["/vendor/webr/v0.6.0/R.wasm"]);
  restore();
  assert.equal(target.fetch, original);
});


test("generic flow-card styling and structured space balancing remain identity-free", () => {
  const flowCss = readFileSync(new URL("../src/flow-theme.css", import.meta.url), "utf8");
  const learningCss = readFileSync(new URL("../src/learning-stage-primitives.css", import.meta.url), "utf8");
  const compositionCss = readFileSync(new URL("../src/component-composition.css", import.meta.url), "utf8");
  const flowRenderer = readFileSync(
    new URL("../../../packages/renderer-d3/src/flow-diagram.ts", import.meta.url),
    "utf8",
  );

  assert.match(flowRenderer, /data-diagram-type/);
  assert.match(flowRenderer, /data-node-presentation/);
  assert.match(flowRenderer, /information-card/);
  assert.match(
    flowCss,
    /data-diagram-type="flow"[\s\S]*?data-node-presentation="information-card"/u,
  );
  assert.match(
    flowCss,
    /d3-flow-node-inner-frame[\s\S]*?d3-flow-node-rail[\s\S]*?display:\s*none/u,
  );

  assert.match(
    compositionCss,
    /data-composition-profile="formula-visual"[\s\S]*?data-component-kind="visual"/u,
  );
  assert.match(
    learningCss,
    /data-composition-profile="prompt-grid"[\s\S]*?\.poll-local-feedback\s*\{[\s\S]*?margin-top:\s*\.65rem/u,
  );
  const evidenceCss = readFileSync(new URL("../src/evidence-primitives.css", import.meta.url), "utf8");
  assert.match(
    evidenceCss,
    /data-component-kind="visual"[\s\S]*?\.d3-chart-svg[\s\S]*?height:\s*100%[\s\S]*?max-height:\s*none/u,
  );

  const genericRuntimeAndStyles = `${flowRenderer}\n${flowCss}\n${learningCss}\n${compositionCss}\n${evidenceCss}`.toLowerCase();
  assert.equal(genericRuntimeAndStyles.includes("scene:chemometrics"), false);
  assert.equal(genericRuntimeAndStyles.includes("uv/vis calibration"), false);
});


test("evidence split uses shared data-surface and visual primitives", () => {
  const css = readFileSync(new URL("../src/evidence-primitives.css", import.meta.url), "utf8");
  assert.match(css, /data-composition="evidence-stage"/u);
  assert.match(css, /data-component-kind="data-surface"/u);
  assert.match(css, /data-component-kind="visual"/u);
  assert.match(css, /font-variant-numeric:\s*tabular-nums/u);
  assert.match(css, /tbody tr:nth-child\(even\) td/u);
  assert.match(css, /caption-side:\s*top/u);
  assert.doesNotMatch(css, /data-layout=/u);
  const lower = css.toLowerCase();
  assert.equal(lower.includes("absorbance"), false);
  assert.equal(lower.includes("uv/vis"), false);
  assert.equal(lower.includes("scene-chemometrics"), false);
});


test("renders generic main-aside-note composition regions from block semantics", () => {
  const [document] = compilePitchSceneDocuments();
  assert.ok(document);
  const sourceScene = document.scenes[0]!;
  const heading = sourceScene.blocks.find(
    (block) => block.kind === "prose" && block.intent?.kind === "introduce",
  );
  assert.ok(heading);

  const context = {
    id: "block:generic-context",
    kind: "prose" as const,
    text: "Generic explanatory context",
    intent: { kind: "explain" as const },
    source: [{ resourceId: "resource:generic-context" }],
  };
  const formula = {
    id: "block:generic-formula",
    kind: "math" as const,
    expression: "y=f(x)",
    spokenText: "y equals f of x",
    source: [{ resourceId: "resource:generic-formula" }],
  };
  const cards = {
    id: "block:generic-card-collection",
    kind: "definition-list" as const,
    entries: Array.from({ length: 3 }, (_, index) => ({
      id: `entry:generic:${index}`,
      term: `Term ${index}`,
      description: `Expression ${index}`,
      source: [{ resourceId: `resource:generic-entry:${index}` }],
    })),
    source: [{ resourceId: "resource:generic-card-collection" }],
  };
  const note = {
    id: "block:generic-note",
    kind: "prose" as const,
    text: "Generic supporting note",
    intent: { kind: "explain" as const },
    source: [{ resourceId: "resource:generic-note" }],
  };
  const scene = {
    ...sourceScene,
    id: "scene:generic-composition",
    blocks: [heading, context, formula, cards, note],
    readingOrder: [heading.id, context.id, formula.id, cards.id, note.id],
  };
  const renderedDocument = {
    ...document,
    version: "1.4" as const,
    id: "document:generic-composition",
    scenes: [scene],
  };

  const root = new FakeElement();
  const destroy = mountSceneDocuments(
    { root, createElement: () => new FakeElement() },
    [renderedDocument],
  );
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-composition"), "main-aside-note");
  assert.equal(section.attributes.get("data-composition-main-count"), "2");
  assert.equal(section.attributes.get("data-composition-profile"), "formula-cards");

  const headingNode = section.children[0]!;
  assert.equal(headingNode.attributes.get("data-component-kind"), "heading");
  assert.equal(headingNode.attributes.get("data-composition-region"), "heading");

  const asideRegion = section.children[1]!;
  const mainRegion = section.children[2]!;
  const footerRegion = section.children[3]!;
  assert.equal(asideRegion.attributes.get("data-composition-region-container"), "aside");
  assert.equal(mainRegion.attributes.get("data-composition-region-container"), "main");
  assert.equal(footerRegion.attributes.get("data-composition-region-container"), "footer");
  assert.equal(asideRegion.children[0]!.attributes.get("data-component-kind"), "info-surface");
  assert.equal(mainRegion.children[0]!.attributes.get("data-component-kind"), "formula");
  assert.equal(mainRegion.children[1]!.attributes.get("data-component-kind"), "card-collection");
  assert.equal(mainRegion.children[1]!.attributes.get("data-component-item-count"), "3");
  assert.match(
    mainRegion.children[1]!.children[0]!.attributes.get("style") ?? "",
    /--pcd-card-content-width:\s*\d+/u,
  );
  assert.equal(footerRegion.children[0]!.attributes.get("data-component-kind"), "info-surface");

  const css = readFileSync(new URL("../src/component-composition.css", import.meta.url), "utf8");
  const cardCss = readFileSync(new URL("../src/card-primitives.css", import.meta.url), "utf8");
  assert.match(css, /data-composition="main-aside-note"/u);
  assert.match(css, /data-composition-profile="formula-cards"/u);
  assert.match(css, /data-composition-profile="formula-visual"/u);
  const layoutCss = readFileSync(new URL("../src/teaching-layouts.css", import.meta.url), "utf8");
  assert.match(layoutCss, /grid-template-columns:\s*repeat\(auto-fit, minmax\(min\(100%, 22rem\), 1fr\)\)/u);
  assert.match(layoutCss, /data-component-kind="card-collection"/u);
  const lower = `${css}\n${cardCss}\n${layoutCss}`.toLowerCase();
  assert.equal(lower.includes("functional-dependence"), false);
  assert.equal(lower.includes("chemometrics"), false);
  assert.equal(lower.includes("scene:"), false);

  destroy();
});


test("renders generic evidence-stage regions from table and chart semantics", () => {
  const [document] = compilePitchSceneDocuments();
  assert.ok(document);
  const sourceScene = document.scenes[0]!;
  const heading = sourceScene.blocks.find(
    (block) => block.kind === "prose" && block.intent?.kind === "introduce",
  );
  assert.ok(heading);

  const intro = {
    id: "block:evidence-intro",
    kind: "prose" as const,
    text: "Generic evidence context",
    intent: { kind: "explain" as const },
    source: [{ resourceId: "resource:evidence-intro" }],
  };
  const table = {
    id: "block:evidence-table",
    kind: "table" as const,
    caption: "Generic data",
    columns: [
      { id: "column:a", label: "A", source: [{ resourceId: "resource:column-a" }] },
      { id: "column:b", label: "B", source: [{ resourceId: "resource:column-b" }] },
    ],
    rows: [{
      id: "row:one",
      cells: [
        { id: "cell:a", text: "1", source: [{ resourceId: "resource:cell-a" }] },
        { id: "cell:b", text: "2", source: [{ resourceId: "resource:cell-b" }] },
      ],
      source: [{ resourceId: "resource:row-one" }],
    }],
    source: [{ resourceId: "resource:evidence-table" }],
  };
  const chart = {
    id: "block:evidence-chart",
    kind: "chart" as const,
    chartType: "bar" as const,
    label: "Generic chart",
    description: "Generic evidence",
    xAxis: { label: "Category" },
    yAxis: { label: "Value" },
    data: [{
      id: "datum:a",
      category: "A",
      value: 1,
      source: [{ resourceId: "resource:datum-a" }],
    }],
    source: [{ resourceId: "resource:evidence-chart" }],
  };
  const roles = {
    id: "block:evidence-support",
    kind: "list" as const,
    listStyle: "unordered" as const,
    items: [
      { id: "role:one", text: "Support one", source: [{ resourceId: "resource:role-one" }] },
      { id: "role:two", text: "Support two", source: [{ resourceId: "resource:role-two" }] },
    ],
    source: [{ resourceId: "resource:evidence-support" }],
  };
  const scene = {
    ...sourceScene,
    id: "scene:generic-evidence",
    blocks: [heading, intro, table, chart, roles],
    readingOrder: [heading.id, intro.id, table.id, chart.id, roles.id],
  };
  const renderedDocument = {
    ...document,
    version: "1.5" as const,
    id: "document:generic-evidence",
    scenes: [scene],
  };

  const root = new FakeElement();
  const destroy = mountSceneDocuments(
    { root, createElement: () => new FakeElement() },
    [renderedDocument],
  );
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-composition"), "evidence-stage");
  assert.equal(section.attributes.get("data-composition-profile"), "data-visual");

  const headingNode = section.children[0]!;
  const prelude = section.children[1]!;
  const primary = section.children[2]!;
  const secondary = section.children[3]!;
  const footer = section.children[4]!;
  assert.equal(headingNode.attributes.get("data-composition-region"), "heading");
  assert.equal(prelude.attributes.get("data-composition-region-container"), "prelude");
  assert.equal(primary.attributes.get("data-composition-region-container"), "primary");
  assert.equal(secondary.attributes.get("data-composition-region-container"), "secondary");
  assert.equal(footer.attributes.get("data-composition-region-container"), "footer");
  assert.equal(primary.children[0]!.attributes.get("data-component-kind"), "data-surface");
  assert.equal(secondary.children[0]!.attributes.get("data-component-kind"), "visual");
  assert.equal(footer.children[0]!.attributes.get("data-component-kind"), "list-collection");

  destroy();
});


test("legacy learning and teaching evidence families no longer own CSS presentation", () => {
  const learningCss = readFileSync(new URL("../src/learning-stage-primitives.css", import.meta.url), "utf8");
  const evidenceCss = readFileSync(new URL("../src/evidence-primitives.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.equal(main.includes('import "./learning-concept-layouts.css"'), false);
  assert.equal(main.includes('import "./learning-stage-primitives.css"'), true);
  assert.equal(main.includes('import "./data-explanation-layout.css"'), false);
  assert.equal(main.includes('import "./evidence-primitives.css"'), true);
  assert.doesNotMatch(learningCss, /data-layout=/u);
  assert.doesNotMatch(evidenceCss, /data-layout=/u);
  assert.equal(learningCss.includes("functional-dependence"), false);
  assert.equal(learningCss.includes("observation-bridge"), false);
});


test("generic visual evidence compositions own analysis and worked-case presentation", () => {
  const css = readFileSync(new URL("../src/evidence-primitives.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(css, /data-composition="evidence-stage"/u);
  assert.match(css, /data-composition-profile="visual-data-flow"/u);
  assert.match(css, /data-composition-profile="context-data-visual"/u);
  assert.doesNotMatch(css, /data-layout="analysis-result"/u);
  assert.doesNotMatch(css, /data-layout="case-study"/u);
  assert.equal(main.includes('import "./analysis-result-layout.css"'), false);
  assert.equal(main.includes('import "./case-study-layout.css"'), false);
});

test("renders evidence-stage context-data-visual regions from generic block structure", () => {
  const [document] = compilePitchSceneDocuments();
  assert.ok(document);
  const sourceScene = document.scenes[0]!;
  const heading = sourceScene.blocks.find(
    (block) => block.kind === "prose" && block.intent?.kind === "introduce",
  );
  assert.ok(heading);

  const group = {
    id: "block:worked-context",
    kind: "group" as const,
    children: [
      {
        id: "block:worked-context-prose",
        kind: "prose" as const,
        text: "Generic context",
        intent: { kind: "explain" as const },
        source: [{ resourceId: "resource:worked-context-prose" }],
      },
      {
        id: "block:worked-context-media",
        kind: "media-reference" as const,
        uri: "/generic.svg",
        alternativeText: "Generic illustration",
        source: [{ resourceId: "resource:worked-context-media" }],
      },
    ],
    readingOrder: ["block:worked-context-prose", "block:worked-context-media"],
    source: [{ resourceId: "resource:worked-context" }],
  };
  const table = {
    id: "block:worked-table",
    kind: "table" as const,
    caption: "Generic data",
    columns: [
      { id: "column:a", label: "A", source: [{ resourceId: "resource:worked-column-a" }] },
      { id: "column:b", label: "B", source: [{ resourceId: "resource:worked-column-b" }] },
    ],
    rows: [{
      id: "row:one",
      cells: [
        { id: "cell:a", text: "1", source: [{ resourceId: "resource:worked-cell-a" }] },
        { id: "cell:b", text: "2", source: [{ resourceId: "resource:worked-cell-b" }] },
      ],
      source: [{ resourceId: "resource:worked-row-one" }],
    }],
    source: [{ resourceId: "resource:worked-table" }],
  };
  const chart = {
    id: "block:worked-chart",
    kind: "chart" as const,
    chartType: "bar" as const,
    label: "Generic chart",
    description: "Generic evidence",
    xAxis: { label: "Category" },
    yAxis: { label: "Value" },
    data: [{
      id: "datum:a",
      category: "A",
      value: 1,
      source: [{ resourceId: "resource:worked-datum-a" }],
    }],
    source: [{ resourceId: "resource:worked-chart" }],
  };
  const discussion = {
    id: "block:worked-discussion",
    kind: "list" as const,
    listStyle: "unordered" as const,
    items: [
      { id: "point:one", text: "Point one", source: [{ resourceId: "resource:worked-point-one" }] },
      { id: "point:two", text: "Point two", source: [{ resourceId: "resource:worked-point-two" }] },
    ],
    source: [{ resourceId: "resource:worked-discussion" }],
  };
  const takeaway = {
    id: "block:worked-takeaway",
    kind: "prose" as const,
    text: "Generic takeaway",
    intent: { kind: "explain" as const },
    source: [{ resourceId: "resource:worked-takeaway" }],
  };
  const scene = {
    ...sourceScene,
    id: "scene:evidence-stage-context-generic",
    blocks: [heading, group, table, chart, discussion, takeaway],
    readingOrder: [heading.id, group.id, table.id, chart.id, discussion.id, takeaway.id],
  };
  const renderedDocument = {
    ...document,
    version: "1.5" as const,
    id: "document:evidence-stage-context-generic",
    scenes: [scene],
  };

  const root = new FakeElement();
  const destroy = mountSceneDocuments(
    { root, createElement: () => new FakeElement() },
    [renderedDocument],
  );
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-composition"), "evidence-stage");
  assert.equal(section.attributes.get("data-composition-profile"), "context-data-visual");

  const regions = section.children.slice(1).map((node) =>
    node.attributes.get("data-composition-region-container")
      ?? node.attributes.get("data-composition-region")
  );
  assert.deepEqual(regions, ["context", "primary", "secondary", "support", "footer"]);
  assert.equal(section.children[1]!.children[0]!.attributes.get("data-component-kind"), "group");
  assert.equal(section.children[2]!.children[0]!.attributes.get("data-component-kind"), "data-surface");
  assert.equal(section.children[3]!.children[0]!.attributes.get("data-component-kind"), "visual");
  assert.equal(section.children[4]!.attributes.get("data-component-kind"), "list-collection");
  assert.equal(section.children[4]!.attributes.get("data-composition-region"), "support");
  assert.equal(section.children[5]!.children[0]!.attributes.get("data-component-kind"), "info-surface");

  destroy();
});


test("process progression styling is generic and specialized diagram layout files stay removed", () => {
  const css = readFileSync(new URL("../src/progression-primitives.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(css, /data-composition="progression-stage"/u);
  assert.match(css, /data-composition-profile="compact-linear"/u);
  assert.match(css, /data-component-kind="visual"/u);
  assert.doesNotMatch(css, /data-layout=/u);
  assert.equal(main.includes('import "./process-primitives.css"'), false);
  assert.equal(main.includes('import "./hierarchy-flow-layout.css"'), false);
  assert.equal(main.includes('import "./process-diagram-layout.css"'), false);
});


test("learning-stage reference profiles replace process-context and reference-code family CSS", () => {
  const css = readFileSync(new URL("../src/learning-stage-primitives.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(css, /data-composition="learning-stage"/u);
  assert.match(css, /data-composition-profile="visual-dual-reference"/u);
  assert.match(css, /data-composition-profile="list-code-reference"/u);
  assert.doesNotMatch(css, /data-composition="support-workbench"/u);
  assert.match(css, /data-component-kind="code"/u);
  assert.match(css, /data-component-kind="card-collection"/u);
  assert.doesNotMatch(css, /data-layout=/u);
  assert.equal(main.includes('import "./support-workbench-primitives.css"'), false);
  assert.equal(main.includes('import "./process-context-layout.css"'), false);
  assert.equal(main.includes('import "./reference-code-layout.css"'), false);
});


test("card progression styling uses the generic progression stage", () => {
  const css = readFileSync(new URL("../src/progression-primitives.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(css, /data-composition="progression-stage"/u);
  assert.match(css, /data-composition-profile="cards-only"/u);
  assert.match(css, /data-composition-profile="cards-with-footer"/u);
  assert.match(css, /data-composition-profile="cards-to-visual"/u);
  assert.match(css, /data-component-kind="list-collection"/u);
  assert.match(css, /data-component-kind="visual"/u);
  assert.doesNotMatch(css, /data-layout=/u);
  assert.equal(main.includes('import "./progression-primitives.css"'), true);
  assert.equal(main.includes('import "./card-sequence-layout.css"'), false);
  assert.equal(main.includes('import "./text-network-progression-layout.css"'), false);
});


test("learning-stage primitives replace legacy learning concept family CSS", () => {
  const css = readFileSync(new URL("../src/learning-stage-primitives.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  for (const profile of [
    "prompt-code",
    "info-code",
    "info-visual",
    "formula-visual",
    "single-prompt",
    "prompt-grid",
  ]) {
    assert.match(css, new RegExp(`data-composition-profile="${profile}"`));
  }
  assert.match(css, /data-component-kind="prompt"/u);
  assert.match(css, /data-component-kind="code"/u);
  assert.match(css, /data-component-kind="visual"/u);
  assert.doesNotMatch(css, /data-layout=/u);
  assert.equal(main.includes('import "./learning-stage-primitives.css"'), true);
  assert.equal(main.includes('import "./learning-concept-layouts.css"'), false);
});


test("visual-stage primitives replace standalone and concentric diagram family CSS", () => {
  const css = readFileSync(new URL("../src/visual-stage-primitives.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(css, /data-composition="visual-stage"/u);
  assert.match(css, /data-composition-profile="concentric-network"/u);
  assert.match(css, /data-layout-strategy="concentric-network"/u);
  assert.match(css, /data-layout-strategy="space-filling-flow"/u);
  assert.doesNotMatch(css, /data-layout="/u);
  assert.equal(main.includes('import "./visual-stage-primitives.css"'), true);
  assert.equal(main.includes('import "./diagram-stage-layout.css"'), false);
  assert.equal(main.includes('import "./concentric-network-layout.css"'), false);
});


test("concept specification presentation is owned by progression composition", () => {
  const progression = readFileSync(new URL("../src/progression-primitives.css", import.meta.url), "utf8");
  const projection = readFileSync(new URL("../src/presentation-projection.css", import.meta.url), "utf8");
  const runtime = readFileSync(new URL("../src/presentation-projection.ts", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(progression, /data-composition-profile="cards-with-footer"/u);
  assert.match(projection, /data-composition-profile="cards-with-footer"/u);
  assert.match(runtime, /data-composition-profile="cards-with-footer"/u);
  assert.doesNotMatch(projection, /data-layout="concept-specification"/u);
  assert.doesNotMatch(runtime, /data-layout="concept-specification"/u);
  assert.equal(main.includes('import "./concept-specification-layout.css"'), false);
});


test("statement-support learning profile styling lives in the shared component composition layer", () => {
  const css = readFileSync(new URL("../src/component-composition.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(css, /data-composition="learning-stage"/u);
  assert.match(css, /data-composition-profile="statement-support"/u);
  assert.doesNotMatch(css, /data-composition="statement-card"/u);
  assert.match(css, /data-component-kind="info-surface"/u);
  assert.match(css, /data-component-kind="text"/u);
  assert.doesNotMatch(css, /data-layout="definition-card"/u);
  assert.equal(main.includes('import "./definition-card-layout.css"'), false);
});


test("heading-only stack closing stage is owned by generic composition styling", () => {
  const css = readFileSync(new URL("../src/component-composition.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(css, /data-composition="stack"\]\[data-composition-main-count="0"/u);
  assert.match(css, /data-composition-region="heading"/u);
  assert.doesNotMatch(css, /data-layout="closing"/u);
  assert.equal(main.includes('import "./closing-layout.css"'), false);
});


test("full-viewport media presentation is owned by generic media-stage composition", () => {
  const css = readFileSync(new URL("../src/media-stage-primitives.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(css, /data-composition="media-stage"/u);
  assert.match(css, /data-composition-profile="full-viewport"/u);
  assert.match(css, /data-component-kind="group"/u);
  assert.match(css, /\.media-reference/u);
  assert.doesNotMatch(css, /data-layout="full-media"/u);
  assert.equal(main.includes('import "./media-stage-primitives.css"'), true);
  assert.equal(main.includes('import "./full-media-layout.css"'), false);
  assert.equal(main.includes('dataset.layout === "full-media"'), false);
  assert.equal(main.includes('dataset.composition === "media-stage"'), true);
  assert.equal(main.includes('dataset.compositionProfile === "full-viewport"'), true);
});


test("hero title presentation is owned by the media-stage hero-attributions profile", () => {
  const css = readFileSync(new URL("../src/media-stage-primitives.css", import.meta.url), "utf8");
  const main = presentationRuntimeSource();

  assert.match(css, /data-composition="media-stage"/u);
  assert.match(css, /data-composition-profile="hero-attributions"/u);
  assert.match(css, /data-component-kind="group"/u);
  assert.match(css, /data-composition-region="primary"/u);
  assert.match(css, /data-composition-region="secondary"/u);
  assert.match(css, /data-composition-region="support"/u);
  assert.doesNotMatch(css, /data-layout="hero-title-panel"/u);
  assert.doesNotMatch(css, /data-layout-slot=/u);
  assert.doesNotMatch(css, /data-composition="hero-stage"/u);
  assert.equal(main.includes('import "./hero-stage-primitives.css"'), false);
  assert.equal(main.includes('import "./hero-title-panel.css"'), false);
});


test("semantic runtime styling is keyed to semantic-stage composition profiles", () => {
  const sourceCss = readFileSync(new URL("../src/semantic-source-runtime.css", import.meta.url), "utf8");
  const multiCss = readFileSync(new URL("../src/semantic-multi-view-runtime.css", import.meta.url), "utf8");
  const graphCss = readFileSync(new URL("../src/knowledge-network-runtime.css", import.meta.url), "utf8");
  const preview = readFileSync(new URL("../src/preview.ts", import.meta.url), "utf8");

  for (const css of [sourceCss, multiCss, graphCss]) {
    assert.match(css, /data-composition="semantic-stage"/u);
    assert.doesNotMatch(css, /data-layout="semantic-(?:source|multi-view)"/u);
    assert.doesNotMatch(css, /data-layout-slot=/u);
  }
  assert.match(sourceCss, /data-composition-profile="source"/u);
  assert.match(multiCss, /data-composition-profile="multi-view"/u);
  assert.match(graphCss, /data-composition-profile="source"/u);
  assert.match(preview, /composition\.profile === "source"/u);
  assert.doesNotMatch(preview, /inferredLayout\?\.family === "semantic-source"/u);
});

test("process-system flow cards tint their surfaces with the same role hue as their outlines", () => {
  const css = readFileSync(new URL("../src/flow-theme.css", import.meta.url), "utf8");
  const processTheme = css.slice(css.indexOf("/* Generic process-system topology"));
  assert.ok(processTheme.length > 0, "the generic process-system theme exists");
  for (const role of ["input", "process", "output", "influences", "residual"]) {
    assert.ok(processTheme.includes(`[data-visual-role="${role}"]`), `missing reusable ${role} color role`);
  }
  assert.match(processTheme, /--pcd-flow-role-color:/u);
  assert.match(processTheme, /fill: color-mix\(in srgb, var\(--pcd-flow-role-color/u);
  assert.match(processTheme, /stroke: var\(--pcd-flow-role-color/u);
  assert.match(processTheme, /\[data-diagram-type="flow"\]\[data-layout-strategy="process-system"\]/u);
  assert.doesNotMatch(processTheme, /node-uvvis-|scene-chemometrics-/u);
});
