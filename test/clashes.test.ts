/** What tells who goes through what (scripts/play/clashes): that it finds what is so, how far, and nothing that only comes near. */
import { expect, test } from "bun:test";
import {
	Bone,
	BoxGeometry,
	DetachedBindMode,
	Group,
	MeshBasicMaterial,
	Skeleton,
	SkinnedMesh,
	Uint16BufferAttribute,
	Float32BufferAttribute,
} from "three";
import {
	crossings,
	heapOf,
	near,
	seen,
	wayOut,
} from "../scripts/play/clashes/geometry";
import { roomOf, shapeOf } from "../scripts/play/clashes/shapes";
import { clashingIn } from "../scripts/write/clashing";
import { randomOf } from "../src/algorithms/random";
import type { V } from "../src/algorithms/vector";
import { emptyWork, type Work } from "../src/play";

/** The six sides of a box, each of two triangles; `open`: without its top. */
function box([x, y, z]: V, [wide, high, deep]: V, open = false) {
	const corner = (i: number): V => [
		x + (i & 1 ? wide : -wide) / 2,
		y + (i & 2 ? high : -high) / 2,
		z + (i & 4 ? deep : -deep) / 2,
	];
	const sides = [
		[0, 1, 5, 4],
		[0, 1, 3, 2],
		[4, 5, 7, 6],
		[0, 2, 6, 4],
		[1, 3, 7, 5],
		...(open ? [] : [[2, 3, 7, 6]]),
	];
	return heapOf(
		new Float32Array(
			sides.flatMap(([a, b, c, d]) =>
				[a, b, c, a, c, d].flatMap((i) => corner(i!)),
			),
		),
	);
}

test("two that stand beside each other do not go through one another", () => {
	const [a, b] = [box([0, 0, 0], [1, 1, 1]), box([1.02, 0, 0], [1, 1, 1])];
	expect(near(a.box, b.box)).toBe(false);
	expect(near(a.box, b.box, 0.05)).toBe(true);
	expect(crossings(b)(a)).toEqual([]);
	expect(wayOut(a, b)?.by).toBe(0);
});

test("the shortest way out is told, and how far that is", () => {
	const a = box([0, 0, 0], [0.4, 1, 0.4]);
	const b = box([0.33, 0.1, 0.03], [0.4, 1, 0.4]);
	expect(crossings(b)(a).length).toBeGreaterThan(3);
	const out = wayOut(a, b)!;
	expect(out.way[0]).toBeCloseTo(-1, 6);
	expect(out.by).toBeGreaterThanOrEqual(0.07);
	expect(out.by).toBeLessThanOrEqual(0.1);
});

test("an arm in a jar with thin sides is not out of it while it is within", () => {
	const jar = box([0, 0, 0], [0.4, 0.4, 0.4], true);
	const arm = box([0.35, 0, 0], [0.5, 0.06, 0.06]);
	const out = wayOut(arm, jar)!;
	// (Its end is 10 cm within: it goes back the way that it came.)
	expect(out.way[0]).toBeCloseTo(1, 6);
	expect(out.by).toBeGreaterThanOrEqual(0.1);
	expect(out.by).toBeLessThanOrEqual(0.13);
});

test("one sees a place that nothing is before", () => {
	const wall = box([0, 0, 1], [1, 1, 0.1]);
	expect(seen([0, 0, 3], [0, 0, 0], [wall])).toBe(false);
	expect(seen([2, 0, 3], [2, 0, 0], [wall])).toBe(true);
	// (What is right at the place is what one looks at.)
	expect(seen([0, 0, 3], [0, 0, 1.05], [wall])).toBe(true);
});

test("a crowd is looked at where it stands, though its bones know nothing of that, and so is somebody whose bones do", () => {
	const skinned = () => {
		const shape = new BoxGeometry(1, 1, 1);
		const { count } = shape.attributes.position!;
		const zeros = new Uint16BufferAttribute(new Uint16Array(count * 4), 4);
		shape.setAttribute("skinIndex", zeros);
		const all = Array.from({ length: count }, () => [1, 0, 0, 0]).flat();
		shape.setAttribute("skinWeight", new Float32BufferAttribute(all, 4));
		return new SkinnedMesh(shape, new MeshBasicMaterial());
	};
	const middle = (object: Group) => {
		object.position.set(3, 0, -8);
		object.updateMatrixWorld(true);
		const { min, max } = shapeOf(object).box;
		return min.map((it, k) => (it + max[k]!) / 2);
	};
	const crowd = skinned();
	crowd.bindMode = DetachedBindMode;
	crowd.bind(new Skeleton([new Bone()]));
	expect(middle(new Group().add(crowd))).toEqual([3, 0, -8]);
	const one = skinned();
	const bone = new Bone();
	one.add(bone);
	one.bind(new Skeleton([bone]));
	expect(middle(new Group().add(one))).toEqual([3, 0, -8]);
});

