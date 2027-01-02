/** A small round car of about 1950, its engine behind: a window in two halves over that, and wings that stand off the body. */
import { block, line, post, rounds, spun, swept } from "../solid";
import { unit } from "../vector";
import { roundLamp, seated, steering } from "./fittings";
import { paints } from "./frame";
import {
	across,
	doorJoints,
	eachDoor,
	LEVEL,
	movesOf,
	older,
	oneOf,
	paintOrGlass,
	RAIL,
	roundSection,
	sizesOf,
	under,
	type Round,
} from "./older";
import { bar, box, set } from "./panels";
import { shelled, skinOf, winged, type Rib } from "./shell";

const values = {
	...sizesOf({
		long: 4.07,
		wide: 1.54,
		high: 1.5,
		between: 2.4,
		front: 0.78,
		tyre: 0.66,
	}),
	rear: oneOf("its rear window: in two halves, or one", "split", [
		"split",
		"one",
	]),
	paint: oneOf("its colour", "moss", paints),
};
/** The names of its sections, from the nose to the tail: what lies between one and the next goes by the first of them. */
const names = [
	"nose",
	"lid",
	"lid1",
	"lid2",
	"cowl",
	"screen",
	"screen1",
	"roof",
	"door",
	"post",
	"quarter",
	"back",
	"window",
	"window1",
	"engine",
	"engine1",
	"end",
] as const;
const at = (name: (typeof names)[number]) => names.indexOf(name);
const rounded = (
	z: number,
	[sx, sy]: readonly [number, number],
	[mx, my]: readonly [number, number],
	[bx, by]: readonly [number, number],
	[rx, ry]: readonly [number, number],
	[ix, iy]: readonly [number, number],
	top: number,
	ahead: readonly [low: number, belt: number] = [0, 0],
): Round => ({
	z,
	sill: [sx, sy, ahead[0]],
	mid: [mx, my, ahead[0]],
	belt: [bx, by, ahead[1]],
	rail: [rx, ry],
	inner: [ix, iy],
	top,
});
const body: readonly Round[] = [
	rounded(
		1.93,
		[0.2, 0.36],
		[0.23, 0.4],
		[0.24, 0.46],
		[0.2, 0.52],
		[0.14, 0.545],
		0.56,
	),
	rounded(
		1.75,
		[0.34, 0.32],
		[0.37, 0.42],
		[0.38, 0.58],
		[0.32, 0.69],
		[0.22, 0.74],
		0.765,
	),
	rounded(
		1.42,
		[0.45, 0.3],
		[0.48, 0.45],
		[0.48, 0.73],
		[0.41, 0.85],
		[0.28, 0.905],
		0.93,
	),
	rounded(
		1.05,
		[0.53, 0.29],
		[0.56, 0.47],
		[0.56, 0.83],
		[0.48, 0.95],
		[0.33, 1.0],
		1.025,
	),
	rounded(
		0.72,
		[0.61, 0.28],
		[0.65, 0.49],
		[0.645, 0.9],
		[0.575, 0.99],
		[0.44, 1.035],
		1.055,
	),
	rounded(
		0.65,
		[0.625, 0.27],
		[0.665, 0.5],
		[0.66, 0.92],
		[0.582, 1.01],
		[0.52, 1.045],
		1.075,
		[-0.06, -0.03],
	),
	rounded(
		0.4,
		[0.64, 0.27],
		[0.685, 0.5],
		[0.675, 0.935],
		[0.55, 1.33],
		[0.475, 1.385],
		1.425,
		[0.08, 0.13],
	),
	rounded(
		0.34,
		[0.642, 0.27],
		[0.69, 0.5],
		[0.68, 0.935],
		[0.548, 1.355],
		[0.46, 1.42],
		1.46,
		[0.02, 0.07],
	),
	rounded(
		-0.26,
		[0.645, 0.27],
		[0.7, 0.5],
		[0.69, 0.93],
		[0.555, 1.375],
		[0.44, 1.47],
		1.515,
	),
	rounded(
		-0.31,
		[0.645, 0.27],
		[0.7, 0.5],
		[0.69, 0.93],
		[0.555, 1.37],
		[0.44, 1.468],
		1.514,
	),
	rounded(
		-0.39,
		[0.64, 0.27],
		[0.695, 0.5],
		[0.687, 0.93],
		[0.552, 1.362],
		[0.44, 1.463],
		1.51,
	),
	rounded(
		-0.86,
		[0.61, 0.28],
		[0.66, 0.5],
		[0.655, 0.925],
		[0.53, 1.29],
		[0.41, 1.405],
		1.455,
	),
	rounded(
		-1.12,
		[0.57, 0.29],
		[0.625, 0.5],
		[0.62, 0.9],
		[0.505, 1.195],
		[0.375, 1.32],
		1.372,
	),
	rounded(
		-1.36,
		[0.53, 0.3],
		[0.58, 0.5],
		[0.575, 0.85],
		[0.47, 1.065],
		[0.345, 1.18],
		1.23,
	),
	rounded(
		-1.44,
		[0.51, 0.3],
		[0.56, 0.49],
		[0.555, 0.82],
		[0.455, 1.01],
		[0.33, 1.115],
		1.165,
	),
	rounded(
		-1.76,
		[0.42, 0.32],
		[0.46, 0.46],
		[0.45, 0.66],
		[0.37, 0.78],
		[0.27, 0.855],
		0.89,
	),
	rounded(
		-1.93,
		[0.3, 0.35],
		[0.32, 0.42],
		[0.31, 0.51],
		[0.26, 0.57],
		[0.18, 0.6],
		0.615,
	),
];
const frontWing: readonly Rib[] = [
	{ z: 1.885, y: 0.4, in: 0.2, out: 0.7, hangs: 0.05 },
	{ z: 1.86, y: 0.56, in: 0.2, out: 0.735, hangs: 0.16 },
	{ z: 1.7, y: 0.74, in: 0.28, out: 0.76, hangs: 0.24 },
	{ z: 1.42, y: 0.815, in: 0.4, out: 0.77, hangs: 0.24 },
	{ z: 1.1, y: 0.75, in: 0.46, out: 0.77, hangs: 0.2 },
	{ z: 0.88, y: 0.55, in: 0.54, out: 0.77, hangs: 0.12 },
	{ z: 0.76, y: 0.36, in: 0.58, out: 0.77, hangs: 0.03 },
];
const rearWing: readonly Rib[] = [
	{ z: -0.62, y: 0.36, in: 0.58, out: 0.77, hangs: 0.03 },
	{ z: -0.72, y: 0.56, in: 0.52, out: 0.77, hangs: 0.12 },
	{ z: -0.92, y: 0.75, in: 0.48, out: 0.77, hangs: 0.2 },
	{ z: -1.2, y: 0.815, in: 0.42, out: 0.77, hangs: 0.24 },
	{ z: -1.5, y: 0.735, in: 0.36, out: 0.76, hangs: 0.24 },
	{ z: -1.75, y: 0.56, in: 0.24, out: 0.735, hangs: 0.18 },
	{ z: -1.84, y: 0.38, in: 0.24, out: 0.7, hangs: 0.05 },
];

