/** What belongs to all the gods: the gate in the clouds, the terrace under the square, and the square with its hearth and its porches. */
import {
	type Frame,
	type P,
	board,
	frame,
	point,
	within,
} from "../house/pieces";
import {
	curtain,
	drape,
	garland,
	gifts,
	god,
	inlaidFloor,
	lampOn,
	standard,
	vessels,
} from "./adorn";
import { beams, column, pediment, roof, thickOf } from "./build";
import {
	basin,
	bed,
	bench,
	disc,
	embers,
	ring,
	thrown,
	tripod,
	water,
} from "./furnish";
import { drawn, roundFloor, strip, stripAbout, stripRound } from "./paint";
import { HEAD, SQUARE, TERRACE } from "./plan";
import { levelOf } from "./tracts";
import {
	type Yard,
	ashlar,
	bronze,
	burns,
	gilt,
	lies,
	marble,
	metal,
	pale,
	plants,
	slabs,
	smoothStone,
	stands,
	timber,
} from "./yard";

/** A porch along x that is open to both sides: columns before it, pillars and a low wall behind, and seats of stone. */
function porch(yard: Yard, f: Frame, long: number, deep: number, high: number) {
	const { out, detail } = yard;
	const of = smoothStone(marble);
	const d = thickOf("doric", high);
	const [w, z0, z1] = [long / 2, -deep / 2, deep / 2];
	for (const [k, by] of [0.36, 0].entries()) {
		board(
			out,
			f,
			[-w - 0.6 - by, k * 0.14, z0 - 0.6 - by],
			[w + 0.6 + by, (k + 1) * 0.14, z1 + 0.6 + by],
			k ? slabs(pale, 170) : of,
			{ but: "d" },
		);
		lies(yard, f, [0, 0], [w + 0.6 + by, deep / 2 + 0.6 + by], (k + 1) * 0.14);
	}
	const on = within(f, [0, 0.28, 0]);
	const bays = Math.round(long / 2.5);
	const at = (k: number) => -w + (long * k) / bays;
	for (let k = 0; k <= bays; k++) {
		column(yard, on, [at(k), z1], "doric", high, of);
		stands(yard, on, [at(k), z1], [d * 0.55, d * 0.55]);
		if (k % 2) continue;
		// Behind it every other one, square; and in the middle those that carry the ridge.
		board(
			out,
			on,
			[at(k) - d * 0.45, 0, z0 - d * 0.42],
			[at(k) + d * 0.45, high, z0 + d * 0.42],
			of,
			{ but: "td", laid: true },
		);
		for (const y of [0, high - 0.24])
			board(
				out,
				on,
				[at(k) - d * 0.55, y, z0 - d * 0.52],
				[at(k) + d * 0.55, y + 0.24, z0 + d * 0.52],
				of,
			);
		if (!k || k === bays) continue;
		column(yard, on, [at(k), 0], "ionic", high, of);
		stands(yard, on, [at(k), 0], [0.32, 0.32]);
	}
	inlaidFloor(yard, on, [-w + 0.3, w - 0.3], [z0 + 0.5, z1 - 0.75], {
		border: 0.36,
	});
	board(out, on, [-w, 0, z0 - 0.16], [w, 0.92, z0 + 0.16], ashlar(pale, 60), {
		but: "d",
		laid: true,
	});
	for (const turn of [0, Math.PI])
		strip(
			yard,
			within(on, [0, 0, z0], turn),
			[-w, w],
			[0.5, 0.86],
			0.166,
			drawn("key", "gold", yard.dyes.second),
		);
	board(out, on, [-w, 0.92, z0 - 0.22], [w, 1.02, z0 + 0.22], of);
	stands(yard, on, [0, z0], [w, 0.25]);
	const front = beams(
		yard,
		within(on, [0, 0, z1]),
		"doric",
		d,
		[-w, w],
		high,
		of,
		{ pitch: long / bays, ends: [1, 1] },
	);
	beams(yard, within(on, [0, 0, z0], Math.PI), "doric", d, [-w, w], high, of, {
		pitch: long / bays,
		ends: [1, 1],
	});
	for (const s of [1, -1]) {
		const end = within(on, [s * w, 0, 0], (s * Math.PI) / 2);
		beams(yard, end, "doric", d, [z0, z1], high, of, {
			pitch: deep / 3,
			ends: [-1, -1],
		});
	}
	// (Its ridge runs along x; roofs are made along z.)
	const along = within(on, [0, 0, 0], Math.PI / 2);
	const eaves = z1 + front.reach;
	for (const turn of [0, Math.PI])
		pediment(yard, within(along, [0, 0, 0], turn), {
			y: front.top,
			half: eaves,
			pitch: 0.26,
			z: w + front.reach - d * 0.5,
			d,
			of,
		});
	roof(
		yard,
		along,
		eaves,
		[-w - front.reach + d * 0.3, w + front.reach - d * 0.3],
		front.top,
		0.26,
	);
	for (let k = 0; k < bays; k++) {
		if (detail)
			board(
				out,
				on,
				[at(k) - 0.09, high + 0.05, z0],
				[at(k) + 0.09, high + 0.32, z1],
				timber,
				{ but: "t" },
			);
		if (k % 2 === 0)
			bench(
				yard,
				on,
				[at(k) + long / bays, z0 + 0.62],
				(long / bays) * 1.55,
				of,
			);
	}
	for (let k = 3; k < bays; k += 4) tripod(yard, on, [at(k), z0 + 1.75], 1.35);
	const each = long / bays;
	const cloth = ["madder", "indigo", "saffron", "myrtle"] as const;
	for (let k = 0; k < bays; k++) {
		const mid = at(k) + each / 2;
		// Cloths against the light behind, one here and one there drawn aside before it, and leaves from column to column.
		if (k % 2 === 1)
			drape(
				yard,
				on,
				[mid, high - 0.25, z0 + 0.1],
				[each * 0.62, 2.5],
				cloth[(k >> 1) % 4]!,
				(((k >> 1) % 3) + 1) as 1 | 2 | 3,
			);
		if (k % 4 === 0)
			curtain(
				yard,
				on,
				[at(k) + d * 0.4, at(k + 1) - d * 0.4],
				high - 0.12,
				z1 - 0.12,
				3.5,
				cloth[(k >> 2) % 4]!,
			);
		else
			garland(
				yard,
				on,
				[at(k) + d * 0.42, high - 0.5, z1 + d * 0.32],
				[at(k + 1) - d * 0.42, high - 0.5, z1 + d * 0.32],
				0.34,
			);
		if (k % 3 === 1) lampOn(yard, on, [mid, high, 1.3], 1.75);
		if (k % 4 === 2) gifts(yard, on, [mid, z0 + 0.75], 1.7);
		if (k % 5 === 3) vessels(yard, on, [at(k), z1 - 0.75], { size: 0.9 });
	}
	return on;
}

