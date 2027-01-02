/**
 * Buses: a long body with a row of windows, as many as fit into its length. One for a town has a flat front and a sign over it;
 * one for a school has its engine under a nose, lamps that flash on its corners, and an arm that tells others to stop.
 */
import {
	block,
	boxed,
	cornered,
	line,
	plate,
	post,
	rounds,
	spun,
	swept,
	type Flat,
} from "../solid";
import { understood, type Asked } from "../values";
import { clamp, mix, unit, type V } from "../vector";
import { measured, roundLamp, seated, steering, wheelsOn } from "./fittings";
import { paints } from "./frame";
import { bench, oneOf, paintOrGlass, under, type Bench } from "./older";
import { bar, box, set } from "./panels";
import {
	shelled,
	skinOf,
	winged,
	type Section,
	type Shelled,
	type Spot,
} from "./shell";
import type { Car } from "./whole";

const n = (means: string, usual: number, least: number, most: number) => ({
	means,
	usual,
	least,
	most,
});
export const busValues = {
	long: n("how long all of it is", 10.4, 6.8, 12),
	wide: n("how wide its body is, without the mirrors", 2.48, 2.1, 2.55),
	high: n("how high its roof is", 3.0, 2.6, 3.4),
	between: n("from the front axle to the rear one", 5.2, 3.4, 7.1),
	front: n("from the front axle to the foremost place", 2.55, 0.8, 2.8),
	tyre: n("how high a wheel is, with its tyre", 0.96, 0.78, 1.06),
	nose: n(
		"how far the engine of one for a school stands out before its body; one for a town has it behind",
		0,
		0,
		1.9,
	),
	floor: n("how high its floor is", 0.42, 0.34, 1.05),
	bay: n("how long a window is, about", 1.35, 0.6, 1.8),
	side: oneOf("the side that its doors are on", "left", ["left", "right"]),
	doors: oneOf("how many doors it has", "2", ["1", "2"]),
	kit: oneOf("what it is for", "town", ["town", "school"]),
	paint: oneOf("its colour", "cream", paints),
};
export type BusValues = Asked<typeof busValues>;
export const buses = {
	bus: {},
	"school-bus": {
		long: 10.7,
		wide: 2.44,
		high: 3.15,
		between: 6,
		front: 0.95,
		nose: 1.55,
		floor: 0.98,
		bay: 0.74,
		side: "right",
		doors: "1",
		kit: "school",
		paint: "yellow",
	},
} as const satisfies Record<string, Partial<BusValues>>;

/** The places along a bus that everything on it keeps to. */
type Plan = {
	v: BusValues;
	school: boolean;
	half: number;
	/** Where the body begins and ends, without the nose. */
	zf: number;
	zr: number;
	axles: readonly [front: number, rear: number];
	/** How far the opening over a wheel is from its middle. */
	arch: number;
	sill: number;
	/** The lower edge of its windows, their upper one, and the top of its roof. */
	belt: number;
	head: number;
	roof: number;
	/** The edges between its windows, from the front to the rear. */
	bays: readonly number[];
	/** Which of them have a door in place of a window on the one side. */
	doors: readonly number[];
	/** That side: 1 the left, -1 the right. */
	way: 1 | -1;
	told: string[];
};
function planned(given: Readonly<Record<string, unknown>>): Plan {
	const v = understood(busValues, given);
	const told: string[] = [];
	const school = v.kit === "school";
	const r = v.tyre / 2;
	const arch = r + 0.09;
	/** Where there is room for it, and it says so if that is not where it was asked for. */
	const kept = (
		what: "nose" | "front" | "between",
		low: number,
		high: number,
	) => {
		const own = clamp(v[what], low, high);
		if (own !== v[what]) told.push(`${what}: ${own.toFixed(2)}`);
		return own;
	};
	// (Under a nose there is an engine, and the wings over the front wheels.)
	const nose = school ? kept("nose", v.tyre + 0.2, 9) : kept("nose", 0, 0);
	const ahead = school ? kept("front", r + 0.15, nose - r - 0.05) : v.front;
	const front = v.long / 2 - ahead;
	// (Behind the rear wheels there is room for a bumper at least.)
	const between = kept("between", 0, v.long - ahead - arch - 0.3);
	const axles = [front, front - between] as const;
	const zf = v.long / 2 - nose;
	const zr = -v.long / 2 + 0.06;
	const belt = v.floor + 0.72;
	const [from, to] = [zf - 0.34, zr + 0.32];
	const many = Math.max(3, Math.round((from - to) / v.bay));
	const bays = Array.from({ length: many + 1 }, (_, k) =>
		mix(from, to, k / many),
	);
	/** Whether a door may be there: over a wheel there is none. */
	const free = (k: number) =>
		axles.every((z) => bays[k]! < z - arch || bays[k + 1]! > z + arch);
	const some = Array.from({ length: many }, (_, k) => k).filter(free);
	const doors = some.slice(0, 1);
	if (v.doors === "2") {
		const middle = (axles[0] + axles[1]) / 2;
		const far = (k: number) => Math.abs((bays[k]! + bays[k + 1]!) / 2 - middle);
		const second = some
			.filter((k) => k > doors[0]! + 1)
			.sort((a, b) => far(a) - far(b))[0];
		if (second === undefined) told.push("doors: 1");
		else doors.push(second);
	}
	return {
		v,
		school,
		half: v.wide / 2,
		zf,
		zr,
		axles,
		arch,
		sill: school ? Math.max(0.3, v.floor - 0.38) : 0.3,
		belt,
		head: Math.max(belt + 0.6, v.high - (school ? 0.58 : 0.62)),
		// (What cools it lies on the roof of one for a town.)
		roof: v.high - (school ? 0 : 0.15),
		bays,
		doors,
		way: v.side === "left" ? 1 : -1,
		told,
	};
}

