/** All of the fair but its great halls: the land and its shores, the basin's edge, statues and fountains, and what lay farther off. */
import {
	ExtrudeGeometry,
	Path,
	Shape,
	ShapeGeometry,
	SphereGeometry,
	TorusGeometry,
} from "three";
import { randomOf } from "../../algorithms/random";
import {
	type Frame,
	frame,
	hipped,
	joined,
	type Kit,
	lathe,
	part,
	Stuff,
	type V3,
	within,
} from "./kit";
import {
	basin,
	canals,
	DECK,
	farther,
	halls,
	inBasin,
	island,
	lagoon,
	LEVEL,
	northPond,
	type Rect,
	shore,
	southPond,
	type Spot,
	WEST,
	wheel,
} from "./plan";

const { PI, cos, sin, hypot, atan2 } = Math;
const GOLD = "#c39a4e";
const STONE = "#c9c0ae";
const COATS = [
	"#434147",
	"#554b43",
	"#4d5158",
	"#cfc8ba",
	"#77656f",
	"#5f6b79",
	"#8b8472",
	"#b9ae9f",
];
/** Where the land goes on, far beyond the fair, to the south, the west and the north. */
const FAR = 5200;
/** From one street of the city to the next. */
export const STREET = 100;
/** How high the ground lies over the water's bed. */
const BED = 2.4;

/** Whether a place is within a ring. */
export function inRing(ring: readonly Spot[], x: number, z: number) {
	let is = false;
	for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
		const [[a, b], [c, d]] = [ring[i]!, ring[k]!];
		if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) is = !is;
	}
	return is;
}
const flat = (ring: readonly Spot[], Kind: typeof Shape | typeof Path) => {
	const path = new Kind();
	for (const [i, [x, z]] of ring.entries())
		if (i) path.lineTo(x, -z);
		else path.moveTo(x, -z);
	path.closePath();
	return path;
};
/** The upright faces under a ring's edge, down into the water. */
function wall(ring: readonly Spot[], closed = true) {
	const parts = [];
	for (let i = closed ? 0 : 1; i < ring.length; i++) {
		const [[ax, az], [bx, bz]] = [ring.at(i - 1)!, ring[i]!];
		const long = hypot(bx - ax, bz - az);
		const plate = new ShapeGeometry(
			flat(
				[
					[0, 0],
					[long, 0],
					[long, BED - LEVEL],
					[0, BED - LEVEL],
				],
				Shape,
			) as Shape,
		);
		plate.rotateY(-atan2(bz - az, bx - ax)).translate(ax, 0, az);
		parts.push(part(plate));
	}
	return joined(parts);
}

