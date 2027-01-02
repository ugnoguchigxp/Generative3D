import {
	Float32BufferAttribute,
	InstancedBufferGeometry,
	InstancedBufferAttribute,
	Mesh,
	Scene,
	ShaderMaterial,
	Vector4,
	type PerspectiveCamera,
	type WebGLRenderer,
	type IUniform,
} from "three";
import { cardFragment, cardVertex, GOES } from "../trees/far-glsl";
import { Kind, modelOf } from "../trees/species";
import { createTreeKit } from "../trees/kit";
import { closeTreeStock, type TreeStock } from "../trees/stock";
import { streetShadowMap } from "../town/light-glsl";
import type { Planting } from "../../algorithms/european-town/details";

const models = {
	oak: modelOf(Kind.pedunculateOak, 0),
	ash: modelOf(Kind.ash, 0),
	cypress: modelOf(Kind.cypress, 0),
	olive: modelOf(Kind.olive, 0),
};
const roster = Object.values(models);
export const growStreetTrees = () => closeTreeStock(roster);
const near = 29,
	until = near + GOES + 1;
export function avenue(
	renderer: WebGLRenderer,
	uniforms: Record<string, IUniform>,
	stock: TreeStock,
	casters: Scene,
) {
	const scene = new Scene();
	const kit = createTreeKit(scene, renderer, uniforms, stock, {
		roster,
		woods: streetShadowMap,
		until,
		finer: 2,
		sprigs: 0.5,
	});
	for (const { caster } of kit.draws) if (caster) casters.add(caster);
	const far = new InstancedBufferGeometry();
	far.setAttribute(
		"position",
		new Float32BufferAttribute(
			[-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0],
			3,
		),
	);
	far.setIndex([0, 1, 2, 0, 2, 3]);
	const cards = new Mesh(
		far,
		new ShaderMaterial({
			uniforms: {
				...uniforms,
				uCardNear: { value: near },
				uHole: { value: new Vector4(1, 1, -1, -1) },
			},
			vertexShader: cardVertex,
			fragmentShader: cardFragment(streetShadowMap),
			defines: { MODELS: kit.count },
			alphaToCoverage: true,
		}),
	);
	cards.frustumCulled = false;
	scene.add(cards);
	let capacity = 0;
	let at: InstancedBufferAttribute, kind: InstancedBufferAttribute;
	let season = NaN;
	let lastX = Infinity,
		lastZ = Infinity;
	let listed: Planting[] = [];
	return {
		scene,
		change(trees: Planting[]) {
			listed = trees;
			if (trees.length > capacity) {
				if (capacity) far.dispose();
				capacity = Math.max(128, trees.length * 2);
				at = new InstancedBufferAttribute(new Float32Array(4 * capacity), 4);
				kind = new InstancedBufferAttribute(new Float32Array(4 * capacity), 4);
				far.setAttribute("aAt", at);
				far.setAttribute("aKind", kind);
			}
			trees.forEach(({ at: p, tall, sort, seed, shade, turn }, i) => {
				at.set([...p, tall], 4 * i);
				kind.set([roster.indexOf(models[sort]), seed, shade, turn], 4 * i);
			});
			if (trees.length) at.needsUpdate = kind.needsUpdate = true;
			far.instanceCount = trees.length;
			cards.visible = trees.length > 0;
			lastX = Infinity;
		},
		draw(time: number, clock: number, camera: PerspectiveCamera) {
			const { x, z } = camera.position;
			if (time !== season) kit.season((season = time));
			if (Math.hypot(lastX - x, lastZ - z) > 2) {
				const full: number[] = [],
					shadow: number[] = [];
				for (const {
					at: [a, b, c],
					sort,
					tall,
					seed,
					turn,
					shade,
				} of listed) {
					const off = Math.hypot(a - x, c - z);
					if (off > 75) continue;
					const model = models[sort];
					(off < until + 2 ? full : shadow).push(
						model,
						a,
						b,
						c,
						tall / kit.heightOf(model),
						turn,
						seed,
						shade,
					);
				}
				kit.plant([...full, ...shadow], x, z, { about: 2 }, full.length);
				lastX = x;
				lastZ = z;
			}
			kit.closeUp(camera);
			kit.paint("", clock, false);
		},
		dispose() {
			for (const { caster } of kit.draws) caster?.removeFromParent();
			kit.dispose();
			far.dispose();
			cards.material.dispose();
			scene.removeFromParent();
		},
	};
}
