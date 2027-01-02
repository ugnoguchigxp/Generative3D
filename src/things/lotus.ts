import {
	bent,
	line,
	meshOf,
	rounds,
	solid,
	type Solid,
	spun,
	swept,
} from "../algorithms/solid";
import {
	about,
	add,
	cross,
	mix,
	sub,
	unit,
	type V,
} from "../algorithms/vector";
import { thing } from "./kit/thing";

/** Its rows of petals from the outermost in: how many, how long and wide each is as a share of the flower, and how far it leans out when it is open and when it is a bud, in radians from upright. */
const rows = [
	{ many: 6, long: 0.56, wide: 0.29, open: 1.4, shut: 0.3 },
	{ many: 6, long: 0.58, wide: 0.29, open: 1.04, shut: 0.22 },
	{ many: 6, long: 0.52, wide: 0.27, open: 0.7, shut: 0.15 },
	{ many: 4, long: 0.44, wide: 0.24, open: 0.34, shut: 0.08 },
] as const;
/** Steps along a petal and across it, and how thick it is as a share of the flower. */
const [ALONG, ACROSS, THIN] = [6, 4, 0.008];
/** How long the filaments are and how high the pod in their middle, as shares of the flower. */
const [POD, THREAD] = [0.13, 0.15];

/** A petal that is hollow towards the middle and comes to a point: both its sides. */
function petal(
	out: Solid,
	[long, wide]: readonly [number, number],
	[from, lean, turn]: readonly [number, number, number],
	thin: number,
) {
	/** `u` from its foot to its point, `v` from -1 to 1 across it. */
	const at = (u: number, v: number): V => {
		const half =
			(wide / 2) *
			(0.24 + 0.76 * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.72)) ** 0.8) *
			Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.42) / 0.58) ** 2.3));
		// (It leans out at its foot, and its point comes up again.)
		const curl = lean * (1 - 0.42 * u * u);
		const along = long * u;
		const hollow = 0.44 * half * v * v + 0.05 * long * Math.sin(Math.PI * u);
		const [s, c] = [Math.sin(curl), Math.cos(curl)];
		const outward = from + along * s - hollow * c;
		const up = along * c + hollow * s;
		return about([0, 1, 0], turn, [outward, up, half * v]);
	};
	const h = 1e-3;
	for (const side of [1, -1] as const) {
		const first = out.position.length / 3;
		for (let i = 0; i <= ALONG; i++)
			for (let k = 0; k <= ACROSS; k++) {
				// (The very point is one place: a little before it there still is a surface to look from.)
				const [u, v] = [i / ALONG, (k / ACROSS) * 2 - 1];
				const w = Math.min(0.97, Math.max(h, u));
				const look = unit(
					cross(
						sub(at(w + h, v), at(w - h, v)),
						sub(at(w, v + 0.02), at(w, v - 0.02)),
					),
				);
				const own = at(u, v);
				// (Both sides meet all along its edge.)
				const off = side < 0 ? 0 : thin * (1 - v * v) * (1 - u ** 4);
				out.position.push(...own.map((x, n) => x + look[n]! * off));
				out.normal.push(...look.map((x) => x * side));
			}
		for (let i = 0; i < ALONG; i++)
			for (let k = 0; k < ACROSS; k++) {
				const a = first + i * (ACROSS + 1) + k;
				const [b, c, d] = [a + 1, a + ACROSS + 1, a + ACROSS + 2];
				// (Cut alike on both sides of its middle, or its halves would not be the same.)
				const near = k < ACROSS / 2;
				const all = near
					? [
							[a, c, b],
							[b, c, d],
						]
					: [
							[a, c, d],
							[a, d, b],
						];
				// (At its point all of a row is one place.)
				const both = i === ALONG - 1 ? [[a, near ? c : d, b]] : all;
				for (const [p, q, r] of both)
					if (side > 0) out.index.push(p!, q!, r!);
					else out.index.push(p!, r!, q!);
			}
	}
}

