/** Two axial views. Distant windows stay on the facade, while the ribs and setbacks have real depth. */
import { levelOf, type Building } from "../nyc";
import { Writer, wallOf, type Look } from "../nyc/writer";

export function landmark(b: Building, kind: "spire" | "setbacks") {
	const out = new Writer();
	const spire = kind === "spire";
	const stone: Look = { stuff: "limestone", shade: 1.18 };
	const band: Look = { stuff: "granite", shade: 0.78 };
	const copper: Look = { stuff: "bronze", seed: -1 };
	const width = b.width / 2 - 0.62,
		depth = b.depth / 2 - 0.62;
	let base = 0;
	const runs = spire
		? ([
				[5, 1],
				[8, 0.84],
				[15, 0.67],
				[17, 0.55],
				[b.floors, 0.42],
			] as const)
		: ([
				[9, 1],
				[19, 0.86],
				[23, 0.71],
				[26, 0.59],
				[b.floors, 0.42],
			] as const);
	for (const [top, ratio] of runs) {
		const x = width * ratio,
			z = depth * ratio;
		const plate = { x0: -x, x1: x, z0: -z, z1: z };
		const low = levelOf(b, base),
			high = levelOf(b, top);
		for (const side of ["front", "right", "back", "left"] as const) {
			const wall = wallOf(plate, side);
			const n = Math.max(3, Math.round(wall.long / 2.05));
			out.sheet(
				wall,
				[0, wall.long],
				[low, high],
				0,
				{
					stuff: spire ? "granite" : "bronze",
					shade: 0.9,
					seed: (b.seed % 941) / 941,
				},
				[0, n, base, top],
				{ glass: "grey", wide: 0.72, from: 0.135, to: 0.905 },
			);
			for (let i = 0; i <= n; i++) {
				const major = i === 0 || i === n || i % 3 === 0;
				const r = major ? 0.32 : 0.154,
					u = Math.min(wall.long - r, Math.max(r, (wall.long * i) / n));
				out.bar(
					wall,
					[u - r, u + r],
					[low, high + (major ? 1.1 : 0.4)],
					[0, major ? 0.51 : 0.29],
					stone,
				);
				if (major)
					out.bar(
						wall,
						[u - 0.08, u + 0.08],
						[low + 0.51, high + 0.65],
						[0.51, 0.58],
						band,
					);
			}
			out.bar(
				wall,
				[0, wall.long],
				[high - 0.56, high - 0.18],
				[0, 0.36],
				stone,
			);
		}
		out.box(plate, [high, high + 0.4], band);
		base = top;
	}
	const high = levelOf(b, b.floors) + 0.4;
	if (spire) {
		out.round([0, 0], [high, high + 3.2], [5.42, 3.3], copper, 8);
		out.round([0, 0], [high + 3.2, high + 6.82], [3.25, 3.25], band, 8);
		for (let i = 0; i < 8; i++) {
			const a = (i * Math.PI) / 4;
			out.round(
				[3.21 * Math.cos(a), 3.21 * Math.sin(a)],
				[high + 3.12, high + 6.98],
				[0.42, 0.32],
				stone,
				8,
			);
		}
		out.round([0, 0], [high + 6.82, high + 16.2], [3.79, 0.35], copper, 8);
		out.round([0, 0], [high + 16.2, high + 20.7], [0.28, 0], stone, 8);
	} else {
		out.round([0, 0], [high, high + 8.4], [3.2, 1.65], stone, 8);
		out.round([0, 0], [high + 8.4, high + 28], [0.51, 0.08], band, 8);
	}
	return out.mesh();
}
