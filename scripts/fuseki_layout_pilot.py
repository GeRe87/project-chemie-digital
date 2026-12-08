#!/usr/bin/env python3
"""Local manifest-bound CAC layout pilot; no authored writes or remote endpoint.

Operator contract (JSON objects have exactly the keys shown; schema is integer 1):
  manifest = {schema, cac_run_ref, source_head, source_tree, path_id,
    path_graph_id, layout_graph_id, scenes, profiles, operation, scene_id,
    item_id, owner, owner_sha256, old_span_base64, new_span_base64}
  scenes = [{scene_id: <safe resource slug>, stage_count: <integer 1..11>}]
  profiles = ["desktop", "tablet", "phone"] (any order, exactly once each).
  operation = "assign" or "remove"; only cd:footerItem is supported. path_id is
  a full project resource IRI; graph IDs are full project graph/paths/<slug> and
  graph/layout/<same slug> IRIs. item_id and scene_id are resource slugs. owner
  is one tracked ontology/dataset/*.trig POSIX path. Spans are nonempty exact
  UTF-8 bytes encoded as canonical base64, not RDF serializations. Exactly one
  occurrence is replaced, and the complete reassembly must differ by one quad.
  stage_count includes initial stage 0 through the final native reveal step.

Use a fresh venv with repository requirements and MCP SDK 2, Windows,
PowerShell 7, pinned Java/Fuseki and Node 22.12+. Invoke:
  python scripts/fuseki_layout_pilot.py --manifest <absolute-private-json>
    --manifest-sha256 <raw-file-sha256> --review-receipt <absolute-private-json>
    --head <commit> --tree <tree> --baseline <absolute-canonical-nq>
    --baseline-sha256 <sha256> --java <absolute-exe> --java-sha256 <sha256>
    --jar <absolute-jar> --jar-sha256 <sha256> --node <absolute-exe>
    --node-sha256 <sha256>
Supply PCD_LAYOUT_REVIEW_KEY separately in startup environment as 64 hex digits;
it is removed from the environment before launching children, never returned.
Receipt may be created after preview, only at the fixed CLI path. The trusted
operator privately runs an instrumented browser on the edited revision and signs
only passing geometric evidence (this is not general browser infrastructure):
  receipt = {review: {schema: 1, manifest_sha256: <raw manifest digest>,
    cac_run_ref: <manifest ref>, source_head: <head>, source_tree: <tree>,
    edited_revision: <full edited canonical NQ digest>, cases: [
      {scene_id: <slug>, profile: <profile>, stage: <0-based integer>,
       no_overlap: true, usable_figure: true}, ...]}, hmac_sha256: <hex>}
Signature is HMAC-SHA256 with bytes.fromhex(key) over ASCII dev.packed(review)
bytes (json.dumps(sort_keys=True, indent=2), default ensure_ascii=True, plus LF).
All scene x profile x stage cases are required exactly once, with both booleans
true. Missing, stale, unauthenticated or failing receipts refuse export.

MCP arguments remain exactly {scene_id, expected_revision}; no file/SPARQL input.
set_footer performs the manifest-bound assign/remove once per process;
remove_footer is a legacy alias only for a manifest-bound removal. Both return
native preview. export_footer requires the signed receipt and returns owner,
sha256 and trig_base64, never writes Product. Every response includes cac_run_ref
and manifest_sha256. Restart discards the edit. Paired --reimport-trig and
--reimport-sha256 authorize external exported bytes in a fresh read-only JVM;
context/preview parity is supported, mutation/export refused. Clean exact head,
tree, full canonical baseline and live revision checks remain mandatory.
"""
from __future__ import annotations

import sys
sys.dont_write_bytecode = True

import argparse
import asyncio
import base64
import hashlib
import hmac
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import tempfile
import threading

from rdflib import Dataset, Literal, RDF, URIRef
import fuseki_dev as dev
import rdf_dataset as rdf
from generate_canonical_runtime import (
    CoursePathReference, compile_scene_document, scene_document_binding,
    scene_items_for_step,
)
from thematic_script import compile_thematic_scripts

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://w3id.org/project-chemie-digital/"
CD = BASE + "ontology/"
TOOLS = ("scene_context", "layout_preview", "set_footer", "remove_footer", "export_footer")
MAX_PAYLOAD = 32 * 1024 * 1024
MANIFEST_KEYS = set("schema cac_run_ref source_head source_tree path_id path_graph_id layout_graph_id scenes profiles operation scene_id item_id owner owner_sha256 old_span_base64 new_span_base64".split())


