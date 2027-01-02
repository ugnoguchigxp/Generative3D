"""The great temple of Abu Simbel as those who came in 1828 found it (`sandgate`): the front of it cut out of the rock, buried in
sand up to the laps of its four kings of stone, and of its door no more to be seen than a gap at the foot, that one can only
creep through; and a candle to go in with (`handcandle`). The temple is smaller than it is, and without what is written on it. The ground it stands on is the top of that sand."""
import math

from mathutils import Matrix

import kit
from kit import Part, ball, block, boxy, lathe, tube
from maternity import again, flame
from pendulums import done
from signs import flat

kit.STUFFS.update({"night": ((0.10, 0.09, 0.09), 0.0), "glow-lit": ((1.0, 0.83, 0.50), 0.0)})
WIDE, HIGH = 8.6, 5.3
#   the gap that is left of the door
GAP, UP = 0.96, 0.60


def king(part):
    """From his lap up; he looks at those who come."""
    part.add(*boxy([(0, 1.24, 0.92), (0.42, 1.10, 0.80), (1.10, 1.30, 0.70), (1.36, 1.22, 0.60), (1.50, 0.62, 0.44)], 0.16, 1), "rock-pale")
    for s in (-1, 1):
        part.add(*tube([(s * 0.66, 0.02, 1.26), (s * 0.72, -0.02, 0.72), (s * 0.60, -0.24, 0.24), (s * 0.44, -0.62, 0.15)], [0.17, 0.15, 0.14, 0.12], 6), "rock-pale")
        # The cloth on his head falls to his shoulders.
        part.add(*tube([(s * 0.30, 0.02, 2.36), (s * 0.44, -0.04, 1.92), (s * 0.36, -0.30, 1.38)], [0.12, 0.18, 0.10], 6), "rock")
        flat(part, [(-0.075, 0), (0, -0.024), (0.075, 0), (0, 0.032)], "rock-deep", (s * 0.135, 2.02), 1, -0.372)
    part.add(*ball(0.36, (0, -0.04, 1.96), (0.88, 0.94, 1.14), n=10, m=7), "rock-pale")
    part.add(*lathe([(0.055, 1.24), (0.075, 1.62)], 7), "rock", Matrix.Translation((0, -0.34, 0)))
    flat(part, [(-0.10, 0), (0, -0.018), (0.10, 0), (0, 0.016)], "rock-deep", (0, 1.76), 1, -0.374)
    part.add(*lathe([(0.375, 2.14), (0.40, 2.30), (0.43, 2.72)], 12, False), "rock")
    part.add(*lathe([(0.30, 2.66), (0.25, 3.04), (0.13, 3.34), (0.16, 3.46), (0.05, 3.56)], 10, False), "rock-pale")


