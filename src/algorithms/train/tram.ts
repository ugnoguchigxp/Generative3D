/** A short wooden car. The front and rear have the same three glazed faces. */
import { within } from "../limits";
import {
	bent,
	block,
	boxed,
	cornered,
	meshOf,
	plate,
	post,
	rounds,
	sided,
	solid,
	type Flat,
	type Solid,
	type V,
} from "../solid";
import { trainParts, type TrainKind } from "./kinds";

type Truck = NonNullable<TrainKind["tram"]>;
type Parts = Record<(typeof trainParts)[number], Solid>;
const DOOR = 0.89;

function bar(out: Solid, a: V, b: V, diameter: number, sides = 8) {
	post(out, a, b, [diameter, diameter], { sides, bevel: 0 });
}

/** Work in the plane of each wall, +z out, then stand the new pieces on its edge of the floor. */
function wall(parts: Parts, a: Flat, b: Flat, draw: (span: number) => void) {
	const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
	const dx = (b[0] - a[0]) / span;
	const dz = (b[1] - a[1]) / span;
	const start = trainParts.map((name) => parts[name].position.length / 3);
	draw(span);
	for (const [i, name] of trainParts.entries()) {
		bent(
			parts[name],
			([x, y, z]) => [
				(a[0] + b[0]) / 2 + x * dx - z * dz,
				y,
				(a[1] + b[1]) / 2 + x * dz + z * dx,
			],
			start[i],
		);
	}
}

/** The painted numerals on the end boards and the side badges. */
function carNumber(out: Solid, at: V) {
	const two: Flat[] = [
		[-7, 3],
		[-7, 4],
		[-6, 5],
		[-2, 5],
		[-1, 4],
		[-1, 1],
		[-5, -2],
		[-5, -3],
		[-1, -3],
		[-1, -5],
		[-7, -5],
		[-7, -1],
		[-3, 2],
		[-3, 3],
	];
	const seven: Flat[] = [
		[1, 5],
		[7, 5],
		[7, 3],
		[4, -5],
		[2, -5],
		[5, 3],
		[1, 3],
	];
	for (const digit of [two, seven])
		plate(
			out,
			digit.map(([x, h]) => [at[0] + x * 0.018, at[1] + h * 0.018]),
			"z",
			[at[2], at[2] + 0.005],
			0,
		);
}

function badge(p: Parts, x: number, y: number) {
	bar(p.brass, [x, y, 0.006], [x, y, 0.033], 0.399, 28);
	bar(p.accent, [x, y, 0.033], [x, y, 0.038], 0.354, 28);
	carNumber(p.body, [x, y, 0.038]);
	for (const s of [-1, 1]) {
		for (let i = 0; i < 3; i++) {
			const h = y + 0.065 - i * 0.062;
			block(
				p.brass,
				[x + s * 0.15, h - 0.012, 0.014],
				[x + s * (0.515 - i * 0.088), h + 0.012, 0.025],
				0.004,
			);
		}
	}
}

function windowBay(
	p: Parts,
	x: number,
	span: number,
	sill: number,
	top: number,
	transom: boolean,
) {
	const l = x - span / 2;
	const r = x + span / 2;
	// Set the glass back behind the stiles, with a smaller opening light above it.
	for (const edge of [l, r]) {
		const inside = edge === l ? 1 : -1;
		block(p.body, [edge, sill, -0.082], [edge + inside * 0.035, top, 0.009], 0);
		block(
			p.gear,
			[edge + inside * 0.035, sill, -0.065],
			[edge + inside * 0.058, top, -0.006],
			0,
		);
	}
	block(p.glass, [l + 0.058, sill, -0.042], [r - 0.058, top, -0.037], 0, [
		"-x",
		"+x",
		"-y",
		"+y",
		"-z",
	]);
	for (const y of [
		sill + 0.018,
		top - 0.018,
		...(transom ? [top - 0.235] : []),
	])
		block(
			p.gear,
			[l + 0.058, y - 0.018, -0.065],
			[r - 0.058, y + 0.018, -0.008],
			0,
		);
}

