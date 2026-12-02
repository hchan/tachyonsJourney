"""Stage record writer. Pure: standard library only, no path outside the job folder."""
import hashlib
import json
import time
from pathlib import Path

# Model ids the stages may use (mirrors ALLOWED_MODELS in tools/ci/art-job.ts).
ALLOWED_MODELS = {"sdxl-base-1.0", "triposr", "rembg-u2net"}
LICENCES = {
    "sdxl-base-1.0": "CreativeML Open RAIL++-M",
    "triposr": "MIT",
    "rembg-u2net": "Apache-2.0",
}
# Lower-case fragments of model names that are refused outright.
DENIED_FRAGMENTS = ("flux.1-dev", "flux1-dev", "flux.1_dev", "hunyuan3d", "briaai")


class StageError(Exception):
    pass


def check_model(model_id):
    low = str(model_id).lower()
    for frag in DENIED_FRAGMENTS:
        if frag in low:
            raise StageError("model is denied: " + str(model_id))
    if model_id not in ALLOWED_MODELS:
        raise StageError("model is not on the allow-list: " + str(model_id))


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def job_path(job_dir, rel):
    """Resolve rel inside job_dir; refuse absolute paths and anything that escapes."""
    root = Path(job_dir).resolve()
    if Path(rel).is_absolute() or ".." in Path(rel).parts:
        raise StageError("path outside the job folder: " + str(rel))
    p = (root / rel).resolve()
    if root != p and root not in p.parents:
        raise StageError("path outside the job folder: " + str(rel))
    return p


def load_job(job_file):
    with open(job_file, "r", encoding="utf8") as f:
        return json.load(f)


def build_record(job_dir, stage, model_id, revision, prompt, seeds, inputs, outputs, started, finished, extra=None):
    """inputs and outputs are relative paths under job_dir; each gets a sha256."""
    check_model(model_id)
    rec = {
        "stage": stage,
        "model": model_id,
        "revision": revision,
        "licence": LICENCES[model_id],
        "prompt": prompt,
        "seeds": list(seeds),
        "inputs": {r: sha256_file(job_path(job_dir, r)) for r in inputs},
        "outputs": {r: sha256_file(job_path(job_dir, r)) for r in outputs},
        "started": started,
        "finished": finished,
        "seconds": round(finished - started, 3),
    }
    if extra:
        rec.update(extra)
    return rec


def write_record(job_dir, rel, record):
    p = job_path(job_dir, rel)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(record, indent=2, sort_keys=True) + "\n", encoding="utf8")
    return p


def now():
    return time.time()
