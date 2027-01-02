import { diagram, type Plan, type Values } from "../../algorithms/diagram";

export type { Diagram, Plan, Values } from "../../algorithms/diagram";
type Context = CanvasRenderingContext2D;
type Options = { font?: string; background?: string };
const face = '"Hiragino Sans","Yu Gothic","Noto Sans CJK JP",sans-serif';

/** Fit the page without stretching. A transparent background allows overlays. */
export function paintDiagram(
	c: Context,
	plan: Plan,
	{ font = face, background = "#ffffff" }: Options = {},
) {
	const { width, height } = c.canvas;
	const scale = Math.min(width / plan.wide, height / plan.high);
	c.save();
	try {
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.fillStyle = background;
		c.fillRect(0, 0, width, height);
		c.setTransform(scale, 0, 0, -scale, width / 2, height / 2);
		c.lineCap = "round";
		c.lineJoin = "round";
		c.textBaseline = "middle";
		for (const mark of plan.marks) {
			if (mark.kind === "text") {
				c.save();
				c.scale(1 / scale, -1 / scale);
				c.fillStyle = mark.ink ?? "#20384a";
				c.font = "600 " + mark.size * scale + "px " + font;
				c.textAlign = mark.align ?? "center";
				c.fillText(mark.value, mark.at[0] * scale, -mark.at[1] * scale);
				c.restore();
				continue;
			}
			c.beginPath();
			if (mark.kind === "path") {
				mark.points.forEach(([x, y], i) => {
					if (i) c.lineTo(x, y);
					else c.moveTo(x, y);
				});
				if (mark.closed) c.closePath();
			} else {
				const { x, y, w, h } = mark.box;
				if (mark.kind === "ellipse")
					c.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
				else c.roundRect(x - w / 2, y - h / 2, w, h, mark.radius ?? 0);
			}
			if (mark.fill) {
				c.fillStyle = mark.fill;
				c.fill();
			}
			if (mark.stroke) {
				c.strokeStyle = mark.stroke;
				c.lineWidth = mark.line ?? 1 / scale;
				c.setLineDash([...(mark.dash ?? [])]);
				c.stroke();
			}
		}
	} finally {
		c.restore();
	}
}

/** Measure and draw with the same font. Wait for custom fonts before calling. */
export function drawDiagram(
	c: Context,
	values: Values,
	seed = 0,
	options: Options = {},
): Plan {
	const { width, height } = c.canvas;
	if (!width || !height) throw new RangeError("empty diagram canvas");
	const wide = values.wide ?? 1.6,
		high = values.high ?? (wide * height) / width;
	const scale = Math.min(width / wide, height / high);
	c.save();
	let plan: Plan;
	try {
		plan = diagram(
			{
				...values,
				wide,
				high,
				measure: (text, size) => {
					c.font = "600 " + size * scale + "px " + (options.font ?? face);
					return c.measureText(text).width / scale;
				},
			},
			seed,
		);
	} finally {
		c.restore();
	}
	paintDiagram(c, plan, options);
	return plan;
}
