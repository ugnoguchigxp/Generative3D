/** A scene that is told as a film is: whoever is in it has to do with the others and not with those who watch, and the lens is beside them. */
import { expect, test } from "bun:test";
import { PerspectiveCamera, Vector3 } from "three";
import { grounds } from "../scripts/judge/acting";
import { registered } from "../scripts/play/registered";
import {
	check,
	hasRoom,
	headOf,
	type Scene,
	sceneAt,
	type Timetable,
	timetables,
} from "../src/play";
import { angles, heights, sizes } from "../src/play/script";
import type { Seen } from "../src/player/drawn";
import { atHand } from "../src/props/modelled/at-hand";
import { framing } from "../src/player/framing";
import { createView } from "../src/player/view";
import { beat, body, type Loose } from "./play.fixture";

const EYES = 1.5;
const [ann, ben, cat] = ["ann", "ben", "cat"];
const film = (
	stage: string,
	begins: Loose,
	beats: Loose[],
	{ props = [], seen = "as-film" }: { props?: Loose[]; seen?: string } = {},
) => ({
	format: 2,
	title: "映画",
	seed: 1,
	cast: [ann, ben, cat].map((id) => ({ id, name: id, person: {} })),
	props,
	scenes: [{ id: "s", title: "場面", stage, time: "day", seen, begins, beats }],
});
const why = (raw: unknown) =>
	check(raw, registered).faults.map((it) => it.kind);
function played(raw: unknown): Timetable {
	const judged = check(raw, registered);
	expect(judged.faults.map((it) => it.why)).toEqual([]);
	if (!judged.work) throw new Error("that is no work");
	const bodies = { [ann]: body, [ben]: body, [cat]: body };
	return timetables(judged, registered, {
		bodies,
	})[0]!;
}
const eyes = () => EYES;
const groundOf = (stage: string) => {
	const at = grounds[stage as keyof typeof grounds] ?? (() => 0);
	return (x: number, z: number) => at(x, z);
};
/** The picture right after each cut, and what is there then. */
function cuts(raw: ReturnType<typeof film>) {
	const table = played(raw);
	const { stage } = raw.scenes[0]!;
	const at = (t: number): { scene: Scene; seen: Seen } => {
		const scene = sceneAt(table, t);
		const heights = { groundAt: groundOf(stage), eyes };
		const plan = registered.stages[stage]!;
		return { scene, seen: createView().seen(scene, plan, heights) };
	};
	return {
		table,
		at,
		all: table.shots.flatMap(({ from, camera }) =>
			camera ? [at(from + 0.01)] : [],
		),
	};
}
function placed({ eye, to, fov }: Seen, point: readonly number[]) {
	const lens = new PerspectiveCamera(fov, 16 / 9, 0.05, 400);
	lens.position.set(...eye);
	lens.lookAt(...to);
	lens.updateMatrixWorld();
	return new Vector3(...(point as [number, number, number])).project(lens);
}
const faceOf = (scene: Scene, who: string, stage: string) => {
	const { at } = headOf(scene.people.get(who)!, EYES);
	return [at[0], groundOf(stage)(...at) + EYES, at[1]] as const;
};
const shot = (id: string, on: string, more: Loose = {}) => ({
	id,
	do: "shot",
	on,
	...more,
});
const say = (id: string, who: string) => ({
	id,
	do: "say",
	who,
	text: "そうですか、それは知りませんでした。",
});
/** Radians between which way somebody is turned and where another is. */
function off(scene: Scene, who: string, to: readonly [number, number]) {
	const { at, yaw } = scene.people.get(who)!;
	const line = Math.atan2(to[0] - at[0], to[1] - at[1]);
	return Math.abs(Math.atan2(Math.sin(yaw - line), Math.cos(yaw - line)));
}
const two = { [ann]: "centre", [ben]: "right" };

test("they begin turned to who is nearest, or to whom they are said to be, and not to those who watch", () => {
	const beats = [beat("b", shot("e", ann), say("e2", ann))];
	const { scene } = cuts(film("log-yard", { at: two }, beats)).all[0]!;
	expect(off(scene, ann, scene.people.get(ben)!.at)).toBeLessThan(0.01);
	expect(off(scene, ben, scene.people.get(ann)!.at)).toBeLessThan(0.01);
	const at = { ...two, [cat]: "left" };
	const faces = { [ann]: cat, [ben]: "back" };
	const other = cuts(film("log-yard", { at, faces }, beats)).all[0]!.scene;
	expect(off(other, ann, other.people.get(cat)!.at)).toBeLessThan(0.01);
	const { back } = registered.stages["log-yard"]!.marks;
	expect(off(other, ben, back!.at)).toBeLessThan(0.1);
});

