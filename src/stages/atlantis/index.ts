/** The city on the rings of water, drawn from its numbers (../../algorithms/atlantis). */
import {
	BufferAttribute,
	BufferGeometry,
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
import {
	atlantis,
	type AtlantisValues,
	lampsIn,
	type Piece,
} from "../../algorithms/atlantis";
import { fallSeed, formOf } from "../../algorithms/atlantis/falls";
import { godAt } from "../../algorithms/atlantis/island";
import { ORICHALCUM } from "../../algorithms/atlantis/kit";
import { landOf, type Net } from "../../algorithms/atlantis/land";
import type { Built } from "../../algorithms/house/pieces";
import { whole } from "../../algorithms/crag/shape";
import { waterAt as fallingAt } from "../../algorithms/waterfall";
import {
	cityFragment,
	landFragment,
	landVertex,
} from "../../parts/atlantis/glsl";
import { createSteam } from "../../parts/atlantis/steam";
import { onlyPrepares } from "../../parts/compile-ahead";
import { builtVertex } from "../../parts/grounds/built";
import { LANDMARK } from "../../parts/trees/far-glsl";
import { LAMPS, lampsGlsl } from "../../parts/grounds/lamps";
import { builtGeometry } from "../../parts/grounds/shape";
import { calm } from "../../parts/post";
import { createSunShadows } from "../../parts/sun-shadows";
import { cypress, laurel, olive } from "../../parts/trees/mediterranean";
import { species } from "../../parts/trees/species";
import {
	createFallPictures,
	createSceneWaterfall,
} from "../../parts/waterfalls/three";
import type { Own } from "../hours";
import { createMirror } from "../mirror";
import { openStage } from "../open";
import { lighting } from "../open-light";
import { createMirrorWater } from "../open-water";
import { boatsAt } from "./boats";
import { createDolphins } from "./dolphins";
import { god } from "./god";
import { cityLight, wideFor } from "./light";

const own: Own = {
	sunset: 205,
	turned: 52,
	day: 1.22,
	least: [0.8, 0.72],
	shade: 0.5,
	built: {
		morning: { sky: 0.8, sun: 1 },
		day: { sky: 0.95, sun: 1 },
		evening: { sky: 0.7, sun: 1 },
		night: { sky: 0.625, sun: 1 },
	},
	night: { sky: 2.2, moon: 2.0 },
	moon: 0.47,
	lamps: 0.75,
	falls: { day: 34, evening: 11 },
};
/** The canals are clear, and green as shallow water is over pale stone. */
const SEA = { own: [0.17, 0.375, 0.35], lost: [0.95, 0.5, 0.52] } as const;
const kinds = {
	cypress: species.indexOf(cypress),
	olive: species.indexOf(olive),
	laurel: species.indexOf(laurel),
};
/** Nearer than this to a house one sees what is in it; and its openings. */
const [FINE, PLAIN] = [44, 150] as const;

const geometryOf = (shape: Built) =>
	builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]);
/** The same corners, of which all or none are drawn by themselves; `own`: what had those of another shape until now. */
function shadowOf(from: BufferGeometry, own = new BufferGeometry()) {
	own.setAttribute("position", from.getAttribute("position"));
	own.setIndex(from.getIndex());
	return own;
}
function netOf({ position, index, extra }: Net, name: string, size: number) {
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new BufferAttribute(position, 3));
	geometry.setAttribute(name, new BufferAttribute(extra, size));
	geometry.setIndex(new BufferAttribute(index, 1));
	return geometry;
}

