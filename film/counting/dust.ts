/** 砂の板に、指で書く数と記号。線をなぞった分だけ、砂がへこむ。 */
import * as T from "three";
import { dustboard } from "../../src/things/dustboard";
import { built, chances, clamp, drawn, released } from "./kit";

type P = readonly [number, number];
/** 一筆の点。字の箱は、幅 `wide`、高さ 1、左下が原点。 */
type Sign = { wide: number; strokes: readonly (readonly P[])[] };
const arc = (
	[x, y]: P,
	[rx, ry]: P,
	from: number,
	to: number,
	many = 18,
): P[] =>
	Array.from({ length: many + 1 }, (_, i) => {
		const a = ((from + ((to - from) * i) / many) * Math.PI) / 180;
		return [x + rx * Math.cos(a), y + ry * Math.sin(a)] as const;
	});
const dot = (x: number, y: number): P[] =>
	arc([x, y], [0.022, 0.022], 0, 300, 6);
const signs: Record<string, Sign> = {
	"0": { wide: 0.62, strokes: [arc([0.31, 0.5], [0.27, 0.46], 100, 455, 30)] },
	"1": {
		wide: 0.3,
		strokes: [
			[
				[0.15, 0.96],
				[0.15, 0.04],
			],
		],
	},
	"2": {
		wide: 0.6,
		strokes: [
			[
				...arc([0.29, 0.7], [0.24, 0.26], 165, -35),
				[0.3, 0.3],
				[0.05, 0.05],
				[0.56, 0.05],
			],
		],
	},
	"3": {
		wide: 0.58,
		strokes: [
			[
				...arc([0.26, 0.74], [0.22, 0.22], 150, -80),
				...arc([0.26, 0.28], [0.26, 0.25], 80, -150),
			],
		],
	},
	"4": {
		wide: 0.64,
		strokes: [
			[
				[0.4, 0.96],
				[0.05, 0.34],
				[0.6, 0.34],
			],
			[
				[0.44, 0.6],
				[0.44, 0.03],
			],
		],
	},
	"5": {
		wide: 0.6,
		strokes: [
			[
				[0.12, 0.94],
				[0.1, 0.55],
				...arc([0.27, 0.32], [0.27, 0.29], 110, -150),
			],
			[
				[0.12, 0.94],
				[0.52, 0.94],
			],
		],
	},
	"6": {
		wide: 0.6,
		strokes: [
			[
				[0.44, 0.95],
				[0.2, 0.68],
				[0.07, 0.4],
				...arc([0.3, 0.29], [0.24, 0.25], 165, 510, 26),
			],
		],
	},
	"7": {
		wide: 0.58,
		strokes: [
			[
				[0.05, 0.94],
				[0.54, 0.94],
				[0.36, 0.5],
				[0.24, 0.03],
			],
		],
	},
	"8": {
		wide: 0.6,
		strokes: [
			[
				...arc([0.3, 0.74], [0.21, 0.21], 60, 270, 14),
				...arc([0.3, 0.28], [0.25, 0.25], 90, -270, 24),
				...arc([0.3, 0.74], [0.21, 0.21], -90, 60, 12),
			],
		],
	},
	"9": {
		wide: 0.6,
		strokes: [
			[
				...arc([0.29, 0.7], [0.23, 0.25], 20, 380, 26),
				[0.5, 0.45],
				[0.4, 0.03],
			],
		],
	},
	"÷": {
		wide: 0.66,
		strokes: [
			[
				[0.06, 0.5],
				[0.6, 0.5],
			],
			dot(0.33, 0.76),
			dot(0.33, 0.24),
		],
	},
	"×": {
		wide: 0.56,
		strokes: [
			[
				[0.08, 0.74],
				[0.5, 0.26],
			],
			[
				[0.5, 0.74],
				[0.08, 0.26],
			],
		],
	},
	"=": {
		wide: 0.62,
		strokes: [
			[
				[0.06, 0.62],
				[0.56, 0.62],
			],
			[
				[0.06, 0.38],
				[0.56, 0.38],
			],
		],
	},
	" ": { wide: 0.45, strokes: [] },
};
const GAP = 0.16;
/** 指を上げて次へ動く速さは、書く速さの何倍か。 */
const LIFTED = 1.8;
/** 書く物。`at` は板のまんなかから見た左下で、+x が右、+y が奥。`size` は字の高さ。 */
export type Line = { text: string; at: P; size: number };
export type Traced = {
	/** 0〜1 のうちの、どこからどこまでで書くか。 */
	from: number;
	to: number;
	points: readonly P[];
};
/** 書く順に並べた線と、それぞれを書く時。指が上がっている間も、時は進む。 */
export function traced(lines: readonly Line[]): Traced[] {
	const all: { points: P[]; long: number; lift: number }[] = [];
	let last: P | undefined;
	for (const { text, at, size } of lines) {
		let x = at[0];
		for (const letter of text) {
			const sign = signs[letter];
			if (!sign) throw new Error(`砂に書く字がありません ${letter}`);
			for (const stroke of sign.strokes) {
				const points = stroke.map(([a, b]): P => [
					x + a * size,
					at[1] + b * size,
				]);
				const long = points
					.slice(1)
					.reduce(
						(sum, [a, b], i) =>
							sum + Math.hypot(a - points[i]![0], b - points[i]![1]),
						0,
					);
				const first = points[0]!;
				const lift = last
					? Math.hypot(first[0] - last[0], first[1] - last[1]) / LIFTED
					: 0;
				all.push({ points, long, lift });
				last = points.at(-1);
			}
			x += (sign.wide + GAP) * size;
		}
	}
	const whole = all.reduce((sum, { long, lift }) => sum + long + lift, 0) || 1;
	let done = 0;
	return all.map(({ points, long, lift }) => {
		const from = (done += lift) / whole;
		return { points, from, to: (done += long) / whole };
	});
}
/** 書いた長さが `by`（0〜1）の時の、指先の場所。`down` は、砂に触れているか。 */
export function tipAt(all: readonly Traced[], by: number) {
	const now = clamp(by);
	const nth = all.findIndex(({ to }) => now <= to);
	const own = all[nth < 0 ? all.length - 1 : nth];
	if (!own) return { at: [0, 0] as P, down: false };
	if (now >= own.from)
		return {
			at: along(
				own.points,
				clamp((now - own.from) / (own.to - own.from || 1)),
			).at(-1)!,
			down: now < own.to,
		};
	const before = all[nth - 1];
	const [a, b] = [before?.points.at(-1) ?? own.points[0]!, own.points[0]!];
	const start = before?.to ?? 0;
	const t = clamp((now - start) / (own.from - start || 1));
	return {
		at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as P,
		down: false,
	};
}
/** 線の、始めから `share` までの点。 */
export function along(points: readonly P[], share: number): P[] {
	const far = points
		.slice(1)
		.map(([x, y], i) => Math.hypot(x - points[i]![0], y - points[i]![1]));
	let left = far.reduce((a, b) => a + b, 0) * share;
	const out: P[] = [points[0]!];
	for (const [i, long] of far.entries()) {
		if (left <= 0) break;
		const t = long ? Math.min(1, left / long) : 1;
		const [a, b] = [points[i]!, points[i + 1]!];
		out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
		left -= long;
	}
	return out;
}

