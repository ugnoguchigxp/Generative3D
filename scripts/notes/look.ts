/** Scripts that show a model from all sides, near, in use, and beside a person: to be looked at before a word is written. */
import { check } from "../../src/play";
import { registered } from "../play/registered";
import { runsOf } from "./guides";
import { known, planOf, read, usedIn, wardrobeOf } from "./known";
import { placedWith } from "./uses";

type Shot = Record<string, unknown>;
type Choices = readonly (string | number)[];
type Beat = readonly Shot[];
/** Seconds of one that stays (`long`), and so many of them at most after one another. */
const LONG = 2.5;
const MOST = 20;
/** A picture that stays long enough to be taken. */
const still = (shot: Shot): Beat => [
	{ do: "shot", ...shot },
	{ do: "wait", long: "long" },
];
const sceneOf = (
	id: string,
	stage: string,
	at: Record<string, string>,
	beats: readonly Beat[],
) => ({
	id,
	title: id,
	stage,
	time: "day",
	seen: "as-film",
	begins: { at },
	beats: beats.map((events, i) => ({
		id: `${id}b${i}`,
		events: events.map((it, k) => ({ id: `${id}b${i}e${k}`, ...it })),
	})),
});
const persons = [
	{ id: "ann", name: "アン", person: { seed: 1, sex: 0, age: 30 } },
	{ id: "ben", name: "ベン", person: { seed: 2, sex: 1, age: 32 } },
];
const scriptOf = (scenes: readonly unknown[], rest: object = {}) => ({
	format: 2,
	title: "見本",
	seed: 1,
	cast: persons,
	props: [],
	...rest,
	scenes,
});
const fits = <T>(it: T) =>
	check(it, registered).faults.length ? undefined : it;

/** All its places to look from, and two who talk: whether what the stage is there for is still seen behind them. */
function stageLook(own: string) {
	const { shots, marks } = known.stages[own]!;
	const all = sceneOf(
		"s1",
		own,
		{},
		Object.keys(shots).map((shot) => still({ shot })),
	);
	const talk = [
		{ on: "ann", with: "ben" },
		{ on: "ann", with: "ben", how: "over-shoulder" },
		{ on: "ben", with: "ann", how: "over-shoulder" },
	].map(still);
	const names = Object.keys(marks);
	for (const [i, ann] of names.entries())
		for (const ben of names.slice(i + 1)) {
			const it = fits(scriptOf([all, sceneOf("s2", own, { ann, ben }, talk)]));
			if (it) return it;
		}
	return fits(scriptOf([all]));
}
function stageChoices(own: string, value: string, of: Choices) {
	const stage = known.stages[own]!;
	return fits(
		scriptOf(
			of.map((it, i) => {
				const as = stage.as?.({ [value]: it }) ?? stage;
				const more = Object.keys(as.shots).filter((one) => !stage.shots[one]);
				return sceneOf(
					`s${i}`,
					`v${i}`,
					{},
					[as.opening, ...more].map((shot) => still({ shot })),
				);
			}),
			{
				stages: Object.fromEntries(
					of.map((it, i) => [
						`v${i}`,
						{ name: String(it), like: own, values: { [value]: it } },
					]),
				),
			},
		),
	);
}
const spellLook = (own: string, value?: string, of?: Choices) =>
	fits(
		scriptOf(
			(of ?? [undefined]).map((it, i) =>
				sceneOf(`s${i}`, "stone-square", { ann: "square", ben: "tower" }, [
					[
						{ do: "shot", on: "ann", with: "ben", size: "whole" },
						{
							do: "cast",
							who: "ann",
							how: own,
							on: "ben",
							...(it !== undefined && { values: { [value!]: it } }),
						},
					],
				]),
			),
		),
	);

/**
 * Where things are shown, who stands where, and where they are: within reach, further off, and on the water for what only
 * drifts. First where the camera takes the front of a thing for its front: that is so only where those who watch are at +Z.
 */
const grounds = [
	["stone-town", "centre", "centre"],
	["stone-town", "centre", "right"],
	["stone-square", "square", "square"],
	["stone-square", "square", "tower"],
	["bascule-bridge", "left-bank", "upriver"],
] as const;
/** From how near a thing so many metres large is seen well, and all of it. */
const nearOf = (metres: number) =>
	metres < 0.4 ? "close" : metres < 0.8 ? "chest" : "whole";

