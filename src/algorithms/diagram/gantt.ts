import { counted, listed } from "../limits";
import { connections, ids, overlaps, segmentBox } from "./links";
import { box, color, muted, paper, rule, type Paper } from "./paper";
import type { Box, Gantt, Point } from "./types";

/** Columns are literal cells with one-based, inclusive ends. */
export function gantt(p: Paper, b: Box, d: Gantt, em: number) {
	const { rows, columns, edges = [] } = d;
	listed("columns", columns, 1, 1024);
	listed("rows", rows, 1, 1024);
	const names = ids(rows, edges);
	const row = b.h / (rows.length + 1),
		size = Math.min(em, row * 0.39);
	const left = b.x - b.w / 2,
		right = left + b.w,
		top = b.y + b.h / 2;
	const labels = Math.min(
		b.w * 0.33,
		Math.max(
			b.w * 0.17,
			...rows.map((r) => p.width(r.label, size) + size * 1.65),
		),
	);
	const base = left + labels,
		cell = (b.w - labels) / columns.length;
	const thin = size * 0.034;
	const grid = { stroke: rule, line: thin };
	p.rect(box(b.x, top - row / 2, b.w, row), { fill: "#edf3f4" }, size * 0.16);
	for (let i = 0; i < rows.length; i++) {
		if (i % 2)
			p.rect(box(b.x, top - row * (i + 1.5), b.w, row), { fill: "#f6f9fa" });
		const y = top - row * (i + 2);
		p.path(
			[
				[left, y],
				[right, y],
			],
			grid,
		);
	}
	columns.forEach((s, i) => {
		const x = base + i * cell;
		p.path(
			[
				[x, top],
				[x, top - b.h],
			],
			grid,
		);
		p.text(
			s,
			box(x + cell / 2, top - row / 2, cell * 0.94, row * 0.94),
			size * 0.87,
			{ ink: muted },
		);
	});
	p.path(
		[
			[left, top - row],
			[right, top - row],
		],
		grid,
	);
	const outside: Box[] = [];
	const bars = rows.map((r, i) => {
		const y = top - (i + 1.5) * row;
		const h = Math.min(row * 0.53, size * 1.7);
		const fill = r.fill ?? color(i);
		const a = { fill, stroke: r.stroke, line: r.line ?? thin, dash: r.dash };
		p.ellipse(box(left + size * 0.48, y, size * 0.31, size * 0.31), { fill });
		p.text(
			r.label,
			box(
				left + (labels + size * 0.58) / 2,
				y,
				labels - size * 1.34,
				row * 0.88,
			),
			size,
			{ align: "left" },
			r.id,
		);
		const id = r.id;
		if (r.mark !== undefined && r.bar !== undefined)
			throw new RangeError(id + ": bar or mark");
		let mark: Box;
		if (r.mark !== undefined) {
			counted(r.id + ".mark", r.mark, 1, columns.length);
			const x = base + (r.mark - 0.5) * cell,
				l = Math.min(h * 0.55, cell * 0.4);
			p.path(
				[
					[x, y + l],
					[x + l, y],
					[x, y - l],
					[x - l, y],
				],
				a,
				true,
			);
			mark = box(x, y, l * 2, l * 2);
		} else {
			listed(r.id + ".bar", r.bar, 2, 2);
			const [first, last] = r.bar;
			counted(r.id + ".bar[0]", first, 1, columns.length);
			counted(r.id + ".bar[1]", last, first, columns.length);
			mark = box(
				base + ((first + last - 1) * cell) / 2,
				y,
				(last - first + 1) * cell,
				h,
			);
			p.rect(mark, a, Math.min(h * 0.24, mark.w / 3));
		}
		if (r.text) {
			const font = r.size ?? size * 0.84;
			if (r.bar && p.width(r.text, font) + font * 0.7 <= mark.w)
				p.text(
					r.text,
					mark,
					font,
					{ ink: r.ink ?? paper, align: r.align },
					r.id,
				);
			else {
				const before = mark.x - mark.w / 2 - base,
					after = right - mark.x - mark.w / 2;
				const sign = after >= before ? 1 : -1,
					space = Math.max(before, after);
				const bounds = p.text(
					r.text,
					box(
						mark.x + (sign * (mark.w + space)) / 2,
						y,
						space - font * 0.48,
						row * 0.8,
					),
					font,
					{ ink: r.ink, align: sign > 0 ? "left" : "right" },
					r.id,
				);
				if (bounds) outside.push(bounds);
			}
		}
		return mark;
	});
	const occupied = [...bars, ...outside];
	const routes = edges.map((e) => {
		const a = bars[names.get(e.from)!]!,
			z = bars[names.get(e.to)!]!;
		const dir = a.y >= z.y ? 1 : -1;
		const x = a.x + a.w / 2;
		const lane = z.y + dir * row * 0.5;
		const clearance = Math.max(size * 0.14, (e.line ?? 0) / 2);
		const turn = Math.min(right - thin, x + Math.min(cell * 0.2, size * 0.37));
		const firstGap = a.y - (dir * row) / 2;
		const obstacles = occupied.filter((o) => o !== a && o !== z);
		const clear = (from: Point, to: Point) =>
			!obstacles.some((o) => overlaps(segmentBox(from, to), o, clearance));
		const points: Point[] = [];
		if (
			turn > x + thin &&
			clear([x, a.y], [turn, a.y]) &&
			clear([turn, a.y], [turn, lane])
		) {
			points.push([x, a.y], [turn, a.y], [turn, lane]);
		} else {
			// Leave through the first row gap and traverse the intermediate
			// rows in a free column. A full-width bar leaves a narrow gutter
			// between the row names and the start of the chart.
			const start =
				rows[names.get(e.from)!]!.mark === undefined ? a.x + a.w / 4 : a.x;
			points.push([start, a.y - (dir * a.h) / 2], [start, firstGap]);
			if (Math.abs(firstGap - lane) > 1e-10) {
				const channel = segmentBox([turn, firstGap], [turn, lane]);
				const blocked = obstacles.filter(
					(o) => Math.abs(o.y - channel.y) < (o.h + channel.h) / 2 + clearance,
				);
				const pad = Math.max(size * 0.82, clearance);
				const candidates = [
					turn,
					...blocked.flatMap((o) => [o.x - o.w / 2 - pad, o.x + o.w / 2 + pad]),
				]
					.filter((x) => x >= base && x <= right - thin)
					.sort((l, r) => Math.abs(l - turn) - Math.abs(r - turn));
				const through =
					candidates.find((x) => clear([x, firstGap], [x, lane])) ??
					base - size * 0.19;
				points.push([through, firstGap], [through, lane]);
			}
		}
		return { edge: e, points, dir, z, a, approach: points.at(-1)![0] };
	});
	// A detour can reverse the order in which lines approach the target.
	// Assign their final lanes and arrowheads only after routing.
	for (const route of routes) {
		const { edge: e, points, dir, z, a, approach } = route;
		const incoming = routes
			.filter((r) => r.z === z && r.dir === dir)
			.sort((l, r) => l.approach - r.approach);
		const k = incoming.indexOf(route);
		const width = Math.min(cell, z.w);
		const u = z.x - z.w / 2 + (width * (k + 1)) / (incoming.length + 1);
		// The top of a diamond's bounding box touches only its apex.
		const inset =
			rows[names.get(e.to)!]!.mark === undefined ? 0 : Math.abs(u - z.x);
		const v = z.y + dir * (z.h / 2 - inset);
		const lane =
			z.y +
			dir *
				(row * 0.5 +
					(k - (incoming.length - 1) / 2) *
						Math.min(row * 0.11, (row * 0.22) / incoming.length));
		points[points.length - 1] = [approach, lane];
		points.push([u, lane], [u, v]);
		const parts = points.slice(1).map((to, i) => segmentBox(points[i]!, to));
		const hit = occupied.find(
			(o) =>
				o !== a &&
				o !== z &&
				parts.some((part) => overlaps(part, o, (e.line ?? size * 0.06) / 2)),
		);
		if (hit) {
			const rowIndex = Math.round((top - hit.y) / row - 1.5);
			p.issue(
				e.from + " → " + e.to,
				"線が他の項目に重なります「" + rows[rowIndex]!.label + "」",
			);
		}
	}
	// Edge captions stay in the grid, away from the column and row names.
	const gridBody = box(
		(base + right) / 2,
		b.y - row / 2,
		right - base,
		b.h - row,
	);
	connections(p, gridBody, occupied, routes, size * 0.8);
}
