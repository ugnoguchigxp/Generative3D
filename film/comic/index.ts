import {
	comic,
	type Region,
	type Page,
	type Point,
	type Issue,
	type Item,
	type Stroke,
} from "../../src/algorithms/comic";
import { defaults, check } from "../../src/algorithms/comic-rays";
import {
	checkExtra,
	type Mark,
	type MarkName,
} from "../../src/algorithms/comic-marks";
import { standard, type MotionTrail } from "./motion";
export { projected, motionTrail } from "./motion";
import {
	both,
	counted,
	listed,
	positive,
	seeded,
	within,
} from "../../src/algorithms/limits";
import { drawComic, type Paint } from "../../src/parts/comic";
import { ease, mix } from "../ease";

import {
	arrange,
	sides,
	placeMark,
	overlapArea,
	order,
	type Side,
	type FrameSource,
} from "./placement";

type Property = "reach" | "density" | "grow" | "opacity" | "width";
type Keys = readonly (readonly [number, number])[];
type CueBase = {
	id: string;
	target: string;
	from: number;
	until: number;
	enter?: number;
	leave?: number;
	set?: Partial<Stroke>;
	tracks?: Partial<Record<Property, Keys>>;
	exponent?: number;
	paint?: Paint;
};
export type Cue = CueBase &
	(
		| { recipe: "impact" | "notice"; size: number; hole?: Point }
		| { recipe: "focus"; hole: Point; size?: never }
		| { recipe: "speed"; size: number; band: number }
		| { recipe: "trail"; clearance?: number; band?: number }
		| {
				recipe: "shiver";
				radii: Point;
				amplitude?: number;
				shake?: { amplitude: number; hz: number; phase?: number };
		  }
		| {
				recipe: MarkName;
				size: number;
				shape?: Mark["shape"];
				mirror?: boolean;
				offset?: Point;
				sides?: readonly Side[];
				overlap?: "decoration";
				fall?: number;
		  }
	);
type Direction = {
	version: 1;
	seed: number;
	cues: readonly Cue[];
	fps?: number;
	page?: Page;
	style?: { paint?: Paint; widthScale?: number; rim?: number };
};
type Target = {
	at: Point;
	face?: Point;
	hidden?: boolean;
	trail?: MotionTrail | null;
	radii?: Point;
};
export type Targets = Readonly<Record<string, Target | null>>;
const recipes = {
	notice: {
		groups: 3,
		perGroup: 1,
		span: 1.05,
		reach: 1,
		vary: 0,
		jitter: 0,
		direction: "out",
	},
	impact: {
		groups: 7,
		perGroup: 1,
		span: 2.4,
		aim: Math.PI / 2,
		reach: 1,
		vary: 0,
		jitter: 0,
		direction: "out",
		shortRatio: 0.65,
		taper: [0, 0],
	},
	focus: {},
	speed: { groups: 12, perGroup: 2, reach: 1, taper: [0, 1] },
	trail: { groups: 1, perGroup: 1, reach: 1, vary: 0, jitter: 0, width: 0.009 },
	shiver: {
		groups: 3,
		perGroup: 1,
		span: 1.65,
		reach: 0.85,
		taper: [0, 0],
		width: 0.006,
		waves: 2,
	},
	sweat: {},
	tear: {},
	anger: { width: 0.009 },
	star: {},
	gloom: {
		groups: 6,
		perGroup: 1,
		reach: 1,
		vary: 0.35,
		width: 0.006,
		taper: [1, 0],
	},
	dizzy: { width: 0.007 },
	question: { width: 0.009, taper: [1, 1] },
	exclaim: { width: 0.013, taper: [1, 1] },
} as const satisfies Record<Cue["recipe"], Partial<Stroke>>;

function interpolate(keys: Keys, progress: number, k: number) {
	let i = 1;
	while (i < keys.length - 1 && progress > keys[i]![0]) i++;
	const [start, a] = keys[i - 1]!,
		[end, b] = keys[i]!;
	const t = (progress - start) / (end - start);
	return mix(a, b, k === 0 ? t : Math.expm1(k * t) / Math.expm1(k));
}