function propLook(own: string, value?: string, of?: Choices) {
	const { can, uses, room } = known.props[own]!;
	const opens = can.includes("comeOpen")
		? "comeOpen"
		: can.includes("open")
			? "open"
			: uses?.includes("open")
				? "use"
				: undefined;
	const usual = room?.({});
	// (What one walks on takes no room, however large it is.)
	const flat = usual?.size[0] === 0;
	const near = nearOf(flat ? 1 : Math.max(...(usual?.size ?? [1])));
	const small = near !== "whole";
	/** So many pictures of it once it is said to have opened: most of what it shows comes only then, and to its end. */
	const after = (chosen?: string | number) => {
		const runs = runsOf(own);
		const asked = chosen ?? known.props[own]!.values?.does?.usual;
		const some = runs.filter(({ kind }) => kind === String(asked));
		const ends = (some.length ? some : runs).map(({ seconds }) => seconds);
		return Math.min(MOST, Math.max(4, Math.ceil(Math.max(0, ...ends) / LONG)));
	};
	/** As it opens, or goes: from its beginning to its end. Whoever opens it with a hand is not to hide it, and what is in it is seen from above. */
	const opened = (id: string, chosen?: string | number): Beat[] =>
		opens === "comeOpen"
			? [
					[
						{ do: "shot", on: id, size: near },
						{ do: opens, what: id },
					],
					...Array.from({ length: after(chosen) }, () =>
						still({ on: id, size: near }),
					),
				]
			: opens
				? [
						[
							{ do: "shot", on: "ann", with: id, size: "whole" },
							{
								do: opens,
								what: id,
								who: "ann",
								...(opens === "use" && { how: "open" }),
							},
						],
						still({ on: id, size: near }),
						still({ on: id, size: near, height: "above" }),
					]
				: [];
	const [here, there, square, tower, water] = grounds;
	// (Away from the person if it can be: at one mark a thing is turned to the person, who then stands before its front.)
	const places =
		can.includes("drift") && !can.includes("pickUp")
			? [water, tower]
			: [there, here, tower, square];
	const tried = [true, false].flatMap((opening) =>
		places.map(([stage, ann, it]) => {
			const scene = (i: number, id: string, beats: readonly Beat[]) =>
				sceneOf(`s${i}`, stage, { ann, [id]: it }, beats);
			return of
				? scriptOf(
						of.map((one, i) =>
							scene(i, `it${i}`, [
								still({ on: `it${i}`, size: near }),
								...(opening ? opened(`it${i}`, one) : []),
							]),
						),
						{
							props: of.map((one, i) => ({
								id: `it${i}`,
								name: String(one),
								prop: own,
								values: {
									...written(own),
									...along(own, value!, of),
									[value!]: one,
								},
							})),
						},
					)
				: scriptOf(
						[
							scene(1, "it", [
								...["front", "side", "back"].map((from) =>
									still({ on: "it", size: near, from }),
								),
								still({ on: "it", size: small ? "whole" : "close" }),
								still({ on: "ann", with: "it", size: "whole" }),
								...(opening ? opened("it") : []),
							]),
						],
						{ props: [{ id: "it", name: "物", prop: own }] },
					);
		}),
	);
	return tried.find(fits);
}

