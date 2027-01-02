import { type Scene, visible } from "../core/scenario";
import { trail, differences } from "../core/evidence";
import { origin } from "./scenario";
import { label, circle } from "./drawing";
type Pen = CanvasRenderingContext2D;
const light = "#eaf3f4",
	green = "#75d2c3",
	warm = "#eab47e",
	muted = "#9cb5c6";
function graph(c: Pen, s: Scene, w: number, h: number) {
	const links = s.sources.links!,
		a = trail(links);
	const pts = a.nodes.map((_, i) => {
		const t = (i * 2 * Math.PI) / a.nodes.length - Math.PI / 2;
		return [
			w / 2 + Math.cos(t) * w * 0.34,
			h / 2 + Math.sin(t) * h * 0.35,
		] as const;
	});
	const at = (v: string) => pts[a.nodes.indexOf(v)]!;
	const passed = s.progress * a.order.length;
	const pairs = links.map(([u, v]) => [u, v].sort().join(":"));
	for (const [i, [u, v]] of links.entries()) {
		const [x, y] = at(u),
			[X, Y] = at(v),
			order = a.order.indexOf(i);
		const same = pairs.flatMap((p, j) => (p === pairs[i] ? [j] : []));
		const d = (same.indexOf(i) - (same.length - 1) / 2) * 30 * (u > v ? -1 : 1);
		const angle = Math.atan2(Y - y, X - x),
			mx = (x + X) / 2 - d * Math.sin(angle),
			my = (y + Y) / 2 + d * Math.cos(angle);
		c.beginPath();
		if (u === v) c.arc(x + 13, y - 10, 16, 0, Math.PI * 2);
		else {
			c.moveTo(x, y);
			c.quadraticCurveTo(mx, my, X, Y);
		}
		c.strokeStyle = order < 0 ? muted : order < passed ? green : "#47677b";
		c.lineWidth = 3;
		c.stroke();
		if (order >= 0)
			label(
				c,
				String(order + 1),
				(x + X + 2 * mx) / 4,
				(y + Y + 2 * my) / 4 - 8,
				warm,
				12,
			);
	}
	a.nodes.forEach((n, i) => {
		const [x, y] = pts[i]!;
		circle(c, x, y, 14, a.odd.includes(n) ? warm : green);
		label(c, String(a.degree[i]), x, y, "#102339", 13);
		label(c, n, x, y + (y < h / 2 ? -24 : 24), light, 12);
	});
}
export function diagramAt(c: Pen, s: Scene, w: number, h: number) {
	const n = origin(s);
	c.fillStyle = "#142e43";
	c.fillRect(0, 0, w, h);
	if (n.key === "route") return graph(c, s, w, h);
	if (n.key === "delta") {
		const rows = differences(s.sources.rows!);
		const max = Math.max(
			1,
			...rows.flatMap((r) => [Math.abs(r.before ?? 0), Math.abs(r.now ?? 0)]),
		);
		const bars = visible(s).some((x) => x.key === "bars");
		const size = Math.min(14, (h / (rows.length + 1)) * 0.62, w / 27);
		for (const [i, t] of ["項目", "前", "今", "差"].entries())
			label(c, t, w * (0.14 + i * 0.24), h * 0.08, muted, size);
		rows.forEach((r, i) => {
			const y = h * (0.16 + (0.8 * (i + 0.5)) / rows.length);
			const f = (v: number | null, u: string) =>
				v === null ? "—" : String(v) + u;
			if (bars && !r.issue)
				for (const [j, v] of [r.before, r.now].entries()) {
					c.fillStyle = j ? "#266c70" : "#435f76";
					c.fillRect(
						w * (0.27 + 0.24 * j),
						y - size * 0.85,
						(w * 0.22 * Math.abs(v!)) / max,
						1.7 * size,
					);
				}
			for (const [j, text] of [
				r.name,
				f(r.before, r.previousUnit),
				f(r.now, r.unit),
				r.issue || f(r.change, r.unit),
			].entries())
				label(c, text, w * (0.14 + j * 0.24), y, j === 3 ? warm : light, size);
		});
	}
}
