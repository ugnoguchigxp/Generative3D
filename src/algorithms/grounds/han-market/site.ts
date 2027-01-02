import { counted } from "../../limits";
import { crown, sides, type Market, type Row, type Shop } from "./index";
import { wall, farCourt, courtWidth, greenery, residence } from "./court";
import { arcade, booth } from "./stalls";
import { outerWall, ramparts, watch, cityGate, bastion } from "./rampart";
import { marketGate, marketTower } from "./halls";
import { Kit, beam, black, dye, metal, stone, wood, type Section } from "./kit";
import { approaches } from "./ascent";
import { avenue, verge, serviceGate } from "./avenue";
import { drainEnd } from "./city";
import { gutter } from "./drains";
import { randomOf } from "../../random";

function land(p: Market) {
	const { X, Z, h } = p,
		k = new Kit(),
		soil = dye(0xb69976, "earth");
	const extent = 760;
	const grooves = h - 0.812;
	const ends = [
		-extent,
		-grooves - 0.142,
		-grooves + 0.142,
		0,
		grooves - 0.142,
		grooves + 0.142,
		extent,
	];
	for (let j = 1; j < ends.length; j++) {
		const a = ends[j - 1]!,
			b = ends[j]!,
			drain = j === 2 || j === 5;
		const slice = (x: number, u: number, v: number) =>
			k.face(
				soil,
				[-x, crown(h, v), v],
				[x, crown(h, v), v],
				[x, crown(h, u), u],
				[-x, crown(h, u), u],
			);
		if (!drain) {
			if (a === 0 || b === 0) {
				const edge = -X - 3,
					end = -X - 6;
				k.face(
					soil,
					[edge, crown(h, b), b],
					[extent, crown(h, b), b],
					[extent, crown(h, a), a],
					[edge, crown(h, a), a],
				);
				k.face(
					soil,
					[end, 0, b],
					[edge, crown(h, b), b],
					[edge, crown(h, a), a],
					[end, 0, a],
				);
				k.face(
					soil,
					[-extent, 0, b],
					[end, 0, b],
					[end, 0, a],
					[-extent, 0, a],
				);
			} else slice(extent, a, b);
			continue;
		}
		// Side drains are spanned by close set, individually cut boards.
		const l = X - 3,
			z = (a + b) / 2,
			planks = Math.ceil((2 * l) / 0.323),
			step = (2 * l) / planks;
		for (const sign of sides) {
			const edge = sign < 0 ? -l : drainEnd;
			k.face(
				soil,
				[edge, 0, b],
				[sign * extent, 0, b],
				[sign * extent, 0, a],
				[edge, 0, a],
			);
		}
		k.face(soil, [l, 0, b], [X + 4, 0, b], [X + 4, 0, a], [l, 0, a]);
		gutter(k, X + 4, z);
		for (const i of sides) {
			const f = k.local(X + 3.81, 0, z + 0.201 * i);
			f.block(stone, 0, 0.017, 0, 0.47, 0.034, 0.118);
		}
		k.block(black, 0, -0.107, z, 2 * l, 0.074, 0.32);
		for (const i of sides)
			k.block(stone, 0, -0.045, z + i * 0.16, 2 * l, 0.114, 0.086);
		for (let j = 0; j < planks; j++) {
			const x = -l + step * (j + 0.5);
			k.block(
				j % 4 === 0 ? wood : beam,
				x,
				0.018,
				z,
				step - 0.014,
				0.053,
				0.357,
			);
		}
	}
	for (const i of sides) {
		wall(k.local(0, 0, i * Z), 2 * X + 0.527);
		for (const j of sides) {
			wall(k.local(i * X, 0, (Z + 3.036) * 0.5 * j, Math.PI / 2), Z - 3.036);
			const f = k.local(i * (X - 1.02), 0, j * 3.44);
			f.block(stone, 0, 0.113, 0, 0.409, 0.226, 0.408);
			f.pole(wood, [0, 0.22, 0], [0, 1.15, 0], 0.195);
			f.pole(metal, [0, 0.99, 0], [0, 1.093, 0], 0.219);
		}
	}
	// Stone footings of the approach to the courtyard gate.
	for (let j = 0; j < 7; j++)
		for (const z of [-1, 1])
			k.block(
				stone,
				p.house - 2 + j * 0.673,
				0.044,
				-1.5 + z * 0.431,
				0.652,
				0.113,
				0.839,
			);
	return k.part;
}
export type Placement = {
	key: string;
	x: number;
	z: number;
	turn: number;
	build: () => Section;
};

