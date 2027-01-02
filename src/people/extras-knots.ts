/**
 * What is tied round a collar in a knot, beside ./extras-neck.ts: a knot is round and tucked in between the
 * points of the collar, a tie falls from it with a dimple, and linen lies in folds.
 */
import { Vector3 } from "three";
import { clothArt } from "./extras-art";
import { builder, lerp, type Point, smooth } from "./extras-mesh";
import { collar, type Neckline } from "./extras-neck";

type Mesh = ReturnType<typeof builder>;
/** Where a row across the front is: its middle, half its width, how far it stands off, and how far its bulge comes out. */
type Row = { x?: number; y: number; wide: number; off: number; out: number };

/** Rows with a body, one under the other: `front` says how far out each place across is, of the bulge. */
function draped(
	mesh: Mesh,
	line: Neckline,
	rows: Row[],
	front: (across: number, i: number) => number,
	{ columns, thick, uv }: { columns: number; thick: number; uv: Point[] },
) {
	/** What it lies on: under the edges it may be tucked in, but not under the middle. */
	let depth = rows.map(({ x = 0, y, wide }) =>
		Math.max(...[-0.45, 0, 0.45].map((f) => line.front(x + f * wide, y))),
	);
	for (let pass = 0; pass < 3; pass++)
		depth = depth.map((z, i) =>
			Math.max(z, ((depth[i - 1] ?? z) + (depth[i + 1] ?? z)) / 2),
		);
	const across = Array.from(
		{ length: columns },
		(_, k) => (2 * k) / (columns - 1) - 1,
	);
	mesh.loft(
		rows.map(({ x = 0, y, wide, off, out }, i) => [
			...across.map(
				(f) =>
					new Vector3(x + f * wide, y, depth[i]! + off + out * front(f, i)),
			),
			...[0.9, -0.9].map(
				(f) => new Vector3(x + f * wide, y, depth[i]! + off - thick),
			),
		]),
		{
			closed: true,
			uv: (i, k) => [
				0.5 + 0.45 * (across[k] ?? (k === columns ? 1 : -1)),
				lerp(uv[0]![1], uv[1]![1], i / (rows.length - 1)),
			],
			bind: (p) => line.bind(p),
			line: 0.8,
		},
	);
}
/** The front of a rod: whole in the middle, nothing at its sides. */
const round = (f: number) => Math.sqrt(Math.max(0, 1 - f * f));

export function necktie(
	line: Neckline,
	colour: string,
	second: string,
	striped: boolean,
) {
	const mesh = builder();
	const top = line.neck.y + collar;
	const end = line.hips.y + 0.055;
	// The blade first: it begins under the knot, gathered into a dimple that is gone a hand further down.
	const from = top - 0.036;
	draped(
		mesh,
		line,
		Array.from({ length: 18 }, (_, i): Row => {
			const f = i / 17;
			return {
				y: lerp(from, end, f),
				wide:
					i === 17
						? 0.001
						: i === 16
							? 0.024
							: lerp(0.0095, 0.036, Math.min(1, (f / 0.62) ** 0.85)),
				off: lerp(0.0045, 0.0035, f),
				out: lerp(0.0042, 0.0012, smooth(0, 0.35, f)),
			};
		}),
		(f, i) =>
			round(f) - 1.15 * (1 - smooth(0, 6, i)) * Math.exp(-((f / 0.3) ** 2)),
		{
			columns: 9,
			thick: 0.003,
			uv: [
				[0, 0.12],
				[0, 0.98],
			],
		},
	);
	// (Tied with one turn, a knot leans a little to one side.)
	draped(
		mesh,
		line,
		[
			{ y: top + 0.004, wide: 0.0085, off: 0.001, out: 0.001 },
			{ y: top + 0.001, wide: 0.0135, off: 0.003, out: 0.005 },
			{ x: 0.0006, y: top - 0.01, wide: 0.0158, off: 0.0045, out: 0.0085 },
			{ x: 0.0009, y: top - 0.023, wide: 0.0143, off: 0.005, out: 0.0088 },
			{ x: 0.0005, y: top - 0.036, wide: 0.011, off: 0.005, out: 0.0072 },
			{ y: top - 0.0405, wide: 0.0088, off: 0.004, out: 0.0045 },
			{ y: top - 0.0415, wide: 0.007, off: 0.002, out: 0.001 },
		],
		round,
		{
			columns: 9,
			thick: 0.006,
			uv: [
				[0, 0.02],
				[0, 0.11],
			],
		},
	);
	return mesh.piece(
		"tie",
		clothArt(colour, second, striped ? "stripes" : "plain"),
	);
}

/** White linen wound round the neck, tied in front, its two ends falling in folds: what men wore before there were ties. */
export function cravat(line: Neckline, colour: string, shade: string) {
	const mesh = builder();
	const { axis } = line;
	const top = line.neck.y + collar;
	const how = {
		uv: (): Point => [0.5, 0.5],
		bind: (p: Vector3) => line.bind(p),
		line: 0.7,
	};
	// Three turns of it, one over the other, each a little askew.
	for (const [up, fat, lean, sag] of [
		[0.021, 0.0085, 0.002, 0.004],
		[0.0095, 0.009, -0.003, 0.007],
		[-0.0025, 0.0085, 0.002, 0.011],
	] as const) {
		const count = 17;
		mesh.loft(
			Array.from({ length: count }, (_, i) => {
				const angle = lerp(-1.95, 1.95, i / (count - 1));
				const ahead = Math.max(0, Math.cos(angle));
				const y = top + up - sag * ahead ** 2 + lean * Math.sin(angle);
				const near = Math.min(0.1, line.round(angle, y));
				// (Before the throat the front says better where the skin is.)
				const r =
					Math.max(
						near,
						ahead > 0.5 ? line.front(Math.sin(angle) * near, y) - axis : 0,
					) + 0.001;
				return Array.from({ length: 8 }, (_, k) => {
					const a = (k / 8) * Math.PI * 2;
					const far = r + 0.0052 * (0.6 + Math.cos(a));
					return new Vector3(
						Math.sin(angle) * far,
						y + Math.sin(a) * fat,
						axis + Math.cos(angle) * far,
					);
				});
			}),
			{ ...how, closed: true },
		);
	}
	const knot = top - 0.017;
	// (The one that lies under is seen beside the other, and a little below it.)
	for (const [aside, long, off] of [
		[0.013, 0.2, 0.004],
		[-0.009, 0.172, 0.0085],
	] as const)
		draped(
			mesh,
			line,
			Array.from({ length: 11 }, (_, i): Row => {
				const f = i / 10;
				return {
					x: aside * f,
					y: knot - 0.004 - long * f,
					wide: lerp(0.0095, 0.037, f ** 0.75),
					off: off + 0.004 * (1 - f),
					out: lerp(0.003, 0.0055, f),
				};
			}),
			(f) => round(f) * (0.55 + 0.45 * Math.cos(f * 11 + aside * 90)),
			{
				columns: 17,
				thick: 0.002,
				uv: [
					[0, 0.1],
					[0, 0.95],
				],
			},
		);
	const z = line.front(0, knot) + 0.007;
	mesh.ball(
		new Vector3(0, knot, z),
		[
			new Vector3(0.0125, 0, 0),
			new Vector3(0, 0.0115, 0),
			new Vector3(0, 0, 0.0085),
		],
		7,
		10,
		how,
	);
	return mesh.piece("cravat", clothArt(colour, shade, "plain"));
}
