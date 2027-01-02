import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { body, type Surface } from "../../algorithms/solar";
import { bodies, type Name } from "../../algorithms/solar/bodies";
import { coverage } from "../../algorithms/solar/cloud";
import { randomOf } from "../../algorithms/random";
import { fragment, vertex } from "./shader";

export function solarTextures(land: T.Texture) {
	const n = 64,
		r = randomOf(31);
	const samples = Uint8Array.from({ length: n ** 3 }, () =>
		Math.floor(r() * 256),
	);
	const noise = new T.Data3DTexture(samples, n, n, n);
	noise.format = T.RedFormat;
	noise.minFilter = noise.magFilter = T.LinearFilter;
	noise.wrapS = noise.wrapT = noise.wrapR = T.RepeatWrapping;
	noise.needsUpdate = true;
	land.wrapS = T.RepeatWrapping;
	land.anisotropy = 4;
	land.needsUpdate = true;
	return {
		land,
		noise,
		samples,
		dispose() {
			noise.dispose();
			land.dispose();
		},
	};
}
function geometry(s: Surface) {
	const geo = new T.BufferGeometry();
	geo.setAttribute("position", new T.BufferAttribute(s.position, 3));
	geo.setAttribute("normal", new T.BufferAttribute(s.normal, 3));
	geo.setAttribute("uv", new T.BufferAttribute(s.uv!, 2));
	geo.setAttribute("color", new T.BufferAttribute(s.color, 4));
	geo.setIndex(new T.BufferAttribute(s.index, 1));
	return geo;
}
export type Light = {
	eye: T.Vector3;
	parallelView: boolean;
	lightDir: T.Vector3;
	caster: T.Vector4;
	solarAngle: number;
	solarRange: number;
	airDepth: number;
	airHeight: number;
	thin: number;
	exposure: number;
	fillLight: number;
	shadow: number;
	clouds: number;
	cloudOpacity: number;
	drift: number;
	cloudShadow: number;
	shine: number;
	seaIce: number;
	lights: number;
	clockTime: number;
	grid: number;
	ringShade: number;
	opacity: number;
	contrast: number;
	relief: number;
	cloudHeight: number;
};
/** Normalized equatorial radius. Lighting is expressed in this local frame. */
export function drawBody(
	name: Name,
	textures: ReturnType<typeof solarTextures>,
	seed: number,
	detail: 0 | 1 | 2,
	source?: T.Group,
) {
	const obj = new T.Group(),
		spec = bodies[name];
	const model = source ? undefined : body({ name, detail }, seed);
	// The shader expects the whole planet in local coordinates. Unfold
	// shared meridians once on load, keeping one draw call per layer.
	const owned = new Set<T.BufferGeometry>();
	let surfaceMap: T.Texture | null = null;
	function fromFile(id: string): T.BufferGeometry {
		const part = source!.getObjectByName(id);
		if (part instanceof T.Mesh && name !== "earth") return part.geometry;
		if (!part?.children.length) throw Error("Missing solar layer: " + id);
		const pieces = part.children.map((node) => {
			if (!(node instanceof T.Mesh)) throw Error("Invalid sector: " + id);
			if (id === "surface" && node.material instanceof T.MeshStandardMaterial)
				surfaceMap = node.material.map;
			node.updateMatrix();
			return (node.geometry as T.BufferGeometry)
				.clone()
				.applyMatrix4(node.matrix);
		});
		const merged = mergeGeometries(pieces, false);
		if (!merged) throw Error("Incompatible sectors: " + id);
		owned.add(merged);
		return merged;
	}
	const surface = model ? geometry(model.ground) : fromFile("surface");
	const ring = model
		? model.ring
			? geometry(model.ring)
			: null
		: source!.getObjectByName("rings")
			? fromFile("rings")
			: null;
	const tags: Record<string, number> = {};
	if (source && name === "earth" && !surfaceMap)
		throw Error("Missing Earth surface map");
	if (name === "sun") tags.STAR = 1;
	else if (name === "earth") tags[source ? "EARTH_FILE" : "EARTH"] = 1;
	else if (["venus", "jupiter", "saturn", "uranus", "neptune"].includes(name))
		tags.BELTS = 1;
	else tags.ROCK = 1;
	if (name === "io") tags.IO = 1;
	if (name === "europa") tags.EUROPA = 1;
	if (ring) tags.RINGED = 1;
	const uniforms: Record<string, T.IUniform> = {
		grainMap: { value: textures.noise },
		maskMap: { value: textures.land },
		surfaceMap: { value: surfaceMap },
		polar: { value: spec.polar },
		air: { value: new T.Color(spec.airTint || 0x89afdc) },
		seed: { value: seed % 997 },
	};
	function add(shape: T.BufferGeometry, layer: "surface" | "rings" | "air") {
		const rim = layer === "air",
			dust = layer === "rings";
		const mat = new T.ShaderMaterial({
			uniforms,
			vertexShader: vertex,
			fragmentShader: fragment,
			vertexColors: true,
			defines: { ...tags, ...(rim ? { SHELL: 1 } : dust ? { RING: 1 } : {}) },
			transparent: rim || dust,
			depthWrite: !(rim || dust),
			side: dust ? T.DoubleSide : rim ? T.BackSide : T.FrontSide,
		});
		const mesh = new T.Mesh(shape, mat);
		mesh.name = layer;
		obj.add(mesh);
		return mesh;
	}
	add(surface, "surface");
	if (ring) add(ring, "rings");
	// A separate, sparse shell keeps the horizon independent of coastal tessellation.
	const shell = add(
		geometry(body({ name, detail: 1, ring: false }, seed).ground).scale(
			1.14,
			1.14,
			1.14,
		),
		"air",
	);
	let light: Light;
	return {
		object: obj,
		cloudAt({ x, y, z }: T.Vector3) {
			return name === "sun"
				? 0
				: 0.95 *
						light.cloudOpacity *
						coverage(
							textures.samples,
							x,
							y,
							z,
							seed % 997,
							light.drift,
							light.clouds,
						);
		},
		update(state: Light) {
			light = state;
			shell.visible = state.airDepth > 0;
			for (const [key, value] of Object.entries(state)) {
				if (!uniforms[key]) uniforms[key] = { value };
				else uniforms[key]!.value = value;
			}
		},
		dispose() {
			obj.traverse((it) => {
				if (it instanceof T.Mesh) {
					it.material.dispose();
					if (!source || it === shell || owned.has(it.geometry))
						it.geometry.dispose();
				}
			});
			obj.removeFromParent();
		},
	};
}
