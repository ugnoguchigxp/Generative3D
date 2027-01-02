/** The balls and the bat of ./ballgames.ts: shapes made from a few numbers, drawn only as long as somebody plays with them. */
import { type Group, Matrix4, type Object3D, Vector3 } from "three";
import type { Mesh as Shape } from "../algorithms/mesh";
import { celled, SHADE } from "../props/cel";
import { BALLS, BAT, type Played } from "./ballgames";

type Rgb = [number, number, number];
const WHITE: Rgb = [0.94, 0.92, 0.88];
const DARK: Rgb = [0.16, 0.16, 0.19];
const SEAM: Rgb = [0.74, 0.16, 0.15];
const HIDE: Rgb = [0.55, 0.33, 0.18];
const ASH: Rgb = [0.8, 0.61, 0.37];

/** Rings of corners, each so many round and the first and the last one point, as a shape; each corner has its colour. */
function ringed(
	rings: readonly { high: number; wide: number; slope: number }[],
	round: number,
	colour: (at: Vector3) => Rgb,
): Shape {
	const corners = rings.length * (round + 1);
	const [position, normal, painted] = [0, 1, 2].map(
		() => new Float32Array(corners * 3),
	) as [
		Float32Array<ArrayBuffer>,
		Float32Array<ArrayBuffer>,
		Float32Array<ArrayBuffer>,
	];
	const index: number[] = [];
	for (const [i, { high, wide, slope }] of rings.entries())
		for (let k = 0; k <= round; k++) {
			const turn = (k / round) * 2 * Math.PI;
			const [x, z] = [Math.cos(turn), Math.sin(turn)];
			const v = i * (round + 1) + k;
			const at = new Vector3(x * wide, high, z * wide);
			at.toArray(position, v * 3);
			new Vector3(x, slope, z).normalize().toArray(normal, v * 3);
			painted.set(colour(at), v * 3);
			if (!i || !k) continue;
			const [a, b] = [v - round - 1, v];
			index.push(a - 1, b - 1, a, a, b - 1, b);
		}
	return {
		position,
		normal,
		index: Uint32Array.from(index),
		extra: {
			much: { data: new Float32Array(corners), size: 1 },
			painted: { data: painted, size: 3 },
		},
	};
}
const ball = (wide: number, colour: (way: Vector3) => Rgb) => {
	const [rings, r] = [26, wide / 2];
	return ringed(
		Array.from({ length: rings + 1 }, (_, i) => {
			const up = (i / rings) * Math.PI;
			const [s, c] = [Math.max(1e-4, Math.sin(up)), -Math.cos(up)];
			return { high: r * c, wide: r * s, slope: c / s };
		}),
		40,
		(at) => colour(at.clone().normalize()),
	);
};

/** The twelve middles of the dark pieces of a football: the corners of a body of twenty faces. */
const middles = [1, -1].flatMap((a) =>
	[1.618, -1.618].flatMap((b) => [
		new Vector3(0, a, b).normalize(),
		new Vector3(a, b, 0).normalize(),
		new Vector3(b, 0, a).normalize(),
	]),
);
const shapes = {
	/** Two seams that go round it as on a tennis ball, near enough. */
	baseball: () =>
		ball(BALLS.baseball, ({ x, y, z }) =>
			Math.abs(0.44 * (x * x - z * z) - 0.5 * y) < 0.05 ? SEAM : WHITE,
		),
	football: () =>
		ball(BALLS.football, (way) =>
			middles.some((it) => it.dot(way) > 0.935) ? DARK : WHITE,
		),
	/** Of brown leather, sewn of strips: before 1960 or so. */
	oldFootball: () =>
		ball(BALLS.football, ({ x, y, z }) => {
			const most = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
			const along = Math.abs(x) === most ? y : Math.abs(y) === most ? z : x;
			const seam = Math.abs(((along / most + 1) * 1.5) % 1) < 0.14;
			const much = seam ? 0.62 : 1;
			return HIDE.map((it) => it * much) as Rgb;
		}),
	bat: () => {
		const outline = [
			[0, 0.001],
			[0, 0.02],
			[0.008, 0.025],
			[0.018, 0.021],
			[0.03, BAT.grip],
			[0.28, 0.0135],
			[0.42, 0.0185],
			[0.56, 0.028],
			[0.66, 0.033],
			[0.8, 0.033],
			[0.84, 0.029],
			[BAT.long, 0.018],
			[BAT.long, 0.001],
		] as const;
		return ringed(
			outline.map(([high, wide], i) => {
				const [a, b] = [
					outline[i - 1] ?? outline[i]!,
					outline[i + 1] ?? outline[i]!,
				];
				const slope = (a[1] - b[1]) / Math.max(1e-3, b[0] - a[0]);
				return { high, wide, slope: Math.max(-9, Math.min(9, slope)) };
			}),
			14,
			() => ASH,
		);
	},
};
export type BallgameThing = keyof typeof shapes;
/** The shape of one of them: a ball about its middle, and a bat from its end up. */
export const ballgameShape = (name: BallgameThing) => shapes[name]();

const ONE = new Vector3(1, 1, 1);
/** Draws them within somebody's own group; what has not been played with is not made. */
export function equipped(group: Group, old: boolean) {
	const made = new Map<BallgameThing, Object3D>();
	const of = (name: BallgameThing) => {
		const known = made.get(name);
		if (known) return known;
		const paint = { from: WHITE, to: WHITE, shade: SHADE };
		const { object } = celled([[ballgameShape(name), paint]]);
		object.name = name;
		group.add(object);
		made.set(name, object);
		return object;
	};
	return (now?: Played) => {
		for (const it of made.values()) it.visible = false;
		if (!now) return;
		if (now.bat) {
			const bat = of("bat");
			bat.visible = true;
			bat.matrix.copy(now.bat);
			bat.matrixWorldNeedsUpdate = true;
		}
		if (!now.ball) return;
		const small = now.wide < 0.1;
		const it = of(small ? "baseball" : old ? "oldFootball" : "football");
		it.visible = true;
		it.matrix.copy(new Matrix4().compose(now.ball.at, now.ball.turn, ONE));
		it.matrixWorldNeedsUpdate = true;
	};
}
