/** Distinct uses of the open terraces. All dimensions are in the district's frame. */
import { carpentry } from "../house/carpentry";
import { frame, quad, bar } from "../house/pieces";
import { jetty } from "../jetty";
import { randomOf } from "../random";
import type { V } from "../vector";
import {
	base,
	stone,
	cream,
	blue,
	red,
	wood,
	dark,
	clay,
	brass,
	surface,
	type Yard,
} from "./build";
import { fabric, flax, madder, indigo, line, cord } from "./craft";
import { face, frieze } from "./ornament";
import { fitting } from "./plan";
import { foliage, sideStreet } from "./yards";
import type { District } from "./districts";

function portico(d: District, yard: Yard) {
	const { z, y, half } = d.middle,
		front = z - half - 4.4;
	const { box, props, slope, pave, details, shape } = yard;
	// Leave the paving flush with the square so that the colonnade itself is walkable.
	pave("portico", 18, y, front - 5.5, 28, 6.45);
	box(cream, 18, y, front - 5.6, 28, 4.28, 0.37);
	for (let i = -5; i <= 5; i++)
		props.push(fitting("doric", 32 + i * 2.6, y, front));
	for (let i = -2; i <= 2; i++) {
		const x = 32 + 5.2 * i;
		box(blue, x - 2.32, y + 0.88, front - 5.21, 4.64, 2.13, 0.04);
		box(red, x - 2.22, y + 0.98, front - 5.16, 4.44, 1.93, 0.04);
		details.push({
			piece: "door",
			colour: "blue",
			x,
			y,
			z: front - 5.1,
			turn: 0,
		});
		box(wood, x - 1.03, y, front - 5.14, 2.06, 2.42, 0.16);
	}
	for (let x = 18.5; x < 46; x += 1.3)
		box(wood, x - 0.09, y + 3.87, front - 5.36, 0.18, 0.24, 5.4);
	frieze(shape, frame([32, y, front + 0.41]), 10, 2.6, 2.95, 1);
	slope(clay, 17.85, front - 5.95, 28.3, 3.44, y + 4.34, y + 5.27);
	slope(clay, 17.85, front - 2.51, 28.3, 3.44, y + 5.27, y + 4.34);
}

function training(d: District, { shape, box, beam, pole }: Yard) {
	const { y, z, half } = d.middle,
		at = z - half - 6.9;
	const sand = surface("earth", [0.78, 0.65, 0.45]);
	box(sand, 16.1, y - 0.12, at - 4, 31.8, 0.122, 9.8);
	for (let i = 0; i < 5; i++) {
		const x = 20 + 6 * i;
		const front = frame([x, y, at]);
		const { disc, block } = face(shape, front);
		for (const s of [-1, 1])
			beam(
				wood,
				[x + s * 0.73, y, at - 0.48],
				[x, y + 2.12, at - 0.34],
				0.127,
				0.13,
			);
		block(wood, -0.074, 0, -0.29, 0.148, 2.36, 0.16);
		for (const [j, r] of [0.884, 0.786, 0.56, 0.34, 0.153].entries())
			disc(
				[dark, wood, red, wood, brass][j]!,
				0,
				1.31,
				-0.16 + j * 0.07,
				r,
				0.102,
			);
		for (const s of [-1, 1])
			pole(
				base,
				[x + s * 0.58, y, at - 2.92],
				[
					[0.19, 0],
					[0.155, 0.44],
					[0, 0.44],
				],
			);
	}
	const wall = at - 5;
	box(base, 15, y - 0.4, wall, 34, 1.21, 0.63);
	box(stone, 15, y + 0.81, wall - 0.04, 34, 0.16, 0.71);
	// A rack of practice spears outside the running lane.
	for (const x of [18, 22]) box(wood, x, y, at - 3, 0.14, 1.58, 0.19);
	box(dark, 18, y + 1.29, at - 3.1, 4.13, 0.19, 0.24);
	for (let k = 0; k < 9; k++) {
		const x = 18.4 + k * 0.403;
		beam(wood, [x, y, at - 2.45], [x, y + 2.7, at - 3.3], 0.06, 0.06);
		beam(brass, [x, y + 2.7, at - 3.3], [x, y + 3, at - 3.395], 0.105, 0.071);
	}
}

