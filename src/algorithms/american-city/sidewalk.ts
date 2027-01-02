/** The avenue sidewalk, from the corner to the subway stairs. Distances measured from the kerb. */
import {
	bar,
	board,
	frame,
	quad,
	sheet,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
	type Rgb,
} from "../house/pieces";
import type { Worded } from "../station";
import type { Streets } from "./index";
import { cartPosition, subway } from "./street";
import { dark, sill } from "./upper";

const black: Of = { stuff: "paint", tint: [0.08, 0.095, 0.105] };
const steel: Of = { stuff: "iron", tint: [0.6, 0.61, 0.59] };
const white: Of = { stuff: "paint", tint: [0.91, 0.895, 0.82] };
const navy: Of = { stuff: "paint", tint: [0.125, 0.285, 0.475] };
const gold: Of = { stuff: "paint", tint: [0.89, 0.61, 0.19] };
const red: Of = { stuff: "paint", tint: [0.68, 0.225, 0.15] };
const green: Of = { stuff: "iron", tint: [0.12, 0.25, 0.2] };
const bulb: Of = { stuff: "lamp", tint: [0.95, 0.88, 0.71] };

function label(
	lines: Worded[],
	f: Frame,
	words: string,
	x: number,
	y: number,
	z: number,
	high: number,
	most: number,
	ink: Rgb = white.tint,
) {
	if (words)
		lines.push({
			in: within(f, [0, 0, z]),
			at: [x, y],
			words,
			type: "heavy",
			high,
			most,
			down: false,
			ink,
			seed: 128,
		});
}

function disc(
	out: Built,
	f: Frame,
	x: number,
	y: number,
	z: number,
	r: number,
	of: Of,
) {
	sheet(
		out,
		f,
		Array.from({ length: 28 }, (_, i) => {
			const a = (i * Math.PI) / 14;
			return [x + r * Math.cos(a), y + r * Math.sin(a)] as const;
		}),
		[],
		z,
		of,
	);
}

