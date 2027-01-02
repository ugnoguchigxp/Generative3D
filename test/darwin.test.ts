import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import { darwin } from "../src/props/modelled/darwin";
import { darwinSeeds } from "../src/props/modelled/darwin-seeds";
import { fileOf, type Model } from "../src/props/modelled/plans";
import { type Plays, playedAt } from "../src/props/modelled/playing";

const all = { ...darwin, ...darwinSeeds };
const names = Object.keys(all) as (keyof typeof all)[];
/** What each way to play it does, with any part to be asked for. */
const asPlays = <K extends string>(
	plays: Readonly<Record<K, Plays>>,
): Readonly<Record<K, Plays>> => plays;
const fileAt = (name: string) =>
	join(import.meta.dir, "../src/props/modelled/assets", `${name}.glb`);
async function nodesOf(name: string) {
	await MeshoptDecoder.ready;
	const io = new NodeIO()
		.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
		.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
	const root = (await io.read(fileAt(name))).getRoot();
	return new Map(root.listNodes().map((node) => [node.getName(), node]));
}
const seen = (plays: Plays, seconds: number) =>
	Object.keys(plays).filter((name) => playedAt(plays[name]!, seconds).seen);
const LATE = 60;

test.each(names)(
	"%s has a Blender source, one GLB of at most 20,000 bytes, and all the parts that it moves",
	async (name) => {
		const source = Bun.file(
			join(import.meta.dir, "../scripts/stage-props", `${name}.blend`),
		);
		expect(await source.exists()).toBe(true);
		expect(Bun.file(fileAt(name)).size).toBeLessThanOrEqual(20_000);
		const parts = await nodesOf(name);
		const model: Model = all[name];
		for (const does of model.of?.of ?? [""]) {
			expect(fileOf(name, { does })).toBe(name);
			for (const part of Object.keys(model.plays?.[does] ?? {}))
				expect(parts.has(part)).toBe(true);
		}
	},
);

/** Triangles of a part: a small seedling has eleven, a blade of grass six, and one that lies on the cloth three. */
const triangles = (nodes: Awaited<ReturnType<typeof nodesOf>>, part: string) =>
	nodes
		.get(part)!
		.getMesh()!
		.listPrimitives()
		.reduce((sum, it) => sum + it.getIndices()!.getCount() / 3, 0);

test("there are eighty-seven pots, and something comes up in sixty-four of them", async () => {
	const nodes = await nodesOf("seedpots");
	const count = (part: string) =>
		[...nodes.keys()].filter((name) => name.startsWith(part)).length;
	// (Eleven in each of seven rows, and ten.)
	expect(count("row-") - 1).toBe(7);
	const ofPot = 79;
	const inRow = (part: string) => triangles(nodes, part) / ofPot;
	expect(inRow("row-0")).toBe(11);
	expect(inRow("row-last")).toBe(10);
	expect(7 * inRow("row-0") + inRow("row-last")).toBe(87);
	const {
		sown,
		"first-one": one,
		"come-up": up,
	} = asPlays(darwinSeeds.seedpots.plays);
	// One before all others; it is still there when they begin, and then one of its row.
	expect(seen(one, LATE)).toEqual(["first"]);
	expect(playedAt(up["first"]!, 1).seen).toBe(true);
	const [first, row] = ["first", "comes-7"].map((it) =>
		getBounds(nodes.get(it)!),
	) as [ReturnType<typeof getBounds>, ReturnType<typeof getBounds>];
	expect(first.min[2]).toBeGreaterThan(row.min[2] - 0.001);
	expect(first.max[2]).toBeLessThan(row.max[2] + 0.001);
	expect(count("comes-")).toBe(8);
	expect(seen(sown, LATE)).toHaveLength(0);
	expect(seen(up, LATE)).toHaveLength(8);
	expect(triangles(nodes, "comes-0") / 11).toBe(8);
	// Each stands in a pot: none beside those, in any of the rows.
	for (let row = 0; row < 8; row++) {
		const pots = getBounds(nodes.get(row < 7 ? `row-${row}` : "row-last")!);
		const plants = getBounds(nodes.get(`comes-${row}`)!);
		expect(plants.min[0]).toBeGreaterThan(pots.min[0] - 0.1);
		expect(plants.max[0]).toBeLessThan(pots.max[0] + 0.1);
		expect(plants.min[2]).toBeGreaterThan(pots.min[2]);
		expect(plants.max[2]).toBeLessThan(pots.max[2]);
	}
});

