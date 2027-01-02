import { small } from "../../algorithms/boat/small";
import {
	haulingFrame,
	planned,
	shipValues,
	type ShipPlan,
} from "../../algorithms/boat/ship";
import { mended, understood } from "../../algorithms/values";
import type { Mark, Place, Shot, Spot, StagePlan } from "../../play/registered";
import type { V } from "../../algorithms/vector";
import { waysOf } from "../ways";
import { plansByName } from "../plans";

export const shipNames = [
	"ship-deck",
	"ship-bridge",
	"ship-outside",
	"boat-seat",
] as const;
export type ShipStage = (typeof shipNames)[number];
type Given = Readonly<Record<string, unknown>>;
const cache = new Map<string, ShipPlan>();
/** Those of the ship, and what lies around it. */
const values = {
	...shipValues,
	shore: {
		means: "what is seen beyond the water: nothing, or land on both sides",
		usual: "none",
		of: ["none", "harbour"],
	},
} as const;
/** From outside one sees its anchors too. */
const outsideValues = {
	...values,
	anchor: {
		means:
			"whether both anchors hang at the bow, or the starboard one is out: for a thing that shows how it is let go",
		usual: "housed",
		of: ["housed", "starboard-out"],
	},
} as const;
/** The script checker, the drawing and the selection of embedded equipment must agree. */
export function shipFor(given: Given = {}) {
	const valid = mended(outsideValues, given);
	const { variant, motion, shore, anchor, ...asked } = understood(
		outsideValues,
		valid,
	);
	const supplied = Object.fromEntries(
		Object.entries(asked).filter(([key]) => Object.hasOwn(valid, key)),
	);
	const candidate = planned(supplied, variant);
	const key = JSON.stringify([candidate.asked, variant, candidate.told]);
	const plan = cache.get(key) ?? candidate;
	if (!cache.has(key)) {
		if (cache.size >= 20) cache.delete(cache.keys().next().value!);
		cache.set(key, plan);
	}
	return {
		plan,
		moving: motion === "underway",
		ashore: shore === "harbour",
		housed: anchor === "housed" ? [-1, 1] : [1],
	};
}
const rowing = small("rowing");
/** Metres that what stands in the water beside a ship goes down into it. */
const UNDER = 1;
const floor = (name: ShipStage, p: ShipPlan) =>
	name === "boat-seat"
		? rowing.floor - rowing.own.draught
		: name === "ship-outside"
			? -UNDER
			: (name === "ship-bridge" ? p.bridge : p.deck).floor - p.asked.draught;
