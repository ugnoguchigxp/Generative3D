/** A length cut into parts, as a front is into its door, its windows and the wall between them, or a street into lots. */

/** What has a measure of its own; or a share of all that is left once those have theirs. */
export type Share = number | { share: number };
/** Where each part begins and ends, one after the other. If those with a measure do not go in, all are made smaller alike. */
export function split(
	long: number,
	parts: readonly Share[],
): readonly (readonly [from: number, to: number])[] {
	const own = parts.reduce<number>(
		(sum, it) => sum + (typeof it === "number" ? it : 0),
		0,
	);
	const shares = parts.reduce<number>(
		(sum, it) => sum + (typeof it === "number" ? 0 : it.share),
		0,
	);
	const scale = own > long || (!shares && own) ? long / own : 1;
	const left = Math.max(0, long - own * scale);
	let gone = 0;
	return parts.map((it) => {
		const from = gone;
		gone +=
			typeof it === "number"
				? it * scale
				: shares && (left * it.share) / shares;
		return [from, gone] as const;
	});
}
/** As many alike as go in if each is about so long: how many, and how long each comes to be. `odd`: one of them is in the middle. */
export function repeated(long: number, each: number, odd = false) {
	const many = odd
		? 2 * Math.max(0, Math.round((long / each - 1) / 2)) + 1
		: Math.max(1, Math.round(long / each));
	return { many, each: long / many };
}

export type Lot<T> = {
	/** Metres along the street to where it begins, and that it is wide. */
	from: number;
	wide: number;
	/** What was asked to stand there. */
	own?: T;
};
/**
 * The lots along one side of a street. Those that are asked for lie where they are asked for; between them there are as many
 * as go in at about `unit` metres each, and of those one in so many (`twice`, 0 to 1) is two in one. What is too narrow for a lot is left.
 */
export function lotsAlong<T>(
	long: number,
	{
		unit,
		twice,
		asked = [],
	}: {
		unit: number;
		twice: number;
		asked?: readonly { middle: number; wide: number; own: T }[];
	},
	chance: () => number,
): Lot<T>[] {
	const lots: Lot<T>[] = [];
	const fill = (from: number, to: number) => {
		if (to - from < 0.6 * unit) return;
		const { many, each } = repeated(to - from, unit);
		for (let k = 0; k < many; k++) {
			const two = k + 1 < many && chance() < twice;
			lots.push({ from: from + k * each, wide: each * (two ? 2 : 1) });
			if (two) k++;
		}
	};
	let gone = 0;
	for (const { middle, wide, own } of asked.toSorted(
		(a, b) => a.middle - b.middle,
	)) {
		const from = middle - wide / 2;
		if (from < gone - 1e-6 || from + wide > long + 1e-6)
			throw new RangeError("a lot that is asked for has no room");
		fill(gone, from);
		lots.push({ from, wide, own });
		gone = from + wide;
	}
	fill(gone, long);
	return lots;
}
