/** The trees round a castle: the shared ones (../trees), whole near by and as pictures of themselves further off. */
import {
	CustomBlending,
	DoubleSide,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	MaxEquation,
	Mesh,
	OneFactor,
	type PerspectiveCamera,
	PlaneGeometry,
	type Scene,
	ShaderMaterial,
	Vector4,
	type IUniform,
	type WebGLRenderer,
	ZeroFactor,
} from "three";
import { type Sort, type Tree } from "../../algorithms/castle/woods";
import {
	cardCastFragment,
	cardCastVertex,
	cardFragment,
	cardVertex,
	GOES,
} from "../trees/far-glsl";
import { createTreeKit } from "../trees/kit";
import { Kind, modelOf } from "../trees/species";
import { closeTreeStock, type TreeStock } from "../trees/stock";
import { nearMap, wideMap } from "./light-glsl";

const models: Record<Sort, readonly number[]> = {
	oak: [modelOf(Kind.pedunculateOak, 0), modelOf(Kind.broad, 0)],
	ash: [modelOf(Kind.ash, 0)],
	birch: [modelOf(Kind.birch, 0)],
	poplar: [modelOf(Kind.poplar, 0)],
	willow: [modelOf(Kind.willow, 0)],
	spruce: [modelOf(Kind.cedar, 0), modelOf(Kind.cedar, 2)],
	larch: [modelOf(Kind.larch, 0)],
	pine: [modelOf(Kind.pine, 1)],
	cypress: [modelOf(Kind.cypress, 0)],
	olive: [modelOf(Kind.olive, 0)],
	laurel: [modelOf(Kind.laurel, 0)],
};
const roster = [...new Set(Object.values(models).flat())];
export type Trees = TreeStock;
/** The stock with nothing but `sorts` in it at first: the others are grown once a castle has them. */
export const growTrees = (sorts: Iterable<Sort>) =>
	closeTreeStock([...sorts].flatMap((sort) => models[sort]));

/** Within so many metres a tree stands there itself, but no more of them than so many; they are listed anew after so many metres. */
const [WHOLE, MANY, LISTED] = [30, 14, 2] as const;
/** And so far off they still cast a shadow near the eye. */
const SHADES = 70;
/**
 * Leaves tell by their alpha how much of a picture element they cover. In the water's picture (../floor-mirror.ts) alpha
 * tells where anything is at all: there what lies behind the leaves has to go on counting. (For the pictures of trees
 * alone: close by it would cost a third of a frame, and the few leaves there show no sky.)
 */
const covering = {
	blending: CustomBlending,
	blendSrc: OneFactor,
	blendDst: ZeroFactor,
	blendSrcAlpha: OneFactor,
	blendDstAlpha: OneFactor,
	blendEquationAlpha: MaxEquation,
} as const;
type Planted = Tree & {
	model: number;
	seed: number;
	shade: number;
	turn: number;
};

