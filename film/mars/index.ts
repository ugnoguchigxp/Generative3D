/**
 * Out of doors on Mars: red sand with ripples, stones painted red with dust on them, hills in the haze, and a sky the
 * colour of dust that turns blue round the setting sun. Built of the shared rocks, mountains and noise.
 */
import * as T from "three";
import { mountain, mountainKinds } from "../../src/algorithms/mountain";
import { heightAt } from "../../src/algorithms/field";
import { ventifact, type Ventifact } from "../../src/algorithms/rock/ventifact";
import { noise2, random } from "../../src/algorithms/value-noise";
import { rockNoiseGlsl } from "../../src/parts/rocks/glsl";
import { type RockName, rockPaints } from "../../src/parts/rocks/kinds";
import { type Pattern, scatter } from "../../src/parts/rocks/scatter";
import { rockMaterial, standardRocks } from "../../src/parts/rocks/standard";
import { type Rock, topAt } from "../../src/parts/rocks/surface";

type V3 = readonly [number, number, number];
export type MarsAir = {
	/** The sky at its foot and overhead, and the glow round the sun. */
	low: string;
	high: string;
	glow: string;
	/** The way to the sun. */
	from: V3;
	sun: string;
	power: number;
	above: string;
	below: string;
	soft: number;
	/** How thick the haze is, for each metre. */
	haze: number;
};
export const marsAirs = {
	day: {
		low: "#cdb096",
		high: "#a58874",
		glow: "#f2dcc2",
		from: [-0.55, 0.62, 0.42],
		sun: "#ffe9cf",
		power: 3.3,
		above: "#dcc3ae",
		below: "#8f6d5a",
		soft: 1.7,
		haze: 0.00042,
	},
	morning: {
		low: "#c79c7e",
		high: "#86695a",
		glow: "#e9d8c8",
		from: [-0.86, 0.2, 0.28],
		sun: "#ffdcb8",
		power: 3.2,
		above: "#c3b0a5",
		below: "#80604f",
		soft: 1.35,
		haze: 0.00055,
	},
	/** The dust lets blue through round a low sun. */
	evening: {
		low: "#a98672",
		high: "#594b49",
		glow: "#b9cfe0",
		from: [-0.42, 0.13, 0.9],
		sun: "#f6d9bd",
		power: 2.5,
		above: "#9a979f",
		below: "#6b5244",
		soft: 1.25,
		haze: 0.0007,
	},
} as const satisfies Record<string, MarsAir>;

export type Strewn = {
	kind?: RockName;
	pattern: Pattern;
	at: readonly [x: number, z: number];
	across: number;
	shape?: number;
};
export type Cut = Ventifact & {
	at: readonly [x: number, z: number];
	yaw?: number;
	seed?: number;
};

const sandy = /* glsl */ `
${rockNoiseGlsl}
float bumped = 0.0;
// Each octave lies turned against the last, so that the cells of the noise do not show from above.
float layered(vec2 p, float k) {
	const mat2 turn = mat2(0.78, 0.63, -0.63, 0.78);
	float sum = 0.0, much = 0.54;
	for (int i = 0; i < 3; i++) {
		p = turn * p * 2.17 + 3.7;
		sum += much * rockNoise(vec3(p, k)).x;
		much *= 0.58;
	}
	return sum;
}
vec3 sandAt(vec3 p, float pixel) {
	float broad = layered(p.xz * 0.12, 3.0) * 1.15;
	float mid = layered(p.xz * 0.8, 7.0) * 1.1;
	float close = 1.0 - smoothstep(0.009, 0.036, pixel);
	float fine = close > 0.0 ? layered(p.xz * 9.0, 1.0) * 1.1 * close : 0.0;
	float grains = 1.0 - smoothstep(0.0007, 0.0026, pixel);
	float grain = grains > 0.0 ? rockNoise(vec3(p.xz * 130.0, 5.0)).x * grains : 0.0;
	// The wind has drawn ripples where the sand is deep.
	float deep = smoothstep(-0.05, 0.5, broad + 0.3 * mid);
	float ripples = 1.0 - smoothstep(0.02, 0.09, pixel);
	float wave = sin((p.z * 0.92 + p.x * 0.38 + 0.35 * mid + 0.7 * broad) * 38.0);
	bumped = 0.006 * wave * deep * ripples + 0.007 * fine + 0.0012 * grain + 0.03 * mid;
	vec3 dust = vec3(0.565, 0.452, 0.385);
	vec3 bare = vec3(0.468, 0.378, 0.332);
	vec3 c = mix(bare, dust, smoothstep(-0.75, 0.35, broad + 0.55 * mid + 0.4 * fine));
	c *= 1.0 + 0.06 * wave * deep * ripples + 0.12 * fine + 0.14 * grain + 0.06 * mid;
	return pow(c, vec3(2.2));
}`;

