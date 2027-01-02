/** What goes on with a thing by itself (../src/props/modelled/playing.ts), and that every animated part has a mesh. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	EXTTextureWebP,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { BoxGeometry, Color, Object3D, Texture, Vector3 } from "three";
import { modelled } from "../src/props/modelled";
import {
	fileOf,
	filesFor,
	kindOf,
	type Model,
	type ModelName,
	models,
} from "../src/props/modelled/plans";
import { joined } from "../src/props/modelled/joined";
import type { Piece } from "../src/props/modelled/load";
import {
	everSeen,
	playedAt,
	playing,
	staysPut,
} from "../src/props/modelled/playing";

const keys = [
	{ at: -2, size: 0.5 },
	{ at: 0, to: [0, 1, 0] as const, size: 1, turn: 10 },
	{ at: 2, to: [0, 3, 0] as const },
	{ at: 3, seen: false, way: "jump" as const },
];

test("a part is as its keys say, and between them on its way from one to the next", () => {
	expect(playedAt({ keys }, 1)).toEqual({
		to: [0, 2, 0],
		turn: 10,
		spin: 0,
		size: [1, 1, 1],
		seen: true,
	});
	expect(playedAt({ keys }, -1)).toMatchObject({
		to: [0, 0.5, 0],
		turn: 5,
		size: [0.75, 0.75, 0.75],
	});
	// All at once is not before its second.
	expect(playedAt({ keys }, 2.99).seen).toBe(true);
	expect(playedAt({ keys }, 3).seen).toBe(false);
	expect(playedAt({ keys }, 99)).toMatchObject({ to: [0, 3, 0], seen: false });
});

test("what is never told to begin stays as it is first, and does not sway", () => {
	const part = {
		keys,
		sways: { every: 1, by: 9 },
		breathes: { every: 1, by: 1 },
	};
	expect(playedAt(part, -Infinity)).toEqual({
		to: [0, 0, 0],
		turn: 0,
		spin: 0,
		size: [0.5, 0.5, 0.5],
		seen: true,
	});
	expect(playedAt(part, -1.75).turn).toBeCloseTo(9 + 10 / 8);
});

test("what is held at the end of its way is let go as the seconds begin", () => {
	const part = { keys: [{ at: 0 }], sways: { every: 4, by: 8, held: true } };
	for (const second of [-Infinity, -1, 0])
		expect(playedAt(part, second).turn).toBe(8);
	expect(playedAt(part, 1).turn).toBeCloseTo(0);
	expect(playedAt(part, 2).turn).toBeCloseTo(-8);
	expect(playedAt(part, Infinity).turn).toBe(0);
});

test("what is spun goes round the upright with the clock as seen from above, and sways within that", () => {
	const plays = {
		plane: { keys: [{ at: 0 }, { at: 1, spin: 90 }] },
		bob: { with: "plane", keys: [{ at: 0, turn: 90 }] },
	};
	const { object, groups, set } = playing(plays, [0, 0, 0]);
	const placeOf = (name: string, at: Vector3) => {
		object.updateMatrixWorld(true);
		return at.applyMatrix4(groups.get(name)!.matrixWorld);
	};
	set(1);
	// What was on the right is before those who watch, and what hung over them is where the right was.
	expect(placeOf("plane", new Vector3(1, 0, 0)).z).toBeCloseTo(1);
	expect(placeOf("bob", new Vector3(0, 1, 0)).z).toBeCloseTo(1);
	expect(placeOf("bob", new Vector3(1, 0, 0)).y).toBeCloseTo(-1);
});

test("what tips goes over away from those who watch, about its own place, and stays as it is where no key says so", () => {
	const plays = {
		page: { about: [0, 0, 1] as const, keys: [{ at: 0 }, { at: 2, tip: -90 }] },
	};
	expect(playedAt(plays.page, 1).tip).toBe(-45);
	expect(playedAt({ keys: [{ at: 0, tip: 30 }, { at: 1 }] }, 5).tip).toBe(30);
	expect(playedAt({ keys: [{ at: 0 }] }, 5).tip).toBeUndefined();
	const { object, groups, set } = playing(plays, [0, 0, 0]);
	const placeOf = (at: Vector3) => {
		object.updateMatrixWorld(true);
		return at.applyMatrix4(groups.get("page")!.matrixWorld);
	};
	set(2);
	// What it turns about stays, and what stood up from that lies behind it.
	expect(placeOf(new Vector3(0, 0, 1)).z).toBeCloseTo(1);
	const top = placeOf(new Vector3(0, 1, 1));
	expect([top.y, top.z]).toEqual([expect.closeTo(0), expect.closeTo(0)]);
});

test("what is never seen is known for that, and so is what never goes anywhere", () => {
	const [comes, never] = [
		[
			{ at: 0, seen: false },
			{ at: 1, seen: true },
		],
		[{ at: 0, seen: false }],
	];
	expect([keys, comes, never].map((it) => everSeen({ keys: it }))).toEqual([
		true,
		true,
		false,
	]);
	expect(staysPut({ keys: [{ at: 0 }] })).toBe(true);
	for (const it of [
		{ keys: comes },
		{ keys: never },
		{ keys: [{ at: 0, spin: 9 }] },
		{ keys: [{ at: 0 }], with: "plane" },
		{ keys: [{ at: 0 }], sways: { every: 1, by: 1 } },
	])
		expect(staysPut(it)).toBe(false);
});

test("a part that was not seen while the whole was moved is where it belongs when it comes", () => {
	const { object, groups, set } = playing(
		{
			bob: {
				keys: [
					{ at: 0, seen: false },
					{ at: 1, to: [0, 1, 0], seen: true, way: "jump" },
				],
			},
		},
		[0, 0, 0],
	);
	const own = new Object3D();
	groups.get("bob")!.add(own);
	set(0);
	object.position.x = 5;
	object.updateMatrixWorld(true);
	set(1);
	object.updateMatrixWorld();
	expect(
		new Vector3().setFromMatrixPosition(own.matrixWorld).toArray(),
	).toEqual([5, 1, 0]);
});

test("what is of one stuff becomes one, and what has a picture on it stays by itself", () => {
	const piece = (stuff: string, more: Partial<Piece> = {}): Piece => ({
		geometry: new BoxGeometry(),
		stuff,
		colour: new Color(1, 0, 0),
		metal: 0,
		lid: false,
		part: stuff,
		...more,
	});
	const map = new Texture();
	const own = joined([
		piece("wood"),
		piece("iron"),
		piece("wood"),
		piece("print", { map }),
		piece("print", { map }),
		piece("wood", { colour: new Color(0, 1, 0) }),
	]);
	expect(own.map(({ stuff }) => stuff)).toEqual([
		"wood",
		"iron",
		"print",
		"print",
		"wood",
	]);
	expect(own[0]!.geometry.getAttribute("position").count).toBe(48);
});

const io = new NodeIO()
	.registerExtensions([
		EXTMeshoptCompression,
		EXTTextureWebP,
		KHRMeshQuantization,
	])
	.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const played = (Object.entries(models) as [ModelName, Model][]).flatMap(
	([name, { plays, of }]) =>
		Object.entries(plays ?? {}).map(([word, parts]) => ({
			name,
			word,
			parts,
			files: filesFor(name, of && { [of.name]: word }),
		})),
);

test.each(played)(
	"$name $word: every moving part is in the model's files, and its keys are in order",
	async ({ files, parts }) => {
		await MeshoptDecoder.ready;
		const documents = await Promise.all(
			files.map((file) =>
				io.read(
					join(import.meta.dir, "../src/props/modelled/assets", `${file}.glb`),
				),
			),
		);
		const names = documents
			.flatMap((document) => document.getRoot().listNodes())
			.map((it) => it.getName());
		for (const [name, { with: along, keys }] of Object.entries(parts)) {
			expect(names).toContain(name);
			if (along !== undefined) expect(parts).toHaveProperty(along);
			const ats = keys.map(({ at }) => at);
			expect(ats).toEqual(ats.toSorted((a, b) => a - b));
		}
	},
);

test.each(["launchscreen", "rocketpad", "rocketbody", "slosh"] as const)(
	"%s takes any second there is, in any order",
	(name) => {
		const prop = modelled[name]!();
		for (const second of [-Infinity, 0, 40, -3, 5, Infinity])
			expect(() => prop.runs!(second)).not.toThrow();
		prop.dispose();
	},
);

test("a tank that swayed stands upright and level once its keys are over", () => {
	const parts = models.slosh.plays.swells;
	const { turn = 0 } = parts.tank!.keys.at(-1)!;
	expect(Math.abs(turn)).toBeLessThan(0.01);
	for (const side of ["left", "right"])
		expect(parts[side]!.keys.at(-1)!.size).toEqual([1, 0, 1]);
});

test("for a kind that there is not, what goes is the usual one's, as the file is", () => {
	const asked = { does: "no-such-thing" };
	expect(kindOf("rocketbody", asked)).toBe(models.rocketbody.of.usual);
	expect(fileOf("rocketbody", asked)).toBe(fileOf("rocketbody"));
});
