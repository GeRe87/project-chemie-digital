import assert from "node:assert/strict";
import test from "node:test";

import type { SceneDocument } from "../../../packages/core/src/scene-document.ts";
import { mountSceneDocuments, type MinimalElement } from "../src/preview.ts";

class FakeElement implements MinimalElement {
  private html = "";
  className = "";
  textContent: string | null = null;
  children: FakeElement[] = [];
  attributes = new Map<string, string>();
  get innerHTML(): string { return this.html; }
  set innerHTML(value: string) { this.html = value; this.children = []; this.textContent = value.replace(/<[^>]*>/gu,"").replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&quot;",'"').replaceAll("&#39;","'").replaceAll("&amp;","&"); }
  appendChild(node: MinimalElement): void { this.children.push(node as FakeElement); }
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
}

const document: SceneDocument = {
  version: "1.0",
  id: "scene-document:keypoint-preview",
  sourcePathId: "ex:path-keypoint-preview",
  scenes: [{
    id: "scene:keypoint-preview",
    source: [{ resourceId: "ex:keypoint-preview-scene" }],
    blocks: [
      {
        kind: "prose",
        id: "block:heading",
        source: [{ resourceId: "ex:keypoint-preview-focus" }],
        text: "KeyPoint preview",
        intent: { kind: "introduce" },
      },
      {
        kind: "list",
        id: "block:keypoints",
        source: [{ resourceId: "ex:keypoint-owner", relationPath: "cd:hasKeyPoint" }],
        listStyle: "unordered",
        items: [
          { id: "item:one", text: "First authored point", source: [{ resourceId: "ex:keypoint-one", relationPath: "cd:body" }] },
          { id: "item:two", text: "Second authored point", source: [{ resourceId: "ex:keypoint-two", relationPath: "cd:body" }] },
        ],
      },
    ],
    readingOrder: ["block:heading", "block:keypoints"],
  }],
};

test("pitch preview renders semantic list markup with item-level source identity", () => {
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, [document]);
  const section = root.children[0]!;
  const list = section.children[1]!;
  assert.equal(list.className, "keypoint-list");
  assert.equal(list.attributes.get("data-resource-id"), "ex:keypoint-owner");
  assert.equal(list.attributes.get("data-relation-path"), "cd:hasKeyPoint");
  assert.deepEqual(
    list.children.map((item) => item.children[0]?.textContent),
    ["First authored point", "Second authored point"],
  );
  assert.deepEqual(
    list.children.map((item) => item.children[0]?.className),
    ["pcd-list-item-text", "pcd-list-item-text"],
  );
  assert.equal(list.children[0]?.attributes.get("data-list-item-id"), "item:one");
  assert.equal(list.children[0]?.attributes.get("data-resource-id"), "ex:keypoint-one");
  assert.equal(list.children[0]?.attributes.get("data-relation-path"), "cd:body");
  destroy();
});


const conceptSpecificationDocument: SceneDocument = {
  version: "1.0",
  id: "scene-document:generic-concept-specification",
  sourcePathId: "path:opaque",
  scenes: [{
    id: "scene:opaque",
    source: [{ resourceId: "resource:scene" }],
    blocks: [
      {
        kind: "prose",
        id: "block:heading",
        text: "Generic semantic model",
        intent: { kind: "introduce" },
        source: [{ resourceId: "resource:heading" }],
      },
      {
        kind: "list",
        id: "block:cards",
        listStyle: "unordered",
        intent: { kind: "explain" },
        source: [{ resourceId: "resource:cards" }],
        items: [
          { id: "item:a", text: "First", source: [{ resourceId: "resource:a" }] },
          { id: "item:b", text: "Second", source: [{ resourceId: "resource:b" }] },
          { id: "item:c", text: "Third", source: [{ resourceId: "resource:c" }] },
        ],
      },
      {
        kind: "prose",
        id: "block:takeaway",
        text: "Generic takeaway",
        intent: { kind: "explain" },
        source: [{ resourceId: "resource:takeaway" }],
      },
    ],
    readingOrder: ["block:heading", "block:cards", "block:takeaway"],
  }],
};

