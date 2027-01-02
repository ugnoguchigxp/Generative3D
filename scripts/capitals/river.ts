import { PlaneGeometry } from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { noise } from "../../src/parts/han-market/glsl";
// Just above the opaque water, which also works without the extra reflection pass.
export function surface() {
	const plane = new Reflector(new PlaneGeometry(420, 58), {
		textureWidth: 768,
		textureHeight: 432,
		multisample: 0,
		shader: {
			uniforms: {
				color: { value: null },
				tDiffuse: { value: null },
				textureMatrix: { value: null },
			},
			vertexShader: `
 uniform mat4 textureMatrix;
 varying vec4 projected;
 varying vec3 world;
 void main(){
 projected=textureMatrix*vec4(position,1.);
 world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
			fragmentShader: `${noise}
 uniform sampler2D tDiffuse;
 varying vec4 projected;
 varying vec3 world;
 void main(){
 vec3 eye=normalize(cameraPosition-world);
 vec2 p=world.xz;
 float d=length(cameraPosition-world);
 float ripple=mottling(p*vec2(3.,13.))-.5;
 float choppy=mottling(p*vec2(1.6,8.)+ripple*.4)-.5;
 float wave=mottling(p*vec2(1.3,4.1))-.5;
 float v=(choppy+.43*ripple+.7*wave);
 vec2 uv=projected.xy/projected.w+vec2(choppy*.02,v*.058)*(1.-smoothstep(32.,110.,d));
 vec3 mirror=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
 float fresnel=.21+.49*pow(1.-max(0.,eye.y),3.);
 vec3 green=vec3(.072,.168,.146)*(.83+.26*wave+.32*choppy);
 vec3 color=mix(green,mirror,fresnel);
 color+=vec3(.35,.31,.21)*smoothstep(.65,.93,v)*smoothstep(.26,.68,eye.x);
 gl_FragColor=vec4(color,1.);
 }`,
		},
	});
	plane.rotation.x = -Math.PI / 2;
	plane.position.y = -1.445;
	return plane;
}
