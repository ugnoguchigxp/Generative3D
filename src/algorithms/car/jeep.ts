/** A small car for rough ground: a tub like a box, a flat nose with round lamps, black wings that stand off it, and a roof that comes off. */
import {
	block,
	plate,
	post,
	line,
	swept,
	type Flat,
	type Solid,
} from "../solid";
import { unit, type V } from "../vector";
import { roundLamp, seated, steering } from "./fittings";
import { paints } from "./frame";
import {
	doorJoints,
	eachDoor,
	movesOf,
	older,
	oneOf,
	paintOrGlass,
	sizesOf,
	under,
	type Bench,
} from "./older";
import { box, set } from "./panels";
import { shelled, skinOf, type Section, type Spot } from "./shell";
import { wheeled } from "./wheels";

const values = {
	...sizesOf({
		long: 3.96,
		wide: 1.877,
		high: 1.82,
		between: 2.46,
		front: 0.74,
		tyre: 0.81,
	}),
	top: oneOf("its roof: there, or taken off with the windows", "on", [
		"on",
		"off",
	]),
	paint: oneOf("its colour", "sand", paints),
};
const AXLES = [1.24, -1.22] as const;

export const jeep = older(
	values,
	{ kind: "five", wide: 0.25, share: 0.6, out: [0.79, 0.79] },
	(to, { top }, detail) => {
		const { add, pair, joints } = to;
		tub(to, detail);
		joints.push(
			...doorJoints([0.75, 0.8, 0.5]),
			{ name: "bonnet", at: [0, 1.15, 0.78], about: [-1, 0, 0], most: 0.9 },
			{ name: "gate", at: [-0.7, 0.8, -1.86], about: [0, 1, 0], most: 1.4 },
		);
		nose(to);
		wings(to);
		screen(to);
		inside(to, top === "off");
		if (top === "on") roofOf(to, detail);

		// Behind: a spare wheel on the gate, upright lamps, a bar to step on
		const spare = wheeled("five", 0.4, 0.25, 0.6);
		for (const [piece, stuff] of [
			["tyre", "rubber"],
			["rim", "alu"],
			["dark", "dark"],
		] as const) {
			const own = box();
			set(own, spare[piece], [0.06, 0.99, -2.02], [0, 0, -1], [0, 1, 0]);
			add(`spare ${piece}`, stuff, own, "gate");
		}
		const arm = box();
		block(arm, [-0.1, 0.85, -1.92], [0.22, 1.12, -1.86], 0.01);
		add("spare arm", "dark", arm, "gate");
		const [boxes, red, white] = [box(), box(), box()];
		block(boxes, [0.655, 0.84, -1.9], [0.8, 1.09, -1.84], 0.012);
		block(red, [0.672, 0.86, -1.906], [0.784, 1.07, -1.89], 0.006);
		block(white, [0.7, 0.93, -1.91], [0.756, 0.98, -1.9], 0.003);
		pair("tail rings", "trim", boxes);
		pair("tail lens", "red", red);
		pair("tail light", "lit", white);
		const bar = box();
		block(bar, [-0.8, 0.47, -1.98], [0.8, 0.62, -1.84], 0.03);
		add("rear bumper", "trim", bar);
		const leaf = box();
		block(leaf, [-0.62, 0.66, -1.885], [-0.3, 0.8, -1.872], 0.002);
		add("plate", "plate", leaf, "gate");

		under(add, {
			from: -1.8,
			to: 1.7,
			half: 0.5,
			y: 0.5,
			axles: AXLES.map((z) => ({ z, y: 0.4 })),
			track: 0.76,
		});
		return { high: 1.82 };
	},
);

