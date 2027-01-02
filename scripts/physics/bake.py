"""Run the bounded scene sent by the Bun production command, in Physika's Z-up metres."""
import json
import sys
from importlib.metadata import version
from pathlib import Path

import physika as pk


def bake(spec, folder):
    scene = pk.Scene(fps=spec["fps"])
    for item in spec["bodies"]:
        options = dict(
            position=item["position"],
            static=item["fixed"],
            mass=item["mass"],
            velocity=item["velocity"],
            material=pk.Material(friction=item["friction"], restitution=item["bounce"]),
        )
        if item["shape"] == "box":
            body = scene.box(item["id"], item["size"], **options)
        else:
            body = scene.sphere(item["id"], item["radius"], **options)
        if "pieces" in item:
            scene.fracture(body, material="concrete", count=item["pieces"], seed=7)
    take = scene.bake(folder / "scene.vsim", frames=spec["frames"], threads=2)
    take.export(folder / "motion.glb")
    return {"engine": "Physika", "version": version("physika"), "config": spec}


if __name__ == "__main__":
    root = Path(sys.argv[1])
    result = bake(json.load(sys.stdin), root)
    (root / "run.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
