import {
	BufferAttribute,
	BufferGeometry,
	DataTexture,
	DoubleSide,
	Group,
	LinearFilter,
	Mesh,
	MeshPhysicalMaterial,
	PlaneGeometry,
	Points,
	PointsMaterial,
	RedFormat,
	RepeatWrapping,
	RGBAFormat,
	ShaderChunk,
	ShaderMaterial,
} from "three";
import { clamp } from "../../algorithms/vector";
import {
	bath,
	fallingWater,
	gravity,
	lipTransit,
	type Rim,
	sectionWater,
	solveWater,
	type Vessel,
} from "../../algorithms/vessel-water";
import { archimedes, immersions } from "./archimedes";
import { playedAt } from "./playing";

const vertex = /* glsl */ `
#include <common>
attribute float water;
varying vec3 spot;
varying vec3 world;
varying vec3 facing;
varying vec2 st;
varying float film;
void main() {
	spot = position;
	vec4 p = modelMatrix * vec4(position, 1.0);
	world = p.xyz;
	facing = normalize(mat3(modelMatrix) * normal);
	st = uv;
	film = water;
	vec3 transformed = position;
	#include <project_vertex>
}
`;

const fragment = /* glsl */ `
#include <common>
uniform float seconds;
uniform sampler2D wet;
varying vec3 spot;
varying vec3 world;
varying vec3 facing;
varying vec2 st;
varying float film;

float hash(vec2 p) {
	p = fract(p * vec2(0.1031, 0.1099));
	p += dot(p, p.yx + 19.19);
	return fract((p.x + p.y) * p.x);
}
float noiseAt(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
		mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
vec3 roomLight(vec3 ray) {
	// Broad daylight and the slatted highlight of the bath-house opening.
	vec2 pane = vec2(ray.x + .27, ray.y - .70 + .23 * ray.z);
	float window = (1.0 - smoothstep(.22, .40, abs(pane.x)))
		* (1.0 - smoothstep(.10, .29, abs(pane.y))) * smoothstep(.1,.55,-ray.z);
	window *= mix(.63, 1.0, smoothstep(.011,.028,abs(pane.x + .02)));
	return mix(vec3(.24,.23,.19), vec3(.80,.87,.87), .28 + window * .71);
}
void main() {
	vec3 eye = normalize(cameraPosition - world);
	vec3 n = normalize(facing);
	vec3 body;
	float opacity;
#if defined(PUDDLE)
	if (abs(spot.x - .54) > 1.18 || abs(spot.z) > .650) discard;
	float radius = length(spot.xz);
	float angle = atan(spot.z, spot.x) / 6.2831853;
	float amount = texture2D(wet, vec2(angle + .5 / 96.0, .5)).r;
	float broken = noiseAt(27.0 * spot.xz + 5.0);
	float edge = .599 + .043 * amount + .028 * broken;
	float spread = 1.0 - smoothstep(.017, .028 + .037 * amount, abs(radius - edge));
	opacity = .57 * smoothstep(.04, .54, amount) * spread * (.61 + .39 * broken);
	body = mix(vec3(.125,.113,.096), roomLight(reflect(-eye, vec3(0,1,0))), .17 + .25 * pow(1.0-eye.y, 3.0));
#elif defined(CUT_FACE)
	float waterline = 1.0 - smoothstep(.002,.010,st.y);
	body = mix(vec3(.16), vec3(.72), waterline);
	opacity = .045 + .032 * st.y + .50 * waterline;
#else
	vec2 travel = vec2(st.x * 196.0, st.y * 8.0 - seconds * 17.0);
	float narrow = noiseAt(travel) * .58 + noiseAt(travel * vec2(3.1, .72) + 3.0) * .42;
	float tear = mix(1.0, smoothstep(.37,.70,narrow + .09 * film), smoothstep(.23,.81,st.y));
	float grain = noiseAt(travel * vec2(2.1, 2.8) + 7.0);
	vec3 ripple = vec3((narrow-.5)*.64,(grain-.5)*.19,(grain-.5)*.47);
	n = normalize(n + ripple);
	if (dot(eye, n) < 0.0) n = -n;
	float fresnel = .025 + .975 * pow(1.0 - clamp(dot(n,eye),0.0,1.0), 5.0);
	vec3 ray = reflect(-eye,n);
	vec3 lit = roomLight(ray);
	float shine = pow(max(0.0, dot(ray, normalize(vec3(-.40,.60,-.47)))), 24.0);
	float filament = smoothstep(.53,.76,narrow) * smoothstep(.22,.74,st.y);
	body = mix(vec3(.21,.32,.32), lit, .36 + .58 * fresnel) + .6 * shine + .16 * filament;
	opacity = film * tear * (.23 + .46 * fresnel + .53 * shine + .25 * filament);
#endif
	if (opacity < .012) discard;
	gl_FragColor = vec4(body, opacity);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

function material(
	kind: "FALL" | "PUDDLE" | "CUT_FACE",
	seconds: { value: number },
	wet?: DataTexture,
) {
	return new ShaderMaterial({
		vertexShader: vertex,
		fragmentShader: fragment,
		defines: { [kind]: 1 },
		uniforms: { seconds, wet: { value: wet ?? null } },
		side: DoubleSide,
		transparent: true,
		depthWrite: false,
		forceSinglePass: true,
	});
}

/** Refract the vessel itself through the moving surface. The ray is shorter near the wall. */
function clearSurface(thickness: number) {
	const paint = new MeshPhysicalMaterial({
		name: "clear water",
		transmission: 1,
		ior: 1.333,
		roughness: 0.026,
		thickness,
	});
	paint.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace(
				"#include <common>",
				"#include <common>\nvarying float towardsRim;",
			)
			.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\ntowardsRim = uv.y;",
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				"#include <common>\nvarying float towardsRim;",
			)
			.replace(
				"#include <transmission_pars_fragment>",
				ShaderChunk.transmission_pars_fragment.replace(
					"return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );",
					"return textureLod(transmissionSamplerMap, fragCoord, 0.0);",
				),
			)
			.replace(
				"#include <transmission_fragment>",
				ShaderChunk.transmission_fragment
					.replace(
						"material.thickness = thickness;",
						"material.thickness = thickness * (1.0 - smoothstep(.46, .92, towardsRim));",
					)
					// The theatre's opaque pass already encodes the pottery for display.
					.replace(
						"transmitted.rgb, material.transmission",
						"sRGBTransferEOTF(transmitted).rgb, material.transmission",
					),
			)
			.replace(
				"#include <opaque_fragment>",
				/* glsl */ `
				vec3 waterNormal = transformNormalByInverseViewMatrix(normal, viewMatrix);
				vec3 waterEye = normalize(cameraPosition - vWorldPosition);
				vec3 reflection = reflect(-waterEye, waterNormal);
				vec2 litPatch = (reflection.xy - vec2(-.24,.65)) / vec2(.118,.088);
				float catchLight = exp(-1.75 * dot(litPatch,litPatch)) * smoothstep(.0,.45,-reflection.z);
				float grazing = pow(1.0 - clamp(dot(waterEye,waterNormal), 0.0, 1.0), 4.0);
				float meniscus = smoothstep(.971, .998, towardsRim) * (.10 + .38 * grazing);
				outgoingLight += vec3(catchLight * (.105 + .36 * grazing) + .052 * meniscus);
				#include <opaque_fragment>`,
			)
			// The transmitted pixels already carry the stage lighting. Encode the combined light once.
			.replace(
				"#include <colorspace_fragment>",
				"gl_FragColor = sRGBTransferOETF(gl_FragColor);",
			);
	};
	return paint;
}

