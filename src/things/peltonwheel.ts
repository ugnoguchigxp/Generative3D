import { net } from "../algorithms/boat/hull";
import {
	block,
	curve,
	line,
	meshOf,
	post,
	solid,
	spun,
	swept,
	type Solid,
} from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { bearing, hoop, laid, rivets, set, shaft, spoke } from "./kit/ironwork";
import { thing } from "./kit/thing";

/** One double cup, upright at its wheel's top: hollow toward +z, with a sharp edge down its middle that parts the water. */
function cup(out: Solid, far: number, wide: number, high: number) {
	const deep = wide * 0.34;
	const [across, up] = [12, 6];
	const at = (u: number, v: number, thick: number): V => {
		const s = Math.abs(u);
		const bowl = Math.sin(Math.PI * Math.min(1, s) ** 0.9) ** 0.75;
		const lip = Math.max(0, 1 - Math.abs(2 * v - 1) ** 3.2) ** 0.62;
		// Each half is a rounded bowl: lower at its outer corners, and notched where the two meet.
		const tall = 1 - 0.46 * Math.max(0, s - 0.35) ** 2 * 2.2;
		const notch = 0.13 * (1 - s) ** 2;
		const y =
			v < 0.5
				? v * tall + 0.5 * (1 - tall)
				: v * tall + 0.5 * (1 - tall) - notch * (2 * v - 1);
		return [
			(u * wide) / 2,
			far + (y - 0.44) * high,
			-(deep * bowl * lip + thick * (0.4 + 0.6 * lip)),
		];
	};
	const rows = (thick: number) =>
		Array.from({ length: across + 1 }, (_, i) =>
			Array.from({ length: up + 1 }, (_, k) =>
				at((2 * i) / across - 1, k / up, thick),
			),
		);
	const wall = 0.022;
	const [inner, outer] = [rows(0), rows(wall)];
	net(out, inner, 1);
	net(out, outer, -1);
	// The lip all round it.
	const round = (own: V[][]) => [
		...own.map((row) => row[0]!),
		...own.at(-1)!.slice(1),
		...own
			.map((row) => row.at(-1)!)
			.toReversed()
			.slice(1),
		...own[0]!.toReversed().slice(1),
	];
	net(out, [round(inner), round(outer)], 1);
	// Its foot, bolted to the rim.
	block(
		out,
		[-wide * 0.17, far - high * 0.74, -deep * 0.62],
		[wide * 0.17, far - high * 0.3, -deep * 0.12],
		0.008,
	);
}