test("pitch preview projects concept cards through generic cards-with-footer progression", () => {
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, [conceptSpecificationDocument]);
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-layout"), undefined);
  assert.equal(section.attributes.get("data-composition"), "progression-stage");
  assert.equal(section.attributes.get("data-composition-profile"), "cards-with-footer");
  assert.deepEqual(
    section.children.map((child) =>
      child.attributes.get("data-composition-region-container")
        ?? child.attributes.get("data-composition-region")
    ),
    ["heading", "main", "footer"],
  );
  assert.equal(section.children[1]!.children[0]!.attributes.get("data-component-kind"), "list-collection");
  assert.equal(section.children[2]!.children[0]!.attributes.get("data-component-kind"), "info-surface");
  destroy();
});


const hierarchyFlowDocument: SceneDocument = {
  version: "1.1",
  id: "scene-document:generic-hierarchy",
  sourcePathId: "path:generic-hierarchy",
  scenes: [{
    id: "scene:generic-hierarchy",
    source: [{ resourceId: "resource:hierarchy-scene" }],
    blocks: [
      { kind: "prose", id: "hier:heading", text: "Hierarchy", intent: { kind: "introduce" }, source: [{ resourceId: "resource:hier-heading" }] },
      { kind: "prose", id: "hier:intro", text: "Intro", intent: { kind: "explain" }, source: [{ resourceId: "resource:hier-intro" }] },
      {
        kind: "diagram",
        id: "hier:diagram",
        diagramType: "flow",
        label: "Three levels",
        description: "Three levels",
        source: [{ resourceId: "resource:hier-diagram" }],
        nodes: [
          { id: "hier:a", label: "A", source: [{ resourceId: "resource:a" }] },
          { id: "hier:b", label: "B", source: [{ resourceId: "resource:b" }] },
          { id: "hier:c", label: "C", source: [{ resourceId: "resource:c" }] },
        ],
        edges: [
          { id: "hier:ab", sourceNodeId: "hier:a", targetNodeId: "hier:b", label: "ab", source: [{ resourceId: "resource:ab" }] },
          { id: "hier:bc", sourceNodeId: "hier:b", targetNodeId: "hier:c", label: "bc", source: [{ resourceId: "resource:bc" }] },
        ],
      },
      { kind: "prose", id: "hier:takeaway", text: "Takeaway", intent: { kind: "explain" }, source: [{ resourceId: "resource:hier-takeaway" }] },
    ],
    readingOrder: ["hier:heading", "hier:intro", "hier:diagram", "hier:takeaway"],
  }],
};

test("pitch preview exposes generic compact process progression regions", () => {
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, [hierarchyFlowDocument]);
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-layout"), undefined);
  assert.equal(section.attributes.get("data-composition"), "progression-stage");
  assert.equal(section.attributes.get("data-composition-profile"), "compact-linear");
  assert.deepEqual(
    section.children.map((child) =>
      child.attributes.get("data-composition-region-container")
        ?? child.attributes.get("data-composition-region")
    ),
    ["heading", "prelude", "main", "footer"],
  );
  assert.equal(section.children[1]!.children[0]!.attributes.get("data-component-kind"), "info-surface");
  assert.equal(section.children[2]!.children[0]!.attributes.get("data-component-kind"), "visual");
  assert.equal(section.children[3]!.children[0]!.attributes.get("data-component-kind"), "info-surface");
  destroy();
});

const referenceCodeDocument: SceneDocument = {
  version: "1.0",
  id: "scene-document:generic-reference-code",
  sourcePathId: "path:generic-reference-code",
  scenes: [{
    id: "scene:generic-reference-code",
    source: [{ resourceId: "resource:reference-scene" }],
    blocks: [
      { kind: "prose", id: "ref:heading", text: "Reference", intent: { kind: "introduce" }, source: [{ resourceId: "resource:ref-heading" }] },
      { kind: "prose", id: "ref:banner", text: "Banner", intent: { kind: "explain" }, source: [{ resourceId: "resource:ref-banner" }] },
      {
        kind: "list",
        id: "ref:terms",
        listStyle: "unordered",
        source: [{ resourceId: "resource:ref-terms" }],
        items: Array.from({ length: 6 }, (_, index) => ({
          id: `ref:item:${index + 1}`,
          text: `Term ${index + 1}`,
          source: [{ resourceId: `resource:ref-item:${index + 1}` }],
        })),
      },
      { kind: "prose", id: "ref:code-label", text: "Code label", intent: { kind: "explain" }, source: [{ resourceId: "resource:ref-code-label" }] },
      { kind: "code", id: "ref:code", language: "text", code: "opaque", fallback: "opaque", editable: false, executable: false, source: [{ resourceId: "resource:ref-code" }] },
      { kind: "prose", id: "ref:reading", text: "Reading", intent: { kind: "explain" }, source: [{ resourceId: "resource:ref-reading" }] },
    ],
    readingOrder: ["ref:heading", "ref:banner", "ref:terms", "ref:code-label", "ref:code", "ref:reading"],
  }],
};

