/** A child acts as others do, on their own scale; what they hold stays as large as it is, and lies in their hands. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { Group, type Object3D, Vector3 } from "three";
import { readModel } from "../src/people/model";
import { bodiesOf, castOf, createActors } from "../src/acting";
import { large, largeBody } from "../src/acting/giants";
import { sizeOf } from "../src/people";
import { enlarging, largeness } from "../src/acting/small";
import { made } from "../scripts/play/made";
import { misasked } from "../scripts/play/asked";
import { registered } from "../scripts/play/registered";
import { STROKES } from "../src/algorithms/strokes";
import { check, type PersonNow, sceneAt, timetables } from "../src/play";
import { RAISED } from "../src/play/digging";
import type { Around, PersonDrawn, PropDrawn } from "../src/player";
import { setting } from "../src/player/scene";
import { createDughole } from "../src/props/dughole";
import { drawnBy } from "../src/props/made-drawn";

const file = join(import.meta.dir, "../src/people/assets/people.bin");
const model = readModel(await Bun.file(file).bytes());
// (What is painted on eyes and lips is of no matter here, and jsdom paints nothing.)
const pens = () => new Proxy({}, { get: () => () => ({}), set: () => true });
HTMLCanvasElement.prototype.getContext = pens as never;
globalThis.OffscreenCanvas = class {
	getContext = pens;
} as never;
const actors = createActors(model);
const child = { seed: 5, age: 6 };
const adult = { seed: 5, age: 30 };
const small = sizeOf(castOf(child));

type Event = Record<string, unknown>;
/** Two on an even floor, with things: the whole of it as it is shown. */
function shown(
	[one, two]: [Event, Event],
	/** One after the other; those of a list at once. */
	events: (Event | Event[])[],
	props: Record<string, string>,
) {
	const people = new Map<string, PersonDrawn>([
		["one", actors.person(one)],
		["two", actors.person(two)],
	]);
	const things = new Map<string, PropDrawn>(
		Object.keys(props).map((id) => [
			id,
			id === "dughole" ? createDughole() : drawnBy(made[id]!.make)({}),
		]),
	);
	const judged = check(
		{
			format: 2,
			title: "",
			seed: 1,
			cast: [
				{ id: "one", name: "", person: one },
				{ id: "two", name: "", person: two },
			],
			props: Object.keys(props).map((id) => ({ id, name: "", prop: id })),
			scenes: [
				{
					id: "s",
					title: "",
					stage: "stone-square",
					time: "day",
					begins: { at: { one: "square", two: "square-beside", ...props } },
					beats: events.map((event, i) => ({
						id: `b${i}`,
						events: [event]
							.flat()
							.map((it, k) => ({ id: k ? `e${i}-${k}` : `e${i}`, ...it })),
					})),
				},
			],
		},
		registered,
	);
	if (!judged.work || judged.faults.length)
		throw new Error(JSON.stringify(judged.faults));
	const [table] = timetables(judged, registered, {
		bodies: Object.fromEntries([...people].map(([id, { body }]) => [id, body])),
	});
	const there = setting({
		table: table!,
		plan: registered.stages["stone-square"]!,
		stage: { groundAt: () => 0, waterAt: () => 0 } as never,
		people,
		things,
	} as never);
	const bone = (id: string, name: string) => {
		let found: Object3D | undefined;
		people.get(id)!.object.traverse((it) => {
			if (it.name === name) found = it;
		});
		people.get(id)!.object.updateMatrixWorld(true);
		return new Vector3().setFromMatrixPosition(found!.matrixWorld);
	};
	return {
		events: table!.events,
		seconds: table!.to,
		/** Has all stand as they do so far through an event. */
		at(event: number, part: number) {
			const { from, to } = table!.events[event]!;
			const second = Math.min(to - 1e-4, from + (to - from) * part);
			there.set(second);
			return sceneAt(table!, second);
		},
		bone,
		people,
		things,
	};
}
/** Metres from each wrist to the nearest place for a palm on what is held: it may be the wrong way round in them. */
function wristsOff(it: ReturnType<typeof shown>, id: string, what: string) {
	const { object, grips } = it.things.get(what)!;
	const places = [grips.left, grips.right].flatMap((grip) =>
		grip ? [new Vector3(...grip.palm).applyMatrix4(object.matrix)] : [],
	);
	const off = ["left_hand", "right_hand"].map((hand) => {
		const wrist = it.bone(id, hand);
		return Math.min(...places.map((place) => place.distanceTo(wrist)));
	});
	return places.length > 1 ? Math.max(...off) : Math.min(...off);
}

