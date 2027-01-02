/** Level ground before a waterfall (../../algorithms/waterfall), of whichever kind is asked for. */
import {
	BufferGeometry,
	Float32BufferAttribute,
	Mesh,
	ShaderMaterial,
	Vector3,
} from "three";
import type { WaterfallName } from "../../algorithms/waterfall";
import type { Parted, Weathering } from "../../parts/crags/glsl";
import { calm } from "../../parts/post";
import type { RockName } from "../../parts/rocks/kinds";
import { createSceneWaterfall } from "../../parts/waterfalls/three";
import type { MakeStage } from "../../player/drawn";
import { openStage } from "../open";
import { groundVertex, hillsFragment } from "../open-hills";
import { lighting } from "../open-light";
import { createGorge } from "./gorge";
import { landOf, siteOf, SORTS, treesOf } from "./ground";
import { waterfallAsked, waterfallStages } from "./plan";

/** What its rock is, how that has weathered, and how it is parted. */
type Look = { rock: RockName } & Pick<Weathering, "moss" | "turf" | "tint"> &
	Pick<Parted, "columns" | "blocks">;
/** Deep water in the shade of the woods. */
const POOL = [0.055, 0.115, 0.1] as const;
const looks: Record<WaterfallName, Look> = {
	horseshoe: { rock: "limestone", moss: 0.25, turf: 0.5, blocks: 9 },
	american: { rock: "limestone", moss: 0.25, turf: 0.45, blocks: 4.5 },
	ribbon: { rock: "granite", moss: 0.5, turf: 0.7, blocks: 5 },
	steps: { rock: "basalt", moss: 0.75, turf: 0.5, blocks: 1.8 },
	garden: { rock: "granite", moss: 0.8, turf: 0, blocks: 0.8 },
	kegon: {
		rock: "basalt",
		moss: 0.3,
		turf: 0.4,
		tint: [0.8, 0.82, 0.9],
		columns: 1.9,
		blocks: 4.5,
	},
	nachi: {
		rock: "granite",
		moss: 0.2,
		turf: 0.4,
		tint: [0.74, 0.78, 0.84],
		columns: 3.2,
		blocks: 5,
	},
	fukuroda: {
		rock: "basalt",
		moss: 0,
		turf: 0,
		tint: [0.56, 0.58, 0.62],
		blocks: 2.4,
	},
	shiraito: {
		rock: "basalt",
		moss: 0.85,
		turf: 0.8,
		tint: [0.78, 0.76, 0.8],
		columns: 0.8,
		blocks: 2,
	},
	nabegataki: {
		rock: "basalt",
		moss: 0.85,
		turf: 0.7,
		tint: [0.7, 0.7, 0.68],
		blocks: 2,
	},
	shomyo: {
		rock: "granite",
		moss: 0.5,
		turf: 0.8,
		tint: [0.82, 0.8, 0.76],
		columns: 6,
		blocks: 9,
	},
	harajiri: {
		rock: "basalt",
		moss: 0.5,
		turf: 0.6,
		tint: [0.95, 0.9, 0.84],
		columns: 1.7,
		blocks: 1.8,
	},
	ryuzu: {
		rock: "basalt",
		moss: 0.7,
		turf: 0.3,
		tint: [0.56, 0.55, 0.54],
		blocks: 1.8,
	},
};

export const createWaterfallStage: MakeStage = (renderer, asked) => {
	const values = waterfallAsked(asked.values);
	const site = siteOf(values);
	const { rock, moss, turf, tint, ...parted } = looks[values.falls];
	const plan = waterfallStages.waterfall.as!(values);
	return openStage(
		renderer,
		asked,
		{ cast: true, lines: true, shaded: true },
		{
			own: {
				sunset: 150,
				moon: 0.47,
				night: { sky: 2.3, moon: 2.2 },
				least: [0.8, 0.88],
			},
			finish: calm,
			middle: new Vector3(0, 0, -4),
			clear: 1.6,
			far: 9000,
			grass: 0.12,
			surroundings: { name: "waterfall", beyond: 1.9, floor: [0.38, 0.4, 0.3] },
			shots: Object.values(plan.shots),
			sorts: SORTS,
			land({ scene, shared }) {
				const water = createSceneWaterfall(site.falls, {
					uniforms: shared,
					light: lighting,
					rock: {
						kind: rock,
						weathering: {
							moss,
							turf,
							tide: 0,
							...(tint && { tint }),
							...(site.valley && { pale: 0.2, lichen: 0.3 }),
						},
						parted,
					},
					up: -site.up,
					high: site.form.high,
					...(site.valley && {
						deep: POOL,
						shut: 0.72,
						ends: site.form.pool,
					}),
				});
				const material = new ShaderMaterial({
					uniforms: shared,
					vertexShader: groundVertex,
					fragmentShader: hillsFragment(0.7, ""),
				});
				const land = landOf(site).map(({ position, info, index }) => {
					const geometry = new BufferGeometry();
					geometry.setAttribute(
						"position",
						new Float32BufferAttribute(position, 3),
					);
					geometry.setAttribute("aInfo", new Float32BufferAttribute(info, 3));
					geometry.setIndex(index);
					geometry.computeVertexNormals();
					const mesh = new Mesh(geometry, material);
					mesh.frustumCulled = false;
					return mesh;
				});
				scene.add(...land, ...water.meshes);
				const gorge = createGorge(scene, shared, site, moss);
				return {
					groundAt: site.groundAt,
					waterAt: site.valley?.waterAt ?? (() => -site.up),
					casts: gorge?.casts ?? [],
					trees: () => treesOf(site),
					...(gorge && { season: gorge.season, keep: gorge.keep }),
					water: ({ eye, second }) => water.at(second, eye),
					dispose() {
						for (const { geometry } of land) geometry.dispose();
						material.dispose();
						water.dispose();
						gorge?.dispose();
						scene.remove(...land, ...water.meshes);
					},
				};
			},
		},
	);
};
