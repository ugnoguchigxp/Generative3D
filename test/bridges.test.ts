/** The seven bridges in the order the viewer can actually trace them on the moving map. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { bridgePlays } from "../src/props/modelled/bridges";
import { playedAt } from "../src/props/modelled/playing";

test.each(["town", "lines", "walk"])(
	"the bridges-%s relief fits in 20 kB",
	(name) => {
		const file = Bun.file(
			join(import.meta.dir, `../src/props/modelled/assets/bridges-${name}.glb`),
		);
		expect(file.size).toBeGreaterThan(0);
		expect(file.size).toBeLessThanOrEqual(20_000);
	},
);

// Centimetres on the relief. Distinguish parallel bridges by their midpoints.
const bridges = [
	[-46, 16],
	[-18, 16],
	[-46, -16],
	[-18, -16],
	[1, 0],
	[34, 16],
	[34, -16],
] as const;
const routes = [
	["from-island", [0, 1, 3, 2, 4, 5], [-32, 0], [0, 28]],
	["from-east", [6, 2, 4, 5, 0, 3], [34, 0], [0, -28]],
	["in-reverse", [5, 4, 2, 3, 1, 0], [0, 28], [-32, 0]],
	["in-pairs", [0, 1, 4, 5], [-32, 0], [0, 28]],
	["back-home", [0, 1], [-32, 0], [-32, 0]],
	["six-lines", [0, 1, 3, 2, 4, 5], [-32, 0], [0, 28]],
	["all-five", [0, 5, 6, 2, 4], [-32, 0], [34, 0]],
] as const;
for (const [name, route, start, end] of routes)
	test(`${name}: the bead crosses exactly the bridges that light up, in order`, () => {
		const parts = bridgePlays[name]!;
		const bead = parts.bead!;
		const at = (t: number) =>
			playedAt(bead, t)
				.to.slice(0, 2)
				.map((v) => Math.round(v * 100));
		expect(at(0)).toEqual([...start]);
		const finish = bead.keys.at(-1)!.at;
		expect(at(finish)).toEqual([...end]);
		const crossings: number[] = [];
		let previous = -1;
		for (let tick = 0; tick < finish * 100; tick++) {
			const [x, y] = at(tick / 100);
			const i = bridges.findIndex(([u, v]) => x === u && y === v);
			if (i >= 0 && i !== previous) crossings.push(i);
			previous = i;
		}
		expect(crossings).toEqual([...route]);
		const lit = bridges
			.flatMap((_, i) => {
				const light = parts["lit" + i]!;
				expect(playedAt(light, 0).seen).toBe(false);
				return light.keys.filter((k) => k.seen).map((k) => ({ i, at: k.at }));
			})
			.sort((a, b) => a.at - b.at);
		expect(lit.map(({ i }) => i)).toEqual(crossings);
		expect(at(0)).toEqual([...start]);
	});
test("the landmarks give way to the graph and the four numbers appear in spoken order", () => {
	const visible = (scene: string, t: number) =>
		Object.entries(bridgePlays[scene]!)
			.filter(([, part]) => playedAt(part, t).seen)
			.map(([name]) => name)
			.sort();
	expect(visible("to-lines", 0)).toEqual([
		"decks",
		"frame",
		"land",
		"roofs",
		"streets",
	]);
	expect(visible("to-lines", 12)).toEqual(["dots", "frame", "land", "lines"]);
	expect(visible("to-lines", 14)).toEqual(["dots", "frame", "lines"]);
	// Leave the last bridge unused while the audience counts the ways out.
	expect(visible("in-pairs", 23.5)).not.toContain("lit5");
	expect(visible("in-pairs", 24)).toContain("lit5");
	expect(visible("six-lines", 0)).not.toContain("seventh");
	expect(visible("seven-lines", 0)).toContain("seventh");
	const numbers = ["five", "north", "south", "east"];
	for (let i = 0; i <= 4; i++)
		expect(
			numbers.filter((n) => visible("count-ends", 4 * i).includes(n)),
		).toEqual(numbers.slice(0, i));
	expect(visible("five-ways", 0)).toEqual(["decks", "frame", "viaduct"]);
	expect(visible("six-lines", 15)).toContain("lit5");
	expect(visible("all-five", 23)).not.toContain("lit4");
	expect(visible("all-five", 23.5)).toContain("lit4");
});

test("the blackboard shows the first six crossings and a single reused bridge", async () => {
	const work = await Bun.file(
		join(import.meta.dir, "../scripts/play/tales/seven-bridges.json"),
	).json();
	const words = work.props.find((p: { id: string }) => p.id === "slots").values
		.words as string;
	const letters = words
		.normalize("NFKC")
		.split("\n")
		.find((row) => row.includes("{{"))!
		.match(/[ABCD]/g)!;
	expect(letters).toHaveLength(8);
	const spans = ["AC", "AC", "AB", "AB", "AD", "CD", "BD"];
	const crossed = letters
		.slice(1)
		.map((to, i) => [letters[i], to].sort().join(""));
	expect(crossed.slice(0, 6)).toEqual(routes[0][1].map((i) => spans[i]!));
	expect(crossed[6]).toBe("CD");
	expect(letters.filter((c) => c === "B")).toHaveLength(1);
	expect(crossed.filter((c) => c === "CD")).toHaveLength(2);
	expect(crossed).not.toContain("BD");
});
