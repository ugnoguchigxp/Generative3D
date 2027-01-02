"""Builds what stands in the street of a frontier town and writes each as plain lists (make.ts packs them):
    blender -b --factory-startup --python-exit-code 1 -P build.py -- <out directory> [name...]

The tools are the megacity's (../megacity/kit.py).
"""
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "megacity"))
sys.path.insert(0, str(here))

import kit  # noqa: E402

import saddle  # noqa: E402
import wheeled  # noqa: E402
import windpump  # noqa: E402

makers = {**wheeled.makers, **windpump.makers, **saddle.makers}


def finished(mesh, planes=(), reach=0.3):
    """Shaded, and written out as lists."""
    return kit.dump(mesh, *kit.openness(mesh, planes, reach))


def build(name):
    """Near by with the pieces that stand in it over and over, and plain for far off."""
    near, about = makers[name](False)
    far, far_about = makers[name](True)
    pieces = [{
        "shape": finished(piece),
        "places": [[*place, 1.0] for place in places],
    } for piece, places in near.repeats]
    return {"near": finished(near, **about), "far": finished(far, **far_about), "pieces": pieces}


arguments = sys.argv[sys.argv.index("--") + 1:]
out = Path(arguments[0])
out.mkdir(parents=True, exist_ok=True)
for name in arguments[1:] or list(makers):
    shapes = build(name)
    (out / f"{name}.json").write_text(json.dumps(shapes))
    print(name, len(shapes["near"]["index"]) // 3, len(shapes["far"]["index"]) // 3)