/** Enamelled lower panels, the belt rail and its two fine lines. */
function coachwork(
	p: Parts,
	l: number,
	r: number,
	floor: number,
	sill: number,
) {
	block(p.accent, [l, floor, -0.09], [r, sill - 0.06, 0], 0);
	block(p.body, [l, sill - 0.06, -0.095], [r, sill, 0.018], 0.004);
	for (const y of [floor + 0.078, sill - 0.139])
		block(p.brass, [l, y, 0], [r, y + 0.014, 0.006], 0);
	block(p.gear, [l, sill - 0.095, -0.003], [r, sill - 0.06, 0.023], 0.005);
}

function entrance(
	p: Parts,
	x: number,
	width: number,
	floor: number,
	top: number,
) {
	const half = width / 2;
	const step = floor / 3;
	// Recessed double doors with a raised lower panel and glazed leaves.
	for (const s of [-1, 1]) {
		const edge = x + s * half;
		const mid = x + (s * half) / 2;
		const sill = floor + 0.58;
		block(p.gear, [x, floor, -0.095], [edge, sill, -0.018], 0.006);
		block(
			p.accent,
			[x + s * 0.055, floor + 0.08, -0.024],
			[edge - s * 0.055, sill - 0.05, -0.003],
			0.009,
		);
		windowBay(p, mid, half, sill, top, true);
		block(p.gear, [edge, floor, -0.1], [edge - s * 0.044, top, 0.018], 0.005);
		bar(p.brass, [edge, floor - 0.06, 0.053], [edge, top - 0.3, 0.053], 0.031);
		for (const y of [floor - 0.06, top - 0.3])
			bar(p.brass, [edge, y, -0.04], [edge, y, 0.053], 0.038);
		bar(
			p.frame,
			[edge - s * 0.07, step - 0.03, -0.01],
			[edge - s * 0.07, floor - 0.03, -0.39],
			0.05,
		);
	}
	for (const [y, z] of [
		[step, 0.071],
		[2 * step, -0.105],
	] as const) {
		block(p.frame, [x - half, y - 0.05, z - 0.23], [x + half, y, z], 0.005);
		block(p.brass, [x - half, y - 0.02, z], [x + half, y, z + 0.006], 0);
	}
}

function flank(
	p: Parts,
	span: number,
	doors: number,
	floor: number,
	sill: number,
	top: number,
) {
	const end = span / 2;
	const gap = (span - DOOR * doors) / Math.max(1, doors - 1);
	const saloon = (l: number, r: number) => {
		coachwork(p, l, r, floor, sill);
		const bays = Math.max(1, Math.round((r - l) / 0.64));
		const pitch = (r - l) / bays;
		const rail = top - 0.081;
		bar(p.brass, [l + 0.065, rail, -0.48], [r - 0.065, rail, -0.48], 0.029);
		for (let i = 0; i < bays; i++) {
			const x = l + (i + 0.5) * pitch;
			windowBay(p, x, pitch, sill, top, true);
			const half = pitch / 2 - 0.023;
			block(
				p.accent,
				[x - half, floor + 0.117, -0.002],
				[x + half, sill - 0.166, 0.017],
				0.009,
			);
			// Hand straps over the edge of each bench.
			for (const s of [-1, 1])
				bar(
					p.gear,
					[x, rail, -0.48],
					[x + s * 0.067, rail - 0.195, -0.48],
					0.016,
					5,
				);
			bar(
				p.body,
				[x - 0.075, rail - 0.195, -0.48],
				[x + 0.075, rail - 0.195, -0.48],
				0.026,
				6,
			);
		}
		if (r - l > 1.25) badge(p, (l + r) / 2, floor + 0.39);
		// Longitudinal seating stops clear of the entrances.
		block(
			p.gear,
			[l + 0.04, floor + 0.39, -0.51],
			[r - 0.04, floor + 0.46, -0.09],
			0.014,
		);
		block(
			p.gear,
			[l + 0.04, floor + 0.46, -0.17],
			[r - 0.04, sill + 0.035, -0.095],
			0.015,
		);
		for (const x of [l + 0.065, r - 0.065]) {
			bar(p.brass, [x, floor, -0.48], [x, top, -0.48], 0.034);
			bar(p.brass, [x, sill, -0.48], [x, sill, -0.14], 0.029);
		}
	};
	if (!doors) return saloon(-end, end);
	if (doors === 1) saloon(-end, end - DOOR);
	for (let i = 0; i < doors; i++) {
		const l = doors === 1 ? end - DOOR : -end + i * (DOOR + gap);
		entrance(p, l + DOOR / 2, DOOR, floor, top);
		if (i + 1 < doors) saloon(l + DOOR, l + DOOR + gap);
	}
}

