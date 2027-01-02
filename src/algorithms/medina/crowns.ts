/** What stands up over the roofs: wind towers, screened rooms, minarets. */
import {
	bar,
	box,
	deck,
	dome,
	facing,
	of,
	pierced,
	polygon,
	prism,
	put,
	recess,
	shade,
	HOME,
	turned,
	type At,
	type Hole,
	type Of,
	type Rgb,
	type Yard,
} from "./build";
import { quad } from "../house/pieces";
import { far, inset, sidesOf } from "./ground";

const gypsum: Rgb = [0.885, 0.86, 0.79];
/**
 * A wind tower on any outline: plain below, and above it slits for the wind on every side, between ribs, under small white
 * arches. Poles that hold it together stick out, for whoever mends it to stand on.
 */
export function windTower(
	{ shape }: Yard,
	line: readonly At[],
	{
		foot,
		high,
		vents,
		clay,
		brick,
		chance,
		plain = false,
		head = gypsum,
	}: {
		foot: number;
		high: number;
		/** Metres that the slits are high. */
		vents: number;
		clay: Rgb;
		brick: Rgb;
		chance: () => number;
		/** Seen only from afar. */
		plain?: boolean;
		/** What the small arches over the slits are painted. */
		head?: Rgb;
	},
) {
	const wall = of("earth", clay);
	const top = foot + high;
	const low = top - vents - 0.5;
	const light = of("plaster", head);
	const dark = of("dark", [0.1, 0.09, 0.08]);
	for (const [a, b] of sidesOf(line)) {
		const f = facing(a, b);
		const long = far(a, b);
		pierced(shape, f, [0, long], [foot - 0.4, low], [], wall);
		const many = Math.max(1, Math.round((long - 0.16) / (plain ? 0.6 : 0.4)));
		const pitch = (long - 0.16) / many;
		const holes = Array.from({ length: many }, (_, k): Hole => ({
			x: 0.08 + pitch * (k + 0.5),
			y: low + 0.12,
			wide: pitch - (plain ? 0.16 : 0.13),
			high: vents,
			head: "round",
		}));
		if (plain) {
			pierced(shape, f, [0, long], [low, top], [], wall);
			for (const it of holes)
				box(
					shape,
					f,
					dark,
					[it.x - it.wide / 2, it.y, 0],
					[it.x + it.wide / 2, it.y + it.high - 0.1, 0.02],
					"bdlr",
				);
			continue;
		}
		pierced(shape, f, [0, long], [low, top - 0.52], [], dark, -0.42);
		for (const it of holes) {
			// (The shaft has walls between, thin ones: they are what one sees.)
			recess(shape, f, it, 0.4, wall, dark, 0, 3);
		}
		pierced(shape, f, [0, long], [low, low + 0.12], [], wall);
		for (let k = 0; k <= many; k++) {
			const [before, after] = [holes[k - 1], holes[k]];
			pierced(
				shape,
				f,
				[
					before ? before.x + before.wide / 2 : 0,
					after ? after.x - after.wide / 2 : long,
				],
				[low + 0.12, low + vents - 0.2],
				[],
				wall,
			);
		}
		pierced(
			shape,
			f,
			[0, long],
			[low + vents - 0.2, low + vents + 0.2],
			holes.map((it) => ({ ...it, y: low + vents - 0.2, high: 0.32 })),
			light,
			0,
			3,
		);
		pierced(shape, f, [0, long], [low + vents + 0.2, top - 0.12], [], wall);
		if (pitch > 0.3)
			for (const [i, it] of holes.entries())
				if (i < many - 1)
					box(
						shape,
						f,
						light,
						[it.x + pitch / 2 - 0.022, low + 0.12, 0],
						[it.x + pitch / 2 + 0.022, low + vents - 0.2, 0.035],
						"bd",
					);
		for (const y of [low + vents * 0.3, low + vents * 0.68])
			for (
				let x = pitch * (0.9 + chance());
				x < long - 0.15;
				x += pitch * (2 + Math.floor(chance() * 2))
			) {
				const at = 0.08 + Math.round((x - 0.08) / pitch) * pitch;
				if (at > 0.1 && at < long - 0.1)
					bar(
						shape,
						f,
						[at, y, -0.2],
						[at + (chance() - 0.5) * 0.08, y + 0.03, 0.32 + chance() * 0.35],
						0.055,
						0.055,
						of("timber", [0.4, 0.31, 0.235], 9),
					);
			}
		for (const [y, out] of [
			[low, 0.05],
			[top - 0.12, 0.05],
		] as const)
			box(
				shape,
				f,
				of("brick", brick),
				[-out, y - 0.07, 0],
				[long + out, y + 0.05, out],
				"b",
			);
	}
	let y = top - 0.02;
	const trim = of("brick", shade(brick, 1.04));
	for (const [out, high_] of plain
		? ([[0.16, 0.24]] as const)
		: ([
				[0.07, 0.09],
				[0.13, 0.08],
				[0.2, 0.12],
			] as const)) {
		const own = inset(line, -out);
		for (const [a, b] of sidesOf(own))
			pierced(shape, facing(a, b), [0, far(a, b)], [y, y + high_], [], trim);
		deck(shape, own, [], y, trim, false, 0.7);
		y += high_;
		deck(shape, own, [], y, trim);
	}
}

