/** The props that were modelled in Blender: the files are what ../src/props/modelled/plans.ts says of them. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	EXTTextureWebP,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { pageOf } from "../scripts/play/build";
import type { Work } from "../src/play";
import { Box3, Matrix4, Quaternion, Ray, Triangle, Vector3 } from "three";
import type { V } from "../src/algorithms/vector";
import { modelled } from "../src/props/modelled";
import { fetched, type FileName, fileNames } from "../src/props/modelled/load";
import { motorTrial } from "../src/props/modelled/motor-trial";
import {
	fileOf,
	type Model,
	type ModelName,
	models,
} from "../src/props/modelled/plans";
import { playedAt } from "../src/props/modelled/playing";
import { standIn } from "./stand-ins";

const folder = join(import.meta.dir, "../src/props/modelled/assets");
const all = (Object.entries(models) as [ModelName, Model][]).flatMap(
	([name, model]) => {
		const each = (model.of?.of ?? [undefined]).map((word) => ({
			name,
			model,
			word,
			file: fileOf(name, word ? { [model.of!.name]: word } : undefined),
		}));
		// (Several of what is asked for may be drawn with one file.)
		return each.filter(
			({ file }, i) => each.findIndex((it) => it.file === file) === i,
		);
	},
);
await MeshoptDecoder.ready;
const io = new NodeIO()
	.registerExtensions([
		EXTMeshoptCompression,
		EXTTextureWebP,
		KHRMeshQuantization,
	])
	.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
/** How much of its size one is at least. (One of several has the room of the largest: seats without those who sit there, or a casket with a lower lid.) */
const leastOf = (name: ModelName, alone: number) =>
	all.filter((it) => it.name === name).length > 1 ? 0.65 : alone;
// The files omit people in their seats and trees drawn on top of the soil or scales.
const fileHeight = (name: ModelName) =>
	name === "treehole"
		? 0.569
		: name === "tierseats"
			? 1.82
			: name === "chessrows"
				? 0.871
				: models[name].size[1];
/** Every triangle of a file, and whether it moves with the lid. */
async function trianglesOf(file: string) {
	const document = await io.read(join(folder, `${file}.glb`));
	return document
		.getRoot()
		.listNodes()
		.flatMap((node) => {
			const to = new Matrix4().fromArray(node.getWorldMatrix());
			return (node.getMesh()?.listPrimitives() ?? []).flatMap((it) => {
				const places = it.getAttribute("POSITION")!;
				const index = it.getIndices()!;
				const at = (i: number) =>
					new Vector3()
						.fromArray(places.getElement(index.getScalar(i), []))
						.applyMatrix4(to);
				return Array.from({ length: index.getCount() / 3 }, (_, i) => ({
					lid: node.getName().startsWith("lid"),
					face: new Triangle(at(i * 3), at(i * 3 + 1), at(i * 3 + 2)),
				}));
			});
		});
}
const nearest = (faces: Triangle[], place: V) => {
	const from = new Vector3(...place);
	const on = new Vector3();
	return Math.min(
		...faces.map((it) => it.closestPointToPoint(from, on).distanceTo(from)),
	);
};

test("there is a file for each of them, and no other", async () => {
	const attachments = new Set(
		all.flatMap(({ model }) => model.attachments ?? []),
	);
	expect([...all.map(({ file }) => file), ...attachments].sort()).toEqual(
		[...fileNames].sort(),
	);
	const files = await Array.fromAsync(new Bun.Glob("*").scan(folder));
	expect(files.sort()).toEqual(fileNames.map((it) => `${it}.glb`).sort());
});

test("the campanile can be loaded without the apparatus for dropping the stone", async () => {
	const page = standIn();
	try {
		const tower = await fetched("stonetower");
		const drop = await fetched("stonetower-drop");
		expect(new Set(tower.map(({ part }) => part))).toEqual(new Set(["tower"]));
		expect(new Set(drop.map(({ part }) => part))).toEqual(
			new Set(["still", "tower", "stone"]),
		);
	} finally {
		page.restore();
	}
});