export const lotus = thing({
	means:
		"A lotus flower, cut with a piece of its stem: it lies on its side, or stands with its face up",
	values: {
		wide: {
			means: "how wide it is when it is all open",
			usual: 0.17,
			least: 0.1,
			most: 0.3,
		},
		open: {
			means: "how far it is open: 0 a bud, 1 all open",
			usual: 0.72,
			least: 0,
			most: 1,
		},
		stem: {
			means: "how long the piece of its stem is",
			usual: 0.16,
			least: 0.04,
			most: 0.5,
		},
		uneven: {
			means:
				"how unlike each other its petals are: 0 as if drawn with compasses, 1 as one that has been carried about",
			usual: 0,
			least: 0,
			most: 1,
		},
		lies: {
			means:
				"whether it lies on its side, or stands on its stem with its face up",
			usual: "side",
			of: ["side", "upright"],
		},
		stuff: {
			means: "what colour its petals are",
			usual: "petal-rose",
			of: ["petal-rose", "petal"],
		},
	},
	make({ wide, open, stem, uneven, lies, stuff }, chance) {
		/** By chance so far to either side of 1. */
		const about1 = (by: number) => 1 + by * uneven * (2 * chance() - 1);
		const [outer, inner, pod, holes, threads, stalk] = Array.from(
			{ length: 6 },
			solid,
		) as [Solid, Solid, Solid, Solid, Solid, Solid];
		const foot = 0.055 * wide;
		for (const [nth, row] of rows.entries()) {
			const own = (it: (typeof rows)[number], k: number) => {
				const lean = mix(it.shut, it.open, open) * about1(0.12);
				return [
					foot * (1 - nth * 0.16),
					lean,
					((k + (nth % 2) / 2) / it.many) * Math.PI * 2 + (about1(0.12) - 1),
				] as const;
			};
			for (let k = 0; k < row.many; k++)
				petal(
					nth < 2 ? outer : inner,
					[row.long * wide * about1(0.07), row.wide * wide],
					own(row, k),
					THIN * wide,
				);
		}
		const high = POD * wide;
		spun(
			pod,
			rounds([
				[0, 0],
				[foot * 0.62, 0, 0.002],
				[foot * 1.12, high, 0.002],
				[0, high * 1.04],
			]),
			14,
		);
		for (let k = 0; k < 7; k++) {
			const turn = (k / 6) * Math.PI * 2;
			const far = k === 6 ? 0 : foot * 0.7;
			const [x, z] = [Math.cos(turn) * far, Math.sin(turn) * far];
			swept(
				holes,
				line([
					[x, high * 0.98, z],
					[x, high * 1.1, z],
				]),
				[foot * 0.24, foot * 0.24],
				{ rows: 1, sides: 6 },
			);
		}
		for (let k = 0; k < 16; k++) {
			const turn = ((k + 0.5) / 16) * Math.PI * 2;
			const long =
				THREAD * wide * (Math.min(k, 15 - k) % 3 ? 1.08 : 0.9) * about1(0.15);
			const lean = mix(0.12, 0.7, open);
			const place = (t: number): V => {
				const out = foot * 0.75 + long * t * Math.sin(lean * (0.6 + 0.5 * t));
				return [out * Math.cos(turn), long * t, out * Math.sin(turn)];
			};
			swept(
				threads,
				place,
				[
					(t) => wide * (t > 0.7 ? 0.016 : 0.006),
					(t) => wide * (t > 0.7 ? 0.016 : 0.006),
				],
				{ rows: 3, sides: 3, even: 1 },
			);
		}
		const thick = Math.min(0.011, wide * 0.06);
		/** It widens where the petals sit on it. */
		const flare = Math.max(1.6, (foot * 2.6) / thick - 1);
		const round = (t: number) => thick * (1 + flare * Math.max(0, 1 - t * 9));
		const way = line([
			[0, foot * 0.4, 0],
			[0.002, -stem * 0.4, 0],
			[-stem * 0.05, -stem, 0],
		]);
		swept(stalk, way, [round, round], { rows: 7, sides: 8, even: 1 });
		const all = [outer, inner, pod, holes, threads, stalk];
		const lowest = (to: (at: V) => V) => {
			let low = Infinity;
			for (const { position } of all)
				for (let i = 0; i < position.length; i += 3)
					low = Math.min(
						low,
						to([position[i]!, position[i + 1]!, position[i + 2]!])[1],
					);
			return low;
		};
		/** On its side it rests on its lowest petals and on the end of its stem. */
		let lean = 0;
		if (lies === "side") {
			let [a, b] = [Math.PI * 0.2, Math.PI * 0.75];
			for (let k = 0; k < 24; k++) {
				lean = (a + b) / 2;
				const turned = (at: V) => about([0, 0, 1], lean, at);
				const end = turned([-stem * 0.05, -stem, 0])[1] - thick / 2;
				if (end > lowest(turned) + 5e-4) b = lean;
				else a = lean;
			}
		}
		const turned = (at: V): V => about([0, 0, 1], lean, at);
		const low = lowest(turned);
		const middle = turned([0, wide * 0.1, 0])[0] / 2;
		const placed = (at: V): V => {
			const [x, y, z] = turned(at);
			return [x - (lies === "side" ? middle : 0), y - low, z];
		};
		for (const box of all) bent(box, placed);
		/** The palm lies on the stem, a little beyond its middle. */
		const held = placed(way(0.55));
		const into: V = lies === "side" ? [0, -1, 0] : [0, 0, -1];
		return {
			parts: [
				{ name: "petals", stuff, shape: meshOf(outer) },
				{ name: "heart", stuff: "petal", shape: meshOf(inner) },
				{ name: "pod", stuff: "leaf-young", shape: meshOf(pod) },
				{ name: "seeds", stuff: "leaf", shape: meshOf(holes) },
				{ name: "threads", stuff: "lemon", shape: meshOf(threads) },
				{ name: "stem", stuff: "stem", shape: meshOf(stalk) },
			],
			grips: {
				one: { palm: add(held, into, -thick / 2), into, about: thick },
			},
		};
	},
});
