/** What came of the wire that goes round: a plate that is turned, lines that nobody sees, and what he has on his table. Shapes and places in scripts/stage-props/faraday.py. */
import type { V } from "../../algorithms/vector";
import {
	ALONE,
	ALONG,
	ARCS,
	BOXED,
	BOXED_ALONE,
	CROSSED,
	cut,
	cutAt,
	CUTS,
	DIPPED,
	DRAWS,
	flap,
	flashes,
	FOLLOWS,
	FROM_HOOK,
	goesRound,
	GROUPS,
	HEIGHTS,
	held,
	KICK,
	kicked,
	leaning,
	LINKS,
	LONG,
	MAGNET,
	marked,
	metAt,
	METER,
	MIDDLE,
	named,
	only,
	onRound,
	OPENS,
	opensOut,
	OVER,
	overAgain,
	PAGE,
	passedAt,
	PASSES,
	passing,
	pencilAt,
	REACH,
	SHEET,
	SPOT,
	swell,
	swelledAt,
	SWELLS,
	TAPS,
	turnedOver,
	turnsOn,
	WAVES,
	waves,
	WHEEL,
	wheeled,
	wheels,
} from "./faraday-moving";
import { choices, each, from, hidden, moves, sampled } from "./karakuri";
import type { Model } from "./plans";
import type { Key } from "./playing";

