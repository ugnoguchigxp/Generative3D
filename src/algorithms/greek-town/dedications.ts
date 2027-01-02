import {
	bar,
	sheet,
	turned,
	within,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import { blue, brass, cream, red, stone, surface, type Yard } from "./build";
import { dishes, jar, lamp } from "./craft";
import { face } from "./ornament";
import type { GreekTown } from "./plan";

type Sites = GreekTown["monuments"];
const charcoal = surface("paint", [0.229, 0.195, 0.17]);
const olive = surface("leaves", [0.408, 0.456, 0.263]);

function course(yard: Yard, f: Frame) {
	const { block } = face(yard.shape, f);
	return (mat: Of, w: number, d: number, y: number, h: number) =>
		block(mat, -w, y, -d, 2 * w, h, 2 * d);
}

export function statue(
	yard: Yard,
	sites: Sites,
	name: Exclude<keyof Sites, "altar">,
) {
	const { place, half, depth } = sites[name];
	const layer = course(yard, place);
	const h = name === "athena" ? 1.59 : name === "heracles" ? 0.95 : 1.31;
	layer(stone, half, depth, 0, 0.158);
	layer(stone, half - 0.12, depth - 0.12, 0.158, 0.135);
	layer(red, half - 0.19, depth - 0.19, 0.293, 0.061);
	layer(cream, half - 0.24, depth - 0.24, 0.354, h - 0.59);
	layer(blue, half - 0.201, depth - 0.201, h - 0.236, 0.052);
	layer(stone, half - 0.144, depth - 0.144, h - 0.184, 0.136);
	layer(brass, half - 0.192, depth - 0.192, h - 0.048, 0.048);
	for (let i = 0; i < 4; i++) {
		const side = within(place, [0, 0, 0], (i * Math.PI) / 2);
		const { disc, palm } = face(yard.shape, side);
		const y = h / 2 + 0.06;
		disc(brass, 0, y, depth - 0.241, 0.232, 0.045);
		disc(blue, 0, y, depth - 0.202, 0.207, 0.022);
		palm(0, y - 0.124, depth - 0.172, 0.282, brass, red);
	}
	yard.props.push({
		name: name === "athena" ? sites.athena.model : name,
		x: place.at[0],
		y: place.at[1] + h,
		z: place.at[2],
		turn: Math.atan2(place.z[0], place.z[2]),
	});
}

export function votiveAltar(
	yard: Yard,
	{ place, half, depth }: Sites["altar"],
) {
	const { shape } = yard;
	const layer = course(yard, place);
	layer(stone, half, depth, 0, 0.145);
	layer(stone, 1.68, 0.96, 0.145, 0.139);
	layer(red, 1.5, 0.84, 0.284, 0.093);
	layer(cream, 1.41, 0.76, 0.377, 0.685);
	layer(blue, 1.466, 0.812, 1.062, 0.087);
	layer(stone, 1.562, 0.849, 1.149, 0.124);
	layer(brass, 1.582, 0.864, 1.273, 0.032);
	layer(stone, 1.42, 0.74, 1.305, 0.065);
	for (const sign of [-1, 1]) {
		const end = within(place, [sign * 1.374, 1.37, 0]);
		const { block } = face(shape, end);
		block(stone, -0.16, -0.031, -0.74, 0.32, 0.154, 1.48);
		const scroll = { ...end, y: end.z, z: [0, -1, 0] as const };
		turned(
			shape,
			scroll,
			[0, -0.76, -0.13],
			[
				[0, 0],
				[0.162, 0],
				[0.162, 1.52],
				[0, 1.52],
			],
			cream,
			24,
		);
		const front = within(place, [0, 0, 0], sign > 0 ? 0 : Math.PI);
		const { disc, palm } = face(shape, front);
		for (const side of [-1, 1]) {
			disc(red, side * 1.374, 1.5, 0.751, 0.132, 0.038);
			disc(brass, side * 1.374, 1.5, 0.785, 0.074, 0.031);
		}
		for (let i = -3; i <= 3; i++) {
			const x = i * 0.4;
			palm(x, 0.536, 0.765, 0.343, i % 2 ? red : blue, brass);
			disc(brass, x, 0.513, 0.763, 0.044, 0.029);
		}
	}
	// A shallow ash bed with charred logs, two vessels for libations and an olive branch.
	turned(
		shape,
		place,
		[0, 1.37, 0],
		[
			[0.52, 0],
			[0.58, 0.085],
			[0.53, 0.124],
			[0, 0.149],
		],
		charcoal,
		23,
	);
	for (let j = 0; j < 5; j++) {
		const log = within(place, [0, 1.524 + j * 0.036, 0], j * 1.8);
		bar(
			shape,
			log,
			[-0.41, 0, 0.085],
			[0.386, 0.058, -0.055],
			0.07,
			0.079,
			j % 2 ? charcoal : surface("timber", [0.288, 0.196, 0.132]),
		);
	}
	jar(shape, within(place, [-0.917, 1.37, -0.15]), 0.58, 1);
	dishes(shape, within(place, [0.875, 1.37, 0.126]), 1, 0.27, brass);
	lamp(shape, within(place, [-0.891, 1.37, 0.342]));
	const twig = within(place, [0, 1.389, 0.585], -0.079);
	bar(shape, twig, [-0.57, 0, 0], [0.5, 0, 0], 0.019, 0.015, olive);
	for (let j = 0; j < 20; j++) {
		const leaf = within(twig, [-0.46 + j * 0.05, 0, 0], j % 2 ? 0.76 : -0.76);
		const outline: P[] = [
			[0, 0],
			[0.084, -0.027],
			[0.155, 0],
			[0.069, 0.026],
		];
		sheet(
			shape,
			{ ...leaf, y: [0, -0.4, -0.916], z: [0, 0.916, -0.4] },
			outline,
			[],
			0,
			olive,
		);
	}
}