test("the theater carries both GLBs for the tower experiment", async () => {
	const page = await pageOf(
		{ props: [{ name: "塔と石", prop: "stonetower" }] } as unknown as Work,
		join(import.meta.dir, ".."),
	);
	for (const file of ["stonetower", "stonetower-drop"])
		expect(page).toContain(`"${file}.glb":"`);
});

test("the wave reaches the boat and holds until the cut after the prayer", async () => {
	const { rises, subsides } = models.breaker.plays;
	const sea = await io.read(join(folder, "breaker.glb"));
	const parts = sea
		.getRoot()
		.listNodes()
		.map((node) => node.getName());
	expect(parts).toEqual(expect.arrayContaining(["swell", "spray"]));

	const before = playedAt(rises.swell, 0);
	const high = playedAt(rises.swell, 3);
	expect(before.size[1]).toBeLessThan(0.01);
	expect(high.to[0]).toBeLessThan(before.to[0]);
	expect(high.size[1]).toBeGreaterThan(0.9);
	expect(playedAt(rises.swell, 60).size[1]).toBeGreaterThan(0.9);
	expect(playedAt(subsides.swell, 0).to).toEqual(high.to);
	expect(playedAt(subsides.swell, 2.5).size[1]).toBeLessThan(0.01);
	expect(playedAt(subsides.spray, 2.5).seen).toBe(false);
});

test("the fieldmotor trial changes contacts before the shaft slows to reverse", async () => {
	const file = fileOf("fieldmotor", { looks: "trial" });
	const document = await io.read(join(folder, `${file}.glb`));
	const parts = document
		.getRoot()
		.listNodes()
		.map((node) => node.getName());
	expect(parts).toEqual(expect.arrayContaining(["still", "rotor", "lever"]));

	const { rotor, lever } = motorTrial;
	const closed = lever.keys.at(-1)!.at;
	const opening = lever.keys[1]!.at;
	const angle = (time: number) => playedAt(rotor, time).turn;
	expect(playedAt(lever, opening).tip).toBe(0);
	expect(playedAt(lever, (opening + closed) / 2).tip).toBeCloseTo(90);
	expect(playedAt(lever, closed).tip).toBe(180);
	expect(angle(closed)).toBeGreaterThan(angle(opening));
	expect(angle(closed + 0.3)).toBeGreaterThan(angle(closed));
	expect(angle(closed + 1)).toBeLessThan(angle(closed + 0.5));
	expect(angle(closed + 2)).toBeLessThan(angle(closed + 1));
	expect(angle(closed + 0.00001)).toBeCloseTo(angle(closed), 2);
});

test.each([
	"smartphone",
	"flip-phone",
	"first-iphone",
	"brick-phone",
	"rotary-phone",
	"red-payphone",
	"payphone",
])(
	"%s has one compact mesh per moving part, a centred footprint and no collapsed triangles",
	async (file) => {
		expect(Bun.file(join(folder, `${file}.glb`)).size).toBeLessThanOrEqual(
			10_000,
		);
		const document = await io.read(join(folder, `${file}.glb`));
		const primitives = document
			.getRoot()
			.listMeshes()
			.flatMap((mesh) => mesh.listPrimitives());
		expect(primitives).toHaveLength(file === "flip-phone" ? 2 : 1);
		const vertices = primitives.reduce(
			(n, p) => n + p.getAttribute("POSITION")!.getCount(),
			0,
		);
		expect(vertices).toBeLessThanOrEqual(600);
		for (const p of primitives)
			expect(p.getMaterial()!.getBaseColorTexture()!.getMimeType()).toBe(
				"image/webp",
			);
		const box = new Box3();
		const faces = await trianglesOf(file);
		// A collapsed stroke can give a hand looking for the nearest surface a distance of NaN.
		expect(faces.every(({ face }) => face.getArea() > 0)).toBe(true);
		for (const { face } of faces)
			for (const p of [face.a, face.b, face.c]) box.expandByPoint(p);
		const centre = box.getCenter(new Vector3());
		expect(centre.x).toBeCloseTo(0, 4);
		expect(centre.z).toBeCloseTo(0, 4);
		expect(box.min.y).toBeCloseTo(0, 4);
	},
);

