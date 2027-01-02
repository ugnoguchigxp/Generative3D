/**
 * Stands of any one species for a scene that three.js lights, dressed for a time of the year. The scene owns the meshes.
 * (What the walks draw follows the season by itself, with shaders of its own: ./kit.ts.)
 */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DataTexture,
	DoubleSide,
	Group,
	InstancedMesh,
	LinearFilter,
	LinearMipmapLinearFilter,
	Matrix4,
	MeshLambertMaterial,
	Quaternion,
	SRGBColorSpace,
	Vector3,
} from "three";
import * as broad from "./broadleaves";
import { seated } from "./cards";
import * as conifers from "./conifers";
import type { Rgb, Species } from "./kinds";
import type { MipLevel } from "./mipmaps";
import { growTree } from "./orders";
import { picturesOf, SHEET, sheetsOf } from "./pictures";
import { paintSpray } from "./sprays";
import { surface } from "./street";

const { birch, cherry, forest, ginkgo, keyaki, maple, oak, roadsideCherry } =
	broad;
const { cedar, hinoki, larch, pine, redPine } = conifers;
const species = {
	birch,
	cherry,
	forest,
	ginkgo,
	keyaki,
	maple,
	oak,
	roadsideCherry,
	cedar,
	hinoki,
	larch,
	pine,
	redPine,
} satisfies Record<string, Species>;
export type GroveKind = keyof typeof species;
/** In flower, in new or full leaf, in autumn colours, or bare. */
export type Dress = "flower" | "fresh" | "leaf" | "turned" | "bare";
export type Stand = {
	x: number;
	z: number;
	y?: number;
	/** As many metres high. */
	high: number;
	turn: number;
};

/** The picture of a spray in one colour: its light and shade in rgb, what is leaf or twig in the alpha. */
function sprayMap(kind: Species, isInFlower: boolean) {
	const map = new DataTexture();
	map.minFilter = LinearMipmapLinearFilter;
	map.magFilter = LinearFilter;
	map.anisotropy = 4;
	return {
		map,
		// (Only when it is drawn: whoever wants the shapes alone needs no canvas.)
		paint() {
			if (map.mipmaps?.length) return;
			const levels = paintSpray(kind.seed, {
				picture: isInFlower && kind.flowers ? kind.flowers : kind.spray,
				room: seated(kind.foliage),
			});
			for (const { data } of levels)
				for (let i = 0; i < data.length; i += 4) {
					const light = data[i]! / 255;
					data[i + 3] = Math.max(data[i + 3]!, data[i + 2]!);
					const tone = Math.round(255 * (0.4 + 0.6 * light));
					data[i] = data[i + 1] = data[i + 2] = tone;
				}
			map.image = levels[0]!;
			map.mipmaps = levels;
			map.needsUpdate = true;
		},
	};
}

const rgb = (c: Rgb) => new Color().setRGB(...c, SRGBColorSpace);
const differs = (i: number) => 0.9 + 0.2 * ((i * 0.618) % 1);
function tonesOf({ look }: Species, dress: Dress): readonly Rgb[] {
	if (dress === "flower") return [look.flower ?? look.leaf];
	if (dress === "turned") return look.turn ?? [look.leaf];
	return [dress === "fresh" ? look.fresh : look.leaf];
}
/** How high, wide and deep the `i`th tree is beside the grown one, for one `high` metres high. */
const sizeOf = (high: number, turn: number, height: number) => {
	const s = high / height;
	const w = s * (0.92 + 0.12 * Math.sin(turn * 3.7));
	return [w, s, w] as const;
};

/** One thing that is drawn of a tree wherever one stands, and what its `i`th is tinted with. */
export type TreePart = {
	geometry: BufferGeometry;
	material: MeshLambertMaterial;
	tint(i: number): Color;
	/** Before the first time it is drawn: then only is a canvas needed. */
	paint?: () => void;
};

/**
 * One tree of a kind as its parts, for whoever puts them in place. `whole` is the tree itself, and `afar` its pictures: a
 * three-hundredth of the triangles, good from some 40 m on.
 */
