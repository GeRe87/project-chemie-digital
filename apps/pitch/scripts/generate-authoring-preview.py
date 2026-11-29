"""Generate a bounded local preview using the real semantic compiler, not mock data.

Does not regenerate index.html or the ordinary course/runtime transports.
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts"))
import generate_canonical_runtime as runtime


def main():
    parser = argparse.ArgumentParser()
    for name in ("offering-id", "placement-id", "unit-id", "path-id", "path-graph-id"):
        parser.add_argument("--" + name, required=True)
    parser.add_argument("--scene-limit", type=int)
    parser.add_argument("--output-stem", default="authoring")
    parser.add_argument("--styled-static", action="store_true", help="Render a printable standalone HTML view with native MathML")
    args = parser.parse_args()
    if not re.fullmatch(r"authoring(?:-[a-z0-9]+)*", args.output_stem):
        parser.error("output-stem must be an authoring preview name")
    if args.scene_limit is not None and args.scene_limit < 1:
        parser.error("scene-limit must be positive")
    artifact = runtime.build_artifact(runtime.CourseUnitPathSelectionRequest(
        offering_id=args.offering_id, placement_id=args.placement_id, unit_id=args.unit_id,
        requested_path_id=args.path_id, requested_path_graph_id=args.path_graph_id))
    if args.scene_limit:
        artifact["sceneDocuments"] = [{**d, "scenes": d["scenes"][:args.scene_limit]} for d in artifact["sceneDocuments"]]
    public = ROOT / "apps/pitch/public"
    public.mkdir(parents=True, exist_ok=True)
    transport = public / f"{args.output_stem}-runtime.json"
    static = public / f"{args.output_stem}-static.html"
    transport.write_text(runtime.canonical_json(artifact), encoding="utf-8")
    if args.styled_static:
        subprocess.run(["node", "--experimental-strip-types", str(Path(__file__).with_name("render-static-authoring.mts")),
                        str(transport), str(static)], cwd=ROOT, check=True)
    else:
        static.write_text(
            '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Static lecture preview</title><main>'
            + runtime.static_fallback(artifact) + '</main></html>', encoding="utf-8")
    print(f"Generated {sum(len(d['scenes']) for d in artifact['sceneDocuments'])} scenes in apps/pitch/public/{args.output_stem}-runtime.json")


if __name__ == "__main__":
    main()
