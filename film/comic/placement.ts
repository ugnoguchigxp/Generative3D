import {
	comic,
	type Issue,
	type Item,
	type Page,
	type Point,
	type Region,
} from "../../src/algorithms/comic";
import { bounds, type Box } from "../../src/algorithms/comic-clip";
import {
	checkExtra,
	extraGeometry,
	type MarkName,
} from "../../src/algorithms/comic-marks";
import { both } from "../../src/algorithms/limits";
import type { Cue, Targets } from "./index";

export const sides = {
	top: [0, 1],
	"top-right": [1, 1],
	"top-left": [-1, 1],
	right: [1, 0],
	left: [-1, 0],
	"bottom-right": [1, -1],
	"bottom-left": [-1, -1],
	bottom: [0, -1],
} as const;

export type Side = keyof typeof sides;
type Position = { side: Side; far: boolean };
type MarkCue = Extract<Cue, { recipe: MarkName }>;
type Step = {
	cue: Cue;
	mark?: MarkCue;
	sample: (
		frame: number,
		targets: Targets,
		issues: Issue[],
	) => Item | undefined;
};
export type FrameSource = (
	frame: number,
) => { targets: Targets; reserved?: readonly Region[] } | undefined;
type Chosen = {
	position?: Position;
	issue?: Issue;
	rejected: Pick<Issue, "by" | "code" | "frame" | "candidate">[];
};
type Footprint = {
	step: Step;
	frames: Map<number, Box>;
	position?: Position;
	rank: number;
	index: number;
};
type Track = { step: Step; choices: Footprint[] };

export function placeMark(
	item: Item,
	radii: Point | undefined,
	offset: Point | undefined,
	position: Position | undefined,
	page: Page,
	seed: number,
): Item {
	const [x, y] = item.at;
	if (offset) return { ...item, at: [x + offset[0], y + offset[1]] };
	if (!position || item.kind !== "mark") return item;
	if (radii) both(item.id + ".radii", radii, 0, 1e9);
	const short = Math.min(page.wide, page.high);
	const shape = checkExtra({ ...item, at: [0, 0] }, short);
	const points = Array.from(extraGeometry(shape, seed, short / 4320)).flatMap(
		(part) => (typeof part === "number" ? [] : part.outline(shape.rim).outer),
	);
	if (!points.length) return item;
	const box = bounds(points);
	const [dx, dy] = sides[position.side];
	const gap = short * (position.far ? 0.03 : 0.01);
	return {
		...item,
		at: [
			x + dx * ((radii?.[0] ?? 0) + gap + (dx > 0 ? -box.left : box.right)),
			y + dy * ((radii?.[1] ?? 0) + gap + (dy > 0 ? -box.bottom : box.top)),
		],
	};
}

export function order(a: Step, b: Step) {
	if (a.cue.from !== b.cue.from) return a.cue.from - b.cue.from;
	const x = Array.from(a.cue.id),
		y = Array.from(b.cue.id);
	for (let i = 0; i < Math.min(x.length, y.length); i++) {
		const diff = x[i]!.codePointAt(0)! - y[i]!.codePointAt(0)!;
		if (diff) return diff;
	}
	return x.length - y.length;
}
export function overlapArea(a: Box, b: Box) {
	return (
		Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
		Math.max(0, Math.min(a.top, b.top) - Math.max(a.bottom, b.bottom))
	);
}

function score(group: readonly Footprint[], fixed: readonly Footprint[]) {
	const perFrame = new Map<number, number>();
	for (const [i, a] of group.entries()) {
		for (const b of [...fixed, ...group.slice(0, i)]) {
			if (
				a.step.cue.until <= b.step.cue.from ||
				b.step.cue.until <= a.step.cue.from
			)
				continue;
			const allowed =
				a.step.mark?.overlap === "decoration" &&
				b.step.mark?.overlap === "decoration";
			for (const [frame, box] of a.frames) {
				const prior = b.frames.get(frame);
				if (!prior) continue;
				const area = overlapArea(box, prior);
				if (!area) continue;
				if (!allowed) return { conflict: b.step.cue.id, frame };
				perFrame.set(frame, area + (perFrame.get(frame) ?? 0));
			}
		}
	}
	let max = 0,
		sum = 0;
	for (const area of perFrame.values()) {
		max = Math.max(max, area);
		sum += area;
	}
	return {
		numbers: [
			...group.map((a) => a.rank),
			max,
			sum,
			...group.map((a) => a.index),
		],
	};
}

function less(a: number[], b: number[] | undefined) {
	if (!b) return true;
	for (const [i, n] of a.entries()) if (n !== b[i]) return n < b[i]!;
	return false;
}

