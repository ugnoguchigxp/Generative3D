/** What is sold and used along the water: jars, cloth, fish, fruit, bowls of dye and of bronze; and what hangs over them. */
import { bar, board, quad, toned, within } from "../house/pieces";
import { add, cross, scale, sub, unit, type V } from "../vector";
import {
	BRONZE,
	type Built,
	type Chance,
	cloth,
	corner_,
	cut,
	frame,
	type Frame,
	flat,
	glow,
	metal,
	type Of,
	type P,
	type Rgb,
	smooth,
	timber,
	turned,
	WHITE,
	WOOD,
} from "./kit";

export const trades = [
	"oil",
	"cloth",
	"fish",
	"fruit",
	"bronze",
	"dye",
] as const;
export type Trade = (typeof trades)[number];
/** The colours that a trade hangs out. */
export const colours: Record<Trade, Rgb> = {
	oil: [0.4, 0.43, 0.25],
	cloth: [0.2, 0.33, 0.45],
	fish: [0.22, 0.42, 0.42],
	fruit: [0.63, 0.39, 0.22],
	bronze: [0.54, 0.27, 0.21],
	dye: [0.44, 0.24, 0.4],
};
const CLAY: Rgb = [0.6, 0.41, 0.3];
const clay = (chance: Chance): Of => ({
	stuff: "earth",
	tint: toned(
		[CLAY, [0.66, 0.53, 0.4], [0.5, 0.33, 0.255]][
			Math.floor(chance() * 3)
		] as Rgb,
		0.9 + 0.2 * chance(),
	),
	seed: Math.floor(chance() * 256),
});

