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

/** Adapted from the Greek town depth pass. Recover the nearby surfaces from the depth buffer. At an edge, prefer the neighbour on this side. */
const shade = /* glsl */ `
uniform sampler2D imageMap, depthMap;
uniform vec2 texel, span;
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
	// At town scale collect shadows under eaves and along the foot of the wall.
	float radius=mix(1.75,6.8,smoothstep(71.,208.,-centre.z));
	radius=min(radius,pixel*100.);
	for (int i=0;i<20;i++) {
		float t = (float(i)+noise)/20.;
		vec2 offset=dir*(1.5+radius*t*t/pixel);
		vec3 v=eye(coord+floor(offset+.5)*texel)-centre;
		float d=max(.0001,length(v));
		sum+=max(0.,dot(normal,v)/d-.073-.23*pixel/d)*(1.-smoothstep(.072*radius,radius,d));
		dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
	}
	return min(.64,sum*.143)*(1.-smoothstep(148.,417.,-centre.z));
}
void main(){
	vec3 rgb=texture2D(imageMap,coord).rgb;
	vec3 centre=eye(coord);
	if(centre.z>-417.) {
		float occ=contact(centre);
		rgb*=vec3(1.)-occ*vec3(.96,.998,1.);
	}
	// Keep the blue bounce in shade and roll off the sun on the earthworks.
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
	const nearPlane = { value: camera.near };
	const texel = new Vector2(),
		span = new Vector2();
	result.add(
		new Mesh(
			new PlaneGeometry(2, 2),
			new ShaderMaterial({
				uniforms: {
					imageMap: { value: target.texture },
					depthMap: { value: target.depthTexture },
					nearPlane,
					farPlane: { value: camera.far },
					texel: { value: texel },
					span: { value: span },
				},
				vertexShader: `varying vec2 coord; void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
				fragmentShader: shade,
				depthTest: false,
				depthWrite: false,
			}),
		),
	);
	return (scene: Scene) => {
		nearPlane.value = camera.near;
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
