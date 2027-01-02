/** Draws a game of go on its table: ./plan.ts says what may be asked of it. */
import { BufferAttribute, type BufferGeometry, Group, type Mesh } from "three";
import {
	block,
	type Mesh as Shape,
	meshOf,
	type Row,
	type Solid,
	solid,
	spun,
} from "../../algorithms/solid";
import { mended, understood } from "../../algorithms/values";
import type { V } from "../../algorithms/vector";
import type { PropDrawn } from "../../player/drawn";
import { celled } from "../cel";
import { lights } from "../lights";
import { APART, asks, type Does, FACE, isLow, SIZE, TOP } from "./plan";
import { fourth, mirrored, playedTo, second } from "./records";

const LINES = 19;
/** The board itself: how wide and how deep, and it is as thick as it is from the table to its face. */
const BOARD = [0.424, 0.454] as const;
const STONE = { round: 0.0108, high: 0.0085 } as const;
/** How far up a stone is when it is let go, and after how many seconds it is on the board. */
const [UP, LANDS] = [0.15, 0.45];
/** Seconds that the rest of the second game takes. */
const ON = 16;
/** Seconds for each game that lays itself, and for all that come after those. */
const GAMES = [6, 3.6, 2.2, 1.4, 0.9, 0.6, 0.4, 0.3];
const FASTEST = 0.25;
/** Places that somebody who plays well might look at first, with a few stones on the board: only to show that they are few. */
const LOOKS = [
	[2, 13],
	[9, 16],
	[16, 13],
	[3, 9],
	[9, 3],
	[16, 5],
] as const;

/** From a place on the board to where it is, on the board's face. */
const placeOf = (at: number): V => [
	((at % LINES) - 9) * APART[0],
	FACE,
	(Math.floor(at / LINES) - 9) * APART[1],
];
const plain = (shape: Shape) => ({
	...shape,
	extra: {
		much: {
			size: 1 as const,
			data: new Float32Array(shape.position.length / 3),
		},
	},
});
const painted = (
	colour: V,
	shade: V = [0.6, 0.56, 0.6],
	more: { thin?: boolean } = {},
) => ({ from: colour, to: colour, shade, ...more });
const made = (build: (out: Solid) => void) => {
	const out = solid();
	build(out);
	return plain(meshOf(out));
};
/** One stone, lying on the board where that place is. */
const lens: readonly Row[] = [
	[STONE.round * 0.8, 0.0006, 0.9, -0.4],
	[STONE.round, STONE.high * 0.42, 1, 0.15],
	[STONE.round * 0.78, STONE.high * 0.8, 0.55, 0.83],
	[STONE.round * 0.36, STONE.high * 0.98, 0.2, 0.98],
	[0, STONE.high, 0, 1],
];
const stone = (out: Solid, [x, y, z]: V) => {
	const first = out.position.length;
	spun(out, lens, 12);
	for (let i = first; i < out.position.length; i += 3) {
		out.position[i]! += x;
		out.position[i + 1]! += y;
		out.position[i + 2]! += z;
	}
};
/** So many triangles are one stone's. */
const PART = (() => {
	const out = solid();
	stone(out, [0, 0, 0]);
	return out.index.length;
})();