test.each(
	[...Map.groupBy(all, ({ name }) => name)].filter(
		([, { length }]) => length > 1,
	),
)("the largest %s is as large as is said of them", async (_, several) => {
	const highs = await Promise.all(
		several.map(async ({ file }) => {
			const box = new Box3();
			for (const { face } of await trianglesOf(file))
				for (const p of [face.a, face.b, face.c]) box.expandByPoint(p);
			return box.getSize(new Vector3()).toArray();
		}),
	);
	for (const [k, size] of several[0]!.model.size.entries())
		expect(Math.max(...highs.map((it) => it[k]!))).toBeWithin(
			size * 0.85,
			size + 0.004,
		);
});

test("both flip phone clips turn only the screen on the same axle as on stage", async () => {
	const doc = await io.read(join(folder, "flip-phone.glb"));
	const clips = doc.getRoot().listAnimations();
	expect(clips.map((clip) => clip.getName())).toEqual(["Open", "Close"]);
	const { at, most } = models["flip-phone"].fold;
	const pose = (angle: number) =>
		new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), angle);
	for (const clip of clips) {
		const channels = clip.listChannels();
		expect(channels).toHaveLength(1);
		const motion = channels[0]!;
		expect(motion.getTargetPath()).toBe("rotation");
		const hinge = motion.getTargetNode()!;
		expect(hinge.getTranslation()).toEqual([...at]);
		expect(hinge.listChildren().map((node) => node.getName())).toEqual(["lid"]);
		const sampler = motion.getSampler()!;
		const times = sampler.getInput()!;
		const angles = sampler.getOutput()!;
		expect(times.getScalar(0)).toBe(0);
		expect(times.getScalar(times.getCount() - 1)).toBe(0.5);
		for (let i = 0; i < times.getCount(); i++) {
			const t = times.getScalar(i) / 0.5;
			const u = t * t * (3 - 2 * t);
			const wanted = pose(most * (clip.getName() === "Open" ? u : 1 - u));
			const actual = new Quaternion()
				.fromArray(angles.getElement(i, []))
				.normalize();
			expect(actual.angleTo(wanted)).toBeLessThan(0.001);
		}
	}
	const page = standIn();
	const prop = modelled["flip-phone"]!();
	try {
		await prop.ready;
		const bounds = (t: number) => {
			prop.turns!(t);
			return new Box3().setFromObject(prop.object, true);
		};
		const shut = bounds(0);
		const half = bounds(0.5);
		const open = bounds(1);
		expect(half.max.z).toBeGreaterThan(0.09);
		expect(open.max.y + prop.lies).toBeCloseTo(0.187, 3);
		expect(open.min.y).toBeCloseTo(shut.min.y, 5);
		expect(bounds(0).equals(shut)).toBe(true);
	} finally {
		prop.dispose();
		page.restore();
	}
});