/** Something round and lumpy. */
export function ball(
	out: Built,
	f: Frame,
	at: V,
	r: number,
	of: Of,
	high = 1,
	sides = 6,
) {
	turned(
		out,
		f,
		at,
		[
			[0.001, -r * high],
			[r * 0.78, -r * high * 0.62],
			[r, 0],
			[r * 0.72, r * high * 0.66],
			[0.001, r * high],
		],
		of,
		sides,
	);
}
/** A jar with a pointed foot, two handles and a narrow neck, so high; `fine`: with its handles and more sides. */
export function jar(
	out: Built,
	f: Frame,
	at: V,
	h: number,
	of: Of,
	fine = true,
) {
	turned(
		out,
		f,
		at,
		(
			[
				[0.07, 0],
				[0.075, 0.03],
				[0.15, 0.2],
				[0.215, 0.44],
				[0.21, 0.58],
				[0.15, 0.7],
				[0.07, 0.77],
				[0.065, 0.92],
				[0.1, 0.96],
				[0.1, 1],
				[0.06, 1],
				[0.05, 0.9],
			] as P[]
		).map(([r, y]) => [r * h, y * h]),
		of,
		fine ? 10 : 6,
	);
	if (!fine) return;
	const [x, y, z] = at;
	for (const s of [-1, 1]) {
		const p = (r: number, up: number): V => [x + s * r * h, y + up * h, z];
		bar(out, f, p(0.07, 0.9), p(0.17, 0.87), 0.05 * h, 0.03 * h, of);
		bar(
			out,
			f,
			p(0.165, 0.88),
			p(0.17, 0.66),
			0.05 * h,
			0.03 * h,
			of,
			[1, 0, 0],
		);
	}
}
/** A wide bowl; `full`: of what. */
export function bowl(
	out: Built,
	f: Frame,
	at: V,
	r: number,
	of: Of,
	full?: Of,
	heap = 0.35,
) {
	turned(
		out,
		f,
		at,
		[
			[r * 0.42, 0],
			[r * 0.42, r * 0.1],
			[r * 0.82, r * 0.4],
			[r, r * 0.72],
			[r * 0.93, r * 0.74],
			[r * 0.8, r * 0.55],
		],
		of,
		10,
	);
	if (full)
		turned(
			out,
			f,
			add(at, [0, r * 0.55, 0]),
			[
				[r * 0.86, 0],
				[r * 0.5, r * heap * 0.7],
				[0.001, r * heap],
			],
			full,
			9,
		);
}
const wicker = (chance: Chance): Of => ({
	stuff: "straw",
	tint: toned([0.55, 0.44, 0.29], 0.85 + 0.3 * chance()),
	seed: Math.floor(chance() * 256),
});
export function basket(
	out: Built,
	f: Frame,
	at: V,
	r: number,
	chance: Chance,
	full: "fruit" | "fish" | "shells" | "bread" | "none",
) {
	const h = r * 0.95;
	const of = wicker(chance);
	turned(
		out,
		f,
		at,
		[
			[r * 0.78, 0],
			[r * 0.92, h * 0.5],
			[r, h],
			[r * 1.05, h],
			[r * 1.05, h * 1.08],
			[r * 0.94, h * 1.08],
			[r * 0.9, h * 0.75],
		],
		of,
		11,
	);
	if (full === "none") return;
	const tints: Rgb[] = {
		fruit: [
			[0.62, 0.36, 0.23],
			[0.58, 0.46, 0.24],
			[0.45, 0.25, 0.24],
			[0.42, 0.46, 0.26],
		],
		fish: [
			[0.5, 0.54, 0.56],
			[0.42, 0.47, 0.5],
		],
		shells: [
			[0.72, 0.65, 0.57],
			[0.66, 0.53, 0.49],
		],
		bread: [[0.58, 0.42, 0.26]],
	}[full] as unknown as Rgb[];
	const tint = tints[Math.floor(chance() * tints.length)]!;
	const size = r * (full === "bread" ? 0.42 : 0.29);
	for (let k = 0; k < 13; k++) {
		const [a, far] = [k * 2.4, r * 0.76 * Math.sqrt((k + 0.4) / 13)];
		const p: V = [
			at[0] + Math.cos(a) * far,
			at[1] + h * 1.02 + size * 0.5 * (1 - far / r),
			at[2] + Math.sin(a) * far,
		];
		const of: Of = {
			stuff: "plaster",
			tint: toned(tint, 0.82 + 0.36 * chance()),
			seed: k,
		};
		if (full === "fish") fish(out, f, p, r * 0.95, chance() * 6.3, of);
		else ball(out, f, p, size, of, full === "fruit" ? 0.95 : 0.6, 6);
	}
}
/** One fish that lies on its side, its head where it is turned to. */
export function fish(
	out: Built,
	f: Frame,
	at: V,
	long: number,
	turn: number,
	of: Of,
) {
	const own = within(f, at, turn);
	const line: P[] = [
		[-0.5, 0],
		[-0.3, -0.13],
		[0.05, -0.17],
		[0.3, -0.07],
		[0.5, -0.16],
		[0.44, 0],
		[0.5, 0.16],
		[0.3, 0.07],
		[0.05, 0.17],
		[-0.3, 0.13],
	].map(([x, z]) => [x! * long, z! * long]);
	const top = corner_(
		out,
		own,
		[-0.05 * long, 0.075 * long, 0],
		[0, 1, 0],
		of,
		[0, 0],
	);
	const rim = line.map(([x, z]) =>
		corner_(out, own, [x, 0, z], unit([x, 0.5 * long, z * 2]), of, [x, z]),
	);
	rim.forEach((a, k) => out.index.push(top, rim[(k + 1) % rim.length]!, a));
}
/** A length of cloth rolled up, its ends along x. */
export function roll(
	out: Built,
	f: Frame,
	at: V,
	long: number,
	r: number,
	of: Of,
) {
	const sides = 7;
	const on = (k: number, x: number): V => {
		const a = (k / sides) * Math.PI * 2;
		return [at[0] + x, at[1] + r + Math.cos(a) * r, at[2] + Math.sin(a) * r];
	};
	for (let k = 0; k < sides; k++)
		quad(
			out,
			f,
			[
				on(k + 1, -long / 2),
				on(k + 1, long / 2),
				on(k, long / 2),
				on(k, -long / 2),
			],
			of,
		);
	for (const s of [-1, 1]) {
		const own = Array.from({ length: sides }, (_, k) =>
			corner_(
				out,
				f,
				on(s > 0 ? k : sides - k, (s * long) / 2),
				[s, 0, 0],
				{ ...of, tint: toned(of.tint, 0.8) },
				[0, 0],
			),
		);
		for (let k = 1; k < sides - 1; k++)
			out.index.push(own[0]!, own[k]!, own[k + 1]!);
	}
}
/** A strip of cloth along a line of places, each `wide` along `side`; it has both its faces. */
export function strip(
	out: Built,
	f: Frame,
	line: readonly V[],
	side: V,
	of: Of,
	from: P = [0, 0],
) {
	let far = from[1];
	for (let k = 1; k < line.length; k++) {
		const [a, b] = [line[k - 1]!, line[k]!];
		const long = Math.hypot(...sub(b, a));
		const [n, w] = [unit(cross(side, sub(a, b))), Math.hypot(...side)];
		const half = scale(side, 0.5);
		const four = [sub(b, half), add(b, half), add(a, half), sub(a, half)];
		const grain: P[] = [
			[-w / 2, far - long],
			[w / 2, far - long],
			[w / 2, far],
			[-w / 2, far],
		];
		const own = four.map((p, i) => corner_(out, f, p, n, of, grain[i]!));
		out.index.push(own[0]!, own[1]!, own[2]!, own[0]!, own[2]!, own[3]!);
		far -= long;
	}
}
const marks: Record<Trade, number> = {
	oil: 2,
	cloth: 3,
	fish: 4,
	fruit: 5,
	bronze: 6,
	dye: 7,
};
/** A sign of cloth that hangs from an arm out of a wall (z = 0), so that who comes along the wall sees it. */
export function banner(
	out: Built,
	f: Frame,
	[x, y]: P,
	trade: Trade | "city",
	{ wide = 0.72, long = 1.7, off = 0.32 } = {},
) {
	const tint = trade === "city" ? ([0.3, 0.38, 0.42] as Rgb) : colours[trade];
	const of = cloth(tint, trade === "city" ? 8 : marks[trade]);
	const z = off + wide / 2;
	bar(out, f, [x, y, 0], [x, y, off + wide + 0.12], 0.05, 0.05, metal(BRONZE));
	bar(
		out,
		f,
		[x, y - 0.5, 0.02],
		[x, y - 0.02, 0.45],
		0.035,
		0.035,
		metal(BRONZE),
		[1, 0, 0],
	);
	ball(out, f, [x, y, off + wide + 0.14], 0.05, metal(BRONZE));
	const line: V[] = Array.from({ length: 7 }, (_, k) => {
		const t = k / 6;
		return [x + 0.045 * Math.sin(t * 4.2) * t, y - 0.04 - t * long, z];
	});
	strip(out, f, line, [0, 0, wide], of, [0, long * 0.42]);
	for (const [a, b] of [
		[0, 0.5],
		[0.5, 1],
	] as const) {
		const foot = line.at(-1)!;
		const at = (t: number, down: number): V => [
			foot[0],
			foot[1] - down,
			z - wide / 2 + wide * t,
		];
		const own = [at(a, 0), at((a + b) / 2, 0.16), at(b, 0)].map((p) =>
			corner_(out, f, p, [1, 0, 0], cloth(tint), [0, 9]),
		);
		out.index.push(own[0]!, own[1]!, own[2]!);
	}
}
/** An awning over so much of a wall (z = 0): two poles from the wall and two props under them, cloth over them, and its edge that hangs. */
export function awning(
	out: Built,
	f: Frame,
	[x, y]: P,
	wide: number,
	deep: number,
	tint: Rgb,
	chance: Chance,
	fine = true,
) {
	const drop = deep * (0.26 + 0.1 * chance());
	const at = (u: number, t: number): V => [
		x + u * wide,
		y - drop * t - 0.1 * Math.sin(Math.PI * t) * (1 - Math.abs(u) * 1.2),
		t * deep,
	];
	const of = cloth(tint, 1);
	const many = fine ? 4 : 2;
	for (let i = 0; i < 4; i++) {
		const [u, v] = [i / 4 - 0.5, (i + 1) / 4 - 0.5];
		for (let k = 0; k < many; k++) {
			const [s, t] = [k / many, (k + 1) / many];
			const four = [at(u, t), at(v, t), at(v, s), at(u, s)] as const;
			const n = unit(cross(sub(four[1], four[0]), sub(four[3], four[0])));
			const own = four.map((p, j) =>
				corner_(out, f, p, n, of, [
					[u, v, v, u][j]! * wide,
					[t, t, s, s][j]! * deep,
				]),
			);
			out.index.push(own[0]!, own[1]!, own[2]!, own[0]!, own[2]!, own[3]!);
		}
	}
	// The edge hangs in tongues.
	const tongues = Math.max(4, Math.round(wide / 0.36));
	for (let k = 0; k < tongues; k++) {
		const [u, v] = [k / tongues - 0.5, (k + 1) / tongues - 0.5];
		const [a, b] = [at(u, 1), at(v, 1)];
		const low = 0.15 + 0.03 * chance();
		const line: V[] = [
			a,
			add(a, [0.02, -low, 0.02]),
			add(scale(add(a, b), 0.5), [0, -low - 0.09, 0.03]),
			add(b, [-0.02, -low, 0.02]),
			b,
		];
		const own = line.map((p) =>
			corner_(out, f, p, [0, 0.2, 0.98], of, [p[0] - x, p[1]]),
		);
		for (let j = 1; j < 4; j++) out.index.push(own[0]!, own[j]!, own[j + 1]!);
	}
	for (const s of [-1, 1]) {
		const u = (s * (wide - 0.12)) / wide / 2;
		bar(
			out,
			f,
			add(at(u, 0), [0, -0.05, 0]),
			add(at(u, 1), [0, -0.05, 0.1]),
			0.075,
			0.075,
			timber,
		);
		bar(
			out,
			f,
			[x + u * wide, y - 1.05, 0.03],
			add(at(u, 0.72), [0, -0.09, 0]),
			0.06,
			0.06,
			timber,
			[1, 0, 0],
		);
	}
	const front = [at(-0.5, 1), at(0.5, 1)].map((p) => add(p, [0, -0.035, 0]));
	bar(
		out,
		f,
		add(front[0]!, [-0.12, 0, 0]),
		add(front[1]!, [0.12, 0, 0]),
		0.07,
		0.07,
		timber,
	);
}
/** Short cloths side by side across the top of a shop's opening (z = 0), each second one with the trade's sign: one goes in between them. */
export function curtain(
	out: Built,
	f: Frame,
	[x, y]: P,
	wide: number,
	trade: Trade,
	chance: Chance,
	z = 0.2,
) {
	const many = Math.max(3, Math.round(wide / 0.6)) | 1;
	const each = wide / many;
	bar(
		out,
		f,
		[x - wide / 2 - 0.08, y, z],
		[x + wide / 2 + 0.08, y, z],
		0.04,
		0.04,
		metal(BRONZE),
	);
	for (let k = 0; k < many; k++) {
		const at = x - wide / 2 + each * (k + 0.5);
		const long = 0.6 + 0.03 * chance();
		const sway = 0.05 * (chance() - 0.35);
		const line: V[] = [0, 0.4, 0.75, 1].map((t) => [
			at,
			y - 0.01 - long * t,
			z + sway * t * t,
		]);
		const own = toned(colours[trade], 0.94 + 0.12 * chance());
		strip(
			out,
			f,
			line,
			[each - 0.035, 0, 0],
			k % 2 ? cloth(own) : cloth(own, marks[trade]),
			[0, long * 0.52],
		);
	}
}
/** A lamp on an arm out of a wall (z = 0). */
export function bracket(out: Built, f: Frame, [x, y]: P, off = 0.42, r = 0.16) {
	bar(out, f, [x, y, 0], [x, y, off + 0.05], 0.04, 0.04, metal(BRONZE));
	bar(
		out,
		f,
		[x, y - 0.3, 0.01],
		[x, y - 0.02, off * 0.7],
		0.03,
		0.03,
		metal(BRONZE),
		[1, 0, 0],
	);
	hanging(out, f, [x, y, off], 0.12, r);
}
/** A rope from one place to another, that hangs through, with pennants on it. */
export function festoon(out: Built, a: V, b: V, sag: number, chance: Chance) {
	const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
	const many = Math.max(4, Math.round(long / 0.62));
	const f = frame([0, 0, 0]);
	const at = (t: number): V => [
		a[0] + (b[0] - a[0]) * t,
		a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
		a[2] + (b[2] - a[2]) * t,
	];
	const n = unit([b[2] - a[2], 0, a[0] - b[0]]);
	for (let k = 0; k < many; k++) {
		const [p, q] = [at(k / many), at((k + 1) / many)];
		bar(out, f, p, q, 0.018, 0.018, timber);
		if (!k || k === many - 1) continue;
		const [u, v] = [at((k + 0.14) / many), at((k + 0.86) / many)];
		const low = 0.42 + 0.08 * chance();
		const foot = add(
			scale(add(u, v), 0.5),
			add([0, -low, 0], scale(n, 0.08 * (chance() - 0.5))),
		);
		const of = { ...dyed(chance), seed: 0 };
		const own = [u, foot, v].map((it) =>
			corner_(out, f, it, n, of, [it[0] + it[2], it[1]]),
		);
		out.index.push(own[0]!, own[1]!, own[2]!);
	}
}
/** A lamp of thin stone in a bronze ring that hangs from `at`. */
export function hanging(out: Built, f: Frame, at: V, drop = 0.45, r = 0.15) {
	const low = add(at, [0, -drop, 0]);
	bar(out, f, at, low, 0.018, 0.018, metal(BRONZE), [0, 0, 1]);
	turned(
		out,
		f,
		add(low, [0, -r * 2.1, 0]),
		[
			[0.02, 0],
			[r * 0.62, r * 0.18],
			[r, r * 0.95],
			[r * 0.66, r * 1.75],
		],
		glow(),
		9,
	);
	turned(
		out,
		f,
		add(low, [0, -r * 0.42, 0]),
		[
			[r * 0.78, 0],
			[r * 0.74, r * 0.12],
			[0.02, r * 0.55],
		],
		metal(BRONZE),
		9,
	);
	turned(
		out,
		f,
		add(low, [0, -r * 2.3, 0]),
		[
			[0.012, 0],
			[r * 0.3, r * 0.22],
			[r * 0.7, r * 0.36],
			[r * 0.66, r * 0.44],
		],
		metal(BRONZE),
		9,
	);
}
/** A table with what a trade has to sell on it: `long` along x, its front at z = 0. */
export function display(
	out: Built,
	f: Frame,
	trade: Trade,
	long: number,
	chance: Chance,
	{ deep = 0.7, high = 0.78 } = {},
) {
	const own: Of = trade === "fish" ? cut(WHITE, 3) : timber;
	board(out, f, [-long / 2, high - 0.07, -deep], [long / 2, high, 0], own);
	for (const s of [-1, 1])
		for (const z of [-deep + 0.08, -0.08])
			board(
				out,
				f,
				[s * (long / 2 - 0.1) - 0.05, 0, z - 0.05],
				[s * (long / 2 - 0.1) + 0.05, high - 0.07, z + 0.05],
				own,
				{ but: "td" },
			);
	const row = (n: number, make: (x: number, k: number) => void) => {
		for (let k = 0; k < n; k++) make(-long / 2 + (long * (k + 0.5)) / n, k);
	};
	if (trade === "cloth") {
		const wide = 0.66;
		row(Math.floor(long / (wide + 0.06)), (x) => {
			for (let k = 0; k < 5; k++) {
				const z = -0.14 - 0.2 * (k % 3) - (k > 2 ? 0.1 : 0);
				roll(
					out,
					f,
					[x + (chance() - 0.5) * 0.06, high + (k > 2 ? 0.155 : 0), z],
					wide * (0.9 + 0.12 * chance()),
					0.09,
					dyed(chance),
				);
			}
		});
		const x = (chance() - 0.5) * long * 0.6;
		strip(
			out,
			f,
			[
				[x, high + 0.02, -0.3],
				[x, high + 0.03, 0.02],
				[x + 0.01, high - 0.3, 0.05],
				[x, high - 0.6, 0.04],
			],
			[0.5, 0, 0],
			cloth(colours.cloth, 1),
		);
	} else if (trade === "fish") {
		row(Math.floor(long / 0.24), (x, k) => {
			const of: Of = {
				stuff: "paint",
				tint: toned(
					k % 3 ? [0.48, 0.52, 0.54] : [0.56, 0.42, 0.38],
					0.85 + 0.3 * chance(),
				),
				seed: k,
			};
			for (const z of [-0.17, -0.47])
				fish(
					out,
					f,
					[x, high + 0.005, z],
					0.3 + 0.08 * chance(),
					Math.PI / 2 + (chance() - 0.5) * 0.5,
					of,
				);
		});
	} else if (trade === "fruit" || trade === "dye") {
		row(Math.floor(long / 0.52), (x) => {
			for (const z of [-0.2, -0.5])
				if (trade === "fruit")
					basket(
						out,
						f,
						[x, high, z + 0.02],
						0.2 + 0.03 * chance(),
						chance,
						chance() < 0.75 ? "fruit" : "bread",
					);
				else
					bowl(
						out,
						f,
						[x, high, z],
						0.2,
						clay(chance),
						{
							stuff: "plaster",
							tint: [
								[0.42, 0.24, 0.38],
								[0.57, 0.3, 0.24],
								[0.29, 0.36, 0.45],
								[0.62, 0.5, 0.27],
							][Math.floor(chance() * 4)]! as unknown as Rgb,
							seed: 3,
						},
						0.6,
					);
		});
	} else if (trade === "bronze") {
		row(Math.floor(long / 0.42), (x, k) => {
			if (k % 2) bowl(out, f, [x, high, -0.24], 0.18, metal(BRONZE));
			else jar(out, f, [x, high, -0.26], 0.42, metal([0.55, 0.43, 0.27]));
			bowl(out, f, [x + 0.05, high, -0.54], 0.13, metal([0.5, 0.36, 0.25]));
		});
	} else
		row(Math.floor(long / 0.3), (x) => {
			jar(out, f, [x, high, -0.18], 0.4 + 0.08 * chance(), clay(chance));
			jar(out, f, [x + 0.08, high, -0.48], 0.5 + 0.1 * chance(), clay(chance));
		});
}
export const dyed = (chance: Chance): Of =>
	cloth(
		toned(
			(
				[
					[0.27, 0.36, 0.45],
					[0.53, 0.31, 0.27],
					[0.62, 0.53, 0.36],
					[0.42, 0.29, 0.4],
					[0.34, 0.43, 0.38],
					[0.68, 0.63, 0.55],
				] as Rgb[]
			)[Math.floor(chance() * 6)]!,
			0.88 + 0.24 * chance(),
		),
	);
