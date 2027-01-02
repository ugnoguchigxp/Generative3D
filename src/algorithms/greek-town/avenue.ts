import { bar, frame, point, sheet, toned, within } from "../house/pieces";
import {
	base,
	blue,
	brass,
	clay,
	cream,
	dark,
	red,
	stone,
	surface,
	wood,
	workshop,
} from "./build";
import { potHerbs } from "./craft";
import { face } from "./ornament";
import { fitting, type GreekTown } from "./plan";
import { south } from "./south";

/** Fixed lots and roofs. Each shop has a side entrance and an aisle behind the selling bench. */
export function avenue({ commercial: { road, shops } }: GreekTown) {
	const yard = workshop();
	const { pave, shape, details, box, slope } = yard;
	pave("street", road.x, 0, road.z, road.wide, road.deep);
	for (const x of [road.x - south.depth, road.x + road.wide])
		pave("clay", x, 0, road.z, south.depth, road.deep);
	for (const [i, lot] of shops.entries()) {
		const { x, z, wide, turn, high } = lot;
		const f = frame([x, 0, z], turn),
			{ block, disc } = face(shape, f);
		const colour = i % 3 === 1 ? "blue" : "red",
			trim = colour === "blue" ? blue : red;
		const wash = surface(
			"plaster",
			toned(cream.tint, 0.82 + 0.17 * Math.abs(Math.cos(i * 2.16))),
		);
		const half = wide / 2;
		const upper = high > 4.8;
		const end = high - 0.136;
		block(wash, -half, 0, -3, wide, high, 0.24);
		for (const side of [-1, 1]) {
			const edge = side < 0 ? -half : half - 0.147;
			const start = side < 0 ? -half : 3.04;
			block(wash, edge, 0, -2.76, 0.147, high, 2.76);
			block(wash, start, 0, -0.206, half - 3.04, high, 0.224);
			block(base, start, 0, -0.219, half - 3.04, 0.496, 0.273);
			block(trim, start, 0.51, -0.219, half - 3.04, 0.09, 0.278);
			block(wood, side * 2.96 - 0.093, 0, -0.085, 0.186, 3.08, 0.22);
			block(stone, side * 2.96 - 0.139, 0, -0.137, 0.278, 0.321, 0.326);
			for (const y of [0.39, 2.216, 2.756])
				block(brass, side * 2.96 - 0.108, y, -0.096, 0.216, 0.052, 0.242);
		}
		block(wash, -3.04, 3.08, -0.201, 6.08, high - 3.08, 0.22);
		block(dark, -half, 2.91, -0.135, wide, 0.212, 0.297);
		block(trim, -half, 3.1, -0.021, wide, 0.087, 0.152);
		block(wood, -half, 3.07, -2.878, wide, 0.115, 2.726);
		for (let k = -3; k <= 3; k++)
			block(wood, k * 0.876 - 0.055, 2.946, -2.774, 0.11, 0.142, 3.043);
		if (upper)
			for (const u of [-2.456, 0, 2.456]) {
				const [a, b, c] = point(f, [u, 3.718, 0.019]);
				details.push({
					piece: "shutter",
					colour: i % 2 ? "wood" : colour,
					x: a,
					y: b,
					z: c,
					turn,
				});
			}
		block(wood, -half, end, -0.219, wide, 0.136, 0.446);
		block(trim, -half, end - 0.087, -0.006, wide, 0.087, 0.087);
		for (let k = 0; k < 12; k++)
			block(
				wood,
				-half + ((k + 0.44) * wide) / 12,
				end - 0.119,
				-0.127,
				0.091,
				0.11,
				0.485,
			);
		const tile = surface(
			"clay",
			toned(clay.tint, 0.85 + 0.21 * Math.abs(Math.sin(i * 5.18))),
		);
		// Gently pitched terracotta covers, returned on the sheltered ends of each bay.
		const west = x < south.axis,
			left = west ? x - 3 : x - 0.36;
		const edge = z - half;
		slope(tile, left, edge, 3.36, half, high + 0.086, high + 0.825);
		slope(tile, left, z, 3.36, half, high + 0.825, high + 0.086);
		for (const s of [-1, 1]) {
			const endFace = within(
				f,
				[0, high - 0.04, s < 0 ? -2.992 : 0.021],
				s < 0 ? Math.PI : 0,
			);
			const front = face(shape, endFace);
			for (let j = 0; j < 2; j++)
				bar(
					shape,
					endFace,
					[(2 * j - 1) * half, 0.08, 0],
					[0, 0.83, 0],
					0.123,
					0.124,
					wood,
				);
			front.block(trim, -half, 0, -0.067, wide, 0.121, 0.126);
		}
		for (const v of [-2.995, 0]) {
			const g = within(f, [0, high, v], v < 0 ? Math.PI : 0);
			sheet(
				shape,
				g,
				[
					[-half, 0],
					[half, 0],
					[0, 0.76],
				],
				[],
				0,
				wash,
			);
		}
		for (const h of [0.788, 1.662]) {
			block(wood, -2.685, h, -2.769, 5.37, 0.08, 0.587);
			for (const a of [-2.472, -0.143, 2.47])
				bar(
					shape,
					f,
					[a, h - 0.385, -2.726],
					[a, h, -2.255],
					0.078,
					0.072,
					dark,
				);
		}
		block(wood, -1.065, 0, -0.42, 3.695, 0.787, 0.736);
		block(dark, -1.126, 0.787, -0.504, 3.827, 0.09, 0.907);
		for (let k = 0; k < 12; k++)
			block(
				k % 4 === 0 ? dark : wood,
				-1.058 + k * 0.307,
				0.124,
				0.313,
				0.295,
				0.547,
				0.028,
			);
		for (const y of [0.081, 0.691])
			block(dark, -1.065, y, 0.311, 3.695, 0.076, 0.052);
		for (let k = 0; k < 4; k++)
			disc(brass, -0.606 + k * 0.921, 0.623, 0.345, 0.037, 0.029);
		const stand = within(f, [3.393, 0, 0.462], i * 0.836);
		if (i % 2) potHerbs(shape, stand);
		else {
			block(wood, 3.12, 0, 0.207, 0.56, 0.216, 0.539);
			const [a, , c] = stand.at;
			yard.props.push(
				fitting(i % 4 === 0 ? "hydria" : "basket", a, 0.216, c, turn + 0.28),
			);
		}
	}
	// Extend the existing blocks behind the shops without occupying the square.
	for (const side of [-1, 1]) {
		const x = side < 0 ? 65 : 98;
		for (let i = 0; i < 5; i++) {
			const h = 3.86 + (i % 3) * 0.63,
				z = 55 + 10 * i;
			box(cream, x, 0, z, 19, h, 10);
			box(red, x, h - 0.277, z, 19, 0.17, 10);
			slope(clay, x, z, 19, 5, h + 0.096, h + 1.23);
			slope(clay, x, z + 5, 19, 5, h + 1.23, h + 0.096);
		}
	}
	return yard.result;
}

export function merchants({ commercial }: GreekTown) {
	const yard = workshop();
	for (const { trade, x, z, turn } of commercial.shops)
		yard.details.push({ piece: trade, x, y: 0, z, turn, colour: "wood" });
	return yard.result;
}