export function atlantisStage(
	renderer: WebGLRenderer,
	asked: { seed: number; values?: Partial<AtlantisValues> },
) {
	const city = atlantis(asked.values, asked.seed);
	const { plan, values } = city;
	const { sea } = values;
	const groundAt = (x: number, z: number) =>
		plan.floorAt(x, z) ?? Math.max(plan.landAt(x, z), -plan.depthAt(x, z));
	const middle = new Vector3();
	let ferry: Mesh | undefined;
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
			sorts: Object.values(kinds),
			clear: 1.9,
			far: 4200,
			near: 0.12,
			grass: 0,
			finish: {
				...calm,
				shade: {
					strength: 0.62,
					wide: 0.8,
					reach: 90,
					even: true,
					water: sea,
				},
			},
			surroundings: {
				name: "atlantis",
				beyond: 2,
				floor: [0.62, 0.59, 0.53],
				lamps: {
					uniforms: lamps,
					glsl: `${lampsGlsl}\nvec3 stageLamps(vec3 at,inout vec3 light,out vec3 way){return lampsAt(at,way);}`,
				},
			},
			shots: [{ means: "岸", eye: [9, 4.9, 151.5], to: [30, 6, 152], fov: 50 }],
			land({ scene, shared }) {
				const long = {
					uShadowStrength: { value: 0 },
					uShadowMatrix: { value: new Matrix4() },
					uShadowMap: { value: null },
				};
				const wide = wideFor(plan.shore);
				const shadows = createSunShadows(renderer, long, wide);
				const slabs = createMirror(scene, { soft: true });
				const uniforms = {
					...shared,
					...lamps,
					uShadowMapCity: long.uShadowMap,
					uShadowMatrixCity: long.uShadowMatrix,
					uShadowStrengthCity: long.uShadowStrength,
					uSea: { value: sea },
					uRings: {
						value: new Vector3(
							plan.lands.outer.y,
							plan.lands.inner.y,
							plan.lands.inner.r1 + 0.6,
						),
					},
					uPort: {
						value: new Vector2(plan.lands.port.y, plan.lands.outer.r1 + 2),
					},
					uHill: {
						value: new Vector4(
							plan.lands.island.y,
							plan.hill[0]!.y - plan.lands.island.y,
							plan.hill.length,
							plan.lands.island.r1 + 0.6,
						),
					},
					uFloorMirror: { value: null as typeof slabs.texture | null },
					uFloorSeen: { value: slabs.seen },
					uFloor: { value: new Vector2() },
				};
				const stone = new ShaderMaterial({
					uniforms,
					vertexShader: builtVertex,
					fragmentShader: cityFragment(cityLight(wide)),
					side: DoubleSide,
				});
				const soil = new ShaderMaterial({
					uniforms,
					vertexShader: landVertex,
					fragmentShader: landFragment(cityLight(wide)),
				});
				const dark = new MeshBasicMaterial({ side: DoubleSide });
				const land = landOf(plan);
				const meshes: Mesh[] = [];
				const add = (geometry: BufferGeometry, material: ShaderMaterial) => {
					const mesh = new Mesh(geometry, material);
					scene.add(mesh);
					meshes.push(mesh);
					return mesh;
				};
				const hills = netOf(land.ground, "aLaid", 1);
				hills.computeVertexNormals();
				const ground = add(geometryOf(city.ground), stone);
				const loose = add(geometryOf(city.loose), stone);
				add(hills, soil);
				const boats = add(
					geometryOf(boatsAt(city.berths, sea, asked.seed)),
					stone,
				);
				// The one that the eye is in, if it goes by boat.
				const own = add(
					geometryOf(
						boatsAt(
							[
								{
									kind: "rowing",
									paint: "blue",
									x: 0,
									z: 0,
									turn: 0,
									up: 0,
									tip: 0,
								},
							],
							0,
							asked.seed,
						),
					),
					stone,
				);
				own.visible = false;
				ferry = own;
				const steam = createSteam(city.steams, {
					uniforms: shared,
					light: lighting,
				});
				scene.add(steam.mesh);
				let gone = false;
				let dolphins: Awaited<ReturnType<typeof createDolphins>>;
				const always = [...lampsIn(city.ground), ...lampsIn(city.loose)];
				const pieces = city.pieces.map((piece) => {
					const levels: (Mesh | undefined)[] = [];
					const lit: ReturnType<typeof lampsIn> = [];
					const cast = new BufferGeometry();
					/** (What few come near to is made when somebody does.) */
					const level = (detail: number) => {
						const there = levels[detail];
						if (there) return there;
						const shape = piece.made(detail as Piece["most"]);
						if (detail === piece.most) lit.push(...lampsIn(shape));
						const mesh = add(geometryOf(shape), stone);
						mesh.visible = false;
						levels[detail] = mesh;
						// (Near by it throws the shadow of the finest that there is.)
						if (!detail || detail === piece.most) shadowOf(mesh.geometry, cast);
						return mesh;
					};
					for (let detail = 0; detail <= piece.most; detail++)
						if (!detail || !piece.later) level(detail);
					return { piece, level, levels, lit, cast };
				});
				shadows.casters.add(
					...[
						ground.geometry,
						...pieces.map(
							({ piece, level }) =>
								level(piece.later ? 0 : Math.min(1, piece.most)).geometry,
						),
					].map((geometry) => new Mesh(geometry, dark)),
				);
				const pool = createMirrorWater(scene, shared, {
					geometry: netOf(land.water, "aWater", 4),
					level: sea,
					near: [-1, -1, 1, 1],
					colours: SEA,
				});
				const pictures = createFallPictures();
				const falls =
					values.flow > 0
						? city.falls
								.filter(
									({ high, foot = 0 }) => high - Math.max(sea, foot) > 0.6,
								)
								.map((it, k) => {
									const up = Math.max(sea, it.foot ?? 0);
									const water = whole(
										fallingAt(
											formOf(it, values.flow, up),
											fallSeed(asked.seed, k),
											{ x: it.x, z: it.z, turn: it.turn },
										),
									);
									const made = createSceneWaterfall(water, {
										uniforms: shared,
										light: lighting,
										up,
										high: it.high - up,
										foam: true,
										deep: [0.16, 0.27, 0.245],
										thin: [0.44, 0.56, 0.52],
										pictures,
										after: 30,
									});
									scene.add(...made.meshes);
									return { it, made };
								})
						: [];
				// (Shapes of their own over the others' corners: they too have to be let go.)
				const casts = [
					shadowOf(ground.geometry),
					...pieces.map(({ cast }) => cast),
				];
				const centre = new Vector3(0, 6, 0);
				const [zero, last, sun] = [new Vector3(), new Vector3(), new Vector3()];
				let floor: number | undefined;
				/** How far the lamps in the open are lit. */
				let dusk = 0;
				return {
					groundAt,
					waterAt: () => sea,
					async ready() {
						const [own, swimming] = await Promise.all([
							god(godAt(plan), {
								stuff: "iron",
								tint: values.metal > 0 ? ORICHALCUM : [0.6, 0.58, 0.53],
								seed: 3,
							}),
							createDolphins([14, plan.shore + 62], sea, {
								uniforms: shared,
								light: lighting,
							}),
						]);
						if (gone) return swimming?.dispose();
						add(geometryOf(own), stone);
						dolphins = swimming;
						if (dolphins) scene.add(dolphins.mesh);
					},
					casts: [...casts, loose.geometry, boats.geometry],
					trees: () => ({
						sorts: Object.values(kinds),
						sheds: false,
						list: city.trees.map(({ kind, ...it }) => ({
							...it,
							model: kinds[kind],
							shade: 1,
							// (The city is seen from the hills and the sea with its grove: no tree of it goes with the distance.)
							seed: LANDMARK + Math.floor(it.seed * 600),
						})),
					}),
					keep(x, z) {
						middle.set(x, groundAt(x, z) + 2, z);
						const lit = [...always];
						for (const { piece, level, levels, lit: own, cast } of pieces) {
							const far =
								Math.hypot(piece.at[0] - x, piece.at[1] - z) - piece.reach;
							const detail = Math.min(
								far < FINE ? 2 : far < PLAIN ? 1 : 0,
								piece.most,
							);
							level(detail);
							for (const [k, mesh] of levels.entries())
								if (mesh) mesh.visible = k === detail;
							cast.setDrawRange(0, far < FINE ? Infinity : 0);
							// (Whether somebody has been near before makes no difference to the picture.)
							if (!piece.later || far < FINE) lit.push(...own);
						}
						const off = (it: { x: number; z: number }) =>
							(it.x - x) ** 2 + (it.z - z) ** 2;
						const closest = lit.toSorted((a, b) => off(a) - off(b));
						lamps.uLampAt.value.forEach((at, k) => {
							const it = closest[k]!;
							at.set(it.x, it.y, it.z, it.open ? 8 * dusk : 5.2);
						});
					},
					light(day) {
						dusk = Math.min(1, day.night * 1.5);
						lamps.uLampColour.value
							.set(1, 0.68, 0.38)
							.multiplyScalar(2.1 + day.night * 1.6);
						// (Nothing in the city moves: its shadows are drawn anew when the sun is another.)
						if (
							shadows.aim(day, centre, zero) &&
							!last.equals(sun.set(...day.sun))
						) {
							shadows.draw();
							if (!onlyPrepares(renderer)) last.copy(sun);
						}
					},
					water({ eye, camera, second, day, standing }) {
						for (const { it, made } of falls) {
							// (Behind those on the hill stone is painted with water: that is enough from afar. Of the others one sees no spray from there.)
							const near =
								Math.hypot(eye[0] - it.x, eye[1] - it.high, eye[2] - it.z) <
								PLAIN;
							const shown = near || it.foot === undefined;
							for (const [n, mesh] of made.meshes.entries())
								// (Its foam would lie beyond the basin at its foot.)
								mesh.visible =
									(near || (shown && n < 3)) && (n > 0 || !it.foot);
							if (shown) made.at(second, eye);
						}
						dolphins?.at(second);
						pool.wade(standing.flatMap((it) => it.bulks));
						pool.reflect(renderer, camera, [], day.wet > 0.1);
						const under = plan.floorAt(eye[0], eye[2]);
						floor =
							under !== undefined &&
							under > sea &&
							eye[1] > under &&
							eye[1] - under < 5
								? under
								: undefined;
						uniforms.uFloorMirror.value = null;
						uniforms.uFloor.value.set(floor ?? 0, 0);
						if (floor === undefined) return;
						slabs.draw(renderer, camera, { level: floor, coarser: 3 }, [
							pool.face,
						]);
						uniforms.uFloorMirror.value = slabs.texture;
						uniforms.uFloor.value.y = 1;
					},
					dispose() {
						gone = true;
						steam.mesh.removeFromParent();
						steam.dispose();
						dolphins?.mesh.removeFromParent();
						dolphins?.dispose();
						for (const { made } of falls) {
							scene.remove(...made.meshes);
							made.dispose();
						}
						pictures.dispose();
						pool.dispose();
						slabs.dispose();
						shadows.dispose();
						for (const it of casts) it.dispose();
						for (const mesh of meshes) {
							mesh.removeFromParent();
							mesh.geometry.dispose();
						}
						for (const it of [stone, soil, dark]) it.dispose();
					},
				};
			},
		},
	);
	return Object.assign(stage, {
		city,
		/** The boat that the eye is in: where its middle is on the water, and how far it is turned; nothing: there is none. */
		ride(at?: readonly [x: number, y: number, z: number], turn = 0) {
			if (!ferry) return;
			ferry.visible = at !== undefined;
			if (!at) return;
			ferry.position.set(...at);
			ferry.rotation.y = turn;
		},
	});
}
export type AtlantisStage = ReturnType<typeof atlantisStage>;
