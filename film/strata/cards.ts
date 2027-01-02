/** 虫めがねの中の、小さな物と、地層の柱の絵。 */
import { faded, type Pen, rolls, rough } from "./kit";
import { mix } from "../ease";

const TAU = Math.PI * 2;
function grain(
	c: Pen,
	r: number,
	tone: readonly [string, string, string],
	draw: () => void,
) {
	c.save();
	const g = c.createRadialGradient(
		-r * 0.3,
		-r * 0.35,
		r * 0.05,
		0,
		0,
		r * 1.05,
	);
	g.addColorStop(0, tone[0]);
	g.addColorStop(0.65, tone[1]);
	g.addColorStop(1, tone[2]);
	c.fillStyle = g;
	draw();
	c.restore();
}
/** 花粉。まるい体に、細かいあみ目。 */
function pollen(c: Pen, r: number) {
	grain(c, r, ["#e9cd86", "#c1964d", "#7d5a2e"], () => {
		c.beginPath();
		c.arc(0, 0, r, 0, TAU);
		c.fill();
		c.clip();
		c.strokeStyle = "rgba(94,62,26,.42)";
		c.lineWidth = r * 0.028;
		for (let i = -6; i <= 6; i++)
			for (let j = -6; j <= 6; j++) {
				const [x, y] = [(i + (j % 2) * 0.5) * r * 0.19, j * r * 0.165];
				const d = Math.hypot(x, y) / r;
				if (d > 0.98) continue;
				c.beginPath();
				c.arc(
					x * (1 - d * 0.12),
					y * (1 - d * 0.12),
					r * 0.078 * (1 - d * 0.4),
					0,
					TAU,
				);
				c.stroke();
			}
		c.fillStyle = "rgba(98,66,30,.6)";
		for (const a of [0.5, 2.6, 4.7]) {
			c.beginPath();
			c.ellipse(
				Math.cos(a) * r * 0.62,
				Math.sin(a) * r * 0.62,
				r * 0.17,
				r * 0.1,
				a + Math.PI / 2,
				0,
				TAU,
			);
			c.fill();
		}
	});
	c.strokeStyle = "rgba(92,62,28,.85)";
	c.lineWidth = r * 0.055;
	c.beginPath();
	c.arc(0, 0, r, 0, TAU);
	c.stroke();
}
/** しだの胞子。三つのかどと、まん中の三またのすじ。 */
function spore(c: Pen, r: number) {
	const shape = () => {
		c.beginPath();
		for (let i = 0; i <= 90; i++) {
			const a = (i / 90) * TAU;
			const k = r * (0.93 + 0.1 * Math.cos(3 * a - Math.PI / 2 - Math.PI));
			const p = [Math.cos(a) * k, Math.sin(a) * k] as const;
			if (i) c.lineTo(...p);
			else c.moveTo(...p);
		}
		c.closePath();
	};
	grain(c, r, ["#d0a878", "#9b6c42", "#5d3d25"], () => {
		shape();
		c.fill();
	});
	c.strokeStyle = "rgba(66,40,22,.9)";
	c.lineWidth = r * 0.06;
	shape();
	c.stroke();
	c.lineCap = "round";
	for (const [wide, tone] of [
		[0.17, "rgba(226,190,140,.75)"],
		[0.05, "rgba(62,38,22,.95)"],
	] as const) {
		c.strokeStyle = tone;
		c.lineWidth = r * wide;
		c.beginPath();
		for (const k of [0, 1, 2]) {
			const a = -Math.PI / 2 + (k * TAU) / 3;
			c.moveTo(0, 0);
			c.lineTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66);
		}
		c.stroke();
	}
}
/** 沼の藻。小さな部屋が、輪にならぶ。 */
export function alga(c: Pen, r: number, turn = 0) {
	c.save();
	c.rotate(turn);
	const cell = (
		a: number,
		from: number,
		to: number,
		wide: number,
		horns: boolean,
	) => {
		c.save();
		c.rotate(a);
		const g = c.createLinearGradient(0, -r * from, 0, -r * to);
		g.addColorStop(0, "#7e9a5a");
		g.addColorStop(1, "#adc07a");
		c.fillStyle = g;
		c.strokeStyle = "rgba(56,78,40,.9)";
		c.lineWidth = r * 0.028;
		c.beginPath();
		const w = r * wide;
		c.moveTo(-w * 0.72, -r * from);
		c.lineTo(-w, -r * mix(from, to, 0.62));
		if (horns) {
			c.lineTo(-w * 0.8, -r * to);
			c.lineTo(-w * 0.22, -r * mix(from, to, 0.66));
			c.lineTo(w * 0.22, -r * mix(from, to, 0.66));
			c.lineTo(w * 0.8, -r * to);
		} else {
			c.lineTo(-w * 0.6, -r * to);
			c.lineTo(w * 0.6, -r * to);
		}
		c.lineTo(w, -r * mix(from, to, 0.62));
		c.lineTo(w * 0.72, -r * from);
		c.closePath();
		c.fill();
		c.stroke();
		c.fillStyle = "rgba(60,88,44,.6)";
		c.beginPath();
		c.arc(0, -r * mix(from, to, 0.36), r * 0.05, 0, TAU);
		c.fill();
		c.restore();
	};
	for (let k = 0; k < 13; k++) cell((k / 13) * TAU, 0.62, 1.02, 0.155, true);
	for (let k = 0; k < 8; k++) cell((k / 8) * TAU + 0.2, 0.3, 0.6, 0.14, false);
	for (let k = 0; k < 4; k++) cell((k / 4) * TAU, 0.05, 0.3, 0.13, false);
	c.restore();
}
/** 虫めがね。まるい画の中へ描き、ふちと柄を付ける。 */
export function glass(
	c: Pen,
	[x, y]: readonly [number, number],
	r: number,
	alpha: number,
	inside: () => void,
) {
	faded(c, alpha, () => {
		c.save();
		c.translate(x, y);
		c.strokeStyle = "#5b4a3a";
		c.lineCap = "round";
		c.lineWidth = r * 0.17;
		c.beginPath();
		c.moveTo(r * 0.76, r * 0.76);
		c.lineTo(r * 1.35, r * 1.35);
		c.stroke();
		c.save();
		c.beginPath();
		c.arc(0, 0, r, 0, TAU);
		c.clip();
		inside();
		const shine = c.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.05, 0, 0, r);
		shine.addColorStop(0, "rgba(255,255,255,.16)");
		shine.addColorStop(0.5, "rgba(255,255,255,0)");
		shine.addColorStop(1, "rgba(30,26,20,.36)");
		c.fillStyle = shine;
		c.fillRect(-r, -r, 2 * r, 2 * r);
		c.restore();
		c.strokeStyle = "#a08a63";
		c.lineWidth = r * 0.075;
		c.beginPath();
		c.arc(0, 0, r * 1.02, 0, TAU);
		c.stroke();
		c.strokeStyle = "rgba(40,30,22,.6)";
		c.lineWidth = r * 0.02;
		c.beginPath();
		c.arc(0, 0, r * 1.06, 0, TAU);
		c.stroke();
		c.restore();
	});
}
const specks = (() => {
	const rnd = rolls(61);
	return Array.from(
		{ length: 90 },
		() =>
			[rnd() * 2 - 1, rnd() * 2 - 1, 0.012 + 0.05 * rnd() ** 2, rnd()] as const,
	);
})();
/** 三つを、一つずつ見せる。`seen` は、三つのそれぞれの現れ方。 */
export function microbes(
	c: Pen,
	r: number,
	t: number,
	seen: readonly [number, number, number],
) {
	c.fillStyle = "#c9c7a6";
	c.fillRect(-r, -r, 2 * r, 2 * r);
	for (const [x, y, s, k] of specks) {
		c.fillStyle = k < 0.5 ? "rgba(96,88,60,.28)" : "rgba(140,132,96,.35)";
		c.beginPath();
		c.ellipse(
			x * r + 6 * Math.sin(t * 0.7 + k * 9),
			y * r,
			s * r,
			s * r * 0.7,
			k * 5,
			0,
			TAU,
		);
		c.fill();
	}
	const drift = (k: number) => 5 * Math.sin(t * 0.8 + k * 2);
	for (const [k, [x, y, size, run]] of (
		[
			[-0.46, -0.2, 0.29, pollen],
			[0.44, -0.34, 0.27, spore],
			[0.1, 0.42, 0.33, (d: Pen, q: number) => alga(d, q, t * 0.12)],
		] as const
	).entries()) {
		const a = seen[k]!;
		c.save();
		c.translate(x * r + drift(k), y * r + drift(k + 1));
		c.scale(0.82 + 0.18 * a, 0.82 + 0.18 * a);
		c.globalAlpha *= 0.42 + 0.58 * a;
		run(c, size * r);
		c.restore();
	}
}
type Layer = {
	high: number;
	tone: readonly [string, string];
	kind?: "sea" | "ash";
};
const LEFT: readonly Layer[] = [
	{ high: 150, tone: ["#8d5f49", "#a57a5c"] },
	{ high: 120, tone: ["#7f7a5c", "#969070"] },
	{ high: 170, tone: ["#94664d", "#ab8263"] },
	{ high: 190, tone: ["#74787a", "#8d918e"], kind: "sea" },
	{ high: 90, tone: ["#5d5550", "#6d645d"] },
];
const RIGHT: readonly Layer[] = [
	{ high: 200, tone: ["#9a7453", "#b18d68"] },
	{ high: 150, tone: ["#86634c", "#9d7a5f"] },
	{ high: 92, tone: ["#73777a", "#8b8f8e"], kind: "sea" },
	{ high: 30, tone: ["#d6cfbd", "#e6e0cf"], kind: "ash" },
	{ high: 98, tone: ["#73777a", "#8b8f8e"], kind: "sea" },
	{ high: 150, tone: ["#5d5550", "#6d645d"] },
];
/** 地層の柱を一本。前の面と、右の横の面。 */
function column(layers: readonly Layer[], wide: number, seed: number) {
	const canvas = document.createElement("canvas");
	canvas.width = wide + 80;
	canvas.height = 780;
	const c = canvas.getContext("2d")!;
	let y = 40;
	const rnd = rolls(seed);
	for (const { high, tone, kind } of layers) {
		for (let k = 0; k < high; k++) {
			const n = rough((y + k) * 0.13, seed);
			c.fillStyle = tone[0];
			c.fillRect(0, y + k, wide, 1.5);
			c.globalAlpha = n;
			c.fillStyle = tone[1];
			c.fillRect(0, y + k, wide, 1.5);
			c.globalAlpha = 1;
		}
		c.fillStyle = "rgba(30,24,20,.35)";
		c.fillRect(0, y, wide, 3);
		for (let k = 0; k < wide * high * 0.006; k++) {
			c.fillStyle =
				rnd() < 0.5 ? "rgba(30,26,22,.16)" : "rgba(255,248,230,.12)";
			c.fillRect(rnd() * wide, y + rnd() * high, 2 + 12 * rnd(), 2);
		}
		if (kind === "sea")
			for (let k = 0; k < 14; k++) {
				const [px, py, r] = [
					20 + rnd() * (wide - 40),
					y + 14 + rnd() * (high - 28),
					6 + 7 * rnd(),
				];
				c.strokeStyle = "rgba(222,214,192,.85)";
				c.lineWidth = 2.6;
				c.beginPath();
				for (let i = 0; i < 40; i++) {
					const a = i * 0.36;
					const q = (r * i) / 40;
					c.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q);
				}
				c.stroke();
			}
		y += high;
	}
	// 横の面。
	c.save();
	c.setTransform(0.5, -0.5, 0, 1, wide, 0);
	c.drawImage(canvas, 0, 0, 80, 780, 0, 0, 80, 780);
	c.fillStyle = "rgba(14,14,20,.42)";
	c.fillRect(0, 40, 80, y - 40);
	c.restore();
	return canvas;
}
let pair: readonly [HTMLCanvasElement, HTMLCanvasElement] | undefined;
/** 左に貝の石の柱、右にべつの場所の柱。`link` で同じころの帯をつなぎ、`ash` で灰の層が光る。 */
export function columns(
	c: Pen,
	{ link, ash, second }: { link: number; ash: number; second: number },
) {
	pair ??= [column(LEFT, 300, 3), column(RIGHT, 300, 8)];
	const g = c.createLinearGradient(0, 0, 0, 1080);
	g.addColorStop(0, "#1a1e28");
	g.addColorStop(1, "#282a31");
	c.fillStyle = g;
	c.fillRect(0, 0, 1920, 1080);
	const [lx, rx, top] = [330, 1000, 160];
	c.drawImage(pair[0], lx, top);
	c.drawImage(pair[1], rx, top + 16);
	const [a, b] = [top + 40 + 440, top + 40 + 630];
	const [p, q] = [top + 56 + 350, top + 56 + 570];
	faded(c, 0.55 * link, () => {
		c.fillStyle = "#b9bdb4";
		c.beginPath();
		c.moveTo(lx + 300, a);
		c.lineTo(mix(lx + 300, rx, link), mix(a, p, link));
		c.lineTo(mix(lx + 300, rx, link), mix(b, q, link));
		c.lineTo(lx + 300, b);
		c.closePath();
		c.fill();
	});
	faded(c, link, () => {
		c.strokeStyle = "#f1ecd9";
		c.lineWidth = 5;
		c.strokeRect(lx, a, 300, b - a);
		c.strokeRect(rx, p, 300, q - p);
	});
	const y = p + 92;
	faded(c, ash, () => {
		c.shadowColor = "#fff3cf";
		c.shadowBlur = 30 + 10 * Math.sin(second * 4);
		c.strokeStyle = "#fff0c4";
		c.lineWidth = 6;
		c.strokeRect(rx - 6, y - 3, 312, 36);
	});
	// 貝の白い印。
	c.strokeStyle = "#f6f2e6";
	c.lineWidth = 9;
	c.beginPath();
	c.arc(lx + 150, (a + b) / 2, 34, 0, TAU);
	c.stroke();
	return {
		ash: [rx + 300, y + 15] as const,
		left: [lx + 150, top] as const,
		right: [rx + 150, top + 16] as const,
		band: [(lx + 300 + rx) / 2, (a + b + p + q) / 4] as const,
	};
}
const shards = (() => {
	const rnd = rolls(17);
	return Array.from({ length: 150 }, () => ({
		x: rnd() * 2 - 1,
		y: rnd() * 2 - 1,
		r: 0.03 + 0.07 * rnd(),
		a: rnd() * 6,
		n: 3 + Math.floor(rnd() * 3),
		k: rnd(),
	}));
})();
/** 火山灰の粒。まん中に、小さく光る結晶。 */
export function ashes(c: Pen, r: number, t: number, bright: number) {
	c.fillStyle = "#a9a392";
	c.fillRect(-r, -r, 2 * r, 2 * r);
	for (const { x, y, r: s, a, n, k } of shards) {
		c.fillStyle =
			k < 0.35
				? "rgba(236,232,218,.9)"
				: k < 0.7
					? "rgba(196,190,172,.9)"
					: "rgba(120,114,100,.85)";
		c.strokeStyle = "rgba(70,64,54,.35)";
		c.lineWidth = 2;
		c.beginPath();
		for (let i = 0; i < n; i++) {
			const q = a + (i / n) * TAU;
			c.lineTo(
				(x + Math.cos(q) * s * (0.7 + 0.5 * ((i * k * 7) % 1))) * r,
				(y + Math.sin(q) * s) * r,
			);
		}
		c.closePath();
		c.fill();
		c.stroke();
	}
	c.save();
	c.rotate(-0.5 + 0.03 * Math.sin(t));
	const [w, h] = [r * 0.13, r * 0.36];
	const g = c.createLinearGradient(-w, 0, w, 0);
	g.addColorStop(0, "#c98d6d");
	g.addColorStop(0.45, "#f0cfb0");
	g.addColorStop(1, "#a86a52");
	c.fillStyle = g;
	c.strokeStyle = "rgba(92,48,34,.9)";
	c.lineWidth = r * 0.014;
	c.beginPath();
	for (const [px, py] of [
		[0, -h],
		[w, -h * 0.62],
		[w, h * 0.62],
		[0, h],
		[-w, h * 0.62],
		[-w, -h * 0.62],
	] as const)
		c.lineTo(px, py);
	c.closePath();
	c.fill();
	c.stroke();
	c.beginPath();
	c.moveTo(-w, -h * 0.62);
	c.lineTo(w, -h * 0.62);
	c.moveTo(-w, h * 0.62);
	c.lineTo(w, h * 0.62);
	c.moveTo(w * 0.2, -h * 0.62);
	c.lineTo(w * 0.2, h * 0.62);
	c.stroke();
	c.restore();
	const spark = bright * (0.6 + 0.4 * Math.sin(t * 5));
	faded(c, spark, () => {
		c.translate(-r * 0.09, -r * 0.2);
		c.fillStyle = "#fffbe9";
		c.shadowColor = "#fff5d2";
		c.shadowBlur = 40;
		c.beginPath();
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * TAU;
			const q = r * (i % 2 ? 0.025 : 0.17);
			c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
		}
		c.closePath();
		c.fill();
	});
}