/** Columns follow the lip, rows follow the water from the centre or down the fall. */
function grid(columns: number, rows: number) {
	const geometry = new BufferGeometry();
	const stride = columns + 1;
	const size = stride * (rows + 1);
	const uv = new Float32Array(size * 2);
	const places = new BufferAttribute(new Float32Array(size * 3), 3);
	const amount = new BufferAttribute(new Float32Array(size), 1);
	const faces: number[] = [];
	for (let j = 0; j <= rows; j++)
		for (let i = 0; i <= columns; i++) {
			const at = j * stride + i;
			uv[2 * at] = i / columns;
			uv[2 * at + 1] = j / rows;
			if (i < columns && j < rows)
				faces.push(
					at,
					at + 1,
					at + stride,
					at + 1,
					at + stride + 1,
					at + stride,
				);
		}
	geometry.setAttribute("position", places);
	geometry.setAttribute("water", amount);
	geometry.setAttribute("uv", new BufferAttribute(uv, 2));
	geometry.setIndex(faces);
	return { geometry, places, amount, stride };
}

const levels = 20;
const falls = 26;
const lastTravel = 0.58;
const sink = 0.018;

const random = (i: number) => {
	const t = Math.sin(i * 38.971 + 7.9) * 8242.47;
	return t - Math.floor(t);
};