function compile(
	cue: Cue,
	short: number,
	scale: number,
	rim: number,
	fps: number,
) {
	const { id, recipe, from, until, enter = 0, leave = 0, exponent = 0 } = cue;
	const extra =
		recipe === "focus"
			? ["hole"]
			: recipe === "notice" || recipe === "impact"
				? ["size", "hole"]
				: recipe === "speed"
					? ["size", "band"]
					: recipe === "trail"
						? ["clearance", "band"]
						: recipe === "shiver"
							? ["radii", "amplitude", "shake"]
							: [
									"size",
									"shape",
									"mirror",
									"offset",
									"sides",
									"overlap",
									"fall",
								];
	for (const key of Object.keys(cue))
		if (
			![
				"id",
				"recipe",
				"target",
				"from",
				"until",
				"enter",
				"leave",
				"set",
				"tracks",
				"exponent",
				"paint",
				...extra,
			].includes(key)
		)
			throw new RangeError(id + "." + key);
	if (
		!Object.hasOwn(recipes, recipe) ||
		typeof cue.target !== "string" ||
		!cue.target.trim()
	)
		throw new RangeError(id + ".recipe/target");
	counted(id + ".from", from, 0, Number.MAX_SAFE_INTEGER);
	counted(id + ".until", until, from + 1, Number.MAX_SAFE_INTEGER);
	const frames = until - from;
	counted(id + ".enter", enter, 0, frames);
	counted(id + ".leave", leave, 0, frames - enter);
	within(id + ".exponent", exponent, -4, 4);
	const set = cue.set ?? {};
	for (const name of Object.keys(set))
		if (!Object.hasOwn(defaults, name))
			throw new RangeError(id + ".set." + name);
	const fields = { ...defaults, rim, ...recipes[recipe], ...set };
	fields.width = (cue.tracks?.width?.[0]?.[1] ?? fields.width) * scale;
	const common = { ...fields, id, at: [0, 0] as Point };
	let base: Item & Stroke;
	switch (cue.recipe) {
		case "focus":
			base = check(
				{ ...common, kind: "rays", edge: true, hole: cue.hole },
				short,
			);
			break;
		case "notice":
		case "impact":
			base = check(
				{
					...common,
					kind: "rays",
					whole: recipe === "notice",
					...local(cue.size, recipe === "notice" ? 0.32 : 0.25, cue.hole),
				},
				short,
			);
			break;
		case "speed":
			base = checkExtra(
				{ ...common, kind: "parallel", size: cue.size, band: cue.band },
				short,
			);
			break;
		case "trail":
			base = checkExtra(
				{
					...common,
					kind: "trail",
					points: [],
					band: cue.band ?? 0,
					clearance: cue.clearance ?? 0,
				},
				short,
			);
			break;
		case "shiver":
			if (cue.shake) {
				within(
					id + ".shake.amplitude",
					cue.shake.amplitude,
					0,
					Math.min(...cue.radii) / 2,
				);
				within(id + ".shake.hz", cue.shake.hz, 0, fps / 2);
				within(
					id + ".shake.phase",
					cue.shake.phase ?? 0,
					-2 * Math.PI,
					2 * Math.PI,
				);
			}
			base = checkExtra(
				{
					...common,
					kind: "shiver",
					radii: cue.radii,
					amplitude: cue.amplitude ?? 0.2,
				},
				short,
			);
			break;
		default:
			if (cue.sides !== undefined) {
				listed(id + ".sides", cue.sides, 1, 8);
				if (
					cue.sides.some((side) => !Object.hasOwn(sides, side)) ||
					new Set(cue.sides).size !== cue.sides.length ||
					cue.offset !== undefined
				)
					throw new RangeError(id + ".sides");
			}
			if (cue.offset !== undefined) both(id + ".offset", cue.offset, -1e9, 1e9);
			if (cue.overlap !== undefined && cue.overlap !== "decoration")
				throw new RangeError(id + ".overlap");
			if (cue.fall !== undefined) {
				if (cue.recipe !== "tear" && cue.recipe !== "sweat")
					throw new RangeError(id + ".fall");
				within(id + ".fall", cue.fall, 0, 1e9);
			}
			base = checkExtra(
				{
					...common,
					kind: "mark",
					whole: true,
					mark: cue.recipe,
					size: cue.size,
					shape: cue.shape,
					mirror: cue.mirror,
				},
				short,
			);
	}
	const tracks = Object.entries(cue.tracks ?? {}) as [Property, Keys][];
	for (const [name, keys] of tracks) {
		const path = id + ".tracks." + name;
		if (
			!["reach", "density", "grow", "opacity", "width"].includes(name) ||
			Object.hasOwn(set, name)
		)
			throw new RangeError(path);
		listed(path, keys, 2, 1024);
		let last = -1;
		for (const pair of keys) {
			both(path, pair, 0, Math.max(1, short));
			const [t, value] = pair;
			if (t <= last || t > 1) throw new RangeError(path);
			if (name === "width")
				within(path, scale * value, Math.max(1e-6, 2 * base.rim), short * 0.05);
			else within(path, value, 0, 1);
			last = t;
		}
		if (keys[0]![0] !== 0 || last !== 1) throw new RangeError(path);
	}
	function sample(frame: number, targets: Targets, issues: Issue[]) {
		if (frame < from || frame >= until) return;
		if (!Object.hasOwn(targets, cue.target))
			throw new RangeError(id + ".target: " + cue.target);
		const target = targets[cue.target];
		if (!target || target.hidden) {
			issues.push({ id, code: "hidden" });
			return;
		}
		const { at, face } = target;
		both(id + ".at", at, -1e9, 1e9);
		const current = { ...base, at };
		if (current.kind === "trail") {
			if (!target.trail) return;
			current.points = target.trail.points;
			within(id + ".trail.opacity", target.trail.opacity, 0, 1);
		}
		if (recipe === "notice" && set.aim === undefined) {
			if (!face || (at[0] === face[0] && at[1] === face[1])) {
				issues.push({ id, code: "missingDirection" });
				return;
			}
			both(id + ".face", face, -1e9, 1e9);
			current.aim = Math.atan2(at[1] - face[1], at[0] - face[0]);
		}
		const i = frame - from,
			progress = frames > 1 ? i / (frames - 1) : 1;
		for (const [name, keys] of tracks)
			current[name] =
				interpolate(keys, progress, exponent) * (name === "width" ? scale : 1);
		const incoming = enter ? ease(i + 1, 0, enter) : 1;
		if (current.kind === "trail") current.opacity *= target.trail!.opacity;
		current.opacity *= incoming * (leave ? ease(frames - i, 0, leave) : 1);
		if (current.kind !== "mark" || current.mark === "gloom")
			current.grow *= incoming;
		if (cue.recipe === "shiver" && current.kind === "shiver" && cue.shake?.hz) {
			const { amplitude, hz, phase = 0 } = cue.shake;
			const shift = amplitude * Math.sin((2 * Math.PI * hz * i) / fps + phase);
			current.radii = [current.radii[0] + shift, current.radii[1] + shift];
		}
		if ("fall" in cue && cue.fall)
			current.at = [at[0], at[1] - cue.fall * progress ** 2];
		return current;
	}
	const mark =
		base.kind === "mark"
			? (cue as Extract<Cue, { recipe: MarkName }>)
			: undefined;
	return { cue, mark, sample };
}
function local(size: number, ratio: number, hole: Point | undefined) {
	positive("size", size);
	return {
		edge: false as const,
		size,
		hole: hole ?? ([size * ratio, size * ratio] as Point),
	};
}

