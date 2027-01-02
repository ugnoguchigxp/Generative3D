/** Tail lamps let into the skin: red ground, what shines before it, and a clear red cover as the skin was there. */
import type { Solid } from "../solid";
import { length, mix, sub } from "../vector";
import { K, type Hull } from "./body";
import type { Frame } from "./frame";
import {
	ellipse,
	rounded,
	sight,
	type P,
	type Ring,
	type Sight,
} from "./inlay";
import { both, type Add, type Find } from "./kit";
import { from, rimmed, seenAt, spread, type Open } from "./lamps";
import { bar, box, type On } from "./panels";

/** What a lamp is covered with, and what is seen behind that. */
type Glass = "ruby" | "amber" | "lens";
const grounds = { ruby: "red", amber: "bowl", lens: "bowl" } as const;

/** Lets a lamp into the skin, and one on the other side if it is not in the middle; `on`: the joint that it hangs on. */
function letIn(
	open: Open,
	put1: Add,
	s: Sight,
	ring: Ring,
	glass: Glass,
	{
		deep = 0.03,
		on,
		called = "",
	}: { deep?: number; on?: string; called?: string } = {},
) {
	const pair = Math.abs(s.at[0]) > 1e-6;
	const o = open(s, [ring], pair);
	const own = (piece: Solid) => (pair ? both(piece) : piece);
	const name = `tail ${glass}${called}`;
	put1(`${name} ground`, grounds[glass], own(o.ground(deep)), on);
	put1(`${name} edge`, "trim", own(o.edge(deep)), on);
	put1(name, glass, own(o.cover(0.002, 0.001)), on);
	return o;
}
/** Shares of a stretch of the skin, as an outline seen from there. */
const four = (
	on: On,
	s: Sight,
	places: readonly (readonly [number, number])[],
) => places.map(([a, b]) => seenAt(s, on(a, b).at)) as unknown as [P, P, P, P];
/** An upright lamp with a line of light round three of its sides. */
export function uprightLamp(open: Open, put1: Add, on: On, soft: number) {
	const s = sight(on(0.4, 0.5).at, 158);
	const ring = four(on, s, [
		[0.04, 0.06],
		[0.9, 0.12],
		[0.72, 0.94],
		[0.04, 0.94],
	]);
	const o = letIn(open, put1, s, rounded(ring, soft), "ruby");
	const glow = box();
	bar(
		glow,
		o.on,
		from(spread(ring), [
			[0.86, 0.12],
			[0.18, 0.1],
			[0.18, 0.9],
			[0.84, 0.9],
		]),
		0.016,
		0.012,
		0.01,
		4,
	);
	put1("tail light", "ember", both(glow));
}

