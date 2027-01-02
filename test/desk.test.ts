/** The telephone of an office: its receiver lies on its body, on a table, and a cord goes from the one to the other wherever that is taken. */
import { expect, test } from "bun:test";
import {
	type BufferGeometry,
	Group,
	Mesh,
	type Object3D,
	Vector3,
} from "three";
import { registered } from "../scripts/play/registered";
import { check, sceneAt, timetables } from "../src/play";
import type { PropDrawn } from "../src/player/drawn";
import { setting } from "../src/player/scene";
import { modelled } from "../src/props/modelled";
import { corded } from "../src/props/modelled/cord";
import { desk } from "../src/props/modelled/desk";
import { beat, type Loose } from "./play.fixture";
import { numbered } from "./wearing.fixture";

const phone = "phone";
const set = "set";
const props = [
	{ id: set, name: "電話機", prop: "deskphone" },
	{ id: phone, name: "受話器", prop: "receiver" },
];
const say = { do: "say", who: "ann", text: "はい。" };
const work = (at: Loose, events: Loose[], own: Loose[] = props) => ({
	format: 2,
	title: "Desk",
	seed: 1,
	cast: [{ id: "ann", name: "ann", person: {} }],
	props: own,
	scenes: [
		{
			id: "s",
			title: "",
			stage: "room",
			time: "day",
			seen: "as-film",
			begins: { at: { ann: "behind-table", ...at } },
			beats: events.map((it, i) => beat(`b${i}`, { id: `e${i}`, ...it })),
		},
	],
});
const ann = numbered({ seed: 3 });
function played(raw: unknown) {
	const judged = check(raw, registered);
	expect(judged.faults.map(({ why }) => why)).toEqual([]);
	if (!judged.work) throw new Error("that is no work");
	const bodies = { ann: ann.built.body };
	return timetables(judged, registered, { bodies })[0]!;
}
/** How far the cord that comes out of a body ends from where it goes into a receiver. */
function gapOf(body: PropDrawn, receiver: PropDrawn) {
	const cord = body.object.children.find((it) => it.children.length === 2)!;
	expect(cord.visible).toBe(true);
	const end = cordOf(cord).middles.at(-1)!.applyMatrix4(body.object.matrix);
	const plug = new Vector3(...receiver.plug!.at);
	return end.distanceTo(plug.applyMatrix4(receiver.object.matrix));
}
/** Has all of it stand in the room, with the things of the room that come with it. */
function stood(table: ReturnType<typeof played>, own: [string, PropDrawn][]) {
	const others = [...table.things.keys()]
		.filter((it) => own.every(([id]) => id !== it))
		.map((it) => [it, bare()] as const);
	return setting({
		table,
		plan: registered.stages.room!,
		stage: { groundAt: () => 0, waterAt: () => 0 },
		people: new Map([["ann", ann.drawn]]),
		things: new Map([...own, ...others]),
	});
}
const drawn = (prop: string) => modelled[prop as keyof typeof desk]!({});
const bare = (): PropDrawn => ({
	object: new Group(),
	grips: {},
	lies: 0,
	floats: 0,
	bulks: () => [],
	dispose() {},
});
const both = { [phone]: "behind-table", [set]: "behind-table" };

/** The places along the middle of the cord, and the lowest and highest of all that is drawn of it. */
function cordOf(object: Object3D) {
	const [mesh] = object.children.filter((it) => it instanceof Mesh);
	const { position } = (mesh!.geometry as BufferGeometry).attributes;
	const all = Array.from({ length: position!.count }, (_, i) =>
		new Vector3().fromBufferAttribute(position!, i),
	);
	const SIDES = 5;
	const middles = Array.from({ length: all.length / SIDES }, (_, row) =>
		all
			.slice(row * SIDES, (row + 1) * SIDES)
			.reduce((sum, it) => sum.add(it), new Vector3())
			.divideScalar(SIDES),
	);
	return { middles, low: Math.min(...all.map(({ y }) => y)) };
}

test("a cord goes from end to end wherever they are, is never drawn out straight, and does not go through what it lies on", () => {
	const from = { at: [-0.1, -0.01, 0], out: [-1, 0, 0] } as const;
	const own = corded(from, 0.031);
	expect(own.object.visible).toBe(false);
	for (const at of [
		[-0.1, 0.03, -0.05],
		[-0.1, 0.03, 0.001],
		[0.1, 0.35, 0.3],
		[0.3, 0.6, 0.5],
	] as const) {
		own.set({ at, out: [-1, 0, 0] });
		expect(own.object.visible).toBe(true);
		const { middles, low } = cordOf(own.object);
		expect(middles.flatMap((it) => it.toArray()).every(Number.isFinite)).toBe(
			true,
		);
		expect(middles[0]!.distanceTo(new Vector3(...from.at))).toBeLessThan(2e-3);
		expect(middles.at(-1)!.distanceTo(new Vector3(...at))).toBeLessThan(2e-3);
		expect(low).toBeGreaterThan(-0.0315);
		// (No piece of it is far from the next: it does not jump.)
		for (const [i, it] of middles.slice(1).entries())
			expect(it.distanceTo(middles[i]!)).toBeLessThan(0.02);
	}
	// (What it goes into may be taken down to the ground.)
	const down = [0.5, -0.7, 0.9] as const;
	own.set({ at: down, out: [-1, 0, 0] });
	const end = cordOf(own.object).middles.at(-1)!;
	expect(end.distanceTo(new Vector3(...down))).toBeLessThan(2e-3);
	own.set();
	expect(own.object.visible).toBe(false);
	own.dispose();
});

