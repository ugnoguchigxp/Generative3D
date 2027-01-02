/** The city of the gods over its sea of clouds, drawn from its numbers (../../algorithms/olympus). */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DoubleSide,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	ShaderMaterial,
	Vector2,
	Vector3,
	Vector4,
	type WebGLRenderer,
} from "three";
import { type Mesh as Shape, whole } from "../../algorithms/crag";
import { olympus, type OlympusValues } from "../../algorithms/olympus";
import { formOf } from "../../algorithms/olympus/falls";
import { gateForm } from "../../algorithms/olympus/gate";
import { inside } from "../../algorithms/olympus/tracts";
import { randomOf } from "../../algorithms/random";
import { waterAt } from "../../algorithms/waterfall";
import {
	createCloudSea,
	lieUnderClouds,
	type SeaForm,
} from "../../parts/clouds/sea";
import { onlyPrepares } from "../../parts/compile-ahead";
import { createSceneCrags } from "../../parts/crags/three";
import { createMirror } from "../../parts/floor-mirror";
import { builtVertex } from "../../parts/grounds/built";
import { LAMPS, lampsGlsl } from "../../parts/grounds/lamps";
import { builtGeometry } from "../../parts/grounds/shape";
import { figures } from "../../parts/olympus/figures";
import {
	cityFragment,
	figureVertex,
	rockFragment,
	rockVertex,
} from "../../parts/olympus/glsl";
import { flames, veil } from "../../parts/olympus/moving";
import { calm } from "../../parts/post";
import { species } from "../../parts/trees/species";
import { cypress, laurel, olive } from "../../parts/trees/mediterranean";
import type { PlantName } from "../../parts/undergrowth/kinds";
import { createSceneUndergrowth } from "../../parts/undergrowth/three";
import { createSunShadows } from "../../parts/sun-shadows";
import {
	createFallPictures,
	createSceneWaterfall,
} from "../../parts/waterfalls/three";
import type { Own } from "../hours";
import { openStage } from "../open";
import { lighting, lightingPlants } from "../open-light";
import { cityLight, developed, weatheredRock, wide } from "./light";

const own: Own = {
	sunset: 60,
	turned: 40,
	day: 0.92,
	least: [0.8, 0.7],
	shade: 0.27,
	night: { sky: 2.3, moon: 2.1 },
	moon: 0.47,
	lamps: 0.7,
	falls: { morning: 17, day: 34, evening: 10 },
};
/** A sea close under one's feet: thinner than that in a valley, and nothing is kept clear of it. */
const sea: SeaForm = { deep: 34, small: 6, clear: [-2, -1], before: 400 };
/** So far does one see in the clouds, in metres, and over so many metres one comes out of them. */
const MIST = { sees: 19, over: 3.4 } as const;
/** Nearer than this to a house it is drawn finely, in metres from where it ends. */
const FINE = 34;
/** Its trees, by their places among all kinds. */
const kinds = { cypress, olive, laurel };
const sortOf = (name: keyof typeof kinds) =>
	species.findIndex((own) => own.kind === kinds[name].kind);
const sorts = [sortOf("cypress"), sortOf("olive"), sortOf("laurel")];

function rockGeometry({ position, normal, index, extra }: Shape) {
	const shape = new BufferGeometry();
	shape.setAttribute("position", new BufferAttribute(position, 3));
	shape.setAttribute("normal", new BufferAttribute(normal, 3));
	shape.setAttribute(
		"aGreen",
		new BufferAttribute(
			extra.green?.data ?? new Float32Array(position.length / 3),
			1,
		),
	);
	shape.setIndex(new BufferAttribute(index, 1));
	return shape;
}

