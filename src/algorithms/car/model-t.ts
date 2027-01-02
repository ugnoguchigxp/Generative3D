/** An open car of about 1912: a brass radiator and brass lamps, wheels with wooden spokes, thin wings, and a roof of cloth to put up. */
import { block, line, plate, post, rounds, spun, swept } from "../solid";
import { unit, type V } from "../vector";
import { roundLamp, seated, steering } from "./fittings";
import { paints } from "./frame";
import {
	doorJoints,
	movesOf,
	older,
	oneOf,
	sizesOf,
	under,
	type Bench,
} from "./older";
import { box, set } from "./panels";
import { shelled, skinOf, winged, type Rib, type Section } from "./shell";

const values = {
	...sizesOf({
		long: 3.4,
		wide: 1.68,
		high: 1.92,
		between: 2.54,
		front: 0.44,
		tyre: 0.762,
	}),
	top: oneOf("its roof of cloth", "up", ["up", "down"]),
	paint: oneOf("its colour", "black", paints),
};
/** Where the front axle and the rear one are as it is drawn. */
const AXLES = [1.26, -1.28] as const;
const frontWing: readonly Rib[] = [
	{ z: 1.7, y: 0.62, in: 0.56, out: 0.83, hangs: 0.02 },
	{ z: 1.6, y: 0.745, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: 1.42, y: 0.825, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: 1.24, y: 0.835, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: 1.05, y: 0.76, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: 0.86, y: 0.52, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: 0.74, y: 0.365, in: 0.56, out: 0.84, hangs: 0.02 },
];
const rearWing: readonly Rib[] = [
	{ z: -0.74, y: 0.365, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: -0.84, y: 0.56, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: -1.0, y: 0.77, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: -1.24, y: 0.85, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: -1.5, y: 0.78, in: 0.56, out: 0.84, hangs: 0.02 },
	{ z: -1.66, y: 0.6, in: 0.56, out: 0.84, hangs: 0.02 },
];

export const modelT = older(
	values,
	{ kind: "wood", wide: 0.085, share: 0.83, out: [0.711, 0.711] },
	(to, { top }, detail) => {
		const { add, pair, joints } = to;
		bodyOf(to, detail);
		joints.push(
			...doorJoints([0.54, 0.8, 0.26]),
			...doorJoints([0.54, 0.8, -0.44], "door2"),
			{ name: "bonnet", at: [0, 1.12, 0.6], about: [-1, 0, 0], most: 0.7 },
		);
		winged(pair, "front wing", "paint", frontWing, { crown: 0.012, detail });
		winged(pair, "rear wing", "paint", rearWing, { crown: 0.012, detail });
		const [board, apron] = [box(), box()];
		block(board, [0.56, 0.35, -0.78], [0.838, 0.37, 0.78], 0.004);
		for (const z of [-0.6, 0, 0.6])
			block(board, [0.3, 0.33, z - 0.02], [0.82, 0.35, z + 0.02], 0);
		plate(
			apron,
			[
				[0.565, 0.362],
				[0.575, 0.37],
				[0.5, 0.62],
				[0.49, 0.61],
			],
			"z",
			[-0.8, 0.8],
		);
		pair("board", "trim", board);
		pair("apron", "paint", apron);

		radiator(to);
		lamps(to);
		screen(to);
		inside(to);
		if (top === "up") raisedTop(to, detail);
		else {
			const folded = box();
			swept(
				folded,
				line([
					[-0.58, 1.28, -1.0],
					[-0.585, 1.3, -1.3],
					[-0.5, 1.31, -1.52],
					[0, 1.31, -1.56],
					[0.5, 1.31, -1.52],
					[0.585, 1.3, -1.3],
					[0.58, 1.28, -1.0],
				]),
				[0.17, 0.1],
				{ rows: 36, sides: 12 },
			);
			add("roof", "cloth", folded);
		}
		// Its frame: rails, a spring lying across over each axle, and the axles
		const frame = box();
		for (const s of [1, -1])
			block(frame, [s * 0.3, 0.52, -1.5], [s * 0.35, 0.6, 1.24], 0.004);
		for (const [i, z] of AXLES.entries()) {
			const y = i ? 0.62 : 0.56;
			for (const [k, far] of [0.6, 0.45, 0.3].entries())
				swept(
					frame,
					line([
						[-far, y - 0.17 * (far / 0.6) ** 2 + k * 0.004, z],
						[0, y + 0.02 - k * 0.012, z],
						[far, y - 0.17 * (far / 0.6) ** 2 + k * 0.004, z],
					]),
					[0.012, 0.045],
					{ rows: 14, sides: 6 },
				);
		}
		add("frame", "dark", frame);
		under(add, {
			from: -1.36,
			to: 0.56,
			half: 0.49,
			y: 0.59,
			axles: AXLES.map((z) => ({ z, y: 0.381 })),
			track: 0.7,
		});
		return { high: 1.918 };
	},
);

