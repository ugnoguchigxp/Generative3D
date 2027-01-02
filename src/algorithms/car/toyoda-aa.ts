/** A streamlined saloon of 1936: a long bonnet that narrows to a grille like a waterfall, lamps on the wings, a tail that slopes down. */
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
		long: 4.785,
		wide: 1.73,
		high: 1.737,
		between: 2.85,
		front: 0.84,
		tyre: 0.72,
	}),
	paint: oneOf("its colour", "wine", paints),
};
const names = [
	"nose",
	"grille",
	"lid",
	"lid1",
	"lid2",
	"cowl",
	"screen",
	"screen1",
	"roof",
	"door",
	"post",
	"second",
	"second1",
	"post2",
	"window",
	"window1",
	"trunk",
	"trunk1",
	"end",
] as const;
const at = (name: (typeof names)[number]) => names.indexOf(name);
type P = readonly [number, number];
const rounded = (
	z: number,
	sill: P,
	mid: P,
	belt: P,
	rail: P,
	inner: P,
	top: number,
	[low, high]: P = [0, 0],
): Round => ({
	z,
	sill: [...sill, low],
	mid: [...mid, low],
	belt: [...belt, high],
	rail,
	inner,
	top,
});
const body: readonly Round[] = [
	rounded(
		2.2,
		[0.1, 0.44],
		[0.13, 0.62],
		[0.135, 0.88],
		[0.115, 1.0],
		[0.07, 1.04],
		1.055,
	),
	rounded(
		2.12,
		[0.17, 0.42],
		[0.2, 0.62],
		[0.205, 0.9],
		[0.17, 1.045],
		[0.11, 1.09],
		1.11,
	),
	rounded(
		1.86,
		[0.24, 0.41],
		[0.27, 0.62],
		[0.27, 0.93],
		[0.225, 1.09],
		[0.14, 1.14],
		1.16,
	),
	rounded(
		1.4,
		[0.33, 0.39],
		[0.37, 0.61],
		[0.365, 0.965],
		[0.305, 1.125],
		[0.19, 1.18],
		1.2,
	),
	rounded(
		0.98,
		[0.45, 0.37],
		[0.5, 0.6],
		[0.49, 0.99],
		[0.41, 1.15],
		[0.26, 1.205],
		1.225,
	),
	rounded(
		0.68,
		[0.58, 0.35],
		[0.63, 0.59],
		[0.62, 1.01],
		[0.53, 1.17],
		[0.36, 1.22],
		1.24,
	),
	rounded(
		0.61,
		[0.61, 0.34],
		[0.665, 0.59],
		[0.655, 1.02],
		[0.56, 1.18],
		[0.485, 1.225],
		1.255,
		[-0.05, -0.02],
	),
	rounded(
		0.38,
		[0.64, 0.34],
		[0.7, 0.59],
		[0.69, 1.03],
		[0.565, 1.51],
		[0.46, 1.575],
		1.615,
		[0.1, 0.16],
	),
	rounded(
		0.32,
		[0.645, 0.34],
		[0.705, 0.59],
		[0.695, 1.03],
		[0.565, 1.54],
		[0.45, 1.615],
		1.66,
		[0.04, 0.09],
	),
	rounded(
		-0.22,
		[0.65, 0.34],
		[0.72, 0.59],
		[0.71, 1.03],
		[0.58, 1.575],
		[0.43, 1.69],
		1.745,
	),
	rounded(
		-0.28,
		[0.65, 0.34],
		[0.72, 0.59],
		[0.71, 1.03],
		[0.58, 1.575],
		[0.43, 1.69],
		1.745,
	),
	rounded(
		-0.35,
		[0.65, 0.34],
		[0.72, 0.59],
		[0.71, 1.03],
		[0.58, 1.572],
		[0.43, 1.688],
		1.743,
	),
	rounded(
		-0.95,
		[0.63, 0.35],
		[0.695, 0.59],
		[0.685, 1.02],
		[0.56, 1.52],
		[0.41, 1.635],
		1.69,
	),
	rounded(
		-1.02,
		[0.625, 0.35],
		[0.69, 0.59],
		[0.68, 1.02],
		[0.555, 1.51],
		[0.405, 1.625],
		1.68,
	),
	rounded(
		-1.42,
		[0.57, 0.37],
		[0.635, 0.59],
		[0.625, 0.98],
		[0.51, 1.35],
		[0.36, 1.475],
		1.525,
	),
	rounded(
		-1.64,
		[0.53, 0.38],
		[0.59, 0.59],
		[0.58, 0.93],
		[0.475, 1.21],
		[0.335, 1.32],
		1.365,
	),
	rounded(
		-1.73,
		[0.51, 0.39],
		[0.565, 0.58],
		[0.555, 0.9],
		[0.455, 1.14],
		[0.32, 1.245],
		1.285,
	),
	rounded(
		-2.05,
		[0.42, 0.41],
		[0.46, 0.55],
		[0.45, 0.76],
		[0.37, 0.91],
		[0.26, 0.98],
		1.01,
	),
	rounded(
		-2.27,
		[0.32, 0.42],
		[0.345, 0.5],
		[0.335, 0.6],
		[0.28, 0.675],
		[0.19, 0.71],
		0.725,
	),
];
const frontWing: readonly Rib[] = [
	{ z: 2.24, y: 0.42, in: 0.12, out: 0.74, hangs: 0.05 },
	{ z: 2.2, y: 0.62, in: 0.12, out: 0.79, hangs: 0.16 },
	{ z: 1.98, y: 0.83, in: 0.17, out: 0.84, hangs: 0.24 },
	{ z: 1.6, y: 0.905, in: 0.24, out: 0.865, hangs: 0.22 },
	{ z: 1.2, y: 0.79, in: 0.36, out: 0.865, hangs: 0.17 },
	{ z: 0.9, y: 0.53, in: 0.5, out: 0.865, hangs: 0.09 },
	{ z: 0.72, y: 0.385, in: 0.56, out: 0.865, hangs: 0.03 },
];
const rearWing: readonly Rib[] = [
	{ z: -0.66, y: 0.385, in: 0.58, out: 0.865, hangs: 0.03 },
	{ z: -0.78, y: 0.6, in: 0.56, out: 0.865, hangs: 0.12 },
	{ z: -1.0, y: 0.82, in: 0.52, out: 0.865, hangs: 0.22 },
	{ z: -1.32, y: 0.895, in: 0.44, out: 0.865, hangs: 0.27 },
	{ z: -1.7, y: 0.81, in: 0.36, out: 0.85, hangs: 0.26 },
	{ z: -2.02, y: 0.6, in: 0.28, out: 0.8, hangs: 0.18 },
	{ z: -2.13, y: 0.42, in: 0.26, out: 0.74, hangs: 0.05 },
];

