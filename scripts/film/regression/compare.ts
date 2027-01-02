import type { Choice, Rules } from "./cases";
import type { Scene } from "./clocks";
import { z } from "zod";

export type Result = "ok" | "review" | "invalid" | "failed";
export type Issue = {
	result: Exclude<Result, "ok">;
	reason: string;
	n?: number;
};
export function outcome(issues: Issue[]): Result {
	return (
		(["failed", "invalid", "review"] as const).find((result) =>
			issues.some((i) => i.result === result),
		) ?? "ok"
	);
}
export function opaque(rgba: Uint8Array, w: number, h: number) {
	if (rgba.length !== w * h * 4) throw Error("コマの寸法が不正");
	for (let i = 3; i < rgba.length; i += 4)
		if (rgba[i] !== 255) throw Error("透明画素");
}
function ring(
	data: Uint8Array,
	width: number,
	a: Choice["annuli"][number],
	rules: Rules,
) {
	const [cx, cy] = a.center,
		range = a.outer + 3;
	const size = Array<number>(9).fill(0),
		dark = Array<number>(9).fill(0);
	for (let y = -range; y <= range; y++)
		for (let x = -range; x <= range; x++) {
			const r2 = x * x + y * y;
			if (r2 < a.inner ** 2 || r2 > range ** 2) continue;
			const i = ((y + cy) * width + x + cx) * 4;
			const arc =
				r2 > a.outer ** 2
					? 8
					: Math.floor(((Math.atan2(y, x) * 4) / Math.PI + 8) % 8);
			size[arc]!++;
			if (
				data[i]! * 0.21 + data[i + 1]! * 0.72 + data[i + 2]! * 0.07 <
				rules.dark
			)
				dark[arc]!++;
		}
	const arcs = dark.map((v, i) => v / size[i]!);
	const outside = arcs.pop()!;
	const seen = arcs.every((v) => v <= rules.off)
		? false
		: arcs.every((v) => v >= rules.low && v <= rules.high) &&
			  outside <= rules.outside
			? true
			: null;
	return { seen, arcs, outside };
}
export function observe(
	scene: Scene,
	n: number,
	data: Uint8Array,
	rules: Rules,
) {
	const { spec, first, end } = scene.answer!;
	if (n < first || n >= end) throw Error("区間外 " + n);
	const expected =
		spec.samples[n < scene.points[1]!.n ? 0 : n < scene.points[3]!.n ? 1 : 3]!
			.rings;
	const rings = spec.annuli.map((a) => ring(data, 960, a, rules));
	const [x0, y0, x1, y1] = spec.captionRect;
	let bright = 0;
	for (let y = y0; y < y1; y++)
		for (let x = x0; x < x1; x++) {
			const i = (y * 960 + x) * 4;
			if (Math.min(data[i]!, data[i + 1]!, data[i + 2]!) > rules.bright)
				bright++;
		}
	const caption =
		bright <= rules.noCaption ? false : bright >= rules.caption ? true : null;
	const issues: Issue[] = [];
	function check(name: string, seen: boolean | null, want: boolean) {
		if (seen !== want)
			issues.push({
				n,
				reason:
					name +
					" 期待 " +
					(want ? "あり" : "なし") +
					" 観測 " +
					(seen === null ? "不明" : seen ? "あり" : "なし"),
				result: seen === null ? "review" : "failed",
			});
	}
	rings.forEach((r, i) => check(spec.annuli[i]!.id, r.seen, expected[i]!));
	check("字幕", caption, expected[0]);
	return { n, expected, rings, bright, caption, issues };
}
const pos = z.object({ x: z.number(), y: z.number(), depth: z.number() });
const train = z.object({
	measured: z.object({
		camera: z.tuple([z.number(), z.number(), z.number()]),
		passenger: z.object({ head: pos, left: pos, right: pos }),
	}),
});
export function inspect(
	n: number,
	state: Record<string, unknown>,
	point: Scene["points"][number],
	carriage: boolean,
) {
	const issues: Issue[] = [];
	if (carriage && !train.safeParse(state).success)
		issues.push({
			n,
			reason: "車内のカメラまたは顔の投影を取得できません",
			result: "invalid",
		});
	for (const [key, value] of Object.entries(point.expected ?? {})) {
		const got = state[key];
		if (value !== got)
			issues.push({
				n,
				reason: key + " 期待 " + value + " 観測 " + got,
				result: got == null ? "invalid" : "failed",
			});
	}
	return issues;
}
export function difference(
	a: Uint8Array,
	b: Uint8Array,
	w: number,
	h: number,
	rules: Rules,
	spec?: Choice,
) {
	if (a.length !== w * h * 4 || b.length !== a.length) throw Error("比較寸法");
	const cols = Math.ceil(w / 64),
		tiles = new Uint32Array(cols * Math.ceil(h / 64));
	const regions = spec
		? [
				...spec.annuli.map((r) => ({ id: r.id, changed: 0, pixels: 0 })),
				{ id: "caption", changed: 0, pixels: 0 },
			]
		: [];
	let changed = 0,
		maximum = 0;
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4;
			const delta = Math.max(
				Math.abs(a[i]! - b[i]!),
				Math.abs(a[i + 1]! - b[i + 1]!),
				Math.abs(a[i + 2]! - b[i + 2]!),
			);
			if (delta > maximum) maximum = delta;
			const hit = delta > rules.delta;
			if (hit) {
				changed++;
				tiles[(y >> 6) * cols + (x >> 6)]!++;
			}
			if (!spec) continue;
			for (let j = 0; j < 3; j++) {
				const r = spec.annuli[j];
				const c = spec.captionRect;
				if (
					r
						? (x - r.center[0]) ** 2 + (y - r.center[1]) ** 2 <= r.outer ** 2
						: x >= c[0] && x < c[2] && y >= c[1] && y < c[3]
				) {
					const region = regions[j]!;
					region.pixels++;
					if (hit) region.changed++;
				}
			}
		}
	let worst = { x: 0, y: 0, ratio: 0 };
	tiles.forEach((v, i) => {
		const x = (i % cols) * 64,
			y = Math.floor(i / cols) * 64;
		const ratio = v / (Math.min(64, w - x) * Math.min(64, h - y));
		if (ratio > worst.ratio) worst = { x, y, ratio };
	});
	const ratio = changed / (w * h),
		review =
			ratio > rules.global ||
			worst.ratio > rules.tile ||
			regions.some((r) => r.changed / r.pixels > rules.region);
	return {
		maximum,
		changed,
		ratio,
		worst,
		regions,
		match: review ? "review" : maximum === 0 ? "exact" : "within",
	};
}
export function heat(a: Uint8Array, b: Uint8Array) {
	const out = Buffer.alloc(a.length);
	for (let i = 0; i < a.length; i += 4) {
		const d = Math.max(
			Math.abs(a[i]! - b[i]!),
			Math.abs(a[i + 1]! - b[i + 1]!),
			Math.abs(a[i + 2]! - b[i + 2]!),
		);
		out[i] = Math.min(255, d * 5);
		out[i + 1] = Math.min(255, d);
		out[i + 3] = 255;
	}
	return out;
}
