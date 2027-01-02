/** The rooms on the ground floor of a frontier town, each with what whoever has the house needs there. */
import { board, quad, type Rgb, within } from "../house/pieces";
import { repeated } from "../split";
import type { V } from "../vector";
import {
	type Room,
	plain,
	dark,
	shelves,
	counter,
	along,
	ledgers,
	stores,
	clock,
	sheetOn,
	frameOf,
	mirror,
	hanging,
	curtains,
	back,
	shown,
	pan,
	scales,
	safe,
	desk,
	barberChair,
	collar,
	plant,
	blind,
	hung,
	HIGH,
} from "./furniture";
import {
	lathe,
	BRASS,
	bolt,
	boots,
	bottle,
	box,
	bucket,
	chair,
	dyes,
	hat,
	heap,
	IRON,
	leaning,
	lines,
	oilLamp,
	PAPER,
	pick,
	ring,
	rod,
	roundTable,
	tin,
	TIN,
	wheel,
	WOOD,
} from "./goods";
import type { TradeName } from "./trades";

/** What whoever has a house needs for a living, on its walls, along them and in its windows. */
export const fittings: Record<TradeName, (room: Room) => void> = {
	store(room) {
		const { out, f, half, chance } = room;
		shelves(
			room,
			[-half + 0.35, half - 0.35],
			[0.5, 0.92, 1.34, 1.76, 2.18],
			back(),
			0.34,
			(a, b, y, z, row) => {
				if (row === 4)
					along(a, b - 0.2, (x) => {
						hat(
							out,
							f,
							[x + 0.18, y, z],
							pick(
								[
									[0.38, 0.29, 0.2],
									[0.2, 0.17, 0.15],
									[0.55, 0.47, 0.36],
								] as const,
								chance,
							),
							0.17,
						);
						return 0.36;
					});
				else if (row === 0)
					along(a, b - 0.1, (x) => {
						bolt(out, f, [x + 0.07, y, z], 0.3, 0.065, pick(dyes, chance));
						if (chance() < 0.7)
							bolt(
								out,
								f,
								[x + 0.07, y + 0.13, z],
								0.3,
								0.06,
								pick(dyes, chance),
							);
						return 0.13;
					});
				else stores(room, a, b, y, z);
			},
		);
		counter(room, [-half * 0.55, half * 0.55], -2.1);
		for (const x of [-0.5, -0.32, -0.14])
			tin(out, f, [x * half, 1.02, -2.3], chance, 0.26);
		scales(room, [half * 0.3, 1.02, -2.32]);
		for (const x of [-half * 0.35, half * 0.35]) hanging(room, [x, 2.35, -1.7]);
		shown(room, ({ x, wide, y }, k) => {
			const [a, b] = [x - wide / 2 + 0.06, x + wide / 2 - 0.06];
			if (k % 2 === 0) {
				// Cloth, hats on stands, and boots.
				along(a, b - 0.12, (at) => {
					const tint = pick(dyes, chance);
					bolt(out, f, [at + 0.08, y, -0.42], 0.5, 0.075, tint);
					if (chance() < 0.6)
						bolt(
							out,
							f,
							[at + 0.08, y + 0.15, -0.46],
							0.46,
							0.07,
							pick(dyes, chance),
						);
					return 0.155;
				});
				const { many, each } = repeated(b - a, 0.5);
				for (let i = 0; i < many; i++) {
					const at = a + (i + 0.5) * each;
					rod(
						out,
						f,
						[at, y, -0.62],
						[at, y + 0.62 + 0.18 * (i % 2), -0.62],
						0.014,
						WOOD,
					);
					hat(
						out,
						f,
						[at, y + 0.6 + 0.18 * (i % 2), -0.6],
						pick(
							[
								[0.42, 0.32, 0.21],
								[0.2, 0.17, 0.15],
								[0.6, 0.52, 0.4],
							] as const,
							chance,
						),
					);
				}
				return;
			}
			// Tins built up to a heap, bottles, a lamp and boots.
			const rows = 4;
			const middle = a + 0.42;
			for (let row = 0; row < rows; row++)
				for (let i = 0; i < rows - row; i++)
					tin(
						out,
						f,
						[middle + (i - (rows - row - 1) / 2) * 0.155, y + row * 0.18, -0.4],
						() => 0.5 + 0.1 * chance(),
						0.18,
					);
			along(middle + 0.42, b - 0.3, (at) => {
				const kind = chance();
				if (kind < 0.35)
					boots(out, f, [at + 0.13, y, -0.36], [0.3, 0.19, 0.13]);
				else if (kind < 0.6) oilLamp(out, f, [at + 0.1, y, -0.35]);
				else
					for (const d of [0.03, 0.12, 0.21])
						bottle(out, f, [at + d, y, -0.34 - 0.1 * (d % 0.2)], chance, 0.31);
				return 0.3;
			});
			rod(out, f, [a, y + 1.62, -0.45], [b, y + 1.62, -0.45], 0.012, IRON, {
				sides: 4,
			});
			along(a + 0.12, b - 0.2, (at) => {
				if (chance() < 0.5)
					bucket(out, f, [at + 0.12, y + 1.2, -0.45], TIN, 0.12);
				else pan(room, [at + 0.12, y + 1.6, -0.45]);
				return 0.4;
			});
		});
	},
	saloon(room) {
		const { out, f, half, chance } = room;
		const wide = Math.min(half - 0.5, 3.6);
		counter(room, [-wide, wide], -2.35, [0.34, 0.2, 0.13], 0.5);
		rod(out, f, [-wide, 0.2, -2.22], [wide, 0.2, -2.22], 0.022, BRASS);
		// Behind it a mirror between shelves of bottles.
		mirror(room, [0, 1.35, back(0.02)], 1.7, 1.2, plain([0.34, 0.2, 0.13], 2));
		for (const side of [-1, 1]) {
			const [a, b] = [
				Math.min(side * 1, side * wide),
				Math.max(side * 1, side * wide),
			];
			if (b - a < 0.5) continue;
			shelves(room, [a, b], [1.2, 1.58, 1.96], back(), 0.24, (from, to, y, z) =>
				along(from, to - 0.08, (x) => {
					if (chance() > 0.1) bottle(out, f, [x + 0.045, y, z], chance, 0.31);
					return 0.085;
				}),
			);
		}
		along(-wide + 0.3, wide - 0.3, (x) => {
			if (chance() < 0.55) bottle(out, f, [x, 1.02, -2.5], chance, 0.29);
			else
				lathe(
					out,
					f,
					[x, 1.02, -2.45],
					[
						[0.03, 0],
						[0.036, 0.1],
						[0.03, 0.1],
						[0.001, 0.02],
					],
					plain([0.55, 0.52, 0.45]),
					6,
				);
			return 0.36 + 0.3 * chance();
		});
		for (const side of [-1, 1]) {
			const x = side * Math.min(half - 1.05, 2.9);
			if (Math.abs(x) < 1.6) continue;
			roundTable(out, f, [x, 0, -1.15], 0.5);
			for (const turn of [0.3, 2.2, 4.1])
				chair(
					out,
					f,
					[x - Math.sin(turn) * 0.68, 0, -1.15 - Math.cos(turn) * 0.62],
					turn,
				);
			bottle(out, f, [x + 0.12, 0.745, -1.2], chance, 0.29);
			for (let k = 0; k < 6; k++) {
				const turn = k * 1.1;
				const at = within(
					f,
					[x + 0.26 * Math.cos(turn), 0.748, -1.15 + 0.26 * Math.sin(turn)],
					turn,
				);
				board(out, at, [-0.032, 0, -0.045], [0.032, 0.002, 0.045], PAPER, {
					but: "dfblr",
				});
			}
		}
		for (const x of [-half * 0.5, 0, half * 0.5]) hanging(room, [x, 2.3, -1.5]);
	},
	hotel(room) {
		const { out, f, half, chance, shows } = room;
		counter(room, [-1.5, 1.5], -2.35, [0.35, 0.22, 0.15]);
		// Pigeon holes with the keys, and a book that guests write in.
		board(out, f, [-1.2, 1.2, back()], [1.2, 2.3, back(0.16)], plain(dark, 2), {
			but: "b",
		});
		for (let row = 0; row < 4; row++)
			for (let k = 0; k < 9; k++) {
				const [x, y] = [-1.06 + k * 0.265, 1.26 + row * 0.26];
				board(
					out,
					f,
					[x - 0.11, y, back(0.16)],
					[x + 0.11, y + 0.2, back(0.165)],
					plain([0.13, 0.1, 0.08], k),
					{ but: "b" },
				);
				if (chance() < 0.6)
					rod(
						out,
						f,
						[x, y + 0.06, back(0.175)],
						[x, y + 0.15, back(0.175)],
						0.014,
						BRASS,
						{ sides: 4 },
					);
				else if (chance() < 0.5)
					box(out, f, [x, y, back(0.172)], [0.13, 0.09, 0.01], PAPER);
			}
		box(out, f, [-0.3, 1.02, -2.55], [0.5, 0.03, 0.32], PAPER);
		oilLamp(out, f, [0.8, 1.02, -2.55]);
		clock(room, [0, 2.86, back(0.02)]);
		for (const [k, { x, wide, y }] of shows.entries()) {
			curtains(out, f, { x, y, wide, high: 2.05 }, [0.4, 0.37, 0.27], 0.2);
			if (k % 2 === 0) plant(room, [x, 0.55, -0.62]);
			else chair(out, f, [x, 0, -1.1], 0.4);
		}
		for (const side of [-1, 1])
			hanging(room, [side * Math.min(half - 0.9, 2.6), 2.35, -1.7]);
	},
	bank(room) {
		const { out, f, half, shows } = room;
		counter(room, [-half + 0.1, half - 0.1], -1.75, [0.36, 0.24, 0.16]);
		// Bars of brass over it, with a place to pass money through.
		const [low, top] = [1.02, 2.15];
		for (let x = -half + 0.2; x < half - 0.1; x += 0.115) {
			const free = Math.abs(Math.abs(x) - 1.1) < 0.24;
			rod(
				out,
				f,
				[x, free ? low + 0.3 : low, -1.98],
				[x, top, -1.98],
				0.009,
				BRASS,
				{ sides: 4 },
			);
		}
		for (const y of [1.33, top])
			board(out, f, [-half + 0.1, y, -2], [half - 0.1, y + 0.05, -1.95], BRASS);
		safe(room, [half * 0.42, 0, back(0.42)]);
		shelves(
			room,
			[-half + 0.4, 0.1],
			[0.6, 1.1, 1.6],
			back(),
			0.3,
			(a, b, y, z) => ledgers(room, a, b, y, z),
		);
		clock(room, [0.55, 2.75, back(0.02)]);
		for (const { x, wide, y } of shows)
			blind(room, { x, y, wide }, 0.34, [0.33, 0.37, 0.29]);
		hanging(room, [0, 2.4, -1.3]);
	},
	sheriff(room) {
		const { out, f, half, chance } = room;
		// Two cells at the back.
		for (let x = -half + 0.15; x < half - 0.06; x += 0.125)
			rod(out, f, [x, 0, -2.3], [x, 2.5, -2.3], 0.012, IRON, { sides: 4 });
		for (const y of [0.05, 1.1, 2.45])
			board(
				out,
				f,
				[-half + 0.05, y, -2.33],
				[half - 0.05, y + 0.05, -2.27],
				IRON,
			);
		board(
			out,
			f,
			[half * 0.2, 0.42, back()],
			[half - 0.2, 0.5, back(0.7)],
			WOOD,
			{ but: "b" },
		);
		desk(room, [-half * 0.5, 0, -1.25]);
		chair(out, f, [-half * 0.5, 0, -1.85], 0.2);
		for (const [k, y] of [1.35, 1.75].entries()) {
			sheetOn(room, [half - 0.9 - 0.05 * k, y, -2.25], 0.3, 0.38);
			lines(
				out,
				f,
				[half - 1.02 - 0.05 * k, half - 0.78 - 0.05 * k],
				y + 0.33,
				-2.232,
				[0.05, 0.13, 0.03],
				plain([0.23, 0.18, 0.14]),
			);
		}
		ring(out, f, [half * 0.55, 1.35, -2.2], [0, 0, 1], 0.09, 0.008, IRON, {
			sides: 9,
		});
		for (const d of [-0.05, 0, 0.06])
			rod(
				out,
				f,
				[half * 0.55 + d, 1.27, -2.19],
				[half * 0.55 + d * 1.4, 1.12, -2.19],
				0.008,
				BRASS,
				{ sides: 4 },
			);
		hat(out, f, [-half * 0.5 - 0.35, 0.79, -1.2], [0.43, 0.34, 0.24]);
		if (chance() < 0.6) hanging(room, [0, 2.35, -1.2]);
	},
	barber(room) {
		const { out, f, half, chance, shows } = room;
		const many = Math.max(1, Math.round((2 * half - 1.4) / 2.2));
		mirror(
			room,
			[0, 1.15, back(0.02)],
			2 * half - 1.4,
			1.25,
			plain([0.42, 0.27, 0.18], 3),
		);
		board(
			out,
			f,
			[-half + 0.5, 0.92, back()],
			[half - 0.5, 0.97, back(0.32)],
			plain([0.62, 0.58, 0.5], 3),
			{ but: "b" },
		);
		along(-half + 0.6, half - 0.6, (x) => {
			bottle(out, f, [x, 0.97, back(0.16)], chance, 0.22);
			return 0.1 + 0.2 * chance();
		});
		for (let k = 0; k < many; k++)
			barberChair(room, [
				(k - (many - 1) / 2) * 2.2 + (many === 1 ? 0.9 : 0),
				0,
				-1.75,
			]);
		for (const x of [-half * 0.4, half * 0.4]) hanging(room, [x, 2.3, -1.6]);
		for (const { x, wide, y } of shows) {
			rod(
				out,
				f,
				[x - wide / 2, y + 0.73, -0.16],
				[x + wide / 2, y + 0.73, -0.16],
				0.012,
				BRASS,
				{ sides: 5 },
			);
			hung(
				room,
				[x - wide / 2 + 0.02, x + wide / 2 - 0.02],
				[y + 0.02, y + 0.72],
				-0.16,
				[0.68, 0.64, 0.55],
			);
		}
	},
	office(room) {
		const { out, f, half, words, shows, chance } = room;
		desk(room, [-half * 0.42, 0, -1.7]);
		chair(out, f, [-half * 0.42, 0, -2.35], 0.1);
		counter(room, [half * 0.12, half - 0.3], -2, [0.36, 0.27, 0.19]);
		if (words === "ASSAY OFFICE") {
			scales(room, [half * 0.35, 1.02, -2.25]);
			for (const x of [0.55, 0.66, 0.78])
				lathe(
					out,
					f,
					[half * x, 1.02, -2.2],
					[
						[0.07, 0],
						[0.08, 0.05],
						[0.03, 0.1],
						[0.001, 0.1],
					],
					{ stuff: "rubble", tint: [0.5, 0.42, 0.32], seed: 4 },
					6,
				);
		} else if (words === "TELEGRAPH") {
			for (const x of [0.3, 0.42, 0.54])
				lathe(
					out,
					f,
					[half * x, 1.02, -2.25],
					[
						[0.06, 0],
						[0.06, 0.17],
						[0.045, 0.19],
						[0.001, 0.19],
					],
					plain([0.4, 0.48, 0.47]),
					8,
				);
			box(out, f, [half * 0.72, 1.02, -2.2], [0.3, 0.06, 0.18], WOOD);
			rod(
				out,
				f,
				[half * 0.72, 1.08, -2.2],
				[half * 0.72, 1.16, -2.2],
				0.03,
				BRASS,
				{ sides: 6, caps: true },
			);
		} else ledgers(room, half * 0.3, half * 0.6, 1.02, -2.3);
		if (words === "GAZETTE") {
			// Sheets that hang to dry on lines across the room.
			for (const z of [-1.1, -1.45]) {
				rod(out, f, [-half + 0.1, 2.3, z], [half - 0.1, 2.3, z], 0.006, WOOD, {
					sides: 4,
				});
				along(-half + 0.5, half - 0.6, (x) => {
					const own = within(f, [x + 0.18, 1.84, z], 0.2 * (chance() - 0.5));
					board(out, own, [-0.17, 0, 0], [0.17, 0.46, 0.004], PAPER, {
						but: "bd",
					});
					lines(
						out,
						own,
						[-0.14, 0.14],
						0.42,
						0.006,
						[0.05, 0.015, 0.015, 0.09, 0.015, 0.015],
						plain([0.3, 0.27, 0.23]),
					);
					return 0.42 + 0.3 * chance();
				});
			}
		} else {
			// A map of the land with its lots.
			const [x, y, z] = [0, 1.45, back(0.02)];
			sheetOn(room, [x, y, z], 1.5, 1.05, [0.66, 0.59, 0.43]);
			frameOf(room, [x, y, z], 1.5, 1.05, plain(dark, 3));
			for (const [a, b, c, d, tint] of [
				[-0.62, -0.1, 0.55, 0.93, [0.5, 0.53, 0.4]],
				[0.05, 0.6, 0.5, 0.95, [0.58, 0.47, 0.33]],
				[-0.62, 0.1, 0.12, 0.42, [0.6, 0.5, 0.37]],
				[0.24, 0.62, 0.12, 0.4, [0.44, 0.49, 0.5]],
			] as const)
				quad(
					out,
					f,
					[
						[x + a, y + c, z + 0.014],
						[x + b, y + c, z + 0.014],
						[x + b, y + d, z + 0.014],
						[x + a, y + d, z + 0.014],
					],
					plain(tint as Rgb),
				);
		}
		for (const side of [-1, 1])
			shelves(
				room,
				side < 0 ? [-half + 0.2, -1] : [1, half - 0.2],
				[1.25, 1.65, 2.05],
				back(),
				0.27,
				(a, b, y, z) => ledgers(room, a, b, y, z),
			);
		for (const { x, wide, y } of shows)
			blind(room, { x, y, wide }, 0.2 + 0.3 * chance(), [0.46, 0.4, 0.29]);
		hanging(room, [0, 2.35, -1.7]);
	},
	smithy(room) {
		const { out, f, half, chance } = room;
		// The forge under its hood, a heap of coals on it.
		const x = -half * 0.12;
		board(
			out,
			f,
			[x - 0.75, 0, back()],
			[x + 0.75, 0.82, back(0.95)],
			{ stuff: "brick", tint: [0.43, 0.32, 0.27], seed: 8 },
			{ but: "bd", laid: true },
		);
		lathe(
			out,
			f,
			[x, 0.82, back(0.5)],
			[
				[0.42, 0],
				[0.33, 0.07],
				[0.16, 0.14],
				[0.001, 0.15],
			],
			{ stuff: "embers", tint: [0.2, 0.1, 0.08], seed: 3 },
			10,
		);
		const [low, top] = [1.75, HIGH];
		for (const [a, b] of [
			[
				[x - 0.85, low, back(1.05)],
				[x + 0.85, low, back(1.05)],
			],
			[
				[x + 0.85, low, back(1.05)],
				[x + 0.85, low, back()],
			],
			[
				[x - 0.85, low, back()],
				[x - 0.85, low, back(1.05)],
			],
		] as const satisfies readonly (readonly [V, V])[])
			quad(
				out,
				f,
				[
					a,
					b,
					[x + (b[0] - x) * 0.35, top, back(0.15) + (b[2] - back()) * 0.25],
					[x + (a[0] - x) * 0.35, top, back(0.15) + (a[2] - back()) * 0.25],
				],
				{ stuff: "rusty", tint: [0.24, 0.215, 0.2], seed: 130 },
			);
		// An anvil on a block, and a barrel to cool the iron in.
		const at: V = [x + 0.45, 0, -1.35];
		lathe(
			out,
			f,
			at,
			[
				[0.24, 0],
				[0.22, 0.52],
				[0.001, 0.52],
			],
			WOOD,
			10,
		);
		board(
			out,
			f,
			[at[0] - 0.11, 0.52, at[2] - 0.09],
			[at[0] + 0.11, 0.6, at[2] + 0.09],
			IRON,
		);
		board(
			out,
			f,
			[at[0] - 0.07, 0.6, at[2] - 0.05],
			[at[0] + 0.07, 0.7, at[2] + 0.05],
			IRON,
		);
		board(
			out,
			f,
			[at[0] - 0.24, 0.7, at[2] - 0.075],
			[at[0] + 0.2, 0.82, at[2] + 0.075],
			IRON,
		);
		rod(
			out,
			f,
			[at[0] + 0.2, 0.77, at[2]],
			[at[0] + 0.42, 0.79, at[2]],
			0.035,
			IRON,
			{ sides: 6, caps: true },
		);
		rod(
			out,
			f,
			[at[0] - 0.1, 0.84, at[2]],
			[at[0] + 0.18, 0.86, at[2] + 0.12],
			0.013,
			WOOD,
		);
		box(out, f, [at[0] - 0.12, 0.82, at[2]], [0.06, 0.06, 0.13], IRON);
		bucket(out, f, [at[0] + 0.75, 0, at[2] - 0.35], WOOD, 0.24);
		// Tongs and shoes on the wall.
		for (let k = 0; k < 9; k++) {
			const px = -half + 0.5 + k * ((2 * half - 1) / 8);
			if (Math.abs(px - x) < 1) continue;
			if (k % 2)
				ring(out, f, [px, 1.75, back(0.05)], [0, 0, 1], 0.075, 0.013, IRON, {
					sides: 7,
					from: -0.7,
					to: Math.PI + 0.7,
				});
			else
				for (const d of [-0.03, 0.03])
					rod(
						out,
						f,
						[px + d, 1.2, back(0.05)],
						[px - d * 0.4, 1.85, back(0.05)],
						0.011,
						IRON,
						{ sides: 4 },
					);
		}
		for (const side of [-1, 1])
			if (half > 2.6 || side < 0)
				wheel(
					out,
					within(f, [side * (half - 0.5), 0.56, -1.1], side * -1.15),
					0.55,
					{ stuff: "old-paint", tint: [0.44, 0.31, 0.2], seed: 120 },
				);
		if (chance() < 0.7) leaning(out, f, [x - 1.15, 0, back(0.35)], "shovel");
	},
	livery(room) {
		const { out, f, half, chance } = room;
		// Boxes for horses along the back, and hay.
		const { many, each } = repeated(2 * half, 2.1);
		for (let k = 0; k <= many; k++) {
			const x = Math.max(0.13 - half, Math.min(half - 0.13, k * each - half));
			board(out, f, [x - 0.07, 0, -2.05], [x + 0.07, HIGH, -1.91], WOOD, {
				but: "d",
			});
			board(
				out,
				f,
				[x - 0.03, 0.05, back()],
				[x + 0.03, 1.4, -2.05],
				{ stuff: "old-boards", tint: [0.38, 0.29, 0.21], seed: 7 },
				{ but: "bd", laid: true },
			);
		}
		for (let k = 0; k < many; k++) {
			const [a, b] = [-half + k * each + 0.07, -half + (k + 1) * each - 0.07];
			for (const y of [0.42, 0.8, 1.18])
				board(out, f, [a, y, -2.01], [b, y + 0.15, -1.96], WOOD, { but: "lr" });
			heap(out, f, [(a + b) / 2, 0, back(0.5)], 0.6, 0.5);
		}
		heap(out, f, [-half * 0.45, 0, -1.2], 0.72, 0.85);
		leaning(out, f, [-half * 0.45 + 0.5, 0.25, -0.95], "fork", -0.2);
		for (const x of [-half * 0.12, half * 0.2, half * 0.55])
			collar(room, [x, 1.75, -1.88], chance() < 0.5);
		bucket(out, f, [half * 0.4, 0, -1.5], WOOD, 0.17);
		bucket(out, f, [half * 0.4 + 0.45, 0, -1.35], TIN, 0.15);
	},
	home(room) {
		const { out, f, half, chance, shows } = room;
		const tint = pick(
			[
				[0.6, 0.54, 0.44],
				[0.5, 0.36, 0.3],
				[0.42, 0.45, 0.4],
			] as const,
			chance,
		);
		for (const { x, wide, y } of shows)
			curtains(out, f, { x, y, wide, high: 1.6 }, tint);
		roundTable(out, f, [half * 0.45, 0, -1.6], 0.45);
		oilLamp(out, f, [half * 0.45, 0.745, -1.6]);
		chair(out, f, [half * 0.45 - 0.75, 0, -1.7], 1.3);
		shelves(
			room,
			[-half + 0.4, -0.2],
			[0.9, 1.35, 1.8],
			back(),
			0.28,
			(a, b, y, z) => stores(room, a, b, y, z),
		);
	},
};