export const beetle = older(
	values,
	{ kind: "cap", wide: 0.15, share: 0.66, out: [0.645, 0.635] },
	({ add, pair, joints }, { rear }, detail) => {
		const own = shelled({
			sections: body.map(roundSection),
			rail: RAIL,
			front: [0.03, 0.035, 0.04, 0.03, 0],
			rear: [0.03, 0.035, 0.04, 0.03, 0],
			side(s, l) {
				const { window, pillar } = LEVEL;
				if (s >= at("lid") && s < at("cowl") && l >= pillar) return "bonnet";
				if (s === at("screen") && l > pillar) return "screen";
				if (s >= at("screen") && s < at("post") && l < pillar)
					return l === window && s > at("screen") && s < at("door")
						? "door1glass."
						: "door1.";
				if (s === at("quarter") && l === window) return "glass.";
				if (s === at("window") && l > pillar) return "rearglass";
				if (s >= at("engine") && l > pillar) return "lid";
				return "body";
			},
			sharp: [
				{ level: RAIL, from: at("cowl"), to: at("back"), how: 0.6 },
				{ level: 2, from: at("cowl"), to: at("back"), how: 0.4 },
				{ level: 0, how: 2 },
				{ section: at("cowl"), from: RAIL, how: 0.7 },
				{ section: at("screen1"), from: RAIL, how: 0.7 },
			],
			detail,
		});
		skinOf(own, add, paintOrGlass, movesOf);
		const { find } = own;
		joints.push(
			...doorJoints([0.66, 0.6, 0.6]),
			{ name: "bonnet", at: [0, 1.04, 0.72], about: [-1, 0, 0], most: 0.8 },
			{ name: "lid", at: [0, 1.15, -1.44], about: [1, 0, 0], most: 0.8 },
		);

		winged(pair, "front wing", "paint", frontWing, {
			crown: 0.045,
			sunk: 0.09,
			detail,
		});
		winged(pair, "rear wing", "paint", rearWing, {
			crown: 0.045,
			sunk: 0.09,
			detail,
		});
		// A running board between them, with a bright edge
		const [board, edge] = [box(), box()];
		block(board, [0.6, 0.315, -0.66], [0.762, 0.34, 0.8], 0.008);
		block(edge, [0.758, 0.316, -0.64], [0.768, 0.339, 0.78], 0.003);
		pair("board", "trim", board);
		pair("board edge", "chrome", edge);

		// Its lamps, sunk into the wings
		const [ring, bowl, lit, cover] = [box(), box(), box(), box()];
		roundLamp(
			{ ring, bowl, lit, cover },
			0.095,
			[0.575, 0.655, 1.842],
			unit([0.05, 0.42, 1]),
		);
		pair("lamp ring", "chrome", ring);
		pair("lamp bowl", "alu", bowl);
		pair("lamp light", "lit", lit);
		pair("lamp cover", "lens", cover);
		const [round, light, foot] = [box(), box(), box()];
		spun(
			round,
			rounds([
				[0.042, -0.02],
				[0.042, 0.012, 0.008],
				[0, 0.02],
			]),
			20,
		);
		spun(
			foot,
			rounds([
				[0.05, -0.05],
				[0.05, 0.004, 0.004],
				[0, 0.004],
			]),
			20,
		);
		set(light, round, [0.58, 0.655, -1.785], unit([0.1, 0.5, -1]));
		const own1 = box();
		set(own1, foot, [0.58, 0.655, -1.785], unit([0.1, 0.5, -1]));
		pair("tail lens", "red", light);
		pair("tail rings", "chrome", own1);

		// A blade in front and one behind, each on two irons and with two horns
		const blades = box();
		const irons = box();
		for (const [z, way] of [
			[2.0, 1],
			[-2.0, -1],
		] as const) {
			across(
				blades,
				[
					[0, 0.4, z],
					[0.4, 0.4, z - way * 0.012],
					[0.62, 0.4, z - way * 0.05],
					[0.735, 0.4, z - way * 0.15],
				],
				[0.085, 0.022],
			);
			for (const s of [1, -1]) {
				post(
					irons,
					[s * 0.32, 0.38, z - way * 0.3],
					[s * 0.32, 0.4, z - way * 0.01],
					[0.035, 0.035],
					{ sides: 8 },
				);
				swept(
					blades,
					line([
						[s * 0.33, 0.33, z + way * 0.008],
						[s * 0.33, 0.4, z + way * 0.026],
						[s * 0.33, 0.5, z + way * 0.006],
					]),
					[0.036, 0.036],
					{ rows: 8, sides: 10, up: [1, 0, 0] },
				);
			}
		}
		add("bumpers", "chrome", blades);
		add("bumper irons", "dark", irons);

		// A bright line down the bonnet, its handle, and lines along the sides
		const trim = box();
		const down = find("side", [at("lid"), 6], [at("lid2"), 6]);
		bar(
			trim,
			down,
			[
				[0.02, 1],
				[0.97, 1],
			],
			0.02,
			0.008,
			-0.006,
			16,
		);
		add("bonnet trim", "chrome", trim, "bonnet");
		const long = box();
		const belt = find("side", [at("screen"), 1], [at("door"), 1]);
		bar(
			long,
			belt,
			[
				[0.03, 0.97],
				[0.97, 0.97],
			],
			0.016,
			0.007,
			-0.005,
			16,
		);
		const handle = box();
		const grip = belt(0.86, 0.84, -0.03);
		swept(
			handle,
			line([
				[grip.at[0] - 0.03, grip.at[1], grip.at[2] - 0.035],
				[grip.at[0], grip.at[1], grip.at[2] - 0.03],
				[grip.at[0], grip.at[1] - 0.004, grip.at[2] + 0.075],
			]),
			[0.02, 0.018],
			{ rows: 8, sides: 8 },
		);
		eachDoor(add, "handle", "chrome", handle);
		eachDoor(add, "door trim", "chrome", long);

		// Behind: slots for the engine to breathe through, a plate with its lamp, and one end of the exhaust on each side
		const slots = box();
		const over = find(
			"side",
			[at("window1"), LEVEL.roof],
			[at("window1"), LEVEL.middle],
		);
		for (let k = 0; k < 7; k++) {
			const v = 0.08 + k * 0.13;
			bar(
				slots,
				over,
				[
					[0.25, v],
					[0.8, v],
				],
				0.012,
				0.004,
				-0.001,
				3,
			);
		}
		pair("slots", "dark", slots);
		const [plate, hood] = [box(), box()];
		const spot = find("side", [at("engine1"), 5], [at("engine1"), 6])(
			0.1,
			1,
			-0.012,
		);
		const leaf = box();
		block(leaf, [-0.17, -0.004, -0.055], [0.17, 0.004, 0.055], 0.002);
		set(plate, leaf, spot.at, spot.look, [0, 1, 0]);
		const top = find("side", [at("engine"), 5], [at("engine"), 6])(
			0.72,
			1,
			-0.02,
		);
		swept(
			hood,
			line([
				[-0.06, top.at[1], top.at[2]],
				[0.06, top.at[1], top.at[2]],
			]),
			[0.045, 0.05],
			{ rows: 6, sides: 10 },
		);
		add("plate", "plate", plate, "lid");
		add("plate lamp", "chrome", hood, "lid");
		const pipe = box();
		post(pipe, [0.24, 0.27, -1.7], [0.24, 0.26, -1.99], [0.04, 0.04], {
			sides: 14,
		});
		pair("pipes", "chrome", pipe);
		if (rear === "split") {
			const middle = box();
			const pane = find(
				"side",
				[at("window"), LEVEL.roof],
				[at("window"), LEVEL.middle],
			);
			bar(
				middle,
				pane,
				[
					[0, 1],
					[1, 1],
				],
				0.05,
				0.02,
				-0.006,
				6,
			);
			add("window bar", "paint", middle);
		}
		const front = box();
		block(front, [-0.2, 0.475, 1.985], [0.2, 0.575, 1.993], 0.002);
		add("front plate", "plate", front);

		// Wipers
		const wipe = box();
		const pane = find(
			"side",
			[at("screen"), LEVEL.roof],
			[at("screen"), LEVEL.middle],
		);
		bar(
			wipe,
			pane,
			[
				[0.02, 0.8],
				[0.16, 0.1],
			],
			0.012,
			0.01,
			-0.014,
			6,
		);
		pair("wipers", "chrome", wipe);

		// Inside
		const [seats, dash, wheel] = [box(), box(), box()];
		for (const x of [0.29, -0.29])
			seated(seats, [x, 0.55, 0.02], 0.48, 0.5, false);
		seated(seats, [0, 0.58, -0.72], 1.0, 0.46, false);
		block(dash, [-0.56, 0.78, 0.5], [0.56, 0.98, 0.62], 0.02);
		steering(wheel, [0.29, 0.86, 0.34], [0, 0.55, -0.83], 0.2);
		add("seats", "seat", seats);
		add("dash", "paint", dash);
		add("steering wheel", "trim", wheel);
		under(add, {
			from: -1.7,
			to: 1.6,
			half: 0.56,
			y: 0.27,
			axles: [
				{ z: 1.255, y: 0.33 },
				{ z: -1.145, y: 0.33 },
			],
			track: 0.6,
		});
		const well = box();
		block(well, [-0.32, 0.3, 0.78], [0.32, 0.68, 1.5], 0.01);
		block(well, [-0.3, 0.3, -1.8], [0.3, 0.72, -1.3], 0.01);
		add("well", "dark", well);
	},
);
