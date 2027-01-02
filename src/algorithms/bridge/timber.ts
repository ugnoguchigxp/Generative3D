/** A Dutch drawbridge. Both ends of each hanger turn through the same arc. */
import {
	bar,
	board,
	built,
	turned,
	type Built,
	type Of,
	type P,
} from "../house/pieces";
import { HALF, type Deck } from "./deck";
import { own } from "./pieces";
import { RAIL } from "./rails";
import {
	bearing,
	block,
	edge,
	iron,
	lathe,
	member,
	rivet,
	sides,
	steel,
	timber,
} from "./hardware";
import type { Moves, Bridge } from "./index";

const green: Of = { stuff: "old-paint", tint: [0.172, 0.305, 0.264] };
const ferrule: Of = { stuff: "iron", tint: [0.29, 0.31, 0.299] };

/** The boards span the longitudinal stringers. Grain and fasteners turn with each plank. */
export function planks(
	out: Built,
	deck: Deck,
	a: number,
	b: number,
	seed: number,
) {
	const count = Math.max(1, Math.round((b - a) / 0.179));
	for (let i = 0; i < count; i++) {
		const lo = a + (i * (b - a)) / count,
			hi = a + ((i + 1) * (b - a)) / count;
		const rise = deck.at(hi) - deck.at(lo);
		const len = Math.hypot(hi - lo, rise),
			c = (hi - lo) / len,
			s = rise / len;
		const f = {
			at: [lo, deck.at(lo), 0],
			x: [c, s, 0],
			y: [-s, c, 0],
			z: [0, 0, 1],
		} as const;
		const ownSeed = (seed + 73 * i) % 256;
		const k = (ownSeed / 255 - 0.5) * 0.067;
		board(out, f, [0.002, -0.065, -HALF], [len - 0.002, 0, HALF], {
			stuff: "old-wood",
			tint: [0.51 + k, 0.405 + k, 0.302 + k],
			seed: ownSeed,
		});
		for (const d of sides)
			for (const z of [0.52, 1.29])
				turned(
					out,
					f,
					[len * 0.5, 0, d * z],
					[
						[0.011, -0.002],
						[0.011, 0.001],
						[0.001, 0.001],
					],
					iron,
					6,
				);
	}
}

export function railing(
	out: Built,
	deck: Deck,
	paint: Of,
	a: number,
	b: number,
	offset = 0,
) {
	const count = Math.max(1, Math.round((b - a) / 1.32));
	const cap = RAIL.rails - 0.032,
		tie = cap - 0.17;
	for (const d of sides) {
		const z = d * (HALF - 0.146 + offset);
		for (let i = 0; i <= count; i++) {
			const x = a + ((b - a) * i) / count,
				y = deck.at(x);
			block(out, paint, x, y + cap / 2, z, 0.081, cap, 0.084);
			block(out, iron, x, y + 0.137, z, 0.095, 0.219, 0.098);
			for (const dy of [0.093, 0.195, tie - 0.05])
				rivet(out, steel, x, y + dy, z + d * (dy > 0.3 ? 0.043 : 0.05), 0.011);
			if (i === count) continue;
			const u = x + (b - a) / count,
				h = deck.at(u);
			for (const [at, t, w] of [
				[0.258, 0.067, 0.061],
				[tie, 0.064, 0.062],
				[cap, 0.064, 0.116],
			] as const)
				member(
					out,
					at === cap ? green : paint,
					[x, y + at],
					[u, h + at],
					z,
					t,
					w,
				);
			member(
				out,
				paint,
				[x + 0.034, y + 0.274],
				[u - 0.034, h + tie - 0.014],
				z,
				0.048,
				0.047,
			);
		}
	}
}

