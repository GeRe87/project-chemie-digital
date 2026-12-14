import katex from "katex";
import {renderSymbolDefinitions} from "../../../packages/renderer-reveal/src/symbol-definitions.ts";
import {binaryDiagramFallback} from "../../../packages/core/src/binary-experiment.ts";
import { boxPlotStaticFallback } from "../../../packages/core/src/box-plot.ts";
import { histogramStaticFallback } from "../../../packages/core/src/histogram.ts";
import {experimentFallback} from '../../../packages/core/src/distribution-experiment.ts';
import { observationExplorerFallback } from "../../../packages/core/src/observation-explorer.ts";
import { teachingTextMarkup, teachingInlineMarkup, symbolLegendMarkup } from "./teaching-text.ts";
import { renderMathematicalDerivation, renderDerivationDetailButtons } from "../../../packages/renderer-reveal/src/mathematical-derivation.ts";
import { resolvePublicAssetUrl } from "./public-asset-url.ts";
import { dotPlotStaticFallback, validateSceneDocument, type SceneDocument, type SceneBlock, type SourceReference } from "../../../packages/core/src/scene-document.ts";
import { inferRevealCompositionFit } from "../../../packages/renderer-reveal/src/composition-fit.ts";
import {
  inferRevealCompositionPlan,
  resolveDefinitionFormulaPairs,
  resolveFormulaLegendUnits,
  resolveCodeFunctionLegendUnits,
  revealComponentDescriptor,
  shouldWrapRevealCompositionPlacement,
  type RevealCompositionPlacement,
} from "../../../packages/renderer-reveal/src/composition-policy.ts";
import { evaluateLectureContentBudget } from "../../../packages/renderer-reveal/src/lecture-readability.ts";

export interface MinimalElement {
  innerHTML: string;
  appendChild(node: MinimalElement): void;
  setAttribute(name: string, value: string): void;
  className: string;
  textContent: string | null;
}
export interface PitchDomPort { createElement(tag: string): MinimalElement; root: MinimalElement; }

/** Adapt native DOM nodes to the small renderer port without weakening its type contract. */
export function createBrowserPitchDomPort(root: HTMLElement): PitchDomPort {
  const elements = new WeakMap<MinimalElement, HTMLElement>();
  const wrap = (element: HTMLElement): MinimalElement => {
    const port: MinimalElement = {
      get innerHTML() { return element.innerHTML; },
      set innerHTML(value) { element.innerHTML = value; },
      get className() { return element.className; },
      set className(value) { element.className = value; },
      get textContent() { return element.textContent; },
      set textContent(value) { element.textContent = value; },
      setAttribute: (name, value) => element.setAttribute(name, value),
      appendChild(child) {
        const nativeChild = elements.get(child);
        if (!nativeChild) throw new Error("Cannot append an element from another DOM port");
        element.appendChild(nativeChild);
      },
    };
    elements.set(port, element);
    return port;
  };
  return { root: wrap(root), createElement: tag => wrap(root.ownerDocument.createElement(tag)) };
}

function sourceAttributes(node: MinimalElement, sources: readonly SourceReference[]): void {
  node.setAttribute("data-resource-id", sources.map((source) => source.resourceId).join(" "));
  const provenance = sources.flatMap((source) => source.provenanceIds ?? []);
  const relationPaths = sources.flatMap((source) => source.relationPath ? [source.relationPath] : []);
  if (provenance.length) node.setAttribute("data-provenance-ids", [...new Set(provenance)].sort().join(" "));
  if (relationPaths.length) node.setAttribute("data-relation-path", [...new Set(relationPaths)].sort().join(" "));
}

function blockPresentationAttributes(
  node: MinimalElement,
  block: SceneBlock,
  compositionDensity?: "comfortable" | "dense" | "compact",
  compositionPlacement?: RevealCompositionPlacement,
): void {
  if (compositionDensity) node.setAttribute("data-composition-density", compositionDensity);
  const component = revealComponentDescriptor(block);
  node.setAttribute("data-component-kind", component.kind);
  if (component.itemCount !== undefined) {
    node.setAttribute("data-component-item-count", String(component.itemCount));
  }
  if (compositionPlacement) {
    node.setAttribute("data-composition-region", compositionPlacement.region);
    node.setAttribute("data-composition-index", String(compositionPlacement.index));
    node.setAttribute("style", `--pcd-composition-index: ${compositionPlacement.index}`);
  }
  const disclosure = block.disclosure;
  if (disclosure?.mode !== "progressive" || disclosure.step === undefined || disclosure.exclusive) return;

  node.setAttribute("data-presentation-disclosure-mode", "progressive");
  node.setAttribute("data-presentation-disclosure-step", String(disclosure.step));
  node.setAttribute(
    "data-presentation-disclosure-trigger-resource-id",
    disclosure.triggerResourceId ?? "",
  );
  node.setAttribute("data-presentation-disclosure-visible", "false");
  node.setAttribute("aria-hidden", "true");
}

function chartStaticFallback(block: Extract<SceneBlock, { kind: "chart" }>): string {
  if(block.chartType==='experiment')return experimentFallback(block);
  if(block.chartType==="histogram"||block.chartType==="histogram2d")return histogramStaticFallback(block);
  if (block.chartType === "box") return boxPlotStaticFallback(block);
  if (block.chartType === "observations") return observationExplorerFallback(block);
  if (block.chartType === "dot") return dotPlotStaticFallback(block);
  if (block.chartType === "bar") {
    const unit = block.yAxis.unit ? ` ${block.yAxis.unit}` : "";
    return [
      block.label,
      block.description,
      ...block.data.map((datum) => `${datum.category}: ${datum.value}${unit}`),
      ...(block.annotations ?? []).map((annotation) => `Annotation: ${annotation.label}`),
    ].join("\n");
  }

  const xUnit = block.xAxis.unit ? ` ${block.xAxis.unit}` : "";
  const yUnit = block.yAxis.unit ? ` ${block.yAxis.unit}` : "";
  return [
    block.label,
    block.description,
    ...block.series.flatMap((series) => [
      `Series: ${series.label}`,
      ...series.data.map(
        (datum) => `x=${datum.x}${xUnit}, y=${datum.y}${yUnit}`,
      ),
    ]),
    ...(block.annotations ?? []).map(
      (annotation) => `Annotation: ${annotation.label}`,
    ),
  ].join("\n");
}

