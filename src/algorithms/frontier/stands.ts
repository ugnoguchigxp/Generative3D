/** What the shops of a frontier town put out along their walls, each on something of its own: one goes by it on the boards, and sees it from across the street. */
import {
	bar,
	board,
	type Built,
	type Frame,
	type Of,
	point,
	quad,
	type Rgb,
	toned,
	within,
} from "../house/pieces";
import { add, scale, type V } from "../vector";
import {
	boots,
	bolt,
	box,
	BRASS,
	bucket,
	type Chance,
	dyes,
	hat,
	IRON,
	lathe,
	LEATHER,
	lid,
	lines,
	oilLamp,
	PAPER,
	pick,
	ring,
	rod,
	staves,
	TIN,
	tin,
	WOOD,
} from "./goods";

/** `wide`: along the wall; `round`: half of how far it stands out from it. */
export const standSizes = {
	/** Three boards, each higher than the one before it, with a row of something on each. */
	tiers: { wide: 1.5, round: 0.34, high: 1.22 },
	/** Blankets over a rail. */
	blankets: { wide: 1.5, round: 0.24, high: 1.1 },
	/** Kegs that lie in a rack, their taps to the street. */
	kegs: { wide: 1.36, round: 0.32, high: 0.92 },
	/** A basin with a jug, and towels. */
	washstand: { wide: 1.1, round: 0.26, high: 1.1 },
	/** What the coach has brought, or is to take. */
	luggage: { wide: 1.4, round: 0.3, high: 0.74 },
	/** A board with a small roof, for whoever has something to say to all. */
	notices: { wide: 1, round: 0.2, high: 1.78 },
	/** An anvil on its block, and shoes on a rail. */
	anvil: { wide: 1.45, round: 0.27, high: 1.12 },
	/** Saddles on a rail. */
	saddles: { wide: 1.5, round: 0.34, high: 1.24 },
	/** A long box with geraniums. */
	flowers: { wide: 1.05, round: 0.24, high: 0.8 },
} as const;
export type StandKind = keyof typeof standSizes;
type Make = (out: Built, f: Frame, chance: Chance, tone: number) => void;

/** With its own y towards the street: what is turned about that lies there. */
const laid = (f: Frame, at: V): Frame => ({
	at: point(f, at),
	x: f.x,
	y: f.z,
	z: scale(f.y, -1),
});
/** A keg or a barrel: `size` 1 is as high as one's hip. */
export function cask(out: Built, f: Frame, size: number, of: Of, many = 16) {
	const iron: Of = { stuff: "rusty", tint: [0.27, 0.25, 0.23], seed: 150 };
	const at = (h: number) => size * (0.33 - 0.32 * (h - 0.46) ** 2);
	staves(
		out,
		f,
		[0, 0, 0],
		[
			...[0, 0.23, 0.46, 0.69, 0.92].map((h) => [at(h), h * size] as const),
			[at(0.92) - 0.022, 0.92 * size],
			[at(0.92) - 0.022, 0.88 * size],
		],
		of,
		many,
	);
	for (const h of [0.05, 0.24, 0.62, 0.81])
		lathe(
			out,
			f,
			[0, 0, 0],
			[
				[at(h) + 0.006, h * size],
				[at(h + 0.055) + 0.006, (h + 0.055) * size],
			],
			iron,
			many,
		);
	// (Its lid lies a little under its rim.)
	lid(out, f, [0, 0.885 * size, 0], at(0.92) - 0.02, {
		...of,
		stuff: "old-boards",
	});
}

