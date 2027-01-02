/** The room: turf or clay round it, boards behind the benches, benches along both long walls, the fire on the floor, and the roof seen from below. */
import { noise2 } from "../value-noise";
import { cross, length, mix, sub, unit, type V } from "../vector";
import { beam, corner, type Of, type Works } from "../works";
import { crown, EAVES, type Plan, THICK } from "./plan";
import { ringed, sheet, stone } from "./walls";

/** What is left of a flat piece where its places are at least `least` along `sign` times the axis `k`. */
function kept(piece: readonly V[], k: 0 | 1, sign: 1 | -1, least: number) {
	const over = (p: V) => sign * p[k] - least;
	return piece.flatMap((p, i): V[] => {
		const q = piece[(i + 1) % piece.length]!;
		const [a, b] = [over(p), over(q)];
		const cut = a / (a - b);
		return [
			...(a >= 0 ? [p] : []),
			...(a * b < 0
				? [[0, 1, 2].map((n) => mix(p[n]!, q[n]!, cut)) as unknown as V]
				: []),
		];
	});
}

/** Such a piece as it is seen from below. */
function flat(out: Works, piece: readonly V[], of: Of) {
	if (piece.length < 3) return;
	const n = cross(sub(piece[2]!, piece[0]!), sub(piece[1]!, piece[0]!));
	if (length(n) < 1e-6) return;
	const first = piece.map((p) => corner(out, p, unit(n), of, [p[0], p[2]]))[0]!;
	for (let i = 2; i < piece.length; i++)
		out.index.push(first, first + i, first + i - 1);
}