/** The round hearth in the middle of the square: Hestia's, who has no house, for this is everybody's. */
function hearth(yard: Yard, f: Frame) {
	const { out } = yard;
	const [of, edge] = [smoothStone(marble), gilt(yard, 0.05, metal(bronze))];
	[3.5, 3.16, 2.82].forEach((r, k) => {
		thrown(
			yard,
			f,
			[0, k * 0.14, 0],
			[
				[r, 0],
				[r, 0.14],
				[r, 0.14],
				[r - 0.36, 0.14],
			],
			of,
			48,
		);
		lies(yard, f, [0, 0], [r * 0.93, r * 0.93], (k + 1) * 0.14);
	});
	const on = within(f, [0, 0.42, 0]);
	disc(yard, on, [0, 0, 0], 2.5, of, 48);
	ring(yard, on, [0, 0.005, 0], [2.2, 2.3], edge);
	thrown(
		yard,
		on,
		[0, 0, 0],
		[
			[1.5, 0],
			[1.5, 0.16],
			[1.36, 0.24],
			[1.3, 0.28],
			[1.3, 0.86],
			[1.38, 0.92],
			[1.52, 0.98],
			[1.52, 1.08],
			[1.28, 1.08],
			[1.2, 0.96],
		],
		of,
		40,
	);
	thrown(
		yard,
		on,
		[0, 0.52, 0],
		[
			[1.31, 0],
			[1.325, 0.02],
			[1.325, 0.12],
			[1.31, 0.14],
		],
		edge,
		40,
	);
	disc(yard, on, [0, 1, 0], 1.24, embers, 40);
	stripRound(
		yard,
		on,
		[0, 0.006, 0],
		[1.72, 2.12],
		drawn("laurel", "gold", yard.dyes.main),
	);
	for (let k = 0; k < 8; k++) {
		const [a, b] = [k, k + 1].map((n) => (n / 8) * Math.PI * 2) as [
			number,
			number,
		];
		garland(
			yard,
			on,
			[Math.sin(a) * 1.4, 0.84, Math.cos(a) * 1.4],
			[Math.sin(b) * 1.4, 0.84, Math.cos(b) * 1.4],
			0.2,
			{ thick: 0.07 },
		);
	}
	const { chance } = yard;
	for (let k = 0; k < 9; k++) {
		const a = (k / 9) * Math.PI * 2 + chance();
		const own = within(on, [0, 1.04, 0], a);
		board(out, own, [-0.08, 0, 0.16], [0.08, 0.15, 0.95], {
			stuff: "old-wood",
			tint: [0.2, 0.17, 0.15],
		});
	}
	burns(yard, on, [0, 1.05, 0], 1.55, 17);
	// (One great fire is many that lick up beside each other.)
	for (let k = 0; k < 7; k++) {
		const [a, r] = [k * 2.4, 0.3 + 0.09 * k];
		yard.puts.fires.push({
			at: point(on, [Math.sin(a) * r, 1.03, Math.cos(a) * r]),
			high: 1.3 - 0.085 * k,
		});
	}
	stands(yard, on, [0, 0], [1.35, 1.35]);
	// A place for each of the twelve round it, and gold that runs in the floor between.
	for (const [r0, r1] of [
		[6.4, 6.52],
		[9.6, 9.86],
		[10.1, 10.18],
	] as const)
		ring(yard, f, [0, 0.006, 0], [r0, r1], edge);
	stripRound(
		yard,
		f,
		[0, 0.007, 0],
		[4.7, 5.5],
		drawn("palmettes", "gold", yard.dyes.main),
	);
	stripRound(
		yard,
		f,
		[0, 0.007, 0],
		[8.2, 9.1],
		drawn("key", "gold", yard.dyes.second),
	);
	for (let k = 0; k < 12; k++) {
		const own = within(f, [0, 0, 0], ((k + 0.5) / 12) * Math.PI * 2);
		board(out, own, [-0.045, 0, 6.52], [0.045, 0.006, 8.2], edge, {
			but: "dfblr",
		});
	}
}

