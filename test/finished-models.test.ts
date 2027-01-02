/**
 * The finished models (`models`) are those that the scripts make now: none is missing, none is
 * left of what is no more, and none is of a shape that has been changed since. (Not byte by byte: another machine
 * rounds otherwise. And of a recipe only its name: it takes a browser to make one.)
 */
import { expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { type Document, getBounds, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { validateBytes } from "gltf-validator";
import { MeshoptDecoder } from "meshoptimizer";
import { commons, MOST as COMMON } from "../scripts/commons/make";
import { faultsOfFile } from "../scripts/models/check";
import { patterned } from "../scripts/models/files";
import { shapeOf } from "../scripts/models/shape";
import { MOST as PLANE, planes } from "../scripts/planes/make";
import { closeNames, closeModel } from "../scripts/rockets/close";
import { issues as rocketIssues } from "../scripts/rockets/file";
import {
	issues as planetIssues,
	standard,
	maxBytes as solarLimit,
} from "../scripts/film/solar/file";
import { names as planetNames } from "../src/algorithms/solar/bodies";
import { rocket, rocketNames } from "../src/algorithms/rocket";
import { thingNames, thingOf } from "../scripts/things/all";
import { MOST, MOST_OF } from "../scripts/things/web";
import { readProp } from "../src/parts/models/read";
import { changed } from "./web-file";

const root = join(import.meta.dir, "..");
const io = new NodeIO()
	.registerExtensions(ALL_EXTENSIONS)
	.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const namesIn = (folder: string, ending = ".glb") =>
	readdirSync(join(root, folder))
		.filter((it) => it.endsWith(ending))
		.map((it) => it.slice(0, -ending.length))
		.toSorted();
const bytesOf = (file: string) => Bun.file(join(root, file)).bytes();
/** Metres that two files of one shape may lie apart: they are written in steps. */
const LOOSE = 0.004;

const cornersOf = (document: Document) =>
	document
		.getRoot()
		.listMeshes()
		.flatMap((mesh) => mesh.listPrimitives())
		.reduce((sum, it) => sum + it.getIndices()!.getCount(), 0);
const boundsOf = (document: Document) => {
	const { min, max } = getBounds(document.getRoot().listScenes()[0]!);
	return [...min, ...max];
};
const farthest = (a: readonly number[], b: readonly number[]) =>
	Math.max(0, ...a.map((it, i) => Math.abs(it - b[i]!)));

/** Keep the tighter limits already met by these detailed models. */
const limits: Record<string, number> = {
	computer: 16_500,
	drivingseat: 13_500,
	serverrack: 12_500,
	floor: 11_500,
	// 91 keys and the windows of 32 numbers, all of which are read from close by.
	calculator: 16_000,
};

test("every thing is there as it is made now, and small", async () => {
	expect(namesIn("models/things")).toEqual(thingNames.toSorted());
	const old: string[] = [];
	for (const name of thingNames) {
		const bytes = await bytesOf(`models/things/${name}.glb`);
		expect(bytes.length, name).toBeLessThanOrEqual(
			limits[name] ?? MOST_OF[name] ?? MOST,
		);
		expect(await faultsOfFile(bytes), name).toEqual([]);
		const off = await changed((await thingOf(name))(), bytes);
		if (off.length) old.push(`${name}: ${off.join(", ")}`);
	}
	// (Made anew in half a minute: bun scripts/things/keep.ts)
	expect(old, "run: bun scripts/things/keep.ts").toEqual([]);
});

test.each(patterned)(
	"%s: every prop is there with its pattern, and of the same shape",
	async (part) => {
		const assets = `src/parts/${part}/assets`;
		expect(namesIn(`models/${part}`)).toEqual(namesIn(assets));
		const old: string[] = [];
		for (const name of namesIn(assets)) {
			const own = await bytesOf(`${assets}/${name}.glb`);
			const { near } = await readProp(name, own.buffer as ArrayBuffer);
			const { position, index } = shapeOf(near);
			const bounds = [0, 1, 2, 3, 4, 5].map((k) => {
				let end = k < 3 ? Infinity : -Infinity;
				for (let i = k % 3; i < position.length; i += 3)
					end =
						k < 3 ? Math.min(end, position[i]!) : Math.max(end, position[i]!);
				return end;
			});
			const kept = await io.readBinary(
				await bytesOf(`models/${part}/${name}.glb`),
			);
			if (
				cornersOf(kept) !== index.length ||
				farthest(boundsOf(kept), bounds) > LOOSE
			)
				old.push(`${part}/${name}`);
		}
		expect(old, `run: bun scripts/bake.ts ${old.join(" ")}`).toEqual([]);
	},
);

test("every recipe is there as it usually is", () => {
	expect(namesIn("models/recipes")).toEqual(namesIn("scripts/recipes", ".ts"));
});

test("the tabletop models of the discovery of anaesthesia are there, each with its Blender original", async () => {
	const names = namesIn("models/ether");
	expect(names).toEqual(namesIn("scripts/ether", ".blend"));
	for (const name of names) {
		const bytes = await bytesOf(`models/ether/${name}.glb`);
		expect(bytes.length, name).toBeLessThanOrEqual(20_000);
		expect((await validateBytes(bytes)).issues, name).toMatchObject({
			numErrors: 0,
		});
	}
});

test("the aeroplanes are there in more than one livery, each with its Blender original", async () => {
	expect(namesIn("scripts/planes", ".blend")).toEqual(planes.toSorted());
	const names = namesIn("models/planes");
	for (const plane of planes) {
		expect(names, plane).toContain(plane);
		const liveries = names.filter((it) => it.startsWith(`${plane}-`));
		expect(liveries.length, plane).toBeGreaterThan(0);
	}
	expect(
		names.filter((it) => !planes.includes(it.split("-")[0] as "camel")),
	).toEqual([]);
	for (const name of names) {
		const bytes = await bytesOf(`models/planes/${name}.glb`);
		expect(bytes.length, name).toBeLessThanOrEqual(PLANE);
		expect((await validateBytes(bytes)).issues, name).toMatchObject({
			numErrors: 0,
		});
	}
});

test.each([
	["camel", { prop: [0, -0.1] }],
	["hurricane", { prop: [0, 0.1] }],
	["zero", { prop: [0, 0] }],
	["flyer", { "prop-left": [1.57, 0.18], "prop-right": [-1.57, 0.18] }],
	["tomcat", { "wing-left": [2.72, 0.26], "wing-right": [-2.72, 0.26] }],
])("%s: what turns has its axis where it turns", async (name, axes) => {
	// (Only the JSON: its shapes are packed.)
	const bytes = await bytesOf(`models/planes/${name}.glb`);
	const long = new DataView(bytes.buffer).getUint32(12, true);
	const { nodes } = JSON.parse(
		new TextDecoder().decode(bytes.subarray(20, 20 + long)),
	) as {
		nodes: { name?: string; translation?: number[] }[];
	};
	for (const [part, at] of Object.entries(axes)) {
		const [x, y] = nodes.find((it) => it.name === part)?.translation ?? [];
		expect(x, part).toBeCloseTo(at[0]!, 2);
		expect(y, part).toBeCloseTo(at[1]!, 2);
	}
});

/** What each of the common models does, and what of it one may turn or take away by its name. */
const does: Record<string, { clips?: string[]; parts?: string[] }> = {
	cow: { clips: ["graze", "idle", "walk"], parts: ["head", "neck1"] },
	pig: { clips: ["idle", "root", "walk"], parts: ["head", "curl"] },
	snake: { clips: ["idle", "slither"], parts: ["tongue"] },
	piano: { parts: ["lid", "prop", "stool"] },
	violin: { parts: ["bow"] },
	drum: { parts: ["sticks"] },
	taiko: { parts: ["stand", "sticks"] },
	pulley: { clips: ["haul"], parts: ["sheave", "load"] },
	crank: { clips: ["turn"], parts: ["piston"] },
	windmill: { clips: ["turn"] },
	waterwheel: { clips: ["turn"] },
};

test("the beasts, instruments, machines and mills are there, small, and move without a jump", async () => {
	const names = Object.keys(commons).toSorted();
	expect(namesIn("models/commons")).toEqual(names);
	expect(namesIn("scripts/commons", ".blend")).toEqual(names);
	for (const name of names) {
		const bytes = await bytesOf(`models/commons/${name}.glb`);
		expect(bytes.length, name).toBeLessThanOrEqual(COMMON);
		expect((await validateBytes(bytes)).issues, name).toMatchObject({
			numErrors: 0,
		});
		const root = (await io.readBinary(bytes)).getRoot();
		const nodes = root.listNodes().map((it) => it.getName());
		for (const part of does[name]?.parts ?? []) expect(nodes).toContain(part);
		const clips = root.listAnimations();
		expect(clips.map((it) => it.getName()).toSorted(), name).toEqual(
			does[name]?.clips ?? [],
		);
		for (const clip of clips)
			for (const sampler of clip.listSamplers()) {
				const values = sampler.getOutput()!;
				const first = values.getElement(0, []);
				const last = values.getElement(values.getCount() - 1, []);
				// (Two turns of opposite sign are one; and a whole turn ends where it began.)
				const same = Math.sign(
					first.reduce((sum, it, i) => sum + it * last[i]!, 0),
				);
				expect(
					farthest(
						first,
						last.map((it) => (first.length === 4 ? it * same : it)),
					),
					`${name}: ${clip.getName()}`,
				).toBeLessThan(0.002);
			}
	}
});

test("each finished rocket has the geometry, nodes, paint and mounts of its recipe", async () => {
	expect(namesIn("models/rockets")).toEqual(
		[...rocketNames, ...closeNames].toSorted(),
	);
	for (const name of closeNames) {
		const bytes = await bytesOf("models/rockets/" + name + ".glb");
		expect(bytes.length, name).toBeLessThan(2_000_000);
		expect(await rocketIssues(closeModel(name), bytes), name).toEqual([]);
	}
	for (const preset of rocketNames) {
		const bytes = await bytesOf(`models/rockets/${preset}.glb`);
		expect(bytes.length, preset).toBeLessThan(2_000_000);
		expect(
			await rocketIssues(rocket({ preset, detail: 1 }), bytes),
			preset,
		).toEqual([]);
	}
}, 30000);

test("every solar body has its full geometry, geographic axes, colours and rings", async () => {
	expect(namesIn("models/solar")).toEqual(planetNames.toSorted());
	for (const name of planetNames) {
		const bytes = await bytesOf("models/solar/" + name + ".glb");
		expect(bytes.length, name).toBeLessThan(solarLimit(name));
		expect(await planetIssues(await standard(name), bytes), name).toEqual([]);
	}
}, 30000);

test("nothing else is among them", () => {
	const all = readdirSync(join(root, "models"));
	// (Not what the Finder leaves where somebody has looked.)
	expect(all.filter((it) => !it.startsWith(".")).toSorted()).toEqual(
		[
			"commons",
			"ether",
			"logistics",
			"microphones",
			"planes",
			"recipes",
			"rockets",
			"solar",
			"tabletop",
			"things",
			...patterned,
		].toSorted(),
	);
});
