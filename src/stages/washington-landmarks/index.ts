/** Two independent exterior sets, each with a camera at ground level and a second view. */
import {
	DoubleSide,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	ShaderMaterial,
	Vector2,
	Vector3,
	Vector4,
	type BufferGeometry,
} from "three";
import { built, turned, type Built } from "../../algorithms/house/pieces";
import { landmark } from "../../algorithms/landmark";
import { grounds } from "../../algorithms/landmark/grounds";
import { HOME } from "../../algorithms/landmark/kit";
import { pentagonPlan } from "../../algorithms/landmark/washington";
import type { V } from "../../algorithms/vector";
import {
	furnitureFragment,
	furnitureVertex,
} from "../../parts/american-city/glsl";
import { builtVertex } from "../../parts/grounds/built";
import { LAMPS, lampsGlsl } from "../../parts/grounds/lamps";
import { builtGeometry } from "../../parts/grounds/shape";
import { calm } from "../../parts/post";
import { createSunShadows, type ShadowMap } from "../../parts/sun-shadows";
import { gardenProps } from "../../parts/town/garden";
import type { Shot } from "../../play/registered";
import type { MakeStage } from "../../player/drawn";
import { openStage } from "../open";
import { exterior, lawn, sunlight } from "./light";

const shots: Record<"white-house" | "pentagon", Shot[]> = {
	"white-house": [
		{ means: "北の庭から", eye: [4, 6.19, 65], to: [0, 10.46, 0], fov: 40 },
		{ means: "南の芝生から", eye: [-23, 3.36, -65], to: [0, 9.5, -5], fov: 38 },
	],
	pentagon: [
		{ means: "五重の棟と中庭", eye: [-93, 572, 317], to: [0, 0, 20], fov: 47 },
		{
			means: "角から柱廊へ",
			eye: [161, 3.1, 215],
			to: [100, 7.85, 191],
			fov: 46,
		},
	],
};
const geometry = (shape: Built, z = 0) =>
	builtGeometry([{ shape, x: 0, y: 0, z, turn: 0 }]);

/** A crown in the round for the aerial view, also used for long shadows beyond the close trees. */
function canopy() {
	const out = built();
	turned(
		out,
		HOME,
		[0, 0, 0],
		[
			[0.021, 0],
			[0.01, 0.6],
		],
		{ stuff: "timber", tint: [0.319, 0.281, 0.22] },
		5,
	);
	for (let j = 0; j < 7; j++) {
		const a = j * 2.4,
			d = j === 0 ? 0 : 0.173;
		const h = j === 0 ? 0.51 : 0.36 + 0.061 * Math.sin(j * 4);
		turned(
			out,
			HOME,
			[d * Math.sin(a), h, d * Math.cos(a)],
			[
				[0.052, 0],
				[0.198, 0.135],
				[0.18, 0.37],
				[0, 0.496],
			],
			{ stuff: "leaves", tint: [0.254 + 0.018 * j, 0.385 + 0.014 * j, 0.177] },
			6,
		);
	}
	return geometry(out);
}
const crownVertex = /* glsl */ `
 attribute vec3 aTint;
 varying vec3 at,n,paint;
 varying float openAir,glow;
 void main(){
 at=(instanceMatrix*vec4(position,1.)).xyz;
 n=mat3(instanceMatrix)*normal;
 paint=aTint*(.72+.37*fract(instanceMatrix[3].x*.53));
 openAir=position.y; glow=0.;
 gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
 }`;

