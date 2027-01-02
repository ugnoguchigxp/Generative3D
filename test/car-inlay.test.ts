import { expect, test } from "bun:test";
import { car, valuesOf, type Car, type CarName } from "../src/algorithms/car";
import {
	corner,
	crease,
	mirrored,
	net,
	smoothed,
} from "../src/algorithms/car/cage";
import {
	ellipse,
	inlaid,
	rounded,
	sight,
	within,
} from "../src/algorithms/car/inlay";
import { cut } from "../src/algorithms/car/panels";
import type { Solid } from "../src/algorithms/solid";

const areaOf = ({ position: P, index: I }: Solid) => {
	let sum = 0;
	for (let t = 0; t < I.length; t += 3) {
		const at = (k: number) => P.slice(I[t + k]! * 3, I[t + k]! * 3 + 3);
		const [a, b, c] = [at(0), at(1), at(2)] as [number[], number[], number[]];
		const [u, v] = [b.map((x, k) => x - a[k]!), c.map((x, k) => x - a[k]!)] as [
			number[],
			number[],
		];
		sum +=
			Math.hypot(
				u[1]! * v[2]! - u[2]! * v[1]!,
				u[2]! * v[0]! - u[0]! * v[2]!,
				u[0]! * v[1]! - u[1]! * v[0]!,
			) / 2;
	}
	return sum;
};
/** A flat board two metres wide and one high that looks to +z, as the skin of a car. */
function board() {
	const n = net();
	const row = (y: number) =>
		[0, 0.5, 1].map((x) => corner(n, [x, y, 0])) as [number, number, number];
	const [low, high] = [row(0), row(1)];
	for (const c of [0, 1])
		n.faces.push({
			v: [low[c]!, low[c + 1]!, high[c + 1]!, high[c]!],
			panel: "board",
			cell: { patch: "board", c, l: 0, side: "" },
		});
	crease(n, low, 9);
	crease(n, [low[2], high[2]], 9);
	crease(n, high, 9);
	const fine = smoothed(mirrored(n), 3);
	const panel = cut(fine, () => ({ half: 0, sink: 0, deep: 0.01 })).get(
		"board",
	)!;
	return { fine, panel, open: inlaid(fine, [panel.skin], [panel.seam]) };
}

test("what is cut out of a skin and what is left of it are together what was there", () => {
	const { panel, open } = board();
	const whole = areaOf(panel.skin);
	const ring = ellipse(0.2, 0.1, 40);
	const o = open(sight([0.5, 0.5, 0], 0), [ring]);
	const piece = areaOf(o.cover(0, 0));
	expect(piece).toBeCloseTo(Math.PI * 0.2 * 0.1, 3);
	// (One on either side.)
	expect(areaOf(panel.skin)).toBeCloseTo(whole - 2 * piece, 6);
	expect(areaOf(o.ground(0.05))).toBeCloseTo(piece, 6);
	const round = ring.reduce((sum, [x, y], i) => {
		const [u, v] = ring[(i + 1) % ring.length]!;
		return sum + Math.hypot(u - x, v - y);
	}, 0);
	expect(areaOf(o.edge(0.05))).toBeCloseTo(round * 0.05, 5);
});
test("outlines that overlap make one opening, with no edge inside it", () => {
	const { panel, open } = board();
	const whole = areaOf(panel.skin);
	const square = (x: number) =>
		[
			[x - 0.1, -0.1],
			[x + 0.1, -0.1],
			[x + 0.1, 0.1],
			[x - 0.1, 0.1],
		] as const;
	const o = open(sight([0, 0.5, 0], 0), [square(-0.05), square(0.05)], false);
	expect(areaOf(panel.skin)).toBeCloseTo(whole - 0.3 * 0.2, 6);
	expect(areaOf(o.edge(0.1))).toBeCloseTo(2 * (0.3 + 0.2) * 0.1, 5);
});
test("a place of an opening is on the skin, and corners are drawn round", () => {
	const { open } = board();
	const square = [
		[-0.1, -0.1],
		[0.1, -0.1],
		[0.1, 0.1],
		[-0.1, 0.1],
	] as const;
	const o = open(sight([0.5, 0.5, 0], 0), [rounded(square, 0.03)]);
	expect(o.on(0.04, -0.02, 0.01).at.map((x) => +x.toFixed(6))).toEqual([
		0.54, 0.48, -0.01,
	]);
	const piece = areaOf(o.cover(0, 0));
	expect(piece).toBeLessThan(0.04);
	expect(piece).toBeGreaterThan(0.039);
	expect(() => open(sight([5, 5, 0], 0), [square])).toThrow("no skin");
});

test("an outline drawn in keeps to its shape, however sharp its corners are", () => {
	// The lid of a lamp on a low bonnet, as one looks down on it: its corners are rounder than it is drawn in at two only.
	const slanting = [
		[-0.151, -0.085],
		[0.121, 0.035],
		[0.149, 0.105],
		[-0.134, -0.018],
	] as const;
	const { panel, open } = board();
	const whole = areaOf(panel.skin);
	const ring = rounded(slanting, 0.008);
	const o = open(sight([0.5, 0.5, 0], 0), [ring], false);
	const taken = whole - areaOf(panel.skin);
	expect(areaOf(o.cover(0.0025, 0))).toBeGreaterThan(taken * 0.8);
	expect(areaOf(o.cover(0.0025, 0))).toBeLessThan(taken * 0.95);
	expect(within(ring, 0.5)).toEqual([]);
});

const make = (name: CarName, asked: Record<string, string>) =>
	car(name, asked as Parameters<typeof car>[1], 0, 0);