function buildLandAndMonuments(kit: Kit, world: Frame) {
	const { put, once, string } = kit;
	// ---- The land, with the waters cut out of it.
	once(
		"land",
		() => {
			const land = flat(
				[...shore, [-FAR, -80], [-FAR, -FAR], [FAR, -FAR], [FAR, 700]],
				Shape,
			) as Shape;
			for (const ring of [basin, lagoon, northPond, southPond])
				land.holes.push(flat(ring, Path));
			return part(
				new ShapeGeometry([land, flat(island, Shape) as Shape]).rotateX(
					-PI / 2,
				),
			);
		},
		{ stuff: Stuff.ground, tint: "#ada28d" },
	);
	once("quays", () => joined([wall(basin), wall(shore, false)]), {
		stuff: Stuff.stone,
		tint: STONE,
	});
	once(
		"banks",
		() =>
			joined([lagoon, northPond, southPond, island].map((ring) => wall(ring))),
		{
			stuff: Stuff.grass,
			tint: "#656b4f",
		},
	);
	// (The water gate goes in under the terrace.)
	for (const [z, yaw] of [
		[-0.12, PI],
		[DECK + 0.05, 0],
	] as const)
		put(
			"culvert",
			frame(0, z, yaw, LEVEL - 0.6),
			[0, 0, 0],
			1,
			{ tint: "#4b4a47" },
			() =>
				part(
					new ShapeGeometry(
						flat(
							[
								[-3, 0],
								[3, 0],
								[3, -1.9],
								[-3, -1.9],
							],
							Shape,
						) as Shape,
					),
					Stuff.plain,
				),
		);

	// ---- The balustrade round the basin, and a line of lamps under its coping.
	{
		for (let i = 0; i < basin.length; i++) {
			const [a, b] = [basin.at(i - 1)!, basin[i]!];
			const long = hypot(b[0] - a[0], b[1] - a[1]);
			const many = Math.max(1, Math.round(long / 4));
			const f = frame(a[0], a[1], -atan2(b[1] - a[1], b[0] - a[0]));
			for (let k = 0; k < many; k++) {
				const x = ((k + 0.5) * long) / many;
				const at = within(f, [x, 0, 0]);
				if (inFountain(at.x, at.z)) continue;
				if (at.z > -26) {
					put("balusters", f, [x, 0, -0.3], [long / many / 4, 1, 1]);
					continue;
				}
				put("box", f, [x, 0, -0.3], [long / many, 1, 0.34], {
					stuff: Stuff.rail,
					each: 0.34,
				});
				if (k % 3 === 0) put("box", f, [x, 0, -0.3], [0.8, 1.15, 0.6]);
			}
			string(
				f,
				[
					[0, -0.35, 0.12],
					[long, -0.35, 0.12],
				],
				1.1,
				0.8,
			);
		}
	}

	// ---- Lawns with a stone kerb, and the lamps along the ways.
	const lawns: Rect[] = [
		[54, -304, 77, -224],
		[54, -149, 77, -78],
		[-77, -304, -54, -224],
		[-77, -149, -54, -78],
		[112, -556, 300, -528],
		[-98, -500, -64, -420],
		[62, -500, 90, -420],
		[52, -36, 78, 14],
		[-76, -36, -52, 14],
	];
	for (const [x0, z0, x1, z1] of lawns) {
		const f = frame((x0 + x1) / 2, (z0 + z1) / 2);
		put("box", f, [0, 0, 0], [x1 - x0, 0.22, z1 - z0], {
			stuff: Stuff.stone,
			tint: STONE,
		});
		put("box", f, [0, 0, 0], [x1 - x0 - 0.8, 0.34, z1 - z0 - 0.8], {
			stuff: Stuff.grass,
			tint: "#535a3f",
		});
		for (const [g, h] of [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		] as const)
			put(
				"dome",
				f,
				[g * (x1 - x0 - 6) * 0.5, 0.3, h * (z1 - z0 - 6) * 0.5],
				[1.7, 1.3, 1.7],
				{ stuff: Stuff.leaf, tint: "#515c41" },
			);
	}
	const post = (x: number, z: number) => {
		put("lamppost", world, [x, 0, z], 4.8, {
			stuff: Stuff.plain,
			tint: "#54534d",
		});
		kit.lamps.push(x, 4.2, z, 3.4);
	};
	for (const g of [-1, 1]) {
		for (let z = -58; z > -312; z -= 24) post(g * 49, z);
		for (let z = -70; z > -312; z -= 30) post(g * 82, z);
		for (let x = 90; x < 320; x += 26)
			if (g > 0 || x < 240) {
				post(g * x, canals.from - 5);
				if (g > 0) post(g * x, canals.to + 5);
			}
		for (let k = 0; k < 5; k++) {
			const a = 0.24 + k * 0.3;
			post(g * (4 + 45 * sin(a)), -44.6 + 49 * cos(a));
		}
		for (const z of [-430, -470, -505, -590, -630]) post(g * 52, z);
	}

	republic(kit);
	columbia(kit);
	// ---- The columns with ships' bows and Neptune on them, and the beasts of the prairie at the bridges.
	for (const [x, z] of [
		[-34, -424],
		[34, -424],
		[-73, -331],
		[73, -331],
		[-88, -388],
		[88, -388],
	] as const) {
		put("box", world, [x, 0, z], [4.4, 3, 4.4]);
		put("column", world, [x, 3, z], [1.15, 17, 1.15]);
		for (const y of [8, 11.4, 14.8])
			for (const yaw of [0, PI / 2])
				put("hull", world, [x, y, z], [7, 7, 4.4], { yaw });
		put("figure", world, [x, 20, z], 4.4);
	}
	bridge(kit, frame(91, (canals.from + canals.to) / 2, PI / 2), 16);
	bridge(kit, frame(-97, (canals.from + canals.to) / 2, PI / 2), 16);
	bridge(kit, frame(332, (canals.from + canals.to) / 2, PI / 2), 12);
	for (const g of [-1, 1])
		for (const z of [canals.from - 4, canals.to + 4])
			for (const x of [79, 103]) {
				put("box", world, [g * x, 0, z], [2.4, 2.6, 4.4]);
				put("beast", world, [g * x, 2.6, z], [3.2, 2.5, 3.6], {
					yaw: g > 0 ? -PI / 2 : PI / 2,
					tint: "#9b9182",
				});
			}
	// ---- Two round temples at the peristyle, and the stands of the bands.
	for (const [x, z, r] of [
		[66.6, 24.5, 5.4],
		[-61, 27, 5.4],
		[60, -464, 6.4],
		[-68, -461, 6.4],
	] as const) {
		put("drum", world, [x, 0, z], [r + 1, 0.8, r + 1]);
		for (let k = 0; k < 10; k++) {
			const a = (k / 10) * 2 * PI;
			put(
				"column",
				world,
				[x + (r - 0.5) * cos(a), 0.8, z + (r - 0.5) * sin(a)],
				[0.34, 5.4, 0.34],
			);
		}
		put("drum", world, [x, 6.2, z], [r + 0.4, 1.3, r + 0.4]);
		put("dome", world, [x, 7.5, z], [r - 0.2, 2.2, r - 0.2], {
			stuff: Stuff.slate,
			tint: "#a09f95",
			each: 16,
		});
		string(
			world,
			Array.from({ length: 13 }, (_, k): V3 => [
				x + (r + 0.5) * cos((k * PI) / 6),
				6.3,
				z + (r + 0.5) * sin((k * PI) / 6),
			]),
			0.8,
		);
	}
}