export function createWoods(
	renderer: WebGLRenderer,
	scene: Scene,
	shared: Record<string, IUniform>,
	casters: { near: Scene; wide: Scene },
	stock: TreeStock,
) {
	const kit = createTreeKit(scene, renderer, shared, stock, {
		roster,
		woods: nearMap,
		until: WHOLE + GOES + 1,
		finer: 2,
		sprigs: 0.4,
	});
	const quad = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
	const cards = new InstancedBufferGeometry();
	cards.setAttribute("position", quad.getAttribute("position"));
	cards.setIndex(quad.index);
	const nearest = { value: WHOLE as number };
	const defines = { MODELS: kit.count };
	const materials = {
		// (Further off than the map round the eye reaches they stand in the shadows of the wide one.)
		seen: new ShaderMaterial({
			uniforms: {
				...shared,
				uShadowMap: shared.uWideMap!,
				uShadowMatrix: shared.uWideMatrix!,
				uShadowStrength: shared.uWideStrength!,
				uCardNear: nearest,
				uHole: { value: new Vector4(1e9, 1e9, 1e9, 1e9) },
			},
			vertexShader: cardVertex,
			fragmentShader: cardFragment(wideMap),
			alphaToCoverage: true,
			...covering,
			defines,
		}),
		cast: new ShaderMaterial({
			uniforms: shared,
			vertexShader: cardCastVertex,
			fragmentShader: cardCastFragment,
			side: DoubleSide,
			defines,
		}),
	};
	for (const [material, into] of [
		[materials.seen, scene],
		[materials.cast, casters.wide],
	] as const) {
		const mesh = new Mesh(cards, material);
		mesh.frustumCulled = false;
		into.add(mesh);
	}
	cards.instanceCount = 0;
	for (const { caster } of kit.draws) if (caster) casters.near.add(caster);
	let planted: Planted[] = [];
	let listed = [Infinity, Infinity] as [number, number];
	let season = Number.NaN;
	function list(x: number, z: number) {
		listed = [x, z];
		const all = planted
			.map((t) => ({ t, off: Math.hypot(t.at[0] - x, t.at[2] - z) }))
			.filter(({ t, off }) => off < SHADES && kit.has(t.model))
			.sort((a, b) => a.off - b.off);
		const over = all[MANY]?.off ?? WHOLE + GOES;
		nearest.value = Math.max(4, Math.min(WHOLE, over - GOES));
		const until = nearest.value + GOES + 1 + LISTED;
		const whole = all.findIndex(({ off }) => off >= until);
		kit.plant(
			all.flatMap(({ t }) => [
				t.model,
				...t.at,
				t.high / kit.heightOf(t.model),
				t.turn,
				t.seed,
				t.shade,
			]),
			x,
			z,
			{ about: LISTED },
			8 * (whole < 0 ? all.length : whole),
		);
	}
	return {
		/** Plants the trees of one castle. */
		of(trees: readonly Tree[]) {
			const chance = (k: number, n: number) => {
				const v = Math.sin(k * 12.9898 + n * 78.233) * 43758.5453;
				return v - Math.floor(v);
			};
			planted = trees.map((tree, k) => {
				const own = models[tree.sort];
				return {
					...tree,
					model: own[Math.floor(chance(k, 1) * own.length)]!,
					seed: Math.floor(chance(k, 2) * 900),
					shade: 0.86 + 0.24 * chance(k, 3),
					turn: chance(k, 4) * 2 * Math.PI,
				};
			});
			kit.want(new Set(planted.map((t) => t.model)));
			const [at, kind] = [
				new Float32Array(4 * planted.length),
				new Float32Array(4 * planted.length),
			];
			for (const [k, t] of planted.entries()) {
				at.set([...t.at, t.high], 4 * k);
				kind.set([roster.indexOf(t.model), t.seed, t.shade, t.turn], 4 * k);
			}
			cards.dispose();
			cards.setAttribute("aAt", new InstancedBufferAttribute(at, 4));
			cards.setAttribute("aKind", new InstancedBufferAttribute(kind, 4));
			cards.instanceCount = planted.length;
			listed = [Infinity, Infinity];
		},
		/** Before each picture. Returns whether what casts their shadows has changed: more kinds of them have been grown. */
		ready(camera: PerspectiveCamera, now: number, clock: number) {
			const many = kit.draws.length;
			const all = kit.come(2);
			const more = kit.draws.length > many;
			for (const { caster } of kit.draws.slice(many))
				if (caster) casters.near.add(caster);
			if (now !== season || more) kit.season((season = now));
			const { x, z } = camera.position;
			if (more || Math.hypot(listed[0] - x, listed[1] - z) > LISTED) list(x, z);
			kit.paint("", clock, false);
			kit.closeUp(camera);
			return { more, all };
		},
		dispose() {
			kit.dispose();
			quad.dispose();
			cards.dispose();
			materials.seen.dispose();
			materials.cast.dispose();
		},
	};
}
