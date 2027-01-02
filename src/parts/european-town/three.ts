import {
	type IUniform,
	CanvasTexture,
	DataTexture,
	DoubleSide,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	ShaderMaterial,
	Vector2,
	Vector3,
	Vector4,
	type PerspectiveCamera,
	type WebGLRenderer,
} from "three";
import { type EuropeanTown, type Site } from "../../algorithms/european-town";
import {
	lotsOf,
	shelters,
	type Lot,
} from "../../algorithms/european-town/lots";
import { buildings, streetscape } from "../../algorithms/european-town/build";
import type { Atmosphere } from "../climate/atmosphere";
import { common, groundNoise, landLight } from "../climate/glsl";
import { createClimateUniforms } from "../climate/three";
import { builtFragment, builtVertex } from "../grounds/built";
import { builtGeometry } from "../grounds/shape";
import { LAMPS, lampsGlsl } from "../grounds/lamps";
import { distances, fetchProps } from "../models/read";
import type { SceneSky } from "../sky/three";
import { createSunShadows, shadowGlsl } from "../sun-shadows";
import { BLOCK, LOOP, LAP } from "../town/kinds";
import { streetShadowMap } from "../town/light-glsl";

import { grainTexture, grimeTexture } from "../town/town";
import { roadSurface } from "./paving-glsl";
import { avenue, growStreetTrees } from "./trees";
import { goldLeaf, trimFace } from "./signs";
const files = {
	potted: new URL("./assets/potted.glb?no-inline", import.meta.url),
	cask: new URL("./assets/cask.glb?no-inline", import.meta.url),
	produce: new URL("./assets/produce.glb?no-inline", import.meta.url),
	ringKnocker: new URL("./assets/ringKnocker.glb?no-inline", import.meta.url),
	urn: new URL("./assets/urn.glb?no-inline", import.meta.url),
};
const lightSource =
	common + groundNoise + shadowGlsl(streetShadowMap, 8) + landLight;