function buildFartherHalls({ put }: Kit) {
	for (const one of farther) {
		const { at, size, map: on, high, dome, tint, roof, name } = one;
		const [w, d] = size.map((n) => n * 0.3048) as [number, number];
		const f = frame(at[0], at[1], on ? 0.3752 : 0);
		put("box", f, [0, 0, 0], [w, high, d], { stuff: Stuff.windows, tint });
		put("box", f, [0, high, 0], [w + 1.6, 1, d + 1.6], { tint });
		const low: Rect = [-w / 2 + 2, -d / 2 + 2, w / 2 - 2, d / 2 - 2];
		const more = { stuff: Stuff.roof, tint: roof ?? "#8f9694" };
		put(`roof-${name}`, f, [0, high + 1, 0], 1, more, () =>
			hipped(
				low,
				[
					[0, 0],
					[Math.min(w, d) * 0.3, 6],
				],
				Stuff.own,
			),
		);
		for (const a of [-1, 1])
			for (const b of [-1, 1]) {
				put(
					"box",
					f,
					[a * (w / 2 - 6), 0, b * (d / 2 - 6)],
					[14, high + 5, 14],
					{ stuff: Stuff.windows, tint },
				);
				put(
					"dome",
					f,
					[a * (w / 2 - 6), high + 5, b * (d / 2 - 6)],
					[5.4, 4, 5.4],
					{ ...more, stuff: Stuff.slate, each: 16 },
				);
			}
		for (const [x, z, yaw] of [
			[w / 2, 0, 0],
			[-w / 2, 0, 0],
			[0, d / 2, PI / 2],
			[0, -d / 2, PI / 2],
		] as const) {
			const face = within(f, [x, 0, z], yaw);
			put("box", face, [0, 0, 0], [6, high + 6, 26], {
				stuff: Stuff.windows,
				tint,
			});
			put("gable", face, [0, high + 6, 0], [28, 5, 7], { yaw: PI / 2, tint });
		}
		if (dome) {
			const [r, top] = dome;
			const foot = Math.max(high + 5, top - r * 1.35);
			put("drum", f, [0, high, 0], [r * 1.05, foot - high, r * 1.05], {
				stuff: Stuff.windows,
				tint,
			});
			put("dome", f, [0, foot, 0], [r, top - foot, r], {
				stuff: name === "Horticulture" ? Stuff.roof : Stuff.slate,
				tint: roof ?? "#a9a792",
				each: 16,
			});
			put("spire", f, [0, top - 0.5, 0], [r * 0.12, r * 0.5, r * 0.12], {
				tint,
			});
		}
	}
}

