import { Mesh, Vector3 } from "three";
import { calm } from "../../parts/post";
import { reefWater } from "../../parts/waters/kinds";
import { createOpenWater } from "../../parts/waters/open";
import type { MakeStage } from "../../player/drawn";
import { openStage } from "../open";
import { shoreOf } from "./ground";
import { groves } from "./groves";
import { shoreMeshes } from "./land";
import { islandPlans, type IslandName } from "./plan";

export const islandStage =
	(name: IslandName): MakeStage =>
	(renderer, asked) =>
		openStage(
			renderer,
			asked,
			{ cast: true, lines: true, shaded: true },
			{
				own: {
					sunset: 12,
					moon: 0.48,
					night: { sky: 2, moon: 2 },
					least: [0.83, 0.94],
				},
				finish: calm,
				middle: new Vector3(),
				clear: 6.5,
				far: 9700,
				grass: 0,
				surroundings: { name, beyond: 1.25, floor: [0.64, 0.57, 0.42] },
				shots: Object.values(islandPlans[name].shots),
				sorts: [],
				land({ scene, shared, sky }) {
					const shore = shoreOf(name);
					const { land, face } = shoreMeshes(shore, shared);
					const trees = groves(shore, shared);
					const sea = createOpenWater(
						renderer,
						shared,
						sky.picture,
						false,
						reefWater,
					);
					const water = new Mesh(face, sea.materials.sea);
					scene.add(land, water, ...trees.meshes);
					return {
						groundAt: shore.groundAt,
						waterAt: () => shore.level,
						casts: [trees.shadow],
						trees: () => ({ list: [], sorts: [], sheds: false }),
						water({ eye, day, second }) {
							sea.update([0, 0], eye, second, day, {
								sea: Math.abs(eye[1] - shore.level),
								river: Infinity,
							});
						},
						dispose() {
							scene.remove(land, water, ...trees.meshes);
							land.geometry.dispose();
							land.material.dispose();
							face.dispose();
							sea.dispose();
							trees.dispose();
						},
					};
				},
			},
		);