def keys(value, expected):
    dev.require(type(value) is dict and set(value) == expected, "Invalid object fields")


def slug(value):
    dev.require(type(value) is str and re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value),
                "Unsafe resource slug")
    return value


def iri(value, prefix):
    dev.require(type(value) is str and value.startswith(prefix), "Wrong project namespace")
    slug(value[len(prefix):])
    return URIRef(value)


def span(value):
    dev.require(type(value) is str, "Invalid source span")
    raw = base64.b64decode(value, validate=True)
    dev.require(raw and base64.b64encode(raw).decode("ascii") == value, "Noncanonical span")
    raw.decode("utf-8")
    return raw


def private_path(value, output):
    path = dev.normalized(value)
    dev.require(not path.is_relative_to(ROOT) and not ROOT.is_relative_to(path)
                and not path.is_relative_to(output) and not output.is_relative_to(path),
                "Private input overlaps Product or scratch")
    return path


class Pilot:
    @dev.lexical_source_terms()
    def __init__(self, args, output):
        dev.require(sys.platform == "win32", "Windows required")
        self.args, self.output = args, output
        self.lock = threading.Lock()
        self.failed = False
        self.server = None
        dev.hexpin(args.head, 40)
        dev.hexpin(args.tree, 40)
        dev.hexpin(args.baseline_sha256)
        self.inputs = {}
        key = os.environ.pop("PCD_LAYOUT_REVIEW_KEY", "")
        dev.require(re.fullmatch(r"[0-9a-fA-F]{64}", key) is not None, "Missing review key")
        self.review_key = bytes.fromhex(key)
        self.receipt_path = private_path(args.review_receipt, output)
        manifest_path = private_path(args.manifest, output)
        dev.require(manifest_path != self.receipt_path, "Receipt aliases manifest")
        self.manifest_digest = dev.hexpin(args.manifest_sha256)
        raw_manifest = manifest_path.read_bytes()
        dev.require(len(raw_manifest) <= MAX_PAYLOAD and dev.digest(raw_manifest) == self.manifest_digest,
                    "Manifest pin mismatch")
        self.inputs[manifest_path] = self.manifest_digest
        self.m = m = dev.decoded(raw_manifest)
        keys(m, MANIFEST_KEYS)
        dev.require(type(m["schema"]) is int and m["schema"] == 1, "Invalid manifest schema")
        dev.require(type(m["cac_run_ref"]) is str and bool(m["cac_run_ref"].strip()), "Missing CAC run ref")
        dev.require(m["source_head"] == args.head and m["source_tree"] == args.tree, "Manifest source mismatch")
        self.path_id = iri(m["path_id"], BASE + "resource/")
        self.path_graph = iri(m["path_graph_id"], BASE + "graph/paths/")
        self.graph = iri(m["layout_graph_id"], BASE + "graph/layout/")
        dev.require(str(self.graph).rsplit("/", 1)[1] == str(self.path_graph).rsplit("/", 1)[1],
                    "Native layout graph mismatch")
        dev.require(type(m["scenes"]) is list and bool(m["scenes"]), "Missing scenes")
        self.stages = {}
        for entry in m["scenes"]:
            keys(entry, {"scene_id", "stage_count"})
            name = slug(entry["scene_id"])
            count = entry["stage_count"]
            dev.require(name not in self.stages and type(count) is int and 1 <= count <= 11,
                        "Duplicate scene or invalid stage count")
            self.stages[name] = count
        self.scenes = tuple(self.stages)
        dev.require(type(m["profiles"]) is list and len(m["profiles"]) == 3
                    and all(type(p) is str for p in m["profiles"])
                    and set(m["profiles"]) == {"desktop", "tablet", "phone"}, "Invalid profiles")
        dev.require(m["operation"] in ("assign", "remove"), "Unsupported operation")
        dev.require(slug(m["scene_id"]) in self.scenes, "Unapproved mutation scene")
        self.scene = URIRef(BASE + "resource/" + m["scene_id"])
        self.item = URIRef(BASE + "resource/" + slug(m["item_id"]))
        self.edge = (self.scene, URIRef(CD + "footerItem"), self.item)
        self.old_span, self.new_span = span(m["old_span_base64"]), span(m["new_span_base64"])
        dev.require(self.old_span != self.new_span, "Unchanged source span")
        dev.hexpin(m["owner_sha256"])
        owner = m["owner"]
        dev.require(type(owner) is str and owner.startswith("ontology/dataset/")
                    and owner.endswith(".trig") and "\\" not in owner
                    and str(PurePosixPath(owner)) == owner and ".." not in PurePosixPath(owner).parts,
                    "Invalid owner path")
        dev.require(bool(args.reimport_trig) == bool(args.reimport_sha256), "Paired reimport pins required")
        self.resumed = args.reimport_trig is not None
        if self.resumed:
            candidate = private_path(args.reimport_trig, output)
            pin = dev.hexpin(args.reimport_sha256)
            dev.require(candidate != self.receipt_path and candidate != manifest_path, "Reimport aliases review inputs")
            dev.require(candidate.is_file() and dev.digest(candidate.read_bytes()) == pin, "Reimport pin mismatch")
            self.inputs[candidate] = pin
        for name in ("java", "jar", "node", "baseline"):
            path = dev.normalized(getattr(args, name))
            pin = dev.hexpin(getattr(args, name + "_sha256"))
            dev.require(path.is_file() and dev.digest(path.read_bytes()) == pin, "Input pin mismatch")
            dev.require(not path.is_relative_to(output) and path != self.receipt_path, "Input overlaps private output")
            self.inputs[path] = pin
        dev.require(args.jar_sha256 == dev.JAR_SHA256, "Unapproved Fuseki jar")
        self.recheck()
        tracked = dev.git(ROOT, "ls-tree", "-rz", "--name-only", args.head, "--", "ontology/dataset/")
        names = sorted(n.decode("utf-8") for n in tracked.split(b"\0") if n.endswith(b".trig"))
        dev.require(bool(names) and owner in names, "Owner must be tracked")
        self.paths = tuple(ROOT / name for name in names)
        for name, path in zip(names, self.paths):
            dev.normalized(str(path))
            blob = dev.git(ROOT, "show", args.head + ":" + name).decode("utf-8").replace("\r\n", "\n")
            dev.require(path.read_text(encoding="utf-8") == blob, "RDF source drift")
        self.owner = ROOT / owner
        self.original = self.owner.read_bytes()
        dev.require(dev.digest(self.original) == m["owner_sha256"], "Owner raw pin mismatch")
        self.inputs[self.owner] = m["owner_sha256"]
        # The target scene must have one physical layout author. Other scenes
        # may share the named graph across files. Inspect each physical source
        # before assembly so identical duplicated statements cannot collapse.
        owners = []
        for path in self.paths:
            source = Dataset()
            source.parse(data=path.read_bytes(), format="trig")
            if any(source.graph(self.graph).triples((self.scene, None, None))):
                owners.append(path)
        dev.require(owners == [self.owner], "Scene layout must have one tracked owner")
        baseline = rdf.assemble_dataset(trig_paths=self.paths)
        self.before = dev.canonical(baseline)
        dev.require(self.before == Path(args.baseline).read_bytes()
                    and dev.digest(self.before) == args.baseline_sha256, "Baseline mismatch")
        existing = list(baseline.quads((*self.edge, None)))
        if m["operation"] == "remove":
            dev.require(len(existing) == 1 and existing[0][3] == self.graph, "Missing or ambiguous footer edge")
        else:
            dev.require(not existing, "Footer already assigned")
        self.document(baseline)
        expected = dev.copy_dataset(baseline)
        if m["operation"] == "remove":
            expected.graph(self.graph).remove(self.edge)
        else:
            expected.graph(self.graph).add(self.edge)
        before_quads, after_quads = set(baseline.quads()), set(expected.quads())
        quad = (*self.edge, self.graph)
        dev.require((before_quads - after_quads, after_quads - before_quads) ==
                    (({quad}, set()) if m["operation"] == "remove" else (set(), {quad})),
                    "Not exactly one authorized quad")
        self.after = dev.canonical(expected)
        self.document(expected)
        self.candidate_revision(self.footer_bytes())
        verb = "DELETE" if m["operation"] == "remove" else "INSERT"
        self.update = "%s DATA { GRAPH <%s> { %s %s %s . } }" % (
            verb, self.graph, *(term.n3() for term in self.edge))
        self.current = self.before
        if self.resumed:
            allowed = self.footer_bytes()
            dev.require(candidate.read_bytes() == allowed, "Not the allowed owner export")
            self.current = self.candidate_revision(allowed)
        nq = output / "baseline.nq"
        nq.write_bytes(self.current)
        self.server = dev.Server(Path(args.java), Path(args.jar), nq, output,
                                 "draft_resume" if self.resumed else "draft_open")

    def footer_bytes(self):
        raw = self.owner.read_bytes()
        dev.require(raw == self.original and dev.digest(raw) == self.m["owner_sha256"],
                    "Original owner bytes changed")
        dev.require(raw.count(self.old_span) == 1, "Original span must be unique")
        return raw.replace(self.old_span, self.new_span, 1)

    def candidate_revision(self, raw):
        candidate = self.output / "footer-owner.trig"
        candidate.write_bytes(raw)
        paths = tuple(candidate if path == self.owner else path for path in self.paths)
        assembled = dev.canonical(rdf.assemble_dataset(trig_paths=paths))
        dev.require(assembled == self.after, "Candidate is not the precise one-quad delta")
        return assembled

    def recheck(self):
        dev.require(not self.failed, "Pilot poisoned")
        dev.identity(ROOT, self.args.head, self.args.tree)
        for path, pin in self.inputs.items():
            dev.normalized(str(path))
            dev.require(dev.digest(path.read_bytes()) == pin, "Input drift")

    def read(self, revision):
        self.recheck()
        dev.hexpin(revision)
        dataset = dev.live(self.server)
        actual = dev.canonical(dataset)
        dev.require(actual == self.current and dev.digest(actual) == revision, "Stale live revision")
        return dataset

    def document(self, dataset):
        graph = dataset.graph(self.path_graph)
        dev.require((self.path_id, RDF.type, URIRef(CD + "LearningPath")) in graph, "Missing approved path")
        reference = CoursePathReference(str(self.path_id), str(self.path_graph))
        document = compile_scene_document(dataset, reference)
        steps = list(graph.objects(self.path_id, URIRef(CD + "hasStep")))
        selected_steps = [s for s in steps if (s, URIRef(CD + "usesScene"), self.scene) in graph]
        membership = list(dataset.quads((self.scene, URIRef(CD + "hasSceneItem"), self.item, None)))
        dev.require(len(membership) == 1 and len(selected_steps) == 1
                    and self.item in scene_items_for_step(dataset, selected_steps[0], self.scene),
                    "Item not uniquely selected by approved scene")
        def unique_value(subject, predicate):
            values = list(dataset.quads((subject, URIRef(CD + predicate), None, None)))
            dev.require(len(values) == 1, "Missing or ambiguous item property")
            return values[0][2]
        dev.require(unique_value(self.item, "communicativeRole") == URIRef(CD + "StatementRole"), "Not a statement")
        types = list(dataset.quads((self.item, RDF.type, URIRef(CD + "SceneItem"), None)))
        dev.require(len(types) == 1, "Not a uniquely typed SceneItem")
        optional = list(dataset.quads((self.item, URIRef(CD + "optionalMaterial"), None, None)))
        dev.require(len(optional) <= 1 and (not optional or optional[0][2] == Literal(False)), "Optional item refused")
        # The native compiler validates role, source and footer projection. Check
        # that the item actually survives compilation as one nonoptional block.
        target = next(s for s in document["scenes"] if s["id"] == "ex:" + self.m["scene_id"] + "--scene")
        block_ids = {"ex:" + self.m["item_id"] + "--block",
                     "ex:" + self.m["scene_id"] + "--ex:" + self.m["item_id"] + "--block"}
        blocks = [b for b in target["blocks"] if b["id"] in block_ids]
        dev.require(len(blocks) == 1 and blocks[0].get("disclosure", {}).get("mode") != "optional",
                    "Statement not compiled as required block")
        for name, count in self.stages.items():
            matches = [s for s in document["scenes"] if s["id"] == "ex:" + name + "--scene"]
            dev.require(len(matches) == 1, "Missing or ambiguous allowlisted scene")
            final_step = max((b.get("disclosure", {}).get("step", 0) for b in matches[0]["blocks"]), default=0)
            # Renderer adapters may add native Reveal fragments beyond authored steps.
            # The browser and signed receipt still require the exact declared coverage.
            dev.require(count >= final_step + 1, "Manifest stage coverage omits authored steps")
        return reference, document

    def preview(self, document, scene_id):
        request = dev.packed({"scene_id": scene_id, "scene_document": document})
        dev.require(len(request) <= MAX_PAYLOAD, "Document too large")
        result = subprocess.run(
            [self.args.node, "--experimental-strip-types",
             str(ROOT / "apps/pitch/scripts/fuseki-layout-plan.mts")],
            input=request, capture_output=True, timeout=60, cwd=ROOT, check=False)
        dev.require(result.returncode == 0 and len(result.stdout) <= MAX_PAYLOAD, "Native plan refused")
        value = dev.decoded(result.stdout)
        keys(value, {"scene_id", "plan"})
        dev.require(value["scene_id"] == scene_id, "Invalid plan response")
        return value["plan"]

    def review(self):
        path = private_path(self.args.review_receipt, self.output)
        dev.require(path == self.receipt_path and path.is_file(), "Missing fixed review receipt")
        raw = path.read_bytes()
        dev.require(len(raw) <= MAX_PAYLOAD, "Receipt too large")
        receipt = dev.decoded(raw)
        keys(receipt, {"review", "hmac_sha256"})
        review = receipt["review"]
        keys(review, {"schema", "manifest_sha256", "cac_run_ref", "source_head", "source_tree", "edited_revision", "cases"})
        signature = dev.hexpin(receipt["hmac_sha256"])
        expected = hmac.new(self.review_key, dev.packed(review), hashlib.sha256).hexdigest()
        dev.require(hmac.compare_digest(signature, expected), "Unauthenticated review")
        dev.require(type(review["schema"]) is int and review["schema"] == 1
                    and review["manifest_sha256"] == self.manifest_digest
                    and review["cac_run_ref"] == self.m["cac_run_ref"]
                    and review["source_head"] == self.args.head and review["source_tree"] == self.args.tree
                    and review["edited_revision"] == dev.digest(self.after), "Stale or wrong-scoped review")
        expected_cases = {(scene, profile, stage) for scene, count in self.stages.items()
                          for profile in self.m["profiles"] for stage in range(count)}
        dev.require(type(review["cases"]) is list and len(review["cases"]) == len(expected_cases), "Incomplete cases")
        seen = set()
        for case in review["cases"]:
            keys(case, {"scene_id", "profile", "stage", "no_overlap", "usable_figure"})
            dev.require(type(case["scene_id"]) is str and type(case["profile"]) is str
                        and type(case["stage"]) is int and case["no_overlap"] is True
                        and case["usable_figure"] is True, "Failed geometric evidence")
            identity = (case["scene_id"], case["profile"], case["stage"])
            dev.require(identity in expected_cases and identity not in seen, "Unexpected or duplicate case")
            seen.add(identity)
        dev.require(seen == expected_cases, "Missing cases")
        return dev.digest(raw)

    def binding(self):
        return {"cac_run_ref": self.m["cac_run_ref"], "manifest_sha256": self.manifest_digest}

    @dev.lexical_source_terms()
    def execute(self, name, args):
        with self.lock:
            dev.require(name in TOOLS and type(args) is dict
                        and set(args) == {"scene_id", "expected_revision"}, "Invalid tool arguments")
            scene_id = args["scene_id"]
            dev.require(type(scene_id) is str and scene_id in self.scenes, "Scene refused")
            dataset = self.read(args["expected_revision"])
            if name == "export_footer":
                dev.require(not self.resumed and scene_id == self.m["scene_id"]
                            and self.server.label == "draft_open" and self.server.updates == 1
                            and self.current == self.after, "Export requires original edited session")
                receipt_digest = self.review()
                raw = self.footer_bytes()
                canonical = self.candidate_revision(raw)
                dataset = self.read(args["expected_revision"])
                dev.require(dev.canonical(dataset) == canonical == self.after,
                            "Export differs from live one-quad edit")
                result = {
                    "schema": 1, **self.binding(), "scene_id": scene_id,
                    "revision": dev.digest(self.current), "review_receipt_sha256": receipt_digest,
                    "owner": self.owner.relative_to(ROOT).as_posix(),
                    "sha256": dev.digest(raw), "trig_base64": base64.b64encode(raw).decode("ascii"),
                }
                dev.require(len(dev.packed(result)) <= MAX_PAYLOAD, "Result too large")
                self.read(result["revision"])
                dev.require(self.review() == receipt_digest, "Review changed during export")
                return result
            mutation = name in ("set_footer", "remove_footer")
            if mutation:
                dev.require(not self.resumed, "Reimport is read-only")
                dev.require(name != "remove_footer" or self.m["operation"] == "remove", "Legacy tool only removes")
                dev.require(scene_id == self.m["scene_id"] and self.current == self.before
                            and self.server.updates == 0, "Mutation already used or wrong scene")
                dataset = self.read(args["expected_revision"])
                try:
                    self.server.post(self.update, update=True)
                    dataset = dev.live(self.server)
                    dev.require(dev.canonical(dataset) == self.after, "Unexpected full dataset delta")
                    self.current = self.after
                except BaseException:
                    self.failed = True
                    raise
            try:
                reference, document = self.document(dataset)
                scene = next(s for s in document["scenes"] if s["id"] == "ex:" + scene_id + "--scene")
                result = {
                    "schema": 1, **self.binding(), "scene_id": scene_id,
                    "revision": dev.digest(self.current),
                    "source": {"head": self.args.head, "tree": self.args.tree,
                               "path_id": reference.path_id, "path_graph_id": reference.path_graph_id,
                               "layout_graph_id": str(self.graph)}, "scene": scene,
                }
                if name == "scene_context":
                    result["scripts"] = compile_thematic_scripts(
                        dataset, [document], [scene_document_binding(reference, document)])
                else:
                    result["scene_document"] = document
                    result["plan"] = self.preview(document, scene_id)
                if mutation:
                    result["mutation"] = {"operation": self.m["operation"], "changed_quads": 1,
                                          "before_revision": self.args.baseline_sha256}
                self.read(result["revision"])
                dev.require(len(dev.packed(result)) <= MAX_PAYLOAD, "Result too large")
                return result
            except BaseException:
                if mutation:
                    self.failed = True
                raise


