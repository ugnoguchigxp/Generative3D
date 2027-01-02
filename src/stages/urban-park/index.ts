/** A park within a city. Geometry and planting are independent of season and hour. */
import {
	Box3,
	DoubleSide,
	Frustum,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	ShaderMaterial,
	Vector2,
	Vector3,
	Vector4,
	type WebGLRenderer,
	type BufferGeometry,
} from "three";
import { urbanPark } from "../../algorithms/urban-park";
import { fountainPlan } from "../../algorithms/fountain";
import { room } from "../../algorithms/fountain/water";
import { createFountain } from "../open-fountain";
import { level, terrace } from "../../algorithms/urban-park/land";
import { DROP } from "../../algorithms/american-city/street";
import { wordsOn } from "../../algorithms/station";
import { builtGeometry } from "../../parts/grounds/shape";
import { panesFragment } from "../../parts/grounds/panes";
import { overheadGlsl } from "../../parts/grounds/lying";
import { netFragment } from "../../parts/american-city/glsl";
import { lighting } from "../open-light";
import { builtVertex } from "../../parts/grounds/built";
import { lampsGlsl, LAMPS } from "../../parts/grounds/lamps";
import { lettersFor } from "../../parts/writing/load";
import { calm } from "../../parts/post";
import { createSunShadows } from "../../parts/sun-shadows";
import { onlyPrepares } from "../../parts/compile-ahead";
import { parkProps } from "../../parts/american-city/park";
import type { MakeStage } from "../../player/drawn";
import { lightAt, type Own } from "../hours";
import { createMirrorWater } from "../open-water";
import { openStage } from "../open";
import { footAt } from "../open-trees";
import { createMirror } from "../mirror";
import { structures, field, placed, furnished } from "./meshes";
import { wide, soilVertex, soil, roadVertex, road, outside } from "./surfaces";

type Season = "summer" | "autumn" | "winter";
const own: Own = {
	sunset: 129,
	turned: 323,
	day: 1.09,
	least: [0.83, 0.77],
	shade: 0.41,
	night: { sky: 2.15, moon: 1.89 },
	moon: 0.47,
	lamps: 0.64,
	falls: { day: 39, evening: 12 },
};
const seasons = {
	summer: lightAt({ time: "day", weather: "clear" }, own, "summer").seen,
	autumn: lightAt({ time: "day", weather: "clear" }, own, "autumn").seen,
	winter: lightAt({ time: "day", weather: "clear" }, own, "winter").seen,
};