function diagramStaticFallback(block: Extract<SceneBlock, { kind: "diagram" }>): string {
  if(block.binaryExperiment)return binaryDiagramFallback(block);
  const labels = new Map(block.nodes.map((node) => [node.id, node.label]));
  return [
    block.label,
    block.description,
    "Nodes:",
    ...block.nodes.flatMap((node) => [
      `- ${node.label}${node.notation ? ` (${node.notation})` : ""}`,
      ...(node.parts ?? []).map((part) => `  - ${part.label}${part.description ? `: ${part.description}` : ""}`),
    ]),
    "Relations:",
    ...block.edges.map((edge) => `- ${labels.get(edge.sourceNodeId) ?? edge.sourceNodeId}: ${edge.label} → ${labels.get(edge.targetNodeId) ?? edge.targetNodeId}`),
  ].join("\n");
}

function appendBlock(
  parent: MinimalElement,
  dom: PitchDomPort,
  block: SceneBlock,
  headingId: string,
  compositionDensity?: "comfortable" | "dense" | "compact",
  compositionPlacement?: RevealCompositionPlacement,
  definitionCollection?: MinimalElement,
  entryFormula?: Extract<SceneBlock, { kind: "math" }>,
  entryIndexOffset = 0,
): MinimalElement | void {
  if (block.kind === "math") {
    const node = dom.createElement("div");
    if (block.derivation) {
      node.className = "mathematical-derivation";
      blockPresentationAttributes(node, block, compositionDensity, compositionPlacement);
      node.setAttribute("data-derivation-block-id", block.id);
      node.setAttribute("role", "group");
      node.setAttribute("aria-label", block.derivation.label);
      node.setAttribute("data-derivation-id", block.derivation.derivationId);
      node.setAttribute("data-presentation-step-count", String(block.derivation.steps.length * 2));
      node.setAttribute("data-presentation-step-resource-id", block.derivation.id);
      node.innerHTML = renderMathematicalDerivation(block.derivation, expression => katex.renderToString(expression, {
        displayMode: true, output: "htmlAndMathml", strict: "warn", throwOnError: false, trust: false,
      }));
      node.innerHTML += renderDerivationDetailButtons(block.derivationDetails);
      sourceAttributes(node, block.source);
      parent.appendChild(node);
      return node;
    }
    node.className = "math-display";
    blockPresentationAttributes(node, block, compositionDensity, compositionPlacement);
    node.setAttribute("role", block.derivationDetails?.length ? "group" : "math");
    node.setAttribute("aria-label", block.spokenText);
    node.innerHTML = katex.renderToString(block.expression, {
      displayMode: true,
      output: "htmlAndMathml",
      strict: "warn",
      throwOnError: false,
      trust: false,
    });
    if (block.label) node.innerHTML = `<div class="math-expression-label">${teachingTextMarkup(block.label)}</div>` + node.innerHTML;
    node.innerHTML += renderDerivationDetailButtons(block.derivationDetails);
    sourceAttributes(node, block.source);
    parent.appendChild(node);
    return;
  }
  if (block.kind === "code") {
    const shell = dom.createElement("div");
    shell.className = "code-block";
    blockPresentationAttributes(shell, block, compositionDensity, compositionPlacement);
    shell.setAttribute("data-code-block-id", block.id);
    shell.setAttribute("data-language", block.language);
    shell.setAttribute("data-editable", String(block.editable));
    shell.setAttribute("data-executable", String(block.executable));
    sourceAttributes(shell, block.source);
    const pre = dom.createElement("pre");
    pre.className = "code-static-fallback";
    const code = dom.createElement("code");
    code.textContent = block.fallback;
    pre.appendChild(code);
    shell.appendChild(pre);
    if (block.language.toLowerCase() === "r" && block.executable && block.disclosure?.mode === "optional") {
      shell.setAttribute("data-code-layout", "split");
      pre.setAttribute("tabindex", "0");
      pre.setAttribute("aria-label", "R source code");
      const sourceLabel = dom.createElement("div");
      sourceLabel.className = "code-source-label";
      sourceLabel.textContent = "R code";
      shell.appendChild(sourceLabel);
      const toolbar = dom.createElement("div");
      toolbar.className = "code-runtime-placeholder";
      toolbar.textContent = "Output";
      shell.appendChild(toolbar);
      const results = dom.createElement("div");
      results.className = "code-result-pane";
      results.setAttribute("role", "region");
      results.setAttribute("aria-label", "R results");
      results.setAttribute("tabindex", "0");
      const output = dom.createElement("pre");
      output.className = "code-output";
      output.setAttribute("aria-label", "R output");
      output.setAttribute("aria-live", "polite");
      output.textContent = "Output will appear here. If the local R editor is unavailable, the complete source remains readable on the left.";
      results.appendChild(output);
      shell.appendChild(results);
    }
    parent.appendChild(shell);
    return;
  }
  if (block.kind === "media-reference") {
    if (block.mediaType === "text/html") {
      const link = dom.createElement("a");
      link.className = "reference-link";
      if (!/^https:\/\//u.test(block.uri)) throw new Error("Reference links require HTTPS");
      link.setAttribute("href", block.uri);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
      link.textContent = block.alternativeText;
      const icon = dom.createElement("span");
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = " ↗";
      link.appendChild(icon);
      sourceAttributes(link, block.source);
      parent.appendChild(link);
      return;
    }
    const figure = dom.createElement("figure");
    figure.className = "media-reference";
    blockPresentationAttributes(figure, block, compositionDensity, compositionPlacement);
    figure.setAttribute("data-media-block-id", block.id);
    figure.setAttribute("data-media-uri", block.uri);
    if (block.mediaType) figure.setAttribute("data-media-type", block.mediaType);
    sourceAttributes(figure, block.source);

    if (!block.mediaType || block.mediaType.startsWith("image/")) {
      const image = dom.createElement("img");
      image.setAttribute("src", resolvePublicAssetUrl(block.uri));
      image.setAttribute("alt", block.alternativeText);
      image.setAttribute("decoding", "async");
      image.setAttribute("loading", "eager");
      figure.appendChild(image);
    } else if (block.mediaType.startsWith("video/")) {
      const video = dom.createElement("video");
      video.setAttribute("src", resolvePublicAssetUrl(block.uri));
      video.setAttribute("controls", "");
      video.setAttribute("preload", "metadata");
      video.setAttribute("playsinline", "");
      video.setAttribute("aria-label", block.alternativeText);
      video.setAttribute("data-presentation-video", "true");
      figure.appendChild(video);
    } else {
      const fallback = dom.createElement("span");
      fallback.className = "media-reference-fallback";
      fallback.textContent = block.alternativeText;
      figure.appendChild(fallback);
    }
    if(block.caption){
      const caption=dom.createElement('figcaption');caption.className='media-caption';
      caption.innerHTML=teachingTextMarkup(block.caption);figure.appendChild(caption);
    }
    parent.appendChild(figure);
    return;
  }
  if (block.kind === "definition-list") {
    const list = definitionCollection ?? dom.createElement("dl");
    const isSymbolLegend = block.entries.length > 0 && (block.entries.every(entry => entry.symbol)
      || block.source.some(ref => ref.relationPath === "cd:latex")
        && block.source.some(ref => ref.relationPath === "dct:hasPart"));
    if (isSymbolLegend) list.setAttribute("data-symbol-legend", "true");
    if (!definitionCollection) {
      list.className = "definition-list";
      blockPresentationAttributes(list, block, compositionDensity, compositionPlacement);
      sourceAttributes(list, block.source);
    }
    block.entries.forEach((entry, localIndex) => {
      const index = localIndex + entryIndexOffset;
      const entryShell = dom.createElement("div");
      entryShell.className = "definition-list-entry";
      entryShell.setAttribute("data-definition-entry-id", entry.id);
      entryShell.setAttribute("data-definition-entry-index", String(index));
      entryShell.setAttribute("data-source-block-id", block.id);
      const intrinsicTextWidth = Math.max(
        entry.term.trim().length,
        ...(entry.description ?? "")
          .split(/\r?\n/u)
          .map((line) => line.trim().length),
      );
      const intrinsicCh = Math.max(8, Math.min(34, intrinsicTextWidth));
      entryShell.setAttribute(
        "style",
        `--definition-entry-hue: ${(205 + index * 58) % 360}deg; --pcd-card-content-width: ${intrinsicCh}ch`,
      );
      if (entry.visualMotifRole) entryShell.setAttribute("data-visual-motif-role", entry.visualMotifRole);
      if (entry.visualMotif) entryShell.setAttribute("data-visual-motif", entry.visualMotif);
      sourceAttributes(entryShell, entry.source);

      const term = dom.createElement("dt");
      term.className = "definition-list-term";
      term.setAttribute("data-card-number", String(index + 1).padStart(2, "0"));
      const title = dom.createElement("span");
      title.className = "definition-list-title";
      const symbolDefinitions=renderSymbolDefinitions(entry.explanation??entry.description??"");
      if(symbolDefinitions)title.textContent=entry.term;
      else if (entry.symbol) title.innerHTML = katex.renderToString(entry.expression ?? entry.term, { displayMode: false, output: "htmlAndMathml", throwOnError: false, trust: false }) + ":";
      else if (/^[^\s]+(?:[, ]+(?:and )?[^\s]+)*$/u.test(entry.term)&&/[₀-₉ₐ-ₜᵢ-ᵥⱼΣ√\p{M}]|^[a-zA-Z]$/u.test(entry.term))title.innerHTML=symbolLegendMarkup(entry.term);
      else if (/\$|\\\(/u.test(entry.term)) title.innerHTML = teachingInlineMarkup(entry.term);
      else title.textContent = entry.term;
      // Rich inline mathematics can have several text/span siblings. The header
      // grid needs one title item beside its generated number, not one per token.
      term.appendChild(title);
      term.setAttribute("data-definition-entry-id", entry.id);
      sourceAttributes(term, entry.source);
      entryShell.appendChild(term);
      if (entry.visualMotif) {
        const motif = dom.createElement("span");
        motif.className = "definition-list-visual-motif";
        motif.setAttribute("data-visual-motif", entry.visualMotif);
        motif.setAttribute("data-visual-motif-role", entry.visualMotifRole ?? "supporting");
        motif.setAttribute("aria-hidden", "true");
        entryShell.appendChild(motif);
      }
      if (entry.description) {
        const description = dom.createElement("dd");
        description.className = "definition-list-description";
        description.setAttribute("data-definition-entry-id", entry.id);
        sourceAttributes(description, entry.source);

        const authoredPoints = entry.description
          .split(/\r?\n/u)
          .map((point) => point.trim())
          .filter((point) => point.length > 0);

        if(symbolDefinitions){
          description.innerHTML=symbolDefinitions;
        } else if (/^-\s+/mu.test(entry.description)) {
          // Explicit paragraph/list authoring uses the same safe rich-text
          // subset as prose cards. Legacy line-wise point spacing stays intact.
          description.innerHTML = teachingTextMarkup(entry.description);
        } else if (authoredPoints.length > 1) {
          description.setAttribute("data-adaptive-point-spacing", "true");
          const points = dom.createElement("div");
          points.className = "definition-list-points";
          for (const [pointIndex, pointText] of authoredPoints.entries()) {
            // A leading "|> " marks a subordinate example, not a peer point.
            // Render a decorative Font Awesome arrow in its place while
            // leaving the marker in the semantic source for portability.
            const isIndentedPoint = pointText.startsWith("|> ");
            if (pointIndex > 0) {
              const spacer = dom.createElement("span");
              spacer.className = "definition-list-point-spacer";
              spacer.setAttribute("aria-hidden", "true");
              if (isIndentedPoint) spacer.setAttribute("data-followed-by-indented-point", "true");
              points.appendChild(spacer);
            }
            const point = dom.createElement("span");
            point.className = "definition-list-point";
            point.setAttribute("data-definition-point-index", String(pointIndex));
            if (isIndentedPoint) point.setAttribute("data-definition-point-level", "1");
            point.innerHTML = teachingInlineMarkup(isIndentedPoint ? pointText.slice(3) : pointText);
            points.appendChild(point);
          }
          description.appendChild(points);
        } else {
          description.innerHTML = teachingInlineMarkup(entry.description,true);
        }

        if (entry.explanation&&!symbolDefinitions) {
          const content = dom.createElement("div");
          content.className = "symbol-explanation";
          content.innerHTML = teachingTextMarkup(entry.explanation);
          description.appendChild(content);
        }
        entryShell.appendChild(description);
      }
      if (entryFormula) {
        const definition = dom.createElement("dd");
        appendBlock(definition, dom, entryFormula, headingId, compositionDensity);
        entryShell.appendChild(definition);
      }
      list.appendChild(entryShell);
    });
    if (!definitionCollection) {
      if (isSymbolLegend) {
        const disclosure = dom.createElement("details");
        disclosure.className = "symbol-legend-disclosure";
        disclosure.setAttribute("data-presentation-interactive", "true");
        sourceAttributes(disclosure, block.source);
        const summary = dom.createElement("summary");
        summary.textContent = "Symbols";
        disclosure.appendChild(summary);
        disclosure.appendChild(list);
        parent.appendChild(disclosure);
      } else parent.appendChild(list);
    }
    return list;
  }
  if (block.kind === "table") {
    const table = dom.createElement("table");
    table.className = "data-table";
    blockPresentationAttributes(table, block, compositionDensity, compositionPlacement);
    table.setAttribute("data-table-block-id", block.id);
    if (block.factorialSelection) table.setAttribute("data-factorial-selection", "true");
    if (block.excerpt) table.setAttribute("data-table-excerpt", block.excerpt.tailRows ? "middle" : "end");
    if (block.description) table.setAttribute("aria-description", block.description);
    sourceAttributes(table, block.source);

    const caption = dom.createElement("caption");
    caption.textContent = block.caption;
    table.appendChild(caption);

    const head = dom.createElement("thead");
    if (block.excerpt && block.columns.some(column => column.excerptHeader !== undefined)) {
      const bands: { label?: string; columns: typeof block.columns[number][] }[] = [];
      for (const column of block.columns) {
        const previous = bands.at(-1);
        if (previous && previous.label === column.excerptHeader) previous.columns.push(column);
        else bands.push({ label: column.excerptHeader, columns: [column] });
      }
      const bandRow = dom.createElement("tr");
      bandRow.setAttribute("data-table-excerpt-headers", "");
      for (const band of bands) {
        const span = String(band.columns.length);
        const colGroup = dom.createElement("colgroup");
        colGroup.setAttribute("span", span);
        table.appendChild(colGroup);
        const header = dom.createElement("th");
        header.setAttribute("scope", "colgroup");
        header.setAttribute("colspan", span);
        header.textContent = band.label ?? "";
        sourceAttributes(header, band.columns.flatMap(column => column.source));
        bandRow.appendChild(header);
      }
      head.appendChild(bandRow);
    }
    const headRow = dom.createElement("tr");
    for (const column of block.columns) {
      const cell = dom.createElement("th");
      cell.setAttribute("scope", "col");
      cell.setAttribute("data-table-column-id", column.id);
      if (column.highlightGroup !== undefined) cell.setAttribute("data-table-highlight", String(column.highlightGroup));
      if (column.label.includes("\n")) cell.setAttribute("data-table-multiline-label", "");
      cell.textContent = column.label;
      sourceAttributes(cell, column.source);
      headRow.appendChild(cell);
    }
    head.appendChild(headRow);
    table.appendChild(head);

    const body = dom.createElement("tbody");
    for (const [rowIndex, row] of block.rows.entries()) {
      if (block.excerpt) {
        const tailStart = block.rows.length - (block.excerpt.tailRows ?? 0);
        if (rowIndex === block.excerpt.headRows) {
          const gap = dom.createElement("tr");
          gap.setAttribute("data-table-excerpt-gap", "");
          const cell = dom.createElement("td");
          cell.setAttribute("colspan", String(block.columns.length));
          const omitted = tailStart - block.excerpt.headRows;
          cell.textContent = omitted === 1 ? "1 row omitted" : `${omitted} rows omitted`;
          gap.appendChild(cell);
          body.appendChild(gap);
        }
        if (rowIndex >= block.excerpt.headRows && rowIndex < tailStart) continue;
      }
      const rowElement = dom.createElement("tr");
      rowElement.setAttribute("data-table-row-id", row.id);
      sourceAttributes(rowElement, row.source);
      for (const [index, cellValue] of row.cells.entries()) {
        const cell = dom.createElement("td");
        cell.setAttribute("data-table-cell-id", cellValue.id);
        const group = block.columns[index]?.highlightGroup;
        if (group !== undefined) cell.setAttribute("data-table-highlight", String(group));
        if (cellValue.changed) cell.setAttribute("data-table-cell-changed", "true");
        if (cellValue.text === "+1") cell.setAttribute("data-table-sign", "positive");
        if (cellValue.text === "−1" || cellValue.text === "-1") cell.setAttribute("data-table-sign", "negative");
        cell.textContent = cellValue.text;
        sourceAttributes(cell, cellValue.source);
        rowElement.appendChild(cell);
      }
      body.appendChild(rowElement);
    }
    table.appendChild(body);
    if (block.highlightBrackets) {
      const groups = new Map<number, number[]>();
      for (const [index, column] of block.columns.entries()) {
        if (column.highlightGroup === undefined) continue;
        const members = groups.get(column.highlightGroup) ?? [];
        members.push(index);
        groups.set(column.highlightGroup, members);
      }
      const brackets = [...groups].flatMap(([group, members]) => {
        const first = members[0]!;
        const last = members.at(-1)!;
        return first === last ? [] : [{ group, first, last }];
      }).sort((a, b) => (a.last - a.first) - (b.last - b.first));
      if (brackets.length) {
        const foot = dom.createElement("tfoot");
        foot.className = "pcd-table-brackets";
        foot.setAttribute("aria-hidden", "true");
        const laneByGroup = new Map(brackets.map(({ group }, lane) => [group, lane]));
        for (const [lane, { group, first, last }] of brackets.entries()) {
          const row = dom.createElement("tr");
          row.setAttribute("data-table-bracket-group", String(group));
          for (const [index, column] of block.columns.entries()) {
            const cell = dom.createElement("td");
            if (index >= first && index <= last) {
              const segment = index === first ? "start" : index === last ? "end" : "middle";
              cell.setAttribute("data-table-bracket-segment", segment);
            }
            if (column.highlightGroup !== undefined) {
              const targetLane = laneByGroup.get(column.highlightGroup);
              if (targetLane !== undefined && targetLane >= lane) {
                const stem = dom.createElement("span");
                stem.className = "pcd-table-bracket-stem";
                stem.setAttribute("data-table-bracket-group", String(column.highlightGroup));
                if (targetLane === lane) cell.setAttribute("data-table-bracket-tip", "");
                cell.appendChild(stem);
              }
            }
            row.appendChild(cell);
          }
          foot.appendChild(row);
        }
        table.appendChild(foot);
      }
    }
    parent.appendChild(table);
    return table;
  }
  if (block.kind === "group") {
    const shell = dom.createElement("div");
    shell.className = "scene-group";
    blockPresentationAttributes(shell, block, compositionDensity, compositionPlacement);
    shell.setAttribute("data-group-block-id", block.id);
    sourceAttributes(shell, block.source);
    for (const childId of block.readingOrder) {
      const child = block.children.find((candidate) => candidate.id === childId);
      if (!child) throw new Error(`Group ${block.id} reading order references unknown block ${childId}`);
      appendBlock(shell, dom, child, headingId, compositionDensity, undefined);
    }
    parent.appendChild(shell);
    return;
  }
  if (block.kind === "list") {
    const list = dom.createElement(block.listStyle === "ordered" ? "ol" : "ul");
    list.className = "keypoint-list";
    if (block.listStyle === "unordered") list.setAttribute("data-marker-purpose", "neutral");
    blockPresentationAttributes(list, block, compositionDensity, compositionPlacement);
    sourceAttributes(list, block.source);
    for (const item of block.items) {
      const listItem = dom.createElement("li");
      const itemText = dom.createElement("span");
      itemText.className = "pcd-list-item-text";
      if (/\*\*|==/u.test(item.text)) itemText.innerHTML = teachingInlineMarkup(item.text);
      else itemText.textContent = item.text;
      listItem.appendChild(itemText);
      if (block.listStyle === "unordered") {
        const marker = dom.createElement("span");
        marker.className = "teaching-point-marker";
        marker.setAttribute("aria-hidden", "true");
        listItem.appendChild(marker);
      }
      listItem.setAttribute("data-list-item-id", item.id);
      sourceAttributes(listItem, item.source);
      list.appendChild(listItem);
    }
    parent.appendChild(list);
    return;
  }
  if (block.kind === "prompt") {
    const shell = dom.createElement("div");
    shell.className = "live-poll";
    blockPresentationAttributes(shell, block, compositionDensity, compositionPlacement);
    shell.setAttribute("data-poll-key", block.source[0]?.resourceId ?? block.id);
    const optionIds = block.optionIds ?? [];
    if (optionIds.length) shell.setAttribute("data-poll-option-ids", optionIds.join(" "));
    if (block.correctOptionId) shell.setAttribute("data-correct-option-id", block.correctOptionId);
    sourceAttributes(shell, block.source);

    const prompt = dom.createElement("div");
    prompt.className = "poll-prompt";
    if (/\*\*|\n|^-\s+/u.test(block.prompt)) prompt.innerHTML = teachingTextMarkup(block.prompt);
    else prompt.textContent = block.prompt;
    shell.appendChild(prompt);

    if (block.options?.length) {
      const list = dom.createElement("ul");
      list.className = "poll-options";
      for (const [index, option] of block.options.entries()) {
        const item = dom.createElement("li");
        const optionId = optionIds[index];
        if (optionId) item.setAttribute("data-poll-option-id", optionId);
        if (block.correctOptionId && optionId) {
          const button = dom.createElement("button");
          button.className = "poll-option-button";
          button.setAttribute("type", "button");
          button.setAttribute("data-poll-option-id", optionId);
          button.setAttribute("aria-pressed", "false");
          button.textContent = option;
          item.appendChild(button);
        } else {
          item.textContent = option;
        }
        list.appendChild(item);
      }
      shell.appendChild(list);
    }

    if (block.expectedResult && block.correctOptionId) {
      const feedback = dom.createElement("div");
      feedback.className = "poll-local-feedback";
      feedback.setAttribute("data-poll-local-feedback", "true");
      feedback.setAttribute("aria-live", "polite");
      feedback.setAttribute("hidden", "");
      const status = dom.createElement("strong");
      status.className = "poll-local-feedback-status";
      const explanation = dom.createElement("span");
      explanation.className = "poll-local-feedback-explanation";
      explanation.textContent = block.expectedResult;
      feedback.appendChild(status);
      feedback.appendChild(explanation);
      shell.appendChild(feedback);
    }

    parent.appendChild(shell);
    return;
  }
  if (block.kind === "diagram") {
    const shell = dom.createElement("div");
    shell.className = `d3-diagram-host d3-flow-host${block.diagramType === "sequence" ? " d3-sequence-host" : ""}`;
    blockPresentationAttributes(shell, block, compositionDensity, compositionPlacement);
    shell.setAttribute("data-diagram-block-id", block.id);
    shell.setAttribute("data-flow-block-id", block.id);
    shell.setAttribute("data-diagram-type", block.diagramType);
    if(block.binaryExperiment){shell.setAttribute("data-binary-experiment","true");if(!block.binaryExperiment.stages)shell.setAttribute("data-presentation-interactive","true");shell.setAttribute("data-interactive-surface","true");shell.setAttribute("data-presentation-step-resource-id",block.source.map(s=>s.resourceId).join(" "));}
    shell.setAttribute("role", "group");
    shell.setAttribute("aria-label", block.label);
    sourceAttributes(shell, block.source);
    const fallback = dom.createElement("pre");
    fallback.className = "d3-flow-static-fallback";
    fallback.textContent = diagramStaticFallback(block);
    shell.appendChild(fallback);
    const live = dom.createElement("span");
    live.className = "pcd-diagram-live-region";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");
    live.textContent = block.label;
    shell.appendChild(live);
    parent.appendChild(shell);
    return;
  }
  if (block.kind === "chart") {
    const staticDistribution=block.chartType === "observations" && (block.view === "moments" || block.view === "summary"
      && block.comparison?.stages.length === 1 && block.comparison.stages[0]?.mode === "distribution");
    const shell = dom.createElement("div");
    shell.className = block.chartType === "observations" && !staticDistribution ? "d3-chart-host observation-chart-host" : "d3-chart-host retro-neon-chart-window";
    blockPresentationAttributes(shell, block, compositionDensity, compositionPlacement);
    shell.setAttribute("data-chart-block-id", block.id);
    shell.setAttribute("data-chart-type", block.chartType);
    if (staticDistribution || block.chartType === "experiment" || block.chartType === "box" || block.chartType === "histogram" || block.chartType === "histogram2d") shell.setAttribute("data-chart-renderer", "dot");
    if (block.chartType === "experiment" || block.chartType === "observations" && !staticDistribution && block.interactive!==false) {
      shell.setAttribute("data-interactive-surface","true");
      shell.setAttribute("data-presentation-interactive", "true");
      shell.setAttribute("tabindex", "0");
    }
    if ((block.chartType === "bar" || block.chartType === "line") && block.liveUpdate) shell.setAttribute("data-live-chart", "true");
    const stageResourceIds = [
      ...block.source.map((source) => source.resourceId),
      ...("annotations" in block ? block.annotations ?? [] : []).flatMap((annotation) =>
        annotation.source.map((source) => source.resourceId)
      ),
    ];
    shell.setAttribute(
      "data-presentation-step-resource-id",
      [...new Set(stageResourceIds)].join(" "),
    );
    shell.setAttribute("role", "group");
    shell.setAttribute("aria-label", block.label);
    sourceAttributes(shell, block.source);
    const header = dom.createElement("div"); header.className = "retro-neon-chart-header"; header.textContent = block.label; shell.appendChild(header);
    const subtitle = dom.createElement("p"); subtitle.className = "retro-neon-chart-subtitle"; subtitle.textContent = block.description; shell.appendChild(subtitle);
    const fallback = dom.createElement("pre"); fallback.className = "d3-chart-static-fallback"; fallback.textContent = chartStaticFallback(block); shell.appendChild(fallback);
    parent.appendChild(shell);
    return;
  }
  if (block.kind !== "prose") throw new Error("Unsupported pitch scene block kind");
  const tag = block.intent?.kind === "introduce" ? "h2" : block.intent?.kind === "explain" ? "blockquote" : "cite";
  const node = dom.createElement(tag);
  blockPresentationAttributes(node, block, compositionDensity, compositionPlacement);
  if (tag === "h2") node.setAttribute("id", headingId);
  if (tag === "h2" && /\$|\\\(/u.test(block.text)) node.innerHTML = teachingInlineMarkup(block.text);
  else if (tag !== "h2" && block.format === "markdown") node.innerHTML = teachingTextMarkup(block.text);
  else node.textContent = block.text;
  node.className = tag === "blockquote" ? "lead" : tag === "cite" ? "citation" : "";
  sourceAttributes(node, block.source);
  parent.appendChild(node);
  return node;
}

export function mountSceneDocuments(dom: PitchDomPort, documents: readonly SceneDocument[]): () => void {
  if (!documents.length) throw new Error("Pitch requires at least one compiled SceneDocument");
  for (const document of documents) validateSceneDocument(document);
  dom.root.innerHTML = "";
  for (const document of documents) for (const scene of document.scenes) {
    const heading = scene.blocks.find((block) => block.kind === "prose" && block.intent?.kind === "introduce");
    if (!heading) throw new Error(`Scene ${scene.id} has no graph-backed heading`);
    const composition = inferRevealCompositionPlan(scene);
    const compositionFit = inferRevealCompositionFit(scene, composition);
    const compositionByBlockId = new Map(
      composition.placements.map((placement) => [placement.blockId, placement]),
    );
    const lectureBudget = evaluateLectureContentBudget(scene);
    const semanticGraphCompanion =
      composition.kind === "semantic-stage"
      && composition.profile === "source";
    const section = dom.createElement("section");
    const stagedBlocks = scene.blocks.filter(block => block.disclosure?.exclusive);
    const stageCount = Math.max(0, ...stagedBlocks.map(block => block.disclosure?.step ?? 0));
    if (stagedBlocks.length) section.setAttribute("data-authored-stage-scene", "true");
    const headingId = `${scene.id}-title`;
    section.setAttribute("id", scene.id);
    section.setAttribute("data-scene-document-id", document.id);
    section.setAttribute("data-source-path-id", document.sourcePathId);
    section.setAttribute("data-composition", composition.kind);
    section.setAttribute("data-composition-main-count", String(composition.mainCount));
    if (composition.profile) section.setAttribute("data-composition-profile", composition.profile);
    section.setAttribute("style", `--pcd-composition-main-count: ${composition.mainCount}`);
    section.setAttribute("data-lecture-budget", lectureBudget.status);
    section.setAttribute("data-lecture-budget-score", lectureBudget.score.toFixed(1));
    section.setAttribute("data-lecture-primary-regions", String(lectureBudget.primaryRegions));
    section.setAttribute("data-composition-variant", compositionFit.variant);
    section.setAttribute("data-composition-density", compositionFit.density);
    section.setAttribute("aria-labelledby", headingId);
    sourceAttributes(section, scene.source);

    const isUseCase = scene.topic?.source.some(source => source.resourceId === "ex:slide-topic-use-case");
    if (scene.topic && !isUseCase) {
      const topic = dom.createElement("p");
      topic.className = "scene-topic";
      topic.setAttribute("id", `${scene.id}-topic`);
      topic.setAttribute("data-topic-context", "true");
      topic.textContent = scene.topic.label;
      sourceAttributes(topic, scene.topic.source);
      section.setAttribute("aria-describedby", `${scene.id}-topic`);
      section.appendChild(topic);
    }

    const compositionRegions = new Map<string, MinimalElement>();
    const authoredFooterPlacement = scene.layout
      ? composition.placements.find(placement => placement.region === "footer")
      : undefined;
    const hasReferences = scene.blocks.some(block => block.kind === "media-reference" && block.mediaType === "text/html");
    let referenceRail: MinimalElement | undefined;
    const createReferenceRail = (parent: MinimalElement): MinimalElement => {
      const rail = dom.createElement("footer");
      rail.className = "scene-references";
      parent.appendChild(rail);
      return rail;
    };
    const definitionPairs = resolveDefinitionFormulaPairs(scene);
    const formulaUnits = resolveFormulaLegendUnits(scene);
    const formulaUnitByStart = new Map(formulaUnits.map(unit => [unit[0]!.id, unit]));
    const formulaUnitChildren = new Set(formulaUnits.flatMap(unit => unit.slice(1).map(block => block.id)));
    const codeFunctionUnits = resolveCodeFunctionLegendUnits(scene);
    const codeFunctionByStart = new Map(codeFunctionUnits.map(unit => [unit.code.id, unit]));
    const codeFunctionLegendIds = new Set(codeFunctionUnits.map(unit => unit.legend.id));
    const formulaByCard = new Map(definitionPairs?.map(pair => [pair.card.id, pair.formula]));
    const embeddedFormulaIds = new Set(definitionPairs?.map(pair => pair.formula.id));
    let definitionCollection: MinimalElement | undefined;
    const compositionParent = (placement: RevealCompositionPlacement | undefined): MinimalElement => {
      if (!placement) return section;
      const isAuthoredFooter = Boolean(scene.layout && placement.region === "footer");
      if (!isAuthoredFooter && !shouldWrapRevealCompositionPlacement(composition, placement)) return section;
      let region = compositionRegions.get(placement.region);
      if (!region) {
        region = dom.createElement("div");
        region.className = "pcd-composition-region";
        region.setAttribute("data-composition-region-container", placement.region);
        compositionRegions.set(placement.region, region);
        if (isAuthoredFooter && scene.layout) {
          region.setAttribute("data-authored-footer", "");
          sourceAttributes(region, scene.layout.source);
          if (hasReferences) referenceRail = createReferenceRail(region);
        } else {
          section.appendChild(region);
        }
      }
      return region;
    };
    let optionalContent: MinimalElement | undefined;
    let formulaSupportParent: MinimalElement | undefined;
    const optionalParent = (block:SceneBlock): MinimalElement => {
      if (optionalContent) return optionalContent;
      const details = dom.createElement("details");
      details.className = "pcd-optional-material";
      details.setAttribute("data-presentation-interactive", "true");
      const summary = dom.createElement("summary");
      summary.textContent = block.accessibility?.label??"Experiment details / R";
      details.appendChild(summary);
      optionalContent = dom.createElement("div");
      optionalContent.className = "pcd-optional-material-content";
      details.appendChild(optionalContent);
      if(block.kind==='media-reference'&&formulaSupportParent){
        details.className+=' pcd-optional-material-inline';formulaSupportParent.appendChild(details);
      }else section.appendChild(details);
      return optionalContent;
    };
    const stageParents = new Map<number, MinimalElement>();
    const checklistCards = new Map<number, MinimalElement>();
    const visualStageColumns = new Map<number, { notes: MinimalElement; material: MinimalElement }>();
    const placementParent = (placement: RevealCompositionPlacement | undefined, block: SceneBlock): MinimalElement => {
      if (stagedBlocks.length && block === heading) return section;
      if (block.disclosure?.exclusive) {
        const step = block.disclosure.step!;
        let panel = stageParents.get(step);
        if (!panel) {
          panel = dom.createElement("div");
          panel.className = "pcd-authored-stage";
          if (scene.layout?.stageChecklist) {
            panel.setAttribute("data-stage-checklist", "");
            sourceAttributes(panel, scene.layout.source);
          }
          if (scene.layout?.stageVisual) {
            panel.setAttribute("data-stage-visual", "");
            sourceAttributes(panel, scene.layout.source);
            const notes = dom.createElement("div");
            notes.className = "pcd-stage-visual-notes";
            const material = dom.createElement("div");
            material.className = "pcd-stage-visual-material";
            panel.appendChild(notes);
            panel.appendChild(material);
            visualStageColumns.set(step, { notes, material });
          }
          panel.setAttribute("data-authored-stage", String(step));
          panel.setAttribute("data-presentation-disclosure-mode", "progressive");
          panel.setAttribute("data-presentation-disclosure-trigger-resource-id", block.disclosure.triggerResourceId!);
          panel.setAttribute("data-presentation-disclosure-step", String(step));
          panel.setAttribute("data-presentation-disclosure-visible", String(step === 0));
          if (step === stageCount) panel.setAttribute("data-authored-final-stage", "");
          if (step !== 0) panel.setAttribute("aria-hidden", "true");
          stageParents.set(step, panel);
          section.appendChild(panel);
        }
        const visualColumns = visualStageColumns.get(step);
        if (visualColumns) return block.kind === "prose" ? visualColumns.notes : visualColumns.material;
        if (scene.layout?.stageChecklist) {
          // Each authored rule starts a card. Its examples follow it in reading order.
          let card = checklistCards.get(step);
          if (!card || block.kind === "prose") {
            card = dom.createElement("div");
            card.className = "pcd-stage-checklist-card";
            panel.appendChild(card);
            checklistCards.set(step, card);
          }
          return card;
        }
        return panel;
      }
      const region = compositionParent(placement);
      if (composition.profile !== "evidence-practice-grid" || placement?.region !== "main") return region;
      const cell = dom.createElement("div");
      cell.className = "evidence-practice-grid-cell";
      cell.setAttribute("data-grid-cell-index", String(placement.index));
      sourceAttributes(cell, block.source);
      region.appendChild(cell);
      return cell;
    };

    // Match DOM/keyboard reading order to the visual-first composition. The
    // canonical scene and its independent script reading order stay untouched.
    const displayOrder = composition.profile === "visual-cards"
      ? [...composition.placements.map(placement => placement.blockId),
        ...scene.readingOrder.filter(id => !compositionByBlockId.has(id))]
      : scene.readingOrder;
    // The lecture can present an authored closing explanation as a takeaway.
    const lectureContent = scene.readingOrder
      .map(id => scene.blocks.find(block => block.id === id))
      .filter(block => block && block.disclosure?.mode !== "optional"
        && !(block.kind === "media-reference" && block.mediaType === "text/html"));
    const lastContent = lectureContent.length > 2 ? lectureContent.at(-1) : undefined;
    const lectureTakeawayId = lastContent?.kind === "prose" && lastContent.intent?.kind === "explain"
      ? lastContent.id : undefined;
    for (const blockId of displayOrder) {
      const block = scene.blocks.find((candidate) => candidate.id === blockId);
      if (!block) throw new Error(`Scene ${scene.id} reading order references unknown block ${blockId}`);
      if (block.disclosure?.mode === "optional") {
        appendBlock(optionalParent(block), dom, block, headingId);
        continue;
      }
      if (block.kind === "media-reference" && block.mediaType === "text/html") {
        if (!referenceRail && authoredFooterPlacement) compositionParent(authoredFooterPlacement);
        referenceRail ??= createReferenceRail(section);
        appendBlock(referenceRail, dom, block, headingId);
        continue;
      }
      if (embeddedFormulaIds.has(blockId)) continue;
      if (formulaUnitChildren.has(blockId)) continue;
      if (codeFunctionLegendIds.has(blockId)) continue;
      const compositionPlacement = block.disclosure?.exclusive ? undefined : compositionByBlockId.get(block.id);
      const formulaUnit = formulaUnitByStart.get(blockId);
      if (formulaUnit) {
        const unit = dom.createElement("div");
        unit.className = "formula-with-legend";
        placementParent(compositionPlacement, block).appendChild(unit);
        formulaSupportParent??=placementParent(compositionPlacement,block);
        for (const child of formulaUnit) appendBlock(unit, dom, child, headingId, compositionFit.density,
          child.disclosure?.exclusive ? undefined : compositionByBlockId.get(child.id));
        continue;
      }
      const codeFunctionUnit = codeFunctionByStart.get(blockId);
      if (codeFunctionUnit) {
        const workbench = dom.createElement("div");
        workbench.className = "code-function-workbench";
        workbench.setAttribute("data-code-workbench", "true");
        workbench.setAttribute("role", "group");
        workbench.setAttribute("aria-label", "R editor, output and function glossary");
        if (compositionPlacement) {
          workbench.setAttribute("data-composition-region", compositionPlacement.region);
          workbench.setAttribute("data-composition-index", String(compositionPlacement.index));
        }
        sourceAttributes(workbench, [...codeFunctionUnit.code.source, ...codeFunctionUnit.legend.source]);
        placementParent(compositionPlacement, codeFunctionUnit.code).appendChild(workbench);
        appendBlock(workbench, dom, codeFunctionUnit.code, headingId, compositionFit.density);
        const functionGlossary = appendBlock(workbench, dom, codeFunctionUnit.legend, headingId, compositionFit.density);
        functionGlossary?.setAttribute("tabindex", "0");
        functionGlossary?.setAttribute("data-presentation-interactive", "true");
        functionGlossary?.setAttribute("aria-label", "Scrollable R function glossary");
        continue;
      }
      const formula = formulaByCard.get(blockId);
      const rendered = appendBlock(
        placementParent(compositionPlacement, block),
        dom,
        block,
        headingId,
        compositionFit.density,
        compositionPlacement,
        formula ? definitionCollection : undefined,
        formula,
        formula ? definitionPairs!.findIndex(pair => pair.card.id === blockId) : 0,
      );
      if (isUseCase && rendered && block.kind === "prose" && block.intent?.kind === "introduce") {
        const badge = dom.createElement("span");
        badge.className = "pcd-use-case-badge";
        badge.setAttribute("role", "img");
        badge.setAttribute("aria-label", "Use case");
        badge.innerHTML = '<svg viewBox="0 0 120 34" aria-hidden="true"><path d="M14 10h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2Zm2 0V8h7v2m-6 8 2 2 4-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><text x="34" y="23" fill="currentColor" font-size="19" font-weight="700">Use case</text></svg>';
        rendered.appendChild(badge);
      }
      if (scene.layout ? scene.layout.footerBlockIds.includes(blockId) : !stagedBlocks.length && blockId === lectureTakeawayId) {
        rendered?.setAttribute("data-lecture-takeaway", "");
      }
      if (formula && rendered) {
        definitionCollection = rendered;
        sourceAttributes(rendered, definitionPairs!.flatMap(pair => pair.card.source));
        rendered.setAttribute("data-component-item-count", String(definitionPairs!.length));
        rendered.setAttribute("data-source-block-ids", definitionPairs!.map(pair => pair.card.id).join(" "));
      }
    }
    const authoredFooter = scene.layout ? compositionRegions.get("footer") : undefined;
    if (authoredFooter) section.appendChild(authoredFooter);
    if (semanticGraphCompanion) {
      const graphHost = dom.createElement("div");
      graphHost.className = "d3-scene-knowledge-host";
      graphHost.setAttribute("data-knowledge-scene-id", scene.id);
      graphHost.setAttribute("role", "group");
      graphHost.setAttribute("aria-label", "Semantic knowledge graph for this scene");
      sourceAttributes(graphHost, scene.source);
      section.appendChild(graphHost);
    }
    dom.root.appendChild(section);
  }
  let destroyed = false;
  return () => { if (!destroyed) { destroyed = true; dom.root.innerHTML = ""; } };
}

export function isAllowedLocalRuntimeRequest(input: unknown, baseHref: string): boolean {
  try {
    const raw = typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : typeof Request !== "undefined" && input instanceof Request
          ? input.url
          : "";
    if (!raw) return false;
    const base = new URL(baseHref);
    const resolved = new URL(raw, base);
    const vendorPrefix = new URL("vendor/", base).pathname;
    return resolved.origin === base.origin && resolved.pathname.startsWith(vendorPrefix);
  } catch {
    return false;
  }
}

export function installNoNetworkGuard(
  target: { fetch?: typeof fetch; XMLHttpRequest?: unknown; WebSocket?: unknown },
  baseHref = typeof window !== "undefined" ? window.location.href : "",
  localSvgUris: readonly string[] = [],
): () => void {
  const originalFetch = target.fetch;
  const originalXhr = target.XMLHttpRequest;
  const originalSocket = target.WebSocket;
  const deny = () => { throw new Error("External runtime network requests are prohibited in the pitch preview"); };
  const svgUrls = new Set(localSvgUris.flatMap(uri => {
    try {
      const url = new URL(resolvePublicAssetUrl(uri), baseHref);
      return url.origin === new URL(baseHref).origin && url.pathname.endsWith(".svg") ? [url.href] : [];
    } catch { return []; }
  }));

  target.fetch = ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    let rawUrl = "";
    try { rawUrl = typeof input === "string" ? new URL(input, baseHref).href : input instanceof URL ? input.href : ""; } catch { /* Denied below. */ }
    const isAuthoredSvgRead = svgUrls.has(rawUrl) && (!init?.method || init.method === "GET");
    let isScriptPdfRead=false;
    try{
      const url=new URL(rawUrl),base=new URL(baseHref),prefix=new URL('script-pdf/',base).pathname;
      isScriptPdfRead=url.origin===base.origin&&!url.search&&!url.hash&&url.pathname.startsWith(prefix)
        &&/^(?:manifest\.json|[a-f0-9]{64}\.pdf)$/u.test(url.pathname.slice(prefix.length))&&(!init?.method||init.method==='GET');
    }catch{/* Not a generated local PDF read. */}
    if (originalFetch && baseHref && (isAllowedLocalRuntimeRequest(input, baseHref) || isAuthoredSvgRead || isScriptPdfRead)) {
      return originalFetch(input, init);
    }
    return deny();
  }) as typeof fetch;
  // XMLHttpRequest and WebSocket remain fully blocked. The pinned CodeMirror/webR
  // runtime uses same-origin module/worker/fetch assets under /vendor/.
  target.XMLHttpRequest = deny;
  target.WebSocket = deny;
  return () => {
    target.fetch = originalFetch;
    target.XMLHttpRequest = originalXhr;
    target.WebSocket = originalSocket;
  };
}
