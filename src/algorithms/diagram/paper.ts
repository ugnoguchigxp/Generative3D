import { positive, within } from "../limits";
import type { Box, Caption, Plan, Point, Style } from "./types";

export const ink = "#20384a",
	muted = "#51697b",
	rule = "#d2dfe2",
	paper = "#ffffff";
export const colors = ["#306b73", "#3e6082", "#916239", "#725c7c", "#426d59"];
export const color = (i: number) => colors[i % colors.length]!;
export const box = (x: number, y: number, w: number, h: number): Box => ({
	x,
	y,
	w,
	h,
});
export const caption = (it: Caption) =>
	typeof it === "string" ? { label: it } : it;
export function local(b: Box, [x, y]: Point): Point {
	within("x", x, 0, 1);
	within("y", y, 0, 1);
	return [b.x + (x - 0.5) * b.w, b.y + (y - 0.5) * b.h];
}
export function checkStyle(s: Style) {
	if (s.size !== undefined) positive("size", s.size);
	if (s.line !== undefined) positive("line", s.line);
	for (const length of s.dash ?? []) positive("dash", length);
}
export const paint = ({ fill, stroke, line, dash }: Style) => ({
	fill,
	stroke,
	line,
	dash,
});

const letters = new Intl.Segmenter("ja", { granularity: "grapheme" });
const words = new Intl.Segmenter("ja", { granularity: "word" });
const end = /[「『（【〈《(]$/u;
const start =
	/^[、。，．・：；？！?!…ー」』）】〉》)ぁぃぅぇぉっゃゅょァィゥェォッャュョ々]/u;
const joining = (a: string, b: string) =>
	end.test(a) ||
	start.test(b) ||
	(/[a-z0-9]$/i.test(a) && /^[a-z0-9%]/i.test(b));

/** A conservative fallback when no typeface is available. */
function estimate(s: string, size: number) {
	let width = 0;
	for (const { segment } of letters.segment(s))
		width += /^[ -~]$/.test(segment) ? 0.63 : 1;
	return width * size;
}
export class Paper {
	constructor(
		readonly plan: Plan,
		readonly measure = estimate,
	) {}
	issue(where: string, reason: string) {
		this.plan.issues.push({ where, reason });
	}
	rect(b: Box, s: Style, radius = 0) {
		this.plan.marks.push({ ...paint(s), kind: "rect", box: b, radius });
	}
	ellipse(b: Box, s: Style) {
		this.plan.marks.push({ ...paint(s), kind: "ellipse", box: b });
	}
	path(points: readonly Point[], s: Style, closed = false) {
		this.plan.marks.push({ ...paint(s), kind: "path", points, closed });
	}
	width(s: string, size: number) {
		const w = this.measure(s, size);
		within("text width", w, 0, 1e9);
		return w;
	}
	wrap(s: string, size: number, w: number, units = words) {
		const rows: string[] = [];
		for (const row of s.split(/\r?\n/u)) {
			if (this.width(row, size) <= w) {
				rows.push(row);
				continue;
			}
			let part = "",
				line = "";
			const put = () => {
				if (line && this.width(line + part, size) > w) {
					rows.push(line.trimEnd());
					line = "";
				}
				line += part;
				part = "";
			};
			for (const { segment } of units.segment(row)) {
				if (part && !joining(part, segment)) put();
				part += segment;
			}
			put();
			rows.push(line);
		}
		return rows;
	}
	/** Keep text at the requested size if possible, otherwise try modest
	 * reductions. A failed placement always gives the caller the original text. */
	text(s: string, b: Box, size: number, style: Style = {}, where = s) {
		if (!s) return;
		const align = style.align ?? "center";
		for (const k of [1, 0.9, 0.8, 0.7]) {
			const em = size * k;
			if (b.h < em * 1.08 || b.w <= 0) continue;
			const fits = (rows: string[]) =>
				(rows.length - 1) * em * 1.28 + em * 1.08 <= b.h &&
				rows.every((r) => this.width(r, em) <= b.w);
			let rows = this.wrap(s, em, b.w, words);
			if (!fits(rows)) {
				rows = this.wrap(s, em, b.w, letters);
				if (!fits(rows)) continue;
			}
			const x =
				b.x + (align === "left" ? -b.w / 2 : align === "right" ? b.w / 2 : 0);
			let width = 0;
			rows.forEach((value, i) => {
				const advance = this.width(value, em);
				width = Math.max(width, advance);
				this.plan.marks.push({
					kind: "text",
					value,
					size: em,
					align,
					ink: style.ink ?? ink,
					width: advance,
					at: [x, b.y + ((rows.length - 1) / 2 - i) * em * 1.28],
				});
			});
			const shift =
				align === "left" ? width / 2 : align === "right" ? -width / 2 : 0;
			return box(
				x + shift,
				b.y,
				width,
				(rows.length - 1) * em * 1.28 + em * 1.08,
			);
		}
		this.issue(where, "文字を置く幅か高さが不足しています「" + s + "」");
	}
}