test("pitch preview exposes generic list-code support workbench", () => {
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, [referenceCodeDocument]);
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-layout"), undefined);
  assert.equal(section.attributes.get("data-composition"), "learning-stage");
  assert.equal(section.attributes.get("data-composition-profile"), "list-code-reference");
  assert.deepEqual(
    section.children.map((child) =>
      child.attributes.get("data-composition-region-container")
        ?? child.attributes.get("data-composition-region")
    ),
    ["heading", "lead", "primary", "secondary"],
  );
  assert.equal(section.children[1]!.children[0]!.attributes.get("data-component-kind"), "info-surface");
  assert.equal(section.children[2]!.children[0]!.attributes.get("data-component-kind"), "list-collection");
  assert.deepEqual(
    section.children[3]!.children.map((child) => child.attributes.get("data-component-kind")),
    ["info-surface", "code", "info-surface"],
  );
  destroy();
});


const definitionListDocument: SceneDocument = {
  version: "1.4",
  id: "scene-document:definition-list-preview",
  sourcePathId: "ex:path-definition-list-preview",
  scenes: [{
    id: "scene:definition-list-preview",
    source: [{ resourceId: "ex:definition-list-preview-scene" }],
    blocks: [
      {
        kind: "prose",
        id: "block:heading",
        source: [{ resourceId: "ex:definition-list-preview-focus" }],
        text: "Definition list preview",
        intent: { kind: "introduce" },
      },
      {
        kind: "definition-list",
        id: "block:definitions",
        source: [{ resourceId: "ex:definition-list-owner", relationPath: "cd:hasDefinitionListEntry" }],
        entries: [
          {
            id: "entry:purpose",
            term: "purpose",
            description: "quantify signal",
            source: [{ resourceId: "ex:purpose", relationPath: "skos:prefLabel@en" }],
          },
          {
            id: "entry:version",
            term: "version",
            source: [{ resourceId: "ex:version", relationPath: "skos:prefLabel@en" }],
          },
        ],
      },
    ],
    readingOrder: ["block:heading", "block:definitions"],
  }],
};

test("pitch preview renders definition-list semantic markup without lexical parsing", () => {
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, [definitionListDocument]);
  const section = root.children[0]!;
  assert.equal(section.attributes.get("data-composition"), "learning-stage");
  assert.equal(section.attributes.get("data-composition-profile"), "definition-deck");
  const mainRegion = section.children[1]!;
  assert.equal(mainRegion.attributes.get("data-composition-region-container"), "main");
  const list = mainRegion.children[0]!;
  assert.equal(list.className, "definition-list");
  assert.equal(list.attributes.get("data-relation-path"), "cd:hasDefinitionListEntry");
  assert.equal(list.children[0]?.className, "definition-list-entry");
  assert.equal(list.children[0]?.attributes.get("data-definition-entry-index"), "0");
  assert.match(list.children[0]?.attributes.get("style") ?? "", /--definition-entry-hue:/);
  assert.equal(list.children[0]?.children[0]?.className, "definition-list-term");
  assert.equal(list.children[0]?.children[0]?.children[0]?.className, "definition-list-title");
  assert.equal(list.children[0]?.children[0]?.children[0]?.textContent, "purpose");
  assert.equal(list.children[0]?.children[1]?.className, "definition-list-description");
  assert.equal(list.children[0]?.children[1]?.textContent, "quantify signal");
  assert.equal(list.children[1]?.className, "definition-list-entry");
  assert.equal(list.children[1]?.children[0]?.className, "definition-list-term");
  assert.equal(list.children[1]?.children[0]?.children[0]?.textContent, "version");
  destroy();
});


