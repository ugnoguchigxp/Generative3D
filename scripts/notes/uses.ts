/** What the scripts of the repository do with a prop: what it is mostly for. */

export type Doing = Readonly<Record<string, unknown>>;
type Script = {
	cast?: { id: string }[];
	props?: { id: string; prop?: string }[];
	stages?: Record<string, { like?: string; values?: Doing }>;
	scenes?: {
		stage?: string;
		begins?: { at?: Record<string, unknown> };
		beats: { events: Doing[] }[];
	}[];
};
const most = (often: ReadonlyMap<string, number>) =>
	[...often].toSorted((a, b) => b[1] - a[1]);
/** What a stage is asked to be that says how a thing is seen in it: colours and lamps do not. */
const telling = ["kind", "style", "wide", "deep", "high", "table", "town"];
/** Where these scripts put the things of this kind as a scene begins, and how they are looked at, what is most first. */
export function shownWith(own: string, scripts: readonly string[]) {
	const at = new Map<string, number>();
	const seen = new Map<string, number>();
	const add = (all: Map<string, number>, it: string) =>
		all.set(it, (all.get(it) ?? 0) + 1);
	for (const text of scripts) {
		const { props = [], stages = {}, scenes = [] } = JSON.parse(text) as Script;
		const ids = props.filter((it) => it.prop === own).map((it) => it.id);
		for (const { stage = "", begins, beats } of scenes)
			for (const id of ids) {
				const place = begins?.at?.[id];
				if (typeof place !== "string") continue;
				const { like = stage, values = {} } = stages[stage] ?? {};
				const made = Object.entries(values)
					.filter(([it]) => telling.includes(it))
					.map((it) => it.join(" "));
				add(
					at,
					`${like}${made.length ? `（${made.join("、")}）` : ""} の ${place}`,
				);
				for (const it of beats.flatMap((beat) => beat.events))
					if (it.do === "shot" && it.on === id)
						add(
							seen,
							["size", "from", "height"]
								.flatMap((key) => (it[key] ? [String(it[key])] : []))
								.join(" ") || "大きさの指定なし",
						);
			}
	}
	return { at: most(at), seen: most(seen) };
}
type Placed = {
	stage: string;
	like?: object;
	place: string;
	beside: string[];
};
/** Where a thing of this kind most often stands in these scripts, with the stage as it is made there, and where somebody else is. */
export function placedWith(own: string, scripts: readonly string[]) {
	const all = new Map<string, { times: number; it: Placed }>();
	for (const text of scripts) {
		const work = JSON.parse(text) as Script;
		const { cast = [], props = [], stages = {}, scenes = [] } = work;
		const ids = props.filter((it) => it.prop === own).map((it) => it.id);
		for (const { stage = "", begins: { at = {} } = {} } of scenes)
			for (const id of ids) {
				const place = at[id];
				if (typeof place !== "string") continue;
				const people = cast.map((it) => at[it.id]);
				const key = `${stages[stage]?.like ?? stage} ${place}`;
				const times = (all.get(key)?.times ?? 0) + 1;
				const beside = people.filter(
					(it): it is string => typeof it === "string" && it !== place,
				);
				const it = { stage, like: stages[stage], place, beside };
				all.set(key, { times, it: all.get(key)?.it ?? it });
			}
	}
	return [...all.values()]
		.toSorted((a, b) => b.times - a.times)
		.map(({ it }) => it);
}
/** What is done with the things of this kind in these scripts, what is done most first. */
export function doneWith(own: string, scripts: readonly string[]) {
	const often = new Map<string, number>();
	for (const text of scripts) {
		const { props = [], scenes = [] } = JSON.parse(text) as Script;
		const ids = new Set(
			props.filter((it) => it.prop === own).map((it) => it.id),
		);
		for (const it of scenes.flatMap((one) =>
			one.beats.flatMap((beat) => beat.events),
		)) {
			const { do: does, what, on, how } = it;
			const uses =
				ids.has(String(what)) || (does !== "shot" && ids.has(String(on)));
			if (!uses) continue;
			const name = [does, does === "use" ? how : undefined]
				.filter(Boolean)
				.join(" ");
			often.set(name, (often.get(name) ?? 0) + 1);
		}
	}
	return most(often);
}
