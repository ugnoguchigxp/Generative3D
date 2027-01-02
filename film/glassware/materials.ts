import {
	Color,
	DoubleSide,
	ShaderMaterial,
	Vector3,
	Vector4,
	type Texture,
} from "three";

import type { GlassShape } from "../../src/things/kit/glassware";

// Three applies the instance transform to both the vertex and its normal.
// In particular, a batch can reuse the exact same print and reflections.
const project = `
    #include <beginnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <project_vertex>
`;

// Both halves of the wall use the same lighting, even in a scene without an environment map.
const vertexShader = `
attribute float surface;
varying vec3 vNormal, vEye, vLocal;
varying float vSurface;
void main(){
	${project}
	vEye=-(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
	vLocal=position;
	vNormal=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);
	vSurface=surface;
}`;

const light = `
varying vec3 vNormal, vEye, vLocal;
varying float vSurface;
float pane(vec3 r, float angle, float width, float softness){
	float d=abs(dot(r.xz,vec2(cos(angle),-sin(angle))));
	float ahead=dot(r.xz,vec2(sin(angle),cos(angle)));
	return smoothstep(0.,.12,ahead)*(1.-smoothstep(width,width+softness,d))
		*smoothstep(-.55,-.2,r.y)*(1.-smoothstep(.65,.89,r.y));
}
float windows(vec3 r){
	return pane(r,-1.34,.115,.065)*.88 + pane(r,-1.07,.012,.035)*.64
		+pane(r,1.93,.042,.08)*.92 + pane(r,2.19,.15,.34)*.27
		+smoothstep(.85,.96,r.y)*.76;
}`;
const end = `
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;

export function glassMaterial(
	{ mm, height, radius }: GlassShape,
	front: boolean,
	amber: boolean,
	print?: Texture,
) {
	return new ShaderMaterial({
		vertexShader,
		transparent: true,
		depthWrite: false,
		side: DoubleSide,
		forceSinglePass: true,
		uniforms: {
			width: { value: radius * 1.5 },
			print: { value: print ?? null },
			printed: { value: !!print },
			high: { value: height },
			front: { value: front },
			amber: { value: amber },
			mm: { value: mm },
		},
		fragmentShader:
			light +
			`
