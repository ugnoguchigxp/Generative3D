import { WebGLRenderer, WebGLRenderTarget } from "three";
import { cast } from "../film/cast";
import { portrait } from "../film/portrait";
import { kai } from "../works/quantum-cat/cast.json";

export async function examine() {
	const player = await cast();
	const renderer = new WebGLRenderer();
	const parent = new WebGLRenderTarget(19, 29);
	renderer.setRenderTarget(parent);
	try {
		const custom = new Path2D();
		custom.rect(30, 12, 60, 108);
		const results = [];
		for (const shape of ["oval", "rect", custom] as const) {
			const canvas = portrait(renderer, player, kai, {
				width: 120,
				height: 160,
				shape,
			});
			const pixels = canvas.getContext("2d")!.getImageData(0, 0, 120, 160).data;
			const alpha = (x: number, y: number) => pixels[(y * 120 + x) * 4 + 3];
			const colours = new Set<number>();
			let outside = 0;
			for (let y = 0; y < 160; y++) {
				for (let x = 0; x < 120; x++) {
					if (x > 37 && x < 83 && y > 34 && y < 115)
						colours.add(pixels[(y * 120 + x) * 4]!);
					const far = Math.hypot((x - 59.5) / 60, (y - 79.5) / 80) > 1.03;
					const beyond = x < 30 || x >= 90 || y < 12 || y >= 120;
					if (
						alpha(x, y) &&
						(shape === "oval" ? far : shape === custom && beyond)
					)
						outside++;
				}
			}
			results.push({
				hasDetail: colours.size > 15,
				restored: renderer.getRenderTarget() === parent,
				outside,
				opacity: [alpha(0, 0), alpha(60, 55), alpha(60, 150)],
			});
		}
		return results;
	} finally {
		renderer.setRenderTarget(null);
		parent.dispose();
		renderer.dispose();
	}
}
