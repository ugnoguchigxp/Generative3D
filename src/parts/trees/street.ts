/** Stationary trees for streets or courtyards lit by three.js. The scene owns the returned meshes. */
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
	Vector3,
} from "three";
import { coconut } from "../archipelago/palms";
import { oak } from "./broadleaves";
import { seated } from "./cards";
import type { Species } from "./kinds";
import type { Surface } from "./mesh";
import { growTree } from "./orders";
import { paintSpray } from "./sprays";

/** Spreading, evergreen canopy with a high first fork and pointed, drooping sprays. */
const shade: Species = {
	...oak,
	seed: 127,
	habit: {
		...oak.habit,
		height: 11,
		girth: 0.023,
		crown: {
			base: 0.32,
			wide: 0.46,
			outline: [0.54, 0.94, 1, 0.87, 0.65, 0.22],
			skin: 0.68,
		},
		leader: { until: 0.49, forks: 4, spread: 39, wander: 0.105 },
	},
	foliage: { ...oak.foliage, hang: 0.38, droop: 0.23, crossed: true },
	spray: {
		leaves: 530,
		leaf: [0.095, 0.166],
		wide: 0.37,
		shape: "ovate",
		stalk: [0.005, 0.012],
		far: { cover: 0.43, light: 0.62 },
	},
	year: {},
};
export type Planting = {
	kind: "shade" | "coconut";
	x: number;
	z: number;
	y?: number;
	height: number;
	turn: number;
};
export function surface(s: Surface) {
	const geometry = new BufferGeometry();
	for (const k of ["position", "normal", "uv"] as const)
		geometry.setAttribute(k, new BufferAttribute(s[k], k === "uv" ? 2 : 3));
	const colour = new Float32Array(s.position.length);
	for (let i = 0; i < colour.length / 3; i++)
		colour.fill(0.37 + 0.63 * s.part[i * 4 + 2]!, i * 3, i * 3 + 3);
	geometry.setAttribute("color", new BufferAttribute(colour, 3));
	geometry.setIndex(new BufferAttribute(s.index, 1));
	return geometry;
}
function sprays() {
	const map = new DataTexture();
	map.minFilter = LinearMipmapLinearFilter;
	map.magFilter = LinearFilter;
	map.anisotropy = 4;
	// Generate only when drawing; geometry-only callers need no OffscreenCanvas.
	function paint() {
		if (map.mipmaps?.length) return;
		const levels = paintSpray(shade.seed, {
			picture: shade.spray,
			room: seated(shade.foliage),
		});
		for (const { data } of levels)
			for (let i = 0; i < data.length; i += 4) {
				const l = data[i]! / 255;
				data[i + 3] = Math.max(data[i + 3]!, data[i + 2]!);
				data[i] = Math.round(41 + 200 * l);
				data[i + 1] = Math.round(88 + 159 * l);
				data[i + 2] = Math.round(46 + 138 * l);
			}
		map.image = levels[0]!;
		map.mipmaps = levels;
		map.needsUpdate = true;
	}
	return { map, paint };
}
/** The island palm's ribs and split blades, with the crown raised to the end of a leaning trunk. */
function palmGeometry() {
	const { corners, triangles } = coconut();
	const positions: number[] = [],
		colours: number[] = [],
		normals: number[] = [];
	for (let i = 0; i < corners.length; i += 8) {
		const leaf = corners[i + 3]!,
			t = leaf ? 1 : corners[i + 1]!;
		positions.push(
			corners[i]! + 0.86 * t * t,
			leaf ? 9 + corners[i + 1]! : 9 * t,
			corners[i + 2]!,
		);
		const tint = leaf
			? new Color(0x847542).lerp(new Color(0x678344), corners[i + 7]!)
			: new Color(0x89715a);
		colours.push(...tint.toArray());
		normals.push(corners[i + 4]!, corners[i + 5]!, corners[i + 6]!);
	}
	const geometry = new BufferGeometry();
	for (const [name, data] of Object.entries({
		position: positions,
		normal: normals,
		color: colours,
	}))
		geometry.setAttribute(name, new BufferAttribute(new Float32Array(data), 3));
	geometry.setIndex(new BufferAttribute(triangles, 1));
	return geometry;
}
export function streetTrees(trees: readonly Planting[]) {
	const group = new Group();
	for (const kind of ["shade", "coconut"] as const) {
		const plants = trees.filter((t) => t.kind === kind);
		if (!plants.length) continue;
		function stand(
			geo: BufferGeometry,
			material: MeshLambertMaterial,
			height: number,
		) {
			const mesh = new InstancedMesh(geo, material, plants.length);
			mesh.name = kind;
			for (const [i, t] of plants.entries()) {
				const s = t.height / height,
					w = s * (0.91 + 0.13 * Math.sin(t.turn));
				mesh.setMatrixAt(
					i,
					new Matrix4()
						.makeRotationY(t.turn)
						.scale(new Vector3(w, s, w))
						.setPosition(t.x, t.y ?? 0, t.z),
				);
				mesh.setColorAt(
					i,
					new Color(0xffffff).multiplyScalar(
						0.97 + 0.12 * Math.cos(t.turn * 2),
					),
				);
			}
			mesh.castShadow = mesh.receiveShadow = true;
			group.add(mesh);
			return mesh;
		}
		if (kind === "coconut") {
			stand(
				palmGeometry(),
				new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
				9,
			);
			continue;
		}
		const tree = growTree(shade);
		stand(
			surface(tree.full.bark),
			new MeshLambertMaterial({ color: 0x795a43, vertexColors: true }),
			tree.height,
		);
		const { map, paint } = sprays();
		const crown = stand(
			surface(tree.full.foliage),
			new MeshLambertMaterial({
				map,
				color: 0x829548,
				vertexColors: true,
				side: DoubleSide,
				alphaTest: 0.37,
			}),
			tree.height,
		);
		crown.onBeforeRender = crown.onBeforeShadow = paint;
	}
	return group;
}
