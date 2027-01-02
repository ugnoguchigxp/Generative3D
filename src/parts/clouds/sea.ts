import {
	HalfFloatType,
	Matrix4,
	Mesh,
	NearestFilter,
	PlaneGeometry,
	ShaderMaterial,
	Vector2,
	Vector3,
	Vector4,
	WebGLRenderTarget,
	DoubleSide,
	type IUniform,
	type PerspectiveCamera,
	type Scene,
	type WebGLRenderer,
} from "three";
import { common } from "../climate/glsl";
import type { createHalfSky } from "../sky/half";
import { cloudsDrawnOver, type SkyView } from "./sky";

/** The layer of three.js that the ground is in besides the usual one: a sea of clouds lies on that alone. */
const GROUND_LAYER = 5;
/** No hole. */
const whole = { value: new Vector4(1, 1, -1, -1) };
/** Puts `mesh` among what a sea of clouds lies on: the ground, which may have a `hole`, and what stands so large in the clouds that they end at it. */
export function lieUnderClouds(mesh: Mesh, hole: IUniform = whole) {
	mesh.layers.enable(GROUND_LAYER);
	// (The coarser ground has its hole there too, where the finer lies.)
	mesh.onBeforeRender = (_renderer, _scene, _camera, _geometry, used) => {
		if (!(used instanceof ShaderMaterial) || used === mesh.material) return;
		used.uniforms.uHole!.value = hole.value;
		used.uniformsNeedUpdate = true;
	};
}
/** What a sea of clouds is like, in metres. */
export type SeaForm = {
	/** From the underside to the highest top, and how many times smaller its billows are than those that one flies over. */
	deep: number;
	small: number;
	/** Off the place that it keeps off: where it begins to thin in, and where it is whole. */
	clear: readonly [from: number, to: number];
	/** What stands on the ground nearer than this, and is not itself among what the clouds lie on, stands before them. */
	before: number;
};
/** As it fills the valleys under a ridge that one walks along. */
export const valleys: SeaForm = {
	deep: 96,
	small: 5,
	clear: [70, 210],
	before: 120,
};

/** Where a sea of clouds lies: the highest that it reaches, round which place, and how much of it has come, 0 to 1. */
export type Clouded = { top: number; x: number; z: number; much: number };
/** For an eye that is in the clouds: how far it sees there, and how far they reach over it. */
export type Within = { sees: number; over: number };

