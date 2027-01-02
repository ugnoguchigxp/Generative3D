import { between, gap, onSide, type P } from "../../castle/ground";
import { mix } from "../../vector";
import { along, setback, roadLevel } from "./fixtures";
import { opening, type Interval } from "./sections";
import {
	enemyTower,
	type Access,
	type Cut,
	type Plan,
	type Wall,
	type Span,
} from "./types";

export const offset = ({ at, across }: Cut, d: number): P => [
	at[0] + across[0] * d,
	at[1] + across[1] * d,
];
export const riser = 0.175,
	tread = 0.3;

type Station = { cut: Cut; level: number; limit: number };
function pads(p: Plan, w: Wall, i: number) {
	const first = setback(w, w.first, p.foot),
		last = setback(w, w.last, p.foot);
	if (first + last >= w.long)
		p.faults.push({
			section: i,
			at: w.a,
			reason: "bend too tight for wall width",
		});
	const pads: Interval[] = [
		{ from: 0, to: first },
		{ from: w.long - last, to: w.long },
	];
	for (const g of p.gates)
		if (g.section === i) pads.push(opening(g.along, g.width + 1.2));
	for (const t of p.towers) {
		if (t.section === i) pads.push(opening(t.along, t.radius * 2));
		if (t.corner && gap(t.at, w.b) < 0.01)
			pads.push({ from: w.long - t.radius, to: w.long });
	}
	for (const a of p.access)
		if (a.section === i) pads.push(opening(a.along, a.width + 0.4));
	return pads;
}

/** Reserve the exact jambs and both limits of every landing. Intermediate
 * samples include both toes and the crown, including the tips of the mitres. */
function stations(p: Plan, w: Wall, i: number) {
	const flat = pads(p, w, i);
	// Fan out the cuts over the full length of a mitre, even when a
	// tower pad or an elevation sample subdivides it. Neither toe can fold back.
	const reach = flat[0]!.to,
		last = flat[1]!.from;
	const normal = (t: number): P => {
		if (t === 0) return w.first;
		if (t === w.long) return w.last;
		if (reach >= last) return between(w.first, w.last, t / w.long);
		if (t < reach) return between(w.first, w.out, t / reach);
		if (t > last) return between(w.out, w.last, (t - last) / (w.long - last));
		return w.out;
	};
	const gates = p.gates.filter((g) => g.section === i);
	const ends = flat.flatMap((a) => [a.from, a.to]);
	for (const g of gates)
		ends.push(g.along - g.width / 2, g.along + g.width / 2);
	const stops = ends.filter((t) => t >= 0 && t <= w.long).sort((a, b) => a - b);
	const nodes: Station[] = [];
	let obstruction = false,
		cliff = false;
	const sample = (t: number, limit: number) => {
		const at = t === w.long ? w.b : onSide(w, t);
		const cut: Cut = {
			at,
			across: normal(t),
			base: 0,
		};
		const heights = [-p.foot, 0, p.foot].map((d) =>
			p.ground(...offset(cut, d)),
		);
		cut.base = Math.min(...heights) - 0.35;
		const level = Math.max(...heights) + p.height;
		nodes.push({ cut, level, limit });
	};
	sample(0, 0);
	let start = 0;
	for (const end of stops) {
		if (end - start < 1e-7) continue;
		const n = Math.ceil((end - start) / 4);
		const length = (end - start) / n;
		const pad = flat.some(
			(a) => (start + end) / 2 >= a.from && (start + end) / 2 <= a.to,
		);
		// Leave room for a full tread on either side of a flight.
		const steps = Math.min(10, Math.max(0, Math.floor(length / tread) - 1));
		for (let j = 1; j <= n; j++) {
			const t = j === n ? end : mix(start, end, j / n),
				mid = t - length * 0.5;
			const gate = gates.find((g) => Math.abs(g.along - mid) < g.width / 2);
			const prev = nodes.at(-1)!;
			sample(t, pad ? 0 : Math.max(0.1 * length, steps * riser));
			const next = nodes.at(-1)!;
			const count = Math.ceil(
				Math.max(
					length,
					gap(offset(prev.cut, p.foot), offset(next.cut, p.foot)),
					gap(offset(prev.cut, -p.foot), offset(next.cut, -p.foot)),
				) / 0.65,
			);
			let base = Infinity,
				peak = -Infinity;
			for (let k = 0; k <= count; k++) {
				const u = k / count;
				for (const d of [-p.foot, 0, p.foot]) {
					const at = between(offset(prev.cut, d), offset(next.cut, d), u);
					const h = p.ground(...at);
					base = Math.min(base, h);
					peak = Math.max(peak, h);
					if (!gate && !obstruction && (h <= p.water || p.blocked(...at))) {
						p.faults.push({
							section: i,
							at,
							reason: "wall crosses water or blocked land",
						});
						obstruction = true;
					}
					if (
						gate &&
						gate.kind === "road" &&
						!obstruction &&
						(p.blocked(...at) ||
							h <= p.water ||
							Math.abs(h - roadLevel(gate, along(w, at) - gate.along, d)) >
								0.24)
					) {
						p.faults.push({
							section: i,
							at,
							reason: "gate needs a level approach",
						});
						obstruction = true;
					}
				}
			}
			if (peak > Math.max(prev.level, next.level) - 2) {
				prev.level = Math.max(prev.level, peak + 2);
				next.level = Math.max(next.level, peak + 2);
			}
			prev.cut.base = Math.min(prev.cut.base, base - 0.25);
			next.cut.base = Math.min(next.cut.base, base - 0.25);
			if (
				!cliff &&
				Math.abs(p.ground(...prev.cut.at) - p.ground(...next.cut.at)) >
					length * 1.25 + 0.5
			) {
				p.faults.push({
					section: i,
					at: prev.cut.at,
					reason: "impassable cliff",
				});
				cliff = true;
			}
		}
		start = end;
	}
	return nodes;
}

