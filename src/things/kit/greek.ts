/** Fittings modelled standing up, with the decorated face towards +z. */
import {
	line,
	swept,
	type V,
	type Flat,
	type Thick,
} from "../../algorithms/solid";
import type { StuffName } from "../../parts/household/kinds";
import { workshop, bothSides, circle } from "./japan";

export function goldsmith() {
	const w = workshop();
	const { h, turned, rod } = w;
	function bow(
		m: StuffName,
		path: readonly V[],
		width: Thick,
		deep: Thick = width,
		rows = 12,
		sides = 8,
	) {
		swept(h.of(m), line(path), [deep, width], {
			up: [0, 0, 1],
			rows,
			sides,
			even: 0.45,
		});
	}
	function leaf(m: StuffName, root: V, tip: V, wide: number, curve = 0) {
		const [x, y, z] = root,
			[a, b, c] = tip;
		const width = (t: number) => 0.001 + wide * Math.sin(Math.PI * t) ** 0.71;
		bow(
			m,
			[root, [(x + a) / 2 + curve, (y + b) / 2, (z + c) / 2 + 0.002], tip],
			width,
			(t) => width(t) * 0.32,
			6,
			6,
		);
	}
	function bezel(
		x: number,
		y: number,
		z: number,
		r: number,
		stone: StuffName,
		metal: StuffName = "gold",
	) {
		rod(metal, [x, y, z - 0.004], [x, y, z + 0.004], 2 * r, 1.84 * r, 14);
		rod(stone, [x, y, z + 0.004], [x, y, z + 0.011], 1.49 * r, 0.93 * r, 8);
	}
	function collar(
		y: number,
		r: number,
		len: number,
		metal: StuffName = "gold",
	) {
		turned(
			metal,
			[0, y, 0],
			[
				[0, -len / 2],
				[r * 0.82, -len / 2],
				[r, -0.36 * len],
				[r * 0.88, 0],
				[r, 0.36 * len],
				[r * 0.82, len / 2],
				[0, len / 2],
			],
			14,
		);
	}
	function wreath(
		x: number,
		y: number,
		z: number,
		r: number,
		m: StuffName,
		n = 28,
		wire = 0.005,
	) {
		swept(
			h.of(m),
			(t) => [x + Math.sin(circle * t) * r, y + Math.cos(circle * t) * r, z],
			[wire, wire],
			{ rows: n, sides: 6, up: [0, 0, 1], even: 1 },
		);
	}
	return { ...w, bow, leaf, bezel, collar, wreath };
}

export type Bench = ReturnType<typeof goldsmith>;

/** The socket and prongs replace just the head of the existing spear. */
export function fork(
	sea: boolean,
	from: number,
	top: number,
	y: number,
	metal: StuffName,
) {
	const { h, bow, rod, face, collar, bezel, leaf } = goldsmith();
	const main = sea ? "gold" : "black-steel",
		inset = sea ? "leather" : "lacquer-red";
	const scale = (top - from) / 0.57;
	const tine = (x: number, root: number, tip: number, r: number) => {
		const base = tip - 0.162;
		rod(main, [x, root, 0], [x, base + 0.052, 0], r * 0.81, r * 0.48, 10);
		const path: Flat[] = [
			[x, tip],
			[x - r, base],
			[x, base + 0.035],
			[x + r, base],
		];
		face(main, path, -0.006, 0.012);
		for (const s of bothSides) {
			const z = 0.006 * s;
			bow(
				metal,
				[
					[x, base + 0.018, z],
					[x, base + 0.062, z],
					[x, tip - 0.009, z],
				],
				(t) => 0.016 * (1 - t) + 0.002,
				0.006,
				5,
				5,
			);
		}
	};
	rod(main, [0, 0, 0], [0, 0.158, 0], 0.038, 0.061, 12);
	for (const a of [0.012, 0.069, 0.11])
		collar(a, 0.029 + 0.055 * a, 0.022, metal);
	rod(inset, [0, 0.023, 0], [0, 0.057, 0], 0.048, 0.051, 10);
	if (sea) tine(0, 0.148, 0.57, 0.045);
	for (const s of bothSides) {
		const x = s * (sea ? 0.155 : 0.11);
		bow(
			main,
			[
				[0, 0.14, 0],
				[0.47 * x, 0.159, 0],
				[x, 0.225, 0],
				[x, 0.331, 0],
			],
			(t) => 0.057 - 0.028 * t,
			0.025,
			12,
		);
		tine(x, 0.295, sea ? 0.502 : 0.57, 0.039);
		for (const v of bothSides) {
			const z = v * 0.013;
			bow(
				metal,
				[
					[0, 0.14, z],
					[0.52 * x, 0.162, z],
					[x, 0.227, z],
					[x, 0.316, z],
				],
				0.008,
				0.006,
			);
			if (sea)
				bow(
					main,
					[
						[x * 0.21, 0.151, z],
						[x * 0.53, 0.214, z],
						[x * 0.41, 0.256, z],
						[x * 0.25, 0.25, z],
						[x * 0.28, 0.227, z],
					],
					0.013,
					0.01,
					15,
				);
		}
		leaf(main, [0, 0.105, 0], [x * 1.21, 0.211, 0], 0.025, 0.025 * s);
	}
	for (const sign of bothSides)
		h.moved(
			() => bezel(0, 0.15, 0.028, 0.042, inset, main),
			([x, y, z]) => [sign * x, y, sign * z],
		);
	// The barbs span the floor when put down. The foot and grip stay on the old axis.
	const result = workshop();
	result.h.take(h, ([u, v, w]) => [from + scale * v, y + w, u * scale]);
	return result.h.parts().map((p) => ({ ...p, name: "fork-" + p.name }));
}
