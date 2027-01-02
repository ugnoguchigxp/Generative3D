import { turned, type Of } from "../house/pieces";
import {
	boards,
	cedar,
	iron,
	lattice,
	lime,
	roof,
	shoji,
	slope,
	soot,
	stone,
	tiles,
	wood,
	type Builder,
} from "./build";
import { pine } from "./garden";
import type { Holding } from "./index";

export function fireWatch(tower: Builder) {
	// Alarm bell hanging from the cross-beam and the ladder inside the trestle.
	tower.box(-1.164, 1.164, 10.728, 10.97, -0.106, 0.106, wood);
	turned(
		tower.out,
		tower.f,
		[0, 9.89, 0],
		[
			[0.412, 0],
			[0.412, 0.09],
			[0.353, 0.117],
			[0.29, 0.617],
			[0.09, 0.748],
			[0.066, 0.94],
		],
		iron,
		20,
	);
	for (const side of [-1, 1])
		tower.bar(
			[side * 0.3, 0, -0.86],
			[side * 0.3, 8.95, 0.45],
			0.062,
			0.062,
			wood,
		);
	for (let i = 0; i < 29; i++)
		tower.box(
			-0.317,
			0.317,
			i * 0.31,
			0.044 + i * 0.31,
			-0.898 + i * 0.0454,
			-0.825 + i * 0.0454,
			cedar,
		);
	for (let i = 0; i < 4; i++) {
		const edge = tower.here([0, 0, 0], (i * Math.PI) / 2);
		edge.box(-1.423, 1.423, 8.64, 8.808, 1.224, 1.401, wood);
		edge.box(-1.412, 1.412, 9.086, 9.18, 1.232, 1.367, soot);
		for (let j = -3; j <= 3; j++)
			edge.box(
				j * 0.337 - 0.029,
				j * 0.337 + 0.029,
				8.88,
				9.54,
				1.256,
				1.349,
				wood,
			);
		for (const x of [-0.91, 0.91])
			edge.bar([x, 8.17, 1], [x, 8.766, 1.348], 0.082, 0.104, soot);
	}
	for (const a of [-1, 1])
		for (const c of [-1, 1]) {
			tower.box(a - 0.09, a + 0.09, 0, 9.62, c - 0.09, c + 0.09);
			for (let j = 0; j < 3; j++)
				tower.bar([-a, 2.67 * j + 1, c], [a, 2.67 * j + 3.65, c], 0.09, 0.11);
			tower.box(
				a * 1.3 - 0.047,
				a * 1.3 + 0.047,
				8.93,
				9.54,
				c * 1.3 - 0.047,
				c * 1.3 + 0.047,
			);
			if (a > 0) {
				tower.box(-1.32, 1.32, 9.47, 9.56, c * 1.3 - 0.045, c * 1.3 + 0.045);
				tower.box(c * 1.3 - 0.045, c * 1.3 + 0.045, 9.47, 9.56, -1.32, 1.32);
			}
		}
	tower.box(-1.44, 1.44, 8.76, 8.94, -1.44, 1.44, soot);
	for (const a of [-1, 1])
		for (const c of [-1, 1])
			tower.box(
				a * 0.92 - 0.072,
				a * 0.92 + 0.072,
				8.94,
				10.96,
				c * 0.92 - 0.072,
				c * 0.92 + 0.072,
			);
	roof(
		tower.here([0, 0, 1.23]),
		3.354,
		2.46,
		11,
		0.56,
		0.42,
		tiles,
		wood,
		false,
	);
}

const red: Of = { stuff: "paint", tint: [0.644, 0.212, 0.123] };
const brass: Of = { stuff: "iron", tint: [0.741, 0.569, 0.257] };