test.each(all)(
	"$file: it is as large as is said, stands on its foot, and hands are on it",
	async ({ name, file, model, word = "" }) => {
		const { size, grip, opens, runs, attachments = [] } = model;
		const own = (
			await Promise.all([file, ...attachments].map(trianglesOf))
		).flat();
		const faces = own.map(({ face }) => face);
		const corners = faces.flatMap(({ a, b, c }) => [a, b, c]);
		const range = (axis: "x" | "y" | "z") => {
			const all = corners.map((it) => it[axis]);
			return [
				all.reduce((a, b) => Math.min(a, b)),
				all.reduce((a, b) => Math.max(a, b)),
			] as const;
		};
		for (const [k, axis] of (["x", "y", "z"] as const).entries()) {
			const [low, high] = range(axis);
			const extent =
				axis === "y"
					? fileHeight(name)
					: axis === "x" && name === "greatscales"
						? 3.32
						: size[k]!;
			expect(high - low).toBeWithin(
				extent * leastOf(name, 0.85),
				extent + 0.004,
			);
		}
		expect(range("y")[0]).toBeCloseTo(0, 2);
		// (Sparks fly from where copper lies on the ring.)
		for (const brush of runs?.[word]?.grinds?.brushes ?? [])
			for (const lid of [true, false])
				expect(
					nearest(
						own.filter((it) => it.lid === lid).map(({ face }) => face),
						brush,
					),
				).toBeLessThan(0.012);
		if (grip) {
			for (const side of [1, -1]) {
				const [x, y, z] = grip.palm;
				expect(nearest(faces, [x * side, y, z])).toBeLessThan(0.012);
			}
		}
		if (!opens) return;
		const { at, edge, inside, room } = opens;
		const [lid, rest] = [true, false].map((moves) =>
			own.filter((it) => it.lid === moves).map(({ face }) => face),
		) as [Triangle[], Triangle[]];
		// The lid turns about its own edge, and is taken at the one across from that.
		expect(nearest(lid, at)).toBeLessThan(0.02);
		expect(nearest(lid, edge)).toBeLessThan(0.02);
		// Under it there is as much room as is said, from the floor that things lie on.
		const [x, y, z] = inside;
		const hit = new Vector3();
		for (const [i, k] of [
			[0, 0],
			[1, 1],
			[1, -1],
			[-1, 1],
			[-1, -1],
		] as const) {
			const ray = new Ray(
				new Vector3(x + i * room[0] * 0.48, 2, z + k * room[2] * 0.48),
				new Vector3(0, -1, 0),
			);
			const floor = rest.reduce(
				(high, { a, b, c }) =>
					ray.intersectTriangle(a, b, c, false, hit)
						? Math.max(high, hit.y)
						: high,
				-1,
			);
			expect(floor).toBeWithin(y - 0.02, y + 0.014);
		}
	},
);

test.each(all.filter(({ model }) => model.falls))(
	"$file: what is cut off it falls clear of the rest, comes to lie on the ground, and never goes through it",
	async ({ file, name, model }) => {
		const own = await trianglesOf(file);
		const [off, rest] = [true, false].map((moves) =>
			own
				.filter(({ lid }) => lid === moves)
				.flatMap(({ face: { a, b, c } }) => [a, b, c]),
		) as [Vector3[], Vector3[]];
		expect(off.length).toBeGreaterThan(300);
		expect(rest.length).toBeGreaterThan(300);
		const { object, opens, dispose } = modelled[name]!();
		const half = model.size[1] / 2;
		const at = (much: number) => {
			opens!.set(much);
			// (What comes off is a group of its own, and they are drawn from their middle.)
			const { matrix } = object.children.find((it) => it.type === "Group")!;
			return off.map(({ x, y, z }) => {
				const to = new Vector3(x, y - half, z).applyMatrix4(matrix);
				return to.setY(to.y + half);
			});
		};
		const lowest = (all: Vector3[]) =>
			all.reduce((low, { y }) => Math.min(low, y), 9);
		// Shut, it is where it was made.
		for (const [i, to] of at(0).entries())
			expect(to.distanceTo(off[i]!)).toBeLessThan(1e-6);
		for (let much = 0; much <= 1; much += 0.05) {
			// (A tongue that hangs out is soft: that alone may be bent by the ground.)
			const under = at(much).filter(({ y }) => y < -0.04).length;
			expect(under / off.length).toBeLessThan(0.03);
		}
		expect(lowest(at(0.3))).toBeGreaterThan(0.03);
		const lies = at(1);
		expect(lowest(lies)).toBeLessThan(0.03);
		const gap = new Box3().setFromPoints(rest);
		const clear = lies.filter((it) => !gap.containsPoint(it)).length;
		expect(clear / lies.length).toBeGreaterThan(0.9);
		dispose();
	},
);

test("what is taken out of a casket has room in it", () => {
	const { room } = models.casket.opens;
	for (const { size } of [models.skull, models.portrait]) {
		const [wide, high, deep] = size;
		// (As it is held: it goes in as it comes out.)
		expect(wide).toBeLessThan(room[0]);
		expect(high).toBeLessThan(room[1]);
		expect(deep).toBeLessThan(room[2]);
	}
});

