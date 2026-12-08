import { readFile, writeFile } from "node:fs/promises";
import type { SceneDocument } from "../../../packages/core/src/scene-document.ts";
import { createSelfStudyRenderPlan, renderSelfStudyHtml } from "../../../packages/renderer-self-study/src/index.ts";
import { escapeInlineText } from "../../../packages/renderer-shared/src/inline-math.ts";

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("Expected runtime input and static HTML output");
const artifact = JSON.parse(await readFile(input, "utf8")) as { sceneDocuments?: SceneDocument[] };
if (artifact.sceneDocuments?.length !== 1) throw new Error("Static authoring requires exactly one lecture");
const plan = createSelfStudyRenderPlan(artifact.sceneDocuments[0]!);
if (!plan.plan) throw new Error(plan.diagnostics.map(item => item.message).join("; "));
const title = escapeInlineText(plan.plan.sections[0]?.semanticLabel ?? "Lecture");
const content = renderSelfStudyHtml(plan.plan, { interactive: false })
  .replaceAll('<details class="self-study-block self-study-disclosure"', '<details open class="self-study-block self-study-disclosure"')
  .replaceAll(/<summary>(?:Zusatzinhalt|Nächsten Inhalt) anzeigen<\/summary>/gu, "");
await writeFile(output, [
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
  '<title>' + title + '</title><style>',
  'body{margin:0;background:#eef3f5;color:#17313e;font:1rem/1.55 system-ui,sans-serif}',
  'main{max-width:62rem;margin:auto;padding:clamp(1rem,4vw,3rem)}',
  'h1,h2{line-height:1.18;color:#134f68} a{color:#075b78}',
  '.self-study-navigation ol{columns:2;column-width:16rem;padding-left:1.4rem}',
  '.self-study-section{background:white;padding:clamp(.8rem,3vw,1.9rem);margin:1.7rem 0;border:1px solid #ccdbe3;border-radius:.6rem}',
  '.self-study-section h2{margin-top:0}.self-study-topic{font-size:.85rem;color:#456372}',
  'figure{margin:1rem 0} img{display:block;width:100%;height:auto}',
  '.self-study-math{padding:.45rem 0;overflow-x:auto} .katex-html,.visually-hidden{display:none}',
  'math[display=block]{margin:.45rem 0} dt{font-weight:700} dd{margin-inline:0;margin-bottom:.6rem}',
  'table{border-collapse:collapse;width:100%;margin:1rem 0}caption{font-weight:700;text-align:left;margin-bottom:.35rem}',
  'th,td{padding:.45rem .65rem;border-bottom:1px solid #b6c7d2;text-align:left}th{background:#e4edf2}',
  '[role=region]:has(table){overflow-x:auto} details{margin:.4rem 0}',
  '@media print{body{background:white}main{padding:0}.self-study-navigation{display:none}.self-study-section{border:0;padding:0;break-before:page}.self-study-section:first-of-type{break-before:auto}figure,tr{break-inside:avoid}a{color:inherit}}',
  '</style><main><h1>' + title + '</h1>' + content + '</main></html>',
].join('\n'), 'utf8');
