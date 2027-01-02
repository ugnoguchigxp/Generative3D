/** How a town looks by the light of the sun: contact shadows, shafts through the gaps, and a lens that keeps bright walls from burning out. */
import {
	Color,
	DepthTexture,
	HalfFloatType,
	Mesh,
	OrthographicCamera,
	PlaneGeometry,
	Plane,
	Scene,
	ShaderMaterial,
	UnsignedByteType,
	Vector2,
	Vector3,
	WebGLRenderTarget,
	PerspectiveCamera,
	type Texture,
	type WebGLRenderer,
} from "three";

// Reconstruct the visible surfaces from the same frame, in metres. Choose the
// nearer depth difference at discontinuities so the sky won't shade the roof.
const lighting = /*glsl*/ `
 uniform sampler2D original, depths;
 uniform vec2 plane, clipRange, pixel;
 uniform vec3 sun, shafts;
 // Metres: how far a contact shadow spreads, and where they begin to fade and are gone.
 uniform float spread;
 uniform vec2 reach;
 varying vec2 vUv;
 vec3 atPoint(vec2 uv) {
  float d=texture2D(depths,uv).x;
  float z=clipRange.x/(1.-d*(1.-clipRange.x/clipRange.y));
  return vec3((2.*uv-1.)*plane,-1.)*z;
 }
 vec3 tangentAt(vec2 d, vec3 p){
  vec3 a=p-atPoint(vUv-d), b=atPoint(vUv+d)-p;
  return abs(a.z)<abs(b.z)?a:b;
 }
 float contact(float offset){
  vec3 p=atPoint(vUv);
  if(p.z < -reach.y)return 1.;
  vec3 normal=normalize(cross(tangentAt(vec2(pixel.x,0.),p),tangentAt(vec2(0.,pixel.y),p)));
  float radius=min(96.,spread/(-p.z*plane.y*pixel.y));
  vec2 dir=vec2(cos(offset),sin(offset));
  const mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
  float sum=0.;
  for(int i=0; i<16;i++){
   float t=(float(i)+.72)/16.;
   vec2 delta=round((1.+t*t*radius)*dir)*pixel;
   vec3 v=atPoint(vUv+delta)-p;
   float d=dot(v,v);
   float facing=dot(normal,v)*inversesqrt(.000011+d);
   sum+=max(0.,facing-.083)/(1.+d*9.);
   dir=spin*dir;
  }
  return mix(exp(-.207*sum),1.,smoothstep(reach.x,reach.y,-p.z));
 }
 // Shafts can only reach the lens along a break in the roof line.
 float skyLight(float jitter){
  if(sun.z>-.32)return 0.;
  vec2 origin=.5-.5*sun.xy/(sun.z*plane);
  vec2 ray=origin-vUv;
  float fade=1.-smoothstep(.04,.59,length(ray*plane));
  if(fade<.001)return 0.;
  float sum=0.;
  for(int i=0;i<18;i++){
   float t=(float(i)+jitter)/18.;
   vec2 uv=vUv+ray*t*.72;
   sum+=step(.999995,texture2D(depths,uv).r)*(1.-.81*t);
  }
  return sum*fade*fade*.0085;
 }
 void main(){
  vec3 c=texture2D(original,vUv).rgb;
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  c*=contact(jitter*6.283);
  c+=shafts*skyLight(jitter);
  vec2 edge=vUv-.5;
  c*=1.13-.59*dot(edge,edge);
  // Roll off highlights while preserving detail in the sunlit plaster and sky.
  vec3 t=max(c-.52,vec3(0.));
  c=min(c,vec3(.52))+t/(1.+t*2.02);
  c+=vec3(.001,.003,.006)*exp(-c*12.);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`;

