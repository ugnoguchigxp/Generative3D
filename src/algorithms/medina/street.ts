/** The ground, what is built or hung across the lanes, and the square with its stalls. */
import {
	bar,
	box,
	deck,
	dome,
	facing,
	of,
	pick,
	pierced,
	polygon,
	prism,
	put,
	recess,
	sail,
	shade,
	HOME,
	type At,
	type Frame,
	type Hole,
	type Rgb,
	type V,
	type Yard,
} from "./build";
import { windTower, zigzag } from "./crowns";
import { far, inset, oblong, sidesOf } from "./ground";
import type { Medina, Plot, Span } from "./plan";
import { frame, point, within } from "../house/pieces";
import { stuffs } from "../house/stuffs";
import { randomOf } from "../random";
import { clothOf, laidOut, tradeOf } from "./shops";
import { colours } from "./styles";
import { gypsum } from "./sanaa";
import { paleBrick } from "./yazd";

export const land = {
	yazd: {
		stuff: "paving",
		tint: [0.7, 0.635, 0.565],
		seed: 210,
		grain: 3.3,
		beyond: [0.735, 0.63, 0.52],
		high: [3.5, 7.5],
	},
	jeddah: {
		stuff: "paving",
		tint: [0.6, 0.57, 0.53],
		seed: 70,
		grain: 1.9,
		beyond: [0.76, 0.71, 0.63],
		high: [7, 19],
	},
	sanaa: {
		stuff: "paving",
		tint: [0.57, 0.535, 0.49],
		seed: 200,
		grain: 1.9,
		beyond: [0.64, 0.545, 0.455],
		high: [7, 20],
	},
} as const;
export function ground({ shape }: Yard, t: Medina) {
	const { stuff, tint, seed, grain, beyond } = land[t.values.style];
	const [w, d] = [t.values.wide / 2 + 92, t.values.deep / 2 + 92];
	deck(
		shape,
		oblong(-w, -d, w, d).line,
		[],
		0,
		of(stuff, tint, seed),
		true,
		1,
		grain,
	);
	deck(
		shape,
		oblong(-1500, -1500, 1500, 1500).line,
		[oblong(-w, -d, w, d).line],
		-0.02,
		of("earth", beyond, 3),
	);
}
/** The rest of the town, as far as one sees over the roofs: a block to a house, and nothing on it. */
export function outskirts({ shape }: Yard, t: Medina) {
	const { style, wide, deep } = t.values;
	const { high } = land[style];
	const [w, d] = [wide / 2 + 86, deep / 2 + 86];
	const each = 15;
	const chance = randomOf(t.seed, 34);
	const stuff = { yazd: "earth", jeddah: "plaster", sanaa: "brick" } as const;
	const tones: readonly Rgb[] =
		colours[({ yazd: "mud", jeddah: "lime", sanaa: "brick" } as const)[style]];
	const lime = of("plaster", gypsum);
	for (let i = -40; i <= 40; i++)
		for (let k = -40; k <= 40; k++) {
			const [x, z] = [
				i * each + (chance() - 0.5) * 4,
				k * each + Math.sin(i * 0.7) * 4 + (chance() - 0.5) * 3,
			];
			const [a, b] = [4.6 + chance() * 2.6, 4.6 + chance() * 2.6];
			const h = high[0] + (high[1] - high[0]) * chance() ** 1.4;
			const [tone, turn, thin] = [
				chance(),
				(chance() - 0.5) * 0.34 + Math.sin(i * 0.23 + k * 0.31) * 0.4,
				chance(),
			];
			if (
				(Math.abs(x) < w + 8 && Math.abs(z) < d + 8) ||
				Math.hypot(x, z) > 590 ||
				thin < (Math.hypot(x, z) / 800) ** 2
			)
				continue;
			const f = frame([x, 0, z], turn);
			const wall = of(
				stuff[style],
				shade(pick(tones, tone), 0.94 + 0.1 * thin),
				tone * 255,
			);
			box(
				shape,
				f,
				wall,
				[-a, 0, -b],
				[a, h, b],
				style === "sanaa" ? "dt" : "d",
			);
			if (style === "sanaa") {
				box(
					shape,
					f,
					lime,
					[-a - 0.03, h - 1, -b - 0.03],
					[a + 0.03, h, b + 0.03],
					"d",
				);
				if (thin > 0.6)
					box(
						shape,
						f,
						wall,
						[-a * 0.6, h, -b * 0.5],
						[a * 0.3, h + 2.7, b * 0.5],
						"d",
					);
			}
		}
}
const SLOPE = [stuffs.indexOf("earth"), 90, 255];
/** Mountains all round, as far off as they stand about each town, and as high. */
export function horizon({ shape }: Yard, t: Medina) {
	const { style } = t.values;
	const high = { yazd: 62, jeddah: 0, sanaa: 178 }[style];
	if (!high) return;
	const tint: Rgb = style === "yazd" ? [0.6, 0.52, 0.47] : [0.59, 0.475, 0.415];
	const chance = randomOf(t.seed, 31);
	const phases = Array.from({ length: 6 }, () => chance() * 6.28);
	const many = 180;
	for (const [r, share, tone] of [
		[1180, 1, 1.04],
		[900, 0.52, 0.94],
	] as const) {
		const ridge = (k: number) => {
			const a = (k / many) * Math.PI * 2;
			let h = 0.52;
			for (const [i, p] of phases.entries())
				h +=
					(0.3 / (1 + i * 0.7)) *
					Math.sin(a * [2, 3, 5, 11, 19, 31][i]! + p + r);
			return Math.max(0.06, h) * high * share;
		};
		const at = (k: number, far_: number, y: number): V => [
			Math.sin((k / many) * Math.PI * 2) * far_,
			y,
			Math.cos((k / many) * Math.PI * 2) * far_,
		];
		const rows = 5;
		const first = shape.position.length / 3;
		for (let j = 0; j <= rows; j++)
			for (let k = 0; k <= many; k++) {
				const s = j / rows;
				const fold =
					Math.sin(k * 2.3 + phases[1]!) *
					Math.sin(k * 0.77 + r) *
					(1 - s) *
					60;
				const p = at(
					k,
					r - 330 * (1 - s) ** 1.6 + fold,
					ridge(k) * s ** 1.4 - 2,
				);
				const a = (k / many) * Math.PI * 2;
				const lean = 0.55 + 0.3 * Math.sin(k * 1.9);
				const turn = a + Math.PI + 0.7 * Math.sin(k * 2.3 + j);
				shape.position.push(...p);
				shape.normal.push(
					Math.sin(turn) * Math.cos(lean),
					Math.sin(lean),
					Math.cos(turn) * Math.cos(lean),
				);
				shape.grain.push(k * 7, s * high * 1.5);
				shape.tint.push(...shade(tint, tone * (0.9 + 0.1 * s)));
				shape.look.push(...SLOPE);
				if (!j || !k) continue;
				const v = first + j * (many + 1) + k;
				const u = v - many - 1;
				shape.index.push(u - 1, v - 1, v, u - 1, v, u);
			}
	}
}

