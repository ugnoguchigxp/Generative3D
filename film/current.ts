/**
 * 目に見えない流れを、画に出す。線を走る電気（金色）と、管の中を落ちる水（青）。どちらも、どこまで届いたかを0から1で決める。
 */
import * as T from "three";

type V3 = readonly [number, number, number];
const vertex = `varying vec2 vLies;varying vec3 vFace;varying vec3 vSeen;
void main(){vLies=uv;vec4 p=modelViewMatrix*vec4(position,1.);vFace=normalize(normalMatrix*normal);vSeen=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`;
export function current(
	line: readonly V3[],
	{
		round = 0.05,
		kind = "gold" as "gold" | "water",
		/** 光の粒の間（m）と、毎秒の速さ（m）。 */
		apart = 6,
		speed = 24,
		smooth = true,
	} = {},
) {
	const points = line.map((p) => new T.Vector3(...p));
	const curve = smooth
		? new T.CatmullRomCurve3(points, false, "centripetal")
		: points
				.slice(1)
				.reduce(
					(path, p, i) => (path.add(new T.LineCurve3(points[i]!, p)), path),
					new T.CurvePath<T.Vector3>(),
				);
	const long = curve.getLength();
	const shape = new T.TubeGeometry(
		curve as T.Curve<T.Vector3>,
		Math.min(900, Math.max(24, line.length * 12)),
		round,
		10,
	);
	const uniforms = {
		reach: { value: 1 },
		second: { value: 0 },
		much: { value: 1 },
		length_: { value: long },
		apart: { value: apart },
		speed: { value: speed },
	};
	const object = new T.Mesh(
		shape,
		new T.ShaderMaterial({
			uniforms,
			transparent: true,
			depthWrite: false,
			blending: kind === "gold" ? T.AdditiveBlending : T.NormalBlending,
			vertexShader: vertex,
			fragmentShader:
				kind === "gold"
					? `uniform float reach,second,much,length_,apart,speed;varying vec2 vLies;varying vec3 vFace,vSeen;
void main(){if(vLies.x>reach)discard;float m=abs(dot(normalize(vFace),normalize(vSeen)));
float w=fract((vLies.x*length_-second*speed)/apart);float run=pow(1.-abs(w*2.-1.),4.);
float tip=reach<1.?exp(-(reach-vLies.x)*length_*.18):0.;
vec3 c=mix(vec3(.86,.5,.12),vec3(1.,.85,.5),m*m)*(.55+.9*run+2.2*tip);
gl_FragColor=vec4(c,much*smoothstep(0.,.35,m));
#include <colorspace_fragment>
}`
					: `uniform float reach,second,much,length_,apart,speed;varying vec2 vLies;varying vec3 vFace,vSeen;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){if(vLies.x>reach)discard;float m=abs(dot(normalize(vFace),normalize(vSeen)));
float s=vLies.x*length_-second*speed;float a=vLies.y*6.2832;
float w=n(vec2(s/apart,sin(a)*2.+3.))*.6+n(vec2(s*3./apart,cos(a)*4.+9.))*.4;
vec3 c=mix(vec3(.1,.3,.44),vec3(.55,.8,.9),smoothstep(.35,.8,w))*(.7+.5*m);
gl_FragColor=vec4(c,much*(.72+.28*m));
#include <colorspace_fragment>
}`,
		}),
	);
	object.renderOrder = 4;
	object.frustumCulled = false;
	return {
		object,
		at(second: number, reach = 1, much = 1) {
			uniforms.second.value = second;
			uniforms.reach.value = reach;
			uniforms.much.value = much;
			object.visible = much > 0.003 && reach > 0;
		},
	};
}