test("whoever is told to look at somebody turns to them with their feet", () => {
	const at = { [ann]: "centre", [ben]: "right", [cat]: "left" };
	const beats = [
		beat("b", shot("e", ann), say("e2", ann)),
		beat("b2", { id: "e3", do: "look", who: ann, at: cat }, say("e4", ann)),
	];
	const { table, at: when } = cuts(film("log-yard", { at }, beats));
	const { scene } = when(table.to - 0.05);
	expect(off(scene, ann, scene.people.get(cat)!.at)).toBeLessThan(0.05);
});

test("two who talk are seen over each other's shoulders, from one side of both, and look at each other from picture to picture", () => {
	for (const stage of ["log-yard", "room", "mountain-trail"]) {
		const marks = {
			"log-yard": ["centre", "right"],
			room: ["behind-table", "by-the-window"],
			"mountain-trail": ["trail-middle", "trail-middle-across"],
		}[stage]!;
		const at = { [ann]: marks[0], [ben]: marks[1] };
		const over = { how: "over-shoulder" };
		const beats = [
			beat("b1", shot("e1", ann, over), say("e2", ann)),
			beat("b2", shot("e3", ben, over), say("e4", ben)),
			beat("b3", shot("e5", ann), say("e6", ann)),
			beat("b4", shot("e7", ben, { size: "close" }), say("e8", ben)),
		];
		const { all } = cuts(film(stage, { at }, beats));
		expect(all).toHaveLength(4);
		const sides = all.map(({ scene, seen }) => {
			const [a, b] = [ann, ben].map((it) => scene.people.get(it)!.at);
			const [dx, dz] = [b![0] - a![0], b![1] - a![1]];
			return Math.sign(dx * (seen.eye[2] - a![1]) - dz * (seen.eye[0] - a![0]));
		});
		expect(new Set(sides).size, stage).toBe(1);
		for (const [i, who] of [ann, ben, ann, ben].entries()) {
			const { scene, seen } = all[i]!;
			const { x, y, z } = placed(seen, faceOf(scene, who!, stage));
			expect(z, `${stage} ${i}`).toBeLessThan(1);
			expect(Math.abs(x), `${stage} ${i}`).toBeLessThan(0.75);
			expect(Math.abs(y), `${stage} ${i}`).toBeLessThan(0.75);
		}
		// (The one who listens is on the other side of the picture than the one who speaks.)
		for (const [i, who, other] of [
			[0, ann, ben],
			[1, ben, ann],
		] as const) {
			const { scene, seen } = all[i]!;
			const [one, near] = [who!, other!].map(
				(it) => placed(seen, faceOf(scene, it, stage)).x,
			);
			expect(Math.abs(one! - near!), `${stage} ${i}`).toBeGreaterThan(0.3);
		}
	}
});

test("the lens is where there is room for it, under the beams and over the ground, however somebody is to be seen", () => {
	for (const [stage, marks] of [
		["log-yard", ["centre", "back", "left"]],
		["room", ["floor-middle", "inside-door", "by-the-window"]],
		["mountain-trail", ["trail-start", "trail-middle"]],
		["kitchen", ["sink", "cooker", "by-the-fridge", "dining"]],
		["old-house", ["door", "table", "step"]],
	] as const) {
		const { roam } = registered.stages[stage]!;
		expect(roam).toBeDefined();
		for (const mark of marks) {
			const asked = sizes.flatMap((size) =>
				angles.flatMap((from) =>
					heights.map((height) => ({ size, from, height })),
				),
			);
			const { all } = cuts(
				film(
					stage,
					{ at: { [ann]: mark } },
					asked.map((it, i) =>
						beat(`b${i}`, shot(`s${i}`, ann, it), {
							id: `w${i}`,
							do: "wait",
							long: "short",
						}),
					),
				),
			);
			expect(all).toHaveLength(asked.length);
			for (const [i, { scene, seen }] of all.entries()) {
				const told = `${stage} ${mark} ${Object.values(asked[i]!).join(" ")}`;
				const [x, y, z] = seen.eye;
				expect(hasRoom(roam!, [x, z]), told).toBe(true);
				expect(y, told).toBeLessThanOrEqual((roam!.high ?? 99) + 0.001);
				expect(y, told).toBeGreaterThan(groundOf(stage)(x, z) + 0.1);
				const face = placed(seen, faceOf(scene, ann!, stage));
				expect(face.z, told).toBeLessThan(1);
				expect(Math.abs(face.x), told).toBeLessThan(1);
				expect(Math.abs(face.y), told).toBeLessThan(1);
			}
		}
	}
});