/** One stage of a tower: `sides` of 0 is a round one. A gallery stands about its top. */
export type Stage = {
	sides: number;
	wide: readonly [number, number];
	high: number;
	of: Of;
	gallery?: { out: number; of: Of; rail: Of; roof?: boolean };
	/** White lines that run to and fro about it. */
	bands?: Of;
	windows?: Of;
};
export function minaret(
	it: Yard,
	at: At,
	foot: number,
	stages: readonly Stage[],
	cap: { r: number; high: number; of: Of; keel?: number; ribs?: Of },
) {
	const { shape } = it;
	let y = foot;
	for (const {
		sides,
		wide,
		high,
		of: own,
		gallery,
		bands,
		windows,
	} of stages) {
		const many = sides || 20;
		const [r0, r1] = wide;
		if (sides) prism(shape, at, sides, [r0, r1], [y, y + high], own);
		else
			turned(
				shape,
				HOME,
				[at[0], y, at[1]],
				[
					[r0, 0],
					[(r0 + r1) / 2, high / 2],
					[r1, high],
				],
				own,
				20,
			);
		const rowsOf = (t: number) => r0 + (r1 - r0) * t;
		if (bands)
			for (let row = 0; row * 0.85 + 0.75 < high; row++) {
				const [y0, r] = [
					y + 0.22 + row * 0.85,
					rowsOf((0.22 + row * 0.85) / high),
				];
				const line = polygon(
					at,
					many,
					(sides ? r : r / Math.cos(Math.PI / many)) + 0.02,
				);
				for (const [a, b] of sidesOf(line))
					zigzag(it, a, b, y0, 0.5, bands, row % 3);
			}
		if (windows)
			for (const [i, [a, b]] of sidesOf(
				polygon(at, many, rowsOf(0.5)),
			).entries()) {
				if (many > 8 && i % 5) continue;
				const long = far(a, b);
				const w = Math.min(0.55, long * 0.4);
				const f = facing(a, b);
				const hole: Hole = {
					x: long / 2,
					y: y + high * 0.42,
					wide: w,
					high: w * 2.6,
					head: "round",
				};
				recess(shape, f, hole, 0.02, own, windows, 0.05);
			}
		y += high;
		if (gallery) {
			const { out, of: stone, rail, roof } = gallery;
			const shapeOf = (r: number) => polygon(at, many, r);
			// Row over row, each further out: that is all that carries it.
			const rows = 4;
			for (let k = 0; k < rows; k++) {
				const [a, b] = [r1 + (out * k) / rows, r1 + (out * (k + 1)) / rows];
				prism(
					shape,
					at,
					many,
					[a + 0.02, b],
					[y - 0.9 + (0.9 * k) / rows, y - 0.9 + (0.9 * (k + 0.7)) / rows],
					stone,
				);
				prism(
					shape,
					at,
					many,
					[b, b],
					[
						y - 0.9 + (0.9 * (k + 0.7)) / rows,
						y - 0.9 + (0.9 * (k + 1)) / rows,
					],
					stone,
				);
			}
			deck(shape, shapeOf(r1 + out), [], y, stone);
			prism(shape, at, many, [r1 + out, r1 + out], [y, y + 0.95], rail);
			prism(
				shape,
				at,
				many,
				[r1 + out + 0.04, r1 + out + 0.04],
				[y + 0.95, y + 1.05],
				stone,
			);
			deck(
				shape,
				shapeOf(r1 + out + 0.04),
				[shapeOf(r1 + out - 0.1)],
				y + 1.05,
				stone,
			);
			const inner = shapeOf(r1 + out - 0.1);
			for (const [a, b] of sidesOf(inner))
				pierced(shape, facing(b, a), [0, far(a, b)], [y, y + 1.05], [], stone);
			if (roof) {
				for (const [x, z] of shapeOf(r1 + out - 0.08))
					bar(
						shape,
						HOME,
						[x, y + 1, z],
						[x, y + 2.5, z],
						0.08,
						0.08,
						rail,
						[1, 0, 0],
					);
				prism(
					shape,
					at,
					many,
					[r1 + out + 0.25, r1 * 0.9],
					[y + 2.5, y + 2.95],
					rail,
				);
				deck(shape, shapeOf(r1 + out + 0.25), [], y + 2.5, rail, false, 0.6);
			}
		}
	}
	turned(
		shape,
		HOME,
		[at[0], y - 0.05, at[1]],
		[
			[cap.r * 1.08, 0],
			[cap.r * 1.1, 0.16],
			[cap.r, 0.2],
		],
		cap.of,
		20,
	);
	dome(shape, at, y + 0.12, cap.r, cap.high, cap.of, {
		sides: 20,
		keel: cap.keel ?? 0,
	});
	if (cap.ribs)
		for (let k = 0; k < 10; k++) {
			const a = (k / 10) * Math.PI * 2;
			const p = (t: number): [number, number, number] => [
				at[0] + Math.cos(a) * (cap.r + 0.015) * Math.cos((t * Math.PI) / 2),
				y + 0.12 + (cap.high + 0.015) * Math.sin((t * Math.PI) / 2),
				at[1] + Math.sin(a) * (cap.r + 0.015) * Math.cos((t * Math.PI) / 2),
			];
			for (let i = 0; i < 5; i++)
				bar(shape, HOME, p(i / 5), p((i + 1) / 5), 0.07, 0.04, cap.ribs, [
					Math.cos(a),
					0.3,
					Math.sin(a),
				]);
		}
	put(
		it,
		"alem",
		HOME,
		[at[0], y + 0.1 + cap.high * (1 + (cap.keel ?? 0) * 0.18), at[1]],
		{ scale: Math.max(0.8, cap.r * 0.8) },
	);
	return y + cap.high;
}

