import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import tale from "../scripts/play/tales/mendeleev.json" with { type: "json" };
import { atHand, LAID } from "../src/props/modelled/at-hand";
import { blankPlace } from "../src/props/modelled/blank-place";
import type { Model } from "../src/props/modelled/plans";
import { playedAt } from "../src/props/modelled/playing";

const all = { ...blankPlace, ...atHand };
type Name = keyof typeof all;
const names = Object.keys(all) as Name[];
await MeshoptDecoder.ready;
const io = new NodeIO()
	.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
	.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const asset = (name: Name) =>
	join(import.meta.dir, "../src/props/modelled/assets", `${name}.glb`);
/** The middle of each part of it, from left to right and from below up. */
async function middles(name: Name) {
	const nodes = (await io.read(asset(name))).getRoot().listNodes();
	return new Map(
		nodes.map((node) => {
			const { min, max } = getBounds(node);
			return [
				node.getName(),
				[0, 1, 2].map((i) => (min[i]! + max[i]!) / 2) as [
					number,
					number,
					number,
				],
			] as const;
		}),
	);
}

test.each(names)(
	"%s has its Blender source, at most 20,000 bytes, and all the parts that move",
	async (name) => {
		const source = join(
			import.meta.dir,
			"../scripts/stage-props",
			`${name}.blend`,
		);
		expect(await Bun.file(source).exists()).toBe(true);
		expect(Bun.file(asset(name)).size).toBeLessThanOrEqual(20_000);
		const parts = await middles(name);
		const { plays = {}, handled = {} }: Model = all[name];
		for (const moves of Object.values(plays))
			for (const [part, { keys, with: along }] of Object.entries(moves)) {
				expect([...parts.keys()]).toContain(part);
				if (along) expect(moves[along]).toBeDefined();
				for (const [i, key] of keys.entries())
					if (i) expect(key.at).toBeGreaterThan(keys[i - 1]!.at);
			}
		// (A hand has hold of what is there, of one after the other, and only where something moves.)
		for (const [does, holds] of Object.entries(handled)) {
			expect(Object.keys(plays)).toContain(does);
			for (const [i, { from, to, part }] of holds.entries()) {
				if (part) expect([...parts.keys()]).toContain(part);
				expect(to).toBeGreaterThanOrEqual(from);
				if (i) expect(from).toBeGreaterThan(holds[i - 1]!.to);
			}
		}
	},
);
test("the eighth and the fifteenth of the line come to lie under the first", async () => {
	const { folds, seven } = blankPlace.elementrows.plays;
	const parts = await middles("elementrows");
	const at = (name: string, plays: typeof folds, second: number) => {
		const [x, y] = parts.get(name)!;
		const [dx, dy] = playedAt(plays[name]!, second).to;
		return [x + dx, y + dy] as const;
	};
	const before = ["Li", "Na", "K"].map((it) => at(it, folds, 0));
	for (const [i, step] of [7, 7].entries()) {
		expect(before[i + 1]![0] - before[i]![0]).toBeCloseTo(step * 0.236, 2);
		expect(before[i + 1]![1]).toBeCloseTo(before[i]![1], 2);
	}
	// (They fold from where the counting left them.)
	expect(at("Na", seven, 60)[0]).toBeCloseTo(before[1]![0], 2);
	const after = ["Li", "Na", "K"].map((it) => at(it, folds, 9));
	for (const i of [1, 2]) {
		expect(after[i]![0]).toBeCloseTo(after[0]![0], 2);
		expect(after[i]![1]).toBeLessThan(after[i - 1]![1] - 0.5);
	}
});
test("arsenic leaves two empty places as it goes under phosphorus, and gallium and germanium fill them", () => {
	const { packed, shifts, waits } = blankPlace.elementgap.plays;
	const last = playedAt(packed.arsenic, 60).to;
	expect(playedAt(shifts.arsenic, 0).to).toEqual(last);
	expect(playedAt(shifts.arsenic, 60).to).toEqual([0, 0, 0]);
	expect(playedAt(waits.gallium, 60).seen).toBe(false);
	const { "seat-ga": first, "seat-ge": second } = blankPlace.elementgap.plays;
	expect(playedAt(first.gallium, 0).seen).toBe(false);
	expect(playedAt(first.gallium, 5).seen).toBe(true);
	expect(playedAt(first.germanium, 60).seen).toBe(false);
	expect(playedAt(second.germanium, 60).seen).toBe(true);
});
test("the scales swing as the grain lies in the pan, and are at rest before there is a number", () => {
	const { weighs, "weighs-again": again } = atHand.labbalance.plays;
	for (const plays of [weighs, again]) {
		const { keys } = plays.beam!;
		expect(keys[0]!.at).toBe(LAID.down);
		expect(Math.abs(playedAt(plays.beam!, LAID.down).turn)).toBeGreaterThan(5);
		expect(playedAt(plays.beam!, keys.at(-1)!.at).turn).toBe(0);
	}
	const written = weighs.first!.keys.find((it) => it.seen)!.at;
	expect(weighs.beam!.keys.at(-1)!.at).toBeLessThanOrEqual(written);
	// (The second time it is written by hand, in the notebook.)
	expect(playedAt(again.first!, 60).seen).toBe(false);
});
test("what the tale shows of them is to move by a name that it has, and a hand does something only with what has a way for it", () => {
	const shown = new Map<string, readonly [Name, string]>();
	for (const { id, prop, values } of tale.props as {
		id: string;
		prop: string;
		values?: { does?: string };
	}[]) {
		if (!Object.hasOwn(all, prop)) continue;
		const { plays }: Model = all[prop as Name];
		shown.set(id, [prop as Name, values?.does ?? ""]);
		if (values?.does) expect(Object.keys(plays!)).toContain(values.does);
	}
	const used = new Set([...shown.values()].map(([name]) => name));
	for (const name of Object.keys(atHand) as Name[])
		expect(used).toContain(name);
	const hands = tale.scenes.flatMap(({ beats }) =>
		beats.flatMap(({ events }) =>
			(events as { do: string; how?: string; to?: string }[]).filter(
				(it) => it.do === "gesture" && it.how === "handle",
			),
		),
	);
	expect(hands.length).toBeGreaterThan(8);
	for (const { to } of hands) {
		const [name, does] = shown.get(to!)!;
		const { handled = {} }: Model = all[name];
		expect(handled[does]).toBeDefined();
	}
});

