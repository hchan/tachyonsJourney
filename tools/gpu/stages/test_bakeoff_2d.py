"""Runs without torch or a GPU: python3 -I -m unittest discover -s tools/gpu/stages"""
import json
import tempfile
import unittest
from pathlib import Path

import _manifest as m
import bakeoff_2d as b

ROOT = Path(__file__).resolve().parents[3]
PROMPTS = ROOT / "art" / "bakeoff" / "prompts.json"


class FakeImage:
    def save(self, path):
        Path(path).write_bytes(b"png:" + str(path).encode())


class FakePipeline:
    def __init__(self, model_key):
        self.model_key = model_key
        self.calls = []
        self.closed = False

    def generate(self, prompt, negative, seed):
        self.calls.append((prompt, negative, seed))
        return FakeImage()

    def peak_vram_mb(self):
        return 4096.0 if self.model_key == "z-image-turbo" else 6144.0

    def reset_peak(self):
        pass

    def close(self):
        self.closed = True


def fake_clock():
    t = [0.0]

    def tick():
        t[0] += 1.5
        return t[0]

    return tick


class Bakeoff2dTest(unittest.TestCase):
    def run_it(self, d, prompts=None, models=None):
        made = []

        def factory(key):
            p = FakePipeline(key)
            made.append(p)
            return p

        res = b.run(d, prompts or b.load_prompts(PROMPTS), factory, models=models, clock=fake_clock())
        return res, made

    def test_models_are_the_two_candidates(self):
        self.assertEqual(set(b.MODELS), {"z-image-turbo", "flux2-klein-4b"})
        self.assertEqual(b.MODELS["z-image-turbo"]["repo"], "Tongyi-MAI/Z-Image-Turbo")
        self.assertEqual(b.MODELS["flux2-klein-4b"]["repo"], "black-forest-labs/FLUX.2-klein-4B")
        for k in b.MODELS:  # none may hit the manifest deny-list
            low = b.MODELS[k]["repo"].lower()
            self.assertFalse(any(f in low for f in m.DENIED_FRAGMENTS))
        self.assertNotIn("9b", b.MODELS["flux2-klein-4b"]["repo"].lower())

    def test_results_json_and_pngs(self):
        with tempfile.TemporaryDirectory() as d:
            prompts = b.load_prompts(PROMPTS)
            res, made = self.run_it(d)
            self.assertEqual(len(res["results"]), 2 * len(prompts))
            for r in res["results"]:
                for k in ("model", "prompt_id", "seconds", "peak_vram_mb", "output"):
                    self.assertIn(k, r)
                self.assertEqual(r["seconds"], 1.5)
                self.assertTrue((Path(d) / r["output"]).is_file())
                self.assertFalse(Path(r["output"]).is_absolute())
            ids = {(r["model"], r["prompt_id"]) for r in res["results"]}
            self.assertEqual(len(ids), 2 * len(prompts))
            on_disk = json.loads((Path(d) / "out" / "bakeoff-2d.json").read_text())
            self.assertEqual(on_disk["results"], res["results"])
            vram = {r["model"]: r["peak_vram_mb"] for r in res["results"]}
            self.assertEqual(vram, {"z-image-turbo": 4096.0, "flux2-klein-4b": 6144.0})
            self.assertTrue(all(p.closed for p in made))
            self.assertEqual(len(made), 2)

    def test_seed_and_negative_are_passed(self):
        with tempfile.TemporaryDirectory() as d:
            prompts = b.load_prompts(PROMPTS)
            _, made = self.run_it(d, models=["z-image-turbo"])
            self.assertEqual(len(made), 1)
            self.assertEqual(made[0].calls[0], (prompts[0]["prompt"], prompts[0]["negative"], prompts[0]["seed"]))

    def test_unknown_model_refused(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(m.StageError):
                self.run_it(d, models=["flux.1-dev"])

    def test_no_secrets_or_absolute_paths(self):
        with tempfile.TemporaryDirectory() as d:
            res, _ = self.run_it(d)
            self.assertNotIn(d, json.dumps(res))

    def test_main_source_imports_torch_lazily(self):
        src = (Path(__file__).parent / "bakeoff_2d.py").read_text()
        for line in src.splitlines():
            if line.startswith(("import torch", "from diffusers", "import diffusers")):
                self.fail("heavy import at module level: " + line)


if __name__ == "__main__":
    unittest.main()