function kilns(d: District, { pole, box, props, shape, slope, beam }: Yard) {
	const { y, z, half } = d.middle,
		at = z - half - 5.8;
	const fired = surface("rubble", [0.677, 0.382, 0.273]);
	for (const [i, x] of [21, 31, 41].entries()) {
		const h = i === 1 ? 1.25 : 1;
		const foot: V = [x, y, at];
		pole(
			fired,
			foot,
			[
				[2.08, 0],
				[2.08, 0.32],
				[1.9, 0.41],
				[1.88, 1.71 * h],
				[1.6, 2.4 * h],
				[1.13, 2.84 * h],
				[0.46, 3.14 * h],
				[0.42, 3.67 * h],
				[0.25, 3.67 * h],
				[0.25, 3.12 * h],
			],
			24,
		);
		for (const v of [0.53, 1.52 * h])
			pole(
				base,
				foot,
				[
					[1.85, v],
					[1.96, v + 0.04],
					[1.94, v + 0.16],
					[1.85, v + 0.18],
				],
				24,
			);
		box(dark, x - 0.53, y, at + 1.87, 1.06, 1.05, 0.12);
		box(base, x - 0.87, y + 1.04, at + 1.68, 1.74, 0.29, 0.67);
		for (const s of [-1, 1])
			box(fired, x + s * 0.675 - 0.14, y, at + 1.71, 0.28, 1.04, 0.59);
		const rack = x + 2.64;
		for (const a of [rack, rack + 2.92]) {
			box(wood, a, y, at + 1.46, 0.11, 2.78, 0.19);
			box(wood, a, y, at, 0.11, 3.18, 0.12);
			beam(wood, [a, y + 3.12, at], [a, y + 2.58, at + 2.08], 0.095, 0.09);
		}
		for (const ht of [0.42, 1.17, 1.92]) {
			box(wood, rack, y + ht, at + 1.24, 3.04, 0.092, 0.73);
			for (let j = 0; j < 5; j++)
				props.push(
					fitting(
						"hydria",
						rack + 0.35 + 0.57 * j,
						y + ht + 0.092,
						at + 1.615,
						j * 0.55 + ht,
					),
				);
		}
		fabric(
			shape,
			frame([rack, y, at]),
			i === 1 ? indigo : flax,
			2,
			(u, v) => [
				u * 3.31 - 0.13,
				3.18 - 0.54 * v - 0.115 * Math.sin(u * 3.14),
				v * 2.08,
			],
			8,
			3,
		);
	}
	box(cream, 16, y, at - 9, 32, 3.59, 5);
	slope(clay, 15.8, at - 9.21, 32.4, 5.5, y + 4.65, y + 3.69);
}