/** Smallest profile above the ground that the stairs can reach from either
 * direction. Zero run allowance joins neighbouring sections and level pads. */
function levels(rows: Station[][], closed: boolean) {
	const line = rows.flat();
	const join = (a: Station, b: Station) => {
		a.level = b.level = Math.max(a.level, b.level);
		a.cut.base = b.cut.base = Math.min(a.cut.base, b.cut.base);
	};
	for (let i = 1; i < rows.length; i++)
		join(rows[i - 1]!.at(-1)!, rows[i]![0]!);
	for (let pass = 0; pass < (closed ? 2 : 1); pass++) {
		if (closed) join(line[0]!, line.at(-1)!);
		for (let i = 1; i < line.length; i++) {
			const n = line[i]!;
			n.level = Math.max(n.level, line[i - 1]!.level - n.limit);
		}
		if (closed) join(line[0]!, line.at(-1)!);
		for (let i = line.length - 2; i >= 0; i--) {
			const n = line[i]!,
				next = line[i + 1]!;
			n.level = Math.max(n.level, next.level - next.limit);
		}
	}
}

/** Check the height the stair will actually have to reach after levelling
 * the landing and the nearby towers. Keep trial diagnostics out of the plan. */
export function landingLevel(p: Plan, a: Access) {
	const trial = { ...p, access: [a], faults: [] };
	const rows = p.sections.map((w, i) => stations(trial, w, i));
	levels(rows, p.closed);
	return rows[a.section]!.find(
		(n) => along(p.sections[a.section]!, n.cut.at) >= a.along,
	)!.level;
}
function flight(w: Wall, a: Station, b: Station) {
	const rise = b.level - a.level;
	const count = Math.ceil(Math.abs(rise) / riser - 1e-7);
	const run = gap(a.cut.at, b.cut.at),
		length = Math.min(0.4, run / (count + 1));
	const landing = (run - (count - 1) * length) / 2;
	let last = a.cut;
	for (let j = 0; j <= count; j++) {
		const t = (landing + j * length) / run;
		const next =
			j === count
				? b.cut
				: {
						at: between(a.cut.at, b.cut.at, t),
						across: w.out,
						base: mix(a.cut.base, b.cut.base, t),
					};
		const y = mix(a.level, b.level, j / count);
		w.spans.push({ a: last, b: next, low: y, high: y });
		last = next;
	}
}

/** Only the old terminal section may change its mitre. Keep the other
 * sections (including their exact tread positions) out of the new search.
 * If a cliff interrupts the join, report it locally instead of moving a town. */
