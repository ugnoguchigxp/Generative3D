/** The ways in from outside as one sees them from near by, and digits and signs that say nothing but numbers. */
import type { Mesh } from "../mesh";
import { type Of, toned, type Where, Writer } from "../venue/writer";
import {
	chalk,
	coal,
	deep,
	iron,
	lamp,
	outsideOf,
	pale,
	pane,
	shade,
} from "./looks";
import type { StadiumAsked } from "./values";

/** Which of its seven strokes each digit has: top, two right, bottom, two left, middle. */
const strokes = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
/** A number as a plate has it, each digit of seven strokes; its middle is at x = 0, its foot at y. */
export function digits(
	out: Writer,
	where: Where,
	number: number,
	y: number,
	high: number,
	z: number,
	of: Of,
) {
	const text = String(number);
	const [w, r] = [high * 0.5, high * 0.13];
	const each = w + high * 0.24;
	[...text].forEach((digit, i) => {
		const on = strokes[Number(digit)]!;
		const x = (i - text.length / 2) * each + high * 0.12;
		const half = high / 2;
		const bars = [
			[0, high - r, w, high],
			[w - r, half, w, high],
			[w - r, 0, w, half],
			[0, 0, w, r],
			[0, 0, r, half],
			[0, half, r, high],
			[0, half - r / 2, w, half + r / 2],
		] as const;
		bars.forEach(([a, b, c, d], k) => {
			if (on & (1 << k))
				// (Each a hair further out than the one before: they cross.)
				out.block(
					where,
					[x + a, y + b, z],
					[x + c, y + d, z + 0.03 + k * 0.002],
					of,
					"b",
				);
		});
	});
}

/** One of the gates of a big ground: doors under a roof, a plate over them, and what lets one in at a time. */
export function gateShape(asked: StadiumAsked, near = true): Mesh {
	const out = new Writer();
	const { band, post } = outsideOf(asked);
	const solid: Of = band[0] === "glass" ? pale : band;
	const w = 5;
	// The dark of the hall behind, and a light in it.
	out.box([-w, 0, -0.25], [w, 3.3, 0.02], deep, "db");
	for (const x of [-3, 0, 3])
		out.box([x - 0.9, 2.95, 0.02], [x + 0.9, 3.1, 0.1], lamp, "b");
	for (let i = 0; i <= 4; i++) {
		const x = -w + (i * 2 * w) / 4;
		out.box([x - 0.18, 0, 0], [x + 0.18, 3.3, 0.3], post, "db");
	}
	// Two leaves of glass in each bay, with a bar to push.
	for (let i = 0; i < 4; i++) {
		const x = -w + ((i + 0.5) * 2 * w) / 4;
		for (const s of [-1, 1]) {
			const [a, b] = [x + (s * 1.07 - 1.02) / 2, x + (s * 1.07 + 1.02) / 2];
			out.box([a, 0.02, 0.1], [b, 2.4, 0.14], pane, near ? "db" : "dblrt");
			if (!near) {
				out.box([a, 2.4, 0.08], [b, 2.48, 0.18], iron, "bdlrt");
				continue;
			}
			out.box([a, 2.4, 0.08], [b, 2.48, 0.18], iron, "b");
			out.box([a, 0.02, 0.08], [b, 0.16, 0.18], iron, "db");
			out.box(
				[x + s * 0.1 - 0.02, 0.9, 0.14],
				[x + s * 0.1 + 0.02, 1.5, 0.2],
				iron,
				"b",
			);
		}
	}
	// The roof before them on slim posts, with lamps beneath, and a plate without a name.
	out.box([-w - 0.8, 3.3, 0], [w + 0.8, 3.62, 4.2], chalk, "b");
	out.box(
		[-w - 0.85, 3.26, 4.2],
		[w + 0.85, 3.68, 4.3],
		toned(solid, 0.8),
		"b",
	);
	for (const x of [-3.6, -1.2, 1.2, 3.6])
		out.box([x - 0.5, 3.25, 2], [x + 0.5, 3.3, 2.25], lamp, "t");
	for (const x of [-w - 0.3, w + 0.3])
		out.rod([x, 0, 3.8], [x, 3.3, 3.8], 0.11, iron, near ? 8 : 4, false);
	out.box([-3, 3.95, 0.05], [3, 5.15, 0.3], toned(coal, 1.3), "b");
	out.box([-2.7, 4.2, 0.3], [-1.6, 4.9, 0.34], toned(band, 1.15), "b");
	out.box([-1.3, 4.42, 0.3], [2.6, 4.68, 0.34], chalk, "b");
	// Three-armed bars between low boxes.
	for (let i = 0; i <= 6; i++) {
		const x = -3.9 + i * 1.3;
		out.box(
			[x - 0.14, 0, 2.1],
			[x + 0.14, near ? 0.95 : 1, 3.3],
			iron,
			near ? "d" : "dbt",
		);
		out.box(
			[x - 0.16, 0.95, 2.05],
			[x + 0.16, 1, 3.35],
			coal,
			near ? "" : "db",
		);
		if (i === 6 || !near) continue;
		for (const [y, q] of [
			[0.85, 0.5],
			[0.6, 0.2],
			[0.5, 0.62],
		] as const)
			out.rod(
				[x + 0.14, 0.72, 2.7],
				[x + 0.14 + q, y, 2.7],
				0.022,
				iron,
				5,
				false,
			);
	}
	// Rails that a queue goes along.
	const n = near ? 5 : 3;
	for (const x of [-3.9, -1.3, 1.3, 3.9])
		for (const y of near ? [0.55, 1] : [1])
			out.rod([x, y, 4.8], [x, y, 8.4], 0.025, iron, n, false);
	for (const x of [-3.9, -1.3, 1.3, 3.9])
		for (const z of near ? [4.8, 6.6, 8.4] : [4.8, 8.4])
			out.rod([x, 0, z], [x, 1.02, z], 0.03, iron, n, false);
	for (const s of [-1, 1]) {
		out.box([s * 7 - 0.5, 0, 1.4], [s * 7 + 0.5, 2.3, 1.55], coal, "d");
		out.box(
			[s * 7 - 0.42, 0.5, 1.55],
			[s * 7 + 0.42, 2.15, 1.58],
			["glow", [0.5, 0.56, 0.6]],
			"b",
		);
	}
	return out.mesh();
}
/** A stall in the ways behind the stands: a counter, a lit plate over it, a dark kitchen. It looks along +z. */
export function stallShape(): Mesh {
	const out = new Writer();
	out.box([-2.6, 0, -0.1], [2.6, 2.6, 0], shade, "db");
	out.box([-2.2, 1, 0], [2.2, 1.95, 0.03], deep, "b");
	out.box([-2.3, 0, 0], [2.3, 0.98, 0.5], ["wood", [0.52, 0.42, 0.33]], "db");
	out.box([-2.4, 0.98, 0], [2.4, 1.04, 0.6], chalk, "b");
	out.box([-2.4, 2, 0], [2.4, 2.5, 0.16], ["glow", [0.72, 0.62, 0.45]], "b");
	for (const x of [-1.5, -0.5, 0.5, 1.5])
		out.box(
			[x - 0.35, 1.45, 0.03],
			[x + 0.35, 1.85, 0.05],
			["glow", [0.55, 0.5, 0.42]],
			"b",
		);
	return out.mesh();
}
