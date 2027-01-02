import { gap, offLine, onSide, type P } from "../../castle/ground";
import { crossing } from "./path";
import { betweenOpenings, opening, type Interval } from "./sections";
import { enemyTower, type GateSite, type Plan, type Wall } from "./types";

export const along = (w: Wall, [x, z]: P) =>
	(x - w.a[0]) * w.on[0] + (z - w.a[1]) * w.on[1];
export const setback = (w: Wall, joint: P, foot: number) =>
	Math.abs(joint[0] * w.on[0] + joint[1] * w.on[1]) * foot * 1.08;
export function free(p: Plan, i: number) {
	const w = p.sections[i]!;
	const taken: Interval[] = [];
	for (const g of p.gates)
		if (i === g.section) taken.push(opening(g.along, g.width + 3));
	for (const t of p.towers) {
		if (i === t.section) taken.push(opening(t.along, 2 * t.radius));
		if (t.corner && gap(t.at, w.b) < 0.01)
			taken.push(opening(w.long, 2 * t.radius));
	}
	return betweenOpenings(
		setback(w, w.first, p.foot),
		w.long - setback(w, w.last, p.foot),
		taken,
	);
}
function nearest(p: Plan, at: P) {
	let section = 0,
		d = Infinity;
	for (const [i, w] of p.sections.entries()) {
		const r = offLine(at, w.a, w.b);
		if (r < d) {
			d = r;
			section = i;
		}
	}
	if (d > 0.01) {
		p.faults.push({ section, at, reason: "fixed site off wall" });
		return;
	}
	const w = p.sections[section]!;
	return { section, t: Math.max(0, Math.min(w.long, along(w, at))) };
}

function pavement(p: Plan, w: Wall, t: number, r: number) {
	const y = (u: number, d: number) => p.ground(...onSide(w, t + u, d));
	const sill = y(0, 0),
		grade = (y(0, p.foot) - y(0, -p.foot)) / (2 * p.foot);
	const crossfall = (y(r, 0) - y(-r, 0)) / (2 * r);
	return { sill, grade, crossfall };
}

export function roadLevel(
	g: { sill: number; grade: number; crossfall: number },
	u: number,
	d: number,
) {
	return g.sill + g.grade * d + g.crossfall * u;
}

const tooSteep = (grade: number, crossfall: number) =>
	Math.abs(grade) > 0.24 || Math.abs(crossfall) > 0.12;
function gate(
	p: Plan,
	section: number,
	t: number,
	g: Omit<GateSite, "at">,
	fixed: boolean,
) {
	const w = p.sections[section]!,
		at = onSide(w, t);
	const width = g.width ?? 4,
		kind = g.kind ?? "road";
	const turn = Math.atan2(...w.out);
	if (
		!free(p, section).some(
			({ from, to }) =>
				t - width / 2 >= from + 0.7 && t + width / 2 <= to - 0.7,
		)
	) {
		p.faults.push({
			section,
			at,
			reason: "gate overlaps another opening or bend",
		});
		return;
	}
	const road = pavement(p, w, t, width / 2);
	const { sill, grade, crossfall } = road;
	if (kind === "road" && tooSteep(grade, crossfall))
		p.faults.push({ section, at, reason: "gate approach too steep" });
	const clear = Math.min(p.height - 0.55, kind === "water" ? 3.2 : 4);
	p.gates.push({
		section,
		at,
		along: t,
		turn,
		width,
		kind,
		...road,
		clear,
		level: sill + p.height,
		fixed,
	});
}

const towerRadius = (p: Plan) =>
	p.options.style === "great-wall" ? enemyTower.radius : p.crest + 1;

/** Preserve a clear strip on the walk. Corner shelters belong to the outgoing
 * section only, their level pad continues round the turn on the preceding one. */
function tower(p: Plan, section: number, t: number, fixed: boolean) {
	let w = p.sections[section]!;
	if (w.long - t < 0.001 && (section + 1 < p.sections.length || p.closed)) {
		section = (section + 1) % p.sections.length;
		w = p.sections[section]!;
		t = 0;
	}
	const corner = t < 0.001 && (section > 0 || p.closed);
	const at = onSide(w, t),
		radius = towerRadius(p);
	// Project the corner piers onto both incoming walks. A constant
	// depth puts the inside pair in the path at an acute turn.
	const halfDepth = corner
		? Math.max(p.crest - 0.31, 1.05 * Math.hypot(...w.first))
		: p.options.style === "great-wall"
			? enemyTower.halfDepth
			: p.crest - 0.31;
	const before = p.sections.at(section - 1)!;
	const fits = free(p, section).some(
		({ from, to }) => from <= t - radius + 1e-7 && to >= t + radius - 1e-7,
	);
	const clash =
		p.towers.some((s) => gap(s.at, at) < s.radius + radius + 0.2) ||
		p.gates.some((g) => gap(g.at, at) < radius + g.width / 2 + 1.5) ||
		p.access.some((a) => gap(a.at, at) < radius + 2);
	if (
		halfDepth > 5 ||
		(!corner && !fits) ||
		clash ||
		(corner && Math.min(before.long, w.long) < radius)
	) {
		if (fixed) p.faults.push({ section, at, reason: "tower lacks room" });
		else p.told.push("tower omitted at section " + section);
		return;
	}
	const turn = corner ? Math.atan2(...w.first) : Math.atan2(...w.out);
	p.towers.push({
		section,
		at,
		along: t,
		turn,
		corner,
		radius,
		halfDepth,
		level: p.ground(...at) + p.height,
		fixed,
	});
}

