/** Level streets between houses. Reuse the open road's width, gutters and cross section,
 * but cut off the outside slope at the walls and let rails sit flush in the paving. */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	Mesh,
	MeshLambertMaterial,
	Vector3,
	type Texture,
} from "three";
import { groundNoise } from "../climate/glsl";
import { countryRoad, footpath, type Paving } from "./kinds";
import { layPath, type PathPoint } from "./lay";
import { footpathSection, roadSection, Part } from "./section";
import { surfaceGlsl, pavingGlsl } from "./surfaces";

type Street = {
	width: number;
	paving: Paving;
	/** A pavement on each side, two gutters and a pair of embedded tracks. Gauge and track centres in metres. */
	tram?: { pavement: number; gauge: number; spacing: number };
	tint?: number;
	scale?: number;
	wet?: number;
};
const vary = /*glsl*/ `
varying vec3 vStreet;
varying vec3 vPositionStreet;
varying vec4 vStreetClip;
`;
const common =
	/*glsl*/ `
uniform float uWet;
uniform sampler2D streetMirror;
uniform vec3 streetSize;
uniform vec3 streetLight;
uniform vec3 streetTint;
uniform float streetScale;
const vec3 uLeaf=vec3(.35,.41,.23),uEvergreen=vec3(.21,.31,.18);
float hash(vec3 p){
 p=fract(p*.3183099+vec3(.71,.113,.419))*17.;
 return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
` +
	groundNoise +
	surfaceGlsl;
const road = /*glsl*/ `
 // Distance from the running edge, signed towards the flangeway.
 float edge=streetSize.y*.5-abs(abs(q.y)-streetSize.z*.5);
 float steel=band(edge,-.061,.0,du);
 float iron=band(edge,-.081,.071,du);
 float slot=band(edge,.0,.042,du);
 float soot=1.-smoothstep(.06,.29,abs(edge));
 paint*=1.-.41*soot;
 paint=mix(paint,vec3(.091,.067,.051),iron);
 paint=mix(paint,vec3(.012,.009,.007),slot);
 paint=mix(paint,vec3(.31,.29,.26)*(.72+.48*noise2(q*vec2(4.,123.))),steel);
 glimmer+=steel*.39;
 if(part==${Part.kerb}.){
  paint=vec3(.44,.37,.29)*(.69+.42*weather)*(1.-joints(q.x,.87,.006,ds)*.66);
 }else if(part==${Part.apron}.){
  float drain=band(abs(mod(q.x,5.4)-2.7),-.1,.34,ds);
  float bars=joints(q.x,.048,.013,ds);
  paint=mix(vec3(.105,.092,.077)*(.69+.55*weather),vec3(.09,.074,.064)*(1.-.87*bars),drain);
  glimmer+=.11;
 }
`;
const rain = /*glsl*/ `
 vec3 ray=normalize(vPositionStreet-cameraPosition);
 float ripple=noise2(vPositionStreet.xz*vec2(6.,31.));
 float pooled=smoothstep(.522,.599,weather+.08*(ripple-.5))*(1.-.18*fall);
 float water=uWet*(.11+.84*pooled)*(.28+.72*pow(1.-abs(ray.y),2.));
 float wet=clamp(water+glimmer,.0,.83);
 vec2 uv= vStreetClip.xy/vStreetClip.w*vec2(.5,-.5)+.5;
 uv+=vec2(surface.tilt.x*.024+(ripple-.5)*.006,(ripple-.5)*.017+surface.tilt.y*.028);
 if(cameraPosition.y<12.){
  paint*=1.-.76*wet;
  totalEmissiveRadiance+=wet*texture2D(streetMirror,uv).rgb;
 }
 diffuseColor.rgb=paint;
`;

/** Reflection and sun are live references shared with daylight/three. */
export function streetPath(
	points: readonly PathPoint[],
	options: Street,
	light: Vector3,
	reflection: { value: Texture | null },
) {
	const { width, paving, tram, tint = 0xffffff, scale = 1, wet = 0 } = options;
	if (!(width > 0 && scale > 0) || points.length < 2)
		throw Error("street dimensions");
	const half = width / 2;
	const block = tram
		? roadSection(
				{
					...countryRoad,
					half,
					apron: 0.27,
					pavement: tram.pavement,
					left: "pavement",
					right: "pavement",
				},
				{ paving },
			)
		: footpathSection(footpath(paving, width));
	block.bands = block.bands.filter((b) => b.part !== Part.lip);
	for (const { from, to, part } of block.bands) {
		for (const c of [from, to]) {
			c.lift = !tram
				? 0
				: part === Part.pavement || (part === Part.kerb && c.lift > 0)
					? 0.035
					: part === Part.apron || part === Part.kerb
						? -0.018 * Math.max(0, (Math.abs(c.u) - half) / 0.27)
						: 0;
		}
	}
	const path = layPath(points, () => block);
	const g = new BufferGeometry();
	g.setAttribute("position", new BufferAttribute(path.position, 3));
	g.setAttribute("normal", new BufferAttribute(path.normal, 3));
	g.setAttribute("aRoad", new BufferAttribute(path.road, 4));
	g.setAttribute("aEdge", new BufferAttribute(path.edge, 4));
	g.setIndex(new BufferAttribute(path.index, 1));
	const mat = new MeshLambertMaterial();
	mat.customProgramCacheKey = () => "street-" + paving + (tram ? "-tram" : "");
	mat.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, {
			streetMirror: reflection,
			streetLight: { value: light },
			streetTint: { value: new Color(tint) },
			streetScale: { value: scale },
			streetSize: {
				value: new Vector3(half, tram?.gauge ?? 0, tram?.spacing ?? 0),
			},
			uWet: { value: wet },
		});
		shader.vertexShader =
			vary +
			"attribute vec4 aRoad; attribute vec4 aEdge;\n" +
			shader.vertexShader.replace(
				"#include <project_vertex>",
				`
   #include <project_vertex>
   vStreet=vec3(aRoad.yx,aEdge.x);
   vPositionStreet=(modelMatrix*vec4(position,1.)).xyz;
   vStreetClip=gl_Position;`,
			);
		shader.fragmentShader =
			vary +
			common +
			pavingGlsl[paving] +
			(tram && paving !== "tiles" ? pavingGlsl.tiles : "") +
			shader.fragmentShader.replace(
				"#include <color_fragment>",
				`
   vec2 q=vStreet.xy;
   float part=vStreet.z;
   float fall=clamp(abs(q.y)/streetSize.x,0.,1.);
   float weather=.56*fbm2(vPositionStreet.xz*.9)+.29*noise2(q*2.25)+.15*noise2(q*19.);
   vec2 pathUV=q*streetScale;
   lookFrom(pathUV);
   Surface surface=${paving}Paving(pathUV,pathUV.y,fall);
   ${
			tram
				? `if(part==${Part.pavement}.){
    vec2 tileUV=q*.5;
    lookFrom(tileUV);
    surface=tilesPaving(tileUV,tileUV.y,.24);
   }`
				: ""
		}
   vec3 paint=pow(surface.colour,vec3(1.75))*streetTint*(.56+.92*weather);
   paint*=1.+clamp(2.1*dot(surface.tilt,streetLight.xz),-.44,.41);
   paint*=.62+.37*noise2(q*53.)+.33*noise2(q*21.);
   float glimmer=0.;
   lookFrom(q);
   ${tram ? road : ""}
   ${rain}
  `,
			);
	};
	const mesh = new Mesh(g, mat);
	mesh.receiveShadow = true;
	mesh.name = tram ? "tramway" : "path-" + paving;
	return mesh;
}
