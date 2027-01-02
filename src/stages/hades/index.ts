/** The town of Hades under its roof of rock, drawn from its numbers (../../algorithms/hades). It has no sky, no hours and no weather. */
import {
	BufferGeometry,
	CircleGeometry,
	Color,
	CustomBlending,
	DoubleSide,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	OneFactor,
	OneMinusSrcAlphaFactor,
	Points,
	ShaderMaterial,
	Vector2,
	Vector3,
	Vector4,
	type WebGLRenderer,
} from "three";
import { whole } from "../../algorithms/crag";
import { hades, type HadesValues } from "../../algorithms/hades";
import { well } from "../../algorithms/hades/cave";
import { hound } from "../../algorithms/hades/hall";
import { mooring } from "../../algorithms/hades/ferry";
import { outlet, river, styx } from "../../algorithms/hades/plan";
import type { TreeName } from "../../algorithms/hades/planted";
import type { Built } from "../../algorithms/house/pieces";
import { randomOf } from "../../algorithms/random";
import { fitted, waterAt, waterfallKinds } from "../../algorithms/waterfall";
import { onlyPrepares } from "../../parts/compile-ahead";
import { asphodelVertex, flowerBeds } from "../../parts/grass/asphodel";
import { builtVertex } from "../../parts/grounds/built";
import { LAMPS, lampsGlsl } from "../../parts/grounds/lamps";
import { builtGeometry } from "../../parts/grounds/shape";
import {
	caveFragment,
	fireFragment,
	flameFragment,
	flameVertex,
	flowerFragment,
	glowFragment,
	glowVertex,
	plainVertex,
	riverFragment,
	rockVertex,
	shaftFragment,
	streamFragment,
	townFragment,
} from "../../parts/hades/glsl";
import {
	fireGeometry,
	flameGeometry,
	glowGeometry,
	lampTexture,
	riverGeometry,
	rockGeometry,
	shaftGeometry,
	streamGeometry,
} from "../../parts/hades/three";
import { calm } from "../../parts/post";
import { createSunShadows } from "../../parts/sun-shadows";
import { Kind } from "../../parts/trees/kinds";
import { species } from "../../parts/trees/species";
import {
	createFallPictures,
	createSceneWaterfall,
} from "../../parts/waterfalls/three";
import type { Hour } from "../../play";
import type { Seen } from "../../player/drawn";
import type { Own } from "../hours";
import { createMirror } from "../mirror";
import { openStage } from "../open";
import { lighting } from "../open-light";
import { townLight, wide } from "./light";

/** The one hour there is: the moon of a night stands where the hole in the roof is. */
const HOUR: Hour = { time: "night", weather: "clear" };
const own: Own = {
	sunset: 0,
	turned: 0,
	night: { sky: 1, moon: 1 },
	moon: 0.4,
};
/** Nearer than this to what is built, what is small on it is drawn too, in metres from its middle line. */
const FINE = 30;
const sortOf = (kind: number) => species.findIndex((it) => it.kind === kind);
/** (The elm is the zelkova of these woods: they are of one family, and alike from some way off.) */
const sorts: Record<TreeName, number> = {
	poplar: sortOf(Kind.poplar),
	willow: sortOf(Kind.willow),
	cypress: sortOf(Kind.cypress),
	elm: 1,
};

