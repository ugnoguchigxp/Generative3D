/**
 * Builds the props of the theatre that are modelled in Blender (./build.py), packs them small, checks them and puts them
 * where the stage reads them (src/props/modelled).
 *   bun scripts/stage-props/make.ts [<model>...]    no name: all of them; a wrong name: the names there are
 * What is made on the way goes to verification-reports/stage-props (not kept by git); a model with a fault stays there.
 * The .blend of each goes beside this file, to go on from. ./look.ts draws them as the stage does.
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import {
	type Document,
	NodeIO,
	type PropertyType,
	WriterContext,
} from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	EXTTextureWebP,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import {
	getBounds,
	meshopt,
	prune,
	textureCompress,
	weld,
} from "@gltf-transform/functions";
import { validateBytes } from "gltf-validator";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { fileNames } from "../../src/props/modelled/load";
import { archimedes } from "../../src/props/modelled/archimedes";
import { darwin } from "../../src/props/modelled/darwin";
import { darwinSeeds } from "../../src/props/modelled/darwin-seeds";
import { asking } from "../../src/props/modelled/asking";
import { athens } from "../../src/props/modelled/athens";
import { blasts } from "../../src/props/modelled/blasts";
import { faraday } from "../../src/props/modelled/faraday";
import { fluffline } from "../../src/props/modelled/fluffline";
import { hisashige } from "../../src/props/modelled/hisashige";
import { kaitai } from "../../src/props/modelled/kaitai";
import { karakuri } from "../../src/props/modelled/karakuri";
import { oneDrop } from "../../src/props/modelled/one-drop";
import { blankPlace } from "../../src/props/modelled/blank-place";
import { mendeleev } from "../../src/props/modelled/mendeleev";
import { liveryOf } from "../../src/props/modelled/livery";
import { type Model, models } from "../../src/props/modelled/plans";
import { whichLight } from "../../src/props/modelled/which-light";
import { socrates } from "../../src/props/modelled/socrates";
import { turing } from "../../src/props/modelled/turing";
import { keep } from "../models/keep";
import { buildProps } from "../workshop";
import { telephoneFaces } from "./phone-faces";
import { pictures } from "./pictures";
import { sheepdog } from "./sheepdog";
import { moonreach } from "./solar";
import { thinned } from "./thin";

const root = join(import.meta.dir, "../..");
const work = join(root, "verification-reports/stage-props");
const assets = join(root, "src/props/modelled/assets");
/** Bytes that a file may have at the most: a page carries all of those that its work asks for. */
const MOST = 90_000;
/** Metres that a model may be larger or smaller than ./plans.ts says. */
const LOOSE = 0.004;

const sizeOf = (document: Document) => {
	const { min, max } = getBounds(document.getRoot().listScenes()[0]!);
	return { min, size: max.map((it, i) => it - min[i]!) };
};
/** Share compressed vertex streams between the parts, keeping each mesh independently movable. */
class SharedMeshopt extends EXTMeshoptCompression {
	override prewrite(context: WriterContext, type: PropertyType) {
		context.accessorUsageGroupedByParent.delete(
			WriterContext.BufferViewUsage.ARRAY_BUFFER,
		);
		return super.prewrite(context, type);
	}
}

