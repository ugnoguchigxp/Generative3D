/** Ways over ditches and up slopes: a bridge on arches whose last bay can be drawn up, one on posts, and steps. */
import { bar, board, type Frame, type P, quad, within } from "../house/pieces";
import { HOME, type Opening, pierced, type Work } from "../landmark/kit";
import type { V } from "../vector";
import type { Span } from "./gates";
import { between, gap } from "./ground";
import type { Look } from "./looks";

/** A slope steeper than this has steps. */
const STEPS = 0.24;
const RISER = 0.17;

/** A frame at the start of a span, looking along it: +z on, +y up. */
function along({ a, b, ya }: Span): { f: Frame; long: number } {
	return {
		f: within(HOME, [a[0], ya, a[1]], Math.atan2(b[0] - a[0], b[1] - a[1])),
		long: gap(a, b),
	};
}
/** Steps down along +z, over a slope of ground made for them. */
function flight(
	{ out }: Work,
	f: Frame,
	long: number,
	fall: number,
	wide: number,
	look: Look,
	wood: boolean,
	from = 0,
) {
	const many = Math.max(1, Math.round(Math.abs(fall) / RISER));
	const tread = (long - from) / many;
	for (let k = 0; k < many; k++) {
		const n = fall > 0 ? k : k + 1;
		const y = -(fall * n) / many;
		board(
			out,
			f,
			[-wide / 2, y - (wood ? 0.1 : 0.34), from + tread * k],
			[wide / 2, y + 0.02, from + tread * (k + 1) + 0.05],
			wood ? look.planks : look.plain,
			{ but: "b" },
		);
	}
}
export function steps(work: Work, span: Span, look: Look, wood: boolean) {
	const { f, long } = along(span);
	const fall = span.ya - span.yb;
	if (Math.abs(fall) / long > STEPS)
		flight(work, f, long, fall, Math.min(span.wide, 3.4), look, wood, 1);
}