/** The gable of the hall or warehouse looks straight out onto the road. */
function gable(
	b: Builder,
	w: number,
	depth: number,
	height: number,
	pitch: number,
	wall: Of,
) {
	roof(
		b.here([w, 0, -depth / 2], Math.PI / 2),
		depth + 0.61,
		2 * w,
		height,
		pitch,
		0.224,
		tiles,
		wall,
	);
	for (const side of [-1, 1])
		b.bar(
			[0, height + w * pitch - 0.15, 0.316],
			[side * (w + 0.168), height - 0.213, 0.316],
			0.098,
			0.143,
			soot,
		);
}
function storehouse(b: Builder, w: number) {
	b.box(-w, w, 0, 5.55, -6.8, 0, lime);
	b.box(-w - 0.03, w + 0.03, 0, 1.27, -6.84, 0.059, soot);
	b.box(-w - 0.05, w + 0.05, 0, 0.32, -6.86, 0.071, stone);
	b.box(-1.04, 1.04, 0, 2.58, 0.042, 0.155, soot);
	for (const s of [-1, 1]) {
		const door = b.here([s * 0.443, 0, 0.165]);
		door.box(-0.414, 0.414, 0.064, 2.425, 0, 0.032, boards);
		for (const y of [0.41, 1.83, 2.21]) {
			door.box(-0.42, 0.42, y, y + 0.07, 0.032, 0.068, iron);
			for (const x of [-0.31, 0.31])
				door.box(x - 0.02, x + 0.02, y + 0.014, y + 0.057, 0.061, 0.095, brass);
		}
	}
	slope(b, 1.36, 2.682, 1.04, 1.1, 0.34, tiles);
	const windows = w > 2.25 ? 2 : 1;
	for (let i = 0; i < windows; i++) {
		const win = b.here([(i - (windows - 1) / 2) * w, 0, 0.053]);
		win.box(-0.625, 0.625, 3.31, 4.85, -0.08, 0.05, soot);
		lattice(win, 0.53, 3.41, 4.74, 0.106, 0.113, iron, shoji);
		for (const side of [-1, 1]) {
			const shutter = win.here([side * 0.864, 0, 0.01]);
			shutter.box(-0.249, 0.249, 3.32, 4.83, -0.04, 0.082, boards);
			for (const y of [3.55, 4.59])
				shutter.box(-0.247, 0.247, y, y + 0.07, 0.082, 0.121, soot);
		}
		slope(win, 0.777, 4.97, 0.46, 0.53, 0.39, tiles, false);
	}
	gable(b, w, 6.8, 5.55, 0.425, lime);
}
function shrine(b: Builder, w: number) {
	b.box(-w, w, 0, 0.39, -2.36, 0.34, stone);
	for (let k = 0; k < 3; k++)
		b.box(
			-0.74,
			0.74,
			0,
			0.13 * (k + 1),
			1.04 - 0.272 * k,
			1.302 - 0.272 * k,
			stone,
		);
	b.box(-w, w, 0.39, 0.56, -2.42, 0.83, wood);
	b.box(-w + 0.11, w - 0.11, 0.56, 2.55, -2.32, 0, boards);
	for (const side of [-1, 1]) {
		const post = side * (w - 0.131);
		b.box(post - 0.083, post + 0.083, 0.55, 2.82, -0.117, 0.089, red);
		b.box(post - 0.065, post + 0.065, 0.56, 2.05, 0.68, 0.823, red);
	}
	b.box(-w, w, 1.975, 2.08, -0.035, 0.837, red);
	lattice(b, 0.623, 0.61, 2.07, 0.092, 0.083, wood, shoji);
	b.box(-0.026, 0.026, 0.56, 2.18, 0.084, 0.181, red);
	b.box(-w, w, 2.397, 2.61, -0.074, 0.112, red);
	slope(b, w + 0.09, 1.989, 1.267, 1.259, 0.324, tiles);
	gable(b, w, 2.38, 2.61, 0.71, red);
	b.box(-0.51, 0.51, 0.56, 0.97, 0.312, 0.755, cedar);
	for (let i = -4; i <= 4; i++)
		b.box(i * 0.11 - 0.023, i * 0.11 + 0.023, 0.97, 0.997, 0.307, 0.753, soot);
}
function torii(b: Builder) {
	for (const side of [-1, 1]) {
		const post = b.here([side * 1.43, 0, 0]);
		turned(
			post.out,
			post.f,
			[0, 0, 0],
			[
				[0.251, 0],
				[0.251, 0.12],
				[0.207, 0.21],
				[0.203, 0.39],
				[0.172, 0.43],
			],
			stone,
			16,
		);
		turned(
			post.out,
			post.f,
			[0, 0, 0],
			[
				[0.179, 0.381],
				[0.142, 3.865],
			],
			red,
			20,
		);
		post.box(-0.212, 0.212, 3.714, 3.827, -0.211, 0.211, soot);
		const lamp = b.here([side * 2.062, 0, -0.702]);
		lamp.box(-0.248, 0.248, 0, 0.203, -0.25, 0.25, stone);
		lamp.box(-0.115, 0.115, 0.2, 1.025, -0.115, 0.115, stone);
		lamp.box(-0.231, 0.231, 1.018, 1.109, -0.231, 0.231, stone);
		lattice(lamp, 0.174, 1.108, 1.421, 0.18, 0.088, wood, shoji);
		lamp.box(-0.18, 0.18, 1.107, 1.422, -0.173, 0.114, wood);
		roof(
			lamp.here([0, 0, 0.277]),
			0.568,
			0.556,
			1.49,
			0.72,
			0.065,
			tiles,
			stone,
			false,
		);
	}
	b.box(-1.895, 1.895, 2.88, 3.092, -0.07, 0.07, red);
	b.box(-0.226, 0.226, 2.98, 3.808, -0.079, 0.091, red);
	b.box(-0.221, 0.221, 3.031, 3.722, 0.093, 0.151, brass);
	b.box(-0.179, 0.179, 3.083, 3.676, 0.151, 0.172, soot);
	for (let i = -7; i < 7; i++) {
		const x = i * 0.343;
		const y = (x: number) => 3.865 + 0.046 * x * x;
		for (const up of [0, 0.166])
			b.bar(
				[x, y(x) + up, 0],
				[x + 0.343, y(x + 0.343) + up, 0],
				up ? 0.419 : 0.294,
				up ? 0.114 : 0.241,
				up ? soot : red,
			);
	}
}

