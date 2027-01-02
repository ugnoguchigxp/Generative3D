/** What makes the city a place where somebody is: gods of bronze on their bases, cloths and garlands, vessels, lamps and gifts. Much of it is the Greek town's (../greek-town). */
import {
	dishes,
	fabric,
	flax,
	hanging,
	indigo,
	jar,
	lamp,
	madder,
	myrtle,
	saffron,
	sling,
} from "../greek-town/craft";
import { statue, votiveAltar } from "../greek-town/dedications";
import { household, type Household } from "../greek-town/domestic";
import type { GreekTown } from "../greek-town/plan";
import { workshop, red } from "../greek-town/build";
import {
	bar,
	board,
	type Frame,
	frame,
	type Of,
	type P,
	point,
	quad,
	turned,
	within,
} from "../house/pieces";
import { rounded, swept } from "../house/swept";
import type { V } from "../vector";
import {
	bronze,
	burns,
	type FigureName,
	gilt,
	marble,
	metal,
	pale,
	slabs,
	smoothStone,
	stands,
	timber,
	type Yard,
} from "./yard";
import { embers } from "./furnish";
import { drawn, flat, lent, strip, stripAbout } from "./paint";

/** Something of the Greek town's that is a model of its own. */
export function figure(
	{ puts }: Yard,
	name: FigureName,
	f: Frame,
	[x, y, z]: V,
	size = 1,
	turn = 0,
) {
	puts.figures.push({
		name,
		at: point(f, [x, y, z]),
		turn: Math.atan2(f.z[0], f.z[2]) + turn,
		size,
	});
}
/** A painted altar with scrolls at its ends, `size` times as large as the town's (3.7 m long); `fire`: one burns on it. */
export function altar(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	size: number,
	fire = false,
) {
	const own = within(f, [x, 0, z]);
	const [half, depth, top] = [1.86, 1.12, 1.37 * size];
	const made = workshop();
	votiveAltar(made, { place: frame([0, 0, 0]), half, depth });
	lent(yard, own, size, (shape) => void Object.assign(shape, made.shape));
	if (fire) {
		board(
			yard.out,
			own,
			[-0.9 * size, top - 0.02, -0.5 * size],
			[0.9 * size, top + 0.05, 0.5 * size],
			embers,
			{ but: "d" },
		);
		burns(yard, own, [0, top + 0.04, 0], 0.8);
	}
	stands(yard, own, [0, 0], [half * size, depth * size]);
}
type Sites = GreekTown["monuments"];
type God = Exclude<keyof Sites, "altar">;
/** A god of bronze on a painted base, looking along +z. */
export function god(
	yard: Yard,
	name: God,
	f: Frame,
	[x, z]: P,
	size: number,
	turn = 0,
) {
	const own = within(f, [x, 0, z], turn);
	const half = 0.98;
	const made = workshop();
	const site = {
		place: frame([0, 0, 0]),
		half,
		depth: half,
		model: "athena" as const,
	};
	const sites: Sites = {
		zeus: site,
		athena: site,
		poseidon: site,
		apollo: site,
		ares: site,
		nike: site,
		heracles: site,
		orator: site,
		altar: site,
	};
	statue(made, sites, name);
	lent(yard, own, size, (shape) => void Object.assign(shape, made.shape));
	for (const it of made.props)
		figure(
			yard,
			it.name,
			own,
			[it.x * size, it.y * size, it.z * size],
			size,
			it.turn,
		);
	stands(yard, own, [0, 0], [half * size, half * size]);
}

