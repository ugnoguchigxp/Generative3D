/** A wall with holes in it, for whoever puts a house together. */
import { edgeOf, type Hole } from "./openings";
import { sheet, type Built, type Frame, type Of } from "./pieces";

/** A storey's wall round its holes, cut upright between each of them and the next. */
export function walled(
	out: Built,
	f: Frame,
	[left, right]: readonly [number, number],
	[low, high]: readonly [number, number],
	holes: readonly Hole[],
	of: Of,
) {
	const all = holes.toSorted((a, b) => a.x - b.x);
	let from = left;
	for (let i = 0; i < Math.max(1, all.length); i++) {
		const [own, next] = [all[i], all[i + 1]];
		const to =
			own && next ? (own.x + own.wide / 2 + next.x - next.wide / 2) / 2 : right;
		sheet(
			out,
			f,
			[
				[from, low],
				[to, low],
				[to, high],
				[from, high],
			],
			own ? [edgeOf(own)] : [],
			0,
			of,
		);
		from = to;
	}
}
