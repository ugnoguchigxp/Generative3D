import {
	Float32BufferAttribute,
	Mesh,
	PlaneGeometry,
	ShaderMaterial,
	Vector3,
	Vector4,
} from "three";
import { stuffs } from "../../algorithms/house/stuffs";
import { builtVertex, builtFragment } from "../../parts/grounds/built";
import { LAMPS, lampsGlsl } from "../../parts/grounds/lamps";
import { calm } from "../../parts/post";
import type { MakeStage } from "../../player/drawn";
import { openStage } from "../open";
import { lighting } from "../open-light";
import { overhead } from "../open-lying";
import { createMirrorWater } from "../open-water";
import { makeCastle, castleDoors } from "./build";
import { castlePlan, castleSite } from "./plan";

const surface = builtFragment(lighting, overhead).replace(
	"vec3 n = reliefNormal",
	`
 if(stuff==${stuffs.indexOf("timber")} && abs(at.y-.025)<.001){
    float u=at.x+.016*noise2(at.xz*1.25);
    float grain=noise2(vec2(u*1.31,at.z*118.));
    float pin=length(vec2(abs(at.x)-2.29,mod(at.z+.125,.25)-.125));
    s.colour*=.78+.26*grain+.08*noise2(vec2(u*.42,at.z*12.));
    s.colour*=mix(.39,1.,smoothstep(.009,.014,pin));
 }
 if(stuff==${stuffs.indexOf("ashlar")} || stuff==${stuffs.indexOf("concrete")} || stuff==${stuffs.indexOf("rubble")}){
    vec2 q=at.xz+at.y*vec2(.34,.61);
    float shade=smoothstep(.43,.72,noise2(q*2.9)*.66+noise2(q*27.)*.34);
    float damp=1.-smoothstep(.12,.87,at.y+noise2(q*1.7)*.23);
    float moss=shade*damp*smoothstep(1.25,2.41,abs(at.x));
    s.colour*=mix(vec3(1.),vec3(.48,.69,.37),moss);
    s.relief+=moss*.007;
 }
 vec3 n = reliefNormal`,
);

export const createCastleStage: MakeStage = (renderer, asked) => {
	const site = castleSite(asked.values);
	const lamps = {
		uLampAt: {
			value: Array.from({ length: LAMPS }, () => new Vector4(0, 0, 0, 0)),
		},
		uLampColour: { value: new Vector3() },
	};
	return openStage(
		renderer,
		asked,
		{ cast: true, shaded: true, lines: true },
		{
			own: {
				sunset: 155,
				turned: (site.turn * 180) / Math.PI,
				day: 1.28,
				night: { sky: 2.4, moon: 2.6 },
				moon: 0.45,
				least: [0.85, 0.88],
				shade: 0.87,
				lamps: 0.8,
			},
			finish: calm,
			middle: new Vector3(),
			clear: 1,
			far: 5600,
			grass: 0,
			surroundings: {
				name: "japanese-castle",
				beyond: 2.1,
				floor: [0.47, 0.44, 0.38],
				lamps: {
					glsl:
						lampsGlsl +
						"\nvec3 stageLamps(vec3 at,inout vec3 light,out vec3 way){return lampsAt(at,way);}",
					uniforms: lamps,
				},
			},
			shots: Object.values(castlePlan.as!(asked.values ?? {}).shots),
			sorts: [],
			land({ scene, shared, sky }) {
				const uniforms = {
					...shared,
					...lamps,
					uOverhead: { value: null },
					uPuddled: { value: null },
					uWetBack: { value: null },
					uTreads: { value: null },
					uTreadsAt: { value: new Vector4(0, 0, 1, 0) },
				};
				const material = new ShaderMaterial({
					uniforms,
					vertexShader: builtVertex,
					fragmentShader: surface,
				});
				const { drawn, casts, groundAt, level, lights } = makeCastle(
					site,
					asked.seed,
				);
				for (const g of drawn) scene.add(new Mesh(g, material));
				lights.forEach(({ x, y, z }, i) =>
					lamps.uLampAt.value[i]!.set(x, y, z, 6),
				);
				const doors = site.gate
					? castleDoors(material, site.gate[2] + site.put.z)
					: undefined;
				const moving = doors?.moving ?? [];
				for (const mesh of moving) scene.add(mesh);
				const geometry = new PlaneGeometry(5600, 5600)
					.rotateX(-Math.PI / 2)
					.translate(0, level, 0);
				geometry.setAttribute(
					"aWater",
					new Float32BufferAttribute(
						Array(4).fill([2, 0.07, 0.04, 0]).flat(),
						4,
					),
				);
				const mirror = createMirrorWater(scene, uniforms, {
					geometry,
					level,
					near: [-240, -240, 240, 240],
					colours: { own: [0.09, 0.24, 0.21], lost: [0.89, 0.68, 0.44] },
				});
				return {
					groundAt,
					waterAt: () => level,
					casts,
					moving,
					trees: () => ({ sorts: [], list: [], sheds: false }),
					turn(turned) {
						doors?.open(turned.get("castle-gate") ?? 0);
					},
					light(day) {
						lamps.uLampColour.value
							.set(1, 0.69, 0.34)
							.multiplyScalar(0.1 + day.night * 5.3);
					},
					water({ camera, day }) {
						mirror.reflect(renderer, camera, sky.meshes, day.rain > 0.3);
					},
					dispose() {
						for (const g of drawn) g.dispose();
						for (const m of moving) m.geometry.dispose();
						material.dispose();
						mirror.dispose();
					},
				};
			},
		},
	);
};
