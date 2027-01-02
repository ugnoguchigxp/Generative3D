/** What the valley before a waterfall is drawn with: its ground, its stream, the boulders in that and the low plants beside it. */
import {
	BufferGeometry,
	Float32BufferAttribute,
	Mesh,
	type Scene,
	ShaderMaterial,
	Vector2,
	Vector3,
} from "three";
import { hash2 } from "../../algorithms/value-noise";
import { mix, smooth } from "../../algorithms/vector";
import { weatheringGlsl } from "../../parts/crags/glsl";
import { scatter } from "../../parts/rocks/scatter";
import { createSceneRocks, geometryOf } from "../../parts/rocks/three";
import type { Rock } from "../../parts/rocks/surface";
import { layStream, stream } from "../../parts/streams/shape";
import { createSceneStreams } from "../../parts/streams/three";
import type { PlantName } from "../../parts/undergrowth/kinds";
import { createSceneUndergrowth } from "../../parts/undergrowth/three";
import { groundVertex, placed } from "../open-hills";
import { lighting, lightingPlants, type Shared } from "../open-light";
import { type LaidOut, stonesOf, valleyLand } from "./ground";
import { stonyOf } from "./valley";
import { valleyFragment } from "./valley-glsl";

/** Boulders nearer than this throw shadows on what lies round those who act. */
const CASTING = 26;
/** Low plants are seen no further off than this from where one acts, and stand so far apart. */
const [GROWS, APART] = [44, 1.05] as const;

/** `moss`: how much of that is on its boulders. */
export function createGorge(
	scene: Scene,
	shared: Shared,
	site: LaidOut,
	moss: number,
) {
	const { site: lies, valley } = site;
	const land = valleyLand(site);
	if (!lies || !valley || !land) return undefined;
	const { lie, high } = lies;
	const geometry = new BufferGeometry();
	geometry.setAttribute(
		"position",
		new Float32BufferAttribute(land.position, 3),
	);
	geometry.setAttribute("aInfo", new Float32BufferAttribute(land.info, 3));
	geometry.setIndex(land.index);
	geometry.computeVertexNormals();
	const ground = new Mesh(
		geometry,
		new ShaderMaterial({
			uniforms: {
				...shared,
				uSteep: { value: new Vector2(...lie.steep) },
				uFloor: {
					value: new Vector3(lie.grass, lie.over * high * 0.8, stonyOf(lie)),
				},
				// (The sides of a high one bear whole trees, and those of a low one bushes.)
				uFiner: { value: mix(3.1, 1.25, smooth(30, 240, high)) },
			},
			vertexShader: groundVertex,
			fragmentShader: valleyFragment,
		}),
	);
	ground.frustumCulled = false;

	const rocks = createSceneRocks({
		uniforms: shared,
		blocks: 0.7,
		light: `${placed}\n${weatheringGlsl({ moss, turf: 0, tide: 0, pale: 0.25, lichen: 0.25, wet: "smoothstep(0.62, 0.4, vRock.y)" })}`,
	});
	const lying = stonesOf(site).flatMap(({ x, z, across }, k): Rock[] => {
		let use = 0;
		return scatter({
			kind: hash2(k, 3, 907) < 0.62 ? "granite" : "fieldstone",
			pattern: "single",
			at: [x, z],
			across,
			random: () => hash2(k, use++, 911),
			ground: valley.groundAt,
			// (Dark where the water wets them.)
		}).map((it) => ({
			...it,
			shade:
				it.shade * mix(0.34, 0.6, smooth(-0.2, 2.6, valley.placeAt(x, z).off)),
		}));
	});
	const water = stream();
	layStream(water, valley.stream());
	const streams = createSceneStreams({
		// (Between two such sides it shows them more than the sky.)
		uniforms: { ...shared, uShaded: { value: 0.75 } },
		light: lighting,
	});
	const running = streams.build(water);
	// (Before the pool, whose end lies thinner and thinner over it.)
	running.renderOrder = 1;

	const undergrowth = createSceneUndergrowth({
		uniforms: shared,
		light: lightingPlants,
	});
	const plants = [...plantsOf(site)].map(
		([name, list]) => [name, undergrowth.place(name, list)] as const,
	);
	const meshes = [ground, rocks.place(lying), running];
	scene.add(
		...meshes,
		...plants.flatMap(([, { patches }]) => patches.map(({ mesh }) => mesh)),
	);
	const near = lying.filter(({ at }) => Math.hypot(at[0], at[2]) < CASTING);
	const casts = near.length ? [geometryOf(near)] : [];
	return {
		casts,
		season: (season: number) => undergrowth.season(season),
		/** Before each picture from `x`, `z`. */
		keep(x: number, z: number) {
			for (const [name, group] of plants) undergrowth.show(group, name, x, z);
		},
		dispose() {
			scene.remove(...meshes);
			geometry.dispose();
			ground.material.dispose();
			(meshes[2] as Mesh).geometry.dispose();
			for (const shape of casts) shape.dispose();
			rocks.dispose();
			streams.dispose();
			for (const [, group] of plants) undergrowth.clear(group);
			undergrowth.dispose();
		},
	};
}

/** Ferns, dwarf bamboo and low bushes beside the water and up the sides. */
function plantsOf({ site, valley }: LaidOut) {
	const out = new Map<PlantName, number[]>();
	if (!site || !valley) return out;
	const reach = Math.ceil(GROWS / APART);
	for (let i = -reach; i <= reach; i++)
		for (let j = -reach; j <= reach; j++) {
			const chance = (use: number) => hash2(i, j, 700 + use);
			const x = (i + chance(1)) * APART;
			const z = (j + chance(2)) * APART;
			if (Math.hypot(x, z) > GROWS || z > 30) continue;
			const { y, off, out: up } = valley.placeAt(x, z);
			// (Where one may walk nothing grows that one would walk through.)
			if (y === 0 || off < 0.9) continue;
			const wild = smooth(-5, 2, up);
			const many = mix(0.26, 0.85, wild) * smooth(0.9, 3.5, off);
			if (chance(3) > many * site.lie.brush) continue;
			const which = chance(4) + 0.3 * (wild - 0.5);
			const name: PlantName =
				which < 0.42 ? "fern" : which < 0.74 ? "sasa" : "shrub";
			const size = (name === "shrub" ? 1.25 : 0.95) * mix(0.6, 1.25, chance(5));
			let list = out.get(name);
			if (!list) out.set(name, (list = []));
			list.push(
				x,
				y - 0.03,
				z,
				size,
				chance(6) * 2 * Math.PI,
				chance(7),
				mix(0.8, 1.05, chance(8)),
				mix(0.85, 1.2, chance(9)),
			);
		}
	return out;
}
