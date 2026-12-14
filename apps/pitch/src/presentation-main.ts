import { mountAuthoredSvgStages } from "./authored-svg-stages.ts";
import "./anova-spread.css";
import "./staged-diagram-motion.css";
import { mountAnovaTableBuild, mountAnovaSpreadPanelTabs, mountAnovaPairReveal, mountAnovaSpreadLab, mountStagedTeachingSvg } from "./anova-spread.ts";
import { mountTeachingMarkers } from "./teaching-markers.ts";
import "./process-columns.css";
import { anovaProcessColumns, mountProcessColumns } from "./process-columns.ts";
import Reveal from "reveal.js";
import "reveal.js/dist/reveal.css";
import "katex/dist/katex.min.css";
import "./styles.css";
import "./code-runtime.css";
import "./poll-runtime.css";
import "./presentation-background.css";
import "./chart-theme.css";
import "./diagram-tokens.css";
import "./flow-theme.css";
import "./learning-stage-primitives.css";
import "./statistical-surfaces.css";
import "./authoring-lecture.css";
import "./visual-stage-primitives.css";
import "./component-composition.css";
import "./card-primitives.css";
import "./evidence-primitives.css";
import "./progression-primitives.css";
import "./course-world.css";
import "./presentation-projection.css";
import "./knowledge-network-runtime.css";
import "./semantic-source-runtime.css";
import "./semantic-multi-view-runtime.css";
import "./analytical-proof-runtime.css";
import "./media-stage-primitives.css";
import "./lecture-readability.css";
import "./presentation-mobile.css";
import { mountPresentationSymbols } from "./presentation-symbols.ts";
import "./presentation-clock.css";
import "./presentation-laser-pointer.css";
import "./presentation-step-runtime.css";
import "./teaching-factorial-selection.css";
import "./quartet-selection.css";
import "./screening-pair-stages.css";
import { mountTeachingFactorialSelection } from "./teaching-factorial-selection.ts";
import { mountQuartetSelection } from "./quartet-selection.ts";
import { mountScreeningPairStages } from "./screening-pair-stages.ts";
import "./teaching-primitives.css";
import "./teaching-surfaces.css";
import "./teaching-layouts.css";
import "./scene-view-tabs.css";
import "../../../packages/renderer-reveal/src/symbol-definitions.css";
import {mountSceneViewTabs} from "./scene-view-tabs.ts";
import "./mathematical-derivation.css";
import "./presenter-tools.css";
import "./presentation-page-motion.css";
import "./script-view.css";
import "./slides-pdf.css";
import "./optional-material.css";
import "./distribution-experiment.css";
import { mountOptionalMaterial } from "./optional-material.ts";
import { installMediaGeometryHints } from "./media-geometry.ts";
import { isSlidesPdf, prepareSlidesPdf, mountSlidesPdfLink, mountSlidesPdfToolbar } from "./slides-pdf.ts";
import "./observation-explorer.css";
import "./interactive-primitives.css";
import "./summary-comparison.css";
import { mountCodeOutputZoom } from "./code-output-zoom.ts";
import { mountPresentationPageMotion, presentationBackgroundProgress } from "./presentation-page-motion.ts";
import { mountScriptView } from "./script-view.ts";
import { prependLectureTitle, resolveLectureTitle } from "./lecture-title.ts";
import { mountMathematicalDerivations } from "./mathematical-derivation-runtime.ts";
import { authoredSvgUris, mountTeachingSvgMedia } from "./teaching-svg-runtime.ts";
import type { CanonicalRuntimeArtifact } from "./graph-scene-data.ts";
import { validateCanonicalRuntimeArtifact } from "../../../packages/core/src/canonical-runtime.ts";
import type { PitchCourseWorldModel } from "./course-world.ts";
import {
  appendPitchCourseLevelBoundarySlides,
} from "./course-world-navigation.ts";
import { isConnectedInteractiveMode, mountExecutableCodeBlocks, type CodeRuntimeController } from "./code-runtime.ts";
import { mountLivePolls, type PollRuntimeController } from "./poll-runtime.ts";
import { mountLocalChoicePolls, type LocalPollRuntimeController } from "./local-poll-runtime.ts";
import { mountPitchDiagrams } from "./flow-runtime.ts";
import "./binary-experiment.css";
import { mountPitchCharts } from "./chart-runtime.ts";
import { mountPageLifecycle } from "./page-lifecycle.ts";
import { walkSceneBlocks } from "../../../packages/core/src/scene-blocks.ts";
import { mountLiveChartUpdates } from "./live-chart-runtime.ts";
import { mountPitchKnowledgeNetworks } from "./knowledge-network-runtime.ts";
import { mountSemanticSourceSteps } from "./semantic-source-runtime.ts";
import { mountSemanticMultiViews } from "./semantic-multi-view-runtime.ts";
import { mountAnalyticalProofSteps } from "./analytical-proof-runtime.ts";
import { mountPresentationProjections } from "./presentation-projection.ts";
import { mountPresentationClock } from "./presentation-clock.ts";
import { mountPresentationLaserPointer } from "./presentation-laser-pointer.ts";
import {
  mountPresentationStageLock,
  mountPresentationStageNavigation,
  mountPresentationNavigationControls,
  mountPresentationSwipeNavigation,
  mountPresentationWheelNavigation,
  mountPresentationStepRuntime,
  mountAuthoredRevealTriggers,
  preparePresentationStepFragments,
} from "./presentation-step-runtime.ts";
import { createBrowserPitchDomPort, installNoNetworkGuard, mountSceneDocuments } from "./preview.ts";
import { resolvePublicAssetPath, resolvePublicAssetUrl } from "./public-asset-url.ts";
import { mountBackgroundRuntime } from "../../../packages/renderer-reveal/src/background/background-runtime.ts";
import {
  createDeckProgressSource,
  createScrollProgressSource,
  type BackgroundProgressSource,
} from "../../../packages/renderer-reveal/src/background/background-progress.ts";
import type { PresentationThemeMode } from "../../../packages/renderer-reveal/src/background/themed-background.ts";
import {
  backgroundPackRegistry,
  mountAppearanceControls,
  resolveBackgroundPackId,
  resolveDiagramThemeId,
  resolvePresentationAppearance,
} from "./presentation-profile.ts";

