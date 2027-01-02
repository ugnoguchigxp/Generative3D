/** Strings drawn as bands of light with a dark edge: one that is worked out anew for each picture, and walls of many small ones. */
import {
	AdditiveBlending,
	BufferAttribute,
	BufferGeometry,
	DynamicDrawUsage,
	Group,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	ShaderMaterial,
	type IUniform,
	Vector2,
} from "three";
import { hash, randomOf } from "../../algorithms/random";
import { mix, type V } from "../../algorithms/vector";
import { EACH, type Folding } from "./fold";
import { cutting, type Own, placing } from "./window";

/** From one end of a string to the other. */
const COLOURS: readonly V[] = [
	[0.42, 0.56, 0.78],
	[0.42, 0.7, 0.72],
	[0.72, 0.76, 0.5],
	[0.93, 0.72, 0.42],
	[0.86, 0.5, 0.4],
];
export const colourAt = (u: number): V => {
	const at = Math.min(
		COLOURS.length - 1.001,
		Math.max(0, u) * (COLOURS.length - 1),
	);
	const i = Math.floor(at);
	return [0, 1, 2].map((k) =>
		mix(COLOURS[i]![k]!, COLOURS[i + 1]![k]!, at - i),
	) as unknown as V;
};

/** Its face is lighter in the middle, as what is round is; its edge is dark, so that one sees what lies over what. */
const face = /* glsl */ `
vec3 faceOf(vec3 colour, float edge, float light, float flat_) {
	float round_ = sqrt(max(0.0, 1.0 - edge * edge));
	float lit = light * mix(round_, 1.0, flat_ * 0.8);
	vec3 seen = colour * (lit > 0.62 ? 1.0 : 0.68);
	return mix(seen, colour * 0.1, smoothstep(0.76, 0.88, abs(edge)));
}
`;
const strandShaders = {
	vertexShader: /* glsl */ `
attribute vec3 aColour;
attribute vec3 aFace;
varying vec3 vColour;
varying vec3 vFace;
${placing}
void main() {
	vColour = aColour;
	vFace = aFace;
	gl_Position = placed(position);
}`,
	fragmentShader: /* glsl */ `
varying vec3 vColour;
varying vec3 vFace;
uniform float uLit;
${cutting}
${face}
void main() {
	cut();
	vec3 seen = faceOf(vColour, vFace.x, vFace.y, vFace.z);
	// (Brighter than its own colour it goes to white, not to another colour.)
	gl_FragColor = vec4(seen * min(uLit, 1.0) + (1.0 - seen) * max(0.0, uLit - 1.0) * 0.8 * step(abs(vFace.x), 0.8), 1.0);
}`,
};
const haloShaders = {
	vertexShader: strandShaders.vertexShader,
	fragmentShader: /* glsl */ `
varying vec3 vColour;
varying vec3 vFace;
uniform float uLit;
${cutting}
void main() {
	cut();
	float much = 1.0 - abs(vFace.x);
	gl_FragColor = vec4(vColour * much * much * 0.16 * uLit, 1.0);
}`,
};

/** Two corners at each place of a string, joined along it. */
const joined = (many: number) =>
	Array.from({ length: many - 1 }, (_, i) =>
		[0, 2, 1, 1, 2, 3].map((k) => 2 * i + k),
	).flat();

