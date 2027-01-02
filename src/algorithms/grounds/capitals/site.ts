import { counted } from "../../limits";
import { randomOf } from "../../random";
import { sides } from "../han-market";
import { Kit, beam, dye, red, stone, tile } from "../han-market/kit";
import type { Placement } from "../han-market/site";
import { courtDepth, farCourt, greenery, well } from "../han-market/court";
import { load, basket } from "../han-market/work";
import { bale } from "../han-market/wares";
import { south, type Capital } from "./index";
import { outerWall, enclosure, mainGate, ward, wardGate } from "./fort";
import {
	blue,
	brick,
	gold,
	hall,
	indigo,
	lime,
	pagoda,
	palace,
	pennant,
	roofline,
	stairs,
} from "./timber";
import { archway, counter, lane, shop, sign } from "./shops";
import { banks, bridge, dock, hoist, junk, sluice } from "./canal";
import { ger, gerRadius, grass, saddle, shrine } from "./steppe";

const half = Math.PI / 2;
function watch(k: Kit, ming: boolean) {
	const h = ming ? 9 : 6.54;
	k.block(ming ? brick : stone, 0, h / 2, 0, 9.75, h, 9.75);
	k.block(lime, 0, h + 1.93, 0, 5.62, 3.86, 5.62);
	for (let i = 0; i < 4; i++) {
		const f = k.local(0, h, 0, i * half);
		f.block(beam, 0, 2.24, 2.83, 4.6, 1.16, 0.138);
		for (let j = -2; j <= 2; j++)
			f.block(red, j * 1.42, 1.91, 3.26, 0.22, 3.82, 0.22);
		f.block(red, 0, 3.64, 3.28, 7.29, 0.33, 0.32);
	}
	roofline(k, 10.52, 10.52, h + 3.9, 3.83, false, false);
}
export function stupaCourt(k: Kit) {
	for (const s of sides) {
		const f = k.local(s * 3.8, 0, 0);
		f.block(stone, 0, 0.35, 0, 1.02, 0.7, 1.02);
		f.lathe(
			stone,
			[0, 0.68, 0],
			[
				[0.35, 0],
				[0.21, 1.06],
				[0.45, 1.24],
				[0.45, 1.38],
			],
		);
		f.block(gold, 0, 2.31, 0, 0.49, 0.64, 0.49);
		for (const i of sides)
			for (const j of sides)
				f.block(beam, i * 0.26, 2.34, j * 0.26, 0.055, 0.72, 0.055);
		f.lathe(
			tile,
			[0, 2.69, 0],
			[
				[0.81, 0],
				[0.19, 0.47],
				[0, 0.79],
			],
			8,
		);
	}
}

type House = {
	kind: "shop" | "lane" | "ger" | "court";
	front: { x: number; y: number; z: number; turn: number };
	parts: Placement[];
};

/** The complete frontage retains its counter, sign and planted pots. All other shops stay in the street. */
export function capitalHouse(layout: { houses: House[] }, index: number) {
	counted("house index", index, 0, layout.houses.length - 1);
	const { front, parts } = layout.houses[index]!;
	return { front: { ...front }, all: parts.map((p) => ({ ...p })), trees: [] };
}

