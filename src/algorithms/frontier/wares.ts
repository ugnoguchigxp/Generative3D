/** Goods and gear on the boards before the houses of a frontier town, and behind them: what stands there by the dozen. */
import {
	bar,
	board,
	type Built,
	type Frame,
	type Of,
	type Rgb,
	toned,
	within,
} from "../house/pieces";
import { randomOf } from "../random";
import { repeated } from "../split";
import {
	lathe,
	bucket,
	type Chance,
	heap,
	IRON,
	LEATHER,
	leaning,
	logs,
	pick,
	rod,
	staves,
	TIN,
	wheel,
	WOOD,
} from "./goods";
import { cask, stands, standSizes } from "./stands";
import { pump, tuft, tumbleweed } from "./street";

/** How far each goes round its middle, and how high it is. */
export const wareSizes = {
	barrel: { round: 0.33, high: 0.92 },
	crate: { round: 0.42, high: 0.5 },
	crates: { round: 0.45, high: 0.98 },
	sacks: { round: 0.45, high: 0.45 },
	/** A box that leans, open, with apples or potatoes in it; and two of them. */
	produce: { round: 0.42, high: 0.62 },
	tub: { round: 0.38, high: 0.74 },
	keg: { round: 0.24, high: 0.52 },
	churn: { round: 0.2, high: 0.95 },
	bucket: { round: 0.18, high: 0.4 },
	trunk: { round: 0.42, high: 0.5 },
	logs: { round: 0.5, high: 0.62 },
	hay: { round: 0.5, high: 0.62 },
	/** These two lean on the wall: a broom, and what one digs with. */
	broom: { round: 0.2, high: 1.45 },
	spades: { round: 0.4, high: 1.45 },
	/** One off a wagon, against the wall. */
	wheel: { round: 0.5, high: 1.05 },
	/** Brooms, rakes and handles that stand in a barrel. */
	handles: { round: 0.36, high: 1.62 },
	/** Not before a shop, but in the street, and where nobody treads. */
	pump: { round: 0.34, high: 1.2 },
	tumbleweed: { round: 0.36, high: 0.68 },
	sage: { round: 0.26, high: 0.42 },
	grass: { round: 0.2, high: 0.32 },
	...standSizes,
} as const satisfies Record<
	string,
	{ round: number; high: number; wide?: number }
>;
export type WareKind = keyof typeof wareSizes;
export const wareKinds = Object.keys(wareSizes) as WareKind[];
/** Where along the wall, from its middle, rounds of that size lie that it is all in: one, if it is round itself. */
export function roundsOf(kind: WareKind): readonly number[] {
	const { round, wide = 0 }: { round: number; wide?: number } = wareSizes[kind];
	const long = wide - 2 * round;
	if (long <= 0) return [0];
	const { many, each } = repeated(long, round);
	return Array.from({ length: many + 1 }, (_, k) => k * each - long / 2);
}
const oak = (tone: number, seed: number): Of => ({
	stuff: "old-wood",
	tint: [0.45 * tone, 0.35 * tone, 0.26 * tone],
	seed: seed % 256,
});

/** One of them, with its foot at the frame's place. */
export function ware(out: Built, f: Frame, kind: WareKind, seed: number) {
	const tone = 0.88 + 0.24 * ((seed % 9) / 8);
	const chance = randomOf(seed, 9);
	const small = SMALL[kind];
	if (small) {
		small(out, f, chance, tone);
		return;
	}
	if (kind === "barrel" || kind === "keg") {
		cask(out, f, kind === "keg" ? 0.56 : 1, oak(tone, seed));
		return;
	}
	if (kind === "crate" || kind === "crates") {
		box(out, f, tone, seed, chance() < 0.4);
		if (kind === "crates")
			box(
				out,
				within(
					f,
					[0.04 * (chance() - 0.5), 0.5, -0.02],
					0.3 * (chance() - 0.5),
				),
				tone * 0.94,
				seed + 9,
				chance() < 0.5,
			);
		return;
	}
	const cloth: Of = {
		stuff: "plaster",
		tint: [0.6 * tone, 0.54 * tone, 0.42 * tone],
		seed: seed % 256,
	};
	for (const [x, y, z] of [
		[-0.24, 0, 0.04],
		[0.22, 0, -0.03],
		[0, 0.22, 0],
	] as const)
		lathe(
			out,
			f,
			[x, y, z],
			[
				[0.12, 0],
				[0.24, 0.05],
				[0.25, 0.14],
				[0.17, 0.22],
				[0.05, 0.25],
				[0.07, 0.3],
			],
			cloth,
			9,
		);
}