/** Table, board, lines and bowls. */
function setting() {
	const [wide, , deep] = SIZE;
	const [w, d] = BOARD;
	const table = made((out) => {
		block(
			out,
			[-wide / 2, TOP - 0.03, -deep / 2],
			[wide / 2, TOP, deep / 2],
			0.004,
		);
		block(
			out,
			[-wide / 2 + 0.05, TOP - 0.1, -deep / 2 + 0.05],
			[wide / 2 - 0.05, TOP - 0.03, deep / 2 - 0.05],
			0,
		);
		for (const x of [-1, 1])
			for (const z of [-1, 1])
				block(
					out,
					[x * (wide / 2 - 0.05), 0, z * (deep / 2 - 0.05)],
					[x * (wide / 2 - 0.1), TOP - 0.03, z * (deep / 2 - 0.1)],
					0.003,
				);
	});
	const board = made((out) =>
		block(out, [-w / 2, TOP, -d / 2], [w / 2, FACE, d / 2], 0.002),
	);
	const lines = made((out) => {
		const [x, z] = [9 * APART[0], 9 * APART[1]];
		const thin = 0.0008;
		const up: [number, number] = [FACE + 0.0002, FACE + 0.0005];
		for (let i = 0; i < LINES; i++) {
			const [a, b] = [(i - 9) * APART[0], (i - 9) * APART[1]];
			block(out, [a - thin, up[0], -z], [a + thin, up[1], z], 0, ["-y"]);
			block(out, [-x, up[0], b - thin], [x, up[1], b + thin], 0, ["-y"]);
		}
		for (const a of [3, 9, 15])
			for (const b of [3, 9, 15]) {
				const [px, , pz] = placeOf(b * LINES + a);
				const r = 0.0026;
				block(out, [px - r, up[0], pz - r], [px + r, up[1], pz + r], 0, ["-y"]);
			}
	});
	const bowlAt = (side: number): V => [side * 0.33, TOP, side * 0.2];
	const bowls = made((out) => {
		for (const side of [-1, 1]) {
			const first = out.position.length;
			spun(
				out,
				[
					[0.03, 0, 0.3, -1],
					[0.056, 0.022, 1, -0.2],
					[0.058, 0.05, 1, 0.3],
					[0.046, 0.072, 0.4, 1],
					[0.04, 0.066, -0.7, 0.6],
					[0.038, 0.05, 0, 1],
					[0, 0.05, 0, 1],
				],
				20,
			);
			const [x, y, z] = bowlAt(side);
			for (let i = first; i < out.position.length; i += 3) {
				out.position[i]! += x;
				out.position[i + 1]! += y;
				out.position[i + 2]! += z;
			}
		}
	});
	/** Some of the stones that are left in them. */
	const heap = (side: number) =>
		made((out) => {
			const [x, y, z] = bowlAt(side);
			for (let i = 0; i < 9; i++) {
				const [a, far] = [i * 2.4, i < 2 ? 0.006 : 0.024];
				stone(out, [x + far * Math.cos(a), y + 0.05, z + far * Math.sin(a)]);
			}
		});
	return { table, board, lines, bowls, blacks: heap(-1), whites: heap(1) };
}

const BLACK = painted([0.2, 0.21, 0.24], [0.5, 0.5, 0.56]);
const WHITE = painted([0.9, 0.89, 0.84], [0.7, 0.69, 0.72]);

/** The board after so many seconds; `falls`: the stone that comes down, and how high it still is. */
function boardOf(does: Does) {
	const games = Array.from({ length: 16 }, (_, i) =>
		mirrored(i % 2 ? fourth : second, (i * 3) % 8),
	);
	const drops = (game: readonly number[], many: number) => (t: number) => ({
		game,
		many: t >= LANDS ? many : many - 1,
		marked: t >= LANDS ? game[many - 1] : undefined,
		...(t >= 0 &&
			t < LANDS && {
				falls: { at: game[many - 1]!, up: UP * (1 - (t / LANDS) ** 2) },
			}),
	});
	const still = (game: readonly number[], many: number) => () => ({
		game,
		many,
	});
	const now: Record<
		Does,
		(t: number) => {
			game: readonly number[];
			many: number;
			marked?: number | undefined;
			falls?: { at: number; up: number };
		}
	> = {
		"bare-board": still(second, 0),
		"move-37": drops(second, 37),
		"move-78": drops(fourth, 78),
		"goes-on": (t) => ({
			game: second,
			many:
				37 +
				Math.floor(Math.min(1, Math.max(0, t / ON)) * (second.length - 37)),
			marked: second[36],
		}),
		feels: still(second, 8),
		learns(t) {
			let [i, since] = [0, Math.min(90, Math.max(0, t))];
			while (since >= (GAMES[i] ?? FASTEST)) since -= GAMES[i++] ?? FASTEST;
			const game = games[i % games.length]!;
			return {
				game,
				// (The last stones of each are there for a moment before the next one begins.)
				many: Math.min(
					game.length,
					Math.floor((since / (GAMES[i] ?? FASTEST) / 0.9) * game.length),
				),
			};
		},
	};
	return now[does];
}

