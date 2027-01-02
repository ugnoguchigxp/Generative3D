import { net } from "../../algorithms/boat/hull";
import { norse, type NorseRig } from "../../algorithms/boat/norse";
import { corner, face } from "../../algorithms/solid/pieces";
import { across, add as offset, sub, unit } from "../../algorithms/vector";
import {
	block,
	line,
	meshOf,
	plate,
	post,
	solid,
	swept,
	type Solid,
	type V,
} from "../../algorithms/solid";
import type { StuffName } from "../../parts/household/kinds";
import type { Made, Part } from "./thing";

type Plan = ReturnType<typeof norse>;
type Add = (name: string, stuff: StuffName) => Solid;
const samples = (n: number, point: (t: number) => V) =>
	Array.from({ length: n + 1 }, (_, i) => point(i / n));
function rod(
	s: Solid,
	a: V,
	b: V,
	d: number,
	end = d,
	sides = d < 0.045 ? 3 : d < 0.08 ? 4 : 6,
) {
	post(s, a, b, [d, end], { sides, bevel: 0 });
}
function rail(s: Solid, points: V[], d: number, depth = d) {
	swept(s, line(points), [d, depth], {
		rows: points.length - 1,
		sides: d < 0.1 ? 4 : 6,
	});
}

/** The outer boards, inner lining, deck and hold all meet on the same frames. */
function shell(p: Plan, add: Add, trim: StuffName) {
	const { station, skin, cargo, rim, wide, long, floor, hold } = p;
	const dark = add("keel", "walnut"),
		inside = add("inside", "cedar"),
		deck = add("deck", "oak-in");
	const cap = add("gunwale", trim),
		band = add("inlay", "beech");
	const count = cargo ? 10 : 8;
	const ts = Array.from({ length: 25 }, (_, i) => (i - 12) / 12);
	const courses = [add("planks", "oak"), add("strakes", "cedar")];
	const seat = (t: number): V => {
		const { top, bottom } = station(t),
			r = Math.abs(t);
		const y = Math.max(
			cargo && r <= 0.25 ? hold : floor,
			bottom + 0.095,
			top - 0.145 - (1 - r) * 6,
		);
		const [x, , z] = skin(t, ((y - bottom) / (top - bottom)) ** (1 / 1.52), 1);
		return [Math.max(0.014, x - 0.079), y, z - 0.052 * t];
	};
	const rows = ts.map((t) => {
		const { z, top, half } = station(t);
		const [edge, y, at] = seat(t);
		const side = (s: number): V[] => [
			[s * half, top, z],
			[s * Math.max(0.025, half - 0.074), top, z],
			[s * edge, y, at],
		];
		return [...side(-1), ...side(1).reverse()];
	});
	for (let k = 0; k < 5; k++)
		net(
			k === 2 ? deck : inside,
			rows.map((row) => row.slice(k, k + 2)),
			1,
		);
	// Bottom plank and projecting keel.
	const keel = ts.map((t) => {
		const [x, y, z] = skin(t, 0, 1);
		const base = y - station(0).bottom;
		return [
			[-x, y, z],
			[-x, base, z],
			[x, base, z],
			[x, y, z],
		] as V[];
	});
	for (let k = 0; k < 3; k++)
		net(
			dark,
			keel.map((row) => row.slice(k, k + 2)),
			-1,
		);
	for (const side of [-1, 1] as const) {
		for (let i = 0; i < count; i++) {
			const low = i / count,
				high = (i + 1) / count;
			const laps = ts.map((t) => skin(t, low, side, i ? 0.032 : 0));
			const upper = ts.map((t) => skin(t, high, side));
			net(
				i === count - 1 ? cap : courses[i % 2]!,
				laps.map((v, j) => [v, upper[j]!]),
				side === 1 ? -1 : 1,
			);
			if (i)
				net(
					dark,
					ts.map((t, j) => [skin(t, low, side), laps[j]!]),
					side === 1 ? -1 : 1,
				);
		}
		rail(
			cap,
			ts.map((t) => skin(t, 1, side)),
			0.133,
			0.122,
		);
		rail(
			band,
			ts.map((t) => skin(t, 1 - 0.56 / count, side, 0.029)),
			0.043,
		);
		// Raised curved stem, continuous with the keel below the water.
		const end = station(side),
			z = end.z,
			top = end.top;
		const spine = samples(9, (u) => {
			const [, y, at] = skin(side, u, 1);
			return [0, y, at];
		});
		const tip: V = [0, top + (cargo ? 0.58 : 0.96), side * (long / 2 - 0.115)];
		rail(
			dark,
			[
				[0, end.bottom - 0.13, spine[0]![2]],
				...spine,
				[0, top + 0.36, z + 0.12 * side],
				tip,
				[0, tip[1] + 0.2, tip[2] - 0.075 * side],
				[0, tip[1] + 0.23, tip[2] - 0.25 * side],
			],
			0.224,
			0.182,
		);
		rod(
			band,
			[0, top + 0.23, z + 0.068 * side],
			[0, top + 0.31, z + 0.096 * side],
			0.254,
			0.254,
			8,
		);
		for (let j = -8; j <= 8; j += 2) {
			const t = j / 12,
				{ half, z, top } = station(t);
			const [x, low, at] = seat(t);
			rod(
				inside,
				[side * (x - 0.03), low, at],
				[side * (half - 0.081), top, z],
				0.119,
			);
		}
	}
	// Steering blade, the withy through its support, and tiller to starboard.
	const aft = station(-0.711),
		x = -aft.half - 0.19,
		z = aft.z;
	const y = rim + 0.56;
	rod(dark, [x - 0.14, rim - 0.31, z], [-aft.half + 0.3, rim - 0.31, z], 0.27);
	plate(
		inside,
		[
			[z - 0.95, 0.1],
			[z - 0.55, 0.1],
			[z + 0.08, y],
			[z - 0.09, y],
			[z - 0.55, 0.85],
			[z - 0.81, 0.65],
		],
		"x",
		[x - 0.053, x + 0.053],
	);
	rod(
		dark,
		[x, y, z],
		[x + 0.91 * wide * 0.44, y + 0.06, z + 0.16],
		0.137,
		0.072,
	);
	rod(
		band,
		[x - 0.09, rim - 0.27, z - 0.29],
		[x + 0.08, rim - 0.27, z - 0.29],
		0.17,
	);
	if (cargo) {
		for (const s of [-1, 1]) {
			const [edge, , at] = seat(s / 3);
			block(
				dark,
				[-edge, floor - 0.096, at - 0.089],
				[edge, floor + 0.03, at + 0.089],
				0,
			);
		}
	}
}