test("it goes along with whoever walks, and stays if it is from afar", () => {
	const begins = { at: { [ann]: "trail-start" } };
	const walk = { id: "w", do: "walk", who: ann, to: "trail-further" };
	const drift = (more: Loose) => {
		const { table, at } = cuts(
			film("mountain-trail", begins, [beat("b", shot("e", ann, more), walk)]),
		);
		const places = [0.3, 0.5, 0.7].map((part) => {
			const { scene, seen } = at(table.to * part);
			const { x } = placed(seen, faceOf(scene, ann!, "mountain-trail"));
			expect(Math.abs(x)).toBeLessThan(1);
			return { x, eye: seen.eye };
		});
		return {
			face: Math.abs(places[0]!.x - places[2]!.x),
			lens: Math.hypot(
				places[2]!.eye[0] - places[0]!.eye[0],
				places[2]!.eye[2] - places[0]!.eye[2],
			),
		};
	};
	const along = drift({ size: "knees" });
	expect(along.face).toBeLessThan(0.1);
	expect(along.lens).toBeGreaterThan(3);
	const stays = drift({ size: "far", from: "side" });
	expect(stays.lens).toBeLessThan(0.01);
	expect(stays.face).toBeGreaterThan(0.2);
});

test("it stays as high beside whoever walks by the edge of a bridge, whatever is under that", () => {
	const walk = { id: "w", do: "walk", who: ann, to: "right-bank-beside" };
	const begins = { at: { [ann]: "mid-bridge" } };
	for (const size of ["chest", "knees", "whole"]) {
		const taken = shot("e", ann, { size, how: "follow" });
		const raw = film("stone-bridge", begins, [beat("b", taken, walk)]);
		const { table, at } = cuts(raw);
		for (let t = 0.1; t < table.to; t += 0.1) {
			const { scene, seen } = at(t);
			const { x, y } = placed(seen, faceOf(scene, ann!, "stone-bridge"));
			const told = `${size} ${t.toFixed(1)}`;
			expect(Math.abs(x), told).toBeLessThan(1);
			// (There is room over the eyes for the rest of the head.)
			expect(y, told).toBeLessThan(0.9);
		}
	}
});

test("a picture that shakes is still until the spell lands, trembles, and comes to rest", () => {
	const beats = [
		beat(
			"b",
			shot("e", ann, { shakes: true }),
			{ id: "c", do: "cast", how: "thunder", on: "back" },
			say("e2", ann),
		),
	];
	const { table, at } = cuts(film("log-yard", { at: two }, beats));
	const { lands } = table.casts[0]!;
	const far = (t: number) => {
		const [a, b] = [at(t).seen.to, at(t + 0.04).seen.to];
		return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
	};
	expect(far(lands! - 0.2)).toBe(0);
	expect(far(lands! + 0.05)).toBeGreaterThan(0.004);
	expect(far(lands! + 4.5)).toBeLessThan(0.001);
});

test("a thing is looked down on: all of it, if it is tall; and one that is held, from the side of that hand", () => {
	const props = [
		{
			id: "stand",
			name: "台",
			prop: "table",
			values: { wide: 0.7, high: 0.7 },
		},
		{ id: "hammer", name: "槌", prop: "hammer" },
	];
	const at = { [ann]: "centre", stand: "right", hammer: ann };
	const beats = ["stand", "hammer"].map((it, i) =>
		beat(`b${i}`, shot(`e${i}`, it, { size: "knees" }), say(`s${i}`, ann)),
	);
	const { all } = cuts(film("log-yard", { at }, beats, { props }));
	const [stand, hammer] = all as [(typeof all)[0], (typeof all)[0]];
	const { right } = registered.stages["log-yard"]!.marks;
	const top = [right!.at[0], 0.7, right!.at[1]];
	expect(stand.seen.eye[1]).toBeGreaterThan(1.2);
	expect(placed(stand.seen, top).length()).toBeLessThan(1.3);
	const { at: here, yaw } = hammer.scene.people.get(ann)!;
	const [x, , z] = hammer.seen.eye;
	const aside = (x - here[0]) * -Math.cos(yaw) + (z - here[1]) * Math.sin(yaw);
	expect(aside).toBeGreaterThan(0);
});

