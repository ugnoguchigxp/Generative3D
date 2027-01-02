/** Looks at a scene second by second as it is drawn, and tells who and what goes through one another there, how far, and whether that is to be seen. */
import { type Camera, type Object3D, Vector3 } from "three";
import type { V } from "../../../src/algorithms/vector";
import type { Timetable } from "../../../src/play";
import type { Show } from "../../../src/player";
import {
	above,
	crossings,
	type Heap,
	near,
	seen,
	wayOut,
	within,
} from "./geometry";
import { belong, seatedOn, shapeOf } from "./shapes";

export type Clash = {
	scene: string;
	/** Who or what goes through whom or what; `room:` before a part of the room. */
	one: string;
	other: string;
	/** Seconds of the work at which it was found, those at which one sees it, and the one at which it is worst. */
	at: number[];
	shown: number[];
	worst: number;
	/** What is being done then, by the ids of the events. */
	during: string[];
	/** And at any second at which one sees it. */
	often: string[];
	/** Metres that `one` has to go that way for it to be over; more than was tried, if there is no `way`. */
	deep: number;
	way?: V;
	/** Where on the stage it is at the worst second. */
	place: V;
};
export type Looked = {
	scene: string;
	seconds: number[];
	clashes: Clash[];
	/** Milliseconds that it took to draw, to read the shapes, and to compare them. */
	took: Record<"draw" | "read" | "compare" | "measure", number>;
};

/** Less than this is a thing that lies on another, or a hand on it. */
const TOUCH = 0.015;
/**
 * The same of the back of whoever sits: of what is so far over the seat. It sinks into what is soft and leans on what is
 * not, by as much as 19 cm in all that one can sit on; in a chair that is the wrong way round it is 21 cm at the least.
 */
const LEANS = { most: 0.2, from: 0.15 };
const place = new Vector3();
/** What is looked at: a show, who is on its stage, the camera that it was drawn through last, and what stands in the room. */
export type Watched = {
	show: Pick<Show, "draw">;
	actors: Object3D;
	camera(): Camera | undefined;
	room: ReadonlyMap<string, Heap>;
	/** How high the ground is there. */
	groundAt(x: number, z: number): number;
};

