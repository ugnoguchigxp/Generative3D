import { built, frame, turned, type Built } from "../house/pieces";
import { randomOf } from "../random";
import {
	boards,
	builder,
	cedar,
	iron,
	lattice,
	lime,
	panel,
	pot,
	roof,
	shadow,
	shoji,
	slope,
	soot,
	stone,
	tiles,
	wood,
	type Builder,
} from "./build";
import { first, home, room, type Holding, type Row } from "./index";
import { fireWatch, landmark } from "./landmarks";
import { front } from "./shop";
import { dryingRack } from "./fittings";
import { bamboo, pine } from "./garden";

function nagaya(b: Builder, lot: Holding, row: Row) {
	const { side, doors, over } = row;
	const half = (doors.length * home) / 2;
	const yaw = (-side * Math.PI) / 2;
	const x = lot.gate + (side * lot.lane) / 2;
	const block = b.here([x, 0, -first - half], yaw);
	const { box } = block;
	const roll = randomOf(lot.seed, side, 4);
	box(-half, half, 0, 2.744, -room, -room + 0.084, boards);
	for (const sign of [-1, 1]) {
		const u = sign * (half - 0.067);
		box(u - 0.056, u + 0.056, 0, 2.72, -room, 0, boards);
		box(u - 0.066, u + 0.066, 0, 0.183, -room, 0.018, stone);
		for (const end of [-room + 0.122, -room / 2, -0.122])
			box(u - 0.073, u + 0.073, 0.15, 2.693, end - 0.067, end + 0.067, soot);
	}
	box(-half, half, 2.11, 2.733, -0.22, -0.059, boards);
	box(-half, half, 2.058, 2.2, -0.21, 0.045, soot);
	box(-half, half, 0, 0.078, -0.157, 0.03, stone);
	// Rainwater runs along the houses, with a flat stone across at each door.
	box(-half, half, 0.002, 0.009, 0.036, 0.208, shadow);
	for (const z of [0.031, 0.214])
		box(-half, half, 0, 0.022, z - 0.016, z + 0.016, stone);
	for (let i = 1; i < doors.length; i++) {
		const u = -half + home * i;
		box(u - 0.031, u + 0.031, 0.066, 2.115, -0.251, -0.161, wood);
	}
	for (const z of doors) {
		const unit = b.here([x, 0, z], yaw);
		const { box } = unit;
		const plaster = roll() < 0.42 ? lime : boards;
		box(
			-home / 2 + 0.021,
			home / 2 - 0.021,
			0.064,
			2.115,
			-0.255,
			-0.157,
			plaster,
		);
		for (const j of [-1, 0]) {
			const y = j === 0 ? -0.092 : -0.049;
			const shift = j === 0 ? 0.829 : 0;
			box(-0.44 + shift, 0.38 + shift, 0.089, 1.89, y - 0.046, y, shoji);
			box(-0.44 + shift, 0.38 + shift, 0.086, 0.683, y, y + 0.016, boards);
			for (let k = 0; k <= 4; k++) {
				const px = -0.44 + shift + 0.205 * k;
				box(px - 0.013, px + 0.013, 0.69, 1.892, y, y + 0.026, wood);
			}
			for (let k = 0; k <= 5; k++) {
				const h = 0.675 + 0.237 * k;
				box(-0.44 + shift, 0.38 + shift, h, h + 0.028, y, y + 0.024, wood);
			}
		}
		for (const u of [-home / 2 + 0.075, -0.525, home / 2 - 0.094])
			box(u - 0.063, u + 0.063, 0.065, 2.22, -0.18, 0.042, wood);
		box(-0.56, 1.262, 1.85, 1.94, -0.157, 0.021, soot);
		unit.box(-0.472, 1.21, 0, 0.082, 0.019, 0.239, stone);
		// Shutter handle and bamboo door guard.
		box(-0.395, -0.337, 0.821, 1.071, -0.053, -0.017, iron);
		box(-0.38, -0.352, 0.843, 1.051, -0.017, -0.007, soot);
		for (const h of [0.169, 0.59])
			box(-0.422, 1.203, h, h + 0.036, -0.067, -0.013, wood);
		lattice(
			unit.here([-0.931, 0, 0]),
			0.267,
			0.9,
			1.552,
			-0.012,
			0.12,
			soot,
			shadow,
		);
		box(-1.217, -0.62, 0.815, 0.897, -0.142, 0.112, wood);
		const detail = randomOf(lot.seed, side, z * 100, 6);
		if (detail() < 0.31) {
			// A reed blind unrolled part way over the small window.
			const bottom = 1.36 - detail() * 0.38;
			for (let y = 1.539; y > bottom; y -= 0.034)
				box(-1.233, -0.622, y - 0.031, y, 0.041, 0.064, cedar);
			for (const x of [-1.14, -0.703])
				box(x - 0.009, x + 0.009, bottom - 0.018, 1.603, 0.063, 0.072, soot);
			box(-1.24, -0.61, bottom - 0.035, bottom + 0.013, 0.033, 0.088, wood);
		}
		if (detail() < 0.48) {
			for (const x of [-1.24, -0.53])
				box(x - 0.02, x + 0.02, 1.895, 1.976, -0.157, 0.21, wood);
			box(-1.296, -0.46, 1.934, 1.972, 0.171, 0.212, cedar);
			panel(
				unit.here([-0.933, 0, 0.214]),
				0.356,
				1.394,
				1.963,
				14 + Math.floor(detail() * 3),
				detail() < 0.5 ? [0.313, 0.398, 0.424] : [0.733, 0.658, 0.516],
				true,
			);
		}
		if (roll() < 0.55) {
			box(-1.18, -0.71, 1.58, 1.711, -0.145, 0.02, cedar);
			for (let k = 0; k < 4; k++)
				box(
					-1.118 + k * 0.087,
					-1.084 + k * 0.087,
					1.6,
					1.69,
					0.02,
					0.025,
					soot,
				);
		}
	}
	roof(block, half * 2 + 0.064, room, 2.74, 0.39, 0.211, boards, boards, false);
	slope(block, half + 0.048, 2.215, over, over + 0.04, 0.31, boards, false);
}