function station(out: Built, lines: Worded[], roads: Streets, name: string) {
	const { x0, x1, z0, z1, steps, run, rise } = subway(roads);
	const f = frame([(x0 + x1) / 2, 0, z1]),
		w = (x1 - x0) / 2,
		length = z1 - z0;
	const tile: Of = { stuff: "tile", tint: [0.64, 0.69, 0.62] };
	const floor = -steps * rise;
	for (let i = 0; i < steps; i++) {
		const y = -(i + 1) * rise,
			z = -i * run;
		board(out, f, [-w, floor - 0.1, z - run], [w, y, z], {
			stuff: "concrete",
			tint: [0.43, 0.42, 0.4],
		});
		board(out, f, [-w, y, z - run], [w, y + 0.005, z - run + 0.04], gold);
	}
	// The passage turns left under the slabs. End the sight line at a tiled wayfinding wall.
	const back = -length - 2.05;
	board(out, f, [-w - 2, floor - 0.16, back], [w, floor, -length], sill);
	board(out, f, [-w - 2, -0.49, back], [w, -0.17, -length], dark);
	board(out, f, [-w - 2, floor, back - 0.1], [w, -0.49, back], tile);
	board(out, f, [w, floor, back], [w + 0.12, -0.49, -length], tile);
	board(out, f, [-w - 2, floor, back], [-w - 1.9, -0.49, -length], dark);
	board(out, f, [-w - 2, floor, -length], [-w, -0.49, -length + 0.12], tile);
	board(out, f, [-w - 1.9, -1.93, back], [w, -1.81, back + 0.033], green);
	board(out, f, [-w, -0.69, -length], [w, 0, -length + 0.045], green);
	board(out, f, [-0.63, -0.744, -length], [0.63, -0.69, -length + 0.035], bulb);
	board(out, f, [-0.74, -1.67, back], [0.74, -1.2, back + 0.071], black);
	label(lines, f, "←  Trains", 0, -1.43, back + 0.078, 0.196, 1.28);
	for (const s of [-1, 1]) {
		const x = s * (w + 0.062);
		board(out, f, [x - 0.062, floor, -length], [x + 0.062, 0.123, 0], tile);
		board(out, f, [x - 0.095, 0, -length - 0.15], [x + 0.095, 0.149, 0], sill);
		bar(
			out,
			f,
			[s * (w - 0.078), 0.87, 0],
			[s * (w - 0.078), floor + 0.87, -length],
			0.048,
			0.05,
			steel,
		);
		for (let j = 0; j < steps; j += 4)
			bar(
				out,
				f,
				[x, 0.87 - j * rise, -j * run],
				[s * (w - 0.078), 0.87 - j * rise, -j * run],
				0.038,
				0.04,
				green,
			);
		for (const y of [0.235, 1.06, 1.18])
			board(
				out,
				f,
				[x - 0.036, y, -length - 0.07],
				[x + 0.036, y + 0.054, 0],
				green,
			);
		for (let i = 0; i <= 36; i++) {
			const z = (-length * i) / 36,
				a = i % 12 ? 0.014 : 0.046;
			board(out, f, [x - a, 0.135, z - a], [x + a, 1.22, z + a], green);
		}
		turned(
			out,
			f,
			[x, 0, 0],
			[
				[0.125, 0],
				[0.125, 0.33],
				[0.079, 0.39],
				[0.06, 2.69],
				[0.125, 2.78],
				[0.125, 2.84],
			],
			green,
		);
		turned(
			out,
			f,
			[x, 2.83, 0],
			[
				[0.1, 0],
				[0.187, 0.1],
				[0.215, 0.18],
			],
			bulb,
			20,
		);
		turned(
			out,
			f,
			[x, 2.83, 0],
			[
				[0.216, 0.18],
				[0.199, 0.26],
				[0.142, 0.34],
				[0.07, 0.38],
				[0, 0.39],
			],
			{ stuff: "lamp", tint: [0.13, 0.59, 0.35] },
			20,
		);
	}
	for (const y of [0.24, 1.16])
		board(
			out,
			f,
			[-w - 0.12, y, -length - 0.082],
			[w + 0.12, y + 0.066, -length + 0.012],
			green,
		);
	for (let j = -5; j <= 5; j++)
		board(
			out,
			f,
			[j * 0.145 - 0.014, 0.13, -length - 0.045],
			[j * 0.145 + 0.014, 1.21, -length - 0.012],
			green,
		);
	board(
		out,
		f,
		[-w - 0.15, 0, -length - 0.16],
		[w + 0.15, 0.15, -length],
		sill,
	);
	board(out, f, [-w - 0.04, 2.14, -0.05], [w + 0.04, 2.78, 0.05], black);
	board(out, f, [-w, 2.72, 0.05], [w, 2.738, 0.058], white);
	board(out, f, [-0.69, 2.102, -0.04], [0.69, 2.144, 0.032], bulb);
	label(lines, f, "Subway", -0.28, 2.535, 0.057, 0.21, 0.95);
	label(lines, f, name, 0, 2.293, 0.057, 0.115, 1.46);
	for (const [x, route] of [
		[0.358, "1"],
		[0.644, "2"],
	] as const) {
		disc(out, f, x, 2.54, 0.058, 0.124, red);
		label(lines, f, route, x, 2.54, 0.064, 0.157, 0.16);
	}
}

