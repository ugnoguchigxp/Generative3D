import { expect, test } from "bun:test";
import {
	gear,
	gearing,
	gearings,
	rack,
	worm,
	type Gearing,
	type GearingName,
	type Wheel,
} from "../src/algorithms/gear";
import {
	about,
	add,
	clamp,
	cross,
	dot,
	length,
	scale,
	sub,
	type V,
} from "../src/algorithms/vector";
import { faultsOfShape } from "../scripts/models/check";
import { aloneOf } from "./alone";

const MODULE = 0.01;
const Z: V = [0, 0, 1];
type Faces = { at: V[]; faces: [V, V, V][] };
/** A place of something that has turned about a line through a place. */
function turned(p: V, at: V, line: V, angle: number): V {
	return add(at, about(line, angle, sub(p, at)));
}
/** A wheel as it is when the first one has turned so far. */
function standing(wheel: Wheel, { carrier = 0 }: Gearing, angle: number) {
	const { position, index } = wheel.shape;
	const at = Array.from({ length: position.length / 3 }, (_, i): V => {
		let p: V = [position[i * 3]!, position[i * 3 + 1]!, position[i * 3 + 2]!];
		p = turned(p, wheel.at, wheel.about, wheel.ratio * angle);
		if (wheel.slides) p = add(p, wheel.slides, angle);
		return wheel.on ? turned(p, [0, 0, 0], Z, carrier * angle) : p;
	});
	return {
		at,
		faces: Array.from(
			{ length: index.length / 3 },
			(_, i) => [0, 1, 2].map((k) => at[index[i * 3 + k]!]!) as [V, V, V],
		),
	};
}
/** How often a shape goes round a place: about 1 if that is in it, and 0 if not. */
function windings(p: V, faces: Faces["faces"]) {
	let sum = 0;
	for (const face of faces) {
		const [a, b, c] = face.map((q) => sub(q, p)) as [V, V, V];
		const [la, lb, lc] = [length(a), length(b), length(c)];
		sum +=
			2 *
			Math.atan2(
				dot(a, cross(b, c)),
				la * lb * lc + dot(a, b) * lc + dot(b, c) * la + dot(c, a) * lb,
			);
	}
	return Math.abs(sum) / (4 * Math.PI);
}
function fromLine(p: V, a: V, b: V) {
	const way = sub(b, a);
	const t = clamp(dot(sub(p, a), way) / (dot(way, way) || 1));
	return length(sub(p, add(a, way, t)));
}
function away(p: V, faces: Faces["faces"]) {
	let least = Infinity;
	for (const [a, b, c] of faces) {
		const n = cross(sub(b, a), sub(c, a));
		const long = length(n);
		if (long > 0) {
			const high = Math.abs(dot(sub(p, a), n)) / long;
			if (high >= least) continue;
			const within = [
				[a, b],
				[b, c],
				[c, a],
			].every(([u, v]) => dot(cross(sub(v!, u!), sub(p, u!)), n) >= 0);
			if (within) {
				least = high;
				continue;
			}
		}
		least = Math.min(
			least,
			fromLine(p, a, b),
			fromLine(p, b, c),
			fromLine(p, c, a),
		);
	}
	return least;
}
/** How deep one is in the other at the most, and how far they are apart, in modules. */
function between(one: Faces, other: Faces) {
	let [deep, apart] = [0, Infinity];
	for (const [a, b] of [
		[one, other],
		[other, one],
	] as const) {
		const edge = (own: Faces, s: 1 | -1) =>
			[0, 1, 2].map(
				(k) =>
					s * own.at.reduce((far, p) => Math.max(far, s * p[k]!), -Infinity),
			);
		const [low, high] = [0, 1, 2].reduce<[number[], number[]]>(
			([l, h], k) => [
				[...l, Math.max(edge(a, -1)[k]!, edge(b, -1)[k]!) - MODULE],
				[...h, Math.min(edge(a, 1)[k]!, edge(b, 1)[k]!) + MODULE],
			],
			[[], []],
		);
		const near = b.faces.filter((face) =>
			[0, 1, 2].every(
				(k) =>
					face.some((p) => p[k]! > low[k]!) &&
					face.some((p) => p[k]! < high[k]!),
			),
		);
		const own = [
			...new Map(
				a.faces
					.flatMap((face) => [
						...face,
						scale(add(add(face[0], face[1]), face[2]), 1 / 3),
					])
					.filter((p) =>
						[0, 1, 2].every((k) => p[k]! > low[k]! && p[k]! < high[k]!),
					)
					.map((p) => [p.map((v) => v.toFixed(5)).join(), p] as const),
			).values(),
		];
		const every = Math.ceil(own.length / 250);
		for (const [i, p] of own.entries()) {
			if (i % every) continue;
			const far = away(p, near) / MODULE;
			apart = Math.min(apart, far);
			if (far > Math.max(deep, 0.01) && windings(p, b.faces) > 0.5) deep = far;
		}
	}
	return { deep, apart };
}
/** Those whose teeth meet. */
const meeting = (kind: GearingName, { wheels }: Gearing) =>
	kind === "planets"
		? wheels
				.filter(({ on }) => on)
				.slice(0, 2)
				.flatMap((it) =>
					wheels.filter(({ on }) => !on).map((other) => [other, it] as const),
				)
		: wheels.slice(1).map((it, i) => [wheels[i]!, it] as const);

