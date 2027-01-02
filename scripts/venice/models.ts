/** Turned ware, market goods, stone carvings and the smith's ironwork. */
import {
	solid,
	post,
	block,
	spun,
	rounds,
	swept,
	line,
	type V,
} from "../../src/algorithms/solid";
import { models, type Model } from "../../src/algorithms/venice/kit";
import { packed, ready, type Plain } from "../megacity/glb";
import { faultsOfPropFile } from "../models/check";

function make(name: Model, far: boolean) {
	const item: Plain = { ...solid(), look: [], color: [] };
	function paint(hex: number, draw: () => void) {
		const i = item.position.length;
		draw();
		const tint = [16, 8, 0].map((n) => {
			const v = ((hex >> n) & 255) / 255;
			return Math.round(
				255 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
			);
		});
		for (let j = i; j < item.position.length; j += 3) {
			item.color.push(...tint, 255);
			item.look.push(0, 255, 0, 0);
		}
	}
	const round = (hex: number, points: [number, number][], n = far ? 9 : 24) =>
		paint(hex, () => spun(item, rounds(points), n));
	const bar = (hex: number, a: V, b: V, d: number, end = d) =>
		paint(hex, () =>
			post(item, a, b, [d, end], { sides: far ? 5 : 8, bevel: 0 }),
		);
	const ring = (hex: number, r: number, h: number, w: number) =>
		round(hex, [
			[r - w, h - w],
			[r + w, h - w],
			[r + w, h + w],
			[r - w, h + w],
		]);
	const radial = (a: number, r: number, y: number): V => [
		Math.sin(a) * r,
		y,
		Math.cos(a) * r,
	];
	const loop = (hex: number, r: number, y: number, tube: number, z = 0) =>
		paint(hex, () =>
			swept(
				item,
				line(
					Array.from({ length: 17 }, (_, i): V => [
						r * Math.cos((i * Math.PI) / 8),
						y + r * Math.sin((i * Math.PI) / 8),
						z,
					]),
				),
				[tube, tube],
				{ up: [0, 0, 1], rows: far ? 10 : 20, sides: 6 },
			),
		);
	const chalk = 0xe1ceac,
		cream = 0xf0e2c5,
		aged = 0xbda987,
		metal = 0x383532,
		gold = 0xba8e4e;
	switch (name) {
		case "well":
			round(
				aged,
				[
					[0, 0],
					[0.78, 0],
					[0.78, 0.1],
					[0.71, 0.15],
					[0.7, 0.21],
					[0.59, 0.24],
					[0.55, 0.84],
					[0.61, 0.97],
					[0.51, 0.98],
					[0.49, 0.4],
					[0, 0.4],
				],
				8,
			);
			round(chalk, [
				[0.49, 0.89],
				[0.63, 0.89],
				[0.67, 0.96],
				[0.73, 0.99],
				[0.73, 1.09],
				[0.69, 1.12],
				[0.46, 1.12],
				[0.46, 0.89],
			]);
			round(metal, [
				[0, 0.85],
				[0.47, 0.85],
				[0.47, 0.9],
				[0, 0.9],
			]);
			ring(cream, 0.598, 0.28, 0.038);
			ring(gold, 0.47, 1.126, 0.017);
			for (let i = 0; i < 8; i++) {
				const a = ((i + 0.5) * Math.PI) / 4;
				bar(chalk, radial(a, 0.536, 0.32), radial(a, 0.55, 0.83), 0.073);
				if (!far)
					for (let j = 0; j < 6; j++) {
						const u = (j * Math.PI) / 3;
						bar(
							cream,
							radial((i * Math.PI) / 4, 0.562, 0.59),
							radial(
								(i * Math.PI) / 4 + 0.206 * Math.cos(u),
								0.56,
								0.59 + 0.122 * Math.sin(u),
							),
							0.085,
							0.033,
						);
					}
			}
			for (let i = -3; i <= 3; i++) {
				const z = i * 0.11,
					s = Math.sqrt(0.45 ** 2 - z * z);
				bar(metal, [-s, 1.084, z], [s, 1.084, z], 0.028);
				bar(metal, [z, 1.06, -s], [z, 1.06, s], 0.028);
			}
			break;
		case "rosette":
			round(chalk, [
				[0, 0],
				[0.42, 0],
				[0.42, 0.055],
				[0.38, 0.09],
				[0, 0.09],
			]);
			round(aged, [
				[0, 0.085],
				[0.33, 0.085],
				[0.33, 0.1],
				[0, 0.1],
			]);
			for (let i = 0; i < 10; i++)
				bar(
					cream,
					radial(i * 0.2 * Math.PI, 0.07, 0.112),
					radial(i * 0.2 * Math.PI, 0.285, 0.116),
					0.088,
					0.045,
				);
			round(cream, [
				[0, 0.11],
				[0.105, 0.11],
				[0.11, 0.137],
				[0.055, 0.19],
				[0, 0.194],
			]);
			break;
		case "capital":
			round(
				chalk,
				[
					[0, 0],
					[0.107, 0],
					[0.119, 0.045],
					[0.097, 0.067],
					[0.136, 0.175],
					[0.174, 0.21],
					[0.165, 0.24],
					[0, 0.24],
				],
				far ? 8 : 16,
			);
			paint(cream, () =>
				block(item, [-0.179, 0.22, -0.179], [0.179, 0.276, 0.179], 0.012),
			);
			for (let i = 0; i < 8; i++) {
				bar(
					cream,
					radial((i * Math.PI) / 4, 0.088, 0.04),
					radial((i * Math.PI) / 4, 0.157, 0.169),
					0.04,
					0.065,
				);
				if (!far)
					bar(
						aged,
						radial((i * Math.PI) / 4, 0.15, 0.16),
						radial((i * Math.PI) / 4, 0.13, 0.207),
						0.06,
						0.035,
					);
			}
			break;
		case "ring":
			paint(metal, () =>
				block(item, [-0.079, -0.036, 0], [0.079, 0.18, 0.042], 0.01),
			);
			bar(metal, [0, 0.092, 0], [0, 0.092, 0.12], 0.056);
			loop(0x614737, 0.104, 0, 0.032, 0.081);
			break;
		case "lantern":
			round(
				metal,
				[
					[0, 0],
					[0.032, 0],
					[0.035, 0.048],
					[0.142, 0.088],
					[0.14, 0.115],
					[0.112, 0.115],
					[0.112, 0.084],
					[0, 0.046],
				],
				6,
			);
			round(
				metal,
				[
					[0, 0.425],
					[0.196, 0.425],
					[0.19, 0.462],
					[0.063, 0.55],
					[0.039, 0.61],
					[0, 0.64],
				],
				6,
			);
			for (let i = 0; i < 6; i++)
				bar(
					metal,
					radial((i * Math.PI) / 3, 0.127, 0.1),
					radial((i * Math.PI) / 3, 0.173, 0.43),
					0.021,
				);
			ring(gold, 0.149, 0.46, 0.012);
			break;
		case "bottle":
			round(0x398384, [
				[0, 0],
				[0.063, 0],
				[0.074, 0.012],
				[0.08, 0.178],
				[0.075, 0.233],
				[0.032, 0.29],
				[0.027, 0.38],
				[0.035, 0.384],
				[0.035, 0.4],
				[0.021, 0.4],
				[0.02, 0.36],
				[0, 0.36],
			]);
			ring(gold, 0.033, 0.35, 0.009);
			ring(0xf1cc88, 0.079, 0.105, 0.009);
			if (!far)
				for (let i = 0; i < 9; i++)
					bar(
						0x64acac,
						radial(i * 0.698, 0.075, 0.125),
						radial(i * 0.698, 0.076, 0.215),
						0.011,
					);
			break;
		case "jug":
			round(0xcc7851, [
				[0, 0],
				[0.076, 0],
				[0.113, 0.081],
				[0.122, 0.157],
				[0.08, 0.24],
				[0.059, 0.245],
				[0.059, 0.28],
				[0.078, 0.294],
				[0.07, 0.303],
				[0.05, 0.289],
				[0.049, 0.239],
				[0, 0.19],
			]);
			ring(cream, 0.118, 0.14, 0.012);
			paint(0xb7653d, () =>
				swept(
					item,
					line([
						[0.05, 0.256, 0],
						[0.164, 0.23, 0],
						[0.157, 0.16, 0],
						[0.111, 0.102, 0],
					]),
					[0.028, 0.028],
					{ up: [0, 0, 1], sides: 7, rows: 12 },
				),
			);
			break;
		case "goblet":
			round(0x913751, [
				[0, 0],
				[0.064, 0],
				[0.064, 0.009],
				[0.017, 0.02],
				[0.012, 0.106],
				[0.05, 0.134],
				[0.084, 0.236],
				[0.075, 0.237],
				[0.04, 0.14],
				[0, 0.13],
			]);
			ring(gold, 0.081, 0.233, 0.006);
			ring(gold, 0.018, 0.079, 0.008);
			break;
		case "pot":
			round(0xae5b39, [
				[0, 0],
				[0.09, 0],
				[0.126, 0.154],
				[0.143, 0.154],
				[0.143, 0.19],
				[0, 0.19],
			]);
			for (let j = 0; j < (far ? 9 : 23); j++) {
				const a = 2.4 * j,
					y = 0.26 + 0.12 * Math.sin(j * 21),
					r = 0.157 + 0.035 * Math.cos(j * 12);
				bar(
					j % 2 ? 0x477742 : 0x6e8949,
					[0, 0.182, 0],
					radial(a, r, y),
					0.052,
					0.016,
				);
				if (j % 3 === 0)
					bar(
						j % 2 ? 0xe09378 : 0xbe4151,
						radial(a, r * 0.69, y + 0.018),
						radial(a, r * 0.78, y + 0.05),
						0.068,
						0.049,
					);
			}
			break;
		case "basket":
			round(0xa67a4c, [
				[0, 0],
				[0.209, 0],
				[0.27, 0.168],
				[0.257, 0.177],
				[0.215, 0.08],
				[0, 0.08],
			]);
			for (let i = 0; i < (far ? 3 : 10); i++) {
				const y = ((i + 1) * 0.166) / (far ? 3 : 10);
				ring(i % 2 ? 0xbd935d : 0xb78c55, 0.211 + y * 0.36, y, 0.008);
			}
			for (let i = 0; i < 14; i++)
				bar(
					0xd1a76a,
					radial(i * 0.449, 0.215, 0.01),
					radial(i * 0.449, 0.278, 0.163),
					0.014,
				);
			break;
		case "lemon":
			round(
				0xe4b945,
				[
					[0, 0],
					[0.024, 0.01],
					[0.037, 0.027],
					[0.041, 0.069],
					[0.028, 0.094],
					[0.011, 0.101],
					[0.009, 0.11],
					[0, 0.111],
				],
				far ? 6 : 12,
			);
			if (!far)
				bar(0x6e8a44, [0.003, 0.104, 0], [0.052, 0.123, 0.01], 0.022, 0.005);
			break;
		case "apple":
		case "orange": {
			const fruit = name === "apple";
			round(
				fruit ? 0xad4831 : 0xe38c32,
				[
					[0, 0],
					[0.024, 0.003],
					[0.041, 0.026],
					[0.049, 0.061],
					[0.041, 0.086],
					[0.024, 0.096],
					[0, 0.09],
				],
				far ? 6 : 11,
			);
			bar(0x5b4e25, [0, 0.084, 0], [0.012, 0.111, 0], 0.006);
			if (!far)
				bar(0x68844c, [0.006, 0.095, 0], [-0.038, 0.115, 0.008], 0.017, 0.003);
			break;
		}
	}
	return item;
}
await ready();
for (const name of models) {
	const bytes = packed(
		name,
		{ near: make(name, false), far: make(name, true), pieces: [] },
		0.59,
	);
	const faults = await faultsOfPropFile(name, bytes);
	if (faults.length) throw Error(name + " " + faults.join(", "));
	await Bun.write(
		new URL(
			"../../src/parts/venice/assets/venice_" + name + ".glb",
			import.meta.url,
		),
		bytes,
	);
}
