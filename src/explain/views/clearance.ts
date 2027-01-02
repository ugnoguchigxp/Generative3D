import { circle, label, line } from "./drawing";

type Pen = CanvasRenderingContext2D;
const paper = "#f1edda",
	amber = "#f2bf76",
	steel = "#df7753",
	aqua = "#8ce1d6";

function polygon(c: Pen, fill: string, ...points: [number, number][]) {
	c.fillStyle = fill;
	c.beginPath();
	for (const [x, y] of points) c.lineTo(x, y);
	c.closePath();
	c.fill();
}

/** Rotate the whole truss about the trunnion at the quay. */
function leaf(c: Pen) {
	const angle = -0.94;
	c.save();
	c.translate(-260, 23);
	c.fillStyle = "#556f7c";
	c.fillRect(-130, -6, 129, 133);
	for (let j = 0; j < 5; j++)
		for (let i = 0; i < 4; i++) {
			c.fillStyle = (i + 2 * j) % 3 ? "#7795a0" : "#6c8995";
			const x = -161 + 46 * i + 22 * (j % 2);
			c.fillRect(x, j * 25 + 6, Math.min(44, -x - 1), 23);
		}
	c.fillStyle = "#b8c9ca";
	c.fillRect(-130, -5, 145, 10);
	c.fillStyle = "#263846";
	c.fillRect(6, 19, 10, 104);
	for (const y of [19, 80, 111]) line(c, 5, y, 17, y, amber, 4);
	c.strokeStyle = "#80b2b9";
	c.setLineDash([4, 6]);
	c.lineWidth = 1.5;
	c.beginPath();
	c.arc(0, 0, 167, -0.78, -0.08);
	c.stroke();
	c.setLineDash([]);
	polygon(c, aqua, [111, -125], [114, -108], [127, -120]);
	c.rotate(angle);
	polygon(c, "#a94e39", [-42, 8], [-40, -24], [0, -58], [20, 8]);
	polygon(c, "#b5573e", [-4, -7], [259, -7], [259, 5], [-4, 15]);
	const top = (i: number) => -32 - 27 * ((5 - i) / 5) ** 1.5;
	for (let i = 0; i < 5; i++) {
		const x = 3 + 51 * i;
		line(c, x, top(i), x + 51, top(i + 1), steel, 7);
		line(c, x, top(i), x, -6, steel, 4);
		line(c, x, i % 2 ? -7 : top(i), x + 51, i % 2 ? top(i + 1) : -7, steel, 5);
		for (let k = 0; k < 4; k++) circle(c, x + k * 12.7, 0, 1.35, "#f8b88a");
		circle(c, x, top(i), 2.1, amber);
	}
	line(c, 258, -32, 258, 4, steel, 5);
	line(c, 0, -7, 259, -7, "#ffa675", 3);
	c.restore();
	for (const [r, color] of [
		[19, "#243e50"],
		[14, amber],
		[9, "#2d4959"],
		[5, paper],
	] as const)
		circle(c, -260, 23, r, color);
}

function vessel(c: Pen) {
	for (const x of [-90, 100]) line(c, -7, -79, x, 88, "#9dbbc6", 1.3);
	line(c, -7, -96, -7, 92, paper, 4);
	polygon(c, amber, [-5, -95], [29, -87], [-5, -80]);
	line(c, -8, -58, 28, -58, paper, 2);
	c.fillStyle = paper;
	c.fillRect(-56, 56, 78, 36);
	c.fillRect(-64, 51, 94, 7);
	c.fillStyle = "#466679";
	for (let i = 0; i < 4; i++) c.fillRect(-49 + i * 17, 61, 12, 16);
	for (let i = 0; i < 8; i++)
		line(c, 31 + i * 10, 75, 31 + i * 10, 91, paper, 2);
	line(c, 30, 75, 103, 75, paper, 2);
	polygon(c, "#397581", [-110, 86], [117, 86], [87, 128], [-93, 128]);
	polygon(c, amber, [-110, 86], [117, 86], [111, 94], [-107, 94]);
	for (const x of [-80, -65, -50, 58, 73, 88]) circle(c, x, 104, 4, paper);
}

export function clearance(c: Pen, w: number, h: number) {
	const size = Math.min(w / 760, h / 450);
	const half = w / (2 * size),
		height = h / (2 * size);
	c.translate(w / 2, h / 2);
	c.scale(size, size);
	c.fillStyle = "#142e43";
	c.fillRect(-half, -height, 2 * half, 2 * height);
	const font = Math.min(22, Math.max(13, 11 / size));
	c.lineJoin = "round";
	c.lineCap = "round";
	for (const d of [1, -1]) {
		c.save();
		c.scale(d, 1);
		leaf(c);
		c.restore();
	}
	c.setLineDash([8, 7]);
	line(c, -239, 23, 239, 23, "#aec4ce", 2);
	c.setLineDash([]);
	vessel(c);
	const water = c.createLinearGradient(0, 122, 0, 244);
	water.addColorStop(0, "#357989");
	water.addColorStop(1, "#1b4159");
	c.fillStyle = water;
	c.fillRect(-half, 122, 2 * half, height);
	line(c, -half, 122, half, 122, aqua, 2);
	for (let j = 0; j < 4; j++)
		for (let i = -8; i < 9; i++) {
			const x = i * 54 + Math.sin(i + j) * 16;
			line(
				c,
				x,
				130 + j * 9,
				x + 16 + 7 * Math.cos(i * 4 + j),
				130 + j * 9,
				"#74c4c744",
				2,
			);
		}
	label(c, "橋桁を上げた位置", 0, -183, aqua, font);
	label(c, "閉じた位置", -153, 45, paper, font);
	label(c, "マスト", 58, -94, amber, font);
	label(c, "模式図 ・ 寸法未指定", 0, 189, paper, font);
}
