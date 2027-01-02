import { understood, type Asked } from "../values";
import { clamp, type V } from "../vector";
import { hash } from "../random";
import type { Gear, Fitting } from "./equipment";
import { iron, steel } from "./paint";

/** Start and end of the straight body, and of the first row of cabins, measured from the stern. */
const designs = {
	steamer: {
		long: 72,
		wide: 10,
		draught: 1.8,
		freeboard: 2.4,
		aft: 0.198,
		fore: 0.792,
		transom: 0.726,
		front: 0.694,
		back: 0.107,
		levels: 1,
		tint: [0.009, 0.021, 0.051],
		rig: "paddle",
	},
	"ocean-steamer": {
		long: 135.6,
		wide: 15,
		draught: 7.2,
		freeboard: 5.7,
		aft: 0.212,
		fore: 0.76,
		transom: 0.22,
		front: 0.578,
		back: 0.412,
		levels: 1,
		tint: [0.024, 0.042, 0.063],
		rig: "ocean",
	},
	"cable-steamer": {
		long: 211,
		wide: 25,
		draught: 9.1,
		freeboard: 8.55,
		aft: 0.16,
		fore: 0.827,
		transom: 0.19,
		front: 0.523,
		back: 0.475,
		levels: 1,
		tint: [0.018, 0.029, 0.042],
		rig: "ocean",
	},
	liner: {
		long: 290,
		wide: 36,
		draught: 8.5,
		freeboard: 14,
		aft: 0.16,
		fore: 0.842,
		transom: 0.78,
		front: 0.821,
		back: 0.07,
		levels: 9,
		tint: [0.82, 0.835, 0.81],
		rig: "balcony",
	},
	tanker: {
		long: 250,
		wide: 44,
		draught: 9,
		freeboard: 16.5,
		aft: 0.17,
		fore: 0.78,
		transom: 0.55,
		front: 0.245,
		back: 0.095,
		levels: 6,
		tint: [0.033, 0.042, 0.059],
		rig: "oil",
	},
	"iwo-jima": {
		long: 180.45,
		wide: 25.6,
		draught: 8.23,
		freeboard: 14.85,
		aft: 0.192,
		fore: 0.791,
		transom: 0.805,
		front: 0.619,
		back: 0.424,
		levels: 0,
		tint: [0.325, 0.396, 0.451],
		rig: "flight",
	},
	cruiser: {
		long: 175,
		wide: 19,
		draught: 6,
		freeboard: 7.9,
		aft: 0.243,
		fore: 0.68,
		transom: 0.298,
		front: 0.654,
		back: 0.23,
		levels: 3,
		tint: steel,
		rig: "naval",
	},
	trawler: {
		long: 22,
		wide: 6,
		draught: 2.2,
		freeboard: 1.2,
		aft: 0.21,
		fore: 0.7,
		transom: 0.84,
		front: 0.746,
		back: 0.5,
		levels: 0,
		tint: [0.055, 0.21, 0.235],
		rig: "nets",
	},
	barque: {
		long: 27.5,
		wide: 7.5,
		draught: 3.4,
		freeboard: 1.55,
		aft: 0.185,
		fore: 0.77,
		transom: 0.72,
		front: 0.237,
		back: 0.016,
		levels: 0,
		tint: [0.023, 0.029, 0.037],
		rig: "barque",
	},
	carrack: {
		long: 40,
		wide: 12,
		draught: 4.45,
		freeboard: 4.89,
		aft: 0.154,
		fore: 0.771,
		transom: 0.648,
		front: 0.253,
		back: 0.042,
		levels: 1,
		tint: [0.183, 0.068, 0.029],
		rig: "square",
	},
	"ship-of-the-line": {
		long: 61,
		wide: 16.6,
		draught: 7.25,
		freeboard: 8.39,
		aft: 0.15,
		fore: 0.787,
		transom: 0.609,
		front: 0.221,
		back: 0.043,
		levels: 1,
		tint: [0.023, 0.029, 0.038],
		rig: "square",
	},
} as const;
/** Survey outfit during the 1831 voyage. The episode and the portable model use the same finish. */
export const beagle = {
	kind: "barque",
	outfit: "survey",
} as const;
export type ShipKind = keyof typeof designs;
export const shipKinds = Object.keys(designs) as ShipKind[];
type Measure = "long" | "wide" | "draught" | "freeboard";
export function limitsOf(base: number) {
	return { least: base * 0.85, most: base * 1.15 };
}
function range(key: Measure, means: string) {
	const numbers = shipKinds.map((k) => designs[k][key]);
	return {
		means,
		usual: designs.steamer[key],
		least: limitsOf(Math.min(...numbers)).least,
		most: limitsOf(Math.max(...numbers)).most,
	};
}
const options = {
	kind: { means: "ship design", usual: "steamer", of: shipKinds },
	long: range("long", "length from stern to bow"),
	wide: range("wide", "beam"),
	draught: range("draught", "keel to waterline"),
	freeboard: range("freeboard", "waterline to deck"),
	outfit: {
		means: "barque equipment",
		usual: "standard",
		of: ["standard", "survey"],
	},
	canvas: {
		means: "barque sails",
		usual: "set",
		of: ["set", "reefed", "furled"],
	},
	paint: {
		means: "hull paint",
		usual: "own",
		of: ["own", "light", "dark", "navy"],
	},
	wear: {
		means: "age of the paint",
		usual: "used",
		of: ["new", "used", "old"],
	},
} as const;
export const shipValues = {
	...options,
	variant: {
		means: "seed for fittings and finish",
		usual: 0,
		least: 0,
		most: 9999,
		whole: true,
	},
	motion: {
		means: "at rest or moving",
		usual: "moored",
		of: ["moored", "underway"],
	},
} as const;
type Design = Asked<typeof options>;
export type Section = {
	z: number;
	half: number;
	keel: number;
	top: number;
	rake: number;
};
export type House = {
	id: string;
	back: number;
	front: number;
	half: number;
	floor: number;
	high: number;
};
/** Relative spar lengths, batteries and courses are shared by the cameras and both states of the hull. */
function sailPlan({ kind, long, outfit }: Design) {
	const data = {
		barque: {
			height: 0.91,
			head: 0.38,
			rows: outfit === "survey" ? 1 : 0,
			ports: outfit === "survey" ? 3 : 0,
			fore: 0.804,
			main: 0.4,
			mizzen: 0.11,
			tiers: [0, 4, 4],
		},
		carrack: {
			height: 0.572,
			head: 0.213,
			rows: 0,
			ports: 0,
			fore: 0.804,
			main: 0.52,
			mizzen: 0.235,
			tiers: [0, 2, 2],
		},
		"ship-of-the-line": {
			height: 0.583,
			head: 0.272,
			rows: 3,
			ports: 16,
			fore: 0.787,
			main: 0.468,
			mizzen: 0.205,
			tiers: [3, 4, 4],
		},
	} as const;
	if (kind !== "barque" && kind !== "carrack" && kind !== "ship-of-the-line")
		return;
	const d = data[kind];
	return { ...d, height: d.height * long, head: d.head * long };
}
/** Stations are measured from the stern. Both outfits use the same screw, spars and running gear. */
function oceanPlan(
	kind: ShipKind,
	long: number,
	wide: number,
	draught: number,
) {
	if (kind !== "ocean-steamer" && kind !== "cable-steamer") return;
	const cable = kind === "cable-steamer";
	const z = (t: number) => (t - 0.5) * long;
	const stations = cable
		? [0.103, 0.265, 0.421, 0.577, 0.74, 0.893]
		: [0.135, 0.334, 0.696, 0.868];
	const height = long * (cable ? 0.206 : 0.225);
	const radius = draught * (cable ? 0.404 : 0.318);
	const shafts = (cable ? [0] : [-wide * 0.206, wide * 0.206]).map((x): V => [
		x,
		draught * 0.46,
		z(0.012),
	]);
	return {
		masts: stations.map((t, i) => ({
			z: z(t),
			height:
				height * (i === 0 ? 0.775 : i === stations.length - 1 ? 0.861 : 1),
			yards: cable && (i === 2 || i === 3 || i === 4),
		})),
		boats: (cable
			? [0.15, 0.211, 0.318, 0.375, 0.624, 0.685]
			: [0.21, 0.29, 0.762]
		).map(z),
		radius,
		shafts,
		...(cable && {
			cable: {
				tanks: [0.188, 0.551, 0.817].map(z),
				bow: z(0.999),
				stern: z(0.001),
			},
		}),
	};
}
/** LPH deck-edge lifts, landing axes and folded aircraft. +Z is forward, -X is starboard. */
function flightPlan(
	long: number,
	wide: number,
	draught: number,
	floor: number,
	back: number,
) {
	const z = (t: number) => (t - 0.5) * long;
	const span = wide * 1.25;
	return {
		span,
		island: -span * 0.342,
		aft: z(back),
		lifts: [
			{ side: 1, z: z(0.665) },
			{ side: -1, z: z(0.304) },
		],
		spots: [0.098, 0.229, 0.36, 0.491, 0.622, 0.753, 0.884].map(z),
		parked: [0.12, 0.235, 0.764, 0.87].map((t): V => [
			-span * 0.301,
			floor,
			z(t),
		]),
		radius: draught * 0.311,
		shafts: [[0, draught * 0.398, z(0.014)]] as V[],
	};
}
export type ShipPlan = {
	flight?: ReturnType<typeof flightPlan>;
	ocean?: NonNullable<ReturnType<typeof oceanPlan>>;
	sails?: NonNullable<ReturnType<typeof sailPlan>>;
	asked: Design;
	seed: number;
	told: { key: Measure; given: number; used: number; reason: string }[];
	rig: (typeof designs)[ShipKind]["rig"];
	tint: V;
	sections: Section[];
	shoulder: number;
	deck: {
		floor: number;
		door: number;
		front: number;
		direction: number;
		rail: number;
	};
	houses: House[];
	bridge: House;
	chart: { x: number; z: number; high: number; wide: number; long: number };
	fittings: Fitting[];
	stacks: { at: V; height: number; diameter: number; lean: number }[];
	wheel?: { radius: number; at: V; thick: number };
	bounds: { wide: number; long: number; high: number; draught: number };
};
/** The diagonal legs reach this far either side of the hauling block. */
export function haulingFrame(plan: ShipPlan) {
	return { at: (0.131 - 0.5) * plan.asked.long, foot: 0.92 };
}
export function planned(
	given: Readonly<Record<string, unknown>>,
	seed: number,
): ShipPlan {
	const checked = understood(options, given);
	const d = designs[checked.kind];
	const told: ShipPlan["told"] = [];
	function size(key: Measure) {
		const base = d[key],
			raw = given[key] === undefined ? base : checked[key];
		const { least, most } = limitsOf(base);
		const used = clamp(raw, least, most);
		if (raw !== used)
			told.push({ key, given: raw, used, reason: "within 15% of this design" });
		return used;
	}
	const long = size("long"),
		wide = size("wide"),
		draught = size("draught"),
		freeboard = size("freeboard");
	const asked = { ...checked, long, wide, draught, freeboard };
	const sails = sailPlan(asked);
	const ocean = oceanPlan(checked.kind, long, wide, draught);
	const floor = draught + freeboard,
		beam = wide / 2,
		z = (t: number) => (t - 0.5) * long;
	const flight =
		d.rig === "flight"
			? flightPlan(long, wide, draught, floor, d.back)
			: undefined;
	const sections: Section[] = [];
	function section(t: number) {
		const aft = Math.max(0, 1 - t / d.aft),
			fore = Math.max(0, (t - d.fore) / (1 - d.fore));
		const full =
			1 - (1 - d.transom) * aft ** 2 - 0.985 * fore ** (sails ? 2.82 : 2.3);
		sections.push({
			z: z(t),
			half: beam * full,
			keel: draught * (0.81 * aft ** 3 + 0.87 * fore ** 4),
			top: flight
				? floor - 1.08
				: floor +
					freeboard *
						(d.rig === "paddle"
							? 0.16 * aft ** 2 + 0.57 * fore ** 2
							: ocean
								? 0.129 * aft ** 2 + 0.164 * fore ** 2
								: d.rig === "naval"
									? 0.042 * aft ** 2 + 0.32 * fore ** 2
									: d.rig === "oil"
										? 0.03 * aft ** 3 + 0.095 * fore ** 3
										: 0.09 * aft ** 3 + 0.28 * fore ** 3),
			rake:
				long *
				(0.031 * aft ** 3 -
					(ocean
						? 0.004
						: d.rig === "oil"
							? 0.02
							: d.rig === "naval"
								? 0.032
								: 0.045) *
						fore ** 3),
		});
	}
	for (let i = 0; i <= 10; i++) section((d.aft * i) / 10);
	for (let i = 0; i <= 16; i++) section(d.fore + ((1 - d.fore) * i) / 16);
	const { rig } = d;
	const houses: House[] = [];
	const front = z(d.front),
		back = z(d.back);
	const rail = (flight ? flight.span / 2 : beam) - 0.1,
		dir = rig === "nets" ? -1 : 1;
	const door = flight
		? 3.55 - rail
		: rig === "barque"
			? rail - 2.65
			: rail - 3.55;
	const decks = d.levels;
	const height =
		rig === "paddle" || sails
			? 3.94
			: rig === "balcony"
				? 3.53
				: rig === "oil"
					? 3.4
					: 2.85;
	for (let i = 0; i < decks; i++) {
		// Keep the working passage at the foot of the block. Step the decks back above it.
		const balcony = rig === "balcony",
			war = rig === "naval",
			oil = rig === "oil";
		const retreat = balcony
			? long * (i * 0.009 + Math.max(0, i - 5) * 0.015)
			: war
				? long * (i === 0 ? 0 : i === 1 ? 0.299 : 0.334)
				: oil
					? i === 0
						? 0
						: long * 0.015
					: i * 0.5;
		const setback = balcony
			? long * (i * 0.008 + Math.min(i, 3) * 0.006)
			: war
				? i * 1.32
				: oil
					? i
						? 3.1
						: 0
					: 0;
		const inset = balcony
			? i === 0
				? 2.86
				: i === 1
					? 3.49
					: 2.36 + Math.max(0, i - 6) * 1.04
			: war
				? 1.34 + i * 1.372
				: oil
					? i === 0
						? 2.51
						: beam * 0.302
					: 1.55;
		houses.push({
			id: "house-" + i,
			back: back + retreat,
			front: front - setback,
			half: Math.max(2, beam - inset),
			floor: floor + i * height,
			high: height,
		});
	}
	const bridgeFront =
		(houses.at(-1)?.front ?? front) +
		(rig === "balcony" ? 1.65 : rig === "oil" ? 1.25 : 0);
	const bridge: House = {
		id: "bridge",
		front: bridgeFront,
		back: bridgeFront - 5.4,
		floor: floor + (flight ? 6.06 : decks * height),
		half: flight
			? 5.04
			: Math.max(
					2.16,
					rig === "barque"
						? beam * 0.716
						: ocean
							? Math.min(5.12, beam - 1.69)
							: rig === "naval"
								? beam * 0.55
								: beam -
									(rig === "nets" ? 0.61 : rig === "balcony" ? 0.95 : 1.37),
				),
		high:
			rig === "barque"
				? 2.42
				: rig === "paddle" || ocean || sails
					? 3.48
					: 2.66,
	};
	const deck = {
		floor,
		door,
		front: dir < 0 ? bridge.back : front,
		direction: dir,
		rail,
	};
	const fittings: Fitting[] = [];
	function fit(
		host: string,
		gear: Gear,
		name: string,
		at: V,
		yaw = 0,
		angle = 0,
	) {
		fittings.push({
			id: host + "/" + gear + "-" + name,
			gear,
			at:
				flight && host === "bridge"
					? [at[0] + flight.island, at[1], at[2]]
					: at,
			host,
			yaw,
			angle,
		});
	}
	const bz = bridge.front - 2.7,
		by = bridge.floor;
	fit(
		"bridge",
		"helm",
		"main",
		[0, by, bz + 0.45],
		0,
		((hash(seed, 97) % 11) - 5) * 0.047,
	);
	if (rig === "paddle" || ocean)
		fit("bridge", "telegraph", "engine", [-0.89, by, bz + 0.5], 0, 0.48);
	if (rig === "naval" || flight)
		fit("bridge", "binoculars", "port", [-1.7, by, bz + 1.98]);
	const stacks: ShipPlan["stacks"] = [];
	const upper = floor + height * decks;
	const stack = (at: number, h: number, dia: number, lean = 0) =>
		stacks.push({ at: [0, upper, z(at)], height: h, diameter: dia, lean });
	let wheel: ShipPlan["wheel"];
	if (rig === "paddle") {
		for (const t of [0.394, 0.503]) stack(t, 12.49, 2.62, 1.12);
		const radius = freeboard + 2.073,
			thick = 1.67;
		wheel = {
			radius,
			thick,
			at: [beam + thick / 2, floor + 0.39, z(0.409)],
		};
	} else if (ocean) {
		const cable = ocean.cable;
		const diameter = wide * (cable ? 0.134 : 0.209);
		for (const t of cable ? [0.308, 0.375, 0.621, 0.682] : [0.475])
			stacks.push({
				at: [0, cable ? floor : upper, z(t)],
				height: long * (cable ? 0.099 : 0.105),
				diameter,
				lean: long * 0.008,
			});
		if (cable) {
			const thick = wide * 0.226;
			wheel = {
				radius: freeboard + 1.78,
				thick,
				at: [beam + thick / 2, floor - 0.73, z(0.452)],
			};
		}
	} else if (rig === "balcony") {
		stack(0.231, 16.92, 12.76, 9.45);
		for (const s of [-1, 1])
			for (let i = 0; i < Math.floor((long * 0.53) / 11); i++) {
				const centre = z(0.176) + i * 11 + Math.floor(i / 4) * 2.65;
				for (const offset of [-2.9, 2.9])
					fit(
						"house-0",
						"davit",
						s + "-" + i + "-" + offset,
						[s * (beam - 2.11), floor, centre + offset],
						s < 0 ? Math.PI : 0,
					);
			}
	} else if (rig === "oil") {
		stack(0.149, 14.3, 8.85, 1.4);
		for (let i = 0; i < 8; i++)
			for (const s of [-1, 1])
				fit("deck", "valve", s + "-" + i, [
					s * (beam - 5.1),
					floor,
					z(0.29 + i * 0.065),
				]);
	} else if (rig === "naval") {
		for (const [t, h] of [
			[0.357, 14.67],
			[0.461, 16.04],
		] as const)
			stacks.push({
				at: [0, floor + height, z(t)],
				height: h,
				diameter: 6.28,
				lean: 1.56,
			});
	} else if (rig === "nets")
		for (const s of [-1, 1])
			fit("deck", "winch", String(s), [s * 1.1, floor, z(0.211)]);
	if (wheel)
		for (const s of [-1, 1])
			fit(
				"deck",
				"bearing",
				String(s),
				[s * (beam + wheel.thick + 0.08), wheel.at[1], wheel.at[2]],
				s < 0 ? Math.PI : 0,
			);
	const tint = (
		{
			own: d.tint,
			light: [0.56, 0.6, 0.61],
			dark: iron,
			navy: [0.04, 0.074, 0.137],
		} as const
	)[asked.paint];
	const high =
		Math.max(
			upper +
				{
					naval: 28,
					flight: 31.6,
					paddle: 16.09,
					ocean:
						Math.max(...(ocean?.masts.map((m) => m.height) ?? [0])) - height,
					oil: 14.55,
					balcony: 17,
					nets: bridge.high + 5.55,
					barque: (sails?.height ?? 0) + 0.08,
					square: (sails?.height ?? 0) - height + 0.08,
				}[rig],
			...stacks.map((s) => s.at[1] + s.height),
		) - draught;
	return {
		asked,
		seed,
		told,
		sections,
		shoulder: z(d.fore),
		deck,
		houses,
		bridge,
		chart: { x: 1.68, z: bz - 0.91, high: 0.956, wide: 0.79, long: 1.51 },
		stacks,
		rig,
		tint,
		fittings,
		...(flight && { flight }),
		...(wheel && { wheel }),
		...(sails && { sails }),
		...(ocean && { ocean }),
		bounds: {
			long: long + (sails?.head ?? 0) + (rig === "barque" ? long * 0.11 : 0),
			wide: flight
				? flight.span * 1.49
				: rig === "barque"
					? Math.max(wide + 4.5, long * 0.53)
					: sails
						? Math.max(wide + 1.4, long * 0.356)
						: wide + (wheel ? 2 * (wheel.thick + 0.39) : 0),
			draught,
			high,
		},
	};
}