type Found = {
	at: number;
	places: V[];
	shown: boolean;
	one: Heap;
	other: Heap;
	/** Metres that are no fault. */
	most: number;
};
const spread = (places: readonly V[]) => {
	const span = (k: 0 | 1 | 2) =>
		Math.max(...places.map((it) => it[k])) -
		Math.min(...places.map((it) => it[k]));
	return Math.hypot(span(0), span(1), span(2));
};
/** Looks at one scene, every so many seconds and as each of its shots begins; or, if it is said at which seconds, then and every so many, and not as its shots begin. */
export function look(
	table: Timetable,
	every: number,
	{ show, actors, camera: through, room, groundAt }: Watched,
	at?: readonly number[],
): Looked {
	const took = { draw: 0, read: 0, compare: 0, measure: 0 };
	const timed = <T>(what: keyof typeof took, of: () => T): T => {
		const from = performance.now();
		const out = of();
		took[what] += performance.now() - from;
		return out;
	};
	const end = Math.min(table.to, table.ends?.still ?? Infinity) - 0.05;
	const seconds = [
		...(at?.filter((it) => it > table.from) ??
			table.shots.map(({ from }) => Math.max(from, table.from) + 0.1)),
		...Array.from(
			{ length: Math.max(1, Math.floor((end - table.from) / every)) },
			(_, i) => table.from + (i + 0.5) * every,
		),
	]
		.filter((it) => it < end)
		.toSorted((a, b) => a - b)
		.filter(
			(it, i, all) => !i || at?.includes(it) || it - all[i - 1]! > every / 4,
		);
	const fixed = new Map([...room].map(([id, it]) => [id, crossings(it)]));
	const found = new Map<string, Found[]>();
	/** What does not move is looked at as the scene begins, and now and then. */
	const rarely = at
		? seconds.length
		: Math.max(1, Math.floor(seconds.length / 3));
	for (const [turn, second] of seconds.entries()) {
		const drawn = timed("draw", () => show.draw(second));
		const camera = through();
		if (!drawn || !camera) throw new Error(`nothing is drawn at ${second}`);
		const { scene } = drawn;
		const shapes = timed("read", () => {
			const known = new Map<string, Heap>();
			for (const object of actors.children) {
				const id = object.name;
				if (!object.visible || !id) continue;
				if (!scene.people.has(id) && !scene.things.has(id)) continue;
				const heap = shapeOf(object);
				if (heap.corners.length) known.set(id, heap);
			}
			return known;
		});
		const people = [...shapes].filter(([id]) => scene.people.has(id));
		const things = [...shapes].filter(([id]) => scene.things.has(id));
		const eye = place.setFromMatrixPosition(camera.matrixWorld).toArray();
		const take = (
			one: string,
			a: Heap,
			other: string,
			b: Heap,
			fixed?: ReturnType<typeof crossings>,
			most = TOUCH,
		) => {
			// (Of most of them all but a little is far from the other.)
			const own = within(a, b.box, 0);
			if (!own.corners.length) return;
			const places = (fixed ?? crossings(within(b, own.box, 0)))(own);
			if (places.length < 3) return;
			const some = Array.from(
				{ length: 12 },
				(_, i) => places[Math.floor(((i + 0.5) / 12) * places.length)]!,
			);
			const shown = some.some((it) => {
				const { x, y, z } = place.set(...it).project(camera);
				return (
					Math.abs(x) < 1 &&
					Math.abs(y) < 1 &&
					Math.abs(z) < 1 &&
					seen(eye, it, [...shapes.values(), ...room.values()])
				);
			});
			const key = `${one}\n${other}`;
			const all = found.get(key) ?? [];
			found.set(key, all);
			all.push({ at: second, places, shown, one: a, other: b, most });
		};
		timed("compare", () => {
			for (const [i, [id, heap]] of people.entries()) {
				for (const [other, it] of [...people.slice(i + 1), ...things]) {
					if (!near(heap.box, it.box)) continue;
					const sits = seatedOn(scene, id, other);
					const [x, z] = scene.people.get(id)!.at;
					// (Of whoever sits there only what is over the seat is compared with it: that is not to go through its back. One who sits at a wheel has both hands at it, and it belongs to the seat, and one in bed has a blanket over them.)
					if (sits?.wheel || sits?.covers) continue;
					if (sits)
						take(
							id,
							above(heap, groundAt(x, z) + sits.high + LEANS.from),
							other,
							it,
							undefined,
							LEANS.most,
						);
					else if (!belong(scene, id, other)) take(id, heap, other, it);
				}
				// (A seat that a stage has, with its cushion and its table, is one that people were made to sit on: only their back is not to be in anything.)
				const { sits, at } = scene.people.get(id)!;
				const own = sits && !scene.things.has(sits.on);
				const over = own
					? above(heap, groundAt(...at) + sits.high + LEANS.from)
					: heap;
				for (const [name, it] of room)
					if (near(over.box, it.box)) take(id, over, name, it, fixed.get(name));
			}
			if (turn % rarely) return;
			for (const [i, [id, heap]] of things.entries()) {
				for (const [other, it] of things.slice(i + 1))
					if (near(heap.box, it.box) && !belong(scene, id, other))
						take(id, heap, other, it);
				for (const [name, it] of room)
					if (near(heap.box, it.box)) take(id, heap, name, it, fixed.get(name));
			}
		});
	}
	const doneAt = (all: readonly number[]) =>
		table.events
			.filter(({ from, to }) => all.some((it) => from <= it && to >= it))
			.map(({ id }) => id);
	const clashes = timed("measure", () =>
		[...found].flatMap(([key, all]): Clash[] => {
			const [one, other] = key.split("\n") as [string, string];
			const shown = all.filter((it) => it.shown);
			// (It is measured where most of it is cut, and if one sees it anywhere, of those; it is not always deepest where most is.)
			const [first] = (shown.length ? shown : all)
				.toSorted((a, b) => spread(b.places) - spread(a.places))
				.slice(0, 6)
				.map((it) => ({ ...it, out: wayOut(it.one, it.other) }))
				.toSorted((a, b) => (b.out?.by ?? 9) - (a.out?.by ?? 9));
			const { at: worst, places, out, most } = first!;
			if (out && out.by <= most) return [];
			const middle = [0, 1, 2].map(
				(k) => places.reduce((sum, it) => sum + it[k]!, 0) / places.length,
			) as unknown as V;
			return [
				{
					scene: table.scene,
					one,
					other,
					at: all.map((it) => it.at),
					shown: shown.map((it) => it.at),
					worst,
					during: doneAt([worst]),
					often: doneAt((shown.length ? shown : all).map((it) => it.at)),
					deep: out?.by ?? 0.5,
					...(out && { way: out.way }),
					place: middle,
				},
			];
		}),
	);
	return { scene: table.scene, seconds, clashes, took };
}