/** Cloth over a rail at `y`, so wide: to the street it hangs down by `drop`, behind by less; woven in bands. */
function hangs(
	out: Built,
	f: Frame,
	[x, y, z]: V,
	wide: number,
	drop: number,
	bands: readonly (readonly [share: number, Rgb])[],
	seed: number,
) {
	const whole = bands.reduce((all, [share]) => all + share, 0);
	for (const [side, long] of [
		[1, drop],
		[-1, drop * 0.55],
	] as const) {
		let from = 0;
		for (const [share, tint] of bands) {
			const to = from + share / whole;
			// (It bulges a little over the rail, and hangs straight from there.)
			const at = (t: number, off: number): V => [
				x + off * (wide / 2) * (1 - 0.04 * t),
				y + 0.025 - long * t,
				z + side * (0.03 + 0.05 * Math.sqrt(t)),
			];
			const four = [at(to, -1), at(to, 1), at(from, 1), at(from, -1)] as const;
			const of: Of = { stuff: "plaster", tint, seed };
			quad(out, f, side > 0 ? four : flipped(four), of);
			quad(out, f, side > 0 ? flipped(four) : four, of);
			from = to;
		}
	}
	quad(
		out,
		f,
		[
			[x - wide / 2, y + 0.026, z + 0.03],
			[x + wide / 2, y + 0.026, z + 0.03],
			[x + wide / 2, y + 0.026, z - 0.03],
			[x - wide / 2, y + 0.026, z - 0.03],
		],
		{ stuff: "plaster", tint: bands[0]![1], seed },
	);
}
const flipped = ([a, b, c, d]: readonly [V, V, V, V]) => [b, a, d, c] as const;
/** The bands of a blanket: a ground, and stripes on it that are the same from either end. */
function woven(chance: Chance): (readonly [number, Rgb])[] {
	const ground = pick(dyes, chance);
	const [one, two] = [pick(dyes, chance), pick(dyes, chance)];
	const half = [
		[0.05, toned(ground, 0.7)],
		[0.14, ground],
		[0.05, one],
		[0.04, two],
		[0.05, one],
		[0.12, ground],
	] as const;
	return [...half, [0.09, two], ...half.toReversed()];
}
/** A rail on two trestles. */
function rail(out: Built, f: Frame, half: number, high: number, of: Of) {
	for (const x of [-half, half])
		for (const z of [-0.2, 0.2])
			bar(out, f, [x, 0, z], [x, high, 0], 0.05, 0.05, of, [1, 0, 0]);
	rod(out, f, [-half - 0.06, high, 0], [half + 0.06, high, 0], 0.032, of, {
		caps: true,
	});
}
const legs = (
	out: Built,
	f: Frame,
	[half, deep]: readonly [number, number],
	high: number,
	of: Of,
) => {
	for (const x of [-half, half])
		for (const z of [-deep, deep])
			bar(out, f, [x, 0, z], [x, high, z], 0.045, 0.045, of, [0, 0, 1]);
};

/** Its seat low where one sits and high before and behind, its skirts down to either side; its front to -x, over a rail at y = 0. */
function saddle(out: Built, f: Frame, skin: Of) {
	// From its middle down one side: how far out, how much lower, and from where to where along x.
	const ribs = [
		[0, 0, -0.24, 0.25],
		[0.08, -0.012, -0.22, 0.25],
		[0.135, -0.06, -0.2, 0.22],
		[0.16, -0.17, -0.19, 0.19],
		[0.185, -0.34, -0.15, 0.13],
		[0.19, -0.39, -0.08, 0.06],
	] as const;
	const parts = 7;
	const at = (rib: number, k: number, side: number): V => {
		const [z, down, from, to] = ribs[rib]!;
		const t = k / parts;
		// (Only its seat rises to its ends: more behind, where it holds one.)
		const seat = Math.max(0, 1 - rib / 3);
		const rise =
			t < 0.45
				? ((0.45 - t) / 0.45) ** 2 * 0.13
				: ((t - 0.45) / 0.55) ** 2 * 0.16;
		return [from + (to - from) * t, 0.075 + down + rise * seat, side * z];
	};
	for (const side of [-1, 1]) {
		for (let rib = 1; rib < ribs.length; rib++)
			for (let k = 0; k < parts; k++) {
				const four = [
					at(rib, k, side),
					at(rib, k + 1, side),
					at(rib - 1, k + 1, side),
					at(rib - 1, k, side),
				] as const;
				const of = rib > 2 ? { ...skin, tint: toned(skin.tint, 0.86) } : skin;
				quad(out, f, side > 0 ? four : flipped(four), of);
				quad(out, f, side > 0 ? flipped(four) : four, of);
			}
		bar(
			out,
			f,
			[-0.03, -0.1, side * 0.185],
			[-0.03, -0.44, side * 0.2],
			0.045,
			0.012,
			{
				...skin,
				tint: toned(skin.tint, 0.7),
			},
			[0, 0, 1],
		);
		ring(out, f, [-0.03, -0.49, side * 0.2], [0, 0, 1], 0.055, 0.012, WOOD, {
			sides: 7,
		});
	}
	rod(out, f, [-0.22, 0.17, 0], [-0.25, 0.27, 0], 0.02, skin, { sides: 6 });
	lid(out, f, [-0.25, 0.275, 0], 0.034, skin, 8);
}

