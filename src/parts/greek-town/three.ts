/** A town in its caller's light. Keep the group while changing the plan. */
import {
	Group,
	InstancedMesh,
	LOD,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	type Object3D,
} from "three";
import {
	greekHouse,
	housing,
	avenue,
	merchants,
	bathhouse,
	market,
	carved,
	colonnade,
	paving,
	fountain,
	landscape,
	civicBuildings,
	type District,
	type GreekTown,
	type Fitting,
} from "../../algorithms/greek-town";
import { geometryOf } from "../rocks/three";
import type { Rock } from "../rocks/surface";
import { createGrassFloor } from "../grass/mat";
import { outcrops, rockVertex, rockFragment, stoneSurface } from "./limestone";
import { grove } from "./grove";
import { floored, floorGeometry, floorValues } from "../floors/three";
import { atFront, builtGeometry } from "../grounds/shape";
import { fetchProps, distances, type PropShapes } from "../models/read";
import {
	varyings,
	textures,
	relief,
	fittings,
	grain,
	lustre,
	bronzeReflection,
} from "./glsl";

const files = {
	athena: new URL("./assets/athena.glb?no-inline", import.meta.url),
	athenaUnarmed: new URL(
		"./assets/athenaUnarmed.glb?no-inline",
		import.meta.url,
	),
	zeus: new URL("./assets/zeus.glb?no-inline", import.meta.url),
	ares: new URL("./assets/ares.glb?no-inline", import.meta.url),
	poseidon: new URL("./assets/poseidon.glb?no-inline", import.meta.url),
	apollo: new URL("./assets/apollo.glb?no-inline", import.meta.url),
	nike: new URL("./assets/nike.glb?no-inline", import.meta.url),
	heracles: new URL("./assets/heracles.glb?no-inline", import.meta.url),
	orator: new URL("./assets/orator.glb?no-inline", import.meta.url),
	basket: new URL("./assets/basket.glb?no-inline", import.meta.url),
	doric: new URL("./assets/doric.glb?no-inline", import.meta.url),
	hydria: new URL("./assets/hydria.glb?no-inline", import.meta.url),
	spout: new URL("./assets/spout.glb?no-inline", import.meta.url),
};
type Stock = PropShapes<Fitting["name"]>;
export const loadGreekModels = () => fetchProps(files);

