import { baths } from "../../src/algorithms/greek-town";
import {
	DepthTexture,
	HalfFloatType,
	Mesh,
	OrthographicCamera,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	UnsignedByteType,
	Vector2,
	WebGLRenderTarget,
	type WebGLRenderer,
	type PerspectiveCamera,
} from "three";

/** Recover the nearby surfaces from the depth buffer. At an edge, prefer the neighbour on this side. */
const shade = /* glsl */ `
uniform sampler2D imageMap, depthMap;
uniform vec2 texel, span;
uniform mat4 worldFromEye;
uniform vec2 basin;
uniform vec2 bathCentre;
uniform float nearPlane, farPlane;
varying vec2 coord;
vec3 eye(vec2 uv) {
	float d = texture2D(depthMap,uv).r;
	float z = nearPlane*farPlane/(farPlane-d*(farPlane-nearPlane));
	return vec3((uv-.5)*span,-1.)*z;
}
vec3 along(vec3 centre,vec2 stepUV) {
	vec3 a = centre - eye(coord-stepUV), b = eye(coord+stepUV)-centre;
	return abs(a.z)<abs(b.z)?a:b;
}
float contact(vec3 centre) {
	vec3 normal = normalize(cross(along(centre,vec2(texel.x,0.)),along(centre,vec2(0.,texel.y))));
	float pixel = -centre.z * span.y * texel.y;
	float noise = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
	float angle = noise*6.28318;
	vec2 dir = vec2(cos(angle),sin(angle));
	float sum=0.;
	float radius=min(1.75,pixel*100.);
	for (int i=0;i<20;i++) {
		float t = (float(i)+noise)/20.;
		vec2 offset=dir*(1.5+radius*t*t/pixel);
		vec3 v=eye(coord+floor(offset+.5)*texel)-centre;
		float d=max(.0001,length(v));
		sum+=max(0.,dot(normal,v)/d-.073-.23*pixel/d)*(1.-smoothstep(.12,1.7,d));
		dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
	}
	return min(.64,sum*.143)*(1.-smoothstep(65.,155.,-centre.z));
}
// Stop at the first visible surface, even when a hanging towel crosses a plume.
vec3 vapour(vec3 rgb,vec3 centre){
 vec3 start=worldFromEye[3].xyz;
 start.xz-=bathCentre;
 if(dot(start.xz,start.xz)>85.)return rgb;
 vec3 ray=mat3(worldFromEye)*centre;
 float reach=min(10.,length(ray));
 ray=normalize(ray);
 float mist=0.;
 for(int i=0;i<16;i++){
  vec3 p=start+ray*(float(i)+.5)*reach/16.;
  if(p.y<.75||p.y>4.1)continue;
  float h=p.y-.75;
  float swirl=.134*sin(p.y*5.+p.x*3.)+.11*sin(p.z*8.+p.x*5.-p.y*3.);
  float apron=abs(length(p.xz)-4.1+swirl);
  float pool=(1.-smoothstep(.24,.833,apron))*exp(-h*2.);
  float height=p.y-2.01;
  float radius=length(p.xz-vec2(swirl,4.802+swirl*.55));
  float steam=(1.-smoothstep(.089,.44+.22*max(0.,height),radius))*step(0.,height)*exp(-height*1.52);
  mist+=(.126*pool+.46*steam)*(.77+.22*sin(26.*swirl+p.y*9.));
 }
 return mix(rgb,vec3(.794,.754,.694),1.-exp(-mist*reach/16.));
}
vec3 reflected(vec3 rgb,vec3 centre) {
	vec3 site=(worldFromEye*vec4(centre,1.)).xyz;
	vec2 at=site.xz-basin;
	vec2 chamber=site.xz-bathCentre;
	float distanceInRoom=length(chamber);
	bool inside=distanceInRoom<5.31;
	if(!inside && (at.x<.72||at.x>10.28||at.y<1.36||at.y>5.39))return rgb;
	bool pool=inside?abs(site.y-.752)<.002:abs(site.y-.61)<.002&&at.y<2.57;
	bool floorStone=inside?abs(site.y-.42)<.002&&distanceInRoom>1.62:abs(site.y-.15)<.002&&at.y>3.1;
	if(!pool&&!floorStone)return rgb;
	float ripple=sin(at.x*38.+sin(at.y*41.))+sin(at.y*91.-at.x*17.);
	float irregular=sin(at.y*8.+sin(at.x*9.)*2.)*.102+sin(at.x*21.+at.y*19.)*.043+.023*ripple;
	float d=length(vec2(mod(at.x-.25,3.5)-1.75,(at.y-3.19)*.62));
	float film=pool?1.:1.-smoothstep(.53,.62,d+irregular);
	if(inside&&!pool)film=smoothstep(2.39,3.16,distanceInRoom+irregular*3.)*.86;
	if(film<=.001)return rgb;
	vec3 up=vec3(worldFromEye[0].y,worldFromEye[1].y,worldFromEye[2].y);
	vec3 viewRay=normalize(centre);
	vec3 outgoing=reflect(viewRay,up);
	outgoing.xy+=vec2(ripple,cos(at.x*42.+at.y*51.))*(pool?.037:.006);
	float fresnel=pow(clamp(1.+dot(up,viewRay),0.,1.),3.);
	float sheen=(pool?.24:.14)+.62*fresnel;
	for(int i=1;i<=24;i++){
		float stepNo=float(i);
		vec3 p=centre+outgoing*(.042*stepNo+.005*stepNo*stepNo);
		if(p.z>-.06)break;
		vec2 uv=.5-p.xy/(p.z*span);
		if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
		float gap=eye(uv).z-p.z;
		if(gap>0.&&gap<.35) {
			vec3 reflection=texture2D(imageMap,uv).rgb;
			return mix(rgb*.72,reflection,sheen*film)+rgb*.28*(1.-film);
		}
	}
	return mix(rgb,vec3(.29,.36,.4),film*sheen*.37);
}
void main(){
	vec3 rgb=texture2D(imageMap,coord).rgb;
	vec3 centre=eye(coord);
	if(centre.z>-155.) {
		rgb=reflected(rgb,centre);
		float occ=contact(centre);
		rgb*=vec3(1.)-occ*vec3(.96,.998,1.);
		rgb=vapour(rgb,centre);
	}
	// Keep the blue bounce in shade and roll off the brightest sunlit limestone.
	rgb = max(vec3(0.),rgb*1.055 - vec3(.012,.008,.002));
	vec3 over=max(vec3(0.),rgb-.72);
	rgb=rgb-over+.28*over/(over+.28);
	gl_FragColor=vec4(rgb,1.);
	#include <colorspace_fragment>
}
`;

