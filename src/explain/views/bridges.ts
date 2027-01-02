import {
	paths,
	across,
	place,
	places,
	type Place,
	type Link,
	type Town,
} from "../models/bridges";
import { circle, label, line } from "./drawing";

type Point = [number, number];
type Pen = CanvasRenderingContext2D;
import type { Target } from "./render";
export function drawBridges(c: Pen, m: Town, w: number, h: number) {
	const { selected: chosen, progress } = m;
	const cx = w / 2,
		cy = h / 2,
		r = Math.min(w / 2.55, h * 0.77),
		sy = Math.min(h * 0.37, w * 0.33);
	const { route, from, degree } = paths(m);
	const p: Record<Place, Point> = {
		A: [cx - r * 0.65, cy],
		B: [cx, cy + sy],
		C: [cx, cy - sy],
		D: [cx + r * 0.65, cy],
	};
	const water = c.createLinearGradient(0, 0, w, h);
	water.addColorStop(0, "#2e737c");
	water.addColorStop(1, "#20425c");
	c.fillStyle = water;
	c.fillRect(0, 0, w, h);
	for (let i = 0; i < (w * h) / 550; i++) {
		const x = ((i * 0.754877666) % 1) * w,
			y = ((i * 0.569840296) % 1) * h;
		line(c, x, y, x + 5 + (i % 15), y, "#a8f5ff24");
	}
	for (const sign of [-1, 1]) {
		c.beginPath();
		c.moveTo(-5, cy + sign * h);
		for (let x = -5; x <= w + 6; x += 4)
			c.lineTo(
				x,
				cy +
					sign *
						sy *
						(0.68 + 0.048 * Math.sin(x / 43) + 0.038 * Math.cos(x / 14)),
			);
		c.lineTo(w + 6, cy + sign * h);
		c.closePath();
		c.lineWidth = 5;
		c.strokeStyle = "#acd3bc66";
		c.stroke();
		c.fillStyle = "#a8c4a4";
		c.fill();
	}
	for (const node of ["A", "D"] as const) {
		c.fillStyle = "#a8c4a4";
		c.beginPath();
		c.ellipse(...p[node], r * 0.41, sy * 0.38, 0.03, 0, Math.PI * 2);
		c.stroke();
		c.fill();
	}
	// Each path owns its geometry, including a separate lane for a parallel edge.
	function position(e: Link, t: number): Point {
		const [a, b] = e.between.split("") as [Place, Place],
			[x, y] = p[a],
			[u, v] = p[b];
		const same = m.links.filter((link) => link.between === e.between);
		// Follow the perpendicular to the chord so parallel crossings remain distinct.
		const d = Math.hypot(u - x, v - y);
		const offset =
			e.between === "BC"
				? w * 0.445
				: (same.indexOf(e) - (same.length - 1) / 2) * Math.min(w, h) * 0.18;
		const bend = offset * Math.sin(Math.PI * t);
		const sign = v >= y ? 1 : -1;
		return [
			x + (u - x) * t + ((bend * (v - y)) / d) * sign,
			y + (v - y) * t - ((bend * (u - x)) / d) * sign,
		];
	}
	const hits: Target[] = [];
	for (const link of m.links) {
		const selected = link.id === chosen,
			index = route.indexOf(link);
		const done = index !== -1 && progress >= index + 1;
		c.beginPath();
		for (let i = 0; i <= 48; i++) c.lineTo(...position(link, i / 48));
		c.strokeStyle = "#192c45bc";
		c.lineWidth = 11;
		c.stroke();
		c.strokeStyle = done ? "#5fead3" : selected ? "#feba54" : "#ffebca";
		c.lineWidth = 7;
		c.stroke();
		const [x, y] = position(link, 0.5);
		hits.push({ x, y, action: { op: "select", value: link.id } });
		circle(
			c,
			x,
			y,
			w < 345 ? 10 : 14,
			selected ? "#ffd18a" : done ? "#9bf1d5" : "#fcfcf6",
		);
		if (selected) {
			c.strokeStyle = "#e39133";
			c.lineWidth = 2;
			c.stroke();
		}
		label(c, link.id.toUpperCase(), x, y, "#17324a", w < 345 ? 10 : 12);
		if (done) {
			circle(c, x + 10, y - 10, 8, "#133641");
			label(c, String(index + 1), x + 10, y - 10, "#fcfcf6", 10);
		}
	}
	for (const v of places) {
		const [x, y] = p[v];
		const width = w < 345 ? 48 : 72;
		c.fillStyle = "#133641";
		c.beginPath();
		c.roundRect(x - width / 2, y - 14, width, 28, 6);
		c.fill();
		label(c, `${place[v]} ${degree(v)}`, x, y, "#fff", w < 345 ? 11 : 13);
	}
	if (route.length && from) {
		let node = from;
		for (const [i, e] of route.entries()) {
			const part = Math.max(0, Math.min(1, progress - i));
			if (part < 1 || i === route.length - 1) {
				const point = position(e, e.between[0] === node ? part : 1 - part);
				// Keep the degree legible while the marker is standing at a node.
				if (part === 0 || part === 1) point[1] += point[1] > cy ? -23 : 23;
				circle(c, ...point, 8, "white");
				circle(c, ...point, 5.5, "#d16c38");
				break;
			}
			node = across(e, node);
		}
	}
	return hits;
}