def built():
    kit.fresh()
    still, him, ape, door = Part("still"), Part("king-0"), Part("ape-0"), Part("door")
    # The rock, and the front that was cut into it, which leans back as it goes up.
    still.add(*boxy([(0, WIDE, 1.5), (2.6, WIDE - 0.5, 1.4), (4.5, WIDE - 1.5, 1.2), (HIGH, WIDE - 3.4, 0.7)], 0.5, 3), "rock", Matrix.Translation((0, 0.75, 0)))
    # Behind it goes on as the hill that it is: from beside one sees that the temple is cut out of a mountain.
    still.add(*lathe([(1.0, 0), (0.88, 0.50), (0.56, 0.90), (0.05, 1.0)], 8, False), "rock", Matrix.Translation((0.1, 2.6, 0)) @ Matrix.Diagonal((4.2, 2.3, 5.0, 1)))
    still.add(*boxy([(0, 6.9, 0.30), (4.05, 6.3, 0.10)], 0.02, 1), "rock-pale", Matrix.Translation((0, 0.02, 0)))
    still.add(*tube([(-3.25, -0.05, 4.10), (3.25, -0.05, 4.10)], 0.13, 7), "rock-pale")
    # The row of apes that greet the sun.
    ape.add(*boxy([(4.20, 0.34, 0.20), (4.42, 0.30, 0.18), (4.60, 0.16, 0.14)], 0.05, 1), "rock-pale")
    # Over the door the god with the disc of the sun, in his niche.
    still.add(*block((0.78, 0.05, 1.42), (0, -0.115, 1.86)), "rock-deep")
    still.add(*boxy([(1.20, 0.34, 0.18), (1.55, 0.30, 0.18), (1.98, 0.46, 0.20), (2.04, 0.18, 0.16), (2.24, 0.20, 0.18)], 0.06, 2), "rock-pale", Matrix.Translation((0, -0.17, 0)))
    still.add(*ball(0.15, (0, -0.18, 2.38), (1, 0.5, 1), n=10, m=6), "rock-pale")
    # What is left of the door.
    for s in (-1, 1):
        still.add(*block((0.26, 0.34, UP + 0.02), (s * (GAP / 2 + 0.13), -0.20, UP / 2 + 0.01)), "rock-pale")
    still.add(*block((GAP + 0.70, 0.42, 0.36), (0, -0.22, UP + 0.18), 0.02), "rock-pale")
    door.add([(-GAP / 2, -0.17, 0.004), (GAP / 2, -0.17, 0.004), (GAP / 2, -0.17, UP), (-GAP / 2, -0.17, UP)], [(0, 1, 2, 3)], "night")
    door.add([(-GAP / 2, -0.36, 0.006), (GAP / 2, -0.36, 0.006), (GAP / 2, -0.17, 0.006), (-GAP / 2, -0.17, 0.006)], [(0, 1, 2, 3)], "night")
    king(him)
    # Sand lies against all of it, highest at one side, and leaves the gap.
    for x, y, a, b, h in ((3.10, -0.45, 1.19, 1.25, 1.75), (2.05, -0.95, 1.15, 1.05, 0.62), (-3.12, -0.50, 1.17, 1.20, 1.25), (-1.85, -0.95, 1.05, 0.95, 0.50), (1.10, -0.85, 0.60, 0.60, 0.28), (-1.08, -0.80, 0.56, 0.55, 0.24)):
        still.add(*lathe([(1.0, 0), (0.80, 0.16), (0.52, 0.56), (0.26, 0.88), (0.04, 1.0)], 12, False), "sand", Matrix.Translation((x, y, 0)) @ Matrix.Diagonal((a, b, h, 1)))
    made = done("sandgate", [still, him, ape], [door], far=0.6)
    at = [Matrix.Translation((x, -0.35, 0)) for x in (-2.95, -1.45, 1.45, 2.95)]
    made[1].name, made[1].matrix_world = "king-0", at[0]
    kit.told("sandgate", made + [again(f"king-{i}", made[1], it) for i, it in enumerate(at) if i] + [again(f"ape-{i}", made[2], Matrix.Translation((((i + 1) // 2) * (1 if i % 2 else -1) * 0.47, 0, 0))) for i in range(1, 13)], "sandgate")



def handcandle():
    """In a dish of brass with a ring for a finger."""
    kit.fresh()
    still, fire = Part("still"), Part("fire")
    still.add(*lathe([(0.034, 0), (0.038, 0.004), (0.054, 0.013), (0.057, 0.017), (0.052, 0.0165), (0.034, 0.008), (0.0165, 0.008), (0.0165, 0.026), (0.0135, 0.027)], 18), "brass")
    still.add(*tube([(-0.066 - 0.0135 * math.cos(a), 0, 0.022 + 0.0135 * math.sin(a)) for a in (math.tau * i / 12 for i in range(12))], 0.0030, 5, True), "brass")
    still.add(*lathe([(0.0125, 0.024), (0.0122, 0.108), (0.0095, 0.114), (0.0040, 0.111)], 12, False), "enamel-cream")
    for a, low in ((0.6, 0.074), (3.4, 0.088)):
        still.add(*tube([(0.0118 * math.cos(a), 0.0118 * math.sin(a), 0.110), (0.0132 * math.cos(a), 0.0132 * math.sin(a), 0.098), (0.0128 * math.cos(a), 0.0128 * math.sin(a), low)], 0.0028, 5), "enamel-cream")
    still.add(*tube([(0, 0, 0.110), (0.0012, 0, 0.121)], 0.0013, 4), "ink")
    fire.add(*flame(7), "glow-lit", Matrix.Translation((0, 0, 0.1125)) @ Matrix.Scale(0.62, 4))
    kit.told("handcandle", done("handcandle", [still], [fire], far=0.02, least=0.65), "handcandle")
