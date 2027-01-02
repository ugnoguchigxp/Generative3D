/** Draws titles by themselves (../../src/props/titlepiece), before nothing, for ./titles.ts. */
import {
	Color,
	DirectionalLight,
	HemisphereLight,
	PerspectiveCamera,
	Scene,
	WebGLRenderer,
} from "three";
import { createTitlepiece } from "../../src/props/titlepiece";

const [WIDE, HIGH, FINER] = [480, 270, 2];
const renderer = new WebGLRenderer({
	antialias: true,
	preserveDrawingBuffer: true,
});
renderer.setPixelRatio(FINER);
renderer.setSize(WIDE, HIGH);
const scene = new Scene();
scene.background = new Color(0.36, 0.38, 0.4);
const sun = new DirectionalLight(0xffffff, 2.6);
sun.position.set(1.4, 2.2, 4);
scene.add(sun, new HemisphereLight(0xffffff, 0x9a9184, 1.5));
const camera = new PerspectiveCamera(26, WIDE / HIGH, 0.1, 50);

/** One row of pictures, one for each second. */
async function drawn(
	values: Readonly<Record<string, unknown>>,
	seconds: readonly number[],
) {
	const own = createTitlepiece(values);
	await own.ready;
	scene.add(own.object);
	camera.position.set(0.5, 0.15, 5.9);
	camera.lookAt(0, 0, 0);
	const out = document.createElement("canvas");
	out.width = WIDE * seconds.length;
	out.height = HIGH;
	const brush = out.getContext("2d")!;
	for (const [i, second] of seconds.entries()) {
		own.runs?.(second);
		renderer.render(scene, camera);
		brush.drawImage(renderer.domElement, i * WIDE, 0, WIDE, HIGH);
	}
	scene.remove(own.object);
	own.dispose();
	return out.toDataURL("image/webp", 0.85);
}
declare global {
	interface Window {
		drawn?: typeof drawn;
	}
}
window.drawn = drawn;