function beadTexture() {
	const size = 16;
	const cells = new Uint8Array(size * size * 4);
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			const u = (2 * x + 1) / size - 1;
			const v = (2 * y + 1) / size - 1;
			const edge = clamp((1 - Math.hypot(u, v)) * 3.5);
			const spot = Math.exp(-((u + 0.28) ** 2 + (v - 0.24) ** 2) * 13);
			const i = (y * size + x) * 4;
			cells[i] = 171 + 83 * spot;
			cells[i + 1] = 196 + 59 * spot;
			cells[i + 2] = 185 + 70 * spot;
			cells[i + 3] = edge * (130 + 124 * spot);
		}
	const texture = new DataTexture(cells, size, size, RGBAFormat);
	texture.magFilter = texture.minFilter = LinearFilter;
	texture.needsUpdate = true;
	return texture;
}

function spray(
	rim: readonly Rim[],
	solution: ReturnType<typeof solveWater>,
	floor: number,
) {
	const texture = beadTexture();
	const geometry = new BufferGeometry();
	const places = new BufferAttribute(new Float32Array(360 * 3), 3);
	geometry.setAttribute("position", places);
	const paint = new PointsMaterial({
		map: texture,
		size: 0.016,
		transparent: true,
		depthWrite: false,
	});
	const object = new Points(geometry, paint);
	object.frustumCulled = false;
	object.renderOrder = 5;
	const beads: {
		at: number;
		x: number;
		y: number;
		z: number;
		vx: number;
		vz: number;
		vy: number;
		flight: number;
	}[] = [];
	for (let i = 0; i < 2080; i++) {
		const index = Math.floor(random(i * 3) * rim.length);
		const emission = i / 860;
		const head = solution.head(index, emission);
		if (head < 0.0035 || random(i * 3 + 1) > Math.min(1, head * 40)) continue;
		const p = rim[index]!;
		const impact = lipTransit + Math.sqrt((2 * (p.y - floor)) / gravity);
		const spot = fallingWater(p, head, impact);
		const launch = 0.25 + random(i * 4 + 3) * 0.74;
		const along = (random(i * 7 + 2) - 0.5) * 1.05;
		beads.push({
			at: emission + impact,
			x: p.x + p.nx * spot.d,
			y: floor + 0.007,
			z: p.z + p.nz * spot.d,
			vx: p.nx * launch * 0.67 - p.nz * along,
			vz: p.nz * launch * 0.67 + p.nx * along,
			vy: launch,
			flight: (2 * launch) / gravity,
		});
		if (random(i * 8 + 2) < 0.3) {
			const release = lipTransit + 0.14 + random(i * 17) * 0.12;
			const broken = fallingWater(p, head, release);
			const vy = -gravity * (release - lipTransit);
			beads.push({
				at: emission + release,
				x: p.x + p.nx * broken.d,
				y: broken.y,
				z: p.z + p.nz * broken.d,
				vx: p.nx * 0.24 - p.nz * along * 0.24,
				vz: p.nz * 0.24 + p.nx * along * 0.24,
				vy,
				flight:
					(vy + Math.sqrt(vy ** 2 + 2 * gravity * (broken.y - floor))) /
					gravity,
			});
		}
	}
	return {
		object,
		set(t: number) {
			let count = 0;
			for (const { at, x, y, z, vx, vz, vy, flight } of beads) {
				const dt = t - at;
				if (dt < 0 || dt > flight || count >= places.count) continue;
				places.setXYZ(
					count++,
					x + vx * dt,
					y + vy * dt - 0.5 * gravity * dt ** 2,
					z + vz * dt,
				);
			}
			geometry.setDrawRange(0, count);
			places.needsUpdate = true;
		},
		dispose() {
			geometry.dispose();
			paint.dispose();
			texture.dispose();
		},
	};
}