function limestone(placements: Rock[]) {
	const m = new MeshStandardMaterial({ roughness: 0.91 });
	m.onBeforeCompile = (s) => {
		s.vertexShader =
			rockVertex +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvStone=aRock; vFace=normal; vPoint=position; vRound=aRound;",
			);
		s.fragmentShader =
			rockFragment +
			s.fragmentShader
				.replace("#include <color_fragment>", stoneSurface)
				.replace(
					"#include <normal_fragment_maps>",
					"normal=normalize(mat3(viewMatrix)*mineral.normal);",
				);
	};
	const mesh = new Mesh(geometryOf(placements), m);
	mesh.castShadow = mesh.receiveShadow = true;
	mesh.name = "limestone";
	return mesh;
}
function stonework() {
	const m = new MeshStandardMaterial({ roughness: 0.92 });
	let grass: ReturnType<typeof createGrassFloor> | undefined;
	m.addEventListener("dispose", () => grass?.dispose());
	m.onBeforeCompile = (s) => {
		grass ??= createGrassFloor();
		s.uniforms.uGrassFloor = { value: grass };
		s.uniforms.uGrassDry = { value: 0.58 };
		s.vertexShader =
			`attribute vec2 aGrain;attribute vec3 aTint;attribute vec3 aLook; ${varyings}` +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				`
 #include <begin_vertex>
 vSite=position;vBoard=aGrain;vFinish=aTint;vKind=aLook.x*255.;vPattern=aLook.y*255.;
 #ifdef USE_INSTANCING
 vSite=(instanceMatrix*vec4(position,1.)).xyz;
 #endif
 vFinish*=1.-.18*(1.-smoothstep(0.,.94,vSite.y))*(1.-abs(normal.y));
 `,
			);
		s.fragmentShader =
			textures +
			s.fragmentShader
				.replace(
					"#include <color_fragment>",
					"float raised; diffuseColor.rgb*=finish(raised);",
				)
				.replace("#include <normal_fragment_maps>", relief + lustre);
	};
	return m;
}
function painted() {
	const m = new MeshStandardMaterial({ roughness: 0.68 });
	const attributes = "varying vec3 paint, vLocal; varying vec2 vOrigin;\n";
	m.onBeforeCompile = (s) => {
		s.vertexShader =
			"attribute vec4 aPaint; " +
			attributes +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvLocal=position; vOrigin=instanceMatrix[3].xz; paint=aPaint.rgb;",
			);
		s.fragmentShader =
			attributes +
			grain +
			s.fragmentShader
				.replace("#include <color_fragment>", fittings)
				.replace("#include <normal_fragment_maps>", relief)
				.replace(
					"#include <lights_fragment_end>",
					"#include <lights_fragment_end>\n" + bronzeReflection,
				);
	};
	return m;
}
function repeated(
	places: Fitting[],
	stock: Partial<Stock>,
	material: MeshStandardMaterial,
) {
	const first = places[0]!;
	const scale = first.scale ?? 1;
	const levels = new LOD();
	levels.name =
		first.name === "doric" && scale > 1 ? "temple-columns" : first.name;
	const x = places.reduce((n, p) => n + p.x, 0) / places.length;
	const y = places.reduce((n, p) => n + p.y, 0) / places.length;
	const z = places.reduce((n, p) => n + p.z, 0) / places.length;
	levels.position.set(x, y, z);
	for (const distance of distances) {
		const mesh = new InstancedMesh(
			stock[first.name]![distance],
			material,
			places.length,
		);
		mesh.castShadow = mesh.receiveShadow = true;
		places.forEach((p, i) =>
			mesh.setMatrixAt(
				i,
				new Matrix4()
					.makeRotationY(p.turn)
					.multiply(new Matrix4().makeScale(scale, scale, scale))
					.setPosition(p.x - x, p.y - y, p.z - z),
			),
		);
		levels.addLevel(
			mesh,
			(distance === "near" ? 0 : distance === "mid" ? 22 : 50) * scale,
			0.08,
		);
	}
	return levels;
}
async function masonry(models?: Stock, props?: Fitting[]) {
	const stock: Partial<Stock> =
		models ??
		(props
			? await fetchProps(
					Object.fromEntries(props.map(({ name }) => [name, files[name]])),
				)
			: await loadGreekModels());
	const surface = stonework(),
		paint = painted(),
		bronze = painted();
	bronze.roughness = 0.395;
	bronze.metalness = 0.52;
	let athena: LOD;
	const common = new Map<string, ReturnType<typeof builtGeometry>>();
	const release = (part: Object3D) => {
		part.removeFromParent();
		part.traverse((o) => {
			if (o instanceof InstancedMesh) o.dispose();
			else if (o instanceof Mesh) o.geometry.dispose();
		});
	};
	function section(
		t: GreekTown | District,
		{ shape, props, floors, details }: ReturnType<typeof housing>,
		name: string,
	) {
		const part = new Group();
		part.name = name;
		if (shape.index.length) {
			const block = new Mesh(
				builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]),
				surface,
			);
			block.castShadow = block.receiveShadow = true;
			part.add(block);
		}
		for (const [key, set] of Map.groupBy(
			details,
			(d) => d.piece + "/" + d.colour,
		)) {
			let geometry = common.get(key);
			if (!geometry) {
				geometry = builtGeometry([
					{ shape: carved(set[0]!), x: 0, y: 0, z: 0, turn: 0 },
				]);
				common.set(key, geometry);
			}
			const replicas = new InstancedMesh(geometry, surface, set.length);
			replicas.name = key;
			replicas.castShadow = replicas.receiveShadow = true;
			set.forEach(({ x, y, z, turn }, i) =>
				replicas.setMatrixAt(
					i,
					new Matrix4().makeRotationY(turn).setPosition(x, y, z),
				),
			);
			part.add(replicas);
		}
		for (const { kind, skin, colours, mesh, x, y, z } of floors) {
			const values = floorValues(skin, colours);
			const material = floored(
				new MeshStandardMaterial(),
				skin,
				values.uniforms,
			);
			const g = floorGeometry(mesh);
			g.addEventListener("dispose", () => {
				values.dispose();
				material.dispose();
			});
			const floor = new Mesh(g, material);
			floor.name = kind;
			floor.position.set(x, y, z);
			floor.receiveShadow = true;
			part.add(floor);
		}
		// Divide by neighbourhood so a jar in a courtyard need not share detail with a shop across town.
		const batches = Map.groupBy(props, (p) =>
			p.name === "hydria" || p.name === "basket"
				? p.name + Math.floor(p.x / 16)
				: p.name,
		);
		for (const batch of batches.values()) {
			const model = batch[0]!.name;
			const byAltar = "monuments" in t && model === t.monuments.athena.model;
			const levels = repeated(
				batch,
				stock,
				byAltar || ("monuments" in t && model in t.monuments) ? bronze : paint,
			);
			if (byAltar) athena = levels;
			part.add(levels);
		}
		return part;
	}

	function dispose() {
		for (const g of common.values()) g.dispose();
		common.clear();
		surface.dispose();
		paint.dispose();
		bronze.dispose();
		if (!models)
			for (const prop of Object.values(stock))
				for (const d of distances) prop[d].dispose();
	}
	return {
		section,
		release,
		dispose,
		changeAthena(t: GreekTown) {
			const model = t.monuments.athena.model;
			athena.name = model;
			distances.forEach((distance, i) => {
				const mesh = athena.children[i] as InstancedMesh;
				mesh.geometry = stock[model]![distance];
				mesh.boundingBox = mesh.boundingSphere = null;
			});
		},
	};
}

