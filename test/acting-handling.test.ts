/** Somebody at a table has their fingers at what goes there by itself: with it all the way, without a leap, and with their head over the table. */
import { expect, test } from "bun:test";
import { acting } from "../src/acting/act";
import { registered } from "../scripts/play/registered";
import { check, sceneAt, timetables } from "../src/play";
import { withOwn } from "../src/play/own-stages";
import type { PersonDrawn } from "../src/player";
import { placing } from "../src/player/places";
import { drawnModel } from "../src/props/modelled";
import { asked, FRAME, placed, player } from "./acting.fixture";

/** Tall, short, heavy, old, and two as they come. */
const people = [0, 5, 20, 21, 22, 23].map((i) => ({
	who: asked[i]!,
	...player(asked[i]!),
}));
const small = people[2]!;
const [THING, ONE] = ["thing", "one"];

/** They sit at a table with that before them, and do with it what is to be done. */
function worked(
	{ who, built }: (typeof people)[number],
	prop:
		| "labbalance"
		| "sixgrains"
		| "meltdish"
		| "carddesk"
		| "cardcross"
		| "planpad"
		| "bookingpad"
		| "skinmodel"
		| "colourkit"
		| "bookingdesk"
		| "proposals"
		| "copybook",
	values: Record<string, unknown>,
) {
	const beats = [
		{
			id: "a",
			events: [
				{ id: "sit", do: "sit", who: ONE, on: "table-seat", already: true },
				{ id: "wait", do: "wait", long: "short" },
			],
		},
	];
	const events = [
		{ id: "show", do: "comeOpen", what: THING },
		{ id: "hand", do: "gesture", who: ONE, how: "handle", to: THING },
		// (It is told of for as long as there is something to do.)
		{
			id: "told",
			do: "narrate",
			text: "手が、机の上の物を、一つずつ動かしていきます。".repeat(5),
		},
	];
	const at = { [ONE!]: "behind-table", [THING!]: "behind-table" };
	const judged = check(
		{
			format: 2,
			title: "",
			seed: 1,
			cast: [{ id: ONE, name: "", person: who }],
			props: [{ id: THING, name: "", prop, values }],
			stages: {
				own: { name: "", like: "room", values: { table: "wood" } },
			},
			scenes: [
				{
					id: "s",
					title: "",
					stage: "own",
					time: "day",
					seen: "as-film",
					begins: { at },
					beats: [...beats, { id: "b", events }],
				},
			],
		},
		registered,
	);
	expect(judged.faults.map((it) => it.why)).toEqual([]);
	if (!judged.work) throw new Error("that is no work");
	const table = timetables(judged, registered, {
		bodies: { [ONE!]: built.body },
	})[0]!;
	const thing = drawnModel(prop)(values);
	const stage = withOwn(judged.work, registered).stages[table.stage]!;
	const places = placing(
		stage,
		{ groundAt: () => 0, waterAt: () => 0 },
		new Map([
			[ONE!, { eyes: built.eyes, stature: built.stature } as PersonDrawn],
		]),
		new Map([[THING!, thing]]),
	);
	const act = acting(built);
	const done = table.events.find(({ id }) => id === "hand")!;
	return {
		from: done.from,
		to: Math.min(done.to, table.to),
		at(second: number) {
			const scene = sceneAt(table, second);
			const things = new Map([...scene.things].filter(([id]) => id === THING));
			thing.runs?.(second - done.from);
			const { around } = places({ ...scene, things }, second);
			const { joint } = placed(
				{ built },
				act(scene.people.get(ONE!)!, second, around),
			);
			const [thumb, finger] = ["thumb_4", "index_4"].map((it) =>
				joint(`right_hand_${it}`),
			);
			return {
				tips: thumb!.lerp(finger!, 0.5),
				wrist: joint("right_hand"),
				head: joint("head"),
				goal: around.handled?.(THING!),
				seat: joint("hips"),
			};
		},
	};
}

const works = [
	["labbalance", { does: "weighs-again" }],
	["sixgrains", {}],
	["meltdish", {}],
	["carddesk", { does: "strewn" }],
	["carddesk", { does: "next" }],
	["carddesk", { does: "germanium" }],
	["carddesk", { does: "shifts" }],
	["cardcross", {}],
	["proposals", {}],
	["planpad", {}],
	["copybook", {}],
	["bookingpad", {}],
	["skinmodel", { does: "lay-sheet" }],
	["skinmodel", { does: "roll-film" }],
	["colourkit", {}],
	["bookingdesk", { does: "post-slip" }],
	["bookingdesk", { does: "take-slip" }],
] as const;
test.each(works)(
	"the fingers go with it, and nothing leaps: %s %p",
	(prop, values) => {
		let [off, wrist, head, low] = [0, 0, 0, Infinity];
		let seen = 0;
		for (const one of people) {
			const it = worked(one, prop, values);
			let last: ReturnType<typeof it.at> | undefined;
			for (let t = it.from - 2 * FRAME; t < it.to; t += 2 * FRAME) {
				const now = it.at(t);
				const { goal } = now;
				// (The smallest of them has too short an arm for what lies furthest off.)
				if (goal && goal.much > 0.999 && goal.grips > 0.999 && one !== small) {
					off = Math.max(off, now.tips.distanceTo(goal.at));
					seen++;
				}
				if (last) {
					wrist = Math.max(wrist, now.wrist.distanceTo(last.wrist));
					head = Math.max(head, now.head.distanceTo(last.head));
				}
				low = Math.min(low, now.head.y - 0.72);
				last = now;
			}
		}
		if (process.env.ACTING) console.log(prop, { off, wrist, head, low, seen });
		expect(seen).toBeGreaterThan(60);
		expect(off).toBeLessThan(0.03);
		// (Of two frames: they reach for it, and look up.)
		expect(wrist).toBeLessThan(0.09);
		expect(head).toBeLessThan(0.04);
		expect(low).toBeGreaterThan(0.12);
	},
);

test("a hand handles only what runs, has something for it to do, and is before them", () => {
	const kinds = (
		values: Record<string, unknown>,
		opens: "before" | "with" | "never",
		stands = "behind-table",
	) => {
		const open = { id: "show", do: "comeOpen", what: "it" };
		const hand = {
			id: "hand",
			do: "gesture",
			who: "one",
			how: "handle",
			to: "it",
		};
		const pause = { id: "pause", do: "wait", long: "short" };
		return check(
			{
				format: 2,
				title: "",
				seed: 1,
				cast: [{ id: "one", name: "", person: {} }],
				props: [{ id: "it", name: "", prop: "carddesk", values }],
				scenes: [
					{
						id: "s",
						title: "",
						stage: "room",
						time: "day",
						seen: "as-film",
						begins: { at: { one: stands, it: "behind-table" } },
						beats: [
							{ id: "a", events: [opens === "before" ? open : pause] },
							// (In whichever order they are written.)
							{ id: "b", events: [hand, ...(opens === "with" ? [open] : [])] },
						],
					},
				],
			},
			registered,
		).faults.map(({ kind }) => kind);
	};
	expect(kinds({ does: "next" }, "with")).toEqual([]);
	expect(kinds({ does: "next" }, "before")).toEqual([]);
	expect(kinds({ does: "next" }, "never")).toEqual(["atRest"]);
	expect(kinds({ does: "open" }, "with")).toEqual(["atRest"]);
	expect(kinds({ does: "next" }, "with", "inside-door")).toEqual(["apart"]);
});