export function frontage(seed: number, ming: boolean) {
	const houses: House[] = [],
		all: Placement[] = [],
		trees: { x: number; z: number; height: number }[] = [];
	const rand = randomOf(seed, 307);
	function put(
		key: string,
		x: number,
		z: number,
		turn: number,
		make: (k: Kit) => void,
	) {
		all.push({
			key,
			x,
			z,
			turn,
			build: () => {
				const k = new Kit();
				make(k);
				return k.part;
			},
		});
	}
	function home(
		kind: House["kind"],
		start: number,
		depth = 0,
		build?: Placement["build"],
	) {
		const { x, z, turn } = all[start]!;
		const parts = all.slice(start);
		if (build)
			parts[0] = { ...all[start]!, key: all[start]!.key + "/detached", build };
		houses.push({
			kind,
			front: {
				x: x + Math.sin(turn) * depth,
				y: 0,
				z: z + Math.cos(turn) * depth,
				turn,
			},
			parts,
		});
	}
	function tent(
		x: number,
		z: number,
		turn: number,
		style: number,
		key = "ger/" + style,
	) {
		put(key, x, z, turn, (k) => ger(k, style));
		home("ger", all.length - 1, gerRadius(style));
	}
	function tree(x: number, z: number, height = 7 + rand() * 4) {
		trees.push({ x, z, height });
	}
	function row(
		x: number,
		z: number,
		turn: number,
		length: number,
		homes = false,
	) {
		const random = randomOf(seed, x * 10, z * 10, length);
		const c = Math.cos(turn),
			s = Math.sin(turn);
		for (let a = 0; a < length;) {
			const remaining = length - a;
			const w =
				remaining === 10 || remaining === 8 || remaining === 6
					? remaining
					: remaining === 12
						? 6
						: random() < 0.46
							? 8
							: 6;
			const along = a + w / 2 - length / 2;
			const b = x + c * along,
				d = z - s * along;
			const style = Math.floor(random() * 6);
			const start = all.length;
			const build = (k: Kit, detached = false) =>
				homes ? lane(k, w, style, detached) : shop(k, w, style, ming, detached);
			put(
				homes
					? "lane/" + w + "/" + style
					: "shop/" + w + "/" + style + "/" + ming,
				b,
				d,
				turn,
				build,
			);
			if (!homes) {
				const trade = Math.floor(random() * 4);
				put("counter/" + trade, b + s * 0.26, d + c * 0.26, turn, (k) =>
					counter(k, trade),
				);
				put(
					"sign/" + trade,
					b + c * (w / 2 - 0.39),
					d - s * (w / 2 - 0.39),
					turn,
					(k) => sign(k, trade),
				);
				if (style === 1 || style === 4)
					all.push({
						key: "greenery",
						x: b - c * (w / 2 - 0.68) + s * 0.42,
						z: d + s * (w / 2 - 0.68) + c * 0.42,
						turn,
						build: greenery,
					});
			}
			home(homes ? "lane" : "shop", start, 0, () => {
				const k = new Kit();
				build(k, true);
				return k.part;
			});
			a += w;
		}
	}
	function courts(xs: number[], zs: number[]) {
		for (const x of xs)
			for (const z of zs) {
				const style = Math.floor(rand() * 5);
				const turn = Math.floor(rand() * 4) * half;
				all.push({
					key: "court/" + style,
					x,
					z,
					turn,
					build: () => farCourt(style),
				});
				home("court", all.length - 1, courtDepth(style));
				tree(x, z, 4.9 + rand() * 6.51);
			}
	}
	return { all, trees, houses, rand, put, tree, row, courts, tent };
}