export function profile(p: Plan, previous?: Plan, offset = 0) {
	const old = previous?.sections;
	const first = old && !offset ? old.length - 1 : 0;
	const last = offset ? offset + 1 : p.sections.length;
	const rows = p.sections
		.slice(first, last)
		.map((w, i) => stations(p, w, first + i));
	if (old) {
		for (const [i, w] of old.entries()) {
			const k = i + offset;
			if (k < first || k >= last) p.sections[k]!.spans = w.spans;
		}
		const terminal = old.at(offset ? 0 : -1)!;
		const row = rows.at(offset ? -1 : 0)!;
		const anchor = row.at(offset ? -1 : 0)!;
		const span = terminal.spans.at(offset ? -1 : 0)!;
		anchor.level = offset ? span.high : span.low;
		anchor.cut.base = (offset ? span.b : span.a).base;
		// Set both ends of the pad before propagating grades.
		const tip = row.at(offset ? 0 : -1)!;
		tip.level = offset ? terminal.spans[0]!.low : terminal.spans.at(-1)!.high;
	}
	levels(rows, p.closed);
	if (old) {
		const terminal = old.at(offset ? 0 : -1)!;
		const row = rows.at(offset ? -1 : 0)!;
		const pins = new Map<Station, number>();
		pins.set(row[0]!, terminal.spans[0]!.low);
		pins.set(row.at(-1)!, terminal.spans.at(-1)!.high);
		for (const item of [...previous!.towers, ...previous!.gates]) {
			if (item.section !== (offset ? 0 : old.length - 1)) continue;
			const node = row.find(
				(n) => along(terminal, n.cut.at) >= item.along - 1e-7,
			);
			if (node) pins.set(node, item.level);
		}
		const line = rows.flat();
		let cap = Infinity;
		for (const n of line) {
			cap = Math.min(cap + n.limit, pins.get(n) ?? Infinity);
			n.level = Math.min(cap, n.level);
		}
		cap = Infinity;
		for (const n of line.reverse()) {
			cap = Math.min(cap, pins.get(n) ?? Infinity);
			n.level = Math.min(cap, n.level);
			cap += n.limit;
		}
	}
	for (let i = first; i < last; i++) {
		const w = p.sections[i]!,
			row = rows[i - first]!;
		const buried = row.find((n) => n.level < p.ground(...n.cut.at) + 2);
		if (buried)
			p.faults.push({
				section: i,
				at: buried.cut.at,
				reason: "extension too steep to reach walk",
			});
		const gates = p.gates.filter((g) => g.section === i);
		let steps = false;
		for (let j = 1; j < row.length; j++) {
			const a = row[j - 1]!,
				b = row[j]!;
			const t = along(w, between(a.cut.at, b.cut.at, 0.5));
			const gate = gates.find((g) => Math.abs(t - g.along) < g.width / 2);
			if (Math.abs(a.level - b.level) > 0.105 * gap(a.cut.at, b.cut.at)) {
				flight(w, a, b);
				steps = true;
			} else
				w.spans.push({ a: a.cut, b: b.cut, low: a.level, high: b.level, gate });
			if (gate) gate.level = a.level;
		}
		if (steps) p.told.push("stairs on section " + i);
		for (const t of p.towers)
			if (i === t.section) t.level = atDistance(w, t.along)!.low;
	}
}
export function atDistance(w: Wall, t: number) {
	return w.spans.find((s) => along(w, s.b.at) >= t - 1e-7);
}

/** At a mitre the limit of a tread depends on how far across the wall we are. */
function surface(w: Wall, s: Span, t: number, d: number) {
	const limit = (cut: Cut) => along(w, offset(cut, d));
	const l = limit(s.a),
		r = limit(s.b);
	if (t < l - 1e-7 || t > r + 1e-7) return;
	return mix(s.low, s.high, (t - l) / (r - l || 1));
}
export function floor(
	p: Plan,
	x: number,
	z: number,
	route: "top" | "gate" | "access" = "top",
) {
	for (const [i, w] of p.sections.entries()) {
		const d = (x - w.a[0]) * w.out[0] + (z - w.a[1]) * w.out[1];
		const t = along(w, [x, z]);
		if (route === "access") {
			for (const a of p.access)
				if (i === a.section && Math.abs(t - a.along) <= a.width / 2 - 0.12) {
					if (d >= -p.crest && d <= 0) return a.flights[0]?.level;
					const step = a.flights.find(
						(f) => -d >= f.from - 1e-7 && -d <= f.to + 1e-7,
					);
					if (step) return step.level;
				}
		} else if (route === "gate") {
			for (const g of p.gates)
				if (
					g.kind === "road" &&
					i === g.section &&
					Math.abs(t - g.along) < g.width / 2 - 0.25 &&
					Math.abs(d) <= p.foot
				)
					return roadLevel(g, t - g.along, d);
		} else {
			if (p.options.style === "great-wall") {
				const margin = 0.23;
				for (const tower of p.towers) {
					if (tower.corner || tower.section !== i) continue;
					const x = Math.abs(t - tower.along),
						z = Math.abs(d);
					if (
						x < tower.radius - enemyTower.wall - margin &&
						z <= tower.halfDepth - enemyTower.wall - margin
					)
						return tower.level;
					if (
						x <= tower.radius + margin &&
						z > enemyTower.door - margin &&
						z <= tower.halfDepth
					)
						return;
				}
			}
			if (d < -p.crest + 0.46 || d > p.crest - 0.72) continue;
			for (const s of w.spans) {
				const y = surface(w, s, t, d);
				if (y !== undefined) return y;
			}
		}
	}
}