function well(b: Builder) {
	const { box } = b;
	box(-1.08, 1.08, 0, 0.065, -0.94, 0.88, stone);
	for (let i = 0; i < 8; i++)
		box(
			-1.052 + i * 0.265,
			-1.047 + i * 0.265,
			0.065,
			0.068,
			-0.94,
			0.88,
			iron,
		);
	for (let i = 0; i < 5; i++) {
		const y = 0.07 + i * 0.135;
		for (const s of [-1, 1]) {
			box(
				-0.556,
				0.556,
				y,
				y + 0.132,
				0.45 * s - 0.053,
				0.45 * s + 0.053,
				cedar,
			);
			box(
				0.45 * s - 0.051,
				0.45 * s + 0.051,
				y,
				y + 0.132,
				-0.393,
				0.393,
				wood,
			);
		}
	}
	box(-0.411, 0.411, 0.54, 0.55, -0.409, 0.409, {
		stuff: "water",
		tint: [0.186, 0.263, 0.261],
	});
	for (const y of [0.168, 0.623]) {
		for (const s of [-1, 1]) {
			box(
				-0.557,
				0.557,
				y,
				y + 0.049,
				0.506 * s - 0.006,
				0.506 * s + 0.006,
				iron,
			);
			box(
				0.507 * s - 0.008,
				0.507 * s + 0.008,
				y,
				y + 0.049,
				-0.452,
				0.452,
				iron,
			);
			for (const x of [-0.453, 0.453])
				box(
					x - 0.023,
					x + 0.023,
					y + 0.005,
					y + 0.044,
					0.515 * s - 0.009,
					0.515 * s + 0.009,
					soot,
				);
		}
	}
	for (const s of [-1, 1]) {
		box(-0.521, 0.521, 0.743, 0.88, s * 0.45 - 0.072, s * 0.45 + 0.072, wood);
		box(0.45 * s - 0.072, 0.45 * s + 0.072, 0.743, 0.88, -0.378, 0.378, wood);
		box(0.64 * s - 0.073, 0.64 * s + 0.073, 0.065, 2.416, -0.076, 0.076, wood);
		box(0.64 * s - 0.109, 0.64 * s + 0.109, 0.07, 0.279, -0.102, 0.102, stone);
		b.bar([0.64 * s, 1.806, 0], [s * 0.253, 2.255, 0], 0.086, 0.089);
	}
	box(-0.9, 0.9, 2.25, 2.383, -0.086, 0.086, soot);
	box(-0.12, 0.12, 2.383, 2.418, -0.129, 0.13, cedar);
	for (const x of [-0.64, 0.64]) {
		for (const h of [0.329, 0.382, 2.143, 2.194, 2.354])
			box(x - 0.087, x + 0.087, h, h + 0.04, -0.098, 0.098, iron);
	}
	for (const x of [-0.094, 0.094]) {
		box(x - 0.014, x + 0.014, 1.963, 2.366, -0.038, 0.038, iron);
		box(x - 0.023, x + 0.023, 1.992, 2.048, -0.023, 0.023, cedar);
	}
	// Turn the sheave about a horizontal axle. The rope fits into its groove.
	const wheel = b.here([0, 2.025, 0]).f;
	const aroundX = { at: wheel.at, x: wheel.z, y: wheel.x, z: wheel.y };
	turned(
		b.out,
		aroundX,
		[0, 0, 0],
		[
			[0.017, -0.051],
			[0.156, -0.051],
			[0.159, -0.026],
			[0.127, -0.017],
			[0.127, 0.017],
			[0.159, 0.026],
			[0.156, 0.051],
			[0.017, 0.051],
			[0.017, -0.051],
		],
		wood,
		32,
	);
	for (const side of [-1, 1]) {
		turned(
			b.out,
			aroundX,
			[0, side * 0.052, 0],
			[
				[0.118, 0],
				[0.129, 0],
			],
			soot,
			32,
		);
	}
	for (let i = 0; i < 16; i++) {
		const a = (i * Math.PI) / 16,
			c = a + Math.PI / 16;
		b.bar(
			[0, 2.025 + 0.139 * Math.sin(a), 0.139 * Math.cos(a)],
			[0, 2.025 + 0.139 * Math.sin(c), 0.139 * Math.cos(c)],
			0.024,
			0.024,
			cedar,
		);
	}
	box(-0.129, 0.129, 1.995, 2.055, -0.026, 0.026, iron);
	b.bar([0, 1.302, 0], [0, 2.031, 0.139], 0.024, 0.024, cedar);
	turned(
		b.out,
		b.f,
		[0, 1.259, -0.139],
		[
			[0.012, 0],
			[0.012, 0.756],
		],
		cedar,
		8,
	);
	b.bar([0, 1.259, -0.139], [0.617, 1.094, -0.069], 0.024, 0.024, cedar);
	for (let i = 0; i < 7; i++)
		turned(
			b.out,
			b.f,
			[0.64, 1.045 + i * 0.023, 0],
			[
				[0.108, 0],
				[0.114, 0.012],
				[0.107, 0.025],
			],
			cedar,
			12,
		);
	// A cross plank under the drawing bucket can be slid to one side.
	box(-0.53, 0.53, 0.88, 0.913, -0.15, 0.15, cedar);
}

