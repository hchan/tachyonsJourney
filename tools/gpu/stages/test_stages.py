"""Runs without torch: python3 -I -m unittest discover -s tools/gpu/stages"""
import ast
import hashlib
import json
import os
import re
import tempfile
import unittest
from pathlib import Path

import _manifest as m

HERE = Path(__file__).resolve().parent


def unnamed_new_session_calls(source):
    """Line numbers of new_session(...) calls that pass no model name."""
    bad = []
    for node in ast.walk(ast.parse(source)):
        if isinstance(node, ast.Call):
            f = node.func
            name = f.id if isinstance(f, ast.Name) else f.attr if isinstance(f, ast.Attribute) else ""
            if name == "new_session":
                named = bool(node.args) or any(k.arg == "model_name" for k in node.keywords)
                if not named:
                    bad.append(node.lineno)
    return bad


class ManifestTest(unittest.TestCase):
    def make_job(self, d):
        (Path(d) / "in").mkdir()
        (Path(d) / "out").mkdir()
        (Path(d) / "in" / "a.txt").write_bytes(b"input")
        (Path(d) / "out" / "concept.png").write_bytes(b"output")

    def test_record_fields_and_hashes(self):
        with tempfile.TemporaryDirectory() as d:
            self.make_job(d)
            rec = m.build_record(
                d, "concept", "sdxl-base-1.0", "abcdef1", "a prompt", [1, 2],
                ["in/a.txt"], ["out/concept.png"], 10.0, 12.5,
            )
            for k in ("stage", "model", "revision", "licence", "prompt", "seeds", "inputs", "outputs", "started", "finished"):
                self.assertIn(k, rec)
            self.assertEqual(rec["seeds"], [1, 2])
            self.assertEqual(rec["inputs"]["in/a.txt"], hashlib.sha256(b"input").hexdigest())
            self.assertEqual(rec["outputs"]["out/concept.png"], hashlib.sha256(b"output").hexdigest())
            self.assertEqual(rec["seconds"], 2.5)
            p = m.write_record(d, "out/concept.manifest.json", rec)
            self.assertEqual(json.loads(p.read_text())["model"], "sdxl-base-1.0")

    def test_no_absolute_paths_in_record(self):
        with tempfile.TemporaryDirectory() as d:
            self.make_job(d)
            rec = m.build_record(
                d, "concept", "sdxl-base-1.0", "abcdef1", "p", [1],
                ["in/a.txt"], ["out/concept.png"], 1.0, 2.0,
            )
            text = json.dumps(rec)
            self.assertNotIn(d, text)
            self.assertIsNone(re.search(r'"(/|[A-Za-z]:\\)', text))

    def test_paths_outside_job_folder_refused(self):
        with tempfile.TemporaryDirectory() as d:
            for bad in ("/etc/passwd", "../x", "in/../../x"):
                with self.assertRaises(m.StageError):
                    m.job_path(d, bad)

    def test_denied_models_refused(self):
        for name in ("FLUX.1-dev", "black-forest-labs/FLUX.1-dev", "Hunyuan3D-2", "briaai/RMBG-1.4", "unknown"):
            with self.assertRaises(m.StageError, msg=name):
                m.check_model(name)
        for ok in ("sdxl-base-1.0", "triposr", "rembg-u2net"):
            m.check_model(ok)


class NewSessionTest(unittest.TestCase):
    def test_checker_detects_unnamed_call(self):
        self.assertEqual(unnamed_new_session_calls("s = new_session()"), [1])
        self.assertEqual(unnamed_new_session_calls("s = rembg.new_session()"), [1])
        self.assertEqual(unnamed_new_session_calls('s = new_session("u2net")'), [])
        self.assertEqual(unnamed_new_session_calls('s = new_session(model_name="u2net")'), [])

    def test_every_stage_names_its_model(self):
        files = sorted(HERE.glob("*.py"))
        self.assertTrue(files)
        for f in files:
            if f.name == "test_stages.py":
                continue
            self.assertEqual(unnamed_new_session_calls(f.read_text(encoding="utf8")), [], f.name)

    def test_cutout_uses_u2net_by_name(self):
        self.assertIn('new_session("u2net")', (HERE / "cutout.py").read_text(encoding="utf8"))


class ConceptTest(unittest.TestCase):
    def test_defaults(self):
        import concept

        self.assertEqual(concept.DEFAULT_REVISION, "462165984030d82259a11f4367a4eed129e94a7b")
        self.assertEqual(concept.pick_revision({}), concept.DEFAULT_REVISION)
        self.assertIn("nsfw", concept.NEGATIVE)
        with self.assertRaises(m.StageError):
            concept.pick_revision({"models": [{"id": "FLUX.1-dev", "revision": "abc1234"}]})

    def test_prop_negative(self):
        import concept

        self.assertIn("face", concept.NEGATIVE_PROP)
        self.assertIn("mascot", concept.NEGATIVE_PROP)
        for term in concept.NEGATIVE.split(", "):
            self.assertIn(term, concept.NEGATIVE_PROP)
        self.assertIs(concept.pick_negative({"kind": "prop"}), concept.NEGATIVE_PROP)
        self.assertIs(concept.pick_negative({}), concept.NEGATIVE)
        self.assertIs(concept.pick_negative({"kind": "character"}), concept.NEGATIVE)

    def test_pick_init(self):
        import concept

        inputs = [{"path": "in/acorn.png"}]
        self.assertIsNone(concept.pick_init({}))
        self.assertIsNone(concept.pick_init({"inputs": inputs, "strength": 0.1}))
        with self.assertRaises(m.StageError):
            concept.pick_init({"init_image": "in/other.png", "inputs": inputs})
        with self.assertRaises(m.StageError):
            concept.pick_init({"init_image": "in/acorn.png"})
        for bad in (0.2, 1.0, "0.5", True):
            with self.assertRaises(m.StageError):
                concept.pick_init({"init_image": "in/acorn.png", "inputs": inputs, "strength": bad})
        self.assertEqual(concept.pick_init({"init_image": "in/acorn.png", "inputs": inputs}), ("in/acorn.png", 0.6))
        self.assertEqual(
            concept.pick_init({"init_image": "in/acorn.png", "inputs": inputs, "strength": 0.3}), ("in/acorn.png", 0.3)
        )

    def test_style_bible_prop_text_matches(self):
        import concept

        bible = (HERE.parents[2] / "docs" / "art" / "STYLE-BIBLE.md").read_text()
        flat = re.sub(r"\s+", " ", bible)
        self.assertIn(concept.NEGATIVE_PROP, flat)
        self.assertIn("A single [object] game prop, [colour name and hex], [shape notes], soft rounded toy-like shapes, thick simple forms, inanimate object, three-quarter view, centred, whole object in frame, plain flat light-grey background, soft toon lighting, clean flat colour regions, children's educational game art, readable silhouette", flat)


if __name__ == "__main__":
    unittest.main()
