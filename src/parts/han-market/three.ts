import {
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	Color,
	DataTexture,
	DoubleSide,
	Group,
	InstancedMesh,
	LinearFilter,
	LinearMipmapLinearFilter,
	Matrix4,
	MeshStandardMaterial,
	Vector3,
} from "three";
import {
	rampartShape,
	rampartSection,
	type Plan as Rampart,
} from "../../algorithms/grounds/rampart";
import { capitalHouse, district } from "../../algorithms/grounds/capitals/site";
import { east, type Capital } from "../../algorithms/grounds/capitals";
import { buildings, hanHouse } from "../../algorithms/grounds/han-market/site";
import type { Market } from "../../algorithms/grounds/han-market";
import type { Fitting } from "../../algorithms/grounds/han-market/kit";
import { atFront, builtGeometry } from "../grounds/shape";
import { fetchProps, distances, type PropShapes } from "../models/read";
import { growTree, layers, pictureOn } from "../trees/orders";
import { ginkgo } from "../trees/broadleaves";
import { species } from "../trees/species";
import { paintSpray } from "../trees/sprays";
import type { Surface } from "../trees/mesh";
import { varying, surface, bump, glaze } from "./glsl";

const files = {
	tile: new URL("./assets/tile.glb?no-inline", import.meta.url),
	drum: new URL("./assets/drum.glb?no-inline", import.meta.url),
	jar: new URL("./assets/jar.glb?no-inline", import.meta.url),
	ewer: new URL("./assets/ewer.glb?no-inline", import.meta.url),
};
type Name = Fitting["name"];
type Stock = PropShapes<Name>;
export const marketModels = () => fetchProps(files);
function writing(capitals: boolean) {
	const sheet = document.createElement("canvas");
	sheet.width = 8 * 384;
	sheet.height = 384;
	const g = sheet.getContext("2d")!;
	g.fillStyle = "black";
	g.fillRect(0, 0, sheet.width, sheet.height);
	g.fillStyle = g.strokeStyle = "white";
	g.lineWidth = 4;
	g.textAlign = "center";
	g.textBaseline = "middle";
	for (const [i, text] of [
		"酒",
		"米",
		"帛",
		"陶",
		capitals ? "門寶聚" : "門市西",
		capitals ? "樓雲望" : "門市東",
		capitals ? "殿雲瑞" : "門城東",
		capitals ? "門城南" : "門城北",
	].entries()) {
		const x = i * 384;
		for (const s of [11, 23]) g.strokeRect(x + s, s, 384 - 2 * s, 384 - 2 * s);
		if (i > 3) {
			g.save();
			g.translate(x + 192, 194);
			g.scale(0.224, 1);
			g.font = 'bold 273px "Kaiti SC","Hiragino Mincho ProN",serif';
			for (let j = 0; j < 3; j++) g.fillText(text[j]!, 415 * (j - 1), 0);
			g.restore();
		} else {
			g.font = 'bold 274px "Kaiti SC","Hiragino Mincho ProN",serif';
			g.fillText(text, x + 192, 195);
		}
	}
	return new CanvasTexture(sheet);
}
function finishes(capitals: boolean) {
	// Half-width, city boundary and repeating ground length (zero inside a fixed town).
	const street = new Vector3();
	const signs = { value: true };
	let atlas: CanvasTexture | undefined;
	const material = new MeshStandardMaterial({
		roughness: 0.89,
		side: DoubleSide,
	});
	material.onBeforeCompile = (s) => {
		atlas ??= writing(capitals);
		s.uniforms.lettering = { value: atlas };
		s.uniforms.signs = signs;
		s.uniforms.street = { value: street };
		s.vertexShader =
			`uniform vec3 street;attribute vec3 aTint,aLook;attribute vec2 aGrain;${varying}\n` +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				`
 #include <begin_vertex>
 // Keep the pattern attached to the frontage when a stage or a street is recentered.
 vSite=(instanceMatrix*vec4(position,1.)).xyz;
 if(street.z>0.) vSite.z-=floor(instanceMatrix[3].z/street.z+.5)*street.z;
 vType=aLook;vBase=aTint;vWood=aGrain;
 `,
			);
		s.fragmentShader =
			surface +
			s.fragmentShader
				.replace(
					"#include <color_fragment>",
					"float raised,water;diffuseColor.rgb*=shade(raised,water);",
				)
				.replace("#include <normal_fragment_maps>", bump)
				.replace(
					"#include <roughnessmap_fragment>",
					"#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.29,water);",
				)
				.replace(
					"#include <opaque_fragment>",
					`
                    if(water>0.){
                       float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
                       outgoingLight+=water*(rim+.019)*vec3(.52,.585,.68);
                    }
                    #include <opaque_fragment>
                `,
				);
	};
	const ceramic = new MeshStandardMaterial({ roughness: 0.43 });
	ceramic.onBeforeCompile = (s) => {
		s.vertexShader =
			"attribute vec3 aPaint; varying vec3 vOriginal,vPaint;\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvOriginal=position;vPaint=aPaint;",
			);
		s.fragmentShader =
			glaze +
			s.fragmentShader
				.replace(
					"#include <color_fragment>",
					"#include <color_fragment>\nfloat raised;diffuseColor.rgb*=glazeAt(raised);",
				)
				.replace("#include <normal_fragment_maps>", bump);
	};
	return {
		material,
		ceramic,
		street,
		signs,
		dispose() {
			atlas?.dispose();
			material.dispose();
			ceramic.dispose();
		},
	};
}
function batch(
	parent: Group,
	g: BufferGeometry,
	m: MeshStandardMaterial,
	positions: Matrix4[],
	name: string,
) {
	const mesh = new InstancedMesh(g, m, positions.length);
	positions.forEach((mat, i) => mesh.setMatrixAt(i, mat));
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.name = name;
	parent.add(mesh);
	return mesh;
}
function foliage() {
	const tree = growTree(ginkgo);
	const tile = layers[species.findIndex((s) => s.kind === ginkgo.kind)]![0];
	const alpha = new DataTexture();
	alpha.minFilter = LinearMipmapLinearFilter;
	alpha.magFilter = LinearFilter;
	function mask() {
		if (alpha.mipmaps?.length) return;
		const levels = paintSpray(tile, pictureOn(tile));
		for (const { data } of levels)
			for (let j = 0; j < data.length; j += 4) {
				const shade = 61 + data[j]! * 0.76;
				data[j + 3] = Math.max(data[j + 3]!, data[j + 2]!);
				data[j] = data[j + 1] = data[j + 2] = shade;
			}
		alpha.mipmaps = levels;
		alpha.image = levels[0]!;
		alpha.needsUpdate = true;
	}
	function geo(part: Surface) {
		const g = new BufferGeometry();
		for (const attr of ["position", "normal", "uv"] as const)
			g.setAttribute(
				attr,
				new BufferAttribute(part[attr], attr === "uv" ? 2 : 3),
			);
		g.setIndex(new BufferAttribute(part.index, 1));
		return g;
	}
	const trunk = geo(tree.light.bark),
		leaves = geo(tree.light.foliage);
	const branch = new MeshStandardMaterial({ color: 0x68503b }),
		leaf = new MeshStandardMaterial({
			color: 0x849947,
			side: DoubleSide,
			alphaTest: 0.42,
			map: alpha,
		});
	return {
		add(
			parent: Group,
			spots: ReturnType<typeof buildings>["trees"],
			street: boolean,
		) {
			const variation = (j: number) => (street ? spots[j]!.height * 147.18 : j);
			const transforms = spots.map(({ height, x, z }, j) => {
				const scale = height / tree.height;
				return new Matrix4()
					.makeRotationY(variation(j) * 2.48)
					.scale(new Vector3(scale, scale, scale))
					.setPosition(x, -0.026, z);
			});
			batch(parent, trunk, branch, transforms, "trunks");
			const crowns = batch(parent, leaves, leaf, transforms, "leaves");
			crowns.onBeforeShadow = crowns.onBeforeRender = mask;
			spots.forEach((_, i) =>
				crowns.setColorAt(
					i,
					new Color().setRGB(
						0.91 + 0.2 * Math.sin(variation(i)),
						0.9 + 0.128 * Math.cos(variation(i)),
						0.85,
					),
				),
			);
		},
		dispose() {
			for (const r of [alpha, trunk, leaves, branch, leaf]) r.dispose();
		},
	};
}
type Item = { at: Vector3; matrix: Matrix4 };
function repeated(
	parent: Group,
	stock: Stock,
	mat: MeshStandardMaterial,
	items: Record<Name, Item[]>,
) {
	const levels = (Object.keys(items) as Name[]).map((name) => {
		const entries = items[name];
		if (!entries.length) return () => {};
		const meshes = distances.map((d) =>
			batch(
				parent,
				stock[name][d],
				mat,
				entries.map((e) => e.matrix),
				name + "/" + d,
			),
		);
		const ranges = new Int8Array(entries.length).fill(-1);
		function select(eye: Vector3, coarse: boolean) {
			let dirty = false;
			entries.forEach(({ at }, i) => {
				const dist = at.distanceToSquared(eye);
				const n = coarse
					? 2
					: dist < (name === "drum" ? 18 : 7) ** 2
						? 0
						: dist < 24 ** 2
							? 1
							: 2;
				if (n !== ranges[i]) {
					ranges[i] = n;
					dirty = true;
				}
			});
			if (!dirty) return;
			for (const mesh of meshes) mesh.count = 0;
			entries.forEach(({ matrix }, i) => {
				const m = meshes[ranges[i]!]!;
				m.setMatrixAt(m.count++, matrix);
			});
			for (const m of meshes) {
				m.visible = m.count > 0;
				m.instanceMatrix.needsUpdate = true;
				if (m.visible) m.computeBoundingSphere();
			}
		}
		return select;
	});
	return (eye: Vector3, coarse: boolean) => {
		for (const select of levels) select(eye, coarse);
	};
}
/** When stock is supplied the caller retains ownership of all three levels. */
export function createHanMarket(plan: Market, supplied?: Stock) {
	return buildTown(plan, buildings, (p) => p.X, false, supplied);
}
type District = ReturnType<typeof buildings> & {
	h: number;
	blockLength: number;
};
export function createCapital(plan: Capital | District, supplied?: Stock) {
	return buildTown(
		plan,
		(p) => ("all" in p ? p : district(p)),
		() => east,
		true,
		supplied,
	);
}

