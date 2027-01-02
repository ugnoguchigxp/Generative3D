"""A door with an old lock on it, all rust, and the key that is in it (`rustylock`): for the tale of the letters that nobody
could read, of which one who had tried wrote that the key had been found, but that the lock was too rusty for a common arm.
src/props/modelled/signs.ts says when the key turns and the door goes open; behind it, it is light."""
import math

from mathutils import Matrix

import kit
from kit import Part, block, lathe, tube
from pendulums import done
from signs import flat

kit.STUFFS.update({"rust": ((0.50, 0.33, 0.23), 0.0), "rust-deep": ((0.33, 0.22, 0.17), 0.0), "rust-pale": ((0.62, 0.45, 0.32), 0.0)})
WIDE, HIGH = 0.92, 1.98
#   where the lock is, and what is up on it
LOCK = (0.255, 1.02)


def built():
    kit.fresh()
    still, leaf, key = Part("still"), Part("leaf"), Part("key")
    for s in (-1, 1):
        still.add(*block((0.11, 0.16, HIGH + 0.02), (s * (WIDE / 2 + 0.06), 0, HIGH / 2 + 0.01), 0.012), "walnut")
        still.add(*block((0.15, 0.44, 0.05), (s * (WIDE / 2 + 0.06), 0, 0.025)), "walnut")
    still.add(*block((WIDE + 0.23, 0.18, 0.12), (0, 0, HIGH + 0.08), 0.012), "walnut")
    # What is behind it, once it is open.
    still.add(*block((WIDE, 0.02, HIGH), (0, 0.07, HIGH / 2 + 0.02)), "lamp-pale")
    # Five planks, two irons across them.
    each = WIDE / 5
    for i in range(5):
        leaf.add(*block((each - 0.008, 0.05, HIGH - 0.03), (-WIDE / 2 + each * (i + 0.5), 0, HIGH / 2 + 0.02), 0.008), "pine" if i % 2 else "back")
    for z in (0.42, 1.60):
        leaf.add(*block((WIDE - 0.10, 0.012, 0.075), (-0.05, -0.030, z)), "rust-deep")
        for x in (-0.40, -0.16, 0.08, 0.32):
            leaf.add(*lathe([(0.016, 0), (0.010, 0.010)], 6), "rust", Matrix.Translation((x - 0.03, -0.036, z)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    # The lock: a plate with a rim, spots of rust on it, and the hole for the key.
    x, z = LOCK
    leaf.add(*block((0.25, 0.030, 0.34), (x, -0.040, z), 0.008), "rust-deep")
    leaf.add(*block((0.205, 0.014, 0.295), (x, -0.058, z), 0.006), "rust")
    face = -0.0665
    for (a, b), r, of, turned in (((-0.055, 0.095), 0.034, "rust-pale", 0.3), ((0.060, 0.070), 0.026, "rust-deep", 1.1), ((-0.066, -0.060), 0.030, "rust-deep", 2.0), ((0.050, -0.100), 0.036, "rust-pale", 0.7), ((0.004, 0.122), 0.018, "rust-deep", 0.2)):
        flat(leaf, [(r * (1 + 0.28 * math.sin(3.1 * i + turned * 5)) * math.cos(math.tau * i / 9), r * (1 + 0.28 * math.sin(3.1 * i + turned * 5)) * math.sin(math.tau * i / 9)) for i in range(9)], of, (x + a, z + b), 1, face)
    leaf.add(*lathe([(0.040, 0), (0.036, 0.007)], 14), "rust-pale", Matrix.Translation((x, -0.065, z)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    flat(leaf, [(0.013 * math.cos(a), 0.012 + 0.013 * math.sin(a)) for a in (math.tau * i / 10 for i in range(10))], "ink", (x, z), 1, -0.0735)
    flat(leaf, [(-0.008, -0.030), (0.008, -0.030), (0.005, 0.006), (-0.005, 0.006)], "ink", (x, z), 1, -0.0735)
    # The key is in it as far as its bit; its bow is a ring.
    key.add(*tube([(x, -0.070, z + 0.010), (x, -0.185, z + 0.010)], 0.0085, 8), "brass")
    key.add(*lathe([(0.0145, 0), (0.0145, 0.012)], 10), "brass", Matrix.Translation((x, -0.110, z + 0.010)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    key.add(*tube([(x, -0.223 - 0.038 * math.cos(a), z + 0.010 + 0.046 * math.sin(a)) for a in (math.tau * i / 14 for i in range(14))], 0.0085, 6, True), "brass")
    kit.told("rustylock", done("rustylock", [still, leaf, key], [], far=0.09), "rustylock")