function gate(b: Builder, half: number) {
	for (const sign of [-1, 1]) {
		const x = sign * (half - 0.084);
		b.box(x - 0.066, x + 0.066, 0, 2.614, -0.1, 0.069, soot);
		b.box(x - 0.085, x + 0.085, 0.012, 0.198, -0.14, 0.109, stone);
		// A leaf folded back against each jamb.
		b.box(x - 0.028, x + 0.028, 0.066, 2.032, -half - 0.051, -0.114, boards);
		for (const y of [0.21, 1.68])
			b.box(x - 0.045, x + 0.045, y, y + 0.112, -half - 0.052, -0.115, soot);
	}
	b.box(-half, half, 2.081, 2.22, -0.136, 0.091, wood);
	b.box(-half, half, 2.239, 2.438, -0.123, 0.009, shadow);
	lattice(b, half - 0.097, 2.233, 2.425, 0.102, 0.089, cedar, shadow);
	roof(b, half * 2 - 0.006, 0.31, 2.55, 0.4, 0.211, tiles, wood);
}

function enclosure(b: Builder, lot: Holding) {
	const { box } = b;
	const half = lot.wide / 2;
	const leftRoom = half + lot.gate - lot.lane / 2;
	for (const side of [-1, 1]) {
		bamboo(
			b.here([lot.gate + side * (lot.lane / 2 + 0.639), 0, -lot.deep + 0.757]),
			lot.seed + side,
			side < 0 ? 3.42 : 2.81,
		);
	}
	// Wash hung to dry behind the well. Keep clear of the bucket and the passage.
	if (leftRoom > 3.1)
		dryingRack(
			b.here([-half + 0.29, 0, -11.13], Math.PI / 2),
			lot.seed,
			3.39,
			1.91,
		);
	if (lot.well + half > 2.15)
		pot(b.here([lot.well - 1.26, 0, -11.89]), lot.seed);
	pot(b.here([lot.well - 0.49, 0, -12.66]), lot.seed + 1);
	if (leftRoom > 3.48)
		bamboo(b.here([lot.well - 1.216, 0, -12.824]), lot.seed, 2.69);
	box(-half, half, 0, 1.887, -lot.deep, -lot.deep + 0.103, boards);
	box(-half, half, 1.88, 1.976, -lot.deep, -lot.deep + 0.156, soot);
	const x = lot.gate + lot.lane / 2 + 1.24;
	const hut = b.here([x, 0, -10.4]);
	hut.box(-0.74, 0.74, 0, 2.06, -1.53, 0.008, boards);
	for (const u of [-0.68, 0, 0.68])
		hut.box(u - 0.041, u + 0.041, 0, 2.14, 0.008, 0.099, soot);
	hut.box(-0.651, 0.651, 1.668, 1.917, 0.009, 0.022, shadow);
	hut.box(-0.672, 0.672, 0.22, 0.31, 0.014, 0.061, wood);
	roof(hut, 1.684, 1.55, 2.19, 0.43, 0.19, boards, boards, false);
	for (const side of [-1, 1]) {
		const wall = b.here([side * (half - 0.076), 0, 0]);
		wall.box(-0.04, 0.04, 0, 1.715, -lot.deep + 0.094, -8.44, boards);
		wall.box(-0.069, 0.069, 1.712, 1.786, -lot.deep + 0.091, -8.445, soot);
		// If two holdings have been joined, use the space beside a row for a storehouse.
		const gap = half - side * lot.gate - lot.lane / 2;
		if (gap < 8.7) continue;
		const width = gap - room - 1.03;
		const kura = b.here([side * (half - width / 2 - 0.46), 0, -first]);
		kura.box(-width / 2, width / 2, 0, 4.17, -6, 0, lime);
		kura.box(-width / 2 - 0.03, width / 2 + 0.03, 0, 0.68, -6.03, 0.017, stone);
		kura.box(-0.857, 0.857, 0, 2.17, 0.02, 0.138, soot);
		kura.box(-0.06, 0.06, 0, 2.17, 0.14, 0.175, iron);
		lattice(kura, 0.464, 2.89, 3.51, 0.1, 0.125, iron, shadow);
		roof(kura, width + 0.19, 6, 4.286, 0.406, 0.311, tiles, lime);
	}
}

