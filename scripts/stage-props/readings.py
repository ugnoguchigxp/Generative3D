"""Boards for whoever reads along in the tale of the letters that nobody could read (with ./signs.py): the two names with
slips of paper over the pictures of the second (`coveredrings`); the ring of Alexander, of which six sounds are known and three
are not (`alexring`); the place on the stone where a birthday is told of, in its pictures, in Greek and in the writing of
today (`birthlines`); and all eleven sounds with a name of today under them (`soundboard`).
The ring of Alexander is number 13 of Champollion's letter to M. Dacier (1822), the Greek is of line 46 of the stone.
src/props/modelled/signs.ts says when what is seen."""
import kit
from kit import Part
from signs import GAP, INK, KINGS, LESS, LETTERS, ON, SIGNS, U, board, flat, high_of, letter, placed, ribbon, ring, sign, told

# What else is in that ring: a bowl with a ring to hold it by, and a bolt.
SIGNS.update({
    "bowl": {"wide": 1.30, "fills": [[[0, 0.40], [0.05, 0.22], [0.18, 0.08], [0.38, 0], [0.62, 0], [0.82, 0.08], [0.95, 0.22], [1.0, 0.40]]], "lines": [{"thick": 0.07, "closed": True, "path": [[1.0, 0.32], [1.08, 0.40], [1.20, 0.38], [1.25, 0.28], [1.20, 0.18], [1.08, 0.16]]}]},
    "bolt": {"wide": 1.36, "fills": [[[0, 0.10], [1.36, 0.10], [1.36, 0.20], [0, 0.20]], [[0.52, 0], [0.61, 0], [0.61, 0.30], [0.52, 0.30]], [[0.75, 0], [0.84, 0], [0.84, 0.30], [0.75, 0.30]]]},
})
LETTERS.update({
    "N": [[(0.08, 0), (0.08, 0.94), (0.68, 0.0), (0.68, 0.94)]],
    "?": [[(0.08, 0.74), (0.20, 0.92), (0.44, 0.92), (0.56, 0.74), (0.32, 0.46), (0.32, 0.28)], [(0.32, 0.10), (0.32, 0)]],
    "Γ": [[(0.1, 0), (0.1, 0.94), (0.60, 0.94)]],
    "Θ": [LETTERS["O"][0], [(0.24, 0.5), (0.56, 0.5)]],
    "Λ": [[(0.03, 0), (0.38, 0.94), (0.73, 0)]],
    "Υ": [[(0.04, 0.94), (0.36, 0.48), (0.68, 0.94)], [(0.36, 0.5), (0.36, 0)]],
    "Β": [[(0.1, 0.5), (0.46, 0.5), (0.62, 0.38), (0.62, 0.16), (0.46, 0.06), (0.1, 0.06), (0.1, 0.94), (0.44, 0.94), (0.58, 0.82), (0.58, 0.62), (0.46, 0.5)]],
    "Σ": [[(0.62, 0.94), (0.1, 0.94), (0.40, 0.5), (0.1, 0.06), (0.64, 0.06)]],
    "Ω": [[(0.02, 0.06), (0.24, 0.06), (0.08, 0.46), (0.18, 0.82), (0.42, 0.94), (0.66, 0.82), (0.76, 0.46), (0.60, 0.06), (0.82, 0.06)]],
    "生": [[(0.28, 0.92), (0.12, 0.60)], [(0.22, 0.73), (0.86, 0.73)], [(0.52, 0.98), (0.52, 0.06)], [(0.24, 0.42), (0.80, 0.42)], [(0.06, 0.06), (0.94, 0.06)]],
    "ま": [[(0.18, 0.78), (0.82, 0.78)], [(0.22, 0.56), (0.78, 0.56)], [(0.50, 0.98), (0.50, 0.20), (0.36, 0.05), (0.18, 0.12), (0.24, 0.26), (0.50, 0.25), (0.84, 0.06)]],
    "れ": [[(0.28, 0.98), (0.28, 0)], [(0.06, 0.72), (0.38, 0.75), (0.06, 0.24)], [(0.28, 0.48), (0.54, 0.76), (0.66, 0.70), (0.62, 0.18), (0.72, 0.05), (0.94, 0.20)]],
    "た": [[(0.08, 0.76), (0.58, 0.76)], [(0.36, 0.98), (0.08, 0.04)], [(0.54, 0.50), (0.88, 0.50)], [(0.50, 0.24), (0.60, 0.07), (0.92, 0.07)]],
    "日": [[(0.22, 0.02), (0.22, 0.92), (0.78, 0.92), (0.78, 0.02)], [(0.22, 0.49), (0.78, 0.49)], [(0.22, 0.07), (0.78, 0.07)]],
})
for them, same in ("ΤT", "ΑA", "ΕE", "ΝN", "ΙI", "ΟO"):
    LETTERS[them] = LETTERS[same]


