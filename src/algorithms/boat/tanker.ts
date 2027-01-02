import { mix, type V } from "../vector";
import { bone, iron, steel, red, type Painter } from "./paint";
import { both, ochre, alloy, rail, launch } from "./outfit";
import type { ShipPlan } from "./ship";

/** An articulated hose crane with a rotating pedestal, a hydraulic ram and a reeved hook block. */
function hoseCrane(p: Painter, [x, y, z]: V, side: number) {
	const { pipe, box } = p;
	const yellow: V = [0.97, 0.534, 0.031],
		dark: V = [0.047, 0.052, 0.049];
	const at = (d: number, h: number, u = 0): V => [x + side * u, y + h, z - d];
	const beam = (
		a: V,
		b: V,
		w: number,
		v: number,
		deep: number,
		tip: number,
	) => {
		const cross = ([x, h, z]: V, r: number, t: number) =>
			[
				[x - r, h - t, z],
				[x + r, h - t, z],
				[x + r, h + t, z],
				[x - r, h + t, z],
			] as V[];
		const A = cross(a, w / 2, deep / 2),
			B = cross(b, v / 2, tip / 2);
		for (let j = 0; j < 4; j++) {
			const k = (j + 1) % 4;
			p.panel(yellow, A[j]!, A[k]!, B[k]!, B[j]!);
		}
		p.panel(yellow, A[0]!, A[3]!, A[2]!, A[1]!);
		p.panel(yellow, B[0]!, B[1]!, B[2]!, B[3]!);
	};
	pipe(bone, at(0, 0), at(0, 4.34), 3.48, 24, 2.78);
	for (const h of [0.25, 3.66, 4.19])
		pipe(iron, at(0, h), at(0, h + 0.24), h < 1 ? 3.79 : 3.19, 20);
	pipe(yellow, at(0, 4.42), at(0, 11.98), 2.66, 16, 2.24);
	box(yellow, at(-0.47, 10.6), [2.17, 3.75, 3.38], 0.22);
	pipe(steel, at(0, 6.08), at(0, 6.36), 4.67, 20);
	box(yellow, at(-0.37, 7.667, 1.69), [1.57, 2.586, 2.24], 0.156);
	box(iron, at(-0.37, 8.07, 1.715), [1.612, 1.419, 2.299], 0.111);
	for (const d of [-1.41, -0.29, 0.66])
		box(yellow, at(d, 8.04, 2.54), [0.108, 1.514, 0.134]);
	for (const s of both) {
		pipe(iron, at(-1.7, 1.09, 0.35 * s), at(-1.7, 7.7, 0.35 * s), 0.112);
		for (let k = 0; k < 8; k++) {
			const d = k * 2;
			pipe(
				s === 1 ? steel : dark,
				at(d, 13.69 + d * 0.272, s * 0.421),
				at(d + 2, 14.234 + d * 0.272, s * 0.421),
				0.116,
				6,
			);
		}
	}
	for (let i = 0; i < 18; i++)
		pipe(
			steel,
			at(-1.7, 1.11 + i * 0.372, -0.35),
			at(-1.7, 1.11 + i * 0.372, 0.35),
			0.084,
			6,
		);
	beam(at(-1.16, 11.93), at(16.83, 16.82), 2.325, 1.676, 2.735, 1.77);
	beam(at(16.58, 16.82), at(19.28, 10.72), 1.765, 1.229, 2.38, 1.471);
	for (const s of both) {
		pipe(iron, at(0.64, 6.93, s * 0.673), at(9.86, 14.1, s * 0.673), 0.472, 12);
		pipe(
			yellow,
			at(0.64, 6.93, s * 0.673),
			at(6.29, 11.3, s * 0.673),
			0.837,
			12,
		);
		pipe(steel, at(12, 14.99, s * 0.48), at(18.09, 12.45, s * 0.48), 0.27, 10);
		pipe(yellow, at(12, 14.99, s * 0.48), at(15.9, 13.4, s * 0.48), 0.421, 10);
	}
	for (const [d, h, r] of [
		[0, 11.93, 1.22],
		[16.79, 16.84, 0.94],
		[19.21, 10.761, 0.68],
	] as const) {
		pipe(yellow, at(d, h, -r), at(d, h, r), 2.09 * r, 16);
		pipe(iron, at(d, h, -r - 0.065), at(d, h, r + 0.065), 1.256 * r, 16);
		pipe(alloy, at(d, h, -r - 0.127), at(d, h, r + 0.127), 0.61 * r, 12);
	}
	for (const s of both)
		pipe(
			dark,
			at(19.2 + s * 0.377, 10.71),
			at(19.2 + s * 0.209, 6.307),
			0.123,
			7,
		);
	box(yellow, at(19.2, 6), [0.68, 1.1, 1.172], 0.157);
	const hook = (j: number): V =>
		at(
			19.19 + 0.389 * Math.cos(0.482 * j),
			5.065 + 0.403 * Math.sin(0.482 * j),
		);
	pipe(dark, at(19.2, 5.58), hook(3), 0.201);
	for (let j = 3; j < 14; j++) pipe(dark, hook(j), hook(j + 1), 0.196, 8);
}

