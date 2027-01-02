/** The town on its six streets: the Greek houses (../greek-town), one row of them to each, with walls, stairs and lamps of its own; and the shore. */
import { avenue, greekTown, housing, merchants } from "../greek-town";
import { carved } from "../greek-town/joinery";
import {
	bar,
	type Built,
	built,
	frame,
	joined,
	type Of,
	type Rgb,
	turned,
} from "../house/pieces";
import {
	edgeOf,
	pier,
	quay,
	ramp,
	rampLong,
	river,
	step,
	terrace,
	town,
	upper,
} from "./plan";
import {
	barred,
	ashlar,
	block,
	dark,
	flight,
	HOME,
	lamp,
	metal,
	mid,
	pale,
	silver,
	slabs,
	tinted,
	type Yard,
	yardOf,
} from "./stone";

const wood: Of = { stuff: "timber", tint: [0.2, 0.165, 0.15] };
/** Where the row of five houses begins and ends beside the stair. */
const ROW = { from: 5.4, long: 86, front: 36, deep: 17.25 } as const;
/** Down here nothing has been in the sun: greyer, darker and a little blue. */
const sunk = ([r, g, b]: Rgb): Rgb => {
	const grey = (r + g + b) / 3;
	const own = (c: number, by: number) => (c * 0.5 + grey * 0.5) * by;
	return [own(r, 0.63), own(g, 0.65), own(b, 0.72)];
};
const carvedOnce = new Map<string, Built>();
type Details = ReturnType<typeof housing>["details"];
/** Doors, shutters and all that stands about, among what is built. */
function fitted(out: Built, details: Details) {
	for (const it of details) {
		const key = `${it.piece} ${it.colour}`;
		if (!carvedOnce.has(key)) carvedOnce.set(key, carved(it));
		joined(out, frame([it.x, it.y, it.z], it.turn), carvedOnce.get(key)!);
	}
}

/** What is left of a whole number, never less than 0: a seed may be. */
const round = (n: number, of: number) => ((n % of) + of) % of;
/** The Greek avenue without the blocks of houses behind its shops: here the river is on one side, and the hill on the other. */
function withoutBlocks(shape: Built, road: { x: number; wide: number }): Built {
	const index: number[] = [];
	for (let i = 0; i < shape.index.length; i += 3) {
		const three = shape.index.slice(i, i + 3);
		const x = three.map((k) => shape.position[k * 3]!);
		if (
			Math.min(...x) < road.x + road.wide + 2.999 &&
			Math.max(...x) > road.x - 2.999
		)
			index.push(...three);
	}
	return { ...shape, index };
}

