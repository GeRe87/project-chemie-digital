from __future__ import annotations

import argparse
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SCRIPTS = ROOT / "scripts"
if str(SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SCRIPTS))

import generate_canonical_runtime as RUNTIME  # noqa: E402
from media_scene_projection import enrich_scene_documents_with_media  # noqa: E402
import generate_canonical_runtime_media as MEDIA  # noqa: E402

OUTPUT = ROOT / "apps" / "pitch" / "src" / "generated" / "canonical-runtime.json"
CHEMOMETRICS_OFFERING = (
    "https://w3id.org/project-chemie-digital/resource/"
    "teaching-offering-chemometrics-applied-statistics"
)


def generate_course(offering_id: str, *, language: str = "en", collection: bool = False,
                    direct_path: str | None = None) -> dict:
    from presentation_collection import build_collection_artifact
    builder = build_collection_artifact if collection else RUNTIME.build_offering_artifact
    base_artifact = builder(
        offering_id,
        snapshot_language=language,
    )
    dataset = RUNTIME.assemble_dataset()
    artifact = dict(base_artifact)
    artifact["sceneDocuments"] = enrich_scene_documents_with_media(
        base_artifact["sceneDocuments"],
        dataset,
    )
    if direct_path is not None and (not collection or len(artifact["sceneDocuments"]) != 1
                                    or not re.fullmatch(r"/[a-z0-9]+(?:-[a-z0-9]+)*/", direct_path)):
        raise ValueError("A direct path requires a single-talk collection and a lowercase path segment")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(RUNTIME.canonical_json(artifact), encoding="utf-8", newline="\n")
    # Disposable per-level transports. The world manifest contains identities,
    # labels and bindings, never scene bodies or the semantic dataset snapshot.
    import hashlib
    public = ROOT / "apps/pitch/public/course-runtime"
    public.mkdir(parents=True, exist_ok=True)
    documents = []
    for document in artifact["sceneDocuments"]:
        key = hashlib.sha256(document["id"].encode()).hexdigest()[:16]
        single = {**artifact, "sceneDocuments": [document], "sceneDocumentBindings": [b for b in artifact["sceneDocumentBindings"] if b["sceneDocumentId"] == document["id"]]}
        # Collection discovery is in the world manifest, not the lazy deck payload.
        single.pop("presentationCollection", None)
        (public / f"{key}.json").write_text(RUNTIME.canonical_json(single), encoding="utf-8", newline="\n")
        documents.append({"id": document["id"], "pathId": document["sourcePathId"], "sceneIds": [s["id"] for s in document["scenes"]], "runtime": f"course-runtime/{key}.json"})
    manifest = {("collection" if collection else "offering"): artifact["presentationCollection"] if collection else artifact["teachingOfferingDocuments"][0], "documents": documents, "bindings": artifact["sceneDocumentBindings"]}
    (OUTPUT.parent / "course-manifest.json").write_text(RUNTIME.canonical_json(manifest), encoding="utf-8", newline="\n")
    (public / "manifest.json").write_text(RUNTIME.canonical_json(manifest), encoding="utf-8", newline="\n")
    offering = artifact["presentationCollection"] if collection else artifact["teachingOfferingDocuments"][0]["offering"]
    labels = [{"value": offering["title"], "language": language}] if collection else offering["labels"]
    label = next((item["value"] for item in labels if item.get("language") == language),
                 labels[0]["value"] if labels else offering["id"])
    title = html.escape(label)
    shell = MEDIA.rendered_index(base_artifact, artifact)
    # rendered_index reuses the current HTML shell. Keep repeated dev/build
    # preparation idempotent instead of accumulating identical world markers.
    shell = re.sub(r'\s*<meta name="pitch-course-world" content="enabled"\s*/>', '', shell)
    shell = re.sub(r'\s*<link data-pcd-collection-icon="true"[^>]*>', '', shell)
    shell = re.sub(r'\s*<meta data-pcd-direct-talk="true"[^>]*>', '', shell)
    if direct_path:
        shell = shell.replace("</head>", '<meta data-pcd-direct-talk="true" name="robots" content="noindex" />\n</head>')
    if collection:
        shell = shell.replace('</head>', '<link data-pcd-collection-icon="true" rel="icon" href="data:," />\n</head>')
    shell = shell.replace('</head>', '<meta name="pitch-course-world" content="enabled" />\n  </head>')
    shell = re.sub(r"<html lang=\"[^\"]*\">", f'<html lang="{html.escape(language, quote=True)}">', shell)
    shell = re.sub(r"<title>.*?</title>", lambda _: f"<title>{title}</title>", shell)
    shell = re.sub(r'<div class="reveal" aria-label="[^"]*">', lambda _: f'<div class="reveal" aria-label="{title}">', shell)
    shell = re.sub(r'<h1 id="pitch-static-title">.*?</h1>', lambda _: f'<h1 id="pitch-static-title">{title}</h1>', shell)
    shell = re.sub(r'(<h1 id="pitch-static-title">.*?</h1>\s*)<p>.*?</p>', r'\1<p>Static course content; interactive navigation requires JavaScript.</p>', shell)
    fallback = "\n".join(RUNTIME.static_fallback({"sceneDocuments": [document]}) for document in artifact["sceneDocuments"])
    shell = re.sub(r"(<!-- canonical-runtime-fallback:start -->).*?(<!-- canonical-runtime-fallback:end -->)",
                    lambda match: match[1] + "\n" + fallback + "\n" + match[2], shell, flags=re.DOTALL)
    static = re.sub(r'<script\b[^>]*>.*?</script>', '', shell, flags=re.DOTALL)
    static = static.replace('<noscript>', '').replace('</noscript>', '')
    static = re.sub(r'(src|href)="/(?!/)', r'\1="../', static)
    (public / "static-course.html").write_text(static, encoding="utf-8", newline="\n")
    shell = re.sub(r"(<!-- canonical-runtime-fallback:start -->).*?(<!-- canonical-runtime-fallback:end -->)",
                   lambda match: match[1] + '\n<p><a href="./course-runtime/static-course.html">Open static course content</a></p>\n' + match[2], shell, flags=re.DOTALL)
    if collection:
        shell = shell.replace("Open static course content", "Open static presentation content")
        shell = shell.replace("Zur Präsentation springen", "Skip to presentation")
    if direct_path:
        shell = shell.replace("</head>", f'<meta data-pcd-direct-talk="true" name="pitch-direct-talk" content="{direct_path}" />\n</head>')
    RUNTIME.PITCH_INDEX.write_text(shell, encoding="utf-8", newline="\n")
    return artifact


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate a semantically selected offering using the existing course pipeline.")
    parser.add_argument("--offering-id", default=CHEMOMETRICS_OFFERING)
    parser.add_argument("--language", default="en")
    parser.add_argument("--collection", action="store_true")
    args = parser.parse_args()
    generate_course(args.offering_id, language=args.language, collection=args.collection)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
