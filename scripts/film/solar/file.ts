import { EXTTextureWebP } from "@gltf-transform/extensions";
import { earthMap } from "./map";
import { sectors, rotation, placed, template } from "./sectors";
import {
	type Accessor,
	Document,
	NodeIO,
	VertexLayout,
	TextureInfo,
} from "@gltf-transform/core";
import { body, type Planet, type Surface } from "../../../src/algorithms/solar";
import { bodies, names, type Name } from "../../../src/algorithms/solar/bodies";
import { faultsOfFile, faultsOfShape } from "../../models/check";
import { keep } from "../../models/keep";

export const folder = "verification-reports/solar-system-2026-12-29";
type Asset = Planet & { map?: Uint8Array };
export async function standard(
	name: Name,
	detail: 0 | 1 | 2 = 1,
): Promise<Asset> {
	const model = body({ name, detail });
	if (name !== "earth") return model;
	const map = await earthMap(model.seed);
	// The base colour texture supplies both ocean and land.
	model.ground.color.fill(1);
	return { ...model, map };
}
const traits = (model: Planet) => ({
	equatorialKm: bodies[model.name].km,
	polarRatio: model.polar,
	north: "+Y",
	prime: "+Z",
	east: "+X",
	seed: model.seed,
});
const parts = (model: Planet): [string, Surface][] =>
	model.ring
		? [
				["surface", model.ground],
				["rings", model.ring],
			]
		: [["surface", model.ground]];
const colors = (s: Surface) =>
	Uint8Array.from(s.color, (x) => Math.round(x * 255));
const coords = (s: Surface) =>
	Uint16Array.from(s.uv!, (x) => Math.round(x * 65535));
const count = 16;
const clamp = TextureInfo.WrapMode.CLAMP_TO_EDGE!;
const io = () =>
	new NodeIO()
		.registerExtensions([EXTTextureWebP])
		.setVertexLayout(VertexLayout.SEPARATE);
export const maxBytes = (name: Name) =>
	name === "earth" ? 200_000 : name === "saturn" ? 170_000 : 120_000;
