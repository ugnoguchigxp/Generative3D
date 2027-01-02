import {
	block,
	bent,
	plate,
	spun,
	rounds,
	line,
	meshOf,
	post,
	solid,
	swept,
	type V,
} from "../algorithms/solid";
import { gently, mix } from "../algorithms/vector";
import { thing } from "./kit/thing";
import { woods } from "./kit/woods";

/** How far from the middle of a hand nothing may stand out. */
const HAND = 0.055;
/** How far a hand is over the foot of a stick that one walks with, and under its upper end at the least. */
const WALKS = { over: 0.86, under: 0.13 };

export const staff = thing({
	means:
		"A stick of wood: a pole, a crook to walk with, a branch from a tree, or a carpenter's flat rule",
	values: {
		long: { means: "how long it is", usual: 1, least: 0.45, most: 1.6 },
		thick: {
			means: "how thick it is",
			usual: 0.028,
			least: 0.018,
			most: 0.045,
		},
		like: {
			means: "what kind of stick it is",
			usual: "pole",
			of: ["pole", "crook", "branch", "rule", "mistletoe"],
		},
		wood: { means: "what wood it is of", usual: "walnut", of: woods },
	},
	make({ long, thick, like, wood }, chance) {
		const [r, half] = [thick / 2, long / 2];
		const own = solid();
		/** How far from its middle hands take hold of it. */
		const far = Math.min(0.17, long * 0.2);
		/** Where its middle line is, and how thick it is there, from one end to the other. */
		let on = (x: number): V => [x, r, 0];
		let wide: (x: number) => number = () => thick;
		if (like === "pole") {
			// (Rounded at both ends.)
			const round = (t: number) =>
				thick * (1 - 0.3 * gently((Math.abs(t - 0.5) * long - half + r) / r));
			swept(own, line([on(-half), on(half)]), [round, round], {
				rows: 10,
				sides: 14,
				even: 1,
			});
		} else if (like === "rule")
			block(own, [-half, 0, -thick], [half, thick * 0.4, thick], 0.0015);
		else if (like === "crook") {
			// (Bent round in the plane that it lies in, its end coming back a little.)
			const bow = Math.min(0.09, long * 0.09);
			const from = half - bow;
			swept(
				own,
				line([
					[-half, r, 0],
					[-half * 0.3, r, 0],
					[from * 0.75, r, 0],
					[from, r, 0],
					[from + bow * 0.72, r, bow * 0.32],
					[from + bow - r, r, bow],
					[from + bow * 0.7, r, bow * 1.7],
					[from + bow * 0.1, r, bow * 1.98],
				]),
				[
					(t) => thick * mix(0.8, 1, gently(t / 0.4)),
					(t) => thick * mix(0.8, 1, gently(t / 0.4)),
				],
				{ rows: 26, sides: 12, even: 0.4 },
			);
			wide = (x) => thick * mix(0.8, 1, gently((x + half) / long / 0.4));
		} else {
			// It bends this way and that, gets thinner, and has the stumps of twigs.
			const [a, b] = [chance() * 6, chance() * 6];
			const aside = (x: number) =>
				long *
				(0.012 * Math.sin((x / long) * 7 + a) +
					0.006 * Math.sin((x / long) * 17 + b));
			wide = (x) =>
				thick *
				mix(1.1, 0.62, x / long + 0.5) *
				(1 + 0.07 * Math.sin((x / long) * 40 + a));
			on = (x) => [x, wide(x) / 2, aside(x)];
			const at = (t: number) => mix(-half, half, t);
			swept(own, (t) => on(at(t)), [(t) => wide(at(t)), (t) => wide(at(t))], {
				rows: 30,
				sides: 10,
				even: 1,
			});
			// (Where nobody's hands are: past them, and between them if there is room.)
			const free = [
				[-half + 0.02, -far - HAND],
				[-far + HAND, far - HAND],
				[far + HAND, half - 0.02],
			] as const;
			for (const [k, [from, to]] of free.entries()) {
				const many = to - from > 0.2 ? 2 : 1;
				const room = (to - from) / many;
				if (room < 0.03) continue;
				for (let i = 0; i < many; i++) {
					const stump = Math.min(thick * (1.2 + chance() * 1.6), room);
					const x = from + room * i + (room - stump * 0.7) * chance();
					const [, y, z] = on(x);
					const s = (k + i) % 2 ? 1 : -1;
					post(
						own,
						[x, y, z],
						[x + stump * 0.7, y + stump * 0.25, z + s * stump],
						[wide(x) * 0.55, wide(x) * 0.34],
						{ sides: 7, bevel: 0.001 },
					);
				}
			}
		}
		const foliage = () => {
			const leaves = solid(),
				fruit = solid();
			// Forks end in opposite pairs of oval leaves, with pale berries at the joint.
			const length = Math.min(0.09, 0.12 * long);
			const root = half - length * 1.5;
			const [x, y, z] = on(root);
			for (const side of [-1, 1]) {
				const mid = x + length * 0.64;
				const up = y + 0.012;
				const out = z + length * side * 0.8;
				post(own, [x, y, z], [mid, up, out], [0.009, 0.005], {
					sides: 7,
					bevel: 0,
				});
				for (const s of [-1, 1]) {
					const a = side * 0.56 + s * 0.63;
					const leaf = Array.from({ length: 12 }, (_, i): [number, number] => {
						const t = (i * Math.PI) / 6;
						const v = length * 0.44 * (1 + Math.cos(t)),
							w = length * 0.19 * Math.sin(t);
						return [
							mid + v * Math.cos(a) - w * Math.sin(a),
							out + v * Math.sin(a) + w * Math.cos(a),
						];
					});
					plate(leaves, leaf, "y", [up - 0.0015, up + 0.0015], 85);
					const first = fruit.position.length / 3;
					spun(
						fruit,
						rounds([
							[0, -0.007],
							[0.006, -0.004],
							[0.007, 0],
							[0.006, 0.004],
							[0, 0.007],
						]),
						8,
					);
					bent(
						fruit,
						([a, b, c]) => [a + mid, b + up + 0.005, c + out + s * 0.006],
						first,
					);
				}
			}
			return [
				{ name: "leaves", stuff: "print-green", shape: meshOf(leaves) },
				{ name: "berries", stuff: "pearl", shape: meshOf(fruit) },
			] as const;
		};
		const extras = like === "mistletoe" ? foliage() : [];
		const held = (x: number) => {
			const [, , z] = on(x);
			const top = like === "rule" ? thick * 0.4 : r + wide(x) / 2;
			return {
				palm: [x, like === "branch" || like === "mistletoe" ? wide(x) : top, z],
				into: [0, -1, 0],
				about: like === "rule" ? thick : wide(x),
			} as const;
		};
		return {
			parts: [{ name: "stick", stuff: wood, shape: meshOf(own) }, ...extras],
			grips: {
				both: { left: held(far), right: held(-far) },
				// (Upright, its thumb to the upper end.)
				one: {
					...held(Math.min(half - WALKS.under, WALKS.over - half)),
					along: [0, 0, 1] as const,
				},
			},
		};
	},
});
