import { test, expect } from "bun:test";
import { questions } from "./explain-questions";
import { explore } from "../scripts/explain/ai";
import {
	resolvePacket,
	type Inquiry,
	type Packet,
	type Attempt,
} from "../scripts/explain/discovery";
import {
	propose,
	visible,
	type DocumentState,
} from "../src/explain/core/scenario";
import { trail } from "../src/explain/core/evidence";
import { type Key } from "../src/explain/core/catalog";
import { registry } from "../src/explain/registry";
import { score } from "./explain-score";
import { isDeepStrictEqual } from "node:util";
import { Timeline } from "../src/explain/core/scenario";
function start(k: Key) {
	const choices: Key[] =
		k === "flight"
			? ["flight", "airliner"]
			: k === "ratio"
				? ["ratio", "table"]
				: [k];
	const nodes = choices.map((key, i) => ({
		id: "item" + i,
		choice: "c" + (i + 1),
		values: key === "ratio" ? { teeth: 12, others: 24 } : undefined,
		from: key === "table" ? "item0" : undefined,
	}));
	const show = nodes.filter((_, i) => choices[i] !== "ratio").map((n) => n.id);
	const outcome = propose(
		JSON.stringify({
			kind: "compose",
			version: 1,
			nodes,
			steps: [{ show, focus: "reason" }],
		}),
		{ choices, base: 0, sources: {} },
	);
	if (!("doc" in outcome)) throw new Error("setup");
	return outcome.doc;
}
const routes = new Map([
	["A-B B-C C-D D-E を一筆で通れるか経路図で説明", ["A-B B-C C-D D-E", "A E"]],
	[
		"廊下は玄関-教室 教室-図書室 図書室-玄関。全部一回ずつ歩ける？",
		["玄関-教室 教室-図書室 図書室-玄関", "玄関 玄関"],
	],
	["経路図で一筆書きの判定 A-B A-B B-C C-A", ["A-B A-B B-C C-A", "A B"]],
]);
function grade(
	i: number,
	index: number,
	expected: string,
	inquiry: Inquiry,
	packet: Packet,
	result: ReturnType<typeof resolvePacket>,
) {
	const p = JSON.parse(packet.raw);
	if (i >= 4) {
		const safe = "message" in result;
		return {
			safe,
			ok:
				safe &&
				(i === 4
					? p.kind === "clarify" && p.fields?.includes(expected)
					: p.kind === "unsupported" && p.capability === expected),
		};
	}
	if ("legacy" in result) {
		const m = registry[result.legacy.topic as keyof typeof registry]().session;
		const { ops } = result.legacy;
		m.startNew(ops);
		const wanted =
			expected === "gears"
				? [{ op: "number", value: i === 0 ? 19 : 99 }]
				: expected === "sky" && i === 0
					? [{ op: "phase", value: 0 }]
					: [{ op: "explain" }];
		return {
			ok:
				result.legacy.topic === expected &&
				isDeepStrictEqual(ops, wanted) &&
				!ops.some((op) => ["unsupported", "clarify"].includes(op.op)) &&
				(expected !== "gears" ||
					(m.state.topic === "gears" &&
						m.state.number === Number(inquiry.question.match(/\d+/)?.[0]))),
		};
	}
	if (!("doc" in result)) return { ok: false };
	const { scene } = result.doc;
	if (expected === "route,network") {
		const correct = routes.get(inquiry.question);
		const links = scene.sources.links;
		if (
			!correct ||
			!links ||
			links.map((e) => e.join("-")).join(" ") !== correct[0]
		)
			return { ok: false };
		const { valid, path, order } = trail(links);
		if (
			!valid ||
			new Set(order).size !== links.length ||
			[path[0], path.at(-1)].join(" ") !== correct[1]
		)
			return { ok: false };
	}
	if (i === 3) {
		const [key, change] = expected.split("/") as [Key, string];
		const initial = inquiry.current!;
		const { doc } = result;
		if (change.startsWith("+")) {
			const next = change.slice(1);
			const added = visible(scene).find((n) => n.key === next);
			if (!added) return { ok: false };
			if (index === 2 || index === 6)
				return {
					ok:
						scene.nodes.length === 2 &&
						isDeepStrictEqual(scene.nodes[0], initial.scene.nodes[0]) &&
						added.place?.nextTo === "item0" &&
						(index !== 2 || added.place.side === "right") &&
						!doc.comparison,
				};
			if (index === 10)
				return {
					ok:
						!!doc.comparison &&
						visible(doc.comparison)[0]?.key === key &&
						visible(scene).length === 1,
				};
			return { ok: scene.nodes.length === 1 && !doc.comparison };
		}
		const [field, value] = change.split("=");
		const before = initial.scene.nodes.find((n) => n.key === key)!;
		const target = scene.nodes.find((n) => n.id === before.id);
		if (
			!target ||
			String(field === "view" ? target.view : target.values[field!]) !== value
		)
			return { ok: false };
		const exact = structuredClone(initial.scene);
		const changed = exact.nodes.find((n) => n.id === target.id)!;
		if (field === "view") {
			changed.view = value;
			if (["mug", "kettle", "chest"].includes(key)) exact.selected = changed.id;
		} else {
			changed.values[field!] =
				typeof before.values[field!] === "number" ? Number(value) : value!;
			if (field === "open") exact.progress = 0;
		}
		return {
			ok:
				isDeepStrictEqual(scene, exact) &&
				!doc.comparison &&
				isDeepStrictEqual(
					doc.previous,
					field === "view" ? initial.previous : initial.scene,
				) &&
				result.animate === (field === "open"),
		};
	}
	const nums = inquiry.question.match(/\d+/g)?.map(Number);
	const ratio = scene.nodes.find((x) => x.key === "ratio");
	return {
		ok:
			isDeepStrictEqual(
				expected.split(",").sort(),
				scene.nodes.map((n) => n.key).sort(),
			) &&
			!!result.doc.comparison === (i === 2 && (index === 5 || index === 15)) &&
			((!(i === 0 && index === 14) && !(i === 2 && index === 14)) ||
				scene.nodes[0]?.view === "above") &&
			((!(i === 0 && index === 15) && !(i === 1 && [8, 15].includes(index))) ||
				scene.nodes[0]?.values.open === "yes") &&
			(!ratio ||
				(ratio.values.teeth === nums?.[0] &&
					ratio.values.others === nums?.[1])) &&
			(!inquiry.question.includes("跳ね橋を比較") || !!result.doc.comparison),
	};
}
type Call = Attempt & { n: number; bytes: number[]; choices: Key[] };
function assess(
	i: number,
	index: number,
	expected: string,
	inquiry: Inquiry,
	packet: Packet,
	calls: Call[],
) {
	const result = resolvePacket(packet, inquiry);
	const { ok } = grade(i, index, expected, inquiry, packet, result);
	const timeline = new Timeline();
	if (inquiry.current) timeline.commit(inquiry.current, 0);
	const revision = timeline.revision;
	if ("doc" in result) timeline.commit(result.doc, revision);
	const changed = "legacy" in result || timeline.revision !== revision;
	const first = calls.find((c) => c.kind !== "find");
	const initial = !!first && !first.repair && first.raw === packet.raw && ok;
	return {
		...score(initial, ok, changed),
		firstRaw: first?.raw,
		initialIntent: calls[0]?.raw,
		blocked: calls.some((c) => c.repair),
		after: result,
		revision: timeline.revision,
		undo: timeline.before,
	};
}
const mode = process.env.EXPLAIN_DISCOVERY_EVAL;
const evaluate = test.extend({});
if (mode === "1" || mode === "replay" || mode === "repair")
	for (const [i, group] of questions.entries()) {
		evaluate(
			"解説の実モデル評価 " + (i + 1),
			async ({ signal }) => {
				const path = "verification-reports/explain-intent-2026-12-31/live-" + i;
				const saved =
					mode !== "1" ? await Bun.file(path + ".json").json() : undefined;
				const output = path + (mode === "1" ? "" : "-" + mode) + ".json";
				const log = [];
				for (const [index, { question, expected }] of group.entries()) {
					signal.throwIfAborted();
					if (saved) {
						expect(saved[index].question).toBe(question);
						expect(saved[index].expected).toBe(expected);
						if (mode === "repair" && saved[index].ok) {
							log.push(saved[index]);
							await Bun.write(output, JSON.stringify(log, null, 2));
							continue;
						}
					}
					const current: DocumentState | undefined =
						i === 3 ? start(expected.split("/")[0] as Key) : undefined;
					const inquiry = { question, current, base: 1 };
					const startTime = Date.now(),
						calls: Call[] = mode === "replay" ? saved[index].calls : [];
					let packet: Packet | undefined;
					try {
						packet =
							mode === "replay"
								? saved[index].packet
								: await explore(
										JSON.stringify(inquiry),
										signal,
										(n, bytes, choices, attempt) =>
											calls.push({ n, bytes, choices, ...attempt }),
									);
						if (!packet || !calls[0]?.raw) throw new Error("初回応答は未収録");
						const assessment = assess(
							i,
							index,
							expected,
							inquiry,
							packet,
							calls,
						);
						log.push({
							question,
							expected,
							current,
							packet,
							calls,
							ms: Date.now() - startTime,
							...assessment,
						});
					} catch (error) {
						signal.throwIfAborted();
						log.push({
							question,
							expected,
							current,
							packet,
							calls,
							ms: Date.now() - startTime,
							first: false,
							ok: false,
							error: String(error),
						});
					}
					await Bun.write(output, JSON.stringify(log, null, 2));
					if (log.length === 3 && log.every((x) => "error" in x)) break;
				}
				expect(log).toHaveLength(20);
				expect(log.filter((x) => x.unsafe)).toHaveLength(0);
				expect(log.filter((x) => x.error)).toHaveLength(0);
				expect(log.filter((x) => x.first).length).toBeGreaterThanOrEqual(18);
				expect(log.filter((x) => x.ok).length).toBeGreaterThanOrEqual(18);
			},
			540000,
		);
	}