export function draw(
	fixed: Built,
	leaf: Moves,
	deck: Deck,
	paint: Of,
	posts: Bridge["posts"][number][],
	bed: number,
	from: number,
) {
	const [root, axis] = leaf.at;
	const gate = root + 0.34,
		high = 3.62;
	const span = root - from;
	const reach = span - Math.min(0.592, span * 0.096);
	const dy = deck.at(root - reach) - deck.at(root);
	const back = Math.min(2.08, 1.76 + 0.039 * span);
	const pivot: P = [gate, high],
		arms = built(),
		links = built();
	const post = HALF + 0.156,
		arm = post + 0.227;
	for (const d of sides) {
		const z = d * post,
			b = d * arm;
		bearing(fixed, root, axis, d, bed, true);
		posts.push({ at: [gate, z], round: 0.14, high });
		// Stone plinth, iron straps, raking shore and timber portal, clear of the moving beams.
		const foot = deck.at(gate);
		block(
			fixed,
			{ stuff: "ashlar", tint: [0.55, 0.526, 0.478] },
			gate,
			(foot + 0.165 - bed) / 2,
			z,
			0.345,
			foot + 0.165 + bed,
			0.335,
		);
		block(fixed, paint, gate, (foot + high) / 2, z, 0.228, high - foot, 0.213);
		block(fixed, green, gate, foot + 0.32, z, 0.257, 0.414, 0.244);
		for (const h of [foot + 0.238, foot + 0.513, high - 0.68, high - 0.26]) {
			block(fixed, iron, gate, h, z, 0.266, 0.062, 0.252);
			rivet(fixed, steel, gate, h, z + d * 0.127, 0.017);
		}
		member(
			fixed,
			paint,
			[gate + 1.15, 0.04],
			[gate, high],
			d * 2.31,
			0.15,
			0.14,
		);
		block(fixed, iron, gate + 1.123, 0.132, d * 2.31, 0.199, 0.255, 0.17);
		lathe(fixed, iron, gate, high, z, [
			[0.091, -0.13],
			[0.091, 0.527],
			[0.001, 0.527],
		]);
		lathe(
			fixed,
			ferrule,
			gate,
			high,
			d * 2.37,
			[
				[0.147, 0],
				[0.147, 0.038],
				[0.125, 0.051],
				[0.001, 0.051],
			],
			24,
		);
		lathe(
			fixed,
			iron,
			gate,
			high,
			d * 2.42,
			[
				[0.075, 0],
				[0.075, 0.047],
				[0.001, 0.047],
			],
			8,
		);
		// Balance beams with a weather cap and tension stays over their kingposts.
		const center = gate + (back - reach) / 2;
		block(arms, paint, center, high, b, reach + back + 0.215, 0.245, 0.177);
		block(
			arms,
			green,
			center,
			high + 0.128,
			b,
			reach + back + 0.222,
			0.021,
			0.198,
		);
		block(arms, paint, gate - 0.38, high + 0.38, b, 0.11, 0.56, 0.118);
		for (const u of [-reach, back - 0.08]) {
			member(
				arms,
				ferrule,
				[gate + u, high + 0.14],
				[gate - 0.38, high + 0.65],
				b,
				0.024,
				0.025,
			);
		}
		for (const u of [
			-reach,
			-reach * 0.66,
			-reach * 0.32,
			0,
			back - 0.71,
			back - 0.08,
		]) {
			block(arms, iron, gate + u, high, b, 0.086, 0.299, 0.198);
			for (const h of [-0.069, 0.069])
				rivet(arms, edge, gate + u, high + h, b + d * 0.099);
		}
		// Forged eyes sandwich the hanger, with a boss and pin at both ends.
		const hz = d * 2.285;
		const low: P = [root - reach, axis + dy],
			top: P = [gate - reach, high + dy];
		member(links, steel, low, top, hz, 0.039, 0.034);
		for (const upper of [false, true]) {
			const [x, y] = upper ? top : low,
				sign = upper ? -1 : 1;
			const piece = upper ? arms : leaf.shape;
			const start = upper ? b : z;
			block(
				piece,
				iron,
				x,
				y - dy / 2,
				start,
				0.135,
				0.207 + Math.abs(dy),
				0.196,
			);
			lathe(piece, iron, x, y, start, [
				[0.045, -0.183],
				[0.045, Math.abs(hz - start) + 0.041],
				[0.001, Math.abs(hz - start) + 0.041],
			]);
			member(
				links,
				iron,
				[x, y],
				[x + sign * 0.017, y + sign * 0.182],
				hz,
				0.069,
				0.055,
			);
			lathe(links, iron, x, y, hz, [
				[0.088, -0.035],
				[0.088, 0.034],
				[0.076, 0.043],
				[0.001, 0.043],
			]);
			lathe(
				links,
				edge,
				x,
				y,
				hz,
				[
					[0.039, 0.04],
					[0.039, 0.062],
					[0.001, 0.062],
				],
				8,
			);
		}
		// Two rungs of bracing at the portal corners, inside the swinging arms.
		bar(
			fixed,
			own,
			[gate, high - 0.98, z],
			[gate, high - 0.43, d * (post - 0.52)],
			0.104,
			0.113,
			paint,
		);
	}
	block(fixed, green, gate, high - 0.435, 0, 0.189, 0.235, post * 2 + 0.08);
	block(fixed, paint, gate, high - 0.391, 0, 0.198, 0.096, post * 2 + 0.09);
	for (const u of [-reach, -reach * 0.66, -reach * 0.32])
		block(arms, paint, gate + u, high, 0, 0.12, 0.15, 2 * arm);
	for (const d of sides)
		bar(
			arms,
			own,
			[gate - reach, high + 0.062, d * arm],
			[gate - reach * 0.66, high + 0.062, -d * arm],
			0.041,
			0.033,
			steel,
		);
	// A boxed ballast tray suspended between the two heels.
	for (let i = 0; i < 4; i++)
		block(
			arms,
			i === 0 ? timber : green,
			gate + back - 0.363,
			high - 0.115 + i * 0.12,
			0,
			0.748,
			0.116,
			2 * arm - 0.154,
		);
	for (const z of [-1.8, -0.61, 0.61, 1.8])
		block(
			arms,
			iron,
			gate + back - 0.363,
			high + 0.063,
			z,
			0.779,
			0.504,
			0.067,
		);
	return [
		{ shape: arms, at: pivot, most: leaf.most },
		{ shape: links, at: [-reach, dy], most: leaf.most, hangs: true },
	] satisfies Moves[];
}