test("five hundred and thirty-seven plants lie about the cup, and none before they are counted", async () => {
	const nodes = await nodesOf("mudcup");
	const { counted, "only-mud": before } = asPlays(darwinSeeds.mudcup.plays);
	expect(seen(before, LATE)).toHaveLength(0);
	const strips = seen(counted, LATE).filter((name) => name.startsWith("strip"));
	const plants = strips.map((name) => triangles(nodes, name) / 3);
	expect(plants.reduce((a, b) => a + b)).toBe(537);
	expect([...nodes.keys()].filter((name) => name.startsWith("strip"))).toEqual(
		expect.arrayContaining(strips),
	);
});

test("under the glass thirty-two come up first, and there are eighty-two in the end, twelve of them grasses", async () => {
	const nodes = await nodesOf("mudglass");
	const under = asPlays(darwinSeeds.mudglass.plays)["comes-up"];
	const grasses = 4;
	const of = (name: string) =>
		name === "few"
			? triangles(nodes, name) / 21
			: grasses + (triangles(nodes, name) - grasses * 6) / 21;
	const plants = (seconds: number) =>
		["few", "many-0", "many-1", "many-2"]
			.filter((name) => {
				const { size } = playedAt(under[name]!, seconds);
				return size[1] > 0.5;
			})
			.reduce((sum, name) => sum + of(name), 0);
	expect(plants(0)).toBe(0);
	expect(plants(2.4)).toBe(32);
	expect(plants(LATE)).toBe(82);
	expect(3 * grasses).toBe(12);
});

test("of twelve birds ten get an island on their label, and two stay without", async () => {
	const nodes = await nodesOf("birddrawer");
	// (Each has a beak of its own, that comes with it.)
	const birds = [...nodes.keys()].filter((name) =>
		/^(kind|bill)\d-/.test(name),
	);
	expect(birds).toHaveLength(2 * 12);
	// (A label has six corners, and that without a colour the hole for its thread as well.)
	const labels = (name: string) => triangles(nodes, name) / 4;
	expect(triangles(nodes, "tag-blank") / (4 + 2)).toBe(12);
	expect(labels("tag-red") + labels("tag-blue") + labels("tag-gold")).toBe(10);
	expect(
		seen(asPlays(darwin.birddrawer.plays)["mixed-up"], LATE).sort(),
	).toEqual(birds.sort());
});

test("one part of the bottles goes bad, and the rest stay clear", async () => {
	const nodes = await nodesOf("saltbottles");
	const bad = seen(asPlays(darwinSeeds.saltbottles.plays)["goes-bad"], LATE);
	expect(bad.sort()).toEqual(["murky", "stink"]);
	const wide = (part: string) => {
		const { min, max } = getBounds(nodes.get(part)!);
		return max[0] - min[0];
	};
	// (Two of the five that stand side by side on a shelf.)
	expect(wide("murky")).toBeLessThan(wide("stays") / 2);
});

test("the seeds go down one after another and lie on the floor of the tank", () => {
	const { "seeds-sink": sink } = asPlays(darwinSeeds.sinkfloat.plays);
	const small = [0, 1, 2, 3].map((i) => sink[`small-${i}`]!);
	expect(small.map((it) => playedAt(it, LATE).to[1])).toEqual([0, 0, 0, 0]);
	const high = small.map((it) => playedAt(it, 2.4).to[1]);
	expect(high).toEqual([...high].sort((a, b) => a - b));
	expect(new Set(high).size).toBe(4);
});