/** A box of laths, nailed together with gaps; or shut with a lid that has something burnt into it. */
function box(out: Built, f: Frame, tone: number, seed: number, shut: boolean) {
	const [wide, deep, high] = [0.36, 0.26, 0.5];
	const wood: Of = {
		stuff: "old-wood",
		tint: [0.52 * tone, 0.42 * tone, 0.3 * tone],
		seed: seed % 256,
	};
	if (!shut)
		board(
			out,
			f,
			[-wide + 0.02, 0, -deep + 0.02],
			[wide - 0.02, high - 0.06, deep - 0.02],
			{ stuff: "dark", tint: [0.1, 0.09, 0.08] },
			{ but: "d" },
		);
	const rows = shut ? 3 : 4;
	const each = high / rows;
	for (let k = 0; k < rows; k++) {
		const [low, top] = [
			k * each + 0.004,
			(k + 1) * each - (shut ? 0.004 : 0.035),
		];
		for (const z of [-deep, deep - 0.018])
			board(out, f, [-wide, low, z], [wide, top, z + 0.018], {
				...wood,
				seed: (seed + k * 31) % 256,
			});
		for (const x of [-wide, wide - 0.018])
			board(out, f, [x, low, -deep + 0.018], [x + 0.018, top, deep - 0.018], {
				...wood,
				seed: (seed + k * 53) % 256,
			});
	}
	for (let k = 0; k < 3; k++)
		board(
			out,
			f,
			[-wide, high - 0.004, -deep + k * (deep / 1.5) + 0.004],
			[wide, high + 0.014, -deep + (k + 1) * (deep / 1.5) - 0.004],
			{ ...wood, seed: (seed + k * 71) % 256 },
		);
	for (const x of [-wide, wide - 0.07])
		for (const z of [-deep - 0.018, deep])
			board(out, f, [x, 0, z], [x + 0.07, high, z + 0.018], wood, { but: "d" });
}
const fruits: readonly Rgb[] = [
	[0.52, 0.27, 0.2],
	[0.56, 0.5, 0.28],
	[0.5, 0.41, 0.29],
	[0.55, 0.4, 0.22],
];
const SMALL: Partial<
	Record<WareKind, (out: Built, f: Frame, chance: Chance, tone: number) => void>