function sandMaterial() {
	const material = new T.MeshStandardMaterial({ roughness: 0.96 });
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace("#include <common>", "#include <common>\nvarying vec3 vSand;")
			.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvSand = (modelMatrix * vec4(position, 1.0)).xyz;",
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				`#include <common>\nvarying vec3 vSand;${sandy}`,
			)
			.replace(
				"#include <color_fragment>",
				"diffuseColor.rgb = sandAt(vSand, max(length(dFdx(vSand)), length(dFdy(vSand))));",
			)
			.replace(
				"#include <normal_fragment_maps>",
				`{
	vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
	vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
	float det = dot(dx, r1);
	vec3 g = sign(det) * (dFdx(bumped) * r1 + dFdy(bumped) * r2);
	normal = normalize(abs(det) * normal - g);
}`,
			);
	};
	material.customProgramCacheKey = () => sandy;
	return material;
}

/** The print that Curiosity's wheels leave, once round, is made by ../rover/tracks.ts. */
export function marsOutdoors({
	seed = 1,
	air = marsAirs.day,
	centre = [0, 0],
	rough = 1,
	lane = 2.4,
	free = 0,
	strewn = [],
	cut = [],
	loose = [],
}: {
	seed?: number;
	air?: MarsAir;
	/** Where the picture is taken: the ground is finest there. */
	centre?: readonly [x: number, z: number];
	/** How far the ground goes up and down; along x = 0 it stays nearly level, so many metres either way. */
	rough?: number;
	lane?: number;
	/** No strewn stone reaches nearer to x = 0 than this: something drives there. */
	free?: number;
	strewn?: readonly Strewn[];
	/** Pointed stones, fast in the ground. */
	cut?: readonly Cut[];
	/** Stones that lie just where they are put. */
	loose?: readonly Rock[];
} = {}) {
	const scene = new T.Scene();
	const uniforms = {
		low: { value: new T.Color() },
		high: { value: new T.Color() },
		glow: { value: new T.Color() },
		way: { value: new T.Vector3() },
		disc: { value: 0 },
	};
	const dome = new T.Mesh(
		new T.SphereGeometry(9000, 48, 32),
		new T.ShaderMaterial({
			uniforms,
			side: T.BackSide,
			depthWrite: false,
			fog: false,
			vertexShader:
				"varying vec3 r; void main() { r = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
			fragmentShader: /* glsl */ `
uniform vec3 low, high, glow, way; uniform float disc; varying vec3 r;
void main() {
	vec3 d = normalize(r);
	vec3 c = mix(low, high, pow(smoothstep(-0.02, 0.85, d.y), 0.62));
	float k = max(dot(d, way), 0.0);
	c = mix(c, glow, 0.62 * pow(k, 26.0) + 0.3 * pow(k, 5.0) * (1.0 - smoothstep(0.0, 0.5, d.y)));
	c += glow * (0.55 * pow(k, 700.0) + disc * 3.0 * smoothstep(0.99994, 0.99997, k));
	gl_FragColor = vec4(c, 1.0);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,
		}),
	);
	dome.renderOrder = -10;
	dome.frustumCulled = false;
	const key = new T.DirectionalLight();
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	key.shadow.normalBias = 0.012;
	key.shadow.bias = -0.0004;
	const fill = new T.HemisphereLight();
	const fog = new T.FogExp2(0xffffff, 0);
	scene.fog = fog;
	scene.add(dome, key, key.target, fill);

	const lying = (x: number, z: number) => {
		const beside = T.MathUtils.smoothstep(Math.abs(x), lane, lane + 7);
		const broad = noise2(x * 0.06, z * 0.06, seed + 11) - 0.5;
		const small = noise2(x * 0.55, z * 0.55, seed + 23) - 0.5;
		const far = T.MathUtils.smoothstep(Math.hypot(x, z), 60, 700);
		return (
			rough * (broad * (0.1 + 1.5 * beside) + small * (0.03 + 0.14 * beside)) +
			far * 26 * (noise2(x * 0.0035, z * 0.0035, seed + 5) - 0.42)
		);
	};
	/** A grid that is fine at the centre and wider and wider toward the edge of what is seen. */
	const [many, first, grows] = [170, 0.055, 1.047];
	const steps = [0];
	for (let i = 0; i < many; i++) steps.push(steps[i]! + first * grows ** i);
	const spread = [
		...steps
			.slice(1)
			.toReversed()
			.map((v) => -v),
		...steps,
	];
	const n = spread.length;
	const [position, index]: [number[], number[]] = [[], []];
	for (let j = 0; j < n; j++)
		for (let i = 0; i < n; i++) {
			const [x, z] = [centre[0] + spread[i]!, centre[1] + spread[j]!];
			position.push(x, lying(x, z), z);
			if (i < n - 1 && j < n - 1) {
				const k = j * n + i;
				index.push(k, k + n, k + n + 1, k, k + n + 1, k + 1);
			}
		}
	const land = new T.BufferGeometry();
	land.setAttribute("position", new T.Float32BufferAttribute(position, 3));
	land.setIndex(index);
	land.computeVertexNormals();
	const sand = new T.Mesh(land, sandMaterial());
	sand.receiveShadow = true;
	scene.add(sand);

	// The hills, worn by water long ago: one square of them, seen from the side.
	const field = mountain(
		{ ...mountainKinds.range, metres: 5200, cells: 256 },
		seed + 3,
	);
	const hills = new T.PlaneGeometry(5200, 5200, 200, 200).rotateX(-Math.PI / 2);
	const heights = hills.getAttribute("position") as T.BufferAttribute;
	for (let i = 0; i < heights.count; i++) {
		const [x, z] = [heights.getX(i), heights.getZ(i)];
		const edge = Math.max(Math.abs(x), Math.abs(z)) / 2600;
		heights.setY(
			i,
			heightAt(field, x, z) *
				0.62 *
				(1 - T.MathUtils.smoothstep(edge, 0.7, 1)) -
				18,
		);
	}
	hills.computeVertexNormals();
	const hill = new T.MeshStandardMaterial({ color: "#8c6b59", roughness: 1 });
	for (const [x, z, turn] of [
		[900, 4300, 0.4],
		[-4300, 1500, 2.2],
		[3900, -2300, 4.1],
	] as const) {
		const it = new T.Mesh(hills, hill);
		it.position.set(x, 0, z);
		it.rotation.y = turn;
		scene.add(it);
	}

	const chance = random(seed + 41);
	const stones: Rock[] = [
		...strewn
			.flatMap((it) =>
				scatter({ kind: "basalt", ...it, random: chance, ground: lying }),
			)
			.filter(({ at, width }) => Math.abs(at[0]) - width / 2 >= free),
		...loose,
	];
	const lies = standardRocks(stones, rockPaints.mars);
	scene.add(lies.object);
	const pointed = cut.map(({ at, yaw = 0, seed: own = 1, ...values }) => {
		const it = ventifact(values, own);
		const { position, normal, index, extra } = it.shape();
		const shape = new T.BufferGeometry();
		shape.setAttribute("position", new T.BufferAttribute(position, 3));
		shape.setAttribute("normal", new T.BufferAttribute(normal, 3));
		const open = extra.open!.data;
		let far = 0;
		for (let i = 0; i < position.length; i += 3)
			far = Math.max(far, Math.hypot(position[i]!, position[i + 2]!));
		shape.setAttribute(
			"aRock",
			new T.Float32BufferAttribute(
				Array.from(open, (light, i) => [
					position[i * 3 + 1]!,
					1.06,
					own,
					light,
				]).flat(),
				4,
			),
		);
		shape.setAttribute(
			"aRound",
			new T.Float32BufferAttribute(new Float32Array(open.length), 1),
		);
		shape.setIndex(new T.BufferAttribute(index, 1));
		const foot = lying(...at);
		const mesh = new T.Mesh(shape, rockMaterial("basalt", rockPaints.blown));
		mesh.castShadow = mesh.receiveShadow = true;
		mesh.position.set(at[0], foot, at[1]);
		mesh.rotation.y = yaw;
		scene.add(mesh);
		const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
		return {
			at,
			far,
			mesh,
			heightAt(x: number, z: number) {
				const [dx, dz] = [x - at[0], z - at[1]];
				return foot + it.heightAt(dx * cos - dz * sin, dx * sin + dz * cos);
			},
		};
	});

	function light(now: MarsAir) {
		uniforms.low.value.set(now.low);
		uniforms.high.value.set(now.high);
		uniforms.glow.value.set(now.glow);
		uniforms.way.value.set(...now.from).normalize();
		uniforms.disc.value = now.from[1] < 0.3 ? 1 : 0;
		key.color.set(now.sun);
		key.intensity = now.power;
		fill.color.set(now.above);
		fill.groundColor.set(now.below);
		fill.intensity = now.soft;
		fog.color.set(now.low);
		fog.density = now.haze;
	}
	light(air);
	const place = {
		scene,
		dome,
		key,
		sand,
		pointed: pointed.map(({ mesh }) => mesh),
		light,
		/** How high the sand is, without the stones. */
		sandAt: lying,
		/** How high what one drives over is: sand, pointed stones, and those in `loose`. */
		groundAt(x: number, z: number) {
			let high = lying(x, z);
			for (const it of pointed)
				if (Math.hypot(x - it.at[0], z - it.at[1]) < it.far)
					high = Math.max(high, it.heightAt(x, z));
			const top = loose.length ? topAt(loose, x, z) : null;
			return top ? Math.max(high, top.y) : high;
		},
		/** Has the shadows fall so many metres round a place. */
		focus([x, y, z]: V3, half = 4) {
			const way = uniforms.way.value;
			key.target.position.set(x, y, z);
			key.position.set(x, y, z).addScaledVector(way, 60);
			const { camera } = key.shadow;
			Object.assign(camera, {
				left: -half,
				right: half,
				top: half,
				bottom: -half,
				near: 20,
				far: 100,
			});
			camera.updateProjectionMatrix();
			key.target.updateMatrixWorld();
			key.updateMatrixWorld();
		},
		/** The sky for metal to mirror; asked for once the air is set. */
		mirrored(renderer: T.WebGLRenderer) {
			const maker = new T.PMREMGenerator(renderer);
			const sky = new T.Scene();
			const floor = new T.Mesh(
				new T.CircleGeometry(8000, 24).rotateX(-Math.PI / 2),
				new T.MeshBasicMaterial({ color: "#806253" }),
			);
			floor.position.y = -40;
			sky.add(dome.clone(), floor);
			const mapping = renderer.toneMapping;
			renderer.toneMapping = T.NoToneMapping;
			scene.environment = maker.fromScene(sky, 0.01, 1, 20000).texture;
			renderer.toneMapping = mapping;
			scene.environmentIntensity = 0.55;
			maker.dispose();
			floor.geometry.dispose();
			floor.material.dispose();
		},
		dispose() {
			lies.dispose();
			scene.traverse((it) => {
				if (!(it instanceof T.Mesh)) return;
				it.geometry.dispose();
				(it.material as T.Material).dispose();
			});
			scene.environment?.dispose();
			key.dispose();
		},
	};
	return place;
}
