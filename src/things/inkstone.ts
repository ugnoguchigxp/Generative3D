import {
	block,
	boxed,
	cornered,
	type Flat,
	meshOf,
	oval,
	plate,
	rounds,
	solid,
} from "../algorithms/solid";
import { gently, mix } from "../algorithms/vector";
import { alike, thing, type Part } from "./kit/thing";

/** How wide its rim is, and how low its rim stands over where the ink is rubbed. */
const RIM = 0.008;
const RUBBED = 0.004;

/** What of an outline lies behind a line across it. */
function behind(outline: readonly Flat[], line: number): Flat[] {
	return outline.flatMap((own, i) => {
		const next = outline[(i + 1) % outline.length]!;
		const cut = (own[1] - line) * (next[1] - line) < 0;
		const t = (line - own[1]) / (next[1] - own[1]);
		return [
			...(own[1] <= line ? [own] : []),
			...(cut ? [[mix(own[0], next[0], t), line] as const] : []),
		];
	});
}

export const inkstone = thing({
	means:
		"A stone on which a stick of ink is rubbed with water, for a brush: the ink runs to the deep end of its hollow",
	values: {
		wide: { means: "how wide it is", usual: 0.1, least: 0.06, most: 0.2 },
		long: {
			means: "how long it is from front to back",
			usual: 0.16,
			least: 0.08,
			most: 0.28,
		},
		thick: {
			means: "how thick the stone is",
			usual: 0.022,
			least: 0.014,
			most: 0.05,
		},
		like: {
			means: "what shape it has from above",
			usual: "square",
			of: ["square", "round"],
		},
		ink: {
			means: "how much ink there is in it: 0 none, 1 as much as it takes",
			usual: 0.6,
			least: 0,
			most: 1,
		},
		stick: {
			means: "whether the stick of ink lies beside it",
			usual: "beside",
			of: ["beside", "none"],
		},
		stuff: {
			means: "what stone it is of",
			usual: "slate-black",
			of: ["slate-black", "basalt", "river-stone"],
		},
	},
	make({ wide, long, thick, like, ink, stick, stuff }) {
		const [stone, pool, rubbed] = [solid(), solid(), solid()];
		const outline =
			like === "round" ? oval(wide, long, 28) : cornered(wide, long, 0.007, 3);
		const [shallow, deep] = [thick - RUBBED, Math.max(0.005, thick * 0.42)];
		/** How deep its hollow is, so far to the front. */
		const floor = (z: number) =>
			mix(deep, shallow, gently((z / long + 0.42) / 0.5));
		boxed(
			stone,
			outline,
			rounds(
				[
					[-0.0015, 0],
					[0, 0.0015],
					[0, thick - 0.0015, 0.0012],
					[-0.0015, thick, 0.0012],
					[-RIM + 0.0015, thick, 0.0012],
					[-RIM, thick - 0.0015, 0.0012],
				],
				2,
			),
			{ open: "both" },
		);
		plate(
			stone,
			outline(0.0015).map(({ at }) => at),
			"y",
			[0, 0.0012],
		);
		// The hollow is a net of its own: it goes down to the back. It has a row at every corner of the rim, so that it
		// meets the rim all round, however round that is.
		const inner = outline(RIM).map(({ at }) => at);
		const edge = Math.max(...inner.map(([, z]) => z));
		const rows = [
			...inner.map(([, z]) => z),
			...Array.from({ length: 8 }, (_, k) => -edge + (2 * edge * k) / 7),
		]
			.map((z) => Math.min(Math.max(z, -edge + 1e-5), edge - 1e-5))
			.sort((a, b) => a - b)
			.filter((z, i, all) => !i || z - all[i - 1]! > 1e-4);
		const half = (z: number) => {
			const xs = behind(inner, z).map(([x]) => Math.abs(x));
			const on = inner
				.map((own, i): number => {
					const next = inner[(i + 1) % inner.length]!;
					const t = (z - own[1]) / (next[1] - own[1] || 1e-9);
					return t >= 0 && t <= 1 ? Math.abs(mix(own[0], next[0], t)) : 0;
				})
				.reduce((a, b) => Math.max(a, b), 0);
			return Math.max(1e-4, on || Math.max(0, ...xs));
		};
		for (let i = 0; i + 1 < rows.length; i++) {
			const [a, b] = [rows[i]!, rows[i + 1]!];
			const [ya, yb] = [floor(a), floor(b)];
			const look = [0, b - a, ya - yb] as const;
			const size = Math.hypot(look[1], look[2]);
			const first = stone.position.length / 3;
			const wall = thick - 0.0015;
			const [ha, hb] = [half(a), half(b)];
			for (const [x, y, z] of [
				[-ha, ya, a],
				[ha, ya, a],
				[hb, yb, b],
				[-hb, yb, b],
			] as const) {
				stone.position.push(x, y, z);
				stone.normal.push(0, look[1] / size, look[2] / size);
			}
			stone.index.push(
				first,
				first + 2,
				first + 1,
				first,
				first + 3,
				first + 2,
			);
			for (const s of [-1, 1]) {
				const own = stone.position.length / 3;
				const run = [s * (hb - ha), b - a] as const;
				const far = Math.hypot(...run);
				for (const [x, y, z] of [
					[s * ha, ya, a],
					[s * hb, yb, b],
					[s * hb, wall, b],
					[s * ha, wall, a],
				] as const) {
					stone.position.push(x, y, z);
					stone.normal.push((-s * run[1]) / far, 0, (s * run[0]) / far);
				}
				if (s > 0)
					stone.index.push(own, own + 1, own + 2, own, own + 2, own + 3);
				else stone.index.push(own, own + 2, own + 1, own, own + 3, own + 2);
			}
		}
		for (const s of [-1, 1]) {
			const z = s * (edge - 1e-5);
			const wide = half(z);
			const own = stone.position.length / 3;
			for (const [x, y] of [
				[-wide, floor(z)],
				[wide, floor(z)],
				[wide, thick - 0.0015],
				[-wide, thick - 0.0015],
			] as const) {
				stone.position.push(x, y, z);
				stone.normal.push(0, 0, -s);
			}
			if (s < 0) stone.index.push(own, own + 1, own + 2, own, own + 2, own + 3);
			else stone.index.push(own, own + 2, own + 1, own, own + 3, own + 2);
		}
		const parts: Part[] = [{ name: "stone", stuff, shape: meshOf(stone) }];
		if (ink > 0.02) {
			const level = mix(deep + 0.0008, shallow - 0.0004, ink);
			let line = -edge;
			while (line < edge && floor(line) < level) line += edge / 200;
			plate(
				pool,
				behind(
					outline(RIM + 0.0002).map(({ at }) => at),
					Math.min(line, edge * 0.98),
				),
				"y",
				[deep * 0.6, level],
			);
			parts.push({ name: "ink", stuff: "ink-black", shape: meshOf(pool) });
		}
		if (stick === "beside") {
			const x = wide / 2 + 0.016;
			block(rubbed, [x - 0.009, 0, -0.04], [x + 0.009, 0.009, 0.035], 0.0016);
			parts.push({ name: "stick", stuff: "ink", shape: meshOf(rubbed) });
		}
		return {
			parts,
			grips: {
				both: alike({ palm: [wide / 2, thick / 2, 0], into: [-1, 0, 0] }),
			},
		};
	},
});