function booths(
	{ x, z, turn }: Row,
	{ count, trade, variant, x: offset }: Shop,
): Placement[] {
	const direction = turn ? -1 : 1;
	return Array.from({ length: count }, (_, j) => {
		const v = (variant + j) % 3;
		return {
			key: "shop/" + trade + "/" + v + "/" + j,
			x: x + direction * (offset + (j - (count - 1) / 2) * 3),
			z,
			turn,
			build: () => booth(trade, v, j === 0),
		};
	});
}

function courtyard(x: number) {
	const home: Placement = { key: "court", x, z: 0, turn: 0, build: residence };
	const bamboo: Placement[] = [2.44, 5.29, -4.07].map((z) => ({
		key: "bamboo",
		x: x - 0.87,
		z,
		turn: 0,
		build: greenery,
	}));
	return { home, bamboo, tree: { x: x - 2.3, z: -5, height: 5.72 } };
}

/** Without an address, take the courtyard dwelling. A shop takes all its bays and a roof of its own. */
export function hanHouse(p: Market, at?: { row: number; shop: number }) {
	if (!at) {
		const { home, bamboo, tree } = courtyard(p.house);
		return {
			all: [home, ...bamboo],
			trees: [tree],
			front: { x: p.house, y: 0, z: 0.5, turn: Math.PI / 2 },
		};
	}
	counted("row index", at.row, 0, p.rows.length - 1);
	const row = p.rows[at.row]!;
	counted("shop index", at.shop, 0, row.shops.length - 1);
	const s = row.shops[at.shop]!;
	const { turn, z, style } = row;
	const direction = turn ? -1 : 1;
	const x = row.x + direction * s.x;
	const own: Placement = {
		key: "row/" + s.count + "/" + style,
		x,
		z,
		turn,
		build: () => arcade(s.count, style),
	};
	return {
		all: [own, ...booths(row, s)],
		trees: [],
		front: { x, y: 0, z: z + direction * 1.819, turn },
	};
}

