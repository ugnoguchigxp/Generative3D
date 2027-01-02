import { block, meshOf, plate, post, solid } from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { hoop, laid, rivets, set, shaft, spoke } from "./kit/ironwork";
import { thing } from "./kit/thing";

/** Its beams are boxes so broad and so high. */
const [BROAD, DEEP] = [0.34, 0.36] as const;
/** Its flanges go so far below the top of the rail, and stand on y = 0. */
const FLANGE = 0.03;

export const boatcart = thing({
	means:
		"A carriage of riveted iron that takes a whole boat out of the water and over a slope on rails, as at the Keage incline in Kyoto: low between two trusses, on eight wheels",
	values: {
		long: {
			means: "how long it is",
			usual: 9.2,
			least: 6,
			most: 12,
		},
		gauge: {
			means: "how far its rails are apart, from middle to middle",
			usual: 2.51,
			least: 2,
			most: 2.8,
		},
		high: {
			means: "how high its trusses are over the rail",
			usual: 2.1,
			least: 1.7,
			most: 2.5,
		},
		stuff: {
			means:
				"what it is painted like: dark iron, or grey as it stands there today",
			usual: "iron",
			of: ["iron", "grey-body"],
		},
	},
	make({ long, gauge, high, stuff }) {
		const [frame, bed, heads] = [solid(), solid(), solid()];
		const webs = solid();
		const wheel = 0.62;
		const axle = wheel / 2 + FLANGE;
		const low = wheel * 0.72 + FLANGE;
		const top = low + DEEP;
		const half = long / 2;
		const out = gauge / 2 + BROAD / 2 + 0.03;
		const bays = Math.round((long - 2) / 1.05);
		const [from, to] = [-half + 1, half - 1];
		const each = (to - from) / bays;
		for (const s of [-1, 1]) {
			const x = s * out;
			const [inner, outer] = [x - BROAD / 2, x + BROAD / 2];
			block(frame, [inner, low, -half], [outer, top, half], 0.008);
			// The top of the beam is a lattice: strips to and fro over a dark hollow.
			const holes = Math.round((long - 0.5) / 0.42);
			for (let i = 0; i < holes; i++) {
				const z = -half + 0.25 + i * ((long - 0.5) / holes);
				const far = (long - 0.5) / holes - 0.05;
				const [near, off] = [inner + 0.045, outer - 0.045];
				const [a, b] = i % 2 ? [near, off] : [off, near];
				plate(
					heads,
					[
						[a, z],
						[a, z + far],
						[b, z + far / 2],
					],
					"y",
					[top - 0.002, top + 0.003],
				);
			}
			const chord = high - 0.05;
			const upper = to - each * 0.55;
			block(
				frame,
				[x - 0.1, chord - 0.05, -upper],
				[x + 0.1, high, upper],
				0.005,
			);
			for (const e of [-1, 1]) {
				const [foot, head] = [e * (to + 0.28), e * upper];
				for (const [from, till] of [
					[x - 0.1, x - 0.06],
					[x + 0.06, x + 0.1],
				] as const)
					plate(
						frame,
						[
							[foot - 0.085, top - 0.01],
							[foot + 0.085, top - 0.01],
							[head + 0.07, high - 0.01],
							[head - 0.07, high - 0.01],
						],
						"x",
						[from, till],
					);
				plate(
					frame,
					[
						[foot - 0.02, top - 0.01],
						[foot + 0.02, top - 0.01],
						[head + 0.02, high - 0.01],
						[head - 0.02, high - 0.01],
					],
					"x",
					[x - 0.07, x + 0.07],
				);
				// A plate riveted over its foot.
				plate(
					frame,
					[
						[foot - 0.17, top - 0.005],
						[foot + 0.17, top - 0.005],
						[foot + 0.1 - e * 0.05, top + 0.2],
						[foot - 0.1 - e * 0.05, top + 0.2],
					],
					"x",
					[x - 0.112, x + 0.112],
				);
			}
			for (let i = 0; i <= bays; i++) {
				const z = -upper + (2 * upper * i) / bays;
				for (const e of [-1, 1])
					block(
						frame,
						[x + e * 0.07 - 0.018, top - 0.01, z - 0.045],
						[x + e * 0.07 + 0.018, chord, z + 0.045],
						0.003,
					);
				// (Each stands on a plate that splays out over the beam.)
				block(
					frame,
					[x - 0.13, top - 0.005, z - 0.11],
					[x + 0.13, top + 0.09, z + 0.11],
					0.006,
				);
				if (i === bays) break;
				const next = z + (2 * upper) / bays;
				for (const [a, b] of [
					[top + 0.06, chord - 0.03],
					[chord - 0.03, top + 0.06],
				] as const)
					post(frame, [x, a, z], [x, b, next], [0.026, 0.026], {
						sides: 5,
						bevel: 0,
					});
				const ring = solid();
				hoop(ring, [0.055, 0.085], [-0.02, 0.02], 14);
				laid(frame, ring, [x, (top + chord) / 2 + 0.015, (z + next) / 2]);
			}
			const places: V[] = [];
			for (const e of [-1, 1])
				for (let k = 0; k < 4; k++)
					places.push([outer, low + 0.05 + k * 0.087, e * (half - 0.05)]);
			rivets(
				frame,
				places.map(([, y, z]) => [s > 0 ? outer : inner, y, z]),
				[s, 0, 0],
			);
		}
		const clear = out - BROAD / 2;
		// What the boat lies on: broad iron beams from side to side, plates over them, and three boards along its bottom.
		const beams = Math.round(long / 0.8);
		for (let i = 0; i <= beams; i++) {
			const z = -half + 0.16 + ((long - 0.32) * i) / beams;
			block(
				frame,
				[-clear - 0.02, low + 0.02, z - 0.11],
				[clear + 0.02, low + 0.13, z + 0.11],
				0.006,
			);
		}
		for (const x of [-0.92, 0.92])
			block(
				frame,
				[x - 0.09, low + 0.125, -half + 0.3],
				[x + 0.09, low + 0.145, half - 0.3],
				0.003,
			);
		for (const s of [-1, 0, 1])
			block(
				bed,
				[s * 0.5 - 0.13, low + 0.125, -half + 0.42],
				[s * 0.5 + 0.13, low + 0.19, half - 0.42],
				0.012,
			);
		const one = solid();
		const [hub, spokes] = [solid(), solid()];
		hoop(one, [wheel / 2 - 0.06, wheel / 2], [-0.06, 0.06], 32, 0.01);
		hoop(one, [wheel / 2 - 0.05, wheel / 2 + FLANGE], [0.06, 0.085], 32);
		spoke(spokes, [0.05, wheel / 2 - 0.05], 0.08, 0.035);
		set(hub, spokes, 6);
		shaft(hub, 0.15, [-0.09, 0.1], 14);
		// Four pairs, two near each end.
		const end = half - 1.5;
		const inner = Math.min(end * 0.62, end - (wheel + 2 * FLANGE + 0.02));
		const axles = [-end, -inner, inner, end];
		const joints = axles.map((z, i) => ({
			name: `axle-${i}`,
			at: [0, axle, z] as V,
			turns: { about: [1, 0, 0] as V, most: 2 * Math.PI },
		}));
		const parts = axles.map((z) => {
			const [rim, web] = [solid(), solid()];
			for (const s of [-1, 1]) {
				const axes = [
					[-s, 0, 0],
					[0, 1, 0],
					[0, 0, -s],
				] as const;
				laid(rim, one, [(s * gauge) / 2, axle, z], axes);
				laid(web, hub, [(s * gauge) / 2, axle, z], axes);
			}
			shaft(web, 0.09, [-gauge / 2, gauge / 2], 12, [axle, z]);
			return [rim, web] as const;
		});
		for (const z of axles)
			for (const s of [-1, 1])
				block(
					webs,
					[s * (gauge / 2 + 0.11), axle - 0.09, z - 0.13],
					[s * (gauge / 2 + 0.23), low + 0.02, z + 0.13],
					0.01,
				);
		return {
			parts: [
				{ name: "frame", stuff, shape: meshOf(frame) },
				{ name: "hollows", stuff: "black-steel", shape: meshOf(heads) },
				{ name: "bed", stuff: "bark", shape: meshOf(bed) },
				{ name: "boxes", stuff: "black-steel", shape: meshOf(webs) },
				...parts.flatMap(([rim, web], i) => [
					{
						name: `rims-${i}`,
						stuff: "steel" as const,
						shape: meshOf(rim),
						on: `axle-${i}`,
					},
					{
						name: `webs-${i}`,
						stuff,
						shape: meshOf(web),
						on: `axle-${i}`,
					},
				]),
			],
			joints,
			spots: {
				keel: { at: [0, low + 0.19, 0], wide: 0.22, deep: long - 1 },
			},
		};
	},
});