/** A line that runs up and down along a side, between two that run level: laid on in lime. `kind`: one, two crossed, lozenges apart, or (3) none, only the two. */
export function zigzag(
	{ shape }: Yard,
	a: At,
	b: At,
	y: number,
	high: number,
	stuff: Of,
	kind = 0,
	proud = 0.02,
) {
	const f = facing(a, b);
	const long = far(a, b);
	if (long < 0.3) return;
	const line = 0.055;
	for (const at of [y, y + high - line])
		box(shape, f, stuff, [0, at, 0], [long, at + line, proud], "blr");
	if (kind === 3) return;
	const [low, up] = [y + line + 0.03, y + high - line - 0.03];
	const many = Math.max(1, Math.round(long / (kind === 2 ? 0.74 : 0.56)));
	const pitch = long / many;
	const stroke = (
		x0: number,
		y0: number,
		x1: number,
		y1: number,
		w = 0.075,
	) => {
		const l = Math.hypot(x1 - x0, y1 - y0);
		const [dx, dy] = [(-(y1 - y0) / l) * (w / 2), ((x1 - x0) / l) * (w / 2)];
		shapeQuad(
			shape,
			f,
			[
				[x0 - dx, y0 - dy],
				[x1 - dx, y1 - dy],
				[x1 + dx, y1 + dy],
				[x0 + dx, y0 + dy],
			],
			proud,
			stuff,
		);
	};
	const mid = (low + up) / 2;
	for (let k = 0; k < many; k++) {
		const [x0, x1, x2] = [k * pitch, (k + 0.5) * pitch, (k + 1) * pitch];
		if (kind === 2) {
			const w = Math.min(pitch * 0.42, 0.24);
			for (const s of [-1, 1]) {
				stroke(x1 + s * w, mid, x1, up, 0.06);
				stroke(x1, low, x1 + s * w, mid, 0.06);
			}
			shapeQuad(
				shape,
				f,
				[
					[x1 - 0.06, mid],
					[x1, mid - 0.07],
					[x1 + 0.06, mid],
					[x1, mid + 0.07],
				],
				proud,
				stuff,
			);
		} else {
			stroke(x0, low, x1, up);
			stroke(x1, up, x2, low);
			if (kind === 1) {
				stroke(x0, up, x1, low);
				stroke(x1, low, x2, up);
			}
		}
	}
}
function shapeQuad(
	shape: Yard["shape"],
	f: ReturnType<typeof facing>,
	four: readonly (readonly [number, number])[],
	z: number,
	stuff: Of,
) {
	const area = four.reduce((sum, [x, y], i) => {
		const [u, v] = four[(i + 1) % 4]!;
		return sum + x * v - u * y;
	}, 0);
	const all = (area > 0 ? four : four.toReversed()).map(
		([x, y]) => [x, y, z] as const,
	) as unknown as [
		[number, number, number],
		[number, number, number],
		[number, number, number],
		[number, number, number],
	];
	quad(shape, f, all, stuff);
}