export type Look = {
	much: number;
	turned?: number;
	second?: number;
	/** Where its middle is, how large it is, and how bright. */
	at?: readonly [x: number, y: number, z?: number];
	size?: number;
	lit?: number;
	/** All of it in one colour; or which parts of it there are, from 0 to 1 along it. */
	colour?: V;
	there?: (u: number) => boolean;
};
/** One string, with some light about it. */
export function strand(own: Own, folding: Folding, glow = true) {
	const { many } = folding;
	const places = new Float32Array(many * EACH);
	const lit = { value: 1 };
	const part = (shaders: typeof strandShaders, additive: boolean) => {
		const geometry = new BufferGeometry();
		for (const name of ["position", "aColour", "aFace"])
			geometry.setAttribute(
				name,
				new BufferAttribute(new Float32Array(many * 6), 3).setUsage(
					DynamicDrawUsage,
				),
			);
		geometry.setIndex(joined(many));
		const material = new ShaderMaterial({
			...shaders,
			uniforms: { uDeep: own.uDeep, uLit: lit },
			...(additive && {
				blending: AdditiveBlending,
				transparent: true,
				depthWrite: false,
			}),
		});
		return new Mesh(geometry, material);
	};
	const band = part(strandShaders, false);
	const halo = glow ? part(haloShaders, true) : undefined;
	const object = new Group();
	if (halo) object.add(halo);
	object.add(band);
	const write = (mesh: Mesh<BufferGeometry>, more: number, look: Look) => {
		const { at: [x, y, z = 0] = [0, 0], size = 1, colour, there } = look;
		const [position, colours, faces] = ["position", "aColour", "aFace"].map(
			(it) => mesh.geometry.getAttribute(it) as BufferAttribute,
		) as [BufferAttribute, BufferAttribute, BufferAttribute];
		for (let i = 0; i < many; i++) {
			const [a, b] = [
				Math.max(0, i - 1) * EACH,
				Math.min(many - 1, i + 1) * EACH,
			];
			const [dx, dy] = [
				places[b]! - places[a]!,
				places[b + 1]! - places[a + 1]!,
			];
			const long = Math.hypot(dx, dy) || 1;
			const from = i * EACH;
			const u = i / (many - 1);
			const gone = there && !there(u);
			const half = gone ? 0 : more || places[from + 3]!;
			const [r, g, bl] = colour ?? colourAt(u);
			for (const [k, side] of [-1, 1].entries()) {
				const to = 2 * i + k;
				position.setXYZ(
					to,
					x + size * (places[from]! - (side * half * dy) / long),
					y + size * (places[from + 1]! + (side * half * dx) / long),
					// (The light about it is behind all of it.)
					more ? -0.49 : z + size * places[from + 2]!,
				);
				colours.setXYZ(to, r, g, bl);
				faces.setXYZ(to, side, places[from + 4]!, places[from + 5]!);
			}
		}
		for (const it of [position, colours, faces]) it.needsUpdate = true;
	};
	return {
		object,
		/** Where each place of it was the last time that it was drawn, EACH numbers for each. */
		places,
		set(look: Look) {
			object.visible = (look.lit ?? 1) > 0.001;
			lit.value = look.lit ?? 1;
			folding.at(places, look.much, look);
			write(band, 0, look);
			if (halo) write(halo, 0.1, look);
		},
		dispose() {
			for (const it of [band, halo])
				if (it) {
					it.geometry.dispose();
					it.material.dispose();
				}
		},
	};
}