test("a thing in both hands is seen where they have it, and one that hangs from a hand lower than one that is shown", () => {
	const props = ["kettle", "letter", "spear"].map((prop) => ({
		id: prop,
		name: prop,
		prop,
	}));
	/** Where the middle of such a picture is, as its bearer stands: how high, how far to a side and how far before them. */
	const seenOf = (it: string, more: Loose[] = []) => {
		const at = { [ann]: "centre", [it]: ann };
		const beats = [beat("b", shot("e", it, { size: "chest" }), ...more)];
		const { all } = cuts(film("log-yard", { at }, beats, { props }));
		const { scene, seen } = all[0]!;
		const { at: here, yaw } = scene.people.get(ann)!;
		const [x, y, z] = seen.to;
		const [dx, dz] = [x - here[0], z - here[1]];
		return {
			high: y,
			aside: Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)),
			ahead: dx * Math.sin(yaw) + dz * Math.cos(yaw),
		};
	};
	const show = { id: "u", do: "use", who: ann, what: "letter", how: "show" };
	const [letter, shown, spear] = [
		seenOf("letter"),
		seenOf("letter", [show]),
		seenOf("spear"),
	];
	for (const { ahead } of [letter, shown, spear])
		expect(ahead).toBeGreaterThan(0.1);
	expect(letter.aside).toBeLessThan(0.05);
	expect(shown.high).toBeGreaterThan(letter.high);
	expect(spear.high).toBeLessThan(letter.high);
	expect(spear.aside).toBeGreaterThan(0.2);
});

test("it goes along with a boat, over the water, bow first, and with it under a bridge that hides nothing", () => {
	const props = [{ id: "boat", name: "舟", prop: "boat" }];
	for (const [along, from, more] of [
		["towards-us", "upriver", { how: "follow" }],
		["towards-us", "upriver", { size: "far" }],
		["away-from-us", "downriver-outbound", { from: "back" }],
		// (Whoever stands on the bank does not hold the lens back.)
		["towards-us", "upriver", { with: ann }],
	] as const) {
		const at = { [ann]: "right-bank", boat: from };
		const drift = { id: "d", do: "drift", what: "boat", along };
		const beats = [beat("b", shot("e", "boat", more), drift)];
		const table = played(film("stone-bridge", { at }, beats, { props }));
		const plan = registered.stages["stone-bridge"]!;
		const WATER = -1.15;
		const { high } = plan.streams[along]!.under!;
		const goes = along === "towards-us" ? 1 : -1;
		for (let t = 0.5; t < table.to; t += 1.5) {
			const scene = sceneAt(table, t);
			const seen = createView().seen(scene, plan, {
				groundAt: groundOf("stone-bridge"),
				waterAt: () => WATER,
				eyes,
			});
			const boat = scene.things.get("boat")!;
			if (!boat.at) throw new Error("it is on the water");
			const { at: here, yaw } = boat;
			const { x, y, z } = placed(seen, [here[0], WATER + 0.3, here[1]]);
			const told = `${along} ${t}`;
			expect(Math.max(Math.abs(x), Math.abs(y), z), told).toBeLessThan(1);
			expect(seen.eye[1], told).toBeWithin(WATER + 0.2, WATER + high);
			expect(Math.cos(yaw) * goes, told).toBeGreaterThan(0.99);
		}
	}
});

test("whoever has a thing before one eye is seen from nearly straight before them, and not from the side of that hand: there it would be before the nose", () => {
	const props = [{ id: "lens", name: "のぞく管", prop: "sighttube" }];
	const beats = ["close", "chest"].map((size, i) =>
		beat(
			`b${i}`,
			shot(`e${i}`, ann, { size }),
			{ id: `u${i}`, do: "use", who: ann, what: "lens", how: "peep" },
			say(`s${i}`, ann),
		),
	);
	const at = { [ann]: "centre", lens: ann };
	for (const { scene, seen } of cuts(film("log-yard", { at }, beats, { props }))
		.all) {
		const { at: here, yaw } = scene.people.get(ann)!;
		const [x, , z] = seen.eye;
		const [dx, dz] = [x - here[0], z - here[1]];
		const aside = dx * -Math.cos(yaw) + dz * Math.sin(yaw);
		const ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw);
		expect(aside).toBeLessThan(0);
		expect((Math.atan2(-aside, ahead) * 180) / Math.PI).toBeLessThan(31);
	}
});

const pictured = (
	[prop, does]: readonly [string, string],
	[stage, mark, other]: readonly [string, string, string],
) => {
	const props = [{ id: "sky", name: "空", prop, values: { does } }];
	const [x, z] = registered.stages[stage]!.marks[mark]!.at;
	const looked = (more: Loose) => {
		const begins = { at: { [ann]: other, sky: mark } };
		const beats = [beat("b", shot("e", "sky", more), say("e2", ann))];
		return cuts(film(stage, begins, beats, { props })).all[0]!.seen;
	};
	return { x, z, looked };
};

