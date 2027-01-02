/** Flat shapes that give their own light, drawn anew for each picture: quads, discs, lines and words, what comes later before what was there. */
import {
	BufferAttribute,
	BufferGeometry,
	DynamicDrawUsage,
	Mesh,
	ShaderMaterial,
} from "three";
import { type Flat, meshOf, raised, solid } from "../../algorithms/solid";
import type { V } from "../../algorithms/vector";
import { type FontName, typeset } from "../../things/kit/typeset";
import { cutting, type Own, placing } from "./window";

const shaders = {
	vertexShader: /* glsl */ `
attribute vec4 aColour;
varying vec4 vColour;
${placing}
void main() {
	vColour = aColour;
	gl_Position = placed(position);
}`,
	fragmentShader: /* glsl */ `
varying vec4 vColour;
${cutting}
void main() {
	cut();
	gl_FragColor = vColour;
}`,
};

type Letters = { places: Flat[]; wide: number };
const known = new Map<string, Letters>();
/** Triangles of a word 1 high as its capitals are, its middle in the middle. */
function lettersOf(words: string, font: FontName): Letters {
	const key = `${font}:${words}`;
	const own = known.get(key);
	if (own) return own;
	const out = solid();
	const { drawings } = typeset({
		words,
		font,
		weight: 0,
		slant: 0,
		stretch: 1,
		spacing: 0,
		rows: 1,
		align: "middle",
		curve: 0,
	});
	for (const drawing of drawings)
		raised(out, drawing, [0, 0.01], { flush: true });
	const { position, normal, index } = meshOf(out);
	const places: Flat[] = [];
	// (Of what has been raised only the front is wanted.)
	for (let i = 0; i < index.length; i += 3) {
		const three = [0, 1, 2].map((k) => index[i + k]!);
		if (three.every((it) => normal[it * 3 + 2]! > 0.9))
			for (const it of three)
				places.push([position[it * 3]!, position[it * 3 + 1]!]);
	}
	const [xs, ys] = [0, 1].map((k) => places.map((it) => it[k]!)) as [
		number[],
		number[],
	];
	const [left, right] = [Math.min(...xs), Math.max(...xs)];
	const [low, high] = [Math.min(...ys), Math.max(...ys)];
	const made = {
		places: places.map(([x, y]): Flat => [
			(x - (left + right) / 2) / (high - low),
			(y - (low + high) / 2) / (high - low),
		]),
		wide: (right - left) / (high - low),
	};
	known.set(key, made);
	return made;
}

/** `most`: how many triangles there may be. */
export function ink(own: Own, most: number) {
	const position = new BufferAttribute(new Float32Array(most * 9), 3).setUsage(
		DynamicDrawUsage,
	);
	const colours = new BufferAttribute(new Float32Array(most * 12), 4).setUsage(
		DynamicDrawUsage,
	);
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", position);
	geometry.setAttribute("aColour", colours);
	const material = new ShaderMaterial({
		...shaders,
		uniforms: { uDeep: own.uDeep },
		transparent: true,
		depthWrite: false,
	});
	const object = new Mesh(geometry, material);
	let many = 0;
	let deep = 0;
	const corner = (x: number, y: number, [r, g, b]: V, a: number) => {
		if (many >= most * 3) return;
		position.setXYZ(many, x, y, deep);
		colours.setXYZW(many++, r, g, b, a);
	};
	const three = (a: Flat, b: Flat, c: Flat, colour: V, alpha: number) => {
		for (const it of [a, b, c]) corner(...it, colour, alpha);
	};
	const it = {
		object,
		/** Nothing is there; what comes next lies so deep in the picture, -0.5 to 0.5. */
		clear(at = 0) {
			many = 0;
			deep = at;
		},
		at(next: number) {
			deep = next;
		},
		poly(places: readonly Flat[], colour: V, alpha = 1) {
			for (let i = 2; i < places.length; i++)
				three(places[0]!, places[i - 1]!, places[i]!, colour, alpha);
		},
		box(
			x: number,
			y: number,
			wide: number,
			high: number,
			colour: V,
			alpha = 1,
		) {
			const [a, b] = [wide / 2, high / 2];
			it.poly(
				[
					[x - a, y - b],
					[x + a, y - b],
					[x + a, y + b],
					[x - a, y + b],
				],
				colour,
				alpha,
			);
		},
		disc(
			x: number,
			y: number,
			round: number,
			colour: V,
			alpha = 1,
			sides = 20,
		) {
			it.poly(
				Array.from({ length: sides }, (_, i): Flat => {
					const a = (2 * Math.PI * i) / sides;
					return [x + round * Math.cos(a), y + round * Math.sin(a)];
				}),
				colour,
				alpha,
			);
		},
		/** A light with no edge. */
		glow(x: number, y: number, round: number, colour: V, alpha = 1) {
			const sides = 14;
			for (let i = 0; i < sides; i++) {
				const [a, b] = [i, i + 1].map((k) => (2 * Math.PI * k) / sides) as [
					number,
					number,
				];
				corner(x, y, colour, alpha);
				corner(x + round * Math.cos(a), y + round * Math.sin(a), colour, 0);
				corner(x + round * Math.cos(b), y + round * Math.sin(b), colour, 0);
			}
		},
		line(a: Flat, b: Flat, wide: number, colour: V, alpha = 1) {
			const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
			const [x, y] = [
				(-(b[1] - a[1]) / long) * (wide / 2),
				((b[0] - a[0]) / long) * (wide / 2),
			];
			it.poly(
				[
					[a[0] - x, a[1] - y],
					[b[0] - x, b[1] - y],
					[b[0] + x, b[1] + y],
					[a[0] + x, a[1] + y],
				],
				colour,
				alpha,
			);
		},
		/** So high as its capitals are, about its middle, and drawn together to so much of its breadth. */
		words(
			words: string,
			x: number,
			y: number,
			high: number,
			colour: V,
			{ alpha = 1, across = 1, font = "round" as FontName } = {},
		) {
			const { places } = lettersOf(words, font);
			for (const [a, b] of places)
				corner(x + a * high * across, y + b * high, colour, alpha);
		},
		/** All that has been drawn since is what is seen. */
		done() {
			geometry.setDrawRange(0, many);
			for (const list of [position, colours]) list.needsUpdate = true;
		},
		dispose() {
			geometry.dispose();
			material.dispose();
		},
	};
	return it;
}
export type Ink = ReturnType<typeof ink>;
