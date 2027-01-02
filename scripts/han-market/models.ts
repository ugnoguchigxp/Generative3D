/** bun scripts/han-market/models.ts. Dimensions in metres. Front faces +z. */
import {
	solid,
	post,
	rounds,
	spun,
	swept,
	line,
	type Solid,
	type V,
} from "../../src/algorithms/solid";
import { packed, ready, type Plain } from "../megacity/glb";
import { faultsOfPropFile } from "../models/check";
import { sides } from "../../src/algorithms/grounds/han-market";

function kit(far: boolean) {
	const item: Plain = { ...solid(), color: [], look: [] };
	function paint(rgb: number, make: (s: Solid) => void) {
		const start = item.position.length;
		make(item);
		const bytes = [16, 8, 0].map((shift) => {
			const c = ((rgb >> shift) & 255) / 255;
			return Math.round(
				(c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 255,
			);
		});
		for (let i = start; i < item.position.length; i += 3) {
			item.color.push(...bytes, 255);
			item.look.push(176, 255, 0, 0);
		}
	}
	function lathe(
		rgb: number,
		profile: Parameters<typeof rounds>[0],
		steps = 32,
	) {
		paint(rgb, (s) => spun(s, rounds(profile, far ? 1 : 3), far ? 12 : steps));
	}
	function cord(
		rgb: number,
		points: V[],
		diameter: number,
		up: V = [0, 0, 1],
		rows = 14,
	) {
		paint(rgb, (s) =>
			swept(s, line(points), [diameter, diameter], {
				up,
				rows,
				sides: far ? 5 : 8,
			}),
		);
	}
	return { item, paint, lathe, cord };
}
function vessel(far: boolean, small: boolean) {
	const { item, lathe, cord } = kit(far);
	if (small) {
		lathe(0x515c4c, [
			[0, 0],
			[0.072, 0],
			[0.072, 0.016],
			[0.062, 0.022],
			[0.11, 0.11, 0.034],
			[0.114, 0.155, 0.02],
			[0.055, 0.217, 0.032],
			[0.047, 0.268],
			[0.058, 0.277],
			[0.056, 0.29],
			[0.041, 0.29],
			[0.035, 0.248],
			[0.039, 0.207],
			[0.09, 0.15],
			[0, 0.09],
		]);
		cord(
			0x596452,
			[
				[-0.06, 0.211, 0],
				[-0.134, 0.238, 0],
				[-0.157, 0.18, 0],
				[-0.108, 0.118, 0],
			],
			0.019,
		);
		if (!far)
			lathe(0xa7824f, [
				[0.112, 0.15],
				[0.115, 0.154],
				[0.113, 0.161],
				[0.11, 0.163],
			]);
	} else {
		lathe(0x7f4933, [
			[0, 0],
			[0.141, 0],
			[0.143, 0.017],
			[0.139, 0.027],
			[0.193, 0.164, 0.045],
			[0.207, 0.274, 0.042],
			[0.193, 0.347, 0.03],
			[0.146, 0.402, 0.023],
			[0.092, 0.436, 0.015],
			[0.083, 0.468],
			[0.106, 0.478],
			[0.106, 0.507, 0.006],
			[0.081, 0.509],
			[0.073, 0.488],
			[0.07, 0.45],
			[0.118, 0.398],
			[0.148, 0.316],
			[0, 0.22],
		]);
		for (const i of sides)
			cord(
				0x92573b,
				[
					[i * 0.125, 0.41, 0],
					[i * 0.195, 0.423, 0],
					[i * 0.208, 0.397, 0],
					[i * 0.188, 0.344, 0],
				],
				0.024,
			);
		lathe(0x462e28, [
			[0.196, 0.334],
			[0.198, 0.348],
			[0.181, 0.367],
		]);
		if (!far) {
			for (let k = 0; k < 3; k++)
				lathe(0xc18d56, [
					[0.201 + k * 0.001, 0.323 - k * 0.009],
					[0.199 + k * 0.001, 0.328 - k * 0.009],
				]);
			lathe(0x482c23, [
				[0.106, 0.486],
				[0.108, 0.489],
				[0.108, 0.497],
				[0.106, 0.498],
			]);
		}
	}
	return item;
}
function drum(far: boolean) {
	const { item, lathe, paint } = kit(far);
	lathe(
		0x963d27,
		[
			[0.651, -0.31],
			[0.702, -0.23],
			[0.743, 0],
			[0.702, 0.23],
			[0.651, 0.31],
		],
		48,
	);
	for (const i of sides) {
		const disc = (c: number, a: number, b: number, r: number) =>
			paint(c, (s) =>
				post(s, [0, a * i, 0], [0, b * i, 0], [r * 2, r * 2], {
					sides: far ? 16 : 48,
					bevel: 0.004,
				}),
			);
		disc(0x4d2b23, 0.257, 0.337, 0.695);
		disc(0xdbaf6b, 0.334, 0.349, 0.61);
		if (!far) {
			disc(0xc18848, 0.349, 0.36, 0.43);
			disc(0xe0b677, 0.36, 0.37, 0.402);
			for (let k = 0; k < 36; k++) {
				const t = (k * Math.PI) / 18,
					x = 0.65 * Math.cos(t),
					z = 0.65 * Math.sin(t);
				paint(0xc9985a, (s) =>
					post(s, [x, i * 0.331, z], [x, i * 0.354, z], [0.041, 0.03], {
						sides: 7,
						bevel: 0.006,
					}),
				);
			}
		}
	}
	// The drum axis and the normals turn together.
	for (const array of [item.position, item.normal])
		for (let j = 0; j < array.length; j += 3) {
			const y = array[j + 1]!;
			array[j + 1] = -array[j + 2]!;
			array[j + 2] = y;
		}
	for (const sign of sides)
		paint(0x61442b, (s) =>
			post(
				s,
				[sign * 0.31, 0.603, 0],
				[sign * 0.31, 0.804, 0],
				[0.087, 0.068],
				{ sides: 9 },
			),
		);
	return item;
}
function tile(far: boolean) {
	const { item, paint, cord } = kit(far);
	function disc(a: number, b: number, r: number, c: number) {
		paint(c, (s) =>
			post(s, [0, 0, a], [0, 0, b], [r * 2, r * 2], {
				sides: far ? 10 : 28,
				bevel: 0.001,
			}),
		);
	}
	disc(-0.033, 0, 0.07, 0x6e706d);
	if (!far) {
		disc(0, 0.002, 0.059, 0x3b3e3e);
		disc(0.002, 0.008, 0.009, 0x9b9686);
		for (let i = 0; i < 4; i++) {
			const a = (i * Math.PI) / 2,
				c = Math.cos(a),
				s = Math.sin(a);
			const p = (x: number, y: number): V => [
				x * c - y * s,
				x * s + y * c,
				0.003,
			];
			cord(
				0x949282,
				[p(0.009, 0), p(0.031, 0), p(0.054, 0)],
				0.004,
				[0, 0, 1],
				3,
			);
			cord(
				0x979386,
				[
					p(0.01, 0.043),
					p(0.013, 0.021),
					p(0.026, 0.014),
					p(0.041, 0.022),
					p(0.029, 0.036),
					p(0.022, 0.027),
				],
				0.006,
			);
		}
	}
	return item;
}
await ready();
for (const [name, make] of Object.entries({
	drum,
	tile,
	jar: (far: boolean) => vessel(far, false),
	ewer: (far: boolean) => vessel(far, true),
})) {
	const bytes = packed(
		name,
		{ near: make(false), far: make(true), pieces: [] },
		0.52,
	);
	const issues = await faultsOfPropFile(name, bytes);
	if (issues.length) throw Error(name + " " + issues.join(", "));
	await Bun.write(
		new URL(
			"../../src/parts/han-market/assets/" + name + ".glb",
			import.meta.url,
		),
		bytes,
	);
}