type Bird = Record<"comes" | "goes" | "x" | "long", number>;
test("no bird turns into another: those from much later come when the first are gone, and stand elsewhere", async () => {
	const nodes = await nodesOf("islandbirds");
	const plays: Plays = darwin.islandbirds.plays[""];
	// In the windows: one beak over all three islands, and then three that differ.
	const beaks = (since: number) =>
		[0, 1, 2].map((i) =>
			nodes
				.get(`beak-${since + i}`)!
				.getScale()
				.map((it) => it.toPrecision(2))
				.join(),
		);
	expect(new Set(beaks(12)).size).toBe(1);
	expect(new Set(beaks(15)).size).toBe(3);
	expect(playedAt(plays["beak-12"]!, 5).seen).toBe(true);
	expect(playedAt(plays["beak-12"]!, LATE).seen).toBe(false);
	expect(playedAt(plays["beak-15"]!, 5).seen).toBe(false);
	expect(playedAt(plays["beak-15"]!, LATE).seen).toBe(true);
	for (let island = 0; island < 3; island++) {
		const [parent, young, later, last] = [0, 1, 2, 3].map((g) => {
			const name = `bird-${island * 4 + g}`;
			const { keys } = plays[name]!;
			// Once there it stays as it is, and its beak with it.
			expect(keys.every(({ to, size, turn }) => !to && !size && !turn)).toBe(
				true,
			);
			expect(plays[`beak-${island * 4 + g}`]!.keys).toEqual(keys);
			const at = (seen: boolean) => keys.findLast((it) => it.seen === seen)?.at;
			const { min, max } = getBounds(nodes.get(name)!);
			return {
				comes: at(true)!,
				goes: at(false)!,
				x: min[0],
				long: max[0] - min[0],
			};
		}) as [Bird, Bird, Bird, Bird];
		expect(parent.comes).toBeLessThan(young.comes);
		expect(later.comes).toBeGreaterThan(parent.goes);
		expect(later.comes).toBeGreaterThan(young.goes);
		expect(last.comes).toBeGreaterThan(later.comes);
		// The young are smaller than those that they come from.
		expect(young.long).toBeLessThan(parent.long);
		expect(last.long).toBeLessThan(later.long);
		for (const old of [parent, young])
			for (const it of [later, last])
				expect(Math.abs(it.x - old.x)).toBeGreaterThan(0.05);
	}
});

test("on three branches each beak is all but that before, and those at the ends are far from one another", async () => {
	const nodes = await nodesOf("beaktree");
	const plays = asPlays(darwin.beaktree.plays);
	/** How long and how deep it is; the first is number 0, and then come those of one branch after another. */
	const beak = (i: number) => {
		const [long, deep] = nodes.get(`bill-${i}`)!.getScale();
		const wide = nodes.get("head-0")!.getScale()[0]!;
		return [long! / wide, deep! / wide] as const;
	};
	const many = [...nodes.keys()].filter((it) => it.startsWith("bill-")).length;
	const rows = (many - 1) / 3;
	expect(rows).toBeGreaterThanOrEqual(4);
	const off = (a: number, b: number) =>
		Math.hypot(beak(a)[0] - beak(b)[0], beak(a)[1] - beak(b)[1]);
	const branch = (k: number) => [
		0,
		...Array.from({ length: rows }, (_, i) => 1 + k * rows + i),
	];
	const ends = [0, 1, 2].map((k) => branch(k).at(-1)!);
	const steps = [0, 1, 2].flatMap((k) =>
		branch(k)
			.slice(1)
			.map((it, i) => off(it, branch(k)[i]!)),
	);
	const apart = [
		off(ends[0]!, ends[1]!),
		off(ends[1]!, ends[2]!),
		off(ends[0]!, ends[2]!),
	];
	expect(Math.max(...steps)).toBeLessThan(Math.min(...apart) / 2);
	// Nobody becomes another: a head comes with its beak and stays as it is, after those before it.
	for (const [k] of ends.entries())
		for (const [i, it] of branch(k).entries()) {
			const { keys } = plays.grows[`head-${it}`]!;
			expect(plays.grows[`bill-${it}`]!.keys).toEqual(keys);
			expect(keys.some(({ to, size, turn }) => to || size || turn)).toBe(false);
			const comes = (n: number) =>
				plays.grows[`head-${n}`]!.keys.findLast((key) => key.seen)?.at ?? 0;
			if (i) expect(comes(it)).toBeGreaterThan(comes(branch(k)[i - 1]!));
		}
});