/** A row of one sort of goods from `-half` to `half`. */
const rows: readonly ((
	out: Built,
	f: Frame,
	half: number,
	y: number,
	z: number,
	chance: Chance,
) => void)[] = [
	(out, f, half, y, z, chance) => {
		for (let x = -half + 0.07; x < half - 0.05; x += 0.15)
			bolt(
				out,
				f,
				[x, y, z],
				0.2 + 0.05 * chance(),
				0.05 + 0.014 * chance(),
				toned(pick(dyes, chance), 0.9 + 0.25 * chance()),
			);
	},
	(out, f, half, y, z, chance) => {
		for (let x = -half + 0.2; x < half - 0.12; x += 0.36)
			hat(
				out,
				f,
				[x, y, z],
				pick(
					[
						[0.3, 0.23, 0.17],
						[0.52, 0.43, 0.31],
						[0.21, 0.2, 0.19],
						[0.62, 0.55, 0.42],
					] as const,
					chance,
				),
				0.165,
			);
	},
	(out, f, half, y, z, chance) => {
		for (let x = -half + 0.14; x < half - 0.1; x += 0.27)
			boots(out, f, [x, y, z], toned(LEATHER.tint, 0.75 + 0.6 * chance()));
	},
	(out, f, half, y, z, chance) => {
		for (let x = -half + 0.09; x < half - 0.05; x += 0.172)
			tin(out, f, [x, y, z], chance, 0.17);
	},
	(out, f, half, y, z, chance) => {
		// Jugs of stoneware, brown at the neck.
		for (let x = -half + 0.12; x < half - 0.08; x += 0.265) {
			const by = 0.85 + 0.25 * chance();
			for (const [tint, from] of [
				[
					[0.58, 0.53, 0.44],
					[
						[0.075, 0],
						[0.09, 0.08],
						[0.088, 0.17],
					],
				],
				[
					[0.34, 0.24, 0.17],
					[
						[0.088, 0.17],
						[0.03, 0.23],
						[0.036, 0.27],
						[0.001, 0.27],
					],
				],
			] as const)
				lathe(
					out,
					f,
					[x, y, z],
					from.map(([r, h]) => [r * by, h * by] as const),
					{ stuff: "paint", tint, seed: 5 },
					8,
				);
		}
	},
	(out, f, half, y, z, chance) => {
		for (let x = -half + 0.14; x < half - 0.08; x += 0.26 + 0.05 * chance())
			oilLamp(out, f, [x, y, z], true);
	},
];