function pushcart(out: Built, lines: Worded[], f: Frame) {
	for (const s of [-1, 1]) {
		const face = within(f, [0, 0, 0.394 * s], s < 0 ? Math.PI : 0);
		for (const x of [-0.65, 0.65]) {
			const axle: Frame = { ...face, y: face.z, z: [0, -1, 0] };
			turned(
				out,
				axle,
				[x, 0, -0.177],
				[
					[0, -0.061],
					[0.148, -0.061],
					[0.177, -0.049],
					[0.177, 0.005],
					[0.148, 0.015],
					[0, 0.015],
				],
				black,
				24,
			);
			disc(out, face, x, 0.177, 0.019, 0.118, steel);
			disc(out, face, x, 0.177, 0.024, 0.052, dark);
		}
		board(out, face, [-0.89, 0.315, 0], [0.89, 0.88, 0.024], navy);
		for (const y of [0.34, 0.83])
			board(out, face, [-0.89, y, 0.024], [0.89, y + 0.025, 0.028], gold);
		label(lines, face, "HOT DOGS", 0, 0.653, 0.03, 0.23, 1.5, gold.tint);
		label(
			lines,
			face,
			"PRETZELS   &   COLD DRINKS",
			0,
			0.452,
			0.03,
			0.071,
			1.55,
		);
	}
	const end = within(f, [0.92, 0, 0], Math.PI / 2);
	board(out, end, [-0.32, 0.333, 0], [0.32, 0.853, 0.016], dark);
	board(out, end, [-0.305, 0.352, 0.016], [0.305, 0.834, 0.027], steel);
	for (let i = 0; i < 6; i++) {
		const y = 0.398 + i * 0.043;
		board(out, end, [-0.268, y, 0.027], [0.268, y + 0.019, 0.046], dark);
	}
	board(out, end, [-0.26, 0.679, 0.027], [0.027, 0.801, 0.035], red);
	label(lines, end, "NY  0689", -0.117, 0.741, 0.039, 0.052, 0.252);
	for (const x of [-0.336, 0.336])
		bar(out, end, [x, 0.814, 0], [x, 0.87, 0.256], 0.044, 0.042, steel);
	bar(
		out,
		end,
		[-0.356, 0.87, 0.256],
		[0.356, 0.87, 0.256],
		0.056,
		0.054,
		dark,
	);
	board(out, f, [-0.92, 0.26, -0.394], [0.92, 0.92, 0.394], steel);
	board(out, f, [-0.96, 0.91, -0.45], [0.96, 0.986, 0.45], white);
	for (let j = 0; j < 3; j++) {
		const x = -0.65 + 0.434 * j;
		board(out, f, [x - 0.205, 0.985, 0.013], [x + 0.205, 1.036, 0.37], dark);
		board(out, f, [x - 0.188, 1.036, 0.026], [x + 0.188, 1.078, 0.355], steel);
		board(out, f, [x - 0.052, 1.078, 0.18], [x + 0.052, 1.116, 0.223], black);
	}
	for (const x of [-0.86, 0.86])
		board(out, f, [x - 0.027, 0.986, -0.329], [x + 0.027, 1.99, -0.272], steel);
	board(out, f, [-0.91, 1.478, -0.36], [0.91, 1.961, -0.253], navy);
	for (const [i, text] of [
		"BEEF DOG  $4",
		"PRETZEL  $3",
		"SODA  $2",
	].entries()) {
		const x = (i - 1) * 0.58;
		const backdrop = i === 1 ? red : white;
		board(
			out,
			f,
			[x - 0.263, 1.5, -0.253],
			[x + 0.263, 1.938, -0.24],
			backdrop,
		);
		label(lines, f, text, x, 1.833, -0.232, 0.087, 0.46, black.tint);
		if (!i) {
			for (const [y, mat, w] of [
				[1.588, gold, 0.164],
				[1.649, red, 0.19],
				[1.703, gold, 0.164],
			] as const) {
				board(
					out,
					f,
					[x - w, y - 0.029, -0.24],
					[x + w, y + 0.029, -0.224],
					mat,
				);
				for (const s of [-1, 1]) disc(out, f, x + s * w, y, -0.224, 0.03, mat);
			}
			for (let j = 0; j < 8; j++) {
				const u = x - 0.16 + j * 0.04,
					v = j % 2 ? 0.014 : -0.014;
				bar(
					out,
					f,
					[u, 1.65 + v, -0.219],
					[u + 0.04, 1.65 - v, -0.219],
					0.009,
					0.011,
					gold,
				);
			}
		} else if (i === 1) {
			for (const d of [-0.063, 0.063]) {
				disc(out, f, x + d, 1.65, -0.235, 0.108, gold);
				disc(out, f, x + d, 1.65, -0.23, 0.051, red);
				bar(
					out,
					f,
					[x + d, 1.561, -0.223],
					[x - d, 1.684, -0.219],
					0.014,
					0.036,
					gold,
				);
			}
		} else {
			board(out, f, [x - 0.064, 1.545, -0.24], [x + 0.064, 1.748, -0.22], red);
			disc(out, f, x, 1.65, -0.215, 0.047, white);
			for (const y of [1.55, 1.734])
				board(
					out,
					f,
					[x - 0.066, y, -0.22],
					[x + 0.066, y + 0.011, -0.215],
					steel,
				);
		}
	}
	for (const [j, of] of [red, gold, white].entries())
		turned(
			out,
			f,
			[0.46 + j * 0.133, 0.986, 0.22],
			[
				[0.052, 0],
				[0.052, 0.236],
				[0.02, 0.257],
				[0.008, 0.311],
				[0, 0.312],
			],
			of,
		);
	turned(
		out,
		f,
		[0, 0.98, -0.398],
		[
			[0.028, 0],
			[0.028, 0.998],
			[0.028, 1.04],
			[0, 1.04],
		],
		steel,
	);
	bar(out, f, [0, 1.985, -0.398], [0, 2.076, -0.16], 0.057, 0.055, steel);
	turned(
		out,
		f,
		[0, 2.05, -0.16],
		[
			[0.028, 0],
			[0.028, 0.714],
			[0.042, 0.728],
			[0, 0.754],
		],
		steel,
	);
	// Paired faces give the cloth both a sunlit top and a shaded underside.
	const rim = (i: number, r: number, y: number) => {
		const a = ((i - 0.5) * Math.PI) / 6;
		return [1.21 * r * Math.sin(a), y, -0.16 + 0.91 * r * Math.cos(a)] as const;
	};
	for (let i = 0; i < 12; i++) {
		const a = rim(i, 1, 2.29),
			b = rim(i + 1, 1, 2.29),
			c = rim(i + 1, 0.018, 2.764),
			d = rim(i, 0.018, 2.764);
		const of = i % 2 ? navy : gold;
		quad(out, f, [a, b, c, d], of);
		quad(out, f, [d, c, b, a], of);
		const left = rim(i, 1, 2.123),
			right = rim(i + 1, 1, 2.123);
		quad(out, f, [left, right, b, a], of);
		quad(out, f, [right, left, a, b], of);
		bar(out, f, left, right, 0.016, 0.024, white);
		bar(out, f, a, d, 0.017, 0.017, white);
		bar(out, f, [0, 2.05, -0.16], rim(i, 0.63, 2.46), 0.018, 0.018, steel);
	}
}