// Floor and overhead shelter use the very same span as the rain particles.
const overhead = `
uniform vec4 uRoof;
uniform vec4 uAxis;
uniform float uEaves;
uniform vec3 uBase;
vec2 groundUv(vec2 p){return p*.01;}
float roofedAt(vec3 at){
 vec2 p=at.xz-uBase.xz-uAxis.xy;
 vec2 q=vec2(dot(p,uAxis.zw),dot(p,vec2(-uAxis.w,uAxis.z)));
 return float(at.y < uEaves && q.x>uRoof.x && q.x<uRoof.y && q.y>uRoof.z && q.y<uRoof.w);
}
vec4 overheadAt(vec2 p){return vec4(0.,0.,roofedAt(vec3(p.x,0.,p.y)),1.);}
`;
function parts(site: Site, lots: Lot[]) {
	const pieces: { id: string; lots?: Lot[] }[] = [{ id: site.id }];
	for (let i = 0; i < lots.length; i += 3)
		pieces.push({ id: site.id + "#" + i, lots: lots.slice(i, i + 3) });
	return pieces;
}
type Piece = ReturnType<typeof parts>[number];
type Stock = Awaited<ReturnType<typeof fetchProps<keyof typeof files>>>;
function release(stock: Stock) {
	for (const shape of Object.values(stock))
		for (const level of distances) shape[level].dispose();
}
/** What the road, the walls, the gilded signs and the small things are drawn with. */
function materialsOf(uniforms: Record<string, IUniform>) {
	const roadMaterial = new ShaderMaterial({
		uniforms,
		side: DoubleSide,
		vertexShader: builtVertex,
		fragmentShader: lightSource + overhead + roadSurface,
	});
	const trimMaterial = new ShaderMaterial({
		side: DoubleSide,
		uniforms,
		vertexShader: builtVertex,
		fragmentShader: lightSource + overhead + trimFace,
	});
	const material = new ShaderMaterial({
		uniforms,
		side: DoubleSide,
		vertexShader: builtVertex,
		fragmentShader: builtFragment(lightSource, overhead, {
			place: "vWorld + uBase",
			sheltered: "roofedAt(at)",
		}),
	});
	const detail = new ShaderMaterial({
		uniforms,
		vertexShader: `
		attribute vec4 aPaint;
		varying vec3 vTint,vNormal,vWorld;
		void main(){
			mat4 m=modelMatrix*instanceMatrix;
			vWorld=(m*vec4(position,1.)).xyz;
			vNormal=mat3(m)*normal;
			vTint=aPaint.rgb;
			gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
		}`,
		fragmentShader:
			lightSource +
			lampsGlsl +
			overhead +
			`
		varying vec3 vTint,vNormal,vWorld;
		void main(){
			vec3 n=normalize(vNormal);
			vec3 view=cameraPosition-vWorld;
			vec3 light=litWith(n,shadowAt(vWorld,n))+lampsOn(vWorld+uBase,n);
			gl_FragColor=vec4(fogged(vTint*light,length(view),normalize(view)),1.);
		}`,
	});
	return { roadMaterial, trimMaterial, material, detail };
}
/** How much of the lamps' light falls on a side of somebody who walks along `heading`, their eyes at `y`. */
function glowAt(
	lamps: readonly Vector4[],
	[x, y, z]: readonly [number, number, number],
	heading: number,
	side: number,
) {
	const c = Math.cos(heading),
		a = Math.sin(heading);
	let amount = 0;
	for (const lamp of lamps) {
		if (!lamp.w) continue;
		const dx = lamp.x - x,
			dz = lamp.z - z;
		const distance = Math.hypot(dx, lamp.y - y, dz);
		const far = distance / lamp.w;
		if (far >= 1) continue;
		const across = (side * (c * dz - a * dx)) / Math.max(0.01, distance);
		amount +=
			((0.16 * (1 - far) ** 2) / (0.16 + 2.2 * far ** 2)) *
			(0.5 + 0.5 * across);
	}
	return amount;
}
export function drawEurope(
	renderer: WebGLRenderer,
	heaven: SceneSky,
	first: EuropeanTown,
) {
	let town = first,
		stock: Stock | undefined,
		disposed = false;
	const group = new Group(),
		base = new Vector3(),
		focus = new Vector3();
	const climate = createClimateUniforms();
	// Supply 2D samplers even on dry days. Unit zero can be a different texture type.
	const blank = new DataTexture(new Uint8Array(4), 1, 1);
	blank.needsUpdate = true;
	const lamps = Array.from({ length: LAMPS }, () => new Vector4(0, 0, 0, 0));
	const grime = grimeTexture();
	const grain = grainTexture(grime);
	const boards = new CanvasTexture(goldLeaf());
	boards.anisotropy = 8;
	const uniforms = {
		uBoards: { value: boards },
		uGrime: { value: grime },
		uGrain: { value: grain },
		...heaven.map,
		...climate.uniforms,
		uShadowMap: { value: null },
		uShadowStrength: { value: 0 },
		uShadowMatrix: { value: new Matrix4() },
		uLampAt: { value: lamps },
		uLampRow: { value: lamps.map(() => new Vector2()) },
		uLampColour: { value: new Vector3() },
		uBase: { value: new Vector3() },
		uRoof: { value: new Vector4() },
		uEaves: { value: 0 },
		uAxis: { value: new Vector4() },
		uPuddles: { value: 0 },
		uPuddled: { value: blank },
		uWetBack: { value: blank },
		uDeep: { value: 0 },
		uTreads: { value: blank },
		uWetSeen: { value: new Matrix4() },
		uTreadsAt: { value: new Vector4(0, 0, 1, 0) },
	};
	const shadows = createSunShadows(renderer, uniforms, streetShadowMap);
	let grove: ReturnType<typeof avenue> | undefined;
	let replant = true;
	const { roadMaterial, trimMaterial, material, detail } =
		materialsOf(uniforms);
	const depth = new MeshBasicMaterial({ side: DoubleSide });
	const active = new Map<string, ReturnType<typeof make>>();
	const owners = new Map<string, Piece[]>();
	const roofs = new WeakMap<Site, ReturnType<typeof shelters>>();
	function make(site: Site, piece: Piece, near: boolean) {
		const {
			shape,
			trees,
			roadEnd,
			trimStart,
			fittings: attachments,
			lamps: positions,
		} = piece.lots ? buildings(site, piece.lots, near) : streetscape(site);
		const geometry = builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]);
		if (trees.length) replant = true;
		if (roadEnd) {
			geometry.addGroup(0, roadEnd, 0);
			if (geometry.index!.count > roadEnd)
				geometry.addGroup(roadEnd, geometry.index!.count - roadEnd, 1);
		}
		if (trimStart) {
			geometry.addGroup(0, trimStart, 0);
			geometry.addGroup(trimStart, geometry.index!.count - trimStart, 1);
		}
		const mesh = new Mesh(
			geometry,
			roadEnd
				? [roadMaterial, material]
				: trimStart
					? [material, trimMaterial]
					: material,
		);
		const caster = new Mesh(geometry, depth);
		group.add(mesh);
		shadows.casters.add(caster);
		const things: InstancedMesh[] = [];
		function put() {
			if (!stock || (piece.lots && !near) || things.length) return;
			for (const name of Object.keys(files) as (keyof typeof files)[]) {
				const fittings = attachments.filter((f) => f.name === name);
				if (!fittings.length) continue;
				const instances = new InstancedMesh(
					stock[name].near,
					detail,
					fittings.length,
				);
				for (const [j, { at, turn }] of fittings.entries())
					instances.setMatrixAt(
						j,
						new Matrix4().makeRotationY(turn).setPosition(...at),
					);
				mesh.add(instances);
				const shadow = new InstancedMesh(
					stock[name].near,
					depth,
					fittings.length,
				);
				shadow.instanceMatrix = instances.instanceMatrix;
				caster.add(shadow);
				things.push(shadow);
				things.push(instances);
			}
		}
		put();
		function move() {
			for (const obj of [mesh, caster]) {
				obj.rotation.y = -site.heading;
				obj.position.set(
					site.axis - base.x + site.localX,
					site.y,
					site.z - base.z,
				);
			}
		}
		move();
		const lights = positions.map((at) => ({
			point: new Vector3(...at)
				.applyEuler(mesh.rotation)
				.add(new Vector3(site.x, site.y, site.z)),
			reach: piece.lots ? 8.2 : 16,
		}));
		const bytes = Object.values(geometry.attributes).reduce(
			(sum, a) => sum + a.array.byteLength,
			geometry.index!.array.byteLength,
		);
		return {
			site,
			near,
			trees,
			lights,
			bytes,
			put,
			move,
			cast: (s: number) => {
				caster.visible = site.from < s + 85 && site.to > s - 64;
			},
			drop() {
				if (trees.length) replant = true;
				mesh.removeFromParent();
				caster.removeFromParent();
				geometry.dispose();
				for (const obj of things) obj.dispose();
			},
		};
	}
	const propsReady = fetchProps(files).then((shapes) => {
		if (disposed) return release(shapes);
		stock = shapes;
		for (const obj of active.values()) obj.put();
	});
	const loaded = Promise.all([
		propsReady,
		growStreetTrees().then((stock) => {
			if (disposed) return;
			grove = avenue(renderer, { ...uniforms }, stock, shadows.casters);
			group.add(grove.scene);
			replant = true;
		}),
	]);
	let blocks = 0;
	let here = 0,
		lateral = 0,
		block = NaN,
		pending = 0;
	function clear() {
		for (const obj of active.values()) obj.drop();
		active.clear();
		owners.clear();
		block = NaN;
		blocks = 0;
		pending = 0;
	}
	function cover(s: number, side = lateral) {
		const site = town.siteAt(s);
		let spans = roofs.get(site);
		if (!spans) {
			spans = shelters(site, lotsOf(site).lots);
			roofs.set(site, spans);
		}
		return spans.find(
			(r) => r.from <= s && s < r.to && r.left <= side && side <= r.right,
		);
	}
	function keep(s: number, [x, z]: readonly [number, number], whole: boolean) {
		here = s;
		const p = town.at(s);
		lateral = (z - p.z) * Math.cos(p.heading) - (x - p.x) * Math.sin(p.heading);
		const first = Math.floor((s - 30) / BLOCK);
		if (first === block && !pending) return;
		block = first;
		const start = first * BLOCK,
			end = start + Math.floor(LOOP / BLOCK) * BLOCK;
		blocks = (end - start) / BLOCK;
		const wanted = town.range(start, end).filter((site) => site.from < end);
		const ids = new Set(wanted.map((a) => a.id));
		for (const id of owners.keys()) if (!ids.has(id)) owners.delete(id);
		for (const [id, obj] of active)
			if (!ids.has(obj.site.id)) {
				obj.drop();
				active.delete(id);
			}
		pending = 0;
		let worked = false;
		for (const site of wanted) {
			let batch = owners.get(site.id);
			if (!batch) {
				const { lots } = lotsOf(site);
				roofs.set(site, shelters(site, lots));
				batch = parts(site, lots);
				owners.set(site.id, batch);
			}
			for (const piece of batch) {
				const old = active.get(piece.id);
				const near = site.from <= start + 192;
				if (old && (!piece.lots || old.near === near)) continue;
				if (!whole && worked && site.from > s + 40) {
					pending++;
					continue;
				}
				const fresh = make(site, piece, near);
				old?.drop();
				active.set(piece.id, fresh);
				worked = true;
			}
		}
	}
	return {
		group,
		loaded,
		keep,
		change(next: EuropeanTown) {
			clear();
			town = next;
		},
		rebase(x: number, z: number) {
			base.set(x, 0, z);
			replant = true;
			// Keep material noise and lamp calculations in a small coordinate system too.
			uniforms.uBase.value.set(x % LAP, 0, z % LAP);
			for (const obj of active.values()) obj.move();
		},
		light(
			light: Atmosphere,
			clock: number,
			place: Vector3,
			forward: Vector3,
			_outside: Atmosphere,
			camera: PerspectiveCamera,
		) {
			climate.set(light, clock);
			// At night the blue fill from the sky leaves the side of the
			// road between the pools of amber light legible, even in rain.
			const night = light.night;
			const sky = uniforms.uSkyAmbient.value,
				ground = uniforms.uGroundAmbient.value;
			sky.setRGB(
				sky.r + 0.085 * night,
				sky.g + 0.131 * night,
				sky.b + 0.204 * night,
			);
			ground.setRGB(
				ground.r + 0.046 * night,
				ground.g + 0.062 * night,
				ground.b + 0.093 * night,
			);
			uniforms.uFogDistance.value = Math.min(light.visibility, 210);
			if (grove && replant) {
				grove.change(
					[...active.values()].flatMap(({ site, trees }) => {
						const c = Math.cos(site.heading),
							s = Math.sin(site.heading);
						return trees.map(({ at: [x, y, z], turn, ...rest }) => ({
							...rest,
							turn: turn + site.heading,
							at: [
								site.axis - base.x + site.localX + c * x - s * z,
								site.y + y,
								site.z - base.z + s * x + c * z,
							] as [number, number, number],
						}));
					}),
				);
				replant = false;
			}
			grove?.draw(light.season, clock, camera);
			const p = town.at(here),
				roof = cover(here);
			uniforms.uAxis.value.set(
				p.x - base.x,
				p.z - base.z,
				Math.cos(p.heading),
				Math.sin(p.heading),
			);
			uniforms.uEaves.value = p.y + (roof?.up ?? 0);
			if (roof)
				uniforms.uRoof.value.set(
					roof.from - here,
					roof.to - here,
					roof.left,
					roof.right,
				);
			else uniforms.uRoof.value.set(0, 0, 0, 0);
			uniforms.uLampColour.value
				.set(1, 0.57, 0.26)
				.multiplyScalar(0.68 + light.night * 2.45);
			focus.copy(place).add(base);
			const close = [...active.values()]
				.flatMap((a) => a.lights)
				.sort(
					(a, b) =>
						a.point.distanceToSquared(focus) - b.point.distanceToSquared(focus),
				);
			for (const [i, v] of lamps.entries()) {
				const l = close[i];
				if (l) {
					const { point: p, reach } = l;
					v.set(
						p.x - base.x + uniforms.uBase.value.x,
						p.y,
						p.z - base.z + uniforms.uBase.value.z,
						Math.min(7, reach) + night * (reach - 7),
					);
				} else v.w = 0;
			}
			focus.copy(place).addScaledVector(forward, 18);
			if (shadows.aim(light, focus, base)) {
				for (const obj of active.values()) obj.cast(here);
				shadows.draw();
			}
		},
		coveredAt: (s: number) => (cover(s) ? 1 : 0),
		roofAt(s: number, keep: number, up: number) {
			const r = cover(s, keep);
			if (!r || up > r.up) return;
			const a = town.at(s).heading;
			return {
				way: [Math.cos(a), Math.sin(a)] as const,
				ahead: r.to - s,
				behind: s - r.from,
				left: keep - r.left,
				right: r.right - keep,
				up: r.up - up,
			};
		},
		on(light: Atmosphere) {
			return cover(here)
				? { ...light, sunStrength: light.sunStrength * 0.12 }
				: light;
		},
		lightAt(s: number, side: number): [number, number, number] {
			const p = town.at(s);
			const x = p.x - base.x + uniforms.uBase.value.x;
			const z = p.z - base.z + uniforms.uBase.value.z;
			const amount = glowAt(lamps, [x, p.y + 1.56, z], p.heading, side);
			return [amount, amount * 0.57, amount * 0.26];
		},
		stats: () => ({
			pending,
			sites: owners.size,
			blocks,
			parts: active.size,
			bytes: [...active.values()].reduce((n, a) => n + a.bytes, 0),
		}),
		dispose() {
			disposed = true;
			clear();
			if (stock) release(stock);
			boards.dispose();
			trimMaterial.dispose();
			grove?.dispose();
			grime.dispose();
			grain.dispose();
			roadMaterial.dispose();
			depth.dispose();
			blank.dispose();
			material.dispose();
			detail.dispose();
			shadows.dispose();
		},
	};
}