export const stands: Record<StandKind, Make> = {
	tiers(out, f, chance, tone) {
		const wood: Of = { ...WOOD, tint: toned([0.46, 0.36, 0.26], tone) };
		const half = 0.73;
		const sorts = [...rows];
		for (let k = 0; k < 3; k++) {
			const [y, z] = [0.3 + 0.27 * k, 0.21 - 0.21 * k];
			for (const x of [-half + 0.02, half - 0.02])
				board(
					out,
					f,
					[x - 0.018, 0, z - 0.105],
					[x + 0.018, y - 0.03, z + 0.105],
					{ ...wood, seed: 40 + k },
				);
			board(out, f, [-half, y - 0.03, z - 0.12], [half, y, z + 0.115], {
				...wood,
				seed: 60 + k * 9,
			});
			// (Seen from before, each stands on a board.)
			board(
				out,
				f,
				[-half + 0.04, y - 0.2, z + 0.075],
				[half - 0.04, y - 0.03, z + 0.09],
				{ ...wood, seed: 80 + k * 5 },
				{ but: "b" },
			);
			// (No two rows are of one sort.)
			const [sort] = sorts.splice(Math.floor(chance() * sorts.length), 1);
			sort!(out, f, half - 0.03, y, z, chance);
		}
	},
	blankets(out, f, chance, tone) {
		rail(out, f, 0.66, 1.02, { ...WOOD, tint: toned(WOOD.tint, tone) });
		for (const [k, x] of [-0.42, 0.02, 0.45].entries())
			hangs(
				out,
				f,
				[x, 1.05, 0],
				0.37 + 0.05 * chance(),
				0.6 + 0.22 * chance(),
				woven(chance),
				70 + k * 11,
			);
	},
	kegs(out, f, _, tone) {
		const wood: Of = { ...WOOD, tint: toned([0.42, 0.33, 0.24], tone) };
		for (const z of [-0.17, 0.17]) {
			board(out, f, [-0.66, 0.1, z - 0.035], [0.66, 0.17, z + 0.035], wood);
			for (const x of [-0.6, 0.6])
				board(
					out,
					f,
					[x - 0.035, 0, z - 0.03],
					[x + 0.035, 0.1, z + 0.03],
					wood,
				);
		}
		for (const [k, [x, y]] of (
			[
				[-0.42, 0.355],
				[0, 0.355],
				[0.42, 0.355],
				[-0.21, 0.715],
				[0.21, 0.715],
			] as const
		).entries()) {
			const own = laid(f, [x, y, -0.27]);
			cask(
				out,
				own,
				0.6,
				{
					stuff: "old-wood",
					tint: toned([0.45, 0.35, 0.26], tone * (0.92 + 0.05 * (k % 4))),
					seed: (k * 47) % 256,
				},
				10,
			);
			rod(out, f, [x, y - 0.1, 0.24], [x, y - 0.1, 0.32], 0.014, BRASS, {
				sides: 5,
				caps: true,
			});
			rod(out, f, [x, y - 0.14, 0.305], [x, y - 0.05, 0.305], 0.01, BRASS, {
				sides: 4,
			});
		}
	},
	washstand(out, f, chance, tone) {
		const wood: Of = { ...WOOD, tint: toned([0.44, 0.34, 0.25], tone) };
		legs(out, f, [0.4, 0.17], 0.76, wood);
		board(out, f, [-0.46, 0.76, -0.22], [0.46, 0.79, 0.22], wood);
		board(out, f, [-0.42, 0.2, -0.18], [0.42, 0.22, 0.18], wood);
		const white: Of = { stuff: "paint", tint: [0.68, 0.66, 0.6], seed: 4 };
		lathe(
			out,
			f,
			[-0.14, 0.79, 0.01],
			[
				[0.07, 0],
				[0.17, 0.08],
				[0.185, 0.085],
				[0.155, 0.08],
				[0.06, 0.02],
				[0.001, 0.02],
			],
			white,
			12,
		);
		lathe(
			out,
			f,
			[0.22, 0.79, -0.04],
			[
				[0.06, 0],
				[0.085, 0.09],
				[0.045, 0.2],
				[0.065, 0.27],
				[0.05, 0.265],
				[0.001, 0.2],
			],
			white,
			10,
		);
		bucket(out, f, [0.16, 0.22, 0], { ...WOOD, tint: wood.tint }, 0.14);
		// Towels over a line of its own, at its side.
		for (const x of [-0.52, 0.52])
			bar(out, f, [x, 0, -0.18], [x, 1.08, -0.18], 0.035, 0.035, wood);
		rod(out, f, [-0.53, 1.06, -0.18], [0.53, 1.06, -0.18], 0.012, WOOD, {
			sides: 5,
		});
		for (const x of [-0.33, 0.02, 0.36])
			hangs(
				out,
				f,
				[x, 1.05, -0.18],
				0.24,
				0.2 + 0.1 * chance(),
				[
					[0.7, [0.68, 0.65, 0.57]],
					[0.08, pick(dyes, chance)],
					[0.12, [0.68, 0.65, 0.57]],
				],
				30,
			);
	},
	luggage(out, f, chance, tone) {
		const skins: readonly Rgb[] = [
			[0.325, 0.25, 0.201],
			[0.271, 0.278, 0.259],
			[0.416, 0.348, 0.273],
		];
		const first = Math.floor(chance() * 3);
		for (const [k, [x, y, turn, wide, high, deep]] of (
			[
				[-0.32, 0, 0.04, 0.72, 0.42, 0.46],
				[-0.36, 0.42, -0.12, 0.56, 0.2, 0.38],
				[0.34, 0, 0.16, 0.44, 0.34, 0.24],
			] as const
		).entries()) {
			const of: Of = {
				...LEATHER,
				tint: toned(skins[(first + k) % 3]!, tone),
				seed: 13 + k,
			};
			const own = within(f, [x, y, 0], turn);
			box(out, own, [0, 0, 0], [wide, high, deep], of);
			// Straps right round it, a lock, and a handle to take it by.
			for (const side of [-1, 1])
				box(
					out,
					own,
					[side * wide * 0.3, 0, 0],
					[0.045, high + 0.008, deep + 0.016],
					{ ...LEATHER, tint: toned(of.tint, 0.6) },
				);
			box(out, own, [0, high * 0.6, deep / 2], [0.05, 0.06, 0.024], BRASS, "b");
			ring(
				out,
				own,
				[0, high, 0],
				[0, 0, 1],
				0.06,
				0.011,
				{ ...LEATHER, tint: toned(of.tint, 0.55) },
				{ sides: 6, from: 0, to: Math.PI },
			);
		}
		// A box for a hat.
		const paper = pick(dyes, chance);
		for (const [r, from, to, by] of [
			[0.16, 0.34, 0.5, 1],
			[0.168, 0.49, 0.54, 0.75],
		] as const)
			lathe(
				out,
				f,
				[0.36, 0, 0],
				[
					[r, from],
					[r, to],
					[0.001, to],
				],
				{ stuff: "plaster", tint: toned(paper, by), seed: 9 },
				12,
			);
	},
	notices(out, f, chance, tone) {
		const wood: Of = { ...WOOD, tint: toned([0.42, 0.34, 0.26], tone) };
		for (const x of [-0.44, 0.44]) {
			board(out, f, [x - 0.04, 0, -0.04], [x + 0.04, 1.62, 0.03], wood);
			bar(out, f, [x, 0.03, -0.17], [x, 0.03, 0.17], 0.06, 0.06, wood);
		}
		board(
			out,
			f,
			[-0.42, 0.72, -0.02],
			[0.42, 1.52, 0.01],
			{ ...wood, stuff: "old-boards" },
			{ laid: true },
		);
		for (const side of [-1, 1])
			bar(
				out,
				f,
				[-0.5, 1.68, side * 0.075],
				[0.5, 1.68, side * 0.075],
				0.19,
				0.02,
				wood,
				[0, 0.72, side * 0.7],
			);
		for (const [x, y] of [
			[-0.26, 1.12],
			[0.02, 1.16],
			[0.28, 1.1],
			[-0.2, 0.76],
			[0.16, 0.77],
		] as const) {
			const [wide, high] = [0.21 + 0.05 * chance(), 0.27 + 0.06 * chance()];
			const own = within(f, [x + 0.02 * (chance() - 0.5), y, 0.012]);
			board(
				out,
				own,
				[-wide / 2, 0, 0],
				[wide / 2, high, 0.005],
				{
					...PAPER,
					tint: pick(
						[PAPER.tint, [0.66, 0.55, 0.38], [0.6, 0.58, 0.5]] as const,
						chance,
					),
				},
				{ but: "b" },
			);
			lines(
				out,
				own,
				[-wide * 0.37, wide * 0.37],
				high - 0.03,
				0.0075,
				[0.035, 0.01, 0.01, chance() < 0.5 ? 0.06 : 0.01, 0.01, 0.01],
				{ stuff: "paint", tint: [0.3, 0.24, 0.19], seed: 5 },
			);
		}
	},
	anvil(out, f, chance, tone) {
		const own = within(f, [-0.42, 0, 0], 0.2 * (chance() - 0.5));
		staves(
			out,
			own,
			[0, 0, 0],
			[
				[0.24, 0],
				[0.22, 0.48],
				[0.001, 0.48],
			],
			{ ...WOOD, tint: toned([0.38, 0.3, 0.22], tone) },
			11,
		);
		const iron: Of = { ...IRON, tint: [0.22, 0.215, 0.21] };
		box(out, own, [0, 0.48, 0], [0.3, 0.06, 0.2], iron);
		box(out, own, [0, 0.54, 0], [0.15, 0.09, 0.12], iron);
		box(out, own, [0.02, 0.63, 0], [0.36, 0.1, 0.13], iron, "");
		rod(out, own, [-0.16, 0.68, 0], [-0.29, 0.7, 0], 0.045, iron, {
			sides: 7,
			caps: true,
		});
		rod(out, own, [0.05, 0.75, 0.02], [0.3, 0.745, 0.07], 0.014, WOOD, {
			sides: 5,
			caps: true,
		});
		box(out, own, [0.05, 0.73, 0.02], [0.05, 0.05, 0.13], iron, "");
		// Shoes on a rail, in the sizes that horses have.
		for (const x of [0.02, 0.66])
			bar(out, f, [x, 0, -0.14], [x, 1.08, -0.14], 0.05, 0.05, WOOD);
		for (const y of [0.62, 1.02]) {
			rod(out, f, [0, y, -0.14], [0.68, y, -0.14], 0.016, IRON, { sides: 5 });
			for (let x = 0.09; x < 0.64; x += 0.125)
				ring(
					out,
					f,
					[x, y - 0.07, -0.11],
					[0.25 * (chance() - 0.5), 0, 1],
					0.055 + 0.01 * chance(),
					0.012,
					{ stuff: "rusty", tint: [0.33, 0.29, 0.26], seed: 30 },
					{ sides: 7, from: -0.35, to: Math.PI + 0.35 },
				);
		}
	},
	saddles(out, f, chance, tone) {
		rail(out, f, 0.68, 0.92, { ...WOOD, tint: toned(WOOD.tint, tone) });
		for (const [k, x] of [-0.36, 0.36].entries()) {
			hangs(
				out,
				f,
				[x, 0.95, 0],
				0.5,
				0.36 + 0.08 * chance(),
				woven(chance),
				90 + k,
			);
			saddle(out, within(f, [x, 0.95, 0]), {
				...LEATHER,
				tint: toned(LEATHER.tint, 1.05 + 0.35 * chance()),
			});
		}
	},
	flowers(out, f, chance, tone) {
		const wood: Of = {
			stuff: "old-paint",
			tint: toned([0.36, 0.391, 0.348], tone),
			seed: 90,
		};
		legs(out, f, [0.4, 0.1], 0.24, wood);
		box(out, f, [0, 0.22, 0], [0.98, 0.24, 0.3], wood, "");
		const tint = pick(
			[
				[0.473, 0.275, 0.25],
				[0.64, 0.58, 0.46],
				[0.545, 0.433, 0.321],
			] as const,
			chance,
		);
		for (let k = 0; k < 26; k++) {
			const [x, z] = [0.88 * (chance() - 0.5), 0.2 * (chance() - 0.5)];
			const top: V = [
				x + 0.16 * (chance() - 0.5),
				0.58 + 0.16 * chance(),
				z + 0.14 * (chance() - 0.5),
			];
			const leaf: Of = {
				stuff: "leaves",
				tint: toned([0.33, 0.39, 0.26], 0.8 + 0.4 * chance()),
				seed: 40,
			};
			bar(out, f, [x, 0.44, z], top, 0.07, 0.014, leaf, [chance() - 0.5, 0, 1]);
			if (k % 2) continue;
			lathe(
				out,
				f,
				add(top, [0, -0.02, 0]),
				[
					[0.02, 0],
					[0.046, 0.03],
					[0.001, 0.06],
				],
				{ stuff: "paint", tint: toned(tint, 0.85 + 0.3 * chance()), seed: 3 },
				6,
			);
		}
		// (Now and then a can to water them with.)
		if (chance() < 0.5) bucket(out, f, [0.3, 0, 0.06], TIN, 0.11);
	},
};