export function square(yard: Yard) {
	const { out, detail } = yard;
	const f = frame([0, 0, 0]);
	const panels = slabs(marble, 240);
	for (const s of [1, -1]) {
		for (const [x0, x1, z0, z1] of [
			[10.6, 24.6, -21.6, 21.6],
			[5, 10.6, 10.6, 21.6],
			[5, 10.6, -21.6, -10.6],
		] as const)
			board(
				out,
				f,
				s > 0 ? [x0, 0, z0] : [-x1, 0, z0],
				s > 0 ? [x1, 0.003, z1] : [-x0, 0.003, z1],
				panels,
				{ but: "dfblr" },
			);
		stripAbout(
			yard,
			f,
			s > 0 ? [4.95, 25.6] : [-25.6, -4.95],
			[-23.2, 23.2],
			0.9,
			drawn("key", "grey", pale),
			0.006,
		);
		stripAbout(
			yard,
			f,
			s > 0 ? [5.95, 24.6] : [-24.6, -5.95],
			[-22.2, 22.2],
			0.42,
			drawn("wave", "red", marble),
			0.006,
		);
	}
	// (Round the hearth the floor is plain again.)
	roundFloor(yard, f, [0, 0.0045, 0], 10.35, slabs(marble, 200));
	hearth(yard, f);
	const edge = gilt(yard, 0.05, metal(bronze));
	const line = (a: P, b: P) =>
		board(out, f, [a[0], 0, a[1]], [b[0], 0.006, b[1]], edge, { but: "dfblr" });
	// Bands along the porches, and one each way from the hearth to a stair.
	for (const s of [1, -1]) {
		for (const [x, wide] of [
			[26.4, 0.16],
			[25.9, 0.07],
		] as const)
			line([s * x - wide / 2, -24], [s * x + wide / 2, 24]);
		for (const [z, wide] of [
			[24, 0.16],
			[23.5, 0.07],
		] as const) {
			line(
				[s > 0 ? 7.2 : -26.4, -z - wide / 2],
				[s > 0 ? 26.4 : -7.2, -z + wide / 2],
			);
			line(
				[s > 0 ? 7.2 : -26.4, z - wide / 2],
				[s > 0 ? 26.4 : -7.2, z + wide / 2],
			);
		}
		for (const x of [4.2, 4.55]) {
			line([s * x - 0.05, 10.2], [s * x + 0.05, 25.6]);
			line([s * x - 0.05, -25.6], [s * x + 0.05, -10.2]);
		}
		porch(
			yard,
			within(f, [s * 32.2, 0, 0.5], (-s * Math.PI) / 2),
			40,
			7.4,
			4.5,
		);
		for (const z of [1, -1])
			tripod(yard, f, [s * 6.4, z * (SQUARE.deep - 2)], 2);
		// Four of them look in from the corners, and cloths hang between.
		god(
			yard,
			s > 0 ? "poseidon" : "athena",
			f,
			[s * 11.6, -20.4],
			1.7,
			-s * 0.5,
		);
		god(
			yard,
			s > 0 ? "apollo" : "ares",
			f,
			[s * 11.6, 20.4],
			1.7,
			Math.PI + s * 0.5,
		);
		for (const [k, z] of [-9, -4.5, 4.5, 9].entries())
			standard(
				yard,
				within(f, [s * 21.6, 0, z], (-s * Math.PI) / 2),
				[0, 0],
				4.6,
				(["indigo", "saffron", "madder", "myrtle"] as const)[
					(k + (s > 0 ? 0 : 2)) % 4
				]!,
				((k % 3) + 1) as 1 | 2 | 3,
			);
		if (detail) {
			bench(yard, within(f, [s * 16.5, 0, 0], -Math.PI / 2), [-9, 0], 3.2);
			bench(yard, within(f, [s * 16.5, 0, 0], -Math.PI / 2), [9, 0], 3.2);
		}
		for (const z of [15.5, -15.5]) {
			basin(yard, f, [s * 18.5, z], [3.4, 1.9]);
			for (const x of [13.2, 23.8]) {
				bed(
					yard,
					f,
					[s * x, z],
					[1.1, 1.9],
					[
						["silver", 3],
						["white", 4],
						["violet", 2],
					],
				);
				plants(yard, x > 20 ? "olive" : "laurel", f, [s * x, z], 4.6);
			}
		}
	}
}