/** A rounded clerestory with a row of vents on each side and a sprung trolley base on top. */
function roof(
	p: Parts,
	kind: TrainKind,
	wire: number,
	outline: ReturnType<typeof sided>,
) {
	const { high, wide, long, pantographs } = kind;
	const eave = high - 0.46;
	const over = wide / 2 - 0.08;
	boxed(
		p.frame,
		outline,
		rounds([
			[0.064, eave],
			[0.08, eave + 0.021],
			[0.08, eave + 0.065, 0.012],
			[0.035, eave + 0.13, 0.04],
			[-0.16, eave + 0.19, 0.09],
			[-over * 0.65, eave + 0.22],
		]),
	);
	const ridge = cornered(wide * 0.53, long * 0.78, 0.22);
	boxed(
		p.body,
		ridge,
		rounds([
			[0, high - 0.27],
			[0, high - 0.095],
		]),
	);
	boxed(
		p.frame,
		ridge,
		rounds([
			[0.038, high - 0.095],
			[0.05, high - 0.045, 0.018],
			[-0.11, high, 0.065],
		]),
	);
	const vents = Math.round((long * 0.78 - 0.46) / 0.49);
	const pitch = (long * 0.78 - 0.46) / vents;
	for (const s of [-1, 1]) {
		const x = s * wide * 0.265;
		for (let i = 0; i < vents; i++) {
			const z = (i - (vents - 1) / 2) * pitch;
			block(
				p.frame,
				[x - s * 0.005, high - 0.224, z - 0.43 * pitch],
				[x + s * 0.006, high - 0.125, z + 0.43 * pitch],
				0,
			);
			for (const y of [high - 0.193, high - 0.16])
				block(
					p.gear,
					[x + s * 0.006, y, z - 0.43 * pitch],
					[x + s * 0.022, y + 0.015, z + 0.43 * pitch],
					0,
				);
		}
	}
	// All shoes graze the same overhead wire height, independent of the car's height.
	for (let i = 0; i < pantographs; i++) {
		const x = (i - (pantographs - 1) / 2) * 0.38;
		const z = -long * 0.424;
		const base: V = [x, high + 0.135, 0];
		const shoe: V = [x, wire - 0.073, z];
		block(
			p.frame,
			[x - 0.14, high, -0.36],
			[x + 0.14, high + 0.076, 0.29],
			0.012,
		);
		bar(p.gear, [x - 0.106, base[1], 0], [x + 0.106, base[1], 0], 0.16, 12);
		post(p.frame, base, shoe, [0.062, 0.032], { sides: 8 });
		const pivot = base[1] + (shoe[1] - base[1]) * 0.22;
		bar(
			p.brass,
			[x - 0.088, pivot, z * 0.22],
			[x + 0.088, pivot, z * 0.22],
			0.065,
		);
		for (const s of [-1, 1]) {
			const side = x + s * 0.064;
			bar(p.gear, [side, high + 0.072, -0.31], [side, pivot, z * 0.22], 0.042);
		}
		bar(p.brass, [x - 0.038, shoe[1], z], [x + 0.038, shoe[1], z], 0.146, 12);
		bar(p.gear, shoe, [x, eave + 0.1, -long / 2 + 0.18], 0.012, 5);
	}
}

