#!/usr/bin/env node
/** Bounded stdin-only bridge to the native Reveal policy. No files or exports.
 * Input: {scene_id, scene_document}; output: {scene_id, plan} plus LF.
 * The Python MCP owner enforces the pinned manifest's scene allowlist and sends
 * the native compiled SceneDocument. This bridge validates its unique selected
 * scene generically; no course or lecture identifiers belong here.
 */
import {validateSceneDocument, type SceneDocument} from "../../../packages/core/src/scene-document.ts";
import {inferRevealCompositionPlan} from "../../../packages/renderer-reveal/src/composition-policy.ts";

const MAX_BYTES = 32 * 1024 * 1024;

async function main(): Promise<void> {
  if (process.argv.length !== 2) throw new Error("No arguments accepted");
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > MAX_BYTES) throw new Error("Input too large");
    chunks.push(bytes);
  }
  const input: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid input");
  const record = input as Record<string, unknown>;
  if (Object.keys(record).sort().join(",") !== "scene_document,scene_id"
      || typeof record.scene_id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.scene_id)) {
    throw new Error("Scope refused");
  }
  const document = record.scene_document as SceneDocument;
  validateSceneDocument(document);
  const matches = document.scenes.filter(scene => scene.id === `ex:${record.scene_id}--scene`);
  if (matches.length !== 1) throw new Error("Missing or ambiguous selected scene");
  const scene = matches[0]!;
  const plan = inferRevealCompositionPlan(scene);
  const blockIds = new Set(scene.blocks.map(block => block.id));
  const projectedIds = plan.placements.map(placement => placement.blockId);
  if (blockIds.size !== scene.blocks.length
      || new Set(projectedIds).size !== projectedIds.length
      || projectedIds.some(id => !blockIds.has(id))) {
    throw new Error("Native projection must use unique known scene block IDs");
  }
  const output = JSON.stringify({scene_id: record.scene_id, plan}) + "\n";
  if (Buffer.byteLength(output) > MAX_BYTES) throw new Error("Output too large");
  process.stdout.write(output);
}

main().catch(() => {
  process.stderr.write("Native composition refused.\n");
  process.exitCode = 1;
});
