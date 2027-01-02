import {
	built,
	corner,
	frame,
	toned,
	type Of,
	type Rgb,
} from "../house/pieces";
import { add, sub, unit, across, cross, leaning, type V } from "../vector";
import { randomOf } from "../random";
import type { Builder } from "../edo/build";

export type Bush = { at: V; turn: number; size: V; variety: number };
export function plant(
	list: Bush[],
	b: Builder,
	size: number,
	roll: () => number,
	autumn = false,
) {
	const turn = roll() * Math.PI * 2;
	list.push({
		at: b.f.at,
		turn,
		size: [
			size * (0.89 + 0.25 * roll()),
			size * (0.84 + 0.19 * roll()),
			size * (0.79 + 0.28 * roll()),
		],
		variety: (autumn ? 4 : 0) + Math.floor(roll() * (autumn ? 2 : 4)),
	});
}

// Whole shrubs are instanced. Each twig, including ones behind the silhouette, has its own leaves.
export function shrubShape(variety: number) {
	const rand = randomOf(72, variety),
		out = built(),
		f = frame([0, 0, 0]);
	const red = variety >= 4;
	const bark: Of = { stuff: "timber", tint: [0.316, 0.224, 0.164] };
	const green: Rgb =
		variety % 2 ? [0.316, 0.441, 0.221] : [0.226, 0.385, 0.211];
	const tau = 2 * Math.PI;
	function stem(a: V, b: V, r: number) {
		const d = unit(sub(b, a)),
			[u, v] = across(d),
			n = r > 0.017 ? 6 : 3;
		const start = out.position.length / 3;
		for (let i = 0; i < n; i++) {
			const normal = leaning(d, u, v, Math.PI / 2, (i * tau) / n);
			corner(out, f, add(a, normal, r), normal, bark, [i * 0.02, 0]);
			corner(out, f, add(b, normal, r * 0.615), normal, bark, [
				i * 0.02,
				0.146,
			]);
			const j = start + i * 2,
				k = start + ((i + 1) % n) * 2;
			out.index.push(j, k, k + 1, j, k + 1, j + 1);
		}
	}
	function leaf(a: V, dir: V, l: number, light: number, autumn: boolean) {
		const side = unit(cross([0, 1, 0], dir)),
			normal = cross(dir, side);
		const w = l * (0.183 + 0.078 * rand());
		const tint = toned(
			autumn ? [0.554 + rand() * 0.152, 0.243 + rand() * 0.163, 0.122] : green,
			Math.min(1.314, 0.735 + rand() * 0.4 + light * 0.273),
		);
		const of: Of = { stuff: "leaves", tint, seed: 233 };
		const middle = add(a, dir, l * 0.51);
		const root = corner(out, f, a, normal, of, [0, 0], 0.49);
		for (const s of [-1, 1]) {
			const n = unit(add(normal, side, s * 0.47));
			for (const t of [0.271, 0.693])
				corner(
					out,
					f,
					add(
						add(add(a, dir, t * l), side, w * s * (t > 0.5 ? 1 : 0.737)),
						normal,
						-l * 0.035,
					),
					n,
					of,
					[s, t],
					0.69 + light * 0.22,
				);
		}
		const vein = corner(
			out,
			f,
			add(middle, normal, l * 0.075),
			normal,
			of,
			[0, 0.51],
			0.91,
		);
		const tip = corner(
			out,
			f,
			add(add(a, dir, l), normal, -l * 0.086),
			normal,
			of,
			[0, 1],
			1,
		);
		out.index.push(
			root,
			vein,
			root + 3,
			root + 3,
			vein,
			root + 4,
			root + 4,
			vein,
			tip,
			root,
			root + 1,
			vein,
			root + 1,
			root + 2,
			vein,
			root + 2,
			tip,
			vein,
		);
	}
	const base: V = [0, -0.025, 0],
		heart: V = [0.012, 0.141, 0.015];
	stem(base, heart, 0.059);
	for (let k = 0; k < 6; k++) {
		const a = k * 2.4;
		stem([0.155 * Math.cos(a), -0.023, 0.155 * Math.sin(a)], heart, 0.031);
	}
	for (let j = 0; j < 14; j++) {
		const a = j * 2.4 + rand() * 0.33;
		const v = (j + 0.52) / 14,
			r = 0.779 * Math.sqrt(1 - v * v);
		const radial: V = [Math.cos(a), 0, Math.sin(a)],
			side: V = [Math.sin(a), 0, -Math.cos(a)];
		const foot = add(heart, radial, 0.05 + 0.13 * rand());
		const fork = add([foot[0], 0.224 + v * 0.246, foot[2]], radial, r * 0.265);
		stem(heart, fork, 0.03);
		for (let k = 0; k < 4; k++) {
			const yy = 0.206 + v * 0.63 + 0.138 * (rand() - 0.5);
			const tip = add(
				add([0, yy, 0], radial, r * (0.79 + 0.321 * rand())),
				side,
				(k - 1.5) * 0.117,
			);
			const elbow = add(add(fork, sub(tip, fork), 0.615), [0, -0.047, 0]);
			stem(fork, elbow, 0.013);
			for (let t = 0; t < 4; t++) {
				const head = add(
					add(
						add(tip, side, (rand() - 0.5) * 0.218),
						radial,
						(rand() - 0.5) * 0.237,
					),
					[0, rand() * 0.176 - 0.084, 0],
				);
				stem(elbow, head, 0.0056);
				const path = sub(head, elbow);
				const autumn = red && rand() < 0.25 + 0.68 * v;
				for (let i = 0; i < 11; i++) {
					const angle = a + t * 1.3 + i * 2.4;
					const dir = unit([
						Math.cos(angle),
						-0.32 + 0.102 * i + rand() * 0.52,
						Math.sin(angle),
					]);
					leaf(
						add(head, path, -0.542 * (1 - i / 10)),
						dir,
						0.082 + rand() * 0.074,
						head[1],
						autumn && rand() > 0.155,
					);
				}
			}
		}
	}
	// Narrow arching blades around the woody stems, below the lowest leaf clusters.
	for (let i = 0; i < 19; i++) {
		const a = i * 2.4,
			r = 0.353 + rand() * 0.48;
		const origin: V = [Math.cos(a) * r, -0.018, Math.sin(a) * r];
		for (let j = 0; j < 11; j++) {
			const t = j * 2.4,
				dx = Math.cos(t),
				dz = Math.sin(t),
				h = 0.053 + 0.116 * rand(),
				reach = 0.054 + 0.108 * rand();
			const blade: Of = {
				stuff: "leaves",
				tint: toned([0.389, 0.462, 0.229], 0.63 + rand() * 0.52),
				seed: 233,
			};
			const side: V = [-dz, 0, dx];
			const high = add(origin, [reach * dx * 0.486, h, reach * dz * 0.486]);
			const left = add(high, side, -0.01),
				right = add(high, side, 0.01);
			const normal: V = [-0.76 * dx, 0.65, -0.76 * dz];
			const base = corner(out, f, origin, normal, blade, [0, 0], 0.39);
			corner(out, f, left, normal, blade, [-1, 0.64], 0.78);
			corner(out, f, right, normal, blade, [1, 0.64], 0.78);
			corner(
				out,
				f,
				add(origin, [reach * dx, h * (0.592 + rand() * 0.413), reach * dz]),
				[0, 1, 0],
				blade,
				[0, 1],
				0.95,
			);
			out.index.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
		}
	}
	return out;
}