export type DaylightOptions = {
	/** Towards the sun, in the world. It is read anew for each picture: turn it, and the shafts turn. */
	sun: Vector3;
	/** Their colour; black, and there are none. Read anew as well. */
	shafts?: Color;
	spread?: number;
	reach?: readonly [begin: number, end: number];
	/** Whether what stands above the ground is drawn upside down as well, for wet ground to show. */
	mirrored?: boolean;
	/** Existing uniform when the scene was built before attaching its renderer. */
	reflection?: { value: Texture | null };
};
/** One depth and colour buffer shared by all the views and rebuilt streets. */
export function daylight(
	renderer: WebGLRenderer,
	{
		sun: towards,
		shafts = new Color(1, 0.658, 0.298),
		spread = 0.22,
		reach = [18, 38],
		mirrored = true,
		reflection = { value: null as Texture | null },
	}: DaylightOptions,
) {
	// The reflection is blurred by ripples, so a smaller view suffices.
	const puddles = new WebGLRenderTarget(1, 1);

	const reflected = new PerspectiveCamera();
	const target = new WebGLRenderTarget(1, 1, {
		samples: 4,
		type: renderer.extensions.has("EXT_color_buffer_float")
			? HalfFloatType
			: UnsignedByteType,
		depthTexture: new DepthTexture(1, 1),
	});
	const size = new Vector2(),
		sun = new Vector3(),
		pixel = new Vector2(),
		plane = new Vector2(),
		clipRange = new Vector2();
	const material = new ShaderMaterial({
		depthTest: false,
		depthWrite: false,
		uniforms: {
			original: { value: target.texture },
			depths: { value: target.depthTexture },
			pixel: { value: pixel },
			sun: { value: sun },
			shafts: { value: shafts },
			spread: { value: spread },
			reach: { value: new Vector2(...reach) },
			plane: { value: plane },
			clipRange: { value: clipRange },
		},
		vertexShader:
			"varying vec2 vUv;void main(){ vUv=uv;gl_Position=vec4(position.xy,0.,1.); }",
		fragmentShader: lighting,
	});
	const screen = new Mesh(new PlaneGeometry(2, 2), material);
	screen.frustumCulled = false;
	const scene = new Scene();
	scene.add(screen);
	const camera = new OrthographicCamera();
	return {
		reflection,
		render(town: Scene, view: PerspectiveCamera, water?: Mesh) {
			renderer.getDrawingBufferSize(size);
			target.setSize(size.x, size.y);
			pixel.set(1 / size.x, 1 / size.y);
			plane.set(
				1 / view.projectionMatrix.elements[0]!,
				1 / view.projectionMatrix.elements[5]!,
			);
			clipRange.set(view.near, view.far);
			let triangles = 0,
				calls = 0;
			reflection.value = null;
			if (water || (mirrored && view.position.y < 12)) {
				const level = water?.position.y ?? 0;
				const clipping = renderer.clippingPlanes;
				if (water) {
					water.visible = false;
					renderer.clippingPlanes = [new Plane(new Vector3(0, 1, 0), -level)];
				}
				puddles.setSize(Math.ceil(size.x * 0.42), Math.ceil(size.y * 0.42));
				reflected.copy(view, false);
				reflected.position.y = 2 * level - view.position.y;
				reflected.rotation.x = -view.rotation.x;
				renderer.setRenderTarget(puddles);
				renderer.render(town, reflected);
				triangles = renderer.info.render.triangles;
				calls = renderer.info.render.calls;
				reflection.value = puddles.texture;
				if (water) {
					water.visible = true;
					renderer.clippingPlanes = clipping;
				}
			}
			renderer.setRenderTarget(target);
			renderer.render(town, view);
			sun.copy(towards).transformDirection(view.matrixWorldInverse);
			const info = renderer.info.render;
			triangles += info.triangles;
			calls += info.calls;
			renderer.setRenderTarget(null);
			renderer.render(scene, camera);
			return {
				triangles: triangles + info.triangles,
				calls: calls + info.calls,
			};
		},
		dispose() {
			puddles.dispose();
			target.dispose();
			screen.geometry.dispose();
			material.dispose();
		},
	};
}