test("in the year without rain the three with the small beaks go; on the sheet those born next have larger ones on the average, though each has grown alike", async () => {
	const { dry } = asPlays(darwin.dryyear.plays);
	const birds = seen(dry, LATE).filter((name) => /^(bird|legs)-/.test(name));
	expect(birds.sort()).toEqual(
		[3, 4, 5].flatMap((i) => [`bird-${i}`, `legs-${i}`]).sort(),
	);
	const nodes = await nodesOf("beaksizes");
	const deep = (i: number) => nodes.get(`bill-${i}`)!.getScale()[1];
	const [before, after] = [0, 6].map((k) =>
		[0, 1, 2, 3, 4, 5].map((i) => deep(k + i)),
	) as [number[], number[]];
	for (const row of [before, after])
		expect(row).toEqual([...row].sort((a, b) => a - b));
	const mean = (row: number[]) => row.reduce((sum, it) => sum + it) / 6;
	expect(mean(after)).toBeGreaterThan(mean(before));
	// Some of the young are still smaller than the largest before them.
	expect(after[0]!).toBeLessThan(before[5]!);
	const plays = asPlays(darwin.beaksizes.plays);
	const heads = (does: keyof typeof plays) =>
		seen(plays[does], LATE).filter((name) => name.startsWith("head-"));
	const of = (...many: number[]) => many.map((i) => `head-${i}`).sort();
	expect(heads("next-young").sort()).toEqual(of(3, 4, 5, 6, 7, 8, 9, 10, 11));
	for (const way of Object.values(plays))
		for (const [name, played] of Object.entries(way)) {
			if (!/^(head|bill)-/.test(name)) continue;
			// (Nobody becomes another: heads come and go, and stay as they are.)
			const first = playedAt(played, 0);
			for (let t = 0; t <= 6; t += 0.05) {
				const { size, turn, to, seen: there } = playedAt(played, t);
				if (there)
					expect([size, turn, to]).toEqual([first.size, first.turn, first.to]);
			}
		}
});

test("the letter goes along its dots, from the far islands to England", async () => {
	const { letter, ...dots } = asPlays(darwinSeeds.lettermap.plays)[""];
	const nodes = await nodesOf("lettermap");
	const start = getBounds(nodes.get("letter")!);
	const end = getBounds(nodes.get("dots-5")!);
	const { to } = playedAt(letter!, LATE);
	// (It hangs a little over the place that it is at; London is where the last dots end.)
	expect(start.min[0] + 0.13 + to[0]).toBeCloseTo(end.max[0] - 0.017, 1);
	expect(start.min[1] + to[1]).toBeGreaterThan(end.max[1] - 0.1);
	const at = Object.values(dots).map(({ keys }) => keys.at(-1)!.at);
	expect(at).toEqual([...at].sort((a, b) => a - b));
});

