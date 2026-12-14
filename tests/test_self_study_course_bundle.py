from __future__ import annotations

import sys
import unittest
from pathlib import Path

from rdflib import URIRef, Dataset, Literal

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "scripts"
if str(SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SCRIPTS))

import generate_canonical_runtime as RUNTIME  # noqa: E402

EX = "https://w3id.org/project-chemie-digital/resource/"
GRAPH = "https://w3id.org/project-chemie-digital/graph/"
CD = "https://w3id.org/project-chemie-digital/ontology/"

OFFERING = f"{EX}teaching-offering-chemometrics-applied-statistics"
RANDOM_PATH = f"{EX}path-chemometrics-random-variables-lecture"
RANDOM_GRAPH = f"{GRAPH}paths/chemometrics-random-variables-lecture"
MEAN_PATH = f"{EX}path-chemometrics-mean-values-lecture"
MEAN_GRAPH = f"{GRAPH}paths/chemometrics-mean-values-lecture"
VARIANCE_PATH = f"{EX}path-chemometrics-variance-dispersion-lecture"
VARIANCE_GRAPH = f"{GRAPH}paths/chemometrics-variance-dispersion-lecture"
LEVEL4_PATH = f"{EX}path-chemometrics-level4-distribution-shape-lecture"
LEVEL4_GRAPH = f"{GRAPH}paths/chemometrics-level4-distribution-shape-lecture"