test("what lies on a table is seen from straight over it, all of it, below the ceiling, and without the head that bends over it", () => {
	const props = [{ id: "desk", name: "カード", prop: "carddesk" }];
	const at = { [ann]: "behind-table", desk: "behind-table" };
	const beats = ["knees", "chest", "close"].map((size, i) =>
		beat(
			`b${i}`,
			shot(`e${i}`, "desk", { size, height: "above" }),
			say(`s${i}`, ann),
		),
	);
	const { all } = cuts(film("room", { at }, beats, { props }));
	const { roam, marks } = registered.stages.room!;
	const [x, z] = marks["behind-table"]!.spot;
	const { size } = atHand.carddesk;
	for (const [i, { seen }] of all.entries()) {
		const { eye, to, near = 0 } = seen;
		expect(Math.hypot(eye[0] - to[0], eye[2] - to[2])).toBeLessThan(
			(eye[1] - to[1]) * 0.12,
		);
		expect(eye[1]).toBeLessThanOrEqual(roam!.high!);
		// (What is nearer than that is left out: whoever sits there has their head over the cards.)
		expect(eye[1] - near).toBeGreaterThan(to[1] + 0.05);
		expect(eye[1] - near).toBeLessThan(to[1] + 0.45);
		// The nearest of the three does not have all of it.
		if (i === 2) continue;
		for (const [a, b] of [
			[-1, -1],
			[1, 1],
		] as const) {
			const corner = [x + (a * size[0]) / 2, to[1], z + (b * size[2]) / 2];
			const { x: aside, y: up } = placed(seen, corner);
			expect(Math.abs(aside)).toBeLessThan(1);
			expect(Math.abs(up)).toBeLessThan(1);
		}
	}
	expect(all.length).toBe(3);
});

test("a picture from over a table leaves the same out while it shakes, and is no wider than others in a tall window", () => {
	const props = [{ id: "desk", name: "カード", prop: "carddesk" }];
	const at = { [ann]: "behind-table", desk: "behind-table" };
	const shown = shot("e", "desk", { size: "far", height: "above" });
	const raw = film("room", { at }, [beat("b", shown, say("s1", ann))], {
		props,
	});
	const table = played(raw);
	const scene = sceneAt(table, table.shots[0]!.from + 1);
	const { frame } = scene.camera!;
	const asked = {
		scene,
		stage: registered.stages.room!,
		heights: { groundAt: groundOf("room"), eyes },
	};
	const still = framing({ ...asked, frame: frame!, aspect: 16 / 9 });
	const shaken = framing({
		...asked,
		frame: { ...frame!, shakes: 0.5 },
		aspect: 16 / 9,
	});
	expect(still.near).toBeGreaterThan(0.1);
	expect(shaken.to).not.toEqual(still.to);
	expect(shaken.near).toBe(still.near);
	expect(framing({ ...asked, frame: frame!, aspect: 9 / 16 }).fov).toBeLessThan(
		63,
	);
});

test("a picture from over a table that goes in, in a wide window too, goes on leaving out the head that bends over it", () => {
	const props = [{ id: "desk", name: "カード", prop: "carddesk" }];
	const at = { [ann]: "behind-table", desk: "behind-table" };
	const shown = shot("e", "desk", {
		size: "close",
		height: "above",
		how: "push-in",
	});
	const long = Array.from({ length: 6 }, (_, i) => say(`s${i}`, ann));
	const table = played(
		film("room", { at }, [beat("b", shown, ...long)], { props }),
	);
	const { from } = table.shots[0]!;
	expect(table.to - from).toBeGreaterThan(7);
	for (const aspect of [16 / 9, 2.2])
		for (const since of [0, 3, 7]) {
			const scene = sceneAt(table, from + since);
			const heights = { groundAt: groundOf("room"), eyes };
			const stage = registered.stages.room!;
			const seen = framing({
				scene,
				stage,
				heights,
				frame: scene.camera!.frame!,
				aspect,
			});
			const above = seen.eye[1] - seen.to[1];
			// (However near: were nothing cut away, a head would come into it all at once.)
			expect(seen.near ?? 0).toBeGreaterThan(above * 0.3);
			expect(seen.near ?? 0).toBeLessThan(above - 0.05);
		}
});

test("a picture on a board is seen from straight before it, as high as its middle, unless a shot says from where", () => {
	const { x, z, looked } = pictured(
		["mooneclipse", "bitten"],
		["mud-village", "right", "bench"],
	);
	for (const size of ["whole", "chest"]) {
		const { eye, to } = looked({ size });
		expect(Math.abs(eye[0] - x)).toBeLessThan(0.05);
		expect(eye[2]).toBeGreaterThan(z + 1);
		// (Were it seen from over it, what is round would not be.)
		expect(Math.abs(eye[1] - to[1])).toBeLessThan(0.05);
		expect(eye[1]).toBeCloseTo(1, 1);
	}
	const aside = looked({ size: "whole", from: "side" });
	expect(Math.abs(aside.eye[0] - x)).toBeGreaterThan(1);
});

