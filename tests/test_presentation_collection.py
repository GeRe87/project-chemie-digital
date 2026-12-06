import sys
import unittest
import tempfile
from pathlib import Path
from unittest.mock import patch

from pyshacl import validate
from rdflib import Dataset, Graph, Literal, RDF, URIRef

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import generate_canonical_runtime as R
import presentation_collection as P
from presentation_metadata import project_title, title_fallback
from static_course_artifact import public_files

EX, CD = R.EX, R.CD
S = "https://schema.org/"
G = URIRef("https://w3id.org/project-chemie-digital/graph/presentations/talks")


class PresentationCollectionTest(unittest.TestCase):
    def setUp(self):
        self.dataset = Dataset()
        for name in ["talks.trig", "talks-vocabulary.trig", "talks-shapes.trig"]:
            self.dataset.parse(R.ROOT / "ontology/dataset" / name, format="trig")
        self.work = URIRef(EX + "talk-microplastics-ted-gc-ms")

    def build(self):
        with patch.object(R, "assemble_dataset", return_value=self.dataset):
            return P.build_collection_artifact(EX + "talks")

    def test_collection_contains_independent_talks_with_their_own_scenes(self):
        artifact = P.build_collection_artifact(EX + "talks")
        documents = {
            document["sourcePathId"]: len(document["scenes"])
            for document in artifact["sceneDocuments"]
        }
        self.assertEqual({
            "ex:path-talk-microplastics-ted-gc-ms": 29,
            "ex:path-talk-environmental-health-2026": 15,
            "ex:path-talk-eglv-forum-wissen-2026": 32,
        }, documents)
        self.assertNotIn("cogniflow-workshop", R.canonical_json(artifact).lower())

    def test_direct_cogniflow_collection_has_only_the_workshop(self):
        artifact = P.build_collection_artifact(EX + "cogniflow-vision")
        self.assertEqual(len(artifact["sceneDocuments"]), 1)
        workshop = artifact["sceneDocuments"][0]
        self.assertEqual(workshop["sourcePathId"], "ex:path-talk-cogniflow-workshop-2026")
        self.assertEqual(len(workshop["scenes"]), 22)
        title = workshop["scenes"][0]["presentationTitle"]
        self.assertEqual(title["title"], "CogniFlow: Introduction and Vision")
        self.assertEqual(title["german"]["title"], "CogniFlow: Einführung und Vision")
        self.assertEqual([author["name"] for author in title["authors"]], ["Gerrit Renner", "Ricardo Cunha"])
        self.assertEqual(len(title["logos"]), 8)
        heading, media = workshop["scenes"][1]["blocks"]
        self.assertEqual(heading["translations"]["de"], "Ein Labor, viele Datenformate")
        self.assertEqual(heading["translations"]["en"], "One lab, many data formats")
        self.assertEqual(media["mediaType"], "image/svg+xml")
        self.assertTrue(media["uri"].endswith("?stages=build"))
        self.assertIn(".D folder", media["translations"]["en"])
        plant_heading, plant_media = workshop["scenes"][2]["blocks"]
        self.assertEqual(plant_heading["translations"]["de"], "Vom Labor zur Kläranlage")
        self.assertTrue(plant_media["uri"].endswith("cogniflow-workshop-plant.svg?stages=build"))
        self.assertIn("LADS on OPC UA", plant_media["translations"]["en"])
        profiles_heading, profiles_media = workshop["scenes"][3]["blocks"]
        self.assertEqual(profiles_heading["translations"]["de"], "CogniFlow als Baukasten")
        self.assertTrue(profiles_media["uri"].endswith("cogniflow-workshop-profiles.svg?stages=build"))
        self.assertIn("Basic plus Chromatography", profiles_media["translations"]["en"])
        self.assertIn("Minimal plus Online Monitoring", profiles_media["translations"]["en"])
        workflow = [scene["blocks"] for scene in workshop["scenes"][4:8]]
        self.assertEqual([heading["translations"]["de"] for heading, _ in workflow], [
            "Eine Messung löst einen Run aus",
            "Die Pipeline wertet die Messung aus",
            "Ein Workspace, drei Ausgaben",
            "Run im Web-UI prüfen",
        ])
        self.assertIn("J-042", workflow[0][1]["translations"]["en"])
        self.assertIn("compute slot becomes free", workflow[1][1]["translations"]["en"])
        self.assertIn("local database", workflow[2][1]["translations"]["en"])
        self.assertIn("FAIR", workflow[3][1]["translations"]["en"])
        monitoring = [scene["blocks"] for scene in workshop["scenes"][8:14]]
        self.assertEqual([heading["translations"]["de"] for heading, _ in monitoring], [
            "Drei Wege zur NTS-Pipeline",
            "Module aus dem Paketmarktplatz",
            "Von der täglichen Messung zur Featuretabelle",
            "Ein rollierendes Sieben-Tage-Fenster",
            "Trends in den Intensitätsprofilen",
            "Ähnliche Features im Netzwerk erkunden",
        ])
        for (_, media), detail in zip(monitoring, ["MCP", "University of Duisburg-Essen", "EICs",
                                                  "missing historical values", "ASCA", "Spearman"]):
            self.assertTrue(media["uri"].endswith("?stages=build"))
            self.assertIn(detail, media["translations"]["en"])
        architecture = [scene["blocks"] for scene in workshop["scenes"][14:19]]
        self.assertEqual([heading["translations"]["de"] for heading, _ in architecture], [
            "Ein Kern, viele Möglichkeiten",
            "Wie aus Begriffen Wissen wird",
            "Concept Domains geben die Regeln vor",
            "Spezifikationen machen es konkret",
            "Was Partner davon haben",
        ])
        for (_, media), detail in zip(architecture, ["Semantics First", "Coupling K1", "several domains",
                                                    "data adapters", "foundation for FAIR"]):
            self.assertTrue(media["uri"].endswith("?stages=build"))
            self.assertIn(detail, media["translations"]["en"])
        roadmap_heading, roadmap = workshop["scenes"][19]["blocks"]
        self.assertEqual(roadmap_heading["translations"], {
            "de": "Von Sandcastle zu Stonecastle", "en": "From Sandcastle to Stonecastle",
        })
        self.assertTrue(roadmap["uri"].endswith("cogniflow-workshop-roadmap.svg?stages=build"))
        for project in ("Sandcastle", "Treehouse", "Stonecastle"):
            self.assertIn(project, roadmap["translations"]["en"])
        module_map_heading, module_map = workshop["scenes"][20]["blocks"]
        self.assertEqual(module_map_heading["translations"]["de"], "Cogniflow [Stonecastle] - Modulkarte")
        self.assertTrue(module_map["uri"].endswith("cogniflow-workshop-map-overview.svg?stages=build"))
        for detail in ("cf-ontology 0.1.0", "cf-runtime 0.1.17", "cf_service_mcp_server 0.1.15",
                       "cf-workspace-store 0.2.0.dev1", "Pipeline execution is in development", "is planned"):
            self.assertIn(detail, module_map["translations"]["en"])
        thanks_heading, thanks_media = workshop["scenes"][-1]["blocks"]
        self.assertEqual(thanks_heading["translations"], {"de": "Vielen Dank!", "en": "Thank you!"})
        self.assertTrue(thanks_media["uri"].endswith("cogniflow-workshop-thanks.svg?stages=build"))
        self.assertEqual([logo["label"] for logo in title["logos"] if logo.get("funder")],
                         ["Ministerium für Umwelt, Naturschutz und Verkehr des Landes Nordrhein-Westfalen"])

    def test_exact_bindings_and_title_are_semantic(self):
        before = set(self.dataset.quads((None, None, None, None)))
        artifact = self.build()
        self.assertEqual(len(artifact["sceneDocuments"]), 1)
        self.assertEqual(len(artifact["presentationCollection"]["talks"]), 1)
        binding = artifact["sceneDocumentBindings"][0]
        self.assertEqual(binding["pathGraphId"], "https://w3id.org/project-chemie-digital/graph/paths/talk-microplastics-ted-gc-ms")
        scene = artifact["sceneDocuments"][0]["scenes"][0]
        title = scene["presentationTitle"]
        self.assertEqual(title["title"], artifact["presentationCollection"]["talks"][0]["title"])
        self.assertEqual(title["authors"][0]["affiliations"][0]["lines"], ["University of Duisburg-Essen", "Faculty of Chemistry", "Instrumental Analytical Chemistry"])
        self.assertIn(title["title"], R.static_fallback(artifact))
        self.assertIn("Gerrit Renner", title_fallback(title))
        self.assertEqual(before, set(self.dataset.quads((None, None, None, None))))

    def test_unrelated_resources_do_not_leak(self):
        self.dataset.graph(URIRef(EX + "unrelated-graph")).add((URIRef(EX + "private-work"), R.SKOS.prefLabel, Literal("unrelated confidential label")))
        serialized = R.canonical_json(self.build())
        self.assertNotIn("confidential", serialized)
        self.assertNotIn("cogniflow", serialized.lower())

    def test_ambiguous_path_graph_fails_closed(self):
        self.dataset.graph(URIRef(EX + "second-path-graph")).add((URIRef(EX + "path-talk-microplastics-ted-gc-ms"), RDF.type, URIRef(CD + "LearningPath")))
        with self.assertRaisesRegex(ValueError, "exact named graph"):
            self.build()

    def test_second_talk_reuses_the_same_compiler_with_independent_exact_bindings(self):
        replacements = {URIRef(EX + old): URIRef(EX + new) for old, new in [
            ("talk-microplastics-ted-gc-ms", "future-talk"),
            ("path-talk-microplastics-ted-gc-ms", "a-future-path"),
            ("step-talk-microplastics-title", "future-step"),
            ("scene-talk-microplastics-title", "future-scene"),
            ("item-talk-microplastics-title", "future-item"),
            ("talk-microplastics-author-1", "future-author-role"),
        ]}
        for s, p, o, g in list(self.dataset.quads((None, None, None, None))):
            if "/graph/paths/" in str(g) or "/graph/scenes/" in str(g):
                target_graph = URIRef(str(g) + "-future")
            elif g == G:
                target_graph = g
            else:
                continue
            self.dataset.add((replacements.get(s, s), p, replacements.get(o, o), target_graph))
        artifact = self.build()
        self.assertEqual(len(artifact["sceneDocuments"]), 2)
        self.assertEqual(len({b["sceneDocumentId"] for b in artifact["sceneDocumentBindings"]}), 2)
        self.assertEqual([b["pathId"] for b in artifact["sceneDocumentBindings"]], sorted(b["pathId"] for b in artifact["sceneDocumentBindings"]))

    def test_optional_fields_and_multiple_authors(self):
        graph = self.dataset.graph(G)
        graph.remove((self.work, URIRef(S + "recordedAt"), None))
        graph.remove((self.work, URIRef(S + "logo"), None))
        role, person = URIRef(EX + "role-2"), URIRef(EX + "person-2")
        graph.add((self.work, URIRef(S + "author"), role))
        graph.add((role, URIRef(S + "position"), Literal(2)))
        graph.add((role, URIRef(S + "author"), person))
        graph.add((person, URIRef(S + "name"), Literal("Second author")))
        title = project_title(self.dataset, self.work)
        self.assertNotIn("event", title)
        self.assertEqual(title["logos"], [])
        self.assertEqual([a["name"] for a in title["authors"]], ["Gerrit Renner", "Second author"])
        self.assertEqual(title["authors"][1]["affiliations"], [])

    def test_affiliation_cycle_is_rejected(self):
        self.dataset.graph(G).add((URIRef(EX + "ude"), URIRef(S + "parentOrganization"), URIRef(EX + "ude-iac")))
        with self.assertRaisesRegex(ValueError, "Cyclic"):
            project_title(self.dataset, self.work)

    def check_shapes(self):
        data, shapes = Graph(), Graph()
        for s, p, o, g in self.dataset.quads((None, None, None, None)):
            (shapes if "/graph/shapes/" in str(g) else data).add((s, p, o))
        return validate(data, shacl_graph=shapes, inference="rdfs", meta_shacl=True)[0]

    def test_shapes_and_missing_title(self):
        self.assertTrue(self.check_shapes())
        self.dataset.graph(G).remove((self.work, R.SKOS.prefLabel, None))
        self.assertFalse(self.check_shapes())

    def test_shapes_reject_invalid_author_order_and_remote_logo(self):
        graph = self.dataset.graph(G)
        graph.set((URIRef(EX + "talk-microplastics-author-1"), URIRef(S + "position"), Literal(0)))
        self.assertFalse(self.check_shapes())
        graph.set((URIRef(EX + "talk-microplastics-author-1"), URIRef(S + "position"), Literal(1)))
        graph.add((URIRef(EX + "ude-logo-placeholder"), URIRef(S + "contentUrl"), Literal("https://unofficial.example/logo.svg")))
        self.assertFalse(self.check_shapes())

    def test_public_staging_excludes_unselected_presentations_and_host_configuration(self):
        with tempfile.TemporaryDirectory() as temporary:
            public = Path(temporary)
            for name in ["course-runtime/manifest.json", "course-runtime/static-course.html", "course-runtime/selected.json", "course-runtime/unrelated.json", "talks-assets/back_layer_dark.webp", "talks-media/staged.svg", "private-presentation/image.svg", "CNAME"]:
                path = public / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text("fixture", encoding="utf-8")
            (public / "course-runtime/manifest.json").write_text('{"documents":[{"runtime":"course-runtime/selected.json"}]}', encoding="utf-8")
            artifact = self.build()
            artifact["sceneDocuments"][0]["scenes"][0]["blocks"].append({
                "kind": "media-reference", "uri": "/talks-media/staged.svg?stages=build",
            })
            for scene in artifact["sceneDocuments"][0]["scenes"]:
                for logo in scene.get("presentationTitle", {}).get("logos", []):
                    for key in ("uri", "darkUri"):
                        if logo.get(key):
                            asset = public / logo[key].lstrip("/")
                            asset.parent.mkdir(parents=True, exist_ok=True)
                            asset.write_text("selected logo fixture", encoding="utf-8")
            selected = {path.relative_to(public).as_posix() for path in public_files(public, artifact)}
            self.assertIn("course-runtime/selected.json", selected)
            self.assertIn("talks-media/staged.svg", selected)
            self.assertNotIn("course-runtime/unrelated.json", selected)
            self.assertNotIn("private-presentation/image.svg", selected)
            self.assertNotIn("CNAME", selected)


if __name__ == "__main__":
    unittest.main()