const bees = new Set([
	"markedbee",
	"glasshive",
	"flowermap",
	"beedish",
	"scentfield",
]);
/** What the tale of the two ounces has (./weighed.py): each is to be as light. */
const twoOunces = new Set([
	"burningchair",
	"coalfurnace",
	"dialscale",
	"greatscales",
	"leafwater",
	"mintglasses",
	"periwinkles",
	"threejars",
	"treehole",
]);
/** What the tale of the fluff has (./fluff.py): each is to be as light. */
const fluffLine = new Set(Object.keys(fluffline));
const drops = new Set(Object.keys(oneDrop));
/** Those of them that have the most corners: their places are told in the shortest way. */
const crowded = new Set([
	"brimwater",
	"crownscale",
	"dropwork",
	"lakedip",
	"inkpost",
	"lenshand",
	"witnessglass",
	"vinegardrip",
	"minutebook",
	"threadlamp",
	"silverbox",
	"sheepflock",
	"coastship",
	"bowview",
	"longpier",
	"enigmabox",
	"bombewall",
	"tubemachine",
	"threetricks",
]);
const elements = new Set(Object.keys({ ...mendeleev, ...blankPlace }));
const syracuse = new Set(Object.keys(archimedes));
const throughAHole = new Set(Object.keys(whichLight));
const courage = new Set(Object.keys(socrates));
/** What the same tale has since it was told anew (./athens.py). */
const inAthens = new Set(
	Object.entries(athens).flatMap(([name, { files, of }]: [string, Model]) =>
		of && !files ? of.of.map((it) => `${name}-${it}`) : [name],
	),
);
/** The same doll in full and in close-up, and the six dials of the clock. */
const closeUps = new Set(["bowdoll", "dollface", "yearclock"]);
/** Smaller mechanisms shown from both outside and inside in the same episode. */
const mechanisms = new Set([
	"dragonpump",
	"everlamp",
	"foldcandle",
	"icebowls",
	"lockdrawer",
	"mouselamp",
	"onecam",
	"papercam",
	"pickletubs",
	"sevencams",
	"springbox",
	"steamship",
	"stretchdial",
	"summersnow",
	"threetricks",
	"toolsword",
]);
const archerDoll = new Set(Object.keys({ ...karakuri, ...hisashige }));
/** What the tale of the wire that goes round a magnet has (./faraday.py): each is to be as light. */
const goingRound = new Set(Object.keys(faraday));
/** What the tale of the ship that lost its steam has (./blasts.py): each is to be as light. */
const lostSteam = new Set(Object.keys(blasts));
/** What the tale of the tooth that did not hurt has (./asking.py): including the empty tiers. */
const askedThem = new Set(
	Object.entries(asking).flatMap(([name, { of, files }]: [string, Model]) =>
		files
			? Object.values(files)
			: of
				? [name, ...of.of.map((it) => `${name}-${it}`)]
				: [name],
	),
);
/** What the tale of the man who wrote down what did not fit has (./darwin.py, ./darwin_seeds.py): each is to be as light. */
const whatDidNotFit = new Set(Object.keys({ ...darwin, ...darwinSeeds }));
/** What the tale of the machine that takes itself for a person has (./turing.py): each is to be as light. */
const takenForOne = new Set(Object.keys(turing));
/** What the tale of the ring with a cross in it has (./kaitai.py): each is to be as light. */
const translated = new Set(Object.keys(kaitai));
/** What the tale of the boy who played games has (./chess.py, ./pastimes.py): under 32,000 bytes each; its hall full of people may be more. */
const pastimes = new Set([
	"chessgame-opening",
	"chessgame-ending",
	"discdesk",
	"discbook",
	"pooltable",
	"paperpile",
]);
const fallingTogether = new Set([
	"skytower",
	"springdial",
	"standscale",
	"earthwindow",
	"orbitmount",
	"leakingcup",
	"dropcabin",
	"waterglobe",
	"childletter",
	"waterball",
	"liftwall",
	"stationwall",
	"homecoming",
]);
/** What whoever watches reads along by in the tale of the letters that nobody could read (./readings.py, ./sandgate.py): each is to stay under twenty thousand bytes. */
const readAlong = new Set([
	"alexring",
	"birthlines",
	"coveredrings",
	"handcandle",
	"sandgate",
	"soundboard",
]);
/** Of many small parts, of which each would take more to be told of than it is. */
const inParts = new Set([
	...readAlong,
	...bees,
	...fallingTogether,
	...drops,
	...elements,
	...syracuse,
	...throughAHole,
	...courage,
	...inAthens,
	...archerDoll,
	...goingRound,
	...lostSteam,
	...askedThem,
	...whatDidNotFit,
	...translated,
	...takenForOne,
	...pastimes,
	...fluffLine,
	"chessrows",
	...twoOunces,
	"bentground",
	"bowldial",
	"bridges-lines",
	"bridges-town",
	"bridges-walk",
	"brokenjar",
	"cabinwindow",
	"sitstone",
	"cairn",
	"chordtable",
	"coinmoon",
	"columncopy",
	"deskclock",
	"earthshadow",
	"fieldstone",
	"fiftieths",
	"footprints",
	"greatpendulum",
	"kingring",
	"mooneclipse",
	"moonreach",
	"moonrow",
	"namerings",
	"nametag",
	"obelisk",
	"packdonkey",
	"pendulum",
	"roadjars",
	"rosetta",
	"rustylock",
	"sandring",
	"sandroad",
	"sandtray",
	"southstar",
	"stonecopy",
	"suneclipse",
	"templewall",
	"twoeyes",
]);
/** What the tale of those who measured without going there has (./measuring.py): each is to be light. */
const measured = new Set([
	"bentground",
	"bowldial",
	"chordtable",
	"coinmoon",
	"earthshadow",
	"fiftieths",
	"mooneclipse",
	"moonreach",
	"moonrow",
	"southstar",
	"suneclipse",
	"twoeyes",
]);
/** What stands on the desk of an office is to be as light. */
const desk = new Set(["deskclock", "deskphone", "receiver"]);
/** What the tale of the dinosaur's thumb has (./dinosaur.py): each is to stay under twenty thousand bytes. */
const dinosaur = new Set([
	"fossiltooth",
	"iguanatooth",
	"iguanodon-nose",
	"iguanodon-kangaroo",
	"iguanodon-today",
	"goldenbones",
]);
/** Where a part is to a hundredth of a millimetre: the digits beyond that are but longer to write. */
const shortly = (document: Document, steps = 1) => {
	const short = (it: number) => Math.round(it * 1e5) / 1e5;
	for (const node of document.getRoot().listNodes()) {
		const [x, y, z] = node.getTranslation();
		const [a, b, c, d] = node.getRotation();
		const [wide, high, deep] = node.getScale();
		// Round the size of the whole part before dividing it into steps.
		const scale = (v: number) =>
			steps === 1 || !node.getMesh()
				? short(v)
				: Number((short(v) / steps).toPrecision(8));
		node
			.setTranslation([short(x), short(y), short(z)])
			.setRotation([short(a), short(b), short(c), short(d)])
			.setScale([scale(wide), scale(high), scale(deep)]);
	}
};