def behind(part, x, z, w, h, of, before=0):
    """What lies behind a sign, or over it."""
    flat(part, [(-0.012, -0.022), (w + 0.012, -0.022), (w + 0.012, h + 0.022), (-0.012, h + 0.022)], of, (x, z), 1, before)


def coveredrings():
    kit.fresh()
    still = Part("still")
    board(still, 2.10, 1.16, 0.72)
    drawn = Part("drawn")
    slips = {them: Part(f"slip-{them}") for them in ("5", "4", "2", "rest")}
    pairs = {it: Part(f"pair-{it}") for it in "pol"}
    x0 = -0.905
    for who, z, names, read in KINGS:
        first = who == "ptolemy"
        signs, end = placed(names, 0, U, GAP, LESS)
        if not first:
            end += GAP + 0.76 * U * 0.72
        ring(drawn, x0 - 0.055, z - 0.034, end + 0.110, U + 0.068, 0.013, INK, ON)
        for i, ((name, x, size, w), what) in enumerate(zip(signs, read)):
            x += x0
            sign(drawn, name, (x, z + (U - high_of(name) * size) / 2), size, INK, ON)
            if first:
                behind(drawn, x, z, w, U, "found", -0.003)
                letter(drawn, what, x + w / 2, z - 0.150, 0.092, INK, ON)
            else:
                letter(drawn, str(i + 1), x + w / 2, z + U + 0.054, 0.076, "said-l", ON, 0.17)
                behind(slips.get(str(i + 1), slips["rest"]), x, z, w, U, "enamel-white", ON - 0.004)
            if name in pairs:
                behind(pairs[name], x, z, w, U, f"found-{name}", -0.004)
                letter(pairs[name], what, x + w / 2, z - 0.150, 0.092, f"said-{name}", ON - 0.001)
        if not first:
            x = x0 + end - 0.76 * U * 0.72
            sign(drawn, "t", (x, z + U * 0.60), U * 0.72, INK, ON)
            sign(drawn, "egg", (x + 0.022, z + 0.004), U * 0.86, INK, ON)
    told("coveredrings", [still], [drawn, *slips.values(), *pairs.values()], 0.05)


def alexring():
    kit.fresh()
    still, drawn, known, asks, rest, whole = (Part(it) for it in ("still", "drawn", "known", "asks", "rest", "whole"))
    board(still, 2.10, 0.96, 0.84)
    size, z = 0.185, 1.30
    signs, end = placed(["a", "l", "bowl", "s", "e", "n", "d", "r", "bolt"], 0, size, 0.036, {"l": 0.82, "bowl": 0.86, "n": 0.72, "d": 0.76, "r": 0.76, "bolt": 0.76})
    x0 = -end / 2
    line = (x0 - 0.075, z - 0.040, end + 0.150, size + 0.080)
    ring(drawn, *line, 0.014, INK, ON)
    ring(whole, *line, 0.026, "glow-ring", ON - 0.003)
    for (name, x, own, w), what in zip(signs, "ALKSENTRS"):
        x += x0
        new = name in ("bowl", "n", "bolt")
        sign(drawn, name, (x, z + (size - high_of(name) * own) / 2), own, INK, ON)
        behind(rest if new else known, x, z, w, size, "found-p" if new else "found", -0.003)
        letter(rest if new else known, what, x + w / 2, z - 0.215, 0.125, "said-p" if new else INK, ON)
        if new:
            letter(asks, "?", x + w / 2, z - 0.215, 0.125, "said-l", ON)
    told("alexring", [still], [drawn, known, asks, rest, whole], 0.05)