// Paint only the visible face of the shield. The backing supplies the rim.
function painted(out: Solid, center: V, normal: V, radius: number) {
	const [a, b] = across(normal);
	const ring = Array.from({ length: 16 }, (_, k) => {
		const angle = (k * Math.PI) / 8;
		return corner(
			out,
			offset(
				offset(center, a, radius * Math.cos(angle)),
				b,
				radius * Math.sin(angle),
			),
			normal,
		);
	});
	for (let i = 2; i < ring.length; i++)
		face(out, ring[0]!, ring[i - 1]!, ring[i]!);
}

/** Shields hang between the oars. Each bench follows its pair of thole pins. */
function rowing(p: Plan, add: Add, extended: boolean) {
	const { station, floor, banks, draught, long } = p;
	const seats: V[] = [];
	const timber = add("thwarts", "beech"),
		shafts = add("oars", "oak"),
		iron = add("bosses", "black-steel");
	const shields = [
		add("shields", "lacquer-red"),
		add("shields-blue", "paint-blue"),
	];
	for (const [i, t] of banks.entries()) {
		const { half, z, top } = station(t);
		const {
			across,
			seat: [, high, at],
		} = p.rowingPlace(t, 1);
		block(
			timber,
			[-across, high - 0.07, at - 0.11],
			[across, high, at + 0.11],
			0,
		);
		for (const s of [-1, 1]) {
			const { pivot, seat } = p.rowingPlace(t, s);
			if (extended) seats.push(seat);
			const oar = (a: number): V =>
				extended
					? [
							pivot[0] + s * a,
							pivot[1] - ((pivot[1] - draught + 0.149) * a) / 3,
							pivot[2] - 0.14 * a,
						]
					: [
							s * (0.44 + 0.21 * (i % 2)),
							floor + 0.394 + 0.07 * Math.floor(i / 4),
							(i % 4 < 2 ? 1 : -1) * (a + 0.78),
						];
			rod(shafts, oar(-0.66), oar(2.42), 0.064, 0.075);
			const blade = (u: number) => 0.074 + 0.115 * u;
			swept(
				shafts,
				line([oar(2.36), oar(2.55), oar(3.21)]),
				extended ? [blade, 0.043] : [0.043, blade],
				{ rows: 2, sides: 4 },
			);
			rod(
				timber,
				[s * half, top, z - 0.09],
				[s * half, top + 0.221, z - 0.09],
				0.062,
			);
			if (i === banks.length - 1) continue;
			const place = station(t + 0.053);
			const slope =
				(half - station(t + 0.106).half) / (station(t + 0.106).z - z);
			const disc = (off: number): V => [
				s * (place.half + off),
				place.top - 0.059,
				place.z + off * slope,
			];
			const d = long * 0.0378;
			rod(iron, disc(-0.055), disc(0.08), 0.094);
			rod(iron, disc(0.055), disc(0.12), d, d, 16);
			painted(
				shields[i % 2]!,
				disc(0.132),
				unit(sub(disc(1), disc(0))),
				d * 0.455,
			);
			rod(iron, disc(0.13), disc(0.212), d * 0.28, d * 0.15, 8);
		}
	}
	return seats;
}

