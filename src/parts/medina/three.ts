/** An old town in three.js, in whatever lights the scene has. */
import {
	Color,
	DoubleSide,
	FrontSide,
	Group,
	InstancedMesh,
	LOD,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	Object3D,
	Vector3,
	type Side,
} from "three";
import {
	medinaHouse,
	raised,
	type Fitting,
	type FittingName,
	type Medina,
	type Yard,
} from "../../algorithms/medina";
import { atFront, builtGeometry } from "../grounds/shape";
import { landmarkMaterial } from "../landmarks/three";
import { distances, fetchProps, type PropShapes } from "../models/read";
import {
	fittingColour,
	fittingFragment,
	fittingGlow,
	fittingPlaced,
	fittingRelief,
	fittingVertex,
} from "./glsl";
import { createPlants } from "./plants";

const files: Record<FittingName, URL> = {
	alem: new URL("./assets/alem.glb?no-inline", import.meta.url),
	basket: new URL("./assets/basket.glb?no-inline", import.meta.url),
	bins: new URL("./assets/bins.glb?no-inline", import.meta.url),
	bolts: new URL("./assets/bolts.glb?no-inline", import.meta.url),
	bowls: new URL("./assets/bowls.glb?no-inline", import.meta.url),
	crock: new URL("./assets/crock.glb?no-inline", import.meta.url),
	herb: new URL("./assets/herb.glb?no-inline", import.meta.url),
	pots: new URL("./assets/pots.glb?no-inline", import.meta.url),
	rug: new URL("./assets/rug.glb?no-inline", import.meta.url),
	scales: new URL("./assets/scales.glb?no-inline", import.meta.url),
	stool: new URL("./assets/stool.glb?no-inline", import.meta.url),
	tray: new URL("./assets/tray.glb?no-inline", import.meta.url),
	copper: new URL("./assets/copper.glb?no-inline", import.meta.url),
	gate: new URL("./assets/gate.glb?no-inline", import.meta.url),
	jar: new URL("./assets/jar.glb?no-inline", import.meta.url),
	lantern: new URL("./assets/lantern.glb?no-inline", import.meta.url),
	palm: new URL("./assets/palm.glb?no-inline", import.meta.url),
	roshan: new URL("./assets/roshan.glb?no-inline", import.meta.url),
	rugs: new URL("./assets/rugs.glb?no-inline", import.meta.url),
	spice: new URL("./assets/spice.glb?no-inline", import.meta.url),
	takhrim: new URL("./assets/takhrim.glb?no-inline", import.meta.url),
};
export type MedinaModels = PropShapes<FittingName>;
export const loadMedinaModels = () => fetchProps(files);

/** From how far off each is drawn plainer, and then plainest. */
const reach: Record<FittingName, readonly [number, number]> = {
	roshan: [17, 38],
	takhrim: [13, 27],
	gate: [12, 26],
	alem: [18, 40],
	lantern: [15, 34],
	jar: [15, 34],
	spice: [15, 34],
	rugs: [15, 34],
	copper: [15, 34],
	palm: [30, 75],
	basket: [9, 21],
	bins: [14, 30],
	bolts: [9, 21],
	bowls: [9, 21],
	crock: [9, 21],
	herb: [13, 28],
	pots: [9, 21],
	rug: [16, 40],
	scales: [9, 21],
	stool: [9, 21],
	tray: [14, 32],
};
/** Metres to a side of the squares whose things change together. */
const CELL = 14;

function fittingMaterial(night: { value: number }, side: Side) {
	const material = new MeshStandardMaterial({ roughness: 0.82, side });
	material.onBeforeCompile = (shader) => {
		shader.uniforms.uNight = night;
		shader.vertexShader =
			fittingVertex +
			shader.vertexShader.replace("#include <begin_vertex>", fittingPlaced);
		shader.fragmentShader = shader.fragmentShader
			.replace("#include <common>", `#include <common>\n${fittingFragment}`)
			.replace("#include <color_fragment>", fittingColour)
			.replace("#include <normal_fragment_maps>", fittingRelief)
			.replace(
				"#include <roughnessmap_fragment>",
				"float roughnessFactor = mix(roughness, 0.34, shine_);",
			)
			.replace("#include <emissivemap_fragment>", fittingGlow);
	};
	return material;
}