export function district(p: Capital) {
	const {
		values: { city },
		h,
		seed,
	} = p;
	const port = city === "dadu",
		ming = city === "nanjing",
		steppe = city === "shangdu",
		tang = city === "changan";
	const { all, trees, houses, rand, put, tree, row, courts, tent } = frontage(
		seed,
		ming,
	);
	const wall = outerWall(p);
	put("wall/" + city, 0, 0, 0, (k) => enclosure(k, p, wall));
	put("gate/" + city, ...wall.gates[0]!.at, wall.south.turn, (k) =>
		mainGate(k, p),
	);
	for (const at of wall.corners)
		put("watch/" + ming, ...at, 0, (k) => watch(k, ming));
	if (!p.water)
		put("land/" + city, 0, 0, 0, (k) =>
			k.block(
				dye(0xc5aa83, "earth", steppe ? 60 : ming ? 62 : 63),
				0,
				-0.5,
				0,
				1140,
				1,
				1140,
			),
		);
	if (tang) {
		const a = h + 12;
		for (const s of sides) {
			const dir = -s * half;
			for (const [start, end] of [
				[-72, -41],
				[-35, 9],
				[15, 71],
			] as const)
				put("ward/" + (end - start), a * s, (start + end) / 2, dir, (k) =>
					ward(k, end - start),
				);
			for (const z of [12, -38]) {
				put("wardGate", a * s, z, dir, wardGate);
				for (const i of sides)
					put("torch", s * (a - 1.16), z + i * 5.4, dir, (k) =>
						pennant(k, 5.51, dye(0x9f4c35, "cloth", 3)),
					);
			}
			for (const z of [-72, -47, ...(s > 0 ? [-2] : []), 71]) {
				const length = 91 - a;
				put("block/" + length, (a + length / 2) * s, z, 0, (k) =>
					ward(k, length),
				);
			}
			for (const z of [-56, -27, -16, -5, 5, 20, 31, 42, 53, 64])
				tree((a - 1.82) * s, z, 7.1 + rand() * 3.4);
			for (const [l, r] of [
				[-69, -40],
				[-36, 10],
				[14, 72],
			] as const)
				put("drain/" + (r - l), (a - 2.36) * s, (l + r) / 2, 0, (k) => {
					k.block(blue, 0, 0.002, 0, 0.58, 0.008, r - l);
					for (const i of sides)
						k.block(stone, i * 0.34, 0.07, 0, 0.132, 0.14, r - l);
				});
		}
		put("sideGate", -58, -2, 0, wardGate);
		put("sideGate", -46, -2, 0, wardGate);
		for (const [x1, x2] of [
			[-91, -61],
			[-55, -49],
			[-43, -a],
		] as const)
			put("block/" + (x2 - x1), (x1 + x2) / 2, -2, 0, (k) => ward(k, x2 - x1));
		put("temple", 0, -64, 0, (k) => palace(k, false));
		put("westHall", -46, -13, 0, (k) => {
			k.block(stone, 0, 0.49, 0, 18, 1, 10);
			stairs(k.local(0, 0, 5), 5.32, 6);
			hall(k.local(0, 1, 0), 5, 7, false);
		});
		put("tower/7", -29, -19, 0, (k) => pagoda(k, 7));
		put("eastTower", 43, -15, 0, (k) => pagoda(k, 5));
		put("lamps", -46, 3, 0, stupaCourt);
		put("lamps", 0, -49.5, 0, stupaCourt);
		row(48, 6, 0, 46);
		row(48, 18, Math.PI, 46);
		row(53, -32, Math.PI, 50);
		courts([-82, -64, -45, -27, 28, 46, 64, 82], [32, 49, 66]);
		courts([-86, 82], [-61, -36, -16, 9]);
		courts([-69], [-61, -29, 9]);
		courts([-43, -25, 28, 47, 65], [-61]);
		for (const s of sides)
			for (const z of [23, 40]) {
				put("blockSide", s * 55, z, 0, (k) => ward(k, 72, 2.75));
			}
		put("well", -31, 7, 0, well);
	} else if (steppe) {
		put("palace", 0, -64, 0, (k) => palace(k, true));
		put("white", -43, -55, 0, shrine);
		for (const i of sides) {
			put("annex", i * 21, -30, -i * half, (k) => hall(k, 5, 6, true));
			for (const z of [-21, -35]) tree(i * 29, z);
			for (const z of [0, 15, 36, 59]) {
				const x = i * (h + 6.23);
				const style = z === 15 ? 1 : Math.floor(rand() * 3);
				tent(x, z, -i * 0.86, style);
			}
			for (const x of [28, 46, 65, 82]) {
				for (const z of [4, 14, 34, 56, 69]) {
					if (z === 34 && x < 50) continue;
					const style = Math.floor(rand() * 3);
					tent(i * (x + rand() * 3), z + rand() * 1.6, rand() * 2 - 1, style);
				}
			}
			for (const z of [9, 42, 65])
				put("banner", i * (h + 1), z, 0, (k) => pennant(k, 5.7, indigo));
			for (let j = 0; j < 120; j++) {
				const x = i * (h + rand() * 92),
					z = rand() * 145 - 27,
					turn = rand() * 6;
				// Traffic across the trading square tramples the tufts between tents.
				if (Math.abs(x) < 43 && Math.abs(z - 23.5) < 3.2) continue;
				put("grass", x, z, turn, grass);
			}
			for (const z of [92, 109])
				for (let j = 0; j < 32; j++)
					put(
						"grass",
						i * (6 + rand() * 85),
						z + rand() * 12,
						rand() * 6,
						grass,
					);
			for (let j = 0; j < 11; j++)
				tree(i * (66 + rand() * 22), -20 - rand() * 51, 6 + 4 * rand());
		}
		put("saddle", h + 0.67, 32, 0, saddle);
		put("saddle", -h - 1.72, 16.7, Math.PI, saddle);
		for (const x of [-42, -35, -28, 28, 35, 42]) {
			put("trade", x, 30, 0, (k) => {
				for (const i of sides)
					for (const j of sides)
						k.pole(beam, [i * 3, 0, j * 1.81], [i * 3, 3, j * 1.81], 0.089);
				for (const i of sides)
					k.face(
						indigo,
						[-3.14, 3, 1.87 * i],
						[3.14, 3, 1.87 * i],
						[3.14, 3.95, 0],
						[-3.14, 3.95, 0],
					);
				k.block(beam, 0, 3.92, 0, 6.5, 0.13, 0.18);
			});
			const t = Math.floor(rand() * 4);
			put("counter/" + t, x, 28.65, Math.PI, (k) => counter(k, t));
			put("cargo", x + 2.03, 29, 0, (k) => {
				load(k);
				bale(k, 0, 0.721, 0, 1.48);
			});
		}
		for (const s of sides)
			for (const z of [-64, -48, -32, -15]) tent(126 * s, z, 0, 1, "outlying");
	} else if (ming) {
		for (const s of sides) {
			row(s * h, 10, -s * half, 32);
			row(s * h, -36, -s * half, 36);
			for (const i of sides) row(47 * s, -12 + i * 5, i < 0 ? 0 : Math.PI, 66);
			courts([29 * s, 48 * s, 67 * s, 85 * s], [-66, -48, -31, 8, 25, 42, 59]);
			for (const z of [-58, -16, -8, 29]) tree(s * (h + 4), z);
		}
		put("pailou", 0, -12, 0, (k) => archway(k, true));
		put("yamen", 0, -66, 0, (k) => palace(k, false));
		put("tower/6", 67, 71, 0, (k) => pagoda(k, 6));
	} else {
		put("banks/" + port, 0, 0, 0, (k) => banks(k, port));
		put(port ? "marble" : "rainbow", 0, 0, 0, (k) => bridge(k, port));
		for (const i of sides) {
			row(h * i, 47, -i * half, 46, port && i === 1);
			if (port) {
				row(h * i, -30, -i * half, 12);
				row(h * i, -53, -i * half, 14, true);
				if (i > 0) row(i * 48, -37, Math.PI, 70, true);
				row(i * 48, -45, 0, 70, true);
			} else row(h * i, -39, -i * half, 32);
			for (const s of sides) {
				if (i < 0 && port) continue;
				row(48 * i, 18 * s, s > 0 ? Math.PI : 0, 68);
				put("dock", i * 31, s * 10, s > 0 ? Math.PI : 0, dock);
				put("junk/" + (s === i), i * 31, s * 4.38, s < 0 ? Math.PI : 0, (k) =>
					junk(k, s === i),
				);
				tree(11 * i, s * 19);
				for (const x of [22, 44, 73]) tree(x * i, 11.08 * s, 5.74 + rand() * 2);
			}
			courts(
				[i * 25, i * 43, i * 61, i * 80],
				port ? [51, 69] : [34, 52, 69, -34, -52, -69],
			);
			if (port) courts(i < 0 ? [-25, -76] : [25, 43, 61, 80], [-67]);
		}
		if (port) {
			put("stupa", -51, -61, 0, shrine);
			put("portRoof", -43, 39, Math.PI, (k) => hall(k, 5, 7, true));
			for (const x of [-81, -73, -49, -34, -13, 18, 29, 34, 55, 71]) {
				tree(x, -54, 7 + rand() * 3);
				if (x < -27) tree(x, -35, 6 + rand() * 3.7);
			}
			put("edge", -27.79, 17, -half, (k) => {
				k.block(beam, 0, 0.39, 0, 0.278, 0.78, 0.278);
				for (const i of sides)
					k.block(beam, i * 3.4, 0.39, 0, 0.278, 0.78, 0.278);
				k.block(beam, 0, 0.75, 0, 7.06, 0.146, 0.16);
			});
			put("arrival", -48, 2, 0.31, (k) => junk(k, false));

			put("sluice", 65, 0, 0, sluice);
			for (const s of sides) {
				put("hoist", -44, s * 29.01, s > 0 ? Math.PI : 0, hoist);
				put("dock", -44, s * 29, s > 0 ? Math.PI : 0, dock);
				put("junk/true", -44, s * 23.85, 0, (k) => junk(k, true));
				put("junk/false", -66, s * 12, s * 0.67, (k) => junk(k, false));
				if (s > 0) put("store", -66, 39, Math.PI, (k) => hall(k, 5, 7, false));
			}
			for (const x of [-38, -48, -56, -73]) {
				put("freight", x, 35.3, 0, (k) => {
					for (const s of sides) {
						load(k.local(s * 0.75, 0, 0));
						load(k.local(s * 0.75, 0.723, 0));
					}
					basket(k.local(2, 0, 0));
					k.prop("jar", [-1.91, 0, 0]);
				});
			}
		} else {
			put("wineArch", 0, -31, 0, (k) => archway(k, false));
			put("loading", 31, 10.46, Math.PI, hoist);
			put("tower/5", -13, -66, 0, (k) => pagoda(k, 5));
			put("junk/false", -13, -4, 0.15, (k) => junk(k, false));
			put("junk/false", 53, 3, 0.14, (k) => junk(k, false));
		}
		put("hall/" + port, 0, -69, 0, (k) => hall(k, 5, 8, port));
	}
	if (!steppe)
		for (const s of sides)
			for (let i = 0; i < 31; i++)
				tree(s * (22 + rand() * 96), south + 9 + rand() * 37);
	return { all, trees, houses };
}
