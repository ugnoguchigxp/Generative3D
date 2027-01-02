/**
 * The first five seconds of a film: the same poster as every tale begins with (../src/player/poster.ts). A film draws what
 * it is about on its canvas, with the lens turned `aside`; the poster goes over that.
 */
import {
	Camera,
	CanvasTexture,
	LinearFilter,
	Mesh,
	type Object3D,
	PlaneGeometry,
	type PerspectiveCamera,
	Scene,
	ShaderMaterial,
	type WebGLRenderer,
} from "three";
import { createActors } from "../src/acting";
import type { Seen } from "../src/player/drawn";
import { type Announced, besides, createPoster } from "../src/player/poster";
import { people } from "./people";

export type Person = Parameters<ReturnType<typeof createActors>["person"]>[0];
type Asked = Parameters<typeof createPoster>[1];

/** `who` stands near the lens. `wears`: a hat of the film's own, set on the head joint. `day`: what is seen behind is as bright as by day. */
export async function poster(
	renderer: WebGLRenderer,
	{
		who,
		wears,
		day = false,
		...rest
	}: Announced & {
		who: Person;
		wears?: Object3D;
		feels?: Asked["feels"];
		day?: boolean;
	},
) {
	const model = await people();
	const made = createPoster(renderer, {
		...rest,
		hero(mood) {
			const hero = createActors(model).person(who, mood);
			if (wears) hero.object.getObjectByName("head")!.add(wears);
			return hero;
		},
	});
	await made.prepare();
	const flat = new Camera();
	let behind: { of: HTMLCanvasElement; picture: CanvasTexture } | undefined;
	const material = new ShaderMaterial({
		uniforms: { uPicture: { value: null } },
		vertexShader:
			"varying vec2 vAt;\nvoid main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
		fragmentShader:
			"uniform sampler2D uPicture;\nvarying vec2 vAt;\nvoid main() { gl_FragColor = vec4(texture2D(uPicture, vAt).rgb, 1.0); }",
		depthTest: false,
		depthWrite: false,
	});
	const mesh = new Mesh(new PlaneGeometry(2, 2), material);
	mesh.frustumCulled = false;
	const scene = new Scene();
	scene.add(mesh);
	return {
		/** Over what is on the canvas. `part` of the time is over that it is seen for, 0 to 1. */
		over(c: CanvasRenderingContext2D, second: number, part: number) {
			const { canvas } = c;
			if (behind?.of !== canvas) {
				behind?.picture.dispose();
				const picture = new CanvasTexture(canvas);
				picture.generateMipmaps = false;
				picture.minFilter = LinearFilter;
				behind = { of: canvas, picture };
				material.uniforms.uPicture!.value = picture;
			}
			behind.picture.needsUpdate = true;
			renderer.setRenderTarget(null);
			renderer.render(scene, flat);
			made.over(second, part, !day);
			c.save();
			c.resetTransform();
			c.globalAlpha = 1;
			c.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
			c.restore();
		},
		dispose() {
			behind?.picture.dispose();
			material.dispose();
			mesh.geometry.dispose();
			made.dispose();
		},
	};
}

/** Points a lens so that what is at `to` is seen below the title. `part` of the poster's time is over. */
export function aside(camera: PerspectiveCamera, seen: Seen, part: number) {
	const { eye, to, fov, near } = besides(seen, camera.aspect, part);
	camera.position.set(...eye);
	camera.up.set(0, 1, 0);
	camera.fov = fov;
	if (near !== undefined) camera.near = near;
	camera.updateProjectionMatrix();
	camera.lookAt(...to);
	camera.updateMatrixWorld(true);
}