export function room(out: Works, plan: Plan) {
	const {
		left,
		right,
		middle,
		half,
		wall,
		door,
		gate,
		ridge,
		seed,
		chance,
		bench,
		hearth,
	} = plan;
	const wood = (k: number, shade: number): Of => ({
		stuff: "plank",
		seed: (seed + k * 13) % 251,
		shade,
	});
	const ring = plan.outline(0, 0.16);
	const edges = [...ring, { ...ring[0]!, round: ring.at(-1)!.round + 0.16 }];
	const there = ringed(edges.at(-1)!.round);
	const rows = Array.from({ length: 13 }, (_, j) => j / 12);
	const inner = rows.flatMap((share, j) =>
		edges.map(({ p, out: way, round }): V => {
			// (It goes up as far as the roof there: a gap would let in the snow.)
			const y = share * (plan.roofAt(...p) - THICK + 0.04);
			const off =
				there(
					round,
					(r) => 0.06 * (noise2(r / 0.7, y / 0.3, seed + 51) - 0.5),
				) - (j % 2 ? 0.02 : 0);
			return [p[0] + way[0] * off, y - 0.03, p[1] + way[1] * off];
		}),
	);
	const heightOf = (i: number, j: number) => inner[j * edges.length + i]![1];
	const open = (i: number, j: number) =>
		heightOf(i, j) < gate.high - 0.25 &&
		Math.abs((edges[i]!.p[0] + edges[i + 1]!.p[0]) / 2) < gate.half &&
		edges[i]!.out[1] > 0.5;
	sheet(
		out,
		inner,
		edges.length,
		{
			stuff: plan.cover === "turf" ? "sod" : "loam",
			seed: seed % 180,
			shade: 0.95,
		},
		(i, j) => [edges[i]!.round, heightOf(i, j)],
		{ skip: open, flip: true },
	);

	// The floor, trodden hard.
	const [n, m] = [26, 12];
	const floor = Array.from({ length: (n + 1) * (m + 1) }, (_, k): V => {
		const x = mix(left - 0.05, right + 0.05, (k % (n + 1)) / n);
		const a = (Math.floor(k / (n + 1)) / m) * 2 - 1;
		return [
			x,
			0.012 * (noise2(x / 0.6, a * 4, seed + 52) - 0.5),
			middle + a * (half(Math.min(right, Math.max(left, x))) + 0.05),
		];
	});
	sheet(
		out,
		floor,
		n + 1,
		{ stuff: "loam", seed: 5, shade: 0.52 },
		(i, j) => [i * 0.4, j * 0.4],
		{ flip: true },
	);

	// Brushwood and bark on the rafters' upper side, down to the walls all round.
	const eaves = plan.outline(wall.thick + EAVES, 0.3);
	const lid = [...eaves, eaves[0]!];
	const ups = 9;
	// (From a hand outside the wall's inner face, wherever that is.)
	const off = wall.thick + EAVES;
	const start = Math.min(0.2, (off - 0.1) / (off + half(0)));
	const under = Array.from({ length: ups + 1 }, (_, k) => {
		const t = mix(start, 1, k / ups);
		return lid.map(({ p }): V => {
			const x = mix(p[0], Math.min(ridge.to, Math.max(ridge.from, p[0])), t);
			return [
				x,
				mix(wall.high, ridge.high, crown(t)) - THICK - 0.03,
				mix(p[1], middle, t),
			];
		});
	}).flat();
	const bark: Of = { stuff: "shingle", seed: 31, shade: 0.62 };
	const cell = (i: number, j: number) =>
		[
			[i, j],
			[i + 1, j],
			[i + 1, j + 1],
			[i, j + 1],
		].map(([a, b]) => under[b! * lid.length + a!]!);
	// Where the walls are low the way in goes through the roof.
	const [side, over] = [door.wide / 2 + 0.05, door.high + 0.07];
	const pierced = (i: number, j: number) => {
		const four = cell(i, j);
		return (
			four[0]![2] > middle &&
			Math.min(...four.map(([, y]) => y)) < over &&
			Math.min(...four.map(([x]) => x)) < side &&
			Math.max(...four.map(([x]) => x)) > -side
		);
	};
	sheet(out, under, lid.length, bark, (i, j) => [i * 0.3, j * 0.45], {
		skip: pierced,
		flip: true,
	});
	for (let j = 0; j < ups; j++)
		for (let i = 0; i + 1 < lid.length; i++) {
			if (!pierced(i, j)) continue;
			const four = cell(i, j);
			const within = kept(kept(four, 0, 1, -side), 0, -1, -side);
			for (const left of [
				kept(four, 0, -1, side),
				kept(four, 0, 1, side),
				kept(within, 1, 1, over),
			])
				flat(out, left, bark);
		}

	if (bench)
		for (const s of [-1, 1]) {
			const parts: [number, number][] =
				s > 0
					? [
							[left + 0.1, -gate.half - 0.1],
							[gate.half + 0.1, right - 0.1],
						]
					: [[left + 0.1, right - 0.1]];
			for (const [p, [from, to]] of parts.entries()) {
				if (to - from < 0.6) continue;
				const at = (x: number, off: number) => middle + s * (half(x) - off);
				const pieces = Math.max(1, Math.round((to - from) / 2.4));
				for (let i = 0; i < pieces; i++) {
					const [a, b] = [
						mix(from, to, i / pieces),
						mix(from, to, (i + 1) / pieces),
					];
					const k = p * 40 + i + (s > 0 ? 200 : 0);
					// Its front, its top of three broad boards, and boards against the turf at one's back.
					beam(
						out,
						[a, 0.21, at(a, bench.deep - 0.04)],
						[b, 0.21, at(b, bench.deep - 0.04)],
						[0.42, 0.05],
						{ ...wood(k, 0.7), rough: 0.006 },
					);
					for (let j = 0; j < 3; j++) {
						const off = bench.deep * ((j + 0.5) / 3);
						beam(
							out,
							[a + 0.004, 0.445, at(a, off)],
							[b - 0.004, 0.445, at(b, off)],
							[0.045, bench.deep / 3 - 0.012],
							{
								...wood(k * 3 + j, 0.8 + 0.16 * chance(k * 3 + j, 111)),
								rough: 0.005,
							},
						);
					}
					for (let j = 0; j < 3; j++)
						beam(
							out,
							[a, 0.6 + 0.25 * j, at(a, 0.07)],
							[b, 0.6 + 0.25 * j, at(b, 0.07)],
							[0.24, 0.035],
							{
								...wood(k * 5 + j, 0.62 + 0.2 * chance(k * 5 + j, 112)),
								rough: 0.006,
							},
						);
					beam(
						out,
						[a, 0, at(a, bench.deep + 0.01)],
						[a, 0.5, at(a, bench.deep + 0.01)],
						[0.09, 0.09],
						{ ...wood(k + 9, 0.6), up: [1, 0, 0] },
					);
				}
			}
		}
	if (hearth) {
		const [hx, hz] = hearth.at;
		const many = Math.round((3 * (hearth.long + hearth.wide)) / 1.05);
		for (let i = 0; i < many; i++) {
			const a = (i / many) * Math.PI * 2;
			stone(
				out,
				[
					hx + (hearth.long / 2) * Math.cos(a),
					0.055,
					hz + (hearth.wide / 2) * Math.sin(a),
				],
				0.3 + 0.12 * chance(i, 121),
				700 + i,
				plan,
			);
		}
		beam(
			out,
			[hx - hearth.long / 2 + 0.1, 0.012, hz],
			[hx + hearth.long / 2 - 0.1, 0.012, hz],
			[0.02, hearth.wide - 0.18],
			{ stuff: "loam", seed: 9, shade: 0.24 },
		);
	}
}