/** Keep the axis on its own node so vertex quantization can move the mesh origin freely. */
function animateFold(
	document: Document,
	{ at, most }: NonNullable<Model["fold"]>,
) {
	document.createExtension(SharedMeshopt);
	const root = document.getRoot();
	const scene = root.listScenes()[0]!;
	const lid = scene.listChildren().find((it) => it.getName() === "lid")!;
	const axis = document.createNode("hinge").setTranslation([...at]);
	scene.removeChild(lid).addChild(axis);
	axis.addChild(lid.setTranslation([0, 0, 0]));
	const buffer = root.listBuffers()[0]!;
	const times = document
		.createAccessor()
		.setType("SCALAR")
		.setArray(new Float32Array([0, 0.125, 0.25, 0.375, 0.5]))
		.setBuffer(buffer);
	const poses = [0, 0.15625, 0.5, 0.84375, 1].map((t) => [
		Math.sin((t * most) / 2),
		0,
		0,
		Math.cos((t * most) / 2),
	]);
	for (const name of ["Open", "Close"]) {
		const values = name === "Open" ? poses : poses.toReversed();
		const rotations = document
			.createAccessor()
			.setType("VEC4")
			.setArray(new Float32Array(values.flat()))
			.setBuffer(buffer);
		const sampler = document
			.createAnimationSampler()
			.setInput(times)
			.setOutput(rotations);
		const channel = document
			.createAnimationChannel()
			.setSampler(sampler)
			.setTargetNode(axis)
			.setTargetPath("rotation");
		document.createAnimation(name).addSampler(sampler).addChannel(channel);
	}
}

