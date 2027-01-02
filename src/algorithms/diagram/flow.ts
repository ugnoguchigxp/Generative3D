import { listed } from "../limits";
import { connections, ids, overlaps, segmentBox } from "./links";
import { box, color, local, type Paper } from "./paper";
import { axes, shape } from "./shapes";
import type { Box, Flow, Point, Edge } from "./types";

type Side = NonNullable<Edge["via"]>;
const opposite: Record<Side, Side> = {
	top: "bottom",
	bottom: "top",
	left: "right",
	right: "left",
};

/** Break cycles only for layout. Never change the direction of the drawn links. */
function levels(n: number, pairs: readonly [number, number][]) {
	const out = Array.from({ length: n }, () => [] as number[]);
	const incoming = new Set<number>();
	for (const [a, z] of pairs) {
		out[a]!.push(z);
		incoming.add(z);
	}
	const order: number[] = [],
		seen = new Set<number>(),
		active = new Set<number>();
	function visit(i: number) {
		if (seen.has(i)) return;
		seen.add(i);
		active.add(i);
		out[i] = out[i]!.filter((j) => {
			if (active.has(j)) return false;
			visit(j);
			return true;
		});
		active.delete(i);
		order.push(i);
	}
	out.forEach((_, i) => {
		if (!incoming.has(i)) visit(i);
	});
	out.forEach((_, i) => visit(i));
	const ranks = Array.from({ length: n }, () => 0);
	for (const i of order.reverse())
		for (const j of out[i]!) ranks[j] = Math.max(ranks[j]!, ranks[i]! + 1);
	return ranks;
}