test("what fits stays on the page; what does not gets legs and goes, but for the one that the pen stops", async () => {
	const nodes = await nodesOf("factpage");
	const { "runs-away": gone, caught, yours } = asPlays(darwin.factpage.plays);
	const page = getBounds(nodes.get("mind")!);
	expect(playedAt(gone["page"]!, 0).seen).toBe(false);
	expect(playedAt(caught["mind"]!, 0).seen).toBe(false);
	for (const name of ["runs-0", "runs-1"]) {
		expect(seen(gone, LATE)).not.toContain(name);
		// It is past the edge of what is in his head, to the left or above, before it is seen no more.
		const card = getBounds(nodes.get(name)!);
		const { to } = playedAt(gone[name]!, LATE);
		const past =
			card.max[0] + to[0] < page.min[0] || card.min[1] + to[1] > page.max[1];
		expect(past).toBe(true);
	}
	// The grass on an island first, and in the end what those who watch have found: never both.
	for (const [plays, own, other, held, not] of [
		[caught, 2, 3, "pen", "pencil"],
		[yours, 3, 2, "pencil", "pen"],
	] as const) {
		const card = playedAt(plays[`runs-${own}`]!, LATE);
		const pen = playedAt(plays[held]!, LATE);
		expect(playedAt(plays[not]!, LATE).seen).toBe(false);
		expect(card.seen && pen.seen).toBe(true);
		expect(pen.to).toEqual(card.to);
		expect(playedAt(plays[`legs-${own}`]!, LATE).seen).toBe(false);
		expect(playedAt(plays[`runs-${other}`]!, 0).seen).toBe(false);
	}
	expect(playedAt(gone["runs-3"]!, 0).seen).toBe(false);
});

test("the woodcock walks on the ground: no part of a foot goes into it, and at the end it stands on both", async () => {
	const nodes = await nodesOf("mudbird");
	const { walks } = asPlays(darwin.mudbird.plays);
	for (const name of ["leg-near", "leg-far"]) {
		const { min, max } = getBounds(nodes.get(name)!);
		const leg = walks[name]!;
		const [across, hip] = leg.about!;
		for (let i = 0; i <= 90; i++) {
			const { turn, to } = playedAt(leg, (4.6 * i) / 90);
			const a = (turn * Math.PI) / 180;
			// (The lower of its toes and its heel, turned with the clock about the hip.)
			const low = Math.min(
				...[min[0]!, max[0]!].map(
					(x) =>
						hip - (x - across) * Math.sin(a) + (min[1]! - hip) * Math.cos(a),
				),
			);
			expect(low + to[1]).toBeGreaterThan(-0.012);
		}
		expect(playedAt(leg, LATE).to[1]).toBeCloseTo(0, 5);
	}
});

test("the can is over the cup when it waters it, and what is hard to explain is not seen before its page", () => {
	const { water } = asPlays(darwinSeeds.solecup.plays)["in-the-cup"];
	expect(playedAt(water!, 3).to[1]).toBeGreaterThan(0.8);
	const { leaf, notes } = asPlays(darwinSeeds.hardbook.plays)[""];
	const begins = leaf!.keys.findLast(({ spin }) => !spin)!.at;
	expect(playedAt(notes!, begins).seen).toBe(false);
	expect(playedAt(notes!, LATE).seen).toBe(true);
});

test("the tortoise lies on the ground with its legs under its shell, and stands on them again", async () => {
	const nodes = await nodesOf("bigtortoise");
	const { drops, "gets-up": up } = asPlays(darwin.bigtortoise.plays);
	const low = getBounds(nodes.get("shell")!).min[1];
	const down = playedAt(drops.shell!, LATE).to[1];
	expect(low + down).toBeGreaterThan(-0.05);
	expect(playedAt(up.shell!, 0).to[1]).toBe(down);
	expect(playedAt(up.shell!, 2.6).to[1]).toBeCloseTo(0, 5);
	for (const i of [0, 1, 2, 3]) {
		expect(playedAt(drops[`leg-${i}`]!, LATE).size[1]).toBeLessThan(0.35);
		expect(playedAt(up[`leg-${i}`]!, 2.6).size[1]).toBe(1);
	}
});
