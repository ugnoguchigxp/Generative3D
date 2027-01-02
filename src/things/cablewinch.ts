import { gear } from "../algorithms/gear";
import {
	block,
	line,
	meshOf,
	plate,
	post,
	solid,
	spun,
	swept,
	type Solid,
} from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import {
	bearing,
	hoop,
	laid,
	LYING,
	raisedWords,
	set,
	shaft,
	spoke,
} from "./kit/ironwork";
import { thing } from "./kit/thing";

/** What was made round z lies along x. */
const ALONG = [
	[0, 0, 1],
	[0, 1, 0],
	[-1, 0, 0],
] as const;
/** So many teeth have the large wheel on the drum's shaft, its pinion, the second wheel and the motor's own pinion. */
const [GREAT, SMALL, SECOND, FIRST] = [68, 14, 56, 14] as const;

export const cablewinch = thing({
	means:
		"The great wheel at the head of an incline with an early electric motor beside it: the cable is wound over the wheel, and the motor turns it through two pairs of toothed wheels",
	values: {
		round: {
			means: "how far the great wheel is across",
			usual: 3.66,
			least: 2.4,
			most: 4,
		},
		turns: {
			means: "how many times the cable goes round it",
			usual: 7,
			least: 1,
			most: 9,
			whole: true,
		},
		words: {
			means: "what stands on the motor's plate, in Latin letters",
			usual: "SPRAGUE",
			longest: 24,
		},
		stuff: {
			means: "what the motor's iron is painted like",
			usual: "paint-green",
			of: ["paint-green", "iron", "lacquer-red"],
		},
	},
	make({ round, turns, words, stuff }) {
		const k = round / 3.66;
		const r = round / 2;
		const [drum, rope, great, frame, boxes, timber] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		const [second, secondShaft, motor, coils, wound, ring, brass, plaque] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		const bed = 0.24 * k;
		const axle = r + 0.13 * k + bed;
		const broad = 0.27 * k;

		// The great wheel: a trough for the cable between two rims, on two rows of spokes.
		hoop(drum, [r - 0.11 * k, r - 0.03 * k], [-broad, broad], 64);
		for (const s of [-1, 1])
			hoop(
				drum,
				[r - 0.14 * k, r + 0.075 * k],
				[s * broad - 0.025 * k, s * broad + 0.025 * k],
				64,
				0.006,
			);
		const arm = solid();
		spoke(arm, [0.2 * k, r - 0.09 * k], 0.19 * k, 0.05 * k);
		for (const s of [-1, 1]) {
			const row = solid();
			set(row, arm, 8);
			laid(drum, row, [s * broad * 0.62, 0, 0]);
		}
		shaft(drum, 0.52 * k, [-broad * 1.15, broad * 1.15], 24);
		// (The cable is of steel wire: three centimetres of it.)
		const cable = 0.036 * k;
		const step = Math.min(cable * 1.12, (1.7 * broad) / turns);
		for (let i = 0; i < turns; i++) {
			const x = (i - (turns - 1) / 2) * step;
			const own = solid();
			spun(
				own,
				[
					[r - 0.034 * k, x - cable / 2, 0, -1],
					[r - 0.034 * k + cable * 0.8, x - cable * 0.32, 0.8, -0.6],
					[r - 0.034 * k + cable, x, 1, 0],
					[r - 0.034 * k + cable * 0.8, x + cable * 0.32, 0.8, 0.6],
					[r - 0.034 * k, x + cable / 2, 0, 1],
				],
				64,
			);
			laid(rope, own, [0, 0, 0], LYING);
		}

		const module = (r * 1.62) / GREAT;
		const thick = 0.17 * k;
		const wheel = (
			teeth: number,
			size: number,
			wide: number,
			body: "spokes" | "solid",
		) => {
			const own = solid();
			laid(own, gear({ teeth, module: size, wide, body }), [0, 0, 0], ALONG);
			return own;
		};
		const greatAt = 0.72 * k;
		laid(great, wheel(GREAT, module, thick, "spokes"), [greatAt, 0, 0]);
		const ends = [-0.82 * k, 1.28 * k] as const;
		shaft(great, 0.17 * k, ends, 20);

		// Its pinion is before it and below, on a shaft with the second wheel.
		const far = (module * (GREAT + SMALL)) / 2;
		const drop = Math.asin(Math.min(0.92, (axle - bed - 0.62 * k) / far));
		const low: V = [0, axle - Math.sin(drop) * far, Math.cos(drop) * far];
		const fine = (1.02 * k) / SECOND;
		const secondAt = 1.42 * k;
		// (A tooth of the one is in a gap of the other.)
		const met = (teeth: number, from: number) => {
			const t = (2 * Math.PI) / teeth;
			return (((from / t) % 1) + 1.5) * t;
		};
		const pinion = solid();
		laid(
			pinion,
			wheel(SMALL, module, thick * 1.1, "solid"),
			[greatAt, 0, 0],
			[
				[1, 0, 0],
				[0, Math.cos(met(SMALL, drop)), Math.sin(met(SMALL, drop))],
				[0, -Math.sin(met(SMALL, drop)), Math.cos(met(SMALL, drop))],
			],
		);
		laid(second, pinion, [0, 0, 0]);
		laid(second, wheel(SECOND, fine, 0.1 * k, "spokes"), [secondAt, 0, 0]);
		shaft(secondShaft, 0.11 * k, [0.4 * k, secondAt + 0.13 * k], 16);

		// The motor: an armature between two poles, and a coil on either side of it.
		const own = 0.42 * k;
		const reach = (fine * (SECOND + FIRST)) / 2;
		const mid: V = [2.06 * k, Math.max(low[1], bed + 0.52 * k), low[2] + reach];
		const [a, b] = [mid[0] - own, mid[0] + own];
		const bore = 0.215 * k;
		for (const s of [-1, 1]) {
			const y = (v: number) => mid[1] + s * v * k;
			plate(
				motor,
				[
					[mid[2] - 0.6 * k, y(s > 0 ? 0.6 : 0.5)],
					[mid[2] - 0.6 * k, y(0.31)],
					[mid[2] - 0.21 * k, y(0.31)],
					...Array.from({ length: 9 }, (_, i): [number, number] => {
						const t = Math.PI * (0.86 - (0.72 * i) / 8);
						return [
							mid[2] + Math.cos(t) * bore * 1.07,
							mid[1] + s * Math.sin(t) * bore * 1.07,
						];
					}),
					[mid[2] + 0.21 * k, y(0.31)],
					[mid[2] + 0.6 * k, y(0.31)],
					[mid[2] + 0.6 * k, y(s > 0 ? 0.6 : 0.5)],
				],
				"x",
				[a, b],
				40,
			);
			const at = mid[2] + s * 0.43 * k;
			const coil = solid();
			const many = 11;
			spun(
				coil,
				Array.from(
					{ length: 2 * many + 1 },
					(_, i) =>
						[
							(i % 2 ? 0.158 : 0.148) * k,
							(-0.29 + (0.58 * i) / (2 * many)) * k,
							1,
							0,
						] as const,
				),
				28,
			);
			for (const e of [-1, 1]) {
				const x = mid[0] + e * 0.17 * k;
				laid(coils, coil, [x, mid[1], at]);
				for (const v of [-1, 1])
					post(
						brass,
						[x, mid[1] + v * 0.28 * k, at],
						[x, mid[1] + v * 0.312 * k, at],
						[0.335 * k, 0.335 * k],
						{ sides: 24, bevel: 0.003 },
					);
			}
		}
		// The plate with its maker's name stands on its front.
		const sign: V = [mid[0], mid[1] + 0.47 * k, mid[2] + 0.6 * k];
		block(
			boxes,
			[sign[0] - 0.4 * k, sign[1] - 0.105 * k, sign[2] - 0.01 * k],
			[sign[0] + 0.4 * k, sign[1] + 0.105 * k, sign[2] + 0.018 * k],
			0.004,
		);
		raisedWords(
			plaque,
			words,
			[sign[0], sign[1], sign[2] + 0.018 * k],
			[0.72 * k, 0.135 * k],
			0.01,
		);
		const turning = solid();
		shaft(turning, 0.09 * k, [secondAt - 0.12 * k, b + 0.62 * k], 14);
		const body = solid();
		spun(
			body,
			[
				[0.05 * k, -own * 1.32],
				[0.13 * k, -own * 1.3],
				[bore * 0.94, -own * 1.02],
				[bore * 0.94, own * 1.02],
				[0.14 * k, own * 1.28],
				[0.05 * k, own * 1.3],
			].map(([out, up], i) => {
				const look = [
					[0, -1],
					[0.5, -0.87],
					[0.9, -0.43],
					[0.9, 0.43],
					[0.5, 0.87],
					[0, 1],
				][i]!;
				return [out!, up!, look[0]!, look[1]!] as const;
			}),
			26,
		);
		laid(wound, body, [mid[0], 0, 0], LYING);
		hoop(ring, [0.04 * k, 0.11 * k], [b + 0.14 * k, b + 0.3 * k], 28, 0.004);
		const own1 = met(FIRST, 0);
		laid(
			turning,
			wheel(FIRST, fine, 0.12 * k, "solid"),
			[secondAt, 0, 0],
			[
				[1, 0, 0],
				[0, Math.cos(own1), Math.sin(own1)],
				[0, -Math.sin(own1), Math.cos(own1)],
			],
		);
		for (const s of [-1, 1])
			block(
				brass,
				[b + 0.17 * k, mid[1] - 0.03 * k, mid[2] + s * 0.105 * k],
				[b + 0.27 * k, mid[1] + 0.03 * k, mid[2] + s * 0.27 * k],
				0.004,
			);

		// It all stands on two iron beams that lie on timbers.
		const [back, front] = [-r * 0.78, mid[2] + 0.72 * k];
		for (const x of [-0.62 * k, 1.05 * k])
			block(
				frame,
				[x - 0.12 * k, bed - 0.12 * k, back],
				[x + 0.12 * k, bed, front],
				0.01,
			);
		for (let i = 0; i < 5; i++) {
			const z = back + 0.2 * k + ((front - back - 0.4 * k) * i) / 4;
			block(
				timber,
				[-1 * k, 0, z - 0.13 * k],
				[(i > 2 ? 2.8 : 1.4) * k, bed - 0.115 * k, z + 0.13 * k],
				0.012,
			);
		}
		block(
			frame,
			[a - 0.06 * k, bed - 0.12 * k, mid[2] - 0.62 * k],
			[
				b + 0.62 * k,
				Math.max(bed + 0.004, mid[1] - 0.495 * k),
				mid[2] + 0.62 * k,
			],
			0.01,
		);
		// Two frames like an A carry the great shaft.
		const under = axle - 0.17 * k;
		for (const x of [-0.62 * k, 1.05 * k]) {
			for (const e of [-1, 1])
				plate(
					frame,
					[
						[e * 0.86 * k, bed - 0.005],
						[e * 1.12 * k, bed - 0.005],
						[e * 0.24 * k, under],
						[e * 0.02 * k, under],
					],
					"x",
					[x - 0.055 * k, x + 0.055 * k],
				);
			const beam = bed + (under - bed) * 0.46;
			block(
				frame,
				[x - 0.045 * k, beam - 0.07 * k, -0.62 * k],
				[x + 0.045 * k, beam + 0.07 * k, 0.62 * k],
				0.006,
			);
			block(
				frame,
				[x - 0.13 * k, under - 0.09 * k, -0.33 * k],
				[x + 0.13 * k, under, 0.33 * k],
				0.01,
			);
			bearing(boxes, [x, axle, 0], 0.17 * k, 0.24 * k, 0.17 * k);
		}
		const foot = (x: number, [, y, z]: V, size: number, wide: number) => {
			const down = 0.17 * k;
			if (y - down - bed > 0.02)
				block(
					frame,
					[x - wide * 0.45, bed - 0.05 * k, z - size * 1.5],
					[x + wide * 0.45, y - down + 0.004, z + size * 1.5],
					0.008,
				);
			bearing(boxes, [x, y, z], size, wide, Math.min(down, y - bed));
		};
		block(
			frame,
			[0.36 * k, bed - 0.12 * k, low[2] - 0.3 * k],
			[1.05 * k, bed, low[2] + 0.3 * k],
			0.01,
		);
		foot(0.47 * k, low, 0.115 * k, 0.15 * k);
		foot(1.05 * k, low, 0.115 * k, 0.2 * k);
		foot(b + 0.48 * k, mid, 0.095 * k, 0.16 * k);
		// The brake: a band round one rim, and the long handle that draws it.
		const band: V[] = Array.from({ length: 15 }, (_, i) => {
			const t = Math.PI * (0.2 + (1.05 * i) / 14);
			const out = r + 0.095 * k;
			return [-broad, axle + Math.sin(t) * out, -Math.cos(t) * out];
		});
		swept(boxes, line(band), [0.075 * k, 0.018 * k], {
			up: [1, 0, 0],
			rows: 26,
			sides: 4,
		});
		const hold: V = [-0.95 * k, bed + 0.12 * k, -r * 0.62];
		post(
			boxes,
			hold,
			[hold[0], bed + 1.25 * k, hold[2] - 0.32 * k],
			[0.06 * k, 0.045 * k],
			{ sides: 8 },
		);
		post(
			timber,
			[hold[0], bed + 1.24 * k, hold[2] - 0.317 * k],
			[hold[0], bed + 1.48 * k, hold[2] - 0.385 * k],
			[0.055 * k, 0.045 * k],
			{ sides: 8, bevel: 0.006 },
		);
		block(
			frame,
			[hold[0] - 0.08 * k, bed - 0.12 * k, hold[2] - 0.2 * k],
			[-0.62 * k, bed + 0.16 * k, hold[2] + 0.2 * k],
			0.01,
		);

		const lifted = (it: Solid, by: V) => {
			const up = solid();
			laid(up, it, by);
			return meshOf(up);
		};
		const main: V = [0, axle, 0];
		const [counter, first]: [V, V] = [
			[0, low[1], low[2]],
			[0, mid[1], mid[2]],
		];
		const turnsBy = 2 * Math.PI;
		return {
			parts: [
				{ name: "wheel", stuff: "iron", shape: lifted(drum, main), on: "drum" },
				{
					name: "cable",
					stuff: "tread-steel",
					shape: lifted(rope, main),
					on: "drum",
				},
				{
					name: "great-gear",
					stuff: "pan",
					shape: lifted(great, main),
					on: "drum",
				},
				{
					name: "second-gear",
					stuff: "pan",
					shape: lifted(second, counter),
					on: "second",
				},
				{
					name: "second-shaft",
					stuff: "steel",
					shape: lifted(secondShaft, counter),
					on: "second",
				},
				{
					name: "motor-shaft",
					stuff: "steel",
					shape: lifted(turning, first),
					on: "motor",
				},
				{
					name: "armature",
					stuff: "axle",
					shape: lifted(wound, first),
					on: "motor",
				},
				{
					name: "commutator",
					stuff: "copper",
					shape: lifted(ring, first),
					on: "motor",
				},
				{ name: "motor-iron", stuff, shape: meshOf(motor) },
				{ name: "coils", stuff: "carob-pod", shape: meshOf(coils) },
				{ name: "brass", stuff: "brass", shape: meshOf(brass) },
				{ name: "words", stuff: "gold", shape: meshOf(plaque) },
				{ name: "frame", stuff: "iron", shape: meshOf(frame) },
				{ name: "bearings", stuff: "black-steel", shape: meshOf(boxes) },
				{ name: "timbers", stuff: "bark", shape: meshOf(timber) },
			],
			joints: [
				{ name: "drum", at: main, turns: { about: [1, 0, 0], most: turnsBy } },
				{
					name: "second",
					at: counter,
					turns: { about: [-1, 0, 0], most: turnsBy },
				},
				{
					name: "motor",
					at: first,
					turns: { about: [1, 0, 0], most: turnsBy },
				},
			],
		};
	},
});