export function buildGrounds(kit: Kit, seed: number) {
	const { put } = kit;
	const random = randomOf(seed, 1893);
	const world = frame(0, 0);
	const pick = <T>(of: readonly T[]) => of[Math.floor(random() * of.length)]!;

	buildLandAndMonuments(kit, world);

	// ---- Whoever walks there (but on the terrace, where people of flesh and blood act), and the boats.
	const walks: readonly (readonly [Rect, number])[] = [
		[[46, -310, 53, -60], 90],
		[[-53, -310, -46, -60], 90],
		[[78, -305, 99, -80], 130],
		[[-98, -305, -78, -80], 100],
		[[-90, -505, 90, -444], 200],
		[[-60, -660, 60, -585], 60],
		[[92, -405, 320, -390], 90],
		[[92, -330, 320, -314], 70],
		[[-60, 30, 60, 42], 70],
		[[-240, -404, -110, -388], 40],
	];
	for (const [[x0, z0, x1, z1], many] of walks)
		for (let i = 0; i < many; i++) {
			const [x, z] = [x0 + random() * (x1 - x0), z0 + random() * (z1 - z0)];
			if (inBasin(x, z) || inFountain(x, z)) continue;
			const along = x1 - x0 > z1 - z0;
			const room = along ? Math.min(x - x0, x1 - x) : Math.min(z - z0, z1 - z);
			const stands = random() < 0.35;
			for (const beside of random() < 0.55 ? [0, 0.62] : [0]) {
				// (Men are narrower, without a skirt, and dark.)
				const [man, high] = [random() < 0.5, 1.58 + 0.2 * random()];
				put(
					"visitor",
					world,
					[along ? x : x + beside, 0, along ? z + beside : z],
					[high * (man ? 0.78 : 1), high, high * (man ? 0.7 : 1)],
					{
						yaw: (along ? PI / 2 : 0) + (random() < 0.5 ? PI : 0),
						stuff: Stuff.plain,
						tint: pick(man ? COATS.slice(0, 3) : COATS.slice(3)),
						goes:
							stands || room < 2
								? [0.001, 0, 0]
								: [Math.min(room * 2, 60), 0.7 + 0.4 * random(), 99 * random()],
					},
				);
			}
		}
	for (const [x, z, yaw, far, launch] of [
		[-22, -96, 0.1, 60, 0],
		[17, -150, PI + 0.2, 80, 0],
		[-12, -214, 0.05, 90, 1],
		[27, -262, 0.02, 90, 0],
		[-30, -300, 0.1, 60, 0],
		[4, -345, PI / 2, 80, 1],
		[-6, -118, PI - 0.15, 70, 1],
		[180, -352, PI / 2, 200, 0],
		[560, -420, 0.9, 120, 1],
	] as const) {
		const goes = [far, launch ? 1.5 : 0.8, far * random()] as const;
		const long = launch ? 10 : 9;
		const boat = frame(x, z, yaw, LEVEL);
		const more = { goes, stuff: Stuff.plain };
		put(
			"hull",
			boat,
			[0, 0.55, 0],
			[long * (launch ? 1.15 : 0.95), long * 0.8, long],
			{ ...more, tint: "#4a3f38" },
		);
		// (Its bow, its stern, and the one who rows it, standing.)
		if (!launch)
			for (const g of [-1, 1])
				put("box", boat, [0, 0.5, g * long * 0.49], [0.12, 1.5, 0.35], {
					...more,
					tint: "#4a3f38",
					tips: g * -0.35,
				});
		else
			put("box", boat, [0, 2.2, 0], [1.5, 0.1, 6.4], {
				...more,
				tint: "#d5cbb6",
			});
		for (const at of launch ? [-2.4, -1.2, 0, 1.2, 2.4] : [-1, 0.2, 1.2])
			put("visitor", boat, [at % 1 ? 0.3 : -0.2, 0.3, at], [1.2, 1.15, 1.2], {
				...more,
				tint: pick(COATS),
			});
		if (!launch)
			put("visitor", boat, [0, 0.75, -3.4], 1.7, { ...more, tint: "#8a4d44" });
	}

	// ---- The trees of the wooded island, of the shores, and of all that lies round the fair.
	const tree = (x: number, z: number, high: number) =>
		put("tree", world, [x, 0, z], [high * 0.95, high, high * 0.95], {
			yaw: random() * 6,
			stuff: Stuff.leaf,
			tint: pick(["#4f5b3f", "#5a6547", "#475340", "#646b4b"]),
		});
	const waters = [basin, lagoon, northPond, southPond];
	const taken = [
		...Object.values(halls),
		...farther.map(({ at: [x, z], size: [w, d], map: on }): Rect => {
			const [a, b] = [
				(on ? Math.max(w, d) : w) * 0.165,
				(on ? Math.max(w, d) : d) * 0.165,
			];
			return [x - a, z - b, x + a, z + b];
		}),
	];
	const free = (x: number, z: number) =>
		!taken.some(
			([x0, z0, x1, z1]) =>
				x > x0 - 9 && x < x1 + 9 && z > z0 - 9 && z < z1 + 9,
		) &&
		!waters.some((ring) => inRing(ring, x, z)) &&
		z < shoreAt(x) - 14;
	for (let i = 0; i < 520; i++) {
		const [x, z] = [404 + random() * 540, -580 + random() * 230];
		if (inRing(island, x, z)) tree(x, z, 7 + 6 * random());
	}
	for (let i = 0; i < 2600; i++) {
		const [x, z] = [-900 + random() * 2500, -1500 + random() * 1700];
		// (None in the court, nor before it.)
		if (x > -266 && x < 330 && z > -760) continue;
		if (z > -820 && random() < 0.55) continue;
		if (free(x, z)) tree(x, z, 6 + 7 * random());
	}
	// (The city beyond the fence, in the haze.)
	for (let i = 0; i < 2600; i++) {
		const [k, side] = [
			Math.floor(random() ** 1.5 * 24),
			random() < 0.5 ? -1 : 1,
		];
		const [x, z] = [-1900 + random() * 4400, -905 - k * STREET + side * 19];
		if (
			(Math.abs(x - 1375) < 150 && z > -2100) ||
			Math.abs(((x + 1e4) % (STREET * 2)) - STREET) < 14
		)
			continue;
		put(
			"box",
			world,
			[x, 0, z],
			[8 + 20 * random(), 6 + 11 * random() ** 3, 10 + 7 * random()],
			{
				stuff: Stuff.windows,
				tint: pick(["#8f7466", "#94806f", "#a39a8a", "#7f7468"]),
			},
		);
	}

	buildFartherHalls(kit);
	ferris(kit);
}
/** The round pool of the fountain at the basin's west end, a little over the basin. */
const POOL = { at: [0, WEST + 3] as Spot, round: 27.6 } as const;
const inFountain = (x: number, z: number) =>
	hypot(x - POOL.at[0], z - POOL.at[1]) < POOL.round + 0.6;
