/** Choreography is specified by the encounters, not by pairs fixed for the shot.
 * Each contact supplies two footprints. Between contacts either soldier can
 * circle, change opponent, advance through a breach or break away. */
import { smooth } from "../../src/algorithms/vector";
import type { Score, Soldier } from "./orders";

type Stroke = "thrust" | "butt";
type Answer = "beat" | "reel" | "twist" | "knees";
type Key = [second: number, x: number, z: number, heading: number];
export type Melee = {
	paths: [soldier: number, from: number, ...via: Key[]][];
	blows: [
		second: number,
		by: number,
		to: number,
		stroke: Stroke,
		answer: Answer,
		x: number,
		z: number,
		heading: number,
	][];
};
type Motion = Stroke | "beat" | "wide" | "reel" | "guard";
type Cue = { at: number; move: Motion };
export type Fight = { path: Key[]; cues: Cue[]; steps: number[] };
type Body = { x: number; z: number; yaw: number; down: number };
type Locate = (p: Soldier, t: number) => Body;
const rad = Math.PI / 180;
export function position(f: Fight, time: number) {
	const k = f.path.findLastIndex((v) => v[0] <= time);
	if (k < 0) return;
	const [start, x, z, yaw] = f.path[k]!;
	const [end, ex, ez, ey] = f.path[k + 1] ?? f.path[k]!;
	const span = end - start;
	const s = span ? (time - start) / span : 0;
	const u = 0.47 * s + 0.53 * smooth(0, 1, s);
	const turn = (ey - yaw) * rad;
	const heading =
		yaw * rad +
		Math.atan2(Math.sin(turn), Math.cos(turn)) *
			smooth(0, Math.min(span || 1, 0.63), time - start);
	const cue = f.cues.find((c) => time >= c.at - 0.49 && time < c.at + 0.55);
	const pace = span ? Math.hypot(ex - x, ez - z) / span : 0;
	// Run the step cycle backwards while giving ground.
	const stride =
		f.steps[k]! + u * ((f.steps[k + 1] ?? f.steps[k]!) - f.steps[k]!);
	return {
		x: x + (ex - x) * u,
		z: z + (ez - z) * u,
		yaw: heading,
		move: cue?.move ?? "guard",
		delta: cue ? time - cue.at : 0,
		pace,
		stride,
	};
}
export type Offset = { start: number; values: Float32Array };
export function shift(o: Offset | undefined, t: number) {
	if (!o || t < o.start) return;
	const f = Math.min((t - o.start) * 30, o.values.length / 2 - 1);
	const n = Math.floor(f),
		a = 2 * n,
		b = Math.min(a + 2, o.values.length - 2),
		s = f - n;
	return {
		x: o.values[a]! * (1 - s) + o.values[b]! * s,
		z: o.values[a + 1]! * (1 - s) + o.values[b + 1]! * s,
	};
}
// Precompute small sidesteps once. Keep the two participants planted at a
// scripted contact, and carry a sidestep forward so runners pass on one side.
function separate(all: Soldier[], locate: Locate, start: number, end: number) {
	const frames = Math.ceil((end - start) * 30) + 1;
	const tracks = all.map(() => new Float32Array(2 * frames));
	const live = all.flatMap((p, i) =>
		(p.fall ?? Infinity) > start
			? [{ p, i, x: 0, z: 0, dx: 0, dz: 0, free: 1 }]
			: [],
	);
	for (let n = 0; n < frames; n++) {
		const t = start + n / 30;
		const here = live.filter(({ p }) => (p.fall ?? Infinity) >= t);
		for (const a of here) {
			const { p } = a,
				loc = locate(p, t);
			a.x = loc.x;
			a.z = loc.z;
			const impact =
				p.resist?.impact ??
				(p.sprint?.victim !== undefined ? p.sprint.impact : -Infinity);
			const fixed =
				Math.abs(t - impact) < 0.46 ||
				p.fight?.cues.some((c) => Math.abs(c.at - t) < 0.19);
			a.free = fixed ? 0 : p.fight ? 0.34 : 1;
			const decay = fixed
				? 0
				: p.fight?.cues.some((c) => Math.abs(c.at - t) < 0.38)
					? 0.55
					: 0.86;
			a.dx *= decay;
			a.dz *= decay;
		}

		for (let step = 0; step < 10; step++) {
			here.sort((a, b) => a.x + a.dx - b.x - b.dx);
			let solved = true;
			for (const [j, a] of here.entries())
				for (let k = j - 1; k >= 0; k--) {
					const b = here[k]!;
					if (a.x + a.dx - b.x - b.dx > 1.3) break;
					const z = a.z + a.dz - b.z - b.dz;
					if (Math.abs(z) > 0.67) continue;
					const x = a.x + a.dx - b.x - b.dx;
					const d = Math.hypot(x, z),
						sum = a.free + b.free;
					if (d >= 0.66 || !sum) continue;
					const push = (0.66 - d) / sum,
						ux = d ? x / d : 0,
						uz = d ? z / d : 1;
					a.dx += ux * push * a.free;
					a.dz += uz * push * a.free;
					b.dx -= ux * push * b.free;
					b.dz -= uz * push * b.free;
					if (d < 0.63) solved = false;
				}
			if (solved) break;
		}
		for (const a of here) {
			tracks[a.i]![2 * n] = a.dx;
			tracks[a.i]![2 * n + 1] = a.dz;
		}
	}
	for (const [i, values] of tracks.entries())
		if (values.some(Boolean)) all[i]!.offset = { start, values };
}
export function engage(score: Score, all: Soldier[], locate: Locate) {
	const m = score.melee;
	if (!m) return;
	let start = score.duration;
	for (const [i, from, ...keys] of m.paths) {
		const p = all[i];
		if (
			!p ||
			p.fall !== undefined ||
			p.commands ||
			p.fight ||
			!(from >= 0 && from < score.duration) ||
			from < (p.again ?? p.fire ?? 0) ||
			(p.sprint?.victim !== undefined && from < p.sprint.impact + 0.35)
		)
			throw Error("白兵戦の開始 " + i);
		p.flee = undefined;
		const a = locate(p, from);
		p.fight = {
			path: [[from, a.x, a.z, a.yaw / rad], ...keys],
			cues: [],
			steps: [0],
		};
		start = Math.min(start, from);
	}
	for (const [at, by, to, stroke, answer, x, z, yaw] of m.blows) {
		const a = all[by],
			b = all[to];
		if (
			!a?.fight ||
			!b?.fight ||
			a.unit === b.unit ||
			at >= score.duration ||
			!["thrust", "butt"].includes(stroke) ||
			!["beat", "reel", "knees", "twist"].includes(answer) ||
			(stroke === "butt" && answer === "beat")
		)
			throw Error("白兵戦の相手");
		const blocked = answer === "beat";
		const reach = stroke === "butt" ? 0.91 : blocked ? 2.406 : 2.035;
		const foot = (second: number, d: number, angle: number): Key => [
			second,
			x + Math.sin(yaw * rad) * d,
			z + Math.cos(yaw * rad) * d,
			angle,
		];
		const near = -reach / 2,
			far = reach / 2;
		a.fight.cues.push({ at, move: blocked ? "wide" : stroke });
		b.fight.cues.push({ at, move: blocked ? "beat" : "reel" });
		a.fight.path.push(
			foot(at - 0.33, near - 0.39, yaw),
			foot(at, near, yaw),
			foot(
				at + 0.27,
				near + (blocked ? -0.095 : 0.057),
				yaw + (blocked ? -15 : 2),
			),
		);
		b.fight.path.push(
			foot(at - 0.29, far + 0.095, yaw + 180),
			foot(at, far, yaw + 180),
		);
		if (answer === "twist" || answer === "knees") {
			if (b.fall !== undefined) throw Error("白兵戦の二重被撃");
			b.fall = at + 0.026;
			b.style = answer;
		} else
			b.fight.path.push(
				foot(
					at + 0.32,
					far + (blocked ? -0.07 : 0.425),
					yaw + 180 + (blocked ? 11 : -25),
				),
			);
	}
	for (const [i, p] of all.entries()) {
		if (!p.fight) continue;
		const { path, cues } = p.fight;
		const first = path[0]!;
		path.sort((a, b) => a[0] - b[0]);
		cues.sort((a, b) => a.at - b.at);
		if (
			first !== path[0] ||
			path.some(
				(v, j) =>
					!v.every(Number.isFinite) ||
					(j > 0 && v[0] <= path[j - 1]![0]) ||
					v[0] > (p.fall ?? Infinity),
			) ||
			cues.some((c, j) => j > 0 && c.at - cues[j - 1]!.at < 1.04)
		)
			throw Error("白兵戦の時刻 " + i);
		const { steps } = p.fight;
		for (let j = 1; j < path.length; j++) {
			const [, x, z, angle] = path[j]!,
				[, px, pz] = path[j - 1]!;
			const dx = x - px,
				dz = z - pz;
			const direction = dx * Math.sin(angle * rad) + dz * Math.cos(angle * rad);
			steps.push(steps[j - 1]! + (direction < 0 ? -1 : 1) * Math.hypot(dx, dz));
		}
	}
	separate(all, locate, Math.floor(start), score.duration);
}
