import { listed, within } from "../limits";
import {
	box,
	caption,
	checkStyle,
	color,
	ink,
	local,
	muted,
	paper,
	type Paper,
} from "./paper";
import type {
	Box,
	Chevrons,
	Diagram,
	Direction,
	Point,
	Shape,
	Style,
	Triangle,
} from "./types";

/** Along the arrow and across it, in metres. Labels always stay upright. */
export function axes(b: Box, d: Direction = "LR") {
	if (!(["LR", "RL", "TB", "BT"] as const).includes(d))
		throw new RangeError("direction: " + d);
	const across = d === "LR" || d === "RL";
	const sign = d === "LR" || d === "BT" ? 1 : -1;
	const point = (u: number, v: number): Point =>
		across ? [b.x + sign * u, b.y + v] : [b.x + v, b.y + sign * u];
	return {
		across,
		point,
		length: across ? b.w : b.h,
		breadth: across ? b.h : b.w,
	};
}
/** Look for a label rectangle inside the actual outline. In a horizontal
 * band each edge blocks its entire x projection. The gaps between blocked
 * intervals are inside on odd crossings of the centre scanline. This also
 * handles concave outlines whose bounding-box centre is outside. */
function polygonLabel(points: Point[], width: number, size: number): Box {
	const ys = points.map((pt) => pt[1]);
	const low = Math.min(...ys),
		span = Math.max(...ys) - low;
	const edges = points.map((a, i) => {
		const b = points[(i + 1) % points.length]!;
		return a[1] <= b[1] ? ([a, b] as const) : ([b, a] as const);
	});
	let best = box(0, 0, 0, 0),
		score = 0;
	// Sampling only limits the search for a good fit. Containment uses
	// all edges, including notches narrower than the sampling interval.
	const steps = 10;
	for (let i = 0; i < steps; i++)
		for (let j = i + 1; j <= steps; j++) {
			const bottom = low + (span * (i + 0.2)) / steps,
				top = low + (span * (j - 0.2)) / steps;
			const mid = (bottom + top) / 2;
			const blocked = edges
				.flatMap(([[x, y], [u, v]]) => {
					if (v < bottom || y > top) return [];
					const at = (t: number) => x + ((u - x) * (t - y)) / (v - y);
					const start = y >= bottom ? x : at(bottom),
						end = v <= top ? u : at(top);
					return [
						{
							left: Math.min(start, end),
							right: Math.max(start, end),
							cross: y <= mid && mid < v,
						},
					];
				})
				.sort((a, b) => a.left - b.left);
			let inside = false,
				edge = -Infinity;
			for (const { left, right, cross } of blocked) {
				if (inside && left > edge) {
					const w = (left - edge) * 0.92,
						h = top - bottom;
					const fit = Math.min(w / Math.max(width, size), h / (1.08 * size), 1);
					const rank = fit * fit * w * h;
					if (rank > score) {
						score = rank;
						best = box((edge + left) / 2, mid, w, h);
					}
				}
				if (cross) inside = !inside;
				edge = Math.max(edge, right);
			}
		}
	return best;
}