/** Prepare once. Each call reads the requested frame only. A null target means out of view. */
export function comicTrack({
	version,
	seed,
	cues,
	fps = 24,
	page = standard,
	style = {},
}: Direction) {
	if (version !== 1) throw new RangeError("comic version");
	seeded(seed);
	within("fps", fps, 1, 240);
	positive("wide", page.wide);
	positive("high", page.high);
	const scale = style.widthScale ?? 1;
	within("widthScale", scale, 0.5, 2);
	listed("cues", cues, 0, 4096);
	const colors = new Map<string, Paint>();
	const steps = cues.map((cue) => {
		if (
			typeof cue.id !== "string" ||
			!cue.id.trim() ||
			cue.id.length > 128 ||
			colors.has(cue.id)
		)
			throw new RangeError("duplicate or invalid cue id");
		colors.set(cue.id, cue.paint ?? {});
		return compile(
			cue,
			Math.min(page.wide, page.high),
			scale,
			style.rim ?? 0,
			fps,
		);
	});
	const symbols = steps
		.filter(({ cue, mark }) => mark || cue.recipe === "notice")
		.sort((a, b) => order(a, b));
	function track(placements?: ReturnType<typeof arrange>) {
		function at(
			frame: number,
			targets: Targets,
			reserved: readonly Region[] = [],
		) {
			counted("frame", frame, 0, Number.MAX_SAFE_INTEGER);
			const items: Item[] = [],
				issues: Issue[] = [];
			for (const { cue, mark, sample } of steps) {
				if (frame < cue.from || frame >= cue.until) continue;
				const placement = placements?.get(cue.id);
				if (placement?.issue) {
					issues.push(placement.issue);
					continue;
				}
				const item = sample(frame, targets, issues);
				if (!item) continue;
				if (mark) {
					if (mark.sides && !placement) {
						issues.push({ id: cue.id, code: "unprepared" });
						continue;
					}
					const target = targets[cue.target]!;
					items.push(
						placeMark(
							item,
							target.radii,
							mark.offset,
							placement?.position,
							page,
							seed,
						),
					);
				} else items.push(item);
			}
			const picture = comic({ page, items, reserved }, seed);
			const kept = new Set<string>();
			const rejected = new Set<string>();
			for (const { cue, mark } of symbols) {
				const box = picture.bounds.get(cue.id);
				if (!box) continue;
				const prior = symbols.find(
					({ cue: other, mark: decoration }) =>
						kept.has(other.id) &&
						!(
							decoration?.overlap === "decoration" &&
							mark?.overlap === "decoration"
						) &&
						overlapArea(picture.bounds.get(other.id)!, box) > 0,
				);
				if (!prior) kept.add(cue.id);
				else {
					rejected.add(cue.id);
					picture.bounds.delete(cue.id);
					issues.push({ id: cue.id, code: "covered", by: prior.cue.id, frame });
				}
			}
			if (rejected.size) {
				const shown = new Set<string>();
				picture.fills = picture.fills.filter((fill) => {
					if (rejected.has(fill.id)) return false;
					shown.add(JSON.stringify([fill.id, fill.k]));
					return true;
				});
				picture.visible = shown.size;
			}
			picture.issues.push(...issues);
			return { ...picture, items };
		}
		return {
			at,
			placements,
			draw(
				c: CanvasRenderingContext2D,
				frame: number,
				targets: Targets,
				reserved: readonly Region[] = [],
			) {
				const picture = at(frame, targets, reserved);
				drawComic(c, picture, style.paint, colors);
				return picture;
			},
		};
	}
	return {
		...track(),
		prepare(read: FrameSource) {
			return track(arrange(steps, read, page, seed));
		},
	};
}
