import { type Op } from "../core/protocol";
import { type Session } from "../core/session";
import { label } from "./drawing";
export type Target = { x: number; y: number; action: Op };
export type Draw<M> = (
	c: CanvasRenderingContext2D,
	m: M,
	w: number,
	h: number,
) => Target[] | void;
export function render<M extends object>(
	c: CanvasRenderingContext2D,
	session: Session<M>,
	draw: Draw<M>,
	w: number,
	h: number,
) {
	const states = session.frames;
	const stack = states.length === 2 && w < 580;
	// Snap the seam to a physical pixel, even on an odd-width screen. Both
	// panels use the same scale and the canvas clips the extra outside pixel.
	const scale = Math.abs(c.getTransform().a) || 1;
	const split = (length: number) =>
		Math.ceil((length * scale) / states.length) / scale;
	const width = stack ? w : split(w),
		height = stack ? split(h) : h;
	c.clearRect(0, 0, Math.ceil(w), Math.ceil(h));
	let targets: Target[] = [];
	for (const [index, m] of states.entries()) {
		const x = stack ? 0 : index * width,
			y = stack ? index * height : 0;
		c.save();
		try {
			c.translate(x, y);
			c.beginPath();
			c.rect(0, 0, width, height);
			c.clip();
			const hits = draw(c, m, width, height);
			if (hits && index === states.length - 1)
				targets = hits.map((t) => ({ ...t, x: x + t.x, y: y + t.y }));
			if (states.length === 2) {
				c.fillStyle = "#081926cc";
				c.fillRect(0, 0, 56, 25);
				label(c, index ? "現在" : "変更前", 28, 13, "white");
				c.strokeStyle = "#b9cacf";
				c.strokeRect(0, 0, width, height);
			}
		} finally {
			c.restore();
		}
	}
	return targets;
}
