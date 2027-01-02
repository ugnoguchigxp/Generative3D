/** A small delivery truck of the early 1940s. Its box stands apart from the cab, with room for the rear wheels in its floor. */
import { block, line, post, rounds, spun, swept } from "../solid";
import type { V } from "../vector";
import { deliveryBox } from "./delivery-box";
import { roundLamp, seated, steering } from "./fittings";
import { paints } from "./frame";
import {
	across,
	doorJoints,
	eachDoor,
	movesOf,
	older,
	oneOf,
	paintOrGlass,
	roundSection,
	sizesOf,
	under,
	type Bench,
} from "./older";
import { bar, box, set } from "./panels";
import { shelled, skinOf, winged, type Section } from "./shell";

const sizes = {
	long: 4.54,
	wide: 1.82,
	high: 2.18,
	between: 2.86,
	front: 0.72,
	tyre: 0.74,
};
const front = sizes.long / 2 - sizes.front;
const rear = front - sizes.between;
export const deliveryTruck = older(
	{
		...sizesOf(sizes),
		paint: oneOf("its colour", "moss", paints),
		wings: oneOf("painted like the cab, or in a second colour", "second", [
			"paint",
			"second",
		]),
	},
	{ kind: "cap", wide: 0.175, share: 0.61, out: [0.746, 0.755] },
	(to, { wings, long, front: overhang, between, tyre }, detail) => {
		cab(to, detail);
		bonnet(to, detail);
		// A short tail still needs room behind the tyre, even at the largest wheel size.
		const extra = Math.min(
			0.12,
			Math.max(0, tyre + 0.1 - (long - overhang - between)),
		);
		deliveryBox(to, rear, extra, detail);
		const { add, pair } = to;
		// The wings sweep back into the running boards under the doors.
		winged(
			add,
			"front wing",
			wings,
			[
				{ z: 2.16, y: 0.423, in: 0.24, out: 0.77, hangs: 0.065 },
				{ z: 2.14, y: 0.652, in: 0.246, out: 0.858, hangs: 0.163 },
				{ z: 1.97, y: 0.85, in: 0.27, out: 0.9, hangs: 0.206 },
				{ z: 1.73, y: 0.96, in: 0.285, out: 0.91, hangs: 0.176 },
				{ z: 1.48, y: 0.966, in: 0.325, out: 0.91, hangs: 0.163 },
				{ z: 1.25, y: 0.884, in: 0.39, out: 0.91, hangs: 0.127 },
				{ z: 1.07, y: 0.666, in: 0.56, out: 0.91, hangs: 0.097 },
				{ z: 0.934, y: 0.421, in: 0.636, out: 0.903, hangs: 0.065 },
				{ z: 0.858, y: 0.384, in: 0.648, out: 0.9, hangs: 0.037 },
			],
			{ crown: 0.062, sunk: 0.064, soft: 0.29, detail },
		);
		winged(
			add,
			"rear wing",
			wings,
			Array.from({ length: 11 }, (_, i) => {
				const a = (i * Math.PI) / 10;
				return {
					z: rear + (0.583 + (i > 5 ? extra : 0)) * Math.cos(a),
					y: 0.39 + 0.546 * Math.sin(a),
					in: 0.565,
					out: 0.91,
					hangs: 0.103,
				};
			}),
			{ crown: 0.024, soft: 0.205, detail },
		);
		const [step, mat, edge] = [box(), box(), box()];
		block(step, [0.56, 0.332, -0.754], [0.896, 0.397, 0.912], 0.014);
		for (const z of [-0.57, 0.1, 0.73])
			block(step, [0.336, 0.348, z], [0.65, 0.422, z + 0.058], 0.004);
		block(mat, [0.702, 0.395, 0.069], [0.88, 0.402, 0.86], 0.003);
		for (let i = 0; i < 4; i++)
			block(
				mat,
				[0.736 + 0.038 * i, 0.402, 0.085],
				[0.75 + 0.038 * i, 0.408, 0.85],
				0,
			);
		block(edge, [0.895, 0.348, -0.743], [0.901, 0.363, 0.886], 0.002);
		pair("running board", wings, step);
		pair("step tread", "rubber", mat);
		pair("step trim", "chrome", edge);
		under(add, {
			from: -2.15,
			to: 2.102,
			half: 0.515,
			y: 0.411,
			axles: [front, rear].map((z) => ({ z, y: sizes.tyre / 2 })),
			track: 0.744,
		});
		bumpers(to);
	},
);