/**
 * Places as whole numbers from -`steps` to `steps`, and not as shares of 32,767: the numbers next to one another differ
 * by little, which takes half as many bytes. Whoever has the mesh is so much smaller.
 */
function counted(document: Document, steps: 1023 | 4095) {
	const root = document.getRoot();
	// (Two meshes that differ in their colours alone have the same places.)
	const all = new Set(
		root
			.listMeshes()
			.flatMap((mesh) => mesh.listPrimitives())
			.map((it) => it.getAttribute("POSITION")!),
	);
	for (const places of all)
		places
			.setArray(
				Int16Array.from(places.getArray()!, (v) =>
					Math.round((v / 32767) * steps),
				),
			)
			.setNormalized(false);
	// Keep the full 13-bit grid for the close-ups, including the spacing of the paint above the carving.
	if (steps === 4095) return shortly(document, steps);
	// (Where a part is to a millimetre, and its size, which is a share of a thousandth, to three figures.)
	const near = (v: number) => Math.round(v * 1e3) / 1e3;
	for (const node of root.listNodes()) {
		const [x, y, z] = node.getTranslation();
		const [a, b, c, d] = node.getRotation();
		const [wide, high, deep] = node.getScale();
		const share = (v: number) =>
			Number((node.getMesh() ? v / steps : v).toPrecision(3));
		node
			.setTranslation([near(x), near(y), near(z)])
			.setRotation([near(a), near(b), near(c), near(d)])
			.setScale([share(wide), share(high), share(deep)]);
	}
}

/** The same file without what its JSON says although it goes without saying: a third of a small file is that. */
function terse(bytes: Uint8Array) {
	const view = new DataView(bytes.buffer, bytes.byteOffset);
	const end = 20 + view.getUint32(12, true);
	const said = JSON.parse(new TextDecoder().decode(bytes.subarray(20, end)));
	for (const it of said.accessors) {
		if (!it.normalized) delete it.normalized;
		if (!it.byteOffset) delete it.byteOffset;
	}
	for (const it of said.meshes)
		for (const part of it.primitives) if (part.mode === 4) delete part.mode;
	const text = new TextEncoder().encode(JSON.stringify(said));
	const long = Math.ceil(text.length / 4) * 4;
	const out = new Uint8Array(20 + long + bytes.length - end).fill(0x20);
	out.set(bytes.subarray(0, 20));
	out.set(text, 20);
	out.set(bytes.subarray(end), 20 + long);
	const head = new DataView(out.buffer);
	head.setUint32(8, out.length, true);
	head.setUint32(12, long, true);
	return out;
}