function stop(out: Built, lines: Worded[], f: Frame) {
	turned(
		out,
		f,
		[0, 0, 0],
		[
			[0.096, 0],
			[0.096, 0.103],
			[0.05, 0.15],
			[0.035, 3.33],
		],
		steel,
	);
	for (const turn of [0, Math.PI]) {
		const g = within(f, [0, 0, 0], turn);
		board(out, g, [-0.216, 1.89, 0], [0.216, 3.31, 0.047], white);
		board(out, g, [-0.216, 2.938, 0.047], [0.216, 3.31, 0.06], navy);
		label(lines, g, "BUS", 0, 3.128, 0.066, 0.144, 0.37);
		for (const [i, text] of ["M7", "M12"].entries()) {
			const y = 2.931 - i * 0.49;
			board(
				out,
				g,
				[-0.216, y - 0.051, 0.047],
				[0.216, y, 0.06],
				i ? red : gold,
			);
			label(lines, g, text, 0, y - 0.184, 0.057, 0.137, 0.37, black.tint);
			label(
				lines,
				g,
				i ? "CROSSTOWN" : "DOWNTOWN",
				0,
				y - 0.326,
				0.057,
				0.064,
				0.37,
				navy.tint,
			);
			label(
				lines,
				g,
				i ? "WEST" : "LOCAL",
				0,
				y - 0.409,
				0.057,
				0.061,
				0.37,
				black.tint,
			);
		}
		board(out, g, [-0.164, 1.06, 0], [0.164, 1.74, 0.064], navy);
		board(out, g, [-0.15, 1.085, 0.064], [0.15, 1.635, 0.072], white);
		for (let j = 0; j < 9; j++)
			board(
				out,
				g,
				[-0.125, 1.13 + j * 0.055, 0.072],
				[0.116, 1.142 + j * 0.055, 0.078],
				navy,
			);
	}
}

function meter(out: Built, lines: Worded[], f: Frame) {
	turned(
		out,
		f,
		[0, 0, 0],
		[
			[0.143, 0],
			[0.143, 0.08],
			[0.089, 0.134],
			[0.068, 0.98],
			[0.139, 1.07],
		],
		dark,
	);
	board(out, f, [-0.185, 1.046, -0.123], [0.185, 1.63, 0.123], dark);
	board(out, f, [-0.199, 1.51, -0.128], [0.199, 1.68, 0.138], navy);
	label(lines, f, "P", 0, 1.6, 0.144, 0.131, 0.3);
	board(out, f, [-0.154, 1.324, 0.123], [0.154, 1.476, 0.135], black);
	board(out, f, [-0.122, 1.359, 0.135], [0.122, 1.447, 0.139], {
		stuff: "paint",
		tint: [0.46, 0.63, 0.55],
	});
	for (const i of [-1, 0, 1]) {
		disc(
			out,
			f,
			i * 0.081,
			1.254,
			0.129,
			0.024,
			i === 1 ? green : i === 0 ? white : red,
		);
	}
	board(out, f, [-0.108, 1.111, 0.123], [0.108, 1.163, 0.152], steel);
	board(out, f, [-0.083, 1.133, 0.152], [0.083, 1.151, 0.156], black);
}