export const washingtonLandmarks: MakeStage = (renderer, asked) => {
	const plot = grounds(asked.values ?? {}, asked.seed);
	const { building, scale, garden, lamps, planters, grove, groundAt } = plot;
	const pentagon = building === "pentagon";
	const sorts = [1, 9, 13];
	const half = (pentagon ? 319 : 82) * scale;
	const map: ShadowMap = {
		size: 3072,
		half,
		away: half * 1.53,
		far: half * 3.2,
		soft: half * 0.00083,
		lift: half * 0.00054,
		bias: half * 0.00032,
	};
	const light = sunlight(map);
	const middle = new Vector3(0, 8 * scale, 0),
		origin = new Vector3();
	const lampLight = {
		uLampColour: { value: new Vector3() },
		uLampRow: { value: Array.from({ length: LAMPS }, () => new Vector2()) },
		uLampAt: {
			value: Array.from({ length: LAMPS }, (_, i) => {
				const p = lamps[i];
				if (!p) return new Vector4(0, 0, 0, 0);
				const [x, y, z] = p.at;
				return new Vector4(x, y + (pentagon ? 5 : 2.91) * scale, z, 11 * scale);
			}),
		},
	};
	const times = (v: V): V => [v[0] * scale, v[1] * scale, v[2] * scale];
	return openStage(
		renderer,
		asked,
		{ cast: true, lines: true, shaded: true },
		{
			own: {
				sunset: 154,
				turned: 322,
				day: 1.078,
				least: [0.85, 0.8],
				shade: 0.48,
				night: { sky: 1.8, moon: 1.57 },
				moon: 0.46,
				lamps: 0.48,
				falls: { day: 38, evening: 11 },
			},
			finish: {
				...calm,
				shade: {
					strength: 0.46,
					wide: 0.85,
					reach: pentagon ? 360 : 95,
					even: true,
				},
			},
			middle,
			clear: pentagon ? 4 : 1.48,
			far: 3600 * scale,
			near: 0.24 * scale,
			grass: 0,
			surroundings: {
				name: building,
				beyond: 2,
				floor: [0.43, 0.47, 0.32],
				lamps: {
					uniforms: lampLight,
					glsl:
						lampsGlsl +
						"\nvec3 stageLamps(vec3 at, inout vec3 light, out vec3 way){return lampsAt(at,way);}",
				},
			},
			shots: shots[building].map((s) => ({
				...s,
				eye: times(s.eye),
				to: times(s.to),
			})),
			sorts,
			land({ scene, shared }) {
				const uniforms = {
					...shared,
					...lampLight,
					uScale: { value: scale },
					uGarden: { value: garden },
					uShadowMap: { value: null },
					uShadowMatrix: { value: new Matrix4() },
					uShadowStrength: { value: 0 },
				};
				const shadows = createSunShadows(renderer, uniforms, map);
				const dark = new MeshBasicMaterial({ side: DoubleSide });
				const material = (fragmentShader: string, vertexShader = builtVertex) =>
					new ShaderMaterial({
						vertexShader,
						fragmentShader,
						uniforms,
						side: DoubleSide,
					});
				const stone = material(exterior(light));
				const near = landmark(building, {}, asked.seed, 2);
				const geometryOf = (made: typeof near) =>
					geometry(
						made.shape,
						pentagon ? pentagonPlan.front - made.size[2] / 2 : 0,
					).scale(scale, scale, scale);
				const facade = new Mesh(geometryOf(near), stone);
				const roof = pentagon
					? new Mesh(geometryOf(landmark(building, {}, asked.seed, 0)), stone)
					: undefined;
				const gardenObjects = new Mesh(
					geometry(plot.out).scale(scale, scale, scale),
					stone,
				);
				const grass = new Mesh(
					geometry(plot.ground).scale(scale, scale, scale),
					material(lawn(light, pentagon)),
				);
				const props = material(furnitureFragment(light), furnitureVertex);
				const crowns = new InstancedMesh(
					canopy(),
					material(furnitureFragment(light), crownVertex),
					grove.length,
				);
				const matrix = new Matrix4();
				grove.forEach(({ x, y, z, turn, tall }, i) =>
					crowns.setMatrixAt(
						i,
						matrix
							.makeRotationY(turn)
							.scale(new Vector3(tall, tall, tall))
							.setPosition(x, y, z),
					),
				);
				const trees = new InstancedMesh(crowns.geometry, dark, grove.length);
				trees.instanceMatrix = crowns.instanceMatrix;
				shadows.casters.add(
					trees,
					new Mesh(facade.geometry, dark),
					new Mesh(gardenObjects.geometry, dark),
				);
				scene.add(facade, gardenObjects, grass);
				if (pentagon) scene.add(crowns);
				if (roof) {
					roof.visible = false;
					scene.add(roof);
				}
				const fittings: InstancedMesh[] = [];
				const shapes = new Set<BufferGeometry>();
				let gone = false;
				return {
					groundAt,
					waterAt: () => -Infinity,
					casts: [facade.geometry, gardenObjects.geometry],
					trees: () => ({
						sorts,
						sheds: false,
						list: grove.map((p) => ({
							...p,
							model: sorts[Math.floor(p.seed * sorts.length)]!,
							shade: 0.65 + 0.21 * p.seed,
						})),
					}),
					async ready() {
						if (gone || fittings.length) return;
						const models = await gardenProps(pentagon);
						for (const [name, model] of Object.entries(models)) {
							for (const g of Object.values(model))
								if (gone) g.dispose();
								else shapes.add(g);
							if (gone) continue;
							const rows = name === "lamp" ? lamps : planters;
							const mesh = new InstancedMesh(model.near, props, rows.length);
							const depth = new InstancedMesh(model.mid, dark, rows.length);
							rows.forEach(({ at, turn }, i) =>
								mesh.setMatrixAt(
									i,
									matrix
										.makeRotationY(turn)
										.scale(new Vector3(scale, scale, scale))
										.setPosition(...at),
								),
							);
							depth.instanceMatrix = mesh.instanceMatrix;
							fittings.push(mesh, depth);
							shadows.casters.add(depth);
							scene.add(mesh);
						}
					},
					light(day) {
						lampLight.uLampColour.value
							.set(1, 0.746, 0.43)
							.multiplyScalar(2.76 * day.night);
						if (shadows.aim(day, middle, origin)) shadows.draw();
					},
					// The pre-draw pass receives the full eye position, including altitude.
					water({ eye }) {
						if (roof) {
							roof.visible = eye[1] > 155 * scale;
							facade.visible = !roof.visible;
							crowns.visible = roof.visible;
						}
					},
					dispose() {
						gone = true;
						for (const mesh of [facade, gardenObjects, grass, crowns, roof])
							mesh?.geometry.dispose();
						for (const mesh of [crowns, trees, ...fittings]) mesh.dispose();
						for (const g of shapes) g.dispose();
						for (const m of [
							stone,
							dark,
							props,
							grass.material,
							crowns.material,
						])
							m.dispose();
						shadows.dispose();
					},
				};
			},
		},
	);
};
