"""2D bake-off: every prompt through Z-Image-Turbo and FLUX.2 klein 4B, on the PC only.

Run as: python3 stages/bakeoff_2d.py --job job.json
Optional job keys: "models" (subset of MODELS), "prompts" (path inside the job folder,
default is the repo's art/bakeoff/prompts.json). Writes out/bakeoff-2d/<model>/<id>.png
and out/bakeoff-2d.json (model, prompt id, seconds, peak VRAM). Tests use a fake pipeline.
"""
import argparse
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _manifest as m  # noqa: E402

SIZE = 1024
RESULTS = "out/bakeoff-2d.json"
DEFAULT_PROMPTS = Path(__file__).resolve().parents[3] / "art" / "bakeoff" / "prompts.json"
# Both are Apache-2.0 per docs/art/GPU-ART.md. The distilled models take no negative prompt.
MODELS = {
    "z-image-turbo": {"repo": "Tongyi-MAI/Z-Image-Turbo", "steps": 9, "guidance": 0.0},
    "flux2-klein-4b": {"repo": "black-forest-labs/FLUX.2-klein-4B", "steps": 4, "guidance": 1.0},
}


def load_prompts(path):
    with open(path, "r", encoding="utf8") as f:
        return json.load(f)


def check_models(keys):
    for k in keys:
        low = str(k).lower()
        for frag in m.DENIED_FRAGMENTS:
            if frag in low:
                raise m.StageError("model is denied: " + str(k))
        if k not in MODELS:
            raise m.StageError("model is not a bake-off candidate: " + str(k))


def run(job_dir, prompts, make_pipeline, models=None, clock=None):
    """make_pipeline(model_key) returns an object with generate(prompt, negative, seed) -> image
    (has .save), reset_peak(), peak_vram_mb() and close(). The clock is injectable for tests."""
    clock = clock or m.now
    keys = list(models) if models else list(MODELS)
    check_models(keys)
    results = []
    for key in keys:
        pipe = make_pipeline(key)
        try:
            for pr in prompts:
                rel = "out/bakeoff-2d/%s/%s.png" % (key, pr["id"])
                p = m.job_path(job_dir, rel)
                p.parent.mkdir(parents=True, exist_ok=True)
                pipe.reset_peak()
                t0 = clock()
                img = pipe.generate(pr["prompt"], pr.get("negative", ""), int(pr["seed"]))
                t1 = clock()
                img.save(p)
                results.append({
                    "model": key,
                    "repo": MODELS[key]["repo"],
                    "prompt_id": pr["id"],
                    "seed": int(pr["seed"]),
                    "seconds": round(t1 - t0, 3),
                    "peak_vram_mb": pipe.peak_vram_mb(),
                    "output": rel,
                })
        finally:
            pipe.close()
    doc = {"stage": "bakeoff-2d", "size": SIZE, "results": results}
    m.write_record(job_dir, RESULTS, doc)
    return doc


class TorchPipeline:
    """Real pipeline; heavy imports happen here, never at module level."""

    def __init__(self, key):
        import torch
        from diffusers import DiffusionPipeline

        self.torch = torch
        self.cfg = MODELS[key]
        self.pipe = DiffusionPipeline.from_pretrained(self.cfg["repo"], torch_dtype=torch.bfloat16)
        self.pipe.enable_model_cpu_offload()

    def generate(self, prompt, negative, seed):
        gen = self.torch.Generator("cpu").manual_seed(seed)
        return self.pipe(
            prompt=prompt, width=SIZE, height=SIZE, generator=gen,
            num_inference_steps=self.cfg["steps"], guidance_scale=self.cfg["guidance"],
        ).images[0]

    def reset_peak(self):
        self.torch.cuda.reset_peak_memory_stats()

    def peak_vram_mb(self):
        return round(self.torch.cuda.max_memory_allocated() / (1024 * 1024), 1)

    def close(self):
        import gc

        del self.pipe
        gc.collect()
        self.torch.cuda.empty_cache()


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", required=True)
    args = ap.parse_args(argv)
    job_file = os.path.abspath(args.job)
    job_dir = os.path.dirname(job_file)
    job = m.load_job(job_file)
    prompts_file = m.job_path(job_dir, job["prompts"]) if job.get("prompts") else DEFAULT_PROMPTS
    run(job_dir, load_prompts(prompts_file), TorchPipeline, models=job.get("models"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
