import { check } from "./protocol";
export type Row = {
	name: string;
	before: number | null;
	now: number | null;
	unit: string;
	previousUnit: string;
};
export type Sources = {
	incomplete?: "connections" | "data";
	rows?: Row[];
	links?: [string, string][];
};
const item = /^[\p{Letter}\p{Number}ー々]{1,16}$/u;
/** Extract only explicit pairs and table rows. The model can reference these, never author them. */
export function sources(
	q: string,
	remaining?: (rest: string) => void,
): Sources {
	const text = q
		.normalize("NFKC")
		.replace(/[?!;]|\.(?!\d)/g, "。")
		// Optional heading separator at the start of an edge list. No vocabulary of headings.
		.replace(
			/(^|[\s、。,:])[^\s、。,:は→↔-]+は(?=[\p{Letter}\p{Number}々ー]+\s*[-→↔])/gu,
			"$1",
		);
	if (/(?:^|[\s、。,:])[^\s、。,:→↔-]+は[^\s、。,:→↔-]+[-→↔]/u.test(text))
		return { incomplete: "connections" };
	const links: [string, string][] = [];
	const table =
		/(?:^|[\s、。,:])([\p{Letter}々ー]{1,16})[ ,\t]+([+-]?\d+(?:\.\d+)?|欠損|-)(円|kg|個|人|g|万円)?[ ,\t]+([+-]?\d+(?:\.\d+)?|欠損|-)[ \t]*(円|kg|個|人|g|万円)(?=$|[\s、。,])/gu;
	const rest = text.replace(table, " ");
	const chain =
		/(?:^|[\s、。,:])([\p{Letter}\p{Number}々ー]{1,16}(?:\s*(?:-|→|↔)\s*[\p{Letter}\p{Number}々ー]{1,16})+)(?=$|[\s、。,])/gu;
	for (const m of rest.matchAll(chain)) {
		const route = m[1]!.split(/\s*(?:-|→|↔)\s*/u);
		for (let i = 1; i < route.length; i++)
			links.push([route[i - 1]!, route[i]!]);
	}
	const rows: Row[] = [];
	for (const m of text.matchAll(table)) {
		const number = (v: string) => (v === "欠損" || v === "-" ? null : +v);
		rows.push({
			name: m[1]!,
			before: number(m[2]!),
			previousUnit: m[3] ?? m[5]!,
			now: number(m[4]!),
			unit: m[5]!,
		});
	}
	const unparsed = rest.replace(chain, " ");
	remaining?.(unparsed);
	// Do not solve a smaller graph or calculate totals from only the readable rows.
	// Check the table remainder before a minus sign can be consumed as an edge.
	if (
		(rows.length &&
			/(?:^|[\s、。,:])[\p{Letter}々ー]+[ ,\t]+(?:[+-]?\d|欠損)/u.test(rest)) ||
		/(?:^|[\s、。,:])[\p{Letter}々ー]+[ ,\t]+[+-]?\d+(?:\.\d+)?[\p{Letter}々ー]+[ ,\t]+(?:[+-]?\d|欠損|-)/u.test(
			rest,
		)
	)
		return { incomplete: "data" };
	if (
		(links.length && /[-→↔]/u.test(unparsed)) ||
		/(?:^|[\s、。,:])[\p{Letter}\p{Number}々ー]+[-→↔]|[→↔]/u.test(unparsed)
	)
		return { incomplete: "connections" };
	if (
		/(?:^|[\s、。,:])[\p{Letter}々ー]+[ ,\t]+(?:[+-]?\d+(?:\.\d+)?(?:\s|[,、。]|$)|欠損|-)/u.test(
			unparsed,
		)
	)
		return { incomplete: "data" };
	return { ...(links.length && { links }), ...(rows.length && { rows }) };
}
export function differences(rows: Row[]) {
	check(
		Array.isArray(rows) && rows.length > 0 && rows.length <= 12,
		"項目名、前の値、今の値、単位を12行まで指定してください。",
	);
	return rows.map((r) => {
		check(
			item.test(r.name) &&
				item.test(r.unit) &&
				item.test(r.previousUnit) &&
				[r.before, r.now].every(
					(n) =>
						n === null ||
						(typeof n === "number" &&
							Number.isFinite(n) &&
							Math.abs(n) <= 1e10),
				),
			"表の数値・単位を確認してください。",
		);
		const issue =
			r.unit !== r.previousUnit
				? "単位不一致"
				: r.now === null || r.before === null
					? "欠損"
					: "";
		const change = issue ? null : Number((r.now! - r.before!).toFixed(8));
		return {
			...r,
			issue,
			change,
			percent:
				change === null || !r.before
					? null
					: Number(((100 * change) / r.before).toFixed(2)),
		};
	});
}
/** Edge indices distinguish parallel edges. Verify every consecutive pair, including disconnected graphs. */
export function trail(links: [string, string][]) {
	check(
		links?.length >= 1 &&
			links.length <= 24 &&
			links.every(
				(e) =>
					Array.isArray(e) &&
					e.length === 2 &&
					e.every((n) => typeof n === "string" && item.test(n)),
			),
		"地点を A-B B-C のように、24本まで結んでください。",
	);
	const nodes = [...new Set(links.flat())];
	check(nodes.length <= 12, "地点は12個までです。");
	const degree = nodes.map((n) => links.flat().filter((v) => v === n).length);
	const odd = nodes.filter((_, i) => degree[i]! % 2);
	const stack = [odd[0] ?? nodes[0]!],
		edges: number[] = [],
		used = new Set<number>(),
		path: string[] = [],
		order: number[] = [];
	while (stack.length) {
		const last = stack.at(-1)!;
		const i = links.findIndex((e, k) => !used.has(k) && e.includes(last));
		if (i < 0) {
			path.push(stack.pop()!);
			if (edges.length) order.push(edges.pop()!);
		} else {
			used.add(i);
			edges.push(i);
			const [a, b] = links[i]!;
			stack.push(a === last ? b : a);
		}
	}
	const connected = used.size === links.length;
	const valid = connected && odd.length <= 2;
	if (valid)
		check(
			order.every(
				(k, i) =>
					links[k]!.includes(path[i]!) && links[k]!.includes(path[i + 1]!),
			),
		);
	return {
		nodes,
		degree,
		odd,
		connected,
		valid,
		path: valid ? path.reverse() : [],
		order: valid ? order.reverse() : [],
	};
}
export const rotation = (teeth: number, others: number) => -teeth / others;