/** One batch for the frontage, one for the court. Both in world coordinates. */
export function shapeOfLot(lot: Holding, back: boolean): Built {
	const shape = built(),
		b = builder(shape, lot.f);
	if (!back) {
		for (const [i, shop] of lot.shops.entries()) {
			const gap = lot.gate - shop.x;
			const laneSide =
				Math.abs(gap) < (shop.wide + lot.lane) / 2 + 0.05 ? Math.sign(gap) : 0;
			front(b.here([shop.x, 0, 0]), shop, lot.seed * 13 + i, laneSide);
		}
		if (lot.landmark) landmark(b, lot, lot.landmark);
		else gate(b.here([lot.gate, 0, 0]), lot.lane / 2);
		// Drain running at the foot of the shops. Planks carry the passage across it.
		const w = lot.wide / 2;
		b.box(-w, w, -0.014, 0.008, 0.38, 0.612, shadow);
		for (const z of [0.365, 0.626])
			b.box(-w, w, 0.002, 0.022, z - 0.024, z + 0.024, stone);
		for (const { x, wide } of [...lot.shops, { x: lot.gate, wide: lot.lane }]) {
			for (let u = -wide / 2 + 0.09; u < wide / 2 - 0.07; u += 0.187)
				b.box(x + u - 0.089, x + u + 0.089, 0.016, 0.042, 0.327, 0.669, wood);
		}
		return shape;
	}
	well(b.here([lot.well, 0, -11.24]));
	enclosure(b, lot);
	for (const row of lot.rows) nagaya(b, lot, row);
	return shape;
}