test("of what has a part to be read, a picture from near is of that part, from edge to edge, and one of all of it has its feet", () => {
	const { x, z, looked } = pictured(
		["obelisk", "rings-dark"],
		["stone-town", "bench", "right"],
	);
	const page = registered.props.obelisk!.page!({ does: "rings-dark" })!;
	const near = looked({ size: "knees" });
	for (const high of [page.from, page.to])
		expect(Math.abs(placed(near, [x, high, z]).y)).toBeLessThan(1);
	expect(placed(near, [x, 0, z]).y).toBeLessThan(-1);
	expect(placed(looked({ size: "whole" }), [x, 0.2, z]).y).toBeGreaterThan(-1);
});

test("what is to be read on a board is in the picture from its left to its right", () => {
	const { x, z, looked } = pictured(
		["namerings", "unread"],
		["mud-village", "right", "bench"],
	);
	const { from, to, wide } = registered.props.namerings!.page!({
		does: "unread",
	})!;
	const near = looked({ size: "knees" });
	for (const side of [-wide / 2, wide / 2])
		for (const high of [from, to]) {
			const corner = placed(near, [x + side, high, z]);
			expect(Math.abs(corner.x)).toBeLessThan(1);
			expect(Math.abs(corner.y)).toBeLessThan(1);
		}
});

test("a wall that stands before a wall of the room is seen from inside the room", () => {
	const { x, z, looked } = pictured(
		["templewall", "rings-dark"],
		["room", "by-the-window", "inside-door"],
	);
	const [a, b] = registered.stages.room!.marks["floor-middle"]!.at;
	for (const size of ["knees", "whole"]) {
		const { eye } = looked({ size });
		expect((eye[0] - x) * (a - x) + (eye[2] - z) * (b - z)).toBeGreaterThan(0);
	}
});

test("what is long and is to be read is in the picture from end to end", () => {
	const { x, z, looked } = pictured(
		["moonreach", "triangle"],
		["mud-village", "centre", "bench"],
	);
	for (const size of ["knees", "whole"])
		for (const side of [-4.2, 4.2]) {
			const end = placed(looked({ size }), [x + side, 1, z]);
			expect(Math.abs(end.x)).toBeLessThan(1);
		}
});

test.each(["floor-middle", "by-the-window"])(
	"where there is little room before it (%s), a picture on a board is still seen from before it",
	(mark) => {
		const { x, z, looked } = pictured(
			["mooneclipse", "bitten"],
			["room", mark, "inside-door"],
		);
		const { spot } = registered.stages.room!.marks[mark]!;
		const before = [spot![0] - x, spot![1] - z] as const;
		for (const size of ["whole", "far"]) {
			const { eye } = looked({ size });
			const [a, b] = [eye[0] - x, eye[2] - z];
			const part =
				(a * before[0] + b * before[1]) /
				(Math.hypot(a, b) * Math.hypot(...before));
			// (Of a circle there is a fifth of its width at the least.)
			expect(part).toBeGreaterThan(0.2);
		}
	},
);

test("whoever falls is seen from where they stood to where they sit", () => {
	const beats = [
		beat(
			"b",
			shot("e", ann, { size: "whole" }),
			{ id: "f", do: "startle", who: ann, how: "down" },
			say("e2", ben),
		),
	];
	const { all } = cuts(film("log-yard", { at: two }, beats));
	const { seen, scene } = all[0]!;
	const { at, yaw } = scene.people.get(ann)!;
	const sat = [at[0] - 0.4 * Math.sin(yaw), 0.7, at[1] - 0.4 * Math.cos(yaw)];
	for (const it of [faceOf(scene, ann!, "log-yard"), sat]) {
		const { x, y } = placed(seen, it);
		expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(1);
	}
});