function underframe(p: Parts, kind: TrainKind, truck: Truck) {
	const { floor, wide, long } = kind;
	const axle = truck.wheelbase / 2;
	const wheel = truck.gauge / 2 + 0.031;
	const radius = Math.min(0.345, (floor - 0.12) / 2);
	for (const z of [-axle, axle]) {
		bar(p.frame, [-wheel, radius, z], [wheel, radius, z], 0.138);
		for (const s of [-1, 1]) {
			const wheelPart = (
				part: Solid,
				from: number,
				to: number,
				r: number,
				sides: number,
			) =>
				bar(
					part,
					[s * (wheel + from), radius, z],
					[s * (wheel + to), radius, z],
					r * 2,
					sides,
				);
			wheelPart(p.frame, -0.062, 0.062, radius, 24);
			wheelPart(p.gear, 0.062, 0.073, radius * 0.8, 20);
			wheelPart(p.frame, 0.073, 0.19, radius * 0.43, 12);
			wheelPart(p.brass, 0.19, 0.202, radius * 0.25, 12);
		}
	}
	for (const s of [-1, 1]) {
		const x = s * (wheel + 0.135);
		block(
			p.frame,
			[x - 0.053, radius + 0.08, -axle - 0.26],
			[x + 0.053, floor - 0.093, axle + 0.26],
			0.012,
		);
		block(
			p.frame,
			[x - 0.042, radius - 0.117, -axle],
			[x + 0.042, radius - 0.061, axle],
			0.005,
		);
		for (const end of [-1, 1]) {
			const z = end * axle;
			block(
				p.frame,
				[x - 0.05, radius - 0.12, z - 0.117],
				[x + 0.05, radius + 0.15, z + 0.117],
				0.01,
			);
			for (let k = 0; k < 3; k++) {
				const y = floor - 0.17 - k * 0.04;
				const half = 0.44 - k * 0.082;
				block(
					p.gear,
					[x + s * 0.05, y, z - half],
					[x + s * 0.086, y + 0.028, z + half],
					0,
				);
			}
		}
		// The end beam, buffer and sloping slats of the life guard.
		const front = long / 2;
		const w = wide * 0.35;
		block(
			p.frame,
			[-w, floor - 0.23, s * (front - 0.34)],
			[w, floor - 0.096, s * (front - 0.08)],
			0.024,
		);
		block(
			p.gear,
			[-0.26, floor - 0.235, s * (front - 0.09)],
			[0.26, floor - 0.105, s * front],
			0.018,
		);
		block(
			p.frame,
			[-w, 0.092, s * (front - 0.093)],
			[w, 0.164, s * (front - 0.025)],
			0.012,
		);
		for (let i = -6; i <= 6; i++) {
			const at = ((w - 0.022) * i) / 6;
			bar(
				p.frame,
				[at, 0.136, s * (front - 0.06)],
				[at, floor - 0.21, s * (front - 0.278)],
				0.036,
				6,
			);
		}
	}
}

function cab(
	p: Parts,
	span: number,
	floor: number,
	sill: number,
	top: number,
	front: boolean,
) {
	const half = span / 2;
	windowBay(p, 0, span, sill, top, false);
	const board = top + 0.043;
	block(
		p.brass,
		[-0.346, board - 0.135, 0],
		[0.346, board + 0.135, 0.083],
		0.012,
	);
	block(
		p.frame,
		[-0.33, board - 0.12, 0.08],
		[0.33, board + 0.12, 0.093],
		0.006,
	);
	for (const s of [-1, 1])
		block(
			p.brass,
			[s * 0.17, board - 0.008, 0.092],
			[s * 0.28, board + 0.008, 0.096],
			0,
		);
	carNumber(p.body, [0, board, 0.092]);
	// A hooded central lamp, with a brass bezel. The back has an unlit lens.
	const y = sill - 0.37;
	const lamp = (part: Solid, low: number, high: number, diameter: number) =>
		bar(part, [0, y, low], [0, y, high], diameter, 24);
	lamp(p.frame, 0, 0.127, 0.36);
	lamp(p.brass, 0.115, 0.163, 0.374);
	lamp(p.frame, 0.163, 0.166, 0.322);
	lamp(front ? p.lamp : p.body, 0.166, 0.174, 0.282);
	for (const s of [-1, 1]) {
		const x = s * (half - 0.086);
		bar(p.brass, [x, floor + 0.15, 0.043], [x, sill - 0.22, 0.043], 0.023);
		for (const at of [floor + 0.15, sill - 0.22])
			bar(p.brass, [x, at, 0], [x, at, 0.043], 0.026);
	}
	block(p.gear, [-0.29, floor, -0.38], [0.29, sill + 0.045, -0.09], 0.028);
	bar(
		p.brass,
		[-0.14, sill + 0.045, -0.24],
		[-0.14, sill + 0.16, -0.24],
		0.052,
	);
	bar(p.gear, [-0.14, sill + 0.16, -0.24], [0.046, sill + 0.16, -0.27], 0.036);
}

