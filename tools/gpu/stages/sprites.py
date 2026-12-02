"""Sprites stage: Blender renders 8 yaw angles, this script packs a PNG atlas and a Phaser JSON.
Run as: python3 stages/sprites.py --job job.json
"""
import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _manifest as m  # noqa: E402
import cleanup as c  # noqa: E402

ANGLES = 8
FRAME = 256
ATLAS_MAX = 2048


def atlas_layout(count, frame=FRAME, atlas_max=ATLAS_MAX):
    """Grid layout: list of (x, y) top-left corners and the atlas (width, height). Raises if too big."""
    per_row = atlas_max // frame
    if per_row < 1 or count > per_row * per_row:
        raise m.StageError("frames do not fit the atlas")
    cols = min(count, per_row)
    rows = -(-count // cols)
    pos = [((i % cols) * frame, (i // cols) * frame) for i in range(count)]
    return pos, (cols * frame, rows * frame)


def phaser_json(image_name, count, frame=FRAME, atlas_max=ATLAS_MAX):
    """Phaser 'JSON array' atlas; frame i is yaw i * 360 / count degrees."""
    pos, (w, h) = atlas_layout(count, frame, atlas_max)
    frames = []
    for i, (x, y) in enumerate(pos):
        frames.append({
            "filename": "yaw-%03d" % (i * 360 // count),
            "frame": {"x": x, "y": y, "w": frame, "h": frame},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": frame, "h": frame},
            "sourceSize": {"w": frame, "h": frame},
        })
    return {"textures": [{
        "image": image_name, "format": "RGBA8888", "size": {"w": w, "h": h}, "scale": 1, "frames": frames,
    }]}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", required=True)
    args = ap.parse_args(argv)
    job_file = os.path.abspath(args.job)
    job_dir = os.path.dirname(job_file)
    job = m.load_job(job_file)
    ins = [i["path"] for i in job.get("inputs", [])]
    if not ins:
        raise m.StageError("sprites needs one GLB")
    frames_rel = "out/frames"
    frames_dir = m.job_path(job_dir, frames_rel)
    frames_dir.mkdir(parents=True, exist_ok=True)
    blender = os.path.expanduser("~/tj-art/bin/blender")
    started = m.now()
    cmd = c.blender_command(
        blender, os.path.join(c.HERE, "blender_sprites.py"), m.job_path(job_dir, ins[0]), frames_dir, ANGLES, FRAME,
    )
    subprocess.run(cmd, check=True)

    from PIL import Image  # heavy import only here

    pos, size = atlas_layout(ANGLES)
    atlas = Image.new("RGBA", size, (0, 0, 0, 0))
    for i, xy in enumerate(pos):
        atlas.paste(Image.open(frames_dir / ("yaw-%03d.png" % (i * 360 // ANGLES))).convert("RGBA"), xy)
    png_rel, json_rel = "out/sprites.png", "out/sprites.json"
    atlas.save(m.job_path(job_dir, png_rel))
    m.job_path(job_dir, json_rel).write_text(
        json.dumps(phaser_json("sprites.png", ANGLES), indent=2) + "\n", encoding="utf8"
    )
    finished = m.now()
    rec = c.tool_record(
        job_dir, "sprites", ins[:1], [png_rel, json_rel], started, finished, {"angles": ANGLES, "frame": FRAME}
    )
    m.write_record(job_dir, "out/sprites.manifest.json", rec)
    return 0


if __name__ == "__main__":
    sys.exit(main())
