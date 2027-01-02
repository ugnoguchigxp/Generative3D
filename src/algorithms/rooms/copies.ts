type Copyable = {
	id: string;
	row?: { across: number; deep?: number | undefined } | undefined;
	at:
		| { in: string }
		| { of: string; each?: true | undefined }
		| { on: string; each?: true | undefined };
};

/** So many things are put into one room, each of a row for itself. More than that are left out: to find room for them takes longer than anybody waits. */
export const MOST = 90;

/** What each thing of a set is called where it stands there: more than once, from its own left, the nearest row first. */
export function copiesIn(things: readonly Copyable[]): Map<string, string[]> {
	const all = new Map<string, string[]>();
	for (const { id, row, at } of things) {
		const many =
			"each" in at && at.each
				? (all.get("on" in at ? at.on : at.of)?.length ?? 1)
				: (row?.across ?? 1) * (row?.deep ?? 1);
		all.set(
			id,
			many > 1
				? Array.from({ length: many }, (_, i) => `${id}-${i + 1}`)
				: [id],
		);
	}
	return all;
}