export function streetcar(kind: TrainKind, truck: Truck) {
	const { long, wide, high, floor, nose, tipWide, doors } = kind;
	const x = wide / 2 - 0.08;
	const z = long / 2 - 0.19;
	const face = x * tipWide;
	const side = z - nose;
	within("nose", nose, 0.15, wide * 0.36);
	within("tipWide", tipWide, 0.39, 0.7);
	within("high", high, floor + 2.22, 5);
	within("tram.gauge", truck.gauge, 0.76, wide - 0.54);
	within("tram.wheelbase", truck.wheelbase, 1.4, side * 2 - 1);
	within("tram.wireHeight", truck.wireHeight, high + 0.5, 7);
	within(
		"long",
		long,
		2 * (nose + 0.19) + doors * DOOR + Math.max(1, doors - 1) * 0.42,
		60,
	);
	const p: Parts = {
		body: solid(),
		glass: solid(),
		frame: solid(),
		accent: solid(),
		gear: solid(),
		brass: solid(),
		lamp: solid(),
	};
	const corners: Flat[] = [
		[-face, z],
		[face, z],
		[x, side],
		[x, -side],
		[face, -z],
		[-face, -z],
		[-x, -side],
		[-x, side],
	];
	const outline = sided(corners, 0);
	const sill = floor + 0.84;
	const top = high - 0.6;
	boxed(
		p.frame,
		outline,
		rounds([
			[0, floor - 0.11],
			[0, floor],
		]),
	);
	boxed(
		p.body,
		outline,
		rounds([
			[0, top],
			[0, top + 0.14],
		]),
	);
	boxed(
		p.gear,
		outline,
		rounds([
			[0.023, top + 0.087],
			[0.023, top + 0.14],
		]),
	);
	for (const [i, a] of corners.entries()) {
		wall(p, a, corners[(i + 1) % corners.length]!, (span) => {
			if (i % 4 === 2) return flank(p, span, doors, floor, sill, top);
			coachwork(p, -span / 2, span / 2, floor, sill);
			if (i % 4 === 0)
				cab(p, span, floor, sill, top, i === 0 && kind.pantographs > 0);
			else windowBay(p, 0, span, sill, top, false);
		});
	}
	for (let i = -2; i <= 2; i++) {
		const at = i * side * 0.41;
		bar(p.brass, [0, top - 0.042, at], [0, top, at], 0.145, 12);
		post(p.lamp, [0, top - 0.145, at], [0, top - 0.042, at], [0.115, 0.19], {
			bevel: 0.032,
		});
	}
	underframe(p, kind, truck);
	roof(p, kind, truck.wireHeight, outline);

	// Keep the same indexed Mesh and part numbers as the other trains.
	const all = solid();
	const ids: number[] = [];
	for (const [id, name] of trainParts.entries()) {
		const part = p[name];
		const first = ids.length;
		for (const v of part.position) all.position.push(v);
		for (const n of part.normal) all.normal.push(n);
		for (const k of part.index) all.index.push(first + k);
		while (ids.length < all.position.length / 3) ids.push(id);
	}
	const shape = meshOf(all);
	shape.extra.part = { size: 1, data: Float32Array.from(ids) };
	return shape;
}
