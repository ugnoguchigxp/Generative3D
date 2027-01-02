import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import { Vector3 } from "three";
import { mendeleev } from "../src/props/modelled/mendeleev";
import { fileOf, type Model } from "../src/props/modelled/plans";
import { type Plays, playedAt, playing } from "../src/props/modelled/playing";

type Name = keyof typeof mendeleev;
const files = Object.keys(mendeleev) as Name[];
const asset = (name: Name) =>
	join(import.meta.dir, "../src/props/modelled/assets", name + ".glb");
await MeshoptDecoder.ready;
const io = new NodeIO()
	.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
	.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
async function partsOf(name: Name) {
	const nodes = (await io.read(asset(name))).getRoot().listNodes();
	return new Map(
		nodes.map((node) => {
			const { min, max } = getBounds(node);
			const lo = new Vector3(...min),
				hi = new Vector3(...max);
			return [
				node.getName(),
				{ lo, hi, centre: lo.clone().lerp(hi, 0.5) },
			] as const;
		}),
	);
}

test.each(files)(
	"%s has its Blender source and all its moving parts in a single GLB of at most 20,000 bytes",
	async (name) => {
		expect(
			await Bun.file(
				join(import.meta.dir, "../scripts/stage-props", name + ".blend"),
			).exists(),
		).toBe(true);
		expect(Bun.file(asset(name)).size).toBeLessThanOrEqual(20_000);
		const parts = await partsOf(name);
		const model: Model = mendeleev[name];
		for (const [does, plays] of Object.entries(model.plays!)) {
			expect(fileOf(name, { does })).toBe(name);
			for (const [part, movement] of Object.entries(plays)) {
				expect(parts.has(part)).toBe(true);
				if (movement.with) expect(plays[movement.with]).toBeDefined();
				let last = -Infinity;
				for (const key of movement.keys) {
					expect(key.at).toBeGreaterThan(last);
					last = key.at;
				}
			}
		}
	},
);
test("the five and arsenic leave two equal places by taking exactly the same path", async () => {
	const cards = await partsOf("suitgap"),
		tiles = await partsOf("oxygenrows");
	const move = mendeleev.suitgap.plays["two-gaps"],
		shift = mendeleev.oxygenrows.plays["two-gaps"];
	for (const t of [-1, 0, 0.3, 0.6, 0.84, 3]) {
		const x = tiles.get("arsenic")!.centre.x + playedAt(shift.arsenic, t).to[0];
		expect(x).toBeCloseTo(
			cards.get("spade-5")!.centre.x + playedAt(move["spade-5"], t).to[0],
			3,
		);
		if (t <= 0) expect(x).toBeCloseTo(-0.385, 3);
		if (t >= 0.84) expect(x).toBeCloseTo(1.155, 3);
		expect(playedAt(shift.gallium, t).seen).toBe(false);
		expect(playedAt(shift.germanium, t).seen).toBe(false);
	}
	for (const [n, element] of [
		[3, "gallium"],
		[4, "germanium"],
	] as const) {
		const x = tiles.get(element)!.centre.x;
		expect(x).toBeCloseTo((n - 3.5) * 0.77, 3);
		expect(x).toBeCloseTo(cards.get("spade-" + n)!.centre.x, 2);
	}
});
test("leave thinking time with gallium between the two choices and keep the other seat empty", () => {
	const row = mendeleev.oxygenrows.plays;
	const ga = row["try-ga"].gallium;
	for (const t of [0.4, 2, 3.4]) expect(playedAt(ga, t).to[0]).toBe(0.385);
	expect(playedAt(ga, 5)).toEqual(playedAt(row["seat-ga"].gallium, 0));
	expect(playedAt(row["seat-ga"].germanium, 10).seen).toBe(false);
	expect(playedAt(row["seat-ge"].germanium, 0).seen).toBe(false);
	expect(playedAt(row["seat-ge"].germanium, 1).seen).toBe(true);
});
test("compare the two years, reveal 72, underline both 68s and return to the 1871 table", async () => {
	const parts = await partsOf("massgap");
	const motion = playing(mendeleev.massgap.plays[""], [0, 0, 0]);
	const visible = (t: number) => {
		motion.set(t);
		const names: string[] = [];
		motion.object.traverseVisible((node) => {
			for (const [name, group] of motion.groups)
				if (group === node) names.push(name);
		});
		return names;
	};
	expect(visible(0)).toEqual(["grid"]);
	expect(visible(0.8)).toEqual(["grid", "weights"]);
	expect(visible(2.5)).toEqual(["dates"]);
	expect(visible(4.49)).toEqual(["dates"]);
	expect(visible(4.5)).toEqual(["dates", "revised"]);
	expect(visible(7.5)).toEqual(["dates", "revised", "kept"]);
	expect(parts.get("kept")!.hi.x).toBeLessThan(parts.get("revised")!.lo.x);
	expect(visible(10)).toEqual(["grid", "weights"]);
	expect(visible(3)).toEqual(["dates"]);
});
test("show the two known volumes, then the prediction, then one pair of equal cubes before the total", () => {
	const screens = mendeleev.samevolume.plays[""];
	const visible = (time: number) =>
		Object.keys(screens).filter(
			(part) => playedAt(screens[part as keyof typeof screens], time).seen,
		);
	expect(visible(0)).toEqual(["sides"]);
	expect(visible(2.99)).toEqual(["sides"]);
	expect(visible(3)).toEqual(["sides", "middle"]);
	expect(visible(5)).toEqual(["boxes"]);
	expect(visible(7.6)).toEqual(["boxes", "metal"]);
	expect(visible(8)).toEqual(["boxes", "metal", "metal-mass"]);
	expect(visible(10)).toEqual([
		"boxes",
		"metal",
		"metal-mass",
		"tap",
		"water",
		"surface",
		"stream",
	]);
	expect(visible(12.99)).toEqual([
		"boxes",
		"metal",
		"metal-mass",
		"water",
		"surface",
	]);
	const both = [
		"boxes",
		"metal",
		"metal-mass",
		"water",
		"surface",
		"water-mass",
	];
	expect(visible(13)).toEqual(both);
	expect(visible(15.99)).toEqual(both);
	expect(visible(16)).toEqual(["six"]);
	expect(visible(0)).toEqual(["sides"]);
});
test("the metal fits the box and the rising water reaches its height, with the spout fixed", async () => {
	const parts = await partsOf("samevolume");
	const motion = playing(mendeleev.samevolume.plays[""], [0, 0, 0]);
	const position = (name: string, edge: "lo" | "hi" | "centre") =>
		motion.placed(name, parts.get(name)![edge]);
	const metal = parts.get("metal")!,
		water = parts.get("water")!;
	expect(metal.hi.x - metal.lo.x).toBeCloseTo(water.hi.x - water.lo.x, 3);
	expect(metal.centre.x).toBeCloseTo(-water.centre.x, 3);
	motion.set(6.5);
	motion.object.updateMatrixWorld(true);
	expect(position("metal", "lo").y).toBeGreaterThan(
		position("boxes", "lo").y + 0.55,
	);
	for (const t of [9, 9.5, 10, 10.5, 11, 13, 9.75]) {
		motion.set(t);
		motion.object.updateMatrixWorld(true);
		const height = 0.55 * Math.min((t - 9) / 2, 1);
		expect(position("metal", "lo").y).toBeCloseTo(0.6, 3);
		expect(position("water", "lo").y).toBeCloseTo(0.6, 3);
		expect(position("water", "hi").y).toBeCloseTo(0.6 + height, 3);
		expect(position("surface", "lo").y).toBeCloseTo(0.6 + height, 3);
		if (t < 11) {
			expect(position("stream", "hi").y).toBeCloseTo(1.53, 3);
			expect(position("stream", "lo").y).toBeCloseTo(0.65 + height, 3);
		} else {
			expect(position("surface", "hi").y).toBeCloseTo(
				position("metal", "hi").y,
				3,
			);
			expect(motion.groups.get("stream")!.visible).toBe(false);
		}
	}
});
test("equal cubes, level pans, six measured volumes of water a little heavier than one of gallium", async () => {
	const parts = await partsOf("waterbeam");
	const water = Array.from({ length: 6 }, (_, i) => "water-" + i);
	for (const name of [...water, "metalblock"]) {
		const part = parts.get(name)!;
		for (const length of part.hi.clone().sub(part.lo).toArray())
			expect(length).toBeCloseTo(0.3, 2);
	}
	const check = (plays: Plays, measured: boolean) => {
		const motion = playing(plays, [0, 0, 0]);
		const point = (part: string, p: Vector3) => motion.placed(part, p);
		for (const t of [0, 0.9, 1, 2, 3, 4, 5, 6, 1.6]) {
			motion.set(t);
			motion.object.updateMatrixWorld(true);
			for (const [side, x] of [
				["left", -1],
				["right", 1],
			] as const) {
				const pin = new Vector3(x, 1.54, 0);
				expect(point(side, pin).distanceTo(point("beam", pin))).toBeLessThan(
					1e-6,
				);
				expect(point(side, pin).y).toBeCloseTo(
					point(side, pin.clone().setX(x + 0.5)).y,
					6,
				);
			}
			if (Number.isInteger(t)) {
				expect(
					water.filter((name) => motion.groups.get(name)!.visible),
				).toHaveLength(measured ? 6 : Math.min(t + 1, 6));
				for (const name of [...water, "metalblock"]) {
					const pos = parts.get(name)!.centre;
					expect(
						point(name, pos).distanceTo(
							point(name === "metalblock" ? "right" : "left", pos),
						),
					).toBeLessThan(1e-6);
				}
			}
			if (t === 6) {
				const difference =
					point("left", new Vector3(-1, 0.49, 0)).y -
					point("right", new Vector3(1, 0.49, 0)).y;
				expect(difference).toBeLessThan(0);
				if (!measured) expect(Math.abs(difference)).toBeLessThan(0.02);
			}
		}
	};
	check(mendeleev.waterbeam.plays["six-waters"], false);
	check(mendeleev.waterbeam.plays["just-under"], true);
});
test("only the first violet line is visible until the second observation", () => {
	const p = mendeleev.violetrays.plays;
	expect(playedAt(p["find-line"].first, 0).seen).toBe(false);
	expect(playedAt(p["find-line"].first, 2).seen).toBe(true);
	expect(playedAt(p["find-line"].known, 4.3).seen).toBe(true);
	expect(playedAt(p["find-line"].second, 10).seen).toBe(false);
	expect(playedAt(p["next-line"].second, 1).seen).toBe(true);
});
test("the solid shrinks as the liquid spreads on the same dish", async () => {
	const parts = await partsOf("galliumdrop");
	const { crystal, pool } = mendeleev.galliumdrop.plays[""];
	for (const name of ["crystal", "pool"])
		expect(parts.get(name)!.lo.y).toBeCloseTo(0.058, 3);
	expect(playedAt(pool, 0).size[0]).toBe(0);
	expect(playedAt(crystal, 4).size[0]).toBe(0);
	for (const t of [4, 0, 1, 2, 3]) {
		expect(
			playedAt(pool, t).size[0] ** 3 + playedAt(crystal, t).size[0] ** 3,
		).toBeCloseTo(1, 3);
	}
});
test("the three reported values and their mean use the same scale and appear in order", async () => {
	const parts = await partsOf("densitybars");
	const moves = mendeleev.densitybars.plays["weigh-twice"];
	for (const [name, value] of [
		["rough", 4.7],
		["once", 5.9],
		["twice", 5.97],
	] as const) {
		const { lo, hi } = parts.get(name)!;
		expect(lo.x).toBeCloseTo(-1.47, 3);
		expect((hi.x - lo.x) / 0.466).toBeCloseTo(value, 3);
	}
	expect((parts.get("mean")!.centre.x + 1.47) / 0.466).toBeCloseTo(
		(5.9 + 5.97) / 2,
		3,
	);
	expect(playedAt(moves["once-value"], 2).seen).toBe(true);
	expect(playedAt(moves["twice-value"], 2).seen).toBe(false);
	expect(playedAt(moves["twice-value"], 4).seen).toBe(true);
	expect(playedAt(moves.mean, 4).seen).toBe(false);
	expect(playedAt(moves.mean, 6).seen).toBe(true);
});
test("the third nucleus loses six pairs of positive charges before the name appears", async () => {
	const parts = await partsOf("sixsteps");
	const plays: Plays = mendeleev.sixsteps.plays[""];
	expect(plays.prompt!.with).toBe("core");
	expect(playedAt(plays.zinc!, 2).seen).toBe(true);
	expect(playedAt(plays.bismuth!, 2).seen).toBe(true);
	expect(playedAt(plays["step-0"]!, 3.64).seen).toBe(false);
	for (let i = 0; i <= 6; i++) {
		const t = 3.65 + 4 * i;
		const at = playedAt(plays.core!, t).to[0];
		expect(at).toBeCloseTo(parts.get("step-" + i)!.centre.x, 3);
		expect(playedAt(plays["step-" + i]!, t).seen).toBe(true);
		expect(playedAt(plays.prompt!, t).seen).toBe(false);
		if (i < 6) {
			const next = plays["step-" + (i + 1)]!;
			expect(playedAt(next, t).seen).toBe(false);
			expect(playedAt(plays["alpha-" + i]!, t + 1.6).seen).toBe(true);
			for (const pause of [t + 2, t + 3, t + 3.99]) {
				expect(playedAt(plays.prompt!, pause).seen).toBe(true);
				expect(playedAt(next, pause).seen).toBe(false);
				expect(playedAt(plays.core!, pause).to[0]).toBeCloseTo(
					parts.get("step-" + (i + 1))!.centre.x,
					3,
				);
			}
		}
		expect(playedAt(plays.name!, t).seen).toBe(false);
	}
	expect(playedAt(plays.name!, 29.64).seen).toBe(false);
	expect(playedAt(plays.name!, 29.65).seen).toBe(true);
});
