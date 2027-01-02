type Pen = CanvasRenderingContext2D;
const turn = 2 * Math.PI;
export function circle(
	c: Pen,
	x: number,
	y: number,
	r: number,
	color: string | CanvasGradient,
) {
	c.fillStyle = color;
	c.beginPath();
	c.arc(x, y, r, 0, turn);
	c.fill();
}
export function line(
	c: Pen,
	x: number,
	y: number,
	u: number,
	v: number,
	color: string,
	width = 1,
) {
	c.strokeStyle = color;
	c.lineWidth = width;
	c.beginPath();
	c.moveTo(x, y);
	c.lineTo(u, v);
	c.stroke();
}
export function label(
	c: Pen,
	text: string,
	x: number,
	y: number,
	color: string,
	size = 12,
	align: CanvasTextAlign = "center",
) {
	c.textAlign = align;
	c.fillStyle = color;
	c.font = `600 ${size}px system-ui,sans-serif`;
	c.textBaseline = "middle";
	c.fillText(text, x, y);
}