/** Shelves against a wall that looks along +z, with what a trade has on them. */
export function shelves(
	out: Built,
	f: Frame,
	trade: Trade,
	wide: number,
	chance: Chance,
	levels = [0.62, 1.16, 1.7],
) {
	for (const y of levels) {
		board(out, f, [-wide / 2, y - 0.05, 0], [wide / 2, y, 0.42], timber, {
			but: "b",
		});
		const step = trade === "cloth" ? 0.6 : 0.27;
		for (
			let x = -wide / 2 + step / 2 + 0.03;
			x < wide / 2 - step * 0.35;
			x += step + 0.03 * chance()
		) {
			if (chance() < 0.08) continue;
			if (trade === "cloth")
				for (const [dx, up, z] of [
					[0, 0, 0.12],
					[0.02, 0, 0.3],
					[0, 0.15, 0.2],
				] as const)
					roll(out, f, [x + dx, y + up, z], 0.54, 0.085, dyed(chance));
			else if (trade === "bronze")
				(chance() < 0.5 ? bowl : jarred)(
					out,
					f,
					[x, y, 0.21],
					0.125,
					metal(chance() < 0.5 ? BRONZE : [0.56, 0.45, 0.3]),
				);
			else if (trade === "dye")
				bowl(out, f, [x, y, 0.21], 0.12, clay(chance), dyed(chance), 0.7);
			else if (trade === "fruit" && chance() < 0.6)
				basket(
					out,
					f,
					[x, y, 0.21],
					0.12,
					chance,
					chance() < 0.5 ? "bread" : "fruit",
				);
			else
				jar(
					out,
					f,
					[x, y, 0.21],
					0.32 + 0.1 * chance(),
					clay(chance),
					chance() < 0.5,
				);
		}
	}
	for (const s of [-1, 1])
		board(
			out,
			f,
			[s * (wide / 2 + 0.03) - 0.03, 0, 0],
			[s * (wide / 2 + 0.03) + 0.03, levels.at(-1)! + 0.5, 0.42],
			timber,
			{ but: "bd" },
		);
}
const jarred = (out: Built, f: Frame, at: V, r: number, of: Of) =>
	jar(out, f, at, r * 2.6, of, false);