/** Replace the front buildings of one parcel. The lane behind and its well stay accessible. */
export function landmark(
	b: Builder,
	lot: Holding,
	kind: NonNullable<Holding["landmark"]>,
) {
	const wideSide = lot.gate > 0 ? -1 : 1;
	for (const side of [-1, 1]) {
		const edge = lot.gate + (side * lot.lane) / 2;
		const width = lot.wide / 2 - side * edge;
		const wing = b.here([edge + (side * width) / 2, 0, 0]);
		const w = (width - 0.22) / 2;
		wing.box(-w, w, 0, 1.923, -8.45, -8.297, boards);
		wing.box(-w, w, 1.899, 2.04, -8.505, -8.241, soot);
		if (side === wideSide && kind === "watch") {
			fireWatch(wing.here([0, 0, -1.911]));
		} else if (side === wideSide && kind === "shrine") {
			shrine(wing.here([0, 0, -2.9]), Math.min(w - 0.24, 1.88));
		} else if (kind === "kura" && side === wideSide) {
			storehouse(wing.here([0, 0, -0.43]), Math.min(w - 0.235, 3.15));
		} else if (kind === "shrine") {
			// The crown can reach over the path above head height, clear of neighbouring roofs.
			const lean = Math.min(0.73, w - 0.77);
			pine(
				wing.here([-side * lean, 0, -4.58]),
				lot.seed,
				7.15,
				Math.min(0.8, (w + lean) / 4.46),
			);
			for (const y of [0.26, 0.822])
				wing.box(-w, w, y, y + 0.09, -1.94, -1.82, wood);
			for (let x = -w + 0.096; x < w; x += 0.211)
				wing.box(x - 0.033, x + 0.033, 0, 1.062, -1.817, -1.749, soot);
		} else {
			const hut = wing.here([0, 0, -0.72]);
			hut.box(-w, w, 0, 2.68, -4.15, 0, kind === "watch" ? boards : lime);
			lattice(hut, w - 0.187, 0.412, 2.008, 0.098, 0.135, soot, shoji);
			for (const x of [0, w - 0.105, -w + 0.105])
				hut.box(x - 0.058, x + 0.058, 0, 2.68, 0.012, 0.138, wood);
			hut.box(-w, w, 0.35, 0.426, 0, 0.279, wood);
			slope(hut, w, 2.134, 0.88, 0.923, 0.283, boards, false);
			roof(hut, 2 * w, 4.15, 2.69, 0.447, 0.378, tiles, boards);
		}
	}
	if (kind === "shrine") torii(b.here([lot.gate, 0, -0.135]));
}
