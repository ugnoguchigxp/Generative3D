/** Prepares the seated parametric dog for the collar, bandage and table in ./sheepdog.py. */
import { join } from "node:path";
import { Document, type GLTF, NodeIO } from "@gltf-transform/core";
import { EXTTextureWebP } from "@gltf-transform/extensions";
import { prune, simplifyPrimitive, weld } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { Color, Matrix4, Vector3 } from "three";
import { makeAnimal } from "../../src/animals/animal";
import { readAnimalBank } from "../../src/animals/model";
import { applyExpressiveOverlay } from "../../src/animals/motion";
import { paintAnimalTexture } from "../../src/animals/paint";
import { facing } from "../../src/animals/piece";
import {
	applyAffineLBS,
	BONE_INDEX,
	rotateBoneChain,
} from "../../src/animals/rig";
import { DEFAULT_ANIMALS_BIN } from "../animals/studio";
import { buildProps } from "../workshop";
import { sheepdogMouth } from "./sheepdog-mouth";

async function animalBank(work: string) {
	const cached = Bun.file(join(import.meta.dir, "../..", DEFAULT_ANIMALS_BIN));
	if (await cached.exists()) return readAnimalBank(await cached.bytes());
	const animals = join(import.meta.dir, "../animals");
	const raw = join(work, "sheepdog-animals");
	const bank = join(raw, "animals.bin");
	await buildProps(join(animals, "build/make_bases.py"), raw);
	const reduce = Bun.spawn(
		[process.execPath, join(animals, "reduce.ts"), raw, bank],
		{ stdout: "inherit", stderr: "inherit" },
	);
	if ((await reduce.exited) !== 0)
		throw new Error("動物の素体をまとめられません。");
	return readAnimalBank(await Bun.file(bank).bytes());
}