const has = (made: Car, part: string) =>
	made.parts.some(({ name }) => name.startsWith(part));
const words = (value: string) =>
	(valuesOf("sedan")[value] as unknown as { of: string[] }).of;
test("every kind of lamp, grille, bumper and vent can be asked of any car", () => {
	for (const name of ["sedan", "van", "truck"] as const) {
		for (const lamp of words("lamp"))
			expect([name, lamp, has(make(name, { lamp }), "lamp light")]).toEqual([
				name,
				lamp,
				true,
			]);
		for (const grille of words("grille"))
			expect(has(make(name, { grille }), "grille ground")).toBe(
				grille !== "none",
			);
		for (const bumper of words("bumper"))
			expect(has(make(name, { bumper }), "bumper front")).toBe(
				bumper !== "one",
			);
	}
	for (const tail of words("tail"))
		expect([tail, has(make("van", { tail }), "tail ")]).toEqual([tail, true]);
	expect(has(make("sedan", { vents: "wings" }), "wing vents")).toBe(true);
	expect(has(make("sedan", { vents: "lid" }), "lid vent")).toBe(true);
}, 30_000);
test("where there is no room for one it says which it has instead", () => {
	for (const [name, asked, what] of [
		["sedan", { tail: "post" }, "tail: block"],
		["sedan", { lamp: "low", bumper: "bar" }, "lamp: block"],
		["sedan", { lamp: "low", bumper: "ledge" }, "lamp: block"],
		["truck", { lamp: "hidden" }, "lamp: block"],
		["van", { vents: "lid" }, "vents: none"],
		["truck", { vents: "wings" }, "vents: none"],
		["offroad", { tail: "band" }, "tail: tall"],
	] as const)
		expect(make(name, asked).told).toContain(what);
});
test("lamps that are folded away lie under their lids on every bonnet, and come up with them", () => {
	for (const name of [
		"trueno-86",
		"sedan",
		"sports",
		"hatch",
		"van",
		"offroad",
		"porsche-911",
		"land-cruiser",
	] as const) {
		const made = make(name, { lamp: "hidden" });
		const { at, most } = made.joints.find((j) => j.name === "lamps")!;
		const placesOf = (part: string) => {
			const { position } = made.parts.find((p) => p.name === part)!.shape;
			return Array.from(
				{ length: position.length / 3 },
				(_, i) => position.slice(i * 3, i * 3 + 3) as [number, number, number],
			).filter(([x]) => x > 0);
		};
		const [lid, light] = [placesOf("lamp lid"), placesOf("lamp light")];
		expect([name, lid.length > 0]).toEqual([name, true]);
		const highest = (places: typeof lid) =>
			Math.max(...places.map(([, y]) => y));
		for (const [x, y, z] of light) {
			const over = lid.reduce((a, b) =>
				Math.hypot(a[0] - x, a[2] - z) < Math.hypot(b[0] - x, b[2] - z) ? a : b,
			);
			expect([name, y < over[1]]).toEqual([name, true]);
		}
		const up = light.map(([x, y, z]): [number, number, number] => [
			x,
			at[1] + (y - at[1]) * Math.cos(most) + (z - at[2]) * Math.sin(most),
			at[2] + (z - at[2]) * Math.cos(most) - (y - at[1]) * Math.sin(most),
		]);
		expect(highest(up)).toBeGreaterThan(highest(light) + 0.07);
	}
});
test("what is let into the body stays off the panels that open", () => {
	const reach = (made: Car, part: string, k: 0 | 1 | 2) => {
		const all = made.parts
			.filter((p) => p.name === part)
			.flatMap((p) => p.shape.position.filter((_, i) => i % 3 === k));
		expect([part, all.length > 0]).toEqual([part, true]);
		return all.reduce(
			([low, high], x) => [Math.min(low, x), Math.max(high, x)] as const,
			[Infinity, -Infinity] as const,
		);
	};
	// Round lamps under the lid, or under the gate
	for (const name of ["gt-r", "sedan", "hatch", "wagon", "van"] as const) {
		const made = make(name, { tail: "rings" });
		expect(
			made.parts.filter((p) => p.name.startsWith("tail ")),
		).not.toContainEqual(expect.objectContaining({ on: "lid" }));
		expect(reach(made, "tail ruby 0.19", 1)[1]).toBeLessThan(
			reach(made, "lid", 1)[0] + 0.012,
		);
	}
	expect(make("offroad", { tail: "rings" }).told).toContain("tail: tall");
	// A large grille under the bonnet
	for (const name of ["dump", "truck", "gt-r", "sedan"] as const)
		for (const grille of ["board", "mouth"]) {
			const made = make(name, { grille });
			expect(reach(made, "grille ground", 1)[1]).toBeLessThan(
				reach(made, "bonnet", 1)[0] + 0.03,
			);
		}
	// Openings between the front wheels and the doors
	for (const name of [
		"gt-r",
		"sedan",
		"wagon",
		"offroad",
		"trueno-86",
	] as const) {
		const made = make(name, { vents: "wings" });
		expect(made.told).toEqual([]);
		// (Both edges slant.)
		expect(reach(made, "wing vents", 2)[0]).toBeGreaterThan(
			reach(made, "door1.L", 2)[1] - 0.02,
		);
	}
	expect(make("porsche-911", { vents: "wings" }).told).toContain("vents: none");
	// A plate before the step of a bumper
	for (const name of ["sedan", "porsche-911", "trueno-86"] as const) {
		const made = make(name, { bumper: "ledge", tail: "block" });
		expect(reach(made, "plate rear", 2)[0]).toBeLessThan(
			reach(made, "bumper strip rear", 2)[0],
		);
	}
});