/** The cab narrows at its shoulders. The two halves of the windscreen lean back together. */
function cab({ add, pair, joints }: Bench, detail: number) {
	const cab = shelled({
		sections: (
			[
				// z, half width at the waist, rake of the front post, crown of the roof
				[1.223, 0.593, 0.114, 1.839],
				[1.154, 0.693, 0.1, 1.874],
				[1.042, 0.744, 0.078, 1.916],
				[0.958, 0.756, 0.075, 1.932],
				[0.304, 0.756, 0, 1.937],
				[0.222, 0.749, 0, 1.923],
				[0.148, 0.71, 0, 1.894],
				[0.106, 0.639, 0, 1.83],
			] as const
		).map(([z, x, lean, top]) =>
			roundSection({
				z,
				sill: [x - 0.045, 0.432, -Math.max(0, z - 0.858) * 0.62],
				mid: [x + 0.013, 0.89, -Math.max(0, z - 0.99) * 0.223],
				belt: [x, 1.268],
				rail: [x - 0.054, 1.817, -lean],
				inner: [x - 0.123, top - 0.018, -lean],
				top,
			}),
		),
		rail: 4,
		front: [0.033, 0.045, 0.048, 0.042, 0],
		rear: [0.012, 0.012, 0.012, 0.012, 0],
		side: (i, l) =>
			i >= 2 && i < 5 && l < 4
				? i === 3 && l === 2
					? "door1glass."
					: "door1."
				: "body",
		end: (which, k, l) =>
			which === "front" && k < 2 && l === 2 ? "screen" : "body",
		sharp: [
			{ level: 0, how: 2 },
			{ level: 2, how: 0.85 },
			{ level: 4, how: 0.85 },
			{ section: 0, how: 1.1 },
			{ section: 7, how: 0.9 },
			{ end: "front", level: 2, how: 1 },
			{ end: "front", level: 3, how: 1 },
		],
		detail,
	});
	skinOf(cab, add, paintOrGlass, movesOf);
	const { find } = cab;
	const [divider, wipe, drip, bead] = [box(), box(), box(), box()];
	const [grip, mirror, glass] = [box(), box(), box()];
	const screen = find("front", [0, 2], [1, 2]);
	bar(
		divider,
		screen,
		[
			[0, 0],
			[0, 1],
		],
		0.035,
		0.019,
		-0.009,
	);
	bar(
		wipe,
		screen,
		[
			[0.74, 0.98],
			[0.28, 0.32],
		],
		0.012,
		0.016,
		-0.018,
	);
	bar(
		wipe,
		screen,
		[
			[0.225, 0.12],
			[0.347, 0.68],
		],
		0.017,
		0.014,
		-0.011,
	);
	add("split screen", "paint", divider);
	pair("wipers", "trim", wipe);
	bar(
		drip,
		find("side", [1, 4], [5, 4]),
		[
			[0.01, 0.07],
			[0.99, 0.07],
		],
		0.024,
		0.027,
		-0.019,
		12,
	);
	pair("rain gutter", "paint", drip);
	const side = find("side", [2, 1], [4, 1]);
	joints.push(...doorJoints(side(0, 0, -0.005).at));
	bar(
		bead,
		side,
		[
			[0.014, 0.916],
			[0.986, 0.916],
		],
		0.028,
		0.016,
		-0.01,
		10,
	);
	bar(
		bead,
		find("side", [3, 2], [3, 2]),
		[
			[0.22, 0],
			[0.137, 1],
		],
		0.018,
		0.016,
		-0.008,
	);
	eachDoor(add, "door trim", "chrome", bead);
	const [x, y, z] = side(0.885, 0.702).at;
	swept(
		grip,
		line([
			[x - 0.004, y, z],
			[x + 0.034, y, z],
			[x + 0.043, y, z + 0.081],
			[x + 0.013, y, z + 0.14],
		]),
		[0.024, 0.02],
		{ rows: 10, sides: 8 },
	);
	eachDoor(add, "door handle", "chrome", grip);
	const at: V = [1.012, 1.468, 1.078];
	post(mirror, side(0.063, 0.828).at, at, [0.022, 0.018], { sides: 8 });
	post(mirror, at, [1.018, 1.468, 1.056], [0.142, 0.148], { sides: 20 });
	post(glass, [1.018, 1.468, 1.056], [1.019, 1.468, 1.052], [0.132, 0.132], {
		sides: 20,
		bevel: 0,
	});
	eachDoor(add, "mirror bracket", "steel", mirror);
	eachDoor(add, "mirror glass", "chrome", glass);

	const [seat, dash, wheel, floor] = [box(), box(), box(), box()];
	seated(seat, [0, 0.794, 0.615], 1.245, 0.585, false);
	block(dash, [-0.595, 1.032, 1.055], [0.595, 1.227, 1.212], 0.034);
	steering(wheel, [-0.356, 1.15, 0.903], [0, 0.57, -0.82], 0.201);
	block(floor, [-0.7, 0.411, 0.116], [0.7, 0.463, 0.946], 0.01);
	block(floor, [-0.571, 0.463, 0.337], [0.571, 0.676, 0.836], 0.016);
	add("bench", "seat", seat);
	add("dash", "paint", dash);
	add("steering wheel", "trim", wheel);
	add("cab floor", "trim", floor);
}