/** Its sides are flat; over the rear wheels an opening is left in them, that narrows upwards. */
function tub({ add, pair }: Bench, detail: number) {
	const lines: readonly (readonly [
		z: number,
		half: number,
		sill: number,
		belt: number,
		top: number,
		low?: number,
		mid?: number,
	])[] = [
		[1.78, 0.58, 0.56, 1.06, 1.09],
		[1.7, 0.585, 0.56, 1.065, 1.1],
		[1.2, 0.63, 0.54, 1.085, 1.125],
		[0.8, 0.7, 0.52, 1.11, 1.15],
		[0.7, 0.755, 0.5, 1.12, 1.155],
		[0.52, 0.76, 0.5, 1.12, 1.155],
		[0.44, 0.76, 0.5, 1.12, 1.155],
		[-0.42, 0.76, 0.5, 1.12, 1.12],
		[-0.5, 0.76, 0.5, 1.12, 1.12],
		[-0.8, 0.76, 0.5, 1.12, 1.12, 0.14, 0],
		[-1.64, 0.76, 0.5, 1.12, 1.12, -0.12, 0],
		[-1.82, 0.76, 0.52, 1.12, 1.12],
		[-1.86, 0.75, 0.53, 1.12, 1.12],
	];
	const own = shelled({
		sections: lines.map(
			([z, x, sill, belt, top, low = 0, mid = 0]): Section => ({
				z,
				at: [
					[x - 0.012, sill, low],
					[x + 0.006, 0.9, mid],
					[x, belt - 0.03],
					[x - 0.02, belt],
					[x * 0.55, top - 0.01],
					[0, top],
				],
			}),
		),
		rail: 3,
		front: [0, 0.006, 0.01, 0],
		rear: [0, 0, 0, 0],
		side(s, l) {
			if (s < 3 && l > 1) return "bonnet";
			if (l > 2) return s < 6 ? "body" : "";
			if (s === 5 || s === 6) return "door1.";
			if (s === 9 && l === 0) return "";
			return "body";
		},
		end: (which) => (which === "rear" ? "gate" : "body"),
		sharp: [
			{ level: 0, how: 3 },
			{ level: 2, how: 1 },
			{ level: 3, how: 2 },
			{ section: 0, how: 1.4 },
			{ section: 12, how: 1.6 },
			{ section: 9, to: 1, how: 3 },
			{ section: 10, to: 1, how: 3 },
			{ level: 1, from: 9, to: 10, how: 3 },
		],
		detail,
	});
	skinOf(own, add, paintOrGlass, (panel) =>
		panel === "gate" ? "gate" : movesOf(panel),
	);
	const [house, floor, hinges, handle] = [box(), box(), box(), box()];
	block(house, [0.5, 0.5, -1.74], [0.52, 1.0, -0.68], 0);
	block(house, [0.5, 0.92, -1.72], [0.75, 0.94, -0.72], 0);
	pair("wheel house", "dark", house);
	block(floor, [-0.74, 0.54, -1.83], [0.74, 0.57, 0.7], 0);
	block(floor, [-0.5, 0.57, 0.7], [0.5, 1.02, 0.76], 0);
	add("tub floor", "trim", floor);
	for (const y of [0.68, 0.98])
		block(hinges, [0.758, y, 0.5], [0.785, y + 0.05, 0.6], 0.006);
	pair("hinges", "paint", hinges);
	block(handle, [0.758, 0.985, -0.36], [0.79, 1.02, -0.2], 0.01);
	eachDoor(add, "handle", "trim", handle);
	const latch = box();
	block(latch, [0.6, 1.03, 1.5], [0.63, 1.075, 1.54], 0.005);
	pair("latches", "trim", latch);
}
/** Openings side by side, a round lamp on either side of them, and a bar of steel before all of it. */
function nose({ add, pair }: Bench) {
	const [slots, edges] = [box(), box()];
	for (let k = 0; k < 6; k++) {
		const x = (k - 2.5) * 0.088;
		block(edges, [x - 0.034, 0.7, 1.775], [x + 0.034, 1.0, 1.796], 0.006);
		block(slots, [x - 0.026, 0.71, 1.78], [x + 0.026, 0.99, 1.798], 0.004);
	}
	add("grille", "dark", slots);
	add("grille frame", "paint", edges);
	const [ring, bowl, lit, cover] = [box(), box(), box(), box()];
	roundLamp({ ring, bowl, lit, cover }, 0.092, [0.405, 0.88, 1.79], [0, 0, 1]);
	pair("lamp ring", "trim", ring);
	pair("lamp bowl", "alu", bowl);
	pair("lamp light", "lit", lit);
	pair("lamp cover", "lens", cover);
	const [bumper, hooks, front] = [box(), box(), box()];
	block(bumper, [-0.78, 0.5, 1.84], [0.78, 0.64, 1.98], 0.025);
	for (const s of [1, -1])
		block(bumper, [s * 0.3, 0.48, 1.6], [s * 0.4, 0.62, 1.9], 0.01);
	block(bumper, [-0.55, 0.54, 1.72], [0.55, 0.66, 1.84], 0.01);
	for (const s of [1, -1])
		swept(
			hooks,
			line([
				[s * 0.48, 0.63, 1.88],
				[s * 0.48, 0.69, 1.89],
				[s * 0.48, 0.69, 1.95],
				[s * 0.48, 0.64, 1.96],
			]),
			[0.026, 0.02],
			{ rows: 12, sides: 8, up: [1, 0, 0] },
		);
	block(front, [-0.17, 0.52, 1.978], [0.17, 0.62, 1.988], 0.002);
	add("bumper", "trim", bumper);
	add("hooks", "red", hooks);
	add("front plate", "plate", front);
}
function wings({ pair }: Bench) {
	const [wings, amber, step] = [box(), box(), box()];
	/** A flat strip that goes round a wheel in straight stretches: its places, and how thick it is. */
	const strip = (
		out: Solid,
		x: readonly [number, number],
		outer: readonly Flat[],
		inner: readonly Flat[],
	) => plate(out, [...outer, ...inner.toReversed()], "x", x, 10);
	strip(
		wings,
		[0.56, 0.9385],
		[
			[1.88, 0.8],
			[1.74, 0.975],
			[0.98, 0.975],
			[0.72, 0.6],
		],
		[
			[1.82, 0.78],
			[1.715, 0.915],
			[1.01, 0.915],
			[0.78, 0.59],
		],
	);
	strip(
		wings,
		[0.735, 0.9385],
		[
			[-0.62, 0.6],
			[-0.8, 0.975],
			[-1.64, 0.975],
			[-1.8, 0.68],
		],
		[
			[-0.68, 0.59],
			[-0.84, 0.915],
			[-1.6, 0.915],
			[-1.74, 0.67],
		],
	);
	block(amber, [0.74, 0.865, 1.83], [0.88, 0.9, 1.85], 0.006);
	block(step, [0.7, 0.42, -0.5], [0.86, 0.47, 0.64], 0.02);
	const legs = box();
	for (const z of [-0.36, 0.5])
		block(legs, [0.4, 0.44, z], [0.72, 0.5, z + 0.05], 0.004);
	pair("wings", "trim", wings);
	pair("amber", "amber", amber);
	pair("step", "trim", step);
	pair("step arms", "dark", legs);
}
const LEAN = 0.5;
function screen({ add }: Bench) {
	const [frame, glass, wipe] = [box(), box(), box()];
	const up = unit([0, Math.sin(LEAN), Math.cos(LEAN)]);
	const [piece, pane, arms] = [box(), box(), box()];
	// (Drawn lying: its upper edge is towards +z.)
	const high = 0.69;
	for (const s of [1, -1])
		block(piece, [s * 0.655, -0.02, 0], [s * 0.715, 0.02, high], 0.01);
	for (const z of [0, high - 0.06])
		block(piece, [-0.7, -0.02, z], [0.7, 0.02, z + 0.06], 0.01);
	block(pane, [-0.66, -0.004, 0.05], [0.66, 0.004, high - 0.05], 0.001);
	for (const s of [1, -1])
		post(arms, [s * 0.06, 0.03, 0.03], [s * 0.5, 0.012, 0.12], [0.012, 0.01], {
			sides: 6,
		});
	const at: V = [0, 1.13, 0.72];
	set(frame, piece, at, up, [0, 1, 0]);
	set(glass, pane, at, up, [0, 1, 0]);
	set(wipe, arms, at, up, [0, 1, 0]);
	add("screen frame", "paint", frame);
	add("screen", "glass", glass);
	add("wipers", "trim", wipe);
	const mirror = box();
	block(mirror, [0.86, 1.13, 0.4], [1.02, 1.3, 0.47], 0.02);
	post(mirror, [0.74, 1.13, 0.44], [0.88, 1.17, 0.44], [0.04, 0.04], {
		sides: 8,
	});
	eachDoor(add, "mirror", "trim", mirror);
	const shine = box();
	block(shine, [0.875, 1.145, 0.396], [1.005, 1.285, 0.4], 0.001);
	eachDoor(add, "mirror glass", "chrome", shine);
}
function inside({ add }: Bench, bare: boolean) {
	const [seats, dash, wheel, cage] = [box(), box(), box(), box()];
	for (const x of [0.36, -0.36]) seated(seats, [x, 0.86, -0.06], 0.5, 0.58);
	seated(seats, [0, 0.86, -0.95], 0.98, 0.5);
	block(dash, [-0.7, 0.86, 0.42], [0.7, 1.12, 0.6], 0.03);
	steering(wheel, [0.36, 1.06, 0.3], unit([0, 0.45, -0.88]));
	// Tubes to keep one's head by if it rolls over
	const side = (s: number): V[] => [
		[s * 0.66, 0.6, -0.5],
		[s * 0.64, 1.3, -0.5],
		[s * 0.58, 1.68, -0.5],
	];
	swept(
		cage,
		line([...side(1), [0, 1.715, -0.5], ...side(-1).toReversed()]),
		[0.05, 0.05],
		{ rows: 30, sides: 10, up: [0, 0, 1] },
	);
	for (const s of [1, -1]) {
		swept(
			cage,
			line([
				[s * 0.6, 1.66, 0.36],
				[s * 0.6, 1.68, -0.5],
				[s * 0.6, 1.64, -1.35],
				[s * 0.64, 1.3, -1.62],
				[s * 0.66, 0.7, -1.72],
			]),
			[0.05, 0.05],
			{ rows: 26, sides: 10, up: [1, 0, 0] },
		);
	}
	if (bare)
		swept(
			cage,
			line([
				[-0.6, 1.63, -1.38],
				[0, 1.65, -1.4],
				[0.6, 1.63, -1.38],
			]),
			[0.045, 0.045],
			{ rows: 12, sides: 10 },
		);
	add("seats", "seat", seats);
	add("dash", "trim", dash);
	add("steering wheel", "trim", wheel);
	add("cage", "trim", cage);
}
/** A black roof with windows round it; those of the doors go with the doors. */
function roofOf({ add }: Bench, detail: number) {
	const at = (z: number, belt: number, y = 1.76, x = 0): Section => ({
		z,
		at: [
			[0.752 - x, 1.12, belt],
			[0.748 - x, 1.155, belt * 0.93],
			[0.69 - x, 1.645, belt * 0.16],
			[0.672 - x, y - 0.03],
			[0.59 - x, y + 0.03],
			[0.3, y + 0.055],
			[0, y + 0.06],
		] as readonly Spot[],
	});
	const own = shelled({
		sections: [
			at(0.4, 0.31, 1.75),
			at(0.34, 0.3),
			at(-0.38, 0),
			at(-0.42, 0),
			at(-0.56, 0),
			at(-1.62, -0.06, 1.75),
			at(-1.74, -0.09, 1.745),
			at(-1.78, -0.07, 1.74, 0.01),
		],
		rail: 4,
		rear: [0, 0, 0, 0, 0],
		side(s, l) {
			if (l < 3 && s < 3)
				return l === 1 && s === 1 ? "door1glass." : "door1frame.";
			if (l === 1 && s === 4) return "glass.";
			return "roof";
		},
		end: (_which, k, l) => (l === 1 && k < 2 ? "rearglass" : "roof"),
		sharp: [
			{ level: 4, how: 0.8 },
			{ section: 7, how: 1.5 },
			{ level: 3, how: 1 },
		],
		detail,
	});
	skinOf(
		own,
		add,
		(panel) => (/glass/.test(panel) ? "glass" : "cloth"),
		movesOf,
		"cloth",
		"top ",
	);
}