/** How one string of a wall is folded in between, and when it is so far. */
const BETWEEN = 0.45;
export type Cell = {
	/** Its middle on the wall, and how large it is. */
	at: readonly [x: number, y: number];
	/** At which second it folds, and at which it lights up. */
	folds: number;
	lights: number;
};
export type Wall = {
	uSecond: IUniform<number>;
	/** What of the wall is in the middle, and how many times as large as it is. */
	uMiddle: IUniform<Vector2>;
	uZoom: IUniform<number>;
	/** How bright those are that are not lit, and how bright those that are. */
	uDim: IUniform<number>;
	uBright: IUniform<number>;
	/** So many times as broad as it is the string is drawn: from far off it would be too thin to be seen. */
	uThick: IUniform<number>;
};
const wallShaders = {
	vertexShader: /* glsl */ `
attribute vec3 aMid;
attribute vec3 aFolded;
attribute vec4 aSide;
attribute vec2 aSideMid;
attribute vec3 aHalf;
attribute vec3 aFace;
attribute vec4 iCell;
attribute vec2 iTurn;
attribute vec3 iColour;
uniform float uSecond;
uniform vec2 uMiddle;
uniform float uZoom;
uniform float uDim;
uniform float uBright;
uniform float uThick;
varying vec3 vColour;
varying vec3 vFace;
varying float vThere;
${placing}
void main() {
	float t = clamp((uSecond - iCell.z) / 0.36, 0.0, 1.0);
	t = t * t * (3.0 - 2.0 * t);
	float a = clamp(t / ${BETWEEN}, 0.0, 1.0);
	float b = clamp((t - ${BETWEEN}) / (1.0 - ${BETWEEN}), 0.0, 1.0);
	vec3 at = mix(mix(position, aMid, a), aFolded, b);
	vec2 side = mix(mix(aSide.xy, aSideMid, a), aSide.zw, b);
	float broad = mix(mix(aHalf.x, aHalf.y, a), aHalf.z, b);
	float sway = (1.0 - t) * 0.05 * sin(1.1 * uSecond + 9.0 * position.x + 40.0 * iTurn.x);
	at.xy += vec2(0.0, sway) + normalize(side + 1e-5) * aFace.x * broad * uThick;
	at.xy = mat2(iTurn.y, iTurn.x, -iTurn.x, iTurn.y) * at.xy;
	vec2 place = (iCell.xy + at.xy * SIZE - uMiddle) * uZoom;
	float since = uSecond - iCell.w;
	float lit = smoothstep(0.0, 0.18, since);
	float flash = lit * exp(-max(since, 0.0) / 0.5);
	vColour = mix(mix(vec3(0.066, 0.076, 0.118), vec3(0.2, 0.25, 0.37), uDim), mix(iColour * uBright, vec3(1.0), 0.45 * flash), lit);
	vFace = aFace;
	// (As long as nothing is to be seen of those that are dark they are not black either.)
	vThere = max(lit, step(0.004, uDim));
	gl_Position = placed(vec3(place, at.z * 0.5 - 0.2 + 0.15 * lit));
}`,
	fragmentShader: /* glsl */ `
varying vec3 vColour;
varying vec3 vFace;
varying float vThere;
${cutting}
${face}
void main() {
	cut();
	if (vThere < 0.5) discard;
	gl_FragColor = vec4(faceOf(vColour, vFace.x * 0.96, vFace.y, vFace.z), 1.0);
}`,
};
/** Many strings of a few kinds, any next to any: in turns they would make stripes, seen from far off. */
export function strands(
	own: Own,
	foldings: readonly Folding[],
	cells: readonly Cell[],
	size: number,
	wall: Wall,
) {
	const object = new Group();
	const material = new ShaderMaterial({
		...wallShaders,
		defines: { SIZE: size.toFixed(6) },
		uniforms: { uDeep: own.uDeep, ...wall },
	});
	const all = foldings.map((folding, kind) => {
		const { many } = folding;
		const [loose, mid, folded] = [0, 0.55, 1].map((much) => {
			const out = new Float32Array(many * EACH);
			folding.at(out, much);
			return out;
		}) as [Float32Array, Float32Array, Float32Array];
		const sideOf = (of: Float32Array, i: number) => {
			const [a, b] = [
				Math.max(0, i - 1) * EACH,
				Math.min(many - 1, i + 1) * EACH,
			];
			const [dx, dy] = [of[b]! - of[a]!, of[b + 1]! - of[a + 1]!];
			const long = Math.hypot(dx, dy) || 1;
			return [-dy / long, dx / long] as const;
		};
		const geometry = new InstancedBufferGeometry();
		const put = (
			name: string,
			each: number,
			of: (i: number, side: number) => readonly number[],
		) => {
			const list = new Float32Array(many * 2 * each);
			for (let i = 0; i < many; i++)
				for (const [k, side] of [-1, 1].entries())
					list.set(of(i, side), (2 * i + k) * each);
			geometry.setAttribute(name, new BufferAttribute(list, each));
		};
		const at = (of: Float32Array) => (i: number) =>
			of.subarray(i * EACH, i * EACH + 3) as unknown as number[];
		put("position", 3, at(loose));
		put("aMid", 3, at(mid));
		put("aFolded", 3, at(folded));
		put("aSide", 4, (i) => [...sideOf(loose, i), ...sideOf(folded, i)]);
		put("aSideMid", 2, (i) => sideOf(mid, i));
		put("aHalf", 3, (i) => [loose, mid, folded].map((of) => of[i * EACH + 3]!));
		put("aFace", 3, (i, side) => [
			side,
			folded[i * EACH + 4]!,
			folded[i * EACH + 5]!,
		]);
		geometry.setIndex(joined(many));
		const mine = cells
			.map((cell, i) => ({ cell, i }))
			.filter(({ i }) => hash(i, 31) % foldings.length === kind);
		geometry.setAttribute(
			"iCell",
			new InstancedBufferAttribute(
				Float32Array.from(
					mine.flatMap(({ cell: { at, folds, lights } }) => [
						...at,
						folds,
						lights,
					]),
				),
				4,
			),
		);
		// (Never so far round that a wall of them does not look like one.)
		const chance = randomOf(kind + 1, 17);
		const turns = mine.map(() => chance() - 0.5);
		geometry.setAttribute(
			"iTurn",
			new InstancedBufferAttribute(
				Float32Array.from(turns.flatMap((it) => [Math.sin(it), Math.cos(it)])),
				2,
			),
		);
		geometry.setAttribute(
			"iColour",
			new InstancedBufferAttribute(
				Float32Array.from(mine.flatMap(() => colourAt(chance()))),
				3,
			),
		);
		geometry.instanceCount = mine.length;
		const mesh = new Mesh(geometry, material);
		object.add(mesh);
		return geometry;
	});
	return {
		object,
		dispose() {
			for (const it of all) it.dispose();
			material.dispose();
		},
	};
}
export const wallOf = (): Wall => ({
	uSecond: { value: 0 },
	uMiddle: { value: new Vector2() },
	uZoom: { value: 1 },
	uDim: { value: 1 },
	uBright: { value: 1 },
	uThick: { value: 1 },
});