/** Both faces of what stands across a lane with an arch below, and the arch's underside. `f`: its x runs across the lane. */
function across(
	it: Yard,
	f: Frame,
	long: number,
	[foot, top]: readonly [number, number],
	thick: number,
	hole: Hole,
	stuff: ReturnType<typeof of>,
	embed: number,
) {
	const { shape } = it;
	const front = within(f, [0, 0, thick / 2]);
	const rear = within(f, [long, 0, -thick / 2], Math.PI);
	for (const own of [front, rear])
		pierced(
			shape,
			own,
			[-embed, long + embed],
			[foot, top],
			[hole],
			stuff,
			0,
			11,
		);
	recess(shape, front, hole, thick, stuff, undefined, 0, 11);
	const corners = [
		[-embed, thick / 2],
		[long + embed, thick / 2],
		[long + embed, -thick / 2],
		[-embed, -thick / 2],
	].map(([x, z]): At => {
		const p = point(f, [x!, 0, z!]);
		return [p[0], p[2]];
	});
	deck(shape, corners, [], top, stuff);
	return { front, rear };
}
export function spanning(it: Yard, t: Medina, span: Span) {
	const { shape } = it;
	const { a, b, low } = span;
	const chance = randomOf(span.key, 8);
	const long = far(a, b);
	const mid: At = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
	// Across the lane is x; along it, z.
	const f = frame([a[0], 0, a[1]], Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
	if (span.market) {
		const wide = 5 + chance() * 3;
		const y = Math.min(low - 0.6, 4.1 + chance() * 0.9);
		const at = (x: number, z: number, h: number) => point(f, [x, h, z]);
		sail(
			shape,
			[
				at(-0.2, wide / 2, y),
				at(long + 0.2, wide / 2, y + 0.3),
				at(long + 0.2, -wide / 2, y + 0.1),
				at(-0.2, -wide / 2, y + 0.25),
			],
			0.5,
			clothOf(chance()),
			[8, 6],
		);
		put(it, "lantern", HOME, [mid[0], y - 0.45, mid[1]], { scale: 1.3 });
		return;
	}
	const { style } = t.values;
	const spring = 2.35;
	const hole: Hole = {
		x: long / 2,
		y: spring - 0.35,
		wide: long - 0.12,
		high: 0,
		head: style === "yazd" ? "round" : "pointed",
	};
	const crown = (hole.wide / 2) * (style === "yazd" ? 1 : 1.24) + 0.35;
	const arch = { ...hole, high: crown };
	const foot = hole.y;
	if (style === "yazd") {
		const mud = of("earth", pick(colours.mud, chance()), chance() * 255);
		if (chance() < 0.6) {
			// Slim arches one behind the other: they hold the walls apart.
			const many = 2 + Math.floor(chance() * 3);
			for (let k = 0; k < many; k++)
				across(
					it,
					within(f, [0, 0, (k - (many - 1) / 2) * 1.9]),
					long,
					[foot, Math.min(low - 0.3, foot + crown + 0.42)],
					0.46,
					arch,
					mud,
					0.35,
				);
		} else
			across(
				it,
				f,
				long,
				[foot, Math.min(low - 0.1, foot + crown + 1.1)],
				4.4 + chance() * 2,
				arch,
				mud,
				0.8,
			);
		return;
	}
	const deep = 3 + chance() * 1.4;
	const top = Math.min(low - 0.9, 7.2);
	if (style === "jeddah") {
		const lime = of("plaster", pick(colours.lime, chance()), 9);
		const wood = pick(colours.wood, chance());
		const high: Hole = {
			x: long / 2,
			y: 3,
			wide: long - 0.02,
			high: 0.6,
			head: "flat",
		};
		const { front, rear } = across(
			it,
			f,
			long,
			[3, top],
			deep,
			high,
			lime,
			0.7,
		);
		for (let z = -deep / 2 + 0.2; z < deep / 2; z += 0.5)
			box(
				shape,
				f,
				of("timber", wood),
				[-0.1, 3.42, z - 0.07],
				[long + 0.1, 3.6, z + 0.07],
				"t",
			);
		for (const own of [front, rear])
			box(
				shape,
				own,
				of("slats", wood, 5),
				[long / 2 - 0.8, 4.4, 0],
				[long / 2 + 0.8, Math.min(top - 0.4, 6.1), 0.1],
				"b",
			);
		return;
	}
	const brick = of("brick", pick(colours.brick, chance()), 9);
	const { front, rear } = across(
		it,
		f,
		long,
		[foot, top],
		deep,
		arch,
		brick,
		0.7,
	);
	for (const own of [front, rear]) {
		const p = point(own, [0, 0, 0]);
		const q = point(own, [long, 0, 0]);
		zigzag(
			it,
			[p[0], p[2]],
			[q[0], q[2]],
			top - 0.55,
			0.5,
			of("plaster", gypsum),
			1,
		);
		if (top > foot + crown + 1.7)
			put(it, "takhrim", own, [long / 2, foot + crown + 0.6, 0], { scale: 1 });
	}
}

/** A plot nobody has built on: a low wall about it, and trees. */
export function garden(it: Yard, t: Medina, plot: Plot) {
	const { shape } = it;
	const chance = randomOf(plot.key, 23);
	const { style } = t.values;
	const wall =
		style === "jeddah"
			? of("plaster", colours.lime[2], 4)
			: of("earth", colours.mud[0], 4);
	const inner = inset(plot.line, 0.3);
	for (const [a, b] of sidesOf(plot.line))
		pierced(shape, facing(a, b), [0, far(a, b)], [0, 2.1], [], wall);
	for (const [a, b] of sidesOf(inner))
		pierced(shape, facing(b, a), [0, far(a, b)], [0, 2.1], [], wall);
	deck(shape, plot.line, [inner], 2.1, wall);
	deck(shape, inner, [], 0.05, of("earth", [0.47, 0.375, 0.27], 12));
	const xs = inner.map((p) => p[0]);
	const zs = inner.map((p) => p[1]);
	for (let x = Math.min(...xs) + 2.2; x < Math.max(...xs); x += 4.1)
		for (let z = Math.min(...zs) + 2.2; z < Math.max(...zs); z += 4.1) {
			const p: At = [x + (chance() - 0.5) * 1.8, z + (chance() - 0.5) * 1.8];
			if (
				chance() < 0.18 ||
				!sidesOf(inner).every(
					([a, b]) =>
						((p[0] - a[0]) * (a[1] - b[1]) + (p[1] - a[1]) * (b[0] - a[0])) /
							far(a, b) <
						-1.3,
				)
			)
				continue;
			if (chance() < (style === "jeddah" ? 0.85 : 0.25))
				put(it, "palm", HOME, [p[0], 0, p[1]], {
					scale: 0.75 + chance() * 0.45,
					turn: chance() * 6.28,
				});
			else
				it.trees.push({
					x: p[0],
					y: 0,
					z: p[1],
					high: 4.5 + chance() * 4,
					turn: chance() * 6.28,
				});
		}
}

/** A table under a cloth on four poles, with what is sold there. */
function stall(
	it: Yard,
	x: number,
	z: number,
	turn: number,
	chance: () => number,
) {
	const { shape } = it;
	const f = frame([x, 0, z], turn);
	const wood = of("timber", [0.44, 0.33, 0.23], 5);
	const plank = of("planks", [0.5, 0.38, 0.27], 25);
	box(shape, f, plank, [-1.3, 0.62, -0.5], [1.3, 0.69, 0.5]);
	for (const a of [-1.2, 1.12])
		for (const b of [-0.44, 0.36])
			box(shape, f, wood, [a, 0, b], [a + 0.08, 0.62, b + 0.08], "td");
	const at = (u: number, v: number, w: number) => point(f, [u, v, w]);
	const [h0, h1] = [2.5, 2.1];
	for (const [u, w, h] of [
		[-1.5, -0.8, h0],
		[1.5, -0.8, h0],
		[-1.5, 0.95, h1],
		[1.5, 0.95, h1],
	] as const)
		bar(shape, f, [u, 0, w], [u, h, w], 0.06, 0.06, wood, [1, 0, 0]);
	const cloth = clothOf(chance());
	sail(
		shape,
		[
			at(-1.6, h0, -0.9),
			at(1.6, h0, -0.9),
			at(1.6, h1, 1.15),
			at(-1.6, h1, 1.15),
		],
		0.14,
		cloth,
	);
	const trade = tradeOf(chance());
	laidOut(it, f, trade, "counter", [-1.25, 1.25], [0.69, 0.05], chance);
	laidOut(
		it,
		f,
		trade,
		"ground",
		[-1.35, 1.35],
		[0, trade === "cloth" ? 0.68 : 0.95],
		chance,
	);
	if (chance() < 0.7) put(it, "lantern", f, [0.4, h1 - 0.1, 0.5]);
}
export function square(it: Yard, t: Medina) {
	const { shape } = it;
	const { style } = t.values;
	for (const [i, { kind, x, z, turn }] of t.stands.entries()) {
		const chance = randomOf(t.seed, 33, i);
		if (kind === "stall") stall(it, x, z, turn, chance);
		else if (kind === "palm")
			put(it, "palm", HOME, [x, 0, z], {
				scale: 0.85 + chance() * 0.35,
				turn: chance() * 6.28,
			});
		else if (kind === "tree")
			it.trees.push({
				x,
				y: 0,
				z,
				high: 5.5 + chance() * 2,
				turn: chance() * 6.28,
			});
		else if (kind === "cistern") {
			// Water kept cool under a dome, with towers that draw the wind over it.
			const brick = of("brick", shade(paleBrick, 0.96), 8);
			prism(shape, [x, z], 16, [4.1, 4.1], [0, 1.5], brick);
			deck(shape, polygon([x, z], 16, 4.1), [], 1.5, brick);
			dome(shape, [x, z], 1.45, 3.7, 2.9, brick, {
				sides: 28,
				rows: 10,
				keel: 0.1,
			});
			for (const [dx, dz] of [
				[-4.4, -2.6],
				[4.4, -2.6],
				[-4.4, 2.9],
				[4.4, 2.9],
			] as const)
				windTower(it, polygon([x + dx, z + dz], 8, 1.12), {
					foot: 0.4,
					high: 8 + chance() * 0.9,
					vents: 2.5,
					clay: colours.mud[2],
					brick: paleBrick,
					chance,
					head: shade(colours.mud[2], 1.06),
				});
			const f = frame([x, 0, z - 3.6], Math.PI);
			const door: Hole = { x: 0, y: 0, wide: 1.7, high: 2.6, head: "pointed" };
			const mud = of("earth", colours.mud[2], 6);
			box(shape, f, mud, [-1.5, 0, -1.4], [1.5, 3.4, 1.1], "bf");
			pierced(shape, f, [-1.5, 1.5], [0, 3.4], [door], mud, 1.1);
			box(shape, f, brick, [-1.58, 3.3, -1.45], [1.58, 3.46, 1.18]);
			recess(shape, f, door, 1.5, brick, of("dark", [0.12, 0.1, 0.09]), 1.1);
		} else {
			// A well under a small roof on four posts.
			const stone = of("ashlar", [0.7, 0.62, 0.51], 8);
			prism(shape, [x, z], 8, [1.5, 1.5], [0, 0.18], stone);
			deck(shape, polygon([x, z], 8, 1.5), [], 0.18, stone);
			prism(shape, [x, z], 12, [0.82, 0.78], [0.18, 0.95], stone);
			deck(
				shape,
				polygon([x, z], 12, 0.8),
				[polygon([x, z], 12, 0.56)],
				0.95,
				stone,
			);
			prism(
				shape,
				[x, z],
				12,
				[0.56, 0.56],
				[0.7, 0.7001],
				of("water", [0.2, 0.26, 0.26]),
			);
			deck(
				shape,
				polygon([x, z], 12, 0.57),
				[],
				0.6,
				of("water", [0.2, 0.26, 0.26]),
			);
			const wood = of("timber", [0.4, 0.3, 0.21], 4);
			for (const dx of [-1, 1])
				for (const dz of [-1, 1])
					box(
						shape,
						HOME,
						wood,
						[x + dx - 0.07, 0.18, z + dz - 0.07],
						[x + dx + 0.07, 2.7, z + dz + 0.07],
						"td",
					);
			box(
				shape,
				HOME,
				wood,
				[x - 1.35, 2.7, z - 1.35],
				[x + 1.35, 2.85, z + 1.35],
			);
			if (style === "sanaa")
				dome(shape, [x, z], 2.83, 1.2, 0.85, of("plaster", gypsum, 3));
			else
				prism(
					shape,
					[x, z],
					4,
					[1.8, 0.05],
					[2.85, 3.7],
					of("shingle", [0.5, 0.4, 0.3]),
				);
			bar(shape, HOME, [x - 1, 2.2, z], [x + 1, 2.2, z], 0.1, 0.1, wood);
			bar(
				shape,
				HOME,
				[x, 2.2, z],
				[x, 0.75, z],
				0.02,
				0.02,
				of("cloth", [0.6, 0.5, 0.36]),
				[1, 0, 0],
			);
			for (let k = 0; k < 3; k++)
				put(it, "jar", HOME, [x + 1.15 + 0.36 * k, 0.0, z - 1.25 + 0.2 * k], {
					turn: k,
				});
		}
	}
}
