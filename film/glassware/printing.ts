import { CanvasTexture } from "three";
import type { GlassShape } from "../../src/things/kit/glassware";

/** Screen printing on the outer wall. X runs along the circumference, Y is physical height. */
export function printing({ marks, height, radius, kind }: GlassShape) {
	const canvas = document.createElement("canvas");
	const w = (canvas.width = 640),
		h = (canvas.height = 1536);
	const c = canvas.getContext("2d")!;
	c.scale(w / (radius * 1.5), h / height);
	const length = radius * 0.48;
	const font = Math.min(
		radius * (kind === "testTube" ? 0.255 : 0.147),
		(marks[1]!.y - marks[0]!.y) * 0.82,
	);
	c.translate(radius * 0.75, 0);
	c.strokeStyle = "white";
	c.fillStyle = "white";
	c.textBaseline = "middle";
	c.font = "bold 100px Arial, sans-serif";
	function print(text: string, x: number, y: number) {
		c.save();
		c.translate(x, y);
		c.scale(font / 100, font / 100);
		c.fillText(text, 0, 0, (length * 100) / font);
		c.restore();
	}
	for (const { major, y, ml } of marks) {
		const up = height - y;
		c.lineWidth = font * (major ? 0.145 : 0.105);
		c.beginPath();
		c.moveTo(-length * (major ? 1 : 0.56), up);
		c.lineTo(0, up);
		c.stroke();
		if (major) print(String(Number(ml.toPrecision(5))), font * 0.56, up);
	}
	print("mL", font * 0.56, height - marks.at(-1)!.y - font * 1.35);
	const map = new CanvasTexture(canvas);
	map.anisotropy = 4;
	return map;
}