export function shape(p: Paper, b: Box, s: Style & Shape, em: number) {
	const { x, y, w, h } = b;
	const a = {
		fill: s.fill ?? "#e2eeee",
		stroke: s.stroke ?? color(0),
		line: s.line ?? em * 0.06,
		dash: s.dash,
	};
	let label = box(x, y, w * 0.85, h * 0.82);
	switch (s.shape) {
		case "rect":
		case "round":
			p.rect(b, a, s.shape === "round" ? Math.min(w / 4, h / 4, em * 0.44) : 0);
			break;
		case "circle":
		case "ellipse": {
			const side = Math.min(w, h);
			const e = s.shape === "circle" ? box(x, y, side, side) : b;
			p.ellipse(e, a);
			label = box(x, y, e.w * 0.73, e.h * 0.62);
			break;
		}
		case "diamond":
			p.path(
				[
					[x, y + h / 2],
					[x + w / 2, y],
					[x, y - h / 2],
					[x - w / 2, y],
				],
				a,
				true,
			);
			label = box(x, y, w * 0.59, h * 0.4);
			break;
		case "arrow":
		case "doubleArrow": {
			const { point, length, breadth, across } = axes(b, s.direction);
			const tip = Math.min(length * 0.25, breadth * 0.6),
				u = length / 2,
				v = breadth / 2;
			const left = s.shape === "doubleArrow" ? tip : 0;
			p.path(
				[
					point(-u + left, v / 2),
					point(u - tip, v / 2),
					point(u - tip, v),
					point(u, 0),
					point(u - tip, -v),
					point(u - tip, -v / 2),
					point(-u + left, -v / 2),
					...(left
						? [point(-u + left, -v), point(-u, 0), point(-u + left, v)]
						: []),
				],
				a,
				true,
			);
			const inner = (length - tip - left) * 0.9;
			label = box(
				...point((left - tip) / 2, 0),
				across ? inner : v * 0.9,
				across ? v * 0.9 : inner,
			);
			break;
		}
		case "polygon": {
			listed("points", s.points, 3, 1024);
			const points = s.points.map((pt) => local(b, pt));
			p.path(points, a, true);
			if (s.label)
				label = polygonLabel(
					points,
					p.width(s.label, s.size ?? em),
					s.size ?? em,
				);
			break;
		}
		case "trapezoid":
		case "parallelogram": {
			const corners: Point[] =
				s.shape === "trapezoid"
					? [
							[0, 0],
							[1, 0],
							[0.81, 1],
							[0.19, 1],
						]
					: [
							[0, 0],
							[0.8, 0],
							[1, 1],
							[0.2, 1],
						];
			p.path(
				corners.map((pt) => local(b, pt)),
				a,
				true,
			);
			label = box(x, y, w * 0.56, h * 0.82);
			break;
		}
		default:
			throw new RangeError("unknown diagram shape");
	}
	if (s.label) p.text(s.label, label, s.size ?? em, s);
}

export function chevrons(p: Paper, b: Box, d: Diagram & Chevrons, em: number) {
	listed("items", d.items, 1, 512);
	const items = d.items.map(caption);
	const { point, across, length, breadth } = axes(b, d.direction);
	const detail = items.some((it) => it.detail);
	const pitch = length / items.length;
	const thick = Math.min(
		breadth * (detail ? 0.56 : 1),
		across ? Math.min(pitch * 0.55, em * 4) : Math.max(pitch * 1.7, em * 5),
	);
	const head = d.tip ?? Math.min(thick * 0.28, pitch * 0.2);
	const tail = d.notch ?? head;
	within("tip", head, 0, pitch);
	within("notch", tail, 0, pitch);
	const gap = (d.gap ?? em * 0.16) * Math.hypot(1, (2 * head) / thick);
	const offset = detail
		? ((across ? 1 : -1) * Math.min(breadth - thick, em * 2.5)) / 2
		: 0;
	const at = (u: number, v: number) => point(u, v + offset);
	items.forEach((it, i) => {
		checkStyle(it);
		const from = -length / 2 + i * pitch,
			to = from + pitch;
		const q = !i && (d.flatStart ?? true) ? 0 : tail;
		const t = i === items.length - 1 && d.flatEnd ? 0 : head;
		const valley = from + (i ? gap / 2 : 0) + (i ? 0 : q);
		const tip = to - (i === items.length - 1 ? 0 : gap / 2);
		const half = thick / 2;
		if (tip - t <= valley || (i > 0 && tail > head + gap))
			throw new RangeError("矢羽の先端、切り欠き、隙間が列幅に収まりません");
		p.path(
			[
				at(valley - q, half),
				at(tip - t, half),
				at(tip, 0),
				at(tip - t, -half),
				at(valley - q, -half),
				at(valley, 0),
			],
			{
				fill: it.fill ?? d.fill ?? color(i),
				stroke: it.stroke ?? d.stroke,
				line: it.line ?? d.line ?? em * 0.05,
				dash: it.dash ?? d.dash,
			},
			true,
		);
		const middle = (valley + tip - t) / 2,
			room = (tip - t - valley) * 0.92;
		p.text(
			it.label,
			box(
				...at(middle, 0),
				across ? room : thick * 0.9,
				across ? thick * 0.9 : room,
			),
			it.size ?? em,
			{ ink: it.ink ?? d.ink ?? paper, align: it.align ?? d.align },
		);
		if (it.detail) {
			const margin = em * (across ? 0.22 : 0.48);
			const space = (breadth - thick) / 2 + Math.abs(offset) - margin;
			// Only cap the height of a caption below an arrow. Beside a
			// vertical arrow the entire reserved width starts beyond its rim.
			const extent = across ? Math.min(space, em * 2.3) : space;
			const v = offset + (across ? -1 : 1) * (half + margin + extent / 2);
			p.text(
				it.detail,
				box(
					...point(across ? (from + to) / 2 : middle, v),
					across ? pitch * 0.94 : extent,
					across ? extent : room,
				),
				em * 0.78,
				{ ink: muted, align: across ? "center" : "left" },
			);
		}
	});
}