test("a lid is shut at 0, and hands stay with it as it opens", () => {
	const casket = modelled.casket!();
	const { left, right } = casket.opens!.grips(0);
	expect(left.palm[0]).toBeCloseTo(-right.palm[0]);
	const [, , near] = left.palm;
	const heights = [0, 0.3, 0.6, 1].map(
		(much) => casket.opens!.grips(much).left.palm[1],
	);
	expect(heights).toEqual(heights.toSorted((a, b) => a - b));
	// Whoever opens it stands on the side of -z.
	expect(near).toBeLessThan(-0.1);
	casket.dispose();
});

test("a prop of which nothing is asked, or what is not to be had, is the usual one", () => {
	expect(fileOf("casket")).toBe("casket-gold");
	expect(fileOf("portrait", { shows: "nobody" })).toBe("portrait-lady");
	expect(fileOf("casket", { stuff: "lead" })).toBe("casket-lead");
	expect(fileOf("skull", { stuff: "lead" })).toBe("skull");
	for (const name of Object.keys(models) as ModelName[])
		expect(fileNames as string[]).toContain(fileOf(name));
});

test.each(all)(
	"$file is as large where it is drawn as it is said to be",
	async ({ name, file, model }) => {
		const page = standIn();
		try {
			const box = new Box3();
			const files = [file, ...(model.attachments ?? [])] as FileName[];
			const pieces = (
				await Promise.all(files.map((own) => fetched(own)))
			).flat();
			for (const { geometry } of pieces) {
				geometry.computeBoundingBox();
				box.union(geometry.boundingBox!);
			}
			expect(box.min.y).toBeCloseTo(0, 2);
			expect(box.max.y).toBeWithin(
				fileHeight(name) * leastOf(name, 0.94),
				fileHeight(name) + 0.002,
			);
		} finally {
			page.restore();
		}
	},
);

test("a page has the models that its work is drawn with, and one with faults is made as well", async () => {
	const carried = async (work: unknown) => {
		const page = await pageOf(work as Work, join(import.meta.dir, ".."));
		return fileNames.filter((name) => page.includes(`"${name}.glb":"`));
	};
	const thing = (prop: unknown, values?: unknown) => ({
		props: [{ name: "it", prop, values }],
	});
	expect(await carried(thing("casket"))).toEqual(["casket-gold"]);
	expect(await carried(thing("flip-phone"))).toEqual(["flip-phone"]);
	expect(await carried(thing("casket", { stuff: "lead" }))).toEqual([
		"casket-lead",
	]);
	expect(await carried(thing("casket", null))).toEqual(["casket-gold"]);
	for (const work of [null, {}, { props: [null, 3] }, thing("tub"), thing(3)])
		expect(await carried(work)).toEqual([]);
});

test("a prop whose file has the name of a town's is in the page with its own", async () => {
	const root = join(import.meta.dir, "..");
	const parts = await Array.fromAsync(
		new Bun.Glob("src/parts/**/*.glb").scan(root),
	);
	const shared = fileNames.filter((name) =>
		parts.some((path) => path.endsWith(`/${name}.glb`)),
	);
	expect(shared).toContain("scales");
	for (const name of shared) {
		const prop = (Object.keys(models) as ModelName[]).find(
			(it) => fileOf(it) === name,
		);
		const page = await pageOf(
			{ props: [{ name: "it", prop }] } as unknown as Work,
			root,
		);
		const own = await Bun.file(join(folder, `${name}.glb`)).bytes();
		expect(page.includes(`"${name}.glb":"${own.toBase64()}"`), name).toBe(true);
	}
});

test("a file that does not come is told to whoever waits for it, and is no error where nobody does", async () => {
	const loose: unknown[] = [];
	const heard = (why: unknown) => void loose.push(why);
	process.on("unhandledRejection", heard);
	const own = globalThis.fetch;
	globalThis.fetch = Object.assign(
		async () => new Response(null, { status: 404 }),
		{ preconnect: own.preconnect },
	);
	try {
		const [alone, waited] = [modelled.skull!(), modelled.scales!()];
		await expect(waited.ready).rejects.toThrow("scales: 404");
		await Bun.sleep(5);
		expect(loose).toEqual([]);
		for (const each of [alone, waited]) each.dispose();
	} finally {
		globalThis.fetch = own;
		process.off("unhandledRejection", heard);
	}
});
