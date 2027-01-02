import { canalOf } from "../../src/algorithms/european-town/quay";
import type { EuropeanTown } from "../../src/algorithms/european-town";
import { lotsOf } from "../../src/algorithms/european-town/lots";

/** Same lot outlines and headings as in the picture. Click the route to move to that position. */
export function mapOf(canvas: HTMLCanvasElement, seek: (s: number) => void) {
	const c = canvas.getContext("2d")!;
	let previous: EuropeanTown | undefined;
	let center = Infinity;
	let lateral = 0;
	let points: { x: number; y: number; s: number }[] = [];
	canvas.onclick = (e) => {
		const x = (e.offsetX * canvas.width) / canvas.clientWidth,
			y = (e.offsetY * canvas.height) / canvas.clientHeight;
		const d = (p: (typeof points)[number]) => Math.hypot(p.x - x, p.y - y);
		if (points.length) seek(points.reduce((a, b) => (d(a) < d(b) ? a : b)).s);
	};
	return (town: EuropeanTown, s: number, aside: number) => {
		if (
			canvas.hidden ||
			(previous === town && Math.abs(center - s) < 1 && lateral === aside)
		)
			return;
		previous = town;
		center = s;
		lateral = aside;
		const a = town.at(s),
			w = canvas.width,
			h = canvas.height;
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.fillStyle = "#f5ead3";
		c.fillRect(0, 0, w, h);
		c.translate(w * 0.32, h * 0.5);
		c.scale(2.4, 2.4);
		c.rotate(-a.heading);
		for (const site of town.range(s - 130, s + 250)) {
			c.save();
			c.translate(site.x - a.x, site.z - a.z);
			c.rotate(site.heading);
			const canal = canalOf(site);
			if (canal) {
				const { middle, half, start, end } = canal;
				c.fillStyle = "#68979a";
				c.fillRect(start, middle - half, end - start, 2 * half);
				c.fillStyle = "#d9bb8b";
				c.fillRect(
					(start + end) * 0.5 - 1.58,
					middle - half - 1.8,
					3.16,
					2 * half + 3.6,
				);
			}
			for (const l of lotsOf(site).lots) {
				if (l.role === "gap") continue;
				c.save();
				c.translate(l.x, l.z);
				c.rotate(-l.turn);
				c.fillStyle = l.tower
					? "#894b30"
					: l.role === "gate"
						? "#c79458"
						: l.role === "wing"
							? "#9b856d"
							: "#756c60";
				c.fillRect(-l.width / 2, -l.depth, l.width - 0.34, l.depth - 0.25);
				if (l.role === "gate") {
					c.fillStyle = "#faebc8";
					c.fillRect(-1.72, -l.depth, 3.44, l.depth);
				}
				c.restore();
			}
			c.restore();
		}
		c.beginPath();
		points = [];
		const m = c.getTransform();
		for (let distance = -126; distance <= 244; distance++) {
			const p = town.at(s + distance);
			c.lineTo(p.x - a.x, p.z - a.z);
			const { x, y } = m.transformPoint({ x: p.x - a.x, y: p.z - a.z });
			points.push({ x, y, s: p.s });
		}
		c.strokeStyle = "#aa5944";
		c.lineWidth = 1.35;
		c.stroke();
		c.beginPath();
		c.arc(
			-Math.sin(a.heading) * aside,
			Math.cos(a.heading) * aside,
			3.5,
			0,
			2 * Math.PI,
		);
		c.fillStyle = "#175850";
		c.fill();
		c.strokeStyle = "#fff";
		c.stroke();
	};
}
