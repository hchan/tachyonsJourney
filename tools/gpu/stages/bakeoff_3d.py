"""Image-to-3D bake-off: named-model cutout, then TripoSR with --no-remove-bg.

Run as: python3 stages/bakeoff_3d.py --job job.json --cutout-model birefnet-general
The job lists the 2D bake-off images under "inputs". Output: out/bakeoff3d.json with, per image, the
seconds, peak VRAM (MiB) and triangle count. Never the default BRIA RMBG-2.0 remover (paid licence):
the cutout model is always named, and TripoSR never removes the background itself.
The Mac tests use a fake runner; only RealRunner touches rembg, TripoSR or nvidia-smi (T-0202, on the PC).
"""
import argparse
import json
import os
import struct
import subprocess
import sys
import threading

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _manifest as m  # noqa: E402
import mesh  # noqa: E402

CUTOUT_MODELS = ("isnet-general-use", "birefnet-general")


def build_commands(run_py, image, cutout_png, out_dir, cutout_model):
    """Pure. Returns (cutout spec, TripoSR argv). Refuses any unnamed or unlisted cutout model."""
    if cutout_model not in CUTOUT_MODELS:
        raise m.StageError("cutout model must be one of " + ", ".join(CUTOUT_MODELS) + ": " + repr(cutout_model))
    cut = {"model": cutout_model, "input": image, "output": cutout_png}
    argv = mesh.build_command(run_py, cutout_png, out_dir)
    if "--no-remove-bg" not in argv:
        raise m.StageError("TripoSR must run with --no-remove-bg")
    return cut, argv


def glb_triangle_count(data):
    """Triangles in a GLB: indexed primitives only count their index accessor / 3."""
    if len(data) < 20 or data[:4] != b"glTF":
        raise m.StageError("not a GLB")
    length, kind = struct.unpack_from("<I4s", data, 12)
    if kind != b"JSON":
        raise m.StageError("GLB has no JSON chunk")
    doc = json.loads(data[20:20 + length].decode("utf8"))
    acc = doc.get("accessors", [])
    total = 0
    for mesh_ in doc.get("meshes", []):
        for prim in mesh_.get("primitives", []):
            if "indices" in prim:
                total += acc[prim["indices"]]["count"] // 3
            else:
                total += acc[prim["attributes"]["POSITION"]]["count"] // 3
    return total


class RealRunner:
    """Runs rembg and TripoSR for real, on the PC only. Never used by the tests."""

    def cutout(self, image, model, out):
        from PIL import Image  # heavy imports only here
        from rembg import new_session, remove

        cut = remove(Image.open(image).convert("RGBA"), session=new_session(model))
        cut.save(out)

    def mesh(self, cmd, out_glb):
        peak = [0]
        stop = threading.Event()

        def poll():
            while not stop.is_set():
                try:
                    q = subprocess.run(
                        ["nvidia-smi", "--query-gpu=memory.used", "--format=csv,noheader,nounits"],
                        capture_output=True, text=True, check=True,
                    )
                    peak[0] = max(peak[0], int(q.stdout.split()[0]))
                except (OSError, subprocess.CalledProcessError, ValueError, IndexError):
                    pass
                stop.wait(0.25)

        t = threading.Thread(target=poll, daemon=True)
        started = m.now()
        t.start()
        try:
            subprocess.run(cmd, check=True, cwd=os.path.dirname(cmd[1]))
        finally:
            stop.set()
            t.join()
        seconds = m.now() - started
        out_dir = cmd[cmd.index("--output-dir") + 1]
        produced = os.path.join(out_dir, "0", "mesh.glb")
        if not os.path.isfile(produced):
            raise m.StageError("TripoSR produced no mesh")
        os.replace(produced, out_glb)
        return seconds, peak[0]


def run(job_dir, inputs, cutout_model, run_py, runner):
    results = []
    for rel in inputs:
        src = m.job_path(job_dir, rel)
        name = src.stem
        cut_rel, glb_rel, tmp_rel = "out/%s.cutout.png" % name, "out/%s.glb" % name, "out/triposr-" + name
        cut_p, glb_p, tmp_p = (m.job_path(job_dir, r) for r in (cut_rel, glb_rel, tmp_rel))
        tmp_p.mkdir(parents=True, exist_ok=True)
        cut, argv = build_commands(run_py, str(src), str(cut_p), str(tmp_p), cutout_model)
        t0 = m.now()
        runner.cutout(cut["input"], cut["model"], cut["output"])
        cutout_seconds = m.now() - t0
        seconds, vram = runner.mesh(argv, str(glb_p))
        results.append({
            "id": name,
            "input": rel,
            "cutout": cut_rel,
            "mesh": glb_rel,
            "cutout_seconds": round(cutout_seconds, 3),
            "mesh_seconds": round(seconds, 3),
            "peak_vram_mib": vram,
            "triangles": glb_triangle_count(glb_p.read_bytes()),
        })
    report = {"cutout_model": cutout_model, "mesh_model": "triposr", "remove_bg": False, "results": results}
    m.write_record(job_dir, "out/bakeoff3d.json", report)
    return report


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", required=True)
    ap.add_argument("--cutout-model", required=True, choices=CUTOUT_MODELS)
    args = ap.parse_args(argv)
    job_file = os.path.abspath(args.job)
    job = m.load_job(job_file)
    ins = [i["path"] for i in job.get("inputs", [])]
    if not ins:
        raise m.StageError("bakeoff_3d needs at least one input image")
    run_py = os.path.expanduser("~/tj-art/TripoSR/run.py")
    run(os.path.dirname(job_file), ins, args.cutout_model, run_py, RealRunner())
    return 0


if __name__ == "__main__":
    sys.exit(main())
