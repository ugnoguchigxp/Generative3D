import { offLine, onSide } from "../../castle/ground";
import { free } from "./fixtures";
import { atDistance, landingLevel, riser, tread } from "./profile";
import type { Access, Flight, Plan } from "./types";

const width = 2.4;
function stairs(p: Plan, i: number, t: number, top: number) {
	const w = p.sections[i]!;
	const start = p.crest;
	// Count down from the landing until the last riser meets the actual land.
	let to = start,
		lowest = -Infinity;
	const steps: Flight[] = [];
	for (let j = 0; j <= 180; j++) {
		const from = to;
		to += j % 12 === 0 ? 1.25 : tread;
		const at = onSide(w, t, -to);
		if (
			p.sections.some(
				(s) => s !== w && offLine(at, s.a, s.b) < p.foot + width / 2,
			)
		)
			return;
		const floor = p.ground(...at);
		let base = floor;
		for (const d of [-width / 2, 0, width / 2]) {
			const point = onSide(w, t + d, -to);
			const h = p.ground(...point);
			if (h <= p.water || p.blocked(...point)) return;
			base = Math.min(base, h);
			if (j >= 2 && to > p.foot + 1) lowest = Math.max(lowest, (h - top) / j);
		}
		steps.push({ from, to, level: top, base: base - 0.35 });
		if (j > 1 && top - (j + 1) * riser <= floor) {
			const drop = (top - floor) / (j + 1);
			if (drop < 0.1 || lowest > -drop + 0.015) return;
			for (const [n, s] of steps.entries()) s.level = top - n * drop;
			return steps;
		}
	}
}

export function entrance(p: Plan) {
	if (!(p.options.walk ?? p.closed) || p.access.length) return;
	const choices = p.sections.flatMap((w, i) =>
		free(p, i)
			.filter((run) => run.to - run.from >= width + 2)
			.flatMap(({ from, to }) =>
				[0.5, 0.25, 0.75].map((u) => {
					const t = from + (to - from) * u;
					const [x, z] = onSide(w, t);
					const h = p.ground(x, z);
					const slope = Math.abs(h - p.ground(...onSide(w, t, -p.height * 2)));
					return { i, t, h, cost: slope + 1 / (to - from) };
				}),
			),
	);
	for (const { i, t, h } of choices.sort((a, b) => a.cost - b.cost)) {
		const w = p.sections[i]!;
		const stair: Access = {
			section: i,
			along: t,
			at: onSide(w, t),
			turn: Math.atan2(...w.out),
			width,
			flights: [],
		};
		const flights = stairs(p, i, t, h + p.height);
		if (!flights) continue;
		const final =
			p.options.style === "great-wall"
				? stairs(p, i, t, landingLevel(p, stair))
				: flights;
		if (final) {
			stair.flights = final;
			p.access.push(stair);
			return;
		}
	}
	p.faults.push({
		section: 0,
		at: p.points[0]!,
		reason: "no clear stair approach",
	});
}

export function checkWalk(p: Plan) {
	for (const a of p.access) {
		const w = p.sections[a.section]!;
		const level = atDistance(w, a.along)!.low;
		const steps = stairs(p, a.section, a.along, level);
		if (steps) a.flights = steps;
		else
			p.faults.push({
				section: a.section,
				at: a.at,
				reason: "stair does not reach walk",
			});
	}
	for (const [i, w] of p.sections.entries()) {
		let prev = i || p.closed ? p.sections.at(i - 1)!.spans.at(-1) : undefined;
		for (const s of w.spans) {
			if (prev && Math.abs(prev.high - s.low) > riser + 1e-6) {
				p.faults.push({ section: i, at: s.a.at, reason: "gap in wall walk" });
				break;
			}
			prev = s;
		}
	}
}