async function packed(name: string) {
	const io = new NodeIO()
		.registerExtensions([
			EXTMeshoptCompression,
			EXTTextureWebP,
			KHRMeshQuantization,
		])
		.registerDependencies({
			"meshopt.decoder": MeshoptDecoder,
			"meshopt.encoder": MeshoptEncoder,
		});
	const document = await io.read(join(work, `${name}.glb`));
	document.setLogger({
		debug() {},
		info() {},
		warn: console.warn,
		error: console.error,
	});
	const { min, size } = sizeOf(document);
	const faults: string[] = [];
	const {
		size: most,
		fold,
		paints,
	} = (Object.entries(models) as [string, Model][]).find(
		([own]) => name === own || name.startsWith(`${own}-`),
	)![1];
	for (const [i, much] of size.entries())
		if (much > most[i]! + LOOSE)
			faults.push(`${much.toFixed(3)} along ${"xyz"[i]}, over ${most[i]}`);
	if (Math.abs(min[1]!) > LOOSE) faults.push(`its foot is at ${min[1]}`);
	if (fold) animateFold(document, fold);
	if (inParts.has(name)) document.createExtension(SharedMeshopt);
	// (Only what is painted from a picture needs to have a place on one.)
	const { pictures } = liveryOf();
	if (paints)
		for (const mesh of document.getRoot().listMeshes())
			for (const it of mesh.listPrimitives())
				if (!Object.hasOwn(pictures, it.getMaterial()!.getName()))
					it.setAttribute("TEXCOORD_0", null);
	const phone = Object.hasOwn(telephoneFaces, name);
	const limit = phone
		? 10_000
		: // (All that it does it does with one file.)
			name === "fluffbot"
			? 30_000
			: pastimes.has(name)
				? 32_000
				: name.startsWith("bridges-") ||
					  bees.has(name) ||
					  fallingTogether.has(name) ||
					  drops.has(name) ||
					  elements.has(name) ||
					  syracuse.has(name) ||
					  throughAHole.has(name) ||
					  courage.has(name) ||
					  archerDoll.has(name) ||
					  goingRound.has(name) ||
					  lostSteam.has(name) ||
					  askedThem.has(name) ||
					  whatDidNotFit.has(name) ||
					  fluffLine.has(name) ||
					  translated.has(name) ||
					  takenForOne.has(name) ||
					  twoOunces.has(name) ||
					  measured.has(name) ||
					  desk.has(name) ||
					  dinosaur.has(name) ||
					  readAlong.has(name)
					? closeUps.has(name)
						? 100_000
						: mechanisms.has(name)
							? 50_000
							: 20_000
					: MOST;
	await document.transform(weld(), prune({ keepAttributes: true }));
	await thinned(name, document);
	await document.transform(
		prune({ keepAttributes: true }),
		textureCompress({
			encoder: sharp,
			targetFormat: "webp",
			quality: fold ? 40 : phone ? 46 : 72,
			...((name === "rosetta" || name === "stonecopy") && { lossless: true }),
			...(name === "first-iphone" && {
				resize: [144, 243] as [number, number],
			}),
			...(fold && { resize: [72, 243] as [number, number] }),
			...(name === "smartphone" && { resize: [138, 336] as [number, number] }),
		}),
		meshopt({
			encoder: MeshoptEncoder,
			level: "high",
			// (Its parts are plain, and each is told its places within itself: a millimetre is near enough.)
			quantizePosition:
				fluffLine.has(name) || whatDidNotFit.has(name) ? 11 : 13,
		}),
	);
	const steps =
		whatDidNotFit.has(name) || crowded.has(name)
			? 1023
			: closeUps.has(name) || mechanisms.has(name)
				? 4095
				: 0;
	if (steps) counted(document, steps);
	else if (inParts.has(name)) shortly(document);
	const written = await io.writeBinary(document);
	const bytes = steps ? terse(written) : written;
	if (bytes.length > limit) faults.push(`${bytes.length} bytes, over ${limit}`);
	const { issues } = await validateBytes(bytes);
	for (const { severity, code, pointer } of issues.messages)
		if (severity === 0) faults.push(`${code} at ${pointer}`);
	const triangles = document
		.getRoot()
		.listMeshes()
		.flatMap((mesh) => mesh.listPrimitives())
		.reduce((sum, it) => sum + it.getIndices()!.getCount() / 3, 0);
	return { bytes, faults, triangles, size };
}

mkdirSync(work, { recursive: true });
const asked = process.argv.slice(2);
for (const name of asked)
	if (!(fileNames as string[]).includes(name))
		throw new Error(
			`no such model: ${name}; there are ${fileNames.join(", ")}`,
		);
const names = asked.length ? asked : fileNames;
const prepares: typeof pictures = { ...pictures, sheepdog, moonreach };
await MeshoptEncoder.ready;
await Promise.all(
	[...new Set(names.map((name) => prepares[name]))].map((it) => it?.(work)),
);
await buildProps(join(import.meta.dir, "build.py"), work, ...names);
let bad = false;
for (const name of names) {
	const { bytes, faults, triangles, size } = await packed(name);
	console.log(
		`${name}: ${bytes.length} bytes, ${triangles} triangles, ${size.map((it) => it.toFixed(3)).join(" × ")} m`,
	);
	if (!keep(name, bytes, faults, { assets, aside: join(work, "faulty") })) {
		bad = true;
		continue;
	}
	copyFileSync(
		join(work, `${name}.blend`),
		join(import.meta.dir, `${name}.blend`),
	);
}
if (bad) process.exit(1);
