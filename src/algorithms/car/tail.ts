/** What its tail has: a plate, the ends of its exhaust, and what holds it down or hangs on it; its lamps are in ./tail-lamps. */
import { block, line, spun, swept } from "../solid";
import { mix, type V } from "../vector";
import { K, type Hull } from "./body";
import { standing, type Frame } from "./frame";
import { rounded, sight, type P } from "./inlay";
import { both, type Add, type Find } from "./kit";
import type { Open } from "./lamps";
import { bar, box, set } from "./panels";
import { tailLamps } from "./tail-lamps";
import { wheeled } from "./wheels";

export function tailOn(
	f: Frame,
	h: Hull,
	find: Find,
	open: Open,
	put1: Add,
	last: number,
) {
	const { v } = f;
	const [plate, holder] = [box(), box()];
	const spare = v.spare === "wheel";
	const onBody = spare || v.tail === "wide";
	const l =
		v.tail === "wide"
			? 3
			: spare || f.boot || ["band", "rings"].includes(v.tail)
				? 2
				: 3;
	// (Beside a spare wheel, on the bumper.)
	const share = spare ? 0.55 : 0;
	const on = find("wall", [last, l], [h.count - 1, l]);
	const { at } = on(1 - share, 0.5);
	const aside = spare ? -at[0] : 0;
	const out = v.bumper !== "one" && l < 3 ? standing[v.bumper] + 0.01 : 0;
	block(
		plate,
		[aside - 0.165, at[1] - 0.08, at[2] - 0.012 - out],
		[aside + 0.165, at[1] + 0.08, at[2] + 0.03],
		0.004,
	);
	block(
		holder,
		[aside - 0.175, at[1] - 0.09, at[2] - 0.007 - out],
		[aside + 0.175, at[1] + 0.09, at[2] + 0.03],
		0.004,
	);
	const joint = onBody || l < 3 ? undefined : "lid";
	put1("plate rear", "plate", plate, joint);
	put1("plate rear holder", "trim", holder, joint);
	tailLamps(f, h, find, open, put1, last);

	if (v.pipes !== "none") {
		const under = find("wall", [last, 1], [h.count - 1, 1]);
		// A dark opening low in the bumper, with fins in it, and the pipes on either side of those
		const [low, high] = [under(1, 0).at[1] - 0.02, under(1, 0.8).at[1]];
		const w = under(0.1, 0.5).at[0];
		const tall = high - low;
		const s = sight([0, (low + high) / 2, f.zr], 180);
		const half: P[] = [
			[w * 0.94, -tall / 2],
			[w * 0.86, tall / 2],
		];
		const o = open(
			s,
			[
				rounded(
					[...half, ...half.toReversed().map(([x, y]): P => [-x, y])],
					0.02,
				),
			],
			false,
		);
		put1("diffuser", "trim", o.ground(0.05));
		put1("diffuser edge", "trim", o.edge(0.05));
		const fins = box();
		for (const t of [-0.24, -0.08, 0.08, 0.24])
			bar(
				fins,
				o.on,
				[
					[w * t, -tall * 0.48],
					[w * t, tall * 0.46],
				],
				0.012,
				0.05,
				0.004,
				3,
			);
		put1("fins", "gloss", fins);
		const [ends, dark] = [box(), box()];
		const four = v.pipes === "four";
		for (const t of four ? [0.52, 0.76] : [0.62]) {
			const { at } = o.on(w * t, 0, -0.004);
			const far = Math.min(four ? 0.05 : 0.046, tall * 0.4);
			const [pipe, hole] = [box(), box()];
			spun(
				pipe,
				(
					[
						[far * 0.8, 0, -1, 0],
						[far * 0.8, 0.028, -1, 0],
						[far * 0.95, 0.03, 0, 1],
						[far, 0.025, 1, 0],
						[far, -0.1, 1, 0],
					] as [number, number, number, number][]
				).toReversed(),
				20,
			);
			spun(
				hole,
				[
					[far * 0.86, 0.01, 0, 1],
					[0, 0.01, 0, 1],
				],
				20,
			);
			for (const [to, piece] of [
				[ends, pipe],
				[dark, hole],
			] as const)
				set(to, piece, at, [0, 0, -1], [0, 1, 0]);
		}
		put1("pipes", "chrome", both(ends));
		put1("pipe holes", "dark", both(dark));
	}
	if (v.wing !== "none") winged(f, h, find, put1);
	if (spare) {
		const w = wheeled(v.wheel, f.wheel * 0.98, 0.2, 0.6, false, f.far);
		const y = Math.min(
			f.high - f.wheel - 0.25,
			Math.max(f.belt - 0.08, f.clear + f.wheel + 0.2),
		);
		for (const [kind, stuff] of [
			["tyre", "rubber"],
			["rim", v.wheel === "steel" ? "steel" : "alu"],
			["dark", "dark"],
		] as const) {
			const piece = box();
			set(piece, w[kind], [0.1, y, f.zr - 0.12], [0, 0, -1], [0, 1, 0]);
			put1(`spare ${kind}`, stuff, piece, "lid");
		}
	}
}

/** What holds its tail down: a lip along the edge, or a wing that stands over it on two feet and bends down at its ends. */
function winged(f: Frame, h: Hull, find: Find, put1: Add) {
	const wing = box();
	const D = h.at("D");
	const big = f.v.wing === "wing";
	// Along the rear edge of what is there: the lid, or the roof if that ends at the tail.
	const on = f.boot
		? find("lid", [0, 0], [0, K - 1])
		: find("roof", [0, D - h.at("A") - 1], [K - 1, D - h.at("A") - 1]);
	const edge = (s: number) =>
		(f.boot ? on(0.12, Math.abs(s)) : on(Math.abs(s), 0.98)).at;
	const up = edge(0)[1] + 0.135;
	const places = [-0.88, -0.8, -0.6, -0.3, 0, 0.3, 0.6, 0.8, 0.88].map(
		(s): V => {
			const [x, y, z] = edge(s);
			const end = Math.abs(s) > 0.85;
			return [
				Math.sign(s) * x,
				big ? up - (end ? 0.045 : 0) : y + 0.016,
				z + (big || f.boot ? 0.02 : -0.05),
			];
		},
	);
	swept(
		wing,
		line(places),
		[
			(t) =>
				(big ? 0.032 : 0.045) *
				mix(0.45, 1, Math.min(1, Math.min(t, 1 - t) * 8)),
			big ? 0.23 : f.boot ? 0.09 : 0.2,
		],
		{ rows: 18, sides: 12 },
	);
	const on1 = f.boot ? "lid" : undefined;
	if (big) {
		const feet = box();
		for (const s of [1, -1]) {
			const [x, y, z] = edge(0.66);
			block(
				feet,
				[s * x - 0.008, y - 0.02, z - 0.04],
				[s * x + 0.008, up, z + 0.09],
				0.005,
			);
		}
		put1("wing feet", "gloss", feet, on1);
	}
	put1("wing", "paint", wing, on1);
}
