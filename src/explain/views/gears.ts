import { wheels, type Gears } from "../models/gears";
import { circle, label, line } from "./drawing";
type Pen = CanvasRenderingContext2D;
const step = Math.PI / 5;
function brass(c: Pen, x: number, y: number, r: number) {
	const g = c.createLinearGradient(x - r * 0.65, y - r, x + r * 0.5, y + r);
	for (const [k, color] of [
		"#fff0bc",
		"#cb9b59",
		"#ffe7a1",
		"#ac7840",
		"#e4bb7d",
	].entries())
		g.addColorStop(k / 4, color);
	return g;
}
function gear(c: Pen, r: number, color: string | CanvasGradient) {
	c.fillStyle = color;
	c.beginPath();
	for (let k = 0; k < 10; k++) {
		for (const [f, scale] of [
			[-0.5, 0.86],
			[-0.28, 0.86],
			[-0.18, 1],
			[0.18, 1],
			[0.28, 0.86],
		] as const) {
			const a = (k + f) * step;
			c.lineTo(Math.sin(a) * r * scale, -Math.cos(a) * r * scale);
		}
	}
	c.closePath();
	c.fill();
	c.strokeStyle = "#573d28";
	c.lineWidth = 1;
	c.stroke();
}
function screw(c: Pen, x: number, y: number, r: number) {
	circle(c, x, y, r + 1, "#332d29");
	circle(c, x, y, r, brass(c, x, y, r));
	line(
		c,
		x - r * 0.62,
		y + r * 0.24,
		x + r * 0.62,
		y - r * 0.24,
		"#77512e",
		r * 0.26,
	);
}
export function drawGears(c: Pen, m: Gears, w: number, h: number) {
	const list = wheels(m),
		small = w < 490 || h < 205;
	const r = Math.min(w / 9.5, h * 0.287),
		pitch = r * 2.22,
		cy = h * 0.535;
	const x = (i: number) => w / 2 + (1.5 - i) * pitch;
	const g = c.createLinearGradient(0, 0, 0, h);
	g.addColorStop(0, "#182b34");
	g.addColorStop(0.43, "#30505a");
	g.addColorStop(1, "#0d202b");
	c.fillStyle = g;
	c.fillRect(0, 0, w, h);
	for (let y = 4; y < h; y += 4) line(c, 0, y, w, y, "#ceebeb08");
	for (const side of [-1, 1])
		for (const top of [-1, 1])
			screw(c, w / 2 + side * (w / 2 - 15), h / 2 + top * (h / 2 - 15), 4);
	for (const [i, d] of list.entries()) {
		const cx = x(i),
			a = (d.digit + d.angle) * step;
		const highlight = d.angle > 0 && d.angle < 1;
		const digitY = cy - r - Math.min(22, h * 0.08);
		const s = Math.min(29, Math.max(16, r * 0.4));
		c.fillStyle = highlight ? "#b7e6d9" : "#0d1f27";
		c.strokeStyle = "#a9936f";
		c.beginPath();
		c.roundRect(cx - s * 0.78, digitY - s * 0.62, s * 1.56, s * 1.24, 4);
		c.fill();
		c.stroke();
		label(
			c,
			String(d.current),
			cx,
			digitY,
			highlight ? "#18343d" : "#ffeece",
			s * 0.9,
		);
		label(
			c,
			d.name + "の位",
			cx,
			cy + r + Math.min(23, h * 0.09),
			d.active ? "#ffe5ae" : "#aac0c8",
			small ? 11 : 13,
		);
		circle(c, cx, cy + r * 0.07, r * 1.04, "#091c26aa");
		c.save();
		c.translate(cx, cy);
		const rim = brass(c, 0, 0, r);
		c.save();
		c.translate(0, Math.min(6, r * 0.1));
		c.rotate(a);
		gear(c, r, "#63482d");
		c.restore();
		c.save();
		c.rotate(a);
		gear(c, r, rim);
		c.restore();
		circle(c, 0, 0, r * 0.815, "#61472e");
		circle(c, 0, 0, r * 0.794, "#f4e2b9");
		circle(c, 0, 0, r * 0.544, "#796038");
		circle(c, 0, 0, r * 0.506, rim);
		for (let j = 0; j < 10; j++) {
			c.save();
			c.rotate(a - j * step);
			label(
				c,
				String(j),
				0,
				-r * 0.67,
				"#433525",
				Math.min(18, Math.max(8, r * 0.21)),
			);
			circle(c, 0, -r * 0.403, r * 0.052, "#695238");
			circle(c, 0, -r * 0.415, r * 0.046, "#f3d290");
			c.restore();
		}
		circle(c, 0, 0, r * 0.26, "#684522");
		screw(c, 0, 0, r * 0.18);
		c.fillStyle = highlight ? "#95ebd3" : "#dc9352";
		c.beginPath();
		c.moveTo(-r * 0.13, -r * 1.04);
		c.lineTo(r * 0.13, -r * 1.04);
		c.lineTo(0, -r * 0.8);
		c.fill();
		c.restore();
	}
	for (let i = 0; i < 3; i++) {
		const d = list[i]!,
			left = x(i + 1),
			right = x(i);
		const fall = d.carry
			? Math.min(1, Math.max(0, (d.angle - 0.84) / 0.16))
			: 0;
		const y =
			cy - r * (0.26 + (0.14 * Math.max(0, d.digit - 5)) / 4 - 0.28 * fall);
		c.save();
		c.lineCap = "round";
		if (m.claw) {
			const lifted = d.carry && d.angle > 0;
			line(
				c,
				left + r * 0.39,
				y,
				right - r * 0.4,
				cy - r * 0.14,
				"#14272ed9",
				r * 0.17,
			);
			line(
				c,
				left + r * 0.39,
				y,
				right - r * 0.4,
				cy - r * 0.14,
				lifted ? "#59cbb0" : "#aeccca",
				r * 0.105,
			);
			line(
				c,
				left + r * 0.39,
				y,
				left + r * 0.32,
				y + r * 0.14,
				"#b9dcdb",
				r * 0.1,
			);
			screw(c, (left + right) / 2, (y + cy - r * 0.14) / 2, r * 0.1);
		} else {
			line(
				c,
				(left + right) / 2 - 4,
				cy - 4,
				(left + right) / 2 + 4,
				cy + 4,
				"#f2ad86",
				2,
			);
			line(
				c,
				(left + right) / 2 + 4,
				cy - 4,
				(left + right) / 2 - 4,
				cy + 4,
				"#f2ad86",
				2,
			);
		}
		c.restore();
	}
}
