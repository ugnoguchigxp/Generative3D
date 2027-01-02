/** Small things on a castle, each the same size wherever it is: ironwork, shields, gargoyles, what stands in its yards. */
import {
	DoubleSide,
	Group,
	InstancedMesh,
	type IUniform,
	LOD,
	Matrix4,
	Object3D,
	ShaderMaterial,
	Vector3,
} from "three";
import type { Region } from "../../algorithms/castle";
import type { Fitting, Mount } from "../../algorithms/castle/shape";
import type { V } from "../../algorithms/vector";
import { distances, fetchProps, type PropShapes } from "../models/read";
import { castleLight } from "./light-glsl";
import type { Stone } from "./stone";

const files = {
	hinge: new URL("./assets/hinge.glb?no-inline", import.meta.url),
	cresset: new URL("./assets/cresset.glb?no-inline", import.meta.url),
	shield_chevron: new URL(
		"./assets/shield_chevron.glb?no-inline",
		import.meta.url,
	),
	shield_lily: new URL("./assets/shield_lily.glb?no-inline", import.meta.url),
	shield_tower: new URL("./assets/shield_tower.glb?no-inline", import.meta.url),
	shield_lozenge: new URL(
		"./assets/shield_lozenge.glb?no-inline",
		import.meta.url,
	),
	shield_cross: new URL("./assets/shield_cross.glb?no-inline", import.meta.url),
	gargoyle: new URL("./assets/gargoyle.glb?no-inline", import.meta.url),
	windlass: new URL("./assets/windlass.glb?no-inline", import.meta.url),
	bell: new URL("./assets/bell.glb?no-inline", import.meta.url),
	vane: new URL("./assets/vane.glb?no-inline", import.meta.url),
	trebuchet: new URL("./assets/trebuchet.glb?no-inline", import.meta.url),
	haycart: new URL("./assets/haycart.glb?no-inline", import.meta.url),
	woodpile: new URL("./assets/woodpile.glb?no-inline", import.meta.url),
	rick: new URL("./assets/rick.glb?no-inline", import.meta.url),
	spearrack: new URL("./assets/spearrack.glb?no-inline", import.meta.url),
	butt: new URL("./assets/butt.glb?no-inline", import.meta.url),
	tun: new URL("./assets/tun.glb?no-inline", import.meta.url),
	hamper: new URL("./assets/hamper.glb?no-inline", import.meta.url),
};
type File = keyof typeof files;
export type Fittings = PropShapes<File>;
export const loadFittings = (): Promise<Fittings> => fetchProps(files);

/** What is on the shields of a region, and what they are painted with. */
const arms: Record<
	Region,
	readonly [charge: File, colour: readonly [number, number, number]]
> = {
	wales: ["shield_chevron", [0.5, 0.235, 0.205]],
	loire: ["shield_lily", [0.215, 0.29, 0.43]],
	castile: ["shield_tower", [0.52, 0.245, 0.205]],
	bavaria: ["shield_lozenge", [0.27, 0.41, 0.55]],
	baltic: ["shield_cross", [0.215, 0.21, 0.2]],
	levant: ["shield_cross", [0.485, 0.2, 0.175]],
};
/** Metres at which a thing is drawn plainer, plainer still, and no more. */
const reach: Record<Fitting, readonly [number, number, number]> = {
	hinge: [7, 18, 45],
	cresset: [9, 26, 130],
	shield: [14, 40, 260],
	gargoyle: [16, 45, 220],
	windlass: [14, 40, 220],
	bell: [18, 45, 260],
	vane: [24, 60, 900],
	trebuchet: [40, 110, 1500],
	haycart: [14, 40, 420],
	woodpile: [14, 40, 420],
	rick: [18, 50, 600],
	spearrack: [12, 36, 320],
	butt: [14, 40, 320],
	tun: [8, 24, 240],
	hamper: [6, 16, 110],
};
const CELL = 24;

