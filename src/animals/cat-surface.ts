import * as THREE from "three";
import type { MadeAnimal } from "./animal";
import { BONE_INDEX as B } from "./rig";
import { speciesOf } from "./species";

/** A second pair of coordinates for the nap, measured before skinning.
 * Across the muzzle hairs fan out, while the chest flows into the forelegs.
 * The cornea uses this channel for lid-local coordinates instead. */
export function catComb(a: MadeAnimal) {
	const { anat, settled: s } = a;
	const at = a.portrait!;
	const coat = new Float32Array(at.length);
	const long = s.coat.kind === "long";
	const woodland =
		speciesOf(s.mixWith && s.mixAmount >= 0.5 ? s.mixWith : s.species).base !==
		undefined;
	for (let j = 0; j < at.length; j += 3) {
		const k = 5 * (j / 3);
		const u = anat[k]!,
			theta = anat[k + 1]!,
			t = anat[k + 2]!,
			part = anat[k + 3]!,
			side = anat[k + 4]!;
		let across = theta * 59 + 17 * u + 1.7 * Math.sin(7 * theta + 8 * u),
			along = (1 - u) * 113;
		if (part === 8) {
			coat[j] = u * side;
			coat[j + 1] = theta;
			coat[j + 2] = -1;
			continue;
		}
		// The back of a long, upright ear has a constant atlas angle.
		// Follow the actual pinna across its width and along its length.
		if (part === 2 && woodland) {
			across =
				((Math.abs(at[j]!) + 0.48 * at[j + 2]! - 0.19 * at[j + 1]!) * 365) /
				a.shoulderHeight;
			along = 32 * t;
		}
		if (part >= 3) {
			across = theta * (part === 3 ? 19 : 15) + t * 3;
			along = t * (part === 3 ? 38 : 24);
		}
		coat[j] = across + side * 11.65 + (s.seed % 503);
		coat[j + 1] = along * (long ? 0.62 : 1);
		coat[j + 2] = 1;
	}
	return coat;
}

const fibre = /*glsl*/ `
float catHash(vec2 p) {
	vec3 p3=fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973));
	p3+=dot(p3,p3.yzx+33.33);
	return fract((p3.x+p3.y)*p3.z);
}
float catFibre(vec2 p){
	vec2 i=floor(p),f=fract(p);
	f=f*f*(3.0-2.0*f);
	return mix(mix(catHash(i),catHash(i+vec2(1,0)),f.x),
		mix(catHash(i+vec2(0,1)),catHash(i+vec2(1,1)),f.x),f.y)-0.5;
}
`;
const functions = /*glsl*/ `
varying vec3 vCatHair;
varying vec3 vCatPoint;
uniform float catSeed;
${fibre}
float catStrand(vec2 p,float density) {
	float fine=1.0-smoothstep(0.16,0.64,density);
	float lock=catFibre(p*vec2(0.24,0.66));
	p.x+=lock*1.13;
	float fibre=catFibre(p);
	float tip=catFibre(p*vec2(2.91,1.81)+5.6);
	return (0.32*fibre+0.11*lock+0.53*tip*fine)*(1.0-smoothstep(0.55,1.8,density));
}
`;

// The same physical fibre spans fewer pixels as the camera withdraws.
// Fade by screen-space footprint, keeping the painted bands at a distance.
const hairs = /*glsl*/ `
// Blend the strands themselves at the ruff and ear, never the angles of
// unrelated UV islands. Compute direction per fragment, in rest space.
vec3 point=vCatPoint;
float back=max(0.0,-point.z);
float rad=length(vec3(point.x,point.y+0.035,back*0.77));
float angle=atan(abs(point.x)+0.51*back+0.001,point.y+0.035);
vec2 face=vec2(angle*93.0+point.z*17.0+2.7*sin(angle*4.0+rad*12.0),rad*95.0);
vec2 ear=vec2((abs(point.x)-0.25*point.y+point.z*0.46)*454.0,point.y*63.0);
face+=catSeed;
ear+=catSeed;
float head=smoothstep(-0.52,-0.32,point.z);
float pinna=smoothstep(0.19,0.324,point.y)*smoothstep(0.041,0.143,abs(point.x));
vec2 comb=head>0.5 ? (pinna>0.5 ? ear:face):vCatHair.xy;
vec2 dx=dFdx(comb),dy=dFdy(comb);
vec2 slope=dx.x*dFdy(vMapUv)-dy.x*dFdx(vMapUv);
float det=dx.x*dy.y-dx.y*dy.x;
vec2 sweep=slope*det/(det*det+0.0000001);
float footprint=length(vec2(dx.x,dy.x));
float nearFur=1.0-smoothstep(0.42,1.35,footprint);
float df=length(vec2(dFdx(face.x),dFdy(face.x)));
float de=length(vec2(dFdx(ear.x),dFdy(ear.x)));
float db=length(vec2(dFdx(vCatHair.x),dFdy(vCatHair.x)));
if(vCatHair.z>0.0){
	float strand=0.0;
	if(head<1.0) strand+=(1.0-head)*catStrand(vCatHair.xy,db);
	if(head>0.0 && pinna<1.0) strand+=head*(1.0-pinna)*catStrand(face,df);
	if(head*pinna>0.0) strand+=head*pinna*catStrand(ear,de);
	// Vary how far the hair at this pixel carries its root colour into the next stripe.
	vec2 slip=sweep*(0.049+0.86*strand);
	slip*=min(1.0,0.0018/max(0.00001,length(slip)));
	vec3 root=texture2D(map,vMapUv-slip).rgb*diffuse;
	diffuseColor.rgb=mix(diffuseColor.rgb,root,0.69*nearFur);
	diffuseColor.rgb*=max(0.36,1.0+strand);
	diffuseColor.rgb+=max(0.0,strand)*0.041;
}
`;
const finish = /*glsl*/ `
float edge=1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
if(vCatHair.z>0.0){
	// Let grazing light lift just the tips of the coat.
	outgoingLight*=1.0-0.27*edge;
	outgoingLight+=0.23*edge*edge*sqrt(max(outgoingLight,vec3(0.0)));
}else{
	// The tear film stays on the cornea as the pupil moves under it.
	float r=length(vCatHair.xy);
	float glint=length((vCatHair.xy-vec2(-0.29,0.31))*vec2(0.86,1.12));
	float highlight=1.0-smoothstep(0.047,0.128,glint);
	float height=abs(vMapUv.y-(vMapUv.y>0.13?0.192:0.074));
	float wet=1.0-smoothstep(0.038,0.049,height);
	float water=(1.0-smoothstep(0.01,0.051,abs(r-0.85)))*smoothstep(0.41,0.79,-vCatHair.y);
	outgoingLight+=vec3(0.86,0.93,1.0)*wet*(0.12*water+0.57*highlight+0.095*edge*edge);
}
`;

