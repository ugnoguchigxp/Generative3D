/** 形、色、紙の絵、画の上の札。どの場所でも使う物だけを置く。 */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, mix } from "../ease";

export type V3 = readonly [number, number, number];
export type View = { eye: V3; to: V3; fov: number; roll?: number };
export type Pen = CanvasRenderingContext2D;
/** 画の約束。黄土は川の泥、灰は海の底、青は海。 */
export const tones = {
	mud: "#b89457",
	wet: "#a07c45",
	sea: "#4f7f93",
	bed: "#8d9190",
	rock: "#8a8478",
	land: "#a0705a",
	low: "#6f7362",
	deep: "#5b5450",
	paper: "#e9dfc6",
	ink: "#26221f",
} as const;

export const mix3 = (a: V3, b: V3, u: number): V3 => [
	mix(a[0], b[0], u),
	mix(a[1], b[1], u),
	mix(a[2], b[2], u),
];
export const dolly = (a: View, b: View, u: number): View => ({
	eye: mix3(a.eye, b.eye, u),
	to: mix3(a.to, b.to, u),
	fov: mix(a.fov, b.fov, u),
	roll: mix(a.roll ?? 0, b.roll ?? 0, u),
});

/** 種から決まる乱数。 */
export function rolls(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const hash = (x: number, y: number) => {
	let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** なめらかな乱れ。0から1。 */
export function noise(x: number, y: number) {
	const [i, j] = [Math.floor(x), Math.floor(y)];
	const [p, q] = [x - i, y - j];
	const [u, v] = [p * p * (3 - 2 * p), q * q * (3 - 2 * q)];
	return mix(
		mix(hash(i, j), hash(i + 1, j), u),
		mix(hash(i, j + 1), hash(i + 1, j + 1), u),
		v,
	);
}
export const rough = (x: number, y: number) =>
	0.55 * noise(x, y) +
	0.28 * noise(x * 2.1 + 7.3, y * 2.1) +
	0.17 * noise(x * 4.3, y * 4.3 + 1.7);
export const soft = (a: number, b: number, t: number) => {
	const u = clamp((t - a) / (b - a));
	return u * u * (3 - 2 * u);
};

export const box = (w: number, h: number, d: number) =>
	new T.BoxGeometry(w, h, d);
export const rod = (round: number, high: number, sides = 20, top = round) =>
	new T.CylinderGeometry(top, round, high, sides);
export const ball = (round: number, sides = 24) =>
	new T.SphereGeometry(round, sides, Math.ceil(sides * 0.7));
export const turned = (
	line: readonly (readonly [number, number])[],
	sides = 40,
) =>
	new T.LatheGeometry(
		line.map((p) => new T.Vector2(...p)),
		sides,
	);
/** a から b へ渡した棒。 */
export function bar(a: V3, b: V3, round: number, end = round, sides = 12) {
	const [from, to] = [new T.Vector3(...a), new T.Vector3(...b)];
	const way = to.clone().sub(from);
	return rod(round, way.length(), sides, end)
		.applyQuaternion(
			new T.Quaternion().setFromUnitVectors(
				new T.Vector3(0, 1, 0),
				way.clone().normalize(),
			),
		)
		.translate(...from.add(to).multiplyScalar(0.5).toArray());
}
/** 通る点と、そこの太さの組をたどる管。 */
export function tube(points: readonly V3[], round: (u: number) => number) {
	const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
	const many = points.length * 8;
	const made = new T.TubeGeometry(curve, many, 1, 14, false);
	const at = made.getAttribute("position");
	for (let i = 0; i <= many; i++) {
		const c = curve.getPointAt(i / many);
		const r = round(i / many);
		for (let j = 0; j <= 14; j++) {
			const k = i * 15 + j;
			at.setXYZ(
				k,
				c.x + (at.getX(k) - c.x) * r,
				c.y + (at.getY(k) - c.y) * r,
				c.z + (at.getZ(k) - c.z) * r,
			);
		}
	}
	made.computeVertexNormals();
	return made;
}
/** 形を一つにまとめる。色を付けた物は、色も残る。 */
export function joined(parts: readonly T.BufferGeometry[]) {
	const flat = parts.map((it) => {
		const one = it.index ? it.toNonIndexed() : it.clone();
		for (const name of Object.keys(one.attributes))
			if (!/position|normal|color/.test(name)) one.deleteAttribute(name);
		return one;
	});
	const all = mergeGeometries(flat);
	for (const it of [...flat, ...parts]) it.dispose();
	return all;
}
export function tinted(shape: T.BufferGeometry, colour: string) {
	const rgb = new T.Color(colour).toArray();
	const many = shape.getAttribute("position").count;
	shape.setAttribute(
		"color",
		new T.BufferAttribute(
			Float32Array.from({ length: many * 3 }, (_, i) => rgb[i % 3]!),
			3,
		),
	);
	return shape;
}
/** 面を網で張る。`at` は 0〜1 の二つの値から点を返す。 */
export function woven(
	across: number,
	along: number,
	at: (u: number, v: number) => V3,
	colour?: (u: number, v: number, p: V3) => T.Color,
) {
	const p: number[] = [];
	const uv: number[] = [];
	const c: number[] = [];
	const index: number[] = [];
	for (let j = 0; j <= along; j++)
		for (let i = 0; i <= across; i++) {
			const [u, v] = [i / across, j / along];
			const q = at(u, v);
			p.push(...q);
			uv.push(u, v);
			if (colour) c.push(...colour(u, v, q).toArray());
			if (i < across && j < along) {
				const k = j * (across + 1) + i;
				index.push(k, k + 1, k + across + 2, k, k + across + 2, k + across + 1);
			}
		}
	const it = new T.BufferGeometry();
	it.setAttribute("position", new T.Float32BufferAttribute(p, 3));
	it.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
	if (colour) it.setAttribute("color", new T.Float32BufferAttribute(c, 3));
	it.setIndex(index);
	it.computeVertexNormals();
	return it;
}
export function mesh(shape: T.BufferGeometry, material: T.Material) {
	const it = new T.Mesh(shape, material);
	it.castShadow = it.receiveShadow = true;
	return it;
}
export const plain = (color: string, roughness = 0.85, more = {}) =>
	new T.MeshStandardMaterial({ color, roughness, ...more });

/** 岩、土、木、ろう。場所の座標から肌を描き、細かいでこぼこも同じ乱れで付ける。 */
const skin = /* glsl */ `
float h3(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){return .53*n3(p)+.27*n3(p*2.13+4.1)+.13*n3(p*4.41+9.7)+.07*n3(p*9.2);}`;
type Skinned = {
	/** `vec3 c`（元の色）と `vec3 p`（場所）を読み、c と、でこぼこ `float b` を書き換える GLSL。 */
	paint: string;
	bump?: number;
	uniforms?: Record<string, T.IUniform>;
	/** 動く物では、置いた所でなく、その物の中の座標で描く。 */
	own?: boolean;
	/** 頂点に付けた値を、面の側へ渡す。 */
	carry?: string;
	roughness?: number;
} & Omit<T.MeshStandardMaterialParameters, "roughness">;
export function skinned({
	paint,
	bump = 0,
	uniforms = {},
	own,
	carry = "",
	...rest
}: Skinned) {
	const it = new T.MeshStandardMaterial({ roughness: 0.92, ...rest });
	const kinds = Object.entries(uniforms)
		.map(([name, { value }]) =>
			typeof value === "number"
				? `uniform float ${name};`
				: value instanceof T.Color || value instanceof T.Vector3
					? `uniform vec3 ${name};`
					: `uniform sampler2D ${name};`,
		)
		.join("");
	const passed = carry
		.split(",")
		.filter(Boolean)
		.map((name) => [name, `v_${name}`] as const);
	it.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace(
				"#include <common>",
				`#include <common>\nvarying vec3 vAt;${passed.map(([a, v]) => `attribute float ${a};varying float ${v};`).join("")}`,
			)
			.replace(
				"#include <begin_vertex>",
				`#include <begin_vertex>
vec4 spot=vec4(transformed,1.);
#ifdef USE_INSTANCING
spot=instanceMatrix*spot;
#endif
vAt=${own ? "spot.xyz" : "(modelMatrix*spot).xyz"};${passed.map(([a, v]) => `${v}=${a};`).join("")}`,
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				`#include <common>\nvarying vec3 vAt;${passed.map(([, v]) => `varying float ${v};`).join("")}${kinds}${skin}\nfloat bumped=0.;`,
			)
			.replace(
				"#include <color_fragment>",
				`#include <color_fragment>\n{vec3 c=diffuseColor.rgb;vec3 p=vAt;float b=0.;${paint}\ndiffuseColor.rgb=c;bumped=b;}`,
			)
			.replace(
				"#include <normal_fragment_maps>",
				`#include <normal_fragment_maps>
{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
 vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);
 float bx=dFdx(bumped),by=dFdy(bumped);
 vec3 g=sign(det)*(bx*r1+by*r2)*${bump.toFixed(4)};
 normal=normalize(abs(det)*normal-g);}`,
			);
	};
	it.customProgramCacheKey = () => paint + bump + carry + kinds + !!own;
	return it;
}
/** 木目。いちばん長い向きは `way` で決める。 */
export const wooden = (
	color: string,
	way: "x" | "y" | "z" = "x",
	roughness = 0.7,
) => {
	const [a, b] =
		way === "x"
			? ["p.x", "p.yz"]
			: way === "y"
				? ["p.y", "p.xz"]
				: ["p.z", "p.xy"];
	return skinned({
		color,
		roughness,
		own: true,
		bump: 0.0009,
		paint: `vec2 q=${b};float w=n3(vec3(${a}*1.3,q*7.));float v=n3(vec3(${a}*2.2,(q+w*.03)*62.))*.6+n3(vec3(${a}*6.,(q+w*.03)*170.))*.4;
c*=.78+.4*v;c*=.9+.2*w;b=v;`,
	});
};

/** 絵を描いた面。 */
export function painted(
	wide: number,
	high: number,
	run: (c: Pen, wide: number, high: number) => void,
) {
	const canvas = document.createElement("canvas");
	canvas.width = wide;
	canvas.height = high;
	run(canvas.getContext("2d")!, wide, high);
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 8;
	return map;
}
export const sans = `"Hiragino Sans","Yu Gothic",sans-serif`;
export const serif = `"Hiragino Mincho ProN","Yu Mincho","Songti SC",serif`;
export function faded(c: Pen, alpha: number, run: () => void) {
	if (alpha <= 0.002) return;
	c.save();
	c.globalAlpha *= Math.min(1, alpha);
	run();
	c.restore();
}
/** 画の上の、場所と年の札。字の下に、うすい影を敷く。 */
export function tag(
	c: Pen,
	text: string,
	[x, y]: readonly [number, number],
	alpha = 1,
	{ size = 44, align = "left" as CanvasTextAlign, colour = "#f4eedf" } = {},
) {
	faded(c, alpha, () => {
		c.font = `600 ${size}px ${sans}`;
		c.textAlign = align;
		c.textBaseline = "middle";
		c.shadowColor = "rgba(16,18,24,.85)";
		c.shadowBlur = size * 0.36;
		c.lineJoin = "round";
		c.strokeStyle = "rgba(24,26,32,.62)";
		c.lineWidth = size * 0.15;
		c.strokeText(text, x, y);
		c.shadowBlur = 0;
		c.fillStyle = colour;
		c.fillText(text, x, y);
	});
}
/** 札から物へ引く、細い線。 */
export function pointer(
	c: Pen,
	from: readonly [number, number],
	to: readonly [number, number],
	alpha = 1,
	colour = "#f4eedf",
) {
	faded(c, alpha, () => {
		for (const [wide, tone] of [
			[7, "rgba(24,26,32,.55)"],
			[3, colour],
		] as const) {
			c.strokeStyle = tone;
			c.lineWidth = wide;
			c.beginPath();
			c.moveTo(...from);
			c.lineTo(...to);
			c.stroke();
		}
		c.fillStyle = colour;
		c.beginPath();
		c.arc(...to, 6, 0, 7);
		c.fill();
	});
}
/** 向きのある、太い矢。 */
export function arrow(
	c: Pen,
	from: readonly [number, number],
	to: readonly [number, number],
	alpha = 1,
	colour = "#f6dfab",
	size = 7,
) {
	const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
	faded(c, alpha, () => {
		c.lineCap = c.lineJoin = "round";
		for (const [wide, tone] of [
			[size * 2, "rgba(20,22,28,.55)"],
			[size, colour],
		] as const) {
			c.strokeStyle = tone;
			c.lineWidth = wide;
			c.beginPath();
			c.moveTo(...from);
			c.lineTo(...to);
			for (const s of [-1, 1]) {
				c.moveTo(...to);
				c.lineTo(
					to[0] - Math.cos(a + 0.62 * s) * size * 5,
					to[1] - Math.sin(a + 0.62 * s) * size * 5,
				);
			}
			c.stroke();
		}
	});
}
/** 画のふちを、うすく落とす。 */
export function edge(c: Pen, much = 0.32) {
	const g = c.createRadialGradient(960, 520, 520, 960, 540, 1180);
	g.addColorStop(0, "rgba(14,14,20,0)");
	g.addColorStop(1, `rgba(14,14,20,${much})`);
	c.fillStyle = g;
	c.fillRect(0, 0, 1920, 1080);
}
export function letGo(root: T.Object3D) {
	root.traverse((it) => {
		// 水にうつる絵の、描き先。
		if ("getRenderTarget" in it && "dispose" in it)
			(it as { dispose(): void }).dispose();
		if (
			it instanceof T.Mesh ||
			it instanceof T.Sprite ||
			it instanceof T.Line ||
			it instanceof T.Points
		) {
			it.geometry.dispose();
			for (const material of [it.material].flat()) {
				for (const value of Object.values(material))
					if (value instanceof T.Texture) value.dispose();
				material.dispose();
			}
		}
	});
}