export function olympusStage(
	renderer: WebGLRenderer,
	asked: { seed: number; values?: Partial<OlympusValues> },
) {
	const city = olympus(asked.values, asked.seed);
	const { plan, puts, values, floorAt } = city;
	/** How far an eye there is inside of a hall: 0 before its door, 1 a few steps behind it. */
	const indoors = ([x, y, z]: readonly [number, number, number]) => {
		let most = 0;
		for (const it of puts.rooms) {
			if (y < it.y || y > it.y + 9) continue;
			const [a, b] = inside(it, x, z);
			const t = Math.min(
				1,
				Math.max(
					0,
					(Math.min(it.half - Math.abs(a), it.deep - Math.abs(b)) + 1) / 3.5,
				),
			);
			most = Math.max(most, t * t * (3 - 2 * t));
		}
		return most;
	};
	const groundAt = (x: number, z: number) =>
		floorAt(x, z) ?? city.land.at(x, z);
	const middle = new Vector3();
	const lamps = {
		uLampAt: { value: Array.from({ length: LAMPS }, () => new Vector4()) },
		uLampRow: { value: Array.from({ length: LAMPS }, () => new Vector2()) },
		uLampColour: { value: new Vector3() },
	};
	const stage = openStage(
		renderer,
		{ seed: asked.seed },
		{ cast: true, lines: true, shaded: true },
		{
			own,
			middle,
			sorts,
			clear: 2.2,
			far: 3200,
			near: 0.12,
			grass: 0,
			finish: {
				...calm,
				shade: { strength: 0.62, wide: 0.42, reach: 60, even: true },
			},
			surroundings: {
				name: "olympus",
				beyond: 2,
				floor: [0.66, 0.64, 0.6],
				lamps: {
					uniforms: lamps,
					glsl: `${lampsGlsl}\nvec3 stageLamps(vec3 at,inout vec3 light,out vec3 way){return lampsAt(at,way);}`,
				},
			},
			shots: [],
			land({ scene, shared, sky, unproject }) {
				const long = {
					uShadowStrength: { value: 0 },
					uShadowMatrix: { value: new Matrix4() },
					uShadowMap: { value: null },
				};
				const shadows = createSunShadows(renderer, long, wide);
				const mirror = createMirror(renderer);
				const uniforms = {
					...shared,
					...lamps,
					...mirror.uniforms,
					uShadowMapCity: long.uShadowMap,
					uShadowMatrixCity: long.uShadowMatrix,
					uShadowStrengthCity: long.uShadowStrength,
					uFallow: { value: Math.min(1, values.ruin * 1.6) },
				};
				const looks = cityFragment(cityLight);
				const stone = new ShaderMaterial({
					uniforms,
					vertexShader: builtVertex,
					fragmentShader: looks,
					side: DoubleSide,
				});
				const cliffs = new ShaderMaterial({
					uniforms,
					vertexShader: rockVertex,
					fragmentShader: rockFragment(cityLight),
				});
				const dark = new MeshBasicMaterial({ side: DoubleSide });
				const own: { geometry: BufferGeometry }[] = [];
				const add = (
					geometry: BufferGeometry,
					material: ShaderMaterial,
					under = true,
				) => {
					const mesh = new Mesh(geometry, material);
					if (under) lieUnderClouds(mesh);
					scene.add(mesh);
					own.push(mesh);
					return mesh;
				};
				const placed = (shape: ReturnType<typeof city.ways.made>) =>
					builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]);
				const { near, behind, far, tops } = city.land;
				const rocks = [near, behind, far, tops].map((shape) =>
					add(rockGeometry(shape), cliffs),
				);
				const faces = createSceneCrags({
					uniforms,
					kind: "limestone",
					soft: 0.4,
					light: weatheredRock,
					parted: { finer: 0.9, blocks: 1.1 },
				});
				const walls = city.land.crags.map((shape) => {
					const mesh = faces.build(shape);
					lieUnderClouds(mesh);
					scene.add(mesh);
					own.push(mesh);
					return mesh.geometry;
				});
				const ground = add(placed(city.ways.made(2)), stone);
				const houses = city.pieces.map((piece) => ({
					piece,
					far: add(placed(piece.made(0)), stone),
					near: undefined as Mesh | undefined,
				}));
				const bronzes = new BufferGeometry();
				const statues = figures(
					puts.figures,
					(stuff) =>
						new ShaderMaterial({
							uniforms: { ...uniforms, uStuff: { value: stuff } },
							vertexShader: figureVertex,
							fragmentShader: looks,
						}),
					bronzes,
				);
				const casts = [
					ground.geometry,
					rocks[0]!.geometry,
					rocks[3]!.geometry,
					...walls,
					bronzes,
					...houses.map(({ far }) => far.geometry),
				];
				shadows.casters.add(
					...[...casts, rocks[1]!.geometry].map(
						(geometry) => new Mesh(geometry, dark),
					),
				);
				const low = createSceneUndergrowth({
					uniforms: shared,
					light: lightingPlants,
				});
				const plants = [...Map.groupBy(puts.plants, ({ name }) => name)].map(
					([name, all]) => {
						const chance = randomOf(asked.seed, 611, name.length);
						const numbers = all.flatMap(({ at, size }) => [
							...at,
							size,
							chance() * 6.283,
							chance(),
							0.82 + 0.3 * chance(),
							0.85 + 0.35 * chance(),
						]);
						return [
							name,
							low.place(name, numbers),
						] as const satisfies readonly [PlantName, unknown];
					},
				);
				for (const [, { patches }] of plants)
					scene.add(...patches.map(({ mesh }) => mesh));
				const { gate } = plan;
				const clouds = { top: values.cloud, sees: MIST.sees };
				const drifting = [
					flames(shared, lighting, puts.fires, clouds),
					veil(
						shared,
						lighting,
						{
							at: [gate.at[0], gate.y, gate.at[1]],
							turn: gate.turn,
							half: gateForm.door[0],
							high: gateForm.door[1],
						},
						clouds,
					),
				];
				const pictures = createFallPictures();
				const falls = puts.falls.map((it, k) => {
					// (It goes on so far down in the clouds that its foot is not seen, nor what it throws up there.)
					const up = values.cloud - 9;
					const { at, out } = it;
					const high = at[1] - up;
					const water = whole(
						waterAt(formOf(it, high), (asked.seed % 2 ** 32) + k, {
							x: at[0],
							z: at[2],
							turn: Math.atan2(out[0], out[2]),
						}),
					);
					const made = createSceneWaterfall(
						{
							...water,
							spray: water.spray.filter(({ how }) => how === "wisp"),
							told: { ...water.told, spray: 0 },
						},
						{
							uniforms: shared,
							light: lighting,
							up,
							high,
							foam: true,
							deep: [0.17, 0.225, 0.22],
							thin: [0.5, 0.56, 0.545],
							pictures,
						},
					);
					made.pool.visible = false;
					for (const mesh of made.meshes) scene.add(mesh);
					return made;
				});
				scene.add(statues.group, ...drifting);
				const cloudSea = createCloudSea(
					renderer,
					shared,
					{ value: unproject },
					sky,
					sea,
				);
				scene.add(cloudSea.mesh);
				const unseen = [cloudSea.mesh, ...sky.meshes];
				const mist = shared.uInCloud!.value as Vector4;
				const centre = new Vector3(0, -8, 14);
				const [zero, last, sun] = [new Vector3(), new Vector3(), new Vector3()];
				let night = 0;
				const tone = new Color();
				return {
					groundAt,
					waterAt: () => -90,
					casts,
					ready: () => statues.load(),
					season: (season) => low.season(season),
					trees: () => {
						const chance = randomOf(asked.seed, 407);
						return {
							sorts,
							sheds: false,
							list: puts.trees.map(({ name, x, y, z, tall }) => ({
								model: sortOf(name),
								x,
								y: y - 0.06,
								z,
								tall,
								turn: chance() * 6.283,
								seed: chance(),
								shade: 0.85 + 0.25 * chance(),
							})),
						};
					},
					keep(x, z) {
						middle.set(x, groundAt(x, z) + 2, z);
						for (const house of houses) {
							const [px, pz] = house.piece.at;
							const fine =
								Math.hypot(px - x, pz - z) - house.piece.reach < FINE;
							if (fine) house.near ??= add(placed(house.piece.made(2)), stone);
							if (house.near) house.near.visible = fine;
							house.far.visible = !fine;
						}
						statues.keep(x, z);
						for (const [name, group] of plants) low.show(group, name, x, z);
						// The eight lights that count most there. (By day only those that burn in the dark of a hall.)
						const seen = puts.lamps
							.filter(({ always }) => always || night > 0.05)
							.map(({ at, reach }) => ({
								at,
								reach,
								far: Math.hypot(at[0] - x, at[2] - z) / reach,
							}))
							.sort((a, b) => a.far - b.far);
						lamps.uLampAt.value.forEach((lamp, i) => {
							const it = seen[i];
							if (it) lamp.set(...it.at, it.reach);
							else lamp.set(0, 0, 0, 0);
						});
					},
					light(day) {
						night = day.night;
						// (High over the clouds the light of day is warmer than down in the haze, and stronger for the pale stone.)
						const low = 1 - night;
						(shared.uSunColour!.value as Color).multiply(
							tone.setRGB(1 + 0.05 * low, 1 - 0.015 * low, 1 - 0.13 * low),
						);
						shared.uSunStrength!.value *= 1 + 0.2 * low;
						lamps.uLampColour.value
							.set(1, 0.68, 0.38)
							.multiplyScalar(Math.max(2.2, night * 3.4));
						// (Nothing in the city moves: its shadows are drawn anew when the sun is another.)
						if (
							shadows.aim(day, centre, zero) &&
							!last.equals(sun.set(...day.sun))
						) {
							shadows.draw();
							if (!onlyPrepares(renderer)) last.copy(sun);
						}
					},
					water({ eye, camera, second, view }) {
						for (const fall of falls) fall.at(second, eye);
						const over = values.cloud - eye[1];
						// In the clouds one sees a few metres; as one comes out over them, all at once a long way.
						const inside = Math.min(1, Math.max(0, over / MIST.over + 0.5));
						const clear = shared.uFogDistance!.value as number;
						shared.uFogDistance!.value =
							1 / (1 / clear + inside ** 2 / MIST.sees);
						// (White, as the light comes through what is over one; brighter as one gets out of it.)
						const [ambient, sun] = [
							shared.uSkyAmbient!.value as Color,
							shared.uSunColour!.value as Color,
						];
						const through =
							(shared.uSunStrength!.value as number) *
							(0.4 - 0.012 * Math.min(12, Math.max(0, over)));
						const grey = (ambient.r + ambient.g + ambient.b) / 3;
						const white = (sun.r + sun.g + sun.b) / 3;
						const of = (sky_: number, sun_: number) =>
							grey * 0.62 +
							sky_ * 0.24 +
							(white * 0.72 + sun_ * 0.28) * through;
						mist.set(
							of(ambient.r, sun.r),
							of(ambient.g, sun.g),
							of(ambient.b, sun.b),
							inside,
						);
						const under = floorAt(eye[0], eye[2]);
						mirror.render(
							scene,
							camera,
							under !== undefined && eye[1] - under < 9 ? under : undefined,
							unseen,
						);
						cloudSea.render(
							scene,
							camera,
							view,
							{ top: values.cloud, x: 0, z: 0, much: 1 },
							inside > 0
								? {
										sees: MIST.sees / inside ** 2,
										over: Math.max(0.5, over + 4),
									}
								: undefined,
						);
					},
					dispose() {
						cloudSea.dispose();
						mirror.dispose();
						statues.dispose();
						for (const [, group] of plants) low.clear(group);
						low.dispose();
						for (const it of drifting) {
							it.geometry.dispose();
							it.material.dispose();
						}
						for (const fall of falls) fall.dispose();
						pictures.dispose();
						faces.dispose();
						bronzes.dispose();
						shadows.dispose();
						for (const { geometry } of own) geometry.dispose();
						for (const it of [stone, cliffs, dark]) it.dispose();
					},
				};
			},
		},
	);
	return {
		...stage,
		draw(
			...[seen, second, hour, standing, turned, shines, cue]: Parameters<
				typeof stage.draw
			>
		) {
			stage.draw(seen, second, hour, standing, turned, shines, {
				...cue,
				grade:
					cue?.grade ??
					developed(hour.time === "night" ? 1 : 0, indoors(seen.eye)),
			});
		},
		city,
	} satisfies typeof stage & { city: typeof city };
}
