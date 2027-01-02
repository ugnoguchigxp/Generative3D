/** Temporary works: the protective deck spans the sidewalk. Only the kerb line is cross braced. */
import {
	board,
	bar,
	quad,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
} from "../house/pieces";
import type { Worded } from "../station";
import type { V } from "../vector";
import type { Shed } from "./sheds";

const zinc: Of = { stuff: "iron", tint: [0.65, 0.66, 0.625] };
const steel: Of = { stuff: "iron", tint: [0.28, 0.32, 0.34] };
const dark: Of = { stuff: "iron", tint: [0.135, 0.166, 0.18] };
const wood: Of = { stuff: "planks", tint: [0.52, 0.405, 0.28] };
const pine: Of = { stuff: "paint", tint: [0.095, 0.324, 0.241] };
const blue: Of = { stuff: "paint", tint: [0.14, 0.29, 0.465] };
const white: Of = { stuff: "paint", tint: [0.86, 0.845, 0.78] };
const orange: Of = { stuff: "paint", tint: [0.82, 0.39, 0.155] };
const yellow: Of = { stuff: "paint", tint: [0.86, 0.63, 0.195] };
const tube: Of = { stuff: "lamp", tint: [0.94, 0.955, 0.89], seed: 253 };
const mesh: Of = { stuff: "dark", tint: [0.093, 0.128, 0.139] };
function label(
	lines: Worded[],
	f: Frame,
	x: number,
	y: number,
	z: number,
	words: string,
	wide: number,
	high: number,
	ink = white.tint,
) {
	lines.push({
		in: within(f, [0, 0, z]),
		at: [x, y],
		words,
		type: "heavy",
		high,
		most: wide,
		down: false,
		ink,
		seed: 128,
	});
}

function post(out: Built, f: Frame, x: number, z: number, h: number) {
	board(out, f, [x - 0.16, 0, z - 0.17], [x + 0.16, 0.058, z + 0.17], wood);
	board(out, f, [x - 0.12, 0.058, z - 0.12], [x + 0.12, 0.091, z + 0.12], dark);
	turned(
		out,
		f,
		[x, 0, z],
		[
			[0.039, 0.09],
			[0.039, 0.32],
			[0.064, 0.325],
			[0.064, h - 0.13],
			[0.089, h - 0.105],
			[0.089, h],
		],
		zinc,
		10,
	);
	board(
		out,
		f,
		[x - 0.123, h - 0.052, z - 0.12],
		[x + 0.123, h, z + 0.12],
		steel,
	);
	for (const y of [0.26, 1.29, h - 0.61])
		turned(
			out,
			f,
			[x, y, z],
			[
				[0.038, 0],
				[0.083, 0.014],
				[0.083, 0.079],
				[0.041, 0.092],
			],
			steel,
			8,
		);
	// High visibility sleeves with reflector tape over the screw jacks.
	for (const [bottom, top, paint] of [
		[0.32, 0.91, yellow],
		[0.91, 0.971, dark],
		[0.971, 1.059, white],
		[1.059, 1.214, yellow],
	] as const)
		turned(
			out,
			f,
			[x, 0, z],
			[
				[0.069, bottom],
				[0.069, top],
				[0.061, top],
			],
			paint,
			10,
		);
}

