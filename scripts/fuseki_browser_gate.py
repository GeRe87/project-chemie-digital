"""Trusted local-only browser verification for Fuseki exports (no MCP inputs).

The caller supplies actual validated RDF objects, not a site, command or ticket.
Evidence is retained on refusal; only the caller may subsequently publish TriG.
"""
from __future__ import annotations

from contextlib import contextmanager
import importlib.util
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
import tempfile
import threading
import time
from urllib.parse import quote, unquote, urlsplit

import fuseki_dev as dev
from course_runtime_transport import build_course_transport
from generate_canonical_runtime import build_offering_artifact
from media_scene_projection import enrich_scene_documents_with_media
from static_course_artifact import is_generated_public_path

ROOT = Path(__file__).resolve().parents[1]
PROFILES = ["desktop", "tablet", "phone"]
PURPOSE = "local Fuseki edited-revision layout verification; not a deployment approval"


def offering_id():
    # Reuse the established course constant without invoking its writing generator.
    spec = importlib.util.spec_from_file_location(
        "fuseki_gate_course", ROOT / "apps/pitch/scripts/generate-course-runtime.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.CHEMOMETRICS_OFFERING


def project(dataset):
    artifact = build_offering_artifact(offering_id(), snapshot_language="en", dataset=dataset)
    artifact["sceneDocuments"] = enrich_scene_documents_with_media(artifact["sceneDocuments"], dataset)
    return artifact


def scene_index(artifact):
    scenes, bindings = {}, {}
    for binding in artifact["sceneDocumentBindings"]:
        key = binding["sceneDocumentId"]
        dev.require(key not in bindings, "Ambiguous scene document binding")
        bindings[key] = binding
    for document in artifact["sceneDocuments"]:
        dev.require(document["id"] in bindings, "Unbound published document")
        for scene in document["scenes"]:
            key = (document["id"], scene["id"])
            dev.require(key not in scenes, "Duplicate published scene")
            scenes[key] = scene
    return scenes, bindings


def affected_scenes(before, after):
    old, old_bindings = scene_index(before)
    new, new_bindings = scene_index(after)
    dev.require(old.keys() <= new.keys(), "Deleted or rebound published scene refused")
    for document, binding in old_bindings.items():
        dev.require(new_bindings.get(document) == binding, "Rebound published document refused")
    return {key: scene for key, scene in new.items() if old.get(key) != scene}


def expects_figure(scene):
    # Derived exclusively from the projected semantic payload; not a job bypass.
    # Supporting emphasis still permits a visible figure; links/audio do not.
    visual = {"diagram", "chart"}
    def walk(value):
        if isinstance(value, dict):
            if value.get("disclosure", {}).get("mode", "initial") != "initial":
                return False
            if value.get("kind") in visual:
                return True
            if value.get("kind") == "media-reference":
                return value.get("mediaType", "").startswith(("image/", "video/"))
            return any(walk(child) for child in value.values())
        return isinstance(value, list) and any(walk(child) for child in value)
    return walk(scene)


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as stream:
        stream.write(data)


def run_node(node, arguments, directory, label, timeout):
    # Fixed trusted scripts/config only. No shell, arbitrary executor or URL.
    with (directory / (label + ".stdout")).open("xb") as stdout, (directory / (label + ".stderr")).open("xb") as stderr:
        result = subprocess.run([str(node), *map(str, arguments)], cwd=ROOT / "apps/pitch",
                                stdout=stdout, stderr=stderr, timeout=timeout, check=False)
    return result.returncode


@contextmanager
def serve(files):
    """Serve only an immutable byte inventory, never a filesystem directory."""
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_args):
            pass

        def do_GET(self):
            name = unquote(urlsplit(self.path).path).lstrip("/") or "index.html"
            if name not in files:
                self.send_error(404)
                return
            raw = files[name]
            self.send_response(200)
            self.send_header("Content-Type", mimetypes.guess_type(name)[0] or "application/octet-stream")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(raw)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    server.daemon_threads = True
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield "http://127.0.0.1:%d/" % server.server_port
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


def preview(artifact, evidence, node, head):
    vite = ROOT / "node_modules/vite/bin/vite.js"
    dev.require(vite.is_file(), "Install locked root node_modules/vite before export")
    manifest, transport = build_course_transport(artifact)
    write(evidence / "transport-manifest.json", dev.packed(manifest))
    # All generated build inputs stay outside the source checkout and index.
    with tempfile.TemporaryDirectory(prefix="fuseki-browser-build-", dir=evidence) as temporary:
        workspace = Path(temporary)
        actual = workspace / "actual-artifact.json"
        actual.write_bytes(dev.packed(artifact))
        stage = workspace / "site"
        config = workspace / "vite.config.mjs"
        # Resolve the otherwise absent standalone import even if Rollup discovers
        # it before dead-code elimination. Never generate into src/generated/.
        config.write_text("export default { publicDir:false, define:{__PCD_COURSE_BUILD__:'true'},"
                          "plugins:[{name:'trusted-fuseki-artifact',enforce:'pre',"
                          "resolveId(id){if(id==='./generated/canonical-runtime.json')return "
                          + dev.packed(str(actual)).decode().strip()
                          + ";}}]};\n", encoding="utf-8")
        dev.require(run_node(node, [vite, "build", "--config", config, "--base", "/",
                                   "--outDir", stage, "--emptyOutDir"], evidence, "build", 180) == 0,
                    "Local preview build failed")
        files = {path.relative_to(stage).as_posix(): path.read_bytes()
                 for path in stage.rglob("*") if path.is_file()}
        dev.require("index.html" in files, "Missing built preview index")
    for name, raw in transport.items():
        files["course-runtime/" + name] = raw
    public = ROOT / "apps/pitch/public"
    names = dev.git(ROOT, "ls-tree", "-rz", "--name-only", head, "--", "apps/pitch/public/")
    for encoded in names.split(b"\0"):
        if not encoded:
            continue
        relative = encoded.decode("utf-8")
        path = ROOT / relative
        name = path.relative_to(public)
        if is_generated_public_path(name):
            continue
        dev.normalized(str(path))
        raw = path.read_bytes()
        # Git cleanliness is necessary but not sufficient for ignored/index tricks.
        blob = dev.git(ROOT, "show", head + ":" + relative)
        dev.require(raw == blob or raw.replace(b"\r\n", b"\n") == blob.replace(b"\r\n", b"\n"),
                    "Public asset differs from pinned Git bytes")
        dev.require(name.as_posix() not in files, "Public asset shadows generated preview")
        files[name.as_posix()] = raw
    write(evidence / "served-bytes.json", dev.packed({name: dev.digest(raw) for name, raw in sorted(files.items())}))
    return files