export const peltonwheel = thing({
	means:
		"A Pelton water wheel of about 1890 in its open frame, as the first power station at Keage had them: a jet from a nozzle strikes double cups round its rim, and a broad pulley beside it takes a belt",
	values: {
		wide: {
			means: "how far it is across to the middle of its cups",
			usual: 2.4,
			least: 1.2,
			most: 3,
		},
		cups: {
			means: "how many cups it has",
			usual: 22,
			least: 16,
			most: 26,
			whole: true,
		},
		frame: {
			means: "what its frame is of",
			usual: "grey-body",
			of: ["grey-body", "zinc", "walnut"],
		},
	},
	make({ wide, cups, frame: stuff }) {
		const far = wide / 2;
		const k = wide / 2.4;
		const [cast, cupped, bright, belt] = [solid(), solid(), solid(), solid()];
		const [frame, boxes, pipe] = [solid(), solid(), solid()];
		const size = 0.33 * k;
		const axle = far + size * 0.62 + 0.12 * k;
		const pulley = 0.72 * k;
		// (Everything that turns is made round the shaft, and lifted.)
		const near = far - size * 0.42;
		hoop(cast, [near - 0.09 * k, near], [-0.075 * k, 0.075 * k], 56, 0.008);
		hoop(cast, [near - 0.17 * k, near - 0.08 * k], [-0.025 * k, 0.025 * k], 56);
		const arm = solid();
		spoke(arm, [0.16 * k, near - 0.12 * k], 0.17 * k, 0.055 * k);
		set(cast, arm, 8);
		hoop(cast, [0.05 * k, 0.21 * k], [-0.1 * k, 0.1 * k], 28, 0.02);
		const one = solid();
		cup(one, far, 0.4 * k, size);
		set(cupped, one, cups);
		const bolts: V[] = [];
		for (const s of [-1, 1]) bolts.push([s * 0.05 * k, near - 0.03 * k, 0]);
		const heads = solid();
		rivets(heads, bolts, [0, 0, 1], 0.03 * k);
		// The pulley: a thin broad hoop on two rows of bent spokes.
		const rim = far * 0.94;
		hoop(
			belt,
			[rim - 0.022 * k, rim],
			[pulley - 0.27 * k, pulley + 0.27 * k],
			64,
		);
		const bent = solid();
		for (const x of [pulley - 0.13 * k, pulley + 0.13 * k])
			swept(
				bent,
				line([
					[x, 0.08 * k, 0],
					[x, rim * 0.34, 0.13 * k],
					[x, rim * 0.66, -0.1 * k],
					[x, rim - 0.015 * k, 0.02 * k],
				]),
				[0.045 * k, 0.085 * k],
				{ up: [1, 0, 0], rows: 9, sides: 6 },
			);
		set(cast, bent, 6);
		shaft(cast, 0.3 * k, [pulley - 0.24 * k, pulley + 0.24 * k], 20);
		const ends = [-0.95 * k, 1.32 * k] as const;
		shaft(bright, 0.12 * k, [ends[0], ends[1]], 20);

		// Two beams on legs, with the wheel hanging between them.
		const beam = 0.27 * k;
		const [left, right] = [-0.62 * k, 1.16 * k];
		const reach = far + 0.42 * k;
		const high = axle - 0.16 * k;
		for (const x of [left, right]) {
			block(
				frame,
				[x - beam / 2, high - 0.3 * k, -reach],
				[x + beam / 2, high, reach],
				0.012,
			);
			for (const z of [-reach + 0.2 * k, 0, reach - 0.2 * k])
				block(
					frame,
					[x - beam * 0.4, 0, z - 0.13 * k],
					[x + beam * 0.4, high - 0.29 * k, z + 0.13 * k],
					0.01,
				);
			block(
				frame,
				[x - beam * 0.55, 0, -reach],
				[x + beam * 0.55, 0.1 * k, reach],
				0.01,
			);
			bearing(boxes, [x, axle, 0], 0.13 * k, 0.26 * k, 0.16 * k);
		}
		for (const e of [-1, 1])
			block(
				frame,
				[left, high - 0.28 * k, e * (reach - 0.12 * k) - 0.11 * k],
				[right, high - 0.02 * k, e * (reach - 0.12 * k) + 0.11 * k],
				0.012,
			);
		// The water comes in from behind, through a nozzle that points at the lowest cups.
		const jet = axle - far;
		const thick = 0.36 * k;
		const mouth = -0.55 * k;
		const back = -reach - 0.75 * k;
		const water = Math.max(jet, thick / 2 + 0.03);
		post(pipe, [0, water, back], [0, water, mouth - 0.62 * k], [thick, thick], {
			sides: 24,
			bevel: 0.004,
		});
		for (const z of [back + 0.06, mouth - 0.66 * k])
			post(
				pipe,
				[0, water, z - 0.03 * k],
				[0, water, z + 0.03 * k],
				[thick * 1.45, thick * 1.45],
				{ sides: 24, bevel: 0.006 },
			);
		const cone = solid();
		spun(
			cone,
			curve(
				[
					[thick * 0.5, 0],
					[thick * 0.46, 0.16 * k],
					[thick * 0.27, 0.42 * k],
					[thick * 0.2, 0.62 * k],
					[thick * 0.12, 0.62 * k],
					[thick * 0.11, 0.5 * k],
				],
				14,
			),
			24,
		);
		laid(
			pipe,
			cone,
			[0, water, mouth - 0.62 * k],
			[
				[1, 0, 0],
				[0, 0, 1],
				[0, -1, 0],
			],
		);
		const lifted = (own: Solid) => {
			const up = solid();
			laid(up, own, [0, axle, 0]);
			return meshOf(up);
		};
		return {
			parts: [
				{ name: "wheel", stuff: "iron", shape: lifted(cast), on: "shaft" },
				{ name: "cups", stuff: "iron", shape: lifted(cupped), on: "shaft" },
				{ name: "bolts", stuff: "steel", shape: lifted(heads), on: "shaft" },
				{ name: "pulley", stuff: "pan", shape: lifted(belt), on: "shaft" },
				{ name: "axle", stuff: "steel", shape: lifted(bright), on: "shaft" },
				{ name: "frame", stuff, shape: meshOf(frame) },
				{ name: "bearings", stuff: "black-steel", shape: meshOf(boxes) },
				{ name: "pipe", stuff: "iron", shape: meshOf(pipe) },
			],
			joints: [
				{
					name: "shaft",
					at: [0, axle, 0],
					// (Its lowest cups go the way the water does.)
					turns: { about: [-1, 0, 0], most: 2 * Math.PI },
				},
			],
			pours: { at: [0, water + thick * 0.16, mouth], way: [0, 0, 1] },
		};
	},
});