function structure(out: Built, s: Shed) {
	const { f, length: l, depth: w, rear, outer, posts, ceiling: h, deck } = s;
	const edge = w - 0.125;
	const centre = (rear + outer) / 2;
	for (const z of [rear, outer]) {
		for (const y of [h, h + 0.172])
			board(
				out,
				f,
				[0.055, y, z - 0.115],
				[l - 0.055, y + 0.03, z + 0.115],
				steel,
			);
		board(
			out,
			f,
			[0.055, h + 0.03, z - 0.024],
			[l - 0.055, h + 0.172, z + 0.024],
			dark,
		);
	}
	for (const [j, x] of posts.entries()) {
		for (const z of [rear, outer]) {
			post(out, f, x, z, h);
			// Short knee braces only above head height.
			const toward = z === rear ? 1 : -1;
			bar(
				out,
				f,
				[x, h - 0.57, z],
				[x, h + 0.197, z + toward * 0.83],
				0.066,
				0.064,
				zinc,
			);
			for (const sign of [-1, 1])
				if (x + sign * 0.97 > 0 && x + sign * 0.97 < l)
					bar(
						out,
						f,
						[x, h - 0.55, z],
						[x + sign * 0.97, h, z],
						0.055,
						0.055,
						steel,
					);
		}
		board(
			out,
			f,
			[x - 0.051, h + 0.15, rear - 0.14],
			[x + 0.051, h + 0.202, outer + 0.14],
			steel,
		);
		const next = posts[j + 1];
		if (!next) continue;
		if (!s.doors.some((d) => d > x && d < next)) {
			bar(
				out,
				f,
				[x, 0.318, outer + 0.041],
				[next, h - 0.561, outer + 0.041],
				0.047,
				0.049,
				zinc,
			);
			bar(
				out,
				f,
				[next, 0.318, outer - 0.041],
				[x, h - 0.561, outer - 0.041],
				0.047,
				0.049,
				zinc,
			);
			board(
				out,
				f,
				[x - 0.04, 1.298, outer - 0.022],
				[next + 0.04, 1.356, outer + 0.025],
				steel,
			);
		}
	}
	// Transverse I beams, timber sleepers and a continuous plank floor.
	const count = Math.ceil((l - 0.24) / 0.83);
	for (let j = 0; j <= count; j++) {
		const x = 0.12 + ((l - 0.24) * j) / count;
		board(
			out,
			f,
			[x - 0.073, h + 0.202, 0.185],
			[x + 0.073, h + 0.227, edge],
			steel,
		);
		board(
			out,
			f,
			[x - 0.019, h + 0.227, 0.185],
			[x + 0.019, h + 0.37, edge],
			zinc,
		);
		board(
			out,
			f,
			[x - 0.083, h + 0.37, 0.185],
			[x + 0.083, h + 0.391, edge],
			steel,
		);
	}
	board(out, f, [0.04, h + 0.391, 0.18], [l - 0.04, deck, edge], wood);
	board(
		out,
		f,
		[0.035, deck - 0.15, edge - 0.08],
		[l - 0.035, deck, edge + 0.015],
		dark,
	);
	for (const x of [0.125, l - 0.125])
		board(
			out,
			f,
			[x - 0.084, h + 0.047, 0.18],
			[x + 0.084, h + 0.38, edge],
			steel,
		);
	board(
		out,
		f,
		[0.12, h + 0.133, centre + 0.126],
		[l - 0.12, h + 0.166, centre + 0.167],
		dark,
	);
	for (let i = 0; i < s.lights; i++) {
		const x = (i + 0.5) * s.pitch;
		for (const sign of [-1, 1]) {
			const k = x + 0.42 * sign;
			board(
				out,
				f,
				[k - 0.012, h + 0.021, centre - 0.012],
				[k + 0.012, h + 0.391, centre + 0.012],
				dark,
			);
		}
		board(
			out,
			f,
			[x - 0.62, h - 0.011, centre - 0.112],
			[x + 0.62, h + 0.071, centre + 0.112],
			steel,
		);
		for (const z of [centre - 0.057, centre + 0.057])
			board(
				out,
				f,
				[x - 0.56, h - 0.057, z - 0.025],
				[x + 0.56, h - 0.011, z + 0.025],
				tube,
			);
	}
}