test("a child is asked for by their age alone, and is no giant", () => {
	expect(misasked(child)).toEqual([]);
	expect(misasked({ ...child, age: 3 })).toHaveLength(1);
	expect("times" in castOf(child)).toBeFalse();
	expect(small).toBeGreaterThan(0.65);
	expect(small).toBeLessThan(0.75);
	expect(sizeOf(castOf(adult))).toBe(1);
});

test("a child reaches less far and is slower, but by less than they are smaller", () => {
	const of = bodiesOf(model);
	const [short, tall] = [of(child), of(adult)];
	expect(short.tall! / tall.tall!).toBeLessThan(0.75);
	expect(short.reach / tall.reach).toBeLessThan(0.8);
	const slower = short.speed / tall.speed;
	expect(slower).toBeGreaterThan(small * 1.05);
	expect(slower).toBeLessThan(0.95);
	const body = { ...tall };
	expect(largeBody(body, 1)).toBe(body);
	expect(largeBody(body, 2).speed).toBeCloseTo(2 * body.speed);
});

test("a thing is told to a child in larger numbers, the same each time", () => {
	const larger = enlarging(1 / small);
	const mug = drawnBy(made.mug!.make)({});
	const own = larger(mug);
	expect(larger(mug)).toBe(own);
	expect(own.object).toBe(mug.object);
	expect(largeness(mug)).toBe(1);
	expect(largeness(own)).toBeCloseTo(1 / small);
	expect(own.lies).toBeCloseTo(mug.lies / small);
	const [was, now] = [mug, own].map(
		({ grips }) => (grips.right ?? grips.left)!,
	) as [
		NonNullable<PropDrawn["grips"]["left"]>,
		NonNullable<PropDrawn["grips"]["left"]>,
	];
	expect(new Vector3(...now.palm).length()).toBeCloseTo(
		new Vector3(...was.palm).length() / small,
	);
	expect(now.into).toEqual(was.into);
});

test.each([
	["mug", [child, adult]],
	["basket", [child, adult]],
	["basket", [adult, child]],
	["letter", [child, { seed: 8, age: 10 }]],
] as [string, [Event, Event]][])(
	"a %s is picked up and handed over at its own size",
	(what, pair) => {
		const it = shown(
			pair,
			[
				{ do: "pickUp", who: "one", what },
				{ do: "wait", long: "short" },
				{ do: "give", who: "one", what, to: "two" },
				{ do: "wait", long: "short" },
			],
			{ [what]: "square" },
		);
		for (const [event, id] of [
			[1, "one"],
			[3, "two"],
		] as const) {
			it.at(event, 0.5);
			const place = it.things.get(what)!.object.matrix;
			expect(place.getMaxScaleOnAxis()).toBeCloseTo(1);
			// (From the wrist to the middle of the palm.)
			expect(wristsOff(it, id, what)).toBeLessThan(0.075);
		}
		// Nothing leaps as it changes hands.
		let was: Vector3 | undefined;
		for (let k = 0; k <= 60; k++) {
			it.at(2, k / 60);
			const now = new Vector3().setFromMatrixPosition(
				it.things.get(what)!.object.matrix,
			);
			if (was) expect(now.distanceTo(was)).toBeLessThan(0.16);
			was = now;
		}
	},
	60_000,
);