uniform bool front, amber, printed;
uniform float mm, high, width;
uniform sampler2D print;
void main(){
	bool outside=vSurface>.5;
	if((gl_FrontFacing==outside)!=front) discard;
	vec3 n=normalize(vNormal), eye=normalize(vEye);
	vec3 r=reflect(-eye,n);
	float edge=pow(max(0.,1.-abs(dot(n,eye))),2.);
	float heel=1.-smoothstep(0.,6.,vLocal.y/mm);
	float bend=abs(n.y);
	float w=windows(r);
	float line=pow(max(0.,1.-abs(r.y-.45)),14.);
	float shine=(w*(.23+.48*edge+.32*bend)+line*.52*bend)*(front?1.:.6);
	float shade=clamp(.8*edge+.5*heel+.39*bend,0.,1.);
	vec3 tint=amber?vec3(.235,.050,.003):vec3(.49,.73,.74);
	vec3 dark=amber?vec3(.050,.009,.002):vec3(.022,.06,.074);
	vec3 body=mix(tint,dark,shade);
	float alpha=(amber?.34:.013)+.58*edge+.13*heel+.11*bend;
	// One broad reflection on the outside, a fainter one inside the thickness.
	float face=outside?1.:.42;
	float a=clamp(alpha+shine,0.,1.);
	vec3 c=mix(body,vec3(1.32,1.41,1.45),shine/max(a,.001));
	vec2 uv=vec2(.5+atan(vLocal.x,vLocal.z)*length(vLocal.xz)/width,vLocal.y/high);
	float ink=0.;
	if (printed && outside && vLocal.z>0. && uv.x>0. && uv.x<1.) ink=texture2D(print,uv).a;
	gl_FragColor=mix(vec4(c,a*face),vec4(.96,.946,.825,.96),ink);
` +
			end,
	});
}

export function liquidMaterial(falling = false) {
	return new ShaderMaterial({
		vertexShader,
		defines: falling ? { FALLING: 1 } : {},
		side: DoubleSide,
		transparent: true,
		depthWrite: false,
		forceSinglePass: false,
		uniforms: {
			tint: { value: new Color() },
			strength: { value: 0 },
			haze: { value: 0 },
			impact: { value: new Vector4(0, 0, 0, 0) },
			level: { value: 0 },
			up: { value: new Vector3(0, 1, 0) },
			radius: { value: 0 },
		},
		fragmentShader:
			light +
			`
uniform vec3 tint, up;
uniform vec4 impact;
uniform float strength, haze, level, radius;
void main(){
	vec3 n=normalize(vNormal), eye=normalize(vEye);
	vec3 r=reflect(-eye,n);
	#ifdef FALLING
		float phase=310.*vLocal.y+impact.z*29.;
		n=normalize(n+vec3(.032*sin(phase)+.015*cos(2.2*phase),.033*cos(phase),0.));
		r=reflect(-eye,n);
	#else
		if (vSurface>.5 && impact.w>0.) {
			vec2 d=(vLocal.xz-impact.xy)/radius;
			float distanceFromJet=length(d);
			float wave=sin(distanceFromJet*28.-impact.z*23.);
			n.xz+=d/max(.001,distanceFromJet)*(.38*wave*exp(-2.8*distanceFromJet)*impact.w);
			n=normalize(n);
			r=reflect(-eye,n);
		}
	#endif
	float ndv=abs(dot(n,eye));
	float edge=pow(max(0.,1.-ndv),2.);
	float low=clamp((level-dot(up,vLocal))/radius,0.,1.);
	float contact=1.-smoothstep(.0,.045,abs(level-dot(up,vLocal))/radius);
	float lightness=.74+.21*dot(n,normalize(vec3(-.65,.8,.38)))+.19*vSurface;
	float across=dot(n,normalize(vec3(-.83,.0,.5)));
	vec3 base=tint*lightness*mix(.38,1.,ndv)*(1.-.49*low);
	base+=tint*.35*pow(max(across,0.),6.);
	float sky=.6+.25*vLocal.x/radius-.28*vLocal.z/radius;
	base=mix(base,sky*(.8*tint+.19*vec3(.8,1.,1.)),vSurface);

	base=mix(base,vec3(.94,.91,.79),.27*haze);
	float shine=windows(r)*(.048+.14*edge+.72*vSurface);
	shine+=vSurface*.17*pow(max(0.,1.-abs(r.y-.31)),16.);
	float line=contact*(1.-vSurface);
	base*=1.-.41*line;
	float a=strength*(.6+.35*ndv)+.17*edge+.24*line+.09*vSurface;
	#ifdef FALLING
		shine+=.31*windows(r)+.13*pow(1.-ndv,3.);
		a*=.72;
		base=mix(base,tint*1.18,.35*ndv);
	#endif
	a=mix(a,.98,haze);
	vec3 c=mix(base,vec3(1.12,1.19,1.2),shine/(shine+a+.001));
	gl_FragColor=vec4(c,clamp(a+shine,0.,1.));
` +
			end,
	});
}

/** Pores run across the stopper. Grain is in object space and follows the cork. */
export function corkMaterial(mm: number, height: number) {
	return new ShaderMaterial({
		uniforms: { mm: { value: mm }, high: { value: height } },
		vertexShader: `
			varying vec3 local, n;
			void main(){
				${project}
				local=position;
				n=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);
			}`,
		fragmentShader:
			`
			varying vec3 local, n;
			uniform float mm, high;
			float hash(vec3 p){
				p=fract(p*vec3(.1031,.1030,.0973));
				p+=dot(p,p.yzx+33.33);
				return fract((p.x+p.y)*p.z);
			}
			float grain(vec3 p){
				vec3 f=smoothstep(0.,1.,fract(p)), a=floor(p);
				vec3 ex=vec3(1.,0.,0.),ey=ex.zxy,ez=ex.yzx;
				return mix(mix(mix(hash(a),hash(a+ex),f.x),mix(hash(a+ey),hash(a+ey+ex),f.x),f.y),
					mix(mix(hash(a+ez),hash(a+ez+ex),f.x),mix(hash(a+ez+ey),hash(a+ez+ey+ex),f.x),f.y),f.z);
			}
			void main(){
				vec3 p=local/mm;
				float noise=grain(p*3.);
				float pores=grain(p*vec3(.43,2.3,.53)+noise*.45);
				float key=max(0.,dot(normalize(n),normalize(vec3(-.65,.78,.43))));
				vec3 wood=mix(vec3(.29,.13,.049),vec3(.76,.48,.24),.6*noise+.4*grain(p*.75));
				wood*=1.-.78*smoothstep(.67,.86,pores);
				wood*=.48+.52*smoothstep(-2.,3.,(local.y-high)/mm);
				gl_FragColor=vec4(wood*(.36+.76*key),1.);
		` + end,
	});
}
