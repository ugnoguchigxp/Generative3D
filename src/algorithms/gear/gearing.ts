/**
 * Toothed wheels that run on one another: `gearing(kind, asked)`. Each wheel is where it has to be, with its teeth in the
 * gaps of the next one; from how far the first has turned follows how far every other one has. Metres; the first wheel
 * turns about the z axis through the origin.
 */
import type { Mesh } from "../mesh";
import { moved } from "../moved";
import { understood, type Asked } from "../values";
import { add, type V } from "../vector";
import { gear, rack, worm } from "./wheel";

const TAU = Math.PI * 2;
export const gearings = {
	pair: "two wheels side by side: the larger one turns slower, the other way round",
	train:
		"three in a row: the middle one only turns the way round, and no speed",
	planets:
		"a wheel in the middle, three round it, and a ring with teeth inside",
	bevel: "two cones with teeth, whose shafts are square to one another",
	rack: "a wheel on a straight row of teeth: turning becomes going along",
	worm: "a screw and a wheel, which it turns by one tooth each time it goes round",
} as const;
export type GearingName = keyof typeof gearings;

const values = {
	teeth: {
		means: "how many teeth the wheel has that drives",
		usual: 16,
		least: 8,
		most: 60,
		whole: true,
	},
	others: {
		means: "how many teeth the one has that it drives",
		usual: 32,
		least: 8,
		most: 80,
		whole: true,
	},
	module: {
		means: "how large the teeth are: the pitch circle's diameter for each",
		usual: 0.01,
		least: 0.001,
		most: 0.2,
	},
	wide: {
		means:
			"how wide the wheels are, in modules: on cones no more than 0.36 of the way to their tip, on a screw no more than 8",
		usual: 4,
		least: 1.5,
		most: 12,
	},
} as const;

/** One of them. Its shape is where it stands, with `turned` at 0. */
export type Wheel = {
	name: string;
	shape: Mesh;
	at: V;
	/** The line it turns about, and by how much for each radian that the first one turns. */
	about: V;
	ratio: number;
	teeth: number;
	/** What goes along and does not turn: metres for each radian of the first one. */
	slides?: V;
	/** What it goes round with, and is turned by besides: the planets' carrier. */
	on?: "carrier";
};
export type Gearing = {
	wheels: Wheel[];
	/** How far the carrier of the planets turns for each radian of the first wheel. */
	carrier?: number;
};

const about = (angle: number): readonly [V, V, V] => [
	[Math.cos(angle), Math.sin(angle), 0],
	[-Math.sin(angle), Math.cos(angle), 0],
	[0, 0, 1],
];
const share = (x: number) => x - Math.floor(x);
/** How far one has to be turned whose neighbour lies towards `way` and is turned by `other`, for its gap to meet that one's tooth. */
function meeting(way: number, other: number, theirs: number, own: number) {
	const off = share(((way - other) * theirs) / TAU);
	return way + Math.PI - ((0.5 - off) * TAU) / own;
}

