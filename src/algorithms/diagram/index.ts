import { listed, positive, seeded, within } from "../limits";
import { flow } from "./flow";
import { gantt } from "./gantt";
import {
	Paper,
	box,
	checkStyle,
	color,
	local,
	ink,
	muted,
	paper,
	rule,
} from "./paper";
import { chevrons, shape, triangle } from "./shapes";
import type { Box, Diagram, Plan, Values } from "./types";
export type {
	Box,
	Diagram,
	Edge,
	Mark,
	Plan,
	Point,
	Style,
	Values,
} from "./types";

function annotations(p: Paper, b: Box, d: Diagram, em: number) {
	for (const n of d.notes ?? []) {
		checkStyle(n);
		const [left, bottom, w, h] = n.box;
		within("left", left, 0, 1);
		within("bottom", bottom, 0, 1);
		within("width", w, 1e-6, 1);
		within("height", h, 1e-6, 1);
		// Test the far edge directly. Subtracting 0.8 from 1 rounds below 0.2.
		within("right", left + w, 0, 1 + Number.EPSILON);
		within("top", bottom + h, 0, 1 + Number.EPSILON);
		const a = box(
			...local(b, [left + w / 2, bottom + h / 2]),
			w * b.w,
			h * b.h,
		);
		const { x, y } = a,
			half = a.w / 2,
			rise = a.h / 2;
		const pen = {
			stroke: n.stroke ?? color(2),
			line: n.line ?? em * 0.06,
			dash: n.dash,
		};
		if (n.kind === "bracket") {
			p.path(
				[
					[x - half, y + rise],
					[x - half, y - rise],
					[x + half, y - rise],
					[x + half, y + rise],
				],
				pen,
			);
		} else {
			if (n.kind === "callout" || n.kind === "leader") {
				const end = local(b, n.target);
				const dx = end[0] - x,
					dy = end[1] - y;
				const r = Math.max(Math.abs(dx) / half, Math.abs(dy) / rise);
				if (r <= 1)
					throw new RangeError("注釈の指す先を枠の外に置いてください");
				p.path([[x + dx / r, y + dy / r], end], pen);
				p.ellipse(box(...end, em * 0.2, em * 0.2), { fill: pen.stroke });
			}
			if (n.kind !== "leader")
				p.rect(
					a,
					{
						...pen,
						fill: n.fill ?? (n.kind === "callout" ? paper : undefined),
					},
					em * 0.25,
				);
		}
		if (n.label)
			p.text(
				n.label,
				box(x, y, a.w * 0.94, a.h * 0.92),
				n.size ?? em * 0.78,
				n,
			);
	}
}
function place(p: Paper, d: Diagram, outer: Box, base: number, root = false) {
	checkStyle(d);
	const em = d.size ?? Math.min(base, outer.w / 13, outer.h / 5);
	const pad = d.padding ?? (root ? base * 1.05 : 0);
	const gap = d.gap ?? em * 0.72;
	within("padding", pad, 0, 1e9);
	within("gap", gap, 0, 1e9);
	let b = box(outer.x, outer.y, outer.w - 2 * pad, outer.h - 2 * pad);
	if (d.title) {
		const left = b.x - b.w / 2,
			top = b.y + b.h / 2;
		const t = root ? em * 1.32 : em * 1.1;
		p.rect(
			box(left + t * 0.06, top - t * 0.59, t * 0.12, t * 0.96),
			{ fill: color(0) },
			t * 0.04,
		);
		p.text(
			d.title,
			box(b.x + t * 0.22, top - t * 0.59, b.w - t * 0.44, t * 1.18),
			t,
			{ align: "left", ink },
		);
		p.path(
			[
				[left, top - t * 1.55],
				[left + b.w, top - t * 1.55],
			],
			{ stroke: rule, line: t * 0.025 },
		);
		b = box(b.x, b.y - t, b.w, b.h - 2 * t);
	}
	if (b.w <= 0 || b.h <= 0) {
		p.issue(d.title ?? d.kind, "余白を引くと図が収まりません");
		return;
	}
	switch (d.kind) {
		case "row":
		case "column": {
			listed("items", d.items, 1, 512);
			const row = d.kind === "row";
			const free = (row ? b.w : b.h) - gap * (d.items.length - 1);
			if (free <= 0) {
				p.issue(d.kind, "項目の間隔が広すぎます");
				return;
			}
			const weights = d.items.map((item) => {
				const weight =
					item.weight ??
					(!row &&
					item.kind === "chevrons" &&
					!item.items.some((c) => typeof c !== "string" && c.detail)
						? 0.46
						: 1);
				positive("weight", weight);
				return weight;
			});
			const total = weights.reduce((a, v) => a + v, 0);
			let edge = row ? b.x - b.w / 2 : b.y + b.h / 2;
			d.items.forEach((part, i) => {
				const span = (free * weights[i]!) / total;
				const cell = row
					? box(edge + span / 2, b.y, span, b.h)
					: box(b.x, edge - span / 2, b.w, span);
				place(p, part, cell, em);
				edge += (row ? 1 : -1) * (span + gap);
			});
			break;
		}
		case "gantt":
			gantt(p, b, d, em);
			break;
		case "flow":
			flow(p, b, d, em);
			break;
		case "chevrons":
			chevrons(p, b, d, em);
			break;
		case "triangle":
			triangle(p, b, d, em);
			break;
		case "shape":
			shape(p, b, d, em);
			break;
		case "text":
			p.text(d.label, b, em, { ink: d.ink ?? muted, align: d.align });
			break;
		default:
			throw new RangeError("unknown diagram kind");
	}
	annotations(p, b, d, em);
}

/** Layout only. No date arithmetic, scheduling or evaluation of labels. */
export function diagram(values: Values, seed: number): Plan {
	seeded(seed);
	const { wide = 1.6, high = 0.9 } = values;
	positive("wide", wide);
	positive("high", high);
	const plan: Plan = { wide, high, marks: [], issues: [] };
	const p = new Paper(plan, values.measure);
	place(p, values, box(0, 0, wide, high), Math.min(wide / 32, high / 18), true);
	return plan;
}