/** Tied bags beside the wheeled bins. Vary the folds around the knot. */
function refuse(out: Built, f: Frame) {
	for (const s of [-1, 1]) {
		const bag = within(f, [s * 0.245, 0, s * 0.116], s * 0.53);
		const h = s < 0 ? 0.62 : 0.51;
		turned(
			out,
			bag,
			[0, 0, 0],
			[
				[0.159, 0],
				[0.238, 0.056],
				[0.255, 0.227],
				[0.211, h - 0.127],
				[0.034, h - 0.015],
				[0.072, h + 0.057],
				[0, h + 0.068],
			],
			s < 0 ? black : dark,
			9,
		);
		turned(
			out,
			bag,
			[0, h - 0.02, 0],
			[
				[0.046, 0],
				[0.046, 0.02],
			],
			steel,
			8,
		);
	}
}

export function streetscape(
	out: Built,
	lines: Worded[],
	roads: Streets,
	name: string,
) {
	const { walkX, walkZ, street } = roads;
	station(out, lines, roads, name);
	pushcart(out, lines, frame(cartPosition(roads), -Math.PI / 2));
	stop(out, lines, frame([-8.7, 0, street - walkZ + 0.54], Math.PI));
	meter(out, lines, frame([walkX - 0.57, 0, -15.57], -Math.PI / 2));
	meter(
		out,
		lines,
		frame([roads.avenue - walkX + 0.62, 0, -12.4], Math.PI / 2),
	);
	refuse(out, frame([walkX - 0.56, 0, -13.22], -Math.PI / 2));
	refuse(out, frame([roads.avenue + 8.36, 0, street - walkZ + 0.57]));
	for (const z of [-10.4, -11.93]) {
		const f = frame([walkX - 0.59, 0, z], -Math.PI / 2);
		for (const x of [-0.365, 0.365]) {
			turned(
				out,
				f,
				[x, 0, 0],
				[
					[0.097, 0],
					[0.097, 0.03],
					[0.032, 0.03],
					[0.032, 0.791],
				],
				dark,
			);
			bar(out, f, [x, 0.79, 0], [0.79 * x, 0.874, 0], 0.064, 0.064, dark);
		}
		for (const y of [0.38, 0.87])
			bar(
				out,
				f,
				[-0.37 + (y > 0.4 ? 0.074 : 0), y, 0],
				[0.37 - (y > 0.4 ? 0.074 : 0), y, 0],
				0.062,
				0.062,
				dark,
			);
	}
	// Paired cellar doors, flush with the pavement, beside the shop's side windows.
	for (const z of [-4.56, -12.68]) {
		const f = frame([0.85, 0, z], -Math.PI / 2);
		board(out, f, [-1.17, 0, -0.68], [1.17, 0.006, 0.68], black);
		for (const s of [-1, 1]) {
			const g = within(f, [s * 0.57, 0, 0]);
			board(out, g, [-0.56, 0.006, -0.642], [0.56, 0.012, 0.642], {
				stuff: "iron",
				tint: [0.32, 0.325, 0.323],
			});
			for (const t of [-0.4, 0.4])
				board(
					out,
					g,
					[s * 0.54 - 0.104, 0.012, t - 0.04],
					[s * 0.54 + 0.104, 0.025, t + 0.04],
					steel,
				);
			board(
				out,
				g,
				[-s * 0.425 - 0.043, 0.012, -0.118],
				[-s * 0.425 + 0.043, 0.018, 0.118],
				dark,
			);
			for (let j = -7; j <= 7; j++)
				board(
					out,
					g,
					[-0.34, 0.012, j * 0.081 - 0.009],
					[0.34, 0.015, j * 0.081 + 0.009],
					dark,
				);
		}
	}
}
