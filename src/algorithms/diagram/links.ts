import { box, checkStyle, muted, paper, type Paper } from "./paper";
import type { Box, Edge, Point, Style } from "./types";

export function ids(
	items: readonly (Style & { id: string })[],
	edges: readonly Edge[],
) {
	const names = new Map<string, number>();
	items.forEach((it, i) => {
		checkStyle(it);
		if (!it.id || names.has(it.id))
			throw new RangeError("空または重複した ID: " + it.id);
		names.set(it.id, i);
	});
	for (const e of edges) {
		checkStyle(e);
		for (const id of [e.from, e.to])
			if (!names.has(id)) throw new RangeError("接続先がありません: " + id);
		if (e.arrow && !(["end", "none", "both"] as const).includes(e.arrow))
			throw new RangeError("arrow: " + e.arrow);
		if (e.via && !(["top", "bottom", "left", "right"] as const).includes(e.via))
			throw new RangeError("via: " + e.via);
	}
	return names;
}

export function overlaps(a: Box, b: Box, gap = 0) {
	return (
		Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap &&
		Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap
	);
}
export function segmentBox([x, y]: Point, [u, v]: Point) {
	return box((x + u) / 2, (y + v) / 2, Math.abs(x - u), Math.abs(y - v));
}

function drawLine(p: Paper, e: Edge, pts: Point[], em: number) {
	const stroke = e.stroke ?? muted,
		line = e.line ?? em * 0.075;
	p.path(pts, { stroke, line, dash: e.dash });
	const head = ([x, y]: Point, [u, v]: Point) => {
		const len = Math.hypot(u - x, v - y);
		const size = Math.min(len, Math.max(line * 4.3, em * 0.39));
		const dx = ((u - x) * size) / len,
			dy = ((v - y) * size) / len;
		p.path(
			[
				[x, y],
				[x + dx - dy * 0.54, y + dy + dx * 0.54],
				[x + dx + dy * 0.54, y + dy - dx * 0.54],
			],
			{ fill: stroke },
			true,
		);
	};
	if (e.arrow !== "none") head(pts.at(-1)!, pts.at(-2)!);
	if (e.arrow === "both") head(pts[0]!, pts[1]!);
}

/** Reserve the nodes and all routes before placing any text. A long label
 * may sit beside the route, with a short dotted line back to its segment. */
export function connections(
	p: Paper,
	frame: Box,
	reserved: readonly Box[],
	routes: { edge: Edge; points: Point[] }[],
	em: number,
) {
	const occupied = [...reserved];
	const labels: { edge: Edge; parts: Box[] }[] = [];
	for (const { edge, points } of routes) {
		const pts = points.filter(
			([x, y], i) =>
				!i || Math.hypot(x - points[i - 1]![0], y - points[i - 1]![1]) > 1e-10,
		);
		if (pts.length < 2) {
			p.issue(edge.from + " → " + edge.to, "線の両端が重なっています");
			continue;
		}
		drawLine(p, edge, pts, em);
		const parts = pts.slice(1).map((to, i) => segmentBox(pts[i]!, to));
		occupied.push(...parts);
		if (edge.label) labels.push({ edge, parts });
	}
	for (const { edge, parts } of labels) {
		const caption = edge.label!,
			size = edge.size ?? em * 0.77;
		const where = edge.from + " → " + edge.to;
		const rows = p.wrap(caption, size, frame.w - size * 0.8);
		const w =
			rows.reduce((v, s) => Math.max(v, p.width(s, size)), 0) + size * 0.56;
		const h = size * (1.38 + (rows.length - 1) * 1.28);
		const gap = size * 0.12;
		const clear = (b: Box, part: Box) =>
			!occupied.some((o) => o !== part && overlaps(b, o, gap));
		const fits = (b: Box, part: Box) =>
			Math.abs(b.x - frame.x) + b.w / 2 <= frame.w / 2 &&
			Math.abs(b.y - frame.y) + b.h / 2 <= frame.h / 2 &&
			clear(b, part);
		// Inline first, preferring a horizontal segment near the source.
		const ordered = parts.toSorted(
			(a, b) => Number(a.w === 0) - Number(b.w === 0),
		);
		let target: Box | undefined;
		for (const part of ordered) {
			if ((part.w || part.h) < (part.w ? w : h) + em * 0.85) continue;
			const b = box(part.x, part.y, w, h);
			if (fits(b, part)) {
				target = b;
				break;
			}
		}
		if (!target && w <= frame.w && h <= frame.h) {
			// Try either side at the segment and just beyond each obstacle.
			let distance = Infinity;
			let leader: Point[] | undefined;
			for (const part of parts) {
				const horizontal = part.w > 0;
				const axis = horizontal ? part.y : part.x;
				const half = horizontal ? h / 2 : w / 2;
				const offsets = [axis + half + gap * 2, axis - half - gap * 2];
				for (const o of occupied) {
					const centre = horizontal ? o.y : o.x;
					const d = half + (horizontal ? o.h : o.w) / 2 + gap * 2;
					offsets.push(centre + d, centre - d);
				}
				for (const offset of offsets) {
					const delta = Math.abs(offset - axis) - half;
					if (delta < gap || delta >= distance) continue;
					const b = horizontal
						? box(part.x, offset, w, h)
						: box(offset, part.y, w, h);
					if (!fits(b, part)) continue;
					const end = offset - Math.sign(offset - axis) * half;
					const a: Point = [part.x, part.y],
						z: Point = horizontal ? [part.x, end] : [end, part.y];
					if (!clear(segmentBox(a, z), part)) continue;
					target = b;
					distance = delta;
					leader = delta > size * 0.6 ? [a, z] : undefined;
				}
			}
			if (leader) {
				p.path(leader, {
					stroke: edge.stroke ?? muted,
					line: size * 0.05,
					dash: [size * 0.13, size * 0.12],
				});
				occupied.push(segmentBox(leader[0]!, leader[1]!));
			}
		}
		if (!target) {
			p.issue(where, "線の文字を重ならずに置けません「" + caption + "」");
			continue;
		}
		occupied.push(target);
		p.rect(target, { fill: edge.fill ?? paper }, size * 0.22);
		p.text(rows.join("\n"), target, size, edge, where);
	}
}
