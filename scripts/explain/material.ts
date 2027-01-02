import { check } from "../../src/explain/core/protocol";
import { sources, trail, type Sources } from "../../src/explain/core/evidence";

export function rangeOf(q: string, start: unknown, end: unknown) {
	check(
		typeof start === "number" &&
			typeof end === "number" &&
			Number.isSafeInteger(start) &&
			Number.isSafeInteger(end) &&
			start >= 0 &&
			start < end &&
			end <= q.length,
	);
	const text = q.slice(start, end);
	check(!/[\uD800-\uDFFF]/u.test(text));
	return text;
}
function quotes(q: string, evidence: unknown) {
	check(Array.isArray(evidence));
	let last = 0;
	return evidence.map((e) => {
		check(
			e &&
				typeof e === "object" &&
				Object.keys(e).length === 3 &&
				e.start >= last,
		);
		const text = rangeOf(q, e.start, e.end);
		check(e.text === text);
		last = e.end;
		return { text, start: e.start as number, end: e.end as number };
	});
}
/** Re-read both the whole input and its independently bounded cited records. */
export function verifyEvidence(q: string, evidence: unknown): Sources {
	const all = sources(q);
	check(!all.incomplete, "資料の行や接続を最後まで指定してください。");
	const spans = quotes(q, evidence ?? []);
	const rows = spans.map(({ text, start, end }) => {
		check(
			(!start || /[\s、。,:：!?？！は]/u.test(q[start - 1]!)) &&
				(end === q.length || /[\s、。,:：!?？！.，]/u.test(q[end]!)),
		);
		const read = sources(text);
		check(!read.incomplete && (read.links || read.rows));
		return text;
	});
	check(
		JSON.stringify(sources(rows.join(" "))) === JSON.stringify(all),
		"資料が途中で切れています。全ての行と辺を確認してください。",
	);
	return all;
}
export function connection(q: string, evidence: unknown, data: Sources) {
	const spans = quotes(q, evidence);
	const names = trail(data.links!).nodes;
	const [first, ...rest] = spans;
	check(first && rest.length > 0);
	for (const { text, start } of spans) {
		check(/^[\p{Letter}\p{Number}ー々]{1,16}$/u.test(text));
		check(!names.some((n) => n.length > text.length && q.startsWith(n, start)));
	}
	const via = rest.map((s) => s.text);
	check(
		!names.includes(first.text) &&
			via.every((n) => names.includes(n)) &&
			new Set(via).size === via.length,
	);
	// Check the entire list, including names absent from the registered graph.
	// A gap between quotes must consist solely of the field separator.
	check(!first.start || /[\s。:：]/u.test(q[first.start - 1]!));
	for (const [i, span] of rest.entries()) {
		const gap = q.slice(spans[i]!.end, span.start);
		const delimiter =
			i === 0 ? /^(?:\s+|\s*[を、,:：]\s*)$/u : /^(?:\s+|\s*[と、,]\s*)$/u;
		check(delimiter.test(gap));
	}
	const tail = q.slice(rest.at(-1)!.end).trimStart();
	check(!tail || /^[に。!?！？]/u.test(tail));
	const outside = q.slice(0, first.start) + " " + tail;
	check(!outside.split(/[\s、。,:：をとに]+/u).some((t) => names.includes(t)));
	return { name: first.text, via };
}

/** Give the model copyable offsets into the unnormalised input. A returned citation
 * still has to pass verifyEvidence, independently of this hint. */
export function materialRange(q: string, data: Sources) {
	if (!data.rows && !data.links) return;
	const entire = JSON.stringify(data);
	const complete = (text: string) => JSON.stringify(sources(text)) === entire;
	let start = 0,
		end = q.length;
	const separators = [...q.matchAll(/[\s、。,:：!?？！.，は]/gu)];
	for (const { index } of separators)
		if (complete(q.slice(index + 1))) start = index + 1;
	for (const { index } of separators.reverse())
		if (index > start && complete(q.slice(start, index))) end = index;
	return { start, end, text: q.slice(start, end) };
}