export function createGogame(
	asked: Readonly<Record<string, unknown>> = {},
): PropDrawn {
	const { does, stands } = understood(asks, mended(asks, asked));
	const low = isLow({ stands });
	/** From the foot of its own table to its middle. */
	const middle = (SIZE[1] + (low ? TOP : 0)) / 2;
	const now = boardOf(does);
	const { table, board, lines, bowls, blacks, whites } = setting();
	const all = made((out) => {
		for (let at = 0; at < LINES * LINES; at++) stone(out, placeOf(at));
	});
	const one = made((out) => stone(out, [0, 0, 0]));
	const whole = all.index;
	// (Each colour has all the places, and shows those where it is.)
	const [black, white] = [BLACK, WHITE].map((paint) =>
		celled([[{ ...all, index: new Uint32Array(whole) }, paint]]),
	) as [ReturnType<typeof celled>, ReturnType<typeof celled>];
	const drops = [BLACK, WHITE].map((paint) => celled([[one, paint]]));
	const rest = celled([
		...(low ? [] : [[table, painted([0.4, 0.3, 0.23])] as const]),
		[board, painted([0.77, 0.63, 0.42])],
		[lines, painted([0.29, 0.23, 0.18], [0.8, 0.78, 0.8], { thin: true })],
		[bowls, painted([0.5, 0.33, 0.23])],
		[blacks, BLACK],
		[whites, WHITE],
	]);
	const glows = lights(
		LOOKS.map(([x, y]) => ({
			at: placeOf(y * LINES + x),
			round: 0.019,
			colour: [1, 0.8, 0.42] as const,
		})),
	);
	// (As the last stone is marked where a game is shown.)
	const mark = celled([
		[
			made((out) =>
				spun(
					out,
					[
						[0.0056, STONE.high + 0.0005, 0, 1],
						[0.0084, STONE.high * 0.92, 0, 1],
					],
					16,
				),
			),
			painted([0.74, 0.3, 0.22], [0.9, 0.86, 0.88], { thin: true }),
		],
	]);
	const object = new Group();
	object.matrixAutoUpdate = false;
	const inner = new Group();
	inner.position.y = -middle;
	object.add(inner);
	inner.add(rest.object, black.object, white.object, mark.object, glows.object);
	for (const { object } of drops) inner.add(object);
	for (const { object: it } of [mark, ...drops]) it.matrixAutoUpdate = true;
	const shapes = [black, white].map(
		({ object }) => (object.children[0] as Mesh<BufferGeometry>).geometry,
	);
	let shown = "";
	const lay = (game: readonly number[], many: number) => {
		const key = `${game[0]}:${game[1]}:${many}`;
		if (key === shown) return;
		shown = key;
		const on = playedTo(game, many);
		for (const [i, geometry] of shapes.entries()) {
			const index = geometry.index as BufferAttribute;
			let to = 0;
			for (const [at, is] of on.entries())
				if (is === i + 1) {
					index.array.set(whole.subarray(at * PART, (at + 1) * PART), to);
					to += PART;
				}
			index.needsUpdate = true;
			geometry.setDrawRange(0, to);
		}
	};
	const set = (seconds: number) => {
		const t = Number.isFinite(seconds) ? seconds : seconds < 0 ? -1 : 1e5;
		const { game, many, marked, falls } = now(t);
		lay(game, many);
		mark.object.visible = marked !== undefined;
		if (marked !== undefined) mark.object.position.set(...placeOf(marked));
		for (const [i, { object }] of drops.entries()) {
			object.visible = falls !== undefined && many % 2 === i;
			if (falls) {
				const [x, y, z] = placeOf(falls.at);
				object.position.set(x, y + falls.up, z);
			}
		}
		glows.set((i) =>
			does === "feels"
				? Math.min(1, Math.max(0, (t - 0.3 - 0.25 * i) / 0.5))
				: 0,
		);
	};
	set(-1);
	const parts = [black, white, ...drops, rest, mark, glows];
	return {
		object,
		grips: {},
		lies: SIZE[1] - middle,
		floats: 0,
		runs: set,
		bulks: () => [
			{
				from: [-0.06, SIZE[1] - middle - (low ? 0.05 : 0.12), 0],
				to: [0.06, SIZE[1] - middle - (low ? 0.05 : 0.12), 0],
				round: low ? 0.05 : 0.4,
			},
		],
		dispose() {
			for (const it of parts) it.dispose();
		},
	};
}