test("no name of a strewn card shows through the card that lies over it", async () => {
	const own = await middles("carddesk");
	const plays = all.carddesk.plays.strewn;
	/** Where it lies in the end, its two ways along the table, and how high. */
	const lying = Object.entries(plays).flatMap(([name, play]) => {
		if (!name.startsWith("card-")) return [];
		const now = playedAt(play, 20);
		if (!now.seen) return [];
		const [x, y, z] = own.get(name)!.map((it, i) => it + now.to[i]!);
		const a = (now.spin * Math.PI) / 180;
		const ways = [
			[Math.cos(a), -Math.sin(a)],
			[Math.sin(a), Math.cos(a)],
		] as const;
		return [{ name, at: [x!, z!] as const, y: y!, ways }];
	});
	expect(lying).toHaveLength(8);
	const half = [0.05, 0.074] as const;
	const over: string[] = [];
	const near: string[] = [];
	for (const [i, one] of lying.entries())
		for (const other of lying.slice(i + 1)) {
			const off = one.at.map((it, k) => it - other.at[k]!);
			const apart = [...one.ways, ...other.ways].some(([u, v]) => {
				const reach = (it: typeof one) =>
					it.ways.reduce(
						(sum, [x, z], k) => sum + Math.abs(u * x + v * z) * half[k]!,
						0,
					);
				return Math.abs(off[0]! * u + off[1]! * v) > reach(one) + reach(other);
			});
			if (apart) continue;
			over.push(`${one.name} ${other.name}`);
			// (What is written stands 1.2 mm over its card.)
			if (Math.abs(one.y - other.y) < 0.002) near.push(over.at(-1)!);
		}
	expect(over.length).toBeGreaterThan(4);
	expect(near).toEqual([]);
});
