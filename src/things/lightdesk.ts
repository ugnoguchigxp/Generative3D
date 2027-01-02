import { block, type Flat, meshOf, plate, solid } from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { alike, thing } from "./kit/thing";

const WALL = 0.014;
const FRAME = 0.022;
const LIP = 0.006;

export const lightdesk = thing({
	means:
		"A slanting box with a window of white glass that is lit from below: one lays photographs on glass or film upon it, to look at them and to compare them",
	values: {
		wide: { means: "how wide it is", usual: 0.62, least: 0.3, most: 1.2 },
		deep: {
			means: "how far it goes from front to back",
			usual: 0.42,
			least: 0.25,
			most: 0.8,
		},
		high: {
			means: "how high its back is",
			usual: 0.2,
			least: 0.06,
			most: 0.5,
		},
		slant: {
			means:
				"how far it slants towards whoever sits before it: 0 flat, 1 as steep as it goes",
			usual: 0.7,
			least: 0,
			most: 1,
		},
		lit: {
			means: "whether its light is on",
			usual: "on",
			of: ["on", "off"],
		},
		stuff: {
			means: "what it is of",
			usual: "oak",
			of: ["oak", "walnut", "beech", "black-steel", "white-metal"],
		},
	},
	make({ wide, deep, high: all, slant, lit, stuff }) {
		const [box, glass, stop] = [solid(), solid(), solid()];
		const [x, z] = [wide / 2, deep / 2];
		// (A lip stands over its back, and one over its front.)
		const high = all - LIP;
		const front = high - slant * Math.min(high - 0.045, deep * 0.62);
		const top = (at: number) => front + ((high - front) * (z - at)) / deep;
		const side: Flat[] = [
			[-z, 0],
			[z, 0],
			[z, front],
			[-z, high],
		];
		for (const s of [-1, 1])
			plate(box, side, "x", s < 0 ? [-x, WALL - x] : [x - WALL, x]);
		block(box, [WALL - x, 0, -z], [x - WALL, top(WALL - z), WALL - z], 0, [
			"-x",
			"+x",
		]);
		block(box, [WALL - x, 0, z - WALL], [x - WALL, front, z], 0, ["-x", "+x"]);
		/** A strip on the slant, from one place of its depth to another, so far under it and over it. */
		const strip = (
			out: typeof box,
			[a, b]: Flat,
			[left, right]: Flat,
			[under, over]: Flat,
		) =>
			plate(
				out,
				[
					[a, top(a) + under],
					[b, top(b) + under],
					[b, top(b) + over],
					[a, top(a) + over],
				],
				"x",
				[left, right],
			);
		const [l, r] = [WALL - x, x - WALL];
		strip(box, [WALL - z, WALL - z + FRAME], [l, r], [-0.012, 0]);
		strip(box, [z - WALL - FRAME, z - WALL], [l, r], [-0.012, 0]);
		const [a, b] = [WALL - z + FRAME, z - WALL - FRAME];
		strip(box, [a, b], [l, l + FRAME], [-0.012, 0]);
		strip(box, [a, b], [r - FRAME, r], [-0.012, 0]);
		strip(glass, [a, b], [l + FRAME, r - FRAME], [-0.008, -0.0025]);
		// (What lies on it does not slide off.)
		strip(stop, [z - 0.016, z - 0.008], [l, r], [-0.002, 0]);
		const way = [0, deep, high - front] as const;
		const long = Math.hypot(way[1], way[2]);
		const look: V = [0, way[1] / long, way[2] / long];
		for (let i = 0; i < stop.position.length; i += 3)
			if (stop.position[i + 1]! > top(stop.position[i + 2]!) - 0.001)
				for (let k = 0; k < 3; k++) stop.position[i + k]! += look[k]! * LIP;
		block(stop, [l, high - 0.004, -z], [r, all, 0.008 - z], 0.001);
		return {
			parts: [
				{ name: "box", stuff, shape: meshOf(box) },
				{
					name: "glass",
					stuff: lit === "on" ? "lit-white" : "opal",
					shape: meshOf(glass),
				},
				{ name: "stop", stuff: "brass", shape: meshOf(stop) },
			],
			grips: {
				both: alike({ palm: [x, front * 0.5, 0], into: [-1, 0, 0] }),
			},
		};
	},
});