/** All three live views share this material. The baked coat remains the
 * portable base colour for exports and the fallback for distant shots. */
export function shadeCat(
	a: MadeAnimal,
	geo: THREE.BufferGeometry,
	mat: THREE.MeshToonMaterial,
) {
	if (!a.portrait || (a.settled.cat && a.settled.mixAmount >= 0.5)) return;
	geo.setAttribute("catHair", new THREE.BufferAttribute(catComb(a), 3));
	const tip = 3 * B.head;
	const bind = a.portrait!.map(
		(v, i) =>
			(v - (i % 3 === 0 ? 0 : a.rest.tail[tip + (i % 3)]!)) / a.shoulderHeight,
	);
	geo.setAttribute("catPoint", new THREE.BufferAttribute(bind, 3));
	mat.onBeforeCompile = (shader) => {
		shader.uniforms.catSeed = { value: a.settled.seed % 503 };
		shader.vertexShader =
			"attribute vec3 catHair,catPoint;\nvarying vec3 vCatHair,vCatPoint;\n" +
			shader.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvCatHair=catHair; vCatPoint=catPoint;",
			);
		shader.fragmentShader =
			functions +
			shader.fragmentShader
				.replace("#include <map_fragment>", "#include <map_fragment>\n" + hairs)
				.replace(
					"#include <opaque_fragment>",
					finish + "\n#include <opaque_fragment>",
				);
	};
	mat.customProgramCacheKey = () => "animal-cat-coat";
}

/** Give the fine, single-triangle tips partial coverage. Opaque locks
 * and solid detail meshes keep the normal depth pass. */
export function shadeTips(name: string, mat: THREE.MeshToonMaterial) {
	if (
		name === "mane" ||
		name === "goat_beard" ||
		name === "tail_tuft" ||
		name === "fleece"
	) {
		// Work in lock coordinates so fine fibres stay attached during motion.
		const wool = name === "fleece";
		mat.onBeforeCompile = (shader) => {
			const nap = wool
				? `
			vec2 p=vMapUv*vec2(5.8,4.9);
			// Crimp the fibres in the lock's frame, retaining the broad
			// shading when individual curls become subpixel.
			vec2 warp=vec2(catFibre(p),catFibre(p+71.3));
			p+=warp*1.67;
			float curl=catFibre(2.3*p);
			float coverage=1.0-smoothstep(0.37,1.6,length(fwidth(p)));
			float shade=0.18*warp.x+0.17*curl+coverage*(0.32*catFibre(6.4*p)+0.18*sin(34.0*curl));
			`
				: `
			vec2 p=vMapUv*vec2(67.0,3.1);
			p.x+=catFibre(p*vec2(0.05,0.6))*4.0;
			float shade=0.47*catFibre(p)+0.39*catFibre(2.0*p);
			`;
			shader.fragmentShader =
				fibre +
				shader.fragmentShader.replace(
					"#include <map_fragment>",
					"#include <map_fragment>" + nap + "diffuseColor.rgb*=1.0+shade;",
				);
		};
		mat.customProgramCacheKey = () => (wool ? "animal-fleece" : "animal-locks");
		return;
	}
	if (name !== "guard_hairs") return;
	mat.transparent = true;
	mat.opacity = 0.54;
	mat.depthWrite = false;
	mat.forceSinglePass = true;
	// Each guard hair is one independent triangle with the tip last.
	// Let the underlying colour through as the shaft tapers away.
	mat.onBeforeCompile = (shader) => {
		shader.vertexShader =
			"varying float vTip;\n" +
			shader.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvTip = gl_VertexID % 3 == 2 ? 1.0 : 0.0;",
			);
		shader.fragmentShader =
			"varying float vTip;\n" +
			shader.fragmentShader.replace(
				"#include <opaque_fragment>",
				"diffuseColor.a *= 1.0 - 0.84 * smoothstep(0.25,1.0,vTip);\n#include <opaque_fragment>",
			);
	};
	mat.customProgramCacheKey = () => "animal-cat-tips";
}
