import { strict as assert } from "node:assert";
import type { Plan } from "../src/algorithms/diagram";
import type { placements } from "./diagram-samples";

// Check the positions returned by both the headless layout and the real font in Chromium.
export function checkPlacement(
	plan: Plan,
	example: (typeof placements)[number],
) {
	const paths = plan.marks.filter((m) => m.kind === "path");
	const labels = plan.marks.filter((m) => m.kind === "text");
	const rects = plan.marks.flatMap((m) => (m.kind === "rect" ? [m.box] : []));
	const heads = paths.filter((m) => m.closed && m.points.length === 3);
	const near = (a: number, b: number) =>
		assert(Math.abs(a - b) < 1e-8, a + " != " + b);
	assert.deepEqual(plan.issues, []);
	switch (example.kind) {
		case "flow": {
			if (example.nodes.length === 2) {
				const [source, target] = rects.slice(-2);
				const line = paths.find((m) => !m.closed && m.line! > 0.002)!;
				near(line.points[0]![0], source!.x - source!.w / 2);
				near(heads[0]!.points[0]![0], target!.x + target!.w / 2);
				assert(heads[0]!.points[1]![0] > heads[0]!.points[0]![0]);
			} else {
				const diamond = paths.find(
					(m) => m.closed && m.points.length === 4,
				)!.points;
				const [top, right, bottom, left] = diamond;
				const text = labels.filter(
					(m) =>
						!["申請", "審査", "承認", "不足あり", example.title].includes(
							m.value,
						),
				);
				assert.equal(
					text.map((m) => m.value).join(""),
					example.edges[1]!.label,
				);
				assert.equal(heads.length, 3);
				for (const t of text) {
					const [x, y] = t.at;
					assert(
						x - t.width / 2 >= right![0] ||
							x + t.width / 2 <= left![0] ||
							y - t.size / 2 >= top![1] ||
							y + t.size / 2 <= bottom![1],
					);
					for (const b of rects.slice(1, 3))
						assert(
							Math.abs(x - b.x) >= (b.w + t.width) / 2 ||
								Math.abs(y - b.y) >= (b.h + t.size) / 2,
						);
				}
			}
			break;
		}
		case "gantt": {
			if ("mark" in example.rows[2]) {
				const [top, right, bottom, left] = paths.find(
					(m) => m.closed && m.points.length === 4,
				)!.points;
				const x = top![0],
					y = left![1];
				assert.equal(heads.length, 2);
				assert.notEqual(heads[0]!.points[0]![0], heads[1]!.points[0]![0]);
				for (const head of heads) {
					const [u, v] = head.points[0]!;
					near(
						Math.abs(u - x) / (right![0] - x) + Math.abs(v - y) / (top![1] - y),
						1,
					);
					assert(v > y && v > bottom![1]);
				}
			} else {
				const b = plan.marks.find(
					(m) => m.kind === "rect" && m.fill === "#ebd9b8",
				);
				assert(b?.kind === "rect");
				const { x, y, w, h } = b.box;
				const line = paths.find((m) => m.stroke === "#833d36")!.points;
				assert.equal(heads.length, 1);
				for (let i = 1; i < line.length; i++) {
					const [a, c] = line[i - 1]!,
						[u, v] = line[i]!;
					assert(
						Math.max(a, u) < x - w / 2 ||
							Math.min(a, u) > x + w / 2 ||
							Math.max(c, v) < y - h / 2 ||
							Math.min(c, v) > y + h / 2,
					);
				}
			}
			break;
		}
		case "chevrons": {
			const arrows = paths.filter((m) => m.closed);
			assert.equal(arrows.length, 3);
			for (const [i, item] of example.items.entries()) {
				const right = Math.max(...arrows[i]!.points.map((pt) => pt[0]));
				const ys = arrows[i]!.points.map((pt) => pt[1]);
				const lines = labels
					.filter(
						(m) =>
							m.value !== item.label &&
							m.at[1] >= Math.min(...ys) &&
							m.at[1] <= Math.max(...ys),
					)
					.sort((a, b) => b.at[1] - a.at[1]);
				assert.equal(lines.map((m) => m.value).join(""), item.detail);
				for (const text of lines) {
					const x = text.at[0] - (text.align === "left" ? 0 : text.width / 2);
					assert(x > right && x + text.width <= plan.wide / 2);
				}
			}
			break;
		}
		case "shape": {
			const [a, z, c] = paths.find((m) => m.closed)!.points;
			const text = labels.find((m) => m.value === example.label)!;
			const [x, y] = text.at;
			assert(x - text.width / 2 > a![0] && y - text.size / 2 > a![1]);
			assert(
				(x + text.width / 2 - a![0]) / (z![0] - a![0]) +
					(y + text.size / 2 - a![1]) / (c![1] - a![1]) <
					1,
			);
		}
	}
}
