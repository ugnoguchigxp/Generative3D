import {
	cards,
	currentInfo,
	decodeInquiry,
	lookupInfo,
	searchHelp,
} from "./scene-requests";
import type { Template } from "../../src/explain/core/templates";
import { guide } from "./prompts";
import { materialRange } from "./material";
import { registry } from "../../src/explain/registry";
import { lock, resolveAI } from "./intent";
import {
	deskItems,
	keys,
	spec,
	type Key,
} from "../../src/explain/core/catalog";
import { sources } from "../../src/explain/core/evidence";
import {
	type DocumentState,
	type Scope,
	visible,
	parse,
	propose,
	unavailable,
	validateScene,
} from "../../src/explain/core/scenario";
import { check } from "../../src/explain/core/protocol";
import { commonLessonCommands, topics, lessonDetails } from "./requests";
const normal = (s: string) =>
	s.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
function grams(s: string) {
	const set = new Set<string>();
	for (let i = 1; i < s.length; i++) set.add(s.slice(i - 1, i + 1));
	return set;
}
const phrases = (s: string) =>
	normal(s).replace(
		/して|見せ|たい|にす|える|から|した|みて|るの|みた|くださ|えて|なぜ|きた/g,
		" ",
	);
const index = /* @__PURE__ */ keys.map((key) => {
	const d = spec(key);
	const words = [key, d.title, ...d.words.split(" ")].map(normal);
	return { key, words, text: grams(phrases(d.example).replace(/ /g, "|")) };
});
/** Fuse independent ranks. Long aliases win over common substrings. */
export function discover(
	question: string,
	current?: DocumentState,
	query = "",
	found?: Key[],
) {
	const q = normal(question + " " + query),
		terms = grams(q);
	const ranked = index.map(({ key, words, text }) => {
		const lengths = words.filter((w) => q.includes(w)).map((w) => w.length);
		const alias =
			Math.max(0, ...lengths) + lengths.reduce((n, v) => n + v, 0) * 0.35;
		let hits = 0;
		for (const token of terms)
			if (text.has(token) && !token.includes("|")) hits++;
		return { key, alias, hits };
	});
	const scores = new Map<Key, number>();
	function boost(key: Key, weight: number) {
		scores.set(key, (scores.get(key) ?? 0) + weight);
	}
	for (const field of ["alias", "hits"] as const) {
		const order = ranked
			.filter((v) => v[field] > 0 && (!found || v.alias > 0))
			.sort((a, b) => b[field] - a[field]);
		for (const [i, r] of order.entries())
			boost(r.key, (field === "alias" ? 2 : 1) / (i + 4));
	}
	if (found) {
		// Only the search CLI and dependencies can supply new registered assets.
		for (const k of scores.keys()) if (spec(k).source) scores.delete(k);
		for (const [i, k] of found.entries()) boost(k, 1 / (i + 1));
	}
	if (current && !found)
		for (const n of current.scene.nodes) boost(n.key, 0.27);
	const data = sources(question);
	if (data.links) boost("network", 1);
	if (data.rows) boost("delta", 1);
	// Snapshot the first-pass matches. A dependency is not another independent vote.
	const matched = Array.from(scores);
	for (const [key, weight] of matched) {
		for (const dep of spec(key).needs ?? []) boost(dep as Key, weight * 0.7);
		for (const candidate of keys) {
			const def = spec(candidate);
			if (
				def.from?.includes(key) &&
				(!found || !def.source || found.includes(candidate))
			)
				boost(candidate, weight * 0.45);
		}
	}
	const list = [...scores.keys()].sort(
		(a, b) => scores.get(b)! - scores.get(a)!,
	);
	const roles = new Map<string, Key[]>();
	for (const k of list) {
		const role = spec(k).role,
			group = roles.get(role) ?? [];
		if (group.length < (role === "display" || role === "calc" ? 3 : 5))
			group.push(k);
		roles.set(role, group);
	}
	const selected: Key[] = [];
	for (let i = 0; i < 5; i++)
		for (const group of roles.values())
			if (group[i] && selected.length < 12) selected.push(group[i]!);
	return selected.sort((a, b) => list.indexOf(a) - list.indexOf(b));
}
export type Inquiry = {
	question: string;
	base: number;
	current?: DocumentState;
	confirmed?: string[];
};
export function requestScope(
	{ question, base, current }: Inquiry,
	query = "",
): Scope {
	return {
		base,
		choices: discover(question, current, query),
		sources: sources(question),
	};
}
const bytes = (s: string) => new TextEncoder().encode(s).length;
export type Search = (
	terms: string[],
	ms: number,
	scope?: "template" | "part",
) => Promise<{
	mode: "hybrid" | "text";
	notes: Map<Key, string>;
	templates?: Map<Template, string>;
}>;
function describe(k: Key, i: number) {
	const d = spec(k);
	return {
		choice: "c" + (i + 1),
		key: k,
		role: d.role,
		title: d.title,
		values: d.fields,
		view: d.views,
		fromOptions: d.from,
		requires: d.needs,
		invoke: d.action,
		parts: d.parts,
		axis: d.axis,
		place: deskItems.includes(k) ? "desk.top" : undefined,
		condition: d.condition,
	};
}
// Model output is a list of names. Reject command flags, sentences and phrases describing an action.
function isObjectName(value: unknown): value is string {
	return (
		typeof value === "string" &&
		/^[\p{Letter}\p{Number}][\p{Letter}\p{Number}々・ー-]{0,23}$/u.test(
			value,
		) &&
		!/(?:を|ための|為の|ください|見せて|したい|してほしい|から見る|から見た|[うくぐすつぬぶむる]ため)/.test(
			value,
		)
	);
}
/** Share the byte budget among matches. Keep the full operation contract even if a note is long. */
function describeChoices(choices: Key[], notes: Map<Key, string>, prefix = "") {
	const candidates = choices.map((k, i) => ({
		...describe(k, i),
		choice: prefix + "c" + (i + 1),
	}));
	const lessons = choices.filter((k) => spec(k).role === "lesson");
	const legacy = lessons.length
		? lessons.map((k) => [k, lessonDetails(k)])
		: undefined;
	const experiments = choices.length
		? undefined
		: Object.fromEntries(
				topics.map((k) => [
					k,
					{
						title: spec(k).title,
						presentation: "2D",
						commands: lessonDetails(k, false),
						initial: registry[k as keyof typeof registry]().session.state,
					},
				]),
			);
	const schema = choices.length
		? undefined
		: keys.flatMap((k) => {
				const d = spec(k);
				if (d.role === "lesson") return [];
				// Describe the input grammar before lookup, without issuing asset IDs or choice numbers.
				if (d.source && !d.fields && !d.views && !d.needs) return [];
				return [
					{
						role: d.role,
						category: d.source ? undefined : d.title,
						condition: d.condition,
						fields: d.fields,
						views: d.views,
						parts: d.parts,
						requires: d.needs?.map((dep) => spec(dep).role),
						fromOptions: d.from?.map((dep) => spec(dep).title),
						action: d.action,
					},
				];
			});
	const encode = () =>
		JSON.stringify({
			candidates,
			unavailable: choices.length ? undefined : unavailable,
			missingFields: choices.length
				? undefined
				: {
						target: "操作対象",
						data: "表の数値・単位",
						connections: "経路の地点と辺",
						teeth: "駆動側と従動側の歯数",
					},
			legacy,
			commonExperimentCommands: experiments
				? commonLessonCommands()
				: undefined,
			experiments,
			schema,
			guide: choices.length
				? "bindingsはkeyの参照なら候補のkey文字列にする。choiceはproposalの候補指定だけに使う。refsは全て対応する値に置換する。fromは計算nodeのid一つ。requiresは依存条件で、nodeの項目ではない。"
				: searchHelp +
					" unavailableの機能を要求されたときは、対象の代わりの展示をせず、検索前に対応するcapabilityでunsupported。nowがなければ必ずinitial。視点と開閉は初期のviewとvaluesで指定。原理を解説する模式図があれば形状の展示より優先し、異なる表示を混在させない。desk.topは既設の支持面でnode不要。立体自体を求める場合は2Dの実験を選ばない。場所や構造物を単体で観察する場合もpart。指定した個々の品だけを並べる・比較する場合はpart。templateは複数の役・備品を組んだ一式が必要な場合で、showsや視点をargsに入れない。各nodeのkeyが未確定なら、部品や計算ごとに別のrefを質問の根拠に結ぶ。同じ原文範囲を複数のrefで参照できる。表示nodeのfromは計算nodeのid文字列一つ。配列は不可。計算値は登録されたfieldsだけをvaluesに置く。2つの場面を比べる時は表示を別々の手順にする。実験で指定条件がinitialと違うときは必ず条件操作を含める。条件設定はchange、現状の説明はobserve、仮の計算はsimulate。",
		});
	let left = 8192 - bytes(encode());
	const found = candidates.filter((c) => notes.has(c.key));
	for (const [i, c] of found.entries()) {
		const limit = Math.floor(left / (found.length - i));
		const note = notes.get(c.key)!;
		let n = Math.min(note.length, limit);
		while (n > 0) {
			const excerpt = note.slice(0, n) + (n < note.length ? "…" : "");
			const cost = bytes(JSON.stringify({ note: excerpt }));
			if (cost <= limit) {
				Object.assign(c, { note: excerpt });
				left -= cost;
				break;
			}
			n = Math.floor((n * limit) / cost);
		}
	}
	return encode();
}
type Lookup = {
	terms: string[];
	mode: "hybrid" | "text";
	choices: Key[];
} & Partial<ReturnType<typeof lookupInfo>>;
export type Packet = {
	raw: string;
	route?: "searched" | "current" | "message";
	choices: Key[];
	plan?: string;
	searches?: Lookup[];
};
const issued = new WeakMap<Packet, string>();
export function localPacket(p: Packet, r: Inquiry) {
	issued.set(p, JSON.stringify([r, p]));
	return p;
}
export function resolveLocal(p: Packet, r: Inquiry) {
	if (issued.get(p) !== JSON.stringify([r, p]))
		return { message: "変更せずに残しました。", options: [] as string[] };
	return propose(
		p.raw,
		{ base: r.base, choices: p.choices, sources: sources(r.question) },
		r.current,
	);
}
export function resolvePacket(packet: Packet, request: Inquiry) {
	if (issued.has(packet)) return resolveLocal(packet, request);
	const answer = parse(packet.raw, 7);
	if (
		!packet.plan &&
		!("destination" in answer) &&
		!["clarify", "unsupported"].includes(String(answer.kind))
	)
		return { message: "変更せずに残しました。", options: [] as string[] };
	return resolveAI(packet, request);
}
export type Attempt = {
	raw: string;
	kind: "find" | "proposal" | "invalid";
	repair: boolean;
	reason: string;
	plan?: string;
	searches: Lookup[];
};
export async function negotiate(
	input: string,
	call: (system: string, data: string, ms: number) => Promise<string>,
	search: Search,
	record?: (
		n: number,
		sizes: number[],
		choices: Key[],
		attempt: Attempt,
	) => void,
	deadline = Date.now() + 60000,
) {
	check(typeof input === "string" && bytes(input) <= 4096);
	const request = decodeInquiry(input);
	check(
		typeof request.question === "string" &&
			request.question.trim() &&
			request.question.length <= 400 &&
			Number.isSafeInteger(request.base),
	);
	const { question, base, current } = request;
	if (current) {
		validateScene(current.scene);
		if (current.comparison) validateScene(current.comparison);
		if (current.previous) validateScene(current.previous);
	}
	const scope: Scope = {
		base,
		choices: [],
		sources: sources(question),
	};
	let plan: string | undefined;
	let bound: Record<string, unknown> | undefined;
	let repaired = false,
		reason = "";
	const notes = new Map<Key, string>();
	const searches: Lookup[] = [];
	let mode: "hybrid" | "text" | undefined;
	let terms: string[] = [];
	let remaining = 2;
	const max = 4;
	let domain: "template" | "part" | undefined;
	let sets = new Map<Template, string>();
	const agreed = request.confirmed;
	if (agreed !== undefined)
		check(
			Array.isArray(agreed) &&
				agreed.length >= 2 &&
				agreed.length <= 4 &&
				agreed.every(isObjectName),
		);

	for (let n = 1; n <= max; n++) {
		const first = !mode;
		const mustFind = first && !current;
		const prefix = searches.at(-1)?.prefix ?? "";
		const details =
			first && current
				? currentInfo(current.scene)
				: domain === "template"
					? cards(sets, prefix)
					: describeChoices(scope.choices, notes, prefix);
		const state = JSON.stringify({
			mustFind,
			sourceRange:
				first && !current ? materialRange(question, scope.sources) : undefined,
			allowedStarts: current ? ["current", "initial"] : ["initial"],
			editRules:
				first && current
					? "currentではintent.nodes禁止。既存の構成は維持。追加と置換はmode:change。replaceのeffect.valueは{key:{ref:1}}、changeは{target:ID,replace:{choice:候補番号}}。本体のinvokeはtargetに部位を足さず、部位のinvokeだけID.部位。別の場所を開く場合はinitial。"
					: undefined,
			plan: plan ? JSON.parse(plan) : undefined,
			bindings: bound,
			canFind: remaining > 0 && !repaired,
			mode,
			terms,
			question,
			base,
			now: current?.scene.nodes.map(
				({ id, key, values, view, from, place }) => ({
					id,
					key,
					values,
					view,
					from,
					place,
				}),
			),
			shown: current && visible(current.scene).map((v) => v.id),
			selected: current?.scene.selected,
			compared: !!current?.comparison,
			supplied: [
				...(scope.sources.links ? ["g1"] : []),
				...(scope.sources.rows ? ["d1"] : []),
			],
			correction: reason || undefined,
		});
		const system = guide;
		const sizes = [bytes(system), bytes(state) + 1, bytes(details)];
		check(
			sizes[0]! <= 4096 && sizes[1]! <= 4096 && sizes[2]! <= 8192,
			"条件を分けて質問してください。",
		);
		const left = deadline - Date.now();
		check(left > 0, "時間内に提案を確認できませんでした。");
		const automatic = first && agreed;
		const response = automatic
			? JSON.stringify(confirmedPlan(question, automatic))
			: await call(system, state + "\n" + details, left);
		check(Date.now() <= deadline);
		const raw = response
			.trim()
			.replace(/^```(?:json)?\s*/, "")
			.replace(/\s*```$/, "");
		let kind: Attempt["kind"] = "invalid";
		let sent = false;
		const trace = () => {
			if (!sent && !automatic)
				record?.(n, [...sizes, bytes(response)], scope.choices, {
					raw,
					kind,
					repair: repaired,
					reason,
					plan,
					searches: searches.slice(),
				});
			sent = true;
		};
		let keep: Key[] = [];
		const retained = new Map<Template, string>();
		try {
			check(bytes(response) <= 4096);
			const p = parse(raw, 7);
			kind = "find" in p ? "find" : "proposal";
			trace();
			if (!("find" in p)) {
				if (bound && !p.bindings)
					check(p.kind === "clarify" || p.kind === "unsupported");
				check(
					!mustFind || p.kind === "clarify" || p.kind === "unsupported",
					"まず検索語と意図を指定してください。",
				);
				if (
					p.bindings &&
					typeof p.bindings === "object" &&
					!Array.isArray(p.bindings)
				) {
					const incoming = p.bindings as Record<string, unknown>;
					if (!bound) bound = incoming;
					else
						check(
							Object.entries(bound).every(([k, v]) => incoming[k] === v),
							"参照先を変更できません。",
						);
				}
				if (p.kind === "suggest")
					check(Array.isArray(p.parts) && p.parts.every(isObjectName));
				const packet: Packet = {
					route: ["unsupported", "clarify", "suggest"].includes(String(p.kind))
						? "message"
						: plan
							? "searched"
							: "current",
					raw,
					plan,
					choices: scope.choices,
					searches,
				};
				resolveAI(packet, request);
				return packet;
			}
			const words = Array.isArray(p.find) ? p.find : [p.find];
			check(
				remaining > 0 &&
					!repaired &&
					words.length >= 1 &&
					words.length <= 4 &&
					words.every(isObjectName) &&
					(first ||
						Object.keys(p).every((k) => ["find", "inspect"].includes(k)) ||
						(domain === "template" &&
							p.scope === "part" &&
							p.reason === "incompatible" &&
							Object.keys(p).every((k) =>
								["scope", "find", "reason"].includes(k),
							))),
			);
			const inspect = p.inspect ?? [];
			const issued = scope.choices.map((key, i) => ({
				key,
				choice: prefix + "c" + (i + 1),
			}));
			check(
				Array.isArray(inspect) &&
					new Set(inspect).size === inspect.length &&
					inspect.every(
						(x) =>
							issued.some((v) => v.choice === x) ||
							(domain === "template" &&
								[...sets.keys()].some((_, i) => x === prefix + "c" + (i + 1))),
					),
			);
			if (domain === "template")
				for (const [i, [name, text]] of [...sets].entries())
					if (inspect.includes(prefix + "c" + (i + 1)))
						retained.set(name, text);
			keep = issued.filter((c) => inspect.includes(c.choice)).map((c) => c.key);
			if (first) {
				check(!repaired, "最初の応答で意図を特定できませんでした。");
				lock(p, request);
				domain = p.scope as typeof domain;
				plan = raw;
			} else if (p.scope === "part") {
				const { intent } = JSON.parse(plan!);
				check(
					Array.isArray(intent.nodes) &&
						intent.nodes.length >= 2 &&
						!intent.args,
					"組み合わせを先に確認してください。",
				);
				domain = "part";
				sets.clear();
			}
			terms = [...new Set(words.map((w) => w.trim()))];
		} catch (error) {
			trace();
			if (repaired || n === max || (first && current) || automatic) throw error;
			repaired = true;
			reason =
				(error instanceof Error && /^[ぁ-龯]/.test(error.message)
					? error.message
					: "形式・候補と引数を確認してください。") +
				(mustFind
					? " 意図が確定できません。操作をせずclarifyまたはunsupportedを返してください。"
					: " 前の提案を一度だけ修正。検索は不可。");
			continue;
		}
		remaining--;
		reason = "";
		const ms = deadline - Date.now();
		check(ms > 0, "時間内に検索できませんでした。");
		const result = await search(terms, ms, domain);
		mode = result.mode;
		if (domain === "template") {
			// Issue handles only for complete descriptions that fit in the prompt.
			const hitList = new Map([...retained, ...(result.templates ?? [])]);
			const meta = lookupInfo(domain, searches.length + 1, [], []);
			sets = new Map();
			for (const [name, note] of hitList) {
				if (sets.size === 12) break;
				sets.set(name, note);
				if (bytes(cards(sets, meta.prefix)) > 8192) sets.delete(name);
			}
			check(
				!hitList.size || sets.size,
				"テンプレートの説明が上限を超えています。",
			);
			const names = [...sets.keys()];
			searches.push({
				terms,
				mode,
				choices: [],
				...meta,
				templates: names,
				versions: names,
			});
			continue;
		}
		for (const [k, text] of result.notes) notes.set(k, text);
		const choices = discover(question, undefined, terms.join(" "), [
			...result.notes.keys(),
		]);
		for (const k of keep) {
			if (choices.includes(k)) continue;
			const role = spec(k).role;
			const same = choices.filter((c) => spec(c).role === role);
			const limit = role === "calc" || role === "display" ? 3 : 5;
			if (same.length >= limit || choices.length >= 12) {
				const remove = (same.length >= limit ? same : choices).findLast(
					(c) => !keep.includes(c),
				);
				check(remove);
				choices.splice(choices.indexOf(remove), 1);
			}
			choices.unshift(k);
		}
		scope.choices = choices;
		searches.push({
			terms,
			mode: result.mode,
			choices,
			...(domain ? lookupInfo(domain, searches.length + 1, choices, []) : {}),
		});
	}
	throw new Error("質問を分けてください。");
}

function confirmedPlan(question: string, parts: string[]) {
	let cursor = 0;
	const refs = parts.map((part, i) => {
		const start = question.indexOf(part, cursor);
		check(start >= 0);
		cursor = start + part.length;
		return { ref: i + 1, range: [start, cursor] };
	});
	return {
		scope: "part",
		find: parts,
		refs,
		destination: { topic: "free", start: "initial" },
		intent: {
			mode: "observe",
			effects: [],
			nodes: refs.map(({ ref }) => ({
				id: String.fromCharCode(96 + ref),
				key: { ref },
			})),
		},
	};
}