export function createCapitalHouse(
	layout: Parameters<typeof capitalHouse>[0],
	index: number,
	supplied?: Stock,
) {
	return detached(capitalHouse(layout, index), true, supplied);
}

export function createHanHouse(
	plan: Market,
	at?: Parameters<typeof hanHouse>[1],
	supplied?: Stock,
) {
	return detached(hanHouse(plan, at), false, supplied);
}

/** Keep a whole wall on its site, or put the foot of one closed-off section at the origin. */
export function createRampart(
	plan: Rampart,
	index?: number,
	detail = 2,
	supplied?: Stock,
) {
	const parts =
		index === undefined
			? rampartShape(plan, detail)
			: [rampartSection(plan, index, detail)];
	const front =
		index === undefined ? { x: 0, y: 0, z: 0, turn: 0 } : parts[0]!.front;
	const all = parts.map((part, i) => ({
		key: "rampart/" + i,
		x: 0,
		z: 0,
		turn: 0,
		build: () => part,
	}));
	return detached(
		{ front, all, trees: [] },
		plan.options.style !== "han",
		supplied,
	);
}

async function detached(
	house: ReturnType<typeof hanHouse>,
	capitals: boolean,
	supplied?: Stock,
) {
	const part = await buildTown(
		{ h: 0 },
		() => house,
		() => 0,
		capitals,
		supplied,
	);
	const group = atFront(part.group, house.front);
	const local = new Vector3();
	// Show nearby fittings unless the caller selects a distance.
	part.view(local.set(house.front.x, house.front.y + 1.6, house.front.z));
	return {
		group,
		view(eye: Vector3, coarse = false, signs = true) {
			part.view(part.group.worldToLocal(local.copy(eye)), coarse, signs);
		},
		dispose() {
			group.removeFromParent();
			part.dispose();
		},
	};
}