/** A light room of wood on a roof, all of slats, for sleeping in where the air moves. */
export function screenedRoom(
	{ shape }: Yard,
	line: readonly At[],
	roof: number,
	high: number,
	wood: Rgb,
) {
	const [slats, post] = [of("slats", wood, 3), of("timber", shade(wood, 0.85))];
	for (const [a, b] of sidesOf(line)) {
		const f = facing(a, b);
		const long = far(a, b);
		pierced(shape, f, [0, long], [roof, roof + high], [], slats);
		const many = Math.max(1, Math.round(long / 1.1));
		for (let k = 0; k <= many; k++)
			box(
				shape,
				f,
				post,
				[(k * long) / many - 0.045, roof, 0],
				[(k * long) / many + 0.045, roof + high, 0.045],
				"bd",
			);
		for (const y of [roof + 0.05, roof + high * 0.42, roof + high - 0.1])
			box(shape, f, post, [0, y, 0], [long, y + 0.09, 0.05], "blr");
	}
	const eaves = inset(line, -0.28);
	for (const [a, b] of sidesOf(eaves))
		pierced(
			shape,
			facing(a, b),
			[0, far(a, b)],
			[roof + high, roof + high + 0.12],
			[],
			post,
		);
	deck(shape, eaves, [], roof + high, post, false, 0.6);
	deck(
		shape,
		eaves,
		[],
		roof + high + 0.12,
		of("plaster", [0.72, 0.68, 0.61], 7),
	);
}
