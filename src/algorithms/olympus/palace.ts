/** The palace of Zeus: the greatest of the halls, with an empty throne under the open sky. */
import { bar, board, type Frame, type P, within } from "../house/pieces";
import { rounded, swept } from "../house/swept";
import type { V } from "../vector";
import { column, finial, overOf, thickOf } from "./build";
import {
	ashlar,
	bronze,
	gilt,
	gold,
	grey,
	marble,
	metal,
	pale,
	smoothStone,
	stands,
	timber,
	type Yard,
} from "./yard";
import {
	carpet,
	drape,
	garland,
	gifts,
	god,
	inlaidFloor,
	lampOn,
	vessels,
} from "./adorn";
import { dais, plate, thrown, tripod, water } from "./furnish";
import { hall } from "./hall";

/** The thunder that he holds: a bundle of tongues that go out both ways, bound in the middle. */
function thunderbolt(yard: Yard, f: Frame, long: number) {
	const of = gilt(yard, 0, metal(gold));
	for (const way of [1, -1])
		for (let k = 0; k < 3; k++) {
			const a = (k / 3) * Math.PI * 2;
			const [s, c] = [Math.sin(a), Math.cos(a)];
			const line = [0, 0.2, 0.42, 0.6, 0.8, 1].map((t, i): V => {
				const out = long * (0.1 * Math.sin(t * 2.6) + (i % 2 ? 0.045 : 0));
				return [s * out, way * t * long * 0.5, c * out];
			});
			swept(yard.out, f, line, rounded(1, 6), of, {
				up: [1, 0, 0.3],
				taper: (t) => [long * (0.07 - 0.062 * t), long * (0.07 - 0.062 * t)],
			});
		}
	thrown(
		yard,
		f,
		[0, -long * 0.09, 0],
		[
			[long * 0.05, 0],
			[long * 0.075, long * 0.03],
			[long * 0.06, long * 0.09],
			[long * 0.075, long * 0.15],
			[long * 0.05, long * 0.18],
		],
		of,
		14,
	);
}
/** A throne for one who is nine metres high as he sits: empty. */
function throne(yard: Yard, f: Frame) {
	const { out, detail } = yard;
	const [wood, edge] = [
		{ stuff: "timber", tint: [0.33, 0.27, 0.215] } as const,
		gilt(yard, 0, metal(gold)),
	];
	const ivory = smoothStone([0.8, 0.765, 0.685], 12);
	const [w, d, seat, back] = [2.3, 2, 3, 8.2];
	for (const x of [1, -1])
		for (const z of [1, -1]) {
			const high = z < 0 ? back : 4.7;
			board(
				out,
				f,
				[x * w - 0.24, 0, z * d - 0.24],
				[x * w + 0.24, high, z * d + 0.24],
				wood,
				{ but: "d" },
			);
			for (const y of [
				0,
				0.9,
				seat - 0.4,
				...(z < 0 ? [5.6, back - 0.3] : [4.4]),
			])
				board(
					out,
					f,
					[x * w - 0.3, y, z * d - 0.3],
					[x * w + 0.3, y + 0.24, z * d + 0.3],
					edge,
				);
		}
	board(out, f, [-w, seat - 0.34, -d], [w, seat, d], wood);
	board(out, f, [-w + 0.3, seat, -d + 0.3], [w - 0.3, seat + 0.24, d + 0.12], {
		stuff: "cloth",
		tint: [0.42, 0.33, 0.37],
		seed: 9,
	});
	board(
		out,
		f,
		[-w + 0.24, 0.5, -d + 0.1],
		[w - 0.24, seat - 0.34, d - 0.14],
		ivory,
		{ but: "td", laid: true },
	);
	board(
		out,
		f,
		[-w + 0.24, seat, -d - 0.1],
		[w - 0.24, back - 0.7, -d + 0.1],
		ivory,
		{ laid: true },
	);
	board(
		out,
		f,
		[-w - 0.3, back - 0.7, -d - 0.16],
		[w + 0.3, back - 0.3, -d + 0.16],
		edge,
	);
	for (const x of [1, -1]) {
		board(
			out,
			f,
			[x * w - 0.28, 4.42, -d],
			[x * w + 0.28, 4.66, d + 0.4],
			wood,
		);
		finial(yard, within(f, [x * w, back + 0.1, -d]), 1.1, edge);
	}
	finial(yard, within(f, [0, back - 0.2, -d]), 1.9, edge);
	if (detail)
		for (let k = 0; k < 5; k++) {
			const x = (k - 2) * 0.74;
			board(
				out,
				f,
				[x - 0.05, seat + 0.5, -d + 0.1],
				[x + 0.05, back - 0.9, -d + 0.15],
				edge,
			);
			board(
				out,
				f,
				[x - 0.05, 0.7, d - 0.14],
				[x + 0.05, seat - 0.5, d - 0.1],
				edge,
			);
		}
	// A stool for his feet.
	board(out, f, [-1.5, 0.24, d + 0.6], [1.5, 0.75, d + 2.1], wood);
	board(out, f, [-1.6, 0.75, d + 0.5], [1.6, 0.86, d + 2.2], edge);
	for (const x of [1.3, -1.3])
		board(out, f, [x - 0.14, 0, d + 0.7], [x + 0.14, 0.24, d + 2], edge, {
			but: "d",
		});
	thunderbolt(yard, within(f, [w + 0.02, 6.4, d * 0.4]), 3.3);
	stands(yard, f, [0, 0.8], [w + 0.4, d + 1.3]);
}