/** The terrace where the way turns towards the palace: water, flowers, and cypresses at the foot of the upper stair. */
export function terrace(yard: Yard, stair: number) {
	const y = levelOf(TERRACE.level);
	const f = frame([0, y, 0]);
	const z = TERRACE.from + 4.4;
	for (const s of [1, -1]) {
		basin(yard, f, [s * 17.5, z + 7.6], [5.4, 2.3], 0.5);
		thrown(
			yard,
			f,
			[s * 17.5, 0.34, z + 7.6],
			[
				[0.3, 0],
				[0.22, 0.5],
				[0.8, 0.72],
				[0.84, 0.8],
				[0.7, 0.78],
				[0.1, 0.7],
			],
			smoothStone(marble),
			24,
		);
		for (const x of [
			stair / 2 + 5,
			stair / 2 + 11,
			stair / 2 + 17,
			stair / 2 + 23,
		]) {
			bed(
				yard,
				f,
				[s * x, z - 1.6],
				[2.5, 1.3],
				[
					["white", 4],
					["silver", 3],
					["yellow", 1],
				],
			);
			plants(yard, "cypress", f, [s * x, z - 1.8], 8.5 + 1.6 * yard.chance());
		}
		bed(
			yard,
			f,
			[s * 29.6, z + 8.2],
			[2.2, 3.4],
			[
				["violet", 4],
				["white", 3],
				["silver", 2],
			],
		);
		plants(yard, "olive", f, [s * 29.6, z + 8.2], 5.4);
		god(yard, "nike", f, [s * (stair / 2 + 2.5), TERRACE.from + 2.6], 1.5);
		tripod(yard, f, [s * (stair / 2 + 1.2), TERRACE.from + 5.6], 1.8);
		for (const [k, x] of [10, 14.5, 19, 23.5].entries())
			standard(
				yard,
				f,
				[s * x, TERRACE.to - 3.2],
				4.4,
				(["madder", "saffron", "indigo", "myrtle"] as const)[k]!,
				((k % 3) + 1) as 1 | 2 | 3,
			);
		inlaidFloor(
			yard,
			f,
			s > 0 ? [5.6, 26] : [-26, -5.6],
			[z + 11.4, TERRACE.to - 5],
			{ border: 0.8 },
		);
	}
	stripAbout(
		yard,
		f,
		[-5, 5],
		[TERRACE.from + 1, TERRACE.to - 1.4],
		0.5,
		drawn("key", "grey", pale),
		0.006,
	);
	// What runs over in the basins comes out of the wall under the edge, and falls into the clouds.
	for (const x of [-12, -21.5]) {
		const mouth = within(f, [x, -1.5, TERRACE.to]);
		const of = smoothStone(marble);
		board(yard.out, mouth, [-1.4, -0.3, -0.1], [1.4, 1, 0.1], of, {
			but: "b",
		});
		board(
			yard.out,
			mouth,
			[-0.85, 0.1, 0.1],
			[0.85, 0.7, 0.11],
			{ stuff: "plaster", tint: [0.13, 0.13, 0.13] },
			{ but: "b" },
		);
		board(yard.out, mouth, [-1.03, -0.14, 0.1], [1.03, 0.06, 0.8], of, {
			but: "b",
		});
		for (const s of [1, -1])
			board(
				yard.out,
				mouth,
				[s > 0 ? 0.85 : -1.03, 0.06, 0.1],
				[s > 0 ? 1.03 : -0.85, 0.3, 0.8],
				of,
				{ but: "bd" },
			);
		board(yard.out, mouth, [-0.85, 0.06, 0.1], [0.85, 0.2, 0.82], water, {
			but: "dblr",
		});
		yard.puts.falls.push({
			at: point(mouth, [0, 0.19, 0.82]),
			out: [0, 0, 1],
			half: 0.85,
			flow: 1.1,
		});
	}
	// Where one comes up from the clouds: a bench to look back from.
	bench(yard, f, [-9, TERRACE.to - 1.6], 4.2);
	bench(yard, f, [HEAD[0] + 14.5, TERRACE.to - 1.6], 4.2);
}