const cloths = { flax, madder, indigo, saffron, myrtle } as const;
export type Cloth = keyof typeof cloths;
/** (Dyed as those of the town are, and paler: they hang in the sun.) */
const dyed = (cloth: Cloth): Of => {
	const { stuff, tint } = cloths[cloth];
	const grey = (tint[0] + tint[1] + tint[2]) / 3;
	return {
		stuff,
		tint: tint.map(
			(c) => 0.02 + 0.6 * c + 0.38 * grey,
		) as unknown as Of["tint"],
	};
};
/** A cloth that hangs from a rod, its middle there, its upper edge at y. */
export function drape(
	yard: Yard,
	f: Frame,
	[x, y, z]: V,
	[wide, long]: P,
	cloth: Cloth,
	pattern: 1 | 2 | 3,
) {
	const { out, detail } = yard;
	const at = within(f, [x, y - long, z]);
	if (detail) hanging(out, at, dyed(cloth), wide, long, pattern);
	else
		for (const turn of [0, Math.PI])
			strip(
				{ out },
				within(at, [0, 0, 0], turn),
				[-wide / 2, wide / 2],
				[0, long],
				0.01,
				{ ...dyed(cloth), stuff: "cloth", seed: 0 },
			);
	const rod = gilt(yard, 0.3, metal(bronze));
	bar(
		out,
		f,
		[x - wide / 2 - 0.14, y + 0.03, z],
		[x + wide / 2 + 0.14, y + 0.03, z],
		0.05,
		0.05,
		rod,
	);
	if (detail)
		for (const s of [1, -1])
			turned(
				out,
				within(f, [x + s * (wide / 2 + 0.16), y - 0.03, z]),
				[0, 0, 0],
				[
					[0.01, 0],
					[0.05, 0.03],
					[0.05, 0.08],
					[0.01, 0.13],
				],
				rod,
				8,
			);
}
/** A cloth let down between two columns and drawn to one side, or both. */
export function curtain(
	yard: Yard,
	f: Frame,
	[x0, x1]: P,
	y: number,
	z: number,
	long: number,
	cloth: Cloth,
) {
	const wide = x1 - x0;
	if (!yard.detail) return;
	for (const s of [1, -1])
		fabric(
			yard.out,
			within(f, [(x0 + x1) / 2, y, z]),
			dyed(cloth),
			2,
			(u, v): V => {
				// Tied back at a third of its height: from there up it opens to the middle, below it hangs straight.
				const t = 1 - v;
				const drawn_ =
					t < 0.62
						? 0.5 - 0.37 * Math.sin((t / 0.62) * 1.571)
						: 0.13 + 0.07 * (t - 0.62);
				const fold = Math.sin(u * 31 + 2 * t) * 0.055 + Math.sin(u * 13) * 0.03;
				return [
					s * wide * (0.5 - u * drawn_),
					-t * long,
					fold * (0.4 + 0.9 * t),
				];
			},
			26,
			12,
		);
	bar(
		yard.out,
		f,
		[x0, y + 0.02, z],
		[x1, y + 0.02, z],
		0.055,
		0.055,
		gilt(yard, 0.3, metal(bronze)),
	);
}
/** Leaves on a cord that hangs from one place to another. */
export function garland(
	yard: Yard,
	f: Frame,
	a: V,
	b: V,
	sag: number,
	{ ribbon = true, thick = 0.1 } = {},
) {
	const { out, detail, chance } = yard;
	if (!detail) return;
	const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
	const many = Math.max(6, Math.round(long / 0.09));
	const line = Array.from({ length: 13 }, (_, k): V => {
		const t = k / 12;
		return [
			a[0] + (b[0] - a[0]) * t,
			a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
			a[2] + (b[2] - a[2]) * t,
		];
	});
	swept(
		out,
		f,
		line,
		rounded(thick * 0.8, 5),
		{ stuff: "leaves", tint: [0.24, 0.29, 0.17], seed: 2 },
		{ smooth: true },
	);
	const turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
	for (let k = 0; k <= many; k++) {
		const t = k / many;
		const at: V = [
			a[0] + (b[0] - a[0]) * t,
			a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
			a[2] + (b[2] - a[2]) * t,
		];
		for (let n = 0; n < 4; n++) {
			const [p, q, r] = [chance(), chance(), chance()];
			const spin = (n + p) * 1.571;
			const own = within(f, at, turn);
			const size = thick * (1.1 + 0.8 * q);
			const [c, s] = [Math.cos(spin), Math.sin(spin)];
			// (A leaf lies along the cord and stands off it.)
			const tip: V = [size * 0.9, c * size * 0.8, s * size * 0.8];
			const side: V = [-0.1 * size, -s * size * 0.32, c * size * 0.32];
			const foot: V = [0, c * thick * 0.3, s * thick * 0.3];
			const mid: V = [size * 0.45, c * size * 0.62, s * size * 0.62];
			const leaf: Of = {
				stuff: "leaves",
				tint: [0.25 + 0.09 * r, 0.31 + 0.08 * q, 0.18],
				seed: 2,
			};
			const [l, m]: [V, V] = [
				[mid[0] + side[0], mid[1] + side[1], mid[2] + side[2]],
				[mid[0] - side[0], mid[1] - side[1], mid[2] - side[2]],
			];
			quad(out, own, [foot, m, tip, l], leaf);
			quad(out, own, [foot, l, tip, m], leaf);
		}
		if (k % 5 === 2)
			turned(
				out,
				within(f, at),
				[0, -0.02, thick * 0.55],
				[
					[0.01, 0],
					[0.032, 0.02],
					[0.03, 0.05],
					[0.01, 0.065],
				],
				{
					stuff: "clay",
					tint: k % 10 === 2 ? [0.62, 0.5, 0.27] : [0.55, 0.31, 0.26],
				},
				6,
			);
	}
	if (!ribbon) return;
	for (const at of [a, b])
		for (const s of [1, -1]) {
			const down = 0.42 + 0.14 * chance();
			quad(
				out,
				f,
				[
					[at[0] + s * 0.05 - 0.035, at[1] - down, at[2] + 0.05],
					[at[0] + s * 0.05 + 0.035, at[1] - down, at[2] + 0.05],
					[at[0] + 0.03, at[1], at[2] + 0.04],
					[at[0] - 0.03, at[1], at[2] + 0.04],
				],
				dyed("madder"),
			);
			quad(
				out,
				f,
				[
					[at[0] + s * 0.05 + 0.035, at[1] - down, at[2] + 0.049],
					[at[0] + s * 0.05 - 0.035, at[1] - down, at[2] + 0.049],
					[at[0] - 0.03, at[1], at[2] + 0.039],
					[at[0] + 0.03, at[1], at[2] + 0.039],
				],
				dyed("madder"),
			);
		}
}
/** Lamps that hang on chains under a ceiling: they are lit by night. */
export function lampOn(
	yard: Yard,
	f: Frame,
	[x, y, z]: V,
	down: number,
	reach = 7,
) {
	const own = within(f, [x, y - down, z]);
	if (yard.detail) sling(yard.out, own);
	if (down > 1.19)
		bar(
			yard.out,
			f,
			[x, y - down + 1.17, z],
			[x, y, z],
			0.014,
			0.014,
			metal(bronze),
		);
	yard.puts.lamps.push({ at: point(own, [0, 0.12, 0]), reach, always: false });
}
/** Jars, bowls and a basket, as somebody has put them down: `z` before a wall. */
export function vessels(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	{ size = 1, many = 3 } = {},
) {
	const { out, chance, detail } = yard;
	if (!detail) return;
	const spots: P[] = [
		[0, 0],
		[0.62, 0.14],
		[-0.56, 0.2],
		[0.24, 0.52],
		[-0.3, 0.66],
	];
	for (const [k, [dx, dz]] of spots.slice(0, many).entries()) {
		const at: V = [x + dx * size, 0, z + dz * size];
		const pick = (k + yard.own) % 4;
		const turn = chance() * 6.3;
		if (pick === 0) figure(yard, "hydria", f, at, size * 1.15, turn);
		else if (pick === 3) figure(yard, "basket", f, at, size, turn);
		else
			jar(
				out,
				within(f, at, turn),
				(0.62 + 0.34 * chance()) * size,
				1 + ((k + yard.own) % 3),
				pick === 2,
			);
	}
	stands(yard, f, [x, z + 0.2 * size], [0.75 * size, 0.45 * size]);
}
/** A table of stone with what has been brought: bowls, a jar, fruit, cakes, a lamp. */
export function gifts(yard: Yard, f: Frame, [x, z]: P, long = 1.9) {
	const { out, detail, chance } = yard;
	const own = within(f, [x, 0, z]);
	const stone = smoothStone(marble);
	const [half, high] = [long / 2, 0.82];
	board(out, own, [-half, high - 0.09, -0.36], [half, high, 0.36], stone);
	for (const s of [1, -1]) {
		board(
			out,
			own,
			[s * half * 0.72 - 0.09, 0, -0.27],
			[s * half * 0.72 + 0.09, high - 0.09, 0.27],
			stone,
			{ but: "td" },
		);
		board(
			out,
			own,
			[s * half * 0.72 - 0.13, 0, -0.31],
			[s * half * 0.72 + 0.13, 0.08, 0.31],
			stone,
			{ but: "d" },
		);
	}
	strip(
		yard,
		own,
		[-half + 0.02, half - 0.02],
		[high - 0.08, high - 0.01],
		0.366,
		drawn("wave", "gold", yard.dyes.main),
	);
	stands(yard, own, [0, 0], [half, 0.36]);
	if (!detail) return;
	const on = within(own, [0, high, 0]);
	// A runner of cloth over it, that hangs down before.
	for (const turn of [0, Math.PI])
		strip(
			{ out },
			within(on, [0, -0.3, 0], turn),
			[-0.34, 0.34],
			[0, 0.31],
			0.372,
			{ ...dyed("madder"), seed: 0 },
		);
	board(out, on, [-0.34, 0, -0.37], [0.34, 0.008, 0.37], dyed("madder"), {
		but: "d",
	});
	jar(out, within(on, [-half * 0.72, 0, -0.08]), 0.46, 2);
	dishes(out, within(on, [half * 0.34, 0, 0.12]), 1, 0.19, metal(bronze));
	dishes(out, within(on, [half * 0.72, 0, -0.06]), 3, 0.13);
	lamp(out, within(on, [-half * 0.36, 0, 0.16], 0.7));
	for (let k = 0; k < 9; k++) {
		const [a, r] = [k * 2.4, 0.025 + 0.034 * Math.sqrt(k)];
		const size = 0.036 + 0.014 * chance();
		turned(
			out,
			within(on, [
				half * 0.34 + r * Math.sin(a),
				0.085 + (k < 4 ? 0.045 : 0),
				0.12 + r * Math.cos(a),
			]),
			[0, 0, 0],
			[
				[0.004, 0],
				[size * 0.8, size * 0.35],
				[size, size],
				[size * 0.7, size * 1.7],
				[0.004, size * 1.85],
			],
			{
				stuff: "clay",
				tint: k % 3 ? [0.56, 0.3, 0.24] : [0.6, 0.5, 0.25],
				seed: 3,
			},
			9,
		);
	}
	for (let k = 0; k < 3; k++)
		turned(
			out,
			within(on, [-0.08 + k * 0.15, 0.008, -0.16 + 0.05 * (k % 2)]),
			[0, 0, 0],
			[
				[0.066, 0],
				[0.074, 0.022],
				[0.05, 0.045],
				[0.004, 0.05],
			],
			{ stuff: "earth", tint: [0.6, 0.45, 0.29] },
			12,
		);
}
/** The town's own furniture, in this house's colours. */
export function furniture(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	piece: Household,
	turn = 0,
) {
	if (yard.detail)
		lent(yard, within(f, [x, 0, z], turn), 1, (shape, own) =>
			household(shape, own, piece, red),
		);
	stands(yard, within(f, [x, 0, z], turn), [0, 0.25], [0.85, 0.35]);
}
/** A border of pattern in a floor, and panels of coloured marble within it. */
export function inlaidFloor(
	yard: Yard,
	f: Frame,
	x: P,
	z: P,
	{ border = 0.62, panels = true, y = 0.004, ink = "dark" as const } = {},
) {
	if (panels)
		board(
			yard.out,
			f,
			[x[0], y - 0.02, z[0]],
			[x[1], y, z[1]],
			slabs(marble, 240),
			{ but: "dfblr" },
		);
	stripAbout(yard, f, x, z, border, drawn("key", ink, pale), y + 0.003);
	stripAbout(
		yard,
		f,
		[x[0] + border * 1.15, x[1] - border * 1.15],
		[z[0] + border * 1.15, z[1] - border * 1.15],
		border * 0.4,
		drawn("wave", "grey", marble),
		y + 0.003,
	);
}
/** A pole with a cloth on it that moves in no wind: they line the ways on a feast. */
export function standard(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	high: number,
	cloth: Cloth,
	pattern: 1 | 2 | 3,
) {
	const { out } = yard;
	const gold = gilt(yard, 0.2, metal(bronze));
	const own = within(f, [x, 0, z]);
	turned(
		out,
		own,
		[0, 0, 0],
		[
			[0.34, 0],
			[0.34, 0.12],
			[0.24, 0.16],
			[0.2, 0.42],
			[0.26, 0.46],
			[0.26, 0.54],
			[0.08, 0.56],
		],
		smoothStone(marble),
		16,
	);
	bar(out, own, [0, 0.5, 0], [0, high, 0], 0.075, 0.075, timber);
	turned(
		out,
		own,
		[0, high, 0],
		[
			[0.03, 0],
			[0.09, 0.05],
			[0.09, 0.13],
			[0.03, 0.18],
			[0.06, 0.26],
			[0.004, 0.52],
		],
		gold,
		10,
	);
	drape(yard, own, [0, high - 0.18, 0.09], [1.05, high * 0.5], cloth, pattern);
	stands(yard, own, [0, 0], [0.34, 0.34]);
}
/** What lies flat on a floor: a carpet that leads somewhere. */
export function carpet(
	yard: Yard,
	f: Frame,
	[x0, x1]: P,
	[z0, z1]: P,
	y = 0.012,
) {
	const { dyes, out } = yard;
	board(
		out,
		f,
		[x0, y - 0.01, z0],
		[x1, y, z1],
		{ stuff: "cloth", tint: dyes.main, seed: 0 },
		{ but: "dfblr" },
	);
	for (const [s, x] of [
		[1, x0],
		[-1, x1],
	] as const) {
		const side = flat(
			within(f, [x + s * 0.16, y + 0.003, (z0 + z1) / 2], (s * Math.PI) / 2),
		);
		strip(
			yard,
			side,
			[-(z1 - z0) / 2, (z1 - z0) / 2],
			[-0.16, 0.16],
			0,
			drawn("key", "gold", dyes.second),
		);
	}
}