test.each([
	["a chair that was put there", "seat", "floor-middle"],
	["a stool that is drawn up to a table", "table-seat", "behind-table"],
] as const)(
	"whoever sits on %s is seen there, and what they hold is on their lap",
	(_, on, where) => {
		const props = [
			{ id: "seat", name: "椅子", prop: "chair" },
			{ id: "hammer", name: "槌", prop: "hammer" },
		];
		const at = {
			[ann]: where,
			[ben]: `${where}-beside`,
			seat: "floor-middle",
			hammer: ann,
		};
		const beats = [
			beat("b0", { id: "a", do: "sit", who: ann, on }, say("s0", ben)),
			beat("b1", shot("e1", ann, { size: "close" }), say("s1", ann)),
			beat("b2", shot("e2", "hammer", { size: "close" }), say("s2", ann)),
		];
		const { all } = cuts(film("room", { at }, beats, { props }));
		const [face, held] = all.slice(-2) as [(typeof all)[0], (typeof all)[0]];
		const { yaw, sits, ...there } = face.scene.people.get(ann)!;
		const { at: over } = headOf({ ...there, yaw, sits }, EYES);
		const eyes = [over[0], sits!.high + 0.54 * EYES, over[1]];
		const lap = [
			over[0] + 0.25 * Math.sin(yaw),
			sits!.high + 0.1,
			over[1] + 0.25 * Math.cos(yaw),
		];
		for (const [{ seen }, point] of [
			[face, eyes],
			[held, lap],
		] as const) {
			const [x, y, z] = seen.to;
			expect(Math.hypot(x - point[0]!, z - point[2]!)).toBeLessThan(0.3);
			expect(Math.abs(y - point[1]!)).toBeLessThan(0.15);
		}
	},
);

test("what lies there is turned to where a film says as it begins, and what somebody has is not", () => {
	const props = [
		{ id: "clock", name: "時計", prop: "deskclock" },
		{ id: "chain", name: "首飾り", prop: "necklace" },
	];
	const at = {
		[ann]: "behind-table",
		[ben]: "inside-door",
		clock: "table-middle",
		chain: ann,
	};
	const yawOf = (faces?: Loose) => {
		const begins = { at, ...(faces && { faces }) };
		const table = played(
			film("room", begins, [beat("b", say("e", ann))], { props }),
		);
		const clock = sceneAt(table, table.from).things.get("clock")!;
		if (!clock.at) throw new Error("it does not lie there");
		return clock;
	};
	const door = registered.stages.room!.marks["inside-door"]!.at;
	for (const to of ["inside-door", ben]) {
		const { at: lies, yaw } = yawOf({ clock: to });
		// (As whoever is there would have put it down before them: it is turned the way that they look.)
		const way = Math.atan2(lies[0] - door[0], lies[1] - door[1]);
		expect(Math.cos(yaw - way)).toBeGreaterThan(0.95);
	}
	expect(yawOf().yaw).not.toBeCloseTo(yawOf({ clock: ben }).yaw, 1);
	const wrong = (faces: Loose) =>
		why(film("room", { at, faces }, [beat("b", say("e", ann))], { props }));
	expect(wrong({ clock: ben })).toEqual([]);
	for (const faces of [
		{ chain: ben },
		{ clock: "nowhere" },
		{ clock: "chain" },
		{ chain: "clock" },
	])
		expect(wrong(faces)).toEqual(["away"]);
});

test("what only a film can have is told of in any other scene, and what is not there in a film", () => {
	const wrong = (begins: Loose, events: Loose[], seen?: string) =>
		why(film("log-yard", begins, [beat("b", ...events)], { seen }));
	const [at, it] = [{ at: two }, say("e2", ann)];
	expect(wrong(at, [shot("e", ann), it])).toEqual([]);
	for (const more of [
		{ how: "face", with: ben },
		{ how: "face", size: "close" },
		{ how: "face", from: "side" },
		{ how: "face", height: "low" },
		{ how: "face", shakes: true },
		{ how: "face", reaction: "doubt" },
		{ how: "pull-out" },
	])
		expect(wrong(at, [shot("e", ann, more), it], "by-rule")).toEqual([
			"onlyInFilm",
		]);
	const faces = { [ann]: ben };
	expect(wrong({ ...at, faces }, [it], "by-rule")).toEqual(["onlyInFilm"]);
	expect(wrong({ ...at, faces: { [ann]: cat } }, [it])).toEqual(["away"]);
	expect(wrong({ ...at, faces: { [cat]: ann } }, [it])).toEqual(["away"]);
	expect(wrong(at, [shot("e", ann, { shot: "wide" }), it])).toEqual([
		"filmSays",
	]);
	expect(wrong(at, [{ id: "e", do: "shot" }, it])).toEqual(["filmSays"]);
	expect(wrong(at, [{ id: "e", do: "shot", shot: "wide" }, it])).toEqual([]);
});

