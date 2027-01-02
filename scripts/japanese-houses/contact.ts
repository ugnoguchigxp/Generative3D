import {
	DepthTexture,
	Mesh,
	OrthographicCamera,
	PlaneGeometry,
	ShaderMaterial,
	HalfFloatType,
	Vector2,
	WebGLRenderTarget,
	type PerspectiveCamera,
	type Scene,
	type WebGLRenderer,
} from "three";

/** Contact shadow at the scale of a hand. Reconstruct view-space distance from the same depth the viewer sees. */
export function withContact(
	renderer: WebGLRenderer,
	camera: PerspectiveCamera,
) {
	const target = new WebGLRenderTarget(1, 1, {
		depthTexture: new DepthTexture(1, 1),
		samples: 4,
		type: renderer.extensions.has("EXT_color_buffer_float")
			? HalfFloatType
			: undefined,
	});
	const size = new Vector2();
	const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
	const pass = new Mesh(
		new PlaneGeometry(2, 2),
		new ShaderMaterial({
			depthTest: false,
			depthWrite: false,
			uniforms: {
				colour: { value: target.texture },
				depth: { value: target.depthTexture },
				inverseLens: { value: camera.projectionMatrixInverse },
			},
			vertexShader: `varying vec2 at;
 void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
			fragmentShader: `
 varying vec2 at;
 uniform sampler2D colour,depth;
 uniform mat4 inverseLens;
 vec3 there(vec2 p){
 vec4 v=inverseLens*vec4(p*2.-1.,texture2D(depth,p).x*2.-1.,1.);
 return v.xyz/v.w;
 }
 void main(){
 vec3 xyz=there(at),n=normalize(cross(dFdx(xyz),dFdy(xyz)));
 vec2 lens=vec2(inverseLens[0][0],inverseLens[1][1]);
 float obscured=0.;
 if(xyz.z> -17.){
 vec2 axis=vec2(.809,.588);
 for(int j=0;j<20;j++){
 float t=(float(j)+1.)/20.;
 vec2 offset=axis*(.0035+.215*t*t*t)/(lens*max(.32,-xyz.z));
 vec3 delta=there(at+offset)-xyz;
 float gap=length(delta);
 obscured+=max(0.,dot(n,delta)-.0009)/max(.003,gap)*(1.-smoothstep(.097,.536,gap));
 axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
 }
 }
 vec3 rgb=texture2D(colour,at).rgb;
 rgb*=exp(-.163*obscured);
 rgb*=1.098-.62*dot(at-.5,at-.5);
 // A gentle shoulder for lit shoji and glints on lacquer, retaining the
 // difference between a paper screen, a flame and direct sunlight.
 vec3 high=max(rgb-.51,vec3(0.));
 rgb=min(rgb,vec3(.51))+.49*high/(high+.49);
 vec3 mid=rgb*(1.12-.12*rgb);
 rgb=mix(mid,mid*mid*(3.-2.*mid),.174);
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 }`,
		}),
	);
	pass.frustumCulled = false;
	return (scene: Scene) => {
		renderer.getDrawingBufferSize(size);
		target.setSize(size.x, size.y);
		renderer.setRenderTarget(target);
		renderer.render(scene, camera);
		renderer.setRenderTarget(null);
		renderer.render(pass, flat);
	};
}
