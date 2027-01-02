import { block, type Side, type V } from "../solid";
import { mix } from "../vector";
import { type Kit, type Paint, quad } from "./kit";

type Axis = readonly [count: number, margin: number, gap: number];
type Grid = {
	columns: Axis;
	rows: Axis;
	cell: (column: number, row: number) => Paint;
	border?: Paint;
	wire?: (column: number) => Paint;
};

// Tile a panel face once. No backing triangles under the cells, even in a
// distant GLB viewed with a low precision depth buffer. Margins are fractions.
export function solarPanel(
	k: Kit,
	frame: Paint,
	a: V,
	b: V,
	axis: 0 | 1 | 2,
	front: Grid | null,
	back: Grid | null = null,
) {
	const hidden: Side[] = [];
	if (front) hidden.push((["+x", "+y", "+z"] as const)[axis]);
	if (back) hidden.push((["-x", "-y", "-z"] as const)[axis]);
	block(k.get(frame), a, b, 0, hidden);
	for (const [side, grid] of [
		[1, front],
		[-1, back],
	] as const) {
		if (!grid) continue;
		const depth =
			side > 0 ? Math.max(a[axis], b[axis]) : Math.min(a[axis], b[axis]);
		const normal: V =
			axis === 0 ? [side, 0, 0] : axis === 1 ? [0, side, 0] : [0, 0, side];
		function point(u: number, v: number): V {
			const x = mix(a[0], b[0], u),
				y = mix(a[1], b[1], axis === 0 ? u : v),
				z = mix(a[2], b[2], v);
			return axis === 0
				? [depth, y, z]
				: axis === 1
					? [x, depth, z]
					: [x, y, depth];
		}
		function patch(
			paint: Paint,
			x: number,
			y: number,
			end: number,
			top: number,
		) {
			if (end <= x || top <= y) return;
			quad(
				k.get(paint),
				point(x, y),
				point(end, y),
				point(end, top),
				point(x, top),
				normal,
			);
		}
		const [cols, mx, gx] = grid.columns,
			[rows, my, gy] = grid.rows;
		const dx = (1 - 2 * mx + gx) / cols,
			dy = (1 - 2 * my + gy) / rows;
		patch(grid.border ?? frame, 0, 0, 1, my);
		patch(grid.border ?? frame, 0, 1 - my, 1, 1);
		for (let j = 0; j < rows; j++) {
			const y = my + j * dy,
				top = my + (j + 1) * dy - gy;
			if (j) patch(frame, 0, y - gy, 1, y);
			patch(frame, 0, y, mx, top);
			patch(frame, 1 - mx, y, 1, top);
			for (let i = 0; i < cols; i++) {
				const x = mx + i * dx;
				if (i) patch(grid.wire?.(i) ?? frame, x - gx, y, x, top);
				patch(grid.cell(i, j), x, y, mx + (i + 1) * dx - gx, top);
			}
		}
	}
}
