/** Small animals as in a drop of water under a lens: some that go about behind the letters, and one that these come after. */
import { Group } from "three";
import { type Flat, meshOf, raised, solid } from "../../../algorithms/solid";
import type { V } from "../../../algorithms/vector";
import { randomOf } from "../../../algorithms/random";
import { celled } from "../../cel";
import { ahead, type Moves } from "../kit";
import { grounds } from "../plan";

/** How long the body of the one is that is followed, and of the others. */
const [LONG, OTHERS] = [0.17, [0.05, 0.1]] as const;
const MANY = 22;
const plain = (data: number) => new Float32Array(data);

/** A body, blunt before and slim behind, and what it swims with; it goes along +x. */
function body(long: number, from: number): ReturnType<typeof meshOf>[] {
	const ring = (by: number): Flat[] =>
		Array.from({ length: 22 }, (_, i) => {
			const a = (i / 22) * 2 * Math.PI;
			const slim = 0.2 * (1 + 0.34 * Math.cos(a));
			return [
				long * (0.5 * Math.cos(a)) + by * Math.cos(a),
				long * slim * Math.sin(a) + by * Math.sin(a),
			];
		});
	const edge = solid();
	raised(edge, [ring(0)], [from, from + 0.014], { bevel: 0.004, flush: true });
	const own = solid();
	raised(own, [ring(-long * 0.055)], [from + 0.004, from + 0.02], {
		bevel: 0.004,
		flush: true,
	});
	return [edge, own].map(meshOf);
}
/** The tail, its beginning at 0: it goes to and fro about that. */
function tail(long: number, from: number) {
	const out = solid();
	const by = long * 0.032;
	const ring: Flat[] = [
		[0, by],
		[-long * 0.3, by * 1.2 + long * 0.05],
		[-long * 0.62, long * 0.02],
		[-long * 0.3, long * 0.05 - by],
		[0, -by],
	];
	raised(out, [ring], [from + 0.003, from + 0.011], { bevel: 0, flush: true });
	return meshOf(out);
}

type Rgb = V;
/** `far`: it is one of many behind the letters, and has no line round it. */
function animal(
	long: number,
	from: number,
	[edge, within]: readonly [Rgb, Rgb],
	far = false,
) {
	const paint = (colour: Rgb) => ({
		from: colour,
		to: colour,
		shade: [0.88, 0.86, 0.88] as const,
		thin: far,
	});
	const shaped = (shape: ReturnType<typeof meshOf>) => ({
		...shape,
		extra: {
			much: { size: 1 as const, data: plain(shape.position.length / 3) },
		},
	});
	const [rim, own] = body(long, from) as [
		ReturnType<typeof meshOf>,
		ReturnType<typeof meshOf>,
	];
	const trunk = celled([
		[shaped(rim), paint(edge)],
		[shaped(own), paint(within)],
	]);
	const behind = celled([[shaped(tail(long, from)), paint(edge)]]);
	const object = new Group();
	object.add(trunk.object, behind.object);
	for (const it of [object, trunk.object, behind.object])
		it.matrixAutoUpdate = true;
	behind.object.position.x = -long * 0.42;
	return {
		object,
		beat(second: number) {
			behind.object.rotation.z = 0.5 * Math.sin(second * 9 + long * 90);
		},
		dispose() {
			trunk.dispose();
			behind.dispose();
		},
	};
}

export const swimmers: Moves = ({ laid, on, face, front }) => {
	const ground = grounds[on];
	const chance = randomOf(1676, 7);
	const others = Array.from({ length: MANY }, (_, i) => {
		const long = OTHERS[0] + (OTHERS[1] - OTHERS[0]) * chance();
		const own = animal(
			long,
			face,
			[
				[0.4, 0.58, 0.56],
				[0.25, 0.45, 0.46],
			],
			true,
		);
		// (Each in a place of its own, by what goes round in the golden part of a turn; it does not go far from there.)
		const [a, far] = [i * 2.39996 + 0.5, Math.sqrt((i + 0.6) / MANY) * 0.86];
		const [x, y] = [
			Math.cos(a) * far * ground.wide,
			Math.sin(a) * far * ground.high,
		];
		const [turn, wide, pace] = [
			chance() * 6.28,
			0.05 + 0.05 * chance(),
			0.5 + 0.5 * chance(),
		];
		return { ...own, x, y, turn, wide, pace };
	});
	const first = animal(LONG, front, [
		[0.95, 0.9, 0.77],
		[0.86, 0.66, 0.34],
	]);

	const way = ahead(laid, on, LONG);
	return {
		objects: [...others, first].map(({ object }) => object),
		set(second) {
			for (const it of others) {
				const a = it.turn + second * it.pace;
				it.object.position.set(
					it.x + Math.cos(a) * it.wide,
					it.y + Math.sin(a) * it.wide * 0.7,
					0,
				);
				it.object.rotation.z = a + Math.PI / 2;
				it.beat(second);
			}
			const now = way(second);
			if (!now) return;
			first.object.position.set(now.x, now.y, 0);
			if (now.turn !== undefined) first.object.rotation.z = now.turn;
			first.beat(second);
		},
		dispose() {
			for (const it of [...others, first]) it.dispose();
		},
	};
};
