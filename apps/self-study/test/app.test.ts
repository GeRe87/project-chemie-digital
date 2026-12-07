import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  validateCanonicalRuntimeArtifact,
  type CanonicalRuntimeArtifact,
} from "../../../packages/core/src/canonical-runtime.ts";
import { createLearnerStateDocument } from "../../../packages/learner-state/src/index.ts";
import { createSelfStudyRenderPlan, type SelfStudyNodePlan } from "../../../packages/renderer-self-study/src/index.ts";
import type { SelfStudyController } from "../../../packages/renderer-self-study/src/browser.ts";
import { renderStudyInline, renderStudyMath } from "../../../packages/renderer-self-study/src/teaching-text.ts";
import { renderSymbolDefinitions } from "../../../packages/renderer-reveal/src/symbol-definitions.ts";
import {
  createSelfStudyLearnerRuntime,
  restoreSelfStudyLearnerStateAtomically,
} from "../src/learner-state.ts";

const appRoot = new URL("../", import.meta.url);

async function readRuntimeArtifact(): Promise<CanonicalRuntimeArtifact> {
  const source: unknown = JSON.parse(await readFile(new URL("src/generated/canonical-runtime.json", appRoot), "utf8"));
  return validateCanonicalRuntimeArtifact(source);
}

function leaves(nodes: readonly SelfStudyNodePlan[]): SelfStudyNodePlan[] {
  return nodes.flatMap((node) => node.kind === "group" ? leaves(node.children) : [node]);
}