def birthlines():
    kit.fresh()
    still, drawn, one, two, three = (Part(it) for it in ("still", "drawn", "pictures", "greek", "today"))
    board(still, 1.90, 1.16, 0.72)
    left, wide = -0.90, 1.80
    # Two strips of the stone.
    for z, h in ((1.50, 0.32), (1.13, 0.24)):
        flat(drawn, [(0, 0), (wide, 0), (wide, h), (0, h)], "granite", (left, z), 1, -0.002)
    pale = "enamel-cream"
    size = 0.19
    signs, end = placed(["n", "snake", "sun", "ms", "s", "ankh", "twist", "r", "t"], 0, size, 0.050, {"n": 0.72, "r": 0.76})
    x0 = -end / 2
    for name, x, own, w in signs:
        sign(drawn, name, (x0 + x, 1.565 + (size - high_of(name) * own) / 2), own, pale, ON)
    a, b = x0 + signs[3][1], x0 + signs[4][1] + signs[4][3]
    behind(one, a - 0.012, 1.565, b - a + 0.024, size, "said-o", -0.004)
    said, high, step = "ΤΑ ΓΕΝΕΘΛΙΑ ΤΟΥ ΒΑΣΙΛΕΩΣ", 0.082, 0.0715
    x1 = -len(said) * step / 2
    for i, it in enumerate(said):
        if it != " ":
            letter(drawn, it, x1 + (i + 0.5) * step, 1.21, high, pale, ON, 0.15)
    behind(two, x1 + 3 * step, 1.21, 8 * step, high, "said-o", -0.004)
    for i, it in enumerate("生まれた日"):
        letter(three, it, (i - 2) * 0.155, 0.83, 0.135, INK, ON, 0.085)
    told("birthlines", [still], [drawn, one, two, three], 0.05)


SOUNDS = (("p", "tT", "o", "l", "m", "i"), ("s", "k", "e", "a", "r"))


def soundboard():
    kit.fresh()
    still, drawn = Part("still"), Part("drawn")
    board(still, 2.10, 1.16, 0.72)
    size, each = 0.150, 0.330
    for row, z in zip(SOUNDS, (1.675, 1.395)):
        for i, name in enumerate(row):
            name = name[0]
            own = size * LESS.get(name, 1)
            w = SIGNS[name]["wide"] * own
            middle = (i - (len(row) - 1) / 2) * each
            x = middle - (w + 0.095) / 2
            flat(drawn, [(0, 0), (each - 0.030, 0), (each - 0.030, 0.215), (0, 0.215)], "found", (middle - each / 2 + 0.015, z - 0.032), 1, -0.002)
            sign(drawn, name, (x, z + (size - high_of(name) * own) / 2), own, INK, ON)
            letter(drawn, name.upper(), x + w + 0.066, z + 0.022, 0.105, "said-l", ON)
    # A name of today, out of those.
    big, z = 0.190, 1.045
    signs, end = placed("misaki", 0, big, 0.045, {"m": 0.80})
    x0 = -end / 2
    ring(drawn, x0 - 0.065, z - 0.040, end + 0.130, big + 0.080, 0.014, INK, ON)
    parts = []
    for i, ((name, x, own, w), it) in enumerate(zip(signs, "MISAKI")):
        x += x0
        sign(drawn, name, (x, z + (big - high_of(name) * own) / 2), own, INK, ON)
        part = Part(f"said-{i}")
        letter(part, it, x + w / 2, 0.850, 0.115, "said-l", ON)
        parts.append(part)
    told("soundboard", [still], [drawn, *parts], 0.05)