async function buildTown<T extends { h: number; blockLength?: number }>(
	plan: T,
	layout: (p: T) => ReturnType<typeof buildings>,
	extent: (p: T) => number,
	capitals: boolean,
	supplied?: Stock,
) {
	const stock = supplied ?? (await marketModels());
	const group = new Group(),
		finish = finishes(capitals);
	let trees: ReturnType<typeof foliage> | undefined;
	type Cached = { props: Fitting[]; geometry: BufferGeometry };
	const cache = new Map<string, Cached>();
	let refresh: (eye: Vector3, coarse: boolean) => void;
	function clear() {
		for (const child of group.children)
			if (child instanceof InstancedMesh) child.dispose();
		group.clear();
	}
	function update(p: T) {
		clear();
		finish.street.set(p.h, extent(p), p.blockLength ?? 0);
		const { all, trees: spots } = layout(p);
		const batches = new Map<string, Matrix4[]>();
		const items: Record<Name, Item[]> = {
			jar: [],
			ewer: [],
			tile: [],
			drum: [],
		};
		for (const { key, build, x, z, turn } of all) {
			let data = cache.get(key);
			if (!data) {
				const { shape, props } = build();
				const geometry = builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]);
				data = { geometry, props };
				cache.set(key, data);
			}
			const m = new Matrix4().makeRotationY(turn).setPosition(x, 0, z);
			const ms = batches.get(key) ?? [];
			ms.push(m);
			batches.set(key, ms);
			for (const f of data.props) {
				const matrix = new Matrix4()
					.makeRotationY(f.turn)
					.setPosition(...f.at)
					.premultiply(m);
				items[f.name].push({
					matrix,
					at: new Vector3().setFromMatrixPosition(matrix),
				});
			}
		}
		for (const [key, { geometry }] of cache) {
			const spots = batches.get(key);
			if (spots) {
				batch(group, geometry, finish.material, spots, key);
			} else {
				geometry.dispose();
				cache.delete(key);
			}
		}
		if (spots.length)
			(trees ??= foliage()).add(group, spots, finish.street.z > 0);
		refresh = repeated(group, stock, finish.ceramic, items);
		refresh(new Vector3(-extent(p), 1.6, 0), false);
	}
	update(plan);
	return {
		group,
		update,
		view(eye: Vector3, coarse = false, signs = true) {
			finish.signs.value = signs;
			refresh(eye, coarse);
		},
		dispose() {
			group.removeFromParent();
			clear();
			for (const data of cache.values()) data.geometry.dispose();
			cache.clear();
			trees?.dispose();
			finish.dispose();
			if (!supplied)
				for (const set of Object.values(stock))
					for (const d of distances) set[d].dispose();
		},
	};
}