class SelfStudyCourseBundleTests(unittest.TestCase):
    def test_single_path_artifact_emits_one_exact_absolute_binding(self) -> None:
        artifact = RUNTIME.build_artifact()
        document = artifact["sceneDocuments"][0]
        self.assertEqual(
            [
                {
                    "pathId": f"{EX}path-standard-deviation",
                    "pathGraphId": f"{GRAPH}paths/standard-deviation",
                    "sceneDocumentId": document["id"],
                }
            ],
            artifact["sceneDocumentBindings"],
        )

    def test_current_chemometrics_bundle_keeps_all_units_but_compiles_only_scene_ready_paths(self) -> None:
        artifact = RUNTIME.build_offering_artifact(OFFERING, snapshot_language="en")
        self.assertEqual(1, len(artifact["teachingOfferingDocuments"]))
        document = artifact["teachingOfferingDocuments"][0]
        self.assertEqual(OFFERING, document["offering"]["id"])
        placements = {item["unitId"]: item["position"] for item in document["placements"]}
        random_position = placements[f"{EX}learning-unit-random-variables"]
        mean_position = placements[f"{EX}learning-unit-mean-values"]
        variance_position = placements[f"{EX}learning-unit-variance-dispersion"]
        level4_position = placements[f"{EX}learning-unit-quantiles-moments-shape"]
        self.assertLess(random_position, mean_position)
        self.assertLess(mean_position, variance_position)
        self.assertLess(variance_position, level4_position)
        self.assertEqual(10, mean_position - random_position)
        self.assertEqual(10, variance_position - mean_position)
        self.assertEqual(10, level4_position - variance_position)

        introduction_id = f"{EX}learning-unit-chemometrics-introduction"
        if introduction_id in placements:
            self.assertEqual(10, random_position - placements[introduction_id])

        binding_pairs = {
            (item["pathId"], item["pathGraphId"])
            for item in artifact["sceneDocumentBindings"]
        }
        self.assertIn((RANDOM_PATH, RANDOM_GRAPH), binding_pairs)
        self.assertIn((MEAN_PATH, MEAN_GRAPH), binding_pairs)
        self.assertIn((VARIANCE_PATH, VARIANCE_GRAPH), binding_pairs)
        self.assertIn((LEVEL4_PATH, LEVEL4_GRAPH), binding_pairs)
        if introduction_id in placements:
            self.assertIn(
                (
                    f"{EX}path-chemometrics-introduction",
                    f"{GRAPH}paths/chemometrics-introduction",
                ),
                binding_pairs,
            )

        self.assertIn((f"{EX}path-level5-review-complete", f"{GRAPH}paths/level5-review-complete"), binding_pairs)
        self.assertIn((f"{EX}path-level6-statistical-tests", f"{GRAPH}paths/level6-statistical-tests"), binding_pairs)
        self.assertIn((f"{EX}path-level7-anova-intro-review", f"{GRAPH}paths/level7-anova-intro-review"), binding_pairs)
        self.assertIn((f"{EX}path-level8-linear-regression", f"{GRAPH}paths/level8-linear-regression"), binding_pairs)
        level8 = next(unit for unit in document["units"] if unit["id"] == f"{EX}learning-unit-linear-regression-foundations")
        self.assertEqual([{"value": "Linear Regression · TERMIN 1", "language": "en"}], level8["labels"])
        self.assertEqual("/course-world/linear-regression.svg", level8["thumbnail"]["uri"])
        self.assertTrue(any(script["id"] == f"{EX}l8-thematic-script" for script in artifact["thematicScripts"]))
        level9_path = f"{EX}l9-path"
        level9_graph = f"{GRAPH}paths/level9-linear-regression-uncertainty"
        self.assertIn((level9_path, level9_graph), binding_pairs)
        level9 = next(unit for unit in document["units"] if unit["id"] == f"{EX}l9-unit")
        self.assertEqual([{"value": "Linear Regression II", "language": "en"}], level9["labels"])
        self.assertEqual("/course-world/regression-uncertainty.svg", level9["thumbnail"]["uri"])
        level9_binding = next(binding for binding in artifact["sceneDocumentBindings"]
                              if (binding["pathId"], binding["pathGraphId"]) == (level9_path, level9_graph))
        level9_scene_document = next(scene for scene in artifact["sceneDocuments"]
                                     if scene["id"] == level9_binding["sceneDocumentId"])
        self.assertEqual(35, len(level9_scene_document["scenes"]))
        self.assertTrue(any(script["id"] == f"{EX}l9-thematic-script"
                            and script["pathId"] == level9_path and script["pathGraphId"] == level9_graph
                            for script in artifact["thematicScripts"]))
        level10_path = f"{EX}l10-path"
        level10_graph = f"{GRAPH}paths/level10-doe-i"
        self.assertIn((level10_path, level10_graph), binding_pairs)
        level10 = next(unit for unit in document["units"] if unit["id"] == f"{EX}l10-unit")
        self.assertEqual([{"value": "Design of Experiments I", "language": "en"}], level10["labels"])
        self.assertEqual("/course-world/design-of-experiments-i.svg", level10["thumbnail"]["uri"])
        level10_binding = next(binding for binding in artifact["sceneDocumentBindings"]
                               if (binding["pathId"], binding["pathGraphId"]) == (level10_path, level10_graph))
        level10_scene_document = next(scene for scene in artifact["sceneDocuments"]
                                      if scene["id"] == level10_binding["sceneDocumentId"])
        self.assertEqual(17, len(level10_scene_document["scenes"]))
        self.assertTrue(any(script["id"] == f"{EX}l10-script"
                            and script["pathId"] == level10_path and script["pathGraphId"] == level10_graph
                            for script in artifact["thematicScripts"]))
        doe_ii_path = f"{EX}l11-path"
        doe_ii_graph = f"{GRAPH}paths/level11-doe-ii"
        self.assertIn((doe_ii_path, doe_ii_graph), binding_pairs)
        doe_ii = next(unit for unit in document["units"] if unit["id"] == f"{EX}l11-unit")
        self.assertEqual("/course-world/design-of-experiments-ii.svg", doe_ii["thumbnail"]["uri"])
        doe_ii_scenes = next(doc["scenes"] for doc in artifact["sceneDocuments"] if doc["id"] == "ex:l11-path--scene-document")
        self.assertEqual(35, len(doe_ii_scenes))
        self.assertEqual(["prose"], [block["kind"] for block in doe_ii_scenes[0]["blocks"]])
        self.assertEqual("ex:l11-scene-doe-decision-tree--scene", doe_ii_scenes[-1]["id"])
        self.assertTrue(any(script["id"] == f"{EX}l11-script"
                            and script["pathId"] == doe_ii_path and script["pathGraphId"] == doe_ii_graph
                            for script in artifact["thematicScripts"]))
        expected_renderable_count = 12 if introduction_id in placements else 11
        self.assertEqual(
            expected_renderable_count,
            len(artifact["sceneDocuments"]),
        )
        self.assertEqual(
            {
                item["sceneDocumentId"]
                for item in artifact["sceneDocumentBindings"]
            },
            {
                item["id"]
                for item in artifact["sceneDocuments"]
            },
        )

        variance_unit = next(
            unit
            for unit in document["units"]
            if unit["id"] == f"{EX}learning-unit-variance-dispersion"
        )
        self.assertEqual(
            [{"id": VARIANCE_PATH, "graphId": VARIANCE_GRAPH, "labels": [{"value": "Chemometrics Variance and Dispersion lecture path", "language": "en"}], "descriptions": []}],
            variance_unit["paths"],
        )
        level4_unit = next(
            unit for unit in document["units"]
            if unit["id"] == f"{EX}learning-unit-quantiles-moments-shape"
        )
        self.assertEqual(
            [{"id": LEVEL4_PATH, "graphId": LEVEL4_GRAPH,
              "labels": [{"value": "Quantiles & Statistical Moments", "language": "en"}],
              "descriptions": []}],
            level4_unit["paths"],
        )

    def test_scene_free_path_is_valid_but_not_renderable_and_variance_is_now_ready(self) -> None:
        dataset = Dataset()
        graph=dataset.graph(URIRef(GRAPH+'fixture-scene-free'))
        path=URIRef(EX+'fixture-scene-free');step=URIRef(EX+'fixture-step')
        graph.add((path,URIRef(CD+'hasStep'),step));graph.add((step,URIRef(CD+'position'),Literal(1)))
        self.assertFalse(RUNTIME.path_is_fully_scene_bound(dataset,RUNTIME.CoursePathReference(str(path),str(graph.identifier))))
        self.assertTrue(RUNTIME.path_is_fully_scene_bound(RUNTIME.assemble_dataset(),RUNTIME.CoursePathReference(VARIANCE_PATH,VARIANCE_GRAPH)))
        self.assertTrue(RUNTIME.path_is_fully_scene_bound(RUNTIME.assemble_dataset(),RUNTIME.CoursePathReference(LEVEL4_PATH,LEVEL4_GRAPH)))

    def test_partial_scene_binding_fails_closed(self) -> None:
        dataset = RUNTIME.assemble_dataset()
        graph = dataset.graph(URIRef(VARIANCE_GRAPH))
        active_step=next(graph.objects(URIRef(VARIANCE_PATH),URIRef(f"{CD}hasStep")))
        graph.add(
            (
                active_step,
                URIRef(f"{CD}usesScene"),
                URIRef(f"{EX}scene-partial-test"),
            )
        )
        with self.assertRaisesRegex(
            ValueError,
            "has partial or multiple scene bindings",
        ):
            RUNTIME.path_is_fully_scene_bound(
                dataset,
                RUNTIME.CoursePathReference(VARIANCE_PATH, VARIANCE_GRAPH),
            )


if __name__ == "__main__":
    unittest.main()
