/** The corner market, its avenue and the neighbouring blocks. See docs/american-city.md. */
import {
	DoubleSide,
	PlaneGeometry,
	Mesh,
	ShaderMaterial,
	Vector2,
	Vector3,
	Vector4,
} from "three";
import { americanCity } from "../../algorithms/american-city";
import { cityShape } from "../../algorithms/american-city/fronts";
import { roadVertex, roadFragment } from "../../parts/american-city/road";
import { netFragment, streetFragment } from "../../parts/american-city/glsl";
import { DROP, heightAt } from "../../algorithms/american-city/street";
import type { Built } from "../../algorithms/house/pieces";
import { wordsOn } from "../../algorithms/station";
import { builtVertex } from "../../parts/grounds/built";
import { LAMPS, lampsGlsl } from "../../parts/grounds/lamps";
import { panesFragment } from "../../parts/grounds/panes";
import { builtGeometry } from "../../parts/grounds/shape";
import { calm } from "../../parts/post";
import { lettersFor } from "../../parts/writing/load";
import type { MakeStage } from "../../player/drawn";
import { openStage } from "../open";
import { lighting } from "../open-light";
import { createLying, overhead } from "../open-lying";
import { blocks, streetProps } from "./draw";
import { cornerPlan } from "./plan";

const geometry = (shape: Built) =>
	builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]);
export const americanCorner: MakeStage = (renderer, asked) => {
	const city = americanCity(asked.values ?? {}, asked.seed);
	const plan = cornerPlan(city);
	// Zelkova, maple and ginkgo, chosen independently of which trees the sheds displace.
	const sorts = [1, 9, 13];
	const groundAt = (x: number, z: number) => heightAt(city.roads, x, z);
	const rows = Array.from({ length: LAMPS }, () => new Vector2());
	const tubes = city.sheds.map(({ row, pitch, lights, avenue }, i) => {
		rows[i]!.set(avenue ? -pitch : pitch, lights - 1);
		return new Vector4(...row, 6.1);
	});
	const lamps = {
		uLampAt: {
			value: tubes.concat(
				city.lamps
					.toSorted((a, b) => Math.hypot(...a) - Math.hypot(...b))
					.slice(0, LAMPS - tubes.length)
					.map((p) => new Vector4(...p, p[1] > 4 ? 10 : 5.5)),
			),
		},
		uLampRow: { value: rows },
		uLampColour: { value: new Vector3() },
	};
	return openStage(
		renderer,
		asked,
		{ cast: true, lines: true, shaded: true },
		{
			own: {
				sunset: 125,
				turned: 326,
				day: 1.15,
				least: [0.85, 0.8],
				shade: 0.46,
				night: { sky: 2.1, moon: 1.65 },
				moon: 0.46,
				lamps: 0.74,
			},
			finish: {
				...calm,
				shade: { strength: 0.55, wide: 0.88, reach: 46, even: true },
			},
			clear: 0.45,
			far: 1800,
			grass: 0,
			middle: new Vector3(-4, 0, 0),
			surroundings: {
				name: "american-corner",
				beyond: 2,
				floor: [0.5, 0.48, 0.44],
				lamps: {
					uniforms: lamps,
					glsl:
						lampsGlsl +
						"\nvec3 stageLamps(vec3 at, inout vec3 light, out vec3 way){return lampsAt(at,way);}",
				},
			},
			shots: Object.values(plan.shots),
			sorts,
			land({ scene, shared }) {
				const uniforms = Object.assign(shared, lamps);
				const { shape, panes, net, lines, blocks: groups } = cityShape(city);
				const looks = new ShaderMaterial({
					uniforms,
					vertexShader: builtVertex,
					fragmentShader: streetFragment(lighting, overhead),
				});
				const town = new Mesh(geometry(shape), looks);
				const road = new Mesh(
					new PlaneGeometry(1100, 1100)
						.rotateX(-Math.PI / 2)
						.translate(0, -DROP, 0),
					new ShaderMaterial({
						uniforms,
						vertexShader: roadVertex,
						fragmentShader: roadFragment(city.roads, lighting, overhead),
					}),
				);
				const glass = new Mesh(
					geometry(panes),
					new ShaderMaterial({
						uniforms,
						vertexShader: builtVertex,
						fragmentShader: panesFragment(lighting, overhead),
						transparent: true,
						depthWrite: false,
						side: DoubleSide,
					}),
				);
				const [near, far] = blocks(groups, uniforms);
				const props = streetProps(city.props, uniforms);
				const lying = createLying(scene, uniforms, {
					plan: { seed: city.seed, scenery: { snow: 0, puddles: 0.56 } },
					walks: plan,
					land: {
						at: groundAt,
						stands: groundAt,
						over: groundAt,
						dry: () => 1,
						paved: () => 1,
						woods: () => 0,
					},
					town: town.geometry,
					clear: glass.geometry,
					leaves: [],
				});
				const drawn = [town, glass, near, far, road];
				const scrim = new ShaderMaterial({
					uniforms,
					vertexShader: builtVertex,
					fragmentShader: netFragment(lighting),
					transparent: true,
					depthWrite: false,
					side: DoubleSide,
				});
				if (net.index.length) drawn.push(new Mesh(geometry(net), scrim));
				scene.add(...drawn);
				let gone = false,
					written = false;
				return {
					groundAt,
					waterAt: () => -Infinity,
					casts: [town.geometry, near.geometry, props.shadow],
					over: lying.over,
					trees: () => ({
						sorts,
						sheds: false,
						list: city.trees.map((it) => ({
							...it,
							model: sorts[Math.floor(it.seed * sorts.length)]!,
							y: -0.09,
							shade: 0.67 + it.turn * 0.031,
						})),
					}),
					async ready() {
						if (gone || written) return;
						const [letters] = await Promise.all([
							lettersFor("neat", lines.map((it) => it.words).join("")),
							props.ready(),
						]);
						if (gone || written) return;
						written = true;
						const text = new Mesh(geometry(wordsOn(lines, letters)), looks);
						drawn.push(text);
						scene.add(text, ...props.meshes);
					},
					light(day) {
						lamps.uLampColour.value
							.set(1, 0.74, 0.46)
							.multiplyScalar(0.16 + 2.3 * day.night);
						lying.set(day);
					},
					water({ camera, day }) {
						lying.reflect(renderer, camera, day, [], () => {});
					},
					dispose() {
						gone = true;
						scene.remove(...drawn, ...props.meshes);
						props.dispose();
						lying.dispose();
						for (const it of drawn) it.geometry.dispose();
						road.material.dispose();
						looks.dispose();
						glass.material.dispose();
						scrim.dispose();
						near.material.dispose();
					},
				};
			},
		},
	);
};