test("the receiver lies on the body, which is no furniture but stands on the table itself", () => {
	const table = played(work(both, [say]));
	const { things } = sceneAt(table, table.from);
	const [lies, stands] = [things.get(phone)!, things.get(set)!];
	if (!lies.at || !stands.at) throw new Error("they do not lie there");
	expect(stands.high).toBeGreaterThan(0.5);
	expect(lies.high! - stands.high!).toBeCloseTo(desk.deskphone.bears.high, 3);
});

test("one hand takes the receiver up to an ear and lays it down again, and the cord goes with it", () => {
	const table = played(
		work(both, [
			{ do: "pickUp", who: "ann", what: phone },
			{ do: "use", who: "ann", what: phone, how: "call" },
			{ do: "putDown", who: "ann", what: phone },
			say,
		]),
	);
	const things = new Map<string, PropDrawn>(
		props.map(({ id, prop }) => [id, drawn(prop)]),
	);
	const own = stood(table, [...things]);
	const [body, receiver] = [things.get(set)!, things.get(phone)!];
	let [far, near] = [0, Infinity];
	for (let t = table.from; t < table.to; t += 0.1) {
		own.set(t);
		expect(gapOf(body, receiver)).toBeLessThan(2e-3);
		const away = new Vector3()
			.setFromMatrixPosition(receiver.object.matrix)
			.distanceTo(new Vector3().setFromMatrixPosition(body.object.matrix));
		[far, near] = [Math.max(far, away), Math.min(near, away)];
	}
	expect(far).toBeGreaterThan(0.35);
	expect(near).toBeLessThan(0.12);
	own.dispose();
	for (const it of things.values()) it.dispose();
});

test("of two telephones each has its own receiver, however near the other's is", () => {
	const all = ["one", "two"].flatMap((of) =>
		props.map(({ id, name, prop }) => ({ id: `${id}-${of}`, name, prop })),
	);
	const at = Object.fromEntries(
		all.map(({ id }) => [
			id,
			id.endsWith("one") ? "behind-table" : "behind-table-beside",
		]),
	);
	const table = played(
		work(
			at,
			[
				{ do: "pickUp", who: "ann", what: "phone-one" },
				{ do: "use", who: "ann", what: "phone-one", how: "call" },
			],
			// (Which of them is written first says nothing.)
			[all[2]!, all[3]!, all[0]!, all[1]!].toReversed(),
		),
	);
	const things = new Map(all.map(({ id, prop }) => [id, drawn(prop)]));
	const own = stood(table, [...things]);
	for (const t of [table.from, (table.from + table.to) / 2, table.to]) {
		own.set(t);
		for (const of of ["one", "two"])
			expect(
				gapOf(things.get(`set-${of}`)!, things.get(`phone-${of}`)!),
			).toBeLessThan(2e-3);
	}
	own.dispose();
});

test("the receiver is turned as the body is, wherever whoever laid it there stood", () => {
	const raw = work(both, [say]);
	const [scene] = raw.scenes;
	const faces = { [set]: "inside-door" };
	const begins = { ...scene!.begins, faces };
	const table = played({ ...raw, scenes: [{ ...scene!, begins }] });
	const { things } = sceneAt(table, table.from);
	const [lies, stands] = [things.get(phone)!, things.get(set)!];
	if (!lies.at || !stands.at) throw new Error("they do not lie there");
	expect(lies.yaw).toBeCloseTo(stands.yaw, 6);
	expect(lies.yaw).not.toBeCloseTo(0, 1);
});

test("whoever writes a film is told that a thing is turned to no other thing, though it is taken up later", () => {
	const clock = { id: "clock", name: "時計", prop: "deskclock" };
	const raw = work(
		{ [phone]: "behind-table", clock: "table-middle" },
		[{ do: "pickUp", who: "ann", what: phone }],
		[props[1]!, clock],
	);
	const [scene] = raw.scenes;
	const begins = { ...scene!.begins, faces: { [phone]: "clock" } };
	const { faults } = check(
		{ ...raw, scenes: [{ ...scene!, begins }] },
		registered,
	);
	expect(faults.map(({ kind }) => kind)).toEqual(["away"]);
});

test("a table is wiped beside the telephone, and not on top of that", () => {
	const highOf = (own: Loose[], at: Loose) => {
		const cloth = { id: "cloth", name: "ふきん", prop: "dish-towel" };
		const table = played(
			work(
				{ ann: "floor-middle", cloth: "floor-middle", ...at },
				[
					{ do: "pickUp", who: "ann", what: "cloth" },
					{ do: "walk", who: "ann", to: "behind-table" },
					{ do: "use", who: "ann", what: "cloth", how: "wipe" },
				],
				[cloth, ...own],
			),
		);
		const { moves } = table.people.get("ann")!;
		const use = moves.find((it) => it.act === "use");
		return use && "lies" in use ? use.lies?.high : undefined;
	};
	const bareTable = highOf([], {});
	expect(bareTable).toBeGreaterThan(0.5);
	expect(highOf([props[0]!], { [set]: "behind-table" })).toBeCloseTo(
		bareTable!,
		6,
	);
});

test("without a body there is no cord, and a body without a receiver has none", () => {
	for (const { id, prop } of props) {
		const table = played(
			work({ [id!]: "behind-table" }, [say], [{ id, name: "", prop }]),
		);
		const thing = drawn(prop);
		stood(table, [[id!, thing]]).set(table.from);
		const cord = thing.object.children.find((it) => it.children.length === 2);
		expect(cord?.visible ?? false).toBe(false);
		thing.dispose();
	}
});