/** One row of five houses over a street; its lamps burn beside the doors and in the courts. */
function houses(yard: Yard, seed: number, row: number, side: -1 | 1) {
	const plan = greekTown(
		{
			upper: row === town.rows ? "none" : "some",
			openHouse: { row: "south", lot: 1 + round(seed + row * 2 + side, 5) },
		},
		round(seed * 31 + row * 7 + (side + 1) * 53, 100000),
	);
	const own = {
		...plan,
		houses: plan.houses.filter(({ north }) => !north),
		stoops: plan.stoops.filter(({ z, x }) => z > 30 && x < ROW.long),
	};
	const made = housing(own);
	const y = row * town.rise;
	const [dx, dz] = [
		side > 0 ? ROW.from : -ROW.from - ROW.long,
		edgeOf(row) - town.street - ROW.front,
	];
	joined(yard.out, frame([dx, y, dz]), tinted(made.shape, sunk));
	yard.fine.push((out) => {
		const own = built();
		fitted(own, made.details);
		joined(out, frame([dx, y, dz]), tinted(own, sunk));
	});
	for (const { plot, court, entry, upper: two } of own.houses) {
		const [x, z] = [plot.x + dx, plot.z + dz];
		const high = two ? 7 : 4.3;
		const [cx, cz] = [court.x + dx, court.z + dz];
		// What is round the court: behind it, on either side, and before it.
		yard.blocks.push({ x, z, wide: plot.wide, deep: cz - z, low: y, high });
		yard.blocks.push({
			x,
			z: cz,
			wide: cx - x,
			deep: court.deep,
			low: y,
			high: 3.4,
		});
		yard.blocks.push({
			x: cx + court.wide,
			z: cz,
			wide: x + plot.wide - cx - court.wide,
			deep: court.deep,
			low: y,
			high: 3.4,
		});
		yard.blocks.push({
			x,
			z: cz + court.deep,
			wide: plot.wide,
			deep: z + plot.deep - cz - court.deep,
			low: y,
			high: 3.4,
		});
		// Light behind the lattice of the rooms over the court, or of the upper floor.
		for (const at of two ? [0.24, 0.72] : [0.3, 0.66]) {
			if (yard.chance() < 0.28) continue;
			const [wx, wy] = [cx + court.wide * at, y + (two ? 4.35 : 1.15)];
			block(
				yard,
				[wx - 0.5, wy, cz + 0.005],
				[wx + 0.5, wy + 1.05, cz + 0.05],
				{ stuff: "lamp", tint: [0.42 + 0.14 * yard.chance(), 0.25, 0.115] },
				"bd",
			);
			for (const k of [-0.5, -0.17, 0.17, 0.5])
				block(
					yard,
					[wx + k - 0.03, wy - 0.05, cz + 0.05],
					[wx + k + 0.03, wy + 1.1, cz + 0.1],
					wood,
				);
			for (const k of [-0.05, 0.5, 1.05])
				block(
					yard,
					[wx - 0.55, wy + k - 0.03, cz + 0.05],
					[wx + 0.55, wy + k + 0.03, cz + 0.1],
					wood,
					"",
				);
		}
		const [door, front] = [entry[0] + dx, z + plot.deep];
		lamp(
			yard,
			[door + (yard.chance() > 0.5 ? 1.55 : -1.55), y + 1.95, front + 0.22],
			{ much: 0.8 + 0.4 * yard.chance(), reach: 11 },
		);
		if (yard.chance() > 0.25)
			lamp(
				yard,
				[
					cx + court.wide * (0.3 + 0.4 * yard.chance()),
					y,
					cz + court.deep * 0.4,
				],
				{ post: 1.5, much: 1.1, reach: 9 },
			);
	}
}