> = {
	produce(out, f, chance, tone) {
		const wood: Of = { ...WOOD, tint: toned([0.52, 0.42, 0.3], tone) };
		// On two trestles, so that one sees into it.
		for (const x of [-0.3, 0.3]) {
			bar(out, f, [x, 0, -0.2], [x, 0.48, -0.2], 0.05, 0.05, wood, [0, 0, 1]);
			bar(out, f, [x, 0, 0.2], [x, 0.27, 0.2], 0.05, 0.05, wood, [0, 0, 1]);
		}
		const at = within(f, [0, 0.38, 0]);
		const [c, s] = [Math.cos(0.42), Math.sin(0.42)];
		const own: Frame = {
			...at,
			y: [
				at.y[0] * c + at.z[0] * s,
				at.y[1] * c + at.z[1] * s,
				at.y[2] * c + at.z[2] * s,
			],
			z: [
				at.z[0] * c - at.y[0] * s,
				at.z[1] * c - at.y[1] * s,
				at.z[2] * c - at.y[2] * s,
			],
		};
		const [wide, deep, high] = [0.37, 0.26, 0.17];
		board(out, own, [-wide, -0.015, -deep], [wide, 0, deep], wood);
		for (const z of [-deep, deep - 0.018])
			board(out, own, [-wide, 0, z], [wide, high, z + 0.018], wood);
		for (const x of [-wide, -0.009, wide - 0.018])
			board(
				out,
				own,
				[x, 0, -deep + 0.018],
				[x + 0.018, high, deep - 0.018],
				wood,
			);
		for (const side of [-1, 1]) {
			const tint = pick(fruits, chance);
			const middle = (side * wide) / 2;
			for (let i = 0; i < 4; i++)
				for (let k = 0; k < 5; k++) {
					const [x, z] = [
						middle + (i - 1.5) * 0.083 + 0.02 * (chance() - 0.5),
						(k - 2) * 0.092 + 0.02 * (chance() - 0.5),
					];
					const r = 0.044 + 0.008 * chance();
					lathe(
						out,
						own,
						[x, high - 0.075 + 0.03 * chance(), z],
						[
							[r * 0.75, 0],
							[r, r * 0.8],
							[r * 0.72, r * 1.5],
							[0.001, r * 1.72],
						],
						{
							stuff: "paint",
							tint: toned(tint, 0.85 + 0.3 * chance()),
							seed: 3,
						},
						5,
					);
				}
		}
	},
	tub(out, f, chance, tone) {
		const wood: Of = { ...WOOD, tint: toned([0.45, 0.36, 0.27], tone) };
		staves(
			out,
			f,
			[0, 0, 0],
			[
				[0.31, 0],
				[0.36, 0.42],
				[0.335, 0.42],
				[0.3, 0.3],
				[0.001, 0.3],
			],
			wood,
			14,
		);
		for (const h of [0.07, 0.31])
			lathe(
				out,
				f,
				[0, 0, 0],
				[
					[0.313 + 0.12 * h, h],
					[0.32 + 0.12 * h, h + 0.05],
				],
				IRON,
				14,
			);
		if (chance() < 0.5) {
			// Something to scrub on.
			const own = within(f, [0.03, 0.12, -0.1], 0.2);
			bar(
				out,
				own,
				[0, 0, 0.08],
				[0, 0.62, -0.16],
				0.3,
				0.025,
				wood,
				[0, 0, 1],
			);
			bar(
				out,
				own,
				[0, 0.2, 0.025],
				[0, 0.5, -0.09],
				0.24,
				0.03,
				TIN,
				[0, 0, 1],
			);
		} else
			for (const x of [-0.12, 0.05])
				rod(out, f, [x, 0.3, 0.1], [x + 0.2, 0.52, -0.38], 0.014, WOOD, {
					sides: 5,
					caps: true,
				});
	},
	churn(out, f, _, tone) {
		const wood: Of = { ...WOOD, tint: toned([0.5, 0.4, 0.29], tone) };
		staves(
			out,
			f,
			[0, 0, 0],
			[
				[0.17, 0],
				[0.125, 0.56],
				[0.14, 0.57],
				[0.14, 0.6],
				[0.001, 0.62],
			],
			wood,
			12,
		);
		for (const h of [0.06, 0.26, 0.46])
			lathe(
				out,
				f,
				[0, 0, 0],
				[
					[0.174 - 0.08 * h, h],
					[0.171 - 0.08 * h, h + 0.035],
				],
				IRON,
				12,
			);
		rod(out, f, [0, 0.6, 0], [0, 0.95, 0], 0.013, WOOD, {
			sides: 5,
			caps: true,
		});
	},
	bucket(out, f, chance, tone) {
		const of = chance() < 0.6 ? WOOD : TIN;
		bucket(out, f, [0, 0, 0], { ...of, tint: toned(of.tint, tone) }, 0.17);
	},
	trunk(out, f, chance, tone) {
		const of: Of = {
			...LEATHER,
			tint: toned(
				pick(
					[
						[0.36, 0.24, 0.16],
						[0.27, 0.28, 0.25],
						[0.42, 0.32, 0.21],
					] as const,
					chance,
				),
				tone,
			),
		};
		const [wide, deep, high] = [0.41, 0.24, 0.34];
		board(out, f, [-wide, 0, -deep], [wide, high, deep], of, { but: "d" });
		// (Its lid is round, as seen from its end.)
		const own = within(f, [0, high, 0]);
		const on = (k: number) =>
			[
				Math.cos((k / 5) * Math.PI) * deep,
				Math.sin((k / 5) * Math.PI) * 0.13,
			] as const;
		for (let k = 0; k < 5; k++) {
			const [[z0, y0], [z1, y1]] = [on(k), on(k + 1)];
			bar(
				out,
				own,
				[-wide, (y0 + y1) / 2 - 0.006, (z0 + z1) / 2],
				[wide, (y0 + y1) / 2 - 0.006, (z0 + z1) / 2],
				Math.hypot(z1 - z0, y1 - y0) + 0.004,
				0.02,
				of,
				[0, z0 - z1, y1 - y0].map((v, i) =>
					i === 1 ? Math.abs(v) : v,
				) as unknown as readonly [number, number, number],
			);
		}
		for (const x of [-0.27, 0, 0.27]) {
			board(
				out,
				f,
				[x - 0.025, 0, deep],
				[x + 0.025, high, deep + 0.012],
				WOOD,
				{ but: "bd" },
			);
			for (let k = 0; k < 5; k++) {
				const [[z0, y0], [z1, y1]] = [on(k), on(k + 1)];
				bar(
					out,
					own,
					[x, y0 + 0.004, z0 * 1.03],
					[x, y1 + 0.004, z1 * 1.03],
					0.05,
					0.03,
					WOOD,
					[0, 1, 0],
				);
			}
		}
		for (const x of [-wide, wide - 0.05])
			board(
				out,
				f,
				[x, high - 0.07, deep],
				[x + 0.05, high, deep + 0.014],
				IRON,
				{ but: "b" },
			);
		board(
			out,
			f,
			[-0.05, high - 0.1, deep + 0.01],
			[0.05, high + 0.02, deep + 0.026],
			{ ...IRON, tint: [0.5, 0.4, 0.23] },
			{ but: "b" },
		);
	},
	logs(out, f, chance) {
		logs(out, f, [0, 0, 0], 6, 4, chance);
	},
	hay(out, f, chance) {
		heap(out, f, [0, 0, 0], 0.45, 0.46 + 0.14 * chance());
	},
	...stands,
	pump,
	tumbleweed,
	sage: tuft(true),
	grass: tuft(false),
	handles(out, f, chance, tone) {
		cask(out, f, 0.82, oak(tone, Math.floor(chance() * 256)));
		for (let k = 0; k < 6; k++) {
			const a = k * 1.05 + 0.5 * chance();
			const [x, z] = [Math.cos(a), Math.sin(a)];
			const top = 1.28 + 0.2 * chance();
			const foot = [x * 0.1, 0.7, z * 0.1] as const;
			const end = [x * 0.19, top, z * 0.19] as const;
			rod(out, f, foot, end, 0.014, WOOD, { sides: 5, caps: true });
			// Every other one with what it is for: straw to sweep with, or teeth to rake with.
			if (k % 3 === 0)
				lathe(
					out,
					f,
					[end[0], top - 0.06, end[2]],
					[
						[0.02, 0],
						[0.05, 0.05],
						[0.075, 0.24],
						[0.001, 0.24],
					],
					{ stuff: "straw", tint: [0.58, 0.48, 0.3], seed: 5 },
					7,
				);
			else if (k % 3 === 1) {
				const own = within(f, [end[0], top, end[2]], a);
				bar(out, own, [-0.12, 0, 0], [0.12, 0, 0], 0.025, 0.02, WOOD);
				for (let i = -2; i < 3; i++)
					rod(out, own, [i * 0.05, 0, 0], [i * 0.05, 0.07, 0.01], 0.006, IRON, {
						sides: 3,
					});
			}
		}
	},
	broom(out, f, chance) {
		leaning(out, f, [0, 0, 0.03], "broom", 0.08 * (chance() - 0.5));
	},
	spades(out, f, chance) {
		const lean = 0.06 * (chance() - 0.5);
		leaning(out, f, [-0.06, 0, -0.17], "pick", lean);
		const other = chance() < 0.5 ? "shovel" : "fork";
		leaning(out, f, [0.22, 0, -0.17], other, lean + 0.04);
	},
	wheel(out, f, _, tone) {
		const at = within(f, [0, 0.51, -0.32]);
		const [c, s] = [Math.cos(0.24), Math.sin(0.24)];
		const own: Frame = {
			...at,
			y: [
				at.y[0] * c - at.z[0] * s,
				at.y[1] * c - at.z[1] * s,
				at.y[2] * c - at.z[2] * s,
			],
			z: [
				at.z[0] * c + at.y[0] * s,
				at.z[1] * c + at.y[1] * s,
				at.z[2] * c + at.y[2] * s,
			],
		};
		wheel(out, own, 0.5, {
			stuff: "old-paint",
			tint: toned([0.45, 0.35, 0.22], tone),
			seed: 120,
		});
	},
};