function fascia(out: Built, lines: Worded[], s: Shed, street: string) {
	const { f, length: l, depth: w, deck, avenue } = s;
	const edge = w - 0.12;
	const face = avenue ? white : pine,
		trim = avenue ? blue : pine;
	const y = deck - 0.24;
	const end = y + 1.24;
	const panels = Math.ceil(l / 2.44);
	for (let i = 0; i < panels; i++) {
		const a = (l * i) / panels,
			b = (l * (i + 1)) / panels;
		board(out, f, [a, y, edge - 0.083], [b, end, edge], face);
		board(out, f, [a, y, edge], [a + 0.034, end, edge + 0.018], steel);
		board(
			out,
			f,
			[a + 0.01, deck, edge - 0.14],
			[a + 0.084, end, edge - 0.083],
			wood,
		);
		for (const h of [y + 0.105, end - 0.104])
			board(
				out,
				f,
				[a + 0.083, h, edge],
				[a + 0.114, h + 0.03, edge + 0.013],
				zinc,
			);
	}
	for (const h of [y - 0.036, end - 0.025])
		board(out, f, [0, h, edge - 0.116], [l, h + 0.056, edge + 0.023], dark);
	for (const side of [0, 1]) {
		const at = within(
			f,
			[side ? l : 0, 0, edge * 0.5],
			side ? Math.PI / 2 : -Math.PI / 2,
		);
		board(out, at, [-edge / 2, y, -0.075], [edge / 2, end, 0], trim);
		for (const h of [y, end - 0.045])
			board(
				out,
				at,
				[-edge / 2, h, -0.094],
				[edge / 2, h + 0.041, 0.023],
				steel,
			);
		if (avenue || street)
			label(
				lines,
				at,
				0,
				y + 0.73,
				0.01,
				avenue ? "PLAZA   280" : street,
				edge * 0.78,
				0.31,
			);
		label(lines, at, 0, y + 0.33, 0.011, "SIDEWALK   OPEN", edge * 0.6, 0.155);
	}
	const colour = avenue ? blue : dark;
	const plaque = within(f, [l - 2.46, y + 0.61, edge + 0.026]);
	board(out, plaque, [-1.53, -0.425, 0], [1.53, 0.425, 0.034], white);
	board(out, plaque, [-1.5, 0.18, 0.034], [1.5, 0.402, 0.046], colour);
	label(lines, plaque, 0, 0.292, 0.051, "FACADE  RESTORATION", 2.84, 0.154);
	label(
		lines,
		plaque,
		0,
		-0.009,
		0.04,
		"WEST  SIDE  ACCESS",
		2.73,
		0.174,
		dark.tint,
	);
	label(
		lines,
		plaque,
		0,
		-0.267,
		0.04,
		"SIDEWALK  SHED",
		2.61,
		0.113,
		dark.tint,
	);
	if (avenue)
		label(
			lines,
			f,
			(l - 4.2) / 2,
			y + 0.61,
			edge + 0.033,
			"280   LINDEN   PLAZA",
			l - 4.68,
			0.41,
			blue.tint,
		);
	else {
		board(
			out,
			f,
			[0.62, y + 0.35, edge + 0.022],
			[2.56, y + 0.913, edge + 0.043],
			white,
		);
		label(
			lines,
			f,
			1.59,
			y + 0.637,
			edge + 0.051,
			"HARBOR",
			1.74,
			0.311,
			pine.tint,
		);
	}
}