test("rich mathematical card titles occupy one header item beside the number",()=>{
  const document=structuredClone(definitionListDocument);
  for(const scene of document.scenes)for(const block of scene.blocks)if(block.kind==='definition-list'){
    Object.assign(block,{entries:block.entries.map(entry=>({...entry,term:'f(cᵢ)'}))});
  }
  const root=new FakeElement();
  mountSceneDocuments({root,createElement:()=>new FakeElement()},[document]);
  const walk=(node:FakeElement):FakeElement[]=>[node,...node.children.flatMap(walk)];
  const terms=walk(root).filter(node=>node.className==='definition-list-term');
  assert(terms.length);
  for(const term of terms){
    assert.equal(term.children.length,1);
    assert.equal(term.children[0]!.className,'definition-list-title');
    assert.match(term.children[0]!.innerHTML,/f[\s\S]*\([\s\S]*cᵢ[\s\S]*\)/u);
  }
});

const tableDocumentPreview: SceneDocument = {
  version: "1.5",
  id: "scene-document:table-preview",
  sourcePathId: "path:table-preview",
  scenes: [{
    id: "scene:table-preview",
    source: [{ resourceId: "resource:table-scene" }],
    blocks: [
      {
        kind: "prose",
        id: "block:heading",
        source: [{ resourceId: "resource:heading" }],
        text: "Table preview",
        intent: { kind: "introduce" },
      },
      {
        kind: "table",
        id: "block:table",
        source: [{ resourceId: "resource:table", relationPath: "cd:hasTableRow" }],
        caption: "Illustrative data object",
        description: "Two-column example",
        columns: [
          { id: "column:field", label: "Field", source: [{ resourceId: "resource:column-field" }] },
          { id: "column:value", label: "Example", source: [{ resourceId: "resource:column-value" }] },
        ],
        rows: [{
          id: "row:identifier",
          source: [{ resourceId: "resource:row-identifier" }],
          cells: [
            { id: "cell:field", text: "Identifier", source: [{ resourceId: "resource:cell-field" }] },
            { id: "cell:value", text: "doi:example", source: [{ resourceId: "resource:cell-value" }] },
          ],
        }],
      },
    ],
    readingOrder: ["block:heading", "block:table"],
  }],
};

test("pitch preview renders semantic table markup with source identity", () => {
  const root = new FakeElement();
  const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, [tableDocumentPreview]);
  const section = root.children[0]!;
  const table = section.children[1]!;
  assert.equal(table.className, "data-table");
  assert.equal(table.attributes.get("data-table-block-id"), "block:table");
  assert.equal(table.children[0]?.textContent, "Illustrative data object");
  assert.equal(table.children[1]?.children[0]?.children[0]?.textContent, "Field");
  assert.equal(table.children[2]?.children[0]?.children[0]?.textContent, "Identifier");
  assert.equal(table.children[2]?.children[0]?.children[1]?.textContent, "doi:example");
  destroy();
});

test("table excerpts group headers and retain the authored head and optional tail", () => {
  const scene = tableDocumentPreview.scenes[0]!;
  const table = scene.blocks.find(block => block.kind === "table")!;
  const template = table.rows[0]!;
  const rows = Array.from({ length: 5 }, (_, i) => ({
    ...template, id: `row:${i + 1}`,
    cells: template.cells.map(cell => ({ ...cell, id: `${cell.id}:${i + 1}` })),
  }));
  const columns = table.columns.map(column => ({ ...column, excerptHeader: "Shared header" }));
  for (const tailRows of [undefined, 1]) {
    const root = new FakeElement();
    const excerpt = { ...table, columns, rows, excerpt: { headRows: 2, tailRows } };
    const destroy = mountSceneDocuments({ root, createElement: () => new FakeElement() }, [{
      ...tableDocumentPreview, scenes: [{ ...scene, blocks: scene.blocks.map(block => block === table ? excerpt : block) }],
    }]);
    const rendered = root.children[0]!.children[1]!;
    assert.equal(rendered.attributes.get("data-table-excerpt"), tailRows ? "middle" : "end");
    assert.equal(rendered.children[1]?.attributes.get("span"), "2");
    const band = rendered.children[2]?.children[0]?.children[0];
    assert.equal(band?.attributes.get("colspan"), "2");
    assert.equal(band?.textContent, "Shared header");
    const projectedRows = rendered.children[3]!.children;
    assert.deepEqual(projectedRows.map(row => row.attributes.get("data-table-row-id")),
      tailRows ? ["row:1", "row:2", undefined, "row:5"] : ["row:1", "row:2", undefined]);
    assert.equal(projectedRows[2]?.children[0]?.textContent, tailRows ? "2 rows omitted" : "3 rows omitted");
    assert.equal(excerpt.rows.length, 5);
    destroy();
  }
});