export async function sheepdog(work: string) {
	const bank = await animalBank(work);
	const dog = makeAnimal(bank, {
		species: "golden",
		seed: 12,
		sex: 0.6,
		shoulderHeight: 0.58,
		pose: "sit",
		coat: {
			baseColour: "#c7a575",
			subColour: "#ead7b6",
			accentColour: "#926f52",
		},
	});
	const family = bank.families[dog.family];
	const bark = applyExpressiveOverlay(
		{ rotations: {}, rootOffsetY: 0 },
		{ bark: 1 },
	);
	const { matrices } = rotateBoneChain(
		{ ...dog.rest, head: dog.joints },
		bark.rotations,
	);
	const barking = applyAffineLBS(dog.at, dog.of, dog.hold, matrices);
	const mat = (name: keyof typeof BONE_INDEX) =>
		matrices.slice(12 * BONE_INDEX[name], 12 * (BONE_INDEX[name] + 1));
	const transform = (name: keyof typeof BONE_INDEX) =>
		new Matrix4().fromArray([...mat(name), 0, 0, 0, 1]).transpose();
	const at = (name: keyof typeof BONE_INDEX) =>
		new Vector3().fromArray(dog.joints, 3 * BONE_INDEX[name]);
	const nose = dog.pieces.find((piece) => piece.name === "nose")!;
	const tip = new Vector3().fromArray(nose.at);
	for (let i = 0; i < nose.at.length; i += 3)
		if (nose.at[i + 2]! > tip.z) tip.fromArray(nose.at, i);
	const mouth = sheepdogMouth(
		dog,
		barking,
		tip,
		transform("head"),
		transform("jaw"),
	);
	const pixels = 512;
	const long =
		dog.rest.tail[3 * BONE_INDEX.head + 2]! -
		dog.rest.head[3 * BONE_INDEX.pelvis + 2]!;
	const rgba = paintAnimalTexture(
		family,
		dog.settled,
		long / dog.shoulderHeight,
		pixels,
	);
	const coat = await sharp(new Uint8Array(rgba.buffer), {
		raw: { width: pixels, height: pixels, channels: 4 },
	})
		.removeAlpha()
		.webp({ quality: 86 })
		.toBuffer();

	const doc = new Document();
	const buffer = doc.createBuffer();
	const access = (type: GLTF.AccessorType, data: Float32Array | Uint32Array) =>
		doc.createAccessor().setType(type).setArray(data.slice()).setBuffer(buffer);
	const delta = (from: Float32Array, to: Float32Array) =>
		to.map((value, i) => value - from[i]!);
	const shape = (
		at: Float32Array,
		normal: Float32Array,
		index: Uint32Array,
		moved: Float32Array,
		turned: Float32Array,
	) =>
		doc
			.createPrimitive()
			.setAttribute("POSITION", access("VEC3", at))
			.setAttribute("NORMAL", access("VEC3", normal))
			.setIndices(access("SCALAR", index))
			.addTarget(
				doc
					.createPrimitiveTarget("bark")
					.setAttribute("POSITION", access("VEC3", delta(at, moved)))
					.setAttribute("NORMAL", access("VEC3", delta(normal, turned))),
			);
	doc.createExtension(EXTTextureWebP).setRequired(true);
	const skin = doc
		.createMaterial("dog-coat")
		.setMetallicFactor(0)
		.setBaseColorTexture(
			doc.createTexture("dog-coat").setImage(coat).setMimeType("image/webp"),
		);
	const uv = access("VEC2", dog.uv);
	const barkingNormal = facing(
		barking,
		new Uint32Array([...dog.skin, ...dog.eye]),
		family.same,
	);
	const body = shape(dog.at, dog.normal, dog.skin, barking, barkingNormal)
		.setAttribute("TEXCOORD_0", uv)
		.setMaterial(skin);
	const eyes = shape(dog.at, dog.normal, dog.eye, barking, barkingNormal)
		.setAttribute("TEXCOORD_0", uv)
		.setMaterial(skin);
	const mesh = doc.createMesh("dog").addPrimitive(body).addPrimitive(eyes);
	const trim = doc.createMaterial("dog-details").setMetallicFactor(0);
	// The coat is already shaped on the skin. Keep the nose and mouth details.
	const face = dog.pieces.filter(
		({ name }) => name === "nose" || name === "muzzle",
	);
	for (const piece of face) {
		const moved = applyAffineLBS(piece.at, piece.of, piece.hold, matrices);
		const [top, bottom] = piece.gradient ?? [dog.baseColour, dog.subColour];
		const a = new Color(top),
			b = new Color(bottom),
			colour = new Color();
		const rgb = new Float32Array(piece.at.length);
		for (let i = 0; i < rgb.length / 3; i++) {
			colour.lerpColors(a, b, piece.uv[2 * i + 1]!).toArray(rgb, 3 * i);
		}
		mesh.addPrimitive(
			shape(
				piece.at,
				piece.normal,
				piece.index,
				moved,
				facing(moved, piece.index),
			)
				.setAttribute("COLOR_0", access("VEC3", rgb))
				.setMaterial(trim),
		);
	}
	const lining = shape(
		mouth.at,
		facing(mouth.at, mouth.index),
		mouth.index,
		mouth.barked,
		facing(mouth.barked, mouth.index),
	).setMaterial(
		doc
			.createMaterial("mouth")
			.setBaseColorFactor([0.064, 0.023, 0.022, 1])
			.setMetallicFactor(0),
	);
	const liningMesh = doc
		.createMesh("mouth")
		.addPrimitive(lining)
		.setWeights([0]);
	doc
		.createScene()
		.addChild(doc.createNode("dog").setMesh(mesh.setWeights([0])))
		.addChild(doc.createNode("mouth").setMesh(liningMesh));

	await MeshoptSimplifier.ready;
	await doc.transform(weld());
	simplifyPrimitive(body, {
		simplifier: MeshoptSimplifier,
		ratio: 0.15,
		error: 0.0035,
		lockBorder: true,
	});
	await doc.transform(prune({ keepAttributes: true }));
	await new NodeIO()
		.registerExtensions([EXTTextureWebP])
		.write(join(work, "sheepdog-body.glb"), doc);

	await Bun.write(
		join(work, "sheepdog-fittings.json"),
		JSON.stringify({
			neck: at("neck2").toArray(),
			head: at("head").toArray(),
			nose: tip.toArray(),
			wrist: at("metacarpus_l").toArray(),
			elbow: at("forearm_l").toArray(),
			barkNeck: Array.from(mat("neck2")),
			barkJaw: Array.from(mat("jaw")),
		}),
	);
}