/** Earth between and under the houses. */
export function ground(
	long: number,
	road: number,
	deep: number,
	opposite: number,
) {
	const shape = built();
	const b = builder(shape, frame([0, 0, 0]));
	b.box(
		-long / 2 - 0.1,
		long / 2 + 0.1,
		-0.35,
		0,
		-deep - road / 2 - 0.2,
		opposite + road / 2 + 0.2,
		{ stuff: "earth", tint: [0.734, 0.613, 0.469] },
	);
	return shape;
}

/** Another row on the far side of the crossing closes the vista at either end. */
export function across(long: number, road: number, openEnd = false) {
	const shape = built();
	for (const s of [-1, 1]) {
		if (openEnd && s === 1) continue;
		const b = builder(
			shape,
			frame([s * (long / 2 + 4.2), 0, 0], (-s * Math.PI) / 2),
		);
		for (let k = -2; k <= 2; k++) {
			const one = b.here([k * 6, 0, 0]);
			const high = 4.2 + Math.cos(k * 11 + s) * 0.59;
			one.box(-2.96, 2.96, 0, high, -6, 0, k === s ? lime : boards);
			roof(one, 5.98, 6, high, 0.432, 0.56, tiles, lime, false);
			slope(one, 2.98, 2.44, 1.12, 1.16, 0.26, tiles, false);
			lattice(one, 2.69, 0.52, 2.02, 0.1, 0.158, wood, shadow);
			for (const x of [-1.36, 1.36])
				lattice(
					one.here([x, 0, 0]),
					0.83,
					2.944,
					3.526,
					0.12,
					0.126,
					soot,
					shoji,
				);
		}
		b.box(-15.3, 15.3, -0.349, 0, -10.1, 4.1, {
			stuff: "earth",
			tint: [0.734, 0.613, 0.469],
		});
		// A fire watch above the distant roof.
		pine(b.here([-6.76, 0, -8.84]), s, 10.08);
		pine(b.here([-1.73, 0, -8.039]), s + 8, 8.07);
		fireWatch(b.here([road * 0.36 + 2, 0, -7.92]));
	}
	return shape;
}