/** The streets' ground, the walls that hold it, and the great stair through them. */
function streets(yard: Yard) {
	const { out } = yard;
	const wide = town.half;
	for (let row = 1; row <= town.rows; row++) {
		const [z, y] = [edgeOf(row), row * town.rise];
		const back = row === town.rows ? 0 : z - town.deep;
		for (const side of [-1, 1] as const) {
			const span = (from: number, to: number) =>
				(side > 0 ? [from, to] : [-to, -from]) as [number, number];
			const [a, b] = span(town.stair, wide);
			block(yard, [a, y - 0.5, z - town.street], [b, y, z], slabs(mid), "dblr");
			block(
				yard,
				[a, y - 0.5, back],
				[b, y, z - town.street],
				slabs(dark, 60),
				"dblrf",
			);
			block(
				yard,
				[a, y - town.rise - 1, z - 0.6],
				[b, y, z],
				ashlar(dark, row),
				"dbt",
			);
			block(
				yard,
				[a, y, z - 0.36],
				[b, y + 0.78, z + 0.04],
				ashlar(mid, row + 20),
			);
			block(
				yard,
				[a - 0.03, y + 0.78, z - 0.42],
				[b + 0.03, y + 0.88, z + 0.1],
				slabs(pale, 30),
			);
			// (Those above are stopped by the low wall, those below by what carries it.)
			barred(
				yard,
				[a, z - 0.45],
				[b, z + 0.42],
				y - town.rise,
				town.rise + 0.88,
			);
			for (let x = 9.4; x < wide; x += 8.6) {
				const [c, d] = span(x - 0.5, x + 0.5);
				block(
					yard,
					[c, y - town.rise - 1, z],
					[d, y - 0.4, z + 0.42],
					ashlar(mid, 90),
				);
				block(
					yard,
					[c, y - 0.4, z - 0.45],
					[d, y + 1.02, z + 0.42],
					ashlar(pale, 91),
				);
				if (Math.round((x - 9.4) / 8.6) % 2 === row % 2)
					lamp(yard, [(c + d) / 2, y + 1.02, z], {
						post: 0.5,
						much: 0.95,
						reach: 13,
					});
			}
			const [e, f] = span(wide - 0.5, wide);
			block(
				yard,
				[e, y - town.rise - 7, back],
				[f, y + 0.9, z],
				ashlar(dark, 7),
			);
			yard.blocks.push({
				x: e,
				z: back,
				wide: 0.5,
				deep: z - back,
				low: y,
				high: 0.9,
			});
		}
		// The ground behind the last row, and what the stair goes over.
		const level = row === town.rows ? 0 : z - town.deep + 13.68;
		block(
			yard,
			[-town.stair, y - 0.5, level],
			[town.stair, y, z],
			slabs(mid, 140),
			"dlrf",
		);
		const run = step.flight * step.tread;
		const [first, second] = [z + 2 * run + step.landing, z + run];
		flight(
			yard,
			[-town.stair, town.stair],
			first,
			y - town.rise,
			step.flight,
			step.rise,
			step.tread,
			slabs(pale, 128),
		);
		const half = y - town.rise / 2;
		block(
			yard,
			[-town.stair, half - 0.1, second],
			[town.stair, half, first - run],
			slabs(mid, 140),
			"dfblr",
		);
		flight(
			yard,
			[-town.stair, town.stair],
			second,
			half,
			step.flight,
			step.rise,
			step.tread,
			slabs(pale, 128),
		);
		for (const side of [-1, 1]) {
			const x = side * (town.stair + 0.26);
			for (const [from, low] of [
				[first, y - town.rise],
				[second, half],
			] as const) {
				bar(
					out,
					HOME,
					[x, low + 0.2, from + 0.1],
					[x, low + town.rise / 2 + 0.2, from - run + 0.1],
					0.5,
					1.5,
					ashlar(mid, 33),
				);
				bar(
					out,
					HOME,
					[x, low + 1.0, from + 0.1],
					[x, low + town.rise / 2 + 1.0, from - run + 0.1],
					0.62,
					0.12,
					slabs(pale, 31),
				);
				block(
					yard,
					[x - 0.36, low - 0.4, from],
					[x + 0.36, low + 1.3, from + 0.72],
					ashlar(pale, 34),
				);
				lamp(yard, [x, low + 1.3, from + 0.36], {
					post: 0.5,
					much: 1.1,
					reach: 12,
				});
			}
			block(
				yard,
				[x - 0.25, half - 0.5, second],
				[x + 0.25, half + 1.0, first - run],
				ashlar(mid, 33),
			);
			barred(
				yard,
				[x - 0.36, second - run + 0.1],
				[x + 0.36, first + 0.72],
				y - town.rise,
				town.rise + 1,
			);
		}
	}
}