/** Where the lake begins there, roughly. */
const shoreAt = (x: number) =>
	x > 520 ? 0 + (x - 520) * 0.18 : x < -139 ? 20 + (-139 - x) * 0.25 : 40;

/** The Statue of the Republic, by Daniel Chester French, gilded: she looks to the Administration Building. */
function republic({ put, once }: Kit) {
	const f = frame(2, -39, PI, LEVEL - 0.5);
	put("box", f, [0, 0, 0], [15, 2.2, 15]);
	put("box", f, [0, 2.2, 0], [12.6, 0.8, 12.6]);
	put("box", f, [0, 3, 0], [10, 8.4, 10]);
	put("box", f, [0, 3, 0], [11, 0.9, 11]);
	put("box", f, [0, 11, 0], [11.4, 1, 11.4]);
	put("box", f, [0, 12, 0], [8.4, 0.7, 8.4], { stuff: Stuff.gold, tint: GOLD });
	once(
		"republic",
		() => {
			const robe = lathe(
				[
					[2.75, 0],
					[2.7, 0.8],
					[2.5, 4],
					[2.2, 8],
					[1.95, 11],
					[2.15, 12.4],
					[2.2, 14],
					[2.05, 15.2],
					[1.2, 15.9],
					[0.62, 16.2],
					[0.55, 16.9],
				],
				72,
			);
			// (It falls in folds, deeper to the hem.)
			const place = robe.getAttribute("position");
			for (let i = 0; i < place.count; i++) {
				const [x, y, z] = [place.getX(i), place.getY(i), place.getZ(i)];
				const a = atan2(z, x);
				const deep = 0.16 * (1 - y / 17) + (y > 11 && y < 15.5 ? 0.05 : 0);
				const by =
					1 +
					deep *
						(0.6 * sin(a * 11 + y * 0.16) + 0.4 * sin(a * 17 + 1.3 - y * 0.22));
				place.setXYZ(i, x * by * (y > 14 ? 1.08 : 1), y, z * by * 0.86);
			}
			robe.computeVertexNormals();
			const ball = (r: number, at: V3, size: V3 = [1, 1, 1]) =>
				part(new SphereGeometry(r, 14, 10), Stuff.own, { at, size });
			/** Round and ever thinner from place to place. */
			const limb = (
				...on: readonly (readonly [x: number, y: number, r: number])[]
			) =>
				on.flatMap(([x, y, r], i) => {
					const next = on[i + 1];
					if (!next) return [ball(r, [x, y, 0])];
					const [dx, dy] = [next[0] - x, next[1] - y];
					return [
						ball(r, [x, y, 0]),
						part(
							lathe(
								[
									[r, 0],
									[next[2], hypot(dx, dy)],
								],
								12,
							),
							Stuff.own,
							{ at: [x, y, 0], turn: -atan2(dx, dy) },
						),
					];
				});
			const arm = (g: number) => [
				...limb(
					[g * 1.5, 15, 0.95],
					[g * 2.7, 15.5, 0.82],
					[g * 3.7, 16.5, 0.6],
					[g * 4.15, 18.2, 0.5],
					[g * 4.35, 20.1, 0.33],
					[g * 4.4, 20.6, 0.4],
				),
				// (The mantle falls from it, wide.)
				...limb(
					[g * 2.9, 15.6, 0.7],
					[g * 2.75, 13.8, 0.62],
					[g * 2.4, 11.6, 0.4],
				),
				...limb(
					[g * 2.2, 15.2, 0.85],
					[g * 2.1, 12.6, 0.7],
					[g * 1.8, 9.4, 0.4],
				),
			];
			return joined([
				part(robe),
				ball(1.02, [0, 18, 0.05], [0.86, 1.15, 1]),
				ball(0.98, [0, 18.35, -0.15], [0.98, 0.9, 1.06]),
				ball(0.5, [0, 18.2, -1.15]),
				part(
					new TorusGeometry(0.98, 0.14, 6, 16).rotateX(PI / 2.4),
					Stuff.own,
					{ at: [0, 18.55, 0.05], size: [0.92, 1, 1.05] },
				),
				...arm(-1),
				...arm(1),
				// Her right hand has the globe with an eagle on it, her left the staff with the cap of liberty.
				ball(0.85, [-4.4, 21.6, 0]),
				ball(0.42, [-4.4, 23, 0], [0.8, 1.7, 0.8]),
				...[-1, 1].map((g) =>
					part(
						lathe(
							[
								[0.02, 0],
								[0.42, 0.7],
								[0.3, 1.7],
								[0.02, 2.5],
							],
							6,
						),
						Stuff.own,
						{
							at: [-4.4 + g * 0.2, 22.8, 0],
							size: [1, 1, 0.3],
							turn: -g * 0.75,
						},
					),
				),
				part(
					lathe(
						[
							[0.13, 0],
							[0.11, 25.6],
						],
						7,
					),
					Stuff.own,
					{ at: [4.55, 0.2, 0.3] },
				),
				part(
					lathe(
						[
							[0.62, 0],
							[0.55, 0.5],
							[0.3, 1.1],
							[0.02, 1.4],
						],
						10,
					),
					Stuff.own,
					{ at: [4.55, 25.4, 0.3] },
				),
			])
				.rotateY(f.yaw)
				.translate(f.x, f.y + 12.7, f.z);
		},
		{ stuff: Stuff.gold, tint: GOLD },
	);
}
/** The fountain of the Barge of State, by Frederick MacMonnies, and an electric fountain on either side. */
function columbia({ put, once, string }: Kit) {
	const [x, z] = POOL.at;
	const f = frame(x, z);
	const r = POOL.round;
	once(
		"pool",
		() =>
			joined([
				part(
					lathe(
						[
							[r + 0.6, LEVEL - 1],
							[r + 0.6, 1.05],
							[r - 0.2, 1.05],
							[r - 0.2, 0.5],
						],
						56,
					),
				),
				part(
					lathe(
						[
							[r, 0.72],
							[0.01, 0.72],
						],
						40,
					),
					Stuff.pool,
				),
			]).translate(x, 0, z),
		{ stuff: Stuff.plaster },
	);
	string(
		f,
		Array.from({ length: 41 }, (_, k): V3 => [
			(r + 0.7) * cos((k * PI) / 20),
			0.9,
			(r + 0.7) * sin((k * PI) / 20),
		]),
		0.9,
	);
	put("hull", f, [0, 3.6, 0], [30, 26, 21]);
	put("box", f, [0, 3.4, 0], [4.6, 1.2, 15]);
	put("box", f, [0, 4.4, -0.6], [3.4, 3, 4]);
	put("box", f, [0, 7.4, -0.6], [2.6, 3, 3]);
	put("figure", f, [0, 10.4, -0.6], 5);
	put("figure", f, [0, 4.4, 8.4], 4.4);
	put("figure", f, [0, 4.4, -8], 4.6);
	for (const g of [-1, 1]) {
		for (const at of [-4.4, -1.8, 0.8, 3.4]) {
			put("figure", f, [g * 2, 3.6, at], 3.2, { leans: g * 0.2 });
			put("pole", f, [g * 2.4, 4.8, at], [20, 7.4, 20], {
				leans: g * (PI * 0.72) * -1,
				tint: STONE,
			});
		}
		for (const [a, far] of [
			[0.5, 15],
			[1.15, 18],
			[1.9, 16],
		] as const) {
			put("beast", f, [g * far * sin(a), 0.2, far * cos(a)], [4, 3.2, 4.4], {
				yaw: g * 0.5,
			});
			put("figure", f, [g * far * sin(a), 2.2, far * cos(a) - 0.4], 2.6);
		}
		for (let k = 0; k < 9; k++) {
			const a = 0.16 + k * 0.34;
			put(
				"jet",
				f,
				[g * 21 * sin(a), 0.7, 21 * cos(a)],
				[1.5, 5.4 + 3 * (k % 2), 1.5],
				{ stuff: Stuff.spray, tint: "#dfe4e2" },
				jet,
			);
		}
		// (Of the electric fountains the middle jet went up a hundred and fifty feet.)
		const pool = frame(g * 60, -401);
		put("drum", pool, [0, LEVEL, 0], [10.7, 3.4, 10.7]);
		put("drum", pool, [0, LEVEL, 0], [9.9, 3.44, 9.9], { stuff: Stuff.pool });
		put("jet", pool, [0, 1.2, 0], [3.6, 38, 3.6], {
			stuff: Stuff.spray,
			tint: "#dfe4e2",
		});
		for (let k = 0; k < 8; k++)
			put(
				"jet",
				pool,
				[6.4 * cos((k * PI) / 4), 1.2, 6.4 * sin((k * PI) / 4)],
				[1.8, 12, 1.8],
				{ stuff: Stuff.spray, tint: "#dfe4e2" },
			);
	}
}
/** Water that goes up and falls apart: narrow at its foot, one high. */
const jet = () =>
	part(
		lathe(
			[
				[0.07, 0],
				[0.16, 0.5],
				[0.34, 0.8],
				[0.3, 0.94],
				[0.1, 1],
			],
			12,
		),
	);