/** A default road gate needs shallow approaches across its entire depth.
 * Give equal sites to the longer face and the middle of that face first. */
function roadGate(p: Plan) {
	let best = Infinity,
		choice;
	for (const [i, w] of p.sections.entries()) {
		for (const { from, to } of free(p, i)) {
			const centre = (from + to) / 2;
			for (let k = 0; k < to - from; k++) {
				const t = centre + (k % 2 ? 1 : -1) * Math.ceil(k / 2);
				if (t < from + 2.7 || t > to - 2.7) continue;
				const road = pavement(p, w, t, 2);
				let change = Math.abs(road.grade) + 2 * Math.abs(road.crossfall);
				if (tooSteep(road.grade, road.crossfall)) change += 10;
				for (const u of [-2, 0, 2])
					for (const v of [-p.foot, 0, p.foot]) {
						const at = onSide(w, t + u, v);
						const y = p.ground(...at);
						if (y <= p.water || p.blocked(...at)) change = Infinity;
						change = Math.max(change, 4 * Math.abs(y - roadLevel(road, u, v)));
					}
				const cost =
					change + 1 / w.long + (0.001 * Math.abs(centre - t)) / w.long;
				if (cost < best) {
					best = cost;
					choice = { i, t };
				}
				if (!change) break;
			}
		}
	}
	if (!choice) {
		p.faults.push({
			section: 0,
			at: p.points[0]!,
			reason: "no clear road gate",
		});
		return;
	}
	gate(p, choice.i, choice.t, {}, false);
}

export function fixtures(p: Plan, previous?: Plan, offset = 0) {
	const o = p.options;
	const kept = (i: number) =>
		previous && i >= offset && i < previous.sections.length + offset;
	if (previous) {
		p.gates = previous.gates.map((g) => ({
			...g,
			section: g.section + offset,
		}));
		p.towers = previous.towers.map((t) => ({
			...t,
			section: t.section + offset,
		}));
		p.access = previous.access.map((a) => ({
			...a,
			section: a.section + offset,
		}));
	} else
		for (const g of o.gates ?? []) {
			const s = nearest(p, g.at);
			if (s) gate(p, s.section, s.t, g, true);
		}
	for (const [i, w] of p.sections.entries())
		if (!kept(i)) {
			for (const c of o.crossings ?? []) {
				const t = crossing(w, c.from, c.to);
				if (t !== undefined) {
					// Oblique crossings need room on both faces of the wall.
					const dx = c.to[0] - c.from[0],
						dz = c.to[1] - c.from[1];
					const width =
						((c.width ?? 4) * gap(c.from, c.to) +
							2 * p.foot * Math.abs(dx * w.on[0] + dz * w.on[1])) /
						Math.abs(dx * w.out[0] + dz * w.out[1]);
					gate(p, i, t, { ...c, width }, true);
				}
			}
		}
	if (p.closed && !p.gates.some((g) => g.kind === "road") && !o.gates)
		roadGate(p);
	if (!previous)
		for (const at of o.towers ?? []) {
			const s = nearest(p, at);
			if (s) tower(p, s.section, s.t, true);
		}
	const spacing = o.towerSpacing ?? 60;
	for (const [i, w] of p.sections.entries()) {
		const last = p.sections.at(i - 1)!;
		if (
			(i || p.closed) &&
			(!kept(i) || !kept(i - 1)) &&
			w.on[0] * last.on[0] + w.on[1] * last.on[1] < 0.55 &&
			!p.towers.some((t) => gap(t.at, w.a) < 0.01)
		)
			tower(p, i, 0, false);
	}
	// Divide each gap evenly. Short chords on a ridge count towards spacing.
	const runs = p.sections.flatMap((w, i) =>
		kept(i)
			? []
			: free(p, i).map(({ from, to }) => ({
					i,
					from: from + w.start,
					to: to + w.start,
				})),
	);
	const first = runs[0],
		end = runs.at(-1);
	if (!first || !end) return;
	const count = Math.ceil((end.to - first.from) / spacing);
	for (let k = 1; k < count; k++) {
		const target = first.from + ((end.to - first.from) * k) / count;
		const r = towerRadius(p);
		let best = spacing * 0.42,
			choice;
		for (const { i, from, to } of runs) {
			if (to - from < 2 * r) continue;
			const pos = Math.min(to - r, Math.max(from + r, target));
			if (Math.abs(pos - target) < best) {
				best = Math.abs(pos - target);
				choice = { i, pos };
			}
		}
		if (!choice) {
			p.told.push("no room for tower near " + Math.round(target) + " m");
			continue;
		}
		const { i, pos } = choice;
		const w = p.sections[i]!,
			t = pos - w.start;
		if (
			p.towers.some(
				(a) => gap(a.at, onSide(w, t)) < Math.max(r * 2 + 0.2, spacing * 0.47),
			)
		)
			continue;
		if (best > 0.01) p.told.push("tower shifted on section " + i);
		tower(p, i, t, false);
	}
}