export function shaded(renderer: WebGLRenderer, camera: PerspectiveCamera) {
	const target = new WebGLRenderTarget(1, 1, {
		type: renderer.extensions.has("EXT_color_buffer_float")
			? HalfFloatType
			: UnsignedByteType,
		samples: 4,
		depthTexture: new DepthTexture(1, 1),
	});
	const result = new Scene(),
		ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
	const texel = new Vector2(),
		span = new Vector2(),
		basin = new Vector2(),
		bathCentre = new Vector2();
	result.add(
		new Mesh(
			new PlaneGeometry(2, 2),
			new ShaderMaterial({
				uniforms: {
					imageMap: { value: target.texture },
					depthMap: { value: target.depthTexture },
					nearPlane: { value: camera.near },
					farPlane: { value: camera.far },
					texel: { value: texel },
					span: { value: span },
					worldFromEye: { value: camera.matrixWorld },
					basin: { value: basin },
					bathCentre: { value: bathCentre },
				},
				vertexShader: `varying vec2 coord; void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
				fragmentShader: shade,
				depthTest: false,
				depthWrite: false,
			}),
		),
	);
	return (scene: Scene, water: { x: number; z: number }, origin: number) => {
		basin.set(water.x - origin, water.z);
		bathCentre.set(baths.x - origin, baths.z);
		const { width, height } = renderer.domElement;
		target.setSize(width, height);
		texel.set(1 / width, 1 / height);
		const p = camera.projectionMatrix.elements;
		span.set(2 / p[0], 2 / p[5]);
		renderer.setRenderTarget(target);
		renderer.render(scene, camera);
		renderer.setRenderTarget(null);
		renderer.render(result, ortho);
	};
}