/** 指でなぞった溝の幅。 */
const FINGER = 0.011;
const DOTS = 2000;
/** 板の足もとのまんなかが原点。書く人は手前（+z）にいて、奥が -z。 */
export function dustTable(look: Parameters<typeof dustboard>[0] = {}) {
	const made = dustboard(look);
	const sand = made.spots!.sand!;
	const root = built(made);
	const [wide, deep] = [sand.wide + 0.05, sand.deep + 0.05];
	const [w, h] = [1536, Math.round((1536 * deep) / wide)];
	const dots = w / wide;
	const roll = chances(77, DOTS * 4);
	const at = ([x, y]: P): P => [(x + wide / 2) * dots, (deep / 2 - y) * dots];
	/** 高さの絵。128 が平らで、暗いほど深い。 */
	const relief = drawn(w, h, () => {});
	relief.map.colorSpace = T.NoColorSpace;
	const colour = drawn(w, h, () => {});
	const face = new T.Mesh(
		new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2),
		new T.MeshStandardMaterial({
			map: colour.map,
			bumpMap: relief.map,
			bumpScale: 14,
			roughness: 0.97,
			polygonOffset: true,
			polygonOffsetFactor: -2,
		}),
	);
	face.position.set(sand.at[0], sand.at[1] + 0.0004, sand.at[2]);
	face.receiveShadow = true;
	face.name = "written";
	root.add(face);
	const path = (pen: CanvasRenderingContext2D, points: readonly P[]) => {
		pen.beginPath();
		for (const [i, p] of points.entries())
			pen[i ? "lineTo" : "moveTo"](...at(p));
		pen.stroke();
	};
	let all: Traced[] = [];
	let known = "";
	/** `by` は、`lines` ぜんぶの何割まで書いたか。返すのは、指先の場所（`root` から見た所）。 */
	const set = (lines: readonly Line[], by = 1) => {
		const now = JSON.stringify([lines, by]);
		if (now !== known) {
			known = now;
			all = traced(lines);
			const shown = all.flatMap(({ points, from, to }) =>
				by <= from
					? []
					: [along(points, clamp((by - from) / (to - from || 1)))],
			);
			relief.again((pen) => {
				pen.fillStyle = "rgb(128,128,128)";
				pen.fillRect(0, 0, w, h);
				// ならした跡と、砂のつぶ。
				for (let i = 0; i < DOTS; i++) {
					const [a, b, c, d] = roll.slice(i * 4, i * 4 + 4) as [
						number,
						number,
						number,
						number,
					];
					pen.fillStyle =
						c > 0.5 ? "rgba(150,150,150,.1)" : "rgba(106,106,106,.1)";
					pen.beginPath();
					pen.ellipse(
						a * w,
						b * h,
						8 + 60 * d,
						2 + 5 * c,
						0.12 * (d - 0.5),
						0,
						7,
					);
					pen.fill();
				}
				pen.lineCap = pen.lineJoin = "round";
				// 外のもり上がり、溝の順。
				for (const [share, tone, soft] of [
					[2.1, "rgba(190,190,190,.75)", 5],
					[1.15, "rgba(80,80,80,.9)", 5],
					[0.72, "rgba(34,34,34,1)", 4],
				] as const) {
					pen.filter = `blur(${soft}px)`;
					pen.strokeStyle = tone;
					pen.lineWidth = FINGER * share * dots;
					for (const points of shown) path(pen, points);
				}
				pen.filter = "none";
			});
			colour.again((pen) => {
				pen.fillStyle = "#c2a67c";
				pen.fillRect(0, 0, w, h);
				for (let i = 0; i < DOTS; i++) {
					const [a, b, c] = roll.slice(i * 4, i * 4 + 3) as [
						number,
						number,
						number,
					];
					pen.fillStyle =
						c > 0.5 ? "rgba(226,204,164,.35)" : "rgba(120,94,62,.3)";
					pen.fillRect(a * w, b * h, 2 + 2 * c, 2 + 2 * c);
				}
				pen.lineCap = pen.lineJoin = "round";
				for (const [share, tone, soft] of [
					[2, "rgba(222,200,160,.55)", 5],
					[1, "rgba(112,84,54,.62)", 4],
				] as const) {
					pen.filter = `blur(${soft}px)`;
					pen.strokeStyle = tone;
					pen.lineWidth = FINGER * share * dots;
					for (const points of shown) path(pen, points);
				}
				pen.filter = "none";
			});
		}
		const { at: tip, down } = tipAt(all, by);
		return {
			at: [
				face.position.x + tip[0],
				face.position.y - (down ? 0.004 : -0.012),
				face.position.z - tip[1],
			] as [number, number, number],
			down,
		};
	};
	// 何も書いていない、ならした砂から始まる。
	set([], 0);
	return {
		root,
		/** 砂の面。指先は、この高さに触れる。 */
		face: { at: face.position.toArray(), wide: sand.wide, deep: sand.deep },
		set,
		dispose: () => released(root),
	};
}