export function woodBridge(
	work: Work,
	span: Span,
	ground: (p: P) => number,
	look: Look,
) {
	const { out, detail } = work;
	const { f, long } = along(span);
	const fall = span.ya - span.yb;
	const half = span.wide / 2;
	const y = (z: number) => (-fall * z) / long;
	const { beam, planks } = look;
	const steep = Math.abs(fall) / long > STEPS;
	if (steep) flight(work, f, long, fall, span.wide, look, true);
	else {
		const many = Math.max(1, Math.round(long / (detail > 1 ? 0.32 : 1.2)));
		for (let k = 0; k < many; k++) {
			const [z0, z1] = [(long * k) / many, (long * (k + 1)) / many - 0.02];
			board(out, f, [-half, y(z0) - 0.09, z0], [half, y(z0), z1], planks);
		}
	}
	for (const s of [-1, 1]) {
		bar(
			out,
			f,
			[s * (half - 0.35), y(0) - (steep ? 0.42 : 0.24), 0],
			[s * (half - 0.35), y(long) - (steep ? 0.42 : 0.24), long],
			0.24,
			0.3,
			beam,
		);
		for (const up of [0.55, 1.05])
			bar(
				out,
				f,
				[s * (half - 0.08), y(0) + up, 0],
				[s * (half - 0.08), y(long) + up, long],
				0.09,
				0.11,
				beam,
			);
	}
	const bays = Math.max(1, Math.round(long / 3.4));
	for (let k = 0; k <= bays; k++) {
		const z = (long * k) / bays;
		const at = between(span.a, span.b, k / bays);
		const foot = Math.min(-0.6, ground(at) - span.ya - 0.8);
		for (const s of [-1, 1]) {
			bar(
				out,
				f,
				[s * (half - 0.08), foot, z],
				[s * (half - 0.08), y(z) + 1.12, z],
				0.2,
				0.2,
				beam,
				[0, 0, 1],
			);
		}
		bar(
			out,
			f,
			[-half, y(z) - 0.4, z],
			[half, y(z) - 0.4, z],
			0.22,
			0.22,
			beam,
		);
		if (y(z) - foot > 3)
			for (const s of [-1, 1])
				bar(
					out,
					f,
					[s * (half - 0.1), foot + 0.8, z + 0.02],
					[-s * (half - 0.1), y(z) - 0.6, z + 0.02],
					0.14,
					0.12,
					beam,
					[0, 0, 1],
				);
	}
}
/** Its bay at the gate is of boards, on chains. */
export function stoneBridge(
	work: Work,
	span: Span,
	ground: (p: P) => number,
	look: Look,
	drawn: boolean,
) {
	const { out, detail } = work;
	const { f, long } = along(span);
	const fall = span.ya - span.yb;
	const half = span.wide / 2;
	const y = (z: number) => (-fall * z) / long;
	const steep = Math.abs(fall) / long > STEPS;
	const open = drawn && long > 11 && !steep ? 4.4 : 0;
	const low = Array.from(
		{ length: 13 },
		(_, k) => ground(between(span.a, span.b, k / 12)) - span.ya,
	);
	const deep = Math.min(-2, Math.min(...low) - 1);
	const bays = Math.max(1, Math.round((long - open) / 6.4));
	const each = (long - open) / bays;
	const arches: Opening[] = [];
	for (let k = 0; k < bays; k++) {
		const z = open + each * (k + 0.5);
		const wide = each - 1.7;
		const crown = Math.min(y(z - wide / 2), y(z + wide / 2)) - 0.75;
		if (wide < 1.5 || crown - deep < wide / 2 + 0.4) continue;
		arches.push({
			x: z,
			y: deep,
			wide,
			high: crown - deep - wide / 2,
			head: "round",
			deep: span.wide,
			fill: "none",
			round: { ...look.plain, wide: 0.38, out: 0.07 },
		});
	}
	const outline: P[] = [
		[open, deep],
		[long, deep],
		[long, y(long)],
		[open, y(open)],
	];
	// (On the side to the right of who leaves, x runs from the gate; on the other it runs towards it.)
	const left = within(f, [half, 0, 0], Math.PI / 2);
	const right = within(f, [-half, 0, 0], -Math.PI / 2);
	const flipped = outline.map(([x, h]): P => [-x, h]).reverse();
	pierced(
		work,
		left,
		flipped,
		arches.map((o) => ({ ...o, x: -o.x })),
		look.wall,
	);
	pierced(
		work,
		right,
		outline,
		arches.map((o) => ({ ...o, deep: 0.01 })),
		look.wall,
	);
	for (const z of open ? [open] : [])
		quad(
			out,
			f,
			[
				[half, deep, z],
				[-half, deep, z],
				[-half, y(z), z],
				[half, y(z), z],
			],
			look.wall,
		);
	if (steep) flight(work, f, long, fall, span.wide - 0.9, look, false);
	quad(
		out,
		f,
		[
			[-half, y(long), long],
			[half, y(long), long],
			[half, y(open), open],
			[-half, y(open), open],
		],
		{
			...look.plain,
			stuff: "paving",
			tint: look.wall.tint.map((c) => c * 0.8) as unknown as V,
		},
	);
	const rail = 0.95;
	for (const s of [-1, 1]) {
		const [x0, x1] = s < 0 ? [-half, -half + 0.4] : [half - 0.4, half];
		const at = (x: number, z: number, up: number): V => [x, y(z) + up, z];
		quad(
			out,
			f,
			[
				at(x0, long, rail),
				at(x1, long, rail),
				at(x1, open, rail),
				at(x0, open, rail),
			],
			look.plain,
		);
		for (const [x, p, q] of [
			[x1, long, open],
			[x0, open, long],
		] as const)
			quad(
				out,
				f,
				[at(x, p, 0), at(x, q, 0), at(x, q, rail), at(x, p, rail)],
				look.wall,
			);
		for (const z of [open, long])
			board(
				out,
				f,
				[x0 - 0.08, y(z) - 0.2, z - 0.3],
				[x1 + 0.08, y(z) + rail + 0.35, z + 0.3],
				look.plain,
			);
	}
	if (!open) return;
	const many = detail > 1 ? 15 : 5;
	const wide = half - 0.35;
	for (let k = 0; k < many; k++)
		board(
			out,
			f,
			[-wide, y((open * k) / many) - 0.12, (open * k) / many],
			[wide, y((open * k) / many) + 0.02, (open * (k + 1)) / many - 0.02],
			look.planks,
		);
	for (const s of [-1, 1]) {
		bar(
			out,
			f,
			[s * (wide - 0.2), -0.24, 0],
			[s * (wide - 0.2), y(open) - 0.24, open],
			0.24,
			0.24,
			look.beam,
		);
		bar(
			out,
			f,
			[s * (wide - 0.05), y(open - 0.4) + 0.05, open - 0.4],
			[s * (wide - 0.05), 4.9, 1.25],
			0.05,
			0.05,
			{ stuff: "iron", tint: [0.24, 0.235, 0.23] },
		);
	}
}
