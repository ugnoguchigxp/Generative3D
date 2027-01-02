import type { Picture } from "../../algorithms/comic";

export type Paint = { ink?: string; rim?: string };
/** Paint just the visible faces over a finished scene. All dimensions come from the sheet. */
export function drawComic(
	c: CanvasRenderingContext2D,
	picture: Picture,
	colors: Paint = {},
	byId: ReadonlyMap<string, Paint> = new Map(),
) {
	if (!picture.fills.length) return;
	const { width, height } = c.canvas;
	const scale = Math.min(width / picture.page.wide, height / picture.page.high);
	if (!scale) return;
	c.save();
	try {
		const alpha = c.globalAlpha;
		c.setTransform(scale, 0, 0, -scale, width / 2, height / 2);
		c.shadowColor = "transparent";
		c.globalCompositeOperation = "source-over";
		c.filter = "none";
		for (const f of picture.fills) {
			const path = new Path2D();
			for (const ring of [f.outer, ...f.holes]) {
				path.moveTo(...ring[0]!);
				for (let i = 1; i < ring.length; i++) path.lineTo(...ring[i]!);
				path.closePath();
			}
			c.fillStyle =
				byId.get(f.id)?.[f.paint] ??
				colors[f.paint] ??
				(f.paint === "rim" ? "#f6e5c6" : "#363138");
			c.globalAlpha = alpha * f.opacity;
			c.fill(path);
		}
	} finally {
		c.restore();
	}
}
