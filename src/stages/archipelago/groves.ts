import {
	Box3,
	Sphere,
	Vector3,
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	Float32BufferAttribute,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	ShaderMaterial,
} from "three";
import type { Palm } from "../../algorithms/archipelago";
import { coconut, palmMesh } from "../../parts/archipelago/palms";
import { canopy, thickets } from "../../parts/archipelago/shrubs";
import { lightingPlants, type Shared } from "../open-light";
import type { Shore } from "./ground";

/** Near the actors use individual leaflets. Keep the same leaning trunks and ribs further down the beach. */
export function groves(
	{ group, seed, local, turn, level }: Shore,
	shared: Shared,
) {
	const material = new ShaderMaterial({
		side: DoubleSide,
		uniforms: shared,
		vertexShader: /* glsl */ `
 attribute vec4 aFace,aLook,aPlace;
 attribute float aPart;
 varying vec3 vHere,vFace;
 varying vec2 vLeaf;
 void main(){
  float up=aPart>.5?1.:position.y;
  mat2 turn=mat2(aLook.x,aLook.y,-aLook.y,aLook.x);
  vec3 offset=aPart>.5?position*aLook.w:vec3(position.x,0.,position.z);
  offset.x+=aLook.z*up*up;
  offset.y+=aPlace.w*up;
  offset.xz=turn*offset.xz;
  vHere=aPlace.xyz+offset;
  vFace=vec3(turn*aFace.xz,aFace.y).xzy;
  vLeaf=vec2(aPart,aFace.w);
  gl_Position=projectionMatrix*viewMatrix*vec4(vHere,1.);
 }
 `,
		fragmentShader: /* glsl */ `
 ${lightingPlants}
 varying vec3 vHere,vFace;
 varying vec2 vLeaf;
 void main(){
  vec3 n=normalize(vFace);
  vec3 toward=cameraPosition-vHere;
  vec3 colour;
  if(vLeaf.x<.5){
   float scar=fract(vHere.y*5.+sin(vHere.x*7.+vHere.z*8.)*.06);
   colour=vec3(.39,.305,.236)*(.74+.3*smoothstep(.0,.19,scar)-.24*smoothstep(.81,1.,scar));
  }else{
   colour=mix(vec3(.16,.27,.113),vec3(.4,.55,.212),vLeaf.y);
   if(vLeaf.x>1.5)colour*=.78+.36*fbm2(vHere.xz*4.+vHere.y);
   else colour=mix(vec3(.46,.362,.16),colour,smoothstep(.0,.23,vLeaf.y));
  }
  vec3 lit=litWith(n,shadowAt(vHere,n));
  gl_FragColor=vec4(fogged(colour*lit,length(toward),normalize(toward)),1.);
 }
 `,
	});
	const casts: number[] = [],
		indices: number[] = [];
	function plants(form: ReturnType<typeof palmMesh>, list: Palm[]) {
		const geometry = new InstancedBufferGeometry();
		const xyz: number[] = [],
			parts: number[] = [],
			faces: number[] = [];
		const v = form.corners;
		for (let i = 0; i < v.length; i += 8) {
			xyz.push(v[i]!, v[i + 1]!, v[i + 2]!);
			parts.push(v[i + 3]!);
			faces.push(...v.subarray(i + 4, i + 8));
		}
		geometry.setAttribute("position", new Float32BufferAttribute(xyz, 3));
		geometry.setAttribute("aPart", new Float32BufferAttribute(parts, 1));
		geometry.setAttribute("aFace", new Float32BufferAttribute(faces, 4));
		geometry.setIndex(new BufferAttribute(form.triangles, 1));
		const bounds = new Box3();
		const place: number[] = [],
			look: number[] = [];
		for (const t of list) {
			const [x, z] = local(t.x, t.z);
			const c = Math.cos(t.yaw + turn),
				s = Math.sin(t.yaw + turn);
			const y = t.y + level - 0.44,
				h = t.size + 0.44,
				lean = t.size * t.lean;
			// Instance offsets live in the shader, so the untransformed trunk cannot bound this patch.
			bounds.expandByPoint(new Vector3(x, y, z));
			bounds.expandByPoint(new Vector3(x + c * lean, y + h, z + s * lean));
			place.push(x, y, z, h);
			look.push(c, s, lean, t.crown);
			if (Math.hypot(x, z) > 58) continue;
			// The open stage casts a local shadow map in world coordinates for the actors and the ground.
			const first = casts.length / 3;
			for (let i = 0; i < v.length; i += 8) {
				const crown = v[i + 3]! > 0.5,
					up = crown ? 1 : v[i + 1]!,
					scale = crown ? t.crown : 1;
				const u = v[i]! * scale + lean * up * up,
					w = v[i + 2]! * scale;
				casts.push(
					x + c * u - s * w,
					y + h * up + (crown ? v[i + 1]! * scale : 0),
					z + s * u + c * w,
				);
			}
			for (const index of form.triangles) indices.push(first + index);
		}
		geometry.setAttribute(
			"aPlace",
			new InstancedBufferAttribute(new Float32Array(place), 4),
		);
		geometry.setAttribute(
			"aLook",
			new InstancedBufferAttribute(new Float32Array(look), 4),
		);
		geometry.instanceCount = list.length;
		geometry.boundingSphere = bounds.getBoundingSphere(new Sphere());
		geometry.boundingSphere.radius += 9;
		return new Mesh(geometry, material);
	}
	function patches(
		form: ReturnType<typeof palmMesh>,
		list: Palm[],
		span: number,
	) {
		const groups = new Map<string, Palm[]>();
		for (const t of list) {
			const [x, z] = local(t.x, t.z);
			const key = `${Math.floor(x / span)} ${Math.floor(z / span)}`;
			const patch = groups.get(key);
			if (patch) patch.push(t);
			else groups.set(key, [t]);
		}
		return Array.from(groups.values(), (patch) => plants(form, patch));
	}
	const near: Palm[] = [],
		far: Palm[] = [],
		distant: Palm[] = [];
	for (const t of group.palms) {
		const distance = Math.hypot(...local(t.x, t.z));
		(distance < 85 ? near : distance < 460 ? far : distant).push(t);
	}
	const shrubs = thickets(group, seed).filter(
		(t) => Math.hypot(...local(t.x, t.z)) < 460,
	);
	const meshes = [
		plants(coconut(), near),
		...patches(palmMesh(12, 4), far, 200),
		...patches(palmMesh(9, 2), distant, 420),
		...patches(canopy(), shrubs, 112),
	];
	const shadow = new BufferGeometry();
	shadow.setAttribute("position", new Float32BufferAttribute(casts, 3));
	shadow.setIndex(indices);
	return {
		meshes,
		shadow,
		dispose() {
			shadow.dispose();
			material.dispose();
			for (const m of meshes) m.geometry.dispose();
		},
	};
}