/** The wall under the terrace, and the stair that goes up it on either side alike. */
function ascent(yard: Yard) {
	const { out } = yard;
	const [low, top] = [upper, terrace.y];
	block(
		yard,
		[-terrace.half, low - 1, -1],
		[terrace.half, top, 0.4],
		ashlar(dark, 51),
		"dbt",
	);
	for (const side of [-1, 1])
		for (let x = 25.5; x < terrace.half; x += 5) {
			block(
				yard,
				[side * x - 0.7, low, 0.4],
				[side * x + 0.7, top - 1.1, 1.05],
				ashlar(mid, 52),
			);
			block(
				yard,
				[side * x - 0.85, top - 1.1, 0.4],
				[side * x + 0.85, top - 0.55, 1.2],
				ashlar(pale, 53),
			);
			barred(yard, [side * x - 0.85, 0.4], [side * x + 0.85, 1.2], low, 12.8);
		}
	const [[a, b], [c, d]] = ramp.lanes as [
		readonly [number, number],
		readonly [number, number],
	];
	block(
		yard,
		[-ramp.middle, low, 0.3],
		[ramp.middle, top, d],
		ashlar(dark, 55),
		"dbt",
	);
	block(
		yard,
		[-ramp.middle, top - 0.4, 0],
		[ramp.middle, top, d],
		slabs(mid),
		"dblr",
	);
	const reach = ramp.from + rampLong;
	const long = ramp.flight * step.tread;
	barred(yard, [-ramp.middle, 0.4], [ramp.middle, d], low, top - low);
	for (const side of [-1, 1]) {
		const span = (from: number, to: number) =>
			(side > 0 ? [from, to] : [-to, -from]) as [number, number];
		// (The wall has its band only where no stair goes up along it.)
		const [m, n] = span(reach + 3, terrace.half);
		block(yard, [m, top - 0.55, 0.3], [n, top - 0.05, 1.05], ashlar(pale, 54));
		// The walls of the stair: between its two ways, and along the street.
		for (const [z, high] of [
			[d, top + 1.05 - low],
			[b, 6.72 + 1.05],
		] as const)
			barred(yard, [side * ramp.from, z], [side * reach, z + 0.3], low, high);
		for (const [[z0, z1], start, up] of [
			[[a, b], low, 1],
			[[c, d], low + 6.72, -1],
		] as const) {
			for (let n = 0; n < 2 * ramp.flight; n++) {
				const off = n * step.tread + (n >= ramp.flight ? step.landing : 0);
				const x = up > 0 ? ramp.from + off : reach - off - step.tread;
				const [e, f] = span(
					x,
					x +
						step.tread +
						(n === ramp.flight - 1 ? step.landing : 0) * (up > 0 ? 1 : 0),
				);
				const [g, h] =
					n === ramp.flight - 1 && up < 0
						? span(x - step.landing, x + step.tread)
						: [e, f];
				block(
					yard,
					[g, low, z0],
					[h, start + (n + 1) * step.rise, z1],
					slabs(pale, 128),
					"db",
				);
			}
			// Walls along its open side, in two slopes with a level piece between them.
			const z = z1 + 0.15;
			const from = up > 0 ? ramp.from : reach;
			const at = (off: number, y: number) =>
				[side * (from + up * off), y, z] as const;
			for (const [o, y] of [
				[0, start],
				[long + step.landing, start + 3.36],
			] as const) {
				bar(
					out,
					HOME,
					at(o, y + 0.35),
					at(o + long, y + 3.71),
					0.3,
					1.1,
					ashlar(mid, 56),
				);
				bar(
					out,
					HOME,
					at(o, y + 0.94),
					at(o + long, y + 4.3),
					0.42,
					0.1,
					slabs(pale, 57),
				);
			}
			const [e, f] = span(
				...([
					Math.min(from + up * long, from + up * (long + step.landing)),
					Math.max(from + up * long, from + up * (long + step.landing)),
				] as [number, number]),
			);
			block(
				yard,
				[e, start + 2.8, z - 0.15],
				[f, start + 4.3, z + 0.15],
				ashlar(mid, 56),
			);
			lamp(yard, [(e + f) / 2, start + 4.3, z], {
				post: 0.4,
				much: 1.1,
				reach: 11,
			});
		}
		const [e, f] = span(reach, reach + 3);
		block(yard, [e, low, c], [f, low + 6.72, b], ashlar(dark, 58), "dt");
		block(yard, [e, low + 6.4, c], [f, low + 6.72, b], slabs(mid), "dlrfb");
		const [g, h] = span(reach + 2.7, reach + 3);
		block(yard, [g, low + 6.72, c], [h, low + 7.7, b], ashlar(mid, 59));
		block(yard, [e, low + 6.72, b - 0.3], [f, low + 7.7, b], ashlar(mid, 59));
		lamp(yard, [side * (reach + 2.85), low + 7.7, b - 0.15], {
			post: 0.5,
			much: 1.3,
			reach: 14,
		});
		// Along the terrace's edge, and round the place that one looks out from.
		const [i, j] = span(ramp.middle, terrace.half);
		block(yard, [i, top, -0.1], [j, top + 0.85, 0.34], ashlar(mid, 61));
		barred(yard, [i, -0.18], [j, 0.42], top, 0.97);
		barred(yard, [g, c], [h, b], low, 7.7);
		barred(yard, [e, b - 0.3], [f, b], low, 7.7);
		block(yard, [i, top + 0.85, -0.18], [j, top + 0.97, 0.42], slabs(pale, 62));
		block(
			yard,
			[side * ramp.middle - 0.2, top, d - 0.36],
			[side * ramp.middle + 0.2, top + 1.3, d + 0.1],
			ashlar(pale, 63),
		);
		for (let x = 8; x < terrace.half; x += 9.4) {
			block(
				yard,
				[side * x - 0.34, top, -0.24],
				[side * x + 0.34, top + 1.12, 0.46],
				ashlar(pale, 63),
			);
			lamp(yard, [side * x, top + 1.12, 0.1], {
				post: 0.35,
				much: 0.9,
				reach: 12,
			});
		}
	}
	block(
		yard,
		[-ramp.middle, top, d - 0.3],
		[ramp.middle, top + 0.9, d],
		ashlar(mid, 64),
	);
	block(
		yard,
		[-ramp.middle, top + 0.9, d - 0.37],
		[ramp.middle, top + 1.0, d + 0.07],
		slabs(pale, 62),
	);
	yard.blocks.push({
		x: -terrace.half,
		z: -1,
		wide: terrace.half * 2,
		deep: 1.4,
		low,
		high: 13.3,
	});
}

