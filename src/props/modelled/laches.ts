/** The sea fight that Laches tells of in Plato's book. Its parts are made in scripts/stage-props/laches.py. */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

/** How far behind the mark of a thing those are who stand there: what follows is beside them. */
const ROW = -0.6;
/** Where the spear hangs in the ropes of the ship that goes by: it turns about that. */
const HOOK: V = [12.6, 1.42, ROW - 0.68];
/** From the middle of whoever holds on to it, who looks to the left: where it is that goes through their hands. */
const HAND: V = [-0.12, 1.01, 0.34];
/** Where they stand at first, and where they come to. */
const [FROM, TO] = [14.9, 5.5];
const degrees = (it: number) => (it * 180) / Math.PI;
/** How the spear lies that hangs in a ship which has gone so far to the left, as a hand is there. */
function aimed(gone: number, [x, y, z]: V) {
	const off: V = [x - HOOK[0] + gone, y - HOOK[1], z - HOOK[2]];
	return {
		spin: degrees(Math.atan2(off[2], off[0])),
		turn: degrees(Math.asin(-off[1] / Math.hypot(...off))),
	};
}
/** The hands of whoever stands there, as they hold on. */
const handAt = (x: number): V => [x + HAND[0], HAND[1], ROW + HAND[2]];
/** So many metres it slips on; as much of it, and a little more, is behind the hands before that. */
const LEFT = 0.35;
/** How it lies as the last of it is in their hands; degrees that it swings to and fro once they have let go. */
const last = aimed(FROM - TO + LEFT, handAt(TO));
const SWAYS = 4;
const none = { keys: [{ at: 0, seen: false }] };
const fight = (
	ship: readonly Key[],
	spear: Omit<Played, "about" | "with">,
	/** What somebody throws there. */
	stone: Played = none,
): Plays => ({
	stone,
	around: none,
	ship: { keys: ship },
	spear: {
		about: HOOK,
		with: "ship",
		shaft: {
			butt: [HOOK[0] + 3, HOOK[1], HOOK[2]],
			head: HOOK,
			diameter: 0.038,
		},
		...spear,
	},
});
const gone = (at: number, metres: number): Key => ({ at, to: [-metres, 0, 0] });
/** Metres along the straight deck, including the run-up and braking at each end.
 * The hook stays in the rope. During the steady stride ship and runner have the same speed. */
const crossing = [
	gone(0, 0),
	gone(0.125, 0.024),
	gone(0.25, 0.122),
	gone(0.375, 0.295),
	gone(0.5, 0.543),
	gone(0.625, 0.86),
	gone(3.5, 8.534),
	gone(3.625, 8.852),
	gone(3.75, 9.101),
	gone(3.875, 9.276),
	gone(4, 9.375),
	gone(4.103, FROM - TO),
];

export const laches = {
	seafight: {
		version: 1,
		label: "すれちがう船と、鎌の付いた槍",
		means:
			"The deck of a warship with water beside it, and a transport that goes by close at hand with a spear caught in its ropes, whose other end somebody has in their hand; for `road-quarter` of `sand-road`, whose sand is its shores; people walk on it, up to eighteen metres to the right of its mark",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what goes on once it has come open: the spear is pulled at and does not come free (caught); the ship goes off to the right and draws it along, with whoever runs from `road-end-across` to `road-middle` (draws); it slips through the hand of whoever has come there (slipping); it is let go there, hangs from the ship and swings as that goes away (hangs); both are gone, and there is the deck alone (gone); or one is on that ship, in the middle of it (aboard)",
			usual: "caught",
			of: ["caught", "draws", "slipping", "hangs", "gone", "aboard"],
		},
		files: {
			caught: "seafight",
			draws: "seafight",
			slipping: "seafight",
			hangs: "seafight",
			gone: "seafight",
			aboard: "seafight",
		},
		plays: {
			caught: fight([{ at: 0 }], {
				keys: Array.from({ length: 16 }, (_, i) => {
					const { spin, turn } = aimed(0, handAt(FROM));
					return { at: i * 0.55, spin, turn: turn + (i % 2 ? 0.8 : -0.8) };
				}),
			}),
			draws: fight(crossing, {
				keys: [{ at: 0, ...aimed(0, handAt(FROM)) }],
			}),
			// (It is drawn on slowly, for the hand to be seen that cannot hold it.)
			slipping: fight(
				[0, 0.8, 4.6].map((at, i) => gone(at, FROM - TO + [0, 0, LEFT][i]!)),
				{
					keys: [0, 0.8, 2, 3.4, 4.6].map((at) => ({
						at,
						...aimed(
							FROM - TO + (LEFT * Math.max(0, at - 0.8)) / 3.8,
							handAt(TO),
						),
					})),
				},
			),
			// At zero he has let go and flinches. The stone strikes just before
			// his fingers open. The shaft starts to fall as the palms come away.
			hangs: fight(
				[gone(0, FROM - TO + LEFT), gone(12, 19)],
				// (Its end trails in the water: it would hang down but for that.)
				{
					keys: [
						{ at: -0.16, spin: last.spin, turn: last.turn - SWAYS },
						{ at: 0.34, turn: 30, way: "in" },
					],
					sways: { every: 1.9, by: SWAYS, held: true, from: 0.34 },
				},
				{
					keys: [
						{ at: -0.6, to: [-0.5, 0.9, 0.5], seen: false },
						{ at: -0.58, seen: true, way: "jump" },
						{ at: -0.4, to: [0, 0, 0], way: "in" },
						{ at: -0.28, to: [0.12, 0.11, 0.02], way: "out" },
						{ at: -0.15, to: [0.25, 0, 0.05], way: "in" },
						{ at: 0.3, to: [0.45, 0, 0.1], way: "out" },
					],
				},
			),
			gone: fight(none.keys, none),
			aboard: {
				...fight([{ at: 0, to: [-10.2, -0.385, 1.84] }], {
					keys: [{ at: 0, ...aimed(0, handAt(FROM)) }],
				}),
				around: { keys: [{ at: 0 }] },
				water: none,
				deck: none,
			},
		},
		size: [135, 5.413, 105],
		aloft: true,
	},
} as const satisfies Record<string, Model>;