const vertex = /* glsl */ `
attribute vec4 aPaint;
attribute vec4 aLook;
varying vec4 vPaint;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vUp;
flat varying float vFire;
void main() {
	mat4 own = modelMatrix * instanceMatrix;
	vec4 world = own * vec4(position, 1.0);
	vWorld = world.xyz;
	vNormal = mat3(own) * normal;
	vPaint = aPaint;
	vUp = position.y;
	vFire = step(0.5, fract(aLook.x));
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;
const fragment = /* glsl */ `
${castleLight}
/** What the shields are painted with. */
uniform vec3 uArms;
varying vec4 vPaint;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vUp;
flat varying float vFire;
void main() {
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	if (vFire > 0.5) {
		if (uNight < 0.2) discard;
		vec3 fire = mix(vec3(1.5, 1.12, 0.62), vec3(1.25, 0.55, 0.2), smoothstep(0.2, 0.6, vUp));
		gl_FragColor = vec4(fogged(fire * (0.9 + 0.2 * noise2(vec2(uClock * 7.0, vWorld.x + vWorld.z))), dist, view), 1.0);
		return;
	}
	vec3 n = normalize(vNormal);
	if (dot(n, view) < 0.0) n = -n;
	float shade = shadowAt(vWorld, n);
	vec3 light = litWith(n, shade) + thrownUp(n) + lampsOn(vWorld, n);
	vec3 seen = weathered(mix(vPaint.rgb, uArms, vPaint.a) * light, n, view, light, 0.8);
	gl_FragColor = vec4(fogged(seen, dist, view), 1.0);
}
`;

/** The materials are made once, whichever castle the things are on. */
export function createFittings(
	shared: Record<string, IUniform>,
	stock: Fittings,
	stone: Stone,
) {
	const uArms = { value: new Vector3() };
	const material = new ShaderMaterial({
		uniforms: { ...shared, uArms },
		vertexShader: vertex,
		fragmentShader: fragment,
		side: DoubleSide,
	});
	return {
		of(mounts: readonly Mount[], region: Region) {
			const [group, casters] = [new Group(), new Group()];
			const [charge, colour] = arms[region];
			uArms.value.set(...colour);
			const own: InstancedMesh[] = [];
			const cells = Map.groupBy(
				mounts,
				({ name, at }) =>
					`${name}/${Math.floor(at[0] / CELL)}/${Math.floor(at[2] / CELL)}`,
			);
			for (const list of cells.values()) {
				const { name, at } = list[0]!;
				const lod = new LOD();
				lod.position.set(...at);
				const file: File = name === "shield" ? charge : name;
				const places = list.map((mount) =>
					new Matrix4()
						.makeRotationY(mount.turn)
						.setPosition(new Vector3(...mount.at).sub(lod.position)),
				);
				const laid = (distance: (typeof distances)[number], cast = false) => {
					const mesh = new InstancedMesh(
						stock[file][distance],
						cast ? stone.cast : material,
						list.length,
					);
					for (const [k, place] of places.entries()) mesh.setMatrixAt(k, place);
					own.push(mesh);
					return mesh;
				};
				for (const [i, distance] of distances.entries())
					lod.addLevel(laid(distance), i ? reach[name][i - 1]! : 0, 0.05);
				lod.addLevel(new Object3D(), reach[name][2], 0.05);
				group.add(lod);
				const shade = laid(distances[1], true);
				shade.position.copy(lod.position);
				casters.add(shade);
			}
			return {
				group,
				casters,
				/** Where the flames of its cressets are. */
				flames: mounts
					.filter(({ name }) => name === "cresset")
					.map(({ at, turn }): V => [
						at[0] + Math.sin(turn) * 0.5,
						at[1] + 0.42,
						at[2] + Math.cos(turn) * 0.5,
					]),
				dispose() {
					for (const mesh of own) mesh.dispose();
				},
			};
		},
		dispose() {
			material.dispose();
		},
	};
}
