/** The outlines here, including thresholds and piers, are the same ones that stop a walker. */
import {
	box,
	deck,
	dome,
	edging,
	frame,
	HOME,
	of,
	pierced,
	prism,
	put,
	recess,
	bar,
	yard,
	type At,
	type Hole,
	type Of,
	type Yard,
} from "./build";
import { built, finer } from "./index";
import { oblong } from "./ground";
import {
	gallery,
	size,
	type Block,
	type Court,
	type Rect,
	type World,
} from "./district";
import { land, spanning } from "./street";
import { colours } from "./styles";
import { randomOf } from "../random";
import { windTower } from "./crowns";
import { paleBrick, turquoise } from "./yazd";

const cream = of("plaster", [0.87, 0.81, 0.7]),
	blue = of("tile", [0.265, 0.355, 0.49], 9),
	green = of("tile", turquoise, 7);
const stone = of("ashlar", [0.64, 0.58, 0.51], 3),
	wood = of("timber", [0.41, 0.29, 0.22]),
	gold = of("iron", [0.75, 0.55, 0.29]),
	dark = of("dark", [0.14, 0.12, 0.11]);
function slab(
	y: Yard,
	[l, t, r, b]: Rect,
	low: number,
	high: number,
	stuff: Of,
) {
	box(y.shape, HOME, stuff, [l, low, t], [r, high, b], "d");
}
/** A real opening through a whole wall, seen from either side. */
function passage(
	y: Yard,
	x: number,
	z: number,
	depth: number,
	top: number,
	wall: Of,
	trim: Of,
	grand: boolean,
) {
	const hole: Hole = {
		x: 0,
		y: 0,
		head: "pointed",
		wide: 3.4,
		high: grand ? 5 : 4.5,
	};
	const f = frame([x, 0, z]);
	for (const side of [f, frame([x, 0, z - depth], Math.PI)]) {
		pierced(y.shape, side, [-1.71, 1.71], [0, top], [hole], wall);
		edging(y.shape, side, hole, 0.28, 0.06, trim);
		edging(y.shape, side, hole, 0.12, 0.09, cream);
		for (const k of [-1, 1]) {
			box(
				y.shape,
				side,
				trim,
				[k * 2.32 - 0.09, 0.08, 0.02],
				[k * 2.32 + 0.09, top - 0.28, 0.14],
			);
			put(y, "lantern", side, [k * 2.67, 2.88, 0.28], { scale: 1.15 });
		}
		box(
			y.shape,
			side,
			trim,
			[-2.42, top - 0.35, 0.02],
			[2.42, top - 0.12, 0.14],
		);
	}
	recess(y.shape, f, hole, depth, wall);
	slab(y, [x - 1.71, z - depth, x + 1.71, z], top - 0.08, top, wall);
	if (grand) {
		for (const k of [-1, 1]) {
			const at: At = [x + k * 4.25, z - depth * 0.49];
			prism(y.shape, at, 16, [0.81, 0.56], [0, top + 3.3], green);
			for (let i = 0; i < 5; i++)
				prism(
					y.shape,
					at,
					16,
					[0.86 - i * 0.056, 0.86 - i * 0.056],
					[top - 2 + i * 1.24, top - 1.8 + i * 1.24],
					blue,
				);
			dome(y.shape, at, top + 3.3, 0.61, 0.96, blue, { keel: 0.55 });
		}
	}
}
function arcades(y: Yard, c: Court, wall: Of, trim: Of) {
	const [l, t, , b] = c.box;
	const piers = gallery(c);
	const f = frame([l + 5.86, 0, b], Math.PI / 2);
	const other = frame([l + 5.3, 0, t], -Math.PI / 2);
	for (const p of piers) {
		slab(y, p, 0, 2.3, wall);
		slab(y, p, 0.02, 0.36, stone);
		slab(y, p, 1.98, 2.18, trim);
	}
	const openings = piers.slice(1).map((p, i): Hole => {
		const right = piers[i]![3],
			left = p[1];
		return {
			x: b - (left + right) / 2,
			y: 2.15,
			wide: left - right,
			head: "pointed",
			high: 1.85,
		};
	});
	pierced(y.shape, f, [4, b - t - 3], [2.15, 4.49], openings, wall);
	pierced(
		y.shape,
		other,
		[3, b - t - 4],
		[2.15, 4.49],
		openings.map((o) => ({ ...o, x: b - t - o.x })),
		wall === trim ? cream : wall,
	);
	for (const h of openings) {
		recess(y.shape, f, h, 0.56, wall);
		edging(y.shape, f, h, 0.135, 0.05, trim);
	}
	box(y.shape, HOME, wood, [l + 2.8, 4.44, t + 3], [l + 5.98, 4.64, b - 4]);
	slab(y, [l + 2.8, t + 3, l + 6.04, b - 4], 4.64, 4.76, trim);
}
function hall(y: Yard, c: Court, wall: Of, trim: Of) {
	const [l, t, r, b] = c.box,
		{ x, z, height: h, gate, back } = c;
	const masses: Rect[] = [
		[l, t, l + 3, b],
		[r - 8, t, r, z - 5.005],
		[r - 8, z + 5.005, r, b],
		[l + 3, b - 4, gate - 1.7, b],
		[gate + 1.7, b - 4, r - 8, b],
	];
	if (back)
		masses.push([l + 3, t, gate - 1.7, t + 3], [gate + 1.7, t, r - 8, t + 3]);
	else masses.push([l + 3, t, r - 8, t + 3]);
	for (const m of masses) slab(y, m, 0, h, wall);
	// The west wall and the leaf of the study belong to the fitted room.
	slab(y, [r - 0.39, z - 5, r, z + 5], 0, h, wall);
	slab(y, [r - 8.16, z - 5, r - 0.39, z + 5], 3.55, h, wall);
	slab(y, [r - 8.18, z - 5.006, r - 8.006, z - 0.6], 0, 3.55, wall);
	slab(y, [r - 8.18, z + 0.6, r - 8.006, z + 5.006], 0, 3.55, wall);
	slab(y, [r - 8.18, z - 0.6, r - 8.006, z + 0.6], 2.45, 3.55, wall);
	const entrance = frame([r - 8.19, 0, z], -Math.PI / 2);
	edging(
		y.shape,
		entrance,
		{ x: 0, y: 0, wide: 1.2, high: 2.45, head: "flat" },
		0.14,
		0.04,
		trim,
	);
	put(y, "lantern", entrance, [1, 2.7, 0.26]);
	passage(y, gate, b, 4, h, wall, trim, c.landmark === "academy");
	if (back) passage(y, gate, t + 3, 3, h, wall, trim, false);
	arcades(y, c, wall, trim);
	for (const [a, k] of [
		[t + 3, 1],
		[b - 4, -1],
	] as const) {
		const f = frame([gate, 0, a], k === 1 ? 0 : Math.PI);
		for (const d of [-1, 1])
			for (let index = 0; ; index++) {
				const u = d * (4.3 + 3.1 * index),
					px = gate + k * u;
				if (px < l + 7.4 || px > r - 9.5) break;
				const tiers = h >= 8 ? 2 : 1;
				for (let j = 0; j < tiers; j++) {
					const hole: Hole = {
						x: u,
						y: 0.24 + j * 4.1,
						wide: 2.28,
						high: 3.5,
						head: "pointed",
					};
					edging(y.shape, f, hole, 0.23, 0.085, trim, 0.1);
					edging(y.shape, f, hole, 0.08, 0.12, cream, 0.05);
					const panel = frame([px, 0, a + k * 0.025], k === 1 ? 0 : Math.PI);
					box(
						y.shape,
						panel,
						wood,
						[-0.76, hole.y, 0],
						[0.76, hole.y + 2.28, 0.03],
					);
					for (let v = -3; v <= 3; v++)
						box(
							y.shape,
							panel,
							trim,
							[v * 0.19 - 0.02, hole.y, 0.04],
							[v * 0.19 + 0.02, hole.y + 2.28, 0.07],
						);
					for (let v = 0; v <= 6; v++)
						box(
							y.shape,
							panel,
							trim,
							[-0.78, hole.y + v * 0.37, 0.04],
							[0.78, hole.y + 0.05 + v * 0.37, 0.08],
						);
				}
				if (index % 2 === 0)
					put(y, "jar", f, [u + 1.1, 0, 0.39], { scale: 0.88 });
			}
	}
	// The inner cornice continues over the tall panel of the gate. The tiles turn onto the reveals.
	for (const [a, k] of [
		[t + 3, 1],
		[b - 4, -1],
	] as const) {
		const f = frame([gate, 0, a], k === 1 ? 0 : Math.PI);
		const ends = [(l + 3 - gate) * k, (r - 8 - gate) * k];
		const lo = Math.min(...ends),
			hi = Math.max(...ends);
		const ranges = h > 7 ? [4.18, h - 0.39] : [h - 0.39];
		for (const v of ranges) {
			for (const [u, s] of [
				[lo, -2.5],
				[2.5, hi],
			] as const) {
				if (u >= s) continue;
				box(y.shape, f, trim, [u, v - 0.125, 0], [s, v + 0.09, 0.084]);
				box(y.shape, f, cream, [u, v + 0.09, 0], [s, v + 0.17, 0.112]);
				if (c.landmark)
					for (let j = u + 0.22; j < s - 0.06; j += 0.36)
						box(
							y.shape,
							f,
							green,
							[j - 0.046, v - 0.085, 0.084],
							[j + 0.046, v + 0.045, 0.101],
						);
			}
		}
		if (!back && k === 1) {
			const h: Hole = {
				x: 0,
				y: 0.15,
				wide: 2.74,
				high: 3.88,
				head: "pointed",
			};
			edging(y.shape, f, h, 0.34, 0.12, trim);
			edging(y.shape, f, h, 0.12, 0.16, cream);
			box(y.shape, f, wood, [-0.94, 0.12, 0.03], [0.94, 2.65, 0.105]);
			for (let i = -5; i <= 5; i++)
				box(
					y.shape,
					f,
					trim,
					[i * 0.176 - 0.014, 0.1, 0.105],
					[i * 0.176 + 0.014, 2.64, 0.125],
				);
		}
	}
	for (const a of [t, b]) {
		const k = a === t ? 1 : -1;
		for (const [v, hue] of [
			[0.13, trim],
			[0.47, cream],
		] as const)
			slab(
				y,
				[l - 0.05, a - 0.075, r + 0.05, a + 0.075],
				h - v - 0.13,
				h - v,
				hue,
			);
		if (c.landmark === "academy")
			for (let i = -5; i <= 5; i++) {
				const px = x + 2.7 * i;
				if (Math.abs(px - gate) < 3.1) continue;
				const f = frame([px, 0, a - k * 0.02], k === 1 ? Math.PI : 0);
				const hole: Hole = {
					x: 0,
					y: 1.12,
					wide: 1.84,
					high: 5.75,
					head: "pointed",
				};
				edging(y.shape, f, hole, 0.22, 0.085, green, 0.17);
				edging(y.shape, f, hole, 0.09, 0.12, cream, 0.07);
				for (let j = 0; j < 4; j++)
					box(
						y.shape,
						f,
						blue,
						[-0.82, 1.36 + j, 0.01],
						[0.82, 1.92 + j, 0.03],
					);
			}
	}
	deck(
		y.shape,
		oblong(l + 3, t + 3, r - 8.19, b - 4).line,
		[],
		0.004,
		of("paving", [0.73, 0.655, 0.55], 27),
		true,
		1,
		2,
	);
	if (c.basin) {
		const [a, d, p, q] = c.basin;
		slab(y, c.basin, 0.004, 0.28, stone);
		for (const [e, k] of [
			[d, 1],
			[q, -1],
		] as const) {
			const f = frame([(a + p) / 2, 0, e], k === 1 ? Math.PI : 0);
			box(y.shape, f, trim, [-2, 0.05, 0], [2, 0.21, 0.014]);
			for (let i = -9; i <= 9; i++)
				box(
					y.shape,
					f,
					cream,
					[i * 0.2 - 0.05, 0.088, 0.014],
					[i * 0.2 + 0.05, 0.18, 0.021],
				);
		}
		slab(y, [a + 0.17, d + 0.17, p - 0.17, q - 0.17], 0.28, 0.305, green);
		slab(
			y,
			[a + 0.21, d + 0.21, p - 0.21, q - 0.21],
			0.305,
			0.313,
			of("water", [0.32, 0.51, 0.52]),
		);
	}
}
function instrument(y: Yard, w: World, c: Court) {
	const { x, z } = c;
	if (w.profile === "maragha") {
		const at: At = [x - 7, z];
		prism(y.shape, at, 24, [1.9, 1.85], [0, 0.8], stone);
		deck(y.shape, oblong(x - 8, z - 1, x - 6, z + 1).line, [], 0.81, stone);
		for (const turn of [0, 1.2, 2.25]) {
			const f = frame([x - 7, 2.52, z], turn);
			const end = (i: number): [number, number, number] => [
				1.77 * Math.cos((i * Math.PI) / 24),
				1.77 * Math.sin((i * Math.PI) / 24),
				0,
			];
			for (let i = 0; i < 48; i++)
				bar(y.shape, f, end(i), end(i + 1), 0.08, 0.09, gold, [0, 0, 1]);
		}
		return;
	}
	// The visible portion of a meridian instrument, radius 40 m. One degree along it is 69.8 cm.
	for (const u of [-0.95, 0.95]) {
		const f = frame([x - 7 + u, 0, z]);
		const p = (d: number, h = 0): [number, number, number] => [
			0,
			0.56 + h + 40 * (1 - Math.cos((d * Math.PI) / 180)),
			40 * Math.sin((d * Math.PI) / 180),
		];
		for (let i = -15; i <= 15; i++) {
			const a = p(i),
				b = p(i + 1);
			if (i < 15) {
				bar(y.shape, f, a, b, 0.54, 0.29, cream);
				box(
					y.shape,
					f,
					stone,
					[-0.23, 0, a[2]],
					[0.23, Math.min(a[1], b[1]) - 0.07, b[2] + 0.01],
				);
			}
			const [, height, v] = p(i, 0.164);
			box(
				y.shape,
				f,
				blue,
				[-0.255, height - 0.022, v - 0.024],
				[i % 5 === 0 ? 0.255 : 0.09, height + 0.009, v + 0.024],
			);
		}
	}
	for (const side of [-1, 1])
		for (let i = -10; i <= 10; i += 2) {
			const x0 = x - 7 + side * 1.79;
			slab(
				y,
				[x0 - 0.055, z + i - 0.055, x0 + 0.055, z + i + 0.055],
				0,
				1,
				wood,
			);
			if (i !== 10)
				bar(
					y.shape,
					HOME,
					[x0, 1, z + i],
					[x0, 1, z + i + 2],
					0.085,
					0.085,
					wood,
				);
		}
}
export function courtyard(w: World, c: Court) {
	const y = yard(),
		[l, t, r, b] = c.box;
	const wall =
		w.profile === "sanaa"
			? of("brick", colours.brick[1])
			: w.profile === "jeddah"
				? cream
				: w.profile === "samarkand"
					? of("brick", paleBrick)
					: ["damascus", "cairo", "fatimid", "upper"].includes(w.profile)
						? stone
						: of("earth", colours.mud[0]);
	const trim =
		w.profile === "samarkand" || w.profile === "yazd"
			? blue
			: w.profile === "sanaa"
				? cream
				: wood;
	hall(y, c, wall, trim);
	if (w.values.green > 0.1) {
		if (w.profile === "jeddah" || w.profile === "cairo")
			put(y, "palm", HOME, [c.x - 4, 0, b - 7], { scale: 0.79 });
		else y.trees.push({ x: c.x - 4, y: 0, z: b - 7, high: 6.8, turn: 2 });
	}
	if (c.landmark === "observatory") instrument(y, w, c);
	if (c.landmark === "workshop") {
		slab(y, [c.x - 9, c.z - 11, c.x - 5, c.z + 11], 0, 0.4, stone);
		for (const dz of [-6, 0, 6]) {
			const f = frame([c.x - 7, 0.4, c.z + dz]);
			box(y.shape, f, wood, [-1.6, 0, -1.3], [1.6, 0.66, 1.3]);
			put(y, "copper", f, [0, 0.66, 0], { scale: 1.8 });
			put(y, "scales", f, [1, 0.66, 0.5]);
		}
	}
	if (c.landmark === "academy") {
		dome(y.shape, [r - 4, t + 4], c.height, 3.7, 5.4, green, {
			sides: 40,
			rows: 14,
			keel: 0.8,
		});
		dome(y.shape, [r - 4, b - 4], c.height, 3.7, 5.4, green, {
			sides: 40,
			rows: 14,
			keel: 0.8,
		});
	}
	if (w.profile === "yazd" && w.values.crowns > 0.1)
		windTower(y, oblong(l + 0.3, t + 1, l + 2.7, t + 4.2).line, {
			foot: c.height,
			high: 5.6,
			vents: 2.6,
			brick: paleBrick,
			clay: colours.mud[1],
			chance: randomOf(w.key, 82),
		});
	const f = frame([r - 4.2, 0, c.z - 4.8]);
	// Leave the working area and the swing of the door free.
	const rug = frame([r - 4.2, 0, c.z]);
	for (const [i, hue] of [wood, cream, blue, cream, blue].entries()) {
		const inset = i === 0 ? 0 : 0.08 + i * 0.04;
		box(
			y.shape,
			rug,
			hue,
			[-2.64 + inset, 0.008 + i * 0.002, -1.85 + inset],
			[2.64 - inset, 0.01 + i * 0.002, 1.85 - inset],
		);
	}
	for (let i = -2; i <= 2; i++)
		for (let j = -1; j <= 1; j++) {
			const a = frame([r - 4.2 + i * 0.87, 0, c.z + j * 0.85], Math.PI / 4);
			box(y.shape, a, cream, [-0.21, 0.018, -0.21], [0.21, 0.02, 0.21]);
			box(y.shape, a, green, [-0.145, 0.02, -0.145], [0.145, 0.022, 0.145]);
		}
	box(y.shape, f, wood, [-3, 0, -0.17], [3, 2.8, 0.02]);
	for (let row = 0; row < 5; row++) {
		const v = 0.14 + row * 0.5;
		box(y.shape, f, wood, [-3, v, -0.16], [3, v + 0.05, 0.32]);
		for (let i = 0; i < 31; i++) {
			const a = -2.91 + i * 0.185;
			box(
				y.shape,
				f,
				[wood, blue, dark, stone][(row * 7 + i * 3) % 4]!,
				[a, v + 0.05, 0.03],
				[a + 0.146, v + 0.35 + 0.03 * (i % 4), 0.26],
			);
		}
	}
	finer(y);
	return y;
}
export function foundation(b: Block) {
	const y = yard(),
		{ stuff, tint, seed, grain } = land[b.town.values.style];
	deck(
		y.shape,
		oblong(0, 0, size, size).line,
		[],
		-0.007,
		of(stuff, tint, seed),
		true,
		1,
		grain,
	);
	for (const span of b.town.spans) spanning(y, b.town, span);
	finer(y);
	return y;
}
export function dwelling(b: Block, id: number, near: boolean) {
	const y = yard(),
		p = b.town.plots[id]!;
	if (near) {
		built(b.town, p, y);
		finer(y);
	} else {
		const style = b.town.values.style,
			palette =
				style === "yazd"
					? colours.mud
					: style === "sanaa"
						? colours.brick
						: colours.lime;
		slab(
			y,
			b.plots[id]!,
			0,
			p.high,
			of(
				style === "yazd" ? "earth" : style === "sanaa" ? "brick" : "plaster",
				palette[p.key % palette.length]!,
			),
		);
	}
	return y;
}
export function outline(c: Court) {
	const y = yard(),
		[l, t, r, b] = c.box;
	for (const p of [
		[l, t, l + 3, b],
		[r - 8, t, r, b],
		[l + 3, t, r - 8, t + 3],
		[l + 3, b - 4, r - 8, b],
	] as const)
		slab(y, p, 0, c.height, stone);
	return y;
}