export async function startPresentation(artifact: CanonicalRuntimeArtifact, courseWorldModel?: PitchCourseWorldModel): Promise<void> {
validateCanonicalRuntimeArtifact(artifact);
const canonicalDatasetSnapshot = artifact.datasetSnapshot;
const root = document.querySelector<HTMLElement>("#pitch-slides");
const presentation = document.querySelector<HTMLElement>(".reveal");
if (!root || !presentation) throw new Error("Missing pitch application root");


const connectedInteractive = isConnectedInteractiveMode(window.location.search);
const slidesPdf = isSlidesPdf(window.location.search);
const documents = artifact.sceneDocuments;
const localSvgUris = documents.flatMap(document => document.scenes.flatMap(scene => authoredSvgUris(scene.blocks)));
const removeNetworkGuard = connectedInteractive ? () => undefined : installNoNetworkGuard(window, window.location.href, localSvgUris);
let unmountScenes: () => void;
try {
  unmountScenes = mountSceneDocuments(createBrowserPitchDomPort(root), documents);
  for (const chapter of root.querySelectorAll<HTMLElement>('section[id^="ex:l7-scene-chapter-"]')) {
    chapter.dataset.chapterDivider = "true";
  }
  mountTeachingMarkers(root, artifact);
} catch (error) {
  root.textContent = "Szeneninhalte konnten nicht geladen werden.";
  root.setAttribute("role", "alert");
  removeNetworkGuard();
  throw error;
}

const removeMediaGeometryHints = installMediaGeometryHints(root);

if (courseWorldModel) {
  const selected = new Set(documents.map(d => d.id));
  appendPitchCourseLevelBoundarySlides(root, { ...courseWorldModel, units: courseWorldModel.units.filter(u => u.paths.some(p => selected.has(p.sceneDocumentId ?? ""))) });
}

const lectureTitles = documents.map(document => resolveLectureTitle(document,
  artifact.sceneDocumentBindings ?? [], artifact.teachingOfferingDocuments ?? []));
const unmountLectureTitles = documents.map((document, index) => lectureTitles[index]
  ? prependLectureTitle(root, document, lectureTitles[index]!) : () => undefined);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const unmountMathematicalDerivations = mountMathematicalDerivations(root, documents);
mountProcessColumns(root, documents, anovaProcessColumns);
const unmountDiagrams = mountPitchDiagrams(
  Array.from(root.querySelectorAll<HTMLElement>("[data-diagram-block-id]")),
  documents,
  { reducedMotion, interactionPolicy: "keyboard" },
);
const unmountCharts = mountPitchCharts(
  Array.from(root.querySelectorAll<HTMLElement>("[data-chart-block-id]")),
  documents,
  { reducedMotion },
);
const liveCharts = mountLiveChartUpdates(root, documents, { reducedMotion });
const unmountSemanticMultiViews = mountSemanticMultiViews(
  root,
  documents,
  canonicalDatasetSnapshot,
);
const unmountAnalyticalProofSteps = mountAnalyticalProofSteps(
  root,
  documents,
);
const unmountKnowledgeNetworks = mountPitchKnowledgeNetworks(
  Array.from(root.querySelectorAll<HTMLElement>("[data-knowledge-scene-id]")),
  documents,
  canonicalDatasetSnapshot,
  { reducedMotion, interactionPolicy: "keyboard" },
);
const unmountSemanticSourceSteps = mountSemanticSourceSteps(
  root,
  documents,
  canonicalDatasetSnapshot,
);
const appearance = resolvePresentationAppearance(window.location.search, documents[0]?.sourcePathId);
for (const message of appearance.diagnostics) console.warn(message);
mountAnovaSpreadLab(root);
mountAnovaPairReveal(root);
const unmountSpreadPanelTabs = slidesPdf ? () => {} : mountAnovaSpreadPanelTabs(root, delta => {
  for (let i = 0; i < Math.abs(delta); i++) {
    if (delta > 0) deck.nextFragment();
    else deck.prevFragment();
  }
});

const destroyTeachingMedia = await mountTeachingSvgMedia(root);
const unmountFactorialTables = slidesPdf ? [] : Array.from(
  root.querySelectorAll<HTMLTableElement>('table[data-factorial-selection="true"]'), mountTeachingFactorialSelection,
);
const unmountQuartetSelection = slidesPdf ? () => {} : mountQuartetSelection(root);
const unmountScreeningPairStages = mountScreeningPairStages(root, !slidesPdf);
mountAuthoredSvgStages(root, slidesPdf);
mountStagedTeachingSvg(root, documents, slidesPdf);
if (!slidesPdf) mountAnovaTableBuild(root, documents);
if (!slidesPdf) mountAuthoredRevealTriggers(root);
preparePresentationStepFragments(root);
const unmountPresentationProjection = appearance.profile.projectionCapabilities?.publication
  ? mountPresentationProjections(root)
  : () => undefined;
const unmountPresentationClock = mountPresentationClock(document.body);
const unmountPresentationLaserPointer = appearance.profile.presenterCapabilities?.laserPointer
  ? mountPresentationLaserPointer(presentation)
  : () => undefined;

// Interactive observation decks require real-sized form controls on portrait
// screens rather than a scaled-down desktop canvas. Capability, not scene ID.
const hasObservationExplorer = documents.some(document => document.scenes.some(scene => [...walkSceneBlocks(scene.blocks)].some(block => block.kind === "chart" && block.chartType === "observations" || block.kind === "diagram" && !!block.binaryExperiment)));
const hasTeachingParameter = !!root.querySelector(".pcd-svg-parameter");
const isRegressionUncertainty = documents.some(document => document.sourcePathId === "ex:l9-path");
const isRegressionLecture = isRegressionUncertainty
  || documents.some(document => document.sourcePathId === "ex:path-level8-linear-regression");
const hasOptInWideFigures = new URLSearchParams(window.location.search).get("viewport") === "native-portrait"
  && !!root.querySelector("figure[data-dense-svg]");
const hasWideFigureAndFooter = !!root.querySelector(
  'section[data-composition="visual-stage"]:has(> [data-authored-footer]) figure[data-dense-svg]',
);
const usesWideTeachingFigures = isRegressionLecture || hasWideFigureAndFooter || hasTeachingParameter || hasOptInWideFigures;
const usesScrollablePortrait = isRegressionUncertainty || hasWideFigureAndFooter || hasTeachingParameter || hasOptInWideFigures;
const nativePortraitEnabled = appearance.profile.viewportPolicy === "native-portrait" || hasObservationExplorer
  || usesWideTeachingFigures || !!root.querySelector("[data-authored-stage-scene]");
const nativePortraitQuery = `(max-width: ${usesWideTeachingFigures ? 900 : 700}px) and (orientation: portrait)`;
const nativePortraitViewport = !slidesPdf && nativePortraitEnabled && window.matchMedia(nativePortraitQuery).matches;
document.body.classList.toggle("pcd-native-mobile", nativePortraitViewport);
document.body.classList.toggle("pcd-regression-lecture", usesWideTeachingFigures);
document.body.classList.toggle("pcd-regression-uncertainty", usesScrollablePortrait);
const unmountPresentationSymbols = !slidesPdf && usesWideTeachingFigures
  ? mountPresentationSymbols(root, { stagedFigures: usesScrollablePortrait }) : () => {};
const portraitPanFigures = usesWideTeachingFigures
  ? root.querySelectorAll<HTMLElement>('figure[data-dense-svg]:not(:has([data-teaching-orbit]))') : [];
if (usesScrollablePortrait) {
  for (const figure of portraitPanFigures) {
    const svg = figure.querySelector("svg");
    const fontSizes = [...svg?.querySelectorAll("text[font-size]") ?? []]
      .map(text => Number.parseFloat(text.getAttribute("font-size")!))
      .filter(size => Number.isFinite(size) && size > 0);
    if (svg && fontSizes.length) {
      // Preserve readable labels even in the smallest cells of a dense SVG table.
      const width = Math.ceil(svg.viewBox.baseVal.width * 14 / Math.min(...fontSizes));
      figure.style.setProperty("--pcd-portrait-svg-width", `${width}px`);
    }
  }
}
function syncPortraitPan(enabled: boolean) {
  for (const figure of portraitPanFigures) {
    if (enabled) {
      figure.dataset.presentationInteractive = "true";
      figure.setAttribute("tabindex", "0");
      figure.setAttribute("aria-description", "Scroll horizontally to read the full diagram.");
    } else {
      delete figure.dataset.presentationInteractive;
      figure.removeAttribute("tabindex");
      figure.removeAttribute("aria-description");
    }
  }
}
syncPortraitPan(nativePortraitViewport);
const nativeViewportWidth = Math.max(320, Math.round(window.visualViewport?.width ?? window.innerWidth));
const nativeViewportHeight = Math.max(560, Math.round(window.visualViewport?.height ?? window.innerHeight));

let currentTheme: PresentationThemeMode = appearance.theme;
let selectedBackgroundFamilyId = appearance.backgroundFamilyId;
let backgroundEnabled = appearance.backgroundEnabled;

function applyThemeMarker(theme: PresentationThemeMode): void {
  document.body.dataset.presentationTheme = theme;
  document.body.style.colorScheme = theme;
}

function applyDiagramThemeMarker(): void {
  document.body.dataset.diagramTheme = resolveDiagramThemeId(selectedBackgroundFamilyId, backgroundEnabled);
}

applyThemeMarker(currentTheme);
applyDiagramThemeMarker();
document.body.dataset.presentationReadability = appearance.readability;
document.body.dataset.presentationView = appearance.view;

if (appearance.readability === "lecture") {
  for (const section of Array.from(root.querySelectorAll<HTMLElement>('section[data-lecture-budget="over-budget"]'))) {
    const score = section.dataset.lectureBudgetScore ?? "unknown";
    const regions = section.dataset.lecturePrimaryRegions ?? "unknown";
    console.warn(
      `[lecture-budget] Slide '${section.id || "unknown"}' exceeds the lecture content budget `
      + `(score=${score}, primaryRegions=${regions}). Split or simplify the slide instead of shrinking typography.`,
    );
  }
}

const runtimeBackgroundPacks = backgroundPackRegistry.map((pack) => ({
  ...pack,
  layers: pack.layers.map((layer) => ({
    ...layer,
    asset: resolvePublicAssetPath(layer.asset),
  })),
}));

const backgroundRuntime = mountBackgroundRuntime({
  host: document.body,
  packs: runtimeBackgroundPacks,
  initialPackId: appearance.backgroundPackId,
  reducedMotion,
});
for (const diagnostic of backgroundRuntime.getDiagnostics()) console.warn(`[${diagnostic.code}] ${diagnostic.message}`);

function applyBackgroundSelection(): void {
  const concretePackId = backgroundEnabled
    ? resolveBackgroundPackId(selectedBackgroundFamilyId, currentTheme)
    : undefined;
  backgroundRuntime.setPack(concretePackId);
  applyDiagramThemeMarker();
}

const appearanceControls = mountAppearanceControls({
  currentFamilyId: selectedBackgroundFamilyId,
  backgroundEnabled,
  theme: currentTheme,
  onBackgroundChange: (familyId) => {
    if (familyId) {
      selectedBackgroundFamilyId = familyId;
      backgroundEnabled = true;
    } else {
      backgroundEnabled = false;
    }
    applyBackgroundSelection();
    const url = new URL(window.location.href);
    url.searchParams.set("background", backgroundEnabled && selectedBackgroundFamilyId ? selectedBackgroundFamilyId : "none");
    window.history.replaceState({}, "", url);
  },
  onThemeChange: (theme) => {
    currentTheme = theme;
    applyThemeMarker(theme);
    applyBackgroundSelection();
    const url = new URL(window.location.href);
    url.searchParams.set("theme", theme);
    window.history.replaceState({}, "", url);
  },
});

// Closing content and references share one measured footer where the template
// gives the takeaway its own region. Their ordering is ordinary document flow.
const referenceRails = Array.from(root.querySelectorAll<HTMLElement>("section > .scene-references"));
const footerLayouts = new Map<HTMLElement, { section: HTMLElement; combined: boolean }>();
for (const rail of referenceRails) {
  const section = rail.parentElement!;
  const observation = section.querySelector<HTMLElement>('[data-resource-id~="ex:l7-spread-observation"]');
  const stagedFooter = section.querySelector<HTMLElement>(
    '[data-lecture-takeaway][data-relation-path~="cd:revealAtStage"]',
  );
  const takeaway = section.querySelector<HTMLElement>(
    ':scope > [data-composition-region-container="footer"] > .lead[data-lecture-takeaway]:only-child',
  ) ?? stagedFooter ?? (observation ? section.querySelector<HTMLElement>("[data-lecture-takeaway]") : null);
  if (!slidesPdf && takeaway) {
    const footer = document.createElement("div");
    footer.className = "pcd-slide-footer";
    if (takeaway.parentElement === section) takeaway.before(footer);
    else if (takeaway.parentElement!.matches('[data-composition-region-container="footer"]') && takeaway.parentElement!.childElementCount === 1) {
      takeaway.parentElement!.replaceWith(footer);
    } else section.append(footer);
    if (observation) {
      const region = observation.parentElement;
      observation.classList.add("pcd-footer-observation");
      footer.append(observation);
      if (region?.matches("[data-composition-region-container]") && !region.childElementCount) region.remove();
    }
    footer.append(takeaway, rail);
    if (!observation) footerLayouts.set(footer, { section, combined: true });
  } else {
    footerLayouts.set(rail, { section, combined: false });
  }
}
function reserveFooter(footer: HTMLElement): void {
  const layout = footerLayouts.get(footer);
  if (!layout || !footer.offsetHeight) return;
  const reserve = footer.offsetHeight + 36;
  layout.section.style.setProperty("--pcd-reference-reserve", reserve + "px");
  layout.section.style.setProperty("padding-block-end", layout.combined
    ? reserve + "px"
    : "calc(var(--pcd-reference-reserve) + var(--pcd-lecture-takeaway-space, 0px))", "important");
}
const referenceObserver = slidesPdf ? undefined : new ResizeObserver(entries => {
  for (const { target } of entries) reserveFooter(target as HTMLElement);
});
if (referenceObserver) {
  for (const footer of footerLayouts.keys()) {
    referenceObserver.observe(footer);
    reserveFooter(footer);
  }
}

const initialHash = decodeURIComponent(window.location.hash.replace(/^#\/?/, ""));
const initialSceneId = /^\d+(?:\/0)?$/.test(initialHash)
  ? documents.flatMap(d => d.scenes)[Number(initialHash.split("/")[0])]?.id
  : initialHash;
const slideWidth = 1440;
const slideHeight = 900;
const fixedCanvas = appearance.view === "deck" && !slidesPdf && !nativePortraitViewport;
if (fixedCanvas || (usesWideTeachingFigures && appearance.view === "deck" && !slidesPdf)) {
  if (fixedCanvas) presentation.dataset.fixedSlideCanvas = "true";
  presentation.style.setProperty("--pcd-slide-width", `${slideWidth}px`);
  presentation.style.setProperty("--pcd-slide-height", `${slideHeight}px`);
}
const deck = new Reveal({
  hash: true,
  keyboard: true,
  touch: !(usesScrollablePortrait && nativePortraitViewport),
  controls: true,
  progress: true,
  transition: reducedMotion ? "none" : "slide",
  backgroundTransition: reducedMotion ? "none" : "fade",
  center: false,
  width: nativePortraitViewport ? nativeViewportWidth : slideWidth,
  height: nativePortraitViewport ? nativeViewportHeight : slideHeight,
  margin: nativePortraitViewport ? 0 : 0.04,
  ...(slidesPdf
    ? { view: "print", pdfSeparateFragments: false, pdfMaxPagesPerSlide: 1, pdfPageHeightOffset: 0, showNotes: false, scrollActivationWidth: 0 }
    : appearance.view === "scroll"
    ? { view: "scroll", scrollProgress: true, scrollSnap: "mandatory", scrollLayout: "full" }
    : { scrollActivationWidth: 0 }),
});
const pdfLayoutReady = slidesPdf ? new Promise<void>(resolve => deck.on("pdf-ready", () => resolve())) : undefined;
const unmountSceneViewTabs = slidesPdf ? () => {} : mountSceneViewTabs(root);
if (slidesPdf) { await document.fonts.ready; prepareSlidesPdf(root); }
await deck.initialize();
if (slidesPdf) {
  await pdfLayoutReady;
  prepareSlidesPdf(root);
  liveCharts.pause();
  const unmountPdfToolbar = mountSlidesPdfToolbar(root);
  mountPageLifecycle(window, { destroy() {
    unmountPdfToolbar();
    unmountScreeningPairStages();
    destroyTeachingMedia();
    unmountLectureTitles.forEach(unmount => unmount());
    unmountSceneViewTabs();
    unmountMathematicalDerivations();
    unmountPresentationProjection();
    unmountPresentationLaserPointer();
    unmountPresentationClock();
    unmountSemanticSourceSteps();
    unmountKnowledgeNetworks();
    unmountAnalyticalProofSteps();
    unmountSemanticMultiViews();
    liveCharts.destroy();
    unmountCharts();
    unmountDiagrams();
    appearanceControls.destroy();
    backgroundRuntime.destroy();
    void deck.destroy();
    removeMediaGeometryHints();
    unmountScenes();
    removeNetworkGuard();
  } });
  return;
}
let viewportKey = `${nativePortraitViewport}:${nativeViewportWidth}:${nativeViewportHeight}`;
const syncNativeViewport = () => {
  if (!nativePortraitEnabled) return;
  const native = window.matchMedia(nativePortraitQuery).matches;
  const width = Math.max(320, Math.round(window.innerWidth));
  const height = Math.max(560, Math.round(window.innerHeight));
  document.body.classList.toggle("pcd-native-mobile", native);
  syncPortraitPan(native);
  if (usesWideTeachingFigures && appearance.view === "deck") {
    if (native) delete presentation.dataset.fixedSlideCanvas;
    else presentation.dataset.fixedSlideCanvas = "true";
  }
  const key = `${native}:${width}:${height}`;
  if (key === viewportKey) return;
  viewportKey = key;
  deck.configure({width: native ? width : 1440, height: native ? height : 900, margin: native ? 0 : .04, touch: !(usesScrollablePortrait && native)});
  deck.layout();
};
window.addEventListener("resize", syncNativeViewport);
syncNativeViewport();
// Resolve authored deep links to native page boundaries. Reveal's proportional
// scroll-trigger calculation can select a preceding page in fragment-rich decks.
if (initialSceneId) {
  const initialSlide = document.getElementById(initialSceneId);
  initialSlide?.closest<HTMLElement>(".scroll-page")?.scrollIntoView({ block: "start", behavior: "instant" });
}
const returnToWorld = (): void => {
  const url = new URL(window.location.href); url.searchParams.delete("level"); url.hash = "";
  window.location.assign(url);
};
const returnButton = document.createElement("button");
returnButton.type = "button"; returnButton.className = "pcd-return-world"; returnButton.textContent = "Course Overworld";
if (courseWorldModel) { document.body.append(returnButton); returnButton.addEventListener("click", returnToWorld); }
const onCourseEnd = (): void => { if (deck.getCurrentSlide()?.dataset.courseReturnSentinel === "true") returnToWorld(); };
deck.on("slidechanged", onCourseEnd);
const unmountPresentationSteps = mountPresentationStepRuntime(root, deck);
const unmountPageMotion = mountPresentationPageMotion(root,
  documents.some(document => document.sourcePathId === "ex:path-level7-anova-intro-review"));
const unmountPresentationStageNavigation = mountPresentationStageNavigation(
  deck,
  window,
  presentation,
  { view: appearance.view, root },
);
const allowNativeSlideScroll = () => usesScrollablePortrait && document.body.classList.contains("pcd-native-mobile");
const unmountPresentationStageLock = mountPresentationStageLock(root, deck, window, allowNativeSlideScroll);
const unmountNavigationControls = appearance.view === "scroll" ? mountPresentationNavigationControls(presentation) : () => undefined;
const nativeScrollOptions = { view: appearance.view, root, allowNativeSlideScroll };
const unmountSwipes = appearance.view === "scroll" ? mountPresentationSwipeNavigation(deck, presentation, nativeScrollOptions) : () => undefined;
const unmountWheel = appearance.view === "scroll" ? mountPresentationWheelNavigation(deck, presentation, nativeScrollOptions) : () => undefined;

const presentationVideos = Array.from(
  root.querySelectorAll<HTMLVideoElement>("[data-presentation-video='true']"),
);

function isFullViewportMediaStageScene(scene: HTMLElement | undefined): boolean {
  return scene?.dataset.composition === "media-stage"
    && scene.dataset.compositionProfile === "full-viewport";
}

function syncNavigationMode(): void {
  const current = deck.getCurrentSlide() as HTMLElement | undefined;
  const next = current?.nextElementSibling instanceof HTMLElement ? current.nextElementSibling : undefined;
  const sameConceptSequence =
    current?.dataset.composition === "progression-stage"
    && current?.dataset.compositionProfile === "cards-with-footer"
    && next?.dataset.composition === current.dataset.composition
    && next?.dataset.compositionProfile === current.dataset.compositionProfile;
  const sameFullMediaSequence = isFullViewportMediaStageScene(current) && isFullViewportMediaStageScene(next);
  document.body.classList.toggle(
    "pcd-no-scroll-transition",
    appearance.view === "scroll" && (sameConceptSequence || sameFullMediaSequence),
  );
}

function syncFullMediaMode(): void {
  const current = deck.getCurrentSlide() as HTMLElement | undefined;
  document.body.classList.toggle("pcd-full-media-active", isFullViewportMediaStageScene(current));
}

function syncPresentationVideos(): void {
  const currentSlide = deck.getCurrentSlide();
  for (const video of presentationVideos) {
    const active = currentSlide?.contains(video) ?? false;
    if (!active) {
      video.pause();
      video.currentTime = 0;
      delete video.dataset.pcdPresentationStarted;
      continue;
    }
    if (video.dataset.pcdPresentationStarted === "true") continue;
    video.dataset.pcdPresentationStarted = "true";
    video.currentTime = 0;
    void video.play().catch(() => {
      // Browser autoplay policy may require a direct click; controls stay visible.
    });
  }
}
deck.on("slidechanged", syncPresentationVideos);
deck.on("slidechanged", syncFullMediaMode);
deck.on("slidechanged", syncNavigationMode);
syncNavigationMode();
syncFullMediaMode();
syncPresentationVideos();

function revealScrollOffset(): number {
  const viewport = deck.getViewportElement?.() as HTMLElement | undefined;
  const scrollingElement = document.scrollingElement as HTMLElement | null;
  return Math.max(viewport?.scrollTop ?? 0, scrollingElement?.scrollTop ?? 0, window.scrollY ?? 0);
}

function createProgressSource(): BackgroundProgressSource {
  if (appearance.view === "scroll") {
    const viewport = deck.getViewportElement?.() as HTMLElement | undefined;
    return createScrollProgressSource({
      getOffset: revealScrollOffset,
      addScrollListener(listener) {
        const options = { passive: true } as const;
        window.addEventListener("scroll", listener, options);
        viewport?.addEventListener("scroll", listener, options);
        return () => {
          window.removeEventListener("scroll", listener);
          viewport?.removeEventListener("scroll", listener);
        };
      },
      requestAnimationFrame: (callback) => window.requestAnimationFrame(callback),
      cancelAnimationFrame: (handle) => window.cancelAnimationFrame(handle),
    });
  }
  return createDeckProgressSource({
    getSlideIndex: () => deck.getSlidePastCount(),
    addSlideChangedListener(listener) {
      deck.on("slidechanged", listener);
      return () => deck.off("slidechanged", listener);
    },
  });
}

const progressSource = createProgressSource();
function syncBackgroundProgress(offset:number, enteredPage=false):void {
  const currentSlide = deck.getCurrentSlide() as HTMLElement | undefined;
  const freezeForLayout =
    (
      currentSlide?.dataset.composition === "progression-stage"
      && currentSlide?.dataset.compositionProfile === "cards-with-footer"
    )
    || isFullViewportMediaStageScene(currentSlide);
  const freezeForActiveStage = document.body.classList.contains("pcd-stage-lock-active");
  if (appearance.view === "scroll" && !enteredPage && (freezeForLayout || freezeForActiveStage)) return;
  const pageIndex=deck.getSlides().indexOf(currentSlide!);
  backgroundRuntime.setProgress(appearance.view === "scroll" ? presentationBackgroundProgress(pageIndex) : offset,{animate:appearance.view === "scroll"});
}
// A page-entry event is authoritative even when its new scene already holds a
// stage lock. Fragment-only moves retain the same page/background position.
const syncBackgroundPage=()=>syncBackgroundProgress(revealScrollOffset(),true);
backgroundRuntime.setProgress(appearance.view === "scroll"
  ? presentationBackgroundProgress(deck.getSlides().indexOf(deck.getCurrentSlide()!))
  : deck.getSlidePastCount());
deck.on("slidechanged",syncBackgroundPage);
const stopBackgroundProgress = progressSource.start((offset) => syncBackgroundProgress(offset));

let codeRuntime: CodeRuntimeController | undefined;
let pollRuntime: PollRuntimeController | undefined;
let localPollRuntime: LocalPollRuntimeController | undefined;

try {
  codeRuntime = await mountExecutableCodeBlocks(root);
} catch (error) {
  console.warn("Local interactive code runtime unavailable; static code fallback remains active.", error);
}

try {
  localPollRuntime = mountLocalChoicePolls(root);
} catch (error) {
  console.warn("Local quiz runtime unavailable; authored static choices remain active.", error);
}

if (connectedInteractive) {
  try {
    pollRuntime = mountLivePolls(root, window.location.search);
  } catch (error) {
    console.warn("Connected live poll runtime unavailable; static poll fallback remains active.", error);
  }
}

const unmountCodeOutputZoom=mountCodeOutputZoom(root);
const thematicScripts=new Map((artifact.thematicScripts??[]).map(script=>{
  const binding=artifact.sceneDocumentBindings!.find(b=>b.pathId===script.pathId&&b.pathGraphId===script.pathGraphId)!;
  return [binding.sceneDocumentId,script] as const;
}));
const unmountScriptView=mountScriptView(root,presentation,document.querySelector<HTMLElement>(".pcd-screen-controls")!,documents,deck,lectureTitles[0],thematicScripts);
const unmountSlidesPdfLink=mountSlidesPdfLink(document.querySelector<HTMLElement>(".pcd-screen-controls")!);

const refreshInteractiveRuntime = (): void => {
  liveCharts.refresh();
  codeRuntime?.refresh();
  void pollRuntime?.refresh();
};
const unmountOptionalMaterial = mountOptionalMaterial(root, refreshInteractiveRuntime);
deck.on("slidechanged", refreshInteractiveRuntime);
refreshInteractiveRuntime();


mountPageLifecycle(window, {
 pause() {
  liveCharts.pause();
  for (const video of presentationVideos) video.pause();
 },
 resume() {
  syncNativeViewport();
  deck.layout();
  syncPresentationVideos();
  liveCharts.resume();
  refreshInteractiveRuntime();
 },
 destroy() {
  window.removeEventListener("resize", syncNativeViewport);
  deck.off("slidechanged",syncBackgroundPage);
  unmountSlidesPdfLink();unmountScriptView();unmountLectureTitles.forEach(unmount=>unmount());unmountCodeOutputZoom();unmountPageMotion();
  deck.off("slidechanged", refreshInteractiveRuntime);
  referenceObserver?.disconnect();
  unmountOptionalMaterial();
  unmountSceneViewTabs();
  pollRuntime?.destroy();
  localPollRuntime?.destroy();
  codeRuntime?.destroy();
  destroyTeachingMedia();
  for (const unmount of unmountFactorialTables) unmount();
  unmountQuartetSelection();
  unmountScreeningPairStages();
  deck.off("slidechanged", syncPresentationVideos);
  deck.off("slidechanged", syncFullMediaMode);
  deck.off("slidechanged", syncNavigationMode);
  document.body.classList.remove("pcd-no-scroll-transition");
  document.body.classList.remove("pcd-full-media-active");
  document.body.classList.remove("pcd-native-mobile");
  document.body.classList.remove("pcd-regression-lecture");
  unmountPresentationSymbols();
  for (const video of presentationVideos) video.pause();
  deck.off("slidechanged", onCourseEnd);
  returnButton.removeEventListener("click", returnToWorld);
  returnButton.remove();
  unmountPresentationStageLock();
  unmountNavigationControls();
  unmountSwipes();
  unmountWheel();
  unmountPresentationStageNavigation();
  unmountPresentationSteps();
  unmountSpreadPanelTabs();
  unmountMathematicalDerivations();
  unmountPresentationProjection();
  unmountPresentationLaserPointer();
  unmountPresentationClock();
  unmountSemanticSourceSteps();
  unmountKnowledgeNetworks();
  unmountAnalyticalProofSteps();
  unmountSemanticMultiViews();
  liveCharts.destroy();
  unmountCharts();
  unmountDiagrams();
  stopBackgroundProgress();
  appearanceControls.destroy();
  backgroundRuntime.destroy();
  void deck.destroy();
  removeMediaGeometryHints();
  unmountScenes();
  removeNetworkGuard();
 },
});
}
