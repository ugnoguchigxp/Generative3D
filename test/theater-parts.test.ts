/** The program of the theater in its parts (scripts/play/parts.ts): whatever a work names is there with what it names, and is as it would be with all of them. */
import { beforeAll, describe, expect, test } from "bun:test";
import { dirname, join, relative } from "node:path";
import { registered } from "../scripts/play/registered";
import { scriptsFor } from "../scripts/play/needed";
import {
	hubs,
	type PartName,
	parts,
	partsOf,
	peopleIn,
	withCrowds,
} from "../scripts/play/parts";
import { keeper, make } from "../scripts/play/program";
import {
	settled as asSettled,
	understood as asUnderstood,
} from "../src/people";
import { costumes } from "../src/people/costumes";
import { kits } from "../src/people/kits";
import { garments } from "../src/people/wear-kinds";

const root = join(import.meta.dir, "..");
const begin = {
	registered: "scripts/play/registered.ts",
	makers: "scripts/play/makers.ts",
	people: "src/people/index.ts",
	costumes: "src/people/costumes.ts",
	acting: "src/acting/act.ts",
};
type Code = {
	need(file: string): never;
	has(file: string): boolean;
	nothing: unknown;
};
let program: Awaited<ReturnType<typeof make>>;
beforeAll(async () => {
	program = await make(root, Object.values(begin));
});
/** All that is there as a page begins that has these parts with it. */
function loaded(names: readonly PartName[]) {
	const files = names.flatMap((name) => [...parts[name].files]);
	const scripts = program
		.from([...Object.values(begin), ...files])
		.map((name) => program.scripts.get(name)!);
	const page = window as unknown as { theaterCode: Code };
	new Function([keeper, ...scripts].join("\n"))();
	return page.theaterCode;
}
type Lists = Record<
	"stages" | "props" | "spells",
	Readonly<Record<string, { version: number }>>
>;
const model = async (code: Code) =>
	(code.need(begin.people) as { readModel(it: Uint8Array): never }).readModel(
		await Bun.file(join(root, "src/people/assets/people.bin")).bytes(),
	);

describe("whoever names something has the part that it is in", () => {
	const names = (["stages", "props", "spells"] as const).flatMap((kind) =>
		Object.keys(registered[kind] ?? {}).map((name) => [kind, name] as const),
	);
	const sets = Map.groupBy(names, ([, name]) => partsOf({ name }).join());
	test.each([...sets.keys()])("with %s", async (key) => {
		const all = sets.get(key)!;
		const code = loaded(partsOf({ name: all[0]![1] }));
		const { registered: there } = code.need(begin.registered) as {
			registered: Lists;
		};
		const made = (
			code.need(begin.makers) as { createMakers(it: never): Lists }
		).createMakers(await model(code));
		for (const [kind, name] of all) {
			expect([name, there[kind][name] === code.nothing]).toEqual([name, false]);
			expect([name, typeof made[kind][name]]).toEqual([name, "function"]);
			expect([name, made[kind][name] === code.nothing]).toEqual([name, false]);
			expect(there[kind][name]!.version).toBe(
				(registered as Lists)[kind][name]!.version,
			);
		}
	});
});

type Dresses = {
	settled: typeof asSettled;
	understood: typeof asUnderstood;
};
describe("people are as they would be with all of it", () => {
	const asks: object[] = [
		...costumes.map(({ name }, seed) => ({ seed, costume: name })),
		{ seed: 2, hair: { kind: "pageboy", hat: "berretta" } },
		{ seed: 5, hair: { kind: "florentineCurls" } },
		{ seed: 3, hair: { hat: "guanJin" } },
		{ seed: 7, look: { beard: "flowingBeard" } },
		{ seed: 6, look: { beard: "tigerBeard" } },
		{ seed: 8, wear: { glasses: "eyePatch" } },
		...Object.entries(garments).flatMap(([slot, all]) =>
			all.map(({ name }, seed) => ({ seed, wear: { [slot]: name } })),
		),
		...kits.map(({ name }, seed) => ({ seed, kit: name })),
		...kits.map(({ name }, seed) => ({
			seed,
			kit: name,
			costume: "sport.keeper",
		})),
		...Array.from({ length: 60 }, (_, seed) => ({ seed })),
	];
	const sets = Map.groupBy(asks, (ask) => partsOf(ask).join() || "nothing");
	test.each([...sets.keys()])("with %s", (key) => {
		const all = sets.get(key)!;
		const code = loaded(partsOf(all[0]));
		const { settled, understood } = code.need(begin.people) as Dresses;
		for (const ask of all)
			expect(settled(understood(ask))).toEqual(asSettled(asUnderstood(ask)));
	});
	test("what was not loaded is no other costume, but a fault", () => {
		const { settled, understood } = loaded([]).need(begin.people) as Dresses;
		expect(() => settled(understood({ costume: "western.sheriff" }))).toThrow(
			"付いていない衣装",
		);
		expect(() => settled(understood({ kit: "japan-2026" }))).toThrow(
			"付いていない部品",
		);
	});
});