test("a requested reverse catches the listener's eyes without moving a word or the next shot", () => {
	const text =
		"雨が上がる前に川を渡って山の向こうにある小さな村まで歩いて行けばきっと夕暮れまでに間に合うと聞きました";
	const take = (more: Loose, words = text) =>
		played(
			film("log-yard", { at: two }, [
				beat("b", shot("e", ann, { size: "chest", ...more }), {
					...say("e2", ann),
					text: words,
				}),
				beat("c", shot("e3", ben), say("e4", ben)),
			]),
		);
	const fixed = take({});
	const table = take({ reaction: "doubt" });
	expect(table.words).toEqual(fixed.words);
	expect(table.events).toEqual(fixed.events);
	expect(table.shots.at(-1)).toEqual(fixed.shots.at(-1));
	// The stage's opening is recorded even when the first shot is at zero.
	expect(fixed.shots.map((it) => it.shot)).toEqual([
		"wide",
		"medium",
		"medium",
	]);
	expect(table.shots).toHaveLength(5);
	expect(table.shots.slice(0, 2)).toEqual(fixed.shots.slice(0, 2));
	const cue = table.people.get(ben)!.listens![0]!;
	expect(cue.reaction).toBe("doubt");
	const cut = table.shots[2]!;
	expect(cut.from).toBeCloseTo(cue.from - 0.18);
	expect(cut.of!.heads.map((it) => it.who)).toEqual([ben]);
	const back = table.shots[3]!;
	expect(back.from).toBeGreaterThan(cue.to);
	expect(back.from - cut.from).toBeGreaterThanOrEqual(1.5);
	expect(back).toEqual({ ...fixed.shots[1]!, from: back.from });
	const at = (t: number) => sceneAt(table, t).people.get(ben)!.listens;
	const middle = (cue.from + cue.to) / 2;
	expect(at(middle)?.reaction).toBe("doubt");
	expect(at(cut.from)).toBeUndefined();
	expect(at(cue.to)).toBeUndefined();
	expect(at(middle)?.how).toBeCloseTo(0.5);
	const reply = table.words[1]!.from + 0.1;
	const after = (t: number) => sceneAt(table, t).people.get(ben)!;
	expect(after(middle).lingers?.amount ?? 0).toBeCloseTo(0);
	expect(after(cue.to).lingers?.amount).toBeCloseTo(1);
	const firstReply = after(reply);
	expect(firstReply.says).toBeDefined();
	expect(after(reply).listens).toBeUndefined();
	expect(after(reply).lingers?.reaction).toBe("doubt");
	expect(after(reply).lingers!.amount).toBeGreaterThan(0.1);
	expect(after(cue.settled!).lingers).toBeUndefined();
	expect(after(reply)).toEqual(firstReply);
	expect(sceneAt(fixed, reply).people.get(ben)!.lingers).toBeUndefined();
	// Each direction survives the cut into the first syllable. Sample
	// in reverse order too, without advancing a player to get there.
	for (const reaction of ["listen", "wary", "doubt", "understand"] as const) {
		const version = take({ reaction });
		expect(version.words).toEqual(fixed.words);
		expect(version.shots.at(-1)).toEqual(fixed.shots.at(-1));
		const read = (s: number) => sceneAt(version, s).people.get(ben)!;
		const initial = read(reply);
		expect(initial.says).toEqual(sceneAt(fixed, reply).people.get(ben)!.says);
		expect(initial.lingers?.reaction).toBe(reaction);
		const end = version.people.get(ben)!.listens![0]!.settled!;
		expect(read(end).lingers).toBeUndefined();
		const later = read((reply + end) / 2).lingers!;
		expect(later.amount).toBeGreaterThan(0);
		expect(later.amount).toBeLessThan(initial.lingers!.amount);
		expect(read(middle).listens?.reaction).toBe(reaction);
		expect(read(reply)).toEqual(initial);
	}
	const wary = take({ reaction: "wary" });
	expect(wary.words).toEqual(fixed.words);
	expect(sceneAt(wary, reply).people.get(ben)!.lingers?.reaction).toBe("wary");
	// A turn towards the speaker and a departure both use a walk track.
	const pivot = wary.people.get(ben)!;
	const from = reply - 0.1;
	const step = { when: from, at: pivot.at, yaw: 0, pace: 0, gone: 0 };
	const last = { ...step, when: from + 0.25, yaw: 0.38 };
	pivot.moves.push({ act: "walk", from, to: last.when, steps: [step, last] });
	expect(sceneAt(wary, reply).people.get(ben)!.lingers?.reaction).toBe("wary");
	last.gone = 0.1;
	expect(sceneAt(wary, reply).people.get(ben)!.lingers).toBeUndefined();
	expect(take({ reaction: "listen" }, "はい。").shots).toEqual(
		take({}, "はい。").shots,
	);
	for (const more of [{ how: "push-in" }, { with: ben }])
		expect(take({ ...more, reaction: "listen" }).shots).toEqual(
			take(more).shots,
		);
});