function escapeRenderedText(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function assertLeafContentVisible(index: string, node: SelfStudyNodePlan): void {
  const visible = (value: string, message: string): void => {
    assert.ok(index.includes(escapeRenderedText(value)) || index.includes(renderStudyInline(value)), message);
  };

  switch (node.kind) {
    case "prose":
      visible(node.text, `missing static prose ${node.sourceBlockId}`);
      return;
    case "math":
      visible(node.expression, `missing static math expression ${node.sourceBlockId}`);
      visible(node.spokenText, `missing static math spoken text ${node.sourceBlockId}`);
      return;
    case "code":
      visible(node.code, `missing static code ${node.sourceBlockId}`);
      visible(node.fallback, `missing static code fallback ${node.sourceBlockId}`);
      return;
    case "media-reference":
      visible(node.alternativeText, `missing static media alternative text ${node.sourceBlockId}`);
      return;
    case "list":
      for (const item of node.items) {
        visible(item.text, `missing static list item ${item.id}`);
      }
      return;
    case "definition-list":
      for (const entry of node.entries) {
        const definitions = renderSymbolDefinitions(entry.explanation ?? entry.description ?? "");
        if (definitions) {
          assert.ok(index.includes(definitions), `missing complete authored symbol definitions ${entry.id}`);
          continue;
        }
        if (entry.expression) {
          assert.ok(index.includes(`<dt>${renderStudyMath(entry.expression)}</dt>`), `missing static symbol term ${entry.id}`);
        } else {
          visible(entry.term, `missing static definition term ${entry.id}`);
        }
        if (entry.description) {
          visible(entry.description, `missing static definition description ${entry.id}`);
        }
      }
      return;
    case "table":
      visible(node.caption, `missing static table caption ${node.sourceBlockId}`);
      if (node.description) {
        visible(node.description, `missing static table description ${node.sourceBlockId}`);
      }
      for (const column of node.columns) {
        visible(column.label, `missing static table column ${column.id}`);
      }
      for (const row of node.rows) {
        for (const cell of row.cells) {
          visible(cell.text, `missing static table cell ${cell.id}`);
        }
      }
      return;
    case "prompt":
      visible(node.prompt, `missing static prompt ${node.sourceBlockId}`);
      for (const option of node.options ?? []) {
        visible(option, `missing static prompt option ${node.sourceBlockId}`);
      }
      visible(node.fallback, `missing static prompt fallback ${node.sourceBlockId}`);
      return;
    case "diagram":
      visible(node.label, `missing static diagram label ${node.sourceBlockId}`);
      visible(node.description, `missing static diagram description ${node.sourceBlockId}`);
      for (const item of node.nodes) {
        visible(item.label, `missing static diagram node ${item.id}`);
      }
      for (const edge of node.edges) {
        visible(edge.label, `missing static diagram edge ${edge.id}`);
      }
      for (const role of node.participantRoles ?? []) {
        visible(role.label, `missing static participant role ${role.id}`);
      }
      for (const message of node.messages ?? []) {
        visible(message.label, `missing static interaction message ${message.id}`);
      }
      for (const state of node.states ?? []) {
        visible(state.label, `missing static diagram state ${state.id}`);
        for (const annotation of state.sharedEdgeAnnotations) {
          visible(annotation.label, `missing static diagram annotation ${annotation.id}`);
        }
        for (const binding of state.participantBindings ?? []) {
          visible(binding.label, `missing static participant binding ${binding.roleId}`);
        }
      }
      return;
    case "chart":
      if (node.chartType === "box" || node.chartType === "histogram"
        || node.chartType === "histogram2d" || node.chartType === "observations" || node.chartType === "experiment") {
        const chart = node.payload;
        visible(chart.label, `missing scientific chart label ${node.sourceBlockId}`);
        visible(chart.description, `missing scientific chart description ${node.sourceBlockId}`);
        // Scientific adapters carry a typed payload, not bar/line fields on the
        // plan itself. Require the complete numeric alternative, not just chrome.
        assert.ok(node.staticFallback.length > chart.label.length + chart.description.length);
        visible(node.staticFallback, `missing scientific chart numeric fallback ${node.sourceBlockId}`);
        return;
      }
      if (node.chartType === "dot") {
        const chart = node.payload;
        visible(chart.label, `missing dot plot label ${node.sourceBlockId}`);
        visible(chart.description, `missing dot plot description ${node.sourceBlockId}`);
        visible(chart.xAxis.label, `missing dot plot x-axis ${node.sourceBlockId}`);
        visible(chart.yAxis.label, `missing dot plot y-axis ${node.sourceBlockId}`);
        for (const group of chart.groups) {
          visible(group.label, `missing dot plot group ${group.id}`);
          for (const datum of group.data) {
            assert.ok(index.includes(`data-chart-datum-id="${datum.id}"`), `missing dot plot observation ${datum.id}`);
            visible(String(datum.value), `missing dot plot value ${datum.id}`);
          }
        }
        for (const curve of chart.curves ?? []) {
          visible(curve.label, `missing dot plot curve ${curve.id}`);
          for (const datum of curve.data) {
            visible(String(datum.x), `missing curve x ${curve.id}`);
            visible(String(datum.y), `missing curve y ${curve.id}`);
          }
        }
        return;
      }
      visible(node.label, `missing static chart label ${node.sourceBlockId}`);
      visible(node.description, `missing static chart description ${node.sourceBlockId}`);
      visible(node.xAxis.label, `missing static chart x-axis ${node.sourceBlockId}`);
      visible(node.yAxis.label, `missing static chart y-axis ${node.sourceBlockId}`);
      if (node.chartType === "bar") {
        for (const datum of node.data) {
          visible(datum.category, `missing static chart datum ${datum.id}`);
          visible(String(datum.value), `missing static chart value ${datum.id}`);
        }
      } else {
        for (const series of node.series) {
          visible(series.label, `missing static chart series ${series.id}`);
          for (const datum of series.data) {
            visible(String(datum.x), `missing static chart x value ${datum.id}`);
            visible(String(datum.y), `missing static chart y value ${datum.id}`);
          }
        }
      }
      for (const annotation of node.annotations ?? []) {
        visible(annotation.label, `missing static chart annotation ${annotation.id}`);
      }
      return;
    case "group":
      throw new Error(`group ${node.sourceBlockId} must be flattened before leaf assertions`);
  }
}

test("self-study app consumes a validated generated canonical SceneDocument transport", async () => {
  const artifact = await readRuntimeArtifact();
  assert.equal(artifact.artifactVersion, "1.0");
  assert.match(artifact.datasetFingerprint, /^sha256:[0-9a-f]{64}$/);
  assert.ok(artifact.sceneDocuments.length > 0);
  for (const documentValue of artifact.sceneDocuments) {
    const result = createSelfStudyRenderPlan(documentValue);
    assert.deepEqual(result.diagnostics, []);
    assert.ok(result.plan);
  }
});

test("generated runtime exposes the validated Chemometrics course bundle in authored placement order", async () => {
  const artifact = await readRuntimeArtifact();
  assert.equal(artifact.teachingOfferingDocuments.length, 1);
  const documentValue = artifact.teachingOfferingDocuments[0]!;
  assert.equal(documentValue.datasetFingerprint, artifact.datasetFingerprint);
  assert.equal(
    documentValue.offering.id,
    "https://w3id.org/project-chemie-digital/resource/teaching-offering-chemometrics-applied-statistics",
  );

  const placementsByUnit = new Map(documentValue.placements.map((item) => [item.unitId, item]));
  const random = placementsByUnit.get("https://w3id.org/project-chemie-digital/resource/learning-unit-random-variables");
  const mean = placementsByUnit.get("https://w3id.org/project-chemie-digital/resource/learning-unit-mean-values");
  const variance = placementsByUnit.get("https://w3id.org/project-chemie-digital/resource/learning-unit-variance-dispersion");
  assert.ok(random);
  assert.ok(mean);
  assert.ok(variance);
  assert.ok(random.position < mean.position);
  assert.ok(mean.position < variance.position);
  assert.equal(mean.position - random.position, 10);
  assert.equal(variance.position - mean.position, 10);

  const introduction = placementsByUnit.get("https://w3id.org/project-chemie-digital/resource/learning-unit-chemometrics-introduction");
  if (introduction) {
    assert.ok(introduction.position < random.position);
    assert.equal(random.position - introduction.position, 10);
  }

  assert.ok(artifact.sceneDocumentBindings);
  const boundPathIds = new Set(artifact.sceneDocumentBindings.map((item) => item.pathId));
  assert.ok(boundPathIds.has("https://w3id.org/project-chemie-digital/resource/path-chemometrics-random-variables-lecture"));
  assert.ok(boundPathIds.has("https://w3id.org/project-chemie-digital/resource/path-chemometrics-mean-values-lecture"));
  assert.ok(boundPathIds.has("https://w3id.org/project-chemie-digital/resource/path-chemometrics-variance-dispersion-lecture"));
  if (introduction) {
    assert.ok(boundPathIds.has("https://w3id.org/project-chemie-digital/resource/path-chemometrics-introduction"));
  }
});

test("browser and static loaders share the core runtime validator without app-local artifact schemas", async () => {
  const browserSource = await readFile(new URL("src/scene-data.ts", appRoot), "utf8");
  const staticSource = await readFile(new URL("scripts/generate-static.mts", appRoot), "utf8");
  for (const source of [browserSource, staticSource]) {
    assert.match(source, /validateCanonicalRuntimeArtifact/);
    assert.doesNotMatch(source, /interface\s+(CanonicalRuntimeArtifact|RuntimeArtifact)/);
    assert.doesNotMatch(source, /as\s+(CanonicalRuntimeArtifact|RuntimeArtifact)/);
  }
  assert.match(browserSource, /canonicalSelfStudyTeachingOfferingDocuments/);
  assert.doesNotMatch(staticSource, /teachingOfferingDocuments\.(map|forEach)|canonicalSelfStudyTeachingOfferingDocuments/);
});

test("generated static-first shell contains all self-study leaf fallback content", async () => {
  const artifact = await readRuntimeArtifact();
  const index = await readFile(new URL("index.html", appRoot), "utf8");
  assert.match(index, /self-study-runtime-fallback:start/);
  assert.match(index, /self-study-runtime-fallback:end/);
  assert.match(index, /class="self-study-document"/);
  assert.match(index, /class="course-world"/);
  assert.match(index, /Course map/);
  assert.match(index, /In preparation/);
  assert.match(index, /href="#course-document-/);
  for (const documentValue of artifact.sceneDocuments) {
    const plan = createSelfStudyRenderPlan(documentValue).plan!;
    for (const section of plan.sections) {
      assert.ok(index.includes(escapeRenderedText(section.semanticLabel))||index.includes(renderStudyInline(section.semanticLabel)), `missing static section ${section.semanticLabel}`);
      for (const node of leaves(section.nodes)) {
        assert.ok(
          index.includes(`data-source-block-id="${node.sourceBlockId}"`),
          `missing static block ${node.sourceBlockId}`,
        );
        assertLeafContentVisible(index, node);
      }
    }
  }
});

test("generated static-first shell renders DefinitionList terms and descriptions through semantic dl markup", async () => {
  const artifact = await readRuntimeArtifact();
  const index = await readFile(new URL("index.html", appRoot), "utf8");
  const definitionLists = artifact.sceneDocuments.flatMap((documentValue) => {
    const plan = createSelfStudyRenderPlan(documentValue).plan!;
    return plan.sections.flatMap((section) => leaves(section.nodes))
      .filter((node): node is Extract<SelfStudyNodePlan, { readonly kind: "definition-list" }> => node.kind === "definition-list");
  });

  assert.ok(definitionLists.length > 0, "expected at least one generated DefinitionList block");
  for (const node of definitionLists) {
    assert.ok(index.includes(`data-source-block-id="${node.sourceBlockId}"`), `missing static DefinitionList block ${node.sourceBlockId}`);
    for (const entry of node.entries) {
      const definitions = renderSymbolDefinitions(entry.explanation ?? entry.description ?? "");
      if (definitions) {
        assert.match(definitions, /<dl class="authored-symbol-definitions">/u);
        assert.match(definitions, /<dt>.+?<\/dt><dd>.+?<\/dd>/u);
        assert.ok(index.includes(definitions), `missing semantic authored dt/dd definitions for ${entry.id}`);
        continue;
      }
      const term = entry.expression ? renderStudyMath(entry.expression) : renderStudyInline(entry.term);
      assert.ok(index.includes(`<dt>${term}</dt>`), `missing semantic dt for ${entry.id}`);
      if (entry.description) {
        const description = renderStudyInline(entry.description);
        assert.ok(index.includes(`<dd>${description}</dd>`), `missing semantic dd for ${entry.id}`);
      }
    }
  }
});

test("browser app has no semantic-store, persistence, account or telemetry integration", async () => {
  for (const path of ["src/main.ts", "src/scene-data.ts", "src/course-world.ts", "src/learner-state.ts", "scripts/generate-static.mts"]) {
    const source = await readFile(new URL(path, appRoot), "utf8");
    assert.doesNotMatch(source, /Fuseki|SPARQL|localStorage|indexedDB|document\.cookie|telemetry|analytics|account|fetch\s*\(/i);
  }
});

test("course world browser navigation keeps all renderable documents mounted and switches visibility only", async () => {
  const main = await readFile(new URL("src/main.ts", appRoot), "utf8");
  assert.match(main, /availableCourseWorldDocumentIds/);
  assert.match(main, /controllers\.push\(mountSelfStudyRenderPlan/);
  assert.match(main, /documentRoot\.hidden = true/);
  assert.match(main, /element\.hidden = candidateId !== documentId/);
  assert.match(main, /worldRoot\.hidden = true/);
  assert.match(main, /studyRoot\.hidden = false/);
  assert.match(main, /Back to course map/);
  assert.doesNotMatch(main, /sourcePathId\.(replace|split)|endsWith\(|startsWith\("ex:"\)/);
});

test("successful enhancement removes static duplicate anchor targets only after all mounts", async () => {
  const main = await readFile(new URL("src/main.ts", appRoot), "utf8");
  const mountIndex = main.lastIndexOf("controllers.push(mountSelfStudyRenderPlan");
  const clearFallbackIndex = main.indexOf("fallbackRoot.replaceChildren()");
  const hideFallbackIndex = main.indexOf("fallbackRoot.hidden = true");
  const showEnhancedIndex = main.indexOf("enhancedRoot.hidden = false");
  const catchIndex = main.indexOf("} catch (error)");

  assert.ok(mountIndex >= 0, "enhancement mount is missing");
  assert.ok(clearFallbackIndex > mountIndex, "static fallback must only be removed after successful mounts");
  assert.ok(clearFallbackIndex < hideFallbackIndex, "duplicate fallback ids must be removed before hiding the static root");
  assert.ok(hideFallbackIndex < showEnhancedIndex, "enhanced root must only become visible after fallback targets are removed");
  assert.ok(showEnhancedIndex < catchIndex, "success lifecycle must complete before the failure path");

  const failurePath = main.slice(catchIndex);
  assert.doesNotMatch(failurePath, /fallbackRoot\.replaceChildren\(\)/, "failure recovery must preserve generated static content");
  assert.match(failurePath, /fallbackRoot\.hidden = false/, "failure recovery must restore the static root");
});

test("static fallback stays present when enhancement is unavailable", async () => {
  const index = await readFile(new URL("index.html", appRoot), "utf8");
  const main = await readFile(new URL("src/main.ts", appRoot), "utf8");
  assert.match(index, /id="self-study-static"/);
  assert.match(index, /id="self-study-enhanced"[^>]*hidden/);
  assert.match(main, /fallbackRoot\.hidden = true/);
  assert.match(main, /catch \(error\)[\s\S]*fallbackRoot\.hidden = false/);
});

test("learner-state runtime is derived only from renderer source identities", async () => {
  const artifact = await readRuntimeArtifact();
  const plans = artifact.sceneDocuments.map((documentValue) => createSelfStudyRenderPlan(documentValue).plan!);
  const runtime = createSelfStudyLearnerRuntime(artifact.datasetFingerprint, plans);
  assert.equal(runtime.datasetFingerprint, artifact.datasetFingerprint);
  assert.deepEqual(runtime.documents.map((item) => item.documentId), plans.map((plan) => plan.sourceDocumentId));
  for (const [index, documentValue] of runtime.documents.entries()) {
    assert.deepEqual(documentValue.sceneIds, plans[index]!.sections.map((section) => section.sourceSceneId));
    assert.ok(documentValue.blocks.every((block) => block.sceneId && block.blockId));
  }
});

test("restore preflights every controller before applying any learner-state mutation", () => {
  let commits = 0;
  const first: SelfStudyController = {
    sourceDocumentId: "doc:first",
    captureLearnerState: () => ({ documentId: "doc:first", promptResponses: [], disclosures: [] }),
    prepareLearnerStateRestore: () => () => { commits += 1; },
    destroy: () => undefined,
  };
  const second: SelfStudyController = {
    sourceDocumentId: "doc:second",
    captureLearnerState: () => ({ documentId: "doc:second", promptResponses: [], disclosures: [] }),
    prepareLearnerStateRestore: () => { throw new Error("preflight failed"); },
    destroy: () => undefined,
  };
  const documentValue = createLearnerStateDocument("sha256:test", []);
  assert.throws(() => restoreSelfStudyLearnerStateAtomically(documentValue, [first, second]), /preflight failed/);
  assert.equal(commits, 0);
});

test("course world styling has a reduced-motion fallback", async () => {
  const styles = await readFile(new URL("src/styles.css", appRoot), "utf8");
  assert.match(styles, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(styles, /transition:\s*none\s*!important/);
  assert.match(styles, /animation:\s*none\s*!important/);
});

test("explicit learner-state chrome is local-file based and reload remains ephemeral", async () => {
  const source = await readFile(new URL("src/learner-state.ts", appRoot), "utf8");
  assert.match(source, /Lernstand exportieren/);
  assert.match(source, /Lernstand importieren/);
  assert.match(source, /new Blob/);
  assert.match(source, /file\.text\(\)/);
  assert.doesNotMatch(source, /beforeunload|pagehide|visibilitychange/i);
});


test("generated Chemometrics runtime exposes section-aware 1.1 regions with exact current coverage", async () => {
  const artifact = await readRuntimeArtifact();
  const documentValue = artifact.teachingOfferingDocuments[0]!;
  assert.equal(documentValue.version, "1.1");
  if (documentValue.version !== "1.1") throw new Error("expected section-aware TeachingOfferingRuntimeDocument");

  assert.equal(documentValue.sections.length, 7);
  const grouped = documentValue.sections.flatMap((section) => section.placementIds);
  assert.deepEqual(
    [...grouped].sort(),
    documentValue.placements.map((placement) => placement.id).sort(),
  );
  assert.equal(new Set(grouped).size, grouped.length);
  const modeling = documentValue.sections.find((section) => section.id.endsWith("/offering-section-chemometrics-data-modeling"))!;
  assert.deepEqual(
    modeling.placementIds.map((id) => id.split("/").at(-1)),
    ["unit-placement-chemometrics-linear-regression", "unit-placement-chemometrics-regression-uncertainty"],
  );
  const experimentalDesign = documentValue.sections.find(section => section.id.endsWith("/offering-section-chemometrics-experimental-design"));
  assert.deepEqual(experimentalDesign?.placementIds.map(id => id.split("/").at(-1)),
    ["unit-placement-chemometrics-design-of-experiments-i"]);
  assert.equal(documentValue.sections.filter((section) => section.placementIds.length === 0).length, 2);
});

test("course-world projection stays generic and does not hardcode Chemometrics section labels", async () => {
  const source = await readFile(new URL("src/course-world.ts", appRoot), "utf8");
  assert.match(source, /offering\.version === "1\.1"/);
  assert.match(source, /section\.placementIds/);
  assert.match(source, /section\.position/);
  assert.doesNotMatch(
    source,
    /Getting Started|Data Characterization|Similarity Analysis|Data Modeling|Signal Processing|Uncertainties|Experimental Design/,
  );
});

test("generated static world renders every authored region, description, member route and empty state", async () => {
  const artifact = await readRuntimeArtifact();
  const documentValue = artifact.teachingOfferingDocuments[0]!;
  assert.equal(documentValue.version, "1.1");
  if (documentValue.version !== "1.1") throw new Error("expected section-aware TeachingOfferingRuntimeDocument");
  const index = await readFile(new URL("index.html", appRoot), "utf8");

  assert.match(index, /class="course-world-sections"/);
  assert.match(index, /class="course-world-region"/);
  for (const section of documentValue.sections) {
    for (const label of section.labels) assert.ok(index.includes(escapeRenderedText(label.value)), `missing static section label ${section.id}`);
    for (const description of section.descriptions) {
      assert.ok(index.includes(escapeRenderedText(description.value)), `missing static section description ${section.id}`);
    }
  }
  assert.equal(
    (index.match(/class="course-world-section-empty">In preparation/g) ?? []).length,
    documentValue.sections.filter((section) => section.placementIds.length === 0).length,
    "expected all authored empty sections to remain visible",
  );
});

test("browser region focus is keyboard-semantic and preserves direct unit start navigation", async () => {
  const main = await readFile(new URL("src/main.ts", appRoot), "utf8");
  const courseWorld = await readFile(new URL("src/course-world.ts", appRoot), "utf8");

  assert.match(courseWorld, /button type="button" class="course-world-section-focus"/);
  assert.match(courseWorld, /aria-controls=/);
  assert.match(courseWorld, /aria-pressed="false"/);
  assert.match(main, /button\[data-focus-course-section-id\]/);
  assert.match(main, /candidate\.setAttribute\("aria-pressed", "false"\)/);
  assert.match(main, /target\.classList\.add\("is-focused"\)/);
  assert.match(main, /target\.focus\(\)/);
  assert.match(main, /button\[data-scene-document-id\]/);
  assert.match(main, /returnFocus = trigger/);
});

test("section-region styling is responsive and reduced-motion safe without semantic label selectors", async () => {
  const styles = await readFile(new URL("src/styles.css", appRoot), "utf8");
  assert.match(styles, /\.course-world-sections\s*\{/);
  assert.match(styles, /\.course-world-region\s*\{/);
  assert.match(styles, /nth-child\(6n \+ 1\)/);
  assert.match(styles, /@media\s*\(max-width:\s*48rem\)[\s\S]*\.course-world-sections/);
  assert.match(styles, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.doesNotMatch(
    styles,
    /Getting Started|Data Characterization|Similarity Analysis|Data Modeling|Signal Processing|Uncertainties|Experimental Design/,
  );
});