export function triangle(p: Paper, b: Box, d: Style & Triangle, em: number) {
	const { x, y } = b;
	const reverse = d.inverted ? -1 : 1;
	if (d.layers && d.vertices)
		throw new RangeError("triangle: choose layers or vertices");
	if (d.vertices) {
		listed("vertices", d.vertices, 3, 3);
		const row = em * 1.65;
		const h = b.h - 2 * row;
		if (h <= 0) {
			p.issue("triangle", "三頂点の文字を置く高さが不足しています");
			return;
		}
		const w = Math.min(b.w * 0.66, h * 1.75);
		const pts: Point[] = [
			[x, y + (reverse * h) / 2],
			[x - w / 2, y - (reverse * h) / 2],
			[x + w / 2, y - (reverse * h) / 2],
		];
		p.path(
			pts,
			{
				fill: d.fill ?? "#e5efee",
				stroke: d.stroke ?? color(0),
				line: d.line ?? em * 0.075,
				dash: d.dash,
			},
			true,
		);
		pts.forEach(([u, v], i) => {
			p.ellipse(box(u, v, em * 0.42, em * 0.42), {
				fill: color(i),
				stroke: paper,
				line: em * 0.07,
			});
			const side = i === 0 ? 0 : i === 1 ? -1 : 1;
			p.text(
				d.vertices[i]!,
				box(
					x + (side * b.w) / 4,
					v + (i ? -1 : 1) * reverse * row * 0.57,
					i ? b.w * 0.48 : b.w,
					row * 0.85,
				),
				em,
				{ ...d, ink: d.ink ?? ink },
			);
		});
		if (d.center)
			p.text(
				d.center,
				box(x, y - (reverse * h) / 6, w * 0.46, h * 0.32),
				em * 1.08,
				d,
			);
		return;
	}
	const layers = d.layers ?? [d.label ?? ""];
	listed("layers", layers, 1, 128);
	const h = Math.min(b.h, b.w * 0.88),
		w = Math.min(b.w, h * 1.95);
	const top = y + h / 2,
		step = h / layers.length;
	const slice = (v: number) => (reverse > 0 ? (w * v) / h : w * (1 - v / h));
	layers.forEach((item, i) => {
		const it = caption(item);
		checkStyle(it);
		const u = i * step,
			a = slice(u) / 2,
			c = slice(u + step) / 2;
		const fill = it.fill ?? d.fill ?? color(i);
		p.path(
			[
				[x - a, top - u],
				[x + a, top - u],
				[x + c, top - u - step],
				[x - c, top - u - step],
			],
			{
				fill,
				stroke: it.stroke ?? d.stroke ?? paper,
				line: it.line ?? d.line ?? em * 0.045,
				dash: it.dash ?? d.dash,
			},
			true,
		);
		if (!it.label) return;
		const size = it.size ?? Math.min(em, step * 0.43);
		const mid =
			u + step / 2 + reverse * Math.min(step * 0.18, (step - size * 1.25) / 2);
		const inner = slice(mid - reverse * size * 0.58) * 0.92;
		if (
			inner < p.width(it.label, size) * 0.7 &&
			b.w / 2 - Math.max(a, c) > em * 2
		) {
			const right = x + Math.max(a, c) + em * 0.38;
			p.path(
				[
					[x + slice(mid) / 2, top - mid],
					[right - em * 0.12, top - mid],
				],
				{ stroke: muted, line: em * 0.045 },
			);
			const space = x + b.w / 2 - right;
			p.text(it.label, box(right + space / 2, top - mid, space, step), size, {
				align: "left",
			});
		} else
			p.text(it.label, box(x, top - mid, inner, size * 1.15), size, {
				ink: it.ink ?? d.ink ?? paper,
				align: it.align ?? d.align,
			});
	});
}