/** The bonnet, and an open tub behind it whose sides rise round the seats. */
function bodyOf({ add }: Bench, detail: number) {
	const bonnet = shelled({
		sections: (
			[
				[1.2, 0.222, 0.98, 1.055, 1.08],
				[0.95, 0.24, 0.99, 1.07, 1.095],
				[0.6, 0.29, 1.02, 1.105, 1.13],
			] as const
		).map(([z, x, y, inner, top]): Section => ({
			z,
			at: [
				[x, 0.6],
				[x + 0.004, 0.8],
				[x, y],
				[x * 0.62, inner],
				[0, top],
			],
		})),
		rail: 2,
		side: (_s, l) => (l < 2 ? "side." : "bonnet"),
		sharp: [{ level: 2, how: 0.8 }],
		detail,
	});
	skinOf(bonnet, add, () => "paint", movesOf, "dark", "bonnet ");
	const names = [
		0.6, 0.45, 0.28, -0.1, -0.2, -0.36, -0.46, -0.84, -0.94, -1.18, -1.38,
	];
	const tops = [1.1, 1.09, 1.03, 1.03, 1.2, 1.22, 1.05, 1.05, 1.24, 1.29, 1.28];
	const wide = [
		0.4, 0.5, 0.53, 0.54, 0.54, 0.54, 0.54, 0.545, 0.545, 0.54, 0.5,
	];
	const tub = shelled({
		sections: names.map((z, i): Section => {
			const [x, y] = [wide[i]!, tops[i]!];
			return {
				z,
				at: [
					[x - 0.03, 0.6],
					[x, 0.8],
					[x, y],
					[x * 0.6, y + (i < 2 ? 0.05 : 0)],
					[0, y + (i < 2 ? 0.07 : 0)],
				],
			};
		}),
		rail: 2,
		rear: [0.05, 0.07, 0.09],
		side: (s, l) =>
			l > 1
				? s < 1
					? "body"
					: ""
				: s === 2
					? "door1."
					: s === 6
						? "door2."
						: "body",
		sharp: [{ level: 2, how: 3 }],
		detail,
	});
	skinOf(tub, add, () => "paint", movesOf);
	// A padded edge on top of its sides, that goes round behind
	for (const [name, from, till] of [
		["edge", 1, 1],
		["door1 edge", 2, 2],
		["edge 2", 3, 5],
		["door2 edge", 6, 6],
		["edge 3", 7, 9],
	] as const) {
		const on = tub.find("side", [from, 1], [till, 1]);
		const roll = box();
		swept(roll, (t) => on(t, 1).at, [0.04, 0.045], { rows: 14, sides: 8 });
		if (/door/.test(name))
			for (const side of ["L", "R"] as const) {
				const own = box();
				const onSide = tub.find("side", [from, 1], [till, 1], side);
				swept(own, (t) => onSide(t, 1).at, [0.04, 0.045], {
					rows: 14,
					sides: 8,
				});
				add(`${name} ${side}`, "cloth", own, `${name.slice(0, 5)}.${side}`);
			}
		else {
			const other = tub.find("side", [from, 1], [till, 1], "R");
			swept(roll, (t) => other(t, 1).at, [0.04, 0.045], { rows: 14, sides: 8 });
			add(name, "cloth", roll);
		}
	}
	const behind = box();
	const back = tub.find("rear", [0, 1], [1, 1]);
	const half = Array.from({ length: 9 }, (_, i): V => back(i / 8, 1).at);
	swept(
		behind,
		line([
			...half.map(([x, y, z]): V => [Math.abs(x), y, z]),
			...half
				.toReversed()
				.slice(1)
				.map(([x, y, z]): V => [-Math.abs(x), y, z]),
		]),
		[0.04, 0.045],
		{ rows: 24, sides: 8 },
	);
	add("edge 4", "cloth", behind);
}
function radiator({ add, pair }: Bench) {
	const [shell, core, fins, cap] = [box(), box(), box(), box()];
	const outline = (inset: number, up: number) => {
		const half: [number, number][] = [
			[0.25 - inset, 0.52 + inset],
			[0.25 - inset, 0.99 - up],
			[0.235 - inset, 1.05 - up],
			[0.17, 1.095 - up],
			[0.07, 1.112 - up],
		];
		return [
			...half,
			...half.toReversed().map(([x, y]): [number, number] => [-x, y]),
		];
	};
	plate(shell, outline(0, 0), "z", [1.2, 1.29], 45);
	plate(
		core,
		outline(0.026, 0.115).slice(0, 3).concat(outline(0.026, 0.115).slice(-3)),
		"z",
		[1.28, 1.294],
	);
	for (let k = 0; k < 17; k++)
		block(
			fins,
			[-0.215, 0.565 + k * 0.022, 1.293],
			[0.215, 0.572 + k * 0.022, 1.299],
			0,
		);
	for (let k = 0; k < 4; k++)
		block(
			fins,
			[-0.215 + k * 0.1417, 0.555, 1.293],
			[-0.21 + k * 0.1417, 0.93, 1.3],
			0,
		);
	spun(
		cap,
		rounds([
			[0.03, 1.09],
			[0.03, 1.13, 0.004],
			[0.042, 1.132, 0.003],
			[0.042, 1.16, 0.006],
			[0.012, 1.165, 0.004],
			[0, 1.185],
		]),
		20,
	);
	for (let i = 2; i < cap.position.length; i += 3) cap.position[i]! += 1.245;
	add("radiator", "brass", shell);
	add("radiator core", "dark", core);
	add("radiator fins", "steel", fins);
	add("radiator cap", "brass", cap);
	// A crank to start it by
	const crank = box();
	swept(
		crank,
		line([
			[0, 0.47, 1.2],
			[0, 0.47, 1.36],
			[0, 0.46, 1.385],
			[0, 0.33, 1.39],
			[0, 0.315, 1.41],
			[0, 0.315, 1.5],
		]),
		[0.02, 0.02],
		{ rows: 24, sides: 8, up: [1, 0, 0] },
	);
	add("crank", "steel", crank);
	const arms = box();
	for (const z of [1.42, 1.1])
		post(
			arms,
			[0.33, 0.55, z > 1.3 ? 1.22 : z],
			[0.62, 0.8, z],
			[0.018, 0.018],
			{ sides: 6 },
		);
	for (const z of [-1.05, -1.42])
		post(arms, [0.33, 0.56, z], [0.62, 0.82, z], [0.018, 0.018], { sides: 6 });
	pair("wing arms", "dark", arms);
}
function lamps({ add, pair }: Bench) {
	const [ring, bowl, lit, cover, drum] = [box(), box(), box(), box(), box()];
	const at: V = [0.34, 0.87, 1.4];
	roundLamp({ ring, bowl, lit, cover }, 0.105, at, [0, 0, 1]);
	const shell = box();
	spun(
		shell,
		rounds(
			[
				[0.105, 0.005],
				[0.112, -0.02, 0.01],
				[0.09, -0.09, 0.02],
				[0.055, -0.14, 0.02],
				[0.05, -0.18, 0.01],
				[0, -0.185],
			].toReversed() as [number, number, number?][],
		),
		26,
	);
	set(drum, shell, at, [0, 0, 1], [0, 1, 0]);
	spun(
		drum,
		rounds([
			[0.04, 0],
			[0.03, 0.04, 0.01],
			[0, 0.042],
		]),
		16,
	);
	const many = drum.position.length;
	for (let i = shell.position.length; i < many; i += 3) {
		drum.position[i]! += at[0];
		drum.position[i + 1]! += at[1] + 0.1;
		drum.position[i + 2]! += at[2] - 0.05;
	}
	const fork = box();
	post(fork, [0.32, 0.55, 1.18], [0.34, 0.72, 1.37], [0.022, 0.022], {
		sides: 8,
	});
	swept(
		fork,
		line([
			[0.215, 0.87, 1.37],
			[0.24, 0.76, 1.37],
			[0.34, 0.72, 1.37],
			[0.44, 0.76, 1.37],
			[0.465, 0.87, 1.37],
		]),
		[0.016, 0.016],
		{ rows: 16, sides: 6, up: [0, 0, 1] },
	);
	pair("lamp ring", "brass", ring);
	pair("lamp bowl", "alu", bowl);
	pair("lamp light", "lit", lit);
	pair("lamp cover", "lens", cover);
	pair("lamp drum", "brass", drum);
	pair("lamp fork", "dark", fork);
	// Oil lamps beside the screen, and one behind
	const [lantern, pane, red] = [box(), box(), box()];
	const lanternAt = (out: typeof lantern, x: number, y: number, z: number) => {
		block(out, [x - 0.04, y, z - 0.04], [x + 0.04, y + 0.1, z + 0.04], 0.006);
		block(
			out,
			[x - 0.028, y + 0.1, z - 0.028],
			[x + 0.028, y + 0.135, z + 0.028],
			0.008,
		);
		post(out, [x, y + 0.13, z], [x, y + 0.155, z], [0.03, 0.02], { sides: 10 });
	};
	lanternAt(lantern, 0.5, 1.13, 0.66);
	block(pane, [0.475, 1.15, 0.698], [0.525, 1.215, 0.703], 0.001);
	pair("side lamp", "brass", lantern);
	pair("side lamp glass", "lit", pane);
	const rear = box();
	lanternAt(rear, 0.44, 0.72, -1.52);
	block(red, [0.415, 0.74, -1.563], [0.465, 0.805, -1.558], 0.001);
	add("tail lamp", "brass", rear);
	add("tail lens", "red", red);
}
function screen({ add }: Bench) {
	const [wall, frame, glass] = [box(), box(), box()];
	block(wall, [-0.45, 0.62, 0.6], [0.45, 1.16, 0.625], 0.006);
	const z = 0.6;
	for (const s of [1, -1]) {
		block(
			frame,
			[s * 0.485, 1.16, z - 0.012],
			[s * 0.505, 1.81, z + 0.012],
			0.004,
		);
		post(frame, [s * 0.495, 1.5, z], [s * 0.23, 1.04, 1.2], [0.013, 0.013], {
			sides: 8,
		});
	}
	for (const y of [1.16, 1.48, 1.79])
		block(frame, [-0.5, y, z - 0.012], [0.5, y + 0.02, z + 0.012], 0.004);
	block(glass, [-0.485, 1.18, z - 0.003], [0.485, 1.48, z + 0.003], 0);
	block(glass, [-0.485, 1.5, z - 0.003], [0.485, 1.79, z + 0.003], 0);
	add("firewall", "wood", wall);
	add("screen frame", "brass", frame);
	add("screen", "glass", glass);
}
function inside({ add }: Bench) {
	const [seats, rests, wheel, column] = [box(), box(), box(), box()];
	seated(seats, [0, 0.96, -0.02], 0.98, 0.36, false);
	seated(seats, [0, 0.98, -0.98], 0.98, 0.4, false);
	block(rests, [-0.49, 0.62, -0.26], [0.49, 0.84, 0.2], 0.01);
	block(rests, [-0.49, 0.62, -1.24], [0.49, 0.86, -0.74], 0.01);
	const at: V = [0.24, 1.2, 0.27];
	steering(wheel, at, unit([0, 0.8, -0.6]), 0.19);
	post(column, [0.24, 0.72, 0.62], at, [0.026, 0.026], { sides: 10 });
	add("seats", "cloth", seats);
	add("seat boxes", "paint", rests);
	add("steering wheel", "wood", wheel);
	add("steering post", "brass", column);
}
/** The roof of cloth on its bows, with a curtain behind that has a window in it. */
function raisedTop({ add, pair }: Bench, detail: number) {
	const places = [
		[0.62, 1.8, 0.55],
		[0.3, 1.815, 0.56],
		[-0.4, 1.825, 0.57],
		[-1.0, 1.82, 0.57],
		[-1.24, 1.81, 0.57],
		[-1.5, 1.78, 0.53],
	] as const;
	const last = places.length - 2;
	const roof = shelled({
		sections: places.map(([z, y, x]): Section => ({
			z,
			at: [
				[x - 0.01, 1.26, 0.08],
				[x, 1.44, 0.05],
				[x + 0.004, 1.6, 0.03],
				[x + 0.004, y - 0.09],
				[x, y],
				[x * 0.7, y + 0.075],
				[0, y + 0.1],
			],
		})),
		rail: 4,
		rear: [0.05, 0.05, 0.05, 0.04, 0],
		side: (s, l) => (l > 2 || s === last ? "roof" : ""),
		end: (_which, k, l) => (l === 1 && k === 0 ? "rearglass" : "roof"),
		sharp: [{ level: 4, how: 0.7 }],
		detail,
	});
	skinOf(
		roof,
		add,
		(panel) => (panel === "roof" ? "cloth" : "glass"),
		undefined,
		"cloth",
	);
	const bows = box();
	for (const [foot, head] of [
		[-0.28, 0.12],
		[-0.32, -0.4],
		[-1.02, -0.98],
	] as const) {
		post(bows, [0.555, 1.1, foot], [0.55, 1.79, head], [0.022, 0.022], {
			sides: 8,
		});
	}
	post(bows, [0.555, 1.35, -0.12], [0.55, 1.79, 0.58], [0.014, 0.014], {
		sides: 8,
	});
	pair("roof bows", "wood", bows);
}
