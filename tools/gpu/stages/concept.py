"""Concept stage: SDXL base text to image. Run as: python3 stages/concept.py --job job.json"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _manifest as m  # noqa: E402

DEFAULT_REVISION = "462165984030d82259a11f4367a4eed129e94a7b"
REPO = "stabilityai/stable-diffusion-xl-base-1.0"
SIZE = 1024
# Fixed negative prompt from docs/art/STYLE-BIBLE.md section 8.
NEGATIVE = (
    "photorealistic, realistic skin, gore, blood, scary, creepy, sharp teeth, claws, "
    "thin spikes, text, watermark, signature, logo, brand name, celebrity, real person, "
    "likeness of a real person, human face, extra eyes, multiple characters, cropped, "
    "busy background, film grain, lens flare, nsfw"
)
# Prop variant (docs/art/STYLE-BIBLE.md section 8): the character negative plus anti-face terms.
NEGATIVE_PROP = NEGATIVE + ", face, eyes, mouth, smile, character, mascot, cartoon creature, pedestal, stand"


def pick_negative(job):
    return NEGATIVE_PROP if job.get("kind") == "prop" else NEGATIVE


def pick_revision(job):
    for mo in job.get("models", []):
        m.check_model(mo["id"])
        if mo["id"] == "sdxl-base-1.0":
            return mo["revision"]
    return DEFAULT_REVISION


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", required=True)
    args = ap.parse_args(argv)
    job_file = os.path.abspath(args.job)
    job_dir = os.path.dirname(job_file)
    job = m.load_job(job_file)
    revision = pick_revision(job)
    seeds = job.get("seeds") or [1]
    prompt = job.get("prompt")
    negative = pick_negative(job)
    if not prompt:
        raise m.StageError("concept needs a prompt")

    import torch  # heavy imports only here
    from diffusers import StableDiffusionXLPipeline

    started = m.now()
    pipe = StableDiffusionXLPipeline.from_pretrained(
        REPO, revision=revision, torch_dtype=torch.float16, variant="fp16", use_safetensors=True
    )
    pipe.enable_model_cpu_offload()
    pipe.vae.enable_tiling()
    outs = []
    for i, seed in enumerate(seeds):
        gen = torch.Generator("cpu").manual_seed(int(seed))
        img = pipe(prompt=prompt, negative_prompt=negative, width=SIZE, height=SIZE, generator=gen).images[0]
        rel = "out/concept.png" if i == 0 else "out/concept-%d.png" % i
        p = m.job_path(job_dir, rel)
        p.parent.mkdir(parents=True, exist_ok=True)
        img.save(p)
        outs.append(rel)
    finished = m.now()
    ins = [i["path"] for i in job.get("inputs", [])]
    rec = m.build_record(
        job_dir, "concept", "sdxl-base-1.0", revision, prompt, seeds, ins, outs, started, finished,
        {"negative_prompt": negative, "size": SIZE},
    )
    m.write_record(job_dir, "out/concept.manifest.json", rec)
    return 0


if __name__ == "__main__":
    sys.exit(main())
