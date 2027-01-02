/** 粒の中の時計。決まった速さで変わる物と、砂時計。地層の柱に出る、同じ形の化石。 */
import { faded, type Pen, rolls } from "./kit";
import { clamp, mix } from "../ease";

const TAU = Math.PI * 2;
/** 三億年で変わるのは、およそ二十分の一。 */
export const CHANGED = 0.05;
const MANY = 100;
/** 粒の輪郭。まん中が原点、高さ 2。 */
const outline = (c: Pen, w: number, h: number) => {
	c.beginPath();
	for (const [x, y] of [
		[0, -1],
		[0.62, -0.62],
		[0.62, 0.62],
		[0, 1],
		[-0.62, 0.62],
		[-0.62, -0.62],
	] as const)
		c.lineTo(x * w, y * h);
	c.closePath();
};
const atoms = (() => {
	const rnd = rolls(238);
	const all: { x: number; y: number; k: number }[] = [];
	for (let tries = 0; all.length < MANY && tries < 9000; tries++) {
		const [x, y] = [rnd() * 1.2 - 0.6, rnd() * 1.8 - 0.9];
		const edge = Math.abs(x) / 0.62;
		if (edge > 0.86 || Math.abs(y) > 0.98 - 0.38 * edge - 0.08) continue;
		if (all.some((it) => Math.hypot(it.x - x, it.y - y) < 0.108)) continue;
		all.push({ x, y, k: all.length });
	}
	// 変わる物が、画のあちこちに散らばる順。
	return all.map((it, i) => ({ ...it, k: (i * 37 + 11) % all.length }));
})();
/** 大きくした粒。`changed` は、変わった分の割合。 */
export function crystal(
	c: Pen,
	[x, y]: readonly [number, number],
	h: number,
	t: number,
	changed: number,
) {
	c.save();
	c.translate(x, y);
	const g = c.createLinearGradient(-h * 0.6, -h * 0.4, h * 0.6, h * 0.4);
	g.addColorStop(0, "#c79275");
	g.addColorStop(0.45, "#eccfb2");
	g.addColorStop(1, "#ad735b");
	c.fillStyle = g;
	outline(c, h, h);
	c.fill();
	c.strokeStyle = "rgba(92,48,34,.9)";
	c.lineWidth = 6;
	c.stroke();
	c.lineWidth = 3;
	c.beginPath();
	for (const s of [-1, 1]) {
		c.moveTo(-0.62 * h, s * 0.62 * h);
		c.lineTo(0.62 * h, s * 0.62 * h);
	}
	c.stroke();
	for (const { x: px, y: py, k } of atoms) {
		const u = clamp(changed * atoms.length - k);
		const [ax, ay] = [
			px * h + 1.5 * Math.sin(t * 3 + k),
			py * h + 1.5 * Math.cos(t * 2.6 + k * 2),
		];
		faded(c, u > 0 && u < 1 ? 1 - u : 0, () => {
			c.strokeStyle = "#fff6d8";
			c.lineWidth = 5;
			c.beginPath();
			c.arc(ax, ay, h * (0.05 + 0.1 * u), 0, TAU);
			c.stroke();
		});
		c.fillStyle = u > 0.4 ? "#3f7f9c" : "#a8432f";
		c.strokeStyle = u > 0.4 ? "#dff0f2" : "rgba(80,24,16,.6)";
		c.lineWidth = u > 0.4 ? 4 : 2;
		c.beginPath();
		c.arc(ax, ay, h * (u > 0.4 ? 0.046 : 0.036), 0, TAU);
		c.fill();
		c.stroke();
	}
	c.restore();
}
/** 砂時計。`changed` の割合だけ、砂が落ちている。 */
export function sandglass(
	c: Pen,
	[x, y]: readonly [number, number],
	h: number,
	t: number,
	changed: number,
) {
	c.save();
	c.translate(x, y);
	const wide = (v: number) => h * (0.06 + 0.5 * Math.abs(v) ** 0.72);
	const bulb = (from: number, to: number) => {
		c.beginPath();
		for (let i = 0; i <= 24; i++) {
			const v = mix(from, to, i / 24);
			c.lineTo(-wide(v), v * h * 0.86);
		}
		for (let i = 24; i >= 0; i--) {
			const v = mix(from, to, i / 24);
			c.lineTo(wide(v), v * h * 0.86);
		}
		c.closePath();
	};
	c.fillStyle = "rgba(210,226,228,.2)";
	bulb(-1, 1);
	c.fill();
	c.fillStyle = "#a8432f";
	bulb(-0.86 + 0.8 * changed, -0.02);
	c.fill();
	c.fillStyle = "#3f7f9c";
	bulb(1 - 0.72 * Math.sqrt(changed), 1);
	if (changed > 0.001) c.fill();
	c.strokeStyle = "#a8432f";
	c.lineWidth = 5;
	c.setLineDash([9, 8]);
	c.lineDashOffset = -t * 60;
	c.beginPath();
	c.moveTo(0, 0);
	c.lineTo(0, h * 0.8);
	c.stroke();
	c.setLineDash([]);
	c.strokeStyle = "#d8e4e4";
	c.lineWidth = 6;
	bulb(-1, 1);
	c.stroke();
	c.fillStyle = "#8a6a48";
	for (const s of [-1, 1])
		c.fillRect(-h * 0.66, s * h * 0.92 - h * 0.05, h * 1.32, h * 0.1);
	c.restore();
}
/** 米つぶのような形の、海の小さな生き物の化石。中は、小さな部屋にわかれている。 */
export function spindle(
	c: Pen,
	[x, y]: readonly [number, number],
	r: number,
	turn: number,
) {
	c.save();
	c.translate(x, y);
	c.rotate(turn);
	const shape = (k: number) => {
		c.beginPath();
		for (let i = 0; i <= 48; i++) {
			const a = (i / 48) * TAU;
			const s = Math.sin(a);
			c.lineTo(
				Math.cos(a) * r * k,
				Math.sign(s) * Math.abs(s) ** 1.35 * r * 0.42 * k,
			);
		}
		c.closePath();
	};
	c.fillStyle = "#e2d9c0";
	c.strokeStyle = "rgba(64,54,42,.9)";
	c.lineWidth = r * 0.045;
	shape(1);
	c.fill();
	c.stroke();
	c.lineWidth = r * 0.03;
	for (const k of [0.78, 0.55, 0.3]) {
		shape(k);
		c.stroke();
	}
	c.beginPath();
	for (let i = -7; i <= 7; i++) {
		const q = i / 8;
		const tall = 0.42 * (1 - q * q) ** 0.68;
		c.moveTo(q * r, -tall * r);
		c.quadraticCurveTo(q * r * 0.86, 0, q * r, tall * r);
	}
	c.stroke();
	c.restore();
}
