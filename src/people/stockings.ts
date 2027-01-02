/** Stockings of players: from within the shoe up to under the knee, with a picture of their own. */
import {
	bounds,
	type Builder,
	hull,
	lerp,
	mixed,
	type Point,
	reach,
	smooth,
} from "./extras-mesh";
import type { Art } from "./piece";
import type { Foot } from "./shoes-foot";
import type { Choice } from "./wear-kind";

export const stockings: Choice[] = [
	{ name: "none", label: "なし" },
	{ name: "plain", label: "無地" },
	{ name: "topBand", label: "折り返しが別の色" },
	{ name: "rings", label: "上に三本の輪" },
	{ name: "hoops", label: "太い横じま" },
	{ name: "stirrups", label: "あぶみ形（低い切れ込み）" },
	{ name: "highStirrups", label: "あぶみ形（高い切れ込み）" },
];

const SIDES = 14;
const THICK = 0.0042;
/** How much of the way from the ankle to the knee they go. */
export const HIGH = 0.86;

/** One leg's, up to a height above the floor. Trousers that come down over it need no more than that. */
export function stocking(
	mesh: Builder,
	own: Foot,
	top: number,
	/** A boot's top, which hides what is further down. */
	boot: number,
	/** Whether trousers end within it. */
	over = false,
) {
	const { ankle } = own;
	const least = ankle - 0.042;
	const from = Math.max(least, boot - 0.008);
	const rings = Math.max(5, Math.round((top - ankle) / 0.032));
	const heights = [
		least,
		ankle - 0.028,
		ankle - 0.014,
		ankle,
		ankle + 0.018,
		...Array.from({ length: rings }, (_, i) =>
			lerp(ankle + 0.018, top, (i + 1) / rings),
		),
	].filter((y) => y >= from);
	const low = bounds(own.level(ankle + 0.02));
	const foot: Point = [(low.x0 + low.x1) / 2, (low.y0 + low.y1) / 2];
	const around = (k: number): Point => {
		const a = ((k % SIDES) / SIDES) * Math.PI * 2;
		return [Math.cos(a), Math.sin(a)];
	};
	const ring = (y: number, off: number) => {
		const outline = hull(own.level(y));
		const b = bounds(outline);
		// The calf stands behind the ankle: the middle goes over to it little by little.
		const up = smooth(ankle, ankle + 0.06, y);
		const middle: Point = [
			lerp(foot[0], (b.x0 + b.x1) / 2, up),
			lerp(foot[1], (b.y0 + b.y1) / 2, up),
		];
		return Array.from({ length: SIDES + 1 }, (_, k) => {
			const [x, z] = around(k);
			const far = reach(outline, middle, [x, z]) + off;
			return own.world(middle[0] + x * far, middle[1] + z * far, y);
		});
	};
	// Turned over at the top: a little thicker there.
	const thick = (y: number) =>
		THICK +
		0.0016 * smooth(top - 0.05, top - 0.04, y) +
		(over ? 0.006 * smooth(top - 0.07, top - 0.035, y) : 0);
	const rows = heights.map((y) => ring(y, thick(y)));
	rows.push(ring(top - 0.004, -0.0006));
	heights.push(top);
	const whole = lerp(ankle, own.knee, HIGH);
	mesh.loft(rows, {
		// The picture always shows all of it, however much of it is made.
		uv: (i, k) => [
			k / SIDES,
			Math.min(1, Math.max(0, (whole - heights[i]!) / (whole - least))),
		],
		bind: (p, _, k) => {
			const [x] = around(k);
			return own.bind(foot[0] + x * 0.03, p.y);
		},
	});
}

const [WIDE, TALL] = [256, 256];
export function stockingArt(kind: string, colour: string, trim: string): Art {
	return {
		key: `stocking:${kind}:${colour}:${trim}`,
		width: WIDE,
		height: TALL,
		draw: (on) => {
			const band = (from: number, to: number, fill: string) => {
				on.fillStyle = fill;
				on.fillRect(0, from * TALL, WIDE, (to - from) * TALL);
			};
			const line = mixed(colour, "#1d1412", 0.3);
			band(0, 1, colour);
			if (kind === "hoops")
				for (let v = 0.13; v < 1; v += 0.2) band(v, v + 0.1, trim);
			if (kind === "rings")
				for (const v of [0.035, 0.085, 0.135]) band(v, v + 0.027, trim);
			if (kind === "topBand") band(0, 0.145, trim);
			if (kind.endsWith("tirrups")) {
				// Ahead and behind it is cut out, and a strap goes down at either side under the foot.
				const [deep, strap] = kind === "stirrups" ? [0.3, 0.05] : [0.66, 0.026];
				on.fillStyle = trim;
				for (const middle of [0, 0.5, 1]) {
					const half = 0.25 - strap;
					on.beginPath();
					on.moveTo((middle - half) * WIDE, TALL);
					on.bezierCurveTo(
						(middle - half) * WIDE,
						(1 - deep * 1.05) * TALL,
						(middle - half * 0.55) * WIDE,
						(1 - deep) * TALL,
						middle * WIDE,
						(1 - deep) * TALL,
					);
					on.bezierCurveTo(
						(middle + half * 0.55) * WIDE,
						(1 - deep) * TALL,
						(middle + half) * WIDE,
						(1 - deep * 1.05) * TALL,
						(middle + half) * WIDE,
						TALL,
					);
					on.closePath();
					on.fill();
					on.strokeStyle = line;
					on.lineWidth = 2;
					on.stroke();
				}
			}
			// Where it is turned over, and its folds over the shoe.
			band(0.145, 0.152, line);
			on.strokeStyle = mixed(colour, "#1d1412", 0.16);
			on.lineWidth = 3;
			for (const [u, v] of [
				[0.05, 0.83],
				[0.4, 0.8],
				[0.68, 0.84],
			] as const) {
				on.beginPath();
				on.moveTo(u * WIDE, v * TALL);
				on.quadraticCurveTo(
					(u + 0.12) * WIDE,
					(v + 0.03) * TALL,
					(u + 0.24) * WIDE,
					(v - 0.005) * TALL,
				);
				on.stroke();
			}
		},
	};
}