export const palaceForm = { nx: 8, nz: 17, high: 11, apart: 2.32 } as const;
export function palace(yard: Yard, f: Frame) {
	const { out, detail } = yard;
	const stone = smoothStone(marble);
	const d = thickOf("doric", palaceForm.high);
	const apart = palaceForm.apart * d;
	const made = hall(yard, f, {
		...palaceForm,
		order: "doric",
		steps: 7,
		of: stone,
		wall: ashlar(pale, 60),
		in: [apart, apart * 1.7, apart * 1.7],
		porch: 5,
		door: [6, 8.6],
		sky: [4.6, -9, 13],
		pitch: 0.25,
	});
	const { on, inside } = made;
	// Two rows of slender columns that carry the ceiling, and leave a broad way between them.
	const high = palaceForm.high;
	const [x, many] = [inside.half * 0.62, 9];
	const own = high - overOf("ionic", high) * 0.45;
	const long: P = [inside.from + 3, inside.to - 3];
	for (const side of [1, -1]) {
		for (let k = 0; k < many; k++) {
			const at: P = [
				side * x,
				long[0] + ((long[1] - long[0]) * k) / (many - 1),
			];
			column(yard, on, at, "ionic", own, stone);
			stands(yard, on, at, [0.8, 0.8]);
			if (detail && k % 2 === 1)
				tripod(yard, on, [side * (x - 1.9), at[1]], 1.7);
		}
		board(
			out,
			on,
			[side * x - 0.5, own, inside.from],
			[side * x + 0.5, high + 0.02, inside.to],
			stone,
			{ but: "t", laid: true },
		);
		// Along the walls the gods sit when he calls them in.
		if (detail)
			for (let k = 0; k < 6; k++) {
				const z = long[0] + 4.5 + ((long[1] - long[0] - 7) * k) / 5;
				seat(
					yard,
					within(on, [side * (inside.half - 1.3), 0, z], -side * Math.PI * 0.5),
				);
			}
	}
	// The floor under the sky: a shallow pool that has it in it, and bands of gold round that.
	const pool = { half: 3.1, from: -7.2, to: 9.4 };
	const inlay = gilt(yard, 0.05, metal(bronze));
	board(
		out,
		on,
		[-pool.half, -0.02, pool.from],
		[pool.half, 0.006, pool.to],
		water,
		{ but: "dfblr" },
	);
	for (const [by, wide] of [
		[0, 0.34],
		[0.55, 0.08],
		[0.75, 0.08],
	] as const)
		for (const [a, b] of [
			[
				[-pool.half - by - wide, pool.from - by - wide],
				[pool.half + by + wide, pool.from - by],
			],
			[
				[-pool.half - by - wide, pool.to + by],
				[pool.half + by + wide, pool.to + by + wide],
			],
			[
				[-pool.half - by - wide, pool.from - by],
				[-pool.half - by, pool.to + by],
			],
			[
				[pool.half + by, pool.from - by],
				[pool.half + by + wide, pool.to + by],
			],
		] as const)
			board(
				out,
				on,
				[a[0], 0, a[1]],
				[b[0], by ? 0.007 : 0.1, b[1]],
				by ? inlay : stone,
				{ but: "d" },
			);
	stands(
		yard,
		on,
		[0, (pool.from + pool.to) / 2],
		[pool.half + 0.34, (pool.to - pool.from) / 2 + 0.34],
	);
	// The throne, on steps, before a curtain that hides the wall.
	const z = inside.from + 6;
	const up = dais(yard, on, [0, z + 0.6], [5.2, 5], 6, smoothStone(grey));
	throne(yard, within(on, [0, up, z - 0.4]));
	for (const side of [1, -1])
		tripod(yard, within(on, [0, up, 0]), [side * 4, z + 4], 2.3);
	const folds = detail > 1 ? 46 : 16;
	const cloth = { stuff: "cloth", tint: [0.4, 0.31, 0.36], seed: 21 } as const;
	for (let k = 0; k < folds; k++) {
		const cx = (k / folds - 0.5) * 2 * (x - 0.7);
		const each = (2 * (x - 0.7)) / folds;
		thrown(
			yard,
			on,
			[cx + each / 2, 0.06, inside.from + 0.55],
			[
				[each * 0.72, 0],
				[each * 0.62, 5],
				[each * 0.56, 9.1],
			],
			cloth,
			10,
		);
	}
	bar(
		out,
		on,
		[-x, 9.3, inside.from + 0.55],
		[x, 9.3, inside.from + 0.55],
		0.22,
		0.22,
		gilt(yard, 0.1, timber),
	);
	// From the ceiling cloths hang between the columns, and lamps; a carpet goes round the pool and up to him.
	const cloths = ["indigo", "madder", "saffron", "indigo"] as const;
	for (const side of [1, -1]) {
		const row = within(on, [side * x, 0, 0], (-side * Math.PI) / 2);
		for (let k = 0; k < many - 1; k++) {
			const at =
				side * (long[0] + ((long[1] - long[0]) * (k + 0.5)) / (many - 1));
			if (k % 2)
				drape(
					yard,
					row,
					[at, own - 0.5, 0],
					[2, 5.6],
					cloths[(k >> 1) % 4]!,
					(((k >> 1) % 3) + 1) as 1 | 2 | 3,
				);
			else
				garland(
					yard,
					row,
					[at - 1.5, own - 1.3, 0.1],
					[at + 1.5, own - 1.3, 0.1],
					0.7,
					{ thick: 0.16 },
				);
			lampOn(
				yard,
				on,
				[side * (x + (inside.half - x) * 0.5), high, side * at],
				5.4,
				12,
			);
		}
		carpet(
			yard,
			on,
			side > 0
				? [pool.half + 1.05, pool.half + 2.85]
				: [-pool.half - 2.85, -pool.half - 1.05],
			[z + 7.2, inside.to - 0.6],
		);
		gifts(yard, on, [side * 7.4, z + 5.4], 2.4);
		vessels(yard, on, [side * 9.4, z + 3.4], { size: 1.7, many: 5 });
		inlaidFloor(
			yard,
			on,
			side > 0 ? [x + 1, inside.half - 2] : [-inside.half + 2, -x - 1],
			[inside.from + 1.6, inside.to - 1.4],
			{ border: 0.5 },
		);
	}
	inlaidFloor(yard, on, [-x + 1.1, x - 1.1], [pool.to + 1.3, inside.to - 0.6], {
		border: 0.7,
	});
	// He himself, and victory, stand by the way in.
	god(yard, "zeus", f, [-7.6, made.l + 5.4], 2.3, 0.25);
	god(yard, "nike", f, [7.6, made.l + 5.4], 2.1, -0.25);
	// Fires before the door,
	for (const side of [1, -1])
		tripod(yard, on, [side * 5.4, made.l + 0.1 - apart * 0.5], 1.9);
	return made;
}
/** A seat with a back, of marble, that looks along +z. */
export function seat(yard: Yard, f: Frame) {
	const { out } = yard;
	const [stone, edge] = [
		smoothStone(marble, 4),
		gilt(yard, 0.08, smoothStone(pale)),
	];
	board(out, f, [-0.42, 0, -0.4], [0.42, 0.46, 0.36], stone, {
		but: "d",
		laid: true,
	});
	board(out, f, [-0.46, 0.46, -0.44], [0.46, 0.54, 0.4], stone);
	plate(
		yard,
		within(f, [0, 0.54, -0.38]),
		[
			[-0.44, 0],
			[0.44, 0],
			[0.44, 0.72],
			[0.28, 0.98],
			[-0.28, 0.98],
			[-0.44, 0.72],
		],
		0.1,
		stone,
	);
	for (const side of [1, -1])
		board(
			out,
			f,
			[side * 0.4 - 0.06, 0.54, -0.36],
			[side * 0.4 + 0.06, 0.8, 0.34],
			stone,
			{ but: "d" },
		);
	board(out, f, [-0.3, 1.2, -0.33], [0.3, 1.24, -0.31], edge);
	stands(yard, f, [0, 0], [0.48, 0.46]);
}