test("a child walks on the ground and sits on a chair", () => {
	const it = shown(
		[child, adult],
		[
			{ do: "walk", who: "one", to: "meeting" },
			{ do: "walk", who: "one", to: "square" },
			{ do: "sit", who: "one", on: "chair" },
			{ do: "wait", long: "short" },
		],
		{ chair: "square" },
	);
	for (let k = 1; k < 12; k++) {
		it.at(0, k / 12);
		const feet = ["left_foot", "right_foot"].map((n) => it.bone("one", n).y);
		expect(Math.min(...feet)).toBeGreaterThan(0.02);
		expect(Math.min(...feet)).toBeLessThan(0.11);
	}
	it.at(3, 0.5);
	const [hips, foot] = ["hips", "left_foot"].map((n) => it.bone("one", n).y);
	expect(hips).toBeGreaterThan(0.4);
	expect(hips).toBeLessThan(0.75);
	expect(foot).toBeGreaterThan(0.02);
});

test("whoever holds a child down has them by the wrist, as they would anybody", () => {
	const off = (who: Event) => {
		const it = shown(
			[adult, who],
			[
				{ do: "sit", who: "two", on: "chair", already: true },
				[
					{ do: "gesture", who: "one", how: "hold-down", to: "two" },
					{ do: "gesture", who: "two", how: "writhe", to: "one" },
				],
			],
			{ chair: "square-beside" },
		);
		const far = [0.45, 0.5, 0.55].map((part) => {
			it.at(1, part);
			const wrists = ["left_hand", "right_hand"].map((n) => it.bone("two", n));
			return Math.min(
				...["left_hand", "right_hand"].flatMap((name) => {
					const hand = it.bone("one", name);
					return wrists.map((wrist) => wrist.distanceTo(hand));
				}),
			);
		});
		return Math.max(...far);
	};
	expect(off(child)).toBeLessThan(off({ seed: 8, age: 30 }) + 0.02);
}, 60_000);

test("a child digs with their foot on the shoulders of the blade", () => {
	/** Metres from the point of the blade up along its shaft to the ball of the foot that treads it down. */
	const trodden = (who: Event) => {
		const it = shown(
			[who, adult],
			[{ do: "use", who: "one", what: "shovel", how: "dig", on: "dughole" }],
			{ shovel: "one", dughole: "square" },
		);
		const { from, to } = it.events[0]!;
		it.at(0, (RAISED + STROKES.treads + 0.1) / (to - from));
		const { object, uses, grips } = it.things.get("shovel")!;
		const [point, ...palms] = [
			uses!.dig!.at,
			grips.left!.palm,
			grips.right!.palm,
		].map((at) => new Vector3(...at).applyMatrix4(object.matrix));
		const [bar] = palms.toSorted(
			(a, b) => b.distanceTo(point!) - a.distanceTo(point!),
		);
		const way = bar!.sub(point!).normalize();
		const feet = ["left_toe_base", "right_toe_base"].map((name) =>
			it.bone("one", name).sub(point!).dot(way),
		);
		return Math.max(...feet);
	};
	expect(Math.abs(trodden(child) - trodden(adult))).toBeLessThan(0.03);
}, 60_000);

test("what lies the same is the same for a child in each picture, as what is worked out of it is kept by that", () => {
	const seen: unknown[] = [];
	const one = large(
		{
			object: new Group(),
			body: bodiesOf(model)(child),
			eyes: 1.5,
			stand: (now: PersonNow) => seen.push(now.lift?.lies, now.use?.lies),
		} as unknown as PersonDrawn,
		small,
	);
	const lies = { at: [1, 2], yaw: 0, high: 0.4 };
	const around = { groundAt: () => 0 } as unknown as Around;
	for (const how of [0.2, 0.4])
		one.stand(
			{ at: [0, 0], lift: { how, lies }, use: { lies } } as never,
			how,
			around,
		);
	expect(seen).toHaveLength(4);
	expect(seen[0]).toMatchObject({ high: 0.4 / small });
	expect(new Set(seen).size).toBe(1);
});