/** The shore: its pavement and quay, the street of shops, the pier. */
function shore(yard: Yard, seed: number) {
	const [z0, z1] = [town.foot, river.from];
	const half = quay.half;
	block(yard, [-half, -0.5, z0], [half, 0, z1], slabs(mid, 200), "dblr");
	block(yard, [-half, -9, z1 - 1], [half, -0.35, z1], ashlar(dark, 71), "dbt");
	block(
		yard,
		[-half, -0.35, z1 - 0.9],
		[half, 0.12, z1 + 0.12],
		ashlar(pale, 72),
	);
	for (const side of [-1, 1]) {
		const [x0, x1] = [side * half - 0.5, side * half + 0.5];
		block(yard, [x0, -9, z0 - 8], [x1, 0.9, z1], ashlar(dark, 73));
		barred(yard, [x0, z0 - 8], [x1, z1], 0, 0.9);
	}
	for (let x = -92; x < 72; x += 9) {
		if (Math.abs(x) < 7) continue;
		turned(
			yard.out,
			HOME,
			[x, 0.12, z1 - 0.4],
			[
				[0.2, 0],
				[0.17, 0.42],
				[0.26, 0.5],
				[0.22, 0.62],
				[0, 0.66],
			],
			ashlar(mid, 74),
			10,
		);
		barred(yard, [x - 0.24, z1 - 0.64], [x + 0.24, z1 - 0.16], 0, 0.78);
		if (Math.round((x + 92) / 9) % 2)
			lamp(yard, [x + 4.5, 0.12, z1 - 0.4], { post: 2.1, much: 1, reach: 14 });
	}
	// Only the row of shops with its back to the wall: it is open to the river.
	const both = greekTown({}, round(seed, 100000));
	const plan = {
		...both,
		commercial: {
			...both.commercial,
			shops: both.commercial.shops.filter(
				({ x }) => x > both.commercial.road.x + 1,
			),
		},
	};
	const shops = avenue(plan);
	const own = withoutBlocks(shops.shape, plan.commercial.road);
	const { road, shops: lots } = plan.commercial;
	const [mx, mz] = [road.x + road.wide / 2, road.z + road.deep / 2];
	const place = { x: 42, z: 158.6 };
	const lay = (out: Built, shape: Built) => {
		const set = built();
		joined(set, frame([-mx, 0, -mz]), tinted(shape, sunk));
		joined(out, frame([place.x, 0, place.z], Math.PI / 2), set);
	};
	lay(yard.out, own);
	yard.fine.push((out) => {
		const goods = built();
		fitted(goods, shops.details);
		fitted(goods, merchants(plan).details);
		lay(out, goods);
	});
	for (const lot of lots) {
		// (A quarter of a turn: what lay along z lies along x, and what lay along x lies along -z.)
		const [x, z] = [place.x + (lot.z - mz), place.z - (lot.x - mx)];
		yard.blocks.push({
			x: x - lot.wide / 2,
			z: z - 3,
			wide: lot.wide,
			deep: 3,
			low: 0,
			high: lot.high,
		});
		// (Its counter and what is laid out on it.)
		const half = lot.wide / 2;
		barred(yard, [x - half, z], [x + half, z + 0.6], 0, 1.5);
		block(
			yard,
			[x - lot.wide / 2, 0, z - 3.06],
			[x + lot.wide / 2, lot.high, z - 3],
			ashlar(dark, 77),
			"db",
		);
		lamp(yard, [x + lot.wide * 0.32, 2.5, z + 0.5], { much: 1.2, reach: 12 });
	}
	const { x, wide, to, y } = pier;
	block(
		yard,
		[x - wide / 2, -8, z1],
		[x + wide / 2, y, to],
		ashlar(dark, 75),
		"dbt",
	);
	block(
		yard,
		[x - wide / 2 - 0.1, y - 0.3, z1],
		[x + wide / 2 + 0.1, y, to + 0.1],
		slabs(pale, 76),
		"db",
	);
	for (let k = 0; k < 6; k++)
		block(
			yard,
			[x - wide / 2, y - 0.2, z1 + 0.12 + k * 0.34],
			[x + wide / 2, -k * 0.15, z1 + 0.12 + (k + 1) * 0.34],
			slabs(pale, 76),
			"db",
		);
	for (const s of [-1, 1])
		for (const z of [174, to - 0.5])
			lamp(yard, [x + s * (wide / 2 - 0.25), y, z], {
				post: 1.9,
				much: 1.1,
				reach: 13,
			});
	bar(
		yard.out,
		HOME,
		[x + wide / 2 + 0.05, y + 0.2, to - 2.2],
		[x + wide / 2 + 0.05, y + 0.2, to - 1.8],
		0.12,
		0.5,
		metal(silver),
	);
}

export function townYards(seed: number) {
	const yards: [string, Yard][] = [];
	const add = (name: string, own: number, make: (yard: Yard) => void) => {
		const yard = yardOf(seed, own);
		make(yard);
		yards.push([name, yard]);
	};
	for (let row = 1; row <= town.rows; row++)
		for (const side of [-1, 1] as const)
			add(
				`row ${row} ${side < 0 ? "west" : "east"}`,
				row * 2 + (side > 0 ? 1 : 0),
				(yard) => houses(yard, seed, row, side),
			);
	add("streets", 40, streets);
	add("ascent", 41, ascent);
	add("shore", 42, (yard) => shore(yard, seed));
	return yards;
}
