/** 数を見せる道具に共通の、形・塗り・字の作り方。どれもメートル。 */
import * as T from "three";
import type { Mesh as Shape } from "../../src/algorithms/mesh";
import { randomOf } from "../../src/algorithms/random";
import {
	floored,
	floorGeometry,
	floorValues,
} from "../../src/parts/floors/three";
import { type StuffName, stuffOf } from "../../src/parts/household/kinds";
import type { Part, Thing } from "../../src/things/kit/thing";
import { colourAt, coloursOf, cutFor } from "../../src/things/kit/washes";

export const clamp = (v: number, low = 0, high = 1) =>
	Math.max(low, Math.min(high, v));
export const smooth = (from: number, to: number, t: number) => {
	const x = clamp((t - from) / (to - from));
	return x * x * (3 - 2 * x);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function shapeOf({ position, normal, index }: Shape) {
	const shape = new T.BufferGeometry();
	shape.setAttribute("position", new T.BufferAttribute(position, 3));
	shape.setAttribute("normal", new T.BufferAttribute(normal, 3));
	shape.setIndex(new T.BufferAttribute(index, 1));
	return shape;
}
/** 日用品の材料の表から作る塗り。模様は持たない。 */
export function paintOf(name: StuffName) {
	const { colour, rough, metal, hides } = stuffOf(name);
	return new T.MeshStandardMaterial({
		color: new T.Color().setRGB(
			...(colour.map((c) => c / 255) as [number, number, number]),
			T.SRGBColorSpace,
		),
		roughness: Math.max(0.3, rough),
		metalness: metal ? 0.6 : 0,
		...(hides !== undefined && { transparent: true, opacity: hides }),
	});
}
/** 画面で見える色。0 から 1。 */
const seen = (name: StuffName) =>
	stuffOf(name).colour.map((c) => c / 255) as [number, number, number];
/** 上に重ねた色のある部位。色の変わり目で切った形と、その角ごとの色。 */
function washed({ stuff, shape }: Part, washes: NonNullable<Part["washes"]>) {
	const cut = cutFor(shape, washes);
	const tones = coloursOf(cut, colourAt(stuff, washes, seen));
	const own = new T.Color();
	for (let i = 0; i < tones.length; i += 3)
		own
			.setRGB(tones[i]!, tones[i + 1]!, tones[i + 2]!, T.SRGBColorSpace)
			.toArray(tones, i);
	return { cut, tones };
}
/** 床や敷物の面。張り方、毛足、柄を持つ。 */
function laidOn(shape: Part["shape"], laid: NonNullable<Part["laid"]>) {
	const { uniforms, dispose } = floorValues(laid.surface, laid.tones.map(seen));
	const paint = new T.MeshStandardMaterial();
	floored(paint, laid.surface, uniforms);
	paint.addEventListener("dispose", dispose);
	return new T.Mesh(floorGeometry(shape), paint);
}
/** 部位を一つ、その色と柄で。 */
function pieceOf(part: Part) {
	const { stuff, shape, washes, laid } = part;
	if (laid) return laidOn(shape, laid);
	const paint = paintOf(stuff);
	if (!washes) return new T.Mesh(shapeOf(shape), paint);
	const { cut, tones } = washed(part, washes);
	const form = shapeOf(cut);
	form.setAttribute("color", new T.BufferAttribute(tones, 3));
	paint.color.set(0xffffff);
	paint.vertexColors = true;
	return new T.Mesh(form, paint);
}
/** 物の関数が返した物を、部位ごとの名前の付いた形にする。`without` の部位は作らない。 */
export function built(thing: Thing, without: readonly string[] = []) {
	const root = new T.Group();
	for (const part of thing.parts) {
		if (without.includes(part.name)) continue;
		const mesh = pieceOf(part);
		mesh.name = part.name;
		mesh.castShadow = mesh.receiveShadow = true;
		root.add(mesh);
	}
	return root;
}
/** 同じ所に何度も置くために、部位の色を角に焼いて、一つの形にする。床の柄は、角には焼けないので出ない。 */
export function baked(thing: Thing) {
	const parts = thing.parts.map((part) => {
		const { cut: shape = part.shape, tones = undefined } = part.washes
			? washed(part, part.washes)
			: {};
		return { stuff: part.stuff, shape, tones };
	});
	const count = parts.reduce((n, p) => n + p.shape.position.length, 0);
	const [position, normal, color] = [0, 1, 2].map(
		() => new Float32Array(count),
	) as [Float32Array, Float32Array, Float32Array];
	const index: number[] = [];
	let at = 0;
	for (const { stuff, shape, tones } of parts) {
		position.set(shape.position, at);
		normal.set(shape.normal, at);
		const own = paintOf(stuff).color;
		if (tones) color.set(tones, at);
		else
			for (let i = 0; i < shape.position.length; i += 3)
				own.toArray(color, at + i);
		for (const i of shape.index) index.push(i + at / 3);
		at += shape.position.length;
	}
	const whole = new T.BufferGeometry();
	whole.setAttribute("position", new T.BufferAttribute(position, 3));
	whole.setAttribute("normal", new T.BufferAttribute(normal, 3));
	whole.setAttribute("color", new T.BufferAttribute(color, 3));
	whole.setIndex(index);
	return whole;
}

type Pen = CanvasRenderingContext2D;
export const SANS = '"Hiragino Sans","Yu Gothic",sans-serif';
/** 字や絵を描いた面。 */
export function drawn(wide: number, high: number, draw: (pen: Pen) => void) {
	const canvas = Object.assign(document.createElement("canvas"), {
		width: wide,
		height: high,
	});
	const pen = canvas.getContext("2d")!;
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 8;
	const again = (how: (pen: Pen) => void) => {
		pen.clearRect(0, 0, wide, high);
		how(pen);
		map.needsUpdate = true;
	};
	again(draw);
	return { map, again };
}
/** 四角のまんなかに字を書く。はみ出すなら、横に縮める。 */
export function put(
	pen: Pen,
	text: string,
	[x, y]: readonly [number, number],
	size: number,
	{
		colour = "#26221d",
		heavy = 600,
		face = SANS,
		most,
	}: { colour?: string; heavy?: number; face?: string; most?: number } = {},
) {
	pen.font = `${heavy} ${size}px ${face}`;
	pen.textAlign = "center";
	pen.textBaseline = "alphabetic";
	pen.fillStyle = colour;
	// （書体ごとに字の高さが違うので、出来た字のまんなかを合わせる。）
	const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } =
		pen.measureText(text);
	pen.fillText(text, x, y + (up - down) / 2, most);
}

/** 二つの値から決まる、0〜1 の乱数の並び。 */
export const chances = (seed: number, many: number) => {
	const next = randomOf(seed);
	return Array.from({ length: many }, () => next());
};
/** 使い終えた形と塗りを放す。 */
export function released(root: T.Object3D) {
	const seen = new Set<{ dispose(): void }>();
	root.traverse((it) => {
		const { geometry, material } = it as Partial<T.Mesh>;
		if (it instanceof T.InstancedMesh) seen.add(it);
		if (geometry) seen.add(geometry);
		for (const own of [material ?? []].flat()) {
			seen.add(own);
			for (const value of Object.values(own))
				if (value instanceof T.Texture) seen.add(value);
			for (const { value } of Object.values(
				(own as Partial<T.ShaderMaterial>).uniforms ?? {},
			))
				if (value instanceof T.Texture) seen.add(value);
		}
	});
	for (const own of seen) own.dispose();
}
