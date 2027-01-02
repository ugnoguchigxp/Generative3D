/** What only some grounds have: seats let into the gaps of the outfield, mounds to warm up on, a grass bank to sit on. */
import type { V } from "../vector";
import {
	facing,
	type Of,
	toned,
	type Writer,
	Writer as Pen,
} from "../venue/writer";
import { ball, type Field, fenceAt } from "./field";
import type { Many } from "./index";
import { chalk, concrete, earth, grass, iron, mown } from "./looks";
import { away, inside, type P } from "./ring";
import { DOCK, type Region } from "./stands";
import { strip } from "./strips";
import { beside, circle } from "./turf";
import type { StadiumAsked } from "./values";

/** A round table with four chairs about it. */
function table(tint: Of) {
	const out = new Pen();
	out.rod([0, 0, 0], [0, 0.72, 0], 0.04, iron, 6, false);
	out.rod([0, 0.7, 0], [0, 0.74, 0], 0.42, chalk, 12);
	for (let i = 0; i < 4; i++) {
		const turn = (i / 4) * Math.PI * 2 + Math.PI / 4;
		const where = {
			at: [0.72 * Math.sin(turn), 0, 0.72 * Math.cos(turn)] as V,
			turn: turn + Math.PI,
		};
		out.block(where, [-0.2, 0.4, -0.2], [0.2, 0.44, 0.2], tint);
		out.block(where, [-0.2, 0.44, -0.2], [0.2, 0.8, -0.16], tint, "d");
		for (const x of [-0.17, 0.17])
			out.block(where, [x - 0.02, 0, -0.18], [x + 0.02, 0.4, 0.18], iron, "dt");
	}
	return out.mesh();
}
export function extras(
	out: Writer,
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
	docks: readonly number[],
): { many: Many[]; seats: number } {
	const many: Many[] = [];
	let seats = 0;
	if (field.sport === "baseball") {
		if (asked.terrace === "yes") {
			const places = terrace(out, asked, field, docks);
			seats += (places.length / 4) * 4;
			if (places.length)
				many.push({
					name: "table",
					layer: "fittings",
					shape: table(["plaster", [0.7, 0.5, 0.32]]),
					at: new Float32Array(places),
				});
		}
		if (asked.pens !== "none") pens(out, asked, field);
	}
	if (asked.bank) bank(out, asked, field, regions);
	return { many, seats };
}
/** Between the fence and the wall behind it, as high as the fence: a floor with tables. */
function terrace(
	out: Writer,
	asked: StadiumAsked,
	{ ring, fence }: Field,
	docks: readonly number[],
) {
	const wall = ring.line(0);
	const gates = docks.map((u) => ring.at(u, 0).at);
	const shape: { front: P; back: P; high: number }[][] = [[]];
	for (let i = 0; i < fence.length; i++) {
		const { at, high } = fence[i]!;
		const far = Math.hypot(...at);
		const way: P = [at[0] / far, at[1] / far];
		let room = 0;
		while (
			room < 29.9 &&
			inside(
				wall.toReversed(),
				[way[0] * (far + room + 0.25), way[1] * (far + room + 0.25)],
				0,
			)
		)
			room += 0.25;
		const free =
			room > 1.6 && !gates.some((g) => away(g, at) < DOCK.wide * 1.2);
		if (free)
			shape.at(-1)!.push({
				front: [way[0] * (far + 0.36), way[1] * (far + 0.36)],
				back: [way[0] * (far + room), way[1] * (far + room)],
				high: high - 0.9,
			});
		else if (shape.at(-1)!.length) shape.push([]);
	}
	const places: number[] = [];
	for (const part of shape) {
		for (let i = 1; i < part.length; i++) {
			const [a, b] = [part[i - 1]!, part[i]!];
			const y = Math.min(a.high, b.high);
			const p = ([x, z]: P): V => [x, y, z];
			out.face(
				[p(a.front), p(b.front), p(b.back), p(a.back)],
				[0, 1, 0],
				toned(concrete, 1.05),
			);
			const deep = Math.min(away(a.front, a.back), away(b.front, b.back));
			for (let t = 1.4; t < deep - 0.9; t += 2.7)
				for (const s of away(a.front, b.front) > 4.6 ? [0.25, 0.75] : [0.5]) {
					const at = (k: 0 | 1) => {
						const [q, r] = [
							a.front[k] + (b.front[k] - a.front[k]) * s,
							a.back[k] + (b.back[k] - a.back[k]) * s,
						];
						return q + ((r - q) * t) / deep;
					};
					places.push(at(0), y, at(1), t);
				}
		}
	}
	return places;
}
/** Two low hills each for those who are to pitch next. */
function pens(out: Writer, asked: StadiumAsked, { ring, fence }: Field) {
	const line = ring.line(0).toReversed();
	const draw = (from: P, way: P) => {
		const over: P = [-way[1], way[0]];
		const at = (a: number, b: number): P => [
			from[0] + way[0] * a + over[0] * b,
			from[1] + way[1] * a + over[1] * b,
		];
		for (const b of [-1.4, 1.4]) {
			out.level([circle(at(0, b), 1.2, 16)], 0.11, true, earth);
			out.level([circle(at(ball.plate, b), 1.3, 16)], 0.115, true, earth);
			const c = at(ball.plate, b);
			out.block(
				{ at: [c[0], 0.1, c[1]], turn: facing(way) },
				[-0.3, 0, -0.08],
				[0.3, 0.12, 0.08],
				chalk,
				"d",
			);
			const e = at(0, b);
			out.block(
				{ at: [e[0], 0.1, e[1]], turn: facing(way) },
				[-0.2, 0, -0.2],
				[0.2, 0.03, 0.2],
				chalk,
				"d",
			);
		}
	};
	const d = Math.SQRT1_2;
	if (asked.pens === "foul") {
		for (const s of [1, -1]) {
			const along = 62;
			for (let off = asked.foul; off > 3; off -= 0.5) {
				const [a, b] = [
					beside(along, off, s),
					beside(along + ball.plate, off, s),
				];
				if (![a, b].every((p) => inside(line, p, 2.6))) continue;
				if (off > 4.5) draw(a, [s * d, -d]);
				break;
			}
		}
		return;
	}
	// Beyond the fence of right field, where it and the stand leave room.
	for (let a = 42; a > 4; a--) {
		const t = (a * Math.PI) / 180;
		const way: P = [Math.sin(t), -Math.cos(t)];
		const far = fenceAt(fence, way) + 3.4;
		const at: P = [way[0] * far, way[1] * far];
		const along: P = [-way[1], way[0]];
		const ends = [
			at,
			[at[0] - along[0] * ball.plate, at[1] - along[1] * ball.plate] as P,
		];
		if (
			!ends.every(
				(p) => inside(line, p, 2.4) && fenceAt(fence, p) < Math.hypot(...p) - 2,
			)
		)
			continue;
		draw(at, [-along[0], -along[1]]);
		return;
	}
}
/** A bank that people sit on, as beside a river: up, a path along the top, and down again. */
function bank(
	out: Writer,
	asked: StadiumAsked,
	{ ring, sport }: Field,
	regions: readonly Region[],
) {
	const middle = ring.near(sport === "baseball" ? [-1e4, 2e3] : [-1e4, 0]);
	const long = sport === "baseball" ? 190 : asked.pitchLong + 16;
	const span = [middle - long / 2, middle + long / 2] as const;
	if (
		regions.some(({ from, to }) =>
			[0, ring.long, -ring.long].some(
				(lap) => from + lap < span[1] && to + lap > span[0],
			),
		)
	)
		return;
	const high = asked.bank;
	const [a, b, c] = [6, 6 + high * 2.2, 6 + high * 2.2 + 4];
	strip(out, ring, span, [a, 0], [b, high], "up", grass, 0.05);
	strip(
		out,
		ring,
		span,
		[b, high],
		[c, high],
		"up",
		["stone", [0.5, 0.5, 0.49]],
		0.05,
	);
	strip(out, ring, span, [c, high], [c + high * 2.2, -0.03], "up", mown, 0.05);
	for (const [u, s] of [
		[span[0], -1],
		[span[1], 1],
	] as const) {
		const p = (off: number, y: number, by: number): V => {
			const { at } = ring.at(u + by * s, off);
			return [at[0], y, at[1]];
		};
		// Its ends run out into the ground.
		out.face(
			[p(a, 0, 0), p(b, high, 0), p(b, -0.03, high * 2)],
			[0, 1, 0],
			grass,
		);
		out.face(
			[
				p(b, high, 0),
				p(c, high, 0),
				p(c, -0.03, high * 2),
				p(b, -0.03, high * 2),
			],
			[0, 1, 0],
			grass,
		);
		out.face(
			[p(c, high, 0), p(c + high * 2.2, -0.03, 0), p(c, -0.03, high * 2)],
			[0, 1, 0],
			grass,
		);
	}
}
