import { positive } from "../limits";
import { noise2 } from "../value-noise";

const shoulder = [
	[-0.5, 0],
	[-0.37, 0.41],
	[-0.2, 0.89],
	[0, 1],
	[0.21, 0.9],
	[0.37, 0.42],
	[0.5, 0],
] as const;

/** The run and cap of banked earth meet the bed instead of ending at a vertical face. */
export function ridgeFaces(
	centres: readonly number[],
	{ wide, high }: { wide: number; high: number },
	deep: number,
	tails: readonly [start: number, end: number] = [wide * 0.68, wide * 0.68],
) {
	positive("furrow depth", deep);
	positive("slope length at the start of a furrow", tails[0]);
	positive("slope length at the end of a furrow", tails[1]);
	const positions: number[] = [];
	const half = deep / 2;
	const start = Math.min(tails[0], deep * 0.36);
	const end = Math.min(tails[1], deep * 0.36);
	const middle = deep - start - end;
	const steps = Math.min(64, Math.max(1, Math.ceil(middle / 0.42)));
	const stations = [
		...[0, 0.18, 0.43, 0.7].map((part) => -half + part * start),
		...Array.from(
			{ length: steps + 1 },
			(_, i) => -half + start + (middle * i) / steps,
		),
		...[0.7, 0.43, 0.18, 0].map((part) => half - part * end),
	];
	for (const x of centres) {
		const grid = stations.map((z) => {
			const edge = Math.min(1, (half + z) / start, (half - z) / end);
			const rise = edge * edge * (3 - 2 * edge);
			return shoulder.map(([side, y]) => {
				const rough = noise2(z * 2.1, x * 3.4 + side, 187) - 0.5;
				return [
					x + wide * (side * (0.55 + 0.45 * Math.sqrt(rise)) + rough * 0.035),
					0.001 + y * high * (0.96 + rough * 0.16) * rise,
					z,
				];
			});
		});
		for (let i = 1; i < grid.length; i++) {
			const from = grid[i - 1]!;
			const to = grid[i]!;
			for (let j = 1; j < shoulder.length; j++) {
				const a = from[j - 1]!;
				const b = to[j - 1]!;
				const c = to[j]!;
				const d = from[j]!;
				positions.push(...a, ...b, ...c, ...a, ...c, ...d);
			}
		}
	}
	return positions;
}