export const faradayLines = {
	unseenlines: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "磁石のまわりの、見えない線",
		means:
			"A dark board with a bar magnet, and lines from its one end to the other; to be looked at from straight before it; nobody can carry it",
		...choices(
			"unseenlines",
			"the lines come one by one from 0.8 seconds on, and more beyond them at 3.4 (come), or the end of a wire goes across four of them from 1.2 to 5.2 seconds, each lights up as it is cut, and the needle in the box leans over while it does so (cuts), or the wire goes along one of the lines from 1.2 to 5.2 seconds, cuts none, and the needle stays (along), or the wire stays and the magnet with its lines comes down to it from 2.4 to 4.8 seconds, and goes up again from 7 to 9.4: the needle leans over to the one side and to the other, and not between (passes), or neither goes anywhere, and there is but iron: that becomes a magnet at 1.2 seconds, its lines swell out over the wire for a second, and at 4.6 they shrink again, and all of that once more every 6.4 seconds (swells); in the corner is a 1, 2 or 3 with those that are one of three (cuts, passes, swells)",
			{
				come: {
					...each("line", HEIGHTS.length, (k) => from(0.8 + 0.5 * k)),
					...only(named("lit", HEIGHTS.length), hidden),
					beyond: from(3.4),
					...only(
						["winding", "current", "rod", "cords", "meter", "pointer"],
						hidden,
					),
					...marked(0),
				},
				cuts: {
					...marked(1),
					...only(["winding", "current"], hidden),
					...each("lit", HEIGHTS.length, (k) => {
						const high = cut[k];
						return high === undefined
							? hidden
							: from(cutAt(high), cutAt(high) + 0.45);
					}),
					...held([
						{ at: 0, x: 0, y: REACH[0] },
						{ at: CUTS.from, x: 0, y: REACH[0] },
						{ at: CUTS.till, x: 0, y: REACH[1] },
					]),
					pointer: {
						about: METER,
						keys: [
							{ at: 0, turn: 0 },
							{ at: CUTS.from, turn: 0 },
							...cut.flatMap((high): Key[] => [
								{ at: cutAt(high), turn: KICK },
								{ at: cutAt(high) + 0.4, turn: KICK - 8 },
							]),
							{ at: CUTS.till, turn: KICK - 8 },
							{ at: CUTS.till + 0.4, turn: 0, way: "in" },
						],
					},
				},
				along: {
					...marked(0),
					...only(["winding", "current"], hidden),
					...only(named("lit", HEIGHTS.length), hidden),
					...held([
						{ at: 0, x: ALONG[0][0], y: ALONG[0][1] },
						...ALONG.map(([x, y], i) => ({
							at:
								CUTS.from + ((CUTS.till - CUTS.from) * i) / (ALONG.length - 1),
							x,
							y,
						})),
					]),
				},
				passes: {
					...marked(2),
					...only(["iron", "winding", "current"], hidden),
					beyond: hidden,
					magnet: passing,
					...each("line", HEIGHTS.length, () => passing),
					...each("lit", HEIGHTS.length, (k) =>
						metAt(HEIGHTS[k]!) > PASSES.low
							? flashes(passing.keys, passedAt(HEIGHTS[k]!))
							: hidden,
					),
					...held([{ at: 0, x: 0, y: PASSES.wire }]),
					pointer: leaning([
						{
							from: passedAt(HEIGHTS[4])[0],
							till: PASSES.goes + PASSES.long,
							way: 1,
						},
						{
							from: PASSES.back + 0.2,
							till: passedAt(HEIGHTS[4])[1],
							way: -1,
						},
					]),
				},
				swells: {
					...marked(3),
					beyond: hidden,
					...only(
						["magnet", "current"],
						overAgain(from(SWELLS.comes, SWELLS.goes), SWELLS.again),
					),
					...each("line", HEIGHTS.length, () =>
						overAgain(
							{
								about: [0, MIDDLE, 0],
								keys: swell.map((key) => ({
									...key,
									seen:
										key.at >= SWELLS.comes &&
										key.at < SWELLS.goes + SWELLS.long,
								})),
							},
							SWELLS.again,
						),
					),
					...each("lit", HEIGHTS.length, (k) =>
						HEIGHTS[k]! > -SWELLS.wire
							? overAgain(flashes(swell, swelledAt(HEIGHTS[k]!)), SWELLS.again)
							: hidden,
					),
					...held([{ at: 0, x: 0, y: SWELLS.wire }]),
					pointer: overAgain(
						leaning([
							{
								from: swelledAt(HEIGHTS[4])[0],
								till: SWELLS.comes + SWELLS.long,
								way: 1,
							},
							{
								from: SWELLS.goes + 0.2,
								till: swelledAt(HEIGHTS[4])[1],
								way: -1,
							},
						]),
						SWELLS.again,
					),
				},
			},
		),
		straight: 0,
		size: [3.6, 1.68, 0.43],
	},
	wheelhouse: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "水車と、窓の明かり",
		means:
			"Water falls on a wheel from 0.6 seconds on, that turns a magnet between two coils of wire, and from 2.6 on there is light in the windows of a house; nobody can carry it",
		plays: {
			"": {
				falls: from(0.6),
				wheel: { about: WHEEL, keys: wheels(3) },
				magnet: { about: MAGNET, keys: wheels(1.5) },
				live: from(2.6),
				lamp: from(2.6),
			},
		},
		straight: 0.6,
		size: [3.7, 1.52, 1.2],
	},
	irondust: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "鉄の粉の絵",
		means:
			"A sheet of paper on a bar magnet, seen from above, on which there is iron dust; to be looked at from straight before it; nobody can carry it",
		...choices(
			"irondust",
			"dust comes on it from 0.6 to 1.8 seconds and lies anyhow, and from 3 to 5.4 it lies in lines from the one end of the magnet to the other (strews), or it lies so, a sheet with gum on it is laid over that at 1.8 seconds, and from 3 to 4.4 that is taken up and turned over, with the lines on it (sticks)",
			{
				strews: {
					...each("loose", GROUPS, (k) =>
						from(0.6 + 0.3 * k, 3 + 0.55 * k + 0.05),
					),
					...each("lined", GROUPS, (k) => from(3 + 0.55 * k)),
					gummed: hidden,
				},
				sticks: {
					...only(named("loose", GROUPS), hidden),
					gummed: {
						about: SHEET,
						keys: [
							{ at: 0, to: [0, 2.2, 0.3], seen: false },
							{ at: 0.8, seen: true },
							{ at: 1.5, to: [0, 0, 0.3], way: "out" },
							{ at: 1.8, to: [0, 0, 0] },
							...turnedOver(0),
						],
					},
					// (What was on the paper is, once that has turned its back, on the sheet.)
					...only(named("lined", GROUPS), {
						about: SHEET,
						keys: [
							{ at: 0 },
							{ at: 1.8 },
							{ at: 1.8, seen: false },
							...turnedOver(-180, 0.05).map((key) => ({
								...key,
								seen: key.at >= OVER.from + OVER.long / 2,
							})),
						],
					}),
				},
			},
		),
		straight: 0,
		size: [3.5, 1.96, 0.23],
	},
	drawnround: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "まると矢印をかく鉛筆",
		means:
			"The board with paper of `drawnbook`: a pencil draws a round about a red dot from 1.2 to 3.6 seconds, and arrows on it till 5; to be looked at from straight before it; nobody can carry it",
		can: ["comeOpen"],
		plays: {
			"": {
				dot: from(0.6),
				...each("arc", ARCS.length, (k) => {
					const long = ARCS[k]!;
					const at = (degrees: number) =>
						DRAWS.from + (DRAWS.long * degrees) / 360;
					return k
						? {
								about: PAGE,
								keys: [
									{ at: 0, turn: -long, seen: false },
									{ at: at(long), turn: -long, seen: true },
									{ at: at(2 * long), turn: 0 },
								],
							}
						: from(at(long));
				}),
				...each("way", 4, (k) => from(4 + 0.35 * k)),
				pencil: {
					keys: [
						{ at: 0, to: pencilAt(0.5, 1.2) },
						{ at: 0.5, to: pencilAt(0, 0.98) },
						{ at: 0.8, to: pencilAt(0, 0.98) },
						...sampled(DRAWS.from, DRAWS.long, 48, (much) => ({
							to: onRound(360 * much),
						})),
						...Array.from({ length: 4 }, (_, k) => ({
							at: 4 + 0.35 * k,
							to: onRound(45 + 90 * k),
						})),
						{ at: 5.7, to: pencilAt(1.15, 0.4) },
					],
				},
			},
		},
		straight: 0.2,
		size: [3.4, 1.86, 0.81],
	},
	linestosigns: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "絵の線と、式の記号",
		means:
			"Two sheets side by side: on the left the lines round a magnet, on the right signs such as are used in mathematics; to be looked at from straight before them; nobody can carry it",
		...choices(
			"linestosigns",
			`the right one is empty, and from 0.8 to 5 seconds the lines go over to it one by one and are four rows of signs there (crosses), or these are there with nothing on the left, a fifth row comes at 0.8 seconds, waves go out from the signs from ${WAVES.from} on, a telephone comes to where they go at ${WAVES.phone}, and at ${WAVES.lit} there is light on it (goes-out), or the lines stay on the left, and from 0.8 to 2.9 seconds four rows of signs come on the right (beside)`,
			{
				crosses: {
					...each("curve", 5, (k) => ({
						about: [-1, 0.96, 0] as V,
						keys: [
							{ at: 0.8 + 0.8 * k },
							{
								at: 1.7 + 0.8 * k,
								to: [1.9, 0.52 - 0.26 * Math.min(k, 3), 0.12] as V,
								size: 0.3,
								way: "in" as const,
							},
							{ at: 1.7 + 0.8 * k, seen: false },
						],
					})),
					...each("row", 4, (k) => from(1.7 + 0.8 * (k < 3 ? k : 4))),
					...only(["row-4", "phone", "screen", ...named("wave", 5)], hidden),
				},
				beside: {
					...each("row", 4, (k) => from(0.8 + 0.7 * k)),
					...only(["row-4", "phone", "screen", ...named("wave", 5)], hidden),
				},
				"goes-out": {
					...only(["left", ...named("curve", 5)], hidden),
					"row-4": from(0.8),
					...each("wave", 5, (k) => waves(WAVES.from, k)),
					phone: from(WAVES.phone),
					screen: from(WAVES.lit),
				},
			},
		),
		straight: 0.15,
		size: [3.9, 1.77, 0.71],
	},
	hometray: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "家でまく、鉄の粉",
		means:
			"A tray with a bar magnet in a bag; a sheet of paper is laid on that at 1 second, and a small pot goes over it from 1.7 to 3.7; what falls from that lies anyhow, till the paper is tapped with a small stick, four times from 4.7 on: then more and more of it lies in lines; nobody can carry it",
		plays: {
			"": {
				paper: {
					keys: [
						{ at: 0, to: [0, 1.1, 0], seen: false },
						{ at: 0.2, seen: true },
						{ at: 1, to: [0, 0, 0], way: "out" },
						...TAPS.flatMap((at): Key[] => [
							{ at },
							{ at: at + 0.06, to: [0, 0.018, 0] },
							{ at: at + 0.16, to: [0, 0, 0] },
						]),
					],
				},
				...each("loose", 4, (k) => ({
					with: "paper",
					...from(1.9 + 0.5 * k, TAPS[k]! + 0.08),
				})),
				...each("lined", 4, (k) => ({
					with: "paper",
					...from(TAPS[k]! + 0.08),
				})),
				stick: {
					keys: [
						{ at: 0, to: [0.5, 0.5, 0.1], seen: false },
						{ at: TAPS[0] - 0.9, seen: true },
						{ at: TAPS[0] - 0.3, to: [0, 0.12, 0], way: "soft" },
						...TAPS.flatMap((at): Key[] => [
							{ at: at - 0.12, to: [0, 0.12, 0] },
							{ at, to: [0, 0, 0], way: "in" },
							{ at: at + 0.2, to: [0, 0.12, 0], way: "out" },
						]),
						{ at: TAPS[3] + 0.9, to: [0.5, 0.5, 0.1], way: "in" },
						{ at: TAPS[3] + 0.9, seen: false },
					],
				},
				pot: {
					keys: [
						{ at: 0, to: [1.3, 0.35, 0], seen: false },
						{ at: 1.1, seen: true },
						{ at: 1.7, to: [0.6, 0, 0.1] },
						{ at: 2.2, to: [-0.6, 0, -0.1] },
						{ at: 2.7, to: [0.7, 0, -0.3] },
						{ at: 3.2, to: [-0.7, 0, 0.3] },
						{ at: 3.7, to: [0.9, 0, 0.1] },
						{ at: 4.2, to: [1.3, 0.35, 0], way: "out" },
						{ at: 4.2, seen: false },
					],
				},
			},
		},
		straight: 1.5,
		full: true,
		size: [3.19, 1.14, 1.94],
	},
	madeplain: {
		...moves,
		label: "やさしくかき直す板",
		means:
			"The dark board of `unseenlines` before there are any lines: a ring of iron opens out to be a straight bar, or one place is all that is left of a plate of copper; to be looked at from straight before it; nobody can carry it",
		...choices(
			"madeplain",
			"a ring of iron with a wire on its left and another on its right: from 1 second on the left one goes, and but one place is left of the right one, and from 1.8 to 3.2 the ring opens out to be a bar (ring), or a plate of copper turns and stops, one place at its edge shines at 1.2 seconds, by 2.9 there is nothing but that, and at 3.9 it is over a magnet (disc); in the corner is a 3 or a 1, as with `unseenlines`",
			{
				ring: {
					"no-1": hidden,
					"coil-left": {
						about: [-OPENS.ring, MIDDLE + OPENS.up, 0.05],
						keys: [
							{ at: 0, size: 1 },
							{ at: 1, size: 1 },
							{ at: 1.7, size: 0.02, way: "in" },
							{ at: 1.7, seen: false },
						],
					},
					"coil-right": {
						about: [OPENS.ring, MIDDLE + OPENS.up, 0.05],
						keys: [
							{ at: 0, size: 1, to: [0, 0, 0] },
							{ at: 1, size: 1, to: [0, 0, 0] },
							{
								at: 1.8,
								size: 0.1,
								to: [-OPENS.ring, SWELLS.wire - OPENS.up, 0.1],
							},
							{ at: 1.8, seen: false },
						],
					},
					magnet: hidden,
					plate: hidden,
					...each("link", LINKS, opensOut),
					rod: {
						keys: [
							{ at: 0, to: [0, SWELLS.wire, 0], seen: false },
							{ at: 1.7, seen: true },
						],
					},
					cords: {
						about: [0, 0.02, 0],
						keys: [
							{
								at: 0,
								size: [1, (MIDDLE - 0.02 + SWELLS.wire) / (MIDDLE - 0.02), 1],
								seen: false,
							},
							{ at: 1.7, seen: true },
						],
					},
				},
				disc: {
					"no-3": hidden,
					...each("link", LINKS, () => hidden),
					...only(["coil-left", "coil-right"], hidden),
					plate: {
						about: [SPOT[0], MIDDLE + SPOT[1], 0],
						keys: [
							...sampled(0, 1, 10, wheeled),
							{ at: ALONE.from, size: 1 },
							{ at: ALONE.till, size: 0.04, way: "in" },
							{ at: ALONE.till, seen: false },
						],
					},
					magnet: {
						about: [0, MIDDLE, 0],
						keys: [
							{ at: 0, size: [0.02, 1, 1], seen: false },
							{ at: ALONE.till, seen: true },
							{ at: ALONE.till + 0.5, size: 1, way: "out" },
						],
					},
					rod: {
						about: [0, MIDDLE, 0],
						keys: [
							{ at: 0, to: [...SPOT, 0], size: 1.8, seen: false },
							{ at: ALONE.shown, seen: true },
							{ at: ALONE.shown + 0.5, size: 1, way: "out" },
							{ at: ALONE.comes, to: [...SPOT, 0] },
							{ at: ALONE.there, to: [0, REACH[0], 0], way: "out" },
						],
					},
					cords: {
						about: [0, 0.02, 0],
						keys: [
							{
								at: 0,
								size: [1, (MIDDLE - 0.02 + REACH[0]) / (MIDDLE - 0.02), 1],
								seen: false,
							},
							{ at: ALONE.there, seen: true },
						],
					},
				},
			},
		),
		straight: 0,
		size: [3.6, 1.68, 0.43],
	},
	smallgear: {
		...moves,
		label: "机の上の実験道具",
		means:
			"What a man of science had on his table two hundred years ago, as large as it was: for a table; nobody can carry it",
		...choices(
			"smallgear",
			"a glass of quicksilver with a magnet that stands in it, and a wire that goes round that all along (wire), or a ring of iron with two wires, a cell on its left and a box on its right whose needle leans over for a moment at 1.2 seconds (ring), or a coil with a magnet in it and that box, where nothing moves (coil)",
			{
				wire: {
					...only(["ringed", "tubed", "bar", "box", "pointer"], hidden),
					around: { about: FROM_HOOK, keys: goesRound(0) },
				},
				ring: {
					...only(["glass", "tubed", "bar", "around"], hidden),
					pointer: kicked(BOXED, [{ at: 1.2, way: 1 }]),
				},
				coil: only(["glass", "ringed", "around", "cell"], hidden),
			},
		),
		size: [0.496, 0.322, 0.189],
	},
	tablebook: {
		...moves,
		label: "机の上の本",
		means: "A book on a table, as large as such books are; nobody can carry it",
		...choices(
			"tablebook",
			"paper is under it, that goes over it from the left at 0.8 seconds and from the right at 1.8, and a red string is round that at 3 (wraps), or a thick one lies open there, with writing and rounds drawn in it, and whoever sits behind it turns a leaf over every 2.4 seconds from 1 to 20.2 (read; `handle`)",
			{
				wraps: {
					...only(["thick", ...named("leaf", 3)], hidden),
					"flap-left": flap(-1, 0.8),
					"flap-right": flap(1, 1.8),
					"side-left": from(1.2),
					"side-right": from(2.2),
					string: from(3),
				},
				read: {
					...only(
						["book", "paper", "flap-left", "flap-right", "side-left"],
						hidden,
					),
					...only(["side-right", "string"], hidden),
					...each("leaf", 3, (k) => ({
						about: [0, 0.05, 0],
						// (Each goes back under the rest while another is over all of them.)
						keys: [0, 1, 2].flatMap((again): Key[] => {
							const at = 1 + 2.4 * (k + 3 * again);
							return [
								...(again
									? [{ at: at - 1.4, turn: 180 }]
									: [{ at: 0, turn: 0 }]),
								{ at: at - (again ? 1.4 : 0), turn: 0 },
								{ at, turn: 0 },
								{ at: at + 1, turn: 180, way: "soft" },
							];
						}),
					})),
				},
			},
		),
		handled: {
			read: Array.from({ length: 9 }, (_, k) => ({
				from: 1 + 2.4 * k,
				to: 1.9 + 2.4 * k,
				at: [-0.185, 0.0575, -0.06] as V,
				part: `leaf-${k % 3}`,
			})),
		},
		size: [0.6, 0.06, 0.296],
	},
	oneloaf: {
		version: 1,
		can: [],
		label: "一週間分のパン",
		means:
			"One round loaf on a board, for the table of a poor house; nobody can carry it",
		size: [0.34, 0.1, 0.24],
	},
	labshelf: {
		version: 1,
		can: [],
		label: "実験の部屋の棚",
		means:
			"Open shelves with bottles, jars, books, a reel of wire, a bar magnet and a candle, for the wall of a room of about 1820 where somebody tries things out; open to the side of whoever it is turned to (`begins.faces`); nobody can carry it",
		size: [1.75, 2, 0.35],
	},
	threecrossed: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "三つの実験の、同じところ",
		means:
			"The dark board of `unseenlines` with three small pictures of the things themselves: a plate that turns between the ends of a magnet, a magnet that brings its lines down to a tube of wire, and a ring of iron whose lines swell, with a 1, 2 and 3 to them; to be looked at from straight before it; nobody can carry it",
		can: ["comeOpen"],
		...choices(
			"threecrossed",
			"they come one after the other from 0.4 to 1.8 seconds, and then their needles lean over at once (comes), or all are there from the first, and their needles lean over at 1.2 seconds (together)",
			{
				comes: {
					...each("case", 3, (k) => from(0.4 + 0.7 * k)),
					...each("needle", 3, (k) => ({
						about: [-1.18 + 1.18 * k, 0.2, 0] as V,
						keys: [
							{ at: 0, turn: 0, seen: false },
							{ at: 0.4 + 0.7 * k, seen: true },
							{ at: CROSSED, turn: 0 },
							{ at: CROSSED + 0.16, turn: KICK, way: "out" as const },
							{ at: CROSSED + 0.4, turn: KICK - 8 },
							{ at: CROSSED + 0.7, turn: KICK - 3 },
						],
					})),
				},
				together: each("needle", 3, (k) => ({
					about: [-1.18 + 1.18 * k, 0.2, 0] as V,
					keys: [
						{ at: 0, turn: 0 },
						{ at: 1.2, turn: 0 },
						{ at: 1.36, turn: KICK, way: "out" as const },
						{ at: 1.9, turn: KICK - 3 },
					],
				})),
			},
		),
		straight: 0,
		size: [3.6, 1.68, 0.1],
	},
	barmagnet: {
		version: 1,
		label: "棒の磁石",
		means:
			"A bar magnet, red and blue, as long as a hand; held in one hand, which can `plunge` it into a `woundtube`",
		can: ["pickUp", "putDown"],
		size: [0.22, 0.024, 0.024],
		// (The hand is over its blue end, and the red one goes in.)
		held: { palm: [0.082, 0.024, 0], about: 0.024, along: [-1, 0, 0] },
		plunges: [-0.11, 0.012, 0],
	},
	woundtube: {
		...moves,
		label: "針金を巻いたつつと、針の箱",
		means:
			"A tube with wire round it, open from above, joined to a box with a needle: for a table; the needle leans to the right for a moment at 2.2 seconds and to the left at 4.3, as when somebody begins at the same time to `plunge` a `barmagnet` into it",
		plays: {
			"": {
				pointer: kicked(
					BOXED_ALONE,
					[
						{ at: DIPPED.in, way: 1 },
						{ at: DIPPED.out, way: -1 },
					],
					DIPPED.stays,
				),
			},
		},
		hollow: [-0.115, 0.135, 0],
		size: [0.418, 0.232, 0.11],
	},
	followmagnet: {
		...moves,
		label: "銅の板と、つるした磁石",
		means:
			"A round plate of copper that lies there, over which a bar magnet hangs on a thread, and touches nothing: from 1.2 seconds on the plate is turned by a wheel, and from 1.8 on the magnet goes round after it, more slowly; nobody can carry it",
		plays: {
			"": {
				plate: {
					about: [0, 0, 0],
					keys: turnsOn(FOLLOWS.plate, FOLLOWS.round),
				},
				wheel: {
					about: [1.2, 0, 0],
					keys: turnsOn(FOLLOWS.plate, FOLLOWS.round * 2),
				},
				magnet: {
					about: [0, 0, 0],
					keys: turnsOn(FOLLOWS.magnet, FOLLOWS.slower, 20),
				},
			},
		},
		straight: 0.7,
		size: [3, 1.736, 1.51],
	},
	fantrain: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "せんぷう機と電車",
		means:
			"What motors turn now, small: an electric fan whose blades go round, and a train of two cars that goes round and round on its rails, both from 0.6 seconds on; nobody can carry it",
		plays: {
			"": {
				blades: {
					about: [-0.86, 0.98, 0],
					keys: [
						{ at: 0.6, turn: 0 },
						{ at: 1.6, turn: 300, way: "in" },
						{ at: 1.6 + 0.6 * LONG, turn: 300 + 360 * LONG },
					],
				},
				train: {
					about: [0.72, 0, 0],
					keys: turnsOn(0.6, 4.6),
				},
			},
		},
		straight: 0.5,
		size: [3.1, 1.48, 1.51],
	},
} as const satisfies Record<string, Model>;
