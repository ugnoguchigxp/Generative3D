import { block, meshOf, raised, solid, type Flat } from "../algorithms/solid";
import { mix } from "../algorithms/vector";
import { faceted } from "./kit/heap";
import { thing } from "./kit/thing";

export const stele = thing({
	means:
		"A stone to be written on: a tall slab of natural stone, dressed flat in front, as a monument, or a framed panel to be set in a wall over an arch",
	values: {
		kind: {
			means:
				"what it is: a slab that stands as it was found, or a panel with a border",
			usual: "slab",
			of: ["slab", "panel"],
		},
		wide: { means: "how wide it is", usual: 1.7, least: 0.6, most: 4 },
		high: { means: "how high it is", usual: 2.4, least: 0.4, most: 3.5 },
		deep: { means: "how thick it is", usual: 0.32, least: 0.12, most: 0.5 },
		stuff: {
			means: "what stone it is",
			usual: "river-stone",
			of: ["river-stone", "granite", "limestone", "basalt"],
		},
	},
	make({ kind, wide, high, deep, stuff }, chance) {
		const [stone, base] = [solid(), solid()];
		const half = wide / 2;
		if (kind === "panel") {
			const edge = Math.min(wide, high) * 0.09;
			const sunk = Math.min(edge * 0.35, deep * 0.35);
			const soft = Math.min(0.008, edge * 0.15, deep * 0.05);
			block(stone, [-half, 0, -deep / 2], [half, high, deep / 2 - sunk], soft);
			for (const s of [-1, 1]) {
				block(
					stone,
					[s * half, 0, -deep / 2],
					[s * (half - edge), high, deep / 2],
					soft,
				);
				block(
					stone,
					[-half + edge, s > 0 ? high - edge : 0, -deep / 2],
					[half - edge, s > 0 ? high : edge, deep / 2],
					soft,
				);
			}
			return {
				parts: [{ name: "stone", stuff, shape: meshOf(stone) }],
				faces: [
					{
						at: [0, high / 2, deep / 2 - sunk],
						up: [0, 1, 0],
						out: [0, 0, 1],
						wide: wide - 2.6 * edge,
						high: high - 2.6 * edge,
						with: "pen",
						ink: "ink-black",
						mark: "ink-red",
						wiped: 0,
					},
				],
			};
		}
		// Up its left side, over its slanting top to a shoulder on the right, and down again: no side of it is straight.
		const foot = high * 0.045;
		const rough = Math.min(0.03, wide * 0.014);
		const corners: Flat[] = [
			[-half * 0.985, foot * 0.4],
			[-half, high * 0.34],
			[-half * 0.955, high * 0.72],
			[-half * 0.9, high * 0.83],
			[-half * 0.72, high * 0.885],
			[half * 0.3, high * 0.985],
			[half * 0.6, high],
			[half * 0.86, high * 0.965],
			[half * 0.97, high * 0.89],
			[half, high * 0.5],
			[half * 0.985, foot * 0.4],
		];
		const outline = corners.flatMap((a, i): Flat[] => {
			const b = corners[i + 1];
			if (!b) return [a];
			const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
			const many = Math.max(1, Math.round(long / 0.19));
			return Array.from({ length: many }, (_, k): Flat => {
				const t = k / many;
				const off = k ? (chance() - 0.7) * rough : 0;
				const [x, y] = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
				return [
					x - (off * (b[1] - a[1])) / long,
					Math.min(high, y + (off * (b[0] - a[0])) / long),
				];
			});
		});
		// (It goes round to the left.)
		raised(stone, [outline.toReversed()], [-deep / 2, deep / 2], {
			bevel: Math.min(0.045, deep * 0.2),
			soft: 12,
			edges: { cut: true },
		});
		const shaped = solid();
		const [w, d] = [half * 1.24, deep * 1.5];
		const ground: Flat[] = Array.from({ length: 13 }, (_, i): Flat => {
			const a = (i / 13) * 2 * Math.PI;
			const by = 0.93 + chance() * 0.14;
			const square = (v: number) => Math.sign(v) * Math.abs(v) ** 0.45;
			return [square(Math.cos(a)) * w * by, square(Math.sin(a)) * d * by];
		});
		raised(shaped, [ground], [0, foot * 1.6], {
			bevel: foot * 0.35,
			soft: 10,
			edges: { cut: true },
		});
		// (What was raised toward +z stands up.)
		for (let i = 0; i < shaped.position.length; i += 3) {
			const [x, y, z] = shaped.position.slice(i, i + 3) as [
				number,
				number,
				number,
			];
			const [l, m, n] = shaped.normal.slice(i, i + 3) as [
				number,
				number,
				number,
			];
			base.position.push(x, z, -y);
			base.normal.push(l, n, -m);
		}
		base.index.push(...shaped.index);
		faceted(base);
		return {
			parts: [
				{ name: "stone", stuff, shape: meshOf(stone) },
				{ name: "foot", stuff: "basalt", shape: meshOf(base) },
			],
			faces: [
				{
					at: [half * 0.05, high * 0.47, deep / 2],
					up: [0, 1, 0],
					out: [0, 0, 1],
					wide: wide * 0.78,
					high: high * 0.72,
					with: "pen",
					ink: "ink-black",
					mark: "ink-red",
					wiped: 0,
				},
			],
		};
	},
});
