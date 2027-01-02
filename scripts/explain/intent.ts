import { readChoices } from "./scene-requests";
import { directScene } from "./direction";
import { actors } from "../../src/explain/core/staging";
import { templateComposition } from "./template-intent";
import { courtDescription } from "../../src/explain/views/court-places";
import {
	check,
	readProposal,
	type Op,
	type Proposal,
} from "../../src/explain/core/protocol";
import {
	parse,
	propose,
	findNode,
	validateScene,
	visible,
	type DocumentState,
	type Scope,
	type Scene,
} from "../../src/explain/core/scenario";
import { spec, type Key } from "../../src/explain/core/catalog";
import { registry } from "../../src/explain/registry";
import { conclusion } from "../../src/explain/views/scenario";
import { topics, type Model } from "./requests";
import { connection, rangeOf, verifyEvidence } from "./material";
import type { Inquiry, Packet } from "./discovery";

type Fields = Record<string, unknown>;
const mismatch = "依頼と操作が一致しません。対象と条件を確認してください。";
function fields(x: unknown, names?: string): Fields {
	check(
		x &&
			typeof x === "object" &&
			!Array.isArray(x) &&
			(!names || Object.keys(x).every((k) => names.split(" ").includes(k))),
		mismatch,
	);
	return x as Fields;
}
function same(a: unknown, b: unknown): boolean {
	if (a === b) return true;
	if (
		!a ||
		!b ||
		typeof a !== "object" ||
		typeof b !== "object" ||
		Array.isArray(a) !== Array.isArray(b)
	)
		return false;
	const x = a as Fields,
		y = b as Fields;
	return (
		Object.keys(x).length === Object.keys(y).length &&
		Object.keys(x).every((k) => Object.hasOwn(y, k) && same(x[k], y[k]))
	);
}
const id = (id: string) => ({ via: "id", id });
function declaration(p: Fields) {
	const d = fields(p.destination, "topic start");
	check(Object.hasOwn(d, "topic"));
	check(d.start === "initial" || d.start === "current");
	const intent = fields(p.intent, "mode effects nodes shows highlights args");
	const { mode, effects } = intent;
	check(mode === "change" || mode === "observe" || mode === "simulate");
	check(Array.isArray(effects) && effects.length <= 3);
	for (const e of effects) check(typeof fields(e).op === "string");
	return { d, mode, effects: effects as Fields[], intent } as const;
}
function expected(effects: Fields[], selected?: string) {
	return effects.map((e) => {
		if (!same(e.target, { via: "selected" })) return e;
		check(selected, "選択中の対象がありません。");
		return { ...e, target: id(selected) };
	});
}
function permissions(mode: unknown, effects: Fields[], visual: string[]) {
	const edits = effects.filter((e) => !visual.includes(String(e.op)));
	check(mode === "observe" ? edits.length === 0 : edits.length > 0, mismatch);
	if (mode === "simulate")
		check(
			effects.every(
				(e) =>
					![
						"reset",
						"undo",
						"play",
						"pause",
						"compare",
						"select",
						"view",
					].includes(String(e.op)),
			),
			mismatch,
		);
}
export type Lesson = Proposal & {
	topic: Model["topic"];
	mode: "observe" | "simulate" | "change";
};
type LessonContext = {
	readonly state: Model;
	preview(ops: readonly Op[], fresh: boolean): { comparing: boolean };
};
function lesson(p: Fields, current?: LessonContext): Lesson {
	const { d, mode, effects, intent } = declaration(p);
	fields(intent, "mode effects");
	const topic = d.topic;
	const now = current?.state;
	check(typeof topic === "string" && topics.includes(topic));
	check(
		now ? d.start === "current" && topic === now.topic : d.start === "initial",
	);
	const session = registry[topic as Model["topic"]]().session;
	const model = now ?? session.state;
	const proposal = readProposal(JSON.stringify(p.proposal));
	session.validate(proposal.ops);
	const { ops } = proposal;
	const actual: Fields[] = [];
	for (const { op, value } of ops) {
		if (["clarify", "unsupported", "explain"].includes(op)) continue;
		if (op === "remove" || (op === "select" && value !== "none")) {
			check(
				model.topic === "town" && model.links.some((l) => l.id === value),
				mismatch,
			);
			actual.push({ op, target: id(String(value)) });
		} else if (op === "add") actual.push({ op, via: [...String(value)] });
		else if (op === "compare") {
			// Presentation changes and unchanged conditions keep the comparison parent.
			const draft = (current ?? session).preview(ops, !current);
			actual.push({ op, value: draft.comparing ? "previous" : "off" });
		} else actual.push(value === undefined ? { op } : { op, value });
	}
	const wanted = expected(
		effects,
		model.topic === "town" ? model.selected : undefined,
	);
	for (const e of wanted)
		if (e.op === "add" && Array.isArray(e.via)) e.via = [...e.via].sort();
	check(same(actual, wanted), mismatch);
	permissions(mode, actual, ["play", "compare", "select", "pause", "view"]);
	return { ...proposal, topic: model.topic, mode };
}
export function readLesson(
	raw: string,
	current?: LessonContext,
	question?: string,
) {
	const p = fields(parse(raw, 7), "destination intent proposal");
	const result = lesson(p, current);
	if (question && !["clarify", "unsupported"].includes(result.ops[0]!.op))
		verifyEvidence(question, undefined);
	return result;
}

