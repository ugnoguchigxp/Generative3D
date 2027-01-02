import type { BoatKind } from "../algorithms/boat";
import {
	dryOver,
	floorOf,
	hull,
	net,
	rimAt,
	roomAt,
} from "../algorithms/boat/hull";
import {
	block,
	line,
	meshOf,
	plate,
	post,
	solid,
	swept,
	type Solid,
} from "../algorithms/solid";
import { mix, type V } from "../algorithms/vector";
import { bale } from "./kit/bale";
import { thing } from "./kit/thing";

export const cargoboat = thing({
	means:
		"A long flat wooden boat that carried goods on canals and rivers in Japan of the Meiji years, as on the Lake Biwa Canal: its load under a tied cloth, of rice bales, or of nothing",
	values: {
		long: { means: "how long it is", usual: 13.4, least: 9, most: 14 },
		wide: { means: "how wide it is", usual: 2.05, least: 1.6, most: 2.4 },
		load: {
			means:
				"what it carries: goods under a cloth that is tied down, bales of rice, or nothing",
			usual: "cloth",
			of: ["cloth", "bales", "nothing"],
		},
		cover: {
			means: "what the cloth over the goods is of",
			usual: "sack",
			of: ["sack", "mat-weave", "cotton-blue"],
		},
		wood: {
			means: "what its sides are of: weathered dark, or lighter",
			usual: "bark",
			of: ["bark", "walnut", "cedar"],
		},
	},
	make({ long, wide, load, cover, wood }, chance) {
		const own: BoatKind = {
			long,
			wide,
			draught: 0.32,
			side: 0.4,
			high: 1.2,
			bow: 0.46,
			stern: 0.2,
			square: [0.62, 0.17],
			flat: 0.92,
		};
		const [outer, inner, rims, deck, gear, metal] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		hull(own, outer, inner);
		const rim = own.draught + own.side;
		const floor = floorOf(own);
		const z = (t: number) => (t - 0.5) * long;
		for (const side of [-1, 1]) {
			const along = (off: number, down: number) =>
				line(
					Array.from({ length: 13 }, (_, k): V => {
						const [x, y, at] = rimAt(own, 0.004 + (0.992 * k) / 12, side);
						return [x + side * off, y - down, at];
					}),
				);
			swept(rims, along(0, 0), [0.075, 0.11], { rows: 22, sides: 6 });
			// A second plank along it, where it rubs on quays.
			swept(rims, along(0.035, 0.15), [0.06, 0.035], { rows: 20, sides: 5 });
		}
		// The broad plank of the bow, and the one across the stern.
		const [bow, stern] = [rimAt(own, 0.99, 1), rimAt(own, 0.006, 1)];
		block(
			rims,
			[-bow[0] - 0.05, bow[1] - 0.16, bow[2] - 0.12],
			[bow[0] + 0.05, bow[1] + 0.05, bow[2] + 0.05],
			0.015,
		);
		block(
			rims,
			[-stern[0] - 0.14, stern[1] - 0.05, stern[2] - 0.05],
			[stern[0] + 0.14, stern[1] + 0.05, stern[2] + 0.09],
			0.015,
		);
		// Boards that the boatman stands on, fore and aft; the ends of its beams go through its sides.
		const decks = [
			[0.012, 0.19],
			[0.8, 0.985],
		] as const;
		const boards: { at: V; wide: number; deep: number }[] = [];
		const steps = (from: number, to: number) => {
			const many = Math.round(((to - from) * long) / 0.24);
			for (let i = 0; i < many; i++) {
				const [a, b] = [i, i + 1].map((k) =>
					rimAt(own, mix(from, to, k / many), 1),
				) as [V, V];
				const high = (a[1] + b[1]) / 2 - 0.09;
				plate(
					deck,
					[
						[a[0] - 0.02, a[2] + 0.006],
						[b[0] - 0.02, b[2] - 0.006],
						[-b[0] + 0.02, b[2] - 0.006],
						[-a[0] + 0.02, a[2] + 0.006],
					],
					"y",
					[high - 0.03, high],
				);
				boards.push({
					at: [0, high, (a[2] + b[2]) / 2],
					wide: 2 * Math.min(a[0], b[0]) - 0.1,
					deep: b[2] - a[2] - 0.03,
				});
			}
		};
		for (const [from, to] of decks) steps(from, to);
		for (const t of [0.21, 0.4, 0.59, 0.78]) {
			const [x, y, at] = rimAt(own, t, 1);
			block(
				rims,
				[-x - 0.09, y - 0.17, at - 0.06],
				[x + 0.09, y - 0.05, at + 0.06],
				0.01,
			);
		}
		const [from, to] = [z(0.23), z(0.765)];
		/** How far to either side its load may go, at a place along it and so high. */
		const room = (at: number, high: number) =>
			roomAt(own, at / long + 0.5, high) - 0.04;
		if (load === "cloth") {
			// Boxes and sacks under it push the cloth up, each to its own height.
			const [rows, across] = [30, 14];
			const each = 5;
			const heights = Array.from(
				{ length: each * 2 },
				() => 0.84 + chance() * 0.3,
			);
			const lift = (u: number, v: number) => {
				const [a, b] = [((u + 1) / 2) * 2 - 0.5, v * each - 0.5];
				const near = (n: number, m: number) =>
					heights[
						Math.min(1, Math.max(0, n)) * each +
							Math.min(each - 1, Math.max(0, m))
					]!;
				const soft = (t: number) => {
					const f = t - Math.floor(t);
					return f < 0.35
						? 0
						: f > 0.65
							? 1
							: ((f - 0.35) / 0.3) ** 2 * (3 - 2 * ((f - 0.35) / 0.3));
				};
				const [n, m] = [Math.floor(a), Math.floor(b)];
				return mix(
					mix(near(n, m), near(n + 1, m), soft(a)),
					mix(near(n, m + 1), near(n + 1, m + 1), soft(a)),
					soft(b),
				);
			};
			const top = 1.02;
			const over = (u: number, v: number, off = 0): V => {
				const s = Math.abs(u);
				const e = Math.abs(2 * v - 1);
				const round = Math.max(0, 1 - s ** 5.5) ** 0.42;
				const ends = Math.max(0, 1 - e ** 14) ** 0.4;
				const tied =
					1 - 0.05 * Math.max(0, Math.cos(v * 6 * Math.PI * 2)) ** 10;
				const ripple = 0.012 * Math.sin(v * 71 + u * 5) * (0.3 + s);
				const y =
					rim - 0.16 + (top * lift(u, v) * round * tied + ripple) * ends + off;
				const at = mix(from, to, v);
				return [u * (room(at, rim - 0.16) + off), y, at];
			};
			const cloth = solid();
			net(
				cloth,
				Array.from({ length: rows + 1 }, (_, i) =>
					Array.from({ length: across + 1 }, (_, k) =>
						over(Math.sin((((2 * k) / across - 1) * Math.PI) / 2), i / rows),
					),
				),
				1,
			);
			for (let i = 1; i < 6; i++)
				swept(
					gear,
					line(
						Array.from({ length: 13 }, (_, k) =>
							over(Math.sin((((2 * k) / 12 - 1) * Math.PI) / 2), i / 6, 0.012),
						),
					),
					[0.03, 0.03],
					{ up: [0, 0, 1], rows: 16, sides: 5 },
				);
			return finish([{ name: "load", stuff: cover, shape: meshOf(cloth) }]);
		}
		if (load === "bales") {
			const all = { straw: solid(), lids: solid(), ropes: solid() };
			const [size, thick] = [0.76, 0.44];
			const many = Math.floor((to - from) / (size + 0.03));
			for (let row = 0; row < many; row++) {
				const at = from + (row + 0.5) * ((to - from) / many);
				const isEnd = row === 0 || row === many - 1;
				const narrow = Math.min(
					...[-1, 1].map((s) => room(at + (s * size) / 2, floor + 0.12)),
				);
				const side = Math.max(2, Math.floor((2 * narrow) / (thick * 0.97)));
				for (let up = 0; up < (isEnd ? 2 : 3); up++)
					for (let i = 0; i < side - up; i++) {
						// (What lies under others on all sides is not there.)
						if (up === 0 && !isEnd) continue;
						bale(
							all,
							[
								(i - (side - up - 1) / 2) * thick * 0.97,
								floor + 0.02 + thick / 2 + up * thick * 0.87,
								at + (chance() - 0.5) * 0.03,
							],
							{ long: size, thick, fine: 0 },
						);
					}
			}
			return finish([
				{ name: "bales", stuff: "straw", shape: meshOf(all.straw) },
				{ name: "lids", stuff: "mat-weave", shape: meshOf(all.lids) },
				{ name: "ties", stuff: "straw-dark", shape: meshOf(all.ropes) },
			]);
		}
		return finish([]);

		function finish(
			loaded: {
				name: string;
				stuff: "straw" | typeof cover | "straw-dark";
				shape: ReturnType<typeof meshOf>;
			}[],
		) {
			// Its long pole lies along one side, and a coil of rope on the boards of the bow.
			const pole = rimAt(own, 0.5, 1)[0] - 0.02;
			post(
				deck,
				[pole * 0.93, rim + 0.13, z(0.12)],
				[pole * 0.8, rim + 0.24, z(0.88)],
				[0.05, 0.036],
				{ sides: 7 },
			);
			const coil: Solid = gear;
			const high = rimAt(own, 0.92, 1)[1] - 0.075;
			swept(
				coil,
				line(
					Array.from({ length: 41 }, (_, i): V => {
						const a = (i / 40) * 5 * Math.PI;
						const r = 0.2 - 0.008 * (i / 8);
						return [
							Math.cos(a) * r,
							high + (i / 40) * 0.07,
							z(0.92) + Math.sin(a) * r,
						];
					}),
				),
				[0.03, 0.03],
				{ rows: 44, sides: 5 },
			);
			for (const side of [-1, 1])
				post(
					metal,
					[side * bow[0] * 0.6, bow[1] + 0.045, bow[2] - 0.04],
					[side * bow[0] * 0.6, bow[1] + 0.06, bow[2] - 0.04],
					[0.05, 0.04],
					{ sides: 8, bevel: 0.002 },
				);
			const dry = solid();
			dryOver(dry, own);
			/** The board there that somebody stands on. */
			const near = (t: number) =>
				boards.reduce((a, b) =>
					Math.abs(b.at[2] - z(t)) < Math.abs(a.at[2] - z(t)) ? b : a,
				);
			return {
				parts: [
					{ name: "hull", stuff: wood, shape: meshOf(outer) },
					{ name: "inside", stuff: "cedar" as const, shape: meshOf(inner) },
					{ name: "rims", stuff: "walnut" as const, shape: meshOf(rims) },
					{ name: "boards", stuff: "cedar" as const, shape: meshOf(deck) },
					{ name: "ropes", stuff: "straw-dark" as const, shape: meshOf(gear) },
					{
						name: "nails",
						stuff: "black-steel" as const,
						shape: meshOf(metal),
					},
					...loaded,
				],
				draught: own.draught,
				dry: meshOf(dry),
				spots: { bow: near(0.845), stern: near(0.1) },
			};
		}
	},
});
