import {
	AdditiveBlending,
	Color,
	CylinderGeometry,
	DoubleSide,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	NormalBlending,
	PlaneGeometry,
	Quaternion,
	ShaderMaterial,
	Vector3,
} from "three";
import { clamp } from "../../src/algorithms/vector";

export const noiseGLSL = `
float hash2(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash2(a),hash2(a+vec2(1,0)),f.x),mix(hash2(a+vec2(0,1)),hash2(a+vec2(1,1)),f.x),f.y);
}
float cloud(vec2 p){
 return .53*noise2(p)+.26*noise2(2.13*p+3.)+.14*noise2(4.26*p)+.07*noise2(8.84*p);
}`;

/** Four spare elements of each instance matrix hold opacity, phase and billboard dimensions. */
export function mist(parent: Group, capacity: number, glowing = false) {
	const material = new ShaderMaterial({
		transparent: true,
		depthWrite: false,
		blending: glowing ? AdditiveBlending : NormalBlending,
		vertexShader: `
 varying vec2 v; varying vec4 tint; varying float phase;
 void main(){
 v=position.xy*2.;
 mat4 m=instanceMatrix;
 phase=m[1].w;
 tint=vec4(instanceColor,m[0].w);
 vec4 centre=modelViewMatrix*vec4(m[3].xyz,1.);
 centre.xy+=v*vec2(m[0].x,m[1].y)*length(modelViewMatrix[0].xyz);
 gl_Position=projectionMatrix*centre;
 }`,
		fragmentShader: `
 varying vec2 v; varying vec4 tint; varying float phase;
 ${noiseGLSL}
 void main(){
 float a=1.-dot(v,v);
 if(a<0.)discard;
 ${
		glowing
			? `gl_FragColor=vec4(tint.rgb,tint.a*a*a*a);`
			: `
 float n=cloud(v*2.8+phase);
 float d=smoothstep(0.,.72,a+.84*(n-.58))*smoothstep(0.,.18,a);
 gl_FragColor=vec4(tint.rgb*(.82+.38*n+.23*v.y),tint.a*d);`
 }
 #include <colorspace_fragment>
 }`,
	});
	const mesh = new InstancedMesh(new PlaneGeometry(1, 1), material, capacity);
	mesh.frustumCulled = false;
	mesh.count = 0;
	mesh.name = glowing ? "radiance" : "vapour";
	mesh.renderOrder = glowing ? 4 : 2;
	parent.add(mesh);
	const m = new Matrix4(),
		c = new Color();
	mesh.setColorAt(0, c);
	function puff(
		p: Vector3,
		r: number,
		color: number,
		alpha: number,
		phase = 0,
		height = r,
	) {
		if (alpha <= 0 || r <= 0 || height <= 0) return;
		const i = mesh.count++;
		if (i >= capacity) throw new RangeError("particle capacity");
		m.makeScale(r, height, 1).setPosition(p);
		m.elements[3] = clamp(alpha);
		m.elements[7] = phase;
		mesh.setMatrixAt(i, m);
		mesh.setColorAt(i, c.setHex(color));
	}
	return {
		puff,
		clear() {
			mesh.count = 0;
		},
		commit() {
			mesh.visible = mesh.count > 0;
			mesh.instanceMatrix.needsUpdate = true;
			mesh.instanceColor!.needsUpdate = true;
		},
		dispose() {
			mesh.removeFromParent();
			mesh.geometry.dispose();
			mesh.material.dispose();
			mesh.dispose();
		},
	};
}
const up = new Vector3(0, 1, 0);
export function plume(parent: Group, name: string, cold: boolean) {
	const uniforms = {
		time: { value: 0 },
		spread: { value: 1 },
		strength: { value: 0 },
		floorY: { value: -1e8 },
		slope: { value: 0 },
	};
	const material = new ShaderMaterial({
		uniforms,
		transparent: true,
		depthWrite: false,
		side: DoubleSide,
		blending: cold ? AdditiveBlending : NormalBlending,
		vertexShader: `
 varying vec3 p; varying float height,front; uniform float spread,slope;
 void main(){
 p=position+vec3(0.,.5,0.);
 vec3 v=vec3(p.x*(1.+p.y*spread),p.y,p.z*(1.+p.y*spread));
 height=slope*p.y;
 front=abs(normalize(normalMatrix*normal).z);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
 }`,
		fragmentShader: `
 varying vec3 p; varying float height,front; uniform float strength,time,floorY;
 ${noiseGLSL}
 void main(){
 if(height<floorY)discard;
 float n=cloud(vec2((p.x+.73*p.z)*2.,p.y*6.-time*13.));
 float a=clamp(1.-p.y*(1.42-.62*n),0.,1.);
 ${
		cold
			? `vec3 col=vec3(.54,.79,1.); float power=.5*a*a*(.5+n);`
			: `
 float core=smoothstep(.29,.94,a*(.31+.75*front)+.52*(n-.52));
 vec3 col=mix(vec3(.99,.146,.017),vec3(1.,.95,.76),core);
 float power=smoothstep(.01,.93,a*(.65+.7*n))*(.28+.72*front);`
 }
 gl_FragColor=vec4(col,strength*power);
 #include <colorspace_fragment>
 }`,
	});
	material.forceSinglePass = true;
	const mesh = new Mesh(new CylinderGeometry(1, 1, 1, 20, 1, true), material);
	mesh.name = name;
	mesh.frustumCulled = false;
	mesh.renderOrder = 3;
	parent.add(mesh);
	const q = new Quaternion();
	return {
		show(
			t: number,
			base: Vector3,
			direction: Vector3,
			amount: number,
			width: number,
			length: number,
			thin: number,
			floor: number,
		) {
			mesh.visible = amount > 0;
			mesh.position.copy(base);

			mesh.quaternion.copy(q.setFromUnitVectors(up, direction));
			mesh.scale.set(width, length * Math.sqrt(amount), width);
			uniforms.time.value = t;
			uniforms.strength.value = amount;
			uniforms.spread.value = cold ? (length * 0.26) / width : 1.1 + 5 * thin;
			uniforms.floorY.value = floor - base.y;
			uniforms.slope.value = direction.y * mesh.scale.y;
		},
		dispose() {
			mesh.removeFromParent();
			mesh.geometry.dispose();
			material.dispose();
		},
	};
}