/** Where works have it, or else in a room: from how near all of it is seen there, and beside somebody. */
export function lookThere(name: string) {
	const plan = planOf(name);
	if (plan?.kind !== "props") return;
	const { own } = plan;
	const opens = known.props[own]!.can.includes("comeOpen");
	const near = ["whole", "knees", "chest", "close"];
	const beats: Beat[] = [
		still({ on: "it", size: "whole" }),
		...(opens
			? [
					[
						{ do: "shot", on: "it", size: "chest" },
						{ do: "comeOpen", what: "it" },
					],
				]
			: []),
		...near.map((size) => still({ on: "it", size })),
		still({ on: "ann", with: "it", size: "whole" }),
	];
	// (Its table would stand before what is large.)
	const large = Math.max(...(known.props[own]!.room?.({})?.size ?? [1])) > 1.5;
	const hall = large && { wide: 12, deep: 10, high: 4 };
	const values = { table: "none", ...hall };
	const room = { name: "部屋", like: "room", values };
	const inRoom = {
		stage: "heya",
		like: room,
		place: "floor-middle",
		beside: ["floor-middle-beside"],
	};
	const inWorks = placedWith(own, usedIn("props", own).map(read));
	const tried = [...inWorks, inRoom].flatMap(({ stage, like, place, beside }) =>
		[`${place}-beside`, ...new Set(beside)].map((ann) =>
			scriptOf([sceneOf("s1", stage, { ann, it: place }, beats)], {
				...(like && { stages: { [stage]: like } }),
				cast: persons.slice(0, 1),
				props: [{ id: "it", name: "物", prop: own }],
			}),
		),
	);
	return tried.find(fits);
}

/** What can be done with it that such a script does not show: whoever writes of it has to try that. */
export function unseen(name: string, look: unknown) {
	const plan = planOf(name);
	if (plan?.kind !== "props") return [];
	const { can, uses = [], wears } = known.props[plan.own]!;
	const text = JSON.stringify(look);
	const moves = [...can, ...uses].some((it) => /^(?:comeO|o)pen$/.test(it));
	const opened = /"do":"(?:comeOpen|open|use)"/.test(text);
	return [
		...(moves && !opened ? ["open"] : []),
		...(can.includes("pickUp") ? ["pickUp"] : []),
		...uses.filter((it) => !["open", "close"].includes(it)),
		...(wears ? ["wears"] : []),
	];
}

/** All that one may choose there; of a number its least, what it is if nobody asks, and its most. */
function choicesOf(name: string, value: string): Choices | undefined {
	const { kind, own } = planOf(name)!;
	const it = known[kind][own]!.values?.[value];
	if (!it) return;
	if ("of" in it) return it.of;
	return "least" in it
		? [...new Set([it.least, Number(it.usual), it.most])]
		: undefined;
}
/** Something to read, on what has nothing written on it until one asks: how it is written is not to be seen without. */
const written = (own: string) =>
	Object.fromEntries(
		Object.entries(known.props[own]!.values ?? {})
			.filter(([, it]) => "longest" in it && it.usual === "")
			.map(([name]) => [name, "見本の字"]),
	);

/** What else has to be asked for, so that this value has any say: a rig is only seen on a boat with sails. */
function along(own: string, value: string, of: Choices) {
	const { room, values = {} } = known.props[own]!;
	const sizeOf = (asked: Record<string, unknown>) =>
		JSON.stringify(room?.(asked).size);
	const sizes = (more: Record<string, unknown>) =>
		new Set(of.map((one) => sizeOf({ ...more, [value]: one }))).size;
	// (What one walks on is but so high: its size says nothing of what is to be seen on it.)
	if (!room || !room({}).size[0] || sizes({}) > 1) return {};
	// (Only what makes it larger or smaller by itself: to try all pairs of a rug takes half a minute.)
	const usual = sizeOf({});
	return (
		Object.entries(values)
			.flatMap(([other, it]) =>
				other !== value && "of" in it
					? it.of.map((one) => ({ [other]: one }))
					: [],
			)
			.find((more) => sizeOf(more) !== usual && sizes(more) > 1) ?? {}
	);
}

/** With the name of one of its values it shows what there is to choose there, one after the other. */
export function lookAt(name: string, value?: string) {
	const world = wardrobeOf(name);
	if (world && !value) {
		const actor = {
			id: "actor",
			name: "演者",
			person: { seed: 1, costume: world.name },
		};
		return fits(
			scriptOf(
				[
					sceneOf(
						"s1",
						"stone-town",
						{ actor: "centre" },
						["whole", "chest"].map((size) => still({ on: "actor", size })),
					),
				],
				{ cast: [actor] },
			),
		);
	}
	const plan = planOf(name);
	if (!plan) return;
	const { kind, own } = plan;
	const of = value ? choicesOf(name, value) : undefined;
	if (value && !of) return;
	if (kind === "spells") return spellLook(own, value, of);
	if (kind === "props") return propLook(own, value, of);
	return of ? stageChoices(own, value!, of) : stageLook(own);
}
