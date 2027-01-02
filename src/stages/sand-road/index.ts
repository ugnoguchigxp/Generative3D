/** The road through the sand, and the one across a plain of grass (./plan.ts), drawn in the frame that all stages under the open sky have (../open.ts). */
import { Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from "three";
import { rock, rockForms } from "../../algorithms/rock";
import type { Land } from "../../algorithms/grounds";
import type { Built } from "../../algorithms/house/pieces";
import { stuffs } from "../../algorithms/house/stuffs";
import { common, groundNoise } from "../../parts/climate/glsl";
import { builtFragment, builtVertex } from "../../parts/grounds/built";
import { floorFragment, floorVertex } from "../../parts/grounds/floor";
import { LAMPS } from "../../parts/grounds/lamps";
import { builtGeometry } from "../../parts/grounds/shape";
import { calm } from "../../parts/post";
import type { StagePlan } from "../../play";
import type { MakeStage } from "../../player/drawn";
import { createLowSun } from "../open-low-sun";
import { openStage } from "../open";
import { around, dug, sunk } from "../open-built";
import { groundVertex, hillsFragment } from "../open-hills";
import { lighting } from "../open-light";
import { createLying, overhead } from "../open-lying";
import { plains, sands, stones, type Stone, WIDE } from "./ground";
import { plainRoad, sandRoad } from "./plan";

/** The dunes far off, of the same sand as the road (../../parts/grounds/floor.ts), and darker where a crest turns from the light. */
const sand = /* glsl */ `
	{
		float broad = fbm2(p * 0.35);
		float wide_ = fbm2(p / 46.0);
		colour = mix(vec3(0.68, 0.61, 0.5), vec3(0.76, 0.7, 0.58), mix(wide_, broad, 1.0 / (1.0 + 0.02 * distance)));
		colour *= 0.95 + 0.1 * noise2(vec2(p.x * 0.5 + 6.0 * wide_, p.y * 0.09));
		// (By day the light alone hardly tells one slope from another: those that fall away from the wind are darker, and redder.)
		float lee = smoothstep(0.03, 0.34, dot(n.xz, vec2(0.86, 0.5)));
		colour *= mix(vec3(1.02), vec3(0.8, 0.74, 0.68), lee);
	}
`;
/** A stone as what is built is drawn: pale, and of the colour of the land. */
function shapeOf({ metres, seed }: Stone): Built {
	const { position, normal, index, extra } = rock(
		{ ...rockForms.fieldstone, metres: metres / 2 },
		seed,
	);
	const many = position.length / 3;
	const each = <T>(of: (i: number) => readonly T[]) =>
		Array.from({ length: many }, (_, i) => of(i)).flat();
	const stuff = stuffs.indexOf("concrete");
	return {
		position: [...position],
		normal: [...normal],
		index: [...index],
		grain: each((i) => [
			position[i * 3]! + position[i * 3 + 2]!,
			position[i * 3 + 1]!,
		]),
		tint: each(() => [0.64, 0.58, 0.49]),
		look: each((i) => [stuff, seed, 255 * extra.open!.data[i]!]),
	};
}

type Look = {
	name: string;
	plan: StagePlan;
	land: Land;
	/** What bounces up from it. */
	colour: readonly [number, number, number];
	/** What one treads on, and what lies on either side of it. */
	floor: Parameters<typeof floorFragment>[2];
	beside: Parameters<typeof floorFragment>[4];
	/** Where its ruts are, if it is of the same as what lies round it. */
	rut?: Parameters<typeof floorFragment>[6];
	/** What else there is of the land further off (../open-hills.ts). */
	further: string;
	/** How dry its grass is, whatever the season: 0 to 1. */
	dry?: number;
	bright: { day: number; least: readonly [number, number] };
};
const roadOver =
	({
		name,
		plan,
		land: ground,
		colour,
		floor,
		beside,
		rut,
		further,
		dry,
		bright,
	}: Look): MakeStage =>
	(renderer, asked) =>
		openStage(
			renderer,
			asked,
			{ cast: true, shaded: true, lines: true },
			{
				// (Its evening's sun goes down before whoever watches, over the dunes.)
				own: {
					sunset: -68,
					day: bright.day,
					night: { sky: 2.7, moon: 2.6 },
					moon: 0.46,
					least: bright.least,
					shade: 0.7,
				},
				finish: {
					...calm,
					shade: { strength: 0.4, wide: 0.5, reach: 30, even: true },
				},
				middle: new Vector3(0, 0, -2),
				clear: 1,
				far: 14000,
				grass: 0,
				surroundings: {
					name,
					beyond: 2.2,
					floor: colour,
				},
				shots: Object.values(plan.shots),
				sorts: [],
				land({ scene, renderer, shared, sky }) {
					const uniforms = Object.assign(shared, {
						uLampAt: {
							value: Array.from({ length: LAMPS }, () => new Vector4()),
						},
						uLampColour: { value: new Vector3() },
						uMeadow: { value: new Vector2(-1, 1) },
						...(dry === undefined ? {} : { uGrassDry: { value: dry } }),
					});
					const lain = builtGeometry(
						stones.map((it) => ({
							shape: shapeOf(it),
							x: it.x,
							// (They lie in the sand, not on it.)
							y: ground.at(it.x, it.z) - 0.05 * it.metres,
							z: it.z,
							turn: it.turn,
						})),
					);
					const lying = createLying(scene, uniforms, {
						plan: { seed: 1, scenery: { snow: 0.05, puddles: 0.1 } },
						walks: plan,
						land: ground,
						town: lain,
						leaves: [],
					});
					const near = new Mesh(
						dug(ground, []),
						new ShaderMaterial({
							uniforms,
							vertexShader: floorVertex(`${common}\n${groundNoise}`, overhead),
							fragmentShader: floorFragment(
								lighting,
								overhead,
								floor,
								undefined,
								beside,
								undefined,
								rut,
							),
						}),
					);
					const far = new Mesh(
						around(ground, false, [], sunk),
						new ShaderMaterial({
							uniforms,
							vertexShader: groundVertex,
							fragmentShader: hillsFragment(0.7, further),
							polygonOffset: true,
							polygonOffsetFactor: 2,
							polygonOffsetUnits: 8,
						}),
					);
					const drawn = [
						new Mesh(
							lain,
							new ShaderMaterial({
								uniforms,
								vertexShader: builtVertex,
								fragmentShader: builtFragment(lighting, overhead),
							}),
						),
						near,
						far,
					];
					for (const [k, mesh] of drawn.entries()) {
						mesh.frustumCulled = false;
						mesh.renderOrder = k + 1;
					}
					const lowSun = createLowSun(shared.uSunDir!);
					scene.add(...drawn, lowSun.mesh);
					return {
						groundAt: ground.stands,
						waterAt: () => -99,
						treads: {
							keeps: ({ weather }) => weather === "snow" || floor === "sand",
							set: (steps, landed, { weather }) =>
								lying.treads.set(
									steps,
									landed,
									weather === "snow" ? "snow" : "sand",
								),
						},
						over: lying.over,
						casts: [lain],
						trees: () => ({ list: [], sorts: [], sheds: false }),
						light(day) {
							lying.set(day);
							lowSun.light(day);
						},
						water({ camera, day }) {
							lying.reflect(
								renderer,
								camera,
								day,
								[near, far, ...sky.meshes],
								() => {},
							);
						},
						dispose() {
							scene.remove(...drawn, lowSun.mesh);
							for (const { geometry, material } of drawn) {
								geometry.dispose();
								material.dispose();
							}
							lying.dispose();
							lowSun.dispose();
						},
					};
				},
			},
		);

export const createSandRoad = roadOver({
	name: "sand-road",
	plan: sandRoad,
	land: sands,
	colour: [0.62, 0.55, 0.43],
	floor: "sand",
	beside: "sand",
	rut: WIDE - 0.72,
	further: sand,
	bright: { day: 1.2, least: [0.78, 0.84] },
});
export const createPlainRoad = roadOver({
	name: "plain-road",
	plan: plainRoad,
	land: plains,
	colour: [0.4, 0.4, 0.27],
	floor: "earth",
	beside: "turf",
	further: "",
	dry: 0.75,
	bright: { day: 1, least: [0.95, 1.05] },
});
