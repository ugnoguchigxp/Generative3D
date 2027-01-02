/** A stage in exactly the block that the walk visits, with the theatre's sky, shadows and water. */
import { BufferGeometry, Mesh, ShaderMaterial, Vector3, Vector4 } from "three";
import { built, frame, point, way } from "../../algorithms/house/pieces";
import { stuffs } from "../../algorithms/house/stuffs";
import { paving, type Place } from "../../algorithms/venice";
import { length, sectionOf } from "../../algorithms/venice/sections";
import { builtFragment, builtVertex } from "../../parts/grounds/built";
import { LAMPS, lampsGlsl } from "../../parts/grounds/lamps";
import { builtGeometry } from "../../parts/grounds/shape";
import { calm } from "../../parts/post";
import { loadVeniceModels } from "../../parts/venice/three";
import { street, type Placement } from "../../places/venice/street";
import type { MakeStage } from "../../player/drawn";
import { openStage } from "../open";
import { lighting } from "../open-light";
import { overhead } from "../open-lying";
import { createMirrorWater } from "../open-water";
import { waterIn } from "./water";
import { venicePlan, veniceRoute, veniceSite } from "./plan";

async function modelGeometry(items: Place[], put: Placement) {
	const stock = await loadVeniceModels();
	const out = built();
	try {
		for (const o of items) {
			const f = frame(o.at, o.turn),
				d = Math.hypot(
					put.x + Math.cos(put.turn) * o.at[0] + Math.sin(put.turn) * o.at[2],
					put.z - Math.sin(put.turn) * o.at[0] + Math.cos(put.turn) * o.at[2],
				);
			if (d > 44) continue;
			const g = stock[o.name][d < 14 ? "near" : d < 27 ? "mid" : "far"];
			const p = g.getAttribute("position"),
				n = g.getAttribute("normal"),
				a = g.getAttribute("aPaint");
			const start = out.position.length / 3;
			const stuff = stuffs.indexOf(o.name === "well" ? "plaster" : "paint");
			for (let i = 0; i < p.count; i++) {
				out.position.push(
					...point(f, [
						p.getX(i) * o.scale,
						p.getY(i) * o.scale,
						p.getZ(i) * o.scale,
					]),
				);
				out.normal.push(...way(f, [n.getX(i), n.getY(i), n.getZ(i)]));
				out.grain.push(p.getX(i), p.getY(i));
				out.tint.push(a.getX(i), a.getY(i), a.getZ(i));
				out.look.push(stuff, 0, 255);
			}
			for (const i of g.getIndex()!.array) out.index.push(start + i);
		}
		return builtGeometry([{ shape: out, ...put }]);
	} finally {
		for (const sizes of Object.values(stock))
			for (const g of Object.values(sizes)) g.dispose();
	}
}

export const createVeniceStage: MakeStage = (renderer, asked) => {
	const route = veniceRoute(asked.seed, asked.values);
	const { t, groundAt } = veniceSite(route);
	const {
		at: [ox, oz],
		turn,
	} = t.stage;
	const c = Math.cos(turn),
		s = Math.sin(turn);
	const put = (offset: number) => ({
		x: -c * ox + s * (oz + offset),
		y: -paving,
		z: -s * ox - c * (oz + offset),
		turn: -turn,
	});
	const lamps = {
		uLampAt: {
			value: Array.from({ length: LAMPS }, () => new Vector4(0, 0, 0, 0)),
		},
		uLampColour: { value: new Vector3() },
	};
	const level = t.values.tide - paving;
	return openStage(
		renderer,
		asked,
		{ cast: true, shaded: true, lines: true },
		{
			own: {
				sunset: 165,
				day: 1.35,
				night: { sky: 2.7, moon: 2.6 },
				moon: 0.46,
				least: [0.82, 0.88],
				shade: 0.82,
				lamps: 0.75,
			},
			finish: calm,
			middle: new Vector3(),
			clear: 1,
			far: 14000,
			grass: 0,
			surroundings: {
				name: "venice",
				beyond: 2.2,
				floor: [0.45, 0.42, 0.37],
				lamps: {
					glsl:
						lampsGlsl +
						"\nvec3 stageLamps(vec3 at,inout vec3 light,out vec3 way){return lampsAt(at,way);}",
					uniforms: lamps,
				},
			},
			shots: Object.values(venicePlan.as!(asked.values ?? {}).shots),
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
					fragmentShader: builtFragment(lighting, overhead).replace(
						"vec3 n = reliefNormal",
						`if(stuff==${stuffs.indexOf("cloth")})s.colour=vTint;
 if(at.y<.3)s.colour*=mix(vec3(.36,.59,.45),vec3(1.),smoothstep(-.65,.05,at.y+.16*noise2(at.xz*9.)));
 vec3 n = reliefNormal`,
					),
				});
				const here = street(t, put(0));
				const models = new BufferGeometry();
				const casts = [...here.build(), models];
				const drawn = [...casts];
				const blocks = [{ t, put: put(0) }];
				for (const i of [-1, 1]) {
					const neighbour = sectionOf(route, t.number + i);
					const place = put(i * length);
					blocks.push({ t: neighbour, put: place });
					drawn.push(...street(neighbour, place, true).build());
				}
				for (const geometry of drawn) scene.add(new Mesh(geometry, material));
				here.lights
					.sort((a, b) => a.lengthSq() - b.lengthSq())
					.slice(0, LAMPS)
					.forEach(({ x, y, z }, i) => lamps.uLampAt.value[i]!.set(x, y, z, 8));
				const { geometry, visible } = waterIn(blocks, level);
				const mirror = createMirrorWater(scene, uniforms, {
					geometry,
					level,
					near: [-180, -180, 180, 180],
					colours: { own: [0.13, 0.32, 0.29], lost: [1.2, 0.62, 0.47] },
				});
				let gone = false;
				return {
					groundAt,
					waterAt: () => level,
					casts,
					trees: () => ({ sorts: [], list: [], sheds: false }),
					async ready() {
						if (models.index || gone) return;
						const g = await modelGeometry(here.items, put(0));
						if (gone) {
							g.dispose();
							return;
						}
						models.setIndex(g.index);
						for (const [name, attr] of Object.entries(g.attributes))
							models.setAttribute(name, attr);
						models.computeBoundingSphere();
					},
					light(day) {
						lamps.uLampColour.value
							.set(1.05, 0.78, 0.47)
							.multiplyScalar(0.22 + day.night * 4.8);
					},
					water({ camera, standing, day }) {
						mirror.face.visible = visible(camera);
						if (!mirror.face.visible) return;
						mirror.wade(standing.flatMap(({ bulks }) => bulks));
						mirror.reflect(renderer, camera, sky.meshes, day.rain > 0.3);
					},
					dispose() {
						gone = true;
						for (const g of drawn) g.dispose();
						material.dispose();
						mirror.dispose();
					},
				};
			},
		},
	);
};