/** One dwelling with its own side walls, courtyard and, on the avenue, shop. */
export async function createGreekHouse(
	plan: GreekTown | District,
	index: number,
	models?: Stock,
) {
	const house = greekHouse(plan, index);
	const kit = await masonry(models, house.props);
	const part = kit.section(plan, house, "house");
	const group = atFront(part, house.front);
	return {
		group,
		dispose() {
			group.removeFromParent();
			kit.release(part);
			kit.dispose();
		},
	};
}

/** Model buffers belong to the caller when supplied. All other resources belong to the town. */
export async function createGreekTown(
	plan: GreekTown,
	models?: Stock,
	linked = false,
) {
	const kit = await masonry(models);
	const { section, release } = kit;
	const sections = new Map<string, Group>();
	const group = new Group();
	const placements = outcrops();
	const trees = grove(plan, placements);
	const rocks = limestone(placements);
	group.add(trees.group, rocks);
	function replace(t: GreekTown, make: typeof housing, name: string) {
		const part = section(t, make(t), name);
		const previous = sections.get(name);
		if (previous) release(previous);
		sections.set(name, part);
		group.add(part);
	}
	let previous: GreekTown | undefined;
	function update(t: GreekTown) {
		// The two casts fit the same socket. Keep the temple, its approach and the plinth in place.
		if (previous && previous.values.athena !== t.values.athena) {
			kit.changeAthena(t);
		}
		if (!previous) {
			replace(t, avenue, "avenue");
			replace(t, civicBuildings, "civic");
			replace(t, bathhouse, "baths");
		}
		if (previous?.seed !== t.seed) replace(t, merchants, "merchants");
		const different = previous?.values.polis !== t.values.polis;
		const shifted = previous?.square.x !== t.square.x;
		if (previous && (shifted || different || previous.seed !== t.seed))
			trees.place(t);
		if (shifted || (linked && different)) {
			replace(t, (t) => paving(t, linked), "streets");
			replace(t, market, "market");
		} else if (
			previous?.home.entry[0] !== t.home.entry[0] ||
			previous.home.north !== t.home.north
		)
			replace(t, (t) => paving(t, linked), "streets");
		if (different) replace(t, (t) => landscape(t, linked), "landscape");
		if (
			different ||
			!previous ||
			previous.seed !== t.seed ||
			previous.values.roof !== t.values.roof ||
			t.houses.some((h, i) => h.upper !== previous?.houses[i]?.upper) ||
			previous.home.north !== t.home.north ||
			previous.home.lot !== t.home.lot
		)
			replace(t, housing, "houses");
		if (
			shifted ||
			previous?.columns.length !== t.columns.length ||
			previous.stoa.x !== t.stoa.x
		)
			replace(t, colonnade, "stoa");
		if (
			shifted ||
			previous?.vessels.length !== t.vessels.length ||
			previous.seed !== t.seed
		)
			replace(t, fountain, "water");
		previous = t;
	}
	function dispose() {
		for (const section of sections.values()) release(section);
		sections.clear();
		kit.dispose();
		trees.dispose();
		rocks.removeFromParent();
		rocks.geometry.dispose();
		rocks.material.dispose();
		group.removeFromParent();
	}
	update(plan);
	return { group, update, dispose, section, release, plant: trees.along };
}