def verify_browser_layout(before, after, *, evidence, recheck, node=None):
    """Fail closed before any export; return digest of actual retained evidence.

    evidence is an absent dedicated path under operator-provisioned private storage.
    No request-controlled flags, URLs, scene allowlist or stage limits are accepted.
    """
    evidence = dev.normalized(str(evidence))
    dev.require(not evidence.is_relative_to(ROOT) and not ROOT.is_relative_to(evidence),
                "Browser evidence overlaps checkout")
    evidence.mkdir(mode=0o700, parents=False, exist_ok=False)
    report = {"schema": 1, "ok": False, "purpose": PURPOSE}
    started = time.monotonic()
    try:
        recheck()
        head = dev.git(ROOT, "rev-parse", "HEAD").decode().strip()
        tree = dev.git(ROOT, "rev-parse", "HEAD^{tree}").decode().strip()
        dev.identity(ROOT, head, tree)
        report.update(head=head, tree=tree, base_revision=dev.digest(dev.canonical(before)),
                      edited_revision=dev.digest(dev.canonical(after)))
        old, artifact = project(before), project(after)
        report.update(base_artifact_sha256=dev.digest(dev.packed(old)),
                      edited_artifact_sha256=dev.digest(dev.packed(artifact)))
        selected = affected_scenes(old, artifact)
        old_scenes, _ = scene_index(old)
        new_scenes, _ = scene_index(artifact)
        write(evidence / "projection-manifest.json", dev.packed({
            "bindings": artifact["sceneDocumentBindings"],
            "scenes": [{"documentId": doc, "sceneId": scene,
                        "before_sha256": dev.digest(dev.packed(old_scenes[(doc, scene)]))
                        if (doc, scene) in old_scenes else None,
                        "after_sha256": dev.digest(dev.packed(payload))}
                       for (doc, scene), payload in sorted(new_scenes.items())]}))
        write(evidence / "selected-scenes.json", dev.packed([
            {"documentId": document, "sceneId": scene, "scene": payload}
            for (document, scene), payload in sorted(selected.items())]))
        report["affected_scenes"] = len(selected)
        if selected:
            node = Path(node or shutil.which("node") or "")
            dev.require(node.is_absolute() and node.is_file(), "Trusted host Node required")
            node_pin = dev.digest(node.read_bytes())
            report["node_sha256"] = node_pin
            files = preview(artifact, evidence, node, head)
            with serve(files) as url:
                for index, document in enumerate(sorted({key[0] for key in selected})):
                    dev.require(time.monotonic() - started < 900, "Browser verification deadline exceeded")
                    scenes = [{"scene_id": "scene-%d" % number, "runtime_scene_id": scene,
                               "stage_count": None, "expects_figure": expects_figure(payload)}
                              for number, ((doc, scene), payload) in enumerate(sorted(selected.items()))
                              if doc == document]
                    job = {"schema": 1, "url": url + "?level=" + quote(document, safe="") + "&view=deck",
                           "scenes": scenes, "profiles": PROFILES}
                    job_path = evidence / ("job-%d.json" % index)
                    write(job_path, dev.packed(job))
                    output = evidence / ("browser-%d" % index)
                    code = run_node(node, [ROOT / "apps/pitch/scripts/check-layout-preview.cjs", job_path, output],
                                    evidence, "browser-%d" % index, 300)
                    result = dev.decoded((output / "result.json").read_bytes())
                    dev.require(code == 0 and result.get("ok") is True and result.get("complete") is True
                                and result.get("job") == job and not result.get("errors"),
                                "Browser layout verification refused export")
            dev.require(dev.digest(node.read_bytes()) == node_pin, "Node changed during browser verification")
        recheck()
        dev.identity(ROOT, head, tree)
        report["ok"] = True
    except BaseException as error:
        report["diagnostic"] = type(error).__name__ + ": " + str(error)
        raise
    finally:
        report["files"] = {p.relative_to(evidence).as_posix(): dev.digest(p.read_bytes())
                           for p in sorted(evidence.rglob("*")) if p.is_file()}
        write(evidence / "evidence.json", dev.packed(report))
    return dev.digest((evidence / "evidence.json").read_bytes())
