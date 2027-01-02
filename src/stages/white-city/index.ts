/**
 * The White City as a stage: the court of honour of the World's Columbian Exposition, Chicago 1893, in its true size and
 * place, and round it the rest of the fair as one saw it from there or from a balloon. All of it is made from
 * numbers (./plan.ts), without a picture or a model to fetch. The middle, where people act, is the terrace at the basin's
 * east end; one looks west from it, along -z, to the Administration Building. The fixture `lamps` is how many of the
 * lamps are lit, 0 to 1.
 */
import {
	BufferAttribute,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	Vector2,
	Vector3,
} from "three";
import { calm, type Finish } from "../../parts/post";
import { createSunShadows } from "../../parts/sun-shadows";
import type { MakeStage } from "../../player/drawn";
import { type Asked, openStage } from "../open";
import { createMirrorWater } from "../open-water";
import { buildGrounds } from "./grounds";
import { buildHalls } from "./halls";
import { createKit } from "./kit";
import { lampsOf, paint, wide } from "./look";
import { administration, inBasin, LEVEL } from "./plan";

/** Degrees that the sun's way is turned, for who looks west along the court: at noon it stands to the left of them. */
const NOON = 48;
/** An evening in early summer: the sun goes down to the right of the great dome. */
const SUNSET = -46;
const finish: Finish = {
	...calm,
	shade: { strength: 0.4, wide: 0.9, reach: 150, even: true },
};
/** The middle of the shadows over the whole court. */
const COURT = new Vector3(110, 0, -330);
const LAKE = new Vector3(0.5, 0.8, 1.2);
const shots = [
	{ eye: [-14, 6, 10], to: [6, 12, -60], fov: 48 },
	{ eye: [-60, 120, 210], to: [60, 0, -330], fov: 46 },
] as unknown as Asked["shots"];

export const whiteCity: MakeStage = (renderer, asked) =>
	openStage(
		renderer,
		asked,
		{ cast: true, lines: true, shaded: true },
		{
			own: {
				sunset: SUNSET,
				turned: NOON,
				day: 1.12,
				night: { sky: 0.62, moon: 0.9 },
				moon: 0.46,
				least: [0.78, 0.8],
				shade: 0.36,
			},
			finish,
			middle: new Vector3(0, 0, 2),
			clear: 6,
			far: 9000,
			near: 0.5,
			grass: 0,
			surroundings: { name: "white-city", beyond: 1, floor: [0.6, 0.57, 0.5] },
			shots,
			sorts: [],
			land({ scene, shared, seed }) {
				const kit = createKit();
				buildHalls(kit);
				buildGrounds(kit, seed);
				Object.assign(shared, {
					uShadowMapWide: { value: null },
					uShadowMatrixWide: { value: shared.uShadowMatrix!.value.clone() },
					uShadowStrengthWide: { value: 0 },
					uLamps: { value: 0 },
					uHigh: { value: 1080 },
				});
				const material = paint(shared);
				const meshes = kit.meshes(material);
				const lamps = lampsOf(kit.lamps, shared, administration.at);
				scene.add(...meshes, lamps);
				// What throws shadows over the court: all that stands still.
				const long = createSunShadows(
					renderer,
					{
						uShadowMap: shared.uShadowMapWide!,
						uShadowMatrix: shared.uShadowMatrixWide!,
						uShadowStrength: shared.uShadowStrengthWide!,
					},
					wide,
				);
				const dark = new MeshBasicMaterial();
				const casts = meshes
					.filter(({ castShadow }) => castShadow)
					.map((mesh) => mesh.clone());
				for (const cast of casts) {
					cast.material = dark as never;
					long.casters.add(cast);
				}
				let hour = "";
				/** The basin, the lagoon and the lake are one water. */
				const face = new PlaneGeometry(1, 1)
					.rotateX(-Math.PI / 2)
					.scale(14_000, 1, 14_000)
					.translate(0, LEVEL, 0);
				face.setAttribute(
					"aWater",
					new BufferAttribute(
						Float32Array.from(
							{ length: 16 },
							(_, i) => [2.6, -0.16, 0.24, 0][i % 4]!,
						),
						4,
					),
				);
				const sky = { value: new Vector3() };
				const water = createMirrorWater(
					scene,
					{ ...shared, uSkyAmbient: sky },
					{
						geometry: face,
						level: LEVEL,
						near: [0, 0, 0, 0],
						clouded: 0,
					},
				);
				const size = new Vector2();
				const near = kit.near([0, 2], 24);
				return {
					groundAt: (x, z) => (inBasin(x, z) ? LEVEL - 1.4 : 0),
					waterAt: () => LEVEL,
					casts: [near],
					trees: () => ({ list: [], sorts: [], sheds: false }),
					light(day) {
						// (Lake water: what comes up out of it is bluer than a river's.)
						sky.value.set(...day.skyAmbient).multiply(LAKE);
						const now = [...day.sun, day.cloud, day.night].join();
						if (now !== hour && long.aim(day, COURT, new Vector3()))
							long.draw();
						hour = now;
						renderer.getDrawingBufferSize(size);
						shared.uHigh!.value = size.y;
					},
					turn(turned) {
						shared.uLamps!.value = turned.get("lamps") ?? 0;
					},
					water({ camera }) {
						water.reflect(renderer, camera, []);
					},
					dispose() {
						scene.remove(...meshes, lamps);
						for (const mesh of [...meshes, ...casts]) mesh.dispose();
						for (const { geometry } of [...meshes, lamps, new Mesh(near)])
							geometry.dispose();
						material.dispose();
						lamps.material.dispose();
						dark.dispose();
						long.dispose();
						water.dispose();
					},
				};
			},
		},
	);
