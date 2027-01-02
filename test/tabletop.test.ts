import { expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { type Document, getBounds, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { faultsOfFile } from "../scripts/models/check";
import { tabletop } from "../scripts/tabletop";
import { build } from "../scripts/tabletop/shape";

const dir = join(import.meta.dir, "../models/tabletop");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const read = (name: string) => Bun.file(join(dir, name + ".glb")).bytes();
const items = [
	"knife",
	"fork",
	"spoon",
	"chopsticks",
	"book",
	"open-book",
	"dictionary",
	"memo",
	"letter",
	"loose-sheet",
	"envelope",
	"pencil",
	"brush",
	"quill",
	"fountain-pen",
	"inkwell",
	"scissors",
	"paper-clip",
	"eraser",
	"ruler",
];

test("all the table and desk models can be made and are kept", () => {
	expect(Object.keys(tabletop).sort()).toEqual(items.toSorted());
	expect(
		readdirSync(dir)
			.filter((f) => f.endsWith(".glb"))
			.sort(),
	).toEqual(items.map((n) => n + ".glb").sort());
});

// The rasterizer's fonts can differ across machines. Compare the geometry and attachment points.
function structure(doc: Document) {
	const root = doc.getRoot();
	return {
		parts: root
			.listScenes()[0]!
			.listChildren()
			.map((n) => [n.getName(), n.getTranslation()]),
		marks: root.listScenes()[0]!.getExtras(),
		surfaces: root
			.listMeshes()
			.flatMap((mesh) =>
				mesh
					.listPrimitives()
					.map((p) => [
						p.getMaterial()!.getName(),
						p.getIndices()!.getCount(),
						p.getAttribute("POSITION")!.getCount(),
						p.getAttribute("TEXCOORD_0")?.getCount(),
					]),
			),
	};
}

test.each(items)(
	"%s is self contained, stands on the table and fits 50,000 bytes",
	async (name) => {
		const bytes = await read(name);
		expect(bytes.byteLength).toBeLessThanOrEqual(50_000);
		expect(await faultsOfFile(bytes)).toEqual([]);
		const saved = await io.readBinary(bytes);
		const root = saved.getRoot();
		for (const extension of root.listExtensionsRequired())
			expect(["KHR_mesh_quantization", "EXT_texture_webp"]).toContain(
				extension.extensionName,
			);
		for (const texture of root.listTextures()) {
			expect(texture.getURI()).toBe("");
			expect(texture.getImage()!.byteLength).toBeGreaterThan(0);
		}
		const { min, max } = getBounds(root.listScenes()[0]!);
		expect(Math.abs(min[1])).toBeLessThan(0.00005);
		expect(max[0] - min[0]).toBeGreaterThan(0.025);
		expect(max[0] - min[0]).toBeLessThan(0.3);
		const made = await build(name, tabletop[name]!());
		expect(made.faults).toEqual([]);
		const regenerated = await io.readBinary(made.bytes);
		expect(structure(saved)).toEqual(structure(regenerated));
		const bounds = getBounds(regenerated.getRoot().listScenes()[0]!);
		for (const i of [0, 1, 2]) {
			expect(min[i]!).toBeCloseTo(bounds.min[i]!, 5);
			expect(max[i]!).toBeCloseTo(bounds.max[i]!, 5);
		}
	},
);

test("the moving pieces have independent transforms at their real pivots", async () => {
	for (const [name, parts] of [
		["chopsticks", ["far", "near"]],
		["scissors", ["upper", "lower"]],
		["fountain-pen", ["pen", "cap"]],
		["inkwell", ["bottle", "stopper"]],
	] as const) {
		const scene = (await io.readBinary(await read(name)))
			.getRoot()
			.listScenes()[0]!;
		const joints = scene.listChildren();
		expect(joints.map((j) => j.getName())).toEqual([...parts]);
		for (const j of joints) expect(j.getScale()).toEqual([1, 1, 1]);
		if (name === "scissors")
			for (const j of joints)
				expect(j.getWorldTranslation()).toEqual([0, 0.0047, 0]);
		if (name === "chopsticks")
			expect(joints.map((j) => j.getTranslation()[2])).toEqual([
				-0.0068, 0.0068,
			]);
	}
});

test("tips, grips, replaceable pages and the metric scale are available to a film", async () => {
	for (const name of [
		"pencil",
		"quill",
		"brush",
		"fountain-pen",
		"fork",
		"knife",
		"spoon",
	]) {
		const scene = (await io.readBinary(await read(name)))
			.getRoot()
			.listScenes()[0]!;
		const { grip, tip } = scene.getExtras() as Record<string, number[]>;
		expect(grip).toHaveLength(3);
		expect(tip![0]!).toBeCloseTo(getBounds(scene).max[0], 5);
	}
	const book = (await io.readBinary(await read("open-book"))).getRoot();
	for (const side of ["left-page", "right-page"]) {
		const page = book
			.listMeshes()
			.flatMap((m) => m.listPrimitives())
			.find((p) => p.getMaterial()?.getName() === side)!;
		expect(page.getMaterial()!.getBaseColorTexture()).not.toBeNull();
		const uv = page.getAttribute("TEXCOORD_0")!;
		expect(uv.getMinNormalized([])).toEqual([0, 0]);
		expect(uv.getMaxNormalized([])).toEqual([1, 1]);
	}
	const ruler = (await io.readBinary(await read("ruler")))
		.getRoot()
		.listScenes()[0]!;
	expect(ruler.getExtras()).toEqual({
		zero: [-0.075, 0.002, -0.012],
		end: [0.075, 0.002, -0.012],
	});
});
