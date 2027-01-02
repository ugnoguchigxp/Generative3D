/** All lengths and contact times are computed before scaling the explanatory inset. */
import { bodies } from "../../src/algorithms/solar/bodies";
import { discLight, passage } from "./eclipse";
import type { Shot } from "./index";
import type { observed } from "./observations";

export function shadowChart(
	pen: CanvasRenderingContext2D,
	s: Shot,
	w: number,
	h: number,
) {
	if (s.event === "none" || (!s.guide && !s.guideFill)) return;
	const p = passage(s.event, s.minutes);
	const target = bodies[p.target].km;
	const width = Math.min(380, w - 36),
		x = w - width - 18,
		y = h - 70;
	if (width < 180) return;
	const scale = Math.min(
		(width - 36) / (p.dist + p.r + target),
		34 / Math.max(p.r, target + Math.abs(p.off)),
	);
	const big = target > p.r;
	const bx = x + (width - (p.along + target - p.r) * scale) / 2,
		tx = bx + p.along * scale;
	const circle = (x: number, y: number, r: number, fill: string) => {
		pen.fillStyle = fill;
		pen.beginPath();
		pen.arc(x, y, Math.max(1.5, r), 0, Math.PI * 2);
		pen.fill();
	};
	pen.save();
	pen.globalAlpha = Math.max(s.guide, s.guideFill);
	pen.fillStyle = "#0c1727ed";
	pen.beginPath();
	pen.roundRect(x - 3, y - 58, width + 6, 116, 10);
	pen.fill();
	for (const [r, line, fill] of [
		[p.penumbra, "#99c6dd", "#6888a9"],
		[p.umbra, "#ebbd88", "#080c15"],
	] as const) {
		pen.strokeStyle = line;
		pen.fillStyle = fill;
		pen.globalAlpha = s.guideFill;
		pen.beginPath();
		pen.moveTo(bx, y - p.r * scale);
		pen.lineTo(tx, y - r * scale);
		pen.lineTo(tx, y + r * scale);
		pen.lineTo(bx, y + p.r * scale);
		pen.closePath();
		pen.fill();
		pen.globalAlpha = s.guide;
		pen.beginPath();
		for (const sign of [-1, 1]) {
			pen.moveTo(bx, y + sign * p.r * scale);
			pen.lineTo(tx, y + sign * r * scale);
		}
		pen.stroke();
	}
	pen.globalAlpha = s.guide;
	pen.strokeStyle = "#c9d6ef70";
	pen.setLineDash([2, 3]);
	pen.beginPath();
	for (let i = -36; i <= 36; i++) {
		const d = i / scale;
		if (Math.abs(d) < p.dist)
			pen.lineTo(bx + scale * Math.sqrt(p.dist ** 2 - d * d), y + d);
	}
	pen.stroke();
	circle(
		bx,
		y,
		Math.min(32, p.r * scale * (big ? s.displayScale : 1)),
		"#c99a69",
	);
	circle(
		tx,
		y - p.off * scale,
		Math.min(32, target * scale * (big ? 1 : s.displayScale)),
		"#a3cbdf",
	);
	pen.fillStyle = "#e0e7f1";
	pen.font = "11px system-ui";
	pen.textAlign = "left";
	pen.fillText("太陽光 →   " + bodies[p.block].label + "の影", x + 10, y - 40);
	pen.fillText(
		"衛星 ×" +
			s.displayScale +
			"　" +
			bodies[p.target].label +
			"の受光率 " +
			(100 * discLight(s.event, s.minutes)).toFixed(2) +
			"%",
		x + 10,
		y + 47,
		width - 20,
	);
	pen.restore();
}

export function lightPath(
	pen: CanvasRenderingContext2D,
	s: Shot,
	record: ReturnType<typeof observed>,
	w: number,
	h: number,
) {
	const width = Math.min(340, w - 48),
		x = w - width - 24,
		y = h - 45;
	if (width < 180 || !s.guide || record.hidden) return;
	const seconds = (s.lightProgress - 1) * record.lightMinutes * 60;
	pen.save();
	pen.globalAlpha = s.guide;
	pen.fillStyle = "#0c1727ed";
	pen.beginPath();
	pen.roundRect(x - 10, y - 25, width + 20, 60, 9);
	pen.fill();
	pen.strokeStyle = "#7faabd";
	pen.beginPath();
	pen.moveTo(x, y);
	pen.lineTo(x + width, y);
	pen.stroke();
	pen.fillStyle = "#ffd69a";
	pen.beginPath();
	pen.arc(x + width * s.lightProgress, y, 4, 0, Math.PI * 2);
	pen.fill();
	pen.font = "11px system-ui";
	pen.textAlign = "center";
	pen.fillText(
		"受光の " + (-seconds).toFixed(2) + " 秒前",
		x + width / 2,
		y - 9,
	);
	pen.fillStyle = "#d6e3f6";
	pen.textAlign = "left";
	pen.fillText(bodies[s.body].label + " を出る", x, y + 21);
	pen.textAlign = "right";
	pen.fillText(record.observer + "に届く", x + width, y + 21);
	pen.restore();
}