/** Three low arches over a canal, along x; so wide is its way. */
function bridge(kit: Kit, f: Frame, wide: number) {
	const half = (canals.to - canals.from) / 2 + 3;
	kit.put(`bridge-${wide}`, f, [0, 0, -wide / 2], 1, { tint: STONE }, () => {
		const side = new Shape();
		side.moveTo(-half, -4.6);
		side.lineTo(half, -4.6);
		side.lineTo(half, 0);
		for (let i = 1; i <= 12; i++) {
			const x = half - (i / 12) * 2 * half;
			side.lineTo(x, 2.5 * cos((x / half) * PI * 0.5) ** 1.2);
		}
		for (const x of [-15.6, 0, 15.6]) {
			const [r, up] = [6, x ? 2.6 : 3.4];
			const hole = new Path();
			hole.moveTo(x + r, -4.5);
			for (let i = 0; i <= 12; i++)
				hole.lineTo(
					x + r * cos((i / 12) * PI),
					LEVEL - 0.6 + up * sin((i / 12) * PI),
				);
			hole.lineTo(x - r, -4.5);
			side.holes.push(hole);
		}
		return part(
			new ExtrudeGeometry(side, { depth: wide, bevelEnabled: false }),
			Stuff.stone,
		);
	});
	for (const z of [-wide / 2, wide / 2])
		for (let i = 0; i < 12; i++) {
			const x = ((i + 0.5) / 12 - 0.5) * 2 * half;
			const y = 2.5 * cos((x / half) * PI * 0.5) ** 1.2;
			const next = 2.5 * cos(((x + 1) / half) * PI * 0.5) ** 1.2;
			kit.put("box", f, [x, y - 0.1, z], [(2 * half) / 12 + 0.1, 1.1, 0.36], {
				stuff: Stuff.rail,
				each: 0.34,
				leans: Math.abs(x) < half - 1 ? atan2(next - y, 1) : 0,
			});
		}
	kit.string(
		f,
		Array.from({ length: 13 }, (_, i): V3 => {
			const x = (i / 6 - 1) * half;
			return [
				x,
				1.2 + 2.5 * Math.max(0, cos((x / half) * PI * 0.5)) ** 1.2,
				wide / 2 + 0.3,
			];
		}),
		1,
	);
}
/** Mr. Ferris's wheel, on the Midway: 250 feet across, with thirty-six cars. */
function ferris({ put, once }: Kit) {
	const [x, z] = wheel.at;
	const r = 38.1;
	const f = frame(x, z, 0.3752);
	once(
		"ferris",
		() => {
			const ring = (z: number, far: number) =>
				part(new TorusGeometry(far, 0.5, 5, 72), Stuff.own, { at: [0, 0, z] });
			return joined(
				[-4.5, 4.5].flatMap((side) => [
					ring(side, r),
					ring(side, r - 5.4),
					...Array.from({ length: 18 }, (_, i) =>
						part(
							lathe(
								[
									[0.16, -r],
									[0.16, r],
								],
								4,
							),
							Stuff.own,
							{ at: [0, 0, side], turn: (i / 18) * PI },
						),
					),
				]),
			)
				.rotateY(f.yaw)
				.translate(x, wheel.high - r, z);
		},
		{ stuff: Stuff.plain, tint: "#77736b" },
	);
	for (let i = 0; i < 36; i++)
		put(
			"box",
			f,
			[
				(r - 2.7) * cos((i * PI) / 18),
				wheel.high - r + (r - 2.7) * sin((i * PI) / 18) - 1.5,
				0,
			],
			[4, 3, 8.4],
			{ stuff: Stuff.plain, tint: "#8d8473" },
		);
	for (const side of [-9, 9])
		for (const g of [-1, 1])
			put("box", f, [g * 9.6, 0, side], [1.6, wheel.high - r + 3, 1.6], {
				leans: g * 0.225,
				stuff: Stuff.plain,
				tint: "#77736b",
			});
	put("box", f, [0, wheel.high - r - 1, 0], [2, 2, 20], {
		stuff: Stuff.plain,
		tint: "#77736b",
	});
}