export function hadesStage(
	renderer: WebGLRenderer,
	asked: { seed: number; values?: Partial<HadesValues> },
) {
	const town = hades(asked.values, asked.seed);
	const { values, groundAt } = town;
	const middle = new Vector3();
	const none = {
		uLampAt: { value: Array.from({ length: LAMPS }, () => new Vector4()) },
		uLampRow: { value: Array.from({ length: LAMPS }, () => new Vector2()) },
	};
	const lampColour = {
		value: new Vector3(1.0, 0.6, 0.31).multiplyScalar(
			values.lamps > 0 ? 2.1 : 0,
		),
	};
	/** The boat, and where it is now: by the pier, until somebody goes out in it. */
	const afloat = {
		at: { x: mooring.x as number, z: mooring.z as number, turn: 0 },
	};
	const stage = openStage(
		renderer,
		{ seed: asked.seed },
		{ cast: true, lines: true, shaded: true },
		{
			own,
			middle,
			sorts: Object.values(sorts),
			clear: 1,
			far: 900,
			near: 0.12,
			grass: 0,
			finish: {
				...calm,
				glow: 1.5,
				shade: { strength: 0.7, wide: 0.5, reach: 70, even: true },
			},
			surroundings: {
				name: "hades",
				beyond: 0,
				floor: [0.3, 0.3, 0.33],
				lamps: {
					uniforms: { ...none, uLampColour: lampColour },
					glsl: `${lampsGlsl}\nvec3 stageLamps(vec3 at,inout vec3 light,out vec3 way){return lampsAt(at,way);}`,
				},
			},
			shots: [],
			land({ scene, shared, sky }) {
				for (const mesh of sky.meshes) mesh.visible = false;
				const long = {
					uShadowStrength: { value: 0 },
					uShadowMatrix: { value: new Matrix4() },
					uShadowMap: { value: null },
				};
				const shadows = createSunShadows(renderer, long, wide);
				const mirror = createMirror(scene);
				const lit = lampTexture(town.lit);
				const uniforms = {
					...shared,
					uShadowMapTown: long.uShadowMap,
					uShadowMatrixTown: long.uShadowMatrix,
					uShadowStrengthTown: long.uShadowStrength,
					uLampPicture: { value: lit },
					uLampColour: lampColour,
					uFireMuch: { value: values.fire },
					uMistMuch: { value: values.mist },
					uMirror: { value: mirror.texture },
					uSeen: { value: mirror.seen },
					uTall: { value: 1080 },
				};
				const over = {
					transparent: true,
					depthWrite: false,
					blending: CustomBlending,
					blendSrc: OneFactor,
					blendDst: OneMinusSrcAlphaFactor,
				} as const;
				const shader = (
					vertexShader: string,
					fragmentShader: string,
					more: object = {},
					own_: object = {},
				) =>
					new ShaderMaterial({
						uniforms: { ...uniforms, ...own_ },
						vertexShader,
						fragmentShader,
						side: DoubleSide,
						...more,
					});
				const looks = {
					stone: shader(builtVertex, townFragment(townLight)),
					rock: shader(rockVertex, caveFragment(townLight)),
					river: shader(plainVertex, riverFragment(townLight)),
					stream: shader(plainVertex, streamFragment(townLight), {
						transparent: true,
					}),
					fire: shader(
						plainVertex,
						fireFragment(townLight),
						{},
						{ uFalls: { value: 0 } },
					),
					falls: shader(
						plainVertex,
						fireFragment(townLight),
						{},
						{ uFalls: { value: 1 } },
					),
					flower: shader(asphodelVertex, flowerFragment(townLight)),
					glow: shader(glowVertex, glowFragment, over),
					flame: shader(flameVertex, flameFragment, over),
					shaft: shader(plainVertex, shaftFragment, over),
				};
				const dark = new MeshBasicMaterial({ side: DoubleSide });
				const pale = new MeshBasicMaterial({
					color: new Color().setRGB(0.8, 0.88, 0.94),
					side: DoubleSide,
				});
				const mine: BufferGeometry[] = [];
				const add = (
					geometry: BufferGeometry,
					material: ShaderMaterial | MeshBasicMaterial,
					order = 0,
				) => {
					const mesh = new Mesh(geometry, material);
					mesh.renderOrder = order;
					mine.push(geometry);
					scene.add(mesh);
					return mesh;
				};
				const placed = (shape: Built) =>
					builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]);
				const pieces = town.pieces.map(({ shape, fine }) => {
					const mesh = add(placed(shape), looks.stone);
					mesh.geometry.computeBoundingBox();
					return {
						mesh,
						box: mesh.geometry.boundingBox!,
						fine,
						near: undefined as Mesh | undefined,
					};
				});
				const { roof, drips, land } = town.cave;
				add(rockGeometry(roof), looks.rock);
				add(rockGeometry(drips, -1), looks.rock);
				const ground = add(rockGeometry(land), looks.rock);
				const dog = add(rockGeometry(town.dog), looks.rock);
				dog.position.set(hound.x, hound.y, hound.z);
				add(
					new CircleGeometry(34, 24)
						.rotateX(Math.PI / 2)
						.translate(
							well.foot[0] + well.way[0] * 152,
							183,
							well.foot[2] + well.way[2] * 152,
						),
					pale,
				);

				const boat = add(placed(town.boat), looks.stone);
				boat.position.set(mooring.x, mooring.y, mooring.z);
				const water = add(riverGeometry(), looks.river, 1);
				add(streamGeometry(), looks.stream, 2);
				const { ring, way, fall } = fireGeometry();
				add(ring, looks.fire);
				add(way, looks.fire);
				add(fall, looks.falls);
				const pictures = createFallPictures();
				const falls = [
					{
						kind: waterfallKinds.ribbon,
						size: { high: styx.fall.top - styx.fall.foot, wide: 5.6, flow: 11 },
						x: styx.fall.x,
						z: styx.fall.z,
						up: styx.fall.foot,
					},
					{
						kind: waterfallKinds.steps,
						size: { high: 9.6, wide: 11, flow: 14 },
						x: styx.way.at(-1)![0],
						z: styx.way.at(-1)![1] + 3,
						up: river.y,
					},
				].map(({ kind, size, x, z, up }, i) => {
					const made = createSceneWaterfall(
						whole(
							waterAt(fitted(kind, size), asked.seed + i, {
								x: 0,
								z: 0,
								turn: 0,
							}),
						),
						{
							uniforms: {
								...shared,
								uSkyAmbient: { value: new Color().setRGB(0.5, 0.56, 0.65) },
							},
							light: lighting,
							up,
							high: size.high,
							foam: true,
							deep: [0.09, 0.115, 0.13],
							thin: [0.4, 0.46, 0.5],
							pictures,
						},
					);
					for (const mesh of made.meshes) {
						mesh.position.x += x;
						mesh.position.z += z;
						scene.add(mesh);
					}
					return made;
				});
				const beds = flowerBeds(town.flowers).map((bed) => ({
					...bed,
					mesh: add(bed.plain, looks.flower),
				}));
				for (const { fine } of beds) mine.push(fine);
				const lamps = town.lamps.map(({ at, much }) => ({
					at,
					wide: 1.5 + 0.8 * much,
					kind: "lamp" as const,
				}));
				const steam = Array.from({ length: 34 }, () => ({
					at: [outlet.x - 1, river.y, river.to - 3] as const,
					wide: 9,
					kind: "steam" as const,
				}));
				const lights = new Points(
					glowGeometry([
						...lamps,
						...town.souls.map((at) => ({
							at,
							wide: 1.5,
							kind: "soul" as const,
						})),
						...steam,
					]),
					looks.glow,
				);
				lights.frustumCulled = false;
				lights.renderOrder = 26;
				mine.push(lights.geometry);
				const fires = add(flameGeometry(town.fires), looks.flame, 25);
				fires.frustumCulled = false;
				const shaft = add(shaftGeometry(), looks.shaft, 27);
				scene.add(lights);

				const casts = [
					...pieces.map(({ mesh }) => mesh.geometry),
					ground.geometry,
				];
				shadows.casters.add(
					...casts.map((geometry) => new Mesh(geometry, dark)),
				);
				const centre = new Vector3(0, 24, 40);
				const zero = new Vector3();
				let drawn = false;
				return {
					groundAt,
					waterAt: (_x, z) => (z > river.from && z < river.to ? river.y : -90),
					casts,
					trees: () => {
						const chance = randomOf(asked.seed, 907);
						return {
							sorts: Object.values(sorts),
							sheds: false,
							list: town.trees.map(({ name, x, y, z, tall }) => ({
								model: sorts[name],
								x,
								y: y - 0.1,
								z,
								tall,
								turn: chance() * 6.283,
								seed: chance(),
								shade: (x < -170 ? 1.1 : 0.58) + 0.2 * chance(),
							})),
						};
					},
					keep(x, z) {
						middle.set(x, groundAt(x, z) + 2, z);
						for (const piece of pieces) {
							const { min, max } = piece.box;
							const near =
								Math.hypot(
									Math.max(min.x - x, 0, x - max.x),
									Math.max(min.z - z, 0, z - max.z),
								) < FINE;
							if (near && piece.fine)
								piece.near ??= add(placed(piece.fine()), looks.stone);
							if (piece.near) piece.near.visible = near;
						}
						for (const { mesh, fine, plain, x: bx, z: bz } of beds)
							mesh.geometry = Math.hypot(bx - x, bz - z) < 34 ? fine : plain;
					},
					light(day) {
						// (It is always late in the summer there, and the leaves are dull.)
						day.season = 1.85;
						// Nothing of the night above gets down here but what comes through the hole.
						(shared.uSkyAmbient!.value as Color).setRGB(0.35, 0.385, 0.45);
						(shared.uGroundAmbient!.value as Color).setRGB(0.22, 0.225, 0.25);
						(shared.uSunColour!.value as Color).setRGB(0.76, 0.86, 0.96);
						shared.uSunStrength!.value = 0.3;
						(shared.uInCloud!.value as Vector4).set(0.135, 0.157, 0.19, 1);
						shared.uFogDistance!.value = 430;
						if (!drawn && shadows.aim({ ...day, night: 0 }, centre, zero)) {
							shadows.draw();
							drawn = !onlyPrepares(renderer);
						}
					},
					water({ eye, camera, second }) {
						const { x, z, turn } = afloat.at;
						boat.position.set(x, mooring.y + 0.03 * Math.sin(second * 0.9), z);
						boat.rotation.set(
							0.006 * Math.sin(second * 0.8),
							turn,
							0.012 * Math.sin(second * 0.63),
						);
						const tall = renderer.getDrawingBufferSize(new Vector2()).y;
						for (const it of falls) it.at(second, eye);
						water.visible = true;
						// (The points are so many pixels wide as their picture has: the mirror's is half as fine.)
						const coarser = 2;
						uniforms.uTall.value = tall / coarser;
						mirror.draw(renderer, camera, { level: river.y, coarser }, [
							water,
							shaft,
						]);
						uniforms.uTall.value = tall;
					},
					dispose() {
						mirror.dispose();
						for (const it of falls) it.dispose();
						pictures.dispose();
						lit.dispose();
						shadows.dispose();
						for (const it of mine) it.dispose();
						for (const { near } of pieces) near?.geometry.dispose();
						for (const it of [...Object.values(looks), dark, pale])
							it.dispose();
					},
				};
			},
		},
	);
	const { draw, prepare } = stage;
	return Object.assign(stage, {
		town,
		boat: afloat.at,
		/** It looks the same at any hour. */
		draw: (seen: Seen, second: number) => draw(seen, second, HOUR),
		prepare: () => prepare(),
	});
}
export type HadesStage = ReturnType<typeof hadesStage>;