function squareSail(p: Plan, add: Add, cloth: "striped" | "red" | "white") {
	const { head, mast, hold, station, span, yard, sail } = p;
	const spar = add("mast", "oak"),
		stays = add("stays", "walnut"),
		yardarm = add("yard", "walnut"),
		lines = add("sheets", "rush");
	rod(spar, [0, hold, mast], [0, head, mast], 0.305, 0.135, 10);
	rod(spar, [0, hold, mast], [0, hold + 0.23, mast], 0.58, 0.48, 8);
	for (const side of [-1, 1]) {
		for (const t of [-0.42, -0.24, 0.04]) {
			const { half, top, z } = station(t);
			rod(stays, [side * half, top, z], [0, head - 0.57, mast], 0.038);
		}
		const { z, top } = station(side);
		rod(stays, [0, top, z], [0, head - 0.13, mast], 0.042);
		const u = side > 0 ? 1 : 0;
		const corner = sail(u, 1),
			tie = station(-0.46);
		rod(lines, corner, [side * tie.half, tie.top, tie.z], 0.052);
		rail(
			lines,
			samples(12, (v) => sail(u, v)),
			0.067,
		);
		const edge = sail(u, 0);
		rod(
			yardarm,
			[0, yard, edge[2]],
			[side * (span * 0.5 + 0.36), yard, edge[2]],
			0.207,
			0.105,
			8,
		);
		rod(
			lines,
			[0, head - 0.19, mast],
			[side * span * 0.24, yard, edge[2]],
			0.039,
		);
	}
	rail(
		lines,
		samples(20, (u) => sail(u, 1)),
		0.054,
	);
	const flag = add("pennant", "wool-wine");
	const pennant = samples(6, (u) => [
		0.09 * Math.sin(u * Math.PI * 2),
		head - 0.05 - 0.19 * u,
		mast - 1.97 * u,
	]).map(
		([x, y, z], i) =>
			[
				[x, y, z],
				[x, y - 0.45 * (1 - i / 6) - 0.014, z],
			] as V[],
	);
	net(flag, pennant, 1);
	net(flag, pennant, -1);
	for (let i = 0; i < 10; i++) {
		const white = cloth === "white" || (cloth === "striped" && i % 2 === 1);
		const sheet = white
			? add("sail-light", "wool-cream")
			: add("sail-red", "wool-wine");
		const grid = Array.from({ length: 3 }, (_, j) =>
			samples(12, (v) => sail((i + j / 2) / 10, v)),
		);
		net(sheet, grid, 1);
		net(sheet, grid, -1);
	}
}

export function northSea(
	rig: NorseRig,
	length: number,
	beam: number,
	hoist: number,
	cloth: "striped" | "red" | "white",
	oars: boolean,
	trim: StuffName,
): Made {
	const p = norse(rig, length, beam, hoist);
	const parts = new Map<string, { stuff: StuffName; shape: Solid }>();
	const add: Add = (name, stuff) => {
		const part = parts.get(name) ?? { stuff, shape: solid() };
		parts.set(name, part);
		return part.shape;
	};
	shell(p, add, trim);
	const seats = p.cargo ? undefined : rowing(p, add, oars);
	squareSail(p, add, cloth);
	const deck = (side: number) => ({
		at: [0, p.floor, side * p.long * 0.245] as V,
		wide: p.wide * 0.53,
		deep: p.long * 0.132,
	});
	return {
		parts: [...parts].map(([name, { shape, stuff }]): Part => ({
			name,
			stuff,
			shape: meshOf(shape),
		})),
		draught: p.draught,
		seats,
		...(p.cargo && {
			spots: {
				deck: deck(1),
				aft: deck(-1),
				hold: {
					at: [0, p.hold, p.long * 0.072],
					wide: p.wide * 0.65,
					deep: p.long * 0.078,
				},
			},
		}),
	};
}