function bonnet({ add, pair, joints }: Bench, detail: number) {
	const hood = shelled({
		sections: (
			[
				[2.087, 0.307, 1.165],
				[2.049, 0.349, 1.197],
				[1.953, 0.371, 1.22],
				[1.376, 0.482, 1.264],
				[1.265, 0.526, 1.272],
				[1.185, 0.553, 1.272],
			] as const
		).map(([z, x, y]): Section => ({
			z,
			at: [
				[x - 0.044, 0.439],
				[x, 0.523],
				[x + 0.012, 0.877],
				[x, y - 0.132],
				[x - 0.02, y - 0.064],
				[x - 0.089, y - 0.012],
				[x * 0.42, y],
				[0, y + 0.009],
			],
		})),
		rail: 4,
		front: [0.07, 0.075, 0.07, 0.04, 0],
		side: (i, l) => (l >= 3 && i >= 1 && i <= 3 ? "bonnet" : "cowl"),
		end: (_, k, l) => (k < 2 && (l === 1 || l === 2) ? "grille" : "cowl"),
		sharp: [
			{ section: 0, how: 1.3 },
			{ level: 3, how: 0.8 },
			{ level: 0, how: 2 },
			{ end: "front", level: 3, how: 0.7 },
		],
		detail,
	});
	skinOf(hood, add, (p) => (p === "grille" ? "dark" : "paint"), movesOf);
	joints.push({
		name: "bonnet",
		at: [0, 1.27, 1.265],
		about: [-1, 0, 0],
		most: 0.95,
	});
	const [ribs, band, vents, spine, ridge] = [box(), box(), box(), box(), box()];
	const face = hood.find("front", [0, 1], [1, 2]);
	const flank = hood.find("side", [1, 2], [3, 2]);
	for (let i = 0; i < 7; i++) {
		const u = (i + 0.5) / 7;
		bar(
			ribs,
			face,
			[
				[u, 0],
				[u, 1],
			],
			0.014,
			0.043,
			-0.004,
			detail ? 8 : 3,
		);
	}
	bar(
		ribs,
		face,
		[
			[0, 0],
			[1, 0],
			[1, 1],
			[0, 1],
		],
		0.026,
		0.04,
		-0.008,
	);
	bar(
		spine,
		face,
		[
			[0, 0],
			[0, 1],
		],
		0.029,
		0.04,
		-0.014,
	);
	bar(
		ridge,
		hood.find("side", [1, 6], [3, 6]),
		[
			[0, 1],
			[1, 1],
		],
		0.019,
		0.012,
		-0.006,
	);
	pair("radiator bars", "chrome", ribs);
	add("radiator centre", "chrome", spine);
	add("bonnet ridge", "chrome", ridge, "bonnet");
	bar(
		band,
		flank,
		[
			[0.02, 0.94],
			[0.99, 0.94],
		],
		0.02,
		0.014,
		-0.007,
		12,
	);
	for (let i = 0; i < 8; i++) {
		const u = 0.485 + i * 0.057;
		bar(
			vents,
			flank,
			[
				[u, 0.14],
				[u + 0.041, 0.795],
			],
			0.018,
			0.007,
			-0.004,
			3,
		);
	}
	pair("bonnet vents", "trim", vents);
	pair("bonnet trim", "chrome", band);
	const [engine, head] = [box(), box()];
	block(engine, [-0.225, 0.44, 1.287], [0.225, 0.96, 1.997], 0.03);
	block(head, [-0.142, 0.96, 1.353], [0.142, 1.1, 1.913], 0.026);
	for (let i = 0; i < 6; i++)
		block(
			head,
			[-0.158, 1.024, 1.384 + i * 0.087],
			[0.158, 1.117, 1.408 + i * 0.087],
			0.006,
		);
	add("engine", "trim", engine);
	add("cylinder head", "steel", head);

	const [ring, bowl, lit, cover] = [box(), box(), box(), box()];
	const centre: V = [0.542, 1.024, 2.027];
	const way: V = [0, 0, 1];
	roundLamp({ ring, bowl, lit, cover }, 0.116, centre, way);
	const [mount, shell] = [box(), box()];
	spun(
		shell,
		rounds([
			[0, -0.228],
			[0.082, -0.174, 0.052],
			[0.115, -0.081, 0.04],
			[0.115, -0.027],
		]),
		detail ? 24 : 12,
	);
	set(mount, shell, centre, way);
	post(mount, [0.542, 0.808, 1.958], [0.542, 0.969, 1.958], [0.059, 0.042], {
		sides: 10,
	});
	pair("lamp housing", "paint", mount);
	pair("lamp ring", "chrome", ring);
	pair("lamp bowl", "alu", bowl);
	pair("lamp light", "lit", lit);
	pair("lamp cover", "lens", cover);
}

function bumpers({ add, pair }: Bench) {
	const [blade, iron, plates] = [box(), box(), box()];
	for (const end of [1, -1]) {
		across(
			blade,
			[
				[0, 0.421, end * 2.248],
				[0.54, 0.421, end * 2.238],
				[0.803, 0.421, end * 2.199],
				[0.889, 0.421, end * 2.109],
			],
			[0.107, 0.042],
		);
		block(iron, [0.325, 0.404, end * 2.02], [0.381, 0.438, end * 2.234], 0.006);
		block(
			plates,
			[-0.177, 0.339, end * 2.267],
			[0.177, 0.481, end * 2.28],
			0.004,
		);
	}
	add("bumpers", "chrome", blade);
	pair("bumper irons", "dark", iron);
	add("plates", "plate", plates);
}