test.each(Object.keys(gearings) as GearingName[])(
	"%s: the teeth run in one another's gaps, and never through one another",
	(kind) => {
		for (const [teeth, others] of [
			[12, 30],
			[17, 14],
		] as const) {
			const made = gearing(kind, { teeth, others, module: MODULE, wide: 3 });
			expect(made.wheels[0]!.ratio).toBe(1);
			for (const [one, other] of meeting(kind, made))
				for (const share of [0, 0.4, 0.75]) {
					const angle = (share * Math.PI * 2) / made.wheels[0]!.teeth;
					const { deep, apart } = between(
						standing(one, made, angle),
						standing(other, made, angle),
					);
					const what = `${kind} ${teeth}:${others}, ${one.name} and ${other.name} at ${share}`;
					expect(deep, what).toBeLessThan(0.06);
					expect(apart, what).toBeLessThan(0.12);
				}
		}
	},
	30_000,
);
test("each turns as fast as its teeth have it", () => {
	const ratios = (kind: GearingName) =>
		gearing(kind, { teeth: 12, others: 36 }).wheels.map(({ ratio }) => ratio);
	expect(ratios("pair")[1]).toBeCloseTo(-1 / 3);
	expect(ratios("train")[2]).toBeCloseTo(1 / 3);
	expect(ratios("bevel")[1]).toBeCloseTo(1 / 3);
	expect(ratios("worm")[1]).toBeCloseTo(1 / 36);
	const { wheels, carrier } = gearing("planets", { teeth: 12, others: 36 });
	const ring = wheels.at(-1)!;
	expect(ring.ratio).toBe(0);
	expect(ring.teeth).toBe(12 + 2 * wheels[1]!.teeth);
	expect(carrier).toBeCloseTo(12 / (12 + ring.teeth));
});
test("every wheel is sound, whatever is asked of it", () => {
	for (const teeth of [6, 9, 17, 41, 120])
		for (const more of [
			{},
			{ body: "web" },
			{ body: "spokes" },
			{ helix: 0.4 },
			{ helix: -0.7, body: "spokes" },
			{ cone: 0.6, wide: teeth * 0.002 },
			{ inside: true },
			{ bore: 0 },
		] as const)
			expect(
				faultsOfShape(gear({ teeth, module: MODULE, wide: 0.03, ...more })),
				`${teeth} ${JSON.stringify(more)}`,
			).toEqual([]);
	expect(faultsOfShape(rack(9, MODULE, 0.03))).toEqual([]);
	expect(faultsOfShape(worm(4, MODULE, 0.05))).toEqual([]);
});
test("what cannot be is told of by its name", () => {
	const usual = { teeth: 20, module: MODULE, wide: 0.03 };
	expect(() => gear({ ...usual, teeth: 5 })).toThrow(/teeth/);
	expect(() => gear({ ...usual, module: 0 })).toThrow(/module/);
	expect(() => gear({ ...usual, bore: 1 })).toThrow(/bore/);
	expect(() => gear({ ...usual, body: "web", bore: 0.16 })).toThrow(/bore/);
	expect(() => gear({ ...usual, cone: 0.5, wide: 1 })).toThrow(/wide/);
	expect(() => gearing("chain" as GearingName)).toThrow(/pair, train/);
	expect(() => gearing("pair", { teeth: 7 })).toThrow(/teeth/);
});
test("a wheel is made alone, where there is nothing but the language", async () => {
	const alone = await aloneOf<{ gear: typeof gear }>("gear");
	const asked = { teeth: 14, module: MODULE, wide: 0.02 };
	expect(Array.from(alone.gear(asked).position)).toEqual(
		Array.from(gear(asked).position),
	);
});
