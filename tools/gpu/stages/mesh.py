"""Mesh stage: TripoSR image to 3D. Run as: python3 stages/mesh.py --job job.json

The input is the u2net cutout, so TripoSR must not remove the background again (--no-remove-bg).
torchmcubes is a CPU shim on the PC (about 10 s). TripoSR is not vendored: it lives in ~/tj-art/TripoSR.
"""
import argparse
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _manifest as m  # noqa: E402

TRIPOSR_COMMIT = "107cefdc244c39106fa830359024f6a2f1c78871"
MODEL_REVISION = "5b521936b01fbe1890f6f9baed0254ab6351c04a"
MC_RESOLUTION = 256


def build_command(run_py, image, out_dir):
    """The TripoSR command line. Pure, so the Mac can test it."""
    return [
        sys.executable,
        run_py,
        image,
        "--no-remove-bg",
        "--mc-resolution",
        str(MC_RESOLUTION),
        "--model-save-format",
        "glb",
        "--output-dir",
        out_dir,
    ]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", required=True)
    args = ap.parse_args(argv)
    job_file = os.path.abspath(args.job)
    job_dir = os.path.dirname(job_file)
    job = m.load_job(job_file)
    ins = [i["path"] for i in job.get("inputs", [])]
    if not ins:
        raise m.StageError("mesh needs one cutout image")
    revision = MODEL_REVISION
    for mo in job.get("models", []):
        m.check_model(mo["id"])
        revision = mo["revision"]

    run_py = os.path.expanduser("~/tj-art/TripoSR/run.py")
    image = str(m.job_path(job_dir, ins[0]))
    tmp_rel = "out/triposr"
    tmp = m.job_path(job_dir, tmp_rel)
    tmp.mkdir(parents=True, exist_ok=True)

    started = m.now()
    subprocess.run(build_command(run_py, image, str(tmp)), check=True, cwd=os.path.dirname(run_py))
    produced = tmp / "0" / "mesh.glb"
    if not produced.is_file():
        raise m.StageError("TripoSR produced no mesh")
    rel = "out/mesh.glb"
    out = m.job_path(job_dir, rel)
    os.replace(produced, out)
    finished = m.now()
    rec = m.build_record(
        job_dir, "mesh", "triposr", revision, None, job.get("seeds") or [1], ins[:1], [rel],
        started, finished, {"commit": TRIPOSR_COMMIT, "mc_resolution": MC_RESOLUTION, "remove_bg": False},
    )
    m.write_record(job_dir, "out/mesh.manifest.json", rec)
    return 0


if __name__ == "__main__":
    sys.exit(main())
