/** Three dolphins off the way into the harbour, that go round there and leap one after the other. */
import {
	DoubleSide,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	ShaderMaterial,
	Vector4,
	type IUniform,
} from "three";
import { tryCreature } from "../../parts/creatures/load";
import { createPoses } from "../../parts/creatures/poses";
import { poseGlsl } from "../../parts/creatures/glsl";

const MANY = 3;
/** Metres a second, from nose to tail, and how deep they swim. */
const [PACE, LONG, DEEP] = [4.4, 2.5, 0.95];
/** Each so many seconds they leap; how long that takes, and how high they come over where they swim. */
const [EACH, LEAP, HIGH] = [6.4, 1.25, 2.0];

/** Where each is at a second: its middle, its way round (from +x to -z) and how far its nose points up. */
export function dolphinsAt(
	second: number,
	[x, z]: readonly [number, number],
	sea: number,
) {
	return Array.from({ length: MANY }, (_, k) => {
		const r = 13 + 3.4 * k;
		const a = 0.7 * k + (second * PACE) / r;
		const into = (((second - k * 0.9) % EACH) + EACH) % EACH;
		const t = into / LEAP;
		const [up, climb] =
			t < 1
				? [4 * HIGH * t * (1 - t), (4 * HIGH * (1 - 2 * t)) / LEAP]
				: [0, 0];
		// (Before and after it they bend up out of the deep, and down into it again.)
		const soft =
			t < 1 ? 1 : Math.max(0, 1 - Math.min(into - LEAP, EACH - into) / 0.5);
		const pitch = Math.atan2(
			t < 1 ? climb : (into - LEAP < 0.5 ? -1 : 1) * soft * ((4 * HIGH) / LEAP),
			PACE,
		);
		return {
			x: x + r * Math.cos(a),
			y: sea - DEEP + up,
			z: z - r * Math.sin(a),
			turn: a + Math.PI / 2,
			pitch,
			phase: second * 1.1 + k * 0.37,
		};
	});
}

const vertex = /* glsl */ `
${poseGlsl}
attribute float aWho;
uniform vec4 uAt[${MANY}];
uniform vec4 uWay[${MANY}];
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
void main() {
	int who = int(aWho + 0.5);
	vec4 way = uWay[who];
	mat4 pose = poseAt(0.0, 0.0, uAt[who].w);
	vec3 p = (pose * vec4(position, 1.0)).xyz * ${LONG.toFixed(2)};
	vec3 n = mat3(pose) * normal;
	// Nose up first, then round.
	mat2 pitch = mat2(way.z, way.w, -way.w, way.z);
	p.xy = pitch * p.xy;
	n.xy = pitch * n.xy;
	mat2 turn = mat2(way.x, -way.y, way.y, way.x);
	p.xz = turn * p.xz;
	n.xz = turn * n.xz;
	vWorld = p + uAt[who].xyz;
	vNormal = n;
	vUv = uv;
	gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;
const fragment = (light: string) => /* glsl */ `
${light}
uniform sampler2D uSkin;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
void main() {
	vec3 n = normalize(vNormal);
	vec3 way = cameraPosition - vWorld;
	float far = length(way);
	vec3 view = way / far;
	vec3 skin = pow(texture2D(uSkin, vUv).rgb, vec3(1.0 / 2.2)) * 0.9;
	vec3 lit = litWith(n, 0.0);
	vec3 seen = skin * lit;
	// Wet all over.
	vec3 back = reflect(-view, n);
	seen = mix(seen, skyAt(normalize(vec3(back.x, abs(back.y) + 0.05, back.z))), 0.05 + 0.5 * pow(1.0 - max(dot(n, view), 0.0), 4.0));
	seen += uSunColour * uSunStrength * pow(max(dot(back, uSunDir), 0.0), 60.0) * 0.8;
	gl_FragColor = vec4(fogged(seen, far, view), 1.0);
}
`;

/** Fetched; nothing if their file cannot be read. */
export const createDolphins = (
	at: readonly [number, number],
	sea: number,
	{ uniforms, light }: { uniforms: Record<string, IUniform>; light: string },
) =>
	tryCreature("dolphin", (creature) => {
		const poses = createPoses(creature.rig!, ["swim"]);
		const [uAt, uWay] = [0, 1].map(() => ({
			value: Array.from({ length: MANY }, () => new Vector4()),
		})) as [{ value: Vector4[] }, { value: Vector4[] }];
		const material = new ShaderMaterial({
			uniforms: {
				...uniforms,
				...poses.uniforms,
				uSkin: { value: creature.colours },
				uAt,
				uWay,
			},
			vertexShader: vertex,
			fragmentShader: fragment(light),
			side: DoubleSide,
		});
		const geometry = new InstancedBufferGeometry();
		geometry.setIndex(creature.near.getIndex());
		for (const name of ["position", "normal", "uv", "skinIndex", "skinWeight"])
			geometry.setAttribute(name, creature.near.getAttribute(name));
		geometry.setAttribute(
			"aWho",
			new InstancedBufferAttribute(
				Float32Array.from({ length: MANY }, (_, k) => k),
				1,
			),
		);
		geometry.instanceCount = MANY;
		const mesh = new Mesh(geometry, material);
		mesh.frustumCulled = false;
		return {
			mesh,
			at(second: number) {
				for (const [k, it] of dolphinsAt(second, at, sea).entries()) {
					uAt.value[k]!.set(it.x, it.y, it.z, it.phase);
					uWay.value[k]!.set(
						Math.cos(it.turn),
						Math.sin(it.turn),
						Math.cos(it.pitch),
						Math.sin(it.pitch),
					);
				}
			},
			dispose() {
				geometry.dispose();
				material.dispose();
				poses.dispose();
				creature.dispose();
			},
		};
	});