function cityGate(d: District, { shape, box, slope }: Yard) {
	const { y, z, half } = d.middle;
	const ashlar = surface("ashlar", [0.667, 0.612, 0.51]);
	for (const side of [-1, 1]) {
		const foot = z + side * (half + 2.65);
		box(base, 36, y - 0.3, foot - 2.69, 6.04, 1.12, 5.38);
		box(ashlar, 36.11, y + 0.82, foot - 2.59, 5.82, 6.24, 5.18);
		for (let j = 0; j < 3; j++)
			box(
				stone,
				36.04 - j * 0.052,
				y + 6.89 + j * 0.17,
				foot - 2.69 - j * 0.05,
				5.96 + j * 0.11,
				0.17,
				5.38 + j * 0.1,
			);
		box(cream, 36, y + 7.4, foot - 2.7, 6, 1.36, 5.4);
		for (const s of [-1, 1]) {
			const front = frame([39 + s * 3.02, y, foot], (s * Math.PI) / 2);
			const { block, disc } = face(shape, front);
			for (let j = -1; j < 2; j++) {
				block(dark, j * 1.65 - 0.41, 7.56, 0, 0.82, 0.92, 0.055);
				for (let i = 0; i < 3; i++)
					block(
						wood,
						j * 1.65 - 0.38 + i * 0.35,
						7.48,
						0.05,
						0.073,
						1.16,
						0.091,
					);
				block(dark, j * 1.5 - 0.084, 4.13, 0.015, 0.168, 1.08, 0.083);
			}
			disc(red, 0, 2.44, 0.02, 0.91, 0.086);
			disc(brass, 0, 2.44, 0.103, 0.67, 0.137);
			fabric(
				shape,
				front,
				madder,
				5,
				(u, v) => [
					u * 1.9 - 0.95,
					6.87 - v * 2.82,
					0.126 + 0.065 * Math.sin(u * 9 + v),
				],
				12,
				5,
			);
		}
		slope(clay, 35.53, foot - 3.05, 6.94, 3.05, y + 8.85, y + 10.2);
		slope(clay, 35.53, foot, 6.94, 3.05, y + 10.2, y + 8.85);
		const low = side < 0 ? foot - 35 : foot + 2.68;
		box(ashlar, 38, y - 0.4, low, 2.76, 5.56, 32.32);
		box(stone, 37.87, y + 5.16, low, 3.02, 0.28, 32.32);
		for (let i = 0; i < 16; i++)
			for (const x of [37.95, 40.16])
				box(ashlar, x, y + 5.44, low + i * 2, 0.65, 1.1, 1.15);
	}
	box(wood, 36.4, y + 4.15, z - half - 0.14, 5.2, 0.45, half * 2 + 0.28);
	box(stone, 36.38, y + 4.6, z - half - 0.14, 5.24, 1.14, half * 2 + 0.28);
	for (const s of [-1, 1])
		frieze(
			shape,
			frame([39 + s * 2.64, y, z], (s * Math.PI) / 2),
			3,
			(half * 2) / 3,
			4.48,
			0.78,
		);
	slope(clay, 36.15, z - half, 5.7, half, y + 5.79, y + 6.57);
	slope(clay, 36.15, z, 5.7, half, y + 6.57, y + 5.79);
}