export const toyodaAA = older(
	values,
	{ kind: "cap", wide: 0.17, share: 0.62, out: [0.7, 0.7] },
	({ add, pair, joints }, _asked, detail) => {
		const { window, frame, pillar, roof } = LEVEL;
		const own = shelled({
			sections: body.map(roundSection),
			rail: RAIL,
			front: [0.06, 0.07, 0.07, 0.03, 0],
			rear: [0.04, 0.045, 0.05, 0.03, 0],
			side(s, l) {
				if (s < at("lid") && l < pillar) return "grille";
				if (s >= at("lid") && s < at("cowl") && l >= frame) return "bonnet";
				if (s === at("screen") && l > pillar) return "screen";
				if (s >= at("screen") && s < at("post") && l < pillar)
					return l === window && s > at("screen") && s < at("door")
						? "door1glass."
						: "door1.";
				if (s >= at("post") && s < at("post2") && l < pillar)
					return l === window && s === at("second") ? "door2glass." : "door2.";
				if (s === at("window") && l > pillar) return "rearglass";
				if (s >= at("trunk") && l > pillar) return "lid";
				return "body";
			},
			end: (which, _k, l) =>
				which === "front" && l < frame ? "grille" : "body",
			sharp: [
				{ level: RAIL, from: at("cowl"), to: at("window"), how: 0.6 },
				{ level: 2, from: at("lid"), to: at("window"), how: 0.5 },
				{ level: 0, how: 2 },
				{ section: at("cowl"), from: RAIL, how: 0.7 },
				{ section: at("screen1"), from: RAIL, how: 0.7 },
			],
			detail,
		});
		skinOf(
			own,
			add,
			(panel) => (panel === "grille" ? "dark" : paintOrGlass(panel)),
			movesOf,
		);
		joints.push(
			...doorJoints([0.68, 0.7, 0.55]),
			// (Its rear doors turn about the same post as the front ones shut on.)
			...doorJoints([0.69, 0.7, -0.98], "door2", true),
			{ name: "bonnet", at: [0, 1.22, 0.68], about: [-1, 0, 0], most: 0.7 },
			{ name: "lid", at: [0, 1.26, -1.73], about: [1, 0, 0], most: 0.8 },
		);
		const { find } = own;
		// The grille: upright bars, round the nose and back along both sides of it
		const bars = box();
		const before = find("front", [0, 0], [2, 2]);
		const beside = find("side", [0, 0], [1, 3]);
		for (let k = 0; k < 6; k++)
			bar(
				bars,
				before,
				[
					[k / 5.4, 0.01],
					[k / 5.4, 0.99],
				],
				0.011,
				0.03,
				-0.004,
				10,
			);
		for (let k = 1; k < 10; k++)
			bar(
				bars,
				beside,
				[
					[k / 10, 0.02],
					[k / 10, 0.97],
				],
				0.011,
				0.03,
				-0.004,
				10,
			);
		pair("grille bars", "chrome", bars);
		const middle = box();
		bar(
			middle,
			find("front", [0, 0], [0, 3]),
			[
				[0, 0.01],
				[0, 1],
			],
			0.03,
			0.03,
			-0.012,
			12,
		);
		add("grille middle", "chrome", middle);

		winged(pair, "front wing", "paint", frontWing, {
			crown: 0.055,
			sunk: 0.09,
			detail,
		});
		winged(pair, "rear wing", "paint", rearWing, {
			crown: 0.055,
			sunk: 0.09,
			detail,
		});
		const [board, ribs] = [box(), box()];
		block(board, [0.6, 0.335, -0.7], [0.855, 0.365, 0.76], 0.01);
		for (let k = 0; k < 5; k++)
			block(
				ribs,
				[0.69 + k * 0.033, 0.364, -0.66],
				[0.7 + k * 0.033, 0.371, 0.7],
				0.002,
			);
		pair("board", "paint", board);
		pair("board ribs", "trim", ribs);

		// Lamps like drops, on the wings beside the bonnet
		const [ring, bowl, lit, cover, drop] = [box(), box(), box(), box(), box()];
		const spot = [0.44, 0.955, 1.84] as const;
		roundLamp({ ring, bowl, lit, cover }, 0.1, spot, unit([0, 0.03, 1]));
		const shell = box();
		spun(
			shell,
			rounds(
				[
					[0.1, 0],
					[0.112, -0.05, 0.04],
					[0.1, -0.17, 0.06],
					[0.055, -0.32, 0.06],
					[0, -0.4],
				].toReversed() as [number, number, number?][],
			),
			28,
		);
		set(drop, shell, spot, unit([0, 0.03, 1]), [0, 1, 0]);
		pair("lamp ring", "chrome", ring);
		pair("lamp bowl", "alu", bowl);
		pair("lamp light", "lit", lit);
		pair("lamp cover", "lens", cover);
		pair("lamp shell", "paint", drop);
		const [red, foot] = [box(), box()];
		const [lens, holder] = [box(), box()];
		spun(
			lens,
			rounds([
				[0.036, -0.01],
				[0.036, 0.012, 0.008],
				[0, 0.018],
			]),
			18,
		);
		spun(
			holder,
			rounds([
				[0.02, -0.12],
				[0.044, -0.03, 0.02],
				[0.044, 0.003, 0.004],
				[0, 0.003],
			]),
			18,
		);
		for (const [to, piece] of [
			[red, lens],
			[foot, holder],
		] as const)
			set(to, piece, [0.63, 0.78, -1.98], unit([0, 0.1, -1]));
		pair("tail lens", "red", red);
		pair("tail rings", "chrome", foot);

		const [blades, irons] = [box(), box()];
		for (const [z, way] of [
			[2.36, 1],
			[-2.36, -1],
		] as const) {
			across(
				blades,
				[
					[0, 0.44, z],
					[0.42, 0.44, z - way * 0.015],
					[0.68, 0.44, z - way * 0.06],
					[0.82, 0.44, z - way * 0.17],
				],
				[0.075, 0.022],
			);
			for (const s of [1, -1]) {
				post(
					irons,
					[s * 0.34, 0.42, z - way * 0.34],
					[s * 0.34, 0.44, z - way * 0.01],
					[0.035, 0.035],
					{ sides: 8 },
				);
				block(
					blades,
					[s * 0.34 - 0.025, 0.375, z - 0.02],
					[s * 0.34 + 0.025, 0.505, z + 0.02],
					0.01,
				);
			}
		}
		add("bumpers", "chrome", blades);
		add("bumper irons", "dark", irons);

		// Lines along its sides, slots in the bonnet's, handles
		const [bright, slots] = [box(), box()];
		const beltOf = (from: number, to: number) =>
			find("side", [from, 1], [to, 1]);
		bar(
			bright,
			beltOf(at("lid"), at("lid2")),
			[
				[0.02, 0.98],
				[0.99, 0.98],
			],
			0.014,
			0.007,
			-0.004,
			14,
		);
		pair("bonnet line", "chrome", bright);
		for (const [name, from, to] of [
			["door1", at("screen"), at("door")],
			["door2", at("post"), at("second1")],
		] as const) {
			const on = beltOf(from, to);
			const [along, handle] = [box(), box()];
			bar(
				along,
				on,
				[
					[0.02, 0.97],
					[0.98, 0.97],
				],
				0.014,
				0.007,
				-0.004,
				14,
			);
			eachDoor(add, `${name} trim`, "chrome", along, name);
			// (Both handles are at the post between the doors.)
			const grip = on(name === "door1" ? 0.9 : 0.12, 0.82, -0.03).at;
			const way = name === "door1" ? 1 : -1;
			swept(
				handle,
				line([
					[grip[0] - 0.03, grip[1], grip[2] - way * 0.03],
					[grip[0], grip[1], grip[2] - way * 0.025],
					[grip[0], grip[1] - 0.004, grip[2] + way * 0.08],
				]),
				[0.02, 0.018],
				{ rows: 8, sides: 8 },
			);
			eachDoor(add, `${name} handle`, "chrome", handle, name);
		}
		const flank = find("side", [at("lid1"), 1], [at("lid2"), 1]);
		for (const v of [0.45, 0.6, 0.75])
			bar(
				slots,
				flank,
				[
					[0.12, v],
					[0.9, v],
				],
				0.018,
				0.006,
				-0.003,
				8,
			);
		pair("bonnet slots", "chrome", slots);

		// The two halves of its screen, a plate, wipers
		const [post1, wipe, plates] = [box(), box(), box()];
		const pane = find("side", [at("screen"), roof], [at("screen"), 6]);
		bar(
			post1,
			pane,
			[
				[0, 1],
				[1, 1],
			],
			0.035,
			0.02,
			-0.006,
			6,
		);
		add("screen bar", "paint", post1);
		bar(
			wipe,
			pane,
			[
				[0.98, 0.5],
				[0.3, 0.35],
			],
			0.012,
			0.01,
			-0.014,
			6,
		);
		pair("wipers", "chrome", wipe);
		const leaf = box();
		block(leaf, [-0.17, -0.004, -0.08], [0.17, 0.004, 0.08], 0.002);
		const rest = find("side", [at("trunk1"), 5], [at("trunk1"), 6])(
			0.35,
			1,
			-0.02,
		);
		set(plates, leaf, rest.at, rest.look, [0, 1, 0]);
		add("plate", "plate", plates, "lid");

		const [seats, dash, wheel] = [box(), box(), box()];
		seated(seats, [0, 0.64, -0.02], 1.1, 0.56, false);
		seated(seats, [0, 0.66, -0.95], 1.05, 0.52, false);
		block(dash, [-0.6, 0.88, 0.5], [0.6, 1.12, 0.62], 0.02);
		steering(wheel, [-0.3, 1.0, 0.33], [0, 0.55, -0.83], 0.21);
		add("seats", "seat", seats);
		add("dash", "trim", dash);
		add("steering wheel", "trim", wheel);
		under(add, {
			from: -2.0,
			to: 2.05,
			half: 0.56,
			y: 0.33,
			axles: [
				{ z: 1.553, y: 0.36 },
				{ z: -1.297, y: 0.36 },
			],
			track: 0.64,
		});
		const well = box();
		block(well, [-0.24, 0.36, 0.72], [0.24, 0.9, 1.84], 0.01);
		block(well, [-0.36, 0.36, -2.0], [0.36, 0.8, -1.5], 0.01);
		add("well", "dark", well);
	},
);
