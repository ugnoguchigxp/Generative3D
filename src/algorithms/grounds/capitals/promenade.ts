import type { P } from "../../house/pieces";
import type { Capital } from "./index";
import { hash } from "../../random";
import { lanesOf, type Lanes } from "./lanes";
import { blockAt, blockLength } from "./street";

export const choices = ["auto", "west", "main", "east"] as const;
export type Choice = (typeof choices)[number];

const length = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mix = (a: P, b: P, t: number): P => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
];

/** Nearest leg containing the walker. On the cross street one can join the northern half directly. */
function onSide(plan: Lanes, x: number, z: number) {
	const lane = plan.lanes.find((l) => l.side === Math.sign(x));
	if (!lane) return;
	let best;
	for (const [index, leg] of [...lane.legs, lane.shortcut].entries()) {
		const {
			from,
			to,
			road: [west, north, east, south],
		} = leg;
		if (x < west || x > east || z < north || z > south) continue;
		const span = length(from, to);
		const t = Math.max(
			0,
			Math.min(
				1,
				((x - from[0]) * (to[0] - from[0]) +
					(z - from[1]) * (to[1] - from[1])) /
					(span * span),
			),
		);
		const foot = mix(from, to, t);
		const offset = length(foot, [x, z]);
		if (!best || best.offset > offset)
			best = { lane, index, leg, foot, offset };
	}
	return best;
}

/** Select an unobstructed straight portion for a stage near this spot in the alley. */
export function laneStage(town: Capital, x: number, z: number) {
	const n = blockAt(z),
		base = -n * blockLength;
	const plan = lanesOf(town, n);
	if (!plan || Math.abs(x) < 1.5) return;
	const hit = onSide(plan, x, z - base);
	if (!hit) return;
	const {
		leg: { from, to },
		foot,
	} = hit;
	const span = length(from, to);
	const t = Math.max(4.6, Math.min(span - 4.6, length(from, foot))) / span;
	const [u, v] = mix(from, to, t);
	const side = from[0] === to[0] ? undefined : from[0] < to[0] ? -1 : 1;
	return { x: u, z: v + base, side } as const;
}

/** Round each turn within the intersection, with a short tangent before and after the bend. */
function corners(points: P[]) {
	const line: P[] = [points[0]!];
	for (let j = 1; j < points.length - 1; j++) {
		const a = points[j - 1]!,
			b = points[j]!,
			c = points[j + 1]!;
		const ab = length(a, b),
			bc = length(b, c);
		const r = Math.min(1.7, ab * 0.45, bc * 0.45);
		if (
			r < 0.01 ||
			(a[0] === b[0] && b[0] === c[0]) ||
			(a[1] === b[1] && b[1] === c[1])
		) {
			line.push(b);
			continue;
		}
		const start = mix(b, a, r / ab),
			end = mix(b, c, r / bc);
		for (let k = 0; k <= 8; k++) {
			const t = k / 8;
			line.push(mix(mix(start, b, t), mix(b, end, t), t));
		}
	}
	line.push(points.at(-1)!);
	return line;
}

export function nextFork(town: Capital, z: number) {
	let n = blockAt(z);
	if (n % 2 === 0) n++;
	else if (z + n * blockLength <= lanesOf(town, n)!.entry + 3) n += 2;
	return n * blockLength - lanesOf(town, n)!.entry - 3;
}

/** Northbound path to the start of the next block, starting from any walkable point. */
export function promenade(town: Capital, from: P, choice: Choice = "auto") {
	const n = blockAt(from[1]),
		base = -n * blockLength,
		plan = lanesOf(town, n);
	const x = from[0],
		z = from[1] - base;
	const points: P[] = [[x, z]];
	const side =
		choice === "main"
			? 0
			: choice === "east"
				? 1
				: choice === "west"
					? -1
					: (hash(town.seed, Math.floor(n / 4), 719) + Math.floor(n / 2)) % 2
						? 1
						: -1;
	const hit = plan && Math.abs(x) > 1.5 ? onSide(plan, x, z) : undefined;
	if (hit) {
		const { lane, index, foot, leg } = hit;
		points.push(foot);
		if (leg === lane.shortcut) {
			points.push(
				[lane.last * lane.side, 0],
				[lane.last * lane.side, plan!.exit],
				[0, plan!.exit],
			);
		} else for (const part of lane.legs.slice(index)) points.push(part.to);
	} else {
		if (Math.abs(x) > 0.001) points.push([0, z]);
		const lane = plan?.lanes.find((l) => l.side === side);
		if (plan && lane) {
			if (z >= plan.entry) {
				points.push([0, plan.entry], ...lane.legs.map((l) => l.to));
			} else if (z >= 0) {
				points.push(
					[0, 0],
					[side * lane.last, 0],
					[side * lane.last, plan.exit],
					[0, plan.exit],
				);
			}
		}
	}
	points.push([0, -blockLength / 2]);
	const line = corners(
		points.filter((p, i) => !i || length(points[i - 1]!, p) > 0),
	);
	const cumulative = [0];
	for (let i = 1; i < line.length; i++)
		cumulative.push(cumulative[i - 1]! + length(line[i - 1]!, line[i]!));
	const total = cumulative.at(-1)!;
	function at(distance: number): P {
		// Interpolating the final sample can round one ulp below the exact block boundary.
		if (total - distance <= Number.EPSILON * total)
			return [0, base - blockLength / 2];
		let j = 1;
		while (j < line.length - 1 && distance > cumulative[j]!) j++;
		const a = cumulative[j - 1]!,
			b = cumulative[j]!;
		const [u, v] = mix(
			line[j - 1]!,
			line[j]!,
			Math.max(0, Math.min(1, (distance - a) / (b - a))),
		);
		return [u, v + base];
	}
	return { total, at, line };
}