function drawWater(vessel: Vessel, inBath: boolean) {
	const { rim } = vessel;
	const n = rim.length;
	const solution = solveWater(vessel);
	const floor = inBath ? 0.08 : 0.125;
	const seconds = { value: 0 };
	const object = new Group();
	object.name = "vessel-water";
	const top = grid(n, levels);
	const fall = grid(n, falls);
	const face = inBath ? undefined : grid(34, 1);
	const wetAmounts = new Uint8Array(n);
	const wet = new DataTexture(wetAmounts, n, 1, RedFormat);
	wet.wrapS = RepeatWrapping;
	wet.magFilter = wet.minFilter = LinearFilter;
	const wetGround = new PlaneGeometry(1.6, 1.6);
	wetGround.rotateX(-Math.PI / 2);
	wetGround.translate(0, 0.0795, 0);
	const make = (
		geometry: BufferGeometry,
		paint: ShaderMaterial | MeshPhysicalMaterial,
		order = 0,
	) => {
		const mesh = new Mesh(geometry, paint);
		mesh.frustumCulled = false;
		mesh.renderOrder = order;
		object.add(mesh);
		return mesh;
	};
	const pool = inBath && make(wetGround, material("PUDDLE", seconds, wet), 1);
	const surface = make(top.geometry, clearSurface(inBath ? 0.235 : 0.105), 3);
	const stream = make(fall.geometry, material("FALL", seconds), 4);
	const cut = face && make(face.geometry, material("CUT_FACE", seconds), 2);
	const drops = spray(rim, solution, floor);
	object.add(drops.object);
	let last = Number.NaN;
	function set(time: number) {
		const t = clamp(time, 0, inBath ? 3.6 : 5.5);
		if (t === last) return;
		last = seconds.value = t;
		for (let j = 0; j <= levels; j++)
			for (let i = 0; i <= n; i++) {
				const p = rim[i % n]!;
				const r = Math.max(0.001, j / levels);
				const x = p.x * r,
					z = p.z * r;
				const y = solution.height(x, z, t) - (1 - r ** 8) * 0.0006;
				const contact = inBath ? 0.01 * r ** 6 : 0;
				top.places.setXYZ(
					j * top.stride + i,
					x + p.nx * contact,
					y,
					z + p.nz * contact,
				);
			}
		top.places.needsUpdate = true;
		top.geometry.computeVertexNormals();
		if (face) {
			for (let i = 0; i < 35; i++) {
				const x = 0.518 * (2 * (i / 34) - 1);
				const y = solution.height(x, 0.171, t);
				face.places.setXYZ(i, x, y, 0.171);
				face.places.setXYZ(i + 35, x, 0.205, 0.171);
			}
			face.places.needsUpdate = true;
			face.geometry.computeVertexNormals();
		}
		let flows = false;
		if (t > 0 && t < 3.6 + lastTravel)
			for (let j = 0; j <= falls; j++) {
				const travel = (lastTravel * j) / falls;
				for (let i = 0; i <= n; i++) {
					const k = i % n;
					const p = rim[k]!;
					const head = solution.head(k, t - travel);
					const { d, y } = fallingWater(p, head, travel);
					const reach =
						clamp((y - floor + sink) / sink) * clamp((head - 0.0016) * 58);
					flows ||= reach > 0.015;
					const jitter =
						0.0045 *
						Math.sin(0.77 * i + 33 * travel - t * 24) *
						clamp((travel - 0.11) * 5) *
						reach;
					const at = i + j * fall.stride;
					fall.places.setXYZ(
						at,
						p.x + p.nx * (d + jitter),
						Math.max(floor - sink, y),
						p.z + p.nz * (d + jitter),
					);
					fall.amount.setX(at, reach);
				}
			}
		stream.visible = flows;
		if (flows) {
			fall.places.needsUpdate = fall.amount.needsUpdate = true;
			fall.geometry.computeVertexNormals();
		}
		if (pool) {
			for (let i = 0; i < n; i++)
				wetAmounts[i] = 255 * clamp(solution.wet(i, t - 0.43) * 11000);
			wet.needsUpdate = true;
		}
		drops.set(t);
	}
	set(-Infinity);
	return {
		object,
		set,
		dispose() {
			for (const mesh of [surface, stream, cut, pool])
				if (mesh) {
					mesh.geometry.dispose();
					mesh.material.dispose();
				}
			if (!pool) wetGround.dispose();
			wet.dispose();
			drops.dispose();
		},
	};
}

type Trial = keyof typeof archimedes.dipvessel.plays;
export function vesselWater(name: string, kind: string) {
	if (name === "brimwater") {
		const water = drawWater(bath, true);
		water.object.position.x = -0.54;
		return water;
	}
	if (name !== "dipvessel") return;
	return drawWater(vesselTrial(kind as Trial), false);
}

export function vesselTrial(kind: Trial) {
	const { enter, submerged } = immersions[kind];
	const level = archimedes.dipvessel.plays[kind].level!;
	return sectionWater(
		enter,
		submerged,
		(t) => 0.204 + 0.762 * playedAt(level, t).size[1],
	);
}