test("where many triangles are left out at once, none is that goes through another", () => {
	const random = randomOf(7, 3);
	const some = (many: number, wide: number) =>
		heapOf(
			new Float32Array(
				Array.from({ length: many }, () => {
					const at = [0, 1, 2].map(() => (random() - 0.5) * wide);
					return Array.from(
						{ length: 9 },
						(_, k) => at[k % 3]! + (random() - 0.5) * 0.3,
					);
				}).flat(),
			),
		);
	/** One by one, each in a heap of its own: nothing is left out then. */
	const alone = ({ corners }: ReturnType<typeof heapOf>) =>
		Array.from({ length: corners.length / 9 }, (_, i) =>
			heapOf(corners.slice(i * 9, i * 9 + 9)),
		);
	const [a, b] = [some(300, 2), some(300, 2)];
	const by: V = [0.11, -0.07, 0.23];
	const ones = alone(b).map((it) => crossings(it));
	const all = alone(a).flatMap((one) =>
		ones.flatMap((cross) => cross(one, by)),
	);
	expect(all.length).toBeGreaterThan(50);
	expect(crossings(b)(a, by)).toHaveLength(all.length);
});

test("several works looked at one after the other are each found to be as they are alone", async () => {
	const clashing = clashingIn(new URL("..", import.meta.url).pathname);
	const work = (mark: string) =>
		({
			...emptyWork(),
			cast: [
				{ id: "ann", name: "アン", person: { seed: 3, age: 30 } },
				{ id: "ben", name: "ベン", person: { seed: 4, age: 40 } },
			],
			stages: {
				hall: {
					like: "room",
					set: {
						things: [],
						spots: [
							{ id: "one", at: { in: "middle" } },
							{ id: "two", at: { of: "one", side: "left", gap: "near" } },
							{ id: "far", at: { of: "one", side: "left", gap: "far" } },
						],
					},
				},
			},
			scenes: [
				{
					id: "s",
					title: "部屋",
					stage: "hall",
					time: "day",
					seen: "by-rule",
					begins: { at: { ann: "one", ben: mark } },
					beats: [
						{
							id: "b",
							events: [
								{ id: "e", do: "startle", who: "ann", how: "back" },
								{ id: "w", do: "wait", long: "usual" },
							],
						},
					],
				},
			],
		}) as unknown as Work;
	const works = ["far", "two", "far", "two"].map(work);
	const scenes = ["s"];
	const [all, alone] = await Promise.all([
		clashing.each!(works.map((it) => ({ work: it, scenes }))),
		clashing(works[1]!, scenes),
	]);
	expect(all.map((it) => it !== undefined)).toEqual([true, true, true, true]);
	expect(all[1]).toEqual(alone!);
	expect(all[3]).toEqual(alone!);
	expect(all[2]).toEqual(all[0]!);
}, 60_000);

test("out of doors what stands on a square counts as well, where it stands there", () => {
	const on = (like: string) => {
		const work = { ...emptyWork(), stages: { own: { like, values: {} } } };
		return roomOf(work as Work, "own", {});
	};
	const town = on("stone-town");
	expect([...town.keys()]).toContain("room:fountain");
	expect([...on("frontier-street").keys()]).toContain("room:house");
	const { min, max } = town.get("room:bench")!.box;
	// (One that somebody sits on: it has its feet on the ground, and is no higher than a back.)
	expect(Math.abs(min[1])).toBeLessThan(0.1);
	expect(max[1]).toBeLessThan(1.2);
	expect(on("river-bank").size).toBe(0);
});

test("what is drawn beyond the ground that it is said to take is written down as it is, and nothing else is", async () => {
	const run = Bun.spawn(
		[
			process.execPath,
			new URL("../scripts/play/clashes/drawn.ts", import.meta.url).pathname,
			"check",
			"sickbed",
			"rosetta",
			"mudbird",
			"chair",
		],
		{ stdout: "pipe" },
	);
	expect((await new Response(run.stdout).text()).trim()).toBe(
		"all as it is written",
	);
	expect(await run.exited).toBe(0);
}, 60_000);