export function arrange(
	steps: readonly Step[],
	read: FrameSource,
	page: Page,
	seed: number,
) {
	const placed = new Map<string, Chosen>();
	const cache = new Map<number, ReturnType<FrameSource>>();
	const fixed: Footprint[] = [];
	let combinations = 0;
	let inspections = 0;
	const active = steps
		.filter(({ cue, mark }) => mark || cue.recipe === "notice")
		.sort(order);
	function reject(id: string, issue: Issue) {
		placed.set(id, { issue, rejected: placed.get(id)?.rejected ?? [] });
	}
	function choices(step: Step): Track {
		const { cue, mark } = step;
		const directions =
			mark && !mark.offset
				? (mark.sides ?? (Object.keys(sides) as Side[]))
				: [];
		const positions = directions.length
			? directions.flatMap((side) => [
					{ side, far: false },
					{ side, far: true },
				])
			: [undefined];
		const rejected: Chosen["rejected"] = [];
		placed.set(cue.id, { rejected });
		const choices: Footprint[] = [];
		for (const [index, position] of positions.entries()) {
			const frames = new Map<number, Box>();
			let issue: Chosen["rejected"][number] | undefined;
			for (let frame = cue.from; frame < cue.until; frame++) {
				if (++inspections > 65536) {
					reject(cue.id, {
						id: cue.id,
						code: "budgetExceeded",
						by: "placement frames",
						limit: 65536,
						actual: inspections,
					});
					return { step, choices: [] };
				}
				if (!cache.has(frame)) cache.set(frame, read(frame));
				const entry = cache.get(frame);
				if (!entry || !Object.hasOwn(entry.targets, cue.target)) {
					issue = {
						code: "unprepared",
						by: cue.target,
						frame,
						candidate: index,
					};
					break;
				}
				const problems: Issue[] = [];
				const item = step.sample(frame, entry.targets, problems);
				if (!item && problems.every((problem) => problem.code === "hidden"))
					continue;
				if (!item) {
					issue = {
						code: problems[0]!.code,
						by: cue.target,
						frame,
						candidate: index,
					};
					break;
				}
				const target = entry.targets[cue.target]!;
				const current = placeMark(
					item,
					target.radii,
					mark?.offset,
					position,
					page,
					seed,
				);
				const picture = comic(
					{ page, items: [current], reserved: entry.reserved },
					seed,
				);
				const problem = picture.issues[0];
				if (problem) {
					issue = {
						code: problem.code,
						by: problem.by,
						frame,
						candidate: index,
					};
					break;
				}
				const box = picture.bounds.get(cue.id);
				if (box) frames.set(frame, box);
			}
			if (issue) rejected.push(issue);
			else
				choices.push({
					step,
					frames,
					position,
					rank: mark?.sides ? Math.floor(index / 2) : 0,
					index,
				});
		}
		if (!choices.length)
			reject(cue.id, { id: cue.id, ...rejected[0]!, code: "noPlacement" });
		return { step, choices };
	}
	function solve(steps: Step[]) {
		let group = steps.map(choices).filter((track) => track.choices.length);
		while (group.length) {
			let best: Footprint[] | undefined;
			let numbers: number[] | undefined;
			let overBudget = false;
			const limit = 16384;
			function walk(stack: Footprint[]) {
				if (overBudget) return;
				const next = group[stack.length];
				if (next) {
					for (const choice of next.choices) walk([...stack, choice]);
					return;
				}
				if (++combinations > limit) {
					overBudget = true;
					return;
				}
				const result = score(stack, fixed);
				if (result.numbers && less(result.numbers, numbers)) {
					best = stack;
					numbers = result.numbers;
				} else if (result.conflict) {
					for (const a of stack) {
						const failures = placed.get(a.step.cue.id)!.rejected;
						if (
							!failures.some(
								(failure) =>
									failure.candidate === a.index &&
									failure.by === result.conflict,
							)
						)
							failures.push({
								code: "covered",
								by: result.conflict,
								frame: result.frame,
								candidate: a.index,
							});
					}
				}
			}
			walk([]);
			if (best && !overBudget) {
				for (const choice of best) {
					const id = choice.step.cue.id;
					placed.set(id, { ...placed.get(id)!, position: choice.position });
					fixed.push(choice);
				}
				return;
			}
			if (overBudget) {
				for (const {
					step: { cue },
				} of group)
					reject(cue.id, {
						id: cue.id,
						code: "budgetExceeded",
						by: "placement combinations",
						actual: combinations,
						limit,
					});
				return;
			}
			const last = group.at(-1)!.step.cue.id;
			reject(last, {
				id: last,
				...placed.get(last)!.rejected.find((error) => error.code === "covered"),
				code: "noPlacement",
			});
			group = group.slice(0, -1);
		}
	}
	for (let i = 0; i < active.length;) {
		let end = active[i]!.cue.until,
			j = i + 1;
		while (j < active.length && active[j]!.cue.from < end) {
			end = Math.max(end, active[j]!.cue.until);
			j++;
		}
		for (let k = i; k < j; k += 3) solve(active.slice(k, Math.min(k + 3, j)));
		i = j;
	}
	return placed;
}
