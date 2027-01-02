"""What the props of the frontier town share: their colours, all of them faded by the sun, as sRGB numbers."""
from kit import Matrix, Mesh, Stuff, ink

FLOOR = ("floor",)
WOOD = ink(128, 108, 84, stuff=Stuff.WOOD)
WOOD_UP = ink(128, 108, 84, stuff=Stuff.WOOD_UP)
IRON = ink(62, 58, 55, stuff=Stuff.METAL)
ZINC = ink(146, 146, 142, stuff=Stuff.METAL)
BRASS = ink(150, 122, 78, stuff=Stuff.STEEL)
CANVAS = ink(206, 196, 172, stuff=Stuff.CLOTH)
CANVAS_IN = ink(150, 138, 114, stuff=Stuff.CLOTH)
LEATHER = ink(112, 74, 50, stuff=Stuff.PLASTIC)
LEATHER_DARK = ink(58, 46, 40, stuff=Stuff.PLASTIC)
BLUE = ink(98, 112, 116)
RED = ink(122, 72, 58)
OXBLOOD = ink(108, 60, 48)
OCHRE = ink(164, 136, 84)
BLANKET = ink(124, 116, 110, stuff=Stuff.CLOTH)


def moved(m: Mesh, by):
    """All of it goes `by` so many metres."""
    m.placed(0, Matrix.Translation(by))
    m.repeats = [(piece, [(x + by[0], y + by[1], z + by[2], *rest) for x, y, z, *rest in places])
                 for piece, places in m.repeats]
    return m
