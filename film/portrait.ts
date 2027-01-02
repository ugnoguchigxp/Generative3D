import {
	Color,
	DirectionalLight,
	OrthographicCamera,
	Scene,
	SRGBColorSpace,
	WebGLRenderTarget,
	type WebGLRenderer,
} from "three";
import type { cast } from "./cast";

type Player = Awaited<ReturnType<typeof cast>>;
type Frame = {
	width: number;
	height: number;
	/** In the coordinates of this canvas. Outside the frame is transparent. */
	shape?: "oval" | "rect" | Path2D;
	/** Radians, like PersonNow.yaw. */
	yaw?: number;
	background?: number;
};

/** Take one chest-up still at setup. The canvas can be stamped onto any number of surfaces. */
export function portrait(
	renderer: WebGLRenderer,
	player: Player,
	person: Parameters<Player>[0],
	{ width, height, shape = "oval", yaw = 0, background = 0xd1c7b5 }: Frame,
) {
	if (
		![width, height].every(
			(v) =>
				Number.isInteger(v) &&
				v > 0 &&
				v <= renderer.capabilities.maxTextureSize,
		)
	)
		throw new RangeError(
			"肖像の幅と高さは描画できる範囲の正の整数で指定してください。",
		);
	const previous = renderer.getRenderTarget();
	const face = renderer.getActiveCubeFace();
	const level = renderer.getActiveMipmapLevel();
	const sitter = player(person);
	const target = new WebGLRenderTarget(width, height, {
		colorSpace: SRGBColorSpace,
		samples: Math.min(4, renderer.capabilities.maxSamples),
	});
	try {
		const scene = new Scene();
		scene.background = new Color(background);
		const key = new DirectionalLight(0xffffff, Math.PI);
		key.position.set(-2, 3, 5);
		scene.add(key, sitter.actor.object);
		sitter.pose({ at: [0, 0], yaw }, 0, {}, { still: true });
		sitter.actor.object.updateMatrixWorld(true);
		// Leave space for hair, centre the face horizontally and cut below the collar.
		const {
			at: [x, y, z],
			round,
		} = sitter.actor.head();
		const aspect = width / height;
		const h = round * Math.max(4.7, 3.2 / aspect);
		const r = (h * aspect) / 2;
		const camera = new OrthographicCamera(-r, r, h / 2, -h / 2, 0.01, 12 * h);
		camera.position.set(x, y - 0.13 * h, z + 6 * h);
		renderer.setRenderTarget(target);
		renderer.render(scene, camera);
		const pixels = new Uint8Array(width * height * 4);
		renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);

		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const pen = canvas.getContext("2d")!;
		const image = pen.createImageData(width, height);
		const row = width * 4;
		for (let a = 0, b = pixels.length - row; b >= 0; a += row, b -= row)
			image.data.set(pixels.subarray(b, b + row), a);
		pen.putImageData(image, 0, 0);
		if (shape !== "rect") {
			const path = shape === "oval" ? new Path2D() : shape;
			if (shape === "oval")
				path.ellipse(
					width / 2,
					height / 2,
					width / 2,
					height / 2,
					0,
					0,
					2 * Math.PI,
				);
			pen.save();
			pen.globalCompositeOperation = "destination-in";
			pen.fill(path);
			pen.restore();
		}
		return canvas;
	} finally {
		renderer.setRenderTarget(previous, face, level);
		target.dispose();
		sitter.actor.dispose();
	}
}
