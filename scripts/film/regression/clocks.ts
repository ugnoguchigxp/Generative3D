import { join, dirname } from "node:path";
import type { Cue, Timing } from "../hayabusa/parts";
import { moments, type Plan } from "../clock";
import type { readPart } from "../json/source";
import type { Work, Choice } from "./cases";

type Point = {
	id: string;
	n: number;
	expected?: { view: string; lens?: string; cut?: number };
};
export type Scene = {
	id: string;
	points: Point[];
	answer?: {
		spec: Choice;
		first: number;
		end: number;
		wait: number;
		start: number;
		stop: number;
	};
};
const first = (time: number, fps: number) => Math.ceil(time * fps - 1e-6);
export function choiceWindow(
	spec: Choice,
	fps: number,
	previousStop: number,
	start: number,
	stop: number,
) {
	return {
		id: spec.id,
		points: spec.samples.map(({ id, fraction, offset }) => ({
			id,
			n: first(start + (stop - start) * fraction, fps) + offset,
		})),
		answer: {
			spec,
			first: first(previousStop, fps),
			end: first(stop, fps),
			wait: start - previousStop,
			start,
			stop,
		},
	};
}
function unique<T>(items: T[], label: string) {
	if (items.length !== 1) throw Error(label + " が " + items.length + "件");
	return items[0]!;
}
function checked(scene: Scene, plan: Plan) {
	const { points, answer } = scene;
	if (
		!points.length ||
		points.some(
			({ n }, i) =>
				!Number.isSafeInteger(n) ||
				n < 0 ||
				n >= plan.total ||
				(i > 0 && n <= points[i - 1]!.n),
		)
	)
		throw Error(scene.id + " の時点の重複・逆転・範囲外");
	if (
		answer &&
		!(
			answer.first >= 0 &&
			answer.first <= points[0]!.n &&
			points.at(-1)!.n < answer.end &&
			answer.end <= plan.total
		)
	)
		throw Error(scene.id + " の区間外");
	return scene;
}
export function hayabusa(
	work: Extract<Work, { clock: "hayabusa" }>,
	plan: Plan,
	cues: Cue[],
	lengths: Record<string, number>,
) {
	const table = new Map(cues.map((c) => [c.id, c]));
	if (table.size !== cues.length) throw Error("台詞IDの重複");
	for (const [i, c] of cues.entries()) {
		if (!(
			Number.isFinite(c.end) &&
			c.start >= 0 &&
			c.start < c.stop &&
			c.stop <= c.end &&
			(!i || cues[i - 1]!.end <= c.start)
		))
			throw Error(c.id + " の時刻");
	}
	function measured(id: string, text: string) {
		const c = table.get(id),
			seconds = lengths[id];
		if (!c || c.text !== text) throw Error(id + " の本文");
		if (!(
			seconds &&
			seconds > 0 &&
			Math.abs(c.stop - c.start - seconds) <= 0.00001
		))
			throw Error(id + " の実測尺");
		return c;
	}
	return work.scenes.map((s) => {
		const { id } = s;
		if ("text" in s) {
			const c = measured(s.cue, s.text),
				n = first(c.start, plan.fps);
			return checked(
				{
					id,
					points: [
						{ id: "before", n: n - 1 },
						{ id: "start", n },
						{ id: "middle", n: first((c.start + c.stop) / 2, plan.fps) },
					],
				},
				plan,
			);
		}
		const [prev, c, next] = s.context.map((v) => measured(v.id, v.text)) as [
			Cue,
			Cue,
			Cue,
		];
		if (
			cues.indexOf(c) !== cues.indexOf(prev) + 1 ||
			cues.indexOf(next) !== cues.indexOf(c) + 1
		)
			throw Error(id + " の台詞の順");
		return checked(choiceWindow(s, plan.fps, prev.stop, c.start, c.stop), plan);
	});
}
type Beat = {
	view: string;
	start: number;
	end: number;
	cuts: { from: number; to: number; lens: string }[];
};
export function extraFiles(work: Work) {
	const dir = dirname(work.entry);
	const paths = work.clock === "train" ? ["motion"] : ["timing"];
	if (work.clock === "hayabusa") paths.push("lengths", "script");
	if (work.clock === "six-wheels") paths.push("cuts-d", "drive", "places");
	return paths.map((name) => join(dir, name + ".json"));
}
export async function resolveScenes(
	work: Work,
	plan: Plan,
	read: typeof readPart,
	root: string,
	only?: string,
) {
	if (plan.fps !== work.fps) throw Error("fps " + plan.fps);
	const selected = (s: { id: string }) =>
		!only || work.clock + "." + s.id === only;
	const dir = dirname(work.entry),
		clock = join(dir, "timing.json");
	const frame = (sec: number) => first(sec, plan.fps);
	if (work.clock === "hayabusa") {
		const { cues } = await read<Timing>(clock);
		return hayabusa(
			{ ...work, scenes: work.scenes.filter(selected) },
			plan,
			cues,
			await Bun.file(join(root, dir, "lengths.json")).json(),
		);
	}
	if (work.clock === "train")
		return work.scenes.filter(selected).map(({ id, seconds }) => {
			const n = moments(plan, { at: String(seconds) })[0]!;
			return checked(
				{
					id,
					points: [
						{ id: "before", n: n - 1 },
						{ id: "at", n },
						{ id: "after", n: n + 1 },
					],
				},
				plan,
			);
		});
	if (work.clock === "six-wheels") {
		const cuts = await read<Record<string, number>>(join(dir, "cuts-d.json"));
		return work.scenes.filter(selected).map(({ id, events }) =>
			checked(
				{
					id,
					points: events.flatMap((key) => {
						const n = frame(cuts[key]!);
						return [
							{ id: key + "-before", n: n - 1 },
							{ id: key, n },
						];
					}),
				},
				plan,
			),
		);
	}
	const { beats } = await read<{ beats: Beat[] }>(clock);
	if (work.clock === "pascal")
		return work.scenes.filter(selected).map(({ id, before, after }) => {
			const b = unique(
				beats.filter(
					(b, i) => b.view === after && beats[i - 1]?.view === before,
				),
				id,
			);
			if (beats[beats.indexOf(b) - 1]!.end !== b.start)
				throw Error("カットの隙間 " + id);
			const n = frame(b.start);
			return checked(
				{
					id,
					points: [
						{ id: "before", n: n - 1, expected: { view: before } },
						{ id: "after", n, expected: { view: after } },
						{
							id: "middle",
							n: frame((b.start + b.end) / 2),
							expected: { view: after },
						},
					],
				},
				plan,
			);
		});
	const all = beats.flatMap((b) => b.cuts.map((c) => ({ ...c, view: b.view })));
	return work.scenes.filter(selected).map(({ id, view, lens }) => {
		const { from, to } = unique(
			all.filter((c) => c.view === view && c.lens === lens),
			id,
		);
		const points = [from - 1, from, to - 1, to].map((n, i) => {
			const c = unique(
				all.filter((c) => c.from <= n && n < c.to),
				id + " #" + n,
			);
			return {
				id: ["before", "in", "out", "after"][i]!,
				n,
				expected: { view: c.view, cut: c.from, lens: c.lens },
			};
		});
		return checked({ id, points }, plan);
	});
}
export function numbers(s: Scene) {
	return s.answer
		? Array.from(
				{ length: s.answer.end - s.answer.first },
				(_, i) => s.answer!.first + i,
			)
		: s.points.map((p) => p.n);
}
