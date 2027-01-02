import { curtainKinds } from "../algorithms/rooms";
import {
	block,
	boxed,
	cornered,
	post,
	rounds,
	solid,
} from "../algorithms/solid";
import { corner, four } from "../algorithms/solid/pieces";
import { cross, gently, mix, scale, sub, type V } from "../algorithms/vector";
import { moved, partsOf, put } from "./kit/soft";
import { thing } from "./kit/thing";

/** A rail, two wall brackets and hanging cloth. The rail is on z = 0, the wall at -0.12 m. */
export const curtain = thing({
	means:
		"Pleated curtains on a rod, drawn to either side or both, with optional tiebacks",
	values: {
		kind: {
			means:
				"a pair, one drawn to the left or right, or a pair gathered with tiebacks",
			of: curtainKinds,
			usual: "pair",
		},
		wide: {
			means: "the length of the rod including both ends",
			least: 0.4,
			most: 6,
			usual: 1.8,
		},
		high: {
			means: "from the hem to the top of the rod ends",
			least: 0.36,
			most: 5,
			usual: 2.2,
		},
		open: {
			means:
				"how far it is drawn aside, 0 for shut, 1 for gathered at the sides",
			least: 0,
			most: 1,
			usual: 0.75,
		},
		stuff: {
			means: "the cloth of the curtains",
			of: [
				"wool-green",
				"wool-wine",
				"wool-cream",
				"cotton-blue",
				"linen",
				"cotton",
			],
			usual: "wool-green",
		},
		rod: {
			means: "what the rod and its brackets are of",
			of: ["brass", "black-steel", "alu", "walnut"],
			usual: "brass",
		},
	},
	make({ kind, wide, high, open, stuff, rod }) {
		const rail = solid();
		const cloth = solid();
		const bands = solid();
		const half = wide / 2;
		const y = high - 0.022;
		const bar = (from: V, to: V, thick: number) =>
			post(rail, from, to, [thick, thick], { sides: 8, bevel: 0 });
		bar([-half + 0.02, y, 0], [half - 0.02, y, 0], 0.024);
		for (const s of [-1, 1]) {
			bar([s * (half - 0.026), y, 0], [s * half, y, 0], 0.044);
			const x = s * (half - 0.036);
			bar([x, y, -0.12], [x, y, 0], 0.015);
			block(rail, [x - 0.014, y - 0.021, -0.12], [x + 0.014, y + 0.021, -0.11]);
		}
		const edge = half - 0.046;
		const length = kind === "left" || kind === "right" ? edge * 2 : edge;
		const folds = Math.max(2, Math.round(length / 0.17));
		const steps = folds * 8;
		// It is one net of cloth and two bands however far it is drawn, so that it can be moved. The bands go round the
		// cloth only as far as that is drawn aside; till then they hang at its outer edges.
		const tied = kind === "tied";
		const held = tied ? gently((open - 0.25) / 0.25) : 0;
		const drop = y - 0.025;
		const band = 0.032 / drop;
		const levels = tied
			? [0, 0.22, 0.42 - band, 0.42 + band, 0.67, 0.84, 1]
			: [0, 0.42, 0.82, 1];
		// The rod keeps the tops in place. At a tie the folds pinch together and fan out again below.
		const gather = (v: number) =>
			held *
			Math.max(0, 1 - Math.max(0, Math.abs(v - 0.42) - band) * 1.85) ** 2;
		const width = (v: number) =>
			length *
			(1 - open * (tied ? 0.48 + 0.38 * gather(v) : 0.82 - 0.035 * (1 - v)));
		const depth = (v: number) =>
			(0.026 + open * 0.018) * (1 - 0.52 * gather(v)) * (1 - 0.45 * v ** 5);
		for (const s of kind === "left" ? [-1] : kind === "right" ? [1] : [-1, 1]) {
			// u goes from the outside edge to the leading edge, v from the hem to the hooks.
			const point = (u: number, v: number): V => {
				const wave = u * folds * 2 * Math.PI;
				const phase =
					wave + 0.32 * (1 - v) * Math.sin(u * Math.PI * 3) * Math.cos(s + v);
				const sag = (1 - Math.cos(wave)) * 0.004;
				return [
					s * (edge - u * width(v)),
					v * drop + sag * (1 - 2 * v),
					depth(v) * Math.sin(phase),
				];
			};
			for (const face of [-1, 1]) {
				let last: number[] = [];
				for (const v of levels) {
					const row: number[] = [];
					for (let i = 0; i <= steps; i++) {
						const u = i / steps;
						const [x, up, z] = point(u, v);
						const du = sub(point(u + 0.001, v), point(u - 0.001, v));
						const dv = sub(point(u, v + 0.001), point(u, v - 0.001));
						const normal = scale(cross(du, dv), -s * face);
						row.push(corner(cloth, [x, up, z + face * 0.001], normal));
						if (i && last.length)
							four(cloth, last[i - 1]!, last[i]!, row[i]!, row[i - 1]!);
					}
					last = row;
				}
			}
			for (let i = 0; i <= folds; i++) {
				const [x] = point(i / folds, 1);
				block(
					rail,
					[x - 0.005, drop - 0.004, -0.004],
					[x + 0.005, y, 0.004],
					0,
				);
			}
			if (tied) {
				const w = width(0.42);
				const middle = moved(
					s * (edge - mix(0.015, w / 2, held)),
					0.42 * drop,
					0,
				);
				put(
					bands,
					() =>
						boxed(
							bands,
							cornered(
								mix(0.03, w + Math.min(0.01, edge - w), held),
								depth(0.42) * 2 + 0.012,
								0.006,
								3,
							),
							rounds([
								[0, -0.027],
								[0, 0.027],
							]),
						),
					middle,
				);
			}
		}
		return {
			parts: partsOf([
				["rail", rod, rail],
				["cloth", stuff, cloth],
				["ties", "wool-gold", bands],
			]),
		};
	},
});