/** What stands about before a door or on a quay: some jars, a basket, a chest. */
export function heap(
	out: Built,
	f: Frame,
	chance: Chance,
	trade: Trade | undefined,
	room = 1.4,
) {
	const n = 2 + Math.floor(chance() * 3);
	for (let k = 0; k < n; k++) {
		const x = -room / 2 + (room * (k + 0.5)) / n;
		const z = (chance() - 0.5) * 0.25;
		const roll_ = chance();
		if (trade === "fish" || trade === "fruit" ? roll_ < 0.7 : roll_ < 0.25)
			basket(
				out,
				f,
				[x, 0, z],
				0.24 + 0.06 * chance(),
				chance,
				trade === "fish"
					? chance() < 0.7
						? "fish"
						: "shells"
					: trade === "fruit"
						? "fruit"
						: "none",
			);
		else if (roll_ < 0.88)
			jar(out, f, [x, 0, z], 0.72 + 0.28 * chance(), clay(chance));
		else {
			const h = 0.4 + 0.12 * chance();
			board(
				out,
				f,
				[x - 0.27, 0, z - 0.2],
				[x + 0.27, h, z + 0.2],
				{ stuff: "timber", tint: toned(WOOD, 1.15), seed: k },
				{ but: "d" },
			);
			for (const s of [-0.18, 0.18])
				board(
					out,
					f,
					[x + s - 0.025, 0, z - 0.21],
					[x + s + 0.025, h + 0.012, z + 0.21],
					metal(BRONZE),
					{ but: "d" },
				);
		}
	}
}
/** A pot of stone with something green in it. */
export function pot(
	out: Built,
	f: Frame,
	at: V,
	r: number,
	of: Of = smooth(WHITE),
) {
	turned(
		out,
		f,
		at,
		[
			[r * 0.72, 0],
			[r * 0.78, r * 0.2],
			[r * 0.7, r * 0.28],
			[r, r * 1.25],
			[r * 1.08, r * 1.3],
			[r * 1.08, r * 1.5],
			[r * 0.9, r * 1.5],
			[r * 0.86, r * 1.3],
		],
		of,
		8,
	);
	flat(
		out,
		f,
		Array.from({ length: 8 }, (_, k): P => [
			at[0] + Math.cos(-k * 0.7854) * r * 0.88,
			at[2] + Math.sin(-k * 0.7854) * r * 0.88,
		]),
		at[1] + r * 1.33,
		{ stuff: "earth", tint: [0.24, 0.2, 0.16] },
	);
}