export function tailLamps(
	f: Frame,
	h: Hull,
	find: Find,
	open: Open,
	put1: Add,
	last: number,
) {
	const { v } = f;
	const start = h.columns.some((c) => c.name === "tail")
		? h.at("tail")
		: last - 1;
	const glow = box();
	const lamp = (s: Sight, ring: Ring, glass: Glass, deep = 0.03) =>
		letIn(open, put1, s, ring, glass, { deep });
	const soft = mix(0.008, 0.035, v.round);

	if (v.tail === "rings") {
		const across = find("wall", [last, 3], [h.count - 1, 3]);
		const [ring, inner] = [box(), box()];
		for (const [t, most] of [
			[0.19, 0.094],
			[0.52, 0.08],
		] as const) {
			const { at, look } = across(t, 0.5);
			// (Within its row: over it the lid begins.)
			const tall = length(sub(across(t, 1).at, across(t, 0).at));
			const far = Math.min(most, Math.max(0.045, tall * 0.48));
			const s = sight(at, 180 - Math.atan2(look[0], -look[2]) * 57.3, 8);
			const o = letIn(open, put1, s, ellipse(far, far, 24), "ruby", {
				deep: 0.045,
				called: ` ${t}`,
			});
			rimmed(ring, o, ellipse(far, far, 24), 0.02, 0.016, -0.005);
			rimmed(inner, o, ellipse(far * 0.72, far * 0.72, 20), 0.02, 0.012, 0.014);
			rimmed(ring, o, ellipse(far * 0.3, far * 0.3, 12), 0.016, 0.014, 0.012);
		}
		put1("tail rings", "gloss", both(ring));
		put1("tail light", "ember", both(inner));
		return;
	}
	if (v.tail === "band") {
		// A thin one, from corner to corner
		const across = find("wall", [last, 3], [h.count - 1, 3]);
		const { at } = across(1, 0.62);
		const s = sight([0, at[1], at[2]], 180);
		const w = find("wall", [start, 3], [start, 3])(0.75, 0.6).at[0];
		const tall = Math.abs(across(1, 0).at[1] - across(1, 1).at[1]);
		const t = Math.min(0.03, tall * 0.18);
		const half: P[] = [
			[w, -t * 0.7],
			[w * 0.985, t * 1.1],
			[w * 0.6, t],
		];
		const low: P[] = [[w * 0.6, -t]];
		const o = lamp(
			s,
			[
				...low,
				...half,
				...half.toReversed().map(([x, y]): P => [-x, y]),
				...low.map(([x, y]): P => [-x, y]),
			],
			"ruby",
			0.025,
		);
		bar(
			glow,
			o.on,
			[
				[-w * 0.95, 0],
				[w * 0.95, 0],
			],
			t * 0.7,
			0.01,
			0.012,
			24,
		);
		put1("tail light", "ember", glow);
		return;
	}
	if (v.tail === "post") {
		// From the bumper up beside the window
		const [foot, top] = [
			find("wall", [last, 3], [last, 3])(0.5, 0.1).at,
			find("cabin", [-K, 1], [-K, 1])(0.5, 0.78).at,
		];
		const s = sight(
			[(foot[0] + top[0]) / 2, (foot[1] + top[1]) / 2, (foot[2] + top[2]) / 2],
			156,
		);
		const tall = (top[1] - foot[1]) / 2;
		const w = Math.min(0.075, f.half * 0.09);
		const x = f.half * 0.035;
		const ring4: [P, P, P, P] = [
			[x - w, -tall],
			[x + w * 1.25, -tall],
			[x + w * 0.9, tall],
			[x - w * 0.62, tall],
		];
		const o = lamp(s, rounded(ring4, 0.02), "ruby", 0.03);
		const at = spread(ring4);
		bar(
			glow,
			o.on,
			from(at, [
				[0.24, 0.05],
				[0.24, 0.95],
			]),
			0.018,
			0.012,
			0.01,
			12,
		);
		bar(
			glow,
			o.on,
			from(at, [
				[0.76, 0.3],
				[0.76, 0.95],
			]),
			0.018,
			0.012,
			0.01,
			9,
		);
		const pale = box();
		bar(
			pale,
			o.on,
			from(at, [
				[0.62, 0.06],
				[0.62, 0.22],
			]),
			0.05,
			0.012,
			0.008,
			3,
		);
		put1("tail pale", "alu", both(pale));
	} else if (v.tail === "wide") {
		// Of three colours, one beside another, up to what holds the plate
		const on = find("wall", [start, 3], [last + 1, 3]);
		const s = sight(on(0.55, 0.5).at, 164);
		for (const [a, b, glass] of [
			[0.03, 0.42, "ruby"],
			[0.44, 0.68, "amber"],
			[0.7, 0.97, "lens"],
		] as const) {
			const ring = four(on, s, [
				[a, 0.1],
				[b, 0.1],
				[b, 0.9],
				[a, 0.9],
			]);
			const o = lamp(s, ring, glass, 0.028);
			const at = spread(ring);
			// (Ribs across the glass, as it was then.)
			const ribs = box();
			for (const v1 of [0.25, 0.5, 0.75])
				bar(
					ribs,
					o.on,
					from(at, [
						[0.02, v1],
						[0.98, v1],
					]),
					0.007,
					0.012,
					0.006,
					3,
				);
			put1(`tail ribs ${glass}`, grounds[glass], both(ribs));
		}
	} else if (v.tail === "tall") {
		const on = find("wall", [last, 3], [last, 4]);
		const old = v.clad === "bumpers";
		const s = sight(on(0.4, 0.5).at, 180);
		const [u0, u1] = [0.1, 0.72];
		if (old)
			// Of three colours, one over another
			for (const [a, b, glass] of [
				[0.06, 0.32, "lens"],
				[0.35, 0.6, "amber"],
				[0.63, 0.94, "ruby"],
			] as const)
				lamp(
					s,
					rounded(
						four(on, s, [
							[u0, a],
							[u1, a],
							[u1, b],
							[u0, b],
						]),
						0.01,
					),
					glass,
				);
		else uprightLamp(open, put1, on, soft);
	} else {
		const on = find("wall", [start, 3], [last, 3]);
		const s = sight(on(0.5, 0.5).at, 146);
		const ring = four(on, s, [
			[0.08, 0.3],
			[0.98, 0.08],
			[0.98, 0.94],
			[0.04, 0.94],
		]);
		const o = lamp(s, rounded(ring, soft), "ruby");
		const at = spread(ring);
		bar(
			glow,
			o.on,
			from(at, [
				[0.93, 0.18],
				[0.93, 0.8],
				[0.12, 0.84],
			]),
			0.016,
			0.012,
			0.01,
			6,
		);
		const pale = box();
		bar(
			pale,
			o.on,
			from(at, [
				[0.62, 0.36],
				[0.86, 0.32],
			]),
			0.03,
			0.012,
			0.008,
			2,
		);
		put1("tail pale", "alu", both(pale));
	}
	put1("tail light", "ember", both(glow));
}