async def serve(pilot):
    from mcp.server.lowlevel import Server as MCPServer
    from mcp.server.stdio import stdio_server
    from mcp import types

    schema = {"type": "object", "properties": {
        "scene_id": {"type": "string", "enum": list(pilot.scenes)},
        "expected_revision": {"type": "string", "pattern": "^[0-9a-f]{64}$"},
    }, "required": ["scene_id", "expected_revision"], "additionalProperties": False}

    async def list_tools(_ctx, _params):
        try:
            pilot.recheck()
            return types.ListToolsResult(tools=[types.Tool(
                name=name, description="Local manifest-bound " + name, inputSchema=schema)
                for name in TOOLS if not pilot.resumed or name in ("scene_context", "layout_preview")])
        except Exception:
            return types.ListToolsResult(tools=[])

    async def call_tool(_ctx, params):
        try:
            result = pilot.execute(params.name, params.arguments)
            return types.CallToolResult(isError=False, content=[types.TextContent(
                type="text", text=dev.packed(result).decode("utf-8"))])
        except Exception:
            return types.CallToolResult(isError=True, content=[types.TextContent(
                type="text", text=dev.packed({"status": "refused", **pilot.binding()}).decode("utf-8"))])

    app = MCPServer("doe-i-fuseki-layout-pilot", on_list_tools=list_tools, on_call_tool=call_tool)
    async with stdio_server() as (reader, writer):
        await app.run(reader, writer, app.create_initialization_options())


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    for name in ("head", "tree", "java", "java-sha256", "jar", "jar-sha256",
                 "node", "node-sha256", "baseline", "baseline-sha256",
                 "manifest", "manifest-sha256", "review-receipt"):
        parser.add_argument("--" + name, required=True)
    parser.add_argument("--reimport-trig", help="Operator-authorized normalized external owner export")
    parser.add_argument("--reimport-sha256", help="Exact exported owner byte SHA-256 (paired pin)")
    args = parser.parse_args()
    pilot = None
    try:
        with tempfile.TemporaryDirectory(prefix="doe-i-layout-") as directory:
            output = dev.normalized(str(Path(directory).resolve()))
            dev.require(not output.is_relative_to(ROOT) and not ROOT.is_relative_to(output), "Scratch overlaps Product")
            try:
                pilot = Pilot(args, output)
                pilot.server.start()
                pilot.read(dev.digest(pilot.current))
                asyncio.run(serve(pilot))
            finally:
                if pilot is not None and pilot.server is not None:
                    pilot.server.stop()
    except Exception:
        print("DOE I pilot refused; inspect trusted startup pins/environment.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
