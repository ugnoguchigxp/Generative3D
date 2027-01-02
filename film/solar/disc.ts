import * as T from "three";
import { bodies } from "../../src/algorithms/solar/bodies";
import type { SolarModel } from "./model";

/** 望遠鏡や図解のため、組み込む前の天体を正面から一度撮る。環や外側の光は含めない。 */
export function discOf(
	renderer: T.WebGLRenderer,
	model: SolarModel,
	pixels: number,
) {
	const { object, state } = model;
	if (object.parent)
		throw Error("Photograph a free solar model before mounting it");
	const scene = new T.Scene();
	scene.add(object);
	const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
	camera.position.z = 4;
	const canvas = document.createElement("canvas");
	const source = renderer.domElement;
	const n = Math.min(pixels, source.width, source.height);
	canvas.width = canvas.height = n;
	const c = canvas.getContext("2d")!;
	const viewport = renderer.getViewport(new T.Vector4());
	const autoClear = renderer.autoClear;
	const target = renderer.getRenderTarget();
	try {
		renderer.setRenderTarget(null);
		renderer.autoClear = true;
		const side = n / renderer.getPixelRatio();
		renderer.setViewport(0, 0, side, side);
		renderer.render(scene, camera);
		c.beginPath();
		c.ellipse(
			n / 2,
			n / 2,
			n / 2,
			(n / 2) * bodies[state.body].polar,
			0,
			0,
			Math.PI * 2,
		);
		c.clip();
		c.drawImage(source, 0, source.height - n, n, n, 0, 0, n, n);
		return canvas;
	} finally {
		object.removeFromParent();
		renderer.autoClear = autoClear;
		renderer.setViewport(viewport);
		renderer.setRenderTarget(target);
	}
}