const nearnessVertex = /* glsl */ `
varying vec3 vWorld;
void main() {
	vec4 world = vec4(position, 1.0);
#ifdef USE_INSTANCING
	world = instanceMatrix * world;
#endif
	world = modelMatrix * world;
	vWorld = world.xyz;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;
const nearnessFragment = (small: number) => /* glsl */ `
uniform vec4 uHole;
varying vec3 vWorld;
void main() {
	if (vWorld.x > uHole.x && vWorld.x < uHole.z && vWorld.z > uHole.y && vWorld.z < uHole.w) discard;
	gl_FragColor = vec4(1.0 / (${small.toFixed(2)} * distance(cameraPosition, vWorld)), 0.0, 0.0, 1.0);
}
`;
const seaVertex = /* glsl */ `
uniform mat4 uUnproject;
varying vec3 vRay;
varying vec2 vAt;
void main() {
	vAt = position.xy * 0.5 + 0.5;
	vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
	vRay = far.xyz / far.w;
	gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
const seaFragment = ({ small, before }: SeaForm) => /* glsl */ `
${common}
${cloudsDrawnOver}
uniform sampler2D uCloudSea;
uniform sampler2D uNearness;
/** How much of it has come, and metres that most of its tops lie under the eye. */
uniform vec2 uCloudy;
/** For an eye in them: how much of what is about it they hide with each metre, and how many metres they reach over it. */
uniform vec2 uWithin;
uniform vec3 uAhead;
uniform mat4 uProjection;
varying vec3 vRay;
varying vec2 vAt;
void main() {
	vec4 clouds = cloudsDrawnOver(uCloudSea, uNearness, vAt);
	vec3 d = normalize(vRay);
	float near_ = texture2D(uNearness, vAt).r;
	// (What stands about an eye in the clouds is in their haze by itself; the sky over it is not.)
	float veiled = near_ > 0.0 ? 0.0 : 1.0 - exp(-uWithin.x * uWithin.y / max(d.y, 0.02));
	if (max(clouds.a, veiled) * uCloudy.x < 0.004) discard;
	float land = 1.0 / max(${small.toFixed(2)} * near_, 1e-4);
	// They hide the ground wherever they lie on it, and of what stands on it all but the near.
	vec4 before = uProjection * vec4(0.0, 0.0, -min(land * 0.985, ${before.toFixed(1)}) * dot(d, uAhead), 1.0);
	gl_FragDepth = 0.5 + 0.5 * before.z / before.w;
	float dist = min(land, max(uCloudy.y, 4.0) / max(-d.y, 0.004));
	vec3 seen = fogged(clouds.rgb, dist, -d);
	float all = 1.0 - (1.0 - clouds.a) * (1.0 - veiled);
	gl_FragColor = vec4(mix(seen, fogged(seen, 1e6, -d), veiled / max(all, 1e-4)), all * uCloudy.x);
}
`;

/**
 * A sea of clouds in the valleys, seen from the ridge: the flight's clouds (parts/clouds), that lie on the ground as
 * far as it reaches up into them. `mesh` goes into the scene; `render` comes before each picture.
 */
export function createCloudSea(
	renderer: WebGLRenderer,
	shared: Record<string, IUniform>,
	unproject: IUniform,
	sky: ReturnType<typeof createHalfSky>,
	form: SeaForm = valleys,
) {
	const { deep, small, clear } = form;
	const land = new WebGLRenderTarget(1, 1, {
		type: HalfFloatType,
		minFilter: NearestFilter,
		magFilter: NearestFilter,
	});
	const nearness = new ShaderMaterial({
		uniforms: { uHole: { value: null } },
		vertexShader: nearnessVertex,
		fragmentShader: nearnessFragment(small),
		side: DoubleSide,
	});
	const cloudy = new Vector2();
	const within = new Vector2();
	const ahead = new Vector3();
	const projection = new Matrix4();
	const material = new ShaderMaterial({
		uniforms: {
			...shared,
			uUnproject: unproject,
			uCloudSea: { value: sky.cloudSea },
			uNearness: { value: land.texture },
			uCloudy: { value: cloudy },
			uWithin: { value: within },
			uAhead: { value: ahead },
			uProjection: { value: projection },
		},
		vertexShader: seaVertex,
		fragmentShader: seaFragment(form),
		transparent: true,
		depthWrite: false,
	});
	const mesh = new Mesh(new PlaneGeometry(2, 2), material);
	mesh.frustumCulled = false;
	mesh.renderOrder = 22;
	mesh.visible = false;
	const size = new Vector2();

	/** How far off the ground is all over the picture. */
	function measure(scene: Scene, camera: PerspectiveCamera) {
		renderer.getDrawingBufferSize(size);
		if (land.width !== size.x || land.height !== size.y)
			land.setSize(size.x, size.y);
		const [target, mask, own] = [
			renderer.getRenderTarget(),
			camera.layers.mask,
			renderer.getClearAlpha(),
		];
		camera.layers.set(GROUND_LAYER);
		scene.overrideMaterial = nearness;
		renderer.setClearAlpha(0);
		renderer.setRenderTarget(land);
		renderer.clear();
		renderer.render(scene, camera);
		renderer.setRenderTarget(target);
		renderer.setClearAlpha(own);
		scene.overrideMaterial = null;
		camera.layers.mask = mask;
	}
	return {
		mesh,
		render(
			scene: Scene,
			camera: PerspectiveCamera,
			view: SkyView,
			{ top, x, z, much }: Clouded,
			about?: Within,
		) {
			mesh.visible = much > 0;
			if (!mesh.visible) return;
			measure(scene, camera);
			camera.getWorldDirection(ahead);
			projection.copy(camera.projectionMatrix);
			const { __webglTexture: texture } = renderer.properties.get(
				land.texture,
			) as { __webglTexture: WebGLTexture };
			cloudy.set(much, view.eye[1] - top + 0.4 * deep);
			within.set(about ? 1 / about.sees : 0, about?.over ?? 0);
			sky.renderSea(view, {
				top,
				deep,
				small,
				clear: [x - view.eye[0], z - view.eye[2], ...clear],
				land: texture,
			});
		},
		dispose() {
			land.dispose();
			nearness.dispose();
			material.dispose();
			mesh.geometry.dispose();
		},
	};
}