test("Renaissance cuts and caps also work apart from the costumes", () => {
	for (const name of ["berretta", "pageboy", "florentineCurls"]) {
		expect(partsOf({ name })).toEqual(["renaissance-attire"]);
		expect(peopleIn(JSON.stringify(name))).toEqual(["renaissance-attire"]);
	}
	for (const name of ["renaissance.leonardo", "gamurra", "lucco"]) {
		expect(partsOf({ name })).toEqual([
			"renaissance",
			"renaissance-attire",
			"han-attire",
		]);
	}
	expect(withCrowds).not.toContain("renaissance");
});

test("Han clothes follow the names in a work, including one garment, hat or beard", () => {
	const full: PartName[] = ["three-kingdoms", "han-attire"];
	for (const ask of [
		{ costume: "threeKingdoms.kongming" },
		{ costume: "threeKingdoms.zhangFeiRobe" },
		{ costume: "threeKingdoms.guanYuBattle" },
		{ wear: { over: "heavyScales" } },
		{ wear: { over: "heavyArmour" } },
		{ wear: { top: "courtRobe" } },
		{ wear: { over: "hanArmour" } },
		{ wear: { bottom: "hanTrousers" } },
	]) {
		expect(partsOf(ask)).toEqual(full);
		expect(peopleIn(JSON.stringify(ask))).toEqual(full);
	}
	for (const item of [
		"guanJin",
		"mianGuan",
		"warScarf",
		"hanCap",
		"hanHelmet",
		"flowingBeard",
		"tigerBeard",
		"eyePatch",
		"travelCap",
		"beamCrown",
		"silkScarf",
		"princeCap",
		"plumedHelmet",
		"wingedHelmet",
		"pheasantCrown",
	]) {
		expect(partsOf({ item })).toEqual(["han-attire"]);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(["han-attire"]);
	}
	const files = [
		...parts["three-kingdoms"].files,
		...parts["han-attire"].files,
	];
	for (const names of [
		withCrowds,
		partsOf({ like: "ranks" }),
		partsOf({ costume: "western.sheriff" }),
	]) {
		const code = loaded(names);
		for (const file of files) expect(code.has(file)).toBe(false);
		const { worlds } = code.need(
			begin.costumes,
		) as typeof import("../src/people/costumes");
		const han = worlds.find(({ name }) => name === "threeKingdoms")!;
		expect(han.garments!.top![0]).not.toHaveProperty("top");
	}
	const together = loaded(
		partsOf({ like: "ranks", costume: "threeKingdoms.guanYu" }),
	);
	for (const file of files) expect(together.has(file)).toBe(true);
});

test("whoever plays ball has the moves with them, and nobody else", () => {
	expect(partsOf({ do: "gesture", how: "shoot-ball" })).toEqual(["ballgames"]);
	expect(partsOf({ do: "gesture", how: "wave" })).toEqual([]);
	const moves = "src/acting/ballgames.ts";
	const code = (names: PartName[]) =>
		loaded(names) as unknown as { part(file: string): object | undefined };
	expect(code([]).part(moves)).toBeUndefined();
	expect(code(["ballgames"]).part(moves)).toHaveProperty("playing");
});

test("a source of a film asks for what it has in quotes, and not for what it calls something", () => {
	expect(peopleIn(`{ "costume": "western.sheriff" }`)).toEqual(["western"]);
	expect(peopleIn(`=({ kit: 'japan-2026' })`).sort()).toEqual([
		"sport",
		"teams",
	]);
	expect(peopleIn(`{ "pitch": 0.2, "western": "no" }`)).toEqual([]);
});

test("a work that does not say what it needs has all of the scripts", () => {
	const { listed, scripts, page } = program;
	const some = scriptsFor(listed, ["western"]);
	expect(some.toSorted()).toEqual(page(["western"]).toSorted());
	expect(some.length).toBeLessThan(scriptsFor(listed).length);
	for (const name of scriptsFor(listed)) expect(scripts.has(name)).toBe(true);
});

test("what a script asks for at once or later is loaded with it", () => {
	const { scripts, page } = program;
	for (const names of [
		[],
		["western"],
		["station"],
		["grounds", "ballgames"],
	]) {
		const all = page(names as PartName[]);
		for (const name of all)
			for (const [, other] of scripts
				.get(name)!
				.matchAll(/(?:require\("\.\/|\.later\(")(\w+\.js)"\)/g))
				expect([name, all.includes(other!)]).toEqual([name, true]);
	}
});

test("each of the files is there, and some hub asks for it", async () => {
	const files = Object.values(parts).flatMap(({ files }) => [...files]);
	expect(new Set(files).size).toBe(files.length);
	const asked = new Set<string>();
	for (const hub of hubs) {
		const text = await Bun.file(join(root, hub)).text();
		for (const { path } of new Bun.Transpiler({ loader: "ts" }).scanImports(
			text,
		))
			asked.add(relative(root, join(root, dirname(hub), path)));
	}
	for (const file of files) {
		const name = file.replace(/(?:\/index)?\.ts$/, "");
		expect([file, asked.has(name) || asked.has(`${name}/index`)]).toEqual([
			file,
			true,
		]);
	}
});
