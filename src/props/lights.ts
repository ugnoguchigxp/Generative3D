/** Small lights that lie on something, as soft rounds: they give their own light, and are as bright whatever falls on them. */
import {
	AdditiveBlending,
	BufferGeometry,
	Float32BufferAttribute,
	Mesh,
	ShaderMaterial,
} from "three";
import type { V } from "../algorithms/vector";

const vertex = /* glsl */ `
attribute vec2 aOff;
attribute vec4 aLight;
varying vec2 vOff;
varying vec4 vLight;
void main() {
	vOff = aOff;
	vLight = aLight;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const fragment = /* glsl */ `
varying vec2 vOff;
varying vec4 vLight;
void main() {
	float far = length(vOff);
	if (far > 1.0 || vLight.a <= 0.0) discard;
	float much = 0.5 * smoothstep(1.0, 0.0, far) + 0.75 * smoothstep(0.52, 0.42, far);
	gl_FragColor = vec4(vLight.rgb * much * vLight.a, 1.0);
}
`;
/** `at`: on what is level; so many metres `round`, in a colour as a page writes it. */
export function lights(all: readonly { at: V; round: number; colour: V }[]) {
	const corners = [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1],
	] as const;
	const geometry = new BufferGeometry();
	const put = (name: string, size: number, list: number[]) =>
		geometry.setAttribute(name, new Float32BufferAttribute(list, size));
	put(
		"position",
		3,
		all.flatMap(({ at: [x, y, z], round }) =>
			corners.flatMap(([a, b]) => [x + a * round, y + 0.0012, z - b * round]),
		),
	);
	put(
		"aOff",
		2,
		all.flatMap(() => corners.flat()),
	);
	put(
		"aLight",
		4,
		all.flatMap(({ colour }) => corners.flatMap(() => [...colour, 0])),
	);
	geometry.setIndex(
		all.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => 4 * i + k)),
	);
	const material = new ShaderMaterial({
		vertexShader: vertex,
		fragmentShader: fragment,
		blending: AdditiveBlending,
		transparent: true,
		depthWrite: false,
	});
	const object = new Mesh(geometry, material);
	object.castShadow = false;
	const light = geometry.getAttribute("aLight");
	return {
		object,
		/** How bright each of them is, 0 to 1. */
		set(much: (i: number) => number) {
			for (let i = 0; i < light.count; i++)
				light.setW(i, much(Math.floor(i / 4)));
			light.needsUpdate = true;
			object.visible = all.some((_, i) => much(i) > 0);
		},
		dispose() {
			geometry.dispose();
			material.dispose();
		},
	};
}
