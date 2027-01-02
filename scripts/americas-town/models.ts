/** The mill, a maize basket, a dugout and a pointed jar. Rebuild with bun scripts/americas-town/models.ts. */
import {
	block,
	post,
	spun,
	rounds,
	line,
	swept,
	solid,
	type Solid,
	type V,
} from "../../src/algorithms/solid";
import { corner, four } from "../../src/algorithms/solid/pieces";
import { skinAt, type BoatKind } from "../../src/algorithms/boat";
import { packed, ready, type Plain } from "../megacity/glb";
import { faultsOfPropFile } from "../models/check";
const tau = 2 * Math.PI;
function paint() {
	const item: Plain = { ...solid(), look: [], color: [] };
	function add(hex: number, make: (s: Solid) => void) {
		const i = item.position.length;
		make(item);
		const rgb = [16, 8, 0].map((n) => {
			const v = ((hex >> n) & 255) / 255;
			return Math.round(
				255 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
			);
		});
		for (let k = i; k < item.position.length; k += 3) {
			item.color.push(...rgb, 255);
			item.look.push(0, 255, 0, 0);
		}
	}
	return { item, add };
}
function metate(far: boolean) {
	const { item, add } = paint();
	for (const x of [-0.235, 0.235]) {
		for (const z of [-0.135, 0.135]) {
			add(0x714931, (s) =>
				post(s, [x * 1.17, 0, z * 1.35], [x, 0.436, z], [0.062, 0.045], {
					sides: 7,
				}),
			);
			if (!far)
				for (let j = 0; j < 4; j++)
					add(0xb28d56, (s) =>
						post(
							s,
							[x, 0.35 + j * 0.011, z],
							[x, 0.36 + j * 0.011, z],
							[0.069, 0.067],
							{ sides: 8 },
						),
					);
		}
		add(0x603e2d, (s) =>
			post(s, [x, 0.4, -0.215], [x, 0.4, 0.215], [0.061, 0.059]),
		);
	}
	// A trough made of closely fitting sections with a continuous dished surface.
	const steps = far ? 6 : 18;
	add(0x736e64, (s) => {
		let prev: number[] = [];
		for (let i = 0; i <= steps; i++) {
			const x = (i / steps - 0.5) * 0.7,
				y = 0.49 + 0.47 * x * x,
				z = 0.19 - 0.17 * x * x;
			const row = [
				corner(s, [x, y, -z], [-0.94 * x, 0.9, -0.34]),
				corner(s, [x, y, z], [-0.94 * x, 0.9, 0.34]),
				corner(s, [x, 0.425, z], [0.45 * x, -0.65, 0.78]),
				corner(s, [x, 0.425, -z], [0.45 * x, -0.65, -0.78]),
			];
			if (i)
				for (let j = 0; j < 4; j++)
					four(s, prev[j]!, row[j]!, row[(j + 1) % 4]!, prev[(j + 1) % 4]!);
			if (i === 0 || i === steps) {
				const tip = row.map((j) =>
					corner(
						s,
						[x, s.position[3 * j + 1]!, s.position[3 * j + 2]!],
						[Math.sign(x), 0, 0],
					),
				);
				four(s, tip[0]!, tip[1]!, tip[2]!, tip[3]!);
			}
			prev = row;
		}
	});
	add(0x524f4a, (s) =>
		post(s, [0.08, 0.563, -0.21], [0.18, 0.573, 0.21], [0.071, 0.068], {
			bevel: 0.016,
		}),
	);
	return item;
}
function urpu(far: boolean) {
	const { item, add } = paint();
	const sides = far ? 12 : 36;
	add(0xad5a36, (s) =>
		spun(
			s,
			rounds([
				[0, 0],
				[0.026, 0.015],
				[0.164, 0.186, 0.045],
				[0.208, 0.31, 0.058],
				[0.182, 0.411, 0.04],
				[0.077, 0.505, 0.024],
				[0.068, 0.61],
				[0.119, 0.65],
				[0.11, 0.65],
				[0.053, 0.618],
				[0.054, 0.505],
				[0, 0.48],
			]),
			sides,
		),
	);
	for (const d of [-1, 1]) {
		add(0x78422d, (s) =>
			swept(
				s,
				line([
					[d * 0.173, 0.346, 0],
					[d * 0.24, 0.325, 0],
					[d * 0.235, 0.252, 0],
					[d * 0.178, 0.242, 0],
				]),
				[0.033, 0.033],
				{ up: [0, 0, 1], rows: far ? 5 : 12, sides: far ? 5 : 8 },
			),
		);
	}
	add(0x9d4b31, (s) =>
		post(s, [0, 0.429, 0.14], [0, 0.443, 0.198], [0.047, 0.034]),
	);
	for (const y of [0.268, 0.295, 0.329, 0.35, 0.38, 0.55, 0.593]) {
		const radius =
			y > 0.5
				? 0.074 - (y - 0.55) * 0.085
				: y < 0.31
					? 0.208 - (0.31 - y) * 0.355
					: 0.208 - (y - 0.31) * 0.257;
		const width = y === 0.329 ? 0.017 : 0.006;
		add(y === 0.329 || y === 0.593 ? 0x462f27 : 0xe4bf87, (s) =>
			spun(
				s,
				rounds([
					[radius - 0.011, y - width],
					[radius + 0.003, y - width],
					[radius + 0.003, y + width],
					[radius - 0.011, y + width],
				]),
				sides,
			),
		);
	}
	if (!far)
		for (let k = 0; k < 24; k++) {
			const a = (k * tau) / 24;
			add(k % 2 ? 0xe8c588 : 0x432c24, (s) =>
				post(
					s,
					[0.207 * Math.cos(a), 0.311, 0.207 * Math.sin(a)],
					[0.201 * Math.cos(a + 0.052), 0.343, 0.201 * Math.sin(a + 0.052)],
					[0.013, 0.008],
					{ sides: 5 },
				),
			);
		}
	return item;
}
function maizeBasket(far: boolean) {
	const { item, add } = paint();
	const n = far ? 12 : 32;
	add(0x976939, (s) =>
		spun(
			s,
			rounds([
				[0, 0],
				[0.155, 0],
				[0.213, 0.2],
				[0.205, 0.21],
				[0.189, 0.182],
				[0, 0.175],
			]),
			n,
		),
	);
	if (!far)
		for (let j = 0; j < 38; j++) {
			const a = (j * tau) / 38;
			add(0xcd9d5c, (s) =>
				post(
					s,
					[0.153 * Math.sin(a), 0.01, 0.153 * Math.cos(a)],
					[0.21 * Math.sin(a), 0.2, 0.21 * Math.cos(a)],
					[0.013, 0.011],
					{ sides: 4, bevel: 0 },
				),
			);
		}
	for (let j = far ? 9 : 0; j <= 9; j++) {
		const y = 0.016 + j * 0.021,
			r = 0.16 + y * 0.28;
		add(j % 3 ? 0xb8834b : 0xe3b679, (s) =>
			spun(
				s,
				rounds([
					[r - 0.01, y - 0.007],
					[r + 0.004, y - 0.004],
					[r + 0.004, y + 0.005],
					[r - 0.01, y + 0.009],
				]),
				n,
			),
		);
	}
	for (let j = 0; j < 12; j++) {
		const a = j * 2.4,
			r = j < 8 ? 0.14 : 0.065,
			x = r * Math.cos(a),
			z = r * Math.sin(a);
		const h = j < 8 ? 0.29 + 0.045 * Math.cos(j * 4) : 0.375;
		add([0xd2a244, 0xc17a32, 0xe3c281, 0x994937][j % 4]!, (s) =>
			post(
				s,
				[x * 0.68, 0.18, z * 0.68],
				[x * 1.19, h, z * 1.19],
				[0.065, 0.036],
				{ sides: far ? 5 : 9, bevel: 0.012 },
			),
		);
		if (!far)
			add(0x968449, (s) =>
				post(s, [x, 0.19, z], [x * 1.51, h - 0.024, z * 1.51], [0.033, 0.003], {
					sides: 5,
					bevel: 0,
				}),
			);
	}
	return item;
}
function acalli(far: boolean) {
	const { item, add } = paint();
	const boat: BoatKind = {
		long: 5,
		wide: 0.61,
		draught: 0.14,
		high: 0.32,
		side: 0.2,
		bow: 0.12,
		stern: 0.085,
		square: [0.51, 0.32],
		flat: 0.72,
	};
	const n = far ? 9 : 30,
		m = far ? 3 : 7;
	// Each station follows the outer hull, lip, hollow and the second lip.
	add(0x89593b, (s) => {
		const loops: number[][] = [];
		for (let i = 0; i <= n; i++) {
			const t = i / n,
				row: number[] = [];
			for (const inside of [false, true])
				for (let k = -m; k <= m; k++) {
					const j = inside ? -k : k,
						u = Math.abs(j) / m;
					const { out, high } = skinAt(boat, t, u);
					const x = Math.sign(j) * out * (inside ? 0.851 : 1);
					const z = (t - 0.5) * (inside ? 4.72 : 5);
					const sign = inside ? -1 : 1;
					row.push(
						corner(
							s,
							[x, high + (inside ? 0.061 * (1 - u) : 0), z],
							[(sign * j) / m, sign * (u - 1), sign * (t - 0.5) * 0.26],
						),
					);
				}
			loops.push(row);
			if (i)
				for (let j = 0; j < row.length; j++) {
					const next = (j + 1) % row.length,
						prev = loops[i - 1]!;
					four(s, row[j]!, row[next]!, prev[next]!, prev[j]!);
				}
		}
		for (const i of [0, n]) {
			const row = loops[i]!;
			for (let j = 0; j < 2 * m; j++)
				four(
					s,
					row[j]!,
					row[j + 1]!,
					row[row.length - j - 2]!,
					row[row.length - j - 1]!,
				);
		}
	});
	for (const z of [-1.44, 0.85])
		add(0xbd8d59, (s) =>
			block(s, [-0.235, 0.257, z], [0.235, 0.294, z + 0.135], 0.007),
		);
	if (!far) {
		const h: V = [-0.205, 0.38, 1.83];
		add(0xa67846, (s) => post(s, [0.146, 0.312, -0.85], h, [0.042, 0.052]));
		add(0xbe925b, (s) =>
			post(s, [-0.157, 0.37, 1.48], [-0.24, 0.39, 2.1], [0.12, 0.043], {
				bevel: 0.013,
			}),
		);
	}
	return item;
}
await ready();
for (const [name, make] of Object.entries({
	metate,
	urpu,
	maizeBasket,
	acalli,
})) {
	const bytes = packed(
		name,
		{ near: make(false), far: make(true), pieces: [] },
		0.56,
	);
	const faults = await faultsOfPropFile(name, bytes);
	if (faults.length) throw new Error(name + " " + faults.join(", "));
	await Bun.write(
		new URL(
			"../../src/parts/americas-town/assets/" + name + ".glb",
			import.meta.url,
		),
		bytes,
	);
}