export function gearing(
	kind: GearingName,
	asked: Partial<Asked<typeof values>> = {},
): Gearing {
	if (!Object.hasOwn(gearings, kind))
		throw new RangeError(
			`the gearing is one of ${Object.keys(gearings).join(", ")}, not ${String(kind)}`,
		);
	const own = understood(values, asked);
	const { teeth, module } = own;
	const wide = own.wide * module;
	const Z: V = [0, 0, 1];
	const body = (many: number) =>
		many < 18 ? "solid" : many < 28 ? "web" : "spokes";
	const bore = module * 4;
	const wheel = (many: number, more = {}) =>
		gear({
			teeth: many,
			module,
			wide,
			body: body(many),
			bore: Math.min(bore, many * module * 0.35),
			...more,
		});
	const first: Wheel = {
		name: "driver",
		shape: wheel(teeth),
		at: [0, 0, 0],
		about: Z,
		ratio: 1,
		teeth,
	};
	if (kind === "pair" || kind === "train") {
		const wheels = [first];
		let [x, turn, ratio] = [0, 0, 1];
		// (In a train it is the last one that is driven, and a small one goes between.)
		const next =
			kind === "pair"
				? [["driven", own.others] as const]
				: [
						["idler", Math.max(8, Math.round(teeth * 0.75))] as const,
						["driven", own.others] as const,
					];
		let before = teeth;
		for (const [name, many] of next) {
			x += ((before + many) * module) / 2;
			turn = meeting(0, turn, before, many);
			ratio *= -before / many;
			const at: V = [x, 0, 0];
			wheels.push({
				name,
				shape: moved(wheel(many), at, about(turn)),
				at,
				about: Z,
				ratio,
				teeth: many,
			});
			before = many;
		}
		return { wheels };
	}
	if (kind === "planets") {
		// Three fit in evenly only if the teeth of the sun and the ring together come to three times something.
		let small = Math.max(10, Math.round((own.others - teeth) / 2));
		while ((2 * teeth + 2 * small) % 3) small++;
		const ring = teeth + 2 * small;
		const carrier = teeth / (teeth + ring);
		const far = ((teeth + small) * module) / 2;
		const planets = [0, 1, 2].map((k): Wheel => {
			const way = (k / 3) * TAU;
			const turn = meeting(way, 0, teeth, small);
			const at: V = [far * Math.cos(way), far * Math.sin(way), 0];
			return {
				name: `planet-${k + 1}`,
				shape: moved(wheel(small), at, about(turn)),
				at,
				about: Z,
				// (Seen from the carrier, which goes round itself.)
				ratio: (-(1 - carrier) * teeth) / small,
				teeth: small,
				on: "carrier",
			};
		});
		// (The gap of the ring that is at its own angle 0 goes over a tooth of the first planet.)
		const off = share((-meeting(0, 0, teeth, small) * small) / TAU);
		return {
			carrier,
			wheels: [
				first,
				...planets,
				{
					name: "ring",
					shape: moved(
						gear({ teeth: ring, module, wide, inside: true }),
						[0, 0, 0],
						about((-off * TAU) / ring),
					),
					at: [0, 0, 0],
					about: Z,
					ratio: 0,
					teeth: ring,
				},
			],
		};
	}
	if (kind === "bevel") {
		const { others } = own;
		const lean = Math.atan2(teeth, others);
		const [r1, r2] = [(teeth * module) / 2, (others * module) / 2];
		const most = Math.min(wide, Math.hypot(r1, r2) * 0.36);
		const cone = (many: number, angle: number) =>
			wheel(many, { cone: angle, wide: most, body: "solid" });
		// The tip of both cones is at z = r2 over the first one, and r1 before the second one.
		const at: V = [r1, 0, r2];
		const turn = Math.PI / others;
		const [c, s] = [Math.cos(turn), Math.sin(turn)];
		return {
			wheels: [
				{ ...first, shape: cone(teeth, lean) },
				{
					name: "driven",
					// (Its own axis goes to the tip, along -x; its own x, where a gap has to be, down to the first one.)
					shape: moved(cone(others, Math.PI / 2 - lean), at, [
						[0, -s, -c],
						[0, -c, s],
						[-1, 0, 0],
					]),
					at,
					about: [1, 0, 0],
					ratio: teeth / others,
					teeth: others,
				},
			],
		};
	}
	const pitch = (teeth * module) / 2;
	if (kind === "rack") {
		// The wheel has a tooth at +x: under it a gap of the row has to be where one of its teeth is.
		const off = share((-0.25 * teeth) / 1);
		const at: V = [(0.5 - off) * Math.PI * module, -pitch, 0];
		return {
			wheels: [
				first,
				{
					name: "rack",
					shape: moved(rack(own.others, module, wide), at, about(0)),
					at,
					about: [1, 0, 0],
					ratio: 0,
					slides: [pitch, 0, 0],
					teeth: own.others,
				},
			],
		};
	}
	// The screw lies along z under the wheel, which stands across it.
	const thin = module * 5;
	const lead = Math.atan2(module, 2 * thin);
	const { others } = own;
	const r = (others * module) / 2;
	const at: V = [0, thin + r, 0];
	// (Its thread is uppermost where the screw has a tooth: a quarter of a turn on from the middle of its length.)
	const turns = 5;
	const crest = share(0.25 + turns / 2 + 0.5) - 0.5;
	const turn = (-(0.5 + crest) * TAU) / others;
	return {
		wheels: [
			{
				name: "driver",
				shape: worm(turns, module, thin),
				at: [0, 0, 0],
				about: Z,
				ratio: 1,
				teeth: 1,
			},
			{
				name: "driven",
				// (Its own axis along x, its own +x down to the screw.)
				shape: moved(
					wheel(others, { helix: lead, wide: Math.min(wide, thin * 1.6) }),
					at,
					[
						add([0, -Math.cos(turn), 0], [0, 0, 1], -Math.sin(turn)),
						add([0, Math.sin(turn), 0], [0, 0, 1], -Math.cos(turn)),
						[1, 0, 0],
					],
				),
				at,
				about: [1, 0, 0],
				ratio: 1 / others,
				teeth: others,
			},
		],
	};
}
