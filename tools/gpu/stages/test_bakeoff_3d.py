"""Mac tests for the image-to-3D bake-off. A fake runner stands in for rembg, TripoSR and the GPU."""
import json
import struct
import tempfile
import unittest
from pathlib import Path

import bakeoff_3d as b
import _manifest as m


def make_glb(triangles):
    idx = 3 * triangles
    doc = {
        "asset": {"version": "2.0"},
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0}, "indices": 1}]}],
        "accessors": [{"count": 100}, {"count": idx}],
    }
    js = json.dumps(doc).encode()
    js += b" " * (-len(js) % 4)
    return struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js)) + struct.pack("<I4s", len(js), b"JSON") + js


class FakeRunner:
    def __init__(self):
        self.calls = []

    def cutout(self, image, model, out):
        self.calls.append(("cutout", model))
        Path(out).write_bytes(b"png")

    def mesh(self, cmd, out_glb):
        self.calls.append(("mesh", list(cmd)))
        Path(out_glb).write_bytes(make_glb(1234))
        return 3.5, 2400


class CommandTest(unittest.TestCase):
    def test_always_no_remove_bg_and_named_model(self):
        for model in b.CUTOUT_MODELS:
            cut, mesh_cmd = b.build_commands("/x/run.py", "/j/in.png", "/j/cut.png", "/j/o", model)
            self.assertIn("--no-remove-bg", mesh_cmd)
            self.assertEqual(cut["model"], model)
            self.assertIn(model, ("isnet-general-use", "birefnet-general"))

    def test_refuses_default_bria_unnamed_and_unknown(self):
        for bad in (None, "", "default", "bria-rmbg", "briaai/RMBG-2.0", "u2net-other"):
            with self.assertRaises(m.StageError):
                b.build_commands("/x/run.py", "/j/in.png", "/j/cut.png", "/j/o", bad)


class GlbTest(unittest.TestCase):
    def test_triangle_count(self):
        self.assertEqual(b.glb_triangle_count(make_glb(777)), 777)

    def test_bad_glb(self):
        with self.assertRaises(m.StageError):
            b.glb_triangle_count(b"nope")


class RunTest(unittest.TestCase):
    def test_run_records_seconds_vram_triangles(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "in").mkdir()
            (Path(d) / "in" / "a.png").write_bytes(b"x")
            r = FakeRunner()
            res = b.run(d, ["in/a.png"], "birefnet-general", "/x/run.py", r)
            self.assertEqual(r.calls[0], ("cutout", "birefnet-general"))
            self.assertIn("--no-remove-bg", r.calls[1][1])
            row = res["results"][0]
            self.assertEqual(row["triangles"], 1234)
            self.assertEqual(row["peak_vram_mib"], 2400)
            self.assertEqual(row["mesh_seconds"], 3.5)
            self.assertIn("cutout_seconds", row)
            self.assertEqual(res["cutout_model"], "birefnet-general")
            written = json.loads((Path(d) / "out" / "bakeoff3d.json").read_text())
            self.assertEqual(written["results"][0]["id"], "a")

    def test_run_refuses_escape(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(m.StageError):
                b.run(d, ["../a.png"], "isnet-general-use", "/x/run.py", FakeRunner())


if __name__ == "__main__":
    unittest.main()
