/** All that may come next in a game, as lines that go up from its board: as many as there are, so that one sees which are too many. */
import {
	BufferAttribute,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	ShaderMaterial,
} from "three";
import { smooth, type V } from "../../algorithms/vector";
import { ink } from "./ink";
import type { Of } from "./plan";
import { cutting, type Own, placing, type Shown } from "./window";

type Game = {
	/** How many moves there are to choose from. */
	many: number;
	/** How far to either side the ends of the first ones are, and of those that go on from one of them; and how high up. */
	wide: readonly [number, number];
	high: readonly [number, number];
	/** How much of what is behind it a line of either kind covers. */
	covers: readonly [number, number];
	broad: readonly [number, number];
};
const games: Record<Of<"movetree", "game">, Game> = {
	chess: {
		many: 35,
		wide: [1.42, 0.036],
		high: [0.02, 0.86],
		covers: [0.95, 0.8],
		broad: [0.007, 0.0032],
	},
	go: {
		many: 250,
		wide: [1.6, 0.9],
		high: [-0.16, 1.06],
		covers: [0.8, 0.3],
		broad: [0.004, 0.0028],
	},
};
const FOOT = -0.62;
/** Of the first moves and of those after it, the one that is chosen in the end. */
const CHOSEN = [22, 16] as const;

const shaders = {
	vertexShader: /* glsl */ `
attribute vec4 iWay;
attribute vec4 iTold;
uniform float uSecond;
varying vec4 vColour;
${placing}
void main() {
	float t = clamp((uSecond - iTold.x) / 1.1, 0.0, 1.0);
	t = t * (2.0 - t);
	vec2 to = mix(iWay.xy, iWay.zw, t);
	vec2 way = normalize(iWay.zw - iWay.xy);
	vec2 at = mix(iWay.xy, to, position.x) + vec2(-way.y, way.x) * position.y * iTold.y;
	float gone = (uSecond - 4.4) / 2.2;
	float looked = iTold.w < 0.0 ? 0.0 : exp(-pow((gone - iTold.w) / 0.016, 2.0));
	float alpha = iTold.z * (t > 0.0 ? 1.0 : 0.0);
	// (No two beside each other are as light: so that one sees lines where there are many.)
	float light = 0.34 + 0.66 * fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
	vColour = vec4(mix(vec3(0.5, 0.63, 0.82) * light, vec3(1.0, 0.86, 0.6), min(1.0, looked)), min(1.0, alpha + looked));
	gl_Position = placed(vec3(at, -0.2));
}`,
	fragmentShader: /* glsl */ `
varying vec4 vColour;
${cutting}
void main() {
	cut();
	gl_FragColor = vColour;
}`,
};

const [WOOD, DARK]: readonly V[] = [
	[0.72, 0.6, 0.43],
	[0.4, 0.29, 0.22],
];
export function movetree(own: Own, game: Of<"movetree", "game">): Shown {
	const { many, wide, high, covers, broad } = games[game];
	const part = (i: number) => (2 * i) / (many - 1) - 1;
	const ends = Array.from({ length: many }, (_, i) => {
		const u = part(i);
		return [u * wide[0], high[0] - 0.12 * u * u] as const;
	});
	const chess = game === "chess";
	const all = ends.flatMap(([x, y], i) => [
		[0, FOOT, x, y, 0.1 + (0.5 * i) / many, broad[0], covers[0], -1],
		...ends.map((_, k) => [
			x,
			y,
			x + part(k) * wide[1],
			high[1] - (chess ? 0.1 * part(i) ** 2 : 0),
			1.7 + (0.9 * i) / many + (0.3 * k) / many,
			broad[1],
			covers[1],
			chess ? (i * many + k) / (many * many) : -1,
		]),
	]);
	const geometry = new InstancedBufferGeometry();
	geometry.setAttribute(
		"position",
		new BufferAttribute(
			new Float32Array([0, -0.5, 0, 1, -0.5, 0, 1, 0.5, 0, 0, 0.5, 0]),
			3,
		),
	);
	geometry.setIndex([0, 1, 2, 0, 2, 3]);
	const put = (name: string, from: number) => {
		const list = new Float32Array(all.length * 4);
		for (const [i, one] of all.entries())
			list.set(one.slice(from, from + 4), i * 4);
		geometry.setAttribute(name, new InstancedBufferAttribute(list, 4));
	};
	put("iWay", 0);
	put("iTold", 4);
	geometry.instanceCount = all.length;
	const second = { value: 0 };
	const material = new ShaderMaterial({
		...shaders,
		uniforms: { uDeep: own.uDeep, uSecond: second },
		transparent: true,
		depthWrite: false,
	});
	const lines = new Mesh(geometry, material);
	const sheet = ink(own, 900);
	/** A place on the board, which lies there as it is seen from before it. */
	const onBoard = (u: number, v: number) => {
		const k = 0.5 + 0.12 * (1 - v);
		return [u * k, -0.92 + 0.3 * v * (1.08 - 0.08 * v)] as const;
	};
	const board = () => {
		const cell = (u: number, v: number, w: number, colour: V) =>
			sheet.poly(
				[
					onBoard(u, v),
					onBoard(u + w, v),
					onBoard(u + w, v + w / 2),
					onBoard(u, v + w / 2),
				],
				colour,
			);
		sheet.poly(
			[
				onBoard(-1.08, -0.04),
				onBoard(1.08, -0.04),
				onBoard(1.08, 1.05),
				onBoard(-1.08, 1.05),
			],
			chess ? DARK! : WOOD!,
		);
		if (chess) {
			for (let i = 0; i < 64; i++)
				if ((i + Math.floor(i / 8)) % 2 === 0)
					cell(-1 + (i % 8) / 4, Math.floor(i / 8) / 8, 0.25, WOOD!);
			return;
		}
		for (let i = 0; i < 19; i++) {
			const u = i / 9 - 1;
			sheet.line(onBoard(u, 0), onBoard(u, 1), 0.003, DARK!);
			sheet.line(onBoard(-1, i / 18), onBoard(1, i / 18), 0.003, DARK!);
		}
	};
	return {
		objects: [lines, sheet.object],
		set(t) {
			second.value = t;
			sheet.clear(0.2);
			board();
			const chosen = chess ? smooth(6.8, 7.6, t) : 0;
			if (chosen) {
				const [x, y] = ends[CHOSEN[0]]!;
				const top = [
					x + part(CHOSEN[1]) * wide[1],
					high[1] - 0.1 * part(CHOSEN[0]) ** 2,
				] as const;
				const gold: V = [1, 0.78, 0.4];
				const [first, then] = [
					Math.min(1, chosen * 2),
					Math.max(0, chosen * 2 - 1),
				];
				sheet.line(
					[0, FOOT],
					[x * first, FOOT + (y - FOOT) * first],
					0.022,
					gold,
				);
				if (then)
					sheet.line(
						[x, y],
						[x + (top[0] - x) * then, y + (top[1] - y) * then],
						0.022,
						gold,
					);
				sheet.disc(x, y, 0.03 * first, gold);
				sheet.glow(...top, 0.16, gold, 0.5 * then);
				sheet.disc(...top, 0.036 * then, gold);
			}
			sheet.done();
		},
		dispose() {
			geometry.dispose();
			material.dispose();
			sheet.dispose();
		},
	};
}