/** Same key, same geometry even across changes of seed. No world transform baked into the parts. */
export function buildings(p: Market) {
	const all: Placement[] = [];
	const put = (
		key: string,
		x: number,
		z: number,
		turn: number,
		build: () => Section,
	) => all.push({ key, x, z, turn, build });
	const { X, h, house, city } = p;
	put("ramparts", 0, 0, 0, ramparts);
	put("cityGate", ...outerWall.gates[0]!.at, outerWall.east.turn, cityGate);
	put("northGate", ...outerWall.gates[1]!.at, outerWall.north.turn, () =>
		cityGate(true),
	);
	put("ascent", 0, 0, 0, approaches);
	put("avenue", 0, 0, 0, avenue);
	for (const sign of sides)
		put("bastion", city.x, city.bastion * sign, Math.PI / 2, bastion);
	for (const at of outerWall.corners) put("watch", ...at, 0, watch);
	put("land/" + X + "/" + h, 0, 0, 0, () => land(p));
	const yard = courtyard(house);
	all.push(yard.home);
	put("tower", 0, 0, 0, marketTower);
	for (const sign of sides) {
		put("gate/" + sign, sign * X, 0, 0, () => marketGate(sign === 1));
		for (const j of sides)
			put("bamboo", sign * (X - 1.36), 2.69 * j, j, greenery);
	}
	for (const row of p.rows) {
		const { x, z, turn, bays, style } = row,
			direction = turn ? -1 : 1;
		put("row/" + bays + "/" + style, x, z, turn, () => arcade(bays, style));
		for (const s of row.shops) all.push(...booths(row, s));
		for (const j of sides)
			if (!row.turn || row.bays === p.values.bays)
				put(
					"bamboo",
					x + j * (1.5 * bays + 0.24),
					z + direction * 2.413,
					j,
					greenery,
				);
	}
	all.push(...yard.bamboo);
	const trees: { x: number; z: number; height: number }[] = [];
	const random = randomOf(p.seed, 718);
	for (let i = -5; i <= 5; i++)
		for (let j = -4; j <= 4; j++) {
			const x = i === 3 ? 58.25 : i === 4 ? 81.75 : i === 5 ? 100.85 : i * 20,
				z = j * 17;
			if (i >= 3 && Math.abs(j) <= 1) continue;
			if (Math.abs(z) < p.Z + 8.5 && Math.abs(x) < X + 10) continue;
			if (x < 0 && x > house - 26 && Math.abs(z) < 19) continue;
			if (!j && (x > 0 || Math.abs(x) < X + 24)) continue;
			const style = Math.floor(random() * 5);
			const turn = random() < 0.5 ? 0 : Math.PI,
				facing = turn ? -1 : 1;
			const offset = 0.9 * (random() - 0.5);
			put(style ? "far/" + style : "far", x, z + offset, turn, () =>
				farCourt(style),
			);
			if ((i === 3 || i === 4) && j <= -2) {
				const face = i === 3 ? 1 : -1;
				const gate = (style - j) % 3;
				put(
					"service/" + gate,
					x + face * courtWidth(style),
					z + offset + face * (j % 2 ? 1.58 : -1.58),
					(face * Math.PI) / 2,
					() => serviceGate(gate),
				);
			}
			if (random() < 0.89)
				trees.push({
					x: x + facing * 6.34,
					z: z + offset + facing * 2.51,
					height: 5 + random() * 6,
				});
			if (style === 3)
				trees.push({
					x: x - facing * 3.47,
					z: z + offset + facing * 3.02,
					height: 5 + random() * 4,
				});
		}
	for (const i of sides)
		for (const j of sides) {
			trees.push({ x: i * (X + 3.82), z: j * 16, height: 7.6 });
			trees.push({ x: i * (X - 3), z: j * (p.Z + 2.75), height: 8.7 });
		}
	// Tree trunks have their own pockets between roofs and service yards.
	for (const [x, z, height] of [
		[48, -7.54, 8.7],
		[65.48, -22.33, 7.51],
		[75.48, -23.21, 5.73],
		[65.08, -42.59, 6.53],
		[74.86, -59.21, 7.42],
		[64.35, -76.85, 8.3],
		[49.11, 10.52, 6.4],
		[64.51, -8.46, 8.3],
		[65.05, 7.43, 6],
		[75.39, -9.6, 8.92],
		[86.73, -6.78, 7.7],
		[85.67, 9.11, 9.1],
		[103.74, 8.53, 7.46],
		[106.19, 11.32, 5.2],
		[98.15, -13.68, 7.1],
		[57.32, 20.41, 7.6],
		[95.1, -20.84, 8.94],
	] as const)
		trees.push({ x, z, height });
	for (const [x, z] of [
		[51.79, -6.73],
		[75.38, -6.85],
		[76.35, 6.53],
		[85.58, 6.94],
		[98.21, -6.75],
		[101.29, 7.46],
		[62.17, 7.04],
	] as const)
		put("bamboo", x, z, 0, greenery);
	for (const sign of sides) {
		const rand = randomOf(94, sign);
		for (const x of [
			48.6, 51.14, 63.16, 65.51, 74.46, 76.53, 85.47, 88, 97.85, 100.31, 107.62,
		])
			put("verge", x, sign * (6.03 + rand() * 0.26), rand() * 0.27, verge);
		for (let n = 0; n < 22; n++) {
			if (n < 7 || n % 5 === 0)
				put(
					"verge",
					city.north + sign * (3.43 + rand() * 0.34),
					-8 - 3.319 * n,
					Math.PI / 2,
					verge,
				);
			put(
				"verge",
				X + sign * 0.56,
				n % 2 ? 7 + n * 0.89 : -7 - n * 0.89,
				Math.PI / 2,
				verge,
			);
		}
		for (let n = 0; n < 11; n++)
			trees.push({
				x: city.x + 9 + 2.64 * n,
				z: sign * (57 + 5 * Math.sin(n * 7)),
				height: 6.3 + 3 * Math.cos(n * 4),
			});
		for (let n = 0; n < 18; n++)
			trees.push({
				x: city.x + 46 + Math.abs(Math.cos(n)) * 15,
				z: sign * (11 + n * 4.1),
				height: 8 + 4 * Math.cos(n * 4 + sign),
			});
	}
	const grove = randomOf(p.seed, 214);
	for (const side of sides)
		for (let j = 0; j < 12; j++) {
			const u = grove() * 344 - 172,
				v = side * (city.z + 16 + grove() * 75);
			for (let n = 0; n < 3; n++)
				trees.push({
					x: u + grove() * 19,
					z: v + grove() * 12,
					height: 4 + grove() * 9,
				});
			trees.push({
				x: -city.x - 18 - 34 * grove(),
				z: side * grove() * 103,
				height: 6 + grove() * 5,
			});
		}
	trees.push(yard.tree);
	// Keep the northern approach clear, including outside the gate.
	return {
		all,
		trees: trees.filter(
			({ x, z }) => z > -city.z || Math.abs(x - city.north) > 10,
		),
	};
}