/** Only scalar references may be bound after lookup. The operation list never comes from the second reply. */
export function lock(p: Fields, request: Inquiry) {
	fields(p, "find inspect destination intent refs evidence names scope scene");
	const { d, intent, effects } = declaration(p);
	if (d.start === "current")
		check(request.current && d.topic === "free", "現在の場面がありません。");
	if (p.scope === "template") {
		check(
			d.topic === "free" &&
				d.start === "initial" &&
				!intent.shows &&
				!intent.highlights,
		);
		const { range } = fields(p.scene, "range");
		check(Array.isArray(range) && range.length === 2);
		rangeOf(request.question, range[0], range[1]);
		if (intent.args !== undefined) fields(intent.args);
	} else
		check(
			(p.scope === undefined || p.scope === "part") && !p.scene && !intent.args,
		);

	const refs = p.refs ?? [];
	check(Array.isArray(refs) && refs.length <= 32);
	const numbers = new Set<number>();
	for (const item of refs) {
		const { ref, range } = fields(item, "ref range");
		check(
			typeof ref === "number" &&
				Number.isSafeInteger(ref) &&
				ref > 0 &&
				!numbers.has(ref) &&
				Array.isArray(range) &&
				range.length === 2,
		);
		rangeOf(request.question, range[0], range[1]);
		numbers.add(ref);
	}
	const used = new Set<number>();
	function visit(x: unknown, allowRefs = true) {
		if (!x || typeof x !== "object") return;
		if (Object.hasOwn(x, "ref")) {
			check(allowRefs, "表示中の対象や変更する値は検索前に指定してください。");
			const a = fields(x, "via ref");
			check(
				(a.via === undefined || a.via === "ref") &&
					typeof a.ref === "number" &&
					numbers.has(a.ref),
			);
			used.add(a.ref);
		} else for (const item of Object.values(x)) visit(item, allowRefs);
	}
	visit(p.destination);
	if (d.start === "current") {
		fields(intent, "mode effects");
		for (const effect of effects) {
			if (effect.op !== "add" && effect.op !== "replace") {
				visit(effect, false);
				continue;
			}
			// Only the newly looked-up component has an unknown schema. Its
			// destination, neighbours and the rest of the operation are fixed.
			const { value, ...fixed } = effect;
			const { key, values, view, ...placement } = fields(value);
			visit(fixed, false);
			visit(placement, false);
			visit([key, values, view]);
		}
	} else visit(p.intent);
	check(used.size === numbers.size);
	verifyEvidence(request.question, p.evidence);
	return numbers;
}
function unlock(first: Fields, last: Fields, request: Inquiry) {
	const numbers = lock(first, request);
	fields(last, "bindings proposal setup roles");
	const bindings = fields(last.bindings ?? {});
	check(Object.keys(bindings).length === numbers.size);
	function expand(x: unknown): unknown {
		if (!x || typeof x !== "object") return x;
		if (Array.isArray(x)) return x.map(expand);
		const obj = fields(x);
		if (Object.hasOwn(obj, "ref")) {
			const value = bindings[String(obj.ref)];
			check(
				typeof value === "string" ||
					(typeof value === "number" && Number.isFinite(value)),
			);
			if (obj.via === "ref") {
				check(typeof value === "string");
				return id(value);
			}
			return value;
		}
		return Object.fromEntries(
			Object.entries(obj).map(([k, v]) => [k, expand(v)]),
		);
	}
	return {
		...first,
		...last,
		destination: expand(first.destination),
		intent: expand(first.intent),
	};
}

