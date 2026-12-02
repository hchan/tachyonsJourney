"""Cutout stage: rembg u2net background removal. Run as: python3 stages/cutout.py --job job.json"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _manifest as m  # noqa: E402

MODEL_NAME = "u2net"
SIZE = 1024


def square_centred(img, size):
    """Crop to the alpha bounding box, then centre on a transparent square canvas."""
    from PIL import Image

    box = img.getchannel("A").getbbox()
    if box:
        img = img.crop(box)
    img.thumbnail((size, size))
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(img, ((size - img.width) // 2, (size - img.height) // 2), img)
    return canvas


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", required=True)
    args = ap.parse_args(argv)
    job_file = os.path.abspath(args.job)
    job_dir = os.path.dirname(job_file)
    job = m.load_job(job_file)
    ins = [i["path"] for i in job.get("inputs", [])]
    if not ins:
        raise m.StageError("cutout needs one input image")
    revision = "unpinned"
    for mo in job.get("models", []):
        m.check_model(mo["id"])
        revision = mo["revision"]

    from PIL import Image  # heavy imports only here
    from rembg import new_session, remove

    started = m.now()
    session = new_session("u2net")
    src = Image.open(m.job_path(job_dir, ins[0])).convert("RGBA")
    cut = remove(src, session=session)
    out = square_centred(cut, SIZE)
    rel = "out/cutout.png"
    p = m.job_path(job_dir, rel)
    p.parent.mkdir(parents=True, exist_ok=True)
    out.save(p)
    finished = m.now()
    rec = m.build_record(
        job_dir, "cutout", "rembg-u2net", revision, None, job.get("seeds") or [1], ins[:1], [rel],
        started, finished, {"session": MODEL_NAME, "size": SIZE},
    )
    m.write_record(job_dir, "out/cutout.manifest.json", rec)
    return 0


if __name__ == "__main__":
    sys.exit(main())