/** What is built and put up for one plan; the materials and the models are shared by all of them. */
function assembled(
	sections: Iterable<[string, Yard]>,
	stock: Partial<MedinaModels>,
	wall: MeshStandardMaterial,
	fitted: MeshStandardMaterial,
	leafy: MeshStandardMaterial,
	plants: ReturnType<typeof createPlants>,
) {
	const group = new Group();
	group.name = "medina";
	const trees: Yard["trees"] = [];
	const things: Fitting[] = [];
	for (const [name, { shape, fittings, trees: own }] of sections) {
		trees.push(...own);
		things.push(...fittings);
		if (!shape.index.length) continue;
		const mesh = new Mesh(
			builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]),
			wall,
		);
		mesh.name = name;
		mesh.castShadow = name !== "land";
		mesh.receiveShadow = true;
		group.add(mesh);
	}
	group.add(plants.planted(trees));
	const [turned, sized] = [new Matrix4(), new Matrix4()];
	const colour = new Color();
	const cells = Map.groupBy(
		things,
		({ name, x, y, z, indoors }) =>
			`${name} ${indoors} ${Math.floor(x / CELL)} ${Math.floor(y / 11)} ${Math.floor(z / CELL)}`,
	);
	for (const set of cells.values()) {
		const { name, indoors } = set[0]!;
		const levels = new LOD();
		levels.name = name;
		const middle = (["x", "y", "z"] as const).map(
			(k) => set.reduce((sum, it) => sum + it[k], 0) / set.length,
		) as [number, number, number];
		levels.position.set(...middle);
		for (const [i, distance] of distances.entries()) {
			const mesh = new InstancedMesh(
				stock[name]![distance],
				name === "palm" ? leafy : fitted,
				set.length,
			);
			// (Shadows may be drawn once, from wherever the eye is then: the plain ones cast them too.)
			mesh.castShadow = !indoors && name !== "takhrim";
			mesh.receiveShadow = true;
			for (const [k, { x, y, z, turn, scale, wide, tint }] of set.entries()) {
				turned.makeRotationY(turn);
				mesh.setMatrixAt(
					k,
					turned
						.multiply(sized.makeScale(scale * wide, scale, scale))
						.setPosition(x - middle[0], y - middle[1], z - middle[2]),
				);
				mesh.setColorAt(k, colour.setRGB(...tint));
			}
			levels.addLevel(mesh, i ? reach[name][i - 1]! : 0, 0.06);
		}
		// (From afar nobody sees what is on a shelf within.)
		if (indoors) levels.addLevel(new Object3D(), 48, 0.06);
		group.add(levels);
	}
	return {
		group,
		lamps: things.flatMap(({ name, x, y, z }) =>
			name === "lantern" ? [[x, y - 0.45, z] as const] : [],
		),
	};
}
function released(group: Object3D) {
	group.removeFromParent();
	group.traverse((it) => {
		if (it instanceof InstancedMesh) it.dispose();
		else if (it instanceof Mesh) it.geometry.dispose();
	});
}

/** Models that are handed in stay with whoever loaded them; all else belongs to the town. */
export function medinaKit(models?: MedinaModels) {
	return materials(models);
}

async function materials(models?: MedinaModels, props?: Fitting[]) {
	const stock: Partial<MedinaModels> =
		models ??
		(props
			? await fetchProps(
					Object.fromEntries(props.map(({ name }) => [name, files[name]])),
				)
			: await loadMedinaModels());
	const night = { value: 0 };
	const wall = landmarkMaterial();
	// (Walls have no backs: only so does one keep the sun out of the rooms behind it.)
	wall.shadowSide = DoubleSide;
	const [fitted, leafy] = [
		fittingMaterial(night, FrontSide),
		fittingMaterial(night, DoubleSide),
	];
	const plants = createPlants();
	return {
		build(sections: Iterable<[string, Yard]>) {
			return assembled(sections, stock, wall, fitted, leafy, plants);
		},
		release: released,
		/** How dark it is, 0 to 1: lamps are lit then. */
		night(share: number) {
			night.value = share;
			wall.night(share);
		},
		dispose() {
			plants.dispose();
			for (const it of [wall, fitted, leafy]) it.dispose();
			if (!models)
				for (const prop of Object.values(stock))
					for (const it of distances) prop[it].dispose();
		},
	};
}

/** A single plot, with full-height party walls and lights relative to the front. */
export async function createMedinaHouse(
	plan: Medina,
	index: number,
	models?: MedinaModels,
) {
	const house = medinaHouse(plan, index);
	const kit = await materials(models, house.fittings);
	const part = kit.build([["house", house]]);
	const group = atFront(part.group, house.front);
	part.group.updateMatrix();
	const lamps = part.lamps.map(([x, y, z]) => {
		const p = new Vector3(x, y, z).applyMatrix4(part.group.matrix);
		return [p.x, p.y, p.z] as const;
	});
	return {
		group,
		lamps,
		night: kit.night,
		dispose() {
			group.removeFromParent();
			kit.release(part.group);
			kit.dispose();
		},
	};
}

export async function createMedina(plan: Medina, models?: MedinaModels) {
	const kit = await medinaKit(models);
	const group = new Group();
	let own = kit.build(raised(plan));
	group.add(own.group);
	return {
		group,
		night: kit.night,
		get lamps() {
			return own.lamps;
		},
		update(next: Medina) {
			kit.release(own.group);
			own = kit.build(raised(next));
			group.add(own.group);
		},
		dispose() {
			kit.release(own.group);
			group.removeFromParent();
			kit.dispose();
		},
	};
}
