/** Whoever looks into something has an eye right at the glass, however they are built, and gets there without a leap. */
import { expect, test } from "bun:test";
import { Quaternion, Vector3 } from "three";
import { looked } from "../src/acting/gaze";
import { Bones } from "../src/acting/turns";
import {
	extremes,
	type Id,
	PICTURE,
	pairs,
	played,
	type Scene2,
	stage,
	things,
} from "./acting-two.fixture";

const some = [
	[extremes.tall, extremes.short],
	[extremes.old, extremes.child],
	pairs[13]!,
] as const;
/** The spectroscope's eyepiece is half a metre ahead, 1.212 m from the floor. */
const table = { ...stage.marks.table!, high: 0.812, spot: [0, 3.7] as const };
const floor = { ...stage, marks: { ...stage.marks, table } };
const eyesOf = (s: Scene2, id: Id, second: number) => {
	const { acted } = s.at(id, second);
	const { irises } = s.cast[id].built;
	return (["left", "right"] as const).map((side) =>
		acted.bones.carried("head", irises[side]).applyMatrix4(acted.root),
	);
};
const least = (eyes: readonly Vector3[], glass: Vector3) =>
	Math.min(...eyes.map((it) => it.distanceTo(glass)));
/** Metres that an eye goes from one picture to the next at the most, between two moments. */
function leapOf(s: Scene2, id: Id, from: number, to: number) {
	let most = 0;
	let last: Vector3[] | undefined;
	for (let t = from; t <= to; t += PICTURE) {
		const eyes = eyesOf(s, id, t);
		if (last) most = Math.max(most, eyes[0]!.distanceTo(last[0]!));
		last = eyes;
	}
	return most;
}

test.each(some)(
	"a hollow reed is held right before an eye, by whoever has it and whoever gets it",
	(...pair) => {
		const s = played(
			[pair[0], pair[1]],
			[
				{ do: "use", who: "one", what: "sighttube", how: "peep" },
				{ do: "give", who: "one", what: "sighttube", to: "two" },
				{ do: "use", who: "two", what: "sighttube", how: "peep" },
			],
			{ one: "here", two: "beside", sighttube: "one" },
		);
		const place = things.sighttube.uses!.peep!.at;
		for (const id of ["one", "two"] as const) {
			const use = s.moves.get(id)!.moves.find((it) => it.act === "use")!;
			const middle = (use.from + use.to) / 2;
			const glass = new Vector3(...place).applyMatrix4(
				s.at(id, middle).acted.holds!,
			);
			const off = least(eyesOf(s, id, middle), glass);
			expect(off).toBeGreaterThan(0.005);
			expect(off).toBeLessThan(0.05);
			// (The head keeps still for it: what moves is the hand.)
			expect(leapOf(s, id, use.from, use.to)).toBeLessThan(0.02);
		}
	},
	30_000,
);

test.each(some)(
	"a toy in one hand is held up upright, between whoever has it and whoever is to see it",
	(...pair) => {
		const s = played(
			[pair[0], pair[1]],
			[{ do: "use", who: "one", what: "toy", how: "show", on: "two" }],
			{ one: "here", two: "beside", toy: "one" },
		);
		const { from, to } = s.moves
			.get("one")!
			.moves.find((it) => it.act === "use")!;
		const holds = s.at("one", (from + to) / 2).acted.holds!;
		const [low, high] = [-0.1, 0.1].map((y) =>
			new Vector3(0, y, 0).applyMatrix4(holds),
		) as [Vector3, Vector3];
		expect(high.y - low.y).toBeGreaterThan(0.19);
		const [mine, theirs] = (["one", "two"] as const).map(
			(id) => eyesOf(s, id, (from + to) / 2)[0]!,
		) as [Vector3, Vector3];
		const way = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
		// (The arm of a child is short.)
		expect(way(low, mine)).toBeGreaterThan(0.18);
		expect(way(low, theirs)).toBeLessThan(way(mine, theirs));
		// As high as a chest or a mouth.
		expect(mine.y - low.y).toBeWithin(-0.05, 0.55);
	},
	30_000,
);

test.each([
	["who is of the usual build", pairs[11]![0], 0.05],
	["who is old", extremes.old, 0.05],
	["who is very short", extremes.short, 0.13],
	// (No back is bent further than it goes.)
	["who is very tall", extremes.tall, 0.2],
] as const)(
	"whoever bends over a spectroscope gets an eye near its eyepiece: %s",
	(_, who, near) => {
		const s = played(
			[who, extremes.child],
			[
				{
					do: "gesture",
					who: "one",
					how: "look-into",
					to: "tablescope",
				},
			],
			{ one: "table", two: "there", tablescope: "table" },
			{ floor },
		);
		const { from, to } = s.events.find(({ id }) => id === "e0")!;
		const middle = (from + to) / 2;
		const { around } = s.at("one", middle);
		const glass = around.eyepiece!("tablescope")!;
		const eyes = eyesOf(s, "one", middle);
		expect(least(eyes, glass)).toBeLessThan(near);
		// It is one eye that is over it, and not their nose.
		const across = eyes[1]!.clone().sub(eyes[0]!);
		const beside = eyes.map((it) =>
			Math.abs(glass.clone().sub(it).dot(across) / across.lengthSq()),
		);
		expect(Math.min(...beside)).toBeLessThan(0.25);
		// Upright before it and after it.
		const [before, bent, after] = [from, middle, to].map(
			(t) => eyesOf(s, "one", t)[0]!.y,
		) as [number, number, number];
		expect(before - bent).toBeGreaterThan(0.1);
		expect(Math.abs(after - before)).toBeLessThan(0.02);
		expect(leapOf(s, "one", from, to)).toBeLessThan(0.07);
	},
	30_000,
);

test("no head goes back for the face of somebody close behind, and it still bends to what is in their hands", () => {
	const { built } = played([...some[0]], [], { one: "here", two: "beside" })
		.cast.one;
	/** Degrees that the head goes up and to the left, to look at a place from between their feet. */
	const goes = (x: number, y: number, z: number) => {
		const bones = new Bones(built, built.idle.at(0));
		const level = bones.turn("head");
		const at = new Vector3(x, built.eyes + y, z);
		const ahead = { left: 0, down: 0, far: 3 };
		looked(bones, built, { ahead, at, how: 1 }, level, new Quaternion());
		const face = new Vector3(0, 0, 1).applyQuaternion(
			bones.turn("head").multiply(level.invert()),
		);
		return [Math.asin(face.y), Math.atan2(face.x, face.z)].map(
			(it) => (it * 180) / Math.PI,
		) as [number, number];
	};
	for (const [x, y, z] of [
		[0.05, 0.08, -0.35],
		[0.05, -0.05, -0.35],
		[0.3, 0.05, -0.4],
	] as const) {
		const [up] = goes(x, y, z);
		expect(up).toBeLessThan(8);
		expect(up).toBeGreaterThan(-12);
	}
	expect(goes(0.05, -0.35, 0.3)[0]).toBeLessThan(-25);
	expect(goes(0.05, -0.5, -0.1)[0]).toBeLessThan(-35);
	expect(goes(0.7, 0, 0.05)[1]).toBeGreaterThan(45);
});
