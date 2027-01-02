import type { P } from "../../castle/ground";
import { entrance, checkWalk } from "./access";
import { greatWallOptions } from "./great-wall";
import { fixtures } from "./fixtures";
import { route, terrain, validate } from "./path";
import { floor, profile } from "./profile";
import { mitres, wallSides } from "./sections";
import { styles, type Options, type Plan } from "./types";

export type { Options, Plan, Style } from "./types";
export { rampartShape, rampartSection } from "./shape";

function build(
	options: Options,
	seed: number,
	previous?: Plan,
	atStart = false,
): Plan {
	const site = terrain(options, seed);
	const { path, style } = options;
	const { foot, crest, height } = styles[style];
	const closed =
		path.kind === "enclose" || (path.kind === "line" && !!path.closed);
	const fresh = route(options, site, foot);
	const offset = atStart ? fresh.length - 1 : 0;
	const points = previous
		? atStart
			? [...fresh.slice(0, -1), ...previous.points]
			: [...previous.points, ...fresh.slice(1)]
		: fresh;
	const sides = wallSides(points, closed, options.outside === "left");
	const length = validate(sides, closed);
	const joints = mitres(sides, closed);
	let start = 0;
	const sections = sides.map((s, i) => {
		const wall = {
			...s,
			start,
			first: joints[i]!,
			last: joints[(i + 1) % joints.length]!,
			spans: [],
		};
		start += s.long;
		return wall;
	});
	const p: Plan = {
		...site,
		seed,
		options,
		points,
		closed,
		length,
		sections,
		foot,
		crest,
		height: options.height ?? height,
		gates: [],
		towers: [],
		access: [],
		floor: (x, z, route) => floor(p, x, z, route),
	};
	if (previous) {
		for (const fault of site.faults)
			if (!atStart) fault.section += previous.sections.length;
		p.faults.push(
			...previous.faults.map((f) => ({ ...f, section: f.section + offset })),
		);
	}
	fixtures(p, previous, offset);
	entrance(p);
	profile(p, previous, offset);
	checkWalk(p);
	if (previous)
		p.faults = p.faults.filter(
			(f, i, all) =>
				all.findIndex(
					(q) =>
						q.section === f.section &&
						q.reason === f.reason &&
						q.at[0] === f.at[0] &&
						q.at[1] === f.at[1],
				) === i,
		);
	return p;
}

export function rampart(options: Options, seed = 41) {
	return build(options, seed);
}

/** A mountain frontier with the same floor, shape and extension API as a town wall. */
export function greatWall(
	options: Partial<Omit<Options, "style">> = {},
	seed = 41,
) {
	return rampart(greatWallOptions(options, seed), seed);
}

/** New points in construction order, nearest the old end first. Resolve only
 * the new path, so changing the search grid cannot shift an earlier saddle. */
export function extendRampart(
	p: Plan,
	extra: readonly P[],
	end: "start" | "end" = "end",
) {
	if (p.closed || !extra.length)
		throw new RangeError("extend an open wall with at least one point");
	const start = end === "start";
	const points = [start ? p.points[0]! : p.points.at(-1)!, ...extra];
	if (start) points.reverse();
	const o = p.options;
	const path =
		o.path.kind === "ridge"
			? {
					kind: "ridge" as const,
					from: points[0]!,
					to: points.at(-1)!,
					via: points.slice(1, -1),
				}
			: { kind: "line" as const, points };
	const next = build({ ...o, path }, p.seed, p, start);
	const controls =
		o.path.kind === "ridge"
			? [o.path.from, ...(o.path.via ?? []), o.path.to]
			: p.points;
	const via = start
		? [...points.slice(0, -1), ...controls]
		: [...controls, ...extra];
	next.options = {
		...o,
		path:
			path.kind === "ridge"
				? {
						kind: "ridge",
						from: next.points[0]!,
						to: next.points.at(-1)!,
						via: via.slice(1, -1),
					}
				: { kind: "line", points: next.points },
	};
	return next;
}