export async function file(model: Asset) {
	const doc = new Document(),
		buffer = doc.createBuffer(),
		scene = doc.createScene(model.name);
	doc.getRoot().setDefaultScene(scene);
	const root = doc.createNode(model.name).setExtras(traits(model));
	scene.addChild(root);
	if (model.map) doc.createExtension(EXTTextureWebP).setRequired(true);
	for (const [id, s] of parts(model)) {
		const ring = id === "rings";
		const mat = doc
			.createMaterial(id)
			.setMetallicFactor(0)
			.setRoughnessFactor(0.87)
			.setDoubleSided(ring)
			.setAlphaMode(ring ? "BLEND" : "OPAQUE");
		const mapped = !ring && model.map;
		if (mapped) {
			const texture = doc
				.createTexture("earth")
				.setImage(mapped)
				.setMimeType("image/webp");
			mat.setBaseColorTexture(texture);
			mat.getBaseColorTextureInfo()!.setWrapT(clamp);
		}
		const a = () => doc.createAccessor().setBuffer(buffer);

		// Share the buffers for the shape. Every sector retains its own UVs
		// and colours. Rings and the textured globe share their colours.
		const wedges = sectors(s, count);
		const first = wedges[0]!;
		const ringNormal = ring
			? a().setType("VEC3").setArray(first.normal)
			: undefined;
		const shape = (w: Surface) => {
			const position = a().setType("VEC3").setArray(w.position);
			const normal =
				ringNormal ??
				(same(w.position, w.normal)
					? position
					: a().setType("VEC3").setArray(w.normal));
			return { position, normal };
		};
		const shared = new Map<number, ReturnType<typeof shape>>();
		let indices: Accessor | undefined;
		const part = doc.createNode(id);
		root.addChild(part);
		const colour = (w: Surface) =>
			a().setType("VEC4").setArray(colors(w)).setNormalized(true);
		const band = ring || mapped ? colour(first) : undefined;
		for (const [i, w] of wedges.entries()) {
			const base = template(i, count);
			if (!shared.has(base)) shared.set(base, shape(wedges[base]!));
			const { position, normal } = shared.get(base)!;
			const primitive = doc
				.createPrimitive()
				.setMaterial(mat)
				.setAttribute("POSITION", position)
				.setAttribute("NORMAL", normal)
				.setAttribute(
					"TEXCOORD_0",
					a().setType("VEC2").setArray(coords(w)).setNormalized(true),
				)
				.setAttribute("COLOR_0", band ?? colour(w));
			indices ??= a()
				.setType("SCALAR")
				.setArray(
					first.position.length / 3 > 65535
						? first.index
						: new Uint16Array(first.index),
				);
			primitive.setIndices(indices);
			const node = doc.createNode().setRotation(rotation(i, count));
			node.setMesh(doc.createMesh().addPrimitive(primitive));
			part.addChild(node);
		}
	}
	return io().writeBinary(doc);
}
function same(
	a: ArrayLike<number> | undefined | null,
	b: ArrayLike<number>,
	off = 0,
) {
	if (a?.length !== b.length) return false;
	for (let i = 0; i < b.length; i++)
		if (!(Math.abs(a[i]! - b[i]!) <= off)) return false;
	return true;
}
export async function issues(model: Asset, bytes: Uint8Array) {
	const bad = await faultsOfFile(bytes);
	if (bad.length) return bad;
	const root = (await io().readBinary(bytes)).getRoot();
	if (model.name === "earth" && !model.map) return ["missing Earth map"];
	const tex = root.listTextures()[0];
	if (model.map) {
		if (
			model.name !== "earth" ||
			!tex ||
			root.listTextures().length !== 1 ||
			tex.getMimeType() !== "image/webp" ||
			!same(tex.getImage(), model.map) ||
			root.listExtensionsUsed().length !== 1 ||
			root.listExtensionsRequired()[0]?.extensionName !==
				EXTTextureWebP.EXTENSION_NAME
		)
			return ["wrong Earth map"];
	} else if (root.listExtensionsUsed().length || tex)
		return ["unexpected texture or extension"];
	const top = root.getDefaultScene()?.listChildren()[0];
	if (
		top?.getName() !== model.name ||
		JSON.stringify(top.getExtras()) !== JSON.stringify(traits(model)) ||
		root.listNodes().length !== parts(model).length * (1 + count) + 1
	)
		return ["wrong body or axes"];
	for (const [id, s] of parts(model)) {
		const node = top.listChildren().find((n) => n.getName() === id);

		if (
			!node ||
			!same(
				node.getWorldMatrix(),
				[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
			)
		)
			return ["wrong placement: " + id];
		const children = node.listChildren();
		if (children.length !== count || node.getMesh())
			return ["wrong sectors: " + id];
		for (const [i, w] of sectors(s, count).entries()) {
			const child = children[i]!;
			const mesh = child.getMesh();
			const p = mesh?.listPrimitives()[0];
			const world = child.getWorldMatrix();
			if (
				!p ||
				p.getMaterial()?.getBaseColorTexture() !==
					(id === "surface" && tex ? tex : null) ||
				(tex &&
					id === "surface" &&
					p.getMaterial()?.getBaseColorTextureInfo()?.getWrapT() !== clamp) ||
				mesh!.listPrimitives().length !== 1 ||
				// (Another machine rounds the last digit of a sine otherwise.)
				!same(child.getRotation(), rotation(i, count), 1e-7) ||
				!same(child.getScale(), [1, 1, 1]) ||
				!same(child.getTranslation(), [0, 0, 0]) ||
				!placed(
					p.getAttribute("POSITION")?.getArray(),
					w.position,
					world,
					true,
				) ||
				!placed(p.getAttribute("NORMAL")?.getArray(), w.normal, world, false) ||
				!same(p.getAttribute("TEXCOORD_0")?.getArray(), coords(w)) ||
				!same(p.getAttribute("COLOR_0")?.getArray(), colors(w)) ||
				!same(p.getIndices()?.getArray(), w.index) ||
				!p.getAttribute("COLOR_0")?.getNormalized() ||
				!p.getAttribute("TEXCOORD_0")?.getNormalized() ||
				p.getMaterial()?.getDoubleSided() !== (id === "rings") ||
				p.getMaterial()?.getAlphaMode() !==
					(id === "rings" ? "BLEND" : "OPAQUE")
			)
				bad.push("wrong geometry or colours: " + id + " " + i);
		}
		bad.push(...faultsOfShape(s));
	}
	return bad;
}
export async function exportModels(asked: string[]) {
	for (const key of asked.length ? asked : names) {
		if (!Object.hasOwn(bodies, key)) throw Error("Unknown body " + key);
		const model = await standard(key as Name),
			bytes = await file(model);
		const bad = await issues(model, bytes);
		if (bytes.length > maxBytes(model.name))
			bad.push("over " + maxBytes(model.name) + " bytes");
		if (
			!keep(key, bytes, bad, {
				assets: "models/solar",
				aside: folder + "/faulty",
			})
		)
			throw Error(key);
	}
}