export function busOf(
	given: Readonly<Record<string, unknown>>,
	detail: number,
): Car {
	const p = planned(given);
	const to = bench();
	const own = bodied(p, to, detail);
	skirts(p, to);
	for (const [i, k] of p.doors.entries()) doorAt(p, to, k, `door${i + 1}`);
	inside(p, to);
	(p.school ? forSchool : forTown)(p, to, own);
	if (p.school) nosed(p, to, detail);
	const r = p.v.tyre / 2;
	for (const [name, z, twin] of [
		["front", p.axles[0], false],
		["rear", p.axles[1], true],
	] as const)
		wheelsOn(to.add, to.joints, name, {
			kind: "steel",
			round: r,
			wide: twin ? 0.25 : 0.28,
			share: 0.58,
			twin,
			out: p.half - 0.17,
			z,
			detail,
		});
	const { faces, size } = measured(to.parts);
	const { parts, joints } = to;
	return { parts, joints, paint: p.v.paint, told: p.told, faces, size };
}

/** Everything over the line under its windows, and both its ends. Under it the sides are flat, and boards of their own. */
function bodied(p: Plan, { add }: Bench, detail: number): Shelled {
	const { half, zf, zr, sill, belt, head, roof, bays, school } = p;
	const round = school ? 0.24 : 0.13;
	const at = (
		z: number,
		x: number,
		[low, lamps, foot, top]: readonly [number, number, number, number],
		ahead: readonly [number, number] = [0, 0],
	): Section => {
		const from = roof - round;
		const place = (out: number, up: number): Spot => [
			out - half + x,
			up,
			mix(ahead[0], ahead[1], clamp((up - low) / (from - low), 0, 1)),
		];
		return {
			z,
			at: [
				place(half, low),
				place(half, lamps),
				place(half, foot),
				place(half - 0.01, top),
				place(half - 0.025, from),
				place(half - 0.03 - round * 0.75, roof - round * 0.22),
				[(half - round) * 0.5, roof - 0.012, ahead[1]],
				[0, roof, ahead[1]],
			],
		};
	};
	const level = [sill, sill + 0.4, belt, head] as const;
	const screen = school
		? ([sill, sill + 0.4, belt + 0.02, head + 0.02] as const)
		: ([sill, 0.8, Math.min(belt, 1.02), head + 0.1] as const);
	const pillar = 0.045;
	const lean = school ? 0.05 : 0.12;
	const sections = [
		at(zf - 0.07, half - 0.07, screen, [0, -lean]),
		at(zf - 0.17, half, screen, [0, -lean]),
		...bays
			.slice(0, -1)
			.flatMap((z, k) => [
				at(z - pillar, half, level),
				at(bays[k + 1]! + pillar, half, level),
			]),
		at(zr + 0.17, half, level),
		at(zr + 0.07, half - 0.07, level),
	];
	const last = sections.length - 1;
	const own = shelled({
		sections,
		rail: 4,
		front: [0.06, 0.07, 0.07, 0.06, 0],
		rear: [0.02, 0.02, 0.02, 0.02, 0],
		side(s, l) {
			const corner = s < 1 || s >= last - 1;
			const bay = s >= 2 && s < last - 1 && s % 2 === 0 ? s / 2 - 1 : -1;
			if (l < 2) return corner ? "body" : "";
			if (l === 2 && !corner)
				return bay >= 0 ? `glass${bay}.` : school || s < 2 ? "body" : "band";
			return "body";
		},
		end(which, k, l) {
			if (which === "front") {
				if (l === 2) return k < 2 ? "screen" : "body";
				return l === 3 && k < 2 && !school ? "sign" : "body";
			}
			if (l === 2 && k < (school ? 1 : 2)) return "rearglass";
			if (school) return k === 0 && l < 3 ? "backdoor" : "body";
			return l === 1 && k < 2 ? "breath" : "body";
		},
		// A door takes the place of the window on its side.
		only(panel, side) {
			const bay = /^glass(\d+)\./.exec(panel)?.[1];
			if (bay === undefined) return panel;
			const doorSide = p.way > 0 ? "L" : "R";
			return side === doorSide && p.doors.includes(Number(bay)) ? "" : panel;
		},
		sharp: [
			{ level: 0, how: 3 },
			{ level: 4, how: 0.4 },
			// (These keep the corners of windows and doors where they are.)
			{ level: 2, from: 1, to: last - 1, how: 3 },
			{ level: 3, from: 1, to: last - 1, how: 3 },
			{ section: 1, to: 3, how: 1 },
			{ section: last - 1, to: 3, how: 1 },
		],
		detail,
	});
	skinOf(
		own,
		add,
		(panel) =>
			/^(band|sign)/.test(panel)
				? "gloss"
				: panel === "breath"
					? "trim"
					: paintOrGlass(panel),
		undefined,
		"load",
	);
	return own;
}
/** The flat lower part of each side: a board that goes round over the wheels, and leaves out the doors. */
function skirts(p: Plan, { add }: Bench) {
	const { half, zf, zr, sill, belt, axles, arch, bays, doors, way } = p;
	const y = p.v.tyre / 2;
	const [ends, thick] = [[zf - 0.17, zr + 0.17] as const, 0.03];
	const out = box();
	const dark = box();
	for (const s of [1, -1]) {
		const gaps = s === way ? doors.map((k) => [bays[k]!, bays[k + 1]!]) : [];
		const cuts = [ends[0], ...gaps.flat(), ends[1]] as number[];
		for (let i = 0; i < cuts.length; i += 2) {
			const [from, to] = [cuts[i]!, cuts[i + 1]!];
			if (from - to < 0.02) continue;
			const places: Flat[] = [
				[to, belt],
				[from, belt],
			];
			// Along its lower edge from the front to the rear, over the wheels that are on this stretch
			const foot = (z: number): Flat => [z, sill];
			let open = false;
			for (const z of axles) {
				const a = Math.asin(clamp((sill - y) / arch, -1, 1));
				const round = Array.from({ length: 17 }, (_, k): Flat => {
					const t = mix(a, Math.PI - a, k / 16);
					return [z + arch * Math.cos(t), y + arch * Math.sin(t)];
				}).filter(([at]) => at < from - 0.01 && at > to + 0.01);
				if (!round.length) continue;
				if (!open && round[0]![1] <= sill + 0.02) places.push(foot(from));
				open = true;
				places.push(...round);
			}
			if (!open) places.push(foot(from));
			const [z, low] = places.at(-1)!;
			if (z > to + 0.02 && (low <= sill + 0.02 || !open)) places.push(foot(to));
			plate(
				out,
				places,
				"x",
				s > 0 ? [half - thick, half] : [-half, -half + thick],
				25,
			);
		}
		for (const z of axles) {
			// A dark shell over the wheel, and its inner wall
			const inner = half - 0.68;
			const shell = Array.from({ length: 13 }, (_, k): Flat => {
				const t = (k / 12) * Math.PI;
				return [
					z + (arch + 0.02) * Math.cos(t),
					y + (arch + 0.02) * Math.sin(t),
				];
			});
			const inside = shell.map(([a, b]): Flat => [
				z + (a - z) * 0.97,
				y + (b - y) * 0.97,
			]);
			plate(
				dark,
				[...shell, ...inside.toReversed()],
				"x",
				s > 0 ? [inner, half - 0.02] : [-half + 0.02, -inner],
				40,
			);
			plate(
				dark,
				shell,
				"x",
				s > 0 ? [inner - 0.02, inner] : [-inner, -inner + 0.02],
			);
		}
	}
	add("skirt", "paint", out);
	add("wheel house", "dark", dark);
	const floor = box();
	const level = p.v.floor;
	// Its floor: between the wheels it is narrower. Under it nobody looks through from one side to the other.
	const cuts = [
		zf - 0.2,
		axles[0] + arch,
		axles[0] - arch,
		axles[1] + arch,
		axles[1] - arch,
		zr + 0.2,
	].map((z) => clamp(z, zr + 0.2, zf - 0.2));
	for (let i = 0; i + 1 < cuts.length; i++) {
		const [from, to] = [cuts[i]!, cuts[i + 1]!];
		if (from - to < 0.02) continue;
		const wide = half - (i % 2 ? 0.67 : 0.03);
		block(floor, [-wide, level - 0.05, to], [wide, level, from], 0);
		if (i % 2 === 0)
			block(
				floor,
				[-half + 0.35, sill + 0.02, to],
				[half - 0.35, level - 0.05, from],
				0,
			);
	}
	add("floor", "dark", floor);
}
/** Two leaves of glass in a frame. In a town they glide apart along the side, on a school's bus they turn outwards. */
function doorAt(p: Plan, { add, joints }: Bench, k: number, name: string) {
	const { bays, half, way, head, sill, school } = p;
	const [from, to] = [bays[k]! - 0.02, bays[k + 1]! + 0.02];
	const [low, high] = [school ? sill + 0.02 : 0.34, head + 0.02];
	const middle = (from + to) / 2;
	const [inner, outer] = [way * (half - 0.035), way * (half + 0.004)];
	const rim = 0.045;
	for (const [leaf, a, b, s] of [
		["front", from, middle + 0.004, 1],
		["rear", middle - 0.004, to, -1],
	] as const) {
		const joint = `${name}.${leaf}`;
		const [frame, glass] = [box(), box()];
		for (const z of [a - rim, b])
			block(frame, [inner, low, z], [outer, high, z + rim], 0.006);
		for (const y of [low, mix(low, high, 0.42), high - rim])
			block(
				frame,
				[inner, y, b + rim * 0.5],
				[outer, y + rim, a - rim * 0.5],
				0.004,
			);
		block(
			glass,
			[way * (half - 0.02), low + 0.02, b + 0.02],
			[way * (half - 0.012), high - 0.02, a - 0.02],
			0,
		);
		add(`${joint} frame`, "trim", frame, joint);
		add(`${joint} glass`, "glass", glass, joint);
		joints.push(
			school
				? {
						name: joint,
						at: [way * half, low, s > 0 ? from : to],
						about: [0, -way * s, 0],
						most: 1.45,
					}
				: {
						name: joint,
						at: [way * half, low, s > 0 ? from : to],
						about: unit([way * 0.13, 0, s]),
						most: (from - to) / 2 - 0.05,
						slides: true,
					},
		);
	}
	// What is over it, up to the edge of the roof's side, and a step
	const over = box();
	block(
		over,
		[way * (half - 0.5), sill, to],
		[way * (half - 0.04), sill + 0.04, from],
		0,
	);
	add(`${name} step`, "steel", over);
}
function inside(p: Plan, { add }: Bench) {
	const { half, zf, zr, axles, arch, v, way, belt, doors, bays, school } = p;
	const [seats, wheel, dash, poles] = [box(), box(), box(), box()];
	const sit = v.floor + 0.45;
	// Pairs of seats on both sides of the way through, none before a door
	const step = school ? 0.74 : 0.82;
	const start = zf - (school ? 1.75 : 2.3);
	for (let z = start; z > zr + 0.55; z -= step)
		for (const s of [1, -1]) {
			const blocked =
				s === way &&
				doors.some(
					(k) => z - 0.5 < bays[k]! + 0.1 && z + 0.4 > bays[k + 1]! - 0.1,
				);
			const over = axles.some((at) => Math.abs(z - at) < arch - 0.12);
			if (blocked || (over && !school)) continue;
			seated(
				seats,
				[s * (half - 0.53), sit, z],
				0.86,
				school ? 0.66 : 0.6,
				false,
			);
		}
	const x = -way * half * 0.52;
	seated(seats, [x, sit + 0.05, zf - 0.95], 0.52, 0.62);
	steering(wheel, [x, belt + 0.02, zf - 0.55], unit([0, 0.82, -0.57]), 0.23);
	block(
		dash,
		[-half + 0.12, v.floor, zf - 0.34],
		[
			half - 0.12,
			Math.max(v.floor + 0.2, (school ? belt : Math.min(belt, 1.02)) - 0.03),
			zf - 0.2,
		],
		0.03,
	);
	if (!school)
		for (let k = 1; k < bays.length - 1; k++)
			if (bays[k]! < start + 0.3)
				for (const s of [1, -1])
					post(
						poles,
						[s * 0.36, v.floor, bays[k]!],
						[s * 0.36, p.roof - 0.06, bays[k]!],
						[0.032, 0.032],
						{ sides: 8 },
					);
	add("seats", "seat", seats);
	add("steering wheel", "trim", wheel);
	add("dash", "trim", dash);
	add("poles", "alu", poles);
	under(add, {
		from: zr + 0.3,
		to: v.long / 2 - 0.35,
		half: 0.42,
		y: p.sill + 0.06,
		axles: axles.map((z) => ({ z, y: v.tyre / 2 })),
		track: half - 0.2,
	});
}
function forTown(p: Plan, { add, pair }: Bench, { find }: Shelled) {
	const { half, zf, zr, roof, sill, belt, v, axles, arch, bays, way } = p;
	// Two round lamps on either side in front, and what shows where it will turn
	const [ring, bowl, lit, cover, amber] = [box(), box(), box(), box(), box()];
	const face = find("front", [0, 0], [2, 1]);
	for (const u of [0.9, 0.72]) {
		const { at, look } = face(u, 0.62, -0.006);
		roundLamp(
			{ ring, bowl, lit, cover },
			0.082,
			at,
			unit([look[0] * 0.5, 0, 1]),
		);
	}
	bar(
		amber,
		face,
		[
			[0.68, 0.28],
			[0.94, 0.28],
		],
		0.05,
		0.02,
		-0.012,
		6,
	);
	pair("lamp ring", "chrome", ring);
	pair("lamp bowl", "alu", bowl);
	pair("lamp light", "lit", lit);
	pair("lamp cover", "lens", cover);
	pair("amber", "amber", amber);
	const [bumper, leaf, wipe] = [box(), box(), box()];
	bar(
		bumper,
		face,
		[
			[0, 0.08],
			[1, 0.08],
		],
		0.12,
		0.05,
		-0.02,
		14,
	);
	pair("bumper", "trim", bumper);
	const plateAt = face(0, 0.36, -0.012);
	block(
		leaf,
		[-0.17, plateAt.at[1] - 0.08, plateAt.at[2] - 0.01],
		[0.17, plateAt.at[1] + 0.08, plateAt.at[2]],
		0.002,
	);
	const pane = find("front", [0, 2], [1, 2]);
	bar(
		wipe,
		pane,
		[
			[0.02, 0.06],
			[0.5, 0.42],
		],
		0.016,
		0.014,
		-0.02,
		8,
	);
	bar(
		wipe,
		pane,
		[
			[0.98, 0.06],
			[0.98, 0.5],
		],
		0.016,
		0.014,
		-0.02,
		8,
	);
	pair("wipers", "trim", wipe);
	// Where it goes: a board of small lights over the screen, and one beside the door
	const signs = box();
	const board = find("front", [0, 3], [1, 3]);
	bar(
		signs,
		board,
		[
			[0, 0.5],
			[0.62, 0.5],
		],
		0.1,
		0.01,
		-0.004,
		10,
	);
	pair("sign light", "amber", signs);
	// Slats before its engine, lamps one over the other, a plate
	const [slats, red, glow, orange] = [box(), box(), box(), box()];
	const breath = find("rear", [1, 1], [2, 1]);
	for (let k = 0; k < 9; k++) {
		const y = 0.1 + k * 0.1;
		bar(
			slats,
			breath,
			[
				[0.02, y],
				[1, y],
			],
			0.03,
			0.014,
			-0.008,
			4,
		);
	}
	pair("slats", "dark", slats);
	const low = find("rear", [0, 0], [0, 1]);
	for (const [to, from, till] of [
		[red, 0.62, 0.84],
		[orange, 0.86, 0.95],
		[glow, 0.5, 0.6],
	] as const)
		bar(
			to,
			low,
			[
				[0.55, from],
				[0.55, till],
			],
			0.14,
			0.02,
			-0.012,
			4,
		);
	pair("tail lens", "red", red);
	pair("tail light", "lit", glow);
	pair("tail amber", "amber", orange);
	const behind = find("rear", [2, 0], [2, 0])(1, 0.7, -0.004).at;
	block(
		leaf,
		[-0.17, behind[1] - 0.08, behind[2] - 0.01],
		[0.17, behind[1] + 0.08, behind[2]],
		0.002,
	);
	add("plates", "plate", leaf);
	const rear = box();
	block(
		rear,
		[-half + 0.05, sill - 0.02, zr - 0.06],
		[half - 0.05, sill + 0.14, zr + 0.05],
		0.03,
	);
	add("rear bumper", "trim", rear);
	// A band along the sides, over the wheels and up to the doors
	const band = box();
	for (const s of [1, -1]) {
		const gaps = s === way ? p.doors.map((k) => [bays[k]!, bays[k + 1]!]) : [];
		const cuts = [zf - 0.2, ...gaps.flat(), zr + 0.2] as number[];
		const y = Math.min(belt - 0.07, v.tyre / 2 + arch + 0.03);
		for (let i = 0; i < cuts.length; i += 2)
			if (cuts[i]! - cuts[i + 1]! > 0.05)
				block(
					band,
					[s * (half - 0.01), y, cuts[i + 1]!],
					[s * (half + 0.003), Math.max(y + 0.03, belt - 0.02), cuts[i]!],
					0,
				);
	}
	add("side band", "second", band);
	// What cools it, on the roof, and mirrors on arms before the corners
	const cool = box();
	const middle = clamp(axles[0] - 1.6, zr + 1.6, zf - 1.8);
	boxed(
		cool,
		cornered(1.7, 2.3, 0.2, 4),
		rounds([
			[0, roof - 0.05],
			[-0.03, v.high - 0.03, 0.04],
			[-0.1, v.high],
		]),
	);
	for (let i = 2; i < cool.position.length; i += 3) cool.position[i]! += middle;
	add("cooler", "load", cool);
	mirrors(p, add, zf - 0.02, roof - 0.32);
}
function mirrors(p: Plan, add: Bench["add"], z: number, y: number) {
	const [shell, glass] = [box(), box()];
	for (const s of [1, -1]) {
		const x = s * (p.half + 0.12);
		swept(
			shell,
			line([
				[s * (p.half - 0.08), y, z - 0.1],
				[s * (p.half + 0.06), y + 0.02, z + 0.1],
				[x, y - 0.1, z + 0.14],
			]),
			[0.035, 0.035],
			{ rows: 10, sides: 8 },
		);
		block(
			shell,
			[x - 0.11, y - 0.55, z + 0.1],
			[x + 0.11, y - 0.12, z + 0.19],
			0.03,
		);
		block(
			glass,
			[x - 0.09, y - 0.53, z + 0.094],
			[x + 0.09, y - 0.14, z + 0.102],
			0.002,
		);
	}
	add("mirror", "trim", shell);
	add("mirror glass", "chrome", glass);
}
function forSchool(p: Plan, { add, joints }: Bench, { find }: Shelled) {
	const { half, zf, zr, sill, belt, head, roof, v, arch, way, bays, doors } = p;
	// Rails along its sides, that keep it from being pushed in
	const rails = box();
	const top = v.tyre / 2 + arch + 0.05;
	for (const s of [1, -1]) {
		const gaps = s === way ? doors.map((k) => [bays[k]!, bays[k + 1]!]) : [];
		const cuts = [zf - 0.2, ...gaps.flat(), zr + 0.18] as number[];
		for (const y of [top, mix(top, belt, 0.5), belt - 0.05])
			for (let i = 0; i < cuts.length; i += 2)
				if (cuts[i]! - cuts[i + 1]! > 0.1)
					block(
						rails,
						[s * (half - 0.01), y, cuts[i + 1]!],
						[s * (half + 0.012), y + 0.055, cuts[i]!],
						0.006,
					);
	}
	add("rub rails", "trim", rails);
	// Lamps that flash, two by two at each end over its windows
	const [hoods, red, amber] = [box(), box(), box()];
	const y = mix(head, roof, 0.42);
	for (const [end, z] of [
		["front", 1],
		["rear", -1],
	] as const) {
		const on = find(end, [0, 3], [2, 3]);
		for (const [out, u] of [
			[red, 0.86],
			[amber, 0.66],
		] as const) {
			const { at } = on(end === "front" ? u : 1 - u, 0.5);
			for (const s of [1, -1]) {
				const spot: V = [s * Math.abs(at[0]), y, at[2] + z * 0.005];
				const [hood, lens] = [box(), box()];
				spun(
					hood,
					rounds([
						[0.115, -0.05],
						[0.115, 0.03, 0.006],
						[0.1, 0.03, 0.004],
						[0.098, 0.004],
					]),
					24,
				);
				spun(
					lens,
					rounds([
						[0.1, 0],
						[0.09, 0.02, 0.012],
						[0, 0.028],
					]),
					24,
				);
				set(hoods, hood, spot, [0, 0, z], [0, 1, 0]);
				set(out, lens, spot, [0, 0, z], [0, 1, 0]);
			}
		}
	}
	add("flash hoods", "trim", hoods);
	add("flash red", "red", red);
	add("flash amber", "amber", amber);
	// The arm that tells others to stop: eight-cornered, on the side away from the door
	const stopAt: V = [-way * (half + 0.02), belt - 0.28, bays[1]! - 0.1];
	const eight = (far: number): Flat[] =>
		Array.from({ length: 8 }, (_, k): Flat => {
			const t = ((k + 0.5) / 8) * Math.PI * 2;
			return [
				stopAt[2] - 0.34 + far * Math.cos(t),
				stopAt[1] + far * Math.sin(t),
			];
		});
	const [rim, sign, arm] = [box(), box(), box()];
	const x = stopAt[0];
	const thick = (a: number): [number, number] => [x - a, x + a];
	plate(rim, eight(0.245), "x", thick(0.006));
	plate(sign, eight(0.22), "x", thick(0.009));
	for (const dy of [0.08, -0.12])
		block(
			arm,
			[x - 0.012, stopAt[1] + dy, stopAt[2] - 0.2],
			[x + 0.012, stopAt[1] + dy + 0.04, stopAt[2] + 0.02],
			0.004,
		);
	add("stop rim", "load", rim, "stop");
	add("stop sign", "red", sign, "stop");
	add("stop arm", "trim", arm, "stop");
	joints.push({ name: "stop", at: stopAt, about: [0, way, 0], most: 1.5 });
	// Behind: lamps, a plate, a handle on the door there, and a bumper
	const [lens, glow, leaf, grip, bumper] = [box(), box(), box(), box(), box()];
	for (const s of [1, -1]) {
		for (const [to, up, far] of [
			[lens, belt - 0.24, 0.085],
			[glow, belt - 0.46, 0.06],
		] as const) {
			const piece = box();
			spun(
				piece,
				rounds([
					[far, -0.01],
					[far, 0.02, 0.01],
					[0, 0.028],
				]),
				22,
			);
			set(
				to,
				piece,
				[s * (half - 0.26), up, zr + 0.052],
				[0, 0, -1],
				[0, 1, 0],
			);
		}
	}
	block(
		leaf,
		[half * 0.55, sill + 0.24, zr + 0.03],
		[half * 0.55 + 0.3, sill + 0.4, zr + 0.044],
		0.002,
	);
	block(grip, [0.2, belt - 0.2, zr], [0.4, belt - 0.16, zr + 0.06], 0.008);
	block(
		bumper,
		[-half + 0.02, sill - 0.04, zr - 0.06],
		[half - 0.02, sill + 0.18, zr + 0.06],
		0.02,
	);
	add("tail lens", "red", lens);
	add("tail amber", "amber", glow);
	add("plates", "plate", leaf);
	add("handle", "trim", grip);
	add("rear bumper", "trim", bumper);
	const wipe = box();
	const pane = find("front", [0, 2], [1, 2]);
	bar(
		wipe,
		pane,
		[
			[0.1, 0.05],
			[0.72, 0.3],
		],
		0.016,
		0.014,
		-0.02,
		6,
	);
	add("wipers", "trim", wipe);
}
/** Its engine before the body: a bonnet, wings over the wheels, lamps beside the grille, and a black bumper. */
function nosed(p: Plan, { add, pair, joints }: Bench, detail: number) {
	const { half, zf, axles, v, belt } = p;
	const front = v.long / 2;
	const r = v.tyre / 2;
	const [low, high] = [r + 0.12, belt - 0.02];
	const at = (z: number, x: number, y: number): Section => ({
		z,
		at: [
			[x, low],
			[x + 0.015, mix(low, y, 0.5)],
			[x - 0.01, y - 0.12],
			[x * 0.72, y - 0.02],
			[0, y],
		],
	});
	const nose = front - 0.12;
	const own = shelled({
		sections: [
			at(nose, half * 0.5, high - 0.2),
			at(nose - 0.12, half * 0.52, high - 0.13),
			at(mix(zf, nose, 0.4), half * 0.62, high - 0.05),
			at(zf + 0.12, half * 0.76, high),
			at(zf - 0.12, half * 0.82, high + 0.02),
		],
		rail: 2,
		front: [0.03, 0.05, 0.03],
		side: (s, l) => (s < 3 && l > 0 ? "bonnet" : "cowl"),
		end: (_which, k, l) => (k < 1 && l < 2 ? "grille" : "bonnet"),
		sharp: [
			{ level: 2, how: 0.7 },
			{ section: 0, how: 0.8 },
		],
		detail,
	});
	skinOf(
		own,
		add,
		(panel) => (panel === "grille" ? "dark" : "paint"),
		(panel) => (/^(bonnet|grille)/.test(panel) ? "bonnet" : undefined),
		"dark",
		"nose ",
	);
	const bars = box();
	const mouth = own.find("front", [0, 0], [0, 1]);
	for (let k = 0; k < 8; k++)
		bar(
			bars,
			mouth,
			[
				[0, 0.08 + k * 0.12],
				[0.98, 0.08 + k * 0.12],
			],
			0.022,
			0.03,
			-0.006,
			6,
		);
	pair("grille bars", "trim", bars, "bonnet");
	// (All of it tips forward, about its lower front edge.)
	joints.push({
		name: "bonnet",
		at: [0, low, nose + 0.02],
		about: [1, 0, 0],
		most: 0.75,
	});
	const [z, top] = [axles[0], v.tyre + 0.13];
	const reach = Math.min(front - 0.08 - z, r + 0.4);
	const back = Math.max(zf + 0.02 - z, -r - 0.3);
	const outer = half - 0.02;
	winged(
		pair,
		"front wing",
		"paint",
		[
			{
				z: z + reach,
				y: r + 0.02,
				in: half * 0.42,
				out: outer - 0.1,
				hangs: 0.03,
			},
			{
				z: z + reach * 0.97,
				y: top * 0.72,
				in: half * 0.42,
				out: outer - 0.03,
				hangs: 0.08,
			},
			{
				z: z + reach * 0.7,
				y: top * 0.95,
				in: half * 0.44,
				out: outer,
				hangs: 0.1,
			},
			{ z, y: top + 0.03, in: half * 0.48, out: outer, hangs: 0.09 },
			{
				z: z + back * 0.62,
				y: top * 0.95,
				in: half * 0.55,
				out: outer,
				hangs: 0.08,
			},
			{
				z: z + back * 0.98,
				y: top * 0.66,
				in: half * 0.55,
				out: outer,
				hangs: 0.05,
			},
			{
				z: z + back,
				y: p.sill + 0.02,
				in: half * 0.55,
				out: outer,
				hangs: 0.03,
			},
		],
		{ crown: 0.03, detail },
	);
	const [ring, bowl, lit, cover, amber] = [box(), box(), box(), box(), box()];
	roundLamp(
		{ ring, bowl, lit, cover },
		0.1,
		[half * 0.72, top * 0.76, z + reach * 0.985],
		[0, 0, 1],
	);
	const turn = box();
	spun(
		turn,
		rounds([
			[0.05, -0.03],
			[0.05, 0.015, 0.008],
			[0, 0.022],
		]),
		18,
	);
	set(
		amber,
		turn,
		[half * 0.72, top * 0.98, z + reach * 0.74],
		unit([0, 0.5, 1]),
	);
	pair("lamp ring", "chrome", ring);
	pair("lamp bowl", "alu", bowl);
	pair("lamp light", "lit", lit);
	pair("lamp cover", "lens", cover);
	pair("amber", "amber", amber);
	const [bumper, leaf, rails, arms, glass] = [
		box(),
		box(),
		box(),
		box(),
		box(),
	];
	block(
		bumper,
		[-half + 0.06, r - 0.08, front - 0.09],
		[half - 0.06, r + 0.17, front],
		0.03,
	);
	block(
		leaf,
		[-0.15, r - 0.02, front - 0.004],
		[0.15, r + 0.13, front + 0.004],
		0.002,
	);
	for (const s of [1, -1])
		block(
			rails,
			[s * 0.36, r - 0.06, zf - 0.3],
			[s * 0.44, r + 0.12, front - 0.05],
			0.004,
		);
	block(
		rails,
		[-0.4, r + 0.05, zf],
		[0.4, Math.max(r + 0.12, high - 0.35), nose - 0.25],
		0.02,
	);
	add("bumper", "trim", bumper);
	add("front plate", "plate", leaf);
	add("engine", "dark", rails);
	// Mirrors on the wings, for the driver to see who is before the nose, and others beside the body
	for (const s of [1, -1]) {
		const foot: V = [s * half * 0.72, top, z + reach * 0.5];
		const head: V = [s * (half - 0.02), top + 0.62, z + reach * 0.6];
		swept(
			arms,
			line([foot, [foot[0], foot[1] + 0.35, foot[2]], head]),
			[0.025, 0.025],
			{ rows: 8, sides: 6 },
		);
		const round = box();
		spun(
			round,
			rounds([
				[0, -0.06],
				[0.1, -0.03, 0.04],
				[0.11, 0, 0.01],
				[0, 0.002],
			]),
			20,
		);
		set(arms, round, head, [0, -0.1, -1], [0, 1, 0]);
		const face = box();
		spun(
			face,
			rounds([
				[0.1, 0.003],
				[0, 0.012],
			]),
			20,
		);
		set(glass, face, head, [0, -0.1, -1], [0, 1, 0]);
		const x = s * (half + 0.13);
		const y = belt + 0.35;
		post(
			arms,
			[s * (half - 0.05), y + 0.1, zf - 0.12],
			[x, y + 0.1, zf + 0.12],
			[0.03, 0.03],
			{ sides: 8 },
		);
		block(
			arms,
			[x - 0.09, y - 0.1, zf + 0.08],
			[x + 0.09, y + 0.3, zf + 0.14],
			0.02,
		);
		block(
			glass,
			[x - 0.075, y - 0.08, zf + 0.075],
			[x + 0.075, y + 0.28, zf + 0.082],
			0.002,
		);
	}
	add("mirror", "trim", arms);
	add("mirror glass", "chrome", glass);
}