export function flow(p: Paper, b: Box, d: Flow, em: number) {
	listed("nodes", d.nodes, 1, 512);
	const idsOf = ids(d.nodes, d.edges);
	const pairs = d.edges.map((e): [number, number] => [
		idsOf.get(e.from)!,
		idsOf.get(e.to)!,
	]);
	const rank = levels(d.nodes.length, pairs);
	const bands = Array.from(
		{ length: 1 + Math.max(...rank) },
		() => [] as number[],
	);
	rank.forEach((r, i) => bands[r]!.push(i));
	const { across } = axes(b, d.direction);
	const outside = d.edges.map((e, i) => {
		const [a, z] = pairs[i]!,
			delta = rank[z]! - rank[a]!;
		const via =
			e.via ?? (delta !== 1 ? (across ? "bottom" : "right") : undefined);
		if (via && a !== z) {
			const vertical = via === "top" || via === "bottom";
			const axis = vertical ? 0 : 1;
			const start = d.nodes[a]!.at,
				end = d.nodes[z]!.at;
			const same =
				start && end
					? start[axis] === end[axis]
					: !start &&
						!end &&
						(vertical === across
							? delta === 0
							: bands[rank[a]!]!.length === 1 && bands[rank[z]!]!.length === 1);
			if (same) {
				const side = vertical ? "right" : "bottom";
				if (e.via)
					p.issue(
						e.from + " → " + e.to,
						"指定側で線が折り重なるため " + side + " に回しました",
					);
				return side;
			}
		}
		return via;
	});
	const counts = (s: Side) => outside.filter((v) => v === s).length;
	const room = (s: Side) => (counts(s) ? (1.3 + 0.8 * counts(s)) * em : 0);
	const inner = box(
		b.x + (room("left") - room("right")) / 2,
		b.y + (room("bottom") - room("top")) / 2,
		b.w - room("left") - room("right"),
		b.h - room("top") - room("bottom"),
	);
	if (inner.w <= 0 || inner.h <= 0) {
		p.issue("flow", "外周を通る線の余白が不足しています");
		return;
	}
	const { length, breadth, point } = axes(inner, d.direction);
	const many = bands.length;
	const slot = breadth / Math.max(...bands.map((a) => a.length));
	const step = length / (many - 1 + 0.67);
	const width = Math.min(
		across ? step * 0.67 : slot * 0.87,
		em * (across ? 9 : 11),
	);
	const height = Math.min(
		across ? slot * 0.83 : step * 0.64,
		em * (across ? 5.4 : 3.1),
	);
	const nodes = d.nodes.map((node, i) => {
		const r = rank[i]!,
			band = bands[r]!;
		const u = (r - (many - 1) / 2) * step;
		const v = ((band.length - 1) / 2 - band.indexOf(i)) * slot;
		const [x, y] = node.at ? local(inner, node.at) : point(u, v);
		const w = node.shape === "circle" ? Math.min(width, height) : width;
		const h =
			node.shape === "circle"
				? w
				: node.shape === "diamond"
					? height
					: Math.min(height, em * 2.7);
		const bounds = box(x, y, w, h);
		if (
			Math.abs(x - b.x) + w / 2 > b.w / 2 + 1e-9 ||
			Math.abs(y - b.y) + h / 2 > b.h / 2 + 1e-9
		)
			p.issue(node.id, "箱が枠からはみ出します");
		return bounds;
	});
	const port = (i: number, s: Side, t = 0): Point => {
		const a = nodes[i]!,
			k = d.nodes[i]!.shape;
		const factor =
			k === "diamond"
				? 1 - Math.abs(t)
				: k === "ellipse" || k === "circle"
					? Math.sqrt(1 - t * t)
					: 1;
		const x = s === "right" ? factor : s === "left" ? -factor : t;
		const y = s === "top" ? factor : s === "bottom" ? -factor : t;
		return [a.x + (x * a.w) / 2, a.y + (y * a.h) / 2];
	};
	// Direction orders the ranks. The actual positions, including manual
	// ones, determine which two faces can be connected from outside.
	const faces = pairs.map(([a, z]): Side => {
		const u = nodes[a]!,
			v = nodes[z]!;
		const dx = Math.abs(v.x - u.x) - (u.w + v.w) / 2;
		const dy = Math.abs(v.y - u.y) - (u.h + v.h) / 2;
		const horizontal = dx > 0 && (across || dy <= 0);
		return horizontal
			? v.x >= u.x
				? "right"
				: "left"
			: v.y >= u.y
				? "top"
				: "bottom";
	});
	const links = d.edges.map((_, i) => {
		const [a, z] = pairs[i]!,
			s = outside[i];
		if (s) {
			const lane = outside.slice(0, i).filter((v) => v === s).length;
			const xSide = s === "left" || s === "right";
			const A = port(a, s, a === z ? -0.48 : 0),
				Z = port(z, s, a === z ? 0.48 : 0);
			const delta = (lane * 0.8 + 1.05) * em;
			const gutter =
				(xSide ? inner.x : inner.y) +
				(s === "left" || s === "bottom" ? -1 : 1) *
					((xSide ? inner.w : inner.h) / 2 + delta);
			return xSide
				? ([A, [gutter, A[1]], [gutter, Z[1]], Z] as Point[])
				: ([A, [A[0], gutter], [Z[0], gutter], Z] as Point[]);
		}
		const forward = faces[i]!;
		const horizontal = forward === "left" || forward === "right";
		const offset = (end: 0 | 1) => {
			// Port order follows the other end of the links, even if the
			// edges were supplied in a different order from the nodes.
			const pos = (j: number) => {
				const other = nodes[pairs[j]![end ? 0 : 1]]!;
				return horizontal ? other.y : other.x;
			};
			const same = pairs
				.flatMap((pair, j) =>
					!outside[j] && faces[j] === forward && pair[end] === (end ? z : a)
						? [j]
						: [],
				)
				.sort((l, r) => pos(r) - pos(l));
			return same.length <= 1
				? 0
				: (0.5 - same.indexOf(i) / (same.length - 1)) * 0.66;
		};
		const A = port(a, forward, offset(0)),
			Z = port(z, opposite[forward], offset(1));
		if (horizontal ? A[1] === Z[1] : A[0] === Z[0]) return [A, Z];
		const x = (A[0] + Z[0]) / 2,
			y = (A[1] + Z[1]) / 2;
		return horizontal
			? ([A, [x, A[1]], [x, Z[1]], Z] as Point[])
			: ([A, [A[0], y], [Z[0], y], Z] as Point[]);
	});
	for (const [i, node] of d.nodes.entries()) {
		const a = nodes[i]!;
		for (const other of nodes.slice(0, i))
			if (overlaps(other, a)) p.issue(node.id, "箱が重なっています");
		shape(
			p,
			a,
			{
				...node,
				kind: "shape",
				shape: node.shape ?? "rect",
				stroke: node.stroke ?? color(i),
				fill: node.fill ?? (node.shape === "diamond" ? "#fff1dc" : "#eaf2f3"),
			},
			em,
		);
	}
	links.forEach((path, i) => {
		const e = d.edges[i]!;
		const segments = path.slice(1).map((to, j) => segmentBox(path[j]!, to));
		const hit = nodes.findIndex(
			(node, j) =>
				!pairs[i]!.includes(j) && segments.some((s) => overlaps(s, node)),
		);
		if (hit >= 0)
			p.issue(
				e.from + " → " + e.to,
				"線が箱を横切ります「" + d.nodes[hit]!.label + "」",
			);
	});
	connections(
		p,
		b,
		nodes,
		links.map((points, i) => ({ edge: d.edges[i]!, points })),
		em,
	);
}