/** Outriggers support a catch net. Its outer edge dips between the end ties. */
function catchNet(
	out: Built,
	net: Built,
	f: Frame,
	a: number,
	b: number,
	y: number,
	reach: number,
) {
	const tip = 1.73 + reach;
	for (const x of [a, b]) {
		bar(out, f, [x, y, 1.71], [x, y + 1.24, tip], 0.048, 0.048, zinc);
		bar(out, f, [x, y + 2.13, 1.71], [x, y + 1.24, tip], 0.018, 0.018, dark);
	}
	const at = (i: number, j: number): V => {
		const u = i / 10,
			v = j / 6;
		const drop = 0.75 * 4 * u * (1 - u) * v + 0.43 * 4 * v * (1 - v);
		return [a + (b - a) * u, y + 1.24 * v - drop, 1.73 + reach * v];
	};
	for (let i = 0; i < 10; i++) {
		for (let j = 0; j < 6; j++)
			quad(
				net,
				f,
				[at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
				mesh,
			);
		bar(out, f, at(i, 6), at(i + 1, 6), 0.034, 0.037, dark);
	}
}

function scaffold(out: Built, net: Built, s: Shed) {
	const { f, deck, length: l, levels } = s;
	if (!levels) return;
	const bays = Math.max(3, Math.round((l * 0.68) / 2.4));
	const pitch = (l * 0.68 - 0.27) / bays;
	const top = deck + levels * 2.15 + 1.04;
	const left = 0.27;
	for (let j = 0; j <= bays; j++) {
		const x = left + j * pitch;
		for (const z of [0.49, 1.65]) {
			board(
				out,
				f,
				[x - 0.134, deck, z - 0.114],
				[x + 0.134, deck + 0.072, z + 0.114],
				steel,
			);
			turned(
				out,
				f,
				[x, 0, z],
				[
					[0.035, deck],
					[0.035, top],
				],
				zinc,
				8,
			);
		}
		for (let i = 0; i <= levels; i++) {
			const y = deck + 2.15 * i;
			if (i)
				board(
					out,
					f,
					[x - 0.042, y - 0.13, 0.414],
					[x + 0.042, y - 0.059, 1.728],
					steel,
				);
			if (i && j % 2 === 0)
				bar(
					out,
					f,
					[x, y + 0.16, -0.13],
					[x, y + 0.16, 1.69],
					0.046,
					0.046,
					steel,
				);
			if (j === 0)
				board(
					out,
					f,
					[x - 0.048, y + 0.917, 0.456],
					[x + 0.048, y + 0.964, 1.68],
					zinc,
				);
			board(
				out,
				f,
				[x - 0.055, y + 0.902, 1.599],
				[x + 0.055, y + 0.986, 1.713],
				orange,
			);
			if (j === bays) continue;
			if (i) {
				for (let k = 0; k < 4; k++) {
					const z = 0.485 + 0.29 * k;
					board(out, f, [x, y - 0.059, z], [x + pitch, y, z + 0.285], wood);
				}
				board(out, f, [x, y, 1.58], [x + pitch, y + 0.136, 1.611], orange);
			}
			for (const d of [0.485, 0.93])
				bar(
					out,
					f,
					[x, y + d, 1.65],
					[x + pitch, y + d, 1.65],
					0.038,
					0.038,
					zinc,
				);
			if (i === levels) continue;
			if (j % 3 !== 1) {
				bar(
					out,
					f,
					[x, y + 0.14, 1.677],
					[x + pitch, y + 2.074, 1.677],
					0.043,
					0.043,
					zinc,
				);
				bar(
					out,
					f,
					[x, y + 2.074, 1.628],
					[x + pitch, y + 0.14, 1.628],
					0.039,
					0.039,
					zinc,
				);
			}
			// Leave the last bay uncovered so the edge of the framing is visible.
			if (j < bays - 1) {
				for (let n = 0; n < 4; n++) {
					const edge = (k: number, h: number): V => [
						x + (pitch * k) / 4,
						h,
						1.744 + 0.053 * Math.sin((k * Math.PI) / 4),
					];
					const high = i === levels - 1 ? top : y + 2.15;
					quad(
						net,
						f,
						[edge(n, y), edge(n + 1, y), edge(n + 1, high), edge(n, high)],
						mesh,
					);
				}
			}
		}
	}
	// The open end has a ladder on its outside. Keep the intermediate bays free at waist height.
	const end = left + pitch * bays;
	for (const z of [0.785, 1.355]) {
		board(
			out,
			f,
			[end + 0.146, deck, z - 0.026],
			[end + 0.194, top, z + 0.026],
			steel,
		);
		for (let j = 0; j <= levels; j++) {
			const y = deck + j * 2.15;
			board(
				out,
				f,
				[end - 0.043, y - 0.058, z - 0.026],
				[end + 0.184, y + 0.024, z + 0.026],
				zinc,
			);
		}
	}
	for (let y = deck + 0.27; y < top - 0.05; y += 0.27)
		board(out, f, [end + 0.15, y, 0.784], [end + 0.19, y + 0.035, 1.356], zinc);
	const height = deck + Math.min(2, levels - 1) * 2.15;
	for (let i = 0; i + 2 <= bays; i += 2)
		catchNet(
			out,
			net,
			f,
			left + i * pitch,
			left + (i + 2) * pitch,
			height,
			s.outer - 1.74,
		);
}

/** Keep the tenant names visible to people approaching from either end of the shed. */
export function hangingSign(
	out: Built,
	lines: Worded[],
	f: Frame,
	ceiling: number,
	name: string,
	paint: Of,
) {
	const h = Math.min(3.18, ceiling - 0.15);
	board(out, f, [-0.03, h - 0.033, 0.1], [0.03, h + 0.036, 1.7], steel);
	for (const z of [0.62, 1.5])
		board(out, f, [-0.014, h - 0.13, z - 0.014], [0.014, h, z + 0.014], zinc);
	board(out, f, [-0.056, h - 0.66, 0.401], [0.056, h - 0.124, 1.727], dark);
	for (const sign of [-1, 1]) {
		const at = within(
			f,
			[0.056 * sign, h - 0.391, 1.064],
			(sign * Math.PI) / 2,
		);
		board(out, at, [-0.638, -0.24, 0], [0.638, 0.24, 0.012], white);
		board(out, at, [-0.616, -0.218, 0.011], [0.616, 0.218, 0.024], paint);
		label(lines, at, 0, 0, 0.028, name, 1.12, 0.176);
	}
}

/** The work zone ends here. One arrow points back to the shed and the other to the parking lane. */
function curbSigns(out: Built, lines: Worded[], s: Shed) {
	const f = within(s.f, [s.length + 1.23, 0, s.outer + 0.13], -Math.PI / 2);
	const red: Of = { stuff: "paint", tint: [0.61, 0.201, 0.153] };
	board(out, f, [-0.096, 0, -0.096], [0.096, 0.109, 0.096], dark);
	board(out, f, [-0.033, 0.1, -0.033], [0.033, 3.22, 0.033], steel);
	for (const [y, colour, direction] of [
		[2.785, red, -1],
		[2.04, pine, 1],
	] as const) {
		board(out, f, [-0.277, y - 0.349, 0.033], [0.277, y + 0.349, 0.072], white);
		board(out, f, [-0.26, y + 0.085, 0.072], [0.26, y + 0.33, 0.078], colour);
		label(
			lines,
			f,
			0,
			y + 0.206,
			0.081,
			direction < 0 ? "NO STANDING" : "2 HR PARKING",
			0.481,
			0.074,
		);
		label(
			lines,
			f,
			0,
			y - 0.013,
			0.081,
			direction < 0 ? "WORK ZONE" : "8 AM - 6 PM",
			0.444,
			0.062,
			colour.tint,
		);
		label(
			lines,
			f,
			0,
			y - 0.119,
			0.081,
			direction < 0 ? "ANY TIME" : "MON - SAT",
			0.38,
			0.054,
			colour.tint,
		);
		board(out, f, [-0.18, y - 0.26, 0.072], [0.18, y - 0.233, 0.081], colour);
		for (const sign of [-1, 1])
			bar(
				out,
				f,
				[0.19 * direction, y - 0.246, 0.079],
				[0.117 * direction, y - 0.246 + 0.05 * sign, 0.079],
				0.021,
				0.022,
				colour,
			);
	}
}

export function sidewalkSheds(
	out: Built,
	net: Built,
	lines: Worded[],
	sheds: Shed[],
	street: string,
) {
	for (const s of sheds) {
		structure(out, s);
		fascia(out, lines, s, street);
		if (!s.avenue) curbSigns(out, lines, s);
		scaffold(out, net, s);
	}
}