export function urbanParkStage(
	renderer: WebGLRenderer,
	asked: Parameters<MakeStage>[1],
) {
	const park = urbanPark(asked.values, asked.seed);
	const { w, h, seed, groundAt, bedAt, waterAt } = park;
	const middle = new Vector3(0, 0, h - 12);
	const species = { avenue: 1, oak: 17, ash: 18, maple: 9 };
	const sorts = Object.values(species);
	const bulbs = park.fittings
		.filter((f) => f.kind === "lamp")
		.map(({ x, z }) => new Vector4(x, bedAt(x, z) + 3.44, z, 10.9));
	if (park.values.bridge === "iron") {
		for (const a of [-1, 1])
			for (const b of [-1, 1]) {
				const z = park.bz + a * 9.8;
				bulbs.push(
					new Vector4(
						park.bx + b * 1.538,
						groundAt(park.bx, z) + 1.46,
						z,
						6.42,
					),
				);
			}
	}
	const lamps = {
		uLampAt: { value: Array.from({ length: LAMPS }, () => new Vector4()) },
		uLampRow: { value: Array.from({ length: LAMPS }, () => new Vector2()) },
		uLampColour: { value: new Vector3() },
	};
	let season: Season = "summer";
	let pump: ReturnType<typeof createFountain>;
	const stage = openStage(
		renderer,
		{ seed },
		{ cast: true, lines: true, shaded: true },
		{
			own,
			middle,
			sorts,
			clear: 1.47,
			far: 2150,
			near: 0.124,
			grass: 0,
			finish: {
				...calm,
				shade: { strength: 0.48, wide: 0.84, reach: 104, even: true },
			},
			surroundings: {
				name: "urban-park",
				beyond: 2,
				floor: [0.438, 0.471, 0.302],
				lamps: {
					uniforms: lamps,
					glsl:
						lampsGlsl +
						"\nvec3 stageLamps(vec3 at,inout vec3 light,out vec3 way){return lampsAt(at,way);}",
				},
			},
			shots: [
				{ means: "南門", eye: [2, 1.63, h + 18], to: [0, 2.8, h - 8], fov: 48 },
				{
					means: "湖畔",
					eye: [park.view.water[0] - 2, 1.61, park.view.water[1] - 2.84],
					to: [park.bx, 0.9, park.bz],
					fov: 39,
				},
			],
			land({ scene, shared }) {
				const { ground, lake, outline } = field(park);
				const top = terrace.n * terrace.rise;
				const plan = fountainPlan({ style: park.values.fountain }, seed);
				const basin = plan.pools[0]!;
				const fountain = createFountain(scene, shared, plan, [
					0,
					top,
					terrace.z,
				]);
				pump = fountain;
				const mirror = createMirror(scene, { soft: true });
				const long = {
					uShadowStrength: { value: 0 },
					uShadowMatrix: { value: new Matrix4() },
					uShadowMap: { value: null },
				};
				const shadows = createSunShadows(renderer, long, wide);
				const uniforms = {
					...shared,
					...lamps,
					uShadowMapPark: long.uShadowMap,
					uShadowMatrixPark: long.uShadowMatrix,
					uShadowStrengthPark: long.uShadowStrength,
					uExtent: { value: new Vector2(w, h) },
					uLawn: { value: new Vector4(...park.lawn, ...park.radius) },
					uStreet: { value: null as typeof mirror.texture | null },
					uStreetView: { value: mirror.seen },
				};
				const shader = (vertexShader: string, fragmentShader: string) =>
					new ShaderMaterial({
						uniforms,
						vertexShader,
						fragmentShader,
						side: DoubleSide,
					});
				const finish = shader(builtVertex, outside);
				const asphalt = new Mesh(
					new PlaneGeometry(2200, 2200)
						.rotateX(-Math.PI / 2)
						.translate(0, -DROP, 0),
					shader(roadVertex, road),
				);
				const land = new Mesh(ground, shader(soilVertex, soil));
				const {
					grounds,
					streetShape,
					glass,
					net,
					displays,
					cover,
					near,
					far,
					tops,
					lines,
				} = structures(park, uniforms);
				const built = new Mesh(grounds, finish),
					shops = new Mesh(streetShape, finish),
					under = new Mesh(cover, finish);
				const clearPane = (geometry: BufferGeometry, fragment: string) => {
					const material = shader(builtVertex, fragment);
					material.transparent = true;
					material.depthWrite = false;
					return new Mesh(geometry, material);
				};
				const panes = clearPane(
					glass,
					panesFragment(lighting, overheadGlsl(w)),
				);
				const scrim = clearPane(net, netFragment(lighting));
				const dark = new MeshBasicMaterial({ side: DoubleSide });
				const crowns = new InstancedMesh(tops.geometry, dark, tops.count);
				crowns.instanceMatrix = tops.instanceMatrix;
				const casts = [grounds, streetShape, near.geometry];
				shadows.casters.add(
					crowns,
					...casts.map((geometry) => new Mesh(geometry, dark)),
				);
				const centre = new Vector3(),
					zero = new Vector3();
				const last = new Vector3(),
					sun = new Vector3();
				const drawn = [
					asphalt,
					land,
					built,
					shops,
					panes,
					scrim,
					under,
					near,
					far,
					tops,
				];
				scene.add(...drawn);
				const lakeBounds = new Box3().setFromBufferAttribute(outline);
				const pool = createMirrorWater(scene, uniforms, {
					geometry: lake,
					level,
					near: [-w, -h, w, h],
					clouded: 0.26,
				});
				const frame = new Frustum(),
					projection = new Matrix4();
				const props: ReturnType<typeof furnished>[] = [];
				const shapes = new Set<BufferGeometry>();
				let ready = false,
					gone = false;
				return {
					groundAt,
					bedAt,
					waterAt: (x, z) =>
						room(basin, [x, 0, z - terrace.z]) >= 0
							? top + basin.at[1]
							: waterAt(x, z),
					casts,
					moving: [fountain.body],
					trees: () => ({
						sorts,
						sheds: false,
						list: park.trees.map((p) => ({
							...p,
							y: footAt(bedAt, p.x, p.z),
							model: species[p.kind],
							shade: 0.68 + 0.23 * p.seed,
						})),
					}),
					async ready() {
						if (gone || ready) return;
						const [letters, models] = await Promise.all([
							lettersFor("neat", lines.map((it) => it.words).join("")),
							parkProps(),
							fountain.ready(),
						]);
						for (const model of Object.values(models))
							for (const g of Object.values(model))
								if (gone || ready) g.dispose();
								else shapes.add(g);
						if (gone || ready) return;
						ready = true;
						const text = new Mesh(
							builtGeometry([placed(wordsOn(lines, letters))]),
							finish,
						);
						drawn.push(text);
						scene.add(text);
						for (const [name, model] of Object.entries(models)) {
							const mesh = furnished(park, displays, name, model, uniforms);
							props.push(mesh);
							scene.add(mesh);
						}
					},
					keep(x, z) {
						middle.set(x, groundAt(x, z) + 1.8, z);
						const dist = (v: Vector4) => (v.x - x) ** 2 + (v.z - z) ** 2;
						const closest = bulbs.toSorted((a, b) => dist(a) - dist(b));
						lamps.uLampAt.value.forEach((u, i) => u.copy(closest[i]!));
					},
					light(day) {
						// Set the tree kit and the uniforms together before openStage prepares this season.
						const growth = seasons[season];
						day.season = growth.season;
						shared.uLeaf!.value.setRGB(...growth.leaf);
						shared.uBare!.value = growth.bare;
						shared.uAutumn!.value = growth.autumn;
						shared.uBlossom!.value = 0;
						lamps.uLampColour.value
							.set(1, 0.707, 0.406)
							.multiplyScalar(day.night * 3.8);
						// Preparation compiles materials but leaves no depth image in the target.
						if (
							shadows.aim(day, centre, zero) &&
							!last.equals(sun.set(...day.sun))
						) {
							shadows.draw();
							if (!onlyPrepares(renderer)) last.copy(sun);
						}
					},
					water({ camera, day, eye, standing }) {
						tops.visible = eye[1] > 68 && season !== "winter";
						const shown = frame
							.setFromProjectionMatrix(
								projection.multiplyMatrices(
									camera.projectionMatrix,
									camera.matrixWorldInverse,
								),
							)
							.intersectsBox(lakeBounds);
						pool.face.visible = shown;
						uniforms.uStreet.value = null;
						if (shown) {
							pool.wade(standing.flatMap((s) => s.bulks));
							pool.reflect(
								renderer,
								camera,
								fountain.surface ? [fountain.surface] : [],
								day.wet > 0.1,
							);
						}
						fountain.reflect(renderer, camera, [pool.face]);
						if (day.wet > 0.01) {
							mirror.draw(renderer, camera, { level: 0, coarser: 4 }, [
								pool.face,
								asphalt,
								land,
							]);
							uniforms.uStreet.value = mirror.texture;
						}
					},
					dispose() {
						gone = true;
						fountain.dispose();
						pool.dispose();
						mirror.dispose();
						shadows.dispose();
						for (const m of [...drawn, ...props]) {
							m.removeFromParent();
							m.geometry.dispose();
						}
						for (const m of new Set(
							[...drawn, ...props].map((s) => s.material),
						))
							m.dispose();
						for (const m of [crowns, tops, ...props]) m.dispose();
						dark.dispose();
						for (const g of shapes) g.dispose();
					},
				};
			},
		},
	);
	return Object.assign(stage, {
		park,
		stopFountainAt(second: number) {
			pump.stopAt(second);
		},
		inSeason(value: Season) {
			season = value;
		},
	});
}