/** Six trunk lines, crossovers, expansion bends, access to each manifold and hose derricks. */
export function cargo(p: Painter, block: Painter, plan: ShipPlan) {
	const { box, pipe } = p,
		{
			asked: { long, wide },
			deck: { floor: y },
			fittings,
		} = plan;
	const z = (t: number) => long * (t - 0.5),
		beam = wide / 2;
	const crossings = [0.304, 0.507, 0.755].map(z);
	const start = z(0.248),
		end = z(0.834),
		way = y + 3.46;
	const valves = fittings.filter((f) => f.gear === "valve");
	box(steel, [0, way - 0.105, (start + end) / 2], [2.35, 0.21, end - start]);
	for (const s of both) {
		// Steam lines, tank access hatches, vents and branch pipes between the manifolds.
		for (const t of [0.342, 0.413, 0.478, 0.549, 0.638, 0.719, 0.777]) {
			const a = z(t),
				x = s * beam * 0.568;
			box(red, [x, y + 0.205, a], [beam * 0.385, 0.412, 4.71]);
			pipe(iron, [x, y + 0.377, a], [x, y + 0.849, a], 3.19, 16);
			pipe(red, [x, y + 0.831, a], [x, y + 1.14, a], 2.81, 16);
			for (const d of both) {
				const J = a + d * 1.862;
				pipe(alloy, [s * 4.2, y + 1.81, J], [x, y + 1.81, J], 0.496, 10);
				pipe(alloy, [x, y + 1.81, J], [x, y + 0.32, J], 0.496, 10);
				for (const f of [0.53, 0.761, 0.946])
					pipe(
						steel,
						[x * f, y + 1.81, J],
						[x * f + s * 0.212, y + 1.81, J],
						0.718,
						10,
					);
			}
			pipe(red, [x * 1.258, y, a], [x * 1.258, y + 2.955, a], 0.527, 10);
			pipe(bone, [x * 1.258, y + 2.93, a], [x * 1.258, y + 3.39, a], 0.843, 10);
		}
		for (const j of [0, 1]) {
			const x = s * (5.53 + j * 0.905),
				a = z(0.318),
				b = z(0.796);
			pipe(
				j ? ochre : bone,
				[x, y + 2.423, a],
				[x, y + 2.423, b],
				j ? 0.388 : 0.679,
				10,
			);
			for (let i = 0; i <= 20; i++) {
				const k = mix(a, b, i / 20);
				pipe(
					steel,
					[x, y + 2.423, k - 0.11],
					[x, y + 2.423, k + 0.11],
					j ? 0.524 : 0.893,
					10,
				);
				if (j === 0)
					box(red, [x + s * 0.436, y + 1.033, k], [1.727, 2.071, 0.207]);
			}
			for (const c of [a, b]) pipe(bone, [x, y + 2.42, c], [x, y, c], 0.493, 9);
		}
		const x = s * 1.06;
		const supports = 24;
		for (let i = 0; i <= supports; i++) {
			const a = mix(start, end, i / supports);
			box(iron, [x, y + 1.65, a], [0.166, 3.31, 0.212]);
			box(bone, [s * 2.58, y + 0.614, a], [5.16, 0.33, 0.285]);
			pipe(alloy, [x, y + 2.34, a], [s * 3.89, y + 0.81, a], 0.14, 6);
			if (i < supports)
				pipe(
					steel,
					[x, y + 0.142, a],
					[x, way - 0.14, a + (end - start) / supports],
					0.119,
					6,
				);
		}
		let from = start;
		for (const a of crossings) {
			rail(p, [x, way, from], [x, way, a - 0.73], ochre);
			from = a + 0.73;
		}
		rail(p, [x, way, from], [x, way, end], ochre);
		for (const j of [0, 1, 2]) {
			const X = s * (1.99 + j * 1.14),
				h = y + 1.21;
			const run = (a: number, b: number) => {
				pipe(alloy, [X, h, a], [X, h, b], 0.86, 12);
				const count = Math.ceil((b - a) / 6);
				for (let i = 0; i < count; i++) {
					const v = mix(a, b, (i + 0.5) / count);
					pipe(steel, [X, h, v - 0.09], [X, h, v + 0.09], 1.05, 12);
				}
			};
			let a = start;
			for (const t of [0.38, 0.576, 0.72]) {
				const b = z(t) + j * 1.5;
				run(a, b);
				const points: V[] = [
					[X, h, b - 0.03],
					[X, h + 0.57, b + 0.36],
					[X, h + 1.34, b + 0.36],
					[X, h + 1.68, b + 0.74],
					[X, h + 1.68, b + 2.31],
					[X, h + 1.35, b + 2.68],
					[X, h + 0.41, b + 2.68],
					[X, h, b + 3.11],
				];
				for (let k = 1; k < points.length; k++)
					pipe(alloy, points[k - 1]!, points[k]!, 0.87, 12);
				a = b + 3.08;
			}
			run(a, end);
			pipe(alloy, [X, h, end], [X, y, end], 0.86, 12);
		}
		// Smaller return pipes run above the athwartship branches on independent saddles.
		const side = s * (beam - 3.13);
		const back = z(0.273),
			fore = z(0.794);
		for (const offset of [0.38, -0.38]) {
			const a = side + offset;
			pipe(alloy, [a, y + 1.36, back], [a, y + 1.36, fore], 0.37, 10);
			for (const b of [back, fore])
				pipe(alloy, [a, y + 0.07, b], [a, y + 1.36, b], 0.37, 9);
		}
		for (let j = 0; j <= 24; j++) {
			const a = mix(back, fore, j / 24);
			box(red, [side, y + 0.59, a], [1.37, 1.18, 0.197]);
			box(iron, [side, y + 1.143, a], [1.57, 0.136, 0.21]);
			if (j % 3 === 0) {
				const u = s * (beam - 1.34);
				pipe(red, [u, y, a], [u, y + 2.16, a], 0.36);
				pipe(bone, [u, y + 1.98, a], [u, y + 2.38, a], 0.574);
				pipe(red, [u, y + 1.62, a], [side, y + 1.33, a], 0.24);
			}
		}
		const X = s * beam * 0.65;
		for (const t of [0.433, 0.608]) {
			const a = z(t);
			// Rails and shutoff wheels at the outboard ends of the hose banks.
			for (let k = -2; k <= 2; k++) {
				const A = a + k * 1.41;
				const X = s * (beam - 4.69);
				pipe(red, [X, y + 2.57, A], [X, y + 3.48, A], 0.221, 8);
				pipe(red, [X, y + 3.36, A], [X, y + 3.53, A], 0.779, 10);
				pipe(iron, [X, y + 3.48, A], [X, y + 3.557, A], 0.46, 10);
			}
			box(red, [X, y + 0.91, a], [beam * 0.54, 1.82, 8.35]);
			box(steel, [X, y + 1.91, a], [beam * 0.55, 0.22, 8.68]);
			for (let k = -2; k <= 2; k++) {
				const b = a + k * 1.41;
				pipe(alloy, [s * 3.14, y + 1.31, b], [s * 5.17, y + 2.49, b], 0.62, 10);
				pipe(
					alloy,
					[s * 5.07, y + 2.46, b],
					[s * (beam - 0.95), y + 2.46, b],
					0.61,
					10,
				);
				for (const x of [X, s * (beam - 0.96)])
					pipe(
						ochre,
						[x - s * 0.22, y + 2.46, b],
						[x + s * 0.22, y + 2.46, b],
						0.896,
						12,
					);
				pipe(
					iron,
					[s * (beam - 0.79), y + 2.46, b],
					[s * (beam - 0.721), y + 2.46, b],
					0.52,
					10,
				);
			}
			for (const side of both) {
				const b = a + side * 4.01;
				rail(
					p,
					[X - s * beam * 0.26, y + 2, b],
					[s * beam * 0.91, y + 2, b],
					ochre,
				);
				pipe(steel, [X, y, b], [X, y + 2, b], 0.23);
			}
		}
		for (const f of valves) {
			const [side, , a] = f.at;
			if (Math.sign(side) !== s) continue;
			pipe(
				steel,
				[s * 3.12, y + 0.47, a],
				[side + s * 0.8, y + 0.47, a],
				0.41,
				10,
			);
			pipe(alloy, [s * 3.12, y + 0.45, a], [s * 3.12, y + 1.21, a], 0.41, 10);
			pipe(
				steel,
				[side + s * 0.8, y + 0.47, a],
				[side + s * 0.8, y, a],
				0.41,
				10,
			);
			for (const x of [side / 2, side * 0.84])
				box(iron, [x, y + 0.168, a], [0.36, 0.34, 0.61]);
			const x = s * beam * 0.412;
			pipe(red, [x, y, a + 2], [x, y + 0.58, a + 2], 2.42, 14);
			pipe(steel, [x, y + 0.58, a + 2], [x, y + 0.76, a + 2], 2.65, 14);
			pipe(iron, [x, y + 0.75, a + 2], [x, y + 0.94, a + 2], 1.29, 14);
			const vent = side - s * 1.41;
			pipe(red, [vent, y, a - 1], [vent, y + 3.86, a - 1], 0.29);
			pipe(bone, [vent, y + 3.74, a - 1], [vent, y + 4.12, a - 1], 0.67, 10);
		}
		hoseCrane(p, [s * beam * 0.514, y, z(s < 0 ? 0.368 : 0.667)], s);
		const base = plan.houses[0]!,
			floor = base.floor + base.high;
		const Xboat = s * (base.half - 1.55),
			at = z(0.157);
		launch(block, [Xboat, floor, at], 11.39, true);
		for (const v of both) {
			const b = at + v * 2.54;
			block.pipe(
				bone,
				[Xboat + s * 1.04, floor, b],
				[Xboat + s * 1.04, floor + 3.36, b],
				0.27,
			);
			block.pipe(
				bone,
				[Xboat + s * 1.04, floor + 3.36, b],
				[Xboat, floor + 3.64, b],
				0.28,
			);
			block.pipe(
				iron,
				[Xboat, floor + 3.64, b],
				[Xboat, floor + 1.36, b],
				0.091,
			);
		}
	}
	// Raised transverse access bridges over the distribution pipes.
	for (const a of crossings) {
		for (const s of both) {
			const X = s * (beam - 4.16);
			box(steel, [(X + s) / 2, way - 0.095, a], [Math.abs(X) - 1, 0.19, 1.61]);
			for (const v of both) {
				const b = a + v * 0.73;
				rail(p, [s * 1.06, way, b], [X, way, b], ochre);
				for (const k of [0.49, 0.967])
					box(bone, [X * k, y + 1.68, b], [0.19, 3.36, 0.19]);
			}
			for (let j = 0; j < 11; j++)
				pipe(
					alloy,
					[X + s * 0.09, y + 0.32 * j, a - 0.39],
					[X + s * 0.09, y + 0.32 * j, a + 0.39],
					0.085,
					6,
				);
			for (const v of both)
				pipe(
					ochre,
					[X + s * 0.09, y, a + 0.39 * v],
					[X + s * 0.09, way + 0.29, a + 0.39 * v],
					0.115,
					7,
				);
		}
	}
	for (const t of [0.323, 0.7, 0.807]) {
		const a = z(t);
		for (const s of both) pipe(bone, [s, way, a], [s, way + 4.95, a], 0.177, 9);
		pipe(bone, [0, way + 4.95, a], [0, way + 5.28, a], 0.44, 10, 0.31);
		pipe(bone, [-3, way + 4.95, a], [3, way + 4.95, a], 0.27);
		for (const s of both)
			box(ochre, [s * 2.78, way + 5.21, a], [0.49, 0.42, 0.52]);
	}
	// Stairs land on the deck beyond the forward end of the trunk lines.
	for (let i = 1; i <= 18; i++)
		box(
			alloy,
			[0, y + (i * (way - y)) / 18 - 0.044, end + (18.5 - i) * 0.31],
			[1.72, 0.088, 0.316],
		);
	for (const s of both)
		rail(p, [s * 0.83, way, end], [s * 0.83, y, end + 5.58], ochre);
}
