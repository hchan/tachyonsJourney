"""Mac tests for the mesh, cleanup and sprites stages. No GPU, no Blender, no bpy."""
import ast
import json
import unittest
from pathlib import Path

import cleanup
import mesh
import sprites
import _manifest as m

HERE = Path(__file__).resolve().parent


def imported_names(source):
    names = set()
    for node in ast.walk(ast.parse(source)):
        if isinstance(node, ast.Import):
            names.update(a.name.split(".")[0] for a in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            names.add(node.module.split(".")[0])
    return names


class MeshTest(unittest.TestCase):
    def test_argv_has_no_remove_bg_and_mc_256(self):
        cmd = mesh.build_command("/x/run.py", "/j/in.png", "/j/out")
        self.assertIn("--no-remove-bg", cmd)
        self.assertEqual(cmd[cmd.index("--mc-resolution") + 1], "256")

    def test_pins(self):
        self.assertEqual(mesh.TRIPOSR_COMMIT, "107cefdc244c39106fa830359024f6a2f1c78871")
        self.assertEqual(mesh.MODEL_REVISION, "5b521936b01fbe1890f6f9baed0254ab6351c04a")

    def test_no_rembg_import(self):
        self.assertNotIn("rembg", imported_names((HERE / "mesh.py").read_text(encoding="utf8")))


class CleanupTest(unittest.TestCase):
    def test_tier_budgets_match_section_4(self):
        self.assertEqual(cleanup.TIERS["hero"], {"triangles": 15000, "texture": 1024})
        self.assertEqual(cleanup.TIERS["prop"], {"triangles": 5000, "texture": 512})
        self.assertEqual(cleanup.TIERS["crowd"], {"triangles": 1000, "texture": 512})

    def test_tier_from_name(self):
        self.assertEqual(cleanup.tier_for("in/molly-hero.glb"), "hero")
        self.assertEqual(cleanup.tier_for("in/dino-crowd.glb"), "crowd")
        self.assertEqual(cleanup.tier_for("in/acorn.glb"), "prop")

    def test_command_uses_wrapper_args(self):
        cmd = cleanup.blender_command("/b/blender", "s.py", "a", 5)
        self.assertEqual(cmd, ["/b/blender", "-b", "-P", "s.py", "--", "a", "5"])


class SpritesTest(unittest.TestCase):
    def test_layout_eight_frames(self):
        pos, size = sprites.atlas_layout(8)
        self.assertEqual(size, (2048, 256))
        self.assertEqual(pos[0], (0, 0))
        self.assertEqual(pos[7], (1792, 0))

    def test_layout_wraps_and_refuses_overflow(self):
        pos, size = sprites.atlas_layout(10, 256, 1024)
        self.assertEqual(size, (1024, 768))
        self.assertEqual(pos[4], (0, 256))
        with self.assertRaises(m.StageError):
            sprites.atlas_layout(17, 256, 1024)

    def test_phaser_json(self):
        j = json.loads(json.dumps(sprites.phaser_json("sprites.png", 8)))
        t = j["textures"][0]
        self.assertEqual(t["image"], "sprites.png")
        self.assertEqual([f["filename"] for f in t["frames"]][:3], ["yaw-000", "yaw-045", "yaw-090"])
        self.assertEqual(t["frames"][1]["frame"], {"x": 256, "y": 0, "w": 256, "h": 256})


class BpyTest(unittest.TestCase):
    def test_bpy_only_in_blender_scripts(self):
        for f in HERE.glob("*.py"):
            has = "bpy" in imported_names(f.read_text(encoding="utf8"))
            self.assertEqual(has, f.name.startswith("blender_"), f.name)


if __name__ == "__main__":
    unittest.main()