function node(x: unknown, choices: Key[]) {
	const { choice, ...props } = fields(x);
	check(typeof choice === "string" && /^c([1-9]|1[012])$/.test(choice));
	const key = choices[Number(choice.slice(1)) - 1];
	check(key);
	return { ...props, key };
}
function composition(x: unknown, intent: Fields, scope: Scope) {
	const p = fields(x);
	check(
		Object.keys(p).every((k) =>
			["kind", "version", "nodes", "steps", "compare"].includes(k),
		),
		"composeはkind、version、nodes、steps、compareだけを指定してください。",
	);
	check(
		p.kind === "compose" && Array.isArray(p.nodes) && Array.isArray(p.steps),
	);
	const nodes = p.nodes.map((n) => node(n, scope.choices));
	// A stage may require a prop (or the reverse). Only the registered companion
	// may be added implicitly, without parameters, on the same step as its owner.
	check(Array.isArray(intent.nodes) && intent.nodes.length > 0, mismatch);
	const ids = new Set(intent.nodes.map((n) => fields(n).id));
	const planned = nodes.filter((n) => ids.has(fields(n).id));
	check(same(intent.nodes, planned), mismatch);
	const shows = p.steps.map((s) => {
		const { show } = fields(s);
		check(Array.isArray(show));
		return show.filter((id) => ids.has(id));
	});
	for (const n of nodes) {
		if (ids.has(fields(n).id)) continue;
		const { id } = fields(n, "id key");
		check(
			spec(n.key).role !== "calc" &&
				nodes.filter((v) => v.key === n.key).length === 1,
			mismatch,
		);
		const requiredBy = planned.filter((v) =>
			spec(v.key).needs?.includes(n.key),
		);
		check(requiredBy.length > 0, mismatch);
		for (const st of p.steps) {
			const { show } = fields(st);
			check(
				Array.isArray(show) &&
					show.includes(id) ===
						requiredBy.some((v) => show.includes(fields(v).id)),
				mismatch,
			);
		}
	}
	const highlights = p.steps.map((s) => fields(s).highlight ?? []);
	check(same(intent.highlights ?? p.steps.map(() => []), highlights), mismatch);
	check(
		same(
			intent.shows ?? [
				planned
					.filter((n) => spec(n.key).role !== "calc")
					.map((n) => fields(n).id),
			],
			shows,
		),
		mismatch,
	);
	const candidate = propose(JSON.stringify(p), scope);
	check("doc" in candidate);
	if (scope.sources.links) check(nodes.some((n) => n.key === "route"));
	if (scope.sources.rows) check(nodes.some((n) => n.key === "delta"));
	return candidate;
}
function edits(p: Fields, s: Scene, choices: Key[]) {
	check(p.kind === "edit" && Array.isArray(p.changes));
	const effects: Fields[] = [];
	const written = new Set<string>();
	for (const entry of p.changes) {
		const c = fields(entry);
		if ("compare" in c) {
			effects.push({ op: "compare", value: c.compare });
			continue;
		}
		if ("add" in c) {
			effects.push({ op: "add", value: node(c.add, choices) });
			continue;
		}
		check(typeof c.target === "string");
		const [name, part] = c.target.split(".");
		const n = findNode(s, name!);
		check(
			visible(s).includes(n) ||
				(spec(n.key).role === "calc" &&
					visible(s).some((v) => v.from === n.id)),
			mismatch,
		);
		const target = id(n.id);
		function write(field: string) {
			const key = n.id + "." + field;
			check(
				!written.has(key) &&
					!written.has(n.id + ".*") &&
					(field !== "*" ||
						![...written].some((k) => k.startsWith(n.id + "."))),
				mismatch,
			);
			written.add(key);
		}
		if ("invoke" in c) {
			const { op, ...args } = fields(c.invoke);
			if (n.key === "courtroom" || n.key === "caseFile") {
				check(!part && !("target" in args));
				write(String(op));
				effects.push({ op, target, ...args });
				continue;
			}
			if (op === "addPlace") {
				write("links");
				effects.push({ op, target, ...args });
				continue;
			}
			write("open");
			const opening = spec(n.key).opening;
			check(
				opening && part === (opening.viaPart ? opening.part : undefined),
				mismatch,
			);
			effects.push({ op, target, part: opening.part });
		} else if ("set" in c) {
			const patch = fields(c.set);
			for (const field of Object.keys(patch).sort()) {
				check(field !== "open", mismatch);
				write(field);
				const effect: Fields = {
					op: "set",
					target,
					field,
					value: patch[field],
				};
				if (spec(n.key).parts?.includes(field)) effect.part = field;
				effects.push(effect);
			}
		} else if (c.remove === true) {
			write("*");
			effects.push({ op: "remove", target });
		} else if ("replace" in c) {
			write("*");
			effects.push({ op: "replace", target, value: node(c.replace, choices) });
		} else {
			const op = "view" in c ? "view" : "place";
			write(op);
			effects.push({ op, target, value: c[op] });
		}
	}
	check(effects.length >= 1 && effects.length <= 3, mismatch);
	return effects;
}
function message(message: string) {
	return { message, options: [] as string[] };
}
export function resolveAI(packet: Packet, request: Inquiry) {
	const { base, question, current } = request;
	const last = parse(packet.raw, 7);
	if (last.kind === "suggest") {
		fields(last, "kind version parts");
		check(
			packet.plan &&
				packet.searches?.at(-1)?.scope === "template" &&
				last.version === 1 &&
				Array.isArray(last.parts) &&
				last.parts.length >= 2 &&
				last.parts.length <= 4,
		);
		const initial = parse(packet.plan, 7);
		lock(initial, request);
		const { intent, mode, effects } = declaration(initial);
		check(
			!intent.nodes &&
				!intent.args &&
				mode === "observe" &&
				!effects.length &&
				!initial.evidence &&
				last.parts.every(
					(v) =>
						typeof v === "string" &&
						/^[\p{Letter}\p{Number}々・ー-]{1,24}$/u.test(v),
				),
		);
		return {
			...message(last.parts.join("と") + "を並べますか？"),
			confirmed: last.parts as string[],
		};
	}
	readChoices(packet, last);
	if (last.kind === "unsupported" || last.kind === "clarify") {
		const result = propose(
			packet.raw,
			{ base, choices: [], sources: {} },
			current,
		);
		check("message" in result);
		return result;
	}
	const p: Fields = packet.plan
		? unlock(parse(packet.plan, 7), last, request)
		: fields(last, "destination intent proposal setup evidence names");
	const { d, mode, effects, intent } = declaration(p);
	check(
		packet.choices.length <= 12 &&
			new Set(packet.choices).size === packet.choices.length,
	);
	if (current) validateScene(current.scene);
	if (!packet.plan)
		check(
			current &&
				d.topic === "free" &&
				d.start === "current" &&
				!packet.choices.length &&
				!packet.searches?.length &&
				!intent.args,
		);
	if (p.scope === "template" || p.scope === "part")
		check(packet.searches?.at(-1)?.prefix);
	const data = verifyEvidence(question, p.evidence);
	if (d.topic !== "free") {
		check(
			typeof d.topic === "string" &&
				packet.choices.includes(d.topic as Key) &&
				!p.setup &&
				!p.names &&
				!data.links &&
				!data.rows,
		);
		const legacy = lesson(p);
		const session = registry[legacy.topic]().session;
		const draft = session.preview(legacy.ops, true);
		const end = legacy.ops.at(-1)!.op;
		if (mode === "simulate")
			return message("仮定した場合　" + draft.answer(end, legacy.focus));
		if (end === "clarify" || end === "unsupported")
			return message(draft.answer(end));
		return { legacy };
	}
	const fresh = d.start === "initial";
	check(fresh || current);
	const scope: Scope = {
		base: fresh ? 0 : base,
		choices: packet.choices,
		sources: data,
	};
	let start: DocumentState | undefined = current;
	const proposal = fields(p.proposal);
	if (p.roles !== undefined)
		check(fresh && packet.searches?.at(-1)?.scope === "template");
	if (fresh) {
		const initial = fields(p.setup ?? p.proposal);
		const useTemplate = packet.searches?.at(-1)?.scope === "template";
		if (!useTemplate) check(!p.roles && !intent.args);
		const scene = useTemplate
			? templateComposition(
					fields(initial, "kind version template args"),
					intent,
					fields(p.roles ?? {}),
					scope,
					packet,
				)
			: composition(initial, intent, scope);
		if (p.setup === undefined) {
			check(
				mode === "observe" &&
					same(
						effects,
						scene.doc.comparison ? [{ op: "compare", value: "previous" }] : [],
					) &&
					!p.names,
				mismatch,
			);
			return { ...scene, presentation: false };
		}
		check(!scene.doc.comparison);
		if (useTemplate && p.roles) {
			const ids = fields(p.roles);
			for (const effect of effects) {
				if (!effect.target) continue;
				const m = fields(effect.target);
				if (
					m.via === "id" &&
					typeof m.id === "string" &&
					Object.hasOwn(ids, m.id)
				)
					m.id = ids[m.id];
			}
		}
		start = scene.doc;
	} else
		check(
			!p.setup &&
				!intent.nodes &&
				!intent.shows &&
				!intent.highlights &&
				!data.links &&
				!data.rows,
		);
	check(start);
	if (proposal.kind === "perform") {
		const {
			kind: _,
			version,
			base: revision,
			...patch
		} = fields(proposal, "kind version base events shots stage cast");
		check(
			!p.names &&
				revision === scope.base &&
				version === 1 &&
				effects.length === 1 &&
				mode === "change",
			mismatch,
		);
		const { op, parts, react } = fields(effects[0], "op parts react");
		check(
			op === "perform" &&
				Array.isArray(parts) &&
				same([...parts].sort(), Object.keys(patch).sort()),
			mismatch,
		);
		const result = directScene(start, patch);
		if (react !== undefined) {
			check(react === "all" && parts.includes("events"), mismatch);
			const rows = result.doc.scene.staging!.events;
			const missing = [...actors, "extras"].filter(
				(role) =>
					!rows.some(
						([who, act]) =>
							role === who && ["back", "flinch", "surprised"].includes(act),
					),
			);
			check(
				!missing.length,
				"反応が不足しています。対象 " + missing.join("、"),
			);
		}
		return fresh ? { ...result, presentation: false } : result;
	}
	if (proposal.kind === "explain") {
		fields(proposal, "kind target");
		check(!fresh && mode === "observe" && !effects.length);
		if (proposal.target !== undefined) {
			check(
				start.scene.nodes[0]?.key === "courtroom" &&
					typeof proposal.target === "string",
			);
			return message(courtDescription(start.scene, proposal.target));
		}
		return message(conclusion(start.scene).text);
	}
	const actual = edits(proposal, start.scene, scope.choices);
	permissions(mode, actual, ["view", "compare"]);
	check(same(actual, expected(effects, start.scene.selected)), mismatch);
	if (actual.some((e) => e.op === "addPlace"))
		scope.connection = connection(question, p.names, start.scene.sources);
	else check(!p.names);
	const result = propose(JSON.stringify(proposal), scope, start);
	if ("message" in result)
		return mode === "simulate"
			? message("仮定した場合　" + result.message)
			: result;
	if (mode === "simulate")
		return message("仮定した場合　" + conclusion(result.doc.scene, 1).text);
	return fresh ? { ...result, presentation: false } : result;
}