export function groveTree(
	kind: GroveKind,
	{ dress = "leaf", light = true }: { dress?: Dress; light?: boolean } = {},
) {
	const own: Species = species[kind];
	const tree = growTree(own);
	const build = light ? tree.light : tree.full;
	const { look } = own;
	const tones = tonesOf(own, dress);
	const whole: TreePart[] = [
		{
			geometry: surface(build.bark),
			material: new MeshLambertMaterial({ vertexColors: true }),
			tint: (i) => rgb(look.bark.pale).multiplyScalar(differs(i)),
		},
	];
	const spray = sprayMap(own, dress === "flower");
	const glow = dress === "flower" ? 0.22 : 0.15;
	if (dress !== "bare")
		whole.push({
			geometry: surface(build.foliage),
			material: new MeshLambertMaterial({
				map: spray.map,
				vertexColors: true,
				side: DoubleSide,
				alphaTest: 0.36,
				// (Petals and leaves let some of the light through.)
				emissive: rgb(tones[0]!),
				emissiveIntensity: glow,
				emissiveMap: spray.map,
			}),
			tint: (i) =>
				rgb(tones[i % tones.length]!).multiplyScalar(1.3 * differs(i)),
			paint: spray.paint,
		});
	return {
		height: tree.height,
		size: (high: number, turn: number) => sizeOf(high, turn, tree.height),
		whole,
		/** Made only where it is asked for. */
		afar(): TreePart {
			const sheets = sheetsOf(tree);
			const geometry = new BufferGeometry();
			for (const name of ["position", "normal", "uv"] as const)
				geometry.setAttribute(
					name,
					new BufferAttribute(sheets[name], name === "uv" ? 2 : 3),
				);
			geometry.setIndex(new BufferAttribute(sheets.index, 1));
			const map = new DataTexture(null, ...SHEET);
			map.colorSpace = SRGBColorSpace;
			map.minFilter = LinearMipmapLinearFilter;
			map.magFilter = LinearFilter;
			map.generateMipmaps = true;
			map.anisotropy = 4;
			const middle = tones[Math.floor(tones.length / 2)]!;
			const linear = (c: Rgb, by: number) =>
				rgb(c).multiplyScalar(by).toArray() as [number, number, number];
			return {
				geometry,
				material: new MeshLambertMaterial({
					map,
					alphaTest: 0.34,
					emissive: new Color(0xffffff),
					emissiveIntensity: glow,
					emissiveMap: map,
				}),
				tint: (i) => new Color().setScalar(differs(i)),
				paint() {
					if (map.image.data) return;
					if (dress !== "bare") spray.paint();
					map.image = picturesOf(
						tree,
						// (Less than the tree's own 1.3 and 1: its leaves look every way, and the sheets all look up to the light.)
						{ leaf: linear(middle, 0.84), bark: linear(look.bark.pale, 0.7) },
						// (Of a quarter of its size: about as fine as the pictures are.)
						(spray.map.mipmaps as MipLevel[] | undefined)?.[2],
					);
					map.needsUpdate = true;
				},
			};
		},
	};
}

/** `light` trees have a quarter of the bark: for all but those the lens stands under. */
export function grove(
	kind: GroveKind,
	stands: readonly Stand[],
	{ dress = "leaf", light = true }: { dress?: Dress; light?: boolean } = {},
) {
	const root = new Group();
	if (!stands.length) return root;
	const { whole, size } = groveTree(kind, { dress, light });
	const place = new Matrix4();
	for (const { geometry, material, tint, paint } of whole) {
		const mesh = new InstancedMesh(geometry, material, stands.length);
		for (const [i, { x, z, y = 0, high, turn }] of stands.entries()) {
			place.compose(
				new Vector3(x, y, z),
				new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn),
				new Vector3(...size(high, turn)),
			);
			mesh.setMatrixAt(i, place);
			mesh.setColorAt(i, tint(i));
		}
		mesh.castShadow = mesh.receiveShadow = true;
		if (paint) mesh.onBeforeRender = mesh.onBeforeShadow = paint;
		root.add(mesh);
	}
	return root;
}