export function groundOf(name: ShipStage, given?: Given) {
	return floor(name, shipFor(given).plan);
}
const mark = (means: string, at: Spot, spot: Spot, high?: number): Mark => ({
	means,
	at,
	spot,
	tight: true,
	...(high !== undefined && { high }),
});
const shot = (
	means: string,
	eye: V,
	to: V,
	fov: number,
	alone = false,
): Shot => ({ means, eye, to, fov, ...(alone && { alone: true }) });
const base = { version: 2, opening: "wide", streams: {} };
function aboard(): StagePlan {
	const [aft, , bow] = rowing.boards;
	const high = aft!.high - rowing.floor,
		a = aft!.at,
		b = bow!.at;
	return {
		...base,
		version: 1,
		means: "Two thwarts of a rowing boat on calm water",
		marks: {
			"boat-aft": mark("At the after thwart", [0, a + 0.43], [0, a + 0.79]),
			"boat-fore": mark("At the forward thwart", [0, b - 0.43], [0, b - 0.79]),
		},
		seats: {
			"aft-seat": {
				means: "Sitting towards the bow",
				by: "boat-aft",
				kind: "chair",
				at: [0, a],
				high,
			},
			"fore-seat": {
				means: "Sitting towards the stern",
				by: "boat-fore",
				kind: "chair",
				at: [0, b],
				high,
			},
		},
		ways: [],
		shots: {
			wide: shot("From the bank", [4.8, 2.05, 1.63], [0, 0.56, -0.16], 39),
			medium: shot(
				"Across the gunwale",
				[2.82, 1.33, -0.15],
				[0, 0.84, -0.27],
				48,
			),
			above: shot("Looking into the boat", [0.04, 5, 0.83], [0, 0, 0], 52),
			"past-thwart": shot(
				"Past the front seat",
				[0.8, 1.23, 1.58],
				[0, 0.94, -1.02],
				48,
				true,
			),
		},
	};
}
function routes(
	marks: StagePlan["marks"],
	corners: Spot[],
	free: (at: Spot) => number,
	wide: boolean,
) {
	const ways = waysOf(marks, corners, free, { wide });
	if (!ways)
		throw new RangeError(
			"no clear passage between " + Object.keys(marks).join(", "),
		);
	return ways;
}
/** A longer lens keeps the stern in scale with the bow, with the working deck legible against the sea. */
function seaView(p: ShipPlan) {
	const [x, z, slope, h, lead, angle] = {
		barque: [
			2.94,
			0.55,
			0.21,
			0.49,
			0.11,
			(360 / Math.PI) * Math.atan2(p.bounds.high, 5.23 * p.asked.long),
		],
		square: [
			2.92,
			0.872,
			-0.137,
			0.481,
			(p.sails?.head ?? 0) / (2 * p.asked.long) + 0.025,
			// Frame the masthead and waterline even for a short hull with a high deck.
			(360 / Math.PI) * Math.atan2(p.bounds.high, 5.38 * p.asked.long),
		],
		ocean: [2.94, 0.91, 0.367, 0.478, 0.012, 10.93],
		paddle: [3.53, 1.15, 0.504, 0.477, 0, 8.88],
		flight: [-2.5, 1.14, 0.676, 0.363, 0.018, 11.73],
		naval: [2.36, 0.919, 0.252, 0.462, 0.022, 12.69],
		oil: [2.13, 1.139, 0.522, 0.412, 0.035, 12.83],
		balcony: [2.35, 1.17, 0.395, 0.426, 0.032, 11.78],
		nets: [0.95, 0.54, 0.31, 0.36, 0, 36],
	}[p.rig] as [number, number, number, number, number, number];
	const L = p.asked.long,
		height = p.bounds.high * h;
	return shot(
		"The ship seen from the sea",
		[L * x, L * slope + (p.rig === "nets" ? 2 : height), L * z],
		[0, height, L * lead],
		angle,
		true,
	);
}
function deck(p: ShipPlan): StagePlan {
	const { door: x, front, direction: s, rail } = p.deck;
	const short = p.rig === "barque";
	const side = p.flight ? -1 : 1;
	const y = floor("ship-deck", p),
		z = (d: number) => front + s * d * (short ? 0.82 : 1),
		r = side * (rail - 0.62);
	const mid = (x + r) / 2;
	const at: Spot = [mid, z(3.36)];
	const marks = {
		"deck-door": mark("At the door", [x, z(1.3)], [x + side * 0.52, z(1.3)]),
		"deck-door-beside": mark(
			"Beside the door",
			[x, z(2.37)],
			[x + side * 0.52, z(2.37)],
		),
		"deck-middle": mark("In the passage", at, [mid, at[1] - s * 0.56]),
		"deck-rail": mark(
			"Looking out to sea",
			[r, z(2.37)],
			[r + side * 0.52, z(2.37)],
		),
		"deck-rail-beside": mark(
			"Beside the rail",
			[r, z(1.3)],
			[r + side * 0.52, z(1.3)],
		),
	};
	const left = side < 0 ? -rail : x - 1.15,
		right = side < 0 ? x + 1.15 : rail,
		limit =
			p.rig === "nets"
				? Math.min(
						4.43,
						front - p.fittings.find((it) => it.gear === "winch")!.at[2] - 0.5,
					)
				: 4.8;
	// Keep the wide shot ahead of the hauling frame even at minimum hull length.
	const frame = p.rig === "nets" ? haulingFrame(p) : undefined;
	const sight = frame ? Math.min(7.73, front - frame.at - frame.foot) : 7.73;
	const ways = routes(
		marks,
		[
			[left, z(0)],
			[right, z(0)],
			[right, z(limit)],
			[left, z(limit)],
		],
		([a, b]) =>
			Math.min(
				right - a,
				a - left,
				(b - front) * s,
				Math.abs(z(limit) - front) - (b - front) * s,
			),
		true,
	);
	return {
		...base,
		means: "On the main deck between the door and the rail",
		marks,
		ways,
		reach: [
			["deck-door", "deck-door-beside"],
			["deck-rail", "deck-rail-beside"],
		],
		shots: {
			wide: short
				? shot(
						"Under the boat skids",
						[mid + 0.2, y + 1.96, z(4.84)],
						[mid, y + 1.03, z(2.43)],
						75,
					)
				: shot(
						"Across the passage",
						[mid + side * 2.55, y + 2.62, z(sight)],
						[mid - side * 0.36, y + 1, z(1.57)],
						(40 * 7.73) / sight,
					),
			medium: shot(
				"Two at the door",
				[x + side * (short ? 2.22 : 3.04), y + 1.52, z(2.97)],
				[x, y + 1.24, z(1.8)],
				39,
			),
			above: shot(
				"The main deck",
				[mid, y + (short ? 2.65 : 8.4), z(short ? 2.36 : 2.46)],
				[mid, y, z(short ? 2.31 : 1.66)],
				short ? 100 : 38,
			),
			"by-handrail": short
				? shot(
						"Below the quarter boat",
						[rail + 1.93, y + 1.78, front + p.asked.long * 0.054],
						[r - 0.21, y + 1.32, z(1.91)],
						53,
					)
				: shot(
						"From beyond the rail",
						[r + side * 2.95, y + 1.93, z(3.5)],
						[r - side * 0.21, y + 1.27, z(2.03)],
						38,
					),
			"whole-ship": seaView(p),
		},
	};
}
/** The ship from outside, where nobody stands; it lies along z, and what is in the water beside it is put there by its places. */
function outside(p: ShipPlan): StagePlan {
	const { long: L, wide, freeboard } = p.asked;
	const bow = L / 2;
	const top = p.bridge.floor + p.bridge.high - p.asked.draught;
	const by = ["in-the-water"] as const;
	const view = (means: string, eye: V, to: V, fov: number) =>
		shot(means, eye, to, fov, true);
	return {
		...base,
		version: 1,
		means:
			"The whole ship from outside, on the sea; nobody can stand there. For what goes by before its bow, its anchor and what it is tied up at",
		marks: {
			"in-the-water": mark(
				"The water off its starboard bow; nobody can be there",
				[-wide * 2.4, bow],
				[-wide * 2.4, bow + 0.5],
			),
		},
		ways: [],
		places: {
			"before-the-bow": {
				means:
					"The water right before the bow: from the bridge no more is seen there than what is high",
				by,
				at: [0, bow + 0.14 * L],
				yaw: 0,
			},
			"under-the-anchor": {
				means: "The water below where the starboard anchor hangs",
				by,
				at: [-0.665 * (wide / 2), 0.4213 * L],
				yaw: 0,
			},
			alongside: {
				means: "The water beside the whole starboard side: for a pier",
				by,
				at: [-wide / 2, 0],
				yaw: 0,
			},
		},
		shots: {
			wide: view(
				"The whole ship from off its starboard bow, and the land behind it",
				[-1.19 * L, 0.2 * L, 1.3 * L],
				[0, 0.08 * L, 0.03 * L],
				18.5,
			),
			medium: view(
				"Its bridge and the deck before it, from off its starboard side",
				[-0.72 * L, 0.16 * L, 0.62 * L],
				[0, 0.11 * L, 0.12 * L],
				18,
			),
			"off-the-stem": view(
				"From low before the bow, as it comes on",
				[-0.36 * L, 0.055 * L, 1.02 * L],
				[0, 0.085 * L, 0.2 * L],
				30,
			),
			"way-ahead": view(
				"From high up behind it: the ship and the way that lies before it",
				[-0.3 * L, 0.62 * L, -1.75 * L],
				[0, 0, 0.55 * L],
				25,
			),
			"over-the-bow": view(
				"As from the bridge: over the deck to the bow and the water before it",
				[1.5, top + 4.5, p.bridge.front + 1],
				[0, 0.5 * freeboard, bow + 0.14 * L],
				24,
			),
			"past-the-bow": view(
				"The same through a longer lens",
				[1.5, top + 4.5, p.bridge.front + 1],
				[0, 0.75 * freeboard, bow + 0.14 * L],
				13,
			),
			"off-the-bow": view(
				"As from the open end of the bridge: past the bow, to the water on its starboard side",
				[
					(p.flight?.island ?? 0) - p.bridge.half - 3,
					top + 4.5,
					p.bridge.front + 1,
				],
				[-0.12 * L, 0.35 * freeboard, bow + 0.14 * L],
				24,
			),
			hawse: view(
				"The bow from near by, with the anchor at its starboard side",
				[-0.31 * L, 0.075 * L, 0.72 * L],
				[-0.045 * L, 0.028 * L, 0.42 * L],
				17,
			),
			quay: view(
				"The whole ship from over what it lies beside",
				[-0.95 * L, 0.36 * L, 0.98 * L],
				[-0.05 * L, 0.04 * L, 0.05 * L],
				27,
			),
			above: view(
				"Straight down on the ship",
				[0, 1.9 * L, -0.01 * L],
				[0, 0, 0],
				34,
			),
		},
	};
}
/** Metres to either side from which on a wheelhouse has empty floor on its port side, for a board, and a place to look over the chart table from. */
const WIDE = 4.7;
function bridge(p: ShipPlan): StagePlan {
	const y = floor("ship-bridge", p),
		z = (p.bridge.front + p.bridge.back) / 2;
	const { x: cx, z: cz, high, wide, long } = p.chart;
	const station = p.fittings.find((f) => f.gear === "helm")!.at[2];
	// (The table of a trawler takes up the way past whoever is at it.)
	const forTwo = p.rig !== "nets";
	const marks: StagePlan["marks"] = {
		"bridge-door": mark(
			"Inside the door",
			[p.rig === "nets" ? p.deck.door : 0, z - 1.99],
			[p.rig === "nets" ? p.deck.door : 0, z - 1.47],
		),
		"bridge-helm": mark(
			"Behind the wheel",
			[0, station - 0.94],
			[0, station - 0.4],
		),
		"bridge-lookout": mark("At a forward window", [1, z + 1.49], [1, z + 2.02]),
		"bridge-chart": mark(
			"At the chart table",
			[cx - 0.72, cz],
			[cx - 0.17, cz],
			high,
		),
		// (At its forward end: whoever is at the middle of the table is a step away.)
		...(forTwo && {
			"bridge-chart-beside": mark(
				"Beside whoever is at the chart table",
				[cx - 0.72, cz + 0.88],
				[cx - 0.17, cz + 0.6],
				high,
			),
		}),
		"bridge-port": mark(
			"At the port side",
			[-1.35, z - 0.72],
			[-1.35, z - 0.17],
		),
	};
	const { half, back, front } = p.bridge;
	const ways = routes(
		marks,
		[
			[-half, back],
			[half, back],
			[half, front],
			[-half, front],
		],
		([x, a]) => {
			const table = Math.hypot(
				Math.max(0, Math.abs(x - cx) - wide / 2 - 0.005),
				Math.max(0, Math.abs(a - cz) - long / 2 - 0.005),
			);
			return Math.min(
				half - Math.abs(x) - 0.07,
				a - back - 0.07,
				front - a - 0.46,
				table,
				...p.fittings
					.filter((f) => f.host === "bridge")
					.map(
						(f) =>
							Math.hypot(x + (p.flight?.island ?? 0) - f.at[0], a - f.at[2]) -
							(f.gear === "helm" ? 0.51 : 0.26),
					),
			);
		},
		false,
	);
	return {
		...base,
		version: 3,
		means: "Inside the wheelhouse overlooking the bow",
		narrow: true,
		marks,
		ways,
		places: {
			"chart-table": {
				means: "The chart table",
				by: ["bridge-chart"],
				at: [cx - 0.17, cz + 0.35],
				high,
				closed: true,
			},
			"chart-table-far": {
				means: "The far side of the chart table",
				by: ["bridge-chart", ...(forTwo ? ["bridge-chart-beside"] : [])],
				at: [cx + 0.18, cz + 0.52],
				high,
				closed: true,
			},
			// (A narrow wheelhouse has no such room.)
			...(half > WIDE && {
				"bridge-open": {
					means: "The empty floor aft on the port side, for a board",
					by: ["bridge-port"],
					at: [-3.6, back + 0.75],
					yaw: 0,
				} satisfies Place,
			}),
		},
		// (Of the chart table one sees over the top.)
		roam: {
			walls: [
				[-half, back],
				[half, back],
				[half, front],
				[-half, front],
			],
			stands: [],
			high: y + p.bridge.high - 0.25,
		},
		fills: p.fittings
			.filter(({ host }) => host === "bridge")
			.map(({ at: [x, , z], gear }) => {
				const at = [x - (p.flight?.island ?? 0), z] as const;
				return { from: at, to: at, wide: gear === "helm" ? 0.5 : 0.4 };
			}),
		reach: [
			["bridge-helm", "bridge-chart"],
			...(forTwo ? [["bridge-chart", "bridge-chart-beside"] as const] : []),
		],
		shots: {
			wide: shot(
				"Looking into the wheelhouse",
				[-1.86, y + 1.91, z + 2.18],
				[0.22, y + 1.05, z - 0.35],
				66,
			),
			medium: shot(
				"From the windows",
				[-0.61, y + 1.75, z + 1.92],
				[0.35, y + 1.32, z - 0.71],
				41,
			),
			above: shot(
				"Above the wheelhouse",
				[0.4, y + 8.25, z - 0.58],
				[0.4, y, z],
				42,
			),
			"over-helm": shot(
				"From behind the wheel",
				[0.68, y + 1.65, z - 2.36],
				[0, y + 1.31, z + 1.17],
				51,
				true,
			),
			// (From between the two: whoever steers is seen between them, not behind one. In a narrow wheelhouse the wall would be in the way.)
			...(half > WIDE && {
				"across-chart": shot(
					"Over the chart table, on those who are at it",
					[cx + 1.42, y + 1.78, cz + 0.2],
					[cx - 0.86, y + 1.32, cz + 0.44],
					47,
					true,
				),
			}),
			"chart-detail": shot(
				"Chart and hands",
				[0.74, y + 1.67, z - 0.41],
				[cx - 0.06, y + 0.94, cz + 0.05],
				54,
				true,
			),
		},
	};
}
export function stageFor(name: ShipStage, given?: Given): StagePlan {
	if (name === "boat-seat") return aboard();
	const { plan } = shipFor(given);
	const instead = Object.fromEntries(plan.told.map((t) => [t.key, t.used]));
	return {
		...{ "ship-deck": deck, "ship-bridge": bridge, "ship-outside": outside }[
			name
		](plan),
		values: name === "ship-outside" ? outsideValues : values,
		as: (asked) => stageFor(name, asked),
		...(plan.told.length && { instead }),
	};
}
export const shipStages = plansByName(shipNames, (name) => stageFor(name));
