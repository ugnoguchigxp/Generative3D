import type { Drive, recordedDrive } from "../models/drive";
import { circle, label, line } from "./drawing";
import type { Draw } from "./render";

export function drawDrive(runs: ReturnType<typeof recordedDrive>): Draw<Drive> {
	return (c, m, w, h) => {
		const pose = runs.sample(m),
			points = runs.track(m);
		const k = Math.min((w - 16) / 1700, (h - 28) / 2200);
		if (k <= 0) return;
		const x = (w - 1360 * k) / 2,
			y = h / 2;
		c.fillStyle = "#eff5f6";
		c.fillRect(0, 0, w, h);
		c.save();
		c.translate(x, y);
		c.scale(k, k);
		for (let i = -1000; i <= 1000; i += 250)
			line(c, -130, i, 1500, i, i ? "#d6e2e5" : "#a3bac0", 1 / k);
		for (let i = 0; i <= 1500; i += 250)
			line(c, i, -1000, i, 1000, "#d6e2e5", 1 / k);
		const path = (past: boolean) => {
			c.beginPath();
			for (const [i, p] of points.entries()) {
				if (past && i > m.time * 10) break;
				c.lineTo(p[0]!, -p[1]!);
			}
			if (past) c.lineTo(pose.forward, -pose.left);
			c.strokeStyle = past ? "#157c83" : "#72969e";
			c.lineWidth = (past ? 2.5 : 1.6) / k;
			c.setLineDash(past ? [] : [4 / k, 4 / k]);
			c.stroke();
		};
		path(false);
		path(true);
		circle(c, 0, 0, 4 / k, "#157c83");
		c.translate(pose.forward, -pose.left);
		c.rotate(-pose.yaw);
		c.fillStyle = "#1c596a";
		c.fillRect(-100, -52, 200, 104);
		c.fillStyle = "#173445";
		for (const [dx, dy, angle] of [
			[80, -70, pose.frontLeft],
			[80, 70, pose.frontRight],
			[-80, -70, 0],
			[-80, 70, 0],
		] as const) {
			c.save();
			c.translate(dx, dy);
			c.rotate(-angle);
			c.fillRect(-35, -10, 70, 20);
			c.restore();
		}
		c.fillStyle = "#bed9d9";
		c.fillRect(49, -43, 16, 86);
		c.rotate(-pose.pan);
		c.fillStyle = "#de822f";
		c.fillRect(-25, -25, 50, 50);
		line(c, 22, 0, 175, 0, "#c3651d", 2 / k);
		circle(c, 175, 0, 2.8 / k, "#c3651d");
		c.restore();
		const bottom = h - 14;
		line(c, 14, bottom, 14 + 250 * k, bottom, "#47646b", 2);
		label(c, "25 cm", 20 + 250 * k, bottom, "#47646b", 11, "left");
		const angle = (r: number) => {
			const degrees = Math.round((r * 180) / Math.PI);
			return (
				(degrees === 0 ? "" : degrees > 0 ? "左 " : "右 ") +
				Math.abs(degrees) +
				"°"
			);
		};
		label(
			c,
			"車体の向き　" + angle(pose.yaw),
			w - 12,
			15,
			"#34555f",
			11,
			"right",
		);
		label(
			c,
			"車体から見たカメラ　" + angle(pose.pan),
			w - 12,
			bottom,
			"#a34c14",
			11,
			"right",
		);
	};
}
