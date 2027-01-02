import {
	bent,
	line,
	meshOf,
	type Row,
	solid,
	type Solid,
	spun,
	swept,
	type V,
} from "../algorithms/solid";
import { thing } from "./kit/thing";

/** A round shaft along a line that ends upright, with a dome on it. */
function shaft(out: Solid, points: readonly V[], thick: number, sides: number) {
	swept(out, line(points), [thick, thick], { sides, rows: 9, up: [0, 0, 1] });
	const [x, y, z] = points.at(-1)!;
	const r = thick / 2;
	const first = out.position.length / 3;
	spun(
		out,
		Array.from({ length: DOME + 1 }, (_, k): Row => {
			const turn = (k / DOME) * (Math.PI / 2);
			const [c, s] = [Math.cos(turn), Math.sin(turn)];
			return [r * c, r * 1.2 * s, c, s];
		}),
		sides,
	);
	bent(out, ([a, b, c]) => [a + x, b + y, c + z], first);
}
const DOME = 3;

export const cactus = thing({
	means:
		"A cactus that stands like a pillar, with arms that go up beside it, as in the deserts of the American West",
	values: {
		high: { means: "how high it is", usual: 3.6, least: 1, most: 7 },
		arms: {
			means: "how many arms it has",
			usual: 2,
			least: 0,
			most: 5,
			whole: true,
		},
		thick: {
			means: "how thick it is, as a share of how high it is",
			usual: 0.1,
			least: 0.06,
			most: 0.16,
		},
	},
	make({ high, arms, thick }, chance) {
		const own = solid();
		const round = high * thick;
		const lean = 0.03 * high;
		shaft(
			own,
			[
				[0, 0, 0],
				[lean * (chance() - 0.5), high * 0.5, lean * (chance() - 0.5)],
				[lean * (chance() - 0.5), high - round * 0.6, lean * (chance() - 0.5)],
			],
			round,
			12,
		);
		const turn = chance() * Math.PI * 2;
		for (let k = 0; k < arms; k++) {
			// (One on this side, the next on the other.)
			const way = turn + k * Math.PI * (1 + 0.24 * (chance() - 0.5)) + (k >> 1);
			const [c, s] = [Math.cos(way), Math.sin(way)];
			const from = high * (0.3 + 0.24 * chance());
			const out = round * (1.25 + 0.5 * chance());
			const top = Math.min(
				high - round * 0.4,
				from + high * (0.24 + 0.24 * chance()),
			);
			const at = (far: number, up: number): V => [c * far, up, s * far];
			shaft(
				own,
				[
					at(round * 0.2, from),
					at(out * 0.72, from + round * 0.12),
					at(out, from + round * 0.75),
					at(out, top),
				],
				round * 0.66,
				10,
			);
		}
		// (It leans: so its lowest and highest corners are a little off what is asked for.)
		let [low, top] = [high, 0];
		for (let i = 1; i < own.position.length; i += 3) {
			low = Math.min(low, own.position[i]!);
			top = Math.max(top, own.position[i]!);
		}
		const much = high / (top - low);
		bent(own, ([x, y, z]) => [x, (y - low) * much, z]);
		return { parts: [{ name: "cactus", stuff: "cactus", shape: meshOf(own) }] };
	},
});