const world = frame([0, 0, 0]);
/** How far under the quay the sea stands; the round wood that stands in it. */
const SEA = -0.68;
const log = surface("timber", [0.33, 0.225, 0.16]);
function quay(d: District, yard: Yard) {
	const { shape, box, pole } = yard;
	box(base, 0, -2.16, 9.74, 64, 2.04, 0.35);
	for (let i = 0; i < 32; i++) box(stone, i * 2, -0.14, 9.36, 1.99, 0.14, 0.86);
	const pier =
		d.scene === "landmark" ? 32 : d.scene === "local" ? d.branch!.x : undefined;
	for (const x of [3, 14, 25, 39, 50, 61])
		pole(
			dark,
			[x, 0, 9.7],
			[
				[0.18, 0],
				[0.146, 0.48],
				[0.207, 0.51],
				[0.21, 0.6],
				[0, 0.6],
			],
		);
	const r = randomOf(d.seed, d.number, 832);
	// Low headlands and passing sails break the line of the open water.
	if (r() < 0.4) {
		const radius = 14 + r() * 16;
		pole(
			base,
			[32, -5, 75 + r() * 104],
			[
				[radius, 0],
				[radius * 0.92, 4.3],
				[radius * 0.63, 7],
				[radius * 0.36, 7.34],
				[0, 8.1 + r() * 5],
			],
			11,
		);
	}
	if (!pier && r() < 0.46) return;
	if (pier) {
		// Cargo, kept clear of the landing's central passage.
		if (d.scene === "landmark")
			for (const x of [22.6, 40.2]) {
				box(wood, x - 1.66, 0, 7.5, 3.25, 0.19, 1.2);
				for (let j = 0; j < 5; j++) {
					const a = x + j * 0.6 - 1.23;
					yard.props.push(fitting("hydria", a, 0.19, 7.87, 0.15 * j));
					yard.props.push(fitting("basket", a, 0.19, 8.41, 0.26 * j));
				}
				for (const dx of [-1.57, 1.52])
					box(dark, x + dx, 0, 7.44, 0.092, 0.72, 0.093);
				box(wood, x - 1.6, 0.34, 7.45, 3.22, 0.121, 0.1);
			}
		carpentry(
			shape,
			world,
			jetty(
				{
					style: "plank",
					path: [
						[pier, 10.22],
						[pier, 21.02],
					],
					wide: 3.3,
					ground: -2.3,
					water: SEA,
					deck: -SEA,
					mooring: "posts",
				},
				d.seed + d.number,
			).built,
			(stuff) => (stuff === "plank" ? wood : log),
		);
		if (d.scene === "local") {
			const a = pier + (pier % 2 ? 8 : -8);
			for (const dx of [-3, 3])
				box(wood, a + dx - 0.09, -1.66, 11.7, 0.18, 4.1, 0.19);
			const net = frame([a, 0, 11.7]);
			const mesh = (u: number, v: number): V => [
				u,
				2.27 - 0.48 * (1 - (u * u) / 9) - 1.69 * v,
				0.27 * Math.sin(Math.PI * v),
			];
			for (let j = 0; j <= 24; j++)
				line(
					shape,
					net,
					[mesh(j / 4 - 3, 0), mesh(j / 4 - 3, 0.5), mesh(j / 4 - 3, 1)],
					cord,
					0.024,
				);
			for (let j = 0; j <= 7; j++)
				line(
					shape,
					net,
					Array.from({ length: 13 }, (_, k) => mesh(k / 2 - 3, j / 7)),
					cord,
					0.026,
				);
		}
	}
	const boats =
		d.scene === "landmark"
			? [23, 43]
			: pier
				? [pier + (pier % 2 ? -9 : 9)]
				: [11 + 42 * r()];
	for (const [i, x] of boats.entries()) {
		const f = frame(
			[x, -0.83, pier ? 16 + r() * 3 : 30 + r() * 29],
			(r() - 0.5) * (pier ? 0.22 : 2.48),
		);
		const boat = (u: number, k: number): V => [
			u * 5.35,
			0.45 * u ** 4 + k * 0.71 - 0.14,
			(1 - u * u) * (0.58 + k * 0.91),
		];
		for (const side of [-1, 1]) {
			const p = (u: number, k: number): V => {
				const [a, b, c] = boat(u, k);
				return [a, b, c * side];
			};
			for (let j = 0; j < 16; j++) {
				const a = j / 8 - 1,
					b = a + 0.125;
				for (let k = 0; k < 5; k++) {
					const l = k * 0.24,
						m = l + 0.24;
					const rim = [p(a, l), p(b, l), p(b, m), p(a, m)] as const;
					quad(shape, f, rim, k === 4 ? red : wood);
					quad(shape, f, [rim[3], rim[2], rim[1], rim[0]], dark);
				}
				bar(shape, f, p(a, 1.19), p(b, 1.19), 0.094, 0.09, cream);
				if (j % 2 === 0 && j > 0)
					bar(shape, f, p(a, 0.75), [a * 5.35, 0.35, 0], 0.19, 0.1, wood);
			}
		}
		bar(shape, f, [0, 0, 0], [0, 7.43, 0], 0.21, 0.21, wood, [0, 0, 1]);
		for (const side of [-1, 1]) {
			line(
				shape,
				f,
				[
					[side * 3.48, 2.37 + 0.34 * side, 0],
					[side * 4.27, 0.78, 0],
				],
				cord,
				0.036,
			);
		}
		bar(shape, f, [-3.69, 5.87, 0], [3.69, 6.61, 0], 0.12, 0.12, wood);
		line(
			shape,
			f,
			[
				[-5.25, 1.2, 0],
				[0, 7.38, 0],
				[5.25, 1.2, 0],
			],
			cord,
			0.041,
		);
		fabric(
			shape,
			f,
			i ? flax : d.scene === "local" ? indigo : r() < 0.55 ? madder : flax,
			3,
			(u, v) => [
				(u - 0.5) * 7,
				5.84 + 0.7 * u - v * 3.83,
				Math.sin(v * Math.PI) * 1.31 + 0.082 * Math.cos(u * 30),
			],
			20,
			10,
		);
	}
}
export function landmarks(d: District, yard: Yard) {
	if (d.quay) quay(d, yard);
	sideStreet(d, yard);
	const { box, props, pole, pave } = yard;
	const { y, z, half } = d.middle;
	if (d.scene === "square") {
		const at = z - half - 5.9;
		pave("agora", 21, y, at - 0.8, 22, 6.26);
		box(cream, 27.8, y, at - 0.68, 8.4, 2.54, 0.53);
		box(red, 27.7, y + 2.54, at - 0.71, 8.6, 0.16, 0.59);
		box(stone, 27.59, y + 2.7, at - 0.85, 8.82, 0.21, 0.88);
		box(base, 27.8, y, at - 0.16, 8.4, 0.49, 1.92);
		box(
			surface("water", [0.263, 0.534, 0.509]),
			28.04,
			y + 0.49,
			at,
			7.92,
			0.091,
			1.46,
		);
		box(stone, 27.8, y + 0.49, at + 1.46, 8.4, 0.25, 0.3);
		for (const x of [27.8, 35.94])
			box(stone, x, y + 0.49, at - 0.16, 0.26, 0.25, 1.66);
		for (const x of [29, 32, 35]) {
			props.push(fitting("spout", x, y + 1.52, at - 0.15));
			props.push(fitting("hydria", x + 0.53, y + 0.74, at + 1.6));
		}
	}
	if (d.scene === "garden") {
		const r = randomOf(d.seed, d.number, 997);
		for (const side of [-1, 1]) {
			if (d.quay && side > 0) continue;
			if (d.grove && side < 0) {
				const edge = z - half;
				pave("agora", 30.4, y, edge - 6.4, 3.2, 6.08);
				pave("portico", 27.4, y, edge - 13.98, 9.2, 7.58);
				for (const dir of [-1, 1]) {
					const x = 32 + dir * 5;
					for (const v of [8.1, 10.62])
						box(base, x - 0.27, y, edge - v, 0.54, 0.48, 0.46);
					box(stone, x - 0.39, y + 0.48, edge - 10.98, 0.78, 0.16, 3.68);
					for (let j = 0; j < 5; j++) {
						const a = x + dir * (j % 2) * 0.72;
						props.push(
							fitting(
								j % 3 ? "basket" : "hydria",
								a,
								y,
								edge - 3.63 - j * 0.61,
								r() * 6,
							),
						);
					}
				}
				box(base, 21, y - 0.14, edge - 14.95, 22, 1.04, 0.72);
				box(stone, 20.94, y + 0.9, edge - 15.02, 22.12, 0.15, 0.86);
				continue;
			}
			for (const dir of [-1, 1]) {
				const u = 32 + dir * 8.72,
					at = z + side * (half + 4.5);
				box(base, u - 6.27, y - 0.09, at - 0.97, 12.54, 0.47, 1.94);
				box(
					surface("earth", [0.433, 0.369, 0.24]),
					u - 6.13,
					y + 0.38,
					at - 0.84,
					12.26,
					0.04,
					1.68,
				);
				const count = 8 + Math.floor(r() * 9);
				for (let k = 0; k < count; k++) {
					const v = u - 5.54 + (k * 11.08) / (count - 1),
						depth = at + (r() - 0.5) * 0.92;
					const high = 0.16 + r() * 0.34;
					pole(
						wood,
						[v, y + 0.39, depth],
						[
							[0.035, 0],
							[0.024, high],
						],
						5,
					);
					foliage(yard, v, y + 0.39 + high, depth, 0.36 + r() * 0.24, r);
				}
				props.push(fitting("basket", u - 5.32 * dir, y, at - 1.48 * side));
			}
		}
	}
	if (d.scene !== "landmark") return;
	switch (d.polis) {
		case "athens":
			portico(d, yard);
			break;
		case "sparta":
			training(d, yard);
			break;
		case "corinth":
			kilns(d, yard);
			break;
		case "thebes":
			cityGate(d, yard);
			break;
	}
}
