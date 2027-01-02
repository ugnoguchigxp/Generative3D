/**
 * A dark picture that gives its own light, as those of ./index.ts have it: 3.6 wide and 2 high, whatever is outside of that
 * cut off. It stands there by itself, for a shot that has nothing else in it, or is half as large and the screen of a stand,
 * or a third as large in a dark that goes on.
 */
import {
	Group,
	Mesh,
	type Object3D,
	PlaneGeometry,
	ShaderMaterial,
	type IUniform,
} from "three";
import { block, meshOf, type Solid, solid } from "../../algorithms/solid";
import type { V } from "../../algorithms/vector";
import type { PropDrawn } from "../../player/drawn";
import { celled } from "../cel";
import { type As, DARK, HIGH, sizeOf, STAND, WIDE } from "./plan";

/** What every shader here begins with. `placed`: where a place of the picture is; its depth goes from -0.5 to 0.5. */
export const placing = /* glsl */ `
uniform float uDeep;
varying vec2 vAt;
vec4 placed(vec3 p) {
	vAt = p.xy;
	return projectionMatrix * modelViewMatrix
		* vec4(p.xy, 0.004 + (clamp(p.z, -0.5, 0.5) + 0.5) * uDeep, 1.0);
}
`;
export const cutting = /* glsl */ `
varying vec2 vAt;
void cut() {
	if (abs(vAt.x) > ${(WIDE / 2).toFixed(3)} || abs(vAt.y) > ${(HIGH / 2).toFixed(3)}) discard;
}
`;
/** The dark behind all of it, which is a little less so in the middle. */
export const NIGHT: V = [0.066, 0.076, 0.118];
export type Own = { uDeep: IUniform<number> };

const backdrop = {
	vertexShader: /* glsl */ `
varying vec2 vAt;
void main() {
	vAt = position.xy;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
	fragmentShader: /* glsl */ `
varying vec2 vAt;
void main() {
	vec2 place = vAt / vec2(${(WIDE / 2).toFixed(3)}, ${(HIGH / 2).toFixed(3)});
	vec3 night = vec3(${NIGHT.join(", ")}) * mix(1.12, 0.55, smoothstep(0.1, 1.35, length(place)));
#ifdef VEIL
	vec2 near = smoothstep(vec2(0.84), vec2(0.99), abs(place));
	gl_FragColor = vec4(night, 1.0 - (1.0 - near.x) * (1.0 - near.y));
#else
	gl_FragColor = vec4(night, 1.0);
#endif
}`,
};

/** The case of a screen, its foot at 0. */
function casing() {
	const [wide, high, deep] = sizeOf("on-stand");
	const out: Solid = solid();
	const [low, k] = [STAND.middle - (HIGH * STAND.scale) / 2, 0.03];
	block(out, [-wide / 2, low - k, -0.03], [wide / 2, high, 0.03], 0.006);
	for (const x of [-1, 1]) {
		block(
			out,
			[x * 0.5 - 0.03, 0.03, -0.05],
			[x * 0.5 + 0.03, low, -0.01],
			0.004,
		);
		block(
			out,
			[x * 0.5 - 0.04, 0, -deep / 2],
			[x * 0.5 + 0.04, 0.03, deep / 2],
			0.006,
		);
	}
	const shape = meshOf(out);
	const much = new Float32Array(shape.position.length / 3);
	return celled([
		[
			{ ...shape, extra: { much: { size: 1, data: much } } },
			{
				from: [0.23, 0.24, 0.27],
				to: [0.23, 0.24, 0.27],
				shade: [0.6, 0.58, 0.64],
			},
		],
	]);
}

export type Shown = {
	objects: readonly Object3D[];
	/** So many seconds after it came open; all before that is told as 0, and what has no end as so many as are enough. */
	set(seconds: number): void;
	dispose(): void;
};
/** After so many seconds whatever is shown here has come to its end. */
const LONG = 600;
/** `goesOn`: there is more of it than the picture has, and in the dark it is lost there and not cut off. */
export function pictured(
	as: As,
	show: (own: Own) => Shown,
	goesOn = false,
): PropDrawn {
	const size = sizeOf(as);
	// (All but flat: what stands out has a shade thrown round it by how the picture of a play is finished.)
	const own: Own = { uDeep: { value: 0.005 } };
	const { objects, set, dispose } = show(own);
	const object = new Group();
	object.matrixAutoUpdate = false;
	const inner = new Group();
	const dark = as === "in-the-dark";
	const back = new Mesh(
		// (So far that it goes from the ground to over the heads, and as far to either side.)
		dark
			? new PlaneGeometry(4 / DARK.scale, (2 * DARK.middle - 0.02) / DARK.scale)
			: new PlaneGeometry(WIDE, HIGH),
		new ShaderMaterial(backdrop),
	);
	inner.add(back, ...objects);
	object.add(inner);
	const parts: { dispose(): void }[] = [back.geometry, back.material];
	if (dark && goesOn) {
		const veil = new Mesh(
			new PlaneGeometry(WIDE, HIGH),
			new ShaderMaterial({
				...backdrop,
				defines: { VEIL: "" },
				transparent: true,
				depthWrite: false,
			}),
		);
		veil.position.z = 0.012;
		veil.renderOrder = 1;
		inner.add(veil);
		parts.push(veil.geometry, veil.material);
	}
	if (dark) {
		inner.position.set(0, DARK.middle - size[1] / 2, 0);
		inner.scale.setScalar(DARK.scale);
	}
	if (as === "on-stand") {
		inner.position.set(0, STAND.middle - size[1] / 2, 0.031);
		inner.scale.setScalar(STAND.scale);
		const box = casing();
		const stands = new Group();
		stands.position.y = -size[1] / 2;
		stands.add(box.object);
		object.add(stands);
		parts.push(box);
	}
	// (If none of it said so, all of it would throw a shadow, of its shape as it came.)
	back.castShadow = true;
	for (const it of objects)
		it.traverse((one) => {
			one.castShadow = false;
			one.frustumCulled = false;
		});
	const at = (seconds: number) =>
		set(Math.min(LONG, Math.max(0, Number.isNaN(seconds) ? 0 : seconds)));
	at(0);
	return {
		object,
		grips: {},
		lies: size[1] / 2,
		floats: 0,
		runs: at,
		bulks: () => [
			{
				from: [-size[0] / 2 + 0.05, 0, 0],
				to: [size[0] / 2 - 0.05, 0, 0],
				round: 0.05,
			},
		],
		dispose() {
			dispose();
			for (const it of parts) it.dispose();
		},
	};
}
