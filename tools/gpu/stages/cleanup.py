"""Cleanup stage: headless Blender. Run as: python3 stages/cleanup.py --job job.json

Calls the ~/tj-art/bin/blender wrapper (it sets LD_LIBRARY_PATH so Cycles sees the GPU).
"""
import argparse
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _manifest as m  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
# docs/art/GPU-ART.md section 4 (mirrors tools/ci/glb-budget.ts): triangles, texture longest side.
TIERS = {
    "hero": {"triangles": 15000, "texture": 1024},
    "prop": {"triangles": 5000, "texture": 512},
    "crowd": {"triangles": 1000, "texture": 512},
}


def tier_for(name):
    """The tier comes from the file name: hero, crowd, else prop."""
    low = os.path.basename(str(name)).lower()
    if "hero" in low:
        return "hero"
    if "crowd" in low:
        return "crowd"
    return "prop"


def blender_command(blender, script, *args):
    return [blender, "-b", "-P", script, "--"] + [str(a) for a in args]


def tool_record(job_dir, stage, inputs, outputs, started, finished, extra):
    """Record for a Blender stage: no model, so no model id or licence."""
    rec = {
        "stage": stage,
        "tool": "blender",
        "inputs": {r: m.sha256_file(m.job_path(job_dir, r)) for r in inputs},
        "outputs": {r: m.sha256_file(m.job_path(job_dir, r)) for r in outputs},
        "started": started,
        "finished": finished,
        "seconds": round(finished - started, 3),
    }
    rec.update(extra)
    return rec


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", required=True)
    args = ap.parse_args(argv)
    job_file = os.path.abspath(args.job)
    job_dir = os.path.dirname(job_file)
    job = m.load_job(job_file)
    ins = [i["path"] for i in job.get("inputs", [])]
    if not ins:
        raise m.StageError("cleanup needs one mesh")
    tier = job.get("tier") or tier_for(ins[0])
    if tier not in TIERS:
        raise m.StageError("unknown tier: " + str(tier))
    budget = TIERS[tier]
    rel = "out/clean.glb"
    blender = os.path.expanduser("~/tj-art/bin/blender")
    started = m.now()
    cmd = blender_command(
        blender, os.path.join(HERE, "blender_cleanup.py"),
        m.job_path(job_dir, ins[0]), m.job_path(job_dir, rel), budget["triangles"], budget["texture"],
    )
    subprocess.run(cmd, check=True)
    finished = m.now()
    rec = tool_record(job_dir, "cleanup", ins[:1], [rel], started, finished, {"tier": tier, **budget})
    m.write_record(job_dir, "out/clean.manifest.json", rec)
    return 0


if __name__ == "__main__":
    sys.exit(main())
